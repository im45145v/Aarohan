<?php
declare(strict_types=1);

/**
 * Placeholder for SBIePay / ICICI Eazypay until their adapters are written
 * from the bank's integration spec. Fails closed: starting a payment returns
 * a clear error and no callback is ever accepted.
 */
final class UnconfiguredGateway implements Gateway
{
    public function __construct(private readonly string $name)
    {
    }

    public function buildRequest(PaymentOrder $order): array
    {
        throw new GatewayNotConfigured("gateway '{$this->name}' has no adapter yet");
    }

    public function parseCallback(array $params): CallbackResult
    {
        throw new InvalidCallback("gateway '{$this->name}' has no adapter yet");
    }
}
