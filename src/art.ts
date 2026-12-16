/** Tranh TẠM vẽ bằng code. Ảnh thật trong public/assets sẽ được dùng thay (xem README). */

export type LayerName = 'scene' | 'mid' | 'near';

const W = 1280;
const H = 720;

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return [c, c.getContext('2d')!];
}

/** Số giả ngẫu nhiên cố định để mỗi lần mở tranh giống nhau. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function sky(g: CanvasRenderingContext2D, top: string, bottom: string, stars: number, seed: number) {
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, top);
  grd.addColorStop(1, bottom);
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  const r = seeded(seed);
  g.fillStyle = '#fff6dc';
  for (let i = 0; i < stars; i++) {
    g.globalAlpha = 0.3 + r() * 0.6;
    g.beginPath();
    g.arc(r() * W, r() * H * 0.55, 0.6 + r() * 1.6, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

function hills(g: CanvasRenderingContext2D, y: number, amp: number, color: string, phase: number) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x / 190 + phase) * amp + Math.sin(x / 71 + phase * 2) * amp * 0.3);
  g.lineTo(W, H);
  g.fill();
}

function pine(g: CanvasRenderingContext2D, x: number, y: number, h: number, color: string) {
  g.fillStyle = '#4a3427';
  g.fillRect(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.12);
  g.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    const top = y - h + i * h * 0.19;
    const half = h * (0.13 + i * 0.055);
    g.beginPath();
    g.moveTo(x, top);
    g.lineTo(x + half, top + h * 0.3);
    g.quadraticCurveTo(x, top + h * 0.25, x - half, top + h * 0.3);
    g.fill();
  }
}

function house(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wall: string) {
  g.fillStyle = wall;
  g.fillRect(x, y - h, w, h);
  g.fillStyle = '#7d2f2b';
  g.beginPath();
  g.moveTo(x - w * 0.1, y - h);
  g.lineTo(x + w / 2, y - h - h * 0.65);
  g.lineTo(x + w * 1.1, y - h);
  g.fill();
  g.strokeStyle = '#f4f7fb';
  g.lineWidth = 12;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x - w * 0.1, y - h);
  g.lineTo(x + w / 2, y - h - h * 0.65);
  g.lineTo(x + w * 1.1, y - h);
  g.stroke();
  for (const fx of [0.14, 0.66]) {
    g.shadowColor = '#ffc261';
    g.shadowBlur = 30;
    g.fillStyle = '#ffcf75';
    g.fillRect(x + w * fx, y - h * 0.68, w * 0.2, h * 0.28);
    g.shadowBlur = 0;
  }
  g.fillStyle = '#5a3a28';
  g.fillRect(x + w * 0.41, y - h * 0.48, w * 0.18, h * 0.48);
}

type Painter = (g: CanvasRenderingContext2D) => void;

const PAINTERS: Record<LayerName, Painter>[] = [
  // 1. Bưu điện
  {
    scene: (g) => {
      sky(g, '#1f2d4d', '#c98f7a', 90, 3);
      hills(g, 450, 45, '#7b85a8', 1);
      hills(g, 540, 25, '#e8edf5', 4);
      house(g, 540, 590, 210, 170, '#c9a27a');
      g.fillStyle = '#fff1d0';
      g.font = 'bold 30px "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.fillText('BƯU ĐIỆN', 645, 468);
    },
    mid: (g) => {
      pine(g, 250, 650, 320, '#24493f');
      pine(g, 1040, 660, 360, '#1f3f37');
      g.fillStyle = '#a83232';
      g.fillRect(790, 540, 60, 80);
      g.fillStyle = '#5a3a28';
      g.fillRect(812, 620, 16, 50);
      hills(g, 672, 12, '#f4f7fb', 2);
    },
    near: (g) => {
      hills(g, 700, 14, '#ffffff', 5);
    },
  },
  // 2. Cầu gỗ
  {
    scene: (g) => {
      sky(g, '#36527a', '#f0c9a0', 30, 7);
      hills(g, 380, 70, '#8c93b0', 2);
      hills(g, 470, 35, '#dfe6f1', 0);
      for (let i = 0; i < 9; i++) pine(g, 60 + i * 150, 500 + (i % 3) * 14, 100, '#35584f');
      g.fillStyle = '#9fc4dc';
      g.beginPath();
      g.moveTo(520, 470);
      g.bezierCurveTo(760, 540, 420, 620, 380, H);
      g.lineTo(900, H);
      g.bezierCurveTo(720, 620, 900, 540, 580, 470);
      g.fill();
    },
    mid: (g) => {
      g.strokeStyle = '#7a4f32';
      g.lineWidth = 26;
      g.beginPath();
      g.moveTo(330, 640);
      g.quadraticCurveTo(640, 500, 950, 640);
      g.stroke();
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(330, 580);
      g.quadraticCurveTo(640, 440, 950, 580);
      g.stroke();
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const x = 330 + 620 * t;
        const y = 640 - 280 * t * (1 - t);
        g.fillStyle = '#7a4f32';
        g.fillRect(x - 5, y - 62, 10, 62);
      }
    },
    near: (g) => {
      const r = seeded(21);
      g.strokeStyle = '#8a6b45';
      g.lineWidth = 3;
      for (let i = 0; i < 90; i++) {
        const x = i < 45 ? r() * 260 : W - r() * 260;
        g.beginPath();
        g.moveTo(x, H);
        g.quadraticCurveTo(x + 10, H - 70, x + (r() - 0.5) * 60, H - 60 - r() * 120);
        g.stroke();
      }
    },
  },
  // 3. Rừng thông
  {
    scene: (g) => {
      sky(g, '#0b1630', '#2d4a66', 140, 11);
      const r = seeded(31);
      for (let i = 0; i < 40; i++) pine(g, r() * W, 520 + r() * 60, 150 + r() * 90, '#17344a');
      hills(g, 580, 18, '#8fa6c4', 1);
      g.fillStyle = '#d5e0ee';
      g.beginPath();
      g.moveTo(610, 560);
      g.lineTo(670, 560);
      g.lineTo(880, H);
      g.lineTo(400, H);
      g.fill();
    },
    mid: (g) => {
      pine(g, 180, 720, 620, '#0f2b2c');
      pine(g, 340, 690, 420, '#143536');
      pine(g, 960, 690, 440, '#143536');
      pine(g, 1120, 720, 640, '#0f2b2c');
    },
    near: (g) => {
      pine(g, -20, 760, 780, '#07191c');
      pine(g, 1300, 760, 800, '#07191c');
    },
  },
  // 4. Hồ băng
  {
    scene: (g) => {
      sky(g, '#08112b', '#274a6b', 220, 13);
      g.fillStyle = '#31486b';
      g.beginPath();
      g.moveTo(0, 480);
      [140, 300, 470, 640, 820, 1010, 1180, W].forEach((x, i) => g.lineTo(x, i % 2 ? 470 : 320 + (i % 3) * 30));
      g.lineTo(W, 500);
      g.fill();
      const ice = g.createLinearGradient(0, 480, 0, H);
      ice.addColorStop(0, '#5f8fae');
      ice.addColorStop(1, '#cfe6f2');
      g.fillStyle = ice;
      g.fillRect(0, 480, W, H - 480);
    },
    mid: (g) => {
      g.fillStyle = '#6b4630';
      g.fillRect(760, 620, 400, 26);
      for (let x = 780; x < 1150; x += 90) g.fillRect(x, 646, 16, 74);
      g.shadowColor = '#ffc261';
      g.shadowBlur = 40;
      g.fillStyle = '#ffcf75';
      g.fillRect(1080, 560, 30, 44);
      g.shadowBlur = 0;
    },
    near: (g) => {
      g.strokeStyle = '#c8d6e6';
      g.lineWidth = 7;
      g.lineCap = 'round';
      const r = seeded(41);
      for (let i = 0; i < 9; i++) {
        const x = r() * 220;
        g.beginPath();
        g.moveTo(0, 40 + i * 24);
        g.quadraticCurveTo(x * 0.6, 60 + i * 18, x, 20 + r() * 260);
        g.stroke();
      }
    },
  },
  // 5. Chợ Noel
  {
    scene: (g) => {
      sky(g, '#231a3d', '#8a4d55', 60, 17);
      for (let i = 0; i < 6; i++) house(g, 40 + i * 215, 500, 130, 130 + (i % 2) * 40, i % 2 ? '#b98a6b' : '#9d7f8c');
      hills(g, 520, 8, '#e6dfe8', 0);
    },
    mid: (g) => {
      for (const x of [120, 460, 830]) {
        g.fillStyle = '#6b4630';
        g.fillRect(x, 470, 12, 180);
        g.fillRect(x + 268, 470, 12, 180);
        g.fillRect(x, 570, 280, 80);
        for (let i = 0; i < 7; i++) {
          g.fillStyle = i % 2 ? '#f4f0e6' : '#a83232';
          g.beginPath();
          g.moveTo(x - 10 + i * 43, 470);
          g.lineTo(x - 10 + (i + 1) * 43, 470);
          g.lineTo(x - 10 + (i + 0.5) * 43, 510);
          g.fill();
        }
        g.fillStyle = '#7a4f32';
        g.fillRect(x - 10, 440, 301, 30);
      }
      hills(g, 668, 6, '#f4eef2', 3);
    },
    near: (g) => {
      g.strokeStyle = '#1d3a2f';
      g.lineWidth = 6;
      g.beginPath();
      for (let x = 0; x <= W; x += 20) g.lineTo(x, 40 + Math.abs(Math.sin((x / W) * Math.PI * 4)) * 60);
      g.stroke();
      const colors = ['#ffd36b', '#ff7b6b', '#8fe3b0', '#8cc6ff'];
      for (let i = 0; i < 40; i++) {
        const x = i * 33 + 10;
        g.shadowColor = g.fillStyle = colors[i % 4];
        g.shadowBlur = 18;
        g.beginPath();
        g.arc(x, 48 + Math.abs(Math.sin((x / W) * Math.PI * 4)) * 60, 7, 0, Math.PI * 2);
        g.fill();
      }
      g.shadowBlur = 0;
    },
  },
  // 6. Cửa nhà
  {
    scene: (g) => {
      sky(g, '#152244', '#6b5a7d', 110, 19);
      hills(g, 520, 30, '#c7d1e6', 2);
      house(g, 420, 640, 440, 330, '#d2ac85');
    },
    mid: (g) => {
      g.strokeStyle = '#2f5a3c';
      g.lineWidth = 16;
      g.beginPath();
      g.arc(640, 530, 30, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#a83232';
      g.fillRect(470, 620, 70, 56);
      g.fillStyle = '#2f5a3c';
      g.fillRect(740, 630, 60, 46);
      g.fillStyle = '#ffd36b';
      g.fillRect(500, 620, 10, 56);
      g.fillRect(765, 630, 8, 46);
      hills(g, 676, 6, '#f4f7fb', 1);
    },
    near: (g) => {
      pine(g, 60, 750, 420, '#14302b');
      pine(g, 1230, 750, 460, '#14302b');
    },
  },
  // 7. Lò sưởi đêm Noel (tranh tạm ấm cúng cho đến khi bỏ ảnh Google Flow s7-scene-16x9.png vào)
  {
    scene: (g) => {
      const wall = g.createLinearGradient(0, 0, 0, H);
      wall.addColorStop(0, '#3a2420');
      wall.addColorStop(0.62, '#623a29');
      wall.addColorStop(1, '#4a2b1d');
      g.fillStyle = wall;
      g.fillRect(0, 0, W, H);

      // Cửa sổ tuyết đêm bên phải
      g.fillStyle = '#203657';
      g.fillRect(920, 170, 210, 230);
      g.fillStyle = '#e7eff8';
      for (let i = 0; i < 24; i++) {
        g.beginPath();
        g.arc(932 + ((i * 47) % 186), 182 + ((i * 73) % 200), 1.8 + (i % 2), 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = '#7b4f32';
      g.lineWidth = 12;
      g.strokeRect(920, 170, 210, 230);
      g.beginPath();
      g.moveTo(1025, 170); g.lineTo(1025, 400);
      g.moveTo(920, 285); g.lineTo(1130, 285);
      g.stroke();

      // Lò sưởi đá ấm giữa phòng
      g.fillStyle = '#8b7365';
      g.fillRect(465, 220, 350, 320);
      g.fillStyle = '#5c3926';
      g.fillRect(445, 215, 390, 26);
      g.fillStyle = '#241410';
      g.beginPath();
      g.roundRect(535, 320, 210, 220, [95, 95, 0, 0]);
      g.fill();

      // Ánh lửa tỏa ấm ra sàn
      const glow = g.createRadialGradient(640, 470, 20, 640, 500, 340);
      glow.addColorStop(0, 'rgba(255,190,85,0.65)');
      glow.addColorStop(0.5, 'rgba(255,135,55,0.25)');
      glow.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = glow;
      g.fillRect(280, 180, 720, 520);

      // Sàn gỗ và tấm thảm dệt ấm
      g.fillStyle = '#5a3825';
      g.fillRect(0, 535, W, H - 535);
      g.fillStyle = '#8d3632';
      g.beginPath();
      g.ellipse(640, 632, 340, 58, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#e7c98f';
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(640, 632, 305, 46, 0, 0, Math.PI * 2);
      g.stroke();
    },
    mid: (g) => {
      // Cây thông Noel sáng đèn bên trái
      pine(g, 240, 595, 400, '#1e4a38');
      const lights = ['#ffd36b', '#ff826c', '#fff4c8', '#8ce3b5'];
      for (let i = 0; i < 22; i++) {
        const y = 250 + i * 14;
        const span = 24 + i * 5.4;
        const x = 240 + Math.sin(i * 1.9) * span;
        g.shadowColor = g.fillStyle = lights[i % lights.length];
        g.shadowBlur = 16;
        g.beginPath();
        g.arc(x, y, 5.5, 0, Math.PI * 2);
        g.fill();
      }
      g.shadowBlur = 0;
      // Ngôi sao trên ngọn thông
      g.fillStyle = '#ffe082';
      g.beginPath();
      g.arc(240, 195, 14, 0, Math.PI * 2);
      g.fill();
      // Tất Giáng Sinh treo lò sưởi
      for (const [sx, col] of [[500, '#b53935'], [565, '#2f6545'], [715, '#b53935']] as const) {
        g.fillStyle = col;
        g.beginPath();
        g.roundRect(sx, 242, 26, 48, 8);
        g.fill();
        g.fillStyle = '#fbf3e0';
        g.fillRect(sx - 2, 240, 30, 12);
      }
    },
    near: (g) => {
      // Hộp quà nhỏ ở hai góc dưới
      const box = (x: number, y: number, w: number, h: number, col: string) => {
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
        g.fillStyle = '#e9b949';
        g.fillRect(x + w / 2 - 5, y, 10, h);
        g.fillRect(x, y + h / 2 - 5, w, 10);
      };
      box(55, 610, 96, 84, '#a83232');
      box(160, 642, 74, 58, '#2d5c41');
      box(1110, 615, 98, 82, '#2d5c41');
      box(1030, 646, 72, 56, '#b84239');
    },
  },
];

export function paintLayer(scene: number, layer: LayerName): HTMLCanvasElement {
  const [c, g] = canvas();
  PAINTERS[scene][layer](g);
  return c;
}
