/** Bảng hoạt ảnh: mỗi bảng là một ảnh chia ô đều. Thêm vật mới chỉ cần thêm dữ liệu ở đây và trong actors.ts. */

/** [khung, số giây giữ khung] */
type Step = [frame: number, seconds: number];

export interface Sheet {
  src: string;
  cols: number;
  rows: number;
  /** Rộng chia cao của một ô. */
  aspect: number;
  /** Vị trí chân và chiều cao thân, tính theo chiều cao ô (tools/anim-sheets.mjs in ra). */
  foot: number;
  body: number;
  /** Khung mà vật đang rời mặt đất: bóng chân thu nhỏ lại. */
  air?: number[];
  /** Vị trí chân riêng từng khung, khi các khung không cùng một đường chân (mặc định dùng `foot`). */
  feet?: number[];
  /** Ảnh xuất nền đen (tia sáng, bụi tuyết): nạp xong đổi độ sáng thành độ trong suốt. */
  black?: boolean;
  idle: Step[];
  hover?: Step[];
  /** Chạy một lần khi chạm. */
  tap?: Step[];
  /** Diễn theo truyện: chia đều các khung trên đoạn [from, to] của tiến độ cảnh, lăn ngược là tua lại. */
  story?: { from: number; to: number; frames: number[] };
}

export const SHEETS = {
  // 0 đứng, 1 chớp mắt, 2 nhún, 3 nhảy, 4 đáp đất, 5 ngả mũ, 6 vẫy tay
  snowman: {
    src: 'assets/anim/snowman.webp', cols: 4, rows: 2, aspect: 0.888, foot: 0.927, body: 0.74, air: [3],
    idle: [[0, 2.6], [1, 0.14], [0, 1.9], [1, 0.12], [0, 0.16], [1, 0.12], [0, 2.2]],
    hover: [[6, 0.34], [0, 0.26]],
    tap: [[2, 0.12], [3, 0.3], [4, 0.14], [0, 0.1], [5, 0.75], [6, 0.35], [0, 0.15], [6, 0.35]],
    story: { from: 0.42, to: 0.6, frames: [6, 5, 5, 6] },
  },

  // 0 ngồi, 1 quay đầu, 2 chớp mắt, 3 quay đầu bên kia, 4 dang cánh nửa, 5 dang cánh hết, 6 xù lông
  owl: {
    src: 'assets/anim/owl.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.906, body: 0.671,
    idle: [[0, 2.8], [2, 0.14], [0, 1.9], [2, 0.12], [0, 0.18], [2, 0.12], [1, 1.5], [0, 1.4], [3, 1.5], [0, 2.2]],
    hover: [[1, 0.5], [3, 0.5]],
    tap: [[4, 0.16], [5, 0.5], [5, 0.3], [4, 0.2], [6, 0.7], [0, 0.1]],
  },
  // 0 tuyết nằm yên, 1-2 lắc nghiêng, 3-4 tuyết xoáy, 5 tuyết lắng, 6 lấp lánh
  snowglobe: {
    src: 'assets/anim/snowglobe.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.906, body: 0.783,
    idle: [[0, 3], [6, 0.5], [5, 1.2]],
    // Rê chuột: lắc khẽ một nhịp rồi lấp lánh, không xoáy mạnh như khi chạm.
    hover: [[1, 0.16], [0, 0.16], [2, 0.16], [0, 0.5], [6, 0.45], [5, 0.6]],
    tap: [[1, 0.12], [2, 0.14], [1, 0.12], [2, 0.14], [3, 0.5], [4, 0.6], [5, 0.8], [6, 0.8]],
  },
  // 0 đóng, 1 hé, 2 mở, 3 mở hẳn (khung 4-6 có ô ảnh xanh lá, không dùng: ảnh thật hiện trong hộp thoại)
  'memory-trunk': {
    src: 'assets/anim/memory-trunk.webp', cols: 4, rows: 2, aspect: 0.888, foot: 0.895, body: 0.584,
    idle: [[0, 1]],
    // Rê chuột: nắp hé mở rồi khép lại, mời mở rương.
    hover: [[0, 0.5], [1, 0.7]],
    tap: [[1, 0.14], [2, 0.14], [3, 2.4], [2, 0.14], [1, 0.16]],
  },
  // Bảy khung hơi nóng
  cocoa: {
    src: 'assets/anim/cocoa.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.898, body: 0.78,
    idle: [[0, 0.36], [1, 0.36], [6, 0.36], [2, 0.36], [3, 0.36], [4, 0.36], [5, 0.36]],
    // Rê chuột: hơi nóng bốc nhanh hơn.
    hover: [[0, 0.2], [1, 0.2], [6, 0.2], [2, 0.2], [3, 0.2], [4, 0.2], [5, 0.2]],
  },
  // Đĩa quay; tap chạy đúng bằng độ dài khúc nhạc hộp (16,8 giây, xem TUNE trong sound.ts)
  gramophone: {
    src: 'assets/anim/gramophone.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.959, body: 0.907,
    idle: [[0, 1]],
    // Rê chuột: đĩa nhích chậm vài vòng (chạm thì chạy clip tap, ưu tiên hơn).
    hover: Array.from({ length: 7 }, (_, i): Step => [i, 0.3]),
    tap: Array.from({ length: 112 }, (_, i): Step => [i % 7, 0.15]),
  },

  // Các bảng dưới đây vẽ trên lớp hiệu ứng 2D (src/sheet2d.ts), không đứng trong sân khấu 3D.
  // 0 đậu, 1 quay đầu, 2 mổ, 3 hót, 4 chuẩn bị bay, 5 cánh giơ lên, 6 cánh hạ xuống
  robin: { src: 'assets/anim/robin.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.91, body: 0.565, idle: [[0, 1]] },
  // 0 treo yên, 1-2 đưa trái, 3 giữa, 4-5 đưa phải, 6 ngân và lấp lánh
  bells: { src: 'assets/anim/bells.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.835, body: 0.725, idle: [[0, 1]] },
  // 0 mèo nhún, 1 nhảy, 2 đáp, 3 và 4 rũ tuyết, 5 kêu meo, 6 ngồi mắt nhắm
  'cat-react': { src: 'assets/anim/cat-react.webp', cols: 4, rows: 2, aspect: 0.887, foot: 0.872, body: 0.68, idle: [[0, 1]] },
  // 0-1 thở, 2 chớp mắt, 3-4 vẩy đuôi, 5 giật tai, 6 ngáp
  'cat-idle': { src: 'assets/anim/cat-idle.webp', cols: 4, rows: 2, aspect: 0.887, foot: 0.944, body: 0.837, idle: [[0, 1]] },
  // Bảy khung của một chu kỳ bước; hàng dưới nằm cao hơn hàng trên nên mỗi khung có đường chân riêng.
  'cat-walk': {
    src: 'assets/anim/cat-walk.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.83, body: 0.45,
    feet: [0.828, 0.832, 0.828, 0.832, 0.691, 0.695, 0.695], idle: [[0, 1]],
  },
  // 0-1 thở, 2 giật tai, 3 hé mắt, 4 ngẩng đầu, 5 vươn vai, 6 ngồi
  'cat-sleep': { src: 'assets/anim/cat-sleep.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.805, body: 0.39, feet: [0.805, 0.805, 0.805, 0.805, 0.801, 0.82, 0.836], idle: [[0, 1]] },
  // Ô ảnh đã đục thủng, ảnh vẽ phía sau theo LINE_SLOTS (room.ts). foot ở đây là MÉP TRÊN của dây vì dây treo.
  'polaroid-line': { src: 'assets/anim/polaroid-line.webp', cols: 4, rows: 2, aspect: 0.888, foot: 0.36, body: 0.379, feet: [0.36, 0.36, 0.36, 0.36, 0.243, 0.243, 0.243], idle: [[0, 1]] },
  // 0 treo yên, 1-2 đung đưa, 6 có quà thò ra
  stocking: { src: 'assets/anim/stocking.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.929, body: 0.847, idle: [[0, 1]] },
  // 0-3 bốn khung bay xoay, 4-6 lật nhào, 6 phát sáng
  letter: { src: 'assets/anim/letter.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.725, body: 0.43, idle: [[0, 1]] },
  // 0 sao yên, 1-2 sáng dần, 3 bắn tia, 4-5 lấp lánh
  'star-topper': { src: 'assets/anim/star-topper.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.91, body: 0.643, black: true, idle: [[0, 1]] },
  'fx-sparkle': { src: 'assets/anim/fx-sparkle.webp', cols: 4, rows: 2, aspect: 0.887, foot: 0.624, body: 0.154, black: true, idle: [[0, 1]] },
  'fx-snowpuff': { src: 'assets/anim/fx-snowpuff.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.75, body: 0.39, black: true, idle: [[0, 1]] },
  'fx-steam': { src: 'assets/anim/fx-steam.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.999, body: 0.461, black: true, idle: [[0, 1]] },
  'fx-confetti': { src: 'assets/anim/fx-confetti.webp', cols: 4, rows: 2, aspect: 0.891, foot: 0.703, body: 0.284, black: true, idle: [[0, 1]] },
} satisfies Record<string, Sheet>;

export type SheetId = keyof typeof SHEETS;

export const clipLength = (clip: Step[]) => clip.reduce((sum, [, s]) => sum + s, 0);

function at(clip: Step[], time: number): number {
  for (const [frame, seconds] of clip) {
    if (time < seconds) return frame;
    time -= seconds;
  }
  return clip[clip.length - 1][0];
}

/** Khung đang hiển thị ở giây `time` của một đoạn diễn. */
export const clipFrame = at;

export interface AnimState {
  time: number;
  /** Tiến độ riêng của cảnh, 0..1, chỉ phụ thuộc vị trí cuộn. */
  local: number;
  hover: boolean;
  /** Số giây từ lần chạm gần nhất. */
  tapAge: number;
  calm: boolean;
}

/** Ưu tiên: yên tĩnh (khung 0) > chạm > rê chuột > diễn theo truyện > đứng chờ. */
export function pickFrame(sheet: Sheet, s: AnimState): number {
  if (s.calm) return 0;
  if (sheet.tap && s.tapAge < clipLength(sheet.tap)) return at(sheet.tap, s.tapAge);
  if (sheet.hover && s.hover) return at(sheet.hover, s.time % clipLength(sheet.hover));
  const st = sheet.story;
  if (st && s.local >= st.from && s.local < st.to) {
    return st.frames[Math.floor(((s.local - st.from) / (st.to - st.from)) * st.frames.length)];
  }
  return at(sheet.idle, s.time % clipLength(sheet.idle));
}
