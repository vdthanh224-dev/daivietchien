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
		general.hero_id = 45 if seat == 1 else 1
		general.hp = 3
		general.max_hp = 4
		general.is_alive = true
		general.isPlayer = seat == 1
		general.hand_cards = []
		general.hand_count = 0
		general.equipment_cards = []
		for slot in ["equipped_weapon", "equipped_armor", "equipped_off_horse", "equipped_def_horse", "equipped_treasure"]:
			general[slot] = ""
	_expect(battle._calculate_distance(2, 1) == 2, "Phò Vương grants defensive horse at tied zero equipment")
	_expect(battle._calculate_distance(1, 3) == 1, "Phò Vương grants offensive horse at tied zero equipment")
	battle.generals_data[2].equipped_weapon = "Kiếm Thuận Thiên"
	_expect(battle._calculate_distance(2, 1) == 1, "Phò Vương ends when another player has more equipment")
	_expect(battle._calculate_distance(1, 3) == 2, "Phò Vương offensive distance ends below maximum equipment")
	battle.generals_data[1].hero_id = 36
	var equip := {"id":"gift-equip", "name":"Kiếm Thuận Thiên", "cat":1, "category":1, "subType":6, "suit":"Spade", "rank":7, "desc":""}
	battle._add_card_to_player_hand(equip)
	var node = battle.hand_container.get_child(battle.hand_container.get_child_count() - 1)
	battle._execute_local_trao_bao(2, node, equip)
	_expect(battle.generals_data[2].hand_cards.any(func(c): return c.get("id") == "gift-equip"), "Local Trao Bào transfers the equipment to the receiver's hand")
	_expect(battle.generals_data[2].hand_count == 1, "Local Trao Bào updates the receiver hand count")
	battle.generals_data[1].hero_id = 42
	var scroll := {"id":"gift-scroll", "name":"Huyết Chiến", "cat":2, "category":2, "subType":14, "suit":"Spade", "rank":7, "desc":""}
	battle._add_card_to_player_hand(scroll)
	node = battle.hand_container.get_child(battle.hand_container.get_child_count() - 1)
	battle._execute_local_dinh_trieu(2, node, scroll)
	_expect(battle.generals_data[2].hand_cards.any(func(c): return c.get("id") == "gift-scroll"), "Local Định Triều transfers the scroll to the receiver's hand")
	_expect(battle.generals_data[2].hand_count == 2, "Local Định Triều updates the receiver hand count")
	_expect("DinhTrieu" in battle.generals_data[1].used_skills_keys, "Local Định Triều remains once per turn")
	battle.generals_data[1].hero_id = 39
	var before: int = battle.hand_container.get_child_count()
	battle._execute_local_doi_do([])
	_expect(battle.hand_container.get_child_count() == before + 1, "Local Dời Đô immediately removes the discarded nodes before drawing")
	_expect(battle.generals_data[1].hand_count == before + 1, "Local Dời Đô hand count excludes discarded cards")
	battle.generals_data[1].hero_id = 1
	battle.generals_data[2].hero_id = 37
	battle.generals_data[2].hp = 1
	for card_name in ["Xích Tâm Tỏa", "Hịch Tướng Sĩ", "Phủ Để Trừu Tân"]:
		var scroll_info := {"id":"ngoa-" + card_name, "name":card_name, "cat":2, "category":2, "subType":15 if card_name == "Xích Tâm Tỏa" else (26 if card_name == "Hịch Tướng Sĩ" else 30), "suit":"Spade", "rank":7, "desc":""}
		battle._add_card_to_player_hand(scroll_info)
		battle.selected_card_ui = battle.hand_container.get_child(battle.hand_container.get_child_count() - 1)
		battle.drop_mode = battle.DropMode.MULTIPLE if card_name == "Xích Tâm Tỏa" else battle.DropMode.TARGET
		_expect("Ngọa Triều" in battle._drag_target_issue(2), "Ngọa Triều target hint blocks " + card_name)
		battle.generals_data[2].hp = 2
		_expect(battle._ngoa_trieu_target_issue(card_name, 2).is_empty(), "Ngọa Triều only activates at one HP")
		battle.generals_data[2].hp = 1
		if card_name == "Xích Tâm Tỏa":
			battle.is_game_over = false
			battle.current_server_phase = "PLAY"
			battle.is_player_turn = true
			battle.selected_chain_seats.clear()
			battle._on_general_avatar_clicked(2)
			_expect(battle.selected_chain_seats.is_empty(), "Xích Tâm Tỏa cannot select a Ngọa Triều target by clicking its avatar")
	battle._stop_test_audio()
	battle.queue_free()
	await process_frame
	var audio := root.get_node("AudioManager")
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.bgm_player.stream = null
	await create_timer(0.8).timeout
	if failures == 0:
		print("PASS heroes 36-47: Phò Vương, Ngọa Triều, local Trao Bào/Định Triều/Dời Đô")
	quit(1 if failures else 0)
