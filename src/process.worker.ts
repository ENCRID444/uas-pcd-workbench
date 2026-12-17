import { catalog, indexOfMethod, methods, codecs } from "./catalog";
import { convert, type Pic, type Params } from "./algorithms/colorConversion";
import { geometry, resize } from "./algorithms/geometry";
import { adaptive, pixel } from "./algorithms/pixelOperations";
import { remap } from "./algorithms/histogram";
import { degrade, restore } from "./algorithms/restoration";
import { compress } from "./algorithms/compression";
import { metrics } from "./algorithms/metrics";
self.onmessage = ({
  data,
}: {
  data: { id: string; p: Params; a: Pic; b: Pic; all: boolean };
}) => {
  try {
    let { id, p, a, b, all } = data;
    const group = catalog[id][0],
      m = indexOfMethod(id),
      s = 512 / Math.max(a.width, a.height),
      small = s < 1 && (group >= 4 || id === "adaptive");
    if (small)
      a = resize(
        a,
        Math.max(1, Math.round(a.width * s)),
        Math.max(1, Math.round(a.height * s)),
      );
    const start = performance.now(),
      bad = group === 4 ? degrade(a, p) : undefined;
    let result = a;
    const rows = [];
    if (group >= 4) {
      for (const j of group === 5 || all ? [0, 1, 2] : [m]) {
        const t = performance.now(),
          { img, bytes } = bad
            ? { img: restore(bad, p, j), bytes: 0 }
            : compress(a, j, p.quality);
        const ms = performance.now() - t;
        rows.push({
          name: (bad ? methods : codecs)[j],
          ms,
          bytes,
          ...metrics(a, img),
        });
        if (j === m) result = img;
      }
    } else if (!group || id === "global") result = convert(a, id, p);
    else if (group === 1)
      result = id === "adaptive" ? adaptive(a, p) : pixel(a, b, id, p);
    else if (group === 2)
      result = id === "hist" ? a : remap(a, id === "match" ? b : undefined);
    else result = geometry(a, id, p);
    const ms = performance.now() - start;
    postMessage({ a, result, bad, rows, small, ms, ...metrics(a, result) });
  } catch (e) {
    postMessage({ error: String(e) });
  }
};
