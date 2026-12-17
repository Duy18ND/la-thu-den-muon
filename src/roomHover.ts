/**
 * Lớp xem trước khi rê chuột trong phòng kỷ niệm (cảnh 7, chỉ máy tính).
 * Chỉ dùng nút DOM và textContent, không bao giờ dùng innerHTML. Mọi thẻ đều pointer-events: none để không cản bấm.
 */
import { clipFrame, clipLength, SHEETS } from './anim';
import type { Effects } from './fx';
import type { Picture } from './photos';
import type { SpotId } from './room';
import { drawCell, startSheets } from './sheet2d';

const STOCKING_CLIP: [number, number][] = [[0, 0.45], [1, 0.16], [2, 0.2], [1, 0.16], [0, 0.16], [6, 1.8]];
const MARGIN = 14;
const GAP = 14;

interface RectLike { left: number; top: number; right: number; bottom: number; width: number; height: number }

export interface RoomHoverHost {
  root: HTMLElement;
  effects: Effects;
  calm: boolean;
  recipientName: string;
  linePictures(): Picture[];
  globePicture(): Picture | null;
  trunkInfo(): { count: number; isOwn: boolean };
  isPlayingMusic(): boolean;
  isDialogOpen(): boolean;
  prepare(): Promise<void>;
}

export interface RoomHoverController {
  show(id: SpotId | null, box: DOMRect | null): void;
  hide(): void;
  refresh(): void;
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Vùng an toàn không đè lên lời kể trên cùng hay thanh hành trình dưới đáy. */
function safeBounds() {
  const hud = document.getElementById('story-hud')?.getBoundingClientRect();
  const bar = document.getElementById('journey')?.getBoundingClientRect();
  const top = Math.max(MARGIN, hud ? Math.round(hud.bottom) + 10 : 96);
  const bottom = Math.min(innerHeight - MARGIN, bar && bar.height > 0 ? Math.round(bar.top) - 10 : innerHeight - 54);
  return { left: MARGIN, right: innerWidth - MARGIN, top, bottom };
}

/** Đặt thẻ cạnh khung vật: ưu tiên đặt ngang (trái/phải) hoặc dọc (dưới/trên), tự lật để luôn nằm trọn trong màn hình. */
function placeCard(anchor: RectLike, cardW: number, cardH: number, prefer: 'side' | 'below' | 'above') {
  const safe = safeBounds();
  const cx = (anchor.left + anchor.right) / 2;
  const cy = (anchor.top + anchor.bottom) / 2;
  let x = cx - cardW / 2;
  let y = anchor.bottom + GAP;

  if (prefer === 'side') {
    const spaceRight = safe.right - anchor.right - GAP;
    const spaceLeft = anchor.left - safe.left - GAP;
    if (spaceRight >= cardW || spaceRight >= spaceLeft) {
      x = anchor.right + GAP;
    } else {
      x = anchor.left - GAP - cardW;
    }
    y = cy - cardH / 2;
  } else if (prefer === 'below') {
    if (anchor.bottom + GAP + cardH <= safe.bottom) {
      y = anchor.bottom + GAP;
    } else if (anchor.top - GAP - cardH >= safe.top) {
      y = anchor.top - GAP - cardH;
    } else {
      // Nếu cả trên lẫn dưới đều chật thì đặt ngang cạnh tấm ảnh.
      x = anchor.right + GAP + cardW <= safe.right ? anchor.right + GAP : anchor.left - GAP - cardW;
      y = cy - cardH / 2;
    }
  } else {
    if (anchor.top - GAP - cardH >= safe.top) {
      y = anchor.top - GAP - cardH;
    } else {
      y = anchor.bottom + GAP;
    }
  }

  x = clamp(x, safe.left, Math.max(safe.left, safe.right - cardW));
  y = clamp(y, safe.top, Math.max(safe.top, safe.bottom - cardH));
  return { x: Math.round(x), y: Math.round(y) };
}

export function attachRoomHover(host: RoomHoverHost): RoomHoverController {
  const card = make('div', 'rh-card');
  card.id = 'room-hover';
  card.setAttribute('aria-hidden', 'true');
  if (host.calm) card.dataset.calm = '1';
  card.hidden = true;
  host.root.append(card);

  let activeId: SpotId | null = null;
  let activeBox: DOMRect | null = null;
  let activeLineSlot = -2;
  let rafId = 0;
  let hideTimer = 0;
  let gen = 0;

  /** Cache ảnh đã giải mã theo đối tượng Picture để rê lại tức thì, không tạo lại blob/decode thừa. */
  const imgCache = new WeakMap<Picture, HTMLImageElement>();

  const loadDecoded = async (pic: Picture): Promise<HTMLImageElement | null> => {
    const cached = imgCache.get(pic);
    if (cached) return cached;
    try {
      const url = await pic.load();
      const img = new Image();
      img.src = url;
      await img.decode();
      imgCache.set(pic, img);
      return img;
    } catch {
      return null;
    }
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const setPos = (x: number, y: number) => {
    card.style.setProperty('--rh-x', `${x}px`);
    card.style.setProperty('--rh-y', `${y}px`);
  };

  const reveal = (anchor: RectLike, prefer: 'side' | 'below' | 'above') => {
    clearTimeout(hideTimer);
    card.hidden = false;
    const w = Math.max(120, card.offsetWidth || 220);
    const h = Math.max(48, card.offsetHeight || 84);
    const pos = placeCard(anchor, w, h, prefer);
    setPos(pos.x, pos.y);
    if (host.calm) {
      card.classList.add('show');
    } else {
      // Ép trình duyệt chốt tọa độ trước khi bật lớp show để chỉ chuyển động transform/opacity.
      void card.offsetWidth;
      card.classList.add('show');
    }
  };

  const hide = () => {
    gen++;
    activeId = null;
    activeBox = null;
    activeLineSlot = -2;
    stopLoop();
    card.classList.remove('show');
    clearTimeout(hideTimer);
    if (host.calm) {
      card.hidden = true;
      card.replaceChildren();
    } else {
      hideTimer = window.setTimeout(() => {
        if (!activeId) {
          card.hidden = true;
          card.replaceChildren();
        }
      }, 170);
    }
  };

  const setupCanvas = (canvas: HTMLCanvasElement, w: number, h: number) => {
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const g = canvas.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingQuality = 'high';
    return g;
  };

  /** Phóng xem đôi tất đỏ: hoạt ảnh tất rung nhẹ + dòng hé mở hai điều ước. */
  const renderStocking = (box: DOMRect, myGen: number) => {
    card.className = 'rh-card rh-stocking';
    const canvas = make('canvas', 'rh-canvas');
    const title = make('strong', 'rh-title', 'Đôi tất đỏ');
    const teaser = make('p', 'rh-sub', `Hai điều ước ấm dành riêng cho ${host.recipientName}…`);
    const cue = make('span', 'rh-cue', 'Bấm để mở lời chúc');
    card.replaceChildren(canvas, title, teaser, cue);

    const w = 132;
    const h = 138;
    const g = setupCanvas(canvas, w, h);
    const foot = SHEETS.stocking.foot;
    const clipLen = clipLength(STOCKING_CLIP);
    const start = performance.now();
    // Bảo đảm bảng hoạt ảnh bắt đầu tải ngay cả khi nhảy thẳng vào cảnh 7 bằng ?p= trước khi cảnh 1 xong.
    startSheets();

    let tries = 0;
    const paint = () => {
      if (myGen !== gen) return;
      const t = host.calm ? 0 : (performance.now() - start) / 1000;
      g.clearRect(0, 0, w, h);
      const frame = host.calm ? 0 : clipFrame(STOCKING_CLIP, t % clipLen);
      const drawn = drawCell(g, 'stocking', frame, w / 2, h * foot, h);
      // Ở ?calm vẫn đợi tới khi stocking.webp tải xong để vẽ khung 0 lần đầu rồi dừng hẳn.
      if (!host.calm || (!drawn && ++tries < 600)) {
        rafId = requestAnimationFrame(paint);
      } else {
        rafId = 0;
      }
    };
    paint();
    reveal(box, 'side');
  };

  /** Kính lúp tròn cho quả cầu tuyết: tuyết xoáy nhẹ phủ lên tấm ảnh kỷ niệm. */
  const renderGlobe = (box: DOMRect, myGen: number) => {
    card.className = 'rh-card rh-globe';
    const canvas = make('canvas', 'rh-canvas rh-globe-canvas');
    const title = make('strong', 'rh-title', 'Quả cầu tuyết');
    const sub = make('p', 'rh-sub', 'Lắc nhẹ, một ngày cũ hiện ra…');
    const cue = make('span', 'rh-cue', 'Bấm để xem cỡ lớn');
    card.replaceChildren(canvas, title, sub, cue);

    const size = 148;
    const mid = size / 2;
    const r = mid - 4;
    const g = setupCanvas(canvas, size, size);
    const flakes = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 37) % 97) / 97,
      y: ((i * 53) % 89) / 89,
      r: 1 + (i % 3) * 0.65,
      v: 0.14 + (i % 5) * 0.04,
      d: i * 0.9,
    }));
    let picImg: HTMLImageElement | null = null;
    const start = performance.now();

    const paint = () => {
      if (myGen !== gen) return;
      const t = host.calm ? 0 : (performance.now() - start) / 1000;
      g.clearRect(0, 0, size, size);
      g.save();
      g.beginPath();
      g.arc(mid, mid, r, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = '#cfe0ea';
      g.fillRect(0, 0, size, size);
      if (picImg) {
        const k = Math.max(size / picImg.naturalWidth, size / picImg.naturalHeight);
        const pw = picImg.naturalWidth * k;
        const ph = picImg.naturalHeight * k;
        g.drawImage(picImg, (size - pw) / 2, (size - ph) * (ph > size ? 0.4 : 0.5), pw, ph);
      }
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (const f of flakes) {
        const y = (f.y + t * f.v) % 1;
        const x = f.x + (host.calm ? 0 : Math.sin(t * 2.2 + f.d) * 0.045);
        g.beginPath();
        g.arc(x * size, y * size, f.r, 0, Math.PI * 2);
        g.fill();
      }
      const glass = g.createRadialGradient(size * 0.35, size * 0.28, size * 0.05, mid, mid, r);
      glass.addColorStop(0, 'rgba(255,255,255,0.38)');
      glass.addColorStop(0.38, 'rgba(255,255,255,0)');
      glass.addColorStop(0.8, 'rgba(40,60,90,0)');
      glass.addColorStop(1, 'rgba(40,60,90,0.4)');
      g.fillStyle = glass;
      g.fillRect(0, 0, size, size);
      g.restore();

      g.strokeStyle = '#8a5a35';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(mid, mid, r, 0, Math.PI * 2);
      g.stroke();

      if (!host.calm) rafId = requestAnimationFrame(paint);
    };
    paint();
    reveal(box, 'side');

    void host.prepare().then(async () => {
      if (myGen !== gen) return;
      const pic = host.globePicture();
      if (!pic) return;
      if (pic.caption) sub.textContent = pic.caption;
      const decoded = await loadDecoded(pic);
      if (myGen !== gen || !decoded) return;
      picImg = decoded;
      if (host.calm) paint();
    });
  };

  /** Phóng xem từng tấm ảnh trên dây dưới bệ lò sưởi theo effects.hoveredLineSlot. */
  const renderLineSlot = (slot: number, fallbackBox: DOMRect, myGen: number) => {
    const pics = host.linePictures();
    const slotBox = slot >= 0 ? host.effects.lineSlotBox(slot) : null;
    const pic = slot >= 0 ? pics[slot] : undefined;

    if (!slotBox || !pic) {
      card.className = 'rh-card rh-hint';
      card.replaceChildren(
        make('strong', 'rh-title', 'Dây ảnh kỷ niệm'),
        make('p', 'rh-sub', 'Rê vào từng tấm để phóng xem · Bấm mở album'),
      );
      reveal(fallbackBox, 'below');
      return;
    }

    card.className = 'rh-card rh-polaroid';
    const frame = make('div', 'rh-photo-frame');
    const img = make('img', 'rh-photo');
    img.alt = pic.caption || `Ảnh ${slot + 1}`;
    const ratio = clamp(pic.w / Math.max(1, pic.h), 0.72, 1.5);
    img.style.aspectRatio = String(ratio);
    frame.append(img);

    const cap = make('p', 'rh-caption', pic.caption || `Ảnh kỷ niệm ${slot + 1}/4`);
    const cue = make('span', 'rh-cue', 'Bấm để xem cả dây ảnh');
    card.replaceChildren(frame, cap, cue);

    const anchor: RectLike = {
      left: slotBox.x - slotBox.w / 2,
      right: slotBox.x + slotBox.w / 2,
      top: slotBox.y - slotBox.h / 2,
      bottom: slotBox.y + slotBox.h / 2,
      width: slotBox.w,
      height: slotBox.h,
    };
    reveal(anchor, 'below');

    const slotGen = myGen;
    void loadDecoded(pic).then((decoded) => {
      if (slotGen !== gen || activeId !== 'line' || activeLineSlot !== slot || !decoded) return;
      img.src = decoded.src;
      img.classList.add('ready');
    });
  };

  const startLineWatch = (box: DOMRect, myGen: number) => {
    activeLineSlot = -2;
    const tick = () => {
      if (myGen !== gen || activeId !== 'line') return;
      const slot = host.effects.hoveredLineSlot;
      if (slot !== activeLineSlot) {
        activeLineSlot = slot;
        renderLineSlot(slot, box, myGen);
      }
      rafId = requestAnimationFrame(tick);
    };
    void host.prepare().then(() => {
      if (myGen !== gen || activeId !== 'line') return;
      activeLineSlot = -2;
      renderLineSlot(host.effects.hoveredLineSlot, box, myGen);
    });
    tick();
  };

  /** Thẻ gợi ý giấy ấm cho các vật còn lại trong phòng. */
  const renderHint = (id: Exclude<SpotId, 'stocking' | 'globe' | 'line'>, box: DOMRect, myGen: number) => {
    let title = '';
    let sub = '';
    let prefer: 'side' | 'below' | 'above' = 'above';

    if (id === 'tree') {
      title = 'Cây thông kỷ niệm';
      sub = 'Cây thông 3D, vòng ảnh & 5 kỷ vật · Bấm để mở';
      prefer = 'side';
    } else if (id === 'cocoa') {
      title = 'Cốc cacao nóng';
      sub = 'Vẫn còn bốc khói ấm · Bấm xem lời nhắn';
      prefer = 'above';
    } else if (id === 'gramophone') {
      title = 'Máy hát đĩa';
      sub = host.isPlayingMusic() ? 'Đang phát hộp nhạc · Bấm để dừng' : 'Bấm để bật khúc nhạc đêm Noel';
      prefer = 'side';
    } else if (id === 'trunk') {
      const info = host.trunkInfo();
      title = 'Rương kỷ niệm';
      sub = info.count > 0
        ? (info.isOwn ? `Còn ${info.count} ảnh kỷ niệm bên trong · Bấm mở rương` : `${info.count} khung hình chuyến đi của Bông · Bấm mở`)
        : 'Chứa những tấm ảnh kỷ niệm · Bấm mở rương';
      prefer = 'above';
      if (info.count === 0) {
        void host.prepare().then(() => {
          if (myGen === gen && activeId === 'trunk' && activeBox) renderHint('trunk', activeBox, myGen);
        });
      }
    } else if (id === 'cat') {
      title = 'Mèo Bông đang ngủ';
      sub = 'Bấm để xem Bông đang mơ lại chuyến đi';
      prefer = 'above';
    } else if (id === 'letter') {
      title = `Tấm thiệp của ${host.recipientName}`;
      sub = 'Bấm để mở phong thư đêm Noel';
      prefer = 'above';
    }

    card.className = 'rh-card rh-hint';
    card.replaceChildren(make('strong', 'rh-title', title), make('p', 'rh-sub', sub));
    reveal(box, prefer);
  };

  const renderActive = () => {
    if (!activeId || !activeBox || host.isDialogOpen()) {
      hide();
      return;
    }
    stopLoop();
    const myGen = ++gen;
    const id = activeId;
    const box = activeBox;

    if (id === 'stocking') renderStocking(box, myGen);
    else if (id === 'globe') renderGlobe(box, myGen);
    else if (id === 'line') startLineWatch(box, myGen);
    else renderHint(id, box, myGen);
  };

  const show = (id: SpotId | null, box: DOMRect | null) => {
    if (!id || !box || host.isDialogOpen()) {
      hide();
      return;
    }
    activeId = id;
    activeBox = box;
    renderActive();
  };

  const refresh = () => {
    if (!activeId || !activeBox) return;
    if (host.isDialogOpen()) { hide(); return; }
    if (activeId === 'gramophone' || activeId === 'trunk') renderActive();
  };

  addEventListener('resize', () => { if (activeId) hide(); }, { passive: true });

  return { show, hide, refresh };
}
