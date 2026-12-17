import type { Pic } from "./colorConversion.ts";
// Galat kuadrat rata-rata tiga kanal, puncak sinyal 255.
export function metrics(a: Pic, b: Pic) {
  if (a.width !== b.width || a.height !== b.height)
    return { mse: NaN, psnr: NaN };
  let s = 0;
  for (let i = 0; i < a.data.length; i++)
    if (i % 4 !== 3) s += (a.data[i] - b.data[i]) ** 2;
  const mse = s / (3 * a.width * a.height);
  return { mse, psnr: 10 * Math.log10(65025 / mse) };
}
