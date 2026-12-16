// Tạo link ngắn và mã QR cho từng người nhận.
//   1. Chép tools/gifts.example.json thành work/gifts.json rồi sửa (work/ không lên Git).
//   (có ảnh thì chạy node tools/process-photos.mjs trước)
//   2. node tools/make-gifts.mjs https://dia-chi-trang-da-dang/
//   3. Mã ngẫu nhiên của mỗi người được ghi ngược vào work/gifts.json ("id"), chạy lại không đổi mã.
// Ra: public/g/<mã>.json (lời chúc, không lên Git), work/qr/<tên>.png, work/links.csv.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import QRCode from 'qrcode';
import { newId, readPeople, savePeople, slug } from './people.mjs';

const base = process.argv[2];
if (!base || !/^https?:\/\//.test(base)) {
  console.error('Cách dùng: node tools/make-gifts.mjs https://dia-chi-trang-da-dang/');
  process.exit(1);
}
const people = readPeople();
mkdirSync('public/g', { recursive: true });
mkdirSync('work/qr', { recursive: true });
const root = base.endsWith('/') ? base : `${base}/`;
const rows = ['ten,link'];
for (const person of people) {
  person.id ||= newId(8);
  const t = String(person.name).trim().slice(0, 30);
  const l = String(person.wish).trim().slice(0, 300);
  if (String(person.name).trim().length > 30) console.warn(`${t}: tên dài quá 30 ký tự, phần sau bị cắt`);
  if (String(person.wish).trim().length > 300) console.warn(`${t}: lời chúc dài quá 300 ký tự, bị cắt sau "...${l.slice(-30)}"`);
  const withPhotos = Boolean(person.album && person.key);
  if (withPhotos && !existsSync(`public/photos/${person.album}.bin`)) throw new Error(`${t}: thiếu file ảnh đã mã hóa, chạy lại node tools/process-photos.mjs`);
  writeFileSync(`public/g/${person.id}.json`, JSON.stringify(withPhotos ? { t, l, a: person.album } : { t, l }));
  // Khóa mở ảnh nằm sau dấu #: trình duyệt không gửi phần này lên máy chủ.
  const link = `${root}?f=${person.id}${withPhotos ? `#k=${person.key}` : ''}`;
  // M = sửa lỗi vừa, chịu được in hơi mờ; margin 4 ô theo chuẩn để điện thoại dễ bắt.
  await QRCode.toFile(`work/qr/${slug(t)}-${person.id}.png`, link, { errorCorrectionLevel: 'M', margin: 4, width: 600 });
  rows.push(`"${t.replace(/"/g, '""')}",${link}`);
  console.log(`${t.padEnd(20)} ${link}  (${link.length} ký tự${withPhotos ? ', có ảnh' : ''})`);
}
savePeople(people);
writeFileSync('work/links.csv', rows.join('\n'));
const ids = new Set(people.map((p) => `${p.id}.json`));
const stray = readdirSync('public/g').filter((f) => !ids.has(f));
if (stray.length) console.warn(`\nLời chúc không thuộc về ai trong danh sách, nên xóa tay trong public/g: ${stray.join(', ')}`);
console.log(`\nXong ${people.length} người. Chạy npm run build rồi đăng, nhớ để public/g/ và public/photos/ đi cùng.`);
