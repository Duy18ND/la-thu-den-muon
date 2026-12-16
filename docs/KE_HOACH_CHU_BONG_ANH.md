# Kế hoạch: chữ, hồ sơ Bông, thêm và đổi ảnh

Duyệt 16/12/2026. Tặng 25/12, từ 24/12 không sửa bản đang chạy.

## 1. Chữ và câu chuyện (đang làm)

Lời kể viết lại ngắn hơn, chữ to và nền đậm hơn. Mỗi cảnh một kiểu xuất hiện: gõ chữ, gió thổi, đom đóm, sương tan, bật sáng, viết tay, mở thiệp. `?calm` và máy bật giảm chuyển động thì chữ hiện thẳng.

## 2. Hồ sơ mèo Bông (chờ dữ liệu)

Giữ hình vẽ hiện tại, thêm thẻ "Hồ sơ Bông" trong phòng kỷ niệm. Cần: tuổi, màu lông, tính nết, món thích, một hai kỷ niệm, 3–5 ảnh thật. Kho Git công khai nên ảnh thật đi cùng đường ảnh mã hóa, không để trong `public/assets/`.

## 3. Thêm, đổi, xóa ảnh (chờ chạy SQL)

- Chốt 16/12: dùng chung dự án Supabase Dating_app, chỉ tạo bảng và hàm tiền tố `gift_` (`tools/supabase-gift.sql`).
- Ảnh và lời ghi mã hóa AES-GCM ngay trên máy người gửi. Ai có link thì xem và sửa được, mỗi người một album. "Xóa" chỉ ẩn.
- GitHub Actions gọi mỗi ngày để dự án không tạm ngưng.
- Hạn chốt 21/12: chưa ổn thì tặng bản không có nút thêm ảnh.

## 4. Thử trên điện thoại thật

iPhone và Android, mở trong Zalo và Messenger.
