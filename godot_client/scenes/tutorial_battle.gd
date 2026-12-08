extends Control

@onready var player_avatar = $TableTop/PlayerArea/PlayerAvatar
@onready var boss_avatar = $TableTop/BossArea/BossAvatar
@onready var hand_container = $TableTop/HandCards
@onready var deck_label: Label = $TableTop/DeckHUD/DeckPlaque/DeckLabel
@onready var log_text: RichTextLabel = $TableTop/LogPanel/Margin/VBox/Scroll/LogText
@onready var desc_text: Label = $TableTop/CardDescBar/Margin/Scroll/DescText
@onready var card_play_btn: Button = $TableTop/CardPlayBtn
@onready var end_turn_btn: Button = $TableTop/EndTurnBtn

@onready var banner: PanelContainer = $TutorialBanner
@onready var banner_title: Label = $TutorialBanner/Margin/VBox/StepTitle
@onready var banner_desc: Label = $TutorialBanner/Margin/VBox/StepDesc
@onready var action_btn: Button = $TutorialBanner/Margin/VBox/HBox/ActionBtn

@onready var arrow_node: Control = $TutorialArrow
@onready var arrow_label: Label = $TutorialArrow/ArrowLabel

@onready var center_showcase = $CenterArea/CardShowcase
@onready var showcase_card_slot = $CenterArea/CardShowcase/CardSlot
@onready var showcase_label = $CenterArea/CardShowcase/ActionBanner/ShowcaseName

var showcase_tween: Tween = null

@onready var spotlight_overlay = $HealthSpotlightOverlay
@onready var start_tutorial_btn = $HealthSpotlightOverlay/HealthGuideBox/Margin/VBox/StartTutorialBtn

@onready var reward_modal = $RewardModal
@onready var claim_reward_btn = $RewardModal/Dim/Box/Margin/VBox/ClaimBtn

@onready var general_info_modal = $GeneralInfoModal
@onready var info_close_x_btn = $GeneralInfoModal.get_node_or_null("Dim/Box/Margin/VBox/HeaderHBox/CloseXBtn")
@onready var info_close_btn = $GeneralInfoModal.get_node_or_null("Dim/Box/Margin/VBox/FooterHBox/CloseModalBtn")

const CardUIScene = preload("res://scenes/components/card_ui.tscn")

var current_step: int = 1
var player_hp: int = 4
var boss_hp: int = 3
var deck_count: int = 52
var selected_card_ui: Control = null
var boss_targeted: bool = false
var arrow_target_pos: Vector2 = Vector2.ZERO
var arrow_time: float = 0.0

# Chế độ thực chiến tự do (Free Play)
var is_free_battle: bool = false
var slashes_used_this_turn: int = 0
var is_player_turn: bool = true
var is_waiting_dodge_reaction: bool = false
var is_in_free_discard_phase: bool = false
var khien_may_reaction_btn: Button = null

# Tutorial dùng cùng nội dung luật với CardDatabase.  Các lá trong màn hướng
# dẫn được tạo trực tiếp để minh họa nên không phải lúc nào cũng có ID trong
# bộ bài; giữ bảng ánh xạ theo tên để không hiển thị lại các mô tả cũ.
func _get_tutorial_card_description(card_name: String, fallback: String = "") -> String:
	var key := card_name.strip_edges().to_lower()
	# Ưu tiên catalog hiện hành để tutorial không bị lệch khi luật lá được cập nhật.
	for catalog in [CardDatabase.create_deck_80(), CardDatabase.create_deck_150()]:
		for card in catalog:
			if str(card.get("name", "")).strip_edges().to_lower() == key:
				return str(card.get("desc", card.get("description", fallback)))
	var descriptions := {
		"trảm": "Tấn công gây 1 sát thương thường",
		"trảm thường": "Tấn công gây 1 sát thương thường",
		"trảm - thủy": "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa",
		"trảm thủy": "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa",
		"trảm - hỏa": "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa",
		"trảm hỏa": "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa",
		"đỡ": "Hóa giải 1 đòn Trảm",
		"bánh chưng": "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử",
		"hủ rượu": "Uống trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử",
		"xích tâm tỏa": "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới",
		"kiếm thuận thiên": "Tầm 2. Trảm bỏ qua Trang bị Giáp của mục tiêu",
		"song cung mường nhạ": "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương",
		"nỏ thần kim quy": "Tầm 1. Không giới hạn số lá Trảm trong lượt",
		"trường đao nam sơn": "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này",
		"thương ngâu lãng bạc": "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị",
		"súng thần công hồ triều": "Tầm 5. Mục tiêu không được dùng Đỡ nhỏ hơn 5",
		"hỏa mai tây sơn": "Tầm 4. Trảm Thường có thể xem như Trảm Hỏa",
		"liêm đao đống đa": "Tầm 2. Lần đầu mỗi lượt gây sát thương, rút 1 lá",
		"đoản đao lam sơn": "Tầm 2. Khi Trảm trúng, có thể hủy 2 lá tay hoặc Trang bị của mục tiêu thay vì gây sát thương",
		"giáp đồng sơn vi": "Vô hiệu hóa toàn bộ đòn Trảm Thường",
		"khiên mây bện": "Bị Trảm/Mưa Tên: lật phán xét Đỏ hoặc Trắng tự động Đỡ, Vàng hoặc Đen thất bại",
		"áo bào hoàng tộc": "Chặn tối đa 2 sát thương, rồi bị hủy",
		"giáp tây sơn": "Vô hiệu hóa mọi Trảm bài Đen hoặc bài Vàng",
		"voi chiến đại việt": "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.",
		"voi chiến": "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.",
		"ngựa trắng thuần nông": "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.",
		"ngựa trắng": "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.",
		"thuyền bạch đằng": "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách.",
		"trống đồng đông sơn": "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt",
		"hổ phù trần triều": "Mỗi lượt đưa 1 lá tay cho người khác. Nếu họ dùng lá đó trước lượt kế tiếp của bạn, bạn rút 1 lá",
		"diệu kế phá mưu": "Vô hiệu hóa 1 Cẩm Nang",
		"vườn không nhà trống": "Bỏ 1 lá trong vùng chơi của 1 mục tiêu",
		"đột kích trộm lương": "Cướp 1 lá trong vùng chơi của 1 mục tiêu trong cự ly 1 của Ngựa",
		"dụng binh như thần": "Rút ngay 2 lá bài từ xấp bài",
		"huyết chiến": "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu 1 sát thương, đối phương đánh trước",
		"mở kho cứu tế": "Mở kho phát bài cho tất cả người chơi còn sống",
		"giặc tới": "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương",
		"mưa tên liên châu": "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương",
		"mưa tên": "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương",
		"thủy triều rút": "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy",
		"mượn gươm diệt địch": "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm",
		"mở yến tiệc": "Lần lượt người chơi bị mất Máu được hồi 1 Máu",
		"hịch tướng sĩ": "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác.",
		"khổ nhục kế": "Nhận 1 sát thương, sau đó rút 3 lá bài",
		"tẩu vi thượng sách": "Bỏ 1 Trang bị của chính mình, rút 2 lá bài",
		"phủ để trừu tân": "Đưa 1 Trang bị của mục tiêu về tay họ, sau đó rút 1 lá bài",
		"đại hồng thủy": "Phán xét: Bài Đen từ 1 đến 6 chịu 3 sát thương Thủy, trượt chuyển tiếp cho người ngồi kế",
		"cắt đường lương": "Phán xét: Không phải bài Vàng -> bỏ qua Rút bài",
		"trầm ảo sa bẫy": "Phán xét: Không phải bài Đỏ -> bỏ qua Ra bài",
		"bãi cọc bạch đằng": "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Vàng hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Trắng hành động được tiếp tục, sau đó Bãi Cọc rời đi",
		# Hai tên chỉ dùng cho màn minh họa cũ, không phải lá trong catalog.
		"đại đao sơn tặc": "Vũ khí đang trang bị của Sơn Tặc",
		"bảo vật quốc gia": "Bảo vật đang trang bị"
	}
	if descriptions.has(key):
		return descriptions[key]
	if key.begins_with("trảm"):
		return descriptions["trảm"]
	return fallback

func _format_rank(value: Variant) -> String:
	var rank := int(value)
	if rank >= 10 and rank <= 13:
		rank = clampi(int(round(float(rank - 1) * 9.0 / 12.0)), 0, 9)
	return str(clampi(rank, 0, 9))

func _ready() -> void:
	# Bắt đầu phát nhạc nền chiến trận hào hùng
	AudioManager.play_bgm("bgm_field")

	# 1. Khởi tạo Tướng Lý Thường Kiệt (Người chơi - Góc dưới phải)
	var my_tut_name = AuthManager.current_user_name if AuthManager and not AuthManager.current_user_name.is_empty() else "Bạn"
	player_avatar.setup_general("ly_thuong_kiet", "Lý Thường Kiệt", "Khác", 4, 4, "BẠN", 1, my_tut_name, true, true)
	player_avatar.set_skill("⚡ TIẾN THOÁI")
	player_avatar.skill_clicked.connect(_on_player_skill_clicked)
	player_avatar.info_clicked.connect(func(): _show_general_info_modal("player"))

	# 2. Khởi tạo Tướng Thủ Lĩnh Sơn Tặc (Boss - Trên cùng giữa)
	boss_avatar.setup_general("thu_linh_son_tac", "Thủ Lĩnh Sơn Tặc", "Sơn Tặc", 3, 3, "ĐỐI THỦ", 2, "Sơn Tặc (AI)", false, false)
	boss_avatar.set_distance_label(1)
	boss_avatar.clicked.connect(_on_boss_avatar_clicked)
	boss_avatar.info_clicked.connect(func(): _show_general_info_modal("boss"))

	# 3. Kết nối các nút
	start_tutorial_btn.pressed.connect(_on_close_health_spotlight)
	action_btn.pressed.connect(_on_action_btn_clicked)
	$TableTop/HistoryToggle.toggled.connect($TableTop/LogPanel.set_visible)
	card_play_btn.pressed.connect(_on_card_play_btn_clicked)
	end_turn_btn.pressed.connect(_on_end_turn_btn_clicked)
	claim_reward_btn.pressed.connect(_on_claim_reward_clicked)
	if is_instance_valid(info_close_x_btn):
		info_close_x_btn.pressed.connect(_hide_general_info_modal)
	if is_instance_valid(info_close_btn):
		info_close_btn.pressed.connect(_hide_general_info_modal)

	# Nút bấm Khiên Mây Bện phán xét phản ứng
	khien_may_reaction_btn = Button.new()
	khien_may_reaction_btn.custom_minimum_size = Vector2(210, 38)
	khien_may_reaction_btn.focus_mode = Control.FOCUS_NONE
	khien_may_reaction_btn.text = "🎲 LẬT KHIÊN MÂY (ĐỎ = ĐỠ)"
	khien_may_reaction_btn.add_theme_font_size_override("font_size", 11)

	var km_st = StyleBoxFlat.new()
	km_st.bg_color = Color(0.12, 0.22, 0.35, 0.95)
	km_st.border_width_left = 2
	km_st.border_width_top = 2
	km_st.border_width_right = 2
	km_st.border_width_bottom = 2
	km_st.border_color = Color(0.35, 0.75, 1.0, 0.9)
	km_st.corner_radius_top_left = 6
	km_st.corner_radius_top_right = 6
	km_st.corner_radius_bottom_right = 6
	km_st.corner_radius_bottom_left = 6
	khien_may_reaction_btn.add_theme_stylebox_override("normal", km_st)
	khien_may_reaction_btn.add_theme_color_override("font_color", Color(0.65, 0.9, 1.0, 1.0))

	card_play_btn.get_parent().add_child(khien_may_reaction_btn)
	khien_may_reaction_btn.position = card_play_btn.position + Vector2(0, -44)
	khien_may_reaction_btn.pressed.connect(_on_khien_may_reaction_clicked)
	khien_may_reaction_btn.visible = false

	# 4. Hiển thị Bước 1: Máu hoa sen
	_setup_spotlight_lotus_icons()
	spotlight_overlay.visible = true
	reward_modal.visible = false
	general_info_modal.visible = false
	arrow_node.visible = false
	center_showcase.visible = false
	card_play_btn.visible = false
	end_turn_btn.visible = false

	_add_log("• Trận chiến huấn luyện khởi động.")

	var cmd_args = OS.get_cmdline_user_args()
	if cmd_args.is_empty():
		cmd_args = OS.get_cmdline_args()
	if "--test-tutorial-skill-quote" in cmd_args:
		AudioManager.is_muted = false
		AudioManager.voice_volume = 1.0
		_start_step_4_5_skill()
		player_avatar.skill_clicked.emit()
		var stream := AudioManager.voice_player.stream
		var passed: bool = stream and stream.resource_path.ends_with("/ly_thuong_kiet.ogg") and current_step == 41 and player_avatar.skill_banner.text == "TIẾN THOÁI"
		AudioManager.stop_battle_voice()
		AudioManager.stop_bgm()
		await get_tree().create_timer(0.8).timeout
		if passed:
			print("[TEST PASS] Tutorial Tiến Thoái quote")
			get_tree().quit(0)
		else:
			push_error("[TEST FAIL] Tutorial Tiến Thoái quote")
			get_tree().quit(1)
		return
	if "--screenshot-reward" in cmd_args:
		spotlight_overlay.visible = false
		_show_reward_modal()
		await get_tree().create_timer(1.8).timeout
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_reward_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_reward_screenshot.png!")
		get_tree().quit()
		return

	if "--screenshot" in OS.get_cmdline_user_args():
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-step2" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_step_3_slash()
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		var capture_dir := OS.get_environment("DVC_SCREENSHOT_DIR")
		var capture_path := "res://tutorial_gameplay_screenshot.png" if capture_dir.is_empty() else capture_dir.path_join("tutorial_gameplay_screenshot.png")
		if img.save_png(capture_path) != OK:
			push_error("Không lưu được ảnh hướng dẫn: %s" % capture_path)
			get_tree().quit(1)
			return
		print("[Screenshot] Đã lưu tutorial_gameplay_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-target" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_step_3_slash()
		if hand_container.get_child_count() > 0:
			var c = hand_container.get_child(0)
			c.set_selected(true)
			_on_boss_avatar_clicked()
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_target_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_target_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-lotus-hp" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		boss_avatar.update_hp(2, 3)
		player_avatar.update_hp(3, 4)
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_lotus_hp_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_lotus_hp_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-showcase" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_step_3_slash()
		_show_center_card("Trảm", "Lý Thường Kiệt", "1", "Spade", 0, _get_tutorial_card_description("Trảm"))
		await get_tree().create_timer(0.35).timeout
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_showcase_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_showcase_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-equip" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_step_3_slash()
		player_avatar.set_equipment("weapon", "Kiếm Thuận Thiên", "A Trắng")
		player_avatar.set_equipment("armor", "Khiên Mây Bện", "K Trắng")
		player_avatar.set_equipment("offensive_mount", "Ngựa Trắng", "5 Đen")
		player_avatar.set_equipment("defensive_mount", "Voi Chiến", "K Đỏ")
		player_avatar.set_equipment("treasure", "Bảo Vật Quốc Gia", "Q Đỏ")
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_equip_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_equip_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-modal" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_step_3_slash()
		player_avatar.set_equipment("weapon", "Kiếm Thuận Thiên", "A Trắng")
		player_avatar.set_equipment("armor", "Khiên Mây Bện", "K Trắng")
		player_avatar.set_equipment("defensive_mount", "Voi Chiến", "K Đỏ")
		player_avatar.set_equipment("offensive_mount", "Ngựa Trắng", "5 Đen")
		player_avatar.set_equipment("treasure", "Bảo Vật Quốc Gia", "Q Đỏ")
		_show_general_info_modal("player")
		await get_tree().create_timer(0.3).timeout
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_modal_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_modal_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-banh-chung" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_free_battle_mode()
		for c in hand_container.get_children():
			if "Bánh Chưng" in c.card_name:
				c.set_selected(true)
				break
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_banh_chung_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_banh_chung_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-dodge-no-dodge" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_free_battle_mode()
		# Remove any existing Đỡ cards from hand to test "no dodge" scenario
		for c in hand_container.get_children():
			if "Đỡ" in c.card_name:
				c.setup_card_data(c.card_data.id, "Trảm", "2", "Club", 0, _get_tutorial_card_description("Trảm"))
		_prompt_player_dodge_reaction()
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_dodge_prompt_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_dodge_prompt_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-dodge-after-skill" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_free_battle_mode()
		for c in hand_container.get_children():
			if "Đỡ" in c.card_name:
				c.setup_card_data(c.card_data.id, "Trảm", "2", "Club", 0, _get_tutorial_card_description("Trảm"))
		_prompt_player_dodge_reaction()
		# Player clicks skill Tiến Thoái!
		_on_player_skill_clicked()
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_dodge_after_skill_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_dodge_after_skill_screenshot.png!")
		get_tree().quit()
	elif "--test-click-info-btn" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_step_3_slash()
		player_avatar.set_equipment("weapon", "Kiếm Thuận Thiên", "A Trắng")
		player_avatar.set_equipment("armor", "Khiên Mây Bện", "K Trắng")
		player_avatar.set_equipment("defensive_mount", "Voi Chiến", "K Đỏ")
		player_avatar.set_equipment("offensive_mount", "Ngựa Trắng", "5 Đen")
		player_avatar.set_equipment("treasure", "Bảo Vật Quốc Gia", "Q Đỏ")
		await get_tree().process_frame
		player_avatar.info_btn.emit_signal("pressed")
		await get_tree().create_timer(0.3).timeout
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_info_btn_clicked_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_info_btn_clicked_screenshot.png! Modal visible: ", general_info_modal.visible)
		get_tree().quit()
	elif "--screenshot-discard" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_step_4_8_discard_lesson()
		await get_tree().process_frame
		if hand_container.get_child_count() > 0:
			hand_container.get_child(0).set_selected(true)
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_discard_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_discard_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-avatar-slots" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		player_avatar.set_equipment("weapon", "Kiếm Thuận Thiên", "A Trắng")
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_avatar_slots_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_avatar_slots_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-khien-may-red" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		player_avatar.set_equipment("armor", "Khiên Mây Bện", "K Trắng")
		await get_tree().process_frame
		_execute_khien_may_judgement(player_avatar, "Lý Thường Kiệt", "Thủ Lĩnh Sơn Tặc", {"name": "Khiên Mây Bện", "rank": "9", "suit": "Diamond"})
		await get_tree().create_timer(0.6).timeout
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_khien_may_red_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_khien_may_red_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-khien-may-black" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		player_avatar.set_equipment("armor", "Khiên Mây Bện", "K Trắng")
		await get_tree().process_frame
		_execute_khien_may_judgement(player_avatar, "Lý Thường Kiệt", "Thủ Lĩnh Sơn Tặc", {"name": "Trảm", "rank": "7", "suit": "Spade"})
		await get_tree().create_timer(0.6).timeout
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_khien_may_black_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_khien_may_black_screenshot.png!")
		get_tree().quit()
	elif "--screenshot-skill" in OS.get_cmdline_user_args():
		_on_close_health_spotlight()
		_start_step_3_slash()
		_start_step_4_5_skill()
		await get_tree().process_frame
		await get_tree().process_frame
		var img = get_viewport().get_texture().get_image()
		img.save_png("res://tutorial_skill_screenshot.png")
		print("[Screenshot] Đã lưu tutorial_skill_screenshot.png!")
		get_tree().quit()

func _process(delta: float) -> void:
	if arrow_node and arrow_node.visible:
		arrow_time += delta * 6.0
		var bob = sin(arrow_time) * 6.0
		arrow_node.position = arrow_target_pos + Vector2(bob, 0)
	if spotlight_overlay and spotlight_overlay.visible:
		var health_bob = sin(Time.get_ticks_msec() * 0.006) * 4.0
		var boss_arrow_img = get_node_or_null("HealthSpotlightOverlay/ArrowBossHealth/ArrowImg")
		if boss_arrow_img:
			boss_arrow_img.position.x = -10.0 + health_bob
		var player_arrow_img = get_node_or_null("HealthSpotlightOverlay/ArrowPlayerHealth/ArrowImg")
		if player_arrow_img:
			player_arrow_img.position.x = -10.0 + health_bob

func _add_log(msg: String) -> void:
	log_text.text += "\n" + msg

func _setup_spotlight_lotus_icons() -> void:
	var lotus_full_tex = preload("res://assets/ui/lotus_full.png")
	var boss_vbox = get_node_or_null("HealthSpotlightOverlay/BossSpotlightLotus/Margin/VBox")
	if not boss_vbox:
		boss_vbox = get_node_or_null("HealthSpotlightOverlay/BossSpotlightLotus/VBox")
	var player_vbox = get_node_or_null("HealthSpotlightOverlay/PlayerSpotlightLotus/Margin/VBox")
	if not player_vbox:
		player_vbox = get_node_or_null("HealthSpotlightOverlay/PlayerSpotlightLotus/VBox")

	if boss_vbox:
		for c in boss_vbox.get_children():
			c.queue_free()
		for i in range(3):
			var tr = TextureRect.new()
			tr.custom_minimum_size = Vector2(20, 20)
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			tr.texture = lotus_full_tex
			boss_vbox.add_child(tr)

	if player_vbox:
		for c in player_vbox.get_children():
			c.queue_free()
		for i in range(4):
			var tr = TextureRect.new()
			tr.custom_minimum_size = Vector2(20, 20)
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			tr.texture = lotus_full_tex
			player_vbox.add_child(tr)

func _on_close_health_spotlight() -> void:
	spotlight_overlay.visible = false
	_add_log("💮 Hoàn thành tìm hiểu Sinh mệnh Hoa sen.")
	_start_step_2_draw()

func _start_step_2_draw() -> void:
	current_step = 2
	banner_title.text = "📜 GIAI ĐOẠN 1: RÚT BÀI ĐẦU LƯỢT"
	banner_desc.text = "Người đầu tiên chơi sẽ BỐC 1 LÁ BÀI; các lượt sau tự động bốc 2 lá từ kho bài!"
	action_btn.visible = true
	action_btn.text = "VÀO GIAI ĐOẠN RA BÀI →"
	action_btn.disabled = false
	card_play_btn.visible = false

	# Chia 4 lá ban đầu + 1 lá rút đầu lượt
	_spawn_initial_cards()
	deck_count -= 5
	deck_label.text = "🎴 %d" % deck_count
	AudioManager.play_card_draw()
	_add_log("📜 LƯỢT ĐẦU: Rút 1 lá bài từ kho bài vào tay.")

func _spawn_initial_cards() -> void:
	for c in hand_container.get_children():
		c.queue_free()

	var cards_data = [
		{"name": "Trảm", "rank": "0", "suit": "Spade", "cat": 0, "sub": 0, "desc": _get_tutorial_card_description("Trảm")},
		{"name": "Trảm", "rank": "2", "suit": "Spade", "cat": 0, "sub": 0, "desc": _get_tutorial_card_description("Trảm")},
		{"name": "Đỡ", "rank": "3", "suit": "Diamond", "cat": 0, "sub": 3, "desc": _get_tutorial_card_description("Đỡ")},
		{"name": "Bánh Chưng", "rank": "4", "suit": "Heart", "cat": 0, "sub": 4, "desc": _get_tutorial_card_description("Bánh Chưng")},
		{"name": "Khiên Mây Bện", "rank": "9", "suit": "Diamond", "cat": 1, "sub": 7, "desc": _get_tutorial_card_description("Khiên Mây Bện")}
	]

	for data in cards_data:
		_create_card_in_hand(data["name"], data["rank"], data["suit"], data["cat"], data["desc"], data.get("sub", -1))

func _create_card_in_hand(c_name: String, c_rank: String, c_suit: String, c_cat: int, c_desc: String, c_sub: int = -1) -> Control:
	var card_node = CardUIScene.instantiate()
	hand_container.add_child(card_node)
	card_node.setup_card_data("card_" + c_name, c_name, c_rank, c_suit, c_cat, _get_tutorial_card_description(c_name, c_desc), c_sub)
	card_node.card_selected_state_changed.connect(_on_card_selected_state_changed)
	card_node.mouse_entered.connect(func(): _on_card_hovered(card_node))
	return card_node

func _on_card_hovered(c_ui: Control) -> void:
	if c_ui and c_ui.card_data:
		var d = c_ui.card_data
		desc_text.text = "💡 [%s %s %s] %s" % [d.card_name, d.get_suit_symbol() + d.get_rank_string(), d.get_category_name(), d.description]
		desc_text.get_parent().scroll_vertical = 0

func _on_card_selected_state_changed(card_ui: Control, is_sel: bool) -> void:
	AudioManager.play_card_select()
	if is_sel:
		if selected_card_ui and selected_card_ui != card_ui:
			selected_card_ui.set_selected(false)
		selected_card_ui = card_ui
		_on_card_hovered(card_ui)
		_handle_card_selected(card_ui)
	else:
		if selected_card_ui == card_ui:
			selected_card_ui = null
			if is_waiting_dodge_reaction:
				_update_dodge_reaction_ui()
			elif is_in_free_discard_phase:
				_update_free_discard_ui()
			elif current_step == 42:
				action_btn.disabled = true
				action_btn.text = "🗑️ HÃY CHỌN LÁ ĐỂ BỎ (1 LÁ THỪA)"
				desc_text.text = "🗑️ Hãy chọn 1 lá bài thừa trên tay để bỏ..."
				if hand_container.get_child_count() > 0:
					_show_arrow(hand_container.get_child(0).global_position + Vector2(-15, 80), "CHỌN LÁ ĐỂ BỎ")
			else:
				desc_text.text = "💡 Chạm chọn một lá bài trên tay để xem mô tả & sử dụng..."
				card_play_btn.visible = false

func _handle_card_selected(c_ui: Control) -> void:
	if is_waiting_dodge_reaction:
		if "Đỡ" in c_ui.card_name:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			card_play_btn.text = "🛡️ DÙNG ĐỠ (NÉ ĐÒN)"
			desc_text.text = "🛡️ Đã chọn lá [%s]. Nhấn [🛡️ DÙNG ĐỠ (NÉ ĐÒN)] để hóa giải đòn Trảm!" % c_ui.card_name
		else:
			card_play_btn.visible = true
			card_play_btn.disabled = true
			card_play_btn.text = "🛡️ CẦN LÁ ĐỠ"
			desc_text.text = "⚠️ Bạn đang bị Sơn Tặc tấn công! Hãy chọn lá [ĐỠ] hoặc bấm [💔 CHỊU ĐÒN (-1)]."
		return

	if current_step == 42:
		action_btn.disabled = false
		action_btn.text = "🗑️ BỎ LÁ [%s] (1 LÁ THỪA)" % c_ui.card_name.to_upper()
		desc_text.text = "🗑️ Đã chọn lá [%s]. Nhấn nút [BỎ BÀI] ở góc trên để loại bỏ lá bài thừa!" % c_ui.card_name
		_show_arrow(action_btn.global_position + Vector2(-15, 21), "XÁC NHẬN BỎ")
		return

	if is_free_battle:
		_handle_free_battle_card_selected(c_ui)
		return

	if "Bánh Chưng" in c_ui.card_name and player_hp >= 4:
		desc_text.text = "⚠️ Máu của bạn đã đầy (4/4 đóa sen), không thể sử dụng Bánh Chưng!"
		card_play_btn.visible = true
		card_play_btn.disabled = true
		card_play_btn.text = "💮 MÁU ĐÃ ĐẦY (KHÔNG THỂ HỒI)"
		return

	if current_step == 3:
		if "Trảm" in c_ui.card_name:
			banner_desc.text = "Đã chọn Trảm."
			_show_arrow(boss_avatar.global_position + Vector2(-15, 115), "Chạm Sơn Tặc")
			card_play_btn.visible = true
			card_play_btn.disabled = true
			card_play_btn.text = "🎯 CHỌN MỤC TIÊU SƠN TẶC"
	elif current_step == 5:
		if "Đỡ" in c_ui.card_name:
			banner_desc.text = "Nhấn nút [🛡️ DÙNG ĐỠ (NÉ ĐÒN)] sát trên thanh mô tả để triệt tiêu đòn Trảm!"
			card_play_btn.visible = true
			card_play_btn.disabled = false
			card_play_btn.text = "🛡️ DÙNG ĐỠ (NÉ ĐÒN)"
			await get_tree().process_frame
			_show_arrow(card_play_btn.global_position + Vector2(-15, 21), "XÁC NHẬN NÉ")

func _handle_free_battle_card_selected(c_ui: Control) -> void:
	if is_waiting_dodge_reaction:
		if "Đỡ" in c_ui.card_name:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			card_play_btn.text = "🛡️ DÙNG ĐỠ (NÉ ĐÒN)"
			desc_text.text = "🛡️ Đã chọn lá [%s]. Nhấn [🛡️ DÙNG ĐỠ (NÉ ĐÒN)] để hóa giải đòn Trảm!" % c_ui.card_name
		else:
			card_play_btn.visible = true
			card_play_btn.disabled = true
			card_play_btn.text = "🛡️ CẦN LÁ ĐỠ"
			desc_text.text = "⚠️ Bạn đang bị Sơn Tặc tấn công! Hãy chọn lá [ĐỠ] hoặc bấm [💔 CHỊU ĐÒN (-1)]."
		return

	if is_in_free_discard_phase:
		var excess = hand_container.get_child_count() - player_hp
		if excess > 0:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			card_play_btn.text = "🗑️ BỎ LÁ [%s]" % c_ui.card_name.to_upper()
			desc_text.text = "🗑️ Đã chọn [%s]. Nhấn [BỎ BÀI] để loại bỏ (Cần bỏ %d lá thừa)." % [c_ui.card_name, excess]
		else:
			is_in_free_discard_phase = false
			card_play_btn.visible = false
		return

	if not is_player_turn:
		card_play_btn.visible = false
		return

	var c_name = c_ui.card_name
	if "Trảm" in c_name:
		if slashes_used_this_turn >= 1:
			desc_text.text = "⚠️ Mỗi lượt chỉ được dùng tối đa 1 lá Trảm (Đã dùng %d/1)!" % slashes_used_this_turn
			card_play_btn.visible = false
		else:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			card_play_btn.text = "⚔️ DÙNG BÀI → SƠN TẶC"
	elif "Bánh Chưng" in c_name:
		if player_hp >= 4:
			desc_text.text = "⚠️ Máu của bạn đã đầy (4/4 đóa sen), không thể sử dụng Bánh Chưng!"
			card_play_btn.visible = true
			card_play_btn.disabled = true
			card_play_btn.text = "💮 MÁU ĐÃ ĐẦY (KHÔNG THỂ HỒI)"
		else:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			card_play_btn.text = "❤️ DÙNG BÁNH CHƯNG (+1 MÁU)"
	elif "Khiên" in c_name:
		card_play_btn.visible = true
		card_play_btn.disabled = false
		card_play_btn.text = "🛡️ TRANG BỊ KHIÊN MÂY"
	elif "Đỡ" in c_name:
		desc_text.text = "💡 Lá [ĐỠ] dùng khi bị tấn công để né đòn Trảm của đối phương!"
		card_play_btn.visible = false
	else:
		card_play_btn.visible = true
		card_play_btn.disabled = false
		card_play_btn.text = "🃏 DÙNG LÁ NÀY"

func _on_boss_avatar_clicked() -> void:
	if current_step == 3 and selected_card_ui and "Trảm" in selected_card_ui.card_name:
		boss_targeted = true
		boss_avatar.set_target_highlight(true)
		banner_desc.text = "🎯 Đã nhắm mục tiêu Sơn Tặc! Nhấn nút [⚔️ DÙNG BÀI → SƠN TẶC] sát trên thanh mô tả để tấn công!"
		card_play_btn.visible = true
		card_play_btn.disabled = false
		card_play_btn.text = "⚔️ DÙNG BÀI → SƠN TẶC"
		await get_tree().process_frame
		_show_arrow(card_play_btn.global_position + Vector2(-15, 21), "BẤM DÙNG BÀI")
	elif is_free_battle and selected_card_ui and "Trảm" in selected_card_ui.card_name:
		if slashes_used_this_turn < 1:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			card_play_btn.text = "⚔️ DÙNG BÀI → SƠN TẶC"

func _on_card_play_btn_clicked() -> void:
	card_play_btn.release_focus()
	if is_waiting_dodge_reaction:
		_execute_free_play_dodge()
		return

	if is_in_free_discard_phase:
		_execute_free_play_discard()
		return

	if is_free_battle:
		_execute_free_card_play()
		return

	match current_step:
		3:
			if boss_targeted and selected_card_ui:
				_execute_slash()
		5:
			_execute_dodge()

func _on_action_btn_clicked() -> void:
	action_btn.release_focus()
	match current_step:
		2:
			_start_step_3_slash()
		4:
			_start_step_4_5_skill()
		41:
			_start_step_4_8_discard_lesson()
		42:
			_execute_tutorial_discard()
		6: # Bấm nút "BẮT ĐẦU THỰC CHIẾN ⚔️"
			_start_free_battle_mode()

func _start_step_3_slash() -> void:
	current_step = 3
	boss_targeted = false
	banner_title.text = "⚔️ GIAI ĐOẠN 2: RA BÀI (DÙNG TRẢM)"
	banner_desc.text = "Dùng Trảm tấn công Sơn Tặc."
	action_btn.visible = false
	card_play_btn.visible = false

	for card in hand_container.get_children():
		if "Trảm" in card.card_name:
			_show_arrow(card.global_position + Vector2(-15, 80), "Chạm lá Trảm")
			break

func _execute_slash() -> void:
	boss_avatar.set_target_highlight(false)
	arrow_node.visible = false
	card_play_btn.visible = false

	# Âm thanh: Voice "Trảm" + Tiếng vung kiếm chém + Tiếng sát thương trúng đích
	AudioManager.play_voice("Trảm")
	AudioManager.play_slash()

	# Hiệu ứng bài bay lên giữa bàn
	if selected_card_ui:
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null

	# Hiệu ứng đường chém vát chéo
	_play_slash_effect(boss_avatar.global_position + Vector2(87, 119))

	# Phản ứng mục tiêu (chớp đỏ + rung giật + số sát thương)
	var hit := create_tween()
	hit.tween_interval(0.18)
	hit.tween_callback(func():
		AudioManager.play_damage()
		boss_avatar.play_damage_effect()
		boss_avatar.spawn_damage_number(1)
	)

	boss_hp -= 1
	boss_avatar.update_hp(boss_hp, 3)

	_show_center_card("Trảm", "Lý Thường Kiệt", "1", "Spade", 0, _get_tutorial_card_description("Trảm"))
	_add_log("⚔️ Bạn đã dùng TRẢM! Thủ Lĩnh Sơn Tặc trúng đòn mất 1 máu (%d/3)." % boss_hp)

	current_step = 4
	banner.visible = true
	banner_title.text = "⚠️ QUY TẮC: MỖI TURN CHỈ ĐƯỢC DÙNG 1 LÁ TRẢM"
	banner_desc.text = "Mỗi lượt chỉ dùng 1 Trảm."
	action_btn.visible = true
	action_btn.disabled = false
	action_btn.text = "TÌM HIỂU KỸ NĂNG TƯỚNG →"

func _start_step_4_5_skill() -> void:
	current_step = 40
	banner_title.text = "⚡ KỸ NĂNG ĐẶC BIỆT: [TIẾN THOÁI]"
	banner_desc.text = "Tướng Lý Thường Kiệt sở hữu tuyệt kỹ TIẾN THOÁI:\nHoán chuyển tất cả lá TRẢM trên tay thành ĐỠ, và tất cả ĐỠ thành TRẢM!\nHãy click nút [⚡ TIẾN THOÁI] ở cạnh trái tướng để biến đổi bài."
	action_btn.visible = false

	var target_pos = player_avatar.global_position + Vector2(-120, 107)
	if player_avatar.skill_buttons.size() > 0 and is_instance_valid(player_avatar.skill_buttons[0]) and player_avatar.skill_buttons[0].visible:
		var btn = player_avatar.skill_buttons[0]
		target_pos = Vector2(btn.global_position.x - 16, btn.global_position.y + btn.size.y * 0.5)
	_show_arrow(target_pos, "BẤM TIẾN THOÁI")

func _exit_tree() -> void:
	AudioManager.stop_battle_voice()

func _on_player_skill_clicked() -> void:
	player_avatar.show_skill_banner("TIẾN THOÁI", 2.0, true)

	var count_tram = 0
	var count_do = 0
	for c in hand_container.get_children():
		if "Trảm" in c.card_name:
			c.setup_card_data(c.card_data.id, "Đỡ", c.card_data.get_rank_string(), c.card_data.suit, 0, _get_tutorial_card_description("Đỡ"), 3)
			count_tram += 1
		elif "Đỡ" in c.card_name:
			c.setup_card_data(c.card_data.id, "Trảm", c.card_data.get_rank_string(), c.card_data.suit, 0, _get_tutorial_card_description("Trảm"), 0)
			count_do += 1

	_add_log("✨ LÝ THƯỜNG KIỆT [TIẾN THOÁI]! Đã hoán chuyển %d Trảm → Đỡ và %d Đỡ → Trảm trên tay!" % [count_tram, count_do])

	if is_waiting_dodge_reaction:
		_update_dodge_reaction_ui()
	elif selected_card_ui:
		_handle_card_selected(selected_card_ui)

	if current_step == 40:
		arrow_node.visible = false
		current_step = 41
		banner_title.text = "🎉 BIẾN ĐỔI THÀNH CÔNG!"
		banner_desc.text = "Toàn bộ lá Trảm trên tay đã hóa thành ĐỠ, và ĐỠ hóa thành TRẢM!\nBạn đã dùng xong bài trong lượt. Hãy nhấn [KẾT THÚC LƯỢT]!"
		action_btn.visible = true
		action_btn.disabled = false
		action_btn.text = "KẾT THÚC LƯỢT →"

func _start_step_4_8_discard_lesson() -> void:
	current_step = 42

	# Đảm bảo bài trên tay nhiều hơn số máu để minh họa bài học Bỏ Bài Thừa
	var hand_count = hand_container.get_child_count()
	if hand_count <= player_hp:
		# Rút thêm 1 lá để thừa bài (5 lá trên tay > 4 Máu)
		_create_card_in_hand("Trảm", "7", "Club", 0, _get_tutorial_card_description("Trảm"))
		deck_count -= 1
		deck_label.text = "🎴 %d" % deck_count
		AudioManager.play_card_draw()
		hand_count = hand_container.get_child_count()

	var excess = hand_count - player_hp
	banner.visible = true
	banner_title.text = "🗑️ GIAI ĐOẠN 3: BỎ BÀI CUỐI LƯỢT (DISCARD PHASE)"
	banner_desc.text = "• QUY TẮC: Khi kết thúc lượt, số bài trên tay tối đa chỉ được BẰNG SỐ MÁU (%d Máu)!\n• Hiện tại bạn có %d lá bài (vượt quá %d lá bài thừa).\nHãy chạm chọn đúng %d lá bài thừa rồi nhấn [BỎ BÀI]!" % [player_hp, hand_count, excess, excess]
	_add_log("🗑️ Giai đoạn Bỏ Bài: Số bài trên tay (%d) > Số máu (%d). Cần bỏ %d lá bài thừa." % [hand_count, player_hp, excess])

	action_btn.visible = true
	action_btn.disabled = true
	action_btn.text = "🗑️ HÃY CHỌN LÁ ĐỂ BỎ (%d LÁ THỪA)" % excess
	card_play_btn.visible = false

	if hand_container.get_child_count() > 0:
		var first_card = hand_container.get_child(0)
		_show_arrow(first_card.global_position + Vector2(-15, 80), "CHỌN LÁ ĐỂ BỎ")

func _execute_tutorial_discard() -> void:
	if not selected_card_ui:
		return

	var c_name = selected_card_ui.card_name
	_animate_card_play_to_center(selected_card_ui)
	selected_card_ui = null
	AudioManager.play_card_select()

	var remaining = hand_container.get_child_count()
	arrow_node.visible = false
	action_btn.visible = false

	_add_log("🗑️ Đã bỏ lá [%s]. Số bài trên tay (%d/%d) đã cân bằng với số máu!" % [c_name, remaining, player_hp])
	banner_title.text = "✅ HOÀN TẤT BỎ BÀI!"
	banner_desc.text = "Số bài trên tay (%d/%d) đã cân bằng với số máu!\nĐang chuyển lượt sang Thủ Lĩnh Sơn Tặc..." % [remaining, player_hp]

	await get_tree().create_timer(1.6).timeout
	_start_step_5_boss_turn()

func _start_step_5_boss_turn() -> void:
	current_step = 5
	action_btn.visible = false
	card_play_btn.visible = false
	banner_title.text = "👺 ĐẾN LƯỢT THỦ LĨNH SƠN TẶC!"
	banner_desc.text = "Sơn Tặc tự động rút 2 lá bài và chuẩn bị ra đòn..."
	_add_log("👺 Đến lượt Thủ Lĩnh Sơn Tặc.")

	deck_count -= 2
	deck_label.text = "🎴 %d" % deck_count
	AudioManager.play_card_draw()
	await get_tree().create_timer(1.2).timeout

	AudioManager.play_voice("Trảm")
	AudioManager.play_slash()
	_show_center_card("Trảm", "Thủ Lĩnh Sơn Tặc", "8", "Spade", 0, _get_tutorial_card_description("Trảm"))
	_play_slash_effect(player_avatar.global_position + Vector2(87, 119))
	_add_log("💥 Sơn Tặc vung đao tung chiêu [TRẢM] nhắm thẳng vào bạn!")

	await get_tree().create_timer(1.2).timeout

	# Nếu người chơi có Khiên Mây Bện
	if player_avatar.has_armor() and ("Khiên Mây" in player_avatar.get_armor_name() or "Khiên" in player_avatar.get_armor_name()):
		var success = await _execute_khien_may_judgement(player_avatar, "Lý Thường Kiệt", "Thủ Lĩnh Sơn Tặc")
		if success:
			_add_log("🛡️ [KHIÊN MÂY BỆN]: Hóa giải thành công đòn Trảm!")
			banner_title.text = "🛡️ KHIÊN MÂY BỆN ĐÃ ĐỠ ĐÒN!"
			banner_desc.text = "Lá phán xét chất Đỏ đã tự động hóa giải hoàn toàn đòn Trảm của Sơn Tặc!"
			await get_tree().create_timer(1.6).timeout
			_show_free_battle_unlocked_banner()
			return

	banner_title.text = "🛡️ CẢNH BÁO BỊ TẤN CÔNG!"
	banner_desc.text = "Sơn Tặc vừa tung đòn TRẢM! Hãy chọn lá [ĐỠ] trên tay để vô hiệu hóa đòn đánh!"

	for c in hand_container.get_children():
		if "Đỡ" in c.card_name:
			_show_arrow(c.global_position + Vector2(-15, 80), "CHỌN ĐỠ")
			break

func _execute_dodge() -> void:
	arrow_node.visible = false
	card_play_btn.visible = false

	# Âm thanh: Voice "Đỡ" + Tiếng kim loại ngân vang đỡ đòn
	AudioManager.play_voice("Đỡ")
	AudioManager.play_parry()

	if selected_card_ui:
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null

	_show_center_card("Đỡ", "Lý Thường Kiệt", "3", "Diamond", 0, _get_tutorial_card_description("Đỡ"))
	_add_log("🛡️ HOÁ GIẢI THÀNH CÔNG! Bạn đã dùng Đỡ né hoàn toàn đòn Trảm của Sơn Tặc! Sinh mệnh 4/4 của bạn được bảo toàn.")

	await get_tree().create_timer(1.2).timeout
	_show_free_battle_unlocked_banner()

func _show_free_battle_unlocked_banner() -> void:
	current_step = 6
	banner.visible = true
	banner_title.text = "🎉 CHÚC MỪNG! BẠN ĐÃ NẮM TRỌN QUY TẮC!"
	banner_desc.text = "• Đầu lượt: Tự động rút 2 lá bài từ kho bài.\n• Tấn công: Mỗi lượt dùng tối đa 1 lá Trảm.\n• Phòng thủ: Dùng Đỡ né đòn, Bánh Chưng hồi phục Máu!\nHãy tự do chiến đấu để tiêu diệt Thủ Lĩnh Sơn Tặc!"
	action_btn.visible = true
	action_btn.disabled = false
	action_btn.text = "BẮT ĐẦU THỰC CHIẾN ⚔️"

func _start_free_battle_mode() -> void:
	is_free_battle = true
	banner.visible = false
	end_turn_btn.visible = true
	_add_log("══════════════════════════════════")
	_add_log("⚔️ MỞ KHÓA THỰC CHIẾN TỰ DO! HÃY HẠ GỤC SƠN TẶC!")
	_add_log("══════════════════════════════════")
	_player_turn_start_free_play()

func _player_turn_start_free_play() -> void:
	is_player_turn = true
	is_in_free_discard_phase = false
	slashes_used_this_turn = 0
	card_play_btn.visible = false
	end_turn_btn.disabled = false
	end_turn_btn.text = "KẾT THÚC LƯỢT →"
	desc_text.text = "💡 Lượt của bạn! Chọn lá bài trên tay để sử dụng hoặc nhấn Kết thúc lượt."
	_add_log("=== LƯỢT MỚI CỦA BẠN ===")

	# Rút 2 lá đầu lượt
	deck_count -= 2
	deck_label.text = "🎴 %d" % max(0, deck_count)
	AudioManager.play_card_draw()

	var new_cards = [
		{"name": "Trảm", "rank": "7", "suit": "Spade", "cat": 0, "sub": 0, "desc": _get_tutorial_card_description("Trảm")},
		{"name": "Bánh Chưng", "rank": "8", "suit": "Heart", "cat": 0, "sub": 4, "desc": _get_tutorial_card_description("Bánh Chưng")}
	]
	for data in new_cards:
		_create_card_in_hand(data["name"], data["rank"], data["suit"], data["cat"], data["desc"], data.get("sub", -1))

	_add_log("🎴 Bạn đã rút 2 lá bài vào tay.")

func _execute_free_card_play() -> void:
	if not selected_card_ui:
		return

	var c_name = selected_card_ui.card_name
	card_play_btn.visible = false

	if "Trảm" in c_name:
		slashes_used_this_turn += 1
		AudioManager.play_voice("Trảm")
		AudioManager.play_slash()

		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null

		_play_slash_effect(boss_avatar.global_position + Vector2(87, 119))
		_show_center_card(c_name, "Lý Thường Kiệt")
		_add_log("⚔️ Bạn ra đòn [TRẢM]! Nhắm thẳng vào Thủ Lĩnh Sơn Tặc.")

		await get_tree().create_timer(1.2).timeout

		# Kiểm tra Khiên Mây Bện của Boss
		if boss_avatar.has_armor() and ("Khiên Mây" in boss_avatar.get_armor_name() or "Khiên" in boss_avatar.get_armor_name()):
			var boss_judge = await _execute_khien_may_judgement(boss_avatar, "Thủ Lĩnh Sơn Tặc", "Lý Thường Kiệt")
			if boss_judge:
				_add_log("🛡️ [KHIÊN MÂY BỆN]: Sơn Tặc phán xét Đỏ né thành công đòn Trảm!")
				desc_text.text = "🛡️ Sơn Tặc kích hoạt Khiên Mây Bện phán xét Đỏ né thành công đòn Trảm!"
				return

		AudioManager.play_damage()
		boss_avatar.play_damage_effect()
		boss_avatar.spawn_damage_number(1)

		boss_hp -= 1
		boss_avatar.update_hp(boss_hp, 3)
		_add_log("⚔️ Sơn Tặc trúng đòn mất 1 Máu (Còn %d/3)." % boss_hp)

		if boss_hp <= 0:
			await get_tree().create_timer(1.0).timeout
			_on_boss_defeated()
			return

	elif "Bánh Chưng" in c_name:
		if player_hp >= 4:
			desc_text.text = "⚠️ Máu của bạn đã đầy (4/4 đóa sen), không thể sử dụng Bánh Chưng!"
			_add_log("💮 Máu của bạn đã đầy (4/4), không thể sử dụng thêm Bánh Chưng!")
			return

		AudioManager.play_voice("Bánh Chưng")
		AudioManager.play_sfx("sfx_skill")
		_show_center_card("Bánh Chưng", "Lý Thường Kiệt", "4", "Heart", 0, _get_tutorial_card_description("Bánh Chưng"))
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null

		player_hp = min(4, player_hp + 1)
		player_avatar.update_hp(player_hp, 4)
		_add_log("❤️ Bạn đã dùng BÁNH CHƯNG! Hồi phục 1 Máu (%d/4)." % player_hp)

	elif "Khiên" in c_name or "Giáp" in c_name or "Áo Bào" in c_name:
		var eq_sr = "%s%s" % [selected_card_ui.card_data.get_suit_symbol(), selected_card_ui.card_data.get_rank_string()] if selected_card_ui and selected_card_ui.card_data else ""
		AudioManager.play_voice("Khiên Mây Bện")
		AudioManager.play_parry()
		_show_center_card(c_name, "Lý Thường Kiệt", "9", "Diamond", 1, _get_tutorial_card_description(c_name))
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null
		player_avatar.set_equipment("armor", c_name, eq_sr)
		_add_log("🛡️ Bạn đã trang bị [%s] vào ô [GIÁP PHÒNG THỦ]!" % c_name)

	elif "Kiếm" in c_name or "Đao" in c_name or "Cung" in c_name or "Nỏ" in c_name:
		var eq_sr = "%s%s" % [selected_card_ui.card_data.get_suit_symbol(), selected_card_ui.card_data.get_rank_string()] if selected_card_ui and selected_card_ui.card_data else ""
		AudioManager.play_parry()
		_show_center_card(c_name, "Lý Thường Kiệt", "1", "Diamond", 1, _get_tutorial_card_description(c_name))
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null
		player_avatar.set_equipment("weapon", c_name, eq_sr)
		_add_log("🗡️ Bạn đã trang bị [%s] vào ô [VŨ KHÍ]!" % c_name)

	elif "Voi" in c_name or "Tuyệt Ảnh" in c_name or "+1" in c_name:
		var eq_sr = "%s%s" % [selected_card_ui.card_data.get_suit_symbol(), selected_card_ui.card_data.get_rank_string()] if selected_card_ui and selected_card_ui.card_data else ""
		_show_center_card(c_name, "Lý Thường Kiệt", "9", "Heart", 1, _get_tutorial_card_description(c_name))
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null
		player_avatar.set_equipment("defensive_mount", c_name, eq_sr)
		_add_log("🐘🛡️ Bạn đã trang bị [%s] vào ô [NGỰA THỦ (+1)]!" % c_name)

	elif "Ngựa" in c_name or "Xích Thố" in c_name or "-1" in c_name:
		var eq_sr = "%s%s" % [selected_card_ui.card_data.get_suit_symbol(), selected_card_ui.card_data.get_rank_string()] if selected_card_ui and selected_card_ui.card_data else ""
		_show_center_card(c_name, "Lý Thường Kiệt", "5", "Spade", 1, _get_tutorial_card_description(c_name))
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null
		player_avatar.set_equipment("offensive_mount", c_name, eq_sr)
		_add_log("🐎⚔️ Bạn đã trang bị [%s] vào ô [NGỰA CÔNG (-1)]!" % c_name)

	elif "Bảo Vật" in c_name or "Ngọc" in c_name:
		var eq_sr = "%s%s" % [selected_card_ui.card_data.get_suit_symbol(), selected_card_ui.card_data.get_rank_string()] if selected_card_ui and selected_card_ui.card_data else ""
		_show_center_card(c_name, "Lý Thường Kiệt", "9", "Heart", 1, _get_tutorial_card_description(c_name))
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null
		player_avatar.set_equipment("treasure", c_name, eq_sr)
		_add_log("👑 Bạn đã trang bị [%s] vào ô [BẢO VẬT]!" % c_name)

	else:
		_show_center_card(c_name, "Lý Thường Kiệt")
		_animate_card_play_to_center(selected_card_ui)
		selected_card_ui = null
		_add_log("🃏 Bạn đã ra lá [%s]!" % c_name)

	desc_text.text = "💡 Chọn lá bài khác trên tay hoặc nhấn Kết thúc lượt."

func _update_free_discard_ui() -> void:
	var excess = hand_container.get_child_count() - player_hp
	if excess <= 0:
		is_in_free_discard_phase = false
		card_play_btn.visible = false
		desc_text.text = "✅ Số bài trên tay đã cân bằng với số máu! Nhấn [KẾT THÚC LƯỢT] để kết thúc lượt."
		return

	card_play_btn.visible = true
	if selected_card_ui:
		card_play_btn.disabled = false
		card_play_btn.text = "🗑️ BỎ LÁ [%s]" % selected_card_ui.card_name.to_upper()
		desc_text.text = "🗑️ Đã chọn [%s]. Nhấn [BỎ BÀI] để loại bỏ (Cần bỏ %d lá thừa)." % [selected_card_ui.card_name, excess]
	else:
		card_play_btn.disabled = true
		card_play_btn.text = "🗑️ CHỌN LÁ ĐỂ BỎ (%d THỪA)" % excess
		desc_text.text = "⚠️ Hãy chọn lá bài thừa trên tay để bỏ (Còn %d lá thừa)..." % excess

func _execute_free_play_discard() -> void:
	if not selected_card_ui:
		return

	var c_name = selected_card_ui.card_name
	_animate_card_play_to_center(selected_card_ui)
	selected_card_ui = null
	AudioManager.play_card_select()

	var remaining = hand_container.get_child_count()
	var excess = remaining - player_hp
	if excess > 0:
		_add_log("🗑️ Đã bỏ lá [%s]. Vẫn còn thừa %d lá bài (%d/%d)." % [c_name, excess, remaining, player_hp])
		_update_free_discard_ui()
	else:
		is_in_free_discard_phase = false
		card_play_btn.visible = false
		_add_log("✅ Đã bỏ xong bài thừa (%d/%d). Bạn có thể bấm [KẾT THÚC LƯỢT]!" % [remaining, player_hp])
		desc_text.text = "✅ Số bài trên tay đã cân bằng với số máu! Nhấn [KẾT THÚC LƯỢT] để kết thúc lượt."

func _on_end_turn_btn_clicked() -> void:
	end_turn_btn.release_focus()
	if is_waiting_dodge_reaction:
		is_waiting_dodge_reaction = false
		card_play_btn.visible = false
		end_turn_btn.text = "KẾT THÚC LƯỢT →"
		_player_take_boss_damage()
		return

	if not is_player_turn:
		return

	# Kiểm tra quy tắc Bỏ Bài Cuối Lượt: Số bài trên tay tối đa bằng số máu hiện tại
	var current_cards = hand_container.get_child_count()
	if current_cards > player_hp:
		var excess = current_cards - player_hp
		is_in_free_discard_phase = true
		_add_log("⚠️ GIAI ĐOẠN BỎ BÀI: Số bài trên tay (%d) > Số máu (%d). Cần bỏ %d lá bài thừa!" % [current_cards, player_hp, excess])
		_update_free_discard_ui()
		return

	is_in_free_discard_phase = false
	is_player_turn = false
	end_turn_btn.disabled = true
	card_play_btn.visible = false
	_add_log("⌛ Bạn đã kết thúc lượt.")
	_boss_turn_free_play()

func _boss_turn_free_play() -> void:
	_add_log("👺 Đến lượt Thủ Lĩnh Sơn Tặc...")
	desc_text.text = "👺 Thủ Lĩnh Sơn Tặc đang suy tính hành động..."

	deck_count -= 2
	deck_label.text = "🎴 %d" % max(0, deck_count)
	AudioManager.play_card_draw()

	await get_tree().create_timer(1.2).timeout

	if boss_hp > 0:
		# Sơn Tặc tấn công
		AudioManager.play_voice("Trảm")
		AudioManager.play_slash()
		_show_center_card("Trảm", "Thủ Lĩnh Sơn Tặc", "7", "Club", 0, _get_tutorial_card_description("Trảm"))
		_play_slash_effect(player_avatar.global_position + Vector2(87, 119))
		_add_log("💥 Sơn Tặc vung đao tung chiêu [TRẢM] nhắm thẳng vào bạn!")

		await get_tree().create_timer(1.2).timeout

		_prompt_player_dodge_reaction()

func _prompt_player_dodge_reaction() -> void:
	is_waiting_dodge_reaction = true
	_update_dodge_reaction_ui()

func _update_dodge_reaction_ui() -> void:
	if not is_waiting_dodge_reaction:
		return

	var has_dodge = false
	var dodge_count = 0
	for c in hand_container.get_children():
		if "Đỡ" in c.card_name:
			has_dodge = true
			dodge_count += 1

	var has_slash = false
	for c in hand_container.get_children():
		if "Trảm" in c.card_name:
			has_slash = true
			break

	var has_khien_may = player_avatar.has_armor() and ("Khiên Mây" in player_avatar.get_armor_name() or "Khiên" in player_avatar.get_armor_name())

	if khien_may_reaction_btn:
		if has_khien_may:
			khien_may_reaction_btn.visible = true
			khien_may_reaction_btn.disabled = false
		else:
			khien_may_reaction_btn.visible = false

	card_play_btn.visible = true
	end_turn_btn.visible = true
	end_turn_btn.disabled = false
	end_turn_btn.text = "💔 CHỊU ĐÒN (-1)"

	if has_dodge:
		card_play_btn.disabled = false
		card_play_btn.text = "🛡️ DÙNG ĐỠ (NÉ ĐÒN)"
		if has_khien_may:
			desc_text.text = "⚠️ SƠN TẶC VỪA TẤN CÔNG BẠN! Bạn có %d lá [ĐỠ] và [Khiên Mây Bện]. Hãy bấm [🛡️ DÙNG ĐỠ], [🎲 LẬT KHIÊN MÂY] hoặc [💔 CHỊU ĐÒN (-1)]!" % dodge_count
		else:
			desc_text.text = "⚠️ SƠN TẶC VỪA TẤN CÔNG BẠN! Bạn có %d lá [ĐỠ]. Hãy bấm [🛡️ DÙNG ĐỠ (NÉ ĐÒN)] hoặc [💔 CHỊU ĐÒN (-1)]!" % dodge_count
	else:
		card_play_btn.disabled = true
		card_play_btn.text = "🛡️ CHƯA CÓ ĐỠ"
		if has_khien_may:
			desc_text.text = "⚠️ SƠN TẶC VỪA TẤN CÔNG BẠN! Bạn có thể bấm [🎲 LẬT KHIÊN MÂY (ĐỎ = ĐỠ)] để né, hoặc bấm [💔 CHỊU ĐÒN (-1)]!"
		elif has_slash:
			desc_text.text = "⚠️ Bạn chưa có [ĐỠ], nhưng có thể bấm [⚡ TIẾN THOÁI] đổi Trảm → Đỡ, hoặc bấm [💔 CHỊU ĐÒN (-1)]!"
		else:
			desc_text.text = "⚠️ Trên tay không có lá [ĐỠ]! Bạn hãy bấm nút [💔 CHỊU ĐÒN (-1)] để tiếp tục trận đấu."

func _on_khien_may_reaction_clicked() -> void:
	if not is_waiting_dodge_reaction:
		return
	if khien_may_reaction_btn:
		khien_may_reaction_btn.disabled = true

	var success = await _execute_khien_may_judgement(player_avatar, "Lý Thường Kiệt", "Thủ Lĩnh Sơn Tặc")
	if success:
		is_waiting_dodge_reaction = false
		if khien_may_reaction_btn:
			khien_may_reaction_btn.visible = false
		card_play_btn.visible = false
		end_turn_btn.text = "KẾT THÚC LƯỢT →"
		_add_log("🛡️ [KHIÊN MÂY BỆN]: Bạn kích hoạt phán xét ĐỎ thành công né đòn Trảm!")
		desc_text.text = "🛡️ Khiên Mây Bện phán xét Đỏ né thành công đòn Trảm của Sơn Tặc!"
		await get_tree().create_timer(1.2).timeout
		_player_turn_start_free_play()
	else:
		if khien_may_reaction_btn:
			khien_may_reaction_btn.visible = false
		_add_log("🛡️ [KHIÊN MÂY BỆN]: Phán xét ĐEN thất bại! Hãy chọn lá Đỡ trên tay hoặc bấm Chịu đòn.")
		desc_text.text = "⚠️ Khiên Mây Bện phán xét ĐEN (Thất bại)! Hãy chọn lá [ĐỠ] hoặc bấm [💔 CHỊU ĐÒN (-1)]!"
		_update_dodge_reaction_ui()

func _execute_free_play_dodge() -> void:
	is_waiting_dodge_reaction = false
	if khien_may_reaction_btn:
		khien_may_reaction_btn.visible = false
	card_play_btn.visible = false
	end_turn_btn.text = "KẾT THÚC LƯỢT →"

	# Tiêu hao 1 lá Đỡ trên tay:
	var target_dodge: Control = null
	if selected_card_ui and "Đỡ" in selected_card_ui.card_name:
		target_dodge = selected_card_ui
	else:
		for c in hand_container.get_children():
			if "Đỡ" in c.card_name:
				target_dodge = c
				break

	if target_dodge:
		var c_rank = target_dodge.card_data.get_rank_string() if target_dodge.card_data else "3"
		var c_suit = target_dodge.card_data.suit if target_dodge.card_data else "Diamond"
		_animate_card_play_to_center(target_dodge)
		selected_card_ui = null
		_show_center_card("Đỡ", "Lý Thường Kiệt", c_rank, c_suit, 0, _get_tutorial_card_description("Đỡ"))

	AudioManager.play_voice("Đỡ")
	AudioManager.play_parry()
	_add_log("🛡️ BẠN ĐÃ TỰ DÙNG [ĐỠ]! Hóa giải hoàn toàn đòn Trảm của Sơn Tặc, bảo toàn sinh mệnh!")

	await get_tree().create_timer(1.2).timeout
	_player_turn_start_free_play()

func _player_take_boss_damage() -> void:
	if khien_may_reaction_btn:
		khien_may_reaction_btn.visible = false
	player_hp = max(1, player_hp - 1)
	player_avatar.play_damage_effect()
	player_avatar.spawn_damage_number(1)
	player_avatar.update_hp(player_hp, 4)
	_add_log("💥 Bạn trúng đòn Trảm của Sơn Tặc! Mất 1 Máu (Còn %d/4)." % player_hp)

	await get_tree().create_timer(1.2).timeout
	_player_turn_start_free_play()

func _on_boss_defeated() -> void:
	is_free_battle = false
	end_turn_btn.visible = false
	card_play_btn.visible = false
	arrow_node.visible = false

	# Âm thanh chiến thắng hào hùng
	AudioManager.play_victory()

	# Hiệu ứng tiêu diệt Boss
	boss_avatar.play_damage_effect()
	var tw = create_tween()
	tw.tween_property(boss_avatar, "modulate:a", 0.3, 0.8)

	_add_log("👑 THỦ LĨNH SƠN TẶC ĐÃ BỊ TIÊU DIỆT HOÀN TOÀN!")
	_add_log("🏆 BẠN ĐÃ CHIẾN THẮNG TRẬN ĐẤU TẬP HUẤN!")

	await get_tree().create_timer(1.0).timeout
	_show_reward_modal()

func _show_reward_modal() -> void:
	if DailyQuestSystem:
		DailyQuestSystem.record_progress("battle", 1)
		DailyQuestSystem.record_progress("win", 1)
	reward_modal.visible = true
	banner.visible = false
	var box = reward_modal.get_node("Dim/Box") as PanelContainer

	# Style Box: Imperial White/Cream with Gold Border & Deep Shadows
	var box_style = StyleBoxFlat.new()
	box_style.bg_color = Color(0.98, 0.97, 0.94, 0.98)
	box_style.border_width_left = 3
	box_style.border_width_top = 3
	box_style.border_width_right = 3
	box_style.border_width_bottom = 3
	box_style.border_color = Color(0.85, 0.70, 0.22, 1.0)
	box_style.corner_radius_top_left = 14
	box_style.corner_radius_top_right = 14
	box_style.corner_radius_bottom_right = 14
	box_style.corner_radius_bottom_left = 14
	box_style.shadow_color = Color(0.0, 0.0, 0.0, 0.65)
	box_style.shadow_size = 22
	box_style.shadow_offset = Vector2(0, 8)
	box.add_theme_stylebox_override("panel", box_style)

	box.custom_minimum_size = Vector2(860, 530)

	# Xóa các con cũ để dựng bố cục chuẩn đẹp mới
	for c in box.get_children():
		c.queue_free()

	var margin = MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 22)
	margin.add_theme_constant_override("margin_right", 22)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 18)
	box.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	margin.add_child(vbox)

	# 1. Header Tiêu Đề
	var title = Label.new()
	title.text = "👑 KHAI MÔN ĐẮC THẮNG - BAN THƯỞNG TÂN THỦ 👑"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 21)
	title.add_theme_color_override("font_color", Color(0.68, 0.48, 0.05, 1.0))
	title.add_theme_color_override("font_shadow_color", Color(1.0, 0.88, 0.40, 0.85))
	title.add_theme_constant_override("shadow_offset_x", 1)
	title.add_theme_constant_override("shadow_offset_y", 1)
	vbox.add_child(title)

	var sub = Label.new()
	sub.text = "Chiến công đầu dẹp tan sào huyệt Sơn Tặc. Triều đình đặc cách ban phong tướng lĩnh & bổng lộc khởi nghiệp!"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_font_size_override("font_size", 12)
	sub.add_theme_color_override("font_color", Color(0.45, 0.40, 0.30, 1.0))
	vbox.add_child(sub)

	var div = ColorRect.new()
	div.custom_minimum_size = Vector2(0, 2)
	div.color = Color(0.85, 0.70, 0.22, 0.8)
	vbox.add_child(div)

	# 2. Khối Chân Dung Danh Tướng & Chiếu Chỉ
	var hero_hbox = HBoxContainer.new()
	hero_hbox.add_theme_constant_override("separation", 16)
	hero_hbox.size_flags_vertical = Control.SIZE_EXPAND_FILL

	# Khung chân dung Tướng Lý Thường Kiệt
	var portrait_box = PanelContainer.new()
	portrait_box.custom_minimum_size = Vector2(140, 175)
	var pb_style = StyleBoxFlat.new()
	pb_style.bg_color = Color(0.12, 0.16, 0.24, 1.0)
	pb_style.border_width_left = 2
	pb_style.border_width_top = 2
	pb_style.border_width_right = 2
	pb_style.border_width_bottom = 2
	pb_style.border_color = Color(0.85, 0.70, 0.22, 1.0)
	pb_style.corner_radius_top_left = 10
	pb_style.corner_radius_top_right = 10
	pb_style.corner_radius_bottom_right = 10
	pb_style.corner_radius_bottom_left = 10
	pb_style.shadow_color = Color(0, 0, 0, 0.35)
	pb_style.shadow_size = 6
	pb_style.shadow_offset = Vector2(0, 3)
	portrait_box.add_theme_stylebox_override("panel", pb_style)

	var pv = VBoxContainer.new()
	pv.add_theme_constant_override("separation", 4)
	portrait_box.add_child(pv)

	var hero_tex = TextureRect.new()
	hero_tex.custom_minimum_size = Vector2(136, 140)
	hero_tex.size_flags_vertical = Control.SIZE_EXPAND_FILL
	hero_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	hero_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var h_img = load("res://assets/ui/ly_thuong_kiet.png")
	if h_img: hero_tex.texture = h_img
	pv.add_child(hero_tex)

	var name_badge = Label.new()
	name_badge.text = "LÝ THƯỜNG KIỆT"
	name_badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_badge.add_theme_font_size_override("font_size", 11)
	name_badge.add_theme_color_override("font_color", Color(1.0, 0.85, 0.35, 1.0))
	pv.add_child(name_badge)

	hero_hbox.add_child(portrait_box)

	# Khung Chiếu chỉ triều đình
	var dialogue_panel = PanelContainer.new()
	dialogue_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dialogue_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var dp_style = StyleBoxFlat.new()
	dp_style.bg_color = Color(0.95, 0.94, 0.89, 1.0)
	dp_style.border_width_left = 2
	dp_style.border_width_top = 1
	dp_style.border_width_right = 1
	dp_style.border_width_bottom = 1
	dp_style.border_color = Color(0.85, 0.70, 0.22, 0.8)
	dp_style.corner_radius_top_left = 8
	dp_style.corner_radius_top_right = 8
	dp_style.corner_radius_bottom_right = 8
	dp_style.corner_radius_bottom_left = 8
	dp_style.shadow_color = Color(0, 0, 0, 0.20)
	dp_style.shadow_size = 4
	dp_style.shadow_offset = Vector2(0, 2)
	dialogue_panel.add_theme_stylebox_override("panel", dp_style)

	var dv = VBoxContainer.new()
	dv.offset_left = 14
	dv.offset_right = -14
	dv.offset_top = 10
	dv.offset_bottom = -10
	dv.add_theme_constant_override("separation", 8)
	dialogue_panel.add_child(dv)

	var d_title = Label.new()
	d_title.text = "📜 HUẤN TỪ CHÚC MỪNG CHIẾN THẮNG:"
	d_title.add_theme_font_size_override("font_size", 13)
	d_title.add_theme_color_override("font_color", Color(0.72, 0.52, 0.08, 1.0))
	dv.add_child(d_title)

	var d_speech = Label.new()
	d_speech.text = "“Chúc mừng Tướng Quân đã dẹp yên sào huyệt Sơn Tặc, bảo toàn biên cương! Bản soái xin đích thân đồng hành cùng Tướng Quân trên con đường chinh phục và bảo vệ giang sơn xã tắc Đại Việt!”"
	d_speech.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d_speech.add_theme_font_size_override("font_size", 12)
	d_speech.add_theme_color_override("font_color", Color(0.15, 0.12, 0.06, 1.0))
	dv.add_child(d_speech)

	var d_mil = Label.new()
	d_mil.text = "🎖️ Exp Quân Hàm: Cứ 1 tướng sở hữu +5đ → Tướng Lý Thường Kiệt: +5 Exp Quân Hàm (🔰 Tân Binh 5/100đ)!"
	d_mil.add_theme_font_size_override("font_size", 12)
	d_mil.add_theme_color_override("font_color", Color(0.18, 0.50, 0.20, 1.0))
	dv.add_child(d_mil)

	hero_hbox.add_child(dialogue_panel)
	vbox.add_child(hero_hbox)

	# 3. 4 Thẻ Phần Thưởng
	var cards_hbox = HBoxContainer.new()
	cards_hbox.add_theme_constant_override("separation", 10)
	cards_hbox.custom_minimum_size = Vector2(0, 110)

	var rewards_data = [
		{
			"tag": "🎖️ THẦN TƯỚNG",
			"val": "LÝ THƯỜNG KIỆT",
			"desc": "Tướng 4 Khí Huyết\nTuyệt kỹ: Tiến Thoái\n+5 Exp Quân Hàm",
			"tag_color": Color(0.72, 0.52, 0.08, 1.0)
		},
		{
			"tag": "⭐ KINH NGHIỆM",
			"val": "+20 EXP",
			"desc": "VỪA TRÒN LÊN CẤP 2!\n(Cần 20 Exp lên Cấp 2)\nTiếp theo: 0/30 Exp",
			"tag_color": Color(0.85, 0.45, 0.05, 1.0)
		},
		{
			"tag": "🪙 BỔNG LỘC BẠC",
			"val": "+5,000 BẠC",
			"desc": "Ngân lượng khởi đầu\nChiêu mộ tướng soái\nRèn đúc binh khí",
			"tag_color": Color(0.25, 0.45, 0.70, 1.0)
		}
	]

	for r in rewards_data:
		var r_card = PanelContainer.new()
		r_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var rc_style = StyleBoxFlat.new()
		rc_style.bg_color = Color(0.96, 0.95, 0.91, 1.0)
		rc_style.border_width_left = 1
		rc_style.border_width_top = 1
		rc_style.border_width_right = 1
		rc_style.border_width_bottom = 1
		rc_style.border_color = Color(0.85, 0.70, 0.22, 0.8)
		rc_style.corner_radius_top_left = 8
		rc_style.corner_radius_top_right = 8
		rc_style.corner_radius_bottom_right = 8
		rc_style.corner_radius_bottom_left = 8
		rc_style.shadow_color = Color(0, 0, 0, 0.25)
		rc_style.shadow_size = 5
		rc_style.shadow_offset = Vector2(0, 3)
		r_card.add_theme_stylebox_override("panel", rc_style)

		var rv = VBoxContainer.new()
		rv.offset_left = 8
		rv.offset_right = -8
		rv.offset_top = 8
		rv.offset_bottom = -8
		rv.add_theme_constant_override("separation", 2)
		rv.alignment = BoxContainer.ALIGNMENT_CENTER

		var r_tag = Label.new()
		r_tag.text = r["tag"]
		r_tag.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		r_tag.add_theme_font_size_override("font_size", 10)
		r_tag.add_theme_color_override("font_color", r["tag_color"])
		rv.add_child(r_tag)

		var r_val = Label.new()
		r_val.text = r["val"]
		r_val.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		r_val.add_theme_font_size_override("font_size", 14)
		r_val.add_theme_color_override("font_color", Color(0.12, 0.10, 0.05, 1.0))
		rv.add_child(r_val)

		var r_desc = Label.new()
		r_desc.text = r["desc"]
		r_desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		r_desc.add_theme_font_size_override("font_size", 10)
		r_desc.add_theme_color_override("font_color", Color(0.40, 0.38, 0.32, 1.0))

		if r["tag"] == "⭐ KINH NGHIỆM":
			var exp_bar = ProgressBar.new()
			exp_bar.custom_minimum_size = Vector2(0, 8)
			exp_bar.max_value = 20
			exp_bar.value = 0
			exp_bar.show_percentage = false
			var bar_bg = StyleBoxFlat.new()
			bar_bg.bg_color = Color(0.85, 0.83, 0.78, 1.0)
			bar_bg.corner_radius_top_left = 4
			bar_bg.corner_radius_top_right = 4
			bar_bg.corner_radius_bottom_right = 4
			bar_bg.corner_radius_bottom_left = 4
			var bar_fill = StyleBoxFlat.new()
			bar_fill.bg_color = Color(0.96, 0.75, 0.18, 1.0)
			bar_fill.corner_radius_top_left = 4
			bar_fill.corner_radius_top_right = 4
			bar_fill.corner_radius_bottom_right = 4
			bar_fill.corner_radius_bottom_left = 4
			exp_bar.add_theme_stylebox_override("background", bar_bg)
			exp_bar.add_theme_stylebox_override("fill", bar_fill)
			rv.add_child(exp_bar)

			var exp_status_lbl = Label.new()
			exp_status_lbl.text = "0/20 EXP (CẤP 1)"
			exp_status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			exp_status_lbl.add_theme_font_size_override("font_size", 9)
			exp_status_lbl.add_theme_color_override("font_color", Color(0.40, 0.38, 0.32, 1.0))
			rv.add_child(exp_status_lbl)
			rv.add_child(r_desc)

			# Chạy tăng dần thanh kinh nghiệm và phát âm thanh bắt tai
			var delay_tw = create_tween()
			delay_tw.tween_interval(0.45)
			delay_tw.tween_callback(func():
				var last_tick = 0
				var fill_tw = create_tween()
				fill_tw.tween_method(func(val: float):
					if not is_instance_valid(exp_bar) or not is_instance_valid(exp_status_lbl): return
					exp_bar.value = val
					var int_v = int(val)
					exp_status_lbl.text = "%d/20 EXP (CẤP 1)" % int_v
					if int_v > last_tick:
						last_tick = int_v
						var pitch = lerpf(1.0, 1.5, float(int_v) / 20.0)
						AudioManager.play_exp_tick(pitch, -2.0)
				, 0.0, 20.0, 1.1).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

				fill_tw.tween_callback(func():
					if not is_instance_valid(r_card) or not is_instance_valid(r_val) or not is_instance_valid(exp_status_lbl) or not is_instance_valid(r_desc) or not is_instance_valid(rc_style): return
					# Nhấp nháy hào quang hoàng kim & phát âm thanh Thăng Cấp hào hùng
					var flash_tw = create_tween()
					flash_tw.tween_property(r_card, "modulate", Color(1.5, 1.4, 0.8, 1.0), 0.15)
					flash_tw.tween_property(r_card, "modulate", Color.WHITE, 0.15)
					rc_style.bg_color = Color(1.0, 0.96, 0.85, 1.0)
					rc_style.border_color = Color(0.96, 0.72, 0.12, 1.0)
					AudioManager.play_levelup()
					r_val.text = "🎉 CẤP 2!"
					r_val.add_theme_color_override("font_color", Color(0.72, 0.45, 0.02, 1.0))
					exp_status_lbl.text = "THĂNG CẤP 2! (0/30 EXP)"
					exp_status_lbl.add_theme_color_override("font_color", Color(0.72, 0.45, 0.02, 1.0))
					r_desc.text = "⭐ VỪA TRÒN LÊN CẤP 2 ⭐\nTriều đình phong thưởng!"
				)
			)
		else:
			rv.add_child(r_desc)

		r_card.add_child(rv)
		cards_hbox.add_child(r_card)

	vbox.add_child(cards_hbox)

	# 4. Nút Nhận Thưởng Có Bóng Đổ Nổi Bật
	var claim_btn = Button.new()
	claim_btn.custom_minimum_size = Vector2(360, 46)
	claim_btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	claim_btn.text = "NHẬN THƯỞNG & VỀ SẢNH CHÍNH →"

	var btn_normal = StyleBoxFlat.new()
	btn_normal.bg_color = Color(0.96, 0.80, 0.28, 1.0)
	btn_normal.border_width_left = 2
	btn_normal.border_width_top = 2
	btn_normal.border_width_right = 2
	btn_normal.border_width_bottom = 2
	btn_normal.border_color = Color(0.72, 0.54, 0.12, 1.0)
	btn_normal.corner_radius_top_left = 8
	btn_normal.corner_radius_top_right = 8
	btn_normal.corner_radius_bottom_right = 8
	btn_normal.corner_radius_bottom_left = 8
	btn_normal.shadow_color = Color(0, 0, 0, 0.45)
	btn_normal.shadow_size = 6
	btn_normal.shadow_offset = Vector2(0, 4)

	var btn_hover = btn_normal.duplicate() as StyleBoxFlat
	btn_hover.bg_color = Color(1.0, 0.88, 0.38, 1.0)
	btn_hover.shadow_size = 8
	btn_hover.shadow_offset = Vector2(0, 5)

	var btn_pressed = btn_normal.duplicate() as StyleBoxFlat
	btn_pressed.bg_color = Color(0.88, 0.72, 0.22, 1.0)
	btn_pressed.shadow_size = 2
	btn_pressed.shadow_offset = Vector2(0, 1)

	claim_btn.add_theme_stylebox_override("normal", btn_normal)
	claim_btn.add_theme_stylebox_override("hover", btn_hover)
	claim_btn.add_theme_stylebox_override("pressed", btn_pressed)
	claim_btn.add_theme_stylebox_override("focus", btn_hover)
	claim_btn.add_theme_color_override("font_color", Color(0.12, 0.08, 0.02, 1.0))
	claim_btn.add_theme_font_size_override("font_size", 14)

	claim_btn.pressed.connect(func():
		claim_btn.release_focus()
		claim_btn.disabled = true
		AudioManager.play_victory()
		AuthManager.claim_tutorial_reward(20, 5000, 0)
		_add_log("🎁 ĐÃ NHẬN THƯỞNG: Tướng Lý Thường Kiệt, +20 EXP (Thăng Cấp 2), +5,000 Bạc!")
		await get_tree().create_timer(0.6).timeout
		get_tree().change_scene_to_file("res://scenes/home.tscn")
	)

	vbox.add_child(claim_btn)

	# Hiệu ứng Pop-in
	box.scale = Vector2(0.75, 0.75)
	box.modulate.a = 0.0
	var tw = create_tween().set_parallel(true)
	tw.tween_property(box, "scale", Vector2(1.0, 1.0), 0.25).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_property(box, "modulate:a", 1.0, 0.2)

func _get_equipment_description(item_name: String) -> String:
	if item_name.strip_edges() == "":
		return "Chưa trang bị"
	return _get_tutorial_card_description(item_name, "Trang bị đang mang; xem luật của lá để biết hiệu ứng.")

func _format_equipment_info(slot_icon: String, slot_name: String, equip_str: String, default_color: String) -> String:
	var clean_str = equip_str.strip_edges()
	if clean_str == "" or clean_str == "(Chưa trang bị)":
		return "[b][color=#7A8B9E]• %s %s:[/color][/b] [color=#607185](Chưa trang bị)[/color]" % [slot_icon, slot_name]

	var parts = clean_str.split(" ", false, 1)
	var suit_rank_part = ""
	var item_name_part = clean_str

	if parts.size() >= 2:
		var p0 = parts[0].to_lower()
		if "đen" in p0 or "đỏ" in p0 or "trắng" in p0 or "vàng" in p0 or parts[0].begins_with("♠") or parts[0].begins_with("♥") or parts[0].begins_with("♦") or parts[0].begins_with("♣"):
			suit_rank_part = parts[0].replace("♠", "Đen ").replace("♥", "Đỏ ").replace("♦", "Trắng ").replace("♣", "Vàng ").strip_edges()
			item_name_part = parts[1]

	var name_formatted = ""
	if suit_rank_part != "":
		var s_lower = suit_rank_part.to_lower()
		var color_hex = "#FF4D4D" if ("đỏ" in s_lower or "♥" in suit_rank_part) else ("#FFFFFF" if ("trắng" in s_lower or "♦" in suit_rank_part) else ("#F2C214" if ("vàng" in s_lower or "♣" in suit_rank_part) else "#CBD5E1"))
		name_formatted = "[color=%s][b][%s][/b][/color] [color=%s][b]%s[/b][/color]" % [color_hex, suit_rank_part, default_color, item_name_part]
	else:
		name_formatted = "[color=%s][b]%s[/b][/color]" % [default_color, item_name_part]

	var desc = _get_equipment_description(item_name_part)
	return "[b][color=%s]• %s %s:[/color][/b] %s\n  [color=#8EB6DB]↳ %s[/color]" % [default_color, slot_icon, slot_name, name_formatted, desc]

func _show_general_info_modal(target: String) -> void:
	if not general_info_modal:
		return
	if target == "player":
		var p_data = {
			"seat": 1,
			"isPlayer": true,
			"isAI": false,
			"isDragon": true,
			"name": "Lý Thường Kiệt",
			"hero_id": 47,
			"faction": "Nhà Lý",
			"hp": player_hp,
			"max_hp": 4,
			"hand_count": hand_container.get_child_count(),
			"avatar_node": player_avatar,
			"equipped_weapon": player_avatar.equipped_items.get("weapon", ""),
			"equipped_armor": player_avatar.equipped_items.get("armor", ""),
			"equipped_off_horse": player_avatar.equipped_items.get("offensive_mount", ""),
			"equipped_def_horse": player_avatar.equipped_items.get("defensive_mount", ""),
			"equipped_treasure": player_avatar.equipped_items.get("treasure", "")
		}
		if general_info_modal.has_method("display_general"):
			general_info_modal.display_general(p_data, 1)
		else:
			general_info_modal.visible = true
	else:
		var b_data = {
			"seat": 2,
			"isPlayer": false,
			"isAI": true,
			"isDragon": false,
			"name": "Thủ Lĩnh Sơn Tặc",
			"hero_id": 0,
			"faction": "Sơn Tặc",
			"hp": boss_hp,
			"max_hp": 3,
			"hand_count": 4,
			"avatar_node": boss_avatar,
			"equipped_weapon": boss_avatar.equipped_items.get("weapon", "8 Trắng Đại Đao Sơn Tặc"),
			"equipped_armor": boss_avatar.equipped_items.get("armor", ""),
			"equipped_off_horse": boss_avatar.equipped_items.get("offensive_mount", ""),
			"equipped_def_horse": boss_avatar.equipped_items.get("defensive_mount", ""),
			"equipped_treasure": boss_avatar.equipped_items.get("treasure", "")
		}
		if general_info_modal.has_method("display_general"):
			general_info_modal.display_general(b_data, 1)
		else:
			general_info_modal.visible = true

func _hide_general_info_modal() -> void:
	if general_info_modal.has_method("close_modal"):
		general_info_modal.close_modal()
	else:
		general_info_modal.visible = false

func _show_arrow(pos: Vector2, text: String) -> void:
	arrow_target_pos = pos
	arrow_label.text = text
	arrow_node.position = pos
	arrow_node.visible = true
	arrow_time = 0.0

func _show_center_card(c_name: String, source: String, c_rank: String = "1", c_suit: String = "Spade", c_cat: int = 0, c_desc: String = "") -> void:
	if showcase_tween and showcase_tween.is_valid():
		showcase_tween.kill()

	# 1. Dọn dẹp lá bài cũ trong slot
	for child in showcase_card_slot.get_children():
		child.queue_free()

	# 2. Khởi tạo lá bài với kích thước chuẩn 1:1 (118x168) tại trung tâm bàn đấu
	var card_instance = CardUIScene.instantiate()
	showcase_card_slot.add_child(card_instance)
	card_instance.setup_card_data("center_" + c_name, c_name, c_rank, c_suit, c_cat, _get_tutorial_card_description(c_name, c_desc))
	if card_instance.click_button:
		card_instance.click_button.disabled = true
		card_instance.click_button.focus_mode = Control.FOCUS_NONE
		card_instance.click_button.mouse_filter = Control.MOUSE_FILTER_IGNORE

	# 3. Đặt nội dung biển hiệu
	showcase_label.text = "%s dùng [%s]!" % [source, c_name]
	center_showcase.visible = true
	center_showcase.modulate.a = 1.0

	# 4. Giữ nguyên kích thước gốc (Vector2(1.0, 1.0)), không phóng to hay viền bao quanh
	center_showcase.scale = Vector2(1.0, 1.0)
	showcase_tween = create_tween()
	showcase_tween.tween_interval(1.8)
	showcase_tween.tween_property(center_showcase, "modulate:a", 0.0, 0.3)
	showcase_tween.tween_callback(func(): center_showcase.visible = false)

func _execute_khien_may_judgement(defender_avatar: Control, defender_name: String, attacker_name: String, forced_card: Dictionary = {}) -> bool:
	if showcase_tween and showcase_tween.is_valid():
		showcase_tween.kill()

	# 1. Âm thanh kỹ năng & Voice "Khiên Mây Bện"
	AudioManager.play_voice("Khiên Mây Bện")
	AudioManager.play_skill()
	_add_log("🛡️ %s kích hoạt [KHIÊN MÂY BỆN]: Đang lật phán xét né đòn Trảm của %s..." % [defender_name, attacker_name])
	desc_text.text = "🛡️ %s kích hoạt [KHIÊN MÂY BỆN]: Đang lật phán xét..." % defender_name

	# 2. Rút 1 lá phán xét từ bộ bài
	deck_count = max(0, deck_count - 1)
	deck_label.text = "🎴 %d" % deck_count
	AudioManager.play_card_draw()

	await get_tree().create_timer(0.4).timeout

	# 3. Xác định lá bài phán xét (có thể truyền forced_card để test)
	var judge_card: Dictionary
	if not forced_card.is_empty():
		judge_card = forced_card
	else:
		# Lấy ngẫu nhiên lá bài từ kho bài
		var possible_suits = ["Heart", "Diamond", "Spade", "Club"]
		var possible_ranks = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
		var possible_names = ["Trảm", "Đỡ", "Bánh Chưng", "Khiên Mây Bện", "Kiếm Thuận Thiên", "Voi Chiến Đại Việt", "Ngựa Trắng Thuần Nông"]
		var s = possible_suits[randi() % possible_suits.size()]
		var r = possible_ranks[randi() % possible_ranks.size()]
		var n = possible_names[randi() % possible_names.size()]
		judge_card = {"name": n, "rank": r, "suit": s, "cat": 0, "desc": _get_tutorial_card_description(n, "Lá bài được lật để phán xét")}

	var suit_str = judge_card.get("suit", "Heart")
	var rank_str = _format_rank(judge_card.get("rank", 7))
	var card_name = judge_card.get("name", "Trảm")
	var s_lower = suit_str.to_lower()
	var is_red = (s_lower in ["heart", "diamond", "red", "white", "co", "ro", "do", "trang"])
	var suit_name = "Đỏ"
	if s_lower in ["heart", "co", "do", "red"]:
		suit_name = "Đỏ"
	elif s_lower in ["diamond", "ro", "trang", "white"]:
		suit_name = "Trắng"
	elif s_lower in ["club", "chuon", "vang", "yellow"]:
		suit_name = "Vàng"
	elif s_lower in ["spade", "bich", "den", "black"]:
		suit_name = "Đen"
	var card_tag = "%s %s" % [rank_str, suit_name]

	# 4. Hiển thị lá bài phán xét ở trung tâm
	for child in showcase_card_slot.get_children():
		child.queue_free()

	var card_instance = CardUIScene.instantiate()
	showcase_card_slot.add_child(card_instance)
	card_instance.setup_card_data("judge_" + card_name, card_name, rank_str, suit_str, 0, _get_tutorial_card_description(card_name, "Lá bài được lật để phán xét"))
	if card_instance.click_button:
		card_instance.click_button.mouse_filter = Control.MOUSE_FILTER_IGNORE

	# 4.1. Tiêu đề phán xét phía trên lá bài
	var title_panel = PanelContainer.new()
	title_panel.name = "JudgementTitlePanel"
	var title_style = StyleBoxFlat.new()
	title_style.bg_color = Color(0.04, 0.07, 0.14, 0.95)
	title_style.border_color = Color(1.0, 0.85, 0.3, 1.0)
	title_style.set_border_width_all(2)
	title_style.set_corner_radius_all(6)
	title_style.content_margin_left = 12
	title_style.content_margin_right = 12
	title_style.content_margin_top = 4
	title_style.content_margin_bottom = 4
	title_panel.add_theme_stylebox_override("panel", title_style)
	title_panel.position = Vector2(-61, -38)
	title_panel.size = Vector2(240, 28)

	var title_lbl = Label.new()
	title_lbl.text = "🛡️ PHÁN XÉT KHIÊN MÂY BỆN"
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0))
	title_lbl.add_theme_font_size_override("font_size", 12)
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	title_panel.add_child(title_lbl)
	card_instance.add_child(title_panel)

	# 4.2. Huy hiệu TICK / X ở giữa lá bài
	var badge_panel = Control.new()
	badge_panel.name = "JudgementBadgePanel"
	var badge_bg = Panel.new()
	var badge_style = StyleBoxFlat.new()
	badge_style.bg_color = Color(0.04, 0.06, 0.12, 0.88)
	badge_style.border_color = Color(0.2, 1.0, 0.35, 1.0) if is_red else Color(1.0, 0.25, 0.25, 1.0)
	badge_style.set_border_width_all(3)
	badge_style.set_corner_radius_all(38)
	badge_bg.add_theme_stylebox_override("panel", badge_style)
	badge_bg.size = Vector2(76, 76)
	badge_panel.add_child(badge_bg)

	badge_panel.custom_minimum_size = Vector2(76, 76)
	badge_panel.position = Vector2(21, 46)
	badge_panel.size = Vector2(76, 76)

	if is_red:
		# Vẽ dấu TICK ✔ chuẩn xác bằng Line2D màu xanh neon rực rỡ
		var tick_line = Line2D.new()
		tick_line.width = 7.0
		tick_line.default_color = Color(0.2, 1.0, 0.35, 1.0)
		tick_line.joint_mode = Line2D.LINE_JOINT_ROUND
		tick_line.begin_cap_mode = Line2D.LINE_CAP_ROUND
		tick_line.end_cap_mode = Line2D.LINE_CAP_ROUND
		tick_line.antialiased = true
		tick_line.points = PackedVector2Array([
			Vector2(20, 39),
			Vector2(33, 53),
			Vector2(58, 23)
		])
		badge_panel.add_child(tick_line)
	else:
		# Vẽ dấu X ✖ bằng 2 Line2D màu đỏ tươi
		var x_line1 = Line2D.new()
		x_line1.width = 7.0
		x_line1.default_color = Color(1.0, 0.25, 0.25, 1.0)
		x_line1.begin_cap_mode = Line2D.LINE_CAP_ROUND
		x_line1.end_cap_mode = Line2D.LINE_CAP_ROUND
		x_line1.antialiased = true
		x_line1.points = PackedVector2Array([Vector2(24, 24), Vector2(52, 52)])

		var x_line2 = Line2D.new()
		x_line2.width = 7.0
		x_line2.default_color = Color(1.0, 0.25, 0.25, 1.0)
		x_line2.begin_cap_mode = Line2D.LINE_CAP_ROUND
		x_line2.end_cap_mode = Line2D.LINE_CAP_ROUND
		x_line2.antialiased = true
		x_line2.points = PackedVector2Array([Vector2(52, 24), Vector2(24, 52)])

		badge_panel.add_child(x_line1)
		badge_panel.add_child(x_line2)

	card_instance.add_child(badge_panel)

	# 4.3. Biển hiệu kết quả phía dưới lá bài
	if is_red:
		showcase_label.text = "✔ PHÁN XÉT THÀNH CÔNG (%s) → TỰ ĐỘNG ĐỠ!" % card_tag
		showcase_label.add_theme_color_override("font_color", Color(0.35, 1.0, 0.45, 1.0))
	else:
		showcase_label.text = "✖ PHÁN XÉT THẤT BẠI (%s) → CẦN DÙNG ĐỠ!" % card_tag
		showcase_label.add_theme_color_override("font_color", Color(1.0, 0.45, 0.45, 1.0))

	# 4.4. Hiệu ứng Scale Pop phóng to nhẹ nhàng (1.15x)
	center_showcase.visible = true
	center_showcase.modulate.a = 1.0
	center_showcase.scale = Vector2(0.7, 0.7)
	var tw = create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_property(center_showcase, "scale", Vector2(1.15, 1.15), 0.25)

	# 5. Phát âm thanh kết quả & Ghi Log
	if is_red:
		AudioManager.play_parry()
		_add_log("🛡️ [KHIÊN MÂY BỆN - THÀNH CÔNG ✔]: Lá phán xét [%s] là bài Đỏ/Trắng. %s tự động ĐỠ thành công!" % [card_tag, defender_name])
		desc_text.text = "🛡️ ✔ Phán xét thành công (Bài %s)! %s tự động hóa giải đòn Trảm!" % [card_tag, defender_name]
	else:
		AudioManager.play_damage()
		_add_log("🛡️ [Khiên Mây Bện - Thất Bại ✖]: Lá phán xét [%s] là bài Vàng/Đen. Phán xét thất bại, tiếp tục phòng thủ." % card_tag)
		desc_text.text = "🛡️ ✖ Phán xét thất bại (Bài %s)! %s cần dùng Đỡ trên tay để né đòn." % [card_tag, defender_name]

	# Chờ người chơi chiêm ngưỡng kết quả phán xét
	await get_tree().create_timer(2.0).timeout

	# Thu nhỏ & ẩn showcase
	var close_tw = create_tween()
	close_tw.tween_property(center_showcase, "modulate:a", 0.0, 0.3)
	close_tw.parallel().tween_property(center_showcase, "scale", Vector2(0.9, 0.9), 0.3)
	await close_tw.finished
	center_showcase.visible = false
	center_showcase.scale = Vector2(1.0, 1.0)
	center_showcase.modulate.a = 1.0

	return is_red

func _animate_card_play_to_center(card_node: Control) -> void:
	if is_instance_valid(card_node):
		card_node.queue_free()

func _play_slash_effect(target_center: Vector2) -> void:
	var slash_line = Line2D.new()
	slash_line.width = 16.0
	slash_line.default_color = Color(1.8, 1.6, 0.7, 1.0)
	slash_line.points = PackedVector2Array([
		target_center + Vector2(-95, -110),
		target_center + Vector2(95, 110)
	])
	slash_line.z_index = 60
	add_child(slash_line)

	var tw = create_tween()
	tw.tween_property(slash_line, "width", 26.0, 0.06)
	tw.parallel().tween_property(slash_line, "default_color", Color(2.5, 0.5, 0.4, 0.95), 0.1)
	tw.chain().tween_property(slash_line, "width", 0.0, 0.1)
	tw.chain().tween_callback(slash_line.queue_free)

func _on_claim_reward_clicked() -> void:
	claim_reward_btn.release_focus()
	if AuthManager and AuthManager.is_logged_in:
		AuthManager.set_onboarding_done()
	get_tree().change_scene_to_file("res://scenes/home.tscn")
