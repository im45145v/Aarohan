/**
 * Privacy-notice version recorded on each registration at submit time.
 * Bump this when the notice text or consent boxes change, so we know which
 * wording someone agreed to.
 */
export const CONSENT_VERSION = "2026-12-05";

/** Fields the registration server action must set on submit. Never trust a client timestamp. */
export function consentOnSubmit(at = new Date()): { consentAt: string; consentVersion: string } {
  return { consentAt: at.toISOString(), consentVersion: CONSENT_VERSION };
}
