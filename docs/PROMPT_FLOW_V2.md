# Prompt Google Flow V2: hoạt ảnh, mở đầu, phòng kỷ niệm

Mỗi prompt đã đầy đủ, chỉ cần dán. Trang sẽ được xem chủ yếu **bằng điện thoại, quét QR khi gặp mặt**, nên nhóm **P (bản dọc 9:16)** quan trọng ngang nhóm A.

## Cách dùng chung

1. Model **Nano Banana 3**, tỷ lệ **16:9**, **tải bản 2K** (2720×1530). Riêng bản dọc 9:16 tải 2K (1530×2720). Các bảng Gemini tạo trước đây chỉ 1344×756 nên mờ.
2. Luôn đính ảnh mẫu ghi ở cột "Đính kèm". Ảnh mẫu phong cách là `s1-scene-16x9.png`; mèo thì thêm `cat-sheet.png` và `cat-extra-sheet.png`.
3. Mỗi bảng sprite là **một ảnh**, lưới **4 cột × 2 hàng, 7 khung**, ô cuối bên phải để trống (chỗ đó hay bị logo Gemini che).
4. Nền hồng `#FF00FF` thì tách nền như cũ. Bảng "nền đen" thì trang dùng chế độ cộng sáng, không cần tách.
5. Ô ảnh polaroid tô **xanh lá `#00FF00`**: code sẽ thay bằng ảnh bạn bè. Không dùng xanh lá cho vật khác.
6. Lưu vào `work/flow/` đúng tên file. Nếu một bảng các khung không giống nhau (khác cỡ, khác nét), tạo lại, đừng cố dùng.
7. Số lần tạo ước tính: 45 ảnh, mỗi ảnh 2 đến 3 lần thử, tức khoảng 90 đến 135 lượt. Bạn có hơn 1000 tín dụng nên làm hết trong 1 đến 2 ngày. Thứ tự: A, P, B, C, F, D, E.

## Bảng tổng hợp

| Nhóm | File | Lưới | Cỡ xuất | Dùng cho |
| :-: | :-- | :-: | :-: | :-- |
| A | `intro-envelope` | 1 ảnh đặc | 2720×1530 | Thay phong thư vẽ bằng code. Ô tem màu hồng sẽ được tự dò để đặt cảnh chạy vào đó. |
| A | `intro-stamps` | 3 cột × 1 hàng | 2720×1530 | Đóng dấu lên tem ở màn mở đầu; sáp niêm cho lá thư. |
| A | `anim-cat-pounce` | 4 × 2 (7 khung) | cell 320×256 | Bông nhảy vào tem ở màn mở đầu; cảnh 3 vồ lại lá thư. |
| A | `anim-cat-react` | 4 × 2 (7 khung) | cell 320×320 | Mọi lần chạm vào Bông ở 7 cảnh. |
| A | `anim-cat-idle` | 4 × 2 (7 khung) | cell 320×320 | Vòng lặp nền khi Bông đứng yên. |
| A | `s7-scene-16x9 (2K)` | 1 ảnh đặc | 2720×1530 | Ảnh cảnh 7 hiện chỉ 1344×756, mờ hơn 6 cảnh kia. Thử nút Upscale / tải 2K của Flow trước; chỉ khi không được mới dùng prompt này. |
| P | `s1-scene-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng bản 1080×1920) | Ảnh nền chính trên điện thoại, thay cho việc cắt giữa ảnh ngang. Tọa độ vật và Bông được đặt lại riêng cho bản dọc bằng công cụ ?edit. |
| P | `s2-scene-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng bản 1080×1920) | Ảnh nền chính trên điện thoại, thay cho việc cắt giữa ảnh ngang. Tọa độ vật và Bông được đặt lại riêng cho bản dọc bằng công cụ ?edit. |
| P | `s3-scene-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng bản 1080×1920) | Ảnh nền chính trên điện thoại, thay cho việc cắt giữa ảnh ngang. Tọa độ vật và Bông được đặt lại riêng cho bản dọc bằng công cụ ?edit. |
| P | `s4-scene-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng bản 1080×1920) | Ảnh nền chính trên điện thoại, thay cho việc cắt giữa ảnh ngang. Tọa độ vật và Bông được đặt lại riêng cho bản dọc bằng công cụ ?edit. |
| P | `s5-scene-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng bản 1080×1920) | Ảnh nền chính trên điện thoại, thay cho việc cắt giữa ảnh ngang. Tọa độ vật và Bông được đặt lại riêng cho bản dọc bằng công cụ ?edit. |
| P | `s6-scene-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng bản 1080×1920) | Ảnh nền chính trên điện thoại, thay cho việc cắt giữa ảnh ngang. Tọa độ vật và Bông được đặt lại riêng cho bản dọc bằng công cụ ?edit. |
| P | `s7-scene-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng bản 1080×1920) | Ảnh nền chính trên điện thoại, thay cho việc cắt giữa ảnh ngang. Tọa độ vật và Bông được đặt lại riêng cho bản dọc bằng công cụ ?edit. |
| B | `anim-cat-walk` | 4 × 2 (7 khung) | cell 320×256 | Thay 3 khung walk cũ để bước mượt hơn. |
| B | `anim-cat-sleep` | 4 × 2 (7 khung) | cell 320×256 | Cảnh 7: Bông ngủ, chạm vào thì giật mình. |
| B | `anim-letter` | 4 × 2 (7 khung) | cell 256×256 | Cảnh 2 lá thư bay; cảnh 1 gió cuốn. |
| B | `anim-letter-open` | 4 × 2 (7 khung) | cell 256×256 | Chạm tấm thiệp ở cảnh 7 / mở thư. |
| B | `anim-snowman` | 4 × 2 (7 khung) | cell 256×288 | Thay snowman1/2. Đáy người tuyết phải nằm đúng một đường chân cố định. |
| B | `anim-robin` | 4 × 2 (7 khung) | cell 192×192 | Thay robin1-3, thêm hót và mổ. |
| B | `anim-bells` | 4 × 2 (7 khung) | cell 256×256 | Cảnh 3 và cảnh 7. Mỗi khung giữ nguyên điểm treo ở giữa mép trên. |
| B | `anim-gift` | 4 × 2 (7 khung) | cell 256×256 | Cảnh 1, 5, 6, 7. |
| B | `anim-mailbox` | 4 × 2 (7 khung) | cell 256×320 | Cảnh 1. Cần xuất lại lớp `mid` không có hòm thư cũ. |
| B | `anim-owl` | 4 × 2 (7 khung) | cell 256×256 | Cảnh 3 (rừng đêm). |
| C | `anim-snowglobe` | 4 × 2 (7 khung) | cell 256×256 | Phòng 7: chạm để lắc, tuyết bay, mở kỷ niệm. |
| C | `anim-memory-trunk` | 4 × 2 (7 khung) | cell 320×320 | Phòng 7: ảnh bạn bè bay ra. Ô ảnh polaroid tô xanh lá phẳng để code thay ảnh thật vào. |
| C | `anim-polaroid-line` | 4 × 2 (7 khung) | cell 512×256 | Phòng 7: treo trên lò sưởi, chạm từng tấm xem ảnh. Ô ảnh tô xanh lá phẳng. |
| C | `anim-cocoa` | 4 × 2 (7 khung) | cell 192×192 | Phòng 7 và cảnh 5. |
| C | `anim-gramophone` | 4 × 2 (7 khung) | cell 256×256 | Phòng 7: chạm để bật nhạc hộp (âm thanh làm bằng code). |
| C | `anim-stocking` | 4 × 2 (7 khung) | cell 192×256 | Phòng 7: 2 tất; chạm thì đung đưa và lộ quà. |
| C | `s7-near` | 1 ảnh nền hồng | 2720×1530 | Để Bông nằm 'trong' phòng, có thứ che phía trước. |
| F | `anim-tree-lights` | 4 × 2 (7 khung) | cell 512×768 | Cảnh 7 và cảnh 5: chạm cây thì đèn chạy từ gốc lên ngọn. |
| F | `anim-bauble` | 4 × 2 (7 khung) | cell 320×320 | Mỗi quả cầu trên cây là một kỷ niệm: chạm thì mở ra thành khung ảnh vàng, ô ảnh xanh lá để code thay ảnh thật. |
| F | `anim-star-topper` | 4 × 2 (7 khung) | cell 256×256 | Chạm sao: sao sáng lên, bắn tia sáng, mở kết thúc bí mật. Dùng cộng sáng, không cần tách nền. |
| F | `frames-sheet` | 3 × 2 (6 khung khác nhau) | cell 640×640 | Khung để xem ảnh: polaroid, mề đay, gỗ, quả cầu, trái tim, ngôi sao. Ô ảnh xanh lá. |
| F | `memory-tree-close-16x9` | 1 ảnh đặc | 2720×1530 | Màn xem kỷ niệm khi chạm cây: camera lao vào tán cây. |
| F | `memory-tree-close-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng 1080×1920) | Bản dọc của ảnh trên cho điện thoại. |
| F | `album-page-16x9` | 1 ảnh đặc | 2720×1530 | Trang cuối: ảnh bạn bè dán lên như sổ lưu niệm. |
| F | `album-page-9x16` | 1 ảnh đặc | 1530×2720 (điện thoại dùng 1080×1920) | Bản dọc cho điện thoại. |
| F | `stickers-sheet` | 3 × 3 (8 cái) | cell 256×256 | Dán quanh ảnh khi xem kỷ niệm. |
| F | `gifts-stages` | 3 × 2 (5 hộp) | cell 320×320 | Xem xong mỗi kỷ niệm thì một hộp quà hiện dưới gốc cây. |
| F | `fx-confetti` | 4 × 2 (7 khung) | cell 256×256 | Khi mở một kỷ niệm hoặc kết thúc bí mật. |
| D | `fx-sparkle` | 4 × 2 (7 khung) | cell 128×128 | Dùng chế độ cộng sáng 'lighter' trong code, không cần tách nền. |
| D | `fx-snowpuff` | 4 × 2 (7 khung) | cell 192×192 | Chạm cành, chạm Bông, nhảy. |
| D | `fx-steam` | 4 × 2 (7 khung) | cell 128×192 | Quầy chợ, ống khói, cacao. |
| E | `postcard-qr` | 1 ảnh đặc | 1800×1200 | In khổ 10×15 cm. Ô hồng là chỗ dán mã QR; chữ thêm sau bằng Canva hoặc code. |


---

## A. Mở đầu và mèo (ưu tiên cao nhất)

### `work/flow/intro-envelope.png` — Phong thư màu nước (màn mở đầu)

16:9 · 1 ảnh đặc · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A cream cotton-paper envelope seen flat from the front, filling the whole frame edge to edge, with a red and green airmail striped border along all four edges, soft fold lines forming a shallow V on the lower half, gentle paper grain and a few tiny frost sparkles. At the right-centre of the envelope there is one stamp-sized rectangular window with a perforated white stamp edge, and the inside of that window is filled with flat solid bright magenta (#FF00FF). The left half stays calm and empty for a title. Wide 16:9. No text, no letters, no numbers, no watermark.
```

### `work/flow/intro-stamps.png` — Dấu bưu điện, sáp niêm, nơ (3 vật)

16:9 · 3 cột × 1 hàng · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A set of 3 separate objects in a row with wide empty gaps: (1) a round faded dark-red ink postmark made of a double circle with the inside left blank, plus five wavy cancellation lines extending to its right; (2) a round red sealing-wax seal with an embossed holly leaf; (3) a small red satin ribbon bow with two tails. Flat uniform solid bright magenta (#FF00FF) background, no shadows, no text, no letters, no numbers, no watermark. Keep everything inside the upper 75 percent of the image and leave the bottom-right corner empty.
```

### `work/flow/anim-cat-pounce.png` — Bông rình, vồ và ngậm thư (mở đầu + cảnh 3)

16:9 · 4 × 2 (7 khung) · đính kèm: **cat-sheet.png + cat-extra-sheet.png + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME white cat named Bong: fluffy white fur with cool blue-grey shading, pink inner ears and tiny pink nose, clear blue eyes, wearing ONLY a small berry-red collar with a tiny gold bell. Real animal proportions, strictly on four legs, NEVER standing upright, no human poses, no clothes. Strict side view facing RIGHT, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) stalking forward low with its belly close to the ground. (2) crouched with the rear wiggling and eyes locked forward. (3) springing off the hind legs. (4) airborne with the body stretched long and front paws reaching. (5) landing with both front paws pressed onto a small cream envelope with a red wax seal. (6) lifting the envelope in its mouth. (7) sitting proudly with the envelope held in its mouth. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-cat-react.png` — Bông phản ứng khi chạm

16:9 · 4 × 2 (7 khung) · đính kèm: **cat-sheet.png + cat-extra-sheet.png + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME white cat named Bong: fluffy white fur with cool blue-grey shading, pink inner ears and tiny pink nose, clear blue eyes, wearing ONLY a small berry-red collar with a tiny gold bell. Real animal proportions, strictly on four legs, NEVER standing upright, no human poses, no clothes. Strict side view facing RIGHT, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) crouching low ready to jump. (2) at the peak of a happy jump with the tail straight up. (3) landing with a soft squash. (4) shaking snow off its body with fur ruffled and head turned left. (5) shaking snow off its body with fur ruffled and head turned right. (6) meowing with the mouth open and bright eyes. (7) sitting with eyes closed in pure joy and a tiny smile. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-cat-idle.png` — Bông ngồi nhàn rỗi (thở, chớp mắt, vẫy đuôi)

16:9 · 4 × 2 (7 khung) · đính kèm: **cat-sheet.png + cat-extra-sheet.png + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME white cat named Bong: fluffy white fur with cool blue-grey shading, pink inner ears and tiny pink nose, clear blue eyes, wearing ONLY a small berry-red collar with a tiny gold bell. Real animal proportions, strictly on four legs, NEVER standing upright, no human poses, no clothes. Strict side view facing RIGHT, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) sitting upright breathing in with the chest slightly raised. (2) sitting upright breathing out with the chest relaxed. (3) slow blink with eyes closed. (4) tip of the tail flicking to the left. (5) tip of the tail flicking to the right. (6) one ear twitching backwards. (7) yawning with a wide open mouth and squeezed eyes. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/s7-scene-16x9 (2K).png` — Cảnh 7 độ phân giải cao

16:9 · 1 ảnh đặc · đính kèm: **s7-scene-16x9.png hiện tại + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. Recreate the attached living room scene at higher detail with the IDENTICAL composition: a cosy living room on Christmas Eve, stone fireplace with a warm fire in the centre, red stockings and a pine garland on the mantel, a decorated Christmas tree with warm lights on the left, a frosted window with falling snow on the right, an armchair with a knitted blanket, a round woven rug on a wooden floor, two wrapped gifts under the tree. Keep every object in exactly the same place and the same size as the reference. Wide 16:9. No text, no people, no animals, no watermark.
```


---

## P. Bản dọc cho điện thoại (quét QR là dùng bản này)

### `work/flow/s1-scene-9x16.png` — Bưu điện bản dọc cho điện thoại

9:16 · 1 ảnh đặc · đính kèm: **s1-scene-16x9.png (bản ngang của chính cảnh này) + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A small snowy village post office on Christmas Eve, wooden facade with glowing windows, a red mailbox beside the door, a low wooden fence and two stacked parcel crates, pine hills far behind, light snowfall. Vertical 9:16 composition made for a phone screen. Keep the main subject centred in the middle third, keep the top 25 percent calm and empty for a caption, leave a flat walkable snowy path across the lower quarter and keep the bottom 10 percent simple. Match the lighting, palette, objects and camera height of the attached landscape painting of this same scene exactly, only recomposed for a tall frame. No text, no letters, no people, no animals, no watermark.
```

### `work/flow/s2-scene-9x16.png` — Cầu gỗ bản dọc cho điện thoại

9:16 · 1 ảnh đặc · đính kèm: **s2-scene-16x9.png (bản ngang của chính cảnh này) + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A frozen stream winding down a snowy valley toward the viewer, a small arched wooden footbridge in the middle distance, a short wooden signpost on a rock at the right, dry reeds, village lights far away. Vertical 9:16 composition made for a phone screen. Keep the main subject centred in the middle third, keep the top 25 percent calm and empty for a caption, leave a flat walkable snowy path across the lower quarter and keep the bottom 10 percent simple. Match the lighting, palette, objects and camera height of the attached landscape painting of this same scene exactly, only recomposed for a tall frame. No text, no letters, no people, no animals, no watermark.
```

### `work/flow/s3-scene-9x16.png` — Rừng thông bản dọc cho điện thoại

9:16 · 1 ảnh đặc · đính kèm: **s3-scene-16x9.png (bản ngang của chính cảnh này) + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A deep blue pine forest at night, a narrow snowy path winding into the distance, a tiny snowy cabin among the pines, two big dark pine trunks at the left and right edges, tiny fireflies. Vertical 9:16 composition made for a phone screen. Keep the main subject centred in the middle third, keep the top 25 percent calm and empty for a caption, leave a flat walkable snowy path across the lower quarter and keep the bottom 10 percent simple. Match the lighting, palette, objects and camera height of the attached landscape painting of this same scene exactly, only recomposed for a tall frame. No text, no letters, no people, no animals, no watermark.
```

### `work/flow/s4-scene-9x16.png` — Hồ băng bản dọc cho điện thoại

9:16 · 1 ảnh đặc · đính kèm: **s4-scene-16x9.png (bản ngang của chính cảnh này) + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A wide frozen lake under a huge starry sky with northern lights, a small wooden cabin on the far shore, a snowy wooden dock with one storm lantern in the lower left. Vertical 9:16 composition made for a phone screen. Keep the main subject centred in the middle third, keep the top 25 percent calm and empty for a caption, leave a flat walkable snowy path across the lower quarter and keep the bottom 10 percent simple. Match the lighting, palette, objects and camera height of the attached landscape painting of this same scene exactly, only recomposed for a tall frame. No text, no letters, no people, no animals, no watermark.
```

### `work/flow/s5-scene-9x16.png` — Chợ Noel bản dọc cho điện thoại

9:16 · 1 ảnh đặc · đính kèm: **s5-scene-16x9.png (bản ngang của chính cảnh này) + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A cheerful Christmas market street with wooden stalls, snowy roofs and warm string lights, a decorated tree on the right, wrapped gifts and a basket of pine cones in the bottom corners, calm open sky above for hanging paper lanterns. Vertical 9:16 composition made for a phone screen. Keep the main subject centred in the middle third, keep the top 25 percent calm and empty for a caption, leave a flat walkable snowy path across the lower quarter and keep the bottom 10 percent simple. Match the lighting, palette, objects and camera height of the attached landscape painting of this same scene exactly, only recomposed for a tall frame. No text, no letters, no people, no animals, no watermark.
```

### `work/flow/s6-scene-9x16.png` — Cửa nhà bản dọc cho điện thoại

9:16 · 1 ảnh đặc · đính kèm: **s6-scene-16x9.png (bản ngang của chính cảnh này) + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A cosy cottage front door with a green wreath and warm light spilling out, thick snow on the roof, a porch step with wrapped presents on both sides and a small lantern. Vertical 9:16 composition made for a phone screen. Keep the main subject centred in the middle third, keep the top 25 percent calm and empty for a caption, leave a flat walkable snowy path across the lower quarter and keep the bottom 10 percent simple. Match the lighting, palette, objects and camera height of the attached landscape painting of this same scene exactly, only recomposed for a tall frame. No text, no letters, no people, no animals, no watermark.
```

### `work/flow/s7-scene-9x16.png` — Phòng lò sưởi bản dọc cho điện thoại

9:16 · 1 ảnh đặc · đính kèm: **s7-scene-16x9.png (bản ngang của chính cảnh này) + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A cosy living room on Christmas Eve: stone fireplace with a warm fire in the centre, red stockings and a pine garland on the mantel, a decorated tree with warm lights on the left, a frosted window with falling snow on the right, an armchair with a knitted blanket, two wrapped gifts under the tree Vertical 9:16 composition made for a phone screen. Keep the main subject centred in the middle third, keep the top 25 percent calm and empty for a caption, leave an open round woven rug on a wooden floor across the lower quarter and keep the bottom 10 percent simple. Match the lighting, palette, objects and camera height of the attached landscape painting of this same scene exactly, only recomposed for a tall frame. No text, no letters, no people, no animals, no watermark.
```


---

## B. Đạo cụ có hoạt ảnh

### `work/flow/anim-cat-walk.png` — Bông đi trọn một chu kỳ bước

16:9 · 4 × 2 (7 khung) · đính kèm: **cat-sheet.png + cat-extra-sheet.png + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME white cat named Bong: fluffy white fur with cool blue-grey shading, pink inner ears and tiny pink nose, clear blue eyes, wearing ONLY a small berry-red collar with a tiny gold bell. Real animal proportions, strictly on four legs, NEVER standing upright, no human poses, no clothes. Strict side view facing RIGHT, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) walking, right front paw and left hind paw stretched forward (contact pose). (2) walking, body lowest, weight on the front paw. (3) walking, legs passing under the body. (4) walking, body highest, rear paw pushing off. (5) walking, left front paw and right hind paw stretched forward (contact pose). (6) walking, legs passing under the body, other side. (7) walking, body highest, other side pushing off. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-cat-sleep.png` — Bông ngủ rồi thức dậy (cảnh 7)

16:9 · 4 × 2 (7 khung) · đính kèm: **cat-sheet.png + cat-extra-sheet.png + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME white cat named Bong (fluffy white fur with cool blue-grey shading, pink inner ears and nose, red collar with a tiny gold bell), a real animal, strict side view facing RIGHT, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) curled up in a round ball sleeping, chest slightly raised (breathing in). (2) curled up sleeping, chest slightly lowered (breathing out). (3) curled up sleeping with one ear twitching. (4) one blue eye opening sleepily. (5) head lifted, startled with wide open eyes. (6) stretching with front legs stretched forward and rear raised. (7) sitting up awake with a gentle smile. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-letter.png` — Lá thư bay trong gió

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of a cream envelope sealed with a red wax seal and a thin red ribbon, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) flat and facing us. (2) tilted 20 degrees. (3) tilted 45 degrees with one corner curling. (4) turning edge-on, very thin. (5) tilted the opposite way. (6) tumbling upside down. (7) floating flat and softly glowing. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-letter-open.png` — Lá thư mở ra

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of a cream envelope with a red wax seal opening, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) sealed and flat. (2) the wax seal cracking with a tiny glow. (3) the flap lifting. (4) the flap fully open. (5) a blank paper sliding up out of the envelope. (6) the paper unfolding. (7) the open blank paper glowing warmly with a few golden sparkles. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-snowman.png` — Người tuyết (đứng đúng chân)

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME small snowman with a carrot nose, two coal eyes, a red knitted scarf, a little dark hat and two twig arms, standing on flat ground, the bottom of its base touching exactly the same line in every frame, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) standing still. (2) blinking. (3) squashing down before a jump. (4) jumping with both twig arms up. (5) landing with a soft squash. (6) the hat lifted off and tilted. (7) waving a twig arm while the scarf flutters. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-robin.png` — Chim cổ đỏ

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME small European robin with an orange-red breast, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) perched upright. (2) perched with the head turned. (3) pecking downwards. (4) singing with the beak open. (5) wings half open taking off. (6) flying with the wings raised. (7) flying with the wings lowered. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-bells.png` — Chùm chuông vàng

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME cluster of two golden bells tied with a red ribbon and a sprig of holly, the hanging point at the same spot at the top of every cell, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) hanging still. (2) swinging a little to the left. (3) swinging far to the left. (4) back to the centre. (5) swinging far to the right. (6) swinging a little to the right. (7) ringing with three small golden sparkles around it. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-gift.png` — Hộp quà mở nắp

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME gift box wrapped in green paper with a cream ribbon and bow, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) closed. (2) closed with a small sparkle. (3) the lid lifting slightly. (4) the lid tilting open. (5) the lid flying up. (6) warm golden light and a golden star rising out. (7) the open empty box with a soft glow. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-mailbox.png` — Hòm thư đỏ bưu điện

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME red wooden post-office mailbox on a short wooden post with a small red flag, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) closed with the flag down. (2) the flag flicking up. (3) the flag fully up. (4) the door opening. (5) two cream envelopes popping out. (6) the envelopes flying upward. (7) the door closing with the flag up. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-owl.png` — Cú tuyết trên cành thông

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME small snowy owl perched on a short snowy pine branch, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) perched with the eyes open. (2) blinking. (3) the head turned to the right. (4) the head turned to the left. (5) the wings half open. (6) the wings fully open. (7) settling back with its feathers puffed up. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```


---

## C. Phòng kỷ niệm (cảnh 7)

### `work/flow/anim-snowglobe.png` — Quả cầu tuyết kỷ niệm

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME small glass snow globe with a tiny snowy cottage inside, standing on a round wooden base, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) still. (2) tilted left while being shaken. (3) tilted right while being shaken. (4) snow swirling. (5) snow swirling densely. (6) snow slowly settling. (7) still and sparkling. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-memory-trunk.png` — Rương kỷ niệm mở ra, ảnh bay lên

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME old wooden treasure trunk with brass corners tied with a red ribbon. The photo area of every polaroid is filled with flat solid bright green (#00FF00), arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) closed. (2) the lid cracking open with warm light. (3) the lid half open. (4) the lid fully open. (5) three polaroid photos popping up. (6) the polaroid photos floating higher. (7) the polaroid photos fanned out above the trunk. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-polaroid-line.png` — Dây ảnh polaroid treo tường

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME twine string hung in a gentle curve holding 4 polaroid photo frames with small wooden clothes pegs, the photo area of every polaroid filled with flat solid bright green (#00FF00), both ends of the string fixed at the same points in every frame, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) hanging still. (2) swaying slightly left. (3) swaying slightly right. (4) swinging far left. (5) swinging far right. (6) with a slight twist. (7) settling back. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-cocoa.png` — Cốc cacao bốc hơi

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME ceramic mug of hot cocoa with marshmallows and a cinnamon stick on a small saucer, with soft steam wisps whose shapes change in every frame, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) steam wisps rising straight. (2) steam curling left. (3) steam curling right. (4) steam splitting in two. (5) steam thin and high. (6) steam thick and low. (7) steam curling gently. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-gramophone.png` — Máy hát đĩa than

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME vintage brass-horn gramophone with a black vinyl record that has one small red mark on its label, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) the record with the red mark at 12 o'clock. (2) the red mark at 2 o'clock. (3) the red mark at 4 o'clock. (4) the red mark at 6 o'clock. (5) the red mark at 8 o'clock. (6) the red mark at 10 o'clock. (7) the needle arm lifting slightly. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-stocking.png` — Tất đỏ đung đưa

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME red knitted Christmas stocking with a white cuff hanging from a hook, a candy cane peeking out of it, the hook at the same spot at the top of every cell, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) hanging still. (2) swinging a little to the left. (3) swinging far to the left. (4) back to the centre. (5) swinging far to the right. (6) swinging a little to the right. (7) a small wrapped present peeking out of the top. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/s7-near.png` — Lớp gần của phòng 7 (giỏ củi, chăn)

16:9 · 1 ảnh nền hồng · đính kèm: **s7-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. Foreground only: a wicker basket of firewood in the bottom-left corner and a folded knitted cream blanket draped over a stool in the bottom-right corner, both bleeding off the frame, under 25 percent of the height. Match the lighting and palette of the attached living room. Wide 16:9 frame. Everything else is a flat solid bright magenta (#FF00FF) background with no scenery and no shadows. Crisp clean edges, no white outline, no text, no watermark.
```


---

## F. Cây kỷ niệm (chạm cây thông để xem ảnh)

### `work/flow/anim-tree-lights.png` — Cây thông bật đèn lần lượt

16:9 · 4 × 2 (7 khung) · đính kèm: **s7-scene-16x9.png + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME tall Christmas fir tree standing in a wooden tub, decorated with a pine garland, red and gold glass baubles, small candles and many tiny warm lights, a golden star on top, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) all lights dim and off. (2) only the bottom lights lit. (3) the lights lit up to the middle. (4) all the lights lit. (5) all lights brighter with a warm glow around the tree. (6) every second light brighter in an alternating pattern. (7) the other lights brighter in the opposite pattern and the star flashing. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-bauble.png` — Quả cầu thủy tinh mở ra thành khung ảnh

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME large red glass Christmas bauble with a golden cap hanging from a thin golden thread; when it opens it becomes a round golden locket frame and the photo area is filled with flat solid bright green (#00FF00) with nothing inside, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) hanging still. (2) swinging left. (3) swinging right. (4) spinning edge-on. (5) splitting open like a locket. (6) opened wide showing the golden round frame. (7) the golden frame floating larger with a few sparkles. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/anim-star-topper.png` — Ngôi sao đỉnh cây (nền đen)

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of the SAME golden five-point Christmas star tree topper with a soft glow, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) still with a faint glow. (2) a small glow pulse. (3) a big glow pulse. (4) long soft light rays. (5) a sparkle trail shooting upward. (6) a burst of tiny stars. (7) a fading glow. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid pure black (#000000) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/frames-sheet.png` — 6 kiểu khung ảnh trống

16:9 · 3 × 2 (6 khung khác nhau) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A set of 6 different empty photo frames in a grid of 3 columns by 2 rows: (1) a white polaroid with a strip of washi tape, (2) a golden oval locket, (3) a rustic wooden frame with a holly sprig, (4) a round red bauble frame, (5) a heart-shaped frame, (6) a five-point star frame. In every frame the photo area is filled with flat solid bright green (#00FF00) with nothing inside. Wide empty gaps, nothing touching, keep everything inside the upper 80 percent of the image and leave the bottom-right corner empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/memory-tree-close-16x9.png` — Cận cảnh trong tán cây (nền xem kỷ niệm)

16:9 · 1 ảnh đặc · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A close-up from inside a large decorated Christmas fir tree: dense green branches filling the frame, red and gold baubles, small candles, glowing warm fairy lights and soft golden bokeh, with a calm slightly darker area in the middle for photo frames to appear, and a few empty golden hooks on the branches. Wide 16:9. No text, no people, no animals, no watermark.
```

### `work/flow/memory-tree-close-9x16.png` — Cận cảnh trong tán cây bản dọc

9:16 · 1 ảnh đặc · đính kèm: **memory-tree-close-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. The same close-up from inside a large decorated Christmas fir tree recomposed vertically 9:16: dense green branches, red and gold baubles, candles, warm fairy lights and soft golden bokeh, a calm slightly darker area in the middle third for photo frames, empty golden hooks on the branches. No text, no people, no animals, no watermark.
```

### `work/flow/album-page-16x9.png` — Trang album kỷ niệm cuối truyện

16:9 · 1 ảnh đặc · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A cosy scrapbook album page seen from above: warm cream linen paper with soft kraft-paper corners, a few torn washi tape strips at the corners, faint watercolor snowflakes and holly sprigs painted near the edges, lots of calm empty space in the middle. Wide 16:9. No text, no letters, no photographs, no people, no watermark.
```

### `work/flow/album-page-9x16.png` — Trang album bản dọc

9:16 · 1 ảnh đặc · đính kèm: **album-page-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. The same cosy scrapbook album page recomposed vertically 9:16: warm cream linen paper, kraft corners, torn washi tape strips at the corners, faint watercolor snowflakes and holly near the edges, calm empty space in the middle. No text, no letters, no photographs, no people, no watermark.
```

### `work/flow/stickers-sheet.png` — Hình dán trang trí album (8 cái)

16:9 · 3 × 3 (8 cái) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A set of 8 separate watercolor stickers with a thin white border, in a grid of 3 columns by 3 rows with the last cell empty: a golden star, a red heart, a holly sprig with berries, a candy cane, a knitted red mitten, a blue snowflake, a gingerbread man, a golden bell. Wide empty gaps, nothing touching, keep everything inside the upper 80 percent of the image and leave the bottom-right corner empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/gifts-stages.png` — 5 hộp quà xếp dưới cây (mỗi kỷ niệm xem xong thêm một hộp)

16:9 · 3 × 2 (5 hộp) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A set of 5 different wrapped gift boxes in a grid of 3 columns by 2 rows with the last cell empty: a tall green box with a cream ribbon, a small red box with a gold bow, a round blue hat box with a white ribbon, a flat cream box with a red ribbon, a medium kraft-paper box tied with twine and a holly sprig. Wide empty gaps, nothing touching, keep everything inside the upper 80 percent of the image and leave the bottom-right corner empty. Flat uniform solid bright magenta (#FF00FF) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/fx-confetti.png` — Pháo giấy vàng (nền đen)

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of a burst of soft golden and red confetti and tiny ribbons spreading outward, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) a small dense burst. (2) a growing burst. (3) a wide burst. (4) a very wide burst with falling pieces. (5) pieces falling and drifting. (6) a few pieces left. (7) two last pieces. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid pure black (#000000) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```


---

## D. Hiệu ứng (nền đen, cộng sáng trong code)

### `work/flow/fx-sparkle.png` — Lấp lánh (nền đen)

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of a soft golden four-point sparkle star twinkling, growing from a tiny glint to a big bright star and fading, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) a tiny glint. (2) a small star. (3) a medium star. (4) a large bright star with thin rays. (5) the brightest star. (6) a fading star. (7) a last tiny glint. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid pure black (#000000) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/fx-snowpuff.png` — Bụi tuyết bung ra (nền đen)

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of a puff of powder snow bursting outward and dissolving, soft white and pale blue, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) a small dense puff. (2) a growing puff. (3) a large puff with flying flakes. (4) a wide cloud of flakes. (5) thinning flakes. (6) a few drifting flakes. (7) two last flakes. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid pure black (#000000) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```

### `work/flow/fx-steam.png` — Hơi nóng / khói (nền đen)

16:9 · 4 × 2 (7 khung) · đính kèm: **s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A sprite sheet of 7 animation frames of soft white-grey steam wisps rising from a single point at the bottom centre of the cell, arranged in a clean grid of 4 columns by 2 rows, played in order left to right then top to bottom. (1) a short wisp. (2) a taller wisp curling left. (3) a tall wisp curling right. (4) a split wisp. (5) a thin high wisp. (6) a thick low wisp. (7) a fading wisp. Every frame is drawn at exactly the same size, at the same position inside its cell and on the same ground line, only the pose changes, so the frames can be played as an animation. Wide empty margins, nothing touching, the bottom-right cell is left completely empty. Flat uniform solid pure black (#000000) background everywhere, no ground, no shadows, no grid lines, no text, no numbers, no watermark.
```


---

## E. Thiệp in có mã QR

### `work/flow/postcard-qr.png` — Thiệp có QR để đưa khi gặp mặt

3:2 (nếu không có thì 4:3) · 1 ảnh đặc · đính kèm: **cat-sheet.png + cat-extra-sheet.png + s1-scene-16x9.png**

```text
Hand-painted watercolor storybook illustration on textured cotton paper with crisp warm-brown ink outlines, muted cream, pine green and berry-red accents, matching the painting style of the attached reference exactly. A printable Christmas postcard, landscape 3:2, with a thin cream border. The white cat Bong (fluffy white fur with cool blue-grey shading, pink inner ears and nose, red collar with a tiny gold bell, a real animal on four legs) sits in the snow at the lower left looking up toward a glowing paper lantern, with snowy pine branches framing the top corners and a few warm lights. At the right side there is one square window with flat solid bright magenta (#FF00FF) inside it, kept completely empty for a QR code. A calm empty band along the bottom for a handwritten line. No text, no letters, no numbers, no watermark.
```

---

## Kiểm trước khi nhận ảnh

- 7 khung cùng một vật, cùng cỡ, cùng đường chân.
- Mèo không đứng bằng hai chân, không có chữ, không có logo.
- Viền không còn màu hồng; nền đen thì không có vệt xám.
- Ô polaroid là xanh lá phẳng, không có hình bên trong.
