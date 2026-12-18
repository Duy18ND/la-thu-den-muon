/**
 * Lớp hiệu ứng 2D phía trên: mọi vật thể bám chuẩn tọa độ tranh nền qua hàm chiếu 3D->2D của Stage.
 * Chim bám đúng cành thông đang uốn, đèn lồng treo dây thừng, mèo Bông đi đúng mặt tuyết/thảm dệt,
 * Cảnh 7 là phòng kỷ niệm: ở đây chỉ vẽ và phát tiếng, nút bấm và hộp thoại nằm trong memory.ts.
 */
import { seeded, type LayerName } from './art';
import { Cat, drawEnvelope, type CatAction } from './cat';
import { SHEETS, clipFrame, clipLength, type SheetId } from './anim';
import { drawIntro } from './intro';
import { LINE_SLOTS, ROOM_SCENE, type RoomLayout, type SpotId } from './room';
import { drawCell, startSheets } from './sheet2d';
import { SoundEngine } from './sound';
import { isCompactDevice } from './stage';
import { LANTERN_WISHES, SCENES, moveP, sceneLocal, type Frame } from './story';

export interface Pointer { x: number; y: number; vx: number; vy: number; active: boolean; scrolling?: boolean }
export type ProjectFn = (scene: number, u: number, v: number, layer?: LayerName) => { x: number; y: number; scale: number };

/** Các vật nằm trong sân khấu 3D (actors.ts): lớp hiệu ứng chỉ hỏi vị trí và báo chạm. */
export interface ActorHost {
  readonly room: RoomLayout;
  portraitArt(scene: number): boolean;
  actorBox(id: string): { x: number; y: number; h: number } | null;
  tapActor(id: string, on?: boolean): void;
  hoverActor(id: string, on: boolean): void;
}

interface Flake { x: number; y: number; r: number; vx: number; vy: number; fall: number }
interface Leaf extends Flake { a: number; spin: number; color: string }
interface Branch { x: number; y: number; dir: number; angle: number; len: number; bend: number; vel: number; seed: number }
interface PawPrint { x: number; y: number; dir: number; age: number; alt: number }
interface FloatNote { x: number; y: number; vy: number; age: number; life: number; kind: 'heart' | 'spark' | 'text' | 'tune' | 'sleep'; text?: string }
/** Một ô ảnh trên dây dưới bệ lò sưởi, theo px màn hình: tâm, cỡ phần ảnh và độ nghiêng. */
interface SlotBox { x: number; y: number; w: number; h: number; deg: number }
interface SwarmBug { x: number; y: number; tx: number; ty: number; phase: number; size: number }
interface Ember { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number }
/** Bông tuyết ngoài cửa sổ, x và y tính theo ô kính (0..1). */
interface WindowFlake { x: number; y: number; r: number; speed: number; drift: number }
/** Một khung hiệu ứng ngắn (tia sáng, hoa giấy, bụi tuyết, hơi nóng) chạy hết bảng hoạt ảnh rồi biến mất. */
interface Pop { x: number; y: number; id: SheetId; size: number; age: number; delay: number; life: number }
/** Lá thư bay lên từ hòm thư khi chạm. */
interface Flyer { x: number; y: number; vx: number; vy: number; age: number; delay: number; life: number; size: number; seed: number }
interface RobinState { x: number; y: number; vx: number; vy: number; dir: number; flying: number; branchIdx: number; branchS: number }

export interface SceneProp {
  id: string;
  scene: number;
  /** actor: hình nằm trong sân khấu (actors.ts cùng id), ở đây chỉ giữ lời thoại và âm thanh. */
  kind: 'actor' | 'bells' | 'hotspot';
  /** Lớp chứa vật trong tranh, mặc định là tranh nền. */
  layer?: LayerName;
  /** Toạ độ trên tranh dọc 9:16 (điện thoại dựng đứng), tranh nền. Thiếu thì dùng u, v ở trên. */
  port?: { u: number; v: number };
  u: number;
  v: number;
  size: number;
  label: string;
  sound: 'giftOpen' | 'bell' | 'snowShake' | 'lantern';
  burstKind?: 'heart' | 'spark';
  anim: number;
  hover: number;
  seen?: boolean;
}

/** Ngôi sao bốn cánh mời chạm giống cảnh 7 (style.css .spot::after), vẽ sẵn một lần lên canvas nhỏ để giữ 60fps. */
const STAR_SPRITE: HTMLCanvasElement = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return c;
  const glow = g.createRadialGradient(32, 32, 3, 32, 32, 28);
  glow.addColorStop(0, 'rgba(255, 224, 128, 0.85)');
  glow.addColorStop(0.55, 'rgba(255, 214, 110, 0.28)');
  glow.addColorStop(1, 'rgba(255, 214, 110, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);

  g.save();
  g.translate(32, 32);
  g.beginPath();
  g.moveTo(0, -18);
  g.bezierCurveTo(1.8, -6.9, 6.9, -1.8, 18, 0);
  g.bezierCurveTo(6.9, 1.8, 1.8, 6.9, 0, 18);
  g.bezierCurveTo(-1.8, 6.9, -6.9, 1.8, -18, 0);
  g.bezierCurveTo(-6.9, -1.8, -1.8, -6.9, 0, -18);
  g.closePath();
  g.fillStyle = '#fff4c2';
  g.strokeStyle = '#a8672a';
  g.lineWidth = 2.1;
  g.lineJoin = 'round';
  g.fill();
  g.stroke();
  g.restore();
  return c;
})();

/** Tạo sprite ánh sáng tròn một lần để thay thế hàng chục createRadialGradient mỗi khung hình. */
function makeGlowSprite(size: number, stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const mid = size / 2;
  const grd = g.createRadialGradient(mid, mid, size * 0.04, mid, mid, mid);
  for (const [pos, col] of stops) grd.addColorStop(pos, col);
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  return c;
}

const GLOW_WARM = makeGlowSprite(64, [
  [0, 'rgba(255,232,162,1)'],
  [0.45, 'rgba(255,208,118,0.42)'],
  [1, 'rgba(255,196,96,0)'],
]);
const GLOW_FIRE = makeGlowSprite(64, [
  [0, 'rgba(255,208,116,1)'],
  [0.52, 'rgba(255,142,62,0.42)'],
  [1, 'rgba(255,120,40,0)'],
]);
const FIREFLY_SPRITE = makeGlowSprite(32, [
  [0, 'rgba(255,250,210,1)'],
  [0.24, 'rgba(255,224,116,0.92)'],
  [0.58, 'rgba(255,206,76,0.34)'],
  [1, 'rgba(255,200,64,0)'],
]);

/** Dải đứng 1×64 vẽ sẵn cho cực quang Cảnh 4, thay cho ~300 createLinearGradient mỗi khung hình. */
function makeStripSprite(rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 64;
  const g = c.getContext('2d');
  if (!g) return c;
  const grd = g.createLinearGradient(0, 0, 0, 64);
  grd.addColorStop(0, `rgba(${rgb},0)`);
  grd.addColorStop(0.4, `rgba(${rgb},1)`);
  grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd;
  g.fillRect(0, 0, 1, 64);
  return c;
}
const AURORA_STRIPS = ['80,255,175', '95,195,255', '195,130,255'].map(makeStripSprite);
const AURORA_REFL = makeStripSprite('90,235,195');

function drawGlow(g: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0.004 || r <= 0.5) return;
  const prev = g.globalAlpha;
  g.globalAlpha = prev * Math.min(1, alpha);
  g.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  g.globalAlpha = prev;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);
const smooth = (x: number) => x * x * (3 - 2 * x);
/** Lúc (theo tiến độ đoạn chuyển 1→2) lá thư rời miệng Bông. */
const LETTER_LEAVES = 0.2;
/** Chim đậu: nhìn quanh, mổ, hót (khung 0 đậu, 1 quay đầu, 2 mổ, 3 hót). */
const ROBIN_IDLE: [number, number][] = [[0, 2.4], [1, 0.9], [0, 1.8], [2, 0.45], [0, 0.3], [2, 0.45], [0, 2.2], [3, 0.9]];
const ROBIN_LEN = clipLength(ROBIN_IDLE);
/** Chùm chuông lắc: các khung đưa trái, giữa, đưa phải (ngân vang là khung 6). */
const BELL_SWING = [1, 2, 3, 4, 5, 4, 3, 2];

/** Sprite nhỏ chỉ bắt đầu tải khi ảnh cảnh 1 đã xong (startSprites), để khỏi tranh băng thông trên 4G. */
const queued: [HTMLImageElement, string][] = [];
function sprite(path: string) {
  const img = new Image();
  queued.push([img, `assets/${path}.webp`]);
  return img;
}
export function startSprites() {
  for (const [img, src] of queued.splice(0)) img.src = src;
  startSheets();
}
const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;
const ART = {
  branch: sprite('props/branch'),
  lanternOff: sprite('props/lantern-off'),
  lanternOn: sprite('props/lantern-on'),
  leaves: [1, 2, 3, 4, 5, 6, 7].map((i) => sprite(`props/leaf${i}`)),
  letters: [1, 2, 3, 4].map((i) => sprite(`props/letter${i}`)),
  robins: [1, 2, 3].map((i) => sprite(`props/robin${i}`)),
  flames: [1, 2, 3].map((i) => sprite(`props/flame${i}`)),
  bells1: sprite('props/bells1'),
  bells2: sprite('props/bells2'),
};

const BULB_COLORS = ['#ffe794', '#ffd17a', '#fff3c4', '#ff9c7a'];
/** Vật trong phòng đứng trong sân khấu 3D (actors.ts, id `s7-…`): rê chuột thì chạy clip hover của bảng hoạt ảnh. */
const ROOM_ACTORS = new Set<SpotId>(['globe', 'cocoa', 'gramophone', 'trunk']);
/** Vật trong phòng được tỏa quầng ấm khi rê chuột. Cây sáng bằng đèn, dây ảnh nhấc từng tấm, Bông và tấm thiệp đã có phản ứng riêng. */
const ROOM_GLOW: SpotId[] = ['stocking', 'globe', 'cocoa', 'gramophone', 'trunk'];

export class Effects {
  private g: CanvasRenderingContext2D;
  private w = 1;
  private h = 1;
  private snow: Flake[] = [];
  /** Đếm khung hình chậm; máy yếu thì bỏ nửa số hạt tuyết cho đỡ nặng. */
  private slow = 0;
  private thin = false;
  private compact = false;
  private auroraCanvas = document.createElement('canvas');
  private auroraCtx: CanvasRenderingContext2D | null = null;
  private leaves: Leaf[] = [];
  private branches: Branch[] = [];
  private embers: Ember[] = [];
  private winSnow: WindowFlake[] = [];
  private lanterns = [0, 0, 0, 0, 0];
  private lanternAngle = [0, 0, 0, 0, 0];
  private lanternVel = [0, 0, 0, 0, 0];
  private lanternHover = [0, 0, 0, 0, 0];
  private lit = [false, false, false, false, false];
  private interacted = [false, false, false, false, false, false, false];
  private pawprints: PawPrint[] = [];
  private notes: FloatNote[] = [];
  private swarm: SwarmBug[] = [];
  private cat = new Cat();
  private catHappy = 0;
  /** Số giây từ lần chạm vào Bông gần nhất; âm là chưa chạm. */
  private catReact = -1;
  /** Số giây từ lúc Bông tỉnh giấc mơ (cảnh 7); âm là đang ngủ. */
  private catWake = -1;
  /** Ảnh thu nhỏ đặt vào bốn khung của dây ảnh. */
  private linePhotos: (HTMLCanvasElement | null)[] = [null, null, null, null];
  private lineTap = -1;
  private pops: Pop[] = [];
  private flyers: Flyer[] = [];
  private catHover = 0;
  private petAccum = 0;
  private petSparkCd = 0;
  private hearthBoost = 0;
  private hearthHover = 0;
  private treeGlow = 0;
  private letterHover = 0;
  /** Vật trong phòng đang rê chuột (chỉ chuột máy tính), memory.ts báo từ nút của vật. */
  private roomHover: SpotId | null = null;
  /** Mức sáng 0..1 của từng vật, đuổi theo roomHover cho mượt. */
  private roomHoverAmt: Partial<Record<SpotId, number>> = {};
  private roomSparkCd = 0;
  /** Ô ảnh trên dây đang nằm dưới con trỏ (0..3), -1 là không có. */
  private lineSlot = -1;
  private lineSlotAmt = [0, 0, 0, 0];
  private lineSlotBoxes: SlotBox[] = [];
  private pawFlip = 1;
  private lastScene = -1;
  /** Tiến độ đoạn chuyển cảnh 1→2 (0..1), -1 khi không ở đoạn đó. Lá thư bay xuyên qua đường cắt. */
  private crossing = -1;
  private auroraLevel = 0.42;
  private auroraTarget = 0.42;
  private letterPos = { x: 0, y: 0, visible: false };
  private robin: RobinState = { x: 0, y: 0, vx: 0, vy: 0, dir: -1, flying: 0, branchIdx: 1, branchS: 0.58 };
  private robinSeen = new Set<number>();
  private _hovering = false;
  private calmNow = false;
  private lastProject: ProjectFn = (_s, u, v) => ({ x: u * this.w, y: v * this.h, scale: 1 });

  /** Vật thể tương tác bám ĐÚNG tọa độ (u,v) của tranh nền — không dán hộp quà thừa lơ lửng. */
  private props: SceneProp[] = [
    // Cảnh 1: Hòm thư đỏ & kiện quà gốc trong tranh
    { id: 's1-mailbox', scene: 0, kind: 'hotspot', u: 0.508, v: 0.68, port: { u: 0.4, v: 0.645 }, size: 54, label: 'Hòm thư đêm Noel', sound: 'bell', anim: 0, hover: 0 },
    { id: 's1-crates', scene: 0, kind: 'hotspot', u: 0.83, v: 0.72, port: { u: 0.73, v: 0.665 }, size: 78, label: 'Kiện quà gửi bạn phương xa!', sound: 'giftOpen', anim: 0, hover: 0 },
    // Cảnh 2: Người tuyết đứng trên nền tuyết trái + biển gỗ chỉ đường gốc bên phải
    { id: 's2-snowman', scene: 1, kind: 'actor', u: 0, v: 0, size: 100, label: 'Hí hí~ cố lên Bông ơi!', sound: 'bell', anim: 0, hover: 0 },
    { id: 's2-sign', scene: 1, kind: 'hotspot', layer: 'mid', u: 0.825, v: 0.54, port: { u: 0.8, v: 0.56 }, size: 68, label: 'Lối về nhà ấm →', sound: 'snowShake', anim: 0, hover: 0 },
    // Cảnh 3: Cú tuyết trên cành (hình trong sân khấu) + chùm chuông vàng treo trên nhánh thông trái
    { id: 's3-owl', scene: 2, kind: 'actor', u: 0, v: 0, size: 100, label: 'Hú~ Bông đi cẩn thận nhé!', sound: 'snowShake', anim: 0, hover: 0 },
    { id: 's3-bells', scene: 2, kind: 'bells', u: 0.23, v: 0.31, port: { u: 0.3, v: 0.3 }, size: 66, label: 'Leng keng~', sound: 'bell', anim: 0, hover: 0 },
    // Cảnh 4: Đèn bão gốc trên cầu tàu trái
    { id: 's4-docklamp', scene: 3, kind: 'hotspot', u: 0.27, v: 0.68, port: { u: 0.23, v: 0.54 }, size: 58, label: 'Hơi ấm ven hồ băng', sound: 'lantern', anim: 0, hover: 0 },
    // Cảnh 5: Gian quà gốc bên trái + cây thông gốc bên phải
    { id: 's5-stall', scene: 4, kind: 'hotspot', u: 0.22, v: 0.74, port: { u: 0.2, v: 0.62 }, size: 80, label: 'Quà nhỏ chợ Noel!', sound: 'giftOpen', anim: 0, hover: 0 },
    { id: 's5-tree', scene: 4, kind: 'hotspot', u: 0.89, v: 0.69, port: { u: 0.73, v: 0.57 }, size: 78, label: 'Cây thông lấp lánh!', sound: 'bell', anim: 0, hover: 0 },
    // Cảnh 6: 2 cụm hộp quà màu nước gốc hai bên thềm cửa
    { id: 's6-gifts-l', scene: 5, kind: 'hotspot', u: 0.19, v: 0.78, port: { u: 0.2, v: 0.68 }, size: 78, label: 'Món quà trước thềm!', sound: 'giftOpen', burstKind: 'heart', anim: 0, hover: 0 },
    { id: 's6-gifts-r', scene: 5, kind: 'hotspot', u: 0.83, v: 0.78, port: { u: 0.74, v: 0.68 }, size: 78, label: 'Mở hộp quà đêm Noel!', sound: 'giftOpen', burstKind: 'spark', anim: 0, hover: 0 },
    // Cảnh 7: hai hộp quà vẽ sẵn dưới cây. Các vật khác của phòng có nút riêng trong memory.ts.
    { id: 's7-gift-l', scene: 6, kind: 'hotspot', u: 0.14, v: 0.82, port: { u: 0.1, v: 0.75 }, size: 60, label: 'Thật nhiều tiếng cười nhé {ten}!', sound: 'giftOpen', burstKind: 'spark', anim: 0, hover: 0 },
    { id: 's7-gift-r', scene: 6, kind: 'hotspot', u: 0.252, v: 0.82, port: { u: 0.225, v: 0.735 }, size: 60, label: 'Ngủ ngon và luôn được yêu thương!', sound: 'giftOpen', burstKind: 'heart', anim: 0, hover: 0 },
  ];

  constructor(
    private canvas: HTMLCanvasElement,
    private sound: SoundEngine,
    private giftName: string,
    private onOpenLetter: () => void,
    private actors: ActorHost,
  ) {
    this.g = canvas.getContext('2d')!;
    this.auroraCanvas.width = 144;
    this.auroraCanvas.height = 80;
    this.auroraCtx = this.auroraCanvas.getContext('2d');
    const r = seeded(91);
    this.winSnow = Array.from({ length: 34 }, () => ({
      x: r(),
      y: r(),
      r: 1.2 + r() * 1.9,
      speed: 0.14 + r() * 0.16,
      drift: r() * 6.28,
    }));
  }

  /** soft: chỉ chiều cao đổi chút ít (thanh địa chỉ điện thoại), giữ nguyên tuyết, lá và chim đang bay. */
  resize(w: number, h: number, soft = false) {
    // Điện thoại và máy tính bảng cảm ứng (iPad, tablet) vẽ ở tỉ lệ 1,5 như cảnh 3D: ít hơn 44% điểm ảnh, nhìn vẫn nét.
    const compact = isCompactDevice(w, h);
    this.compact = compact;
    const dpr = Math.min(devicePixelRatio, compact ? 1.5 : 2);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.g.imageSmoothingQuality = compact ? 'medium' : 'high';
    if (!soft) this.scatter(w, h, compact);
    // Cành thông viền gọn hai góc trên để không đè lên lời kể giữa trời.
    const len = Math.min(w, h) * (compact ? 0.34 : 0.31);
    const sway = (i: number) => ({ bend: (soft && this.branches[i]?.bend) || 0, vel: (soft && this.branches[i]?.vel) || 0 });
    this.branches = [
      { x: -12, y: h * 0.045, dir: 1, angle: 0.24, len, ...sway(0), seed: 7 },
      { x: w + 12, y: h * 0.085, dir: -1, angle: 0.3, len: len * 0.85, ...sway(1), seed: 9 },
      { x: -12, y: h * 0.96, dir: 1, angle: -0.22, len: len * 0.65, ...sway(2), seed: 11 },
    ];
    if (!soft || !this.robin.flying) this.resetRobin(Math.max(0, this.lastScene));
  }

  private scatter(w: number, h: number, small: boolean) {
    const r = seeded(5);
    const flake = (): Flake => ({ x: r() * w, y: r() * h, r: 1 + r() * 2.6, vx: 0, vy: 0, fall: 18 + r() * 40 });
    this.snow = Array.from({ length: small ? 110 : 230 }, flake);
    this.leaves = Array.from({ length: small ? 12 : 22 }, (_, i) => ({
      ...flake(), r: 6 + r() * 6, a: r() * 6.3, spin: (r() - 0.5) * 2, color: ['#2f6b47', '#3f8257', '#8a5a2b'][i % 3],
    }));
  }

  get hovering() {
    return this._hovering;
  }

  get allLit() {
    return this.lit.every(Boolean);
  }

  get litCount() {
    return this.lit.filter(Boolean).length;
  }

  get lanternTotal() {
    return this.lit.length;
  }

  get collectedCount() {
    let n = 0;
    for (let i = 0; i < 5; i++) if (this.sceneDone(i)) n++;
    return n;
  }

  sceneDone(index: number): boolean {
    if (index === 4) return this.allLit;
    return Boolean(this.interacted[index]);
  }

  private fmt(text: string) {
    return text.replace(/\{ten\}/g, () => this.giftName);
  }

  /** Ngón tay đặt lên Bông: vuốt hướng nào cũng là nựng, không sang cảnh. */
  overCat(x: number, y: number) {
    const cb = this.cat.bounds;
    return Math.hypot(x - cb.x, y - cb.y) < cb.r * 1.2;
  }

  private emit(x: number, y: number, kind: FloatNote['kind'], text?: string) {
    // Chạm dồn dập trên điện thoại: giữ số chữ/hạt bay lên có hạn để khung hình không bị giật.
    if (this.notes.length >= 48) {
      const spare = this.notes.findIndex((n) => n.kind !== 'text');
      this.notes.splice(spare < 0 ? 0 : spare, 1);
    }
    this.notes.push({
      x: clamp(x + (Math.random() - 0.5) * 14, 96, this.w - 96),
      y,
      vy: -(24 + Math.random() * 18),
      age: 0,
      life: kind === 'text' ? 2.1 : kind === 'sleep' ? 1.8 : 1.2,
      kind,
      text: text ? this.fmt(text) : undefined,
    });
  }

  private burst(x: number, y: number, kind: 'heart' | 'spark', count: number) {
    for (let i = 0; i < count; i++) this.emit(x + (Math.random() - 0.5) * 44, y + (Math.random() - 0.5) * 20, kind);
  }

  /** Tính đúng tọa độ điểm đậu trên cành thông đang uốn (chân chim bám chặt vào cành, không bao giờ bay lơ lửng). */
  private branchPoint(idx: number, s: number, t: number) {
    const b = this.branches[idx];
    if (!b) return { x: this.w * 0.85, y: this.h * 0.16 };
    const width = b.len * 1.15;
    const sway = b.bend + Math.sin(t * 1.1 + b.seed) * 0.02;
    const lx = s * width;
    const ly = sway * 1.4 * s * s * width;
    const a = b.angle * 0.4;
    const rx = lx * Math.cos(a) - ly * Math.sin(a);
    const ry = lx * Math.sin(a) + ly * Math.cos(a);
    return { x: b.x + b.dir * rx, y: b.y + ry };
  }

  private propScreen(p: SceneProp) {
    if (p.kind === 'actor') {
      const box = this.actors.actorBox(p.id);
      // cy: giữa thân, r: bán kính chạm, top: đỉnh đầu (nơi hiện lời thoại).
      return box
        ? { x: box.x, y: box.y, scale: box.h / p.size, cy: box.y - box.h * 0.5, r: Math.max(30, box.h * 0.56), top: box.y - box.h * 1.06 }
        : { x: -1e4, y: -1e4, scale: 1, cy: -1e4, r: 0, top: -1e4 };
    }
    const portrait = this.actors.portraitArt(p.scene);
    const pt = portrait ? this.lastProject(p.scene, p.port?.u ?? p.u, p.port?.v ?? p.v, 'scene') : this.lastProject(p.scene, p.u, p.v, p.layer);
    const scale = clamp(pt.scale, 0.58, 1.35);
    return { x: pt.x, y: pt.y, scale, cy: pt.y, r: p.size * 0.72 * scale, top: pt.y - 26 };
  }

  /** Cho chế độ ?edit: các điểm chạm vẽ ở lớp hiệu ứng (vật trong sân khấu do Stage lo). */
  editProps() {
    return this.props.filter((p) => p.kind !== 'actor').map((p) => {
      const port = () => this.actors.portraitArt(p.scene);
      return {
        id: p.id,
        scene: p.scene,
        get: () => (port() ? { layer: 'scene' as LayerName, u: p.port?.u ?? p.u, v: p.port?.v ?? p.v, h: p.size / 720 } : { layer: p.layer ?? 'scene', u: p.u, v: p.v, h: p.size / 720 }),
        set: (g: { layer: LayerName; u: number; v: number; h: number }) => {
          p.size = Math.round(g.h * 720);
          if (port()) p.port = { u: g.u, v: g.v };
          else Object.assign(p, { layer: g.layer, u: g.u, v: g.v });
        },
      };
    });
  }

  private playPropSound(p: SceneProp) {
    if (p.sound === 'giftOpen') this.sound.giftOpen();
    else if (p.sound === 'bell') this.sound.bell();
    else if (p.sound === 'lantern') this.sound.lantern(2);
    else this.sound.snowShake();
  }

  private triggerProp(p: SceneProp) {
    const pt = this.propScreen(p);
    p.anim = 1;
    p.seen = true;
    if (p.scene === 6) this.interacted[6] = true;
    this.playPropSound(p);
    this.emit(pt.x, pt.top, 'text', p.label);
    this.burst(pt.x, pt.cy - 8, p.burstKind ?? 'spark', 8);
    if (!this.calmNow) this.propPops(p, pt.x, pt.cy, pt.scale);
    if (p.kind === 'actor') this.actors.tapActor(p.id);
    if (p.id === 's2-snowman') {
      this.snow.slice(0, 18).forEach((f) => {
        f.x = pt.x + (Math.random() - 0.5) * 60;
        f.y = pt.cy + (Math.random() - 0.5) * 30;
        f.vx = (Math.random() - 0.5) * 110;
        f.vy = -(30 + Math.random() * 80);
      });
    }
  }

  private pop(id: SheetId, x: number, y: number, size: number, delay = 0, life = 0.9) {
    this.pops.push({ id, x, y, size, age: 0, delay, life });
    if (this.pops.length > 40) this.pops.shift();
  }

  /** Hiệu ứng đi kèm khi chạm vào một vật trong cảnh. */
  private propPops(p: SceneProp, x: number, y: number, s: number) {
    if (p.id === 's1-mailbox') {
      for (let i = 0; i < 2; i++) {
        this.flyers.push({ x, y: y - 22 * s, vx: (i ? 1 : -1) * (36 + Math.random() * 30), vy: -(150 + Math.random() * 60), age: 0, delay: i * 0.16, life: 1.7, size: 78 * s, seed: Math.random() * 7 });
      }
      this.pop('fx-sparkle', x, y - 36 * s, 96 * s, 0, 0.7);
    } else if (p.id === 's5-tree') {
      const tall = 190 * s;
      for (let i = 0; i < 7; i++) this.pop('fx-sparkle', x + (Math.random() - 0.5) * 36 * s * (1 - i / 8), y - (i / 6) * tall, 86 * s, i * 0.085, 0.8);
    } else if (p.sound === 'giftOpen') {
      this.pop('fx-confetti', x, y - 30 * s, 250 * s, 0, 1.2);
      for (let i = 0; i < 3; i++) this.pop('fx-sparkle', x + (Math.random() - 0.5) * 70 * s, y - (30 + Math.random() * 50) * s, 90 * s, 0.1 + i * 0.14, 0.75);
      if (p.id === 's5-stall') this.pop('fx-steam', x + 18 * s, y - 56 * s, 150 * s, 0.2, 1.7);
    } else if (p.sound === 'lantern') {
      for (let i = 0; i < 3; i++) this.pop('fx-sparkle', x + (Math.random() - 0.5) * 50 * s, y - (10 + Math.random() * 44) * s, 84 * s, i * 0.12, 0.75);
    } else if (p.sound === 'snowShake') {
      this.pop('fx-snowpuff', x, y - 10 * s, 84 * s, 0, 0.9);
    }
  }

  private drawPops(dt: number, calm: boolean) {
    const g = this.g;
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const q = this.pops[i];
      q.age += dt;
      const k = (q.age - q.delay) / q.life;
      if (k >= 1) { this.pops.splice(i, 1); continue; }
      if (k < 0 || calm) continue;
      const cell = q.size;
      // Đặt chính giữa ô tại (x, y). Cuối đoạn mờ dần.
      const alpha = k > 0.78 ? (1 - k) / 0.22 : 1;
      drawCell(g, q.id, Math.min(6, Math.floor(k * 7)), q.x, q.y + cell * (this.sheetFoot(q.id) - 0.5), cell, 1, alpha);
    }
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.age += dt;
      const a = f.age - f.delay;
      if (a >= f.life) { this.flyers.splice(i, 1); continue; }
      if (a < 0 || calm) continue;
      const x = f.x + f.vx * a + Math.sin(a * 5 + f.seed) * 10;
      const y = f.y + f.vy * a + 120 * a * a;
      const alpha = a > f.life * 0.7 ? (f.life - a) / (f.life * 0.3) : 1;
      drawCell(g, 'letter', Math.floor(a * 9 + f.seed) % 7, x, y + f.size * 0.22, f.size, 1, alpha);
    }
  }

  private sheetFoot(id: SheetId) {
    return { 'fx-sparkle': 0.624, 'fx-snowpuff': 0.75, 'fx-steam': 0.999, 'fx-confetti': 0.703 }[id as 'fx-sparkle'] ?? 0.5;
  }

  private petCat(scene: number, fromStroke: boolean) {
    const cb = this.cat.bounds;
    this.catHappy = 1;
    if (!fromStroke && !this.calmNow) {
      this.catReact = 0;
      if (scene !== ROOM_SCENE) this.pop('fx-snowpuff', cb.x, cb.y + cb.r * 0.82, cb.r * 1.5, 0.62, 0.8);
    }
    if (fromStroke) this.sound.purr();
    else this.sound.meow();

    if (scene === 0) {
      const first = !this.interacted[0];
      this.interacted[0] = true;
      if (first) this.sound.bell(0.75);
      this.emit(cb.x, cb.y - cb.r * 0.78, 'text', first ? `✦ ${SCENES[0].keepsake!.name}` : fromStroke ? 'gừ~' : 'meo~');
      this.burst(cb.x, cb.y - cb.r * 0.35, fromStroke ? 'heart' : 'spark', 6);
    } else if (scene === 5) {
      this.interacted[5] = true;
      this.emit(cb.x, cb.y - cb.r * 0.8, 'text', 'gừ~');
      this.burst(cb.x, cb.y - cb.r * 0.4, 'heart', 5);
    } else if (scene === 6) {
      this.interacted[6] = true;
      this.hearthBoost = Math.max(this.hearthBoost, 0.75);
      this.emit(cb.x, cb.y - cb.r * 0.72, 'text', 'Giáng Sinh vui vẻ nhé {ten}~');
      this.burst(cb.x, cb.y - cb.r * 0.32, 'heart', 6);
    } else {
      this.emit(cb.x, cb.y - cb.r * 0.78, 'text', fromStroke ? 'gừ~' : 'meo~');
      this.burst(cb.x, cb.y - cb.r * 0.38, 'heart', 4);
    }
  }

  private resetRobin(scene: number) {
    const branchIdx = scene === 1 ? 0 : 1;
    const branchS = scene === 1 ? 0.52 : 0.55;
    const pt = this.branchPoint(branchIdx, branchS, 0);
    this.robin = {
      x: pt.x,
      y: pt.y - 12,
      vx: 0,
      vy: 0,
      dir: branchIdx === 0 ? 1 : -1,
      flying: 0,
      branchIdx,
      branchS,
    };
  }

  private wakeRobin() {
    if (this.robin.flying > 0.35) return;
    if (this.lastScene >= 0) this.robinSeen.add(this.lastScene);
    this.robin.flying = 2.6;
    const goRight = this.robin.x < this.w * 0.5;
    this.robin.dir = goRight ? 1 : -1;
    this.robin.vx = this.robin.dir * clamp(this.w * 0.16, 110, 220);
    this.robin.vy = -38;
    this.sound.robin();
    this.burst(this.robin.x, this.robin.y, 'spark', 5);
  }

  tap(x: number, y: number, frame: Frame) {
    if (frame.kind === 'intro' || frame.kind === 'outro') return;
    const scene = frame.kind === 'move' && frame.t > 0.5 ? frame.b : frame.a;
    const cb = this.cat.bounds;
    const hitCat = Math.hypot(x - cb.x, y - cb.y) < cb.r * 1.3;
    const hitLetter = this.letterPos.visible && Math.hypot(x - this.letterPos.x, y - this.letterPos.y) < 76;
    const hasRobin = scene === 0 || scene === 1 || scene === 5;
    const hitRobin = hasRobin && Math.hypot(x - this.robin.x, y - this.robin.y) < 56;

    if (hitRobin) { this.wakeRobin(); return; }

    // Cảnh 7: Bấm trực tiếp vào tấm thiệp nằm cạnh Bông trên thảm để mở thẳng thiệp chúc mừng!
    if (scene === 6 && hitLetter) {
      this.interacted[6] = true;
      this.onOpenLetter();
      return;
    }

    // Kiểm tra bấm vào vật thể tương tác (tất đỏ, hộp quà gốc, người tuyết, chuông, cây thông...).
    for (const p of this.props) {
      if (p.scene !== scene) continue;
      const pt = this.propScreen(p);
      if (Math.hypot(x - pt.x, y - pt.cy) < pt.r) {
        this.triggerProp(p);
        return;
      }
    }

    if (hitCat) this.petCat(scene, false);

    if (scene === 0 && hitLetter && !hitCat) {
      const first = !this.interacted[0];
      this.interacted[0] = true;
      this.sound.bell();
      this.emit(this.letterPos.x, this.letterPos.y - 24, 'text', first ? `✦ ${SCENES[0].keepsake!.name}` : 'meo~');
      this.burst(this.letterPos.x, this.letterPos.y, 'spark', 7);
    } else if (scene === 1 && !hitCat) {
      const first = !this.interacted[1];
      this.interacted[1] = true;
      this.sound.snowShake();
      if (first) this.sound.bell(0.75);
      const fx = this.letterPos.visible ? this.letterPos.x : x;
      const fy = this.letterPos.visible ? this.letterPos.y : y;
      if (first) this.emit(fx, fy - 24, 'text', `✦ ${SCENES[1].keepsake!.name}`);
      this.burst(fx, fy, 'spark', 8);
    } else if (scene === 2) {
      const first = !this.interacted[2];
      this.interacted[2] = true;
      this.sound.firefly();
      for (let i = 0; i < 9; i++) {
        const ang = (Math.PI * 2 * i) / 9 + Math.random() * 0.4;
        const rad = 36 + Math.random() * 95;
        this.swarm.push({
          x,
          y,
          tx: cb.x + Math.cos(ang) * rad,
          ty: cb.y - 24 + Math.sin(ang) * rad * 0.6,
          phase: Math.random() * 6.28,
          size: 2.2 + Math.random() * 2,
        });
      }
      if (this.swarm.length > 36) this.swarm.splice(0, this.swarm.length - 36);
      if (first) this.emit(cb.x, cb.y - cb.r * 0.8, 'text', `✦ ${SCENES[2].keepsake!.name}`);
      this.burst(x, y, 'spark', 6);
    } else if (scene === 3 && !hitCat) {
      const first = !this.interacted[3];
      this.interacted[3] = true;
      this.auroraTarget = 1;
      this.sound.aurora();
      if (first) this.emit(x, Math.min(y, this.h * 0.45), 'text', `✦ ${SCENES[3].keepsake!.name}`);
      this.burst(x, Math.min(y, this.h * 0.45), 'spark', 9);
    } else if (scene === 4) {
      let litIdx = -1;
      this.lanternSpots().forEach((s, i) => {
        if (Math.hypot(x - s.x, y - s.y) < s.r * 2.2) {
          this.lanternVel[i] += (x < s.x ? 1 : -1) * 2.1;
          if (!this.lit[i]) {
            this.lit[i] = true;
            litIdx = i;
            this.emit(s.x, s.y - s.r * 1.15, 'text', LANTERN_WISHES[i]);
            this.burst(s.x, s.y, 'spark', 6);
          } else {
            this.sound.lantern(i, false);
          }
        }
      });
      if (litIdx >= 0) {
        this.sound.lantern(litIdx, this.allLit);
        if (this.allLit) {
          this.interacted[4] = true;
          this.emit(cb.x, cb.y - cb.r * 0.82, 'text', `✦ ${SCENES[4].keepsake!.name}`);
        }
      }
    } else if (scene === 5 && hitLetter && !hitCat) {
      this.interacted[5] = true;
      this.sound.bell(0.8);
      this.emit(this.letterPos.x, this.letterPos.y - 24, 'text', 'gừ~');
      this.burst(this.letterPos.x, this.letterPos.y, 'heart', 5);
    } else if (scene === 6 && !hitCat) {
      // Bấm vào lò sưởi ở Cảnh 7
      const hearth = this.hearthAt();
      if (Math.hypot(x - hearth.x, y - hearth.y + hearth.h * 0.4) < hearth.h * 0.95) {
        this.interacted[6] = true;
        this.hearthBoost = 1;
        this.sound.hearth();
        this.emit(hearth.x, hearth.y - 54, 'text', 'Lò sưởi bùng ấm quá~');
        this.burst(hearth.x, hearth.y - 10, 'spark', 8);
        for (let i = 0; i < 12; i++) this.spawnEmber(true);
      }
    }

    if (scene < 6) {
      for (const b of this.branches) {
        const along = (x - b.x) * b.dir;
        const midY = b.y + Math.sin(b.angle) * along;
        if (along > 0 && along < b.len && Math.abs(y - midY) < 60) {
          b.vel += 3.2;
          this.sound.snowShake();
          if (!this.calmNow) this.pop('fx-snowpuff', x, y, 110, 0, 0.8);
          if (hasRobin && this.branches[this.robin.branchIdx] === b) this.wakeRobin();
          this.snow.slice(0, 40).forEach((f) => {
            f.x = x + (Math.random() - 0.5) * 80;
            f.y = y + (Math.random() - 0.5) * 30;
            f.vy = Math.random() * 90;
            f.vx = (Math.random() - 0.5) * 90;
          });
        }
      }
    }
  }

  private ropeY(x: number): number {
    const u = clamp(x / this.w, 0, 1);
    const sag = 4 * u * (1 - u);
    return this.h * (0.17 + sag * 0.13);
  }

  /** Vị trí năm đèn lồng theo uv màn hình (gốc dưới trái), cho cú chuyển cảnh nở ra từ đèn. */
  lanternUV(): [number, number][] {
    return this.lanternSpots().map((s) => [s.x / this.w, 1 - s.y / this.h]);
  }

  private lanternSpots() {
    const r = clamp(this.w * 0.027, 15, 31);
    const height = r * 5.6;
    const drop = height * 0.465;
    return [0.14, 0.32, 0.5, 0.68, 0.86].map((fx) => {
      const x = this.w * fx;
      const knotY = this.ropeY(x);
      return { x, knotY, y: knotY + drop, r, height };
    });
  }

  private get room() {
    return this.actors.room;
  }

  /** Chân ngọn lửa trên màn hình và chiều cao lửa tính bằng px. */
  private hearthAt() {
    const { fire } = this.room;
    const pt = this.lastProject(ROOM_SCENE, fire.u, fire.v);
    return { x: pt.x, y: pt.y, h: fire.h * 720 * pt.scale };
  }

  setLinePhoto(slot: number, photo: HTMLCanvasElement | null) {
    this.linePhotos[slot] = photo;
  }

  /** Phần nhìn và tiếng động khi chạm một vật trong phòng (memory.ts gọi từ nút của vật đó). */
  touchRoom(id: SpotId) {
    const area = this.room.spots[id];
    const pt = this.lastProject(ROOM_SCENE, area.u, area.v);
    const size = area.h * 720 * pt.scale;
    this.interacted[ROOM_SCENE] = true;
    if (id === 'cat') { this.petCat(ROOM_SCENE, false); return; }
    if (id === 'tree') { this.treeGlow = 1; this.sound.bell(); }
    else if (id === 'line') { this.lineTap = 0; this.sound.snowShake(); }
    else if (id === 'stocking') this.sound.bell(0.7);
    else if (id === 'globe') this.sound.firefly();
    else if (id === 'cocoa') this.sound.hearth();
    else if (id === 'trunk') this.sound.giftOpen();
    if (id === 'globe' || id === 'trunk' || id === 'gramophone') this.actors.tapActor(`s7-${id}`);
    if (this.calmNow) return;
    if (id === 'tree') {
      for (let i = 0; i < 7; i++) this.pop('fx-sparkle', pt.x + (Math.random() - 0.5) * size * 0.4 * (1 - i / 8), pt.y + size * (0.42 - i * 0.14), 90, i * 0.08, 0.8);
    } else if (id === 'trunk') {
      this.pop('fx-confetti', pt.x, pt.y - size * 0.6, 220, 0.2, 1.2);
    } else if (id !== 'line') {
      this.pop('fx-sparkle', pt.x, pt.y - size * 0.3, 90, 0, 0.7);
    }
  }

  /** Nốt nhạc bay ra khỏi loa máy hát. */
  tuneNote() {
    const area = this.room.spots.gramophone;
    const pt = this.lastProject(ROOM_SCENE, area.u - 0.02, area.v - area.h * 0.45);
    if (!this.calmNow) this.emit(pt.x, pt.y, 'tune');
  }

  stopGramophone() {
    this.actors.tapActor('s7-gramophone', false);
  }

  /** Rê chuột vào hoặc rời một vật trong phòng (null là không còn vật nào). Chỉ phần nhìn: không đếm kỷ niệm, không phát tiếng. */
  hoverRoom(id: SpotId | null) {
    if (id === this.roomHover) return;
    const was = this.roomHover;
    this.roomHover = id;
    if (was && ROOM_ACTORS.has(was)) this.actors.hoverActor(`s7-${was}`, false);
    if (id && ROOM_ACTORS.has(id)) this.actors.hoverActor(`s7-${id}`, true);
    if (id !== 'line') this.lineSlot = -1;
  }

  /** Ô ảnh trên dây đang rê chuột (0..3), -1 khi không rê vào tấm nào. */
  get hoveredLineSlot() {
    return this.lineSlot;
  }

  /** Tâm, cỡ và độ nghiêng của một ô ảnh trên dây theo px màn hình, để lớp xem trước đặt cạnh đúng tấm ảnh. */
  lineSlotBox(slot: number): Readonly<SlotBox> | null {
    return this.lineSlotBoxes[slot] ?? null;
  }

  /** Ô ảnh nằm dưới con trỏ: đổi con trỏ về hệ trục nghiêng của từng ô rồi so với nửa cạnh. */
  private pickLineSlot(pointer: Pointer) {
    if (!pointer.active) return -1;
    for (const [i, b] of this.lineSlotBoxes.entries()) {
      const a = (-b.deg * Math.PI) / 180;
      const dx = pointer.x - b.x;
      const dy = pointer.y - b.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a);
      const ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) < b.w * 0.62 && Math.abs(ly) < b.h * 0.75) return i;
    }
    return -1;
  }

  /** Mỗi khung hình ở phòng kỷ niệm: cập nhật mức sáng và thả vài hạt nhỏ quanh vật đang rê chuột. */
  private roomHoverTick(pointer: Pointer, dt: number, calm: boolean) {
    // Chế độ yên tĩnh: đổi trạng thái ngay, không có chuyển động.
    const k = calm ? 1 : Math.min(1, dt * 8);
    for (const id of Object.keys(this.room.spots) as SpotId[]) {
      const cur = this.roomHoverAmt[id] ?? 0;
      this.roomHoverAmt[id] = cur + ((this.roomHover === id ? 1 : 0) - cur) * k;
    }
    this.lineSlot = this.roomHover === 'line' ? this.pickLineSlot(pointer) : -1;
    this.lineSlotAmt = this.lineSlotAmt.map((v, i) => v + ((this.lineSlot === i ? 1 : 0) - v) * k);
    this.roomSparkCd = Math.max(0, this.roomSparkCd - dt);
    const id = this.roomHover;
    if (!id) return;
    this._hovering = true;
    if (calm || this.roomSparkCd > 0) return;
    const area = this.room.spots[id];
    const pt = this.lastProject(ROOM_SCENE, area.u, area.v);
    const tall = 720 * pt.scale;
    const [w, h] = [area.w * tall, area.h * tall];
    const jitter = (s: number) => (Math.random() - 0.5) * s;
    const spark = 64 * Math.min(1.2, pt.scale);
    if (id === 'tree') {
      // Đèn trên cây lóe lên lần lượt, đúng chỗ bóng đèn vẽ trong tranh.
      const [u, v] = this.room.bulbs[Math.floor(Math.random() * this.room.bulbs.length)];
      const b = this.lastProject(ROOM_SCENE, u, v);
      this.pop('fx-sparkle', b.x, b.y, 54 * Math.min(1.1, b.scale), 0, 0.7);
      this.roomSparkCd = 0.2;
    } else if (id === 'stocking' || id === 'globe') {
      this.pop('fx-sparkle', pt.x + jitter(w * 0.6), pt.y + jitter(h * 0.5), spark, 0, 0.7);
      this.roomSparkCd = 0.55;
    } else if (id === 'trunk') {
      // Ánh vàng lọt ra khe nắp rương.
      this.pop('fx-sparkle', pt.x + jitter(w * 0.5), pt.y - h * 0.32, spark, 0, 0.7);
      this.roomSparkCd = 0.45;
    } else if (id === 'gramophone') {
      this.tuneNote();
      this.roomSparkCd = 0.85;
    } else if (id === 'cat') {
      this.emit(pt.x + w * 0.18, pt.y - h * 0.55, 'sleep', Math.random() < 0.5 ? 'z' : 'Z');
      this.roomSparkCd = 1.1;
    } else {
      this.roomSparkCd = 0.5;
    }
  }

  /** Quầng sáng ấm quanh vật đang rê chuột. */
  private drawRoomGlow(t: number, calm: boolean) {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const id of ROOM_GLOW) {
      const a = this.roomHoverAmt[id] ?? 0;
      if (a < 0.02) continue;
      const area = this.room.spots[id];
      const pt = this.lastProject(ROOM_SCENE, area.u, area.v);
      const tall = 720 * pt.scale;
      const cy = pt.y - (id === 'trunk' ? area.h * tall * 0.2 : 0);
      const r = Math.max(area.w, area.h) * tall * 0.62;
      const pulse = calm ? 1 : 0.88 + 0.12 * Math.sin(t * 3.1);
      drawGlow(g, GLOW_WARM, pt.x, cy, r, 0.44 * a * pulse);
    }
    g.restore();
  }

  wakeCat() {
    this.catWake = 0;
  }

  celebrate() {
    this.sound.lantern(4, true);
    if (!this.calmNow) for (let i = 0; i < 4; i++) this.pop('fx-confetti', this.w * (0.2 + i * 0.2), this.h * (i % 2 ? 0.34 : 0.46), 280, i * 0.16, 1.4);
  }

  /** Dây ảnh: bốn ảnh vẽ trước, khung polaroid đã đục lỗ vẽ đè lên sau. */
  private drawPhotoLine(t: number, calm: boolean) {
    const { line } = this.room;
    const g = this.g;
    const pt = this.lastProject(ROOM_SCENE, line.u, line.v);
    const cell = line.cell * 720 * pt.scale;
    const w = cell * SHEETS['polaroid-line'].aspect;
    const swinging = this.lineTap >= 0 && this.lineTap < 1.6;
    const frame = calm ? 0 : swinging ? [1, 5, 2, 5][Math.floor(this.lineTap * 6) % 4] : [0, 1, 0, 2][Math.floor(t * 1.1) % 4];
    const rope = SHEETS['polaroid-line'].feet[frame];
    this.lineSlotBoxes = LINE_SLOTS[frame].map(([x, y, pw, ph, deg], i) => {
      const box: SlotBox = { x: pt.x + (x - 0.5) * w, y: pt.y + (y - rope) * cell, w: pw * cell * 1.08, h: ph * cell * 1.08, deg };
      g.save();
      g.translate(box.x, box.y);
      g.rotate((deg * Math.PI) / 180);
      const photo = this.linePhotos[i];
      if (photo) g.drawImage(photo, -box.w / 2, -box.h / 2, box.w, box.h);
      else { g.fillStyle = '#d8c9a8'; g.fillRect(-box.w / 2, -box.h / 2, box.w, box.h); }
      g.restore();
      return box;
    });
    drawCell(g, 'polaroid-line', frame, pt.x, pt.y, cell);
    // Tấm đang rê chuột nhấc khỏi dây: to hơn, bớt nghiêng, có viền giấy và bóng đổ, vẽ đè lên khung.
    this.lineSlotBoxes.forEach((box, i) => {
      const a = this.lineSlotAmt[i];
      const photo = this.linePhotos[i];
      if (a < 0.02 || !photo) return;
      const s = 1 + 0.14 * a;
      const [pw, ph] = [box.w * s, box.h * s];
      const pad = pw * 0.08;
      g.save();
      g.globalAlpha *= Math.min(1, a * 1.6);
      g.translate(box.x, box.y - (calm ? 0 : 7 * a));
      g.rotate((box.deg * (1 - 0.5 * a) * Math.PI) / 180);
      g.shadowColor = 'rgba(40,24,12,0.35)';
      g.shadowBlur = 14 * a;
      g.shadowOffsetY = 6 * a;
      g.fillStyle = '#fbf6ea';
      g.fillRect(-pw / 2 - pad, -ph / 2 - pad, pw + pad * 2, ph + pad * 3.2);
      g.shadowColor = 'transparent';
      g.drawImage(photo, -pw / 2, -ph / 2, pw, ph);
      g.restore();
    });
  }

  private spawnEmber(boost = false) {
    const hearth = this.hearthAt();
    this.embers.push({
      x: hearth.x + (Math.random() - 0.5) * 0.7 * hearth.h,
      y: hearth.y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * (boost ? 38 : 18),
      vy: -(28 + Math.random() * (boost ? 55 : 28)),
      r: 1.5 + Math.random() * 2.4,
      age: 0,
      life: 1.2 + Math.random() * 1.1,
    });
  }

  private push(o: Flake, p: Pointer, dt: number, strength: number) {
    if (!p.active) return;
    const dx = o.x - p.x;
    const dy = o.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 130 || d === 0) return;
    const k = (1 - d / 130) * strength;
    o.vx += (p.vx * 2.4 + (dx / d) * 220) * k * dt;
    o.vy += (p.vy * 2.4 + (dy / d) * 220) * k * dt;
  }

  private drift(o: Flake, t: number, dt: number) {
    o.vx *= 1 - 1.8 * dt;
    o.vy *= 1 - 1.8 * dt;
    o.x += (o.vx + Math.sin(t + o.y * 0.02) * 12) * dt;
    o.y += (o.vy + o.fall) * dt;
    if (o.y > this.h + 12) { o.y = -12; o.x = Math.random() * this.w; }
    if (o.x > this.w + 12) o.x = -12;
    if (o.x < -12) o.x = this.w + 12;
  }

  draw(frame: Frame, p: number, pointer: Pointer, t: number, dt: number, calm: boolean, project: ProjectFn) {
    this.lastProject = project;
    this.slow = dt > 0.025 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow > 45) this.thin = true;
    const g = this.g;
    g.clearRect(0, 0, this.w, this.h);
    if (frame.kind === 'intro') drawIntro(g, this.cat, { w: this.w, h: this.h, t: frame.t, time: t, dt, calm });
    const inside = frame.kind === 'intro' ? clamp((frame.t - 0.75) * 4, 0, 1) : frame.kind === 'outro' ? clamp(1 - frame.t * 4, 0, 1) : 1;
    const scene = frame.kind === 'move' && frame.t > 0.5 ? frame.b : frame.a;
    const settled = frame.kind === 'move' ? Math.abs(1 - 2 * frame.t) : 1;
    const local = sceneLocal(scene, p);
    const indoors = scene === 6;
    this.crossing = frame.kind === 'move' && frame.a === 0 ? frame.t : -1;

    if (scene !== this.lastScene) {
      this.lastScene = scene;
      this.pawprints = [];
      this.swarm = [];
      this.petAccum = 0;
      this.resetRobin(scene);
    }

    this.calmNow = calm;
    if (this.catReact >= 0) this.catReact += dt;
    if (this.catWake >= 0) this.catWake += dt;
    if (this.lineTap >= 0) this.lineTap += dt;
    this.catHappy = Math.max(0, this.catHappy - dt * 1.05);
    this.hearthBoost = Math.max(0, this.hearthBoost - dt * 0.65);
    this.treeGlow = Math.max(0, this.treeGlow - dt * 0.85);
    this.petSparkCd = Math.max(0, this.petSparkCd - dt);
    this.auroraLevel += (this.auroraTarget - this.auroraLevel) * Math.min(1, dt * 2.4);
    this.letterPos.visible = false;
    this._hovering = false;

    const canTouch = pointer.active && !pointer.scrolling;
    const pointerSpeed = canTouch ? Math.hypot(pointer.vx, pointer.vy) : 0;

    if (inside > 0.5) {
      // 1. Vuốt ve mèo Bông (mọi cảnh — bỏ qua khi đang vuốt cuộn dọc trên điện thoại)
      const cb = this.cat.bounds;
      const overCat = canTouch && Math.hypot(pointer.x - cb.x, pointer.y - cb.y) < cb.r * 1.2;
      this.catHover += ((overCat ? 1 : 0) - this.catHover) * Math.min(1, dt * 8);
      if (overCat) {
        this._hovering = true;
        if (pointerSpeed > 40) {
          this.petAccum += dt * clamp(pointerSpeed / 180, 0.6, 2.5);
          if (this.petSparkCd <= 0) {
            this.petSparkCd = 0.09;
            this.emit(pointer.x, pointer.y, 'spark');
          }
          if (this.petAccum >= 0.3) {
            this.petAccum = 0;
            this.petCat(scene, true);
          }
        }
      } else {
        this.petAccum = Math.max(0, this.petAccum - dt * 0.6);
      }

      // 2. Di chuột vào vật thể tương tác trên cảnh
      for (const pr of this.props) {
        if (pr.scene !== scene) {
          pr.hover = 0;
          if (pr.kind === 'actor') this.actors.hoverActor(pr.id, false);
          continue;
        }
        pr.anim = Math.max(0, pr.anim - dt * 1.3);
        const pt = this.propScreen(pr);
        const over = canTouch && Math.hypot(pointer.x - pt.x, pointer.y - pt.cy) < pt.r;
        if (pr.kind === 'actor') this.actors.hoverActor(pr.id, over);
        pr.hover += ((over ? 1 : 0) - pr.hover) * Math.min(1, dt * 8);
        if (over) {
          this._hovering = true;
          if (pr.kind === 'bells' && pointerSpeed > 180 && pr.anim < 0.2) {
            pr.anim = 0.9;
            this.sound.bell(0.65);
          }
        }
      }

      // 3. Chim cổ đỏ
      if ((scene === 0 || scene === 1 || scene === 5) && canTouch) {
        const overRobin = Math.hypot(pointer.x - this.robin.x, pointer.y - this.robin.y) < 58;
        if (overRobin) {
          this._hovering = true;
          if (pointerSpeed > 30) this.wakeRobin();
        }
      }

      // 4. Đom đóm (Cảnh 3)
      if (scene === 2 && canTouch && pointerSpeed > 80 && this.swarm.length < 28 && Math.random() < dt * 10) {
        this.swarm.push({
          x: pointer.x + (Math.random() - 0.5) * 30,
          y: pointer.y + (Math.random() - 0.5) * 30,
          tx: cb.x + (Math.random() - 0.5) * 140,
          ty: cb.y - 22 + (Math.random() - 0.5) * 70,
          phase: Math.random() * 6.28,
          size: 2 + Math.random() * 1.8,
        });
        if (this.swarm.length >= 8 && !this.interacted[2]) {
          this.interacted[2] = true;
          this.sound.firefly();
          this.emit(cb.x, cb.y - cb.r * 0.8, 'text', `✦ ${SCENES[2].keepsake!.name}`);
        }
      }

      // 5. Cực quang (Cảnh 4)
      if (scene === 3 && canTouch && pointer.y < this.h * 0.48) {
        this._hovering = true;
        if (pointerSpeed > 180) {
          if (!this.interacted[3]) {
            this.sound.aurora();
            this.emit(pointer.x, pointer.y, 'text', `✦ ${SCENES[3].keepsake!.name}`);
          }
          this.interacted[3] = true;
          this.auroraTarget = 1;
        }
      }

      // 6. Đèn lồng (Cảnh 5)
      if (scene === 4 && canTouch) {
        this.lanternSpots().forEach((s, i) => {
          const over = Math.hypot(pointer.x - s.x, pointer.y - s.y) < s.r * 2.1;
          this.lanternHover[i] += ((over ? 1 : 0) - this.lanternHover[i]) * Math.min(1, dt * 8);
          if (over) {
            this._hovering = true;
            this.lanternVel[i] += clamp(pointer.vx * 0.0022, -1.6, 1.6) * dt * 16;
          }
        });
      } else {
        for (let i = 0; i < 5; i++) this.lanternHover[i] = Math.max(0, this.lanternHover[i] - dt * 6);
      }

      // 7. Lò sưởi (Cảnh 7)
      if (scene === 6) {
        const hearth = this.hearthAt();
        const overHearth = canTouch && Math.hypot(pointer.x - hearth.x, pointer.y - hearth.y + hearth.h * 0.4) < hearth.h * 0.9;
        this.hearthHover += ((overHearth ? 1 : 0) - this.hearthHover) * Math.min(1, dt * 6);
        if (overHearth) {
          this._hovering = true;
          if (!calm && Math.random() < dt * 14 && this.embers.length < 38) this.spawnEmber(true);
        }
        this.roomHoverTick(pointer, dt, calm);
      }
    }

    if (inside > 0) {
      g.globalAlpha = inside * settled;
      if (scene === 3) {
        this.aurora(t, this.auroraLevel, inside * settled, pointer);
        g.globalAlpha = inside * settled;
      }
      if (scene === 2) this.fireflies(t, dt, calm, pointer);
      if (scene === 4) this.drawLanterns(t, dt, calm);
      if (scene === 6) {
        this.drawWindowSnow(t, dt, calm);
        this.drawTreeLights(t, calm);
        this.drawHearth(t, dt, calm);
        this.drawPhotoLine(t, calm);
        this.drawRoomGlow(t, calm);
      }

      this.drawSceneProps(scene, t, calm);
      if (!indoors) this.drawPawprints(dt);
      this.choreograph(scene, local, t, dt, calm);

      const overLetter = inside > 0.5 && this.letterPos.visible && pointer.active && Math.hypot(pointer.x - this.letterPos.x, pointer.y - this.letterPos.y) < 72;
      this.letterHover += ((overLetter ? 1 : 0) - this.letterHover) * Math.min(1, dt * 8);
      if (overLetter) this._hovering = true;

      g.globalAlpha = inside;
      if (!calm && !indoors) this.drawBranches(pointer, t, dt);
      // Vẽ chim cổ đỏ SAU cành thông để chân chim đậu gọn lên mặt cành đang đung đưa!
      if (scene === 0 || scene === 1 || scene === 5) {
        g.globalAlpha = inside * settled;
        this.drawRobin(t, dt, calm);
      }
      g.globalAlpha = inside * settled;
      this.drawPops(dt, calm);
      this.drawNotes(dt);
    }

    if (!calm && !indoors) {
      g.globalAlpha = 0.88;
      g.fillStyle = '#ffffff';
      const flakes = this.thin ? this.snow.length >> 1 : this.snow.length;
      // Gom toàn bộ hạt tuyết vào một đường vẽ duy nhất (1 lệnh fill thay vì 230 lệnh).
      g.beginPath();
      for (let i = 0; i < flakes; i++) {
        const f = this.snow[i];
        this.push(f, pointer, dt, 5);
        this.drift(f, t, dt);
        g.moveTo(f.x + f.r, f.y);
        g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      g.fill();
      g.globalAlpha = inside;
      if (inside > 0) for (const [i, l] of this.leaves.entries()) {
        this.push(l, pointer, dt, 9);
        this.drift(l, t, dt);
        l.a += (l.spin + l.vx * 0.02) * dt;
        const art = ART.leaves[i % ART.leaves.length];
        if (ready(art)) this.stamp(art, l.x, l.y, l.r * 3, l.a);
        else this.leafShape(l.x, l.y, l.r, l.a, l.color);
      }
    }
    g.globalAlpha = 1;
  }

  /** Tuyết rơi nhẹ bên ngoài cửa sổ phòng kỷ niệm (cắt theo hình ô kính, kể cả khi cửa sổ vẽ nghiêng). */
  private drawWindowSnow(t: number, dt: number, calm: boolean) {
    const g = this.g;
    const [a, b, c, d] = this.room.glass.map(([u, v]) => this.lastProject(ROOM_SCENE, u, v));
    if (a.x > this.w) return;
    g.save();
    g.beginPath();
    g.moveTo(a.x, a.y);
    for (const q of [b, c, d]) g.lineTo(q.x, q.y);
    g.clip();
    g.fillStyle = 'rgba(242,248,255,0.85)';
    const scale = clamp(a.scale, 0.6, 1.1);
    g.beginPath();
    for (const f of this.winSnow) {
      if (!calm) {
        f.y += f.speed * dt;
        if (f.y > 1) { f.y = 0; f.x = Math.random(); }
      }
      const x = f.x + Math.sin(t * 1.4 + f.drift) * 0.02;
      const topX = lerp(a.x, b.x, x);
      const topY = lerp(a.y, b.y, x);
      const lowX = lerp(d.x, c.x, x);
      const lowY = lerp(d.y, c.y, x);
      const fx = lerp(topX, lowX, f.y);
      const fy = lerp(topY, lowY, f.y);
      const fr = f.r * scale;
      g.moveTo(fx + fr, fy);
      g.arc(fx, fy, fr, 0, Math.PI * 2);
    }
    g.fill();
    g.restore();
  }

  /** Đèn vàng nhấp nháy trên cây thông, trùng chỗ các bóng đèn vẽ trong tranh. */
  private drawTreeLights(t: number, calm: boolean) {
    const g = this.g;
    const { star, bulbs } = this.room;
    const boost = 1 + this.treeGlow * 0.75 + (this.roomHoverAmt.tree ?? 0) * 0.9;
    g.save();
    g.globalCompositeOperation = 'lighter';
    if (star) {
      const at = this.lastProject(ROOM_SCENE, ...star);
      const r = (30 + (calm ? 0 : Math.sin(t * 2.6) * 5)) * at.scale * boost;
      drawGlow(g, GLOW_WARM, at.x, at.y, r, Math.min(0.8, 0.44 * boost));
    }
    for (let i = 0; i < bulbs.length; i++) {
      const [u, v] = bulbs[i];
      const pt = this.lastProject(ROOM_SCENE, u, v);
      const tw = calm ? 0.65 : 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * (2.4 + (i % 3) * 0.7) + i * 1.7));
      const r = (8 + tw * 8) * Math.min(1.1, pt.scale) * boost;
      drawGlow(g, GLOW_WARM, pt.x, pt.y, r, Math.min(0.85, 0.45 * tw * boost));
      g.fillStyle = BULB_COLORS[i % BULB_COLORS.length];
      g.globalAlpha = 0.75 * tw;
      g.beginPath();
      g.arc(pt.x, pt.y, Math.max(1.4, r * 0.16), 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
    g.restore();
  }

  /** Vẽ ngôi sao bốn cánh mời chạm giống phòng kỷ niệm cảnh 7; tự ẩn trong chế độ ?thu-thach. */
  private drawInviteStar(x: number, y: number, t: number, calm: boolean, phase = 0, size = 34) {
    if (document.body.classList.contains('thu-thach')) return;
    const wave = calm ? 0.85 : 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 2.6 + phase);
    const scale = calm ? 0.92 : 0.62 + wave * 0.38;
    const alpha = calm ? 0.92 : 0.48 + wave * 0.52;
    const drawSize = size * scale;
    const g = this.g;
    g.save();
    g.globalAlpha *= alpha;
    g.drawImage(STAR_SPRITE, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
    g.restore();
  }

  /** Vẽ vật thể bám tranh nền (người tuyết, chuông treo, điểm sáng tương tác lên quà/tất gốc). */
  private drawSceneProps(scene: number, t: number, calm: boolean) {
    const g = this.g;
    this.props.forEach((p, idx) => {
      if (p.scene !== scene) return;
      const pt = this.propScreen(p);
      if (p.kind === 'actor') {
        if (!p.seen && pt.r > 0) this.drawInviteStar(pt.x, pt.cy, t, calm, idx * 1.3, 36);
        return;
      }
      const sc = pt.scale;
      const h = p.size * sc;

      if (p.kind === 'hotspot') {
        // Ánh sáng mời chạm nhẹ nhàng trên vật thể gốc trong tranh (tất đỏ, hộp quà gốc, hòm thư, đèn cầu tàu)
        const subtle = p.hover > 0.05 || p.anim > 0.05;
        const pulse = (subtle ? 0.2 : 0.1) + 0.08 * Math.sin(t * 2.6 + p.u * 10) + p.hover * 0.34 + p.anim * 0.38;
        const rad = h * (0.55 + p.hover * 0.25 + p.anim * 0.28);
        drawGlow(g, GLOW_WARM, pt.x, pt.y, rad, Math.min(0.7, pulse));
        if (!p.seen) this.drawInviteStar(pt.x, pt.y, t, calm, idx * 1.3, 34);
        return;
      }

      g.save();
      g.translate(pt.x, pt.y);

      const haloA = p.hover * 0.32 + p.anim * 0.36;
      if (haloA > 0.02) {
        drawGlow(g, GLOW_WARM, 0, 0, h * 0.9, Math.min(0.6, haloA));
      }

      if (p.kind === 'bells') {
        const ringing = p.anim > 0.05 || p.hover > 0.35;
        const age = p.anim > 0.05 ? (1 - p.anim) / 1.3 : -1;
        const frame = calm ? 0 : age >= 0 && age < 0.4 ? 6 : ringing ? BELL_SWING[Math.floor(t * 12) % BELL_SWING.length] : 0;
        // Điểm treo nằm trên đỉnh chùm chuông; khi đứng yên chỉ đung đưa rất nhẹ quanh điểm đó.
        const hang = -h * 0.28;
        g.translate(0, hang);
        g.rotate(!calm && !ringing ? Math.sin(t * 2.2) * 0.03 : 0);
        const cell = h / 0.725;
        const box = drawCell(g, 'bells', frame, 0, cell * (0.835 - 0.109), cell);
        if (!box) {
          const img = ringing && Math.floor(t * 10) % 2 === 0 ? ART.bells2 : ART.bells1;
          if (ready(img)) {
            const iw = (h * img.naturalWidth) / img.naturalHeight;
            g.drawImage(img, -iw / 2, 0, iw, h);
          }
        }
      }
      g.restore();
      if (!p.seen) this.drawInviteStar(pt.x, pt.y, t, calm, idx * 1.3, 34);
    });
  }

  /**
   * Mèo Bông bám ĐÚNG mặt tuyết/thảm cửa/thảm dệt qua phép chiếu `lastProject(scene, u, v)`
   * nên trên mọi màn hình (16:9, siêu ngang, điện thoại dọc) Bông không bao giờ bay lên cửa hay vào lửa.
   */
  /** Tranh dọc chỉ thấy giữa 72% bề ngang, nên bước đi của Bông (viết cho tranh 16:9, u 0,35–0,65) được giãn ra cho thấy hành trình. */
  private mapU(scene: number, u: number) {
    return scene !== ROOM_SCENE && this.actors.portraitArt(scene) ? 0.5 + (u - 0.5) * 1.9 : u;
  }

  private choreograph(scene: number, local: number, t: number, dt: number, calm: boolean) {
    let u = 0.5;
    let v = 0.85;
    let forward = 1;
    let action: CatAction = 'walk';
    let carry = true;
    let tilt = 0;

    let restingLetter: { u: number; v: number; shimmer: boolean; openPrompt?: boolean } | null = null;
    let flyingLetter: { fx: number; y: number; u: number } | null = null;

    if (scene === 0) {
      v = 0.855;
      if (local < 0.24) {
        u = lerp(0.36, 0.42, local / 0.24);
        action = 'walk';
        carry = false;
        restingLetter = { u: 0.498, v: 0.852, shimmer: true };
      } else if (local < 0.52) {
        u = lerp(0.42, 0.44, (local - 0.24) / 0.28);
        action = 'crouch';
        carry = false;
        restingLetter = { u: 0.498, v: 0.852, shimmer: true };
      } else if (local < 0.8) {
        u = lerp(0.44, 0.56, (local - 0.52) / 0.28);
        action = 'walk';
        carry = true;
      } else {
        const k = (local - 0.8) / 0.2;
        u = lerp(0.56, 0.62, k);
        action = 'run';
        carry = false;
        this.drawWindGust(k, t);
        const base = this.lastProject(0, this.mapU(0, u), v);
        flyingLetter = { fx: lerp(0.6, 0.94, k), y: base.y - 68 - Math.sin(k * Math.PI * 0.85) * this.h * 0.2, u: k };
      }
      if (this.crossing >= LETTER_LEAVES) {
        // Lá thư rời miệng Bông, vòng qua đỉnh y = 0,25 chiều cao rồi hạ đúng vào chỗ nó có ở đầu cảnh 2.
        carry = false;
        const k = smooth(clamp((this.crossing - LETTER_LEAVES) / (0.5 - LETTER_LEAVES), 0, 1));
        const mouth = this.lastProject(0, this.mapU(0, u), v);
        const p0 = { x: mouth.x + 26, y: mouth.y - 64 };
        const end = this.sceneTwoLetter(sceneLocal(1, moveP(0, 0.5)), t);
        const peak = { x: (p0.x + end.x) / 2 + this.w * 0.05, y: 2 * 0.25 * this.h - 0.5 * (p0.y + end.y) };
        const at = (a: number, b: number, c: number) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c;
        this.drawWindGust(k, t);
        flyingLetter = { fx: at(p0.x, peak.x, end.x) / this.w, y: at(p0.y, peak.y, end.y), u: k };
      }
    } else if (scene === 1) {
      u = lerp(0.35, 0.64, local);
      const arch = Math.sin(local * Math.PI);
      v = 0.855 - arch * 0.032;
      tilt = -Math.cos(local * Math.PI) * 0.06;
      action = 'run';
      carry = false;
      this.drawWindGust(local, t);
      const at = this.sceneTwoLetter(local, t);
      flyingLetter = { fx: at.x / this.w, y: at.y, u: local };
    } else if (scene === 2) {
      v = 0.855;
      if (local < 0.28) {
        u = lerp(0.36, 0.42, local / 0.28);
        action = 'crouch';
        carry = false;
        restingLetter = { u: 0.515, v: 0.852, shimmer: true };
      } else if (local < 0.46) {
        const k = (local - 0.28) / 0.18;
        u = lerp(0.42, 0.515, k);
        v = 0.855 - Math.sin(k * Math.PI) * 0.05;
        action = 'pounce';
        carry = k > 0.72;
        if (!carry) restingLetter = { u: 0.515, v: 0.852, shimmer: false };
      } else if (local < 0.78) {
        u = lerp(0.515, 0.6, (local - 0.46) / 0.32);
        action = 'walk';
        carry = true;
      } else {
        u = 0.6;
        action = 'sit';
        carry = true;
      }
    } else if (scene === 3) {
      v = 0.86;
      forward = -1;
      if (local < 0.54) {
        u = lerp(0.62, 0.46, local / 0.54);
        action = 'walk';
      } else {
        u = 0.46;
        action = 'lookup';
      }
      carry = true;
    } else if (scene === 4) {
      v = 0.855;
      forward = -1;
      u = lerp(0.66, 0.46, local);
      action = 'walk';
      carry = true;
    } else if (scene === 5) {
      // Cảnh 6 (Thềm nhà): Bông đứng ĐÚNG TRÊN THẢM CỬA / BẬC TUYẾT (v = 0.835, hoàn toàn dưới chân cánh cửa!).
      forward = 1;
      v = 0.835;
      if (local < 0.44) {
        u = lerp(0.36, 0.445, local / 0.44);
        action = 'walk';
        carry = true;
      } else if (local < 0.58) {
        const k = (local - 0.44) / 0.14;
        u = lerp(0.445, 0.455, k);
        action = 'drop';
        carry = k < 0.55;
        if (!carry) restingLetter = { u: 0.525, v: 0.835, shimmer: true };
      } else {
        u = 0.445;
        action = this.catHappy > 0.18 ? 'purr' : 'sit';
        carry = false;
        restingLetter = { u: 0.525, v: 0.835, shimmer: true };
      }
    } else {
      // Phòng kỷ niệm: Bông cuộn tròn ngủ giữa tấm thảm, tấm thiệp nằm bên cạnh.
      forward = 1;
      u = this.room.cat.u;
      v = this.room.cat.v;
      action = 'curl';
      carry = false;
      restingLetter = { ...this.room.letter, shimmer: true, openPrompt: true };
    }

    u = this.mapU(scene, u);
    const pt = this.lastProject(scene, u, v);
    const scale = scene === ROOM_SCENE ? pt.scale * this.room.cat.size : clamp(pt.scale * 0.9, 0.56, 1.18);
    // Giữ Bông không bao giờ bị đẩy tụt xuống dưới thanh tiến trình mỏng ở mép dưới.
    const ground = Math.min(pt.y, this.h - 46);
    const x = pt.x;

    if (restingLetter) {
      const lp = this.lastProject(scene, this.mapU(scene, restingLetter.u), restingLetter.v);
      const ly = Math.min(lp.y, this.h - 58);
      this.drawRestingLetter(lp.x, ly - 5, t, scale, restingLetter.shimmer, Boolean(restingLetter.openPrompt));
      if (scene === 0 && !this.interacted[0]) this.drawInviteStar(lp.x, ly - 10, t, calm, 0.5, 34);
    }
    if (flyingLetter) {
      // Đang bay xuyên đường cắt thì không mờ theo cả lớp hiệu ứng: lá thư phải liền một nét từ cảnh 1 sang cảnh 2.
      if (this.crossing >= 0) this.g.globalAlpha = 1;
      this.drawFlyingLetter(flyingLetter.fx, flyingLetter.y, flyingLetter.u, t, scale);
      if (scene === 1 && !this.interacted[1]) this.drawInviteStar(flyingLetter.fx * this.w, flyingLetter.y, t, calm, 0.7, 34);
    }

    if (scene === 2 && this.swarm.length > 0) {
      drawGlow(this.g, GLOW_WARM, x, ground - 48 * scale, 155 * scale, 0.3);
    }

    if (this.catHover > 0.02 || this.catHappy > 0.05) {
      const a = Math.max(this.catHover * 0.22, this.catHappy * 0.3);
      drawGlow(this.g, GLOW_WARM, x, ground - 44 * scale, 94 * scale, a);
    }

    const stepped = this.cat.draw(this.g, {
      x,
      ground,
      scale,
      forward,
      action,
      carry,
      happy: this.catHappy,
      react: this.catReact,
      wake: this.catWake,
      tilt,
      calm,
      motion: u * 1000,
      t,
      dt,
    });

    if ((scene === 0 && !this.interacted[0] && !restingLetter) || (scene === 5 && !this.interacted[5])) {
      this.drawInviteStar(this.cat.bounds.x, this.cat.bounds.y, t, calm, 2.1, 34);
    }

    if (stepped && !calm && scene < 6) {
      this.pawFlip *= -1;
      this.pawprints.push({
        x: x - forward * 16 * scale,
        y: ground + this.pawFlip * 3 * scale,
        dir: forward,
        age: 0,
        alt: this.pawFlip,
      });
      if (this.pawprints.length > 18) this.pawprints.shift();
    }
  }

  /** Chim cổ đỏ đậu BÁM CHẶT lên cành thông đang uốn, chạm/di chuột tới sẽ vỗ cánh bay vòng rồi quay lại cành. */
  private drawRobin(t: number, dt: number, calm: boolean) {
    const g = this.g;
    const rb = this.robin;
    const perch = this.branchPoint(rb.branchIdx, rb.branchS, t);
    const targetX = perch.x;
    const targetY = perch.y - 14;

    if (rb.flying > 0) {
      rb.flying = Math.max(0, rb.flying - dt);
      rb.x += rb.vx * dt;
      rb.y += (rb.vy + Math.sin(t * 7) * 28) * dt;
      rb.vy += 36 * dt;
      if (rb.x < 40 || rb.x > this.w - 40) { rb.vx *= -1; rb.dir = Math.sign(rb.vx) || 1; }
      if (rb.y < this.h * 0.1) rb.vy = Math.abs(rb.vy) * 0.6;
      if (rb.flying < 0.75) {
        rb.x += (targetX - rb.x) * Math.min(1, dt * 4.5);
        rb.y += (targetY - rb.y) * Math.min(1, dt * 4.5);
        rb.dir = rb.branchIdx === 0 ? 1 : -1;
      }
    } else {
      rb.x = targetX;
      rb.y = targetY;
      rb.dir = rb.branchIdx === 0 ? 1 : -1;
    }

    const robinsReady = ART.robins.every(ready);
    g.save();
    g.translate(rb.x, rb.y);
    g.scale(rb.dir, 1);
    const size = clamp(this.w * 0.04, 28, 44);
    const since = 2.6 - rb.flying;
    const frame = rb.flying > 0
      ? since < 0.18 || rb.flying < 0.3 ? 4 : Math.floor(t * 9) % 2 === 0 ? 5 : 6
      : calm ? 0 : clipFrame(ROBIN_IDLE, t % ROBIN_LEN);
    // Đáy chân chim khớp ngay gốc (0, 14) chạm đúng mặt cành thông.
    if (drawCell(g, 'robin', frame, 0, 14, size / 0.5625)) {
      // đã vẽ bằng bảng hoạt ảnh
    } else if (robinsReady) {
      const img = rb.flying > 0 ? (Math.floor(t * 8) % 2 === 0 ? ART.robins[1] : ART.robins[2]) : ART.robins[0];
      const h = clamp(this.w * 0.04, 28, 44);
      const w = (h * img.naturalWidth) / img.naturalHeight;
      // Đặt đáy chân chim khớp ngay gốc (0, 12) chạm đúng mặt cành thông.
      g.drawImage(img, -w / 2, -h + 14, w, h);
    } else {
      const wing = rb.flying > 0 ? Math.sin(t * 18) * 9 : 0;
      g.fillStyle = '#5c463b';
      g.beginPath();
      g.ellipse(0, 0, 9, 5.5, -0.1, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c84b3a';
      g.beginPath();
      g.arc(4.5, 1.5, 4.6, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#5c463b';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(-2, -1);
      g.quadraticCurveTo(-8, -8 + wing, -14, -3 + wing);
      g.stroke();
    }
    g.restore();
    if (rb.flying <= 0 && this.lastScene >= 0 && !this.robinSeen.has(this.lastScene)) {
      this.drawInviteStar(rb.x, rb.y - 6, t, calm, 1.8, 26);
    }
  }

  /** Lửa đặt đúng lên đống củi trong tranh, cộng ánh lửa hắt ra sàn. */
  private drawHearth(t: number, dt: number, calm: boolean) {
    const g = this.g;
    const { x, y, h: tall } = this.hearthAt();
    const boost = 1 + this.hearthBoost * 0.35 + this.hearthHover * 0.18;
    const pulse = calm ? 1 : 0.94 + Math.sin(t * 7.5) * 0.06;

    const reach = tall * 2.5 * boost;
    drawGlow(g, GLOW_FIRE, x, y + tall * 0.25, reach, 0.34 * pulse * boost);

    if (ART.flames.every(ready)) {
      const img = ART.flames[Math.floor(t * (calm ? 2 : 7)) % ART.flames.length];
      const h = tall * boost;
      const w = (h * img.naturalWidth) / img.naturalHeight;
      g.drawImage(img, x - w / 2, y - h * 0.94, w, h);
    }

    if (!calm) {
      if (Math.random() < dt * (7 + this.hearthBoost * 18) && this.embers.length < 36) this.spawnEmber(false);
      for (let i = this.embers.length - 1; i >= 0; i--) {
        const e = this.embers[i];
        e.age += dt;
        if (e.age >= e.life) { this.embers.splice(i, 1); continue; }
        e.x += (e.vx + Math.sin(t * 4 + i) * 14) * dt;
        e.y += e.vy * dt;
        const a = Math.sin((e.age / e.life) * Math.PI) * 0.85;
        g.fillStyle = `rgba(255,214,120,${a.toFixed(3)})`;
        g.beginPath();
        g.arc(e.x, e.y, e.r * (1 - (e.age / e.life) * 0.4), 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  private drawRestingLetter(x: number, y: number, t: number, scale: number, shimmer: boolean, openPrompt = false) {
    const g = this.g;
    this.letterPos = { x, y, visible: true };
    g.save();
    g.translate(x, y);
    if (shimmer || this.letterHover > 0.05) {
      const pulse = 0.24 + 0.16 * Math.sin(t * 3.2) + this.letterHover * 0.3;
      drawGlow(g, GLOW_WARM, 0, -4, (40 + this.letterHover * 14) * scale, pulse);
    }
    g.fillStyle = 'rgba(56,74,110,0.22)';
    g.beginPath();
    g.ellipse(0, 6 * scale, 18 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
    g.fill();
    g.rotate(-0.08);
    if (ready(ART.letters[0])) {
      const h = (openPrompt ? 38 : 30) * scale * (1 + this.letterHover * 0.1);
      const w = (h * ART.letters[0].naturalWidth) / ART.letters[0].naturalHeight;
      g.drawImage(ART.letters[0], -w / 2, -h / 2, w, h);
    } else {
      drawEnvelope(g, scale * (openPrompt ? 1.1 : 0.92));
    }
    if (openPrompt) {
      g.rotate(0.08);
      // Nhãn luôn nằm trên mép lá thư, kể cả khi thư nhỏ trên điện thoại.
      const top = -19 * scale - 26 + Math.sin(t * 3) * 2.5;
      const label = 'Mở thiệp';
      g.font = '600 12.5px "Segoe UI", system-ui, sans-serif';
      g.textAlign = 'center';
      const icon = 14; // phong bì nhỏ vẽ tay: ký tự emoji hiện thành ô màu trên Safari
      const text = g.measureText(label).width;
      const tw = text + 5 + icon + 20;
      g.fillStyle = this.letterHover > 0.1 ? 'rgba(168,50,50,0.95)' : 'rgba(122,46,40,0.88)';
      g.beginPath();
      g.roundRect(-tw / 2, top, tw, 22, 11);
      g.fill();
      g.fillStyle = '#fffaf0';
      g.fillText(label, -(5 + icon) / 2, top + 15.5);
      const ix = tw / 2 - 10 - icon;
      const iy = top + 6.5;
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 1.3;
      g.lineJoin = 'round';
      g.beginPath();
      g.rect(ix, iy, icon, 9.5);
      g.moveTo(ix, iy + 0.5);
      g.lineTo(ix + icon / 2, iy + 5.8);
      g.lineTo(ix + icon, iy + 0.5);
      g.stroke();
    }
    g.restore();
  }

  /** Vị trí lá thư bay ở cảnh 2 theo tiến độ riêng của cảnh. */
  private sceneTwoLetter(local: number, t: number) {
    const calmDrop = (this.interacted[1] ? 1 : this.letterHover * 0.45) * this.h * 0.08;
    return {
      x: this.w * lerp(0.42, 0.88, local),
      y: this.h * (0.5 - Math.sin(local * Math.PI) * 0.14) + calmDrop + Math.sin(t * 3.2) * (this.interacted[1] ? 4 : 10),
    };
  }

  private drawFlyingLetter(fx: number, y: number, u: number, t: number, scale: number) {
    const g = this.g;
    const x = this.w * fx;
    this.letterPos = { x, y, visible: true };
    g.save();
    g.translate(x, y);
    drawGlow(g, GLOW_WARM, 0, 0, (44 + this.letterHover * 14) * scale, this.interacted[1] || this.letterHover > 0.1 ? 0.5 : 0.3);
    if (ART.letters.every(ready)) {
      const img = ART.letters[Math.floor(t * 7) % ART.letters.length];
      const h = 42 * scale * (1 + this.letterHover * 0.08);
      const w = (h * img.naturalWidth) / img.naturalHeight;
      g.rotate(Math.sin(t * 2.4) * 0.16);
      g.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      g.rotate(Math.sin(t * 2.8) * 0.28 + u * 1.6);
      drawEnvelope(g, scale * (1.1 + this.letterHover * 0.08));
    }
    g.restore();
  }

  private drawWindGust(u: number, t: number) {
    const g = this.g;
    g.save();
    g.strokeStyle = this.interacted[1] ? 'rgba(255,234,180,0.24)' : 'rgba(235,245,255,0.34)';
    g.lineWidth = 1.8;
    g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const startX = ((u * 1.4 + i * 0.31 + t * 0.12) % 1.2 - 0.15) * this.w;
      const y = this.h * (0.44 + i * 0.11);
      g.beginPath();
      g.moveTo(startX, y);
      g.bezierCurveTo(startX + 48, y - 14, startX + 96, y + 12, startX + 148, y - 6);
      g.stroke();
    }
    g.restore();
  }

  private drawPawprints(dt: number) {
    const g = this.g;
    for (let i = this.pawprints.length - 1; i >= 0; i--) {
      const p = this.pawprints[i];
      p.age += dt;
      if (p.age > 3.6) { this.pawprints.splice(i, 1); continue; }
      const alpha = (1 - p.age / 3.6) * 0.28;
      g.save();
      g.translate(p.x, p.y);
      g.scale(p.dir, 1);
      g.fillStyle = `rgba(82,102,140,${alpha.toFixed(3)})`;
      g.beginPath();
      g.ellipse(0, 0, 4.2, 2.5, 0, 0, Math.PI * 2);
      g.fill();
      for (const [tx, ty] of [[4.2, -2], [5.4, 0.2], [3.8, 2.2]]) {
        g.beginPath();
        g.arc(tx, ty, 1.35, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
  }

  private drawNotes(dt: number) {
    const g = this.g;
    for (let i = this.notes.length - 1; i >= 0; i--) {
      const n = this.notes[i];
      n.age += dt;
      if (n.age >= n.life) { this.notes.splice(i, 1); continue; }
      n.y += n.vy * dt;
      const k = n.age / n.life;
      const alpha = Math.sin(k * Math.PI);
      g.save();
      g.globalAlpha *= alpha;
      g.translate(n.x, n.y);
      if (n.kind === 'text' && n.text) {
        g.font = 'italic 600 15px "Noto Serif", serif';
        g.textAlign = 'center';
        g.fillStyle = 'rgba(251,243,224,0.95)';
        const tw = g.measureText(n.text).width + 22;
        g.translate(clamp(n.x, tw / 2 + 6, Math.max(tw / 2 + 6, this.w - tw / 2 - 6)) - n.x, 0);
        g.beginPath();
        g.roundRect(-tw / 2, -14, tw, 26, 13);
        g.fill();
        g.strokeStyle = 'rgba(168,128,82,0.35)';
        g.lineWidth = 1;
        g.stroke();
        g.fillStyle = '#5b2a26';
        g.fillText(n.text, 0, 3);
      } else if (n.kind === 'sleep') {
        // Chữ z của Bông đang ngủ: to dần và lắc nhẹ khi bay lên.
        g.font = `italic 700 ${Math.round(14 + k * 9)}px "Noto Serif", serif`;
        g.textAlign = 'center';
        g.lineWidth = 3;
        g.strokeStyle = 'rgba(255,250,240,0.9)';
        g.fillStyle = '#5b2a26';
        const sx = Math.sin(n.age * 3) * 7;
        g.strokeText(n.text ?? 'z', sx, 0);
        g.fillText(n.text ?? 'z', sx, 0);
      } else if (n.kind === 'tune') {
        g.font = '700 22px "Segoe UI", system-ui, sans-serif';
        g.fillStyle = '#8a3a2e';
        g.fillText('♪', Math.sin(n.age * 5) * 6, 0);
      } else if (n.kind === 'heart') {
        g.fillStyle = '#d95b66';
        g.beginPath();
        g.moveTo(0, 4);
        g.bezierCurveTo(-9, -3, -8, -11, 0, -5);
        g.bezierCurveTo(8, -11, 9, -3, 0, 4);
        g.fill();
      } else {
        g.fillStyle = '#ffe28a';
        const r = 4.5 * (1 - k * 0.4);
        g.beginPath();
        g.moveTo(0, -r * 1.5);
        g.quadraticCurveTo(0, 0, r * 1.5, 0);
        g.quadraticCurveTo(0, 0, 0, r * 1.5);
        g.quadraticCurveTo(0, 0, -r * 1.5, 0);
        g.quadraticCurveTo(0, 0, 0, -r * 1.5);
        g.fill();
      }
      g.restore();
    }
  }

  private stamp(img: HTMLImageElement, x: number, y: number, size: number, angle: number) {
    const g = this.g;
    const k = size / Math.max(img.naturalWidth, img.naturalHeight);
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.drawImage(img, (-img.naturalWidth * k) / 2, (-img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    g.restore();
  }

  private branchArt(b: Branch, sway: number) {
    const g = this.g;
    const img = ART.branch;
    const width = b.len * 1.15;
    const height = (width * img.naturalHeight) / img.naturalWidth;
    const slices = this.compact ? 14 : 18;
    const sw = img.naturalWidth / slices;
    g.save();
    g.translate(b.x, b.y);
    g.scale(b.dir, 1);
    g.rotate(b.angle * 0.4);
    for (let i = 0; i < slices; i++) {
      const s = i / slices;
      g.drawImage(img, i * sw, 0, Math.min(sw + 2, img.naturalWidth - i * sw), img.naturalHeight,
        s * width, sway * 1.4 * s * s * width - height / 2, width / slices + 0.8, height);
    }
    g.restore();
  }

  private leafShape(x: number, y: number, r: number, a: number, color: string) {
    const g = this.g;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-r, 0);
    g.quadraticCurveTo(0, -r * 0.8, r, 0);
    g.quadraticCurveTo(0, r * 0.8, -r, 0);
    g.fill();
    g.restore();
  }

  private drawBranches(pointer: Pointer, t: number, dt: number) {
    const g = this.g;
    for (const b of ready(ART.branch) ? this.branches.slice(0, 2) : this.branches) {
      const near = pointer.active ? clamp(1 - Math.hypot(pointer.x - (b.x + b.dir * b.len * 0.6), pointer.y - b.y) / (this.w * 0.8), 0.25, 1) : 0;
      const force = clamp(pointer.vy + pointer.vx * 0.6 * b.dir, -1600, 1600) * near * 0.006;
      b.vel += (force - b.bend * 38 - b.vel * 4.2) * dt;
      b.bend = clamp(b.bend + b.vel * dt, -0.5, 0.5);
      const sway = b.bend + Math.sin(t * 1.1 + b.seed) * 0.02;
      if (ready(ART.branch)) { this.branchArt(b, sway); continue; }
      const point = (s: number) => {
        const a = b.angle + sway * s * 1.4;
        return { x: b.x + b.dir * Math.cos(a) * b.len * s, y: b.y + Math.sin(a) * b.len * s, a };
      };
      g.strokeStyle = '#4a3427';
      g.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = point(i / 12);
        const c = point((i + 1) / 12);
        g.lineWidth = 11 - i * 0.7;
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(c.x, c.y);
        g.stroke();
      }
      const r = seeded(b.seed);
      for (let i = 0; i < 90; i++) {
        const s = 0.12 + r() * 0.88;
        const at = point(s);
        const side = i % 2 ? 1 : -1;
        const na = at.a + side * (0.55 + r() * 0.5) + sway * r();
        const n = (16 + r() * 22) * (1.2 - s * 0.5);
        g.strokeStyle = i % 3 ? '#1f4d3a' : '#2f6b47';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(at.x, at.y);
        g.lineTo(at.x + b.dir * Math.cos(na) * n, at.y + Math.sin(na) * n);
        g.stroke();
      }
    }
  }

  private aurora(t: number, strength: number, baseAlpha: number, pointer: Pointer) {
    const g = this.g;
    const ac = this.auroraCtx;
    if (!ac) return;
    const aw = this.auroraCanvas.width;
    const ah = this.auroraCanvas.height;
    ac.clearRect(0, 0, aw, ah);
    ac.globalCompositeOperation = 'lighter';
    const px = pointer.active && pointer.y < this.h * 0.5 ? (pointer.x / Math.max(1, this.w)) * aw : -1e4;
    for (let i = 0; i < AURORA_STRIPS.length; i++) {
      const strip = AURORA_STRIPS[i];
      for (let x = 0; x < aw; x += 4) {
        const wx = (x / aw) * this.w;
        const hoverBoost = px >= 0 ? clamp(1 - Math.abs(x - px) / (aw * 0.22), 0, 1) * 0.22 : 0;
        const y = ah * (0.12 + i * 0.048) + Math.sin(wx * 0.006 + t * 0.65 + i * 2) * ah * 0.05;
        const len = ah * (0.14 + 0.06 * Math.sin(wx * 0.02 + t + i)) * (0.85 + strength * 0.4 + hoverBoost);
        ac.globalAlpha = Math.min(1, 0.14 + strength * 0.14 + hoverBoost);
        ac.drawImage(strip, x, y, 5, len);
      }
    }
    ac.globalCompositeOperation = 'source-over';
    ac.globalAlpha = 1;

    g.save();
    g.globalAlpha = baseAlpha * strength;
    g.globalCompositeOperation = 'lighter';
    g.drawImage(this.auroraCanvas, 0, 0, this.w, this.h);
    if (strength > 0.55) {
      g.globalAlpha = baseAlpha * strength * (strength - 0.55) * 0.28;
      g.drawImage(AURORA_REFL, 0, this.h * 0.62, this.w, this.h * 0.16);
    }
    g.restore();
  }

  private fireflies(t: number, dt: number, calm: boolean, pointer: Pointer) {
    const g = this.g;
    const r = seeded(77);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      let x = r() * this.w + Math.sin(t * 0.7 + i) * (calm ? 6 : 24);
      let y = this.h * (0.32 + r() * 0.52) + Math.cos(t * 0.9 + i * 2) * (calm ? 4 : 18);
      if (pointer.active && !calm) {
        const d = Math.hypot(pointer.x - x, pointer.y - y);
        if (d < 190) {
          const pull = (1 - d / 190) * 0.32;
          x = lerp(x, pointer.x, pull);
          y = lerp(y, pointer.y, pull);
        }
      }
      const rad = (1.5 + Math.abs(Math.sin(t * 2 + i)) * 1.8) * 4.4;
      g.drawImage(FIREFLY_SPRITE, x - rad, y - rad, rad * 2, rad * 2);
    }
    const cb = this.cat.bounds;
    for (const b of this.swarm) {
      const orbitX = cb.x + Math.cos(t * 0.9 + b.phase) * 90;
      const orbitY = cb.y - 18 + Math.sin(t * 1.1 + b.phase) * 44;
      b.x += (lerp(b.tx, orbitX, 0.45) - b.x) * Math.min(1, dt * 2.2);
      b.y += (lerp(b.ty, orbitY, 0.45) - b.y) * Math.min(1, dt * 2.2);
      const rad = b.size * (0.75 + 0.35 * Math.sin(t * 4 + b.phase)) * 4.4;
      g.drawImage(FIREFLY_SPRITE, b.x - rad, b.y - rad, rad * 2, rad * 2);
    }
    g.restore();
  }

  private drawLanterns(t: number, dt: number, calm: boolean) {
    const g = this.g;
    const spots = this.lanternSpots();

    g.save();
    g.lineCap = 'round';
    g.strokeStyle = '#5a3f31';
    g.lineWidth = 3;
    g.beginPath();
    for (let x = -14; x <= this.w + 14; x += 18) {
      const y = this.ropeY(x);
      if (x === -14) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.strokeStyle = 'rgba(176,142,106,0.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    for (let x = -14; x <= this.w + 14; x += 18) {
      const y = this.ropeY(x) - 1;
      if (x === -14) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    const litRatio = this.litCount / this.lit.length;
    for (let x = 28; x < this.w - 20; x += 48) {
      const y = this.ropeY(x) + 3;
      const glowA = 0.25 + litRatio * 0.65;
      g.fillStyle = `rgba(255,222,138,${glowA.toFixed(3)})`;
      g.beginPath();
      g.arc(x, y, 2.3 + litRatio * 1.1, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    spots.forEach((s, i) => {
      this.lanterns[i] += ((this.lit[i] ? 1 : 0) - this.lanterns[i]) * Math.min(1, dt * 4);
      const v = this.lanterns[i];
      const hv = this.lanternHover[i];

      const breeze = calm ? 0 : Math.sin(t * 1.45 + i * 1.3) * 0.032;
      this.lanternVel[i] += ((breeze - this.lanternAngle[i]) * 14 - this.lanternVel[i] * 2.8) * dt;
      this.lanternAngle[i] = clamp(this.lanternAngle[i] + this.lanternVel[i] * dt, -0.34, 0.34);

      g.save();
      g.translate(s.x, s.knotY);
      g.fillStyle = '#8b322f';
      g.beginPath();
      g.arc(0, 0, 3.8, 0, Math.PI * 2);
      g.fill();

      g.rotate(this.lanternAngle[i]);
      const bodyY = s.y - s.knotY;

      if (ready(ART.lanternOff) && ready(ART.lanternOn)) {
        const height = s.height;
        const width = (height * ART.lanternOff.naturalWidth) / ART.lanternOff.naturalHeight;
        const topOffset = -height * 0.055;
        const before = g.globalAlpha;
        const haloStrength = Math.max(v, hv * 0.55);
        if (haloStrength > 0.01) {
          drawGlow(g, GLOW_FIRE, 0, bodyY, s.r * 3.5, 0.65 * haloStrength);
        }
        g.drawImage(ART.lanternOff, -width / 2, topOffset, width, height);
        const litVis = Math.max(v, hv * 0.35);
        if (litVis > 0.01) {
          g.globalAlpha = before * litVis;
          g.drawImage(ART.lanternOn, -width / 2, topOffset, width, height);
          g.globalAlpha = before;
        }
      } else {
        g.strokeStyle = '#4a352a';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, bodyY - s.r);
        g.stroke();
        g.shadowColor = '#ffb347';
        g.shadowBlur = 40 * Math.max(v, hv * 0.5);
        g.fillStyle = `rgb(${120 + 135 * v},${70 + 130 * v},${70 + 20 * v})`;
        g.beginPath();
        g.ellipse(0, bodyY, s.r, s.r * 1.15, 0, 0, Math.PI * 2);
        g.fill();
        g.shadowBlur = 0;
      }
      if (!this.lit[i]) this.drawInviteStar(0, bodyY, t, calm, i * 1.1, 30);
      g.restore();
    });
  }
}
