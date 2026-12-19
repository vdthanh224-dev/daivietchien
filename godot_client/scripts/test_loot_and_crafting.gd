extends SceneTree

const DB = preload("res://scripts/resources/reward_database.gd")

func _initialize() -> void:
	call_deferred("_run")

func _capture(stem: String) -> void:
	if "--capture-workshop" in OS.get_cmdline_user_args():
		await create_timer(0.4).timeout
		await RenderingServer.frame_post_draw
		var path := "res://.review/%s-%dx%d.png" % [stem,root.size.x,root.size.y]
		assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path(path)) == OK)

func _run() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	var auth = root.get_node("AuthManager")
	auth._profile_save_in_flight = true
	auth._execute_save_profile_to_appwrite()
	assert(auth._profile_save_pending)
	auth._profile_save_in_flight = false
	auth._profile_save_pending = false
	auth.disable_session_save = true
	auth.reset_to_defaults()
	var sunday := Time.get_unix_time_from_datetime_string("2026-12-06T16:59:59")
	assert(DB.date_key(sunday,true) == "2026-11-30" and DB.date_key(sunday+1,true) == "2026-12-07")
	assert(DB.date_key(sunday) == "2026-12-06" and DB.date_key(sunday+1) == "2026-12-07")
	var stats := {"damageDealt":5,"cardsPlayed":8,"healingDone":1}
	var bounty := {"id":"BOUNTY_DMG_4"}
	var sample := DB.match_rewards("Đại Việt",1,"2v2",stats,bounty,true,true,true)
	assert(DB.create_bounty("Đại Việt",1,"2v2").id == "BOUNTY_SCROLL_2")
	assert(sample.lootDrops == [{"itemId":"dong_do","count":4},{"itemId":"sat_lam_son","count":2},{"itemId":"tram_huong","count":2},{"itemId":"ngoc_ty","count":1}])
	for id in DB.BOUNTIES:
		var def: Array = DB.BOUNTIES[id]
		assert(DB.evaluate_bounty(id,{def[1]:def[2]},true,true,true,true).completed)
		assert(not DB.evaluate_bounty(id,{}).completed)
	sample.merge({"matchId":"online","isWinner":true,"finishedAt":1})
	assert(auth.claim_match_reward(sample,"2v2"))
	assert(auth.current_silver == 5250 and auth.get_material_count("tram_huong") == 3)
	assert(not auth.claim_match_reward(sample,"2v2"))
	var removed := DB.match_rewards("Tập",1,"practice_2v2",stats,bounty,true,true,true)
	assert(removed.lootDrops.is_empty() and not removed.lootEligible and removed.masteryXP == 0)
	assert(not auth.claim_match_reward(removed,"practice_2v2"))
	assert(auth.preview_match_loot({"lootDrops":[{"itemId":"dong_do","count":3},{"itemId":"ngoc_ty","count":1}],"lootEligible":false}).items.is_empty())
	assert(auth.get_material_count("dong_do") == 4 and auth.get_material_count("sat_lam_son") == 2)
	assert(auth.get_material_count("ngoc_ty") == 1)
	for i in 42:
		assert(auth.claim_match_reward({"matchId":str(i),"finishedAt":100+i},"2v2"))
	assert(auth.claimed_match_rewards.size() == 40 and not auth.claim_match_reward(sample,"2v2"))
	assert(not auth.craft_recipe("skin_ticket").ok)
	auth.current_silver = 30000
	for id in DB.MATERIALS: auth.craft_materials[id] = 150
	assert(not auth.craft_recipe("shard_box",{"hero_id":999}).ok)
	assert(not auth.craft_recipe("shard_box",{"hero_id":[]}).ok)
	assert(not auth.craft_recipe("dynasty_summon",{"era":"?"}).ok)
	assert(auth.current_silver == 30000 and auth.get_material_count("dong_do") == 150)
	for i in 3: assert(auth.craft_recipe("shard_box",{"hero_id":47}).ok)
	assert(not auth.craft_recipe("shard_box",{"hero_id":47}).ok)
	assert(auth.get_material_count("dong_do") == 75 and auth.get_material_count("sat_lam_son") == 105 and auth.current_silver == 24000)
	assert(auth.get_hero_shards(47) == 30)
	for i in 2: assert(auth.craft_recipe("skin_ticket").ok)
	assert(auth.current_skin_tickets == 2 and not auth.craft_recipe("skin_ticket").ok)
	auth.craft_weekly_limits.weekKey = "old"
	assert(auth.craft_recipe("skin_ticket").ok and auth.weekly_crafts("shard_box") == 0)
	for id in ["card_back_dong_son","avatar_frame_bach_dang","title_doc_chien"]:
		assert(auth.craft_recipe(id).ok and not auth.craft_recipe(id).ok)
		auth.set_workshop_cosmetic(id,true)
	assert(auth.current_title == "title_doc_chien" and auth.equipped_card_back == "card_back_dong_son" and auth.equipped_avatar_frame == "avatar_frame_bach_dang")
	assert(auth.craft_recipe("dynasty_summon",{"era":"Trần"}).ok and auth.current_generals.size() == 2)
	var heroes = root.get_node("HeroDatabase")
	for id in range(48,76): auth.current_generals.append(heroes.get_hero(id).slug)
	var total: int = auth.get_total_hero_shards()
	assert(auth.craft_recipe("dynasty_summon",{"era":"Trần"}).ok and auth.get_total_hero_shards() == total+15)
	var saved: Dictionary = JSON.parse_string(JSON.stringify(auth._workshop_data()))
	auth._load_workshop({})
	auth._load_workshop(saved)
	assert(JSON.stringify(auth._workshop_data()).length() < 8000)
	assert(auth.get_material_count("dong_do") == 55 and auth.weekly_crafts("skin_ticket") == 1 and auth.claimed_match_rewards.size() == 40)
	assert(auth.equipped_avatar_frame == "avatar_frame_bach_dang" and not auth.claim_match_reward(sample,"2v2"))
	auth.current_user_id = "grind-test"
	auth.current_user_email = "grind-test@example.invalid"
	auth.disable_session_save = false
	auth.save_session("res://.review/grind-profile-test.json")
	auth.disable_session_save = true
	auth.reset_to_defaults()
	auth.load_saved_session("res://.review/grind-profile-test.json")
	assert(auth.equipped_card_back == "card_back_dong_son" and auth.current_title == "title_doc_chien" and auth.get_material_count("dong_do") == 55)
	assert(auth.claimed_match_rewards.size() == 40 and not auth.claim_match_reward(sample,"2v2"))
	assert(DirAccess.remove_absolute(ProjectSettings.globalize_path("res://.review/grind-profile-test.json")) == OK)

	auth.pending_exp_gain.clear()
	if "--test-mobile-ui" in OS.get_cmdline_user_args():
		var scale_manager = root.get_node("UIScaleManager")
		scale_manager.current_scale = scale_manager.MOBILE_SCALE
	var home = load("res://scenes/home.tscn").instantiate()
	root.add_child(home)
	home._open_inventory_modal()
	var launch: Button
	for button in home.modal_content_container.find_children("*","Button",true,false):
		if button.text == "QUÂN XƯỞNG": launch = button
	assert(is_instance_valid(launch))
	launch.pressed.emit()
	await process_frame
	assert(home.modal_title_label.text == "QUÂN XƯỞNG" and home.modal_content_container.find_child("WorkshopAction",true,false) != null)
	await _capture("quan-xuong")
	var choice_button: Button = home.modal_content_container.find_child("WorkshopAction",true,false)
	choice_button.pressed.emit()
	assert(auth.get_hero_shards(1) == 10)
	home._open_workshop("card_back_dong_son")
	await process_frame
	var equipped_button: Button = home.modal_content_container.find_child("WorkshopAction",true,false)
	assert(equipped_button.text == "Tháo trang bị")
	equipped_button.pressed.emit()
	assert(auth.equipped_card_back == "default")
	auth.set_workshop_cosmetic("card_back_dong_son",true)
	home._show_player_profile({})
	await process_frame
	assert(home.modal_content_container.find_children("*","TextureRect",true,false).any(func(rect): return rect.texture != null and rect.texture.resource_path.ends_with("avatar_frame_bach_dang.png")))
	for mat in DB.MATERIALS:
		assert(DB.item_texture(mat) != null)
	for rec in ["shard_box", "dynasty_summon", "skin_ticket", "card_back_dong_son", "avatar_frame_bach_dang"]:
		assert(DB.item_texture(rec) != null)
	home.queue_free()
	await process_frame
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	battle.battle_mode_id = "2v2"
	assert(battle.bounty_chip.visible)
	battle.bounty_chip.button_pressed = true
	assert(battle.local_bounty.label in battle.bounty_chip.text)
	assert(battle.get_node("TableTop/DeckHUD/CardBack").texture.resource_path.ends_with("card_back_dong_son.png"))
	battle.local_bounty = DB.evaluate_bounty("BOUNTY_DMG_4",{})
	battle.match_cards_used = 3
	var own_seat: int = battle.my_seat
	var target_seat: int = 2 if own_seat == 1 else 1
	battle._apply_damage_to_general(target_seat,1,own_seat)
	assert(battle.local_bounty.progress == 1)
	battle.generals_data[own_seat].hp = 2
	battle.generals_data[target_seat].hp = 2
	battle._heal_local_banquet(own_seat)
	assert(battle.local_reward_stats[own_seat].healingDone >= 2)
	battle._show_victory_defeat_modal(true)
	assert(battle.pending_match_result.lootEligible and battle.pending_match_result.bountyResult.progress == 1)
	assert(battle._claim_match_reward() and not battle._claim_match_reward())
	await _capture("chien-loi-pham")
	battle._stop_test_audio()
	battle.queue_free()
	await create_timer(0.4).timeout
	print("PASS loot, workshop, cosmetics, VN limits, persistence and practice result")
	quit()
