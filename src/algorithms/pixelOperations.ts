import { mono, mapRGB, type Pic, type Params } from "./colorConversion.ts";
import { resize } from "./geometry.ts";
// Operasi kanal independen atau logika atas dua nilai biner.
export function pixel(a: Pic, b: Pic, id: string, p: Params) {
  const logic = id === "logic",
    bin = logic && p.bits === 1,
    need = logic ? p.op !== 2 : id === "math" && p.source === 1;
  const B = need ? resize(b, a.width, a.height) : a,
    A0 = bin ? mono(a) : null,
    B0 = bin ? mono(B) : null;
  return mapRGB(a, (r, g, b, i) =>
    [r, g, b].map((v, k) => {
      const x = A0 ? (A0[i] >= p.T ? 255 : 0) : v,
        y = B0 ? (B0[i] >= p.T ? 255 : 0) : need ? B.data[i * 4 + k] : p.value;
      switch (id) {
        case "bright":
          return x + p.light;
        case "contrast":
          return 128 + (x - 128) * p.factor;
        case "negative":
          return 255 - x;
        case "logic":
          return [x & y, x | y, 255 - x, x ^ y][p.op];
        default:
          return [x + y, x - y, x * y, y ? x / y : 0][p.op];
      }
    }),
  );
}
// Citra integral memberi jumlah blok lokal dengan empat akses memori.
export function adaptive(a: Pic, p: Params) {
  const w = a.width,
    h = a.height,
    S = w + 1,
    F = new Float64Array(S * (h + 1)),
    m = mono(a),
    r = p.block >> 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let i = (y + 1) * S + x + 1;
      F[i] = m[y * w + x] + F[i - 1] + F[i - S] - F[i - S - 1];
    }
  return mapRGB(a, (_, __, ___, i) => {
    let x = i % w,
      y = Math.floor(i / w),
      l = Math.max(0, x - r),
      t = Math.max(0, y - r),
      u = Math.min(w, x + r + 1),
      v = Math.min(h, y + r + 1);
    return [
      m[i] >
      (F[v * S + u] - F[t * S + u] - F[v * S + l] + F[t * S + l]) /
        ((u - l) * (v - t)) -
        p.C
        ? 255
        : 0,
    ];
  });
}
