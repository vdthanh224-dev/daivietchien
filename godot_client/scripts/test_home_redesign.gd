extends SceneTree

# --headless --path . --script res://scripts/test_home_redesign.gd -- --screenshot-test-offline
# Add --capture-redesign with a rendering driver to save real screenshots.
func _initialize() -> void:
	call_deferred("_run")
	create_timer(90).timeout.connect(func(): quit(1))

func _settle() -> void:
	for frame in range(6): await process_frame

func _inside(control: Control, bounds: Rect2, caption: String) -> void:
	var rect := control.get_global_rect()
	if not bounds.grow(1).encloses(rect):
		push_error("%s outside screen: %s in %s" % [caption, rect, bounds])
		quit(1)

func _capture(stem: String) -> void:
	if not "--capture-redesign" in OS.get_cmdline_user_args(): return
	await RenderingServer.frame_post_draw
	assert(root.get_texture().get_image().save_png("res://.review/ui-redesign-%s.png" % stem) == OK)

func _check_matchmaking(home) -> bool:
	home._start_2v2_matchmaking()
	var search: Control = home._matchmaking_content
	var badge: Button = home._matchmaking_badge
	var started_at: int = home.mm_search_started_at_ms
	assert(home.is_matchmaking_active and search.is_visible_in_tree() and not badge.is_visible_in_tree())
	home._minimize_matchmaking()
	await _settle()
	assert(home.is_matchmaking_active and not home.modal_overlay.visible)
	assert(badge.is_visible_in_tree() and not search.is_visible_in_tree())
	var deadline := Time.get_ticks_msec() + 2500
	while badge.text.ends_with("00:00") and Time.get_ticks_msec() < deadline:
		await create_timer(0.1).timeout
	assert(not badge.text.ends_with("00:00"), "Minimized matchmaking timer stopped")
	for dimensions in [Vector2i(915, 412), Vector2i(1280, 720)]:
		root.size = dimensions
		await _settle()
		_inside(badge, Rect2(Vector2.ZERO, root.get_visible_rect().size), "Minimized matchmaking")
		assert(not badge.get_global_rect().intersects(home._home_profile.get_global_rect()), "Minimized matchmaking overlaps the profile")
		assert(not badge.get_global_rect().intersects(home._home_utilities.get_global_rect()), "Minimized matchmaking overlaps the utilities")
		await _capture("matchmaking-minimized-%dx%d" % [dimensions.x, dimensions.y])
	home._show_profile_bg_selection_modal()
	assert(home.modal_overlay.visible and home.is_matchmaking_active)
	await home._hide_modal()
	assert(badge.is_visible_in_tree() and home.is_matchmaking_active)
	badge.pressed.emit()
	assert(search.is_visible_in_tree() and home._matchmaking_content == search)
	assert(not badge.is_visible_in_tree())
	home._minimize_matchmaking()
	home._set_home_mode("dynasty_8", "Vương Triều 8 người")
	home.battle_cta_btn.pressed.emit()
	assert(search.is_visible_in_tree() and home.mm_search_started_at_ms == started_at and home._matchmaking_mode == "2v2")
	home._cancel_2v2_matchmaking()
	await create_timer(0.25).timeout
	assert(not home.is_matchmaking_active and not home.modal_overlay.visible and not badge.is_visible_in_tree())
	return true

func _check_matchmaking_modes(home) -> bool:
	for row in [["2v2", "2v2", 4], ["dynasty_5", "Vương Triều 5", 5], ["dynasty_8", "Vương Triều 8", 8], ["brawl_weekly", "Loạn Đấu Tuần", 4], ["boss_coop", "Hộ Quốc Công", 3]]:
		var mode: String = row[0]
		var caption: String = row[1]
		var target: int = row[2]
		if mode == "boss_coop":
			home._start_2v2_matchmaking(mode)
		else:
			home._set_home_mode(mode, caption)
			home.battle_cta_btn.pressed.emit()
		assert(home.is_matchmaking_active and home._matchmaking_mode == mode, mode)
		var search: Control = home._matchmaking_content
		var status := search.find_child("MatchmakingStatus", true, false) as Label
		assert(status != null and status.text == "Đang tìm trận · 1/%d người" % target, mode)
		var slots: Array[Dictionary] = []
		for seat in range(1, (4 if mode == "boss_coop" else target) + 1):
			var user_id := "tester_%d" % seat if seat <= 2 else ("bot_boss" if mode == "boss_coop" and seat == 4 else "")
			slots.append({"seatNumber": seat, "userId": user_id, "isEmpty": user_id.is_empty()})
		home._update_matchmaking_status_count(status, {"modeId": mode, "slots": slots})
		assert(status.text == "Đang tìm trận · 2/%d người" % target, mode)
		home._minimize_matchmaking()
		var badge: Button = home._matchmaking_badge
		assert(badge.is_visible_in_tree() and badge.text.contains(caption) and badge.text.ends_with("00:00"), badge.text)
		badge.pressed.emit()
		assert(home._matchmaking_content == search and search.is_visible_in_tree() and home._matchmaking_mode == mode, mode)
		if mode == "dynasty_8" and "--capture-redesign" in OS.get_cmdline_user_args():
			root.size = Vector2i(915, 412)
			await create_timer(0.25).timeout
			await _capture("matchmaking-dynasty-8-915x412")
			home._minimize_matchmaking()
			await _settle()
			await _capture("matchmaking-dynasty-8-minimized-915x412")
			badge.pressed.emit()
			root.size = Vector2i(1280, 720)
			await _settle()
		home._cancel_2v2_matchmaking()
		await create_timer(0.25).timeout
		assert(not home.is_matchmaking_active and not badge.is_visible_in_tree(), mode)

	root.size = Vector2i(640, 360)
	await _settle()
	var party := {"code": "ABC123", "modeId": "dynasty_8", "targetPlayerCount": 8, "hostUserId": "party_host"}
	home._on_custom_room_matchmaking(party)
	assert(home.is_matchmaking_active and home._matchmaking_mode == party.modeId and home._party_match_code == party.code)
	await create_timer(0.25).timeout
	assert(home.modal_title_label.text.contains(party.code))
	_inside(home.modal_panel, Rect2(Vector2.ZERO, root.get_visible_rect().size), "Private matchmaking modal")
	var party_content: Control = home._matchmaking_content
	var modal_bounds: Rect2 = home.modal_scroll.get_global_rect()
	for button in party_content.find_children("*", "Button", true, false):
		_inside(button, modal_bounds, "Private matchmaking action")
	_inside(party_content.find_child("MatchmakingStatus", true, false), modal_bounds, "Private matchmaking status")
	home._minimize_matchmaking()
	assert(home._matchmaking_badge.is_visible_in_tree())
	home._matchmaking_badge.pressed.emit()
	assert(home.modal_title_label.text.contains(party.code))
	home._cancel_2v2_matchmaking()
	await create_timer(0.25).timeout
	assert(not home.is_matchmaking_active and not home._matchmaking_badge.is_visible_in_tree() and home._party_match_code.is_empty())
	home._set_home_mode("2v2", "Đấu trường 2v2")
	return true

func _run() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	var account := root.get_node("AuthManager")
	var database := root.get_node("HeroDatabase")
	account.disable_session_save = true
	account.is_logged_in = true
	account.profile_sync = account.ProfileSync.READY
	account.current_level = 7
	account.current_profile_bg = 22
	account.current_user_name = "Tướng Quân"
	account.current_user_labels = ["admin"]
	var home = load("res://scenes/home.tscn").instantiate()
	var offline_home := GDScript.new()
	offline_home.source_code = """extends "res://scenes/home.gd"
func _run_2v2_matchmaking_loop(_status_lbl: Label, _timer_lbl: Label, _slot_nodes: Array, _mode_id: String = "2v2", _target_player_count: int = 4, _custom_match_payload: Dictionary = {}) -> void:
	pass
"""
	assert(offline_home.reload() == OK)
	home.set_script(offline_home)
	root.add_child(home)
	current_scene = home
	await _settle()
	assert(home._active_hero_id == 22 and home._home_hero_name.text == "Ngô Quyền")
	assert(home.hero_sprite.texture == home._top_avatar_rect.texture)
	assert(home._home_campaign_status.text.contains("Lv.8"))
	account.current_profile_bg = 9
	account.profile_updated.emit()
	assert(home._active_hero_id == 9 and home._home_hero_name.text == "Triệu Thị Trinh")
	assert(home.hero_sprite.texture == database.get_skin_texture(9, database.get_equipped_skin_id(9)))
	account.current_profile_bg = 22
	account.profile_updated.emit()
	database.equipped_skins[22] = "skin_ngo_quyen"
	database.skin_equipped.emit(22, "skin_ngo_quyen")
	assert(home.hero_sprite.texture == database.get_skin_texture(22, "skin_ngo_quyen"))
	assert(home.hero_sprite.texture == home._top_avatar_rect.texture)
	home._select_hero_by_id(9999)
	assert(home._active_hero_id == 47 and home.hero_sprite.texture != null)
	account.profile_updated.emit()
	home._set_home_mode("dynasty_8", "Vương Triều 8 người")
	assert(home.current_selected_mode == "dynasty_8" and home._battle_card_title_lbl.text.contains("8"))
	home._set_home_mode("2v2", "Đấu trường 2v2")
	for mobile_scale in [1.0, 1.18]:
		root.get_node("UIScaleManager").current_scale = mobile_scale
		root.get_node("UIScaleManager").apply_to_scene(home)
		for dimensions in [Vector2i(640,360), Vector2i(915,412), Vector2i(1280,720), Vector2i(1920,1080)]:
			root.size = dimensions
			await _settle()
			var bounds := Rect2(Vector2.ZERO, root.get_visible_rect().size)
			for control in [home._home_profile, home._home_utilities, home._home_campaign, home.battle_cta_btn, home._home_footer, home._home_avatar_button, home.hero_sprite]:
				_inside(control, bounds, control.name)
			assert(not home._home_profile.get_global_rect().intersects(home._home_utilities.get_global_rect()), "Profile overlaps currencies")
			assert(not home._battle_card_title_lbl.get_global_rect().intersects(home.battle_cta_btn.get_global_rect()), "Title overlaps the 2v2 button")
			if home._home_battle_subtitle.visible:
				assert(not home._home_battle_subtitle.get_global_rect().intersects(home.battle_cta_btn.get_global_rect()), "Subtitle overlaps the 2v2 button")
			for label in [home._home_campaign_title, home._home_campaign_name, home._home_campaign_status]:
				_inside(label, home._home_campaign.get_global_rect(), "Campaign card text")
			assert(not home._home_campaign_title.get_global_rect().intersects(home._home_campaign_name.get_global_rect()), "Campaign title overlaps name")
			assert(not home._home_campaign_name.get_global_rect().intersects(home._home_campaign_status.get_global_rect()), "Campaign name overlaps status")
			assert(not home.battle_cta_btn.get_global_rect().intersects(home._home_mode_row.get_global_rect()), "CTA overlaps mode buttons")
			assert(not home._home_avatar_button.get_global_rect().intersects(home._home_chat.toggle_button.get_global_rect()), "Avatar button overlaps chat")
			home._show_profile_bg_selection_modal()
			await create_timer(0.25).timeout
			_inside(home.modal_panel, bounds, "Avatar chooser")
			home._hide_modal_immediate()
			await _settle()
			home._toggle_mode_drawer()
			await _settle()
			_inside(home.mode_drawer_panel, bounds, "Mode drawer")
			home._close_mode_drawer()
			if dimensions.x <= 915:
				var party_user: String = root.get_node("NetworkClient").get_party_session_user_id()
				var slots: Array[Dictionary] = []
				for seat in range(1, 9):
					slots.append({"seatNumber":seat, "userId":party_user if seat == 1 else "", "isHost":seat == 1, "isEmpty":seat != 1})
				var party: Control = home._build_custom_room_lobby_content({"code":"123456", "modeId":"dynasty_8", "memberCount":1,
					"lobbySlots":8, "matchMaxPlayers":8, "hostUserId":party_user, "slots":slots})
				home._show_modal("🏰 PHÒNG #123456 — VƯƠNG TRIỀU 8", party)
				await create_timer(0.25).timeout
				_inside(home.modal_panel, bounds, "Private room")
				for name in ["CopyRoomCode", "SwitchRoomMode", "StartRoom"]:
					var action := party.find_child(name, true, false) as Control
					assert(action != null)
					_inside(action, home.modal_scroll.get_global_rect(), name)
				home._hide_modal_immediate()
				await _settle()
			home._open_reward_hub()
			await create_timer(0.25).timeout
			_inside(home.modal_panel, bounds, "Reward hub")
			assert(home.quest_nav_btn.text == "Nhiệm vụ" and is_instance_valid(home.season_nav))
			home._hide_modal_immediate()
			await _settle()
			if mobile_scale == 1.0: await _capture("home-%dx%d" % [dimensions.x, dimensions.y])
	if not await _check_matchmaking(home) or not await _check_matchmaking_modes(home):
		quit(1)
		return
	root.size = Vector2i(640, 360)
	await _settle()
	home._home_campaign.pressed.emit()
	await create_timer(0.25).timeout
	assert(home.modal_overlay.visible and current_scene == home)
	assert(home._campaign_intro_status.text.contains("Lv.7") and home._campaign_intro_status.text.contains("Lv.8"))
	_inside(home._campaign_intro_action, home.modal_scroll.get_global_rect(), "Campaign introduction action")
	await _capture("campaign-intro-640x360")
	account.profile_sync = account.ProfileSync.FAILED
	account.profile_updated.emit()
	assert(home._campaign_intro_action.text == "Tải lại hồ sơ")
	account.current_level = 8
	account.profile_sync = account.ProfileSync.LOADING
	account.profile_updated.emit()
	assert(home._home_campaign_status.text == "Đang tải hồ sơ…")
	assert(home._campaign_intro_action.disabled)
	account.profile_sync = account.ProfileSync.READY
	account.profile_updated.emit()
	assert(home._home_campaign_status.text.contains("Vào chiến dịch"))
	assert(not home._campaign_intro_action.disabled and home._campaign_intro_action.text.contains("Vào chiến dịch"))
	account.is_logged_in = false
	home.queue_free()
	await _settle()
	root.get_node("UIScaleManager").current_scale = 1.0
	var auth = load("res://scenes/auth_login.tscn").instantiate()
	var public_login := GDScript.new()
	public_login.source_code = """extends "res://scenes/auth_login.gd"
func is_dev_machine() -> bool:
	return false
"""
	assert(public_login.reload() == OK)
	auth.set_script(public_login)
	root.add_child(auth)
	current_scene = auth
	await _settle()
	# Captures use empty credentials, keeping the local developer account private.
	auth.email_input.clear()
	auth.pass_input.clear()
	auth._set_status("", Color.WHITE)
	for mobile_scale in [1.0, 1.18]:
		root.get_node("UIScaleManager").current_scale = mobile_scale
		root.get_node("UIScaleManager").apply_to_scene(auth)
		for dimensions in [Vector2i(640,360), Vector2i(915,412), Vector2i(1280,720), Vector2i(1920,1080)]:
			root.size = dimensions
			await _settle()
			for register in [false, true]:
				auth.set_register_mode(register, false)
				await _settle()
				_inside(auth.center_auth_card, Rect2(Vector2.ZERO, root.get_visible_rect().size), "Auth card")
				assert(auth.login_scroll.get_h_scroll_bar().max_value <= auth.login_scroll.size.x + 1, "Auth form overflows horizontally")
				root.gui_release_focus()
				auth.login_scroll.scroll_vertical = 0
				await _settle()
				for field in [auth.email_input, auth.pass_input]:
					_inside(field, auth.login_scroll.get_global_rect(), "Visible login/registration field")
				if register:
					_inside(auth.name_input, auth.login_scroll.get_global_rect(), "Visible registration name")
				_inside(auth.remember_check, auth.login_scroll.get_global_rect(), "Visible remember option")
				_inside(auth.tab_track, auth.center_auth_card.get_global_rect(), "Pinned tabs")
				assert(auth.tab_register_btn.button_pressed == register)
				assert(auth.tab_login_btn.button_pressed != register)
				_inside(auth.submit_btn, auth.center_auth_card.get_global_rect(), "Pinned submit")
				assert(not auth.center_auth_card.get_global_rect().intersects(auth.get_node("FooterDisclaimer").get_global_rect()))
				if mobile_scale == 1.0:
					await _capture(("register" if register else "login") + "-%dx%d" % [dimensions.x, dimensions.y])
			auth._open_forgot_modal()
			await _settle()
			_inside(auth.forgot_pass_modal, Rect2(Vector2.ZERO, root.get_visible_rect().size), "Forgot password")
			auth._hide_all_modals()
	root.size = Vector2i(915,412)
	await _settle()
	auth.set_process(false)
	auth.pass_input.grab_focus()
	await _settle()
	auth.is_keyboard_mode = true
	auth._keyboard_inset = 150.0 / root.size.y * root.get_visible_rect().size.y
	auth._update_auth_card_layout()
	await _settle()
	assert(not auth.title_brand_center.visible)
	auth.login_scroll.ensure_control_visible(auth.pass_input)
	await _settle()
	_inside(auth.submit_btn, auth.center_auth_card.get_global_rect(), "Keyboard submit")
	auth.queue_free()
	await _settle()
	print("PASS home avatar/skin sync, fallback, modes, minimized matchmaking, Lv.8, mobile/PC bounds, reward navigation and auth/recovery/keyboard")
	quit()
