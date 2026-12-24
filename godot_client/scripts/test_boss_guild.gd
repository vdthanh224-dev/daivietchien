extends SceneTree
const Boss = preload("res://scripts/resources/boss_database.gd")

func _initialize() -> void:
	call_deferred("_run")

func _capture(stem: String) -> void:
	if "--capture-boss" in OS.get_cmdline_user_args():
		await create_timer(0.6).timeout
		await RenderingServer.frame_post_draw
		assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/%s-%dx%d.png" % [stem,root.size.x,root.size.y])) == OK)

func _run() -> void:
	var auth = root.get_node("AuthManager")
	if "--test-guild-directory" in OS.get_cmdline_user_args():
		assert(await _check_guild_directory())
		print("PASS guild directory rows, capacity, pagination, empty and error states")
		quit()
		return
	if "--test-mobile-ui" in OS.get_cmdline_user_args():
		var ui = root.get_node("UIScaleManager")
		ui.current_scale = ui.MOBILE_SCALE
		ui._apply_theme_scale()
	auth.reset_to_defaults()
	auth.disable_session_save = true
	auth._load_workshop({"guildWallet":{"shards":{"47":[],"invalid":9},"silver":{}},"bossPoints":{}})
	assert(auth.boss_points == 0 and auth.guild_wallet.shards.is_empty() and auth.guild_wallet.silver == 0)
	auth._load_workshop({})
	assert(auth.match_season_xp({"lootEligible":true,"bossId":"TO_DINH"}) == 0)
	assert(Boss.active(1796576400) == "TO_DINH")
	assert(Boss.select_relics(["seal","drum","drum","book"],0) == ["drum","book"])
	var old_silver: int = auth.current_silver
	auth.hero_shards = {"47":2}
	auth.apply_guild_wallet({"shards":{"47":-1},"silver":50},100)
	assert(auth.get_hero_shards(47) == 1 and auth.current_silver == old_silver+50)
	auth.apply_guild_wallet({"shards":{"47":-1},"silver":50},100)
	assert(auth.get_hero_shards(47) == 1 and auth.current_silver == old_silver+50)
	auth._load_workshop(JSON.parse_string(JSON.stringify(auth._workshop_data())))
	assert(auth.boss_points == 100 and auth.guild_wallet.silver == 50)
	for id in Boss.BOSSES:
		change_scene_to_file("res://scenes/home.tscn")
		await scene_changed
		await process_frame
		var home = current_scene
		home._open_expedition(id)
		assert(home.modal_overlay.visible)
		assert(home.modal_content_container.find_children("*","Button",true,false).all(func(b): return "Tập Huấn" not in b.text))
		await _capture("cong-boss-"+id)
		home.queue_free()
		await process_frame
		var net := root.get_node("NetworkClient")
		var mm := root.get_node("AppwriteMatchmaking")
		net.active_mode_id = "boss_coop"
		net.my_seat = 1
		mm.current_room = {}
		mm.draft_slots = [
			{"seat":1,"userId":"a","isPlayer":true,"isAI":false,"isDragon":true,"heroId":47},
			{"seat":2,"userId":"b2","isAI":true,"isDragon":true,"heroId":1},
			{"seat":3,"userId":"b3","isAI":true,"isDragon":true,"heroId":3},
			{"seat":4,"userId":"bot_boss","userName":Boss.BOSSES[id][0],"isAI":true,"isDragon":false,"heroId":2},
		]
		var board = load("res://scenes/battle_2v2.tscn").instantiate()
		board.boss_id = id
		root.add_child(board)
		current_scene = board
		await process_frame
		assert(board.boss_id == id and not board.is_network_mode and board.battle_mode_id == "boss_coop")
		assert(board.mutator_button.visible and board.mutator_button.text.contains("Hộ Quốc"))
		assert(board.generals_data[4].hp == Boss.BOSSES[id][1])
		assert(board.generals_data[2].isDragon and board.generals_data[3].isDragon and not board.generals_data[4].isDragon)
		assert(not board._hero_has_skill(board.generals_data[4],"hich_nghia"))
		assert(board._get_general_hand_limit(board.generals_data[1]) == board.generals_data[1].hp+2)
		var boss: Dictionary = board.generals_data[4]
		var rail: ProgressBar = boss.avatar_node.boss_health_bar
		assert(rail.visible and rail.value == boss.hp and rail.size.x <= 12 and rail.size.y > rail.size.x)
		await _capture("ban-boss-"+id)
		boss.hp = int(Boss.BOSSES[id][1])/2
		assert(board._boss_phase_two())
		boss.hp = int(Boss.BOSSES[id][1])
		if id == "THOAT_HOAN":
			board._apply_damage_to_general(4,4,1,"NORMAL",false,"slash")
			assert(boss.hp == 18)
			board._apply_damage_to_general(4,4,1,"FIRE",false,"slash")
			assert(boss.hp == 14)
			boss.hp = 10
			var cards: int = boss.hand_count
			board._boss_peach({"name":"Bánh Chưng"})
			assert(boss.hand_count == cards+1)
		elif id == "TO_DINH":
			board._apply_damage_to_general(4,1,1,"NORMAL",false,"slash")
			assert(boss.hp == 14)
			board._apply_damage_to_general(4,1,1,"NORMAL",false,"slash")
			assert(boss.hp == 13)
			board.generals_data[4].turns_taken = 2
			assert(board._get_max_slashes_allowed(board.generals_data[4]) == 2)
		elif id == "O_MA_NHI":
			board.generals_data[1].equipped_def_horse = "Ngựa Thủ"
			assert(board._calculate_distance(4,1) == 1)
		board._apply_network_game_state({"bossId":id,"modeId":"boss_coop","phase":"PLAY","turnSeat":1,"turnTimer":40,"players":[{"seat":4,"heroId":"BOSS_"+id,"generalName":Boss.BOSSES[id][0],"maxHp":Boss.BOSSES[id][1],"hp":boss.hp,"isAI":true}]})
		assert(board.generals_data[4].hero_id == 0 and board.generals_data[4].name == Boss.BOSSES[id][0])
		assert(not board._hero_has_skill(board.generals_data[4],"tien_thoai"))
		if id == "O_MA_NHI":
			board._apply_network_game_state({"bossId":id,"modeId":"boss_coop","phase":"AWAIT_AOE","turnSeat":4,"waitingTargetSeat":1,"waitingTimer":40,"activeCard":{"bossWave":true,"casterSeat":4,"cardName":"Sóng Dữ","reqType":"DODGE","reqName":"Đỡ hoặc Trang bị"}})
			assert(board.is_waiting_dodge and board.current_reaction_required_type == "Đỡ hoặc Trang bị")
			assert(not board.dodge_khien_may_btn.visible)
			await _capture("song-du")
		if id == "THOAT_HOAN":
			board._apply_network_game_state({"bossId":id,"modeId":"boss_coop","status":"FINISHED","players":[{"seat":4,"hp":0,"isAlive":false}],"result":{"matchId":"boss-test","winnerLabel":"Quân Hộ Quốc","winningTeamId":"defenders","isWinner":true,"bossId":id,"bossPoints":50,"statsBySeat":{"1":{"damageDealt":6,"cardsPlayed":3}}}})
			var result_labels := board.victory_defeat_modal.find_children("*","Label",true,false) as Array
			assert(board.victory_defeat_modal.visible and result_labels.any(func(label): return label.text.contains("+50 điểm Công Boss")))
			assert(board.pending_match_result.winnerLabel == "Quân Hộ Quốc")
			await _capture("ket-tran-cong-boss")
		board._stop_test_audio()
		board.is_game_over = true
		await create_timer(0.2).timeout
	change_scene_to_file("res://scenes/home.tscn")
	await scene_changed
	await process_frame
	var home = current_scene
	var content: Control = home._build_custom_room_hub_content()
	assert(content.find_children("*","Button",true,false).any(func(b): return b.text.contains("Công Boss")))
	content.free()
	var encoded: String = root.get_node("AppwriteMatchmaking").encode_room_string({"roomId":"bossq","modeId":"boss_coop","slots":[{"seatNumber":1,"userId":"a","userName":"A"},{"seatNumber":2,"userId":"empty"},{"seatNumber":3,"userId":"empty"},{"seatNumber":4,"userId":"bot_boss","userName":"Boss","isAI":true}]})
	var room: Dictionary = root.get_node("AppwriteMatchmaking").decode_room_string(encoded)
	assert(room.modeId == "boss_coop" and room.slots[3].isAI)
	home.mode_drawer_panel.show()
	await _capture("chon-che-do")
	home._close_mode_drawer()
	home._show_guild_data({"guild":null})
	await _capture("quan-doan-tao")
	home._show_guild_data({"guild":{"tag":"DSON","name":"Đông Sơn","points":3200,"level":4,"memberCount":2,"capacity":50},"points":400,"role":"LEADER","asked":47,"received":2,"claimed":[1000],"members":[{"id":"a","name":"Đoàn trưởng","role":"LEADER","points":400,"hero":47,"received":2},{"id":"b","name":"Người đồng đội có tên dài","role":"MEMBER","points":100,"hero":47,"received":1}]})
	assert(home.modal_content_container.find_children("*","Button",true,false).any(func(button): return button.text.contains("Tặng 1 mảnh")))
	var requested = home.modal_content_container.find_children("*","OptionButton",true,false).back()
	assert(requested.disabled and requested.get_selected_id() == 47)
	assert(home.modal_content_container.find_children("*","Label",true,false).any(func(lbl): return lbl.text.contains("2/5")))
	assert(home.modal_content_container.find_children("*","Label",true,false).any(func(lbl): return lbl.text == "2/50 thành viên"))
	await _capture("quan-doan")
	home._show_guild_data({"ranking":[{"name":"Đồng đội kiên cường","points":150}]})
	await _capture("bang-cong-boss")
	home._hide_modal_immediate()
	root.get_node("AppwriteMatchmaking").current_room = {"modeId":"boss_coop","slots":[{"seatNumber":1,"userId":"draft_one","userName":"Hộ Quốc"},{"seatNumber":2,"userId":"draft_two","userName":"Đồng đội"},{"seatNumber":3,"userId":"draft_three","userName":"Đồng đội"},{"seatNumber":4,"userId":"bot_boss","userName":"Chủ tướng địch","isAI":true,"heroId":101,"isLocked":true}]}
	change_scene_to_file("res://scenes/hero_select.tscn")
	await scene_changed
	await process_frame
	var draft = current_scene
	draft.is_draft_active = false
	draft._apply_authoritative_draft_slots([{"seat":4,"heroId":101,"heroName":"Ô Mã Nhi","maxHp":18,"startingHp":18,"hp":18,"isLocked":true,"isAI":true}])
	assert(draft.draft_slots[3].chosenHero.name == "Ô Mã Nhi" and draft.draft_slots[3].maxHp == 18)
	assert(draft._get_anonymous_slot_name(1).contains("Đồng minh") and draft._get_anonymous_slot_name(3).contains("Boss"))
	await _capture("chon-tuong-boss")
	current_scene.queue_free()
	await create_timer(0.3).timeout
	print("PASS three bosses, practice entry, teams, relics, phases, guild wallet and custom lobby")
	quit()

func _check_guild_directory() -> bool:
	var auth = root.get_node("AuthManager")
	auth.reset_to_defaults()
	auth.disable_session_save = true
	root.get_node("AudioManager").is_muted = true
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	root.content_scale_size = Vector2i.ZERO
	root.size = Vector2i(640, 360)
	var ui = root.get_node("UIScaleManager")
	ui.current_scale = ui.MOBILE_SCALE
	ui._apply_theme_scale()
	change_scene_to_file("res://scenes/home.tscn")
	await scene_changed
	var home = current_scene
	var data := {"guilds":[
		{"id":"g_DSON", "tag":"DSON", "name":"Đông Sơn", "memberCount":17, "capacity":50},
		{"id":"g_SONG", "tag":"SONG", "name":"Bạch Đằng", "memberCount":50, "capacity":50}
	], "nextCursor":"g_SONG"}
	home._show_guild_directory(data, true)
	await create_timer(0.25).timeout
	var within_screen := Rect2(Vector2.ZERO, Vector2(root.size)).encloses(home.modal_panel.get_global_rect())
	var labels: Array = home.modal_content_container.find_children("*", "Label", true, false)
	var buttons: Array = home.modal_content_container.find_children("*", "Button", true, false)
	var has_capacity := labels.any(func(label): return label.text == "17/50 thành viên") and labels.any(func(label): return label.text == "50/50 thành viên")
	var can_join := buttons.any(func(button): return button.text == "Gia nhập" and not button.disabled and button.size.y >= 44)
	var full := buttons.any(func(button): return button.text == "Đã đầy" and button.disabled)
	var can_advance := buttons.any(func(button): return button.text == "Trang sau")
	await _capture("danh-sach-quan-doan")

	var later_page: Array[String] = ["", "g_PREV"]
	home._show_guild_directory(data, false, later_page)
	await process_frame
	buttons = home.modal_content_container.find_children("*", "Button", true, false)
	var has_back := buttons.any(func(button): return button.text == "Trang trước")
	var current_member_can_browse := buttons.any(func(button): return button.text == "Quân đoàn của tôi")
	var current_member_cannot_join := not buttons.any(func(button): return button.text == "Gia nhập")

	home._show_guild_directory({"guilds":[]}, true)
	await process_frame
	labels = home.modal_content_container.find_children("*", "Label", true, false)
	var shows_empty := labels.any(func(label): return label.text == "Chưa có quân đoàn nào.")

	home._show_guild_directory({"error":"Mất kết nối thử"}, true)
	await process_frame
	labels = home.modal_content_container.find_children("*", "Label", true, false)
	buttons = home.modal_content_container.find_children("*", "Button", true, false)
	var shows_error := labels.any(func(label): return label.text == "Mất kết nối thử")
	var can_retry := buttons.any(func(button): return button.text == "Tải lại danh sách")
	home.queue_free()
	root.get_node("AudioManager").stop_bgm()
	await create_timer(0.3).timeout
	return (within_screen and has_capacity and can_join and full and can_advance and has_back
		and current_member_can_browse and current_member_cannot_join and shows_empty and shows_error and can_retry)
