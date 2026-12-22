extends SceneTree

func _initialize() -> void:
	call_deferred("_check")
	create_timer(25).timeout.connect(func(): quit(1))

func _numbers(avatar: Node) -> Array:
	return avatar.get_children().filter(func(node): return node is Label and "MÁU" in node.text and node.text.begins_with("-"))

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("NetworkClient").my_seat = 1
	root.get_node("AppwriteMatchmaking").current_room = {}
	var audio = root.get_node("AudioManager")
	audio.reduced_motion = true
	audio.is_muted = true
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	var state := {"roomId":"water-colors", "status":"PLAYING", "phase":"PLAY", "turnSeat":1,
		"modeId":"2v2", "players":[], "damageEvents":[], "tableCards":[]}
	for seat in range(1,5):
		state.players.append({"seat":seat,"heroId":"HERO_1","hp":4,"maxHp":4,"isAlive":true,"hand":[],"equipments":[],"judgements":[]})
	battle._apply_network_game_state(state)
	await process_frame
	await process_frame
	var avatar = battle.generals_data[2].avatar_node
	# Mixed hits in one snapshot are separate numbers even if healing masks net HP loss.
	var elements := ["WATER","NORMAL","FIRE"]
	var colors := [Color(0.2,0.75,1.0),Color(1.0,0.2,0.2),Color(1.0,0.45,0.1)]
	for index in range(3): state.damageEvents.append({"seq":index+1,"targetSeat":2,"damage":1,"element":elements[index]})
	state.players[1].hp = 3
	battle._apply_network_game_state(state)
	var numbers := _numbers(avatar)
	assert(numbers.size()==3,"Damage events were merged or dropped")
	for index in range(3): assert(numbers[index].get_theme_color("font_color")==colors[index],"Wrong damage color")
	battle._apply_network_game_state(state)
	assert(_numbers(avatar).size()==3,"Snapshot replayed damage")
	# A stale water judgement must never color a later ordinary hit.
	battle._on_network_action_received({"type":"DAI_HONG_THUY_HIT","targetSeat":2,"seq":90})
	state.damageEvents.append({"seq":4,"targetSeat":2,"damage":1,"element":"NORMAL"})
	state.players[1].hp = 2
	battle._apply_network_game_state(state)
	assert(_numbers(avatar).back().get_theme_color("font_color")==colors[1])
	# Reconnecting to another room skips old hits; following hits still render.
	state.roomId = "next-water-room"
	battle._apply_network_game_state(state)
	assert(_numbers(avatar).size()==4)
	state.damageEvents.append({"seq":5,"targetSeat":2,"damage":1,"element":"FIRE"})
	battle._apply_network_game_state(state)
	assert(_numbers(avatar).back().get_theme_color("font_color")==colors[2])
	# Both choices stay visible even if hand selection refreshes the action area.
	state.phase = "AWAIT_WATER_WEAPON"
	state.waitingTargetSeat = 1
	state.waitingTimer = 40
	state.activeCard = {"casterSeat":1,"targetSeat":2,"cardName":"Trảm"}
	state.tableCards = [{"key":1,"casterSeat":1,"targetSeats":[2],"pending":true,
		"card":{"id":"test-slash","name":"Trảm","suit":"Heart","rank":2,"category":0,"subType":0}}]
	battle.current_server_phase = "AWAIT_BORROW_SWORD"
	battle.is_waiting_dodge = true
	battle.dodge_modal.visible = true
	battle._apply_network_game_state(state)
	assert(not battle.dodge_modal.visible and not battle.is_waiting_dodge,"Old reaction hid weapon choice")
	battle._update_action_btn()
	assert(battle.card_play_btn.visible and not battle.card_play_btn.disabled and "KÍCH TRẢM THỦY" in battle.card_play_btn.text)
	assert(battle.end_turn_btn.visible and "GIỮ TRẢM THƯỜNG" in battle.end_turn_btn.text)
	state.phase = "AWAIT_SLASH_DEFENSE"
	state.waitingTargetSeat = 2
	state.tableCards[0].card.name = "Trảm Thủy"
	state.tableCards[0].card.subType = 2
	battle._apply_network_game_state(state)
	assert(battle.showcase_entries.size()==1)
	var face = battle.showcase_entries[0].node.find_children("*","CardUI",true,false).front()
	assert(face.card_name=="Trảm Thủy" and face.card_data.get_artwork_path().ends_with("card_slash_water.png"))
	var card = load("res://scripts/resources/card_database.gd").get_card("D80_VK_C5_HoaMai")
	assert(card.card_name=="Thủy Kích Bạch Đằng" and card.description.contains("Trảm Thủy") and card.attack_range==4)
	# One physical Slash asks once even with two local targets.
	battle.is_network_mode = false
	battle.generals_data[1].equipped_weapon = "Thủy Kích Bạch Đằng"
	for seat in [2,3]: battle.generals_data[seat].equipped_armor = "Giáp Đồng Sơn Vi"
	create_timer(0.05).timeout.connect(func():
		assert(battle.dodge_modal.visible and "THỦY KÍCH" in battle.dodge_title_lbl.text)
		battle._on_dodge_passed())
	await battle._execute_slash_attack_action(2,null,{"id":"local-slash","name":"Trảm","suit":"Heart"},[2,3],"",false,1,"NORMAL")
	assert(not battle.is_waiting_dodge,"Weapon asked twice for one Slash")
	create_timer(0.05).timeout.connect(func(): battle._on_dodge_confirmed())
	assert(await battle._choose_slash_element(1,"NORMAL")=="WATER")
	assert(await battle._choose_slash_element(1,"FIRE")=="FIRE")
	battle._stop_test_audio()
	battle.queue_free()
	await process_frame
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.bgm_player.stream = null
	await create_timer(0.8).timeout
	print("PASS water weapon UI, converted card face, individual normal/fire/water colors, mixed hits, reconnect and duplicate snapshots")
	quit()
