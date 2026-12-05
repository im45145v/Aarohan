import { getCommitteeEmail } from "@/config/env";

/**
 * "Your data" card on the registration screen. Copy is from Ludo's mock
 * (screens.html). The contact is COMMITTEE_EMAIL, the same value used as the
 * SMTP sender and reply-to.
 */
export function PrivacyNotice() {
  const email = getCommitteeEmail();
  return (
    <section
      aria-label="Your data"
      className="bg-charcoal-2 border-line-dark rounded-2 text-caption border p-3 leading-[1.5]"
    >
      <p className="mb-1 font-bold">Your data</p>
      <p className="text-text-2">
        We use your details to run the fest and place you in the right category. Gender is never shown
        publicly. Questions:{" "}
        {email ? (
          <a className="text-paper font-bold underline" href={`mailto:${email}`}>
            {email}
          </a>
        ) : (
          "the committee email"
        )}
        .
      </p>
    </section>
  );
}
