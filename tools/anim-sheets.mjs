// Xuất bảng hoạt ảnh (ô cố định, nền trong suốt hoặc nền đen cộng sáng) vào public/assets/anim/<id>.webp.
// Chạy: node tools/anim-sheets.mjs            (tất cả)
//       node tools/anim-sheets.mjs snowman    (một bảng)
// Thêm bảng mới: thêm một dòng vào SHEETS, rồi khai báo cùng id trong src/anim.ts
// với aspect, foot và body lấy từ số script in ra.
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { clamp, findSource, key } from './key.mjs';

const OUT = 'public/assets/anim';
const SHEETS = {
  // id: { source: tên trong work/flow, cols, rows, frames: số khung thật, cell: bề cao ô khi xuất, black?: true, warm?: true }
  // Mèo Bông
  'cat-idle': { source: 'anim-cat-idle', cols: 4, rows: 2, frames: 7, cell: 320 },
  'cat-walk': { source: 'anim-cat-walk', cols: 4, rows: 2, frames: 7, cell: 256 },
  'cat-react': { source: 'anim-cat-react', cols: 4, rows: 2, frames: 7, cell: 320 },
  'cat-pounce': { source: 'anim-cat-pounce', cols: 4, rows: 2, frames: 7, cell: 256 },
  'cat-sleep': { source: 'anim-cat-sleep', cols: 4, rows: 2, frames: 7, cell: 256 },
  // Đạo cụ ngoài trời (Cảnh 1–6)
  letter: { source: 'anim-letter', cols: 4, rows: 2, frames: 7, cell: 256 },
  'letter-open': { source: 'anim-letter-open', cols: 4, rows: 2, frames: 7, cell: 256, warm: true },
  snowman: { source: 'anim-snowman', cols: 4, rows: 2, frames: 7, cell: 384 },
  robin: { source: 'anim-robin', cols: 4, rows: 2, frames: 7, cell: 192 },
  bells: { source: 'anim-bells', cols: 4, rows: 2, frames: 7, cell: 256 },
  gift: { source: 'anim-gift', cols: 4, rows: 2, frames: 7, cell: 256, warm: true },
  mailbox: { source: 'anim-mailbox', cols: 4, rows: 2, frames: 7, cell: 288 },
  owl: { source: 'anim-owl', cols: 4, rows: 2, frames: 7, cell: 256 },
  // Phòng kỷ niệm (Cảnh 7)
  snowglobe: { source: 'anim-snowglobe', cols: 4, rows: 2, frames: 7, cell: 256 },
  'memory-trunk': { source: 'anim-memory-trunk', cols: 4, rows: 2, frames: 7, cell: 320 },
  // green: đục thủng ô ảnh màu xanh lá, ảnh thật được vẽ phía sau (bảng toạ độ in ra dán vào src/room.ts)
  'polaroid-line': { source: 'anim-polaroid-line', cols: 4, rows: 2, frames: 7, cell: 320, green: true },
  cocoa: { source: 'anim-cocoa', cols: 4, rows: 2, frames: 7, cell: 192 },
  gramophone: { source: 'anim-gramophone', cols: 4, rows: 2, frames: 7, cell: 256 },
  stocking: { source: 'anim-stocking', cols: 4, rows: 2, frames: 7, cell: 256 },
  'tree-lights': { source: 'anim-tree-lights', cols: 4, rows: 2, frames: 7, cell: 384, warm: true },
  bauble: { source: 'anim-bauble', cols: 4, rows: 2, frames: 7, cell: 288, warm: true },
  // Nền đen (dùng cộng sáng trong code, bỏ bước tách nền hồng)
  'star-topper': { source: 'anim-star-topper', cols: 4, rows: 2, frames: 7, cell: 256, black: true },
  'fx-sparkle': { source: 'fx-sparkle', cols: 4, rows: 2, frames: 7, cell: 160, black: true },
  'fx-snowpuff': { source: 'fx-snowpuff', cols: 4, rows: 2, frames: 7, cell: 192, black: true },
  'fx-steam': { source: 'fx-steam', cols: 4, rows: 2, frames: 7, cell: 192, black: true },
  'fx-confetti': { source: 'fx-confetti', cols: 4, rows: 2, frames: 7, cell: 256, black: true },
};

/** Khử quầng hồng do ánh sáng vàng pha nền hồng (giống warmGlow trong process-art.mjs). */
function warmGlow(k) {
  const { data: d, width, height } = k;
  const total = width * height;
  const glow = new Uint8Array(total);
  const seen = new Uint8Array(total);
  const stack = [];
  for (let p = 0; p < total; p++) {
    const [r, g, b, a] = [d[p * 4], d[p * 4 + 1], d[p * 4 + 2], d[p * 4 + 3]];
    if (r > 175 && g >= 80 && g < 185 && b > g - 20 && b < g + 65) glow[p] = 1;
    else if (a < 235 && r > 175 && g > 50 && g < 205 && b < g + 15) glow[p] = 2;
    if (a < 40) { seen[p] = 1; stack.push(p); }
  }
  while (stack.length) {
    const p = stack.pop();
    const x = p % width;
    for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
      if (q >= 0 && q < total && !seen[q] && glow[q]) { seen[q] = 1; stack.push(q); }
    }
  }
  for (let p = 0; p < total; p++) {
    if (!glow[p]) continue;
    const i = p * 4;
    const g = d[i + 1];
    if (glow[p] === 1) {
      d[i + 1] = clamp(g + 48);
      d[i + 2] = Math.round(g * 0.72);
    } else {
      d[i + 1] = clamp(g + 50);
    }
    if (seen[p]) d[i + 3] = Math.round(d[i + 3] * 0.32);
  }
  return k;
}

/** Đục thủng các ô xanh lá và trả về tâm, cỡ, góc nghiêng của từng ô theo tỉ lệ ô lưới. */
function punchGreen(k, cw, ch, s) {
  const { data: d, width, height } = k;
  const hole = new Uint8Array(width * height);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    const green = d[i + 1] - Math.max(d[i], d[i + 2]);
    if (green <= 24 || d[i + 3] < 30) continue;
    if (green > 90) hole[p] = 1;
    d[i + 3] = Math.round(d[i + 3] * Math.max(0, 1 - green / 110));
    d[i + 1] = Math.max(d[i], d[i + 2]);
  }
  const seen = new Uint8Array(width * height);
  const quads = Array.from({ length: s.frames }, () => []);
  for (let start = 0; start < hole.length; start++) {
    if (!hole[start] || seen[start]) continue;
    const pts = [];
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
      const p = stack.pop();
      pts.push(p);
      for (const q of [p - 1, p + 1, p - width, p + width]) if (hole[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
    }
    if (pts.length < 400) continue;
    const frame = Math.floor(Math.floor(start / width) / ch) * s.cols + Math.floor((start % width) / cw);
    // Hình chữ nhật bao nhỏ nhất: thử từng góc nghiêng.
    let best = null;
    for (let deg = -40; deg <= 40; deg += 0.5) {
      const c = Math.cos((deg * Math.PI) / 180), n = Math.sin((deg * Math.PI) / 180);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let j = 0; j < pts.length; j += 3) {
        const x = pts[j] % width, y = (pts[j] / width) | 0;
        const a = x * c + y * n, b = -x * n + y * c;
        if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b;
      }
      const area = (x1 - x0) * (y1 - y0);
      if (!best || area < best.area) best = { area, deg, w: x1 - x0, h: y1 - y0, x: ((x0 + x1) / 2) * c - ((y0 + y1) / 2) * n, y: ((x0 + x1) / 2) * n + ((y0 + y1) / 2) * c };
    }
    const f3 = (v) => Number(v.toFixed(3));
    quads[frame]?.push([f3((best.x % cw) / cw), f3((best.y % ch) / ch), f3(best.w / ch), f3(best.h / ch), best.deg]);
  }
  for (const q of quads) q.sort((a, b) => a[0] - b[0]);
  return quads;
}

async function loadRaw(name) {
  const file = findSource(name);
  if (!file) throw new Error(`${name}: không tìm thấy file trong work/flow`);
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
let totalBytes = 0;

for (const [id, s] of Object.entries(SHEETS)) {
  if (only.length && !only.includes(id)) continue;
  if (!findSource(s.source)) {
    console.log(`${id}  BỎ QUA (chưa có ${s.source})`);
    continue;
  }
  const k = s.black ? await loadRaw(s.source) : s.warm ? warmGlow(await key(s.source)) : await key(s.source);
  const cw = k.width / s.cols;
  const ch = k.height / s.rows;
  const quads = s.green ? punchGreen(k, cw, ch, s) : null;
  // Xoá các ô thừa (dấu chìm của Flow nằm ở ô cuối) và đo hình trong khung 0.
  let top = ch;
  let foot = 0;
  for (let y = 0; y < k.height; y++) {
    for (let x = 0; x < k.width; x++) {
      const p = (y * k.width + x) * 4;
      const cell = Math.floor(y / ch) * s.cols + Math.floor(x / cw);
      if (cell >= s.frames) {
        if (s.black) { k.data[p] = 0; k.data[p + 1] = 0; k.data[p + 2] = 0; k.data[p + 3] = 255; }
        else k.data[p + 3] = 0;
      } else if (cell === 0) {
        const visible = s.black ? Math.max(k.data[p], k.data[p + 1], k.data[p + 2]) > 36 : k.data[p + 3] > 128;
        if (visible) { top = Math.min(top, y); foot = Math.max(foot, y); }
      }
    }
  }
  if (foot < top) { top = 0; foot = ch; }
  const height = s.cell * s.rows;
  const width = Math.round((height * k.width) / k.height / s.cols) * s.cols;
  const webpOpts = s.black ? { quality: 78, effort: 6 } : { quality: 78, alphaQuality: 88, effort: 6 };
  const info = await sharp(k.data, { raw: { width: k.width, height: k.height, channels: 4 } })
    .resize({ width, height, fit: 'fill' }).webp(webpOpts).toFile(`${OUT}/${id}.webp`);
  totalBytes += info.size;
  if (quads) console.log(`  ô ảnh [tâm x, tâm y, rộng, cao (theo bề cao ô), độ nghiêng]:\n${quads.map((q) => `  ${JSON.stringify(q)},`).join('\n')}`);
  const tag = s.black ? ' [black]' : '';
  console.log(`${id}  ${width}x${height}  ${Math.round(info.size / 1024)} KB  aspect ${(width / s.cols / s.cell).toFixed(3)}  foot ${(foot / ch).toFixed(3)}  body ${((foot - top) / ch).toFixed(3)}${tag}`);
}
console.log(`Tổng anim/: ${(totalBytes / 1048576).toFixed(2)} MB`);
