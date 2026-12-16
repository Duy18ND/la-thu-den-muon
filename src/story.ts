/** Dòng thời gian của truyện 7 cảnh Giáng Sinh. Mọi thứ là hàm của p (0..1) nên lăn ngược sẽ tua lại đúng. */

/** aurora: quét ngang có mép cực quang. bloom: nở ra từ các đèn lồng. fade: chỉ mờ dần (chế độ ?calm). */
export type Transition = 'panRight' | 'zoom' | 'tiltUp' | 'panLeft' | 'watercolor' | 'aurora' | 'bloom' | 'fade';

export type KeepsakeId = 'bell' | 'ribbon' | 'holly' | 'star' | 'lantern';

export interface Keepsake {
  id: KeepsakeId;
  name: string;
  wish: string;
}

export interface SceneInfo {
  title: string;
  caption: string;
  doneCaption?: string;
  prompt: string;
  donePrompt: string;
  keepsake?: Keepsake;
}

/** 5 lời chúc nhỏ hiện lên khi thắp từng chiếc đèn lồng ở Cảnh 5. */
export const LANTERN_WISHES = ['Bình an', 'Sức khỏe', 'Tiếng cười', 'Ngủ ngon', 'Yêu thương'];

export const SCENES: SceneInfo[] = [
  {
    title: 'Bưu điện',
    caption: 'Đêm Noel, bưu điện đã tắt đèn. Chỉ còn lá thư gửi {ten} rơi trong tuyết — Bông không đành để món quà bị bỏ quên.',
    doneCaption: 'Bông ngửi thấy mùi quen rồi ngậm thư lên đường — mang theo điều ấm đầu tiên: Nhớ đến {ten}.',
    prompt: 'Chạm vào Bông hoặc lá thư để gói điều ấm đầu tiên',
    donePrompt: 'Đã gói: Chuông nhớ thương · Cuộn tiếp cùng Bông',
    keepsake: { id: 'bell', name: 'Chuông nhớ thương', wish: 'Không ai bị lãng quên trong đêm Giáng Sinh' },
  },
  {
    title: 'Cầu gỗ',
    caption: 'Gió đông thổi bùng giật lá thư bay qua cầu gỗ! Bông phóng hết sức đuổi theo giữa trời tuyết.',
    doneCaption: 'Gió dịu lại rồi — dù đường xa gió lạnh, lời chúc vẫn tìm cách đến bên {ten}.',
    prompt: 'Chạm vào lá thư đang bay để cản gió giúp Bông',
    donePrompt: 'Đã gói: Ruy-băng bền bỉ · Bông sắp đuổi kịp!',
    keepsake: { id: 'ribbon', name: 'Ruy-băng bền bỉ', wish: 'Vững vàng vượt qua những ngày gió lạnh' },
  },
  {
    title: 'Rừng thông',
    caption: 'Bông rình rồi vồ lại được lá thư, nhưng rừng thông đã tối mịt và lạnh buốt.',
    doneCaption: 'Đom đóm tụ lại sưởi ấm lối đi — mong {ten} luôn có ánh sáng nhỏ bên cạnh lúc mệt mỏi.',
    prompt: 'Chạm quanh Bông để gọi đom đóm sưởi ấm lối mòn',
    donePrompt: 'Đã gói: Nhánh tầm gửi ấm · Rừng thông sáng lên rồi',
    keepsake: { id: 'holly', name: 'Nhánh tầm gửi ấm', wish: 'Luôn có ánh sáng nhỏ bên cạnh lúc mệt mỏi' },
  },
  {
    title: 'Hồ băng',
    caption: 'Bên mặt hồ đóng băng tĩnh lặng, Bông dừng lại ngước nhìn bầu trời đêm Noel.',
    doneCaption: 'Dải cực quang bừng sáng — gửi {ten} một điều ước bình an, khép lại năm cũ thật nhẹ nhàng.',
    prompt: 'Chạm hoặc vuốt bầu trời để thắp điều ước bình an',
    donePrompt: 'Đã gói: Ngôi sao bình an · Cực quang mở lối về làng',
    keepsake: { id: 'star', name: 'Ngôi sao bình an', wish: 'Khép năm cũ nhẹ nhàng, đón năm mới bình an' },
  },
  {
    title: 'Chợ Noel',
    caption: 'Phố chợ đêm đã tắt ánh đèn. Thắp 5 đèn lồng để sẻ chia hơi ấm giúp Bông tìm nhà {ten}.',
    doneCaption: 'Đủ 5 ngọn đèn ấm rồi! Giáng Sinh đẹp nhất là khi ta chia sẻ ánh sáng cho nhau.',
    prompt: 'Chạm thắp 5 đèn lồng (mỗi đèn gửi một lời chúc nhỏ)',
    donePrompt: 'Đã gói: Ngọn đèn sẻ chia · Nhà {ten} ở ngay trước mắt!',
    keepsake: { id: 'lantern', name: 'Ngọn đèn sẻ chia', wish: 'Bình an · Sức khỏe · Tiếng cười · Ngủ ngon · Yêu thương' },
  },
  {
    title: 'Thềm nhà',
    caption: 'Tới thềm nhà {ten} rồi! Bông nhẹ nhàng đặt lá thư ngay bậc cửa, ngồi đợi cửa mở.',
    doneCaption: 'Cánh cửa ấm sắp mở ra — cuộn tiếp để bước vào phòng ấm cùng Bông nhé!',
    prompt: 'Chạm để vuốt ve Bông trước khi vào nhà',
    donePrompt: 'Bông gừ gừ vui lắm · Cuộn tiếp vào phòng ấm',
  },
  {
    title: 'Phòng kỷ niệm',
    caption: 'Bên lò sưởi, Bông ngủ cạnh tấm thiệp gửi {ten}. Quanh phòng là những kỷ niệm đang chờ.',
    doneCaption: 'Cứ thong thả xem hết căn phòng. Khi nào sẵn sàng, {ten} mở tấm thiệp cạnh Bông nhé.',
    prompt: 'Chạm vào các vật trong phòng để mở 12 kỷ niệm',
    donePrompt: 'Ấm áp quá · Bấm tấm thiệp cạnh Bông để mở thư ngay',
  },
];

export const KEEPSAKES: Keepsake[] = SCENES.flatMap((s) => (s.keepsake ? [s.keepsake] : []));
export const CAPTIONS = SCENES.map((s) => s.caption);

/** Kiểu chuyển từ cảnh i sang cảnh i+1 (Cảnh 6 -> Cảnh 7 zoom thẳng qua cửa nhà vào phòng ấm). */
export const TRANSITIONS: Transition[] = ['panRight', 'zoom', 'tiltUp', 'aurora', 'bloom', 'zoom'];

const INTRO = 1.6;
const HOLD = 1.0;
const MOVE = 0.7;
const OUTRO = 1.4;
export const SCENE_COUNT = SCENES.length;
export const TOTAL = INTRO + HOLD * SCENE_COUNT + MOVE * (SCENE_COUNT - 1) + OUTRO;

export type Frame =
  | { kind: 'intro'; a: number; t: number }
  | { kind: 'hold'; a: number; t: number }
  | { kind: 'move'; a: number; b: number; t: number; mode: Transition }
  | { kind: 'outro'; a: number; t: number };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function frameAt(p: number): Frame {
  let u = clamp01(p) * TOTAL;
  if (u < INTRO) return { kind: 'intro', a: 0, t: u / INTRO };
  u -= INTRO;
  for (let i = 0; i < SCENE_COUNT; i++) {
    if (u < HOLD) return { kind: 'hold', a: i, t: u / HOLD };
    u -= HOLD;
    if (i === SCENE_COUNT - 1) break;
    if (u < MOVE) return { kind: 'move', a: i, b: i + 1, t: u / MOVE, mode: TRANSITIONS[i] };
    u -= MOVE;
  }
  return { kind: 'outro', a: SCENE_COUNT - 1, t: clamp01(u / OUTRO) };
}

/** Tiến độ p ứng với lúc chuyển cảnh i → i+1 đi được t (0..1) của đoạn chuyển. */
export function moveP(i: number, t: number): number {
  return clamp01((INTRO + HOLD * (i + 1) + MOVE * (i + t)) / TOTAL);
}

/** Tiến độ riêng của cảnh i, kéo dài qua cả đoạn vào và đoạn ra. */
export function sceneLocal(i: number, p: number): number {
  const start = INTRO + i * (HOLD + MOVE) - (i === 0 ? 0 : MOVE);
  const end = INTRO + i * (HOLD + MOVE) + HOLD + (i === SCENE_COUNT - 1 ? 0 : MOVE);
  return clamp01((p * TOTAL - start) / (end - start));
}

/** Tiến độ p ở giữa đoạn dừng của cảnh i, dùng khi nhảy nhanh từ thanh hành trình. */
export function sceneTargetP(i: number): number {
  const center = INTRO + i * (HOLD + MOVE) + HOLD * 0.5;
  return clamp01(center / TOTAL);
}

/** Tấm thiệp bí mật (mở đủ 12 kỷ niệm và thắp đủ đèn rồi chạm ngôi sao). Muốn viết lời của riêng bạn thì sửa ở đây. */
export const SECRET = {
  title: 'Điều bí mật của Bông',
  text: '{ten} đã thắp đủ đèn và mở đủ mười hai kỷ niệm, nên Bông kể nốt nhé.\n\nLá thư này không hề đến muộn. Nó chỉ đợi lúc {ten} chịu dừng lại một chút, xem hết căn phòng ấm.\n\nSang năm mới, hôm nào thấy lạnh quá, {ten} cứ nhắn cho người đã gửi lá thư này.',
};
