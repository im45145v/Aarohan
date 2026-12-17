<?php
declare(strict_types=1);

require_once __DIR__ . '/Gateway.php';
require_once __DIR__ . '/Gateways/MockGateway.php';
require_once __DIR__ . '/Gateways/UnconfiguredGateway.php';

final class GatewayFactory
{
    /**
     * Picks the adapter named by PAYMENT_GATEWAY: mock | sbiepay | eazypay.
     * To add a real bank, write src/Gateways/<Bank>Gateway.php implementing
     * Gateway and return it here in place of UnconfiguredGateway.
     */
    public static function fromEnv(): Gateway
    {
        $name = strtolower(trim(Env::get('PAYMENT_GATEWAY', '')));
        return match ($name) {
            'mock' => new MockGateway(Env::require('MOCK_GATEWAY_SECRET'), Env::publicUrl()),
            'sbiepay', 'eazypay' => new UnconfiguredGateway($name),
            default => throw new GatewayNotConfigured('PAYMENT_GATEWAY must be one of: mock, sbiepay, eazypay'),
        };
    }
}
