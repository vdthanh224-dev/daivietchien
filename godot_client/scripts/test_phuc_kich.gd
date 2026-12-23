extends SceneTree

var failures := 0

func _initialize() -> void:
	call_deferred("_check")
	create_timer(30).timeout.connect(func(): quit(1))

func _expect(ok: bool, message: String) -> void:
	if not ok:
		failures += 1
		push_error(message)

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	root.get_node("AuthManager").disable_session_save = true
	root.get_node("AudioManager").is_muted = true
	var net = root.get_node("NetworkClient")
	net.my_seat = 1
	root.get_node("AppwriteMatchmaking").current_room = {}
	var battle = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(battle)
	battle.is_network_mode = true
	battle.is_player_turn = true
	battle.current_server_phase = "PLAY"
	battle.current_turn_seat = 1
	battle.generals_data[1].hero_id = 59
	for g in battle.generals_data.values():
		g.hp = 4
		g.hand_count = 1
		g.equipped_weapon = ""
		g.equipped_off_horse = ""
		g.equipped_def_horse = ""
	var sword: Dictionary = load("res://scripts/resources/card_database.gd").get_card_info("D80_VK_DA_ThuanThien:vt1")
	sword.cat = sword.category
	_expect(battle._get_card_color(sword.suit) == "BLACK", "The reported black sword must be accepted as a skill cost")
	battle._add_card_to_player_hand(sword)
	var card = battle.hand_container.get_child(-1)
	_expect(battle._get_card_color(battle._get_card_info_from_ui(card).suit) == "BLACK", "The rendered sword resource must remain black for drag selection")
	for frame in range(3): await process_frame
	# Invalid hand colors and equipped previews cannot pay for Phục Kích.
	battle._on_general_skill_clicked(1, "phuc_kich")
	var info: Dictionary = battle._get_card_info_from_ui(card)
	var invalid := info.duplicate()
	invalid.suit = "Diamond"
	battle._on_player_hand_card_clicked(card, invalid)
	_expect(not is_instance_valid(battle.selected_card_ui), "Phục Kích accepted white card")
	invalid = info.duplicate()
	invalid.is_equipped = true
	battle._on_player_hand_card_clicked(card, invalid)
	_expect(not is_instance_valid(battle.selected_card_ui), "Phục Kích accepted equipped sword")
	# Select the physical black sword, then click a legal target and submit.
	card.click_button.pressed.emit()
	_expect(battle.selected_card_ui == card, "Black sword could not be selected")
	battle._on_general_avatar_clicked(2)
	_expect(not battle.card_play_btn.disabled, "Phục Kích confirmation is disabled for black sword")
	net.campaign_mode = true
	net._campaign_request_busy = true
	battle._on_card_play_btn_clicked()
	_expect(net._campaign_action_queue.size() == 1, "Phục Kích click did not submit")
	if net._campaign_action_queue.size() == 1:
		var sent: Dictionary = net._campaign_action_queue.back()
		_expect(sent.action == "USE_SKILL" and sent.skillId == "Phục Kích" and sent.cardId == sword.id and sent.targetSeat == 2, "Phục Kích sent equipment play instead of conversion")
	net._campaign_action_queue.clear()
	# Dragging the same card must follow the skill target rules and submit it.
	battle._on_general_skill_clicked(1, "phuc_kich")
	battle._on_hand_card_drag_started(card, info, card.get_global_rect().get_center())
	_expect(battle.drag_active_card == card, "Phục Kích cannot start dragging black sword")
	_expect(not battle._drag_target_issue(3).is_empty(), "Phục Kích drag accepted out-of-range target")
	if battle.drag_active_card == card:
		battle._on_hand_card_drag_released(card, battle._get_seat_ray_anchor(2))
	_expect(net._campaign_action_queue.size() == 1, "Phục Kích drag did not submit")
	if net._campaign_action_queue.size() == 1:
		_expect(net._campaign_action_queue.back().get("skillId") == "Phục Kích", "Dragging black sword lost Phục Kích conversion")
	net._campaign_action_queue.clear()
	net.campaign_mode = false
	net._campaign_request_busy = false
	battle._stop_test_audio()
	await create_timer(0.45).timeout
	battle.queue_free()
	await process_frame
	if failures == 0: print("PASS Phục Kích UI: black sword, invalid costs, click payload and drag conversion")
	quit(1 if failures else 0)
