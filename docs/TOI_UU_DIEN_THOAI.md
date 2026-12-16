# Việc 2: tối ưu điện thoại (ĐÃ LÀM xong bước A, B, C, D, E và một phần F)

Ngày đo: 15/12/2026. Giả lập iPhone 390×844, tỉ lệ điểm ảnh 3, CPU chậm 4 lần, xóa cache trước mỗi lần đo.
Đo trên card đồ họa của laptop nên số về tốc độ khung hình chỉ để so sánh. Số về dung lượng và bộ nhớ đồ họa là số thật.

## Kết quả đo

| Chỉ số | Hiện tại | Mục tiêu |
| :--- | :--- | :--- |
| Mạng 4G nhanh (9 Mbps): ảnh thật cảnh 1 hiện đủ ba lớp | **12 giây** (lớp gần 6,8 s, lớp giữa 8 s, nền 11,8 s). Trong lúc chờ chỉ thấy tranh vẽ tạm | dưới 3 giây |
| Mạng 4G chậm (1,6 Mbps) | **55 giây** | dưới 8 giây |
| Tổng tải về khi mở trang | **13,9 MB**, 156 yêu cầu, tải hết cả 7 cảnh dù mới xem cảnh 1 | cảnh 1 dưới 1,2 MB |
| Bộ nhớ đồ họa sau khi lăn hết truyện | **khoảng 316 MB**, không bao giờ giải phóng | dưới 120 MB |
| Giật khi lần đầu vào mỗi cảnh | một khung hình dài **1,6 giây** (tải ảnh 2720×1530 lên GPU) ở các cảnh 2, 3, 4, 5, 6 | dưới 100 ms |
| Bộ nhớ JS | 4 đến 6 MB | ổn |

## Nguyên nhân (đã xác nhận trong code)

1. **Tải cả 21 ảnh cảnh cùng lúc** ([stage.ts:138-160](src/stage.ts#L138)). Ảnh cảnh 1 phải tranh băng thông với 6 cảnh sau.
2. **Dò ảnh bản dọc `-9x16` chưa có** thử lần lượt webp, png, jpg, jpeg, mỗi lần mất một vòng mạng. Có 90 yêu cầu phí. Trên máy chủ thật đây là 90 lỗi 404.
3. **Ảnh gốc 2720×1530** dùng cho cả điện thoại. Mỗi ảnh chiếm 16,6 MB trên GPU, mà màn hình điện thoại chỉ cần khoảng 1/4.
4. **Không bao giờ giải phóng ảnh GPU** của cảnh đã qua. Lăn đến cuối thì giữ đủ 7 cảnh.
5. **Khung phủ hiệu ứng `fx` dùng tỉ lệ 2** (780×1688) trong khi cảnh 3D đã hạ xuống 1,5 ([fx.ts:151](src/fx.ts#L151)).
6. Nhiều ảnh nhỏ (lá, mèo, vật) tải sớm cùng ảnh cảnh, chiếm khoảng 1,7 MB (`branch.webp` 658 KB).

## Phương án đề xuất

| Bước | Làm gì | File | Kết quả kỳ vọng |
| :--- | :--- | :--- | :--- |
| A | Chỉ tải cảnh 1 trước. Cảnh 2 tải khi phần mở đầu chạy. Các cảnh sau tải trước 1 cảnh so với người xem. Bỏ việc dò đuôi file: chỉ gọi đúng `.webp` | `src/stage.ts` | cảnh 1 không còn tranh băng thông, bỏ 90 yêu cầu phí |
| B | Làm ảnh nhẹ cho điện thoại: bản dọc 1080×1920 (webp chất lượng 80) và bản ngang 1280 rộng. Lớp giữa và gần cắt sẵn nửa trái, phải. Xuất bằng script | `tools/process-art.mjs`, `public/assets/` | ba lớp cảnh 1 còn khoảng 0,6 MB, mỗi ảnh GPU còn khoảng 8 MB |
| C | Giữ trên GPU chỉ cảnh hiện tại và cảnh kế bên, `dispose()` phần còn lại. Bỏ giữ `HTMLImageElement`, dùng `createImageBitmap` rồi `close()` | `src/stage.ts` | GPU khoảng 50 đến 70 MB |
| D | Tải ảnh lên GPU trước (`renderer.initTexture`) khi người xem còn ở đoạn dừng của cảnh trước, để chuyển cảnh không giật | `src/stage.ts` | hết khung hình dài 1,6 s |
| E | `fx`: tỉ lệ tối đa 1,5 trên điện thoại, đổi sang giảm số hạt nếu khung hình quá 24 ms | `src/fx.ts` | ít điểm ảnh hơn 44%, mượt hơn máy yếu |
| F | Ảnh lá, mèo, vật chỉ tải khi cảnh dùng tới | `src/fx.ts`, `src/cat.ts` | bớt khoảng 1 MB lúc mở |

Số kỳ vọng sau khi làm: tổng tải lúc mở khoảng 1,3 MB (JS 157 KB, phông 170 KB, mèo 150 KB, ảnh cảnh 1 khoảng 0,6 MB). Trên 4G nhanh khoảng 2 giây. Trên mạng 1,6 Mbps khoảng 7 giây (không đạt 3 giây, chỉ đạt khi mạng từ 5 Mbps trở lên).

## Rủi ro và điều chưa biết

- Cần chọn: làm bản ảnh điện thoại (bước B) ngay bây giờ hay chờ việc 9a của Gemini. Mình đề nghị **làm ngay bước B cho 7 cảnh** vì bản dọc 9×16 đã có đủ trong `work/flow/`. Việc 9a sau chỉ làm phần hoạt ảnh đạo cụ.
- Cảnh 7 có hai bản khác nhau (xem `work/README.md`). Bước B xuất cả hai ra tên khác nhau, chưa nối vào code.
- Số khung hình trên điện thoại thật chưa biết. Cần chạy bản preview trên một chiếc iPhone cũ và một Android tầm trung (việc của bạn), trước khi chốt.
- Nén kết cấu GPU (KTX2) giảm bộ nhớ thêm nhưng thêm bộ giải mã và công cụ, mình không đề xuất.

## Cần bạn quyết

1. Duyệt cả 6 bước A đến F, hay chỉ làm A, B, C, D (quan trọng nhất)?
2. Cho mình làm bước B (xuất ảnh nhẹ) ngay trong việc 2?
3. Có đăng một bản preview riêng để thử trên điện thoại thật không? Mình sẽ hỏi trước khi đăng.

## Kết quả sau khi làm (15/12/2026, cùng cách đo)

Đính chính: con số "316 MB" ở trên là tổng số lần tải lên GPU. Code đã có hàm giải phóng cảnh xa, nên bộ nhớ thật trước khi sửa là khoảng **153 MB** (đỉnh).

| Chỉ số | Trước | Sau |
| :--- | :--- | :--- |
| Ảnh thật cảnh 1, 4G nhanh (9 Mbps) | 12,8 giây | **0,9 giây** |
| Ảnh thật cảnh 1, 4G chậm (1,6 Mbps) | 55 giây | **4,1 giây** |
| Tải trước khi cảnh 1 hiện | 6 MB | 0,5 MB |
| Tổng tải cả truyện | 14,3 MB, 156 yêu cầu | 3,0 MB, 54 yêu cầu |
| Bộ nhớ GPU đỉnh | 153 MB | **48 MB** |
| Khung hình dài nhất khi lăn | khoảng 2000 ms | khoảng 500 ms |

Đã làm: ảnh nhẹ `-m` cho điện thoại (`tools/make-phone-art.mjs`), tải từng cảnh lần lượt, nạp lên GPU từng ảnh mỗi khung hình, `preload` ảnh cảnh 1 trong `index.html`, sprite nhỏ chỉ tải sau khi cảnh 1 xong, thu nhỏ `branch` và đèn lồng, `fx` tỉ lệ 1,5 và giảm tuyết khi máy yếu.

Chưa làm / lệch so với đề xuất:
- Ảnh dọc 9:16 **chưa dùng**. Bố cục khác ảnh ngang nên vật và mèo sẽ lệch chỗ; để việc 7. Bản `-m` là ảnh ngang thu nhỏ 1920 rộng. Code đã bỏ việc dò `-9x16` (việc 7 thêm lại).
- Lần lăn nhanh nhất vẫn còn một khung hình dài khoảng 500 ms trên CPU giả lập chậm 4 lần. Cần thử trên điện thoại thật.
- Chạy lại `process-art.mjs` thì phải chạy `make-phone-art.mjs` sau nó.
