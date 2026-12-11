"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Lock } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { publicConfig } from "@/config/env";
import { COLLEGES } from "@/data/colleges";
import { sportsForGender, sportShortLabel } from "@/data/sports";
import { fetchMyRegistration, fetchPaymentSettings } from "@/lib/appwrite/data";
import { registrationMessage, submitRegistration } from "@/lib/appwrite/register";
import type { RegistrationRow } from "@/lib/appwrite/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatInr } from "@/lib/format";
import { canUpdateRegistration, GENDER_VALUES, normalizePhone, type GenderValue } from "@/lib/registration";
import { useResource } from "@/lib/useResource";
import { SlashLoader } from "@/components/SlashLoader";
import { SignInPanel } from "@/components/SignInPanel";
import { PhotoHead } from "@/components/PhotoHead";
import { PHOTO_ATHLETICS } from "@/data/placeholders";

const GENDER_LABEL: Record<GenderValue, string> = { male: "Male", female: "Female" };

/** Photo header on top, then whatever the page needs under it. */
function Frame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[640px]">
      <PhotoHead photo={PHOTO_ATHLETICS} eyebrow="Aarohan 3.0 · 25 to 27 Dec" title={title} />
      <div className="-mt-[34px]">{children}</div>
    </div>
  );
}

/** Entry point: OTP first, then route by role after verification. */
export function RegisterFlow() {
  const { status, roles, user } = useAuth();
  const router = useRouter();
  const editing = useSearchParams().get("edit") === "1";
  const userId = status === "user" ? (user?.id ?? "") : "";
  const existing = useResource(
    useCallback(() => (userId ? fetchMyRegistration(userId) : Promise.resolve(null)), [userId]),
  );

  useEffect(() => {
    if (status !== "user") return;
    if (existing.loading) return;

    if (roles.isAdmin) {
      router.replace("/admin");
    } else if (roles.isStaff) {
      router.replace("/poc");
    } else if (existing.data && !(editing && canUpdateRegistration(existing.data.status))) {
      router.replace("/dashboard");
    }
  }, [status, roles.isAdmin, roles.isStaff, existing.loading, existing.data, editing, router]);

  if (status === "loading") return <SlashLoader />;
  if (status === "guest") {
    return (
      <Frame title="Register">
        <div className="form-card glass">
          <h2 className="d mb-2" style={{ fontSize: 26 }}>
            Sign in to continue
          </h2>
          <p className="text-fg-2 text-body mb-4">
            Your registration, QR pass and starred matches live in your account.
          </p>
          <SignInPanel next="/register" />
        </div>
      </Frame>
    );
  }

  if (existing.loading) {
    return (
      <Frame title="Register">
        <div className="form-card glass">
          <SlashLoader />
        </div>
      </Frame>
    );
  }

  if (editing && existing.data && canUpdateRegistration(existing.data.status)) {
    return <RegisterForm initial={existing.data} editing />;
  }
  if (existing.data) return <SlashLoader />;
  return <RegisterForm />;
}

function RegisterForm({ initial, editing = false }: { initial?: RegistrationRow; editing?: boolean }) {
  const { user, setDisplayName } = useAuth();
  const router = useRouter();
  const email = user?.email ?? "";

  const [name, setName] = useState(user?.name ?? "");
  const [rollNo, setRollNo] = useState(initial?.rollNo ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [college, setCollege] = useState(initial?.collegeId ?? "");
  const [gender, setGender] = useState<GenderValue | "">(
    initial?.gender === "male" || initial?.gender === "female" ? initial.gender : "",
  );
  const [sports, setSports] = useState<string[]>(initial?.sports ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const paymentSettings = useResource(fetchPaymentSettings);
  const feeInr = paymentSettings.data?.amount ?? publicConfig.feeInr;

  const events = gender ? sportsForGender(gender) : [];

  // Changing gender unticks anything that no longer fits.
  const pickGender = (g: GenderValue) => {
    setGender(g);
    const allowed = new Set(sportsForGender(g).map((s) => s.id));
    setSports((cur) => cur.filter((id) => allowed.has(id)));
  };
  const toggleSport = (id: string) =>
    setSports((cur) => (cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError("Enter your full name.");
    if (!rollNo.trim()) return setError("Enter your roll number.");
    if (!normalizePhone(phone)) return setError("Enter a valid 10-digit mobile number.");
    if (!college) return setError("Choose your IIM.");
    if (!gender) return setError("Choose Male or Female.");
    if (sports.length === 0) return setError("Pick at least one sport.");
    setBusy(true);
    try {
      await submitRegistration({
        name: name.trim(),
        rollNo: rollNo.trim(),
        phone,
        email,
        collegeId: college,
        gender,
        sports,
      });
      // The Function saved the name; this refreshes it in the signed-in session.
      await setDisplayName(name.trim()).catch(() => undefined);
      router.push("/dashboard");
    } catch (err) {
      setError(registrationMessage(err));
      setBusy(false);
    }
  };

  const mb = "mb-3";
  return (
    <form onSubmit={onSubmit} noValidate>
      <Frame title={editing ? "Update" : "Register"}>
        <div className="form-card glass">
          {editing ? (
            <p className="text-fg-2 text-body mb-4">
              {initial?.status === "rejected"
                ? "Saving sends this back to your POC for review."
                : "You can change this until a POC approves it."}
            </p>
          ) : null}
          <div className={mb}>
            <label htmlFor="name" className="f-label">
              Name
            </label>
            <input
              id="name"
              autoComplete="name"
              placeholder="Full name as on college ID"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field"
            />
          </div>

          <div className={`${mb} grid grid-cols-2 gap-2.5`}>
            <div>
              <label htmlFor="rollNo" className="f-label">
                Roll no
              </label>
              <input
                id="rollNo"
                autoComplete="off"
                placeholder="e.g. 25B041"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="phone" className="f-label">
                Phone number
              </label>
              <input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="10-digit mobile"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="field"
              />
            </div>
          </div>

          <div className={mb}>
            <label htmlFor="email" className="f-label">
              Mail ID
            </label>
            <div className="relative">
              <input
                id="email"
                type="email"
                readOnly
                aria-describedby="email-help"
                value={email}
                className="field"
              />
              <Lock
                size={14}
                strokeWidth={2}
                aria-hidden="true"
                className="text-fg-2 pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
              />
            </div>
            <small id="email-help" className="f-help">
              From your sign-in. Can&apos;t be changed here.
            </small>
          </div>

          <div className={mb}>
            <label htmlFor="college" className="f-label">
              College
            </label>
            <div className="relative">
              <select
                id="college"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="field"
              >
                <option value="" disabled>
                  Select college
                </option>
                {COLLEGES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                strokeWidth={2}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
              />
            </div>
          </div>

          <div className={mb}>
            <fieldset>
              <legend className="f-label">Gender</legend>
              <div className="seg">
                {GENDER_VALUES.map((g) => (
                  <label key={g}>
                    <input
                      type="radio"
                      name="gender"
                      value={g}
                      className="sr-only"
                      checked={gender === g}
                      onChange={() => pickGender(g)}
                    />
                    {GENDER_LABEL[g]}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <fieldset>
            <legend className="f-label w-full">
              <span>Participating in</span>
              <span className="text-link float-right">{sports.length} selected</span>
            </legend>
            {gender ? (
              <>
                <div className="chips-wrap">
                  {events.map((s) => (
                    <label key={s.id} className="chip">
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={sports.includes(s.id)}
                        onChange={() => toggleSport(s.id)}
                      />
                      {sports.includes(s.id) ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : null}
                      {sportShortLabel(s.id)}
                    </label>
                  ))}
                </div>
                <small className="f-help">
                  Showing the events open to {gender === "male" ? "men" : "women"}. Pick as many as you like.
                </small>
              </>
            ) : (
              <p className="f-help">Choose your gender to see the events you can enter.</p>
            )}
          </fieldset>

          {error ? (
            <p role="alert" className="text-body mt-4 font-bold">
              {error}
            </p>
          ) : null}
        </div>
      </Frame>

      <div className="reg-foot glass mx-auto max-w-[640px]">
        <div>
          <p className="text-fg-2 text-caption">Fee per person</p>
          <p className="d" style={{ fontSize: 26, lineHeight: 1.1 }}>
            {formatInr(feeInr)}
          </p>
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary flex-1">
          {busy ? "Saving…" : editing ? "Save changes" : "Continue to payment"}
        </button>
      </div>
    </form>
  );
}
