<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

/**
 * bank-pay-start (execute access: users)
 *
 * Called from the browser session with functions.createExecution, so Appwrite
 * itself rejects anonymous callers and injects x-appwrite-user-id. Returns the
 * form the browser must submit to the bank. The amount is read from
 * settings/payment; the request body carries only the registration ID.
 */
return function ($context) {
    $req = $context->req;
    $res = $context->res;

    try {
        $userId = (string) ($req->headers['x-appwrite-user-id'] ?? '');
        $body = Http::jsonBody($req);
        $registrationId = is_string($body['registrationId'] ?? null) ? trim($body['registrationId']) : '';

        $out = bank_pay_service($req)->start($userId, $registrationId);
        return $res->json($out);
    } catch (PaymentError $e) {
        return $res->json(['ok' => false, 'error' => $e->errorCode], $e->httpStatus);
    } catch (GatewayNotConfigured $e) {
        $context->error('bank-pay-start: ' . $e->getMessage());
        return $res->json(['ok' => false, 'error' => 'gateway_not_configured'], 503);
    } catch (Throwable $e) {
        $context->error('bank-pay-start: ' . get_class($e) . ': ' . $e->getMessage());
        return $res->json(['ok' => false, 'error' => 'server_error'], 500);
    }
};
