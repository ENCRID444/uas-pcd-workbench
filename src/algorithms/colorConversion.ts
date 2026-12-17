export type Pic = ImageData;
export type Params = Record<string, number>;
// Luminans BT.601 pada rentang penuh.
export const gray = (r: number, g: number, b: number) =>
  0.299 * r + 0.587 * g + 0.114 * b;
export function mono(a: Pic) {
  const d = a.data;
  return Uint8ClampedArray.from({ length: d.length / 4 }, (_, i) =>
    gray(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]),
  );
}
// Array terjepit membulatkan dan membatasi hasil kanal.
export function mapRGB(
  a: Pic,
  f: (r: number, g: number, b: number, i: number) => number[],
) {
  const out = new ImageData(a.width, a.height),
    d = a.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = f(d[i], d[i + 1], d[i + 2], i / 4);
    out.data[i] = v[0];
    out.data[i + 1] = v[1] ?? v[0];
    out.data[i + 2] = v[2] ?? v[0];
    out.data[i + 3] = d[i + 3];
  }
  return out;
}
// HSV memakai selisih maksimum-minimum, hue dinormalisasi dari enam sektor.
export function convert(a: Pic, id: string, p: Params) {
  return mapRGB(a, (r, g, b) => {
    const y = gray(r, g, b);
    if (id === "gray") return [y];
    if (id === "binary" || id === "global")
      return [Math.round(y) >= p.T ? 255 : 0];
    const v = Math.max(r, g, b),
      d = v - Math.min(r, g, b),
      h = d
        ? ((v === r
            ? (g - b) / d
            : v === g
              ? 2 + (b - r) / d
              : 4 + (r - g) / d) +
            6) %
          6
        : 0;
    const c =
      id === "hsv"
        ? [(h * 255) / 6, v ? (255 * d) / v : 0, v]
        : [y, 128 + (b - y) / 1.772, 128 + (r - y) / 1.402];
    return p.channel ? [c[p.channel - 1]] : c;
  });
}
