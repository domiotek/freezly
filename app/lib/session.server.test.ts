import { describe, expect, it } from "vitest";
import {
  SESSION_MAX_AGE_SECONDS,
  clearSessionCookieHeader,
  createSessionToken,
  hasValidSession,
  readSessionCookie,
  safeNext,
  secretMatches,
  sessionCookieHeader,
  verifySessionToken,
} from "./session.server";

const SECRET = "test-secret-0123456789abcdefghij";
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 10, 30);

describe("session token", () => {
  it("accepts a freshly issued token", async () => {
    const token = await createSessionToken(SECRET, NOW);
    expect(await verifySessionToken(token, SECRET, NOW)).toBe(true);
  });

  it("is still valid 200 days after login", async () => {
    const token = await createSessionToken(SECRET, NOW);
    expect(await verifySessionToken(token, SECRET, NOW + 200 * DAY)).toBe(true);
  });

  it("expires after 365 days", async () => {
    const token = await createSessionToken(SECRET, NOW);
    expect(await verifySessionToken(token, SECRET, NOW + SESSION_MAX_AGE_SECONDS * 1000)).toBe(true);
    expect(await verifySessionToken(token, SECRET, NOW + 366 * DAY)).toBe(false);
  });

  it("rejects a token with an altered issue date", async () => {
    const [v, issued, sig] = (await createSessionToken(SECRET, NOW)).split(".");
    const tampered = `${v}.${Number(issued) + 3600}.${sig}`;
    expect(await verifySessionToken(tampered, SECRET, NOW)).toBe(false);
  });

  it("rejects a forged signature and malformed tokens", async () => {
    const [v, issued] = (await createSessionToken(SECRET, NOW)).split(".");
    for (const token of [`${v}.${issued}.AAAA`, `${v}.${issued}.`, `${v}.${issued}`, "garbage", "", `v2.${issued}.abc`, `${v}.${issued}.a+b/`]) {
      expect(await verifySessionToken(token, SECRET, NOW)).toBe(false);
    }
  });

  it("rejects tokens issued under a previous secret", async () => {
    const token = await createSessionToken(SECRET, NOW);
    expect(await verifySessionToken(token, "rotated-secret-zyxwvutsrqponm", NOW)).toBe(false);
  });

  it("rejects tokens issued in the future", async () => {
    const token = await createSessionToken(SECRET, NOW + DAY);
    expect(await verifySessionToken(token, SECRET, NOW)).toBe(false);
  });
});

describe("session cookie", () => {
  const https = new Request("https://freezly.example/");
  const http = new Request("http://localhost:5173/");

  it("is httpOnly, Lax, one year, and Secure only over https", () => {
    const header = sessionCookieHeader("tok", https);
    expect(header).toContain("freezly_session=tok");
    expect(header).toContain("HttpOnly");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain(`Max-Age=${SESSION_MAX_AGE_SECONDS}`);
    expect(header).toContain("Secure");
    expect(sessionCookieHeader("tok", http)).not.toContain("Secure");
  });

  it("clears with Max-Age=0", () => {
    expect(clearSessionCookieHeader(https)).toContain("Max-Age=0");
  });

  it("reads the session cookie among others", async () => {
    const token = await createSessionToken(SECRET);
    const request = new Request("https://freezly.example/", { headers: { Cookie: `a=1; freezly_session=${token}; b=2` } });
    expect(readSessionCookie(request)).toBe(token);
    expect(await hasValidSession(request, SECRET)).toBe(true);
  });

  it("treats a request without the cookie as no session", async () => {
    expect(await hasValidSession(new Request("https://freezly.example/"), SECRET)).toBe(false);
  });
});

describe("secretMatches", () => {
  it("accepts only the exact secret", async () => {
    expect(await secretMatches(SECRET, SECRET)).toBe(true);
    expect(await secretMatches(SECRET + "x", SECRET)).toBe(false);
    expect(await secretMatches("test-secret", SECRET)).toBe(false);
  });

  it("rejects an empty submission and a missing configured secret", async () => {
    expect(await secretMatches("", SECRET)).toBe(false);
    expect(await secretMatches(SECRET, undefined)).toBe(false);
    expect(await secretMatches("", "")).toBe(false);
  });
});

describe("safeNext", () => {
  it("keeps paths inside the app", () => {
    expect(safeNext("/b/M2")).toBe("/b/M2");
    expect(safeNext("/dishes?q=gulasz")).toBe("/dishes?q=gulasz");
  });

  it("falls back to home for anything outside the app", () => {
    for (const next of [null, undefined, "", "https://evil.example/", "//evil.example", "/\\evil.example", "javascript:alert(1)", "b/M2", "/\nx"]) {
      expect(safeNext(next)).toBe("/");
    }
  });
});
