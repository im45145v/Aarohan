<?php
declare(strict_types=1);

/**
 * The only bank-specific seam. A Gateway turns an order into the request the
 * bank expects, and turns the bank's callback back into a verified result.
 * Everything else (auth, amounts, idempotency, Appwrite writes) is in
 * PaymentService and does not change per bank.
 */

/** Order handed to a gateway. Never carries names, emails, phones or gender. */
final class PaymentOrder
{
    public function __construct(
        /** Merchant order ID: alphanumeric only, <= 36 chars. */
        public readonly string $orderId,
        /** Decimal rupees with exactly two places, e.g. "942.82". */
        public readonly string $amount,
        /** Public URL of the bank-pay-callback Function's /callback route. */
        public readonly string $callbackUrl,
    ) {
    }
}

/** What a gateway extracted from a callback it has already authenticated. */
final class CallbackResult
{
    public const SUCCESS = 'success';
    public const FAILED = 'failed';
    public const PENDING = 'pending';

    public function __construct(
        public readonly string $orderId,
        /** Decimal rupees as the bank reported them. */
        public readonly string $amount,
        /** One of the constants above. */
        public readonly string $status,
        /** Bank transaction reference. Never card, bank-account or VPA details. */
        public readonly string $reference,
    ) {
    }
}

/** Callback is not authentic (bad or missing signature) or is malformed. */
final class InvalidCallback extends RuntimeException
{
}

/** The selected gateway has no adapter yet. */
final class GatewayNotConfigured extends RuntimeException
{
}

interface Gateway
{
    /**
     * @return array{action: string, method: string, fields: array<string, string>}
     *         The form (or redirect) the browser sends the user to. `method` is POST or GET.
     */
    public function buildRequest(PaymentOrder $order): array;

    /**
     * Authenticate and parse the bank's callback.
     *
     * MUST verify the bank's signature or hash with a constant-time compare
     * (hash_equals) and throw InvalidCallback when it does not match. Nothing
     * unsigned may be returned as a result.
     *
     * @param array<string, mixed> $params query string and form body merged
     */
    public function parseCallback(array $params): CallbackResult;
}
