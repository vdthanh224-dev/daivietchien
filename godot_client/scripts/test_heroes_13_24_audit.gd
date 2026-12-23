extends SceneTree

var failures := 0

func _initialize() -> void:
	call_deferred("_check")

func _expect(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		push_error(message)

func _check() -> void:
	if "--screenshot-test-offline" not in OS.get_cmdline_user_args():
		quit(1)
		return
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("NetworkClient").my_seat = 1
	root.get_node("AppwriteMatchmaking").current_room = {}
	root.get_node("AudioManager").reduced_motion = true
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	battle.is_network_mode = false
	battle.ai_fast_forward_active = true
	for seat in battle.generals_data:
		var general: Dictionary = battle.generals_data[seat]
		general.hero_id = 13 if seat == 2 else (22 if seat == 3 else 1)
		general.hp = 4
		general.max_hp = 4
		general.is_alive = true
		general.isPlayer = false
		general.hand_cards = []
		general.hand_count = 0
		general.equipment_cards = []
		for slot in ["equipped_weapon", "equipped_armor", "equipped_off_horse", "equipped_def_horse", "equipped_treasure"]:
			general[slot] = ""
	await battle._execute_aoe_attack(1, "Giặc Tới", "Trảm")
	_expect(battle.generals_data[2].hp == 3, "Phạm Tu must respond to Giặc Tới; Trấn Nam grants no AOE immunity")
	_expect(battle.generals_data[3].hp == 3, "Ngô Quyền must respond to Giặc Tới; Thủy Chiến only blocks Bãi Cọc")
	# The same invalid redirect must be absent from target hints and rejected on click.
	battle.is_game_over = false
	battle.is_targeting_nghich_y = true
	battle.current_server_phase = "AWAIT_NGHICH_Y"
	battle.current_waiting_seat = 1
	battle.selected_target_seat = -1
	battle.generals_data[1].hero_id = 21
	battle.generals_data[1].equipped_weapon = "Kiếm Thuận Thiên"
	battle.generals_data[2].hero_id = 14
	battle.generals_data[2].hand_count = 0
	battle.latest_server_state = {"activeCard":{"casterSeat":4,"targetSeat":1}}
	root.get_node("NetworkClient").last_state = battle.latest_server_state
	_expect(battle._skill_target_cue(2).is_empty(), "Nghịch Ý must hide an empty-handed Dạ Trạch target")
	battle._on_general_avatar_clicked(2)
	_expect(battle.selected_target_seat == -1, "Nghịch Ý must reject a click on empty-handed Dạ Trạch")
	battle._stop_test_audio()
	battle.queue_free()
	await process_frame
	var audio := root.get_node("AudioManager")
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.bgm_player.stream = null
	await create_timer(0.8).timeout
	if failures == 0:
		print("PASS heroes 13-24: local Giặc Tới and Nghịch Ý target validation")
	quit(1 if failures else 0)
