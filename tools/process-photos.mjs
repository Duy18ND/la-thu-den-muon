// Mã hóa ảnh bạn bè: node tools/process-photos.mjs
//   Vào: work/photos/<thư mục của từng người>/*.jpg|png|webp... (work/ không lên Git)
//        work/photos/<...>/ghi-chu.txt (không bắt buộc), mỗi dòng: tên-ảnh.jpg = lời ghi dưới ảnh
//   Ra:  public/photos/<tên ngẫu nhiên>.bin (đã mã hóa), khóa của từng người ghi vào work/gifts.json
// Sau đó chạy tools/make-gifts.mjs để khóa được đưa vào link (phần sau dấu #, trình duyệt không gửi lên máy chủ).
//
// Thư mục của một người: tên không dấu viết thường, ví dụ "Minh Anh" -> work/photos/minh-anh/.
// Hai người trùng tên thì thêm "folder": "minh-a" vào work/gifts.json.
// Chạy lại: khóa giữ nguyên (QR đã in vẫn dùng được), file cũ của người đó được thay bằng file mới.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createCipheriv, randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { ensureAlbum, newId, readPeople, savePeople, slug } from './people.mjs';

const IN = 'work/photos';
const BONG_IN = 'work/bong';
const BONG_META = 'work/bong.json';
const OUT = 'public/photos';
const MAX_PHOTOS = 12;
const MAX_BONG = 5;
const LONG_SIDE = 1200;

const people = readPeople();
mkdirSync(OUT, { recursive: true });

/** AES-GCM 128 bit. File = 12 byte iv + dữ liệu + 16 byte thẻ xác thực. Tên file nằm trong phần xác thực nên không tráo file được. */
function seal(key, name, plain) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-128-gcm', key, iv);
  cipher.setAAD(Buffer.from(name));
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  writeFileSync(`${OUT}/${name}.bin`, Buffer.concat([iv, body, cipher.getAuthTag()]));
  return 28 + plain.length;
}

const folders = existsSync(IN) ? readdirSync(IN, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
const taken = new Map();
let dirty = false;
for (const person of people) {
  if (ensureAlbum(person)) dirty = true;
  const want = person.folder ?? slug(person.name);
  const folder = folders.find((f) => f === want) ?? folders.find((f) => slug(f) === want);
  if (!folder) {
    console.log(`${person.name}: không có thư mục ${IN}/${want}, ${person.files?.length ? 'giữ ảnh đã mã hóa lần trước' : 'đã cấp mã album trống (thêm ảnh trực tiếp trên web)'}`);
    continue;
  }
  if (taken.has(folder)) throw new Error(`"${person.name}" và "${taken.get(folder)}" cùng dùng thư mục ${folder}. Thêm "folder" khác nhau vào work/gifts.json để không lẫn ảnh.`);
  taken.set(folder, person.name);

  const all = readdirSync(`${IN}/${folder}`).filter((f) => !f.startsWith('.')).sort();
  const usable = all.filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f));
  const files = usable.slice(0, MAX_PHOTOS);
  if (usable.length > MAX_PHOTOS) console.warn(`  ${person.name}: chỉ lấy ${MAX_PHOTOS} ảnh đầu, bỏ ${usable.slice(MAX_PHOTOS).join(', ')}`);
  const heic = all.filter((f) => /\.hei[cf]$/i.test(f));
  if (heic.length) console.warn(`  ${person.name}: bỏ qua ${heic.join(', ')}. Ảnh HEIC của iPhone phải đổi sang JPG trước.`);
  if (!files.length) { console.log(`${person.name}: thư mục ${folder} chưa có ảnh dùng được, giữ mã album trống`); continue; }

  const notes = new Map();
  if (all.includes('ghi-chu.txt')) {
    for (const line of readFileSync(`${IN}/${folder}/ghi-chu.txt`, 'utf8').split(/\r?\n/)) {
      const cut = line.indexOf('=');
      if (cut > 0) notes.set(line.slice(0, cut).trim().toLowerCase(), line.slice(cut + 1).trim());
    }
  }

  const key = Buffer.from(person.key, 'base64url');
  const old = person.files ?? [];
  const made = [];
  const photos = [];
  let bytes = 0;
  for (const file of files) {
    // rotate() xoay ảnh theo EXIF rồi bỏ EXIF; sharp không chép metadata (kể cả GPS) sang file mới.
    const { data, info } = await sharp(`${IN}/${folder}/${file}`).rotate()
      .resize({ width: LONG_SIDE, height: LONG_SIDE, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78, effort: 5 })
      .toBuffer({ resolveWithObject: true });
    const meta = await sharp(data).metadata();
    if (meta.exif || meta.xmp || meta.iptc) throw new Error(`${file}: ảnh xuất ra vẫn còn metadata`);
    const name = newId(16);
    bytes += seal(key, name, data);
    made.push(name);
    photos.push({ f: name, w: info.width, h: info.height, c: (notes.get(file.toLowerCase()) ?? '').slice(0, 80) });
  }
  // Giữ nguyên mã album để không làm lệch bảng gift_albums trên Supabase hay QR đã in.
  const album = person.album;
  seal(key, album, Buffer.from(JSON.stringify({ photos })));
  made.push(album);
  person.files = made;
  savePeople(people); // ghi trước khi xóa file cũ: dừng giữa chừng cũng không mất khóa
  dirty = false;
  for (const name of old) if (name !== album && /^[a-z0-9]{16}$/.test(name)) rmSync(`${OUT}/${name}.bin`, { force: true });
  console.log(`${person.name}: ${photos.length} ảnh, ${Math.round(bytes / 1024)} KB`);
}
if (dirty) savePeople(people);

// Ảnh thật của mèo Bông (3–5 tấm trong work/bong/, không lên Git): mã hóa chung một lần, gắn vào public/g/<id>.json khi chạy make-gifts.mjs.
let bong = existsSync(BONG_META) ? JSON.parse(readFileSync(BONG_META, 'utf8')) : null;
if (existsSync(BONG_IN)) {
  const all = readdirSync(BONG_IN).filter((f) => !f.startsWith('.')).sort();
  const usable = all.filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f));
  const files = usable.slice(0, MAX_BONG);
  if (usable.length > MAX_BONG) console.warn(`  Hồ sơ Bông: chỉ lấy ${MAX_BONG} ảnh đầu, bỏ ${usable.slice(MAX_BONG).join(', ')}`);
  const heic = all.filter((f) => /\.hei[cf]$/i.test(f));
  if (heic.length) console.warn(`  Hồ sơ Bông: bỏ qua ${heic.join(', ')}. Ảnh HEIC của iPhone phải đổi sang JPG trước.`);
  if (files.length) {
    const notes = new Map();
    if (all.includes('ghi-chu.txt')) {
      for (const line of readFileSync(`${BONG_IN}/ghi-chu.txt`, 'utf8').split(/\r?\n/)) {
        const cut = line.indexOf('=');
        if (cut > 0) notes.set(line.slice(0, cut).trim().toLowerCase(), line.slice(cut + 1).trim());
      }
    }
    bong ??= {};
    ensureAlbum(bong);
    const key = Buffer.from(bong.key, 'base64url');
    const old = bong.files ?? [];
    const made = [];
    const photos = [];
    let bytes = 0;
    for (const file of files) {
      const { data, info } = await sharp(`${BONG_IN}/${file}`).rotate()
        .resize({ width: LONG_SIDE, height: LONG_SIDE, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80, effort: 5 })
        .toBuffer({ resolveWithObject: true });
      const meta = await sharp(data).metadata();
      if (meta.exif || meta.xmp || meta.iptc) throw new Error(`work/bong/${file}: ảnh xuất ra vẫn còn metadata`);
      const name = newId(16);
      bytes += seal(key, name, data);
      made.push(name);
      photos.push({ f: name, w: info.width, h: info.height, c: (notes.get(file.toLowerCase()) ?? '').slice(0, 80) });
    }
    seal(key, bong.album, Buffer.from(JSON.stringify({ photos })));
    made.push(bong.album);
    bong.files = made;
    writeFileSync(BONG_META, JSON.stringify(bong, null, 2));
    for (const name of old) if (name !== bong.album && /^[a-z0-9]{16}$/.test(name)) rmSync(`${OUT}/${name}.bin`, { force: true });
    console.log(`Hồ sơ Bông: ${photos.length} ảnh, ${Math.round(bytes / 1024)} KB`);
  }
}

// Không để sót file của người đã bị xóa khỏi danh sách.
const known = new Set([...people.flatMap((p) => p.files ?? []), ...(bong?.files ?? [])]);
const stray = readdirSync(OUT).filter((f) => !known.has(f.replace(/\.bin$/, '')));
if (stray.length) console.warn(`\nFile không thuộc về ai trong ${OUT}, nên xóa tay: ${stray.join(', ')}`);
console.log('\nXong. Chạy tiếp: node tools/make-gifts.mjs https://dia-chi-trang-da-dang/');
