/**
 * Phòng kỷ niệm (cảnh 7): nút chạm đặt đúng lên từng vật, một hộp thoại dùng chung, giấc mơ của Bông và bộ đếm n/12.
 * Chữ và ảnh từ lá thư chỉ đi vào trang bằng textContent và thuộc tính src, không bao giờ bằng HTML.
 */
import { SHEETS, clipFrame, clipLength, type SheetId } from './anim';
import { CloudError, MAX_CLOUD_PHOTOS, openCloudAlbum, type CloudAlbum, type CloudPicture, type PreparedUpload } from './cloud';
import type { Effects } from './fx';
import type { Gift } from './gift';
import { loadAlbum, type Picture } from './photos';
import { ROOM_SCENE, TREE_HOOKS, type SpotId } from './room';
import { drawCell } from './sheet2d';
import type { SoundEngine } from './sound';
import type { Stage } from './stage';
import { KEEPSAKES, SCENES } from './story';

type Project = (u: number, v: number) => { x: number; y: number; scale: number };
/** Các vật được đếm: bảy vật trong phòng và năm kỷ vật treo trên cây. */
type Memory = Exclude<SpotId, 'tree' | 'letter'> | (typeof KEEPSAKES)[number]['id'];
export const MEMORY_TOTAL = 7 + KEEPSAKES.length;

/** Thứ tự cũng là thứ tự phím Tab; vật sau nằm trên vật trước. */
const LABELS: [SpotId, string][] = [
  ['tree', 'Cây thông treo năm kỷ vật'],
  ['line', 'Dây ảnh dưới bệ lò sưởi'],
  ['stocking', 'Đôi tất đỏ'],
  ['globe', 'Quả cầu tuyết'],
  ['cocoa', 'Cốc cacao nóng'],
  ['gramophone', 'Máy hát'],
  ['trunk', 'Rương kỷ niệm'],
  ['cat', 'Bông đang ngủ, chạm để xem Bông mơ gì'],
  ['letter', 'Tấm thiệp, chạm để mở thư'],
];
const STORE = 'phong-ky-niem';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

/** Chạm nền tối quanh hộp thoại thì đóng. So tọa độ vì chạm vào lề trong của hộp cũng có target là chính hộp. */
export function closeOnBackdrop(dialog: HTMLDialogElement) {
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
}

/** "Ngủ ngon · Yêu thương": chỉ xuống dòng ở dấu chấm giữa, không cắt đôi cụm từ. */
const keepTogether = (text: string) =>
  text.includes(' · ') ? text.split(' · ').map((s) => s.replace(/ /g, '\u00a0')).join('\u00a0· ') : text;

export interface RoomOptions {
  stage: Stage;
  effects: Effects;
  sound: SoundEngine;
  gift: Gift;
  calm: boolean;
  openLetter(): void;
  /** Khóa và mở lại việc cuộn trang khi hộp thoại mở. */
  hold(on: boolean): void;
}

export class MemoryRoom {
  private seen = new Set<string>();
  private root = make('div');
  private buttons = new Map<SpotId, HTMLButtonElement>();
  private dialog = make('dialog');
  private title = make('h2');
  private body = make('div', 'memory-body');
  private shown = false;
  private own: Picture[] = [];
  private trip: Picture[] = [];
  private cloud: CloudAlbum | null = null;
  private cloudPics: CloudPicture[] = [];
  private pendingRetry: PreparedUpload | null = null;
  private photoBusy = false;
  private prepared: Promise<void> | null = null;
  private stopTune: (() => void) | null = null;
  private dream: { canvas: HTMLCanvasElement; frame: number } | null = null;
  /** Dừng hình động trong hộp thoại đang mở. */
  private stopBody: (() => void) | null = null;
  private celebrated = false;
  /** Thanh chọn cảnh ở đáy màn hình; đo lại khi đổi cỡ màn hình. */
  private bar = { key: '', left: 0, right: 0, top: Infinity };

  constructor(private o: RoomOptions) {
    try {
      for (const id of JSON.parse(sessionStorage.getItem(STORE) ?? '[]')) this.seen.add(String(id));
    } catch { /* trình duyệt chặn lưu trữ: đếm lại từ đầu */ }
    this.celebrated = this.seen.size >= MEMORY_TOTAL;

    this.root.id = 'room';
    this.root.hidden = true;
    for (const [id, label] of LABELS) {
      const button = make('button', 'spot');
      button.type = 'button';
      button.setAttribute('aria-label', label);
      button.addEventListener('click', () => this.touch(id));
      this.root.append(button);
      this.buttons.set(id, button);
    }
    this.mark();

    this.dialog.id = 'memory';
    this.title.id = 'memory-title';
    this.dialog.setAttribute('aria-labelledby', 'memory-title');
    this.dialog.setAttribute('data-lenis-prevent', '');
    const close = make('button', 'dialog-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Đóng');
    close.addEventListener('click', () => this.dialog.close());
    this.dialog.append(close, this.title, this.body);
    closeOnBackdrop(this.dialog);
    this.dialog.addEventListener('close', () => {
      this.stopBody?.();
      this.stopBody = null;
      this.body.replaceChildren();
      o.hold(false);
      this.maybeCelebrate();
    });
    document.body.append(this.root, this.dialog);
  }

  get count() {
    return this.seen.size;
  }

  /** Gọi sớm hơn cảnh 7 một, hai cảnh: giải mã danh sách ảnh và đặt bốn ảnh đầu lên dây. */
  prepare(): Promise<void> {
    this.prepared ??= (async () => {
      const tall = this.o.stage.portraitArt(ROOM_SCENE);
      this.trip = SCENES.map((s, i): Picture => ({
        w: tall ? 9 : 16, h: tall ? 16 : 9, caption: s.title,
        load: async () => `assets/s${i + 1}-scene-${tall ? '9x16' : '16x9'}-m.webp`,
      }));
      const prevCloud = this.cloudPics;
      const cloud = await openCloudAlbum(this.o.gift.a, location.hash);
      if (cloud) {
        this.cloud = cloud;
        this.cloudPics = cloud.pictures;
        this.own = cloud.pictures;
      } else {
        this.cloud = null;
        this.cloudPics = [];
        this.own = await loadAlbum(this.o.gift.a, location.hash);
      }
      await this.paintLine();
      for (const old of prevCloud) old.revoke();
    })();
    return this.prepared;
  }

  /** Vẽ lại bốn khung ảnh trên dây dưới bệ lò sưởi. */
  private async paintLine() {
    await Promise.all(this.onLine().map(async (picture, i) => {
      try {
        const img = new Image();
        img.src = await picture.load();
        await img.decode();
        const c = make('canvas');
        c.width = c.height = 132;
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const top = (img.naturalHeight - side) * (img.naturalHeight > side ? 0.35 : 0.5);
        const g = c.getContext('2d')!;
        g.imageSmoothingQuality = 'high';
        g.drawImage(img, (img.naturalWidth - side) / 2, top, side, side, 0, 0, 132, 132);
        this.o.effects.setLinePhoto(i, c);
      } catch {
        this.o.effects.setLinePhoto(i, null);
      }
    }));
  }

  /** Nạp lại danh sách ảnh từ máy chủ và cập nhật dây ảnh sau khi thêm, đổi hoặc xóa. */
  private async refreshCloud(): Promise<CloudPicture[]> {
    const prev = this.cloudPics;
    this.prepared = null;
    if (!this.cloud) {
      await this.prepare();
      return [];
    }
    const task = (async () => {
      const next = await this.cloud!.reload();
      this.cloudPics = next;
      this.own = next;
      await this.paintLine();
    })();
    this.prepared = task;
    await task;
    return prev;
  }

  /** Dây ảnh: bốn ảnh đầu của người nhận; thiếu thì thêm ảnh chuyến đi của Bông cho đủ bốn khung. */
  private onLine(): Picture[] {
    const first = this.own.slice(0, 4);
    return [...first, ...this.trip.slice(0, 4 - first.length)];
  }

  update(visible: boolean, project: Project) {
    if (visible !== this.shown) {
      this.shown = visible;
      this.root.hidden = !visible;
      if (!visible) { this.silence(); this.endDream(false); }
    }
    if (!visible) return;
    const layout = this.o.stage.room;
    const key = `${innerWidth}x${innerHeight}`;
    if (this.bar.key !== key) {
      const r = document.getElementById('journey')!.getBoundingClientRect();
      this.bar = { key, left: r.left, right: r.right, top: r.top };
    }
    for (const [id, button] of this.buttons) {
      const area = layout.spots[id];
      const at = project(area.u, area.v);
      const tall = at.scale * 720;
      const w = Math.max(44, area.w * tall);
      let h = Math.max(44, area.h * tall);
      let y = at.y - h / 2;
      // Điện thoại nằm ngang: thanh chọn cảnh che chân Bông và tấm thiệp, vùng chạm phải nằm gọn phía trên thanh.
      if (y + h > this.bar.top && at.x + w / 2 > this.bar.left && at.x - w / 2 < this.bar.right) {
        h = Math.max(44, this.bar.top - y);
        y = this.bar.top - h;
      }
      const css = `translate(${(at.x - w / 2).toFixed(1)}px,${y.toFixed(1)}px)`;
      if (button.style.transform !== css) button.style.transform = css;
      const width = `${w.toFixed(0)}px`;
      if (button.style.width !== width) { button.style.width = width; button.style.height = `${h.toFixed(0)}px`; }
    }
  }

  private visit(id: Memory) {
    if (this.seen.has(id)) return;
    this.seen.add(id);
    try { sessionStorage.setItem(STORE, JSON.stringify([...this.seen])); } catch { /* không lưu được cũng không sao */ }
    this.mark();
  }

  private maybeCelebrate() {
    if (this.celebrated || !this.shown || this.seen.size < MEMORY_TOTAL || this.dialog.open) return;
    this.celebrated = true;
    this.o.effects.celebrate();
  }

  private mark() {
    for (const [id, button] of this.buttons) {
      const done = id === 'tree' ? KEEPSAKES.every((k) => this.seen.has(k.id)) : this.seen.has(id);
      button.classList.toggle('seen', done);
    }
  }

  private touch(id: SpotId) {
    if (id === 'letter') { this.silence(); this.endDream(false); this.o.openLetter(); return; }
    if (id === 'gramophone') { this.playTune(); return; }
    if (id === 'cat') { this.startDream(); return; }
    this.endDream(false);
    this.o.effects.touchRoom(id);
    const name = this.o.gift.t;
    if (id === 'tree') this.openTree();
    else if (id === 'line') {
      this.visit('line');
      void this.openPictures('line');
    } else if (id === 'trunk') {
      this.visit('trunk');
      void this.openPictures('trunk');
    } else if (id === 'globe') {
      this.visit('globe');
      void this.openGlobe();
    } else if (id === 'stocking') {
      this.visit('stocking');
      this.openNote('Đôi tất đỏ', 'stocking', [[0, 0.5], [1, 0.16], [2, 0.2], [1, 0.16], [0, 0.16], [6, 2.4]],
        `Chiếc bên trái đựng một điều ước: mong ${name} mùa đông này không lạnh tay.\nChiếc bên phải đựng thêm một điều nữa: mong chuyện lành luôn gõ cửa nhà ${name}.`);
    } else if (id === 'cocoa') {
      this.visit('cocoa');
      this.openNote('Cốc cacao nóng', 'cocoa', SHEETS.cocoa.idle,
        `Vẫn còn nóng đấy, ${name} thổi nhẹ rồi hẵng uống.\nTối nay được phép ngồi yên, không cần làm gì thêm.`);
    }
  }

  private open(title: string, kind: 'note' | 'pictures' | 'globe' | 'tree') {
    this.stopBody?.();
    this.stopBody = null;
    this.title.textContent = title;
    this.dialog.className = `memory-${kind}`;
    this.body.replaceChildren();
    if (!this.dialog.open) { this.dialog.showModal(); this.o.hold(true); }
    this.dialog.scrollTop = 0;
  }

  /** Vẽ lặp trong một canvas của hộp thoại cho tới khi hộp thoại đóng; chế độ yên tĩnh đứng ở khung đầu. */
  private animate(canvas: HTMLCanvasElement, w: number, h: number, paint: (g: CanvasRenderingContext2D, t: number) => void) {
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const g = canvas.getContext('2d')!;
    g.scale(dpr, dpr);
    g.imageSmoothingQuality = 'high';
    const start = performance.now();
    const calm = this.o.calm;
    let id = 0;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      g.clearRect(0, 0, w, h);
      paint(g, calm ? 0 : (performance.now() - start) / 1000);
      // Yên tĩnh vẫn vẽ lại nửa giây một lần để ảnh tải xong sau được hiện ra.
      id = calm ? window.setTimeout(loop, 500) : requestAnimationFrame(loop);
    };
    loop();
    this.stopBody = () => { alive = false; if (calm) clearTimeout(id); else cancelAnimationFrame(id); };
  }

  private openNote(title: string, sheet: SheetId, clip: [number, number][], text: string) {
    this.open(title, 'note');
    const canvas = make('canvas', 'note-art');
    canvas.setAttribute('aria-hidden', 'true');
    this.body.append(canvas, make('p', '', text));
    const foot = SHEETS[sheet].foot;
    this.animate(canvas, 180, 190, (g, t) => drawCell(g, sheet, clipFrame(clip, t % clipLength(clip)), 90, 190 * foot, 190));
  }

  private openTree() {
    this.open('Năm điều ấm áp trên cây', 'tree');
    const art = make('div', 'tree-art');
    const note = make('p', 'tree-note', 'Chạm từng món để nhớ lại đoạn đường Bông đã đi.');
    note.setAttribute('aria-live', 'polite');
    const hooks = KEEPSAKES.map((k, i) => {
      const button = make('button', 'hook');
      button.type = 'button';
      button.setAttribute('aria-label', k.name);
      button.classList.toggle('seen', this.seen.has(k.id));
      const img = make('img');
      img.alt = '';
      img.src = `assets/keepsakes/${k.id}.webp`;
      button.append(img);
      button.addEventListener('click', () => {
        this.visit(k.id);
        this.o.sound.lantern(i);
        button.classList.add('seen');
        art.querySelector('.hook.on')?.classList.remove('on');
        button.classList.add('on');
        note.replaceChildren(make('strong', '', k.name), make('span', '', keepTogether(k.wish)));
      });
      art.append(button);
      return button;
    });
    // Xoay máy khi cây đang mở: đổi tranh và chỗ treo theo chiều mới.
    const place = () => {
      const side = innerWidth > innerHeight ? 'land' : 'port';
      art.style.backgroundImage = `url("assets/memory-tree-${side === 'land' ? '16x9' : '9x16'}.webp")`;
      hooks.forEach((hook, i) => {
        const [x, y] = TREE_HOOKS[i][side];
        hook.style.left = `${x * 100}%`;
        hook.style.top = `${y * 100}%`;
      });
    };
    place();
    addEventListener('resize', place);
    this.stopBody = () => removeEventListener('resize', place);
    this.body.append(art, note);
  }

  private pictureTitle(mode: 'line' | 'trunk') {
    if (mode === 'line') return this.own.length ? 'Dây ảnh của chúng mình' : 'Ảnh Bông chụp dọc đường';
    return this.own.length > 4 ? 'Rương kỷ niệm' : 'Chuyến đi của Bông';
  }

  private pictureList(mode: 'line' | 'trunk') {
    if (mode === 'line') return this.onLine();
    return this.own.length > 4 ? this.own.slice(4) : this.trip;
  }

  private async openPictures(mode: 'line' | 'trunk') {
    this.open(this.pictureTitle(mode), 'pictures');
    const status = make('p', 'photo-status');
    status.setAttribute('aria-live', 'polite');
    status.hidden = true;

    const retryBox = make('div', 'photo-retry');
    retryBox.hidden = true;
    const retryText = make('p', '', 'Đã tạm ẩn ảnh cũ nhưng chưa gửi được ảnh mới.');
    const retryRow = make('div', 'photo-retry-actions');
    const retrySend = make('button', 'photo-primary', 'Thử gửi lại ảnh mới');
    const retryDrop = make('button', 'ghost', 'Bỏ qua');
    retrySend.type = retryDrop.type = 'button';
    retryRow.append(retrySend, retryDrop);
    retryBox.append(retryText, retryRow);

    const gallery = make('div', 'photo-gallery');
    const strip = make('div', 'strip');
    strip.tabIndex = 0;
    strip.setAttribute('role', 'group');
    strip.setAttribute('aria-label', 'Vuốt ngang để xem từng ảnh');
    const foot = make('div', 'strip-foot');
    const nav = make('div', 'strip-nav');
    const prev = make('button', 'ghost', '‹');
    const next = make('button', 'ghost', '›');
    const where = make('span');
    prev.type = next.type = 'button';
    prev.setAttribute('aria-label', 'Ảnh trước');
    next.setAttribute('aria-label', 'Ảnh sau');
    nav.append(prev, where, next);
    const toolbar = make('div', 'photo-toolbar');
    toolbar.hidden = true;
    const addBtn = make('button', 'photo-primary', 'Thêm ảnh');
    addBtn.type = 'button';
    const quota = make('span', 'photo-quota');
    toolbar.append(addBtn, quota);
    foot.append(nav, toolbar);
    gallery.append(strip, foot);

    const composer = make('div', 'photo-composer');
    composer.hidden = true;
    const compTitle = make('p', 'composer-title');
    const pickLabel = make('label', 'photo-pick');
    const pickText = make('span', '', 'Chọn ảnh từ máy');
    const fileInput = make('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.className = 'sr-only';
    pickLabel.append(pickText, fileInput);
    const preview = make('img', 'photo-preview');
    preview.alt = 'Ảnh đã chọn';
    preview.hidden = true;
    const captionInput = make('input', 'photo-caption');
    captionInput.type = 'text';
    captionInput.maxLength = 80;
    captionInput.placeholder = 'Lời ghi ngắn dưới ảnh (không bắt buộc)';
    captionInput.setAttribute('aria-label', 'Lời ghi ngắn dưới ảnh');
    const compActions = make('div', 'composer-actions');
    const saveBtn = make('button', 'photo-primary', 'Lưu ảnh');
    const cancelBtn = make('button', 'ghost', 'Hủy');
    saveBtn.type = cancelBtn.type = 'button';
    compActions.append(saveBtn, cancelBtn);
    composer.append(compTitle, pickLabel, preview, captionInput, compActions);

    this.body.append(status, retryBox, gallery, composer);

    let previewUrl: string | null = null;
    let selectedFile: File | null = null;
    let replaceTarget: Picture | null = null;
    let cards: { card: HTMLElement; img: HTMLImageElement; picture: Picture; asked: boolean }[] = [];

    const clearPreview = () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }
      preview.removeAttribute('src');
      preview.hidden = true;
    };
    this.stopBody = () => clearPreview();

    const setStatus = (msg: string, tone: '' | 'error' | 'ok' = '') => {
      status.textContent = msg;
      status.className = tone ? `photo-status ${tone}` : 'photo-status';
      status.hidden = !msg;
    };

    const errorMessage = (err: unknown) =>
      err instanceof CloudError ? err.message : 'Có trục trặc nhỏ, thử lại nhé.';

    const syncControls = () => {
      const canCloud = Boolean(this.cloud);
      toolbar.hidden = !canCloud;
      if (canCloud) {
        const full = this.own.length >= MAX_CLOUD_PHOTOS;
        addBtn.disabled = this.photoBusy || full;
        addBtn.textContent = full ? 'Đã đủ 12 ảnh' : 'Thêm ảnh';
        quota.textContent = `${this.own.length}/${MAX_CLOUD_PHOTOS} ảnh`;
      }
      retryBox.hidden = !canCloud || !this.pendingRetry;
      retrySend.disabled = this.photoBusy;
      retryDrop.disabled = this.photoBusy;
      saveBtn.disabled = this.photoBusy || !selectedFile;
      cancelBtn.disabled = this.photoBusy;
      fileInput.disabled = this.photoBusy;
      captionInput.disabled = this.photoBusy;
      for (const btn of strip.querySelectorAll<HTMLButtonElement>('.photo-card-actions button')) {
        btn.disabled = this.photoBusy;
      }
    };

    const closeComposer = () => {
      selectedFile = null;
      replaceTarget = null;
      fileInput.value = '';
      clearPreview();
      composer.hidden = true;
      gallery.hidden = false;
      syncControls();
    };

    const openComposer = (target: Picture | null) => {
      if (this.photoBusy) return;
      replaceTarget = target;
      selectedFile = null;
      fileInput.value = '';
      clearPreview();
      compTitle.textContent = target ? 'Đổi ảnh này' : 'Thêm ảnh mới';
      pickText.textContent = 'Chọn ảnh từ máy';
      captionInput.value = target?.caption ?? '';
      saveBtn.textContent = target ? 'Lưu ảnh mới' : 'Lưu ảnh';
      setStatus('');
      gallery.hidden = true;
      composer.hidden = false;
      syncControls();
      this.dialog.scrollTop = 0;
    };

    const current = () => Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth));
    const go = (i: number, instant = false) => {
      const clamped = Math.max(0, Math.min(cards.length - 1, i));
      strip.scrollTo({ left: clamped * strip.clientWidth, behavior: instant || this.o.calm ? 'auto' : 'smooth' });
    };
    const refreshStrip = () => {
      if (!cards.length) return;
      const i = Math.max(0, Math.min(cards.length - 1, current()));
      where.textContent = `${i + 1}/${cards.length}`;
      prev.disabled = i === 0;
      next.disabled = i === cards.length - 1;
      // Chỉ tải và giải mã ảnh đang xem và hai ảnh cạnh nó.
      for (const c of cards.slice(Math.max(0, i - 1), i + 2)) {
        if (c.asked) continue;
        c.asked = true;
        c.picture.load().then((url) => {
          if (c.img.isConnected) c.img.src = url;
        }, () => {
          if (c.card.isConnected) c.card.classList.add('broken');
        });
      }
    };

    const renderGallery = (targetIndex = 0) => {
      this.title.textContent = this.pictureTitle(mode);
      strip.replaceChildren();
      const canCloud = Boolean(this.cloud);
      cards = this.pictureList(mode).map((picture, i) => {
        const card = make('figure', 'polaroid');
        const img = make('img');
        img.alt = picture.caption || `Ảnh ${i + 1}`;
        img.width = picture.w;
        img.height = picture.h;
        img.style.setProperty('--ratio', String(picture.w / picture.h));
        card.append(img, make('figcaption', '', picture.caption));

        if (canCloud && picture.id) {
          const id = picture.id;
          const row = make('div', 'photo-card-actions');
          const showDefault = () => {
            row.replaceChildren();
            const swap = make('button', 'ghost photo-mini', 'Đổi ảnh');
            const del = make('button', 'ghost photo-mini photo-danger-ghost', 'Xóa');
            swap.type = del.type = 'button';
            swap.disabled = del.disabled = this.photoBusy;
            swap.addEventListener('click', () => openComposer(picture));
            del.addEventListener('click', () => showConfirm());
            row.append(swap, del);
          };
          const showConfirm = () => {
            if (this.photoBusy) return;
            row.replaceChildren();
            const ask = make('span', 'photo-confirm-label', 'Xóa ảnh này?');
            const yes = make('button', 'photo-mini photo-danger', 'Xóa thật');
            const no = make('button', 'ghost photo-mini', 'Thôi');
            yes.type = no.type = 'button';
            no.addEventListener('click', showDefault);
            yes.addEventListener('click', () => void runDelete(id, i));
            row.append(ask, yes, no);
          };
          showDefault();
          card.append(row);
        }

        strip.append(card);
        return { card, img, picture, asked: false };
      });
      nav.hidden = cards.length < 2;
      syncControls();
      requestAnimationFrame(() => {
        if (!strip.isConnected) return;
        go(targetIndex, true);
        refreshStrip();
      });
    };

    const finishRefresh = async (targetIndex: number, okMessage: string) => {
      const prevCloud = await this.refreshCloud();
      if (!strip.isConnected) {
        for (const old of prevCloud) old.revoke();
        return;
      }
      closeComposer();
      renderGallery(targetIndex);
      setStatus(okMessage, 'ok');
      // Giải phóng blob URL cũ sau khi danh sách ảnh mới đã được gắn vào DOM.
      setTimeout(() => { for (const old of prevCloud) old.revoke(); }, 200);
    };

    const runDelete = async (id: string, index: number) => {
      if (!this.cloud || this.photoBusy) return;
      this.photoBusy = true;
      setStatus('Đang xóa ảnh...');
      syncControls();
      try {
        await this.cloud.hide(id);
        await finishRefresh(Math.max(0, Math.min(index, this.own.length - 2)), 'Đã xóa ảnh.');
      } catch (err) {
        if (strip.isConnected) setStatus(errorMessage(err), 'error');
      } finally {
        this.photoBusy = false;
        if (strip.isConnected) syncControls();
      }
    };

    const runSave = async () => {
      if (!this.cloud || !selectedFile || this.photoBusy) return;
      const target = replaceTarget;
      const caption = captionInput.value.trim().slice(0, 80);
      this.photoBusy = true;
      setStatus('Đang nén và mã hóa ảnh...');
      syncControls();
      try {
        const payload = await this.cloud.prepareUpload(selectedFile, caption);
        if (!target) {
          setStatus('Đang gửi ảnh lên album...');
          await this.cloud.add(payload);
          const nextCount = this.own.length + 1;
          const idx = mode === 'line' ? Math.min(3, nextCount - 1) : Math.max(0, nextCount - 5);
          let ok = 'Đã thêm ảnh mới!';
          if (mode === 'line' && nextCount > 4) ok = `Đã thêm ảnh số ${nextCount}! Ảnh từ số 5 trở đi nằm trong Rương kỷ niệm.`;
          else if (mode === 'trunk' && nextCount <= 4) ok = 'Đã thêm ảnh! 4 ảnh đầu treo trên dây ảnh dưới lò sưởi.';
          await finishRefresh(idx, ok);
        } else if (this.own.length < MAX_CLOUD_PHOTOS) {
          setStatus('Đang gửi ảnh mới...');
          await this.cloud.add(payload);
          let ok = 'Đã đổi ảnh!';
          try {
            setStatus('Đang ẩn ảnh cũ...');
            await this.cloud.hide(target.id!);
          } catch {
            ok = 'Đã lưu ảnh mới, nhưng chưa ẩn được ảnh cũ — bạn có thể xóa ảnh cũ sau nhé.';
          }
          const idx = mode === 'line' ? Math.min(3, Math.max(0, this.own.length - 1)) : Math.max(0, this.own.length - 5);
          await finishRefresh(idx, ok);
        } else {
          // Đã đủ 12 ảnh: phải ẩn ảnh cũ trước rồi mới thêm ảnh mới, và giữ sẵn gói đã nén để thử gửi lại nếu rớt mạng.
          setStatus('Đang tạm ẩn ảnh cũ...');
          await this.cloud.hide(target.id!);
          this.pendingRetry = payload;
          setStatus('Đang gửi ảnh mới...');
          try {
            await this.cloud.add(payload);
            this.pendingRetry = null;
            const idx = mode === 'line' ? 3 : Math.max(0, MAX_CLOUD_PHOTOS - 5);
            await finishRefresh(idx, 'Đã đổi ảnh!');
          } catch (err) {
            // Ẩn ảnh cũ đã xong nhưng gửi ảnh mới lỗi: nạp lại danh sách và giữ nguyên nút thử gửi lại.
            try {
              const prevCloud = await this.refreshCloud();
              if (strip.isConnected) {
                closeComposer();
                renderGallery(0);
              }
              setTimeout(() => { for (const old of prevCloud) old.revoke(); }, 200);
            } catch { /* vẫn hiện nút thử gửi lại bên dưới */ }
            if (strip.isConnected) {
              setStatus(`${errorMessage(err)} Bấm "Thử gửi lại ảnh mới" để gửi tiếp nhé.`, 'error');
            }
          }
        }
      } catch (err) {
        if (strip.isConnected) setStatus(errorMessage(err), 'error');
      } finally {
        this.photoBusy = false;
        if (strip.isConnected) syncControls();
      }
    };

    const runRetry = async () => {
      if (!this.cloud || !this.pendingRetry || this.photoBusy) return;
      this.photoBusy = true;
      setStatus('Đang gửi lại ảnh mới...');
      syncControls();
      try {
        await this.cloud.add(this.pendingRetry);
        this.pendingRetry = null;
        const idx = mode === 'line' ? Math.min(3, this.own.length) : Math.max(0, this.own.length - 4);
        await finishRefresh(idx, 'Đã lưu ảnh mới!');
      } catch (err) {
        if (strip.isConnected) setStatus(errorMessage(err), 'error');
      } finally {
        this.photoBusy = false;
        if (strip.isConnected) syncControls();
      }
    };

    strip.addEventListener('scroll', refreshStrip, { passive: true });
    prev.addEventListener('click', () => go(current() - 1));
    next.addEventListener('click', () => go(current() + 1));
    addBtn.addEventListener('click', () => openComposer(null));
    cancelBtn.addEventListener('click', () => { setStatus(''); closeComposer(); });
    saveBtn.addEventListener('click', () => void runSave());
    retrySend.addEventListener('click', () => void runRetry());
    retryDrop.addEventListener('click', () => {
      this.pendingRetry = null;
      setStatus('');
      syncControls();
    });
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0] ?? null;
      selectedFile = file;
      clearPreview();
      if (file) {
        pickText.textContent = 'Chọn ảnh khác';
        previewUrl = URL.createObjectURL(file);
        preview.src = previewUrl;
        preview.hidden = false;
        setStatus('');
      } else {
        pickText.textContent = 'Chọn ảnh từ máy';
      }
      syncControls();
    });

    await this.prepare();
    if (!strip.isConnected) return; // đã đóng trong lúc chờ
    renderGallery(0);
  }

  private async openGlobe() {
    this.open('Quả cầu tuyết', 'globe');
    const size = Math.round(Math.min(300, innerWidth * 0.7, innerHeight * 0.5));
    const canvas = make('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Ảnh kỷ niệm trong quả cầu tuyết');
    const text = make('p', '', 'Lắc nhẹ, tuyết rơi, và một ngày cũ hiện ra.');
    this.body.append(canvas, text);
    const flakes = Array.from({ length: 46 }, () => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, v: 0.12 + Math.random() * 0.2, d: Math.random() * 6,
    }));
    let picture: HTMLImageElement | null = null;
    const mid = size / 2;
    const r = mid - 5;
    this.animate(canvas, size, size, (g, t) => {
      g.save();
      g.beginPath();
      g.arc(mid, mid, r, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = '#cfe0ea';
      g.fillRect(0, 0, size, size);
      if (picture) {
        const k = Math.max(size / picture.naturalWidth, size / picture.naturalHeight);
        const [w, h] = [picture.naturalWidth * k, picture.naturalHeight * k];
        g.drawImage(picture, (size - w) / 2, (size - h) * (h > size ? 0.4 : 0.5), w, h);
      }
      g.fillStyle = 'rgba(255,255,255,0.92)';
      const storm = Math.max(0, 1 - t / 2.5); // lúc mới lắc, tuyết xoáy mạnh
      const fallen = t + 2 * (t < 2.5 ? t - (t * t) / 5 : 1.25);
      for (const f of flakes) {
        const y = (f.y + fallen * f.v) % 1;
        const x = f.x + Math.sin(t * 2 + f.d) * (0.02 + storm * 0.12);
        g.beginPath();
        g.arc(x * size, y * size, f.r, 0, Math.PI * 2);
        g.fill();
      }
      const glass = g.createRadialGradient(size * 0.36, size * 0.3, size * 0.05, mid, mid, r);
      glass.addColorStop(0, 'rgba(255,255,255,0.34)');
      glass.addColorStop(0.35, 'rgba(255,255,255,0)');
      glass.addColorStop(0.82, 'rgba(40,60,90,0)');
      glass.addColorStop(1, 'rgba(40,60,90,0.42)');
      g.fillStyle = glass;
      g.fillRect(0, 0, size, size);
      g.restore();
      g.strokeStyle = '#8a5a35';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(mid, mid, r, 0, Math.PI * 2);
      g.stroke();
    });
    await this.prepare();
    const chosen = this.own.at(-1) ?? this.trip[5];
    if (this.own.length && chosen.caption) text.textContent = chosen.caption;
    try {
      const img = new Image();
      img.src = await chosen.load();
      await img.decode();
      picture = img;
    } catch { /* không tải được ảnh: quả cầu vẫn có tuyết rơi */ }
  }

  private playTune() {
    if (this.stopTune) { this.silence(); return; }
    this.visit('gramophone');
    if (this.o.sound.isMuted) this.o.sound.toggle(); // chạm máy hát là muốn nghe: bật loa luôn
    this.o.effects.touchRoom('gramophone');
    this.buttons.get('gramophone')!.setAttribute('aria-pressed', 'true');
    this.stopTune = this.o.sound.musicBox(() => this.o.effects.tuneNote(), () => this.silence());
    this.maybeCelebrate();
  }

  private silence() {
    if (!this.stopTune) return;
    this.stopTune();
    this.stopTune = null;
    this.o.effects.stopGramophone();
    this.buttons.get('gramophone')!.setAttribute('aria-pressed', 'false');
  }

  /** Bong bóng giấc mơ phía trên Bông: chiếu lại bảy cảnh đã qua. Chạm lần nữa để Bông tỉnh. */
  private startDream() {
    if (this.dream) { this.endDream(true); return; }
    this.visit('cat');
    this.o.effects.touchRoom('cat');
    const w = Math.round(Math.min(330, innerWidth * 0.78, innerHeight * 0.72));
    const h = Math.round(w * 0.74);
    const cat = this.buttons.get('cat')!.getBoundingClientRect();
    const left = Math.min(innerWidth - w - 8, Math.max(8, cat.left + cat.width / 2 - w * 0.4));
    const top = Math.max(8, cat.top - h + 6);
    const canvas = make('canvas');
    canvas.id = 'dream';
    canvas.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px`;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `Bông mơ lại chuyến đi: ${SCENES.map((s) => s.title).join(', ')}`);
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const g = canvas.getContext('2d')!;
    g.scale(dpr, dpr);
    this.root.append(canvas);

    const cloudH = h * 0.86;
    const puffs = [[0.22, 0.56, 0.2], [0.36, 0.36, 0.23], [0.6, 0.31, 0.24], [0.79, 0.5, 0.2], [0.66, 0.68, 0.22], [0.4, 0.7, 0.22], [0.5, 0.5, 0.27]];
    const cloud = new Path2D();
    for (const [x, y, r] of puffs) {
      const puff = new Path2D();
      puff.ellipse(x * w, y * cloudH, r * w, r * cloudH * 1.25, 0, 0, Math.PI * 2);
      cloud.addPath(puff);
    }
    const catX = cat.left + cat.width * 0.62 - left;
    const calm = this.o.calm;
    const step = calm ? 2 : 1.7;
    const thumbs: HTMLCanvasElement[] = [];
    const thumb = (i: number) => (thumbs[i] ??= this.o.stage.thumbnail(i, Math.round(w * 1.5), Math.round(cloudH * 1.5)));
    const start = performance.now();
    const state = { canvas, frame: 0 };
    this.dream = state;
    const draw = () => {
      if (this.dream !== state) return;
      const t = (performance.now() - start) / 1000;
      const i = Math.floor(t / step);
      if (i >= SCENES.length) { this.endDream(true); return; }
      const k = t / step - i;
      g.clearRect(0, 0, w, h);
      g.lineWidth = 9;
      g.strokeStyle = '#fffaf0';
      g.lineJoin = 'round';
      g.stroke(cloud);
      g.save();
      g.clip(cloud);
      const paint = (n: number, zoom: number, alpha: number) => {
        g.globalAlpha = alpha;
        g.drawImage(thumb(n), (w - w * zoom) / 2, (cloudH - cloudH * zoom) / 2, w * zoom, cloudH * zoom);
      };
      paint(i, calm ? 1 : 1.02 + k * 0.08, 1);
      if (!calm && k > 0.78 && i + 1 < SCENES.length) paint(i + 1, 1.02, (k - 0.78) / 0.22);
      g.globalAlpha = 1;
      // Sương kem quanh mép cho giống giấc mơ.
      const haze = g.createRadialGradient(w / 2, cloudH / 2, cloudH * 0.3, w / 2, cloudH / 2, w * 0.52);
      haze.addColorStop(0, 'rgba(255,250,240,0)');
      haze.addColorStop(1, 'rgba(255,250,240,0.85)');
      g.fillStyle = haze;
      g.fillRect(0, 0, w, h);
      g.font = 'italic 600 15px "Noto Serif", serif';
      g.textAlign = 'center';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(255,250,240,0.95)';
      g.strokeText(SCENES[i].title, w / 2, cloudH * 0.84);
      g.fillStyle = '#5b2a26';
      g.fillText(SCENES[i].title, w / 2, cloudH * 0.84);
      g.restore();
      g.fillStyle = '#fffaf0';
      for (const [dx, dy, r] of [[-3, 18, 7], [4, 6, 4.5]]) {
        g.beginPath();
        g.arc(catX + dx, h - dy, r, 0, Math.PI * 2);
        g.fill();
      }
      state.frame = requestAnimationFrame(draw);
    };
    draw();
  }

  private endDream(wake: boolean) {
    if (!this.dream) return;
    cancelAnimationFrame(this.dream.frame);
    this.dream.canvas.remove();
    this.dream = null;
    if (wake) this.o.effects.wakeCat();
    this.maybeCelebrate();
  }
}
