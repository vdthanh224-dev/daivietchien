extends SceneTree

# --headless --script res://scripts/test_heroes_1_12_audit.gd -- --screenshot-test-offline
var failures := 0

func _initialize() -> void:
	call_deferred("_check")
	create_timer(30).timeout.connect(func(): quit(1))

func _expect(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		push_error(message)

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("AudioManager").reduced_motion = true
	var net = root.get_node("NetworkClient")
	net.my_seat = 1
	root.get_node("AppwriteMatchmaking").current_room = {}
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	await process_frame
	battle.is_network_mode = true
	net.campaign_mode = true
	net._campaign_request_busy = true
	var state := {"version":1, "status":"PLAYING", "phase":"PLAY", "turnSeat":1, "modeId":"2v2", "players":[]}
	for seat in range(1, 5):
		state.players.append({"seat":seat, "heroId":"HERO_6" if seat == 1 else "HERO_1", "hp":4 if seat != 1 else 3,
			"maxHp":4 if seat != 1 else 3, "isAlive":true, "hand":[], "equipments":[], "usedSkills":{}})
	for scenario in [{"name":"Kiếm Thuận Thiên", "target":3, "label":"VÔ HẠN TẦM", "subType":6},
		{"name":"Giáp Đồng Sơn Vi", "target":2, "label":"BỎ QUA GIÁP", "subType":7}]:
		battle._clear_all_skill_targeting()
		battle._clear_normal_hand_selection()
		var cost: Dictionary = battle._get_showcase_card_info(scenario.name)
		cost.id = "bat-na-audit-%d" % scenario.subType
		cost.subType = scenario.subType
		cost.cat = 1
		cost.category = 1
		state.players[0].hand = [cost]
		battle._apply_network_game_state(state.duplicate(true))
		await process_frame
		battle._on_general_skill_clicked(1, "bat_na")
		battle.hand_container.get_child(0).click_button.pressed.emit()
		battle._on_general_avatar_clicked(scenario.target)
		battle._update_action_btn()
		_expect(battle._get_card_info_from_ui(battle.selected_card_ui).get("subType") == scenario.subType,
			"Bát Nạ must read the selected card subtype")
		_expect(battle.card_play_btn.visible and not battle.card_play_btn.disabled,
			"Bát Nạ equipment was blocked: %s" % scenario.name)
		_expect(scenario.label in battle.card_play_btn.text,
			"Bát Nạ lost its equipment effect label: %s" % scenario.name)
		if scenario.subType == 6:
			_expect(battle._calculate_distance(1, scenario.target) > battle._get_attack_range(1), "Weapon regression needs a distant target")
			_expect(not battle._skill_target_cue(scenario.target).is_empty(), "Bát Nạ weapon must allow a distant target")
		net._campaign_action_queue.clear()
		battle._on_card_play_btn_clicked()
		_expect(net._campaign_action_queue.size() == 1, "Bát Nạ submission did not reach the server action queue")
		if not net._campaign_action_queue.is_empty():
			var action: Dictionary = net._campaign_action_queue.back()
			_expect(action.get("skillId") == "Bát Nạ" and action.get("cardId") == cost.id and action.get("targetSeat") == scenario.target,
				"Bát Nạ must send the original equipment id and chosen target")
	net._campaign_action_queue.clear()
	net.campaign_mode = false
	net._campaign_request_busy = false
	battle._stop_test_audio()
	battle.queue_free()
	await process_frame
	var audio := root.get_node("AudioManager")
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.bgm_player.stream = null
	await create_timer(0.8).timeout
	if failures == 0:
		print("[TEST PASS] Hero 1-12 audit: Bát Nạ weapon range, armor label and submission")
	quit(1 if failures else 0)
