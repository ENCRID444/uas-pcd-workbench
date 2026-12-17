import { mapRGB, type Pic, type Params } from "./colorConversion.ts";
import { wiener, type Tap } from "./fft.ts";
// Sebarkan massa garis ke empat sel terdekat, jumlah bobot satu.
export function psf(p: Params): Tap[] {
  if (p.damage !== 2) return [[0, 0, 1]];
  const t = (p.theta * Math.PI) / 180,
    r = Math.floor(p.L / 2),
    n = 2 * r + 1,
    f = new Float64Array(n * n);
  for (let j = -(p.L - 1) / 2; j <= (p.L - 1) / 2; j++) {
    let x = r + j * Math.cos(t),
      y = r + j * Math.sin(t);
    for (let u = Math.floor(x); u <= Math.ceil(x); u++)
      for (let v = Math.floor(y); v <= Math.ceil(y); v++)
        f[v * n + u] += ((1 - Math.abs(u - x)) * (1 - Math.abs(v - y))) / p.L;
  }
  const taps: Tap[] = [];
  f.forEach((v, j) => {
    if (v > 1e-12) taps.push([(j % n) - r, Math.floor(j / n) - r, v]);
  });
  return taps;
}
// Benih tetap untuk perbandingan adil. Gaussian memakai Box–Muller.
export function degrade(a: Pic, p: Params) {
  let seed = 1897;
  const rand = () =>
    ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) + 0.5) / 4294967296;
  const taps = psf(p),
    w = a.width,
    h = a.height,
    W = 2 ** Math.ceil(Math.log2(w)),
    H = 2 ** Math.ceil(Math.log2(h));
  return mapRGB(a, (r, g, b, j) => {
    if (!p.damage)
      return rand() < p.density / 100 ? [rand() < 0.5 ? 0 : 255] : [r, g, b];
    if (p.damage === 1) {
      let z =
        p.sigma *
        Math.sqrt(-2 * Math.log(rand())) *
        Math.cos(2 * Math.PI * rand());
      return [r + z, g + z, b + z];
    }
    const c = [0, 0, 0];
    for (const [u, v, q] of taps) {
      let x = ((j % w) - u) & (W - 1),
        y = (Math.floor(j / w) - v) & (H - 1);
      if (x < w && y < h)
        for (let k = 0; k < 3; k++) c[k] += q * a.data[4 * (y * w + x) + k];
    }
    return c;
  });
}
// Rerata atau statistik urutan tengah dengan replikasi batas.
export function restore(a: Pic, p: Params, m: number) {
  if (m === 2) return wiener(a, psf(p), p.K, p.damage === 1 ? p.sigma : 0);
  const r = p.size + 1,
    w = a.width,
    h = a.height,
    buf = new Uint8Array((2 * r + 1) ** 2);
  return mapRGB(a, (_, __, ___, j) =>
    [0, 1, 2].map((k) => {
      let n = 0,
        sum = 0;
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++) {
          const i =
            Math.min(h - 1, Math.max(0, Math.floor(j / w) + y)) * w +
            Math.min(w - 1, Math.max(0, (j % w) + x));
          sum += buf[n++] = a.data[4 * i + k];
        }
      return m ? buf.sort()[n >> 1] : sum / n;
    }),
  );
}
