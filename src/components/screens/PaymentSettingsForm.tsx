"use client";

import { useEffect, useState } from "react";
import { UpiPayPreview } from "@/components/screens/UpiPayPreview";
import { SlashLoader } from "@/components/SlashLoader";
import { fetchPaymentSettings } from "@/lib/appwrite/data";
import {
  paymentSettingsErrorMessage,
  savePaymentSettings,
} from "@/lib/appwrite/set-payment";
import { formatInr } from "@/lib/format";

/**
 * Admin settings: edit settings/payment (UPI ID, payee, fee, instructions, UPI
 * note) with a live QR / deep-link preview of what participants see.
 */
export function PaymentSettingsForm() {
  const [upiId, setUpiId] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [amount, setAmount] = useState("");
  const [instructions, setInstructions] = useState("");
  const [upiNote, setUpiNote] = useState("");
  const [activeMode, setActiveMode] = useState("bank_gateway");
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const snapshotOf = (v: {
    upiId: string;
    payeeName: string;
    amount: string;
    instructions: string;
    upiNote: string;
  }) => JSON.stringify(v);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const settings = await fetchPaymentSettings();
      if (!settings) {
        setError("Payment settings are not available yet. Seed settings/payment first.");
        return;
      }
      const next = {
        upiId: settings.upiId ?? "",
        payeeName: settings.payeeName ?? "",
        amount: String(settings.amount ?? ""),
        instructions: settings.instructions ?? "",
        upiNote: settings.upiNote ?? "",
      };
      setUpiId(next.upiId);
      setPayeeName(next.payeeName);
      setAmount(next.amount);
      setInstructions(next.instructions);
      setUpiNote(next.upiNote);
      setActiveMode(settings.activeMode || "bank_gateway");
      setRazorpayEnabled(settings.razorpayEnabled === true);
      setSavedSnapshot(snapshotOf(next));
    } catch {
      setError("Couldn't load payment settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const draft = { upiId, payeeName, amount, instructions, upiNote };
  const dirty = snapshotOf(draft) !== savedSnapshot && !loading;
  const amountNumber = Number(amount);

  const touch = () => setMessage("");

  const onSave = async () => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const saved = await savePaymentSettings({
        upiId,
        payeeName,
        amount: amountNumber,
        activeMode,
        razorpayEnabled,
        instructions,
        upiNote,
      });
      const next = {
        upiId: saved.upiId ?? "",
        payeeName: saved.payeeName ?? "",
        amount: String(saved.amount ?? ""),
        instructions: saved.instructions ?? "",
        upiNote: saved.upiNote ?? "",
      };
      setUpiId(next.upiId);
      setPayeeName(next.payeeName);
      setAmount(next.amount);
      setInstructions(next.instructions);
      setUpiNote(next.upiNote);
      setActiveMode(saved.activeMode || "bank_gateway");
      setRazorpayEnabled(saved.razorpayEnabled === true);
      setSavedSnapshot(snapshotOf(next));
      setMessage("Saved. Participants will see these payment details on their dashboard.");
    } catch (e) {
      setError(paymentSettingsErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <SlashLoader label="Loading payment settings" />;

  return (
    <div>
      <p className="text-fg-2 text-body mb-4">
        Manual UPI details live in <code className="text-fg">settings/payment</code>. The QR and
        &quot;Pay with UPI app&quot; link on the dashboard are generated from these fields — nothing is
        hardcoded.
      </p>

      {error ? (
        <p role="alert" className="text-body mb-4 font-bold text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="bg-bg-2 border-line rounded-2 space-y-3 border p-4" aria-label="Payment details">
          <label className="block">
            <span className="text-caption text-fg-2 mb-1 block font-bold">Payment method</span>
            <select
              value={activeMode}
              onChange={(e) => {
                touch();
                setActiveMode(e.target.value);
              }}
              className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
            >
              <option value="manual_upi">Manual UPI (participant submits a UTR)</option>
              <option value="bank_gateway">Online via ICICI bank gateway (verified automatically)</option>
              {activeMode !== "manual_upi" && activeMode !== "bank_gateway" ? (
                <option value={activeMode}>{activeMode} (legacy)</option>
              ) : null}
            </select>
            <span className="text-fg-3 text-caption mt-1 block">
              Switch to the bank gateway only after the bank-pay Functions are deployed and tested.
            </span>
          </label>

          <label className="block">
            <span className="text-caption text-fg-2 mb-1 block font-bold">UPI ID</span>
            <input
              type="text"
              value={upiId}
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
            <span className="text-caption text-fg-2 mb-1 block font-bold">Payee name</span>
            <input
              type="text"
              value={payeeName}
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
              value={amount}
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
            <span className="text-caption text-fg-2 mb-1 block font-bold">UPI note (optional)</span>
            <input
              type="text"
              value={upiNote}
              onChange={(e) => {
                touch();
                setUpiNote(e.target.value);
              }}
              maxLength={80}
              placeholder="e.g. Aarohan 3.0 registration"
              className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
            />
            <span className="text-fg-3 text-caption mt-1 block">
              Embedded in the pay QR as the UPI transaction note (`tn`).
            </span>
          </label>

          <label className="block">
            <span className="text-caption text-fg-2 mb-1 block font-bold">Instructions for participants</span>
            <textarea
              value={instructions}
              onChange={(e) => {
                touch();
                setInstructions(e.target.value);
              }}
              maxLength={512}
              rows={4}
              placeholder="Where to find the UTR, what to write in remarks, who to contact…"
              className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
            />
            <span className="text-fg-3 text-caption mt-1 block">{instructions.length}/512</span>
          </label>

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
          <UpiPayPreview
            preview
            upiId={upiId}
            payeeName={payeeName}
            amount={Number.isFinite(amountNumber) ? amountNumber : 0}
            note={upiNote}
            instructions={instructions}
          />
          <p className="text-fg-3 text-caption mt-3">
            Preview updates as you type. Save to push the live dashboard values.
          </p>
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
