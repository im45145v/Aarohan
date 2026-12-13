"use client";

import { useCallback, useState } from "react";
import { UpiPayPreview } from "@/components/screens/UpiPayPreview";
import { SlashLoader } from "@/components/SlashLoader";
import { fetchPaymentSettings } from "@/lib/appwrite/data";
import {
  paymentSettingsErrorMessage,
  savePaymentSettings,
} from "@/lib/appwrite/set-payment";
import { formatInr } from "@/lib/format";
import { useResource } from "@/lib/useResource";

/**
 * Admin settings: fee + SBI ePay (live). Manual UPI / Razorpay fields stay
 * editable for a future re-enable but cannot be activated while deprecated.
 */
export function PaymentSettingsForm() {
  const remote = useResource(fetchPaymentSettings);
  const [upiId, setUpiId] = useState<string | null>(null);
  const [payeeName, setPayeeName] = useState<string | null>(null);
  const [amount, setAmount] = useState<string | null>(null);
  const [instructions, setInstructions] = useState<string | null>(null);
  const [upiNote, setUpiNote] = useState<string | null>(null);
  const [sbiEpayEnabled, setSbiEpayEnabled] = useState<boolean | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [seeded, setSeeded] = useState(false);

  const snapshotOf = useCallback(
    (v: {
      upiId: string;
      payeeName: string;
      amount: string;
      instructions: string;
      upiNote: string;
      sbiEpayEnabled: boolean;
    }) => JSON.stringify(v),
    [],
  );

  // Seed local draft once from the remote row (no effect setState cascade).
  if (remote.data && !seeded) {
    const next = {
      upiId: remote.data.upiId ?? "",
      payeeName: remote.data.payeeName ?? "",
      amount: String(remote.data.amount ?? ""),
      instructions: remote.data.instructions ?? "",
      upiNote: remote.data.upiNote ?? "",
      sbiEpayEnabled: remote.data.sbiEpayEnabled !== false,
    };
    setUpiId(next.upiId);
    setPayeeName(next.payeeName);
    setAmount(next.amount);
    setInstructions(next.instructions);
    setUpiNote(next.upiNote);
    setSbiEpayEnabled(next.sbiEpayEnabled);
    setSavedSnapshot(snapshotOf(next));
    setSeeded(true);
  }

  if (remote.loading || !seeded) return <SlashLoader label="Loading payment settings" />;

  if (remote.error || !remote.data) {
    return (
      <p role="alert" className="text-body font-bold text-red-700 dark:text-red-400">
        {error || "Payment settings are not available yet. Seed settings/payment first."}
      </p>
    );
  }

  const draft = {
    upiId: upiId ?? "",
    payeeName: payeeName ?? "",
    amount: amount ?? "",
    instructions: instructions ?? "",
    upiNote: upiNote ?? "",
    sbiEpayEnabled: sbiEpayEnabled !== false,
  };
  const dirty = snapshotOf(draft) !== savedSnapshot;
  const amountNumber = Number(draft.amount);

  const touch = () => setMessage("");

  const onSave = async () => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const saved = await savePaymentSettings({
        upiId: draft.upiId,
        payeeName: draft.payeeName,
        amount: amountNumber,
        activeMode: "sbi_epay",
        razorpayEnabled: false,
        sbiEpayEnabled: draft.sbiEpayEnabled,
        instructions: draft.instructions,
        upiNote: draft.upiNote,
      });
      const next = {
        upiId: saved.upiId ?? "",
        payeeName: saved.payeeName ?? "",
        amount: String(saved.amount ?? ""),
        instructions: saved.instructions ?? "",
        upiNote: saved.upiNote ?? "",
        sbiEpayEnabled: saved.sbiEpayEnabled !== false,
      };
      setUpiId(next.upiId);
      setPayeeName(next.payeeName);
      setAmount(next.amount);
      setInstructions(next.instructions);
      setUpiNote(next.upiNote);
      setSbiEpayEnabled(next.sbiEpayEnabled);
      setSavedSnapshot(snapshotOf(next));
      setMessage("Saved. Participants pay through SBI ePay on their dashboard.");
    } catch (e) {
      setError(paymentSettingsErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <p className="text-fg-2 text-body mb-4">
        Live checkout is <strong className="text-fg">SBI ePay</strong>. Fee and participant
        instructions are stored in <code className="text-fg">settings/payment</code>. Merchant
        credentials live only in Appwrite Function env — never in the browser.
      </p>

      {error ? (
        <p role="alert" className="text-body mb-4 font-bold text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="bg-bg-2 border-line rounded-2 space-y-3 border p-4" aria-label="Payment details">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={draft.sbiEpayEnabled}
              onChange={(e) => {
                touch();
                setSbiEpayEnabled(e.target.checked);
              }}
              className="mt-1"
            />
            <span>
              <span className="text-body block font-bold">SBI ePay enabled</span>
              <span className="text-fg-3 text-caption block">
                When on, approved participants can pay from the dashboard.
              </span>
            </span>
          </label>

          <label className="block">
            <span className="text-caption text-fg-2 mb-1 block font-bold">Payee / committee name</span>
            <input
              type="text"
              value={draft.payeeName}
              onChange={(e) => {
                touch();
                setPayeeName(e.target.value);
              }}
              maxLength={128}
              className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
            />
          </label>

          <label className="block">
            <span className="text-caption text-fg-2 mb-1 block font-bold">Fee (INR)</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={draft.amount}
              onChange={(e) => {
                touch();
                setAmount(e.target.value);
              }}
              className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
            />
            {Number.isFinite(amountNumber) && amountNumber > 0 ? (
              <span className="text-fg-3 text-caption mt-1 block">Shows as {formatInr(amountNumber)}</span>
            ) : null}
          </label>

          <label className="block">
            <span className="text-caption text-fg-2 mb-1 block font-bold">Instructions for participants</span>
            <textarea
              value={draft.instructions}
              onChange={(e) => {
                touch();
                setInstructions(e.target.value);
              }}
              maxLength={512}
              rows={4}
              placeholder="What to expect on SBI ePay, who to contact if a debit fails…"
              className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
            />
            <span className="text-fg-3 text-caption mt-1 block">{draft.instructions.length}/512</span>
          </label>

          <div className="border-line rounded-1 border border-dashed p-3">
            <p className="text-caption text-fg-2 mb-2 font-bold">Deprecated — manual UPI (inactive)</p>
            <p className="text-fg-3 text-caption mb-3">
              Kept for a future switch-back. Cannot be activated while SBI ePay is the only live mode.
            </p>
            <label className="mb-3 block">
              <span className="text-caption text-fg-2 mb-1 block font-bold">UPI ID</span>
              <input
                type="text"
                value={draft.upiId}
                onChange={(e) => {
                  touch();
                  setUpiId(e.target.value);
                }}
                autoComplete="off"
                spellCheck={false}
                placeholder="name@bank"
                className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
              />
            </label>
            <label className="block">
              <span className="text-caption text-fg-2 mb-1 block font-bold">UPI note (optional)</span>
              <input
                type="text"
                value={draft.upiNote}
                onChange={(e) => {
                  touch();
                  setUpiNote(e.target.value);
                }}
                maxLength={80}
                placeholder="e.g. Aarohan 3.0 registration"
                className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
              />
            </label>
          </div>

          <div className="pt-1">
            <p className="text-fg-3 text-caption mb-2.5">
              {dirty ? "Unsaved payment changes" : "No unsaved payment changes"}
            </p>
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={busy || !dirty}
              className="btn btn-primary w-full"
            >
              {busy ? "Saving…" : "Save payment settings"}
            </button>
          </div>
        </section>

        <div>
          <section className="bg-bg-2 border-line rounded-2 border p-4" aria-label="SBI ePay summary">
            <p className="text-body font-bold">SBI ePay</p>
            <p className="text-fg-2 text-body mt-2">
              Fee charged:{" "}
              <strong className="text-fg">
                {Number.isFinite(amountNumber) && amountNumber > 0 ? formatInr(amountNumber) : "—"}
              </strong>
            </p>
            <p className="text-fg-3 text-caption mt-2">
              Gateway: {draft.sbiEpayEnabled ? "enabled" : "disabled"}. Return URL:{" "}
              <code className="text-fg">/api/payments/sbi/callback</code>
            </p>
            <p className="text-fg-3 text-caption mt-2">
              Razorpay stubs remain in the repo but always return deprecated / 503.
            </p>
          </section>

          {draft.upiId ? (
            <div className="mt-4 opacity-60">
              <p className="text-fg-3 text-caption mb-2">Inactive UPI preview (not shown to participants)</p>
              <UpiPayPreview
                preview
                upiId={draft.upiId}
                payeeName={draft.payeeName}
                amount={Number.isFinite(amountNumber) ? amountNumber : 0}
                note={draft.upiNote}
                instructions={draft.instructions}
              />
            </div>
          ) : null}
        </div>
      </div>

      {message ? (
        <p role="status" className="text-body mt-4 font-bold">
          {message}
        </p>
      ) : null}
    </div>
  );
}
