# Hướng dẫn chung cho Claude và Gemini

- Web tĩnh: Vite + TypeScript + Three.js + Lenis. Không backend.
- `src/story.ts` dòng thời gian và lời kể. `src/stage.ts` lớp ảnh và chuyển cảnh.
  `src/fx.ts` tuyết, lá, cành, đèn. `src/cat.ts` mèo Bông. `src/art.ts` tranh tạm. `src/envelope.ts`, `src/gift.ts` phong thư và link.
- Vật đứng trong cảnh: khai báo ở `src/actors.ts` (lớp, điểm chân u/v, chiều cao, riêng ngang `land` và dọc `port`),
  hoạt ảnh ở `src/anim.ts` (vẽ lên lớp hiệu ứng 2D bằng `src/sheet2d.ts`), ảnh xuất bằng `tools/anim-sheets.mjs`. Chỉnh vị trí bằng `npm run dev` rồi mở `?edit`.
- Phòng kỷ niệm (cảnh 7): vị trí vật và vùng chạm ở `src/room.ts`, nút bấm và hộp thoại ở `src/memory.ts` (chỉ dùng textContent), ảnh mã hóa ở `src/photos.ts`.
  Ảnh bạn bè: `work/photos/<tên>/` → `node tools/process-photos.mjs` → `node tools/make-gifts.mjs <địa chỉ>`. `npm run check` báo lỗi nếu dữ liệu riêng tư lọt vào Git.
- Kết thúc bí mật (ngôi sao trên cây): `src/secret.ts`, lời trong thiệp là `SECRET` ở `src/story.ts`.
- Mọi chuyển cảnh phải là hàm của tiến độ cuộn p (lăn ngược là tua lại).
- Không chèn HTML từ dữ liệu trong link. Không đưa key hay ảnh bạn bè lên Git.
- Một thời điểm chỉ một công cụ sửa mã. Xong việc thì chạy `npm run build`.
- Việc cần làm: `docs/TASK_MODEL.md`. Prompt ảnh: `docs/PROMPT_FLOW_V2.md`.
- `docs/SRS_*.docx` và `docs/Phan_Cong_Team.xlsx` là kế hoạch ban đầu, có chỗ khác bản đang chạy.
- Không chạy `tools/process-art.mjs`: nó ghi đè ảnh cảnh 7 bằng bản phòng cũ và xuất lại ảnh đã bỏ.
