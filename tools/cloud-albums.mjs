// Sinh câu lệnh SQL đăng ký danh sách album từ work/gifts.json vào bảng public.gift_albums trên Supabase.
// Dùng: node tools/cloud-albums.mjs
// Lưu ý: SQL in ra chỉ có mã album (16 ký tự) và hash hai vòng của khóa, không chứa tên người nhận hay khóa gốc.
import { createHash } from 'node:crypto';
import { ensureAlbum, readPeople, savePeople } from './people.mjs';

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

const people = readPeople();
let dirty = false;
const values = [];

for (const person of people) {
  if (ensureAlbum(person)) dirty = true;
  if (!/^[a-z0-9]{16}$/.test(person.album)) {
    throw new Error(`Mã album không hợp lệ ở "${person.name}": ${person.album}`);
  }
  if (!/^[A-Za-z0-9_-]{22}$/.test(person.key)) {
    throw new Error(`Khóa không hợp lệ ở "${person.name}"`);
  }
  const token = sha256(`gift-write:${person.key}`);
  const writeHash = sha256(token);
  values.push(`  ('${person.album}', '${writeHash}')`);
}

if (dirty) savePeople(people);

if (!values.length) {
  console.error('Danh sách work/gifts.json đang trống.');
  process.exit(1);
}

console.log('-- Chạy trong SQL Editor của Supabase để đăng ký album cho từng người nhận.');
console.log('insert into public.gift_albums (album, write_hash) values');
console.log(values.join(',\n'));
console.log('on conflict (album) do nothing;');
