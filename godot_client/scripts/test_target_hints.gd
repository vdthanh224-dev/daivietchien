extends SceneTree

var failures := 0

# --headless --script res://scripts/test_target_hints.gd -- --screenshot-test-offline
func _initialize() -> void:
	call_deferred("_check")

func _expect(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		push_error(message)

func _check_markers(battle: Control, seats: Array) -> void:
	battle._update_distance_labels()
	for seat in battle.generals_data:
		var marker: TextureRect = battle.generals_data[seat].avatar_node.target_marker
		_expect(marker.visible == (seat in seats), "Target marker mismatch on seat %d at a %d-seat table, expected %s" % [seat, battle.battle_seat_count, seats])
		_expect(marker.mouse_filter == Control.MOUSE_FILTER_IGNORE, "Marker intercepts portrait input")

func _choose(battle: Control, card_name: String) -> void:
	battle._clear_normal_hand_selection()
	battle._add_card_to_player_hand(battle._get_showcase_card_info(card_name))
	battle.hand_container.get_child(-1).click_button.pressed.emit()
	battle._update_distance_labels()

func _check() -> void:
	if "--screenshot-test-offline" not in OS.get_cmdline_user_args():
		push_error("Run with -- --screenshot-test-offline")
		quit(1)
		return
	for count in [4, 5, 8]:
		var net := root.get_node("NetworkClient")
		var matchmaking := root.get_node("AppwriteMatchmaking")
		net.my_seat = 1
		net.active_mode_id = "2v2" if count == 4 else "dynasty_%d" % count
		var slots := []
		for seat in range(1, count + 1):
			slots.append({"seat":seat, "heroId":"HERO_1", "isAI":seat != 1})
		matchmaking.current_room = {"modeId":net.active_mode_id, "slots":slots}
		matchmaking.draft_slots.clear()
		var battle = load("res://scenes/battle_2v2.tscn").instantiate()
		root.add_child(battle)
		battle.is_player_turn = true
		battle.current_turn_seat = 1
		for general in battle.generals_data.values():
			general.hp = 4
			general.hand_count = 1
			general.equipped_weapon = ""
			general.equipment_cards = []
		var all_others: Array = range(2, count + 1)
		_choose(battle, "Trảm")
		_check_markers(battle, [2, count])
		battle._on_general_avatar_clicked(2)
		_check_markers(battle, [2, count])
		_expect(battle.generals_data[2].avatar_node.target_border.visible, "Missing selected border")
		_expect(battle.generals_data[2].avatar_node.target_marker.scale.x > 1, "Missing selected marker emphasis")
		battle._on_general_avatar_clicked(2)
		_check_markers(battle, [2, count])
		_expect(not battle.generals_data[2].avatar_node.target_border.visible, "Border still visible after cancel")
		battle.generals_data[2].hero_id = 14
		battle.generals_data[2].hand_count = 0
		_check_markers(battle, [count])
		battle.generals_data[2].hero_id = 1
		battle.generals_data[2].hand_count = 1
		battle.generals_data[2].hp = 0
		_check_markers(battle, [3, count])
		battle.generals_data[2].hp = 4
		battle.is_waiting_dodge = true
		_check_markers(battle, [])
		battle.is_waiting_dodge = false
		battle._clear_normal_hand_selection()
		_check_markers(battle, [])

		_choose(battle, "Vườn Không Nhà Trống")
		_check_markers(battle, all_others)
		battle.generals_data[2].hero_id = 46
		var except_two := all_others.duplicate()
		except_two.erase(2)
		_check_markers(battle, except_two)
		battle.generals_data[2].hero_id = 1
		_choose(battle, "Đột Kích Trộm Lương")
		_check_markers(battle, [2, count])
		_choose(battle, "Thủy Triều Rút")
		_check_markers(battle, all_others)
		battle.generals_data[2].hand_count = 0
		_check_markers(battle, except_two)
		battle.generals_data[2].hand_count = 1
		_choose(battle, "Bãi Cọc Bạch Đằng")
		battle.generals_data[2].has_bai_coc = true
		_check_markers(battle, except_two)
		battle._on_general_avatar_clicked(2)
		_expect(battle.selected_target_seat != 2, "Duplicate delayed card target accepted")
		battle.generals_data[2].has_bai_coc = false
		_choose(battle, "Xích Tâm Tỏa")
		_check_markers(battle, range(1, count + 1))
		battle._on_general_avatar_clicked(1)
		battle._on_general_avatar_clicked(3)
		_check_markers(battle, range(1, count + 1))

		battle.generals_data[2].equipped_weapon = "Nỏ Thần Kim Quy"
		_choose(battle, "Phủ Để Trừu Tân")
		_check_markers(battle, [2])
		_choose(battle, "Mượn Gươm Diệt Địch")
		_check_markers(battle, [2])
		battle._on_general_avatar_clicked(2)
		_check_markers(battle, [1, 2, 3])
		battle._on_general_avatar_clicked(3)
		_check_markers(battle, [1, 2, 3])
		battle.pending_target_scroll = {"card":{}}
		_check_markers(battle, [])
		battle.pending_target_scroll.clear()
		battle._clear_normal_hand_selection()
		battle.is_targeting_hung_suc = true
		_check_markers(battle, [2, count])
		battle.is_targeting_hung_suc = false
		battle.is_targeting_trieu_dang = true
		_check_markers(battle, [2])
		battle.is_targeting_trieu_dang = false
		_choose(battle, "Huyết Chiến")
		_check_markers(battle, all_others)
		battle.is_targeting_hung_suc = true
		_check_markers(battle, [2, count])
		battle.is_targeting_hung_suc = false
		battle.is_game_over = true
		_check_markers(battle, [])
		battle.is_game_over = false
		_choose(battle, "Trảm")
		battle._on_general_avatar_clicked(2)
		battle._update_distance_labels()
		if OS.has_environment("DVC_SCREENSHOT_DIR") and DisplayServer.get_name() != "headless":
			await create_timer(0.3).timeout
			await RenderingServer.frame_post_draw
			battle._save_viewport_screenshot("res://target-hints-%d.png" % count)
		battle.generals_data[1].hero_id = 53
		battle.generals_data[1].equipped_weapon = "Trường Đao"
		_expect(battle._offer_lien_chau_after_first_target(), "Vạn Kiếp must offer a second target")
		battle.lien_chau_prompt.hide()
		battle._on_lien_chau_prompt_confirmed()
		battle._on_general_avatar_clicked(count)
		_expect(battle.lien_chau_target_seat == count and not battle.card_play_btn.disabled, "Vạn Kiếp must accept two targets without an extra card")
		battle._clear_lien_chau_selection()
		battle._clear_normal_hand_selection()
		var previous_network_mode: bool = battle.is_network_mode
		var previous_phase: String = battle.current_server_phase
		battle.is_network_mode = true
		battle.current_server_phase = "PLAY"
		battle.generals_data[1].hero_id = 60
		battle.generals_data[1].equipped_weapon = ""
		battle._on_general_skill_clicked(1, "thau_thuy")
		_expect(battle.target_skill == "thau_thuy", "Thấu Thủy must enter target selection")
		_choose(battle, "Đỡ")
		_expect(not is_instance_valid(battle.selected_card_ui), "Thấu Thủy accepted a Dodge")
		_choose(battle, "Trảm - Hỏa")
		_check_markers(battle, [2, count])
		battle._on_general_avatar_clicked(2)
		_expect(not battle.card_play_btn.disabled and battle.card_play_btn.text == "Đánh Trảm Thủy", "Thấu Thủy must enable the converted attack")
		battle._on_general_skill_clicked(1, "thau_thuy")
		_expect(battle.target_skill.is_empty() and battle.selected_target_seat <= 0, "Canceling Thấu Thủy must restore ordinary card play")
		battle.is_network_mode = previous_network_mode
		battle.current_server_phase = previous_phase
		battle.generals_data[1].hero_id = 54
		_expect(not battle._hero_has_skill(battle.generals_data[1], "thai_binh_ly_cong_uan"), "Trần Quang Khải must not receive Lý Công Uẩn's hand limit")
		battle.generals_data[1].hero_id = 52
		battle._prompt_rescue_reaction(1)
		_expect(battle.thien_tam_btn.visible, "Missing Thiền Tâm when rescuing yourself")
		battle.thien_tam_btn.button_pressed = true
		var first = battle.hand_container.get_child(0)
		var second = battle.hand_container.get_child(1)
		first.click_button.pressed.emit()
		_expect(battle.rescue_confirm_btn.disabled, "Thiền Tâm accepted one card")
		second.click_button.pressed.emit()
		_expect(not battle.rescue_confirm_btn.disabled and battle.thien_tam_cards.size() == 2, "Thiền Tâm did not accept two chosen cards")
		first.click_button.pressed.emit()
		_expect(battle.rescue_confirm_btn.disabled, "Deselecting Thiền Tâm cost did not disable confirmation")
		battle._close_rescue_modal()
		battle._prompt_rescue_reaction(2)
		_expect(not battle.thien_tam_btn.visible and battle.thien_tam_cards.is_empty(), "Thiền Tâm leaked into another player's rescue")
		battle._close_rescue_modal()
		battle._stop_test_audio()
		await create_timer(0.45).timeout
		battle.queue_free()
		await process_frame
	if failures == 0:
		print("Target hints for 4, 5 and 8 seats, card selection, skills, cancel and finish: PASS")
	quit(1 if failures else 0)
