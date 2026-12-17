// Dừng lại (mã lỗi 1) nếu dữ liệu riêng tư bị Git theo dõi, từng nằm trong lịch sử Git, hoặc có ảnh chưa mã hóa trong public/photos.
// Chạy tự động mỗi lần npm run build; chạy tay: npm run check
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const PRIVATE = ['work', 'public/photos', 'public/g', 'dist']; // dist chứa bản sao của g/ và photos/
const problems = [];
const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });

if (git('rev-parse', '--is-inside-work-tree').stdout?.trim() === 'true') {
  const tracked = git('ls-files', '--', ...PRIVATE).stdout.split('\n').filter(Boolean);
  if (tracked.length) problems.push(`Git đang theo dõi ${tracked.length} file riêng tư, ví dụ: ${tracked.slice(0, 3).join(', ')}\n  Gỡ ra (không xóa file trên máy): git rm -r --cached ${PRIVATE.join(' ')}`);
  const past = git('log', '--all', '--format=%h', '--', ...PRIVATE).stdout.split('\n').filter(Boolean);
  if (past.length) problems.push(`Lịch sử Git từng chứa file riêng tư (commit ${past.slice(0, 3).join(', ')}). Đừng đẩy kho này lên mạng trước khi làm sạch lịch sử.`);
  for (const dir of PRIVATE) {
    if (git('check-ignore', '-q', `${dir}/thu.bin`).status !== 0) problems.push(`.gitignore chưa có ${dir}/`);
  }
} else {
  const lines = existsSync('.gitignore') ? readFileSync('.gitignore', 'utf8').split(/\r?\n/).map((l) => l.trim()) : [];
  for (const dir of PRIVATE) if (!lines.includes(`${dir}/`)) problems.push(`.gitignore chưa có ${dir}/`);
}

if (existsSync('public/photos')) {
  for (const file of readdirSync('public/photos')) {
    const head = readFileSync(`public/photos/${file}`).subarray(0, 12);
    const image = head.toString('latin1').startsWith('RIFF') || (head[0] === 0xff && head[1] === 0xd8) || head.toString('latin1', 1, 4) === 'PNG' || head.toString('latin1', 4, 8) === 'ftyp';
    if (!/^[a-z0-9]{16}\.bin$/.test(file) || image) problems.push(`public/photos/${file} không phải file đã mã hóa`);
  }
}

if (problems.length) {
  console.error(`DỪNG: dữ liệu riêng tư có thể bị lộ.\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
// Chạy process-photos mà quên chạy lại make-gifts thì lời chúc có ảnh tĩnh trỏ tới file không còn: người nhận sẽ không thấy ảnh.
const staticAlbums = new Set();
if (existsSync('work/gifts.json')) {
  for (const person of JSON.parse(readFileSync('work/gifts.json', 'utf8'))) {
    if (person.album && person.files?.length) staticAlbums.add(person.album);
  }
}
const broken = existsSync('public/g') ? readdirSync('public/g').filter((f) => {
  const { a, b } = JSON.parse(readFileSync(`public/g/${f}`, 'utf8'));
  return (a && staticAlbums.has(a) && !existsSync(`public/photos/${a}.bin`))
    || (b && !existsSync(`public/photos/${b}.bin`));
}) : [];
if (broken.length) {
  console.error(`DỪNG: ${broken.join(', ')} trỏ tới ảnh không còn. Chạy lại: node tools/make-gifts.mjs <địa chỉ trang>`);
  process.exit(1);
}

console.log('Kiểm tra riêng tư: đạt');
