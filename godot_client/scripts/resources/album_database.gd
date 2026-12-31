extends RefCounted

# DD05 đối soát server thẻ #15: bậc 2-10 = 25/100/250/550/1050/1800/2750/3850/5000 trận;
# XP hiển thị = trận x25, trần 125.000. Thang cũ trần 40.000 làm bậc client sai.
const XP := [0, 625, 2500, 6250, 13750, 26250, 45000, 68750, 96250, 125000]
const MATCHES := [0, 25, 100, 250, 550, 1050, 1800, 2750, 3850, 5000]
const REWARDS := ["", "", "10 mảnh tướng", "Mảnh tướng tự chọn", "1.000 Bạc · thoại sảnh", "Mảnh tướng tự chọn", "15 mảnh hoặc 1.500 Bạc ở Level 2", "1 Vé Skin Hoàng Gia", "Mảnh tướng tự chọn", "1 Ngọc Tỷ Vỡ · 2.500 Bạc", "Mảnh tướng tự chọn"]
const MEDALS := ["Đồng", "Bạc", "Vàng"]
# Each engraving is the central motif on this page's card back.
# su_ky_roster100: 8 chuong roster100 (13+12 x4 phe), hero_id=0 la Chua mo, khoa trang cu = chuong 1-8 de giu claimed/lung cu.
const PAGES := {
	"co_viet": {"title":"Chương 1 · Hồng Bàng thượng", "short":"1 · Hồng Bàng thượng", "chapter":1, "heroes":[["Lạc Long Quân",101],["Âu Cơ",102],["Hùng Vương",103],["Sơn Tinh",104],["Thủy Tinh",105],["Thánh Gióng",106],["Chử Đồng Tử",107],["Mai An Tiêm",108],["Thạch Sanh",109],["An Dương Vương",110],["Cao Lỗ",1],["Mỵ Châu",201],["Trưng Trắc",202]], "hero_ids":[101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 1, 201, 202], "epic":"Hồn Thiêng Lạc Việt", "emote":"✦ Trống đồng gọi quân!", "color":"#14663f", "mark":"M34 88 Q72 58 110 88 L72 80 Z M72 56 V105 M65 64 L72 54 L79 64"},
	"van_xuan": {"title":"Chương 2 · Hồng Bàng hạ", "short":"2 · Hồng Bàng hạ", "chapter":2, "heroes":[["Trưng Nhị",203],["Thi Sách",3],["Lê Chân",4],["Triệu Thị Trinh",9],["Lý Bí",10],["Triệu Quang Phục",14],["Phùng Hưng",15],["Mai Thúc Loan",17],["Khúc Thừa Dụ",18],["Khúc Hạo",19],["Ngô Quyền",22],["Đinh Bộ Lĩnh",30]], "hero_ids":[203, 3, 4, 9, 10, 14, 15, 17, 18, 19, 22, 30], "epic":"Sơn Hà Vạn Xuân", "emote":"✿ Vạn Xuân vững bền!", "color":"#14663f", "mark":"M40 91 Q46 67 70 82 Q60 53 72 46 Q86 60 76 82 Q99 64 105 91 Q76 108 40 91Z"},
	"hoa_lu": {"title":"Chương 3 · Thăng Long thượng", "short":"3 · Thăng Long thượng", "chapter":3, "heroes":[["Lê Hoàn",35],["Dương Vân Nga",36],["Lý Công Uẩn",39],["Lý Phật Mã",40],["Lý Nhật Tôn",41],["Ỷ Lan",43],["Lý Đạo Thành",42],["Lý Thường Kiệt",47],["Tô Hiến Thành",46],["Lê Thánh Tông",204],["Lê Hiến Tông",205],["Ngô Sĩ Liên",206],["Lương Thế Vinh",207]], "hero_ids":[35, 36, 39, 40, 41, 43, 42, 47, 46, 204, 205, 206, 207], "epic":"Cờ Lau Dựng Nước", "emote":"⚑ Cờ lau hội quân!", "color":"#0f5f7a", "mark":"M48 110 L67 50 M65 53 Q86 44 103 58 L91 72 L99 82 Q72 71 58 79"},
	"thang_long": {"title":"Chương 4 · Thăng Long hạ", "short":"4 · Thăng Long hạ", "chapter":4, "heroes":[["Mạc Đăng Dung",208],["Nguyễn Bỉnh Khiêm",209],["Nguyễn Kim",210],["Trịnh Kiểm",211],["Trịnh Tùng",212],["Mạc Đăng Doanh",213],["Đinh Liễn",31],["Nguyễn Bặc",33],["Đinh Điền",32],["Lê Long Đĩnh",37],["Đào Cam Mộc",38],["Thân Cảnh Phúc",45]], "hero_ids":[208, 209, 210, 211, 212, 213, 31, 33, 32, 37, 38, 45], "epic":"Như Nguyệt Uy Linh", "emote":"✦ Nam quốc sơn hà!", "color":"#0f5f7a", "mark":"M36 80 L72 56 L108 80 Z M45 84 H99 M51 84 V102 M64 84 V102 M80 84 V102 M93 84 V102 M42 104 H102"},
	"dong_a": {"title":"Chương 5 · Đông A thượng", "short":"5 · Đông A thượng", "chapter":5, "heroes":[["Trần Cảnh",48],["Trần Thủ Độ",49],["Trần Thánh Tông",51],["Trần Nhân Tông",52],["Trần Quốc Tuấn",53],["Trần Quang Khải",54],["Trần Nhật Duật",55],["Trần Quốc Toản",56],["Trần Bình Trọng",57],["Trần Khánh Dư",58],["Phạm Ngũ Lão",59],["Yết Kiêu",60],["Dã Tượng",61]], "hero_ids":[48, 49, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61], "epic":"Đông A Bất Diệt", "emote":"⚔ Sát Thát!", "color":"#8a3410", "mark":"M49 106 L88 55 L96 50 L94 64 L55 110 M49 92 L65 104 M92 107 L54 58 L48 52 L49 65 L86 110 M78 102 L95 91"},
	"van_hien": {"title":"Chương 6 · Đông A hạ", "short":"6 · Đông A hạ", "chapter":6, "heroes":[["Chu Văn An",67],["Trương Hán Siêu",68],["Mạc Đĩnh Chi",69],["Hồ Quý Ly",76],["Hồ Nguyên Trừng",78],["Đặng Dung",81],["Đặng Tất",82],["Lê Lợi",86],["Nguyễn Trãi",87],["Lê Lai",88],["Trần Nguyên Hãn",89],["Lưu Nhân Chú",90]], "hero_ids":[67, 68, 69, 76, 78, 81, 82, 86, 87, 88, 89, 90], "epic":"Văn Hiến Đại Việt", "emote":"✧ Văn võ đồng lòng!", "color":"#8a3410", "mark":"M40 65 Q56 60 72 70 Q90 59 104 65 V97 Q85 92 72 103 Q59 92 40 97 Z M72 71 V103"},
	"hau_tran": {"title":"Chương 7 · Cận Đại thượng", "short":"7 · Cận Đại thượng", "chapter":7, "heroes":[["Nguyễn Hữu Cảnh",214],["Lê Quý Đôn",215],["Đoàn Thị Điểm",216],["Nguyễn Nhạc",217],["Nguyễn Huệ",218],["Nguyễn Lữ",219],["Bùi Thị Xuân",220],["Trần Quang Diệu",221],["Ngô Văn Sở",222],["Nguyễn Ánh",223],["Nguyễn Du",224],["Nguyễn Công Trứ",225],["Cao Bá Quát",226]], "hero_ids":[214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226], "epic":"Tây Sơn Thần Tốc", "emote":"⚔ Quang Trung thần tốc!", "color":"#8a5a10", "mark":"M38 104 V68 H49 V60 H58 V68 H68 V60 H77 V68 H86 V60 H95 V68 H105 V104 H82 V89 Q72 76 62 89 V104 Z"},
	"lam_son": {"title":"Chương 8 · Cận Đại hạ", "short":"8 · Cận Đại hạ", "chapter":8, "heroes":[["Trương Định",227],["Nguyễn Trung Trực",228],["Nguyễn Tri Phương",229],["Hoàng Diệu",230],["Nguyễn Đình Chiểu",231],["Đinh Công Tráng",232],["Phạm Bành",233],["Trịnh Tráng",234],["Trịnh Sâm",235],["Hoàng Ngũ Phúc",236],["Nguyễn Trường Tộ",237],["Phan Thanh Giản",238]], "hero_ids":[227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238], "epic":"Cần Vương Nghĩa Khí", "emote":"◆ Cần Vương giữ nước!", "color":"#8a5a10", "mark":"M67 93 L70 55 L76 45 L80 56 L75 93 M56 93 Q72 86 89 94 M71 94 V108 M64 110 H78"},
}

# su_ky_roster100: nguong Dong/Bac/Vang theo thiet ke Le Bo.
static func thresholds(total: int) -> Dictionary:
	if total >= 13: return {"bronze_owned":6, "silver_owned":10, "silver_trained":3, "gold_owned":13, "gold_trained":7}
	return {"bronze_owned":5, "silver_owned":9, "silver_trained":3, "gold_owned":12, "gold_trained":6}

static func tier(xp: int) -> int:
	return XP.bsearch(maxi(0, xp), false)

static var _backs: Dictionary = {}

static func card_back(page: String) -> Texture2D:
	if not PAGES.has(page): return null
	if not _backs.has(page):
		var data: Dictionary = PAGES[page]
		var svg := '<svg xmlns="http://www.w3.org/2000/svg" width="144" height="208"><rect x="2" y="2" width="140" height="204" rx="10" fill="%s" stroke="#ebc781" stroke-width="4"/><g fill="none" stroke="#ddbc78"><rect x="9" y="9" width="126" height="190" rx="6"/><path d="M16 28H128 M16 180H128 M22 23H122 M22 185H122"/><circle cx="72" cy="102" r="48"/><circle cx="72" cy="102" r="44" stroke-dasharray="2 4"/><path transform="translate(0 20)" stroke-width="3" stroke-linejoin="round" d="%s"/></g></svg>' % [data.color, data.mark]
		var img := Image.new()
		if img.load_svg_from_string(svg) != OK: return null
		_backs[page] = ImageTexture.create_from_image(img)
	return _backs[page]
