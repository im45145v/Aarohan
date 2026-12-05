"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { publicConfig } from "@/config/env";
import { COLLEGES } from "@/data/colleges";
import { CONSENT_VERSION } from "@/data/consent";
import { SPORT_EVENTS, sportShortLabel } from "@/data/sports";
import { fetchMyRegistration } from "@/lib/appwrite/data";
import { registrationMessage, submitRegistration } from "@/lib/appwrite/register";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatInr } from "@/lib/format";
import { GENDER_VALUES, type GenderValue } from "@/lib/registration";
import { useResource } from "@/lib/useResource";
import { RibbonLoader } from "@/components/Ribbon";
import { SignInPanel } from "@/components/SignInPanel";
import { EmptyState, Kicker } from "@/components/ui";

const GENDER_LABEL: Record<GenderValue, string> = { male: "Men's", female: "Women's", other: "Other" };
const TOTAL_STEPS = 3;

/**
 * Step 1 sign in, step 2 pick sports and details, step 3 payment (on the
 * dashboard). The submit calls the create-registration Function.
 */
export function RegisterFlow({ notice }: { notice: ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <RibbonLoader />;
  if (status === "guest") {
    return (
      <div className="max-w-md">
        <StepHeader step={1} />
        <h1 className="text-title mb-2">Sign in to register</h1>
        <p className="text-text-2 text-body mb-4">
          Your registration, QR pass and starred matches live in your account.
        </p>
        <SignInPanel next="/register" />
      </div>
    );
  }
  return <RegisterForm notice={notice} />;
}

function StepHeader({ step }: { step: number }) {
  return (
    <div className="mb-5">
      <Kicker className="text-text-2 mb-3">
        Step {step} of {TOTAL_STEPS}
      </Kicker>
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <div key={i} className={`h-[3px] flex-1 ${i < step ? "bg-paper" : "bg-line-dark"}`} />
        ))}
      </div>
    </div>
  );
}

function RegisterForm({ notice }: { notice: ReactNode }) {
  const { user, setDisplayName } = useAuth();
  const router = useRouter();
  const userId = user?.id ?? "";
  const existing = useResource(useCallback(() => fetchMyRegistration(userId), [userId]));

  const [name, setName] = useState(user?.name ?? "");
  const [college, setCollege] = useState("");
  const [gender, setGender] = useState<GenderValue | "">("");
  const [sports, setSports] = useState<string[]>([]);
  const [agree, setAgree] = useState(false);
  const [publish, setPublish] = useState(false);
  const [marketing, setMarketing] = useState(false);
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

  const toggleSport = (id: string) =>
    setSports((cur) => (cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Add your full name for your pass.");
    if (sports.length === 0) return setError("Pick at least one sport.");
    if (!college) return setError("Choose your IIM.");
    if (!gender) return setError("Choose your category.");
    if (!agree) return setError("Tick the box to agree to your data being processed.");
    setBusy(true);
    try {
      if (name.trim() !== user?.name) await setDisplayName(name.trim());
      await submitRegistration({
        collegeId: college,
        gender,
        sports,
        consentProcessing: true,
        consentPublish: publish,
        consentMarketing: marketing,
        consentVersion: CONSENT_VERSION,
      });
      router.push("/dashboard");
    } catch (err) {
      setError(registrationMessage(err));
      setBusy(false);
    }
  };

  const field = "border-text-3 bg-charcoal rounded-1 text-body h-11 w-full border px-3";
  const cb = "mt-0.5 h-[18px] w-[18px] shrink-0 accent-[var(--color-blue)]";

  return (
    <form onSubmit={onSubmit} noValidate className="pb-24">
      <StepHeader step={2} />
      <h1 className="text-title mb-1.5">Pick your sports</h1>
      <p className="text-text-3 text-caption mb-3.5">
        Tick every event you&apos;ll play. Your POC approves each one.
      </p>

      <fieldset className="mb-[18px]">
        <legend className="sr-only">Sports</legend>
        <div className="flex flex-wrap gap-2">
          {SPORT_EVENTS.map((s) => {
            const on = sports.includes(s.id);
            return (
              <label
                key={s.id}
                className={`text-caption rounded-1 inline-flex h-[34px] cursor-pointer items-center border px-3 font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-focus)] ${
                  on ? "bg-paper text-ink border-paper" : "border-text-3 text-text-2"
                }`}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggleSport(s.id)} />
                {sportShortLabel(s.id)}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mb-3">
        <label htmlFor="name" className="text-caption mb-1.5 block font-bold">
          Full name
        </label>
        <input
          id="name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={field}
        />
        <p className="text-text-3 text-caption mt-1">Shown on your QR pass.</p>
      </div>

      <div className="mb-3">
        <label htmlFor="college" className="text-caption mb-1.5 block font-bold">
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
        <legend className="text-caption mb-1.5 block font-bold">Category</legend>
        <div className="border-text-3 rounded-1 flex overflow-hidden border">
          {GENDER_VALUES.map((g) => (
            <label
              key={g}
              className={`text-caption flex-1 cursor-pointer py-2.5 text-center font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[var(--color-focus)] ${
                gender === g ? "bg-paper text-ink" : "text-text-2"
              }`}
            >
              <input
                type="radio"
                name="gender"
                value={g}
                className="sr-only"
                checked={gender === g}
                onChange={() => setGender(g)}
              />
              {GENDER_LABEL[g]}
            </label>
          ))}
        </div>
        <p className="text-text-3 text-caption mt-1">Used only to place you in the right category.</p>
      </fieldset>

      <div className="mb-3">{notice}</div>

      <fieldset className="text-text-2 text-caption space-y-2.5 leading-[1.5]">
        <legend className="sr-only">Consent</legend>
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
            className={cb}
          />
          <span>
            <b className="text-paper">I agree to my data being processed</b> to register and run Aarohan 3.0.
            Required.
          </span>
        </label>
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={publish}
            onChange={(e) => setPublish(e.target.checked)}
            className={cb}
          />
          <span>You may publish my name and photos from the fest. Optional.</span>
        </label>
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
            className={cb}
          />
          <span>Send me news about future Aarohan events. Optional.</span>
        </label>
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
