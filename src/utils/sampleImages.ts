export const samples = [
  "Senja pegunungan",
  "Pola tekstur",
  "Tipografi & garis",
];
export function sample(n: number) {
  const c = document.createElement("canvas"),
    w = (c.width = 800),
    h = (c.height = 720),
    g = c.getContext("2d")!;
  let seed = 47;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (n === 0) {
    const sky = g.createLinearGradient(0, 0, 0, 490);
    ["#3986b2", "#85c4cc", "#ffe0a0", "#ff9160", "#ed5842"].forEach((s, i) =>
      sky.addColorStop(i / 4, s),
    );
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff2bd";
    g.beginPath();
    g.arc(505, 240, 106, 0, 7);
    g.fill();
    for (let i = 0; i < 22; i++) {
      g.fillStyle = "#fff1d94d";
      g.beginPath();
      g.ellipse(
        rand() * w,
        80 + rand() * 195,
        20 + rand() * 130,
        1 + rand() * 4,
        -0.03,
        0,
        7,
      );
      g.fill();
    }
    const layers = [
      [290, 325, 265, 322, 358, 311, 367, 306, 238, 301, 270],
      [340, 285, 350, 372, 430, 381, 352, 399, 347, 335, 273],
      [246, 329, 361, 413, 454, 493, 455, 428, 398, 374, 325],
      [513, 476, 435, 480, 536, 513, 455, 409, 365, 313, 279],
      [382, 416, 497, 522, 558, 597, 574, 539, 508, 495, 462],
      [505, 543, 575, 613, 657, 631, 609, 563, 531, 479, 440],
    ];
    layers.forEach((pts, j) => {
      g.fillStyle = [
        "#d47760",
        "#ac5350",
        "#71435b",
        "#344559",
        "#153d49",
        "#082631",
      ][j];
      let noise = 0;
      for (let x = 0; x < w; x++) {
        let i = Math.floor(x / 80),
          y =
            pts[i] +
            ((pts[i + 1] - pts[i]) * (x % 80)) / 80 +
            (noise = noise * 0.93 + rand() * 5 - 2.5) +
            6 * Math.sin(x * 0.047 + j);
        g.fillRect(x, y, 1, h);
        if (j >= 3 && rand() < 0.26) {
          let z = (j - 2) ** 2 * (2 + rand() * 8);
          for (let k = 0; k < 6; k++) {
            let top = y - z + k * z * 0.13;
            g.beginPath();
            g.moveTo(x, top);
            g.lineTo(x - z * (0.04 + k * 0.017), top + z * 0.33);
            g.lineTo(x + z * (0.04 + k * 0.017), top + z * 0.33);
            g.fill();
          }
        }
      }
    });
    g.strokeStyle = "#273743";
    g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      let x = 150 + rand() * 190,
        y = 100 + rand() * 85;
      g.beginPath();
      g.moveTo(x - 12, y - 4);
      g.quadraticCurveTo(x - 4, y - 4, x, y + 3);
      g.quadraticCurveTo(x + 5, y - 5, x + 12, y - 6);
      g.stroke();
    }
    const a = g.getImageData(0, 0, w, h);
    for (let i = 0; i < a.data.length; i += 4) {
      let v = (rand() - 0.5) * 12;
      for (let k = 0; k < 3; k++) a.data[i + k] += v;
    }
    return a;
  }
  if (n === 1) {
    for (let y = 0; y < h; y += 40)
      for (let x = 0; x < w; x += 40) {
        let s = 2 ** (1 + Math.floor(x / 160));
        for (let i = 0; i < 40; i += s)
          for (let j = 0; j < 40; j += s) {
            g.fillStyle =
              ((i + j) / s + (x + y) / 40) % 2 ? "#143a51" : "#f4b452";
            g.fillRect(x + i, y + j, Math.min(s, 40 - i), Math.min(s, 40 - j));
          }
      }
  } else {
    g.fillStyle = "white";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "black";
    g.font = "bold 210px Arial";
    g.fillText("PCD", 158, 300);
    for (let i = 0; i < 35; i++)
      g.fillRect(90 + i * 18, 380, 1 + i * 0.42, 220);
  }
  return g.getImageData(0, 0, w, h);
}
export async function read(file: File) {
  const img = await createImageBitmap(file);
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  img.close();
  return g.getImageData(0, 0, c.width, c.height);
}
