/** Sân khấu 2.5D: mỗi cảnh 3 lớp ở 3 độ sâu, hai cảnh được trộn bằng một shader chuyển cảnh. */
import * as THREE from 'three';
import { ACTORS, type ActorDef, type Place } from './actors';
import { SHEETS, pickFrame, type Sheet } from './anim';
import { paintLayer, type LayerName } from './art';
import { INTRO_ZOOM_START } from './intro';
import { ROOM, ROOM_SCENE, SNUG_ASPECT, type RoomLayout } from './room';
import { SCENE_COUNT, sceneLocal, type Frame, type Transition } from './story';

THREE.ColorManagement.enabled = false;

const DEPTH: Record<LayerName, number> = { scene: 14, mid: 10, near: 7.5 };
const LAYERS: LayerName[] = ['scene', 'mid', 'near'];
/** Cảnh (đếm từ 0) có tranh dọc 9:16 riêng cho màn hình dựng đứng. */
const PORTRAIT_ART = new Set([0, 1, 2, 3, 4, 5, 6]);
/** Màn hình dựng đứng, cả điện thoại lẫn máy tính bảng. Cỡ máy chỉ quyết định dùng bản nhẹ -m hay bản đủ nét. */
export const isPortrait = () => innerHeight > innerWidth;
/** Điện thoại hoặc máy tính bảng cảm ứng (iPad, tablet): dùng bản nhẹ -m (~7,9 MB VRAM) và giới hạn DPR 1,5. */
export const isCompactDevice = (w = innerWidth, h = innerHeight) =>
  Math.min(w, h) < 700 || (matchMedia('(pointer: coarse)').matches && Math.min(w, h) <= 1024);

/** Canvas 1×1 nhẹ làm texture tạm trước khi ảnh thật tải xong — tránh vẽ 21 canvas 1280×720 lúc mở trang. */
function pixelCanvas(fill?: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  if (fill) {
    const g = c.getContext('2d')!;
    g.fillStyle = fill;
    g.fillRect(0, 0, 1, 1);
  }
  return c;
}
/** Phòng kỷ niệm: tranh dọc trên màn rộng (iPad) bị cắt trên dưới, kéo tranh lên để mốc v này vẫn nằm ở mép dưới, vật trên sàn không rơi ra ngoài. */
const FLOOR_V = 0.93;
const FOV = 45;
const MODE: Record<Transition, number> = { panRight: 1, zoom: 2, tiltUp: 3, panLeft: 4, watercolor: 5, fade: 7, aurora: 8, bloom: 9 };
/** Mở đầu và kết thúc (phong thư): nhánh else cuối của shader, phải lớn hơn mọi số trong MODE. */
const ENVELOPE = 10;

const FRAG = /* glsl */ `
uniform sampler2D tA, tB, tEnv, tStamp;
uniform float uT, uMode, uZoom, uAspect;
uniform vec2 uStampC, uStamp;
uniform vec2 uBloom[5];
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
vec2 mirror(vec2 u){ return 1.0 - abs(1.0 - abs(u)); }
vec4 A(vec2 u){ return texture2D(tA, mirror(u)); }
vec4 B(vec2 u){ return texture2D(tB, mirror(u)); }

void main(){
  vec2 uv = vUv; float t = uT; vec4 col;
  if (uMode < 0.5) col = A(uv);
  else if (uMode < 1.5) { float x = uv.x + t; col = mix(A(vec2(x, uv.y)), B(vec2(x - 1.0, uv.y)), smoothstep(0.94, 1.06, x)); }
  else if (uMode < 2.5) {
    vec2 c = vec2(0.5, 0.32);
    col = mix(A((uv - c) / (1.0 + t*t*6.0) + c), B((uv - 0.5) / mix(1.3, 1.0, t) + 0.5), smoothstep(0.45, 0.9, t));
  }
  else if (uMode < 3.5) {
    // Ngước lên: cảnh mới phủ dần từ trên xuống, cả hai cùng trôi xuống nhẹ.
    float s = 1.0 - t;
    vec2 a = (uv - 0.5) * (1.0 - 0.16*t) + 0.5 + vec2(0.0, 0.08*t);
    vec2 b = (uv - 0.5) * (1.0 - 0.16*s) + 0.5 - vec2(0.0, 0.08*s);
    col = mix(A(a), B(b), smoothstep(1.0 - t*1.5, 1.3 - t*1.5, uv.y));
  }
  else if (uMode < 4.5) { float x = uv.x - t; col = mix(B(vec2(x + 1.0, uv.y)), A(vec2(x, uv.y)), smoothstep(-0.06, 0.06, x)); }
  else if (uMode < 5.5) {
    vec2 c = vec2(0.5, 0.45);
    float n = noise(uv*6.0)*0.65 + noise(uv*19.0)*0.35;
    float m = smoothstep(n - 0.1, n + 0.1, t*1.2 - 0.1);
    col = mix(A((uv - c) / (1.0 + t*2.5) + c), B(uv), m);
    col.rgb = mix(col.rgb, vec3(0.98, 0.93, 0.82), m * (1.0 - m) * 2.2);
  }
  else if (uMode < 7.5) col = mix(A(uv), B(uv), t * t * (3.0 - 2.0 * t));
  else if (uMode < 8.5) {
    // Quét ngang từ trái sang phải; mép quét là dải cực quang xanh lục chuyển tím, gợn theo chiều dọc.
    float n = noise(vec2(uv.y * 4.0, 1.3)) * 0.12 + noise(vec2(uv.y * 13.0, 7.0)) * 0.05;
    float d = uv.x - (t * 1.5 - 0.25 + n);
    float m = 1.0 - smoothstep(-0.015, 0.015, d);
    vec3 a = A((uv - 0.5) / (1.0 + 0.05 * t) + 0.5 + vec2(-0.05 * t, 0.0)).rgb;
    vec3 b = B((uv - 0.5) * mix(0.96, 1.0, t) + 0.5 + vec2(0.04 * (1.0 - t), 0.0)).rgb;
    vec3 aur = mix(vec3(0.25, 1.0, 0.65), vec3(0.62, 0.42, 1.0), smoothstep(0.15, 0.95, uv.y + n * 2.0));
    float band = exp(-pow(d / 0.1, 2.0)) * (0.55 + 0.45 * sin(uv.y * 38.0 + n * 30.0)) * sin(3.14159 * t);
    col = vec4(mix(mix(a, b, m), aur, clamp(band * 0.62, 0.0, 0.62)), 1.0);
  }
  else if (uMode < 9.5) {
    // Nở ra từ năm đèn lồng: tranh mới hiện trong các vòng tròn lớn dần, viền vòng là ánh đèn vàng.
    float r = t * 1.6;
    float inside = 0.0, ring = 0.0;
    for (int i = 0; i < 5; i++) {
      float d = length((uv - uBloom[i]) * vec2(uAspect, 1.0));
      inside = max(inside, 1.0 - smoothstep(r - 0.05, r, d));
      ring = max(ring, exp(-pow((d - r) / 0.045, 2.0)));
    }
    vec3 a = A((uv - 0.5) / (1.0 + 0.1 * t) + 0.5).rgb;
    vec3 b = B((uv - 0.5) * mix(0.93, 1.0, t) + 0.5).rgb;
    col = vec4(mix(a, b, inside) + vec3(1.0, 0.78, 0.4) * ring * 0.55 * (1.0 - t), 1.0);
  }
  else {
    // uT: 0 = nhìn cả phong thư, 1 = đã chui hẳn vào con tem
    float end = 1.0 / uZoom;
    float size = pow(end, t);
    vec2 center = uStampC + (0.5 - uStampC) * (size - end) / (1.0 - end);
    vec2 e = center + (uv - 0.5) * size;
    vec2 q = (e - (uStampC - uStamp * 0.5)) / uStamp;
    col = (q.x >= 0.0 && q.x <= 1.0 && q.y >= 0.0 && q.y <= 1.0) ? texture2D(tStamp, q) : texture2D(tEnv, e);
    col = mix(col, texture2D(tA, uv), smoothstep(0.65, 0.97, t));
  }
  gl_FragColor = vec4(col.rgb, 1.0);
}`;

/** Vẽ ảnh phủ kín khung, giữ tỉ lệ, cắt phần thừa; tranh dọc lấy phần hơi thấp hơn giữa vì nhà cửa nằm ở đó. */
function cover(g: CanvasRenderingContext2D, src: HTMLImageElement | HTMLCanvasElement, w: number, h: number) {
  const iw = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const ih = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  const k = Math.max(w / iw, h / ih);
  g.drawImage(src, (w - iw * k) / 2, (h - ih * k) * (ih > iw ? 0.6 : 0.5), iw * k, ih * k);
}

/** side: nửa trái (-1) hoặc phải (+1) của lớp giữa/gần, neo vào mép màn hình; 0 là lớp nguyên khung. */
interface Entry { mesh: THREE.Mesh; depth: number; side: -1 | 0 | 1; sceneIndex: number; box?: Box; baseX?: number }
/** Vùng có hình của một nửa ảnh, tính theo tỷ lệ bề ngang cả ảnh. */
interface Box { width: number; tall: boolean }

/** Đường cong cubic-bezier(x1, y1, x2, y2) như CSS, tìm t bằng chia đôi. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(mid, x1, x2) < x) lo = mid; else hi = mid;
    }
    return at((lo + hi) / 2, y1, y2);
  };
}
const ZOOM_IN = bezier(0.65, 0, 0.35, 1);
/** Mỗi lần chuyển cảnh một đường cong riêng (theo cảnh đi). */
const MOVE_EASE = [
  bezier(0.45, 0, 0.2, 1), // 1→2 lá thư bay xuyên: vào chậm, lướt nhanh, dừng mềm
  bezier(0.55, 0, 0.25, 1), // 2→3 zoom
  bezier(0.3, 0, 0.2, 1), // 3→4 ngước lên: bắt đầu nhẹ, kéo dài
  bezier(0.4, 0, 0.2, 1), // 4→5 quét cực quang
  bezier(0.4, 0, 0.2, 1), // 5→6 nở ra: các vòng tròn lớn dần rồi chạm nhau
  bezier(0.7, 0, 0.3, 1), // 6→7 chui qua cửa: dồn lực ở giữa
];

/** Một vật trong sân khấu: `node` đặt đúng điểm chân, bên trong là bóng chân và hình. */
interface Actor {
  def: ActorDef;
  sheet: Sheet;
  node: THREE.Object3D;
  body: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  frame: number;
  hover: boolean;
  tapAt: number;
}

/** Bóng chân dùng chung cho mọi vật: một vệt lam xám nhạt dần ra mép. */
function shadowCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const fade = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, 'rgba(62,78,118,0.5)');
  fade.addColorStop(0.55, 'rgba(62,78,118,0.28)');
  fade.addColorStop(1, 'rgba(62,78,118,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function contentBox(img: HTMLImageElement, side: -1 | 1): Box {
  const W = 64, H = 36;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, W, H);
  const data = g.getImageData(side < 0 ? 0 : W / 2, 0, W / 2, H).data;
  let reach = 0, top = H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) {
    if (data[(y * (W / 2) + x) * 4 + 3] < 128) continue;
    reach = Math.max(reach, side < 0 ? x + 1 : W / 2 - x);
    top = Math.min(top, y);
  }
  return { width: Math.max(reach / W, 0.08), tall: top <= 1 };
}

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  private scenes: THREE.Scene[] = [];
  private meshes: Entry[] = [];
  private layerEntries = new Map<string, Entry[]>();
  private sideMeshes: Entry[][] = Array.from({ length: SCENE_COUNT }, () => []);
  private near: number[] = [];
  private actors: Actor[] = [];
  /** Điểm nở của cú chuyển 5→6 (uv màn hình, gốc ở dưới trái): vị trí năm đèn lồng, do lớp hiệu ứng báo. */
  private bloomUV: [number, number][] = Array.from({ length: 5 }, (_, i) => [0.14 + i * 0.18, 0.8]);
  setBloom(points: [number, number][]) {
    this.bloomUV = points;
  }
  private sheets = new Map<string, THREE.Texture>();
  private blankBg = this.texture(pixelCanvas('#16213a'));
  private blankEmpty = this.texture(pixelCanvas());
  private shadowTexture = this.texture(shadowCanvas());
  private readonly projVec = new THREE.Vector3();
  private camState = { index: -1, p: Number.NaN, pointerX: Number.NaN, calm: false, aspect: 0 };
  /** Góc nhìn của khung hình vừa vẽ, để lớp hiệu ứng hỏi vị trí vật. */
  private view = { p: 0, pointerX: 0, calm: false };
  /** Cảnh cần có ảnh thật (tải lần lượt từng cảnh, không tải hết một lượt). */
  private wanted = 1;
  private loading = false;
  private loadedScenes = new Set<number>();
  private resolveFirst = () => {};
  /** Xong khi ảnh thật của cảnh 1 đã tải (hoặc đã thử xong). */
  readonly firstReady = new Promise<void>((resolve) => { this.resolveFirst = resolve; });
  /** Ảnh đã tải, chờ đẩy lên card đồ hoạ từng cái một mỗi khung hình để khỏi giật. */
  private uploads: { map: THREE.Texture; scene: number }[] = [];
  private rtA = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false });
  private rtB = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false });
  private quad = new THREE.Scene();
  private ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private envTexture: THREE.CanvasTexture;
  private art: Partial<Record<LayerName, HTMLCanvasElement | HTMLImageElement>>[] = [];
  private stampCanvas = document.createElement('canvas');
  private stampTexture: THREE.CanvasTexture;
  private stampIndex = -1;
  private stampW = 0.4;
  private size = { w: 1, h: 1 };
  private material: THREE.ShaderMaterial;

  constructor(canvas: HTMLCanvasElement, envelope: HTMLCanvasElement, stampC: [number, number], stampW: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.envTexture = this.texture(envelope);
    this.stampW = stampW;
    const compact = isCompactDevice();
    this.stampCanvas.width = compact ? 960 : 1280;
    this.stampCanvas.height = compact ? 540 : 720;
    this.stampTexture = this.texture(this.stampCanvas);
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tA: { value: this.rtA.texture }, tB: { value: this.rtB.texture }, tEnv: { value: this.envTexture },
        tStamp: { value: this.stampTexture }, uT: { value: 0 }, uMode: { value: 0 }, uZoom: { value: 4 },
        uStampC: { value: new THREE.Vector2(...stampC) }, uStamp: { value: new THREE.Vector2(stampW, stampW) },
        uAspect: { value: 1 }, uBloom: { value: Array.from({ length: 5 }, () => new THREE.Vector2(0.5, 0.8)) },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: FRAG,
      depthTest: false,
    });
    this.quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
    for (let i = 0; i < SCENE_COUNT; i++) this.scenes.push(this.build(i));
    for (const def of ACTORS) this.actors.push(this.buildActor(def));
    this.pump();
  }

  private texture(source: HTMLCanvasElement | HTMLImageElement): THREE.CanvasTexture {
    const t = new THREE.CanvasTexture(source as HTMLCanvasElement);
    t.colorSpace = THREE.NoColorSpace;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    return t;
  }

  private isSharedBlank(map: THREE.Texture | null): boolean {
    return map === this.blankBg || map === this.blankEmpty;
  }

  private registerEntry(entry: Entry) {
    this.meshes.push(entry);
    const key = `${entry.sceneIndex}:${entry.depth}`;
    const list = this.layerEntries.get(key);
    if (list) list.push(entry);
    else this.layerEntries.set(key, [entry]);
    if (entry.side) this.sideMeshes[entry.sceneIndex].push(entry);
  }

  private build(index: number): THREE.Scene {
    const scene = new THREE.Scene();
    this.art[index] = {};
    LAYERS.forEach((layer, order) => {
      const material = new THREE.MeshBasicMaterial({
        map: layer === 'scene' ? this.blankBg : this.blankEmpty,
        transparent: layer !== 'scene',
        depthTest: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), material);
      mesh.renderOrder = order;
      mesh.position.z = -DEPTH[layer];
      scene.add(mesh);
      this.registerEntry({ mesh, depth: DEPTH[layer], side: 0, sceneIndex: index });
    });
    return scene;
  }

  /** Tải ảnh thật lần lượt từng cảnh: xong cảnh này mới tới cảnh sau, chỉ tới cảnh `wanted`. */
  private pump() {
    if (this.loading) return;
    let index = 0;
    while (index < SCENE_COUNT && this.loadedScenes.has(index)) index++;
    if (index >= SCENE_COUNT || index > this.wanted) return;
    this.loadedScenes.add(index);
    this.loading = true;
    let pending = LAYERS.length;
    const done = () => {
      if (--pending > 0) return;
      if (index === 0) this.resolveFirst();
      this.loadSheets(index);
      this.loading = false;
      this.pump();
    };
    const layers = this.scenes[index].children as THREE.Mesh[];
    LAYERS.forEach((layer, i) => this.loadRealArt(index, layer, layers[i].material as THREE.MeshBasicMaterial, done));
  }

  /** Báo cho sân khấu biết người xem đang ở cảnh nào: tải trước hai cảnh phía sau, nạp sẵn hai bên lên card đồ hoạ. */
  private want(current: number) {
    this.wanted = Math.max(this.wanted, Math.min(SCENE_COUNT - 1, current + 2));
    this.pump();
  }

  private buildActor(def: ActorDef): Actor {
    const sheet: Sheet = SHEETS[def.sheet];
    const node = new THREE.Object3D();
    node.visible = false; // hiện khi bảng hình đã tải xong
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.shadowTexture, transparent: true, depthTest: false }),
    );
    // Ảnh nhân sẵn alpha nên phải trộn kiểu One / OneMinusSrcAlpha, viền không bị sẫm.
    const body = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: def.tint ?? '#ffffff', transparent: true, depthTest: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    body.geometry.translate(0, sheet.foot - 0.5, 0); // gốc toạ độ nằm ở chân
    node.add(shadow, body);
    const actor: Actor = { def, sheet, node, body, shadow, frame: -1, hover: false, tapAt: -1e9 };
    this.setFrame(actor, 0);
    return actor;
  }

  private setFrame(actor: Actor, frame: number) {
    if (actor.frame === frame) return;
    actor.frame = frame;
    const { cols, rows } = actor.sheet;
    const x = (frame % cols) / cols;
    const y = 1 - (Math.floor(frame / cols) + 1) / rows;
    const uv = actor.body.geometry.attributes.uv;
    uv.setXY(0, x, y + 1 / rows);
    uv.setXY(1, x + 1 / cols, y + 1 / rows);
    uv.setXY(2, x, y);
    uv.setXY(3, x + 1 / cols, y);
    uv.needsUpdate = true;
  }

  /** Tải bảng hình của các vật trong một cảnh, sau khi ảnh cảnh đó đã xong. */
  private loadSheets(index: number) {
    for (const actor of this.actors) {
      if (actor.def.scene !== index) continue;
      const show = (map: THREE.Texture) => {
        actor.body.material.map = map;
        actor.body.material.needsUpdate = true;
        this.seat(actor);
        actor.node.visible = true;
        if (Math.abs(index - (this.near[0] ?? 0)) <= 1) this.warm(index);
      };
      const cached = this.sheets.get(actor.sheet.src);
      if (cached) { show(cached); continue; }
      const img = new Image();
      img.onload = () => {
        const map = this.texture(img);
        map.premultiplyAlpha = true;
        this.sheets.set(actor.sheet.src, map);
        show(map);
      };
      img.src = actor.sheet.src;
    }
  }

  /** Tấm ảnh chứa điểm u của một lớp (lớp giữa/gần bị chia hai nửa). */
  private entryAt(index: number, layer: LayerName, u: number): Entry {
    const list = this.layerEntries.get(`${index}:${DEPTH[layer]}`)!;
    if (list.length === 1) return list[0];
    const wantSide = u < 0.5 ? -1 : 1;
    return list[0].side === wantSide ? list[0] : list[1] ?? list[0];
  }

  /** Toạ độ (u, v) của ảnh đổi sang toạ độ riêng của tấm ảnh chứa nó. */
  private localPoint(entry: Entry, u: number, v: number): [number, number] {
    return [(u - 0.5 - entry.side * 0.25) * 16, (0.5 - v) * 9];
  }

  private placeOf(def: ActorDef): Place {
    if (this.portraitArt(def.scene)) return def.port;
    return (this.camera.aspect < SNUG_ASPECT && def.snug) || def.land;
  }

  /** Cách sắp phòng kỷ niệm đang dùng: dọc, ngang, hay ngang hẹp. */
  get room(): RoomLayout {
    if (this.portraitArt(ROOM_SCENE)) return ROOM.port;
    return this.camera.aspect < SNUG_ASPECT ? ROOM.snug : ROOM.land;
  }

  /** Đặt vật lên lớp của nó theo bố cục ngang hoặc dọc hiện tại. */
  private seat(actor: Actor) {
    const place = this.placeOf(actor.def);
    const entry = this.entryAt(actor.def.scene, place.layer, place.u);
    const cell = (place.h * 9) / actor.sheet.body;
    entry.mesh.add(actor.node);
    actor.node.position.set(...this.localPoint(entry, place.u, place.v), 0);
    // Lớp tranh dọc 9:16 là lưới 16:9 bị ép ngang (scale.x nhỏ hơn scale.y): bù lại để vật không bị gầy đi.
    const squeeze = entry.mesh.scale.x / entry.mesh.scale.y;
    actor.body.scale.set((cell * actor.sheet.aspect) / squeeze, cell, 1);
    actor.shadow.visible = actor.def.shadow !== false;
    const wide = place.h * 9 * 0.78;
    actor.shadow.scale.set(wide / squeeze, wide * 0.24, 1);
    // Vật đứng thấp hơn (gần hơn) thì vẽ sau.
    const order = entry.mesh.renderOrder + 0.4 + place.v * 0.1;
    actor.shadow.renderOrder = order;
    actor.body.renderOrder = order + 0.2;
  }

  private animate(index: number, p: number, calm: boolean) {
    const time = performance.now() / 1000;
    const local = sceneLocal(index, p);
    this.actors.forEach((a, i) => {
      if (a.def.scene !== index || !a.node.visible) return;
      this.setFrame(a, pickFrame(a.sheet, { time: time + i * 1.7, local, hover: a.hover, tapAge: time - a.tapAt, calm }));
      a.body.rotation.z = calm ? 0 : Math.sin(time * 1.5 + i * 2) * 0.012;
      const lifted = a.sheet.air?.includes(a.frame) ?? false;
      a.shadow.material.opacity = lifted ? 0.55 : 1;
    });
  }

  /** on = false: dừng ngay đoạn diễn đang chạy. */
  tapActor(id: string, on = true) {
    const actor = this.actors.find((a) => a.def.id === id);
    if (actor) actor.tapAt = on ? performance.now() / 1000 : -1e9;
  }

  /** Vẽ một cảnh thu nhỏ (cho giấc mơ của Bông), cắt vừa khung w × h. */
  thumbnail(index: number, w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    const real = this.art[index].scene instanceof HTMLImageElement;
    for (const layer of LAYERS) {
      let src = this.art[index][layer];
      if (!src && !real) src = this.art[index][layer] = paintLayer(index, layer);
      if (src && (!real || src instanceof HTMLImageElement)) cover(g, src, w, h);
    }
    return c;
  }

  hoverActor(id: string, on: boolean) {
    const actor = this.actors.find((a) => a.def.id === id);
    if (actor) actor.hover = on;
  }

  /** Điểm chân và chiều cao của vật trên màn hình (px), null khi hình chưa tải xong. */
  actorBox(id: string): { x: number; y: number; h: number } | null {
    const actor = this.actors.find((a) => a.def.id === id);
    if (!actor?.node.visible) return null;
    const place = this.placeOf(actor.def);
    const at = this.locate(actor.def.scene, place.layer, place.u, place.v);
    return { x: at.x, y: at.y, h: place.h * at.scale * 720 };
  }

  /** Cho chế độ ?edit: các vật với vị trí đang dùng, sửa xong gọi reseat(). */
  editPlaces() {
    return this.actors.map((a) => ({ id: a.def.id, scene: a.def.scene, place: this.placeOf(a.def), reseat: () => this.seat(a) }));
  }

  /** Cảnh này đang dùng tranh dọc 9:16 (lớp hiệu ứng hỏi để đổi toạ độ). */
  portraitArt(index: number): boolean {
    return this.portrait && PORTRAIT_ART.has(index);
  }

  private portrait = isPortrait();
  /** Tranh đã tải theo kiểu dọc hay ngang; xoay máy làm kiểu này đổi thì phải tải lại trang. */
  get portraitMode() {
    return this.portrait;
  }

  private warm(index: number) {
    if (index < 0 || index >= SCENE_COUNT) return;
    for (const child of this.scenes[index].children) {
      const map = ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).map;
      if (map && map.image instanceof HTMLImageElement && !this.uploads.some((u) => u.map === map)) this.uploads.push({ map, scene: index });
    }
    for (const actor of this.actors) {
      const map = actor.body.material.map;
      if (actor.def.scene === index && map && !this.uploads.some((u) => u.map === map)) this.uploads.push({ map, scene: index });
    }
  }

  /** Có ảnh thật thì thay tranh tạm, không có thì giữ nguyên. Điện thoại và máy tính bảng dùng bản nhẹ đuôi -m. */
  private loadRealArt(index: number, layer: LayerName, material: THREE.MeshBasicMaterial, done: () => void) {
    if (index === ROOM_SCENE && layer !== 'scene') return done(); // phòng kỷ niệm chỉ có một lớp nền
    const base = `assets/s${index + 1}-${layer}`;
    const wide = layer === 'scene' ? `${base}-16x9` : base;
    const compact = isCompactDevice();
    // Máy tính vẫn dự phòng bản -m (~160 KB) nếu ảnh gốc 2K bị rớt mạng, tránh rơi về tranh tạm bằng code.
    const queue = compact ? [`${wide}-m.webp`, `${wide}.webp`] : [`${wide}.webp`, `${wide}-m.webp`];
    // Màn dọc: cảnh nền dùng tranh 9:16, lớp giữa/gần (vẽ cho 16:9) bỏ đi vì tranh dọc đã có tiền cảnh riêng.
    if (this.portraitArt(index)) {
      if (layer !== 'scene') return done();
      queue.unshift(...(compact ? [] : [`${base}-9x16.webp`]), `${base}-9x16-m.webp`);
    }
    const loadUrl = (url: string, retried: boolean) => {
      const img = new Image();
      img.onload = () => {
        const apply = () => {
          if (!this.isSharedBlank(material.map)) material.map?.dispose();
          material.map = this.texture(img);
          material.needsUpdate = true;
          this.art[index][layer] = img;
          this.stampIndex = -1;
          const entry = this.meshes.find((m) => m.mesh.material === material)!;
          entry.mesh.userData.aspect = img.naturalWidth / img.naturalHeight;
          entry.mesh.userData.real = true;
          if (layer !== 'scene') this.split(entry, img);
          this.fit(entry);
          this.hidePlaceholders(index);
          if (Math.abs(index - (this.near[0] ?? 0)) <= 1) this.uploads.push({ map: material.map, scene: index });
          done();
        };
        // Giải mã WebP ngoài luồng chính trước khi đẩy lên WebGL để tránh khựng khung hình khi lướt.
        if (typeof img.decode === 'function') void img.decode().catch(() => {}).then(apply);
        else apply();
      };
      img.onerror = () => {
        // Mạng hoặc CDN chập chờn: thử lại một lần sau 700ms trước khi chuyển sang bản dự phòng.
        if (!retried) {
          window.setTimeout(() => loadUrl(url, true), 700);
          return;
        }
        next();
      };
      img.src = retried ? `${url}${url.includes('?') ? '&' : '?'}r=1` : url;
    };
    const next = () => {
      const url = queue.shift();
      if (!url) {
        // Chỉ vẽ tranh tạm bằng code khi thật sự thiếu file ảnh thật.
        const fallback = (this.art[index][layer] ??= paintLayer(index, layer));
        if (!this.isSharedBlank(material.map)) material.map?.dispose();
        material.map = this.texture(fallback);
        material.needsUpdate = true;
        return done();
      }
      loadUrl(url, false);
    };
    next();
  }

  /** Chia lớp giữa/gần thành hai nửa để màn hình dọc vẫn thấy hình ở hai mép. */
  private split(entry: Entry, img: HTMLImageElement) {
    const half = (side: -1 | 1) => {
      const geometry = new THREE.PlaneGeometry(8, 9);
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (side < 0 ? 0 : 0.5));
      return geometry;
    };
    const other = new THREE.Mesh(half(1), entry.mesh.material);
    other.renderOrder = entry.mesh.renderOrder;
    other.position.z = entry.mesh.position.z;
    other.userData = { ...entry.mesh.userData };
    entry.mesh.geometry.dispose();
    entry.mesh.geometry = half(-1);
    entry.side = -1;
    entry.box = contentBox(img, -1);
    this.sideMeshes[entry.sceneIndex].push(entry);
    entry.mesh.parent!.add(other);
    const right: Entry = { mesh: other, depth: entry.depth, side: 1, sceneIndex: entry.sceneIndex, box: contentBox(img, 1) };
    this.registerEntry(right);
    this.fit(right);
  }

  /** Cảnh đã có nền thật thì không để tranh tạm đè lên. */
  private hidePlaceholders(index: number) {
    const layers = this.scenes[index].children;
    const hasRealScene = layers.some((m) => m.renderOrder === 0 && m.userData.real);
    for (const mesh of layers) mesh.visible = !hasRealScene || Boolean(mesh.userData.real);
  }

  private fit(entry: Entry) {
    const { mesh, depth, side, box, sceneIndex } = entry;
    const viewH = 2 * depth * Math.tan((FOV * Math.PI) / 360);
    const viewW = viewH * this.camera.aspect;
    const aspect: number = mesh.userData.aspect ?? 16 / 9;
    // Phòng kỷ niệm dùng độ phóng gọn hơn để thấy trọn cây thông, cửa sổ và các vật trên sàn.
    const margin = sceneIndex === ROOM_SCENE ? (this.portraitArt(sceneIndex) ? 1.03 : 1.055) : 1.14;
    const k = Math.max(viewW / (9 * aspect), viewH / 9) * margin;
    mesh.scale.set((9 * aspect * k) / 16, k, 1);
    if (sceneIndex === ROOM_SCENE && this.portraitArt(sceneIndex)) mesh.position.y = Math.min((9 * k - viewH) / 2, Math.max(0, (FLOOR_V - 0.5) * 9 * k - viewH / 2));
    if (!side || !box) return;

    let height = 9 * k;
    const portrait = this.camera.aspect < 1;
    if (portrait) height = box.tall ? viewH * 1.12 : Math.min((viewW * 0.46) / (box.width * aspect), viewH * 1.1);
    const width = height * aspect;
    let x = (side * width) / 4;
    if (portrait) {
      // Thân cây cao kín khung: chỉ cho lấn vào 20% màn hình. Vật thấp: tựa vào góc dưới.
      // outer: mép ngoài của ảnh, tính từ tâm màn hình.
      const outer = box.tall ? viewW * 0.3 + box.width * width : viewW * 0.52;
      x = side * (outer - width / 4);
      mesh.position.y = box.tall ? 0 : -viewH / 2 + height / 2 - height * 0.02;
    } else {
      mesh.position.y = 0;
    }
    entry.baseX = x;
    mesh.position.x = x;
    mesh.scale.set(width / 16, height / 9, 1);
  }

  resize(w: number, h: number) {
    const dpr = Math.min(devicePixelRatio, isCompactDevice(w, h) ? 1.5 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.rtA.setSize(Math.round(w * dpr), Math.round(h * dpr));
    this.rtB.setSize(Math.round(w * dpr), Math.round(h * dpr));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.camState.index = -1;
    this.meshes.forEach((m) => this.fit(m));
    this.actors.forEach((a) => this.seat(a));
    this.size = { w, h };
    this.layoutStamp();
  }

  /** Con tem giữ tỷ lệ 16:9; hệ số phóng đưa tranh trong tem về đúng cỡ cảnh đang chạy. */
  private layoutStamp() {
    const { w, h } = this.size;
    const height = (this.stampW * w * 9) / 16;
    this.material.uniforms.uStamp.value.set(this.stampW, height / h);
    this.material.uniforms.uZoom.value = (Math.max(w / (16 / 9), h) * 1.16) / height;
  }

  private useStamp(index: number) {
    if (this.stampIndex === index) return;
    this.stampIndex = index;
    const g = this.stampCanvas.getContext('2d')!;
    const sw = this.stampCanvas.width;
    const sh = this.stampCanvas.height;
    const hasRealScene = this.art[index].scene instanceof HTMLImageElement;
    for (const layer of LAYERS) {
      let src = this.art[index][layer];
      if (!src && !hasRealScene) src = this.art[index][layer] = paintLayer(index, layer);
      if (!src || (hasRealScene && !(src instanceof HTMLImageElement))) continue;
      cover(g, src, sw, sh);
    }
    this.stampTexture.needsUpdate = true;
  }

  setEnvelope(source: HTMLCanvasElement, stampC: [number, number], stampW: number) {
    this.envTexture.dispose();
    this.envTexture = this.texture(source);
    this.material.uniforms.tEnv.value = this.envTexture;
    this.material.uniforms.uStampC.value.set(...stampC);
    this.stampW = stampW;
    this.layoutStamp();
  }

  private positionCamera(index: number, p: number, pointerX: number, calm: boolean) {
    const c = this.camState;
    if (c.index === index && c.p === p && c.pointerX === pointerX && c.calm === calm && c.aspect === this.camera.aspect) return;
    c.index = index; c.p = p; c.pointerX = pointerX; c.calm = calm; c.aspect = this.camera.aspect;
    const local = sceneLocal(index, p);
    const last = SCENE_COUNT - 1;
    const narrow = this.portraitArt(index) ? 0.55 : 1; // tranh dọc chỉ rộng hơn màn khoảng 28%, lia ít thôi để không lộ mép
    const pan = calm ? 0 : index === 0 ? local * 0.5 : index === last ? (local - 1) * 0.25 : local - 0.5;
    const dolly = calm ? 0 : index === last ? 0 : local;
    const wide = Math.max(0, 1 - this.camera.aspect);
    // Trên màn siêu ngang (>16:9), hạ nhẹ góc máy ở Cảnh 6–7 để luôn nhìn trọn thảm cửa và tấm thảm dệt lò sưởi.
    const extraWide = Math.max(0, this.camera.aspect - 16 / 9);
    const camY = index === last ? -Math.min(0.85, extraWide * 1.35) : index === last - 1 ? -Math.min(0.4, extraWide * 0.65) : 0;
    this.camera.position.set(pan * (0.7 + wide * 2.2) * narrow + pointerX * (index === last ? 0.14 : 0.25), camY, -dolly * 0.6);
    this.camera.updateMatrixWorld();
  }

  /** Chiếu tọa độ chuẩn (u, v) trên tranh nền cảnh `index` (0..1 từ trái-trên) sang toạ độ pixel màn hình. */
  project(index: number, u: number, v: number, p: number, pointerX: number, calm: boolean, layer: LayerName = 'scene'): { x: number; y: number; scale: number } {
    this.positionCamera(index, p, pointerX, calm);
    const entry = this.entryAt(index, layer, u);
    const { mesh } = entry;
    const [lx, ly] = this.localPoint(entry, u, v);
    const vec = this.projVec.set(this.meshX(entry) + lx * mesh.scale.x, mesh.position.y + ly * mesh.scale.y, mesh.position.z);
    vec.project(this.camera);
    const dist = Math.abs(mesh.position.z - this.camera.position.z);
    const viewH = 2 * dist * Math.tan((FOV * Math.PI) / 360);
    return {
      x: (vec.x * 0.5 + 0.5) * this.size.w,
      y: (-vec.y * 0.5 + 0.5) * this.size.h,
      scale: ((9 * mesh.scale.y) / viewH) * (this.size.h / 720),
    };
  }

  /** Như project() nhưng dùng góc nhìn của khung hình vừa vẽ. */
  locate(index: number, layer: LayerName, u: number, v: number) {
    return this.project(index, u, v, this.view.p, this.view.pointerX, this.view.calm, layer);
  }

  /** Màn dọc: hai góc đi theo camera để không trôi ra khỏi khung khi lia. */
  private meshX(entry: Entry): number {
    if (!entry.side || entry.baseX === undefined) return entry.mesh.position.x;
    return entry.baseX + this.camera.position.x * (this.camera.aspect < 1 ? 0.85 : 0);
  }

  private shoot(index: number, p: number, target: THREE.WebGLRenderTarget | null, pointerX: number, calm: boolean) {
    this.positionCamera(index, p, pointerX, calm);
    for (const m of this.sideMeshes[index]) m.mesh.position.x = this.meshX(m);
    this.animate(index, p, calm);
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scenes[index], this.camera);
  }

  /** Giải phóng bộ nhớ card đồ hoạ của các cảnh ở xa; lúc cần sẽ tự nạp lại. */
  private release(current: number) {
    if (this.near[0] === current) return;
    this.near = [current];
    this.warm(current - 1);
    this.warm(current + 1);
    const keepRange = isCompactDevice() ? 1 : 2;
    this.scenes.forEach((scene, i) => {
      if (Math.abs(i - current) <= keepRange) return;
      for (const child of scene.children) {
        const map = ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).map;
        if (map && !this.isSharedBlank(map)) map.dispose();
      }
    });
    const used = new Set(this.actors.filter((a) => Math.abs(a.def.scene - current) <= keepRange).map((a) => a.sheet.src));
    for (const [src, map] of this.sheets) if (!used.has(src)) map.dispose();
  }

  render(frame: Frame, p: number, pointerX: number, calm: boolean) {
    const u = this.material.uniforms;
    this.view = { p, pointerX, calm };
    this.release(frame.a);
    this.want(frame.kind === 'move' ? frame.b : frame.a);
    // Mỗi khung hình đẩy một ảnh lên card đồ hoạ; bỏ qua ảnh của cảnh đã ở xa.
    let upload = this.uploads.shift();
    while (upload && Math.abs(upload.scene - frame.a) > 1) upload = this.uploads.shift();
    if (upload) this.renderer.initTexture(upload.map);
    // Khi đang đứng trong một cảnh (hold), vẽ thẳng ra màn hình — bỏ qua rtA và bước vẽ quad thừa (giảm 50% tải GPU).
    if (frame.kind === 'hold') {
      this.shoot(frame.a, p, null, pointerX, calm);
      return;
    }
    const envelope = frame.kind === 'intro' || frame.kind === 'outro';
    if (envelope) this.useStamp(frame.a);
    this.shoot(frame.a, p, this.rtA, envelope ? 0 : pointerX, calm);
    const ease = (t: number) => t * t * (3 - 2 * t);
    if (frame.kind === 'move') {
      this.shoot(frame.b, p, this.rtB, pointerX, calm);
      u.uMode.value = calm ? MODE.fade : MODE[frame.mode];
      u.uT.value = calm ? frame.t : (MOVE_EASE[frame.a] ?? ease)(frame.t);
      if (!calm && frame.mode === 'bloom') u.uBloom.value.forEach((v: THREE.Vector2, i: number) => v.set(this.bloomUV[i][0], this.bloomUV[i][1]));
      u.uAspect.value = this.size.w / this.size.h;
    } else if (frame.kind === 'intro') {
      u.uMode.value = ENVELOPE;
      u.uT.value = ZOOM_IN((frame.t - INTRO_ZOOM_START) / (1 - INTRO_ZOOM_START));
    } else {
      u.uMode.value = ENVELOPE;
      u.uT.value = 1 - ease(Math.min(1, frame.t / 0.85));
    }
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quad, this.ortho);
  }
}
