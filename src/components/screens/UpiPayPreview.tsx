"use client";

import type { ReactNode } from "react";
import { QrCode } from "@/components/screens/QrCode";
import { formatInr } from "@/lib/format";
import { buildUpiPayUrl, canBuildUpiPayUrl } from "@/lib/upi";

type Props = {
  upiId: string;
  payeeName: string;
  amount: number;
  note?: string;
  instructions?: string;
  /** When true, omit the interactive pay CTA (admin preview). */
  preview?: boolean;
  children?: ReactNode;
};

/**
 * Shared UPI pay card: QR + deep link + optional instructions.
 * Used on the participant dashboard and as a live admin preview.
 */
export function UpiPayPreview({
  upiId,
  payeeName,
  amount,
  note,
  instructions,
  preview = false,
  children,
}: Props) {
  if (!canBuildUpiPayUrl({ upiId, payeeName, amount })) {
    return (
      <div className="bg-bg-2 border-line rounded-2 border p-4">
        <p className="text-fg-2 text-body">
          Enter a valid UPI ID, payee name and fee to preview the payment QR.
        </p>
      </div>
    );
  }

  const upiUrl = buildUpiPayUrl({ upiId, payeeName, amount, note });

  return (
    <section
      aria-label={preview ? "Participant payment preview" : "How to pay"}
      className="bg-bg-2 border-line rounded-2 border p-3.5"
    >
      {preview ? (
        <p className="text-caption text-fg-3 mb-2 font-bold uppercase tracking-wide">Preview</p>
      ) : null}
      <p className="text-body font-bold">Pay {formatInr(amount)} by UPI</p>
      <p className="text-fg-2 text-body mt-1">
        UPI ID <strong className="text-fg">{upiId}</strong>
        {payeeName ? <> · {payeeName}</> : null}
      </p>

      <div className="mt-3 grid place-items-center">
        <QrCode value={upiUrl} size={preview ? 160 : 180} label="UPI payment QR" />
        <p className="text-fg-3 text-caption mt-1.5">Scan to pay</p>
      </div>

      {preview ? (
        <p className="text-fg-3 text-caption mt-3 break-all">{upiUrl}</p>
      ) : (
        <a
          href={upiUrl}
          className="bg-gold text-ink rounded-1 mt-3 block w-full px-4 py-2 text-center font-bold"
        >
          Pay with UPI app
        </a>
      )}

      {instructions?.trim() ? (
        <p className="text-fg-2 text-body mt-3 whitespace-pre-wrap">{instructions.trim()}</p>
      ) : null}

      {children}
    </section>
  );
}
