"use client";

import { useEffect, useState } from "react";
import { fetchPaymentSettings } from "@/lib/appwrite/data";
import {
  paymentSettingsErrorMessage,
  savePaymentSettings,
} from "@/lib/appwrite/set-payment";
import { formatInr } from "@/lib/format";
import { SlashLoader } from "@/components/Wordmark";

/**
 * Admin settings: edit the settings/payment row (UPI ID, payee name, fee).
 * Saves through the set-payment Function. Keeps activeMode / razorpayEnabled
 * as stored unless changed later — this form only edits the live UPI fields.
 */
export function PaymentSettingsForm() {
  const [upiId, setUpiId] = useState("");
  const [payeeName, setPayeeName] = useState("");
  const [amount, setAmount] = useState("");
  const [activeMode, setActiveMode] = useState("manual_upi");
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const settings = await fetchPaymentSettings();
      if (!settings) {
        setError("Payment settings are not available yet.");
        return;
      }
      const nextUpi = settings.upiId ?? "";
      const nextPayee = settings.payeeName ?? "";
      const nextAmount = String(settings.amount ?? "");
      setUpiId(nextUpi);
      setPayeeName(nextPayee);
      setAmount(nextAmount);
      setActiveMode(settings.activeMode || "manual_upi");
      setRazorpayEnabled(settings.razorpayEnabled === true);
      setSavedSnapshot(JSON.stringify({ upiId: nextUpi, payeeName: nextPayee, amount: nextAmount }));
    } catch {
      setError("Couldn't load payment settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const draftSnapshot = JSON.stringify({ upiId, payeeName, amount });
  const dirty = draftSnapshot !== savedSnapshot && !loading;

  const onSave = async () => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const amountNumber = Number(amount);
      const saved = await savePaymentSettings({
        upiId,
        payeeName,
        amount: amountNumber,
        activeMode,
        razorpayEnabled,
      });
      const nextUpi = saved.upiId ?? "";
      const nextPayee = saved.payeeName ?? "";
      const nextAmount = String(saved.amount ?? "");
      setUpiId(nextUpi);
      setPayeeName(nextPayee);
      setAmount(nextAmount);
      setActiveMode(saved.activeMode || "manual_upi");
      setRazorpayEnabled(saved.razorpayEnabled === true);
      setSavedSnapshot(JSON.stringify({ upiId: nextUpi, payeeName: nextPayee, amount: nextAmount }));
      setMessage("Saved. Dashboard payment details will use these values.");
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
        UPI ID, payee name and fee are stored in <code className="text-fg">settings/payment</code>.
        Participants see them on the dashboard. Nothing is hardcoded in the app.
      </p>

      {error ? (
        <p role="alert" className="text-body mb-4 font-bold text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}

      <section className="bg-bg-2 border-line rounded-2 space-y-3 border p-4" aria-label="Payment details">
        <label className="block">
          <span className="text-caption text-fg-2 mb-1 block font-bold">UPI ID</span>
          <input
            type="text"
            value={upiId}
            onChange={(e) => {
              setMessage("");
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
              setMessage("");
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
              setMessage("");
              setAmount(e.target.value);
            }}
            className="bg-bg border-line text-fg rounded-1 w-full border px-3 py-2.5 text-[15px]"
          />
          {Number.isFinite(Number(amount)) && Number(amount) > 0 ? (
            <span className="text-fg-3 text-caption mt-1 block">Shows as {formatInr(Number(amount))}</span>
          ) : null}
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

      {message ? (
        <p role="status" className="text-body mt-4 font-bold">
          {message}
        </p>
      ) : null}
    </div>
  );
}
