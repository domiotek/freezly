/**
 * One-time confirmation messages ("Dodano pudełka M9–M14.") carried across an
 * action's redirect in a short-lived cookie. The layout loader reads and
 * clears it. Plain text only: React escapes it when rendering.
 */
const FLASH_COOKIE = "freezly_flash";

const attrs = (request: Request) =>
  `Path=/; HttpOnly; SameSite=Lax${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`;

export function flashCookieHeader(message: string, request: Request): string {
  return `${FLASH_COOKIE}=${encodeURIComponent(message)}; Max-Age=60; ${attrs(request)}`;
}

export function clearFlashCookieHeader(request: Request): string {
  return `${FLASH_COOKIE}=; Max-Age=0; ${attrs(request)}`;
}

export function readFlash(request: Request): string | null {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name !== FLASH_COOKIE) continue;
    try {
      return decodeURIComponent(rest.join("=")).slice(0, 200) || null;
    } catch {
      return null;
    }
  }
  return null;
}
