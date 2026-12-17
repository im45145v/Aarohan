<?php
declare(strict_types=1);

require_once __DIR__ . '/Env.php';
require_once __DIR__ . '/Http.php';
require_once __DIR__ . '/Store.php';
require_once __DIR__ . '/AppwriteStore.php';
require_once __DIR__ . '/PaymentService.php';
require_once __DIR__ . '/GatewayFactory.php';

/**
 * Builds the service from the Function's environment. The execution's dynamic
 * key (x-appwrite-key) is preferred; APPWRITE_API_KEY is the fallback, as in
 * the Node Functions.
 */
function bank_pay_service(object $req, ?Gateway $gateway = null): PaymentService
{
    $key = $req->headers['x-appwrite-key'] ?? Env::get('APPWRITE_API_KEY');
    if ($key === null || $key === '') {
        throw new RuntimeException('No Appwrite API key available');
    }
    return new PaymentService(
        new AppwriteStore(
            Env::require('APPWRITE_FUNCTION_API_ENDPOINT'),
            Env::require('APPWRITE_FUNCTION_PROJECT_ID'),
            $key,
        ),
        $gateway ?? GatewayFactory::fromEnv(),
        Env::publicUrl(),
        Env::siteUrl(),
    );
}
