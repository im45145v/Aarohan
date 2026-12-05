import type { Metadata } from "next";
import { COLLEGES } from "@/data/colleges";
import { SPORT_EVENTS } from "@/data/sports";
import { CONSENT_VERSION } from "@/data/consent";
import { GENDERS } from "@/lib/appwrite/ids";
import { PageTitle } from "@/components/PageTitle";
import { PrivacyNotice } from "@/components/PrivacyNotice";

export const metadata: Metadata = { title: "Register" };

const GENDER_LABEL: Record<(typeof GENDERS)[number], string> = {
  male: "Male",
  female: "Female",
  other: "Other",
};

/**
 * Per-person registration. Everyone registers individually for every sport,
 * including Team sports. Teams are on hold: no team UI.
 * TODO: wire submit to a server action that creates the row with
 * registrationPermissions() using the API key, sets consentAt and
 * consentVersion from consentOnSubmit(), then the payment step
 * (manual UPI by default; settings/payment decides the mode).
 */
export default function RegisterPage() {
  return (
    <div className="max-w-2xl">
      <PageTitle
        title="Register"
        intro="One registration per person. Pick every event you want to play. The fee is the same for everyone."
      />
      <form className="space-y-6" aria-describedby="privacy-title">
        <input type="hidden" name="consentVersion" value={CONSENT_VERSION} />
        <fieldset className="space-y-2">
          <legend className="font-bold">College</legend>
          <select
            name="college"
            required
            defaultValue=""
            className="border-line-dark bg-charcoal-2 rounded-2 w-full border p-3"
          >
            <option value="" disabled>
              Choose your IIM
            </option>
            {COLLEGES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="font-bold">Gender</legend>
          <p className="text-text-2 text-caption">
            Used only to place you in a category. Never shown publicly.
          </p>
          <div className="flex flex-wrap gap-4">
            {GENDERS.map((g) => (
              <label key={g} className="flex items-center gap-2">
                <input type="radio" name="gender" value={g} required />
                {GENDER_LABEL[g]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="font-bold">Events</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {SPORT_EVENTS.map((e) => (
              <label key={e.id} className="border-line-dark rounded-2 flex items-center gap-2 border p-3">
                <input type="checkbox" name="sports" value={e.id} />
                <span>
                  {e.sport} <span className="text-text-3 text-caption">· {e.format}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <PrivacyNotice />

        <fieldset className="space-y-3">
          <legend className="font-bold">Consent</legend>
          <label className="flex items-start gap-2">
            <input type="checkbox" name="consentProcessing" required className="mt-1" />
            <span>
              I agree to the committee processing my details to run Aarohan 3.0. <strong>(Required)</strong>
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" name="consentPublish" className="mt-1" />
            <span>My name and photos may appear on fest results, pages and social posts. (Optional)</span>
          </label>
          <label className="flex items-start gap-2">
            <input type="checkbox" name="consentMarketing" className="mt-1" />
            <span>Send me updates about future IIM Ranchi sports events. (Optional)</span>
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled className="btn-primary cursor-not-allowed opacity-60">
            Registration opens soon
          </button>
          <p className="text-text-2">Fee: ₹942.82 per person</p>
        </div>
      </form>
    </div>
  );
}
