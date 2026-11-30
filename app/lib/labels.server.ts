/**
 * QR sticker data. Server-only (the encoder stays out of the browser bundle).
 * Pure: the caller passes the public origin (env.PUBLIC_URL), never the
 * request host, so stickers printed from a dev server still point at production.
 */
import { encode } from "uqr";

export const LABELS_PER_SHEET = 24;

/** Quiet zone around the code, in modules; the label's white padding adds more. */
const QUIET_ZONE = 2;

/**
 * Fixed mask pattern. uqr's automatic choice scores all 8 masks and costs
 * ~0.8 ms per code (~20 ms for a sheet of 24, over the Workers free-plan CPU
 * budget); a fixed, standard-conforming mask costs ~0.07 ms. Mask 3 is the
 * one uqr picks most often for box URLs.
 */
const MASK_PATTERN = 3;

export function labelUrl(origin: string, id: string): string {
  return `${origin.replace(/\/+$/, "")}/b/${id}`;
}

/**
 * QR code (error correction M) as a compact SVG: one path, one rectangle run
 * per horizontal stretch of dark modules. Scales to its container.
 */
export function qrSvg(text: string): string {
  const { data, size } = encode(text, { ecc: "M", border: 0, maskPattern: MASK_PATTERN });
  let path = "";
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (!data[y][x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < size && data[y][x]) x++;
      path += `M${start + QUIET_ZONE} ${y + QUIET_ZONE}h${x - start}v1h${start - x}z`;
    }
  }
  const box = size + QUIET_ZONE * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" shape-rendering="crispEdges" aria-hidden="true"><rect width="${box}" height="${box}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}

/** Splits labels into A4 sheets, always starting at the first position. */
export function paginate<T>(items: T[], perSheet = LABELS_PER_SHEET): T[][] {
  const sheets: T[][] = [];
  for (let i = 0; i < items.length; i += perSheet) sheets.push(items.slice(i, i + perSheet));
  return sheets;
}
