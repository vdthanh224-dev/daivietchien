extends SceneTree

const Season = preload("res://scripts/resources/season_database.gd")

func _initialize() -> void:
	call_deferred("_run")
	create_timer(90).timeout.connect(func(): quit(1))

func _capture(stem: String) -> void:
	if "--capture-season" in OS.get_cmdline_user_args():
		await create_timer(0.3).timeout
		await RenderingServer.frame_post_draw
		var path := "res://.review/%s-%dx%d.png" % [stem, root.size.x, root.size.y]
		assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path(path)) == OK)

func _run() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	if "--test-season-layout" in OS.get_cmdline_user_args():
		await _check_season_layout()
		return
	var auth = root.get_node("AuthManager")
	var quests = root.get_node("DailyQuestSystem")
	var heroes = root.get_node("HeroDatabase")
	var net = root.get_node("NetworkClient")
	auth.reset_to_defaults()
	auth.disable_session_save = true
	auth._load_workshop({})
	assert(not heroes.is_skin_owned(47, "season_kim_diem"))
	assert(Season.days_left(Season.SEASON_START) == 35 and Season.days_left(Season.SEASON_START + Season.SEASON_SECONDS - 1) == 1)
	assert(Season.season_id(Season.SEASON_START + Season.SEASON_SECONDS) == 2)
	var monday := Time.get_unix_time_from_datetime_string("2027-01-03T17:00:00")
	assert(Season.weekly_mutator(monday - 1) == "HUYET_CHIEN")
	for i in 5: assert(Season.weekly_mutator(monday + i * 604800) == Season.MUTATORS.keys()[i])
	var pool := {}
	for i in 45:
		var day := Time.get_date_string_from_unix_time(monday + i * 86400)
		var ids: Array = quests.daily_ids(day)
		assert(ids == quests.daily_ids(day) and ids.size() == 7 and ids.slice(0,3) == ["login","battle","win"])
		for id in ids.slice(3):
			assert(ids.count(id) == 1 and not quests.quest_def(id).is_empty())
			pool[id] = true
	assert(pool.size() == 11)
	quests.ensure_today_quests()
	assert(quests.claim_quest("login").success and not quests.claim_quest("login").success)
	assert(auth.season_pass_data.seasonXp == 10)
	var match_result := {"matchId":"training","lootEligible":true,"isWinner":true,
		"rewardStats":{"healingDone":4,"equipmentsPlayed":3}, "bountyResult":{"completed":true}}
	assert(not auth.claim_match_reward(match_result, "practice_2v2"))
	assert(auth.claim_match_reward(match_result, "boss_coop"))
	assert(auth.season_pass_data.seasonXp == 10 and auth.weekly_brawl_progress.wins == 0)
	match_result.matchId = "away"
	match_result.lootEligible = false
	assert(auth.claim_match_reward(match_result, "brawl_weekly") and auth.weekly_quests_data.progress.battle == 1)
	match_result.lootEligible = true
	for i in range(9):
		match_result.matchId = "weekly_%d" % i
		match_result.isWinner = i < 5
		assert(auth.claim_match_reward(match_result, "brawl_weekly"))
		assert(not auth.claim_match_reward(match_result, "brawl_weekly"))
	assert(auth.season_pass_data.seasonXp == 380 and auth.weekly_brawl_progress.wins == 5)
	for id in quests.WEEKLY_QUEST_DEFS:
		assert(auth.weekly_quests_data.progress[id] == quests.WEEKLY_QUEST_DEFS[id].target)
		assert(auth.claim_weekly_quest(id) and not auth.claim_weekly_quest(id))
	assert(auth.season_pass_data.seasonXp == 1380)
	var silver: int = auth.current_silver
	var tickets: int = auth.current_hero_tickets
	for wins in [1,3,5]: assert(auth.claim_brawl_milestone(wins) and not auth.claim_brawl_milestone(wins))
	assert(auth.current_silver == silver + 500 and auth.current_hero_tickets == tickets + 1)
	assert(auth.pending_season_shards == 5 and not auth.claim_season_shards(0))
	assert(auth.claim_season_shards(47) and auth.get_hero_shards(47) == 5)
	assert(not auth.claim_season_tier(20))
	auth.season_pass_data.seasonXp = 0
	for tier in range(1,41):
		auth.add_season_xp(100)
		assert(auth.season_level() == tier)
		if tier != 19: assert(auth.claim_season_tier(tier) and not auth.claim_season_tier(tier))
	auth.add_season_xp(900)
	assert(auth.season_pass_data.seasonXp == 4000 and not auth.claim_season_tier(41))
	assert(heroes.is_skin_owned(47, "season_kim_diem") and not heroes.is_skin_owned(1, "season_kim_diem"))
	heroes.equip_skin(47, "season_kim_diem")
	assert(net._get_hero_equipped_skin_id(47) == "season_kim_diem" and heroes.get_skin_texture(47, "season_kim_diem") != null)
	auth.equip_season_back()
	auth.equip_title("season_title")
	assert(auth.current_title == "season_title" and auth.title_name(auth.current_title) == "Thiên Hạ Quy Tâm")
	var saved: Dictionary = JSON.parse_string(JSON.stringify(auth._workshop_data()))
	auth._load_workshop({})
	auth._load_workshop(saved)
	assert(auth.season_level() == 40 and not auth.claim_season_tier(40) and not auth.claim_brawl_milestone(5))
	assert(not auth.claim_weekly_quest("battle") and auth.equipped_card_back == "season_back")
	auth.ensure_season_data(monday - 1)
	auth.weekly_brawl_progress.wins = 5
	auth.weekly_quests_data.progress.battle = 10
	auth.ensure_season_data(monday)
	assert(auth.weekly_brawl_progress.wins == 0 and auth.weekly_quests_data.progress.is_empty())
	auth.ensure_season_data(Season.SEASON_START + Season.SEASON_SECONDS * 10)
	assert(auth.season_pass_data.seasonXp == 0 and auth.season_pass_data.claimedTiers.is_empty())
	assert(heroes.is_skin_owned(47, "season_kim_diem") and auth.pending_season_shards > 0)
	auth._load_workshop(saved)
	auth.current_user_id = "season-test"
	auth.current_user_email = "season@example.invalid"
	var save_path := "res://.review/season-profile-%d.json" % OS.get_process_id()
	auth.disable_session_save = false
	auth.save_session(save_path)
	auth.disable_session_save = true
	auth.reset_to_defaults()
	auth.load_saved_session(save_path)
	await process_frame
	assert(auth.season_level() == 40 and auth.current_title == "season_title" and heroes.get_equipped_skin_id(47) == "season_kim_diem")
	assert(not auth.claim_season_tier(40) and not auth.claim_brawl_milestone(5) and not auth.claim_weekly_quest("battle"))
	assert(DirAccess.remove_absolute(ProjectSettings.globalize_path(save_path)) == OK)
	auth.current_user_id = ""
	auth.current_user_email = ""
	var malformed := saved.duplicate(true)
	malformed.season.seasonXp = []
	malformed.season.claimedTiers = [0,1.5,41,"1"]
	malformed.weeklyQuests.progress = {"battle":[]}
	malformed.weeklyQuests.claimed = ["unknown"]
	malformed.weeklyBrawl.wins = []
	malformed.weeklyBrawl.claimed = [1.5,3.1,"5"]
	malformed.seasonShards = []
	auth._load_workshop(malformed)
	assert(auth.season_pass_data.seasonXp == 0 and auth.season_pass_data.claimedTiers.is_empty())
	assert(auth.weekly_quests_data.progress.is_empty() and auth.weekly_quests_data.claimed.is_empty())
	assert(auth.weekly_brawl_progress.wins == 0 and auth.weekly_brawl_progress.claimed.is_empty() and auth.pending_season_shards == 0)
	auth._load_workshop(saved)
	var base := Season.brawl_deck("")
	var vt := Season.brawl_deck("VAN_TIEN")
	assert(vt.size() == base.size() and vt.filter(func(c): return int(c.get("subType", -1)) == 18).size() == 4)
	for card in vt.filter(func(c): return ":vt" in str(c.id)):
		assert(CardDatabase.get_card(card.id).suit == card.suit and CardDatabase.create_card_from_dict(card).suit == card.suit)
		var card_ui = load("res://scenes/components/card_ui.tscn").instantiate()
		root.add_child(card_ui)
		card_ui.setup_card_data(card.id, card.name, card.rank, card.suit, card.cat, card.desc, card.subType)
		assert(card_ui.card_data.suit == card.suit and card_ui.card_data.id == card.id)
		card_ui.queue_free()
	var boosted := Season.brawl_deck("MUA_CAM_NANG")
	assert(boosted.size() == base.size())
	for subtype in [11,13,15,23,24]:
		var matches := func(c): return c.subType == subtype
		assert(boosted.filter(matches).size() == 2 * base.filter(matches).size())
	if "--test-mobile-ui" in OS.get_cmdline_user_args():
		var ui = root.get_node("UIScaleManager")
		ui.current_scale = ui.MOBILE_SCALE
		ui._apply_theme_scale()
	auth.pending_exp_gain.clear()
	for law in Season.MUTATORS:
		assert(change_scene_to_file("res://scenes/home.tscn") == OK)
		await scene_changed
		var home = current_scene
		if law == "VAN_TIEN":
			assert(home.season_nav.get_node("RewardDot").visible)
			home.season_nav.pressed.emit()
			await process_frame
			var claim = home.modal_content_container.find_child("SeasonTier19", true, false)
			assert(claim and not claim.disabled)
			claim.pressed.emit()
			assert(auth.season_pass_data.claimedTiers.has(19))
			home._open_season("season", 19)
			await create_timer(0.3).timeout
			var rewards_scroll = home.modal_content_container.find_child("SeasonRewardsScroll", true, false) as ScrollContainer
			var rewards_row = home.modal_content_container.find_child("SeasonRewardsRow", true, false) as HBoxContainer
			assert(rewards_scroll and rewards_row and rewards_row.get_child_count() == 40)
			assert(rewards_row.get_child(0).get_global_rect().position.x < rewards_row.get_child(1).get_global_rect().position.x)
			await _capture("chieu-chi-mua")
			var start_scroll: int = rewards_scroll.scroll_horizontal
			var touch := InputEventScreenTouch.new()
			touch.position = rewards_scroll.get_global_rect().get_center()
			touch.pressed = true
			root.push_input(touch, true)
			var drag := InputEventScreenDrag.new()
			drag.position = touch.position - Vector2(110, 0)
			drag.relative = Vector2(-110, 0)
			root.push_input(drag, true)
			touch.pressed = false
			touch.position = drag.position
			root.push_input(touch, true)
			await process_frame
			assert(rewards_scroll.scroll_horizontal > start_scroll, "Dragging the rewards track must scroll horizontally from tier 19")
			home._open_season_collection()
			await _capture("qua-mua-cap-40")
			home._open_season("weekly")
			await _capture("nhiem-vu-tuan")
			home._open_season("brawl")
			assert(home.modal_content_container.find_children("*", "Button", true, false).all(func(b): return "Tập Huấn" not in b.text))
			await _capture("thuong-loan-dau")
		net.active_mode_id = "brawl_weekly"
		net.my_seat = 1
		var mm := root.get_node("AppwriteMatchmaking")
		mm.current_room = {}
		mm.draft_slots = [
			{"seat":1,"userId":"u1","isPlayer":true,"isAI":false,"isDragon":true,"heroId":47},
			{"seat":2,"userId":"b2","isAI":true,"isDragon":false,"heroId":1},
			{"seat":3,"userId":"b3","isAI":true,"isDragon":true,"heroId":3},
			{"seat":4,"userId":"b4","isAI":true,"isDragon":false,"heroId":2},
		]
		home.queue_free()
		await process_frame
		var board = load("res://scenes/battle_2v2.tscn").instantiate()
		board.mutator_id = law
		root.add_child(board)
		current_scene = board
		await process_frame
		assert(board.battle_mode_id == "brawl_weekly" and board.mutator_id == law and not board.is_network_mode)
		assert(board.mutator_button.visible and board.mutator_button.text == Season.MUTATORS[law][0])
		assert(board.get_node("TableTop/DeckHUD/CardBack").texture.resource_path.ends_with("card_back_chieu_chi.png"))
		var player: Dictionary = board.generals_data[board.my_seat]
		assert(board.turn_generation == 1 and player.hand_count >= 5)
		if law == "VAN_TIEN":
			assert(player.hand_count == 6 and board._get_max_slashes_allowed(player) == 1)
			player.turns_taken = 2
			assert(board._get_max_slashes_allowed(player) == 2)
		if law == "HUYET_CHIEN":
			var hero_db = root.get_node("HeroDatabase")
			for g in board.generals_data.values():
				var raw_hero: Dictionary = hero_db.get_hero(int(g.get("hero_id", 1)))
				var base_max: int = maxi(1, int(raw_hero.get("maxHp", 4)) - 1)
				var base_hp: int = mini(base_max, maxi(1, int(raw_hero.get("hp", raw_hero.get("maxHp", 4))) - 1))
				assert(g.max_hp == base_max and g.hp == base_hp and g.hand_count >= 6)
				if not g.isPlayer:
					assert(g.hand_cards.any(func(c): return c.subType == 1) and g.hand_cards.any(func(c): return c.subType == 5))
			board._revive_hich_nghia(board.my_seat)
			assert(player.hp <= player.max_hp)
		if law == "LIEN_HOAN_NGU_HANH":
			assert(board.generals_data.values().filter(func(g): return g.get("is_chained",false)).size() == 2)
			for g in board.generals_data.values(): g.is_chained = true
			board._begin_brawl_local_turn()
			assert(board.generals_data.values().filter(func(g): return g.get("is_chained",false)).size() == 2, "Local chain marks must refresh each turn")
			assert(board._brawl_element(1) == "WATER" and board._brawl_element(2) == "FIRE")
		if law == "KHO_BAU_HOANG_THANH":
			for g in board.generals_data.values(): assert(g.equipment_cards.size() == 2 and g.equipped_weapon != "")
			await _capture("tap-huan-loan-dau")
			board.match_cards_used = 4
			board._show_victory_defeat_modal(true)
			assert(board.pending_match_result.rewardStats.cardsPlayed == 4)
			await _capture("ket-tran-loan-dau")
		board._stop_test_audio()
	current_scene.queue_free()
	await process_frame
	var ai_script := GDScript.new()
	ai_script.source_code = "extends \"res://scenes/battle_2v2.gd\"\nfunc _next_turn() -> void:\n\tset_meta(\"ended\", true)\nfunc _handle_slash_attack(attacker_seat: int, target_seat: int, damage_amount: int = 1, damage_element: String = \"NORMAL\", slash_card_suit: String = \"\", element_resolved: bool = false) -> void:\n\tgenerals_data[target_seat].hp -= damage_amount\n"
	assert(ai_script.reload() == OK)
	var ai_board = load("res://scenes/battle_2v2.tscn").instantiate()
	ai_board.set_script(ai_script)
	root.add_child(ai_board)
	ai_board.mutator_id = "VAN_TIEN"
	ai_board.current_turn_seat = 2
	ai_board.ai_fast_forward_active = true
	for seat in ai_board.generals_data:
		var g: Dictionary = ai_board.generals_data[seat]
		g.hero_id = 0
		g.hero_data = {}
		g.hp = 20
		g.max_hp = 20
		g.is_alive = seat != ai_board.my_seat
		g.hand_cards = []
		g.hand_count = 0
		g.equipment_cards = []
	for i in 3: ai_board.generals_data[2].hand_cards.append(base[i].duplicate(true))
	ai_board.generals_data[2].hand_count = 3
	await ai_board._execute_ai_turn(2)
	assert(ai_board.generals_data[3].hp == 19 and ai_board.generals_data[2].hand_cards.size() == 2)
	ai_board.generals_data[2].turns_taken = 2
	ai_board.slashes_used_this_turn = 0
	await ai_board._execute_ai_turn(2)
	assert(ai_board.generals_data[3].hp == 17 and ai_board.generals_data[2].hand_cards.is_empty() and ai_board.has_meta("ended"))
	ai_board._stop_test_audio()
	ai_board.queue_free()
	heroes.equip_skin(47, "default")
	await create_timer(0.4).timeout
	print("PASS season tiers 1–40, daily and weekly quests, cosmetics, rollover and five brawl practice modes")
	quit()

func _check_season_layout() -> void:
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	root.content_scale_size = Vector2i.ZERO
	var auth = root.get_node("AuthManager")
	var ui = root.get_node("UIScaleManager")
	root.get_node("AudioManager").is_muted = true
	auth.reset_to_defaults()
	auth.disable_session_save = true
	var home = load("res://scenes/home.tscn").instantiate()
	root.add_child(home)
	current_scene = home
	await create_timer(0.3).timeout
	for dimensions in [Vector2i(640, 360), Vector2i(915, 412), Vector2i(1280, 720)]:
		root.size = dimensions
		await create_timer(0.25).timeout
		for text_scale in [1.0, 1.18]:
			ui.current_scale = text_scale
			ui._apply_theme_scale()
			for state in ["new", "ready", "complete"]:
				auth.ensure_season_data()
				auth.season_pass_data.seasonXp = 80 if state == "new" else 1780 if state == "ready" else 4000
				auth.season_pass_data.claimedTiers.clear()
				for tier in range(1, 14 if state == "ready" else 41 if state == "complete" else 1):
					auth.season_pass_data.claimedTiers.append(tier)
				home._open_season()
				await create_timer(0.25).timeout
				var bounds: Rect2 = home.modal_scroll.get_global_rect().grow(1)
				var content: Control = home.modal_content_container
				var claim := content.find_child("SeasonClaimAll", true, false) as Button
				var collection := content.find_child("SeasonCollection", true, false) as Button
				var art := content.find_child("SeasonHeroArt", true, false) as TextureRect
				var scroll := content.find_child("SeasonRewardsScroll", true, false) as ScrollContainer
				var row := content.find_child("SeasonRewardsRow", true, false) as HBoxContainer
				var message := "%s scale %s state %s" % [dimensions, text_scale, state]
				var viewport_bounds := Rect2(Vector2.ZERO, Vector2(dimensions))
				assert(viewport_bounds.encloses(home.modal_panel.get_global_rect()), message)
				assert(home.modal_panel.get_global_rect().encloses(home.modal_title_label.get_global_rect()), message)
				assert(home.modal_scroll.vertical_scroll_mode == ScrollContainer.SCROLL_MODE_AUTO, message)
				assert(bounds.encloses(claim.get_global_rect()) and bounds.encloses(collection.get_global_rect()), message)
				assert(bounds.intersects(scroll.get_global_rect()) and art.size.y >= 50, message)
				assert(claim.size.y >= 44 and collection.size.y >= 44 and row.get_child_count() == 40, message)
				assert(home.modal_scroll.get_h_scroll_bar().max_value <= home.modal_scroll.get_h_scroll_bar().page, message)
				for tier in range(1, 41):
					var button := row.find_child("SeasonTier%d" % tier, true, false) as Button
					assert(button.get_global_rect().end.y <= scroll.get_global_rect().end.y + 1 and button.size.y >= 44, message)
				var vertical_bar: ScrollBar = home.modal_scroll.get_v_scroll_bar()
				home.modal_scroll.scroll_vertical = int(vertical_bar.max_value)
				await process_frame
				assert(bounds.encloses(collection.get_global_rect()), message)
				home.modal_scroll.scroll_vertical = 0
				await _capture("season-%s-scale%d" % [state, roundi(text_scale * 100)])
				if state == "ready":
					var silver_before: int = auth.current_silver
					claim.pressed.emit()
					await create_timer(0.25).timeout
					assert(auth.season_pass_data.claimedTiers.size() == 17 and auth.current_silver == silver_before + 600)
					assert(not auth.claim_season_tier(16), "Batch claim must remain idempotent")
			for section in ["weekly", "brawl"]:
				home._open_season(section)
				await create_timer(0.25).timeout
				var play := home.modal_content_container.find_child("SeasonPlay", true, false) as Button
				assert(home.modal_scroll.get_global_rect().grow(1).encloses(play.get_global_rect()))
				assert(play.size.y >= 44 and home.modal_scroll.get_h_scroll_bar().max_value <= home.modal_scroll.get_h_scroll_bar().page)
				await _capture("season-%s-scale%d" % [section, roundi(text_scale * 100)])
			assert(await _check_friends_empty_layout(home, text_scale), "Friends empty layout at %s scale %s" % [dimensions, text_scale])
	auth.pending_season_shards = 5
	auth.season_cosmetics.assign(["season_back", "season_kim_diem", "season_title"])
	home._open_season_collection()
	await create_timer(0.25).timeout
	var choice := home.modal_content_container.find_child("SeasonShardChoice", true, false) as OptionButton
	var hero_id := choice.get_selected_id()
	var before: int = auth.get_hero_shards(hero_id)
	home.modal_content_container.find_child("SeasonShardClaim", true, false).pressed.emit()
	await process_frame
	assert(auth.pending_season_shards == 0 and auth.get_hero_shards(hero_id) == before + 5)
	var preview := home.modal_content_container.find_child("SeasonSkinPreview", true, false) as Button
	preview.pressed.emit()
	await create_timer(0.25).timeout
	assert(home._fullscreen_heroes_panel.find_children("*", "Label", true, false).any(func(label): return label.text.begins_with("Xem thử · Kim Diễm") and label.is_visible_in_tree()))
	home.queue_free()
	await process_frame
	root.get_node("AudioManager").stop_bgm()
	print("PASS season layout at three sizes and two text scales, season actions, batch claim, shard choice, cosmetic preview and friend search focus")
	quit()

func _check_friends_empty_layout(home: Control, text_scale: float) -> bool:
	home._social_friends.clear()
	home._social_incoming.clear()
	home._social_search_results.clear()
	home._last_friend_search_query = ""
	home._show_friends_modal()
	await create_timer(0.25).timeout
	await _capture("friends-empty-scale%d" % roundi(text_scale * 100))
	var find_friend := home.modal_content_container.find_child("FriendsEmptySearch", true, false) as Button
	var bounds: Rect2 = home.modal_scroll.get_global_rect().grow(1)
	if not find_friend or find_friend.size.y < 44 or not bounds.encloses(find_friend.get_global_rect()):
		return false
	find_friend.pressed.emit()
	await process_frame
	var search := home.modal_content_container.find_children("*", "LineEdit", true, false)[0] as LineEdit
	return search.has_focus() and bounds.encloses(search.get_global_rect())
