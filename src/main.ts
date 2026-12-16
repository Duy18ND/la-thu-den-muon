import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import '@fontsource/noto-serif/400-italic.css';
import '@fontsource/noto-serif/600.css';
import '@fontsource/noto-serif/700.css';
import './style.css';
import { paintEnvelope } from './envelope';
import { Effects, startSprites, type Pointer } from './fx';
import { FALLBACK, loadGift, type Gift } from './gift';
import { MEMORY_TOTAL, MemoryRoom, closeOnBackdrop } from './memory';
import { ROOM_SCENE } from './room';
import { SecretEnding } from './secret';
import { SoundEngine } from './sound';
import { Stage, isPortrait } from './stage';
import { CAPTIONS, KEEPSAKES, SCENES, TOTAL, frameAt, sceneTargetP, type Frame, type KeepsakeId } from './story';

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
$('spacer').style.height = `${TOTAL * 72 + 100}vh`;
const showLetterText = () => {
  $('letter-name').textContent = `${gift.t} thân mến,`;
  $('letter-text').textContent = gift.l;
  $('letter-sign').textContent = `Chúc ${gift.t} một mùa Giáng Sinh thật ấm áp và bình an — từ mèo Bông và người gửi lá thư này.`;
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
  const resize = (soft = false) => {
    envelope = paintEnvelope(innerWidth, innerHeight, gift.t);
    stage.setEnvelope(envelope.canvas, envelope.stampC, envelope.stampW);
    stage.resize(innerWidth, innerHeight);
    effects.resize(innerWidth, innerHeight, soft);
  };
  let lastWidth = innerWidth;
  let lastHeight = innerHeight;
  let leaving = false;
  let keep: number | null = null;
  let barTimer = 0;
  /**
   * Xoay máy giữa dọc và ngang đổi bộ tranh (9:16 hay 16:9): tải lại trang, giữ nguyên chỗ đang xem.
   * Đang mở ảnh hay thư thì đợi đóng lại đã. Chỗ đang xem nằm trong history.state để link không bị thêm gì.
   */
  const swapArt = () => {
    if (leaving) return true;
    if (isPortrait() === stage.portraitMode || document.querySelector('dialog[open]')) return false;
    leaving = true;
    history.replaceState({ p: keep ?? previousP }, '');
    history.scrollRestoration = 'manual';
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
    // Xoay máy làm trang cao thấp khác đi, phải trả cuộn về đúng tiến độ đang xem.
    // Một lần xoay có thể bắn nhiều sự kiện: giữ tiến độ của lần đầu.
    keep ??= previousP;
    resize();
    requestAnimationFrame(() => {
      lenis.resize();
      if (keep !== null) lenis.scrollTo(keep * lenis.limit, { immediate: true, force: true });
      keep = null;
    });
  });
  resize();

  const lenis = new Lenis({ lerp: calm ? 1 : 0.14, wheelMultiplier: 0.9 });
  const pointer: Pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false, scrolling: false };
  let last = { x: 0, y: 0, time: 0 };
  let mouseNx = 0;
  let camNx = 0;
  /** Ngón tay đang làm gì: chưa rõ, cuộn trang, hay vuốt ve. Chốt một lần cho tới khi nhấc tay. */
  let touchIntent: 'none' | 'scroll' | 'pet' = 'none';
  let touchOrigin = { x: 0, y: 0 };
  let userScrolled = false;
  let settleIdle = 0;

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
  addEventListener('wheel', () => {
    userScrolled = true;
    settleIdle = 0;
  }, { passive: true });
  addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) {
      userScrolled = true;
      settleIdle = 0;
    }
  });
  addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    // Tự hút vào cảnh chỉ dành cho lăn chuột và bàn phím; trên cảm ứng nó kéo mất vật đang định chạm.
    userScrolled = false;
    settleIdle = 0;
    touchIntent = e.touches.length > 1 ? 'scroll' : 'none';
    touchOrigin = { x: t.clientX, y: t.clientY };
    // Chưa tính là tương tác cho tới khi rõ hướng; chạm tại chỗ đã có sự kiện click lo.
    Object.assign(pointer, { vx: 0, vy: 0, active: false, scrolling: false });
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (touchIntent === 'none') {
      const adx = Math.abs(t.clientX - touchOrigin.x);
      const ady = Math.abs(t.clientY - touchOrigin.y);
      if (Math.max(adx, ady) <= 10) return;
      touchIntent = ady >= adx * 0.9 ? 'scroll' : 'pet';
    }
    pointer.scrolling = touchIntent === 'scroll';
    move(t.clientX, t.clientY);
  }, { passive: true });
  const endTouch = () => {
    touchIntent = 'none';
    pointer.active = false;
    pointer.scrolling = false;
  };
  addEventListener('touchend', endTouch, { passive: true });
  addEventListener('touchcancel', endTouch, { passive: true });

  const stepButtons: HTMLButtonElement[] = [];
  SCENES.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'step';
    btn.setAttribute('aria-label', `Cảnh ${i + 1}: ${s.title}`);
    btn.title = `${i + 1}. ${s.title}`;
    btn.addEventListener('click', () => {
      userScrolled = false;
      settleIdle = 0;
      lenis.scrollTo(sceneTargetP(i) * lenis.limit, { duration: calm ? 0 : 1.0 });
    });
    journey.appendChild(btn);
    stepButtons.push(btn);
  });
  const chapterLabel = document.createElement('span');
  chapterLabel.className = 'chapter-label';
  journey.appendChild(chapterLabel);

  let frame: Frame = frameAt(0);
  addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('button, dialog, nav')) effects.tap(e.clientX, e.clientY, frame);
  });

  const forced = history.state?.p ?? params.get('p');
  history.replaceState(null, '');
  if (forced !== null) {
    requestAnimationFrame(() => {
      lenis.resize();
      lenis.scrollTo(Number(forced) * lenis.limit, { immediate: true, force: true });
    });
  }
  // Chrome trả lại vị trí cuộn cũ (tính bằng px của chiều màn hình trước) ngay trước hoặc sau sự kiện load.
  // Giữ 'manual' tới khi qua hẳn lúc đó, không thì nó đè lên vị trí vừa đặt.
  const allowRestore = () => setTimeout(() => { if (!leaving) history.scrollRestoration = 'auto'; }, 500);
  if (document.readyState === 'complete') allowRestore();
  else addEventListener('load', allowRestore, { once: true });

  const room = new MemoryRoom({
    stage, effects, sound, gift, calm,
    openLetter: () => openLetter(),
    hold: (on) => (on ? lenis.stop() : lenis.start()),
  });
  const secret = new SecretEnding({
    calm,
    name: gift.t,
    portrait: () => stage.portraitArt(ROOM_SCENE),
    hold: (on) => (on ? lenis.stop() : lenis.start()),
    onClose: () => effects.celebrate(),
  });
  const roomPrompt = (scenePrompt: string) => {
    const full = room.count >= MEMORY_TOTAL;
    if (full && secret.lanternsDone) return 'Ngôi sao trên cây đang sáng · Chạm thử xem';
    if (hard) return 'Chế độ siêu khó · Tự tìm mọi điều trong phòng';
    if (full) return `Đủ ${MEMORY_TOTAL} kỷ niệm · Còn ${effects.lanternTotal - effects.litCount} đèn lồng ở ${SCENES[4].title} chưa thắp`;
    return room.count ? `Đã mở ${room.count}/${MEMORY_TOTAL} kỷ niệm · Chạm tấm thiệp để đọc thư` : scenePrompt;
  };

  let previous = performance.now();
  let previousP = 0;
  let shown = '';
  let shownPrompt = '';
  let shownDone = false;
  let activeStep = -1;
  const tick = (now: number) => {
    lenis.raf(now);
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    const p = lenis.limit > 0 ? Math.min(1, Math.max(0, lenis.scroll / lenis.limit)) : 0;
    const dp = Math.abs(p - previousP);
    const scrollMoving = Math.abs(lenis.velocity) > 0.08 || dp > 0.00015;
    pointer.scrolling = touchIntent === 'scroll' || scrollMoving;
    frame = frameAt(p);
    // Chỉ lia camera nhẹ theo chuột trên máy tính và làm mượt để không giật khi chạm/nhấc tay trên điện thoại.
    const targetNx = calm ? 0 : mouseNx;
    camNx += (targetNx - camNx) * Math.min(1, dt * 6);
    if (Math.abs(camNx) < 0.0005 && targetNx === 0) camNx = 0;

    // Lăn chuột hay bấm phím mà dừng lỡ cỡ giữa đoạn chuyển cảnh: tự hút êm vào cảnh gần nhất.
    if (!calm && userScrolled && !document.querySelector('dialog[open]')) {
      if (scrollMoving) {
        settleIdle = 0;
      } else {
        settleIdle += dt;
        if (settleIdle >= 0.22) {
          userScrolled = false;
          settleIdle = 0;
          if (frame.kind === 'move') {
            const target = frame.t < 0.5 ? frame.a : frame.b;
            lenis.scrollTo(sceneTargetP(target) * lenis.limit, { duration: 0.45 });
          } else if (frame.kind === 'intro' && frame.t > 0.58) {
            lenis.scrollTo(sceneTargetP(0) * lenis.limit, { duration: 0.45 });
          } else if (frame.kind === 'outro' && frame.t > 0.25 && frame.t < 0.9) {
            lenis.scrollTo((frame.t >= 0.5 ? 1 : sceneTargetP(SCENES.length - 1)) * lenis.limit, { duration: 0.45 });
          }
        }
      }
    }

    if (frame.kind === 'move' && frame.a === 4) stage.setBloom(effects.lanternUV());
    stage.render(frame, p, camNx, calm);
    effects.draw(frame, p, pointer, now / 1000, dt, calm, (sceneIdx, u, v, layer) => stage.project(sceneIdx, u, v, p, camNx, calm, layer));
    document.body.classList.toggle('interactive', effects.hovering);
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
      if (text) caption.textContent = text;
      caption.classList.toggle('show', text !== '');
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
    journey.classList.toggle('show', inStory);
    const curScene = frame.kind === 'move' && frame.t > 0.5 ? frame.b : frame.a;
    if (inStory) {
      if (curScene !== activeStep) {
        activeStep = curScene;
        chapterLabel.textContent = `${curScene + 1}/${SCENES.length} · ${SCENES[curScene].title}`;
      }
      stepButtons.forEach((btn, i) => {
        btn.classList.toggle('active', i === curScene);
        btn.classList.toggle('passed', i < curScene);
        btn.classList.toggle('interacted', effects.sceneDone(i));
      });
    }

    $('hint').classList.toggle('gone', p > 0.01);
    openButton.hidden = !(frame.kind === 'outro' && frame.t > 0.88);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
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
    lenis.stop();
  };

  openButton.addEventListener('click', openLetter);
  letter.addEventListener('close', () => lenis.start());
  $('letter-close').addEventListener('click', () => letter.close());
  closeOnBackdrop(letter);
  $('replay').addEventListener('click', () => {
    userScrolled = false;
    settleIdle = 0;
    letter.close();
    lenis.start();
    lenis.scrollTo(0, { duration: 2.5 });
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
