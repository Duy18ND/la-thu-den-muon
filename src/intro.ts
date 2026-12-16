/**
 * Màn mở đầu trên phong thư: dấu bưu điện đóng xuống, Bông bước vào, rình rồi nhảy vào con tem.
 * Mọi thứ là hàm của t (tiến độ đoạn mở đầu 0..1, đi từ cuộn) nên lăn ngược là tua lại.
 * Chỉ có tuyết trong tem và nhịp thở của Bông là chạy theo thời gian.
 */
import { Cat, type CatAction } from './cat';
import { envelopeLayout } from './envelope';

/** Mốc theo t. Cú zoom vào tem (stage.ts) bắt đầu ngay sau khi Bông biến mất. */
export const INTRO_ZOOM_START = 0.5;
const POSTMARK = [0.04, 0.16] as const;
const WALK = [0.12, 0.34] as const;
const CROUCH = [0.34, 0.42] as const;
const POUNCE = [0.42, 0.5] as const;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (x: number) => x * x * (3 - 2 * x);
const span = (t: number, [a, b]: readonly [number, number]) => clamp((t - a) / (b - a));

export interface IntroState { w: number; h: number; t: number; time: number; dt: number; calm: boolean }

export function drawIntro(g: CanvasRenderingContext2D, cat: Cat, o: IntroState) {
  if (o.t > INTRO_ZOOM_START + 0.1) return;
  const { w, h, t } = o;
  const L = envelopeLayout(w, h);
  const cx = L.sx + L.sw / 2;
  const cy = L.sy + L.sh / 2;
  const fade = 1 - span(t, [INTRO_ZOOM_START, INTRO_ZOOM_START + 0.08]);

  g.save();
  g.globalAlpha = fade;
  stampSnow(g, L, o);
  impact(g, cx, cy, L.sh, t);
  postmark(g, L, t);
  g.restore();

  // Bông
  const size = Math.min(w, h);
  const scale = clamp(size / 600, 0.85, 1.4);
  const ground = h * 0.925;
  // Màn ngang: Bông ngồi sau chữ tựa (bắt đầu ở 8%, dài khoảng 0,44 cạnh ngắn, xem envelope.ts) để tai không đè lên chữ.
  const home = L.portrait ? w * 0.18 : Math.max(w * 0.3, w * 0.08 + size * 0.44 + 20);
  let x = home, y = ground, s = scale, alpha = 1;
  let action: CatAction = 'walk';
  if (t >= WALK[0] && t < CROUCH[0]) {
    x = lerp(home, cx, smooth(span(t, WALK)));
  } else if (t >= CROUCH[0]) {
    x = cx;
    action = 'crouch';
  }
  if (t >= POUNCE[0]) {
    const k = span(t, POUNCE);
    action = 'pounce';
    x = lerp(cx, cx, k);
    y = lerp(ground, cy, 1 - (1 - k) * (1 - k)) - Math.sin(k * Math.PI) * h * 0.06;
    s = scale * lerp(1, 0.4, smooth(clamp((k - 0.45) / 0.55)));
    alpha = 1 - clamp((k - 0.8) / 0.2);
  }
  if (alpha <= 0.01) return;
  g.save();
  g.globalAlpha = alpha;
  // Lúc ngồi chờ, ngực Bông phập phồng nhẹ
  if (t < WALK[0] && !o.calm) {
    g.translate(x, y);
    g.scale(1, 1 + Math.sin(o.time * 2.2) * 0.012);
    g.translate(-x, -y);
  }
  cat.draw(g, { x, ground: y, scale: s, forward: 1, action, carry: false, happy: 0, calm: o.calm, t: o.time, dt: o.dt });
  g.restore();
}

/** Tuyết rơi trong ô tem cho tem "sống". */
function stampSnow(g: CanvasRenderingContext2D, L: ReturnType<typeof envelopeLayout>, o: IntroState) {
  if (o.calm) return;
  g.save();
  g.beginPath();
  g.rect(L.sx, L.sy, L.sw, L.sh);
  g.clip();
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 18; i++) {
    const speed = 0.045 + (i % 5) * 0.012;
    const fx = (i * 0.618034) % 1;
    const fy = (o.time * speed + i * 0.37) % 1;
    const x = L.sx + (fx + Math.sin(o.time * 0.9 + i) * 0.02) * L.sw;
    g.globalAlpha = 0.85;
    g.beginPath();
    g.arc(x, L.sy + fy * L.sh, 1 + (i % 3) * 0.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** Vòng sáng lan ra từ giữa tem khi Bông chạm vào. */
function impact(g: CanvasRenderingContext2D, cx: number, cy: number, sh: number, t: number) {
  const k = clamp((t - (POUNCE[1] - 0.03)) / 0.14);
  if (k <= 0 || k >= 1) return;
  g.strokeStyle = `rgba(255,222,140,${((1 - k) * 0.85).toFixed(3)})`;
  g.lineWidth = 3 * (1 - k) + 1;
  g.beginPath();
  g.arc(cx, cy, lerp(sh * 0.05, sh * 0.75, smooth(k)), 0, Math.PI * 2);
  g.stroke();
}

/** Dấu bưu điện: hai vòng mực, chữ cong, ngày gửi và mấy vạch gợn sóng. Đóng xuống từ 1,6 lần về 1. */
function postmark(g: CanvasRenderingContext2D, L: ReturnType<typeof envelopeLayout>, t: number) {
  const k = smooth(span(t, POSTMARK));
  if (k <= 0) return;
  const r = Math.min(L.sw, L.sh * 1.4) * 0.19;
  const x = L.sx + L.sw * 0.86;
  const y = L.sy + L.sh * 0.92;
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha *= 0.86 * k;
  g.translate(x, y);
  g.rotate(lerp(-14, -8, k) * (Math.PI / 180));
  g.scale(lerp(1.6, 1, k), lerp(1.6, 1, k));
  const ink = '#6b2a28';
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = Math.max(1.5, r * 0.07);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
  g.lineWidth = Math.max(1, r * 0.035);
  g.beginPath(); g.arc(0, 0, r * 0.74, 0, Math.PI * 2); g.stroke();
  g.font = `700 ${r * 0.2}px "Noto Serif", serif`;
  g.textAlign = 'center';
  arcText(g, 'BƯU ĐIỆN NOEL', r * 0.86, -Math.PI / 2, 1);
  arcText(g, '★ MỘT LÁ THƯ ★', r * 0.86, Math.PI / 2, -1);
  g.font = `700 ${r * 0.3}px "Noto Serif", serif`;
  g.fillText('25 XII', 0, r * 0.04);
  g.font = `600 ${r * 0.2}px "Noto Serif", serif`;
  g.fillText('2026', 0, r * 0.32);
  // vạch huỷ tem chạy sang trái, qua mặt tem
  g.lineWidth = Math.max(1.5, r * 0.06);
  g.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    g.beginPath();
    for (let j = 0; j <= 20; j++) {
      const px = -r * 1.05 - (j / 20) * r * 2.3;
      const py = i * r * 0.28 + Math.sin(j * 0.9 + i) * r * 0.06;
      if (j === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.stroke();
  }
  g.restore();
}

/** Chữ chạy cong theo một cung quanh gốc. dir 1: chữ ngửa lên trên, -1: chữ nằm dưới vòng. */
function arcText(g: CanvasRenderingContext2D, text: string, radius: number, mid: number, dir: 1 | -1) {
  const step = (g.measureText('M').width * 1.05) / radius;
  const start = mid - (dir * step * (text.length - 1)) / 2;
  [...text].forEach((ch, i) => {
    const a = start + dir * step * i;
    g.save();
    g.rotate(a + Math.PI / 2);
    g.translate(0, dir === 1 ? -radius : radius);
    if (dir === -1) g.rotate(Math.PI);
    g.fillText(ch, 0, 0);
    g.restore();
  });
}
