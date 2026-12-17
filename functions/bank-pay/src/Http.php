<?php
declare(strict_types=1);

/** Request helpers for the Appwrite PHP runtime context. */
final class Http
{
    /** Raw body, whichever property this runtime version exposes. */
    public static function rawBody(object $req): string
    {
        foreach (['bodyRaw', 'bodyText'] as $prop) {
            if (isset($req->$prop) && is_string($req->$prop)) {
                return $req->$prop;
            }
        }
        return '';
    }

    /** @return array<string, mixed> */
    public static function jsonBody(object $req): array
    {
        $data = json_decode(self::rawBody($req), true);
        return is_array($data) ? $data : [];
    }

    /**
     * Query string and form body merged (body wins). Banks differ on whether
     * they return the result as a GET query or a POST form.
     *
     * @return array<string, mixed>
     */
    public static function callbackParams(object $req): array
    {
        $params = [];
        if (isset($req->query) && is_array($req->query)) {
            $params = $req->query;
        }
        $raw = self::rawBody($req);
        if (strlen($raw) > 0 && strlen($raw) <= 16384) {
            $type = strtolower((string) ($req->headers['content-type'] ?? ''));
            if (str_contains($type, 'application/json')) {
                $json = json_decode($raw, true);
                if (is_array($json)) {
                    $params = array_merge($params, $json);
                }
            } else {
                parse_str($raw, $form);
                $params = array_merge($params, $form);
            }
        }
        // Only scalar values: nested arrays have no place in a bank callback.
        return array_filter($params, 'is_scalar');
    }

    public static function esc(string $s): string
    {
        return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
