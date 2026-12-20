extends SceneTree

# --headless --script res://scripts/test_campaign_ui.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("AppwriteMatchmaking").current_room = {}
	root.get_node("AudioManager").reduced_motion = true
	var net = root.get_node("NetworkClient")
	net.campaign_mode = true
	net.my_seat = 1
	var state := {"version":1, "roomId":"campaign:test:1", "modeId":"campaign_1v1", "status":"PLAYING", "turnSeat":1, "phase":"PLAY", "players":[
		{"seat":1, "heroId":"HERO_1", "generalName":"Cao Lỗ", "hp":4, "maxHp":4, "isAlive":true, "hand":[], "equipments":[]},
		{"seat":2, "heroId":"SOLDIER", "generalName":"Lính #1", "hp":3, "maxHp":3, "isAlive":true, "isAI":true, "hand":[], "equipments":[]}]}
	net.last_state = state
	net.campaign_state = {"player":{"province":"Bà Rịa - Vũng Tàu", "assault":{"target":"Bà Rịa - Vũng Tàu"}, "battle":{"soldierNumber":1}}, "remaining":30, "battleState":state, "upcoming":[
		{"number":2, "elite":false}, {"number":3, "elite":true}, {"number":4, "elite":false}, {"number":5, "elite":false}, {"number":6, "elite":true}]}
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	battle.campaign_poll_at = Time.get_ticks_msec() + 100000
	await process_frame
	assert(battle.battle_seat_count == 2)
	assert(battle.campaign_queue_rows.get_child_count() == 6)
	assert(battle.generals_data[2].avatar_node.portrait_rect.texture != null)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	root.content_scale_size = Vector2i.ZERO
	for viewport_size in [Vector2i(1280, 720), Vector2i(640, 360), Vector2i(390, 844), Vector2i(320, 568)]:
		root.size = viewport_size
		for frame in range(4): await process_frame
		var rect: Rect2 = battle.campaign_queue_panel.get_global_rect()
		var player_rect: Rect2 = battle.seat_bottom_right.get_parent().get_global_rect()
		var soldier_rect: Rect2 = battle.seat_top_right.get_parent().get_global_rect()
		assert(rect.position.x >= 0 and rect.position.y >= 0 and rect.end.x <= viewport_size.x + 1 and rect.end.y <= viewport_size.y + 1)
		assert(not rect.intersects(player_rect), "Soldier queue covers the player")
		assert(not rect.intersects(soldier_rect), "Soldier queue covers the opponent")
	net.campaign_state = {"player":{"province":"Hà Nam", "assault":null, "lastBattle":{"province":"Hà Nam", "soldierNumber":30}, "lastSoldierNumber":30}, "remaining":0, "upcoming":[]}
	battle._campaign_refresh_queue()
	battle._show_campaign_battle_result({"result":{"isWinner":true}})
	assert(battle.get_node("CampaignBattleResult").find_children("*", "Button", true, false)[0].text == "VỀ BẢN ĐỒ")
	net.campaign_state["battleState"] = null
	net.campaign_state["completedBattle"] = null
	battle._process(0.016)
	await process_frame
	assert(is_instance_valid(battle) and battle.is_inside_tree(), "Late refresh closed the battle result")
	battle._stop_test_audio()
	battle.queue_free()
	await process_frame
	var selector = load("res://scenes/campaign_hero_select.tscn").instantiate()
	root.add_child(selector)
	await process_frame
	selector._populate_heroes()
	assert(selector._cards.size() > 0, "No hero can be selected")
	for viewport_size in [Vector2i(320, 568), Vector2i(390, 844), Vector2i(640, 360), Vector2i(1280, 720)]:
		root.size = viewport_size
		for frame in range(4): await process_frame
		assert(selector._grid.columns == (1 if viewport_size.x < 620 else (2 if viewport_size.x < 1200 else 4)))
		for card in selector._cards.values():
			assert(card.get_global_rect().end.x <= viewport_size.x + 1, "Hero card extends past screen")
	var first_id: int = selector._cards.keys()[0]
	selector._cards[first_id].pressed.emit()
	assert(selector.selected_hero_id == first_id and not selector._confirm.disabled)
	selector.queue_free()
	await process_frame
	await create_timer(0.4).timeout
	print("PASS campaign hero selection, battle layout and final victory")
	quit()
