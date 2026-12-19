extends SceneTree

# Run with: godot --headless --path . --script res://scripts/test_hero_skins.gd -- --screenshot-test-offline --admin-test
func _initialize() -> void:
	call_deferred("_run")

func _fail_if_false(cond: bool, msg: String) -> bool:
	if not cond:
		push_error("ASSERT FAILED: " + msg)
		quit(1)
		return false
	return true

func _run() -> void:
	var hdb := root.get_node_or_null("HeroDatabase")
	var auth := root.get_node_or_null("AuthManager")
	var net := root.get_node_or_null("NetworkClient")
	if not _fail_if_false(hdb != null and auth != null and net != null, "Autoloads HeroDatabase/AuthManager/NetworkClient phải tồn tại"): return
	if not _fail_if_false(auth.is_admin(), "Cần --admin-test để kiểm tra luồng trang bị trang phục"): return

	var prev_skins: Dictionary = hdb.equipped_skins.duplicate()
	var prev_auth_skins: Dictionary = auth.equipped_skins.duplicate()

	# 1. Trang bị trang phục cục bộ & đồng bộ sang AuthManager / NetworkClient
	hdb.equip_skin(1, "skin_cao_lo")
	if not _fail_if_false(hdb.get_equipped_skin_id(1) == "skin_cao_lo", "Cao Lỗ phải đang mang skin_cao_lo"): return
	if not _fail_if_false(str(auth.equipped_skins.get("1", "")) == "skin_cao_lo", "AuthManager phải lưu skin vừa trang bị"): return
	if not _fail_if_false(str(hdb.get_equipped_skins_map().get("1", "")) == "skin_cao_lo", "get_equipped_skins_map phải chứa hero 1"): return
	if not _fail_if_false(str(net._get_hero_equipped_skin_id(1)) == "skin_cao_lo", "NetworkClient phải đọc đúng skin của hero 1"): return

	# 2. get_avatar_texture_for_skin tôn trọng skin chỉ định thay vì ghi đè bằng skin cục bộ
	var cao_lo_info: Dictionary = hdb.get_hero(1)
	var cao_lo_skin_tex: Texture2D = hdb.get_skin_texture(1, "skin_cao_lo")
	var cao_lo_default_tex: Texture2D = hdb.get_avatar_texture_for_skin(str(cao_lo_info.get("avatarPath", "")), 1, "default")
	var ltk_skin_tex: Texture2D = hdb.get_skin_texture(47, "skin_ly_thuong_kiet")
	if not _fail_if_false(cao_lo_skin_tex != null and cao_lo_default_tex != null and ltk_skin_tex != null, "Texture skin và mặc định phải tồn tại"): return
	if not _fail_if_false(cao_lo_skin_tex != cao_lo_default_tex, "Ảnh skin phải khác ảnh mặc định"): return
	if not _fail_if_false(hdb.get_avatar_texture_for_skin(str(cao_lo_info.get("avatarPath", "")), 1, "skin_cao_lo") == cao_lo_skin_tex, "get_avatar_texture_for_skin phải trả về skin_cao_lo"): return

	# 3. GeneralAvatarUI hiển thị skin riêng của từng ghế trong trận (cả người khác lẫn bản thân)
	var avatar_scene: PackedScene = load("res://scenes/components/general_avatar_ui.tscn")
	var self_avatar := avatar_scene.instantiate()
	var remote_skin_avatar := avatar_scene.instantiate()
	var remote_default_avatar := avatar_scene.instantiate()
	root.add_child(self_avatar)
	root.add_child(remote_skin_avatar)
	root.add_child(remote_default_avatar)
	await process_frame

	self_avatar.setup_general("cao_lo", "Cao Lỗ", "Hồng Bàng", 4, 4, "RỒNG", 1, "Bạn", true, true, "skin_cao_lo", 1)
	if not _fail_if_false(self_avatar.portrait_rect.texture == cao_lo_skin_tex, "Tướng của bản thân trong trận phải dùng skin đã trang bị"): return

	remote_skin_avatar.setup_general("ly_thuong_kiet", "Lý Thường Kiệt", "Thăng Long", 4, 4, "PHƯỢNG", 2, "Đối thủ", false, false, "skin_ly_thuong_kiet", 47)
	if not _fail_if_false(remote_skin_avatar.portrait_rect.texture == ltk_skin_tex, "Phải nhìn thấy skin của người chơi khác trong trận dù mình không mang skin đó"): return

	remote_default_avatar.setup_general("cao_lo", "Cao Lỗ", "Hồng Bàng", 4, 4, "PHƯỢNG", 4, "Khác", false, false, "default", 1)
	if not _fail_if_false(remote_default_avatar.portrait_rect.texture == cao_lo_default_tex, "Người chơi khác mang mặc định không được bị dính skin cục bộ của mình"): return

	self_avatar.set_hero_portrait("cao_lo", "default", 1)
	if not _fail_if_false(self_avatar.portrait_rect.texture == cao_lo_default_tex, "set_hero_portrait phải đổi lại được về mặc định"): return

	# 4. HeroInfoModal hiển thị đúng trang phục khi bấm xem chi tiết tướng trong trận
	var info_scene: PackedScene = load("res://scenes/components/hero_info_modal.tscn")
	var info_modal := info_scene.instantiate()
	root.add_child(info_modal)
	await process_frame
	info_modal.display_general({
		"seat": 1,
		"name": "Cao Lỗ",
		"hero_id": 1,
		"hero_level": 1,
		"skin_id": "skin_cao_lo",
		"faction": "Hồng Bàng",
		"hp": 4,
		"max_hp": 4,
		"hand_count": 4,
		"is_chained": false,
		"is_alive": true,
		"isDragon": true,
		"isPlayer": true
	}, 2)
	if not _fail_if_false(info_modal.hero_portrait.texture == cao_lo_skin_tex, "HeroInfoModal phải hiển thị đúng skin đang dùng của tướng"): return

	self_avatar.queue_free()
	remote_skin_avatar.queue_free()
	remote_default_avatar.queue_free()
	info_modal.queue_free()
	await process_frame

	# 5a. Luồng Vương Triều trong hero_select: VUA công khai hiện đúng skin cho người khác xem
	var matchmaking := root.get_node_or_null("AppwriteMatchmaking")
	if not _fail_if_false(matchmaking != null, "Autoload AppwriteMatchmaking phải tồn tại"): return
	matchmaking.current_room = {
		"modeId": "dynasty_5",
		"slots": [
			{"seat": 1, "seatNumber": 1, "userId": "u1", "userName": "Bạn", "isAI": false, "role": "LOYALIST"},
			{"seat": 2, "seatNumber": 2, "userId": "u2", "userName": "Vua Khác", "isAI": false, "role": "KING"},
			{"seat": 3, "seatNumber": 3, "userId": "bot_3", "userName": "Bot 3", "isAI": true, "role": "REBEL"},
			{"seat": 4, "seatNumber": 4, "userId": "bot_4", "userName": "Bot 4", "isAI": true, "role": "REBEL"},
			{"seat": 5, "seatNumber": 5, "userId": "bot_5", "userName": "Bot 5", "isAI": true, "role": "SPY"}
		]
	}
	net.my_seat = 1
	change_scene_to_file("res://scenes/hero_select.tscn")
	await scene_changed
	var dynasty_draft = current_scene
	dynasty_draft._apply_authoritative_draft_slots([
		{"seat": 1, "seatNumber": 1, "userId": "u1", "userName": "Bạn", "role": "LOYALIST", "isLocked": false, "heroId": 0},
		{"seat": 2, "seatNumber": 2, "userId": "u2", "userName": "Vua Khác", "role": "KING", "isLocked": true, "heroId": 47, "heroName": "Lý Thường Kiệt", "skinId": "skin_ly_thuong_kiet", "maxHp": 5}
	], false)
	dynasty_draft._update_dynasty_draft_ui()
	if not _fail_if_false(dynasty_draft.king_hero_portrait.texture == ltk_skin_tex, "Ảnh VUA công khai ở hero_select phải hiện skin của VUA"): return
	for node in dynasty_draft.left_slot_nodes:
		if int(node["data"].get("seatNumber", 0)) == 2:
			if not _fail_if_false(node["avatar"].texture == ltk_skin_tex, "Ô VUA bên trái ở hero_select phải hiện skin của VUA"): return

	# 5b. Luồng 2v2 DRAFT_COMPLETED -> battle_2v2 -> _on_network_game_state_updated (người khác thấy skin)
	matchmaking.current_room = {
		"modeId": "2v2",
		"slots": [
			{"seat": 1, "seatNumber": 1, "userId": "u1", "userName": "Bạn", "isAI": false, "isDragon": true},
			{"seat": 2, "seatNumber": 2, "userId": "u2", "userName": "Đối thủ", "isAI": false, "isDragon": false},
			{"seat": 3, "seatNumber": 3, "userId": "bot_3", "userName": "Bot 3", "isAI": true, "isDragon": true},
			{"seat": 4, "seatNumber": 4, "userId": "u4", "userName": "Khác", "isAI": false, "isDragon": false}
		]
	}
	net.my_seat = 1
	change_scene_to_file("res://scenes/hero_select.tscn")
	await scene_changed
	var draft = current_scene
	if not _fail_if_false(draft.draft_slots.size() == 4, "Phải có 4 ghế draft"): return
	draft._apply_authoritative_draft_slots([
		{"seat": 1, "seatNumber": 1, "userId": "u1", "userName": "Bạn", "isDragon": true, "isLocked": true, "heroId": 1, "heroName": "Cao Lỗ", "skinId": "skin_cao_lo", "maxHp": 4},
		{"seat": 2, "seatNumber": 2, "userId": "u2", "userName": "Đối thủ", "isDragon": false, "isLocked": true, "heroId": 47, "heroName": "Lý Thường Kiệt", "skinId": "skin_ly_thuong_kiet", "masteryTier": 8, "frameId": "mastery_gold_aura", "maxHp": 4},
		{"seat": 3, "seatNumber": 3, "userId": "bot_3", "userName": "Bot 3", "isDragon": true, "isLocked": true, "heroId": 2, "heroName": "Đào Hàn", "skinId": "default", "maxHp": 4},
		{"seat": 4, "seatNumber": 4, "userId": "u4", "userName": "Khác", "isDragon": false, "isLocked": true, "heroId": 3, "heroName": "Thi Sách", "skinId": "default", "maxHp": 4}
	], true)
	if not _fail_if_false(draft.draft_slots[1]["skinId"] == "skin_ly_thuong_kiet", "Draft_slots phải lưu skinId ghế 2 khi DRAFT_COMPLETED"): return

	draft.is_draft_active = true
	draft._on_draft_completed()
	await scene_changed
	var battle = current_scene
	if not _fail_if_false(battle.scene_file_path == "res://scenes/battle_2v2.tscn", "Phải chuyển sang battle_2v2.tscn"): return
	if not _fail_if_false(battle.generals_data[2].avatar_node.mastery_frame_id == "mastery_gold_aura", "Viền Công Huân ghế đối thủ phải xuất hiện ngay khi vào bàn"): return
	if not _fail_if_false(battle.generals_data[1]["skin_id"] == "skin_cao_lo", "Bàn đấu phải lưu skin_id ghế 1"): return
	if not _fail_if_false(battle.generals_data[2]["skin_id"] == "skin_ly_thuong_kiet", "Bàn đấu phải lưu skin_id ghế 2"): return
	if not _fail_if_false(battle.generals_data[1]["avatar_node"].portrait_rect.texture == cao_lo_skin_tex, "Bàn đấu ghế 1 phải hiện skin_cao_lo"): return
	if not _fail_if_false(battle.generals_data[2]["avatar_node"].portrait_rect.texture == ltk_skin_tex, "Bàn đấu ghế 2 phải hiện skin_ly_thuong_kiet của đối thủ"): return

	var built_players: Array = battle._build_initial_server_players()
	if not _fail_if_false(built_players.size() == 4, "Phải dựng đủ 4 người chơi"): return
	if not _fail_if_false(built_players[0]["skinId"] == "skin_cao_lo" and built_players[1]["skinId"] == "skin_ly_thuong_kiet", "_build_initial_server_players phải mang theo skinId"): return

	var dao_han_skin_tex: Texture2D = hdb.get_skin_texture(2, "skin_dao_han")
	if not _fail_if_false(dao_han_skin_tex != null, "Texture skin_dao_han phải tồn tại"): return
	battle.is_network_mode = true
	battle._on_network_game_state_updated({
		"players": [
			{"seat": 1, "hp": 4, "maxHp": 4, "heroId": "HERO_1", "skinId": "skin_cao_lo"},
			{"seat": 2, "hp": 4, "maxHp": 4, "heroId": "HERO_47", "skinId": "skin_ly_thuong_kiet"},
			{"seat": 3, "hp": 4, "maxHp": 4, "heroId": "HERO_2", "skinId": "skin_dao_han"},
			{"seat": 4, "hp": 4, "maxHp": 4, "heroId": "HERO_3", "skinId": "default"}
		]
	})
	if not _fail_if_false(battle.generals_data[3]["avatar_node"].portrait_rect.texture == dao_han_skin_tex, "STATE_UPDATE từ server phải cập nhật được skin của ghế khác"): return

	# Khôi phục trạng thái trang phục ban đầu trước khi thoát
	hdb.apply_equipped_skins_map(prev_skins)
	auth.equipped_skins = prev_auth_skins

	battle._stop_test_audio()
	battle.queue_free()
	await create_timer(0.2).timeout
	print("test_hero_skins: PASS")
	quit(0)
