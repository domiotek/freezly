/**
 * Stateless owner session: a cookie holding `v1.<issuedAt>.<hmac>`.
 * The HMAC key is derived from APP_SECRET, so rotating the secret invalidates every session.
 */

export const SESSION_COOKIE = "freezly_session";
export const SESSION_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;
const TOKEN_VERSION = "v1";
const CLOCK_SKEW_SECONDS = 60;

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function signingKey(secret: string): Promise<CryptoKey> {
  const raw = await crypto.subtle.digest("SHA-256", encoder.encode(`freezly-session:${secret}`));
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createSessionToken(secret: string, now = Date.now()): Promise<string> {
  const payload = `${TOKEN_VERSION}.${Math.floor(now / 1000)}`;
  const signature = await crypto.subtle.sign("HMAC", await signingKey(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(signature)}`;
}

export async function verifySessionToken(token: string, secret: string, now = Date.now()): Promise<boolean> {
  const [version, issuedAt, signature, ...rest] = token.split(".");
  if (rest.length || version !== TOKEN_VERSION || !/^\d{1,12}$/.test(issuedAt ?? "") || !signature) return false;

  const age = Math.floor(now / 1000) - Number(issuedAt);
  if (age > SESSION_MAX_AGE_SECONDS || age < -CLOCK_SKEW_SECONDS) return false;

  const signatureBytes = fromBase64Url(signature);
  if (!signatureBytes) return false;
  return crypto.subtle.verify("HMAC", await signingKey(secret), signatureBytes, encoder.encode(`${version}.${issuedAt}`));
}

export function readSessionCookie(request: Request): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) return value.join("=");
  }
  return null;
}

export async function hasValidSession(request: Request, secret: string): Promise<boolean> {
  const token = readSessionCookie(request);
  return token !== null && (await verifySessionToken(token, secret));
}

const isHttps = (request: Request) => new URL(request.url).protocol === "https:";

export function sessionCookieHeader(token: string, request: Request): string {
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax${isHttps(request) ? "; Secure" : ""}`;
}

export function clearSessionCookieHeader(request: Request): string {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${isHttps(request) ? "; Secure" : ""}`;
}

/** Compares the submitted secret with the configured one in time independent of where they differ. */
export async function secretMatches(submitted: string, expected: string | undefined): Promise<boolean> {
  if (!submitted || !expected) return false;
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(submitted)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/** Accepts only paths inside the app as a post-login target; anything else falls back to "/". */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (/[\u0000-\u001f]/.test(next)) return "/";
  return next;
}
