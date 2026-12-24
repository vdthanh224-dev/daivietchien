extends SceneTree

# --headless --script res://scripts/test_draft_countdown_recovery.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")

func _check() -> void:
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	var net = root.get_node("NetworkClient")
	var audio = root.get_node("AudioManager")
	assert(audio.clips["bgm_court"].resource_path == "res://assets/audio/bgm_market_day.mp3", "Lobby BGM is still the old stream")
	assert(audio.clips.has("bgm_battle"))
	assert(audio.clips["bgm_battle"].resource_path == "res://assets/audio/bgm_battle_theme_a.ogg", "Battle BGM is still the old stream")
	var mm = root.get_node("AppwriteMatchmaking")
	net.my_seat = 1
	net.is_connected_to_server = false
	mm.current_room = {"roomId":"draft-countdown-recovery", "modeId":"2v2", "slots":[]}
	var draft = load("res://scenes/hero_select.tscn").instantiate()
	root.add_child(draft)
	await process_frame
	assert(audio.bgm_player.stream == audio.clips["bgm_court"], "Hero select did not play the new lobby BGM")
	draft._show_draft_exit_confirm_modal()
	var exit_panel := draft.draft_exit_confirm_modal.find_child("DraftExitPanel", true, false) as Panel
	assert(exit_panel != null, "Draft exit panel was not created")
	for dimensions in [Vector2i(320, 568), Vector2i(390, 844), Vector2i(640, 360), Vector2i(1280, 720)]:
		root.size = dimensions
		for frame in range(4): await process_frame
		var exit_bounds := Rect2(Vector2.ZERO, Vector2(dimensions))
		assert(exit_bounds.encloses(exit_panel.get_global_rect()), "Draft exit prompt exceeds window at %s: %s" % [dimensions, exit_panel.get_global_rect()])
		for button in draft.draft_exit_confirm_modal.find_children("*", "Button", true, false):
			assert(exit_panel.get_global_rect().encloses(button.get_global_rect()) and button.size.y >= 44, "Draft exit action exceeds or is too small at %s" % dimensions)
	draft.draft_exit_confirm_modal.hide()
	var scale_manager = root.get_node("UIScaleManager")
	for font_scale in [1.0, 1.18]:
		scale_manager.current_scale = font_scale
		scale_manager.apply_to_scene(draft)
		for dimensions in [Vector2i(640, 360), Vector2i(915, 412), Vector2i(1280, 720)]:
			root.size = dimensions
			draft._layout_draft()
			for frame in range(5):
				await process_frame
			var bounds := root.get_visible_rect().grow(1)
			assert(bounds.encloses(draft.turn_timer_lbl.get_global_rect()), "Draft timer exceeds window at %s" % dimensions)
			assert(bounds.encloses(draft.lock_in_btn.get_global_rect()), "Draft lock button exceeds window at %s" % dimensions)
			if dimensions.x <= 915:
				assert(draft._draft_compact and draft._draft_roster_strip.visible)
				assert(draft.lock_in_btn.get_parent() == draft._draft_footer)
				draft._draft_detail_button.button_pressed = true
				draft._update_draft_inspector_visibility()
				await process_frame
				assert(draft.right_inspect_panel.visible and draft.right_inspect_panel.size.x > 0 and draft.right_inspect_panel.size.y > 0)
				draft._draft_detail_button.button_pressed = false
	scale_manager.current_scale = 1.0
	draft.is_network_mode = true
	draft._draft_joined = true
	draft._server_state_received = true
	draft._last_draft_revision = 10
	draft._pending_pick_hero_id = 1
	draft._pending_pick_seat = 1
	draft._pending_pick_revision = 9
	draft.draft_slots.clear()
	for seat in range(1, 5):
		var hero := {"id":seat, "name":"Tướng %d" % seat, "maxHp":4}
		draft.draft_slots.append({"seatNumber":seat, "isPlayer":seat == 1, "isLocked":true,
			"chosenHero":hero, "heroId":seat})
	var slots: Array = []
	for seat in range(1, 5):
		slots.append({"seatNumber":seat, "isLocked":true, "heroId":seat,
			"heroName":"Tướng %d" % seat})
	draft._on_server_draft_state_updated({"revision":9, "timer":2, "phase":"COUNTDOWN", "slots":slots,
		"selectedHeroIds":[1,2,3,4]})
	assert(draft._battle_launch_in_progress, "Complete COUNTDOWN snapshot did not recover draft completion")
	assert(not draft.is_draft_active, "Draft remained active after complete COUNTDOWN snapshot")
	draft.queue_free()
	audio.stop_bgm()
	await create_timer(0.3).timeout
	print("PASS COUNTDOWN recovery and responsive draft exit confirmation")
	quit()
