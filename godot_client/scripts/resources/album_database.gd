extends RefCounted

const XP := [0, 200, 800, 2000, 4500, 8500, 14000, 21000, 29500, 40000]
const REWARDS := ["", "", "10 mảnh tướng", "Danh hiệu riêng", "1.000 Bạc · thoại sảnh", "Viền Ánh Ngọc", "15 mảnh hoặc 1.500 Bạc ở Level 2", "1 Vé Skin Hoàng Gia", "Khung và nền Hoàng Kim", "1 Ngọc Tỷ Vỡ · 2.500 Bạc", "Ấn Rồng · danh hiệu Huyền Thoại · 20 mảnh tự chọn"]
const MEDALS := ["Đồng", "Bạc", "Vàng"]
# Each engraving is the central motif on this page's card back.
const PAGES := {
	"co_viet": {"title":"Từ Cổ Loa đến núi Nưa", "hero_ids":[1,2,3,4,5,6,7,8,9], "epic":"Hồn Thiêng Lạc Việt", "emote":"✦ Trống đồng gọi quân!", "color":"#22645c", "mark":"M34 88 Q72 58 110 88 L72 80 Z M72 56 V105 M65 64 L72 54 L79 64"},
	"van_xuan": {"title":"Vạn Xuân và buổi tự chủ", "hero_ids":[10,11,12,13,14,15,16,17,18,19,20,21], "epic":"Sơn Hà Vạn Xuân", "emote":"✿ Vạn Xuân vững bền!", "color":"#435a39", "mark":"M40 91 Q46 67 70 82 Q60 53 72 46 Q86 60 76 82 Q99 64 105 91 Q76 108 40 91Z"},
	"hoa_lu": {"title":"Bạch Đằng đến Hoa Lư", "hero_ids":[22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38], "epic":"Cờ Lau Dựng Nước", "emote":"⚑ Cờ lau hội quân!", "color":"#4e506b", "mark":"M48 110 L67 50 M65 53 Q86 44 103 58 L91 72 L99 82 Q72 71 58 79"},
	"thang_long": {"title":"Đại Việt thời Lý", "hero_ids":[39,40,41,42,43,44,45,46,47], "epic":"Như Nguyệt Uy Linh", "emote":"✦ Nam quốc sơn hà!", "color":"#754534", "mark":"M36 80 L72 56 L108 80 Z M45 84 H99 M51 84 V102 M64 84 V102 M80 84 V102 M93 84 V102 M42 104 H102"},
	"dong_a": {"title":"Hào khí Đông A", "hero_ids":[48,49,50,51,52,53,54,55,56,57,58,59,60,61,62], "epic":"Đông A Bất Diệt", "emote":"⚔ Sát Thát!", "color":"#793641", "mark":"M49 106 L88 55 L96 50 L94 64 L55 110 M49 92 L65 104 M92 107 L54 58 L48 52 L49 65 L86 110 M78 102 L95 91"},
	"van_hien": {"title":"Văn võ nhà Trần", "hero_ids":[63,64,65,66,67,68,69,70,71,72,73,74,75], "epic":"Văn Hiến Đại Việt", "emote":"✧ Văn võ đồng lòng!", "color":"#385570", "mark":"M40 65 Q56 60 72 70 Q90 59 104 65 V97 Q85 92 72 103 Q59 92 40 97 Z M72 71 V103"},
	"hau_tran": {"title":"Nhà Hồ và nghĩa quân Hậu Trần", "hero_ids":[76,77,78,79,80,81,82,83,84,85], "epic":"Chính Khí Non Sông", "emote":"◆ Giữ vững non sông!", "color":"#555643", "mark":"M38 104 V68 H49 V60 H58 V68 H68 V60 H77 V68 H86 V60 H95 V68 H105 V104 H82 V89 Q72 76 62 89 V104 Z"},
	"lam_son": {"title":"Hội thề Lam Sơn", "hero_ids":[86,87,88,89,90,91,92,93,94,95,96,97,98,99,100], "epic":"Bình Ngô Khai Quốc", "emote":"⚔ Lam Sơn tụ nghĩa!", "color":"#375b4c", "mark":"M67 93 L70 55 L76 45 L80 56 L75 93 M56 93 Q72 86 89 94 M71 94 V108 M64 110 H78"}
}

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
