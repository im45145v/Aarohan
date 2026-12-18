/**
 * Fixed-code sign-in for a short allowlist of review accounts (for example a
 * bank's static test). Pure helpers shared by the `test-login` Function and its
 * tests. The allowlist and the code come from Function env, never from code.
 */

export const DEFAULT_TEST_OTP = "676767";

export function parseTestEmails(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isTestEmail(email: unknown, allowlist: string[]): boolean {
  return typeof email === "string" && allowlist.includes(email.trim().toLowerCase());
}

/** The configured code if it is exactly six digits, otherwise the default. */
export function testOtp(raw: string | undefined): string {
  const v = (raw ?? "").trim();
  return /^[0-9]{6}$/.test(v) ? v : DEFAULT_TEST_OTP;
}

/** Compares without bailing out at the first differing character. */
export function codeMatches(given: unknown, expected: string): boolean {
  if (typeof given !== "string") return false;
  const g = given.trim();
  let diff = g.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (g.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  return diff === 0;
}
