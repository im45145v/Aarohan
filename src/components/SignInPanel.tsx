"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { safeNext } from "@/lib/auth/safeNext";

type Step = "email" | "code" | "link";

function friendly(e: unknown): string {
  const msg = e instanceof Error ? e.message : "";
  if (/rate|too many/i.test(msg)) return "Too many tries. Wait a minute and try again.";
  if (/invalid.*(token|credentials)|expired|not right/i.test(msg))
    return "That code didn't work. Check it or ask for a new one.";
  if (/not configured/i.test(msg)) return msg;
  return msg || "Something went wrong. Try again.";
}

/**
 * Passwordless sign-in: an emailed 6-digit code or a magic link. Used on
 * /sign-in and inline on /register. New email addresses become new accounts.
 */
export function SignInPanel({ next = "/dashboard", onSignedIn }: { next?: string; onSignedIn?: () => void }) {
  const auth = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      setUserId(await auth.requestOtp(email.trim()));
      setStep("code");
    });
  };
  const sendLink = () =>
    void run(async () => {
      await auth.requestMagicLink(email.trim(), safeNext(next));
      setStep("link");
    });
  const verify = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await auth.verifyOtp(userId, code);
      if (onSignedIn) onSignedIn();
      else router.replace(safeNext(next));
    });
  };

  const field = "border-text-3 bg-charcoal rounded-1 text-body h-11 w-full border px-3";

  if (step === "link") {
    return (
      <div className="bg-charcoal-2 border-line-dark rounded-2 border p-4">
        <p className="text-body font-bold">Check your inbox.</p>
        <p className="text-text-2 text-body mt-1">
          We sent a sign-in link to <strong className="text-paper">{email}</strong>. Open it on this device to
          continue.
        </p>
        <button
          type="button"
          onClick={() => setStep("email")}
          className="text-text-2 text-caption mt-3 underline"
        >
          Use a different email
        </button>
      </div>
    );
  }

  if (step === "code") {
    return (
      <form onSubmit={verify} className="space-y-3">
        <p className="text-text-2 text-body">
          We emailed a 6-digit code to <strong className="text-paper">{email}</strong>.
        </p>
        <div>
          <label htmlFor="otp" className="text-caption mb-1.5 block font-bold">
            Code
          </label>
          <input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className={`${field} tracking-[0.4em]`}
          />
        </div>
        {error ? (
          <p role="alert" className="text-body font-bold">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy || code.length !== 6}
          className="btn-primary flex h-[50px] w-full items-center justify-center disabled:opacity-60"
        >
          {busy ? "Checking…" : "Sign in"}
        </button>
        <button
          type="button"
          onClick={() => {
            setStep("email");
            setCode("");
          }}
          className="text-text-2 text-caption underline"
        >
          Use a different email
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={sendCode} className="space-y-3">
      <div>
        <label htmlFor="email" className="text-caption mb-1.5 block font-bold">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={field}
        />
      </div>
      <p className="text-text-3 text-caption">
        No password. We email you a code or a link. New here? Signing in creates your account.
      </p>
      {error ? (
        <p role="alert" className="text-body font-bold">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy || !email}
        className="btn-primary flex h-[50px] w-full items-center justify-center disabled:opacity-60"
      >
        {busy ? "Sending…" : "Email me a code"}
      </button>
      <button
        type="button"
        disabled={busy || !email}
        onClick={sendLink}
        className="border-text-3 text-body rounded-1 flex h-11 w-full items-center justify-center border font-bold disabled:opacity-60"
      >
        Email me a sign-in link instead
      </button>
    </form>
  );
}
