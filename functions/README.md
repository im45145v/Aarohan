# Appwrite Functions

Stubs only. Each folder is one Appwrite Function (Node runtime). Secrets
(`APPWRITE_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `QR_TOKEN_SECRET`)
are set as Function env vars in the Appwrite console. They are never in the repo,
never in Netlify and never `NEXT_PUBLIC_`.

**QR_TOKEN_SECRET**: A random 32+ character string used to sign QR tokens. Generate with:
```bash
openssl rand -base64 32
```

| Function                 | Purpose                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------- |
| `razorpay-create-order`  | Idempotent order creation behind the admin Razorpay switch                         |
| `razorpay-verify`        | HMAC check of the checkout signature                                               |
| `razorpay-webhook`       | Signed webhook handler, idempotent on Razorpay IDs                                 |
| `set-college-logo`       | POC can set only their own college's logo (team check server-side)                 |
| `create-registration`    | Creates the signed-in user's registration with POC/admin read permissions          |
| `set-visibility`         | Admin-only: saves page visibility and syncs events/venues/results read permissions |
| `approve-registration`   | POC/admin approve or reject; writes only status and approvedBy                     |
| `email-gateway-skeleton` | Planned UTR matching from UPI alert emails                                         |
| `generate-qr-token`      | Generate signed QR token for authenticated user's pass (uses `QR_TOKEN_SECRET`)    |
| `verify-qr-token`        | Staff-only: verify QR token and return participant details                         |
| `mark-check-in`          | Staff-only: mark participant as checked in at venue gate                           |

`_shared/log-payment-event.ts` is the only writer for `payment_events` and
accepts only `actor`, `action` and `paymentRef`.

TODO: add a bundling step (esbuild) and an `appwrite.json` for deployment.
