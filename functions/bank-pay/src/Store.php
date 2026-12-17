<?php
declare(strict_types=1);

/** Minimal table access PaymentService needs. Rows are plain associative arrays. */
interface Store
{
    public function getRow(string $table, string $rowId): ?array;

    /** @param list<array<string, mixed>> $queries built with Q:: */
    public function listRows(string $table, array $queries): array;

    /** @param list<string> $permissions */
    public function createRow(string $table, array $data, array $permissions): array;

    public function updateRow(string $table, string $rowId, array $data): array;
}

/** Appwrite query objects in their REST JSON form. */
final class Q
{
    public static function equal(string $attribute, string $value): array
    {
        return ['method' => 'equal', 'attribute' => $attribute, 'values' => [$value]];
    }

    public static function orderDesc(string $attribute): array
    {
        return ['method' => 'orderDesc', 'attribute' => $attribute];
    }

    public static function limit(int $n): array
    {
        return ['method' => 'limit', 'values' => [$n]];
    }
}
