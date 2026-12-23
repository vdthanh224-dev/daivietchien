# Rà soát kỹ năng tướng 36–70

Phạm vi thực hiện: 52 kỹ năng của 25 tướng, ID 36–60. Theo yêu cầu mới nhất, tạm bỏ qua tướng có dưới hai kỹ năng, trừ Cao Lỗ. Tướng 61–70 hiện mỗi tướng chỉ có một kỹ năng được mô tả nên được giữ nguyên, không bổ sung kỹ năng thiếu. Cao Lỗ đã được kiểm tra ở đợt 1–35 và bộ kiểm tra Chế Nỏ được chạy lại trong đợt này.

Kết quả áp dụng cho lượt rà soát mã nguồn trong workspace. Đã chạy lại kiểm tra sau các sửa cuối; xem `skills-publish-validation.md` cho lượt xác nhận riêng của bản chuẩn bị push. Trạng thái Render phải được xác minh riêng.

## Lỗi đã tái hiện và sửa

| Tướng / kỹ năng | Lỗi trước sửa | Hành vi sau sửa |
|---|---|---|
| 36 — Trao Bào | Nhận và đeo trang bị đi qua nhánh riêng, làm mất vũ khí đầu của Lực Địch, không nạp lại Áo Bào và bỏ sót Khai Sáng/Chế Nỏ. Local bỏ lá bên cho nhưng không chuyển sang bên nhận. | Server dùng chung cơ chế lắp trang bị. Local chuyển lá thật vào tay người nhận AI, rồi hồi Máu/rút bài theo kỹ năng. |
| 37 — Trác Lạc | Hàm màu cũ nhận cả Vàng như Đen; chỉ định ID sai có thể làm tiêu hao một lá Đen khác. Cứu mạng và AI cũng nhận sai màu. | Chỉ nhận màu Đen trong hệ bốn màu; ID sai bị từ chối và giữ nguyên bài. Đồng bộ dùng bài, tự cứu và AI. |
| 37 — Ngọa Triều | Bỏ sót Xích Tâm Tỏa, Hịch Tướng Sĩ, Phủ Để Trừu Tân; luồng nhiều mục tiêu có thể chọn tướng còn 1 Máu. | Server và giao diện chặn các mục tiêu đó trước khi thu phí. Đổi lá không chỉ định mục tiêu vẫn hợp lệ. |
| 38 — Mưu Định | Cọc rút chỉ còn một lá thì không trộn cọc bỏ giữa hai lần lật, chỉ xem được một lá dù còn bài. | Trộn lại sau khi lấy lá đầu; xem đủ hai lá khi cọc bỏ còn bài. |
| 39 — Dời Đô | Local chờ `queue_free()` nên trong cùng khung hình vẫn đếm bài đã bỏ vào số bài trên tay. | Loại bài cũ khỏi vùng tay ngay trước khi rút và cập nhật số lượng. |
| 40 / 44 — Thân Chinh / Sơn Chiến | Gợi ý mục tiêu dùng nhầm quy tắc của lá nguyên liệu; nút dùng vẫn bật khi đã hết lượt Trảm. | Gợi ý theo đòn Trảm sau chuyển hóa, đúng tầm/Dạ Trạch/chi phí; nút và bước gửi đều kiểm tra giới hạn Trảm, vẫn cho phép lượt Trảm được cộng thêm. |
| 42 — Định Triều | Local bỏ cẩm nang bên cho nhưng không thêm vào tay người nhận. | Chuyển đúng lá và cập nhật số bài người nhận. |
| 45 — Phò Vương | Đòi ít nhất một trang bị, bỏ sót đồng hạng nhiều nhất khi cả bàn có 0. | Server và Godot kích hoạt cả trường hợp đồng hạng 0; tắt khi có người mang nhiều trang bị hơn. |
| 49 — Chuyên Chế | “Tự mất 1 Máu” lại đi qua sát thương, bị Áo Bào/Hồi Hồ/Nghĩa Tử can thiệp và kích hoạt nhầm hiệu ứng nhận sát thương. Phản hồi sai lá bị coi là từ chối; trang bị đã cũ có thể làm mất phí. Local còn gọi hàm cập nhật trang bị không tồn tại và giữ dữ liệu trang bị đã hủy. | Trừ Máu trực tiếp, giữ hiệu ứng mất Máu và Hấp Hối; không tính thành sát thương. Từ chối đầu vào sai trước khi đổi trạng thái/thu phí, dọn nguồn khi xong. Local xóa cả ô trang bị lẫn dữ liệu lá, không còn lỗi gọi hàm. |
| 49 — Đoạt Quyền | Áo Bào thu được sau tử trận có thể còn 0 điểm chặn do không đi qua cơ chế lắp trang bị. | Lắp qua cơ chế chung và có đủ 2 điểm chặn. |
| 51 — Diên Hồng | Chỉ tiêu hao cộng sát thương khi gây sát thương, nên Trảm bị Đỡ hoặc giáp chặn giữ buff sang lá sau; thiếu dữ liệu buff trong snapshot. UI dùng tầm/điều kiện của cẩm nang bị bỏ. | Gắn buff vào lá Trảm kế tiếp khi sử dụng; cùng lá giữ bonus qua đổi mục tiêu, giáp chặn và Vạn Kiếp. Tiêu hao cả khi không trúng; snapshot có buff. Gợi ý đúng mọi người sống khác, không phụ thuộc tầm hay bài trên tay mục tiêu. |

Đã kiểm tra riêng Diên Hồng qua Nghịch Ý nhận/từ chối chuyển đòn, Cận Vệ nhận/từ chối, lưu rồi khôi phục trận, và hai mục tiêu Vạn Kiếp. Ca Cận Vệ mặc giáp chặn đòn đầu làm mất bonus ở mục tiêu Vạn Kiếp thứ hai cũng đã tái hiện, sửa và chạy lại sạch.

Chuyên Chế đã kiểm tra thêm: giữ điểm Áo Bào, giữ Hồi Hồ, không chuyển qua Nghĩa Tử, không kích hoạt Động Phục, kích hoạt Ấp Phụ/Cột Kinh trên server, Hịch Nghĩa hồi sinh, hai người cùng về 0 Máu, cứu sống và trở về giai đoạn ra bài sau lưu/khôi phục.

## Kết quả từng kỹ năng

“Đạt” nghĩa là đã đọc luồng xử lý và chạy các ca server liên quan trong đợt này. Đây không phải khẳng định đã bao phủ mọi tổ hợp. Các kiểm tra Godot thực thi được liệt kê riêng ở dưới; không suy ra rằng toàn bộ 52 kỹ năng đã được chơi thử từng nhánh offline.

| ID | Tướng | Kỹ năng và kết quả |
|---|---|---|
| 36 | Dương Vân Nga | **Trao Bào:** đã sửa luồng trang bị và chuyển bài local; nhận/giữ/lắp, hồi Máu và rút đạt. **Nhiếp Chính:** phản hồi và tiếp tục AOE đạt. |
| 37 | Lê Long Đĩnh | **Bạo Nộ:** cộng dồn rượu, đồng hạng nhiều Máu nhất, cuối lượt và cận tử đạt. **Trác Lạc:** đã sửa màu/ID; dùng Đen và tự cứu đạt. **Ngọa Triều:** đã sửa các cẩm nang bị bỏ sót, nhiều mục tiêu và đổi lá đạt. |
| 38 | Đào Cam Mộc | **Phò Tá:** chọn người và rút đúng bài đạt. **Mưu Định:** chọn lá/người nhận/đặt lá còn lại lên đầu đạt; đã sửa trộn cọc khi còn một lá. |
| 39 | Lý Công Uẩn | **Dời Đô:** lựa chọn và đổi tay đạt; đã sửa đếm bài local. **Thái Bình:** điều kiện kích hoạt và giới hạn giữ bài đạt. |
| 40 | Lý Phật Mã | **Thân Chinh:** mọi lá trên tay thành Trảm, không dùng trang bị đang mang, đáp Huyết Chiến và cộng lượt Trảm đạt; đã sửa UI mục tiêu/giới hạn. **Phạt Chăm:** sát thương cộng dồn và điều kiện giai đoạn ra bài đạt. |
| 41 | Lý Nhật Tôn | **Đại Việt:** chọn màu và rút bài theo màu đạt. **Thủ Pháp:** dùng đủ màu, rút và bỏ đúng một lá đạt. |
| 42 | Lý Đạo Thành | **Can Gián:** đặt/hủy cẩm nang trì hoãn, chi phí, từ chối và tương tác Thang Mộc đạt. **Định Triều:** trao cẩm nang và giới hạn lượt đạt; đã sửa chuyển lá local. |
| 43 | Ỷ Lan | **Nhiếp Chính:** cho bài và hiệu ứng theo điều kiện đạt. **Khuyến Nông:** nhận/từ chối sau hồi Máu đạt. |
| 44 | Tông Đản | **Thổ Binh:** các điểm bài 0–5 đạt. **Sơn Chiến:** trang bị trên tay/đang mang và phản hồi đạt; đã sửa UI mục tiêu/giới hạn. |
| 45 | Thân Cảnh Phúc | **Động Phục:** các nguồn sát thương và rút 2+1 đạt. **Phò Vương:** đã sửa đồng hạng 0, kiểm tra cả cự ly công và thủ ở server/Godot đạt. |
| 46 | Tô Hiến Thành | **Thiết Diện:** chặn cướp/phá đúng loại đạt. **Thang Mộc:** lựa chọn, hết giờ, Diệu Kế và Can Gián đạt. **Giải Ách:** phán xét thành công/thất bại và di chuyển cẩm nang đạt. |
| 47 | Lý Thường Kiệt | **Tiến Thoái:** đổi Trảm/Đỡ và phản hồi đạt. **Nam Quốc Sơn Hà:** kích hoạt từ các nguồn sát thương và tiếp tục xử lý đạt. |
| 48 | Trần Cảnh | **Khai Sáng:** lắp vũ khí/giáp và hồi Máu đạt, gồm nhận qua Trao Bào. **Cương Kỷ:** ngưỡng điểm thấp/cao đầu lượt, vũ khí/giáp cuối lượt đạt. |
| 49 | Trần Thủ Độ | **Chuyên Chế:** đã sửa mất Máu, đầu vào sai, cứu sống và dữ liệu local; các ca phối hợp nêu trên đạt. **Đoạt Quyền:** thu trang bị sau tử trận đạt; đã sửa nạp lại Áo Bào. |
| 50 | Trần Liễu | **Ấp Phụ:** nhận sát thương và mất Máu do Chuyên Chế, rút và thu Trảm đạt. **Bổn Phận:** bài tay/trang bị đang mang, điểm cao/thấp/trung đạt. |
| 51 | Trần Hoảng | **Hội Nghị:** chọn người tùy ý, chặn trùng và Mở Kho ảo đạt. **Diên Hồng:** đã sửa tiêu hao và snapshot; cộng dồn, Đỡ/giáp, đổi mục tiêu, hai mục tiêu và lưu/khôi phục đạt. |
| 52 | Trần Khâm | **Thiền Tâm:** cận tử bỏ hai lá tự hồi đạt. **Trúc Lâm:** thỏa 3/2/0 điều kiện đạt. |
| 53 | Trần Quốc Tuấn | **Hịch Tướng:** góp Trảm và thưởng Trảm nguyên tố của người khác đạt. **Vạn Kiếp:** từ chối mục tiêu sai, xử lý hai mục tiêu và Diên Hồng đạt. |
| 54 | Trần Quang Khải | **Thái Bình:** chọn giáp từ cọc bỏ đạt. **Thượng Tướng:** hai ngựa không giới hạn/không thể Đỡ, một ngựa vẫn được Đỡ đạt. |
| 55 | Trần Nhật Duật | **Đồng Hóa:** đổi vai Huyết Chiến và rút đạt. **Bổn Tộc:** cự ly, giới hạn theo từng mục tiêu, bí mật bài, đầu vào sai và lấy Bánh Chưng rồi trả đủ ba/toàn bộ đạt. |
| 56 | Trần Quốc Toản | **Phá Cường Địch:** Trảm đầu không vũ khí cộng sát thương đạt. **Cam Lạc:** mất lá Vàng và rút trang bị được thêm bài, các vùng bài đạt. |
| 57 | Trần Bình Trọng | **Bảo Quốc:** chọn người sống khi chủ kỹ năng chết, bỏ bài ở ba vùng, thứ tự trước kết thúc trận đạt. **Quỷ Nam:** bỏ qua Áo Bào/Thủ Mục đạt. |
| 58 | Trần Khánh Dư | **Đoạt Lương:** đặt Cắt Đường Lương và rút hai đạt. **Vân Đồn:** trang bị tay/đang mang, tối đa hai lần, mục tiêu trùng bị chặn và giữ phí đạt. |
| 59 | Phạm Ngũ Lão | **Phục Kích:** Kiếm Thuận Thiên Đen, cướp bài, giới hạn lượt và đầu vào sai đạt; Godot chọn/bấm/kéo chuyển hóa được chạy lại. **Đan Phụ:** Trảm cộng một sau dùng và đặt lại cuối lượt đạt. |
| 60 | Yết Kiêu | **Thấu Thủy:** đổi/giữ Trảm Hỏa, giữ lá vật lý, chi phí sai, giới hạn Trảm/Nỏ Thần, miễn Bãi Cọc đạt. **Trực Thuyền:** phá/bỏ qua sau lưu/khôi phục, Đỡ thành công, mục tiêu được cứu và hết giờ đạt. Không phát hiện lỗi mới cần sửa ở tướng này. |

## Kiểm tra sau sửa cuối

29 bộ server đều đạt:

`test_heroes_36_47_audit`, `test_heroes_48_59_audit`, `test_hero_60_audit`, `test_dien_hong_resolution`, `test_chuyen_che_resolution`, `test_heroes_29_40`, `test_heroes_41_50`, `test_heroes_51_60`, `test_phuc_kich`, `test_2v2_regressions`, `test_luc_dich`, `test_cao_lo_co_bien`, `test_ai_heroes_1_50`, `test_ai_tactics`, `test_ai_strategy`, `test_ai_nghich_y`, `test_ai_da_trach`, `test_water_weapon`, `test_water_chain`, `test_target_card_selection`, `test_target_seats`, `test_table_cards`, `test_waiting_progress`, `test_heroes_1_12_audit`, `test_heroes_13_24_audit`, `test_heroes_25_35_audit`, `test_deck_balance`, `test_tran_nam`, `test_coc_ngam`.

10 bộ Godot 4.5.1 đều đạt, log cuối không có ERROR/WARNING:

`test_skills_36_60_targeting`, `test_heroes_36_47_audit`, `test_heroes_48_59_audit`, `test_phuc_kich`, `test_target_hints`, `test_target_card_picker`, `test_battle_ui_regressions`, `test_water_weapon`, `test_heroes_1_12_audit`, `test_heroes_13_24_audit`.

Các kiểm tra Godot mới thực thi trực tiếp: Phò Vương, chuyển lá Trao Bào/Định Triều, Dời Đô, Chuyên Chế, và gợi ý mục tiêu/giới hạn Thân Chinh, Sơn Chiến, Diên Hồng. Bộ gợi ý mục tiêu chung kiểm tra bàn 4/5/8 ghế; bộ Phục Kích kiểm tra chọn/bấm/kéo lá kiếm Đen.

`deno check server/main.ts`, `deno check` engine, `node --check` engine và `git diff --check` các file tracked liên quan đều đạt. Log cuối ở `.review/skills-36-70-final-*.log`.

## Giới hạn xác minh và offline

Kiểm tra server là kiểm tra trước triển khai. Lượt kiểm tra cục bộ này không xác nhận Render đã chạy các bản sửa; cần kiểm tra triển khai riêng sau push.

Không xác nhận toàn bộ kỹ năng offline đã hoàn chỉnh: Hịch Tướng/Bổn Tộc/Vân Đồn/Phục Kích hiện có nút dùng phụ thuộc chế độ kết nối; Hội Nghị local tự chọn chủ kỹ năng và đồng đội. Một số hiệu ứng thụ động của nhóm 48–59 hiện dựa vào server, gồm Khai Sáng, Đoạt Quyền, Ấp Phụ, Phá Cường Địch, Cam Lạc, Quỷ Nam, Đoạt Lương, Đan Phụ. Các nhánh này chưa được bổ sung bộ xử lý offline trong đợt rà soát này. Phản hồi chọn bài/hiệu ứng hiển thị qua snapshot server không thay thế xác minh chơi offline từng kỹ năng.

Không thay đổi các bản sao `backend/`, `deno-server/`, `deploy_deno/` hay bản sao lưu. Các file đã có chỉnh sửa khác trong workspace được giữ nguyên.
