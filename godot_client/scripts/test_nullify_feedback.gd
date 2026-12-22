extends SceneTree

# --headless --script res://scripts/test_nullify_feedback.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")
	create_timer(25).timeout.connect(func(): quit(1))

func _response(seat: int, seq: int) -> Dictionary:
	return {"type":"NULLIFY_PLAYED", "casterSeat":seat, "seq":seq,
		"cardId":"nullify-%d" % seq, "cardName":"Diệu Kế Phá Mưu",
		"card":{"id":"nullify-%d" % seq, "name":"Diệu Kế Phá Mưu", "rank":1, "suit":"Heart", "category":2, "subType":10}}

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("AppwriteMatchmaking").current_room = {}
	var net = root.get_node("NetworkClient")
	net.my_seat = 1
	var audio = root.get_node("AudioManager")
	audio.reduced_motion = true
	audio.is_muted = false
	audio.voice_volume = 1.0
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	var state := {"status":"PLAYING", "phase":"PLAY", "turnSeat":1, "modeId":"2v2", "players":[],
		"actionHistory":[{"seq":100, "type":"GAME_START"}]}
	for seat in range(1, 5):
		state.players.append({"seat":seat, "heroId":"HERO_4" if seat == 3 else "HERO_1",
			"userName":"Người chơi %d" % seat, "hp":4, "maxHp":4, "isAlive":true, "hand":[], "handCount":2, "equipments":[]})
	battle._apply_network_game_state(state)
	await process_frame
	await process_frame
	audio.stop_battle_voice()
	audio._last_quote_started_ms = Time.get_ticks_msec()
	var quote_started: int = audio._last_quote_started_ms
	# Real failure: resolving the scroll overwrites delta, leaving Diệu Kế only in history.
	state.actionHistory.append(_response(2, 101))
	state.actionHistory.append({"seq":102, "type":"NULLIFY_RESOLVED"})
	state.delta = {"actionSeq":102, "type":"NULLIFY_RESOLVED"}
	battle._apply_network_game_state(state)
	assert(battle.showcase_entries.size() == 1, "History-only Diệu Kế was lost")
	var record: Dictionary = battle.showcase_entries.back()
	var card: Control = record.node.get_child(0).get_child(0)
	assert(card.card_name == "Diệu Kế Phá Mưu" and battle._get_card_info_from_ui(card).id == "nullify-101")
	assert("Người chơi 2" in record.banner.get_child(0).text and battle.generals_data[2].name in record.banner.get_child(0).text)
	assert(battle.generals_data[2].avatar_node.skill_banner.text == "DIỆU KẾ")
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path.ends_with("/dieu_ke_pha_muu.wav"))
	assert(audio._last_quote_started_ms == quote_started, "Card name changed the hero quote cooldown")
	# State then delta delivery, even with an intervening event, must not replay it.
	var expires: float = record.expires_at
	battle._on_network_action_received(state.delta)
	battle._apply_network_game_state(state)
	var duplicate := _response(2, 101)
	duplicate.erase("seq")
	duplicate.actionSeq = 101
	battle._on_network_action_received(duplicate)
	assert(battle.showcase_entries.size() == 1 and battle.showcase_entries.back().expires_at == expires)
	# Counter-nullify from a woman uses her own caption, avatar and voice.
	audio.stop_battle_voice()
	state.actionHistory.append(_response(3, 103))
	state.phase = "AWAIT_NULLIFY"
	state.waitingTargetSeat = 1
	state.waitingTimer = 20
	state.nullifyChain = {"rootCard":{"name":"Mở Kho Cứu Tế"}, "casterSeat":2, "targetSeat":1, "isCanceled":true}
	battle._apply_network_game_state(state)
	assert(battle.showcase_entries.size() == 2)
	record = battle.showcase_entries.back()
	assert("Người chơi 3" in record.banner.get_child(0).text)
	assert(audio.voice_player.playing and audio.voice_player.stream.resource_path.ends_with("/dieu_ke_pha_muu_female.wav"))
	battle._update_showcase_layout()
	await process_frame
	assert(record.node.is_visible_in_tree() and record.banner.is_visible_in_tree(), "Reaction panel hid the public caster caption")
	assert(battle.dodge_confirm_btn.text.contains("DIỆU KẾ"))
	if "--capture-nullify" in OS.get_cmdline_user_args():
		await create_timer(0.3).timeout
		await RenderingServer.frame_post_draw
		assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/nullify-reaction.png")) == OK)
	battle.dodge_modal.hide()
	# The player's own response appears only on confirmation, once.
	var own := _response(1, 104)
	state.players[0].hand = [own.card]
	battle._apply_network_game_state(state)
	var before: Control = battle.showcase_entries.back().node
	battle.current_server_phase = "AWAIT_NULLIFY"
	battle.current_waiting_seat = 1
	battle.is_waiting_dodge = true
	battle.current_reaction_required_type = "Diệu Kế Phá Mưu"
	battle.selected_dodge_card_ui = battle.hand_container.get_child(0)
	net.campaign_mode = true
	net._campaign_request_busy = true
	battle._on_dodge_confirmed()
	assert(net._campaign_action_queue.back().cardId == "nullify-104")
	assert(battle.showcase_entries.back().node == before, "Unconfirmed response was presented twice")
	net._campaign_action_queue.clear()
	net._campaign_request_busy = false
	net.campaign_mode = false
	state.players[0].hand = []
	state.phase = "PLAY"
	state.waitingTargetSeat = 0
	state.actionHistory.append(own)
	audio.stop_battle_voice()
	battle._apply_network_game_state(state)
	assert("Người chơi 1" in battle.showcase_entries.back().banner.get_child(0).text)
	assert(battle.hand_container.get_child_count() == 0)
	# Card center must depart from the actual avatar, then arrive at its table slot.
	audio.reduced_motion = false
	battle._show_nullify_card(2, _response(2, 105).card)
	card = battle.showcase_entries.back().node.get_child(0).get_child(0)
	var flying: Control = battle.card_fx_layer.get_node("FlyingTableCard")
	var origin: Vector2 = battle._get_seat_ray_anchor(2)
	var closest := INF
	var deadline := Time.get_ticks_msec() + 500
	while Time.get_ticks_msec() < deadline:
		await process_frame
		if is_instance_valid(flying): closest = minf(closest, (flying.get_global_transform() * flying.pivot_offset).distance_to(origin))
	assert(closest < 50.0, "Diệu Kế did not depart from the caster: closest distance %s" % closest)
	await create_timer(0.2).timeout
	var center: Vector2 = card.get_global_transform() * card.pivot_offset
	assert(center.distance_to(card.get_parent().get_global_rect().get_center()) < 3.0, "Card did not land in its showcase slot: %s vs %s" % [center, card.get_parent().get_global_rect()])
	if "--capture-nullify" in OS.get_cmdline_user_args():
		await RenderingServer.frame_post_draw
		assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/nullify-feedback.png")) == OK)
	# Local AI must use the same owner and announcement path.
	audio.stop_battle_voice()
	var actor: Dictionary = battle.generals_data[3]
	actor.hand_cards = [_response(3, 106).card]
	assert(await battle._maybe_local_nullify_delayed(actor, "Bãi Cọc Bạch Đằng", "hóa giải"))
	assert(actor.hand_cards.is_empty() and "Người chơi 3" in battle.showcase_entries.back().banner.get_child(0).text)
	assert(audio.voice_player.stream.resource_path.ends_with("/dieu_ke_pha_muu_female.wav"))
	# First snapshot must use the incoming identity, and skip old history on reconnect.
	audio.stop_battle_voice()
	battle.last_processed_history_seq = -1
	battle.last_nullify_feedback_seq = -1
	state.players[1].heroId = "HERO_4"
	state.players[1].generalName = "Lê Chân"
	state.players[1].userName = "Người vừa trở lại"
	state.actionHistory = [_response(2, 101), _response(2, 500), {"seq":501, "type":"NULLIFY_RESOLVED"}]
	battle._apply_network_game_state(state)
	assert(battle.last_nullify_feedback_seq == 500)
	assert(battle.showcase_entries.back().banner.get_child(0).text == "Người vừa trở lại\nLê Chân")
	assert(audio.voice_player.stream.resource_path.ends_with("/dieu_ke_pha_muu_female.wav"))
	battle._stop_test_audio()
	battle.queue_free()
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.bgm_player.stream = null
	await process_frame
	await create_timer(0.3).timeout
	print("PASS Diệu Kế history recovery, caster identity, male/female voice, reaction visibility, deduplication, own confirmation and source flight")
	quit()
