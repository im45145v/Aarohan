import { getCommitteeEmail } from "@/config/env";

/**
 * Short privacy notice shown before the registration submit button.
 * The contact address comes from COMMITTEE_EMAIL, the same value used as the
 * SMTP sender and reply-to. It is the committee role mailbox, not a person's
 * contact.
 * TODO(GDPR review): final wording once photo, stream and sponsor answers are in.
 */
export function PrivacyNotice() {
  const email = getCommitteeEmail();
  return (
    <section aria-labelledby="privacy-title" className="border-line-dark bg-charcoal-2 rounded-3 border p-4">
      <h2 id="privacy-title" className="text-title">
        Your data
      </h2>
      <ul className="text-text-2 mt-2 list-disc space-y-1 pl-5">
        <li>
          The Sports Committee of IIM Ranchi uses your details only to run Aarohan 3.0: registration,
          fixtures, check-in and results.
        </li>
        <li>
          Your gender is used only to place you in men&apos;s or women&apos;s categories. It is never shown
          publicly.
        </li>
        <li>Your phone number and email are never shown on any public page.</li>
        <li>Your college&apos;s POC and the organising committee can see your registration.</li>
        <li>
          To see, correct or delete your data, write to{" "}
          {email ? (
            <a className="text-paper font-bold underline" href={`mailto:${email}`}>
              {email}
            </a>
          ) : (
            "the Sports Committee"
          )}
          .
        </li>
      </ul>
    </section>
  );
}
