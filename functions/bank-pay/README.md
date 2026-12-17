# bank-pay (PHP, Appwrite Functions)

Online payment through the college's bank (SBI or ICICI). One codebase, two
Appwrite Functions, so each gets the right access level:

| Function            | Entrypoint         | Execute | Called by                                 |
| ------------------- | ------------------ | ------- | ----------------------------------------- |
| `bank-pay-start`    | `src/start.php`    | `users` | The app, via `functions.createExecution`  |
| `bank-pay-callback` | `src/callback.php` | `any`   | The bank and the user's browser returning |

```
Dashboard "Pay online" ──createExecution──▶ bank-pay-start
   (browser session)                          · amount from settings/payment, never the request
                                              · creates/reuses the payments row (pending)
   ◀── { action, method, fields } ────────────┘
   │ browser submits to the bank
   ▼
 Bank ──POST /callback──▶ bank-pay-callback
                           · gateway verifies the bank's signature (else 400, no writes)
                           · order and amount must match the pending row
                           · payments row → verified, gatewayRef saved, audit row written
                          ──303──▶ SITE/dashboard?pay=success|failed|pending
```

Only an authenticated callback can mark a payment `verified`. Participants cannot.
`mark-check-in` already requires `verified`, so a paid participant's gate pass works
with no extra step.

## Files

| File                                   | What                                                              |
| -------------------------------------- | ----------------------------------------------------------------- |
| `src/PaymentService.php`               | All bank-independent logic: start, callback, idempotency, audit   |
| `src/Gateway.php`                      | The one bank-specific interface (`buildRequest`, `parseCallback`) |
| `src/Gateways/MockGateway.php`         | Stand-in bank for development and dry runs                        |
| `src/Gateways/UnconfiguredGateway.php` | `sbiepay` / `eazypay` placeholder: fails closed                   |
| `src/AppwriteStore.php`                | REST client for TablesDB (no Composer dependencies)               |
| `tests/run.php`                        | 36 checks: `npm run test:php` (needs Docker)                      |

## Environment (set on **both** Functions in the Appwrite console)

| Variable               | Value                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `PAYMENT_GATEWAY`      | `mock` (testing) \| `sbiepay` \| `eazypay`                                            |
| `BANK_PAY_PUBLIC_URL`  | The `bank-pay-callback` Function's public URL (its Domains tab), no trailing slash    |
| `NEXT_PUBLIC_SITE_URL` | The site URL the user returns to                                                      |
| `MOCK_GATEWAY_SECRET`  | `mock` only: 16+ random chars (`openssl rand -base64 24`)                             |
| `APPWRITE_API_KEY`     | Optional fallback. The execution's dynamic key (from the scopes below) is used first |
| bank credentials       | Added with the real adapter (merchant ID, keys). Function env only, never in the repo |

Scopes for both Functions: `databases.read`, `tables.read`, `rows.read`, `rows.write`.
Never set `PAYMENT_GATEWAY=mock` in production: its `/mock-bank` page can mark any order paid.

## Deploy and test (needs your approval at each Appwrite step)

1. `npm run appwrite:setup`: adds the `bank_gateway` mode and `payments.gatewayRef` column. Idempotent, additive.
2. `appwrite push functions` for `bank-pay-start` and `bank-pay-callback`.
   Both entries share `path: functions/bank-pay`; if your CLI version rejects that, push the folder
   twice with the entrypoint set per Function in the console.
3. Add a domain to `bank-pay-callback`, set `BANK_PAY_PUBLIC_URL` on both, redeploy.
4. Dry run with `PAYMENT_GATEWAY=mock`: Admin → Settings → Payment method → "Online via bank gateway",
   then Dashboard → Pay online → the mock bank page → Pay (success). The payment turns `verified`.
5. Switch back to manual UPI any time from the same admin setting. Nothing else changes.

## Adding the real bank (SBIePay or ICICI Eazypay)

Needs the bank's integration spec and UAT credentials. Then:

1. Create `src/Gateways/<Bank>Gateway.php` implementing `Gateway`:
   - `buildRequest`: build the encrypted/signed request exactly as the spec says; return the bank URL,
     method and form fields.
   - `parseCallback`: verify the bank's signature/hash with `hash_equals` and throw `InvalidCallback`
     on any mismatch. Return a `CallbackResult` only for authenticated data.
2. Return it from `GatewayFactory::fromEnv()` instead of `UnconfiguredGateway`.
3. Add its checks to `tests/run.php` using the bank's published test vectors.
4. If the bank needs a fixed outbound IP (for status-check or refund APIs), see the hosting
   fallback in the project notes: the same code runs in a small container with a static IP.

Order IDs are `<paymentRowId>x<6 hex>`: alphanumeric, 27 characters, unique per attempt.
If the bank has a different length or charset rule, adapt it inside the gateway, not in `PaymentService`.
