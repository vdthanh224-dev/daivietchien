extends SceneTree

var failures := 0

func _initialize() -> void:
	call_deferred("_check")

func _expect(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		push_error(message)

func _check() -> void:
	if "--screenshot-test-offline" not in OS.get_cmdline_user_args():
		quit(1)
		return
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("NetworkClient").my_seat = 1
	root.get_node("AppwriteMatchmaking").current_room = {}
	root.get_node("AudioManager").reduced_motion = true
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	battle.is_network_mode = false
	battle.ai_fast_forward_active = true
	for seat in battle.generals_data:
		var g: Dictionary = battle.generals_data[seat]
		g.hero_id = 49 if seat == 1 else 1
		g.hp = 4
		g.max_hp = 4
		g.is_alive = true
		g.isAI = seat != 1
		g.isPlayer = seat == 1
		g.hand_cards = []
		g.hand_count = 0
		g.equipment_cards = []
		for slot in ["equipped_weapon", "equipped_armor", "equipped_off_horse", "equipped_def_horse", "equipped_treasure"]:
			g[slot] = ""
	var target: Dictionary = battle.generals_data[2]
	target.equipped_weapon = "Trường Thương"
	target.equipped_armor = "Áo Bào Hoàng Tộc"
	target.ao_bao_charges = 2
	target.equipment_cards = [{"id":"weapon", "name":"Trường Thương"}, {"id":"robe", "name":"Áo Bào Hoàng Tộc"}]
	battle.local_turn_dealt_damage = false
	battle.local_turn_damage_dealt_amount = 0
	battle._execute_local_chuyen_che(2, "", null, "Trường Thương", {"token":"EQUIPMENT:weapon"})
	_expect(target.hp == 3, "Chuyên Chế must remove HP through Áo Bào")
	_expect(target.ao_bao_charges == 2, "HP loss must preserve armor charges")
	_expect(not battle.local_turn_dealt_damage and battle.local_turn_damage_dealt_amount == 0, "HP loss must not count as damage")
	_expect(target.equipped_weapon.is_empty() and target.equipment_cards.size() == 1, "Chuyên Chế must remove the selected equipment from slots and card data")
	battle._stop_test_audio()
	battle.queue_free()
	await process_frame
	var audio := root.get_node("AudioManager")
	audio.voice_player.stream = null
	audio.voice_cache.clear()
	audio.bgm_player.stream = null
	await create_timer(0.8).timeout
	if failures == 0:
		print("PASS heroes 48-59: local Chuyên Chế HP loss and equipment removal")
	quit(1 if failures else 0)
