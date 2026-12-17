import type { Pic } from "./colorConversion.ts";
type Bytes = Uint8ClampedArray;
// Pasangan panjang 1–255 dan nilai, lalu uraikan kembali.
function rle(d: Bytes) {
  const packed = new Uint8Array(d.length * 2),
    out = d.slice();
  let n = 0;
  for (let j = 0; j < d.length;) {
    let l = 1;
    while (l < 255 && d[j + l] === d[j]) l++;
    packed[n++] = l;
    packed[n++] = d[j];
    j += l;
  }
  out.fill(0);
  for (let i = 0, j = 0; i < n; i += 2) {
    out.fill(packed[i + 1], j, j + packed[i]);
    j += packed[i];
  }
  return { out, bytes: n };
}
type Tree = { v: number; n: number; l?: Tree; r?: Tree };
// Gabungkan dua simpul teringan. Tabel 256 frekuensi 32 bit merekonstruksi pohon.
function huffman(d: Bytes) {
  const freq = new Uint32Array(256);
  for (const v of d) freq[v]++;
  const q: Tree[] = Array.from(freq, (n, v) => ({ v, n })).filter((x) => x.n);
  while (q.length > 1) {
    q.sort((a, b) => b.n - a.n);
    const l = q.pop()!,
      r = q.pop()!;
    q.push({ v: -1, l, r, n: l.n + r.n });
  }
  const codes: string[] = [];
  function walk(t: Tree, s: string) {
    if (t.v >= 0) codes[t.v] = s || "0";
    else {
      walk(t.l!, s + "0");
      walk(t.r!, s + "1");
    }
  }
  walk(q[0], "");
  let bits = 0;
  freq.forEach((n, v) => {
    if (n) bits += n * codes[v].length;
  });
  const packed = new Uint8Array(Math.ceil(bits / 8)),
    out = new Uint8ClampedArray(d.length);
  let j = 0;
  for (const v of d)
    for (const bit of codes[v]) {
      if (bit === "1") packed[j >> 3] |= 1 << (j % 8);
      j++;
    }
  let t = q[0],
    n = 0;
  for (let i = 0; i < bits; i++) {
    if (t.v < 0) t = packed[i >> 3] & (1 << (i % 8)) ? t.r! : t.l!;
    if (t.v >= 0) {
      out[n++] = t.v;
      t = q[0];
    }
  }
  return { out, bytes: packed.length + freq.byteLength };
}
const base = [
  16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16,
  24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109,
  103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
];
const C = Float64Array.from(
  { length: 64 },
  (_, i) =>
    (Math.cos((Math.PI * (2 * (i % 8) + 1) * (i >> 3)) / 16) *
      (i < 8 ? Math.SQRT1_2 : 1)) /
    2,
);
const zig: number[] = [];
for (let s = 0; s < 15; s++)
  for (let j = 0; j < 8; j++) {
    const y = s % 2 ? j : 7 - j,
      x = s - y;
    if (x >= 0 && x < 8) zig.push(8 * y + x);
  }
// DCT ortonormal C X Cᵀ dan invers Cᵀ F C, dua lintasan satu dimensi.
function transform(a: Float64Array, b: Float64Array, inv: boolean) {
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      let s = 0;
      for (let k = 0; k < 8; k++)
        s += a[8 * y + k] * C[inv ? 8 * k + x : 8 * x + k];
      b[8 * x + y] = s;
    }
}
// Estimasi per simbol: satu byte run nol, dua byte nilai bertanda, satu penanda akhir per blok.
function dct(d: Bytes, w: number, h: number, Q: number) {
  const scale = Q < 50 ? 5000 / Q : 200 - 2 * Q,
    q = base.map((v) =>
      Math.min(255, Math.max(1, Math.floor((v * scale + 50) / 100))),
    ),
    a = new Float64Array(64),
    b = a.slice(),
    out = d.slice();
  let bytes = 0;
  for (let k = 0; k < 3; k++)
    for (let y = 0; y < h; y += 8)
      for (let x = 0; x < w; x += 8) {
        for (let i = 0; i < 64; i++)
          a[i] =
            d[
              k * w * h +
                Math.min(y + (i >> 3), h - 1) * w +
                Math.min(x + (i % 8), w - 1)
            ] - 128;
        transform(a, b, false);
        transform(b, a, false);
        let run = 0;
        const symbols: number[] = [];
        for (const i of zig) {
          let v = Math.round(a[i] / q[i]);
          if (v) {
            symbols.push(run, v);
            run = 0;
          } else run++;
          a[i] = v * q[i];
        }
        bytes += 1 + (3 * symbols.length) / 2;
        transform(a, b, true);
        transform(b, a, true);
        for (let i = 0; i < 64; i++)
          if (y + (i >> 3) < h && x + (i % 8) < w)
            out[k * w * h + (y + (i >> 3)) * w + x + (i % 8)] = a[i] + 128;
      }
  return { out, bytes };
}
// Data mentah planar RGB. Alfa dipertahankan terpisah di luar perbandingan.
export function compress(a: Pic, m: number, Q: number) {
  const n = a.width * a.height,
    d = new Uint8ClampedArray(n * 3);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) d[k * n + i] = a.data[4 * i + k];
  const { out, bytes } =
    m === 0 ? dct(d, a.width, a.height, Q) : m === 1 ? rle(d) : huffman(d);
  if (m && out.some((v, i) => v !== d[i]))
    throw Error("Verifikasi dekode gagal");
  const img = new ImageData(a.data.slice(), a.width, a.height);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) img.data[4 * i + k] = out[k * n + i];
  return { img, bytes };
}
