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
  tagline: 'Chuyên gia leo trèo, thủ phạm hay khều đồ và người đưa thư bất đắc dĩ',
  facts: [
    { label: 'Tuổi', value: 'Đang cập nhật' },
    { label: 'Màu lông', value: 'Trắng muốt như tuyết đêm Noel' },
    { label: 'Tính nết', value: 'Siêu nghịch, thấy chỗ cao là leo, thấy đồ đung đưa là khều — nhưng nựng một cái là gừ gừ ngay' },
    { label: 'Sở trường', value: 'Leo nóc tủ, trốn đi hóng gió, phá đồ trang trí Noel rồi hết pin ngủ khò bên lò sưởi' },
  ],
  memories: [
    'Chỉ cần rời mắt ba giây là thấy Bông đang chễm chệ ở chỗ cao nhất trong nhà, mặt tỉnh bơ như không có chuyện gì xảy ra.',
    'Đêm Noel này Bông lỡ tha lá thư đi quậy khắp bảy chặng đường tuyết, nhưng cuối cùng vẫn mang về tận tay bạn không rách góc nào.',
  ],
  illustratedNote: 'Chân dung “đại ca leo trèo” trong chuyến phi vụ đêm Noel.',
};
