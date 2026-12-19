extends RefCounted

const MATERIALS := {
	"dong_do": ["Đồng Đỏ Đông Sơn", "Phổ thông"],
	"sat_lam_son": ["Sắt Rèn Lam Sơn", "Phổ thông"],
	"go_lim": ["Gỗ Lim Bạch Đằng", "Hiếm"],
	"tram_huong": ["Trầm Hương Hoàng Thành", "Hiếm"],
	"ngoc_ty": ["Ngọc Tỷ Vỡ", "Sử Thi"],
}
const BOUNTIES := {
	"BOUNTY_DMG_4": ["Gây 4 sát thương", "damageDealt", 4],
	"BOUNTY_CARDS_8": ["Đánh ra 8 lá bài", "cardsPlayed", 8],
	"BOUNTY_KILL_1": ["Hạ gục 1 tướng", "kills", 1],
	"BOUNTY_HEAL_2": ["Hồi phục 2 máu", "healingDone", 2],
	"BOUNTY_DODGE_2": ["Né đòn thành công 2 lần", "dodgesPlayed", 2],
	"BOUNTY_SCROLL_2": ["Dùng 2 lá Cẩm Nang", "scrollsPlayed", 2],
	"BOUNTY_SURVIVE_WIN": ["Sống sót tới chiến thắng", "surviveWin", 1],
	"BOUNTY_EQUIP_2": ["Trang bị 2 lần", "equipmentsPlayed", 2],
	"BOUNTY_MVP": ["Dẫn đầu sát thương toàn bàn", "isMvp", 1],
	"BOUNTY_REBEL_KING": ["Gây 2 sát thương lên Vua hoặc Phản Tặc", "roleDamage", 2],
}
const RECIPES := {
	"shard_box": {"name":"Rương 10 mảnh tướng tự chọn", "cost":{"dong_do":25,"sat_lam_son":15}, "silver":2000, "limit":3},
	"dynasty_summon": {"name":"Lệnh Triệu Hồi Triều Đại", "cost":{"go_lim":8,"tram_huong":8}, "silver":1500},
	"skin_ticket": {"name":"Vé Skin Hoàng Gia", "cost":{"ngoc_ty":3,"tram_huong":12}, "limit":2},
	"card_back_dong_son": {"name":"Lưng Bài Trống Đồng Đông Sơn", "cost":{"dong_do":20,"go_lim":10}, "unique":true},
	"avatar_frame_bach_dang": {"name":"Khung Avatar Sóng Bạch Đằng", "cost":{"ngoc_ty":2,"go_lim":15}, "silver":3000, "unique":true},
	"title_doc_chien": {"name":"Đốc Chiến Quân Xưởng", "cost":{"sat_lam_son":15,"tram_huong":15}, "unique":true},
}
const ITEM_TEXTURE_PATHS := {
	"dong_do": "res://assets/ui/items/mat_dong_do.png",
	"sat_lam_son": "res://assets/ui/items/mat_sat_lam_son.png",
	"go_lim": "res://assets/ui/items/mat_go_lim.png",
	"tram_huong": "res://assets/ui/items/mat_tram_huong.png",
	"ngoc_ty": "res://assets/ui/items/mat_ngoc_ty.png",
	"shard_box": "res://assets/ui/items/item_shard_box.png",
	"dynasty_summon": "res://assets/ui/items/item_dynasty_summon.png",
	"skin_ticket": "res://assets/ui/items/item_skin_ticket.png",
	"card_back_dong_son": "res://assets/ui/card_back_dong_son.png",
	"avatar_frame_bach_dang": "res://assets/ui/avatar_frame_bach_dang.png",
	"season_back": "res://assets/ui/card_back_chieu_chi.png",
	"season_kim_diem": "res://assets/heroes_skins_transparent/season_kim_diem.png",
	"card_arrow_rain": "res://assets/ui/cards/card_arrow_rain.png",
	"card_ex_nihilo": "res://assets/ui/cards/card_ex_nihilo.png",
	"card_slash_fire": "res://assets/ui/cards/card_slash_fire.png",
	"card_wine": "res://assets/ui/cards/card_wine.png",
	"card_iron_chain": "res://assets/ui/cards/card_iron_chain.png",
	"card_slash_water": "res://assets/ui/cards/card_slash_water.png",
	"card_weapon_thuan_thien": "res://assets/ui/cards/card_weapon_thuan_thien.png",
	"card_weapon_no_than": "res://assets/ui/cards/card_weapon_no_than.png",
	"card_armor_khien_may": "res://assets/ui/cards/card_armor_khien_may.png",
	"card_armor_giap_dong": "res://assets/ui/cards/card_armor_giap_dong.png",
	"card_armor_ao_bao": "res://assets/ui/cards/card_armor_ao_bao.png",
	"card_mount_voi_chien": "res://assets/ui/cards/card_mount_voi_chien.png",
	"card_muon_guom": "res://assets/ui/cards/card_muon_guom.png",
	"icon_slash": "res://assets/ui/icon_slash.png",
	"icon_slash_fire": "res://assets/ui/icon_slash_fire.png",
	"icon_dodge": "res://assets/ui/icon_dodge.png",
	"icon_scroll": "res://assets/ui/icon_scroll.png",
	"icon_banh_chung": "res://assets/ui/icon_banh_chung.png",
	"icon_weapon": "res://assets/ui/icon_weapon.png",
	"icon_armor": "res://assets/ui/icon_armor.png",
	"icon_hand_cards": "res://assets/ui/icon_hand_cards.png",
	"icon_duel": "res://assets/ui/icon_duel.png",
	"icon_arrow_rain": "res://assets/ui/icon_arrow_rain.png",
	"icon_iron_chain": "res://assets/ui/icon_iron_chain.png",
	"icon_treasure": "res://assets/ui/icon_treasure.png",
	"badge_faction": "res://assets/ui/ranks/quoc_cong.png",
	"nav_match": "res://assets/ui/icons/icon_match.svg",
	"nav_quests": "res://assets/ui/icons/icon_quests.svg",
	"nav_bag": "res://assets/ui/icons/icon_bag.svg",
	"silver": "res://assets/ui/icon_silver.png",
	"gold": "res://assets/ui/items/item_diamond.png",
	"hero_ticket": "res://assets/ui/ranks/thi_lang.png",
	"earn_battle": "res://assets/ui/ranks/huong_dung.png",
	"earn_damage": "res://assets/ui/items/badge_damage.png",
	"earn_kill": "res://assets/ui/items/badge_kill.png",
	"earn_bounty": "res://assets/ui/ranks/chu_su.png",
	"rank_emperor": "res://assets/ui/ranks/hoang_de.png",
	"rank_noble": "res://assets/ui/ranks/vien_ngoai_lang.png",
}
static var _item_textures := {}

static func item_texture(id: String) -> Texture2D:
	if not ITEM_TEXTURE_PATHS.has(id):
		return null
	if not _item_textures.has(id):
		var path: String = ITEM_TEXTURE_PATHS[id]
		if ResourceLoader.exists(path):
			_item_textures[id] = load(path)
	return _item_textures.get(id) as Texture2D

static func make_item_icon(id: String, icon_size: int = 24) -> TextureRect:
	var tex := item_texture(id)
	if tex == null:
		return null
	var rect := TextureRect.new()
	rect.texture = tex
	rect.custom_minimum_size = Vector2(icon_size, icon_size)
	rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return rect

static func make_reward_chip(id: String, caption: String, icon_size: int = 22, tint: Color = Color("#e8d9bc"), font_size: int = 13) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 5)
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var icon := make_item_icon(id, icon_size)
	if icon:
		icon.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(icon)
	if not caption.is_empty():
		var lbl := Label.new()
		lbl.text = caption
		lbl.add_theme_font_size_override("font_size", font_size)
		lbl.add_theme_color_override("font_color", tint)
		lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(lbl)
	return row

static func quest_icon_id(id: String) -> String:
	const QUEST_ICONS := {
		"login": "rank_emperor",
		"battle": "earn_battle",
		"win": "badge_faction",
		"slash": "icon_slash",
		"dodge": "icon_dodge",
		"trick": "icon_scroll",
		"heal": "icon_banh_chung",
		"damage": "earn_damage",
		"equipment": "icon_weapon",
		"kills": "earn_kill",
		"cards": "icon_hand_cards",
		"turns": "card_armor_ao_bao",
		"bounty": "earn_bounty",
		"pvp": "icon_duel",
	}
	return str(QUEST_ICONS.get(id, "earn_bounty"))

static func mutator_visuals(mutator: String) -> Dictionary:
	const MAP := {
		"VAN_TIEN": {"icon": "icon_arrow_rain", "cards": ["card_arrow_rain", "icon_hand_cards"], "chips": [["icon_hand_cards", "Rút 3 lá (lượt 1 rút 2)"], ["icon_slash", "2 Trảm/lượt từ lượt 2"], ["card_arrow_rain", "+3 Mưa Tên"]]},
		"MUA_CAM_NANG": {"icon": "icon_scroll", "cards": ["card_ex_nihilo", "card_iron_chain"], "chips": [["icon_scroll", "x2 Cẩm Nang chiến thuật"], ["card_ex_nihilo", "Nhiều rút bài hơn"], ["icon_hand_cards", "Giữ 80 lá"]]},
		"HUYET_CHIEN": {"icon": "icon_slash_fire", "cards": ["card_slash_fire", "card_wine"], "chips": [["earn_damage", "-1 Máu & Máu tối đa"], ["card_slash_fire", "+1 Trảm Hỏa"], ["card_wine", "+1 Hủ Rượu"]]},
		"LIEN_HOAN_NGU_HANH": {"icon": "icon_iron_chain", "cards": ["card_iron_chain", "card_slash_water"], "chips": [["card_iron_chain", "Xích 2 tướng đầu lượt"], ["card_slash_water", "Ghế lẻ Trảm Thủy"], ["card_slash_fire", "Ghế chẵn Trảm Hỏa"]]},
		"KHO_BAU_HOANG_THANH": {"icon": "icon_weapon", "cards": ["card_weapon_thuan_thien", "card_armor_giap_dong"], "chips": [["earn_damage", "-1 Máu tối đa"], ["icon_weapon", "+1 Vũ Khí đầu trận"], ["icon_armor", "+1 Giáp / Chiến Mã"]]},
	}
	return MAP.get(mutator, {"icon": "icon_duel", "cards": ["icon_duel"], "chips": []})
const ERAS := {
	"Trưng Vương / Văn Lang": [1, 21],
	"Ngô – Đinh – Tiền Lê": [22, 37],
	"Lý": [38, 47],
	"Trần": [48, 75],
}

static func date_key(unix: int = -1, weekly := false) -> String:
	var local := (int(Time.get_unix_time_from_system()) if unix < 0 else unix) + 7 * 3600
	if weekly:
		local -= ((int(Time.get_datetime_dict_from_unix_time(local).weekday) + 6) % 7) * 86400
	return Time.get_date_string_from_unix_time(local)

# FNV-1a and the 32-bit LCG match rewardRegistry.js, including non-ASCII room IDs.
static func _seed(key: String) -> int:
	var seed := 2166136261
	for byte in key.to_utf8_buffer():
		seed = ((seed ^ byte) * 16777619) & 0xffffffff
	return seed

static func _roll(cursor: Array) -> float:
	cursor[0] = (int(cursor[0]) * 1664525 + 1013904223) & 0xffffffff
	return float(cursor[0]) / 4294967296.0

static func create_bounty(match_id: String, seat: int, mode: String) -> Dictionary:
	var ids := BOUNTIES.keys()
	if not mode.begins_with("dynasty_"):
		ids.erase("BOUNTY_REBEL_KING")
	var cursor := [_seed("%s:%d:bounty" % [match_id, seat])]
	return evaluate_bounty(ids[floori(_roll(cursor) * ids.size())], {})

static func evaluate_bounty(id: String, stats: Dictionary, finished := false, won := false, alive := false, mvp := false) -> Dictionary:
	if not BOUNTIES.has(id):
		return {}
	var def: Array = BOUNTIES[id]
	var value := int(stats.get(def[1], 0))
	match def[1]:
		"surviveWin": value = int(finished and won and alive)
		"isMvp": value = int(finished and mvp)
		"roleDamage": value = value if finished else 0
	var progress := clampi(value, 0, def[2])
	return {"id":id,"label":def[0],"target":def[2],"progress":progress,"completed":progress == def[2]}

static func match_rewards(match_id: String, seat: int, mode: String, stats: Dictionary, bounty: Dictionary, won: bool, alive: bool, mvp: bool, disconnected := false) -> Dictionary:
	var eligible := mode in ["2v2","dynasty_5","dynasty_8","brawl_weekly","boss_coop"] and not disconnected and (int(stats.get("cardsPlayed",0)) >= 2 or int(stats.get("damageDealt",0)) >= 1 or int(stats.get("turnsSurvived",0)) >= 2)
	var cursor := [_seed("%s:%d" % [match_id,seat])]
	var drops := []
	var rare := "tram_huong" if int(stats.get("healingDone",0)) > 0 or int(stats.get("scrollsPlayed",0)) > 0 else "go_lim"
	if eligible:
		for id in ["dong_do","sat_lam_son"]:
			var n := 1 + floori(_roll(cursor) * 2) if not won else 2 + floori(_roll(cursor) * 3)
			drops.append({"itemId":id,"count":n})
		if _roll(cursor) < (0.75 if won else 0.25):
			drops.append({"itemId":rare,"count":1 + floori(_roll(cursor) * 2) if won else 1})
		if won and _roll(cursor) < (0.35 if mvp else 0.20):
			drops.append({"itemId":"ngoc_ty","count":1})
	var result := evaluate_bounty(str(bounty.get("id","")),stats,true,won,alive,mvp)
	if not result.is_empty():
		var earned := eligible and bool(result.completed)
		result.rewardSilver = 100 if earned else 0
		result.rewardItem = {"itemId":rare,"count":1} if earned else null
	var mastery_xp := 0
	if eligible:
		mastery_xp = 15
		if won: mastery_xp += 20
		if int(stats.get("damageDealt", 0)) >= 4: mastery_xp += 10
		if int(stats.get("kills", 0)) >= 1: mastery_xp += 10
		if result.get("completed", false): mastery_xp += 10
	var reason := "" if eligible else "Chưa đủ cống hiến trận đấu để nhận Túi Quân Nhu"
	return {"masteryXP":mastery_xp,"lootDrops":drops,"lootEligible":eligible,"lootReason":reason,"bountyResult":result}
