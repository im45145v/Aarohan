# Aarohan 3.0

Website for **Aarohan 3.0**, the inter-IIM sports fest hosted by IIM Ranchi at
Khelgaon Sports Complex, Ranchi, 25–27 December 2026.
_Three Days. One Arena. Endless Glory._

This is the foundation scaffold: app shell, design tokens, config, Appwrite
schema as code, Function stubs. Features are placeholders with TODOs.

## Architecture

```
Next.js 16 (App Router, TS strict, Tailwind v4)  ── deployed on Netlify
   │  appwrite (web SDK, public endpoint + project ID only)
   ▼
Appwrite Cloud (sgp)
   ├─ TablesDB "aarohan": colleges, registrations, events, venues, results,
   │                      payments, payment_events, settings
   ├─ Teams: admins, poc-<college-slug> × 5
   ├─ Storage: college-logos (png/jpg/webp, 2 MB)
   └─ Functions (node-appwrite, secrets in Function env):
        sbi-epay-initiate, sbi-epay-callback,
        razorpay-create-order, razorpay-verify, razorpay-webhook (deprecated stubs),
        set-college-logo, email-gateway-skeleton, generate-qr-token,
        verify-qr-token, mark-check-in
```

| Path                    | What                                                                                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/*`             | Routes: `/` (Home), plus everything else under `(site)/`: `/register`, `/schedule`, `/medals`, `/dashboard`, `/venues`, `/admin`, `/poc`, plus `manifest.ts`, `loading.tsx`, icons |
| `src/styles/tokens.css` | Ludo's design tokens v0.3 (light and dark themes, glass, slash mark), copied verbatim. Replace the file to update                                                                  |
| `src/config/env.ts`     | The one config module. Every URL, ID and address comes from env                                                                                                                    |
| `src/data/`             | Fest facts, the sports list (single source of sport IDs), colleges                                                                                                                 |
| `src/lib/appwrite/`     | Resource IDs, browser client, row-permission helpers                                                                                                                               |
| `scripts/`              | `appwrite-setup.ts`, `seed-placeholders.ts`, `appwrite-verify.ts` (run by hand only)                                                                                               |
| `functions/`            | Appwrite Function stubs and the `payment_events` log helper                                                                                                                        |
| `docs/brand/`           | Brand guideline slides (colour, typography)                                                                                                                                        |
| `public/brand/`         | Wordmarks (`-dark` for charcoal grounds, `-light` for paper) and favicon                                                                                                           |

Appwrite 1.8+ renamed collections → tables, attributes → columns, documents →
rows, documentSecurity → rowSecurity. The code uses the new names.

## Environment

Copy `.env.example` to `.env.local`. Never commit real keys.

| Variable                                                            | Where                    | Purpose                                                                                                                                                        |
| ------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                              | Render, local            | Canonical URL                                                                                                                                                  |
| `NEXT_PUBLIC_APPWRITE_ENDPOINT`                                     | Render, local            | `https://sgp.cloud.appwrite.io/v1`                                                                                                                             |
| `NEXT_PUBLIC_APPWRITE_PROJECT_ID`                                   | Render, local            | `6b141dff00334baf17d8`                                                                                                                                         |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID`                                       | Netlify (unused)         | Deprecated Razorpay publishable key ID (stubs only)                                                                                                            |
| `COMMITTEE_EMAIL`                                                   | Netlify, Functions       | **One** value used as SMTP sender, approval-email reply-to and privacy contact. Now `malla.ashish25b@iimranchi.ac.in`, later `sport.committee@iimranchi.ac.in` |
| `APPWRITE_API_KEY`                                                  | Functions, scripts, Netlify callback relay | Server key. Never `NEXT_PUBLIC_`. Required on Netlify for `/api/payments/sbi/callback`                                                          |
| `SBI_EPAY_MERCHANT_ID`, `SBI_EPAY_MERCHANT_KEY`, `SBI_EPAY_MODE`    | Functions only           | SBI ePay merchant credentials (`test` or `live`). AES key never in the browser                                                                                 |
| `SBI_EPAY_AGGREGATOR_ID`, `SBI_EPAY_ACCOUNT_IDENTIFIER`             | Functions only           | Optional; aggregator defaults to `SBIEPAY`                                                                                                                     |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Functions only           | Deprecated Razorpay credentials (stubs return 503)                                                                                                             |
| `NEXT_PUBLIC_FEE_INR`                                               | Netlify, local           | Per-person fee shown on public pages (default 942.82; the source of truth for payment is `settings/payment`)                                                   |
| `SEED_UPI_ID`, `SEED_PAYEE_NAME`                                    | local seed only          | Written into `settings/payment` for a future UPI re-enable; never read by live checkout                                                                        |

`COMMITTEE_EMAIL` is the committee's single address (SMTP sender, reply-to).

## Develop

```bash
npm install
npm run dev          # http://localhost:3000
npm run lint         # ESLint, zero warnings
npm run typecheck    # next typegen + tsc
npm run build
npm run format       # Prettier
npm test             # unit tests (tsx --test)
```

## Screens, sign-in and dev flags

Mobile-first screens follow Ludo's mocks (`screens.html`) with tokens from
`src/styles/tokens.css`: Home, Register, Schedule (live timeline), Medals,
Venues (`/venues/[slug]` deep links), Dashboard, and a 5-tab bar plus a desktop
side menu. Every menu item gets an icon from one file, `src/components/NavIcon.tsx`
(lucide-react, 2px stroke, `currentColor`).

- Public pages fetch through the Appwrite web SDK with no session. Medals read
  only `published` results.
- Sign-in is passwordless: email OTP (`createEmailToken` + `createSession`) or a
  magic link whose callback is `${NEXT_PUBLIC_SITE_URL}/auth/callback`.
- `/dashboard` redirects to `/sign-in` without a session (client-side gate;
  Appwrite row permissions are the real protection).
- Registration is created by the `create-registration` Function (functions/),
  because a browser cannot grant POC-team permissions. It must be deployed
  with Function ID `create-registration` and execute access `users`.
- The Appwrite project needs each site hostname (localhost, the production domain)
  added as a **Web platform**, or browsers block the SDK calls.

Dev-only flags (ignored when `NODE_ENV=production`): `NEXT_PUBLIC_DEV_FIXTURES=1`
shows sample events/venues/results; `NEXT_PUBLIC_AUTH_MOCK=1` fakes sign-in
(code `123456`, no emails sent); `NEXT_PUBLIC_AUTH_MOCK_SIGNED_IN_AS=admin@example.com`
starts signed in (`admin@` sees staff menu, `pending@` shows a pending registration).

`npm test` runs the registration-validation and medal-ranking unit tests.

## Look and feel (v0.3)

Ludo's v0.3 redesign: glass over photography, light and dark themes, slanted Anton headings.

- **Themes:** tokens in `src/styles/tokens.css` (Ludo's file, copied verbatim) define semantic variables (`--bg`, `--fg`, `--glass`...). With nothing stored the site follows `prefers-color-scheme`. The sun/moon toggle (mobile header) and the light/system/dark toggle (desktop nav) set `data-theme` on `<html>` and keep the choice in `localStorage` (`aarohan-theme`). An inline script in `<head>` (`THEME_INIT_SCRIPT` in `src/lib/theme.ts`) applies it before first paint, so there is no flash.
- **Glass:** the `.glass` class (22px backdrop blur) is on the nav, stat strip, tab bar, form card, footer and live cards. It falls back to a solid panel under `@supports not (backdrop-filter)` and `prefers-reduced-transparency`.
- **Colour in code:** use the theme-aware utilities (`bg-bg`, `bg-bg-2`, `text-fg`, `text-fg-2`, `text-fg-3`, `border-line`, `text-link`) or the CSS variables. Never hard-code a hex. The five ribbon colours appear only in the slash mark beside the wordmark (`src/components/Wordmark.tsx`); there are no ribbon bars anywhere. Gold is a fill (Register button, active tab pill, medal chips) or display text on dark photos, never text on paper.
- **Slanted headings:** `.it` applies `transform: skewX(-8deg)`. Anton has no italic and `font-style: italic` is never used. Anton stays uppercase at 20px or more; Montserrat is 400 and 700 only.
- **Layout:** under 1024px there is a header (wordmark, theme flip, menu sheet) and a floating glass tab bar with a gold active pill. From 1024px up there is a glass nav (links, theme toggle, account menu, Register) and a glass footer. Home owns its full-bleed hero; every other screen sits in the `(site)` route group, which supplies the page frame (`.page`).
- **Component CSS:** `src/styles/aarohan.css`, ported from Ludo's `mobile.html` and `desktop.html`.
- **Photos:** all placeholders, listed in `docs/PLACEHOLDER-PHOTOS.md`.
- **Sample content:** Schedule and Medals show a "Sample" tag while dev fixtures stand in for real data, and Home's "Three days" preview is labelled "Sample fixtures".

## Page visibility

Admins decide who can see **Schedule**, **Medals** and **Venues**. Each page has one level:

| Level        | Who can open it                    |
| ------------ | ---------------------------------- |
| Hidden       | admins only (default)              |
| Staff        | admins and any `poc-*` team member |
| Participants | any signed-in user                 |
| Public       | everyone                           |

A page the viewer can't see doesn't exist for them. It is missing from the tab bar, side menu, Home, Dashboard and sign-in links, and its URL (and subroutes) return the site's normal 404 with a real 404 status. Hidden routes are not prefetched, are left out of `sitemap.xml`, and any page that isn't public is `noindex`.

- **One rule set:** `src/lib/visibility.ts` (`canView` and friends) drives every menu, link, bar and the proxy. `tests/visibility.test.ts` covers the matrix.
- **404 gating:** `src/proxy.ts` rewrites gated URLs to a nonexistent path for viewers who can't see them. The viewer role comes from an httpOnly cookie (`aarohan_jwt`) that the browser keeps in sync through `/api/session`; the proxy verifies it against Appwrite and fails closed.
- **Admin settings:** `/admin/settings` has page-visibility controls (one card per page, "Save visibility") and a Payment section (UPI ID, payee name, fee via `set-payment`). Switching a page to Public asks for confirmation first.
- **Server-side enforcement:** the `set-visibility` Function (admin only) writes the `settings/visibility` row and syncs table and row permissions for events, venues and results. The `visibility` row itself is readable by everyone (the levels are not secret).
- **Seeding:** `npm run appwrite:visibility` seeds the row as all hidden if missing (never overwrites) and re-applies permissions from the stored levels.
- **Deploying:** deploy `functions/set-visibility` like the other Functions (see `functions/README.md`). Until it is deployed, Save visibility only works in mock mode.
- **Caveat:** `npm run appwrite:setup` skips permissions on visibility-managed tables. If you run it from a branch that predates this feature it resets them, so run `npm run appwrite:visibility` afterwards.
- **Dev:** `NEXT_PUBLIC_DEV_VISIBILITY` (for example `timeline=public,medals=staff`) sets levels with fixtures on; unset means all public. Ignored in production.

## Appwrite setup and seed

These scripts change the live Appwrite project. They read `.env.local`, refuse
to run in CI or production builds, and are never part of `build`.

```bash
npm run appwrite:setup    # idempotent: create missing, update existing columns/indexes/teams/bucket
npm run appwrite:seed     # placeholder colleges, POC/admin accounts, settings/payment
npm run appwrite:seed -- --force   # also overwrite settings/payment from SEED_* env
npm run appwrite:verify   # read-only listing of what exists
```

`seed-placeholders.ts` creates obviously fake accounts with no password:
`Central Admin (placeholder)` `<admin@example.com>` in `admins`, and
`POC – <IIM> (placeholder)` `<poc-<slug>@example.com>` in each `poc-<slug>`
team. Replace them from the admin panel: invite the real person to the team,
then remove the placeholder member and user.

## Payments

- **SBI ePay is the live gateway** (`activeMode=sbi_epay`, `sbiEpayEnabled`).
  Fee, payee name and participant instructions live in `settings/payment`
  (edited on `/admin/settings` via `set-payment`). After POC approval, the
  dashboard starts checkout through `sbi-epay-initiate` (amount from settings
  only). The browser POSTs opaque `EncryptTrans` to SBI; the bank returns to
  `/api/payments/sbi/callback`, which relays `encData` to `sbi-epay-callback`.
  That Function decrypts, **double-verifies** with SBI `statusQuery`, checks
  order id + amount, then marks the payment `verified`. We store only
  `sbiOrderNo` and `sbiRefId` — never card, bank or VPA data.
- **Manual UPI and Razorpay are deprecated but not deleted.** Schema fields,
  Functions and UI remnants stay. `submit-utr` and Razorpay stubs refuse
  traffic (`mode_disabled` / `razorpay_deprecated`). Admin cannot activate
  those modes until `ACTIVE_PAYMENT_MODES` in `src/lib/appwrite/ids.ts` is
  widened again.
- **Email gateway** remains a skeleton for future UTR matching.
- `payment_events` is an audit log of `actor`, `action`, `paymentRef`, `at`
  only, written through `functions/_shared/log-payment-event.ts`.
- `payments.utr` / `sbiOrderNo` unique indexes block double-claims (nulls on
  unused columns do not collide).
- `review-payment` still lets admins verify/reject edge cases and emails the
  participant. Needs Messaging, `COMMITTEE_EMAIL` and `NEXT_PUBLIC_SITE_URL`.

## Privacy rules (DPDP Act)

- No phone numbers or emails on any public page. A registration row holds the
  participant's roll no, phone and email; only that participant, their college's
  POC team and admins can read it (row permissions).
- `registrations.gender` is **private**: used only to place a participant in a
  men's or women's category. Never shown publicly or on the medal table.
- POC access is enforced by Appwrite row permissions (`rowSecurity` on), not
  only by UI filtering: each registration row is readable by its participant
  and by its college's `poc-<slug>` team only (plus `admins`). POCs have read,
  not update; approvals go through the `approve-registration` Function. See
  `src/lib/appwrite/permissions.ts`.
- Results become public only when published (row gets `read("any")`).
- Keys only in Function env. The browser gets only the public endpoint,
  project ID (and a deprecated Razorpay key ID slot).
- No participant photos yet.

## Registration and teams

The form has exactly: Name, Roll no, Phone number, Mail ID (the signed-in email,
read-only), College, Gender (Male / Female) and Participating in. Men see the
men's events plus the open ones; women see the women's events plus the open
ones (`gender` on each entry in `src/data/sports.ts`: men | women | open).
Changing gender unticks events that no longer fit. The `create-registration`
Function re-validates everything: required fields, phone format, a non-empty
sports list, every sport allowed for the gender, an email matching the session
user, and a valid college. While a registration is pending or rejected, the
participant can correct it from the dashboard (`/register?edit=1`). Saving a
rejected registration sends it back to pending. An approved registration cannot
be changed.

When a POC or admin approves or rejects the registration, the
`approve-registration` Function emails that address. Approval links to
`/dashboard` for the QR pass and payment. Rejection links back to the form.
Both need an enabled Appwrite Messaging email provider (From address
`COMMITTEE_EMAIL`) plus `COMMITTEE_EMAIL` and `NEXT_PUBLIC_SITE_URL` on the
function. A mail failure leaves the decision in place and tells the staff member.

Everyone registers **individually** for every event, including the Team
sports (Chess, Lawn Tennis, Table Tennis). **Teams are on hold**: there is no
team UI. `registrations.teamId` is reserved for a future `teams` table.

The sports list is the 15 official registration-form entries in
`src/data/sports.ts` (Athletics is one combined Men & Women entry). IIM Ranchi
is marked `isHost` in the colleges table and its students can register; all
five IIMs appear in the registration dropdown.

## Check-in

The `/admin/check-in` page (staff only: admins and all POCs) scans QR passes at
the venue gate. The QR holds a signed opaque token (not personal details) that
encodes only the registration ID. The scanner:

- Opens the phone camera via html5-qrcode
- Verifies the token server-side (`verify-qr-token` Function)
- Shows name, college, sports, registration status and payment status
- Displays a big green result when approved + payment `verified`, red otherwise
- Marks the participant as checked in (`mark-check-in` Function), which also
  requires payment `verified` server-side (fail closed if unpaid)

Tokens are signed with HMAC-SHA256 using `QR_TOKEN_SECRET` (Function env var).
The Dashboard fetches its token from `generate-qr-token` (authenticated call).
`registrations.checkedIn`, `checkedInAt` and `checkedInBy` track gate entry.
See `docs/CHECK_IN_DEPLOYMENT.md` for deploy steps.

POC/admin registration cards show the Appwrite account name (via
`resolve-participant-names`, with the denormalized `registrations.name` as
fallback). Email stays available on staff payment review for contact only.

## Brand

Light and dark themes (see "Look and feel" above). Anton for display
(uppercase, never under 20px, never paragraphs), Montserrat 400/700 for text.
Trophy Gold is a fill, or display text on dark photos, and is never text on
Paper. The five ribbon colours appear only in the slash mark beside the
wordmark. Medal colours are fills with Ink text. Guidelines: `docs/brand/`.
Anton is self-hosted under the SIL Open Font License (`src/fonts/OFL.txt`).
