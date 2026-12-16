/**
 * Chế độ ?edit, chỉ có khi chạy `npm run dev` (bản build không chứa file này).
 * Kéo khung để đổi chỗ, lăn chuột trên khung hoặc nút + − để đổi cỡ, nút Lớp để đổi lớp đứng.
 * Chép số trong bảng vào src/actors.ts (vật) hoặc danh sách props trong src/fx.ts (điểm chạm).
 */
import type { Effects } from './fx';
import type { Stage } from './stage';
import type { LayerName } from './art';

interface Item {
  id: string;
  scene: number;
  get(): { layer: LayerName; u: number; v: number; h: number };
  set(v: { layer: LayerName; u: number; v: number; h: number }): void;
  /** Vật neo ở chân, điểm chạm neo ở giữa. */
  foot: boolean;
}

const LAYERS: LayerName[] = ['scene', 'mid', 'near'];
const n3 = (v: number) => Number(v.toFixed(3));

export function startEdit(stage: Stage, effects: Effects, currentScene: () => number) {
  const items = (): Item[] => [
    ...stage.editPlaces().map(({ id, scene, place, reseat }): Item => ({
      id, scene, foot: true, get: () => ({ ...place }), set: (v) => { Object.assign(place, v); reseat(); },
    })),
    ...effects.editProps().map((p): Item => ({ id: p.id, scene: p.scene, foot: false, get: p.get, set: p.set })),
  ];

  const root = document.createElement('nav');
  root.style.cssText = 'position:fixed;inset:0;z-index:50;pointer-events:none;font:12px/1.4 monospace';
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;left:8px;bottom:56px;max-width:calc(100vw - 16px);padding:8px;background:#14202ee6;color:#fff;border-radius:6px;pointer-events:auto;white-space:pre-wrap';
  const info = document.createElement('div');
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:6px;margin-top:6px';
  panel.append(info, bar);
  root.append(panel);
  document.body.append(root);

  let selected = '';
  let pointer = { x: innerWidth / 2, y: innerHeight / 2 };
  const boxes = new Map<string, HTMLButtonElement>();
  const find = (id: string) => items().find((i) => i.id === id);

  /** Phép chiếu là tuyến tính trên mỗi lớp, nên suy ngược từ ba điểm là đủ. */
  const toUV = (scene: number, layer: LayerName, x: number, y: number, side: number) => {
    const base = side < 0.5 ? 0.1 : 0.6;
    const o = stage.locate(scene, layer, base, 0.5);
    const a = stage.locate(scene, layer, base + 0.2, 0.5);
    const b = stage.locate(scene, layer, base, 0.7);
    return { u: base + ((x - o.x) / (a.x - o.x)) * 0.2, v: 0.5 + ((y - o.y) / (b.y - o.y)) * 0.2 };
  };
  const line = (i: Item) => {
    const g = i.get();
    const size = i.foot ? `h: ${n3(g.h)}` : `size: ${Math.round(g.h * 720)}`;
    return `{ layer: '${g.layer}', u: ${n3(g.u)}, v: ${n3(g.v)}, ${size} }`;
  };
  const resize = (id: string, k: number) => {
    const item = find(id);
    if (item) item.set({ ...item.get(), h: item.get().h * k });
  };
  const button = (text: string, run: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = 'padding:6px 10px;font:inherit;background:#fff;color:#14202e;border:0;border-radius:4px';
    b.addEventListener('click', run);
    bar.append(b);
  };
  button('Lớp', () => {
    const item = find(selected);
    if (!item) return;
    const g = item.get();
    const at = stage.locate(item.scene, g.layer, g.u, g.v);
    const px = g.h * at.scale;
    const layer = LAYERS[(LAYERS.indexOf(g.layer) + 1) % LAYERS.length];
    const uv = toUV(item.scene, layer, at.x, at.y, at.x / innerWidth); // giữ nguyên chỗ trên màn hình
    item.set({ layer, ...uv, h: px / stage.locate(item.scene, layer, uv.u, uv.v).scale });
  });
  button('−', () => resize(selected, 1 / 1.04));
  button('+', () => resize(selected, 1.04));
  button('Chép', () => {
    const item = find(selected);
    if (!item) return;
    const text = `${item.id} ${innerWidth < innerHeight ? 'port' : 'land'}: ${line(item)}`;
    console.log(text);
    void navigator.clipboard?.writeText(text);
  });

  const makeBox = (id: string) => {
    const box = document.createElement('button');
    box.type = 'button';
    box.title = id;
    box.dataset.edit = id;
    box.style.cssText = 'position:absolute;padding:0;background:transparent;pointer-events:auto;touch-action:none;cursor:move;border-radius:0';
    let grab: { x: number; y: number } | null = null;
    box.addEventListener('pointerdown', (e) => {
      selected = id;
      const item = find(id)!;
      const g = item.get();
      const at = stage.locate(item.scene, g.layer, g.u, g.v);
      grab = { x: e.clientX - at.x, y: e.clientY - at.y };
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', (e) => {
      const item = find(id);
      if (!grab || !item) return;
      const g = item.get();
      item.set({ ...g, ...toUV(item.scene, g.layer, e.clientX - grab.x, e.clientY - grab.y, g.u) });
    });
    const drop = () => (grab = null);
    box.addEventListener('pointerup', drop);
    box.addEventListener('pointercancel', drop);
    box.addEventListener('wheel', (e) => {
      e.preventDefault();
      e.stopPropagation();
      selected = id;
      resize(id, e.deltaY < 0 ? 1.03 : 1 / 1.03);
    }, { passive: false });
    root.prepend(box);
    boxes.set(id, box);
    return box;
  };

  addEventListener('pointermove', (e) => (pointer = { x: e.clientX, y: e.clientY }));
  const tick = () => {
    const scene = currentScene();
    for (const item of items()) {
      const box = boxes.get(item.id) ?? makeBox(item.id);
      box.hidden = item.scene !== scene;
      if (box.hidden) { box.style.display = 'none'; continue; }
      const g = item.get();
      const at = stage.locate(scene, g.layer, g.u, g.v);
      const h = g.h * at.scale * 720;
      box.style.display = 'block';
      box.style.left = `${at.x - h * 0.4}px`;
      box.style.top = `${item.foot ? at.y - h : at.y - h / 2}px`;
      box.style.width = `${h * 0.8}px`;
      box.style.height = `${h}px`;
      box.style.border = `2px ${item.foot ? 'solid' : 'dashed'} ${item.id === selected ? '#ffd75e' : '#4ad0ff'}`;
    }
    const item = find(selected);
    const under = LAYERS.map((l) => {
      const { u, v } = toUV(scene, l, pointer.x, pointer.y, pointer.x / innerWidth);
      return `${l} ${n3(u)}, ${n3(v)}`;
    }).join(' | ');
    info.textContent = `Cảnh ${scene + 1} · ${innerWidth < innerHeight ? 'dọc (port)' : 'ngang (land)'}\nCon trỏ: ${under}\n${item ? `${item.id}\n${line(item)}` : 'Bấm vào một khung để chọn'}`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
