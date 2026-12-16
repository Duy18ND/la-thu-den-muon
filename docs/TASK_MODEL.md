# Việc còn lại, theo thứ tự (ĐÃ DUYỆT 15/12/2026, chưa bắt đầu làm)

Ngày tặng: **25/12/2026**. Cách tặng: **gặp mặt, đưa mã QR, bạn bè quét bằng điện thoại**. Vì vậy điện thoại là màn hình chính, máy tính chỉ là phụ.
Một thời điểm chỉ một công cụ sửa code. Claude chọn model bằng `/model`. Không có Gemini 4 Neon thì chọn Gemini 4 Hydrogen.
Prompt tạo ảnh nằm trong `docs/PROMPT_FLOW_V2.md` (45 ảnh).

**Đã xong:** 7 cảnh, mèo Bông, 5 kỷ vật, tương tác chạm, âm thanh, hộp thư, trang tạo link.

## Đã chốt

| Điều | Quyết định |
| :--- | :--- |
| Điện thoại | Tối ưu hết mức. Quét QR rồi thấy cảnh 1 trong khoảng 3 giây trên 4G |
| Ảnh cho điện thoại | Bản dọc 9:16 làm riêng cho 7 cảnh. File ảnh ngang gốc giữ nguyên cho máy tính |
| Ảnh bạn bè | Dùng ảnh thật có sẵn làm ảnh minh họa người thật. Ảnh bị mã hóa, khóa nằm trong link, không lên Git |
| Link và QR | Link ngắn (ví dụ `?f=ab12cd`) để mã QR thưa, dễ quét. Tên và lời chúc đọc từ file, không nhét vào link |
| Tạo ảnh | Gói trả phí, hơn 1000 tín dụng, đủ cho cả 45 ảnh |
| Chế độ siêu khó | Tùy chọn `?thu-thach`, không chặn đường đọc thư |

## Bảng việc

| Xong | Việc | Việc cần làm | Ai làm |
| :---: | :---: | :--- | :--- |
| [x] | 1 | Tạo ảnh Flow nhóm A và P (đã có đủ trong `work/flow/`) | Bạn |
| [x] | 2 | Đo và giảm bộ nhớ, tải nhanh cho điện thoại | performance-engineer · Claude Sonnet 5.5 high |
| [x] | 3 | Nền móng: đặt vật vào đúng lớp, `?edit`, bảng hoạt ảnh, bố cục dọc | 3d-webgl-engineer + 2d-motion-engineer · Claude Opus 5.5 high |
| [x] | 4 | Link ngắn, mã QR, trang tạo link | web-frontend-engineer · Claude Sonnet 5.5 high |
| [x] | 5 | Màn mở đầu "tem sống", Bông nhảy vào tem | motion-art-director + 2d-motion-engineer · Claude Sonnet 5.5 high |
| [x] | 6 | Chuyển cảnh mượt, hai cái đặc trưng | motion-art-director + 3d-webgl-engineer · Claude Sonnet 5.5 high |
| [x] | 7 | Gắn bản dọc, đặt lại vật cho từng cảnh | 2d-motion-engineer · Claude Sonnet 5.5 high |
| [x] | 8 | Tạo ảnh Flow nhóm B, C, F, D, E (đã có đủ trong `work/flow/`) | Bạn |
| [x] | 9a | Xử lý 45 ảnh mới thành file nhẹ (`animSheet`, bản dọc, nửa trái/phải) | Gemini 4 Neon medium (chỉ sửa `tools/`) |
| [x] | 9b | Gắn hoạt ảnh đạo cụ và phản ứng chạm | 2d-motion-engineer · Claude Sonnet 5.5 high |
| [x] | 10 | Phòng kỷ niệm và ảnh bạn bè mã hóa | ui-ux-motion-pro + web-frontend-engineer · Claude Opus 5.5 high |
| [x] | 11 | Kết thúc bí mật và `?thu-thach` | web-frontend-engineer · Claude Sonnet 5.5 medium |
| [x] | 12 | Nhạc nền | Gemini 4 Neon medium |
| [x] | 13 | Rà soát code | code-reviewer · Claude Opus 5.5 high |
| [ ] | 14 | Kiểm thử trên máy thật, trong Zalo và Messenger | web-qa-engineer + bạn · Gemini 4 Neon high |
| [ ] | 15 | Đăng bản cuối, tạo link từng người, in thiệp QR | Bạn (mình hỏi trước khi đăng) |

## Chia việc theo model

Quy tắc: một lúc chỉ một model sửa code. Làm xong thì chạy `npm run build`, tick bảng trên rồi mới đổi model. Việc của bạn (ảnh, ảnh thật, đăng bản) chạy song song được vì không sửa code.

| Model | Việc nhận | Được sửa | Không được sửa |
| :--- | :--- | :--- | :--- |
| **Claude Opus 5.5 high** (việc lõi, dễ vỡ, bảo mật) | 3 nền móng · 10 phòng kỷ niệm và ảnh mã hóa · 13 rà soát | `src/stage.ts`, `src/fx.ts`, `src/main.ts`, `src/story.ts`, file mới (`anim.ts`, `memory.ts`, `tools/process-photos.mjs`) | `public/assets/*` (chỉ tạo bằng script) |
| **Claude Sonnet 5.5 high** (làm theo thiết kế có sẵn) | 2 tối ưu điện thoại · 4 link ngắn và QR · 5 mở đầu · 6 chuyển cảnh · 7 gắn bản dọc · 9b hoạt ảnh đạo cụ | `src/*` cần cho việc đó, `tao-link.html`, `index.html` | `tools/process-photos.mjs`, phần mã hóa ảnh |
| **Claude Sonnet 5.5 medium** | 11 kết thúc bí mật | `src/main.ts`, `src/story.ts` | phần còn lại |
| **Gemini 4 Neon** (đã làm tốt việc ảnh và kiểm thử) | 9a xử lý ảnh · 12 nhạc nền · 14 kiểm thử | 9a: `tools/anim-sheets.mjs`, `public/assets/anim/`, `public/assets/*-phone.webp`. 12: `src/sound.ts`, `public/assets/audio/`. 14: không sửa code, chỉ báo lỗi | `src/*` (trừ `src/sound.ts` ở việc 12), `package.json` |
| **Bạn** | 1 và 8 tạo ảnh Flow · ảnh thật từng bạn · danh sách người nhận · 15 đăng và tặng · thử trên điện thoại thật | `work/`, `work/photos/` | |

Thứ tự code: 2 → 3 → 4 → 5 → 6 → 7 → 9a → 9b → 10 → 11 → 12 → 13 → 14. Việc 9a chỉ chạm `tools/` và `public/assets/anim/` nên làm lúc Claude đang nghỉ, không làm cùng lúc với việc sửa `src/`.

Mỗi lần bàn giao ghi vài dòng cuối file `docs/NHAT_KY.md` (làm gì, file nào đổi, còn gì dở) để model sau đọc.

Ảnh (việc 1 và 8) đã xong đủ 45 ảnh. Việc 9b cần 9a xong trước.

## Lịch

| Ngày | Việc |
| :--- | :--- |
| 15–16/12 | Việc 2 (đo trên điện thoại thật, đăng bản preview riêng nếu bạn đồng ý) |
| 16–18/12 | Việc 3 và 4 |
| 18–20/12 | Việc 5, 6, 7 |
| 20–22/12 | Việc 9a, 9b và 10 |
| 22–23/12 | Việc 11, 12 |
| 23/12 | **Đóng băng tính năng.** Việc 13 và 14 |
| 24/12 | Việc 15: đăng, tạo link, thử từng link, in thiệp |
| 25/12 | Tặng |

Từ 24/12 không đăng đè lên bản đang chạy. Nếu có sửa thì đăng bản preview rồi mới đổi.

## Bạn cần chuẩn bị

- Ảnh thật của từng bạn (3 đến 6 ảnh mỗi người, đã hỏi ý) để trong `work/photos/<tên>/`. Thư mục `work/` không lên Git.
- Danh sách bạn nhận: tên và lời chúc riêng.
- Một chiếc điện thoại yếu (ưu tiên iPhone đời cũ và một máy Android tầm trung) để thử.

## 1. Tạo ảnh Flow nhóm A và P (Bạn)

Mở `docs/PROMPT_FLOW_V2.md`, làm nhóm A (phong thư, dấu bưu điện, 3 bảng mèo, cảnh 7 bản 2K), rồi nhóm P (7 cảnh dọc 9:16). Tải bản 2K, lưu vào `work/flow/` đúng tên file, rồi báo mình.

Xong khi: ảnh không còn viền hồng, 7 khung của mỗi bảng cùng cỡ.

## 2. Tối ưu điện thoại (Claude Sonnet 5.5 · high)

Xong khi: cảnh 1 hiện trong 3 giây trên 4G, lăn hết truyện không tự tải lại, bộ nhớ đồ họa dưới 120 MB.

```text
Read AGENTS.md and docs/TASK_MODEL.md. Measure first, change nothing yet: load time on throttled 4G, texture memory, frame times and JS heap on a mobile viewport. Then propose a plan to get the first scene visible in under 3 seconds and GPU memory under 120 MB: load scene 1 first and stream the rest while the intro plays, shrink textures only at runtime on phones, lower the overlay canvas pixel ratio to 1.5, cache gradients. Keep the original image files untouched. Wait for my approval before editing.
```

## 3. Nền móng (Claude Opus 5.5 · high)

Xong khi: người tuyết đứng đúng chân, bị đá che đúng chỗ, ở ngang và dọc.

```text
Read AGENTS.md. Props are drawn on the 2D overlay above every layer, so foreground rocks cannot occlude them and positions are guessed. Plan, then implement: (1) actors that live inside the Three.js stage as children of the layer they stand on, with a foot anchor, height in image units and a shared contact shadow; (2) a dev-only ?edit mode that drags props and prints layer, u, v, height for landscape and portrait; (3) a data-driven sprite animation table with clips idle, hover, tap and story (story is a pure function of scroll progress p; calm mode uses frame 0). Move the snowman first as the test. Do not break stage.project(). Run npm run build.
```

## 4. Link ngắn, QR, tạo link (Claude Sonnet 5.5 · high)

Xong khi: mã QR dưới 60 ký tự đường dẫn, quét một lần là mở, mỗi người ra đúng tên và lời chúc.

```text
Read AGENTS.md. Replace the long #g= payload with short links like ?f=ab12cd that read the name and wish from a gifts.json generated by a script (random ids, never in Git if it holds private text). Keep textContent only. Extend tao-link.html to add a person, show a QR code image and let me download it. Keep #g= working as a fallback. Run npm run build.
```

## 5. Màn mở đầu (Claude Sonnet 5.5 · high)

Xong khi: cảnh 1 chạy thật trong con tem, dấu mực đóng xuống, Bông nhảy vào tem, lăn ngược thì tua lại đúng.

```text
Read AGENTS.md. Rebuild the opening: the stamp window shows scene 1 live (not a static texture), an ink postmark stamps down (scale 1.6 to 1, rotate -14 to -8 degrees, 0.2 of intro), Bong walks in, crouches and pounces into the stamp (0.38 to 0.48), then the zoom runs from 0.42 to 1.0 with cubic-bezier(0.65,0,0.35,1). Raise INTRO from 1.1 to 1.6. Everything is a pure function of p except the title writing-on. Use the existing cat sprites; use public/assets/anim files if present. Run npm run build.
```

## 6. Chuyển cảnh (Claude Sonnet 5.5 · high)

Xong khi: mỗi chuyển cảnh có đường cong riêng, lăn ngược đúng, chế độ `?calm` chuyển bằng mờ dần.

```text
Read AGENTS.md. In src/stage.ts give each of the 6 transitions its own easing and add two signature ones: the letter flies across the cut from scene 1 to 2 (bezier from uv (0.6,0.55) to (0.4,0.45), peak y 0.25), and an aurora-edged wipe from scene 4 to 5. Make 5 to 6 bloom out of the five lantern positions. All a pure function of p. Run npm run build and check at mobile and desktop sizes.
```

## 7. Gắn bản dọc (Claude Sonnet 5.5 · high)

Xong khi: trên điện thoại dọc, 7 cảnh dùng ảnh 9:16, mọi vật và Bông đứng đúng chỗ.

```text
Read AGENTS.md. Load assets/sN-scene-9x16 on portrait phones and the 16:9 art elsewhere, and crop the mid and near layers into left and right halves for phones. Use ?edit to re-place every prop and the cat per orientation. Check 390x844, 360x640, 412x915 and 844x390.
```

## 8. Tạo ảnh Flow nhóm B, C, F, D, E (Bạn)

Làm tiếp trong `docs/PROMPT_FLOW_V2.md`. Nếu một bảng lỗi, cứ bỏ qua: code vẫn có hoạt ảnh dự phòng.

## 9a. Xử lý ảnh mới (Gemini 4 Neon · medium)

Xong khi: `public/assets/anim/`, bản dọc `-phone` 1080x1920 và nửa trái/phải của lớp mid, near đã có, tổng dưới 20 MB, `node tools/process-art.mjs` chạy lại không lỗi.

```text
Read AGENTS.md and work/README.md. Only edit tools/ and write into public/assets. Do not touch src/ or package.json. tools/anim-sheets.mjs already exports fixed-cell sheets to public/assets/anim/<id>.webp (snowman is done): add one SHEETS row per remaining anim-* image, and an option that skips keying for black-background sheets. Copy the printed aspect, foot and body numbers of every sheet into docs/NHAT_KY.md. Do not run tools/process-art.mjs (it would export s7-near, which belongs to the new scene 7). Export portrait scenes s1..s7-scene-9x16 as 1080x1920 webp and split mid and near layers into left and right halves for phones. Report sizes per file.
```

## 9b. Hoạt ảnh đạo cụ (Claude Sonnet 5.5 · high)

Xong khi: mọi vật chạm được đều có hoạt ảnh và âm thanh, vật nào cũng đứng đúng chân.

```text
Read AGENTS.md. Sheets are already exported to public/assets/anim by task 9a. Register each one in src/anim.ts with idle, hover, tap (and story) clips, then place it in src/actors.ts with ?edit for land and port and fall back to code animation if a sheet is missing. Black-background sheets use lighter blending, no keying.
```

## 10. Phòng kỷ niệm và ảnh mã hóa (Claude Opus 5.5 · high)

Xong khi: mọi vật trong phòng chạm được, ảnh thật hiện đúng người, ai lấy được file ảnh mà không có link thì không xem được.

```text
Read AGENTS.md. Build the memory room in scene 7: a hotspot registry, DOM buttons placed with stage.project(), one shared dialog using textContent only, a visited counter n/12, cat dream bubble replaying the 7 scenes, the five keepsakes hung on the tree, a polaroid string and a memory trunk. Add tools/process-photos.mjs: reads work/photos/<name>/, resizes with sharp, strips EXIF and GPS, encrypts each photo with AES-GCM using a random key per person, writes random-named files to public/photos. The key goes in the link hash (#k=), decrypt with WebCrypto in the browser. Add a check that fails if public/photos or work/ is tracked by Git.
```

## 11. Kết thúc bí mật (Claude Sonnet 5.5 · medium)

Xong khi: chạm hết 12 điểm và thắp đủ đèn thì mở tấm thiệp bí mật. Không làm cũng không sao.

## 12. Nhạc nền (Gemini 4 Neon · medium)

Cần: file nhạc được phép dùng. Xong khi: tắt mặc định, bật được, chạy trên iPhone, dừng khi ẩn tab.

```text
Read AGENTS.md. Add background music from public/assets/audio/music.mp3, off by default, with the existing sound button, pause when the tab is hidden, start after the first tap on iOS. Also pause the Web Audio effects when the tab is hidden. Run npm run build.
```

## 13. Rà soát (Claude Opus 5.5 · high)

Xong khi: không còn `innerHTML` với dữ liệu từ link, không có ảnh hay khóa nào trong Git.

## 14. Kiểm thử (Gemini 4 Neon · high)

Xong khi: không còn lỗi chặn trên iPhone, Android, trong Zalo và Messenger, từ mã QR thật.

```text
Read AGENTS.md. Test the whole story at 390x844, 360x640, 820x1180, 844x390 and 1440x800, including ?calm, rotation, a QR-opened short link, the letter dialog, the memory room and photo decryption with a wrong key. Report bugs with screenshots, most serious first. Do not edit code.
```

## 15. Đăng bản cuối và tặng (Bạn)

1. Đăng bản đã đóng băng lên chỗ mới, không đè lên bản cũ.
2. Tạo link và mã QR cho từng người, thử quét bằng đúng loại điện thoại của họ.
3. In thiệp có mã QR (nhóm E), mang theo một điện thoại dự phòng có sẵn trang.
