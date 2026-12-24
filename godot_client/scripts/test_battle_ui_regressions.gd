extends SceneTree

# --headless --script res://scripts/test_battle_ui_regressions.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("NetworkClient").my_seat = 1
	root.get_node("AppwriteMatchmaking").current_room = {}
	root.get_node("AudioManager").reduced_motion = true
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	var sword: Dictionary = battle._get_showcase_card_info("Kiếm Thuận Thiên")
	var slash: Dictionary = battle._get_showcase_card_info("Trảm")
	var state := {"status":"PLAYING", "phase":"PLAY", "turnSeat":1, "modeId":"brawl_weekly",
		"mutatorId":"VAN_TIEN", "slashesUsedThisTurn":1, "maxSlashesAllowed":2, "players":[]}
	for seat in range(1, 5):
		state.players.append({"seat":seat, "heroId":"HERO_1", "hp":4, "maxHp":4, "isAlive":true,
			"turnsTaken":2, "extraSlashLimit":0, "hand":[slash] if seat == 1 else [], "equipments":[]})
	battle._apply_network_game_state(state)
	var chained_avatar: Control = battle.generals_data[2].avatar_node
	var chain: TextureRect = chained_avatar.chain_overlay
	assert(not chain.visible)
	state.players[1].isChained = true
	battle._apply_network_game_state(state)
	await process_frame
	assert(chain.visible and chain.texture != null and chain.mouse_filter == Control.MOUSE_FILTER_IGNORE)
	assert(chain.size.x <= 28 and chained_avatar.portrait_rect.get_global_rect().encloses(chain.get_global_rect()))
	state.players[1].isChained = false
	battle._apply_network_game_state(state)
	assert(not chain.visible)
	battle.hand_container.get_child(0).click_button.pressed.emit()
	battle._on_general_avatar_clicked(2)
	assert(battle.card_play_btn.visible and not battle.card_play_btn.disabled, "Second Van Tien Slash must remain playable")
	state.slashesUsedThisTurn = 2
	battle._apply_network_game_state(state)
	battle._update_action_btn()
	assert(battle.card_play_btn.disabled, "Third Van Tien Slash must be blocked")
	state.maxSlashesAllowed = 1
	state.slashesUsedThisTurn = 1
	state.players[0].turnsTaken = 1
	battle._apply_network_game_state(state)
	battle._update_action_btn()
	assert(battle.card_play_btn.disabled, "Opening turn must retain one Slash")
	# Older servers already include the limit in delta; reconnect must use it too.
	state.erase("maxSlashesAllowed")
	state.delta = {"maxSlashesAllowed":2}
	state.players[0].erase("turnsTaken")
	battle._apply_network_game_state(state)
	battle._update_action_btn()
	assert(not battle.card_play_btn.disabled, "Delta Slash allowance was ignored")
	battle._clear_normal_hand_selection()
	state.phase = "AWAIT_TARGET_CARD"
	state.waitingTargetSeat = 1
	state.targetCardSelection = {"effectType":"TAU_VI", "selectionId":"tau-1", "chooserSeat":1, "targetSeat":1}
	for equipped in [true, false]:
		state.players[0].hand = [] if equipped else [sword]
		state.players[0].equipments = [sword] if equipped else []
		battle._apply_network_game_state(state)
		var chosen: Control = battle.hand_container.get_child(0)
		chosen.click_button.pressed.emit()
		for refresh in range(4):
			battle._apply_network_game_state(state)
			await process_frame
			assert(battle.selected_card_ui == chosen, "Tau Vi selection lost on snapshot")
			assert(battle.card_play_btn.visible and not battle.card_play_btn.disabled, "Tau Vi button flickers or is disabled")
		battle.card_pick_submission_pending = true
		battle.card_pick_submitted_selection_id = "tau-1"
		battle._apply_network_game_state(state)
		assert(battle.card_play_btn.disabled, "Pending Tau Vi submission reopened")
		battle._on_network_error_received("Retry test")
		assert(not battle.card_play_btn.disabled and battle.selected_card_ui == chosen)
		state.phase = "PLAY"
		state.waitingTargetSeat = 0
		battle._apply_network_game_state(state)
		assert(not battle.is_targeting_tau_vi and battle.selected_card_ui == null)
		state.phase = "AWAIT_TARGET_CARD"
		state.waitingTargetSeat = 1

	# Public Diệu Kế responses should reveal their card on every client's table.
	battle._on_network_action_received({"type":"NULLIFY_PLAYED", "casterSeat":2, "cardId":"D80_CN_HA_DieuKe",
		"cardName":"Diệu Kế Phá Mưu", "card":{"id":"D80_CN_HA_DieuKe", "name":"Diệu Kế Phá Mưu", "rank":1, "suit":"Heart", "category":2, "subType":10}, "actionSeq":8801})
	assert(battle.showcase_entries.size() > 0, "Diệu Kế response must show its card on the table")
	battle.my_seat = 1
	battle._on_network_action_received({"type":"NULLIFY_PLAYED", "casterSeat":1, "cardId":"D80_CN_HA_DieuKe_2",
		"cardName":"Diệu Kế Phá Mưu", "card":{"id":"D80_CN_HA_DieuKe_2", "name":"Diệu Kế Phá Mưu", "rank":2, "suit":"Spade", "category":2, "subType":10}, "actionSeq":8802})
	assert(battle.showcase_entries.size() > 0, "Own Diệu Kế response must also show its card")

	battle.pending_match_result = {"matchId":"ui-check", "winnerLabel":"Đội Rồng", "isWinner":true,
		"statsBySeat":{"1":{"damageDealt":15,"cardsPlayed":24}}, "lootDrops":[],
		"bountyResult":{"label":"Đánh đủ tám lá bài trong trận đấu để hoàn thành mật lệnh", "completed":true,"progress":8,"target":8}}
	battle.battle_mode_id = "2v2"
	battle._show_victory_defeat_modal(true)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	root.content_scale_size = Vector2i.ZERO
	for viewport_size in [Vector2i(1280,720), Vector2i(640,360), Vector2i(390,844)]:
		root.size = viewport_size
		for frame in range(8): await process_frame
		var panel: Control = battle.victory_defeat_modal.get_node("Dim/Box")
		var rect := panel.get_global_rect()
		assert(rect.position.x >= 0 and rect.position.y >= 0 and rect.end.x <= viewport_size.x + 1 and rect.end.y <= viewport_size.y + 1, "Results overflow: %s at %s" % [rect, viewport_size])
		var actions: Control = panel.get_node("Margin/VBox/ResultActions")
		assert(rect.encloses(actions.get_global_rect()), "Result actions outside panel")
		var scroll: ScrollContainer = panel.get_node("Margin/VBox/ResultScroll")
		assert(scroll.get_child(0).size.x <= scroll.size.x + 1, "Results overflow horizontally")
		if viewport_size.y == 360:
			assert(scroll.get_v_scroll_bar().visible, "Small screen results need scrolling")
	battle._stop_test_audio()
	battle.queue_free()
	await process_frame
	await create_timer(0.4).timeout
	print("PASS chain badge, Van Tien limits, Tau Vi repeated snapshots and responsive results")
	quit()
