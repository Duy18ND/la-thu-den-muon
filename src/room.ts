/**
 * Phòng kỷ niệm (cảnh 7): vị trí mọi thứ trong hai bức tranh, ngang 16:9 và dọc 9:16.
 * u, v theo tỉ lệ tranh từ góc trái trên. w, h theo BỀ CAO tranh, nên hình không méo khi đổi tranh.
 * Vật đứng (quả cầu, máy hát, rương, cacao) khai báo chỗ đứng ở actors.ts, ở đây chỉ có vùng chạm.
 */
export const ROOM_SCENE = 6;

export type SpotId = 'tree' | 'line' | 'stocking' | 'globe' | 'gramophone' | 'cocoa' | 'trunk' | 'cat' | 'letter';
interface Area { u: number; v: number; w: number; h: number }
type Point = [u: number, v: number];

export interface RoomLayout {
  /** Chân ngọn lửa và chiều cao lửa. */
  fire: { u: number; v: number; h: number };
  /** Bốn góc phần kính cửa sổ: trái trên, phải trên, phải dưới, trái dưới. */
  glass: [Point, Point, Point, Point];
  /** Đỉnh cây (tranh dọc không có sao). */
  star: Point | null;
  bulbs: Point[];
  cat: { u: number; v: number; size: number };
  letter: { u: number; v: number };
  /** Dây ảnh: giữa dây, mép trên của dây, bề cao một ô của bảng polaroid-line. */
  line: { u: number; v: number; cell: number };
  spots: Record<SpotId, Area>;
}

const LAND: RoomLayout = {
  fire: { u: 0.497, v: 0.655, h: 0.17 },
  glass: [[0.795, 0.15], [0.935, 0.06], [0.955, 0.635], [0.795, 0.575]],
  star: [0.191, 0.08],
  bulbs: [
    [0.206, 0.272], [0.158, 0.258], [0.215, 0.329], [0.147, 0.315], [0.127, 0.416], [0.25, 0.459], [0.134, 0.491], [0.211, 0.482],
    [0.267, 0.493], [0.264, 0.552], [0.097, 0.56], [0.183, 0.591], [0.205, 0.614], [0.292, 0.616], [0.179, 0.646], [0.103, 0.696], [0.296, 0.678],
  ],
  cat: { u: 0.44, v: 0.895, size: 0.8 },
  letter: { u: 0.575, v: 0.9 },
  line: { u: 0.552, v: 0.328, cell: 0.42 },
  spots: {
    tree: { u: 0.19, v: 0.43, w: 0.4, h: 0.6 },
    line: { u: 0.552, v: 0.39, w: 0.35, h: 0.13 },
    stocking: { u: 0.403, v: 0.4, w: 0.18, h: 0.2 },
    globe: { u: 0.88, v: 0.55, w: 0.14, h: 0.16 },
    gramophone: { u: 0.895, v: 0.83, w: 0.2, h: 0.24 },
    cocoa: { u: 0.621, v: 0.585, w: 0.09, h: 0.1 },
    trunk: { u: 0.775, v: 0.895, w: 0.2, h: 0.17 },
    cat: { u: 0.44, v: 0.855, w: 0.24, h: 0.12 },
    letter: { u: 0.575, v: 0.885, w: 0.12, h: 0.09 },
  },
};

/** Màn ngang hẹp hơn tỉ lệ này (iPad nằm ngang) cắt mất hai bên tranh: dùng cách sắp `snug`, dời vật ở mép phải vào trong. */
export const SNUG_ASPECT = 1.6;

export const ROOM: { land: RoomLayout; snug: RoomLayout; port: RoomLayout } = {
  land: LAND,
  snug: {
    ...LAND,
    spots: {
      ...LAND.spots,
      globe: { u: 0.344, v: 0.655, w: 0.14, h: 0.16 },
      gramophone: { ...LAND.spots.gramophone, u: 0.8 },
      trunk: { ...LAND.spots.trunk, u: 0.695 },
    },
  },
  port: {
    fire: { u: 0.5, v: 0.662, h: 0.085 },
    glass: [[0.84, 0.35], [1, 0.35], [1, 0.57], [0.84, 0.57]],
    star: null,
    bulbs: [
      [0.168, 0.6], [0.123, 0.477], [0.102, 0.588], [0.135, 0.631], [0.226, 0.646], [0.202, 0.661], [0.118, 0.53], [0.155, 0.56],
    ],
    cat: { u: 0.4, v: 0.805, size: 0.6 },
    letter: { u: 0.65, v: 0.81 },
    line: { u: 0.5, v: 0.335, cell: 0.155 },
    spots: {
      tree: { u: 0.185, v: 0.555, w: 0.13, h: 0.24 },
      line: { u: 0.5, v: 0.365, w: 0.15, h: 0.06 },
      stocking: { u: 0.645, v: 0.525, w: 0.08, h: 0.09 },
      globe: { u: 0.315, v: 0.672, w: 0.06, h: 0.06 },
      gramophone: { u: 0.79, v: 0.835, w: 0.11, h: 0.12 },
      cocoa: { u: 0.715, v: 0.632, w: 0.055, h: 0.055 },
      trunk: { u: 0.225, v: 0.85, w: 0.12, h: 0.085 },
      cat: { u: 0.4, v: 0.785, w: 0.12, h: 0.055 },
      letter: { u: 0.65, v: 0.8, w: 0.06, h: 0.05 },
    },
  },
};

/**
 * Ô trống để đặt ảnh trong bảng polaroid-line, theo từng khung: [tâm x (bề rộng ô), tâm y, rộng, cao (bề cao ô), độ nghiêng].
 * Số do `node tools/anim-sheets.mjs polaroid-line` in ra. Khung 3 và 4 bị đổi chỗ buộc dây nên không dùng.
 */
export const LINE_SLOTS: Record<number, [number, number, number, number, number][]> = {
  0: [[0.194, 0.575, 0.123, 0.132, 12], [0.395, 0.616, 0.124, 0.132, 4.5], [0.605, 0.615, 0.124, 0.132, -4.5], [0.806, 0.575, 0.123, 0.131, -12.5]],
  1: [[0.188, 0.572, 0.124, 0.131, 15.5], [0.39, 0.618, 0.124, 0.132, 7], [0.605, 0.619, 0.124, 0.132, -5.5], [0.806, 0.577, 0.124, 0.133, -14]],
  2: [[0.191, 0.577, 0.124, 0.132, 14], [0.393, 0.619, 0.124, 0.132, 5.5], [0.608, 0.617, 0.124, 0.132, -7], [0.81, 0.571, 0.124, 0.132, -15.5]],
  5: [[0.189, 0.461, 0.124, 0.131, 15.5], [0.397, 0.515, 0.12, 0.128, 12], [0.612, 0.528, 0.121, 0.127, -11], [0.804, 0.468, 0.122, 0.129, -15]],
};

/** Năm kỷ vật treo trên cây nhìn gần: điểm TREO (mép trên của vật, ngay đầu móc vẽ sẵn) theo tỉ lệ tranh memory-tree, đúng thứ tự KEEPSAKES. */
export const TREE_HOOKS: { land: Point; port: Point }[] = [
  { land: [0.335, 0.41], port: [0.3, 0.4] },
  { land: [0.685, 0.4], port: [0.735, 0.505] },
  { land: [0.373, 0.74], port: [0.39, 0.735] },
  { land: [0.515, 0.15], port: [0.57, 0.33] },
  { land: [0.83, 0.74], port: [0.63, 0.77] },
];
