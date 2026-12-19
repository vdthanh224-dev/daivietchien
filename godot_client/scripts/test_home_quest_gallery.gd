extends SceneTree

# Run with --headless --script res://scripts/test_home_quest_gallery.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")

func _button(parent: Node, caption: String) -> Button:
	for button in parent.find_children("*", "Button", true, false):
		if button.text == caption and button.is_visible_in_tree():
			return button
	return null

func _check_lotus(avatar: Control) -> void:
	assert(avatar.lotus_container.is_visible_in_tree(), "Dải hoa sen máu bị ẩn")
	assert(avatar.max_hp > 0 and avatar.lotus_container.get_child_count() == avatar.max_hp)
	for i in range(avatar.max_hp):
		assert(avatar.lotus_container.get_child(i).texture == (avatar.LOTUS_FULL_TEX if i < avatar.current_hp else avatar.LOTUS_EMPTY_TEX))

func _select(button: Button) -> void:
	button.button_pressed = true
	button.button_group.pressed.emit(button)

func _capture(stem: String) -> void:
	if "--capture-gallery" in OS.get_cmdline_user_args():
		await create_timer(0.25).timeout
		await RenderingServer.frame_post_draw
		var target := OS.get_environment("TEMP").path_join(stem + ".png")
		assert(root.get_texture().get_image().save_png(target) == OK)
		print("[CAPTURE] ", target)

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	if "--test-mobile-ui" in OS.get_cmdline_user_args():
		await _check_mobile_ui()
		return
	var home = load("res://scenes/home.tscn").instantiate()
	# Load after autoloads are ready. Exercise the real buttons without joining a public queue.
	var offline_home := GDScript.new()
	offline_home.source_code = """extends "res://scenes/home.gd"
func _run_2v2_matchmaking_loop(_status: Label, _timer: Label, _slots: Array, _mode: String = "2v2", _count: int = 4, _payload: Dictionary = {}) -> void:
	pass
"""
	assert(offline_home.reload() == OK)
	home.set_script(offline_home)
	var net := root.get_node("NetworkClient")
	net.return_battle_mode = "dynasty_5"
	net.queue_next_match = true
	root.add_child(home)
	current_scene = home
	assert(home.current_selected_mode == "dynasty_5" and home.is_matchmaking_active and "5 NGƯỜI" in home.modal_title_label.text)
	assert(net.return_battle_mode.is_empty() and not net.queue_next_match)
	home._cancel_2v2_matchmaking()
	await create_timer(1.1).timeout
	assert(home.current_selected_mode == "dynasty_5")
	home._show_fullscreen_heroes()
	await process_frame
	var gallery: Control = home._fullscreen_heroes_panel
	var grid: GridContainer = gallery.find_children("*", "GridContainer", true, false)[0]
	var search: LineEdit = gallery.find_children("*", "LineEdit", true, false)[0]
	var status := _button(gallery, "Có thể đột phá")
	assert(grid.columns == 4 and grid.get_child_count() == 100)
	assert(grid.get_node("Hero2").find_child("HeroStatus", true, false).text == "Chưa sở hữu")
	var roster_view: ScrollContainer = home._heroes_gallery_scroll
	var touch := InputEventScreenTouch.new()
	touch.position = grid.get_child(0).get_global_rect().get_center()
	touch.pressed = true
	root.push_input(touch, true)
	var drag := InputEventScreenDrag.new()
	drag.position = touch.position - Vector2(0, 95)
	drag.relative = Vector2(0, -95)
	root.push_input(drag, true)
	touch.pressed = false
	touch.position = drag.position
	root.push_input(touch, true)
	await process_frame
	assert(roster_view.scroll_vertical > 0 and not gallery.has_node("HeroDetailPopup"))
	roster_view.scroll_vertical = 0
	await _capture("dvc-kho-tuong")
	var auth := root.get_node("AuthManager")
	auth.hero_shards["47"] = auth.UPGRADE_LV2_SHARDS_COST
	auth.current_silver = auth.UPGRADE_LV2_SILVER_COST - 1
	_select(status)
	assert(grid.get_children().all(func(c): return not c.visible))
	assert(_button(gallery, "Xóa bộ lọc") != null)
	auth.current_silver += 1
	auth.profile_updated.emit()
	search.text = "ly thuong kiet"
	search.text_changed.emit(search.text)
	var results := grid.get_children().filter(func(c): return c.visible)
	assert(results.size() == 1)
	var hero_button: Button = results[0].find_children("*", "Button", true, false)[0]
	assert(hero_button.tooltip_text == "Lý Thường Kiệt")
	var db := root.get_node("HeroDatabase")
	var faction_name: String = db.get_hero(47).faction
	var stats := results[0].find_child("HeroStats", true, false) as Label
	var skills := results[0].find_child("HeroSkills", true, false) as Label
	var hp: Dictionary = db.get_hero_hp_stats(47)
	assert(stats.is_visible_in_tree() and stats.text == "%s · %d/%d máu" % [faction_name, hp.starting_hp, hp.max_hp])
	assert(skills.is_visible_in_tree() and not skills.text.is_empty() and skills.text == db.get_skill_summary(47))
	assert(skills.size.y >= skills.get_theme_font("font").get_height(skills.get_theme_font_size("font_size")) and skills.get_visible_line_count() > 0)
	assert(results[0].find_child("HeroStatus", true, false).text == "Level 1")
	var faction := _button(gallery, faction_name)
	_select(faction)
	assert(faction.button_pressed and results[0].visible)
	hero_button.pressed.emit()
	var detail := gallery.get_node("HeroDetailPopup")
	var equipped: String = db.get_equipped_skin_id(47)
	await process_frame
	var strip := detail.find_child("SkinStrip", true, false) as ScrollContainer
	assert(strip.is_visible_in_tree() and _button(detail, "Kỹ năng").button_pressed)
	var previews := strip.find_children("*", "Button", true, false)
	assert(previews.size() == db.get_hero_skins(47).size() and previews.size() >= 2)
	for preview in previews:
		var tier: Label = preview.get_node("SkinTier")
		assert(tier.text == "thường" and tier.get_theme_color("font_color") == Color("#75baff"))
	var art := detail.find_child("HeroPortrait", true, false) as TextureRect
	var alternate: String = db.get_hero_skins(47)[1].id
	_select(previews[1])
	assert(art.texture != null and art.texture == db.get_skin_texture(47, alternate))
	assert(detail.find_child("EquipSkin", true, false).disabled and not db.is_skin_owned(47, alternate))
	await _capture("dvc-ho-so-tuong")
	_button(detail, "Ngoại trang").pressed.emit()
	assert(strip.is_visible_in_tree() and _button(detail, "Ngoại trang").button_pressed)
	assert(db.get_equipped_skin_id(47) == equipped)
	assert(detail.find_children("*", "Label", true, false).any(func(l): return l.text.begins_with("Xem thử ·") and l.is_visible_in_tree()))
	_button(detail, "Đột phá").pressed.emit()
	await process_frame
	assert(detail.find_children("*", "Button", true, false).all(func(b): return "Quy đổi" not in b.text))
	_button(detail, "✕").pressed.emit()
	await create_timer(0.2).timeout
	assert(not gallery.has_node("HeroDetailPopup") and search.text == "ly thuong kiet" and status.button_pressed and results[0].visible)
	auth.hero_levels["47"] = 2
	auth.profile_updated.emit()
	hp = db.get_hero_hp_stats(47, 2)
	assert(stats.text == "%s · %d/%d máu" % [faction_name, hp.starting_hp, hp.max_hp])
	assert(not results[0].visible)
	assert(results[0].find_child("HeroStatus", true, false).text == "Level 2")
	_select(_button(gallery, "Tất cả"))
	_select(_button(gallery, "Mọi phe"))
	search.clear()
	search.text_changed.emit("")
	await process_frame
	var scroll: ScrollContainer = home._heroes_gallery_scroll
	scroll.scroll_vertical = 380
	var previous_row := scroll.scroll_vertical
	assert(previous_row > 0)
	var row_button: Button = grid.get_child(grid.columns * 3).find_children("*", "Button", true, false)[0]
	row_button.pressed.emit()
	_button(gallery.get_node("HeroDetailPopup"), "✕").pressed.emit()
	await create_timer(0.2).timeout
	assert(scroll.scroll_vertical == previous_row)
	_button(gallery, "✕ ĐÓNG").pressed.emit()
	await create_timer(0.25).timeout
	home._show_28_heroes_modal()
	await process_frame
	var temple: Control = home._fullscreen_heroes_panel
	var temple_grid := temple.find_children("*", "GridContainer", true, false)[0] as GridContainer
	assert(temple_grid.get_child_count() == 50 and not temple_grid.has_node("Hero51"))
	_button(temple, "✕ ĐÓNG").pressed.emit()
	await create_timer(0.2).timeout
	var audio := root.get_node("AudioManager")
	var original_motion: bool = audio.reduced_motion
	var original_muted: bool = audio.is_muted
	var original_sfx_volume: float = audio.sfx_volume
	audio.is_muted = false
	audio.sfx_volume = maxf(audio.sfx_volume, 0.5)
	var loot := {"hero": db.get_hero(47), "hero_name": "Lý Thường Kiệt", "id": 47, "shards_gain": 5, "is_new": false}
	var awards := [0]
	var count_award := func(player: Node):
		if player is AudioStreamPlayer and player.stream == audio.clips.get("sfx_victory"):
			awards[0] += 1
	audio.child_entered_tree.connect(count_award)
	var new_hero := loot.duplicate()
	new_hero.is_new = true
	for reduced in [false, true]:
		audio.reduced_motion = reduced
		home._play_gacha_reveal_animation([loot, new_hero, new_hero, loot, loot], 5, true)
		var reveal: Control = home._gacha_reveal_layer
		var skip := _button(reveal, "Hiện tất cả")
		assert((skip == null) == reduced)
		if skip:
			skip.pressed.emit()
		var cards = reveal.find_children("*", "HBoxContainer", true, false).filter(func(row): return row.get_child_count() == 5 and row.get_child(0) is PanelContainer)
		assert(cards.size() == 1 and cards[0].get_children().all(func(c): return c.modulate.a == 1 and c.scale == Vector2.ONE))
		assert(awards[0] == (2 if reduced else 1))
		_button(reveal, "Về túi đồ").pressed.emit()
		assert(home._gacha_reveal_layer == null and "TÚI ĐỒ" in home.modal_title_label.text)
		await process_frame
	home._hide_modal_immediate()
	home._show_fullscreen_than_dien()
	await process_frame
	var td: Control = home._fullscreen_than_dien_panel
	var roll10 := _button(td, "🌟 HIỆU TRIỆU 10 LẦN\n(Tiêu hao: 10 Vé Quay)")
	assert(roll10 != null and _button(td, "🌟 HIỆU TRIỆU 5 LẦN\n(Tiêu hao: 5 Vé Quay)") == null)
	await _capture("than-dien-10")
	auth.current_hero_tickets = 10
	roll10.pressed.emit()
	await process_frame
	var rev10: Control = home._gacha_reveal_layer
	assert(rev10 != null and _button(rev10, "Quay Tiếp 10 Lần (10 Vé)") != null)
	var rows10 = rev10.find_children("*", "HBoxContainer", true, false).filter(func(row): return row.get_child_count() == 5 and row.get_child(0) is PanelContainer)
	assert(rows10.size() == 2)
	await _capture("ket-qua-trieu-hoi-10")
	_button(rev10, "Về Thần Điện").pressed.emit()
	await process_frame
	if is_instance_valid(home._fullscreen_than_dien_panel):
		_button(home._fullscreen_than_dien_panel, "✖").pressed.emit()
		await process_frame
	audio.child_entered_tree.disconnect(count_award)
	audio.reduced_motion = original_motion
	audio.is_muted = original_muted
	audio.sfx_volume = original_sfx_volume
	home._open_quests_modal()
	var claim := _button(home.modal_content_container, "🎁  NHẬN TẤT CẢ")
	assert(not claim.disabled)
	claim.pressed.emit()
	await process_frame
	assert(root.get_node("DailyQuestSystem").get_activity_points() == 10)
	assert(_button(home.modal_content_container, "🎁  NHẬN TẤT CẢ").disabled)
	assert(root.get_node("DailyQuestSystem").quest_def("practice").is_empty())
	assert(_button(home, "TẬP HUẤN") == null)
	_button(home.modal_content_container, "Tìm trận 2v2").pressed.emit()
	assert(home.is_matchmaking_active and "2v2" in home.modal_title_label.text)
	home._cancel_matchmaking_internal()
	await create_timer(1.1).timeout
	home._open_quests_modal()
	assert(_button(home.modal_content_container, "Vào đấu tập") == null)
	_button(home.modal_content_container, "Tìm trận 2v2").pressed.emit()
	assert(home.is_matchmaking_active)
	home._cancel_matchmaking_internal()
	home._hide_modal_immediate()
	home._toggle_mode_drawer()
	assert(_button(home.mode_drawer_panel, "Đấu tập 2v2 — Đấu với máy") == null)
	var guide_btn := _button(home.mode_drawer_panel, "Hướng Dẫn Tân Thủ — Hướng Dẫn Cơ Bản")
	assert(guide_btn != null)
	guide_btn.pressed.emit()
	assert(home._battle_card_title_lbl.text == "Hướng dẫn")
	home.battle_cta_btn.pressed.emit()
	await scene_changed
	assert(current_scene.scene_file_path == "res://scenes/tutorial_battle.tscn")
	_check_lotus(current_scene.player_avatar)
	_check_lotus(current_scene.boss_avatar)
	var net_client := root.get_node("NetworkClient")
	var mm := root.get_node("AppwriteMatchmaking")
	net_client.active_mode_id = "dynasty_8"
	net_client.my_seat = 1
	mm.current_room = {"modeId":"dynasty_8","slots":[
		{"seat":1,"userId":"u1","heroId":"HERO_47","isAI":false},
		{"seat":2,"userId":"u2","heroId":"HERO_1","isAI":true},
		{"seat":3,"userId":"u3","heroId":"HERO_3","isAI":true},
		{"seat":4,"userId":"u4","heroId":"HERO_2","isAI":true},
	]}
	mm.draft_slots.clear()
	change_scene_to_file("res://scenes/battle_2v2.tscn")
	await scene_changed
	assert(current_scene.scene_file_path == "res://scenes/battle_2v2.tscn")
	for avatar in current_scene.battle_seat_nodes.values():
		_check_lotus(avatar)
	assert(current_scene._damage_leaders({}).is_empty())
	assert(current_scene._damage_leaders({"1":{"damageDealt":0}}).is_empty())
	assert(current_scene._damage_leaders({"1":{"damageDealt":4}, 2:{"damageDealt":4}, "3":{"damageDealt":3}}) == [1, 2])
	current_scene.battle_mode_id = "dynasty_8"
	current_scene.pending_match_result = {"matchId":"offline-end", "isWinner":false, "silver":75, "exp":0}
	current_scene._show_victory_defeat_modal(false)
	var silver_before: int = auth.current_silver
	assert(current_scene._claim_match_reward() and not current_scene._claim_match_reward())
	_button(current_scene.victory_defeat_modal, "Tìm trận tiếp").pressed.emit()
	assert(auth.current_silver == silver_before + 75 and net.return_battle_mode == "dynasty_8" and net.queue_next_match)
	net.queue_next_match = false
	await scene_changed
	net_client.active_mode_id = "2v2"
	mm.current_room = {"modeId":"2v2","slots":[
		{"seat":1,"userId":"u1","heroId":"HERO_47","isAI":false},
		{"seat":2,"userId":"u2","heroId":"HERO_1","isAI":true},
		{"seat":3,"userId":"u3","heroId":"HERO_3","isAI":true},
		{"seat":4,"userId":"u4","heroId":"HERO_2","isAI":true},
	]}
	mm.draft_slots.clear()
	change_scene_to_file("res://scenes/battle_2v2.tscn")
	await scene_changed
	var battle = current_scene
	battle.is_player_turn = true
	battle.current_turn_seat = 1
	battle.generals_data[2].equipped_weapon = "Kiếm Thuận Thiên"
	battle.generals_data[2].equipment_cards = [battle._get_showcase_card_info("Kiếm Thuận Thiên")]
	for check_card in ["Trảm", battle.BORROW_SWORD]:
		battle._clear_normal_hand_selection()
		battle._add_card_to_player_hand(battle._get_showcase_card_info(check_card))
		var card = battle.hand_container.get_child(-1)
		card.click_button.pressed.emit()
		if check_card == "Trảm":
			battle._on_general_avatar_clicked(3)
			assert("Ngoài tầm" in battle.desc_text.text and battle.card_play_btn.disabled)
			battle._on_general_avatar_clicked(2)
			assert(not battle.card_play_btn.disabled)
		else:
			battle._on_general_avatar_clicked(2)
			assert("2/2" in battle.card_play_btn.text and battle.card_play_btn.disabled)
			battle._on_general_avatar_clicked(4)
			assert(battle.borrow_sword_target_seat == 4 and not battle.card_play_btn.disabled)
	battle._on_return_home_clicked()
	await scene_changed
	var matchmaking := root.get_node("AppwriteMatchmaking")
	for count in [4, 5, 8]:
		var slots := []
		for i in range(count):
			slots.append({"seat":i + 1, "seatNumber":i + 1, "userId":"test_%d" % i, "isAI":i != 0})
		matchmaking.current_room = {"modeId":"2v2" if count == 4 else "dynasty_%d" % count, "slots":slots}
		change_scene_to_file("res://scenes/hero_select.tscn")
		await scene_changed
		var draft = current_scene
		assert(draft.draft_slots.size() == count and not draft.inspecting_hero.is_empty())
		var search_box: LineEdit = draft.find_children("*", "LineEdit", true, false)[0]
		var previous_id: int = draft.inspecting_hero.id
		var typed := str(previous_id)
		search_box.text_changed.emit(typed)
		assert(draft.hero_card_nodes[previous_id].visible)
		assert(draft.hero_card_nodes.values().filter(func(c): return c.visible).size() == 1)
		search_box.text_changed.emit("ly thuong kiet")
		assert(draft._hero_matches_draft_filter(db.get_hero(47)))
		search_box.text_changed.emit("không-tồn-tại")
		assert(draft.draft_empty_hint.visible and not draft.is_player_locked)
		draft.draft_empty_hint.pressed.emit()
		assert(not draft.draft_empty_hint.visible and draft.inspecting_hero.id == previous_id and not draft.is_player_locked)
		draft.is_draft_active = true
		draft._on_draft_completed()
		await scene_changed
		assert(current_scene.battle_seat_count == count and current_scene.scene_file_path == "res://scenes/battle_2v2.tscn")
		for avatar in current_scene.battle_seat_nodes.values():
			_check_lotus(avatar)
	print("[TEST PASS] Gallery, skins, gacha, quests, rewards, both lessons and 4/5/8-seat draft launch; lotus HP in practice, all tables and tutorial")
	current_scene._stop_test_audio()
	current_scene.queue_free()
	await create_timer(0.3).timeout
	quit()

func _check_mobile_ui() -> void:
	var scale_manager := root.get_node("UIScaleManager")
	scale_manager.current_scale = scale_manager.MOBILE_SCALE
	var login = load("res://scenes/auth_login.tscn").instantiate()
	var simulated := GDScript.new()
	simulated.source_code = """extends "res://scenes/auth_login.gd"
var test_inset := 0.0
func _visible_keyboard_inset() -> float:
	return test_inset
func is_dev_machine() -> bool:
	return false
"""
	assert(simulated.reload() == OK)
	login.set_script(simulated)
	root.add_child(login)
	current_scene = login
	await process_frame
	login.email_input.grab_focus()
	login.test_inset = login.get_viewport_rect().size.y * 0.55
	login.email_input.text_submitted.emit("test@example.invalid")
	await create_timer(0.35).timeout
	assert(login.pass_input.has_focus() and login.pass_input.secret)
	_assert_readable_field(login, login.pass_input, login.login_scroll)
	login.set_register_mode(true)
	await create_timer(0.3).timeout
	login.name_input.insert_text_at_caret("Nguyễn Ánh")
	assert(login.name_input.text == "Nguyễn Ánh")
	_assert_readable_field(login, login.name_input, login.login_scroll)
	login._open_forgot_modal()
	await create_timer(0.4).timeout
	_assert_readable_field(login, login.forgot_email_input, login.recovery_scroll)
	login._switch_to_reset_view()
	login.new_pass_input.grab_focus()
	login.new_pass_input.text_submitted.emit("")
	await create_timer(0.35).timeout
	assert(login.confirm_pass_input.has_focus() and login.confirm_pass_input.secret)
	_assert_readable_field(login, login.confirm_pass_input, login.recovery_scroll)
	login._handle_outside_tap(login.confirm_pass_input.get_global_rect().get_center())
	assert(login.confirm_pass_input.has_focus())
	login._hide_all_modals()
	await process_frame
	assert(not login.is_keyboard_mode and not login.forgot_pass_modal.visible)
	change_scene_to_file("res://scenes/tutorial_battle.tscn")
	await scene_changed
	var battle = current_scene
	battle.start_tutorial_btn.pressed.emit()
	await create_timer(0.25).timeout
	assert(not battle.spotlight_overlay.is_visible_in_tree())
	var tap := InputEventMouseButton.new()
	tap.button_index = MOUSE_BUTTON_LEFT
	tap.position = battle.player_avatar.info_btn.get_global_rect().get_center()
	tap.pressed = true
	root.push_input(tap, true)
	tap.pressed = false
	root.push_input(tap, true)
	await create_timer(0.3).timeout
	var modal = battle.general_info_modal
	assert(modal.is_visible_in_tree() and modal.pages.current_tab == 0)
	assert(modal.z_index > battle.player_avatar.skill_button_stack.z_index)
	assert(modal.skills_container.get_child_count() > 0)
	if "--capture-gallery" in OS.get_cmdline_user_args():
		await _capture("dvc-mobile-ky-nang")
	for i in range(12):
		modal.skills_container.add_child(modal._create_skill_card_ui("Kỹ năng %d" % i, "Mô tả nhiều dòng. ".repeat(15), ""))
	await process_frame
	await process_frame
	var view: ScrollContainer = modal.skills_scroll
	var touch := InputEventScreenTouch.new()
	touch.index = 2
	touch.position = view.get_global_rect().get_center()
	touch.pressed = true
	root.push_input(touch, true)
	var drag := InputEventScreenDrag.new()
	drag.index = 3
	drag.position = touch.position - Vector2(0, 100)
	root.push_input(drag, true)
	assert(view.scroll_vertical == 0)
	drag.index = touch.index
	drag.position = touch.position - Vector2(0, view.get_v_scroll_bar().max_value)
	root.push_input(drag, true)
	assert(view.scroll_vertical > 0 and view.scroll_vertical >= view.get_v_scroll_bar().max_value - view.get_v_scroll_bar().page - 1)
	touch.pressed = false
	root.push_input(touch, true)
	modal.pages.current_tab = 1
	await process_frame
	assert(modal.loadout_scroll.is_visible_in_tree(), "Trang bị is hidden after tab change: tab=%d, count=%d, modal=%s" % [modal.pages.current_tab, modal.pages.get_tab_count(), modal.visible])
	modal.close_x_btn.pressed.emit()
	await create_timer(0.25).timeout
	battle.boss_avatar.info_btn.pressed.emit()
	await create_timer(0.3).timeout
	assert(modal.pages.current_tab == 0 and view.scroll_vertical == 0)
	root.get_node("AudioManager").stop_bgm()
	battle.queue_free()
	await create_timer(0.3).timeout
	print("[TEST PASS] Mobile keyboard, Vietnamese input, recovery, battle info tabs and finger scrolling")
	quit()

func _assert_readable_field(form: Control, field: LineEdit, scroll: ScrollContainer) -> void:
	var bounds := field.get_global_rect()
	var clip := scroll.get_global_rect().grow(1)
	assert(clip.encloses(bounds), "Focused input outside scroll area: %s" % field.name)
	assert(bounds.end.y <= form.get_viewport_rect().size.y - float(form.get("test_inset")) + 1, "Keyboard overlaps %s" % field.name)
