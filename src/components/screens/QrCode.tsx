"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** Renders a QR for an opaque string (gate pass token or UPI pay URL). No personal data in the component. */
export function QrCode({
  value,
  size = 150,
  label,
}: {
  value: string;
  size?: number;
  /** Accessible label; defaults to a generic QR description. */
  label?: string;
}) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let cancelled = false;
    QRCode.toString(value, { type: "svg", margin: 0, color: { dark: "#1A1E20", light: "#F2F0E8" } }).then(
      (s) => !cancelled && setSvg(s),
    );
    return () => {
      cancelled = true;
    };
  }, [value]);
  return (
    <div
      role="img"
      aria-label={label ?? "QR code"}
      className="[&>svg]:h-full [&>svg]:w-full"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
