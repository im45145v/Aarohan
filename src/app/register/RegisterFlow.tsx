"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { publicConfig } from "@/config/env";
import { COLLEGES } from "@/data/colleges";
import { sportsForGender, sportShortLabel } from "@/data/sports";
import { fetchMyRegistration } from "@/lib/appwrite/data";
import { registrationMessage, submitRegistration } from "@/lib/appwrite/register";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatInr } from "@/lib/format";
import { GENDER_VALUES, normalizePhone, type GenderValue } from "@/lib/registration";
import { useResource } from "@/lib/useResource";
import { RibbonLoader } from "@/components/Ribbon";
import { SignInPanel } from "@/components/SignInPanel";
import { EmptyState } from "@/components/ui";

const GENDER_LABEL: Record<GenderValue, string> = { male: "Male", female: "Female" };

/** Sign in first, then the form. The submit calls the create-registration Function. */
export function RegisterFlow() {
  const { status } = useAuth();
  if (status === "loading") return <RibbonLoader />;
  if (status === "guest") {
    return (
      <div className="max-w-md">
        <h1 className="text-title mb-2">Sign in to register</h1>
        <p className="text-text-2 text-body mb-4">
          Your registration, QR pass and starred matches live in your account.
        </p>
        <SignInPanel next="/register" />
      </div>
    );
  }
  return <RegisterForm />;
}

function RegisterForm() {
  const { user, setDisplayName } = useAuth();
  const router = useRouter();
  const userId = user?.id ?? "";
  const email = user?.email ?? "";
  const existing = useResource(useCallback(() => fetchMyRegistration(userId), [userId]));

  const [name, setName] = useState(user?.name ?? "");
  const [rollNo, setRollNo] = useState("");
  const [phone, setPhone] = useState("");
  const [college, setCollege] = useState("");
  const [gender, setGender] = useState<GenderValue | "">("");
  const [sports, setSports] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (existing.loading) return <RibbonLoader />;
  if (existing.data) {
    return (
      <div className="max-w-md">
        <EmptyState title="You've already registered.">
          <Link href="/dashboard" className="underline">
            Open your dashboard
          </Link>{" "}
          to see your status and QR pass.
        </EmptyState>
      </div>
    );
  }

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

  const field = "border-text-3 bg-charcoal rounded-1 text-body h-11 w-full border px-3";
  const label = "text-caption mb-1.5 block font-bold";

  return (
    <form onSubmit={onSubmit} noValidate className="pb-24">
      <h1 className="text-title mb-4">Register</h1>

      <div className="mb-3">
        <label htmlFor="name" className={label}>
          Name
        </label>
        <input
          id="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={field}
        />
      </div>

      <div className="mb-3">
        <label htmlFor="rollNo" className={label}>
          Roll no
        </label>
        <input
          id="rollNo"
          autoComplete="off"
          value={rollNo}
          onChange={(e) => setRollNo(e.target.value)}
          className={field}
        />
      </div>

      <div className="mb-3">
        <label htmlFor="phone" className={label}>
          Phone number
        </label>
        <input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={field}
        />
      </div>

      <div className="mb-3">
        <label htmlFor="email" className={label}>
          Mail ID
        </label>
        <input id="email" type="email" readOnly value={email} className={`${field} text-text-2`} />
      </div>

      <div className="mb-3">
        <label htmlFor="college" className={label}>
          College
        </label>
        <select id="college" value={college} onChange={(e) => setCollege(e.target.value)} className={field}>
          <option value="" disabled>
            Choose your IIM
          </option>
          {COLLEGES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="mb-4">
        <legend className={label}>Gender</legend>
        <div className="border-text-3 rounded-1 flex overflow-hidden border">
          {GENDER_VALUES.map((g) => (
            <label
              key={g}
              className={`text-body flex-1 cursor-pointer py-2.5 text-center font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[var(--color-focus)] ${
                gender === g ? "bg-paper text-ink" : "text-text-2"
              }`}
            >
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

      <fieldset className="mb-4">
        <legend className={label}>Participating in</legend>
        {gender ? (
          <ul className="space-y-2">
            {events.map((s) => (
              <li key={s.id}>
                <label className="bg-charcoal-2 border-line-dark rounded-1 flex cursor-pointer items-center gap-3 border px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={sports.includes(s.id)}
                    onChange={() => toggleSport(s.id)}
                    className="h-[18px] w-[18px] shrink-0 accent-[var(--color-blue)]"
                  />
                  <span className="text-body font-bold">{sportShortLabel(s.id)}</span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-text-3 text-caption">Choose your gender to see the events you can enter.</p>
        )}
      </fieldset>

      {error ? (
        <p role="alert" className="text-body mt-4 font-bold">
          {error}
        </p>
      ) : null}

      <div className="border-line-dark bg-charcoal fixed inset-x-0 bottom-0 z-40 border-t px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:left-[248px]">
        <div className="mx-auto flex max-w-3xl items-center gap-2.5 md:px-3">
          <div>
            <p className="text-text-3 text-caption">
              {sports.length} {sports.length === 1 ? "event" : "events"} · fee per person
            </p>
            <p className="font-bold">{formatInr(publicConfig.feeInr)}</p>
          </div>
          <button type="submit" disabled={busy} className="btn-primary h-[50px] flex-1 disabled:opacity-60">
            {busy ? "Saving…" : "Continue to payment"}
          </button>
        </div>
      </div>
    </form>
  );
}
