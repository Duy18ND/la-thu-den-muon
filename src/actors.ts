/**
 * Vật đứng trong sân khấu. Mỗi vật là con của lớp nó đứng lên, nên trôi cùng lớp đó
 * và bị các lớp phía trước che đúng chỗ. Chỉnh vị trí: chạy `npm run dev`, mở `?edit`.
 */
import type { LayerName } from './art';
import type { SheetId } from './anim';

export interface Place {
  /** Lớp mà vật đứng lên. Đứng trên `scene` thì bị `mid` và `near` che. */
  layer: LayerName;
  /** Điểm CHÂN, theo tỷ lệ ảnh của lớp đó (0..1 từ góc trái trên). */
  u: number;
  v: number;
  /** Chiều cao thân, theo tỷ lệ chiều cao ảnh của lớp đó. */
  h: number;
}

export interface ActorDef {
  id: string;
  scene: number;
  sheet: SheetId;
  /** Nhân màu cho hợp ánh sáng của cảnh. */
  tint?: string;
  /** false thì không có bóng dưới chân (vật đậu trên cành). */
  shadow?: boolean;
  land: Place;
  /** Phòng kỷ niệm trên màn ngang hẹp (iPad nằm ngang), xem SNUG_ASPECT ở room.ts. Thiếu thì dùng land. */
  snug?: Place;
  port: Place;
}

export const ACTORS: ActorDef[] = [
  {
    id: 's2-snowman', scene: 1, sheet: 'snowman', tint: '#eef0fa',
    land: { layer: 'scene', u: 0.33, v: 0.8, h: 0.2 },
    port: { layer: 'scene', u: 0.3, v: 0.69, h: 0.125 },
  },
  {
    // Cú tuyết đậu trên cành thông rừng đêm; bảng hình đã có sẵn đoạn cành nên không cần bóng.
    id: 's3-owl', scene: 2, sheet: 'owl', tint: '#d3dcf2', shadow: false,
    land: { layer: 'mid', u: 0.79, v: 0.44, h: 0.15 },
    port: { layer: 'scene', u: 0.78, v: 0.33, h: 0.08 },
  },
  // Phòng kỷ niệm (cảnh 7). Vùng chạm của các vật này nằm ở room.ts.
  {
    id: 's7-globe', scene: 6, sheet: 'snowglobe', shadow: false,
    land: { layer: 'scene', u: 0.88, v: 0.625, h: 0.13 },
    snug: { layer: 'scene', u: 0.344, v: 0.73, h: 0.13 },
    port: { layer: 'scene', u: 0.315, v: 0.702, h: 0.052 },
  },
  {
    id: 's7-cocoa', scene: 6, sheet: 'cocoa', shadow: false,
    land: { layer: 'scene', u: 0.621, v: 0.632, h: 0.095 },
    port: { layer: 'scene', u: 0.715, v: 0.658, h: 0.046 },
  },
  {
    id: 's7-gramophone', scene: 6, sheet: 'gramophone',
    land: { layer: 'scene', u: 0.895, v: 0.945, h: 0.23 },
    snug: { layer: 'scene', u: 0.8, v: 0.945, h: 0.23 },
    port: { layer: 'scene', u: 0.79, v: 0.893, h: 0.11 },
  },
  {
    id: 's7-trunk', scene: 6, sheet: 'memory-trunk',
    land: { layer: 'scene', u: 0.775, v: 0.968, h: 0.14 },
    snug: { layer: 'scene', u: 0.695, v: 0.968, h: 0.14 },
    port: { layer: 'scene', u: 0.225, v: 0.888, h: 0.07 },
  },
];
