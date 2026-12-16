// Ảnh của phòng kỷ niệm (cảnh 7), xuất riêng để khỏi chạy lại cả process-art.mjs: node tools/room-art.mjs
import sharp from 'sharp';

const jobs = [
  ['s7-scene-16x9-2k', 's7-scene-16x9', 2720, 84],
  ['s7-scene-16x9-2k', 's7-scene-16x9-m', 1920, 74],
  ['memory-tree-close-16x9', 'memory-tree-16x9', 1500, 62],
  ['memory-tree-close-9x16', 'memory-tree-9x16', 810, 62],
];
for (const [src, out, width, quality] of jobs) {
  const info = await sharp(`work/flow/${src}.png`).resize({ width }).webp({ quality, effort: 6 }).toFile(`public/assets/${out}.webp`);
  console.log(`${out}  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
}
