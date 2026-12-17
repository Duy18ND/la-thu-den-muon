/**
 * Kết thúc bí mật: mở đủ 12 kỷ niệm và thắp đủ đèn lồng thì ngôi sao trên cây sáng lên, chạm vào mở tấm thiệp ẩn.
 * Không chặn gì cả: không làm thì vẫn đọc thư như thường.
 */
import { clipFrame, clipLength } from './anim';
import { ROOM } from './room';
import { drawCell } from './sheet2d';
import { isCompactDevice } from './stage';
import { SECRET } from './story';

type Project = (u: number, v: number) => { x: number; y: number; scale: number };
type Step = [frame: number, seconds: number];

/** Tranh dọc: ngọn cây nằm ngoài mép màn hình nên sao treo ở cành còn thấy được. */
const PORTRAIT_STAR: [number, number] = [0.14, 0.45];
const IDLE: Step[] = [[0, 1.1], [1, 0.3], [2, 0.6], [1, 0.3], [0, 0.8], [5, 0.7]];
const BURST: Step[] = [[2, 0.12], [3, 0.3], [4, 0.25], [5, 0.3]];
const STORE = 'den-long-du';

export interface SecretOptions {
  calm: boolean;
  /** Tên người nhận. */
  name: string;
  portrait(): boolean;
  /** Khóa và mở lại việc cuộn trang khi tấm thiệp mở. */
  hold(on: boolean): void;
  /** Đóng tấm thiệp bí mật. */
  onClose(): void;
}

export class SecretEnding {
  private button = document.createElement('button');
  private canvas = document.createElement('canvas');
  private dialog = document.createElement('dialog');
  private tappedAt = -1;
  private size = 0;
  private lanterns = false;
  private hudBox = { key: '', left: 0, right: 0, bottom: 0 };
  private lastTransform = '';

  constructor(private o: SecretOptions) {
    try { this.lanterns = sessionStorage.getItem(STORE) === '1'; } catch { /* không lưu được: thắp lại là xong */ }

    this.button.type = 'button';
    this.button.id = 'secret-star';
    this.button.hidden = true;
    this.button.setAttribute('aria-label', 'Ngôi sao đang sáng, chạm để mở điều bí mật');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.button.append(this.canvas);
    this.button.addEventListener('click', () => this.tap());

    const title = document.createElement('h2');
    title.id = 'secret-title';
    title.textContent = SECRET.title;
    const text = document.createElement('p');
    text.textContent = SECRET.text.replace(/\{ten\}/g, () => o.name);
    const form = document.createElement('form');
    form.method = 'dialog';
    form.className = 'actions';
    const close = document.createElement('button');
    close.textContent = 'Đóng';
    form.append(close);
    this.dialog.id = 'secret';
    this.dialog.setAttribute('aria-labelledby', title.id);
    this.dialog.setAttribute('data-lenis-prevent', '');
    this.dialog.append(title, text, form);
    this.dialog.addEventListener('close', () => { o.hold(false); o.onClose(); });

    document.body.append(this.button, this.dialog);
  }

  /** Đã từng thắp đủ đèn lồng trong lượt xem này (nhớ qua cả lần tải lại khi xoay máy). */
  get lanternsDone() {
    return this.lanterns;
  }

  markLanterns() {
    if (this.lanterns) return;
    this.lanterns = true;
    try { sessionStorage.setItem(STORE, '1'); } catch { /* bỏ qua */ }
  }

  private tap() {
    if (this.tappedAt >= 0) return;
    this.tappedAt = performance.now() / 1000;
    window.setTimeout(() => {
      this.tappedAt = -1;
      // Trong lúc sao lóe đã cuộn đi chỗ khác hoặc mở thứ khác thì thôi.
      if (this.button.hidden || document.querySelector('dialog[open]')) return;
      this.o.hold(true);
      this.dialog.showModal();
    }, this.o.calm ? 0 : clipLength(BURST) * 1000);
  }

  /** Gọi mỗi khung hình; `visible` = đang đứng ở phòng và đã đủ điều kiện. */
  update(visible: boolean, project: Project, time: number) {
    if (this.button.hidden === visible) this.button.hidden = !visible;
    if (!visible) return;
    const port = this.o.portrait();
    const at = project(...(port ? PORTRAIT_STAR : ROOM.land.star!));
    const size = Math.round(Math.max(64, at.scale * 720 * (port ? 0.09 : 0.17)));
    if (size !== this.size) {
      this.size = size;
      const dpr = Math.min(devicePixelRatio, isCompactDevice() ? 1.5 : 2);
      this.button.style.width = this.button.style.height = `${size}px`;
      this.canvas.width = this.canvas.height = Math.round(size * dpr);
      this.canvas.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    // Không để sao trôi khỏi màn hình hay nấp sau lời kể; cache khung HUD theo cỡ màn hình để không ép Reflow mỗi frame.
    const x = Math.min(innerWidth - size / 2, Math.max(size / 2, at.x));
    const key = `${innerWidth}x${innerHeight}`;
    if (this.hudBox.key !== key) {
      const hud = document.getElementById('story-hud')!.getBoundingClientRect();
      this.hudBox = { key, left: hud.left, right: hud.right, bottom: hud.bottom };
    }
    const covered = x + size / 2 > this.hudBox.left && x - size / 2 < this.hudBox.right;
    const y = covered ? Math.max(at.y, this.hudBox.bottom + size / 2) : at.y;
    const css = `translate(${(x - size / 2).toFixed(1)}px,${(y - size / 2).toFixed(1)}px)`;
    if (css !== this.lastTransform) {
      this.lastTransform = css;
      this.button.style.transform = css;
    }

    const g = this.canvas.getContext('2d')!;
    g.clearRect(0, 0, size, size);
    let frame = 0;
    if (!this.o.calm) {
      frame = this.tappedAt >= 0
        ? clipFrame(BURST, performance.now() / 1000 - this.tappedAt)
        : clipFrame(IDLE, time % clipLength(IDLE));
    }
    // Ô ảnh cao hơn nút một nửa để tia sáng tỏa ra ngoài; tâm ngôi sao ở khoảng 40% ô.
    const cell = size * 1.2;
    drawCell(g, 'star-topper', frame, size / 2, size / 2 + cell * (0.91 - 0.45), cell);
  }
}
