/**
 * Kho ảnh mã hóa trên Supabase (chỉ gọi RPC tiền tố gift_, không dùng supabase-js).
 * Khóa AES-128-GCM nằm ở #k= trong link và không bao giờ rời khỏi máy người dùng.
 * Máy chủ chỉ nhận p_token = SHA-256("gift-write:" + K) cùng ảnh và lời ghi đã mã hóa.
 */
import { PHOTO_ID, fetchTwice } from './gift';
import { sniffMime, type Picture } from './photos';

/** URL dự án và Publishable key (tuyệt đối không dùng service_role / secret key). */
export const CLOUD_URL = 'https://rrrpwzfmtzvpvgwkigtj.supabase.co';
export const CLOUD_KEY = 'sb_publishable_4D6n2nZRw-kLLBVkxHurrg_2hjtTyBr';

const MAX_DATA_CHARS = 700_000;
const MAX_NOTE_CHARS = 600;
const MAX_RAW_BYTES = 520_000; // (520000 + 28) * 4 / 3 ≈ 693371 <= 700000
const LONG_SIDE = 1200;
export const MAX_CLOUD_PHOTOS = 12;

export class CloudError extends Error {
  constructor(message: string, readonly kind: 'network' | 'auth' | 'limit' | 'input' | 'server' = 'server') {
    super(message);
  }
}

export interface CloudPicture extends Picture {
  readonly id: string;
  /** Giải phóng blob URL đã tạo cho ảnh này (gọi khi nạp lại danh sách). */
  revoke(): void;
}

export interface PreparedUpload {
  readonly data: string;
  readonly note: string;
  readonly w: number;
  readonly h: number;
  readonly caption: string;
}

export interface CloudAlbum {
  pictures: CloudPicture[];
  reload(): Promise<CloudPicture[]>;
  prepareUpload(file: File, caption: string): Promise<PreparedUpload>;
  add(payload: PreparedUpload): Promise<string>;
  /** Thay ảnh cũ bằng ảnh mới trong một lần, giữ nguyên vị trí. Lỗi thì ảnh cũ vẫn còn nguyên. */
  replace(oldId: string, payload: PreparedUpload): Promise<string>;
  hide(id: string): Promise<void>;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();
const clampSize = (v: unknown) => Math.min(4000, Math.max(1, Number(v) || 1));

function toBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  }
  return btoa(parts.join(''));
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function fromBase64Url(s: string): Uint8Array<ArrayBuffer> {
  const padded = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4);
  return fromBase64(padded);
}

async function sha256Hex(text: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', textEncoder.encode(text)));
  let hex = '';
  for (const b of digest) hex += b.toString(16).padStart(2, '0');
  return hex;
}

async function seal(key: CryptoKey, aad: string, plain: Uint8Array): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: textEncoder.encode(aad) },
    key, plain as BufferSource,
  ));
  const combined = new Uint8Array(12 + encrypted.length);
  combined.set(iv, 0);
  combined.set(encrypted, 12);
  return toBase64(combined);
}

async function unseal(key: CryptoKey, aad: string, b64: string): Promise<Uint8Array<ArrayBuffer>> {
  const raw = fromBase64(b64);
  if (raw.length < 28) throw new Error('Dữ liệu mã hóa không hợp lệ');
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: raw.subarray(0, 12), additionalData: textEncoder.encode(aad) },
    key, raw.subarray(12),
  );
  return new Uint8Array(plain);
}

function mapRpcError(message: string, code: string, status: number): CloudError {
  if (code === '28000' || message.includes('Link không đúng')) {
    return new CloudError('Link hoặc khóa không khớp với album này.', 'auth');
  }
  if (message.includes('đủ 12 ảnh')) {
    return new CloudError('Album đã đủ 12 ảnh rồi. Hãy đổi ảnh cũ hoặc xóa bớt một ảnh nhé.', 'limit');
  }
  if (message.includes('không còn trong album')) {
    return new CloudError('Ảnh này không còn trong album nữa, đóng rồi mở lại hộp ảnh nhé.', 'input');
  }
  if (message.includes('quá nhiều lần')) {
    return new CloudError('Album này đã đổi ảnh quá nhiều lần rồi.', 'limit');
  }
  if (message.includes('gift_photos_data_check') || message.includes('gift_photos_note_check')) {
    return new CloudError('Ảnh hoặc lời ghi vượt giới hạn cho phép, thử chọn ảnh nhẹ hơn nhé.', 'input');
  }
  if (status >= 500) {
    return new CloudError('Máy chủ đang bận một chút, thử lại sau vài giây nhé.', 'server');
  }
  return new CloudError('Không lưu được lúc này, thử lại nhé.', 'server');
}

async function rpc<T>(url: string, key: string, name: string, body: Record<string, unknown>, retry: boolean): Promise<T> {
  const init: RequestInit = {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
  let res: Response;
  try {
    res = await (retry ? fetchTwice : fetch)(`${url}/rest/v1/rpc/${name}`, init);
  } catch {
    throw new CloudError('Không kết nối được mạng. Kiểm tra mạng rồi thử lại nhé.', 'network');
  }
  if (!res.ok) {
    let message = '';
    let code = '';
    try {
      const err = await res.json() as { message?: unknown; code?: unknown };
      message = String(err.message ?? '');
      code = String(err.code ?? '');
    } catch { /* phản hồi lỗi không phải JSON */ }
    throw mapRpcError(message, code, res.status);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function decodeImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const cleanup = () => URL.revokeObjectURL(url);
    img.onload = () => {
      cleanup();
      if (img.naturalWidth > 0 && img.naturalHeight > 0) resolve(img);
      else reject(new CloudError('Không đọc được kích thước file ảnh này.', 'input'));
    };
    img.onerror = () => {
      cleanup();
      reject(new CloudError('Không đọc được ảnh này (nếu là ảnh HEIC của iPhone, hãy chọn ảnh JPG hoặc PNG).', 'input'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), mime, quality));
}

/**
 * Giải mã qua <img> để giữ đúng chiều xoay EXIF, vẽ lại lên canvas (cạnh dài tối đa 1200 px)
 * để xóa sạch EXIF/GPS, rồi nén WebP (iOS Safari tự chuyển sang JPEG) cho tới khi vừa giới hạn.
 */
async function compressImage(file: File): Promise<{ bytes: Uint8Array; w: number; h: number }> {
  const img = await decodeImage(file);
  let longSide = LONG_SIDE;
  const canvas = document.createElement('canvas');

  for (let pass = 0; pass < 3; pass++) {
    const scale = Math.min(1, longSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d');
    if (!g) throw new CloudError('Trình duyệt không hỗ trợ xử lý ảnh này.', 'input');
    g.fillStyle = '#fffdf7';
    g.fillRect(0, 0, w, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);

    // iOS Safari không nén được WebP từ canvas (trả về image/png): kiểm tra blob.type để đổi sang JPEG.
    const webpProbe = await canvasToBlob(canvas, 'image/webp', 0.82);
    const useWebp = Boolean(webpProbe && webpProbe.type === 'image/webp');
    const mime = useWebp ? 'image/webp' : 'image/jpeg';
    const qualities = useWebp ? [0.82, 0.72, 0.62, 0.5, 0.38] : [0.82, 0.72, 0.62, 0.5, 0.38, 0.28];

    for (let i = 0; i < qualities.length; i++) {
      const blob = useWebp && i === 0 ? webpProbe : await canvasToBlob(canvas, mime, qualities[i]);
      if (blob && blob.size > 0 && blob.size <= MAX_RAW_BYTES) {
        return { bytes: new Uint8Array(await blob.arrayBuffer()), w, h };
      }
    }
    longSide = Math.round(longSide * 0.75);
  }
  throw new CloudError('Ảnh này hơi nặng, không nén đủ nhỏ được. Thử chọn ảnh khác nhé.', 'input');
}

interface ListRow {
  id: string;
  note: string;
}

/**
 * Kết nối album trên Supabase nếu đủ mã album và khóa #k=.
 * Trả về null khi chắc chắn không dùng được (thiếu khóa, sai khóa, album chưa đăng ký): trang chạy bản tĩnh như cũ.
 * Mất mạng hay máy chủ lỗi thì ném CloudError để bên gọi biết còn thử lại được.
 */
export async function openCloudAlbum(album: string | undefined, hash: string): Promise<CloudAlbum | null> {
  const url = CLOUD_URL.replace(/\/+$/, '');
  const apiKey = CLOUD_KEY;
  const code = /[#&]k=([A-Za-z0-9_-]{22})(?:&|$)/.exec(hash)?.[1];
  if (!url || !apiKey || !album || !PHOTO_ID.test(album) || !code || !globalThis.crypto?.subtle) return null;

  let key: CryptoKey;
  let token: string;
  try {
    const rawKey = fromBase64Url(code);
    if (rawKey.length !== 16) return null;
    key = await crypto.subtle.importKey('raw', rawKey as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']);
    token = await sha256Hex(`gift-write:${code}`);
  } catch {
    return null;
  }

  const photoAad = `photo:${album}`;
  const noteAad = `note:${album}`;

  const fetchList = async (): Promise<CloudPicture[]> => {
    const rows = await rpc<ListRow[]>(url, apiKey, 'gift_list', { p_album: album, p_token: token }, true);
    if (!Array.isArray(rows)) throw new CloudError('Danh sách ảnh trả về không hợp lệ.', 'server');

    const pics: CloudPicture[] = [];
    for (const row of rows.slice(0, MAX_CLOUD_PHOTOS)) {
      let c = '';
      let w = 4;
      let h = 3;
      if (row.note) {
        try {
          const decoded = JSON.parse(textDecoder.decode(await unseal(key, noteAad, row.note))) as {
            c?: unknown; w?: unknown; h?: unknown;
          };
          c = String(decoded.c ?? '').slice(0, 80);
          w = clampSize(decoded.w);
          h = clampSize(decoded.h);
        } catch { /* ghi chú hỏng: vẫn hiện ảnh với kích thước mặc định */ }
      }

      let pending: Promise<string> | undefined;
      let objectUrl: string | undefined;
      pics.push({
        id: String(row.id),
        w,
        h,
        caption: c,
        load: () => {
          pending ??= rpc<string | null>(url, apiKey, 'gift_get', { p_album: album, p_token: token, p_id: row.id }, true)
            .then(async (cipher) => {
              if (!cipher) throw new Error('Ảnh không còn tồn tại');
              const bytes = await unseal(key, photoAad, cipher);
              objectUrl = URL.createObjectURL(new Blob([bytes as BlobPart], { type: sniffMime(bytes) }));
              return objectUrl;
            });
          pending.catch(() => { pending = undefined; });
          return pending;
        },
        revoke: () => {
          if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
            objectUrl = undefined;
          }
          pending = undefined;
        },
      });
    }
    return pics;
  };

  let initial: CloudPicture[];
  try {
    initial = await fetchList();
  } catch (err) {
    if (err instanceof CloudError && err.kind === 'auth') return null;
    throw err;
  }

  const client: CloudAlbum = {
    pictures: initial,
    async reload() {
      const next = await fetchList();
      client.pictures = next;
      return next;
    },
    async prepareUpload(file: File, rawCaption: string) {
      const { bytes, w, h } = await compressImage(file);
      const data = await seal(key, photoAad, bytes);
      if (data.length > MAX_DATA_CHARS) {
        throw new CloudError('Ảnh sau khi mã hóa vẫn vượt giới hạn 700 KB, thử chọn ảnh nhẹ hơn nhé.', 'input');
      }
      // Bỏ ký tự điều khiển (JSON phải viết chúng thành 6 ký tự) thì lời ghi 80 ký tự luôn mã hóa ra dưới 400 ký tự.
      const caption = rawCaption.replace(/\p{Cc}/gu, ' ').trim().slice(0, 80);
      const note = await seal(key, noteAad, textEncoder.encode(JSON.stringify({ c: caption, w, h })));
      if (note.length > MAX_NOTE_CHARS) throw new CloudError('Lời ghi quá dài, thử viết ngắn hơn nhé.', 'input');
      return { data, note, w, h, caption };
    },
    async add(payload: PreparedUpload) {
      // Không dùng fetchTwice cho gift_add vì thử lại khi mạng chập chờn có thể lưu trùng ảnh.
      return rpc<string>(url, apiKey, 'gift_add', {
        p_album: album,
        p_token: token,
        p_data: payload.data,
        p_note: payload.note,
      }, false);
    },
    async replace(oldId: string, payload: PreparedUpload) {
      return rpc<string>(url, apiKey, 'gift_replace', {
        p_album: album,
        p_token: token,
        p_old: oldId,
        p_data: payload.data,
        p_note: payload.note,
      }, false);
    },
    async hide(id: string) {
      await rpc<void>(url, apiKey, 'gift_hide', {
        p_album: album,
        p_token: token,
        p_id: id,
      }, false);
    },
  };

  return client;
}
