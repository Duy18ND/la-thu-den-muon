import '@fontsource/noto-serif/400-italic.css';
import '@fontsource/noto-serif/600.css';
import '@fontsource/noto-serif/700.css';
import './style.css';
import { showCaption } from './caption';
import { paintEnvelope } from './envelope';
import { Effects, startSprites, type Pointer } from './fx';
import { FALLBACK, loadGift, type Gift } from './gift';
import { MEMORY_TOTAL, MemoryRoom, closeOnBackdrop } from './memory';
import { ROOM_SCENE } from './room';
import { SecretEnding } from './secret';
import { SoundEngine } from './sound';
import { Stage, isPortrait } from './stage';
import { CAPTIONS, KEEPSAKES, SCENES, frameAt, sceneTargetP, type Frame, type KeepsakeId } from './story';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
const calm = params.has('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
// ?thu-thach: không vệt sáng mời chạm, không bộ đếm. Chỉ khó thêm, không chặn đường đọc thư.
const hard = params.has('thu-thach');
document.body.classList.toggle('thu-thach', hard);
let gift: Gift = FALLBACK; // thay bằng lời chúc của người nhận trước khi chạy start()

// Dán link của người khác vào cùng tab mà chỉ khác phần sau dấu #: trình duyệt không tự tải lại.
addEventListener('hashchange', () => location.reload());
const caption = $('caption');
const promptEl = $('prompt');
const journey = $('journey');
const openButton = $<HTMLButtonElement>('open');
const letter = $<HTMLDialogElement>('letter');
const showLetterText = () => {
  $('letter-name').textContent = `Gửi ${gift.t},`;
  $('letter-text').textContent = gift.l;
  $('letter-sign').textContent = `Chúc ${gift.t} một mùa Giáng Sinh thật ấm, nhiều tiếng cười — từ Bông (đã hứa bớt leo trèo) và người gửi lá thư này.`;
};

const formatName = (text: string) => text.replace(/\{ten\}/g, () => gift.t); // dạng hàm: tên có ký tự $ vẫn hiện đúng

const FALLBACK_SVG: Record<KeepsakeId | 'wreath', string> = {
  bell: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 4a5 5 0 0 0-5 5v4l-2 3h14l-2-3V9a5 5 0 0 0-5-5Z" fill="#e9b949" stroke="#6f5a55" stroke-width="1.6"/><circle cx="12" cy="18.5" r="2" fill="#b73535"/></svg>',
  ribbon: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 11c-2.5-4-7-4-7-1s4.5 3 7 1c2.5 2 7 2 7-1s-4.5-3-7 1Zm0 0-3.5 8m3.5-8 3.5 8" stroke="#b73535" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  holly: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 13C7 12 4 8 5 5c3 1 6 3 7 8Zm0 0c5-1 8-5 7-8-3 1-6 3-7 8Z" fill="#2f6b47" stroke="#204830" stroke-width="1.4"/><circle cx="12" cy="15" r="2.2" fill="#c63b3b"/><circle cx="9.5" cy="17.2" r="2" fill="#b73535"/><circle cx="14.5" cy="17.2" r="2" fill="#b73535"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none"><path d="m12 2.8 2.4 5.8 6.2.6-4.7 4 1.4 6-5.3-3.2-5.3 3.2 1.4-6-4.7-4 6.2-.6L12 2.8Z" fill="#f4ca5b" stroke="#8a6532" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  lantern: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 5h6M10 19h4" stroke="#6f5a55" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="12" cy="12" rx="6" ry="6.5" fill="#f7b24d" stroke="#7c4b27" stroke-width="1.5"/><path d="M12 5.5v13" stroke="#9e5e2b" stroke-width="1.2"/></svg>',
  wreath: '<svg viewBox="0 0 36 36" fill="none"><circle cx="18" cy="18" r="11" stroke="#2f6b47" stroke-width="5.5" stroke-dasharray="3 2"/><circle cx="18" cy="7" r="2" fill="#c63b3b"/><circle cx="27.5" cy="14" r="2" fill="#c63b3b"/><circle cx="8.5" cy="14" r="2" fill="#c63b3b"/><path d="M18 27c-3 2-6 1-6-1s3-2 6 1c3-3 6-3 6-1s-3 3-6-1Z" fill="#b73535"/></svg>',
};

function iconNode(id: KeepsakeId | 'wreath'): HTMLElement {
  const wrap = document.createElement('span');
  wrap.className = 'keepsake-icon';
  const img = document.createElement('img');
  img.alt = '';
  img.src = `assets/keepsakes/${id}.webp`;
  img.addEventListener('error', () => {
    img.src = `data:image/svg+xml,${encodeURIComponent(FALLBACK_SVG[id].replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'))}`;
  }, { once: true });
  wrap.appendChild(img);
  return wrap;
}

function start() {
  let envelope = paintEnvelope(innerWidth, innerHeight, gift.t);
  const sound = new SoundEngine();
  const stage = new Stage($<HTMLCanvasElement>('stage'), envelope.canvas, envelope.stampC, envelope.stampW);
  // Sprite nhỏ (lá, cành, đèn...) tải sau khi ảnh cảnh 1 xong; quá 8 giây thì tải luôn.
  void stage.firstReady.then(startSprites);
  setTimeout(startSprites, 8000);
  let openLetter = () => {};
  const effects = new Effects($<HTMLCanvasElement>('fx'), sound, gift.t, () => openLetter(), stage);
  const soundBtn = $<HTMLButtonElement>('sound-btn');
  soundBtn.addEventListener('click', () => {
    const muted = sound.toggle();
    soundBtn.textContent = muted ? '🔇' : '🔊';
    soundBtn.classList.toggle('muted', muted);
  });
  let dialogHeld = false;
  let rafId = 0;
  let renderOneFrame: ((now: number, dt: number) => void) | null = null;
  const resize = (soft = false) => {
    envelope = paintEnvelope(innerWidth, innerHeight, gift.t);
    stage.setEnvelope(envelope.canvas, envelope.stampC, envelope.stampW);
    stage.resize(innerWidth, innerHeight);
    effects.resize(innerWidth, innerHeight, soft);
    // Nếu vòng lặp nền đang tạm dừng (đang mở hộp thoại), vẽ lại 1 khung để không bị đen nền sau khi đổi cỡ.
    if (renderOneFrame && !rafId && !document.hidden) renderOneFrame(performance.now(), 0);
  };
  let lastWidth = innerWidth;
  let lastHeight = innerHeight;
  let leaving = false;
  let barTimer = 0;
  /**
   * Xoay máy giữa dọc và ngang đổi bộ tranh (9:16 hay 16:9): tải lại trang, giữ nguyên chỗ đang xem.
   * Đang mở ảnh hay thư thì đợi đóng lại đã. Chỗ đang xem nằm trong history.state để link không bị thêm gì.
   */
  const swapArt = () => {
    if (leaving) return true;
    if (isPortrait() === stage.portraitMode || document.querySelector('dialog[open]')) return false;
    leaving = true;
    history.replaceState({ p: restP() }, '');
    location.reload();
    return true;
  };
  document.addEventListener('close', swapArt, true); // sự kiện close không nổi bọt nên bắt ở pha capture
  addEventListener('resize', () => {
    clearTimeout(barTimer);
    // Thanh địa chỉ điện thoại co giãn làm đổi chiều cao chút ít: đợi nó đứng yên rồi chỉnh khung vẽ cho khớp,
    // không thì hình bị kéo giãn và điểm chạm lệch. Giữ nguyên tuyết và chỗ đang cuộn để khỏi nháy.
    if (innerWidth === lastWidth && Math.abs(innerHeight - lastHeight) < 130) {
      barTimer = window.setTimeout(() => {
        if (leaving || innerHeight === lastHeight) return;
        lastHeight = innerHeight;
        resize(true);
      }, 150);
      return;
    }
    lastWidth = innerWidth;
    lastHeight = innerHeight;
    if (swapArt()) return;
    // Tiến độ p không phụ thuộc chiều cao trang. Đang chạy giữa hai cảnh thì về thẳng cảnh đích, không đứng lưng chừng.
    settle();
    resize();
  });
  resize();

  /**
   * Tiến độ truyện p (0..1) do JS tự giữ, không dùng cuộn trang thật: trình duyệt trong Messenger/Zalo trên iPhone
   * tự cuộn gốc và giành cử chỉ với thư viện cuộn, làm cảnh giật qua lại. Mỗi lần lăn hay vuốt đi đúng một cảnh.
   */
  let scrollP = 0;
  let tween: { from: number; to: number; start: number; ms: number; ease: (t: number) => number } | null = null;
  const easeInOut = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
  /** Nối tiếp khi đang chạy: bắt đầu bằng đà sẵn có thay vì đứng lại rồi tăng tốc (đỡ cảm giác giật cục). */
  const easeOut = (t: number) => 1 - (1 - t) ** 3;
  const clampP = (v: number) => Math.min(1, Math.max(0, v));
  /** Chỗ sẽ dừng: đích của đoạn đang chạy, hoặc chỗ đang đứng. */
  const restP = () => (tween ? tween.to : scrollP);
  /** Nhảy thẳng tới đích của đoạn đang chạy. */
  const settle = () => {
    scrollP = restP();
    tween = null;
  };
  const advance = (now: number) => {
    if (!tween) return;
    const t = tween.ms > 0 ? (now - tween.start) / tween.ms : 1;
    if (t >= 1) settle();
    else scrollP = tween.from + (tween.to - tween.from) * tween.ease(Math.max(0, t));
  };
  const pointer: Pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false, scrolling: false };
  let frame: Frame = frameAt(0);
  let last = { x: 0, y: 0, time: 0 };
  let mouseNx = 0;
  let camNx = 0;
  /** Ngón tay đang làm gì: chưa rõ, cuộn trang, hay vuốt ve. Chốt một lần cho tới khi nhấc tay. */
  let touchIntent: 'none' | 'scroll' | 'pet' = 'none';
  let touchOrigin = { x: 0, y: 0 };
  /** Thời gian (giây) mỗi lần chuyển: một cảnh, mở bìa thư, và nhảy xa thêm mỗi cảnh (chấm hành trình, Home/End). */
  const SPEED = { scene: 1.4, intro: 2.2, jumpBase: 1.3, jumpPerScene: 0.18, jumpMax: 2.6 };
  const jumpTime = (to: number) => {
    const scenes = Math.abs(to - restP()) / Math.max(0.001, stops[2] - stops[1]);
    return Math.min(SPEED.jumpMax, SPEED.jumpBase + SPEED.jumpPerScene * Math.max(0, scenes - 1));
  };
  /** Các chỗ dừng: bìa thư, giữa từng cảnh, rồi cuối truyện (nút mở thư). */
  const stops = [0, ...SCENES.map((_, i) => sceneTargetP(i)), 1];
  let busyUntil = 0;
  let interruptAt = 0;
  let reverseAt = 0;
  let heading = 0;
  let headingDir: -1 | 0 | 1 = 0;
  const go = (p: number, seconds: number, dir: -1 | 0 | 1 = 0) => {
    const duration = calm ? 0 : seconds;
    const now = performance.now();
    heading = p;
    headingDir = dir;
    busyUntil = now + duration * 1000 + 40;
    // Vuốt tiếp cùng chiều nhận sau ~0,5 giây (lướt liền nhiều cảnh vẫn được nhưng không vụt qua), đảo chiều gần như ngay.
    interruptAt = now + Math.min(520, duration * 380);
    reverseAt = now + Math.min(200, duration * 180);
    advance(now); // bắt đầu từ đúng chỗ đang hiện, kể cả khi ngắt giữa chừng
    tween = { from: scrollP, to: clampP(p), start: now, ms: duration * 1000, ease: tween ? easeOut : easeInOut };
    if (duration <= 0) settle();
    startLoop(); // phòng khi vòng vẽ đang nghỉ
  };
  /** Sang chỗ dừng kế tiếp (1) hoặc trước đó (-1). Có thể ngắt mượt giữa chừng thay vì khóa cứng suốt đoạn chuyển. */
  const step = (dir: 1 | -1) => {
    if (document.querySelector('dialog[open]')) return;
    const now = performance.now();
    const moving = now < busyUntil;
    if (moving) {
      const sameDir = headingDir === dir;
      if (sameDir && now < interruptAt) return;
      if (!sameDir && now < reverseAt) return;
    }
    advance(now);
    const at = moving && headingDir === dir ? heading : scrollP;
    const next = dir > 0 ? stops.find((v) => v > at + 0.004) : [...stops].reverse().find((v) => v < at - 0.004);
    if (next === undefined) return;
    go(next, Math.min(at, next) < stops[1] - 0.004 ? SPEED.intro : SPEED.scene, dir);
  };
  const inDialog = (target: EventTarget | null) => target instanceof Element && target.closest('dialog') !== null;
  let wheelAccum = 0;
  let wheelLastAt = 0;
  let wheelCoolUntil = 0;
  let wheelPeak = 0;
  let swiped = false;
  /** Cử chỉ này đã có lúc hai ngón (phóng to): không tính là vuốt sang cảnh. */
  let touchMulti = false;
  /** Đã chặn cuộn gốc cho cử chỉ này chưa (chỉ chặn khi ngón tay đã thật sự di chuyển, để chạm không bị nuốt). */
  let touchMoved = false;
  let touchStartAt = 0;
  /** Ngón đặt xuống trên Bông: vuốt ngang hay chéo đều là nựng, chỉ vuốt gần thẳng đứng mới sang cảnh. */
  let touchOnCat = false;
  /** Lần nhấc tay gần nhất: click giả trình duyệt bắn sau đó bị bỏ, vì chạm đã được xử lý ở touchend. */
  let lastTouchEnd = -1e9;
  const isControl = (target: EventTarget | null) => target instanceof Element && target.closest('button, a, input, textarea, dialog, nav, #story-hud') !== null;

  const move = (x: number, y: number) => {
    const now = performance.now();
    const dt = Math.max(16, now - last.time) / 1000;
    if (pointer.active && dt < 0.2) {
      pointer.vx = (x - last.x) / dt;
      pointer.vy = (y - last.y) / dt;
    }
    Object.assign(pointer, { x, y, active: true });
    last = { x, y, time: now };
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouseNx = e.clientX / innerWidth - 0.5;
    move(e.clientX, e.clientY);
  });
  document.documentElement.addEventListener('pointerleave', () => {
    mouseNx = 0;
    pointer.active = false;
  });
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || inDialog(e.target)) return; // ctrl + lăn là phóng to; trong hộp thư thì cuộn chữ bình thường
    e.preventDefault();
    const rawY = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    const rawX = e.deltaMode === 1 ? e.deltaX * 32 : e.deltaX;
    const absY = Math.abs(rawY);
    if (absY <= Math.abs(rawX) || absY < 1) return;
    const now = performance.now();
    if (now - wheelLastAt > 260) {
      wheelAccum = 0;
      wheelPeak = 0;
    }
    wheelLastAt = now;
    // Bỏ qua đuôi quán tính của trackpad nhưng nhận ngay cú hất mới mạnh hơn để không bị cảm giác đơ.
    if (now < wheelCoolUntil) {
      if (absY <= wheelPeak * 1.45 + 18) {
        wheelPeak = Math.max(wheelPeak * 0.9, absY);
        return;
      }
      wheelCoolUntil = 0;
      wheelAccum = 0;
    }
    wheelAccum += rawY;
    wheelPeak = Math.max(wheelPeak * 0.9, absY);
    if (Math.abs(wheelAccum) >= 18) {
      const dir: 1 | -1 = wheelAccum > 0 ? 1 : -1;
      wheelAccum = 0;
      wheelCoolUntil = now + 650; // một cú lăn chuột hay vuốt trackpad (cả đuôi quán tính) chỉ đi một cảnh
      step(dir);
    }
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.target instanceof Element && e.target.closest('button, a, input, textarea, dialog')) return;
    const down = ['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey;
    const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey);
    if (!down && !up && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Home') go(0, jumpTime(0));
    else if (e.key === 'End') go(1, jumpTime(1));
    else step(down ? 1 : -1);
  });
  addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (e.touches.length > 1) {
      touchMulti = true;
      touchIntent = 'scroll';
      return; // ngón thứ hai: giữ nguyên điểm đầu của ngón thứ nhất
    }
    swiped = false;
    touchMulti = false;
    touchMoved = false;
    touchStartAt = performance.now();
    touchOrigin = { x: t.clientX, y: t.clientY };
    touchIntent = 'none';
    touchOnCat = frame.kind === 'hold' && !isControl(e.target) && effects.overCat(t.clientX, t.clientY);
    // Chưa tính là tương tác cho tới khi rõ hướng; chạm tại chỗ đã có sự kiện click lo.
    Object.assign(pointer, { vx: 0, vy: 0, active: false, scrolling: false });
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (e.touches.length > 1) touchMulti = true;
    const adx = Math.abs(t.clientX - touchOrigin.x);
    const ady = Math.abs(t.clientY - touchOrigin.y);
    // Một ngón đã di chuyển thì trang không tự trôi (và không kéo xuống tải lại); hai ngón vẫn phóng to được.
    // Trong hộp thoại (thư, album, cây thông 3D) để trình duyệt tự cuộn.
    if (!touchMoved && !touchMulti && Math.max(adx, ady) > 6) touchMoved = true;
    if (touchMoved && !touchMulti && e.cancelable && !inDialog(e.target)) e.preventDefault();
    if (touchIntent === 'none') {
      if (Math.max(adx, ady) <= 10) return;
      touchIntent = ady >= adx * (touchOnCat ? 2 : 0.9) ? 'scroll' : 'pet';
    }
    pointer.scrolling = touchIntent === 'scroll';
    move(t.clientX, t.clientY);
    const dy = touchOrigin.y - t.clientY;
    if (touchIntent === 'scroll' && !swiped && !touchMulti && Math.abs(dy) > 24 && !inDialog(e.target)) {
      swiped = true;
      step(dy > 0 ? 1 : -1);
    }
  }, { passive: false });
  const endTouch = () => {
    touchIntent = 'none';
    pointer.active = false;
    pointer.scrolling = false;
  };
  addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    if (t && e.touches.length === 0 && !swiped && !touchMulti && !inDialog(e.target)) {
      const dy = touchOrigin.y - t.clientY;
      const adx = Math.abs(t.clientX - touchOrigin.x);
      if (Math.max(adx, Math.abs(dy)) < 12 && performance.now() - touchStartAt < 650) {
        // Chạm tại chỗ: tự xử lý ở đây. iPhone (Safari, Messenger, Zalo) không bắn click lên window khi chạm vào canvas.
        if (!isControl(e.target)) effects.tap(t.clientX, t.clientY, frame);
      } else if (touchIntent !== 'pet' && Math.abs(dy) > 20 && Math.abs(dy) >= adx * 0.9) {
        // Hất nhanh: ngón tay nhấc lên trước khi touchmove kịp vượt ngưỡng.
        swiped = true;
        step(dy > 0 ? 1 : -1);
      }
    }
    if (e.touches.length === 0) {
      lastTouchEnd = performance.now();
      endTouch();
    }
  }, { passive: true });
  addEventListener('touchcancel', endTouch, { passive: true });

  const stepButtons: HTMLButtonElement[] = [];
  SCENES.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'step';
    btn.setAttribute('aria-label', `Cảnh ${i + 1}: ${s.title}`);
    btn.title = `${i + 1}. ${s.title}`;
    btn.addEventListener('click', () => go(sceneTargetP(i), jumpTime(sceneTargetP(i))));
    journey.appendChild(btn);
    stepButtons.push(btn);
  });
  const chapterLabel = document.createElement('span');
  chapterLabel.className = 'chapter-label';
  journey.appendChild(chapterLabel);

  addEventListener('click', (e) => {
    if (performance.now() - lastTouchEnd < 800) return; // chạm cảm ứng đã xử lý ở touchend
    if (!isControl(e.target)) effects.tap(e.clientX, e.clientY, frame);
  });

  // Chỗ đang xem trước khi tải lại (xoay máy) hoặc ?p= trong link.
  const forced = Number(history.state?.p ?? params.get('p') ?? 0);
  history.replaceState(null, '');
  if (Number.isFinite(forced)) scrollP = clampP(forced);

  const setHold = (on: boolean) => {
    if (on) {
      dialogHeld = true;
      settle(); // vòng vẽ dừng thì đoạn chuyển cũng dừng: đứng luôn ở đích
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      dialogHeld = Boolean(document.querySelector('dialog[open]'));
      if (!dialogHeld) {
        startLoop();
      }
    }
  };

  const room = new MemoryRoom({
    stage, effects, sound, gift, calm,
    openLetter: () => openLetter(),
    hold: setHold,
  });
  // Nút "Thêm ảnh" đầu trang: nối album sau khi cảnh đầu đã hiện để không giành mạng với tranh.
  void stage.firstReady.then(() => setTimeout(() => room.initQuickAdd(), 600));
  const secret = new SecretEnding({
    calm,
    name: gift.t,
    portrait: () => stage.portraitArt(ROOM_SCENE),
    hold: setHold,
    onClose: () => effects.celebrate(),
  });
  const roomPrompt = (scenePrompt: string) => {
    const full = room.count >= MEMORY_TOTAL;
    if (full && secret.lanternsDone) return 'Ngôi sao trên cây đang sáng · Chạm thử xem';
    if (hard) return 'Chế độ siêu khó · Tự tìm mọi điều trong phòng';
    if (full) return `Đủ ${MEMORY_TOTAL} kỷ niệm · Còn ${effects.lanternTotal - effects.litCount} đèn lồng ở ${SCENES[4].title} chưa thắp`;
    return room.count ? `Đã mở ${room.count}/${MEMORY_TOTAL} kỷ niệm · Chạm tấm thiệp để đọc thư` : scenePrompt;
  };

  /**
   * Điện thoại: lời kể đọc xong thì tự thu lại, chỉ còn dòng gợi ý nhỏ có 💬 để cảnh không bị che.
   * Chạm 💬 để đọc lại, chạm khung lời kể để thu ngay. Lời kể đổi (sang cảnh, xong việc) thì hiện lại.
   */
  const phoneHud = matchMedia('(max-width: 480px), (max-height: 500px)');
  let hudTimer = 0;
  const setHudMin = (on: boolean) => {
    clearTimeout(hudTimer);
    document.body.classList.toggle('hud-min', on);
  };
  const showHud = (text: string) => {
    setHudMin(false);
    if (text && phoneHud.matches) hudTimer = window.setTimeout(() => setHudMin(true), Math.min(9000, Math.max(4500, 1200 + text.length * 70)));
  };
  caption.addEventListener('click', () => { if (phoneHud.matches) setHudMin(true); });
  promptEl.addEventListener('click', () => { if (document.body.classList.contains('hud-min')) showHud(shown); });
  phoneHud.addEventListener('change', () => showHud(shown));

  const hintEl = $('hint');
  let previous = performance.now();
  let previousP = 0;
  let shown = '';
  let shownPrompt = '';
  let shownDone = false;
  let activeStep = -1;
  let lastHovering = false;
  let lastInStory = false;
  let lastHintGone = false;
  let lastOpenHidden = true;
  let lastStepState = '';

  renderOneFrame = (now: number, dt: number) => {
    advance(now);
    const p = scrollP;
    const dp = Math.abs(p - previousP);
    const scrollMoving = tween !== null || dp > 0.00015;
    pointer.scrolling = touchIntent === 'scroll' || scrollMoving;
    frame = frameAt(p);
    // Chỉ lia camera nhẹ theo chuột trên máy tính và làm mượt để không giật khi chạm/nhấc tay trên điện thoại.
    const targetNx = calm ? 0 : mouseNx;
    camNx += (targetNx - camNx) * Math.min(1, dt * 6);
    if (Math.abs(camNx) < 0.0005 && targetNx === 0) camNx = 0;

    if (frame.kind === 'move' && frame.a === 4) stage.setBloom(effects.lanternUV());
    stage.render(frame, p, camNx, calm);
    effects.draw(frame, p, pointer, now / 1000, dt, calm, (sceneIdx, u, v, layer) => stage.project(sceneIdx, u, v, p, camNx, calm, layer));
    if (effects.hovering !== lastHovering) {
      lastHovering = effects.hovering;
      document.body.classList.toggle('interactive', lastHovering);
    }
    previousP = p;
    pointer.vx *= 0.86;
    pointer.vy *= 0.86;

    const visible = frame.kind === 'hold' ? frame.a : -1;
    if (frame.kind !== 'intro' && frame.a >= ROOM_SCENE - 2) void room.prepare();
    room.update(visible === ROOM_SCENE, (u, v) => stage.project(ROOM_SCENE, u, v, p, camNx, calm));
    if (effects.litCount >= effects.lanternTotal) secret.markLanterns();
    secret.update(
      visible === ROOM_SCENE && room.count >= MEMORY_TOTAL && secret.lanternsDone,
      (u, v) => stage.project(ROOM_SCENE, u, v, p, camNx, calm), now / 1000,
    );
    const sceneInfo = visible >= 0 ? SCENES[visible] : undefined;
    const done = visible >= 0 ? effects.sceneDone(visible) : false;
    const line = sceneInfo ? (done && sceneInfo.doneCaption ? sceneInfo.doneCaption : sceneInfo.caption) : '';
    const text = line ? formatName(line) : '';
    if (text !== shown) {
      shown = text;
      if (text) showCaption(caption, text, calm ? null : sceneInfo!.anim);
      caption.classList.toggle('show', text !== '');
      showHud(text);
    }

    let promptText = '';
    if (sceneInfo) {
      if (visible === ROOM_SCENE) promptText = roomPrompt(formatName(sceneInfo.prompt));
      else if (done) promptText = formatName(sceneInfo.donePrompt);
      else if (visible === 4 && effects.litCount > 0) promptText = `Đã thắp ${effects.litCount}/${effects.lanternTotal} đèn lồng`;
      else promptText = formatName(sceneInfo.prompt);
    }
    if (promptText !== shownPrompt || done !== shownDone) {
      shownPrompt = promptText;
      shownDone = done;
      if (promptText) promptEl.textContent = promptText;
      promptEl.classList.toggle('show', promptText !== '');
      promptEl.classList.toggle('done', done);
    }

    const inStory = frame.kind === 'hold' || frame.kind === 'move';
    if (inStory !== lastInStory) {
      lastInStory = inStory;
      journey.classList.toggle('show', inStory);
    }
    const curScene = frame.kind === 'move' && frame.t > 0.5 ? frame.b : frame.a;
    if (inStory) {
      if (curScene !== activeStep) {
        activeStep = curScene;
        chapterLabel.textContent = `${curScene + 1}/${SCENES.length} · ${SCENES[curScene].title}`;
      }
      let mask = 0;
      for (let i = 0; i < stepButtons.length; i++) if (effects.sceneDone(i)) mask |= 1 << i;
      const stepState = `${curScene}:${mask}`;
      if (stepState !== lastStepState) {
        lastStepState = stepState;
        stepButtons.forEach((btn, i) => {
          btn.classList.toggle('active', i === curScene);
          btn.classList.toggle('passed', i < curScene);
          btn.classList.toggle('interacted', Boolean(mask & (1 << i)));
        });
      }
    }

    const hintGone = p > 0.01;
    if (hintGone !== lastHintGone) {
      lastHintGone = hintGone;
      hintEl.classList.toggle('gone', hintGone);
    }
    const openHidden = !(frame.kind === 'outro' && frame.t > 0.88);
    if (openHidden !== lastOpenHidden) {
      lastOpenHidden = openHidden;
      openButton.hidden = openHidden;
    }
  };

  const tick = (now: number) => {
    if (document.hidden || dialogHeld) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - previous) / 1000));
    previous = now;
    renderOneFrame?.(now, dt);
    rafId = requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (rafId || document.hidden || dialogHeld) return;
    previous = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      startLoop();
    }
  });
  startLoop();
  if (import.meta.env.DEV && params.has('edit')) {
    void import('./edit').then(({ startEdit }) => startEdit(stage, effects, () => (frame.kind === 'move' && frame.t > 0.5 ? frame.b : frame.a)));
  }

  const renderKeepsakes = () => {
    const crest = $('letter-crest');
    if (!crest.hasChildNodes()) crest.appendChild(iconNode('wreath'));
    const count = effects.collectedCount;
    $('keepsakes-title').textContent =
      count > 0
        ? `5 điều ấm áp Bông cùng bạn gom dọc đêm Noel (${count}/5):`
        : '5 điều ấm áp mèo Bông gói cùng lá thư:';
    const list = $('keepsakes-list');
    list.replaceChildren();
    KEEPSAKES.forEach((k, i) => {
      const li = document.createElement('li');
      li.className = `keepsake-item${effects.sceneDone(i) ? ' collected' : ''}`;
      li.appendChild(iconNode(k.id));
      const meta = document.createElement('div');
      meta.className = 'keepsake-meta';
      const title = document.createElement('strong');
      title.textContent = k.name;
      const wish = document.createElement('span');
      wish.textContent = k.wish;
      meta.append(title, wish);
      li.appendChild(meta);
      list.appendChild(li);
    });
  };

  openLetter = () => {
    sound.giftOpen();
    renderKeepsakes();
    letter.showModal();
    letter.scrollTop = 0; // trình duyệt tự cuộn tới nút đầu tiên, trả về đầu thư
    setHold(true);
  };

  openButton.addEventListener('click', openLetter);
  letter.addEventListener('close', () => setHold(false));
  $('letter-close').addEventListener('click', () => letter.close());
  closeOnBackdrop(letter);
  $('replay').addEventListener('click', () => {
    letter.close();
    setHold(false);
    go(0, SPEED.jumpMax, -1);
  });
  $('share').addEventListener('click', async () => {
    const button = $('share');
    try {
      const url = new URL(location.href);
      url.searchParams.delete('p'); // người nhận xem từ đầu
      await navigator.clipboard.writeText(url.href);
      button.textContent = 'Đã sao chép';
    } catch {
      button.textContent = 'Hãy sao chép link trên thanh địa chỉ';
    }
  });
}

// Canvas chỉ vẽ đúng font khi font đã tải xong; tải lỗi thì vẫn chạy bằng font hệ thống.
// Tải lời chúc (link ngắn) song song với phông chữ để khỏi chờ nối đuôi nhau.
const fontsFor = (text: string) =>
  Promise.allSettled([document.fonts.load('700 40px "Noto Serif"', text), document.fonts.load('italic 400 20px "Noto Serif"', text)]);
const VIETNAMESE = 'Lá Thư Đến Muộn Gửi ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ';
Promise.all([loadGift(location.search, location.hash), fontsFor(VIETNAMESE)])
  .then(async ([loaded]) => {
    gift = loaded;
    showLetterText();
    await fontsFor(`Gửi ${gift.t}`); // xong ngay nếu tên chỉ dùng chữ đã tải
    start();
  })
  .catch((error) => {
    // Máy không có WebGL: vẫn đọc được truyện và lời chúc.
    console.error(error);
    const fallback = $('fallback');
    fallback.hidden = false;
    fallback.textContent = [...CAPTIONS.map(formatName), gift.l].join('\n\n');
  });
