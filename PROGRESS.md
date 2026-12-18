# PROGRESS — Noel (`la-thu-den-muon`)
- **Mode / Stack:** `WEB` · `Vite + TypeScript + Three.js + Supabase RPC (no backend)`
- **Updated:** `2026-12-18 09:40` · **Branch/Commit:** `main@756c1b5` + gỡ `lenis` (chưa push)
- **Last Agent:** `Claude Code (Claude Opus 5.5 High)`
- **Handoff Mode:** `sequential` · **Next Agent:** `Bạn (thử máy thật)` → `Gemini Antigravity (Gemini 4 Neon Medium)` cho Việc 15

## Active Workers & File Locks
| Agent / Model | Branch / Worktree | Owned Scope (Files/Dirs) | Task | Status |
| :--- | :--- | :--- | :--- | :--- |
| *(none — free to claim)* | | | | |

## Tasks & Progress (Nhánh T1–T5 + Chốt quà 25/12: 8/10 xong)
- [x] **T1–T4 (`docs/TASK_CAY_THONG_3D.md`):** Hover canvas, `roomHover.ts`, cây 3D bản đầu, Claude Opus rà soát & `9e25feb` cap 6s `prepare()`.
- [x] **T5 Playwright + Vá 1 P1 / 2 P2 + Tối ưu `paintLine()`:** `32b0220`, `8dfb386`, `ALL_PASS` Chromium & WebKit.
- [x] **Nâng cấp Cây thông 3D VIP Pro Animation (`src/tree3d.ts`, `src/style.css`, `src/memory.ts`):** Camera cận cảnh ~85%, Crane-In ~1,35s, Macro Zoom, 1.080 cành kim 3D `InstancedMesh`, 104 đèn bokeh + 22 đom đóm + 2 dải lụa GLSL, chạm 3 vùng.
- [x] **Soát chéo WebGL/GLSL độc lập (`Claude Opus 5.5`):** Vá trọn 7 điểm & 25 vòng WebKit `390×844` (`0` lỗi).
- [x] **Cốt truyện Mèo Bông siêu nghịch + Tối ưu mượt Phone/iPad/PC + Vá retry ảnh nền Cảnh 5 + `Gửi bạn Linh,` (`a76b862`, `de9b761`).**
- [x] **Vá dứt điểm lỗi kẹt/giật cuộn trên iPhone Messenger (18/12):** Bỏ `Lenis` + `#spacer`, tiến độ `p` do tween JS giữ (`src/main.ts`, `src/style.css`, `index.html`); WebKit `390×844` 22/22 `ALL_PASS`. Commit `756c1b5` + gỡ gói `lenis`.
- [ ] **T5 & Việc 14 — Xác nhận lại trên iPhone/iPad thật sau khi vá lỗi cuộn:** Thử lại trong Messenger & Zalo (7 cảnh + Cây thông 3D ~15–20 vòng) *(Bạn thực hiện)*.
- [ ] **Việc 15 — Fill ảnh thật & Xuất bản (trước 24/12):** Điền `src/bong.ts`, ảnh thật (`work/bong/` và `work/photos/` hoặc thêm trực tiếp qua web Supabase), cập nhật `work/gifts.json`, xóa `testalbum2026a01`, chạy `process-photos` → `cloud-albums` → `make-gifts` → đăng Netlify & in QR *(Bạn cung cấp dữ liệu + `Gemini 4 Neon Medium` chạy pipeline)*.

## Last Completed & Verification
- Nguyên nhân (Gemini soi video): `#stage { touch-action: pan-y }` + `#spacer` `1122vh` + `Lenis` bám `window.scrollY` → WKWebView Messenger tự cuộn gốc, đánh nhau với `lenis.scrollTo()` → Bông giật `pounce ↔ sit` ở cảnh 3.
- Đã vá: không còn cuộn trang thật (`html, body` khóa `overflow: hidden`), `p` do tween cosin trong `src/main.ts` giữ; cảm ứng chỉ chặn mặc định sau > 6px, sang cảnh ở `touchmove |dy| > 24` hoặc hất nhanh `touchend |dy| > 20`, bỏ qua 2 ngón; HUD màn hẹp `top: 3.15rem`. Chi tiết ở `docs/NHAT_KY.md` (18/12).
- Xác minh: `npm run build` đạt; Playwright WebKit `390×844` trên `dist/` 22/22 `ALL_PASS` (7 cảnh lên/xuống, đứng yên, hất nhanh, tap, vuốt ngang, 2 ngón, đảo chiều/ngắt giữa chừng, hộp thư, wheel + phím, chấm hành trình, xoay máy giữ cảnh, `?p=`, 25 vòng dồn dập, 0 lỗi). Script: scratchpad `swipe.mjs` (cần `npx vite preview --port 4178`).

## Next Task (Start Here)
1. **Vá đợt 2 (phản hồi máy thật 18/12) xong, chưa commit:** chạm vật qua `touchend` (iPhone không bắn `click` lên window), nựng Bông khi vuốt ngang/chéo bắt đầu trên mèo, lướt nhanh nhận sau 180 ms + giữ đà, `touch-action: manipulation`, giới hạn 48 chữ/hạt. Files: `src/main.ts`, `src/fx.ts`, `src/style.css`, `docs/NHAT_KY.md`. Chờ bạn duyệt commit + `git push` (local đang trước `origin` 2 commit: `756c1b5`, `a814cb0`).
2. **Bạn thử iPhone thật trên bản MỚI** (sau khi đăng): chạm người tuyết/hòm thư/chim, nựng Bông (vuốt ngang qua lại trên mèo), hất nhanh nhiều cảnh liền, chạm nhanh liên tục, đứng lâu cảnh 3. Nếu còn lỗi: quay video kèm cảnh số mấy.
3. **Việc 15** (bạn đưa dữ liệu thật): `src/bong.ts`, `work/bong/`, `work/photos/`, `work/gifts.json`, xóa `testalbum2026a01` → `process-photos` → `cloud-albums` → `make-gifts` → Netlify + QR.

## Blockers / Decisions
- **Quy tắc bàn giao (User yêu cầu):** Mỗi lần đề xuất chuyển công cụ/model, LUÔN ghi rõ `Next Agent` + tóm tắt việc kế tiếp vào `PROGRESS.md` trước khi trả lời.
- Không `git push` khi chưa có xác nhận của bạn. Chưa có ảnh/dữ liệu thật ở `src/bong.ts`, `work/bong/`, `work/photos/`, `work/gifts.json`. Không đưa ảnh hay khóa lên Git.
