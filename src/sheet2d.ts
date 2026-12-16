/**
 * Vẽ một khung của bảng hoạt ảnh (anim.ts) lên canvas 2D của lớp hiệu ứng.
 * Ảnh chỉ bắt đầu tải khi startSheets() được gọi (sau khi cảnh 1 xong) và chỉ tải bảng nào thật sự được vẽ.
 */
import { SHEETS, type Sheet, type SheetId } from './anim';

type Source = HTMLImageElement | HTMLCanvasElement;
const sources = new Map<SheetId, Source | null>();
const waiting: SheetId[] = [];
let started = false;

/** Ảnh nền đen: độ sáng thành độ trong suốt, màu giữ nguyên, nên vẽ lên tuyết trắng vẫn thấy. */
function lumaToAlpha(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = Math.max(d[i], d[i + 1], d[i + 2]);
    if (a === 0) { d[i + 3] = 0; continue; }
    const k = 255 / a;
    d[i] = Math.min(255, d[i] * k);
    d[i + 1] = Math.min(255, d[i + 1] * k);
    d[i + 2] = Math.min(255, d[i + 2] * k);
    d[i + 3] = a;
  }
  g.putImageData(data, 0, 0);
  return c;
}

function load(id: SheetId) {
  const img = new Image();
  img.onload = () => sources.set(id, (SHEETS[id] as Sheet).black ? lumaToAlpha(img) : img);
  img.src = SHEETS[id].src;
}

export function startSheets() {
  started = true;
  for (const id of waiting.splice(0)) load(id);
}

/** Bảng đã tải xong thì trả về, chưa thì bắt đầu tải và trả null. */
function source(id: SheetId): Source | null {
  if (!sources.has(id)) {
    sources.set(id, null);
    if (started) load(id);
    else waiting.push(id);
  }
  return sources.get(id) ?? null;
}

export interface CellBox {
  /** Bề rộng và cao của ô khi vẽ, px. */
  w: number;
  h: number;
  /** Điểm chân tính từ đỉnh ô, px. */
  foot: number;
}

/** Vẽ khung `frame`, đặt điểm chân tại (x, footY), ô cao `cellH` px. flip = -1 để lật ngang. Trả về null khi ảnh chưa tải xong. */
export function drawCell(
  g: CanvasRenderingContext2D, id: SheetId, frame: number, x: number, footY: number, cellH: number,
  flip = 1, alpha = 1,
): CellBox | null {
  const img = source(id);
  if (!img) return null;
  const s: Sheet = SHEETS[id];
  const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  const cw = iw / s.cols;
  const ch = ih / s.rows;
  const col = frame % s.cols;
  const row = Math.floor(frame / s.cols);
  const w = (cellH * cw) / ch;
  const foot = cellH * (s.feet?.[frame] ?? s.foot);
  g.save();
  g.translate(x, footY);
  if (flip < 0) g.scale(-1, 1);
  if (alpha < 1) g.globalAlpha *= alpha;
  // Lấy lọt vào trong ô 1px để không dính viền của ô bên cạnh.
  g.drawImage(img, col * cw + 1, row * ch + 1, cw - 2, ch - 2, -w / 2 + w / cw, -foot + cellH / ch, w - (2 * w) / cw, cellH - (2 * cellH) / ch);
  g.restore();
  return { w, h: cellH, foot };
}
