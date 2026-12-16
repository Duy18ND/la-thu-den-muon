// Làm bản nhẹ cho điện thoại từ ảnh đã xuất trong public/assets (đã tách nền, không tách lại).
// Chạy sau tools/process-art.mjs: node tools/make-phone-art.mjs
// Ra file có đuôi -m: cảnh nền rộng 1920, lớp giữa và gần rộng 1600, không phóng to ảnh nhỏ hơn.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const DIR = 'public/assets';
const jobs = [];
for (let n = 1; n <= 7; n++) {
  jobs.push([`s${n}-scene-16x9`, 1920, { quality: 74, effort: 6 }]);
  jobs.push([`s${n}-mid`, 1600, { quality: 74, alphaQuality: 86, effort: 6 }]);
  jobs.push([`s${n}-near`, 1600, { quality: 74, alphaQuality: 86, effort: 6 }]);
}
let total = 0;
// Cảnh dọc 9:16: đọc ảnh gốc trong work/flow. Điện thoại dùng bản -m 1080x1920, máy tính bảng dựng đứng dùng bản đủ 1530x2720.
for (let n = 1; n <= 7; n++) {
  const src = `work/flow/s${n}-scene-9x16.png`;
  if (!existsSync(src)) continue;
  for (const [tail, width, height, quality] of [['-m', 1080, 1920, 74], ['', 1530, 2720, 80]]) {
    const info = await sharp(src).resize({ width, height, fit: 'cover' }).webp({ quality, effort: 6 }).toFile(`${DIR}/s${n}-scene-9x16${tail}.webp`);
    total += info.size;
    console.log(`s${n}-scene-9x16${tail}  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
  }
}
for (const [name, width, opts] of jobs) {
  const src = `${DIR}/${name}.webp`;
  if (!existsSync(src)) continue;
  const info = await sharp(src).resize({ width, withoutEnlargement: true }).webp(opts).toFile(`${DIR}/${name}-m.webp`);
  total += info.size;
  console.log(`${name}-m  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
}
// Cắt đôi lớp mid và near thành hai nửa trái/phải (46% mỗi mép) cho điện thoại chỉ tải phần cần.
for (let n = 1; n <= 7; n++) {
  for (const layer of ['mid', 'near']) {
    const src = `${DIR}/s${n}-${layer}-m.webp`;
    if (!existsSync(src)) continue;
    const meta = await sharp(src).metadata();
    const halfW = Math.round(meta.width * 0.46);
    const halves = [
      ['L', 0],
      ['R', meta.width - halfW],
    ];
    for (const [side, left] of halves) {
      const info = await sharp(src)
        .extract({ left, top: 0, width: halfW, height: meta.height })
        .webp({ quality: 74, alphaQuality: 86, effort: 6 })
        .toFile(`${DIR}/s${n}-${layer}-${side}.webp`);
      total += info.size;
      console.log(`s${n}-${layer}-${side}  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
    }
  }
}
console.log(`Tổng ${(total / 1048576).toFixed(1)} MB`);

// Hai sprite quá lớn so với cỡ vẽ thật trên màn hình: thu lại tại chỗ (chạy lại nhiều lần vẫn an toàn).
const caps = [
  ['props/branch', { width: 1100 }],
  ['props/lantern-off', { height: 1000 }],
  ['props/lantern-on', { height: 1000 }],
];
for (const [name, size] of caps) {
  const file = `${DIR}/${name}.webp`;
  if (!existsSync(file)) continue;
  const { data, info } = await sharp(readFileSync(file)).resize({ ...size, withoutEnlargement: true }).webp({ quality: 92, alphaQuality: 100, effort: 5 }).toBuffer({ resolveWithObject: true });
  writeFileSync(file, data);
  console.log(`${name}  ${info.width}x${info.height}  ${Math.round(data.length / 1024)} KB`);
}
