/**
 * test-login
 *
 * Fixed-code sign-in for a short allowlist of review accounts. Nobody else is
 * affected: any email not on TEST_LOGIN_EMAILS gets the normal emailed code.
 *
 * Two calls (body JSON):
 * - { email }        -> { ok, test } says whether the email is an allowlisted account
 * - { email, code }  -> when the code is right, { ok, userId, secret }. The browser
 *                       passes these to account.createSession, so a real Appwrite
 *                       session is created. Wrong code or non-allowlisted: 401.
 *
 * Deploy as Function ID "test-login", runtime Node, execute access "any",
 * env APPWRITE_API_KEY (users.read + users.write), TEST_LOGIN_EMAILS
 * (comma-separated), optional TEST_LOGIN_OTP (six digits, default 676767).
 * Remove TEST_LOGIN_EMAILS to switch it off.
 */
import { ID, Query, Users } from "node-appwrite";
import { functionClient } from "../../_shared/appwrite";
import type { FnContext } from "../../_shared/types";
import { codeMatches, isTestEmail, parseTestEmails, testOtp } from "../../../src/lib/test-login";

export default async function main({ req, res, error }: FnContext) {
  const allowlist = parseTestEmails(process.env.TEST_LOGIN_EMAILS);
  const { email, code } = (req.bodyJson ?? {}) as { email?: unknown; code?: unknown };

  if (!isTestEmail(email, allowlist)) {
    // Same answer as a wrong code so the list cannot be probed with codes.
    return code === undefined
      ? res.json({ ok: true, test: false })
      : res.json({ ok: false, error: "invalid_code" }, 401);
  }
  if (code === undefined) return res.json({ ok: true, test: true });
  if (!codeMatches(code, testOtp(process.env.TEST_LOGIN_OTP))) {
    return res.json({ ok: false, error: "invalid_code" }, 401);
  }

  try {
    const users = new Users(functionClient(req.headers["x-appwrite-key"]));
    const address = (email as string).trim().toLowerCase();
    const found = await users.list({ queries: [Query.equal("email", [address]), Query.limit(1)] });
    const user = found.users[0] ?? (await users.create({ userId: ID.unique(), email: address }));
    const token = await users.createToken({ userId: user.$id });
    return res.json({ ok: true, userId: user.$id, secret: token.secret });
  } catch (e) {
    error(`test-login failed: ${e instanceof Error ? e.message : String(e)}`);
    return res.json({ ok: false, error: "server_error" }, 500);
  }
}
