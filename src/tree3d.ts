/**
 * Sân khấu Cây thông 3D và vòng ảnh xoay quanh cây (cảnh 7, chỉ tải khi mở cây).
 * Tương thích với THREE.ColorManagement.enabled = false của stage.ts (xuất thẳng LinearSRGBColorSpace + NoColorSpace).
 * Chỉ dùng nút DOM và textContent, không bao giờ dùng innerHTML. Đóng hộp thoại thì giải phóng sạch GPU/WebGL.
 */
import * as THREE from 'three';
import { seeded } from './art';
import type { Picture } from './photos';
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
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrapAngle = (a: number) => {
  let r = (a + Math.PI) % TAU;
  if (r < 0) r += TAU;
  return r - Math.PI;
};

/** Tạo hình nón tán thông có khía cành mềm theo vòng tròn để hợp nét vẽ màu nước ấm. */
function createPineTierGeometry(radius: number, height: number, lobes: number, phase: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, 36, 5, false);
  const pos = geo.attributes.position;
  const halfH = height / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const down = clamp((halfH - y) / height, 0, 1); // 0 ở đỉnh, 1 ở mép tán dưới
    if (down < 0.04) continue;
    const theta = Math.atan2(z, x);
    const wave = Math.cos(theta * lobes + phase);
    const ripple = 1 + 0.12 * wave * Math.pow(down, 0.8);
    const droop = 0.065 * Math.pow(down, 1.8) * (0.55 + 0.45 * wave);
    pos.setXYZ(i, x * ripple, y - droop, z * ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Tạo ngôi sao năm cánh dày có vát cạnh đặt trên đỉnh cây. */
function createStarGeometry(outerR: number, innerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = -Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/** Đốm sáng tròn mềm dùng chung cho đèn dây, hào quang ngôi sao và bụi sao. */
function createGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grd.addColorStop(0, 'rgba(255, 252, 232, 1)');
  grd.addColorStop(0.32, 'rgba(255, 222, 132, 0.72)');
  grd.addColorStop(0.68, 'rgba(255, 190, 88, 0.2)');
  grd.addColorStop(1, 'rgba(255, 180, 70, 0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Lát cam sấy màu nước treo trên tán cây giống tranh phòng kỷ niệm. */
function createOrangeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d')!;
  g.translate(48, 48);
  g.fillStyle = '#bf5b1c';
  g.beginPath();
  g.arc(0, 0, 45, 0, TAU);
  g.fill();
  g.fillStyle = '#f2dcb3';
  g.beginPath();
  g.arc(0, 0, 39, 0, TAU);
  g.fill();
  for (let i = 0; i < 8; i++) {
    const a0 = (i * TAU) / 8 + 0.07;
    const a1 = ((i + 1) * TAU) / 8 - 0.07;
    g.fillStyle = i % 2 ? '#df7a26' : '#cf681d';
    g.beginPath();
    g.moveTo(Math.cos((a0 + a1) / 2) * 5, Math.sin((a0 + a1) / 2) * 5);
    g.arc(0, 0, 35, a0, a1);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Mặt lưng giấy ấm của khung ảnh Polaroid khi quay ra phía sau cây. */
function createPolaroidBackTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 308;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f3e8d2';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(168, 128, 82, 0.35)';
  g.lineWidth = 4;
  g.strokeRect(14, 14, c.width - 28, c.height - 28);
  g.fillStyle = 'rgba(168, 118, 62, 0.42)';
  g.font = 'italic 600 20px "Noto Serif", serif';
  g.textAlign = 'center';
  g.fillText('✦ Noel 2026 ✦', c.width / 2, c.height / 2 + 7);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Vẽ mặt trước tấm Polaroid (khung giấy trắng kem + ảnh cắt vừa khung + dòng chú thích ngắn). */
function paintPolaroidFront(img: HTMLImageElement | null, caption: string, index: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 460;
  const g = c.getContext('2d')!;

  // Nền giấy Polaroid ấm
  g.fillStyle = '#fffdf7';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(180, 150, 108, 0.45)';
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, c.width - 3, c.height - 3);

  // Ô ảnh
  const pad = 24;
  const pw = c.width - pad * 2;
  const ph = 336;
  g.fillStyle = '#e6dac0';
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
    g.restore();
  } else {
    g.fillStyle = 'rgba(122, 75, 56, 0.45)';
    g.font = 'italic 600 22px "Noto Serif", serif';
    g.textAlign = 'center';
    g.fillText(`Kỷ niệm ${index + 1}`, c.width / 2, pad + ph / 2 + 8);
  }

  g.strokeStyle = 'rgba(120, 92, 60, 0.22)';
  g.lineWidth = 2;
  g.strokeRect(pad, pad, pw, ph);

  // Chú thích ở lề dưới tấm ảnh
  const label = (caption || `Kỷ niệm ${index + 1}`).trim();
  const short = label.length > 28 ? `${label.slice(0, 27)}…` : label;
  g.fillStyle = '#5b2a26';
  g.font = 'italic 600 22px "Noto Serif", serif';
  g.textAlign = 'center';
  g.fillText(short, c.width / 2, pad + ph + 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

let sharedHost: { renderer: THREE.WebGLRenderer; canvas: HTMLCanvasElement } | null = null;

function acquireRenderer(): { renderer: THREE.WebGLRenderer; canvas: HTMLCanvasElement } | null {
  if (sharedHost) {
    const gl = sharedHost.renderer.getContext();
    if (gl && !gl.isContextLost()) return sharedHost;
    sharedHost.renderer.dispose();
    sharedHost.canvas.remove();
    sharedHost = null;
  }
  const canvas = make('canvas', 'tree3d-canvas');
  try {
    const renderer = new THREE.WebGLRenderer({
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
    sharedHost = { renderer, canvas };
    return sharedHost;
  } catch {
    return null;
  }
}

/**
 * Dựng sân khấu Cây thông 3D bên trong hộp thoại.
 * Trả về hàm dọn dẹp (gọi khi hộp thoại đóng), hoặc `null` nếu máy không tạo được ngữ cảnh WebGL.
 */
export function mountTree3D(opts: Tree3DOptions): (() => void) | null {
  if (!opts.pictures.length) return null;

  const host = acquireRenderer();
  if (!host) return null;
  const { renderer, canvas: testCanvas } = host;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  try {
    return buildTree3D(opts, renderer, testCanvas);
  } catch (err) {
    // Dựng cảnh hỏng giữa chừng (ví dụ iOS hết bộ nhớ canvas): trả ngữ cảnh WebGL ngay, memory.ts mở cây 2D.
    const gl = renderer.getContext();
    renderer.dispose();
    if (gl && !gl.isContextLost()) renderer.forceContextLoss();
    testCanvas.remove();
    if (sharedHost?.renderer === renderer) sharedHost = null;
    throw err;
  }
}

function buildTree3D(opts: Tree3DOptions, renderer: THREE.WebGLRenderer, testCanvas: HTMLCanvasElement): () => void {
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
  const topBar = make('div', 'tree3d-tabs');
  topBar.setAttribute('role', 'tablist');
  topBar.setAttribute('aria-label', 'Chế độ xem trên cây thông');

  const tabPhotos = make('button', 'tree3d-tab on', `Vòng ảnh (${pictures.length})`);
  tabPhotos.type = 'button';
  tabPhotos.setAttribute('role', 'tab');
  tabPhotos.setAttribute('aria-selected', 'true');

  const countSeenKeepsakes = () => keepsakes.filter((k) => localSeen.has(k.id)).length;
  const localSeen = new Set<string>(seenKeepsakes);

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

  // Lớp 5 kỷ vật treo trên cây (bật khi chọn tab "5 kỷ vật")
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
    });
    keepsakeGrid.append(btn);
    return btn;
  });
  keepsakePane.append(keepsakeGrid, keepsakeNote);
  stageWrap.append(keepsakePane);

  // Trình phóng xem ảnh khi bấm chọn một khung trên vòng 3D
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

  // Thanh điều khiển dưới đáy cho chế độ Vòng ảnh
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

  // --- Dựng cảnh 3D ---
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);

  // Ánh sáng ấm kiểu màu nước lò sưởi (bù hệ số 1/PI của Lambert trong Three r187)
  scene.add(new THREE.AmbientLight(0xffe9c8, 1.55));
  const hemi = new THREE.HemisphereLight(0xfff5dc, 0x4b2f1c, 1.15);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xffe2a8, 2.45);
  keyLight.position.set(2.6, 3.8, 4.2);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0xffb86c, 1.15);
  rimLight.position.set(-3.2, 1.6, -2.5);
  scene.add(rimLight);
  const hearthLight = new THREE.PointLight(0xffa64d, 2.1, 9, 0.85);
  hearthLight.position.set(0, -1.25, 2.3);
  scene.add(hearthLight);

  const glowTex = trackTex(createGlowTexture());
  const orangeTex = trackTex(createOrangeTexture());
  const backTex = trackTex(createPolaroidBackTexture());

  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  // Thảm dệt tròn và chân gỗ dưới gốc cây
  const rugOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.34, 1.38, 0.03, 36)),
    trackMat(new THREE.MeshLambertMaterial({ color: 0x9b3b34 })),
  );
  rugOuter.position.y = -1.73;
  const rugInner = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.06, 1.08, 0.036, 36)),
    trackMat(new THREE.MeshLambertMaterial({ color: 0xdfc9a3 })),
  );
  rugInner.position.y = -1.725;
  const stand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.2, 20)),
    trackMat(new THREE.MeshLambertMaterial({ color: 0x7c4e2d })),
  );
  stand.position.y = -1.62;
  const trunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.17, 0.23, 0.65, 16)),
    trackMat(new THREE.MeshLambertMaterial({ color: 0x5c3820 })),
  );
  trunk.position.y = -1.32;
  treeGroup.add(rugOuter, rugInner, stand, trunk);

  // 6 tầng tán lá thông xanh ấm
  const tiers: [radius: number, height: number, y: number, lobes: number, color: number][] = [
    [1.34, 0.84, -0.94, 11, 0x264c34],
    [1.15, 0.78, -0.49, 10, 0x2b553a],
    [0.96, 0.72, -0.05, 9, 0x305e40],
    [0.76, 0.66, 0.37, 9, 0x366746],
    [0.57, 0.58, 0.76, 8, 0x3c704c],
    [0.37, 0.5, 1.13, 7, 0x437953],
  ];
  tiers.forEach(([r, h, y, lobes, col], idx) => {
    const mesh = new THREE.Mesh(
      trackGeo(createPineTierGeometry(r, h, lobes, idx * 0.85)),
      trackMat(new THREE.MeshLambertMaterial({ color: col })),
    );
    mesh.position.y = y;
    treeGroup.add(mesh);
  });

  // Dây đèn xoắn quanh tán cây
  const spiralPts: THREE.Vector3[] = [];
  const turns = 5.4;
  const spiralSteps = 120;
  for (let i = 0; i <= spiralSteps; i++) {
    const u = i / spiralSteps; // 0 ở dưới -> 1 ở trên
    const y = -1.16 + u * 2.42;
    const coneR = (1 - u * 0.76) * 1.2 + 0.04 * Math.sin(u * 26);
    const a = u * turns * TAU;
    spiralPts.push(new THREE.Vector3(Math.cos(a) * coneR, y, Math.sin(a) * coneR));
  }
  const cordCurve = new THREE.CatmullRomCurve3(spiralPts);
  const cordMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(cordCurve, 96, 0.011, 6, false)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xc89d54 })),
  );
  treeGroup.add(cordMesh);

  // Bóng đèn vàng nhấp nháy dọc theo dây xoắn
  const bulbSprites: { sprite: THREE.Sprite; base: number; phase: number; speed: number }[] = [];
  const bulbPalette = [0xfff2b8, 0xffd778, 0xffe8a3, 0xffb27d];
  const bulbMats = bulbPalette.map((hex) =>
    trackMat(new THREE.SpriteMaterial({
      map: glowTex,
      color: hex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    })),
  );
  const bulbCount = 52;
  for (let i = 0; i < bulbCount; i++) {
    const u = (i + 0.4) / bulbCount;
    const pt = cordCurve.getPointAt(u);
    const sp = new THREE.Sprite(bulbMats[i % bulbMats.length]);
    sp.position.copy(pt).multiplyScalar(1.02);
    sp.position.y = pt.y;
    const base = 0.22 + (1 - u) * 0.07;
    sp.scale.set(base, base, 1);
    treeGroup.add(sp);
    bulbSprites.push({ sprite: sp, base, phase: i * 1.37, speed: 2.1 + (i % 4) * 0.55 });
  }

  // Quả châu màu nước và lát cam sấy trên tán thông
  const rnd = seeded(2026);
  const baubleGeo = trackGeo(new THREE.SphereGeometry(0.068, 14, 12));
  const capGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.02, 0.024, 8));
  const baubleMats = [0xc43e37, 0xeeb958, 0xf7ebd2].map((col) =>
    trackMat(new THREE.MeshPhongMaterial({ color: col, specular: 0xfff2cf, shininess: 42 })),
  );
  const brassMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xc59648 }));
  const orangeGeo = trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.018, 18));
  const orangeMat = trackMat(new THREE.MeshLambertMaterial({ map: orangeTex }));

  for (let i = 0; i < 28; i++) {
    const u = 0.06 + (i / 28) * 0.84;
    const y = -1.12 + u * 2.22;
    const r = (1 - u * 0.75) * 1.16;
    const a = i * 2.39996 + rnd() * 0.25; // góc vàng để rải đều quanh cây
    if (i % 4 === 2) {
      const slice = new THREE.Mesh(orangeGeo, orangeMat);
      slice.position.set(Math.cos(a) * (r + 0.02), y, Math.sin(a) * (r + 0.02));
      slice.lookAt(Math.cos(a) * 4, y + 0.35, Math.sin(a) * 4);
      slice.rotateX(Math.PI / 2);
      treeGroup.add(slice);
    } else {
      const ball = new THREE.Group();
      const orb = new THREE.Mesh(baubleGeo, baubleMats[i % baubleMats.length]);
      const cap = new THREE.Mesh(capGeo, brassMat);
      cap.position.y = 0.07;
      ball.add(orb, cap);
      ball.position.set(Math.cos(a) * r, y - 0.03, Math.sin(a) * r);
      treeGroup.add(ball);
    }
  }

  // Hai hộp quà nhỏ dưới tán cây giống tranh phòng kỷ niệm
  const addGiftBox = (w: number, h: number, d: number, x: number, z: number, rotY: number, boxHex: number, ribHex: number) => {
    const g = new THREE.Group();
    const boxMat = trackMat(new THREE.MeshLambertMaterial({ color: boxHex }));
    const ribMat = trackMat(new THREE.MeshLambertMaterial({ color: ribHex }));
    g.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), boxMat));
    g.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.012, h + 0.012, 0.055)), ribMat));
    g.add(new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, h + 0.012, d + 0.012)), ribMat));
    g.position.set(x, -1.71 + h / 2, z);
    g.rotation.y = rotY;
    treeGroup.add(g);
  };
  addGiftBox(0.42, 0.32, 0.38, -0.58, 0.56, 0.28, 0xead8b5, 0xa83232);
  addGiftBox(0.48, 0.27, 0.36, 0.54, 0.62, -0.34, 0xc24943, 0xf0d699);

  // Ngôi sao 5 cánh trên đỉnh cây + hào quang ấm
  const starTopper = new THREE.Mesh(
    trackGeo(createStarGeometry(0.24, 0.105, 0.065)),
    trackMat(new THREE.MeshLambertMaterial({ color: 0xffe68a, emissive: 0xd99226, emissiveIntensity: 0.65 })),
  );
  starTopper.position.y = 1.5;
  const starHalo = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe596,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.85,
    })),
  );
  starHalo.position.y = 1.5;
  starHalo.scale.set(1.08, 1.08, 1);
  treeGroup.add(starTopper, starHalo);

  // Bụi tuyết ánh kim bay lơ lửng quanh cây
  const sparkCount = 64;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkMeta: { r: number; a: number; y: number; vy: number; va: number }[] = [];
  for (let i = 0; i < sparkCount; i++) {
    const r = 0.7 + rnd() * 2.1;
    const a = rnd() * TAU;
    const y = -1.6 + rnd() * 3.3;
    sparkMeta.push({ r, a, y, vy: 0.1 + rnd() * 0.18, va: (rnd() - 0.5) * 0.35 });
    sparkPos[i * 3] = Math.cos(a) * r;
    sparkPos[i * 3 + 1] = y;
    sparkPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const sparkGeo = trackGeo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    trackMat(new THREE.PointsMaterial({
      map: glowTex,
      color: 0xffe9a8,
      size: 0.13,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  scene.add(sparks);

  // --- Vòng ảnh Polaroid xoay 3D quanh tán cây ---
  const ringGroup = new THREE.Group();
  ringGroup.position.y = -0.1;
  scene.add(ringGroup);

  const count = pictures.length;
  const baseRadius = count > 8 ? 2.34 : 2.16;
  let activeRadius = baseRadius;

  const cardGeo = trackGeo(new THREE.BoxGeometry(0.8, 0.96, 0.022));
  const haloGeo = trackGeo(new THREE.PlaneGeometry(1.36, 1.56));
  const sideMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4ead5 }));
  const backMat = trackMat(new THREE.MeshBasicMaterial({ map: backTex }));

  interface PhotoSlot {
    index: number;
    picture: Picture;
    theta: number;
    waveY: number;
    holder: THREE.Group;
    cardMesh: THREE.Mesh;
    frontMat: THREE.MeshBasicMaterial;
    haloMat: THREE.MeshBasicMaterial;
    hoverAmt: number;
    loadedUrl: string | null;
  }

  const hitTargets: THREE.Object3D[] = [];
  const slots: PhotoSlot[] = pictures.map((picture, i) => {
    const theta = (i * TAU) / count;
    const waveY = count > 1 ? Math.sin(i * 1.85) * 0.11 : 0;
    const frontTex = trackTex(paintPolaroidFront(null, picture.caption, i));
    const frontMat = trackMat(new THREE.MeshBasicMaterial({ map: frontTex }));
    // Thứ tự 6 mặt của BoxGeometry: phải, trái, trên, dưới, trước (+Z), sau (-Z)
    const materials = [sideMat, sideMat, sideMat, sideMat, frontMat, backMat];
    const cardMesh = new THREE.Mesh(cardGeo, materials);
    cardMesh.userData.slotIndex = i;
    hitTargets.push(cardMesh);

    const haloMat = trackMat(new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xffdf92,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }));
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.z = -0.025;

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
      haloMat,
      hoverAmt: 0,
      loadedUrl: null,
    };
  });

  const positionRingSlots = () => {
    for (const s of slots) {
      const r = activeRadius + s.hoverAmt * 0.18;
      s.holder.position.set(Math.sin(s.theta) * r, s.waveY + s.hoverAmt * 0.11, Math.cos(s.theta) * r);
      s.holder.rotation.y = s.theta;
      s.holder.rotation.z = (1 - s.hoverAmt) * Math.sin(s.index * 2.1) * 0.035;
      const sc = (activeRadius < 2 ? 0.88 : 1) * (1 + s.hoverAmt * 0.13);
      s.holder.scale.setScalar(sc);
      s.haloMat.opacity = s.hoverAmt * 0.58;
    }
  };
  positionRingSlots();

  // Tải và giải mã từng ảnh bất đồng bộ; nếu hộp thoại đã đóng thì hủy ngay, không rò rỉ texture.
  slots.forEach((slot) => {
    void slot.picture.load().then(async (url) => {
      if (disposed) return;
      slot.loadedUrl = url;
      const img = new Image();
      img.src = url;
      await img.decode();
      if (disposed) return;
      const nextTex = trackTex(paintPolaroidFront(img, slot.picture.caption, slot.index));
      const oldTex = slot.frontMat.map;
      slot.frontMat.map = nextTex;
      slot.frontMat.needsUpdate = true;
      if (oldTex) {
        trackedTexs.delete(oldTex);
        oldTex.dispose();
      }
      if (viewerOpen && activeIndex === slot.index) {
        viewerImg.src = url;
      }
      if (calm) renderOnce(0);
    }).catch(() => { /* giữ khung giấy màu kem dự phòng */ });
  });

  // --- Trạng thái xoay vòng, chọn ảnh và phóng xem ---
  let mode: 'photos' | 'keepsakes' = 'photos';
  let viewerOpen = false;
  let activeIndex = 0;
  let ringAngle = 0;
  let targetAngle: number | null = 0;
  let velocity = 0;
  let hoveredSlot = -1;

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
      syncCaptionBar(clamped);
      renderOnce(0);
    } else {
      targetAngle = ringAngle + delta;
      velocity = 0;
      syncCaptionBar(clamped);
    }
    if (openZoom) openViewer(clamped);
  };

  const syncOverlayBars = () => {
    bottomBar.hidden = mode !== 'photos';
    // Giữ nguyên chiều cao hàng đáy để không ép canvas WebGL cấp phát lại bộ đệm khi mở/đóng khung phóng ảnh.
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
  };

  const closeViewer = () => {
    viewerOpen = false;
    viewer.hidden = true;
    syncOverlayBars();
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
      // Gợi mở món đầu tiên chưa xem nếu chưa chọn món nào
      if (!keepsakeGrid.querySelector('.tree3d-keep.on')) {
        const firstUnseen = hookButtons.find((b) => !b.classList.contains('seen'));
        firstUnseen?.focus({ preventScroll: true });
      }
    }
    syncOverlayBars();
    if (calm) renderOnce(0);
  };

  tabPhotos.addEventListener('click', () => setMode('photos'));
  tabKeepsakes.addEventListener('click', () => setMode('keepsakes'));

  // Phím mũi tên chuyển ảnh; Escape đóng khung phóng ảnh trước khi đóng cả hộp thoại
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

  // --- Raycast rê chuột, kéo xoay có quán tính và bấm chọn khung ảnh ---
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const pickSlotAt = (clientX: number, clientY: number): number => {
    const rect = testCanvas.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return -1;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(hitTargets, false);
    if (!hits.length) return -1;
    const idx = hits[0].object.userData.slotIndex;
    return typeof idx === 'number' ? idx : -1;
  };

  let dragging = false;
  let dragPointerId = -1;
  let startY = 0;
  let lastX = 0;
  let lastMoveTime = 0;
  let movedDist = 0;
  let downTime = 0;

  const onPointerDown = (e: PointerEvent) => {
    if (mode !== 'photos' || viewerOpen) return;
    dragging = true;
    dragPointerId = e.pointerId;
    lastX = e.clientX;
    startY = e.clientY;
    movedDist = 0;
    downTime = lastMoveTime = performance.now();
    targetAngle = null;
    velocity = 0;
    try { testCanvas.setPointerCapture(e.pointerId); } catch { /* bỏ qua */ }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (mode !== 'photos' || viewerOpen) return;
    if (dragging && e.pointerId === dragPointerId) {
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dt = Math.max(0.004, (now - lastMoveTime) / 1000);
      movedDist += Math.hypot(dx, e.clientY - startY);
      startY = e.clientY;
      lastX = e.clientX;
      lastMoveTime = now;
      const w = Math.max(240, testCanvas.clientWidth);
      const rad = (dx / w) * 3.4;
      ringAngle += rad;
      velocity = calm ? 0 : clamp(rad / dt, -5.5, 5.5);
      if (calm) {
        ringGroup.rotation.y = ringAngle;
        syncCaptionBar(nearestFrontIndex());
        renderOnce(0);
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      const hit = pickSlotAt(e.clientX, e.clientY);
      if (hit !== hoveredSlot) {
        hoveredSlot = hit;
        testCanvas.style.cursor = hit >= 0 ? 'pointer' : 'grab';
        syncCaptionBar(hit >= 0 ? hit : nearestFrontIndex());
        if (calm) renderOnce(0);
      }
    }
  };

  const endPointer = (e: PointerEvent) => {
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
      }
    }
  };
  const onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && !dragging && hoveredSlot !== -1) {
      hoveredSlot = -1;
      testCanvas.style.cursor = '';
      syncCaptionBar(nearestFrontIndex());
      if (calm) renderOnce(0);
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (mode !== 'photos' || viewerOpen) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 1) return;
    e.preventDefault();
    targetAngle = null;
    const step = clamp(delta * 0.0022, -0.35, 0.35);
    if (calm) {
      ringAngle -= step;
      ringGroup.rotation.y = ringAngle;
      syncCaptionBar(nearestFrontIndex());
      renderOnce(0);
    } else {
      velocity = clamp(velocity - step * 4.2, -4.5, 4.5);
    }
  };

  // --- Căn cỡ khung vẽ và khoảng cách camera theo màn ngang / dọc ---
  const resize = () => {
    if (disposed) return;
    const rect = stageWrap.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    const aspect = w / h;
    activeRadius = aspect < 0.88 ? baseRadius * 0.84 : baseRadius;
    positionRingSlots();

    const halfFovRad = (camera.fov * Math.PI) / 360;
    const tanHalf = Math.tan(halfFovRad);
    const zForH = 2.54 / tanHalf;
    const zForW = (activeRadius + 0.62) / (tanHalf * aspect);
    const camZ = clamp(Math.max(zForH, zForW), 6.4, 10.6);
    const lookY = aspect > 1.2 ? 0.24 : 0.1;

    camera.aspect = aspect;
    camera.position.set(0, 0.32, camZ);
    camera.lookAt(0, lookY, 0);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
  };

  // --- Vòng lặp vẽ 60fps & chế độ tĩnh ?calm ---
  let lastFrontShown = 0;
  const renderOnce = (elapsed: number) => {
    if (disposed) return;
    if (calm) {
      for (const s of slots) s.hoverAmt = hoveredSlot === s.index ? 1 : 0;
      positionRingSlots();
    } else {
      starTopper.rotation.y = elapsed * 0.55;
      const haloScale = 1.05 + Math.sin(elapsed * 2.8) * 0.08;
      starHalo.scale.set(haloScale, haloScale, 1);
      treeGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.04;

      for (const b of bulbSprites) {
        const tw = 0.68 + 0.32 * Math.sin(elapsed * b.speed + b.phase);
        const s = b.base * (0.84 + 0.3 * tw);
        b.sprite.scale.set(s, s, 1);
      }

      const posAttr = sparkGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        const m = sparkMeta[i];
        const y = ((m.y + 1.65 + elapsed * m.vy) % 3.4) - 1.65;
        const a = m.a + elapsed * m.va;
        posAttr.setXYZ(i, Math.cos(a) * m.r, y, Math.sin(a) * m.r);
      }
      posAttr.needsUpdate = true;
    }

    ringGroup.rotation.y = ringAngle;
    renderer.render(scene, camera);
  };

  let rafId = 0;
  let lastTime = performance.now();
  let totalElapsed = 0;

  const loop = (now: number) => {
    if (disposed || calm || document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    totalElapsed += dt;

    if (!dragging && mode === 'photos') {
      if (targetAngle !== null) {
        const diff = targetAngle - ringAngle;
        ringAngle += diff * (1 - Math.exp(-7.5 * dt));
        if (Math.abs(diff) < 0.002) {
          ringAngle = targetAngle;
          targetAngle = null;
        }
      } else {
        const autoBase = -(viewerOpen ? 0.03 : hoveredSlot >= 0 ? 0.025 : 0.16);
        ringAngle += (velocity + autoBase) * dt;
        velocity *= Math.exp(-3.6 * dt);
        if (Math.abs(velocity) < 0.002) velocity = 0;
      }
    }

    const damp = 1 - Math.exp(-10 * dt);
    let hoverChanged = false;
    for (const s of slots) {
      const goal = mode === 'photos' && !viewerOpen && hoveredSlot === s.index ? 1 : 0;
      if (Math.abs(goal - s.hoverAmt) > 0.002) {
        s.hoverAmt += (goal - s.hoverAmt) * damp;
        hoverChanged = true;
      } else if (s.hoverAmt !== goal) {
        s.hoverAmt = goal;
        hoverChanged = true;
      }
    }
    if (hoverChanged) positionRingSlots();

    if (mode === 'photos' && hoveredSlot < 0 && !viewerOpen) {
      const front = nearestFrontIndex();
      if (front !== lastFrontShown) {
        lastFrontShown = front;
        syncCaptionBar(front);
      }
    }

    renderOnce(totalElapsed);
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

  resize();
  renderOnce(0);

  // Gắn sự kiện sau cùng: nếu bước dựng phía trên ném lỗi thì không để lại trình nghe nào trên canvas dùng chung.
  const ac = new AbortController();
  const { signal } = ac;
  testCanvas.addEventListener('pointerdown', onPointerDown, { signal });
  testCanvas.addEventListener('pointermove', onPointerMove, { signal });
  testCanvas.addEventListener('pointerup', endPointer, { signal });
  testCanvas.addEventListener('pointercancel', endPointer, { signal });
  testCanvas.addEventListener('pointerleave', onPointerLeave, { signal });
  testCanvas.addEventListener('wheel', onWheel, { passive: false, signal });
  const ro = new ResizeObserver(() => {
    resize();
    renderOnce(totalElapsed);
  });
  ro.observe(stageWrap);
  document.addEventListener('visibilitychange', onVisibility, { signal });
  dialog.addEventListener('keydown', onKeyDown, { capture: true, signal });
  dialog.addEventListener('cancel', onCancel, { signal });
  startLoop();

  // --- Hàm dọn dẹp tài nguyên GPU/scene khi đóng hộp thoại, giữ lại 1 ngữ cảnh WebGL thu nhỏ 1×1 ---
  return () => {
    if (disposed) return;
    disposed = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    ro.disconnect();
    ac.abort();
    testCanvas.style.cursor = '';

    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material;
      if (mat) {
        const list = Array.isArray(mat) ? mat : [mat];
        for (const m of list) {
          for (const key of Object.keys(m)) {
            const val = (m as unknown as Record<string, unknown>)[key];
            if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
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
  };
}
