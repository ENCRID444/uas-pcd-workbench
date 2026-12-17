import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type MouseEvent,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  Moon,
  ScanLine,
  Upload,
  Download,
  Undo2,
  Images,
  Replace,
  ChevronDown,
  Palette,
  ChartColumn,
  Blend,
  Scaling,
  WandSparkles,
  Archive,
  Columns2,
  Square,
  SquareSplitHorizontal,
  ZoomIn,
  ZoomOut,
  Scan,
  MousePointer2,
  Clock3,
  ArrowRight,
  GripVertical,
} from "lucide-react";
import { student } from "./config/student";
import { catalog, initial, groups } from "./catalog";
import { gray, type Pic } from "./algorithms/colorConversion";
import { sample, samples, read } from "./utils/sampleImages";
import { Inspector, dim, type Result } from "./Inspector";
import "./style.css";
const icons = [Palette, Blend, ChartColumn, Scaling, WandSparkles, Archive];
function draw(c: HTMLCanvasElement, a: Pic) {
  c.width = a.width;
  c.height = a.height;
  c.getContext("2d")!.putImageData(a, 0, 0);
}
function Canvas({ a }: { a: Pic }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => draw(ref.current!, a), [a]);
  return <canvas ref={ref} />;
}
function rgb(a: Pic, x: number, y: number) {
  if (x >= a.width || y >= a.height) return "—";
  const j = 4 * (a.width * y + x),
    [r, g, b] = a.data.subarray(j, j + 3);
  return r + "," + g + "," + b + " · Y " + Math.round(gray(r, g, b));
}
const first = sample(0);
function App() {
  const [light, theme] = useState(false),
    [id, choose] = useState("gray"),
    [open, expand] = useState([0]),
    [a, input] = useState(first),
    [original, save] = useState(first),
    [originalName, rename] = useState(samples[0]),
    [name, label] = useState(samples[0]),
    [b, second] = useState(() => sample(1)),
    [bn, bname] = useState(samples[1]),
    [p, params] = useState(initial),
    [tab, tabs] = useState(0),
    [all, compare] = useState(false),
    [busy, loading] = useState(true),
    [error, warn] = useState(""),
    [mode, view] = useState(0),
    [zoom, magnify] = useState(0),
    [split, slide] = useState(50),
    [stage, show] = useState(0),
    [r, output] = useState<Result>({
      a,
      result: a,
      rows: [],
      ms: 0,
      psnr: Infinity,
      mse: 0,
      small: false,
    });
  const file = useRef<HTMLInputElement>(null),
    zone = useRef<HTMLDivElement>(null),
    status = useRef<HTMLSpanElement>(null);
  const [bounds, size] = useState([640, 600]);
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([e]) =>
      size([e.contentRect.width, e.contentRect.height]),
    );
    obs.observe(zone.current!);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    loading(true);
    warn("");
    let worker: Worker | undefined;
    const timer = setTimeout(() => {
      worker = new Worker(new URL("./process.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = (e) => {
        loading(false);
        if (e.data.error) warn(e.data.error);
        else output(e.data);
        worker?.terminate();
      };
      worker.onerror = () => {
        warn("Pemrosesan gagal. Coba citra lebih kecil.");
        loading(false);
      };
      worker.postMessage({ a, b, id, p, all });
    }, 85);
    return () => {
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [a, b, id, p, all]);
  function reset() {
    params(initial);
    compare(false);
    show(0);
    magnify(0);
    slide(50);
    warn("");
  }
  function load(img: Pic, n: string) {
    input(img);
    save(img);
    rename(n);
    label(n);
    reset();
  }
  async function upload(f: File, B = false) {
    try {
      const img = await read(f);
      if (B) {
        second(img);
        bname(f.name);
      } else load(img, f.name);
    } catch {
      warn("Citra tidak dapat dibaca.");
    }
  }
  function download() {
    const c = document.createElement("canvas");
    draw(c, r.result);
    c.toBlob((blob) => {
      if (blob) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "PCD-" + id + ".png";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      }
    });
  }
  const [group, title] = catalog[id],
    bad = r.bad,
    src = bad && stage === 1 ? bad : r.a,
    dest = bad && stage === 2 ? bad : r.result;
  const gap = 16,
    area = mode === 0 ? (bounds[0] - gap - 40) / 2 : bounds[0] - 40;
  const factor =
    zoom ||
    Math.max(
      0.01,
      Math.min(
        area / Math.max(dest.width, mode === 2 ? 0 : src.width),
        (bounds[1] - 72) / Math.max(dest.height, mode === 2 ? 0 : src.height),
      ),
    );
  function inspect(e: MouseEvent<HTMLDivElement>, img: Pic) {
    const rect = e.currentTarget.getBoundingClientRect(),
      x = Math.floor(((e.clientX - rect.left) * img.width) / rect.width),
      y = Math.floor(((e.clientY - rect.top) * img.height) / rect.height);
    if (x >= 0 && y >= 0 && status.current)
      status.current.textContent =
        "(" +
        x +
        ", " +
        y +
        ")   Asli RGB " +
        rgb(r.a, x, y) +
        "   Hasil RGB " +
        rgb(r.result, x, y);
  }
  function pane(img: Pic, text: string, right: boolean) {
    return (
      <div className="pane" style={{ width: img.width * factor }}>
        <div className="caption">
          <i className={right ? "blue" : ""} />
          {text}
          <code>{dim(img)}</code>
        </div>
        <div
          className="picture"
          style={{ height: img.height * factor }}
          onMouseMove={(e) => inspect(e, img)}
          onMouseLeave={() => {
            if (status.current)
              status.current.textContent =
                "Arahkan kursor ke citra untuk melihat nilai piksel";
          }}
        >
          <Canvas a={img} />
          {mode === 1 && (
            <>
              <div
                className="absolute inset-0"
                style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}
              >
                <Canvas a={src} />
              </div>
              <div className="divider" style={{ left: split + "%" }}>
                <GripVertical />
              </div>
              <input
                className="split"
                aria-label="Pembatas perbandingan"
                type="range"
                value={split}
                onChange={(e) => slide(+e.target.value)}
              />
            </>
          )}
        </div>
      </div>
    );
  }
  const left = stage === 1 && bad ? "Terdegradasi" : "Citra asli",
    right = stage === 2 && bad ? "Terdegradasi" : "Citra hasil";
  return (
    <div className={"app " + (light ? "light" : "")}>
      <header>
        <div className="brand">
          <ScanLine />
          PCD Workbench
        </div>
        <div className="student">
          {student.name} <code>{student.npm}</code>
        </div>
        <input
          hidden
          type="file"
          accept="image/*"
          ref={file}
          onChange={(e) => {
            if (e.target.files?.[0]) upload(e.target.files[0]);
            e.target.value = "";
          }}
        />
        <button className="box" onClick={() => file.current?.click()}>
          <Upload />
          Unggah Citra
        </button>
        <div className="samples">
          <Images />
          <select
            aria-label="Citra sampel"
            value=""
            onChange={(e) =>
              load(sample(+e.target.value), samples[+e.target.value])
            }
          >
            <option value="" disabled>
              Citra Sampel
            </option>
            {samples.map((s, i) => (
              <option value={i} key={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <span className="bar" />
        <button
          disabled={busy || !!error}
          onClick={() => {
            input(r.result);
            magnify(0);
            label("Hasil " + title);
          }}
        >
          <Replace />
          Gunakan Hasil sebagai Input
        </button>
        <button
          onClick={() => {
            input(original);
            label(originalName);
            reset();
          }}
        >
          <Undo2 />
          Reset
        </button>
        <button
          className="primary"
          disabled={busy || !!error}
          onClick={download}
        >
          <Download />
          Unduh PNG
        </button>
        <button title="Ganti tema" onClick={() => theme(!light)}>
          {light ? <Moon /> : <Sun />}
        </button>
      </header>
      <nav>
        <div className="eyebrow">Modul pengolahan</div>
        {groups.map((s, i) => {
          const Icon = icons[i],
            active = open.includes(i);
          return (
            <div key={s} className="group">
              <button
                aria-expanded={active}
                onClick={() =>
                  expand(active ? open.filter((x) => x !== i) : [...open, i])
                }
              >
                <Icon />
                {s}
                <ChevronDown
                  className={"ml-auto " + (active ? "" : "-rotate-90")}
                />
              </button>
              {active &&
                Object.entries(catalog)
                  .filter(([, v]) => v[0] === i)
                  .map(([k, v]) => (
                    <button
                      key={k}
                      className={"child " + (k === id ? "selected" : "")}
                      onClick={() => {
                        if (k !== id) {
                          choose(k);
                          if (group !== i || i < 4) reset();
                          tabs(0);
                        }
                      }}
                    >
                      {v[1]}
                      {id === k && <i className="blue ml-auto" />}
                    </button>
                  ))}
            </div>
          );
        })}
      </nav>
      <main>
        <div className="tools">
          <div className="modes">
            {[Columns2, SquareSplitHorizontal, Square].map((Icon, i) => (
              <button
                key={i}
                onClick={() => view(i)}
                title={["Berdampingan", "Slider perbandingan", "Tunggal"][i]}
                className={mode === i ? "chosen" : ""}
              >
                <Icon />
                <span>{["Berdampingan", "Geser", "Tunggal"][i]}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center ml-auto">
            <button
              title="Perkecil"
              onClick={() => magnify(zoom === 2 ? 1 : 0.5)}
            >
              <ZoomOut />
            </button>
            <select
              aria-label="Perbesaran"
              value={zoom}
              onChange={(e) => magnify(+e.target.value)}
            >
              {[0, 0.5, 1, 2].map((v) => (
                <option key={v} value={v}>
                  {v ? v * 100 + "%" : "Pas"}
                </option>
              ))}
            </select>
            <button
              title="Perbesar"
              onClick={() => magnify(zoom === 0.5 ? 1 : 2)}
            >
              <ZoomIn />
            </button>
            <button title="Paskan citra" onClick={() => magnify(0)}>
              <Scan />
            </button>
          </div>
        </div>
        <div className="crumb">
          <Images />
          {name}
          <ArrowRight />
          {title}
          {busy && <span>Memproses…</span>}
        </div>
        {bad && (
          <div className="flex justify-center my-2">
            <select
              aria-label="Tahap restorasi"
              value={stage}
              onChange={(e) => show(+e.target.value)}
            >
              <option value="0">Asli → Restorasi</option>
              <option value="2">Asli → Terdegradasi</option>
              <option value="1">Terdegradasi → Restorasi</option>
            </select>
          </div>
        )}
        <div className="zone" ref={zone}>
          <div className="frames">
            {mode === 0 && pane(src, left, false)}
            {pane(dest, mode === 1 ? left + " / " + right : right, true)}
          </div>
        </div>
        {(error || r.small) && (
          <div className="notice">
            {error ||
              "Resolusi kerja diperkecil otomatis menjadi " +
                dim(r.a) +
                " piksel"}
          </div>
        )}
        <footer>
          <MousePointer2 />
          <span ref={status}>
            Arahkan kursor ke citra untuk melihat nilai piksel
          </span>
          <Clock3 className="ml-auto" />
          {r.ms.toFixed(1)} ms
        </footer>
      </main>
      <Inspector
        id={id}
        p={p}
        set={(k, v) => params({ ...p, [k]: v })}
        r={r}
        b={bn}
        upload={(f) => upload(f, true)}
        reset={reset}
        tab={tab}
        tabs={tabs}
        compare={() => {
          compare(true);
          tabs(1);
        }}
      />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
