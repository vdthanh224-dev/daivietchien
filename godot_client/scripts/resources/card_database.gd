class_name CardDatabase
extends RefCounted

const CardResourceScript = preload("res://scripts/resources/card_resource.gd")

static var _cards_cache: Dictionary = {}
static var _catalog_cache: Dictionary = {}
const WEEKLY_COLORS := {":vt1":"Black", ":vt2":"Yellow", ":vt3":"White"}


# BO-104-20261228: 44 loai la chot Excel (ten/loai/tam/chuc nang). Trong Dong/Ho Phu
# giu category 1 (bao vat) de khong vo luong trang bi hien tai; kind ghi dung Cam nang Thuong.
const CARD_104_TYPES := {
	"Trảm": {"kind": "Cơ bản", "cat": 0, "subType": 0, "range": 1, "distMod": 0, "desc": "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"},
	"Trảm - Thủy": {"kind": "Cơ bản", "cat": 0, "subType": 2, "range": 1, "distMod": 0, "desc": "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"},
	"Trảm - Hỏa": {"kind": "Cơ bản", "cat": 0, "subType": 1, "range": 1, "distMod": 0, "desc": "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"},
	"Đỡ": {"kind": "Cơ bản", "cat": 0, "subType": 3, "range": 1, "distMod": 0, "desc": "Chặn trọn 1 đòn Trảm, không nhận sát thương"},
	"Bánh Chưng": {"kind": "Cơ bản", "cat": 0, "subType": 4, "range": 1, "distMod": 0, "desc": "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"},
	"Miếng Trầu": {"kind": "Cơ bản", "cat": 0, "subType": 5, "range": 1, "distMod": 0, "desc": "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"},
	"Kiếm Thuận Thiên": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 2, "distMod": 0, "desc": "Tầm 2. Trảm của bạn bỏ qua Trang bị Giáp của mục tiêu"},
	"Song Cung Mường Nhạ": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 2, "distMod": 0, "desc": "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương"},
	"Nỏ Thần Kim Quy": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 1, "distMod": 0, "desc": "Tầm 1. Không giới hạn số lá Trảm trong lượt"},
	"Trường Đao Nam Sơn": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 3, "distMod": 0, "desc": "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt này"},
	"Thương Ngâu Lãng Bạc": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 4, "distMod": 0, "desc": "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị của mục tiêu"},
	"Súng Thần Công Hồ Triều": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 5, "distMod": 0, "desc": "Tầm 5. Mục tiêu không được dùng Đỡ số nhỏ hơn 5"},
	"Thủy Kích Bạch Đằng": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 4, "distMod": 0, "desc": "Tầm 4. Khi dùng Trảm thường, được đổi đòn này thành Trảm Thủy"},
	"Liêm Đao Đống Đa": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 2, "distMod": 0, "desc": "Tầm 2. Lần đầu mỗi lượt gây sát thương, rút 1 lá"},
	"Đoản Đao Lam Sơn": {"kind": "Trang bị — Vũ khí", "cat": 1, "subType": 6, "range": 2, "distMod": 0, "desc": "Tầm 2. Khi Trảm trúng, có thể hủy 2 lá tay hoặc Trang bị của mục tiêu thay vì gây sát thương"},
	"Giáp Đồng Sơn Ngự Chúng": {"kind": "Trang bị — Giáp", "cat": 1, "subType": 7, "range": 1, "distMod": 0, "desc": "Vô hiệu hóa toàn bộ Trảm thường và Cẩm Nang sát thương đa mục tiêu; tuy nhiên, nhận thêm 90 sát thương chuẩn khi nhận sát thương Thủy"},
	"Khiên Mây Bện": {"kind": "Trang bị — Giáp", "cat": 1, "subType": 7, "range": 1, "distMod": 0, "desc": "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như đã Đỡ; từ 7 trở xuống thất bại"},
	"Áo Bào Hoàng Tộc": {"kind": "Trang bị — Giáp", "cat": 1, "subType": 7, "range": 1, "distMod": 0, "desc": "Chặn tối đa 100 sát thương sau khi đã giảm trừ, cộng dồn; chặn đủ 100 tự vào chồng bài bỏ, phần vượt qua vào máu"},
	"Giáp Tây Sơn": {"kind": "Trang bị — Giáp", "cat": 1, "subType": 7, "range": 1, "distMod": 0, "desc": "Vô hiệu hóa Trảm có số nhỏ hơn 3"},
	"Voi Chiến Đại Việt": {"kind": "Trang bị — Ngựa thủ", "cat": 1, "subType": 9, "range": 1, "distMod": 1, "desc": "Ngựa thủ: khoảng cách từ mọi người tới bạn tăng 1"},
	"Ngựa Trắng Thuần Nông": {"kind": "Trang bị — Ngựa công", "cat": 1, "subType": 8, "range": 1, "distMod": -1, "desc": "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1"},
	"Thuyền Bạch Đằng": {"kind": "Trang bị — Ngựa công", "cat": 1, "subType": 8, "range": 1, "distMod": -1, "desc": "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách"},
	"Xích Tâm Tỏa": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 15, "range": 1, "distMod": 0, "desc": "Chọn tối đa 2 mục tiêu đưa vào hoặc thoát trạng thái xích (cùng nhận sát thương Hỏa/Thủy lan truyền), hoặc đổi lá này lấy 1 lá mới"},
	"Trống Đồng Đông Sơn": {"kind": "Cẩm nang — Thường", "cat": 1, "subType": 27, "range": 1, "distMod": 0, "desc": "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt"},
	"Hổ Phù Trần Triều": {"kind": "Cẩm nang — Thường", "cat": 1, "subType": 27, "range": 1, "distMod": 0, "desc": "Mỗi lượt đưa 1 lá tay cho người khác. Nếu họ dùng lá đó trước lượt kế tiếp của bạn, bạn rút 1 lá"},
	"Diệu Kế Phá Mưu": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 10, "range": 1, "distMod": 0, "desc": "Vô hiệu hóa 1 Cẩm Nang đang chờ xử lý"},
	"Vườn Không Nhà Trống": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 11, "range": 1, "distMod": 0, "desc": "Hủy 1 lá trên tay úp hoặc 1 trang bị của 1 mục tiêu"},
	"Đột Kích Trộm Lương": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 12, "range": 1, "distMod": 0, "desc": "Lấy 1 lá trên tay úp hoặc 1 trang bị của mục tiêu trong khoảng cách 1 về tay mình"},
	"Dụng Binh Như Thần": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 13, "range": 1, "distMod": 0, "desc": "Rút 2 lá bài"},
	"Huyết Chiến": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 14, "range": 1, "distMod": 0, "desc": "Chọn 1 mục tiêu: hai bên luân phiên đánh Trảm, đối phương đánh trước; người dừng trước chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"},
	"Mở Kho Cứu Tế": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 16, "range": 1, "distMod": 0, "desc": "Lật số lá bằng số người còn sống, lần lượt mỗi người chọn 1 lá nhận vào tay"},
	"Giặc Tới": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 17, "range": 1, "distMod": 0, "desc": "Mọi người khác phải đánh 1 Trảm, không đánh chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"},
	"Mưa Tên Liên Châu": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 18, "range": 1, "distMod": 0, "desc": "Mọi người khác phải đánh 1 Đỡ, không đánh chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"},
	"Thủy Triều Rút": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 23, "range": 1, "distMod": 0, "desc": "Chọn 1 người có bài: người đó đưa bạn 1 lá; nếu lá không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí"},
	"Mượn Gươm Diệt Địch": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 24, "range": 1, "distMod": 0, "desc": "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng lá này"},
	"Mở Yến Tiệc": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 25, "range": 1, "distMod": 0, "desc": "Lần lượt từng người bị mất máu được hồi 70 máu"},
	"Hịch Tướng Sĩ": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 26, "range": 1, "distMod": 0, "desc": "Bạn và 1 người khác bạn chọn bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1; hoặc đổi lá này lấy 1 lá mới"},
	"Khổ Nhục Kế": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 28, "range": 1, "distMod": 0, "desc": "Nhận sát thương gốc = 2,5 × Võ của bạn × 70/120 qua giảm Trí, sau đó rút 3 lá bài"},
	"Tẩu Vi Thượng Sách": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 29, "range": 1, "distMod": 0, "desc": "Bỏ 1 Trang bị của chính mình, rút 2 lá bài"},
	"Phủ Để Trừu Tân": {"kind": "Cẩm nang — Thường", "cat": 2, "subType": 30, "range": 1, "distMod": 0, "desc": "Đưa 1 Trang bị của mục tiêu về tay họ, sau đó rút 1 lá bài"},
	"Đại Hồng Thủy": {"kind": "Cẩm nang — Phán xét", "cat": 3, "subType": 19, "range": 1, "distMod": 0, "desc": "Phán xét đầu lượt: bài Đen số 1-6 chịu sát thương Thủy gốc = 7,5 × Võ người ghim lá qua giảm Trí; trượt chuyển cho người kế tiếp"},
	"Cắt Đường Lương": {"kind": "Cẩm nang — Phán xét", "cat": 3, "subType": 20, "range": 1, "distMod": 0, "desc": "Phán xét đầu lượt mục tiêu: không phải Xanh Dương thì bỏ qua pha rút bài"},
	"Trầm Ảo Sa Bẫy": {"kind": "Cẩm nang — Phán xét", "cat": 3, "subType": 21, "range": 1, "distMod": 0, "desc": "Phán xét đầu lượt mục tiêu: không phải Đỏ thì bỏ qua pha hành động"},
	"Bãi Cọc Bạch Đằng": {"kind": "Cẩm nang — Phán xét", "cat": 3, "subType": 22, "range": 1, "distMod": 0, "desc": "Chỉ kích hoạt khi mục tiêu dùng lá Trảm (không kích hoạt khi đặt Chiến Mã): phán xét Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi"},
}
const CARD_104_COLORS := {"Spade": "Đen", "Club": "Xanh Dương", "Diamond": "Cam", "Heart": "Đỏ"}

static func card_104_type(card_name: String) -> Dictionary:
	var key := "Trảm" if card_name == "Trảm Thường" else ("Giáp Đồng Sơn Ngự Chúng" if card_name == "Giáp Đồng Sơn Vi" else card_name)
	var spec: Variant = CARD_104_TYPES.get(key, {})
	return spec.duplicate(true) if spec is Dictionary else {}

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
			"range": c.attack_range,
			"color": str(CARD_104_COLORS.get(c.suit, c.suit)),
			"kind": str(card_104_type(c.card_name).get("kind", "")),
			"distMod": int(card_104_type(c.card_name).get("distMod", 0))
		}
	return {}

static func create_card_from_dict(data: Dictionary) -> Resource:
	var c = CardResourceScript.new()
	c.id = data.get("id", "")
	c.card_name = data.get("name", data.get("cardName", "Lá Bài"))
	if str(c.card_name).to_lower() in ["hủ rượu", "rượu"]: c.card_name = "Miếng Trầu"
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
	var type_spec := card_104_type(c.card_name)
	if not type_spec.is_empty():
		c.card_name = "Trảm" if c.card_name == "Trảm Thường" else c.card_name
		c.description = str(type_spec.get("desc", c.description))
		c.attack_range = int(type_spec.get("range", c.attack_range))
	return c

static func _find_catalog_card(id: String) -> Dictionary:
	if id.is_empty():
		return {}
	if _catalog_cache.is_empty():
		for entry in create_deck_104() + create_deck_150():
			_catalog_cache[entry.id] = entry
	return _catalog_cache.get(id, {})

static func _normalize_rank(value: Variant) -> int:
	var raw = str(value).strip_edges().to_upper()
	match raw:
		"A": return 1
		"J": return 8
		"Q": return 8
		"K": return 9
		_:
			var numeric := int(value)
			if numeric > 10 and numeric <= 13:
				return clampi(1 + int(round(float(numeric - 1) * 9.0 / 12.0)), 1, 10)
			return clampi(numeric, 1, 10)

static func _map_legacy_rank(rank: int) -> int:
	return clampi(1 + int(round(float(rank - 1) * 9.0 / 12.0)), 1, 10)

static func _make_card_dict(id: String, name: String, suit: String, rank: int, cat: int, sub: int, desc: String, range_val: int = 1, dist_mod: int = 0) -> Dictionary:
	if name == "Trảm Thường": name = "Trảm"
	if sub == 5: name = "Miếng Trầu"
	var spec := card_104_type(name)
	var kind := ""
	if not spec.is_empty():
		kind = str(spec.get("kind", ""))
		cat = int(spec.get("cat", cat))
		sub = int(spec.get("subType", sub))
		desc = str(spec.get("desc", desc))
		range_val = int(spec.get("range", range_val))
		dist_mod = int(spec.get("distMod", dist_mod))
	return {
		"id": id,
		"name": name,
		"cardName": name,
		"suit": suit,
		"color": str(CARD_104_COLORS.get(suit, suit)),
		"rank": clampi(rank, 1, 10),
		"category": cat,
		"cat": cat,
		"subType": sub,
		"kind": kind,
		"desc": desc,
		"description": desc,
		"range": range_val,
		"attackRange": range_val,
		"distMod": dist_mod
	}

# ==========================================================
# BỘ BÀI 80 LÁ CHUẨN — CHẾ ĐỘ SONG HÙNG 2v2
# ==========================================================
const CARD_IMPORTANCE := [3, 4, 4, 6, 10, 7, 7, 9, 5, 6, 10, 7, 8, 10, 5, 4, 2, 7, 8, 1, 8, 9, 6, 7, 5, 4, 8, 6, 6, 3, 5]

static func _balance_deck(cards: Array) -> Array:
	var suits := ["Heart", "Diamond", "Club", "Spade"]
	var remaining: Array[int] = []
	for i in range(4): remaining.append(int(cards.size() / 4) + (1 if i < cards.size() % 4 else 0))
	var peaches := cards.filter(func(c): return c.subType == 4)
	var red_peaches: Dictionary = {}
	for i in range(roundi(peaches.size() * 0.85)): red_peaches[peaches[i].id] = true
	var per_type: Dictionary = {}
	for card in cards:
		if red_peaches.has(card.id):
			card.suit = "Heart"
			remaining[0] -= 1
	for card in cards:
		if red_peaches.has(card.id): continue
		var used: Array = per_type.get(card.name, [0,0,0,0])
		var choices: Array[int] = []
		for i in range(4):
			if remaining[i] > 0 and not (card.subType == 4 and i == 0): choices.append(i)
		choices.sort_custom(func(a,b): return used[a] < used[b] if used[a] != used[b] else (remaining[a] > remaining[b] if remaining[a] != remaining[b] else a < b))
		var suit: int = choices[0]
		card.suit = suits[suit]
		remaining[suit] -= 1
		used[suit] += 1
		per_type[card.name] = used
	var ordered := cards.duplicate()
	ordered.sort_custom(func(a,b):
		if CARD_IMPORTANCE[a.subType] != CARD_IMPORTANCE[b.subType]: return CARD_IMPORTANCE[a.subType] < CARD_IMPORTANCE[b.subType]
		if a.rank != b.rank: return a.rank < b.rank
		return str(a.id) < str(b.id))
	var index := 0
	for rank in range(1, 11):
		var count := int(cards.size() / 10) + (1 if rank - 1 < cards.size() % 10 else 0)
		for n in range(count):
			ordered[index].rank = rank
			index += 1
	return cards

static func _balanced_subset(cards: Array, count: int, base: Array = []) -> Array:
	var suits := ["Heart", "Diamond", "Club", "Spade"]
	var total := base.size() + count
	var ranks := []
	var colors := []
	for i in range(11): ranks.append(0 if i == 0 else int(total / 10) + (1 if i - 1 < total % 10 else 0))
	for i in range(4): colors.append(int(total / 4) + (1 if i < total % 4 else 0))
	for card in base:
		ranks[card.rank] -= 1
		colors[suits.find(card.suit)] -= 1
	var reference := base if not base.is_empty() else cards
	var base_peaches := base.filter(func(c): return c.subType == 4)
	var peach_count := roundi(float(total) * reference.filter(func(c): return c.subType == 4).size() / reference.size()) - base_peaches.size()
	var red_count := roundi((base_peaches.size() + peach_count) * 0.85) - base_peaches.filter(func(c): return c.suit == "Heart").size()
	var chosen := {}
	for red in [true, false]:
		var needed: int = red_count if red else peach_count - red_count
		var peaches := cards.filter(func(c): return c.subType == 4 and (c.suit == "Heart") == red).slice(0, needed)
		assert(peaches.size() == needed, "Insufficient peach colors")
		for card in peaches:
			chosen[card.id] = true
			ranks[card.rank] -= 1
			colors[suits.find(card.suit)] -= 1
	# Integral flow keeps point/color quotas exact while selecting canonical IDs.
	var capacity := []
	for i in range(17):
		var row := []
		row.resize(17)
		row.fill(0)
		capacity.append(row)
	var buckets := []
	for rank in range(11): buckets.append([[], [], [], []])
	for card in cards:
		if card.subType != 4: buckets[card.rank][suits.find(card.suit)].append(card)
	for rank in range(11):
		assert(ranks[rank] >= 0, "Invalid point quota")
		capacity[15][rank] = ranks[rank]
		for color in range(4): capacity[rank][11 + color] = buckets[rank][color].size()
	for color in range(4):
		assert(colors[color] >= 0, "Invalid color quota")
		capacity[11 + color][16] = colors[color]
	for i in range(chosen.size(), count):
		var sent := _augment_subset(capacity, 15, {})
		assert(sent, "Cannot balance deck subset")
	for rank in range(11):
		for color in range(4):
			for card in buckets[rank][color].slice(0, capacity[11 + color][rank]): chosen[card.id] = true
	return cards.filter(func(c): return chosen.has(c.id))

static func _augment_subset(capacity: Array, node: int, seen: Dictionary) -> bool:
	if node == 16: return true
	seen[node] = true
	for next in range(17):
		if capacity[node][next] > 0 and not seen.has(next) and _augment_subset(capacity, next, seen):
			capacity[node][next] -= 1
			capacity[next][node] += 1
			return true
	return false

# BO-104-20261228: bo 104 la chot Excel, 26 la/mau, so 1-10, khong can bang lai mau/so.
# Giu ID D80 cu theo tung loai de server/client cu van nhan dien dung la.
static func create_deck_104() -> Array:
	var list: Array = []
	# Trảm — 22 lá (Cơ bản)
	list.append(_make_card_dict("D80_TN_S2", "Trảm", "Spade", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_S3", "Trảm", "Spade", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_S4", "Trảm", "Spade", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_S5", "Trảm", "Spade", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_S6", "Trảm", "Spade", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_S7", "Trảm", "Spade", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_C8", "Trảm", "Spade", 4, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_C9", "Trảm", "Spade", 4, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_C10", "Trảm", "Spade", 6, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_CJ", "Trảm", "Club", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_CQ", "Trảm", "Club", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_D2", "Trảm", "Diamond", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_D3", "Trảm", "Diamond", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_D4", "Trảm", "Diamond", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_D5", "Trảm", "Diamond", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_D6", "Trảm", "Diamond", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_H7", "Trảm", "Diamond", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_H8", "Trảm", "Diamond", 4, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_H9", "Trảm", "Heart", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_D10", "Trảm", "Heart", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_HJ", "Trảm", "Heart", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	list.append(_make_card_dict("D80_TN_HQ", "Trảm", "Heart", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	# Trảm - Thủy — 6 lá (Cơ bản)
	list.append(_make_card_dict("D80_TL_S8", "Trảm - Thủy", "Club", 2, 0, 2, "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_S9", "Trảm - Thủy", "Club", 3, 0, 2, "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_C10", "Trảm - Thủy", "Club", 4, 0, 2, "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_CJ", "Trảm - Thủy", "Club", 6, 0, 2, "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_SK", "Trảm - Thủy", "Club", 6, 0, 2, "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TL_CA", "Trảm - Thủy", "Club", 7, 0, 2, "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	# Trảm - Hỏa — 6 lá (Cơ bản)
	list.append(_make_card_dict("D80_TH_D8", "Trảm - Hỏa", "Heart", 3, 0, 1, "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_D9", "Trảm - Hỏa", "Heart", 3, 0, 1, "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_H10", "Trảm - Hỏa", "Heart", 4, 0, 1, "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_DJ", "Trảm - Hỏa", "Heart", 5, 0, 1, "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_HQ", "Trảm - Hỏa", "Heart", 6, 0, 1, "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	list.append(_make_card_dict("D80_TH_HA", "Trảm - Hỏa", "Heart", 8, 0, 1, "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
	# Đỡ — 14 lá (Cơ bản)
	list.append(_make_card_dict("D80_DO_D2", "Đỡ", "Diamond", 1, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_H3", "Đỡ", "Diamond", 2, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_D4", "Đỡ", "Diamond", 4, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_H5", "Đỡ", "Diamond", 4, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_D6", "Đỡ", "Diamond", 5, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_H7", "Đỡ", "Diamond", 6, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_D8", "Đỡ", "Diamond", 7, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_H9", "Đỡ", "Diamond", 8, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_D10", "Đỡ", "Diamond", 9, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_HJ", "Đỡ", "Diamond", 10, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_DQ", "Đỡ", "Heart", 2, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_HQ", "Đỡ", "Heart", 5, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_DK", "Đỡ", "Heart", 7, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	list.append(_make_card_dict("D80_DO_HK", "Đỡ", "Heart", 9, 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
	# Bánh Chưng — 6 lá (Cơ bản)
	list.append(_make_card_dict("D80_BC_H2", "Bánh Chưng", "Diamond", 8, 0, 4, "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"))
	list.append(_make_card_dict("D80_BC_H4", "Bánh Chưng", "Heart", 5, 0, 4, "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"))
	list.append(_make_card_dict("D80_BC_H6", "Bánh Chưng", "Heart", 7, 0, 4, "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"))
	list.append(_make_card_dict("D80_BC_H8", "Bánh Chưng", "Heart", 8, 0, 4, "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"))
	list.append(_make_card_dict("D80_BC_H10", "Bánh Chưng", "Heart", 8, 0, 4, "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"))
	list.append(_make_card_dict("D80_BC_HK", "Bánh Chưng", "Heart", 10, 0, 4, "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"))
	# Miếng Trầu — 4 lá (Cơ bản)
	list.append(_make_card_dict("D80_HR_C7", "Miếng Trầu", "Spade", 7, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D80_HR_D7", "Miếng Trầu", "Club", 7, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D80_HR_SQ", "Miếng Trầu", "Diamond", 6, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D80_HR_HJ", "Miếng Trầu", "Heart", 6, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	# Kiếm Thuận Thiên — 1 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_DA_ThuanThien", "Kiếm Thuận Thiên", "Club", 10, 1, 6, "Tầm 2. Trảm của bạn bỏ qua Trang bị Giáp của mục tiêu", 2, 0))
	# Song Cung Mường Nhạ — 2 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_HK_SongCung", "Song Cung Mường Nhạ", "Spade", 8, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2, 0))
	list.append(_make_card_dict("D80_VK_SK_SongCung", "Song Cung Mường Nhạ", "Diamond", 7, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2, 0))
	# Nỏ Thần Kim Quy — 1 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_CQ_NoThan", "Nỏ Thần Kim Quy", "Club", 10, 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt"))
	# Trường Đao Nam Sơn — 1 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_CJ_TruongDao", "Trường Đao Nam Sơn", "Spade", 9, 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt này", 3, 0))
	# Thương Ngâu Lãng Bạc — 1 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_DQ_ThuongNgau", "Thương Ngâu Lãng Bạc", "Diamond", 8, 1, 6, "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị của mục tiêu", 4, 0))
	# Súng Thần Công Hồ Triều — 1 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_SA_SungThanCong", "Súng Thần Công Hồ Triều", "Spade", 10, 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ số nhỏ hơn 5", 5, 0))
	# Thủy Kích Bạch Đằng — 1 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_C5_HoaMai", "Thủy Kích Bạch Đằng", "Club", 8, 1, 6, "Tầm 4. Khi dùng Trảm thường, được đổi đòn này thành Trảm Thủy", 4, 0))
	# Liêm Đao Đống Đa — 1 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_D9_LiemDao", "Liêm Đao Đống Đa", "Heart", 6, 1, 6, "Tầm 2. Lần đầu mỗi lượt gây sát thương, rút 1 lá", 2, 0))
	# Đoản Đao Lam Sơn — 1 lá (Trang bị — Vũ khí)
	list.append(_make_card_dict("D80_VK_S7_DoanDao", "Đoản Đao Lam Sơn", "Spade", 6, 1, 6, "Tầm 2. Khi Trảm trúng, có thể hủy 2 lá tay hoặc Trang bị của mục tiêu thay vì gây sát thương", 2, 0))
	# Giáp Đồng Sơn Vi — 1 lá (Trang bị — Giáp)
	list.append(_make_card_dict("D80_AG_CK_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Club", 9, 1, 7, "Vô hiệu hóa toàn bộ Trảm thường và Cẩm Nang sát thương đa mục tiêu; tuy nhiên, nhận thêm 90 sát thương chuẩn khi nhận sát thương Thủy"))
	# Khiên Mây Bện — 1 lá (Trang bị — Giáp)
	list.append(_make_card_dict("D80_AG_DK_KhienMay", "Khiên Mây Bện", "Diamond", 9, 1, 7, "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như đã Đỡ; từ 7 trở xuống thất bại"))
	# Áo Bào Hoàng Tộc — 1 lá (Trang bị — Giáp)
	list.append(_make_card_dict("D80_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Heart", 10, 1, 7, "Chặn tối đa 100 sát thương sau khi đã giảm trừ, cộng dồn; chặn đủ 100 tự vào chồng bài bỏ, phần vượt qua vào máu"))
	# Giáp Tây Sơn — 1 lá (Trang bị — Giáp)
	list.append(_make_card_dict("D80_AG_C6_GiapTaySon", "Giáp Tây Sơn", "Spade", 9, 1, 7, "Vô hiệu hóa Trảm có số nhỏ hơn 3"))
	# Voi Chiến Đại Việt — 2 lá (Trang bị — Ngựa thủ)
	list.append(_make_card_dict("D80_CM_HK_VoiChien", "Voi Chiến Đại Việt", "Spade", 8, 1, 9, "Ngựa thủ: khoảng cách từ mọi người tới bạn tăng 1", 1, 1))
	list.append(_make_card_dict("D80_CM_CK_VoiChien", "Voi Chiến Đại Việt", "Diamond", 9, 1, 9, "Ngựa thủ: khoảng cách từ mọi người tới bạn tăng 1", 1, 1))
	# Ngựa Trắng Thuần Nông — 2 lá (Trang bị — Ngựa công)
	list.append(_make_card_dict("D80_CM_SJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Spade", 5, 1, 8, "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1", 1, -1))
	list.append(_make_card_dict("D80_CM_DJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Club", 5, 1, 8, "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1", 1, -1))
	# Thuyền Bạch Đằng — 1 lá (Trang bị — Ngựa công)
	list.append(_make_card_dict("D80_CM_S6_ThuyenBachDang", "Thuyền Bạch Đằng", "Club", 8, 1, 8, "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách", 1, -1))
	# Xích Tâm Tỏa — 2 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_XT_SK", "Xích Tâm Tỏa", "Spade", 8, 2, 15, "Chọn tối đa 2 mục tiêu đưa vào hoặc thoát trạng thái xích (cùng nhận sát thương Hỏa/Thủy lan truyền), hoặc đổi lá này lấy 1 lá mới"))
	list.append(_make_card_dict("D80_XT_CA", "Xích Tâm Tỏa", "Club", 8, 2, 15, "Chọn tối đa 2 mục tiêu đưa vào hoặc thoát trạng thái xích (cùng nhận sát thương Hỏa/Thủy lan truyền), hoặc đổi lá này lấy 1 lá mới"))
	# Trống Đồng Đông Sơn — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_BV_SK_TrongDong", "Trống Đồng Đông Sơn", "Spade", 6, 1, 27, "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt"))
	# Hổ Phù Trần Triều — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_BV_H4_HoPhu", "Hổ Phù Trần Triều", "Diamond", 5, 1, 27, "Mỗi lượt đưa 1 lá tay cho người khác. Nếu họ dùng lá đó trước lượt kế tiếp của bạn, bạn rút 1 lá"))
	# Diệu Kế Phá Mưu — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_HA_DieuKe", "Diệu Kế Phá Mưu", "Spade", 10, 2, 10, "Vô hiệu hóa 1 Cẩm Nang đang chờ xử lý"))
	# Vườn Không Nhà Trống — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_CQ_VuonKhong", "Vườn Không Nhà Trống", "Club", 9, 2, 11, "Hủy 1 lá trên tay úp hoặc 1 trang bị của 1 mục tiêu"))
	# Đột Kích Trộm Lương — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_SK_DotKich", "Đột Kích Trộm Lương", "Spade", 7, 2, 12, "Lấy 1 lá trên tay úp hoặc 1 trang bị của mục tiêu trong khoảng cách 1 về tay mình"))
	# Dụng Binh Như Thần — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_H3_DungBinh", "Dụng Binh Như Thần", "Heart", 10, 2, 13, "Rút 2 lá bài"))
	# Huyết Chiến — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_HuyetChien", "Huyết Chiến", "Diamond", 10, 2, 14, "Chọn 1 mục tiêu: hai bên luân phiên đánh Trảm, đối phương đánh trước; người dừng trước chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	# Mở Kho Cứu Tế — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_D4_MoKho", "Mở Kho Cứu Tế", "Club", 5, 2, 16, "Lật số lá bằng số người còn sống, lần lượt mỗi người chọn 1 lá nhận vào tay"))
	# Giặc Tới — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_GiacToi", "Giặc Tới", "Spade", 9, 2, 17, "Mọi người khác phải đánh 1 Trảm, không đánh chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	# Mưa Tên Liên Châu — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_MuaTen", "Mưa Tên Liên Châu", "Club", 10, 2, 18, "Mọi người khác phải đánh 1 Đỡ, không đánh chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	# Thủy Triều Rút — 3 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_H2_ThuyTrieuRut", "Thủy Triều Rút", "Spade", 5, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá; nếu lá không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D80_CN_H3_ThuyTrieuRut", "Thủy Triều Rút", "Club", 4, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá; nếu lá không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D80_CN_DQ_ThuyTrieuRut", "Thủy Triều Rút", "Club", 6, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá; nếu lá không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	# Mượn Gươm Diệt Địch — 2 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_CQ_MuonGuom", "Mượn Gươm Diệt Địch", "Spade", 5, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng lá này"))
	list.append(_make_card_dict("D80_CN_CK_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 4, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng lá này"))
	# Mở Yến Tiệc — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_HA_MoYenTiec", "Mở Yến Tiệc", "Heart", 10, 2, 25, "Lần lượt từng người bị mất máu được hồi 70 máu"))
	# Hịch Tướng Sĩ — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_DK_HichTuongSi", "Hịch Tướng Sĩ", "Heart", 9, 2, 26, "Bạn và 1 người khác bạn chọn bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1; hoặc đổi lá này lấy 1 lá mới"))
	# Khổ Nhục Kế — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_S3_KhoNhuc", "Khổ Nhục Kế", "Spade", 4, 2, 28, "Nhận sát thương gốc = 2,5 × Võ của bạn × 70/120 qua giảm Trí, sau đó rút 3 lá bài"))
	# Tẩu Vi Thượng Sách — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_C8_TauVi", "Tẩu Vi Thượng Sách", "Club", 5, 2, 29, "Bỏ 1 Trang bị của chính mình, rút 2 lá bài"))
	# Phủ Để Trừu Tân — 1 lá (Cẩm nang — Thường)
	list.append(_make_card_dict("D80_CN_D5_PhuDe", "Phủ Để Trừu Tân", "Club", 3, 2, 30, "Đưa 1 Trang bị của mục tiêu về tay họ, sau đó rút 1 lá bài"))
	# Đại Hồng Thủy — 1 lá (Cẩm nang — Phán xét)
	list.append(_make_card_dict("D80_TH_CA_SamSet", "Đại Hồng Thủy", "Club", 9, 3, 19, "Phán xét đầu lượt: bài Đen số 1-6 chịu sát thương Thủy gốc = 7,5 × Võ người ghim lá qua giảm Trí; trượt chuyển cho người kế tiếp"))
	# Cắt Đường Lương — 1 lá (Cẩm nang — Phán xét)
	list.append(_make_card_dict("D80_TH_DQ_CatLuong", "Cắt Đường Lương", "Diamond", 7, 3, 20, "Phán xét đầu lượt mục tiêu: không phải Xanh Dương thì bỏ qua pha rút bài"))
	# Trầm Ảo Sa Bẫy — 1 lá (Cẩm nang — Phán xét)
	list.append(_make_card_dict("D80_TH_HK_TramAo", "Trầm Ảo Sa Bẫy", "Heart", 7, 3, 21, "Phán xét đầu lượt mục tiêu: không phải Đỏ thì bỏ qua pha hành động"))
	# Bãi Cọc Bạch Đằng — 2 lá (Cẩm nang — Phán xét)
	list.append(_make_card_dict("D80_TH_S9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Spade", 7, 3, 22, "Chỉ kích hoạt khi mục tiêu dùng lá Trảm (không kích hoạt khi đặt Chiến Mã): phán xét Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi"))
	list.append(_make_card_dict("D80_TH_C9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Club", 7, 3, 22, "Chỉ kích hoạt khi mục tiêu dùng lá Trảm (không kích hoạt khi đặt Chiến Mã): phán xét Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi"))
	return list

# Ten cu giu de moi noi goi cu nhan dung bo 104 (truoc day ham nay cung tra 104 la).
static func create_deck_80() -> Array:
	return create_deck_104()


static func create_deck_150() -> Array:
	var list: Array = []

	# 1. Trảm Thường — 42 lá (21 Đen, 21 Đỏ)
	var spade_ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
	for r in spade_ranks:
		list.append(_make_card_dict("D150_TN_S%d" % r, "Trảm Thường", "Spade", _map_legacy_rank(r), 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	var club_ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
	for r in club_ranks:
		list.append(_make_card_dict("D150_TN_C%d" % r, "Trảm Thường", "Club", _map_legacy_rank(r), 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	var dia_ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
	for r in dia_ranks:
		list.append(_make_card_dict("D150_TN_D%d" % r, "Trảm Thường", "Diamond", _map_legacy_rank(r), 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))
	var heart_ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
	for r in heart_ranks:
		list.append(_make_card_dict("D150_TN_H%d" % r, "Trảm Thường", "Heart", _map_legacy_rank(r), 0, 0, "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"))

	# 2. Trảm - Thủy — 12 lá (Toàn bộ Bài Đen)
	var thuy_ranks = [8, 9, 10, 11, 12, 13]
	for r in thuy_ranks:
		list.append(_make_card_dict("D150_TL_S%d" % r, "Trảm - Thủy", "Spade", _map_legacy_rank(r), 0, 2, "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
		list.append(_make_card_dict("D150_TL_C%d" % r, "Trảm - Thủy", "Club", _map_legacy_rank(r), 0, 2, "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))

	# 3. Trảm - Hỏa — 12 lá (Toàn bộ Bài Đỏ)
	var hoa_ranks = [8, 9, 10, 11, 12, 13]
	for r in hoa_ranks:
		list.append(_make_card_dict("D150_TH_D%d" % r, "Trảm - Hỏa", "Diamond", _map_legacy_rank(r), 0, 1, "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))
		list.append(_make_card_dict("D150_TH_H%d" % r, "Trảm - Hỏa", "Heart", _map_legacy_rank(r), 0, 1, "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"))

	# 4. Đỡ — 26 lá (Toàn bộ Bài Đỏ)
	for r in range(1, 14):
		list.append(_make_card_dict("D150_DO_D%d" % r, "Đỡ", "Diamond", _map_legacy_rank(r), 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))
		list.append(_make_card_dict("D150_DO_H%d" % r, "Đỡ", "Heart", _map_legacy_rank(r), 0, 3, "Chặn trọn 1 đòn Trảm, không nhận sát thương"))

	# 5. Bánh Chưng — 12 lá (Toàn bộ Bài Đỏ từ 2 đến K)
	for r in range(2, 14):
		list.append(_make_card_dict("D150_BC_H%d" % r, "Bánh Chưng", "Heart", _map_legacy_rank(r), 0, 4, "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"))

	# 6. Miếng Trầu — 7 lá
	list.append(_make_card_dict("D150_HR_CJ", "Miếng Trầu", "Club", 8, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D150_HR_DJ", "Miếng Trầu", "Diamond", 8, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D150_HR_SQ", "Miếng Trầu", "Spade", 8, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D150_HR_CQ", "Miếng Trầu", "Club", 8, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D150_HR_DK", "Miếng Trầu", "Diamond", 9, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D150_HR_SK", "Miếng Trầu", "Spade", 9, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))
	list.append(_make_card_dict("D150_HR_HA", "Miếng Trầu", "Heart", 0, 0, 5, "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"))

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
	list.append(_make_card_dict("D150_AG_CK_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Club", 9, 1, 7, "Vô hiệu hóa toàn bộ Trảm thường và Cẩm Nang sát thương đa mục tiêu; tuy nhiên, nhận thêm 90 sát thương chuẩn khi nhận sát thương Thủy"))
	list.append(_make_card_dict("D150_AG_S2_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Spade", 1, 1, 7, "Vô hiệu hóa toàn bộ Trảm thường và Cẩm Nang sát thương đa mục tiêu; tuy nhiên, nhận thêm 90 sát thương chuẩn khi nhận sát thương Thủy"))
	list.append(_make_card_dict("D150_AG_DK_KhienMay", "Khiên Mây Bện", "Diamond", 9, 1, 7, "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như đã Đỡ; từ 7 trở xuống thất bại"))
	list.append(_make_card_dict("D150_AG_C2_KhienMay", "Khiên Mây Bện", "Club", 1, 1, 7, "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như đã Đỡ; từ 7 trở xuống thất bại"))
	list.append(_make_card_dict("D150_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Heart", 0, 1, 7, "Chặn tối đa 100 sát thương sau khi đã giảm trừ, cộng dồn; chặn đủ 100 tự vào chồng bài bỏ, phần vượt qua vào máu"))
	list.append(_make_card_dict("D150_AG_D3_AoBao", "Áo Bào Hoàng Tộc", "Diamond", 2, 1, 7, "Chặn tối đa 100 sát thương sau khi đã giảm trừ, cộng dồn; chặn đủ 100 tự vào chồng bài bỏ, phần vượt qua vào máu"))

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
	list.append(_make_card_dict("D150_CN_S7_GiacToi", "Giặc Tới", "Spade", 5, 2, 17, "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D150_CN_C7_GiacToi", "Giặc Tới", "Club", 5, 2, 17, "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D150_CN_HA_MuaTen", "Mưa Tên Liên Châu", "Heart", 0, 2, 18, "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D150_CN_DA_MuaTen", "Mưa Tên Liên Châu", "Diamond", 0, 2, 18, "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D150_CN_DA_HuyetChien", "Huyết Chiến", "Diamond", 0, 2, 14, "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí, đối phương đánh trước"))
	list.append(_make_card_dict("D150_CN_SA_HuyetChien", "Huyết Chiến", "Spade", 0, 2, 14, "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí, đối phương đánh trước"))
	list.append(_make_card_dict("D150_CN_H3_MoKho", "Mở Kho Cứu Tế", "Heart", 2, 2, 16, "Mở kho phát bài cho tất cả người chơi còn sống"))
	list.append(_make_card_dict("D150_CN_D4_MoKho", "Mở Kho Cứu Tế", "Diamond", 2, 2, 16, "Mở kho phát bài cho tất cả người chơi còn sống"))
	list.append(_make_card_dict("D150_CN_H2_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 1, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D150_CN_H3_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 2, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D150_CN_DQ_ThuyTrieuRut", "Thủy Triều Rút", "Diamond", 8, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí"))
	list.append(_make_card_dict("D150_CN_CQ_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 8, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"))
	list.append(_make_card_dict("D150_CN_CK_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 9, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"))
	list.append(_make_card_dict("D150_CN_HA_MoYenTiec", "Mở Yến Tiệc", "Heart", 0, 2, 25, "Lần lượt người chơi bị mất Máu được hồi 1 Máu"))
	list.append(_make_card_dict("D150_CN_DK_HichTuongSi", "Hịch Tướng Sĩ", "Diamond", 9, 2, 26, "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."))

	# 12. Cẩm Nang Trì Hoãn — 4 lá
	list.append(_make_card_dict("D150_TH_CA_SamSet", "Đại Hồng Thủy", "Club", 0, 3, 19, "Phán xét đầu lượt: bài Đen số 1-6 chịu sát thương Thủy gốc = 7,5 × Võ người ghim lá qua giảm Trí; trượt chuyển cho người kế tiếp"))
	list.append(_make_card_dict("D150_TH_DQ_CatLuong", "Cắt Đường Lương", "Diamond", 8, 3, 20, "Phán xét: Không phải lá Xanh Dương -> bỏ qua Rút bài"))
	list.append(_make_card_dict("D150_TH_C4_CatLuong", "Cắt Đường Lương", "Club", 2, 3, 20, "Phán xét: Không phải lá Xanh Dương -> bỏ qua Rút bài"))
	list.append(_make_card_dict("D150_TH_HK_TramAo", "Trầm Ảo Sa Bẫy", "Heart", 9, 3, 21, "Phán xét: Không phải bài Đỏ -> bỏ qua Ra bài"))
	list.append(_make_card_dict("D150_TH_S9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Spade", 6, 3, 22, "Chỉ kích hoạt khi mục tiêu dùng lá Trảm (không kích hoạt khi đặt Chiến Mã): phán xét Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi"))
	list.append(_make_card_dict("D150_TH_C9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Club", 6, 3, 22, "Chỉ kích hoạt khi mục tiêu dùng lá Trảm (không kích hoạt khi đặt Chiến Mã): phán xét Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi"))

	return _balance_deck(list)

static func create_deck(mode: int = 104) -> Array:
	if mode == 104:
		return create_deck_104()
	if mode >= 150:
		return create_deck_150()
	if mode <= 60:
		return _balanced_subset(create_deck_80(), 60)
	if mode == 80:
		return create_deck_80()
	if mode == 100:
		var d80 = create_deck_80()
		var extra = _balanced_subset(create_deck_150(), 20, d80)
		d80.append_array(extra)
		return d80
	if mode == 125:
		var d80 = create_deck_80()
		var extra = _balanced_subset(create_deck_150(), 45, d80)
		d80.append_array(extra)
		return d80
	return create_deck_80()

static func create_card_from_id(id: String) -> Resource:
	var canonical := _find_catalog_card(id)
	if not canonical.is_empty():
		return create_card_from_dict(canonical)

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
		c.description = "Khi cần Đỡ: lật phán xét, số lớn hơn 7 coi như đã Đỡ; từ 7 trở xuống thất bại"
	elif id.contains("GiapDong"):
		c.card_name = "Giáp Đồng Sơn Ngự Chúng"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.AO_GIAP
		c.description = "Vô hiệu hóa toàn bộ Trảm thường và Cẩm Nang sát thương đa mục tiêu; tuy nhiên, nhận thêm 90 sát thương chuẩn khi nhận sát thương Thủy"
	elif id.contains("GiapTaySon"):
		c.card_name = "Giáp Tây Sơn"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.AO_GIAP
		c.description = "Vô hiệu hóa Trảm có số nhỏ hơn 3"
	elif id.contains("AoBao"):
		c.card_name = "Áo Bào Hoàng Tộc"
		c.category = CardResourceScript.CardCategory.TRANG_BI
		c.sub_type = CardResourceScript.CardSubType.AO_GIAP
		c.description = "Chặn tối đa 100 sát thương sau khi đã giảm trừ, cộng dồn; chặn đủ 100 tự vào chồng bài bỏ, phần vượt qua vào máu"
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
		c.description = "Hồi 70 máu; cứu hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm), chỉ thoát hấp hối khi máu > 0"
	elif id.contains("Ruou"):
		c.card_name = "Miếng Trầu"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.HU_RUOU
		c.description = "Dùng trước Trảm: +87,5 sát thương vào Trảm kế tiếp trong lượt (trước khi giảm Trí), mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối cộng 70 máu từ máu hiện tại (kể cả số âm)"
	elif id.contains("Do"):
		c.card_name = "Đỡ"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.DO
		c.description = "Chặn trọn 1 đòn Trảm, không nhận sát thương"
	elif id.contains("Xich"):
		c.card_name = "Xích Tâm Tỏa"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.XICH_TAM_TOA
		c.description = "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"
	elif id.contains("SamSet") or id.contains("DaiHongThuy"):
		c.card_name = "Đại Hồng Thủy"
		c.category = CardResourceScript.CardCategory.TRI_HOAN
		c.sub_type = CardResourceScript.CardSubType.DAI_HONG_THUY
		c.description = "Phán xét đầu lượt: bài Đen số 1-6 chịu sát thương Thủy gốc = 7,5 × Võ người ghim lá qua giảm Trí; trượt chuyển cho người kế tiếp"
	elif id.contains("BaiCocBachDang"):
		c.card_name = "Bãi Cọc Bạch Đằng"
		c.category = CardResourceScript.CardCategory.TRI_HOAN
		c.sub_type = CardResourceScript.CardSubType.BAI_COC_BACH_DANG
		c.description = "Chỉ kích hoạt khi mục tiêu dùng lá Trảm (không kích hoạt khi đặt Chiến Mã): phán xét Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi"
	elif id.contains("GiacToi"):
		c.card_name = "Giặc Tới"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.BAI_COC_NGAM
		c.description = "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"
	elif id.contains("MuaTen"):
		c.card_name = "Mưa Tên Liên Châu"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.MUA_TEN
		c.description = "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí"
	elif id.contains("HuyetChien") or id.contains("ThachDau"):
		c.card_name = "Huyết Chiến"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.THACH_DAU
		c.description = "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí, đối phương đánh trước"
	elif id.contains("MoKho"):
		c.card_name = "Mở Kho Cứu Tế"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.MO_KHO_CUU_TE
		c.description = "Mở kho phát bài cho tất cả người chơi còn sống"
	elif id.contains("CatLuong"):
		c.card_name = "Cắt Đường Lương"
		c.category = CardResourceScript.CardCategory.TRI_HOAN
		c.sub_type = CardResourceScript.CardSubType.CAT_LUONG
		c.description = "Phán xét: Không phải lá Xanh Dương -> bỏ qua Rút bài"
	elif id.contains("TramAo"):
		c.card_name = "Trầm Ảo Sa Bẫy"
		c.category = CardResourceScript.CardCategory.TRI_HOAN
		c.sub_type = CardResourceScript.CardSubType.TRAM_AO
		c.description = "Phán xét: Không phải bài Đỏ -> bỏ qua Ra bài"
	elif id.contains("ThuyTrieuRut"):
		c.card_name = "Thủy Triều Rút"
		c.category = CardResourceScript.CardCategory.CAM_NANG
		c.sub_type = CardResourceScript.CardSubType.THUY_TRIEU_RUT
		c.description = "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí"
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
		c.description = "Tấn công gây sát thương Thủy gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"
	elif id.contains("TH_"):
		c.card_name = "Trảm - Hỏa"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.TRAM_HOA
		c.description = "Tấn công gây sát thương Hỏa gốc = Võ×2,5; chịu còn lại = gốc×100/(100+Trí), lan qua Xích Tâm Tỏa"
	else:
		c.card_name = "Trảm"
		c.category = CardResourceScript.CardCategory.CO_BAN
		c.sub_type = CardResourceScript.CardSubType.TRAM
		c.description = "Tấn công 1 mục tiêu trong tầm: sát thương gốc = Võ×2,5; mục tiêu chịu còn lại = gốc×100/(100+Trí)"

	var _spec := card_104_type(c.card_name)
	if not _spec.is_empty():
		c.description = str(_spec.get("desc", c.description))
		c.attack_range = int(_spec.get("range", c.attack_range))
	return c
