extends RefCounted

const Rewards = preload("res://scripts/resources/reward_database.gd")
const MUTATORS := {
	"VAN_TIEN":["Vạn Tiễn Tề Phát","Rút 3 lá mỗi lượt (lượt đầu 2 lá). Tối đa 2 Trảm/lượt từ lượt 2 (lượt đầu 1 Trảm). Bộ bài thêm 3 Mưa Tên Liên Châu."],
	"MUA_CAM_NANG":["Mưu Lược Kỳ Môn","Gấp đôi Dụng Binh, Vườn Không, Thủy Triều Rút, Xích và Mượn Gươm. Giữ nguyên số lá."],
	"HUYET_CHIEN":["Huyết Chiến 3 Phút","Giảm 1 máu và máu tối đa. Khởi đầu thêm 1 Trảm Hỏa và 1 Hủ Rượu."],
	"LIEN_HOAN_NGU_HANH":["Thủy Hỏa Liên Hoàn","Đầu lượt xích 2 người ngẫu nhiên. Trảm thường hóa Thủy ở ghế lẻ, Hỏa ở ghế chẵn."],
	"KHO_BAU_HOANG_THANH":["Kho Báu Trang Bị","Giảm 1 máu tối đa. Khởi đầu mang sẵn 1 Vũ khí và 1 Giáp hoặc Ngựa."]
}
const SEASON_START := 1796576400 # 07/12/2026 00:00 UTC+7.
const SEASON_SECONDS := 35 * 86400

static func season_id(unix := -1) -> int:
	var now := int(Time.get_unix_time_from_system()) if unix < 0 else unix
	return maxi(1, floori(float(now - SEASON_START) / SEASON_SECONDS) + 1)

static func days_left(unix := -1) -> int:
	var now := int(Time.get_unix_time_from_system()) if unix < 0 else unix
	return ceili(float(SEASON_START + season_id(now) * SEASON_SECONDS - now) / 86400)

static func weekly_mutator(unix := -1) -> String:
	var now := int(Time.get_unix_time_from_system()) if unix < 0 else unix
	var monday := Time.get_unix_time_from_datetime_string(Rewards.date_key(now, true))
	var thursday := monday + 3 * 86400
	var year: int = int(Time.get_datetime_dict_from_unix_time(thursday).year)
	var year_start := Time.get_unix_time_from_datetime_string("%d-01-01" % year)
	var week := ceili(float(thursday - year_start + 86400) / (7 * 86400))
	return MUTATORS.keys()[(week - 1) % 5]

static func brawl_deck(mutator: String) -> Array:
	var deck: Array = CardDatabase.create_deck_80()
	if mutator == "VAN_TIEN":
		var arrows := deck.filter(func(c): return int(c.get("subType", -1)) == 18)
		if not arrows.is_empty():
			var arrow: Dictionary = arrows[0]
			var extra_colors := ["Black", "Yellow", "White"]
			for idx in extra_colors.size():
				for i in deck.size():
					if int(deck[i].get("subType", -1)) == 0:
						deck[i] = arrow.duplicate(true)
						deck[i].suit = extra_colors[idx]
						deck[i].id = "%s:vt%d" % [str(arrow.id), idx + 1]
						break
		return deck
	if mutator != "MUA_CAM_NANG": return deck
	var copies := deck.filter(func(c): return int(c.get("category", c.get("cat", 0))) == 2 and int(c.get("subType", -1)) in [11,13,15,23,24])
	for card in copies:
		for i in deck.size():
			if int(deck[i].get("subType", -1)) == 0:
				deck[i] = card.duplicate(true)
				deck[i].id = str(card.id) + ":weekly"
				break
	return deck

static func tier_reward(tier: int) -> Dictionary:
	if tier < 1 or tier > 40: return {}
	if tier == 20: return {"back":true, "label":"Lưng bài Chiếu Chỉ"}
	if tier == 40: return {"skin":true, "label":"Ngoại trang Kim Diễm · Danh hiệu Thiên Hạ"}
	match tier % 10:
		1: return {"silver":300, "label":"300 Bạc"}
		2: return {"materials":{"dong_do":5}, "label":"5 Đồng Đỏ"}
		3: return {"materials":{"sat_lam_son":5}, "label":"5 Sắt Lam Sơn"}
		4, 8: return {"shards":5, "label":"5 mảnh tướng tự chọn"}
		5: return {"hero_tickets":1, "label":"1 Vé Quay Tướng"}
		6: return {"silver":600, "label":"600 Bạc"}
		7: return {"materials":{"go_lim":3,"tram_huong":3}, "label":"3 Gỗ Lim · 3 Trầm Hương"}
		9: return {"skin_tickets":1, "label":"1 Vé Skin Hoàng Gia"}
		_: return {"materials":{"ngoc_ty":1}, "label":"1 Ngọc Tỷ Vỡ"}
