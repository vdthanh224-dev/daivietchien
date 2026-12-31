extends Control

const VietnameseSearch = preload("res://scripts/ui/vietnamese_search.gd")

const DynastyRoleInfo = preload("res://scripts/dynasty_roles.gd")

# Màn Chọn Tướng 2v2 (Draft Phase) - Chuẩn Unity Battle2v2UI.cs
# - Tướng xoay tua Thứ 2 hàng tuần (10 tướng Free tuần)
# - Tướng người chơi đã sở hữu (Appwrite / AuthManager)
# - Bố cục 3 cột: 4 Ghế bên trái, Lưới thẻ tướng ở giữa, Soi tuyệt kỹ & Khóa tướng bên phải

# Palette Màu Hoàng Triều
const COLOR_GOLD_PRIMARY = Color(0.85, 0.70, 0.25, 1.0)
const COLOR_GOLD_ACCENT  = Color(1.00, 0.88, 0.40, 1.0)
const COLOR_BG_DARK      = Color(0.035, 0.11, 0.08, 1.0)
const COLOR_PANEL_BG     = Color(0.07, 0.18, 0.14, 0.97)
const COLOR_DRAGON_CYAN  = Color(0.35, 0.78, 1.00, 1.0)
const COLOR_PHOENIX_RED  = Color(1.00, 0.38, 0.45, 1.0)
const COLOR_TEXT_MUTED   = Color(0.65, 0.72, 0.82, 1.0)

# Trạng thái phòng & lượt chọn
var room_data: Dictionary = {}
var draft_slots: Array[Dictionary] = []
var available_heroes: Array[Dictionary] = []
var selected_hero_ids: Array[int] = []
var inspecting_hero: Dictionary = {}
var current_picker_index: int = 0
var turn_timer: float = 40.0
var is_draft_active: bool = true
var is_player_locked: bool = false
var current_room_id: String = ""
var current_mode_id: String = "2v2"
var my_role: String = ""
var is_host: bool = false
var is_network_mode: bool = false
var _draft_joined: bool = false
var _draft_join_in_progress: bool = false
var _pending_pick_hero_id: int = 0
var _pending_pick_seat: int = 0
var _pending_pick_revision: int = 0
var _pending_pick_retry_sent: bool = false
var _battle_launch_in_progress: bool = false
var _draft_snapshot_retry_sent: bool = false
# Drop delayed draft snapshots so a late packet cannot roll a client back.
var _last_draft_revision: int = 0
var active_pick_seats: Array = []
var draft_round: int = 1
var my_candidate_hero_ids: Array = []
var full_available_heroes_pool: Array[Dictionary] = []

# UI References
var draft_status_lbl: Label
var turn_timer_lbl: Label
var left_slot_nodes: Array[Dictionary] = []
var hero_card_nodes: Dictionary = {} # hero_id -> card Node
var right_inspect_panel: Control
var hero_grid_scroll: ScrollContainer = null
var hero_wait_lbl: Label = null
var _scroll_gesture := preload("res://scripts/ui/scroll_gesture.gd").new()
var _draft_skill_scroll: ScrollContainer
var inspect_title_lbl: Label
var inspect_sub_lbl: Label
var inspect_avatar_rect: TextureRect
var inspect_lotus_container: HBoxContainer
var inspect_skill_title_lbl: Label
var inspect_skill_desc_lbl: RichTextLabel
var lock_in_btn: Button
var draft_filter_faction: String = "Tất cả"
var draft_empty_hint: Button
var draft_search_query: String = ""
var draft_faction_buttons: Dictionary = {}
var draft_pool_title_lbl: Label = null
var draft_exit_confirm_modal: Control = null
var lock_in_btn_lbl: Label
var role_info_lbl: Label
var dynasty_role_description: RichTextLabel
var dynasty_phase_label: RichTextLabel
var king_hero_portrait: TextureRect
var king_hero_name_label: Label
var king_hero_skill_label: Label
var dynasty_seat_label: Label

# SUA-LOI-20261231: chuan chia doi theo ghe/mode, khop server.
# 2v2/brawl_weekly A-B-B-A 1&4 dragon; quoc_chien/4v4 le dragon;
# ffa_* moi ghe mot phe; dynasty mot phe; boss_coop ghe 4 boss.
func _canonical_team_id(mode_id: String, seat: int) -> String:
	if mode_id in ["2v2", "brawl_weekly"]:
		return "dragon" if seat in [1, 4] else "phoenix"
	if mode_id in ["quoc_chien", "4v4"]:
		return "dragon" if seat % 2 == 1 else "phoenix"
	if mode_id.begins_with("ffa_"):
		return "seat:%d" % seat
	if mode_id.begins_with("dynasty_"):
		return "dynasty"
	if mode_id == "boss_coop":
		return "boss" if seat == 4 else "defenders"
	return "dragon" if seat in [1, 4] else "phoenix"

func _canonical_is_dragon(mode_id: String, seat: int, data: Dictionary) -> bool:
	# teamId/isDragon server gui la nguon su that khi co; thieu thi suy
	# theo chuan ghe/mode, khong dung fallback 1&3 cu.
	var tid := str(data.get("teamId", data.get("team_id", ""))).strip_edges()
	if not tid.is_empty() and tid != "<null>":
		return tid == "dragon"
	if data.has("isDragon") and data.get("isDragon") != null:
		return bool(data.get("isDragon"))
	if mode_id.begins_with("dynasty_"):
		return seat == 1
	if mode_id == "boss_coop":
		return seat != 4
	return _canonical_team_id(mode_id, seat) == "dragon"

# teamId server gui rong/null thi suy tu isDragon, khong de chuoi rong troi xuong battle.
func _team_id_of(data: Dictionary, is_dragon: bool) -> String:
	for key in ["teamId", "team_id"]:
		var raw := str(data.get(key, "")).strip_edges()
		if not raw.is_empty() and raw != "<null>":
			return raw
	return "dragon" if is_dragon else "phoenix"

func _ready() -> void:
	AudioManager.play_bgm("bgm_court")
	AudioManager.play_sfx("sfx_match", -3.0)
	var current_room = AppwriteMatchmaking.current_room if AppwriteMatchmaking else {}
	current_room_id = current_room.get("roomId", "")
	var _raw_mode := str(current_room.get("modeId", "")).strip_edges().to_lower()
	current_mode_id = _raw_mode if not _raw_mode.is_empty() and _raw_mode != "<null>" else "2v2"
	if current_room_id.is_empty():
		current_room_id = "room_1"
	var args = OS.get_cmdline_user_args() + OS.get_cmdline_args()
	if "--guest-test" in args and AppwriteMatchmaking:
		AppwriteMatchmaking.is_host = false

	if AppwriteMatchmaking and ("is_host" in AppwriteMatchmaking):
		is_host = AppwriteMatchmaking.is_host
	else:
		var my_uid = AppwriteMatchmaking.my_session_user_id if AppwriteMatchmaking and not AppwriteMatchmaking.my_session_user_id.is_empty() else (AuthManager.current_user_id if AuthManager else "")
		var host_uid = current_room.get("hostUserId", "")
		if host_uid.is_empty() or host_uid == my_uid:
			is_host = true
		elif AppwriteMatchmaking:
			is_host = AppwriteMatchmaking.is_same_user(host_uid, "", my_uid, "")
		else:
			is_host = false
	print("[HeroSelect] Vai trò phòng: %s (Room ID: %s)" % ["MÁY CHỦ (HOST)" if is_host else "MÁY KHÁCH (GUEST)", current_room_id])
	print("[HeroSelect] Draft room status=%s slots=%d network_url=%s" % [str(current_room.get("status", "")), int(current_room.get("slots", []).size()), NetworkClient.active_server_url if NetworkClient else "NONE"])

	# Khởi tạo dữ liệu tướng khả dụng từ HeroDatabase
	if HeroDatabase:
		available_heroes = HeroDatabase.get_available_pick_heroes()
	else:
		available_heroes = []

	var is_user_admin = AuthManager and AuthManager.is_admin()
	if not is_user_admin:
		var filtered_heroes: Array[Dictionary] = []
		for h in available_heroes:
			var hid = int(h.get("id", 0))
			if hid >= 1 and hid <= 50:
				filtered_heroes.append(h)
		available_heroes = filtered_heroes
	full_available_heroes_pool = available_heroes.duplicate()

	_setup_draft_slots()

	if current_mode_id in ["2v2", "brawl_weekly","boss_coop"]:
		active_pick_seats.clear()
		if not draft_slots.is_empty():
			active_pick_seats.append(int(draft_slots[0].get("seatNumber", 1)))
		else:
			active_pick_seats.append(1)
		_setup_local_disjoint_hero_pools(1)
		var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
		var my_slot_idx = _find_draft_slot_index(my_seat_num)
		if my_slot_idx >= 0 and my_slot_idx < draft_slots.size():
			var cand = draft_slots[my_slot_idx].get("candidateHeroes", [])
			if not cand.is_empty():
				available_heroes = cand
	elif not is_user_admin and current_mode_id.begins_with("dynasty_"):
		var dynasty_pool: Array[Dictionary] = available_heroes.duplicate()
		dynasty_pool.shuffle()
		available_heroes = dynasty_pool.slice(0, mini(8, dynasty_pool.size()))

	_build_ui()
	# Người chơi chưa tới lượt vẫn xem được bể tướng ở chế độ xem trước (không khóa được).
	var initial_seat = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 else 1
	if current_mode_id in ["2v2", "brawl_weekly","boss_coop"] and initial_seat != 1:
		if hero_wait_lbl and is_instance_valid(hero_wait_lbl):
			hero_wait_lbl.text = "⏳ Đang chờ Người chơi 1 chọn — Bạn có thể xem trước & lọc tướng bên dưới"
			hero_wait_lbl.visible = true
		draft_status_lbl.text = "⏳ Đang chờ người chơi 1 chọn..."
		draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)

	if not available_heroes.is_empty():
		_inspect_hero(available_heroes[0])

	_connect_network_draft()
	if NetworkClient.screenshot_test_offline and "--screenshot-hero-select" not in args:
		return

	if "--screenshot-hero-select" in args:
		is_network_mode = false
		_run_automated_screenshot()
		return

	is_network_mode = true
	_update_lock_in_button_state()
	if not NetworkClient.is_connected_to_server:
		NetworkClient.connect_to_server()
	_start_draft_sequence()

func _setup_draft_slots() -> void:
	draft_slots.clear()
	var current_room = AppwriteMatchmaking.current_room if AppwriteMatchmaking else {}
	var slots = current_room.get("slots", [])

	var my_name = ""
	var my_uid = ""
	if AppwriteMatchmaking and not AppwriteMatchmaking.my_session_user_id.is_empty():
		my_uid = AppwriteMatchmaking.my_session_user_id
		my_name = AppwriteMatchmaking.my_session_user_name
	if my_uid.is_empty() and AuthManager:
		my_uid = AuthManager.current_user_id
	if my_name.is_empty() and AuthManager and AuthManager.current_user_name != "":
		my_name = AuthManager.current_user_name
	if my_name.is_empty():
		my_name = "Đại Tướng Quân"

	# Ưu tiên xác định ghế dựa trên UID phiên làm việc thực tế trong phòng đã ghép.
	var my_seat_idx = -1
	if slots.size() >= 4:
		# 1. Khớp chính xác theo UID trong danh sách slot phòng
		if not my_uid.is_empty():
			for i in range(slots.size()):
				var s = slots[i]
				if not bool(s.get("isEmpty", false)):
					var slot_uid = str(s.get("userId", "")).strip_edges()
					if slot_uid == my_uid:
						my_seat_idx = i
						break

		# 2. Khớp theo tên tài khoản nếu UID chưa tìm thấy
		if my_seat_idx == -1 and not my_name.is_empty():
			for i in range(slots.size()):
				var s = slots[i]
				if not bool(s.get("isEmpty", false)):
					var slot_name = str(s.get("userName", "")).strip_edges()
					if slot_name.to_lower() == my_name.to_lower():
						my_seat_idx = i
						break

		# 3. Chạy trực tiếp qua tham số dòng lệnh (--seat=X) khi không khớp phòng
		if my_seat_idx == -1 and NetworkClient and NetworkClient.seat_is_explicit and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8:
			my_seat_idx = NetworkClient.my_seat - 1

		# Do not claim another player's lobby slot when this client has no match.
		# The server confirms the requested debug seat after JOIN_DRAFT.
	elif NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8:
		my_seat_idx = NetworkClient.my_seat - 1

	if my_seat_idx == -1:
		my_seat_idx = 0

	var my_seat_num = int(slots[my_seat_idx].get("seatNumber", my_seat_idx + 1)) if (my_seat_idx >= 0 and my_seat_idx < slots.size() and slots[my_seat_idx] is Dictionary) else (my_seat_idx + 1)
	if NetworkClient:
		NetworkClient.my_seat = my_seat_num
		if not (OS.is_debug_build() or OS.has_feature("editor")):
			NetworkClient.seat_is_explicit = false
		NetworkClient.update_debug_window_title(my_name)
	print("[HeroSelect] Xác định ghế của bạn: Ghế %d (UID: %s, Tên: %s)" % [my_seat_num, my_uid, my_name])

	var used_names: Array = []

	if slots.size() >= 4:
		for i in range(slots.size()):
			var s = slots[i]
			var s_num = int(s.get("seatNumber", i + 1))
			var is_me = (i == my_seat_idx)

			var uname = ""
			if is_me:
				uname = my_name
			else:
				uname = s.get("userName", "").strip_edges()
				if uname.is_empty() or uname in used_names:
					if AppwriteMatchmaking:
						uname = AppwriteMatchmaking.get_realistic_gamer_name(s_num * 101 + 42, used_names)
					else:
						uname = "Chiến Tướng %d" % s_num

			used_names.append(uname)

			var is_drag = _canonical_is_dragon(current_mode_id, s_num, s)
			var role_tag = "?"
			var uid_str = str(s.get("userId", "")).strip_edges()
			var is_bot = bool(s.get("isAI", false)) or uid_str.begins_with("bot_")
			if uid_str != "" and uid_str != "empty" and not uid_str.begins_with("bot_"):
				is_bot = false
			var is_ai = false if is_me else is_bot

			draft_slots.append({
				"seatNumber": s_num,
				"userId": s.get("userId", ""),
				"userName": uname,
				"roleTag": role_tag,
				"isPlayer": is_me,
				"isDragon": is_drag,
				"teamId": _canonical_team_id(current_mode_id, s_num),
				"role": str(s.get("role", "")),
				"isAI": is_ai,
				"chosenHero": null,
				"isLocked": false
			})
	else:
		# Mặc định 4 ghế chuẩn 2v2 với ghế tương ứng với cửa sổ client
		var local_seat = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
		var seat_count := 5 if current_mode_id == "dynasty_5" else (8 if current_mode_id in ["dynasty_8", "quoc_chien", "4v4", "ffa_8"] else maxi(4, slots.size()))
		# SUA-LOI-20261231: doi co dinh theo chuan ghe/mode (2v2 A-B-B-A
		# 1&4 dragon), khong shuffle doi ngau nhien o client.
		var dragon_seats: Array = []
		for _sn in range(1, seat_count + 1):
			if _canonical_is_dragon(current_mode_id, _sn, {}):
				dragon_seats.append(_sn)
		var is_debug = OS.is_debug_build() or OS.has_feature("editor")
		draft_slots = []
		for s_num in range(1, seat_count + 1):
			var is_me = (s_num == local_seat)
			var uname = my_name if is_me else ("Chiến Tướng %d" % s_num)
			var is_drag = s_num != 4 if current_mode_id == "boss_coop" else dragon_seats.has(s_num)
			var role_tag = "?"
			draft_slots.append({
				"seatNumber": s_num,
				"userName": uname,
				"roleTag": role_tag,
				"isPlayer": is_me,
				"isDragon": is_drag,
				"teamId": _canonical_team_id(current_mode_id, s_num),
				"role": "",
				"isAI": false if is_debug else (not is_me),
				"chosenHero": null,
				"isLocked": false
			})

func _setup_local_disjoint_hero_pools(round_num: int) -> void:
	if not current_mode_id in ["2v2", "brawl_weekly","boss_coop"] or draft_slots.size() < 4:
		return
	var pool_source: Array[Dictionary] = full_available_heroes_pool.duplicate()
	if pool_source.is_empty():
		pool_source = available_heroes.duplicate()
	pool_source.shuffle()

	if round_num == 1:
		var slot0 = draft_slots[0]
		var slot1 = draft_slots[1]
		var half1: Array[Dictionary] = []
		var half2: Array[Dictionary] = []
		for h in pool_source:
			var hid = int(h.get("id", 0))
			if hid < 1 or hid > 50: continue
			if half1.size() < 8:
				half1.append(h)
			elif half2.size() < 8:
				half2.append(h)
			if half1.size() >= 8 and half2.size() >= 8:
				break
		slot0["candidateHeroes"] = half1
		var cids0: Array[int] = []
		for c in half1: cids0.append(int(c.get("id", 0)))
		slot0["candidateHeroIds"] = cids0

		slot1["candidateHeroes"] = half2
		var cids1: Array[int] = []
		for c in half2: cids1.append(int(c.get("id", 0)))
		slot1["candidateHeroIds"] = cids1
	elif round_num == 2:
		var slot2 = draft_slots[2]
		var slot3 = draft_slots[3]
		var half3: Array[Dictionary] = []
		var half4: Array[Dictionary] = []
		for h in pool_source:
			var hid = int(h.get("id", 0))
			if hid < 1 or hid > 50 or hid in selected_hero_ids: continue
			if half3.size() < 8:
				half3.append(h)
			elif half4.size() < 8:
				half4.append(h)
			if half3.size() >= 8 and half4.size() >= 8:
				break
		slot2["candidateHeroes"] = half3
		var cids2: Array[int] = []
		for c in half3: cids2.append(int(c.get("id", 0)))
		slot2["candidateHeroIds"] = cids2

		slot3["candidateHeroes"] = half4
		var cids3: Array[int] = []
		for c in half4: cids3.append(int(c.get("id", 0)))
		slot3["candidateHeroIds"] = cids3

	# Admin được chọn toàn bộ tướng khả dụng ở ghế của mình.
	if AuthManager and AuthManager.is_admin():
		var admin_seat := NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 else 1
		var admin_slot_idx := _find_draft_slot_index(admin_seat)
		if admin_slot_idx >= 0:
			var admin_pool: Array[Dictionary] = []
			var admin_ids: Array[int] = []
			for hero in full_available_heroes_pool:
				var hero_id := int(hero.get("id", 0))
				if not selected_hero_ids.has(hero_id):
					admin_pool.append(hero)
					admin_ids.append(hero_id)
			draft_slots[admin_slot_idx]["candidateHeroes"] = admin_pool
			draft_slots[admin_slot_idx]["candidateHeroIds"] = admin_ids

func _get_preview_pool() -> Array[Dictionary]:
	var is_user_admin := AuthManager != null and AuthManager.is_admin()
	if not full_available_heroes_pool.is_empty():
		var res: Array[Dictionary] = []
		for h in full_available_heroes_pool:
			var hid := int(h.get("id", 0))
			if hid >= 1 and (is_user_admin or hid <= 50) and not selected_hero_ids.has(hid):
				res.append(h)
		if not res.is_empty():
			return res
	return available_heroes.duplicate()

func _hero_matches_draft_filter(hero: Dictionary) -> bool:
	if draft_filter_faction != "Tất cả":
		var fac := str(hero.get("faction", "")).strip_edges()
		if fac != draft_filter_faction:
			return false
	var q := draft_search_query.strip_edges()
	if q.is_empty():
		return true
	var hid := int(hero.get("id", 0))
	if q.is_valid_int():
		return q.to_int() == hid
	var text := "%s %s %s" % [hero.get("name", ""), hero.get("faction", ""), HeroDatabase.get_skill_details(hid)]
	return VietnameseSearch.matches(text, q)

func _apply_hero_grid_filters() -> void:
	var has_candidate := false
	var has_match := false
	for hid_key in hero_card_nodes.keys():
		var card := hero_card_nodes[hid_key] as Control
		if not is_instance_valid(card):
			continue
		var hid_val := int(hid_key)
		if hid_val in selected_hero_ids and (not is_player_locked or available_heroes.size() > 1):
			card.visible = false
			card.mouse_filter = Control.MOUSE_FILTER_IGNORE
			continue
		has_candidate = true
		var matched := _hero_matches_draft_filter(HeroDatabase.get_hero(hid_val))
		has_match = has_match or matched
		card.visible = matched
		card.mouse_filter = Control.MOUSE_FILTER_STOP if matched else Control.MOUSE_FILTER_IGNORE

	if is_instance_valid(draft_empty_hint):
		draft_empty_hint.visible = has_candidate and not has_match

func _rebuild_hero_grid(heroes_to_show: Array[Dictionary]) -> void:
	available_heroes = heroes_to_show
	if draft_pool_title_lbl and is_instance_valid(draft_pool_title_lbl):
		draft_pool_title_lbl.text = "🎴 DANH TƯỚNG KHẢ DỤNG (%d TƯỚNG) • Chạm thẻ để xem tuyệt kỹ:" % heroes_to_show.size()
	if hero_wait_lbl and is_instance_valid(hero_wait_lbl):
		hero_wait_lbl.visible = (not _is_my_turn() and not is_player_locked and current_mode_id in ["2v2", "brawl_weekly","boss_coop"]) or heroes_to_show.is_empty()
	if hero_grid_scroll and is_instance_valid(hero_grid_scroll):
		hero_grid_scroll.visible = not heroes_to_show.is_empty()
	if not is_instance_valid(hero_grid_scroll): return
	var grid = hero_grid_scroll.get_child(0) as GridContainer
	if not is_instance_valid(grid): return
	for c in grid.get_children():
		c.queue_free()
	hero_card_nodes.clear()
	for hero in available_heroes:
		var card = _create_hero_grid_card(hero)
		grid.add_child(card)
		hero_card_nodes[hero["id"]] = card
	_apply_hero_grid_filters()

	# Nếu người chơi đã khóa tướng, ưu tiên hiển thị và soi chính tướng đã chọn của mình
	if is_player_locked:
		var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
		var own_idx := _find_draft_slot_index(my_seat_num)
		var own_hero: Dictionary = draft_slots[own_idx].get("chosenHero", {}) if own_idx >= 0 else {}
		if own_hero is Dictionary and not own_hero.is_empty():
			_inspect_hero(own_hero)
		elif not heroes_to_show.is_empty():
			_inspect_hero(heroes_to_show[0])
		return

	if heroes_to_show.is_empty():
		return

	var cur_id := int(inspecting_hero.get("id", 0)) if inspecting_hero is Dictionary else 0
	var inspect_valid := false
	if cur_id > 0 and not cur_id in selected_hero_ids:
		for h in heroes_to_show:
			if int(h.get("id", 0)) == cur_id:
				inspect_valid = true
				break

	if not inspect_valid:
		var first_cand := _get_first_available_candidate()
		if not first_cand.is_empty():
			_inspect_hero(first_cand)
		elif not available_heroes.is_empty():
			_inspect_hero(available_heroes[0])

func _show_fallback_candidate_pool() -> void:
	var fallback: Array[Dictionary] = []
	var is_user_admin := AuthManager != null and AuthManager.is_admin()
	var source: Array[Dictionary] = full_available_heroes_pool.duplicate()
	source.shuffle()
	for hero in source:
		var hid := int(hero.get("id", 0))
		if hid >= 1 and (is_user_admin or hid <= 50) and not selected_hero_ids.has(hid):
			fallback.append(hero)
			if not is_user_admin and fallback.size() >= 8:
				break
	if not fallback.is_empty():
		_rebuild_hero_grid(fallback)

func _get_anonymous_slot_name(slot_idx: int) -> String:
	if slot_idx < 0 or slot_idx >= draft_slots.size():
		return "Người chơi"
	var s = draft_slots[slot_idx]
	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	var s_num = int(s.get("seatNumber", slot_idx + 1))
	var is_me = bool(s.get("isPlayer", false)) or (s_num == my_seat_num)
	var uname = str(s.get("userName", "")).strip_edges()
	var display_name = uname if not uname.is_empty() else ("Người chơi %d" % s_num)

	if is_me:
		return "BẠN (%s)" % display_name

	if current_mode_id == "boss_coop":
		return "%s (Boss)" % display_name if s_num == 4 else "%s (Đồng minh)" % display_name

	# Phe của người chơi
	var my_is_dragon = true
	for local_s in draft_slots:
		if bool(local_s.get("isPlayer", false)) or int(local_s.get("seatNumber", 0)) == my_seat_num:
			my_is_dragon = bool(local_s.get("isDragon", true))
			break

	var is_ally = (bool(s.get("isDragon", true)) == my_is_dragon)
	if is_ally:
		return "%s (Đồng minh)" % display_name
	return "%s (Đối thủ)" % display_name

func _build_ui() -> void:
	# 1. Nền màn hình chính
	var bg = ColorRect.new()
	bg.set_anchors_preset(PRESET_FULL_RECT)
	bg.color = COLOR_BG_DARK
	add_child(bg)

	# 2. Header Bar (y: 0..56)
	_build_header()

	# 3. Thân chọn tướng: Vương Triều dùng khu riêng, không hiển thị ghế khác.
	var body_hbox = HBoxContainer.new()
	body_hbox.set_anchors_preset(PRESET_FULL_RECT)
	body_hbox.offset_left = 14
	body_hbox.offset_right = -14
	body_hbox.offset_top = 52
	body_hbox.offset_bottom = -10
	body_hbox.add_theme_constant_override("separation", 10)
	add_child(body_hbox)

	if not current_mode_id.begins_with("dynasty_"):
		var left_col = _build_left_slots_column()
		left_col.custom_minimum_size = Vector2(204, 0)
		body_hbox.add_child(left_col)
	elif current_mode_id.begins_with("dynasty_"):
		body_hbox.add_child(_build_dynasty_role_column())
	# Cột Giữa: Lưới Danh Tướng Khả Dụng (Expand)
	var center_col = _build_center_grid_column()
	center_col.size_flags_horizontal = SIZE_EXPAND_FILL
	body_hbox.add_child(center_col)

	# Cột Phải: Soi Tuyệt Kỹ & Khóa Tướng (width: 256px)
	var right_col = _build_right_inspect_column()
	right_inspect_panel = right_col
	right_col.custom_minimum_size = Vector2(256, 0)
	body_hbox.add_child(right_col)
	_update_dynasty_draft_ui()

func _build_dynasty_role_column() -> Control:
	var col = VBoxContainer.new()
	col.custom_minimum_size.x = 204
	col.add_theme_constant_override("separation", 8)
	var title = Label.new()
	title.text = "VAI TRÒ CỦA BẠN"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 16)
	title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	col.add_child(title)
	dynasty_seat_label = Label.new()
	dynasty_seat_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	dynasty_seat_label.add_theme_font_size_override("font_size", 14)
	dynasty_seat_label.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)
	dynasty_seat_label.text = "VỊ TRÍ CỦA BẠN: GHẾ %d" % (NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 else 1)
	col.add_child(dynasty_seat_label)
	dynasty_role_description = RichTextLabel.new()
	dynasty_role_description.name = "RoleInstructions"
	dynasty_role_description.bbcode_enabled = true
	dynasty_role_description.custom_minimum_size.y = 200
	dynasty_role_description.size_flags_vertical = SIZE_EXPAND_FILL
	dynasty_role_description.add_theme_font_size_override("normal_font_size", 14)
	col.add_child(dynasty_role_description)
	var king_panel = PanelContainer.new()
	king_panel.custom_minimum_size.y = 300
	var style = StyleBoxFlat.new()
	style.bg_color = COLOR_PANEL_BG
	style.border_color = DynastyRoleInfo.get_color("KING")
	style.set_border_width_all(2)
	style.set_content_margin_all(10)
	king_panel.add_theme_stylebox_override("panel", style)
	col.add_child(king_panel)
	var king_box = VBoxContainer.new()
	king_box.add_theme_constant_override("separation", 6)
	king_panel.add_child(king_box)
	var king_title = Label.new()
	king_title.text = "TƯỚNG CỦA VUA"
	king_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	king_title.add_theme_font_size_override("font_size", 15)
	king_title.add_theme_color_override("font_color", DynastyRoleInfo.get_color("KING"))
	king_box.add_child(king_title)
	king_hero_portrait = TextureRect.new()
	king_hero_portrait.custom_minimum_size.y = 105
	king_hero_portrait.size_flags_vertical = SIZE_EXPAND_FILL
	king_hero_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	king_hero_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	king_box.add_child(king_hero_portrait)
	king_hero_name_label = Label.new()
	king_hero_name_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	king_hero_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	king_hero_name_label.add_theme_font_size_override("font_size", 14)
	king_hero_name_label.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	king_box.add_child(king_hero_name_label)
	king_hero_skill_label = Label.new()
	king_hero_skill_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	king_hero_skill_label.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	king_hero_skill_label.add_theme_font_size_override("font_size", 12)
	king_hero_skill_label.add_theme_color_override("font_color", Color(0.88, 0.94, 1.0, 0.95))
	king_hero_skill_label.text = "Kỹ năng của Vua sẽ hiện sau khi Vua khóa tướng."
	king_box.add_child(king_hero_skill_label)
	return col

func _get_king_slot() -> Dictionary:
	for slot in draft_slots:
		if str(slot.get("role", "")) == "KING":
			return slot
	return {}

func _can_reveal_draft_hero(slot: Dictionary) -> bool:
	var own_seat: int = NetworkClient.my_seat if NetworkClient else 1
	return (current_mode_id == "boss_coop" and int(slot.get("seatNumber",0)) == 4) or int(slot.get("seatNumber", 0)) == own_seat or (current_mode_id.begins_with("dynasty_") and str(slot.get("role", "")) == "KING" and bool(slot.get("isLocked", false)))

func _update_dynasty_draft_ui() -> void:
	if not current_mode_id.begins_with("dynasty_"):
		return
	if is_instance_valid(dynasty_role_description):
		dynasty_role_description.text = DynastyRoleInfo.instructions(my_role, draft_slots.size())
	if is_instance_valid(dynasty_seat_label):
		var own_seat := NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 else 1
		dynasty_seat_label.text = "VỊ TRÍ CỦA BẠN: GHẾ %d" % own_seat
	var king_slot := _get_king_slot()
	var king_locked := bool(king_slot.get("isLocked", false))
	var phase_text := "VUA đang chọn tướng"
	if king_locked:
		phase_text = "Đang chờ những người khác chọn tướng" if my_role == "KING" else "Đang chờ bạn và những người khác chọn tướng"
	if is_instance_valid(dynasty_phase_label):
		dynasty_phase_label.text = "[center]%s[/center]" % DynastyRoleInfo.colorize(phase_text)
	if is_instance_valid(draft_status_lbl):
		draft_status_lbl.text = phase_text
		draft_status_lbl.add_theme_color_override("font_color", DynastyRoleInfo.get_color("KING") if not king_locked else COLOR_GOLD_ACCENT)
	if is_instance_valid(hero_wait_lbl):
		hero_wait_lbl.hide()
	if is_instance_valid(role_info_lbl):
		role_info_lbl.hide()
	if is_instance_valid(right_inspect_panel):
		right_inspect_panel.visible = _is_my_turn() or is_player_locked
	if is_instance_valid(king_hero_name_label):
		var hero = king_slot.get("chosenHero", {})
		if king_locked and hero is Dictionary and not hero.is_empty():
			king_hero_name_label.text = str(hero.get("name", ""))
			king_hero_name_label.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
			var king_hid := int(hero.get("id", 0))
			var king_skin_id := str(king_slot.get("skinId", king_slot.get("skin_id", "default"))).strip_edges()
			if king_skin_id.is_empty():
				king_skin_id = "default"
			if HeroDatabase and HeroDatabase.has_method("get_avatar_texture_for_skin"):
				king_hero_portrait.texture = HeroDatabase.get_avatar_texture_for_skin(hero.get("avatarPath", ""), king_hid, king_skin_id)
			elif HeroDatabase:
				king_hero_portrait.texture = HeroDatabase.get_avatar_texture(hero.get("avatarPath", ""))
			else:
				king_hero_portrait.texture = null
			if is_instance_valid(king_hero_skill_label):
				var hero_id := int(hero.get("id", 0))
				var skill_summary := HeroDatabase.get_skill_summary(hero_id) if HeroDatabase and hero_id > 0 else "Kỹ năng chưa có dữ liệu"
				var skill_details := HeroDatabase.get_skill_details(hero_id) if HeroDatabase and hero_id > 0 else ""
				king_hero_skill_label.text = "⚡ %s\n%s" % [skill_summary if not skill_summary.is_empty() else "Kỹ năng", skill_details if not skill_details.is_empty() else "Chưa có mô tả kỹ năng."]
		else:
			king_hero_name_label.text = "VUA chưa chọn tướng"
			king_hero_name_label.add_theme_color_override("font_color", DynastyRoleInfo.get_color("KING"))
			king_hero_portrait.texture = null
			if is_instance_valid(king_hero_skill_label):
				king_hero_skill_label.text = "Kỹ năng của Vua sẽ hiện sau khi Vua khóa tướng."

func _build_header() -> void:
	var header = PanelContainer.new()
	header.set_anchors_preset(PRESET_TOP_WIDE)
	header.offset_bottom = 44
	var h_style = StyleBoxFlat.new()
	h_style.bg_color = Color(0.035, 0.12, 0.085, 0.98)
	h_style.border_width_bottom = 1
	h_style.border_color = Color(0.85, 0.70, 0.25, 0.6)
	header.add_theme_stylebox_override("panel", h_style)
	add_child(header)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 14)
	margin.add_theme_constant_override("margin_right", 14)
	margin.add_theme_constant_override("margin_top", 4)
	margin.add_theme_constant_override("margin_bottom", 4)
	header.add_child(margin)

	var hbox = HBoxContainer.new()
	hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	margin.add_child(hbox)

	# Tiêu đề game
	var title = Label.new()
	title.text = "👑 ĐẠI VIỆT CHIẾN • CHỌN TƯỚNG 2v2 XẾP HẠNG"
	if current_mode_id == "boss_coop":
		title.text = "HỘ QUỐC CÔNG BOSS · CHỌN TƯỚNG"
	elif current_mode_id == "brawl_weekly":
		title.text = "LOẠN ĐẤU TUẦN · CHỌN TƯỚNG"
	elif current_mode_id.begins_with("dynasty_"):
		title.text = "👑 ĐẠI VIỆT CHIẾN • %d NGƯỜI" % draft_slots.size()
	title.custom_minimum_size = Vector2(440, 0)
	title.clip_text = true
	title.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	title.tooltip_text = title.text
	title.add_theme_font_size_override("font_size", 14)
	title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	hbox.add_child(title)

	var spacer1 = Control.new()
	spacer1.size_flags_horizontal = SIZE_FILL
	hbox.add_child(spacer1)

	# Trạng thái lượt chọn
	draft_status_lbl = Label.new()
	draft_status_lbl.text = "⏳ Đang chuẩn bị lượt chọn tướng 1..%d..." % draft_slots.size()
	draft_status_lbl.add_theme_font_size_override("font_size", 12)
	draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)
	draft_status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	draft_status_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	draft_status_lbl.clip_text = true
	draft_status_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	hbox.add_child(draft_status_lbl)

	var spacer2 = Control.new()
	spacer2.size_flags_horizontal = SIZE_FILL
	hbox.add_child(spacer2)

	# Đồng hồ đếm ngược lượt chọn
	var timer_box = PanelContainer.new()
	timer_box.custom_minimum_size = Vector2(96, 28)
	var tb_style = StyleBoxFlat.new()
	tb_style.bg_color = Color(0.10, 0.24, 0.17, 0.95)
	tb_style.border_width_left = 1
	tb_style.border_width_top = 1
	tb_style.border_width_right = 1
	tb_style.border_width_bottom = 1
	tb_style.border_color = COLOR_GOLD_PRIMARY
	tb_style.corner_radius_top_left = 6
	tb_style.corner_radius_top_right = 6
	tb_style.corner_radius_bottom_right = 6
	tb_style.corner_radius_bottom_left = 6
	timer_box.add_theme_stylebox_override("panel", tb_style)
	hbox.add_child(timer_box)

	var tb_hbox = HBoxContainer.new()
	tb_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	timer_box.add_child(tb_hbox)

	turn_timer_lbl = Label.new()
	turn_timer_lbl.text = "⏳ 40s"
	turn_timer_lbl.add_theme_font_size_override("font_size", 12)
	turn_timer_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	tb_hbox.add_child(turn_timer_lbl)

	var exit_spacer := Control.new()
	exit_spacer.custom_minimum_size = Vector2(10, 0)
	hbox.add_child(exit_spacer)

	# Nút Rời Phòng / Hủy (tách khỏi đồng hồ + xác nhận trước khi thoát)
	var exit_btn = Button.new()
	exit_btn.custom_minimum_size = Vector2(58, 28)
	exit_btn.text = "✕ Rời"
	exit_btn.tooltip_text = "Rời phòng chọn tướng"
	exit_btn.add_theme_font_size_override("font_size", 11)
	_style_cancel_small_btn(exit_btn)
	exit_btn.pressed.connect(_on_exit_pressed)
	hbox.add_child(exit_btn)

func _build_left_slots_column() -> Control:
	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)

	var title = Label.new()
	title.text = "⚔️ THỨ TỰ CHỌN (#1 → #%d):" % draft_slots.size()
	title.add_theme_font_size_override("font_size", 12)
	title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	col.add_child(title)

	left_slot_nodes.clear()
	for i in range(draft_slots.size()):
		var slot_data = draft_slots[i]
		var slot_panel = PanelContainer.new()
		slot_panel.custom_minimum_size = Vector2(0, 96 if draft_slots.size() <= 4 else 72)

		var sp_style = StyleBoxFlat.new()
		sp_style.bg_color = Color(0.06, 0.17, 0.12, 0.95)
		sp_style.border_width_left = 2
		sp_style.border_width_top = 2
		sp_style.border_width_right = 2
		sp_style.border_width_bottom = 2
		sp_style.border_color = COLOR_GOLD_ACCENT if str(slot_data.get("role", "")) == "KING" else COLOR_TEXT_MUTED
		sp_style.corner_radius_top_left = 6
		sp_style.corner_radius_top_right = 6
		sp_style.corner_radius_bottom_right = 6
		sp_style.corner_radius_bottom_left = 6
		slot_panel.add_theme_stylebox_override("panel", sp_style)
		col.add_child(slot_panel)

		var s_margin = MarginContainer.new()
		s_margin.add_theme_constant_override("margin_left", 6)
		s_margin.add_theme_constant_override("margin_right", 6)
		s_margin.add_theme_constant_override("margin_top", 5)
		s_margin.add_theme_constant_override("margin_bottom", 5)
		slot_panel.add_child(s_margin)

		var s_vbox = VBoxContainer.new()
		s_vbox.add_theme_constant_override("separation", 3)
		s_margin.add_child(s_vbox)

		# Row 1: Team tag + Seat + Player title
		var r1_hbox = HBoxContainer.new()
		s_vbox.add_child(r1_hbox)

		var team_lbl = Label.new()
		team_lbl.text = "VƯƠNG" if str(slot_data.get("role", "")) == "KING" else "?"
		team_lbl.add_theme_font_size_override("font_size", 11)
		team_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT if str(slot_data.get("role", "")) == "KING" else COLOR_TEXT_MUTED)
		team_lbl.visible = current_mode_id != "boss_coop"
		r1_hbox.add_child(team_lbl)

		var seat_lbl = Label.new()
		seat_lbl.text = _get_anonymous_slot_name(i)
		seat_lbl.add_theme_font_size_override("font_size", 11)
		seat_lbl.add_theme_color_override("font_color", Color(0.9, 0.95, 1.0, 1.0) if slot_data["isPlayer"] else Color.WHITE)
		seat_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
		seat_lbl.clip_text = true
		seat_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		r1_hbox.add_child(seat_lbl)

		# Row 2: Avatar + Hero Name + Status
		var r2_hbox = HBoxContainer.new()
		r2_hbox.add_theme_constant_override("separation", 6)
		s_vbox.add_child(r2_hbox)

		var av_panel = PanelContainer.new()
		av_panel.custom_minimum_size = Vector2(42, 54)
		var av_style = StyleBoxFlat.new()
		av_style.bg_color = Color(0, 0, 0, 0)
		av_style.corner_radius_top_left = 6
		av_style.corner_radius_top_right = 6
		av_style.corner_radius_bottom_right = 6
		av_style.corner_radius_bottom_left = 6
		av_panel.add_theme_stylebox_override("panel", av_style)
		av_panel.clip_contents = true

		var av_bg = TextureRect.new()
		av_bg.set_anchors_preset(Control.PRESET_FULL_RECT)
		av_bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		av_bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		av_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
		av_bg.texture = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
		av_panel.add_child(av_bg)

		var av_rect = TextureRect.new()
		av_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
		av_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		av_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		av_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var def_tex = HeroDatabase.get_avatar_texture("") if HeroDatabase else null
		if def_tex: av_rect.texture = def_tex
		av_rect.modulate = Color(1.0, 1.0, 1.0, 0.4)
		av_panel.add_child(av_rect)
		r2_hbox.add_child(av_panel)

		var info_v = VBoxContainer.new()
		info_v.size_flags_horizontal = SIZE_EXPAND_FILL
		info_v.alignment = BoxContainer.ALIGNMENT_CENTER
		r2_hbox.add_child(info_v)

		var hero_name_l = Label.new()
		hero_name_l.text = "Chưa chọn..."
		hero_name_l.clip_text = true
		hero_name_l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		hero_name_l.add_theme_font_size_override("font_size", 13)
		hero_name_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
		info_v.add_child(hero_name_l)

		var status_l = Label.new()
		status_l.text = "⏳ Chờ lượt..."
		status_l.clip_text = true
		status_l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		status_l.add_theme_font_size_override("font_size", 11)
		status_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		info_v.add_child(status_l)

		left_slot_nodes.append({
			"panel": slot_panel,
			"style": sp_style,
			"team": team_lbl,
			"player": seat_lbl,
			"avatar": av_rect,
			"bg": av_bg,
			"hero_name": hero_name_l,
			"status": status_l,
			"data": slot_data
		})

	return col

func _build_center_grid_column() -> Control:
	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)
	if current_mode_id.begins_with("dynasty_"):
		dynasty_phase_label = RichTextLabel.new()
		dynasty_phase_label.name = "DraftPhaseNotice"
		dynasty_phase_label.bbcode_enabled = true
		dynasty_phase_label.fit_content = true
		dynasty_phase_label.scroll_active = false
		dynasty_phase_label.add_theme_font_size_override("normal_font_size", 24)
		col.add_child(dynasty_phase_label)

	var count_str = str(available_heroes.size())
	draft_pool_title_lbl = Label.new()
	draft_pool_title_lbl.text = "🎴 DANH TƯỚNG KHẢ DỤNG (%s TƯỚNG) • Chạm thẻ để xem tuyệt kỹ:" % count_str
	draft_pool_title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	draft_pool_title_lbl.add_theme_font_size_override("font_size", 13)
	draft_pool_title_lbl.add_theme_color_override("font_color", Color(0.9, 0.95, 1.0, 0.95))
	col.add_child(draft_pool_title_lbl)

	hero_wait_lbl = Label.new()
	hero_wait_lbl.text = "⏳ Đang chờ Người chơi 1 chọn — Bạn có thể xem trước danh sách bên dưới"
	hero_wait_lbl.add_theme_font_size_override("font_size", 12)
	hero_wait_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	hero_wait_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hero_wait_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	hero_wait_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hero_wait_lbl.custom_minimum_size = Vector2(0, 28)
	hero_wait_lbl.visible = available_heroes.is_empty()
	col.add_child(hero_wait_lbl)

	# Thanh tìm kiếm & lọc Thế lực nhanh (Hồng Bàng / Thăng Long / Đông A)
	var filter_row := HBoxContainer.new()
	filter_row.add_theme_constant_override("separation", 6)
	col.add_child(filter_row)

	var search_edit := LineEdit.new()
	search_edit.placeholder_text = "Tìm tướng, kỹ năng, phe hoặc ID"
	search_edit.clear_button_enabled = true
	search_edit.size_flags_horizontal = SIZE_EXPAND_FILL
	search_edit.custom_minimum_size = Vector2(150, 28)
	search_edit.add_theme_font_size_override("font_size", 11)
	search_edit.text_changed.connect(func(q: String):
		draft_search_query = q
		_apply_hero_grid_filters()
	)
	filter_row.add_child(search_edit)

	draft_faction_buttons.clear()
	for fac_name in ["Tất cả", "Hồng Bàng", "Thăng Long", "Đông A"]:
		var fbtn := Button.new()
		fbtn.text = fac_name
		fbtn.custom_minimum_size = Vector2(68, 28)
		fbtn.add_theme_font_size_override("font_size", 11)
		var f_str: String = fac_name
		var _apply_pill_style := func(b: Button, active: bool) -> void:
			var sb := StyleBoxFlat.new()
			sb.bg_color = Color(0.18, 0.34, 0.52, 0.96) if active else Color(0.07, 0.19, 0.14, 0.96)
			sb.border_color = COLOR_GOLD_ACCENT if active else Color(0.32, 0.42, 0.58, 0.65)
			sb.set_border_width_all(1)
			sb.set_corner_radius_all(6)
			sb.content_margin_left = 8
			sb.content_margin_right = 8
			b.add_theme_stylebox_override("normal", sb)
			b.add_theme_stylebox_override("hover", sb)
			b.add_theme_stylebox_override("pressed", sb)
			b.add_theme_color_override("font_color", COLOR_GOLD_ACCENT if active else Color(0.84, 0.90, 0.98, 1.0))
		_apply_pill_style.call(fbtn, fac_name == draft_filter_faction)
		fbtn.pressed.connect(func():
			AudioManager.play_card_select()
			draft_filter_faction = f_str
			for k in draft_faction_buttons.keys():
				_apply_pill_style.call(draft_faction_buttons[k], k == draft_filter_faction)
			_apply_hero_grid_filters()
		)
		draft_faction_buttons[fac_name] = fbtn
		filter_row.add_child(fbtn)

	draft_empty_hint = Button.new()
	draft_empty_hint.text = "Không có tướng phù hợp · Xóa bộ lọc"
	draft_empty_hint.size_flags_horizontal = SIZE_SHRINK_CENTER
	draft_empty_hint.hide()
	draft_empty_hint.pressed.connect(func():
		search_edit.clear()
		draft_search_query = ""
		draft_faction_buttons["Tất cả"].pressed.emit()
		search_edit.grab_focus()
	)
	col.add_child(draft_empty_hint)

	var scroll = ScrollContainer.new()
	hero_grid_scroll = scroll
	scroll.size_flags_vertical = SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	col.add_child(scroll)

	var grid = GridContainer.new()
	grid.columns = 5
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	grid.size_flags_horizontal = SIZE_EXPAND_FILL
	scroll.add_child(grid)

	hero_card_nodes.clear()
	for hero in available_heroes:
		var card = _create_hero_grid_card(hero)
		grid.add_child(card)
		hero_card_nodes[hero["id"]] = card

	return col

func _input(event: InputEvent) -> void:
	var target: ScrollContainer
	if (event is InputEventScreenTouch or (event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT)) and event.pressed:
		for candidate in [hero_grid_scroll, _draft_skill_scroll]:
			if is_instance_valid(candidate) and candidate.is_visible_in_tree() and candidate.get_global_rect().has_point(event.position):
				target = candidate
				break
	if _scroll_gesture.update(event, target):
		get_viewport().set_input_as_handled()

func _create_hero_grid_card(hero: Dictionary) -> Control:
	var hid = int(hero.get("id", 1))
	var is_free = bool(hero.get("is_weekly_free", false))

	var card_btn = Button.new()
	card_btn.custom_minimum_size = Vector2(122, 158)
	card_btn.pivot_offset = Vector2(61, 79)
	card_btn.focus_mode = Control.FOCUS_NONE

	# Base Panel Style
	var base_style = StyleBoxFlat.new()
	base_style.bg_color = Color(0.06, 0.17, 0.12, 0.98)
	base_style.border_width_left = 1
	base_style.border_width_top = 1
	base_style.border_width_right = 1
	base_style.border_width_bottom = 1
	base_style.border_color = COLOR_GOLD_PRIMARY if is_free else Color(0.30, 0.65, 0.90, 0.85)
	base_style.corner_radius_top_left = 6
	base_style.corner_radius_top_right = 6
	base_style.corner_radius_bottom_right = 6
	base_style.corner_radius_bottom_left = 6
	var hover_style = base_style.duplicate() as StyleBoxFlat
	hover_style.border_width_left = 2
	hover_style.border_width_top = 2
	hover_style.border_width_right = 2
	hover_style.border_width_bottom = 2
	hover_style.border_color = COLOR_GOLD_ACCENT
	hover_style.shadow_color = Color(0.95, 0.75, 0.22, 0.35)
	hover_style.shadow_size = 5
	card_btn.add_theme_stylebox_override("normal", base_style)
	card_btn.add_theme_stylebox_override("hover", hover_style)
	card_btn.add_theme_stylebox_override("pressed", base_style)

	var margin = MarginContainer.new()
	margin.set_anchors_preset(PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 4)
	margin.add_theme_constant_override("margin_right", 4)
	margin.add_theme_constant_override("margin_top", 3)
	margin.add_theme_constant_override("margin_bottom", 3)
	margin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	card_btn.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 2)
	vbox.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.add_child(vbox)

	# 1. Top Bar: Tên tướng + Sen Máu
	var top_hbox = HBoxContainer.new()
	top_hbox.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vbox.add_child(top_hbox)

	var name_lbl = Label.new()
	name_lbl.text = hero.get("name", "")
	name_lbl.clip_text = true
	name_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	name_lbl.tooltip_text = name_lbl.text
	name_lbl.add_theme_font_size_override("font_size", 10)
	name_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	name_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	top_hbox.add_child(name_lbl)

	var lotus_hbox = HBoxContainer.new()
	lotus_hbox.add_theme_constant_override("separation", 1)
	top_hbox.add_child(lotus_hbox)

	var hid_card := int(hero.get("id", 0))
	var hp_stats: Dictionary = HeroDatabase.get_hero_hp_stats(hid_card) if (HeroDatabase and HeroDatabase.has_method("get_hero_hp_stats")) else {}
	var max_hp = int(hp_stats.get("max_hp", hero.get("maxHp", 4)))
	var start_hp = int(hp_stats.get("starting_hp", hero.get("starting_hp", hero.get("startingHp", max_hp))))
	var card_hero_lv = int(hp_stats.get("level", 1))
	var lotus_full_tex = load("res://assets/ui/lotus_full.png") if ResourceLoader.exists("res://assets/ui/lotus_full.png") else null
	var lotus_empty_tex = load("res://assets/ui/lotus_empty.png") if ResourceLoader.exists("res://assets/ui/lotus_empty.png") else null
	for i in range(max_hp):
		var l_rect = TextureRect.new()
		l_rect.custom_minimum_size = Vector2(9, 9)
		l_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		l_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		if i < start_hp:
			if lotus_full_tex: l_rect.texture = lotus_full_tex
		else:
			if lotus_empty_tex: l_rect.texture = lotus_empty_tex
			l_rect.modulate = Color(1, 1, 1, 0.75)
		lotus_hbox.add_child(l_rect)

	# 2. Avatar Container
	var av_container = Control.new()
	av_container.custom_minimum_size = Vector2(0, 88)
	av_container.size_flags_vertical = SIZE_EXPAND_FILL
	av_container.mouse_filter = Control.MOUSE_FILTER_IGNORE
	av_container.clip_contents = true
	vbox.add_child(av_container)

	var av_bg = TextureRect.new()
	av_bg.set_anchors_preset(PRESET_FULL_RECT)
	av_bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	av_bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	av_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	av_bg.texture = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
	av_container.add_child(av_bg)

	var av_rect = TextureRect.new()
	av_rect.set_anchors_preset(PRESET_FULL_RECT)
	av_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	av_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	av_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", "")) if HeroDatabase else null
	if tex: av_rect.texture = tex
	av_container.add_child(av_rect)

	# Huy hiệu Free Tuần (Góc trên trái avatar)
	if is_free:
		var free_badge = PanelContainer.new()
		free_badge.offset_left = 2
		free_badge.offset_top = 2
		free_badge.custom_minimum_size = Vector2(36, 14)
		var fb_s = StyleBoxFlat.new()
		fb_s.bg_color = Color(0.85, 0.65, 0.12, 0.95)
		fb_s.corner_radius_top_left = 3
		fb_s.corner_radius_top_right = 3
		fb_s.corner_radius_bottom_right = 3
		fb_s.corner_radius_bottom_left = 3
		free_badge.add_theme_stylebox_override("panel", fb_s)
		av_container.add_child(free_badge)

		var fb_lbl = Label.new()
		fb_lbl.text = "FREE"
		fb_lbl.add_theme_font_size_override("font_size", 9)
		fb_lbl.add_theme_color_override("font_color", Color(0.1, 0.05, 0.0, 1.0))
		fb_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		free_badge.add_child(fb_lbl)

	# Huy hiệu Level 2 (Góc trên phải avatar)
	if card_hero_lv >= 2:
		var lv_badge = PanelContainer.new()
		lv_badge.set_anchors_preset(Control.PRESET_TOP_RIGHT)
		lv_badge.grow_horizontal = Control.GROW_DIRECTION_BEGIN
		lv_badge.offset_left = -46
		lv_badge.offset_top = 2
		lv_badge.offset_right = -2
		var lb_s = StyleBoxFlat.new()
		lb_s.bg_color = Color(0.28, 0.14, 0.45, 0.94)
		lb_s.border_color = Color(1.0, 0.85, 0.30, 0.95)
		lb_s.border_width_left = 1
		lb_s.border_width_top = 1
		lb_s.border_width_right = 1
		lb_s.border_width_bottom = 1
		lb_s.corner_radius_top_left = 4
		lb_s.corner_radius_top_right = 4
		lb_s.corner_radius_bottom_right = 4
		lb_s.corner_radius_bottom_left = 4
		lb_s.content_margin_left = 4
		lb_s.content_margin_right = 4
		lv_badge.add_theme_stylebox_override("panel", lb_s)
		av_container.add_child(lv_badge)

		var lb_lbl = Label.new()
		lb_lbl.text = "★Lv.2"
		lb_lbl.add_theme_font_size_override("font_size", 9)
		lb_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.45, 1.0))
		lb_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lv_badge.add_child(lb_lbl)

	# 3. Bottom Bar: Thế Lực + Kỹ Năng trên thanh riêng
	var fac_lbl = Label.new()
	var fac_code = hero.get("faction", "")
	fac_lbl.text = "🏛️ %s" % fac_code
	fac_lbl.clip_text = true
	fac_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	fac_lbl.add_theme_font_size_override("font_size", 10)
	if HeroDatabase:
		fac_lbl.add_theme_color_override("font_color", HeroDatabase.get_faction_color(fac_code))
	else:
		fac_lbl.add_theme_color_override("font_color", Color(0.7, 0.85, 1.0, 0.9))
	vbox.add_child(fac_lbl)

	var skill_bar = PanelContainer.new()
	skill_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sb_s = StyleBoxFlat.new()
	sb_s.bg_color = Color(0.08, 0.22, 0.15, 0.95)
	sb_s.corner_radius_top_left = 3
	sb_s.corner_radius_top_right = 3
	sb_s.corner_radius_bottom_right = 3
	sb_s.corner_radius_bottom_left = 3
	skill_bar.add_theme_stylebox_override("panel", sb_s)
	vbox.add_child(skill_bar)

	var skill_lbl = Label.new()
	skill_lbl.text = "⚡ %s" % HeroDatabase.get_skill_summary(int(hero.get("id", 0)))
	skill_lbl.clip_text = true
	skill_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	skill_lbl.tooltip_text = skill_lbl.text
	skill_lbl.add_theme_font_size_override("font_size", 10)
	skill_lbl.add_theme_color_override("font_color", Color(0.4, 0.92, 1.0, 1.0))
	skill_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	skill_bar.add_child(skill_lbl)

	# Sự kiện bấm chọn soi tướng
	card_btn.pressed.connect(func():
		if _scroll_gesture.dragging or (Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180):
			return
		AudioManager.play_card_select()
		var tween = card_btn.create_tween()
		tween.tween_property(card_btn, "scale", Vector2(1.04, 1.04), 0.08)
		tween.tween_property(card_btn, "scale", Vector2.ONE, 0.12)
		_inspect_hero(hero)
	)
	card_btn.mouse_entered.connect(func():
		card_btn.create_tween().tween_property(card_btn, "scale", Vector2(1.025, 1.025), 0.12)
	)
	card_btn.mouse_exited.connect(func():
		card_btn.create_tween().tween_property(card_btn, "scale", Vector2.ONE, 0.12)
	)

	return card_btn

func _build_right_inspect_column() -> Control:
	var panel = PanelContainer.new()
	var p_style = StyleBoxFlat.new()
	p_style.bg_color = COLOR_PANEL_BG
	p_style.border_width_left = 2
	p_style.border_width_top = 2
	p_style.border_width_right = 2
	p_style.border_width_bottom = 2
	p_style.border_color = COLOR_GOLD_PRIMARY
	p_style.corner_radius_top_left = 8
	p_style.corner_radius_top_right = 8
	p_style.corner_radius_bottom_right = 8
	p_style.corner_radius_bottom_left = 8
	panel.add_theme_stylebox_override("panel", p_style)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 10)
	margin.add_theme_constant_override("margin_right", 10)
	margin.add_theme_constant_override("margin_top", 10)
	margin.add_theme_constant_override("margin_bottom", 10)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 6)
	margin.add_child(vbox)

	# 1. Tên tướng lớn
	inspect_title_lbl = Label.new()
	inspect_title_lbl.text = "LÝ THƯỜNG KIỆT"
	inspect_title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	inspect_title_lbl.add_theme_font_size_override("font_size", 16)
	inspect_title_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	inspect_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vbox.add_child(inspect_title_lbl)

	# 2. Phụ đề thế lực & tag
	inspect_sub_lbl = Label.new()
	inspect_sub_lbl.text = "Thế Lực: Thời Lý • Máu: 4 đóa sen [ĐÃ SỞ HỮU]"
	inspect_sub_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	inspect_sub_lbl.add_theme_font_size_override("font_size", 11)
	inspect_sub_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	inspect_sub_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vbox.add_child(inspect_sub_lbl)

	# 3. Avatar lớn
	var av_center = CenterContainer.new()
	vbox.add_child(av_center)

	var av_frame = PanelContainer.new()
	av_frame.custom_minimum_size = Vector2(96, 124)
	av_frame.clip_contents = true
	var af_s = StyleBoxFlat.new()
	af_s.bg_color = Color(0.02, 0.10, 0.07, 0.96)
	af_s.border_width_left = 2
	af_s.border_width_top = 2
	af_s.border_width_right = 2
	af_s.border_width_bottom = 2
	af_s.border_color = COLOR_GOLD_PRIMARY
	af_s.corner_radius_top_left = 6
	af_s.corner_radius_top_right = 6
	af_s.corner_radius_bottom_right = 6
	af_s.corner_radius_bottom_left = 6
	av_frame.add_theme_stylebox_override("panel", af_s)
	av_center.add_child(av_frame)

	var inspect_bg = TextureRect.new()
	inspect_bg.set_anchors_preset(PRESET_FULL_RECT)
	inspect_bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	inspect_bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	inspect_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inspect_bg.texture = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
	av_frame.add_child(inspect_bg)

	inspect_avatar_rect = TextureRect.new()
	inspect_avatar_rect.set_anchors_preset(PRESET_FULL_RECT)
	inspect_avatar_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	inspect_avatar_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	av_frame.add_child(inspect_avatar_rect)

	# 4. Hàng Sen Máu Lớn
	inspect_lotus_container = HBoxContainer.new()
	inspect_lotus_container.alignment = BoxContainer.ALIGNMENT_CENTER
	inspect_lotus_container.add_theme_constant_override("separation", 4)
	vbox.add_child(inspect_lotus_container)

	# 5. Khung Tuyệt Kỹ
	var skill_panel = PanelContainer.new()
	skill_panel.size_flags_vertical = SIZE_EXPAND_FILL
	var sp_s = StyleBoxFlat.new()
	sp_s.bg_color = Color(0.035, 0.13, 0.09, 0.95)
	sp_s.border_width_left = 1
	sp_s.border_width_top = 1
	sp_s.border_width_right = 1
	sp_s.border_width_bottom = 1
	sp_s.border_color = Color(0.2, 0.35, 0.55, 0.8)
	sp_s.corner_radius_top_left = 6
	sp_s.corner_radius_top_right = 6
	sp_s.corner_radius_bottom_right = 6
	sp_s.corner_radius_bottom_left = 6
	skill_panel.add_theme_stylebox_override("panel", sp_s)
	vbox.add_child(skill_panel)

	role_info_lbl = Label.new()
	role_info_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	role_info_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	role_info_lbl.add_theme_font_size_override("font_size", 13)
	role_info_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	role_info_lbl.text = ""
	vbox.add_child(role_info_lbl)

	var sp_margin = MarginContainer.new()
	sp_margin.add_theme_constant_override("margin_left", 10)
	sp_margin.add_theme_constant_override("margin_right", 10)
	sp_margin.add_theme_constant_override("margin_top", 8)
	sp_margin.add_theme_constant_override("margin_bottom", 8)
	skill_panel.add_child(sp_margin)

	var sp_vbox = VBoxContainer.new()
	sp_vbox.add_theme_constant_override("separation", 6)
	sp_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
	var skill_scroll = ScrollContainer.new()
	_draft_skill_scroll = skill_scroll
	skill_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	skill_scroll.size_flags_vertical = SIZE_EXPAND_FILL
	skill_scroll.add_child(sp_vbox)
	sp_margin.add_child(skill_scroll)

	inspect_skill_title_lbl = Label.new()
	inspect_skill_title_lbl.text = "⚡ TUYỆT KỸ: [TIẾN THOÁI]"
	inspect_skill_title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	inspect_skill_title_lbl.add_theme_font_size_override("font_size", 13)
	inspect_skill_title_lbl.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY)
	sp_vbox.add_child(inspect_skill_title_lbl)

	inspect_skill_desc_lbl = RichTextLabel.new()
	inspect_skill_desc_lbl.bbcode_enabled = true
	inspect_skill_desc_lbl.fit_content = true
	inspect_skill_desc_lbl.scroll_active = false
	inspect_skill_desc_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inspect_skill_desc_lbl.add_theme_font_size_override("normal_font_size", 11)
	inspect_skill_desc_lbl.add_theme_font_size_override("bold_font_size", 11)
	inspect_skill_desc_lbl.add_theme_color_override("default_color", Color(0.92, 0.95, 1.0, 0.95))
	inspect_skill_desc_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	inspect_skill_desc_lbl.size_flags_vertical = SIZE_EXPAND_FILL
	var details_toggle := Button.new()
	details_toggle.text = "Chi tiết kỹ năng"
	details_toggle.custom_minimum_size = Vector2(0, 24)
	details_toggle.focus_mode = Control.FOCUS_NONE
	details_toggle.add_theme_font_size_override("font_size", 11)
	var dt_sb := StyleBoxFlat.new()
	dt_sb.bg_color = Color(0.08, 0.21, 0.15, 0.96)
	dt_sb.border_color = Color(0.55, 0.65, 0.80, 0.45)
	dt_sb.set_border_width_all(1)
	dt_sb.set_corner_radius_all(5)
	dt_sb.content_margin_top = 2
	dt_sb.content_margin_bottom = 2
	details_toggle.add_theme_stylebox_override("normal", dt_sb)
	details_toggle.add_theme_stylebox_override("hover", dt_sb)
	details_toggle.add_theme_stylebox_override("pressed", dt_sb)
	details_toggle.add_theme_color_override("font_color", Color(0.86, 0.90, 0.98, 0.95))
	details_toggle.toggle_mode = true
	details_toggle.button_pressed = get_viewport_rect().size.x >= 1200
	inspect_skill_desc_lbl.visible = details_toggle.button_pressed
	details_toggle.toggled.connect(inspect_skill_desc_lbl.set_visible)
	sp_vbox.add_child(details_toggle)
	sp_vbox.add_child(inspect_skill_desc_lbl)

	# 6. Nút Khóa Tướng Lớn
	lock_in_btn = Button.new()
	lock_in_btn.custom_minimum_size = Vector2(0, 38)
	lock_in_btn.focus_mode = Control.FOCUS_ALL
	lock_in_btn.mouse_filter = Control.MOUSE_FILTER_STOP
	lock_in_btn.text = "👑 XÁC NHẬN CHỌN TƯỚNG"
	lock_in_btn.add_theme_font_size_override("font_size", 13)
	lock_in_btn.add_theme_color_override("font_color", Color.WHITE)
	lock_in_btn.add_theme_color_override("font_hover_color", Color(1.0, 1.0, 0.9, 1.0))
	lock_in_btn.add_theme_color_override("font_pressed_color", Color(0.9, 0.85, 0.7, 1.0))
	lock_in_btn.add_theme_color_override("font_disabled_color", Color(0.6, 0.65, 0.7, 0.8))
	_style_gold_confirm_btn(lock_in_btn)
	vbox.add_child(lock_in_btn)

	lock_in_btn.pressed.connect(_on_confirm_pick_pressed)

	return panel

func _set_lock_in_text(txt: String) -> void:
	if lock_in_btn and is_instance_valid(lock_in_btn):
		lock_in_btn.text = txt

func _inspect_hero(hero: Dictionary) -> void:
	if not (hero is Dictionary) or hero.is_empty():
		return
	inspecting_hero = hero

	var hid = int(hero.get("id", 1))
	var hname = hero.get("name", "")
	var is_free = bool(hero.get("is_weekly_free", false))
	var tag = "[⭐ FREE TUẦN]" if is_free else "[ĐÃ SỞ HỮU]"

	var fac = hero.get("faction", "")
	var hp_stats: Dictionary = HeroDatabase.get_hero_hp_stats(hid) if (HeroDatabase and HeroDatabase.has_method("get_hero_hp_stats")) else {}
	var inspect_lv := int(hp_stats.get("level", 1))
	var inspect_max_hp = int(hp_stats.get("max_hp", hero.get("maxHp", 4)))
	var inspect_start_hp = int(hp_stats.get("starting_hp", hero.get("starting_hp", hero.get("startingHp", inspect_max_hp))))
	inspect_title_lbl.text = ("%s  ★ LV.2" % hname.to_upper()) if inspect_lv >= 2 else hname.to_upper()
	var inspect_hp_str = "%d/%d" % [inspect_start_hp, inspect_max_hp] if inspect_start_hp < inspect_max_hp else "%d" % inspect_max_hp
	var lv_note := " • ★Lv.2 (lượt đầu +1 lá, giới hạn giữ bài +1)" if inspect_lv >= 2 else ""
	inspect_sub_lbl.text = "Thế Lực: %s • Máu: %s đóa sen %s%s" % [fac, inspect_hp_str, tag, lv_note]

	var tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", "")) if HeroDatabase else null
	if tex: inspect_avatar_rect.texture = tex

	# Cập nhật sen máu inspect
	for child in inspect_lotus_container.get_children():
		child.queue_free()

	var max_hp = inspect_max_hp
	var start_hp = inspect_start_hp
	var lotus_full_tex = load("res://assets/ui/lotus_full.png") if ResourceLoader.exists("res://assets/ui/lotus_full.png") else null
	var lotus_empty_tex = load("res://assets/ui/lotus_empty.png") if ResourceLoader.exists("res://assets/ui/lotus_empty.png") else null
	for i in range(max_hp):
		var l_rect = TextureRect.new()
		l_rect.custom_minimum_size = Vector2(18, 18)
		l_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		l_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		if i < start_hp:
			if lotus_full_tex: l_rect.texture = lotus_full_tex
		else:
			if lotus_empty_tex: l_rect.texture = lotus_empty_tex
			l_rect.modulate = Color(1, 1, 1, 0.75)
		inspect_lotus_container.add_child(l_rect)

	inspect_skill_title_lbl.text = "⚡ TUYỆT KỸ: [%s]" % HeroDatabase.get_skill_summary(int(hero.get("id", 0))).to_upper()
	inspect_skill_desc_lbl.text = _format_skill_bbcode(HeroDatabase.get_skill_details(int(hero.get("id", 0))))
	if hname == "Cao Lỗ":
		inspect_skill_desc_lbl.text = "[b]Dùng lá đen như Nỏ Thần Kim Quy.[/b]\n\n" + inspect_skill_desc_lbl.text

	if _draft_joined and _server_state_received and _is_my_turn() and not is_player_locked and NetworkClient.is_connected_to_server:
		NetworkClient.send_hover_hero(hid, hname)

	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	if _is_my_turn():
		for node in left_slot_nodes:
			if int(node.get("data", {}).get("seatNumber", 0)) == my_seat_num:
				var av: TextureRect = node["avatar"]
				var hname_l: Label = node["hero_name"]
				var status_l: Label = node["status"]
				var slot_data = node["data"]
				if not bool(slot_data.get("isLocked", false)):
					var preview_tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", "")) if HeroDatabase else null
					if preview_tex: av.texture = preview_tex
					av.modulate = Color.WHITE
					hname_l.text = hname
					hname_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
					status_l.text = "⏳ Đang chọn..."
					status_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
				break

	_update_lock_in_button_state()

func _is_my_turn() -> bool:
	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	if current_mode_id.begins_with("dynasty_"):
		var king_slot := _get_king_slot()
		var own_idx := _find_draft_slot_index(my_seat_num)
		if king_slot.is_empty() or own_idx < 0 or bool(draft_slots[own_idx].get("isLocked", false)):
			return false
		return my_role == "KING" if not bool(king_slot.get("isLocked", false)) else true
	# Vương Triều: sau khi Quân Vương khóa, mỗi ghế còn lại được chọn độc lập.
	if current_mode_id.begins_with("dynasty_") and draft_slots.size() > 4 and bool(draft_slots[0].get("isLocked", false)):
		var own_idx := _find_draft_slot_index(my_seat_num)
		if own_idx >= 0:
			return not bool(draft_slots[own_idx].get("isLocked", false))
	if current_mode_id in ["2v2", "brawl_weekly","boss_coop"]:
		return active_pick_seats.has(my_seat_num) and not is_player_locked
	if current_picker_index >= 0 and current_picker_index < draft_slots.size():
		var slot = draft_slots[current_picker_index]
		var s_num = int(slot.get("seatNumber", slot.get("seat", current_picker_index + 1)))
		return bool(slot.get("isPlayer", false)) or s_num == my_seat_num
	return false

func _update_lock_in_button_state() -> void:
	if not is_draft_active:
		lock_in_btn.disabled = true
		_set_lock_in_text("⚔️ TRẬN ĐẤU SẴN SÀNG")
		return
	if _pending_pick_hero_id > 0:
		lock_in_btn.disabled = true
		_set_lock_in_text("⏳ ĐANG CHỜ MÁY CHỦ XÁC NHẬN...")
		return
	if is_network_mode and (not NetworkClient.is_connected_to_server or not _draft_joined or not _server_state_received):
		lock_in_btn.disabled = true
		_set_lock_in_text("⏳ ĐANG ĐỒNG BỘ PHÒNG...")
		return

	if _is_my_turn():
		if is_player_locked:
			lock_in_btn.disabled = true
			_set_lock_in_text("✅ BẠN ĐÃ KHÓA TƯỚNG")
		else:
			var hid = int(inspecting_hero.get("id", 0))
			if hid <= 0:
				lock_in_btn.disabled = true
				_set_lock_in_text("Chọn tướng để xem trước")
			elif hid in selected_hero_ids:
				lock_in_btn.disabled = true
				_set_lock_in_text("⚠️ TƯỚNG NÀY ĐÃ ĐƯỢC CHỌN")
			else:
				lock_in_btn.disabled = false
				_set_lock_in_text("Khóa %s" % inspecting_hero.name)
	else:
		lock_in_btn.disabled = true
		if is_player_locked:
			_set_lock_in_text("✅ ĐÃ KHÓA (Đang chờ người khác chọn tướng...)")
		else:
			_set_lock_in_text("⏳ Đang chờ người khác chọn tướng...")

# --- Luồng Chọn Tướng Theo Lượt (Turn-based Draft Sequence chuẩn Unity) ---
func _show_no_server_modal(message: String = "", title_text := "⚠️ KHÔNG TÌM THẤY MÁY CHỦ TRẬN ĐẤU") -> void:
	is_draft_active = false
	var dim = ColorRect.new()
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.color = Color(0.0, 0.0, 0.0, 0.88)
	add_child(dim)

	var center = CenterContainer.new()
	center.set_anchors_preset(PRESET_FULL_RECT)
	dim.add_child(center)

	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(480, 240)
	var style = StyleBoxFlat.new()
	style.bg_color = Color(0.07, 0.18, 0.14, 0.98)
	style.border_width_left = 2
	style.border_width_top = 2
	style.border_width_right = 2
	style.border_width_bottom = 2
	style.border_color = Color(0.95, 0.35, 0.35, 0.9)
	style.corner_radius_top_left = 12
	style.corner_radius_top_right = 12
	style.corner_radius_bottom_left = 12
	style.corner_radius_bottom_right = 12
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 20)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 16)
	margin.add_child(vbox)

	var title_lbl = Label.new()
	title_lbl.text = title_text
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 16)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.4, 0.4))
	vbox.add_child(title_lbl)

	var desc_lbl = Label.new()
	desc_lbl.text = message if message != "" else "Không thể kết nối đến Máy Chủ Render Cloud.\nTrận đấu không thể tiếp tục khi không có máy chủ."
	desc_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc_lbl.add_theme_font_size_override("font_size", 13)
	desc_lbl.add_theme_color_override("font_color", Color(0.8, 0.85, 0.9))
	vbox.add_child(desc_lbl)

	var btn = Button.new()
	btn.text = "↩️ QUAY VỀ SẢNH CHÍNH"
	btn.custom_minimum_size = Vector2(200, 44)
	btn.size_flags_horizontal = SIZE_SHRINK_CENTER
	var btn_style = StyleBoxFlat.new()
	btn_style.bg_color = Color(0.2, 0.25, 0.35, 1.0)
	btn_style.corner_radius_top_left = 8
	btn_style.corner_radius_top_right = 8
	btn_style.corner_radius_bottom_left = 8
	btn_style.corner_radius_bottom_right = 8
	btn.add_theme_stylebox_override("normal", btn_style)
	btn.pressed.connect(func():
		if NetworkClient:
			NetworkClient.room_id = ""
		get_tree().change_scene_to_file("res://scenes/home.tscn")
	)
	vbox.add_child(btn)

var _server_state_received: bool = false

# --- Luồng Chọn Tướng Theo Lượt (chỉ qua Render Cloud) ---
func _start_draft_sequence() -> void:
	if not is_draft_active or _server_state_received:
		return
	if not is_network_mode:
		_show_no_server_modal("Chưa kết nối được Render Cloud. Không thể bắt đầu chọn tướng khi thiếu máy chủ online.")
		return
	# Keep the local eligible pool visible while the authoritative snapshot arrives.
	# The server still validates every lock-in against its candidateHeroIds.
	draft_status_lbl.text = "⚡ Đang đồng bộ tiến trình chọn tướng từ Render Cloud..."
	draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)

func _start_network_draft_watchdog() -> void:
	var peer := NetworkClient.socket
	await get_tree().create_timer(10.0).timeout
	if not is_draft_active or _server_state_received or NetworkClient.socket != peer or not NetworkClient.is_connected_to_server:
		return
	if _draft_joined and not _draft_snapshot_retry_sent:
		_draft_snapshot_retry_sent = true
		_on_network_connected_for_draft(true)
	else:
		# A fresh socket restarts the join even if its acknowledgement was lost.
		peer.close()

func _run_local_draft_loop() -> void:
	print("[HeroSelect] ⚙️ Đang chạy chọn tướng chế độ Cục Bộ (Local Draft 2v2)...")
	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1

	if current_mode_id in ["2v2", "brawl_weekly","boss_coop"] and draft_slots.size() >= 4:
		for slot_idx in range(4):
			if not is_draft_active:
				return
			draft_round = 1 if slot_idx < 2 else 2
			if slot_idx == 0 or slot_idx == 2:
				_setup_local_disjoint_hero_pools(draft_round)
			var active_slot: Dictionary = draft_slots[slot_idx]
			active_pick_seats.clear()
			active_pick_seats.append(int(active_slot["seatNumber"]))
			turn_timer = 40.0

			var player_in_this_round = int(active_slot["seatNumber"]) == my_seat_num
			if player_in_this_round:
				var c_heroes = active_slot.get("candidateHeroes", [])
				if not c_heroes.is_empty():
					_rebuild_hero_grid(c_heroes)

			_highlight_active_picker()
			_update_lock_in_button_state()

			if player_in_this_round:
				draft_status_lbl.text = "👑 ĐẾN LƯỢT BẠN CHỌN TƯỚNG! (Bạn có 40 giây)"
				draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
			else:
				draft_status_lbl.text = "⏳ Đang chờ người khác chọn tướng..."
				draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)

			while turn_timer > 0.0 and is_draft_active:
				if bool(active_slot.get("isLocked", false)):
					break

				turn_timer = maxf(0.0, turn_timer - 0.5)
				turn_timer_lbl.text = "⏳ %ds" % maxi(0, int(ceilf(turn_timer)))

				if not bool(active_slot.get("isLocked", false)):
					# A remote human seat may not have joined this client yet; only an
					# explicit AI flag is allowed to trigger an automatic pick.
					var is_bot = bool(active_slot.get("isAI", false))
					if is_bot and turn_timer <= 38.5:
						_lock_hero_for_slot(active_slot, _choose_bot_hero(active_slot))

				await get_tree().create_timer(0.5).timeout

			if not bool(active_slot.get("isLocked", false)):
				_lock_hero_for_slot(active_slot, _choose_bot_hero(active_slot))

			await get_tree().create_timer(0.5).timeout
	else:
		var pick_order: Array[int] = []
		if current_mode_id.begins_with("dynasty_"):
			var king_idx := -1
			for i in range(draft_slots.size()):
				if draft_slots[i].get("role", "") == "KING":
					king_idx = i
					break
			if king_idx < 0 and not draft_slots.is_empty():
				king_idx = 0
			if king_idx >= 0:
				pick_order.append(king_idx)
			for i in range(draft_slots.size()):
				if i != king_idx and bool(draft_slots[i].get("isPlayer", false)) and not bool(draft_slots[i].get("isAI", false)):
					pick_order.append(i)
			for i in range(draft_slots.size()):
				if not pick_order.has(i):
					pick_order.append(i)
		else:
			for i in range(draft_slots.size()):
				pick_order.append(i)

		for slot_idx in pick_order:
			if not is_draft_active:
				return
			current_picker_index = slot_idx
			var slot = draft_slots[slot_idx]
			turn_timer = 40.0
			_highlight_active_picker(slot_idx)
			_update_lock_in_button_state()
			var is_player = bool(slot.get("isPlayer", false))
			if is_player:
				draft_status_lbl.text = "👑 ĐẾN LƯỢT BẠN CHỌN TƯỚNG! (Bạn có 40 giây)"
				draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
			else:
				draft_status_lbl.text = "⏳ Đang chờ người khác chọn tướng..."
				draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)

			while not bool(slot.get("isLocked", false)) and turn_timer > 0.0 and is_draft_active:
				turn_timer = maxf(0.0, turn_timer - 0.5)
				turn_timer_lbl.text = "⏳ %ds" % maxi(0, int(ceilf(turn_timer)))
				if bool(slot.get("isAI", false)) and turn_timer <= 38.5:
					var bot_pick = _choose_bot_hero(slot)
					_lock_hero_for_slot(slot, bot_pick)
					break
				await get_tree().create_timer(0.5).timeout

			if not bool(slot.get("isLocked", false)) and is_draft_active:
				var fallback = _get_first_available_candidate()
				_lock_hero_for_slot(slot, fallback)
			await get_tree().create_timer(0.5).timeout

	# Đếm ngược 3 giây vào trận
	AudioManager.play_victory()
	for c in range(3, 0, -1):
		if not is_draft_active:
			break
		draft_status_lbl.text = "⚔️ CẢ %d CHIẾN TƯỚNG ĐÃ SẴN SÀNG! VÀO TRẬN SAU %ds..." % [draft_slots.size(), c]
		draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
		turn_timer_lbl.text = "⚔️ %ds" % c
		await get_tree().create_timer(1.0).timeout

	_on_draft_completed()

func _highlight_active_picker(idx: int = -1) -> void:
	for i in range(left_slot_nodes.size()):
		var node = left_slot_nodes[i]
		var sp_style: StyleBoxFlat = node["style"]
		var status_l: Label = node["status"]
		var slot_data = node["data"]
		var s_num = int(slot_data.get("seatNumber", i + 1))
		var is_current = active_pick_seats.has(s_num) if current_mode_id in ["2v2", "brawl_weekly","boss_coop"] else (i == idx)

		if slot_data.get("isLocked", false):
			sp_style.border_color = COLOR_GOLD_ACCENT if str(slot_data.get("role", "")) == "KING" else COLOR_TEXT_MUTED
			sp_style.bg_color = Color(0.06, 0.10, 0.16, 0.95)
			status_l.text = "✅ ĐÃ KHÓA"
			status_l.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
		elif is_current:
			sp_style.border_color = Color(1.0, 0.95, 0.4, 1.0)
			sp_style.bg_color = Color(0.12, 0.18, 0.32, 0.98)
			status_l.text = "⏳ Đang chọn..."
			status_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
		else:
			sp_style.border_color = Color(0.2, 0.28, 0.4, 0.6)
			sp_style.bg_color = Color(0.04, 0.06, 0.10, 0.9)
			status_l.text = "Chờ lượt..."
			status_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)

func _lock_hero_for_slot(slot: Dictionary, hero: Dictionary) -> void:
	var hid = int(hero.get("id", 1))
	var hname = str(hero.get("name", ""))
	slot["chosenHero"] = hero
	slot["heroId"] = hid
	slot["heroName"] = hname
	var slot_lv := int(slot.get("heroLevel", 0))
	if slot_lv <= 0:
		slot_lv = HeroDatabase.get_hero_level(hid) if (bool(slot.get("isPlayer", false)) and HeroDatabase and HeroDatabase.has_method("get_hero_level")) else 1
	slot["heroLevel"] = slot_lv
	var slot_skin_id := str(slot.get("skinId", slot.get("skin_id", ""))).strip_edges()
	if slot_skin_id.is_empty():
		slot_skin_id = HeroDatabase.get_equipped_skin_id(hid) if (bool(slot.get("isPlayer", false)) and HeroDatabase and HeroDatabase.has_method("get_equipped_skin_id")) else "default"
	slot["skinId"] = slot_skin_id
	if not slot.has("maxHp") and HeroDatabase and HeroDatabase.has_method("get_hero_hp_stats"):
		var hp_st: Dictionary = HeroDatabase.get_hero_hp_stats(hid, slot_lv)
		var slot_max := int(hp_st.get("max_hp", int(hero.get("maxHp", 4)))) + (1 if str(slot.get("role", "")) == "KING" else 0)
		var base_start := int(hp_st.get("base_starting_hp", int(hero.get("startingHp", 4))))
		var base_max := int(hp_st.get("base_max_hp", int(hero.get("maxHp", 4))))
		var slot_start := int(hp_st.get("starting_hp", slot_max)) if base_start < base_max else slot_max
		slot["maxHp"] = slot_max
		slot["startingHp"] = slot_start
		slot["hp"] = slot_start
	slot["isLocked"] = true

	if slot.get("isPlayer", false):
		is_player_locked = true
		_inspect_hero(hero)

	if not hid in selected_hero_ids:
		selected_hero_ids.append(hid)

	if hero_card_nodes.has(hid):
		if not bool(slot.get("isPlayer", false)):
			hero_card_nodes[hid].visible = false
			hero_card_nodes[hid].mouse_filter = Control.MOUSE_FILTER_IGNORE

	var cur_inspect_id = int(inspecting_hero.get("id", 0)) if inspecting_hero is Dictionary else 0
	if cur_inspect_id == hid and not is_player_locked:
		var next_cand = _get_first_available_candidate()
		if not next_cand.is_empty():
			_inspect_hero(next_cand)

	if not _can_reveal_draft_hero(slot):
		return

	AudioManager.play_card_select()

	# Cập nhật slot visual bên trái
	for node in left_slot_nodes:
		if node["data"]["seatNumber"] == slot["seatNumber"]:
			var av: TextureRect = node["avatar"]
			var hname_l: Label = node["hero_name"]
			var status_l: Label = node["status"]

			var tex: Texture2D = null
			if HeroDatabase:
				if HeroDatabase.has_method("get_avatar_texture_for_skin"):
					tex = HeroDatabase.get_avatar_texture_for_skin(hero.get("avatarPath", ""), hid, slot_skin_id)
				else:
					tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", ""))
			if tex: av.texture = tex
			if current_mode_id == "boss_coop" and int(slot.get("seatNumber",0)) == 4: av.texture = preload("res://assets/ui/thu_linh_son_tac.png")
			av.modulate = Color.WHITE

			hname_l.text = hero.get("name", "")
			hname_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)

			status_l.text = "✅ ĐÃ KHÓA"
			status_l.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))

	# Làm mờ thẻ tướng đã chọn trong grid
	if hero_card_nodes.has(hid):
		var card = hero_card_nodes[hid]
		card.modulate = Color(0.4, 0.4, 0.4, 0.8)

	_update_lock_in_button_state()

func _choose_bot_hero(slot: Dictionary = {}) -> Dictionary:
	var candidate_ids: Array = slot.get("candidateHeroIds", [])
	var pool: Array[Dictionary] = []
	if not candidate_ids.is_empty():
		for cid in candidate_ids:
			var hid = int(cid)
			if not hid in selected_hero_ids and hid >= 1 and hid <= 50:
				var h = HeroDatabase.get_hero(hid) if HeroDatabase else {}
				if not h.is_empty():
					pool.append(h)
	if pool.is_empty():
		var all_pool = available_heroes.duplicate()
		for h in all_pool:
			var hid = int(h.get("id", 0))
			if not hid in selected_hero_ids and hid >= 1 and hid <= 50:
				pool.append(h)
	if pool.is_empty() and HeroDatabase:
		for h in HeroDatabase.all_heroes:
			var hid = int(h.get("id", 0))
			if hid >= 1 and hid <= 50 and not hid in selected_hero_ids:
				pool.append(h)
	if not pool.is_empty():
		pool.shuffle()
		return pool[0]
	return HeroDatabase.get_hero(randi_range(1, 50)) if HeroDatabase else {}

func _get_first_available_candidate() -> Dictionary:
	var is_user_admin := AuthManager != null and AuthManager.is_admin()
	for h in available_heroes:
		var hid = int(h.get("id", 0))
		if not hid in selected_hero_ids and hid >= 1 and (is_user_admin or hid <= 50):
			return h
	if HeroDatabase:
		for h in HeroDatabase.all_heroes:
			var hid = int(h.get("id", 0))
			if not is_user_admin and (hid < 1 or hid > 50):
				continue
			if not hid in selected_hero_ids:
				return h
	var fallback_id = 47 if (AuthManager and AuthManager.is_admin()) else 1
	return HeroDatabase.get_hero(fallback_id) if HeroDatabase else {}

func _get_locked_hero_id(idx: int) -> int:
	if idx >= 0 and idx < draft_slots.size():
		var h = draft_slots[idx].get("chosenHero", null)
		if h is Dictionary and not h.is_empty():
			return int(h.get("id", 0))
	return 0

func _find_draft_slot_index(seat_number: int) -> int:
	if seat_number <= 0:
		return -1
	for i in range(draft_slots.size()):
		if int(draft_slots[i].get("seatNumber", i + 1)) == seat_number:
			return i
	return -1

func _on_confirm_pick_pressed() -> void:
	if not is_draft_active or _pending_pick_hero_id > 0:
		return
	if is_network_mode and (not NetworkClient.is_connected_to_server or not _draft_joined or not _server_state_received):
		_update_lock_in_button_state()
		return
	if _is_my_turn() and not is_player_locked:
		if not (inspecting_hero is Dictionary) or inspecting_hero.is_empty():
			return
		var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
		var pick_index := _find_draft_slot_index(my_seat_num)
		if pick_index < 0 or pick_index >= draft_slots.size():
			pick_index = current_picker_index
		if pick_index < 0 or pick_index >= draft_slots.size():
			return
		var slot = draft_slots[pick_index]
		var hid = int(inspecting_hero.get("id", 0))
		var hname = inspecting_hero.get("name", "")
		if hid in selected_hero_ids:
			_update_lock_in_button_state()
			return

		if NetworkClient and NetworkClient.is_connected_to_server:
			if not _draft_joined or not _server_state_received:
				_set_lock_in_text("⏳ ĐANG ĐỒNG BỘ PHÒNG...")
				lock_in_btn.disabled = true
				return
			# Network draft is authoritative. Keep the pick pending until the next
			# server snapshot, so an older broadcast cannot show a false lock.
			_pending_pick_hero_id = hid
			_pending_pick_seat = int(slot.get("seatNumber", pick_index + 1))
			_pending_pick_revision = _last_draft_revision
			_pending_pick_retry_sent = false
			lock_in_btn.disabled = true
			_set_lock_in_text("⏳ ĐANG GỬI LỰA CHỌN...")
			NetworkClient.send_pick_hero(hid, hname)
		else:
			is_player_locked = true
			_lock_hero_for_slot(slot, inspecting_hero)
			lock_in_btn.disabled = true
			_set_lock_in_text("✅ BẠN ĐÃ KHÓA TƯỚNG")

func _rollback_pending_pick() -> void:
	if _pending_pick_hero_id <= 0:
		return
	for slot in draft_slots:
		if int(slot.get("seatNumber", 0)) == _pending_pick_seat:
			var hero = slot.get("chosenHero", {})
			if hero is Dictionary and int(hero.get("id", 0)) == _pending_pick_hero_id:
				slot["chosenHero"] = null
				slot["isLocked"] = false
				break
	selected_hero_ids.erase(_pending_pick_hero_id)
	_pending_pick_hero_id = 0
	_pending_pick_seat = 0
	_pending_pick_revision = 0
	_pending_pick_retry_sent = false
	is_player_locked = false
	_highlight_active_picker(current_picker_index)
	_update_lock_in_button_state()

# --- Kết Nối Đồng Bộ Render Server (Authoritative Draft Phase) ---
func _connect_network_draft() -> void:
	if not NetworkClient:
		return
	if not NetworkClient.draft_state_updated.is_connected(_on_server_draft_state_updated):
		NetworkClient.draft_state_updated.connect(_on_server_draft_state_updated)
	if not NetworkClient.draft_hover_updated.is_connected(_on_server_draft_hover_updated):
		NetworkClient.draft_hover_updated.connect(_on_server_draft_hover_updated)
	if not NetworkClient.draft_completed.is_connected(_on_server_draft_completed):
		NetworkClient.draft_completed.connect(_on_server_draft_completed)
	if not NetworkClient.draft_joined.is_connected(_on_network_draft_joined):
		NetworkClient.draft_joined.connect(_on_network_draft_joined)
	if not NetworkClient.connection_closed.is_connected(_on_network_draft_closed):
		NetworkClient.connection_closed.connect(_on_network_draft_closed)
	if not NetworkClient.connection_established.is_connected(_on_network_connected_for_draft):
		NetworkClient.connection_established.connect(_on_network_connected_for_draft)
	if not NetworkClient.error_received.is_connected(_on_network_draft_error):
		NetworkClient.error_received.connect(_on_network_draft_error)

	if NetworkClient.is_connected_to_server:
		is_network_mode = true
		_on_network_connected_for_draft()

func _on_network_connected_for_draft(force: bool = false) -> void:
	if not is_draft_active or not NetworkClient or _draft_join_in_progress:
		return
	if _draft_joined and not force:
		return
	if force:
		_draft_joined = false
		_server_state_received = false
	is_network_mode = true
	# A reconnect must accept the server's current revision as the new baseline.
	_last_draft_revision = 0
	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	var my_uid = AuthManager.current_user_id if AuthManager else ""
	var my_name = AuthManager.current_user_name if AuthManager else "Đại Tướng Quân"
	if AppwriteMatchmaking and not AppwriteMatchmaking.my_session_user_id.is_empty():
		my_uid = AppwriteMatchmaking.my_session_user_id
		my_name = AppwriteMatchmaking.my_session_user_name

	var slots_data: Array = []
	for s in draft_slots:
		var slot_seat := int(s.get("seatNumber", 1))
		var preserve_pending := slot_seat == _pending_pick_seat and _pending_pick_hero_id > 0
		slots_data.append({
			"seatNumber": slot_seat,
			"userId": str(s.get("userId", "")),
			"userName": str(s.get("userName", "")),
			"isAI": bool(s.get("isAI", false)),
			"isDragon": bool(s.get("isDragon", false)),
			"teamId": _team_id_of(s, bool(s.get("isDragon", false))),
			"isLocked": bool(s.get("isLocked", false)) or preserve_pending,
			"heroId": _pending_pick_hero_id if preserve_pending else int(s.get("heroId", 0)),
			"heroName": str(s.get("heroName", "")) if not preserve_pending else str(inspecting_hero.get("name", ""))
		})

	print("[HeroSelect] Gửi JOIN_DRAFT: room=%s, seat=%d, user=%s" % [current_room_id, my_seat_num, my_name])
	var available_ids: Array[int] = []
	for hero in full_available_heroes_pool:
		if hero is Dictionary:
			var hero_id := int(hero.get("id", 0))
			if hero_id > 0:
				available_ids.append(hero_id)
	_draft_join_in_progress = true
	var peer := NetworkClient.socket
	await NetworkClient.send_join_draft(current_room_id, my_seat_num, my_uid, my_name, slots_data, current_mode_id, available_ids)
	if is_inside_tree() and is_draft_active and NetworkClient.socket == peer:
		_start_network_draft_watchdog()

func _on_network_draft_joined(assigned_seat: int) -> void:
	_draft_joined = true
	_draft_join_in_progress = false
	if assigned_seat >= 1 and assigned_seat <= 8 and NetworkClient:
		NetworkClient.my_seat = assigned_seat
		var my_name = AppwriteMatchmaking.my_session_user_name if AppwriteMatchmaking else ""
		NetworkClient.update_debug_window_title(my_name)
		for slot in draft_slots:
			slot["isPlayer"] = int(slot.get("seatNumber", 0)) == assigned_seat
		for i in range(left_slot_nodes.size()):
			var node = left_slot_nodes[i]
			var s_data = node.get("data", {})
			var s_num = int(s_data.get("seatNumber", i + 1))
			var is_me = (s_num == assigned_seat)
			var seat_lbl: Label = node.get("player")
			if seat_lbl and is_instance_valid(seat_lbl):
				seat_lbl.text = _get_anonymous_slot_name(i)
				seat_lbl.add_theme_color_override("font_color", Color(0.9, 0.95, 1.0, 1.0) if is_me else Color.WHITE)
		_highlight_active_picker(current_picker_index)
		_update_lock_in_button_state()

func _on_server_draft_hover_updated(seat: int, hero_id: int, hero_name: String) -> void:
	if not is_draft_active:
		return
	if seat != (NetworkClient.my_seat if NetworkClient else 1):
		return
	for local_s in draft_slots:
		if int(local_s.get("seatNumber", local_s.get("seat", 0))) == seat:
			if bool(local_s.get("isLocked", false)):
				return
			local_s["hoverHeroId"] = hero_id
			local_s["hoverHeroName"] = hero_name
			var hero = HeroDatabase.get_hero(hero_id) if (HeroDatabase and hero_id > 0) else {}
			for node in left_slot_nodes:
				if int(node.get("data", {}).get("seatNumber", 0)) == seat:
					var av: TextureRect = node["avatar"]
					var hname_l: Label = node["hero_name"]
					var status_l: Label = node["status"]
					if hero_id > 0:
						var tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", "")) if (HeroDatabase and not hero.is_empty()) else null
						if tex: av.texture = tex
						av.modulate = Color.WHITE
						hname_l.text = hero_name if not hero_name.is_empty() else hero.get("name", "Tướng %d" % hero_id)
						hname_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
						status_l.text = "⏳ Đang chọn..."
						status_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
					else:
						var def_tex = HeroDatabase.get_avatar_texture("") if HeroDatabase else null
						if def_tex: av.texture = def_tex
						av.modulate = Color(1.0, 1.0, 1.0, 0.4)
						hname_l.text = "Chưa chọn..."
						hname_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
						status_l.text = "Chờ lượt..."
						status_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
					break
			break

func _on_network_draft_error(message: String) -> void:
	if not is_draft_active:
		return
	print("[HeroSelect] ⚠️ Server phản hồi lỗi: %s" % message)
	var lowered := message.to_lower()
	var is_pick_rejection := "tướng không hợp lệ" in lowered or "đã được chọn" in lowered or "chưa đến lượt" in lowered or "bể tướng" in lowered
	if _pending_pick_hero_id > 0 and is_pick_rejection:
		_rollback_pending_pick()
	if NetworkClient.is_connected_to_server and ("đã được khóa vào phòng" in lowered or "chưa tham gia phòng" in lowered):
		_on_network_connected_for_draft(true)

func _on_network_draft_closed() -> void:
	if not is_draft_active:
		return
	_draft_joined = false
	_draft_join_in_progress = false
	_server_state_received = false
	_pending_pick_revision = -1
	_pending_pick_retry_sent = false
	_draft_snapshot_retry_sent = false
	_update_lock_in_button_state()
	draft_status_lbl.text = "⚠️ Mất kết nối máy chủ chọn tướng, đang kết nối lại..."

func _apply_authoritative_draft_slots(server_slots: Array, reveal_for_battle: bool = false, server_selected_ids: Array = []) -> void:
	if server_slots.is_empty():
		return
	for s_info in server_slots:
		if not (s_info is Dictionary):
			continue
		var s_num = int(s_info.get("seatNumber", s_info.get("seat", 0)))
		for local_s in draft_slots:
			if int(local_s.get("seatNumber", local_s.get("seat", 0))) != s_num:
				continue
			var was_locked = bool(local_s.get("isLocked", false))
			var old_hero = local_s.get("chosenHero", {})
			var old_hid = int(old_hero.get("id", 0)) if old_hero is Dictionary else 0
			var old_skin_id := str(local_s.get("skinId", "default"))
			local_s["userId"] = s_info.get("userId", local_s.get("userId", ""))
			local_s["userName"] = s_info.get("userName", local_s.get("userName", ""))
			local_s["isDragon"] = bool(s_info.get("isDragon", local_s.get("isDragon", false)))
			if int(s_info.get("seatNumber", s_info.get("seat", 0))) == (NetworkClient.my_seat if NetworkClient else 0):
				my_role = str(s_info.get("role", my_role))
			local_s["role"] = str(s_info.get("role", ""))
			local_s["roleTag"] = DynastyRoleInfo.display_name(local_s["role"])
			local_s["isAI"] = bool(s_info.get("isAI", local_s.get("isAI", false)))
			var hid = int(s_info.get("heroId", 0))
			var server_locked := bool(s_info.get("isLocked", false))
			var is_own_slot: bool = s_num == (NetworkClient.my_seat if NetworkClient else 0)
			if is_own_slot:
				is_player_locked = server_locked
			# A locked VUA is public. All other players remain hidden until battle data arrives.
			if not reveal_for_battle and not _can_reveal_draft_hero({"seatNumber":s_num, "role":local_s["role"], "isLocked":server_locked}):
				hid = 0
			var is_locked := server_locked
			if is_locked:
				var locked_hero: Dictionary = {}
				if hid > 0:
					var hero_value = {}
					if current_mode_id == "boss_coop" and s_num == 4:
						hero_value = {"id": hid, "name": s_info.get("heroName", "Hộ Quốc Công"), "maxHp": int(s_info.get("maxHp", 16)), "startingHp": int(s_info.get("startingHp", s_info.get("maxHp", 16)))}
					elif HeroDatabase:
						hero_value = HeroDatabase.get_hero(hid)
					if hero_value is Dictionary:
						locked_hero = hero_value
					if locked_hero.is_empty():
						locked_hero = {"id": hid, "name": s_info.get("heroName", "Tướng %d" % hid), "maxHp": int(s_info.get("maxHp", 4))}
					local_s["chosenHero"] = locked_hero
					local_s["heroId"] = hid
					local_s["heroName"] = locked_hero.get("name", s_info.get("heroName", ""))
				else:
					local_s["chosenHero"] = null
				local_s["isLocked"] = true
				local_s["masteryTier"] = int(s_info.get("masteryTier", 0)) if hid > 0 else 0
				local_s["frameId"] = str(s_info.get("frameId", "default")) if hid > 0 else "default"
				if s_info.has("heroLevel"):
					local_s["heroLevel"] = int(s_info.get("heroLevel", 1))
				if s_info.has("skinId") or s_info.has("skin_id"):
					var incoming_skin := str(s_info.get("skinId", s_info.get("skin_id", "default"))).strip_edges()
					local_s["skinId"] = incoming_skin if not incoming_skin.is_empty() else "default"
				elif not reveal_for_battle and not is_own_slot and str(local_s.get("role", "")) != "KING":
					local_s["skinId"] = "default"
				local_s["maxHp"] = int(s_info.get("maxHp", locked_hero.get("maxHp", 4)))
				if s_info.has("startingHp"):
					local_s["startingHp"] = int(s_info.get("startingHp", local_s["maxHp"]))
				if s_info.has("hp"):
					local_s["hp"] = int(s_info.get("hp", local_s.get("startingHp", local_s["maxHp"])))
				local_s["hoverHeroId"] = 0
				local_s["hoverHeroName"] = ""
				if not was_locked or old_hid != hid or old_skin_id != str(local_s.get("skinId", "default")):
					if not locked_hero.is_empty():
						_lock_hero_for_slot(local_s, locked_hero)
				if is_own_slot and not locked_hero.is_empty():
					_inspect_hero(locked_hero)
				for node in left_slot_nodes:
					if int(node.get("data", {}).get("seatNumber", 0)) == s_num:
						var hidden_status: Label = node["status"]
						hidden_status.text = "✅ Đã chọn tướng"
						hidden_status.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
						break
			else:
				local_s["chosenHero"] = null
				local_s["isLocked"] = false
				if local_s.get("isPlayer", false) and _pending_pick_hero_id <= 0:
					is_player_locked = false
				var hover_hid = int(s_info.get("hoverHeroId", 0)) if is_own_slot else 0
				var hover_hname = str(s_info.get("hoverHeroName", "")) if is_own_slot else ""
				local_s["hoverHeroId"] = hover_hid
				local_s["hoverHeroName"] = hover_hname
				if hover_hid > 0:
					local_s["hoverHeroId"] = hover_hid
					local_s["hoverHeroName"] = hover_hname
				var active_hid = hover_hid if hover_hid > 0 else int(local_s.get("hoverHeroId", 0))
				var active_hname = hover_hname if not hover_hname.is_empty() else str(local_s.get("hoverHeroName", ""))
				for node in left_slot_nodes:
					if int(node.get("data", {}).get("seatNumber", 0)) == s_num:
						var av: TextureRect = node["avatar"]
						var hname_l: Label = node["hero_name"]
						var status_l: Label = node["status"]
						if active_hid > 0:
							var hero_h = HeroDatabase.get_hero(active_hid) if HeroDatabase else {}
							var tex = HeroDatabase.get_avatar_texture(hero_h.get("avatarPath", "")) if HeroDatabase else null
							if tex: av.texture = tex
							av.modulate = Color.WHITE
							hname_l.text = active_hname if not active_hname.is_empty() else hero_h.get("name", "Tướng %d" % active_hid)
							hname_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
							status_l.text = "⏳ Đang chọn..."
							status_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
						elif not local_s.get("isPlayer", false) or not _is_my_turn():
							var def_tex = HeroDatabase.get_avatar_texture("") if HeroDatabase else null
							if def_tex: av.texture = def_tex
							av.modulate = Color(1.0, 1.0, 1.0, 0.4)
							hname_l.text = "Chưa chọn..."
							hname_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
							status_l.text = "Chờ lượt..."
							status_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
						break
			if not _can_reveal_draft_hero(local_s):
				for node in left_slot_nodes:
					if int(node.get("data", {}).get("seatNumber", 0)) == s_num:
						node["avatar"].texture = HeroDatabase.get_avatar_texture("") if HeroDatabase else null
						node["avatar"].modulate = Color(1, 1, 1, 0.4)
						node["hero_name"].text = "Tướng được giữ kín" if server_locked else "Chưa chọn..."
						break
			for node in left_slot_nodes:
				if int(node.get("data", {}).get("seatNumber", 0)) != s_num:
					continue
				var team_lbl = node.get("team")
				if team_lbl and is_instance_valid(team_lbl):
					team_lbl.text = DynastyRoleInfo.display_name(str(local_s.get("role", "")))
					team_lbl.add_theme_color_override("font_color", DynastyRoleInfo.get_color(str(local_s.get("role", ""))))
				var av_bg = node.get("bg")
				if av_bg and is_instance_valid(av_bg):
					av_bg.texture = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
				var seat_lbl = node.get("player")
				if seat_lbl and is_instance_valid(seat_lbl):
					seat_lbl.text = _get_anonymous_slot_name(_find_draft_slot_index(s_num))
				break
			break
	selected_hero_ids.clear()
	for s_hid in server_selected_ids:
		var hid_val := int(s_hid)
		if hid_val > 0 and not selected_hero_ids.has(hid_val):
			selected_hero_ids.append(hid_val)
	for local_s in draft_slots:
		if local_s.get("isLocked", false):
			var chosen = local_s.get("chosenHero", {})
			if chosen is Dictionary and chosen.has("id"):
				var hid_val := int(chosen["id"])
				if hid_val > 0 and not selected_hero_ids.has(hid_val):
					selected_hero_ids.append(hid_val)
	var own_hero_id := 0
	for local_s in draft_slots:
		if local_s.get("isPlayer", false):
			var chosen = local_s.get("chosenHero", {})
			if chosen is Dictionary and chosen.has("id"):
				own_hero_id = int(chosen["id"])
			break
	for hid in selected_hero_ids:
		if hero_card_nodes.has(hid):
			if hid != own_hero_id or not is_player_locked:
				hero_card_nodes[hid].visible = false
				hero_card_nodes[hid].mouse_filter = Control.MOUSE_FILTER_IGNORE
			hero_card_nodes[hid].modulate = Color(0.4, 0.4, 0.4, 0.8)
	var cur_inspect_id := int(inspecting_hero.get("id", 0)) if inspecting_hero is Dictionary else 0
	if cur_inspect_id > 0 and cur_inspect_id in selected_hero_ids and not is_player_locked:
		var next_cand := _get_first_available_candidate()
		if not next_cand.is_empty():
			_inspect_hero(next_cand)
	if _pending_pick_hero_id > 0:
		var my_slot: Dictionary = {}
		for local_s in draft_slots:
			if int(local_s.get("seatNumber", 0)) == _pending_pick_seat:
				my_slot = local_s
				break
		if not my_slot.is_empty():
			var pending_hero = my_slot.get("chosenHero", {})
			var is_locked = bool(my_slot.get("isLocked", false))
			var picked_hid = int(pending_hero.get("id", 0)) if pending_hero is Dictionary else 0
			if is_locked and picked_hid == _pending_pick_hero_id:
				_pending_pick_hero_id = 0
				_pending_pick_seat = 0
				_pending_pick_revision = 0
				_pending_pick_retry_sent = false
				is_player_locked = true
			elif is_locked:
				_pending_pick_hero_id = 0
				_pending_pick_seat = 0
				_pending_pick_revision = 0
				_pending_pick_retry_sent = false
				is_player_locked = is_locked
			elif _last_draft_revision > _pending_pick_revision and not _pending_pick_retry_sent and _is_my_turn() and NetworkClient and NetworkClient.is_connected_to_server:
				# The room advanced without echoing the lock. Retry once against the
				# newer authoritative revision instead of forcing a second manual pick.
				_pending_pick_retry_sent = true
				_pending_pick_revision = _last_draft_revision
				var retry_hero := HeroDatabase.get_hero(_pending_pick_hero_id) if HeroDatabase else {}
				NetworkClient.send_pick_hero(_pending_pick_hero_id, str(retry_hero.get("name", "")))

func _on_server_draft_state_updated(data: Dictionary) -> void:
	if not is_draft_active:
		return
	if current_mode_id == "boss_coop" and data.get("slots", []).size() == 4:
		for slot in data.slots:
			if int(slot.get("seat", slot.get("seatNumber", 0))) == 4 and not (slot.get("isLocked", false) and int(slot.get("heroId", 0)) == 101):
				NetworkClient.leave_room()
				_show_no_server_modal("Máy chủ chưa cấp tướng Boss cho ghế 4. Vui lòng thử tìm trận lại hoặc về sảnh.", "Phòng Boss chưa sẵn sàng")
				return
	_server_state_received = true
	_draft_snapshot_retry_sent = false
	var incoming_slots = data.get("slots", [])
	var incoming_snapshot_complete := incoming_slots is Array and _draft_snapshot_is_complete(incoming_slots)
	var revision := int(data.get("revision", 0))
	# A complete roster can recover a lost DRAFT_COMPLETED packet even when its
	# revision was queued before a later timer snapshot; never discard it first.
	if revision > 0 and revision < _last_draft_revision and not incoming_snapshot_complete:
		return
	# A reconnect can deliver snapshots queued before our pick. Do not let one
	# of those snapshots reopen the local seat while the server is confirming it.
	# A complete snapshot is an exception: it is enough to recover from a lost
	# DRAFT_COMPLETED packet and must never be discarded as an older echo.
	if _pending_pick_hero_id > 0 and _draft_joined and _server_state_received and revision > 0 and revision <= _pending_pick_revision and not incoming_snapshot_complete:
		return
	if revision > 0:
		_last_draft_revision = revision

	var phase = data.get("phase", "PICKING")
	var t = int(data.get("timer", 0))
	turn_timer = float(t)
	# Vương Triều: Quân Vương (ghế 1) luôn khóa tướng trước; các ghế còn lại
	# chỉ được mở sau khi ghế 1 đã khóa.
	if current_mode_id.begins_with("dynasty_") and draft_slots.size() > 4 and not bool(draft_slots[0].get("isLocked", false)):
		current_picker_index = 0
		if not _is_my_turn():
			draft_status_lbl.text = "⏳ Đang chờ Quân Vương chọn tướng..."
			draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)

	if phase == "COUNTDOWN":
		draft_status_lbl.text = "⚔️ ĐÃ KHÓA ĐỦ %d CHIẾN TƯỚNG! VÀO TRẬN TRONG %d..." % [draft_slots.size(), t]
		draft_status_lbl.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
		turn_timer_lbl.text = "⚔️ %ds" % t

	# Đọc danh sách ghế đang chọn và vòng chọn từ Server (2 người chọn 1 lúc)
	var server_active = data.get("activeSeats", [])
	if server_active is Array and not server_active.is_empty():
		active_pick_seats.clear()
		for s in server_active:
			active_pick_seats.append(int(s))
	else:
		# Older Cloud snapshots omit activeSeats; currentSeat is still authoritative.
		active_pick_seats.clear()
		var fallback_seat := int(data.get("currentSeat", 0))
		if fallback_seat > 0:
			active_pick_seats.append(fallback_seat)
	draft_round = int(data.get("round", 1))

	# The server publishes a seat and a canonical index. Resolve by seat locally
	# because matchmaking snapshots can arrive with slots in a different order.
	var server_current_seat := int(data.get("currentSeat", 0))
	var local_picker_index := _find_draft_slot_index(server_current_seat)
	if local_picker_index >= 0:
		current_picker_index = local_picker_index
	else:
		current_picker_index = int(data.get("currentPickerIndex", 0))
	turn_timer_lbl.text = "⏳ %ds" % t
	var server_seat = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	for local_s in draft_slots:
		local_s["isPlayer"] = int(local_s.get("seatNumber", local_s.get("seat", 0))) == server_seat

	# Đồng bộ trạng thái khóa và phe từ Server.
	var server_slots = incoming_slots
	var server_selected_ids = data.get("selectedHeroIds", [])
	if server_slots is Array:
		# COUNTDOWN snapshots are also authoritative completion snapshots.  A
		# DRAFT_COMPLETED packet can be lost during a reconnect, so keep the
		# complete roster and launch from this snapshot instead of returning above.
		_apply_authoritative_draft_slots(server_slots, incoming_snapshot_complete, server_selected_ids if server_selected_ids is Array else [])
		# Older/overloaded gateways can drop the final DRAFT_COMPLETED packet.
		# The authoritative snapshot already contains the same completion state, so
		# enter the battle as soon as every seat is locked.
		if incoming_snapshot_complete:
			_on_draft_completed()
			return
		# Do not let an incomplete countdown snapshot fall through and reopen the
		# picker while the server is finishing the draft.
		if phase == "COUNTDOWN":
			return
		var is_my_active_seat := _is_my_turn()
		# Đồng bộ danh sách tướng ứng cử viên riêng biệt của người chơi này (disjoint candidateHeroIds)
		for s_info in server_slots:
			if not (s_info is Dictionary):
				continue
			if int(s_info.get("seatNumber", s_info.get("seat", 0))) == server_seat:
				var c_ids = s_info.get("candidateHeroIds", [])
				if c_ids is Array and not c_ids.is_empty() and is_my_active_seat:
					var new_ids: Array[int] = []
					for cid in c_ids:
						new_ids.append(int(cid))
					if new_ids != my_candidate_hero_ids or hero_card_nodes.is_empty():
						my_candidate_hero_ids = new_ids
						var list: Array[Dictionary] = []
						for cid in my_candidate_hero_ids:
							var h = HeroDatabase.get_hero(cid) if HeroDatabase else {}
							if not h.is_empty():
								list.append(h)
						_rebuild_hero_grid(list)
						my_candidate_hero_ids = new_ids
				elif not is_my_active_seat:
					my_candidate_hero_ids.clear()
					if hero_card_nodes.is_empty():
						_rebuild_hero_grid(_get_preview_pool())
				elif is_my_active_seat and hero_card_nodes.is_empty():
					_show_fallback_candidate_pool()
				break
		if current_mode_id in ["2v2", "brawl_weekly","boss_coop"] and _is_my_turn() and is_my_active_seat and hero_card_nodes.is_empty():
			_show_fallback_candidate_pool()
	if current_mode_id.begins_with("dynasty_"):
		# Do not render any other seat's selection, name, preview, or role on this screen.
		for node in left_slot_nodes:
			var node_data: Dictionary = node.get("data", {})
			var node_seat := int(node_data.get("seatNumber", 0))
			if node_seat == server_seat:
				continue
			var other_name: Label = node.get("hero_name")
			var other_status: Label = node.get("status")
			if other_name and is_instance_valid(other_name): other_name.text = ""
			if other_status and is_instance_valid(other_status): other_status.text = ""

	_highlight_active_picker(current_picker_index)
	_update_lock_in_button_state()
	if current_mode_id.begins_with("dynasty_"):
		if _is_my_turn():
			var inspecting_id := int(inspecting_hero.get("id", 0))
			if inspecting_id <= 0 or not hero_card_nodes.has(inspecting_id) or inspecting_id in selected_hero_ids:
				var candidate := _get_first_available_candidate()
				if not candidate.is_empty():
					_inspect_hero(candidate)
		if is_player_locked:
			var own_idx := _find_draft_slot_index(server_seat)
			var own_hero = draft_slots[own_idx].get("chosenHero", {}) if own_idx >= 0 else {}
			if own_hero is Dictionary and not own_hero.is_empty() and (hero_card_nodes.size() != 1 or not hero_card_nodes.has(int(own_hero.get("id", 0)))):
				_rebuild_hero_grid([own_hero])
		_update_dynasty_draft_ui()
		return

	# Cập nhật nhãn trạng thái theo lượt
	var active_slot: Dictionary = draft_slots[current_picker_index] if current_picker_index < draft_slots.size() else {}
	if current_mode_id.begins_with("dynasty_") and not my_role.is_empty():
		var role_name: String = DynastyRoleInfo.display_name(my_role)
		var role_goal: String = str({"KING": "bảo vệ bản thân và tiêu diệt mọi kẻ thù", "LOYALIST": "tiêu diệt hết Phản Tặc và Nội Gián", "REBEL": "tiêu diệt Quân Vương", "SPY": "tiêu diệt tất cả ngoại trừ Quân Vương, sau đó tiêu diệt Quân Vương"}.get(my_role, "hoàn thành mục tiêu vai trò"))
		var role_text: String = "Bạn là %s\n%s\nNgồi vị trí: %d" % [role_name, role_goal, NetworkClient.my_seat if NetworkClient else 1]
		if role_info_lbl and is_instance_valid(role_info_lbl):
			role_info_lbl.text = role_text
			role_info_lbl.add_theme_color_override("font_color", DynastyRoleInfo.get_color(my_role))
	if _is_my_turn():
		if not is_player_locked:
			var cur_hid = int(inspecting_hero.get("id", 0)) if inspecting_hero is Dictionary else 0
			if cur_hid == 0 or cur_hid in selected_hero_ids:
				var candidate = _get_first_available_candidate()
				if not candidate.is_empty():
					_inspect_hero(candidate)
		draft_status_lbl.text = "👑 ĐẾN LƯỢT BẠN CHỌN TƯỚNG! (Còn %d giây)" % t
		draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	else:
		if current_mode_id in ["2v2", "brawl_weekly","boss_coop"] and not active_pick_seats.has(server_seat):
			var waiting_seat = int(active_slot.get("seatNumber", server_current_seat))
			var own_slot_idx := _find_draft_slot_index(server_seat)
			var own_slot: Dictionary = draft_slots[own_slot_idx] if own_slot_idx >= 0 else {}
			var own_hero = own_slot.get("chosenHero", {})
			if bool(own_slot.get("isLocked", false)) and own_hero is Dictionary and not own_hero.is_empty():
				_rebuild_hero_grid([own_hero])
				draft_status_lbl.text = "✅ BẠN ĐÃ CHỌN: %s" % own_hero.get("name", "TƯỚNG")
			else:
				if hero_card_nodes.is_empty():
					_rebuild_hero_grid(_get_preview_pool())
				if hero_wait_lbl and is_instance_valid(hero_wait_lbl):
					hero_wait_lbl.text = "⏳ Đang chờ Người chơi %d chọn — Xem trước tướng bên dưới" % waiting_seat
					hero_wait_lbl.visible = true
				draft_status_lbl.text = "ĐANG CHỜ NGƯỜI CHƠI %d CHỌN" % waiting_seat
		elif current_mode_id.begins_with("dynasty_"):
			draft_status_lbl.text = "⏳ Đang chờ người chơi khác chọn tướng (%ds)..." % t
		else:
			draft_status_lbl.text = "⏳ Đang chờ người khác chọn tướng (%ds)..." % t
		draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)

func _draft_snapshot_is_complete(server_slots: Array) -> bool:
	if server_slots.size() < draft_slots.size() or draft_slots.is_empty():
		return false
	for slot in server_slots:
		if not (slot is Dictionary) or not bool(slot.get("isLocked", false)) or int(slot.get("heroId", 0)) <= 0:
			return false
	return true

func _on_server_draft_completed(data: Dictionary) -> void:
	if is_draft_active and not _battle_launch_in_progress:
		var server_slots = data.get("slots", [])
		var server_selected_ids = data.get("selectedHeroIds", [])
		if server_slots is Array:
			_apply_authoritative_draft_slots(server_slots, true, server_selected_ids if server_selected_ids is Array else [])
		current_picker_index = draft_slots.size()
		_on_draft_completed()

func _on_draft_completed() -> void:
	if not is_draft_active or _battle_launch_in_progress:
		return
	_battle_launch_in_progress = true
	is_draft_active = false
	turn_timer_lbl.text = "⚔️ SẴN SÀNG!"
	draft_status_lbl.text = "⚔️ TẤT CẢ XUẤT TRẬN!"
	draft_status_lbl.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
	AudioManager.play_victory()

	# Đảm bảo tất cả các ghế đều đã có tướng hợp lệ
	for slot in draft_slots:
		var hero = slot.get("chosenHero", null)
		if not bool(slot.get("isLocked", false)) or hero == null or not (hero is Dictionary) or hero.is_empty():
			var cand = _get_first_available_candidate()
			_lock_hero_for_slot(slot, cand)

	# Lưu danh sách 4 tướng đã chọn vào AppwriteMatchmaking để battle_2v2.tscn sử dụng
	if AppwriteMatchmaking:
		if AppwriteMatchmaking.current_room is Dictionary:
			AppwriteMatchmaking.current_room["draft_slots"] = draft_slots
		AppwriteMatchmaking.draft_slots = draft_slots

	draft_status_lbl.text = "Đang mở bàn đấu…"
	var scene_path := "res://scenes/battle_2v2.tscn"
	# A threaded request can remain in progress forever on a partially imported
	# client resource. Load the packed scene directly so draft completion cannot
	# leave the player stuck on this screen.
	var battle_scene := ResourceLoader.load(scene_path, "PackedScene") as PackedScene
	if battle_scene == null:
		_battle_launch_in_progress = false
		_show_no_server_modal("Hãy về sảnh để thử lại.", "Không thể tải bàn đấu")
		return
	print("[HeroSelect] DRAFT_COMPLETED đã nhận, chuyển sang bàn đấu.")
	NetworkClient.pending_draft_opening = true
	if get_tree().change_scene_to_packed(battle_scene) != OK:
		_battle_launch_in_progress = false
		NetworkClient.pending_draft_opening = false
		_show_no_server_modal("Hãy về sảnh để thử lại.", "Không thể mở bàn đấu")

func _show_battle_launch_dialog() -> void:
	var overlay = ColorRect.new()
	overlay.set_anchors_preset(PRESET_FULL_RECT)
	overlay.color = Color(0.02, 0.04, 0.08, 0.85)
	add_child(overlay)

	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(560, 360)
	panel.set_anchors_preset(PRESET_CENTER)
	var p_style = StyleBoxFlat.new()
	p_style.bg_color = Color(0.08, 0.22, 0.15, 0.98)
	p_style.border_width_left = 2
	p_style.border_width_top = 2
	p_style.border_width_right = 2
	p_style.border_width_bottom = 2
	p_style.border_color = COLOR_GOLD_PRIMARY
	p_style.corner_radius_top_left = 10
	p_style.corner_radius_top_right = 10
	p_style.corner_radius_bottom_right = 10
	p_style.corner_radius_bottom_left = 10
	panel.add_theme_stylebox_override("panel", p_style)
	overlay.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 20)
	margin.add_theme_constant_override("margin_right", 20)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 20)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 14)
	margin.add_child(vbox)

	var title = Label.new()
	title.text = "HỘ QUỐC CÔNG BOSS · ĐỘI HÌNH SẴN SÀNG" if current_mode_id == "boss_coop" else "👑 ĐỘI HÌNH XUẤT QUÂN 2v2 ĐÃ SẴN SÀNG"
	title.add_theme_font_size_override("font_size", 16)
	title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vbox.add_child(title)

	var teams_vbox = VBoxContainer.new()
	teams_vbox.add_theme_constant_override("separation", 8)
	vbox.add_child(teams_vbox)

	for i in range(draft_slots.size()):
		var s = draft_slots[i]
		if not (s is Dictionary):
			continue
		var hero = s.get("chosenHero", {})
		if not (hero is Dictionary):
			hero = {}
		var hname = hero.get("name", "Vô Danh Tướng")
		var row = HBoxContainer.new()
		var team_tag = Label.new()
		team_tag.text = "VƯƠNG" if str(s.get("role", "")) == "KING" else "?"
		if current_mode_id == "boss_coop": team_tag.text = "BOSS" if int(s.seatNumber) == 4 else "HỘ QUỐC"
		team_tag.add_theme_color_override("font_color", COLOR_GOLD_ACCENT if str(s.get("role", "")) == "KING" else COLOR_TEXT_MUTED)
		team_tag.add_theme_font_size_override("font_size", 13)
		row.add_child(team_tag)

		var p_lbl = Label.new()
		p_lbl.text = "%s → Tướng: %s" % [_get_anonymous_slot_name(i), hname]
		p_lbl.add_theme_font_size_override("font_size", 13)
		p_lbl.add_theme_color_override("font_color", Color.WHITE)
		row.add_child(p_lbl)

		teams_vbox.add_child(row)

	var btn_hbox = HBoxContainer.new()
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_hbox.add_theme_constant_override("separation", 16)
	vbox.add_child(btn_hbox)

	var home_btn = Button.new()
	home_btn.custom_minimum_size = Vector2(200, 44)
	home_btn.text = "🏠 VỀ ĐẠI SẢNH"
	_style_cancel_small_btn(home_btn)
	home_btn.pressed.connect(func():
		if NetworkClient:
			NetworkClient.room_id = ""
		get_tree().change_scene_to_file("res://scenes/home.tscn")
	)
	btn_hbox.add_child(home_btn)

func _format_skill_bbcode(raw_text: String) -> String:
	var out := raw_text.replace("[", "[lb]").replace("]", "[rb]")
	var patterns := [
		["(*UTF)(*UCP)(?i)\\b(sát thương|Trảm - Hỏa|Trảm - Thủy|Trảm - Lôi|Trảm|Huyết Chiến|Mưa Tên Liên Châu|Giặc Tới|Đại Hồng Thủy)\\b", "[b][color=#FF7A7A]$1[/color][/b]"],
		["(*UTF)(*UCP)(?i)\\b(hồi [0-9]+ Máu|Bánh Chưng|Hủ Rượu|Đỡ)\\b", "[b][color=#6EE7B7]$1[/color][/b]"],
		["(*UTF)(*UCP)(?i)\\b(rút thêm [0-9X]+ lá(?: bài)?|rút [0-9X]+ lá(?: bài)?|Ngựa \\+1|Ngựa -1|Trang bị|Vũ Khí|Áo Giáp|Cẩm Nang)\\b", "[b][color=#5CE1E6]$1[/color][/b]"],
		["(*UTF)(*UCP)(?i)\\b(Cuối lượt|Đầu lượt|Giai đoạn Rút bài|Giai đoạn Ra bài|Giai đoạn Bỏ bài|Phán xét|bài Đen|bài Đỏ|bài Trắng|bài Vàng|Đen|Đỏ|Trắng|Vàng)\\b", "[b][color=#FFD86B]$1[/color][/b]"]
	]
	for p in patterns:
		var re := RegEx.new()
		if re.compile(p[0]) == OK:
			out = re.sub(out, p[1], true)
	out = out.replace("[lb]", "[").replace("[rb]", "]")
	return out

func _on_exit_pressed() -> void:
	AudioManager.play_card_select()
	if not is_draft_active or OS.has_feature("headless"):
		_confirm_exit_draft()
		return
	_show_draft_exit_confirm_modal()

func _show_draft_exit_confirm_modal() -> void:
	if draft_exit_confirm_modal and is_instance_valid(draft_exit_confirm_modal):
		draft_exit_confirm_modal.visible = true
		return
	draft_exit_confirm_modal = Control.new()
	draft_exit_confirm_modal.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	draft_exit_confirm_modal.z_index = 400
	draft_exit_confirm_modal.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(draft_exit_confirm_modal)

	var dim := ColorRect.new()
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.color = Color(0.01, 0.02, 0.05, 0.80)
	draft_exit_confirm_modal.add_child(dim)

	var panel := Panel.new()
	panel.name = "DraftExitPanel"
	panel.set_anchors_preset(PRESET_TOP_LEFT)
	panel.custom_minimum_size = Vector2.ZERO
	var ps := StyleBoxFlat.new()
	ps.bg_color = Color(0.06, 0.17, 0.12, 0.98)
	ps.border_color = Color(0.95, 0.42, 0.42, 0.92)
	ps.set_border_width_all(2)
	ps.set_corner_radius_all(12)
	ps.content_margin_left = 20
	ps.content_margin_right = 20
	ps.content_margin_top = 16
	ps.content_margin_bottom = 16
	panel.add_theme_stylebox_override("panel", ps)
	draft_exit_confirm_modal.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	vb.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	vb.offset_left = 20
	vb.offset_right = -20
	vb.offset_top = 16
	vb.offset_bottom = -16
	panel.add_child(vb)

	var t := Label.new()
	t.text = "⚠️ RỜI PHÒNG CHỌN TƯỚNG?"
	t.add_theme_font_size_override("font_size", 16)
	t.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	vb.add_child(t)

	var d := Label.new()
	d.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d.size_flags_horizontal = SIZE_EXPAND_FILL
	d.text = "Nếu thoát ngay bây giờ, quá trình chọn tướng của bạn sẽ bị hủy và quay lại Sảnh chính."
	d.add_theme_font_size_override("font_size", 13)
	d.add_theme_color_override("font_color", Color(0.88, 0.92, 0.98, 1.0))
	vb.add_child(d)

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_END
	hb.size_flags_horizontal = SIZE_EXPAND_FILL
	hb.add_theme_constant_override("separation", 10)
	vb.add_child(hb)

	var stay := Button.new()
	stay.text = "Ở LẠI CHỌN TƯỚNG"
	stay.custom_minimum_size = Vector2(0, 44)
	stay.pressed.connect(func():
		if is_instance_valid(draft_exit_confirm_modal):
			draft_exit_confirm_modal.visible = false
	)
	hb.add_child(stay)

	var leave := Button.new()
	leave.text = "RỜI PHÒNG"
	leave.custom_minimum_size = Vector2(0, 44)
	_style_cancel_small_btn(leave)
	leave.pressed.connect(_confirm_exit_draft)
	hb.add_child(leave)
	for button in [stay, leave]:
		button.size_flags_horizontal = SIZE_EXPAND_FILL
		button.add_theme_font_size_override("font_size", 12)
	var fit_actions := func():
		var compact := panel.size.x < 400.0
		stay.custom_minimum_size.x = 0.0 if compact else 160.0
		leave.custom_minimum_size.x = 0.0 if compact else 120.0
		stay.size_flags_horizontal = SIZE_EXPAND_FILL if compact else SIZE_SHRINK_END
		leave.size_flags_horizontal = SIZE_EXPAND_FILL if compact else SIZE_SHRINK_END
	panel.resized.connect(fit_actions)
	var fit_panel := func():
		draft_exit_confirm_modal.set_size(get_viewport_rect().size)
		draft_exit_confirm_modal.position = Vector2.ZERO
		var panel_width := minf(430.0, maxf(0.0, get_viewport_rect().size.x - 32.0))
		panel.size = Vector2(panel_width, 190.0)
		panel.position = (get_viewport_rect().size - panel.size) * 0.5
		fit_actions.call()
	get_viewport().size_changed.connect(fit_panel)
	fit_panel.call()


func _confirm_exit_draft() -> void:
	is_draft_active = false
	if NetworkClient:
		NetworkClient.room_id = ""
	get_tree().change_scene_to_file("res://scenes/home.tscn")

# --- Button Styling Helpers ---
func _style_gold_confirm_btn(btn: Button) -> void:
	var norm = StyleBoxFlat.new()
	norm.bg_color = Color(0.85, 0.65, 0.15, 1.0)
	norm.border_width_left = 1
	norm.border_width_top = 1
	norm.border_width_right = 1
	norm.border_width_bottom = 2
	norm.border_color = Color(1.0, 0.9, 0.45, 1.0)
	norm.corner_radius_top_left = 6
	norm.corner_radius_top_right = 6
	norm.corner_radius_bottom_right = 6
	norm.corner_radius_bottom_left = 6

	var hov = norm.duplicate()
	hov.bg_color = Color(0.95, 0.75, 0.22, 1.0)

	var press = norm.duplicate()
	press.bg_color = Color(0.70, 0.52, 0.10, 1.0)

	var dis = norm.duplicate()
	dis.bg_color = Color(0.2, 0.25, 0.35, 0.8)
	dis.border_color = Color(0.3, 0.35, 0.45, 0.6)

	btn.add_theme_stylebox_override("normal", norm)
	btn.add_theme_stylebox_override("hover", hov)
	btn.add_theme_stylebox_override("pressed", press)
	btn.add_theme_stylebox_override("disabled", dis)

func _style_cancel_small_btn(btn: Button) -> void:
	var norm = StyleBoxFlat.new()
	norm.bg_color = Color(0.35, 0.10, 0.14, 0.9)
	norm.border_width_left = 1
	norm.border_width_top = 1
	norm.border_width_right = 1
	norm.border_width_bottom = 1
	norm.border_color = Color(0.8, 0.25, 0.3, 0.8)
	norm.corner_radius_top_left = 6
	norm.corner_radius_top_right = 6
	norm.corner_radius_bottom_right = 6
	norm.corner_radius_bottom_left = 6

	var hov = norm.duplicate()
	hov.bg_color = Color(0.50, 0.15, 0.20, 1.0)

	btn.add_theme_stylebox_override("normal", norm)
	btn.add_theme_stylebox_override("hover", hov)
	btn.add_theme_stylebox_override("pressed", norm)
	btn.add_theme_color_override("font_color", Color.WHITE)

# --- Automated Verification Helper ---
func _run_automated_screenshot() -> void:
	print("[HeroSelect] Chờ dựng hình giao diện Chọn Tướng...")
	await get_tree().create_timer(0.6).timeout
	var tex = get_viewport().get_texture()
	if tex:
		var img = tex.get_image()
		if img:
			var path = "res://hero_select_screenshot.png"
			if OS.has_environment("DVC_SCREENSHOT_DIR"):
				path = OS.get_environment("DVC_SCREENSHOT_DIR").path_join(path.get_file())
			var err = img.save_png(path)
			if err == OK:
				print("[HeroSelect] Đã lưu ảnh chụp Chọn Tướng tại: ", path)
			else:
				print("[HeroSelect] Lỗi lưu ảnh chụp: ", err)
	await get_tree().create_timer(0.2).timeout
	get_tree().quit()
