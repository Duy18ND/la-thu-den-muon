/**
 * Ảnh bạn bè đã mã hóa AES-GCM (tools/process-photos.mjs). Khóa nằm ở #k= trong link.
 * Thiếu khóa, sai khóa hay file bị sửa thì coi như không có ảnh, trang vẫn chạy bình thường.
 */
import { PHOTO_ID, fetchTwice } from './gift';

export interface Picture {
  /** Mã ảnh trên máy chủ (chỉ ảnh thật trên cloud mới có; ảnh tĩnh và ảnh chuyến đi của Bông không có). */
  id?: string;
  /** Địa chỉ để đặt vào <img>. Ảnh mã hóa chỉ được tải và giải mã khi gọi lần đầu. */
  load(): Promise<string>;
  w: number;
  h: number;
  caption: string;
}

/** Nhận diện định dạng ảnh thật từ các byte đầu (hỗ trợ cả WebP lẫn JPEG từ iOS Safari). */
export function sniffMime(bytes: Uint8Array): string {
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) return 'image/jpeg';
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif';
  return 'image/jpeg';
}

async function open(key: CryptoKey, name: string): Promise<ArrayBuffer> {
  const res = await fetchTwice(`photos/${name}.bin`);
  if (!res.ok) throw new Error(`Không tải được ảnh ${name}`);
  const data = new Uint8Array(await res.arrayBuffer());
  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: data.subarray(0, 12), additionalData: new TextEncoder().encode(name) },
    key, data.subarray(12),
  );
}

const size = (v: unknown) => Math.min(4000, Math.max(1, Number(v) || 1));

export async function loadAlbum(album: string | undefined, hash: string): Promise<Picture[]> {
  const code = /[#&]k=([A-Za-z0-9_-]{22})(?:&|$)/.exec(hash)?.[1];
  // crypto.subtle chỉ có trên https và localhost.
  if (!album || !code || !globalThis.crypto?.subtle) return [];
  try {
    const raw = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const { photos } = JSON.parse(new TextDecoder().decode(await open(key, album))) as { photos: { f: unknown; w: unknown; h: unknown; c: unknown }[] };
    return photos.filter((p) => PHOTO_ID.test(String(p.f))).slice(0, 12).map((p): Picture => {
      let url: Promise<string> | undefined;
      return {
        w: size(p.w),
        h: size(p.h),
        caption: String(p.c ?? '').slice(0, 80),
        load: () => {
          url ??= open(key, String(p.f)).then((bytes) => {
            const view = new Uint8Array(bytes);
            return URL.createObjectURL(new Blob([view], { type: sniffMime(view) }));
          });
          url.catch(() => { url = undefined; }); // mất mạng giữa chừng: lần mở sau thử lại
          return url;
        },
      };
    });
  } catch (error) {
    console.warn('Không mở được ảnh trong thư:', error);
    return [];
  }
}
