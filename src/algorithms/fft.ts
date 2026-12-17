import type { Pic } from "./colorConversion.ts";
export type Tap = [number, number, number];
// Radix-2 iteratif: pembalikan bit lalu pasangan kupu-kupu per tingkat.
function fft(
  r: Float64Array,
  i: Float64Array,
  start: number,
  stride: number,
  n: number,
  inv: boolean,
) {
  for (let a = 1, b = 0; a < n; a++) {
    let bit = n >> 1;
    while (b & bit) {
      b ^= bit;
      bit >>= 1;
    }
    b |= bit;
    if (a < b) {
      let x = start + a * stride,
        y = start + b * stride;
      [r[x], r[y]] = [r[y], r[x]];
      [i[x], i[y]] = [i[y], i[x]];
    }
  }
  for (let m = 2; m <= n; m *= 2) {
    const angle = ((inv ? 2 : -2) * Math.PI) / m;
    for (let j = 0; j < m / 2; j++) {
      const c = Math.cos(angle * j),
        s = Math.sin(angle * j);
      for (let a = j; a < n; a += m) {
        let x = start + a * stride,
          y = x + (stride * m) / 2,
          u = r[y] * c - i[y] * s,
          v = r[y] * s + i[y] * c;
        r[y] = r[x] - u;
        i[y] = i[x] - v;
        r[x] += u;
        i[x] += v;
      }
    }
  }
  if (inv)
    for (let j = start; j < start + n * stride; j += stride) {
      r[j] /= n;
      i[j] /= n;
    }
}
// Transformasi terpisah pada baris dan kolom.
export function fft2(
  r: Float64Array,
  i: Float64Array,
  w: number,
  h: number,
  inv = false,
) {
  for (let y = 0; y < h; y++) fft(r, i, y * w, 1, w, inv);
  for (let x = 0; x < w; x++) fft(r, i, x, w, h, inv);
}
// Padding nol ke pangkat dua. Wiener memakai H* / (|H|² + K).
export function wiener(a: Pic, taps: Tap[], K: number, sigma: number) {
  const W = 2 ** Math.ceil(Math.log2(a.width)),
    H = 2 ** Math.ceil(Math.log2(a.height)),
    N = W * H,
    zeros = () => new Float64Array(N),
    hr = zeros(),
    hi = zeros(),
    out = new ImageData(a.data.slice(), a.width, a.height);
  for (const [x, y, v] of taps)
    hr[(((y % H) + H) % H) * W + (((x % W) + W) % W)] += v;
  fft2(hr, hi, W, H);
  for (let k = 0; k < 3; k++) {
    const r = zeros(),
      i = zeros();
    for (let y = 0; y < a.height; y++)
      for (let x = 0; x < a.width; x++)
        r[y * W + x] = a.data[4 * (y * a.width + x) + k];
    fft2(r, i, W, H);
    // Untuk derau putih, taksir daya sinyal dari rata-rata spektrum lokal 5×5.
    const power = sigma
      ? r.map((v, j) => (v * v + i[j] ** 2) / (a.width * a.height))
      : null;
    for (let j = 0; j < N; j++) {
      let ratio = K;
      if (power && j) {
        let sum = 0;
        for (let u = -2; u <= 2; u++)
          for (let v = -2; v <= 2; v++)
            sum +=
              power[
                (((j % W) + u) & (W - 1)) +
                  W * ((Math.floor(j / W) + v) & (H - 1))
              ];
        ratio += sigma ** 2 / Math.max(0.001, sum / 25 - sigma ** 2);
      }
      const d = hr[j] ** 2 + hi[j] ** 2 + ratio,
        t = (r[j] * hr[j] + i[j] * hi[j]) / d;
      i[j] = (i[j] * hr[j] - r[j] * hi[j]) / d;
      r[j] = t;
    }
    fft2(r, i, W, H, true);
    for (let y = 0; y < a.height; y++)
      for (let x = 0; x < a.width; x++)
        out.data[4 * (y * a.width + x) + k] = r[y * W + x];
  }
  return out;
}
