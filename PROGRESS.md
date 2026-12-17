# PROGRESS — Noel (`la-thu-den-muon`)
- **Mode / Stack:** `WEB` · `Vite + TypeScript + Three.js + Lenis + Supabase RPC (no backend)`
- **Updated:** `2026-12-17 20:32` · **Branch/Commit:** `main` *(đã đẩy bản VIP Pro 3D Tree + cốt truyện Bông nghịch + gói tối ưu mượt Phone/iPad/PC)*
- **Last Agent:** `Gemini Antigravity (Gemini 4 Neon High)`
- **Handoff Mode:** `sequential` · **Next Agent:** `User` *(test máy thật trên GitHub Pages + chuẩn bị dữ liệu thật cho Việc 15)*

## Active Workers & File Locks
| Agent / Model | Branch / Worktree | Owned Scope (Files/Dirs) | Task | Status |
| :--- | :--- | :--- | :--- | :--- |
| *(none — free to claim)* | | | | |

## Tasks & Progress (Nhánh T1–T5 + Chốt quà 25/12: 7/9 xong)
- [x] **T1–T4 (`docs/TASK_CAY_THONG_3D.md`):** Hover canvas, `roomHover.ts`, cây 3D bản đầu, Claude Opus rà soát & `9e25feb` cap 6s `prepare()`.
- [x] **T5 Playwright + Vá 1 P1 / 2 P2 + Tối ưu `paintLine()`:** `32b0220`, `8dfb386`, `ALL_PASS` Chromium & WebKit.
- [x] **Nâng cấp Cây thông 3D VIP Pro Animation (`src/tree3d.ts`, `src/style.css`, `src/memory.ts`):** Camera cận cảnh ~85%, Crane-In ~1,35s, Macro Zoom, 1.080 cành kim 3D `InstancedMesh`, 104 đèn bokeh + 22 đom đóm + 2 dải lụa GLSL, chạm 3 vùng.
- [x] **Soát chéo WebGL/GLSL độc lập (`Claude Opus 5.5`):** Vá trọn 7 điểm & 25 vòng WebKit `390×844` (`0` lỗi).
- [x] **Cốt truyện Mèo Bông siêu nghịch + Tối ưu độ mượt toàn diện Phone / iPad / PC (`src/story.ts`, `src/bong.ts`, `src/envelope.ts`, `src/main.ts`, `src/stage.ts`, `src/fx.ts`, `src/secret.ts`, `src/tree3d.ts`, `src/style.css`, `index.html`):** Viết lại toàn bộ lời kể 7 cảnh, bìa phong thư, hồ sơ Bông, hộp thoại phòng kỷ niệm & "Bản kiểm điểm của Bông"; sửa đơ cuộn trackpad/touch (ngắt mượt giữa chừng); dừng vòng lặp nền khi mở hộp thoại/ẩn tab; bỏ 21 canvas placeholder khởi động; bypass `rtA` khi `hold`; nhận diện iPad/tablet cảm ứng (`-m.webp`, DPR `1.5`, tắt `backdrop-filter` trên `pointer: coarse`); offscreen buffer cực quang (0 gradient/frame), sprite đom đóm/glow, gom 1 draw call tuyết, cache `project()`/`hudBox`/pine canvas.
- [ ] **T5 & Việc 14 — Commit/Push & Thử máy thật:** Bạn duyệt commit + `git push` lên `main` rồi mở trên iPhone/iPad/Android thật trong Zalo & Messenger (~20 vòng mở/đóng cây 3D) *(Bạn thực hiện)*.
- [ ] **Việc 15 — Dữ liệu thật & Đăng Netlify (trước 24/12):** Điền `src/bong.ts`, bỏ ảnh vào `work/bong/` & `work/photos/`, cập nhật `work/gifts.json`, xóa `testalbum2026a01` trên Supabase, chạy `process-photos` → `cloud-albums` → `make-gifts` *(model fit: `Gemini 4 Neon Medium` + Bạn cung cấp dữ liệu)*.

## Last Completed & Verification
- `npm run build` (`check-private` + `tsc --noEmit` + `vite build`) đạt (`385ms`, `tree3d` `18,77 kB` gzip).
- Playwright kiểm thử cả 3 thiết bị (`0` lỗi console/page):
  - **PC `1440×800` (DPR 2):** `60,0 fps` (`p95 ≤ 16,8 ms`) ở Cảnh 3, 4, 7 & Cây thông 3D; lăn trackpad nhẹ + ngắt giữa chừng chạy mượt (`midY=924 → endY=2189`).
  - **iPad `820×1180` (touch, DPR 2):** tự dùng `-m.webp` & giới hạn DPR `1,5` (`1230×1770`), `60,0 fps` (`p95 ≤ 16,8 ms`), bìa phong thư không chạm tai Bông.
  - **Phone WebKit `390×844` (touch, DPR 3):** `-m.webp` & DPR `1,5` (`585×1266`), 5 vòng mở/đóng Cây thông 3D liên tiếp (`stageOk: true`, `errors: []`).

## Next Task (Start Here)
- Bạn xác nhận duyệt `git commit` + `git push` lên `main` để lấy link thử trực tiếp trên iPhone/iPad/Android thật trong Zalo & Messenger.

## Blockers / Decisions
- Chờ bạn cho phép `git commit` / `git push`; nếu máy thật quá nóng/khựng trước 21/12 thì lùi về `openTree2D()`. Chưa có dữ liệu/ảnh thật ở `src/bong.ts`, `work/bong/`, `work/photos/`, `work/gifts.json`. Không đưa ảnh hay khóa lên Git.
