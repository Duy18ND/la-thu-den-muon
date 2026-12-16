// Tìm ảnh gốc và tách nền hồng. Dùng chung cho process-art.mjs và anim-sheets.mjs.
import { existsSync } from 'node:fs';
import sharp from 'sharp';

const SRC = 'work/flow';
export const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

export function findSource(name) {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const file = `${SRC}/${name}.${ext}`;
    if (existsSync(file)) return file;
  }
  return null;
}

/** Độ "hồng" = min(đỏ, lam) - lục. Nền hồng cao, còn tuyết, gỗ, lá, quả đỏ gần 0 hoặc âm. */
export async function key(name) {
  const file = findSource(name);
  if (!file) throw new Error(`${name}: không tìm thấy file trong ${SRC}`);
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const samples = [[], [], []];
  for (let y = 2; y < height * 0.12; y += 9) {
    for (let x = 2; x < width; x += 9) {
      const i = (y * width + x) * 4;
      if (Math.min(data[i], data[i + 2]) - data[i + 1] > 45) for (let c = 0; c < 3; c++) samples[c].push(data[i + c]);
    }
  }
  if (samples[0].length < 200) throw new Error(`${name}: không tìm thấy nền hồng`);
  const bg = samples.map((s) => s.sort((a, b) => a - b)[s.length >> 1]);
  const full = Math.min(bg[0], bg[2]) - bg[1];
  for (let i = 0; i < data.length; i += 4) {
    const pink = Math.min(data[i], data[i + 2]) - data[i + 1];
    let a = 1 - Math.max(0, pink) / full;
    a = Math.min(1, Math.max(0, (a - 0.14) / 0.72));
    if (a > 0 && a < 1) for (let c = 0; c < 3; c++) data[i + c] = clamp((data[i + c] - (1 - a) * bg[c]) / a);
    // khử ám hồng còn sót ở viền
    const rest = Math.min(data[i], data[i + 2]) - data[i + 1];
    if (rest > 12 && a < 0.98) { data[i] -= rest * 0.6; data[i + 2] -= rest * 0.6; }
    data[i + 3] = Math.round(a * 255);
  }
  return { data, width, height };
}
