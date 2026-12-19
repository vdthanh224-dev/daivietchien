extends SceneTree

# --headless --script res://scripts/test_draft_countdown_recovery.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")

func _check() -> void:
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
	await process_frame
	print("PASS complete COUNTDOWN draft snapshot recovers after lost DRAFT_COMPLETED")
	quit()
