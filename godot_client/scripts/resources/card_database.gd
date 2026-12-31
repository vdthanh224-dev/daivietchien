class_name CardDatabase
extends RefCounted

const CardResourceScript = preload("res://scripts/resources/card_resource.gd")

static var _cards_cache: Dictionary = {}
const WEEKLY_COLORS := {":vt1":"Black", ":vt2":"Yellow", ":vt3":"White"}

static func canonical_id(id: String) -> String:
	var value := str(id).strip_edges()
	if value.to_upper().begins_with("EQUIPMENT:"):
		value = value.substr("EQUIPMENT:".length())
	if value.to_upper().begins_with("JUDGEMENT:"):
		value = value.substr("JUDGEMENT:".length())
	return value.split(":", false, 1)[0]

static func get_card(id: String) -> Resource:
	var lookup_id := id if id.trim_prefix(canonical_id(id)) in WEEKLY_COLORS else canonical_id(id)
	if _cards_cache.has(lookup_id):
		return _cards_cache[lookup_id]
	var c = create_card_from_id(canonical_id(lookup_id))
	var suffix := lookup_id.trim_prefix(canonical_id(lookup_id))
	if WEEKLY_COLORS.has(suffix):
		c.id = lookup_id
		c.suit = WEEKLY_COLORS[suffix]
	_cards_cache[lookup_id] = c
	return c

static func get_card_info(id: String) -> Dictionary:
	var c = get_card(id)
	if c:
		return {
			"id": c.id,
			"name": c.card_name,
			"suit": c.suit,
			"rank": c.rank,
			"category": c.category,
			"subType": c.sub_type,
			"desc": c.description,
			"description": c.description,
			"range": c.attack_range
		}
	return {}

static func create_card_from_dict(data: Dictionary) -> Resource:
	var c = CardResourceScript.new()
	c.id = data.get("id", "")
	c.card_name = data.get("name", data.get("cardName", "Lá Bài"))
	c.suit = data.get("suit", "Spade")
	c.rank = _normalize_rank(data.get("rank", 0))
	c.category = int(data.get("category", data.get("cat", 0))) as CardResourceScript.CardCategory
	c.sub_type = int(data.get("subType", 0)) as CardResourceScript.CardSubType
	c.description = data.get("desc", data.get("description", ""))
	c.attack_range = int(data.get("range", data.get("attackRange", 1)))
	# The ID catalog owns card identity and classification.  This also repairs
	# stale persisted payloads such as Trầm Ảo rendered as armor or Đoản Đao as
	# a scroll before the card reaches the UI.
	var canonical := _find_catalog_card(canonical_id(c.id))
	if not canonical.is_empty():
		c.card_name = str(canonical.get("name", c.card_name))
		c.suit = str(canonical.get("suit", c.suit))
		c.rank = _normalize_rank(canonical.get("rank", c.rank))
		c.category = int(canonical.get("category", c.category)) as CardResourceScript.CardCategory
		c.sub_type = int(canonical.get("subType", c.sub_type)) as CardResourceScript.CardSubType
		c.description = str(canonical.get("desc", c.description))
		c.attack_range = int(canonical.get("range", c.attack_range))
	var suffix: String = str(c.id).trim_prefix(canonical_id(str(c.id)))
	if WEEKLY_COLORS.has(suffix): c.suit = WEEKLY_COLORS[suffix]
	if c.category == CardResourceScript.CardCategory.CO_BAN and c.sub_type == CardResourceScript.CardSubType.TRAM:
		c.card_name = "Trảm"
	elif c.sub_type == CardResourceScript.CardSubType.TRAM_THUY:
		c.card_name = "Trảm - Thủy"
		c.description = "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"
	elif c.sub_type == CardResourceScript.CardSubType.DAI_HONG_THUY:
		c.card_name = "Đại Hồng Thủy"
		c.description = "Phán xét: Bài Đen từ 1 đến 6 chịu 3 sát thương Thủy, trượt chuyển tiếp cho người ngồi kế"
	elif c.sub_type == CardResourceScript.CardSubType.HICH_TUONG_SI:
		c.card_name = "Hịch Tướng Sĩ"
		c.description = "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."
	return c

static func _find_catalog_card(id: String) -> Dictionary:
	if id.is_empty():
		return {}
	for entry in create_deck_80():
		if str(entry.get("id", "")) == id:
			return entry
	for entry in create_deck_150():
		if str(entry.get("id", "")) == id:
			return entry
	return {}

static func _normalize_rank(value: Variant) -> int:
	var raw = str(value).strip_edges().to_upper()
	match raw:
		"A": return 0
		"J": return 8
		"Q": return 8
		"K": return 9
		_:
			var numeric := int(value)
			if numeric >= 10 and numeric <= 13:
				return clampi(int(round(float(numeric - 1) * 9.0 / 12.0)), 0, 9)
			return clampi(numeric, 0, 9)

static func _map_legacy_rank(rank: int) -> int:
	return clampi(int(round(float(rank - 1) * 9.0 / 12.0)), 0, 9)

static func _make_card_dict(id: String, name: String, suit: String, rank: int, cat: int, sub: int, desc: String, range_val: int = 1, dist_mod: int = 0) -> Dictionary:
	if cat == 0 and sub == 0:
		name = "Trảm"
	return {
		"id": id,
		"name": name,
		"cardName": name,
		"suit": suit,
		"rank": rank,
		"category": cat,
		"cat": cat,
		"subType": sub,
		"desc": desc,
		"description": desc,
		"range": range_val,
		"attackRange": range_val,
		"distMod": dist_mod
	}

# ==========================================================
# BỘ BÀI 80 LÁ CHUẨN — CHẾ ĐỘ SONG HÙNG 2v2
# ==========================================================
static func create_deck_80() -> Array:
	var list: Array = []

	# 1. Trảm Thường — 22 lá (11 Đen, 11 Đỏ)
	# Đen 11 lá
	list.append(_make_card_dict("D80_TN_S2", "Trảm Thường", "Spade", 1, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_S3", "Trảm Thường", "Spade", 2, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_S4", "Trảm Thường", "Spade", 2, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_S5", "Trảm Thường", "Spade", 3, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_S6", "Trảm Thường", "Spade", 4, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_S7", "Trảm Thường", "Spade", 5, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_C8", "Trảm Thường", "Club", 5, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_C9", "Trảm Thường", "Club", 6, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_C10", "Trảm Thường", "Club", 7, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_CJ", "Trảm Thường", "Club", 8, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_CQ", "Trảm Thường", "Club", 8, 0, 0, "Tấn công gây 1 sát thương thường"))

	# Đỏ 11 lá
	list.append(_make_card_dict("D80_TN_D2", "Trảm Thường", "Diamond", 1, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_D3", "Trảm Thường", "Diamond", 2, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_D4", "Trảm Thường", "Diamond", 2, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_D5", "Trảm Thường", "Diamond", 3, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_D6", "Trảm Thường", "Diamond", 4, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_H7", "Trảm Thường", "Heart", 5, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_H8", "Trảm Thường", "Heart", 5, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_H9", "Trảm Thường", "Heart", 6, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_D10", "Trảm Thường", "Diamond", 7, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_HJ", "Trảm Thường", "Heart", 8, 0, 0, "Tấn công gây 1 sát thương thường"))
	list.append(_make_card_dict("D80_TN_HQ", "Trảm Thường", "Heart", 8, 0, 0, "Tấn công gây 1 sát thương thường"))

	# 2. Trảm - Thủy — 6 lá (Toàn bộ Đen)
	list.append(_make_card_dict("D80_TL_S8", "Trảm - Thủy", "Spade", 5, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_S9", "Trảm - Thủy", "Spade", 6, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_C10", "Trảm - Thủy", "Club", 7, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_CJ", "Trảm - Thủy", "Club", 8, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_SK", "Trảm - Thủy", "Spade", 9, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_CA", "Trảm - Thủy", "Club", 0, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"))

	# 3. Trảm - Hỏa — 6 lá (Toàn bộ Đỏ)
	list.append(_make_card_dict("D80_TH_D8", "Trảm - Hỏa", "Diamond", 5, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_D9", "Trảm - Hỏa", "Diamond", 6, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_H10", "Trảm - Hỏa", "Heart", 7, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_DJ", "Trảm - Hỏa", "Diamond", 8, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_HQ", "Trảm - Hỏa", "Heart", 8, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_HA", "Trảm - Hỏa", "Heart", 0, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"))

	# 4. Đỡ — 14 lá (Toàn bộ Đỏ)
	list.append(_make_card_dict("D80_DO_D2", "Đỡ", "Diamond", 1, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_H3", "Đỡ", "Heart", 2, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_D4", "Đỡ", "Diamond", 2, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_H5", "Đỡ", "Heart", 3, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_D6", "Đỡ", "Diamond", 4, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_H7", "Đỡ", "Heart", 5, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_D8", "Đỡ", "Diamond", 5, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_H9", "Đỡ", "Heart", 6, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_D10", "Đỡ", "Diamond", 7, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_HJ", "Đỡ", "Heart", 8, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_DQ", "Đỡ", "Diamond", 8, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_HQ", "Đỡ", "Heart", 8, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_DK", "Đỡ", "Diamond", 9, 0, 3, "Hóa giải 1 đòn Trảm"))
	list.append(_make_card_dict("D80_DO_HK", "Đỡ", "Heart", 9, 0, 3, "Hóa giải 1 đòn Trảm"))

	# 5. Bánh Chưng — 6 lá (Toàn bộ Bài Đỏ)
	list.append(_make_card_dict("D80_BC_H2", "Bánh Chưng", "Heart", 1, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"))
	list.append(_make_card_dict("D80_BC_H4", "Bánh Chưng", "Heart", 2, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"))
	list.append(_make_card_dict("D80_BC_H6", "Bánh Chưng", "Heart", 4, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"))
	list.append(_make_card_dict("D80_BC_H8", "Bánh Chưng", "Heart", 5, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"))
	list.append(_make_card_dict("D80_BC_H10", "Bánh Chưng", "Heart", 7, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"))
	list.append(_make_card_dict("D80_BC_HK", "Bánh Chưng", "Heart", 9, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"))

	# 6. Hủ Rượu — 4 lá
	list.append(_make_card_dict("D80_HR_C7", "Hủ Rượu", "Club", 5, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D80_HR_D7", "Hủ Rượu", "Diamond", 5, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D80_HR_SQ", "Hủ Rượu", "Spade", 8, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D80_HR_HJ", "Hủ Rượu", "Heart", 8, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))

	# 7. Xích Tâm Tỏa — 2 lá (Toàn bộ Đen)
	list.append(_make_card_dict("D80_XT_SK", "Xích Tâm Tỏa", "Spade", 9, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"))
	list.append(_make_card_dict("D80_XT_CA", "Xích Tâm Tỏa", "Club", 0, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"))

	# 8. Vũ Khí — 10 lá
	list.append(_make_card_dict("D80_VK_DA_ThuanThien", "Kiếm Thuận Thiên", "Diamond", 0, 1, 6, "Tầm 2. Trảm bỏ qua Trang bị Giáp của mục tiêu", 2))
	list.append(_make_card_dict("D80_VK_HK_SongCung", "Song Cung Mường Nhạ", "Heart", 9, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2))
	list.append(_make_card_dict("D80_VK_SK_SongCung", "Song Cung Mường Nhạ", "Spade", 9, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2))
	list.append(_make_card_dict("D80_VK_CQ_NoThan", "Nỏ Thần Kim Quy", "Club", 8, 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt", 1))
	list.append(_make_card_dict("D80_VK_CJ_TruongDao", "Trường Đao Nam Sơn", "Club", 8, 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này", 3))
	list.append(_make_card_dict("D80_VK_DQ_ThuongNgau", "Thương Ngâu Lãng Bạc", "Diamond", 8, 1, 6, "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị", 4))
	list.append(_make_card_dict("D80_VK_SA_SungThanCong", "Súng Thần Công Hồ Triều", "Spade", 0, 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ nhỏ hơn 5", 5))
	list.append(_make_card_dict("D80_VK_C5_HoaMai", "Thủy Kích Bạch Đằng", "Club", 3, 1, 6, "Tầm 4. Khi dùng Trảm thường, được chọn đổi đòn này thành Trảm Thủy", 4))
	list.append(_make_card_dict("D80_VK_D9_LiemDao", "Liêm Đao Đống Đa", "Diamond", 6, 1, 6, "Tầm 2. Lần đầu mỗi lượt gây sát thương, rút 1 lá", 2))
	list.append(_make_card_dict("D80_VK_S7_DoanDao", "Đoản Đao Lam Sơn", "Spade", 5, 1, 6, "Tầm 2. Khi Trảm trúng, có thể hủy 2 lá tay hoặc Trang bị của mục tiêu thay vì gây sát thương", 2))

	# 9. Áo Giáp — 4 lá
	list.append(_make_card_dict("D80_AG_CK_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Club", 9, 1, 7, "Vô hiệu hóa Trảm Thường và Cẩm Nang sát thương đa mục tiêu; khi chịu sát thương Thủy chịu thêm 90 sát thương chuẩn"))
	list.append(_make_card_dict("D80_AG_DK_KhienMay", "Khiên Mây Bện", "Diamond", 9, 1, 7, "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như vừa dùng Đỡ; từ 7 trở xuống thất bại"))
	list.append(_make_card_dict("D80_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Heart", 0, 1, 7, "Chặn tối đa 100 sát thương sau giảm Trí, hao dần rồi bị hủy"))
	list.append(_make_card_dict("D80_AG_C6_GiapTaySon", "Giáp Tây Sơn", "Club", 4, 1, 7, "Vô hiệu hóa mọi đòn Trảm có số điểm nhỏ hơn 3"))

	# 10. Chiến Mã — 4 lá
	list.append(_make_card_dict("D80_CM_HK_VoiChien", "Voi Chiến Đại Việt", "Heart", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1))
	list.append(_make_card_dict("D80_CM_CK_VoiChien", "Voi Chiến Đại Việt", "Club", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1))
	list.append(_make_card_dict("D80_CM_SJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Spade", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1))
	list.append(_make_card_dict("D80_CM_DJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Diamond", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1))
	list.append(_make_card_dict("D80_CM_S6_ThuyenBachDang", "Thuyền Bạch Đằng", "Spade", 4, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách.", 1, -1))

	list.append(_make_card_dict("D80_BV_SK_TrongDong", "Trống Đồng Đông Sơn", "Spade", 9, 1, 27, "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt"))
	list.append(_make_card_dict("D80_BV_H4_HoPhu", "Hổ Phù Trần Triều", "Heart", 2, 1, 27, "Mỗi lượt đưa 1 lá tay cho người khác. Nếu họ dùng lá đó trước lượt kế tiếp của bạn, bạn rút 1 lá"))

	# 11. Cẩm Nang Tức Thời — 8 lá
	list.append(_make_card_dict("D80_CN_HA_DieuKe", "Diệu Kế Phá Mưu", "Heart", 0, 2, 10, "Vô hiệu hóa 1 Cẩm Nang"))
	list.append(_make_card_dict("D80_CN_CQ_VuonKhong", "Vườn Không Nhà Trống", "Club", 8, 2, 11, "Bỏ 1 lá trong vùng chơi của 1 mục tiêu"))
	list.append(_make_card_dict("D80_CN_SK_DotKich", "Đột Kích Trộm Lương", "Spade", 9, 2, 12, "Cướp 1 lá trong vùng chơi của 1 mục tiêu trong cự ly 1 của Ngựa"))
	list.append(_make_card_dict("D80_CN_H3_DungBinh", "Dụng Binh Như Thần", "Heart", 2, 2, 13, "Rút ngay 2 lá bài từ xấp bài"))
	list.append(_make_card_dict("D80_CN_HuyetChien", "Huyết Chiến", "Diamond", 0, 2, 14, "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu 1 sát thương, đối phương đánh trước"))
	list.append(_make_card_dict("D80_CN_D4_MoKho", "Mở Kho Cứu Tế", "Diamond", 2, 2, 16, "Mở kho phát bài cho tất cả người chơi còn sống"))
	list.append(_make_card_dict("D80_CN_GiacToi", "Giặc Tới", "Spade", 5, 2, 17, "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương"))
	list.append(_make_card_dict("D80_CN_MuaTen", "Mưa Tên Liên Châu", "Heart", 0, 2, 18, "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương"))
	list.append(_make_card_dict("D80_CN_H2_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 1, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"))
	list.append(_make_card_dict("D80_CN_H3_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 2, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"))
	list.append(_make_card_dict("D80_CN_DQ_ThuyTrieuRut", "Thủy Triều Rút", "Diamond", 8, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"))
	list.append(_make_card_dict("D80_CN_CQ_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 8, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"))
	list.append(_make_card_dict("D80_CN_CK_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 9, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"))
	list.append(_make_card_dict("D80_CN_HA_MoYenTiec", "Mở Yến Tiệc", "Heart", 0, 2, 25, "Lần lượt người chơi bị mất Máu được hồi 1 Máu"))
	list.append(_make_card_dict("D80_CN_DK_HichTuongSi", "Hịch Tướng Sĩ", "Diamond", 9, 2, 26, "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."))
	list.append(_make_card_dict("D80_CN_S3_KhoNhuc", "Khổ Nhục Kế", "Spade", 2, 2, 28, "Nhận 1 sát thương, sau đó rút 3 lá bài"))
	list.append(_make_card_dict("D80_CN_C8_TauVi", "Tẩu Vi Thượng Sách", "Club", 5, 2, 29, "Bỏ 1 Trang bị của chính mình, rút 2 lá bài"))
	list.append(_make_card_dict("D80_CN_D5_PhuDe", "Phủ Để Trừu Tân", "Diamond", 3, 2, 30, "Đưa 1 Trang bị của mục tiêu về tay họ, sau đó rút 1 lá bài"))

	# 12. Cẩm Nang Trì Hoãn — 3 lá
	list.append(_make_card_dict("D80_TH_CA_SamSet", "Đại Hồng Thủy", "Club", 0, 3, 19, "Phán xét: Bài Đen từ 1 đến 6 chịu 3 sát thương Thủy, trượt chuyển tiếp cho người ngồi kế"))
	list.append(_make_card_dict("D80_TH_DQ_CatLuong", "Cắt Đường Lương", "Diamond", 8, 3, 20, "Phán xét: Không phải bài Vàng -> bỏ qua Rút bài"))
	list.append(_make_card_dict("D80_TH_HK_TramAo", "Trầm Ảo Sa Bẫy", "Heart", 9, 3, 21, "Phán xét: Không phải bài Đỏ -> bỏ qua Ra bài"))
	list.append(_make_card_dict("D80_TH_S9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Spade", 6, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Vàng hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Trắng hành động được tiếp tục, sau đó Bãi Cọc rời đi"))
	list.append(_make_card_dict("D80_TH_C9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Club", 6, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Vàng hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Trắng hành động được tiếp tục, sau đó Bãi Cọc rời đi"))

	return list

# ==========================================================
# BỘ BÀI 150 LÁ CHUẨN — CHẾ ĐỘ ĐẠI CHIẾN 8 NGƯỜI / QUỐC CHIẾN
# ==========================================================
static func create_deck_150() -> Array:
	var list: Array = []

	# 1. Trảm Thường — 42 lá (21 Đen, 21 Đỏ)
	var spade_ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
	for r in spade_ranks:
		list.append(_make_card_dict("D150_TN_S%d" % r, "Trảm Thường", "Spade", _map_legacy_rank(r), 0, 0, "Tấn công gây 1 sát thương thường"))
	var club_ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
	for r in club_ranks:
		list.append(_make_card_dict("D150_TN_C%d" % r, "Trảm Thường", "Club", _map_legacy_rank(r), 0, 0, "Tấn công gây 1 sát thương thường"))
	var dia_ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
	for r in dia_ranks:
		list.append(_make_card_dict("D150_TN_D%d" % r, "Trảm Thường", "Diamond", _map_legacy_rank(r), 0, 0, "Tấn công gây 1 sát thương thường"))
	var heart_ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
	for r in heart_ranks:
		list.append(_make_card_dict("D150_TN_H%d" % r, "Trảm Thường", "Heart", _map_legacy_rank(r), 0, 0, "Tấn công gây 1 sát thương thường"))

	# 2. Trảm - Thủy — 12 lá (Toàn bộ Bài Đen)
	var thuy_ranks = [8, 9, 10, 11, 12, 13]
	for r in thuy_ranks:
		list.append(_make_card_dict("D150_TL_S%d" % r, "Trảm - Thủy", "Spade", _map_legacy_rank(r), 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"))
		list.append(_make_card_dict("D150_TL_C%d" % r, "Trảm - Thủy", "Club", _map_legacy_rank(r), 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"))

	# 3. Trảm - Hỏa — 12 lá (Toàn bộ Bài Đỏ)
	var hoa_ranks = [8, 9, 10, 11, 12, 13]
	for r in hoa_ranks:
		list.append(_make_card_dict("D150_TH_D%d" % r, "Trảm - Hỏa", "Diamond", _map_legacy_rank(r), 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"))
		list.append(_make_card_dict("D150_TH_H%d" % r, "Trảm - Hỏa", "Heart", _map_legacy_rank(r), 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"))

	# 4. Đỡ — 26 lá (Toàn bộ Bài Đỏ)
	for r in range(1, 14):
		list.append(_make_card_dict("D150_DO_D%d" % r, "Đỡ", "Diamond", _map_legacy_rank(r), 0, 3, "Hóa giải 1 đòn Trảm"))
		list.append(_make_card_dict("D150_DO_H%d" % r, "Đỡ", "Heart", _map_legacy_rank(r), 0, 3, "Hóa giải 1 đòn Trảm"))

	# 5. Bánh Chưng — 12 lá (Toàn bộ Bài Đỏ từ 2 đến K)
	for r in range(2, 14):
		list.append(_make_card_dict("D150_BC_H%d" % r, "Bánh Chưng", "Heart", _map_legacy_rank(r), 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"))

	# 6. Hủ Rượu — 7 lá
	list.append(_make_card_dict("D150_HR_CJ", "Hủ Rượu", "Club", 8, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D150_HR_DJ", "Hủ Rượu", "Diamond", 8, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D150_HR_SQ", "Hủ Rượu", "Spade", 8, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D150_HR_CQ", "Hủ Rượu", "Club", 8, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D150_HR_DK", "Hủ Rượu", "Diamond", 9, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D150_HR_SK", "Hủ Rượu", "Spade", 9, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))
	list.append(_make_card_dict("D150_HR_HA", "Hủ Rượu", "Heart", 0, 0, 5, "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"))

	# 7. Xích Tâm Tỏa — 4 lá (Toàn bộ Đen)
	list.append(_make_card_dict("D150_XT_SQ", "Xích Tâm Tỏa", "Spade", 8, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"))
	list.append(_make_card_dict("D150_XT_CQ", "Xích Tâm Tỏa", "Club", 8, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"))
	list.append(_make_card_dict("D150_XT_SK", "Xích Tâm Tỏa", "Spade", 9, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"))
	list.append(_make_card_dict("D150_XT_CA", "Xích Tâm Tỏa", "Club", 0, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"))

	# 8. Vũ Khí — 12 lá (Mỗi loại 2 lá)
	list.append(_make_card_dict("D150_VK_DA_ThuanThien", "Kiếm Thuận Thiên", "Diamond", 0, 1, 6, "Tầm 2. Trảm bỏ qua Trang bị Giáp mục tiêu", 2))
	list.append(_make_card_dict("D150_VK_D2_ThuanThien", "Kiếm Thuận Thiên", "Diamond", 1, 1, 6, "Tầm 2. Trảm bỏ qua Trang bị Giáp mục tiêu", 2))
	list.append(_make_card_dict("D150_VK_HK_SongCung", "Song Cung Mường Nhạ", "Heart", 9, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2))
	list.append(_make_card_dict("D150_VK_SK_SongCung", "Song Cung Mường Nhạ", "Spade", 9, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2))
	list.append(_make_card_dict("D150_VK_CQ_NoThan", "Nỏ Thần Kim Quy", "Club", 8, 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt", 1))
	list.append(_make_card_dict("D150_VK_SA_NoThan", "Nỏ Thần Kim Quy", "Spade", 0, 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt", 1))
	list.append(_make_card_dict("D150_VK_CJ_TruongDao", "Trường Đao Nam Sơn", "Club", 8, 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này", 3))
	list.append(_make_card_dict("D150_VK_DQ_TruongDao", "Trường Đao Nam Sơn", "Diamond", 8, 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này", 3))
	list.append(_make_card_dict("D150_VK_DQ_ThuongNgau", "Thương Ngâu Lãng Bạc", "Diamond", 8, 1, 6, "Tầm 4. Trảm trúng: hủy 1 lá tay hoặc trang bị", 4))
	list.append(_make_card_dict("D150_VK_C5_ThuongNgau", "Thương Ngâu Lãng Bạc", "Club", 3, 1, 6, "Tầm 4. Trảm trúng: hủy 1 lá tay hoặc trang bị", 4))
	list.append(_make_card_dict("D150_VK_SA_SungThanCong", "Súng Thần Công Hồ Triều", "Spade", 0, 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ nhỏ hơn 5", 5))
	list.append(_make_card_dict("D150_VK_DA_SungThanCong", "Súng Thần Công Hồ Triều", "Diamond", 0, 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ nhỏ hơn 5", 5))

	# 9. Áo Giáp — 6 lá (Mỗi loại 2 lá)
	list.append(_make_card_dict("D150_AG_CK_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Club", 9, 1, 7, "Vô hiệu hóa Trảm Thường và Cẩm Nang sát thương đa mục tiêu; khi chịu sát thương Thủy chịu thêm 90 sát thương chuẩn"))
	list.append(_make_card_dict("D150_AG_S2_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Spade", 1, 1, 7, "Vô hiệu hóa Trảm Thường và Cẩm Nang sát thương đa mục tiêu; khi chịu sát thương Thủy chịu thêm 90 sát thương chuẩn"))
	list.append(_make_card_dict("D150_AG_DK_KhienMay", "Khiên Mây Bện", "Diamond", 9, 1, 7, "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như vừa dùng Đỡ; từ 7 trở xuống thất bại"))
	list.append(_make_card_dict("D150_AG_C2_KhienMay", "Khiên Mây Bện", "Club", 1, 1, 7, "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như vừa dùng Đỡ; từ 7 trở xuống thất bại"))
	list.append(_make_card_dict("D150_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Heart", 0, 1, 7, "Chặn tối đa 100 sát thương sau giảm Trí, hao dần rồi bị hủy"))
	list.append(_make_card_dict("D150_AG_D3_AoBao", "Áo Bào Hoàng Tộc", "Diamond", 2, 1, 7, "Chặn tối đa 100 sát thương sau giảm Trí, hao dần rồi bị hủy"))

	# 10. Chiến Mã — 7 lá (3 Voi Chiến, 4 Ngựa Trắng)
	list.append(_make_card_dict("D150_CM_HK_VoiChien", "Voi Chiến Đại Việt", "Heart", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1))
	list.append(_make_card_dict("D150_CM_CK_VoiChien", "Voi Chiến Đại Việt", "Club", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1))
	list.append(_make_card_dict("D150_CM_DK_VoiChien", "Voi Chiến Đại Việt", "Diamond", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1))
	list.append(_make_card_dict("D150_CM_SJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Spade", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1))
	list.append(_make_card_dict("D150_CM_DJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Diamond", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1))
	list.append(_make_card_dict("D150_CM_CJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Club", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1))
	list.append(_make_card_dict("D150_CM_H5_NguaTrang", "Ngựa Trắng Thuần Nông", "Heart", 3, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1))

	list.append(_make_card_dict("D150_BV_SK_TrongDong", "Trống Đồng Đông Sơn", "Spade", 9, 1, 27, "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt"))

	# 11. Cẩm Nang Tức Thời — 14 lá
	list.append(_make_card_dict("D150_CN_HA_DieuKe", "Diệu Kế Phá Mưu", "Heart", 0, 2, 10, "Vô hiệu hóa 1 Cẩm Nang"))
	list.append(_make_card_dict("D150_CN_SA_DieuKe", "Diệu Kế Phá Mưu", "Spade", 0, 2, 10, "Vô hiệu hóa 1 Cẩm Nang"))
	list.append(_make_card_dict("D150_CN_CQ_VuonKhong", "Vườn Không Nhà Trống", "Club", 8, 2, 11, "Bỏ 1 lá trong vùng chơi của 1 mục tiêu"))
	list.append(_make_card_dict("D150_CN_S3_VuonKhong", "Vườn Không Nhà Trống", "Spade", 2, 2, 11, "Bỏ 1 lá trong vùng chơi của 1 mục tiêu"))
	list.append(_make_card_dict("D150_CN_SK_DotKich", "Đột Kích Trộm Lương", "Spade", 9, 2, 12, "Cướp 1 lá trong vùng chơi của 1 mục tiêu trong cự ly 1 của Ngựa"))
	list.append(_make_card_dict("D150_CN_H3_DungBinh", "Dụng Binh Như Thần", "Heart", 2, 2, 13, "Rút ngay 2 lá bài từ xấp bài"))
	list.append(_make_card_dict("D150_CN_S7_GiacToi", "Giặc Tới", "Spade", 5, 2, 17, "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương"))
	list.append(_make_card_dict("D150_CN_C7_GiacToi", "Giặc Tới", "Club", 5, 2, 17, "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương"))
	list.append(_make_card_dict("D150_CN_HA_MuaTen", "Mưa Tên Liên Châu", "Heart", 0, 2, 18, "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương"))
	list.append(_make_card_dict("D150_CN_DA_MuaTen", "Mưa Tên Liên Châu", "Diamond", 0, 2, 18, "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương"))
	list.append(_make_card_dict("D150_CN_DA_HuyetChien", "Huyết Chiến", "Diamond", 0, 2, 14, "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu 1 sát thương, đối phương đánh trước"))
	list.append(_make_card_dict("D150_CN_SA_HuyetChien", "Huyết Chiến", "Spade", 0, 2, 14, "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu 1 sát thương, đối phương đánh trước"))
	list.append(_make_card_dict("D150_CN_H3_MoKho", "Mở Kho Cứu Tế", "Heart", 2, 2, 16, "Mở kho phát bài cho tất cả người chơi còn sống"))
	list.append(_make_card_dict("D150_CN_D4_MoKho", "Mở Kho Cứu Tế", "Diamond", 2, 2, 16, "Mở kho phát bài cho tất cả người chơi còn sống"))
	list.append(_make_card_dict("D150_CN_H2_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 1, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"))
	list.append(_make_card_dict("D150_CN_H3_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 2, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"))
	list.append(_make_card_dict("D150_CN_DQ_ThuyTrieuRut", "Thủy Triều Rút", "Diamond", 8, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"))
	list.append(_make_card_dict("D150_CN_CQ_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 8, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"))
	list.append(_make_card_dict("D150_CN_CK_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 9, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"))
	list.append(_make_card_dict("D150_CN_HA_MoYenTiec", "Mở Yến Tiệc", "Heart", 0, 2, 25, "Lần lượt người chơi bị mất Máu được hồi 1 Máu"))
	list.append(_make_card_dict("D150_CN_DK_HichTuongSi", "Hịch Tướng Sĩ", "Diamond", 9, 2, 26, "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."))

	# 12. Cẩm Nang Trì Hoãn — 4 lá
	list.append(_make_card_dict("D150_TH_CA_SamSet", "Đại Hồng Thủy", "Club", 0, 3, 19, "Phán xét: Bài Đen từ 1 đến 6 chịu 3 sát thương Thủy, trượt chuyển tiếp cho người ngồi kế"))
	list.append(_make_card_dict("D150_TH_DQ_CatLuong", "Cắt Đường Lương", "Diamond", 8, 3, 20, "Phán xét: Không phải bài Vàng -> bỏ qua Rút bài"))
	list.append(_make_card_dict("D150_TH_C4_CatLuong", "Cắt Đường Lương", "Club", 2, 3, 20, "Phán xét: Không phải bài Vàng -> bỏ qua Rút bài"))
	list.append(_make_card_dict("D150_TH_HK_TramAo", "Trầm Ảo Sa Bẫy", "Heart", 9, 3, 21, "Phán xét: Không phải bài Đỏ -> bỏ qua Ra bài"))
	list.append(_make_card_dict("D150_TH_S9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Spade", 6, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Vàng hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Trắng hành động được tiếp tục, sau đó Bãi Cọc rời đi"))
	list.append(_make_card_dict("D150_TH_C9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Club", 6, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Vàng hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Trắng hành động được tiếp tục, sau đó Bãi Cọc rời đi"))

	return list

static func create_deck(mode: int = 80) -> Array:
	if mode >= 150:
		return create_deck_150()
	if mode <= 60:
		var d80 = create_deck_80()
		return d80.slice(0, 60)
	if mode == 80:
		return create_deck_80()
	if mode == 100:
		var d80 = create_deck_80()
		var extra = create_deck_150().slice(80, 100)
		d80.append_array(extra)
		return d80
	if mode == 125:
		var d80 = create_deck_80()
		var extra = create_deck_150().slice(80, 125)
		d80.append_array(extra)
		return d80
	return create_deck_80()

static func create_card_from_id(id: String) -> Resource:
	# Tìm trong deck 80 trước
	var d80 = create_deck_80()
	for d in d80:
		if d["id"] == id:
			return create_card_from_dict(d)

	# Tìm trong deck 150
	var d150 = create_deck_150()
	for d in d150:
		if d["id"] == id:
			return create_card_from_dict(d)

	# Fallback tạo theo từ khóa id
	var c = CardResourceScript.new()
	c.id = id
	c.card_name = "Thẻ Bài"
	c.suit = "Spade"
	c.rank = 0

	if id.contains("ThuanThien"):
		c.card_name = "Kiếm Thuận Thiên"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 2
		c.description = "Tầm 2. Trảm bỏ qua Trang bị Giáp của mục tiêu"
	elif id.contains("HoaMai"):
		c.card_name = "Thủy Kích Bạch Đằng"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 4
		c.description = "Tầm 4. Khi dùng Trảm thường, được chọn đổi đòn này thành Trảm Thủy"
	elif id.contains("LiemDao"):
		c.card_name = "Liêm Đao Đống Đa"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 2
		c.description = "Tầm 2. Lần đầu mỗi lượt gây sát thương, rút 1 lá"
	elif id.contains("DoanDao"):
		c.card_name = "Đoản Đao Lam Sơn"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 2
		c.description = "Tầm 2. Khi Trảm trúng, có thể hủy 2 lá tay hoặc Trang bị của mục tiêu thay vì gây sát thương"
	elif id.contains("SongCung"):
		c.card_name = "Song Cung Mường Nhạ"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 2
		c.description = "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương"
	elif id.contains("NoThan"):
		c.card_name = "Nỏ Thần Kim Quy"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 1
		c.description = "Tầm 1. Không giới hạn số lá Trảm trong lượt"
	elif id.contains("TruongDao"):
		c.card_name = "Trường Đao Nam Sơn"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 3
		c.description = "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này"
	elif id.contains("ThuongNgau"):
		c.card_name = "Thương Ngâu Lãng Bạc"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 4
		c.description = "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị"
	elif id.contains("SungThanCong"):
		c.card_name = "Súng Thần Công Hồ Triều"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.VU_KHI
		c.attack_range = 5
		c.description = "Tầm 5. Mục tiêu không được dùng Đỡ nhỏ hơn 5"
	elif id.contains("KhienMay"):
		c.card_name = "Khiên Mây Bện"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.AO_GIAP
		c.description = "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như vừa dùng Đỡ; từ 7 trở xuống thất bại"
	elif id.contains("GiapDong"):
		c.card_name = "Giáp Đồng Sơn Ngự Chúng"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.AO_GIAP
		c.description = "Vô hiệu hóa Trảm Thường và Cẩm Nang sát thương đa mục tiêu; khi chịu sát thương Thủy chịu thêm 90 sát thương chuẩn"
	elif id.contains("GiapTaySon"):
		c.card_name = "Giáp Tây Sơn"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.AO_GIAP
		c.description = "Vô hiệu hóa mọi đòn Trảm có số điểm nhỏ hơn 3"
	elif id.contains("AoBao"):
		c.card_name = "Áo Bào Hoàng Tộc"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.AO_GIAP
		c.description = "Chặn tối đa 100 sát thương sau giảm Trí, hao dần rồi bị hủy"
	elif id.contains("VoiChien"):
		c.card_name = "Voi Chiến Đại Việt"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.NGUA_THU
		c.description = "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người."
	elif id.contains("ThuyenBachDang"):
		c.card_name = "Thuyền Bạch Đằng"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.NGUA_CONG
		c.description = "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách."
	elif id.contains("NguaTrang"):
		c.card_name = "Ngựa Trắng Thuần Nông"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.NGUA_CONG
		c.description = "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1."
	elif id.contains("DieuKe"):
		c.card_name = "Diệu Kế Phá Mưu"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.DIEU_KE
		c.description = "Vô hiệu hóa 1 Cẩm Nang"
	elif id.contains("VuonKhong"):
		c.card_name = "Vườn Không Nhà Trống"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.VUON_KHONG
		c.description = "Bỏ 1 lá trong vùng chơi của 1 mục tiêu"
	elif id.contains("DotKich"):
		c.card_name = "Đột Kích Trộm Lương"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.DOT_KICH
		c.description = "Cướp 1 lá trong vùng chơi của 1 mục tiêu trong cự ly 1 của Ngựa"
	elif id.contains("DungBinh"):
		c.card_name = "Dụng Binh Như Thần"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.DUNG_BINH
		c.description = "Rút ngay 2 lá bài từ xấp bài"
	elif id.contains("Banh"):
		c.card_name = "Bánh Chưng"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.BANH_CHUNG
		c.description = "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"
	elif id.contains("Ruou"):
		c.card_name = "Hủ Rượu"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.HU_RUOU
		c.description = "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"
	elif id.contains("Do"):
		c.card_name = "Đỡ"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.DO
		c.description = "Hóa giải 1 đòn Trảm"
	elif id.contains("Xich"):
		c.card_name = "Xích Tâm Tỏa"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.XICH_TAM_TOA
		c.description = "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"
	elif id.contains("SamSet") or id.contains("DaiHongThuy"):
		c.card_name = "Đại Hồng Thủy"
		c.category = CardResourceScript.CardCategory.TRI_HOAN
		c.sub_type = CardResourceScript.CardSubType.DAI_HONG_THUY
		c.description = "Phán xét: Bài Đen từ 1 đến 6 chịu 3 sát thương Thủy, trượt chuyển tiếp cho người ngồi kế"
	elif id.contains("BaiCocBachDang"):
		c.card_name = "Bãi Cọc Bạch Đằng"
		c.category = CardResourceScript.CardCategory.TRI_HOAN
		c.sub_type = CardResourceScript.CardSubType.BAI_COC_BACH_DANG
		c.description = "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Vàng hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Trắng hành động được tiếp tục, sau đó Bãi Cọc rời đi"
	elif id.contains("GiacToi"):
		c.card_name = "Giặc Tới"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.BAI_COC_NGAM
		c.description = "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương"
	elif id.contains("MuaTen"):
		c.card_name = "Mưa Tên Liên Châu"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.MUA_TEN
		c.description = "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương"
	elif id.contains("HuyetChien") or id.contains("ThachDau"):
		c.card_name = "Huyết Chiến"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.THACH_DAU
		c.description = "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu 1 sát thương, đối phương đánh trước"
	elif id.contains("MoKho"):
		c.card_name = "Mở Kho Cứu Tế"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.MO_KHO_CUU_TE
		c.description = "Mở kho phát bài cho tất cả người chơi còn sống"
	elif id.contains("CatLuong"):
		c.card_name = "Cắt Đường Lương"
		c.category = CardResourceScript.CardCategory.TRI_HOAN
		c.sub_type = CardResourceScript.CardSubType.CAT_LUONG
		c.description = "Phán xét: Không phải bài Vàng -> bỏ qua Rút bài"
	elif id.contains("TramAo"):
		c.card_name = "Trầm Ảo Sa Bẫy"
		c.category = CardResourceScript.CardCategory.TRI_HOAN
		c.sub_type = CardResourceScript.CardSubType.TRAM_AO
		c.description = "Phán xét: Không phải bài Đỏ -> bỏ qua Ra bài"
	elif id.contains("ThuyTrieuRut"):
		c.card_name = "Thủy Triều Rút"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.THUY_TRIEU_RUT
		c.description = "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"
	elif id.contains("MuonGuom"):
		c.card_name = "Mượn Gươm Diệt Địch"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.MUON_GUOM_DIET_DICH
		c.description = "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"
	elif id.contains("MoYenTiec"):
		c.card_name = "Mở Yến Tiệc"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.MO_YEN_TIEC
		c.description = "Lần lượt người chơi bị mất Máu được hồi 1 Máu"
	elif id.contains("HichTuongSi"):
		c.card_name = "Hịch Tướng Sĩ"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.HICH_TUONG_SI
		c.description = "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."
	elif id.contains("HoPhu"):
		c.card_name = "Hổ Phù Trần Triều"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.BRONZE_DRUM
		c.description = "Mỗi lượt đưa 1 lá tay cho người khác. Nếu họ dùng lá đó trước lượt kế tiếp của bạn, bạn rút 1 lá"
	elif id.contains("TrongDong"):
		c.card_name = "Trống Đồng Đông Sơn"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.BRONZE_DRUM
		c.description = "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt"
	elif id.contains("TL_") or id.contains("TT_"):
		c.card_name = "Trảm - Thủy"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.TRAM_THUY
		c.description = "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"
	elif id.contains("TH_"):
		c.card_name = "Trảm - Hỏa"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.TRAM_HOA
		c.description = "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"
	else:
		c.card_name = "Trảm"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.TRAM
		c.description = "Tấn công gây 1 sát thương"

	return c
