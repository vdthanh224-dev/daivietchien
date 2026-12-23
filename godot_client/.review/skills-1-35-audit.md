# Rà soát kỹ năng tướng 1–35 và lỗi Phục Kích

Đã đối chiếu 69 kỹ năng với mô tả trong server và Godot, chạy các bộ kiểm tra hành vi liên quan, bổ sung ca hồi quy cho lỗi tái hiện được. Kết quả dưới đây ghi nhận lượt rà soát trong workspace. Xem `skills-publish-validation.md` để biết kiểm tra riêng của bản chuẩn bị push; trạng thái Render phải được xác minh riêng.

## Phạm Ngũ Lão — Phục Kích

Với Kiếm Thuận Thiên màu Đen (Spade) trên tay như tình huống được báo, lá này dùng làm chi phí Phục Kích được; server đã xác nhận chuyển thành Đột Kích Trộm Lương và cướp bài thành công. Giới hạn: một lần mỗi lượt, dùng bài trên tay, mục tiêu khác trong cự ly Ngựa 1, có bài trong vùng chơi và không miễn nhiễm.

Lỗi tái hiện ở Godot: bật Phục Kích rồi kéo lá bài không bắt đầu kéo vì `_update_action_btn()` để `drop_mode = NONE`; việc xét mục tiêu kéo cũng chưa đi qua điều kiện kỹ năng. Đã sửa để kéo theo mục tiêu của kỹ năng. Đã kiểm tra cả chọn lá → chọn tướng → bấm dùng và kéo thả, xác nhận gửi `USE_SKILL`, `Phục Kích`, đúng ID lá gốc và mục tiêu. Bài Trắng và trang bị đang mang không được dùng làm chi phí. Không chọn chuyển hóa thì lá kiếm vẫn được trang bị bình thường.

## Những lỗi đã sửa trong nhóm 1–35

| Tướng/kỹ năng | Lỗi đã tái hiện | Kết quả sau sửa |
|---|---|---|
| 3 — Uất Khí | Người thật chọn đồng đội trước thì kết thúc quá sớm, mất quyền chọn người thứ hai. | Được chọn tối đa hai người tùy ý hoặc dừng; AI và hết giờ vẫn chỉ trợ giúp đồng đội rồi kết thúc. |
| 6 — Bát Nạ | UI đọc `sub` thay vì `subType`, chặn Vũ Khí ngoài tầm và mất nhãn hiệu ứng Giáp. | Vũ Khí đánh xa, Giáp có nhãn bỏ qua giáp, gửi đúng chi phí và mục tiêu. |
| 7 — Tiên Phong | Hàm đếm Trảm UI đọc sai khóa loại phụ, nhánh dự phòng không hoạt động. | Dùng đúng `subType`; điều kiện theo tên vẫn hoạt động. |
| 21 — Nghịch Ý | Khi tiếp tục đòn Trảm, mất tính không thể Đỡ và yêu cầu hai Đỡ; chuyển mục tiêu không xét lại Giáp. | Tiếp tục xử lý đòn gốc, giữ hiệu ứng và Hủ Rượu, xét lại mục tiêu mới, không tính thêm lượt Trảm hay rút bài lần hai. |
| 21 → 14 — Nghịch Ý/Dạ Trạch | Cho chuyển Trảm sang Triệu Quang Phục tay trống. | Server chặn trước khi thu chi phí; UI bỏ gợi ý và chặn chọn mục tiêu đó. |
| 13, 22 — Giặc Tới local | Còn nhánh miễn nhiễm từ kỹ năng cũ của Phạm Tu/Ngô Quyền; cùng nhánh cũ chứa Yết Kiêu. | Xóa miễn nhiễm cũ. Ca Godot thực thi xác nhận Phạm Tu và Ngô Quyền phải đáp trả hoặc chịu sát thương. |
| 28 — Tây Phu | Chuyển thẳng sang Huyết Chiến, bỏ qua cơ hội Diệu Kế Phá Mưu. | Đi qua luồng hóa giải cẩm nang chung; Diệu Kế hủy được Huyết Chiến. |
| 32 — Cận Vệ | Khi nhận hoặc từ chối đỡ thay, mất tính không thể Đỡ của Trấn Nam/Tiên Phong/Phá Tống, cả sau Nghịch Ý. | Giữ hiệu ứng qua phản hồi và lưu/khôi phục; vẫn xét Giáp người nhận đòn trước sát thương. |
| 33 — Định Quốc | Tạo Huyết Chiến với hằng loại cẩm nang không tồn tại. | Dùng đúng loại cẩm nang tức thời. |
| 33 — Tận Trung | Bộ đếm hai lần giữ qua lượt của người khác. | Đặt lại bộ đếm cho mọi người khi chuyển lượt. |

## Từng kỹ năng

“Đạt” nghĩa là các ca liên quan đã chạy qua trong đợt này; không khẳng định đã bao phủ mọi tổ hợp có thể có. Godot đã được đối chiếu mã cho cả nhóm; kiểm tra tương tác thực thi tập trung vào các lỗi UI, gợi ý mục tiêu và bộ chọn bài, không phải thao tác tay toàn bộ 69 kỹ năng.

| ID | Tướng | Kỹ năng 1 | Kỹ năng 2 |
|---|---|---|---|
| 1 | Cao Lỗ | Chế Nỏ: Đạt — chỉ chuyển Đen, bật/tắt, Nỏ thật và Nỏ chuyển hóa rút đúng bài. | — |
| 2 | Đào Hãn | Xạ Thuẫn: Đạt — giảm cự ly. | Phù Trấn: Đạt — rút khi Trảm không vũ khí, đổi vũ khí tay/đang mang. |
| 3 | Thi Sách | Hịch Nghĩa: Đạt — máu đầu trận, mất máu/rút bài, hồi sinh và mất kỹ năng. | Uất Khí: Đã sửa — chọn người thứ hai; AI và hết giờ. |
| 4 | Lê Chân | Triều Dâng: Đạt — chọn trang bị, mục tiêu và giới hạn lượt. | Lập Làng: Đạt — rút theo sát thương, đúng thời điểm sau bỏ bài. |
| 5 | Thánh Thiên | Dũng Nữ: Đạt — hai Đỡ khi mục tiêu nhiều máu hơn, kể cả sau Nghịch Ý/Cận Vệ. | Thủ Mục: Đạt — giảm sát thương với chi phí Đỏ/Trắng. |
| 6 | Vũ Thị Thục | Trinh Liệt: Đạt — cướp bài nguồn gây sát thương, giải quyết cứu sống trước. | Bát Nạ: Đã sửa UI — cơ bản/cẩm nang/vũ khí/giáp, Vũ Khí đánh xa, không tính lượt Trảm. |
| 7 | Nàng Nội | Tiên Phong: Đạt — rút thêm, không giới hạn Trảm lượt đầu, rút/không thể Đỡ theo số Trảm; sửa khóa loại phụ UI. | Trận Tiền: Đạt — hạ gục, chọn rút hoặc hồi máu. |
| 8 | Triệu Quốc Đạt | Khởi Binh: Đạt — kích hoạt sau sát thương, chuỗi bài Đỏ. | Huynh Trưởng: Đạt — trao bài/rút hai, tiếp tục sau cứu mạng. |
| 9 | Triệu Thị Trinh | Chiến Tượng: Đạt — ngựa và thưởng sát thương. | Oai Nhược: Đạt — bỏ bài rồi Đỡ, tương tác Giáp và giới hạn Đỡ. |
| 10 | Lý Bí | Dựng Nước: Đạt — lượt mở đầu, hồi máu và lấy bài Đỏ từ bài bỏ. | Xưng Đế: Đạt — điều kiện đầy máu, rút sau bỏ bài. |
| 11 | Triệu Túc | Tùng Nghĩa: Đạt — ngựa/giáp, rút bài và tăng giới hạn. | Trung Kiên: Đạt — cứu mạng, tự mất máu/rút bài, tiếp tục Trảm/AOE/Huyết Chiến. |
| 12 | Tinh Thiều | Văn Sách: Đạt — cẩm nang thứ hai, rút/dùng lại, không lặp vô hạn. | Hán Lâm: Đạt — xem riêng, đặt trên/đáy, không kích hoạt khi cẩm nang bị hóa giải. |
| 13 | Phạm Tu | Trấn Nam: Đạt — Trảm thường Đen/Vàng, Giáp, giữ không thể Đỡ qua Nghịch Ý/Cận Vệ. | Hóa Dân: Đạt — chi phí Giáp, hồi máu và tiếp tục cuối lượt. |
| 14 | Triệu Quang Phục | Dạ Trạch: Đạt — tay trống chặn Trảm, rút/bỏ bài; đã sửa mục tiêu Nghịch Ý. | Nỏ Đỉnh: Đạt — bỏ kiểm tra tầm ở ngưỡng máu đúng. |
| 15 | Phùng Hưng | Phục Hổ: Đạt — đối thủ đáp đủ hai Trảm khi chủ động/bị Huyết Chiến. | An Dân: Đạt — bỏ rút, di chuyển trì hoãn, lựa chọn Huyết Chiến và bỏ qua. |
| 16 | Phùng Hải | Lực Địch: Đạt — hai vũ khí, cộng tầm, rút theo trang bị thiếu. | Hùng Sức: Đạt — vũ khí tay/đang mang, cự ly một, giới hạn lượt, sát thương/rút. |
| 17 | Mai Thúc Loan | Vạn An: Đạt — hai lá, giới hạn hai lần, chỉ lần đầu rút, miễn nhiễm và trùng trì hoãn. | Đế Nghiệp: Đạt — rút khi gây sát thương đơn mục tiêu bằng cẩm nang. |
| 18 | Khúc Thừa Dụ | Khoan Giản: Đạt — làm tròn số trang bị, tăng giới hạn, rút sau bỏ bài. | Chính Thống: Đạt — trao/lộ bài, dữ liệu lộ riêng chủ kỹ năng. |
| 19 | Khúc Hạo | Khoan Hòa: Đạt — tự rút, chọn thêm người, kết thúc và chờ sau bỏ bài. | Cải Cách: Đạt — hai lá gồm trang bị đang mang, đổi bài và giới hạn lượt. |
| 20 | Dương Đình Nghệ | Nghĩa Tử: Đạt — bỏ bài, chịu thay một sát thương/rút ba, từ chối và hết giờ. | Dưỡng Binh: Đạt — cuối lượt người khác không ai nhận sát thương. |
| 21 | Kiều Công Tiễn | Nghịch Ý: Đã sửa — hiệu ứng Trảm, Giáp, Dạ Trạch, AI, hết giờ, lưu/khôi phục và Liên Châu. | Dẫn Cầu: Đạt — trao bài, ép Trảm hoặc chọn cướp hai lá, giới hạn lượt. |
| 22 | Ngô Quyền | Thủy Chiến: Đạt — chuyển Trắng/Vàng thành Bãi Cọc, miễn nhận Bãi Cọc; bỏ miễn Giặc Tới local cũ. | Cọc Ngầm: Đạt — chi phí Đen gồm Vũ Khí, thưởng sát thương có Bãi Cọc, phản hồi Huyết Chiến/Giặc Tới. |
| 23 | Dương Tam Kha | Đoạt Vị: Đạt — lấy bài tay và trang bị sau tử trận. | Xưng Vương: Đạt — đồng hạng nhiều/ít trang bị và chọn bỏ bài. |
| 24 | Ngô Xương Ngập | Thiên Cảm: Đạt — đổi trì hoãn/rút hai, bỏ và chặn trì hoãn ở ngưỡng máu. | Ẩn Tích: Đạt — cất lá, giữ bí mật và dùng như Đỡ. |
| 25 | Ngô Xương Văn | Nam Tấn: Đạt — rút đúng một khi dùng Trảm. | Bình Sạn: Đạt — chi phí trang bị, vùng bài mục tiêu, hủy rồi rút. |
| 26 | Đỗ Cảnh Thạc | Cát Cứ: Đạt — cẩm nang đơn mục tiêu, hóa giải, chuyển hóa và loại trừ. | Cố Thủ: Đạt — tăng khoảng cách phòng thủ chỉ khi mang Giáp. |
| 27 | Kiều Thuận | Hồi Hồ: Đạt — có/không dùng Trảm, giảm lần sát thương đầu và hết hạn. | Phòng Duyện: Đạt — chọn màu, bỏ qua, tiếp tục cuối lượt. |
| 28 | Nguyễn Siêu | Liệt Chiến: Đạt — thắng/thua Huyết Chiến, đầy máu và cận tử. | Tây Phu: Đã sửa — Huyết Chiến đi qua Diệu Kế Phá Mưu. |
| 29 | Lã Đường | Tế Giang: Đạt — mục tiêu có/không ngựa. | Ưu Thiếp: Đạt — vùng bài, bỏ qua, lưu/khôi phục, giữ Hủ Rượu, không tính Trảm hai lần. |
| 30 | Đinh Bộ Lĩnh | Thu Phục: Đạt — điều kiện máu, hai lần/lượt, tiếp tục cẩm nang. | Vạn Thắng: Đạt — hạ Sứ Quân, rút hai/hồi một. |
| 31 | Đinh Liễn | Trữ Quân: Đạt — trả máu, tổng rút năm. | Cột Kinh: Đạt — mất máu do Trữ Quân/nhận sát thương, người được chọn tự bỏ bài. |
| 32 | Đinh Điền | Trung Tiết: Đạt — người khác và bản thân cận tử, sống sót. | Cận Vệ: Đã sửa — nhận/từ chối, giữ không thể Đỡ, hai Đỡ, xét Giáp mới, AI và lưu/khôi phục. |
| 33 | Nguyễn Bặc | Định Quốc: Đã sửa — loại Huyết Chiến, chi phí trang bị Đen. | Tận Trung: Đã sửa — tối đa hai lần mỗi lượt và đặt lại qua lượt người khác. |
| 34 | Phạm Hạp | Bao Lăm: Đạt — người khác/bản thân hồi máu và số máu thực hồi. | Trấn Thủ: Đạt — dùng trang bị tay/đang mang như Đỡ. |
| 35 | Lê Hoàn | Phá Tống: Đạt — chi phí điểm thấp hơn, giữ không thể Đỡ qua Nghịch Ý/Cận Vệ. | Thân Chinh: Đạt — đưa bài/nhận thêm sát thương, tương tác phòng hộ. |

## Kiểm tra cuối

32 bộ server đều đạt sau các sửa cuối: `test_cao_lo_co_bien`, `test_dao_han_phu_tran`, `test_thi_sach_hich_nghia`, `test_thi_sach_uat_khi`, `test_le_chan_lap_lang`, `test_doan_dao_bat_na`, `test_nang_noi_skills`, `test_tran_tien_huynh_truong`, `test_khoi_binh`, `test_chien_tuong`, `test_heroes_9_12`, `test_tinh_thieu_van_sach`, ba bộ `test_heroes_*_audit`, `test_heroes_29_40`, `test_heroes_51_60`, `test_phuc_kich`, `test_2v2_regressions`, `test_tran_nam`, `test_luc_dich`, `test_coc_ngam`, `test_duong_dinh_nghe`, `test_ai_nghich_y`, `test_ai_da_trach`, `test_target_card_selection`, `test_table_cards`, `test_ai_tactics`, `test_water_weapon`, `test_deck_balance`, `test_heroes_13_16`, `test_heroes_17_20`.

6 bộ Godot 4.5.1 đều đạt, log cuối không ERROR/WARNING: `test_phuc_kich`, `test_heroes_1_12_audit`, `test_heroes_13_24_audit`, `test_target_hints`, `test_target_card_picker`, `test_battle_ui_regressions`. Log nằm tại `.review/skills-final-*.log`.

`deno check server/main.ts`, `deno check` engine, `node --check` engine và `git diff --check` các file liên quan đều đạt.

Các kiểm tra server là kiểm tra trước triển khai; không phải xác nhận Render đã chạy bản sửa. Godot Tây Phu/Định Quốc hiện dựa vào server; đợt này không bổ sung bộ xử lý offline riêng cho hai kỹ năng đó.
