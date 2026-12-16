// Danh sách người nhận (work/gifts.json), dùng chung cho process-photos.mjs và make-gifts.mjs.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';

export const SRC = 'work/gifts.json';
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // bỏ ký tự dễ nhầm: i l o 0 1
export const newId = (length) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
export const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'nguoi';

export function readPeople() {
  if (!existsSync(SRC)) {
    console.error(`Chưa có ${SRC}. Chép tools/gifts.example.json sang đó rồi sửa tên và lời chúc.`);
    process.exit(1);
  }
  const people = JSON.parse(readFileSync(SRC, 'utf8'));
  for (const person of people) {
    if (!person.name || !person.wish) throw new Error(`Thiếu name hoặc wish: ${JSON.stringify(person.name ?? '')}`);
  }
  return people;
}
export const savePeople = (people) => writeFileSync(SRC, JSON.stringify(people, null, 2));
