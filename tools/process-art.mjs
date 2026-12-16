// Đọc ảnh gốc trong work/flow, tách nền hồng, xuất WebP cùng độ phân giải vào public/assets.
// Chạy lại: node tools/process-art.mjs
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { clamp, findSource, key } from './key.mjs';

const OUT = 'public/assets';
for (const d of [OUT, `${OUT}/cat`, `${OUT}/props`, `${OUT}/keepsakes`]) mkdirSync(d, { recursive: true });
const WEBP = { quality: 92, alphaQuality: 100, effort: 5 };

/**
 * Quầng đèn pha với nền hồng thành màu hồng, chuyển lại thành vàng ấm (quả đỏ có lục < 80 nên không bị đụng).
 * Phần quầng nằm ngoài vật (loang ra từ vùng trong suốt) được làm mờ để khỏi thành mảng cam đặc.
 */
function warmGlow(k) {
  const { data: d, width, height } = k;
  const total = width * height;
  const glow = new Uint8Array(total);
  const seen = new Uint8Array(total);
  const stack = [];
  for (let p = 0; p < total; p++) {
    const [r, g, b, a] = [d[p * 4], d[p * 4 + 1], d[p * 4 + 2], d[p * 4 + 3]];
    if (r > 175 && g >= 80 && g < 175 && b > g - 18 && b < g + 55) glow[p] = 1;
    else if (a < 235 && r > 175 && g > 50 && g < 200 && b < g) glow[p] = 2; // viền quầng cam, bán trong suốt
    if (a < 40) { seen[p] = 1; stack.push(p); }
  }
  while (stack.length) {
    const p = stack.pop(), x = p % width;
    for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
      if (q >= 0 && q < total && !seen[q] && glow[q]) { seen[q] = 1; stack.push(q); }
    }
  }
  for (let p = 0; p < total; p++) {
    if (!glow[p]) continue;
    const i = p * 4, g = d[i + 1];
    if (glow[p] === 1) {
      d[i + 1] = clamp(g + 45);
      d[i + 2] = Math.round(g * 0.75);
    } else {
      d[i + 1] = clamp(g + 50);
    }
    if (seen[p]) d[i + 3] = Math.round(d[i + 3] * 0.3);
  }
  return k;
}

const image = (k) => sharp(k.data, { raw: { width: k.width, height: k.height, channels: 4 } });

/** Tách từng vật rời nhau (dò trên bản thu nhỏ 1/4, cắt ở độ phân giải gốc). */
function components(k) {
  const S = 4, w = Math.floor(k.width / S), h = Math.floor(k.height / S);
  const solid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (k.data[(y * S * k.width + x * S) * 4 + 3] > 150) {
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h) solid[ny * w + nx] = 1;
      }
    }
  }
  const label = new Int32Array(w * h);
  const found = [];
  for (let start = 0; start < w * h; start++) {
    if (!solid[start] || label[start]) continue;
    const id = found.length + 1;
    const c = { id, area: 0, x0: w, y0: h, x1: 0, y1: 0 };
    const stack = [start];
    label[start] = id;
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p / w) | 0;
      c.area++; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y);
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q >= 0 && q < w * h && solid[q] && !label[q]) { label[q] = id; stack.push(q); }
      }
    }
    found.push(c);
  }
  found.sort((a, b) => b.area - a.area);
  const cut = async (c, file) => {
    const left = c.x0 * S, top = c.y0 * S;
    const width = Math.min(k.width - left, (c.x1 - c.x0 + 1) * S);
    const height = Math.min(k.height - top, (c.y1 - c.y0 + 1) * S);
    const out = Buffer.alloc(width * height * 4);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const lx = Math.min(w - 1, ((left + x) / S) | 0), ly = Math.min(h - 1, ((top + y) / S) | 0);
      if (label[ly * w + lx] !== c.id) continue;
      const s = ((top + y) * k.width + left + x) * 4;
      k.data.copy(out, (y * width + x) * 4, s, s + 4);
    }
    await sharp(out, { raw: { width, height, channels: 4 } }).webp(WEBP).toFile(file);
    return `${width}x${height}`;
  };
  return { found, cut };
}

/** Sắp theo hàng rồi theo cột. */
const reading = (list, rows) => {
  const byY = [...list].sort((a, b) => a.y0 + a.y1 - (b.y0 + b.y1));
  const per = Math.ceil(byY.length / rows);
  return Array.from({ length: rows }, (_, r) => byY.slice(r * per, (r + 1) * per).sort((a, b) => a.x0 - b.x0)).flat();
};

for (let n = 1; n <= 7; n++) {
  const scene = `s${n}-scene-16x9`;
  const sceneFile = findSource(`${scene}-2k`) ?? findSource(scene);
  if (sceneFile) await sharp(sceneFile).webp(WEBP).toFile(`${OUT}/${scene}.webp`);
  for (const layer of ['mid', 'near']) {
    const name = `s${n}-${layer}`;
    if (name === 's7-near') continue; // phòng kỷ niệm (việc 10) chỉ dùng một lớp nền
    if (findSource(name)) await image(/^s[457]-mid$/.test(name) ? warmGlow(await key(name)) : await key(name)).webp(WEBP).toFile(`${OUT}/${name}.webp`);
  }
  if (sceneFile) console.log('cảnh', n, 'xong');
}

async function sprites(source, count, rows, files, useWarmGlow = false) {
  if (!findSource(source)) return;
  const keyed = useWarmGlow ? warmGlow(await key(source)) : await key(source);
  const { found, cut } = components(keyed);
  const chosen = reading(found.slice(0, count), rows);
  for (let i = 0; i < chosen.length; i++) console.log(files[i], await cut(chosen[i], `${OUT}/${files[i]}.webp`));
}
async function gridSprites(source, cols, rows, files) {
  if (!findSource(source)) return;
  const k = await key(source);
  const cw = Math.floor(k.width / cols);
  const ch = Math.floor(k.height / rows);
  for (let i = 0; i < files.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const xStart = col * cw;
    const yStart = row * ch;
    const xEnd = col === cols - 1 ? k.width : xStart + cw;
    const yEnd = row === rows - 1 ? k.height : yStart + ch;
    let x0 = xEnd, y0 = yEnd, x1 = xStart, y1 = yStart;
    for (let y = yStart; y < yEnd; y++) for (let x = xStart; x < xEnd; x++) {
      if (k.data[(y * k.width + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    const pad = 4;
    x0 = Math.max(xStart, x0 - pad); y0 = Math.max(yStart, y0 - pad);
    x1 = Math.min(xEnd - 1, x1 + pad); y1 = Math.min(yEnd - 1, y1 + pad);
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const out = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) k.data.copy(out, y * w * 4, ((y0 + y) * k.width + x0) * 4, ((y0 + y) * k.width + x0 + w) * 4);
    await sharp(out, { raw: { width: w, height: h, channels: 4 } }).webp(WEBP).toFile(`${OUT}/${files[i]}.webp`);
    console.log(files[i], `${w}x${h}`);
  }
}
// Mèo Bông cơ bản: 3 dáng bước (hàng trên) + chạy phóng, ngồi, rình/đánh hơi (hàng dưới).
await sprites('cat-sheet', 6, 2, ['cat/walk1', 'cat/walk2', 'cat/walk3', 'cat/run', 'cat/sit', 'cat/crouch']);
// Mèo Bông mở rộng từ Google Flow: ngước nhìn, vồ trên không, đặt thư, gừ gừ (2 khung), cuộn tròn ngủ.
await sprites('cat-extra-sheet', 6, 2, ['cat/lookup', 'cat/pounce', 'cat/drop', 'cat/purr1', 'cat/purr2', 'cat/curl']);
// Lá thư bay động 4 khung hình.
await sprites('letter-anim', 4, 2, ['props/letter1', 'props/letter2', 'props/letter3', 'props/letter4']);
// 5 kỷ vật Giáng Sinh + vòng nguyệt quế gắn lên lá thư cuối.
await sprites('keepsakes-sheet', 6, 2, ['keepsakes/bell', 'keepsakes/ribbon', 'keepsakes/holly', 'keepsakes/star', 'keepsakes/lantern', 'keepsakes/wreath']);
// Chim cổ đỏ (3 khung) + lửa lò sưởi ấm (3 khung).
await sprites('winter-life-sheet', 6, 2, ['props/robin1', 'props/robin2', 'props/robin3', 'props/flame1', 'props/flame2', 'props/flame3']);
// Vật thể động tương tác (cắt theo ô 3x2 để giữ nguyên nắp hộp quà bay lên và nét rung chuông).
await gridSprites('interactive-props-sheet', 3, 2, ['props/gift-closed', 'props/gift-open', 'props/snowman1', 'props/snowman2', 'props/bells1', 'props/bells2']);
await sprites('branch', 1, 1, ['props/branch']);
// Chỉ lấy đèn tắt (nửa trái), cắt khung quanh thân đèn. Đèn sáng tô lại từ đúng ảnh đó
// nên hai trạng thái khớp từng điểm ảnh, không chồng hình và không dính quầng nền hồng.
// Quầng sáng do src/fx.ts vẽ.
if (findSource('lanterns')) {
  const k = await key('lanterns');
  const S = k.width;
  const left = Math.round(S * 0.13), top = Math.round(S * 0.118);
  const width = Math.round(S * 0.38), height = Math.round(S * 0.7);
  const off = Buffer.alloc(width * height * 4);
  const cols = Math.round(S * 0.478) - left; // quá mép này là quầng của đèn bên phải
  for (let y = 0; y < height; y++) k.data.copy(off, y * width * 4, ((top + y) * S + left) * 4, ((top + y) * S + left + cols) * 4);
  const cx = S * 0.32 - left, cy = S * 0.482 - top, rx = S * 0.156, ry = S * 0.142;
  // Bên phải thân đèn không có vật gì, phần còn lại ở đó chỉ là quầng của đèn bên cạnh.
  for (let y = 0; y < height; y++) for (let x = Math.ceil(cx); x < width; x++) {
    if (Math.abs(y - cy) < ry * 1.2 && Math.hypot((x - cx) / rx, (y - cy) / ry) > 1.035) off[(y * width + x) * 4 + 3] = 0;
  }
  const on = Buffer.from(off);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const dist = Math.hypot((x - cx) / rx, (y - cy) / ry);
    if (dist >= 1.06 || !on[i + 3]) continue;
    const [r, g, b] = [on[i], on[i + 1], on[i + 2]];
    if (x < cx && y < cy - ry * 0.25 && g >= r - 8 && 0.3 * r + 0.6 * g + 0.1 * b < 150) continue; // lá thông giữ nguyên
    const edge = Math.min(1, (1.06 - dist) / 0.09);
    const core = Math.min(1, Math.max(0, 1 - dist) ** 1.2 * 1.25);
    const warm = [Math.min(255, r * 1.08), Math.max(r, g) * 0.79, Math.max(r, b) * 0.44];
    const light = [255, 246, 196];
    for (let c = 0; c < 3; c++) {
      const lit = warm[c] + (light[c] - warm[c]) * core;
      on[i + c] = clamp(Math.round(on[i + c] + (lit - on[i + c]) * edge));
    }
  }
  const raw = { raw: { width, height, channels: 4 } };
  await sharp(off, raw).webp(WEBP).toFile(`${OUT}/props/lantern-off.webp`);
  await sharp(on, raw).webp(WEBP).toFile(`${OUT}/props/lantern-on.webp`);
  console.log('đèn lồng', `${width}x${height}`);
}
await sprites('leaves', 8, 3, Array.from({ length: 8 }, (_, i) => `props/leaf${i + 1}`));
