# Check-in Feature Deployment Guide

This guide walks through deploying the staff check-in scanner feature that uses QR codes to verify and check in participants at the venue gate.

## Overview

The check-in feature consists of:
- Three new Appwrite Functions
- Schema changes to the `registrations` table
- A staff-only `/admin/check-in` page with QR scanner
- Updated Dashboard with signed QR tokens

## 1. Database Schema Update

First, run the schema setup to add the new columns to the `registrations` table:

```bash
npm run appwrite:setup
```

This adds:
- `checkedIn` (boolean, default false)
- `checkedInAt` (datetime, nullable)
- `checkedInBy` (varchar(64), nullable)

## 2. Generate QR Token Secret

Generate a secure random secret for signing QR tokens:

```bash
openssl rand -base64 32
```

**Save this secret** - you'll need to set it as an environment variable for all three functions.

Example output: `4xG8pQm2Bv7Jk9Lp3Hn5Rt6Wd8Ys0Zq1Xa2Cb3Vf4=`

## 3. Deploy Functions to Appwrite

Preferred path (matches the other Functions):

```bash
npm run functions:build
appwrite push functions
```

`appwrite.json` lists `generate-qr-token`, `verify-qr-token`, `mark-check-in`,
`submit-utr`, `set-payment`, and `resolve-participant-names` with entrypoint
`dist/main.js`. Set Function env vars in the Appwrite console (never commit values).

### Auth pattern

These Functions identify the caller from Appwrite's injected
`x-appwrite-user-id` header (same as `create-registration` /
`approve-registration`). The browser must call `functions.createExecution`
while signed in. Staff checks use the API key + Teams memberships.

### 3.1 Function: generate-qr-token

**Purpose**: Generates a signed QR token for the authenticated user's pass.

**Manual Console steps** (if not using `appwrite push`):
1. Function ID `generate-qr-token`, runtime Node 20, execute access `users`
2. Env: `APPWRITE_API_KEY`, `QR_TOKEN_SECRET` (plus Appwrite injects endpoint/project)
3. Build with `cd functions/generate-qr-token && npm run build`
4. Entrypoint: `dist/main.js`

### 3.2 Function: verify-qr-token

**Purpose**: Verifies a QR token and returns participant details (staff only).

Same deploy shape as 3.1. Env must use the **same** `QR_TOKEN_SECRET`.

### 3.3 Function: mark-check-in

**Purpose**: Marks a participant as checked in at the venue gate (staff only).

Same deploy shape as 3.1. **Server gate**: registration must be `approved` and
payment must be `verified`. Unpaid check-ins fail closed with
`Payment not verified`. There is no `"submitted"` payment status in the schema;
fee waivers (`overrideFeeWaived`) are unused and do not bypass payment.

### 3.4 Related: submit-utr

UTR submission also runs as an authenticated Function (`submit-utr`). The
dashboard calls it from the browser session (not via a Next.js API route).

## 4. Function Dependencies

Each function's `package.json` lists `node-appwrite` (^32.6.0). Bundling is
via `npm run functions:build` (esbuild → `dist/main.js`).

## 5. Testing

### 5.1 Test QR Token Generation

As a participant with an approved registration:
1. Sign in to the app
2. Go to `/dashboard`
3. Verify you see a QR code (not a dashed box)
4. The QR should load within a few seconds

If you see "Failed to load QR code":
- Check the `generate-qr-token` function logs in Appwrite
- Verify the function environment variables are set correctly
- Ensure the function has `users` execute access

### 5.2 Test QR Scanning

As an admin or POC:
1. Sign in to the app
2. Navigate to `/admin/check-in` (should appear in staff menu)
3. Click "Start scanning"
4. Grant camera permissions when prompted
5. Scan a participant's QR code from their dashboard

**Expected Result**:
- Participant details appear (name, college, sports)
- Registration status shows "Approved" (green pill)
- Payment status shows "Paid" (green pill)
- Big green banner shows "✓ Ready to check in"
- "Mark checked in" button is enabled

**Test Check-in**:
1. Click "Mark checked in"
2. Should see success message
3. Big green banner changes to "Already checked in"
4. Button disappears or is replaced with "Scan next"

**Test Already Checked In**:
1. Scan the same QR code again
2. Should show "Already checked in" with timestamp
3. No "Mark checked in" button

### 5.3 Test Invalid Scenarios

**Unapproved Registration**:
- Scan QR from pending/rejected registration
- Should show red banner: "✗ Cannot check in"
- Registration status shows "Waiting for POC" or "Not approved"

**Unpaid Registration**:
- Scan QR from approved but unpaid / under-review registration
- Should show red banner: "✗ Cannot check in"
- Payment status shows "Not paid" or "Under review"
- Calling `mark-check-in` directly also fails with `Payment not verified`

**Invalid/Expired Token**:
- Scan a fake or modified QR code
- Should show error: "Invalid or expired token"

**Non-staff Access**:
- As a regular participant, try to access `/admin/check-in`
- Should see: "This area is for the organising committee and college POCs."

## 6. Security Considerations

✅ **What's Secure**:
- QR codes contain **signed opaque tokens**, not personal details
- Tokens use HMAC-SHA256 with a secret key
- Verification happens server-side with admin API key
- Both verify and mark-check-in functions enforce staff (admin/POC) access
- Tokens expire after 1 year

✅ **What to Keep Secret**:
- `QR_TOKEN_SECRET`: Never commit to repo, never expose in client code
- `APPWRITE_API_KEY`: Only in function environment variables

✅ **Access Control**:
- `/admin/check-in` page is gated to staff (RequireStaff component)
- Functions verify team membership before returning data or marking check-in
- Participants can only generate tokens for their own registration

## 7. Monitoring

Check these in Appwrite Console:

**Function Logs**:
- Look for errors in function execution logs
- Each check-in is logged: `Check-in: <registrationId> by <email>`

**Database**:
- Query `registrations` table for `checkedIn = true` to see check-in count
- Check `checkedInAt` timestamps to verify check-ins are recording properly
- Review `checkedInBy` to see which staff members are checking people in

**Useful Queries** (run in Appwrite Console):
```javascript
// Count total check-ins
db.listRows({
  databaseId: "aarohan",
  tableId: "registrations",
  queries: [Query.equal("checkedIn", true)]
})

// Check-ins by college
db.listRows({
  databaseId: "aarohan",
  tableId: "registrations",
  queries: [
    Query.equal("checkedIn", true),
    Query.equal("collegeId", "ranchi")
  ]
})
```

## 8. Troubleshooting

### "Camera permission denied"
- Ensure the site is served over HTTPS (required for camera access)
- On localhost, modern browsers allow camera access over HTTP
- Ask user to grant camera permissions in browser settings

### "Failed to generate token"
- Check `generate-qr-token` function logs
- Verify `QR_TOKEN_SECRET` is set in function environment
- Ensure user is signed in and has an approved registration

### "Invalid or expired token"
- Token may have been tampered with
- Verify all three functions use the **same** `QR_TOKEN_SECRET`
- Check if token is older than 1 year (expiry period)

### "Staff access required"
- User is not in `admins` team or any `poc-*` team
- Verify user's team membership in Appwrite Console
- Check function logs to see which teams the user belongs to

### QR scanner doesn't start
- Browser doesn't support camera API (use modern Chrome/Safari/Firefox)
- Camera is in use by another app
- Check browser console for JavaScript errors

## 9. Post-Deployment Checklist

- [ ] Database schema updated (`npm run appwrite:setup`)
- [ ] `QR_TOKEN_SECRET` generated and stored securely
- [ ] All three functions deployed with correct IDs
- [ ] All function environment variables set (same secret for all)
- [ ] Test as participant: can generate QR token on dashboard
- [ ] Test as admin/POC: can access `/admin/check-in`
- [ ] Test scanning: can verify participant details
- [ ] Test check-in: can mark participant as checked in
- [ ] Test already checked in: shows timestamp, no duplicate check-in
- [ ] Test invalid scenarios: proper error messages
- [ ] Camera permissions work on mobile devices
- [ ] Check function logs: no errors, check-ins are logged

## 10. Rollback Plan

If issues arise, you can roll back:

1. **Disable check-in page**: Remove from navigation or add a feature flag
2. **Keep existing QR codes**: The pass still shows, just without check-in tracking
3. **Database**: The new columns are nullable, so old code still works
4. **Functions**: Can be disabled in Appwrite Console without affecting other features

The check-in feature is **additive** - it doesn't modify existing registration or payment flows.
