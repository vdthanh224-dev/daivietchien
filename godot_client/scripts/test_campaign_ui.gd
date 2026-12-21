extends SceneTree

# --headless --script res://scripts/test_campaign_ui.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")
	create_timer(45).timeout.connect(func():
		push_error("Campaign UI test timed out")
		quit(1))

func _capture(stem: String) -> void:
	if "--capture-campaign" in OS.get_cmdline_user_args():
		await create_timer(0.3).timeout
		await RenderingServer.frame_post_draw
		assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/%s-%dx%d.png" % [stem, root.size.x, root.size.y])) == OK)

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("AuthManager").current_generals = ["1", "3", "47", "55"]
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
	battle._apply_network_game_state(state)
	assert(battle.generals_data[2].hero_id == 0)
	assert(battle.generals_data[2].name == "Lính #1")
	assert(battle.generals_data[2].avatar_node.portrait_rect.texture.resource_path == "res://assets/ui/campaign_soldier.svg")
	assert(not battle._hero_has_skill(battle.generals_data[2], "tien_thoai"))
	battle._show_general_info_modal(2)
	var soldier_info = battle.general_info_modal
	assert(soldier_info.hero_portrait.texture.resource_path == "res://assets/ui/campaign_soldier.svg")
	assert(soldier_info.skills_container.get_child_count() == 1)
	assert("Không có kỹ năng" in soldier_info.skills_container.get_child(0).get_child(1).text)
	soldier_info.hide()
	var queue_title = battle.campaign_queue_rows.get_child(0)
	var waiting_state := state.duplicate(true)
	waiting_state["turnTimer"] = 31
	battle._on_network_game_state_updated(waiting_state)
	assert(battle.campaign_queue_rows.get_child(0) == queue_title, "Idle poll rebuilt the soldier queue")
	assert(battle.current_turn_timer == 31)
	# Campaign HTTP actions must work while the lobby WebSocket is disconnected.
	var socket_connected: bool = net.is_connected_to_server
	net.is_connected_to_server = false
	net._campaign_request_busy = true
	battle._broadcast_player_battle_action("PLAY_CARD", "campaign-slash", 2)
	assert(net._campaign_action_queue.back().action == "PLAY_CARD")
	battle._submit_target_scroll({"id":"campaign-snatch", "name":"Đột Kích Trộm Lương"}, 2)
	assert(net._campaign_action_queue.back().cardId == "campaign-snatch")
	battle._on_general_skill_clicked(1, "che_no")
	assert(net._campaign_action_queue.back().action == "TOGGLE_SKILL")
	assert(net._campaign_action_queue.back().skillId == "Chế Nỏ")
	assert(net._campaign_action_queue.size() == 3)
	net._campaign_action_queue.clear()
	net._campaign_request_busy = false
	net.is_connected_to_server = socket_connected
	# Server-pushed countdowns keep the queue and soldier identity intact.
	net._handle_server_message(JSON.stringify({"type":"CAMPAIGN_STATE", "reply":net.campaign_state}))
	assert(net._campaign_stream_ready)
	var subscription_deadline: int = net._campaign_subscribe_at
	net._handle_server_message(JSON.stringify({"type":"CAMPAIGN_STATE", "reply":net.campaign_state}))
	assert(net._campaign_subscribe_at == subscription_deadline, "Timer messages extended the authentication lease")
	net._campaign_request_busy = true
	net._handle_server_message(JSON.stringify({"type":"CAMPAIGN_STATE", "reply":net.campaign_state}))
	assert(net._campaign_request_busy, "Timer push unlocked an in-flight action")
	net._handle_server_message(JSON.stringify({"type":"CAMPAIGN_STATE", "reply":net.campaign_state, "actionComplete":true}))
	assert(not net._campaign_request_busy)
	net.stop_campaign_stream()
	assert(not net._campaign_stream_ready)
	waiting_state = state.duplicate(true)
	waiting_state.version = 2
	waiting_state.players[1].elite = true
	waiting_state.players[1].generalName = "Lính tinh anh #1"
	battle._apply_network_game_state(waiting_state)
	assert(battle.generals_data[2].hero_id == 0 and battle.generals_data[2].elite)
	net.last_state = waiting_state
	var old_reply: Dictionary = net.campaign_state.duplicate(true)
	old_reply["battleState"] = state
	net.apply_campaign_reply(old_reply)
	assert(net.last_state.version == 2, "Late HTTP poll rolled back the WebSocket state")
	var chained := waiting_state.duplicate(true)
	chained.roomId = "campaign:test:2"
	chained.version = 5
	chained.players[1].generalName = "Lính #2"
	chained.players[1].elite = false
	battle.generals_data[2].is_alive = false
	battle.generals_data[2].avatar_node.set_defeated(true)
	net._campaign_action_queue.append({"action":"END_TURN"})
	var chain_reply: Dictionary = net.campaign_state.duplicate(true)
	chain_reply.battleState = chained
	chain_reply.completedBattle = null
	assert(net.apply_campaign_reply(chain_reply))
	battle._on_network_game_state_updated(chained)
	assert(net._campaign_action_queue.is_empty(), "Previous opponent's queued action crossed the boundary")
	assert(battle.generals_data[2].is_alive and not battle.generals_data[2].avatar_node.is_defeated)
	assert(battle.generals_data[2].name == "Lính #2")
	assert(not battle.is_game_over and not battle.has_node("CampaignBattleResult"))
	assert(not net.apply_campaign_reply(old_reply), "Late previous opponent restored an old battle")
	assert(net.last_state.roomId == chained.roomId)
	battle.generals_data[2].elite = true
	soldier_info.display_general(battle.generals_data[2], 1)
	await process_frame
	assert("rút thêm 1 lá" in soldier_info.skills_container.get_child(0).get_child(1).text)
	soldier_info.hide()
	# Test both live queues and the chain explanation.
	net.campaign_state["province"] = "Bắc Ninh"
	net.campaign_state["seat"] = 1
	net.campaign_state["attackQueue"] = [
		{"userId":"a","name":"Người công đang chiến đấu","heroId":1,"isAI":false,"kills":3},
		{"userId":"b","name":"Người chờ phía công","heroId":47,"isAI":false,"kills":0}]
	net.campaign_state["defenseQueue"] = []
	for i in range(1, 16):
		net.campaign_state.defenseQueue.append({"name":"Lính #%d" % i,"number":i,"isAI":true,"kills":0})
	net.campaign_state.defenseQueue.insert(3, {"userId":"d","name":"Người chờ phòng thủ","heroId":3,"isAI":false,"kills":1})
	battle._campaign_refresh_queue()
	assert(battle.campaign_attack_rows.get_child_count() == 3)
	assert(battle.campaign_queue_rows.get_child_count() == 17)
	var chain_button: Button = battle.campaign_attack_rows.get_child(1).get_child(1)
	assert(chain_button.text == "Liên Trảm: 3")
	chain_button.pressed.emit()
	var chain_dialog: AcceptDialog = battle.get_child(battle.get_child_count() - 1)
	assert(chain_dialog.dialog_text.contains("50.0%"))
	assert(chain_dialog.dialog_text.contains("mất 1 máu và mất ngẫu nhiên 2 lá trên tay hoặc trang bị"))
	assert(chain_dialog.dialog_text.contains("không đủ 2 lá"))
	chain_dialog.hide()
	chain_dialog.queue_free()
	# A human replacing a soldier must regain their own portrait and skills.
	var human_defense := chained.duplicate(true)
	human_defense.version = 6
	human_defense.roomId = "campaign:test:3"
	human_defense.players[1].heroId = "HERO_3"
	human_defense.players[1].generalName = "Thi Sách"
	human_defense.players[1].isAI = false
	human_defense.players[1].isSoldier = false
	battle._apply_network_game_state(human_defense)
	assert(not battle.generals_data[2].is_campaign_soldier)
	assert(battle.generals_data[2].hero_id == 3)
	assert(battle.generals_data[2].avatar_node.portrait_rect.texture.resource_path != "res://assets/ui/campaign_soldier.svg")
	# Spectators never receive the anchor seat actions or skill prompts.
	net.campaign_state.merge({"seat":0,"spectating":true,"queued":true,"fightsUntilTurn":3}, true)
	net.my_seat = 0
	for phase in ["PLAY", "AWAIT_SLASH_DEFENSE", "AWAIT_MUU_DINH_CHOICE", "AWAIT_HICH_NGHIA_REVIVE", "DISCARD"]:
		var watching := human_defense.duplicate(true)
		watching.phase = phase
		watching.version += 1
		watching.waitingTargetSeat = 1
		watching.waitingTimer = 12
		battle._apply_network_game_state(watching)
		assert(not battle.is_player_turn and not battle.card_play_btn.visible and not battle.end_turn_btn.visible)
		assert(not battle.dodge_modal.visible and (not is_instance_valid(battle.muu_dinh_modal) or not battle.muu_dinh_modal.visible) and not battle.hand_container.visible)
	battle._campaign_refresh_queue()
	assert(battle.campaign_wait_status.text.contains("ít nhất 3 trận"))
	battle._on_general_skill_clicked(1, "che_no")
	assert(net._campaign_action_queue.is_empty())
	net.my_seat = 1
	net.campaign_state.merge({"seat":1,"spectating":false,"queued":true}, true)
	battle.hand_container.show()
	battle._campaign_refresh_queue()
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	root.content_scale_size = Vector2i.ZERO
	for viewport_size in [Vector2i(1280, 720), Vector2i(640, 360), Vector2i(390, 844), Vector2i(320, 568)]:
		root.size = viewport_size
		for frame in range(4): await process_frame
		var rect: Rect2 = battle.campaign_queue_panel.get_global_rect()
		var player_rect: Rect2 = battle.seat_bottom_right.get_parent().get_global_rect()
		var soldier_rect: Rect2 = battle.seat_top_right.get_parent().get_global_rect()
		assert(rect.position.x >= 0 and rect.position.y >= 0 and rect.end.x <= viewport_size.x + 1 and rect.end.y <= viewport_size.y + 1)
		assert(not rect.intersects(player_rect), "Soldier queue covers the player %s: %s / %s" % [viewport_size, rect, player_rect])
		assert(not rect.intersects(soldier_rect), "Soldier queue covers the opponent %s: %s / %s" % [viewport_size, rect, soldier_rect])
		var attack_rect: Rect2 = battle.campaign_attack_panel.get_global_rect()
		assert(not attack_rect.intersects(rect))
		assert(not attack_rect.intersects(player_rect) and not attack_rect.intersects(soldier_rect))
		assert(attack_rect.position.x >= 0 and attack_rect.end.x <= viewport_size.x + 1)
		var current_chain: Button = battle.campaign_attack_rows.get_child(1).get_child(1)
		var badge_rect: Rect2 = current_chain.get_global_rect()
		assert(badge_rect.size.y <= 30, "Lien Tram badge is too tall")
		assert(badge_rect.size.x <= 90 and badge_rect.size.x > 60, "Lien Tram badge must fit its text")
		current_chain.pressed.emit()
		var help: AcceptDialog = battle.get_child(battle.get_child_count() - 1)
		for frame in range(2): await process_frame
		assert(help.dialog_autowrap and help.size.x <= viewport_size.x, "Lien Tram help exceeds the phone width")
		help.hide()
		help.queue_free()
		await _capture("campaign-queues")
	# Death returns to capital; the player can recover before the next march.
	var defeated_reply := {"needsHero":true, "seat":0, "spectating":true, "queued":false,
		"player":{"province":"Hà Nội", "side":"trinh", "assault":null, "defeat":{"province":"Bắc Ninh", "role":"defend"}},
		"battleState":human_defense, "completedBattle":null}
	assert(net.apply_campaign_reply(defeated_reply))
	assert(net.my_seat == 0 and net._campaign_action_queue.is_empty())
	battle._on_network_game_state_updated({})
	assert(battle.is_game_over and battle.has_node("CampaignBattleResult"))
	var defeat_panel: Control = battle.get_node("CampaignBattleResult").get_child(0).get_child(0)
	var defeat_buttons: Array = battle.get_node("CampaignBattleResult").find_children("*", "Button", true, false)
	assert(defeat_buttons[0].text == "DƯỠNG QUÂN" and defeat_buttons[-1].text == "VỀ THỦ ĐÔ")
	assert(defeat_buttons[0].size.y >= 44 and defeat_buttons[-1].size.y >= 44)
	for viewport_size in [Vector2i(320, 568), Vector2i(640, 360)]:
		root.size = viewport_size
		for frame in range(4): await process_frame
		var defeat_rect := defeat_panel.get_global_rect()
		assert(defeat_rect.position.x >= 0 and defeat_rect.position.y >= 0 and defeat_rect.end.x <= viewport_size.x + 1 and defeat_rect.end.y <= viewport_size.y + 1, "Defeat choices exceed phone size")
	await create_timer(1.3).timeout
	assert(is_instance_valid(battle) and battle.is_inside_tree() and battle.has_node("CampaignBattleResult"), "Defeat automatically opened hero selection")
	battle.get_node("CampaignBattleResult").free()
	battle.match_result_recorded = false
	battle.is_game_over = false
	net.my_seat = 1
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
	selector._status.text = "Hà Nam · Lính #2 · còn 29 lính"
	assert(selector._cards.size() > 0, "No hero can be selected")
	var first_id: int = selector._cards.keys()[0]
	net.campaign_state.player["foodKg"] = 300
	net.campaign_state.player["heroes"] = {str(first_id):{"hp":1,"maxHp":4}, "3":{"hp":2,"maxHp":4,"hichNghiaRevived":false}}
	selector._populate_heroes()
	assert(selector._heal_controls.has(first_id))
	assert(selector._cards[first_id].find_child("HeroHealth", true, false).get_child_count() == 4)
	assert(not selector._heal_controls.has(3), "Thi Sách's natural starting HP is not a wound")
	assert(selector._heal_controls[first_id].amount.max_value == 3)
	selector._heal_controls[first_id].amount.value = 2
	assert(selector._heal_controls[first_id].button.text == "✚ 200 kg")
	assert(not selector._heal_controls[first_id].button.disabled)
	selector._cards[first_id].pressed.emit()
	assert(selector.selected_hero_id == first_id and not selector._confirm.disabled)
	assert(selector._preview.visible)
	for skill in root.get_node("HeroDatabase").get_hero_skills(first_id):
		assert(str(skill.desc) in selector._preview_text.get_parsed_text(), "Missing skill description before picking")
	for viewport_size in [Vector2i(320, 568), Vector2i(390, 844), Vector2i(640, 360), Vector2i(1280, 720)]:
		root.size = viewport_size
		for frame in range(4): await process_frame
		assert(selector._grid.columns == (1 if viewport_size.x < 620 else (2 if viewport_size.x < 1200 else 4)))
		for card in selector._cards.values():
			assert(card.get_global_rect().end.x <= viewport_size.x + 1, "Hero card extends past screen")
		var healing_button: Button = selector._heal_controls[first_id].button
		assert(healing_button.get_global_rect().end.x <= viewport_size.x + 1, "Healing controls extend past screen")
		assert(healing_button.size.y >= 44)
		var preview_rect: Rect2 = selector._preview_panel.get_global_rect()
		assert(preview_rect.position.x >= 0 and preview_rect.position.y >= 0 and preview_rect.end.x <= viewport_size.x + 1 and preview_rect.end.y <= viewport_size.y + 1, "Skill preview extends past screen")
		assert(selector._preview_text.size.y >= 80, "Skill descriptions have too little reading space")
		await _capture("campaign-skills")
		selector._preview.hide()
		await _capture("campaign-healing")
		selector._preview.show()
	selector._preview.hide()
	root.size = Vector2i(390, 844)
	for frame in range(4): await process_frame
	var touch_list := InputEventScreenTouch.new()
	touch_list.pressed = true
	touch_list.position = selector._scroll.get_global_rect().get_center()
	selector._input(touch_list)
	var list_swipe := InputEventScreenDrag.new()
	list_swipe.position = touch_list.position - Vector2(0, 100)
	list_swipe.relative = Vector2(0, -100)
	selector._input(list_swipe)
	assert(selector._scroll.scroll_vertical > 0, "Phone swipe did not scroll hero list")
	touch_list.pressed = false
	touch_list.position = list_swipe.position
	selector._input(touch_list)
	await create_timer(0.2).timeout
	net.campaign_state.player.foodKg = 0
	net.campaign_state.player.heroes["3"] = {"hp":1,"maxHp":4,"hichNghiaRevived":true}
	assert(net.campaign_state.player.heroes["3"].hichNghiaRevived)
	net.campaign_state.player.heroes[str(first_id)].hp = 0
	selector._populate_heroes()
	assert(selector._heal_controls.has(3))
	assert(selector._heal_controls[3].amount.max_value == 3)
	assert(selector._heal_controls[3].button.disabled)
	selector._select_hero(first_id)
	assert(selector._confirm.disabled and selector._preview_choose.disabled, "A fallen hero can still deploy")
	root.size = Vector2i(320, 568)
	selector._select_hero(55)
	for frame in range(4): await process_frame
	var drag := InputEventScreenDrag.new()
	drag.position = selector._preview_text.get_global_rect().get_center()
	drag.relative = Vector2(0, -120)
	selector._input(drag)
	assert(selector._preview_text.get_v_scroll_bar().value > 0, "Phone swipe did not scroll skills")
	selector.queue_free()
	await process_frame
	root.size = Vector2i(1280, 720)
	var home = load("res://scenes/home.tscn").instantiate()
	root.add_child(home)
	for frame in range(4): await process_frame
	var campaign_button: Button = home.find_child("CampaignButton", true, false)
	assert(campaign_button != null and campaign_button.text == "CHIẾN DỊCH")
	assert(campaign_button.get_global_rect().get_center().x > root.size.x * 0.65)
	assert(campaign_button.size.x >= 300 and campaign_button.size.y >= 60)
	for button in home.find_children("*", "Button", true, false):
		assert(button.text != "XUẤT CHINH", "Old left campaign item still exists")
	await _capture("campaign-home")
	home.queue_free()
	await process_frame
	var audio_manager = root.get_node("AudioManager")
	audio_manager.stop_bgm()
	audio_manager.bgm_player.stream = null
	await create_timer(1.5).timeout
	print("PASS campaign chaining, saved health, healing costs, phone swipe, soldier identity, layouts and home button")
	quit()
