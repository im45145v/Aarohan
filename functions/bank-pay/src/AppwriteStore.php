<?php
declare(strict_types=1);

require_once __DIR__ . '/Store.php';

/**
 * Thin REST client for Appwrite TablesDB. No SDK, so the Function builds with
 * no Composer dependencies. The HTTP transport is injectable for tests.
 */
final class AppwriteStore implements Store
{
    /** @var callable(string, string, list<string>, ?string): array{0: int, 1: string} */
    private $http;

    /** @param (callable(string, string, list<string>, ?string): array{0: int, 1: string})|null $http */
    public function __construct(
        private readonly string $endpoint,
        private readonly string $projectId,
        private readonly string $apiKey,
        private readonly string $databaseId = 'aarohan',
        ?callable $http = null,
    ) {
        $this->http = $http ?? [self::class, 'curl'];
    }

    public function getRow(string $table, string $rowId): ?array
    {
        [$status, $body] = $this->request('GET', $this->rowPath($table, $rowId));
        if ($status === 404) {
            return null;
        }
        return $this->decode($status, $body);
    }

    public function listRows(string $table, array $queries): array
    {
        $qs = [];
        foreach ($queries as $q) {
            $qs[] = 'queries[]=' . rawurlencode((string) json_encode($q));
        }
        $path = $this->tablePath($table) . '/rows' . ($qs ? '?' . implode('&', $qs) : '');
        [$status, $body] = $this->request('GET', $path);
        $data = $this->decode($status, $body);
        return $data['rows'] ?? [];
    }

    public function createRow(string $table, array $data, array $permissions): array
    {
        $payload = ['rowId' => 'unique()', 'data' => $data, 'permissions' => $permissions];
        [$status, $body] = $this->request('POST', $this->tablePath($table) . '/rows', $payload);
        return $this->decode($status, $body);
    }

    public function updateRow(string $table, string $rowId, array $data): array
    {
        [$status, $body] = $this->request('PATCH', $this->rowPath($table, $rowId), ['data' => $data]);
        return $this->decode($status, $body);
    }

    private function tablePath(string $table): string
    {
        return '/tablesdb/' . rawurlencode($this->databaseId) . '/tables/' . rawurlencode($table);
    }

    private function rowPath(string $table, string $rowId): string
    {
        return $this->tablePath($table) . '/rows/' . rawurlencode($rowId);
    }

    /** @return array{0: int, 1: string} */
    private function request(string $method, string $path, ?array $payload = null): array
    {
        $headers = [
            'Content-Type: application/json',
            'X-Appwrite-Project: ' . $this->projectId,
            'X-Appwrite-Key: ' . $this->apiKey,
        ];
        $body = $payload === null ? null : json_encode($payload, JSON_THROW_ON_ERROR);
        return ($this->http)($method, rtrim($this->endpoint, '/') . $path, $headers, $body);
    }

    private function decode(int $status, string $body): array
    {
        $data = json_decode($body, true);
        if ($status < 200 || $status >= 300 || !is_array($data)) {
            // Status only: response bodies can echo row data, which is not for logs.
            throw new RuntimeException("Appwrite request failed with HTTP {$status}");
        }
        return $data;
    }

    /** @return array{0: int, 1: string} */
    public static function curl(string $method, string $url, array $headers, ?string $body): array
    {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 15,
            CURLOPT_CONNECTTIMEOUT => 5,
        ]);
        if ($body !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
        }
        $out = curl_exec($ch);
        if ($out === false) {
            $err = curl_error($ch);
            curl_close($ch);
            throw new RuntimeException('Appwrite transport error: ' . $err);
        }
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        curl_close($ch);
        return [$status, (string) $out];
    }
}
