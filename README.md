# Sân khấu sinh nhật Huy Hoàng

Thế giới 3D toàn màn hình: sân khấu chính, màn hình sinh nhật, giàn đèn, bánh sinh nhật, sàn diễn dài và khu ghế khán giả. Khu vực đi lại rộng 64 × 68 đơn vị, có va chạm với loa, ghế, bánh và biên hội trường.

```bash
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị. `npm run build` tạo thư mục `dist`; `npm run preview` xem bản dựng.

- WASD hoặc phím mũi tên: đi theo hướng camera; giữ Shift để chạy.
- Con lăn chuột hoặc chụm hai ngón: zoom. Các nút ＋ / − để chỉnh gần xa; ↺ đặt lại camera. Ở góc nhìn thứ nhất, zoom điều chỉnh góc mở ống kính.
- Kéo chuột hoặc vuốt vùng 3D: nhìn quanh 360°; V hoặc nút camera: đổi góc nhìn thứ nhất / thứ ba.
- Điện thoại: giữ các nút mũi tên để di chuyển, giữ Chạy để tăng tốc; vuốt vùng trống để nhìn.
- Chọn động tác rồi bấm Thực hiện. Di chuyển hoặc Dừng động tác để kết thúc.
- E hoặc nút tương tác khi đứng gần bánh: mở lời chúc. Escape đóng lời chúc.
- Nút nhạc: phát / tạm dừng bài hát gốc; nút ⛶: toàn màn hình.

Nhân vật chính tải trực tiếp từ `public/assets/tripo_convert_15eb50cf-e3db-4627-b703-1ef3be496a4b.glb`. Tệp này chứa rig và 12 clip gốc: `dance_02`, `agree`, `cheer`, `walk`, `heart_pose`, `flip`, `afraid`, `dance_05`, `box_02`, `angry_02`, `clap`, `run`.

Đi thường dùng clip `walk` nhúng sẵn, Shift chuyển sang `run`. Ứng dụng không dùng clip đi bộ tự tạo trong `src/walk-animation.js` hay ghép animation từ model cũ nữa. Các clip đều có thể phát từ thanh động tác, gồm **Cổ vũ** (`cheer`). Trạng thái nghỉ giữ một khung của `agree`. Mô hình thứ hai được đặt cạnh sân khấu.

Model nữ `public/assets/tripo_convert_dc31f3bf-2c0d-44b9-8a27-90be13a631f9.glb` đứng trên sân khấu tại x = -2.8, z = -11, cao 1.75 đơn vị, chân chạm mặt sàn y = 0.04 và hướng về khán giả. Đây là model tĩnh không có rig; tệp `animations.glb` không được ghép vào model này. Nhân vật chính có va chạm với model nữ. Model nữ được tải nền sau nhân vật chính và không tham gia lượt vẽ bóng động vì mesh có mật độ cao.

## Kiểm tra

```bash
npx playwright install chromium
node tests/game.mjs
```

Máy có Chromium sẵn có thể truyền đường dẫn bằng `CHROMIUM_PATH`. Mặc định kiểm tra máy chủ ở `http://127.0.0.1:5174/` (đổi bằng `GAME_URL`). Kiểm tra trình duyệt gồm tải GLB, di chuyển, chuyển camera, phát 12 clip, lời chúc và bố cục điện thoại. GPU phần mềm có thể chậm hơn máy người dùng.

Clip đi bộ và chạy được chuyển thành vòng lặp tại chỗ bằng cách khử dịch chuyển tuyến tính của pelvis, giữ nguyên chuyển động khớp và chân của clip gốc. Nhân vật tăng/giảm tốc và xoay hướng có nội suy; tốc độ phát animation được tính theo quãng đường gốc của clip, thời lượng và tỷ lệ model để khớp tốc độ di chuyển. Kiểm tra hồi quy clip gốc bằng `node tests/motion.mjs`.

### Chuyển động nhân vật

`CharacterMotor` chạy mô phỏng với bước cố định 1/60 giây, tách khỏi nhịp vẽ, và nội suy vị trí/hướng ở mỗi khung hình. Camera bám vị trí đã nội suy, chỉ làm mềm phần xoay và zoom. Khi chuyển tab, đồng hồ cập nhật được đặt lại để tránh chạy bù thời gian.

`makeInPlace` còn căn gốc ngang của clip đi bộ/chạy với xương pelvis ở tư thế gốc. Trục đứng được xác định từ biến đổi của rig (GLB này dùng local Z hướng lên); khử dịch chuyển cuối vòng đơn thuần không sửa được sai lệch giữa tư thế đứng và bắt đầu chạy.

Kiểm tra chuyển động trên bộ xương thật của GLB và mô phỏng nhiều nhịp khung hình:

```bash
node tests/locomotion.mjs
node tests/character-motor.mjs
node tests/motion.mjs
```

### LED và khán giả

Sân khấu có 8 bảng LED dạng equalizer, dải LED viền sàn diễn và màn hình, cùng ánh sáng xanh ngọc/hồng. Khán đài có 84 khán giả đơn giản với trang phục, màu da/tóc và tư thế khác nhau, vỗ tay hoặc giơ que sáng. Các bộ phận được vẽ bằng InstancedMesh, không nhân bản 84 nhân vật GLB nặng. Chuyển động tay cập nhật 20 lần/giây.

Nút **Dừng hiệu ứng** dừng hoạt ảnh khán giả, bảng LED và đèn quét; bật lại để tiếp tục. Tùy chọn giảm chuyển động của hệ điều hành được áp dụng khi mở trang. Đèn chuyển chậm, không dùng strobe.

Kiểm tra riêng cảnh mới: `node tests/atmosphere.mjs` (cùng cấu hình `CHROMIUM_PATH` và `GAME_URL` như các bài kiểm tra trình duyệt khác).
