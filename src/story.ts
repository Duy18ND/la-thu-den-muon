/** Dòng thời gian của truyện 7 cảnh Giáng Sinh. Mọi thứ là hàm của p (0..1) nên lăn ngược sẽ tua lại đúng. */

/** aurora: quét ngang có mép cực quang. bloom: nở ra từ các đèn lồng. fade: chỉ mờ dần (chế độ ?calm). */
export type Transition = 'panRight' | 'zoom' | 'tiltUp' | 'panLeft' | 'watercolor' | 'aurora' | 'bloom' | 'fade';

export type KeepsakeId = 'bell' | 'ribbon' | 'holly' | 'star' | 'lantern';

export interface Keepsake {
  id: KeepsakeId;
  name: string;
  wish: string;
}

/** Kiểu xuất hiện của lời kể, xem src/caption.ts. */
export type CaptionStyle = 'type' | 'wind' | 'glow' | 'mist' | 'pop' | 'ink' | 'card';

export interface SceneInfo {
  title: string;
  anim: CaptionStyle;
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
    anim: 'type',
    caption: 'Đêm Noel, bưu điện tắt đèn. Một lá thư gửi {ten} nằm quên trong tuyết.',
    doneCaption: 'Bông ngậm lấy lá thư. Đi thôi, mang hơi ấm đến cho {ten}!',
    prompt: 'Chạm Bông hoặc lá thư để lên đường',
    donePrompt: '✦ Chuông nhớ thương · Cuộn tiếp cùng Bông',
    keepsake: { id: 'bell', name: 'Chuông nhớ thương', wish: 'Không ai bị lãng quên trong đêm Giáng Sinh' },
  },
  {
    title: 'Cầu gỗ',
    anim: 'wind',
    caption: 'Gió nổi! Lá thư bay vút qua cầu, Bông phóng theo.',
    doneCaption: 'Gió lặng rồi. Đường xa mấy, lời chúc vẫn tìm đến {ten}.',
    prompt: 'Chạm lá thư đang bay để cản gió',
    donePrompt: '✦ Ruy-băng bền bỉ · Bông sắp đuổi kịp',
    keepsake: { id: 'ribbon', name: 'Ruy-băng bền bỉ', wish: 'Vững vàng vượt qua những ngày gió lạnh' },
  },
  {
    title: 'Rừng thông',
    anim: 'glow',
    caption: 'Rừng tối quá. Nhưng Bông không bỏ lá thư lại đâu.',
    doneCaption: 'Đom đóm soi lối. Mong {ten} luôn có chút sáng bên mình.',
    prompt: 'Chạm quanh Bông để gọi đom đóm',
    donePrompt: '✦ Nhánh tầm gửi ấm · Lối rừng đã sáng',
    keepsake: { id: 'holly', name: 'Nhánh tầm gửi ấm', wish: 'Luôn có ánh sáng nhỏ bên cạnh lúc mệt mỏi' },
  },
  {
    title: 'Hồ băng',
    anim: 'mist',
    caption: 'Hồ băng lặng im. Bông ngước lên, chờ trời sáng.',
    doneCaption: 'Cực quang bừng lên. Mong năm cũ của {ten} khép lại thật nhẹ.',
    prompt: 'Chạm bầu trời để thắp cực quang',
    donePrompt: '✦ Ngôi sao bình an · Ánh sáng mở lối về làng',
    keepsake: { id: 'star', name: 'Ngôi sao bình an', wish: 'Khép năm cũ nhẹ nhàng, đón năm mới bình an' },
  },
  {
    title: 'Chợ Noel',
    anim: 'pop',
    caption: 'Chợ vãn rồi. Thắp đèn lên cho Bông tìm ra nhà {ten}.',
    doneCaption: 'Năm đèn cùng sáng. Ấm nhất là lúc mình chia nhau hơi ấm.',
    prompt: 'Chạm thắp 5 đèn lồng nhỏ',
    donePrompt: '✦ Ngọn đèn sẻ chia · Nhà {ten} ở ngay phía trước',
    keepsake: { id: 'lantern', name: 'Ngọn đèn sẻ chia', wish: 'Bình an · Sức khỏe · Tiếng cười · Ngủ ngon · Yêu thương' },
  },
  {
    title: 'Thềm nhà',
    anim: 'ink',
    caption: 'Tới nơi rồi. Bông đặt lá thư trước cửa nhà {ten}.',
    doneCaption: 'Cửa sắp mở rồi. Vào nhà cùng Bông nhé, {ten}.',
    prompt: 'Chạm vuốt ve Bông trước khi vào nhà',
    donePrompt: 'Bông gừ gừ vui lắm · Cuộn tiếp vào phòng ấm',
  },
  {
    title: 'Phòng kỷ niệm',
    anim: 'card',
    caption: 'Lò sưởi ấm, Bông ngủ ngon. Phần còn lại là của {ten}.',
    doneCaption: 'Cứ thong thả ngắm nhé. Tấm thiệp cạnh Bông đang chờ {ten}.',
    prompt: 'Chạm các vật quanh phòng (12 kỷ niệm)',
    donePrompt: 'Bấm tấm thiệp cạnh Bông để đọc thư',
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
