import { createHmac, timingSafeEqual } from "node:crypto";

export const DEFAULT_WEBHOOK_TOLERANCE_SECONDS = 300;

/**
 * Inputs for verifying a Paddle Billing v1 `Paddle-Signature` header against the exact raw body.
 */
export interface VerifyPaddleSignatureOptions {
  rawBody: string;
  signatureHeader: string | null;
  secret: string;
  now: Date;
  toleranceSeconds?: number;
}

/**
 * Inputs for signing a Paddle Billing v1 webhook payload (`ts=<sec>;h1=<hex>`).
 */
export interface SignPaddleWebhookOptions {
  rawBody: string;
  secret: string;
  timestampSeconds: number;
}

/**
 * Computes a Paddle Billing v1 `Paddle-Signature` header (`ts=<sec>;h1=<hmac-sha256-hex>`).
 */
export function signPaddleWebhook({
  rawBody,
  secret,
  timestampSeconds,
}: SignPaddleWebhookOptions): string {
  const digest = createHmac("sha256", secret)
    .update(`${timestampSeconds}:${rawBody}`, "utf8")
    .digest("hex");
  return `ts=${timestampSeconds};h1=${digest}`;
}

/**
 * Verifies a Paddle Billing v1 `Paddle-Signature` header in constant time against `secret`,
 * supporting multiple rotated `h1` digests and enforcing a timestamp skew window relative to `now`.
 */
export function verifyPaddleSignature({
  rawBody,
  signatureHeader,
  secret,
  now,
  toleranceSeconds = DEFAULT_WEBHOOK_TOLERANCE_SECONDS,
}: VerifyPaddleSignatureOptions): boolean {
  if (signatureHeader === null || signatureHeader.trim() === "" || secret === "") {
    return false;
  }

  const parsed = parseSignatureHeader(signatureHeader);
  if (parsed === null) return false;

  const nowSeconds = Math.floor(now.getTime() / 1000);
  if (Math.abs(nowSeconds - parsed.timestampSeconds) > toleranceSeconds) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${parsed.timestampSeconds}:${rawBody}`, "utf8")
    .digest();

  for (const hex of parsed.signatures) {
    const candidate = Buffer.from(hex, "hex");
    if (candidate.length === expected.length && timingSafeEqual(candidate, expected)) {
      return true;
    }
  }
  return false;
}

interface ParsedSignatureHeader {
  timestampSeconds: number;
  signatures: readonly string[];
}

const HEX_SHA256_PATTERN = /^[0-9a-f]{64}$/i;
const DIGITS_PATTERN = /^\d+$/;

function parseSignatureHeader(header: string): ParsedSignatureHeader | null {
  let timestampSeconds: number | null = null;
  const signatures: string[] = [];

  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (trimmed === "") continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) return null;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();

    if (key === "ts") {
      if (timestampSeconds !== null || !DIGITS_PATTERN.test(value)) return null;
      const parsed = Number.parseInt(value, 10);
      if (!Number.isSafeInteger(parsed)) return null;
      timestampSeconds = parsed;
    } else if (key === "h1") {
      if (!HEX_SHA256_PATTERN.test(value)) return null;
      signatures.push(value);
    }
  }

  if (timestampSeconds === null || signatures.length === 0) return null;
  return { timestampSeconds, signatures };
}
