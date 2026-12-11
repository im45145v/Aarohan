"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Lock } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { publicConfig } from "@/config/env";
import { COLLEGES } from "@/data/colleges";
import { sportsForGender, sportShortLabel } from "@/data/sports";
import { fetchMyRegistration, fetchPaymentSettings } from "@/lib/appwrite/data";
import { registrationMessage, submitRegistration } from "@/lib/appwrite/register";
import type { RegistrationRow } from "@/lib/appwrite/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatInr } from "@/lib/format";
import {
  canUpdateRegistration,
  clampRegistrationDraft,
  collegeFieldMessage,
  GENDER_VALUES,
  genderFieldMessage,
  inspectPhoneInput,
  nameFieldMessage,
  phoneFieldMessage,
  rollNoFieldMessage,
  sportsFieldMessage,
  validateRegistrationInput,
  VALIDATION_MESSAGES,
  type GenderValue,
  type RegistrationField,
} from "@/lib/registration";
import { useResource } from "@/lib/useResource";
import { SlashLoader } from "@/components/SlashLoader";
import { SignInPanel } from "@/components/SignInPanel";
import { PhotoHead } from "@/components/PhotoHead";
import { PHOTO_ATHLETICS } from "@/data/placeholders";

const GENDER_LABEL: Record<GenderValue, string> = { male: "Male", female: "Female" };

type FormFields = {
  name: string;
  rollNo: string;
  phone: string;
  collegeId: string;
  gender: GenderValue | "";
  sports: string[];
};

type FieldErrors = Partial<Record<Exclude<RegistrationField, "email">, string>>;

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

function fieldErrorId(base: string) {
  return `${base}-error`;
}

function RegisterForm({ initial, editing = false }: { initial?: RegistrationRow; editing?: boolean }) {
  const { user, setDisplayName } = useAuth();
  const router = useRouter();
  const email = user?.email ?? "";
  const formId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const rollRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const collegeRef = useRef<HTMLSelectElement>(null);

  const [fields, setFields] = useState<FormFields>(() =>
    clampRegistrationDraft({
      name: user?.name ?? "",
      rollNo: initial?.rollNo ?? "",
      phone: initial?.phone ?? "",
      collegeId: initial?.collegeId ?? "",
      gender: initial?.gender === "male" || initial?.gender === "female" ? initial.gender : "",
      sports: initial?.sports ?? [],
    }),
  );
  const [touched, setTouched] = useState<Partial<Record<keyof FormFields, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const paymentSettings = useResource(fetchPaymentSettings);
  const feeInr = paymentSettings.data?.amount ?? publicConfig.feeInr;

  const events = fields.gender ? sportsForGender(fields.gender) : [];
  const phoneLive = inspectPhoneInput(fields.phone);

  const errors: FieldErrors = {
    name:
      submitAttempted || touched.name ? (nameFieldMessage(fields.name) ?? undefined) : undefined,
    rollNo:
      submitAttempted || touched.rollNo
        ? (rollNoFieldMessage(fields.rollNo) ?? undefined)
        : undefined,
    phone:
      phoneFieldMessage(fields.phone, {
        touched: Boolean(touched.phone),
        submitAttempted,
      }) ?? undefined,
    collegeId:
      submitAttempted || touched.collegeId
        ? (collegeFieldMessage(fields.collegeId) ?? undefined)
        : undefined,
    gender:
      submitAttempted || touched.gender
        ? (genderFieldMessage(fields.gender) ?? undefined)
        : undefined,
    sports:
      submitAttempted || touched.sports
        ? (sportsFieldMessage(fields.sports, fields.gender) ?? undefined)
        : undefined,
  };

  const patch = (partial: Partial<FormFields>) => {
    setFormError("");
    setFields((cur) => clampRegistrationDraft({ ...cur, ...partial }));
  };

  const markTouched = (key: keyof FormFields) => setTouched((t) => ({ ...t, [key]: true }));

  // Changing gender unticks anything that no longer fits.
  const pickGender = (g: GenderValue) => {
    markTouched("gender");
    const allowed = new Set(sportsForGender(g).map((s) => s.id));
    patch({
      gender: g,
      sports: fields.sports.filter((id) => allowed.has(id)),
    });
  };

  const toggleSport = (id: string) => {
    markTouched("sports");
    patch({
      sports: fields.sports.includes(id)
        ? fields.sports.filter((s) => s !== id)
        : [...fields.sports, id],
    });
  };

  const focusFirstInvalid = (next: FieldErrors) => {
    if (next.name) nameRef.current?.focus();
    else if (next.rollNo) rollRef.current?.focus();
    else if (next.phone) phoneRef.current?.focus();
    else if (next.collegeId) collegeRef.current?.focus();
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitAttempted(true);

    const draft = clampRegistrationDraft(fields);
    const clientErrors: FieldErrors = {
      name: nameFieldMessage(draft.name) ?? undefined,
      rollNo: rollNoFieldMessage(draft.rollNo) ?? undefined,
      phone: phoneFieldMessage(draft.phone, { touched: true, submitAttempted: true }) ?? undefined,
      collegeId: collegeFieldMessage(draft.collegeId) ?? undefined,
      gender: genderFieldMessage(draft.gender) ?? undefined,
      sports: sportsFieldMessage(draft.sports, draft.gender) ?? undefined,
    };
    if (Object.values(clientErrors).some(Boolean)) {
      focusFirstInvalid(clientErrors);
      return;
    }

    const parsed = validateRegistrationInput({
      name: draft.name,
      rollNo: draft.rollNo,
      phone: draft.phone,
      email,
      collegeId: draft.collegeId,
      gender: draft.gender,
      sports: draft.sports,
    });
    if (!parsed.ok) {
      setFormError(VALIDATION_MESSAGES[parsed.error]);
      if (parsed.field !== "body" && parsed.field !== "email") {
        focusFirstInvalid({ [parsed.field]: VALIDATION_MESSAGES[parsed.error] });
      }
      return;
    }

    setBusy(true);
    try {
      await submitRegistration(parsed.value);
      // The Function saved the name; this refreshes it in the signed-in session.
      await setDisplayName(parsed.value.name).catch(() => undefined);
      router.push("/dashboard");
    } catch (err) {
      setFormError(registrationMessage(err));
      setBusy(false);
    }
  };

  const mb = "mb-3";
  const nameErrId = fieldErrorId(`${formId}-name`);
  const rollErrId = fieldErrorId(`${formId}-roll`);
  const phoneErrId = fieldErrorId(`${formId}-phone`);
  const phoneHelpId = `${formId}-phone-help`;
  const collegeErrId = fieldErrorId(`${formId}-college`);
  const genderErrId = fieldErrorId(`${formId}-gender`);
  const sportsErrId = fieldErrorId(`${formId}-sports`);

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
            <label htmlFor={`${formId}-name`} className="f-label">
              Name
            </label>
            <input
              ref={nameRef}
              id={`${formId}-name`}
              autoComplete="name"
              placeholder="Full name as on college ID"
              value={fields.name}
              maxLength={100}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? nameErrId : undefined}
              onChange={(e) => patch({ name: e.target.value })}
              onBlur={() => markTouched("name")}
              className="field"
            />
            {errors.name ? (
              <small id={nameErrId} role="alert" className="f-error">
                {errors.name}
              </small>
            ) : null}
          </div>

          <div className={`${mb} grid grid-cols-2 gap-2.5`}>
            <div>
              <label htmlFor={`${formId}-roll`} className="f-label">
                Roll no
              </label>
              <input
                ref={rollRef}
                id={`${formId}-roll`}
                autoComplete="off"
                placeholder="e.g. 25B041"
                value={fields.rollNo}
                maxLength={32}
                spellCheck={false}
                aria-invalid={errors.rollNo ? true : undefined}
                aria-describedby={errors.rollNo ? rollErrId : undefined}
                onChange={(e) => patch({ rollNo: e.target.value })}
                onBlur={() => markTouched("rollNo")}
                className="field"
              />
              {errors.rollNo ? (
                <small id={rollErrId} role="alert" className="f-error">
                  {errors.rollNo}
                </small>
              ) : null}
            </div>
            <div>
              <label htmlFor={`${formId}-phone`} className="f-label">
                Phone number
              </label>
              <input
                ref={phoneRef}
                id={`${formId}-phone`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="10-digit mobile"
                value={fields.phone}
                maxLength={20}
                spellCheck={false}
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={
                  [errors.phone ? phoneErrId : null, !errors.phone ? phoneHelpId : null]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                onChange={(e) => patch({ phone: e.target.value })}
                onBlur={() => markTouched("phone")}
                className="field"
              />
              {errors.phone ? (
                <small id={phoneErrId} role="alert" className="f-error">
                  {errors.phone}
                </small>
              ) : (
                <small id={phoneHelpId} className="f-help">
                  {phoneLive.issue === "ok"
                    ? "Looks good."
                    : phoneLive.issue === "incomplete" && phoneLive.nationalDigits.length > 0
                      ? `${phoneLive.nationalDigits.length}/10 digits · +91 optional`
                      : "Indian mobile · 10 digits, starts with 6–9"}
                </small>
              )}
            </div>
          </div>

          <div className={mb}>
            <label htmlFor={`${formId}-email`} className="f-label">
              Mail ID
            </label>
            <div className="relative">
              <input
                id={`${formId}-email`}
                type="email"
                readOnly
                aria-describedby={`${formId}-email-help`}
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
            <small id={`${formId}-email-help`} className="f-help">
              From your sign-in. Can&apos;t be changed here.
            </small>
          </div>

          <div className={mb}>
            <label htmlFor={`${formId}-college`} className="f-label">
              College
            </label>
            <div className="relative">
              <select
                ref={collegeRef}
                id={`${formId}-college`}
                value={fields.collegeId}
                aria-invalid={errors.collegeId ? true : undefined}
                aria-describedby={errors.collegeId ? collegeErrId : undefined}
                onChange={(e) => {
                  markTouched("collegeId");
                  patch({ collegeId: e.target.value });
                }}
                onBlur={() => markTouched("collegeId")}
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
            {errors.collegeId ? (
              <small id={collegeErrId} role="alert" className="f-error">
                {errors.collegeId}
              </small>
            ) : null}
          </div>

          <div className={mb}>
            <fieldset aria-describedby={errors.gender ? genderErrId : undefined}>
              <legend className="f-label">Gender</legend>
              <div className="seg">
                {GENDER_VALUES.map((g) => (
                  <label key={g}>
                    <input
                      type="radio"
                      name={`${formId}-gender`}
                      value={g}
                      className="sr-only"
                      checked={fields.gender === g}
                      onChange={() => pickGender(g)}
                    />
                    {GENDER_LABEL[g]}
                  </label>
                ))}
              </div>
            </fieldset>
            {errors.gender ? (
              <small id={genderErrId} role="alert" className="f-error">
                {errors.gender}
              </small>
            ) : null}
          </div>

          <fieldset aria-describedby={errors.sports ? sportsErrId : undefined}>
            <legend className="f-label w-full">
              <span>Participating in</span>
              <span className="text-link float-right">{fields.sports.length} selected</span>
            </legend>
            {fields.gender ? (
              <>
                <div className="chips-wrap">
                  {events.map((s) => (
                    <label key={s.id} className="chip">
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={fields.sports.includes(s.id)}
                        onChange={() => toggleSport(s.id)}
                      />
                      {fields.sports.includes(s.id) ? (
                        <Check size={14} strokeWidth={3} aria-hidden="true" />
                      ) : null}
                      {sportShortLabel(s.id)}
                    </label>
                  ))}
                </div>
                <small className="f-help">
                  Showing the events open to {fields.gender === "male" ? "men" : "women"}. Pick as
                  many as you like.
                </small>
              </>
            ) : (
              <p className="f-help">Choose your gender to see the events you can enter.</p>
            )}
            {errors.sports ? (
              <small id={sportsErrId} role="alert" className="f-error">
                {errors.sports}
              </small>
            ) : null}
          </fieldset>

          {formError ? (
            <p role="alert" className="text-body mt-4 font-bold">
              {formError}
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
