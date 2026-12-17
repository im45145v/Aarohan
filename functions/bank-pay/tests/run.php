<?php
declare(strict_types=1);

/**
 * Dependency-free tests for the payment logic. Run: php tests/run.php
 * (or: npm run test:php, which uses Docker).
 */
require_once __DIR__ . '/../src/bootstrap.php';

$failures = 0;
function check(string $name, bool $cond): void
{
    global $failures;
    echo ($cond ? 'ok   ' : 'FAIL ') . $name . PHP_EOL;
    if (!$cond) {
        $failures++;
    }
}
function throwsCode(callable $fn, string $code): bool
{
    try {
        $fn();
    } catch (PaymentError $e) {
        return $e->errorCode === $code;
    }
    return false;
}

/** In-memory Store. */
final class FakeStore implements Store
{
    public array $tables = [];
    private int $n = 0;

    public function seed(string $table, string $id, array $row): void
    {
        $this->tables[$table][$id] = ['$id' => $id] + $row;
    }

    public function getRow(string $table, string $rowId): ?array
    {
        return $this->tables[$table][$rowId] ?? null;
    }

    public function listRows(string $table, array $queries): array
    {
        $rows = array_values($this->tables[$table] ?? []);
        foreach ($queries as $q) {
            if ($q['method'] === 'equal') {
                $rows = array_values(array_filter($rows, fn($r) => ($r[$q['attribute']] ?? null) === $q['values'][0]));
            }
        }
        return $rows;
    }

    public function createRow(string $table, array $data, array $permissions): array
    {
        $id = 'row' . str_pad((string) ++$this->n, 17, '0', STR_PAD_LEFT);
        $this->tables[$table][$id] = ['$id' => $id, '$permissions' => $permissions] + $data;
        return $this->tables[$table][$id];
    }

    public function updateRow(string $table, string $rowId, array $data): array
    {
        $this->tables[$table][$rowId] = $data + $this->tables[$table][$rowId];
        return $this->tables[$table][$rowId];
    }
}

const SECRET = 'test-secret-at-least-16-chars';
const PUBLIC_URL = 'https://fn.example.test';

function fixture(string $mode = 'bank_gateway'): array
{
    $store = new FakeStore();
    $store->seed('settings', 'payment', ['activeMode' => $mode, 'amount' => 942.82]);
    $store->seed('registrations', 'reg1', ['userId' => 'user1', 'collegeId' => 'iim-ranchi']);
    $gateway = new MockGateway(SECRET, PUBLIC_URL);
    $svc = new PaymentService($store, $gateway, PUBLIC_URL, 'https://site.example.test');
    return [$store, $gateway, $svc];
}

function callbackFor(MockGateway $g, string $orderId, string $amount, string $status): array
{
    return $g->signedCallbackFields($orderId, $amount, $status);
}

function orderIdFrom(array $started): string
{
    return $started['request']['fields']['orderId'];
}

// --- start ------------------------------------------------------------------
[$store, $gateway, $svc] = fixture();
$started = $svc->start('user1', 'reg1');
check('start returns a gateway request', $started['ok'] && $started['request']['method'] === 'GET');
check('start amount comes from settings, two decimals', $started['request']['fields']['amount'] === '942.82');
check('order id is alphanumeric and carries the payment id',
    preg_match('/^[A-Za-z0-9]+$/', orderIdFrom($started)) === 1
    && str_starts_with(orderIdFrom($started), $started['paymentId'] . 'x'));
$pay = $store->getRow('payments', $started['paymentId']);
check('payment row is pending bank_gateway', $pay['status'] === 'pending' && $pay['mode'] === 'bank_gateway');
check('participant, POC team and admins can read the row',
    $pay['$permissions'] === ['read("user:user1")', 'read("team:admins")', 'read("team:poc-iim-ranchi")']);

check('start rejects anonymous', throwsCode(fn() => $svc->start('', 'reg1'), 'unauthenticated'));
check('start rejects a user id that is not a plain token', throwsCode(fn() => $svc->start('u"); read("any', 'reg1'), 'unauthenticated'));
check('start rejects another user\'s registration', throwsCode(fn() => $svc->start('user2', 'reg1'), 'not_owner'));
check('start rejects an unknown registration', throwsCode(fn() => $svc->start('user1', 'nope'), 'registration_not_found'));
[, , $svcOff] = fixture('manual_upi');
check('start refuses when the admin has not enabled the gateway', throwsCode(fn() => $svcOff->start('user1', 'reg1'), 'mode_disabled'));

$second = $svc->start('user1', 'reg1');
check('a retry reuses the payment row but gets a fresh order id',
    $second['paymentId'] === $started['paymentId'] && orderIdFrom($second) !== orderIdFrom($started));
check('only one payment row exists', count($store->tables['payments']) === 1);

[$s2, , $svc2] = fixture();
$s2->seed('payments', 'pay9', ['registrationId' => 'reg1', 'mode' => 'manual_upi', 'status' => 'pending_review', 'amount' => 942.82]);
check('start refuses while a manual UTR is under review', throwsCode(fn() => $svc2->start('user1', 'reg1'), 'payment_under_review'));
[$s3, , $svc3] = fixture();
$s3->seed('payments', 'pay8', ['registrationId' => 'reg1', 'mode' => 'manual_upi', 'status' => 'verified', 'amount' => 942.82]);
check('start refuses when already paid', throwsCode(fn() => $svc3->start('user1', 'reg1'), 'already_paid'));

// --- callback ---------------------------------------------------------------
[$store, $gateway, $svc] = fixture();
$started = $svc->start('user1', 'reg1');
$oid = orderIdFrom($started);
$pid = $started['paymentId'];

$bad = callbackFor($gateway, $oid, '942.82', 'success');
$bad['sig'] = str_repeat('0', 64);
check('forged signature is rejected', throwsCode(fn() => $svc->callback($bad), 'invalid_callback'));
check('forged signature changes nothing', $store->getRow('payments', $pid)['status'] === 'pending');

$tampered = callbackFor($gateway, $oid, '1.00', 'success');
$tampered['amount'] = '942.82';
check('tampered amount breaks the signature', throwsCode(fn() => $svc->callback($tampered), 'invalid_callback'));

check('callback for an unknown order is rejected',
    throwsCode(fn() => $svc->callback(callbackFor($gateway, 'zzzxabcdef', '942.82', 'success')), 'unknown_order'));

$out = $svc->callback(callbackFor($gateway, $oid, '942.82', 'success'));
$pay = $store->getRow('payments', $pid);
check('valid success verifies the payment', $pay['status'] === 'verified' && $out['outcome'] === 'success');
check('verification records the bank reference and system reviewer',
    str_starts_with($pay['gatewayRef'], 'MOCK') && $pay['reviewedBy'] === 'system:bank-pay');
check('redirect goes to the dashboard', $out['redirect'] === 'https://site.example.test/dashboard?pay=success');

$events = array_column($store->tables['payment_events'], 'action');
check('audit log has start and verified events', $events === ['gateway_started', 'gateway_verified']);
check('audit log rows hold only actor, action, ref, time',
    array_keys(array_diff_key(array_values($store->tables['payment_events'])[0], ['$id' => 1, '$permissions' => 1]))
        === ['actor', 'action', 'paymentRef', 'at']);

$again = $svc->callback(callbackFor($gateway, $oid, '942.82', 'success'));
check('replayed callback is idempotent', $again['outcome'] === 'success'
    && count($store->tables['payment_events']) === 2);
$late = $svc->callback(callbackFor($gateway, $oid, '942.82', 'failed'));
check('a late failure never downgrades a verified payment',
    $late['outcome'] === 'success' && $store->getRow('payments', $pid)['status'] === 'verified');

[$store, $gateway, $svc] = fixture();
$started = $svc->start('user1', 'reg1');
$out = $svc->callback(callbackFor($gateway, orderIdFrom($started), '942.82', 'failed'));
$pay = $store->getRow('payments', $started['paymentId']);
check('bank failure marks the payment failed', $out['outcome'] === 'failed' && $pay['status'] === 'failed');
$retry = $svc->start('user1', 'reg1');
check('after a failure the participant can retry', $store->getRow('payments', $retry['paymentId'])['status'] === 'pending');

[$store, $gateway, $svc] = fixture();
$started = $svc->start('user1', 'reg1');
$out = $svc->callback(callbackFor($gateway, orderIdFrom($started), '1.00', 'success'));
$pay = $store->getRow('payments', $started['paymentId']);
check('underpaying is never verified', $out['outcome'] === 'failed' && $pay['status'] === 'failed'
    && $pay['rejectionReason'] === 'amount_mismatch');

[$store, $gateway, $svc] = fixture();
$started = $svc->start('user1', 'reg1');
$out = $svc->callback(callbackFor($gateway, orderIdFrom($started), '942.82', 'pending'));
check('a pending result leaves the payment pending',
    $out['outcome'] === 'pending' && $store->getRow('payments', $started['paymentId'])['status'] === 'pending');

// --- gateways ---------------------------------------------------------------
check('unconfigured bank gateway fails closed on start', (function () {
    try {
        (new UnconfiguredGateway('sbiepay'))->buildRequest(new PaymentOrder('a', '1.00', 'u'));
    } catch (GatewayNotConfigured) {
        return true;
    }
    return false;
})());
check('unconfigured bank gateway rejects every callback', (function () {
    try {
        (new UnconfiguredGateway('eazypay'))->parseCallback(['status' => 'success']);
    } catch (InvalidCallback) {
        return true;
    }
    return false;
})());
check('mock gateway refuses a short secret', (function () {
    try {
        new MockGateway('short', PUBLIC_URL);
    } catch (GatewayNotConfigured) {
        return true;
    }
    return false;
})());

// --- Appwrite REST client ---------------------------------------------------
$calls = [];
$http = function (string $method, string $url, array $headers, ?string $body) use (&$calls): array {
    $calls[] = compact('method', 'url', 'headers', 'body');
    return [200, json_encode(['rows' => [['$id' => 'r1']], '$id' => 'r1'])];
};
$aw = new AppwriteStore('https://sgp.cloud.appwrite.io/v1/', 'proj1', 'key1', 'aarohan', $http);
$aw->listRows('payments', [Q::equal('registrationId', 'reg1'), Q::limit(1)]);
check('list targets the TablesDB rows endpoint with JSON queries',
    str_starts_with($calls[0]['url'], 'https://sgp.cloud.appwrite.io/v1/tablesdb/aarohan/tables/payments/rows?queries[]=')
    && str_contains(urldecode($calls[0]['url']), '{"method":"equal","attribute":"registrationId","values":["reg1"]}'));
check('requests carry project and key headers',
    in_array('X-Appwrite-Project: proj1', $calls[0]['headers'], true)
    && in_array('X-Appwrite-Key: key1', $calls[0]['headers'], true));
$aw->updateRow('payments', 'r1', ['status' => 'verified']);
check('update is a PATCH of {data}', $calls[1]['method'] === 'PATCH' && $calls[1]['body'] === '{"data":{"status":"verified"}}');
$aw404 = new AppwriteStore('https://x/v1', 'p', 'k', 'aarohan', fn() => [404, '{}']);
check('getRow returns null on 404', $aw404->getRow('payments', 'nope') === null);
$aw500 = new AppwriteStore('https://x/v1', 'p', 'k', 'aarohan', fn() => [500, '{"secret":"row data"}']);
check('errors report the status and never echo the body', (function () use ($aw500) {
    try {
        $aw500->getRow('payments', 'x');
    } catch (RuntimeException $e) {
        return $e->getMessage() === 'Appwrite request failed with HTTP 500';
    }
    return false;
})());

// --- request parsing --------------------------------------------------------
$req = (object) ['query' => ['a' => '1', 'n' => ['x']], 'bodyRaw' => 'b=2&a=override',
    'headers' => ['content-type' => 'application/x-www-form-urlencoded']];
check('callback params merge query and form body, body wins, arrays dropped',
    Http::callbackParams($req) === ['a' => 'override', 'b' => '2']);

echo PHP_EOL . ($failures === 0 ? 'All checks passed' : "{$failures} check(s) failed") . PHP_EOL;
exit($failures === 0 ? 0 : 1);
