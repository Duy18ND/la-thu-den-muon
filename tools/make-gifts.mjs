// Tạo link và mã QR cho từng người nhận.
//   1. Chép tools/gifts.example.json thành work/gifts.json rồi sửa (work/ không lên Git).
//   (có ảnh tĩnh thì chạy node tools/process-photos.mjs trước)
//   2. Bản Netlify (link ngắn ?f=):     node tools/make-gifts.mjs https://dia-chi-netlify/
//      Bản GitHub Pages (link dài #g=): node tools/make-gifts.mjs https://duy18nd.github.io/la-thu-den-muon/ --long
//   3. Mã ngẫu nhiên của mỗi người được ghi ngược vào work/gifts.json ("id", "album", "key"), chạy lại không đổi mã.
// Ra: public/g/<mã>.json (chỉ ở bản ngắn, không lên Git), work/qr/<tên>.png, work/links.csv.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import QRCode from 'qrcode';
import { ensureAlbum, newId, readPeople, savePeople, slug } from './people.mjs';

const args = process.argv.slice(2);
const longMode = args.includes('--long') || args.includes('--hash');
const base = args.find((a) => !a.startsWith('-'));
if (!base || !/^https?:\/\//.test(base)) {
  console.error('Cách dùng: node tools/make-gifts.mjs https://dia-chi-trang-da-dang/ [--long]');
  process.exit(1);
}

const encodeGift = (gift) => Buffer.from(JSON.stringify(gift), 'utf8').toString('base64url');

const people = readPeople();
const bong = existsSync('work/bong.json') ? JSON.parse(readFileSync('work/bong.json', 'utf8')) : null;
const withBong = Boolean(!longMode && bong?.album && bong?.key && bong?.files?.length);
if (withBong && !existsSync(`public/photos/${bong.album}.bin`)) {
  throw new Error('Hồ sơ Bông: thiếu file ảnh đã mã hóa, chạy lại node tools/process-photos.mjs');
}
if (!longMode) mkdirSync('public/g', { recursive: true });
mkdirSync('work/qr', { recursive: true });
const root = base.endsWith('/') ? base : `${base}/`;
const rows = ['ten,link'];

for (const person of people) {
  person.id ||= newId(8);
  ensureAlbum(person);
  const t = String(person.name).trim().slice(0, 30);
  const l = String(person.wish).trim().slice(0, 300);
  if (String(person.name).trim().length > 30) console.warn(`${t}: tên dài quá 30 ký tự, phần sau bị cắt`);
  if (String(person.wish).trim().length > 300) console.warn(`${t}: lời chúc dài quá 300 ký tự, bị cắt sau "...${l.slice(-30)}"`);

  const hasStatic = Boolean(person.files?.length);
  if (!longMode && hasStatic && !existsSync(`public/photos/${person.album}.bin`)) {
    throw new Error(`${t}: thiếu file ảnh đã mã hóa, chạy lại node tools/process-photos.mjs`);
  }

  const payload = withBong ? { t, l, a: person.album, b: bong.album, bk: bong.key } : { t, l, a: person.album };
  let link;
  if (longMode) {
    // GitHub Pages không có public/g/*.json: đóng gói lời chúc và mã album ngay sau dấu #.
    link = `${root}#g=${encodeGift({ t, l, a: person.album })}&k=${person.key}`;
  } else {
    writeFileSync(`public/g/${person.id}.json`, JSON.stringify(payload));
    // Khóa mở ảnh nằm sau dấu #: trình duyệt không gửi phần này lên máy chủ.
    link = `${root}?f=${person.id}#k=${person.key}`;
  }

  // M = sửa lỗi vừa, chịu được in hơi mờ; margin 4 ô theo chuẩn để điện thoại dễ bắt.
  await QRCode.toFile(`work/qr/${slug(t)}-${person.id}.png`, link, { errorCorrectionLevel: 'M', margin: 4, width: 600 });
  rows.push(`"${t.replace(/"/g, '""')}",${link}`);
  console.log(`${t.padEnd(20)} ${link}  (${link.length} ký tự${hasStatic ? ', có ảnh tĩnh' : ', album cloud'})`);
}

savePeople(people);
writeFileSync('work/links.csv', rows.join('\n'));
if (!longMode) {
  const ids = new Set(people.map((p) => `${p.id}.json`));
  const stray = readdirSync('public/g').filter((f) => !ids.has(f));
  if (stray.length) console.warn(`\nLời chúc không thuộc về ai trong danh sách, nên xóa tay trong public/g: ${stray.join(', ')}`);
  console.log(`\nXong ${people.length} người (link ngắn ?f=). Chạy npm run build rồi đăng, nhớ để public/g/ và public/photos/ đi cùng.`);
} else {
  console.log(`\nXong ${people.length} người (link dài #g= cho GitHub Pages). Nhớ chạy node tools/cloud-albums.mjs để đăng ký album lên Supabase.`);
}
