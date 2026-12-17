import { mono, mapRGB, type Pic } from "./colorConversion.ts";
// Frekuensi tiap tingkat intensitas, opsional dibagi jumlah piksel.
export function hist(a: Pic, channel = -1, pdf = false) {
  const f = new Float64Array(256);
  if (channel < 0) for (const v of mono(a)) f[v]++;
  else for (let i = channel; i < a.data.length; i += 4) f[a.data[i]]++;
  return pdf ? f.map((n) => n / (a.width * a.height)) : f;
}
// CDF merupakan jumlah berjalan probabilitas.
function cdf(a: Pic) {
  let s = 0;
  return hist(a, -1, true).map((n) => (s += n));
}
// Cari intensitas referensi dengan CDF terdekat, atau petakan ekstrem secara linear.
export function remap(a: Pic, b?: Pic) {
  const f = hist(a),
    l = f.findIndex(Boolean),
    h = 255 - f.slice().reverse().findIndex(Boolean),
    y = mono(a);
  let lut = f.map((_, i) => (l === h ? i : (255 * (i - l)) / (h - l)));
  if (b) {
    const ref = cdf(b);
    lut = cdf(a).map((v) => {
      let best = 0;
      for (let i = 1; i < 256; i++)
        if (Math.abs(ref[i] - v) < Math.abs(ref[best] - v)) best = i;
      return best;
    });
  }
  return mapRGB(a, (_, __, ___, i) => [lut[y[i]]]);
}
// Maksimalkan varians antarkelas untuk kelas <T dan ≥T.
export function otsu(a: Pic) {
  const f = hist(a),
    N = a.width * a.height,
    total = f.reduce((s, n, i) => s + n * i, 0);
  let best = -1,
    t = 128,
    w = 0,
    s = 0;
  for (let i = 0; i < 255; i++) {
    w += f[i];
    s += i * f[i];
    if (!w || w === N) continue;
    const v = (s * N - total * w) ** 2 / (w * (N - w));
    if (v > best) {
      best = v;
      t = i + 1;
    }
  }
  return t;
}
