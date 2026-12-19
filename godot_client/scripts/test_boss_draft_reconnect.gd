extends SceneTree

# Start server/server.js with BIND_HOST=127.0.0.1 PORT=18081. Pass -- --local-boss-draft-test.
func _initialize() -> void:
	call_deferred("_run")

func _until(check: Callable, description: String) -> bool:
	var deadline := Time.get_ticks_msec() + 25000
	while not check.call() and Time.get_ticks_msec() < deadline:
		await process_frame
	if Time.get_ticks_msec() < deadline:
		return true
	push_error(description)
	quit(1)
	return false

func _run() -> void:
	var net = root.get_node("NetworkClient")
	if "--local-boss-draft-test" not in OS.get_cmdline_user_args():
		push_error("Run with -- --local-boss-draft-test and an isolated Godot user directory")
		quit(1)
		return
	net.set_process(true)
	var mm = root.get_node("AppwriteMatchmaking")
	var auth = root.get_node("AuthManager")
	auth.disable_session_save = true
	net.auto_reconnect = false
	net.is_scanning_candidates = false
	net.is_connected_to_server = false
	net.my_seat = 1
	net.socket.close()
	net.socket = WebSocketPeer.new()
	var url := "ws://127.0.0.1:18081"
	if net.socket.connect_to_url(url) != OK:
		quit(1)
		return
	var local_socket: WebSocketPeer = net.socket
	mm.my_session_user_id = "draft_tester"
	mm.my_session_user_name = "Draft Tester"
	var mode := "2v2" if "--normal" in OS.get_cmdline_user_args() else ("brawl_weekly" if "--weekly" in OS.get_cmdline_user_args() else "boss_coop")
	var room_id := "test_%s_%d" % [mode, Time.get_ticks_usec()]
	var slots := []
	for seat in range(1, 5):
		slots.append({"seatNumber": seat, "userId": "draft_tester" if seat == 1 else "bot_%d" % seat,
			"userName": "Draft Tester" if seat == 1 else "Bot %d" % seat, "isAI": seat != 1})
	mm.current_room = {"roomId": room_id, "modeId": mode, "status": "STARTED", "slots": slots}
	change_scene_to_file("res://scenes/hero_select.tscn")
	await scene_changed
	var draft = current_scene
	if "--drop-completed" in OS.get_cmdline_user_args():
		# Exercise the final snapshot as the only route into battle.
		net.draft_completed.disconnect(draft._on_server_draft_completed)
	if not await _until(func(): return draft._draft_joined and draft._server_state_received and not draft.lock_in_btn.disabled, "Boss draft never enabled lock-in"):
		return
	var hero_id := int(draft.inspecting_hero.id)
	draft.lock_in_btn.pressed.emit()
	if not await _until(func(): return draft.is_player_locked, "Server did not confirm the pick"):
		return
	if net.get_active_match().get("phase") != "draft":
		push_error("Saved unfinished picks as a battle")
		quit(1)
		return
	var reconnect := "--no-reconnect" not in OS.get_cmdline_user_args()
	if reconnect:
		net.socket.close()
		if not await _until(func(): return not net.is_connected_to_server, "Socket did not disconnect"):
			return
		net.socket = WebSocketPeer.new()
		if net.socket.connect_to_url(url) != OK:
			quit(1)
			return
		local_socket = net.socket
	if not await _until(func(): return current_scene != null and current_scene.scene_file_path == "res://scenes/battle_2v2.tscn", "Reconnected draft did not open the battle"):
		return
	if not await _until(func(): return net.last_state.get("roomId") == room_id and net.last_state.get("status") == "PLAYING", "Battle never received the server snapshot"):
		return
	var state: Dictionary = net.last_state
	var battle = current_scene
	if not await _until(func(): return battle.latest_server_state.get("status") == "PLAYING" and battle.current_server_phase != "", "Battle did not apply the first server turn"):
		return
	assert(net.socket == local_socket, "The local test switched to a different server socket")
	assert(root.get_node("AudioManager").bgm_player.stream.resource_path == "res://assets/audio/bgm_suspense_fight.mp3", "Battle is playing the old soundtrack")
	var mode_ready: bool = str(state.players[3].heroId).begins_with("BOSS_") if mode == "boss_coop" else (not str(state.get("mutatorId", "")).is_empty() if mode == "brawl_weekly" else state.players.size() == 4)
	if net.get_active_match().get("phase") != "battle" or state.modeId != mode or state.players[0].heroId != "HERO_%d" % hero_id or not mode_ready or int(state.turnSeat) < 1:
		push_error("Battle roster or first turn did not match the draft")
		quit(1)
		return
	net.set_process(false)
	net.socket.close()
	current_scene._stop_test_audio()
	current_scene.queue_free()
	await create_timer(0.4).timeout
	print("PASS Godot %s lock-in, %s to %s, bot picks, battle scene, new BGM and first server turn" % [mode, "reconnect" if reconnect else "direct entry", url])
	quit()
