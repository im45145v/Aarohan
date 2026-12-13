/**
 * SBI ePay AES-128-CBC helpers. Matches the official merchant integration
 * (and common community SDKs): IV = first 16 bytes of the merchant key string,
 * key = first 16 bytes of the same string. Secrets never leave Function/server env.
 */
import { createCipheriv, createDecipheriv } from "node:crypto";

const ALGO = "aes-128-cbc";

function keyAndIv(merchantKey: string): { key: Buffer; iv: Buffer } {
  if (!merchantKey.trim()) throw new Error("sbi_epay_key_missing");
  const raw = Buffer.from(merchantKey, "utf8");
  if (raw.length < 16) throw new Error("sbi_epay_key_too_short");
  const key = Buffer.alloc(16);
  raw.copy(key, 0, 0, 16);
  const iv = Buffer.alloc(16);
  raw.copy(iv, 0, 0, 16);
  return { key, iv };
}

/** Encrypt plaintext → base64 ciphertext (no newlines). */
export function sbiAesEncrypt(plaintext: string, merchantKey: string): string {
  const { key, iv } = keyAndIv(merchantKey);
  const cipher = createCipheriv(ALGO, key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return enc.toString("base64").replace(/\n/g, "");
}

/** Decrypt base64 ciphertext → utf8 plaintext. */
export function sbiAesDecrypt(ciphertext: string, merchantKey: string): string {
  const { key, iv } = keyAndIv(merchantKey);
  const cleaned = ciphertext.replace(/\n/g, "").trim();
  const buf = Buffer.from(cleaned, "base64");
  if (buf.length === 0) throw new Error("sbi_epay_bad_ciphertext");
  const decipher = createDecipheriv(ALGO, key, iv);
  return Buffer.concat([decipher.update(buf), decipher.final()]).toString("utf8");
}
