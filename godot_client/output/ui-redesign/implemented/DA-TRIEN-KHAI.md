# Bản đã áp dụng vào Godot

Đã thay sảnh và đăng nhập bằng nền Sơn hà người dùng cung cấp; ô Chiến Dịch dùng ảnh chiến tuyến được duyệt. File nguồn giữ ở thư mục source-assets; hai ảnh chạy trong game dùng WebP, tổng khoảng 327 KiB.

- Hình giữa sảnh và avatar trên thanh tài khoản cùng đọc lựa chọn avatar đã lưu, gồm trang phục đang trang bị. Đổi avatar/trang phục cập nhật trực tiếp. Không cố định Ngô Quyền. Khi chưa chọn, giữ tướng mặc định hiện có của tài khoản/game.
- 2v2 là hành động chính. Đổi chế độ, phòng đấu, Quân Đoàn và Hướng dẫn còn đường vào. Hàng dưới gồm Tướng, Túi đồ, Chiêu mộ, Cửa hàng, Nhận thưởng. Nhận thưởng mở Điểm danh, Nhiệm vụ, Chiếu chỉ mùa và Sự kiện; chấm báo dùng dữ liệu thật.
- Chiến Dịch hiển thị trạng thái Lv.8 trên sảnh, chặn lối vào và scene khi chưa đủ cấp. Mã server kiểm tra cấp trong hồ sơ tài khoản được xác thực; không lấy cấp từ payload hành động. Dữ liệu cấp vẫn theo cơ chế prefs hiện có. Người có chuyến/trận đã lưu trước thay đổi được xem, hoàn tất hoặc rút lui; không được mở hoạt động mới dưới cấp 8.
- Đăng nhập chia thương hiệu/tranh bên trái và biểu mẫu bên phải. Nút xác nhận cố định dưới vùng cuộn; giữ đăng ký, ghi nhớ, hiện mật khẩu, quên mật khẩu, nhập tiếng Việt và chuyển ô bằng Enter. Canvas riêng của hai màn hình được khôi phục khi chuyển scene.

Ở lượt chỉnh cuối, sảnh cân lại vị trí tranh tướng và cụm 2v2. Thẻ Chiến Dịch dùng ảnh chiến tuyến sáng hơn ở phần minh họa. Khi chưa đủ Lv.8, người chơi vẫn mở được bảng giới thiệu chọn phe và công thủ lãnh thổ. Sảnh hiển thị riêng trạng thái đang tải hồ sơ và có nút thử lại khi tải thất bại.

Ở màn hình ngang thấp, nhãn nằm cạnh ô nhập. Tên hiển thị, email, mật khẩu, ô ghi nhớ và nút tạo tài khoản cùng hiện ở 640×360 trước khi mở bàn phím. Khi bàn phím xuất hiện, vùng nhập cuộn theo ô đang được chọn và nút xác nhận vẫn nằm dưới vùng cuộn. Thông báo của biểu mẫu hiện ngay trên nút xác nhận.

## Kiểm tra đã chạy

- scripts/test_home_redesign.gd: avatar khác nhau, trang phục, ID không hợp lệ, chế độ, trạng thái Lv.7/Lv.8, bảng chọn avatar, nhận thưởng, đăng nhập/đăng ký/khôi phục và bàn phím giả lập. Kích thước 640×360, 915×412, 1280×720, 1920×1080; tỷ lệ chữ 100% và 118%. Chạy qua với dựng hình OpenGL; ảnh trong thư mục này là ảnh game chạy thật, dữ liệu thử nghiệm offline.
- scripts/test_home_quest_gallery.gd qua các kiểm tra bộ sưu tập, trang phục, chiêu mộ, nhiệm vụ, thưởng, hướng dẫn và chuyển bàn 4/5/8 người. Godot báo còn một SceneTreeTimer khi thoát bài tổng hợp.
- Bài mobile của test_home_quest_gallery.gd qua bàn phím, tiếng Việt, khôi phục, tab thông tin tướng và cuộn cảm ứng. Godot báo còn tài nguyên âm thanh Ogg khi thoát bài.
- scripts/test_north_map.gd: PASS.
- Server: test_campaign_access.mjs, test_campaign.mjs, test_campaign_runtime.mjs, test_campaign_progress.mjs đều PASS; node --check server.js và deno check main.ts qua.
- git diff --check trên các file thay đổi: qua.

Chưa kiểm tra trên điện thoại Android/iOS thật, tai thỏ/safe area hay hiệu năng bản xuất. Không đăng nhập hoặc ghép trận công khai trong lượt thử offline. Chưa commit, push, xuất APK hay triển khai Render; thay đổi server chưa được xác minh trên Render.
