import { encode } from "uqr";
import { describe, expect, it } from "vitest";

import { labelUrl, paginate, qrSvg } from "./labels.server";

describe("labelUrl", () => {
  it("builds the box page URL on the given origin", () => {
    expect(labelUrl("https://freezly.omiotech.pl", "M6")).toBe("https://freezly.omiotech.pl/b/M6");
    expect(labelUrl("https://freezly.omiotech.pl/", "L12")).toBe("https://freezly.omiotech.pl/b/L12");
  });
});

describe("qrSvg", () => {
  const url = "https://freezly.omiotech.pl/b/M6";

  it("fits a box URL in QR version 3 (29 × 29) at level M", () => {
    const qr = encode(url, { ecc: "M", border: 0 });
    expect(qr.version).toBe(3);
    expect(qr.size).toBe(29);
    // Longest realistic ID (L999999) still fits version 3.
    expect(encode(labelUrl("https://freezly.omiotech.pl", "L999999"), { ecc: "M", border: 0 }).version).toBe(3);
  });

  it("renders one path inside a 33-unit viewBox with a quiet zone", () => {
    const svg = qrSvg(url);
    expect(svg).toContain('viewBox="0 0 33 33"');
    expect(svg.match(/<path /g)).toHaveLength(1);
    // Top-left finder pattern starts at the quiet-zone offset with a 7-module run.
    expect(svg).toContain("M2 2h7v1h-7z");
  });

  it("is deterministic", () => {
    expect(qrSvg(url)).toBe(qrSvg(url));
    expect(qrSvg(url)).not.toBe(qrSvg("https://freezly.omiotech.pl/b/M7"));
  });

  it("stays small", () => {
    expect(qrSvg(url).length).toBeLessThan(4000);
  });
});

describe("paginate", () => {
  const ids = (n: number) => Array.from({ length: n }, (_, i) => `M${i + 1}`);

  it.each([
    [0, []],
    [24, [24]],
    [25, [24, 1]],
    [30, [24, 6]],
  ])("%i labels -> sheets %j", (n, sizes) => {
    expect(paginate(ids(n)).map((s) => s.length)).toEqual(sizes);
  });

  it("keeps order and starts every sheet at the first position", () => {
    const [first, second] = paginate(ids(30));
    expect(first[0]).toBe("M1");
    expect(second[0]).toBe("M25");
  });
});

describe("qrSvg cost", () => {
  it("encodes a sheet of 24 codes quickly enough for the Workers CPU budget", () => {
    qrSvg("warm-up");
    const start = performance.now();
    for (let i = 1; i <= 24; i++) qrSvg(`https://freezly.omiotech.pl/b/M${i}`);
    // Generous bound for slow CI machines; typical is ~2 ms.
    expect(performance.now() - start).toBeLessThan(10);
  });
});
