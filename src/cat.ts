/**
 * Mèo trắng Bông: di chuyển hoàn toàn bằng bốn chân như mèo thật.
 * Tự động dùng ảnh màu nước trong public/assets/cat/*.webp (cả bộ cơ bản 6 dáng lẫn bộ mở rộng từ Google Flow).
 */

import { clipFrame, clipLength } from './anim';
import { drawCell } from './sheet2d';

export type CatAction = 'walk' | 'run' | 'sit' | 'crouch' | 'lookup' | 'pounce' | 'drop' | 'purr' | 'curl';

export interface CatPose {
  x: number;
  ground: number;
  scale: number;
  /** Hướng cảnh đang đi tới: 1 sang phải, -1 sang trái. */
  forward: number;
  /** Tư thế theo diễn biến câu chuyện. */
  action: CatAction;
  /** Bông đang ngậm phong thư trong miệng. */
  carry: boolean;
  /** Phản ứng vui khi người xem chạm/vuốt ve/thắp đèn (0..1). */
  happy: number;
  /** Độ nghiêng nhẹ theo địa hình (vd: cầu gỗ), tính bằng radian. */
  tilt?: number;
  /** Chế độ giảm chuyển động. */
  calm?: boolean;
  /** Số giây từ lần chạm vào Bông gần nhất (bảng cat-react chạy một lần), âm hoặc thiếu là không phản ứng. */
  react?: number;
  /** Số giây từ lúc tỉnh khỏi giấc mơ (cảnh 7). */
  wake?: number;
  /** Toạ độ chuyển động theo cuộn (độc lập với lia camera/chuột), tránh Bông bước tại chỗ khi đứng yên. */
  motion?: number;
  t: number;
  dt: number;
}

export interface CatBounds {
  x: number;
  y: number;
  r: number;
}

type G = CanvasRenderingContext2D;
type Point = [number, number];

const LINE = '#6f5a55';
const FUR = '#ffffff';
const SHADE = '#dde3ee';
const PINK = '#f0a8ae';
const RED = '#b73535';
const CYCLE = 56;
const STRIDE = 34;
const DUTY = 0.65;

function sprite(path: string) {
  const img = new Image();
  img.src = `assets/${path}.webp`;
  return img;
}
const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

// Bộ 6 dáng cơ bản (work/flow/cat-sheet.png)
const WALK = [1, 2, 3].map((i) => sprite(`cat/walk${i}`));
const RUN = sprite('cat/run');
const SIT = sprite('cat/sit');
const CROUCH = sprite('cat/crouch');

// Bộ 6 dáng mở rộng từ Google Flow (work/flow/cat-extra-sheet.png) — chưa có sẽ tự dùng dáng cơ bản tương ứng.
const EXTRA = {
  lookup: sprite('cat/lookup'),
  pounce: sprite('cat/pounce'),
  drop: sprite('cat/drop'),
  purr1: sprite('cat/purr1'),
  purr2: sprite('cat/purr2'),
  curl: sprite('cat/curl'),
};

// Ba bảng hoạt ảnh của Bông (anim.ts). Số ô cao là cỡ ô khi vẽ ở scale 1, chọn để thân Bông cao ngang các dáng cũ.
const REACT: [number, number][] = [[0, 0.2], [1, 0.24], [2, 0.16], [3, 0.2], [4, 0.2], [3, 0.2], [4, 0.2], [5, 0.65], [6, 0.95]];
const REACT_LEN = clipLength(REACT);
/** Ngồi yên tĩnh, chỉ chớp mắt nhẹ mỗi ~4 giây khi không chạm và không cuộn. */
const IDLE: [number, number][] = [[0, 3.8], [2, 0.15], [0, 4.2], [2, 0.14]];
const IDLE_LEN = clipLength(IDLE);
const REACT_CELL = 205;
const IDLE_CELL = 171;
const WALK_CELL = 265;
const SLEEP_CELL = 228;
/** Ngủ: thở đều, thỉnh thoảng giật tai. Dỗ: giật tai, hé một mắt rồi ngủ tiếp. Thức: ngẩng đầu, vươn vai rồi nằm lại. */
const SLEEP: [number, number][] = [[0, 1.5], [1, 1.5], [0, 1.5], [1, 1.5], [0, 1.2], [2, 0.18], [0, 0.2], [2, 0.18]];
const STIR: [number, number][] = [[2, 0.22], [3, 0.6], [2, 0.2]];
const WAKE: [number, number][] = [[3, 0.35], [4, 0.9], [5, 0.9], [4, 0.6], [3, 0.4]];
/** Mỗi khung bước ứng với từng này px mèo đi được (ở scale 1). */
const WALK_STEP = 28;
/** Vị trí miệng (tỉ lệ rộng, cao của ô) để đặt phong thư, theo từng khung. */
const MOUTH = {
  'cat-react': [[0.89, 0.67], [0.88, 0.61], [0.89, 0.58], [0.65, 0.52], [0.83, 0.5], [0.83, 0.45], [0.71, 0.38]],
  'cat-idle': [[0.76, 0.33], [0.73, 0.345], [0.73, 0.345], [0.73, 0.345], [0.72, 0.345], [0.73, 0.345], [0.66, 0.35]],
  'cat-walk': [[0.92, 0.54], [0.92, 0.555], [0.92, 0.54], [0.92, 0.53], [0.92, 0.4], [0.92, 0.395], [0.92, 0.387]],
} as const;

/** Vẽ phong thư kem buộc dấu sáp đỏ, dùng chung cho miệng mèo, trên tuyết và lúc bay. */
export function drawEnvelope(g: G, size = 1) {
  g.save();
  g.scale(size, size);
  g.fillStyle = '#fbf1dc';
  g.strokeStyle = '#9e7d4f';
  g.lineWidth = 1.8;
  g.beginPath();
  g.roundRect(-15, -10, 30, 20, 2.5);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(-14.5, -9.5);
  g.lineTo(0, 2.5);
  g.lineTo(14.5, -9.5);
  g.stroke();
  g.fillStyle = RED;
  g.beginPath();
  g.arc(0, 2.5, 3.6, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export class Cat {
  private lastTrack: number | null = null;
  private phase = 0;
  private pace = 0;
  private idle = 9;
  private facing = 1;
  private stepDist = 0;
  private walkPos = 0;
  bounds: CatBounds = { x: 0, y: 0, r: 50 };

  /** Trả về true mỗi khi Bông vừa bước thêm một nhịp chân (để in dấu chân lên tuyết). */
  draw(g: G, o: CatPose): boolean {
    const track = o.motion ?? o.x;
    const fresh = this.lastTrack === null;
    let dx = fresh ? 0 : track - this.lastTrack!;
    this.lastTrack = track;
    if (fresh || Math.abs(dx) > 75) {
      dx = 0;
      this.idle = 9;
      this.stepDist = 0;
      this.facing = o.forward;
    }
    const moving = Math.abs(dx) > 0.45;
    this.idle = moving ? 0 : this.idle + o.dt;
    this.pace += ((this.idle < 0.12 ? 1 : 0) - this.pace) * Math.min(1, o.dt * 16);

    const strideUnit = o.action === 'run' || o.action === 'pounce' ? CYCLE * 0.82 : CYCLE;
    if (moving) {
      this.phase = (this.phase + Math.abs(dx) / (strideUnit * o.scale)) % 1;
      this.walkPos += Math.abs(dx) / (WALK_STEP * o.scale);
    }

    let stepped = false;
    if (moving && (o.action === 'walk' || o.action === 'run')) {
      this.stepDist += Math.abs(dx);
      const interval = (o.action === 'run' ? 42 : 34) * o.scale;
      if (this.stepDist >= interval) {
        this.stepDist -= interval;
        stepped = true;
      }
    }

    const pose: CatAction = o.action === 'walk' && this.idle > 0.15 ? 'sit' : o.action;

    // Giữ hướng Bông vừa đi khi dừng lại (trượt lùi xong thì ngồi quay đúng hướng lùi, không giật quay ngược).
    // Chỉ các dáng cố định hướng theo cảnh (rình/đặt thư/ngước/cuộn ngủ) mới quay về hướng mặc định của cảnh.
    if (Math.abs(dx) > 0.7) {
      this.facing = Math.sign(dx);
    } else if (pose === 'crouch' || pose === 'drop' || pose === 'pounce' || pose === 'curl' || pose === 'lookup') {
      this.facing = o.forward;
    }

    const baseSprites = WALK.every(ready) && ready(RUN) && ready(SIT) && ready(CROUCH);
    const runHop = !o.calm && pose === 'run' ? Math.abs(Math.sin(this.phase * Math.PI * 2)) * 9 * o.scale * this.pace : 0;
    const happyHop = !o.calm && o.happy > 0.01 && pose !== 'curl' ? Math.sin(o.happy * Math.PI) * 5 * o.scale : 0;

    g.save();
    g.translate(o.x, o.ground);

    const seated = pose === 'sit' || pose === 'lookup' || pose === 'purr';
    const shadowRx = (seated ? 44 : pose === 'curl' ? 54 : 62) * o.scale * (1 - runHop / 90);
    const shadowAlpha = Math.max(0.12, 0.25 - runHop / 80);
    const shadowY = pose === 'curl' ? -3 * o.scale : 1;
    g.fillStyle = `rgba(56,74,110,${shadowAlpha.toFixed(3)})`;
    g.beginPath();
    g.ellipse(0, shadowY, shadowRx, 7.5 * o.scale, 0, 0, Math.PI * 2);
    g.fill();

    if (baseSprites) {
      this.drawSprite(g, o, pose, runHop, happyHop);
    } else {
      g.translate(0, -(runHop + happyHop));
      g.scale(o.scale * this.facing, o.scale);
      g.lineJoin = 'round';
      g.lineCap = 'round';
      if (seated || pose === 'curl') this.fallbackSit(g, o);
      else this.fallbackWalk(g, o);
    }

    g.restore();

    const bodyH = (seated ? 132 : pose === 'curl' ? 86 : 108) * o.scale;
    this.bounds = { x: o.x, y: o.ground - bodyH * 0.5, r: Math.max(54, 72 * o.scale) };
    return stepped;
  }

  /**
   * Dùng các bảng hoạt ảnh mới cho: phản ứng khi chạm, ngồi nhàn rỗi và bước đi. Trả false khi dáng này chưa có bảng
   * hoặc bảng chưa tải xong (khi đó dùng ảnh cũ ở drawSprite).
   */
  private drawSheet(g: G, o: CatPose, pose: CatAction, runHop: number, happyHop: number): boolean {
    const react = o.react ?? -1;
    const reacting = !o.calm && react >= 0 && react < REACT_LEN && (pose === 'sit' || pose === 'purr' || pose === 'lookup' || (pose === 'walk' && this.pace < 0.3));
    if (pose === 'curl') {
      const wake = o.wake ?? -1;
      const asleep = o.calm ? 0
        : wake >= 0 && wake < clipLength(WAKE) ? clipFrame(WAKE, wake)
        : react >= 0 && react < clipLength(STIR) ? clipFrame(STIR, react)
        : clipFrame(SLEEP, o.t % clipLength(SLEEP));
      return drawCell(g, 'cat-sleep', asleep, 0, 3 * o.scale, SLEEP_CELL * o.scale, this.facing) !== null;
    }
    let id: 'cat-react' | 'cat-idle' | 'cat-walk';
    let frame: number;
    let cell: number;
    if (reacting) {
      id = 'cat-react';
      frame = clipFrame(REACT, react);
      cell = REACT_CELL;
    } else if (pose === 'sit' && o.happy <= 0.2) {
      id = 'cat-idle';
      frame = o.calm ? 0 : clipFrame(IDLE, o.t % IDLE_LEN);
      cell = IDLE_CELL;
    } else if (pose === 'walk') {
      id = 'cat-walk';
      frame = this.pace > 0.3 && !o.calm ? Math.floor(this.walkPos) % 7 : 0;
      cell = WALK_CELL;
    } else {
      return false;
    }
    const k = o.scale;
    const hop = id === 'cat-react' ? 0 : happyHop;
    g.save();
    g.translate(0, -(runHop + hop));
    g.scale(this.facing, 1);
    if (o.tilt) g.rotate(o.tilt);
    const box = drawCell(g, id, frame, 0, 3 * k, cell * k);
    if (box && o.carry) {
      const [mx, my] = MOUTH[id][frame];
      g.save();
      g.translate((mx - 0.5) * box.w, my * box.h - box.foot + 3 * k + 4 * k);
      g.rotate(id === 'cat-walk' ? 0.12 : 0.16);
      drawEnvelope(g, k * 0.78);
      g.restore();
    }
    g.restore();
    return box !== null;
  }

  private drawSprite(g: G, o: CatPose, pose: CatAction, runHop: number, happyHop: number) {
    if (this.drawSheet(g, o, pose, runHop, happyHop)) return;
    let img: HTMLImageElement;
    let mouthX = 0.44;
    let mouthY = 0.62;
    let pitch = o.tilt ?? 0;

    if (pose === 'curl') {
      if (ready(EXTRA.curl)) {
        img = EXTRA.curl;
      } else {
        img = ready(EXTRA.purr1) ? EXTRA.purr1 : SIT;
      }
      mouthX = 0.4;
      mouthY = 0.55;
    } else if (pose === 'purr' || (pose === 'sit' && o.happy > 0.2 && ready(EXTRA.purr1) && ready(EXTRA.purr2))) {
      if (ready(EXTRA.purr1) && ready(EXTRA.purr2)) {
        img = Math.floor(o.t * 3.2) % 2 === 0 ? EXTRA.purr1 : EXTRA.purr2;
      } else {
        img = SIT;
      }
      mouthX = 0.41;
      mouthY = 0.69;
    } else if (pose === 'lookup') {
      if (ready(EXTRA.lookup)) {
        img = EXTRA.lookup;
      } else {
        img = SIT;
        pitch = -0.075;
      }
      mouthX = 0.41;
      mouthY = 0.72;
    } else if (pose === 'sit') {
      img = SIT;
      mouthX = 0.41;
      mouthY = 0.69;
    } else if (pose === 'drop') {
      img = ready(EXTRA.drop) ? EXTRA.drop : CROUCH;
      mouthX = 0.42;
      mouthY = 0.17;
    } else if (pose === 'crouch') {
      img = CROUCH;
      mouthX = 0.42;
      mouthY = 0.17;
    } else if (pose === 'pounce') {
      img = ready(EXTRA.pounce) ? EXTRA.pounce : RUN;
      mouthX = 0.45;
      mouthY = 0.62;
      if (!ready(EXTRA.pounce)) pitch -= 0.08;
    } else if (pose === 'run') {
      const seq = [RUN, WALK[0], RUN, WALK[2]];
      img = this.pace > 0.25 ? seq[Math.floor(this.phase * 4) % 4] : RUN;
      mouthX = img === RUN ? 0.45 : 0.44;
      mouthY = 0.62;
      if (!o.calm) pitch += Math.cos(this.phase * Math.PI * 2) * 0.055 * this.pace;
    } else {
      const seq = [WALK[0], WALK[1], WALK[2], WALK[1]];
      img = this.pace > 0.3 ? seq[Math.floor(this.phase * 4) % 4] : WALK[0];
      mouthX = 0.44;
      mouthY = 0.62;
    }

    const k = (118 * o.scale) / WALK[0].naturalHeight;
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;

    const slowBreath = pose === 'curl' ? 0.016 : 0;
    const breathe = o.calm || slowBreath === 0 ? 1 : 1 + Math.sin(o.t * 1.5) * slowBreath;
    const purrSq = o.calm ? 1 : 1 + Math.sin(o.happy * Math.PI) * 0.045;

    g.translate(0, -(runHop + happyHop));
    g.scale(this.facing, 1);
    if (pitch) g.rotate(pitch);
    g.scale(1 / Math.sqrt(purrSq), breathe * purrSq);
    g.drawImage(img, -w / 2, -h + 3 * o.scale, w, h);

    if (o.carry) {
      g.save();
      g.translate(w * mouthX, -h * mouthY + 5 * o.scale);
      g.rotate(pose === 'crouch' || pose === 'drop' ? -0.08 : 0.16);
      drawEnvelope(g, o.scale * 0.78);
      g.restore();
    }
  }

  private fallbackWalk(g: G, o: CatPose) {
    const bob = -Math.abs(Math.sin(this.phase * Math.PI * 4)) * 2.5 * this.pace;
    const foot = (offset: number, hipX: number): { x: number; lift: number } => {
      const u = (this.phase + offset) % 1;
      if (u < DUTY) return { x: hipX + (STRIDE / 2 - (STRIDE * u) / DUTY) * this.pace, lift: 0 };
      const v = (u - DUTY) / (1 - DUTY);
      return { x: hipX + (v - 0.5) * STRIDE * this.pace, lift: Math.sin(v * Math.PI) * 13 * this.pace };
    };
    const leg = (offset: number, hipX: number, hind: boolean, color: string) => {
      const f = foot(offset, hipX);
      const hip: Point = [hipX, -52 + bob];
      const paw: Point = [f.x, -6 - f.lift];
      const knee: Point = [(hip[0] + paw[0]) / 2 + (hind ? -9 : 3 + f.lift * 0.35), (hip[1] + paw[1]) / 2];
      this.limb(g, hip, knee, paw, color);
    };

    leg(0.5, -26, true, SHADE);
    leg(0.75, 40, false, SHADE);
    this.tail(g, [
      [-48, -66 + bob], [-86, -64 + bob], [-94, -96 + bob],
      [-76 + Math.sin(o.t * 2.2) * 9, -112 + bob],
    ]);

    g.beginPath();
    g.moveTo(-52, -60 + bob);
    g.bezierCurveTo(-52, -86 + bob, -20, -84 + bob, 4, -78 + bob);
    g.bezierCurveTo(24, -76 + bob, 40, -86 + bob, 50, -72 + bob);
    g.bezierCurveTo(60, -52 + bob, 46, -36 + bob, 24, -36 + bob);
    g.bezierCurveTo(4, -32 + bob, -18, -32 + bob, -34, -36 + bob);
    g.bezierCurveTo(-50, -40 + bob, -52, -50 + bob, -52, -60 + bob);
    this.paint(g, -82, -34);

    leg(0, -34, true, FUR);
    leg(0.25, 32, false, FUR);
    this.collar(g, 40, -70 + bob);
    this.head(g, 52, -88 + bob, o);
  }

  private fallbackSit(g: G, o: CatPose) {
    const breathe = Math.sin(o.t * 2) * 0.8;
    g.beginPath();
    g.moveTo(22, -86);
    g.bezierCurveTo(-8, -80 - breathe, -42, -52, -40, -24);
    g.bezierCurveTo(-40, -6, -24, -2, -10, -3);
    g.lineTo(32, -3);
    g.bezierCurveTo(38, -20, 46, -44, 40, -66);
    g.closePath();
    this.paint(g, -84, -2);

    this.limb(g, [18, -46], [19, -26], [20, -6], SHADE);
    this.limb(g, [33, -46], [34, -26], [36, -6], FUR);
    this.tail(g, [[-34, -10], [-70, -6], [-30, 4], [10 + Math.sin(o.t * 1.8) * 5, -4]]);
    this.collar(g, 28, -76);
    this.head(g, 32, -100, o);
  }

  private paint(g: G, top: number, bottom: number) {
    const fill = g.createLinearGradient(0, top, 0, bottom);
    fill.addColorStop(0.4, FUR);
    fill.addColorStop(1, SHADE);
    g.fillStyle = fill;
    g.strokeStyle = LINE;
    g.lineWidth = 2.2;
    g.fill();
    g.stroke();
  }

  private limb(g: G, hip: Point, knee: Point, paw: Point, color: string) {
    const line = (from: Point, width: number, stroke: string) => {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(...from);
      g.quadraticCurveTo(...knee, ...paw);
      g.stroke();
    };
    const mid: Point = [(hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2];
    line(mid, 15.5, LINE);
    line(hip, 11.5, color);
    g.beginPath();
    g.ellipse(paw[0] + 3, paw[1] + 1, 9, 6, 0, 0, Math.PI * 2);
    g.fillStyle = color;
    g.strokeStyle = LINE;
    g.lineWidth = 2;
    g.fill();
    g.stroke();
  }

  private tail(g: G, [a, b, c, d]: Point[]) {
    for (const [width, color] of [[17, LINE], [13, FUR]] as const) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(...a);
      g.bezierCurveTo(...b, ...c, ...d);
      g.stroke();
    }
  }

  private collar(g: G, x: number, y: number) {
    g.strokeStyle = RED;
    g.lineWidth = 6.5;
    g.beginPath();
    g.moveTo(x - 10, y - 9);
    g.quadraticCurveTo(x - 2, y + 8, x + 15, y + 3);
    g.stroke();
    g.fillStyle = '#e9b949';
    g.strokeStyle = LINE;
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(x + 9, y + 10, 4.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  private head(g: G, x: number, y: number, o: CatPose) {
    g.save();
    g.translate(x, y);
    for (const [left, tipX] of [[-22, -20], [4, 20]]) {
      g.beginPath();
      g.moveTo(left, -12);
      g.lineTo(tipX, -38);
      g.lineTo(left + 18, -20);
      g.closePath();
      this.paint(g, -38, 0);
      g.fillStyle = PINK;
      g.beginPath();
      g.moveTo(left + 5, -17);
      g.lineTo(tipX * 0.95, -31);
      g.lineTo(left + 13, -21);
      g.fill();
    }
    g.beginPath();
    g.ellipse(0, 0, 26, 23, 0, 0, Math.PI * 2);
    this.paint(g, -24, 26);

    const blink = o.t % 4 < 0.14 || o.happy > 0.35 || o.action === 'curl';
    for (const ex of [1, 17]) {
      if (blink) {
        g.strokeStyle = LINE;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(ex - 4, -2);
        g.quadraticCurveTo(ex, o.happy > 0.35 ? -6 : -2, ex + 4, -2);
        g.stroke();
        continue;
      }
      g.fillStyle = '#3f6c9c';
      g.beginPath();
      g.ellipse(ex, -2, 3.8, 5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = FUR;
      g.beginPath();
      g.arc(ex + 1.2, -4, 1.3, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = PINK;
    g.beginPath();
    g.ellipse(21, 6, 3.4, 2.4, 0, 0, Math.PI * 2);
    g.fill();
    if (o.carry) {
      g.translate(22, 16);
      drawEnvelope(g, 0.85);
    }
    g.restore();
  }
}
