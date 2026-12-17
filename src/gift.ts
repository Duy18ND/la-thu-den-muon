/**
 * Lời chúc đến từ một trong hai kiểu link:
 *   ?f=ab12cd34  link ngắn, tên và lời chúc đọc từ g/<mã>.json (mã ngẫu nhiên, mã QR thưa nên dễ quét)
 *   #g=...       link dài, lời chúc nằm ngay trong link (dự phòng)
 * Đây là gói dữ liệu, không phải bảo mật: ai có link thì đọc được lời chúc.
 * Ảnh bạn bè thì được mã hóa (photos.ts): khóa nằm ở #k= trong link, không có trong file nào trên máy chủ.
 */

export interface Gift {
  t: string;
  l: string;
  /** Mã cuốn album đã mã hóa trong photos/, nếu người này có ảnh. */
  a?: string;
  /** Mã album và khóa AES-GCM cho 3–5 ảnh thật của mèo Bông (chỉ nằm trong g/*.json không lên Git). */
  b?: string;
  bk?: string;
}

export const FALLBACK: Gift = {
  t: 'bạn Linh',
  l: 'Chúc bạn Linh một mùa Noel thật ấm, nhiều tiếng cười và ngủ đủ giấc.',
};

export function encodeGift(gift: Gift): string {
  const bytes = new TextEncoder().encode(JSON.stringify(gift));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function readGift(hash: string): Gift {
  const code = /[#&]g=([A-Za-z0-9_-]+)/.exec(hash)?.[1];
  if (!code) return FALLBACK;
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    return clean(data);
  } catch {
    return FALLBACK;
  }
}

const clean = (data: { t?: unknown; l?: unknown; a?: unknown; b?: unknown; bk?: unknown }): Gift => ({
  t: String(data.t || FALLBACK.t).slice(0, 30),
  l: String(data.l || FALLBACK.l).slice(0, 300),
  ...(typeof data.a === 'string' && PHOTO_ID.test(data.a) ? { a: data.a } : {}),
  ...(typeof data.b === 'string' && PHOTO_ID.test(data.b) && typeof data.bk === 'string' && KEY_ID.test(data.bk)
    ? { b: data.b, bk: data.bk } : {}),
});

/** Tên file ảnh đã mã hóa: cố định 16 ký tự nên không thể trỏ ra ngoài thư mục photos/. */
export const PHOTO_ID = /^[a-z0-9]{16}$/;

/** Khóa AES-128-GCM dạng base64url: cố định 22 ký tự. */
export const KEY_ID = /^[A-Za-z0-9_-]{22}$/;

/** Mã link ngắn: chỉ chữ thường và số, 6 đến 12 ký tự, để không thể trỏ sang đường dẫn khác. */
export const SHORT_ID = /^[a-z0-9]{6,12}$/;

/** Mạng điện thoại hay rớt một nhịp: lỗi mạng hoặc máy chủ bận thì chờ một giây rồi thử thêm một lần. */
export async function fetchTwice(url: string, init?: RequestInit): Promise<Response> {
  try {
    const res = await fetch(url, init);
    if (res.status < 500) return res;
  } catch { /* thử lại bên dưới */ }
  await new Promise((done) => setTimeout(done, 1000));
  return fetch(url, init);
}

export async function loadGift(search: string, hash: string): Promise<Gift> {
  const id = new URLSearchParams(search).get('f');
  if (id === null) return readGift(hash);
  if (!SHORT_ID.test(id)) return FALLBACK;
  try {
    const res = await fetchTwice(`g/${id}.json`, { cache: 'no-cache' });
    const type = res.headers.get('content-type') ?? '';
    // Máy chủ trả trang chủ cho đường dẫn không có thật: không phải JSON thì bỏ.
    if (!res.ok || !type.includes('json')) return FALLBACK;
    return clean(await res.json());
  } catch {
    return FALLBACK;
  }
}
