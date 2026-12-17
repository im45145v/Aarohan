<?php
declare(strict_types=1);

/** Function environment. Secrets are set in the Appwrite console, never in the repo. */
final class Env
{
    public static function get(string $name, ?string $default = null): ?string
    {
        $v = getenv($name);
        return ($v === false || $v === '') ? $default : $v;
    }

    public static function require(string $name): string
    {
        $v = self::get($name);
        if ($v === null) {
            throw new RuntimeException("Function env var {$name} is not set");
        }
        return $v;
    }

    /** Public base URL of the bank-pay-callback Function, no trailing slash. */
    public static function publicUrl(): string
    {
        return rtrim(self::require('BANK_PAY_PUBLIC_URL'), '/');
    }

    /** Public site URL (Next.js app), no trailing slash. */
    public static function siteUrl(): string
    {
        return rtrim(self::require('NEXT_PUBLIC_SITE_URL'), '/');
    }
}
