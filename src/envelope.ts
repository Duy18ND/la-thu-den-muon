/** Phong thư ở đầu và cuối truyện. Con tem là khung trống, shader đặt cảnh đang chạy vào đó. */

export interface Envelope { canvas: HTMLCanvasElement; stampC: [number, number]; stampW: number }

/** Bố cục phong thư, dùng chung cho tranh phong thư và màn mở đầu có Bông nhảy vào tem. */
export function envelopeLayout(w: number, h: number) {
  const portrait = h > w;
  // Con tem 16:9 để luôn thấy trọn bức tranh. Toạ độ uv, gốc ở dưới trái.
  const stampW = portrait ? 0.8 : 0.42;
  const stampC: [number, number] = portrait ? [0.5, 0.74] : [0.72, 0.66];
  const sw = stampW * w;
  const sh = (sw * 9) / 16;
  // Hình chữ nhật con tem tính bằng px, gốc ở trên trái.
  return { portrait, stampW, stampC, sw, sh, sx: stampC[0] * w - sw / 2, sy: (1 - stampC[1]) * h - sh / 2 };
}

export function paintEnvelope(w: number, h: number, name: string): Envelope {
  const dpr = Math.min(devicePixelRatio, 2);
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);

  const { portrait, stampW, stampC, sw, sh, sx, sy } = envelopeLayout(w, h);

  g.fillStyle = '#efe2c6';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(140,110,70,0.25)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, h);
  g.lineTo(w / 2, h * 0.5);
  g.lineTo(w, h);
  g.stroke();
  for (let x = -20; x < w + 20; x += 46) {
    for (const [y, odd] of [[0, 0], [h - 12, 1]] as const) {
      g.fillStyle = (Math.floor(x / 46) + odd) % 2 ? '#b73535' : '#2f5a3c';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 28, y);
      g.lineTo(x + 18, y + 12);
      g.lineTo(x - 10, y + 12);
      g.fill();
    }
  }

  // Viền răng cưa quanh con tem
  const pad = 9;
  g.fillStyle = '#fffaf0';
  g.fillRect(sx - pad, sy - pad, sw + pad * 2, sh + pad * 2);
  g.fillStyle = '#efe2c6';
  const bite = (x: number, y: number) => { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); };
  for (let x = sx - pad; x <= sx + sw + pad + 1; x += 13) { bite(x, sy - pad); bite(x, sy + sh + pad); }
  for (let y = sy - pad; y <= sy + sh + pad; y += 13) { bite(sx - pad, y); bite(sx + sw + pad, y); }

  const size = Math.min(w, h);
  g.fillStyle = '#5b2a26';
  g.textAlign = 'left';
  g.font = `700 ${size * 0.085}px "Noto Serif", serif`;
  const x = w * 0.08;
  const y = h * (portrait ? 0.62 : 0.6);
  g.fillText('Lá Thư', x, y);
  g.fillText('Đến Muộn', x, y + size * 0.1);
  g.font = `italic ${size * 0.045}px "Noto Serif", serif`;
  g.fillText(`Gửi ${name}`, x, y + size * 0.19);
  return { canvas: c, stampC, stampW };
}
