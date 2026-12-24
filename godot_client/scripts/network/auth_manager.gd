extends Node

signal login_succeeded(user_data: Dictionary)
signal login_failed(error_message: String)
signal profile_updated()
signal profile_loaded()
signal password_recovery_sent(message: String)
signal password_recovery_failed(error_message: String)
signal password_reset_succeeded(message: String)
signal password_reset_failed(error_message: String)
signal hero_upgraded(hero_id: int, new_level: int)

const ENDPOINT = "https://sgp.cloud.appwrite.io/v1"
const PROJECT_ID = "6a885457002da3f3d47e"
const SAVE_PATH = "user://auth_session.json"

var current_user_name: String = "Đại Tướng Quân"
var current_user_email: String = ""
var current_user_id: String = ""
var current_user_labels: PackedStringArray = PackedStringArray()
var session_secret: String = ""
var session_cookie: String = ""
var fallback_cookies: String = ""
var is_logged_in: bool = false
var is_deleting_session: bool = false
var last_recovery_user_id: String = ""

# Player Profile & Progression (Synced with Appwrite /account/prefs)
enum ProfileSync { IDLE, LOADING, READY, FAILED }
var profile_sync := ProfileSync.IDLE
var current_level: int = 1
var current_exp: int = 0
var current_silver: int = 5000
var current_gold: int = 0
const SHARDS_PER_DUPLICATE_HERO: int = 10
const SHARDS_TO_HERO_TICKET: int = 30
const UPGRADE_LV2_SHARDS_COST: int = 100
const UPGRADE_LV2_SILVER_COST: int = 50000
const MAX_HERO_LEVEL: int = 2

var current_generals: Array = ["ly_thuong_kiet"]
var hero_shards: Dictionary = {}
var hero_levels: Dictionary = {}
var equipped_skins: Dictionary = {}
var current_hero_tickets: int = 0
var current_skin_tickets: int = 0
var checkin_7day_claimed: Array = []
var last_checkin_date: String = ""
var monthly_checkin_month: String = ""
var monthly_checkin_days: Array = []
var monthly_checkin_milestones: Array = []
var _debug_calendar_date: Dictionary = {}
var current_2v2_points: int = 1200
var current_2v2_rank_index: int = 0
var current_2v2_stars: int = 0
var current_2v2_accumulation_points: int = 0
var current_2v2_entry_stake_room_id: String = ""
var current_2v2_entry_stake_amount: int = 0
var current_wins: int = 0
var current_losses: int = 0
var tutorial_reward_claimed: bool = false
var onboarding_completed: bool = false
var has_played_before: bool = false
var pending_exp_gain: Dictionary = {}
var daily_quests_data: Dictionary = {}
var disable_session_save: bool = false
var redeemed_codes: Array = []
var claimed_mails: Array = []
const Rewards = preload("res://scripts/resources/reward_database.gd")
const Albums = preload("res://scripts/resources/album_database.gd")
const Season = preload("res://scripts/resources/season_database.gd")
const Boss = preload("res://scripts/resources/boss_database.gd")
var guild_wallet := {}
var boss_points := 0
var boss_loadout := ["drum","book"]
var _guild_jwt := ""
var _guild_jwt_user := ""
var _guild_jwt_time := 0
var _guild_busy := false
var _profile_last_save_ok := false
var season_pass_data: Dictionary = {}
var weekly_quests_data: Dictionary = {}
var weekly_brawl_progress: Dictionary = {}
var season_cosmetics: Array = []
var pending_season_shards := 0
var hero_mastery: Dictionary = {}
var claimed_album_milestones: Dictionary = {}
var mastery_shard_boxes := 0
var craft_materials: Dictionary = {}
var craft_weekly_limits: Dictionary = {}
var unlocked_cosmetics: Array = []
var equipped_card_back := "default"
var equipped_avatar_frame := "default"
var expired_reward_time := 0
var claimed_match_rewards: Dictionary = {}
var deleted_mails: Array = []
var admin_gift_code: String = "DAIVIETCHIEN"
var admin_gift_reward: String = "5 vé quay tướng"
var current_title: String = ""
var current_profile_bg: int = 0

func _normalize_saved_rank_state() -> bool:
	if not RankSystem:
		return false
	var old_idx := current_2v2_rank_index
	var old_stars := current_2v2_stars
	var old_acc := current_2v2_accumulation_points
	var normalized := RankSystem.normalize_rank_stars(old_idx, old_stars)
	current_2v2_rank_index = int(normalized.rank_index)
	current_2v2_stars = int(normalized.stars)
	current_2v2_accumulation_points = clampi(old_acc, 0, RankSystem.MAX_ACCUMULATION_POINTS)
	return old_idx != current_2v2_rank_index or old_stars != current_2v2_stars or old_acc != current_2v2_accumulation_points

# 12 Tiers of Military Ranks
const MILITARY_TIERS = [
	{"tier": 1,  "name": "Tân Binh",       "badge": "🔰", "min": 0,    "max": 99,   "desc": "Chiến sĩ mới gia nhập hàng ngũ nghĩa quân Đại Việt."},
	{"tier": 2,  "name": "Binh Nhì",       "badge": "🗡️", "min": 100,  "max": 299,  "desc": "Đã thuần thục kiếm pháp và thao lược trận mạc cơ bản."},
	{"tier": 3,  "name": "Binh Nhất",      "badge": "⚔️", "min": 300,  "max": 599,  "desc": "Tay giáo thiện chiến nơi tiền tuyến, dũng cảm xung phong."},
	{"tier": 4,  "name": "Thập Trưởng",    "badge": "🛡️", "min": 600,  "max": 999,  "desc": "Chỉ huy tiểu đội 10 binh sĩ, kiên cố phòng thủ biên cương."},
	{"tier": 5,  "name": "Bách Trưởng",    "badge": "🎖️", "min": 1000, "max": 1499, "desc": "Thống lĩnh đại đội 100 quân sĩ, dạn dày khói lửa sa trường."},
	{"tier": 6,  "name": "Thiên Trưởng",   "badge": "🚩", "min": 1500, "max": 2199, "desc": "Chỉ huy chiến đoàn ngàn binh mã, cờ phướn rợp trời."},
	{"tier": 7,  "name": "Phó Tướng",      "badge": "⚡", "min": 2200, "max": 2999, "desc": "Cánh tay đắc lực của chủ tướng, điều binh khiển tướng như thần."},
	{"tier": 8,  "name": "Chánh Tướng",    "badge": "⭐", "min": 3000, "max": 3999, "desc": "Thống lĩnh đại quân trấn giữ yếu đạo, uy danh vang dội."},
	{"tier": 9,  "name": "Thiếu Tướng",    "badge": "🌟", "min": 4000, "max": 5199, "desc": "Tướng lĩnh cao cấp nắm giữ vận mệnh nhiều chiến dịch lớn."},
	{"tier": 10, "name": "Trung Tướng",    "badge": "👑", "min": 5200, "max": 6599, "desc": "Trụ cột triều đình, mưu lược cái thế, địch nghe tên kinh hồn bạt vía."},
	{"tier": 11, "name": "Đại Tướng Quân", "badge": "🦅", "min": 6600, "max": 8199, "desc": "Tướng soái bách chiến bách thắng, uy danh chấn động bốn cõi non sông."},
	{"tier": 12, "name": "Đại Nguyên Soái","badge": "🔥", "min": 8200, "max": 999999, "desc": "Bậc Thống Soái tối cao, thống lĩnh toàn bộ quân lực bảo vệ xã tắc vĩnh cửu."}
]

# Profile Save Debouncing & Caching
var _profile_save_timer: Timer = null
var _profile_save_pending: bool = false
var _profile_save_in_flight := false
var _profile_save_callbacks: Array[Callable] = []

var _last_leaderboard_sync_time: float = 0.0
const MIN_LEADERBOARD_SYNC_INTERVAL_SEC: float = 30.0

var _cached_leaderboard_players: Array = []
var _last_leaderboard_fetch_time: float = 0.0
const LEADERBOARD_CACHE_TTL_SEC: float = 120.0

func _init_profile_save_timer() -> void:
	if _profile_save_timer == null:
		_profile_save_timer = Timer.new()
		_profile_save_timer.name = "ProfileSaveTimer"
		_profile_save_timer.one_shot = true
		_profile_save_timer.wait_time = 3.5
		_profile_save_timer.timeout.connect(_on_profile_save_timer_timeout)
		add_child(_profile_save_timer)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST or what == NOTIFICATION_APPLICATION_PAUSED:
		flush_profile_save()

func flush_profile_save() -> void:
	if _profile_save_pending:
		if is_instance_valid(_profile_save_timer) and not _profile_save_timer.is_stopped():
			_profile_save_timer.stop()
		_execute_save_profile_to_appwrite()

func _on_profile_save_timer_timeout() -> void:
	if _profile_save_pending:
		_execute_save_profile_to_appwrite()

func _ready() -> void:
	_init_profile_save_timer()
	if NetworkClient.screenshot_test_offline:
		disable_session_save = true
		return
	load_saved_session()
	if is_logged_in:
		fetch_account_info()

func get_auth_headers(include_session: bool = true) -> PackedStringArray:
	var headers = PackedStringArray([
		"Content-Type: application/json",
		"X-Appwrite-Project: " + PROJECT_ID
	])
	if include_session:
		if session_secret != "":
			headers.append("X-Appwrite-Session: " + session_secret)
		if fallback_cookies != "":
			headers.append("X-Fallback-Cookies: " + fallback_cookies)
		if session_cookie != "" and not OS.has_feature("web"):
			headers.append("Cookie: " + session_cookie)
	return headers

func is_admin() -> bool:
	var args = OS.get_cmdline_user_args() + OS.get_cmdline_args()
	if "--admin-test" in args:
		return true
	for account_label in current_user_labels:
		if account_label.strip_edges().to_lower() == "admin":
			return true
	if current_user_email == "vdthanh224@gmail.com":
		return true
	var lower_name = current_user_name.strip_edges().to_lower()
	if lower_name == "thành hydro" or lower_name == "thanh hydro" or lower_name == "thanhhydro":
		return true
	return false

# --- Level Progression Formulas ---
# Kinh nghiệm để lên level là: lên level X cần X*10 kinh nghiệm.
# Lên cấp 2: cần 2*10 = 20 Exp. Lên cấp 3: cần 3*10 = 30 Exp.
func get_exp_required_for_level(lvl: int) -> int:
	return lvl * 10

func get_exp_to_next_level() -> int:
	return (current_level + 1) * 10

func normalize_exp_progress() -> bool:
	var changed := false
	if current_level < 1:
		current_level = 1
		changed = true
	while current_exp >= get_exp_to_next_level():
		current_exp -= get_exp_to_next_level()
		current_level += 1
		changed = true
	return changed

func add_exp(amount: int) -> Dictionary:
	normalize_exp_progress()
	var old_lvl = current_level
	var old_exp = current_exp
	current_exp += amount
	var leveled_up: bool = false
	var levels_gained: int = 0
	var next_req = get_exp_to_next_level()

	while current_exp >= next_req:
		current_exp -= next_req
		current_level += 1
		levels_gained += 1
		leveled_up = true
		next_req = get_exp_to_next_level()

	if leveled_up:
		pending_exp_gain = {
			"old_level": old_lvl,
			"old_exp": old_exp,
			"new_level": current_level,
			"new_exp": current_exp,
			"exp_added": amount,
			"show_modal": true
		}
		sync_leaderboard_entry()

	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()

	return {
		"leveled_up": leveled_up,
		"levels_gained": levels_gained,
		"new_level": current_level,
		"current_exp": current_exp,
		"next_req": next_req
	}

# --- Military Rank Formulas ---
# Exp Quân hàm: Cứ 1 tướng sở hữu +5.
func get_military_points() -> int:
	if current_generals.is_empty():
		current_generals = ["ly_thuong_kiet"]
	return current_generals.size() * 5

func add_general(hero_id: String) -> void:
	if not current_generals.has(hero_id):
		current_generals.append(hero_id)
		save_session()
		save_profile_to_appwrite()
		sync_leaderboard_entry()
		profile_updated.emit()

func add_silver(amount: int) -> void:
	current_silver += amount
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()

func consume_silver(amount: int) -> bool:
	if current_silver < amount:
		return false
	current_silver -= amount
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	return true

func add_gold(amount: int) -> void:
	current_gold += amount
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()

func consume_gold(amount: int) -> bool:
	if current_gold < amount:
		return false
	current_gold -= amount
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	return true

func add_hero_tickets(amount: int) -> void:
	current_hero_tickets += amount
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()

func consume_hero_tickets(amount: int) -> bool:
	if current_hero_tickets < amount:
		return false
	current_hero_tickets -= amount
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	return true

func add_skin_tickets(amount: int) -> void:
	current_skin_tickets += amount
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()

func consume_skin_tickets(amount: int) -> bool:
	if current_skin_tickets < amount:
		return false
	current_skin_tickets -= amount
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	return true

# --- Mảnh Danh Tướng (Quy đổi khi quay trùng tướng ở Thần Điện) ---
func _parse_hero_shards(raw_val) -> Dictionary:
	var source: Dictionary = {}
	if raw_val is String and raw_val.strip_edges() != "":
		var parsed = JSON.parse_string(raw_val)
		if parsed is Dictionary:
			source = parsed
	elif raw_val is Dictionary:
		source = raw_val
	var cleaned: Dictionary = {}
	for k in source.keys():
		var hid := int(str(k).strip_edges())
		var amt := int(source[k])
		if hid > 0 and amt > 0:
			var key := str(hid)
			cleaned[key] = int(cleaned.get(key, 0)) + amt
	return cleaned

func get_hero_shards(hero_id: int) -> int:
	if hero_id <= 0:
		return 0
	return maxi(0, int(hero_shards.get(str(hero_id), 0)))

func get_total_hero_shards() -> int:
	var total := 0
	for v in hero_shards.values():
		total += maxi(0, int(v))
	return total

func add_hero_shards(hero_id: int, amount: int, auto_save: bool = true) -> int:
	if hero_id <= 0 or amount <= 0:
		return get_hero_shards(hero_id)
	var key := str(hero_id)
	var updated := get_hero_shards(hero_id) + amount
	hero_shards[key] = updated
	if auto_save:
		save_session()
		save_profile_to_appwrite()
		profile_updated.emit()
	return updated

func exchange_hero_shards_for_ticket(hero_id: int, batch_count: int = 1) -> Dictionary:
	if hero_id <= 0 or batch_count <= 0:
		return {"ok": false, "reason": "Yêu cầu quy đổi không hợp lệ."}
	var needed := SHARDS_TO_HERO_TICKET * batch_count
	var have := get_hero_shards(hero_id)
	if have < needed:
		return {
			"ok": false,
			"reason": "Cần %d mảnh (hiện có %d)." % [needed, have],
			"needed": needed,
			"remaining": have
		}
	var remaining := have - needed
	var key := str(hero_id)
	if remaining <= 0:
		hero_shards.erase(key)
	else:
		hero_shards[key] = remaining
	current_hero_tickets += batch_count
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	return {
		"ok": true,
		"tickets_gained": batch_count,
		"shards_spent": needed,
		"remaining": remaining
	}

func _parse_hero_levels(raw_val) -> Dictionary:
	var source: Dictionary = {}
	if raw_val is String and raw_val.strip_edges() != "":
		var parsed = JSON.parse_string(raw_val)
		if parsed is Dictionary:
			source = parsed
	elif raw_val is Dictionary:
		source = raw_val
	var cleaned: Dictionary = {}
	for k in source.keys():
		var hid := int(str(k).strip_edges())
		var lv := int(source[k])
		if hid > 0 and lv >= 2:
			cleaned[str(hid)] = clampi(lv, 2, MAX_HERO_LEVEL)
	return cleaned

func _parse_equipped_skins(raw_val) -> Dictionary:
	var source: Dictionary = {}
	if raw_val is String and raw_val.strip_edges() != "":
		var parsed = JSON.parse_string(raw_val)
		if parsed is Dictionary:
			source = parsed
	elif raw_val is Dictionary:
		source = raw_val
	var cleaned: Dictionary = {}
	for k in source.keys():
		var hid := int(str(k).strip_edges())
		var sid := str(source[k]).strip_edges()
		if hid > 0 and not sid.is_empty() and sid != "default":
			cleaned[str(hid)] = sid
	return cleaned

func _sync_equipped_skins_to_db(clear_if_empty: bool = true) -> void:
	var hdb := get_node_or_null("/root/HeroDatabase")
	if not hdb:
		return
	if equipped_skins.is_empty() and not clear_if_empty and is_admin() and hdb.has_method("get_equipped_skins_map"):
		var local_map: Dictionary = hdb.get_equipped_skins_map()
		if not local_map.is_empty():
			equipped_skins = _parse_equipped_skins(local_map)
			return
	if hdb.has_method("apply_equipped_skins_map"):
		hdb.apply_equipped_skins_map(equipped_skins)

func set_equipped_skin(hero_id: int, skin_id: String, persist_remote: bool = true) -> void:
	if hero_id <= 0:
		return
	var clean_skin := skin_id.strip_edges()
	var key := str(hero_id)
	if clean_skin.is_empty() or clean_skin == "default":
		equipped_skins.erase(key)
	else:
		equipped_skins[key] = clean_skin
	save_session()
	if persist_remote and is_logged_in:
		save_profile_to_appwrite()
	var bg_hid: int = current_profile_bg if current_profile_bg > 0 else 47
	if hero_id == bg_hid:
		var nc = get_node_or_null("/root/NetworkClient")
		if nc and nc.has_method("register_social_profile"):
			nc.register_social_profile()
	profile_updated.emit()

func _get_profile_bg_skin_id() -> String:
	var bg_hid: int = current_profile_bg if current_profile_bg > 0 else 47
	var hdb := get_node_or_null("/root/HeroDatabase")
	if hdb and hdb.has_method("get_equipped_skin_id"):
		return str(hdb.get_equipped_skin_id(bg_hid))
	return str(equipped_skins.get(str(bg_hid), "default"))

func get_hero_level(hero_id: int) -> int:
	if hero_id <= 0:
		return 1
	return MAX_HERO_LEVEL if int(hero_levels.get(str(hero_id), 1)) >= 2 else 1

func is_hero_level2(hero_id: int) -> bool:
	return get_hero_level(hero_id) >= 2

func get_hero_hp_bonus(hero_id: int) -> int:
	# Kept for compatibility with older callers. Level 2 no longer grants HP.
	return 0

func get_upgraded_hero_ids() -> Array[int]:
	var ids: Array[int] = []
	for k in hero_levels.keys():
		var hid := int(str(k))
		if hid > 0 and int(hero_levels[k]) >= 2:
			ids.append(hid)
	ids.sort()
	return ids

func can_upgrade_hero_to_lv2(hero_id: int) -> Dictionary:
	var shards := get_hero_shards(hero_id)
	var cur_lv := get_hero_level(hero_id)
	var is_owned := HeroDatabase.is_hero_owned(hero_id) if (HeroDatabase and hero_id > 0) else false
	var is_max := cur_lv >= MAX_HERO_LEVEL
	var reason := ""
	if hero_id <= 0:
		reason = "Danh tướng không hợp lệ."
	elif not is_owned:
		reason = "Hãy chiêu mộ danh tướng này trước khi nâng cấp."
	elif is_max:
		reason = "Tướng đã đạt cấp tối đa (Level 2)."
	elif shards < UPGRADE_LV2_SHARDS_COST and current_silver < UPGRADE_LV2_SILVER_COST:
		reason = "Cần đủ %d mảnh và %s Bạc." % [UPGRADE_LV2_SHARDS_COST, str(UPGRADE_LV2_SILVER_COST)]
	elif shards < UPGRADE_LV2_SHARDS_COST:
		reason = "Còn thiếu %d mảnh nữa (%d/%d)." % [UPGRADE_LV2_SHARDS_COST - shards, shards, UPGRADE_LV2_SHARDS_COST]
	elif current_silver < UPGRADE_LV2_SILVER_COST:
		reason = "Thiếu %d Bạc làm phí nâng cấp." % [UPGRADE_LV2_SILVER_COST - current_silver]
	var ready := (hero_id > 0 and is_owned and not is_max and shards >= UPGRADE_LV2_SHARDS_COST and current_silver >= UPGRADE_LV2_SILVER_COST)
	return {
		"can_upgrade": ready,
		"is_owned": is_owned,
		"is_max_level": is_max,
		"level": cur_lv,
		"shards": shards,
		"shards_needed": UPGRADE_LV2_SHARDS_COST,
		"silver": current_silver,
		"silver_needed": UPGRADE_LV2_SILVER_COST,
		"reason": reason
	}

func upgrade_hero_to_level2(hero_id: int) -> Dictionary:
	var check_info := can_upgrade_hero_to_lv2(hero_id)
	if not bool(check_info.get("can_upgrade", false)):
		return {
			"ok": false,
			"reason": str(check_info.get("reason", "Không thể nâng cấp.")),
			"details": check_info
		}
	var remaining_shards := int(check_info["shards"]) - UPGRADE_LV2_SHARDS_COST
	var key := str(hero_id)
	if remaining_shards <= 0:
		hero_shards.erase(key)
	else:
		hero_shards[key] = remaining_shards
	current_silver -= UPGRADE_LV2_SILVER_COST
	hero_levels[key] = MAX_HERO_LEVEL
	save_session()
	save_profile_to_appwrite()
	hero_upgraded.emit(hero_id, MAX_HERO_LEVEL)
	profile_updated.emit()
	return {
		"ok": true,
		"hero_id": hero_id,
		"new_level": MAX_HERO_LEVEL,
		"shards_spent": UPGRADE_LV2_SHARDS_COST,
		"silver_spent": UPGRADE_LV2_SILVER_COST,
		"remaining_shards": remaining_shards,
		"remaining_silver": current_silver
	}

# --- Danh hiệu & Nền hồ sơ tướng ---
func get_available_titles() -> Array:
	var list: Array = []
	list.append({"id":"title_doc_chien","name":Rewards.RECIPES.title_doc_chien.name,"desc":"Danh hiệu chế tác tại Quân Xưởng.","badge_type":"bronze","unlocked":unlocked_cosmetics.has("title_doc_chien"),"req_text":"Chế tác tại Quân Xưởng"})
	for key in hero_mastery:
		for tier in [3, 10]:
			if mastery_claimed(int(key), tier):
				var id := ("legend_" if tier == 10 else "master_") + str(key)
				list.append({"id":id, "name":title_name(id), "desc":"Công Huân · " + str(HeroDatabase.get_hero(int(key)).name), "unlocked":true})
	for page in claimed_album_milestones:
		if album_claimed(page, "Vàng"):
			var id := "epic_" + str(page)
			list.append({"id":id, "name":title_name(id), "desc":"Sử ký · " + str(Albums.PAGES[page].title), "unlocked":true})
	if season_cosmetics.has("season_title"): list.append({"id":"season_title", "name":title_name("season_title"), "desc":"Chiếu Chỉ Thiên Hạ · Cấp 40", "unlocked":true})
	var admin_unlocked: bool = is_admin()
	list.append({
		"id": "admin",
		"name": "ADMIN",
		"desc": "Danh hiệu tối cao độc quyền dành riêng cho Quản Trị Viên Đại Việt Chiến.",
		"badge_type": "rainbow_neon",
		"unlocked": admin_unlocked,
		"req_text": "Chỉ dành cho nick có nhãn (label) 'admin' trong hệ thống Appwrite"
	})
	return list

func equip_title(title_id: String) -> void:
	var clean = title_id.strip_edges().to_lower()
	if clean == "admin" and not is_admin():
		print("[AuthManager] Không thể trang bị danh hiệu ADMIN do tài khoản không có quyền admin!")
		return
	if clean == "season_title" and not season_cosmetics.has(clean): return
	if clean == "title_doc_chien" and not unlocked_cosmetics.has(clean): return
	if clean.begins_with("legend_") or clean.begins_with("master_") or clean.begins_with("epic_"):
		if not get_available_titles().any(func(entry): return entry.id == clean): return
	current_title = clean
	save_session()
	save_profile_to_appwrite()
	var nc = get_node_or_null("/root/NetworkClient")
	if nc and nc.has_method("register_social_profile"):
		nc.register_social_profile()
	profile_updated.emit()

func unequip_title() -> void:
	current_title = ""
	save_session()
	save_profile_to_appwrite()
	var nc = get_node_or_null("/root/NetworkClient")
	if nc and nc.has_method("register_social_profile"):
		nc.register_social_profile()
	profile_updated.emit()

func set_profile_bg(hero_id: int) -> void:
	current_profile_bg = hero_id
	save_session()
	save_profile_to_appwrite()
	var nc = get_node_or_null("/root/NetworkClient")
	if nc and nc.has_method("register_social_profile"):
		nc.register_social_profile()
	profile_updated.emit()


# --- Monthly Calendar Login Rewards ---
const MONTHLY_MILESTONES = [
	{"days": 5,  "tickets": 2, "silver": 2000,  "gold": 0,  "label": "5 Ngày"},
	{"days": 10, "tickets": 3, "silver": 3000,  "gold": 20, "label": "10 Ngày"},
	{"days": 15, "tickets": 4, "silver": 5000,  "gold": 30, "label": "15 Ngày"},
	{"days": 20, "tickets": 5, "silver": 6000,  "gold": 50, "label": "20 Ngày"},
	{"days": 25, "tickets": 7, "silver": 10000, "gold": 80, "label": "25 Ngày"},
]

static func get_days_in_month(year: int, month: int) -> int:
	var days_per_month := [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
	if month < 1 or month > 12:
		return 30
	if month == 2 and ((year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)):
		return 29
	return days_per_month[month]

static func get_first_weekday_monday_index(year: int, month: int) -> int:
	# Convert Godot weekday (0=Sun..6=Sat) to Vietnamese calendar column (0=Mon..6=Sun).
	var noon_unix: int = int(Time.get_unix_time_from_datetime_dict({
		"year": year, "month": month, "day": 1, "hour": 12, "minute": 0, "second": 0
	}))
	var dt := Time.get_datetime_dict_from_unix_time(noon_unix)
	return (int(dt.get("weekday", 1)) + 6) % 7

func _parse_int_array(raw_val: Variant, min_val: int, max_val: int) -> Array:
	var parsed: Variant = raw_val
	if raw_val is String:
		if str(raw_val).strip_edges().is_empty():
			return []
		parsed = JSON.parse_string(str(raw_val))
	var out: Array = []
	if parsed is Array:
		for item in parsed:
			var v := int(item)
			if v >= min_val and v <= max_val and not out.has(v):
				out.append(v)
	out.sort()
	return out

func _sync_monthly_checkin_month(target_month: String) -> void:
	if monthly_checkin_month != target_month:
		if not monthly_checkin_month.is_empty():
			monthly_checkin_days.clear()
			monthly_checkin_milestones.clear()
		monthly_checkin_month = target_month

func get_monthly_calendar_context() -> Dictionary:
	var dt: Dictionary = _debug_calendar_date if not _debug_calendar_date.is_empty() else Time.get_datetime_dict_from_system()
	var year: int = int(dt.get("year", 2026))
	var month: int = clampi(int(dt.get("month", 1)), 1, 12)
	var days_in_month: int = get_days_in_month(year, month)
	var day: int = clampi(int(dt.get("day", 1)), 1, days_in_month)
	var month_key := "%04d-%02d" % [year, month]
	_sync_monthly_checkin_month(month_key)
	return {
		"year": year,
		"month": month,
		"day": day,
		"month_key": month_key,
		"days_in_month": days_in_month,
		"first_weekday_idx": get_first_weekday_monday_index(year, month),
	}

func get_monthly_day_reward(day_num: int, days_in_month: int = 31) -> Dictionary:
	if day_num == days_in_month:
		return {"day": day_num, "tickets": 5, "silver": 5000, "gold": 50, "special": true}
	if day_num == 28:
		return {"day": day_num, "tickets": 4, "silver": 4000, "gold": 30, "special": true}
	if day_num == 21:
		return {"day": day_num, "tickets": 3, "silver": 3000, "gold": 20, "special": true}
	if day_num == 14:
		return {"day": day_num, "tickets": 3, "silver": 2500, "gold": 15, "special": true}
	if day_num == 7:
		return {"day": day_num, "tickets": 2, "silver": 2000, "gold": 10, "special": true}
	if day_num == 1:
		return {"day": day_num, "tickets": 1, "silver": 1500, "gold": 10, "special": true}
	if day_num % 5 == 0:
		return {"day": day_num, "tickets": 2 if day_num >= 15 else 1, "silver": 1500 + day_num * 50, "gold": 15 if day_num >= 15 else 0, "special": true}
	if day_num % 3 == 0:
		return {"day": day_num, "tickets": 1, "silver": 1000 + day_num * 40, "gold": 0, "special": false}
	if day_num % 2 == 0:
		return {"day": day_num, "tickets": 0, "silver": 1200 + day_num * 50, "gold": 10, "special": false}
	return {"day": day_num, "tickets": 0, "silver": 1000 + day_num * 50, "gold": 0, "special": false}

func is_monthly_day_claimed(day_num: int) -> bool:
	get_monthly_calendar_context()
	return monthly_checkin_days.has(day_num)

func can_claim_monthly_checkin_today() -> bool:
	var ctx := get_monthly_calendar_context()
	return not monthly_checkin_days.has(int(ctx["day"]))

func is_monthly_milestone_claimed(target_days: int) -> bool:
	get_monthly_calendar_context()
	return monthly_checkin_milestones.has(target_days)

func can_claim_monthly_milestone(target_days: int) -> bool:
	var ctx := get_monthly_calendar_context()
	return monthly_checkin_days.size() >= target_days and not monthly_checkin_milestones.has(target_days)

func can_claim_any_monthly_reward() -> bool:
	if can_claim_monthly_checkin_today():
		return true
	for ms in MONTHLY_MILESTONES:
		if can_claim_monthly_milestone(int(ms["days"])):
			return true
	return false

func claim_monthly_checkin_today() -> Dictionary:
	var ctx := get_monthly_calendar_context()
	var today_day: int = int(ctx["day"])
	var month_key: String = str(ctx["month_key"])
	var days_in_month: int = int(ctx["days_in_month"])
	if monthly_checkin_days.has(today_day):
		return {"success": false, "message": "Hôm nay (%02d/%02d) Đại Tướng Quân đã điểm danh rồi!" % [today_day, int(ctx["month"])]}

	var reward := get_monthly_day_reward(today_day, days_in_month)
	var tickets: int = int(reward.get("tickets", 0))
	var silver: int = int(reward.get("silver", 0))
	var gold: int = int(reward.get("gold", 0))

	monthly_checkin_month = month_key
	monthly_checkin_days.append(today_day)
	monthly_checkin_days.sort()
	last_checkin_date = "%s-%02d" % [month_key, today_day]
	current_hero_tickets += tickets
	current_silver += silver
	current_gold += gold

	_save_local_user_checkin()
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	print("[AuthManager] Điểm danh lịch tháng %s (Ngày %d): +%d Vé, +%d Bạc, +%d Kim Cương" % [month_key, today_day, tickets, silver, gold])
	return {"success": true, "day": today_day, "month_key": month_key, "tickets": tickets, "silver": silver, "gold": gold}

func claim_monthly_milestone(target_days: int) -> Dictionary:
	get_monthly_calendar_context()
	if monthly_checkin_milestones.has(target_days):
		return {"success": false, "message": "Mốc thưởng này đã được nhận rồi!"}
	if monthly_checkin_days.size() < target_days:
		return {"success": false, "message": "Cần điểm danh đủ %d ngày trong tháng!" % target_days}
	for ms in MONTHLY_MILESTONES:
		if int(ms["days"]) == target_days:
			var tickets: int = int(ms["tickets"])
			var silver: int = int(ms["silver"])
			var gold: int = int(ms["gold"])
			monthly_checkin_milestones.append(target_days)
			monthly_checkin_milestones.sort()
			current_hero_tickets += tickets
			current_silver += silver
			current_gold += gold
			_save_local_user_checkin()
			save_session()
			save_profile_to_appwrite()
			profile_updated.emit()
			return {"success": true, "days": target_days, "tickets": tickets, "silver": silver, "gold": gold}
	return {"success": false, "message": "Mốc điểm danh không hợp lệ!"}

func dev_set_calendar_day(day_num: int) -> void:
	var ctx := get_monthly_calendar_context()
	_debug_calendar_date = {
		"year": int(ctx["year"]),
		"month": int(ctx["month"]),
		"day": clampi(day_num, 1, int(ctx["days_in_month"]))
	}

func dev_reset_monthly_checkin() -> void:
	_debug_calendar_date.clear()
	monthly_checkin_days.clear()
	monthly_checkin_milestones.clear()
	last_checkin_date = ""
	_save_local_user_checkin()
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()

# --- 7-Day Login Rewards (Legacy Compatibility) ---
const SEVEN_DAY_REWARDS = [
	{"day": 1, "tickets": 1, "silver": 1000, "title": "Khởi Sự Nghĩa Quân"},
	{"day": 2, "tickets": 2, "silver": 2000, "title": "Binh Hùng Tướng Mạnh"},
	{"day": 3, "tickets": 3, "silver": 3000, "title": "Uy Chấn Biên Cương"},
	{"day": 4, "tickets": 4, "silver": 4000, "title": "Đại Thắng Vang Dội"},
	{"day": 5, "tickets": 5, "silver": 5000, "title": "Thống Soái Ba Quân"},
	{"day": 6, "tickets": 6, "silver": 6000, "title": "Xã Tắc Vững Bền"},
	{"day": 7, "tickets": 7, "silver": 7000, "title": "Đại Định Giang Sơn (Thần Thưởng)"},
]

# --- 7-Day Login Rewards (Đảm bảo đúng 7 ngày đầu, không quay vòng, độc lập theo nick) ---
func _get_user_checkin_file(uid: String = "") -> String:
	if uid == "":
		uid = current_user_id
	if uid == "":
		return "user://checkin_guest.json"
	var clean_uid = uid.replace("/", "_").replace("\\", "_").replace(":", "_").replace("@", "_")
	return "user://checkin_%s.json" % clean_uid

func _load_local_user_checkin() -> void:
	if current_user_id == "":
		return
	var path = _get_user_checkin_file(current_user_id)
	if FileAccess.file_exists(path):
		var file = FileAccess.open(path, FileAccess.READ)
		if file:
			var parsed = JSON.parse_string(file.get_as_text())
			if parsed is Dictionary:
				if parsed.has("claimed") and parsed["claimed"] is Array:
					for d in parsed["claimed"]:
						var d_int = int(d)
						if d_int >= 1 and d_int <= 7 and not checkin_7day_claimed.has(d_int):
							checkin_7day_claimed.append(d_int)
				if parsed.has("last_date") and last_checkin_date == "":
					last_checkin_date = str(parsed["last_date"])
				var file_month := str(parsed.get("monthly_month", ""))
				if not file_month.is_empty():
					if monthly_checkin_month.is_empty():
						monthly_checkin_month = file_month
					if file_month == monthly_checkin_month:
						for d_m in _parse_int_array(parsed.get("monthly_days", []), 1, 31):
							if not monthly_checkin_days.has(d_m):
								monthly_checkin_days.append(d_m)
						monthly_checkin_days.sort()
						for ms_m in _parse_int_array(parsed.get("monthly_milestones", []), 1, 31):
							if not monthly_checkin_milestones.has(ms_m):
								monthly_checkin_milestones.append(ms_m)
						monthly_checkin_milestones.sort()

func _save_local_user_checkin() -> void:
	if disable_session_save or current_user_id == "":
		return
	var path = _get_user_checkin_file(current_user_id)
	var file = FileAccess.open(path, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify({
			"userId": current_user_id,
			"claimed": checkin_7day_claimed,
			"last_date": last_checkin_date,
			"monthly_month": monthly_checkin_month,
			"monthly_days": monthly_checkin_days,
			"monthly_milestones": monthly_checkin_milestones
		}))

func is_checkin_day_claimed(day_num: int) -> bool:
	return checkin_7day_claimed.has(day_num)

func can_claim_checkin_today() -> bool:
	return can_claim_any_monthly_reward()

func get_next_checkin_day() -> int:
	return clampi(checkin_7day_claimed.size() + 1, 1, 7)

func claim_7day_reward(day_num: int) -> Dictionary:
	# 1. Giới hạn nghiêm ngặt chỉ từ ngày 1 đến ngày 7
	if day_num < 1 or day_num > 7:
		print("[AuthManager] Ngày điểm danh không hợp lệ: ", day_num)
		return {"success": false, "message": "Chỉ có quà điểm danh từ ngày 1 đến ngày 7!"}

	# 2. Đã nhận đủ 7 ngày thì hoàn tất vĩnh viễn cho nick này, tuyệt đối không lặp lại vòng mới
	if checkin_7day_claimed.size() >= 7:
		print("[AuthManager] Nick này đã hoàn thành trọn vẹn 7 ngày điểm danh tân thủ!")
		return {"success": false, "message": "Đã hoàn thành toàn bộ 7 ngày điểm danh tân thủ!"}

	# 3. Ngày này đã nhận rồi thì không cho nhận lại
	if checkin_7day_claimed.has(day_num):
		print("[AuthManager] Phần thưởng ngày %d đã nhận rồi!" % day_num)
		return {"success": false, "message": "Phần thưởng ngày này đã được nhận trước đó!"}

	# 4. Bắt buộc nhận tuần tự theo ngày tiếp theo (không nhảy ngày)
	var expected_day = get_next_checkin_day()
	if day_num != expected_day:
		print("[AuthManager] Chưa tới lượt nhận ngày %d, lượt tiếp theo là ngày %d" % [day_num, expected_day])
		return {"success": false, "message": "Chưa đến lượt nhận quà ngày này!"}

	# 5. Mỗi ngày thực tế chỉ điểm danh 1 lần
	var today = Time.get_date_string_from_system()
	if last_checkin_date == today:
		print("[AuthManager] Hôm nay đã điểm danh rồi!")
		return {"success": false, "message": "Hôm nay Đại Tướng Quân đã điểm danh rồi!"}

	# Hợp lệ -> Thêm vào danh sách và cộng thưởng
	checkin_7day_claimed.append(day_num)
	last_checkin_date = today

	var tickets = day_num
	var silver = day_num * 1000
	current_hero_tickets += tickets
	current_silver += silver

	_save_local_user_checkin()
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	print("[AuthManager] Điểm danh thành công Ngày %d! (+%d Vé, +%d Bạc) Tiến trình: %d/7" % [day_num, tickets, silver, checkin_7day_claimed.size()])
	return {"success": true, "day": day_num, "tickets": tickets, "silver": silver}

func dev_reset_7day_checkin() -> void:
	checkin_7day_claimed.clear()
	last_checkin_date = ""
	monthly_checkin_month = ""
	monthly_checkin_days.clear()
	monthly_checkin_milestones.clear()
	_debug_calendar_date.clear()
	_save_local_user_checkin()
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()

func dev_advance_checkin_day() -> void:
	last_checkin_date = ""
	_save_local_user_checkin()
	save_session()
	profile_updated.emit()

# --- Mailbox System (Tối ưu theo nick, không theo máy) ---
func _get_user_mailbox_file(uid: String = "") -> String:
	if uid == "":
		uid = current_user_id
	if uid == "":
		return "user://mailbox_guest.json"
	var clean_uid = uid.replace("/", "_").replace("\\", "_").replace(":", "_").replace("@", "_")
	return "user://mailbox_%s.json" % clean_uid

func _load_local_user_mailbox() -> void:
	if current_user_id == "":
		return
	var path = _get_user_mailbox_file(current_user_id)
	if FileAccess.file_exists(path):
		var file = FileAccess.open(path, FileAccess.READ)
		if file:
			var parsed = JSON.parse_string(file.get_as_text())
			if parsed is Dictionary:
				if parsed.has("claimed") and parsed["claimed"] is Array:
					for m in parsed["claimed"]:
						if not claimed_mails.has(str(m)):
							claimed_mails.append(str(m))
				if parsed.has("deleted") and parsed["deleted"] is Array:
					for m in parsed["deleted"]:
						if not deleted_mails.has(str(m)):
							deleted_mails.append(str(m))

func _save_local_user_mailbox() -> void:
	if current_user_id == "":
		return
	var path = _get_user_mailbox_file(current_user_id)
	var file = FileAccess.open(path, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify({
			"userId": current_user_id,
			"claimed": claimed_mails,
			"deleted": deleted_mails
		}))

func is_mail_claimed(mail_id: String) -> bool:
	return claimed_mails.has(mail_id)

func is_mail_deleted(mail_id: String) -> bool:
	return deleted_mails.has(mail_id)

func claim_mail_reward(mail_id: String) -> Dictionary:
	if is_mail_claimed(mail_id):
		return {"success": false, "message": "Thư đã nhận trước đó"}
	if not claimed_mails.has(mail_id):
		claimed_mails.append(mail_id)
	
	var res = {"success": true, "silver": 0, "tickets": 0}
	if mail_id == "tan_thu_gift":
		current_silver += 5000
		current_hero_tickets += 1
		res["silver"] = 5000
		res["tickets"] = 1
	
	_save_local_user_mailbox()
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	return res

func delete_mail(mail_id: String) -> bool:
	if not deleted_mails.has(mail_id):
		deleted_mails.append(mail_id)
	_save_local_user_mailbox()
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()
	return true

# ID duy nhất của laptop nhà phát triển
const DEV_LAPTOP_MACHINE_IDS: Array[String] = [
	"87b3fe32-b39f-11f0-abd7-806e6f6e6963",
	"{87b3fe32-b39f-11f0-abd7-806e6f6e6963}"
]

func is_dev_machine() -> bool:
	var raw_id = OS.get_unique_id().strip_edges().to_lower()
	var clean_id = raw_id.replace("{", "").replace("}", "")
	return (raw_id in DEV_LAPTOP_MACHINE_IDS or clean_id in DEV_LAPTOP_MACHINE_IDS)

func get_military_rank_info() -> Dictionary:
	var pts = get_military_points()
	var current_tier = MILITARY_TIERS[0]
	var next_tier = MILITARY_TIERS[0]

	for i in range(MILITARY_TIERS.size() - 1, -1, -1):
		if pts >= MILITARY_TIERS[i]["min"]:
			current_tier = MILITARY_TIERS[i]
			if i < MILITARY_TIERS.size() - 1:
				next_tier = MILITARY_TIERS[i + 1]
			else:
				next_tier = current_tier
			break

	var progress = 1.0
	if current_tier["tier"] < 12:
		var span = float(next_tier["min"] - current_tier["min"])
		if span > 0:
			progress = clampf(float(pts - current_tier["min"]) / span, 0.0, 1.0)

	return {
		"points": pts,
		"tier": current_tier["tier"],
		"name": current_tier["name"],
		"badge": current_tier["badge"],
		"full_name": "%s %s" % [current_tier["badge"], current_tier["name"]],
		"next_min": next_tier["min"],
		"progress": progress
	}

# --- Tutorial Reward ---
# Lần đầu chơi tân thủ cho được 20Exp cho vừa tròn lên cấp 2. Tướng Lý Thường Kiệt +5 Exp quân hàm.
func claim_tutorial_reward(exp_amt: int = 20, silver_amt: int = 5000, gold_amt: int = 0) -> Dictionary:
	var old_lvl = current_level
	var old_exp_val = current_exp
	tutorial_reward_claimed = true
	add_general("ly_thuong_kiet")
	current_silver += silver_amt
	current_gold += gold_amt
	var exp_res = add_exp(exp_amt)
	set_onboarding_done()
	save_session()
	save_profile_to_appwrite()

	pending_exp_gain = {
		"old_level": old_lvl,
		"old_exp": old_exp_val,
		"new_level": current_level,
		"new_exp": current_exp,
		"exp_added": exp_amt,
		"show_modal": true
	}

	profile_updated.emit()

	return {
		"exp_result": exp_res,
		"silver": current_silver,
		"gold": current_gold,
		"generals": current_generals,
		"military_info": get_military_rank_info()
	}

# --- Appwrite Account Prefs Sync ---
func fetch_profile_from_appwrite(on_completed: Callable = Callable()) -> void:
	var uid := current_user_id
	var http = HTTPRequest.new()
	http.timeout = 15.0
	add_child(http)

	var url = ENDPOINT + "/account/prefs"
	var headers = get_auth_headers(true)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		http.queue_free()
		if uid != current_user_id or not is_logged_in:
			return
		profile_sync = ProfileSync.FAILED
		if response_code == 200:
			var json = JSON.new()
			if json.parse(resp_body.get_string_from_utf8()) == OK:
				var data = json.get_data()
				if data is Dictionary:
					var needs_init_on_appwrite: bool = false

					if data.has("level") and int(data["level"]) > 0:
						current_level = int(data["level"])
					else:
						current_level = 1
						needs_init_on_appwrite = true

					if data.has("exp"):
						current_exp = int(data["exp"])
					else:
						current_exp = 0
						needs_init_on_appwrite = true

					if normalize_exp_progress():
						needs_init_on_appwrite = true

					if data.has("silver"):
						current_silver = int(data["silver"])
					else:
						current_silver = 5000
						needs_init_on_appwrite = true

					if data.has("gold"):
						current_gold = int(data["gold"])
					else:
						current_gold = 0
						needs_init_on_appwrite = true

					if data.has("rank2v2Points"):
						current_2v2_points = int(data["rank2v2Points"])
					else:
						current_2v2_points = 1200
						needs_init_on_appwrite = true

					# 2v2 Rank & Stars: NẾU TRÊN APPWRITE CHƯA CÓ -> BẮT BUỘC 0 SAO & RANK 0 (DÂN BINH)!
					if data.has("rank2v2Index"):
						current_2v2_rank_index = int(data["rank2v2Index"])
					else:
						current_2v2_rank_index = 0
						needs_init_on_appwrite = true

					if data.has("rank2v2Stars"):
						current_2v2_stars = int(data["rank2v2Stars"])
					else:
						current_2v2_stars = 0
						needs_init_on_appwrite = true

					if data.has("rank2v2AccPoints"):
						current_2v2_accumulation_points = int(data["rank2v2AccPoints"])
					else:
						current_2v2_accumulation_points = 0
						needs_init_on_appwrite = true

					var normalized_rank := _normalize_saved_rank_state()
					if normalized_rank:
						needs_init_on_appwrite = true

					if data.has("wins"):
						current_wins = max(0, int(data["wins"]))
					else:
						current_wins = 0
						needs_init_on_appwrite = true
					if data.has("losses"):
						current_losses = max(0, int(data["losses"]))
					else:
						current_losses = 0
						needs_init_on_appwrite = true

					if data.has("tutorialRewardClaimed"):
						tutorial_reward_claimed = bool(data["tutorialRewardClaimed"])
					else:
						tutorial_reward_claimed = false
						needs_init_on_appwrite = true

					if data.has("onboardingComplete"):
						onboarding_completed = bool(data["onboardingComplete"])
					elif tutorial_reward_claimed or current_level > 1 or current_exp > 0 or current_generals.size() > 1:
						onboarding_completed = true
					else:
						onboarding_completed = false

					if data.has("hasPlayedBefore"):
						has_played_before = bool(data["hasPlayedBefore"])
					elif data.has("tutorialCompleted"):
						has_played_before = bool(data["tutorialCompleted"])
					else:
						has_played_before = onboarding_completed or tutorial_reward_claimed
					if has_played_before:
						onboarding_completed = true
					elif current_wins > 0 or current_losses > 0:
						# Tài khoản đã có lịch sử đấu thì không còn là người mới.
						has_played_before = true
						onboarding_completed = true

					if data.has("generals"):
						var g_val = data["generals"]
						if g_val is String and g_val != "":
							current_generals = Array(g_val.split(","))
						elif g_val is Array:
							current_generals = g_val
					else:
						current_generals = ["ly_thuong_kiet"]
						needs_init_on_appwrite = true
					if current_generals.is_empty():
						current_generals = ["ly_thuong_kiet"]
					if not data.has("workshop"):
						_load_workshop({})
					if data.has("workshop"):
						var workshop = JSON.parse_string(data.workshop) if data.workshop is String else data.workshop
						if workshop is Dictionary: _load_workshop(workshop)
					if data.has("heroShards"):
						hero_shards = _parse_hero_shards(data["heroShards"])
					else:
						hero_shards = {}
					if data.has("heroLevels"):
						hero_levels = _parse_hero_levels(data["heroLevels"])
					else:
						hero_levels = {}
					if data.has("equippedSkins"):
						equipped_skins = _parse_equipped_skins(data["equippedSkins"])
						_sync_equipped_skins_to_db(true)
					elif is_admin():
						_sync_equipped_skins_to_db(false)
					else:
						equipped_skins.clear()
						_sync_equipped_skins_to_db(true)

					if data.has("heroTickets"):
						current_hero_tickets = int(data["heroTickets"])
					else:
						current_hero_tickets = 0
						needs_init_on_appwrite = true
					if data.has("skinTickets"):
						current_skin_tickets = int(data["skinTickets"])
					else:
						current_skin_tickets = 0
					if data.has("checkin7DayClaimed"):
						var c_val = data["checkin7DayClaimed"]
						if c_val is String and c_val != "":
							var parsed = JSON.parse_string(c_val)
							if parsed is Array:
								checkin_7day_claimed = parsed
						elif c_val is Array:
							checkin_7day_claimed = c_val
					if data.has("lastCheckinDate"):
						last_checkin_date = str(data["lastCheckinDate"])
					if data.has("monthlyCheckinMonth"):
						monthly_checkin_month = str(data["monthlyCheckinMonth"])
					if data.has("monthlyCheckinDays"):
						monthly_checkin_days = _parse_int_array(data["monthlyCheckinDays"], 1, 31)
					if data.has("monthlyCheckinMilestones"):
						monthly_checkin_milestones = _parse_int_array(data["monthlyCheckinMilestones"], 1, 31)
					if data.has("dailyQuestsData"):
						var q_val = data["dailyQuestsData"]
						if q_val is String and q_val != "":
							var parsed = JSON.parse_string(q_val)
							if parsed is Dictionary:
								daily_quests_data = parsed
						elif q_val is Dictionary:
							daily_quests_data = q_val
						_sanitize_daily_quests_data()
					if data.has("redeemedCodes"):
						var r_val = data["redeemedCodes"]
						if r_val is String and r_val != "":
							var parsed_rc = JSON.parse_string(r_val)
							if parsed_rc is Array:
								redeemed_codes = parsed_rc
						elif r_val is Array:
							redeemed_codes = r_val
					if data.has("claimedMails"):
						var c_val = data["claimedMails"]
						if c_val is String and c_val != "":
							var parsed_cm = JSON.parse_string(c_val)
							if parsed_cm is Array:
								for item in parsed_cm:
									if not claimed_mails.has(str(item)):
										claimed_mails.append(str(item))
						elif c_val is Array:
							for item in c_val:
								if not claimed_mails.has(str(item)):
									claimed_mails.append(str(item))
					if data.has("deletedMails"):
						var d_val = data["deletedMails"]
						if d_val is String and d_val != "":
							var parsed_dm = JSON.parse_string(d_val)
							if parsed_dm is Array:
								for item in parsed_dm:
									if not deleted_mails.has(str(item)):
										deleted_mails.append(str(item))
						elif d_val is Array:
							for item in d_val:
								if not deleted_mails.has(str(item)):
									deleted_mails.append(str(item))
					_load_local_user_mailbox()
					_save_local_user_mailbox()
					_load_local_user_checkin()
					_save_local_user_checkin()
					if data.has("code"):
						admin_gift_code = str(data["code"])
					if data.has("gift"):
						admin_gift_reward = str(data["gift"])
					elif data.has("qua"):
						admin_gift_reward = str(data["qua"])
					elif data.has("reward"):
						admin_gift_reward = str(data["reward"])

					if data.has("title"):
						current_title = str(data["title"])
					if data.has("profileBg"):
						current_profile_bg = int(data["profileBg"])
					if current_title == "admin" and not is_admin():
						current_title = ""

					save_session()

					if needs_init_on_appwrite:
						print("[AuthManager] Tài khoản mới hoặc thiếu prefs Appwrite -> Đang khởi tạo chuẩn: Rank 0 Dân Binh, 0 sao, 0 điểm!")
						save_profile_to_appwrite()

					profile_sync = ProfileSync.READY
					profile_updated.emit()
					sync_leaderboard_entry()
					print("[AuthManager] Đồng bộ Appwrite thành công! User: %s, Level: %d, Exp: %d, Bạc: %d, Vé: %d, 2v2: Rank %d (%s), %d sao, %d/100 điểm tích lũy" % [
						current_user_name, current_level, current_exp, current_silver, current_hero_tickets, current_2v2_rank_index,
						RankSystem.get_rank_name(current_2v2_rank_index) if RankSystem else "Dân Binh",
						current_2v2_stars, current_2v2_accumulation_points
					])
		if on_completed.is_valid():
			on_completed.call()
	)

	if http.request(url, headers, HTTPClient.METHOD_GET) != OK:
		http.queue_free()
		profile_sync = ProfileSync.FAILED
		if on_completed.is_valid():
			on_completed.call()

func save_profile_to_appwrite(on_completed: Callable = Callable(), immediate: bool = false) -> void:
	if disable_session_save:
		if on_completed.is_valid(): on_completed.call()
		return
	save_session()

	if session_secret == "" and session_cookie == "":
		if on_completed.is_valid(): on_completed.call()
		return

	if on_completed.is_valid():
		_profile_save_callbacks.append(on_completed)

	if immediate:
		if is_instance_valid(_profile_save_timer) and not _profile_save_timer.is_stopped():
			_profile_save_timer.stop()
		_execute_save_profile_to_appwrite()
	else:
		_profile_save_pending = true
		if is_instance_valid(_profile_save_timer):
			_profile_save_timer.start(3.5)
		else:
			_execute_save_profile_to_appwrite()

func _execute_save_profile_to_appwrite() -> void:
	if _profile_save_in_flight:
		_profile_save_pending = true
		return
	_profile_save_pending = false
	var callbacks = _profile_save_callbacks.duplicate()
	_profile_save_callbacks.clear()

	if disable_session_save or (session_secret == "" and session_cookie == ""):
		for cb in callbacks:
			if cb.is_valid(): cb.call()
		return

	var http = HTTPRequest.new()
	add_child(http)

	var url = ENDPOINT + "/account/prefs"
	var headers = get_auth_headers(true)
	var prefs_payload = {
		"level": current_level,
		"exp": current_exp,
		"silver": current_silver,
		"gold": current_gold,
		"heroTickets": current_hero_tickets,
		"skinTickets": current_skin_tickets,
		"checkin7DayClaimed": JSON.stringify(checkin_7day_claimed),
		"lastCheckinDate": last_checkin_date,
		"monthlyCheckinMonth": monthly_checkin_month,
		"monthlyCheckinDays": JSON.stringify(monthly_checkin_days),
		"monthlyCheckinMilestones": JSON.stringify(monthly_checkin_milestones),
		"dailyQuestsData": JSON.stringify(daily_quests_data),
		"militaryPoints": get_military_points(),
		"rank2v2Points": current_2v2_points,
		"rank2v2Index": current_2v2_rank_index,
		"rank2v2Stars": current_2v2_stars,
		"rank2v2AccPoints": current_2v2_accumulation_points,
		"wins": current_wins,
		"losses": current_losses,
		"generals": ",".join(current_generals),
		"workshop": JSON.stringify(_workshop_data()),
		"heroShards": JSON.stringify(hero_shards),
		"heroLevels": JSON.stringify(hero_levels),
		"equippedSkins": JSON.stringify(equipped_skins),
		"tutorialRewardClaimed": tutorial_reward_claimed,
		"onboardingComplete": onboarding_completed or tutorial_reward_claimed,
		"tutorialCompleted": onboarding_completed or tutorial_reward_claimed,
		"hasPlayedBefore": has_played_before or onboarding_completed or tutorial_reward_claimed,
		"redeemedCodes": JSON.stringify(redeemed_codes),
		"claimedMails": JSON.stringify(claimed_mails),
		"deletedMails": JSON.stringify(deleted_mails),
		"title": current_title,
		"profileBg": current_profile_bg
	}
	if current_user_email == "vdthanh224@gmail.com" or current_user_name == "Thành Hydro" or is_admin():
		prefs_payload["code"] = admin_gift_code
		prefs_payload["gift"] = admin_gift_reward
		prefs_payload["qua"] = admin_gift_reward
	_profile_save_in_flight = true
	var body = JSON.stringify({
		"prefs": prefs_payload
	})

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		_profile_last_save_ok = response_code == 200
		_profile_save_in_flight = false
		http.queue_free()
		if response_code == 200:
			print("[AuthManager] Đã lưu thông tin Profile lên Appwrite thành công!")
		else:
			print("[AuthManager] Lưu Profile Appwrite kết quả mã: ", response_code)
			_profile_save_pending = true
			if is_instance_valid(_profile_save_timer): _profile_save_timer.start()
		for cb in callbacks:
			if cb.is_valid():
				cb.call()
		if response_code == 200 and _profile_save_pending:
			_execute_save_profile_to_appwrite()
	)

	var request_error := http.request(url, headers, HTTPClient.METHOD_PATCH, body)
	if request_error != OK:
		_profile_save_in_flight = false
		http.queue_free()
		_profile_save_pending = true
		_profile_save_callbacks.append_array(callbacks)
		if is_instance_valid(_profile_save_timer): _profile_save_timer.start()

# --- Leaderboard Real Data Synchronization (Appwrite Singapore) ---
func get_leaderboard_doc_id() -> String:
	var key = current_user_id if not current_user_id.is_empty() else current_user_email
	if key.is_empty():
		key = current_user_name
	if key.is_empty():
		key = "guest_" + OS.get_unique_id()
	return "lb_" + key.md5_text().substr(0, 24)

func get_leaderboard_player_data() -> Dictionary:
	var tier_info = get_military_rank_info()
	var rank_name = "Dân Binh"
	var rs = get_node_or_null("/root/RankSystem")
	if rs and rs.has_method("get_rank_name"):
		rank_name = rs.get_rank_name(current_2v2_rank_index)

	var p_data = {
		"user_id": current_user_id,
		"name": current_user_name,
		"email": current_user_email,
		"level": current_level,
		"exp": current_exp,
		"generals_count": current_generals.size(),
		"military_points": get_military_points(),
		"military_tier": tier_info.get("tier", 1),
		"military_name": tier_info.get("name", "Tân Binh"),
		"military_badge": tier_info.get("badge", "🔰"),
		"hero_tickets": current_hero_tickets,
		"skin_tickets": current_skin_tickets,
		"rank_index": current_2v2_rank_index,
		"rank_name": rank_name,
		"rank_stars": current_2v2_stars,
		"rank_acc": current_2v2_accumulation_points,
		"rank_points": current_2v2_points,
		"wins": current_wins,
		"losses": current_losses,
		"title": current_title,
		"profile_bg": current_profile_bg,
		"avatar_frame": equipped_avatar_frame,
		"profile_bg_skin": _get_profile_bg_skin_id(),
		"updated_at": int(Time.get_unix_time_from_system())
	}
	if current_user_email == "vdthanh224@gmail.com" or current_user_name == "Thành Hydro" or is_admin():
		p_data["code"] = admin_gift_code
		p_data["gift"] = admin_gift_reward
		p_data["qua"] = admin_gift_reward
	return p_data

func sync_leaderboard_entry(on_completed: Callable = Callable(), force: bool = false) -> void:
	if disable_session_save:
		if on_completed.is_valid(): on_completed.call()
		return

	var now = Time.get_unix_time_from_system()
	if not force and (now - _last_leaderboard_sync_time < MIN_LEADERBOARD_SYNC_INTERVAL_SEC):
		if on_completed.is_valid(): on_completed.call()
		return

	_last_leaderboard_sync_time = now

	var http = HTTPRequest.new()
	add_child(http)

	var doc_id = get_leaderboard_doc_id()
	var player_data = get_leaderboard_player_data()
	var now_ms = int(Time.get_unix_time_from_system() * 1000.0)

	var payload_data = {
		"userId": "LEADERBOARD_PLAYER",
		"userName": JSON.stringify(player_data),
		"rankPoints": current_2v2_points,
		"timestamp": now_ms
	}
	var permissions = ["read(\"any\")", "update(\"any\")", "delete(\"any\")"]

	var patch_url = "%s/databases/game/collections/matchmaking_queue/documents/%s" % [ENDPOINT, doc_id]
	var headers = get_auth_headers(true)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		if response_code == 404:
			# Document does not exist yet -> Create with POST
			var post_http = HTTPRequest.new()
			add_child(post_http)
			var post_url = "%s/databases/game/collections/matchmaking_queue/documents" % ENDPOINT
			var post_body = JSON.stringify({
				"documentId": doc_id,
				"data": payload_data,
				"permissions": permissions
			})
			post_http.request_completed.connect(func(p_res, p_code, p_h, p_b):
				post_http.queue_free()
				http.queue_free()
				if p_code == 200 or p_code == 201:
					print("[AuthManager] Đã tạo mới bản ghi Bảng Vàng trên Appwrite thành công! Doc ID: ", doc_id)
				else:
					print("[AuthManager] Tạo bản ghi Bảng Vàng Appwrite mã: ", p_code)
				if on_completed.is_valid(): on_completed.call()
			)
			post_http.request(post_url, headers, HTTPClient.METHOD_POST, post_body)
		else:
			http.queue_free()
			if response_code == 200:
				print("[AuthManager] Đã cập nhật bản ghi Bảng Vàng trên Appwrite thành công! Doc ID: ", doc_id)
			else:
				print("[AuthManager] Cập nhật bản ghi Bảng Vàng Appwrite mã: ", response_code)
			if on_completed.is_valid(): on_completed.call()
	)

	var patch_body = JSON.stringify({
		"data": payload_data,
		"permissions": permissions
	})
	http.request(patch_url, headers, HTTPClient.METHOD_PATCH, patch_body)

func fetch_leaderboard_players(on_done: Callable, force: bool = false) -> void:
	var now = Time.get_unix_time_from_system()
	if not force and not _cached_leaderboard_players.is_empty() and (now - _last_leaderboard_fetch_time < LEADERBOARD_CACHE_TTL_SEC):
		if on_done.is_valid():
			on_done.call(_cached_leaderboard_players)
		return

	var http = HTTPRequest.new()
	add_child(http)

	var q_equal = "{\"method\":\"equal\",\"attribute\":\"userId\",\"values\":[\"LEADERBOARD_PLAYER\"]}".uri_encode()
	var q_limit = "{\"method\":\"limit\",\"values\":[30]}".uri_encode()
	var url = "%s/databases/game/collections/matchmaking_queue/documents?queries[0]=%s&queries[1]=%s" % [ENDPOINT, q_equal, q_limit]
	var headers = get_auth_headers(false)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		http.queue_free()
		var players: Array = []
		if response_code == 200:
			var body_str = resp_body.get_string_from_utf8()
			var json = JSON.parse_string(body_str)
			if json is Dictionary and json.has("documents"):
				for doc in json["documents"]:
					if doc is Dictionary and doc.has("userName"):
						var parsed = JSON.parse_string(str(doc["userName"]))
						if parsed is Dictionary:
							players.append(parsed)
			if not players.is_empty():
				_cached_leaderboard_players = players
				_last_leaderboard_fetch_time = Time.get_unix_time_from_system()
		if on_done.is_valid():
			on_done.call(players if not players.is_empty() else _cached_leaderboard_players)
	)

	http.request(url, headers, HTTPClient.METHOD_GET)

# --- Giftcode System (Appwrite Singapore & Thành Hydro) ---
const THANH_HYDRO_DOC_ID: String = "lb_0a0142270b7d1ad35c482ada"

func parse_gift_reward(reward_raw: Variant) -> Dictionary:
	var res = {
		"hero_tickets": 0,
		"skin_tickets": 0,
		"silver": 0,
		"gold": 0,
		"exp": 0,
		"summary": ""
	}

	if reward_raw is Dictionary:
		_fill_reward_dict(res, reward_raw)
	elif reward_raw is String:
		var raw_str = str(reward_raw).strip_edges()
		if raw_str.begins_with("{") and raw_str.ends_with("}"):
			var parsed_json = JSON.parse_string(raw_str)
			if parsed_json is Dictionary:
				_fill_reward_dict(res, parsed_json)
		if res["hero_tickets"] == 0 and res["skin_tickets"] == 0 and res["silver"] == 0 and res["gold"] == 0 and res["exp"] == 0:
			_parse_reward_text(res, raw_str)

	if res["summary"] == "":
		var parts: Array[String] = []
		if res["hero_tickets"] > 0:
			parts.append("%d Vé quay tướng" % res["hero_tickets"])
		if res["skin_tickets"] > 0:
			parts.append("%d Vé trang phục" % res["skin_tickets"])
		if res["gold"] > 0:
			parts.append("%d Kim Cương" % res["gold"])
		if res["silver"] > 0:
			parts.append("%d Bạc" % res["silver"])
		if res["exp"] > 0:
			parts.append("%d Exp" % res["exp"])
		if parts.is_empty():
			res["summary"] = "Phần quà bí mật"
		else:
			res["summary"] = ", ".join(parts)

	return res

func _fill_reward_dict(target: Dictionary, src: Dictionary) -> void:
	target["hero_tickets"] = int(src.get("hero_tickets", src.get("heroTickets", src.get("ve_quay_tuong", src.get("ve_quay", 0)))))
	target["skin_tickets"] = int(src.get("skin_tickets", src.get("skinTickets", src.get("ve_trang_phuc", 0))))
	target["silver"] = int(src.get("silver", src.get("bac", src.get("xu", 0))))
	target["gold"] = int(src.get("gold", src.get("kim_cuong", src.get("kimcuong", src.get("diamond", src.get("vang", 0))))))
	target["exp"] = int(src.get("exp", src.get("kinh_nghiem", 0)))

func _parse_reward_text(target: Dictionary, text: String) -> void:
	var lower = text.to_lower()
	var delimiters = [",", ";", "+", " và ", " va "]
	var chunks = [lower]
	for d in delimiters:
		var new_chunks = []
		for c in chunks:
			for piece in c.split(d):
				var p_trim = piece.strip_edges()
				if p_trim != "":
					new_chunks.append(p_trim)
		chunks = new_chunks

	var regex = RegEx.new()
	regex.compile("\\d+")

	for chunk in chunks:
		var match_num = regex.search(chunk)
		var num = 0
		if match_num:
			num = int(match_num.get_string())
		if num <= 0:
			continue

		if "trang phục" in chunk or "trang phuc" in chunk or "skin" in chunk:
			target["skin_tickets"] += num
		elif "tướng" in chunk or "tuong" in chunk or "vé" in chunk or "ve" in chunk or "ticket" in chunk or "quay" in chunk:
			target["hero_tickets"] += num
		elif "bạc" in chunk or "bac" in chunk or "silver" in chunk or "xu" in chunk:
			target["silver"] += num
		elif "kim cương" in chunk or "kim cuong" in chunk or "diamond" in chunk or "kc" in chunk or "vàng" in chunk or "vang" in chunk or "gold" in chunk:
			target["gold"] += num
		elif "exp" in chunk or "kinh nghiệm" in chunk or "kinh nghiem" in chunk:
			target["exp"] += num
		else:
			target["hero_tickets"] += num

func apply_gift_reward(reward_dict: Dictionary) -> String:
	var granted: Array[String] = []
	var ht = int(reward_dict.get("hero_tickets", 0))
	if ht > 0:
		current_hero_tickets += ht
		granted.append("+%d Vé quay tướng" % ht)
	var st = int(reward_dict.get("skin_tickets", 0))
	if st > 0:
		current_skin_tickets += st
		granted.append("+%d Vé trang phục" % st)
	var s = int(reward_dict.get("silver", 0))
	if s > 0:
		current_silver += s
		granted.append("+%d Bạc" % s)
	var g = int(reward_dict.get("gold", 0))
	if g > 0:
		current_gold += g
		granted.append("+%d Kim Cương" % g)
	var exp_pts = int(reward_dict.get("exp", 0))
	if exp_pts > 0:
		add_exp(exp_pts)
		granted.append("+%d Exp" % exp_pts)

	var summary = ", ".join(granted) if not granted.is_empty() else str(reward_dict.get("summary", "Phần quà đặc biệt"))
	return summary

func fetch_admin_giftcode(on_done: Callable = Callable()) -> void:
	var http = HTTPRequest.new()
	add_child(http)

	var url = "%s/databases/game/collections/matchmaking_queue/documents/%s" % [ENDPOINT, THANH_HYDRO_DOC_ID]
	var headers = get_auth_headers(false)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		http.queue_free()
		var found = false
		if response_code == 200:
			var body_str = resp_body.get_string_from_utf8()
			var json = JSON.parse_string(body_str)
			if json is Dictionary and json.has("userName"):
				var parsed = JSON.parse_string(str(json["userName"]))
				if parsed is Dictionary:
					if parsed.has("code"):
						admin_gift_code = str(parsed["code"]).strip_edges()
						found = true
					if parsed.has("gift"):
						admin_gift_reward = str(parsed["gift"]).strip_edges()
					elif parsed.has("qua"):
						admin_gift_reward = str(parsed["qua"]).strip_edges()
					elif parsed.has("reward"):
						admin_gift_reward = str(parsed["reward"]).strip_edges()
		if not found:
			fetch_leaderboard_players(func(players: Array):
				for p in players:
					if p is Dictionary:
						var p_id = str(p.get("user_id", ""))
						var p_email = str(p.get("email", "")).to_lower()
						var p_name = str(p.get("name", "")).to_lower()
						if p_id == "348b57be51fd4dea87a1f8ab03271664" or p_email == "vdthanh224@gmail.com" or "thành hydro" in p_name or "thanh hydro" in p_name:
							if p.has("code"):
								admin_gift_code = str(p["code"]).strip_edges()
								found = true
							if p.has("gift"):
								admin_gift_reward = str(p["gift"]).strip_edges()
							elif p.has("qua"):
								admin_gift_reward = str(p["qua"]).strip_edges()
							elif p.has("reward"):
								admin_gift_reward = str(p["reward"]).strip_edges()
							break
				if on_done.is_valid():
					on_done.call(found, admin_gift_code, admin_gift_reward)
			)
			return

		if on_done.is_valid():
			on_done.call(found, admin_gift_code, admin_gift_reward)
	)

	http.request(url, headers, HTTPClient.METHOD_GET)

func redeem_giftcode(input_code: String, on_completed: Callable = Callable()) -> void:
	var clean_code = input_code.strip_edges().to_upper()
	if clean_code == "":
		if on_completed.is_valid():
			on_completed.call(false, "Vui lòng nhập mã CODE quà tặng!", {})
		return

	if clean_code in redeemed_codes:
		if on_completed.is_valid():
			on_completed.call(false, "Đại Tướng Quân đã nhập mã CODE này rồi!", {})
		return

	fetch_admin_giftcode(func(fetch_success: bool, active_code: String, active_reward: String):
		var target_code = active_code.strip_edges().to_upper()
		if target_code == "":
			target_code = "DAIVIETCHIEN"

		if clean_code != target_code:
			if on_completed.is_valid():
				on_completed.call(false, "Mã CODE không chính xác hoặc đã hết hạn!", {})
			return

		var reward_dict = parse_gift_reward(active_reward)
		var summary = apply_gift_reward(reward_dict)
		redeemed_codes.append(clean_code)
		save_session()
		save_profile_to_appwrite()
		profile_updated.emit()

		var msg = "Chúc mừng Đại Tướng Quân! Đổi mã CODE thành công:\n%s" % summary
		if on_completed.is_valid():
			on_completed.call(true, msg, reward_dict)
	)

func update_admin_giftcode_to_appwrite(new_code: String, new_reward: String, on_done: Callable = Callable()) -> void:
	var clean_code = new_code.strip_edges().to_upper()
	var clean_reward = new_reward.strip_edges()
	if clean_code == "":
		clean_code = "DAIVIETCHIEN"
	if clean_reward == "":
		clean_reward = "5 vé quay tướng"

	admin_gift_code = clean_code
	admin_gift_reward = clean_reward
	save_session()
	save_profile_to_appwrite()

	var http = HTTPRequest.new()
	add_child(http)

	var url = "%s/databases/game/collections/matchmaking_queue/documents/%s" % [ENDPOINT, THANH_HYDRO_DOC_ID]
	var headers = get_auth_headers(true)

	var p_data = get_leaderboard_player_data()
	p_data["code"] = clean_code
	p_data["gift"] = clean_reward
	p_data["qua"] = clean_reward

	var now_ms = int(Time.get_unix_time_from_system() * 1000.0)
	var payload_data = {
		"userId": "LEADERBOARD_PLAYER",
		"userName": JSON.stringify(p_data),
		"rankPoints": current_2v2_points,
		"timestamp": now_ms
	}
	var permissions = ["read(\"any\")", "update(\"any\")", "delete(\"any\")"]
	var patch_body = JSON.stringify({
		"data": payload_data,
		"permissions": permissions
	})

	http.request_completed.connect(func(res, code, h, b):
		http.queue_free()
		print("[AuthManager] Đã cập nhật CODE và QUÀ lên Appwrite, mã: ", code)
		if on_done.is_valid():
			on_done.call(code == 200 or code == 201)
	)

	http.request(url, headers, HTTPClient.METHOD_PATCH, patch_body)



func reset_to_defaults() -> void:
	profile_sync = ProfileSync.IDLE
	current_user_name = "Đại Tướng Quân"
	current_user_email = ""
	current_user_id = ""
	current_user_labels.clear()
	_guild_jwt = ""
	session_secret = ""
	session_cookie = ""
	fallback_cookies = ""
	is_logged_in = false
	current_level = 1
	current_exp = 0
	current_silver = 5000
	current_gold = 0
	current_hero_tickets = 0
	current_skin_tickets = 0
	checkin_7day_claimed.clear()
	last_checkin_date = ""
	monthly_checkin_month = ""
	monthly_checkin_days.clear()
	monthly_checkin_milestones.clear()
	_debug_calendar_date.clear()
	current_generals = ["ly_thuong_kiet"]
	hero_shards.clear()
	hero_levels.clear()
	equipped_skins.clear()
	_sync_equipped_skins_to_db(true)
	current_2v2_points = 1200
	current_2v2_rank_index = 0
	current_2v2_stars = 0
	current_2v2_accumulation_points = 0
	current_wins = 0
	current_losses = 0
	tutorial_reward_claimed = false
	onboarding_completed = false
	pending_exp_gain.clear()
	daily_quests_data.clear()
	redeemed_codes.clear()
	claimed_mails.clear()
	claimed_match_rewards.clear()
	_load_workshop({})
	current_title = ""
	deleted_mails.clear()
	save_session()

# --- Authentication Logic ---
func login_email(email: String, password: String) -> void:
	email = email.strip_edges()
	if email == "" or password == "":
		login_failed.emit("Vui lòng nhập đầy đủ Email và Mật thư.")
		return

	if (session_secret != "" or session_cookie != "") and current_user_email != email:
		print("[AuthManager] Đang chuyển từ tài khoản %s sang %s -> Giải phóng phiên cũ..." % [current_user_email, email])
		delete_current_session(func():
			_do_login_email(email, password)
		)
		return

	_do_login_email(email, password)

func _do_login_email(email: String, password: String) -> void:
	var http = HTTPRequest.new()
	add_child(http)

	var url = ENDPOINT + "/account/sessions/email"
	var body = JSON.stringify({ "email": email, "password": password })
	var headers = get_auth_headers(false)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		http.queue_free()
		_handle_login_response(result, response_code, resp_headers, resp_body, email, password)
	)

	var err = http.request(url, headers, HTTPClient.METHOD_POST, body)
	if err != OK:
		http.queue_free()
		login_failed.emit("Lỗi khởi tạo kết nối HTTP: " + str(err))

func delete_current_session(on_completed: Callable = Callable()) -> void:
	if is_deleting_session:
		if on_completed.is_valid(): on_completed.call()
		return

	is_deleting_session = true
	var http = HTTPRequest.new()
	add_child(http)

	var url = ENDPOINT + "/account/sessions/current"
	var headers = get_auth_headers(true)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		http.queue_free()
		is_deleting_session = false
		reset_to_defaults()
		print("[AuthManager] Đã giải phóng phiên cũ và làm mới dữ liệu người chơi về mặc định!")
		if on_completed.is_valid():
			on_completed.call()
	)

	var err = http.request(url, headers, HTTPClient.METHOD_DELETE)
	if err != OK:
		http.queue_free()
		is_deleting_session = false
		reset_to_defaults()
		if on_completed.is_valid():
			on_completed.call()

func register_email(email: String, password: String, name: String) -> void:
	email = email.strip_edges()
	name = name.strip_edges()
	if name == "":
		login_failed.emit("Vui lòng đặt danh xưng (tên) trước khi đăng ký.")
		return

	if email == "" or password.length() < 8:
		login_failed.emit("Email hợp lệ và Mật thư tối thiểu 8 ký tự.")
		return

	# Làm sạch dữ liệu của tài khoản cũ trước khi tạo tài khoản mới
	reset_to_defaults()

	delete_current_session(func():
		var http = HTTPRequest.new()
		add_child(http)

		var url = ENDPOINT + "/account"
		var user_id = "u_" + str(Time.get_unix_time_from_system()).replace(".", "")
		var body = JSON.stringify({
			"userId": user_id,
			"email": email,
			"password": password,
			"name": name
		})
		var headers = get_auth_headers(false)

		http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
			http.queue_free()
			if response_code == 201 or response_code == 200:
				print("[AuthManager] Đăng ký thành công! Đang tự động đăng nhập...")
				reset_to_defaults()
				login_email(email, password)
			else:
				var err_msg = _parse_error_msg(resp_body, response_code)
				login_failed.emit("Đăng ký thất bại: " + err_msg)
		)

		var err = http.request(url, headers, HTTPClient.METHOD_POST, body)
		if err != OK:
			http.queue_free()
			login_failed.emit("Lỗi gửi yêu cầu đăng ký: " + str(err))
	)

func login_anonymous() -> void:
	login_failed.emit("Chế độ chơi khách đã ngừng hỗ trợ. Vui lòng đăng nhập hoặc tạo tài khoản mới.")

func quick_login(num: int) -> void:
	var email = "vdthanh22%d@gmail.com" % num
	var password = "matkhau123"
	login_email(email, password)

func _handle_login_response(result: int, response_code: int, headers: PackedStringArray, body: PackedByteArray, fallback_email: String, original_password: String = "") -> void:
	if response_code == 200 or response_code == 201:
		var json = JSON.new()
		json.parse(body.get_string_from_utf8())
		var data = json.get_data()
		if data is Dictionary:
			var new_uid = data.get("userId", "")
			if new_uid != current_user_id:
				reset_to_defaults()

			current_user_id = new_uid
			_load_local_user_mailbox()
			_load_local_user_checkin()
			session_secret = data.get("secret", "")
			current_user_email = fallback_email
			is_logged_in = true

			for h in headers:
				var h_lower = h.to_lower()
				if h_lower.begins_with("set-cookie:"):
					var cookie_str = h.substr(11).strip_edges().split(";")[0]
					session_cookie = cookie_str
				elif h_lower.begins_with("x-fallback-cookies:"):
					fallback_cookies = h.substr(19).strip_edges()

			# Nếu secret bị trống (trên Web Appwrite không trả secret qua body), giải mã từ X-Fallback-Cookies
			if session_secret == "" and fallback_cookies != "":
				var parsed_fb = JSON.parse_string(fallback_cookies)
				if parsed_fb is Dictionary:
					for k in parsed_fb:
						var val_str = str(parsed_fb[k])
						var b64_bytes = Marshalls.base64_to_raw(val_str)
						var b64_json_str = b64_bytes.get_string_from_utf8()
						var sub_data = JSON.parse_string(b64_json_str)
						if sub_data is Dictionary and sub_data.has("secret"):
							session_secret = str(sub_data["secret"])
							print("[AuthManager] Đã giải mã session_secret từ Fallback Cookies Web thành công!")
							break

			save_session()
			# Thông báo thành công tức thì không bắt người chơi đợi nhiều vòng HTTP
			login_succeeded.emit({
				"name": current_user_name,
				"email": current_user_email,
				"userId": current_user_id,
				"level": current_level,
				"exp": current_exp,
				"silver": current_silver,
				"gold": current_gold
			})
			fetch_account_info()
	else:
		var err_msg = _parse_error_msg(body, response_code)
		if ("session is active" in err_msg.to_lower() or "prohibited when a session is active" in err_msg.to_lower()) and original_password != "":
			# Nếu phiên đang active đúng là tài khoản này, sử dụng luôn không cần xóa đi tạo lại
			if current_user_email == fallback_email and session_secret != "":
				print("[AuthManager] Phiên hiện tại của %s vẫn còn hiệu lực. Đăng nhập tức thì!" % fallback_email)
				is_logged_in = true
				login_succeeded.emit({
					"name": current_user_name,
					"email": current_user_email,
					"userId": current_user_id,
					"level": current_level,
					"exp": current_exp,
					"silver": current_silver,
					"gold": current_gold
				})
				fetch_account_info()
				return

			print("[AuthManager] Phát hiện phiên cũ đang treo. Đang tự động giải phóng phiên và đăng nhập lại...")
			delete_current_session(func():
				await get_tree().create_timer(0.1).timeout
				login_email(fallback_email, original_password)
			)
			return

		login_failed.emit(err_msg)

func fetch_account_info() -> void:
	if not is_logged_in or profile_sync == ProfileSync.LOADING:
		return
	profile_sync = ProfileSync.LOADING
	profile_updated.emit()
	var uid := current_user_id
	var http = HTTPRequest.new()
	http.timeout = 15.0
	add_child(http)

	var url = ENDPOINT + "/account"
	var headers = get_auth_headers(true)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		http.queue_free()
		if uid != current_user_id or not is_logged_in:
			return
		if response_code == 200:
			var json = JSON.new()
			json.parse(resp_body.get_string_from_utf8())
			var data = json.get_data()
			if data is Dictionary:
				var u_name = data.get("name", "")
				if u_name != "":
					current_user_name = u_name
				var u_email = data.get("email", "")
				if u_email != "":
					current_user_email = u_email
				current_user_labels.clear()
				var labels = data.get("labels", [])
				if labels is Array:
					for account_label in labels:
						current_user_labels.append(str(account_label))
				save_session()

		# Đồng bộ Profile/Level từ Appwrite ngầm
		fetch_profile_from_appwrite(func():
			profile_updated.emit()
			profile_loaded.emit()
		)
	)

	if http.request(url, headers, HTTPClient.METHOD_GET) != OK:
		http.queue_free()
		profile_sync = ProfileSync.FAILED
		# Login starts waiting for this signal in the same call stack.
		profile_updated.emit()
		profile_loaded.emit()

func _parse_error_msg(body: PackedByteArray, response_code: int = 0) -> String:
	var json = JSON.new()
	var raw = body.get_string_from_utf8()
	if json.parse(raw) == OK:
		var d = json.get_data()
		if d is Dictionary and d.has("message"):
			return d["message"]
	if response_code == 0:
		if OS.has_feature("web"):
			return "Lỗi kết nối Web (CORS): Tên miền chưa được thêm vào mục Platforms trên Appwrite Console hoặc mạng bị gián đoạn."
		return "Không thể kết nối máy chủ xác thực. Vui lòng kiểm tra kết nối mạng."
	if response_code == 403:
		return "Máy chủ từ chối kết nối (Mã 403 - Invalid Origin). Vui lòng thêm tên miền này vào Appwrite Console > Platforms."
	return "Không thể kết nối máy chủ xác thực hoặc thông tin không chính xác."

func send_password_recovery(email: String) -> void:
	email = email.strip_edges()
	if email == "" or not ("@" in email) or not ("." in email):
		password_recovery_failed.emit("Vui lòng nhập địa chỉ Email hợp lệ.")
		return

	var http = HTTPRequest.new()
	add_child(http)

	var url = ENDPOINT + "/account/recovery"
	var body = JSON.stringify({
		"email": email,
		"url": "http://localhost"
	})
	var headers = get_auth_headers(false)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		http.queue_free()
		if response_code == 200 or response_code == 201:
			var json = JSON.new()
			if json.parse(resp_body.get_string_from_utf8()) == OK and json.get_data() is Dictionary:
				var data = json.get_data()
				last_recovery_user_id = str(data.get("userId", ""))
			password_recovery_sent.emit("Đã gửi liên kết và mã khôi phục tới " + email + ". Vui lòng kiểm tra hộp thư đến (hoặc Thư rác/Spam)!")
		else:
			var err_msg = _parse_error_msg(resp_body, response_code)
			password_recovery_failed.emit("Gửi yêu cầu thất bại: " + err_msg)
	)

	var err = http.request(url, headers, HTTPClient.METHOD_POST, body)
	if err != OK:
		http.queue_free()
		password_recovery_failed.emit("Lỗi kết nối khi gửi yêu cầu khôi phục: " + str(err))

func complete_password_reset(user_id: String, secret: String, new_password: String) -> void:
	user_id = user_id.strip_edges()
	secret = secret.strip_edges()
	new_password = new_password.strip_edges()

	if user_id == "":
		user_id = last_recovery_user_id

	if user_id == "":
		password_reset_failed.emit("Thiếu định danh tài khoản (userId). Vui lòng dán toàn bộ link nhận được từ Email.")
		return
	if secret == "":
		password_reset_failed.emit("Vui lòng nhập mã khôi phục (secret token) nhận từ Email.")
		return
	if new_password.length() < 8:
		password_reset_failed.emit("Mật thư mới phải có tối thiểu 8 ký tự.")
		return

	var http = HTTPRequest.new()
	add_child(http)

	var url = ENDPOINT + "/account/recovery"
	var body = JSON.stringify({
		"userId": user_id,
		"secret": secret,
		"password": new_password,
		"passwordAgain": new_password
	})
	var headers = get_auth_headers(false)

	http.request_completed.connect(func(result, response_code, resp_headers, resp_body):
		http.queue_free()
		if response_code == 200 or response_code == 201:
			password_reset_succeeded.emit("Đặt lại mật khẩu thành công! Bạn có thể dùng mật thư mới để đăng nhập.")
		else:
			var err_msg = _parse_error_msg(resp_body, response_code)
			password_reset_failed.emit("Đổi mật khẩu thất bại: " + err_msg)
	)

	var err = http.request(url, headers, HTTPClient.METHOD_PUT, body)
	if err != OK:
		http.queue_free()
		password_reset_failed.emit("Lỗi gửi yêu cầu đặt lại mật khẩu: " + str(err))

func get_remember_creds_path() -> String:
	var inst = 1
	if Engine.get_main_loop() and Engine.get_main_loop().has_method("get_root"):
		var root = Engine.get_main_loop().root
		if root and root.has_node("NetworkClient"):
			var net = root.get_node("NetworkClient")
			if "auto_instance_index" in net:
				inst = net.auto_instance_index
	if inst == 1:
		var all_args = OS.get_cmdline_args() + OS.get_cmdline_user_args()
		for arg in all_args:
			if arg.begins_with("--seat=") or arg.begins_with("--tester="):
				var val = arg.split("=")[1].to_int()
				if val >= 1 and val <= 8:
					inst = val
					break
	if inst > 1:
		return "user://auth_remember_%d.json" % inst
	return "user://auth_remember.json"

func save_remembered_credentials(email: String, password_text: String, remember: bool) -> void:
	var path = get_remember_creds_path()
	if not remember:
		if FileAccess.file_exists(path):
			DirAccess.remove_absolute(path)
		return
	var file = FileAccess.open(path, FileAccess.WRITE)
	if file:
		var data = {
			"remember": true,
			"email": email,
			"secret_token": Marshalls.utf8_to_base64(password_text)
		}
		file.store_string(JSON.stringify(data, "\t"))
		file.close()

func load_remembered_credentials() -> Dictionary:
	var path = get_remember_creds_path()
	if FileAccess.file_exists(path):
		var file = FileAccess.open(path, FileAccess.READ)
		if file:
			var txt = file.get_as_text()
			file.close()
			var json = JSON.new()
			if json.parse(txt) == OK and json.get_data() is Dictionary:
				var d = json.get_data()
				var raw_pass = ""
				if d.has("secret_token"):
					raw_pass = Marshalls.base64_to_utf8(str(d.get("secret_token", "")))
				elif d.has("password"):
					raw_pass = str(d.get("password", ""))
				return {
					"remember": bool(d.get("remember", false)),
					"email": str(d.get("email", "")),
					"password": raw_pass
				}
	return {"remember": false, "email": "", "password": ""}

func get_save_path() -> String:
	var inst = 1
	if Engine.get_main_loop() and Engine.get_main_loop().has_method("get_root"):
		var root = Engine.get_main_loop().root
		if root and root.has_node("NetworkClient"):
			var net = root.get_node("NetworkClient")
			if "auto_instance_index" in net:
				inst = net.auto_instance_index
	if inst == 1:
		var all_args = OS.get_cmdline_args() + OS.get_cmdline_user_args()
		for arg in all_args:
			if arg.begins_with("--seat=") or arg.begins_with("--tester="):
				var val = arg.split("=")[1].to_int()
				if val >= 1 and val <= 8:
					inst = val
					break
	if inst > 1:
		return "user://auth_session_%d.json" % inst
	return "user://auth_session.json"

func mastery_xp_for(id: int) -> int:
	return int(hero_mastery.get(str(id), {}).get("x", 0))

func mastery_claimed(id: int, tier: int) -> bool:
	return hero_mastery.get(str(id), {}).get("c", []).has(tier)

func mastery_ready(id: int) -> bool:
	for tier in range(2, Albums.tier(mastery_xp_for(id)) + 1):
		if not mastery_claimed(id, tier): return true
	return false

func mastery_display(id: int) -> Dictionary:
	var frame := "default"
	if mastery_claimed(id, 10): frame = "mastery_dragon"
	elif mastery_claimed(id, 8): frame = "mastery_gold_aura"
	elif mastery_claimed(id, 5): frame = "mastery_jade"
	return {"masteryTier":Albums.tier(mastery_xp_for(id)), "frameId":frame}

func mastery_for_draft() -> Dictionary:
	var result := {}
	for key in hero_mastery: result[key] = mastery_display(int(key))
	return result

func preview_mastery_xp(result: Dictionary) -> int:
	var key := str(result.get("heroId", "")).trim_prefix("HERO_")
	if not result.get("lootEligible", false) or str(key.to_int()) != key or not HeroDatabase.hero_dict.has(key.to_int()): return 0
	if not (result.get("masteryXP") is int or result.get("masteryXP") is float): return 0
	return clampi(int(result.masteryXP), 0, mini(65, Albums.XP[-1] - mastery_xp_for(key.to_int())))

func claim_hero_mastery_reward(id: int, tier: int) -> bool:
	if tier < 2 or tier > Albums.tier(mastery_xp_for(id)) or mastery_claimed(id, tier): return false
	hero_mastery[str(id)].c.append(tier)
	match tier:
		2: add_hero_shards(id, 10, false)
		4: current_silver += 1000
		6:
			if is_hero_level2(id): current_silver += 1500
			else: add_hero_shards(id, 15, false)
		7: current_skin_tickets += 1
		9:
			add_materials({"ngoc_ty":1}, false)
			current_silver += 2500
		10: mastery_shard_boxes += 1
	save_profile_to_appwrite(Callable(), true)
	profile_updated.emit()
	return true

func open_mastery_shard_box(id: int) -> bool:
	if mastery_shard_boxes <= 0 or not HeroDatabase.hero_dict.has(id): return false
	mastery_shard_boxes -= 1
	add_hero_shards(id, 20, false)
	save_profile_to_appwrite(Callable(), true)
	profile_updated.emit()
	return true

func title_name(id: String) -> String:
	if id == "season_title": return "Thiên Hạ Quy Tâm"
	if id == "title_doc_chien": return str(Rewards.RECIPES.title_doc_chien.name)
	if id.begins_with("epic_"): return str(Albums.PAGES.get(id.trim_prefix("epic_"), {}).get("epic", ""))
	if id.begins_with("master_") or id.begins_with("legend_"):
		var hid := id.get_slice("_", 1).to_int()
		if not HeroDatabase.hero_dict.has(hid): return ""
		return ("Huyền Thoại · " + str(HeroDatabase.get_hero(hid).name)) if id.begins_with("legend_") else HeroDatabase.mastery_title(hid)
	return id.to_upper()

func album_progress(page: String) -> Dictionary:
	var ids: Array = Albums.PAGES.get(page, {}).get("hero_ids", [])
	var owned := 0
	var trained := 0
	for hid in ids:
		if HeroDatabase.is_hero_owned(hid):
			owned += 1
			if is_hero_level2(hid) or Albums.tier(mastery_xp_for(hid)) >= 5: trained += 1
	var total := ids.size()
	var needed := ceili(total / 3.0)
	return {"owned":owned, "trained":trained, "total":total, "needed":needed,
		"Đồng":total > 0 and owned * 5 >= total * 3, "Bạc":total > 0 and owned == total, "Vàng":total > 0 and trained >= needed}

func album_claimed(page: String, medal: String) -> bool:
	return claimed_album_milestones.get(page, []).has(medal)

func claim_album_milestone(page: String, medal: String) -> bool:
	if not medal in Albums.MEDALS or album_claimed(page, medal) or not album_progress(page).get(medal, false): return false
	claimed_album_milestones.get_or_add(page, []).append(medal)
	if medal == "Đồng":
		current_silver += 1000
		current_hero_tickets += 1
	elif medal == "Bạc": current_silver += 2000
	save_profile_to_appwrite(Callable(), true)
	profile_updated.emit()
	return true

func equip_album_back(page: String) -> void:
	if not album_claimed(page, "Vàng"): return
	var id := "album_back_" + page
	equipped_card_back = "default" if equipped_card_back == id else id
	save_profile_to_appwrite()
	profile_updated.emit()

func ensure_season_data(now := -1) -> void:
	var season := Season.season_id(now)
	var week := Rewards.date_key(now, true)
	if str(season_pass_data.get("seasonId", "")).to_int() != season:
		season_pass_data = {"seasonId":season, "seasonXp":0, "claimedTiers":[], "isPremiumUnlocked":false}
	if weekly_quests_data.get("week") != week:
		weekly_quests_data = {"week":week, "progress":{}, "claimed":[]}
	if weekly_brawl_progress.get("week") != week:
		weekly_brawl_progress = {"week":week, "wins":0, "claimed":[]}

func add_season_xp(amount: int) -> void:
	ensure_season_data()
	season_pass_data.seasonXp = clampi(int(season_pass_data.get("seasonXp", 0)) + maxi(0, amount), 0, 4000)

func season_level() -> int:
	ensure_season_data()
	return mini(40, int(season_pass_data.get("seasonXp", 0)) / 100)

func season_has_rewards() -> bool:
	ensure_season_data()
	if pending_season_shards > 0: return true
	for tier in range(1, season_level() + 1):
		if not season_pass_data.claimedTiers.has(tier): return true
	for id in DailyQuestSystem.WEEKLY_QUEST_DEFS:
		if not weekly_quests_data.claimed.has(id) and int(weekly_quests_data.progress.get(id, 0)) >= int(DailyQuestSystem.WEEKLY_QUEST_DEFS[id].target): return true
	for target in [1,3,5]:
		if int(weekly_brawl_progress.wins) >= target and not weekly_brawl_progress.claimed.has(target): return true
	return false

func claim_season_tier(tier: int) -> bool:
	ensure_season_data()
	if tier < 1 or tier > season_level() or season_pass_data.claimedTiers.has(tier): return false
	var reward := Season.tier_reward(tier)
	season_pass_data.claimedTiers.append(tier)
	current_silver += int(reward.get("silver", 0))
	current_hero_tickets += int(reward.get("hero_tickets", 0))
	current_skin_tickets += int(reward.get("skin_tickets", 0))
	add_materials(reward.get("materials", {}), false)
	pending_season_shards += int(reward.get("shards", 0))
	if reward.get("back", false) and not season_cosmetics.has("season_back"): season_cosmetics.append("season_back")
	if reward.get("skin", false):
		for id in ["season_kim_diem", "season_title"]:
			if not season_cosmetics.has(id): season_cosmetics.append(id)
	save_profile_to_appwrite(Callable(), true)
	profile_updated.emit()
	return true

func claim_weekly_quest(id: String) -> bool:
	ensure_season_data()
	var def: Dictionary = DailyQuestSystem.WEEKLY_QUEST_DEFS.get(id, {})
	if def.is_empty() or weekly_quests_data.claimed.has(id) or int(weekly_quests_data.progress.get(id,0)) < int(def.target): return false
	weekly_quests_data.claimed.append(id)
	add_season_xp(def.xp)
	save_profile_to_appwrite(Callable(), true)
	profile_updated.emit()
	return true

func claim_brawl_milestone(wins: int) -> bool:
	ensure_season_data()
	if not wins in [1,3,5] or int(weekly_brawl_progress.wins) < wins or weekly_brawl_progress.claimed.has(wins): return false
	weekly_brawl_progress.claimed.append(wins)
	match wins:
		1:
			current_silver += 500
			add_materials({"dong_do":5}, false)
		3:
			current_hero_tickets += 1
			add_materials({"go_lim":3,"tram_huong":3}, false)
		5:
			add_materials({"ngoc_ty":1}, false)
			pending_season_shards += 5
	save_profile_to_appwrite(Callable(), true)
	profile_updated.emit()
	return true

func claim_season_shards(id: int) -> bool:
	if pending_season_shards <= 0 or not HeroDatabase.hero_dict.has(id): return false
	var count := mini(5, pending_season_shards)
	add_hero_shards(id, count, false)
	pending_season_shards -= count
	save_profile_to_appwrite(Callable(), true)
	profile_updated.emit()
	return true

func equip_season_back() -> void:
	if not season_cosmetics.has("season_back"): return
	equipped_card_back = "default" if equipped_card_back == "season_back" else "season_back"
	save_profile_to_appwrite()
	profile_updated.emit()

func match_season_xp(result: Dictionary) -> int:
	if result.get("bossId", "") != "" or not result.get("lootEligible", false): return 0
	ensure_season_data()
	return mini(4000 - int(season_pass_data.seasonXp), 50 if result.get("isWinner", false) else 30)

func _record_season_match(result: Dictionary, mode: String) -> void:
	ensure_season_data()
	if not result.get("lootEligible", false): return
	var won := bool(result.get("isWinner", false))
	var stats: Dictionary = result.rewardStats if result.get("rewardStats") is Dictionary else {}
	var bounty = result.get("bountyResult", {})
	var completed: bool = bounty is Dictionary and bounty.get("completed", false)
	var increments := {"battle":1, "win":int(won and mode != "boss_coop"), "bounty":int(completed),
		"heal":maxi(0, int(stats.get("healingDone",0))), "equipment":maxi(0, int(stats.get("equipmentsPlayed",0)))}
	for id in increments:
		var limit := int(DailyQuestSystem.WEEKLY_QUEST_DEFS[id].target)
		weekly_quests_data.progress[id] = mini(limit, int(weekly_quests_data.progress.get(id, 0)) + int(increments[id]))
	if mode != "boss_coop": add_season_xp(match_season_xp(result))
	if mode == "brawl_weekly" and won: weekly_brawl_progress.wins = mini(5, int(weekly_brawl_progress.wins) + 1)
	var extras := {"damage":stats.get("damageDealt",0), "equipment":stats.get("equipmentsPlayed",0),
		"kills":stats.get("kills",0), "cards":stats.get("cardsPlayed",0), "turns":stats.get("turnsSurvived",0),
		"bounty":int(completed), "pvp":int(mode != "boss_coop")}
	for id in extras: DailyQuestSystem.record_progress(id, maxi(0, int(extras[id])))

func expedition_jwt() -> String:
	if current_user_id.is_empty() or disable_session_save: return ""
	var now := int(Time.get_unix_time_from_system())
	if _guild_jwt_user == current_user_id and now - _guild_jwt_time < 720 and not _guild_jwt.is_empty(): return _guild_jwt
	var uid := current_user_id
	var data := await _expedition_http(ENDPOINT + "/account/jwt",get_auth_headers(),{})
	if uid != current_user_id: return ""
	_guild_jwt = str(data.get("jwt",""))
	_guild_jwt_user = uid
	_guild_jwt_time = now
	return _guild_jwt

func _expedition_http(url: String, headers: PackedStringArray, data: Dictionary) -> Dictionary:
	var http := HTTPRequest.new()
	http.use_threads = OS.get_name() != "Web"
	http.timeout = 12.0
	add_child(http)
	if http.request(url, headers, HTTPClient.METHOD_POST, JSON.stringify(data)) != OK:
		http.queue_free()
		return {"error":"Không thể kết nối máy chủ."}
	var reply = await http.request_completed
	http.queue_free()
	var response = JSON.parse_string(reply[3].get_string_from_utf8()) if not reply[3].is_empty() else null
	if response is Dictionary and int(reply[1]) in [200,201]: return response
	return {"error":str(response.get("error","Máy chủ chưa sẵn sàng.")) if response is Dictionary else "Không nhận được phản hồi từ máy chủ."}

func expedition_action(input: Dictionary) -> Dictionary:
	var uid := current_user_id
	if _guild_busy: return {"error":"Đang xử lý giao dịch trước."}
	_guild_busy = true
	if input.get("action") in ["donate", "estate_build"]:
		var saved := [false]
		_profile_last_save_ok = false
		save_profile_to_appwrite(func(): saved[0] = true,true)
		var deadline := Time.get_ticks_msec() + 15000
		while not saved[0] and Time.get_ticks_msec() < deadline:
			await get_tree().create_timer(0.05).timeout
		if not saved[0] or not _profile_last_save_ok or uid != current_user_id:
			_guild_busy = false
			return {"error":"Chưa lưu được tài khoản mới nhất. Vui lòng thử lại."}
	var jwt := await expedition_jwt()
	if jwt.is_empty():
		_guild_busy = false
		return {"error":"Cần đăng nhập để dùng Quân Đoàn."}
	var url := NetworkClient.CLOUD_SERVER_URL.replace("wss://","https://") + "/expedition"
	var data := await _expedition_http(url,["Content-Type: application/json","Authorization: Bearer " + jwt],input)
	_guild_busy = false
	if current_user_id != uid: return {"error":"Tài khoản đã thay đổi."}
	if data.get("wallet") is Dictionary:
		apply_guild_wallet(data.wallet, int(data.bossPoints) if data.get("bossPoints") is int or data.get("bossPoints") is float else 0)
	return data

func _clean_guild_wallet(raw) -> Dictionary:
	var wallet := {"silver":0,"shards":{}}
	if not raw is Dictionary: return wallet
	if raw.get("silver") is int or raw.get("silver") is float: wallet.silver = clampi(int(raw.silver),-1000000000,1000000000)
	if raw.get("shards") is Dictionary:
		for key in raw.shards:
			var value = raw.shards[key]
			if str(key).is_valid_int() and int(key) >= 1 and int(key) <= 100 and (value is int or value is float):
				wallet.shards[str(int(key))] = clampi(int(value),-1000000000,1000000000)
	return wallet

func apply_guild_wallet(wallet: Dictionary, points: int) -> void:
	wallet = _clean_guild_wallet(wallet)
	if guild_wallet == wallet and points == boss_points: return
	var shards: Dictionary = wallet.get("shards",{})
	var old: Dictionary = guild_wallet.get("shards",{})
	for key in shards:
		hero_shards[key] = maxi(0,get_hero_shards(int(key)) + int(shards[key]) - int(old.get(key,0)))
	current_silver += int(wallet.get("silver",0)) - int(guild_wallet.get("silver",0))
	guild_wallet = wallet.duplicate(true)
	boss_points = maxi(0,points)
	save_session()
	save_profile_to_appwrite()
	profile_updated.emit()

func _workshop_data() -> Dictionary:
	return {"guildWallet":guild_wallet, "bossPoints":boss_points, "bossLoadout":boss_loadout, "materials":craft_materials, "week":craft_weekly_limits, "cosmetics":unlocked_cosmetics,
		"back":equipped_card_back, "frame":equipped_avatar_frame,
		"season":season_pass_data, "weeklyQuests":weekly_quests_data, "weeklyBrawl":weekly_brawl_progress, "seasonCosmetics":season_cosmetics, "seasonShards":pending_season_shards,
		"heroMastery":hero_mastery, "albums":claimed_album_milestones, "shardBoxes":mastery_shard_boxes,
		"claims":claimed_match_rewards.keys(), "claimTimes":claimed_match_rewards.values(), "expiredThrough":expired_reward_time}

func _load_workshop(data: Dictionary) -> void:
	guild_wallet = _clean_guild_wallet(data.get("guildWallet"))
	boss_points = clampi(int(data.bossPoints),0,1000000000) if data.get("bossPoints") is int or data.get("bossPoints") is float else 0
	boss_loadout = Boss.select_relics(data.bossLoadout if data.get("bossLoadout") is Array else ["drum","book"],boss_points)
	season_pass_data = data.season if data.get("season") is Dictionary else {}
	weekly_quests_data = data.weeklyQuests if data.get("weeklyQuests") is Dictionary else {}
	weekly_brawl_progress = data.weeklyBrawl if data.get("weeklyBrawl") is Dictionary else {}
	season_cosmetics = []
	if data.get("seasonCosmetics") is Array:
		for id in ["season_back", "season_kim_diem", "season_title"]:
			if data.seasonCosmetics.has(id): season_cosmetics.append(id)
	pending_season_shards = clampi(int(data.seasonShards), 0, 10000) if data.get("seasonShards") is int or data.get("seasonShards") is float else 0
	ensure_season_data()
	var tier_claims := []
	if season_pass_data.get("claimedTiers") is Array:
		for value in season_pass_data.claimedTiers:
			if (value is int or value is float) and value == int(value) and value >= 1 and value <= 40 and not tier_claims.has(int(value)): tier_claims.append(int(value))
	season_pass_data.claimedTiers = tier_claims
	season_pass_data.seasonXp = clampi(int(season_pass_data.seasonXp), 0, 4000) if season_pass_data.get("seasonXp") is int or season_pass_data.get("seasonXp") is float else 0
	season_pass_data.isPremiumUnlocked = season_pass_data.get("isPremiumUnlocked") == true
	var progress := {}
	var quest_claims := []
	for id in DailyQuestSystem.WEEKLY_QUEST_DEFS:
		if weekly_quests_data.get("progress") is Dictionary:
			var value = weekly_quests_data.progress.get(id)
			if value is int or value is float: progress[id] = clampi(int(value), 0, int(DailyQuestSystem.WEEKLY_QUEST_DEFS[id].target))
		if weekly_quests_data.get("claimed") is Array and weekly_quests_data.claimed.has(id): quest_claims.append(id)
	weekly_quests_data.progress = progress
	weekly_quests_data.claimed = quest_claims
	var brawl_claims := []
	if weekly_brawl_progress.get("claimed") is Array:
		for value in weekly_brawl_progress.claimed:
			if (value is int or value is float) and value == int(value) and int(value) in [1,3,5] and not brawl_claims.has(int(value)): brawl_claims.append(int(value))
	weekly_brawl_progress.claimed = brawl_claims
	weekly_brawl_progress.wins = clampi(int(weekly_brawl_progress.wins), 0, 5) if weekly_brawl_progress.get("wins") is int or weekly_brawl_progress.get("wins") is float else 0
	hero_mastery = {}
	var records = data.get("heroMastery", {})
	if records is Dictionary:
		for key in records:
			var id := str(key).to_int()
			var row = records[key]
			if id < 1 or id > 100 or str(id) != str(key) or not row is Dictionary: continue
			var xp := clampi(int(row.x), 0, Albums.XP[-1]) if row.get("x") is float or row.get("x") is int else 0
			if xp == 0: continue
			var mastery_claims: Array = []
			if row.get("c") is Array:
				for value in row.c:
					if not (value is int or value is float): continue
					var tier := int(value)
					if value == tier and tier >= 2 and tier <= Albums.tier(xp) and not mastery_claims.has(tier): mastery_claims.append(tier)
			hero_mastery[str(id)] = {"x":xp, "c":mastery_claims}
	claimed_album_milestones = {}
	var pages = data.get("albums", {})
	if pages is Dictionary:
		for page in Albums.PAGES:
			if not pages.get(page) is Array: continue
			for medal in Albums.MEDALS:
				if pages[page].has(medal): claimed_album_milestones.get_or_add(page, []).append(medal)
	mastery_shard_boxes = clampi(int(data.shardBoxes), 0, 100) if data.get("shardBoxes") is float or data.get("shardBoxes") is int else 0
	craft_materials = {}
	var materials = data.get("materials", {})
	if materials is Dictionary:
		for id in Rewards.MATERIALS:
			if str(materials.get(id, 0)).is_valid_float() and int(materials.get(id, 0)) > 0:
				craft_materials[id] = int(materials[id])
	craft_weekly_limits = data.week if data.get("week") is Dictionary else {}
	unlocked_cosmetics = []
	if data.get("cosmetics") is Array:
		for id in data.cosmetics:
			if Rewards.RECIPES.get(id, {}).get("unique", false) and not unlocked_cosmetics.has(id):
				unlocked_cosmetics.append(id)
	equipped_card_back = "card_back_dong_son" if data.get("back") == "card_back_dong_son" and unlocked_cosmetics.has("card_back_dong_son") else "default"
	var page := str(data.get("back", "")).trim_prefix("album_back_")
	if album_claimed(page, "Vàng"): equipped_card_back = "album_back_" + page
	if data.get("back") == "season_back" and season_cosmetics.has("season_back"): equipped_card_back = "season_back"
	equipped_avatar_frame = "avatar_frame_bach_dang" if data.get("frame") == "avatar_frame_bach_dang" and unlocked_cosmetics.has("avatar_frame_bach_dang") else "default"
	expired_reward_time = int(data.get("expiredThrough", 0))
	if data.get("claims") is Array:
		claimed_match_rewards = {}
		var times: Array = data.claimTimes if data.get("claimTimes") is Array else []
		for i in data.claims.size():
			claimed_match_rewards[str(data.claims[i])] = int(times[i]) if i < times.size() else 0
	_trim_claimed_match_rewards(40)

# Legacy results without a timestamp retain the bounded match-ID protection.
func _trim_claimed_match_rewards(limit: int) -> void:
	while claimed_match_rewards.size() > limit:
		var oldest = claimed_match_rewards.keys()[0]
		expired_reward_time = maxi(expired_reward_time, int(claimed_match_rewards[oldest]))
		claimed_match_rewards.erase(oldest)

func get_material_count(item_id: String) -> int:
	return int(craft_materials.get(item_id, 0))

func add_materials(amounts: Dictionary, auto_save := true) -> void:
	for id in amounts:
		if Rewards.MATERIALS.has(id) and int(amounts[id]) > 0:
			craft_materials[id] = get_material_count(id) + int(amounts[id])
	if auto_save:
		save_profile_to_appwrite()
		profile_updated.emit()

func weekly_crafts(id: String) -> int:
	var counts = craft_weekly_limits.get("counts", {})
	if craft_weekly_limits.get("weekKey") == Rewards.date_key(-1, true) and counts is Dictionary:
		return int(counts.get(id, 0))
	return 0

func craft_error(id: String, params: Dictionary) -> String:
	var recipe: Dictionary = Rewards.RECIPES.get(id, {})
	if recipe.is_empty(): return "Công thức không tồn tại."
	if recipe.get("unique", false) and unlocked_cosmetics.has(id): return "Đã mở khóa."
	if recipe.has("limit") and weekly_crafts(id) >= int(recipe.limit): return "Đã hết lượt tuần này."
	if id == "shard_box":
		var hero_id = params.get("hero_id",0)
		if not (hero_id is int or hero_id is float) or hero_id != int(hero_id) or not HeroDatabase.hero_dict.has(int(hero_id)): return "Hãy chọn tướng."
	if id == "dynasty_summon" and not Rewards.ERAS.has(params.get("era","")): return "Hãy chọn triều đại."
	if current_silver < int(recipe.get("silver",0)): return "Chưa đủ Bạc."
	for mat in recipe.cost:
		if get_material_count(mat) < int(recipe.cost[mat]): return "Thiếu " + str(Rewards.MATERIALS[mat][0])
	return ""

func craft_recipe(id: String, params: Dictionary = {}) -> Dictionary:
	var error := craft_error(id, params)
	if not error.is_empty(): return {"ok":false, "message":error}
	var recipe: Dictionary = Rewards.RECIPES[id]
	var message := "Đã chế tác " + str(recipe.name)
	for mat in recipe.cost:
		craft_materials[mat] = get_material_count(mat) - int(recipe.cost[mat])
		if craft_materials[mat] == 0: craft_materials.erase(mat)
	current_silver -= int(recipe.get("silver",0))
	if recipe.has("limit"):
		var used := weekly_crafts(id)
		var week := Rewards.date_key(-1, true)
		if craft_weekly_limits.get("weekKey") != week or not craft_weekly_limits.get("counts") is Dictionary:
			craft_weekly_limits = {"weekKey":week, "counts":{}}
		craft_weekly_limits.counts[id] = used + 1
	match id:
		"shard_box":
			var hid := int(params.hero_id)
			add_hero_shards(hid, 10, false)
			message = "+10 mảnh " + str(HeroDatabase.get_hero(hid).name)
		"dynasty_summon":
			var pool: Array = Rewards.ERAS[params.era]
			var hid := randi_range(pool[0], pool[1])
			var hero: Dictionary = HeroDatabase.get_hero(hid)
			if current_generals.has(hero.slug):
				add_hero_shards(hid, 15, false)
				message = "+15 mảnh " + str(hero.name)
			else:
				current_generals.append(hero.slug)
				message = "Đã chiêu mộ " + str(hero.name)
		"skin_ticket": current_skin_tickets += 1
		_: unlocked_cosmetics.append(id)
	save_profile_to_appwrite(Callable(), true)
	if id == "dynasty_summon": sync_leaderboard_entry()
	profile_updated.emit()
	return {"ok":true, "message":message}

func set_workshop_cosmetic(id: String, enabled: bool) -> void:
	if not unlocked_cosmetics.has(id): return
	match id:
		"card_back_dong_son": equipped_card_back = id if enabled else "default"
		"avatar_frame_bach_dang": equipped_avatar_frame = id if enabled else "default"
		"title_doc_chien":
			equip_title(id if enabled else "")
			return
		_: return
	save_profile_to_appwrite()
	NetworkClient.register_social_profile()
	profile_updated.emit()

func preview_match_loot(result: Dictionary) -> Dictionary:
	var items := {}
	var bonus := 0
	var reason := str(result.get("lootReason",""))
	var drops: Array = result.lootDrops.duplicate() if result.get("lootDrops") is Array else []
	var bounty = result.get("bountyResult")
	if bounty is Dictionary and bounty.get("completed", false) and result.get("lootEligible", true):
		bonus = clampi(int(bounty.get("rewardSilver",0)),0,100)
		if bounty.get("rewardItem") is Dictionary: drops.append(bounty.rewardItem)
	if result.get("lootEligible",true):
		for drop in drops:
			if not drop is Dictionary: continue
			var id := str(drop.get("itemId",""))
			if Rewards.MATERIALS.has(id):
				var amount := maxi(0, int(drop.get("count",0)))
				if amount > 0: items[id] = int(items.get(id,0)) + amount
	return {"items":items, "silver":bonus, "reason":reason}

func claim_match_reward(result: Dictionary, mode_id: String, stake_recorded: bool = false, stake_amount: int = 0) -> bool:
	if not mode_id in ["2v2", "dynasty_5", "dynasty_8", "brawl_weekly", "boss_coop"]:
		return false
	var match_id := str(result.get("matchId", ""))
	var finished := int(result.get("finishedAt", 0))
	if match_id.is_empty() or claimed_match_rewards.has(match_id) or (finished > 0 and finished <= expired_reward_time):
		return false
	var is_win := bool(result.get("isWinner", false))
	claimed_match_rewards[match_id] = finished
	_trim_claimed_match_rewards(40)
	var mastery_xp := preview_mastery_xp(result)
	if mastery_xp > 0:
		var key := str(result.heroId).trim_prefix("HERO_")
		var record: Dictionary = hero_mastery.get_or_add(key, {"x":0, "c":[]})
		record.x = mini(Albums.XP[-1], int(record.x) + mastery_xp)
	var loot := preview_match_loot(result)
	add_materials(loot.items, false)
	var silver_gain := int(result.get("silver", 150 if is_win else 75))
	var exp_gain := int(result.get("exp", 20 if is_win else 12))
	current_silver += silver_gain + int(loot.silver)
	if is_win:
		current_wins += 1
	else:
		current_losses += 1
	if mode_id == "2v2":
		var rank_result = RankSystem.process_match_result_for_match(is_win, current_2v2_rank_index, current_2v2_stars,
			current_2v2_accumulation_points, stake_recorded, stake_amount)
		current_2v2_rank_index = rank_result.rank_index
		current_2v2_stars = rank_result.stars
		current_2v2_accumulation_points = rank_result.accumulation_points
		current_2v2_entry_stake_room_id = ""
		current_2v2_entry_stake_amount = 0
	if DailyQuestSystem:
		DailyQuestSystem.record_progress("battle", 1)
		if is_win and mode_id != "boss_coop":
			DailyQuestSystem.record_progress("win", 1)
	_record_season_match(result, mode_id)
	# add_exp saves the complete updated profile and the claim marker together.
	add_exp(exp_gain)
	save_profile_to_appwrite(Callable(), true)
	sync_leaderboard_entry(Callable(), true)
	return true

func save_session(path_override := "") -> void:
	if disable_session_save:
		return
	var path: String = get_save_path() if path_override.is_empty() else path_override
	var file = FileAccess.open(path, FileAccess.WRITE)
	if file:
		var data = {
			"name": current_user_name,
			"email": current_user_email,
			"userId": current_user_id,
			"secret": session_secret,
			"cookie": session_cookie,
			"fallbackCookies": fallback_cookies,
			"level": current_level,
			"exp": current_exp,
			"silver": current_silver,
			"gold": current_gold,
			"heroTickets": current_hero_tickets,
			"skinTickets": current_skin_tickets,
			"checkin7DayClaimed": checkin_7day_claimed,
			"lastCheckinDate": last_checkin_date,
			"monthlyCheckinMonth": monthly_checkin_month,
			"monthlyCheckinDays": monthly_checkin_days,
			"monthlyCheckinMilestones": monthly_checkin_milestones,
			"generals": current_generals,
			"heroShards": hero_shards,
			"heroLevels": hero_levels,
			"equippedSkins": equipped_skins,
			"rank2v2Points": current_2v2_points,
			"rank2v2Index": current_2v2_rank_index,
			"rank2v2Stars": current_2v2_stars,
			"rank2v2AccPoints": current_2v2_accumulation_points,
			"wins": current_wins,
			"losses": current_losses,
			"tutorialRewardClaimed": tutorial_reward_claimed,
			"hasPlayedBefore": has_played_before,
			"dailyQuestsData": daily_quests_data,
			"labels": Array(current_user_labels),
			"onboardingComplete": (onboarding_completed or tutorial_reward_claimed),
			"redeemedCodes": redeemed_codes,
			"claimedMails": claimed_mails,
			"workshop": _workshop_data(),
			"deletedMails": deleted_mails,
			"adminGiftCode": admin_gift_code,
			"adminGiftReward": admin_gift_reward,
			"title": current_title,
			"profileBg": current_profile_bg
		}
		if current_user_email != "":
			data["onboarding_" + current_user_email] = 2 if (onboarding_completed or tutorial_reward_claimed) else 0
		file.store_string(JSON.stringify(data))
	if path_override.is_empty():
		_save_local_user_mailbox()
		_save_local_user_checkin()

func should_show_onboarding() -> bool:
	if current_user_email == "": return false
	if onboarding_completed or tutorial_reward_claimed or has_played_before: return false
	if current_level > 1 or current_exp > 0 or current_generals.size() > 1:
		onboarding_completed = true
		return false
	var key = "onboarding_" + current_user_email
	var path = get_save_path()
	if FileAccess.file_exists(path):
		var file = FileAccess.open(path, FileAccess.READ)
		if file:
			var json = JSON.new()
			if json.parse(file.get_as_text()) == OK:
				var data = json.get_data()
				if data is Dictionary:
					if data.get(key, 0) == 2 or data.get("onboardingComplete", false) == true:
						onboarding_completed = true
						return false
	return true

func set_onboarding_done() -> void:
	onboarding_completed = true
	tutorial_reward_claimed = true
	has_played_before = true
	save_session()
	save_profile_to_appwrite()
	print("[AuthManager] Đã lưu hoàn tất Onboarding vào local và Appwrite cho: ", current_user_email)

func mark_played_before() -> void:
	has_played_before = true
	onboarding_completed = true
	save_session()
	save_profile_to_appwrite()
	print("[AuthManager] Đã ghi nhận người chơi đã từng chơi trên Appwrite: ", current_user_email)

func load_saved_session(path_override := "") -> void:
	var path: String = get_save_path() if path_override.is_empty() else path_override
	if FileAccess.file_exists(path):
		var file = FileAccess.open(path, FileAccess.READ)
		if file:
			var json = JSON.new()
			if json.parse(file.get_as_text()) == OK:
				var data = json.get_data()
				if data is Dictionary:
					current_user_name = data.get("name", "Đại Tướng Quân")
					current_user_email = data.get("email", "")
					current_user_id = data.get("userId", "")
					session_secret = data.get("secret", "")
					session_cookie = data.get("cookie", "")
					fallback_cookies = data.get("fallbackCookies", "")
					current_level = int(data.get("level", 1))
					current_exp = int(data.get("exp", 0))
					current_silver = int(data.get("silver", 5000))
					current_gold = int(data.get("gold", 0))
					current_hero_tickets = int(data.get("heroTickets", 0))
					current_skin_tickets = int(data.get("skinTickets", 0))
					var saved_claimed = data.get("checkin7DayClaimed", [])
					if saved_claimed is Array:
						checkin_7day_claimed = saved_claimed
					last_checkin_date = str(data.get("lastCheckinDate", ""))
					monthly_checkin_month = str(data.get("monthlyCheckinMonth", ""))
					monthly_checkin_days = _parse_int_array(data.get("monthlyCheckinDays", []), 1, 31)
					monthly_checkin_milestones = _parse_int_array(data.get("monthlyCheckinMilestones", []), 1, 31)
					var saved_quests = data.get("dailyQuestsData", {})
					if saved_quests is Dictionary:
						daily_quests_data = saved_quests
						_sanitize_daily_quests_data()
					current_generals = data.get("generals", ["ly_thuong_kiet"])
					if current_generals.is_empty():
						current_generals = ["ly_thuong_kiet"]
					hero_shards = _parse_hero_shards(data.get("heroShards", {}))
					hero_levels = _parse_hero_levels(data.get("heroLevels", {}))
					if data.has("equippedSkins"):
						equipped_skins = _parse_equipped_skins(data.get("equippedSkins", {}))
						call_deferred("_sync_equipped_skins_to_db", true)
					else:
						equipped_skins.clear()
						call_deferred("_sync_equipped_skins_to_db", false)
					current_2v2_points = int(data.get("rank2v2Points", 1200))
					current_2v2_rank_index = int(data.get("rank2v2Index", 0))
					current_2v2_stars = int(data.get("rank2v2Stars", 0))
					current_2v2_accumulation_points = int(data.get("rank2v2AccPoints", 0))
					_normalize_saved_rank_state()
					current_wins = max(0, int(data.get("wins", 0)))
					current_losses = max(0, int(data.get("losses", 0)))
					var saved_match_rewards = data.get("claimedMatchRewards", {})
					claimed_match_rewards = saved_match_rewards if saved_match_rewards is Dictionary else {}
					_load_workshop(data.workshop if data.get("workshop") is Dictionary else {})
					tutorial_reward_claimed = bool(data.get("tutorialRewardClaimed", false))
					has_played_before = bool(data.get("hasPlayedBefore", data.get("tutorialCompleted", false)))
					var saved_labels = data.get("labels", [])
					if saved_labels is Array:
						current_user_labels.clear()
						for lbl in saved_labels:
							current_user_labels.append(str(lbl))
					onboarding_completed = bool(data.get("onboardingComplete", false))
					if not onboarding_completed and current_user_email != "":
						var key = "onboarding_" + current_user_email
						if data.get(key, 0) == 2:
							onboarding_completed = true
					if not onboarding_completed and (current_level > 1 or current_exp > 0 or current_generals.size() > 1):
						onboarding_completed = true
					if current_user_email == "khach@daiviet.vn" or current_user_email == "":
						reset_to_defaults()
						is_logged_in = false
					elif session_secret != "" or session_cookie != "" or fallback_cookies != "":
						is_logged_in = true
					var saved_rc = data.get("redeemedCodes", [])
					if saved_rc is Array:
						redeemed_codes.clear()
						for rc in saved_rc:
							redeemed_codes.append(str(rc))
					admin_gift_code = str(data.get("adminGiftCode", admin_gift_code))
					admin_gift_reward = str(data.get("adminGiftReward", admin_gift_reward))
					current_title = str(data.get("title", ""))
					current_profile_bg = int(data.get("profileBg", 0))
					if current_title == "admin" and not is_admin():
						current_title = ""
					var saved_claimed_m = data.get("claimedMails", [])
					if saved_claimed_m is Array:
						for cm in saved_claimed_m:
							if not claimed_mails.has(str(cm)):
								claimed_mails.append(str(cm))
					var saved_del_m = data.get("deletedMails", [])
					if saved_del_m is Array:
						for dm in saved_del_m:
							if not deleted_mails.has(str(dm)):
								deleted_mails.append(str(dm))

	if current_user_id == "":
		current_user_id = "u_" + str(Time.get_unix_time_from_system()).replace(".", "") + "_" + str(randi() % 10000)
		save_session()
	if current_user_name == "":
		current_user_name = "Đại Tướng Quân"
		save_session()
	_load_local_user_mailbox()
	_load_local_user_checkin()

func _sanitize_daily_quests_data() -> void:
	if not (daily_quests_data is Dictionary) or daily_quests_data.is_empty():
		return
	if daily_quests_data.has("claimed_milestones") and daily_quests_data["claimed_milestones"] is Array:
		var clean: Array[int] = []
		for item in daily_quests_data["claimed_milestones"]:
			var v := int(item)
			if v > 0 and not (v in clean):
				clean.append(v)
		daily_quests_data["claimed_milestones"] = clean
	if daily_quests_data.has("activity_points"):
		daily_quests_data["activity_points"] = int(daily_quests_data["activity_points"])
