/**
 * Pure helpers for manual UPI pay links and QR payloads. Settings/payment is
 * the source of truth; nothing here hardcodes a VPA or fee.
 */

export type UpiPayDetails = {
  upiId: string;
  payeeName: string;
  amount: number;
  /** Optional UPI transaction note (`tn`). */
  note?: string | null;
};

/** Builds a standard `upi://pay` deep link for QR codes and "Pay with UPI app". */
export function buildUpiPayUrl(details: UpiPayDetails): string {
  const params = new URLSearchParams({
    pa: details.upiId.trim(),
    pn: details.payeeName.trim(),
    am: String(details.amount),
    cu: "INR",
  });
  const note = details.note?.trim();
  if (note) params.set("tn", note.slice(0, 80));
  return `upi://pay?${params.toString()}`;
}

export function canBuildUpiPayUrl(details: Partial<UpiPayDetails>): details is UpiPayDetails {
  return Boolean(
    details.upiId?.trim() &&
      details.payeeName?.trim() &&
      typeof details.amount === "number" &&
      Number.isFinite(details.amount) &&
      details.amount > 0,
  );
}
