# PROGRESS — Noel (`la-thu-den-muon`)
- **Mode / Stack:** `WEB` · `Vite + TypeScript + Three.js + Supabase RPC (no backend)`
- **Updated:** `2026-12-18 09:47` · **Branch/Commit:** `main@a150c44` (đã push)
- **Last Agent:** `Gemini Antigravity (Gemini 4 Neon High)`
- **Handoff Mode:** `sequential` · **Next Agent:** `User` *(test iPhone thật + thêm ảnh qua link Linh trong `work/links.csv`)*

## Active Workers & File Locks
| Agent / Model | Branch / Worktree | Owned Scope (Files/Dirs) | Task | Status |
| :--- | :--- | :--- | :--- | :--- |
| *(none — free to claim)* | | | | |

## Tasks & Progress (Nhánh T1–T5 + Chốt quà 25/12: 9/10 xong · Album bạn Linh đã bật trên Supabase)
- [x] **T1–T4 (`docs/TASK_CAY_THONG_3D.md`):** Hover canvas, `roomHover.ts`, cây 3D bản đầu, Claude Opus rà soát & `9e25feb` cap 6s `prepare()`.
- [x] **T5 Playwright + Vá 1 P1 / 2 P2 + Tối ưu `paintLine()`:** `32b0220`, `8dfb386`, `ALL_PASS` Chromium & WebKit.
- [x] **Nâng cấp Cây thông 3D VIP Pro Animation (`src/tree3d.ts`, `src/style.css`, `src/memory.ts`):** Camera cận cảnh ~85%, Crane-In ~1,35s, Macro Zoom, 1.080 cành kim 3D `InstancedMesh`, 104 đèn bokeh + 22 đom đóm + 2 dải lụa GLSL, chạm 3 vùng.
- [x] **Soát chéo WebGL/GLSL độc lập (`Claude Opus 5.5`):** Vá trọn 7 điểm & 25 vòng WebKit `390×844` (`0` lỗi).
- [x] **Cốt truyện Mèo Bông siêu nghịch + Tối ưu mượt Phone/iPad/PC + Vá retry ảnh nền Cảnh 5 + `Gửi bạn Linh,` (`a76b862`, `de9b761`).**
- [x] **Vá dứt điểm lỗi kẹt/giật cuộn trên iPhone Messenger (18/12):** Bỏ `Lenis` + `#spacer`, tiến độ `p` do tween JS giữ (`src/main.ts`, `src/style.css`, `index.html`); WebKit `390×844` 22/22 `ALL_PASS`. Commit `756c1b5` + gỡ gói `lenis`.
- [x] **Đăng ký album cloud cho `bạn Linh` trên Supabase (18/12):** Chạy `work/dang-ky-album.sql` trên Supabase SQL Editor (`Success. No rows returned`); gọi thử RPC `gift_list` cho album `ubhxf9vw8xqzgrr2` trả **`HTTP 200 []`**.
- [ ] **T5 & Việc 14 + Kiểm tra cuối trên iPhone/iPad thật:** Mở link riêng của bạn Linh trong `work/links.csv` (hoặc quét QR ở `work/qr/`) trên iPhone thật trong Messenger & Zalo, kiểm tra cuộn 7 cảnh + Cây thông 3D + thử bấm **`Thêm ảnh`** ở Cảnh 7 *(Bạn thực hiện)*.

## Last Completed & Verification
- Claude Opus 5.5 (18/12): điện thoại ẩn thanh chấm, lời kể gọn và tự thu thành dòng 💬 sau khi đọc (chạm 💬 đọc lại); iPad/PC giữ nguyên. Playwright 4 cỡ màn 16/16, vuốt 22/22, ảnh 9/9.
- Claude Opus 5.5 (18/12): nút **📷 Thêm ảnh** ở đầu trang khi album trống (chọn nhiều ảnh, tự lưu), trong hộp ảnh chọn là lưu luôn, nút **Sửa** (đổi ảnh / sửa lời ghi); tốc độ chuyển cảnh chậm lại (1 cảnh 1,4 s, vuốt tiếp sau ~0,5 s, lăn chuột/trackpad nghỉ 650 ms). Build + Playwright WebKit (Supabase giả lập 9/9, vuốt 22/22) đạt. Chi tiết `docs/NHAT_KY.md`.
- Đã chạy `insert into public.gift_albums` cho album `ubhxf9vw8xqzgrr2` trên Supabase SQL Editor (`Success. No rows returned`) và xác minh trực tiếp qua `POST /rest/v1/rpc/gift_list` → **`HTTP 200 []`** (trước đó là `403 Link không đúng`).
- Claude Opus 5.5 kiểm tra trên trang thật GitHub Pages (WebKit `390×844`, link trong `work/links.csv`): cảnh 7 → dây ảnh → nút **`Thêm ảnh`** hiện, `0/12 ảnh`, thư ghi `Gửi bạn Linh,`, 0 lỗi trang.

## Next Task (Start Here)
- Bạn mở link riêng của bạn Linh trong `work/links.csv` (hoặc quét mã QR trong `work/qr/`) trên iPhone thật trong Messenger & Zalo → lướt 7 cảnh → vào Cảnh 7 chạm dây ảnh/rương để thấy nút **`Thêm ảnh`** và thử tải ảnh thật lên.
- *(Tùy chọn)* Khi nào bạn muốn xóa album thử cũ `testalbum2026a01` trên Supabase hoặc thêm người nhận mới / đăng Netlify kèm ảnh thật Bông (`work/bong/`), chỉ cần nhắn xác nhận.

## Blockers / Decisions
- **Quy tắc bàn giao (User yêu cầu):** Mỗi lần đề xuất chuyển công cụ/model, LUÔN ghi rõ `Next Agent` + tóm tắt việc kế tiếp vào `PROGRESS.md` trước khi trả lời.
- Không `git push` và không chạy `DELETE` trên Supabase khi chưa có xác nhận rõ từ bạn. Khóa, link, QR và SQL giữ trong `work/`, không đưa lên Git.
