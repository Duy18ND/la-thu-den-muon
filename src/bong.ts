/**
 * Thông tin thẻ "Hồ sơ mèo Bông" trong phòng kỷ niệm (cảnh 7).
 * Chỉnh trực tiếp các dòng dưới đây khi có thông tin thật của Bông.
 * Ảnh thật của Bông (3–5 tấm) đặt trong thư mục `work/bong/` (không lên Git),
 * tùy chọn thêm `work/bong/ghi-chu.txt` (mỗi dòng: `ten-anh.jpg = lời ghi ngắn`),
 * rồi chạy `node tools/process-photos.mjs` và `node tools/make-gifts.mjs`.
 */
export interface BongProfile {
  /** Tên gọi hiển thị ở tiêu đề thẻ. */
  name: string;
  /** Câu giới thiệu ngắn dưới tiêu đề. */
  tagline: string;
  /** Bảng thông tin ngắn: tuổi, màu lông, tính nết, món thích. */
  facts: { label: string; value: string }[];
  /** Một, hai kỷ niệm đáng nhớ về Bông. */
  memories: string[];
  /** Lời chú nhỏ khi chưa gắn ảnh thật (bản thử GitHub Pages hoặc chưa bỏ ảnh vào work/bong/). */
  illustratedNote: string;
}

export const BONG_PROFILE: BongProfile = {
  name: 'Mèo Bông',
  tagline: 'Người đưa thư nhỏ hay ngủ quên bên lò sưởi',
  facts: [
    { label: 'Tuổi', value: 'Đang cập nhật' },
    { label: 'Màu lông', value: 'Trắng muốt như tuyết đêm Noel' },
    { label: 'Tính nết', value: 'Hiền, hay tò mò và thích chui chỗ ấm' },
    { label: 'Món thích', value: 'Cacao ấm, cá nhỏ và giấc ngủ trưa dài' },
  ],
  memories: [
    'Đêm đông nào Bông cũng thích cuộn tròn ngay tấm thảm trước lò sưởi, đợi người nhà về mới chịu mở mắt.',
    'Hôm nay Bông mang một lá thư đi khắp bảy chặng đường tuyết để gửi tận tay bạn.',
  ],
  illustratedNote: 'Bông trong chuyến đi đêm Noel.',
};
