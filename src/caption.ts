/**
 * Lời kể hiện ra theo kiểu riêng của từng cảnh; chuyển động nằm trong style.css theo data-anim.
 * Trình đọc màn hình nhận nguyên câu, phần chữ cắt nhỏ để chạy hiệu ứng thì ẩn với nó.
 * Chữ (có tên lấy từ link) chỉ đi vào trang bằng textContent.
 */
import type { CaptionStyle } from './story';

const segmenter = 'Segmenter' in Intl ? new Intl.Segmenter('vi', { granularity: 'grapheme' }) : null;
const letters = (word: string) => (segmenter ? Array.from(segmenter.segment(word), (s) => s.segment) : Array.from(word));

/** Số mili giây giữa hai đơn vị liền nhau: chữ cái với gõ chữ và viết tay, từ với các kiểu còn lại. */
const STEP: Record<CaptionStyle, number> = { type: 28, wind: 75, glow: 110, mist: 80, pop: 130, ink: 32, card: 55 };

const make = (className: string, text = '') => {
  const node = document.createElement('span');
  node.className = className;
  node.textContent = text;
  return node;
};

export function showCaption(el: HTMLElement, text: string, style: CaptionStyle | null) {
  if (!style) {
    delete el.dataset.anim;
    el.textContent = text;
    return;
  }
  const visual = make('');
  visual.setAttribute('aria-hidden', 'true');
  const step = STEP[style];
  let at = 0;
  for (const [i, word] of text.normalize('NFC').split(' ').entries()) {
    if (i) visual.append(' ');
    const box = make('word');
    const parts = style === 'type' ? letters(word) : [word];
    for (const part of parts) {
      const unit = make('unit', part);
      unit.style.animationDelay = `${at}ms`;
      box.append(unit);
      // Viết tay: từ dài viết lâu hơn, nét bút chạy đều.
      if (style === 'ink') {
        const time = (letters(part).length + 1) * step;
        unit.style.animationDuration = `${time}ms`;
        at += time;
      } else at += step;
    }
    visual.append(box);
  }
  el.dataset.anim = style;
  el.replaceChildren(make('sr-only', text), visual);
}
