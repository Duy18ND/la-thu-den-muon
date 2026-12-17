# Nhật ký bàn giao

Mỗi model ghi cuối file: ngày, việc số mấy, file đã đổi, kết quả `npm run build`, còn gì dở.

- 15/12/2026: Claude dọn ảnh. 45 ảnh mới nằm trong `work/flow/` (xem `work/README.md`). Chưa sửa code. Việc kế tiếp: việc 2.

- 15/12/2026: Claude (việc 2): chỉ đo, không sửa code. Báo cáo ở docs/TOI_UU_DIEN_THOAI.md. Chờ duyệt phương án A đến F.

- 15/12/2026: Claude (việc 2 xong). Đổi: src/stage.ts (tải lần lượt, firstReady, initTexture), src/fx.ts (sprite lười, dpr 1,5, giảm tuyết), src/main.ts, index.html (preload), tools/make-phone-art.mjs (mới), public/assets/*-m.webp. `npm run build` đạt. Số đo ở docs/TOI_UU_DIEN_THOAI.md. Còn dở: ảnh dọc 9:16 chưa nối (việc 7), thử máy thật.

- 15/12/2026: Claude Opus (việc 3 xong). Mới: src/anim.ts, src/actors.ts, src/edit.ts, tools/key.mjs (tách từ process-art), tools/anim-sheets.mjs, public/assets/anim/snowman.webp. Đổi: src/stage.ts, src/fx.ts, src/main.ts, AGENTS.md. `npm run build` đạt.
  - Đã chuyển: người tuyết (cảnh 2) vào sân khấu; điểm chạm biển gỗ cảnh 2 sang `layer: 'mid'`.
  - Còn lại cho việc 7: các điểm chạm nằm trên lớp giữa ở cảnh 1, 4, 5, 6 vẫn tính theo tranh nền, nên lệch trên màn dọc. Thêm `layer: 'mid'` rồi chỉnh bằng ?edit.
  - Còn lại cho việc 5: con tem vẽ từ ảnh tĩnh nên chưa có vật trong sân khấu.
  - Đừng chạy process-art.mjs khi chưa đổi phòng cảnh 7: nó sẽ xuất s7-near của phòng mới.

- 15/12/2026: Claude Sonnet (việc 4 xong). Mới: tools/make-gifts.mjs, tools/gifts.example.json. Đổi: src/gift.ts (loadGift, link ngắn ?f=), src/main.ts (chờ lời chúc song song với phông chữ), tao-link.html (mã QR), .gitignore (public/g/), package.json (thêm devDependency qrcode), README.md. `npm run build` đạt.
  - Đã thử: link ngắn, mã sai, mã không có, link dài cũ, chèn HTML (hiện thành chữ), mã QR giải ra đúng, QR thu nhỏ 180 px vẫn đọc được.
  - Cần làm khi tặng (việc 15): chạy make-gifts với địa chỉ thật; bản đăng phải chứa thư mục g/.

- 15/12/2026: Claude Sonnet (việc 5 xong). Mới: src/intro.ts (dấu bưu điện, Bông bước vào rồi nhảy vào tem, tuyết trong tem, vòng sáng khi chạm). Đổi: src/envelope.ts (envelopeLayout dùng chung), src/stage.ts (đường cong zoom cubic-bezier(0.65,0,0.35,1)), src/story.ts (INTRO 1,1 → 1,6), src/fx.ts (gọi drawIntro). `npm run build` đạt.
  - Mốc theo tiến độ đoạn mở đầu t: dấu mực 0,04–0,16 · Bông đi 0,12–0,34 · rình 0,34–0,42 · nhảy 0,42–0,5 · zoom vào tem 0,5–1.
  - Khác kế hoạch: zoom bắt đầu ở 0,5 chứ không phải 0,42 (để vị trí tem đứng yên lúc Bông nhảy); chưa có hiệu ứng chữ tiêu đề viết dần; "tem sống" là tuyết rơi trong ô tem chứ chưa dựng cảnh 3D thật trong tem.
  - Chưa dùng ảnh intro-envelope và intro-stamps (đang ở work/flow). Phong thư và tem vẫn vẽ bằng canvas.
  - Đã thử: ngang, dọc, lăn ngược (cùng hình), ?calm.

- 15/12/2026: Claude Sonnet (việc 6 xong). Đổi: src/stage.ts (3 chế độ shader mới: fade, aurora, bloom; MOVE_EASE: mỗi lần chuyển một đường cong; setBloom), src/story.ts (TRANSITIONS: 4→5 'aurora', 5→6 'bloom'; moveP()), src/fx.ts (lá thư bay xuyên đường cắt 1→2, lanternUV), src/main.ts. `npm run build` đạt.
  - 1→2: lá thư rời miệng Bông ở 0,2 của đoạn chuyển, bay vòng qua đỉnh y = 0,25 chiều cao rồi hạ đúng chỗ lá thư ở đầu cảnh 2 (không còn nhảy vị trí). Lá thư không bị mờ theo lớp hiệu ứng.
  - 4→5: quét ngang, mép là dải cực quang xanh lục chuyển tím. 5→6: nở ra từ vị trí 5 đèn lồng, viền vàng.
  - ?calm: mọi chuyển cảnh là mờ dần đơn giản. Mọi thứ là hàm của p, lăn ngược tua lại.
  - Chưa làm: bản dọc của lá thư bay (dùng tỉ lệ màn nên chạy được nhưng chưa tinh chỉnh); đường cong 2→3 và 6→7 mới chỉ đổi số, hình giữ nguyên.

- 15/12/2026: Gemini 4 Neon (việc 9a xong). Đổi: `tools/anim-sheets.mjs` (thêm đủ 26 bảng `anim-*` + `fx-*`, tuỳ chọn `black: true` bỏ tách nền cho ảnh nền đen và `warm: true` khử quầng hồng trên `tree-lights`, `gift`, `letter-open`, `bauble`), `tools/make-phone-art.mjs` (xuất đủ `s1..s7-scene-9x16-m.webp` 1080×1920 và cắt đôi `s1..s6-{mid,near}-{L,R}.webp` 46% mỗi mép). Không sửa `src/`, `package.json`, không chạy `tools/process-art.mjs` (`s7-near.webp` không bị xuất). `npm run build` đạt. Tổng `public/assets/`: **19,12 MB** (140 file, dưới ngưỡng 20 MB; riêng `anim/`: 1,64 MB).
  - Bảng số đo `aspect`, `foot`, `body` cho việc 9b (`src/anim.ts`):
    - `cat-idle`: 1136×640 · 93 KB · aspect `0.887` · foot `0.948` · body `0.837`
    - `cat-walk`: 912×512 · 59 KB · aspect `0.891` · foot `0.827` · body `0.437`
    - `cat-react`: 1136×640 · 87 KB · aspect `0.887` · foot `0.872` · body `0.365`
    - `cat-pounce`: 912×512 · 56 KB · aspect `0.891` · foot `0.814` · body `0.365`
    - `cat-sleep`: 912×512 · 53 KB · aspect `0.891` · foot `0.808` · body `0.390`
    - `letter`: 912×512 · 50 KB · aspect `0.891` · foot `0.725` · body `0.430`
    - `letter-open`: 912×512 · 42 KB · aspect `0.891` · foot `0.846` · body `0.426`
    - `snowman`: 1364×768 · 106 KB · aspect `0.888` · foot `0.927` · body `0.740`
    - `robin`: 684×384 · 36 KB · aspect `0.891` · foot `0.910` · body `0.565`
    - `bells`: 912×512 · 90 KB · aspect `0.891` · foot `0.835` · body `0.725`
    - `gift`: 912×512 · 56 KB · aspect `0.891` · foot `0.858` · body `0.480`
    - `mailbox`: 1024×576 · 63 KB · aspect `0.889` · foot `0.882` · body `0.610`
    - `owl`: 912×512 · 90 KB · aspect `0.891` · foot `0.906` · body `0.671`
    - `snowglobe`: 912×512 · 77 KB · aspect `0.891` · foot `0.907` · body `0.783`
    - `memory-trunk`: 1136×640 · 107 KB · aspect `0.887` · foot `0.895` · body `0.584`
    - `polaroid-line`: 912×512 · 73 KB · aspect `0.891` · foot `0.737` · body `0.379`
    - `cocoa`: 684×384 · 50 KB · aspect `0.891` · foot `0.898` · body `0.826`
    - `gramophone`: 912×512 · 85 KB · aspect `0.891` · foot `0.959` · body `0.907`
    - `stocking`: 912×512 · 54 KB · aspect `0.891` · foot `0.929` · body `0.847`
    - `tree-lights`: 1364×768 · 201 KB · aspect `0.888` · foot `0.954` · body `0.903`
    - `bauble`: 1024×576 · 65 KB · aspect `0.889` · foot `0.809` · body `0.809`
    - `star-topper` [black]: 912×512 · 30 KB · aspect `0.891` · foot `0.910` · body `0.643`
    - `fx-sparkle` [black]: 568×320 · 5 KB · aspect `0.887` · foot `0.624` · body `0.154`
    - `fx-snowpuff` [black]: 684×384 · 16 KB · aspect `0.891` · foot `0.750` · body `0.390`
    - `fx-steam` [black]: 684×384 · 8 KB · aspect `0.891` · foot `0.999` · body `0.461`
    - `fx-confetti` [black]: 912×512 · 22 KB · aspect `0.891` · foot `0.703` · body `0.284`

- 15/12/2026: Claude Sonnet (việc 7 xong). Đổi: tools/make-phone-art.mjs (xuất s1–s6-scene-9x16-m.webp, 1080×1920), src/stage.ts (điện thoại dọc nạp ảnh 9x16, bỏ lớp mid/near, camera lia hẹp 0,55), src/fx.ts (mỗi vật có toạ độ riêng `port`, mapU ×1,9 cho đường đi của Bông, editProps trả proxy), src/actors.ts (người tuyết có `port`), src/edit.ts, src/main.ts (xoay máy giữa dọc/ngang tự tải lại kèm ?p=tiến độ). `npm run build` đạt.
  - Cảnh 7 vẫn dùng ảnh 16:9 cũ (phòng mới để việc 10). Điện thoại ngang vẫn dùng 16:9 -m.
  - Đã thử 390×844, 360×640, 412×915, 844×390: không lỗi console, xoay máy giữ đúng tiến độ.
  - Chưa làm: lá thư bay dọc chưa tinh chỉnh; nên xem trên máy thật.

- 15/12/2026: Claude Sonnet (việc 9b xong). Mới: src/sheet2d.ts (vẽ một khung của bảng hoạt ảnh lên canvas 2D; chỉ tải bảng khi được vẽ lần đầu, sau khi cảnh 1 xong; bảng nền đen đổi độ sáng thành độ trong suốt). Đổi: src/anim.ts (thêm owl, robin, bells, cat-react, cat-idle, cat-walk, letter, fx-sparkle/snowpuff/steam/confetti; `feet` đường chân riêng từng khung, `black`; `clipFrame`), src/cat.ts (Bông dùng bảng mới: cat-walk khi bước, cat-idle khi ngồi, cat-react khi chạm; có phong thư thì đặt theo bảng `MOUTH`; thiếu bảng thì dùng ảnh cũ), src/fx.ts (chim cổ đỏ và chùm chuông dùng bảng; hiệu ứng khi chạm: hoa giấy ở hộp quà, lá thư bay ra từ hòm thư, tia sáng chạy lên cây thông chợ, hơi nóng ở quầy, bụi tuyết khi mèo đáp đất và khi lắc cành), src/actors.ts (cú tuyết `s3-owl`, tuỳ chọn `shadow`), src/stage.ts (sửa lỗi vật trong sân khấu bị ép gầy trên tranh dọc 9:16; người tuyết cũng được sửa), AGENTS.md. `npm run build` đạt.
  - Phản ứng chạm của Bông: nhún, nhảy, đáp, rũ tuyết hai bên, kêu meo, ngồi cười (3 giây), chỉ khi Bông đang ngồi, nhìn lên hoặc đứng yên; đang đi hay rình thì vẫn dùng nhún cũ.
  - Không gắn (cố ý): anim-gift, anim-mailbox, anim-tree-lights, anim-cocoa ở cảnh 1–6 vì các vật này đã vẽ sẵn trong tranh nền, đặt hình mới chồng lên sẽ bị đôi. Thay vào đó chạm vào vật thì có hiệu ứng (hoa giấy, lá thư, tia sáng). Các bảng đó dùng cho phòng kỷ niệm ở việc 10, cũng như cat-sleep, cat-pounce, letter-open, snowglobe, memory-trunk, polaroid-line, gramophone, stocking, bauble, star-topper.
  - Chi phí tải thêm trên điện thoại khoảng 570 KB, tải sau khi cảnh 1 xong, từng bảng khi cần.
  - Đã thử: ngang 1280×720 và dọc 390×844, chạm Bông (có thư trong miệng), chạm cú, chuông, hòm thư, hộp quà, cây thông; ?calm; không lỗi console.
  - Chưa thử trên máy thật.

- 15/12/2026: Gemini 4 Neon (việc 12 xong). Đổi: `src/sound.ts` (nhạc nền từ `assets/audio/music.mp3` tắt mặc định và tự đồng bộ nút `#sound-btn` sang `🔇`/`.muted` ngay khi nạp module; chỉ tải và phát nhạc sau lần bấm/chạm đầu tiên theo cơ chế mở khóa iOS Safari kể cả trạng thái `interrupted` của AudioContext; dừng cả nhạc nền, Web Audio `AudioContext` và hẹn giờ `musicBox` khi ẩn tab qua `visibilitychange`/`pagehide` và phát lại khi hiện tab qua `visibilitychange`/`pageshow`; tạm dừng nhạc nền khi hộp nhạc máy hát đĩa đang kêu), thêm `public/assets/audio/music.mp3` (bản `"We Wish you a Merry Christmas"` không lời piano + celesta + bộ dây + chuông của Kevin MacLeod, 118 BPM, 2:18, ISRC USUAN1100369, CC BY 3.0, 5,38 MB, SHA1 khớp nguồn Wikimedia Commons; đã ghi nguồn ở `README.md`). Không sửa file `src/*` nào khác hay `package.json`. `npm run build` đạt.
  - Chưa thử trên iPhone thật (để việc 14).

- 15/12/2026: Claude Opus (việc 10 xong). Mới: src/room.ts (vị trí vật và vùng chạm, ngang và dọc), src/memory.ts (nút chạm, một hộp thoại dùng chung, giấc mơ của Bông, đếm n/12, nhớ trong sessionStorage), src/photos.ts (giải mã ảnh bằng WebCrypto), tools/process-photos.mjs, tools/people.mjs, tools/room-art.mjs, tools/check-private.mjs (chạy trong `npm run build`). Đổi: src/stage.ts, src/fx.ts, src/cat.ts, src/anim.ts, src/actors.ts, src/sound.ts (hộp nhạc), src/gift.ts, src/main.ts, src/story.ts (lời cảnh 7), src/style.css, index.html, tools/make-gifts.mjs, tools/anim-sheets.mjs (đục ô ảnh của polaroid-line), tools/process-art.mjs, package.json, .gitignore.
  - 12 kỷ niệm: 5 kỷ vật trên cây, dây ảnh, rương, quả cầu tuyết, máy hát, đôi tất, cốc cacao, Bông. Chưa có ảnh bạn bè thì dùng tranh chuyến đi của Bông.
  - Sửa lỗi cũ: phong thư ở mở đầu và kết thúc không hiện (mã chuyển cảnh 6 rơi vào nhánh mờ dần trong shader, nay là ENVELOPE = 10); tranh dọc trong tem bị bẹp; trên máy xoay ngang thanh chọn cảnh che vùng chạm của Bông và tấm thiệp; mở thư bị cuộn sẵn xuống cuối.
  - Đã thử: 390×844, 360×640 (?calm), 844×390, 1280×720, bấm đủ 12 vật, cuộn ngược; không lỗi console. Ảnh thử có EXIF và GPS: file ra không còn; đúng khóa thấy ảnh, thiếu khóa, khóa người khác, file bị tráo thì không thấy; khóa không gửi lên máy chủ; QR giải ra đúng link. check-private báo lỗi đúng trong kho Git thử.
  - Giới hạn: máy tính bảng dựng đứng (rộng từ 700px) vẫn dùng tranh ngang nên vài vật ở mép nằm ngoài khung. Mở bằng địa chỉ http trong mạng Wi-Fi thì ảnh mã hóa không mở được (trình duyệt chỉ cho phép trên https và localhost).
  - Chưa thử trên máy thật.

- 16/12/2026: Claude Sonnet (việc 11 xong). Mới: src/secret.ts (mở đủ 12 kỷ niệm và thắp đủ 5 đèn lồng thì ngôi sao trên cây sáng, chạm mở tấm thiệp ẩn; nhớ đã thắp đèn trong sessionStorage), `?thu-thach` (giấu vệt sáng và bộ đếm). Đổi: src/main.ts, src/story.ts (SECRET), src/anim.ts (thêm bảng star-topper), src/style.css.
  - Đã thử 390×844, 844×390, 1280×720, 360×640 (?calm&thu-thach): thắp đèn bằng chạm thật, chạm sao, đóng thiệp; không lỗi console. Chưa thử trên máy thật.

- 16/12/2026: Claude Opus (việc 13 xong). Đổi: vite.config.ts, src/main.ts, src/memory.ts, src/secret.ts, src/gift.ts, src/photos.ts, src/fx.ts, src/story.ts, tools/check-private.mjs, tools/make-gifts.mjs, tools/process-photos.mjs. `npm run build` đạt, `npm audit` 0 lỗi.
  - Riêng tư: `npm run dev` từng cho mọi máy cùng Wi-Fi đọc `work/` (ảnh gốc, khóa, lời chúc), nay trả 403. check-private canh thêm `dist/`, và dừng build khi lời chúc trỏ tới ảnh không còn. Không còn `innerHTML` nào trong mã.
  - Xoay máy: từ lần xoay thứ hai trang không đổi bộ tranh và nhảy sai chỗ; nay tải lại đúng chỗ, không thêm `?p=` vào link. Đang mở ảnh hay thư thì đợi đóng lại mới đổi.
  - Mạng: tải lời chúc và ảnh lỗi thì thử lại một lần. Link sao chép bỏ `?p=`. Tên có ký tự `$` hiện đúng. Bấm sao rồi cuộn đi thì tấm thiệp ẩn không bật lên ở cảnh khác.
  - Công cụ: báo khi tên quá 30 ký tự, lời chúc quá 300 ký tự, quá 12 ảnh, hoặc còn file lời chúc của người đã bỏ khỏi danh sách.
  - Nhạc: nén `music.mp3` từ 5,4 MB (320 kbps) còn 2,1 MB (128 kbps), bản gốc giữ ở `work/audio/`; thêm dòng ghi nguồn CC BY 3.0 ở cuối thư (index.html, src/style.css).
  - Chưa thử trên máy thật.

- 16/12/2026: Gemini 4 Neon (việc 14 — kiểm thử tự động trên 5 kích thước `390×844`, `360×640`, `820×1180`, `844×390`, `1440×800` + Playwright WebKit/iOS Safari; không sửa code). `npm run check` đạt, Vite dev trả 403 cho `/work/`, 0 lỗi console/JS/mạng trên cả 5 kích thước và WebKit.
  - Đạt: toàn bộ 7 cảnh trên điện thoại dọc/ngang và máy tính, `?calm`, `?thu-thach`, `tao-link.html` + link ngắn `?f=` + chống XSS + `$1`, giải mã ảnh AES-GCM đúng/sai/thiếu khóa (cả Chromium và WebKit), 5 đèn lồng + 12/12 kỷ niệm mở sao bí mật, nhạc nền tắt mặc định và tải sau lần bấm loa, xoay máy khi đang mở hộp thoại chờ đóng mới tải lại.
  - **Lỗi cần Claude sửa trước khi đăng (xếp từ nặng đến nhẹ):**
    1. **[P0] iPad dọc `820×1180`**: `isPhonePortrait()` (`innerWidth < 700`) khiến iPad dọc nạp tranh ngang `16:9` → 4/9 vật Cảnh 7 (`tree`, `globe`, `gramophone`, `trunk` = 8/12 kỷ niệm) nằm ngoài màn hình, không bấm được; Cảnh 1/5 Bông đè lên hàng rào/giỏ thông. Nên đổi chọn bố cục dọc theo `innerHeight > innerWidth`.
    2. **[P1] Xoay máy lần 2 (ngang → dọc) trên Chromium**: nhảy lùi từ Cảnh 4 (`Hồ băng`, `y=2667`) về Cảnh 2 (`Cầu gỗ`, `y=2667`) vì `src/main.ts` bật lại `history.scrollRestoration = 'auto'` trước khi `requestAnimationFrame(() => lenis.scrollTo(...))` chạy (và thiếu `force: true`). WebKit không bị.
    3. **[P1] Màn mở đầu `#hint` đè chân mèo Bông** trên `390×844`, `360×640` (rớt chữ "Bông" sát mép) và chạm viền sọc đỏ-xanh đáy phong thư trên `844×390`.
    4. **[P2] Nhỏ**: hộp thư `#letter` chưa có nút `×` góc trên / đóng khi bấm nền tối (phải cuộn mới thấy `Đóng` trên `360×640` và `844×390`); ký tự `✉` trong `"Mở thiệp ✉"` bị vẽ thành ô màu tím trên WebKit; đáy rương/máy hát chạm mép dưới `844×390`; nút `🔇` hơi mờ trên nền sáng và chạm góc tem ở `844×390`.
  - Còn lại cho bạn (chưa tick `[x]` việc 14): sau khi sửa P0/P1 và đăng preview HTTPS, thử trên iPhone + Android thật trong Zalo và Messenger từ mã QR thật.

- 16/12/2026: Claude Opus (sửa lỗi từ báo cáo việc 14). Đổi: src/stage.ts, src/main.ts, src/memory.ts, src/fx.ts, src/style.css, index.html, tools/make-phone-art.mjs; thêm `public/assets/s1..s7-scene-9x16.webp` (1530×2720, 387–756 KB, chỉ máy tính bảng dựng đứng tải). `npm run build` đạt.
  - [P0] Tranh dọc chọn theo `innerHeight > innerWidth` (`isPortrait()`); mốc 700px chỉ còn quyết định bản nhẹ `-m`. Cảnh 7 trên màn dọc rộng kéo tranh lên (`FLOOR_V`) để rương và máy hát nằm trong khung. Đủ 9/9 vùng chạm trên 820×1180, 768×1024, 1024×1366.
  - [P1] Xoay máy: giữ `scrollRestoration = 'manual'` tới 500 ms sau sự kiện load. Bản build bị nặng hơn máy chủ dev (nhảy tới cuối truyện ngay lần xoay đầu), nên từ nay thử xoay máy trên `dist`. Đã thử 4 lần xoay liên tiếp, CPU chậm 4–6 lần, mạng 3 Mbps, và tải lại trang: đều giữ đúng chỗ.
  - [P1] `#hint` nằm bên phải Bông, cao hơn viền sọc, trên cả màn dọc và ngang.
  - [P2] Thư có nút × luôn bám góc trên, chạm nền tối thì đóng (chạm lề trong của hộp thì không, áp dụng cả hộp kỷ niệm). Phong bì ở nhãn "Mở thiệp" vẽ bằng nét, không dùng emoji. Đã thử trên Chromium và WebKit.
  - Lưu ý: Chạy lại tools/make-phone-art.mjs sẽ nén lại `props/branch`, `props/lantern-*` và `s7-scene-16x9-m`; lần này đã trả về bản cũ.
  - Việc 14 chưa tick: còn thử trên iPhone và Android thật trong Zalo, Messenger.

- 16/12/2026: Claude Opus (iPad nằm ngang). Đổi: src/room.ts (thêm cách sắp `snug`, dùng khi màn ngang hẹp hơn 1,6:1), src/actors.ts (`snug`), src/stage.ts (`stage.room` là nơi duy nhất chọn cách sắp phòng), src/fx.ts, src/memory.ts, src/intro.ts (Bông ngồi sau chữ tựa, tai không đè chữ). `npm run build` đạt.
  - Quả cầu tuyết dời về bệ lò sưởi bên trái, máy hát và rương dời vào trong. Đã mở đủ 12/12 trên 1024×768 và 1180×820, mở được ngôi sao bí mật trên 1024×768. Màn 16:9 và điện thoại giữ nguyên.

- 16/12/2026: Claude Sonnet (đăng bản thử). Mới: .github/workflows/deploy.yml. Kho công khai https://github.com/Duy18ND/la-thu-den-muon ; đẩy lên `main` là tự build và đăng https://duy18nd.github.io/la-thu-den-muon/ . Đã mở trang thật bằng trình duyệt giả lập điện thoại và iPad, không lỗi tải.
  - Bản này không có lời chúc và ảnh riêng (không lên Git). Bản quà thật đăng từ máy, không qua GitHub Actions; đừng in QR từ địa chỉ này.
  - Mã QR để thử trên điện thoại: `work/qr-ban-thu.png`.

- 16/12/2026: Gemini 4 Neon (sửa mèo đứng yên khi không chạm + tinh chỉnh cuộn kiểu A). Đổi: `src/cat.ts` (đo chuyển động theo toạ độ cuộn `motion` thay vì `pt.x` để không bước tại chỗ khi lắc camera; ngồi yên chỉ chớp mắt nhẹ ~4 giây/lần; bỏ co giãn thở liên tục trên sprite đứng; dừng bước nhanh 0,15 giây), `src/intro.ts` (bỏ co giãn nhấp nhô lúc Bông ngồi chờ ở mở đầu), `src/fx.ts` (truyền `motion: u * 1000`; bỏ gán `catHappy` ở các tương tác không chạm mèo; chặn vuốt/rê khi `pointer.scrolling`), `src/main.ts` (rút chiều dài cuộn `95vh` → `72vh` còn ~`1122vh`; Lenis `lerp: 0.14`, `wheelMultiplier: 0.9`; làm mượt `camNx` và chỉ lia theo chuột máy tính để cảm ứng điện thoại không giật camera; phân biệt vuốt cuộn dọc với chạm tương tác; tự hút êm `0.45s` vào cảnh gần nhất khi thả tay dừng lỡ cỡ giữa đoạn chuyển cảnh `move`/`intro`/`outro`, hủy ngay khi cuộn tiếp, tắt ở `?calm`). `npm run build` đạt.
  - Đã kiểm thử lại bằng Playwright (`390×844` + `820×1180`): chạm bầu trời Cảnh 4 cực quang sáng mà Bông đứng yên tuyệt đối; chạm thẳng vào Bông vẫn nhảy + `meo~`; dừng giữa chuyển cảnh `1→2` tự hút gọn sang Cảnh 2; lăn ngược về Cảnh 1 mượt; xoay 2 lần trên Chromium giữ đúng `4/7 · Hồ băng`; iPad dọc `820×1180` đủ 9/9 vùng chạm Cảnh 7; 0 lỗi console.

- 16/12/2026: Gemini 4 Neon (tinh chỉnh thêm theo góp ý thực tế). Đổi: `src/cat.ts` (giữ hướng mặt sau khi trượt lùi dừng lại), `src/story.ts` (viết lại lời kể 7 cảnh ngắn gọn, liền mạch câu chuyện), `src/style.css` (thu gọn `#story-hud` thành dải kính mờ gọn trên đỉnh trời, không đè nền/nút loa), `src/fx.ts` (thu gọn cành thông về hai góc trên; thêm ngôi sao bốn cánh `STAR_SPRITE` nhấp nháy giống Cảnh 7 lên mọi vật tương tác/hoạt ảnh ở Cảnh 1–7, tự ẩn sau khi đã chạm và ẩn ở `?thu-thach`). `npm run build` đạt, đã xem ảnh chụp Playwright trên `390×844`, `820×900`, `844×390`, `1440×800`.

- 16/12/2026: Claude Opus 5.5 (sửa lướt và chạm trên điện thoại, Việc 14). Đổi: `src/main.ts` (thanh địa chỉ co giãn thì sau 150 ms chỉnh lại khung vẽ, hết lệch điểm chạm; ngón tay đi quá 10px mới chốt là cuộn hay vuốt ve; tự hút vào cảnh chỉ còn cho chuột và bàn phím), `src/fx.ts` (`resize(..., soft)` giữ nguyên tuyết, lá, chim), `src/style.css` (chặn kéo xuống tải lại, bôi đen, chớp xanh, chạm đúp phóng to; chữ trong thư vẫn chép được). `npm run build` đạt.
  - So bản cũ và mới bằng Chromium giả lập cảm ứng: khung vẽ lệch 10% → 0; đặt tay chưa di chuyển đã tính là tương tác 20/30 → 0/30 điểm; trang tự trôi sau khi thả tay ~490px → 0. Chưa thử trên máy thật, chưa thử WebKit.

- 16/12/2026: Claude Sonnet (thử bản sửa chạm trên WebKit giả lập, không đổi mã). `npm run build` đạt. 390×844, 360×640, 844×390: đủ 7 cảnh, mở được thư, khung vẽ khớp khi chiều cao đổi 80px, thả tay giữa chuyển cảnh không tự trôi, 0 lỗi. Vẫn chưa thử máy thật.

- 16/12/2026: Chốt nơi đăng bản cuối là Netlify (đăng `dist/` từ máy, không qua GitHub). Đã tạo `work/photos/`, chờ danh sách người nhận và ảnh.

- 16/12/2026: Claude Opus 5.5 (dọn file thừa, thử lần cuối). Xóa 35 ảnh mà mã không gọi tới (nửa trái/phải `-L` `-R`, 6 bảng hoạt ảnh, 5 đạo cụ), `docs/TOI_UU_DIEN_THOAI.md`, `docs/CLAUDE_RESUME.md`; `tools/make-phone-art.mjs` và `tools/anim-sheets.mjs` không xuất lại chúng nữa.
  - Thử trên Chromium và WebKit, 5 kích thước, máy chủ trả 404 thật, link quà giả có 6 ảnh mã hóa: 7 cảnh, 9 vùng chạm, ảnh, thư, nhạc, link sai mã, sai khóa, `?calm`, `?thu-thach` đều đạt. Chưa thử máy thật.

- 16/12/2026: Claude Sonnet (mỗi lần vuốt hoặc lăn qua một cảnh, đã duyệt). Đổi: `src/main.ts`. Lenis không còn tự cuộn theo bánh xe; vuốt, lăn, phím đi tới chỗ dừng kế tiếp (bìa, 7 cảnh, cuối truyện), đang chạy thì bỏ qua; bỏ phần tự hút. Chuyển cảnh vẫn theo p.
  - `npm run build` đạt. Chromium cảm ứng, chuột, phím, WebKit và bài thử phòng kỷ niệm đều đạt. Chưa thử máy thật. Đã duyệt đẩy bản thử.

- 16/12/2026: Claude Sonnet (chữ và lời kể, đã duyệt). Mới: `src/caption.ts`, `docs/KE_HOACH_CHU_BONG_ANH.md`. Đổi: `src/story.ts` (viết lại lời kể 7 cảnh, thêm `anim`), `src/style.css` (chữ to hơn, nền đậm hơn, 7 kiểu xuất hiện), `src/main.ts`.
  - `npm run build` đạt. Chụp thử Chromium 390×844, 360×640, 844×390, 1440×800 và WebKit 390×844, có `?calm`: không lỗi. Chưa thử máy thật, chưa commit/push.

- 16/12/2026: Gemini 4 Neon (thêm / đổi / xóa ảnh phòng kỷ niệm qua Supabase `Dating_app` — hoàn tất). Mới: `src/cloud.ts` (nối `CLOUD_URL` + Publishable key `sb_publishable_...`, gọi RPC `gift_list`/`gift_get`/`gift_add`/`gift_hide` bằng `fetch`, mã hóa AES-128-GCM, nén ảnh cạnh dài 1200 px giữ chiều EXIF và xóa EXIF/GPS, tự đổi sang JPEG trên iOS Safari), `tools/cloud-albums.mjs`, `.github/workflows/keepalive.yml` (nhận đúng HTTP `200` và `400/403` kèm mã Postgres `28000`). Đổi: `src/photos.ts` (`sniffMime`, `Picture.id`), `src/memory.ts` (nút "Thêm ảnh" cho cả `line` và `trunk`, "Đổi ảnh" và "Xóa" xác nhận 2 chạm chỉ cho ảnh thật, xử lý riêng lúc đủ 12 ảnh giữ gói ảnh để thử gửi lại, nạp lại hộp thoại và 4 ảnh dây lò sưởi), `src/fx.ts` (`setLinePhoto` nhận `null`), `src/style.css`, `tools/supabase-gift.sql` (chạy lại an toàn với `if not exists` / `create or replace`), `tools/people.mjs` (`ensureAlbum`), `tools/process-photos.mjs` (cấp sẵn `key`/`album` cho mọi người kể cả khi không có thư mục ảnh và giữ nguyên mã album khi chạy lại), `tools/make-gifts.mjs` (thêm `--long` xuất link `#g=...&k=...` cho GitHub Pages, giữ `?f=` cho Netlify), `tools/check-private.mjs`.
  - `npm run build` và `npm run check` đạt. Đã xác nhận RLS `0 dòng` trên `Dating_app`, thử trực tiếp bản build `dist/` bằng Playwright với album thử `testalbum2026a01` trên `390×844` và `844×390`: thêm ảnh, tải lại trang, đổi ảnh, xóa 2 chạm, lỗi mạng giữa chừng không mất ảnh cũ, sai khóa, mất mạng lúc mở đầu (0 lỗi console/JS) + thử trường hợp đủ 12 ảnh & bộ công cụ CLI đều đạt.
  - Còn dở: chờ bạn duyệt xóa dòng album thử `testalbum2026a01` trên Supabase và duyệt commit/push; tiếp theo là hồ sơ Bông, danh sách/ảnh bạn bè và thử máy thật (iPhone/Android trong Zalo/Messenger).

- 17/12/2026: Claude Sonnet (soát chéo và siết phần ảnh cloud của Gemini). Đổi: `tools/supabase-gift.sql` (thêm `gift_replace`, đổi ảnh một lần, giữ vị trí), `src/cloud.ts` (`replace`, mất mạng lúc nạp thì ném lỗi thử lại được, bỏ ký tự điều khiển thay vòng cắt lời ghi, bỏ biến môi trường thừa), `src/memory.ts` (bỏ khung "thử gửi lại" và `pendingRetry`, `refreshCloud` không còn làm kẹt `prepared` khi lỗi mạng, nối lại khi mở hộp ảnh, báo "đã lưu rồi" khi chỉ nạp lại lỗi, nút "Xóa" thay "Xóa thật"), `src/style.css`.
  - Thử: SQL trên Postgres tạm (PGlite) chạy hai lần, đổi ảnh giữ vị trí, lỗi không mất ảnh, đủ 12 vẫn đổi được. Trình duyệt (Chromium 390×844 và 844×390, máy chủ giả đúng hợp đồng RPC): thêm, nén ảnh lớn, đổi, xóa hai bước, đủ 12, sai khóa, mất mạng, 0 lỗi script. `npm run build` đạt.
  - **Phải chạy lại `tools/supabase-gift.sql` trên Dating_app TRƯỚC khi đẩy bản này** (thêm hàm, an toàn chạy lại). Chưa commit/push.

- 17/12/2026: Gemini 4 Neon (vá ca biên `photoBusy` + xây xong khung thẻ **Hồ sơ mèo Bông** & luồng ảnh thật mã hóa `work/bong/`). Mới: `src/bong.ts` (dữ liệu thẻ Hồ sơ Bông, sẵn chỗ điền thông tin thật). Đổi: `src/memory.ts` (đồng bộ `photoView` để không kẹt khóa nút khi đóng/mở nhanh hộp ảnh lúc đang tải lên; thêm nút `#bong-btn` trong cảnh 7 và hộp thoại `openBong()` hỗ trợ 3–5 ảnh thật mã hóa hoặc chân dung vẽ `cat-idle`, bảng tuổi/màu lông/tính nết/món thích, kỷ niệm, nút "Xem Bông mơ gì"), `src/gift.ts` (thêm `b`, `bk`, `KEY_ID`), `src/style.css`, `tools/process-photos.mjs` (tự mã hóa `work/bong/` → `work/bong.json` + `public/photos/*.bin`, xóa EXIF/GPS), `tools/make-gifts.mjs` (gắn `b`/`bk` vào `public/g/<id>.json` cho bản Netlify), `tools/check-private.mjs` (kiểm tra thêm `b`).
  - `npm run build` và `npm run check` đạt. Đã kiểm thử tự động (Playwright `390×844`, `844×390`, `820×1180`, `1440×800` + ảnh chụp): nút `#bong-btn` chỉ hiện ở cảnh 7 và không đè lên HUD/nút loa/thanh hành trình; thẻ Hồ sơ Bông chạy tốt cả bản vẽ lẫn bản giải mã 3 ảnh thật từ `work/bong/`; nút "Xem Bông mơ gì" mở đúng giấc mơ; ca biên đóng/mở nhanh khi đang gửi ảnh mở khóa & tự cập nhật đúng; 0 lỗi console/JS.
  - Còn dở: chờ chạy lại `tools/supabase-gift.sql` trên `Dating_app` (để có `gift_replace`), điền thông tin + ảnh thật của Bông vào `src/bong.ts` và `work/bong/` (nếu có), soát chéo phần Hồ sơ Bông rồi commit/push.

- 17/12/2026: Claude Sonnet (soát chéo thẻ Hồ sơ Bông và `work/bong/`). Đổi: `src/memory.ts` (bỏ `aria-label` của nút "Hồ sơ Bông" vì lệch chữ hiển thị), `src/bong.ts` (câu chú thích khi chưa có ảnh thật không còn hứa "ảnh thật sẽ hiện ở bản quà riêng"). `npm run build` và `npm run check` đạt. Mã Gemini viết đạt: chỉ dùng `textContent`/`src`, `b`/`bk` được kiểm bằng `PHOTO_ID`/`KEY_ID`, không đếm vào 12 kỷ niệm, `work/` vẫn ngoài Git.
  - Đã chạy lại `tools/supabase-gift.sql` + `notify pgrst, 'reload schema'` trên `Dating_app` (thêm `gift_replace`, xác nhận HTTP `403 / 28000`); thử Playwright trực tiếp bản `dist/` trên `390×844` và `844×390` với `gift_replace` thật trên `Dating_app` (`LIVE PASS A/B/C`, 0 lỗi); đã commit và đẩy lên `main` (GitHub Pages).
  - Còn dở: thay chữ giữ chỗ trong `src/bong.ts` bằng thông tin thật của Bông và bỏ 3–5 ảnh vào `work/bong/`; thử iPhone/Android thật trong Zalo & Messenger; xóa dòng thử `testalbum2026a01`; chuẩn bị `work/gifts.json` + đăng Netlify trước 24/12.
  - Chú ý riêng tư: với bản Netlify, khóa ảnh Bông (`bk`) nằm trong `g/<mã>.json` cạnh lời chúc, không nằm sau dấu `#` như khóa ảnh bạn bè. Ai có link thì xem được ảnh Bông, mã hóa chỉ giữ ảnh khỏi Git.

- 17/12/2026: Claude Opus (việc T1 trong `docs/TASK_CAY_THONG_3D.md`: hiệu ứng rê chuột trong phòng kỷ niệm). Đổi: `src/fx.ts` (`hoverRoom`, `hoveredLineSlot`, `lineSlotBox`, quầng sáng ấm, đèn cây sáng hơn, tia lấp lánh, nốt nhạc, chữ `z` của Bông, nhấc tấm ảnh đang rê chuột ra khỏi dây), `src/memory.ts` (bắt `pointerenter`/`pointerleave` chỉ cho chuột, `setHover`, chỗ nối `onHover` cho T2, tắt sáng khi mở hộp thoại hoặc rời phòng), `src/anim.ts` (clip `hover` cho quả cầu tuyết, rương, cacao, máy hát). Mới: `docs/TASK_CAY_THONG_3D.md` (bảng việc T1–T5 và prompt).
  - `npm run build` đạt. Playwright 1440×800 trên `dist/` (`?p=0.8662`, có và không có `?calm`): rê chuột qua đủ 9 vật, bấm cây vẫn mở hộp thoại, 0 lỗi console.
  - Không đổi: bộ đếm 12 kỷ niệm, âm thanh khi chạm, ảnh cloud, cảm ứng trên điện thoại. Rê chuột không phát tiếng và không đếm kỷ niệm.
  - Còn dở: T2 (lớp xem trước, Gemini 4 Neon high), T3 (cây thông 3D, Gemini 4 Carbon high), T4 rà soát, T5 kiểm thử. Chưa commit.

- 17/12/2026: Gemini 4 Neon (việc T2 trong `docs/TASK_CAY_THONG_3D.md`: lớp xem trước khi rê chuột trong phòng kỷ niệm). Mới: `src/roomHover.ts` (`attachRoomHover` — thẻ phóng to đôi tất chạy hoạt ảnh `drawCell('stocking')` kèm dòng hé mở điều ước; kính lúp tròn quả cầu tuyết chiếu ảnh + tuyết xoáy; thẻ Polaroid phóng từng tấm theo `effects.hoveredLineSlot` & `effects.lineSlotBox`; thẻ giấy ấm gợi ý cho cây thông, cacao, máy hát, rương kèm số ảnh, Bông, tấm thiệp; tự lật tránh mép màn hình/HUD/thanh hành trình; chỉ dùng DOM + `textContent`, `pointer-events: none`, `WeakMap` cache ảnh giải mã; tự ẩn khi mở hộp thoại hoặc giấc mơ Bông; tĩnh khi `?calm`). Đổi: `src/style.css` (style `#room-hover`, chỉ chuyển động `transform`/`opacity` 160ms ease-out, tắt transition ở `data-calm="1"` và `prefers-reduced-motion`), `src/memory.ts` (gắn `attachRoomHover` vào `onHover`, ẩn khi mở dialog/giấc mơ, cập nhật chữ khi bật/tắt nhạc).
  - `npm run build` (`check-private` + `tsc --noEmit` + `vite build`) đạt. Playwright kiểm tra trên `dist/` (`?p=0.8662`): chụp & kiểm tra 10 ảnh desktop `1440×800` (tất cả `inside: true`, không đè HUD/thanh hành trình), bấm đôi tất mở hộp thoại và ẩn ngay thẻ hover, `?calm` hiện thẻ tĩnh `data-calm="1"`, chạm mobile `390×844` không hiện thẻ hover — 0 lỗi console.
  - Còn dở: T3 (cây thông 3D & vòng ảnh xoay, Gemini 4 Carbon high), T4 (rà soát, Claude Opus high), T5 (kiểm thử). Chưa commit.

- 17/12/2026: Gemini 4 Carbon (việc T3 trong `docs/TASK_CAY_THONG_3D.md`: sân khấu Cây thông 3D và vòng ảnh xoay quanh cây). Mới: `src/tree3d.ts` (tách gói lazy-load `tree3d-*.js` ~7.4 kB gzip; dựng cây thông 3D 6 tầng tán khía mềm hợp màu nước, dây đèn vàng nhấp nháy, châu & lát cam sấy, 2 hộp quà trên thảm dệt, ngôi sao 5 cánh xoay nhẹ và bụi sao lơ lửng; vòng ảnh Polaroid 3D lấy từ `this.own` hoặc dự phòng `this.trip`, khớp `LinearSRGBColorSpace` + `NoColorSpace` với `stage.ts`; kéo/vuốt xoay có quán tính, rê chuột làm chậm vòng & nâng khung ảnh có quầng sáng mềm, bấm mở khung phóng lớn kèm chú thích `textContent` và nút trước/sau/`Escape`; tab chuyển `Vòng ảnh` / `5 kỷ vật (n/5)` giữ trọn `this.visit(k.id)` + `sound.lantern(i)` cho bộ đếm 12 kỷ niệm & ngôi sao bí mật; giới hạn `dpr <= 2`, tạm dừng khi ẩn tab, đóng là `dispose()` toàn bộ geometry/material/texture + `renderer.dispose()` + `forceContextLoss()`; ở `?calm` vòng đứng yên và chọn ảnh bằng nút mũi tên). Đổi: `src/memory.ts` (`openTree()` nạp động `import('./tree3d')` song song `prepare()`, giữ nguyên `openTree2D()` làm dự phòng nếu WebGL lỗi), `src/style.css` (`#memory.memory-tree3d` cho màn ngang, màn dọc `390×844` và điện thoại nằm ngang `max-height: 500px`), `src/roomHover.ts` (cập nhật dòng gợi ý thẻ rê chuột của cây thông).
  - `npm run build` (`check-private` + `tsc --noEmit` + `vite build`) đạt. Playwright kiểm tra trên `dist/` (`?p=0.8662`): chụp & soi trực tiếp ảnh ở `1440×800` (vòng ảnh, kéo xoay, rê chuột vào khung ảnh, phóng xem ảnh, `Escape` đóng trình xem mà không đóng hộp thoại, mở đủ `5 kỷ vật (5/5)` cập nhật đúng bộ đếm `5/12`), `390×844` dọc, `844×390` ngang, `?calm` đứng yên chuyển ảnh bằng mũi tên, và đóng/mở cây thông 3D 5 lần liên tiếp (`stageLost: false`, 0 lỗi console).
  - Còn dở: T4 (rà soát WebGL/iOS/bảo mật cho T1–T3, Claude Opus high), T5 (kiểm thử tổng thể). Chưa commit.

- 17/12/2026: Claude Opus (việc T4 trong `docs/TASK_CAY_THONG_3D.md`: rà soát chéo T1–T3). Đổi: `src/tree3d.ts` (tách `buildTree3D`; dựng cảnh lỗi giữa chừng thì `dispose()` + `forceContextLoss()` ngay rồi để `openTree2D()` mở, trước đây ngữ cảnh WebGL bị bỏ lại; gắn `ResizeObserver`, `visibilitychange`, `keydown`/`cancel` của hộp thoại sau cùng để đường lỗi không để lại trình nghe).
  - Không thấy lỗi ở: giải mã ảnh sau khi đóng (`tree3d` chặn bằng `disposed`, `roomHover` bằng `gen`, `openTree` bằng `cancelled`); blob URL (mỗi ảnh tạo một lần và dùng lại, ảnh cloud cũ vẫn được `revoke()` như trước); không có `innerHTML`; bộ đếm 12, ngôi sao bí mật, khóa cuộn khi chạm, thêm/thay/xóa ảnh cloud giữ nguyên.
  - `npm run build` và `npm run check` đạt. Playwright trên `dist/` (`?p=0.8662`): mở/đóng cây 3D 20 lần Chromium, 40 lần WebKit, 6 lần WebKit `?calm`; ngữ cảnh `#stage` không mất lần nào, 0 lỗi trang.
  - Còn rủi ro: WebKit trên Windows không phải iPhone thật; T5 cần thử mở/đóng cây khoảng 20 lần trong Zalo trên iPhone. Cây 3D chờ `prepare()` xong mới hiện; mạng rất chậm thì chữ "Đang thắp đèn cây thông…" hiện lâu. Chưa commit.

- 17/12/2026: Gemini 4 Neon (vá 1 P1 + 2 P2 từ đợt T5 Playwright & xác minh lại toàn bộ nhánh T1–T5). Đổi: `src/roomHover.ts` (đợi `drawCell('stocking')` tải xong ở `?calm` rồi mới dừng rAF và gọi `startSheets()` trong `renderStocking` để tải ngay `stocking.webp` kể cả khi nhảy thẳng `?p=0.8662&calm` trước khi cảnh 1 xong), `src/tree3d.ts` (ẩn `ringGroup` khi chuyển sang tab `5 kỷ vật` để giữ tương phản sạch trên nền cây 3D; thêm `syncOverlayBars()` gắn `.is-covered` + `inert` cho `.tree3d-bar` và `inert` cho `.tree3d-tabs` khi khung phóng ảnh mở), `src/style.css` (`.tree3d-bar.is-covered { visibility: hidden; pointer-events: none; }` giữ nguyên kích thước canvas WebGL không cấp phát lại).
  - `npm run build` (`check-private` + `tsc --noEmit` + `vite build`) đạt. Playwright kiểm chứng trực tiếp bản `dist/` + xem 7 ảnh chụp (`p1_calm_stocking`, `p2_keepsakes_{desktop,mobile,landscape}`, `p2_zoom_{desktop,mobile,landscape}`): `?calm` lần rê đầu vào `Đôi tất đỏ` vẽ đầy đủ hình tất (`3420 px`, không trắng hình); `1440×800` mở phóng xem ẩn sạch `.tree3d-bar` (`visibility: hidden`, `inert: true`), kích thước canvas WebGL giữ nguyên `938×627`, `Escape` đóng đúng trình xem mà không đóng hộp thoại; tab `5 kỷ vật` nền cây sạch chữ nét và bấm đủ `5/5`; mobile `390×844` & ngang `844×390` không rò rỉ hover; WebKit `390×844` mở/đóng cây 6 vòng liên tiếp `#stage` giữ nguyên WebGL (`stageOk: true`), 0 lỗi trang/console.
  - Còn dở: chờ bạn duyệt commit/push cụm T1–T5; sau đó bạn thử trên iPhone thật trong Zalo/Messenger (~20 vòng mở/đóng cây) để tick `[x]` T5 (và việc 14); song song điền thông tin thật vào `src/bong.ts`, bỏ 3–5 ảnh vào `work/bong/`, ảnh bạn bè vào `work/photos/`, cập nhật `work/gifts.json`, xóa album thử `testalbum2026a01` trên Supabase và đăng Netlify trước 24/12.

- 17/12/2026: Gemini 4 Neon (tối ưu mạng chậm cho `openTree()` theo ghi chú rủi ro T4). Đổi: `src/memory.ts` (tách `paintLine()` chạy nền không chặn `prepare()`, thêm `lineGen` tránh cuộc gọi cũ ghi đè dây ảnh mới và giữ `prevCloud.revoke()` trong `.finally()`). `npm run build` (`check-private` + `tsc --noEmit` + `vite build`) đạt; kiểm thử Playwright WebKit `390×844` khi giả lập trễ 8 giây cho ảnh dây lò sưởi: `.tree3d-canvas` dựng trong ~2,7 giây sau khi chạm mà không bị chặn theo 8 giây, mở dây ảnh & hồ sơ Bông bình thường, 0 lỗi console/JS. Đã commit tại chỗ; chờ bạn duyệt `git push`, soát chéo nhẹ (nếu cần) và thử máy thật.

- 17/12/2026: Gemini 4 Carbon (gia cố thêm ca biên WebKit 16 ngữ cảnh WebGL + `<dialog>` đóng/mở nhanh khi kiểm thử 25 vòng liên tiếp). Đổi: `src/tree3d.ts` (dùng chung 1 `WebGLRenderer` duy nhất qua `acquireRenderer()`, thu bộ đệm vẽ về `1×1` khi đóng để giải phóng VRAM ngay mà không tạo ngữ cảnh WebGL thứ 17 trên WebKit / iOS Safari, đồng thời gỡ sạch trình nghe trên canvas dùng chung bằng `AbortController`; đưa `.tree3d-viewer` ra phủ trọn `.tree3d-root`), `src/memory.ts` (chặn `if (this.dialog.open) return;` ở sự kiện `close` bất đồng bộ để đóng/mở nhanh không xóa nhầm nội dung hộp thoại mới), `src/style.css` (nâng độ tương phản nền kính đậm cho `.tree3d-keep` ở tab `5 kỷ vật`).
  - `npm run build` (`check-private` + `tsc --noEmit` + `vite build`) đạt. Playwright trên `dist/` (`?p=0.8662` thường & `?calm` ở `1440×800`, `390×844`, `844×390` + soi 8 ảnh chụp + **25 vòng mở → phóng xem → quay lại → 5 kỷ vật → đóng liên tiếp trên WebKit `390×844`**): `0` cảnh báo trần ngữ cảnh WebGL, `0` lỗi console/JS/mạng (`errors: []`), `#stage` giữ nguyên WebGL (`stageContextLost: false`). Chưa commit.
