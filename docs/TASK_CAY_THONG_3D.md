# Việc: rê chuột trong phòng kỷ niệm và cây thông 3D

Duyệt 17/12/2026. Chốt tính năng ngày 21/12. Từ 24/12 không sửa bản đang chạy.
Mỗi lúc chỉ một công cụ sửa code. Làm xong một việc thì chạy `npm run build`, đánh dấu vào bảng, ghi vài dòng vào `docs/NHAT_KY.md`, rồi mới chuyển sang model khác.

Đã chốt: rê chuột chỉ làm vật sáng lên và hiện gợi ý. Muốn mở vật vẫn phải bấm (máy tính) hoặc chạm (điện thoại). Rê chuột không tự mở cây thông 3D.

| Xong | Việc | Nội dung | Ai làm | Được sửa |
| :---: | :---: | :--- | :--- | :--- |
| [x] | T1 | Hiệu ứng rê chuột trên canvas cho các vật trong phòng, cùng chỗ nối để lớp xem trước gắn vào | Claude Code · Claude Opus high | `src/fx.ts`, `src/memory.ts`, `src/anim.ts` |
| [x] | T2 | Lớp xem trước khi rê chuột: phóng to đôi tất, kính lúp cho quả cầu tuyết, phóng to ảnh trên dây, gợi ý cho các vật khác | Gemini 4 Neon high | `src/roomHover.ts` (file mới), `src/style.css`, một dòng nối trong `src/memory.ts` |
| [x] | T3 | Cây thông 3D và vòng ảnh xoay quanh cây, chỉ tải khi mở, giải phóng sạch bộ nhớ khi đóng | Gemini 4 Carbon high | `src/tree3d.ts` (file mới), `src/style.css`, `openTree()` trong `src/memory.ts` |
| [x] | T4 | Rà soát T1 đến T3: rò rỉ WebGL, ảnh giải mã xong sau khi hộp thoại đã đóng, `textContent`, bộ đếm 12 | Claude Code · Claude Opus high | Chỉ sửa lỗi tìm thấy |
| [ ] | T5 | Kiểm thử bằng Playwright ở 1440×800, 390×844, 844×390, `?calm`; sau đó bạn thử trên máy thật trong Zalo và Messenger | Gemini 4 Neon high + bạn | Không sửa code |

## T1 đã làm (để T2 và T3 dùng)

- `effects.hoverRoom(id | null)`: chỉ phần nhìn. Không đếm kỷ niệm, không phát tiếng.
- `memoryRoom.onHover = (id, box) => …`: gọi mỗi lần vật đang rê chuột thay đổi. `box` là `DOMRect` của nút. Chỉ chạy với chuột máy tính, đầu vào cảm ứng không gọi.
- `effects.hoveredLineSlot` (0..3, không có thì -1) và `effects.lineSlotBox(i)` cho biết tấm ảnh trên dây đang rê chuột: `{ x, y, w, h, deg }` tính bằng px màn hình.
- Clip `hover` trong `src/anim.ts` cho quả cầu tuyết (lắc khẽ), rương (nắp hé mở), cacao (hơi bốc nhanh hơn) và máy hát (đĩa nhích chậm).
- Khi rê chuột: đèn trên cây sáng hơn và lóe lần lượt; đôi tất, quả cầu, rương, cacao và máy hát có quầng sáng ấm cùng vài tia lấp lánh; máy hát thả nốt nhạc; Bông thả chữ `z`; tấm ảnh trên dây được nhấc ra khỏi dây, có viền giấy. Ở `?calm` vẫn có quầng sáng nhưng không có hạt và không chuyển động.

## Prompt T2 (Gemini 4 Neon high)

```text
Read AGENTS.md, docs/TASK_CAY_THONG_3D.md, src/room.ts, src/memory.ts (onHover, setHover) and src/style.css.
Task T2: create src/roomHover.ts and attach it with memoryRoom.onHover. Desktop mouse only; never shown for touch or in ?calm (calm may show a static card without motion).
- stocking: a magnified card next to the stockings (flip sides to stay inside the viewport) that animates the 'stocking' sheet with drawCell and shows one short teaser line of the two wishes.
- globe: a round magnifier showing swirling snow over the preview photo (same picture openGlobe uses).
- line: a larger polaroid preview with its caption for effects.hoveredLineSlot, placed with effects.lineSlotBox(slot). Poll the slot each frame while 'line' is hovered.
- tree, cocoa, gramophone, trunk (show how many photos are inside), cat, letter: a small warm-paper hint card.
Use the existing palette (#fffaf0 paper, #5b2a26 ink, soft gold glow). DOM nodes and textContent only, never innerHTML. Animate only transform and opacity, 120–200 ms ease-out. The card must have pointer-events: none so clicks still reach the buttons. Hide it when a dialog opens or the room hides. Run npm run build, then check screenshots at 1440x800.
```

## Prompt T3 (Gemini 4 Carbon high)

```text
Read AGENTS.md, docs/TASK_CAY_THONG_3D.md, src/stage.ts (THREE.ColorManagement.enabled = false), src/memory.ts (openTree, prepare, own, trip), src/room.ts and src/story.ts (KEEPSAKES).
Task T3: create src/tree3d.ts, loaded with dynamic import('./tree3d') from openTree() in src/memory.ts. Keep the current 2D tree as the fallback if WebGL or the import fails.
- A stylized 3D Christmas tree that matches the warm watercolor room: layered pine, twinkling warm lights, ornaments, a slowly turning star, a few golden sparkles.
- A ring of polaroid frames orbiting the tree, using the recipient's decrypted album (this.own, fall back to this.trip). Drag or swipe to rotate with inertia. Hovering a frame slows the ring and lifts the frame. Clicking a frame zooms it into a viewer with its caption (textContent only) and previous/next buttons.
- Keep the five KEEPSAKES reachable (for example a "5 kỷ vật" toggle) and keep calling this.visit(k.id) and sound.lantern(i), so the 12-memory counter and the secret star still work.
- Phones and iOS: cap devicePixelRatio at 2, pause when the tab is hidden, and on close dispose every geometry, material and texture, then call renderer.dispose() and renderer.forceContextLoss(). Never touch the stage.ts renderer.
- ?calm / reduced motion: the ring stands still and arrows choose the photo.
Run npm run build and check 1440x800 and 390x844.
```

## Prompt T4 (Claude Code · Claude Opus high)

```text
Read AGENTS.md and docs/TASK_CAY_THONG_3D.md, then review the T1–T3 changes (src/fx.ts, src/memory.ts, src/anim.ts, src/roomHover.ts, src/tree3d.ts, src/style.css). Fix only concrete defects:
1. Opening and closing the 3D tree 10 times must not leak textures or blob URLs, and the stage.ts WebGL context must survive on iOS Safari.
2. Encrypted photos that finish decoding after the dialog has closed must not write to removed nodes or leak.
3. No innerHTML with gift or caption data, and npm run check passes.
4. The 12-memory counter, the secret star, cloud add/replace/delete and the touch scroll lock behave exactly as before.
Run npm run build.
```

## Prompt T5 (Gemini 4 Neon high)

```text
Read AGENTS.md. Do not edit code. Run Playwright against dist/ at 1440x800, 390x844 and 844x390, scene 7 is ?p=0.8662:
hover every room object on desktop; open, rotate, pick and zoom a photo in the 3D tree, switch to the five keepsakes, then close it, five times in a row; repeat with ?calm; on mobile check that a tap opens things and that nothing appears on hover.
Report problems with screenshots, most serious first.
```
