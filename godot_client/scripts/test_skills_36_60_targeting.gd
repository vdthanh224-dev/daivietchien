extends SceneTree

var failures := 0

func _initialize() -> void:
	call_deferred("_check")
	create_timer(30).timeout.connect(func(): quit(1))

func _expect(ok: bool, message: String) -> void:
	if not ok:
		failures += 1
		push_error(message)

func _markers(battle: Control, expected: Array, context: String) -> void:
	battle._update_distance_labels()
	for seat in battle.generals_data:
		_expect(battle.generals_data[seat].avatar_node.target_marker.visible == (seat in expected), "%s: wrong target marker at seat %d" % [context, seat])

func _select(battle: Control, card_name: String) -> Control:
	battle._add_card_to_player_hand(battle._get_showcase_card_info(card_name))
	var card: Control = battle.hand_container.get_child(-1)
	battle.selected_card_ui = card
	return card

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("AudioManager").is_muted = true
	root.get_node("NetworkClient").my_seat = 1
	root.get_node("AppwriteMatchmaking").current_room = {}
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	battle.is_network_mode = true
	battle.is_player_turn = true
	battle.current_turn_seat = 1
	battle.current_server_phase = "PLAY"
	for seat in battle.generals_data:
		var general: Dictionary = battle.generals_data[seat]
		general.hero_id = 1
		general.hp = 4
		general.max_hp = 4
		general.is_alive = true
		general.hand_count = 1
		general.equipment_cards = []
		for slot in ["equipped_weapon", "equipped_armor", "equipped_off_horse", "equipped_def_horse", "equipped_treasure"]:
			general[slot] = ""
	battle.slashes_used_this_turn = 0
	battle.generals_data[1].hero_id = 44
	battle.is_targeting_son_chien = true
	battle.selected_card_ui = null
	_markers(battle, [], "Sơn Chiến without cost")
	var armor := _select(battle, "Khiên Mây Bện")
	_markers(battle, [2, 4], "Sơn Chiến using hand equipment")
	battle.generals_data[2].hero_id = 14
	battle.generals_data[2].hand_count = 0
	_markers(battle, [4], "Sơn Chiến rejects empty Dạ Trạch")
	battle.slashes_used_this_turn = 1
	_markers(battle, [], "Sơn Chiến slash limit")
	battle.selected_target_seat = 4
	battle._update_action_btn()
	_expect(battle.card_play_btn.disabled, "Sơn Chiến confirmation must honor the slash limit")
	battle.slashes_used_this_turn = 0
	armor.set_meta("son_chien_equipped_preview", "test-armor")
	_markers(battle, [4], "Sơn Chiến equipped cost")
	battle.is_targeting_son_chien = false
	battle.is_targeting_than_chinh = true
	battle.generals_data[1].hero_id = 40
	_markers(battle, [], "Thân Chinh rejects equipped cost")
	_select(battle, "Bánh Chưng")
	_markers(battle, [4], "Thân Chinh using hand card")
	battle.slashes_used_this_turn = 1
	battle._update_action_btn()
	_expect(battle.card_play_btn.disabled, "Thân Chinh confirmation must honor the slash limit")
	battle.generals_data[1].extra_slash_limit = 1
	_markers(battle, [4], "Thân Chinh bonus slash")
	battle._update_action_btn()
	_expect(not battle.card_play_btn.disabled, "Thân Chinh bonus must permit the next slash")
	battle.slashes_used_this_turn = 0
	battle.generals_data[1].extra_slash_limit = 0
	battle.is_targeting_than_chinh = false
	battle.is_targeting_dien_hong = true
	battle.generals_data[1].hero_id = 51
	_markers(battle, [], "Diên Hồng rejects basic cost")
	_select(battle, "Đột Kích Trộm Lương")
	_markers(battle, [2, 3, 4], "Diên Hồng ignores scroll range and empty hand")
	battle.selected_card_ui = null
	_markers(battle, [], "Diên Hồng without cost")
	battle._stop_test_audio()
	battle.queue_free()
	await process_frame
	var audio := root.get_node("AudioManager")
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.bgm_player.stream = null
	await create_timer(0.8).timeout
	if failures == 0:
		print("PASS skills 36-60 target markers: Sơn Chiến, Thân Chinh, Diên Hồng costs and legal targets")
	quit(1 if failures else 0)
