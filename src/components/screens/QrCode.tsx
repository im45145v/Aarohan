"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** QR of the pass code only (the registration reference). It carries no personal data. */
export function QrCode({ value, size = 150 }: { value: string; size?: number }) {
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
      aria-label={`QR code for pass ${value}`}
      className="[&>svg]:h-full [&>svg]:w-full"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
