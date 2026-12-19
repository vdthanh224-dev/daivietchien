extends SceneTree

# Run with --headless --script res://scripts/test_match_stats.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	var seat: int = battle.my_seat
	var other := 2 if seat == 1 else 1
	var dodge := {"id":"test-dodge", "name":"Đỡ", "suit":"Spade", "rank":7, "cat":0, "desc":""}
	battle.dodge_attacker_seat = other
	battle.is_waiting_dodge = true
	battle.card_deck_pile.push_back({"id":"judgement", "name":"Đỡ", "suit":"Heart", "rank":7, "cat":0, "desc":""})
	battle._on_dodge_khien_may_clicked()
	assert(battle._setup_victory_modal_stats().played == 0, "Shield judgement is not a played card")
	for reaction in ["Đỡ", "Bỏ bài"]:
		battle._add_card_to_player_hand(dodge)
		battle.selected_dodge_card_ui = battle.hand_container.get_child(-1)
		battle.current_reaction_required_type = reaction
		battle.is_waiting_dodge = true
		battle.custom_reaction_callback = func(_accepted, _card): pass
		battle._on_dodge_confirmed()
		assert(battle._setup_victory_modal_stats().played == 1, "Count the dodge once and exclude the discard cost")
	battle._add_card_to_player_hand(dodge)
	battle._execute_local_trac_lac(dodge.id, battle.hand_container.get_child(-1), dodge)
	assert(battle._setup_victory_modal_stats().played == 2, "Black card played as wine counts once")
	battle.generals_data[other].equipped_armor = "Áo Bào Hoàng Tộc"
	battle.generals_data[other].ao_bao_charges = 2
	battle.generals_data[other].hp = 4
	battle.generals_data[seat].equipped_weapon = ""
	battle.generals_data[seat].equipment_cards = []
	battle._apply_damage_to_general(other, 2, seat)
	assert(battle._setup_victory_modal_stats().dmg == 0)
	battle._apply_damage_to_general(other, 1, seat)
	assert(battle._setup_victory_modal_stats().dmg == 1)

	var history := [
		{"seq":2,"type":"PLAY_SLASH","casterSeat":2,"targetSeat":1,"damage":1},
		{"seq":3,"type":"DODGE_SUCCESS","casterSeat":1,"targetSeat":1},
		{"seq":4,"type":"PLAY_SLASH","casterSeat":2,"targetSeat":1,"damage":1},
		{"seq":5,"type":"NEAR_DEATH","casterSeat":2,"targetSeat":1,"damage":1},
		{"seq":6,"type":"PLAYER_DIED","targetSeat":1}
	]
	for viewer in [1, 2]:
		var replay = load("res://scenes/battle_2v2.gd").new()
		replay.is_network_mode = true
		replay.my_seat = viewer
		replay._record_match_stats_from_action({"actionSeq":5,"type":"NEAR_DEATH","casterSeat":2,"targetSeat":1,"damage":1})
		for repeat in range(2):
			replay._sync_match_stats_from_state({"actionHistory":history})
		var stats: Dictionary = replay._setup_victory_modal_stats()
		assert(stats.played == (2 if viewer == 2 else 1) and stats.dmg == (1 if viewer == 2 else 0))
		replay._sync_match_stats_from_state({"result":{"statsBySeat":{str(viewer):{"cardsPlayed":12,"damageDealt":7}}}})
		stats = replay._setup_victory_modal_stats()
		assert(stats.played == 12 and stats.dmg == 7, "Final server totals take precedence over a partial history")
		replay.free()
	battle._stop_test_audio()
	await create_timer(3.5).timeout
	battle.queue_free()
	await process_frame
	print("Match stats (practice, replay and final snapshot): PASS")
	quit()
