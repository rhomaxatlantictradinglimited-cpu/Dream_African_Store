import { createHmac, timingSafeEqual } from "node:crypto";

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Legacy Paystack header: hex HMAC-SHA512 of the raw body, keyed with the secret key. */
export function verifyLegacyPaystackSignature(
  rawBody: string,
  header: string | null,
  secretKey: string,
) {
  if (!header || !secretKey) return false;
  const digest = createHmac("sha512", secretKey).update(rawBody).digest("hex");
  return safeEqual(digest, header.trim());
}

/**
 * Current Paystack-Signature header: t=<unix>,v1=<key id>:<hex>.
 * The signed payload is `${t}.${rawBody}` and the key is the whsec_ secret.
 * Rejects timestamps more than five minutes from the server clock.
 */
export function verifyTimestampedPaystackSignature(
  rawBody: string,
  header: string | null,
  webhookSecret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  if (!header || !webhookSecret) return false;
  let timestamp: string | null = null;
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (key === "t") timestamp = value;
    if (key === "v1") {
      const colon = value.indexOf(":");
      if (colon !== -1) signatures.push(value.slice(colon + 1));
    }
  }
  if (!timestamp || signatures.length === 0) return false;
  const signedAt = Number(timestamp);
  if (!Number.isFinite(signedAt) || Math.abs(nowSeconds - signedAt) > 300) return false;
  const digest = createHmac("sha512", webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return signatures.some((signature) => safeEqual(digest, signature));
}

export function verifyPaystackWebhook(input: {
  rawBody: string;
  timestampedHeader: string | null;
  legacyHeader: string | null;
  webhookSecret?: string;
  secretKey?: string;
  nowSeconds?: number;
}) {
  if (
    input.webhookSecret &&
    verifyTimestampedPaystackSignature(
      input.rawBody,
      input.timestampedHeader,
      input.webhookSecret,
      input.nowSeconds,
    )
  ) {
    return true;
  }
  if (
    input.secretKey &&
    verifyLegacyPaystackSignature(input.rawBody, input.legacyHeader, input.secretKey)
  ) {
    return true;
  }
  return false;
}
