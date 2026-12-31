extends Node

# Database of 100 Vietnamese Historical Generals
# Auto-synced with Unity HeroDatabase100.cs
# - Weekly Free Rotation (Resets 00:00 Monday UTC+7)
# - Owned generals filter from AuthManager

signal skin_equipped(hero_id: int, skin_id: String)
signal hero_catalog_updated(source: String)
signal server_features_updated

var all_heroes: Array[Dictionary] = []
var hero_dict: Dictionary = {}
var equipped_skins: Dictionary = {}
var _animated_skin_cache: Dictionary = {}
# Catalog máy chủ (hero_catalog_view): cờ ẩn/tab skill/ký sử một nguồn.
# Ưu tiên server -> cache bền trên máy -> dữ liệu local đóng gói (fallback).
const HERO_CATALOG_CACHE_PATH := "user://hero_catalog_cache.json"
const HERO_CATALOG_TTL_SEC := 21600
var _catalog_availability: Dictionary = {}
var _catalog_skill_tabs: Dictionary = {}
var _catalog_ky_su: Dictionary = {}
var hero_catalog_source: String = "local"
var hero_catalog_fetched_at: int = 0
# kySuVersion mot chuan chuoi ISO (server phat "2026-12-27"), khong ep int.
var hero_catalog_ky_su_version: String = ""
# Co tach Chien Dich/Dinh/cho/Thong-Tri (121+124): fail-closed mac dinh dong,
# chi bool true tu server (catalog/health) moi mo. Thieu/rac/mat mang = dong.
const DETACHED_FEATURE_KEYS: Array[String] = ["campaign", "estate", "market", "attrTraining"]
var server_features: Dictionary = {"campaign": false, "estate": false, "market": false, "attrTraining": false}
var server_features_known: bool = false

func feature_enabled(key: String) -> bool:
	return bool(server_features.get(key, false))

func _normalize_ky_su_version(value: Variant) -> String:
	if value is String:
		return (value as String).strip_edges()
	if value is int or value is float:
		var n: int = int(value)
		return str(n) if n > 0 else ""
	return ""

# Ap co tu bat ky packet server nao (catalog/health/loi campaign_disabled).
# Packet khong co truong co (unchanged/server cu) -> giu nguyen, khong tu mo.
func apply_server_features(data: Dictionary) -> bool:
	if not data.has("features") and not data.has("campaignEnabled"):
		return false
	var raw: Variant = data.get("features", {})
	var next: Dictionary = {}
	for key in DETACHED_FEATURE_KEYS:
		var val: Variant = (raw as Dictionary).get(key, false) if raw is Dictionary else false
		next[key] = val is bool and val
	if data.has("campaignEnabled"):
		var ce: Variant = data.get("campaignEnabled")
		if not (ce is bool and ce):
			next["campaign"] = false
	server_features = next
	server_features_known = true
	server_features_updated.emit()
	return true

# Luu co vao cache catalog (gop, khong xoa catalog cu) de lan mo sau an cua ngay.
func save_server_features_cache() -> void:
	var payload: Dictionary = {}
	if FileAccess.file_exists(HERO_CATALOG_CACHE_PATH):
		var f: FileAccess = FileAccess.open(HERO_CATALOG_CACHE_PATH, FileAccess.READ)
		if f != null:
			var parsed: Variant = JSON.parse_string(f.get_as_text())
			if parsed is Dictionary:
				payload = parsed
	payload["campaignEnabled"] = feature_enabled("campaign")
	payload["features"] = server_features.duplicate()
	var out: FileAccess = FileAccess.open(HERO_CATALOG_CACHE_PATH, FileAccess.WRITE)
	if out != null:
		out.store_string(JSON.stringify(payload))

const HeroQuotesData = preload("res://scripts/hero_quotes_data.gd")
const EQUIPPED_SKINS_SAVE_PATH = "user://equipped_skins.json"

const HERO_SKINS_DATA: Dictionary = {
	1: [
		{
			"id": "skin_cao_lo",
			"name": "Kim Thành Thần Nỏ",
			"tier": "thường",
			"desc": "Lục giáp khảm đồng, áo choàng ngà và nỏ chiến tinh xảo giữa ánh lửa luyện binh nơi thành cổ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_cao_lo.png"
		}
	],
	2: [
		{
			"id": "skin_dao_han",
			"name": "Thiết Thuẫn Sơn Hà",
			"tier": "thường",
			"desc": "Thiết giáp sẫm màu, khăn vàng và khiên mặt trời, vững tay trường thương giữa mưa núi.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dao_han.png"
		}
	],
	3: [
		{
			"id": "skin_thi_sach",
			"name": "Huyết Thệ Chu Diên",
			"tier": "thường",
			"desc": "Bạch bào ám văn, áo choàng đỏ và kiếm tuốt sáng dưới đuốc, cuộn thư giữ trọn lời thề nghĩa khí.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_thi_sach.png"
		}, {
			"id": "skin_thi_sach_me_linh",
			"name": "Mê Linh Nghĩa Hịch",
			"tier": "Đặc Biệt",
			"desc": "Đêm Mê Linh trước khởi nghĩa Hai Bà, Thi Sách giương cao hịch văn kêu gọi nghĩa quân, thư pháp vàng mở trong gió lửa, kiếm giữ thấp bên hông, áo ngọc tung bay. Ngoại trang động giương hịch.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_thi_sach_me_linh.jpg"
		}
	],
	4: [
		{
			"id": "skin_le_chan",
			"name": "Bạch Hải Ngân Thương",
			"tier": "thường",
			"desc": "Ngân giáp vảy bạc trên chiến bào lam, dải lụa tung gió cùng trường thương giữa sóng biển.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_chan.png"
		}
	],
	5: [
		{
			"id": "skin_thanh_thien",
			"name": "Xích Giáp Tiên Phong",
			"tier": "thường",
			"desc": "Hắc giáp vai đồng, huyết bào tung bay, nâng kiếm vào thế công giữa tàn lửa chiến trường.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_thanh_thien.png"
		}
	],
	6: [
		{
			"id": "skin_bat_nan",
			"name": "Nguyệt Liên Kiếm Ảnh",
			"tier": "thường",
			"desc": "Tử giáp điểm hoa sen trên bạch y, khăn trùm tím và trường kiếm thanh tĩnh dưới trăng bên hồ sen.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_bat_nan.png"
		}
	],
	7: [
		{
			"id": "skin_nang_noi",
			"name": "Thanh Phong Đột Trận",
			"tier": "thường",
			"desc": "Lục giáp nhẹ, giáp vai lông đồng và khăn ngà lộng gió, đoản thương mở đường qua rừng trúc.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nang_noi.png"
		}
	],
	8: [
		{
			"id": "skin_trieu_quoc_dat",
			"name": "Lôi Cổ Cửu Chân",
			"tier": "thường",
			"desc": "Đồng giáp chạm trống, áo choàng tía và trường thương ngang ngực, uy nghi dưới cờ trận và mây giông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_trieu_quoc_dat.png"
		}
	],
	9: [
		{
			"id": "skin_ba_trieu",
			"name": "Kim Tượng Xuất Chinh",
			"tier": "thường",
			"desc": "Kim giáp trên chiến bào tím, áo choàng ngà và thương vàng, cùng chiến tượng tiến qua bụi nắng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ba_trieu.png"
		}, {
			"id": "skin_ba_trieu_nua_son",
			"name": "Nưa Sơn Kỵ Tượng",
			"tier": "Đặc Biệt",
			"desc": "Từ núi Nưa, Triệu Thị Trinh cưỡi voi chiến giương giáo xông lên đạp sóng cưỡi gió, áo vàng và áo choàng tung bay, voi vẫy tai cuộn vòi giữa biển ngọc. Ngoại trang động cưỡi voi.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ba_trieu_nua_son.jpg"
		}
	],
	10: [
		{
			"id": "skin_ly_bi",
			"name": "Đế Nghiệp Vạn Xuân",
			"tier": "thường",
			"desc": "Huyền giáp viền kim, vương miện và áo choàng son, tay giữ ngọc ấn trước cung thành buổi hoàng hôn.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_bi.png"
		}
	],
	11: [
		{
			"id": "skin_trieu_tuc",
			"name": "Hàn Thành Lão Tướng",
			"tier": "thường",
			"desc": "Lam thiết giáp phủ áo choàng xám bạc, râu tóc phong sương, giữ thương canh thành giữa mưa lạnh.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_trieu_tuc.png"
		}
	],
	12: [
		{
			"id": "skin_tinh_thieu",
			"name": "Mặc Bút Định Quốc",
			"tier": "thường",
			"desc": "Lam bào thêu mây, tay chấp bút bên cuộn thư mở rộng, định kế sách trong thư phòng ánh nến.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tinh_thieu.png"
		}
	],
	13: [
		{
			"id": "skin_pham_tu",
			"name": "Bạch Phát Hùng Binh",
			"tier": "thường",
			"desc": "Lão tướng râu tóc bạc, giáp đồng vai thú và huyết bào, vững tay trường thương giữa bụi vàng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_pham_tu.png"
		}
	],
	14: [
		{
			"id": "skin_trieu_quang_phuc",
			"name": "Dạ Trạch Ẩn Phong",
			"tier": "thường",
			"desc": "Lục giáp phủ áo tơi, mũ trùm tối màu và đoản thương, lặng bước qua đầm nước dưới trăng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_trieu_quang_phuc.png"
		}
	],
	15: [
		{
			"id": "skin_phung_hung",
			"name": "Hổ Uy Đường Lâm",
			"tier": "thường",
			"desc": "Kim giáp vai hổ trên chiến bào đỏ sẫm, đại kiếm gác vai, uy dũng giữa rừng ngập nắng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_phung_hung.png"
		}
	],
	16: [
		{
			"id": "skin_phung_hai",
			"name": "Song Binh Phá Trận",
			"tier": "thường",
			"desc": "Ngân thiết giáp, chiến bào lam và đai đỏ, song thủ cầm kiếm cùng chiến phủ giữa đèo núi.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_phung_hai.png"
		}
	],
	17: [
		{
			"id": "skin_mai_thuc_loan",
			"name": "Hắc Nhật Hoan Châu",
			"tier": "thường",
			"desc": "Hắc giáp vảy đồng, đai vàng và áo choàng xẻ dài, hai tay giữ đại đao giữa thành lũy Hoan Châu rực lửa dưới trời giông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_mai_thuc_loan.png"
		}
	],
	18: [
		{
			"id": "skin_khuc_thua_du",
			"name": "Ngọc Ấn Tự Chủ",
			"tier": "thường",
			"desc": "Lục bào thêu mây, râu tóc bạc và mũ lễ, ngồi đóng ngọc ấn lên cuộn chiếu bên hiên sông trong nắng sớm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_khuc_thua_du.png"
		}
	],
	19: [
		{
			"id": "skin_khuc_hao",
			"name": "Thanh Sách An Dân",
			"tier": "thường",
			"desc": "Bạch bào thêu trúc phủ áo choàng sẫm, hai tay mở bản đồ trên sân cao nhìn xuống ruộng bậc thang và sông núi.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_khuc_hao.png"
		}
	],
	20: [
		{
			"id": "skin_duong_dinh_nghe",
			"name": "Xích Kỳ Ái Châu",
			"tier": "thường",
			"desc": "Ngân thiết giáp trên chiến bào đỏ sẫm, chân tựa bậc đá và hai tay giữ trường thương trấn cửa thành giữa mưa lạnh.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_duong_dinh_nghe.png"
		}
	],
	21: [
		{
			"id": "skin_kieu_cong_tien",
			"name": "Tử Ảnh Phong Châu",
			"tier": "thường",
			"desc": "Trường bào tím xẻ tà, đai da và khăn choàng sẫm, hạ thấp người cầm đoản đao bên hành lang đá dưới trăng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_kieu_cong_tien.png"
		}
	],
	22: [
		{
			"id": "skin_ngo_quyen",
			"name": "Triều Dâng Bạch Đằng",
			"tier": "thường",
			"desc": "Lục giáp vảy đồng và áo choàng ngà, tóc buộc tung gió, đặt một chân lên mạn thuyền và giữ kiếm giữa triều Bạch Đằng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ngo_quyen.png"
		}
	],
	23: [
		{
			"id": "skin_duong_tam_kha",
			"name": "Huyền Ấn Bình Vương",
			"tier": "thường",
			"desc": "Hắc bào viền đồng phủ áo choàng tím, ngồi chắp tay trên ngai đá trong điện gỗ, ngọc ấn đặt cạnh bên dưới tia nắng chiều.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_duong_tam_kha.png"
		}
	],
	24: [
		{
			"id": "skin_ngo_xuong_ngap",
			"name": "Vân Cẩm Thiên Sách",
			"tier": "thường",
			"desc": "Vân cẩm lam bạc với tay áo rộng, xoay người nhìn lại và nâng quạt giấy bên lan can cung điện phủ sương.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ngo_xuong_ngap.png"
		}
	],
	25: [
		{
			"id": "skin_ngo_xuong_van",
			"name": "Ngân Phong Nam Tấn",
			"tier": "thường",
			"desc": "Ngân giáp trên võ phục xanh, đai lụa ngà tung gió, xoay người giữ trường kiếm ngang ngực giữa bãi cỏ ven sông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ngo_xuong_van.png"
		}
	],
	26: [
		{
			"id": "skin_do_canh_thac",
			"name": "Thiết Bích Đỗ Động",
			"tier": "thường",
			"desc": "Thiết giáp và chiến bào nâu đỏ, quỳ sau khiên gỗ bọc sắt, nâng chùy sẵn thế phản công trước thành đất trong bụi nắng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_do_canh_thac.png"
		}
	],
	27: [
		{
			"id": "skin_kieu_thuan",
			"name": "Thanh Tiễn Hồi Hồ",
			"tier": "thường",
			"desc": "Áo choàng xanh sẫm phủ giáp trinh sát, hạ thấp người giữ cung và tên bên lau sậy ven hồ dưới trăng bạc.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_kieu_thuan.png"
		}
	],
	28: [
		{
			"id": "skin_nguyen_sieu",
			"name": "Xích Phong Tây Phù",
			"tier": "thường",
			"desc": "Chiến bào đỏ, giáp vai đồng và khăn trán lam, xoay người nâng loan đao bên vai, tay kia giữ khiên tròn dưới trời hoàng hôn.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_sieu.png"
		}
	],
	29: [
		{
			"id": "skin_la_duong",
			"name": "Song Đao Tế Giang",
			"tier": "thường",
			"desc": "Trường bào lam đen, tay áo đỏ và giáp vai đồng, nâng đao xoay thế giữa dòng nước bắn tung bên cầu tre Tế Giang.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_la_duong.png"
		}
	],
	30: [
		{
			"id": "skin_dinh_bo_linh",
			"name": "Long Kỳ Hoa Lư",
			"tier": "thường",
			"desc": "Hắc bào thêu rồng vàng phủ áo choàng đỏ sẫm, ngồi uy nghi trên ghế chỉ huy và đưa tay ra lệnh giữa núi đá Hoa Lư.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dinh_bo_linh.png"
		}
	],
	31: [
		{
			"id": "skin_dinh_lien",
			"name": "Chu Tước Nam Việt",
			"tier": "thường",
			"desc": "Ngân giáp trên chiến bào lục lam, đai đỏ tung bay, xoay người giữ kiếm và mở tay giữa sân cung tối mưa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dinh_lien.png"
		}
	],
	32: [
		{
			"id": "skin_dinh_dien",
			"name": "Trấn Thạch Trung Nghĩa",
			"tier": "thường",
			"desc": "Thiết giáp núi phủ áo choàng ngà, chiến bào đỏ sẫm, hai tay nâng trường kiếm bên vai giữ ải đá trong ánh đuốc chiều xanh.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dinh_dien.png"
		}
	],
	33: [
		{
			"id": "skin_nguyen_bac",
			"name": "Định Quốc Thần Tướng",
			"tier": "thường",
			"desc": "Hắc giáp và áo choàng đen tung gió, hai tay giữ đại kỳ trên bậc đá Hoa Lư giữa sấm mưa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_bac.png"
		}
	],
	34: [
		{
			"id": "skin_pham_hap",
			"name": "Bao Lăm Dũng Tướng",
			"tier": "thường",
			"desc": "Ngân giáp viền đồng và đai lục, quỳ giữ trường thương sau tấm thuẫn chạm nổi trước thành mưa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_pham_hap.png"
		}
	],
	35: [
		{
			"id": "skin_le_hoan",
			"name": "Phá Tống Bình Chiêm",
			"tier": "thường",
			"desc": "Đồng giáp phủ chiến bào đỏ, bước lên mạn thuyền với lưỡi đao cong giữa ánh lửa trên sông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_hoan.png"
		}
	],
	36: [
		{
			"id": "skin_duong_van_nga",
			"name": "Lưỡng Triều Hoàng Hậu",
			"tier": "thường",
			"desc": "Phượng bào đỏ thêu vàng, ôm long bào trước ngực và ngoái nhìn trên bậc điện đón nắng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_duong_van_nga.png"
		}
	],
	37: [
		{
			"id": "skin_le_long_dinh",
			"name": "Khai Thiên Bạo Vương",
			"tier": "thường",
			"desc": "Hắc giáp phủ trường bào tím, hai tay ghì trọng kiếm giữa nền đá nứt đỏ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_long_dinh.png"
		}
	],
	38: [
		{
			"id": "skin_dao_cam_moc",
			"name": "Khai Quốc Tòng Long",
			"tier": "thường",
			"desc": "Triều phục tím tía tay rộng, quỳ nâng ngọc hốt trước ánh đèn vàng trong điện.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dao_cam_moc.png"
		}
	],
	39: [
		{
			"id": "skin_ly_cong_uan",
			"name": "Thiên Đô Chiếu Sáng",
			"tier": "thường",
			"desc": "Long bào vàng nhạt khoác áo thiên thanh, tay cầm chiếu cuộn và chỉ về khúc sông dưới nắng sớm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_cong_uan.png"
		}
	],
	40: [
		{
			"id": "skin_ly_phat_ma",
			"name": "Trấn Quốc Thân Chinh",
			"tier": "thường",
			"desc": "Kim giáp trên chiến bào chàm, áo choàng tung gió, giương bảo kiếm khi bước xuống bậc thành.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_phat_ma.png"
		}
	],
	41: [
		{
			"id": "skin_ly_nhat_ton",
			"name": "Quốc Hiệu Đại Việt",
			"tier": "thường",
			"desc": "Cẩm bào xanh ngọc thêu vàng, đặt quốc ấn lên chiếu thư trên án đá trong sân điện.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_nhat_ton.png"
		}
	],
	42: [
		{
			"id": "skin_ly_dao_thanh",
			"name": "Thái Sư Thiết Thạch",
			"tier": "thường",
			"desc": "Quan phục lam thêu kim tuyến, giữ hốt ngọc dưới mái hiên nhìn ra sân điện mưa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_dao_thanh.png"
		}
	],
	43: [
		{
			"id": "skin_y_lan",
			"name": "Phù Quốc Thái Hậu",
			"tier": "thường",
			"desc": "Áo lễ trắng ngà phủ váy chàm, tay cầm bình cam lộ và cành liễu bên hồ sen treo đèn.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_y_lan.png"
		}
	],
	44: [
		{
			"id": "skin_tong_dan",
			"name": "Thổ Binh Thần Dũng",
			"tier": "thường",
			"desc": "Đồng giáp phủ áo choàng nâu đỏ, ngồi vững trên mỏm đá và đưa nỏ về phía rặng núi.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tong_dan.png"
		}
	],
	45: [
		{
			"id": "skin_than_canh_phuc",
			"name": "Động Chủ Phục Kích",
			"tier": "thường",
			"desc": "Giáp da và áo choàng chàm, hạ trường cung và ra hiệu im lặng giữa rừng sương.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_than_canh_phuc.png"
		}
	],
	46: [
		{
			"id": "skin_to_hien_thanh",
			"name": "Chính Trực Đệ Nhất",
			"tier": "thường",
			"desc": "Quan phục tím mận thêu rồng, tay giữ sớ cuộn và gạt khay vàng trên án dưới ánh đèn.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_to_hien_thanh.png"
		}
	],
	47: [
		{
			"id": "skin_ly_thuong_kiet",
			"name": "Nam Quốc Sơn Hà",
			"tier": "thường",
			"desc": "Bạch kim giáp trên áo chàm, dựng kiếm sát vai trên bậc đá bên sông giữa trời mưa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_thuong_kiet.png"
		}, {
			"id": "skin_ltk_nhu_nguyet",
			"name": "Như Nguyệt Thần Thi",
			"tier": "Đặc Biệt",
			"desc": "Đêm Như Nguyệt trăng rằm, giáp ngọc lục khảm rồng vàng, kiếm quang rạch sông, thần thi Nam Quốc Sơn Hà hóa thư pháp vàng bay trong sương. Ngoại trang động. Thưởng mốc 140 Chiếu Chỉ Mùa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ltk_nhu_nguyet.jpg"
		}
	],
	48: [
		{
			"id": "skin_tran_canh",
			"name": "Khai Sáng Đông A",
			"tier": "thường",
			"desc": "Hoàng bào vàng phủ đai đỏ, ngồi bên rèm tre và đưa tay ra hiệu, kiếm còn trong vỏ đặt ngang đùi.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_canh.png"
		}
	],
	49: [
		{
			"id": "skin_tran_thu_do",
			"name": "Thiết Huyết Thái Sư",
			"tier": "thường",
			"desc": "Quan phục hắc kim thêu vàng, ngồi giữ kiếm nghi lễ còn trong vỏ giữa điện gỗ và ánh chớp tím.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_thu_do.png"
		}
	],
	50: [
		{
			"id": "skin_tran_lieu",
			"name": "An Sinh Hùng Vương",
			"tier": "thường",
			"desc": "Giáp đồng khảm ngọc, áo choàng đỏ tung gió, xoay người rút đao trên bậc cổng giữa trời mưa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_lieu.png"
		}
	],
	51: [
		{
			"id": "skin_tran_hoang",
			"name": "Diên Hồng Minh Đế",
			"tier": "thường",
			"desc": "Long bào đỏ son thêu vàng, đứng dang tay trên bục điện giữa hai lư hương.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_hoang.png"
		}
	],
	52: [
		{
			"id": "skin_tran_kham",
			"name": "Trúc Lâm Phật Hoàng",
			"tier": "thường",
			"desc": "Cà sa vàng nâu, ngồi xếp bằng trên đài sen đá, tay giữ thiền trượng giữa núi Yên Tử.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_kham.png"
		}
	],
	53: [
		{
			"id": "skin_tran_quoc_tuan",
			"name": "Vạn Kiếp Thần Soái",
			"tier": "thường",
			"desc": "Bạch giáp viền vàng và áo choàng ngà, nâng kiếm và giữ cuộn hịch trên mũi thuyền giữa sấm chớp.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_quoc_tuan.png"
		}
	],
	54: [
		{
			"id": "skin_tran_quang_khai",
			"name": "Chương Dương Thần Uy",
			"tier": "thường",
			"desc": "Lam giáp viền vàng, tay giữ song giản, ngoái qua vai trên bậc đá bên dòng nước Chương Dương.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_quang_khai.png"
		}
	],
	55: [
		{
			"id": "skin_tran_nhat_duat",
			"name": "Hàm Tử Tiêu Kỵ",
			"tier": "thường",
			"desc": "Ngân giáp và khăn lam tung gió, nghiêng người trên lưng ngựa với lưỡi đao cong ở Hàm Tử.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_nhat_duat.png"
		}
	],
	56: [
		{
			"id": "skin_tran_quoc_toan",
			"name": "Lục Tự Kỳ Vương",
			"tier": "thường",
			"desc": "Giáp đỏ viền vàng, một tay giương cờ và tay kia giữ quả cam giữa mưa gió.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_quoc_toan.png"
		}
	],
	57: [
		{
			"id": "skin_tran_binh_trong",
			"name": "Bất Tử Hùng Tâm",
			"tier": "thường",
			"desc": "Giáp xanh sẫm phủ áo choàng trắng sờn, quỳ một gối trên bãi đá và ngẩng nhìn giữa giông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_binh_trong.png"
		}
	],
	58: [
		{
			"id": "skin_tran_khanh_du",
			"name": "Vân Đồn Hải Soái",
			"tier": "thường",
			"desc": "Giáp vảy lam và khăn xanh, tay giữ nỏ bên mạn thuyền giữa biển Vân Đồn đêm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_khanh_du.png"
		}
	],
	59: [
		{
			"id": "skin_pham_ngu_lao",
			"name": "Hoành Sóc Giang Sơn",
			"tier": "thường",
			"desc": "Đồng giáp sẫm, hai tay ghì trường sóc trên sống đá dưới ánh trời hổ phách.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_pham_ngu_lao.png"
		}
	],
	60: [
		{
			"id": "skin_yet_kieu",
			"name": "Thủy Quái Thần Tiềm",
			"tier": "thường",
			"desc": "Giáp vảy xanh ngọc, giữ chùy ngắn sát hông khi bơi lên dưới luồng sáng cạnh đáy thuyền.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_yet_kieu.png"
		}
	],
	61: [
		{
			"id": "skin_da_tuong",
			"name": "Thần Tượng Cuồng Nộ",
			"tier": "thường",
			"desc": "Giáp sẫm và khăn đỏ, ngồi trên bành voi bọc thép và nâng thiết phủ giữa bụi lửa chiều.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_da_tuong.png"
		}
	],
	62: [
		{
			"id": "skin_do_khac_chung",
			"name": "Can Đảm Sứ Thần",
			"tier": "thường",
			"desc": "Quan phục thiên thanh phủ áo choàng lam, giữ cuộn sớ và nâng gậy lông công trên bậc gỗ dưới trăng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_do_khac_chung.png"
		}
	],
	63: [
		{
			"id": "skin_ha_dac",
			"name": "Ma Lục Thần Binh",
			"tier": "thường",
			"desc": "Giáp phiến đồng và khăn nâu, quỳ một gối giữ nỏ giữa rừng trúc phủ sương.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ha_dac.png"
		}
	],
	64: [
		{
			"id": "skin_ha_chuong",
			"name": "Lôi Động Sa Trường",
			"tier": "thường",
			"desc": "Võ phục lục sẫm và giáp da, bật qua đá bên thác với song đoản đao dưới ánh chớp.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ha_chuong.png"
		}
	],
	65: [
		{
			"id": "skin_nguyen_khoai",
			"name": "Tiệp Bảo Thần Tướng",
			"tier": "thường",
			"desc": "Ngân giáp phủ chiến bào tím đỏ, dựng đại đao và mở tay ra lệnh bên bãi cọc Bạch Đằng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_khoai.png"
		}
	],
	66: [
		{
			"id": "skin_tran_thi_kien",
			"name": "Thiết Diện Thanh Liêm",
			"tier": "thường",
			"desc": "Quan phục lục lam thêu mây, hai tay giữ thước ngọc trước sân điện.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_thi_kien.png"
		}
	],
	67: [
		{
			"id": "skin_chu_van_an",
			"name": "Thất Trảm Sư Biểu",
			"tier": "thường",
			"desc": "Trường bào trắng ngà viền lam, quỳ một gối và hai tay dâng cuộn sớ dưới mái điện mưa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_chu_van_an.png"
		}
	],
	68: [
		{
			"id": "skin_truong_han_sieu",
			"name": "Bạch Đằng Phú Hào",
			"tier": "thường",
			"desc": "Áo bào thiên thanh và dải lụa lam, vung bút tạo vệt mực bên sông dưới nắng chiều.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_truong_han_sieu.png"
		}
	],
	69: [
		{
			"id": "skin_mac_dinh_chi",
			"name": "Lưỡng Quốc Trạng Nguyên",
			"tier": "thường",
			"desc": "Quan bào đỏ thắm, ngồi trên bục gỗ với cuộn thư mở ngang gối và bút ngọc bên mặt.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_mac_dinh_chi.png"
		}
	],
	70: [
		{
			"id": "skin_doan_nhu_hai",
			"name": "Thiếu Niên Sứ Thần",
			"tier": "thường",
			"desc": "Võ phục tím và áo choàng ngắn, bước trên cầu gỗ, đưa ống sắc thư ra trước và giữ gậy lông công.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_doan_nhu_hai.png"
		}
	],
	71: [
		{
			"id": "skin_tran_nghe_tong",
			"name": "Trung Hưng Hoàng Đế",
			"tier": "thường",
			"desc": "Long bào tím thêu rồng vàng, ngồi trên ghế điện và hai tay giữ ngọc tỉ dưới ánh nắng cửa cao.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_nghe_tong.png"
		}
	],
	72: [
		{
			"id": "skin_tran_due_tong",
			"name": "Thân Chinh Dũng Đế",
			"tier": "thường",
			"desc": "Kim giáp và áo choàng đỏ, bước qua bậc đá vỡ với vương kiếm nâng quá vai giữa khói lửa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_due_tong.png"
		}
	],
	73: [
		{
			"id": "skin_tran_khat_chan",
			"name": "Thần Hỏa Hải Triều",
			"tier": "thường",
			"desc": "Khôi giáp đỏ đồng, giữ cán cờ ngang vai cạnh hỏa pháo trên boong thuyền giữa đêm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_khat_chan.png"
		}
	],
	74: [
		{
			"id": "skin_do_tu_binh",
			"name": "Chấn Quân Thiết Vệ",
			"tier": "thường",
			"desc": "Thiết giáp xám và mũ trụ kín gáy, giữ đại thuẫn cùng trường thương trước cổng ải mưa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_do_tu_binh.png"
		}
	],
	75: [
		{
			"id": "skin_nguyen_su_te",
			"name": "Trấn Ải Tướng Quân",
			"tier": "thường",
			"desc": "Giáp phiến lam đỏ với hộ tâm đồng, nâng đại đao sau vai và trụ chân trên thành đá.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_su_te.png"
		}
	],
	76: [
		{
			"id": "skin_ho_quy_ly",
			"name": "Tây Đô Cải Chế",
			"tier": "thường",
			"desc": "Vương bào hắc kim và đai đỏ, nâng phiến thạch anh trước vòm Thành Đá trong ánh chiều.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ho_quy_ly.png"
		}
	],
	77: [
		{
			"id": "skin_ho_han_thuong",
			"name": "Tiền Giấy Khai Nguyên",
			"tier": "thường",
			"desc": "Hoàng bào vàng nhạt viền lam, mở tay giữa những tờ tiền giấy bay trước sân điện.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ho_han_thuong.png"
		}
	],
	78: [
		{
			"id": "skin_ho_nguyen_trung",
			"name": "Thần Cơ Pháo Tổ",
			"tier": "thường",
			"desc": "Đồng giáp trên áo nâu, ngồi giữ bản vẽ cạnh hỏa pháo trên boong thuyền giữa trời tối.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ho_nguyen_trung.png"
		}
	],
	79: [
		{
			"id": "skin_tran_ngoi",
			"name": "Bô Cô Phá Địch",
			"tier": "thường",
			"desc": "Thiết giáp sẫm và áo choàng tím đỏ, quỳ một gối nâng đao qua vai giữa gió mưa chiến lũy.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_ngoi.png"
		}
	],
	80: [
		{
			"id": "skin_tran_quy_khoang",
			"name": "Kế Nghiệp Trùng Quang",
			"tier": "thường",
			"desc": "Hoàng bào đỏ viền kim phủ áo choàng ngà, giơ kiếm trên thềm thành và ngoái nhìn trong nắng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_quy_khoang.png"
		}
	],
	81: [
		{
			"id": "skin_dang_dung",
			"name": "Thuật Hoài Mài Kiếm",
			"tier": "thường",
			"desc": "Ngân giáp trên trường bào xanh đen, quỳ bên suối mài kiếm giữa rừng đêm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dang_dung.png"
		}
	],
	82: [
		{
			"id": "skin_dang_tat",
			"name": "Đại Phong Trận Pháp",
			"tier": "thường",
			"desc": "Đồng giáp và áo choàng cát, hạ cờ lệnh bên hông và chỉ tay giữa gió bụi doanh trại.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dang_tat.png"
		}
	],
	83: [
		{
			"id": "skin_nguyen_canh_chan",
			"name": "Thủy Binh Tráng Sĩ",
			"tier": "thường",
			"desc": "Lam giáp viền đồng và vạt áo ngà, giữ tam xoa kích trên mạn thuyền giữa sóng bạc.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_canh_chan.png"
		}
	],
	84: [
		{
			"id": "skin_nguyen_canh_di",
			"name": "Kỵ Chiến Xung Phong",
			"tier": "thường",
			"desc": "Thiết giáp viền đỏ và mũ trụ, ghì cương trên ngựa chiến với trường giáo hạ chéo bên hông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_canh_di.png"
		}
	],
	85: [
		{
			"id": "skin_nguyen_bieu",
			"name": "Trinh Tiết Nghĩa Sĩ",
			"tier": "thường",
			"desc": "Lễ bào lam ngọc thêu hoa, ngồi giữ cuộn sớ trên gối và mở bàn tay trước công đường.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_bieu.png"
		}
	],
	86: [
		{
			"id": "skin_le_loi",
			"name": "Thuận Thiên Khởi Nghĩa",
			"tier": "thường",
			"desc": "Giáp rồng đồng vàng trên chiến bào xanh, nâng Thuận Thiên kiếm trên mũi thuyền dưới nắng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_loi.png"
		}
	],
	87: [
		{
			"id": "skin_nguyen_trai",
			"name": "Bình Ngô Đại Cáo",
			"tier": "thường",
			"desc": "Áo lụa thiên thanh thêu mây bạc, nâng bút bên hiên điện với dải mực cuộn theo gió.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_trai.png"
		}
	],
	88: [
		{
			"id": "skin_le_lai",
			"name": "Liều Thân Cứu Chúa",
			"tier": "thường",
			"desc": "Bào chỉ huy đỏ vàng trên hắc giáp, trụ chân nâng đại đao giữa rừng Chí Linh khói lửa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_lai.png"
		}
	],
	89: [
		{
			"id": "skin_tran_nguyen_han",
			"name": "Thần Võ Đại Đô Đốc",
			"tier": "thường",
			"desc": "Ngân giáp trên áo lam và áo choàng xanh, giữ song đao ở hai thế trên boong thuyền.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_nguyen_han.png"
		}
	],
	90: [
		{
			"id": "skin_luu_nhan_chu",
			"name": "Đại Tư Mã Tráng Tiết",
			"tier": "thường",
			"desc": "Hắc ngân giáp và đai đỏ, hai tay ghì đại chùy trên nền đá nứt giữa bụi lửa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_luu_nhan_chu.png"
		}
	],
	91: [
		{
			"id": "skin_dinh_liet",
			"name": "Thiết Kỵ Tiên Phong",
			"tier": "thường",
			"desc": "Thiết giáp trên chiến bào đỏ rượu, xoay người trên lưng ngựa và ngoái nhìn với trường mâu.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dinh_liet.png"
		}
	],
	92: [
		{
			"id": "skin_pham_van_xao",
			"name": "Trấn Tây Bình Ngô",
			"tier": "thường",
			"desc": "Giáp xám trên áo xanh rêu, giữ đại thuẫn và chỉ về lối hẹp giữa cửa đèo.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_pham_van_xao.png"
		}
	],
	93: [
		{
			"id": "skin_le_sat",
			"name": "Huyết Chiến Dũng Tướng",
			"tier": "thường",
			"desc": "Giáp đỏ viền vàng và khăn trán đỏ, giữ song phủ ở hai cao độ giữa chiến lũy bốc lửa.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_sat.png"
		}
	],
	94: [
		{
			"id": "skin_le_ngan",
			"name": "Mật Vũ Tướng Quân",
			"tier": "thường",
			"desc": "Dạ y tím sẫm và giáp tay bạc, hạ thấp người giữ đoản đao trên bến gỗ dưới trăng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_ngan.png"
		}
	],
	95: [
		{
			"id": "skin_nguyen_xi",
			"name": "Khuyển Đội Thần Dũng",
			"tier": "thường",
			"desc": "Giáp da sẫm viền lông ngắn, giữ giáo và ra hiệu cho chó săn giữa rừng nắng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_xi.png"
		}
	],
	96: [
		{
			"id": "skin_trinh_kha",
			"name": "Bình Định Thần Tướng",
			"tier": "thường",
			"desc": "Hắc ngân giáp phủ áo choàng xanh, ngoái nhìn trên thành với trường kiếm và đoạn xích đứt.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_trinh_kha.png"
		}
	],
	97: [
		{
			"id": "skin_nguyen_chich",
			"name": "Xích Bồ Thần Cơ",
			"tier": "thường",
			"desc": "Áo choàng lục rừng viền đồng, nâng tay thả bồ câu và giữ địa đồ giữa núi xanh.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_chich.png"
		}
	],
	98: [
		{
			"id": "skin_bui_bi",
			"name": "Vạn Năng Dũng Tướng",
			"tier": "thường",
			"desc": "Đồng giáp đỏ và hộ tâm tròn, cầm song chùy đứng trụ trước cổng trại.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_bui_bi.png"
		}
	],
	99: [
		{
			"id": "skin_le_khoi",
			"name": "Khai Biên Thần Võ",
			"tier": "thường",
			"desc": "Giáp rồng vàng sẫm phủ áo choàng ngà, dựng đại đao và ngoái nhìn trên mỏm núi nắng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_khoi.png"
		}
	],
	100: [
		{
			"id": "skin_nguyen_nhu_lam",
			"name": "Bách Chiến Bất Bại",
			"tier": "thường",
			"desc": "Giáp xanh ngọc và ngân giáp vai, quỳ một gối giữ trường thương giữa đèo núi phủ sương.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_nhu_lam.png"
		}
	],
	101: [{"id": "skin_lac_long_quan", "name": "Bách Việt Thủy Tổ", "tier": "thường", "desc": "Long bào thủy mặc, trượng san hô và sóng Lạc Việt cuộn quanh thủy tổ Bách Việt.", "texture_path": "res://assets/heroes_skins_transparent/skin_lac_long_quan.png"}],
	102: [{"id": "skin_au_co", "name": "Trăm Trứng Tiên Dung", "tier": "thường", "desc": "Tiên y trắng ngà thêu trăm trứng vàng, dải lụa mây phủ đỉnh núi thiêng.", "texture_path": "res://assets/heroes_skins_transparent/skin_au_co.png"}],
	103: [{"id": "skin_hung_vuong", "name": "Phong Châu Quốc Tổ", "tier": "thường", "desc": "Vương bào trống đồng, mũ miện lông chim Lạc giữa kinh đô Phong Châu.", "texture_path": "res://assets/heroes_skins_transparent/skin_hung_vuong.png"}],
	104: [{"id": "skin_son_tinh", "name": "Tản Viên Sơn Thánh", "tier": "thường", "desc": "Thanh sam núi Tản, gậy thần chống trời và mây đá quấn quanh sơn thánh.", "texture_path": "res://assets/heroes_skins_transparent/skin_son_tinh.png"}],
	105: [{"id": "skin_thuy_tinh", "name": "Thủy Cung Nộ Triều", "tier": "thường", "desc": "Giáp vảy giao long, triều dâng cuồn cuộn sau lưng chúa tể thủy cung.", "texture_path": "res://assets/heroes_skins_transparent/skin_thuy_tinh.png"}],
	106: [{"id": "skin_thanh_giong", "name": "Phù Đổng Thiên Vương", "tier": "thường", "desc": "Thiết giáp Phù Đổng, roi sắt và ngựa sắt phun lửa phá giặc Ân.", "texture_path": "res://assets/heroes_skins_transparent/skin_thanh_giong.png"}],
	107: [{"id": "skin_chu_dong_tu", "name": "Đầm Nhất Dạ Tiên", "tier": "thường", "desc": "Áo vải đầm sen, gậy trúc và hào quang tiên nhân nơi Nhất Dạ Trạch.", "texture_path": "res://assets/heroes_skins_transparent/skin_chu_dong_tu.png"}],
	108: [{"id": "skin_mai_an_tiem", "name": "Đảo Hoang Dưa Đỏ", "tier": "thường", "desc": "Áo vải đảo hoang, tay nâng dưa đỏ hấu giữa sóng biển khơi xa.", "texture_path": "res://assets/heroes_skins_transparent/skin_mai_an_tiem.png"}],
	109: [{"id": "skin_thach_sanh", "name": "Cung Đàn Thạch Động", "tier": "thường", "desc": "Áo chàm thạch động, cung tên và đàn thần ngân vang giữa rừng sâu.", "texture_path": "res://assets/heroes_skins_transparent/skin_thach_sanh.png"}],
	110: [{"id": "skin_an_duong_vuong", "name": "Cổ Loa Kim Quy", "tier": "thường", "desc": "Vương bào Cổ Loa, nỏ thần Kim Quy và thành xoáy ốc sau lưng An Dương Vương.", "texture_path": "res://assets/heroes_skins_transparent/skin_an_duong_vuong.png"}],
	201: [{"id": "skin_my_chau", "name": "Lông Ngỗng Cổ Loa", "tier": "thường", "desc": "Áo choàng lông ngỗng hồng phấn, giếng ngọc và lông ngỗng bay quanh công chúa Âu Lạc.", "texture_path": "res://assets/heroes_skins_transparent/skin_my_chau.png"}],
	202: [{"id": "skin_trung_trac", "name": "Mê Linh Nữ Vương", "tier": "thường", "desc": "Chiến bào đỏ thêu vàng, kiếm dựng và voi chiến Mê Linh sau lưng nữ vương.", "texture_path": "res://assets/heroes_skins_transparent/skin_trung_trac.png"}],
	203: [{"id": "skin_trung_nhi", "name": "Cẩm Khê Song Kiếm", "tier": "thường", "desc": "Giáp nhẹ lam đồng, song kiếm và cờ nghĩa Cẩm Khê tung gió.", "texture_path": "res://assets/heroes_skins_transparent/skin_trung_nhi.png"}],
	204: [{"id": "skin_le_thanh_tong", "name": "Hồng Đức Tao Đàn", "tier": "thường", "desc": "Long bào vàng, bút son và vườn Tao Đàn hoa mai nơi Thăng Long.", "texture_path": "res://assets/heroes_skins_transparent/skin_le_thanh_tong.png"}],
	205: [{"id": "skin_le_hien_tong", "name": "Cảnh Thống Minh Quân", "tier": "thường", "desc": "Long bào vàng thêu rồng, đai ngọc và điện Thăng Long mờ sương.", "texture_path": "res://assets/heroes_skins_transparent/skin_le_hien_tong.png"}],
	206: [{"id": "skin_ngo_si_lien", "name": "Toàn Thư Sử Quan", "tier": "thường", "desc": "Áo chàm sử quan, ôm Đại Việt Sử Ký giữa thư phòng đèn dầu.", "texture_path": "res://assets/heroes_skins_transparent/skin_ngo_si_lien.png"}],
	207: [{"id": "skin_luong_the_vinh", "name": "Trạng Nguyên Toán Học", "tier": "thường", "desc": "Áo viên lĩnh xanh ngọc, bàn tính thước đo và lễ nhạc chuông khánh.", "texture_path": "res://assets/heroes_skins_transparent/skin_luong_the_vinh.png"}],
	208: [{"id": "skin_mac_dang_dung", "name": "Đồ Sơn Hải Tướng", "tier": "thường", "desc": "Giáp trụ đồng da, kiếm và biển Đồ Sơn thuyền chài sau lưng.", "texture_path": "res://assets/heroes_skins_transparent/skin_mac_dang_dung.png"}],
	209: [{"id": "skin_nguyen_binh_khiem", "name": "Bạch Vân Trạng Trình", "tier": "thường", "desc": "Áo vải trắng, râu tóc bạc và am Bạch Vân thông reo sấm ký.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_binh_khiem.png"}],
	210: [{"id": "skin_nguyen_kim", "name": "Thanh Hóa Khôi Phục", "tier": "thường", "desc": "Giáp vảy sắt áo chàm, kiếm và căn cứ núi Thanh Hóa đồn lũy.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_kim.png"}],
	211: [{"id": "skin_trinh_kiem", "name": "Sầm Sơn Chúa Trịnh", "tier": "thường", "desc": "Giáp bào xanh đen thêu mây vàng, kiếm và dinh thự phủ chúa.", "texture_path": "res://assets/heroes_skins_transparent/skin_trinh_kiem.png"}],
	212: [{"id": "skin_trinh_tung", "name": "Thăng Long Uy Quyền", "tier": "thường", "desc": "Áo bào đỏ thẫm thêu rồng vàng, kiếm dựng và phủ chúa Thăng Long.", "texture_path": "res://assets/heroes_skins_transparent/skin_trinh_tung.png"}],
	213: [{"id": "skin_mac_dang_doanh", "name": "Dương Kinh Thịnh Trị", "tier": "thường", "desc": "Long bào vàng và kiếm báu giữa Dương Kinh sông biển.", "texture_path": "res://assets/heroes_skins_transparent/skin_mac_dang_doanh.png"}],
	214: [{"id": "skin_nguyen_huu_canh", "name": "Gia Định Khai Đất", "tier": "thường", "desc": "Giáp bào xanh đen, bản đồ sông Đồng Nai mở đất phương Nam.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_huu_canh.png"}],
	215: [{"id": "skin_le_quy_don", "name": "Vân Đài Học Sĩ", "tier": "thường", "desc": "Áo viên lĩnh xanh ngọc ôm chồng sách nơi thư phòng Thăng Long.", "texture_path": "res://assets/heroes_skins_transparent/skin_le_quy_don.png"}],
	216: [{"id": "skin_doan_thi_diem", "name": "Chinh Phụ Nguyệt Cầm", "tier": "thường", "desc": "Áo tứ thân hồng phấn cầm bút dưới trăng vườn mai.", "texture_path": "res://assets/heroes_skins_transparent/skin_doan_thi_diem.png"}],
	217: [{"id": "skin_nguyen_nhac", "name": "Hoàng Đế Quy Nhơn", "tier": "thường", "desc": "Long bào đỏ thẫm ngồi ngai thành Hoàng Đế Bình Định.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_nhac.png"}],
	218: [{"id": "skin_nguyen_hue", "name": "Quang Trung Đống Đa", "tier": "thường", "desc": "Giáp bào đỏ cưỡi ngựa giơ kiếm, cờ Tây Sơn pháo lửa Đống Đa.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_hue.png"}],
	219: [{"id": "skin_nguyen_lu", "name": "Gia Định Thủy Quân", "tier": "thường", "desc": "Giáp bào xanh lam cầm lái thuyền chiến sông Sài Gòn.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_lu.png"}],
	220: [{"id": "skin_bui_thi_xuan", "name": "Tượng Binh Tây Sơn", "tier": "thường", "desc": "Giáp bào đỏ cưỡi voi chiến song kiếm giơ cao.", "texture_path": "res://assets/heroes_skins_transparent/skin_bui_thi_xuan.png"}],
	221: [{"id": "skin_tran_quang_dieu", "name": "Hổ Tướng Quy Nhơn", "tier": "thường", "desc": "Giáp sắt đen áo choàng đỏ đại đao giữ thành Quy Nhơn.", "texture_path": "res://assets/heroes_skins_transparent/skin_tran_quang_dieu.png"}],
	222: [{"id": "skin_ngo_van_so", "name": "Thăng Long Thủ Thành", "tier": "thường", "desc": "Giáp bào xanh đen chỉ huy giữ thành Thăng Long sông Hồng.", "texture_path": "res://assets/heroes_skins_transparent/skin_ngo_van_so.png"}],
	223: [{"id": "skin_nguyen_anh", "name": "Gia Long Khai Quốc", "tier": "thường", "desc": "Long bào vàng cầm ngọc tỷ nơi kinh thành Huế sông Hương.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_anh.png"}],
	224: [{"id": "skin_nguyen_du", "name": "Đoạn Trường Thi Hào", "tier": "thường", "desc": "Áo dài the đen cúi viết Truyện Kiều vườn trúc trăng mờ.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_du.png"}],
	225: [{"id": "skin_nguyen_cong_tru", "name": "Kim Sơn Khai Hoang", "tier": "thường", "desc": "Áo viên lĩnh xanh chỉ ruộng mới đê biển Kim Sơn.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_cong_tru.png"}],
	226: [{"id": "skin_cao_ba_quat", "name": "Mỹ Lương Hiệu Triệu", "tier": "thường", "desc": "Áo dài the đen vung bút lớn dưới cờ nghĩa Mỹ Lương.", "texture_path": "res://assets/heroes_skins_transparent/skin_cao_ba_quat.png"}],
	227: [{"id": "skin_truong_dinh", "name": "Gò Công Bình Tây", "tier": "thường", "desc": "Giáp bào đen cưỡi ngựa giơ kiếm đồn Gò Công sông nước.", "texture_path": "res://assets/heroes_skins_transparent/skin_truong_dinh.png"}],
	228: [{"id": "skin_nguyen_trung_truc", "name": "Nhật Tảo Đốt Tàu", "tier": "thường", "desc": "Áo bà ba đen khăn rằn giơ đuốc đốt tàu trên sông.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_trung_truc.png"}],
	229: [{"id": "skin_nguyen_tri_phuong", "name": "Hà Thành Lão Tướng", "tier": "thường", "desc": "Giáp bào đỏ sẫm râu bạc giữ thành Hà Nội cờ vàng.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_tri_phuong.png"}],
	230: [{"id": "skin_hoang_dieu", "name": "Tuẫn Thành Hà Nội", "tier": "thường", "desc": "Áo viên lĩnh đỏ quay lưng nhìn thành Hà Nội khói lửa.", "texture_path": "res://assets/heroes_skins_transparent/skin_hoang_dieu.png"}],
	231: [{"id": "skin_nguyen_dinh_chieu", "name": "Ba Tri Văn Tế", "tier": "thường", "desc": "Áo dài the đen ngồi gảy đàn kìm vườn Ba Tri trăng mờ.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_dinh_chieu.png"}],
	232: [{"id": "skin_dinh_cong_trang", "name": "Ba Đình Lũy Tre", "tier": "thường", "desc": "Giáp bào đen giương súng sau lũy tre Ba Đình.", "texture_path": "res://assets/heroes_skins_transparent/skin_dinh_cong_trang.png"}],
	233: [{"id": "skin_pham_banh", "name": "Ba Đình Văn Thân", "tier": "thường", "desc": "Áo viên lĩnh xanh ngồi viết hịch lũy tre Ba Đình.", "texture_path": "res://assets/heroes_skins_transparent/skin_pham_banh.png"}],
	234: [{"id": "skin_trinh_trang", "name": "Phủ Chúa Uy Nghi", "tier": "thường", "desc": "Áo bào đỏ thẫm ngồi ghế chúa phủ Thăng Long.", "texture_path": "res://assets/heroes_skins_transparent/skin_trinh_trang.png"}],
	235: [{"id": "skin_trinh_sam", "name": "Phú Xuân Kinh Lược", "tier": "thường", "desc": "Áo bào xanh đen chỉ bản đồ thành Phú Xuân.", "texture_path": "res://assets/heroes_skins_transparent/skin_trinh_sam.png"}],
	236: [{"id": "skin_hoang_ngu_phuc", "name": "Danh Tướng Phủ Trịnh", "tier": "thường", "desc": "Giáp sắt áo choàng xanh đen cưỡi ngựa đại đao giơ.", "texture_path": "res://assets/heroes_skins_transparent/skin_hoang_ngu_phuc.png"}],
	237: [{"id": "skin_nguyen_truong_to", "name": "Điều Trần Cải Cách", "tier": "thường", "desc": "Áo dài the đen xem mô hình tàu hơi nước bến cảng.", "texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_truong_to.png"}],
	238: [{"id": "skin_phan_thanh_gian", "name": "Vĩnh Long Đại Thần", "tier": "thường", "desc": "Áo viên lĩnh đỏ bổ tử hạc đứng nhìn sông Tiền Vĩnh Long.", "texture_path": "res://assets/heroes_skins_transparent/skin_phan_thanh_gian.png"}]
}

func _ready() -> void:
	_load_hero_catalog_cache()
	_load_equipped_skins()
	_init_all_heroes()

func _get_equipped_skins_save_path() -> String:
	var inst := 1
	var root := Engine.get_main_loop() as SceneTree
	if root and root.root:
		var net := root.root.get_node_or_null("NetworkClient")
		if net and "auto_instance_index" in net:
			inst = int(net.auto_instance_index)
	if inst == 1:
		for arg in (OS.get_cmdline_args() + OS.get_cmdline_user_args()):
			if arg.begins_with("--seat=") or arg.begins_with("--tester="):
				var val := arg.split("=")[1].to_int()
				if val >= 1 and val <= 8:
					inst = val
					break
	if inst > 1:
		return "user://equipped_skins_%d.json" % inst
	return EQUIPPED_SKINS_SAVE_PATH

func _load_equipped_skins() -> void:
	equipped_skins.clear()
	var save_path := _get_equipped_skins_save_path()
	if FileAccess.file_exists(save_path):
		var file = FileAccess.open(save_path, FileAccess.READ)
		if file:
			var txt = file.get_as_text()
			var json = JSON.new()
			if json.parse(txt) == OK and json.data is Dictionary:
				for k in json.data.keys():
					var hid := int(str(k).strip_edges())
					var sid := str(json.data[k]).strip_edges()
					if hid > 0 and not sid.is_empty() and sid != "default":
						equipped_skins[hid] = sid

func _save_equipped_skins() -> void:
	var file = FileAccess.open(_get_equipped_skins_save_path(), FileAccess.WRITE)
	if file:
		var save_dict = {}
		for k in equipped_skins.keys():
			var sid := str(equipped_skins[k]).strip_edges()
			if int(k) > 0 and not sid.is_empty() and sid != "default":
				save_dict[str(k)] = sid
		file.store_string(JSON.stringify(save_dict))

func apply_equipped_skins_map(raw_map: Dictionary) -> void:
	equipped_skins.clear()
	for k in raw_map.keys():
		var hid := int(str(k).strip_edges())
		var sid := str(raw_map[k]).strip_edges()
		if hid > 0 and not sid.is_empty() and sid != "default":
			equipped_skins[hid] = sid
	_save_equipped_skins()

func clear_equipped_skins() -> void:
	equipped_skins.clear()
	_save_equipped_skins()

func get_equipped_skins_map() -> Dictionary:
	var result: Dictionary = {}
	for k in equipped_skins.keys():
		var hid := int(k)
		if hid <= 0:
			continue
		var sid := get_equipped_skin_id(hid)
		if sid != "" and sid != "default":
			result[str(hid)] = sid
	return result

func get_hero_skins(hero_id: int) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	var hero = get_hero(hero_id)
	var default_avatar = str(hero.get("avatarPath", ""))
	var base_name = default_avatar.get_file()
	var default_tex_path = "res://assets/heroes_transparent/" + base_name
	if not ResourceLoader.exists(default_tex_path) and not FileAccess.file_exists(default_tex_path):
		default_tex_path = default_avatar

	result.append({
		"id": "default",
		"name": "Trang Phục Mặc Định",
		"tier": "thường",
		"desc": "Ngoại trang anh hào nguyên bản của %s." % str(hero.get("name", "danh tướng")),
		"texture_path": default_tex_path
	})

	if HERO_SKINS_DATA.has(hero_id):
		for sk in HERO_SKINS_DATA[hero_id]:
			result.append(sk.duplicate())

	return result

# Điểm Quân hàm theo nhãn trang phục.
const SKIN_MILITARY_POINTS := {"thường": 5, "hiếm": 7, "sử thi": 12, "đặc biệt": 15, "huyền thoại": 18}

func skin_military_points(skin_id: String) -> int:
	if skin_id.is_empty() or skin_id == "default":
		return 0
	for hid in HERO_SKINS_DATA:
		for sk in HERO_SKINS_DATA[hid]:
			if str(sk.get("id", "")) == skin_id:
				return int(SKIN_MILITARY_POINTS.get(str(sk.get("tier", "thường")).to_lower(), 5))
	return 0

# Skin còn tồn tại trong dữ liệu không (save cũ chứa skin đã xóa -> không còn).
func skin_exists(skin_id: String) -> bool:
	if skin_id.is_empty() or skin_id == "default":
		return true
	for hid in HERO_SKINS_DATA:
		for sk in HERO_SKINS_DATA[hid]:
			if str(sk.get("id", "")) == skin_id:
				return true
	return false

func skin_exists_for_hero(hero_id: int, skin_id: String) -> bool:
	if skin_id.is_empty() or skin_id == "default":
		return true
	for sk in HERO_SKINS_DATA.get(hero_id, []):
		if str(sk.get("id", "")) == skin_id:
			return true
	return false

func is_skin_owned(hero_id: int, skin_id: String) -> bool:
	if skin_id == "default" or skin_id == "":
		return true
	if not skin_exists_for_hero(hero_id, skin_id):
		return false
	# Ngoài người có label admin appwrite ra thì chưa sở hữu
	var root = Engine.get_main_loop() as SceneTree
	if root and root.root:
		var auth = root.root.get_node_or_null("AuthManager")
		if auth and auth.has_method("is_owned_skin") and auth.is_owned_skin(skin_id):
			return true
		if auth and auth.has_method("is_admin"):
			return auth.is_admin()
	return false

func get_equipped_skin_id(hero_id: int) -> String:
	var s_id = str(equipped_skins.get(hero_id, "default"))
	if not skin_exists_for_hero(hero_id, s_id):
		return "default"
	if not is_skin_owned(hero_id, s_id):
		return "default"
	return s_id

func equip_skin(hero_id: int, skin_id: String) -> void:
	var clean_skin := skin_id.strip_edges()
	if clean_skin.is_empty():
		clean_skin = "default"
	if not is_skin_owned(hero_id, clean_skin):
		return
	if clean_skin == "default":
		equipped_skins.erase(hero_id)
	else:
		var valid := false
		for sk in HERO_SKINS_DATA.get(hero_id, []):
			if str(sk.get("id", "")) == clean_skin:
				valid = true
				break
		if not valid:
			return
		equipped_skins[hero_id] = clean_skin
	_save_equipped_skins()
	var root = Engine.get_main_loop() as SceneTree
	if root and root.root:
		var auth = root.root.get_node_or_null("AuthManager")
		if auth and auth.has_method("set_equipped_skin"):
			auth.set_equipped_skin(hero_id, clean_skin)
	skin_equipped.emit(hero_id, clean_skin)

func get_skin_texture(hero_id: int, skin_id: String) -> Texture2D:
	if skin_id == "default" or skin_id == "":
		var hero = get_hero(hero_id)
		var avatar_path = str(hero.get("avatarPath", ""))
		var base_name = avatar_path.get_file()
		var trans_path = "res://assets/heroes_transparent/" + base_name
		var trans_tex := ResourcePacks.load_texture(trans_path)
		if trans_tex != null:
			return trans_tex
		return ResourcePacks.load_texture(avatar_path)

	# Ngoại trang động: skin_id -> [thư mục khung, tiền tố file, số khung, giây/khung]
	const ANIMATED_SKINS := {
		"skin_ltk_nhu_nguyet": ["anim_ltk_nhu_nguyet", "skin_ltk_nhu_nguyet", 24, 0.1],
		"skin_thi_sach_me_linh": ["anim_thi_sach_me_linh", "skin_thi_sach_me_linh", 160, 0.01875],
		"skin_ba_trieu_nua_son": ["anim_ba_trieu_nua_son", "skin_ba_trieu_nua_son", 160, 0.01875],
	}
	if ANIMATED_SKINS.has(skin_id):
		var cache_key := skin_id + "@" + str(ResourcePacks.generation)
		if _animated_skin_cache.has(cache_key):
			return _animated_skin_cache[cache_key] as Texture2D
		var spec: Array = ANIMATED_SKINS[skin_id]
		var frame_count := int(spec[2])
		var animated := AnimatedTexture.new()
		animated.frames = frame_count
		var loaded_frames := 0
		for frame_i in range(frame_count):
			var frame_path := "res://assets/heroes_skins_transparent/%s/%s_%02d.webp" % [str(spec[0]), str(spec[1]), frame_i]
			# Ưu tiên frame đã tải ở user:// (file thô), chưa tải thì dùng bản trong res:// nếu có.
			var frame_tex := ResourcePacks.load_texture(frame_path)
			if frame_tex != null:
				animated.set_frame_texture(frame_i, frame_tex)
				animated.set_frame_duration(frame_i, float(spec[3]))
				loaded_frames += 1
		if loaded_frames == frame_count:
			_animated_skin_cache[cache_key] = animated
			return animated
	var skins = HERO_SKINS_DATA.get(hero_id, [])
	for sk in skins:
		if sk.get("id", "") == skin_id:
			var path = str(sk.get("texture_path", ""))
			var tex := ResourcePacks.load_texture(path)
			if tex != null:
				return tex
	# Chưa tải gói trang phục/skin nặng: hiện ảnh thường của tướng, không ô trống,
	# không chặn vào trận. Giao diện phân biệt "chưa tải" bằng is_skin_file_available().
	return get_skin_texture(hero_id, "default")

# File của skin đã có trên máy chưa (trong bản cài res:// hoặc đã tải về user://)?
# Dùng để phân biệt "đã sở hữu nhưng chưa tải" (màu mờ + huy hiệu tải)
# với "chưa sở hữu" (đen trắng).
func is_skin_file_available(hero_id: int, skin_id: String) -> bool:
	if skin_id == "default" or skin_id == "":
		return true
	for sk in HERO_SKINS_DATA.get(hero_id, []):
		if sk.get("id", "") == skin_id:
			return ResourcePacks.file_available(str(sk.get("texture_path", "")))
	return true

func get_hero_id_by_avatar_path(avatar_path: String) -> int:
	var base = avatar_path.get_file().get_basename().to_lower()
	for hid in hero_dict:
		var h = hero_dict[hid]
		var h_slug = str(h.get("slug", "")).to_lower()
		var h_avatar = str(h.get("avatarPath", "")).get_file().get_basename().to_lower()
		if base == h_slug or base == h_avatar:
			return hid
	return 0

func get_hero(id: int) -> Dictionary:
	if hero_dict.has(id):
		return hero_dict[id]
	return hero_dict.get(47, all_heroes[0] if not all_heroes.is_empty() else {})

func get_hero_by_name(name: String) -> Dictionary:
	if name.strip_edges() == "":
		return get_hero(47)
	# CT0010 cum08: alias ten cu doc save/state cu, hien thi ten chuan.
	var _alias := {"trần hoảng": "Trần Thánh Tông", "trần khâm": "Trần Nhân Tông"}
	var lower = str(_alias.get(name.strip_edges().to_lower(), name)).to_lower()
	for h in all_heroes:
		if lower in h["name"].to_lower():
			return h
	return get_hero(47)

# SKILL-10-HONG-BANG-20261228: skill chot can bang Iter 6C (6.300 tran), chi so goc bat bien.
# Khoa theo slug/ten dung; server 2d2450f da gan HERO_101-110 dung thu tu pool nay,
# mo ta/tab/chi so o day tu khop theo ten/hero_id.
# The40: mo ta skill tab Goc nguyen van ban skill-la-luat-can-bang-2 (200 skill/100 tuong).
const SKILL_DESC_SOURCE_100 := {
	"Lạc Long Quân": [["Bách Việt", "Giai đoạn ra bài, mỗi 2 vòng 1 lần, bỏ 1 lá: mọi người cùng đội trong khoảng cách 2 làm con cháu Bách Việt tới đầu lượt sau, được +1 Thống tạm thời. Binh lính của họ đánh kẻ vừa gây sát thương cho Lạc Long Quân thì gây thêm 74 sát thương. Lạc Long Quân miễn sát thương Thủy.", "Tổ tiên Bách Việt, diệt yêu quái cứu dân."], ["Diệt Yêu", "mỗi 2 vòng 1 lần, khi 1 người gây sát thương cho người Bách Việt, Lạc Long Quân có thể bỏ 1 lá để Trảm người đó, không tính khoảng cách, gây thêm 69 sát thương. Đặc tính: bài khởi đầu −1; giới hạn trữ bài −2; mỗi 2 vòng rút bài đầu lượt −1.", "Tổ tiên Bách Việt, diệt yêu quái cứu dân."]],
	"Âu Cơ": [["Trăm Trứng", "Đầu trận, Âu Cơ nhận 29 Trứng. Khi Âu Cơ hoặc người ít máu nhất cùng đội sắp nhận sát thương chí tử, tiêu số Trứng bằng sát thương để chặn toàn bộ. Cuối mỗi vòng, 9 Trứng nở và rời đi, tích thành Trứng Nở; Trứng tiêu để chặn sát thương không tính vào Trứng Nở. Hết Trứng, Âu Cơ Giác Tỉnh: máu tối đa giảm 100, máu hiện tại vượt mức mới thì hạ xuống bằng mức đó, nhận Mẫu Nghi tới hết trận: đầu lượt hồi máu bằng số Trứng Nở, tối đa 16; binh lính cuối lượt gây thêm sát thương bằng 15% số Trứng Nở, làm tròn xuống.", "Sinh 100 trứng, đưa con lên núi."], ["Lên Núi", "Giai đoạn ra bài, mỗi 3 vòng 1 lần, bỏ 1 lá để chọn 1 người lên núi cùng Âu Cơ tới đầu lượt sau. Khoảng cách từ người khác tới người đó +1, giới hạn trữ bài của người đó +1. Đặc tính: bài khởi đầu +1.", "Sinh 100 trứng, đưa con lên núi."]],
	"Hùng Vương": [["Văn Lang", "Giai đoạn ra bài, mỗi 6 vòng 1 lần, bỏ 1 lá: người ít máu nhất làm dân Văn Lang tới đầu lượt sau. Dân Văn Lang dùng Cẩm Nang, Hùng Vương có thể bỏ 1 lá để lá đó thêm 1 mục tiêu hợp lệ.", "Vua nước Văn Lang, trống đồng là biểu tượng quyền uy."], ["Trống Đồng", "mỗi 3 vòng 1 lần, khi 1 người dùng Trảm vào dân Văn Lang, Hùng Vương đánh trống đồng, sát thương Trảm đó giảm 5.", "Vua nước Văn Lang, trống đồng là biểu tượng quyền uy."]],
	"Sơn Tinh": [["Dâng Núi", "1 lần/vòng, khi Sơn Tinh hoặc 1 người tự chọn sắp nhận sát thương, Sơn Tinh có thể bỏ 1 lá để dựng núi chắn đòn, sát thương giảm 17.", "Sơn thần Tản Viên, dâng núi chống lũ."], ["Tản Viên", "Sơn Tinh miễn sát thương Hỏa.", "Sơn thần Tản Viên, dâng núi chống lũ."]],
	"Thủy Tinh": [["Dâng Lũ", "Cuối lượt, mỗi 2 vòng 1 lần, có thể bỏ 1 lá để dâng lũ vào 1 người tự chọn trong khoảng cách 2. Người đó nhận 28 sát thương Thủy thường.", "Thần nước dâng lũ tranh hôn với Sơn Tinh."], ["Tranh Hôn", "1 lần/vòng, khi 1 người khác hồi máu, Thủy Tinh có thể bỏ 1 lá để tranh phần lễ vật. Người hồi máu bỏ 1 lá trên tay, Thủy Tinh hồi 26 máu. Thủy Tinh miễn sát thương Thủy, gồm phạt Thủy của Giáp Đồng Sơn Ngự Chúng và Cẩm Nang Thủy. Đặc tính: giới hạn trữ bài −2; mỗi 7 vòng rút bài đầu lượt −1.", "Thần nước dâng lũ tranh hôn với Sơn Tinh."]],
	"Thánh Gióng": [["Ngựa Sắt", "Lá Đen dùng như Trảm Hỏa. Trảm Hỏa trúng gây thêm 200 sát thương, hồi 160 máu, rút 1 lá (tối đa 3 lần/vòng) và tích 1 dấu Phù Đổng; đủ 9 dấu, Giác Tỉnh: chọn tối đa 2 đồng minh rút 5 lá, hồi 300 máu, gây 260 sát thương Hỏa thường lên mỗi địch, rồi Thánh Gióng rời bàn, bị loại khỏi trận, đội còn lại chơi tiếp.", "Gióng cưỡi ngựa sắt, nhổ tre đánh giặc rồi bay về trời."], ["Tre Ngà", "Hết Trảm, bỏ 1 lá bất kỳ dùng như Trảm thường, 1 lần/lượt. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +1.", "Gióng cưỡi ngựa sắt, nhổ tre đánh giặc rồi bay về trời."]],
	"Chử Đồng Tử": [["Tiên Dung", "Bỏ 2 lá cùng màu, hồi 214 máu cho 1 người tự chọn, 1 lần/lượt.", "Kết duyên Tiên Dung; gậy nón hóa thành quách."], ["Gậy Nón", "Bị Trảm, bỏ 1 lá khác màu lá Trảm, giảm 147 sát thương, 2 lần/vòng.", "Kết duyên Tiên Dung; gậy nón hóa thành quách."]],
	"Mai An Tiêm": [["Dưa Hấu", "Đầu lượt đặt 1 dấu Dưa. Chọn 1 người ăn dưa hồi 45 máu, bỏ 1 dấu.", "Bị đày đảo hoang, trồng dưa hấu dâng vua."], ["Đảo Hoang", "Đủ 4 dấu Dưa, đổi 3 dấu lấy 4 lá.", "Bị đày đảo hoang, trồng dưa hấu dâng vua."]],
	"Thạch Sanh": [["Chằn Tinh", "Trảm vào người nhiều máu hơn gây thêm 60 sát thương và rút 1 lá (1 lần/vòng); hạ gục hồi 54 máu.", "Đánh Chằn Tinh; đàn thần khiến quân đối phương buông vũ khí."], ["Đàn Thần", "Khi Cẩm Nang có mục tiêu được dùng, bỏ 1 lá Cam để Thạch Sanh chọn 1 trong 2: đổi mục tiêu sang 1 người hợp lệ khác, hoặc buộc người dùng bỏ 1 trang bị và Cẩm Nang mất tác dụng, 1 lần/vòng. Đặc tính: bài khởi đầu +1.", "Đánh Chằn Tinh; đàn thần khiến quân đối phương buông vũ khí."]],
	"An Dương Vương": [["Cổ Loa", "Giai đoạn ra bài, 1 lần/lượt, chọn 1 người có trang bị vũ khí vào thành Cổ Loa tới đầu lượt sau. Người trong thành giảm 29 sát thương nhận vào, Trảm của họ không bỏ qua khoảng cách.", "Xây thành Cổ Loa, có nỏ thần giữ nước."], ["Nỏ Thần", "1 lần/lượt, An Dương Vương có thể bỏ 1 lá để bắn nỏ thần vào 1 người tự chọn trong khoảng cách 3. Người đó nhận 48 sát thương thường, nếu bỏ 1 trang bị thì chỉ nhận 25.", "Xây thành Cổ Loa, có nỏ thần giữ nước."]],
	"Cao Lỗ": [["Liên Châu", "Trảm chọn thêm 1 mục tiêu trong tầm, mục tiêu thêm nhận 92% sát thương, làm tròn xuống, 1 lần/lượt.", "Chế nỏ liên châu cho An Dương Vương."], ["Lẫy Nỏ", "Dùng trang bị vũ khí, rút 1 lá, 1 lần/vòng.", "Chế nỏ liên châu cho An Dương Vương."]],
	"Mỵ Châu": [["Lông Ngỗng", "Khi Mỵ Châu bị Trảm trúng, chọn 1 người rút 1 lá, kẻ Trảm bị đánh dấu Lông Ngỗng tới hết vòng. Người chơi khác Trảm kẻ có dấu Lông Ngỗng thì gây thêm 88 sát thương.", "Rắc lông ngỗng dẫn đường; nỏ thần bị đánh cắp."], ["Mất Nỏ", "Đầu trận, Mỵ Châu giữ 1 hiệu ứng Nỏ. Cô có thể bỏ hiệu ứng Nỏ để 1 người tự chọn trong khoảng cách 3 nhận 202 sát thương thường. Đầu lượt, Mỵ Châu rút 2 lá, bỏ 1 lá.", "Rắc lông ngỗng dẫn đường; nỏ thần bị đánh cắp."]],
	"Thi Sách": [["Chu Diên", "Chọn 1 người trong khoảng cách 2, Trảm vào người đó +33 sát thương tới đầu lượt sau, 1 lần/lượt.", "Chồng Trưng Trắc, bị giết trước khởi nghĩa."], ["Tuẫn Tiết (hạn định)", "Bị hạ gục, chọn 1 người nhận sát thương chuẩn bằng 40% máu tối đa của Thi Sách; chọn tối đa 2 người rút 2 lá.", "Chồng Trưng Trắc, bị giết trước khởi nghĩa."]],
	"Trưng Trắc": [["Hát Môn", "Khi 1 người tự chọn sắp nhận sát thương chí tử, Trưng Trắc có thể bỏ 2 lá để cùng người đó tuẫn tiết ở Hát Môn. Sát thương chí tử bị hủy, 2 người hồi về 76 máu và bỏ toàn bộ trang bị.", "Khởi nghĩa chống Hán, xưng Trưng Vương."], ["Trưng Vương", "Giai đoạn ra bài, 1 lần/lượt, Trưng Trắc xưng vương, chọn người vừa gây sát thương gần nhất làm quân khởi nghĩa tới đầu lượt sau. Quân khởi nghĩa Trảm trúng thì binh lính cuối lượt của họ gây thêm 26 sát thương.", "Khởi nghĩa chống Hán, xưng Trưng Vương."]],
	"Trưng Nhị": [["Song Trưng", "Đầu trận, nếu không có Trưng Trắc trên bàn, chọn 1 người cùng đội (hoặc 1 nữ tướng khác nếu chơi tự do) kết nghĩa thay thế Trưng Trắc trong kỹ năng này. Khi Trưng Trắc (hoặc người kết nghĩa) còn sống, 1 người rút lá thì người kia rút theo 1 lá (mỗi 4 vòng 1 lần). Khi người đó bị hạ gục, Trảm của Trưng Nhị +30 sát thương tới hết trận.", "Hai chị em khởi nghĩa; giữ đất Cẩm Khê."], ["Cẩm Khê", "Người Trảm bà bỏ thêm 1 lá, không bỏ thì Trảm mất tác dụng, mỗi 3 vòng 1 lần. Đặc tính: giới hạn trữ bài −2.", "Hai chị em khởi nghĩa; giữ đất Cẩm Khê."]],
	"Lê Chân": [["An Biên", "Giai đoạn ra bài, mỗi 2 vòng 1 lần, Lê Chân chọn mọi người cùng màu với 1 lá trên tay tự chọn đứng đất An Biên tới đầu lượt sau. Họ có khoảng cách tới người khác +1, giới hạn trữ bài +1, Trảm bỏ qua 1 khoảng cách.", "Nữ tướng của Hai Bà Trưng, giữ vùng An Biên ven biển."], ["Sóng Biển", "Khi 1 người dùng Trảm vào Lê Chân, bà có thể bỏ 1 lá để sóng biển đẩy đòn Trảm lệch hướng. Sát thương giảm 82, kẻ Trảm bị đẩy xa thêm 1 khoảng cách tới đầu lượt sau.", "Nữ tướng của Hai Bà Trưng, giữ vùng An Biên ven biển."]],
	"Triệu Thị Trinh": [["Nhụy Kiều", "mỗi 2 vòng 1 lần, bất cứ lúc nào, Triệu Thị Trinh mặc áo Nhụy Kiều tới đầu lượt sau. Trảm của bà gây thêm 36 sát thương, người Trảm bà phải bỏ thêm 1 lá.", "Mặc áo nhụy kiều, cưỡi voi khởi nghĩa chống Ngô."], ["Cưỡi Voi", "Triệu Thị Trinh cưỡi voi, Trảm của bà bỏ qua 3 khoảng cách. Trảm trúng thì binh lính cuối lượt của bà gây thêm 24 sát thương.", "Mặc áo nhụy kiều, cưỡi voi khởi nghĩa chống Ngô."]],
	"Lý Bí": [["Tô Lịch", "Giai đoạn ra bài, mỗi 2 vòng 1 lần, chọn 1 người giữ thành Tô Lịch tới đầu lượt sau. Người đó giảm 7 sát thương nhận vào.", "Lập nước Vạn Xuân, đóng đô ở Tô Lịch."], ["Vạn Xuân", "Khi 1 người tự chọn dùng Cẩm Nang hoặc Trảm trúng, Lý Bí tích 1 dấu Vạn Xuân, tối đa 3 dấu. Giai đoạn ra bài, 1 lần/lượt, đủ 3 dấu thì bỏ 3 dấu, chọn 1 người hồi 7 máu. Đặc tính: bài khởi đầu −1.", "Lập nước Vạn Xuân, đóng đô ở Tô Lịch."]],
	"Triệu Quang Phục": [["Phục Kích Đầm (khóa)", "Người ở khoảng cách 1 Trảm vào ông bỏ thêm 1 lá, không bỏ thì Trảm mất tác dụng.", "Ẩn đầm Dạ Trạch, nối nghiệp Lý Bí kháng chiến."], ["Nối Nghiệp", "Binh lính của ông đánh người ở khoảng cách 1 thì gây thêm 1 sát thương.", "Ẩn đầm Dạ Trạch, nối nghiệp Lý Bí kháng chiến."]],
	"Mai Thúc Loan": [["Hắc Đế", "1 lần/vòng, bất cứ lúc nào, Mai Thúc Loan xưng Hắc Đế tới đầu lượt sau. Binh lính cuối lượt của ông gây thêm 29 sát thương, Trảm của ông gây thêm 29 sát thương.", "Xưng Hắc Đế, khởi nghĩa ở Hoan Châu chống Đường."], ["Hoan Châu", "Khi Mai Thúc Loan nhận sát thương, ông có thể bỏ 1 lá để dân Hoan Châu nổi dậy. Kẻ gây sát thương nhận 64 sát thương thường.", "Xưng Hắc Đế, khởi nghĩa ở Hoan Châu chống Đường."]],
	"Phùng Hưng": [["Bố Cái", "Giai đoạn ra bài, 1 lần/lượt, Phùng Hưng chọn người nhiều binh lính nhất làm dân được che chở tới đầu lượt sau. Khi dân được che chở nhận sát thương, Phùng Hưng có thể nhận thay 15 sát thương.", "Được dân tôn là Bố Cái Đại Vương, quê Đường Lâm."], ["Đường Lâm", "1 lần/vòng, khi 1 người dùng Cẩm Nang nhắm Phùng Hưng hoặc dân được che chở, ông có thể bỏ 1 lá để giữ đất Đường Lâm, người bị nhắm rút 2 lá.", "Được dân tôn là Bố Cái Đại Vương, quê Đường Lâm."]],
	"Khúc Thừa Dụ": [["Tự Chủ", "Giai đoạn ra bài, 1 lần/lượt, Khúc Thừa Dụ tuyên bố tự chủ tới đầu lượt sau. Người dùng Cẩm Nang nhắm ông phải bỏ thêm 1 lá, không bỏ thì lá mất tác dụng.", "Giành quyền tự chủ, làm Tiết độ sứ."], ["Tiết Độ", "mỗi 3 vòng 1 lần, Khúc Thừa Dụ ban lệnh tiết độ cho 1 người tự chọn, không cần bỏ lá. Người đó lượt này được dùng thêm 1 Cẩm Nang hoặc rút 1 lá, do họ chọn. Đặc tính: giới hạn trữ bài +1.", "Giành quyền tự chủ, làm Tiết độ sứ."]],
	"Khúc Hạo": [["Giảm Thuế", "Đổi 1 lá trên tay mình lấy 1 lá trên tay 1 người tự chọn (nếu hết bài trên tay thì lấy trực tiếp), 1 lần/vòng.", "Giảm thuế, chia lại xã giáp, khoan dân."], ["Chia Xã", "Lá phán xét lật, bỏ 1 lá chỉnh màu và số tự chọn, 1 lần/vòng. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +1.", "Giảm thuế, chia lại xã giáp, khoan dân."]],
	"Ngô Quyền": [["Bạch Đằng", "Giai đoạn ra bài, 1 lần/lượt, Ngô Quyền chọn 1 người vào bãi Bạch Đằng tới đầu lượt sau. Người đó dùng Trảm thì phải bỏ thêm 1 lá; binh lính của Ngô Quyền đánh người trong bãi Bạch Đằng thì gây thêm 13 sát thương. Ngô Quyền miễn hiệu ứng Bãi Cọc Bạch Đằng, Trảm của ông tính thường.", "Đóng cọc trên sông Bạch Đằng phá quân Nam Hán."], ["Cọc Gỗ", "Khi 1 người dùng Trảm vào Ngô Quyền hoặc 1 người ông chọn, ông có thể bỏ 1 lá để cọc gỗ đâm thuyền. Sát thương giảm 37, kẻ Trảm nhận 28 sát thương thường.", "Đóng cọc trên sông Bạch Đằng phá quân Nam Hán."]],
	"Đinh Bộ Lĩnh": [["Hoa Lư", "Giai đoạn ra bài, 1 lần/lượt, Đinh Bộ Lĩnh chọn 1 người vào Hoa Lư tới đầu lượt sau. Người trong Hoa Lư giảm 6 sát thương nhận vào.", "Đóng đô Hoa Lư, dẹp loạn 12 sứ quân."], ["Dẹp Loạn", "Khi 1 người gây sát thương cho người trong Hoa Lư, Đinh Bộ Lĩnh đặt 1 hiệu ứng Loạn lên người đó, tối đa 2 hiệu ứng, mỗi vòng tối đa 1 hiệu ứng mới. Trảm của ông vào người có hiệu ứng Loạn gây thêm 6 sát thương mỗi hiệu ứng, rồi xóa hiệu ứng. Đặc tính: bài khởi đầu −1.", "Đóng đô Hoa Lư, dẹp loạn 12 sứ quân."]],
	"Nguyễn Bặc": [["Khai Quốc Công", "Đầu trận, chọn 1 người bất kỳ Võ +14 tới hết trận; người đó gây sát thương, ông hồi 27 máu.", "Khai quốc công thần nhà Đinh, dẹp loạn sứ quân."], ["Định Sứ Quân", "Giai đoạn ra bài, 2 lần/lượt, bỏ 1 lá hủy tối đa 2 trang bị của 1 người bất kỳ; người đó còn trang bị thì nhận 16 sát thương chuẩn.", "Khai quốc công thần nhà Đinh, dẹp loạn sứ quân."]],
	"Đinh Điền": [["Hoa Lư Thủ", "Người ở khoảng cách 1 bị Trảm, bỏ 1 lá giảm 123 sát thương, 3 lần/vòng.", "Tướng Hoa Lư, ngoại giáp nhà Đinh."], ["Ngoại Giáp Tướng", "Lính cuối lượt +21 người.", "Tướng Hoa Lư, ngoại giáp nhà Đinh."]],
	"Đinh Liễn": [["Nam Việt Vương", "Trảm vào người có Chính cao hơn hoặc bằng ông gây thêm 50 sát thương và rút 1 lá (1 lần/vòng).", "Nam Việt Vương, con Đinh Bộ Lĩnh ở Hoa Lư."], ["Hoa Lư Kế", "1 người bất kỳ bị Trảm, có thể nhận thay 44 sát thương; còn sống thì gây 86 sát thương thường lên kẻ Trảm. Đặc tính: bài khởi đầu +1.", "Nam Việt Vương, con Đinh Bộ Lĩnh ở Hoa Lư."]],
	"Lê Hoàn": [["Bạch Đằng Trận", "Miễn hiệu ứng Bãi Cọc Bạch Đằng, Trảm tính thường. Khi bị Trảm, bỏ 1 lá giảm 61 sát thương; lá bỏ là Đen, kẻ Trảm nhận thêm 36 sát thương chuẩn.", "Thắng quân Tống ở Bạch Đằng, phạt Chiêm Thành."], ["Chiêm Thành Phạt", "Giai đoạn ra bài, 1 lần/lượt, bỏ 1 lá Trảm gây 74 sát thương thường lên 1 người bất kỳ; người đó bỏ 1 trang bị thì sát thương còn 36.", "Thắng quân Tống ở Bạch Đằng, phạt Chiêm Thành."]],
	"Đào Cam Mộc": [["Khuyến Lý Lên", "Đầu trận, chọn 1 người bất kỳ làm Tân Vương, Chính +10 tới hết trận; Tân Vương bị Trảm trúng, ông rút 1 lá.", "Khuyên Lý Công Uẩn lên ngôi, thái phó triều Lý."], ["Thái Phó Triều", "Đầu lượt 1 người bất kỳ, có thể bỏ 1 lá hồi 28 máu cho người đó, 2 lần/vòng.", "Khuyên Lý Công Uẩn lên ngôi, thái phó triều Lý."]],
	"Dương Vân Nga": [["Hai Triều Hậu (Âm Dương)", "Đầu lượt chọn mặt Đinh lính +7 người, hoặc mặt Lê rút 1 lá, hồi 32 máu cho người tự chọn; mỗi vòng tự đổi trạng thái còn lại.", "Hoàng hậu hai triều Đinh, Lê; trao áo long bào."], ["Áo Long Bào", "Bỏ 2 lá cứu người sắp chí tử còn 23 máu; người được cứu đưa bà 2 lá nếu có.", "Hoàng hậu hai triều Đinh, Lê; trao áo long bào."]],
	"Lý Công Uẩn": [["Chiếu Thiên Đô", "Đầu trận, chọn 1 người bất kỳ làm Kinh Đô.", "Ban Chiếu dời đô, lập kinh đô Thăng Long."], ["Rồng Bay Lên", "Mỗi 3 vòng 1 lần (tối đa 1 lần/trận, không chọn cùng 1 người 2 lần liên tiếp), bỏ 2 lá để đổi vị trí chỗ ngồi và thứ tự lượt hiện tại với 1 người khác; sau khi đổi, lính cuối lượt +11 người. Đặc tính: bài khởi đầu +1.", "Ban Chiếu dời đô, lập kinh đô Thăng Long."]],
	"Lê Long Đĩnh": [["Nằm Triều Bệnh (Âm Dương)", "Vào trận ở 82% máu tối đa (334/408). Đầu lượt chọn mặt Nằm Triều rút 3 lá, Trảm giảm 29 sát thương; hoặc mặt Thiết Triều Trảm +50 sát thương, cuối lượt nhận 22 sát thương chuẩn. Mỗi vòng tự đổi trạng thái còn lại.", "Bệnh nằm thiết triều; tính bạo liệt."], ["Ứng Thiên Bạo", "Gây sát thương thì gây thêm 39 sát thương, nhận 21 sát thương chuẩn (1 lần mỗi lần dùng lá hoặc lính xuất kích; không tự kích hoạt lại chính nó); hạ gục hồi 49 máu. Đặc tính: bài khởi đầu +1.", "Bệnh nằm thiết triều; tính bạo liệt."]],
	"Lý Phật Mã": [["Ngự Giá Nam", "Trảm trúng, mục tiêu nhận thêm 1 sát thương chuẩn, 1 lần/vòng.", "Thân chinh Chiêm Thành, ban Hình thư luật."], ["Hình Thư Luật", "Giai đoạn ra bài, mỗi 3 vòng 1 lần, chọn 1 người bất kỳ; người đó lượt này dùng Cẩm Nang phải bỏ thêm 1 lá. Đặc tính: giới hạn trữ bài −2.", "Thân chinh Chiêm Thành, ban Hình thư luật."]],
	"Lý Thường Kiệt": [["Ung Châu Phá", "Giai đoạn ra bài, 1 lần/lượt, bỏ 1 lá Trảm gây 47 sát thương thường lên 1 người bất kỳ, không xét khoảng cách; người đó bỏ 1 trang bị thì sát thương giảm nửa.", "Đánh Ung Châu, giữ phòng tuyến Như Nguyệt."], ["Như Nguyệt Phòng", "Người trong đội bị Trảm, bỏ 1 lá Đỡ giảm 47 sát thương. Lính cuối lượt chọn kẻ vừa tấn công đội thì lính +8 sát thương.", "Đánh Ung Châu, giữ phòng tuyến Như Nguyệt."]],
	"Lý Nhật Tôn": [["Quốc Hiệu Mới", "Đầu trận, mọi người có trang bị vũ khí Chính +6 tới hết trận. Có người rút lá nhờ Chính cao hơn, ông hồi 40 máu.", "Đổi quốc hiệu Đại Việt, thu ba châu dâng triều."], ["Ba Châu Dâng", "Gây sát thương, lấy tối đa 2 trang bị của mục tiêu đưa cho người tự chọn, 2 lần/vòng.", "Đổi quốc hiệu Đại Việt, thu ba châu dâng triều."]],
	"Thân Cảnh Phúc": [["Biên Ải Giữ", "Kẻ Trảm ở khoảng cách trên 1 Trảm vào người trong đội ông, sát thương giảm 45.", "Giữ biên ải, phò mã triều Lý đánh Tống."], ["Phò Mã Lý", "Tướng nhãn nữ hoặc vua/chúa (xem danh sách đầu file) trong khoảng cách 2 bị Trảm, gây 57 sát thương thường lên kẻ Trảm, 1 lần/vòng.", "Giữ biên ải, phò mã triều Lý đánh Tống."]],
	"Ỷ Lan": [["Thái Hậu Nhiếp", "Người tự chọn bị Trảm, bỏ 1 lá giảm 130 sát thương, 2 lần/vòng.", "Hai lần nhiếp chính; cày ruộng tịch điền khuyến nông."], ["Ruộng Tịch Cày", "Bỏ giai đoạn rút bài, chọn tối đa 2 người rút 1 lá, lính +35 người, 1 lần/vòng.", "Hai lần nhiếp chính; cày ruộng tịch điền khuyến nông."]],
	"Lý Đạo Thành": [["Phụ Chính Triều", "Đầu lượt 1 người bất kỳ, có thể đưa người đó 1 lá; người nhận Chính +19 trong lượt này.", "Phụ chính triều Lý, can thẳng giữ phép triều."], ["Lời Can Thẳng", "Có người dùng Cẩm Nang, bỏ 1 lá bất kỳ hủy Cẩm Nang đó và rút 1 lá, 1 lần/vòng.", "Phụ chính triều Lý, can thẳng giữ phép triều."]],
	"Tô Hiến Thành": [["Thanh Liêm Giữ", "Đầu lượt hồi 53 máu (1 lần/vòng). Không nhận bài người khác đưa trong lượt người khác, 2 lần/vòng; mỗi lần từ chối hồi 82 máu, rút 2 lá.", "Thanh liêm, giữ di chiếu không đổi vua vì hối lộ."], ["Di Chiếu Vua", "1 người sắp chết, bỏ 2 lá hồi 250 máu cho người đó, 1 lần/trận.", "Thanh liêm, giữ di chiếu không đổi vua vì hối lộ."]],
	"Ngô Sĩ Liên": [["Toàn Thư Sử", "Đầu lượt xem 5 lá đầu chồng bài, được giữ lại 1 lá (mỗi 2 vòng 1 lần), sắp xếp lại phần còn lại; bỏ 1 lá xem thêm 2 lá, sắp xếp lại.", "Soạn Đại Việt Sử Ký Toàn Thư, chép sử thẳng."], ["Chép Sử Thẳng", "Người gây sát thương chí tử bị Chính −54 tới hết trận; chọn tối đa 2 người rút 5 lá. Đặc tính: bài khởi đầu −1; giới hạn trữ bài −1.", "Soạn Đại Việt Sử Ký Toàn Thư, chép sử thẳng."]],
	"Lương Thế Vinh": [["Trạng Lường Tính", "Giai đoạn rút bài đầu lượt, rút thêm 1 lá rồi bỏ 1 lá; trong các lá vừa rút có 2 lá cùng màu thì hồi 41 máu.", "Trạng Lường giỏi toán, định lễ nhạc triều đình."], ["Lễ Nhạc Triều", "Giai đoạn ra bài, 1 lần/lượt, chọn 1 người bất kỳ; người đó lượt này Trảm +86 sát thương.", "Trạng Lường giỏi toán, định lễ nhạc triều đình."]],
	"Lê Thánh Tông": [["Hồng Đức Luật", "Giai đoạn ra bài, mỗi 3 vòng 1 lần, chọn 1 người bất kỳ; người đó lượt này dùng quá 2 lá thì lá thứ 3 bị hủy, nhận 12 sát thương chuẩn.", "Ban luật Hồng Đức, lập Tao Đàn thi văn."], ["Tao Đàn Thi", "Giai đoạn ra bài, 1 lần/lượt, bỏ 1 lá xem 2 lá đầu chồng bài, lấy 1 lá, đặt lá còn lại xuống đáy; lá lấy là Cẩm Nang thì hồi 12 máu. Đặc tính: giới hạn trữ bài −1.", "Ban luật Hồng Đức, lập Tao Đàn thi văn."]],
	"Lê Hiến Tông": [["Giữ Nghiệp Hồng", "Có người mất trang bị, rút 1 lá (2 lần/vòng). Đầu lượt, chọn 1 người bất kỳ hồi 22 máu.", "Giữ nghiệp Hồng Đức, trị vì niên hiệu Cảnh Thống."], ["Cảnh Thống Trị", "Còn trên nửa máu, lính cuối lượt +1 người; dưới nửa máu, Trí +9.", "Giữ nghiệp Hồng Đức, trị vì niên hiệu Cảnh Thống."]],
	"Nguyễn Kim": [["Thanh Hóa Căn", "Đầu trận, chọn mọi người trong khoảng cách 2 làm căn cứ; mỗi căn cứ máu tối đa +21. Căn cứ bị Trảm trúng, kẻ Trảm nhận 11 sát thương thường.", "Dựng căn cứ Thanh Hóa, khôi phục nhà Lê."], ["Khôi Phục Lê", "1 người sắp chết, bỏ 2 lá cứu người đó còn 50 máu, 1 lần/trận. Đặc tính: giới hạn trữ bài −1.", "Dựng căn cứ Thanh Hóa, khôi phục nhà Lê."]],
	"Mạc Đăng Dung": [["Đồ Sơn Chài", "Bị Trảm, bỏ 1 lá Xanh Dương tránh toàn bộ sát thương, mỗi 3 vòng 1 lần.", "Dân chài Đồ Sơn; nhường ngôi cho con."], ["Thoái Vị Truyền (Giác Tỉnh)", "Máu dưới 1/3 máu tối đa (ngưỡng làm tròn xuống), máu tối đa giảm 110; mỗi 4 vòng 1 lần, 1 lá Đỏ dùng như Cẩm Nang thường tự chọn loại. Đặc tính: giới hạn trữ bài −2.", "Dân chài Đồ Sơn; nhường ngôi cho con."]],
	"Nguyễn Bỉnh Khiêm": [["Trạng Trình Sấm", "Đầu vòng tuyên 1 sấm: loại lá đầu tiên dùng là Trảm, Cẩm Nang hoặc Trang bị; màu phán xét đầu tiên; hoặc người đầu tiên nhận sát thương. Ứng nghiệm rút 1 lá, hồi 11 máu; hết vòng chưa xảy ra sự kiện đã tuyên thì Sấm tự hết hạn.", "Trạng Trình để lại sấm ký tiên tri; ở ẩn Bạch Vân Am."], ["Bạch Vân Am", "Không dùng Trảm trong lượt, cuối lượt hồi 23 máu; lính không tấn công lượt đó.", "Trạng Trình để lại sấm ký tiên tri; ở ẩn Bạch Vân Am."]],
	"Mạc Đăng Doanh": [["Thái Tông Thịnh", "Giai đoạn ra bài, 1 lần/vòng, chọn 1 người bất kỳ; cả hai còn trên nửa máu thì ông hồi 20 máu.", "Thái Tông nhà Mạc, giữ Dương Kinh thịnh trị."], ["Dương Kinh Giữ", "Bị Trảm, lính lập tức gây 23 sát thương thường lên kẻ Trảm, 1 lần/vòng.", "Thái Tông nhà Mạc, giữ Dương Kinh thịnh trị."]],
	"Trịnh Kiểm": [["Chúa Trịnh Đầu", "Giai đoạn ra bài, mỗi 2 vòng 1 lần, chọn 1 người bất kỳ; người đó lượt này lính +2 người, gây sát thương thì ông rút 1 lá.", "Chúa Trịnh đầu tiên, giữ thế Sầm Sơn."], ["Sầm Sơn Thế", "Có người khác ở khoảng cách tối đa 2, Trảm +5 sát thương. Người khác cách trên 1, Trí +3.", "Chúa Trịnh đầu tiên, giữ thế Sầm Sơn."]],
	"Trịnh Tùng": [["Đông Kinh Phục", "Gây sát thương chí tử, hồi 79 máu, rút 1 lá, lính cuối lượt vòng đó +3 người.", "Phục Đông Kinh, xưng Bình An Vương."], ["Bình An Vương", "Giai đoạn ra bài, 1 lần/vòng, bỏ 1 lá chọn 1 người bất kỳ hồi 78 máu; người đó lượt này không bị Cẩm Nang đơn mục tiêu chọn.", "Phục Đông Kinh, xưng Bình An Vương."]],
	"Trần Thủ Độ": [["Thái Sư Quyền", "Khi lá phán xét lật, 2 lần/vòng, chọn 1 người bất kỳ bỏ 1 lá trên tay hoặc 1 trang bị; nếu họ không bỏ, Trần Thủ Độ rút 1 lá.", "Thái sư dựng nhà Trần, giữ triều qua biến động."], ["Giữ Triều Trần", "Khi 1 người bất kỳ sắp chịu sát thương, bỏ 1 lá để giảm 121 sát thương đó, 2 lần/vòng.", "Thái sư dựng nhà Trần, giữ triều qua biến động."]],
	"Trần Cảnh": [["Thái Tông Triều", "Giai đoạn ra bài, 1 lần/lượt, chọn 1 người bất kỳ nhận Triều Ấn; người giữ Ấn trữ bài +1 lá, Trảm +15% × Chính của Trần Cảnh sát thương, làm tròn xuống.", "Vua đầu nhà Trần, nhường ngôi sớm làm Thái thượng hoàng."], ["Nhường Ngôi Sớm", "Khi Trần Cảnh dưới 50% máu, chuyển Triều Ấn cho 1 người bất kỳ và hồi 45 máu; người nhận Ấn được dùng thêm 1 Trảm trong lượt kế.", "Vua đầu nhà Trần, nhường ngôi sớm làm Thái thượng hoàng."]],
	"Trần Quốc Tuấn": [["Hưng Đạo Vương", "Miễn hiệu ứng Bãi Cọc Bạch Đằng, Trảm tính thường; lính cuối lượt +26 người.", "Hưng Đạo Vương thắng Nguyên Mông, trận Bạch Đằng."], ["Binh Thư Lược", "Khi lá phán xét lật, mỗi 2 vòng 1 lần, xem 2 lá đầu chồng bài và sắp xếp lại thứ tự. Đặc tính: giới hạn trữ bài −2; mỗi 7 vòng rút bài đầu lượt −1.", "Hưng Đạo Vương thắng Nguyên Mông, trận Bạch Đằng."]],
	"Trần Thánh Tông": [["Kháng Nguyên Hai", "Trảm +4 sát thương; Trảm trúng, lính cuối lượt +1 người.", "Vua Trần kháng Nguyên, nhường ngôi làm thượng hoàng."], ["Thượng Hoàng Trị", "Khi lá phán xét lật, mỗi 2 vòng 1 lần, chọn 1 người bất kỳ hồi 7 máu hoặc rút 1 lá; Trần Thánh Tông không dùng Trảm trong lượt kế tiếp của mình.", "Vua Trần kháng Nguyên, nhường ngôi làm thượng hoàng."]],
	"Trần Khánh Dư": [["Vân Đồn Thắng", "Trảm trúng, mục tiêu bỏ 1 trang bị hoặc 1 lá trên tay; họ bỏ trang bị thì Trần Khánh Dư rút 1 lá.", "Vân Đồn đốt thuyền lương quân Nguyên."], ["Cắt Lương Nguyên", "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ trữ bài −1 lá trong vòng này; lính cuối lượt chọn người bị cắt lương thì +26 sát thương. Đặc tính: giới hạn trữ bài −2.", "Vân Đồn đốt thuyền lương quân Nguyên."]],
	"Trần Quang Khải": [["Chương Dương Độ", "Khi dùng Trảm, có thể bỏ 1 lá để Trảm +21 sát thương; mục tiêu Đỡ được thì bỏ 1 trang bị.", "Thắng Chương Dương, Hàm Tử; thơ Tụng giá hoàn kinh."], ["Hàm Tử Quan", "mỗi 4 vòng 1 lần, khi người khác dùng Trảm vào Trần Quang Khải, khoảng cách từ họ tới ông +1 trong lượt đó; họ vẫn Trảm trúng thì ông rút 1 lá. Đặc tính: bài khởi đầu +1.", "Thắng Chương Dương, Hàm Tử; thơ Tụng giá hoàn kinh."]],
	"Yết Kiêu": [["Lặn Đục Thuyền", "Trảm bỏ qua trang bị phòng thủ của mục tiêu; giảm 6% sát thương Thủy nhận vào, tính sau giảm Trí.", "Gia nô Yết Kiêu lặn đục thuyền Nguyên."], ["Trung Nghĩa Nô", "Khi người khác sắp chịu sát thương Trảm, có thể nhận thay 20% sát thương đó. Đặc tính: giới hạn trữ bài −2.", "Gia nô Yết Kiêu lặn đục thuyền Nguyên."]],
	"Trần Nhật Duật": [["Chiêu Văn Vương", "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ và xem bài trên tay họ.", "Chiêu Văn Vương thông ngôn, giao hảo nhiều tộc người."], ["Thông Ngôn Sứ", "Khi người khác dùng Cẩm Nang, bỏ 1 lá cùng màu để rút 2 lá, mỗi 3 vòng 1 lần. Đặc tính: bài khởi đầu +1.", "Chiêu Văn Vương thông ngôn, giao hảo nhiều tộc người."]],
	"Phạm Ngũ Lão": [["Đan Sọt Đường", "Khi lá phán xét lật, 1 lần/vòng: không có trang bị thì rút 1 lá rồi bỏ 1 lá; có trang bị thì Trảm +35 sát thương.", "Đan sọt nghe giảng binh thư, tướng của Hưng Đạo."], ["Theo Hưng Đạo", "Khi người khác gây sát thương bằng lính, bỏ 1 lá để 2 lính của mình tấn công ngay, gây 63 sát thương lính lên 1 người tự chọn, được chọn không tấn công, 1 lần/vòng.", "Đan sọt nghe giảng binh thư, tướng của Hưng Đạo."]],
	"Dã Tượng": [["Tượng Binh Trận", "Lính cuối lượt +29 sát thương, bỏ qua 1 khoảng cách; mục tiêu còn sống bỏ 1 lá trên tay.", "Gia nô Dã Tượng giữ voi chiến cho Hưng Đạo."], ["Giữ Voi Chiến", "Khi bị Trảm, bỏ 1 lá để giảm 25 sát thương, 2 lần/vòng.", "Gia nô Dã Tượng giữ voi chiến cho Hưng Đạo."]],
	"Trần Nhân Tông": [["Trúc Lâm Thiền (khóa)", "Miễn sát thương của Cẩm Nang đầu tiên gây sát thương cho ông (mỗi 4 vòng 1 lần), kể cả Cẩm Nang trì hoãn khi nó gây sát thương; sát thương Trảm nhận vào giảm 8.", "Lập phái Trúc Lâm; hội nghị Diên Hồng."], ["Diên Hồng Nghị", "Lính cuối lượt +7 sát thương. Đặc tính: giới hạn trữ bài −2.", "Lập phái Trúc Lâm; hội nghị Diên Hồng."]],
	"Trần Bình Trọng": [["Quỷ Nước Nam (hạn định)", "Hấp hối lần đầu còn 1 máu; Trảm tiếp theo +106 sát thương; cuối vòng sau bị hạ gục.", "Thà làm quỷ nước Nam; tử thủ Thiên Mạc."], ["Thiên Mạc Thủ", "Không dùng Trảm trong lượt, cuối lượt hồi 103 máu, trữ bài +2; lượt kế Trảm +65 sát thương.", "Thà làm quỷ nước Nam; tử thủ Thiên Mạc."]],
	"Trần Quốc Toản": [["Bóp Nát Cam", "Khi bị từ chối dùng Trảm vì khoảng cách hoặc giới hạn lượt, nhận 10 sát thương chuẩn để dùng 1 Trảm không giới hạn khoảng cách, 1 lần/lượt.", "Bóp nát cam, xin vua cho đánh Nguyên."], ["Phá Cường Địch", "Trảm + sát thương bằng số máu đã mất ÷ 6, làm tròn xuống, tối đa 22; dưới 50% máu, lính cuối lượt +3 người; dưới 70% máu, đầu lượt rút 1 lá. Đặc tính: bài khởi đầu +1.", "Bóp nát cam, xin vua cho đánh Nguyên."]],
	"Mạc Đĩnh Chi": [["Trạng Nguyên Sứ", "Cẩm Nang nhắm vào ông, đoán màu lá; đúng, Cẩm Nang mất tác dụng, rút 1 lá, 1 lần/lượt.", "Trạng nguyên đi sứ Nguyên, đối đáp sắc sảo."], ["Đáp Triều Nguyên", "Khi 1 người khác dùng Cẩm Nang nhắm bất kỳ ai, bỏ 1 lá cùng màu để hủy Cẩm Nang đó và rút 2 lá, 2 lần/vòng.", "Trạng nguyên đi sứ Nguyên, đối đáp sắc sảo."]],
	"Trương Hán Siêu": [["Bạch Đằng Phú", "Khi người khác dùng Trảm, bỏ 1 lá Đen để giảm 202 sát thương Trảm đó, 2 lần/vòng; lần đầu mỗi vòng giảm thành công rút 1 lá.", "Soạn Bạch Đằng giang phú, văn thần nhà Trần."], ["Trần Triều Văn", "Khi lá phán xét lật, 2 lần/vòng, xem 3 lá đầu chồng bài, sắp xếp lại; lá trên cùng là Cẩm Nang thì rút lá đó. Đặc tính: bài khởi đầu +1.", "Soạn Bạch Đằng giang phú, văn thần nhà Trần."]],
	"Chu Văn An": [["Thất Trảm Sớ", "Lá số 7 trên tay dùng như Trảm không giới hạn khoảng cách; Trảm số 7 +33 sát thương, mục tiêu bỏ 1 trang bị hoặc 2 lá trên tay.", "Thầy giáo dâng Thất trảm sớ xin chém 7 nịnh thần."], ["Sư Biểu Thế", "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ rút 1 lá và hồi 23 máu.", "Thầy giáo dâng Thất trảm sớ xin chém 7 nịnh thần."]],
	"Hồ Quý Ly": [["Hồ Triều Cách", "Chọn 1 người bất kỳ bỏ 1 trang bị rồi rút 1 lá; trang bị là vũ khí, ông rút 1 lá, 1 lần/vòng.", "Cải cách triều Hồ; phát hành tiền giấy Thông Bảo."], ["Thông Bảo Giấy", "Bỏ 1 trang bị trên người mình rút 2 lá, hoặc bỏ 3 lá lấy 1 trang bị từ chồng bỏ, 1 lần/lượt.", "Cải cách triều Hồ; phát hành tiền giấy Thông Bảo."]],
	"Lê Lai": [["Liều Thân Cứu (hạn định)", "Người tự chọn sắp chí tử, đổi chỗ ghế với người đó, nhận thay toàn bộ sát thương, 1 lần/trận.", "Mặc bào giả Lê Lợi, liều thân cứu chúa."], ["Chí Linh Bào", "Bị Trảm, bỏ toàn bộ bài trên tay hủy Trảm, rút 1 lá. Cuối lượt, nếu còn tối đa 1 lá trên tay, rút 1 lá. Đặc tính: giới hạn trữ bài −2.", "Mặc bào giả Lê Lợi, liều thân cứu chúa."]],
	"Đặng Tất": [["Cha Con Nghĩa", "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ nhận Nghĩa Quân Ấn; người giữ Ấn Trảm +69 sát thương, Đặng Tất rút 1 lá khi họ Trảm trúng.", "Khởi nghĩa Hậu Trần ở Nghệ An, cha Đặng Dung."], ["Nghệ An Thủ", "Khi bị Trảm, bỏ 1 lá để khoảng cách từ kẻ tấn công tới ông +1 trong vòng này; Trảm vẫn trúng, sát thương giảm 75.", "Khởi nghĩa Hậu Trần ở Nghệ An, cha Đặng Dung."]],
	"Đặng Dung": [["Thuật Hoài Thi", "Dưới 50% máu, Trảm +10 sát thương; cuối lượt rút 1 lá (mỗi 2 vòng 1 lần).", "Hậu Trần kháng Minh, tác giả Thuật hoài thi."], ["Hậu Trần Kháng", "Lính cuối lượt +3 người; lính gây sát thương, Đặng Dung hồi 11 máu.", "Hậu Trần kháng Minh, tác giả Thuật hoài thi."]],
	"Hồ Nguyên Trừng": [["Súng Thần Cơ", "Giai đoạn ra bài, 1 lần/lượt, bỏ 1 lá bắn 1 người bất kỳ trong khoảng cách 2, gây 124 sát thương thường, không tính Trảm.", "Chế súng thần cơ, con Hồ Quý Ly."], ["Chế Thần Khí", "Khi người khác bỏ trang bị vũ khí, có thể lấy trang bị đó đặt trước mặt mình (tối đa giữ 1 vũ khí chế, lấy cái mới thay cái cũ; không chiếm ô trang bị và không bị phá như trang bị thường); vũ khí này tăng Võ thêm 17 khi Trảm.", "Chế súng thần cơ, con Hồ Quý Ly."]],
	"Nguyễn Trãi": [["Bình Ngô Cáo", "Chọn 1 người bất kỳ bỏ 1 lá hoặc nhận 16 sát thương chuẩn; họ bỏ lá, ông rút 1 lá, 1 lần/vòng.", "Soạn Bình Ngô Đại Cáo; đánh vào lòng người."], ["Tâm Công Thành", "Đầu lượt, người ở khoảng cách 2 chọn bỏ 1 lá hoặc nhận 14 sát thương chuẩn, mỗi người 1 lần/vòng. Đặc tính: bài khởi đầu −1.", "Soạn Bình Ngô Đại Cáo; đánh vào lòng người."]],
	"Lê Lợi": [["Lam Sơn Nghĩa", "Khi lá phán xét lật, 1 lần/vòng, chọn tối đa 1 người bất kỳ, mỗi người rút 1 lá; lính cuối lượt +3 người.", "Lam Sơn khởi nghĩa, hoàn kiếm Hồ Gươm."], ["Hoàn Kiếm Hồ", "Trảm trúng, có thể bỏ 1 lá để hồi 9 máu và rút 1 lá, 1 lần/vòng. Đặc tính: giới hạn trữ bài −1.", "Lam Sơn khởi nghĩa, hoàn kiếm Hồ Gươm."]],
	"Lưu Nhân Chú": [["Giữ Mặt Bắc", "Khi người khác dùng Trảm, bỏ 1 lá để tăng khoảng cách từ họ tới mục tiêu thêm 3, không giới hạn số lần/vòng; Trảm vì thế không hợp lệ, họ rút 1 lá.", "Tướng Lê Lợi giữ mặt Bắc, phục kích quân Minh."], ["Đêm Phục Kích", "Cuối lượt, nếu không dùng Trảm trong lượt, lính cuối lượt +51 người; lượt kế Trảm đầu tiên +161 sát thương.", "Tướng Lê Lợi giữ mặt Bắc, phục kích quân Minh."]],
	"Trần Nguyên Hãn": [["Thủy Bộ Chiến", "Trảm bỏ qua 3 khoảng cách; Trảm trúng, lính cuối lượt +14 người.", "Tướng Lê Lợi, thủy bộ đánh Đông Quan."], ["Đánh Đông Quan", "Khi lá phán xét lật, 2 lần/vòng, bỏ 1 lá chọn 1 người bất kỳ bỏ 3 trang bị; họ không có trang bị, nhận 115 sát thương chuẩn. Đặc tính: bài khởi đầu +1.", "Tướng Lê Lợi, thủy bộ đánh Đông Quan."]],
	"Trịnh Tráng": [["Phân Tranh", "Đầu lượt, chọn 1 người bất kỳ, Trảm của người đó giảm 19 sát thương tới hết vòng; Trịnh Tráng nhận 7 binh lính.", "Chúa Trịnh thời phân tranh Trịnh–Nguyễn; Thanh Đô Vương."], ["Thanh Đô", "Lính tấn công cuối lượt, chọn thêm 1 người bất kỳ nhận 23 sát thương thường.", "Chúa Trịnh thời phân tranh Trịnh–Nguyễn; Thanh Đô Vương."]],
	"Nguyễn Hữu Cảnh": [["Mở Gia Định", "Đầu trận, chọn 1 người bất kỳ nhận Đất Mới: khoảng cách tới người đó +1.", "Kinh lược Gia Định, lập phủ mở đất phương Nam."], ["Lập Phủ", "Cuối lượt, nếu người có Đất Mới còn sống, lính đánh thêm 1 mục tiêu tự chọn, gây 22 sát thương thường, 1 lần/vòng.", "Kinh lược Gia Định, lập phủ mở đất phương Nam."]],
	"Đoàn Thị Điểm": [["Chinh Phụ Ngâm", "Khi 1 người bỏ bài cuối lượt, nhặt tối đa 2 lá trong số đó, 2 lần/vòng. Cuối lượt, nếu còn tối đa 2 lá trên tay, rút 1 lá.", "Dịch Chinh Phụ Ngâm; nữ sĩ Hồng Hà."], ["Hồng Hà", "Bị Trảm, người Trảm bỏ 1 lá; không bỏ, sát thương giảm 42. Đặc tính: bài khởi đầu −1.", "Dịch Chinh Phụ Ngâm; nữ sĩ Hồng Hà."]],
	"Hoàng Ngũ Phúc": [["Vào Phú Xuân", "Trảm đầu tiên mỗi lượt bỏ qua 1 khoảng cách; trang bị phòng thủ của mục tiêu mất tác dụng với Trảm này.", "Danh tướng Đàng Ngoài, vào Phú Xuân."], ["Đàng Ngoài", "Hạ gục 1 người, nhận 1 binh lính và hồi 2 máu, 1 lần/vòng.", "Danh tướng Đàng Ngoài, vào Phú Xuân."]],
	"Lê Quý Đôn": [["Loại Ngữ", "Khi 1 người dùng Cẩm Nang, xem 2 lá đầu chồng bài và xếp lại thứ tự; 1 lần/vòng, rút 1 lá.", "Tác giả Vân Đài Loại Ngữ và Kiến Văn Tiểu Lục."], ["Kiến Văn", "Khi lá phán xét lật, chọn 1 người bất kỳ, xem bài trên tay họ; nếu có Cẩm Nang, rút 4 lá, 2 lần/vòng. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +1.", "Tác giả Vân Đài Loại Ngữ và Kiến Văn Tiểu Lục."]],
	"Trịnh Sâm": [["Phá Phú Xuân", "Trảm vào mục tiêu còn đầy máu gây thêm 8 sát thương, 1 lần/lượt; mục tiêu bị Trảm trúng bỏ 1 trang bị.", "Chúa Trịnh phá Phú Xuân; Tĩnh Đô Vương."], ["Tĩnh Đô", "Đầu lượt, nếu có nhiều binh lính nhất bàn, rút 1 lá (mỗi 4 vòng 1 lần). Đặc tính: giới hạn trữ bài −1.", "Chúa Trịnh phá Phú Xuân; Tĩnh Đô Vương."]],
	"Nguyễn Nhạc": [["Ấp Tây Sơn", "Đầu trận nhận thêm 15 binh lính; lính cuối lượt gây thêm 4 sát thương.", "Anh cả Tây Sơn, xưng Thái Đức Đế ở Quy Nhơn."], ["Thái Đức Đế", "Khi 1 người bất kỳ sắp nhận sát thương, bỏ 1 lá giảm 34 sát thương đó, 1 lần/vòng. Đặc tính: bài khởi đầu −1.", "Anh cả Tây Sơn, xưng Thái Đức Đế ở Quy Nhơn."]],
	"Ngô Văn Sở": [["Giữ Thăng Long", "Đầu trận nhận hiệu ứng Thành; khi còn Thành, giảm 17 sát thương mỗi lần bị đánh.", "Giữ Bắc Hà, lui binh Tam Điệp chờ thời."], ["Lui Binh", "Sắp nhận sát thương chí tử, bỏ Thành để hồi 69 máu và rút 2 lá, 1 lần/trận.", "Giữ Bắc Hà, lui binh Tam Điệp chờ thời."]],
	"Bùi Thị Xuân": [["Tượng Chiến", "Lính gây sát thương tích 1 dấu Voi; tiêu 5 dấu, lính đánh thêm 1 mục tiêu tự chọn.", "Nữ tướng Tây Sơn, huấn luyện tượng binh."], ["Tượng Húc", "Cuối lượt, voi húc 1 người tự chọn gây 5 sát thương thường; người đó lượt sau không Trảm nhắm bà.", "Nữ tướng Tây Sơn, huấn luyện tượng binh."]],
	"Nguyễn Huệ": [["Đống Đa", "Trảm +1 sát thương; hạ gục được Trảm thêm 1 lần trong lượt.", "Đại phá quân Thanh ở Đống Đa; hành quân thần tốc."], ["Hành Quân Chớp (hạn định)", "Bỏ 2 lá trên tay để thêm 1 lượt hành động ngay sau lượt hiện tại, không rút bài, 1 lần/trận. Đặc tính: giới hạn trữ bài −2.", "Đại phá quân Thanh ở Đống Đa; hành quân thần tốc."]],
	"Nguyễn Lữ": [["Đông Định Vương", "Trảm trúng, nhận 1 binh lính; binh lính tối đa không vượt Thống Soái +30.", "Em út Tây Sơn, Đông Định Vương giữ Gia Định."], ["Giữ Gia Định", "mỗi 3 vòng 1 lần, người Trảm Nguyễn Lữ có khoảng cách tới ông +1 trong lượt đó; nếu vẫn Trảm trúng, ông bỏ 1 lá giảm 4 sát thương.", "Em út Tây Sơn, Đông Định Vương giữ Gia Định."]],
	"Trần Quang Diệu": [["Hổ Tướng", "Trảm đầu tiên mỗi lượt không thể bị Đỡ bằng lá Đỡ thường; mục tiêu phải bỏ 3 lá mới Đỡ được.", "Hổ tướng Tây Sơn, giữ thành Quy Nhơn."], ["Giữ Quy Nhơn", "Dưới 50% máu, giảm 35 sát thương mỗi lần bị Trảm, tối đa 3 lần/vòng; lính gây thêm 9 sát thương nếu mục tiêu là người ít máu nhất. Đặc tính: giới hạn trữ bài −1.", "Hổ tướng Tây Sơn, giữ thành Quy Nhơn."]],
	"Nguyễn Ánh": [["Gia Long Đế", "Đầu lượt, nếu có người mang trang bị vũ khí, nhận 2 binh lính, mỗi 4 vòng 1 lần.", "Gia Long thống nhất đất nước, lập triều Nguyễn."], ["Thống Nhất", "Khi 1 người khác bị hạ gục, hồi 9 máu và nhận 2 binh lính. Đặc tính: giới hạn trữ bài −1.", "Gia Long thống nhất đất nước, lập triều Nguyễn."]],
	"Nguyễn Du": [["Truyện Kiều", "Đầu lượt, xem 3 lá đầu chồng bài, lấy 1 lá, đặt các lá còn lại xuống đáy chồng.", "Tác giả Truyện Kiều, đoạn trường 15 năm lưu lạc."], ["Đoạn Trường", "Khi 1 người bất kỳ sắp nhận sát thương chí tử, có thể bỏ 2 lá để người đó hồi 85 máu, 1 lần/vòng.", "Tác giả Truyện Kiều, đoạn trường 15 năm lưu lạc."]],
	"Nguyễn Công Trứ": [["Kim Sơn", "Đầu lượt, đặt Ruộng Mới lên tối đa 3 người tự chọn; cuối lượt của chủ Ruộng Mới, chủ Ruộng Mới hồi 4 máu rồi bỏ hiệu ứng, mỗi 2 vòng 1 lần.", "Khai hoang Kim Sơn; sống ngất ngưởng, thong dong."], ["Ngất Ngưởng", "Khi bị bỏ bài hoặc mất trang bị, hồi 4 máu, 1 lần/vòng.", "Khai hoang Kim Sơn; sống ngất ngưởng, thong dong."]],
	"Phan Thanh Giản": [["Kinh Lược", "Đầu lượt, chọn 1 người bất kỳ đưa Phan Thanh Giản 1 lá trên tay hoặc nhận 18 sát thương chuẩn, mỗi 2 vòng 1 lần.", "Kinh lược Nam Kỳ, tuẫn tiết sau khi mất Vĩnh Long."], ["Vĩnh Long", "Bị hạ gục, chọn 1 người nhận toàn bộ bài trên tay và trang bị của ông.", "Kinh lược Nam Kỳ, tuẫn tiết sau khi mất Vĩnh Long."]],
	"Nguyễn Tri Phương": [["Giữ Đà Nẵng", "Người dùng Trảm hoặc Cẩm Nang sát thương nhắm Nguyễn Tri Phương phải bỏ thêm 1 lá; không bỏ, lá mất tác dụng.", "Giữ Đà Nẵng và Hà Nội, tuẫn tiết theo thành."], ["Thành Hà Nội", "Sắp bị hạ gục, gây 110 sát thương thường lên kẻ gây sát thương chí tử, 1 lần/trận.", "Giữ Đà Nẵng và Hà Nội, tuẫn tiết theo thành."]],
	"Cao Bá Quát": [["Mỹ Lương", "Giai đoạn ra bài, bỏ 1 lá chọn 1 người bất kỳ phải bỏ 5 lá trên tay hoặc nhận 38 sát thương chuẩn, 2 lần/lượt; đầu lượt 58% rút thêm 1 lá.", "Khởi nghĩa Mỹ Lương; chữ đẹp được khen chữ thánh."], ["Chữ Thánh", "Dùng Cẩm Nang, chọn thêm 1 mục tiêu hợp lệ; lá tác dụng lên cả 2 mục tiêu. Đặc tính: bài khởi đầu +1.", "Khởi nghĩa Mỹ Lương; chữ đẹp được khen chữ thánh."]],
	"Trương Định": [["Bình Tây", "Trảm vào mục tiêu có trang bị gây thêm 112 sát thương; mục tiêu bị Trảm trúng bỏ 2 trang bị.", "Bình Tây Đại Nguyên Soái, kháng Pháp ở Gò Công."], ["Gò Công", "Dưới 75% máu, người chơi tự chia tổng sát thương lính 196 thành 2 đội, mỗi đội chọn 1 mục tiêu riêng; dồn cả 2 đội vào 1 người thì tổng sát thương giảm 37%.", "Bình Tây Đại Nguyên Soái, kháng Pháp ở Gò Công."]],
	"Nguyễn Đình Chiểu": [["Lục Vân Tiên", "Chọn 1 người, Trảm của họ +132 sát thương trong lượt của họ, 1 lần/lượt.", "Soạn Lục Vân Tiên và Văn Tế Nghĩa Sĩ Cần Giuộc."], ["Văn Tế", "Khi 1 người bị hạ gục, chọn tối đa 2 người rút 4 lá; lính của họ vòng sau +40 người.", "Soạn Lục Vân Tiên và Văn Tế Nghĩa Sĩ Cần Giuộc."]],
	"Phạm Bành": [["Văn Thân", "Đầu lượt, chọn tối đa 2 người, mỗi người rút 1 lá; Phạm Bành bỏ 1 lá cho mỗi người đã chọn.", "Văn thân Cần Vương, cùng giữ Ba Đình."], ["Cần Vương", "mỗi 2 vòng 1 lần, khi 1 người bị Trảm hoặc Cẩm Nang sát thương, bỏ 1 lá để người đó rút 2 lá Đỡ từ chồng bài nếu có. Đặc tính: bài khởi đầu −1.", "Văn thân Cần Vương, cùng giữ Ba Đình."]],
	"Hoàng Diệu": [["Tổng Đốc", "Đầu lượt, chọn 1 người bất kỳ giảm 29 sát thương lần đầu bị đánh trong vòng này; Hoàng Diệu nhận 9 binh lính.", "Tổng đốc Hà Nội, tuẫn thành năm 1882."], ["Tuẫn Thành", "Bị hạ gục, chọn 1 người bất kỳ hồi 68 máu và rút 2 lá.", "Tổng đốc Hà Nội, tuẫn thành năm 1882."]],
	"Nguyễn Trường Tộ": [["Điều Trần", "Đầu lượt, xem bài trên tay 1 người tự chọn, mỗi 2 vòng 1 lần.", "Dâng điều trần canh tân đất nước."], ["Canh Tân", "Giai đoạn ra bài, bỏ 1 trang bị của mình để rút 1 lá và hồi 133 máu, 1 lần/lượt.", "Dâng điều trần canh tân đất nước."]],
	"Nguyễn Trung Trực": [["Đốt Tàu", "Giai đoạn ra bài, bỏ 1 lá Đỏ đốt 1 người tự chọn, gây 310 sát thương thường và hủy 2 trang bị của họ, 1 lần/lượt.", "Đốt tàu Pháp trên sông Nhật Tảo."], ["Nhật Tảo", "Trảm trúng, mục tiêu lượt sau không thể dùng trang bị.", "Đốt tàu Pháp trên sông Nhật Tảo."]],
	"Đinh Công Tráng": [["Ba Đình", "Đầu trận nhận 3 hiệu ứng Đồn, đầu mỗi vòng nhận thêm 1 Đồn, tối đa 3; mỗi Đồn giảm 30 sát thương nhận vào, mất 1 Đồn sau mỗi lần giảm.", "Dựng đồn Ba Đình, lũy tre chống Pháp."], ["Lũy Tre", "Người Trảm Đinh Công Tráng khi ông còn Đồn nhận 68 sát thương chuẩn.", "Dựng đồn Ba Đình, lũy tre chống Pháp."]],
}
const NEW_HONG_BANG_10 := {
	"lac_long_quan": {"hero_id": 101, "name": "Lạc Long Quân", "faction": "Hồng Bàng", "hp": 560, "vo": 88, "tri": 85, "chinh": 95, "thong": 98, "skills": [{"id":"bach_viet","name":"Bách Việt","desc":"Giai đoạn ra bài, mỗi 2 vòng 1 lần, bỏ 1 lá: mọi người cùng đội trong khoảng cách 2 làm con cháu Bách Việt tới đầu lượt sau, được +1 Thống tạm thời. Binh lính của họ đánh kẻ vừa gây sát thương cho Lạc Long Quân thì gây thêm 74 sát thương. Lạc Long Quân miễn sát thương Thủy."},{"id":"diet_yeu","name":"Diệt Yêu","desc":"mỗi 2 vòng 1 lần, khi 1 người gây sát thương cho người Bách Việt, Lạc Long Quân có thể bỏ 1 lá để Trảm người đó, không tính khoảng cách, gây thêm 69 sát thương. Đặc tính: bài khởi đầu −1; giới hạn trữ bài −2; mỗi 2 vòng rút bài đầu lượt −1."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tự chọn đúng số người ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Bách Việt.", "quoc_chien": "Không đổi"}},
	"au_co": {"hero_id": 102, "name": "Âu Cơ", "faction": "Hồng Bàng", "hp": 560, "vo": 45, "tri": 90, "chinh": 95, "thong": 80, "skills": [{"id":"tram_trung","name":"Trăm Trứng","desc":"Đầu trận, Âu Cơ nhận 29 Trứng. Khi Âu Cơ hoặc người ít máu nhất cùng đội sắp nhận sát thương chí tử, tiêu số Trứng bằng sát thương để chặn toàn bộ. Cuối mỗi vòng, 9 Trứng nở và rời đi, tích thành Trứng Nở; Trứng tiêu để chặn sát thương không tính vào Trứng Nở. Hết Trứng, Âu Cơ Giác Tỉnh: máu tối đa giảm 100, máu hiện tại vượt mức mới thì hạ xuống bằng mức đó, nhận Mẫu Nghi tới hết trận: đầu lượt hồi máu bằng số Trứng Nở, tối đa 16; binh lính cuối lượt gây thêm sát thương bằng 15% số Trứng Nở, làm tròn xuống."},{"id":"len_nui","name":"Lên Núi","desc":"Giai đoạn ra bài, mỗi 3 vòng 1 lần, bỏ 1 lá để chọn 1 người lên núi cùng Âu Cơ tới đầu lượt sau. Khoảng cách từ người khác tới người đó +1, giới hạn trữ bài của người đó +1. Đặc tính: bài khởi đầu +1."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tự chọn đúng số người ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Bọc Trứng, Lên Núi.", "quoc_chien": "Không đổi"}},
	"hung_vuong": {"hero_id": 103, "name": "Hùng Vương", "faction": "Hồng Bàng", "hp": 560, "vo": 70, "tri": 75, "chinh": 92, "thong": 90, "skills": [{"id":"van_lang","name":"Văn Lang","desc":"Giai đoạn ra bài, mỗi 6 vòng 1 lần, bỏ 1 lá: người ít máu nhất làm dân Văn Lang tới đầu lượt sau. Dân Văn Lang dùng Cẩm Nang, Hùng Vương có thể bỏ 1 lá để lá đó thêm 1 mục tiêu hợp lệ."},{"id":"trong_dong","name":"Trống Đồng","desc":"mỗi 3 vòng 1 lần, khi 1 người dùng Trảm vào dân Văn Lang, Hùng Vương đánh trống đồng, sát thương Trảm đó giảm 5."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tự chọn đúng số người ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Văn Lang.", "quoc_chien": "Không đổi"}},
	"son_tinh": {"hero_id": 104, "name": "Sơn Tinh", "faction": "Hồng Bàng", "hp": 560, "vo": 95, "tri": 70, "chinh": 60, "thong": 85, "skills": [{"id":"dang_nui","name":"Dâng Núi","desc":"1 lần/vòng, khi Sơn Tinh hoặc 1 người tự chọn sắp nhận sát thương, Sơn Tinh có thể bỏ 1 lá để dựng núi chắn đòn, sát thương giảm 17."},{"id":"tan_vien","name":"Tản Viên","desc":"Sơn Tinh miễn sát thương Hỏa."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tự chọn đúng số người ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Dâng Núi.", "quoc_chien": "Không đổi"}},
	"thuy_tinh": {"hero_id": 105, "name": "Thủy Tinh", "faction": "Hồng Bàng", "hp": 560, "vo": 95, "tri": 65, "chinh": 45, "thong": 90, "skills": [{"id":"dang_lu","name":"Dâng Lũ","desc":"Cuối lượt, mỗi 2 vòng 1 lần, có thể bỏ 1 lá để dâng lũ vào 1 người tự chọn trong khoảng cách 2. Người đó nhận 28 sát thương Thủy thường."},{"id":"tranh_hon","name":"Tranh Hôn","desc":"1 lần/vòng, khi 1 người khác hồi máu, Thủy Tinh có thể bỏ 1 lá để tranh phần lễ vật. Người hồi máu bỏ 1 lá trên tay, Thủy Tinh hồi 26 máu. Thủy Tinh miễn sát thương Thủy, gồm phạt Thủy của Giáp Đồng Sơn Ngự Chúng và Cẩm Nang Thủy. Đặc tính: giới hạn trữ bài −2; mỗi 7 vòng rút bài đầu lượt −1."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tranh Hôn chỉ kích hoạt khi người hồi máu thuộc phe địch; Dâng Lũ Không đổi.", "quoc_chien": "Không đổi"}},
	"thanh_giong": {"hero_id": 106, "name": "Thánh Gióng", "faction": "Hồng Bàng", "hp": 384, "vo": 99, "tri": 45, "chinh": 40, "thong": 60, "skills": [{"id":"ngua_sat","name":"Ngựa Sắt","desc":"Lá Đen dùng như Trảm Hỏa. Trảm Hỏa trúng gây thêm 200 sát thương, hồi 160 máu, rút 1 lá (tối đa 3 lần/vòng) và tích 1 dấu Phù Đổng; đủ 9 dấu, Giác Tỉnh: chọn tối đa 2 đồng minh rút 5 lá, hồi 300 máu, gây 260 sát thương Hỏa thường lên mỗi địch, rồi Thánh Gióng rời bàn, bị loại khỏi trận, đội còn lại chơi tiếp."},{"id":"tre_nga","name":"Tre Ngà","desc":"Hết Trảm, bỏ 1 lá bất kỳ dùng như Trảm thường, 1 lần/lượt. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +1."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Không đổi", "quoc_chien": "Không đổi"}},
	"chu_dong_tu": {"hero_id": 107, "name": "Chử Đồng Tử", "faction": "Hồng Bàng", "hp": 560, "vo": 40, "tri": 88, "chinh": 75, "thong": 35, "skills": [{"id":"tien_dung","name":"Tiên Dung","desc":"Bỏ 2 lá cùng màu, hồi 214 máu cho 1 người tự chọn, 1 lần/lượt."},{"id":"gay_non","name":"Gậy Nón","desc":"Bị Trảm, bỏ 1 lá khác màu lá Trảm, giảm 147 sát thương, 2 lần/vòng."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tự chọn đúng số người ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Tiên Dung.", "quoc_chien": "Không đổi"}},
	"mai_an_tiem": {"hero_id": 108, "name": "Mai An Tiêm", "faction": "Hồng Bàng", "hp": 480, "vo": 55, "tri": 80, "chinh": 65, "thong": 40, "skills": [{"id":"dua_hau","name":"Dưa Hấu","desc":"Đầu lượt đặt 1 dấu Dưa. Chọn 1 người ăn dưa hồi 45 máu, bỏ 1 dấu."},{"id":"dao_hoang","name":"Đảo Hoang","desc":"Đủ 4 dấu Dưa, đổi 3 dấu lấy 4 lá."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tự chọn đúng số người ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Dưa Hấu.", "quoc_chien": "Không đổi"}},
	"thach_sanh": {"hero_id": 109, "name": "Thạch Sanh", "faction": "Hồng Bàng", "hp": 460, "vo": 92, "tri": 55, "chinh": 60, "thong": 45, "skills": [{"id":"chan_tinh","name":"Chằn Tinh","desc":"Trảm vào người nhiều máu hơn gây thêm 60 sát thương và rút 1 lá (1 lần/vòng); hạ gục hồi 54 máu."},{"id":"dan_than","name":"Đàn Thần","desc":"Khi Cẩm Nang có mục tiêu được dùng, bỏ 1 lá Cam để Thạch Sanh chọn 1 trong 2: đổi mục tiêu sang 1 người hợp lệ khác, hoặc buộc người dùng bỏ 1 trang bị và Cẩm Nang mất tác dụng, 1 lần/vòng. Đặc tính: bài khởi đầu +1."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tự chọn đúng số người ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Đàn Thần.", "quoc_chien": "Không đổi"}},
	"an_duong_vuong": {"hero_id": 110, "name": "An Dương Vương", "faction": "Hồng Bàng", "hp": 520, "vo": 75, "tri": 78, "chinh": 82, "thong": 88, "skills": [{"id":"co_loa","name":"Cổ Loa","desc":"Giai đoạn ra bài, 1 lần/lượt, chọn 1 người có trang bị vũ khí vào thành Cổ Loa tới đầu lượt sau. Người trong thành giảm 29 sát thương nhận vào, Trảm của họ không bỏ qua khoảng cách."},{"id":"no_than","name":"Nỏ Thần","desc":"1 lần/lượt, An Dương Vương có thể bỏ 1 lá để bắn nỏ thần vào 1 người tự chọn trong khoảng cách 3. Người đó nhận 48 sát thương thường, nếu bỏ 1 trang bị thì chỉ nhận 25."}], "tabs": {"1v1": "Không đổi", "vuong_trieu": "Tự chọn đúng số người ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Cổ Loa.", "quoc_chien": "Không đổi"}},
}


# Lan09 tang-toc24 (Thanh phan 2026-12-31): so sat thuong trong ky nang la
# so goc, khong nhan 2,5 (x2,5 chi cho Vo khi Tram); giam moi sat thuong
# theo Tri con lai = goc x100/(100+Tri); giam phang tru sau giam Tri.
const DAMAGE_RULE_NOTE := "Luật sát thương: Trảm và Cẩm Nang gây sát thương gốc = 2,5 × Võ người gây/dùng (Đại Hồng Thủy 7,5 × Võ người ghim, Khổ Nhục Kế 2,5 × Võ × 70/120); sát thương kỹ năng giữ số phẳng gốc, lính giữ luật cũ. Chịu còn lại = gốc×100/(100+Trí); giảm phẳng trừ sau giảm Trí. Chính: dùng lá có mục tiêu thì so Chính người dùng với mục tiêu, người Chính cao hơn có tỉ lệ chênh lệch Chính % rút 1 lá (mỗi cặp một lần, bằng nhau 0%)."

func damage_rule_note() -> String:
	return DAMAGE_RULE_NOTE

func skill_desc_source_text(hero_name: String) -> String:
	var rows: Array = SKILL_DESC_SOURCE_100.get(hero_name, [])
	var lines: Array[String] = []
	for r in rows:
		if r is Array and r.size() >= 2:
			lines.append("%s: %s" % [str(r[0]), str(r[1])])
	return "\n".join(lines)

func _pool_name_for_hero_id(hero_id: int) -> String:
	for fac in HERO_FACTION_POOL_100:
		for e in HERO_FACTION_POOL_100[fac]:
			if int(e.get("hero_id", 0)) == hero_id:
				return str(e.get("name", ""))
	return str(get_hero(hero_id).get("name", ""))

func get_new_hong_bang_hero(name_or_slug: String) -> Dictionary:
	var key := name_or_slug.strip_edges().to_lower()
	for slug in NEW_HONG_BANG_10:
		var hero: Dictionary = NEW_HONG_BANG_10[slug]
		if key == str(slug) or key == str(hero.get("name", "")).to_lower():
			var out: Dictionary = hero.duplicate(true)
			out["slug"] = str(slug)
			return out
	return {}

func _new_hong_bang_for_hero_id(hero_id: int) -> Dictionary:
	if not hero_dict.has(hero_id):
		return {}
	return get_new_hong_bang_hero(str(hero_dict[hero_id].get("name", "")))

func get_new_hong_bang_skill_tabs(name_or_slug: String) -> Array:
	var hero := get_new_hong_bang_hero(name_or_slug)
	if hero.is_empty():
		return []
	var details: Array[String] = []
	# CT0010 cum08: tab Goc dung text chuan 200 slot, khong dung desc cu Hong Bang 10.
	var _std := skill_desc_source_text(str(hero.get("name", "")))
	if not _std.is_empty():
		details.append(_std)
	else:
		for skill in hero.get("skills", []):
			if skill is Dictionary:
				details.append("%s: %s" % [skill.get("name", "Kỹ năng"), skill.get("desc", "")])
	var tabs_data: Dictionary = hero.get("tabs", {})
	var tabs: Array = []
	for spec in [["goc", "Gốc (2v2)"], ["1v1", "1v1"], ["vuong_trieu", "Vương Triều"], ["quoc_chien", "Quốc Chiến"]]:
		var mode_id: String = str(spec[0])
		var diff: String = "" if mode_id == "goc" else str(tabs_data.get(mode_id, "Không đổi"))
		var text: String = "\n".join(details) if mode_id == "goc" else diff
		tabs.append({"id": mode_id, "label": str(spec[1]), "diff": diff, "text": text, "changed": mode_id != "goc" and diff != "Không đổi"})
	return tabs
# CT0010 cum08: 200 slot chuan mot nguon SKILL_DESC_SOURCE_100 (100 x 2).
# Tra theo ten cho ca tuong pool hero_id=0 (chua co id client, khong bia id).
func get_hero_skills_by_name(hero_name: String) -> Array:
	var _alias2 := {"Trần Hoảng": "Trần Thánh Tông", "Trần Khâm": "Trần Nhân Tông"}
	var _rows: Array = SKILL_DESC_SOURCE_100.get(str(_alias2.get(hero_name.strip_edges(), hero_name.strip_edges())), [])
	var _out: Array = []
	for i in mini(_rows.size(), 2):
		_out.append({"id": "", "slot": i + 1, "name": str(_rows[i][0]), "desc": str(_rows[i][1]), "origin": str(_rows[i][2]) if _rows[i].size() > 2 else ""})
	return _out

func get_hero_skills(hero_id: int) -> Array:
	var _rows: Array = SKILL_DESC_SOURCE_100.get(_pool_name_for_hero_id(hero_id), [])
	if not _rows.is_empty():
		var _base: Array = get_hero(hero_id).get("skills", [])
		var _out: Array = []
		for i in mini(_rows.size(), 2):
			var _id := str(_base[i].get("id", "")) if i < _base.size() and _base[i] is Dictionary else ""
			if hero_id == 101 and _id.is_empty():
				_id = "bach_viet" if i == 0 else "diet_yeu"
			elif hero_id == 102 and _id.is_empty():
				_id = "tram_trung" if i == 0 else "len_nui"
			elif hero_id == 103 and _id.is_empty():
				_id = "van_lang" if i == 0 else "trong_dong"
			elif hero_id == 104 and _id.is_empty():
				_id = "dang_nui" if i == 0 else "tan_vien"
			_out.append({"id": _id, "slot": i + 1, "name": str(_rows[i][0]), "desc": str(_rows[i][1]), "origin": str(_rows[i][2]) if _rows[i].size() > 2 else ""})
		return _out
	var _new_hero := _new_hong_bang_for_hero_id(hero_id)
	if not _new_hero.is_empty():
		return _new_hero.get("skills", []).duplicate(true)
	return get_hero(hero_id).get("skills", []).duplicate(true)

func has_hero_skill(hero_id: int, skill_id: String) -> bool:
	var target = skill_id.to_lower().strip_edges()
	for skill in get_hero_skills(hero_id):
		if skill is Dictionary:
			var s_id = str(skill.get("id", "")).to_lower().strip_edges()
			var s_name = str(skill.get("name", "")).to_lower().strip_edges()
			if s_id == target or s_name == target or s_id.begins_with(target + "_") or target.begins_with(s_id + "_"):
				return true
			if s_id.trim_suffix("_ly_cong_uan").trim_suffix("_ly_phat_ma") == target:
				return true
	return false

func get_skill_summary(hero_id: int) -> String:
	var names: Array[String] = []
	for skill in get_hero_skills(hero_id):
		if skill is Dictionary:
			names.append(str(skill.get("name", "Kỹ năng")))
	return ", ".join(names)


# --- Catalog máy chủ/cache/fallback (catalog_cache_ffa8_v1) ---
func _catalog_clean_modes(raw: Variant) -> Array:
	var out: Array = []
	if raw is Array:
		for mode_value in raw:
			var mode_id: String = str(mode_value).strip_edges().to_lower()
			if mode_id in ["goc", "1v1", "vuong_trieu", "quoc_chien"] and not mode_id in out:
				out.append(mode_id)
	return out

func _catalog_clean_text(raw: Variant, cap: int) -> String:
	var text: String = str(raw if raw != null else "").strip_edges()
	return text.substr(0, cap) if text.length() > cap else text

func apply_server_hero_catalog(data: Dictionary, source: String = "server", fetched_at: int = 0, save_cache: bool = true) -> bool:
	apply_server_features(data)
	if not bool(data.get("ok", false)):
		return false
	var availability_raw: Variant = data.get("heroAvailability", [])
	var tabs_raw: Variant = data.get("heroSkillTabs", [])
	var ky_raw: Variant = data.get("heroKySu", [])
	if not (availability_raw is Array) or not (tabs_raw is Array):
		return false
	var availability: Dictionary = {}
	for entry_value in availability_raw:
		if not (entry_value is Dictionary):
			continue
		var entry: Dictionary = entry_value
		var hero_id: int = int(entry.get("heroId", 0))
		if hero_id < 1 or hero_id > 110:
			continue
		availability[hero_id] = {
			"unfinishedModes": _catalog_clean_modes(entry.get("unfinishedModes", [])),
			"statusSubText": _catalog_clean_text(entry.get("statusSubText", ""), 200),
		}
	var skill_tabs: Dictionary = {}
	for entry_value in tabs_raw:
		if not (entry_value is Dictionary):
			continue
		var entry: Dictionary = entry_value
		var hero_id: int = int(entry.get("heroId", 0))
		var tabs_value: Variant = entry.get("tabs", [])
		if hero_id < 1 or hero_id > 110 or not (tabs_value is Array):
			continue
		var clean_tabs: Array = []
		for tab_value in tabs_value:
			if not (tab_value is Dictionary):
				continue
			var tab: Dictionary = tab_value
			var tab_id: String = str(tab.get("id", "")).strip_edges().to_lower()
			if not tab_id in ["goc", "1v1", "vuong_trieu", "quoc_chien"]:
				continue
			clean_tabs.append({
				"id": tab_id,
				"label": _catalog_clean_text(tab.get("label", tab_id), 40),
				"text": _catalog_clean_text(tab.get("text", ""), 4000),
			})
		if not clean_tabs.is_empty():
			skill_tabs[hero_id] = clean_tabs
	var ky_su: Dictionary = {}
	if ky_raw is Array:
		for entry_value in ky_raw:
			if not (entry_value is Dictionary):
				continue
			var entry: Dictionary = entry_value
			var hero_id: int = int(entry.get("heroId", 0))
			var text: String = _catalog_clean_text(entry.get("kySu", ""), 4000)
			if hero_id >= 1 and hero_id <= 110 and not text.is_empty():
				ky_su[hero_id] = text
	# Catalog cụt/hỏng không được xóa cờ ẩn local: cần phủ gần đủ 100 tướng.
	if availability.size() < 90 or skill_tabs.size() < 90:
		return false
	_catalog_availability = availability
	_catalog_skill_tabs = skill_tabs
	# Ky su dung that theo version: version moi + co van -> merge ap (ke ca 62 muc
	# pool da noi); version trung/cu khong ghi de; version moi ma van rong thi
	# khong tien version de lan fetch sau con ap duoc.
	var incoming_ky_version: String = _normalize_ky_su_version(data.get("kySuVersion", ""))
	var ky_version_changed: bool = not incoming_ky_version.is_empty() and incoming_ky_version != hero_catalog_ky_su_version
	if ky_su.size() >= 90 or (ky_version_changed and not ky_su.is_empty()):
		for ky_id in ky_su.keys():
			_catalog_ky_su[ky_id] = ky_su[ky_id]
		if not incoming_ky_version.is_empty():
			hero_catalog_ky_su_version = incoming_ky_version
	apply_free_week_contract(data, source)
	hero_catalog_source = source if source in ["server", "cache"] else "server"
	hero_catalog_fetched_at = fetched_at if fetched_at > 0 else int(Time.get_unix_time_from_system())
	if save_cache and hero_catalog_source == "server":
		_save_hero_catalog_cache(data)
	hero_catalog_updated.emit(hero_catalog_source)
	return true

func _save_hero_catalog_cache(data: Dictionary) -> void:
	var payload: Dictionary = {
		"ok": true,
		"heroAvailability": data.get("heroAvailability", []),
		"heroSkillTabs": data.get("heroSkillTabs", []),
		"heroKySu": data.get("heroKySu", []),
		"kySuVersion": hero_catalog_ky_su_version,
		"campaignEnabled": feature_enabled("campaign"),
		"features": server_features.duplicate(),
		"freeWeek": data.get("freeWeek", {}),
		"freeWeeklyHeroIds": data.get("freeWeeklyHeroIds", []),
		"serverNowMs": int(data.get("serverNowMs", 0)),
		"fetchedAt": hero_catalog_fetched_at,
	}
	var file: FileAccess = FileAccess.open(HERO_CATALOG_CACHE_PATH, FileAccess.WRITE)
	if file != null:
		file.store_string(JSON.stringify(payload))

func _load_hero_catalog_cache() -> void:
	if not FileAccess.file_exists(HERO_CATALOG_CACHE_PATH):
		return
	var file: FileAccess = FileAccess.open(HERO_CATALOG_CACHE_PATH, FileAccess.READ)
	if file == null:
		return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	if parsed is Dictionary:
		var data: Dictionary = parsed
		apply_server_hero_catalog(data, "cache", int(data.get("fetchedAt", 0)), false)

func hero_catalog_is_fresh() -> bool:
	return hero_catalog_source == "server" and hero_catalog_fetched_at > 0 and int(Time.get_unix_time_from_system()) - hero_catalog_fetched_at < HERO_CATALOG_TTL_SEC

func hero_catalog_cache_is_fresh() -> bool:
	return hero_catalog_source in ["server", "cache"] and hero_catalog_fetched_at > 0 and int(Time.get_unix_time_from_system()) - hero_catalog_fetched_at < HERO_CATALOG_TTL_SEC

# Mô tả skill 4 tab (Bệ hạ chốt 2026-12-27, bảng Lại Bộ bang-skill-4-tab.md):
# Gốc (2v2) đầy đủ; tab khác chỉ phần khác, không khác ghi đúng "Không đổi".
const SKILL_MODE_DIFFS := {
	3: {"1v1": "Uất Khí: không có đồng minh để tự chọn, phải tự chọn người nhận.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Uất Khí."},
	4: {"1v1": "Mở Đất: bỏ điều kiện đồng đội mất máu; phần còn lại Không đổi. An Biên: đầu lượt tự nhận 1 Bãi, lượt đó không dùng Trảm.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Mở Đất, An Biên."},
	10: {"1v1": "Lập Triều: hai chức trống tại triều; mỗi vòng dùng một chức cho chính mình, bỏ 1 lá mỗi lần kích hoạt. Vạn Xuân: lật chức trống giảm sát thương phải bỏ 2 lá.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Lập Triều, Vạn Xuân."},
	13: {"1v1": "Trấn Nam: chỉ bảo vệ chính bạn, không có đồng minh kề bên.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Trấn Nam."},
	29: {"1v1": "Đoạt Trại: Kho Lương không có đồng minh để đưa Lương.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Đoạt Trại."},
	33: {"1v1": "Định Quốc: phần đồng minh hấp hối và đổi thế khi đồng minh sắp nhận sát thương không kích hoạt.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Định Quốc."},
	34: {"1v1": "Định Mưu: Kẻ Tiếm là địch duy nhất, mục tiêu bảo vệ chỉ chính Phạm Hạp; phần còn lại Không đổi.", "vuong_trieu": "Tự chọn tối đa 3 mục tiêu được bảo vệ như ghi trong skill; không tự chọn theo vai ẩn. Áp cho: Định Mưu, Trừ Gian."},
	40: {"1v1": "Phát Chẩn: tự bỏ Đỏ/Cam hồi 1 không nhận Ân. Ngự Chinh: bỏ 1 Ân tự hồi 1; tha địch hấp hối vẫn áp dụng.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Phát Chẩn, Ngự Chinh."},
	43: {"1v1": "Cày Tịch: tự đổi 1 lá tay với Ruộng đầu lượt nhưng lượt đó không Trảm; Nhiếp Triều chuộc chỉ chính Ỷ Lan khi hấp hối.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Cày Tịch, Nhiếp Triều."},
	44: {"vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Đắp Đất, Leo Thành."},
	45: {"1v1": "Áo Chàm: bỏ phần đồng đội dẫn địch vào rừng; Vườn Trống Kho Rừng chỉ tự đeo.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Áo Chàm, Vườn Trống."},
	48: {"1v1": "Khai Triều: hai Quan để trống, mỗi vòng dùng một Quan cho chính mình. Nhường Ngôi: bạn tự làm Tân Vương.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Khai Triều, Nhường Ngôi."},
	50: {"1v1": "Di Ngôn: qua cơn hấp hối thì Di Ngôn đặt lên chính Trần Liễu.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Di Ngôn."},
	54: {"1v1": "Đoạt Sáo: đổi mục tiêu chỉ khi có người hợp lệ khác cùng phe với người có Sáo, không có thì lá mất tác dụng. Tụng Bình: người bạn hồi máu là chính Trần Quang Khải.", "vuong_trieu": "Tự chọn 1 người bạn hồi máu; không tự chọn theo vai ẩn. Áp cho: Tụng Bình."},
	56: {"vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Nát Cam, Cờ Nghĩa."},
	61: {"1v1": "Giẫm Trận: địch khoảng cách 1 không Trảm chính Dã Tượng trừ khi bỏ trang bị.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Giẫm Trận."},
	59: {"1v1": "Đan Sọt: người bạn là chính Phạm Ngũ Lão.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Đan Sọt."},
	5: {"1v1": "Hộ Quốc không kích hoạt; Linh Ứng chỉ khi hồi máu cho chính mình không áp dụng.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Hộ Quốc, Linh Ứng."},
	18: {"1v1": "Tự Chủ: đất tự chủ là chính Khúc Thừa Dụ; An Dân không kích hoạt.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Tự Chủ, An Dân."},
	42: {"1v1": "Can Gián: chỉ áp khi chính Lý Đạo Thành dùng Cẩm Nang gây sát thương.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Can Gián."},
	71: {"1v1": "Nhiếp Chính và Thoái Vị không kích hoạt, vì không có người bạn.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Nhiếp Chính, Thoái Vị."},
	86: {"1v1": "Bình Ngô: người bạn hồi máu là chính Lê Lợi.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Bình Ngô."},
	68: {"1v1": "Thơ Phú: người bạn là chính Trương Hán Siêu.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Thơ Phú."},
	96: {"1v1": "Trấn Quân: bỏ 1 lá tự hồi 1 máu nếu đang mất máu.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Trấn Quân."},
	67: {"1v1": "Truyền Đạo: không kích hoạt, vì không có đồng minh.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Truyền Đạo."},
	75: {"1v1": "Hộ Giá và Trung Nghĩa không kích hoạt, vì không có người bạn.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Hộ Giá, Trung Nghĩa."},
	79: {"1v1": "Hịch Văn: người bạn là chính Trần Ngỗi.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Hịch Văn."},
	80: {"1v1": "Kế Nghiệp: không kích hoạt, vì không có đồng minh bị hạ. Anh Linh: Di Chiếu không có đồng minh nhận.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Kế Nghiệp, Anh Linh."},
	82: {"1v1": "Vây Thành: bỏ phần giảm khoảng cách từ đồng minh; phần còn lại Không đổi.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Vây Thành."},
	83: {"1v1": "Giấu Tin: lá úp không phải Đỏ thì nhận lại vào tay.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Giấu Tin."},
	88: {"1v1": "Liều Thân và Áo Bào không kích hoạt, vì không có người bạn.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Liều Thân, Áo Bào."},
	90: {"1v1": "Phục Binh: chỉ che chính Lưu Nhân Chú.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Phục Binh."},
	91: {"1v1": "Đoạt Cờ: trang bị lấy được đưa cho chính Đinh Liệt.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Đoạt Cờ."},
	94: {"vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Mật Vũ, Ẩn Thân."},
	95: {"vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Dạ Vũ."},
	97: {"vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Du Kích, Rút Lui."},
	99: {"1v1": "Nghĩa Binh không kích hoạt; Phá Vây: người bạn là chính Lê Khôi.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Nghĩa Binh, Phá Vây."},
	100: {"1v1": "Hộ Tống và Mở Đường không kích hoạt, vì không có người bạn.", "vuong_trieu": "Tự chọn đúng số người ghi trong skill (một đồng minh/người bạn = chọn 1 người; tối đa 2 người bạn = chọn tối đa 2 người); không tự chọn theo vai ẩn. Áp cho: Hộ Tống, Mở Đường."},
}

func get_skill_mode_tabs(hero_id: int) -> Array:
	var _new_hero := _new_hong_bang_for_hero_id(hero_id)
	if not _new_hero.is_empty():
		return get_new_hong_bang_skill_tabs(str(_new_hero.get("slug", "")))
	var hero_diffs: Dictionary = SKILL_MODE_DIFFS.get(hero_id, {})
	var local_unfinished: Array = HERO_UNAVAILABLE_MODES.get(hero_id, [])
	var server_tabs: Array = [] if not local_unfinished.is_empty() else (_catalog_skill_tabs.get(hero_id, []) if _catalog_skill_tabs.get(hero_id, []) is Array else [])
	var tabs: Array = []
	for spec in [["goc", "Gốc (2v2)"], ["1v1", "1v1"], ["vuong_trieu", "Vương Triều"], ["quoc_chien", "Quốc Chiến"]]:
		var mode_id: String = str(spec[0])
		var diff: String = ""
		var text: String = ""
		for tab_value in server_tabs:
			if tab_value is Dictionary and str(tab_value.get("id", "")) == mode_id:
				text = str(tab_value.get("text", ""))
		if mode_id == "goc":
			text = get_skill_details(hero_id)
		else:
			var local_diff: String = str(hero_diffs.get(mode_id, "Không đổi"))
			diff = local_diff if mode_id == "vuong_trieu" and local_diff != "Không đổi" else (text if not text.is_empty() else local_diff)
		tabs.append({"id": mode_id, "label": str(spec[1]), "diff": diff, "text": text if mode_id == "goc" else diff, "changed": mode_id != "goc" and diff != "Không đổi"})
	return tabs

# Ký sử 100 tướng (Bệ hạ chốt 2026-12-27): thời đại, thân phận, công trạng, di sản.
const HERO_KY_SU := {
	1: "Cao Lỗ sống vào thời Âu Lạc, dưới triều An Dương Vương, là vị tướng gắn liền với truyền thuyết chế tạo nỏ thần giữ thành Cổ Loa. Truyền thuyết kể ông dùng móng rùa làm lẫy nỏ, giúp quân Âu Lạc nhiều lần đẩy lui Triệu Đà. Khi Trọng Thủy đến ở rể và dò được bí mật, nỏ thần bị đánh tráo, Cổ Loa thất thủ. Sử liệu về thân thế và kết cục của ông rất ít, phần lớn câu chuyện thuộc về truyền thuyết dân gian. Di sản của Cao Lỗ là hình tượng người thợ, vị tướng tài trí bảo vệ kinh đô.",
	2: "Đào Hãn được thần tích địa phương nhớ là nội hầu, vị tướng dưới thời An Dương Vương ở nước Âu Lạc. Truyền thuyết kể ông quê Hương Canh, lấy vợ ở Chiêm Trạch, giỏi binh pháp, được nhà vua tin cậy và cùng hai con trai ra trận chống Triệu Đà. Khi Trọng Thủy sang ở rể dò bí mật quân sự, ông can ngăn không được nên lui về quê. Sau khi Cổ Loa thất thủ, ông từ chối ra làm quan cho Triệu Đà và cùng các con hy sinh. Dân làng lập đền thờ, tôn ông là thành hoàng.",
	3: "Thi Sách sống vào thế kỷ I, thời Bắc thuộc nhà Đông Hán, là hào trưởng huyện Chu Diên và chồng của Trưng Trắc. Sử liệu ghi ông bị thái thú Tô Định hãm hại, biến cố ấy cùng ách đô hộ tàn bạo đã thúc đẩy Hai Bà Trưng phất cờ khởi nghĩa năm 40. Cuộc khởi nghĩa nhanh chóng lan rộng, giành lại nhiều thành trì và lập chính quyền tự chủ trong thời gian ngắn. Thi Sách mất trước khi nghĩa quân thắng lợi, nhưng tên tuổi ông gắn với khởi đầu cuộc vùng dậy của Hai Bà Trưng.",
	4: "Lê Chân là nữ tướng thời Hai Bà Trưng vào thế kỷ I, gắn với vùng An Biên ven biển phía đông. Thần tích kể bà giỏi võ nghệ, rời quê sau khi gia đình bị quan lại nhà Hán hãm hại, đến An Biên khai khẩn đất hoang, lập trang ấp, tích lương và chiêu mộ nghĩa binh. Khi Hai Bà Trưng khởi nghĩa năm 40, bà đem quân hưởng ứng, lập nhiều công trạng và được giao trấn giữ vùng biển. Bà mất trong cuộc kháng chiến chống Mã Viện. Hải Phòng ngày nay thờ bà như người khai phá An Biên.",
	5: "Thánh Thiên là nữ tướng trong truyền thuyết về cuộc khởi nghĩa Hai Bà Trưng ở thế kỷ I. Thần tích kể bà mồ côi sớm, có chí khí và giỏi võ nghệ, được dân địa phương tôn làm Nàng Chủ, rồi tập hợp nghĩa sĩ chống ách đô hộ Đông Hán. Khi Hai Bà Trưng phất cờ năm 40, bà đem lực lượng hưởng ứng và được trọng dụng, phong làm Thánh Thiên công chúa theo truyền thuyết. Khi Mã Viện đem quân đàn áp, bà chiến đấu quyết liệt và hy sinh. Đền Ngọc Lâm thờ bà, lưu giữ ký ức về nữ tướng triều Trưng.",
	6: "Vũ Thị Thục, thường được biết đến với danh hiệu Bát Nạn, là nữ tướng thời Hai Bà Trưng vào thế kỷ I. Truyền thuyết kể bà quê vùng Phượng Lâu, giỏi võ nghệ, dựng cờ khởi nghĩa ở Tiên La và đem quân hưởng ứng Hai Bà Trưng năm 40. Bà được giao chỉ huy đạo quân tiên phong, lập công trong cuộc chiến chống quân Đông Hán và được phong tước hiệu theo thần tích. Khi Mã Viện đàn áp, bà hy sinh cùng nhiều tướng lĩnh triều Trưng. Đền thờ ở Tiên La và Phượng Lâu ghi nhớ công lao của bà.",
	7: "Nàng Nội là nữ tướng vùng Bạch Hạc trong truyền thuyết về khởi nghĩa Hai Bà Trưng ở thế kỷ I. Thần tích kể bà tập hợp nghĩa binh ở nơi sông nước giao nhau, luyện quân, tích lương và hưởng ứng Hai Bà Trưng khi cuộc khởi nghĩa bùng nổ năm 40. Sau thắng lợi ban đầu, bà được phong tước hiệu gắn với Bạch Hạc và giao nhiệm vụ trấn giữ vùng này theo truyền thuyết địa phương. Khi quân Mã Viện tiến đánh, bà cùng nghĩa quân kháng cự rồi hy sinh. Việt Trì ngày nay có đền thờ tưởng nhớ bà.",
	8: "Triệu Quốc Đạt sống vào thế kỷ III, thời Bắc thuộc nhà Đông Ngô, là hào trưởng ở Cửu Chân và anh trai của Triệu Thị Trinh. Sử liệu ghi ông cùng em gái dựng cờ khởi nghĩa năm 248 chống ách đô hộ, thu hút nhiều người tham gia vì chính quyền cai trị hà khắc. Cuộc khởi nghĩa gây cho quân Ngô nhiều khó khăn nhưng cuối cùng bị đàn áp bởi lực lượng đông hơn. Triệu Quốc Đạt mất trong biến cố ấy, còn em gái ông tiếp tục chiến đấu. Tên tuổi hai anh em gắn liền với tinh thần bất khuất ở Cửu Chân.",
	9: "Triệu Thị Trinh, tức Bà Triệu, sống vào thế kỷ III, là nữ thủ lĩnh khởi nghĩa ở Cửu Chân chống nhà Đông Ngô năm 248. Sử liệu ghi bà cùng anh trai Triệu Quốc Đạt tập hợp nghĩa quân, nhiều lần giao chiến với quân đô hộ và khiến đối phương e sợ. Truyền thuyết tô đậm hình ảnh bà cưỡi voi, mặc áo giáp vàng, nói câu chí khí về việc không chịu làm tì thiếp cho người. Cuộc khởi nghĩa cuối cùng bị đàn áp, bà mất ở vùng núi Tùng. Bà được thờ phụng rộng rãi như biểu tượng lòng yêu nước.",
	10: "Lý Bí, còn đọc là Lý Bôn, sống vào thế kỷ VI, xuất thân hào trưởng, từng làm quan nhỏ dưới nhà Lương rồi bỏ về quê vì bất bình với ách đô hộ. Ông liên kết hào kiệt các châu, khởi nghĩa năm 541, đánh đuổi quân Lương và chống quân Lâm Ấp ở phía nam. Năm 544, ông xưng Nam Việt Đế, đặt quốc hiệu Vạn Xuân, niên hiệu Thiên Đức, lập triều đình riêng. Sau đó quân Lương phản công, ông lui về vùng núi và mất năm 548. Ông mở đầu nhà Tiền Lý, khẳng định khát vọng độc lập.",
	11: "Triệu Túc sống vào thế kỷ VI, là tù trưởng ở Chu Diên và cha của Triệu Quang Phục. Sử liệu ghi ông sớm đem quân theo Lý Bí khi cuộc khởi nghĩa chống nhà Lương bùng nổ, góp phần mở rộng lực lượng nghĩa quân. Khi Lý Bí lập nước Vạn Xuân năm 544, Triệu Túc được cử làm thái phó, đứng vào hàng trọng thần của triều đình mới. Năm 546, khi quân Lương phản công và thành Gia Ninh thất thủ, ông tử trận cùng tướng Phạm Tu. Con trai ông tiếp tục kháng chiến, nối giữ ngọn cờ Vạn Xuân.",
	12: "Tinh Thiều sống vào thế kỷ VI, là người giỏi văn chương dưới thời Bắc thuộc nhà Lương. Sử liệu kể ông từng đến kinh đô nhà Lương cầu quan nhưng chỉ được giao chức gác cổng vì dòng họ không hiển đạt, nên bỏ về quê. Ông theo Lý Bí mưu việc khởi nghĩa, góp sức liên kết hào kiệt và xây dựng chính quyền mới. Khi nước Vạn Xuân thành lập năm 544, Tinh Thiều đứng đầu ban văn trong triều đình. Sử liệu không ghi rõ kết cục của ông, nhưng tên tuổi gắn với lớp kẻ sĩ bất bình trước ách đô hộ.",
	13: "Phạm Tu sống vào thế kỷ VI, là võ tướng cao tuổi phò tá Lý Bí trong cuộc khởi nghĩa chống nhà Lương. Sử liệu ghi ông chỉ huy quân đánh lui cuộc xâm lấn của Lâm Ấp ở phía nam, bảo vệ thành quả ban đầu của nghĩa quân. Khi Lý Bí lập nước Vạn Xuân năm 544, Phạm Tu đứng đầu ban võ, là trụ cột quân sự của triều đình. Năm 546, quân Lương phản công, thành Gia Ninh thất thủ và ông tử trận. Tên tuổi Phạm Tu được nhớ như vị lão tướng tận trung với nước Vạn Xuân.",
	14: "Triệu Quang Phục sống vào thế kỷ VI, là con trai thái phó Triệu Túc và tướng lĩnh của nước Vạn Xuân. Sau khi Lý Bí mất, ông tiếp tục kháng chiến chống quân Lương, lui về đầm Dạ Trạch, dùng lối đánh du kích làm đối phương hao tổn. Truyền thuyết gắn ông với móng rồng thần giúp chế tạo mũ trụ và giành thắng lợi. Khi quân Lương rút lui, ông xưng Triệu Việt Vương, khôi phục chính quyền Vạn Xuân. Về sau ông thua Lý Phật Tử và mất trong biến loạn. Ông là biểu tượng kháng chiến bền bỉ nơi đầm lầy.",
	15: "Phùng Hưng sống vào thế kỷ VIII, là hào trưởng ở Đường Lâm dưới thời Bắc thuộc nhà Đường. Sử liệu ghi ông cùng em trai Phùng Hải tập hợp lực lượng, khởi nghĩa chống chính quyền đô hộ và chiếm phủ thành, tự chủ một thời gian. Nhân dân tôn ông là Bố Cái Đại Vương, thể hiện lòng kính trọng đối với người đứng đầu cuộc vùng dậy. Sau khi ông mất, con trai Phùng An lên thay nhưng không giữ được thế lực, phải quy phục nhà Đường. Phùng Hưng được thờ phụng như vị anh hùng mở đầu truyền thống tự chủ Đường Lâm.",
	16: "Phùng Hải sống vào thế kỷ VIII, là em trai của Phùng Hưng và hào trưởng vùng Đường Lâm thời Bắc thuộc nhà Đường. Sử liệu ghi ông sát cánh cùng anh tập hợp dân chúng, xây dựng lực lượng và khởi nghĩa chống chính quyền đô hộ. Nhờ sự phối hợp của hai anh em, nghĩa quân chiếm được phủ thành và giữ quyền tự chủ trong một thời gian. Sau khi Phùng Hưng mất, thế lực họ Phùng suy yếu rồi tan rã trước sức ép của nhà Đường. Phùng Hải được nhớ như người đồng hành trung thành trong cuộc khởi nghĩa Đường Lâm.",
	17: "Mai Thúc Loan sống vào cuối thế kỷ VII, đầu thế kỷ VIII, xuất thân nghèo ở Hoan Châu dưới thời Bắc thuộc nhà Đường. Sử liệu ghi ông tập hợp dân phu và nhân dân địa phương khởi nghĩa năm 722 chống ách cai trị hà khắc, chiếm thành, xưng Mai Hắc Đế và xây dựng chính quyền tự chủ. Cuộc khởi nghĩa lan rộng, liên kết với một số thế lực bên ngoài, khiến nhà Đường phải đem quân lớn đàn áp. Ông bị đánh bại và mất sau đó. Mai Thúc Loan được thờ phụng ở Nghệ An như vị vua khởi nghĩa.",
	18: "Khúc Thừa Dụ sống vào cuối thế kỷ IX, đầu thế kỷ X, là hào trưởng ở Hồng Châu dưới thời Bắc thuộc nhà Đường. Năm 905, khi chính quyền đô hộ suy yếu, ông chiếm phủ thành Đại La, tự xưng Tiết độ sứ và nắm quyền cai trị Giao Châu. Nhà Đường buộc phải công nhận địa vị ấy trên danh nghĩa, mở ra thời kỳ tự chủ của họ Khúc. Ông giữ chính quyền ổn định, truyền quyền cho con trai Khúc Hạo. Khúc Thừa Dụ đặt nền móng quan trọng cho nền độc lập lâu dài của người Việt.",
	19: "Khúc Hạo sống vào đầu thế kỷ X, là con trai Khúc Thừa Dụ và người kế tục quyền cai trị Giao Châu. Sử liệu ghi ông tiến hành nhiều cải cách: chia lại đơn vị hành chính, đặt chức quan địa phương, sửa thuế khóa và lập giáp xã để quản lý dân chúng. Những việc ấy giúp chính quyền tự chủ vận hành chặt chẽ hơn, giảm bớt lệ thuộc vào mô hình cũ của nhà Đường. Sau khi ông mất, con trai Khúc Thừa Mỹ lên thay nhưng bị nhà Nam Hán bắt giữ. Khúc Hạo được nhớ như nhà cải cách hành chính buổi đầu tự chủ.",
	20: "Dương Đình Nghệ sống vào đầu thế kỷ X, là hào trưởng ở Ái Châu trong thời kỳ tự chủ sau họ Khúc. Năm 931, ông đem quân đánh đuổi quân Nam Hán, giành lại quyền cai trị Giao Châu và tự xưng Tiết độ sứ. Ông xây dựng lực lượng, trọng dụng nhiều tướng lĩnh, trong đó có Ngô Quyền là con rể. Năm 937, ông bị thuộc tướng Kiều Công Tiễn hãm hại, gây biến loạn lớn. Cái mất của Dương Đình Nghệ dẫn đến việc Ngô Quyền đem quân báo thù, mở đường cho chiến thắng Bạch Đằng năm sau.",
	21: "Kiều Công Tiễn sống vào đầu thế kỷ X, là thuộc tướng của Dương Đình Nghệ trong thời kỳ Giao Châu tự chủ. Sử liệu ghi năm 937, ông hãm hại Dương Đình Nghệ để đoạt quyền, rồi cầu viện nhà Nam Hán khi bị Ngô Quyền đem quân hỏi tội. Hành động ấy khiến nhiều người bất bình và tạo cớ cho quân Nam Hán tiến sang xâm lược. Ngô Quyền đánh bại Kiều Công Tiễn trước khi đối đầu với viện binh phương bắc trên sông Bạch Đằng. Tên tuổi ông gắn với biến loạn làm rung chuyển chính quyền tự chủ non trẻ.",
	22: "Ngô Quyền sống vào đầu thế kỷ X, xuất thân hào trưởng Đường Lâm, là tướng lĩnh và con rể của Dương Đình Nghệ. Sau khi Dương Đình Nghệ bị hãm hại, ông đem quân đánh Kiều Công Tiễn, rồi chuẩn bị trận địa cọc ngầm trên sông Bạch Đằng. Năm 938, ông đánh tan quân Nam Hán, chấm dứt thời kỳ Bắc thuộc kéo dài hơn một nghìn năm. Ông xưng vương, đóng đô ở Cổ Loa, lập nhà Ngô. Ông mất năm 944 khi chính quyền còn non trẻ. Ngô Quyền được tôn là vị vua mở đầu thời kỳ độc lập.",
	23: "Dương Tam Kha sống vào thế kỷ X, là con trai Dương Đình Nghệ và em vợ của Ngô Quyền. Sau khi Ngô Quyền mất năm 944, ông đoạt ngôi của cháu là Ngô Xương Ngập, tự xưng Bình Vương và nắm quyền triều đình nhà Ngô. Việc cướp ngôi gây bất bình trong hoàng tộc và các tướng lĩnh. Năm 950, Ngô Xương Văn đem quân đánh bại, phế truất ông nhưng không xử nặng, cho về làm dân thường. Dương Tam Kha mất sau đó trong lặng lẽ. Tên tuổi ông gắn với biến cố tranh quyền đầu nhà Ngô.",
	24: "Ngô Xương Ngập sống vào thế kỷ X, là con trai trưởng của Ngô Quyền và người được dự định kế vị nhà Ngô. Năm 944, sau khi cha mất, ông bị cậu là Dương Tam Kha đoạt ngôi nên phải lánh nạn, ẩn mình chờ thời cơ. Năm 950, em trai Ngô Xương Văn lật đổ Dương Tam Kha, đón ông về cùng trị vì, gọi là Hậu Ngô Vương. Hai anh em cố gắng giữ triều đình nhưng quyền lực ngày càng suy yếu, các hào trưởng địa phương dần cát cứ. Ông mất năm 954, nhà Ngô tiếp tục rối ren.",
	25: "Ngô Xương Văn sống vào thế kỷ X, là con trai Ngô Quyền, xưng Nam Tấn Vương trong thời nhà Ngô. Năm 950, ông đem quân lật đổ Dương Tam Kha, khôi phục ngôi vị cho anh trai Ngô Xương Ngập và cùng anh trị vì. Sau khi anh mất, ông tiếp tục nắm quyền nhưng không ngăn được tình trạng cát cứ của các sứ quân ở địa phương. Năm 965, ông đem quân đánh dẹp một thế lực cát cứ ở Đường Lâm và tử trận. Cái mất của ông khiến nhà Ngô sụp đổ, đất nước bước vào loạn mười hai sứ quân.",
	26: "Đỗ Cảnh Thạc là một trong mười hai sứ quân thời loạn cuối thế kỷ X, giữ vùng Đỗ Động Giang, nay thuộc khu vực Thanh Oai, Hà Nội. Ông xây dựng lực lượng riêng, chống lại Đinh Bộ Lĩnh trong quá trình thống nhất đất nước. Sử liệu về thân thế và kết cục của ông còn ít; truyện dân gian thường nhấn mạnh tài dùng binh và sự kiên cường giữ đất. Sau khi thế lực Đỗ Động bị xóa bỏ, vùng này nhập vào nhà nước Đại Cồ Việt. Tên ông còn được thờ phụng tại địa phương như một vị sứ quân thời phân tranh.",
	27: "Kiều Thuận là một trong mười hai sứ quân thế kỷ X, giữ vùng Hồi Hồ, nay thuộc khu vực Cẩm Khê, Phú Thọ. Trong thời nhà Ngô suy yếu, ông cát cứ một phương và từng đối đầu với Đinh Bộ Lĩnh khi vị này tiến hành dẹp loạn. Sử sách ghi chép về ông khá ngắn, không rõ năm sinh, năm mất và chức tước cụ thể. Khi Đinh Bộ Lĩnh thống nhất giang sơn, thế lực Hồi Hồ chấm dứt. Kiều Thuận được nhớ đến chủ yếu như một sứ quân vùng trung du, phản ánh tình trạng phân quyền trước khi Đại Cồ Việt ra đời.",
	28: "Nguyễn Siêu là một trong mười hai sứ quân thế kỷ X, giữ vùng Tây Phù Liệt, nay thuộc khu vực Thanh Trì, Hà Nội. Ông được truyền tụng là người có sức khỏe và tài cầm quân, từng là đối thủ đáng gờm của Đinh Bộ Lĩnh. Tuy nhiên, phần lớn chi tiết về võ nghệ của ông thuộc về truyền thuyết dân gian, sử liệu chính thống còn lại rất ít. Sau nhiều trận giao tranh, thế lực Tây Phù Liệt bị đánh bại, góp phần mở đường cho việc thống nhất đất nước. Tên ông gắn với ký ức về thời loạn mười hai sứ quân.",
	29: "Lã Đường là một trong mười hai sứ quân thế kỷ X, giữ vùng Tế Giang, nay thuộc khu vực Văn Giang, Hưng Yên. Ông cát cứ ven sông Hồng trong lúc triều đình nhà Ngô mất khả năng kiểm soát các địa phương. Khi Đinh Bộ Lĩnh mở rộng thế lực từ Hoa Lư, Lã Đường trở thành một trong những đối thủ phải đối phó. Sử liệu về đời ông còn sơ lược, không nên suy diễn thêm về chức tước hay kết cục chi tiết. Sau khi bị khuất phục, vùng Tế Giang thuộc về nhà nước thống nhất Đại Cồ Việt.",
	30: "Đinh Bộ Lĩnh xuất thân ở Hoa Lư, Ninh Bình, lớn lên trong thời loạn mười hai sứ quân thế kỷ X. Truyền thuyết kể ông từng lấy bông lau làm cờ tập trận cùng bạn chăn trâu; sử liệu ghi nhận ông liên kết, chiêu dụ và đánh bại các sứ quân, thống nhất đất nước năm 968. Ông lên ngôi hoàng đế, đặt quốc hiệu Đại Cồ Việt, đóng đô Hoa Lư và xây dựng triều đình trung ương. Năm 979, ông cùng con trưởng Đinh Liễn bị Đỗ Thích ám sát. Di sản lớn nhất của ông là khôi phục một nhà nước độc lập, thống nhất.",
	31: "Đinh Liễn là con trưởng của Đinh Tiên Hoàng, sống vào thế kỷ X và được phong Nam Việt Vương. Ông theo cha dẹp loạn mười hai sứ quân, góp phần lập nên nhà nước Đại Cồ Việt. Về sau, việc Đinh Tiên Hoàng lập con nhỏ Hạng Lang làm thái tử khiến Đinh Liễn bất mãn; sử sách ghi ông đã giết em để tranh quyền kế vị. Năm 979, Đinh Liễn cùng cha bị Đỗ Thích ám sát trong cung, khiến triều Đinh rơi vào khủng hoảng. Cuộc đời ông là bài học sớm về tranh chấp kế vị trong các triều đại Việt Nam.",
	32: "Đinh Điền là công thần nhà Đinh thế kỷ X, từng theo Đinh Bộ Lĩnh dẹp loạn và thống nhất đất nước. Sau khi Đại Cồ Việt thành lập, ông giữ vị trí quan trọng trong triều đình Hoa Lư. Năm 979, sau khi Đinh Tiên Hoàng và Đinh Liễn bị ám sát, Đinh Điền cùng Nguyễn Bặc, Phạm Hạp chống việc Lê Hoàn nắm quyền và tiến tới đoạt ngôi. Cuộc chống đối thất bại, ông bị giết trong biến cố chuyển giao quyền lực. Ông được nhớ như một trung thần nhà Đinh, dù sử liệu chi tiết về thân thế còn hạn chế.",
	33: "Nguyễn Bặc là bạn thuở nhỏ và công thần thân tín của Đinh Bộ Lĩnh, sống vào thế kỷ X. Ông tham gia dẹp loạn mười hai sứ quân, được phong Định Quốc Công và giữ vai trò lớn trong triều đình Đại Cồ Việt. Sau biến cố năm 979, khi Lê Hoàn dần nắm toàn bộ quyền lực, Nguyễn Bặc cùng Đinh Điền, Phạm Hạp khởi binh chống lại vì muốn bảo vệ nhà Đinh. Việc không thành, ông bị giết. Truyền thuyết cờ lau thời thơ ấu gắn tên ông với Đinh Bộ Lĩnh, còn sử liệu ghi nhận ông là trụ cột buổi đầu thống nhất.",
	34: "Phạm Hạp là công thần nhà Đinh thế kỷ X, từng theo Đinh Bộ Lĩnh trong quá trình dẹp loạn mười hai sứ quân và xây dựng nhà nước Đại Cồ Việt. Ông giữ chức vụ quan trọng ở triều đình Hoa Lư, tuy sử liệu còn lại về thân thế khá ít. Năm 979, sau khi Đinh Tiên Hoàng bị ám sát, Phạm Hạp cùng Nguyễn Bặc và Đinh Điền chống Lê Hoàn vì lo ngại quyền lực rơi khỏi tay họ Đinh. Cuộc khởi binh thất bại và ông bị giết. Tên ông được ghi nhớ trong nhóm trung thần cuối triều Đinh.",
	35: "Lê Hoàn là danh tướng cuối thế kỷ X, từng giữ chức Thập đạo tướng quân dưới triều Đinh. Sau biến cố năm 979, ông nắm quyền nhiếp chính rồi lên ngôi năm 980, lập nhà Tiền Lê. Khi quân Tống xâm lược, ông trực tiếp chỉ huy kháng chiến, giành thắng lợi năm 981 ở vùng Bạch Đằng và Chi Lăng, giữ vững độc lập. Ông cũng nhiều lần đánh Chiêm Thành và củng cố chính quyền trung ương. Lê Hoàn mất năm 1005, sau đó các con tranh ngôi gây rối loạn. Ông được đánh giá là vị vua sáng lập có tài quân sự nổi bật.",
	36: "Dương Vân Nga là hoàng hậu của Đinh Tiên Hoàng, rồi trở thành hoàng hậu của Lê Hoàn, sống vào cuối thế kỷ X. Sau khi Đinh Tiên Hoàng bị ám sát và vua nhỏ Đinh Toàn lên ngôi, bà cùng triều thần giao quyền cho Lê Hoàn trước nguy cơ quân Tống xâm lược. Truyền thuyết thường kể chuyện bà khoác áo bào cho Lê Hoàn; sử liệu cho thấy đây là một bước chuyển giao quyền lực quan trọng và gây nhiều tranh luận. Bà mất năm 1000. Hình tượng Dương Vân Nga gắn với quyết định đặt vận nước lên trên ngôi vị họ Đinh.",
	37: "Lê Long Đĩnh là con của Lê Hoàn, lên ngôi vua nhà Tiền Lê đầu thế kỷ XI sau cuộc tranh giành quyền lực giữa các hoàng tử. Sử sách ghi ông ham hưởng lạc, cai trị hà khắc và có nhiều hành vi tàn bạo, nên còn bị gọi là Ngọa Triều vì bệnh tật khiến phải nằm khi tiếp triều thần. Dưới thời ông, triều đình suy yếu, lòng người ly tán. Ông mất năm 1009 khi còn trẻ, con còn nhỏ, tạo điều kiện cho Lý Công Uẩn lên ngôi. Lê Long Đĩnh thường được xem là vị vua cuối cùng làm nhà Tiền Lê sụp đổ.",
	38: "Đào Cam Mộc là đại thần cuối triều Tiền Lê, sống vào cuối thế kỷ X và đầu thế kỷ XI. Ông được sử sách ghi nhận là người có uy tín trong triều, sớm nhận thấy Lý Công Uẩn có tài đức và thiên hạ hướng về. Khi Lê Long Đĩnh mất năm 1009, Đào Cam Mộc cùng nhiều quan lại ủng hộ Lý Công Uẩn lên ngôi, giúp việc chuyển giao từ Tiền Lê sang nhà Lý diễn ra tương đối êm thấm, tránh nội chiến. Sau đó ông tiếp tục phục vụ triều Lý. Di sản của ông nằm ở vai trò cầu nối trong biến cố đổi triều.",
	39: "Lý Công Uẩn, tức Lý Thái Tổ, xuất thân từ vùng Cổ Pháp, nay thuộc Bắc Ninh, từng là quan thân vệ dưới triều Tiền Lê. Năm 1009, sau khi Lê Long Đĩnh mất, ông được triều thần tôn lên ngôi, lập nhà Lý. Năm 1010, ông ban Chiếu dời đô, chuyển kinh đô từ Hoa Lư về Thăng Long, mở ra thời kỳ phát triển lâu dài của Hà Nội. Ông chú trọng ổn định chính quyền, giảm nhẹ hình phạt và củng cố quốc gia. Lý Công Uẩn mất năm 1028, để lại nền móng vững chắc cho triều Lý kéo dài hơn hai thế kỷ.",
	40: "Lý Phật Mã, tức Lý Thái Tông, là con trưởng của Lý Thái Tổ, trị vì nhà Lý trong thế kỷ XI. Ngay sau khi lên ngôi, ông dẹp loạn ba vương tranh quyền, giữ vững triều đình Thăng Long. Ông cho biên soạn bộ luật Hình thư, tổ chức hành chính và nhiều lần thân chinh đánh Chiêm Thành, nổi bật là chiến thắng năm 1044 bắt được vua Chiêm Sạ Đẩu. Ông cũng chú ý việc nông nghiệp, đê điều và đời sống dân chúng. Lý Phật Mã mất năm 1054. Triều đại của ông đánh dấu nhà Lý bước vào thời kỳ ổn định, hùng mạnh.",
	41: "Lý Nhật Tôn, tức Lý Thánh Tông, trị vì Đại Việt vào giữa thế kỷ XI. Năm 1054, ông đổi quốc hiệu Đại Cồ Việt thành Đại Việt, khẳng định vị thế quốc gia. Ông tổ chức quân đội, xây dựng Văn Miếu, khuyến khích học tập và Phật giáo, đồng thời mở mang bờ cõi phía nam. Năm 1069, ông thân chinh đánh Chiêm Thành, bắt vua Chế Củ; sau hòa ước, Đại Việt nhận thêm ba châu Bố Chính, Địa Lý và Ma Linh. Lý Nhật Tôn mất năm 1072. Ông được đánh giá là vị vua văn võ song toàn của triều Lý.",
	42: "Lý Đạo Thành là đại thần nhà Lý thế kỷ XI, từng giữ chức thái sư và phụ chính khi Lý Nhân Tông còn nhỏ. Ông nổi tiếng thanh liêm, thẳng thắn, dám can gián triều đình và được nhiều quan lại kính trọng. Trong quan hệ với nguyên phi Ỷ Lan, ông từng bị gièm pha, bị điều ra trấn Nghệ An rồi được triệu hồi khi triều đình cần người tài. Sử liệu ghi ông mất năm 1081. Lý Đạo Thành được nhớ như mẫu quan văn cương trực thời Lý, đặt việc nước trên danh lợi cá nhân và góp phần giữ ổn định triều chính.",
	43: "Ỷ Lan là nguyên phi của Lý Thánh Tông, mẹ của Lý Nhân Tông, sống vào thế kỷ XI và đầu thế kỷ XII. Bà hai lần nhiếp chính khi vua còn nhỏ hoặc đi vắng, điều hành triều đình, khuyến khích nông nghiệp, chuộc những cô gái nghèo bị bán và giảm nhẹ một số hình phạt. Tuy nhiên, sử sách cũng ghi bà liên quan đến việc thái hậu Thượng Dương bị bức tử sau khi Lý Thánh Tông mất, khiến đánh giá về bà còn nhiều tranh luận. Ỷ Lan mất năm 1117. Bà là một trong những phụ nữ quyền lực nhất lịch sử phong kiến Việt Nam.",
	44: "Tông Đản là tướng nhà Lý thế kỷ XI, được biết đến trong cuộc kháng chiến chống quân Tống xâm lược năm 1075–1077. Ông hoạt động ở vùng biên giới phía bắc, đặc biệt khu vực Quảng Nguyên, phối hợp với các lực lượng địa phương ngăn bước tiến của quân Tống và quấy rối đường tiếp tế của địch. Sử liệu về thân thế, chức tước và năm mất của Tông Đản còn rất ít, nên cần tránh suy diễn chi tiết. Tên ông được ghi nhớ như một tướng biên thùy góp phần bảo vệ Đại Việt trong cuộc chiến lớn dưới triều Lý Nhân Tông.",
	45: "Thân Cảnh Phúc là phò mã và thủ lĩnh vùng Lạng Châu dưới triều Lý, sống vào thế kỷ XI. Khi quân Tống xâm lược Đại Việt năm 1076, ông cùng các lực lượng địa phương tổ chức kháng cự ở vùng biên giới đông bắc, gây nhiều khó khăn cho quân xâm lược. Sử sách ghi ông tử trận trong cuộc kháng chiến chống Tống, thể hiện vai trò của các thủ lĩnh địa phương bên cạnh quân triều đình do Lý Thường Kiệt chỉ huy. Thân Cảnh Phúc được thờ phụng ở vùng Lạng Sơn như một vị tướng giữ biên cương thời Lý.",
	46: "Tô Hiến Thành là đại thần nhà Lý thế kỷ XII, giữ chức thái úy và phụ chính cho Lý Anh Tông rồi Lý Cao Tông. Ông nổi tiếng thanh liêm, công minh, được truyền tụng với danh xưng thiết diện vì không thiên vị người thân. Khi bệnh nặng, ông tiến cử Trần Trung Tá thay mình thay vì người do thái hậu gợi ý, thể hiện nguyên tắc chọn hiền tài cho nước. Ông cũng tham gia ổn định triều chính và đối phó các thế lực gây loạn. Tô Hiến Thành mất năm 1179, trở thành mẫu mực quan lại liêm chính trong sử Việt.",
	47: "Lý Thường Kiệt là danh tướng nhà Lý thế kỷ XI, từng giữ chức thái úy. Năm 1075, trước nguy cơ nhà Tống xâm lược, ông chủ trương tiến công trước, đánh vào Khâm Châu, Liêm Châu và Ung Châu rồi rút về. Năm 1076–1077, ông chỉ huy phòng tuyến sông Như Nguyệt, chặn đứng quân Tống và buộc chúng rút lui. Bài thơ Nam quốc sơn hà gắn với trận tuyến này được truyền tụng như bản tuyên ngôn độc lập sớm của dân tộc. Lý Thường Kiệt mất năm 1105. Ông là biểu tượng của nghệ thuật quân sự chủ động, lấy ít địch nhiều.",
	48: "Trần Cảnh, tức Trần Thái Tông, là vị vua đầu tiên của nhà Trần, lên ngôi năm 1225 khi còn nhỏ sau khi Lý Chiêu Hoàng nhường ngôi. Dưới sự phò tá của Trần Thủ Độ, triều Trần dần ổn định chính quyền và tổ chức lại đất nước. Năm 1258, ông cùng triều đình lãnh đạo kháng chiến chống quân Mông Cổ xâm lược lần thứ nhất, giành thắng lợi và giữ vững Thăng Long. Về sau ông nhường ngôi cho con, lui về tu hành và nghiên cứu Phật giáo. Trần Cảnh mất năm 1277, đặt nền móng cho triều Trần hùng mạnh.",
	49: "Trần Thủ Độ là thái sư nhà Trần thế kỷ XIII, nhân vật trung tâm trong việc chuyển giao quyền lực từ nhà Lý sang nhà Trần năm 1225. Ông tổ chức triều chính, củng cố quân đội, đặt nền móng cho nhà nước Trần và kiên quyết bảo vệ ngôi vị họ Trần. Sử sách cũng ghi những biện pháp cứng rắn, kể cả việc bức hại tôn thất nhà Lý, khiến đánh giá về ông vừa ghi công khai quốc vừa phê phán sự tàn nhẫn. Trần Thủ Độ mất năm 1264. Di sản của ông là một triều đại đủ sức chống các cuộc xâm lược Nguyên Mông.",
	50: "Trần Liễu là anh ruột của Trần Thái Tông, sống vào thế kỷ XIII và được phong vương dưới triều Trần. Năm 1237, khi vợ ông là Thuận Thiên bị đưa vào cung làm hoàng hậu thay Lý Chiêu Hoàng, Trần Liễu bất mãn và nổi binh chống lại triều đình. Cuộc nổi loạn nhanh chóng thất bại, ông phải hàng phục và được tha tội nhưng bị giáng phong hiệu. Con ông là Trần Quốc Tuấn sau này trở thành danh tướng lớn nhất triều Trần. Trần Liễu mất năm 1251. Cuộc đời ông phản ánh mâu thuẫn nội bộ họ Trần buổi đầu dựng nghiệp.",
	51: "Trần Hoảng (1240–1290), tức vua Trần Thánh Tông, là con trưởng của Trần Thái Tông và lên ngôi năm 1258, khi Đại Việt vừa qua cuộc kháng chiến chống Mông Cổ lần thứ nhất. Ông trị nước, trọng dụng hiền tài, khuyến khích văn học và giữ triều chính ổn định. Năm 1278 ông nhường ngôi cho con là Trần Khâm, làm Thái thượng hoàng nhưng vẫn cùng vua con chỉ đạo kháng chiến chống Nguyên năm 1285 và 1287–1288. Hội nghị Diên Hồng gắn với thời hai vua cha con quyết tâm đánh giặc. Ông mất năm 1290, để lại hình ảnh vị vua nhân hậu, giỏi thơ văn và biết trao quyền đúng lúc.",
	52: "Trần Khâm (1258–1308), tức vua Trần Nhân Tông, là con trưởng của Trần Thánh Tông, lên ngôi năm 1278. Dưới triều ông, Đại Việt hai lần đánh bại quân Nguyên xâm lược vào các năm 1285 và 1288, với chiến thắng Bạch Đằng lừng lẫy. Ông trọng dụng Trần Quốc Tuấn, Trần Quang Khải và giữ được sự đoàn kết của hoàng tộc, triều thần. Năm 1293 ông nhường ngôi cho con, sau đó xuất gia tu hành ở Yên Tử, sáng lập thiền phái Trúc Lâm mang bản sắc Việt. Ông mất năm 1308, được tôn là Phật hoàng, biểu tượng của vua anh minh và người tu hành giác ngộ.",
	53: "Trần Quốc Tuấn, tức Hưng Đạo Đại Vương, là hoàng thân nhà Trần thế kỷ XIII, con của An Sinh Vương Trần Liễu. Ông được giao quyền tiết chế quân đội trong hai cuộc kháng chiến chống Nguyên năm 1285 và 1287–1288, chủ trương tránh thế mạnh ban đầu của địch, bảo toàn lực lượng rồi phản công. Chiến thắng Bạch Đằng năm 1288 gắn liền với tài thao lược của ông. Hịch tướng sĩ khích lệ lòng quân, còn Binh thư yếu lược và Vạn Kiếp tông bí truyền thư thể hiện tư tưởng quân sự. Ông mất năm 1300, được nhân dân tôn thờ như vị anh hùng dân tộc bậc nhất.",
	54: "Trần Quang Khải (1241–1294) là hoàng tử nhà Trần, con của Trần Thái Tông, được phong Chiêu Minh Đại Vương và giữ chức Thái úy. Ông vừa là nhà chính trị, nhà thơ, vừa là danh tướng trong kháng chiến chống Nguyên. Năm 1285, ông chỉ huy quân giành thắng lợi ở Chương Dương, góp phần giải phóng Thăng Long. Bài thơ Tụng giá hoàn kinh sư của ông ca ngợi khí thế phục quốc và khát vọng thái bình. Sau chiến tranh, ông tiếp tục phò vua, giữ triều chính ổn định. Ông mất năm 1294, để lại danh tiếng văn võ song toàn, trung nghĩa và nhân hậu.",
	55: "Trần Nhật Duật (1255–1330) là hoàng tử nhà Trần, con của Trần Thái Tông, được phong Chiêu Văn Vương. Ông nổi tiếng thông thạo nhiều ngôn ngữ, hiểu phong tục các dân tộc, từng trấn giữ vùng biên viễn và ứng xử khéo léo với các tù trưởng. Trong kháng chiến chống Nguyên, ông tham gia chỉ huy quân đội, góp công ở mặt trận phía tây và trận Hàm Tử năm 1285. Về sau ông nhiều lần cầm quân giữ yên biên giới, được triều đình tin cậy. Sống thọ qua nhiều đời vua, ông mất năm 1330, để lại hình ảnh hoàng thân tài năng, gần dân và giàu kinh nghiệm.",
	56: "Trần Quốc Toản là tôn thất nhà Trần thế kỷ XIII, được phong Hoài Văn Hầu khi còn trẻ. Sử liệu về ông không nhiều; truyền thuyết kể rằng tại hội nghị Diên Hồng, vì chưa đủ tuổi dự bàn việc nước, ông đứng ngoài bóp nát quả cam trong tay, rồi tự chiêu mộ binh sĩ, dựng cờ thêu chữ “Phá cường địch, báo hoàng ân”. Ông tham gia kháng chiến chống Nguyên năm 1285 và hy sinh khi còn rất trẻ. Dù chi tiết bóp cam thuộc truyền thuyết dân gian, hình tượng thiếu niên yêu nước của ông đã trở thành biểu tượng quen thuộc trong giáo dục và văn hóa Việt Nam.",
	57: "Trần Bình Trọng (1259–1285) là tôn thất nhà Trần, được phong Bảo Nghĩa Vương, tham gia kháng chiến chống Nguyên năm 1285. Trong trận Thiên Mạc, ông chỉ huy quân chặn địch để hai vua rút lui an toàn, rồi bị bắt. Sử sách chép rằng khi quân Nguyên dụ hàng và hứa phong vương ở phương Bắc, ông khẳng khái đáp: “Ta thà làm quỷ nước Nam, còn hơn làm vương đất Bắc”, rồi bị giết. Cái chết của ông ở tuổi ngoài hai mươi trở thành biểu tượng của khí tiết, lòng trung nghĩa và tinh thần không khuất phục trước kẻ xâm lược.",
	58: "Trần Khánh Dư là hoàng thân, danh tướng nhà Trần thế kỷ XIII, được phong Nhân Huệ Vương. Ông từng bị giáng chức vì lỗi lầm, phải về quê buôn than, nhưng khi quân Nguyên xâm lược lần thứ ba, triều đình lại trọng dụng tài thủy chiến của ông. Đầu năm 1288, ông chỉ huy quân đánh tan đoàn thuyền lương của Trương Văn Hổ ở Vân Đồn, khiến quân Nguyên thiếu lương thực và góp phần quyết định vào thắng lợi chung. Sau chiến tranh, ông tiếp tục giữ trọng trách, sống thọ và mất vào thế kỷ XIV. Cuộc đời ông cho thấy tài năng có thể chuộc lỗi bằng công trạng.",
	59: "Phạm Ngũ Lão (1255–1320) quê ở Đường Hào, nay thuộc Hưng Yên, xuất thân bình dân, từng đan sọt bên đường. Truyền thuyết kể ông mải nghĩ việc nước đến mức bị giáo đâm vào đùi mà không hay, được Trần Quốc Tuấn nhận làm gia thần rồi tiến cử. Ông trở thành danh tướng nhà Trần, lập công trong kháng chiến chống Nguyên và các cuộc chinh phạt biên giới. Bài thơ Thuật hoài của ông thể hiện chí khí nam nhi, nợ công danh và khát vọng bảo vệ non sông. Ông mất năm 1320, được nhớ như tấm gương vươn lên từ dân thường thành trụ cột quốc gia.",
	60: "Yết Kiêu là gia tướng thân tín của Hưng Đạo Đại Vương Trần Quốc Tuấn trong kháng chiến chống Nguyên thế kỷ XIII. Sử liệu chính thống về ông khá ít, nhưng truyền thuyết dân gian kể ông bơi lặn giỏi, nhiều lần lặn xuống sông đục thủng thuyền địch, trinh sát và cứu chủ tướng lúc nguy cấp. Ông gắn với vùng sông nước Hải Dương và được nhân dân lập đền thờ. Hình tượng Yết Kiêu tiêu biểu cho những người lính thủy dũng cảm, mưu trí, âm thầm lập công dưới trướng danh tướng. Dù nhiều chi tiết thuộc truyền thuyết, tên tuổi ông vẫn sống trong ký ức dân gian về chiến thắng Bạch Đằng.",
	61: "Dã Tượng là gia tướng của Hưng Đạo Đại Vương Trần Quốc Tuấn, nổi tiếng trong truyền thuyết kháng chiến chống Nguyên thế kỷ XIII. Ông được kể là người chỉ huy đội tượng binh, giỏi điều khiển voi chiến và từng cứu chủ tướng trong lúc nguy hiểm. Sử liệu chính thống nhắc đến ông không nhiều, nên phần lớn hình tượng Dã Tượng được lưu giữ qua thần tích, đền thờ và truyện dân gian ở vùng Hải Dương. Ông tiêu biểu cho lớp gia tướng trung thành, dũng mãnh bên cạnh Trần Quốc Tuấn, cùng Yết Kiêu tạo thành cặp tướng văn võ, thủy bộ được nhân dân tôn kính qua nhiều thế kỷ.",
	62: "Đỗ Khắc Chung, sau được ban quốc tính thành Trần Khắc Chung, là quan nhà Trần thế kỷ XIII–XIV, quê Giáp Sơn, nay thuộc Hải Dương. Năm 1285, khi quân Nguyên tiến gần Thăng Long, ông tự nguyện sang trại địch gặp Ô Mã Nhi, vừa ứng đối khéo léo vừa quan sát quân tình, rồi trở về báo cáo cho triều đình. Công lao ấy giúp ông được trọng dụng, giữ các chức vụ lớn và tham gia việc triều chính, ngoại giao với Chiêm Thành. Ông mất năm 1330. Cuộc đời ông cho thấy dũng khí của sứ giả giữa vòng vây địch và tài ứng biến trong thời chiến.",
	63: "Hà Đặc là thủ lĩnh địa phương vùng Phù Ninh, Phú Thọ, trong kháng chiến chống Nguyên năm 1285. Sử sách chép ông đưa quân dân lên núi Trĩ Sơn tử thủ, dùng hình nộm tre lớn và mũi tên cắm vào thân cây để làm quân Nguyên tưởng Đại Việt có lực lượng hùng mạnh, không dám tiến đánh. Khi địch rút chạy, ông truy kích đến A Lạp và tử trận. Cái chết của ông thể hiện vai trò của các thủ lĩnh địa phương, quân dân miền núi trong chiến tranh nhân dân nhà Trần. Tên tuổi Hà Đặc được lưu giữ qua sử sách và đền thờ ở quê hương.",
	64: "Hà Chương là em của Hà Đặc, cùng tham gia kháng chiến chống Nguyên ở vùng trung du phía bắc năm 1285. Sau khi Hà Đặc tử trận ở A Lạp, Hà Chương bị quân Nguyên bắt. Sử sách chép ông lợi dụng đêm tối, lấy quần áo và cờ xí của địch trốn về, giúp quân nhà Trần giả dạng tập kích doanh trại Nguyên, đánh tan một cánh quân đang rút về Vân Nam. Về sau truyền thuyết địa phương còn gắn ông với việc trấn giữ biên cương và hy sinh ở vùng Yên Bái. Ông được thờ tại đền Nhược Sơn, biểu tượng của mưu trí và lòng báo thù cho anh, cho nước.",
	65: "Nguyễn Khoái là danh tướng nhà Trần thế kỷ XIII, quê vùng Khoái Châu, nay thuộc Hưng Yên, thuộc quyền chỉ huy của Hưng Đạo Đại Vương. Ông lập công trong kháng chiến chống Nguyên, nổi bật ở trận Hàm Tử năm 1285 và chiến thắng Bạch Đằng năm 1288. Sử sách ghi ông là tướng giỏi thủy chiến, dũng cảm và được triều đình phong tước, ban đất. Sau chiến tranh, ông tiếp tục phục vụ nhà Trần và được nhân dân quê hương lập đền thờ. Hình tượng Nguyễn Khoái tiêu biểu cho các tướng lĩnh xuất thân địa phương, góp phần làm nên thắng lợi của chiến tranh nhân dân thời Trần.",
	66: "Trần Thì Kiến là quan nhà Trần cuối thế kỷ XIII, đầu thế kỷ XIV, từng là môn khách của Trần Quốc Tuấn rồi được tiến cử với vua Trần Nhân Tông. Ông giữ nhiều chức vụ về hành chính, tư pháp và gián nghị, nổi tiếng thanh liêm, công bằng khi xử kiện. Sử sách còn chép ông giỏi bói Dịch, từng đoán quẻ tốt trước các cuộc kháng chiến chống Nguyên, khiến vua thêm tin tưởng. Chuyện ông móc họng nôn bữa cỗ của người có việc kêu xin thể hiện sự nghiêm khắc, không nhận hối lộ. Ông thăng đến chức vụ cao trong triều và để lại danh tiếng quan thanh liêm.",
	67: "Chu Văn An (1292–1370) là nhà giáo, học giả lớn cuối đời Trần, quê Thanh Trì, Hà Nội. Ông đỗ Thái học sinh, từng giữ chức Tư nghiệp Quốc Tử Giám, dạy học cho hoàng tử và nhiều học trò thành danh. Khi triều chính suy đồi, ông dâng Thất trảm sớ xin chém bảy nịnh thần, nhưng vua không nghe, ông bèn từ quan về dạy học, viết sách ở núi Phượng Hoàng, Chí Linh. Tác phẩm và tấm gương thanh cao của ông ảnh hưởng sâu sắc đến nền giáo dục Việt Nam. Ông được tôn là Vạn thế sư biểu, người thầy của muôn đời.",
	68: "Trương Hán Siêu là danh thần, học giả nhà Trần thế kỷ XIII–XIV, từng là môn khách của Trần Quốc Tuấn. Ông tham gia kháng chiến chống Nguyên, sau giữ nhiều chức vụ quan trọng dưới các đời vua Trần Anh Tông, Minh Tông và Hiến Tông. Ông nổi tiếng cương trực, giỏi văn chương, từng soạn văn bia và bài Bạch Đằng giang phú ca ngợi chiến thắng trên sông Bạch Đằng, nhắc nhở hậu thế về lòng yêu nước. Ông mất năm 1354, được truy tặng chức vụ cao và thờ ở Văn Miếu. Trương Hán Siêu tiêu biểu cho lớp sĩ phu văn võ song toàn, trung nghĩa với triều Trần.",
	69: "Mạc Đĩnh Chi (1272–1346) quê ở Lũng Động, nay thuộc Hải Dương, xuất thân nghèo nhưng học giỏi, đỗ trạng nguyên năm 1304 dưới triều Trần Anh Tông. Ông giữ nhiều chức vụ trong triều, từng đi sứ nhà Nguyên và ứng đối tài tình, được vua Nguyên khen là Lưỡng quốc trạng nguyên theo truyền tụng. Ông nổi tiếng thanh liêm, cần kiệm, không cậy quyền thế để làm giàu. Trong triều, ông thẳng thắn can gián và được các vua Trần tin cậy. Ông mất năm 1346, để lại hình ảnh nhà khoa bảng vượt khó, tài năng ngoại giao và đức độ của bậc danh thần.",
	70: "Đoàn Nhữ Hài (1280–1335) là danh thần nhà Trần, quê Trường Tân, nay thuộc Hải Dương. Thuở trẻ, ông soạn bài biểu giúp vua Trần Anh Tông tạ tội với Thượng hoàng Trần Nhân Tông, được phong Ngự sử trung tán khi mới khoảng hai mươi tuổi. Ông giỏi ngoại giao, từng đi sứ Chiêm Thành và giữ thể diện quốc gia khi không lạy chúa Chiêm. Năm 1312, ông làm chiêu dụ sứ, góp phần đưa vua Chiêm Chế Chí về Thăng Long mà ít tổn thất. Ông mất năm 1335 trong cuộc chinh phạt Ai Lao, để lại danh tiếng quan trẻ tài năng, quyết đoán.",
	71: "Trần Nghệ Tông (1321–1394), tên húy Trần Phủ, là vua nhà Trần lên ngôi năm 1370 sau khi phế truất Dương Nhật Lễ. Ông ở ngôi chính thức hai năm rồi nhường cho em là Trần Duệ Tông, nhưng vẫn giữ quyền Thái thượng hoàng và chi phối triều chính nhiều thập kỷ. Thời ông, Đại Việt suy yếu, Chiêm Thành nhiều lần xâm lấn, triều đình rối ren và Hồ Quý Ly ngày càng nắm quyền. Ông tin dùng Quý Ly, vô tình mở đường cho nhà Trần mất ngôi sau này. Ông mất năm 1394, để lại hình ảnh vị vua hiền nhưng thiếu quyết đoán trong buổi suy tàn.",
	72: "Trần Duệ Tông (1337–1377), tên húy Trần Kính, là vua nhà Trần lên ngôi năm 1372. Ông muốn chấn hưng triều chính và chấm dứt nạn Chiêm Thành xâm lấn biên giới phía nam. Năm 1376, quân Chiêm của Chế Bồng Nga đánh vào Đại Việt, ông quyết thân chinh nam tiến. Đầu năm 1377, quân Trần tiến đến kinh thành Đồ Bàn nhưng bị phục kích, vua tử trận cùng nhiều tướng lĩnh. Cái chết của ông là tổn thất lớn, khiến nhà Trần càng suy yếu. Trần Duệ Tông được nhớ như vị vua dũng cảm, dám ra trận, nhưng nóng vội trong quyết định quân sự.",
	73: "Trần Khát Chân (1370–1399) là danh tướng cuối đời Trần, xuất thân tôn thất. Năm 1390, trong trận Hải Triều trên sông Luộc, ông chỉ huy quân dùng hỏa pháo đánh chìm thuyền của vua Chiêm Chế Bồng Nga, chấm dứt nhiều năm Chiêm Thành quấy phá Đại Việt. Chiến công ấy đưa ông thành trụ cột quân sự của triều Trần. Về sau, khi Hồ Quý Ly nắm quyền và mưu đoạt ngôi, Trần Khát Chân tham gia âm mưu chống Quý Ly nhưng bị phát giác và bị giết năm 1399. Ông để lại hình ảnh tướng trẻ tài giỏi, trung thành với nhà Trần đến cuối đời.",
	74: "Đỗ Tử Bình là quan văn kiêm tướng nhà Trần thế kỷ XIV, đỗ Ngự tiền học sinh và giữ nhiều chức vụ trong triều. Ông từng tham gia việc quân ở biên giới phía nam, đắp thành Hóa Châu và theo quân đánh Chiêm Thành. Sử sách gắn ông với việc giữ lại mười mâm vàng cống nạp của Chế Bồng Nga, khiến vua Trần Duệ Tông nổi giận nam tiến và tử trận ở Đồ Bàn năm 1377; ông lĩnh hậu quân không cứu ứng kịp nên bị bắt giải về kinh. Về sau ông được phục chức, mất cuối thế kỷ XIV. Hình tượng ông gây tranh cãi giữa tài năng và tội lỗi.",
	75: "Nguyễn Sư Tề là thầy dạy võ ở Thanh Hóa cuối đời Trần, thế kỷ XIV. Sử liệu về ông rất ít; điều được ghi nhận rõ nhất là Hồ Quý Ly thuở nhỏ từng theo học võ với ông, và con ông là Nguyễn Đa Phương sau thành tướng nhà Trần. Vì vậy, Nguyễn Sư Tề được nhớ như người thầy võ nghệ đứng sau một nhân vật làm thay đổi lịch sử cuối Trần. Không nên gán cho ông chức tước hay chiến công khi sử sách không chép rõ. Di sản của ông nằm ở việc truyền dạy võ thuật và mối liên hệ với gia đình, học trò nổi tiếng thời bấy giờ.",
	76: "Hồ Quý Ly sống cuối triều Trần, là ngoại thích rồi quyền thần nắm triều chính. Ông thúc đẩy cải cách hạn điền, phát hành tiền giấy, chỉnh đốn quan lại và quân đội nhằm cứu nhà Trần suy yếu. Năm 1400 ông phế vua Trần, lập triều Hồ rồi nhường ngôi cho con. Khi nhà Minh xâm lược, chính quyền Hồ nhanh chóng sụp đổ, ông bị bắt đưa sang Trung Quốc và mất tại đó. Di sản của ông gây tranh luận: cải cách táo bạo, thành Tây Đô còn dấu tích, nhưng việc cướp ngôi và mất nước khiến hậu thế phê phán nặng nề.",
	77: "Hồ Hán Thương là con Hồ Quý Ly, vua thứ hai và cuối cùng của triều Hồ đầu thế kỷ XV. Lên ngôi sau khi cha nhường, ông tiếp tục cải cách, mở mang lãnh thổ phía nam và chuẩn bị chống nhà Minh. Tuy nhiên triều Hồ thiếu sự ủng hộ rộng rãi, quân Minh tiến công năm 1406 khiến kinh thành thất thủ, ông cùng cha bị bắt giải sang Trung Quốc. Ông mất nơi đất khách, triều Hồ chỉ tồn tại ngắn ngủi. Trong sử Việt, ông thường được nhớ như vị vua bất hạnh của một triều đại cải cách nhưng không giữ được lòng dân.",
	78: "Hồ Nguyên Trừng là con trưởng Hồ Quý Ly, hoàng thân triều Hồ, nổi tiếng tài chế tạo vũ khí. Ông góp phần làm súng thần cơ và thuyền chiến lớn, từng chỉ huy chống quân Minh nhưng không ngăn được thất bại của triều Hồ. Bị đưa sang Trung Quốc, tài năng của ông được nhà Minh trọng dụng trong việc chế tạo hỏa khí. Cuối đời ông viết hồi ký Nam Ông mộng lục, ghi chép chuyện Việt Nam và Trung Quốc đương thời. Di sản lớn nhất của ông là tư duy kỹ thuật quân sự tiên tiến, vượt khỏi bi kịch mất nước của gia tộc.",
	79: "Trần Ngỗi là hoàng thân nhà Trần, sống thời Minh thuộc đầu thế kỷ XV. Sau khi triều Hồ sụp đổ và quân Minh chiếm đóng, ông được các cựu thần tôn làm vua, hiệu Giản Định Đế, dựng cờ phục Trần chống Minh. Ban đầu nghĩa quân thắng một số trận, nhưng nội bộ chia rẽ, ông nghi kỵ và giết hại công thần, khiến lực lượng suy yếu. Ông bị phe Trần Quý Khoáng bắt giữ rồi bị quân Minh bắt, đưa về Trung Quốc và bị giết. Sự nghiệp ngắn ngủi của ông mở đầu phong trào kháng Minh của tông thất Trần.",
	80: "Trần Quý Khoáng là hoàng thân nhà Trần, được tôn làm Trùng Quang Đế trong thời Minh thuộc. Sau khi Giản Định Đế thất thế, ông tiếp nối kháng chiến chống Minh ở Nghệ An, Hà Tĩnh, dựa vào các tướng Đặng Dung, Nguyễn Cảnh Dị. Nghĩa quân nhiều lần giao chiến nhưng thiếu căn cứ vững, lương thực và sự ủng hộ thống nhất, cuối cùng bị Trương Phụ đánh bại. Ông bị bắt đưa sang Trung Quốc, trên đường tự vẫn để giữ khí tiết theo sử ghi. Triều Trùng Quang là nỗ lực phục quốc cuối cùng của nhà Trần trước khi Lê Lợi khởi nghĩa.",
	81: "Đặng Dung là tướng cuối Trần, đầu thời Minh thuộc, con của Đặng Tất. Ông phò Giản Định Đế rồi Trùng Quang Đế chống quân Minh, nổi tiếng mưu lược thủy chiến và lòng trung nghĩa. Cùng Nguyễn Cảnh Dị, ông nhiều lần đánh quân Minh ở Nghệ An, từng lập mưu bắt Trương Phụ nhưng không thành. Khi kháng chiến thất bại, ông bị bắt giải sang Trung Quốc, trên đường tuẫn tiết cùng vua. Bài thơ Cảm hoài của ông còn lưu truyền, thể hiện chí khí người anh hùng thời loạn. Ông được hậu thế tôn vinh như biểu tượng trung liệt của nhà Trần.",
	82: "Đặng Tất là đại thần, danh tướng cuối triều Trần, trấn giữ Nghệ An khi nhà Minh xâm lược. Ông theo Giản Định Đế dựng cờ phục Trần, thu phục nhân tâm, tổ chức lực lượng và thắng quân Minh trong một số trận quan trọng. Tài cầm quân và uy tín của ông giúp kháng chiến buổi đầu có chỗ đứng. Tuy nhiên ông bị Giản Định Đế nghi ngờ, triệu về rồi giết oan, khiến nghĩa quân mất trụ cột và nội bộ rạn nứt. Cái chết của ông là bài học đau xót về nghi kỵ công thần trong thời kháng chiến gian nan.",
	83: "Nguyễn Cảnh Chân là tướng thời Minh thuộc, quê Nghệ An, phò Giản Định Đế chống quân Minh. Ông cùng Đặng Tất là trụ cột quân sự của phong trào phục Trần, chỉ huy nhiều trận đánh và giữ vùng Nghệ An làm căn cứ. Khi Đặng Tất bị giết oan, ông cũng bị Giản Định Đế giết vì nghi kỵ, khiến lực lượng kháng Minh tổn thất nặng. Con ông là Nguyễn Cảnh Dị tiếp tục phò Trùng Quang Đế. Trong ký ức hậu thế, Nguyễn Cảnh Chân được nhớ như danh tướng trung nghĩa chết oan, góp phần làm suy yếu kháng chiến buổi đầu.",
	84: "Nguyễn Cảnh Dị là con Nguyễn Cảnh Chân, tướng phò Trùng Quang Đế chống Minh đầu thế kỷ XV. Sau khi cha bị giết oan, ông vẫn trung thành với nhà Trần, cùng Đặng Dung chỉ huy nghĩa quân ở Nghệ An, Hà Tĩnh. Ông giỏi thủy chiến, từng tham gia mưu bắt Trương Phụ và nhiều trận giao tranh ác liệt với quân Minh. Cuối cùng kháng chiến thất bại, ông bị bắt và bị giết. Hình tượng Nguyễn Cảnh Dị gắn với lòng trung quân, tài cầm quân và bi kịch của phong trào phục Trần, được nhân dân Nghệ Tĩnh thờ phụng, tưởng nhớ.",
	85: "Nguyễn Biểu là quan nhà Trần thời Minh thuộc, nổi tiếng khí tiết trong sứ mệnh đi sứ. Khi Trùng Quang Đế sai ông đến doanh trại Trương Phụ cầu hòa, ông bị quân Minh giữ lại và dụ hàng. Ông không khuất phục, làm thơ tỏ chí, theo truyền tụng còn mắng kẻ thù trước khi bị giết. Sử liệu ghi ông bị Trương Phụ giết vì không chịu đầu hàng. Câu chuyện Nguyễn Biểu trở thành biểu tượng của sứ thần trung liệt, đặt danh dự quốc gia trên tính mạng, được hậu thế ca ngợi và lập đền thờ tưởng nhớ.",
	86: "Lê Lợi là hào trưởng Lam Sơn, Thanh Hóa, lãnh đạo khởi nghĩa chống Minh đầu thế kỷ XV. Năm 1418 ông dựng cờ ở Lam Sơn, trải mười năm gian khổ, nhiều lần nguy khốn ở Chí Linh, rồi chuyển hướng đánh vào Nghệ An, mở rộng lực lượng. Nghĩa quân thắng Tốt Động, Chi Lăng, buộc quân Minh rút về nước, khôi phục độc lập. Ông lập triều Lê, niên hiệu Thuận Thiên, đặt nền móng nhà nước Đại Việt hùng mạnh. Truyền thuyết trả gươm thần ở hồ Hoàn Kiếm gắn với ông, nhưng công nghiệp cứu nước là sự thật lịch sử lớn lao.",
	87: "Nguyễn Trãi là đại thần, nhà văn hóa lớn thời Lê sơ, con Nguyễn Phi Khanh. Ông theo Lê Lợi từ buổi đầu khởi nghĩa Lam Sơn, soạn Bình Ngô đại cáo, vạch chiến lược tâm công, ngoại giao và trị nước. Sau thắng lợi, ông giúp xây dựng triều Lê, viết Dư địa chí, Ức Trai thi tập và nhiều tác phẩm giá trị. Năm 1442 ông bị tru di trong vụ án Lệ Chi Viên oan khuất. Về sau ông được minh oan, tôn vinh là anh hùng dân tộc, danh nhân văn hóa, tư tưởng nhân nghĩa thấm sâu vào lịch sử Việt Nam.",
	88: "Lê Lai là tướng thân cận của Lê Lợi trong khởi nghĩa Lam Sơn. Khi nghĩa quân bị quân Minh vây khốn ở Chí Linh, ông tình nguyện đóng giả Lê Lợi, dẫn quân phá vòng vây, thu hút địch để chủ tướng thoát hiểm. Ông bị quân Minh bắt và giết, hy sinh cứu Lê Lợi cùng nghĩa quân. Sau khi lên ngôi, Lê Lợi ghi công, cho con cháu ông hưởng ân, dân gian có câu hăm mốt Lê Lai, hăm hai Lê Lợi để nhắc ngày giỗ. Tấm gương xả thân vì nghĩa lớn khiến ông thành biểu tượng trung nghĩa.",
	89: "Trần Nguyên Hãn là danh tướng khởi nghĩa Lam Sơn, hậu duệ nhà Trần. Ông theo Lê Lợi từ sớm, giỏi thủy chiến và mưu lược, lập công lớn trong các trận đánh ở Nghệ An, Tân Bình, Thuận Hóa và khi tiến ra Bắc. Ông góp phần quan trọng vào thắng lợi cuối cùng buộc quân Minh rút lui. Sau khi triều Lê lập, ông bị nghi ngờ mưu phản, bị bắt và tự vẫn trên đường về kinh, để lại nỗi oan khuất lớn. Về sau ông được minh oan, hậu thế nhớ ông như công thần khai quốc tài năng, số phận bi thương.",
	90: "Lưu Nhân Chú là danh tướng khởi nghĩa Lam Sơn, quê Thái Nguyên. Ông theo Lê Lợi, nhiều lần lập công trong các chiến dịch ở miền Bắc, đặc biệt khi nghĩa quân tiến đánh Đông Quan và các thành lũy quân Minh. Ông được phong chức lớn sau thắng lợi, tham gia triều chính đầu triều Lê. Tuy nhiên về sau ông bị liên lụy trong các vụ án chính trị, bị giáng chức, rồi mất trong hoàn cảnh nhiều uẩn khúc. Di sản của ông là hình ảnh võ tướng khai quốc trung thành, góp sức đưa khởi nghĩa Lam Sơn tới thắng lợi hoàn toàn.",
	91: "Đinh Liệt là danh tướng thời Lê sơ, tham gia khởi nghĩa Lam Sơn từ buổi đầu. Ông nổi tiếng dũng mãnh, lập công trong nhiều trận đánh chống Minh, đặc biệt ở vùng Thanh Hóa, Nghệ An và khi vây thành Đông Quan. Sau khi Lê Lợi lên ngôi, ông được trọng dụng, giữ chức vụ quân sự quan trọng, tiếp tục trấn giữ biên cương, dẹp loạn. Ông sống thọ, trải qua nhiều đời vua Lê, được phong tước lớn. Trong sử triều Lê, Đinh Liệt thuộc lớp công thần khai quốc bền bỉ, ít tai tiếng, góp phần ổn định đất nước sau chiến tranh.",
	92: "Phạm Văn Xảo là tướng khởi nghĩa Lam Sơn, nổi bật trong giai đoạn nghĩa quân tiến ra Bắc. Ông chỉ huy cánh quân đánh thắng quân Minh ở Tốt Động, Chúc Động, trận thắng lớn làm thay đổi cục diện, buộc địch co về Đông Quan. Ông cũng tham gia vây hãm thành trì và truy kích viện binh. Sau thắng lợi, ông được phong chức, nhưng về sau bị liên lụy chính trị, bị giết oan trong triều Lê sơ. Hậu thế ghi nhớ Phạm Văn Xảo như danh tướng lập công đầu ở Tốt Động, đồng thời thương tiếc số phận công thần bị nghi kỵ.",
	93: "Lê Sát là đại thần, danh tướng thời Lê sơ, theo Lê Lợi khởi nghĩa Lam Sơn và lập nhiều công trạng. Sau khi triều Lê thành lập, ông giữ quyền lớn trong triều, phò vua Lê Thái Tông còn trẻ, xử lý việc nước nghiêm khắc. Tuy nhiên ông bị tố chuyên quyền, giết hại nhiều quan lại, gây bất bình. Khi vua trưởng thành, ông bị bắt, kết tội và xử tử. Cuộc đời Lê Sát cho thấy mặt trái của công thần nắm quyền: tài năng quân sự, chính trị lớn, nhưng tham quyền và tàn nhẫn khiến kết cục bi thảm, để lại bài học trị quốc.",
	94: "Lê Ngân là tướng khởi nghĩa Lam Sơn, quê Thanh Hóa, theo Lê Lợi chống Minh. Ông lập công trong các trận đánh ở miền Trung và miền Bắc, được giao trọng trách quân sự, góp phần vây hãm Đông Quan, buộc quân Minh đầu hàng rút về nước. Sau khi triều Lê lập, ông được phong tước, tham gia triều chính. Về sau ông bị liên lụy trong biến cố chính trị đầu triều Lê, bị giáng, rồi mất. Dù ít nổi tiếng hơn các danh tướng khác, Lê Ngân vẫn thuộc lớp công thần khai quốc, được ghi công trong sử triều Lê.",
	95: "Nguyễn Xí là danh tướng, đại thần thời Lê sơ, tham gia khởi nghĩa Lam Sơn khi còn trẻ. Ông lập công chống Minh, sau đó phục vụ nhiều đời vua Lê, giữ chức vụ quân sự và triều chính quan trọng. Trong biến loạn cung đình, ông góp phần đưa Lê Thánh Tông lên ngôi, giúp triều Lê bước vào thời thịnh trị. Ông nổi tiếng trung thành, cương trực, được phong tước lớn, con cháu hiển đạt. Cuộc đời dài, trải qua chiến tranh và xây dựng đất nước, khiến Nguyễn Xí thành biểu tượng công thần bền bỉ, giữ vững cơ nghiệp nhà Lê.",
	96: "Trịnh Khả là danh tướng khởi nghĩa Lam Sơn, quê Thanh Hóa. Ông theo Lê Lợi, lập công trong nhiều trận chống Minh, đặc biệt khi đánh vào Nghệ An và tiến ra Bắc, được giao trấn giữ vùng biên, đối phó các thế lực phía tây. Sau khi triều Lê thành lập, ông giữ chức lớn, tham gia triều chính. Về sau ông bị liên lụy vụ án chính trị, bị giết oan cùng con. Hậu thế minh oan, ghi nhớ ông là công thần khai quốc tài năng, số phận bi thương như nhiều tướng Lam Sơn khác trong triều Lê sơ.",
	97: "Nguyễn Chích là danh tướng khởi nghĩa Lam Sơn, xuất thân nông dân Thanh Hóa. Ông theo Lê Lợi, đề xuất chuyển hướng vào Nghệ An làm căn cứ, mở ra bước ngoặt cho nghĩa quân. Ông giỏi đánh trận, lập công lớn khi chiếm Nghệ An, Tân Bình, Thuận Hóa, tạo hậu phương vững chắc trước khi tiến ra Bắc. Sau thắng lợi, ông được phong chức, nhưng về sau bị nghi kỵ, mất trong hoàn cảnh uẩn khúc. Đóng góp chiến lược của Nguyễn Chích rất lớn: không có Nghệ An làm bàn đạp, khởi nghĩa Lam Sơn khó thắng lợi hoàn toàn.",
	98: "Bùi Bị là tướng khởi nghĩa Lam Sơn, quê Thanh Hóa, theo Lê Lợi từ buổi đầu gian khó. Ông nổi tiếng dũng cảm, lập công trong các trận đánh chống Minh ở Thanh Hóa, Nghệ An và miền Bắc, từng giữ trọng trách quân sự trong nghĩa quân. Sau khi triều Lê thành lập, ông được phong tước, hưởng ân công thần. Sử liệu về ông không nhiều như các danh tướng lớn, nhưng tên ông vẫn ghi trong hàng khai quốc công thần. Bùi Bị đại diện lớp tướng lĩnh địa phương góp máu xương làm nên thắng lợi Lam Sơn vĩ đại.",
	99: "Lê Khôi là danh tướng thời Lê sơ, cháu Lê Lợi, tham gia khởi nghĩa Lam Sơn. Ông lập công chống Minh, sau đó trấn giữ Nghệ An, Thuận Hóa, vùng biên phía nam quan trọng. Ông giỏi trị dân, giữ yên biên cương, đối phó Chiêm Thành, được nhân dân kính trọng, lập đền thờ sau khi mất. Ông mất khi đang trấn nhiệm, để lại tiếng thơm liêm chính, nhân đức. Trong lịch sử, Lê Khôi là mẫu tướng trấn biên vừa có tài quân sự vừa biết an dân, góp phần mở rộng, ổn định lãnh thổ Đại Việt thời Lê sơ.",
	100: "Nguyễn Nhữ Lãm là tướng khởi nghĩa Lam Sơn, theo Lê Lợi chống Minh. Ông lập công trong các chiến dịch ở Nghệ An và miền Bắc, được giao nhiệm vụ quân sự, góp phần vào thắng lợi cuối cùng buộc quân Minh rút về nước. Sau khi triều Lê thành lập, ông được phong chức, thuộc hàng công thần khai quốc. Sử liệu chi tiết về ông còn ít, chủ yếu ghi công trạng trong khởi nghĩa và chức tước dưới triều Lê. Tên ông được hậu thế nhắc như một trong những tướng lĩnh trung thành đã cùng Lê Lợi cứu nước, dựng triều.",
}

func get_hero_ky_su(hero_id: int) -> String:
	var server_text: String = str(_catalog_ky_su.get(hero_id, ""))
	return server_text if not server_text.is_empty() else str(HERO_KY_SU.get(hero_id, "Ký sử của vị tướng này đang được biên soạn."))

# Trạng thái tướng chưa xong (Bệ hạ chốt 2026-12-27; Lại/Binh Bộ xác nhận).
# Một nguồn cờ ẩn duy nhất: làm xong chế độ nào thì xóa mode khỏi tướng đó,
# dải "Chưa có trong" tự mất phần đó và chọn tướng tự hiện lại.
const HERO_MODE_LABELS := {"goc": "Gốc (2v2)", "1v1": "1v1", "vuong_trieu": "Vương Triều", "quoc_chien": "Quốc Chiến"}
const HERO_UNAVAILABLE_MODES := {
	2: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	4: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	7: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	10: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	13: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	19: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	25: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	26: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	29: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	33: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	34: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	40: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	43: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	44: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	45: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	48: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	50: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	54: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	56: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	58: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	59: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	72: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	98: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	5: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	16: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	18: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	27: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	42: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	52: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	60: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	61: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	66: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	71: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	75: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	76: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	79: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	86: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	90: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	91: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	92: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	63: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	68: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	69: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	74: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	83: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	84: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	89: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	93: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	94: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	95: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	96: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	97: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	99: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	100: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
	80: ["1v1"],
	88: ["goc", "1v1", "vuong_trieu", "quoc_chien"],
}

func canonical_hero_mode(mode_id: String) -> String:
	var mode: String = mode_id.strip_edges().to_lower()
	if mode in ["goc", "2v2", "brawl_weekly", "boss_coop"]:
		return "goc"
	if mode in ["1v1", "guild_boss_solo", "campaign"] or mode.ends_with("_1v1"):
		return "1v1"
	if mode == "vuong_trieu" or mode.begins_with("dynasty_"):
		return "vuong_trieu"
	if mode in ["quoc_chien", "4v4", "ffa_8"]:
		return "quoc_chien"
	if mode == "ffa_4":
		return "goc"
	return ""

func get_hero_unavailable_modes(hero_id: int) -> Array:
	# Fail-closed: cờ ẩn local (đợt 1/2 chưa xong server) hợp với catalog máy chủ;
	# catalog cũ chưa cập nhật không được mở lại tướng chưa xong. Làm xong thì xóa
	# mode khỏi HERO_UNAVAILABLE_MODES và máy chủ bỏ cờ, tướng tự hiện lại.
	var out: Array = []
	var local_modes: Array = HERO_UNAVAILABLE_MODES.get(hero_id, [])
	for mode_id in local_modes:
		if not mode_id in out:
			out.append(mode_id)
	var entry_value: Variant = _catalog_availability.get(hero_id, null)
	if entry_value is Dictionary:
		var entry: Dictionary = entry_value
		for mode_id in _catalog_clean_modes(entry.get("unfinishedModes", [])):
			if not mode_id in out:
				out.append(mode_id)
	return out

func get_hero_unavailable_mode_labels(hero_id: int, modes_override: Array = []) -> Array[String]:
	var modes: Array = modes_override if not modes_override.is_empty() else get_hero_unavailable_modes(hero_id)
	var labels: Array[String] = []
	for mode in ["goc", "1v1", "vuong_trieu", "quoc_chien"]:
		if mode in modes:
			labels.append(str(HERO_MODE_LABELS.get(mode, mode)))
	return labels

func hero_unavailable_text(hero_id: int, modes_override: Array = []) -> String:
	var labels: Array[String] = get_hero_unavailable_mode_labels(hero_id, modes_override)
	return "" if labels.is_empty() else "Chưa có trong: " + ", ".join(labels)

# 1v1 gồm cả Chiến Dịch (campaign_1v1/campaign) và boss Quân Đoàn solo
# (guild_boss_solo) theo canonical_hero_mode; dòng phụ nói rõ để không hiểu hẹp.
const HERO_UNAVAILABLE_1V1_SUBTEXT := "Gồm Chiến Dịch, boss Quân Đoàn solo"

func hero_unavailable_subtext(hero_id: int, modes_override: Array = []) -> String:
	var modes: Array = modes_override if not modes_override.is_empty() else get_hero_unavailable_modes(hero_id)
	if modes_override.is_empty():
		var entry_value: Variant = _catalog_availability.get(hero_id, null)
		if entry_value is Dictionary:
			var server_sub: String = str(entry_value.get("statusSubText", ""))
			if not server_sub.is_empty():
				return server_sub
	return HERO_UNAVAILABLE_1V1_SUBTEXT if "1v1" in modes else ""

func hero_unavailable_full_text(hero_id: int, modes_override: Array = []) -> String:
	var main_text: String = hero_unavailable_text(hero_id, modes_override)
	var sub_text: String = hero_unavailable_subtext(hero_id, modes_override)
	if main_text.is_empty() or sub_text.is_empty():
		return main_text
	return main_text + "\n" + sub_text

# Banner hẹp (inspect chọn tướng) chữ chính/dòng phụ wrap 2 dòng: tự cao theo
# số dòng thật để không cắt chữ; banner rộng giữ sàn 58/40.
func _fit_hero_unavailable_banner(banner: PanelContainer) -> void:
	if banner == null or not is_instance_valid(banner) or banner.size.x < 120.0:
		return
	var avail: float = maxf(banner.size.x - 62.0, 40.0)
	var total: float = 13.0
	var sub_visible: bool = false
	for node_name in ["HeroUnavailableText", "HeroUnavailableSubText"]:
		var lbl := banner.find_child(node_name, true, false) as Label
		if lbl == null or not lbl.visible or lbl.text.is_empty():
			continue
		if node_name == "HeroUnavailableSubText":
			sub_visible = true
		var font_size: int = lbl.get_theme_font_size("font_size")
		var text_w: float = lbl.get_theme_font("font").get_string_size(lbl.text, HORIZONTAL_ALIGNMENT_LEFT, -1.0, font_size).x
		var lines: int = clampi(int(ceil(text_w / avail)), 1, 2)
		var need: float = ceil(float(lines) * lbl.get_line_height()) + 2.0
		if absf(lbl.custom_minimum_size.y - need) > 0.5:
			lbl.custom_minimum_size.y = need
		total += need + 1.0
	var want: float = maxf(58.0 if sub_visible else 40.0, total)
	if absf(banner.custom_minimum_size.y - want) > 0.5:
		banner.custom_minimum_size.y = want

func update_hero_unavailable_banner(banner: PanelContainer, hero_id: int, modes_override: Array = []) -> void:
	if banner == null or not is_instance_valid(banner):
		return
	var main_label := banner.find_child("HeroUnavailableText", true, false) as Label
	var sub_label := banner.find_child("HeroUnavailableSubText", true, false) as Label
	var main_text: String = hero_unavailable_text(hero_id, modes_override)
	var sub_text: String = hero_unavailable_subtext(hero_id, modes_override)
	if main_label != null:
		main_label.text = main_text
	if sub_label != null:
		sub_label.text = sub_text
		sub_label.visible = not sub_text.is_empty()
	banner.custom_minimum_size.y = 58.0 if not sub_text.is_empty() else 40.0
	banner.visible = not main_text.is_empty()
	banner.accessibility_name = hero_unavailable_full_text(hero_id, modes_override)
	call_deferred("_fit_hero_unavailable_banner", banner)

func is_hero_unavailable_for_mode(hero_id: int, mode_id: String) -> bool:
	var canonical: String = canonical_hero_mode(mode_id)
	return not canonical.is_empty() and canonical in get_hero_unavailable_modes(hero_id)

func filter_heroes_for_mode(heroes: Array, mode_id: String) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for hero in heroes:
		if hero is Dictionary and not is_hero_unavailable_for_mode(int(hero.get("id", 0)), mode_id):
			out.append(hero)
	return out

func filter_hero_ids_for_mode(hero_ids: Array, mode_id: String) -> Array[int]:
	var out: Array[int] = []
	for hero_id in hero_ids:
		var hid: int = int(hero_id)
		if hid > 0 and not is_hero_unavailable_for_mode(hid, mode_id):
			out.append(hid)
	return out

func make_hero_unavailable_banner(hero_id: int, modes_override: Array = []) -> PanelContainer:
	var banner := PanelContainer.new()
	banner.name = "HeroUnavailableBanner"
	banner.custom_minimum_size = Vector2(0, 40)
	banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#8f1d12")
	style.border_color = Color("#ffd76a")
	style.set_border_width_all(2)
	style.set_corner_radius_all(10)
	style.content_margin_left = 14
	style.content_margin_right = 14
	style.content_margin_top = 6
	style.content_margin_bottom = 6
	style.shadow_color = Color(0, 0, 0, 0.45)
	style.shadow_size = 6
	style.shadow_offset = Vector2(0, 2)
	banner.add_theme_stylebox_override("panel", style)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	banner.add_child(row)
	# Khóa vẽ bằng hình, không phụ thuộc emoji/font.
	var lock := Control.new()
	lock.name = "DrawnLock"
	lock.custom_minimum_size = Vector2(24, 24)
	lock.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	lock.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(lock)
	var shackle := Panel.new()
	shackle.position = Vector2(5, 1)
	shackle.size = Vector2(14, 13)
	var shackle_style := StyleBoxFlat.new()
	shackle_style.bg_color = Color(0, 0, 0, 0)
	shackle_style.border_color = Color("#ffd76a")
	shackle_style.set_border_width_all(3)
	shackle_style.corner_radius_top_left = 7
	shackle_style.corner_radius_top_right = 7
	shackle.add_theme_stylebox_override("panel", shackle_style)
	lock.add_child(shackle)
	var body := Panel.new()
	body.position = Vector2(2, 10)
	body.size = Vector2(20, 13)
	var body_style := StyleBoxFlat.new()
	body_style.bg_color = Color("#ffd76a")
	body_style.set_corner_radius_all(3)
	body.add_theme_stylebox_override("panel", body_style)
	lock.add_child(body)
	var keyhole := ColorRect.new()
	keyhole.position = Vector2(10, 14)
	keyhole.size = Vector2(4, 6)
	keyhole.color = Color("#8f1d12")
	lock.add_child(keyhole)
	var text_col := VBoxContainer.new()
	text_col.name = "HeroUnavailableTextCol"
	text_col.add_theme_constant_override("separation", 1)
	text_col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	text_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	text_col.size_flags_vertical = Control.SIZE_EXPAND_FILL
	row.add_child(text_col)
	var label := Label.new()
	label.name = "HeroUnavailableText"
	label.text = hero_unavailable_text(hero_id, modes_override)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.max_lines_visible = 2
	label.clip_text = false
	label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	label.custom_minimum_size.y = 24
	label.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	label.add_theme_font_size_override("font_size", 16)
	label.add_theme_color_override("font_color", Color.WHITE)
	label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.65))
	label.add_theme_constant_override("shadow_offset_y", 1)
	if ResourceLoader.exists("res://assets/fonts/main_font_bold.ttf"):
		label.add_theme_font_override("font", load("res://assets/fonts/main_font_bold.ttf"))
	text_col.add_child(label)
	var sub_label := Label.new()
	sub_label.name = "HeroUnavailableSubText"
	sub_label.text = hero_unavailable_subtext(hero_id, modes_override)
	sub_label.visible = not sub_label.text.is_empty()
	sub_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sub_label.max_lines_visible = 2
	sub_label.clip_text = false
	sub_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sub_label.custom_minimum_size.y = 18
	sub_label.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	sub_label.add_theme_font_size_override("font_size", 13)
	sub_label.add_theme_color_override("font_color", Color("#ffe9a8"))
	sub_label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.65))
	sub_label.add_theme_constant_override("shadow_offset_y", 1)
	text_col.add_child(sub_label)
	banner.custom_minimum_size.y = 58.0 if not sub_label.text.is_empty() else 40.0
	banner.visible = not label.text.is_empty()
	banner.accessibility_name = hero_unavailable_full_text(hero_id, modes_override)
	banner.resized.connect(_fit_hero_unavailable_banner.bind(banner))
	return banner

func get_skill_details(hero_id: int) -> String:
	var _src := skill_desc_source_text(_pool_name_for_hero_id(hero_id))
	if not _src.is_empty():
		return _src
	var _new_tabs := get_new_hong_bang_skill_tabs(str(_new_hong_bang_for_hero_id(hero_id).get("slug", "")))
	if not _new_tabs.is_empty():
		return str(_new_tabs[0].get("text", ""))
	var local_unfinished: Array = HERO_UNAVAILABLE_MODES.get(hero_id, [])
	var server_tabs: Array = [] if not local_unfinished.is_empty() else (_catalog_skill_tabs.get(hero_id, []) if _catalog_skill_tabs.get(hero_id, []) is Array else [])
	for tab_value in server_tabs:
		if tab_value is Dictionary and str(tab_value.get("id", "")) == "goc":
			var server_text: String = str(tab_value.get("text", ""))
			if not server_text.is_empty():
				return server_text
	var details: Array[String] = []
	for skill in get_hero_skills(hero_id):
		if skill is Dictionary:
			details.append("%s: %s" % [skill.get("name", "Kỹ năng"), skill.get("desc", "Chưa có mô tả.")])
	return "\n".join(details)


# FREE-TUAN-CAN-PHE-20261228: contract freeWeek can 4 phe mot nguon tu server.
# Chua co contract thi giu free cu (server legacy/local) va bao dang dong bo,
# tuyet doi khong bia ti le 3/3/2/2 hay dem nguoc.
var _free_week_state: Dictionary = {}
var _free_week_anchor_ticks: int = 0
var _free_week_anchor_server_ms: int = 0
const FREE_WEEK_ROTATION: Array = [[3,3,2,2],[2,3,3,2],[2,2,3,3],[3,2,2,3]]
const FREE_WEEK_COUNT_KEYS: Array[String] = ["hongBang", "thangLong", "dongA", "canDai"]
const FREE_WEEK_COUNT_KEYS_ALT: Array = [["hongBang", "HONG_BANG", "hong_bang"], ["thangLong", "THANG_LONG", "thang_long"], ["dongA", "DONG_A", "dong_a"], ["canDai", "CAN_DAI", "can_dai"]]

func _free_week_clean_ids(raw: Variant) -> Array[int]:
	var out: Array[int] = []
	if not (raw is Array):
		return out
	for v in raw:
		if not (v is int or v is float):
			return []
		var hid := int(v)
		if hid < 1 or hid > 110 or hid in out or not hero_dict.has(hid):
			return []
		out.append(hid)
	return out

func _free_week_actual_counts(ids: Array) -> Dictionary:
	var counts: Dictionary = {}
	for fac_name in HERO_FACTION_POOL_ORDER:
		counts[fac_name] = 0
	for hid_value in ids:
		var fac := get_hero_pool_faction(int(hid_value))
		if fac.is_empty():
			fac = str(get_hero(int(hid_value)).get("faction", ""))
		if counts.has(fac):
			counts[fac] = int(counts[fac]) + 1
	return counts

func apply_free_week_contract(data: Dictionary, source: String = "server") -> bool:
	var server_now_ms := int(data.get("serverNowMs", 0))
	var fw_raw: Variant = data.get("freeWeek", null)
	if fw_raw is Dictionary:
		var fw: Dictionary = fw_raw
		var ids := _free_week_clean_ids(fw.get("heroIds", []))
		var week_index := int(fw.get("weekIndex", -1))
		var starts_ms := int(fw.get("startsAtMs", 0))
		var ends_ms := int(fw.get("endsAtMs", 0))
		var counts_raw: Variant = fw.get("factionCounts", {})
		if ids.is_empty() or ids.size() > 10 or week_index < 0 or starts_ms <= 0 or ends_ms <= starts_ms or server_now_ms <= 0 or not (counts_raw is Dictionary):
			return false
		if ends_ms - starts_ms < 6 * 86400000 or ends_ms - starts_ms > 8 * 86400000:
			return false
		if server_now_ms < starts_ms - 300000 or server_now_ms >= ends_ms:
			return false
		var counts: Dictionary = counts_raw
		# Thiet ke: client khong tu suy phe tu ID cu; factionCounts server la
		# nguon phe, client chi kiem dung xoay 3/3/2/2 theo weekIndex.
		var actual: Dictionary = {}
		var rotation: Array = FREE_WEEK_ROTATION[week_index % 4]
		var counts_sum := 0
		var is_balanced := true
		for i in range(4):
			var fac_name: String = HERO_FACTION_POOL_ORDER[i]
			var declared: Variant = counts.get(fac_name, -1)
			for alt_key in FREE_WEEK_COUNT_KEYS_ALT[i]:
				if counts.has(alt_key):
					declared = counts.get(alt_key)
					break
			if not (declared is int or declared is float) or int(declared) < 0 or int(declared) > 10:
				return false
			counts_sum += int(declared)
			if int(declared) != int(rotation[i]):
				is_balanced = false
			actual[fac_name] = int(declared)
		# 974b426: khong boc ngoai phe bu; tong that co the <10 khi thieu phe.
		if counts_sum != ids.size():
			return false
		if counts_sum != 10 or fw.get("balanced", true) == false:
			is_balanced = false
		var missing: Array = []
		for mk in ["missingFactions", "unavailableFactions", "factionMissing"]:
			var mv: Variant = fw.get(mk, [])
			if mv is Array:
				for item in mv:
					var key := str(item)
					var idx := -1
					for ai in range(4):
						if key in FREE_WEEK_COUNT_KEYS_ALT[ai]:
							idx = ai
					var fac2: String = HERO_FACTION_POOL_ORDER[idx] if idx >= 0 else key
					if fac2 in HERO_FACTION_POOL_ORDER and not fac2 in missing:
						missing.append(fac2)
		for fac_name in HERO_FACTION_POOL_ORDER:
			if int(actual.get(fac_name, 0)) == 0 and not fac_name in missing:
				missing.append(fac_name)
		_free_week_state = {"status": "balanced" if is_balanced else "server", "balanced": is_balanced, "missingFactions": missing, "source": source, "heroIds": ids, "factionCounts": actual, "weekIndex": week_index, "startsAtMs": starts_ms, "endsAtMs": ends_ms, "serverNowMs": server_now_ms}
		_free_week_anchor_ticks = Time.get_ticks_msec()
		_free_week_anchor_server_ms = server_now_ms
		return true
	var legacy_ids := _free_week_clean_ids(data.get("freeWeeklyHeroIds", []))
	if legacy_ids.size() == 10:
		_free_week_state = {"status": "legacy", "balanced": false, "source": source, "heroIds": legacy_ids, "factionCounts": _free_week_actual_counts(legacy_ids), "weekIndex": -1, "startsAtMs": 0, "endsAtMs": 0, "serverNowMs": server_now_ms}
		return true
	return false

func _free_week_remaining_ms() -> int:
	if not str(_free_week_state.get("status", "")) in ["balanced", "server"]:
		return -1
	var server_now_est := _free_week_anchor_server_ms + (Time.get_ticks_msec() - _free_week_anchor_ticks)
	return int(_free_week_state.get("endsAtMs", 0)) - server_now_est

static func format_free_week_countdown(remaining_ms: int) -> String:
	if remaining_ms <= 0:
		return "Đang đổi tướng tuần…"
	var total_sec := int(remaining_ms / 1000)
	if remaining_ms > 86400000:
		return "Đổi tuần sau %d ngày %02d:%02d" % [int(total_sec / 86400), int(total_sec % 86400 / 3600), int(total_sec % 3600 / 60)]
	var h := int(total_sec / 3600)
	var m := int(total_sec % 3600 / 60)
	var sec := int(total_sec % 60)
	if remaining_ms < 3600000:
		return "SẮP ĐỔI · Còn %02d:%02d:%02d" % [h, m, sec]
	return "Còn %02d:%02d:%02d" % [h, m, sec]

func get_free_week_state() -> Dictionary:
	var ids: Array = _free_week_state.get("heroIds", [])
	var status := str(_free_week_state.get("status", "local"))
	var remaining := _free_week_remaining_ms()
	if status in ["balanced", "server"] and remaining <= 0:
		status = "expired"
	if ids.is_empty():
		ids = get_weekly_free_hero_ids()
	var countdown := "Đang đồng bộ đếm ngược"
	if str(_free_week_state.get("source", "")) == "cache" and status != "expired":
		countdown = "MẤT MẠNG · Dữ liệu đã lưu"
	elif status in ["balanced", "server"]:
		countdown = format_free_week_countdown(remaining)
	elif status == "expired":
		countdown = "Đang đổi tướng tuần…"
	return {"status": status, "balanced": status == "balanced", "source": str(_free_week_state.get("source", "local")), "heroIds": ids.duplicate(), "factionCounts": _free_week_state.get("factionCounts", _free_week_actual_counts(ids)) if status in ["balanced", "server", "expired", "legacy"] else _free_week_actual_counts(ids), "missingFactions": _free_week_state.get("missingFactions", []), "weekIndex": int(_free_week_state.get("weekIndex", -1)), "startsAtMs": int(_free_week_state.get("startsAtMs", 0)), "endsAtMs": int(_free_week_state.get("endsAtMs", 0)), "remainingMs": remaining, "countdownText": countdown}

# 10 Tướng Free mỗi tuần (Reset 00:00 Thứ 2 hàng tuần theo giờ Việt Nam UTC+7)
func get_weekly_free_hero_ids() -> Array[int]:
	# FREE-TUAN-CAN-PHE-20261228: contract server thang local; qua moc thi
	# khong tu xoay o client, tra rong de khoa free cu toi khi tai lai.
	var _fw_ids: Array = _free_week_state.get("heroIds", [])
	if not _fw_ids.is_empty() and str(_free_week_state.get("status", "")) in ["balanced", "server", "legacy"]:
		if str(_free_week_state.get("status", "")) in ["balanced", "server"] and _free_week_remaining_ms() <= 0:
			return []
		var _out: Array[int] = []
		for _v in _fw_ids:
			_out.append(int(_v))
		return _out
	var unix_vn = int(Time.get_unix_time_from_system()) + 7 * 3600
	var dt_vn = Time.get_datetime_dict_from_unix_time(unix_vn)
	# weekday: 0 = Sunday, 1 = Monday, 2 = Tuesday, ..., 6 = Saturday
	var wday = dt_vn.get("weekday", 1)
	var diff = (7 + (wday - 1)) % 7
	var last_monday_unix = unix_vn - diff * 86400
	var last_monday_dt = Time.get_datetime_dict_from_unix_time(last_monday_unix)
	
	var y = int(last_monday_dt.get("year", 2026))
	var m = int(last_monday_dt.get("month", 1))
	var d = int(last_monday_dt.get("day", 1))
	var day_of_year = _get_day_of_year(y, m, d)
	var week_seed = y * 1000 + day_of_year

	var rng = RandomNumberGenerator.new()
	rng.seed = week_seed

	# FREE-TUAN-BE-CHON-20261228: mot nguon free 1-50 cho moi tai khoan
	# (admin full tuong van thay cung 10 free), loai tuong co an goc de
	# du 10 suat free chon duoc that, khong bi loc khoi be.
	var candidates: Array[int] = []
	for i in roster_hero_ids():
		if not is_hero_unavailable_for_mode(i, "goc"):
			candidates.append(i)

	var free_ids: Array[int] = []
	var target_free_count = min(10, candidates.size())
	while free_ids.size() < target_free_count and not candidates.is_empty():
		var idx = rng.randi_range(0, candidates.size() - 1)
		free_ids.append(candidates[idx])
		candidates.remove_at(idx)

	return free_ids

func _get_day_of_year(year: int, month: int, day: int) -> int:
	var days_in_months = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
	var is_leap = (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)
	if is_leap:
		days_in_months[2] = 29
	var doy = 0
	for i in range(1, month):
		doy += days_in_months[i]
	doy += day
	return doy

func get_hero_level(hero_id: int) -> int:
	if AuthManager and AuthManager.has_method("get_hero_level"):
		return AuthManager.get_hero_level(hero_id)
	return 1

func get_hero_hp_stats(hero_id: int, level_override: int = -1) -> Dictionary:
	var hero := get_hero(hero_id)
	var base_max := int(hero.get("maxHp", 440))
	var base_start := int(hero.get("starting_hp", hero.get("startingHp", base_max)))
	if base_start <= 0:
		base_start = base_max
	var lv := level_override if level_override >= 1 else get_hero_level(hero_id)
	var level2_bonus := 1 if lv >= 2 else 0
	return {
		"hp_large_per_lotus": HP_LARGE_PER_LOTUS,
		"max_hp_large": base_max,
		"starting_hp_large": base_start,
		"level": lv,
		"bonus_hp": 0,
		"level2_draw_bonus": level2_bonus,
		"level2_hand_limit_bonus": level2_bonus,
		"base_max_hp": base_max,
		"base_starting_hp": base_start,
		"max_hp": base_max,
		"starting_hp": base_start,
		"tuoi_tho": int(hero.get("tuoi_tho", 40)),
		"soldiers": int(hero.get("soldiers", hero.get("thong", 50))),
	}

const HP_LARGE_PER_LOTUS := 100
func get_hero_attributes(hero_id: int) -> Dictionary:
	var hero := get_hero(hero_id)
	if hero.is_empty():
		return {"ready": false, "vo": 0, "tri": 0, "chinh": 0, "thong": 0}
	var raw: Variant = hero.get("attributes", {})
	if raw is Dictionary and (raw as Dictionary).has("vo"):
		var a: Dictionary = raw
		return {"ready": true, "vo": int(a.get("vo", 70)), "tri": int(a.get("tri", 50)), "chinh": int(a.get("chinh", 50)), "thong": int(a.get("thong", 50))}
	return {"ready": true, "vo": int(hero.get("vo", 70)), "tri": int(hero.get("tri", 50)), "chinh": int(hero.get("chinh", 50)), "thong": int(hero.get("thong", 50))}

func get_hero_tram_damage(hero_id: int) -> Dictionary:
	var at := get_hero_attributes(hero_id)
	if not bool(at.get("ready", false)):
		return {"ready": false, "vo": 0, "damage": 0}
	var vo := int(at.get("vo", 70))
	var dmg := int(round(float(vo) * 2.5))
	return {"ready": true, "vo": vo, "damage": dmg}

func format_hero_large_hp_attributes(hero_id: int) -> String:
	var st := get_hero_hp_stats(hero_id)
	var start_hp := int(st.get("starting_hp", 0))
	var max_hp := int(st.get("max_hp", 0))
	var tuoi := int(st.get("tuoi_tho", 40))
	var hp_str := "%d/%d" % [start_hp, max_hp] if start_hp < max_hp else "%d" % max_hp
	var at := get_hero_attributes(hero_id)
	if not bool(at.get("ready", false)):
		return "Máu: %s • Tuổi thọ: %d" % [hp_str, tuoi]
	var vo := int(at["vo"])
	var tram_raw := float(vo) * 2.5
	var tram_str := str(int(tram_raw)) if tram_raw == floor(tram_raw) else ("%.1f" % tram_raw)
	return "Máu: %s • Tuổi thọ: %d • Lính: %d\nVõ: %d (Trảm %s) • Trí: %d • Chính: %d • Thống: %d" % [
		hp_str, tuoi, int(at["thong"]), vo, tram_str, int(at["tri"]), int(at["chinh"]), int(at["thong"])
	]

func is_hero_owned(hero_id: int) -> bool:
	if not is_roster_hero_id(hero_id):
		return false
	if AuthManager and AuthManager.is_admin():
		return true
	if hero_id == 1 or hero_id == 47: # Tướng khởi đầu mặc định (Cao Lỗ #1, Lý Thường Kiệt #47)
		return true
	if not AuthManager:
		return false
	
	var hero = get_hero(hero_id)
	var slug = hero.get("slug", "")
	var hero_name = hero.get("name", "")

	for item in AuthManager.current_generals:
		var item_str = str(item).strip_edges().to_lower()
		if item_str == str(hero_id):
			return true
		if item_str == slug.to_lower():
			return true
		if item_str == hero_name.to_lower():
			return true
	return false

# FREE-TUAN-BE-CHON-20261228: gan co free/so huu len ban sao, khong sua
# all_heroes goc. Be online tu candidateHeroIds phai qua day moi co nhan.
func annotate_hero_pick_flags(hero: Dictionary, free_ids: Array = []) -> Dictionary:
	var copy: Dictionary = hero.duplicate()
	var hid: int = int(copy.get("id", 0))
	var ids: Array = free_ids if not free_ids.is_empty() else get_weekly_free_hero_ids()
	copy["is_weekly_free"] = hid in ids
	copy["is_owned"] = is_hero_owned(hid)
	return copy

func get_available_pick_heroes() -> Array[Dictionary]:
	var free_ids = get_weekly_free_hero_ids()
	var is_admin = AuthManager and AuthManager.is_admin()
	var available: Array[Dictionary] = []
	for h in all_heroes:
		var hid = int(h["id"])
		if is_admin:
			available.append(annotate_hero_pick_flags(h, free_ids))
			continue
		# FREE-TUAN-CAN-PHE-20261228: tuong so huu ngoai tuan (ke ca 51-100)
		# khong bi giau; be thuong = mien phi tuan + da so huu, admin du 100.
		if hid in free_ids or is_hero_owned(hid):
			available.append(annotate_hero_pick_flags(h, free_ids))
	# Free tuan len dau de nguoi choi thay ngay, con lai theo id on dinh.
	available.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		var fa: bool = bool(a.get("is_weekly_free", false))
		var fb: bool = bool(b.get("is_weekly_free", false))
		if fa != fb:
			return fa
		return int(a.get("id", 0)) < int(b.get("id", 0)))
	return available

func get_all_heroes() -> Array[Dictionary]:
	return all_heroes

func mastery_title(hero_id: int) -> String:
	if hero_id == 47: return "Phạt Tống Bình Chiêm"
	if hero_id == 56: return "Phá Cường Địch"
	# The first skin already carries a named epithet for each general.
	var skins: Array = HERO_SKINS_DATA.get(hero_id, [])
	return str(skins[0].name) if not skins.is_empty() else str(get_hero(hero_id).name)

func get_hero_quotes(hero_id: int) -> Array[String]:
	var out: Array[String] = []
	var raw = HeroQuotesData.QUOTES.get(hero_id, [])
	if raw is Array:
		for line in raw:
			var clean := str(line).strip_edges()
			if not clean.is_empty():
				out.append(clean)
	if out.is_empty():
		var h = get_hero(hero_id)
		var hname := str(h.get("name", "Danh Tướng"))
		out.append("%s đã sẵn sàng xuất trận vì giang sơn Đại Việt!" % hname)
		out.append("Tướng quân cần %s ra tay chốn sa trường ư?" % hname)
		out.append("Giữ vững chính khí, quyết không lùi bước trước quân thù!")
	return out

func get_avatar_texture_for_skin(avatar_path: String, hero_id: int = 0, skin_id: String = "default") -> Texture2D:
	var hid = hero_id
	if hid <= 0 and avatar_path != "":
		hid = get_hero_id_by_avatar_path(avatar_path)

	var clean_skin := skin_id.strip_edges()
	if hid > 0 and clean_skin != "" and clean_skin != "default":
		var skin_tex = get_skin_texture(hid, clean_skin)
		if skin_tex:
			return skin_tex

	if avatar_path != "":
		var base_name = avatar_path.get_file()
		var trans_path = "res://assets/heroes_transparent/" + base_name
		var trans_tex := ResourcePacks.load_texture(trans_path)
		if trans_tex:
			return trans_tex
		var tex := ResourcePacks.load_texture(avatar_path)
		if tex:
			return tex
	elif hid > 0:
		var hero = get_hero(hid)
		var hero_av = str(hero.get("avatarPath", ""))
		if hero_av != "":
			return get_avatar_texture_for_skin(hero_av, hid, "default")
	var def_path = "res://assets/ui/ly_thuong_kiet.png"
	if ResourceLoader.exists(def_path):
		var def_tex = load(def_path) as Texture2D
		if def_tex:
			return def_tex
	var alt_path = "res://assets/ui/game_avatar.png"
	if ResourceLoader.exists(alt_path):
		return load(alt_path) as Texture2D
	return null

func get_campaign_soldier_portrait(elite: bool) -> Texture2D:
	if not feature_enabled("campaign"):
		return null
	var path: String = "res://assets/ui/campaign/elite.webp" if elite else "res://assets/ui/campaign/soldier.webp"
	return load(path) as Texture2D if ResourceLoader.exists(path) else null

func get_avatar_texture(avatar_path: String, hero_id: int = 0) -> Texture2D:
	var hid = hero_id
	if hid <= 0 and avatar_path != "":
		hid = get_hero_id_by_avatar_path(avatar_path)

	var eq_skin_id := get_equipped_skin_id(hid) if hid > 0 else "default"
	return get_avatar_texture_for_skin(avatar_path, hid, eq_skin_id)

func _init_all_heroes() -> void:
	hero_dict.clear()
	all_heroes.clear()
	# Chỉ giữ đúng 100 tướng từ 4 phe (Hồng Bàng, Thăng Long, Đông A, Cận Đại).
	# Tướng cũ ngoài 100 tướng này đã tạm xóa; kỹ năng sẽ cập nhật ở đợt sau.
	_add_roster100_hero(101, "Lạc Long Quân", "Hồng Bàng", 100, 560, 560, 88, 85, 95, 98, "res://assets/ui/lac_long_quan.png", "lac_long_quan")
	_add_roster100_hero(102, "Âu Cơ", "Hồng Bàng", 100, 560, 560, 45, 90, 95, 80, "res://assets/ui/au_co.png", "au_co")
	_add_roster100_hero(103, "Hùng Vương", "Hồng Bàng", 100, 560, 560, 70, 75, 92, 90, "res://assets/ui/hung_vuong.png", "hung_vuong")
	_add_roster100_hero(104, "Sơn Tinh", "Hồng Bàng", 100, 560, 560, 95, 70, 60, 85, "res://assets/ui/son_tinh.png", "son_tinh")
	_add_roster100_hero(105, "Thủy Tinh", "Hồng Bàng", 100, 560, 560, 95, 65, 45, 90, "res://assets/ui/thuy_tinh.png", "thuy_tinh")
	_add_roster100_hero(106, "Thánh Gióng", "Hồng Bàng", 12, 384, 384, 99, 45, 40, 60, "res://assets/ui/thanh_giong.png", "thanh_giong")
	_add_roster100_hero(107, "Chử Đồng Tử", "Hồng Bàng", 100, 560, 560, 40, 88, 75, 35, "res://assets/ui/chu_dong_tu.png", "chu_dong_tu")
	_add_roster100_hero(108, "Mai An Tiêm", "Hồng Bàng", 60, 480, 480, 55, 80, 65, 40, "res://assets/ui/mai_an_tiem.png", "mai_an_tiem")
	_add_roster100_hero(109, "Thạch Sanh", "Hồng Bàng", 50, 460, 460, 92, 55, 60, 45, "res://assets/ui/thach_sanh.png", "thach_sanh")
	_add_roster100_hero(110, "An Dương Vương", "Hồng Bàng", 80, 520, 520, 75, 78, 82, 88, "res://assets/ui/an_duong_vuong.png", "an_duong_vuong")
	_add_roster100_hero(1, "Cao Lỗ", "Hồng Bàng", 70, 500, 500, 75, 71, 50, 76, "res://assets/ui/cao_lo.png", "cao_lo")
	_add_roster100_hero(201, "Mỵ Châu", "Hồng Bàng", 18, 396, 396, 35, 55, 60, 25, "res://assets/ui/my_chau.png", "my_chau")
	_add_roster100_hero(3, "Thi Sách", "Hồng Bàng", 35, 430, 430, 95, 45, 66, 58, "res://assets/ui/thi_sach.png", "thi_sach")
	_add_roster100_hero(202, "Trưng Trắc", "Hồng Bàng", 40, 440, 440, 82, 78, 85, 88, "res://assets/ui/trung_trac.png", "trung_trac")
	_add_roster100_hero(203, "Trưng Nhị", "Hồng Bàng", 38, 436, 436, 84, 65, 70, 80, "res://assets/ui/trung_nhi.png", "trung_nhi")
	_add_roster100_hero(4, "Lê Chân", "Hồng Bàng", 35, 430, 430, 74, 48, 70, 64, "res://assets/ui/le_chan.png", "le_chan")
	_add_roster100_hero(9, "Triệu Thị Trinh", "Hồng Bàng", 23, 406, 406, 79, 51, 74, 70, "res://assets/ui/ba_trieu.png", "ba_trieu")
	_add_roster100_hero(10, "Lý Bí", "Hồng Bàng", 49, 458, 458, 62, 86, 86, 86, "res://assets/ui/ly_bi.png", "ly_bi")
	_add_roster100_hero(14, "Triệu Quang Phục", "Hồng Bàng", 60, 480, 480, 89, 57, 46, 82, "res://assets/ui/trieu_quang_phuc.png", "trieu_quang_phuc")
	_add_roster100_hero(17, "Mai Thúc Loan", "Hồng Bàng", 55, 470, 470, 77, 65, 70, 74, "res://assets/ui/mai_thuc_loan.png", "mai_thuc_loan")
	_add_roster100_hero(15, "Phùng Hưng", "Hồng Bàng", 62, 484, 484, 72, 62, 94, 68, "res://assets/ui/phung_hung.png", "phung_hung")
	_add_roster100_hero(18, "Khúc Thừa Dụ", "Hồng Bàng", 70, 500, 500, 78, 66, 58, 58, "res://assets/ui/khuc_thua_du.png", "khuc_thua_du")
	_add_roster100_hero(19, "Khúc Hạo", "Hồng Bàng", 60, 480, 480, 83, 69, 62, 64, "res://assets/ui/khuc_hao.png", "khuc_hao")
	_add_roster100_hero(22, "Ngô Quyền", "Hồng Bàng", 47, 454, 454, 62, 74, 82, 92, "res://assets/ui/ngo_quyen.png", "ngo_quyen")
	_add_roster100_hero(30, "Đinh Bộ Lĩnh", "Hồng Bàng", 56, 472, 472, 67, 77, 86, 68, "res://assets/ui/dinh_bo_linh.png", "dinh_bo_linh")
	_add_roster100_hero(33, "Nguyễn Bặc", "Thăng Long", 55, 470, 470, 94, 62, 46, 76, "res://assets/ui/nguyen_bac.png", "nguyen_bac")
	_add_roster100_hero(32, "Đinh Điền", "Thăng Long", 60, 480, 480, 73, 65, 50, 82, "res://assets/ui/dinh_dien.png", "dinh_dien")
	_add_roster100_hero(31, "Đinh Liễn", "Thăng Long", 35, 430, 430, 89, 59, 42, 70, "res://assets/ui/dinh_lien.png", "dinh_lien")
	_add_roster100_hero(35, "Lê Hoàn", "Thăng Long", 65, 490, 490, 72, 80, 90, 74, "res://assets/ui/le_hoan.png", "le_hoan")
	_add_roster100_hero(38, "Đào Cam Mộc", "Thăng Long", 60, 480, 480, 53, 89, 88, 46, "res://assets/ui/dao_cam_moc.png", "dao_cam_moc")
	_add_roster100_hero(36, "Dương Vân Nga", "Thăng Long", 52, 464, 464, 55, 75, 68, 28, "res://assets/ui/duong_van_nga.png", "duong_van_nga")
	_add_roster100_hero(39, "Lý Công Uẩn", "Thăng Long", 54, 468, 468, 82, 86, 70, 86, "res://assets/ui/ly_cong_uan.png", "ly_cong_uan")
	_add_roster100_hero(37, "Lê Long Đĩnh", "Thăng Long", 24, 408, 334, 72, 58, 35, 68, "res://assets/ui/le_long_dinh.png", "le_long_dinh")
	_add_roster100_hero(40, "Lý Phật Mã", "Thăng Long", 54, 468, 468, 87, 89, 74, 92, "res://assets/ui/ly_phat_ma.png", "ly_phat_ma")
	_add_roster100_hero(47, "Lý Thường Kiệt", "Thăng Long", 86, 532, 532, 92, 88, 76, 95, "res://assets/ui/ly_thuong_kiet.png", "ly_thuong_kiet")
	_add_roster100_hero(41, "Lý Nhật Tôn", "Thăng Long", 46, 452, 452, 62, 62, 78, 68, "res://assets/ui/ly_nhat_ton.png", "ly_nhat_ton")
	_add_roster100_hero(45, "Thân Cảnh Phúc", "Thăng Long", 55, 470, 470, 88, 74, 62, 58, "res://assets/ui/than_canh_phuc.png", "than_canh_phuc")
	_add_roster100_hero(43, "Ỷ Lan", "Thăng Long", 72, 504, 504, 47, 87, 84, 52, "res://assets/ui/y_lan.png", "y_lan")
	_add_roster100_hero(42, "Lý Đạo Thành", "Thăng Long", 70, 500, 500, 52, 90, 88, 20, "res://assets/ui/ly_dao_thanh.png", "ly_dao_thanh")
	_add_roster100_hero(46, "Tô Hiến Thành", "Thăng Long", 70, 500, 500, 34, 96, 62, 32, "res://assets/ui/to_hien_thanh.png", "to_hien_thanh")
	_add_roster100_hero(206, "Ngô Sĩ Liên", "Thăng Long", 70, 500, 500, 49, 79, 74, 50, "res://assets/ui/ngo_si_lien.png", "ngo_si_lien")
	_add_roster100_hero(207, "Lương Thế Vinh", "Thăng Long", 55, 470, 470, 54, 82, 78, 18, "res://assets/ui/luong_the_vinh.png", "luong_the_vinh")
	_add_roster100_hero(204, "Lê Thánh Tông", "Thăng Long", 55, 470, 470, 62, 92, 96, 88, "res://assets/ui/le_thanh_tong.png", "le_thanh_tong")
	_add_roster100_hero(205, "Lê Hiến Tông", "Thăng Long", 43, 446, 446, 62, 80, 74, 74, "res://assets/ui/le_hien_tong.png", "le_hien_tong")
	_add_roster100_hero(210, "Nguyễn Kim", "Thăng Long", 77, 514, 514, 95, 47, 62, 88, "res://assets/ui/nguyen_kim.png", "nguyen_kim")
	_add_roster100_hero(208, "Mạc Đăng Dung", "Thăng Long", 58, 476, 476, 77, 89, 86, 92, "res://assets/ui/mac_dang_dung.png", "mac_dang_dung")
	_add_roster100_hero(209, "Nguyễn Bỉnh Khiêm", "Thăng Long", 94, 548, 548, 30, 98, 88, 20, "res://assets/ui/nguyen_binh_khiem.png", "nguyen_binh_khiem")
	_add_roster100_hero(213, "Mạc Đăng Doanh", "Thăng Long", 50, 460, 460, 72, 74, 78, 92, "res://assets/ui/mac_dang_doanh.png", "mac_dang_doanh")
	_add_roster100_hero(211, "Trịnh Kiểm", "Thăng Long", 67, 494, 494, 74, 50, 66, 52, "res://assets/ui/trinh_kiem.png", "trinh_kiem")
	_add_roster100_hero(212, "Trịnh Tùng", "Thăng Long", 73, 506, 506, 79, 53, 70, 58, "res://assets/ui/trinh_tung.png", "trinh_tung")
	_add_roster100_hero(49, "Trần Thủ Độ", "Đông A", 70, 500, 500, 40, 72, 66, 26, "res://assets/ui/tran_thu_do.png", "tran_thu_do")
	_add_roster100_hero(48, "Trần Cảnh", "Đông A", 59, 478, 478, 77, 65, 78, 74, "res://assets/ui/tran_canh.png", "tran_canh")
	_add_roster100_hero(53, "Trần Quốc Tuấn", "Đông A", 66, 492, 492, 88, 92, 72, 98, "res://assets/ui/tran_hung_dao.png", "tran_hung_dao")
	_add_roster100_hero(51, "Trần Thánh Tông", "Đông A", 50, 460, 460, 87, 71, 86, 86, "res://assets/ui/tran_hoang.png", "tran_hoang")
	_add_roster100_hero(58, "Trần Khánh Dư", "Đông A", 70, 500, 500, 86, 66, 66, 76, "res://assets/ui/tran_khanh_du.png", "tran_khanh_du")
	_add_roster100_hero(54, "Trần Quang Khải", "Đông A", 51, 462, 462, 92, 54, 50, 52, "res://assets/ui/tran_quang_khai.png", "tran_quang_khai")
	_add_roster100_hero(60, "Yết Kiêu", "Đông A", 60, 480, 480, 96, 72, 74, 88, "res://assets/ui/yet_kieu.png", "yet_kieu")
	_add_roster100_hero(55, "Trần Nhật Duật", "Đông A", 76, 512, 512, 97, 57, 54, 58, "res://assets/ui/tran_nhat_duat.png", "tran_nhat_duat")
	_add_roster100_hero(59, "Phạm Ngũ Lão", "Đông A", 66, 492, 492, 91, 69, 70, 82, "res://assets/ui/pham_ngu_lao.png", "pham_ngu_lao")
	_add_roster100_hero(61, "Dã Tượng", "Đông A", 60, 480, 480, 75, 75, 42, 52, "res://assets/ui/da_tuong.png", "da_tuong")
	_add_roster100_hero(52, "Trần Nhân Tông", "Đông A", 51, 462, 462, 62, 74, 90, 92, "res://assets/ui/tran_kham.png", "tran_kham")
	_add_roster100_hero(57, "Trần Bình Trọng", "Đông A", 26, 412, 412, 81, 63, 62, 70, "res://assets/ui/tran_binh_trong.png", "tran_binh_trong")
	_add_roster100_hero(56, "Trần Quốc Toản", "Đông A", 18, 396, 396, 76, 60, 58, 64, "res://assets/ui/tran_quoc_toan.png", "tran_quoc_toan")
	_add_roster100_hero(69, "Mạc Đĩnh Chi", "Đông A", 73, 506, 506, 54, 88, 88, 34, "res://assets/ui/mac_dinh_chi.png", "mac_dinh_chi")
	_add_roster100_hero(68, "Trương Hán Siêu", "Đông A", 70, 500, 500, 49, 85, 84, 28, "res://assets/ui/truong_han_sieu.png", "truong_han_sieu")
	_add_roster100_hero(67, "Chu Văn An", "Đông A", 88, 536, 536, 35, 96, 95, 25, "res://assets/ui/chu_van_an.png", "chu_van_an")
	_add_roster100_hero(76, "Hồ Quý Ly", "Đông A", 81, 522, 522, 55, 90, 88, 70, "res://assets/ui/ho_quy_ly.png", "ho_quy_ly")
	_add_roster100_hero(88, "Lê Lai", "Đông A", 35, 430, 430, 73, 67, 46, 70, "res://assets/ui/le_lai.png", "le_lai")
	_add_roster100_hero(82, "Đặng Tất", "Đông A", 55, 470, 470, 84, 58, 70, 52, "res://assets/ui/dang_tat.png", "dang_tat")
	_add_roster100_hero(81, "Đặng Dung", "Đông A", 40, 440, 440, 79, 55, 66, 88, "res://assets/ui/dang_dung.png", "dang_dung")
	_add_roster100_hero(78, "Hồ Nguyên Trừng", "Đông A", 73, 506, 506, 36, 94, 62, 46, "res://assets/ui/ho_nguyen_trung.png", "ho_nguyen_trung")
	_add_roster100_hero(87, "Nguyễn Trãi", "Đông A", 58, 476, 476, 38, 97, 90, 35, "res://assets/ui/nguyen_trai.png", "nguyen_trai")
	_add_roster100_hero(86, "Lê Lợi", "Đông A", 49, 458, 458, 87, 65, 74, 74, "res://assets/ui/le_loi.png", "le_loi")
	_add_roster100_hero(90, "Lưu Nhân Chú", "Đông A", 50, 460, 460, 83, 73, 54, 82, "res://assets/ui/luu_nhan_chu.png", "luu_nhan_chu")
	_add_roster100_hero(89, "Trần Nguyên Hãn", "Đông A", 43, 446, 446, 78, 70, 50, 76, "res://assets/ui/tran_nguyen_han.png", "tran_nguyen_han")
	_add_roster100_hero(234, "Trịnh Tráng", "Cận Đại", 55, 470, 470, 84, 60, 66, 82, "res://assets/ui/trinh_trang.png", "trinh_trang")
	_add_roster100_hero(214, "Nguyễn Hữu Cảnh", "Cận Đại", 50, 460, 460, 88, 38, 58, 88, "res://assets/ui/nguyen_huu_canh.png", "nguyen_huu_canh")
	_add_roster100_hero(216, "Đoàn Thị Điểm", "Cận Đại", 43, 446, 446, 58, 72, 68, 30, "res://assets/ui/doan_thi_diem.png", "doan_thi_diem")
	_add_roster100_hero(236, "Hoàng Ngũ Phúc", "Cận Đại", 65, 490, 490, 94, 66, 74, 52, "res://assets/ui/hoang_ngu_phuc.png", "hoang_ngu_phuc")
	_add_roster100_hero(215, "Lê Quý Đôn", "Cận Đại", 58, 476, 476, 35, 98, 85, 25, "res://assets/ui/le_quy_don.png", "le_quy_don")
	_add_roster100_hero(235, "Trịnh Sâm", "Cận Đại", 43, 446, 446, 89, 63, 70, 88, "res://assets/ui/trinh_sam.png", "trinh_sam")
	_add_roster100_hero(217, "Nguyễn Nhạc", "Cận Đại", 50, 460, 460, 67, 89, 78, 92, "res://assets/ui/nguyen_nhac.png", "nguyen_nhac")
	_add_roster100_hero(222, "Ngô Văn Sở", "Cận Đại", 50, 460, 460, 76, 62, 54, 52, "res://assets/ui/ngo_van_so.png", "ngo_van_so")
	_add_roster100_hero(220, "Bùi Thị Xuân", "Cận Đại", 50, 460, 460, 92, 56, 46, 82, "res://assets/ui/bui_thi_xuan.png", "bui_thi_xuan")
	_add_roster100_hero(218, "Nguyễn Huệ", "Cận Đại", 40, 440, 440, 94, 90, 78, 97, "res://assets/ui/nguyen_hue.png", "nguyen_hue")
	_add_roster100_hero(219, "Nguyễn Lữ", "Cận Đại", 35, 430, 430, 77, 65, 86, 74, "res://assets/ui/nguyen_lu.png", "nguyen_lu")
	_add_roster100_hero(221, "Trần Quang Diệu", "Cận Đại", 50, 460, 460, 97, 59, 50, 88, "res://assets/ui/tran_quang_dieu.png", "tran_quang_dieu")
	_add_roster100_hero(223, "Nguyễn Ánh", "Cận Đại", 58, 476, 476, 78, 82, 80, 90, "res://assets/ui/nguyen_anh.png", "nguyen_anh")
	_add_roster100_hero(224, "Nguyễn Du", "Cận Đại", 54, 468, 468, 30, 95, 70, 15, "res://assets/ui/nguyen_du.png", "nguyen_du")
	_add_roster100_hero(225, "Nguyễn Công Trứ", "Cận Đại", 81, 522, 522, 91, 71, 66, 70, "res://assets/ui/nguyen_cong_tru.png", "nguyen_cong_tru")
	_add_roster100_hero(238, "Phan Thanh Giản", "Cận Đại", 71, 502, 502, 56, 86, 88, 48, "res://assets/ui/phan_thanh_gian.png", "phan_thanh_gian")
	_add_roster100_hero(229, "Nguyễn Tri Phương", "Cận Đại", 73, 506, 506, 85, 45, 46, 52, "res://assets/ui/nguyen_tri_phuong.png", "nguyen_tri_phuong")
	_add_roster100_hero(226, "Cao Bá Quát", "Cận Đại", 46, 452, 452, 52, 76, 74, 52, "res://assets/ui/cao_ba_quat.png", "cao_ba_quat")
	_add_roster100_hero(227, "Trương Định", "Cận Đại", 44, 448, 448, 75, 39, 74, 82, "res://assets/ui/truong_dinh.png", "truong_dinh")
	_add_roster100_hero(231, "Nguyễn Đình Chiểu", "Cận Đại", 66, 492, 492, 28, 92, 78, 15, "res://assets/ui/nguyen_dinh_chieu.png", "nguyen_dinh_chieu")
	_add_roster100_hero(233, "Phạm Bành", "Cận Đại", 60, 480, 480, 59, 97, 68, 18, "res://assets/ui/pham_banh.png", "pham_banh")
	_add_roster100_hero(230, "Hoàng Diệu", "Cận Đại", 53, 466, 466, 90, 48, 50, 58, "res://assets/ui/hoang_dieu.png", "hoang_dieu")
	_add_roster100_hero(237, "Nguyễn Trường Tộ", "Cận Đại", 43, 446, 446, 51, 83, 84, 42, "res://assets/ui/nguyen_truong_to.png", "nguyen_truong_to")
	_add_roster100_hero(228, "Nguyễn Trung Trực", "Cận Đại", 30, 420, 420, 80, 42, 42, 88, "res://assets/ui/nguyen_trung_truc.png", "nguyen_trung_truc")
	_add_roster100_hero(232, "Đinh Công Tráng", "Cận Đại", 43, 446, 446, 74, 54, 58, 70, "res://assets/ui/dinh_cong_trang.png", "dinh_cong_trang")

func _add_roster100_hero(id: int, name: String, faction: String, tuoi_tho: int, max_hp: int, starting_hp: int, vo: int, tri: int, chinh: int, thong: int, avatar_path: String, slug: String) -> void:
	var skills: Array = []
	if SKILL_DESC_SOURCE_100.has(name):
		var _rows2: Array = SKILL_DESC_SOURCE_100[name]
		for i in mini(_rows2.size(), 2):
			skills.append({"id": "", "slot": i + 1, "name": str(_rows2[i][0]), "desc": str(_rows2[i][1]), "origin": str(_rows2[i][2]) if _rows2[i].size() > 2 else ""})
	var h := {
		"id": id,
		"name": name,
		"faction": faction,
		"tuoi_tho": tuoi_tho,
		"maxHp": max_hp,
		"max_hp": max_hp,
		"starting_hp": starting_hp,
		"startingHp": starting_hp,
		"hp": starting_hp,
		"vo": vo,
		"tri": tri,
		"chinh": chinh,
		"thong": thong,
		"soldiers": thong,
		"attributes": {"vo": vo, "tri": tri, "chinh": chinh, "thong": thong},
		"skills": skills,
		"avatarPath": avatar_path,
		"slug": slug,
		"history_year": int(HERO_HISTORY_YEAR.get(name, [0, 0])[0]),
		"history_order": int(HERO_HISTORY_YEAR.get(name, [0, 0])[1]),
	}
	hero_dict[id] = h
	all_heroes.append(h)

# Bể tướng 100 — 4 phe x 25 (be_tuong100_4phe25_v1): một nguồn theo danh sách Lại Bộ.
# hero_id=0 là tướng chưa có trong roster chơi hiện tại: không bịa asset/skill/sở hữu,
# không hiện trong lưới chọn cho tới khi server cấp tướng thật và cờ ẩn được gỡ.
# Hồng Bàng 101-110 (server 2d2450f) đã có tướng thật: hiện khi server cấp bể/sở hữu.
const HERO_FACTION_POOL_100 := {
	"Hồng Bàng": [
		{"name": "Lạc Long Quân", "hero_id": 101, "slug": "lac_long_quan"},
		{"name": "Âu Cơ", "hero_id": 102, "slug": "au_co"},
		{"name": "Hùng Vương", "hero_id": 103, "slug": "hung_vuong"},
		{"name": "Sơn Tinh", "hero_id": 104, "slug": "son_tinh"},
		{"name": "Thủy Tinh", "hero_id": 105, "slug": "thuy_tinh"},
		{"name": "Thánh Gióng", "hero_id": 106, "slug": "thanh_giong"},
		{"name": "Chử Đồng Tử", "hero_id": 107, "slug": "chu_dong_tu"},
		{"name": "Mai An Tiêm", "hero_id": 108, "slug": "mai_an_tiem"},
		{"name": "Thạch Sanh", "hero_id": 109, "slug": "thach_sanh"},
		{"name": "An Dương Vương", "hero_id": 110, "slug": "an_duong_vuong"},
		{"name": "Cao Lỗ", "hero_id": 1, "slug": "cao_lo"},
		{"name": "Mỵ Châu", "hero_id": 201, "slug": "my_chau"},
		{"name": "Thi Sách", "hero_id": 3, "slug": "thi_sach"},
		{"name": "Trưng Trắc", "hero_id": 202, "slug": "trung_trac"},
		{"name": "Trưng Nhị", "hero_id": 203, "slug": "trung_nhi"},
		{"name": "Lê Chân", "hero_id": 4, "slug": "le_chan"},
		{"name": "Triệu Thị Trinh", "hero_id": 9, "slug": "ba_trieu"},
		{"name": "Lý Bí", "hero_id": 10, "slug": "ly_bi"},
		{"name": "Triệu Quang Phục", "hero_id": 14, "slug": "trieu_quang_phuc"},
		{"name": "Mai Thúc Loan", "hero_id": 17, "slug": "mai_thuc_loan"},
		{"name": "Phùng Hưng", "hero_id": 15, "slug": "phung_hung"},
		{"name": "Khúc Thừa Dụ", "hero_id": 18, "slug": "khuc_thua_du"},
		{"name": "Khúc Hạo", "hero_id": 19, "slug": "khuc_hao"},
		{"name": "Ngô Quyền", "hero_id": 22, "slug": "ngo_quyen"},
		{"name": "Đinh Bộ Lĩnh", "hero_id": 30, "slug": "dinh_bo_linh"},
	],
	"Thăng Long": [
		{"name": "Nguyễn Bặc", "hero_id": 33, "slug": "nguyen_bac"},
		{"name": "Đinh Điền", "hero_id": 32, "slug": "dinh_dien"},
		{"name": "Đinh Liễn", "hero_id": 31, "slug": "dinh_lien"},
		{"name": "Lê Hoàn", "hero_id": 35, "slug": "le_hoan"},
		{"name": "Đào Cam Mộc", "hero_id": 38, "slug": "dao_cam_moc"},
		{"name": "Dương Vân Nga", "hero_id": 36, "slug": "duong_van_nga"},
		{"name": "Lý Công Uẩn", "hero_id": 39, "slug": "ly_cong_uan"},
		{"name": "Lê Long Đĩnh", "hero_id": 37, "slug": "le_long_dinh"},
		{"name": "Lý Phật Mã", "hero_id": 40, "slug": "ly_phat_ma"},
		{"name": "Lý Thường Kiệt", "hero_id": 47, "slug": "ly_thuong_kiet"},
		{"name": "Lý Nhật Tôn", "hero_id": 41, "slug": "ly_nhat_ton"},
		{"name": "Thân Cảnh Phúc", "hero_id": 45, "slug": "than_canh_phuc"},
		{"name": "Ỷ Lan", "hero_id": 43, "slug": "y_lan"},
		{"name": "Lý Đạo Thành", "hero_id": 42, "slug": "ly_dao_thanh"},
		{"name": "Tô Hiến Thành", "hero_id": 46, "slug": "to_hien_thanh"},
		{"name": "Ngô Sĩ Liên", "hero_id": 206, "slug": "ngo_si_lien"},
		{"name": "Lương Thế Vinh", "hero_id": 207, "slug": "luong_the_vinh"},
		{"name": "Lê Thánh Tông", "hero_id": 204, "slug": "le_thanh_tong"},
		{"name": "Lê Hiến Tông", "hero_id": 205, "slug": "le_hien_tong"},
		{"name": "Nguyễn Kim", "hero_id": 210, "slug": "nguyen_kim"},
		{"name": "Mạc Đăng Dung", "hero_id": 208, "slug": "mac_dang_dung"},
		{"name": "Nguyễn Bỉnh Khiêm", "hero_id": 209, "slug": "nguyen_binh_khiem"},
		{"name": "Mạc Đăng Doanh", "hero_id": 213, "slug": "mac_dang_doanh"},
		{"name": "Trịnh Kiểm", "hero_id": 211, "slug": "trinh_kiem"},
		{"name": "Trịnh Tùng", "hero_id": 212, "slug": "trinh_tung"},
	],
	"Đông A": [
		{"name": "Trần Thủ Độ", "hero_id": 49, "slug": "tran_thu_do"},
		{"name": "Trần Cảnh", "hero_id": 48, "slug": "tran_canh"},
		{"name": "Trần Quốc Tuấn", "hero_id": 53, "slug": "tran_hung_dao"},
		{"name": "Trần Thánh Tông", "hero_id": 51, "slug": "tran_hoang"},
		{"name": "Trần Khánh Dư", "hero_id": 58, "slug": "tran_khanh_du"},
		{"name": "Trần Quang Khải", "hero_id": 54, "slug": "tran_quang_khai"},
		{"name": "Yết Kiêu", "hero_id": 60, "slug": "yet_kieu"},
		{"name": "Trần Nhật Duật", "hero_id": 55, "slug": "tran_nhat_duat"},
		{"name": "Phạm Ngũ Lão", "hero_id": 59, "slug": "pham_ngu_lao"},
		{"name": "Dã Tượng", "hero_id": 61, "slug": "da_tuong"},
		{"name": "Trần Nhân Tông", "hero_id": 52, "slug": "tran_kham"},
		{"name": "Trần Bình Trọng", "hero_id": 57, "slug": "tran_binh_trong"},
		{"name": "Trần Quốc Toản", "hero_id": 56, "slug": "tran_quoc_toan"},
		{"name": "Mạc Đĩnh Chi", "hero_id": 69, "slug": "mac_dinh_chi"},
		{"name": "Trương Hán Siêu", "hero_id": 68, "slug": "truong_han_sieu"},
		{"name": "Chu Văn An", "hero_id": 67, "slug": "chu_van_an"},
		{"name": "Hồ Quý Ly", "hero_id": 76, "slug": "ho_quy_ly"},
		{"name": "Lê Lai", "hero_id": 88, "slug": "le_lai"},
		{"name": "Đặng Tất", "hero_id": 82, "slug": "dang_tat"},
		{"name": "Đặng Dung", "hero_id": 81, "slug": "dang_dung"},
		{"name": "Hồ Nguyên Trừng", "hero_id": 78, "slug": "ho_nguyen_trung"},
		{"name": "Nguyễn Trãi", "hero_id": 87, "slug": "nguyen_trai"},
		{"name": "Lê Lợi", "hero_id": 86, "slug": "le_loi"},
		{"name": "Lưu Nhân Chú", "hero_id": 90, "slug": "luu_nhan_chu"},
		{"name": "Trần Nguyên Hãn", "hero_id": 89, "slug": "tran_nguyen_han"},
	],
	"Cận Đại": [
		{"name": "Trịnh Tráng", "hero_id": 234, "slug": "trinh_trang"},
		{"name": "Nguyễn Hữu Cảnh", "hero_id": 214, "slug": "nguyen_huu_canh"},
		{"name": "Đoàn Thị Điểm", "hero_id": 216, "slug": "doan_thi_diem"},
		{"name": "Hoàng Ngũ Phúc", "hero_id": 236, "slug": "hoang_ngu_phuc"},
		{"name": "Lê Quý Đôn", "hero_id": 215, "slug": "le_quy_don"},
		{"name": "Trịnh Sâm", "hero_id": 235, "slug": "trinh_sam"},
		{"name": "Nguyễn Nhạc", "hero_id": 217, "slug": "nguyen_nhac"},
		{"name": "Ngô Văn Sở", "hero_id": 222, "slug": "ngo_van_so"},
		{"name": "Bùi Thị Xuân", "hero_id": 220, "slug": "bui_thi_xuan"},
		{"name": "Nguyễn Huệ", "hero_id": 218, "slug": "nguyen_hue"},
		{"name": "Nguyễn Lữ", "hero_id": 219, "slug": "nguyen_lu"},
		{"name": "Trần Quang Diệu", "hero_id": 221, "slug": "tran_quang_dieu"},
		{"name": "Nguyễn Ánh", "hero_id": 223, "slug": "nguyen_anh"},
		{"name": "Nguyễn Du", "hero_id": 224, "slug": "nguyen_du"},
		{"name": "Nguyễn Công Trứ", "hero_id": 225, "slug": "nguyen_cong_tru"},
		{"name": "Phan Thanh Giản", "hero_id": 238, "slug": "phan_thanh_gian"},
		{"name": "Nguyễn Tri Phương", "hero_id": 229, "slug": "nguyen_tri_phuong"},
		{"name": "Cao Bá Quát", "hero_id": 226, "slug": "cao_ba_quat"},
		{"name": "Trương Định", "hero_id": 227, "slug": "truong_dinh"},
		{"name": "Nguyễn Đình Chiểu", "hero_id": 231, "slug": "nguyen_dinh_chieu"},
		{"name": "Phạm Bành", "hero_id": 233, "slug": "pham_banh"},
		{"name": "Hoàng Diệu", "hero_id": 230, "slug": "hoang_dieu"},
		{"name": "Nguyễn Trường Tộ", "hero_id": 237, "slug": "nguyen_truong_to"},
		{"name": "Nguyễn Trung Trực", "hero_id": 228, "slug": "nguyen_trung_truc"},
		{"name": "Đinh Công Tráng", "hero_id": 232, "slug": "dinh_cong_trang"},
	],
}
const HERO_HISTORY_YEAR := {
	"Lạc Long Quân": [-3000, 1],
	"Âu Cơ": [-2999, 2],
	"Hùng Vương": [-2879, 3],
	"Sơn Tinh": [-2700, 4],
	"Thủy Tinh": [-2699, 5],
	"Thánh Gióng": [-2600, 6],
	"Chử Đồng Tử": [-2500, 7],
	"Mai An Tiêm": [-2400, 8],
	"Thạch Sanh": [-2300, 9],
	"An Dương Vương": [-257, 10],
	"Cao Lỗ": [-250, 11],
	"Mỵ Châu": [-240, 12],
	"Thi Sách": [10, 13],
	"Trưng Trắc": [14, 14],
	"Trưng Nhị": [14, 15],
	"Lê Chân": [20, 16],
	"Triệu Thị Trinh": [226, 17],
	"Lý Bí": [503, 18],
	"Triệu Quang Phục": [524, 19],
	"Mai Thúc Loan": [670, 20],
	"Phùng Hưng": [761, 21],
	"Khúc Thừa Dụ": [830, 22],
	"Khúc Hạo": [860, 23],
	"Ngô Quyền": [897, 24],
	"Đinh Bộ Lĩnh": [924, 25],
	"Nguyễn Bặc": [924, 1],
	"Đinh Điền": [924, 2],
	"Đinh Liễn": [940, 3],
	"Lê Hoàn": [941, 4],
	"Đào Cam Mộc": [945, 5],
	"Dương Vân Nga": [952, 6],
	"Lý Công Uẩn": [974, 7],
	"Lê Long Đĩnh": [986, 8],
	"Lý Phật Mã": [1000, 9],
	"Lý Thường Kiệt": [1019, 10],
	"Lý Nhật Tôn": [1023, 11],
	"Thân Cảnh Phúc": [1031, 12],
	"Ỷ Lan": [1044, 13],
	"Lý Đạo Thành": [1053, 14],
	"Tô Hiến Thành": [1102, 15],
	"Ngô Sĩ Liên": [1400, 16],
	"Lương Thế Vinh": [1441, 17],
	"Lê Thánh Tông": [1442, 18],
	"Lê Hiến Tông": [1461, 19],
	"Nguyễn Kim": [1468, 20],
	"Mạc Đăng Dung": [1483, 21],
	"Nguyễn Bỉnh Khiêm": [1491, 22],
	"Mạc Đăng Doanh": [1500, 23],
	"Trịnh Kiểm": [1503, 24],
	"Trịnh Tùng": [1550, 25],
	"Trần Thủ Độ": [1194, 1],
	"Trần Cảnh": [1218, 2],
	"Trần Quốc Tuấn": [1228, 3],
	"Trần Thánh Tông": [1240, 4],
	"Trần Khánh Dư": [1240, 5],
	"Trần Quang Khải": [1241, 6],
	"Yết Kiêu": [1242, 7],
	"Trần Nhật Duật": [1255, 8],
	"Phạm Ngũ Lão": [1255, 9],
	"Dã Tượng": [1256, 10],
	"Trần Nhân Tông": [1258, 11],
	"Trần Bình Trọng": [1259, 12],
	"Trần Quốc Toản": [1267, 13],
	"Mạc Đĩnh Chi": [1272, 14],
	"Trương Hán Siêu": [1274, 15],
	"Chu Văn An": [1292, 16],
	"Hồ Quý Ly": [1336, 17],
	"Lê Lai": [1355, 18],
	"Đặng Tất": [1357, 19],
	"Đặng Dung": [1373, 20],
	"Hồ Nguyên Trừng": [1374, 21],
	"Nguyễn Trãi": [1380, 22],
	"Lê Lợi": [1385, 23],
	"Lưu Nhân Chú": [1385, 24],
	"Trần Nguyên Hãn": [1390, 25],
	"Trịnh Tráng": [1577, 1],
	"Nguyễn Hữu Cảnh": [1650, 2],
	"Đoàn Thị Điểm": [1705, 3],
	"Hoàng Ngũ Phúc": [1713, 4],
	"Lê Quý Đôn": [1726, 5],
	"Trịnh Sâm": [1739, 6],
	"Nguyễn Nhạc": [1743, 7],
	"Ngô Văn Sở": [1747, 8],
	"Bùi Thị Xuân": [1752, 9],
	"Nguyễn Huệ": [1753, 10],
	"Nguyễn Lữ": [1754, 11],
	"Trần Quang Diệu": [1760, 12],
	"Nguyễn Ánh": [1762, 13],
	"Nguyễn Du": [1765, 14],
	"Nguyễn Công Trứ": [1778, 15],
	"Phan Thanh Giản": [1796, 16],
	"Nguyễn Tri Phương": [1800, 17],
	"Cao Bá Quát": [1809, 18],
	"Trương Định": [1820, 19],
	"Nguyễn Đình Chiểu": [1822, 20],
	"Phạm Bành": [1827, 21],
	"Hoàng Diệu": [1829, 22],
	"Nguyễn Trường Tộ": [1830, 23],
	"Nguyễn Trung Trực": [1838, 24],
	"Đinh Công Tráng": [1842, 25],
}
const HERO_FACTION_POOL_ORDER: Array[String] = ["Hồng Bàng", "Thăng Long", "Đông A", "Cận Đại"]

static func get_faction_pool_100() -> Dictionary:
	return HERO_FACTION_POOL_100.duplicate(true)

static func get_faction_pool_counts() -> Dictionary:
	var counts: Dictionary = {}
	for fac_name in HERO_FACTION_POOL_ORDER:
		var entries: Array = HERO_FACTION_POOL_100.get(fac_name, [])
		counts[fac_name] = entries.size()
	return counts

static func get_hero_pool_faction(hero_id: int) -> String:
	if hero_id <= 0:
		return ""
	for fac_name in HERO_FACTION_POOL_ORDER:
		var entries: Array = HERO_FACTION_POOL_100.get(fac_name, [])
		for entry_value in entries:
			var entry: Dictionary = entry_value
			if int(entry.get("hero_id", 0)) == hero_id:
				return fac_name
	return ""
# DD72/DD86/DD95: mot nguon roster — chi hero_id co that trong pool 100
# (62 ma hien tai gom 101-110; 38 o hero_id=0 chua mo; 48 ma legacy
# 1-100 ngoai pool va 111-148 khong phai roster). Cam guard cung <=100:
# no chan oan 101-110 va nhan oan legacy. Pool doi thi helper doi theo.
static func is_roster_hero_id(hero_id: int) -> bool:
	return hero_id > 0 and get_hero_pool_faction(hero_id) != ""

static func roster_hero_ids() -> Array[int]:
	var out: Array[int] = []
	for fac_name in HERO_FACTION_POOL_ORDER:
		var entries: Array = HERO_FACTION_POOL_100.get(fac_name, [])
		for entry_value in entries:
			var hid := int((entry_value as Dictionary).get("hero_id", 0))
			if hid > 0 and not out.has(hid):
				out.append(hid)
	out.sort()
	return out

# Ho so roster that; ma ngoai roster tra {} (fail-closed) thay vi
# get_hero() fallback tuong 47 lang le. get_hero giu cho hien thi lich su.
func get_roster_hero(id: int) -> Dictionary:
	if is_roster_hero_id(id) and hero_dict.has(id):
		return hero_dict[id]
	return {}

static func get_faction_full_name(faction: String) -> String:
	match faction:
		"Hồng Bàng": return "Hồng Bàng"
		"Thăng Long": return "Thăng Long"
		"Đông A": return "Đông A"
		"Cận Đại": return "Cận Đại"
		_: return faction

static func get_faction_color(faction: String) -> Color:
	match faction:
		"Hồng Bàng": return Color(0.15, 0.85, 0.55, 1.0)
		"Thăng Long": return Color(0.15, 0.75, 0.95, 1.0)
		"Đông A": return Color(0.95, 0.45, 0.2, 1.0)
		"Cận Đại": return Color(0.98, 0.72, 0.25, 1.0)
		_: return Color(0.85, 0.85, 0.85, 1.0)

# nen-phe-133: nền hồ sơ một nguồn bốn phe mới; Cận Đại nền trắng nhuộm kim
# tách khỏi vàng mặc định cũ, phe lạ/rỗng nền trắng trung tính.
static func get_faction_bg_path(faction: String) -> String:
	match faction:
		"Hồng Bàng": return "res://assets/ui/hero_backgrounds/bg_hero_green.png"
		"Thăng Long": return "res://assets/ui/hero_backgrounds/bg_hero_blue.png"
		"Đông A": return "res://assets/ui/hero_backgrounds/bg_hero_red.png"
		"Cận Đại": return "res://assets/ui/hero_backgrounds/bg_hero_white.png"
		_: return "res://assets/ui/hero_backgrounds/bg_hero_white.png"

static func get_faction_bg_tint(faction: String) -> Color:
	var c: Color = get_faction_color(faction)
	return Color(c.r, c.g, c.b, 0.55)

# nen-phe-133: manifest skin một nguồn đúng 100 pool (poolIndex 1..100).
# hero_id=0 la Chua mo: skin_id rong, khong bia asset/so huu/equip.
static func get_pool_skin_manifest() -> Array:
	var out: Array = []
	var idx := 0
	for fac_name in HERO_FACTION_POOL_ORDER:
		var entries: Array = HERO_FACTION_POOL_100.get(fac_name, [])
		for entry_value in entries:
			idx += 1
			var entry: Dictionary = entry_value
			var hid := int(entry.get("hero_id", 0))
			var skin_id := ""
			var tex_path := ""
			if hid > 0:
				for sk in HERO_SKINS_DATA.get(hid, []):
					if str(sk.get("tier", "")).to_lower() != "đặc biệt":
						skin_id = str(sk.get("id", ""))
						tex_path = str(sk.get("texture_path", ""))
						break
			out.append({"pool_index": idx, "faction": fac_name, "name": str(entry.get("name", "")), "hero_id": hid, "skin_id": skin_id, "texture_path": tex_path, "status": "ready" if hid > 0 and skin_id != "" else "chua_mo"})
	return out

const FEMALE_HERO_IDS: Array[int] = [4, 9, 36, 43, 102, 201, 202, 203, 216, 220]
const FEMALE_HERO_NAMES := [
	"lê chân", "triệu thị trinh", "bà triệu", "dương vân nga", "ỷ lan", "âu cơ", "mỵ châu", "trưng trắc", "trưng nhị", "đoàn thị điểm", "bùi thị xuân"
]
const FEMALE_HERO_SLUGS := [
	"le_chan", "ba_trieu", "duong_van_nga", "y_lan", "au_co", "my_chau", "trung_trac", "trung_nhi", "doan_thi_diem", "bui_thi_xuan"
]

func is_female_hero(hero_identifier) -> bool:
	if hero_identifier is int:
		return int(hero_identifier) in FEMALE_HERO_IDS
	elif hero_identifier is String:
		var s = str(hero_identifier).to_lower().strip_edges()
		if s in FEMALE_HERO_NAMES or s in FEMALE_HERO_SLUGS:
			return true
		for hid in FEMALE_HERO_IDS:
			if str(hid) == s or ("hero_" + str(hid)) == s:
				return true
		if hero_dict.has(hero_identifier):
			return int(hero_dict[hero_identifier].get("id", -1)) in FEMALE_HERO_IDS
	elif hero_identifier is Dictionary:
		var hid = int(hero_identifier.get("id", hero_identifier.get("hero_id", -1)))
		if hid in FEMALE_HERO_IDS:
			return true
		var hname = str(hero_identifier.get("name", hero_identifier.get("generalName", "")))
		if not hname.is_empty():
			return is_female_hero(hname)
	return false
