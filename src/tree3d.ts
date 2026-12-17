/**
 * Sân khấu Cây thông 3D & Vòng ảnh Polaroid điện ảnh — Bản VIP Pro Animation (cảnh 7, lazy-load).
 * - Khung hình cận cảnh (cây cao ~85% sân khấu), mở màn Crane-In Orbit Sweep + hỗ trợ Pinch/Ctrl+Wheel/Double-tap Zoom.
 * - Tán thông kim Bắc Âu 3D (~1.080 cụm nhánh qua 1 InstancedMesh) + phản chiếu PBR lò sưởi (PMREM dùng chung).
 * - Hệ đèn xoay vòng kép: 104 bóng đèn dây chạy sóng xoắn ốc kèm bokeh tia sao 6 cánh tự xoay +
 *   22 đốm đèn đom đóm thủy tinh bay quỹ đạo ngược chiều quanh tán thông kèm PointLight xoay thật.
 * - 2 Dải lụa ánh sáng Volumetric 3D (GLSL Flowing Silk Ribbon) uốn xoắn ốc từ gốc quà lên sao Bethlehem 8 cánh.
 * - Vệt đuôi sao băng theo vận tốc vuốt/chuột, quỹ đạo Polaroid elip nghiêng + ánh kim viền từ tính, chạm 3 vùng (Sao / Tán cây / Hộp quà).
 * - Tương thích THREE.ColorManagement.enabled = false; chỉ dùng DOM + textContent; dọn sạch VRAM khi đóng.
 */
import * as THREE from 'three';
import { seeded } from './art';
import type { Picture } from './photos';
import { isCompactDevice } from './stage';
import type { Keepsake, KeepsakeId } from './story';

export interface Tree3DOptions {
  container: HTMLElement;
  dialog: HTMLDialogElement;
  titleEl: HTMLElement;
  pictures: Picture[];
  keepsakes: Keepsake[];
  seenKeepsakes: ReadonlySet<string>;
  calm: boolean;
  onVisitKeepsake(k: Keepsake, index: number): void;
  onStarChime?(): void;
  onTreeRustle?(): void;
  onGiftChime?(): void;
  onContextLost?(): void;
}

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

const keepTogether = (text: string) =>
  text.includes(' · ') ? text.split(' · ').map((s) => s.replace(/ /g, '\u00a0')).join('\u00a0· ') : text;

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = 2.39996323;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const denom = e1 - e0;
  if (Math.abs(denom) < 1e-6) return x >= e0 ? 1 : 0;
  const t = clamp((x - e0) / denom, 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeOutBack = (t: number) => {
  const x = clamp(t, 0, 1) - 1;
  return 1 + 2.25 * x * x * x + 1.25 * x * x;
};
const wrapAngle = (a: number) => {
  let r = (a + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
};

/** Đường bao tán thông Nordmann tự nhiên gồm 8 tầng cành xếp lớp có thung lũng bóng đổ xen giữa. */
function canopyProfileRadius(u: number): number {
  const clamped = clamp(u, 0, 1);
  const cone = Math.pow(1 - clamped, 0.88) * 1.44 + 0.055;
  const tierPhase = (clamped * 7.6) % 1;
  const whorl = 0.84 + 0.21 * Math.pow(1 - tierPhase, 0.68) * (1 - clamped * 0.28);
  return cone * whorl;
}

let cachedPineCanvas: { size: number; canvas: HTMLCanvasElement } | null = null;

/** Vẽ texture cụm cành kim thông 5 nhánh xanh rừng Bắc Âu sâu, phủ sương tuyết tinh tế ở đầu ngọn (cache canvas để mở lại tức thì). */
function createPineBranchTexture(): THREE.CanvasTexture {
  const size = isCompactDevice() ? 384 : 512;
  if (cachedPineCanvas && cachedPineCanvas.size === size) {
    const tex = new THREE.CanvasTexture(cachedPineCanvas.canvas);
    tex.colorSpace = THREE.NoColorSpace;
    return tex;
  }
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  if (size !== 512) g.scale(size / 512, size / 512);
  const rnd = seeded(1225);

  interface Shoot { x0: number; y0: number; x1: number; y1: number; spread: number; needles: number }
  const shoots: Shoot[] = [
    { x0: 256, y0: 492, x1: 256, y1: 30, spread: 132, needles: 290 },
    { x0: 256, y0: 382, x1: 112, y1: 132, spread: 86, needles: 165 },
    { x0: 256, y0: 374, x1: 400, y1: 128, spread: 86, needles: 165 },
    { x0: 256, y0: 250, x1: 156, y1: 68, spread: 66, needles: 110 },
    { x0: 256, y0: 246, x1: 356, y1: 66, spread: 66, needles: 110 },
  ];

  const passes: { colors: string[]; width: [number, number]; lenScale: number; jitter: number }[] = [
    { colors: ['#04120a', '#071c10', '#0a2415'], width: [4.8, 6.0], lenScale: 1.02, jitter: 0.14 },
    { colors: ['#0e331e', '#144227', '#1a4f30', '#113a22'], width: [2.9, 3.9], lenScale: 0.96, jitter: 0.18 },
    { colors: ['#1f5e38', '#296e43', '#357d4d', '#1b5231'], width: [1.7, 2.5], lenScale: 0.88, jitter: 0.22 },
  ];

  g.lineCap = 'round';
  for (let p = 0; p < passes.length; p++) {
    const pass = passes[p];
    if (p === 1) {
      for (const s of shoots) {
        const grad = g.createLinearGradient(s.x0, s.y0, s.x1, s.y1);
        grad.addColorStop(0, '#462b17');
        grad.addColorStop(1, '#6e472a');
        g.strokeStyle = grad;
        g.lineWidth = s.needles > 200 ? 8.5 : 5.5;
        g.beginPath();
        g.moveTo(s.x0, s.y0);
        g.lineTo(s.x1, s.y1);
        g.stroke();
      }
    }

    for (const s of shoots) {
      const dx = s.x1 - s.x0;
      const dy = s.y1 - s.y0;
      const baseAngle = Math.atan2(dy, dx);
      for (let i = 0; i < s.needles; i++) {
        const t = Math.pow(rnd(), 0.92);
        const sx = s.x0 + dx * t + (rnd() - 0.5) * 7;
        const sy = s.y0 + dy * t + (rnd() - 0.5) * 7;
        const side = i % 2 === 0 ? 1 : -1;
        const splay = side * (0.44 + rnd() * 0.48) + (rnd() - 0.5) * pass.jitter;
        const ang = baseAngle + splay;
        const taper = Math.sin(clamp(t * 0.88 + 0.12, 0, 1) * Math.PI * 0.92);
        const len = (0.34 + 0.66 * taper) * s.spread * pass.lenScale * (0.78 + rnd() * 0.34);

        g.strokeStyle = pass.colors[(i + Math.floor(rnd() * pass.colors.length)) % pass.colors.length];
        g.lineWidth = pass.width[0] + rnd() * (pass.width[1] - pass.width[0]);
        g.beginPath();
        g.moveTo(sx, sy);
        g.quadraticCurveTo(
          sx + Math.cos(ang) * len * 0.54,
          sy + Math.sin(ang) * len * 0.54 - 4,
          sx + Math.cos(ang) * len,
          sy + Math.sin(ang) * len,
        );
        g.stroke();
      }
    }
  }

  for (const s of shoots) {
    const dx = s.x1 - s.x0;
    const dy = s.y1 - s.y0;
    const baseAngle = Math.atan2(dy, dx);
    for (let k = 0; k < 7; k++) {
      const t = 0.66 + rnd() * 0.3;
      const px = s.x0 + dx * t + (rnd() - 0.5) * s.spread * 0.34;
      const py = s.y0 + dy * t + (rnd() - 0.5) * 18;
      const rad = (8 + rnd() * 13) * (0.5 + t * 0.45);
      const grd = g.createRadialGradient(px, py - rad * 0.18, 1, px, py, rad);
      grd.addColorStop(0, 'rgba(232, 245, 255, 0.36)');
      grd.addColorStop(0.6, 'rgba(205, 228, 248, 0.14)');
      grd.addColorStop(1, 'rgba(200, 225, 248, 0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(px, py, rad, 0, TAU);
      g.fill();
    }
    const frostCount = Math.round(s.needles * 0.22);
    for (let i = 0; i < frostCount; i++) {
      const t = 0.54 + Math.pow(rnd(), 0.75) * 0.44;
      const sx = s.x0 + dx * t;
      const sy = s.y0 + dy * t;
      const side = i % 2 === 0 ? 1 : -1;
      const ang = baseAngle + side * (0.4 + rnd() * 0.46);
      const taper = Math.sin(clamp(t * 0.88 + 0.12, 0, 1) * Math.PI * 0.92);
      const fullLen = (0.34 + 0.66 * taper) * s.spread * (0.78 + rnd() * 0.3);
      const startFrac = 0.66 + rnd() * 0.2;
      g.strokeStyle = i % 3 === 0 ? 'rgba(238, 247, 255, 0.72)' : 'rgba(204, 226, 245, 0.54)';
      g.lineWidth = 1.3 + rnd() * 1.0;
      g.beginPath();
      g.moveTo(sx + Math.cos(ang) * fullLen * startFrac, sy + Math.sin(ang) * fullLen * startFrac);
      g.lineTo(sx + Math.cos(ang) * fullLen, sy + Math.sin(ang) * fullLen);
      g.stroke();
    }
  }

  cachedPineCanvas = { size, canvas: c };
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Cụm cành 3D uốn cong gồm tán chính khum vòm và 2 cánh chéo ±36° tạo độ dày kim thông ở mọi góc nhìn. */
function createBoughGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const addRibbon = (halfW: number, rollAngle: number, zSegs: number, xSegs: number) => {
    const baseVertex = positions.length / 3;
    const cosR = Math.cos(rollAngle);
    const sinR = Math.sin(rollAngle);

    for (let iz = 0; iz <= zSegs; iz++) {
      const v = iz / zSegs;
      const z = v;
      const spineY = 0.035 * Math.sin(v * Math.PI) - 0.085 * v * v;
      const widthScale = 0.42 + 0.72 * Math.sin(clamp(v * 0.88 + 0.12, 0, 1) * Math.PI * 0.86);

      for (let ix = 0; ix <= xSegs; ix++) {
        const u = ix / xSegs;
        const nx = (u - 0.5) * 2;
        const localX = nx * halfW * widthScale;
        const archY = (1 - nx * nx) * 0.055;
        const rx = localX * cosR - archY * sinR;
        const ry = spineY + localX * sinR + archY * cosR;

        positions.push(rx, ry, z);
        const nVec = new THREE.Vector3(nx * 0.36 * cosR, 0.84, 0.22 + v * 0.28).normalize();
        normals.push(nVec.x, nVec.y, nVec.z);
        uvs.push(u, v);
      }
    }

    const row = xSegs + 1;
    for (let iz = 0; iz < zSegs; iz++) {
      for (let ix = 0; ix < xSegs; ix++) {
        const a = baseVertex + iz * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  };

  addRibbon(0.48, 0, 3, 2);
  addRibbon(0.34, 0.62, 3, 1);
  addRibbon(0.34, -0.62, 3, 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Dựng hình học Dải lụa ánh sáng Volumetric 3D uốn xoắn ốc từ chân cây lên sao đỉnh.
 * Mặt dải nghiêng theo sườn nón thông để luôn đón ống kính mượt mà không bị mỏng dẹt.
 */
function createHelixRibbonGeometry(phaseOffset: number, turns = 3.15, segs = 140): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const y = -1.34 + u * 2.86;
    const r = (1 - Math.pow(u, 0.86)) * 1.56 + 0.14 + 0.04 * Math.sin(u * 18 + phaseOffset);
    const a = u * turns * TAU + phaseOffset;
    const taper = Math.sin(Math.pow(u, 0.85) * Math.PI);
    const halfW = (0.045 + 0.115 * taper) * (1 - u * 0.25);

    const nx = Math.sin(a);
    const nz = Math.cos(a);
    // Nghiêng mặt dải 35° theo sườn cây để cả 2 mặt dải lụa nhìn dày và mềm từ chính diện
    const offR = halfW * 0.48;
    const offY = halfW * 0.88;

    positions.push(nx * (r - offR), y - offY, nz * (r - offR));
    uvs.push(u, 0);

    positions.push(nx * (r + offR), y + offY, nz * (r + offR));
    uvs.push(u, 1);

    if (i < segs) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Ngôi sao Bethlehem 8 cánh vát khối kim cương 3D phản chiếu ánh kim sắc cạnh. */
function createBethlehemStarGeometry(): THREE.BufferGeometry {
  const pts: number[] = [];
  const apexF = [0, 0, 0.105];
  const apexB = [0, 0, -0.105];
  const ring: [number, number, number][] = [];
  const count = 16;

  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count - Math.PI / 2;
    let r = 0.082;
    let z = 0;
    if (i % 2 === 0) {
      const rayIdx = i / 2;
      if (rayIdx % 2 === 0) {
        r = rayIdx === 0 || rayIdx === 4 ? 0.34 : 0.29;
        z = 0.012;
      } else {
        r = 0.195;
        z = -0.008;
      }
    }
    ring.push([Math.cos(a) * r, -Math.sin(a) * r, z]);
  }

  const pushTri = (a: number[], b: number[], c: number[]) => {
    pts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  for (let i = 0; i < count; i++) {
    const curr = ring[i];
    const next = ring[(i + 1) % count];
    pushTri(apexF, curr, next);
    pushTri(apexB, next, curr);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geo.computeVertexNormals();
  return geo;
}

function createGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  grd.addColorStop(0, 'rgba(255, 253, 240, 1)');
  grd.addColorStop(0.26, 'rgba(255, 226, 142, 0.78)');
  grd.addColorStop(0.62, 'rgba(255, 184, 78, 0.22)');
  grd.addColorStop(1, 'rgba(255, 170, 60, 0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createNordicRugTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.translate(256, 256);

  const outerGrd = g.createRadialGradient(0, 0, 30, 0, 0, 252);
  outerGrd.addColorStop(0, '#5e1f1c');
  outerGrd.addColorStop(0.72, '#8b2d28');
  outerGrd.addColorStop(0.95, '#6e211d');
  outerGrd.addColorStop(1, '#481412');
  g.fillStyle = outerGrd;
  g.beginPath();
  g.arc(0, 0, 250, 0, TAU);
  g.fill();

  const innerGrd = g.createRadialGradient(0, 0, 16, 0, 0, 192);
  innerGrd.addColorStop(0, '#cbb089');
  innerGrd.addColorStop(0.55, '#ead8b8');
  innerGrd.addColorStop(1, '#d8c099');
  g.fillStyle = innerGrd;
  g.beginPath();
  g.arc(0, 0, 190, 0, TAU);
  g.fill();

  g.strokeStyle = 'rgba(244, 208, 132, 0.72)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 196, 0, TAU);
  g.stroke();
  g.beginPath();
  g.arc(0, 0, 236, 0, TAU);
  g.stroke();

  const motifs = 28;
  for (let i = 0; i < motifs; i++) {
    const a = (i * TAU) / motifs;
    g.save();
    g.rotate(a);
    g.fillStyle = i % 2 === 0 ? '#f5dca4' : '#e6be74';
    g.beginPath();
    g.moveTo(216, -7);
    g.lineTo(226, 0);
    g.lineTo(216, 7);
    g.lineTo(206, 0);
    g.closePath();
    g.fill();
    g.restore();
  }

  g.strokeStyle = 'rgba(240, 220, 182, 0.55)';
  g.lineWidth = 2;
  for (let i = 0; i < 96; i++) {
    const a = (i * TAU) / 96;
    g.beginPath();
    g.moveTo(Math.cos(a) * 244, Math.sin(a) * 244);
    g.lineTo(Math.cos(a) * 253, Math.sin(a) * 253);
    g.stroke();
  }

  const ao = g.createRadialGradient(0, 0, 12, 0, 0, 155);
  ao.addColorStop(0, 'rgba(18, 10, 8, 0.56)');
  ao.addColorStop(0.55, 'rgba(28, 14, 10, 0.24)');
  ao.addColorStop(1, 'rgba(28, 14, 10, 0)');
  g.fillStyle = ao;
  g.beginPath();
  g.arc(0, 0, 155, 0, TAU);
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createGiftWrapTexture(baseHex: string, accentHex: string, kind: 'tartan' | 'stars' | 'stripes'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 128, 128);

  if (kind === 'tartan') {
    g.fillStyle = 'rgba(20, 48, 32, 0.34)';
    g.fillRect(0, 20, 128, 22);
    g.fillRect(20, 0, 22, 128);
    g.fillRect(0, 84, 128, 16);
    g.fillRect(84, 0, 16, 128);
    g.strokeStyle = accentHex;
    g.lineWidth = 2;
    for (const p of [31, 92]) {
      g.beginPath();
      g.moveTo(0, p); g.lineTo(128, p);
      g.moveTo(p, 0); g.lineTo(p, 128);
      g.stroke();
    }
  } else if (kind === 'stars') {
    g.fillStyle = accentHex;
    const pts = [[24, 24], [88, 28], [56, 64], [22, 98], [96, 94], [114, 58]];
    for (const [x, y] of pts) {
      g.beginPath();
      g.moveTo(x, y - 6); g.lineTo(x + 2, y - 2); g.lineTo(x + 6, y);
      g.lineTo(x + 2, y + 2); g.lineTo(x, y + 6); g.lineTo(x - 2, y + 2);
      g.lineTo(x - 6, y); g.lineTo(x - 2, y - 2);
      g.closePath();
      g.fill();
    }
  } else {
    g.strokeStyle = accentHex;
    g.lineWidth = 6;
    for (let i = -128; i < 256; i += 24) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 128, 128);
      g.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createOrangeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.translate(64, 64);
  g.fillStyle = '#a84712';
  g.beginPath();
  g.arc(0, 0, 60, 0, TAU);
  g.fill();
  g.fillStyle = '#f5dfb6';
  g.beginPath();
  g.arc(0, 0, 52, 0, TAU);
  g.fill();
  for (let i = 0; i < 9; i++) {
    const a0 = (i * TAU) / 9 + 0.06;
    const a1 = ((i + 1) * TAU) / 9 - 0.06;
    const grd = g.createRadialGradient(0, 0, 4, 0, 0, 47);
    grd.addColorStop(0, '#ffb94e');
    grd.addColorStop(0.65, i % 2 ? '#e57c22' : '#d66b1a');
    grd.addColorStop(1, '#b54d12');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(Math.cos((a0 + a1) / 2) * 6, Math.sin((a0 + a1) / 2) * 6);
    g.arc(0, 0, 47, a0, a1);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createPolaroidBackTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 256, 256);
  grd.addColorStop(0, '#f7eedc');
  grd.addColorStop(1, '#eadbc0');
  g.fillStyle = grd;
  g.fillRect(0, 0, c.width, c.height);

  g.strokeStyle = 'rgba(176, 134, 78, 0.42)';
  g.lineWidth = 3;
  g.strokeRect(14, 14, c.width - 28, c.height - 28);
  g.strokeStyle = 'rgba(176, 134, 78, 0.22)';
  g.lineWidth = 1.5;
  g.strokeRect(20, 20, c.width - 40, c.height - 40);

  g.fillStyle = 'rgba(142, 96, 48, 0.55)';
  g.font = 'italic 600 20px "Noto Serif", serif';
  g.textAlign = 'center';
  g.fillText('✦ Noel 2026 ✦', c.width / 2, c.height / 2 + 7);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Mặt trước tấm Polaroid 512×512 lũy thừa 2 (mipmap + anisotropy để chữ và ảnh nét mịn ở mọi góc nghiêng). */
function paintPolaroidFront(img: HTMLImageElement | null, caption: string, index: number, maxAniso = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;

  const paper = g.createLinearGradient(0, 0, 0, c.height);
  paper.addColorStop(0, '#fffefb');
  paper.addColorStop(1, '#f7eedc');
  g.fillStyle = paper;
  g.fillRect(0, 0, c.width, c.height);

  g.strokeStyle = 'rgba(184, 148, 98, 0.55)';
  g.lineWidth = 4;
  g.strokeRect(2, 2, c.width - 4, c.height - 4);

  const pad = 28;
  const pw = c.width - pad * 2;
  const ph = 376;
  g.fillStyle = '#e7dbc3';
  g.fillRect(pad, pad, pw, ph);

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    g.save();
    g.beginPath();
    g.rect(pad, pad, pw, ph);
    g.clip();
    const k = Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
    const dw = img.naturalWidth * k;
    const dh = img.naturalHeight * k;
    const dy = (ph - dh) * (dh > ph ? 0.38 : 0.5);
    g.drawImage(img, pad + (pw - dw) / 2, pad + dy, dw, dh);

    const innerVig = g.createRadialGradient(c.width / 2, pad + ph / 2, pw * 0.34, c.width / 2, pad + ph / 2, pw * 0.78);
    innerVig.addColorStop(0, 'rgba(30, 18, 10, 0)');
    innerVig.addColorStop(1, 'rgba(30, 18, 10, 0.14)');
    g.fillStyle = innerVig;
    g.fillRect(pad, pad, pw, ph);
    g.restore();
  } else {
    g.fillStyle = 'rgba(122, 75, 56, 0.48)';
    g.font = 'italic 600 28px "Noto Serif", serif';
    g.textAlign = 'center';
    g.fillText(`Kỷ niệm ${index + 1}`, c.width / 2, pad + ph / 2 + 10);
  }

  g.strokeStyle = 'rgba(126, 94, 58, 0.28)';
  g.lineWidth = 2.5;
  g.strokeRect(pad, pad, pw, ph);

  const label = (caption || `Kỷ niệm ${index + 1}`).trim();
  const short = label.length > 26 ? `${label.slice(0, 25)}…` : label;
  g.fillStyle = '#532420';
  g.font = 'italic 700 28px "Noto Serif", serif';
  g.textAlign = 'center';
  g.fillText(short, c.width / 2, pad + ph + 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  tex.generateMipmaps = true;
  return tex;
}

function buildWarmHearthEnvMap(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c191c);

  const addPanel = (color: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };

  addPanel(0xffb65c, 9, 6, 5.5, -3.2, 4.5);
  addPanel(0xfff1cc, 8, 5, 1.5, 6.5, 4.0);
  addPanel(0x8ec8f0, 8, 6, -6.2, 3.4, -2.5);
  addPanel(0x3bd49c, 9, 4, 0, 4.8, -6.5);

  const pinGeo = new THREE.SphereGeometry(0.28, 8, 8);
  const pinMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pins: [number, number, number][] = [
    [3.2, 1.8, 4.2], [-2.6, 2.4, 3.8], [1.2, -1.2, 4.6], [-3.5, -0.5, 3.2], [4.0, 0.4, -2.8],
  ];
  for (const [x, y, z] of pins) {
    const p = new THREE.Mesh(pinGeo, pinMat);
    p.position.set(x, y, z);
    envScene.add(p);
  }

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  envScene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    mesh.geometry?.dispose();
    (mesh.material as THREE.Material | undefined)?.dispose();
  });
  return rt;
}

interface SharedHost {
  renderer: THREE.WebGLRenderer;
  canvas: HTMLCanvasElement;
  envRT: THREE.WebGLRenderTarget;
}

let sharedHost: SharedHost | null = null;

function disposeSharedHost() {
  if (!sharedHost) return;
  sharedHost.envRT.dispose();
  sharedHost.renderer.dispose();
  sharedHost.canvas.remove();
  sharedHost = null;
}

function acquireRenderer(): SharedHost | null {
  if (sharedHost) {
    const gl = sharedHost.renderer.getContext();
    if (gl && !gl.isContextLost()) return sharedHost;
    disposeSharedHost();
  }
  const canvas = make('canvas', 'tree3d-canvas');
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    if (!gl || gl.isContextLost()) {
      renderer.dispose();
      return null;
    }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const envRT = buildWarmHearthEnvMap(renderer);
    sharedHost = { renderer, canvas, envRT };
    return sharedHost;
  } catch {
    if (renderer) {
      const gl = renderer.getContext();
      renderer.dispose();
      if (gl && !gl.isContextLost()) {
        try { renderer.forceContextLoss(); } catch { /* bỏ qua */ }
      }
    }
    canvas.remove();
    return null;
  }
}

// ============================================================================
// CUSTOM GLSL SHADERS (6 Shaders một lượt vẽ — 60fps mobile-safe)
// ============================================================================

const COMMON_UV_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Shader 1: Cực quang đêm đông uốn lượn & quầng ấm lò sưởi (highp + chuẩn GLSL ES smoothstep e0 < e1). */
const AURORA_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIgnite;

  float hash(vec2 p) {
    vec2 q = mod(p, 289.0);
    return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = vUv;
    vec2 c = uv - 0.5;
    float t = mod(uTime, 628.31853);
    float edgeFade = 1.0 - smoothstep(0.14, 0.54, length(c * vec2(0.88, 1.02)));

    float wave1 = sin(uv.x * 5.8 + t * 0.34 + noise(vec2(uv.x * 2.5, t * 0.16)) * 2.3);
    float wave2 = sin(uv.x * 9.4 - t * 0.25 + 1.7);
    float bandY = 0.64 + wave1 * 0.068 + wave2 * 0.032;
    float curtain = exp(-abs(uv.y - bandY) * 7.2);
    float rays = 0.52 + 0.48 * noise(vec2(uv.x * 17.0 + wave1 * 0.9, uv.y * 2.5 - t * 0.22));
    float auroraMask = curtain * rays * smoothstep(0.3, 0.56, uv.y) * (1.0 - smoothstep(0.74, 0.98, uv.y));

    vec3 emerald = vec3(0.16, 0.82, 0.6);
    vec3 tealIce = vec3(0.18, 0.54, 0.76);
    vec3 goldTint = vec3(0.98, 0.8, 0.42);
    vec3 auroraCol = mix(tealIce, emerald, smoothstep(0.44, 0.76, uv.y));
    auroraCol = mix(auroraCol, goldTint, 0.32 * smoothstep(0.5, 0.86, rays));

    float hearthDist = length((uv - vec2(0.5, 0.18)) * vec2(1.05, 1.65));
    float hearth = 1.0 - smoothstep(0.0, 0.54, hearthDist);
    vec3 hearthCol = vec3(1.0, 0.62, 0.24) * hearth * (0.18 + 0.28 * uIgnite);

    vec3 col = auroraCol * auroraMask * (0.36 + 0.56 * uIgnite) + hearthCol;
    float alpha = clamp((auroraMask * 0.76 + hearth * 0.44) * edgeFade, 0.0, 0.86);
    gl_FragColor = vec4(col * edgeFade, alpha);
  }
`;

/** Shader 2: Hào quang tia sáng quang học & God-Rays xoay quanh Ngôi sao Bethlehem 8 cánh. */
const STAR_FLARE_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIgnite;
  uniform float uPulse;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float t = mod(uTime, 628.31853);
    float ang = atan(p.y, p.x + 1e-6);
    float core = exp(-r * 6.0);
    float softHalo = exp(-r * 2.65) * 0.56;

    float spike4 = pow(max(0.0, cos(ang * 4.0)), 26.0) * exp(-r * 2.45);
    float spikeDiag = pow(max(0.0, cos((ang + 0.3927) * 4.0)), 32.0) * exp(-r * 3.35) * 0.58;
    float anamorphic = exp(-abs(p.y) * 25.0) * exp(-abs(p.x) * 2.0) * 0.68;

    float godRays = (0.5 + 0.5 * sin(ang * 12.0 - t * 0.75)) *
                    (0.5 + 0.5 * sin(ang * 7.0 + t * 0.48));
    float rayMask = godRays * exp(-r * 3.0) * smoothstep(0.04, 0.24, r) * 0.45;

    float starPower = smoothstep(0.35, 0.92, uIgnite) * (1.0 + uPulse * 0.85);
    float shimmer = 0.92 + 0.08 * sin(t * 3.8);
    float intensity = (core * 1.28 + softHalo + spike4 * 0.98 + spikeDiag + anamorphic + rayMask) * starPower * shimmer;
    intensity *= (1.0 - smoothstep(0.68, 1.0, r));

    vec3 col = mix(vec3(1.0, 0.72, 0.28), vec3(1.0, 0.99, 0.92), clamp(core + spike4 * 0.62, 0.0, 1.0));
    gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
  }
`;

/**
 * Shader 3: Hệ bóng đèn cổ tích xoay vòng (Sóng ánh sáng đuổi xoắn ốc + Sóng xung kích từ đỉnh sao +
 * Bokeh quang học 6 cánh tự xoay tròn quanh tâm từng bóng đèn + viền tán sắc ấm).
 */
const FAIRY_BULB_VERT = /* glsl */ `
  attribute float aProgress;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uSwirl;
  uniform float uIgnite;
  uniform float uShock;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vRot;
  varying float vSurge;

  void main() {
    float t = mod(uTime, 628.31853);
    float sw = mod(uSwirl, 628.31853);
    float lit = smoothstep(aProgress - 0.08, aProgress + 0.03, uIgnite);
    float openFlash = exp(-pow((uIgnite - aProgress) * 14.0, 2.0)) * step(0.01, uIgnite) * step(uIgnite, 0.99);

    float chase1 = pow(0.5 + 0.5 * sin(aProgress * 38.0 - sw * 4.6), 2.2);
    float chase2 = 0.5 + 0.5 * sin(aProgress * 19.0 + t * 2.5 + aPhase * 6.2831);
    float shockFlash = exp(-pow((uShock - aProgress) * 11.0, 2.0)) * step(-0.05, uShock) * step(uShock, 1.05);

    float surge = chase1 * 0.65 + shockFlash * 0.58 + openFlash * 0.72;
    float twinkle = 0.68 + 0.32 * chase2;

    vColor = mix(aColor, vec3(1.0, 0.92, 0.68), clamp(surge * 0.45, 0.0, 0.72));
    vAlpha = lit * clamp(0.58 + twinkle * 0.38 + surge * 0.46, 0.0, 1.18);
    vSurge = clamp(surge, 0.0, 1.3);
    float dir = mod(floor(aPhase * 13.0), 2.0) == 0.0 ? 1.0 : -1.0;
    vRot = mod((sw * 1.35 + t * (0.75 + fract(aPhase) * 0.85)) * dir + aPhase * 6.2831, 6.2831853);

    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float size = (44.0 + 18.0 * twinkle + surge * 22.0) * uSizeScale * (0.6 + 0.4 * lit);
    gl_PointSize = clamp(size * uPixelRatio * (4.8 / max(1.1, -mvPos.z)), 3.0, 132.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FAIRY_BULB_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vRot;
  varying float vSurge;

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float d = length(p);
    if (d > 1.0 || vAlpha < 0.005) discard;

    float ang = atan(p.y, p.x + 1e-6) + vRot;
    float filament = exp(-d * d * 15.0) * 1.18;
    float bokeh = pow(1.0 - d, 1.85) * 0.72;
    float starBlades = pow(max(0.0, cos(ang * 3.0)), 10.0) * exp(-d * 2.4) * (0.42 + 0.38 * vSurge);
    float rimRing = smoothstep(0.56, 0.8, d) * (1.0 - smoothstep(0.82, 1.0, d)) * (0.24 + 0.16 * sin(ang * 4.0));

    float lum = (filament + bokeh + starBlades + rimRing) * vAlpha;
    vec3 warmRim = vec3(1.0, 0.58, 0.24) * rimRing * 0.9;
    vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), clamp(filament * 0.92 + starBlades * 0.45, 0.0, 1.0)) + warmRim;
    gl_FragColor = vec4(col * clamp(lum, 0.0, 1.25), clamp(lum, 0.0, 1.0));
  }
`;

/** Shader 4: Dải lụa ánh sáng Volumetric 3D (Flowing Aurora & Gold Silk Ribbon) chảy xoắn ốc quanh tán cây. */
const SILK_RIBBON_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uFlow;
  uniform float uIgnite;
  uniform float uShock;
  uniform float uBoost;

  void main() {
    float u = vUv.x;
    float v = vUv.y;

    float reveal = smoothstep(u - 0.12, u + 0.04, uIgnite);
    if (reveal < 0.004) discard;

    float fl = mod(uFlow, 628.31853);
    float tipFade = smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.86, 1.0, u));
    float across = sin(v * 3.14159);
    float silkProfile = pow(max(0.0, across), 1.35);
    float coreThread = pow(max(0.0, across), 5.5);

    float stream1 = 0.5 + 0.5 * sin(u * 22.0 - fl * 4.2 + sin(v * 6.2831) * 0.8);
    float stream2 = 0.5 + 0.5 * sin(u * 37.0 - fl * 6.4 + 1.9);
    float pulseWave = pow(stream1, 2.4) * 0.75 + pow(stream2, 3.0) * 0.45;
    float shock = exp(-pow((uShock - u) * 9.0, 2.0)) * step(-0.05, uShock) * step(uShock, 1.05);

    vec3 champagne = vec3(1.0, 0.86, 0.48);
    vec3 emerald = vec3(0.24, 0.9, 0.68);
    vec3 ivory = vec3(1.0, 0.98, 0.92);

    vec3 baseCol = mix(champagne, emerald, 0.34 * (0.5 + 0.5 * sin(u * 8.0 - fl * 1.4)));
    vec3 col = mix(baseCol, ivory, clamp(coreThread * 0.65 + shock * 0.7, 0.0, 1.0));

    float energy = (0.22 + pulseWave * 0.46 + coreThread * 0.28 + shock * 0.45) * (1.0 + uBoost * 0.35);
    float alpha = clamp(silkProfile * tipFade * reveal * energy * 0.48, 0.0, 0.68);
    gl_FragColor = vec4(col * alpha * 1.08, alpha);
  }
`;

/** Shader 5: Bụi sao xoắn ốc, đom đóm đèn xoay quỹ đạo, vệt đuôi sao băng theo tay vuốt & pháo phép thuật. */
const PARTICLE_SPARK_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aSpin;
  attribute vec3 aColor;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSpin;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vSpin = mod(aSpin, 6.2831853);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uSizeScale * uPixelRatio * (5.0 / max(0.9, -mvPos.z)), 1.5, 128.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_SPARK_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSpin;

  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0 || vAlpha < 0.004) discard;

    float c = cos(vSpin);
    float s = sin(vSpin);
    vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);

    float softDisc = 1.0 - smoothstep(0.16, 1.0, r);
    float cross = exp(-abs(rp.x) * 8.5) * exp(-abs(rp.y) * 2.2) + exp(-abs(rp.y) * 8.5) * exp(-abs(rp.x) * 2.2);
    float core = exp(-r * r * 10.5);
    float lum = softDisc * 0.46 + core * 0.76 + cross * 0.3 * softDisc;
    float a = lum * vAlpha;
    vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), clamp(core * 0.88, 0.0, 1.0));
    gl_FragColor = vec4(col * clamp(a, 0.0, 1.2), clamp(a, 0.0, 1.0));
  }
`;

/** Shader 6: Mặt trước khung Polaroid có chiều sâu khí quyển (uDepth) & vệt ánh kim lướt qua viền giấy (uSheen). */
const POLAROID_FRONT_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uDepth;
  uniform float uSheen;
  uniform float uTime;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float borderMask = 1.0 - (step(0.06, vUv.x) * step(vUv.x, 0.94) * step(0.2, vUv.y) * step(vUv.y, 0.94));
    float sweepPos = fract(uTime * 0.24) * 2.4 - 0.7;
    float diag = (vUv.x * 0.75 + vUv.y * 0.55) - sweepPos;
    float sheenBand = exp(-diag * diag * 28.0) * uSheen * (0.22 + 0.78 * borderMask);

    vec3 col = tex.rgb * uDepth + vec3(1.0, 0.9, 0.65) * sheenBand * 0.34;
    gl_FragColor = vec4(col, tex.a);
  }
`;

export function mountTree3D(opts: Tree3DOptions): (() => void) | null {
  if (!opts.pictures.length) return null;

  const host = acquireRenderer();
  if (!host) return null;
  const { renderer, canvas: testCanvas, envRT } = host;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  try {
    return buildTree3D(opts, renderer, testCanvas, envRT.texture);
  } catch (err) {
    const gl = renderer.getContext();
    disposeSharedHost();
    if (gl && !gl.isContextLost()) {
      try { renderer.forceContextLoss(); } catch { /* bỏ qua */ }
    }
    throw err;
  }
}

function buildTree3D(
  opts: Tree3DOptions,
  renderer: THREE.WebGLRenderer,
  testCanvas: HTMLCanvasElement,
  envTexture: THREE.Texture,
): () => void {
  const { container, dialog, titleEl, keepsakes, seenKeepsakes, calm, onVisitKeepsake } = opts;
  const pictures = opts.pictures;

  let disposed = false;
  const trackedGeos = new Set<THREE.BufferGeometry>();
  const trackedMats = new Set<THREE.Material>();
  const trackedTexs = new Set<THREE.Texture>();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => { trackedGeos.add(g); return g; };
  const trackMat = <T extends THREE.Material>(m: T) => { trackedMats.add(m); return m; };
  const trackTex = <T extends THREE.Texture>(t: T) => { trackedTexs.add(t); return t; };

  // --- Giao diện DOM bên trong hộp thoại ---
  titleEl.textContent = 'Cây thông kỷ niệm';

  const root = make('div', 'tree3d-root');
  if (calm) root.dataset.calm = '1';
  const topBar = make('div', 'tree3d-tabs');
  topBar.setAttribute('role', 'tablist');
  topBar.setAttribute('aria-label', 'Chế độ xem trên cây thông');

  const tabPhotos = make('button', 'tree3d-tab on', `Vòng ảnh (${pictures.length})`);
  tabPhotos.type = 'button';
  tabPhotos.setAttribute('role', 'tab');
  tabPhotos.setAttribute('aria-selected', 'true');

  const localSeen = new Set<string>(seenKeepsakes);
  const countSeenKeepsakes = () => keepsakes.filter((k) => localSeen.has(k.id)).length;

  const tabKeepsakes = make('button', 'tree3d-tab');
  tabKeepsakes.type = 'button';
  tabKeepsakes.setAttribute('role', 'tab');
  tabKeepsakes.setAttribute('aria-selected', 'false');
  const syncKeepsakeTabLabel = () => {
    const done = countSeenKeepsakes();
    tabKeepsakes.textContent = `5 kỷ vật (${done}/5)`;
    tabKeepsakes.classList.toggle('pending', done < keepsakes.length);
  };
  syncKeepsakeTabLabel();
  topBar.append(tabPhotos, tabKeepsakes);

  const stageWrap = make('div', 'tree3d-stage');
  stageWrap.append(testCanvas);

  const keepsakeSpots: [number, number, number][] = [
    [-0.56, 0.72, 0.58],
    [0.64, 0.42, 0.62],
    [-0.78, -0.05, 0.74],
    [0.0, 1.48, 0.25],
    [0.72, -0.58, 0.82],
  ];

  let triggerMagicBurst: (ox: number, oy: number, oz: number, power?: number) => void = () => {};
  let pulseStar: (amount?: number, withShockwave?: boolean) => void = () => {};

  const keepsakePane = make('div', 'tree3d-keepsakes');
  keepsakePane.hidden = true;
  const keepsakeGrid = make('div', 'tree3d-keepsake-grid');
  const keepsakeNote = make('p', 'tree-note tree3d-note', 'Chạm từng món để nhớ lại đoạn đường Bông đã đi.');
  keepsakeNote.setAttribute('aria-live', 'polite');

  const hookButtons = keepsakes.map((k: Keepsake, i: number) => {
    const btn = make('button', 'tree3d-keep');
    btn.type = 'button';
    btn.setAttribute('aria-label', k.name);
    btn.classList.toggle('seen', localSeen.has(k.id));
    const img = make('img');
    img.alt = '';
    img.src = `assets/keepsakes/${k.id}.webp`;
    const nameSpan = make('span', 'tree3d-keep-label', k.name);
    btn.append(img, nameSpan);
    btn.addEventListener('click', () => {
      localSeen.add(k.id as KeepsakeId);
      btn.classList.add('seen');
      keepsakeGrid.querySelector('.tree3d-keep.on')?.classList.remove('on');
      btn.classList.add('on');
      onVisitKeepsake(k, i);
      syncKeepsakeTabLabel();
      keepsakeNote.replaceChildren(make('strong', '', k.name), make('span', '', keepTogether(k.wish)));
      const spot = keepsakeSpots[i % keepsakeSpots.length];
      triggerMagicBurst(spot[0], spot[1], spot[2], 1.2);
      pulseStar(0.75, i === 3);
    });
    keepsakeGrid.append(btn);
    return btn;
  });
  keepsakePane.append(keepsakeGrid, keepsakeNote);
  stageWrap.append(keepsakePane);

  const viewer = make('div', 'tree3d-viewer');
  viewer.hidden = true;
  viewer.setAttribute('role', 'region');
  viewer.setAttribute('aria-label', 'Ảnh kỷ niệm phóng lớn');
  const viewerCard = make('figure', 'tree3d-viewer-card');
  const viewerImg = make('img', 'tree3d-viewer-img');
  const viewerCap = make('figcaption', 'tree3d-viewer-cap');
  const viewerNav = make('div', 'tree3d-viewer-nav');
  const vPrev = make('button', 'ghost', '‹');
  const vWhere = make('span', 'tree3d-where');
  const vNext = make('button', 'ghost', '›');
  const vBack = make('button', 'photo-primary tree3d-back', 'Quay lại cây');
  vPrev.type = vNext.type = vBack.type = 'button';
  vPrev.setAttribute('aria-label', 'Ảnh trước');
  vNext.setAttribute('aria-label', 'Ảnh sau');
  viewerNav.append(vPrev, vWhere, vNext, vBack);
  viewerCard.append(viewerImg, viewerCap, viewerNav);
  viewer.append(viewerCard);

  const bottomBar = make('div', 'tree3d-bar');
  const bPrev = make('button', 'ghost tree3d-step', '‹');
  const bNext = make('button', 'ghost tree3d-step', '›');
  bPrev.type = bNext.type = 'button';
  bPrev.setAttribute('aria-label', 'Xoay tới ảnh trước');
  bNext.setAttribute('aria-label', 'Xoay tới ảnh sau');

  const bCenter = make('div', 'tree3d-center');
  const bInfo = make('p', 'tree3d-caption');
  const bOpen = make('button', 'ghost tree3d-zoom-btn', 'Phóng xem');
  bOpen.type = 'button';
  bCenter.append(bInfo, bOpen);

  if (pictures.length > 1) bottomBar.append(bPrev, bCenter, bNext);
  else bottomBar.append(bCenter);

  root.append(topBar, stageWrap, bottomBar, viewer);
  container.replaceChildren(root);

  // ============================================================================
  // DỰNG CẢNH 3D PBR + HỆ SHADER XOAY VÒNG VIP PRO
  // ============================================================================
  const scene = new THREE.Scene();
  scene.environment = envTexture;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 45);
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);

  scene.add(new THREE.AmbientLight(0x9fc2dc, 0.36));
  const hemiLight = new THREE.HemisphereLight(0xb5d8ff, 0x3b1f0e, 0.52);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe6b8, 1.3);
  keyLight.position.set(2.8, 4.1, 4.5);
  scene.add(keyLight);

  const moonRimLight = new THREE.DirectionalLight(0x88ccff, 1.25);
  moonRimLight.position.set(-3.6, 3.4, -3.1);
  scene.add(moonRimLight);

  const hearthLight = new THREE.PointLight(0xff9636, 2.4, 10.5, 0.95);
  hearthLight.position.set(0.4, -1.38, 2.45);
  scene.add(hearthLight);

  const coreGlowLight = new THREE.PointLight(0xffb444, calm ? 1.85 : 0, 5.0, 1.15);
  coreGlowLight.position.set(0, -0.02, 0.25);
  scene.add(coreGlowLight);

  const starPointLight = new THREE.PointLight(0xffe494, calm ? 2.1 : 0, 5.8, 1.1);
  starPointLight.position.set(0, 1.58, 0.35);
  scene.add(starPointLight);

  // Nguồn sáng đom đóm xoay vòng thật quanh tán thông để ánh kim lướt sống động trên mặt quả châu PBR
  const orbitingBulbLight = new THREE.PointLight(0xffcb6b, calm ? 0 : 1.95, 4.8, 1.05);
  orbitingBulbLight.position.set(1.8, 0.1, 0.5);
  scene.add(orbitingBulbLight);

  const cometLight = new THREE.PointLight(0xffe89e, 0, 3.4, 1.2);
  scene.add(cometLight);

  const glowTex = trackTex(createGlowTexture());
  const pineTex = trackTex(createPineBranchTexture());
  pineTex.anisotropy = maxAniso;
  const rugTex = trackTex(createNordicRugTexture());
  rugTex.anisotropy = maxAniso;
  const orangeTex = trackTex(createOrangeTexture());
  const backTex = trackTex(createPolaroidBackTexture());
  backTex.anisotropy = maxAniso;

  // --- 1. Phông cực quang đêm đông ---
  const auroraUniforms = {
    uTime: { value: 0 },
    uIgnite: { value: calm ? 1 : 0 },
  };
  const auroraBackdrop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(13.5, 9.2)),
    trackMat(new THREE.ShaderMaterial({
      uniforms: auroraUniforms,
      vertexShader: COMMON_UV_VERT,
      fragmentShader: AURORA_FRAG,
      transparent: true,
      depthWrite: false,
    })),
  );
  auroraBackdrop.position.set(0, 0.2, -4.1);
  scene.add(auroraBackdrop);

  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  const treeHitProxy = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.36, 2.85, 12)),
    trackMat(new THREE.MeshBasicMaterial({ visible: false })),
  );
  treeHitProxy.position.y = 0.06;
  treeGroup.add(treeHitProxy);

  // --- 2. Thảm dệt Bắc Âu, hào quang sàn ấm, đệm tuyết gốc cây & thân gỗ ---
  const floorGlow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.5, 4.5)),
    trackMat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffa648,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = -1.735;
  treeGroup.add(floorGlow);

  const rugMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.74, 1.78, 0.03, 52)),
    trackMat(new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.88,
      metalness: 0.04,
      envMapIntensity: 0.25,
    })),
  );
  rugMesh.position.y = -1.725;
  treeGroup.add(rugMesh);

  const snowSkirtGeo = trackGeo(new THREE.SphereGeometry(0.86, 32, 16, 0, TAU, 0, Math.PI * 0.46));
  snowSkirtGeo.scale(1, 0.23, 1);
  const snowSkirt = new THREE.Mesh(
    snowSkirtGeo,
    trackMat(new THREE.MeshStandardMaterial({
      color: 0xdce8f2,
      roughness: 0.68,
      metalness: 0.04,
      envMapIntensity: 0.25,
    })),
  );
  snowSkirt.position.y = -1.72;
  treeGroup.add(snowSkirt);

  const trunkMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.04, 0.2, 3.05, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4b2e1a, roughness: 0.9, metalness: 0.04 })),
  );
  trunkMesh.position.y = -0.18;
  treeGroup.add(trunkMesh);

  const coreMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0a2114, roughness: 0.95, metalness: 0.02 }));
  const coreTiers: [number, number, number][] = [
    [0.84, 1.0, -0.78],
    [0.65, 0.96, -0.18],
    [0.45, 0.88, 0.42],
    [0.24, 0.7, 0.98],
  ];
  for (const [r, h, y] of coreTiers) {
    const m = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, 18)), coreMat);
    m.position.y = y;
    treeGroup.add(m);
  }

  // --- 3. Tán lá kim thông 3D (~1.080 cụm nhánh trong 1 InstancedMesh) ---
  const rnd = seeded(20261225);
  const boughGeo = trackGeo(createBoughGeometry());
  const boughMat = trackMat(new THREE.MeshStandardMaterial({
    map: pineTex,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.03,
    envMapIntensity: 0.2,
  }));

  const fillerCount = 360;
  const mainBoughCount = 540;
  const snowTipCount = 180;
  const totalBoughs = fillerCount + mainBoughCount + snowTipCount;
  const boughInst = new THREE.InstancedMesh(boughGeo, boughMat, totalBoughs);
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const tint = new THREE.Color();
  let bIdx = 0;

  for (let i = 0; i < fillerCount; i++) {
    const u = Math.pow(i / fillerCount, 0.92) * 0.96;
    const y = -1.22 + u * 2.58;
    const profR = canopyProfileRadius(u);
    const theta = i * GOLDEN_ANGLE + (rnd() - 0.5) * 0.16;
    const rStart = profR * 0.12;
    const len = profR * (0.7 + rnd() * 0.14);

    dummy.position.set(Math.sin(theta) * rStart, y, Math.cos(theta) * rStart);
    dummy.rotation.set(0.2 * (1 - u * 0.85) + (rnd() - 0.5) * 0.08, theta, (rnd() - 0.5) * 0.2);
    dummy.scale.set(len * 0.8, len * 0.76, len);
    dummy.updateMatrix();
    boughInst.setMatrixAt(bIdx, dummy.matrix);

    const shade = 0.36 + 0.16 * rnd();
    tint.setRGB(shade * 0.78, shade * 0.96, shade * 0.84);
    boughInst.setColorAt(bIdx++, tint);
  }

  for (let i = 0; i < mainBoughCount; i++) {
    const u = Math.pow(i / mainBoughCount, 0.95) * 0.985;
    const y = -1.24 + u * 2.64;
    const profR = canopyProfileRadius(u);
    const theta = (i + 19) * GOLDEN_ANGLE + (rnd() - 0.5) * 0.14;
    const rStart = profR * (0.18 + 0.08 * rnd());
    const reach = profR - rStart;
    const len = Math.max(0.15, reach * (0.95 + rnd() * 0.13));
    const pitch = 0.22 * (1 - u * 1.15) + (rnd() - 0.5) * 0.07;

    dummy.position.set(Math.sin(theta) * rStart, y, Math.cos(theta) * rStart);
    dummy.rotation.set(pitch, theta, (rnd() - 0.5) * 0.18);
    dummy.scale.set(len * (0.76 + 0.12 * (1 - u)), len * 0.74, len);
    dummy.updateMatrix();
    boughInst.setMatrixAt(bIdx, dummy.matrix);

    const bright = 0.58 + 0.22 * rnd();
    tint.setRGB(bright * 0.88, bright, bright * 0.91);
    boughInst.setColorAt(bIdx++, tint);
  }

  for (let i = 0; i < snowTipCount; i++) {
    const tier = i % 8;
    const inTier = (i / 8) / (snowTipCount / 8);
    const u = clamp((tier + 0.14 + rnd() * 0.22) / 8.0, 0.03, 0.94);
    const y = -1.22 + u * 2.6 + 0.03;
    const profR = canopyProfileRadius(u);
    const theta = inTier * TAU + tier * 0.85 + (rnd() - 0.5) * 0.22;
    const rStart = profR * 0.34;
    const len = Math.max(0.16, (profR - rStart) * (0.94 + rnd() * 0.1));

    dummy.position.set(Math.sin(theta) * rStart, y, Math.cos(theta) * rStart);
    dummy.rotation.set(0.16 * (1 - u) - 0.03, theta, (rnd() - 0.5) * 0.12);
    dummy.scale.set(len * 0.72, len * 0.72, len);
    dummy.updateMatrix();
    boughInst.setMatrixAt(bIdx, dummy.matrix);

    tint.setRGB(0.82, 0.9, 0.94);
    boughInst.setColorAt(bIdx++, tint);
  }

  boughInst.instanceMatrix.needsUpdate = true;
  if (boughInst.instanceColor) boughInst.instanceColor.needsUpdate = true;
  treeGroup.add(boughInst);

  // --- 4. Năm hộp quà thắt nơ 3D có vật lý nảy vui mắt khi chạm ---
  const wrapTartan = trackTex(createGiftWrapTexture('#a62626', '#f2cb76', 'tartan'));
  const wrapStars = trackTex(createGiftWrapTexture('#f4e6c8', '#d49a3a', 'stars'));
  const wrapEmerald = trackTex(createGiftWrapTexture('#194d34', '#eab95c', 'stripes'));

  const ribbonGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf3c668, metalness: 0.75, roughness: 0.24 }));
  const ribbonRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb81f28, metalness: 0.32, roughness: 0.28 }));
  const ribbonCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfaf0d8, metalness: 0.22, roughness: 0.3 }));
  const bowLoopGeo = trackGeo(new THREE.TorusGeometry(0.052, 0.018, 10, 20));
  const bowKnotGeo = trackGeo(new THREE.SphereGeometry(0.026, 10, 10));

  interface GiftEntry {
    group: THREE.Group;
    baseY: number;
    topY: number;
    x: number;
    z: number;
    jumpY: number;
    velY: number;
  }
  const giftEntries: GiftEntry[] = [];
  const giftHitTargets: THREE.Object3D[] = [];

  const addGiftParcel = (
    w: number, h: number, d: number,
    x: number, z: number, rotY: number,
    wrapTex: THREE.Texture, ribMat: THREE.Material,
  ) => {
    const idx = giftEntries.length;
    const parcel = new THREE.Group();
    const boxMat = trackMat(new THREE.MeshStandardMaterial({ map: wrapTex, roughness: 0.58, metalness: 0.08 }));
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), boxMat);
    body.userData.giftIndex = idx;
    giftHitTargets.push(body);

    const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.024, 0.048, d + 0.024)), boxMat);
    lid.position.y = h / 2 - 0.018;
    lid.userData.giftIndex = idx;
    giftHitTargets.push(lid);

    const rib1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.032, h + 0.016, 0.048)), ribMat);
    const rib2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, h + 0.016, d + 0.032)), ribMat);
    parcel.add(body, lid, rib1, rib2);

    const bow = new THREE.Group();
    bow.position.y = h / 2 + 0.026;
    for (let k = 0; k < 4; k++) {
      const loop = new THREE.Mesh(bowLoopGeo, ribMat);
      const a = (k * Math.PI) / 2 + 0.35;
      loop.position.set(Math.cos(a) * 0.044, 0.02, Math.sin(a) * 0.044);
      loop.rotation.y = -a;
      loop.rotation.z = 0.45;
      loop.scale.set(1, 0.68, 0.85);
      bow.add(loop);
    }
    const knot = new THREE.Mesh(bowKnotGeo, ribMat);
    knot.position.y = 0.018;
    bow.add(knot);
    parcel.add(bow);

    const baseY = -1.71 + h / 2;
    parcel.position.set(x, baseY, z);
    parcel.rotation.y = rotY;
    treeGroup.add(parcel);
    giftEntries.push({ group: parcel, baseY, topY: baseY + h / 2 + 0.08, x, z, jumpY: 0, velY: 0 });
  };

  addGiftParcel(0.42, 0.32, 0.38, -0.88, 0.88, 0.34, wrapStars, ribbonRedMat);
  addGiftParcel(0.48, 0.26, 0.38, 0.86, 0.92, -0.42, wrapTartan, ribbonGoldMat);
  addGiftParcel(0.33, 0.36, 0.33, 0.06, 1.18, 0.18, wrapEmerald, ribbonGoldMat);
  addGiftParcel(0.38, 0.25, 0.34, -1.24, 0.04, 0.86, wrapTartan, ribbonCreamMat);
  addGiftParcel(0.36, 0.28, 0.34, 1.22, 0.08, -0.74, wrapStars, ribbonGoldMat);

  // --- 5. Châu thủy tinh / vàng đồng PBR, lát cam sấy phát sáng & nơ nhung đỏ ---
  const baubleSphereGeo = trackGeo(new THREE.SphereGeometry(0.074, 24, 18));
  const baubleCapGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.026, 12));
  const brassCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xefc468, metalness: 0.92, roughness: 0.18 }));

  const baubleSpecs: { mat: THREE.MeshStandardMaterial; count: number }[] = [
    { mat: trackMat(new THREE.MeshStandardMaterial({ color: 0xc91c24, metalness: 0.42, roughness: 0.07, emissive: 0x260305, envMapIntensity: 1.35 })), count: 14 },
    { mat: trackMat(new THREE.MeshStandardMaterial({ color: 0xf7cb72, metalness: 0.92, roughness: 0.13, emissive: 0x2a1a04, envMapIntensity: 1.35 })), count: 14 },
    { mat: trackMat(new THREE.MeshStandardMaterial({ color: 0xfff3df, metalness: 0.25, roughness: 0.12, emissive: 0x1c1408, envMapIntensity: 1.2 })), count: 10 },
    { mat: trackMat(new THREE.MeshStandardMaterial({ color: 0x166e46, metalness: 0.55, roughness: 0.09, emissive: 0x031a0f, envMapIntensity: 1.3 })), count: 8 },
  ];

  const totalBaubles = baubleSpecs.reduce((s, b) => s + b.count, 0);
  const capInst = new THREE.InstancedMesh(baubleCapGeo, brassCapMat, totalBaubles);
  const baubleMeshes = baubleSpecs.map((spec) => new THREE.InstancedMesh(baubleSphereGeo, spec.mat, spec.count));
  const baubleCounters = baubleSpecs.map(() => 0);

  for (let i = 0; i < totalBaubles; i++) {
    const u = 0.04 + (i / totalBaubles) * 0.86;
    const y = -1.16 + u * 2.42;
    const r = canopyProfileRadius(u) * (0.91 + (i % 3) * 0.04);
    const a = i * GOLDEN_ANGLE * 1.7 + 0.45;
    const scale = 0.86 + (1 - u * 0.45) * 0.28;
    const bx = Math.sin(a) * r;
    const bz = Math.cos(a) * r;

    let bucket = i % baubleSpecs.length;
    while (baubleCounters[bucket] >= baubleSpecs[bucket].count) {
      bucket = (bucket + 1) % baubleSpecs.length;
    }
    const localIdx = baubleCounters[bucket]++;

    dummy.position.set(bx, y - 0.04 * scale, bz);
    dummy.rotation.set(0, a, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    baubleMeshes[bucket].setMatrixAt(localIdx, dummy.matrix);

    dummy.position.set(bx, y + 0.032 * scale, bz);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);
  }
  capInst.instanceMatrix.needsUpdate = true;
  treeGroup.add(capInst, ...baubleMeshes);
  for (const m of baubleMeshes) m.instanceMatrix.needsUpdate = true;

  const orangeGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.016, 20));
  const orangeMat = trackMat(new THREE.MeshStandardMaterial({
    map: orangeTex,
    emissiveMap: orangeTex,
    emissive: 0xd96b18,
    emissiveIntensity: 0.46,
    roughness: 0.42,
    metalness: 0.05,
  }));
  for (let i = 0; i < 11; i++) {
    const u = 0.08 + (i / 11) * 0.76;
    const y = -1.12 + u * 2.3;
    const r = canopyProfileRadius(u) * 0.96;
    const a = i * 2.15 + 1.1;
    const slice = new THREE.Mesh(orangeGeo, orangeMat);
    slice.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    slice.lookAt(Math.sin(a) * 4, y + 0.3, Math.cos(a) * 4);
    slice.rotateX(Math.PI / 2);
    treeGroup.add(slice);
  }

  const tailGeo = trackGeo(new THREE.BoxGeometry(0.034, 0.13, 0.012));
  for (let i = 0; i < 9; i++) {
    const u = 0.12 + (i / 9) * 0.74;
    const y = -1.08 + u * 2.24;
    const r = canopyProfileRadius(u) * 0.97;
    const a = i * 2.62 + 0.2;
    const bowGrp = new THREE.Group();
    const lLoop = new THREE.Mesh(bowLoopGeo, ribbonRedMat);
    lLoop.position.set(-0.042, 0.01, 0);
    lLoop.rotation.z = 0.3;
    const rLoop = new THREE.Mesh(bowLoopGeo, ribbonRedMat);
    rLoop.position.set(0.042, 0.01, 0);
    rLoop.rotation.z = -0.3;
    const lTail = new THREE.Mesh(tailGeo, ribbonRedMat);
    lTail.position.set(-0.028, -0.058, -0.005);
    lTail.rotation.z = 0.26;
    const rTail = new THREE.Mesh(tailGeo, ribbonRedMat);
    rTail.position.set(0.028, -0.058, -0.005);
    rTail.rotation.z = -0.26;
    const knot = new THREE.Mesh(bowKnotGeo, ribbonGoldMat);
    bowGrp.add(lLoop, rLoop, lTail, rTail, knot);
    bowGrp.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    bowGrp.lookAt(Math.sin(a) * 5, y + 0.2, Math.cos(a) * 5);
    bowGrp.scale.setScalar(0.94);
    treeGroup.add(bowGrp);
  }

  // --- 6. Dây đèn đồng xoắn ốc + 104 bóng thủy tinh + Bokeh Tia Sao 6 cánh xoay tròn ---
  const spiralPts: THREE.Vector3[] = [];
  const spiralTurns = 6.6;
  const spiralSteps = 168;
  for (let i = 0; i <= spiralSteps; i++) {
    const u = i / spiralSteps;
    const y = -1.18 + u * 2.58;
    const r = canopyProfileRadius(u) * 0.97 + 0.02 * Math.sin(u * 38);
    const a = u * spiralTurns * TAU;
    spiralPts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  const cordCurve = new THREE.CatmullRomCurve3(spiralPts);
  const cordMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(cordCurve, 136, 0.009, 6, false)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd9ab57, metalness: 0.85, roughness: 0.25 })),
  );
  treeGroup.add(cordMesh);

  const bulbCount = 104;
  const bulbGlassGeo = trackGeo(new THREE.SphereGeometry(0.026, 10, 8));
  bulbGlassGeo.scale(0.85, 1.25, 0.85);
  const bulbGlassMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff6d8 }));
  const bulbGlassInst = new THREE.InstancedMesh(bulbGlassGeo, bulbGlassMat, bulbCount);

  const bulbPositions = new Float32Array(bulbCount * 3);
  const bulbProgress = new Float32Array(bulbCount);
  const bulbPhase = new Float32Array(bulbCount);
  const bulbColors = new Float32Array(bulbCount * 3);
  const warmPalette = [
    new THREE.Color(0xffe89e),
    new THREE.Color(0xffc966),
    new THREE.Color(0xfff3c8),
    new THREE.Color(0xff9f4e),
  ];

  for (let i = 0; i < bulbCount; i++) {
    const u = (i + 0.35) / bulbCount;
    const pt = cordCurve.getPointAt(u);
    bulbPositions[i * 3] = pt.x * 1.015;
    bulbPositions[i * 3 + 1] = pt.y;
    bulbPositions[i * 3 + 2] = pt.z * 1.015;
    bulbProgress[i] = u;
    bulbPhase[i] = rnd() * 10;

    const col = warmPalette[i % warmPalette.length];
    bulbColors[i * 3] = col.r;
    bulbColors[i * 3 + 1] = col.g;
    bulbColors[i * 3 + 2] = col.b;

    dummy.position.set(bulbPositions[i * 3], bulbPositions[i * 3 + 1], bulbPositions[i * 3 + 2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bulbGlassInst.setMatrixAt(i, dummy.matrix);
  }
  bulbGlassInst.instanceMatrix.needsUpdate = true;
  treeGroup.add(bulbGlassInst);

  const bulbBokehGeo = trackGeo(new THREE.BufferGeometry());
  bulbBokehGeo.setAttribute('position', new THREE.BufferAttribute(bulbPositions, 3));
  bulbBokehGeo.setAttribute('aProgress', new THREE.BufferAttribute(bulbProgress, 1));
  bulbBokehGeo.setAttribute('aPhase', new THREE.BufferAttribute(bulbPhase, 1));
  bulbBokehGeo.setAttribute('aColor', new THREE.BufferAttribute(bulbColors, 3));

  const bulbUniforms = {
    uTime: { value: 0 },
    uSwirl: { value: 0 },
    uIgnite: { value: calm ? 1 : 0 },
    uShock: { value: -1 },
    uPixelRatio: { value: Math.min(devicePixelRatio, 2) },
    uSizeScale: { value: 1 },
  };
  const bulbBokehPoints = new THREE.Points(
    bulbBokehGeo,
    trackMat(new THREE.ShaderMaterial({
      uniforms: bulbUniforms,
      vertexShader: FAIRY_BULB_VERT,
      fragmentShader: FAIRY_BULB_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  treeGroup.add(bulbBokehPoints);

  // --- 7. Hai Dải Lụa Ánh Sáng Volumetric 3D (Flowing Silk Ribbons) xoay quanh tán cây ---
  const ribbonGroup = new THREE.Group();
  const silkUniforms = {
    uFlow: { value: 0 },
    uIgnite: { value: calm ? 1 : 0 },
    uShock: { value: -1 },
    uBoost: { value: 0 },
  };
  const silkMat = trackMat(new THREE.ShaderMaterial({
    uniforms: silkUniforms,
    vertexShader: COMMON_UV_VERT,
    fragmentShader: SILK_RIBBON_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  }));
  const silkRibbonA = new THREE.Mesh(trackGeo(createHelixRibbonGeometry(0)), silkMat);
  const silkRibbonB = new THREE.Mesh(trackGeo(createHelixRibbonGeometry(Math.PI)), silkMat);
  ribbonGroup.add(silkRibbonA, silkRibbonB);
  treeGroup.add(ribbonGroup);

  // --- 8. Ngôi sao Bethlehem 8 cánh pha lê vàng + Hào quang God-Rays Shader ---
  const starMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffe896,
    metalness: 0.92,
    roughness: 0.12,
    emissive: 0xffad2b,
    emissiveIntensity: calm ? 0.8 : 0.15,
    envMapIntensity: 1.4,
    flatShading: true,
  }));
  const starTopper = new THREE.Mesh(trackGeo(createBethlehemStarGeometry()), starMat);
  starTopper.position.y = 1.56;
  treeGroup.add(starTopper);

  const starFlareUniforms = {
    uTime: { value: 0 },
    uIgnite: { value: calm ? 1 : 0 },
    uPulse: { value: 0 },
  };
  const starFlareMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.05, 2.05)),
    trackMat(new THREE.ShaderMaterial({
      uniforms: starFlareUniforms,
      vertexShader: COMMON_UV_VERT,
      fragmentShader: STAR_FLARE_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  starFlareMesh.position.set(0, 1.56, -0.02);
  treeGroup.add(starFlareMesh);

  const cometSprite = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff3c4,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })),
  );
  cometSprite.scale.set(0.6, 0.6, 1);
  cometSprite.visible = !calm;
  treeGroup.add(cometSprite);

  // --- 9. Bụi sao xoắn ốc + 22 Đom đóm đèn thủy tinh xoay quỹ đạo + Tuyết Bokeh + Vệt tay vuốt + Pháo sao ---
  const ribbonSparkCount = 240;
  const orbitingOrbCount = 22;
  const snowBokehCount = 120;
  const wakeCount = 64;
  const burstCount = 96;
  const totalSparks = ribbonSparkCount + orbitingOrbCount + snowBokehCount + wakeCount + burstCount;

  const sparkPositions = new Float32Array(totalSparks * 3);
  const sparkSizes = new Float32Array(totalSparks);
  const sparkAlphas = new Float32Array(totalSparks);
  const sparkSpins = new Float32Array(totalSparks);
  const sparkColors = new Float32Array(totalSparks * 3);

  interface RibbonSparkMeta { strand: number; u0: number; speed: number; spreadR: number; spreadY: number; size: number; phase: number }
  const ribbonSparkMeta: RibbonSparkMeta[] = [];
  for (let i = 0; i < ribbonSparkCount; i++) {
    ribbonSparkMeta.push({
      strand: i % 2,
      u0: rnd(),
      speed: 0.06 + rnd() * 0.048,
      spreadR: (rnd() - 0.5) * 0.18,
      spreadY: (rnd() - 0.5) * 0.12,
      size: 13 + Math.pow(rnd(), 1.6) * 23,
      phase: rnd() * TAU,
    });
    const c = i % 5 === 0 ? [1.0, 0.97, 0.9] : i % 3 === 0 ? [1.0, 0.78, 0.34] : [1.0, 0.88, 0.52];
    sparkColors[i * 3] = c[0];
    sparkColors[i * 3 + 1] = c[1];
    sparkColors[i * 3 + 2] = c[2];
  }

  // 22 Đốm đèn cầu thủy tinh lơ lửng bay xoay vòng 3D quanh tán thông ở 2 chiều ngược nhau
  interface OrbitOrbMeta { uBase: number; radiusMul: number; dir: number; speed: number; angle0: number; bobAmp: number; size: number; spinSpeed: number }
  const orbMeta: OrbitOrbMeta[] = [];
  for (let i = 0; i < orbitingOrbCount; i++) {
    const idx = ribbonSparkCount + i;
    const inner = i < 14;
    const uBase = 0.08 + ((i % (inner ? 14 : 8)) / (inner ? 14 : 8)) * 0.8;
    orbMeta.push({
      uBase,
      radiusMul: inner ? 1.12 : 1.32,
      dir: inner ? 1 : -1,
      speed: (inner ? 0.68 : 0.48) * (0.85 + rnd() * 0.3),
      angle0: (i * GOLDEN_ANGLE) % TAU,
      bobAmp: 0.08 + rnd() * 0.08,
      size: inner ? 42 + rnd() * 16 : 52 + rnd() * 18,
      spinSpeed: (inner ? 1.6 : -1.25) * (0.8 + rnd() * 0.4),
    });
    const col = i % 3 === 0 ? [1.0, 0.72, 0.32] : i % 2 === 0 ? [1.0, 0.88, 0.52] : [1.0, 0.96, 0.82];
    sparkColors[idx * 3] = col[0];
    sparkColors[idx * 3 + 1] = col[1];
    sparkColors[idx * 3 + 2] = col[2];
  }

  interface SnowMeta { x: number; y: number; z: number; vy: number; sway: number; size: number; baseAlpha: number; phase: number }
  const snowMeta: SnowMeta[] = [];
  const snowOffset = ribbonSparkCount + orbitingOrbCount;
  for (let i = 0; i < snowBokehCount; i++) {
    const idx = snowOffset + i;
    const isForegroundBokeh = i < 22;
    const angle = rnd() * TAU;
    const radius = isForegroundBokeh ? 2.1 + rnd() * 1.2 : 0.6 + rnd() * 2.8;
    snowMeta.push({
      x: Math.cos(angle) * radius,
      y: -2.0 + rnd() * 4.2,
      z: Math.sin(angle) * radius,
      vy: isForegroundBokeh ? 0.08 + rnd() * 0.08 : 0.16 + rnd() * 0.22,
      sway: 0.12 + rnd() * 0.22,
      size: isForegroundBokeh ? 34 + rnd() * 26 : 7 + rnd() * 13,
      baseAlpha: isForegroundBokeh ? 0.11 + rnd() * 0.09 : 0.36 + rnd() * 0.38,
      phase: rnd() * TAU,
    });
    const col = isForegroundBokeh && i % 2 === 0 ? [1.0, 0.88, 0.62] : [0.92, 0.96, 1.0];
    sparkColors[idx * 3] = col[0];
    sparkColors[idx * 3 + 1] = col[1];
    sparkColors[idx * 3 + 2] = col[2];
  }

  interface DynParticle {
    x: number; y: number; z: number;
    vx: number; vy: number; vz: number;
    age: number; life: number; size: number; spin: number;
  }
  const wakeOffset = snowOffset + snowBokehCount;
  const wakePool: DynParticle[] = Array.from({ length: wakeCount }, () => ({
    x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 10, life: 1, size: 16, spin: 0,
  }));
  for (let i = 0; i < wakeCount; i++) {
    const idx = wakeOffset + i;
    const col = i % 2 === 0 ? [1.0, 0.9, 0.56] : [0.58, 0.98, 0.84];
    sparkColors[idx * 3] = col[0];
    sparkColors[idx * 3 + 1] = col[1];
    sparkColors[idx * 3 + 2] = col[2];
  }

  const burstOffset = wakeOffset + wakeCount;
  const burstPool: DynParticle[] = Array.from({ length: burstCount }, () => ({
    x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, age: 10, life: 1, size: 14, spin: 0,
  }));
  for (let i = 0; i < burstCount; i++) {
    const idx = burstOffset + i;
    const col = i % 3 === 0 ? [1.0, 0.98, 0.9] : [1.0, 0.82, 0.38];
    sparkColors[idx * 3] = col[0];
    sparkColors[idx * 3 + 1] = col[1];
    sparkColors[idx * 3 + 2] = col[2];
  }

  let wakeCursor = 0;
  const emitWakeSpark = (wx: number, wy: number, wz: number, svx: number, svy: number) => {
    if (calm) return;
    for (let k = 0; k < 2; k++) {
      const p = wakePool[wakeCursor];
      wakeCursor = (wakeCursor + 1) % wakeCount;
      p.x = wx + (rnd() - 0.5) * 0.11;
      p.y = wy + (rnd() - 0.5) * 0.11;
      p.z = wz + (rnd() - 0.5) * 0.08;
      p.vx = svx * 0.45 + (rnd() - 0.5) * 0.35;
      p.vy = svy * 0.35 + 0.18 + rnd() * 0.25;
      p.vz = (rnd() - 0.5) * 0.35;
      p.age = 0;
      p.life = 0.52 + rnd() * 0.42;
      p.size = 16 + rnd() * 18;
      p.spin = rnd() * TAU;
    }
  };

  let burstCursor = 0;
  triggerMagicBurst = (ox: number, oy: number, oz: number, power = 1) => {
    if (calm) return;
    const emitCount = 34;
    for (let k = 0; k < emitCount; k++) {
      const p = burstPool[burstCursor];
      burstCursor = (burstCursor + 1) % burstCount;
      const theta = rnd() * TAU;
      const phi = Math.acos(2 * rnd() - 1);
      const speed = (0.65 + rnd() * 1.45) * power;
      p.x = ox + (rnd() - 0.5) * 0.08;
      p.y = oy + (rnd() - 0.5) * 0.08;
      p.z = oz + (rnd() - 0.5) * 0.08;
      p.vx = Math.sin(phi) * Math.cos(theta) * speed;
      p.vy = Math.cos(phi) * speed * 0.85 + 0.45 * power;
      p.vz = Math.sin(phi) * Math.sin(theta) * speed;
      p.age = 0;
      p.life = 0.72 + rnd() * 0.58;
      p.size = (15 + rnd() * 19) * Math.min(1.25, power);
      p.spin = rnd() * TAU;
    }
  };

  let starPulseVal = 0;
  let shockwavePos = -1;
  pulseStar = (amount = 1, withShockwave = false) => {
    if (calm) return;
    starPulseVal = Math.min(1.7, starPulseVal + amount);
    if (withShockwave) shockwavePos = 1.04;
  };

  const sparkGeo = trackGeo(new THREE.BufferGeometry());
  const posAttr = new THREE.BufferAttribute(sparkPositions, 3);
  const sizeAttr = new THREE.BufferAttribute(sparkSizes, 1);
  const alphaAttr = new THREE.BufferAttribute(sparkAlphas, 1);
  const spinAttr = new THREE.BufferAttribute(sparkSpins, 1);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  sizeAttr.setUsage(THREE.DynamicDrawUsage);
  alphaAttr.setUsage(THREE.DynamicDrawUsage);
  spinAttr.setUsage(THREE.DynamicDrawUsage);

  sparkGeo.setAttribute('position', posAttr);
  sparkGeo.setAttribute('aSize', sizeAttr);
  sparkGeo.setAttribute('aAlpha', alphaAttr);
  sparkGeo.setAttribute('aSpin', spinAttr);
  sparkGeo.setAttribute('aColor', new THREE.BufferAttribute(sparkColors, 3));

  const sparkUniforms = {
    uPixelRatio: { value: Math.min(devicePixelRatio, 2) },
    uSizeScale: { value: 1 },
  };
  const sparkPoints = new THREE.Points(
    sparkGeo,
    trackMat(new THREE.ShaderMaterial({
      uniforms: sparkUniforms,
      vertexShader: PARTICLE_SPARK_VERT,
      fragmentShader: PARTICLE_SPARK_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  scene.add(sparkPoints);

  const updateParticleBuffers = (elapsed: number, swirlClock: number, dt: number, ignite: number) => {
    // 1. Bụi sao xoắn ốc kép cuốn theo vận tốc xoay
    for (let i = 0; i < ribbonSparkCount; i++) {
      const m = ribbonSparkMeta[i];
      const u = calm ? m.u0 : (m.u0 + swirlClock * m.speed) % 1;
      const y = -1.45 + u * 3.12 + m.spreadY;
      const swirl = u * 3.2 * TAU + m.strand * Math.PI - (calm ? 0 : swirlClock * 0.65);
      const baseR = (1 - Math.pow(u, 0.85)) * 1.58 + 0.16 + m.spreadR;
      sparkPositions[i * 3] = Math.sin(swirl) * baseR;
      sparkPositions[i * 3 + 1] = y;
      sparkPositions[i * 3 + 2] = Math.cos(swirl) * baseR;
      sparkSizes[i] = m.size;
      sparkSpins[i] = calm ? 0 : elapsed * 1.4 + m.phase;
      const endFade = smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.84, u);
      const reveal = smoothstep(u - 0.1, u + 0.05, ignite);
      const tw = calm ? 0.9 : 0.68 + 0.32 * Math.sin(elapsed * 3.4 + m.phase);
      sparkAlphas[i] = endFade * reveal * tw * 0.94;
    }

    // 2. 22 Đốm đèn cầu thủy tinh lơ lửng bay xoay vòng 3D quanh tán thông ở 2 chiều ngược nhau
    for (let i = 0; i < orbitingOrbCount; i++) {
      const idx = ribbonSparkCount + i;
      const m = orbMeta[i];
      const orbAngle = m.angle0 + (calm ? 0 : swirlClock * m.speed * m.dir);
      const bobU = clamp(m.uBase + (calm ? 0 : Math.sin(elapsed * 1.35 + i) * 0.045), 0.05, 0.92);
      const y = -1.16 + bobU * 2.48 + (calm ? 0 : Math.cos(elapsed * 1.7 + i * 0.9) * m.bobAmp);
      const r = canopyProfileRadius(bobU) * m.radiusMul + 0.14;
      sparkPositions[idx * 3] = Math.sin(orbAngle) * r;
      sparkPositions[idx * 3 + 1] = y;
      sparkPositions[idx * 3 + 2] = Math.cos(orbAngle) * r;
      const pulse = calm ? 1 : 0.84 + 0.22 * Math.sin(elapsed * 3.8 + i * 1.7);
      sparkSizes[idx] = m.size * pulse;
      sparkSpins[idx] = calm ? 0 : swirlClock * m.spinSpeed + i;
      sparkAlphas[idx] = smoothstep(bobU - 0.1, bobU + 0.05, ignite) * (calm ? 0.78 : 0.86 * pulse);
    }

    // 3. Tuyết rơi & đĩa bokeh tiền cảnh
    for (let i = 0; i < snowBokehCount; i++) {
      const idx = snowOffset + i;
      const m = snowMeta[i];
      const y = calm ? m.y : 2.2 - (((2.2 - m.y) + elapsed * m.vy) % 4.2);
      const swayX = calm ? 0 : Math.sin(elapsed * 0.75 + m.phase) * m.sway;
      const swayZ = calm ? 0 : Math.cos(elapsed * 0.62 + m.phase) * m.sway * 0.6;
      sparkPositions[idx * 3] = m.x + swayX;
      sparkPositions[idx * 3 + 1] = y;
      sparkPositions[idx * 3 + 2] = m.z + swayZ;
      sparkSizes[idx] = m.size;
      sparkSpins[idx] = m.phase;
      sparkAlphas[idx] = m.baseAlpha * (0.35 + 0.65 * ignite);
    }

    // 4. Vệt đuôi sao băng theo ngón tay / chuột
    for (let i = 0; i < wakeCount; i++) {
      const idx = wakeOffset + i;
      const p = wakePool[i];
      if (p.age < p.life && !calm) {
        p.age += dt;
        const drag = Math.exp(-3.2 * dt);
        p.vx *= drag;
        p.vy = p.vy * drag + 0.25 * dt;
        p.vz *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const k = clamp(1 - p.age / p.life, 0, 1);
        sparkPositions[idx * 3] = p.x;
        sparkPositions[idx * 3 + 1] = p.y;
        sparkPositions[idx * 3 + 2] = p.z;
        sparkSizes[idx] = p.size * (0.4 + 0.6 * k);
        sparkSpins[idx] = p.spin + p.age * 4.5;
        sparkAlphas[idx] = k * k * 0.92;
      } else {
        sparkAlphas[idx] = 0;
        sparkSizes[idx] = 0;
      }
    }

    // 5. Hạt pháo bụi sao tương tác (Sao / Tán cây / Hộp quà / 5 Kỷ vật)
    for (let i = 0; i < burstCount; i++) {
      const idx = burstOffset + i;
      const p = burstPool[i];
      if (p.age < p.life && !calm) {
        p.age += dt;
        const drag = Math.exp(-2.4 * dt);
        p.vx *= drag;
        p.vz *= drag;
        p.vy = p.vy * drag - 1.35 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const k = clamp(1 - p.age / p.life, 0, 1);
        sparkPositions[idx * 3] = p.x;
        sparkPositions[idx * 3 + 1] = p.y;
        sparkPositions[idx * 3 + 2] = p.z;
        sparkSizes[idx] = p.size * (0.55 + 0.45 * k);
        sparkSpins[idx] = p.spin + p.age * 5.0;
        sparkAlphas[idx] = k * k * (0.75 + 0.25 * Math.sin(p.age * 28 + i));
      } else {
        sparkAlphas[idx] = 0;
        sparkSizes[idx] = 0;
      }
    }

    posAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
    spinAttr.needsUpdate = true;
  };

  // --- 10. Vòng ảnh Polaroid quỹ đạo elip nghiêng + Ánh kim viền từ tính ---
  const ringGroup = new THREE.Group();
  ringGroup.position.y = -0.08;
  ringGroup.rotation.x = 0.048; // Quỹ đạo elip nghiêng nhẹ ~2.8° để lộ rõ đỉnh sao & gốc quà khi zoom gần
  scene.add(ringGroup);

  const count = pictures.length;
  const baseRadiusX = count > 8 ? 2.24 : 2.08;
  const baseRadiusZ = count > 8 ? 2.36 : 2.18;
  let orbitRx = baseRadiusX;
  let orbitRz = baseRadiusZ;
  let portraitCompact = false;

  const cardGeo = trackGeo(new THREE.BoxGeometry(0.8, 0.96, 0.026));
  const haloGeo = trackGeo(new THREE.PlaneGeometry(1.46, 1.66));
  const sideMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xc8b79c }));
  const backMat = trackMat(new THREE.MeshBasicMaterial({ map: backTex, color: 0xc2b093 }));

  interface PhotoSlot {
    index: number;
    picture: Picture;
    theta: number;
    waveY: number;
    holder: THREE.Group;
    cardMesh: THREE.Mesh;
    frontMat: THREE.ShaderMaterial;
    frontUniforms: {
      uMap: { value: THREE.Texture };
      uDepth: { value: number };
      uSheen: { value: number };
      uTime: { value: number };
    };
    haloMat: THREE.MeshBasicMaterial;
    hoverAmt: number;
    tiltX: number;
    tiltY: number;
    loadedUrl: string | null;
  }

  const photoHitTargets: THREE.Object3D[] = [];
  const slots: PhotoSlot[] = pictures.map((picture, i) => {
    const theta = (i * TAU) / count;
    const waveY = count > 1 ? Math.sin(i * 1.85) * 0.085 : 0;
    const frontTex = trackTex(paintPolaroidFront(null, picture.caption, i, maxAniso));
    const frontUniforms = {
      uMap: { value: frontTex },
      uDepth: { value: 1 },
      uSheen: { value: 0 },
      uTime: { value: 0 },
    };
    const frontMat = trackMat(new THREE.ShaderMaterial({
      uniforms: frontUniforms,
      vertexShader: COMMON_UV_VERT,
      fragmentShader: POLAROID_FRONT_FRAG,
    }));

    const materials = [sideMat, sideMat, sideMat, sideMat, frontMat, backMat];
    const cardMesh = new THREE.Mesh(cardGeo, materials);
    cardMesh.userData.slotIndex = i;
    photoHitTargets.push(cardMesh);

    const haloMat = trackMat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffdf92,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }));
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.z = -0.028;

    const holder = new THREE.Group();
    holder.add(haloMesh, cardMesh);
    ringGroup.add(holder);

    return {
      index: i,
      picture,
      theta,
      waveY,
      holder,
      cardMesh,
      frontMat,
      frontUniforms,
      haloMat,
      hoverAmt: 0,
      tiltX: 0,
      tiltY: 0,
      loadedUrl: null,
    };
  });

  // --- Trạng thái động lực học, Crane-In Camera, Pinch Zoom & Vật lý Lò xo ---
  let mode: 'photos' | 'keepsakes' = 'photos';
  let viewerOpen = false;
  let activeIndex = 0;
  let ringAngle = 0;
  let targetAngle: number | null = 0;
  let velocity = 0;
  let hoveredSlot = -1;
  let ringUnfurl = calm ? 1 : 0;

  let swirlClock = 0;
  let swirlBoost = 0;

  let swayAngleX = 0;
  let swayAngleZ = 0;
  let swayVelX = 0;
  let swayVelZ = 0;

  let pointerNormX = 0;
  let pointerNormY = 0;
  let camParallaxX = 0;
  let camParallaxY = 0;
  let baseCamZ = 6.15;
  let baseLookY = 0.25;
  let dollyFactor = 1;
  let userZoom = 1;
  let userZoomTarget = 1;
  let starBurstDone = calm;

  const positionRingSlots = (elapsed = 0, dt = 0.016) => {
    const unfurlEase = calm ? 1 : easeOutBack(ringUnfurl);
    const radiusScale = 0.58 + 0.42 * unfurlEase;
    const dropOffset = (1 - easeOutCubic(ringUnfurl)) * -0.34;
    const tiltLerp = calm ? 1 : 1 - Math.exp(-12 * Math.max(0.001, dt));

    for (const s of slots) {
      const worldAngle = wrapAngle(ringAngle + s.theta);
      const sinW = Math.sin(worldAngle);
      const cosW = Math.cos(worldAngle);
      const focusBoost = smoothstep(0.32, 0.98, cosW);

      const bob = calm ? 0 : Math.sin(elapsed * 1.55 + s.index * 1.35) * 0.038;
      const rx = orbitRx * radiusScale + s.hoverAmt * 0.18 + focusBoost * 0.06;
      const rz = orbitRz * radiusScale + s.hoverAmt * 0.2 + focusBoost * 0.08;

      // Đặt trong hệ quy chiếu xoay của ringGroup nhưng uốn nhẹ bán kính X/Z theo elip hướng ra ống kính
      const worldX = sinW * rx;
      const worldZ = cosW * rz;
      const cosR = Math.cos(-ringAngle);
      const sinR = Math.sin(-ringAngle);
      const localX = worldX * cosR + worldZ * sinR;
      const localZ = -worldX * sinR + worldZ * cosR;

      s.holder.position.set(
        localX,
        s.waveY + bob + dropOffset + s.hoverAmt * 0.1 + focusBoost * 0.025,
        localZ,
      );
      s.holder.rotation.y = s.theta;
      const bank = calm ? 0 : clamp(velocity * -0.024, -0.075, 0.075);
      s.holder.rotation.z = (1 - s.hoverAmt) * Math.sin(s.index * 2.1) * 0.03 + bank;
      s.holder.rotation.x = -0.04 * focusBoost * (1 - s.hoverAmt);

      // Nghiêng từ tính 3D (Magnetic Card Tilt) hướng nhẹ về con trỏ chuột khi rê vào thẻ
      const goalTiltY = !calm && hoveredSlot === s.index ? pointerNormX * 0.14 : 0;
      const goalTiltX = !calm && hoveredSlot === s.index ? -pointerNormY * 0.11 : 0;
      s.tiltX += (goalTiltX - s.tiltX) * tiltLerp;
      s.tiltY += (goalTiltY - s.tiltY) * tiltLerp;
      s.cardMesh.rotation.set(s.tiltX, s.tiltY, 0);

      const depth01 = (cosW + 1) * 0.5;
      const depthScale = 0.89 + 0.14 * depth01;
      const portraitSc = portraitCompact ? 0.83 : 1;
      const baseSc = portraitSc * depthScale * (0.42 + 0.58 * easeOutCubic(ringUnfurl));
      s.holder.scale.setScalar(baseSc * (1 + s.hoverAmt * 0.13));

      s.frontUniforms.uDepth.value = 0.62 + 0.38 * smoothstep(-0.85, 0.65, cosW);
      s.frontUniforms.uSheen.value = calm ? 0 : clamp(focusBoost * 0.65 + s.hoverAmt * 0.95, 0, 1.3);
      s.frontUniforms.uTime.value = elapsed + s.index * 0.37;
      s.haloMat.opacity = (focusBoost * 0.24 + s.hoverAmt * 0.54) * easeOutCubic(ringUnfurl);
    }
  };
  positionRingSlots(0, 0);

  slots.forEach((slot) => {
    void slot.picture.load().then(async (url) => {
      if (disposed) return;
      slot.loadedUrl = url;
      const img = new Image();
      img.src = url;
      await img.decode();
      if (disposed) return;
      const nextTex = trackTex(paintPolaroidFront(img, slot.picture.caption, slot.index, maxAniso));
      const oldTex = slot.frontUniforms.uMap.value;
      slot.frontUniforms.uMap.value = nextTex;
      if (oldTex) {
        trackedTexs.delete(oldTex);
        oldTex.dispose();
      }
      if (viewerOpen && activeIndex === slot.index) {
        viewerImg.src = url;
      }
      if (calm) renderOnce(0, 0);
    }).catch(() => { /* giữ khung giấy kem dự phòng */ });
  });

  const nearestFrontIndex = () => {
    let best = 0;
    let bestDist = Infinity;
    for (const s of slots) {
      const d = Math.abs(wrapAngle(ringAngle + s.theta));
      if (d < bestDist) {
        bestDist = d;
        best = s.index;
      }
    }
    return best;
  };

  const syncCaptionBar = (idx: number) => {
    const pic = pictures[idx];
    const title = pic?.caption ? ` · ${pic.caption}` : '';
    const hint = hoveredSlot >= 0 ? ' — Bấm để phóng xem' : '';
    bInfo.textContent = `${idx + 1}/${count}${title}${hint}`;
  };
  syncCaptionBar(0);

  const focusSlot = (idx: number, openZoom = false) => {
    const clamped = ((idx % count) + count) % count;
    activeIndex = clamped;
    const desired = -slots[clamped].theta;
    const delta = wrapAngle(desired - ringAngle);
    if (calm) {
      ringAngle += delta;
      targetAngle = null;
      velocity = 0;
      ringGroup.rotation.y = ringAngle;
      positionRingSlots(0, 0);
      syncCaptionBar(clamped);
      renderOnce(0, 0);
    } else {
      targetAngle = ringAngle + delta;
      velocity = 0;
      swirlBoost = Math.min(2.2, swirlBoost + Math.abs(delta) * 0.55);
      syncCaptionBar(clamped);
    }
    if (openZoom) openViewer(clamped);
  };

  const syncOverlayBars = () => {
    bottomBar.hidden = mode !== 'photos';
    bottomBar.classList.toggle('is-covered', viewerOpen);
    bottomBar.inert = viewerOpen;
    topBar.inert = viewerOpen;
  };

  const openViewer = (idx: number) => {
    const clamped = ((idx % count) + count) % count;
    activeIndex = clamped;
    viewerOpen = true;
    const slot = slots[clamped];
    viewerCard.style.setProperty('--ratio', String(clamp(slot.picture.w / Math.max(1, slot.picture.h), 0.65, 1.75)));
    viewerImg.alt = slot.picture.caption || `Ảnh ${clamped + 1}`;
    if (slot.loadedUrl) {
      viewerImg.src = slot.loadedUrl;
    } else {
      viewerImg.removeAttribute('src');
      void slot.picture.load().then((url) => {
        if (!disposed && viewerOpen && activeIndex === clamped) viewerImg.src = url;
      }).catch(() => {});
    }
    viewerCap.textContent = slot.picture.caption || `Kỷ niệm ${clamped + 1}`;
    vWhere.textContent = `${clamped + 1}/${count}`;
    vPrev.hidden = vNext.hidden = count < 2;
    viewer.hidden = false;
    syncOverlayBars();
    if (calm) renderOnce(0, 0);
  };

  const closeViewer = () => {
    viewerOpen = false;
    viewer.hidden = true;
    syncOverlayBars();
    if (calm) renderOnce(0, 0);
  };

  vPrev.addEventListener('click', () => { focusSlot(activeIndex - 1, true); });
  vNext.addEventListener('click', () => { focusSlot(activeIndex + 1, true); });
  vBack.addEventListener('click', closeViewer);
  viewer.addEventListener('click', (e) => { if (e.target === viewer) closeViewer(); });

  bPrev.addEventListener('click', () => focusSlot((hoveredSlot >= 0 ? hoveredSlot : nearestFrontIndex()) - 1));
  bNext.addEventListener('click', () => focusSlot((hoveredSlot >= 0 ? hoveredSlot : nearestFrontIndex()) + 1));
  bOpen.addEventListener('click', () => openViewer(hoveredSlot >= 0 ? hoveredSlot : nearestFrontIndex()));

  const setMode = (next: 'photos' | 'keepsakes') => {
    mode = next;
    const isPhotos = mode === 'photos';
    ringGroup.visible = isPhotos;
    tabPhotos.classList.toggle('on', isPhotos);
    tabPhotos.setAttribute('aria-selected', String(isPhotos));
    tabKeepsakes.classList.toggle('on', !isPhotos);
    tabKeepsakes.setAttribute('aria-selected', String(!isPhotos));
    keepsakePane.hidden = isPhotos;
    if (!isPhotos) {
      closeViewer();
      hoveredSlot = -1;
      testCanvas.style.cursor = '';
      if (!keepsakeGrid.querySelector('.tree3d-keep.on')) {
        const firstUnseen = hookButtons.find((b) => !b.classList.contains('seen'));
        firstUnseen?.focus({ preventScroll: true });
      }
    }
    syncOverlayBars();
    if (calm) renderOnce(0, 0);
  };

  tabPhotos.addEventListener('click', () => setMode('photos'));
  tabKeepsakes.addEventListener('click', () => setMode('keepsakes'));

  const onKeyDown = (e: KeyboardEvent) => {
    if (disposed || !dialog.open) return;
    if (viewerOpen && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeViewer();
      return;
    }
    if (mode !== 'photos') return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (viewerOpen) focusSlot(activeIndex - 1, true);
      else focusSlot(nearestFrontIndex() - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (viewerOpen) focusSlot(activeIndex + 1, true);
      else focusSlot(nearestFrontIndex() + 1);
    }
  };
  const onCancel = (e: Event) => {
    if (!disposed && viewerOpen) {
      e.preventDefault();
      closeViewer();
    }
  };

  // --- Raycast khung ảnh + Tương tác chạm 3 vùng (Sao Bethlehem / Tán thông / 5 Hộp quà) + Pinch Zoom ---
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const wakeRayVec = new THREE.Vector3();

  const updatePointerNdc = (clientX: number, clientY: number): boolean => {
    const rect = testCanvas.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return false;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return true;
  };

  const spawnPointerWake = (clientX: number, clientY: number, dx: number, dy: number) => {
    if (calm || !updatePointerNdc(clientX, clientY)) return;
    wakeRayVec.set(pointerNdc.x, pointerNdc.y, 0.5).unproject(camera).sub(camera.position).normalize();
    const targetZ = 1.55;
    if (Math.abs(wakeRayVec.z) < 0.05) return;
    const t = (targetZ - camera.position.z) / wakeRayVec.z;
    if (t <= 0) return;
    const wx = clamp(camera.position.x + wakeRayVec.x * t, -2.5, 2.5);
    const wy = clamp(camera.position.y + wakeRayVec.y * t, -1.7, 2.0);
    emitWakeSpark(wx, wy, targetZ, clamp(dx * 0.05, -2.2, 2.2), clamp(-dy * 0.04, -1.8, 1.8));
  };

  const pickSlotAt = (clientX: number, clientY: number): number => {
    if (!updatePointerNdc(clientX, clientY)) return -1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(photoHitTargets, false);
    if (!hits.length) return -1;
    const idx = hits[0].object.userData.slotIndex;
    return typeof idx === 'number' ? idx : -1;
  };

  const interactSceneAt = (clientX: number, clientY: number): 'star' | 'gift' | 'tree' | null => {
    if (!updatePointerNdc(clientX, clientY)) return null;
    raycaster.setFromCamera(pointerNdc, camera);

    const starHits = raycaster.intersectObject(starTopper, false);
    if (starHits.length) {
      triggerMagicBurst(0, 1.56, 0.1, 1.45);
      pulseStar(1.35, true);
      swirlBoost = Math.min(2.6, swirlBoost + 1.4);
      swayVelZ += (pointerNdc.x >= 0 ? -1 : 1) * 0.42;
      swayVelX += 0.25;
      opts.onStarChime?.();
      return 'star';
    }

    const giftHits = raycaster.intersectObjects(giftHitTargets, false);
    if (giftHits.length) {
      const gIdx = giftHits[0].object.userData.giftIndex;
      if (typeof gIdx === 'number' && giftEntries[gIdx]) {
        const g = giftEntries[gIdx];
        g.velY = 2.35;
        triggerMagicBurst(g.x, g.topY, g.z, 1.1);
        swirlBoost = Math.min(2.4, swirlBoost + 0.75);
        opts.onGiftChime?.();
        return 'gift';
      }
    }

    const treeHits = raycaster.intersectObject(treeHitProxy, false);
    if (treeHits.length) {
      const pt = treeHits[0].point;
      triggerMagicBurst(pt.x, pt.y, pt.z, 1.0);
      swirlBoost = Math.min(2.2, swirlBoost + 0.6);
      swayVelZ += -pointerNdc.x * 0.55;
      swayVelX += 0.22;
      opts.onTreeRustle?.();
      return 'tree';
    }
    return null;
  };

  const activeTouches = new Map<number, { x: number; y: number }>();
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  let dragging = false;
  let dragPointerId = -1;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let lastMoveTime = 0;
  let movedDist = 0;
  let downTime = 0;
  let lastBgTapTime = 0;

  const onPointerDown = (e: PointerEvent) => {
    if (viewerOpen) return;
    activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeTouches.size === 2) {
      const pts = [...activeTouches.values()];
      pinchStartDist = Math.max(20, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      pinchStartZoom = userZoomTarget;
      dragging = false;
      return;
    }
    if (mode !== 'photos') return;
    dragging = true;
    dragPointerId = e.pointerId;
    lastX = e.clientX;
    lastY = startY = e.clientY;
    movedDist = 0;
    downTime = lastMoveTime = performance.now();
    targetAngle = null;
    velocity = 0;
    try { testCanvas.setPointerCapture(e.pointerId); } catch { /* bỏ qua */ }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (activeTouches.has(e.pointerId)) {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activeTouches.size === 2 && pinchStartDist > 0) {
      const pts = [...activeTouches.values()];
      const dist = Math.max(20, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      userZoomTarget = clamp(pinchStartZoom * (pinchStartDist / dist), 0.76, 1.18);
      if (calm) renderOnce(0, 0);
      return;
    }

    if (updatePointerNdc(e.clientX, e.clientY) && !calm) {
      pointerNormX = clamp(pointerNdc.x, -1, 1);
      pointerNormY = clamp(pointerNdc.y, -1, 1);
    }
    if (mode !== 'photos' || viewerOpen) return;

    if (dragging && e.pointerId === dragPointerId) {
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dt = Math.max(0.004, (now - lastMoveTime) / 1000);
      movedDist += Math.hypot(dx, e.clientY - startY);
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      lastMoveTime = now;
      const w = Math.max(240, testCanvas.clientWidth);
      const rad = (dx / w) * 3.4;
      ringAngle += rad;
      velocity = calm ? 0 : clamp(rad / dt, -5.5, 5.5);
      swirlBoost = calm ? 0 : clamp(swirlBoost + Math.abs(rad) * 1.6, 0, 2.8);
      if (Math.hypot(dx, dy) > 3) spawnPointerWake(e.clientX, e.clientY, dx, dy);
      if (calm) {
        ringGroup.rotation.y = ringAngle;
        positionRingSlots(0, 0);
        syncCaptionBar(nearestFrontIndex());
        renderOnce(0, 0);
      }
      return;
    }

    if (e.pointerType === 'mouse') {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      if (Math.hypot(dx, dy) > 10) spawnPointerWake(e.clientX, e.clientY, dx * 0.5, dy * 0.5);

      const hit = pickSlotAt(e.clientX, e.clientY);
      if (hit !== hoveredSlot) {
        hoveredSlot = hit;
        syncCaptionBar(hit >= 0 ? hit : nearestFrontIndex());
        if (calm) renderOnce(0, 0);
      }
      if (hit >= 0) {
        testCanvas.style.cursor = 'pointer';
      } else {
        raycaster.setFromCamera(pointerNdc, camera);
        const onInteractive =
          raycaster.intersectObject(starTopper, false).length > 0 ||
          raycaster.intersectObjects(giftHitTargets, false).length > 0;
        testCanvas.style.cursor = onInteractive ? 'pointer' : 'grab';
      }
    }
  };

  const endPointer = (e: PointerEvent) => {
    activeTouches.delete(e.pointerId);
    if (activeTouches.size < 2) pinchStartDist = 0;
    if (!dragging || e.pointerId !== dragPointerId) return;
    dragging = false;
    dragPointerId = -1;
    try { testCanvas.releasePointerCapture(e.pointerId); } catch { /* bỏ qua */ }
    const elapsed = performance.now() - downTime;
    if (movedDist < 9 && elapsed < 500) {
      velocity = 0;
      const hit = pickSlotAt(e.clientX, e.clientY);
      if (hit >= 0) {
        focusSlot(hit, true);
      } else {
        const zone = interactSceneAt(e.clientX, e.clientY);
        const now = performance.now();
        // Chạm đúp vào nền trời hoặc thẳng vào tán cây đều bật/tắt zoom soi cận cảnh bóng đèn xoay
        if (now - lastBgTapTime < 340 && zone !== 'star' && zone !== 'gift') {
          userZoomTarget = userZoomTarget < 0.92 ? 1.0 : 0.8;
          if (calm) renderOnce(0, 0);
          lastBgTapTime = 0;
        } else {
          lastBgTapTime = now;
        }
      }
    }
  };

  const onPointerLeave = (e: PointerEvent) => {
    activeTouches.delete(e.pointerId);
    pointerNormX = 0;
    pointerNormY = 0;
    if (e.pointerType === 'mouse' && !dragging && hoveredSlot !== -1) {
      hoveredSlot = -1;
      testCanvas.style.cursor = '';
      syncCaptionBar(nearestFrontIndex());
      if (calm) renderOnce(0, 0);
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (viewerOpen) return;
    // Trackpad pinch hoặc giữ Ctrl/Alt/Shift + lăn chuột để zoom cận cảnh soi bóng đèn
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) {
      e.preventDefault();
      userZoomTarget = clamp(userZoomTarget + e.deltaY * 0.0012, 0.76, 1.18);
      if (calm) renderOnce(0, 0);
      return;
    }
    if (mode !== 'photos') return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 1) return;
    e.preventDefault();
    targetAngle = null;
    const step = clamp(delta * 0.0022, -0.35, 0.35);
    if (calm) {
      ringAngle -= step;
      ringGroup.rotation.y = ringAngle;
      positionRingSlots(0, 0);
      syncCaptionBar(nearestFrontIndex());
      renderOnce(0, 0);
    } else {
      velocity = clamp(velocity - step * 4.2, -4.5, 4.5);
      swirlBoost = clamp(swirlBoost + Math.abs(step) * 2.2, 0, 2.6);
    }
  };

  // --- Căn khung hình CẬN CẢNH (~85% chiều cao sân khấu, khớp ảnh mẫu của bạn) ---
  const applyCameraPose = (crane = 1) => {
    const invCrane = 1 - crane;
    const camZ = baseCamZ * dollyFactor * userZoom - invCrane * 0.55;
    const craneAz = invCrane * -0.38;
    const craneDropY = invCrane * -0.52;

    const px = camParallaxX + Math.sin(craneAz) * camZ * 0.32;
    const pz = Math.cos(craneAz) * camZ;
    camera.position.set(px, 0.28 + camParallaxY + craneDropY, pz);
    camera.lookAt(camParallaxX * 0.16, baseLookY + camParallaxY * 0.18 + invCrane * -0.22, 0);
  };

  let totalElapsed = 0;

  const resize = () => {
    if (disposed) return;
    const rect = stageWrap.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    const aspect = w / h;
    portraitCompact = aspect < 0.88;
    const shortLandscape = h < 440;

    orbitRx = portraitCompact ? baseRadiusX * 0.78 : baseRadiusX;
    orbitRz = portraitCompact ? baseRadiusZ * 0.9 : baseRadiusZ;

    const halfFovRad = (camera.fov * Math.PI) / 360;
    const tanHalf = Math.tan(halfFovRad);
    // Cận cảnh vừa khít: lộ trọn viền trước thảm Bắc Âu và chừa khe thoáng ngay dưới thanh tab
    const zForH = (shortLandscape ? 2.76 : portraitCompact ? 2.38 : 2.38) / tanHalf;
    const zForW = (orbitRx + (portraitCompact ? 0.44 : 0.54)) / (tanHalf * aspect);
    baseCamZ = clamp(Math.max(zForH, zForW), 6.2, 9.8);
    baseLookY = shortLandscape ? 0.26 : portraitCompact ? 0.14 : 0.17;

    const dpr = Math.min(devicePixelRatio, isCompactDevice() ? 1.5 : 2);
    const sizeScale = clamp(h / 590, 0.68, 1.32);
    bulbUniforms.uPixelRatio.value = dpr;
    bulbUniforms.uSizeScale.value = sizeScale;
    sparkUniforms.uPixelRatio.value = dpr;
    sparkUniforms.uSizeScale.value = sizeScale;

    camera.aspect = aspect;
    applyCameraPose(calm ? 1 : easeOutCubic(clamp(totalElapsed / 1.35, 0, 1)));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    positionRingSlots(totalElapsed, 0);
  };

  // --- Vòng lặp vẽ 60fps & điều phối toàn bộ hệ thống Animation VIP Pro ---
  let lastFrontShown = 0;

  const renderOnce = (elapsed: number, dt = 0.016) => {
    if (disposed) return;

    const ignite = calm ? 1 : clamp(elapsed / 1.12, 0, 1);
    const crane = calm ? 1 : easeOutCubic(clamp(elapsed / 1.35, 0, 1));
    ringUnfurl = calm ? 1 : clamp((elapsed - 0.22) / 1.05, 0, 1);

    auroraUniforms.uTime.value = elapsed;
    auroraUniforms.uIgnite.value = easeOutCubic(ignite);
    bulbUniforms.uTime.value = elapsed;
    bulbUniforms.uSwirl.value = swirlClock;
    bulbUniforms.uIgnite.value = ignite;
    bulbUniforms.uShock.value = shockwavePos;

    silkUniforms.uFlow.value = swirlClock;
    silkUniforms.uIgnite.value = ignite;
    silkUniforms.uShock.value = shockwavePos;
    silkUniforms.uBoost.value = clamp(swirlBoost * 0.5, 0, 1.4);

    starFlareUniforms.uTime.value = elapsed;
    starFlareUniforms.uIgnite.value = ignite;
    starFlareUniforms.uPulse.value = starPulseVal;

    if (calm) {
      for (const s of slots) s.hoverAmt = hoveredSlot === s.index ? 1 : 0;
      dollyFactor = viewerOpen ? 0.88 : mode === 'keepsakes' ? 0.92 : 1;
      userZoom = userZoomTarget;
      camParallaxX = 0;
      camParallaxY = 0;
      applyCameraPose(1);
      positionRingSlots(0, 0);
      updateParticleBuffers(0, 0, 0, 1);
    } else {
      swirlClock += dt * (1 + swirlBoost * 0.85);
      swirlBoost *= Math.exp(-2.6 * dt);
      if (swirlBoost < 0.003) swirlBoost = 0;

      if (shockwavePos >= -0.15) {
        shockwavePos -= dt * 1.45;
      }

      if (ignite < 0.995) {
        const pt = cordCurve.getPointAt(ignite);
        cometSprite.visible = true;
        cometSprite.position.copy(pt);
        const fade = smoothstep(0.0, 0.08, ignite) * smoothstep(1.0, 0.86, ignite);
        (cometSprite.material as THREE.SpriteMaterial).opacity = fade * 0.96;
        const cScale = 0.48 + 0.22 * Math.sin(elapsed * 22);
        cometSprite.scale.set(cScale, cScale, 1);
        cometLight.position.copy(pt).multiplyScalar(1.12);
        cometLight.intensity = fade * 3.6;
      } else {
        cometSprite.visible = false;
        cometLight.intensity = 0;
        if (!starBurstDone) {
          starBurstDone = true;
          pulseStar(1.2, true);
          triggerMagicBurst(0, 1.56, 0.08, 1.35);
        }
      }

      const settled = easeOutCubic(ignite);
      coreGlowLight.intensity = settled * 1.85;
      starPointLight.intensity = smoothstep(0.72, 1.0, ignite) * (2.1 + starPulseVal * 1.6);
      starMat.emissiveIntensity = 0.16 + smoothstep(0.7, 1.0, ignite) * (0.7 + starPulseVal * 0.55);

      // Nguồn sáng đom đóm xoay vòng thật quanh cây thông
      const orbLightAng = swirlClock * 1.15;
      orbitingBulbLight.position.set(
        Math.sin(orbLightAng) * 1.85,
        -0.05 + Math.sin(elapsed * 0.9) * 0.55,
        Math.cos(orbLightAng) * 1.85,
      );
      orbitingBulbLight.intensity = settled * (1.85 + swirlBoost * 0.4);

      // Hai dải lụa 3D xoay lượn mềm mại quanh tán thông
      ribbonGroup.rotation.y = -swirlClock * 0.46;

      starTopper.rotation.y = elapsed * 0.62;
      const treeIntroScale = 0.94 + 0.06 * easeOutCubic(clamp(elapsed / 0.95, 0, 1));
      treeGroup.scale.setScalar(treeIntroScale);

      // Vật lý lò xo tán thông
      const springK = 46;
      const springDamp = 6.2;
      swayVelX += (-springK * swayAngleX - springDamp * swayVelX) * dt;
      swayVelZ += (-springK * swayAngleZ - springDamp * swayVelZ) * dt;
      swayAngleX += swayVelX * dt;
      swayAngleZ += swayVelZ * dt;

      treeGroup.rotation.y = Math.sin(elapsed * 0.34) * 0.048;
      treeGroup.rotation.x = swayAngleX;
      treeGroup.rotation.z = swayAngleZ;

      // Vật lý hộp quà nảy squash & stretch khi chạm
      for (const g of giftEntries) {
        if (g.jumpY > 0 || g.velY !== 0) {
          g.velY -= 9.8 * dt;
          g.jumpY += g.velY * dt;
          if (g.jumpY <= 0) {
            g.jumpY = 0;
            g.velY = Math.abs(g.velY) > 0.65 ? -g.velY * 0.32 : 0;
          }
          g.group.position.y = g.baseY + g.jumpY;
          const stretch = clamp(1 + g.velY * 0.055, 0.88, 1.16);
          const squash = 1 / Math.sqrt(stretch);
          g.group.scale.set(squash, stretch, squash);
        } else if (g.group.scale.y !== 1) {
          g.group.scale.set(1, 1, 1);
        }
      }

      starPulseVal *= Math.exp(-3.4 * dt);
      if (starPulseVal < 0.004) starPulseVal = 0;

      // Camera Parallax 3D, Dolly Zoom & Pinch Zoom mượt
      const goalDolly = viewerOpen ? 0.86 : mode === 'keepsakes' ? 0.91 : 1.0;
      const camLerp = 1 - Math.exp(-5.8 * dt);
      dollyFactor += (goalDolly - dollyFactor) * camLerp;
      userZoom += (userZoomTarget - userZoom) * (1 - Math.exp(-9 * dt));
      const goalPX = (viewerOpen ? 0 : pointerNormX) * 0.34;
      const goalPY = (viewerOpen ? 0 : pointerNormY) * 0.16;
      camParallaxX += (goalPX - camParallaxX) * camLerp;
      camParallaxY += (goalPY - camParallaxY) * camLerp;
      applyCameraPose(crane);

      positionRingSlots(elapsed, dt);
      updateParticleBuffers(elapsed, swirlClock, dt, ignite);
    }

    starFlareMesh.quaternion.copy(camera.quaternion);
    ringGroup.rotation.y = ringAngle;
    renderer.render(scene, camera);
  };

  let rafId = 0;
  let lastTime = performance.now();

  const loop = (now: number) => {
    if (disposed || calm || document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    totalElapsed += dt;

    if (!dragging && activeTouches.size < 2 && mode === 'photos') {
      if (targetAngle !== null) {
        const diff = targetAngle - ringAngle;
        ringAngle += diff * (1 - Math.exp(-7.5 * dt));
        if (Math.abs(diff) < 0.002) {
          ringAngle = targetAngle;
          targetAngle = null;
        }
      } else {
        const autoBase = -(viewerOpen ? 0.025 : hoveredSlot >= 0 ? 0.025 : 0.16);
        ringAngle += (velocity + autoBase) * dt;
        velocity *= Math.exp(-3.6 * dt);
        if (Math.abs(velocity) < 0.002) velocity = 0;
      }
    }

    const damp = 1 - Math.exp(-10 * dt);
    for (const s of slots) {
      const goal = mode === 'photos' && !viewerOpen && hoveredSlot === s.index ? 1 : 0;
      if (Math.abs(goal - s.hoverAmt) > 0.002) {
        s.hoverAmt += (goal - s.hoverAmt) * damp;
      } else if (s.hoverAmt !== goal) {
        s.hoverAmt = goal;
      }
    }

    if (mode === 'photos' && hoveredSlot < 0 && !viewerOpen) {
      const front = nearestFrontIndex();
      if (front !== lastFrontShown) {
        lastFrontShown = front;
        syncCaptionBar(front);
      }
    }

    renderOnce(totalElapsed, dt);
    rafId = requestAnimationFrame(loop);
  };

  const startLoop = () => {
    if (disposed || calm || document.hidden || rafId) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  };

  const onVisibility = () => {
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    } else {
      startLoop();
    }
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    if (disposed) return;
    cleanup();
    disposeSharedHost();
    opts.onContextLost?.();
  };

  resize();
  renderOnce(0, 0.016);

  const ac = new AbortController();
  const { signal } = ac;
  testCanvas.addEventListener('pointerdown', onPointerDown, { signal });
  testCanvas.addEventListener('pointermove', onPointerMove, { signal });
  testCanvas.addEventListener('pointerup', endPointer, { signal });
  testCanvas.addEventListener('pointercancel', endPointer, { signal });
  testCanvas.addEventListener('pointerleave', onPointerLeave, { signal });
  testCanvas.addEventListener('wheel', onWheel, { passive: false, signal });
  testCanvas.addEventListener('webglcontextlost', onContextLost, { signal });
  const ro = new ResizeObserver(() => {
    resize();
    renderOnce(totalElapsed, 0);
  });
  ro.observe(stageWrap);
  document.addEventListener('visibilitychange', onVisibility, { signal });
  dialog.addEventListener('keydown', onKeyDown, { capture: true, signal });
  dialog.addEventListener('cancel', onCancel, { signal });
  startLoop();

  function cleanup() {
    if (disposed) return;
    disposed = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    ro.disconnect();
    ac.abort();
    activeTouches.clear();
    testCanvas.style.cursor = '';

    scene.environment = null;

    scene.traverse((obj) => {
      const inst = obj as THREE.InstancedMesh;
      if (inst.isInstancedMesh) inst.dispose();
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material;
      if (mat) {
        const list = Array.isArray(mat) ? mat : [mat];
        for (const m of list) {
          for (const key of Object.keys(m)) {
            const val = (m as unknown as Record<string, unknown>)[key];
            if (val && typeof val === 'object' && (val as THREE.Texture).isTexture && val !== envTexture) {
              (val as THREE.Texture).dispose();
            }
          }
          m.dispose();
        }
      }
    });

    for (const t of trackedTexs) t.dispose();
    for (const m of trackedMats) m.dispose();
    for (const g of trackedGeos) g.dispose();
    trackedTexs.clear();
    trackedMats.clear();
    trackedGeos.clear();
    scene.clear();

    renderer.renderLists.dispose();
    renderer.clear();
    renderer.setPixelRatio(1);
    renderer.setSize(1, 1, false);
    testCanvas.remove();
  }

  return cleanup;
}
