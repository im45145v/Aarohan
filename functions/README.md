# Appwrite Functions

Stubs only. Each folder is one Appwrite Function (Node runtime). Secrets
(`APPWRITE_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `QR_TOKEN_SECRET`)
are set as Function env vars in the Appwrite console. They are never in the repo,
never in Netlify and never `NEXT_PUBLIC_`.

**QR_TOKEN_SECRET**: A random 32+ character string used to sign QR tokens. Generate with:

```bash
openssl rand -base64 32
```

| Function                               | Purpose                                                                                      |
| -------------------------------------- | -------------------------------------------------------------------------------------------- |
| `bank-pay-start` / `bank-pay-callback` | PHP. Online bank payment: start (users) and bank callback (public). See `bank-pay/README.md` |
| `razorpay-create-order`                | Idempotent order creation behind the admin Razorpay switch                                   |
| `razorpay-verify`                      | HMAC check of the checkout signature                                                         |
| `razorpay-webhook`                     | Signed webhook handler, idempotent on Razorpay IDs                                           |
| `set-college-logo`                     | POC can set only their own college's logo (team check server-side)                           |
| `create-registration`                  | Creates the signed-in user's registration with POC/admin read permissions                    |
| `set-visibility`                       | Admin-only: saves page visibility and syncs events/venues/results read permissions           |
| `set-payment`                          | Admin-only: updates settings/payment (UPI ID, payee, fee, instructions, UPI note)            |
| `approve-registration`                 | POC/admin approve or reject; emails the participant when status becomes approved             |
| `submit-utr`                           | Validates and records a 12-digit UTR; flags duplicates                                       |
| `review-payment`                       | Admin-only: verifies or rejects a payment with reason                                        |
| `resolve-participant-names`            | Staff-only: resolves Appwrite account names for POC/admin registration cards                 |
| `email-gateway-skeleton`               | Planned UTR matching from UPI alert emails                                                   |
| `generate-qr-token`                    | Generate signed QR token for authenticated user's pass (uses `QR_TOKEN_SECRET`)              |
| `verify-qr-token`                      | Staff-only: verify QR token and return participant details                                   |
| `mark-check-in`                        | Staff-only: mark participant as checked in; requires payment `verified`                      |

`_shared/log-payment-event.ts` is the only writer for `payment_events` and
accepts only `actor`, `action` and `paymentRef`.

`approve-registration` emails the participant when a registration is approved
or rejected. `review-payment` emails them when a payment is verified or
rejected. The decision is saved even when the email cannot be sent
(`emailSent: false`). Before mail can go out:

- Enable one Messaging email provider (SMTP or another) and set its From address to `COMMITTEE_EMAIL`.
- On `approve-registration` and `review-payment`, set `COMMITTEE_EMAIL` (reply-to) and `NEXT_PUBLIC_SITE_URL` (links point at `/dashboard` or `/register?edit=1`).
- Give the function key `messages.write` and `users.read`. The execution's dynamic key is tried first, then `APPWRITE_API_KEY`.

Authenticated Functions (`create-registration`, `approve-registration`, `submit-utr`, `review-payment`, `set-visibility`, `set-payment`, QR/check-in suite, `resolve-participant-names`) identify the caller from Appwrite's injected `x-appwrite-user-id` header. Call them with `functions.createExecution` from the **browser session** (see `src/lib/appwrite/*.ts`). Do not wrap them in Next.js route handlers that use a session-less Appwrite client — those executions run unauthenticated.

`mark-check-in` requires registration `approved` **and** payment `verified`. There is no legacy `"submitted"` payment status; fee waivers stay unused and do not bypass payment.

## Building and Deploying

Each function is bundled with esbuild, targeting Node 20 runtime. The bundler
combines `src/main.ts` with `../_shared` (and `../../src` where imported) into
`dist/main.js`.

### Building Functions

```bash
# Build all functions at once from the repo root
npm run functions:build

# Or build a single function
cd functions/create-registration
npm run build
```

### Deploying with Appwrite CLI

1. **Install the Appwrite CLI** (if not already installed):

   ```bash
   npm install -g appwrite-cli
   ```

2. **Login to your Appwrite instance**:

   ```bash
   appwrite login
   ```

3. **Link your project** (first time only):

   ```bash
   appwrite init project
   # Enter your project ID when prompted
   ```

4. **Set environment variables** in the Appwrite console for each function:
   - Navigate to Functions → [Function Name] → Settings → Variables
   - Add the required variables (see the table above for which functions need which vars)
   - Common variables: `APPWRITE_API_KEY`
   - Razorpay functions: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`

5. **Deploy all functions**:

   ```bash
   # Build first
   npm run functions:build

   # Then deploy
   appwrite push functions
   ```

6. **Deploy a single function**:

   ```bash
   cd functions/create-registration
   npm run build
   appwrite push function
   ```

The `appwrite.json` at the repo root defines all functions with their runtime,
entrypoints, execute permissions, and environment variable names (values are set
in the Appwrite console, never committed to the repo).
