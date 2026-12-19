extends SceneTree

const Albums = preload("res://scripts/resources/album_database.gd")
const Rewards = preload("res://scripts/resources/reward_database.gd")

func _initialize() -> void:
	call_deferred("_run")

func _capture(stem: String) -> void:
	if "--capture-mastery" in OS.get_cmdline_user_args():
		await create_timer(0.45).timeout
		await RenderingServer.frame_post_draw
		var path := "res://.review/%s-%dx%d.png" % [stem, root.size.x, root.size.y]
		assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path(path)) == OK)

func _run() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	var auth = root.get_node("AuthManager")
	var heroes = root.get_node("HeroDatabase")
	auth.disable_session_save = true
	auth.reset_to_defaults()
	assert(auth.hero_mastery.is_empty() and auth.claimed_album_milestones.is_empty())
	var seen := {}
	for page in Albums.PAGES:
		for id in Albums.PAGES[page].hero_ids:
			assert(heroes.hero_dict.has(id) and not seen.has(id))
			seen[id] = true
	assert(seen.size() == 100)
	for tier in range(1, 11):
		var threshold: int = Albums.XP[tier - 1]
		assert(Albums.tier(threshold) == tier)
		if tier > 1: assert(Albums.tier(threshold - 1) == tier - 1)
	var stats := {"damageDealt":4, "kills":1}
	var bounty := {"id":"BOUNTY_DMG_4"}
	var pvp := Rewards.match_rewards("match", 1, "2v2", stats, bounty, true, true, true)
	pvp.merge({"matchId":"match", "heroId":"HERO_47", "isWinner":true, "finishedAt":1})
	assert(pvp.masteryXP == 65)
	for i in range(4):
		pvp.matchId = "tier2_%d" % i
		assert(auth.claim_match_reward(pvp, "2v2"))
	assert(not auth.claim_match_reward(pvp, "2v2") and auth.mastery_xp_for(47) == 260)
	assert(auth.hero_mastery.size() == 1 and auth.claim_hero_mastery_reward(47, 2))
	assert(not auth.claim_hero_mastery_reward(47, 2) and not auth.claim_hero_mastery_reward(47, 3))
	var practice := Rewards.match_rewards("training", 1, "practice_2v2", stats, bounty, true, true, true)
	assert(practice.masteryXP == 0)
	practice.heroId = 56
	practice.isWinner = true
	practice.matchId = "training0"
	assert(not auth.claim_match_reward(practice, "practice_2v2") and auth.mastery_xp_for(56) == 0)
	var hero56 := pvp.duplicate()
	hero56.heroId = 56
	for i in range(4):
		hero56.matchId = "hero56_%d" % i
		assert(auth.claim_match_reward(hero56, "2v2"))
	assert(auth.mastery_xp_for(56) == 260)
	assert(Rewards.match_rewards("afk", 1, "2v2", {}, bounty, true, true, true).masteryXP == 0)
	assert(auth.preview_mastery_xp({"heroId":"HERO_999", "masteryXP":65, "lootEligible":true}) == 0)
	auth.hero_mastery["47"].x = Albums.XP[-1] - 90
	for i in range(2):
		pvp.matchId = "pvp%d" % i
		assert(auth.claim_match_reward(pvp, "2v2"))
	assert(auth.mastery_xp_for(47) == Albums.XP[-1] and Albums.XP[-1] == 40000 and auth.mastery_ready(47))
	auth.hero_levels["47"] = 2
	var silver: int = auth.current_silver
	for tier in range(3, 11):
		assert(auth.claim_hero_mastery_reward(47, tier) and not auth.claim_hero_mastery_reward(47, tier))
	assert(auth.current_silver == silver + 5000 and auth.current_skin_tickets == 1 and auth.get_material_count("ngoc_ty") >= 1)
	assert(auth.mastery_display(47) == {"frameId":"mastery_dragon", "masteryTier":10} and auth.mastery_shard_boxes == 1)
	assert(not auth.open_mastery_shard_box(-1) and auth.open_mastery_shard_box(56) and not auth.open_mastery_shard_box(56))
	assert(auth.get_hero_shards(47) == 10 and auth.get_hero_shards(56) == 20)
	auth.equip_title("legend_47")
	assert(auth.current_title == "legend_47" and auth.title_name("master_47") == "Phạt Tống Bình Chiêm")
	var album := "thang_long"
	for hid in [39,40,41,42]: auth.current_generals.append(heroes.get_hero(hid).slug)
	assert(auth.album_progress(album).owned == 5 and not auth.claim_album_milestone(album, "Đồng"))
	auth.current_generals.append(heroes.get_hero(43).slug)
	assert(auth.claim_album_milestone(album, "Đồng") and not auth.claim_album_milestone(album, "Đồng"))
	for hid in [44,45,46]: auth.current_generals.append(heroes.get_hero(hid).slug)
	assert(auth.claim_album_milestone(album, "Bạc") and not auth.claim_album_milestone(album, "Vàng"))
	auth.hero_levels["39"] = 2
	auth.hero_mastery["40"] = {"x":Albums.XP[4], "c":[]}
	assert(auth.album_progress(album).trained == 3 and auth.claim_album_milestone(album, "Vàng"))
	auth.equip_album_back(album)
	var data: Dictionary = JSON.parse_string(JSON.stringify(auth._workshop_data()))
	data.heroMastery["1"] = {"x":0,"c":[]}
	auth._load_workshop({})
	assert(auth.mastery_xp_for(47) == 0 and auth.equipped_card_back == "default")
	auth._load_workshop(data)
	assert(not auth.hero_mastery.has("1") and not auth.mastery_ready(47) and not auth.claim_album_milestone(album,"Vàng"))
	assert(auth.equipped_card_back == "album_back_thang_long" and auth.claimed_album_milestones.size() == 1)
	assert(auth.get_available_titles().any(func(t): return t.id == "epic_thang_long"))
	auth.current_user_id = "mastery-test"
	auth.current_user_email = "mastery@example.invalid"
	var path := "res://.review/mastery-profile-%d.json" % OS.get_process_id()
	auth.disable_session_save = false
	auth.save_session(path)
	auth.disable_session_save = true
	auth.reset_to_defaults()
	auth.load_saved_session(path)
	assert(auth.mastery_xp_for(47) == 40000 and auth.mastery_claimed(47, 10))
	assert(auth.current_title == "legend_47" and auth.equipped_card_back == "album_back_thang_long")
	assert(not auth.claim_match_reward(pvp, "2v2") and not auth.claim_hero_mastery_reward(47, 9))
	assert(DirAccess.remove_absolute(ProjectSettings.globalize_path(path)) == OK)
	if "--test-mobile-ui" in OS.get_cmdline_user_args():
		var ui = root.get_node("UIScaleManager")
		ui.current_scale = ui.MOBILE_SCALE
		ui._apply_theme_scale()
	auth.pending_exp_gain.clear()
	var home = load("res://scenes/home.tscn").instantiate()
	root.add_child(home)
	home._show_fullscreen_heroes()
	var gallery = home._fullscreen_heroes_panel
	gallery.find_child("Chronicle", true, false).pressed.emit()
	await process_frame
	assert(home.modal_overlay.visible and home.modal_title_label.text == "SỬ KÝ TRIỀU ĐẠI")
	var selector = home.modal_content_container.find_child("Chapters", true, false)
	selector.item_selected.emit(Albums.PAGES.keys().find(album))
	await process_frame
	await _capture("su-ky")
	home._hide_modal_immediate()
	home._show_hero_detail_popup(heroes.get_hero(56), false, gallery, "mastery")
	await process_frame
	var panel: Control = gallery.find_child("MasteryScroll", true, false)
	assert(panel.is_visible_in_tree())
	panel.find_child("ClaimTier2", true, false).pressed.emit()
	assert(auth.mastery_claimed(56, 2) and auth.get_hero_shards(56) == 30)
	await _capture("cong-huan")
	home.queue_free()
	await process_frame
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	battle.battle_mode_id = "2v2"
	var badge = battle.generals_data[battle.my_seat].avatar_node
	badge.set_mastery_frame(10, "mastery_dragon")
	assert(badge.get_node("Frame/MasteryFrame/DragonSeal").texture.resource_path.ends_with("hoang_de.png"))
	badge.set_mastery_frame(1, "mastery_dragon")
	assert(not badge.has_node("Frame/MasteryFrame"))
	assert(battle.get_node("TableTop/DeckHUD/CardBack").texture == Albums.card_back(album))
	var menu = battle.find_child("AlbumEmotes", true, false)
	assert(menu and menu.get_popup().item_count == 1)
	menu.get_popup().index_pressed.emit(0)
	assert(Albums.PAGES[album].emote in battle.get_node("ChatPanel").messages_view.get_parsed_text())
	battle.local_bounty = Rewards.evaluate_bounty("BOUNTY_DMG_4", {})
	battle.match_damage_dealt = 4
	battle.match_cards_used = 3
	battle._show_victory_defeat_modal(true)
	assert(battle.pending_match_result.heroId == battle.generals_data[battle.my_seat].hero_id and battle.pending_match_result.masteryXP == 55)
	await _capture("ket-tran-cong-huan")
	battle._stop_test_audio()
	battle.queue_free()
	await create_timer(0.4).timeout
	print("PASS mastery, albums, VN practice limit, claims, cosmetics and screens")
	quit()
