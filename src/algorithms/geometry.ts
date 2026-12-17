import type { Pic, Params } from "./colorConversion.ts";
// Pemetaan balik pusat piksel, interpolasi empat tetangga berbobot luas dan alfa.
export function geometry(a: Pic, id: string, p: Params) {
  const w = a.width,
    h = a.height,
    W = id === "scale" ? Math.max(1, Math.round(w * p.sx)) : w,
    H = id === "scale" ? Math.max(1, Math.round(h * p.sy)) : h;
  const out = new ImageData(W, H),
    t = (p.angle * Math.PI) / 180,
    c = Math.cos(t),
    s = Math.sin(t);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let x = i,
        y = j;
      if (id === "move") {
        x -= p.tx;
        y -= p.ty;
      }
      if (id === "flip") {
        if (p.axis !== 1) x = w - 1 - i;
        if (p.axis !== 0) y = h - 1 - j;
      }
      if (id === "scale") {
        x = ((i + 0.5) * w) / W - 0.5;
        y = ((j + 0.5) * h) / H - 0.5;
      }
      if (id === "rotate") {
        const u = i - (w - 1) / 2,
          v = j - (h - 1) / 2;
        x = c * u + s * v + (w - 1) / 2;
        y = c * v - s * u + (h - 1) / 2;
      }
      if (x < -0.5 || y < -0.5 || x >= w - 0.5 || y >= h - 0.5) continue;
      const k = 4 * (j * W + i);
      if (p.interp === 1 || id === "move" || id === "flip") {
        const l = 4 * (Math.round(y) * w + Math.round(x));
        for (let n = 0; n < 4; n++) out.data[k + n] = a.data[l + n];
        continue;
      }
      const X = Math.floor(x),
        Y = Math.floor(y),
        dx = x - X,
        dy = y - Y;
      let r = 0,
        g = 0,
        b = 0,
        alpha = 0;
      for (let m = 0; m < 4; m++) {
        let u = m % 2,
          v = m >> 1,
          l =
            4 *
            (Math.min(h - 1, Math.max(0, Y + v)) * w +
              Math.min(w - 1, Math.max(0, X + u))),
          q = (u ? dx : 1 - dx) * (v ? dy : 1 - dy) * a.data[l + 3];
        alpha += q;
        r += q * a.data[l];
        g += q * a.data[l + 1];
        b += q * a.data[l + 2];
      }
      if (alpha) out.data.set([r / alpha, g / alpha, b / alpha, alpha], k);
    }
  return out;
}
export function resize(a: Pic, w: number, h: number) {
  return geometry(a, "scale", { sx: w / a.width, sy: h / a.height });
}
