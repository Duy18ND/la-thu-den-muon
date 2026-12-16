/**
 * Ảnh bạn bè đã mã hóa AES-GCM (tools/process-photos.mjs). Khóa nằm ở #k= trong link.
 * Thiếu khóa, sai khóa hay file bị sửa thì coi như không có ảnh, trang vẫn chạy bình thường.
 */
import { PHOTO_ID, fetchTwice } from './gift';

export interface Picture {
  /** Địa chỉ để đặt vào <img>. Ảnh mã hóa chỉ được tải và giải mã khi gọi lần đầu. */
  load(): Promise<string>;
  w: number;
  h: number;
  caption: string;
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
          url ??= open(key, String(p.f)).then((bytes) => URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })));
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
