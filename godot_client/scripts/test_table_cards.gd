extends SceneTree

# --headless --script res://scripts/test_table_cards.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")
	create_timer(35).timeout.connect(func(): quit(1))

func _entry(key: int, name_on_card: String, caster: int, targets: Array, pending := true) -> Dictionary:
	return {"key":key, "card":{"id":"table-%d" % key, "name":name_on_card, "suit":"Heart", "rank":2, "category":2},
		"casterSeat":caster, "targetSeats":targets, "pending":pending}

func _capture(stem: String) -> void:
	if "--capture-table" in OS.get_cmdline_user_args():
		await RenderingServer.frame_post_draw
		assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/%s.png" % stem)) == OK)

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	var net = root.get_node("NetworkClient")
	var matchmaking = root.get_node("AppwriteMatchmaking")
	var audio = root.get_node("AudioManager")
	audio.reduced_motion = true
	audio.is_muted = true
	net.my_seat = 1
	for count in [4, 8]:
		net.active_mode_id = "2v2" if count == 4 else "dynasty_8"
		var slots := []
		for seat in range(1, count + 1): slots.append({"seat":seat, "heroId":"HERO_%d" % seat})
		matchmaking.current_room = {"modeId":net.active_mode_id, "slots":slots}
		matchmaking.draft_slots.clear()
		var battle = load("res://scenes/battle_2v2.tscn").instantiate()
		root.add_child(battle)
		var state := {"roomId":"table-%d" % count, "status":"PLAYING", "phase":"PLAY", "turnSeat":1,
			"modeId":net.active_mode_id, "players":[], "tableCards":[]}
		for seat in range(1, count + 1):
			state.players.append({"seat":seat, "heroId":"HERO_%d" % seat, "userName":"Người chơi %d" % seat,
				"hp":4,"maxHp":4,"isAlive":true,"hand":[],"equipments":[],"judgements":[]})
		battle._apply_network_game_state(state)
		await process_frame
		await process_frame
		state.phase = "AWAIT_AOE"
		state.waitingTargetSeat = 2
		state.waitingTimer = 40
		state.activeCard = {"casterSeat":1,"cardName":"Giặc Tới","reqType":"SLASH","targetSeat":2}
		state.tableCards.append(_entry(1,"Giặc Tới",1,range(2,count+1)))
		battle._apply_network_game_state(state)
		assert(battle.showcase_entries.size() == 1)
		# Geometry verifies avatar -> real destinations, even when the card has a table position.
		var source: Vector2 = battle.card_fx_layer.get_global_transform().affine_inverse() * battle._get_seat_ray_anchor(1)
		var rays := 0
		for node in battle.card_fx_layer.get_children():
			if node is Line2D:
				assert(node.points[0].distance_to(source) < 1)
				rays += 1
		assert(rays == count-1, "AOE did not reach every destination")
		# Response settles independently; root and any counter-nullifies stay pending.
		state.tableCards.append(_entry(2,"Trảm",2,[1],false))
		for key in range(3, 12): state.tableCards.append(_entry(key,"Diệu Kế Phá Mưu",2 if key%2 else 3,[3 if key%2 else 2]))
		battle._apply_network_game_state(state)
		await create_timer(0.3).timeout
		assert(battle.showcase_entries.size() == 11, "Row dropped cards after the second entry")
		var y: float = battle.showcase_entries[0].node.position.y
		var last_x := -1.0
		for record in battle.showcase_entries:
			assert(absf(record.node.position.y-y) < 1 and record.node.position.x > last_x)
			last_x = record.node.position.x
		assert(battle.get_global_rect().encloses(battle.showcase_scroll.get_global_rect()), "Row overflowed viewport")
		assert(battle.showcase_scroll.get_h_scroll_bar().max_value > battle.showcase_scroll.size.x)
		var touch := InputEventScreenTouch.new()
		touch.position = battle.showcase_scroll.get_global_rect().get_center()
		touch.pressed = true
		battle._input(touch)
		var drag := InputEventScreenDrag.new()
		drag.position = touch.position - Vector2(170,0)
		battle._input(drag)
		assert(battle.showcase_scroll.scroll_horizontal > 100, "Horizontal touch swipe failed")
		touch.pressed = false
		battle._input(touch)
		battle.showcase_scroll.scroll_horizontal = 0
		await _capture("table-row-%d" % count)
		# Repeated snapshots neither duplicate cards nor restart their lifetime.
		var expiry: float = battle.showcase_entries[1].expires_at
		battle._apply_network_game_state(state)
		assert(battle.showcase_entries.size()==11 and battle.showcase_entries[1].expires_at==expiry)
		await create_timer(3.2).timeout
		assert(battle.showcase_entries.size()==10 and battle.showcase_entries[0].pending, "Pending card timed out")
		# Redirect updates the caption and draws toward the new target without creating a second card.
		state.tableCards[0].targetSeats = [3]
		battle._apply_network_game_state(state)
		assert(battle.showcase_entries.size()==10 and battle.showcase_entries[0].targets==[3])
		assert(battle.generals_data[3].name in battle.showcase_entries[0].banner.get_child(0).text)
		# Reaction controls remain clear below the entire row.
		battle._prompt_reaction_modal("DIỆU KẾ", "Phá lá Diệu Kế vừa dùng", "Diệu Kế Phá Mưu", "BỎ QUA", "DÙNG",40)
		battle._update_showcase_layout()
		await process_frame
		assert(not battle.showcase_scroll.get_global_rect().intersects(battle.get_node("DodgeModal/Dim/Box").get_global_rect()))
		await _capture("table-reaction-%d" % count)
		battle.dodge_modal.hide()
		for item in state.tableCards: item.pending = false
		state.phase = "PLAY"
		state.waitingTargetSeat = 0
		battle._apply_network_game_state(state)
		await create_timer(1.4).timeout
		assert(battle.showcase_entries.is_empty() and not battle.showcase_scroll.visible, "Settled row intercepted input")
		# Reconnect restores only live cards, skipping already resolved history.
		state.roomId += "-next"
		state.tableCards[0].pending = true
		state.phase = "AWAIT_AOE"
		state.waitingTargetSeat = 2
		battle._apply_network_game_state(state)
		assert(battle.showcase_entries.size()==1 and battle.showcase_entries[0].table_key==1)
		# The local resolver supports the same alternating counter chain without a cap.
		battle.is_network_mode = false
		battle.is_waiting_dodge = false
		battle.is_waiting_rescue = false
		for general in battle.generals_data.values():
			general.hand_cards = []
			general.hand_count = 0
		battle.generals_data[2].isDragon = false
		battle.generals_data[3].isDragon = true
		for key in range(9):
			battle.generals_data[2 if key%2==0 else 3].hand_cards.append(_entry(100+key,"Diệu Kế Phá Mưu",2,[]).card)
		var local_before: int = battle.showcase_entries.size()
		assert(await battle._maybe_local_nullify_delayed(battle.generals_data[2],"Giặc Tới","hóa giải"))
		assert(battle.showcase_entries.size()==local_before+9, "Local counter-nullify chain stopped early")
		assert(battle.generals_data[2].hand_cards.is_empty() and battle.generals_data[3].hand_cards.is_empty())
		# A local AOE root survives the full response loop, including time between victims.
		battle.is_network_mode = true
		battle._apply_network_game_state(state)
		battle.is_network_mode = false
		battle.generals_data[1].isPlayer = false
		battle.generals_data[1].is_alive = false
		battle.generals_data[2].hero_id = 1
		battle.generals_data[3].hero_id = 1
		battle.generals_data[4].hero_id = 1
		battle._animate_showcase_card("Giặc Tới","Giặc Tới",_entry(200,"Giặc Tới",1,[]).card)
		var aoe_record: Dictionary = battle.showcase_entries.back()
		battle.ai_fast_forward_active = true
		await battle._execute_aoe_attack(1,"Giặc Tới","Trảm")
		battle.ai_fast_forward_active = false
		assert(not aoe_record.pending and is_instance_valid(aoe_record.node))
		battle._stop_test_audio()
		battle.queue_free()
		await process_frame
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.bgm_player.stream = null
	await create_timer(0.6).timeout
	print("PASS 4/8-seat table: destinations, pending lifetime, ordered unlimited row, touch swipe, independent settlement, redirect, reaction clearance and reconnect")
	quit()
