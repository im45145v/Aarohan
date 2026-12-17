<?php
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

/**
 * bank-pay-callback (execute access: any)
 *
 * Public by necessity: the bank (and the user's browser, returning from the
 * bank) call it with no Appwrite session. Nothing here is trusted until the
 * gateway has verified the bank's signature. Routes:
 *   /callback   the bank's return/notify URL
 *   /mock-bank  development stand-in bank page (PAYMENT_GATEWAY=mock only)
 */
return function ($context) {
    $req = $context->req;
    $res = $context->res;
    $path = '/' . trim((string) ($req->path ?? '/'), '/');

    try {
        if ($path === '/callback') {
            $params = Http::callbackParams($req);
            $out = bank_pay_service($req)->callback($params);
            return $res->redirect($out['redirect'], 303);
        }

        if ($path === '/mock-bank' && Env::get('PAYMENT_GATEWAY') === 'mock') {
            return mock_bank_page($context);
        }

        return $res->json(['ok' => false, 'error' => 'not_found'], 404);
    } catch (PaymentError $e) {
        // Bank-facing errors are terse; the reason is in the status code and the logs.
        $context->log('bank-pay-callback rejected: ' . $e->errorCode);
        return $res->json(['ok' => false, 'error' => $e->errorCode], $e->httpStatus);
    } catch (Throwable $e) {
        $context->error('bank-pay-callback: ' . get_class($e) . ': ' . $e->getMessage());
        return $res->json(['ok' => false, 'error' => 'server_error'], 500);
    }
};

function mock_bank_page($context)
{
    $q = isset($context->req->query) && is_array($context->req->query) ? $context->req->query : [];
    $orderId = (string) ($q['orderId'] ?? '');
    $amount = (string) ($q['amount'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_]{1,64}$/', $orderId) || !preg_match('/^\d{1,7}\.\d{2}$/', $amount)) {
        return $context->res->json(['ok' => false, 'error' => 'bad_request'], 400);
    }

    $gateway = new MockGateway(Env::require('MOCK_GATEWAY_SECRET'), Env::publicUrl());
    $action = Http::esc(Env::publicUrl() . '/callback');
    $forms = '';
    foreach (['success' => 'Pay (success)', 'failed' => 'Fail the payment'] as $status => $label) {
        $inputs = '';
        foreach ($gateway->signedCallbackFields($orderId, $amount, $status) as $k => $v) {
            $inputs .= '<input type="hidden" name="' . Http::esc($k) . '" value="' . Http::esc($v) . '">';
        }
        $forms .= '<form method="POST" action="' . $action . '">' . $inputs
            . '<button>' . Http::esc($label) . '</button></form>';
    }
    $html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        . '<title>Mock bank</title><body style="font:16px system-ui;max-width:28rem;margin:3rem auto">'
        . '<h1>Mock bank (testing only)</h1><p>Order ' . Http::esc($orderId) . '<br>Amount ₹' . Http::esc($amount)
        . '</p>' . $forms . '</body>';

    return $context->res->send($html, 200, ['content-type' => 'text/html; charset=utf-8']);
}
