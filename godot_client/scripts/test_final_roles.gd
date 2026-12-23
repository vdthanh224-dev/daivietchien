extends SceneTree

# --headless --path . --script res://scripts/test_final_roles.gd -- --screenshot-test-offline
const Roles = preload("res://scripts/dynasty_roles.gd")

func _initialize() -> void:
	call_deferred("_check")
	create_timer(30).timeout.connect(func(): quit(1))

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("AudioManager").reduced_motion = true
	root.get_node("AudioManager").is_muted = true
	var net = root.get_node("NetworkClient")
	var matchmaking = root.get_node("AppwriteMatchmaking")
	net.my_seat = 1
	for count in [5, 8]:
		net.active_mode_id = "dynasty_%d" % count
		var roles := ["KING", "LOYALIST", "SPY", "REBEL", "REBEL", "LOYALIST", "REBEL", "REBEL"]
		var slots := []
		for seat in range(1, count + 1): slots.append({"seat":seat, "heroId":"HERO_%d" % seat, "role":"KING" if seat == 1 else ""})
		matchmaking.current_room = {"modeId":net.active_mode_id, "slots":slots}
		matchmaking.draft_slots.clear()
		var battle = load("res://scenes/battle_2v2.tscn").instantiate()
		root.add_child(battle)
		var state := {"status":"PLAYING", "phase":"PLAY", "turnSeat":1, "modeId":net.active_mode_id, "players":[]}
		for seat in range(1, count + 1):
			state.players.append({"seat":seat, "heroId":"HERO_%d" % seat, "role":"KING" if seat == 1 else "",
				"hp":4,"maxHp":4,"isAlive":true,"hand":[],"equipments":[],"judgements":[]})
		battle._apply_network_game_state(state)
		await process_frame
		var opponent = battle.battle_seat_nodes[2]
		opponent._select_role_guess("SPY")
		assert(not opponent.role_revealed and opponent.role_guess == "SPY")
		state.status = "FINISHED"
		state.players[0].hp = 0
		state.players[0].isAlive = false
		state.result = {"matchId":"final-roles-%d" % count, "isWinner":false, "winnerLabel":"Phản Tặc", "statsBySeat":{}, "lootDrops":[]}
		battle._on_network_game_state_updated(state)
		await process_frame
		var box = battle.victory_defeat_modal.get_node("Dim/Box")
		assert(battle.victory_defeat_modal.visible and not opponent.role_guess_button.visible, "Unconfirmed guesses must disappear at the end")
		for i in range(count): state.players[i].role = roles[i]
		for refresh in range(2):
			battle._on_network_game_state_updated(state)
			await process_frame
			assert(box == battle.victory_defeat_modal.get_node("Dim/Box"), "Late final snapshots must preserve the result dialog")
			for i in range(count):
				var avatar = battle.battle_seat_nodes[i + 1]
				assert(avatar.role_revealed and not avatar.role_guess_enabled and not avatar.role_guess_button.visible)
				assert(avatar.role_badge.text.strip_edges() == Roles.display_name(roles[i]), "Every living and fallen player must show the true role")
				assert(battle.generals_data[i + 1].role_guess == "")
		battle._stop_test_audio()
		battle.queue_free()
		await process_frame
	await create_timer(.4).timeout
	print("PASS final roles: Dynasty 5/8 living/dead players, wrong guesses, late and repeated final snapshots")
	quit()
