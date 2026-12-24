extends SceneTree

# Run with --screenshot-test-offline --seat=1. Add --capture-detail with a display to save the panels.
func _initialize() -> void:
	call_deferred("_run")
	create_timer(30).timeout.connect(func(): quit(1))

func _run() -> void:
	root.get_node("AuthManager").disable_session_save = true
	var audio := root.get_node("AudioManager")
	audio.reduced_motion = true
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	var board = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(board)
	var g: Dictionary = board.generals_data[2]
	g.merge({
		"name":"Cao Lỗ", "hero_id":1, "hero_level":8, "skin_id":"skin_cao_lo",
		"hero_data":{}, "hp":2, "max_hp":5, "hand_count":4, "is_chained":true,
		"equipped_weapon":"8 Trắng Kiếm Thuận Thiên", "has_cat_luong":true,
		"has_tram_ao":true, "isDragon":false, "role":"REBEL"
	}, true)
	var db := root.get_node("HeroDatabase")
	g.avatar_node.portrait_rect.texture = db.get_skin_texture(1, "skin_cao_lo")
	var modal = board.general_info_modal
	for dimensions in [Vector2i(390, 844), Vector2i(640, 360), Vector2i(915, 412), Vector2i(1280, 720)]:
		root.size = dimensions
		await process_frame
		g.avatar_node.info_clicked.emit()
		await process_frame
		await process_frame
		var panel: Control = modal.modal_box
		var content: Control = panel.get_node("Margin/VBox/ContentHBox")
		assert(content is BoxContainer and (content as BoxContainer).vertical == (dimensions.x < 700 and dimensions.y > dimensions.x), "Hero details should stack only on narrow portrait screens at %s" % dimensions)
		var bounds := content.get_global_rect().grow(1)
		assert(Rect2(Vector2.ZERO, Vector2(root.size)).encloses(panel.get_global_rect()), "Panel overflow at %s" % dimensions)
		assert(bounds.encloses(modal.portrait_card.get_global_rect()) and bounds.encloses(modal.stats_panel.get_global_rect()), "Left column overflow at %s" % dimensions)
		assert(modal.skills_scroll.size.y >= 140 and modal.get_node("%CloseXBtn").size.y >= 44)
		assert(modal.hero_portrait.texture == g.avatar_node.portrait_rect.texture and modal.hero_portrait.texture != null)
		assert(modal.level_badge.level == 8 and modal.get_node("%Lotuses").get_child_count() == 5)
		assert(modal.get_node("%StatusText").text == "Đang bị xích")
		assert("Tầm đánh" in modal.get_node("%Range").text and "4 lá" in modal.get_node("%Hand").text)
		await _capture("ky-nang", dimensions)
		modal.pages.current_tab = 1
		await process_frame
		await process_frame
		var equipment: ScrollContainer = modal.get_node("%EquipmentPage")
		assert(equipment.scroll_horizontal == 0 and modal.get_node("%EquipmentList").get_child_count() == 5)
		await _capture("trang-bi", dimensions)
		modal.pages.current_tab = 2
		await process_frame
		await process_frame
		assert(modal.get_node("%JudgmentList").get_child_count() == 2)
		await _capture("phan-xet", dimensions)
		modal.get_node("%CloseXBtn").pressed.emit()
		assert(not modal.visible)
	board.battle_mode_id = "dynasty_5"
	g.avatar_node.role_revealed = false
	board._show_general_info_modal(2)
	assert("Vai trò ẩn" in modal.get_node("%Identity").text)
	assert("Phe Phượng" not in modal.get_node("%Identity").text)
	g.avatar_node.role_revealed = true
	board._show_general_info_modal(2)
	assert("Vai trò ẩn" not in modal.get_node("%Identity").text)
	g.max_hp = 8
	board._show_general_info_modal(2)
	assert(modal.get_node("%Hp").text == "2/8" and not modal.get_node("%Lotuses").visible)
	board.boss_id = "TO_DINH"
	board.battle_mode_id = "boss_coop"
	board._show_general_info_modal(4)
	assert(modal.get_node("%SkillsList").get_child_count() == 2)
	assert("Chủ tướng địch" in modal.get_node("%Identity").text)
	board.queue_free()
	audio.stop_bgm()
	await create_timer(0.3).timeout
	print("PASS hero detail, portrait and rank, equipment, judgments, dynasty privacy and boss mechanics")
	quit()

func _capture(page: String, dimensions: Vector2i) -> void:
	if "--capture-detail" not in OS.get_cmdline_user_args():
		return
	await RenderingServer.frame_post_draw
	var directory := OS.get_environment("DVC_SCREENSHOT_DIR")
	var path := directory.path_join("chi-tiet-%s-%dx%d.png" % [page, dimensions.x, dimensions.y])
	assert(root.get_texture().get_image().save_png(path) == OK)
