<?php
declare(strict_types=1);

require_once __DIR__ . '/Gateway.php';
require_once __DIR__ . '/Store.php';

/** A failure the caller can show: a stable `code` and the HTTP status to return. */
final class PaymentError extends RuntimeException
{
    public function __construct(public readonly string $errorCode, public readonly int $httpStatus)
    {
        parent::__construct($errorCode);
    }
}

/**
 * Bank-independent payment logic. Amounts always come from settings/payment,
 * never from the browser. Only an authenticated gateway callback can mark a
 * payment verified, and callbacks are idempotent.
 */
final class PaymentService
{
    private const DATABASE_TABLES = [
        'registrations' => 'registrations',
        'payments' => 'payments',
        'settings' => 'settings',
        'events' => 'payment_events',
    ];

    /** Ids and actors that may be written to the audit log: plain tokens, never PII. */
    private const SAFE_ID = '/^[A-Za-z0-9:_\-.]{1,64}$/';
    private const ORDER_ID = '/^([A-Za-z0-9_]{1,36})x([a-f0-9]{6})$/';

    public function __construct(
        private readonly Store $store,
        private readonly Gateway $gateway,
        private readonly string $publicUrl,
        private readonly string $siteUrl,
    ) {
    }

    /**
     * Prepares a payment attempt for the signed-in participant.
     *
     * @return array{ok: true, paymentId: string, request: array{action: string, method: string, fields: array<string, string>}}
     */
    public function start(string $userId, string $registrationId): array
    {
        // The ID is written into permission strings, so it must be a plain token.
        if (!preg_match(self::SAFE_ID, $userId)) {
            throw new PaymentError('unauthenticated', 401);
        }
        if ($registrationId === '') {
            throw new PaymentError('missing_fields', 400);
        }

        $settings = $this->store->getRow(self::DATABASE_TABLES['settings'], 'payment');
        if ($settings === null || ($settings['activeMode'] ?? '') !== 'bank_gateway') {
            throw new PaymentError('mode_disabled', 403);
        }
        $amount = (float) ($settings['amount'] ?? 0);
        if ($amount <= 0) {
            throw new PaymentError('amount_not_set', 500);
        }

        $reg = $this->store->getRow(self::DATABASE_TABLES['registrations'], $registrationId);
        if ($reg === null) {
            throw new PaymentError('registration_not_found', 404);
        }
        if (($reg['userId'] ?? '') !== $userId) {
            throw new PaymentError('not_owner', 403);
        }

        $existing = $this->store->listRows(self::DATABASE_TABLES['payments'], [
            Q::equal('registrationId', $registrationId),
            Q::orderDesc('$createdAt'),
            Q::limit(1),
        ])[0] ?? null;

        if ($existing !== null) {
            $status = (string) ($existing['status'] ?? '');
            if ($status === 'verified') {
                throw new PaymentError('already_paid', 409);
            }
            // A manual UTR is waiting on an admin: don't open a second payment path.
            if ($status === 'pending_review' || $status === 'duplicate_flagged') {
                throw new PaymentError('payment_under_review', 409);
            }
            $paymentId = (string) $existing['$id'];
            $this->store->updateRow(self::DATABASE_TABLES['payments'], $paymentId, [
                'mode' => 'bank_gateway',
                'amount' => $amount,
                'status' => 'pending',
                'rejectionReason' => null,
                'reviewedAt' => null,
                'reviewedBy' => null,
            ]);
        } else {
            $created = $this->store->createRow(
                self::DATABASE_TABLES['payments'],
                [
                    'registrationId' => $registrationId,
                    'mode' => 'bank_gateway',
                    'amount' => $amount,
                    'status' => 'pending',
                ],
                $this->paymentPermissions($userId, (string) ($reg['collegeId'] ?? '')),
            );
            $paymentId = (string) $created['$id'];
        }

        // A fresh order ID per attempt: banks commonly reject a reused one.
        $orderId = $paymentId . 'x' . bin2hex(random_bytes(3));
        $request = $this->gateway->buildRequest(new PaymentOrder(
            $orderId,
            number_format($amount, 2, '.', ''),
            $this->publicUrl . '/callback',
        ));

        $this->log($userId, 'gateway_started', $paymentId);
        return ['ok' => true, 'paymentId' => $paymentId, 'request' => $request];
    }

    /**
     * Handles the bank's callback. Returns where to send the browser.
     *
     * @param array<string, mixed> $params
     * @return array{outcome: string, redirect: string}
     */
    public function callback(array $params): array
    {
        try {
            $result = $this->gateway->parseCallback($params);
        } catch (InvalidCallback) {
            throw new PaymentError('invalid_callback', 400);
        }

        if (!preg_match(self::ORDER_ID, $result->orderId, $m)) {
            throw new PaymentError('unknown_order', 404);
        }
        $paymentId = $m[1];
        $payment = $this->store->getRow(self::DATABASE_TABLES['payments'], $paymentId);
        if ($payment === null || ($payment['mode'] ?? '') !== 'bank_gateway') {
            throw new PaymentError('unknown_order', 404);
        }

        // Idempotent: a replayed callback, or a late failure after success, changes nothing.
        if (($payment['status'] ?? '') === 'verified') {
            return $this->done('success');
        }

        if ($result->status === CallbackResult::PENDING) {
            return $this->done('pending');
        }

        if ($result->status === CallbackResult::SUCCESS) {
            $expected = (float) ($payment['amount'] ?? 0);
            if (abs($expected - (float) $result->amount) >= 0.005) {
                $this->fail($paymentId, 'amount_mismatch');
                return $this->done('failed');
            }
            $this->store->updateRow(self::DATABASE_TABLES['payments'], $paymentId, [
                'status' => 'verified',
                'gatewayRef' => $this->clip($result->reference, 64),
                'reviewedAt' => gmdate('c'),
                'reviewedBy' => 'system:bank-pay',
                'rejectionReason' => null,
            ]);
            $this->log('system:bank-pay', 'gateway_verified', $paymentId);
            return $this->done('success');
        }

        $this->fail($paymentId, 'bank_declined');
        return $this->done('failed');
    }

    private function fail(string $paymentId, string $reason): void
    {
        $this->store->updateRow(self::DATABASE_TABLES['payments'], $paymentId, [
            'status' => 'failed',
            'rejectionReason' => $reason,
        ]);
        $this->log('system:bank-pay', 'gateway_failed', $paymentId);
    }

    /** @return array{outcome: string, redirect: string} */
    private function done(string $outcome): array
    {
        return ['outcome' => $outcome, 'redirect' => $this->siteUrl . '/dashboard?pay=' . $outcome];
    }

    /** @return list<string> read for the participant, their college's POC team and admins. */
    private function paymentPermissions(string $userId, string $collegeSlug): array
    {
        $perms = ['read("user:' . $userId . '")', 'read("team:admins")'];
        if (preg_match('/^[a-z0-9-]{1,64}$/', $collegeSlug)) {
            $perms[] = 'read("team:poc-' . $collegeSlug . '")';
        }
        return $perms;
    }

    /** Best effort: an audit-log failure must never undo or block a payment. */
    private function log(string $actor, string $action, string $paymentRef): void
    {
        if (!preg_match(self::SAFE_ID, $actor) || !preg_match(self::SAFE_ID, $paymentRef)) {
            return;
        }
        try {
            $this->store->createRow(self::DATABASE_TABLES['events'], [
                'actor' => $actor,
                'action' => $action,
                'paymentRef' => $paymentRef,
                'at' => gmdate('c'),
            ], []);
        } catch (Throwable $e) {
            error_log('bank-pay: audit log write failed (' . get_class($e) . ')');
        }
    }

    private function clip(string $value, int $max): string
    {
        return mb_substr(preg_replace('/[^\x20-\x7E]/', '', $value) ?? '', 0, $max);
    }
}
