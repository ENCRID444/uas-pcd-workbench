import { useEffect, useRef, useState } from "react";
import {
  ChartColumn,
  SlidersHorizontal,
  BookOpen,
  RotateCcw,
  Upload,
  Check,
  Info,
} from "lucide-react";
import { catalog } from "./catalog";
import type { Pic, Params } from "./algorithms/colorConversion";
import { hist, otsu } from "./algorithms/histogram";
import { psf } from "./algorithms/restoration";
type Metric = { ms: number; mse: number; psnr: number };
export type Result = Metric & {
  a: Pic;
  result: Pic;
  bad?: Pic;
  small: boolean;
  rows: (Metric & { bytes: number; name: string })[];
};
export const dim = (a: Pic) => a.width + " × " + a.height;
const fmt = (n: number) =>
  Number.isNaN(n) ? "—" : n === Infinity ? "∞" : n.toFixed(2);
function Graph({ a, mode }: { a: Pic; mode: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.clearRect(0, 0, 512, 172);
    const data = (mode === 1 ? [0, 1, 2] : [-1]).map((k) =>
        hist(a, k, mode === 2),
      ),
      max = Math.max(...data.flatMap((f) => Array.from(f)), 0.000001);
    data.forEach((f, i) => {
      g.fillStyle =
        mode === 1 ? ["#ef535399", "#44b98399", "#4285ff99"][i] : "#568ef2";
      f.forEach((v, j) => g.fillRect(j * 2, 172, 2, (-v / max) * 164));
    });
    g.fillStyle = "#91919b";
    g.font = "18px monospace";
    g.fillText(mode === 2 ? max.toFixed(4) : String(max), 6, 21);
  }, [a, mode]);
  return (
    <>
      <canvas className="graph" width="512" height="172" ref={ref} />
      <div className="flex justify-between text-xs muted font-mono">
        <span>0</span>
        <span>128</span>
        <span>255</span>
      </div>
    </>
  );
}
function Range({
  label,
  v,
  min,
  max,
  step,
  set,
}: {
  label: string;
  v: number;
  min: number;
  max: number;
  step: number;
  set: (v: number) => void;
}) {
  const [draft, edit] = useState<string>();
  return (
    <div className="range">
      <div className="line">
        {label}
        <input
          aria-label={label}
          type="number"
          min={min}
          max={max}
          step={step}
          value={draft ?? v}
          onChange={(e) => {
            edit(e.target.value);
            const x = e.target.valueAsNumber;
            if (e.target.validity.valid && Number.isFinite(x)) set(x);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={() => {
            if (draft) {
              const x = Number(draft);
              if (Number.isFinite(x))
                set(
                  +Math.max(
                    min,
                    Math.min(max, min + step * Math.round((x - min) / step)),
                  ).toFixed(5),
                );
            }
            edit(undefined);
          }}
        />
      </div>
      <input
        type="range"
        aria-label={"Geser " + label}
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => set(+e.target.value)}
      />
    </div>
  );
}
function Kernel({
  p,
  motion = false,
  median = false,
}: {
  p: Params;
  motion?: boolean;
  median?: boolean;
}) {
  const n = motion ? 2 * Math.floor(p.L / 2) + 1 : p.size * 2 + 3,
    f = new Float64Array(n * n);
  if (motion)
    for (const [x, y, v] of psf(p)) f[(y + (n >> 1)) * n + x + (n >> 1)] = v;
  else f.fill(1 / (n * n));
  return (
    <details>
      <summary>
        {motion ? "Matriks PSF" : median ? "Jendela median" : "Kernel rerata"} ·{" "}
        {n} × {n}
      </summary>
      <div className="overflow-auto max-h-48">
        <div
          className="grid font-mono text-xs"
          style={{ gridTemplateColumns: "repeat(" + n + ", 52px)" }}
        >
          {Array.from(f, (v, i) => (
            <span key={i} className="cell">
              {median ? "•" : v ? v.toFixed(3) : 0}
            </span>
          ))}
        </div>
      </div>
    </details>
  );
}
export function Inspector({
  id,
  p,
  set,
  r,
  b,
  upload,
  reset,
  tab,
  tabs,
  compare,
}: {
  id: string;
  p: Params;
  set: (k: string, v: number) => void;
  r: Result;
  b: string;
  upload: (f: File) => void;
  reset: () => void;
  tab: number;
  tabs: (i: number) => void;
  compare: () => void;
}) {
  const [mode, change] = useState(0);
  const [group, title, desc, formula, note] = catalog[id],
    rest = group === 4,
    comp = group === 5,
    raw = r.a.width * r.a.height * 3;
  const slider = (
    k: string,
    label: string,
    min: number,
    max: number,
    step = 1,
  ) => (
    <Range
      key={k}
      {...{ label, min, max, step }}
      v={p[k]}
      set={(v) => set(k, v)}
    />
  );
  const select = (k: string, label: string, items: string[]) => (
    <label>
      {label}
      <select value={p[k]} onChange={(e) => set(k, +e.target.value)}>
        {items.map((s, i) => (
          <option key={s} value={i}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
  const charts = (
    <section>
      <h3>
        <ChartColumn />
        Histogram
      </h3>
      <select
        aria-label="Jenis histogram"
        value={mode}
        onChange={(e) => change(+e.target.value)}
      >
        {["Grayscale", "RGB", "Normalisasi (PDF)"].map((s, i) => (
          <option key={s} value={i}>
            {s}
          </option>
        ))}
      </select>
      {[r.a, r.result].map((a, i) => (
        <div key={i} className="mt-4">
          {i ? "Citra hasil" : "Citra asli"}
          <Graph a={a} mode={mode} />
        </div>
      ))}
    </section>
  );
  const table = r.rows.length === 3 && (
    <section>
      <h3>Perbandingan {comp ? "kompresi" : "restorasi"}</h3>
      <table>
        <thead>
          <tr>
            <th>Metrik</th>
            {r.rows.map((x) => (
              <th key={x.name}>
                {x.name}
                {comp && x.name === "DCT" ? "*" : ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[
            ...(comp ? ["Asli (KB)", "Akhir (KB)", "Rasio", "Hemat %"] : []),
            "MSE",
            "PSNR (dB)",
            "Waktu (ms)",
          ].map((s) => (
            <tr key={s}>
              <td>{s}</td>
              {r.rows.map((x) => (
                <td key={x.name}>
                  {fmt(
                    (
                      {
                        "Asli (KB)": raw / 1024,
                        "Akhir (KB)": x.bytes / 1024,
                        Rasio: raw / x.bytes,
                        "Hemat %": 100 * (1 - x.bytes / raw),
                        MSE: x.mse,
                        "PSNR (dB)": x.psnr,
                        "Waktu (ms)": x.ms,
                      } as Record<string, number>
                    )[s],
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {comp ? (
        <p>
          * Estimasi DCT zigzag + RLE. Basis RGB mentah tanpa alfa, 1 KB = 1024
          byte. RLE dan Huffman lolos verifikasi identik.
        </p>
      ) : (
        <p>
          Terbaik berdasarkan MSE terendah dan PSNR tertinggi adalah{" "}
          {r.rows
            .filter((x) => x.mse === Math.min(...r.rows.map((y) => y.mse)))
            .map((x) => x.name)
            .join(", ")}
          .
        </p>
      )}
    </section>
  );
  return (
    <aside>
      <div className="tabs">
        {["Parameter", "Analisis & Metrik", "Teori & Rumus"].map((s, i) => (
          <button
            className={tab === i ? "active" : ""}
            key={s}
            onClick={() => tabs(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="scroll" key={id + tab}>
        {tab === 0 ? (
          <>
            <section>
              <h3>
                <SlidersHorizontal />
                {title}
                <button
                  className="ml-auto"
                  title="Atur ulang parameter"
                  onClick={reset}
                >
                  <RotateCcw />
                </button>
              </h3>
              <p>{desc}</p>
              {["gray", "negative", "stretch", "hist"].includes(id) && (
                <div className="hint">
                  <Check />
                  Tanpa parameter tambahan
                </div>
              )}
              {(id === "hsv" || id === "ycc") &&
                select("channel", "Tampilan", [
                  "Komposit",
                  ...(id === "hsv"
                    ? ["Kanal H", "Kanal S", "Kanal V"]
                    : ["Kanal Y", "Kanal Cb", "Kanal Cr"]),
                ])}
              {id === "math" && (
                <>
                  {select("op", "Operator", [
                    "Penjumlahan (+)",
                    "Pengurangan (−)",
                    "Perkalian (×)",
                    "Pembagian (÷)",
                  ])}
                  {select("source", "Operand", ["Konstanta skalar", "Citra B"])}
                  {!p.source && slider("value", "Konstanta", -255, 255, 0.01)}
                </>
              )}
              {id === "logic" && (
                <>
                  {select("op", "Operator", ["AND", "OR", "NOT", "XOR"])}
                  {select("bits", "Mode", ["Bit per bit (8 bit)", "Biner"])}
                </>
              )}
              {(id === "match" ||
                (id === "logic" && p.op !== 2) ||
                (id === "math" && p.source === 1)) && (
                <label className="upload">
                  <Upload />
                  {id === "match" ? "Citra referensi" : "Citra B"} · {b}
                  <input
                    hidden
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) upload(e.target.files[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
              {(id === "global" ||
                id === "binary" ||
                (id === "logic" && !!p.bits)) &&
                slider("T", "Ambang T", 0, 255)}
              {id === "global" && (
                <button className="box" onClick={() => set("T", otsu(r.a))}>
                  Hitung ambang Otsu otomatis
                </button>
              )}
              {id === "bright" && slider("light", "Kecerahan", -150, 150)}
              {id === "contrast" &&
                slider("factor", "Faktor kontras", 0.1, 3, 0.01)}
              {id === "adaptive" && (
                <>
                  {slider("block", "Ukuran blok", 3, 31, 2)}
                  {slider("C", "Konstanta C", -100, 100)}
                </>
              )}
              {id === "move" && (
                <>
                  {slider("tx", "Geser X", -r.a.width, r.a.width)}
                  {slider("ty", "Geser Y", -r.a.height, r.a.height)}
                </>
              )}
              {id === "rotate" && slider("angle", "Sudut (°)", -180, 180, 0.1)}
              {id === "scale" && (
                <>
                  {slider("sx", "Skala X", 0.25, 2.5, 0.01)}
                  {slider("sy", "Skala Y", 0.25, 2.5, 0.01)}
                </>
              )}
              {(id === "rotate" || id === "scale") &&
                select("interp", "Interpolasi", [
                  "Bilinear",
                  "Tetangga terdekat",
                ])}
              {id === "flip" &&
                select("axis", "Sumbu", ["Horizontal", "Vertikal", "Keduanya"])}
              {rest && (
                <>
                  {select("damage", "Model degradasi", [
                    "Derau garam dan merica",
                    "Derau Gaussian",
                    "Kabur gerak",
                  ])}
                  {!p.damage ? (
                    slider("density", "Densitas (%)", 1, 30)
                  ) : p.damage === 1 ? (
                    slider("sigma", "Simpangan baku σ", 5, 80)
                  ) : (
                    <>
                      {slider("L", "Panjang PSF", 3, 31)}
                      {slider("theta", "Sudut θ (°)", 0, 180)}
                      <Kernel p={p} motion />
                    </>
                  )}
                  {select("size", "Kernel rerata dan median", [
                    "3 × 3",
                    "5 × 5",
                  ])}
                  <Kernel p={p} median={id === "median"} />
                  {slider("K", "Rasio Wiener K", 0.0001, 1, 0.0001)}
                  <button className="primary w-full mt-5" onClick={compare}>
                    Bandingkan semua metode restorasi
                  </button>
                </>
              )}
              {comp && slider("quality", "Kualitas DCT", 1, 100)}
            </section>
            {table}
            {!comp && !rest && id !== "hist" && (
              <section>
                <h3>
                  <BookOpen />
                  Rumus
                </h3>
                <pre>{formula}</pre>
                <button className="link" onClick={() => tabs(2)}>
                  Pelajari teori dan rumus →
                </button>
              </section>
            )}
            {charts}
          </>
        ) : tab === 1 ? (
          <>
            <section>
              <h3>
                <ChartColumn />
                Analisis citra
              </h3>
              {Object.entries({
                "Dimensi asli": dim(r.a),
                "Dimensi hasil": dim(r.result),
                "Waktu total": fmt(r.ms) + " ms",
                MSE: fmt(r.mse),
                PSNR: fmt(r.psnr) + " dB",
              }).map(([k, v]) => (
                <div className="line mt-3" key={k}>
                  {k}
                  <code>{v}</code>
                </div>
              ))}
              {isNaN(r.mse) && (
                <p>Dimensi berbeda sehingga galat tidak dihitung.</p>
              )}
            </section>
            {table}
            {charts}
          </>
        ) : (
          <section>
            <h3>
              <BookOpen />
              {title}
            </h3>
            <p>{desc}</p>
            <pre>{formula}</pre>
            <h3 className="mt-6">
              <Info />
              Langkah dan pengaruh parameter
            </h3>
            <p>{note}</p>
            {rest && (
              <p>
                Derau impuls mengganti piksel dengan hitam atau putih. Gaussian
                menambahkan σ√(−2 ln u) cos(2πv). Kabur gerak mengonvolusikan
                garis sepanjang L pada sudut θ.
              </p>
            )}
          </section>
        )}
      </div>
    </aside>
  );
}
