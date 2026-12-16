# Lá Thư Đến Muộn

## Chạy
    npm run dev

Mở địa chỉ hiện ra. Dòng "Network" dùng để mở trên điện thoại cùng Wi-Fi.
Trang tạo link một người: thêm `/tao-link.html` (ra link ngắn, mã QR, file lời chúc).

## Link và mã QR cho nhiều người
1. `tools/gifts.example.json` chép thành `work/gifts.json`, sửa tên và lời chúc.
2. Có ảnh thì làm mục "Ảnh bạn bè" bên dưới trước.
3. `node tools/make-gifts.mjs https://dia-chi-trang-da-dang/`
4. Ra `public/g/<mã>.json` (lời chúc, không lên Git), `work/qr/*.png` (mã QR để in), `work/links.csv`.
5. `npm run build`, đăng cả thư mục `dist` (có `g/` và `photos/`).
Link dạng `?f=ab12cd34`. Link dài cũ `#g=...` vẫn chạy làm dự phòng.

## Ảnh bạn bè (đã mã hóa)
1. Bỏ ảnh JPG hoặc PNG vào `work/photos/<tên không dấu>/`, ví dụ "Minh Anh" là `work/photos/minh-anh/`. Tối đa 12 ảnh một người, xếp theo tên file.
   Ảnh 1 đến 4 treo trên dây, từ ảnh 5 nằm trong rương, ảnh cuối nằm trong quả cầu tuyết. Ảnh HEIC của iPhone phải đổi sang JPG trước.
2. Muốn có lời dưới ảnh thì thêm `ghi-chu.txt` trong thư mục đó, mỗi dòng: `anh1.jpg = Hôm đi Đà Lạt`.
3. `node tools/process-photos.mjs`, rồi chạy `make-gifts.mjs` như trên.

Ảnh được thu nhỏ, xóa vị trí GPS và khóa riêng cho từng người. Khóa chỉ nằm trong link và mã QR (`#k=...`): ai có link thì xem được, chỉ có file thì không.
Giữ kỹ `work/gifts.json`, mất file này là mất khóa của mã QR đã in. Ảnh chỉ mở được trên `https` hoặc `localhost`.

## Thay tranh tạm bằng ảnh thật
Bỏ ảnh vào `public/assets/` rồi tải lại trang. Thiếu ảnh nào thì dùng tranh tạm.

| File (n = 1..6), đuôi `.webp` `.png` `.jpg` | Lớp |
| --- | --- |
| `sn-scene-16x9` | nền ngang |
| `sn-mid` | vật giữa, PNG nền trong suốt |
| `sn-near` | khung gần, PNG nền trong suốt |
| `sn-scene-9x16`, `sn-mid-9x16`, `sn-near-9x16` | bản dọc cho điện thoại (tuỳ chọn) |

Cảnh đã có nền thật thì tranh tạm của cảnh đó tự ẩn.

## Ảnh gốc từ Flow
Để trong `work/flow/` (tên `sn-scene-16x9.png`, `sn-mid.png`, `sn-near.png`, `cat-sheet.png`, `branch.png`, `leaves.png`, `lanterns.png`), nền hồng, rồi chạy:

    node tools/process-art.mjs

Lệnh tách nền, giữ nguyên số pixel và ghi đè ảnh WebP trong `public/assets/`.

## Tham số thử
- `?p=0.5` nhảy tới giữa truyện
- `?calm` chế độ giảm chuyển động
- `?thu-thach` chế độ siêu khó: không vệt sáng mời chạm, không bộ đếm. Ghép sau link quà được: `?f=ab12cd34&thu-thach#k=...`

## Bản quyền nhạc nền
- `"We Wish you a Merry Christmas"` — Kevin MacLeod (`incompetech.com`), tải từ Wikimedia Commons (`ISRC USUAN1100369`).
- Bản trên trang nén còn 128 kbps (2,1 MB); bản gốc 320 kbps ở `work/audio/music-goc-320k.mp3`. Dòng ghi nguồn nằm cuối lá thư, giấy phép bắt buộc có.
- Giấy phép: Creative Commons Attribution 3.0 (CC BY 3.0) — https://creativecommons.org/licenses/by/3.0/
