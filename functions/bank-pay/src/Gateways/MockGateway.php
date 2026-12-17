<?php
declare(strict_types=1);

/**
 * Stand-in bank for development and UAT dry runs. It signs callbacks with
 * MOCK_GATEWAY_SECRET (HMAC-SHA256) so the full flow can be exercised end to
 * end before bank credentials exist.
 *
 * NEVER enable in production: the /mock-bank page lets anyone who can open it
 * mark an order as paid. The factory only builds it when PAYMENT_GATEWAY=mock.
 */
final class MockGateway implements Gateway
{
    public function __construct(
        private readonly string $secret,
        private readonly string $publicUrl,
    ) {
        if (strlen($secret) < 16) {
            throw new GatewayNotConfigured('MOCK_GATEWAY_SECRET must be at least 16 characters');
        }
    }

    public function buildRequest(PaymentOrder $order): array
    {
        return [
            'action' => $this->publicUrl . '/mock-bank',
            'method' => 'GET',
            'fields' => ['orderId' => $order->orderId, 'amount' => $order->amount],
        ];
    }

    public function parseCallback(array $params): CallbackResult
    {
        $orderId = (string) ($params['orderId'] ?? '');
        $amount = (string) ($params['amount'] ?? '');
        $status = (string) ($params['status'] ?? '');
        $ref = (string) ($params['ref'] ?? '');
        $sig = (string) ($params['sig'] ?? '');

        if ($orderId === '' || $amount === '' || $sig === '') {
            throw new InvalidCallback('missing fields');
        }
        if (!hash_equals($this->sign($orderId, $amount, $status, $ref), $sig)) {
            throw new InvalidCallback('bad signature');
        }
        $known = [CallbackResult::SUCCESS, CallbackResult::FAILED, CallbackResult::PENDING];
        if (!in_array($status, $known, true)) {
            throw new InvalidCallback('unknown status');
        }
        return new CallbackResult($orderId, $amount, $status, $ref);
    }

    /** Fields the mock bank page posts to /callback for a chosen outcome. */
    public function signedCallbackFields(string $orderId, string $amount, string $status): array
    {
        $ref = 'MOCK' . strtoupper(bin2hex(random_bytes(4)));
        return [
            'orderId' => $orderId,
            'amount' => $amount,
            'status' => $status,
            'ref' => $ref,
            'sig' => $this->sign($orderId, $amount, $status, $ref),
        ];
    }

    private function sign(string $orderId, string $amount, string $status, string $ref): string
    {
        return hash_hmac('sha256', implode('|', [$orderId, $amount, $status, $ref]), $this->secret);
    }
}
