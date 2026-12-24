extends Control

const VietnameseSearch = preload("res://scripts/ui/vietnamese_search.gd")
const HeroLevelBadge = preload("res://scripts/ui/hero_level_badge.gd")

# Theme Palette: Imperial Dark Lacquer & Royal Gold
const COLOR_WHITE_BASE = Color(0.075, 0.18, 0.14, 0.96) # Jade lacquer base
const COLOR_WHITE_HOVER = Color(0.16, 0.30, 0.21, 0.98)
const COLOR_WHITE_PRESSED = Color(0.04, 0.12, 0.09, 0.98)

const COLOR_GOLD_PRIMARY = Color(0.92, 0.75, 0.26, 1.0)
const COLOR_GOLD_ACCENT = Color(1.0, 0.88, 0.38, 1.0)
const COLOR_GOLD_BORDER = Color(0.85, 0.68, 0.22, 0.85)
const COLOR_GOLD_DARK = Color(0.60, 0.44, 0.10, 1.0)

const COLOR_TEXT_DARK = Color(0.98, 0.95, 0.88, 1.0) # Crisp golden-white text
const COLOR_TEXT_MUTED = Color(0.78, 0.74, 0.66, 1.0)
const COLOR_TEXT_GOLD = Color(0.96, 0.82, 0.32, 1.0)

const COLOR_SHADOW = Color(0.0, 0.0, 0.0, 0.45)
const COLOR_SHADOW_DEEP = Color(0.0, 0.0, 0.0, 0.65)

var bg_rect: TextureRect
var dark_overlay: ColorRect
var embers_layer: Control

# Header Controls
var player_name_label: Label
var level_badge_label: Label
var rank_label: Label
var exp_bar: ProgressBar
var exp_text_label: Label
var silver_label: Label
var gold_label: Label

# Modal Controls
var modal_overlay: ColorRect
var modal_panel: PanelContainer
var modal_title_label: Label
var modal_scroll: ScrollContainer
var modal_content_container: VBoxContainer
var _modal_preferred_size := Vector2.ZERO
var _modal_open_seq: int = 0
var _modal_tween: Tween = null
var mail_badge: Control = null
var checkin_btn_ref: Button = null

# Player State
var current_silver: int = 5000
var current_gold: int = 0
var current_hero_tickets: int = 0
var current_skin_tickets: int = 0
var current_rp: int = 1200
var current_military_points: int = 350
var ticket_label: Label = null
var _fullscreen_than_dien_panel: Control = null
var _gacha_reveal_layer: Control = null
var _than_dien_selected_hero_id: int = 3
var _leaderboard_current_tab: int = 0
var _leaderboard_cached_players: Array = []
var _leaderboard_is_loading: bool = false
var _inventory_current_tab: int = 0
var _inventory_selected_item_id: String = "hero_ticket"

# Matchmaking 2v2 State
var is_matchmaking_active: bool = false
var mm_is_cancelled: bool = false
var mm_active_room_id: String = ""
var mm_is_host: bool = false
var mm_current_room: Dictionary = {}
var mm_session_user_id: String = ""
var mm_search_started_at_ms: int = 0

# Embers particle pool
var ember_particles: Array = []
var levelup_overlay: Control = null
var _fullscreen_heroes_panel: Control = null
var _hero_detail_overlay: Control = null
var _heroes_gallery_scroll: ScrollContainer = null
var _heroes_swipe_active: bool = false
var _heroes_swipe_last_y: float = 0.0
var _scroll_gesture := preload("res://scripts/ui/scroll_gesture.gd").new()

# Hero Stage & Tactical Command Controls
var hero_stage_container: Control = null
var hero_sprite: TextureRect = null
var hero_dialogue_bubble: PanelContainer = null
var hero_dialogue_label: Label = null
var _hero_dialogue_tween: Tween = null
var _last_hero_quote_idx: int = -1
var season_nav: Button
var current_selected_mode: String = "2v2" # "2v2", "dynasty_5", "dynasty_8"
var mode_selector_btn: Button = null
var mode_drawer_panel: PanelContainer = null
var mode_title_lbl: Label = null
var tutorial_mode_btn: Button = null
var battle_cta_btn: Button = null
var quest_nav_btn: Button = null
var friend_nav_btn: Button = null
var _social_friends: Array = []
var _social_incoming: Array = []
var _social_search_results: Array = []
var _last_friend_search_query: String = ""
var _active_hero_id: int = 47
var _active_hero_slug: String = "ly_thuong_kiet"
var _left_hero_cards_container: VBoxContainer = null
var _left_hero_page: int = 0
var _left_hero_count_lbl: Label = null
var _quest_badge_dot: Control = null
var _checkin_nav_btn: Button = null
var _checkin_badge_dot: Control = null
var _custom_room_nav_btn: Button = null
var _custom_room_create_mode: String = "2v2"
var _custom_room_status_lbl: Label = null
var _custom_room_copy_feedback_lbl: Label = null
var _custom_room_code_input: LineEdit = null
var _active_custom_room: Dictionary = {}
var _party_match_code: String = ""
var _party_members_snapshot: Array = []
var _party_is_host: bool = false
var _party_host_uid: String = ""
var _battle_card_title_lbl: Label = null
var _top_avatar_rect: TextureRect = null

func _ready() -> void:
	AudioManager.play_bgm("bgm_court")
	anchors_preset = PRESET_FULL_RECT
	mouse_filter = MOUSE_FILTER_IGNORE
	_build_ui()
	_load_user_data()
	if AuthManager:
		AuthManager.profile_updated.connect(_load_user_data)
	if HeroDatabase and not HeroDatabase.skin_equipped.is_connected(_on_hero_skin_equipped):
		HeroDatabase.skin_equipped.connect(_on_hero_skin_equipped)
	if NetworkClient:
		if not NetworkClient.social_list_updated.is_connected(_on_social_list_updated):
			NetworkClient.social_list_updated.connect(_on_social_list_updated)
		if not NetworkClient.social_search_completed.is_connected(_on_social_search_completed):
			NetworkClient.social_search_completed.connect(_on_social_search_completed)
		if not NetworkClient.social_error.is_connected(_on_social_error):
			NetworkClient.social_error.connect(_on_social_error)
		if not NetworkClient.connection_established.is_connected(_on_social_connection_established):
			NetworkClient.connection_established.connect(_on_social_connection_established)
		if NetworkClient.has_signal("custom_room_updated") and not NetworkClient.custom_room_updated.is_connected(_on_custom_room_updated):
			NetworkClient.custom_room_updated.connect(_on_custom_room_updated)
		if NetworkClient.has_signal("custom_room_error") and not NetworkClient.custom_room_error.is_connected(_on_custom_room_error):
			NetworkClient.custom_room_error.connect(_on_custom_room_error)
		if NetworkClient.has_signal("custom_room_closed") and not NetworkClient.custom_room_closed.is_connected(_on_custom_room_closed):
			NetworkClient.custom_room_closed.connect(_on_custom_room_closed)
		if NetworkClient.has_signal("custom_room_started") and not NetworkClient.custom_room_started.is_connected(_on_custom_room_started):
			NetworkClient.custom_room_started.connect(_on_custom_room_started)
		if NetworkClient.has_signal("custom_room_matchmaking") and not NetworkClient.custom_room_matchmaking.is_connected(_on_custom_room_matchmaking):
			NetworkClient.custom_room_matchmaking.connect(_on_custom_room_matchmaking)
		if NetworkClient.has_signal("custom_room_party_redirect") and not NetworkClient.custom_room_party_redirect.is_connected(_on_custom_room_party_redirect):
			NetworkClient.custom_room_party_redirect.connect(_on_custom_room_party_redirect)
		if NetworkClient.is_connected_to_server:
			_on_social_connection_established()
	if DailyQuestSystem:
		if DailyQuestSystem.has_signal("quests_updated") and not DailyQuestSystem.quests_updated.is_connected(_update_quest_nav_indicator):
			DailyQuestSystem.quests_updated.connect(_update_quest_nav_indicator)
		if DailyQuestSystem.has_method("ensure_today_quests"):
			DailyQuestSystem.ensure_today_quests()
	_update_quest_nav_indicator()
	_start_ambient_effects()

	# Check for automated screenshot argument
	var args = OS.get_cmdline_user_args()
	if args.is_empty():
		args = OS.get_cmdline_args()
	if "--screenshot" in args:
		_run_automated_screenshot(false)
	elif "--screenshot-modal" in args:
		_run_automated_screenshot(true)
	elif "--screenshot-levelup" in args:
		_run_automated_screenshot_levelup()
	elif "--screenshot-exp" in args:
		_run_automated_screenshot_exp()
	elif "--screenshot-matchmaking" in args:
		_run_automated_screenshot_matchmaking()
	elif "--screenshot-matchmaking-filled" in args:
		_run_automated_screenshot_matchmaking_filled()
	elif "--screenshot-profile" in args:
		_run_automated_screenshot_profile()
	elif "--screenshot-quests" in args:
		_run_automated_screenshot_quests()
	elif "--screenshot-inventory" in args:
		_run_automated_screenshot_inventory()
	else:
		var returning_mode := NetworkClient.return_battle_mode
		var play_next := NetworkClient.queue_next_match
		NetworkClient.return_battle_mode = ""
		NetworkClient.queue_next_match = false
		if returning_mode in ["2v2", "dynasty_5", "dynasty_8", "brawl_weekly", "boss_coop"]:
			var titles := {"2v2": "Đấu Trường 2v2", "dynasty_5": "Vương Triều 5 người", "dynasty_8": "Vương Triều 8 người", "brawl_weekly":"Loạn Đấu Tuần","boss_coop":"Hộ Quốc Công Boss"}
			_set_home_mode(returning_mode, titles[returning_mode] + " ▾")
		if play_next and returning_mode in ["2v2", "dynasty_5", "dynasty_8", "brawl_weekly","boss_coop"] and not NetworkClient.has_active_match():
			_check_pending_exp_gain(_start_2v2_matchmaking.bind(returning_mode))
		else:
			_check_pending_exp_gain()
			_check_active_match_reconnect()

func _build_ui() -> void:
	# 1. Background
	bg_rect = TextureRect.new()
	bg_rect.name = "Background"
	bg_rect.set_anchors_preset(PRESET_FULL_RECT)
	bg_rect.custom_minimum_size = Vector2(1280, 720)
	bg_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var bg_tex = load("res://assets/ui/estate_landscape.svg")
	if bg_tex == null:
		bg_tex = load("res://assets/ui/login_background.png")
	bg_rect.texture = bg_tex
	bg_rect.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(bg_rect)

	# 2. Dark Overlay for high contrast & atmosphere
	dark_overlay = ColorRect.new()
	dark_overlay.name = "DarkOverlay"
	dark_overlay.set_anchors_preset(PRESET_FULL_RECT)
	dark_overlay.color = Color(0.015, 0.06, 0.035, 0.12)
	dark_overlay.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(dark_overlay)

	# 3. Embers layer
	embers_layer = Control.new()
	embers_layer.anchors_preset = PRESET_FULL_RECT
	embers_layer.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(embers_layer)

	# 4. Center: Standing Hero Stage
	_build_hero_center_stage()

	# 5. Left: Character Selection Column
	_build_left_character_column()

	# 6. Right: Tactical Deck ("Tìm trận" & 2x2 Feature Grid)
	_build_right_action_deck()

	# 7. Top Header Bar
	_build_top_header()

	# 8. Modal Overlay Layer
	var chat = preload("res://scenes/components/chat_panel.gd").new()
	chat.channel = "lobby"
	chat.player_profile_requested.connect(func(p_data: Dictionary):
		_show_player_profile(p_data)
	)
	add_child(chat)
	_build_modal_layer()
	
	# 9. Disclaimer Watermark Banner (Thử nghiệm nội bộ / Phi thương mại)
	var disclaimer_lbl = Label.new()
	disclaimer_lbl.name = "DisclaimerNotice"
	disclaimer_lbl.text = "⚖️ Game Thử nghiệm nội bộ • Phi thương mại"
	disclaimer_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	disclaimer_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	disclaimer_lbl.set_anchors_preset(PRESET_BOTTOM_WIDE)
	disclaimer_lbl.offset_top = -24
	disclaimer_lbl.offset_bottom = -6
	disclaimer_lbl.add_theme_font_size_override("font_size", 11)
	disclaimer_lbl.add_theme_color_override("font_color", Color(0.85, 0.80, 0.70, 0.65))
	disclaimer_lbl.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.9))
	disclaimer_lbl.add_theme_constant_override("shadow_offset_y", 1)
	disclaimer_lbl.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(disclaimer_lbl)

func _build_top_header() -> void:
	var header_panel = Panel.new()
	header_panel.custom_minimum_size = Vector2(1280, 50)
	header_panel.set_anchors_preset(PRESET_TOP_WIDE)
	header_panel.offset_bottom = 50

	var header_style = StyleBoxFlat.new()
	header_style.bg_color = Color(0.035, 0.12, 0.085, 0.9)
	header_style.border_width_bottom = 1
	header_style.border_color = Color(0.2, 0.3, 0.5, 0.3)
	header_panel.add_theme_stylebox_override("panel", header_style)
	add_child(header_panel)

	var header_hbox = HBoxContainer.new()
	header_hbox.set_anchors_preset(PRESET_FULL_RECT)
	header_hbox.offset_left = 16
	header_hbox.offset_right = -16
	header_hbox.offset_top = 6
	header_hbox.offset_bottom = -6
	header_hbox.add_theme_constant_override("separation", 10)
	header_panel.add_child(header_hbox)

	# 1. Game Logo ("ĐẠI VIỆT CHIẾN") + Disclaimer tag
	var logo_panel = PanelContainer.new()
	logo_panel.custom_minimum_size = Vector2(176, 36)
	var lp_style = StyleBoxFlat.new()
	lp_style.bg_color = Color("#16392ff2")
	lp_style.border_width_left = 1
	lp_style.border_width_top = 1
	lp_style.border_width_right = 1
	lp_style.border_width_bottom = 1
	lp_style.border_color = Color("#947749")
	lp_style.corner_radius_top_left = 12
	lp_style.corner_radius_top_right = 12
	lp_style.corner_radius_bottom_right = 12
	lp_style.corner_radius_bottom_left = 12
	lp_style.shadow_color = Color("#20161255")
	lp_style.shadow_size = 8
	logo_panel.add_theme_stylebox_override("panel", lp_style)

	var logo_vbox = VBoxContainer.new()
	logo_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	logo_vbox.add_theme_constant_override("separation", 1)

	var logo_lbl = Label.new()
	logo_lbl.text = "👑 ĐẠI VIỆT CHIẾN"
	logo_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	logo_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	logo_lbl.add_theme_font_size_override("font_size", 13)
	logo_lbl.add_theme_color_override("font_color", Color(1.0, 0.9, 0.45, 1.0))
	logo_vbox.add_child(logo_lbl)

	logo_panel.add_child(logo_vbox)
	header_hbox.add_child(logo_panel)

	# 2. Profile Capsule Pill
	var profile_btn = Button.new()
	profile_btn.custom_minimum_size = Vector2(268, 36)
	_style_glass_action_button(profile_btn, 18, Color(0.65, 0.57, 0.32, 0.75))
	profile_btn.pressed.connect(_on_profile_clicked)

	var p_hbox = HBoxContainer.new()
	p_hbox.set_anchors_preset(PRESET_FULL_RECT)
	p_hbox.offset_left = 4
	p_hbox.offset_right = -10
	p_hbox.offset_top = 3
	p_hbox.offset_bottom = -3
	p_hbox.add_theme_constant_override("separation", 8)
	p_hbox.mouse_filter = MOUSE_FILTER_IGNORE
	profile_btn.add_child(p_hbox)

	# Circular Avatar
	var avatar_frame = PanelContainer.new()
	avatar_frame.custom_minimum_size = Vector2(30, 30)
	var af_style = StyleBoxFlat.new()
	af_style.bg_color = Color(0.08, 0.20, 0.14, 1.0)
	af_style.border_width_left = 1.5
	af_style.border_width_top = 1.5
	af_style.border_width_right = 1.5
	af_style.border_width_bottom = 1.5
	af_style.border_color = Color(0.94, 0.78, 0.43, 0.9)
	af_style.corner_radius_top_left = 15
	af_style.corner_radius_top_right = 15
	af_style.corner_radius_bottom_right = 15
	af_style.corner_radius_bottom_left = 15
	avatar_frame.add_theme_stylebox_override("panel", af_style)
	avatar_frame.clip_children = Control.CLIP_CHILDREN_ONLY

	_top_avatar_rect = TextureRect.new()
	_top_avatar_rect.set_anchors_preset(PRESET_FULL_RECT)
	_top_avatar_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_top_avatar_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var av_tex = load("res://assets/ui/ly_thuong_kiet.png")
	if av_tex: _top_avatar_rect.texture = av_tex
	avatar_frame.add_child(_top_avatar_rect)
	var wave := TextureRect.new()
	wave.name = "WaveFrame"
	wave.texture = preload("res://assets/ui/avatar_frame_bach_dang.png")
	wave.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	wave.mouse_filter = MOUSE_FILTER_IGNORE
	_top_avatar_rect.add_child(wave)
	wave.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	wave.visible = AuthManager.equipped_avatar_frame == "avatar_frame_bach_dang"
	p_hbox.add_child(avatar_frame)

	# Name + Level & EXP VBox
	var p_vbox = VBoxContainer.new()
	p_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
	p_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	p_vbox.add_theme_constant_override("separation", 1)
	p_vbox.mouse_filter = MOUSE_FILTER_IGNORE

	player_name_label = Label.new()
	player_name_label.text = "Người Chơi"
	player_name_label.add_theme_font_size_override("font_size", 12)
	player_name_label.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
	player_name_label.mouse_filter = MOUSE_FILTER_IGNORE
	p_vbox.add_child(player_name_label)

	var exp_row = HBoxContainer.new()
	exp_row.add_theme_constant_override("separation", 5)
	exp_row.mouse_filter = MOUSE_FILTER_IGNORE

	level_badge_label = Label.new()
	level_badge_label.text = "Lv.1"
	level_badge_label.add_theme_font_size_override("font_size", 10)
	level_badge_label.add_theme_color_override("font_color", Color(0.2, 0.85, 1.0, 1.0))
	level_badge_label.mouse_filter = MOUSE_FILTER_IGNORE
	exp_row.add_child(level_badge_label)

	exp_bar = ProgressBar.new()
	exp_bar.custom_minimum_size = Vector2(76, 6)
	exp_bar.size_flags_vertical = SIZE_SHRINK_CENTER
	exp_bar.value = 0
	exp_bar.show_percentage = false
	var exp_bg = StyleBoxFlat.new()
	exp_bg.bg_color = Color(0.06, 0.16, 0.12, 1.0)
	exp_bg.corner_radius_top_left = 3
	exp_bg.corner_radius_top_right = 3
	exp_bg.corner_radius_bottom_right = 3
	exp_bg.corner_radius_bottom_left = 3
	var exp_fill = StyleBoxFlat.new()
	exp_fill.bg_color = Color(0.57, 0.73, 0.38, 1.0)
	exp_fill.corner_radius_top_left = 3
	exp_fill.corner_radius_top_right = 3
	exp_fill.corner_radius_bottom_right = 3
	exp_fill.corner_radius_bottom_left = 3
	exp_bar.add_theme_stylebox_override("background", exp_bg)
	exp_bar.add_theme_stylebox_override("fill", exp_fill)
	exp_bar.mouse_filter = MOUSE_FILTER_IGNORE
	exp_row.add_child(exp_bar)

	exp_text_label = Label.new()
	exp_text_label.text = "0/20 EXP"
	exp_text_label.add_theme_font_size_override("font_size", 9)
	exp_text_label.add_theme_color_override("font_color", Color(0.65, 0.72, 0.85, 0.8))
	exp_text_label.mouse_filter = MOUSE_FILTER_IGNORE
	exp_row.add_child(exp_text_label)

	p_vbox.add_child(exp_row)
	p_hbox.add_child(p_vbox)
	header_hbox.add_child(profile_btn)

	# Center Spacer
	var center_spacer = Control.new()
	center_spacer.size_flags_horizontal = SIZE_EXPAND_FILL
	header_hbox.add_child(center_spacer)

	# 3. Currencies & Quick Action Icons
	# Silver Capsule
	var silver_btn = Button.new()
	silver_btn.custom_minimum_size = Vector2(108, 34)
	silver_btn.tooltip_text = "🪙 Bạc: %s" % _format_number(current_silver)
	_style_glass_action_button(silver_btn, 17, Color(0.65, 0.57, 0.32, 0.7))
	silver_btn.pressed.connect(func(): _show_modal("TRÂN BẢO CÁC", _build_shop_content()))

	var s_hbox = HBoxContainer.new()
	s_hbox.set_anchors_preset(PRESET_FULL_RECT)
	s_hbox.offset_left = 8
	s_hbox.offset_right = -8
	s_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	s_hbox.add_theme_constant_override("separation", 5)
	s_hbox.mouse_filter = MOUSE_FILTER_IGNORE

	var s_icon = TextureRect.new()
	s_icon.custom_minimum_size = Vector2(16, 16)
	s_icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	s_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var s_tex = load("res://assets/ui/icon_silver.png")
	if s_tex: s_icon.texture = s_tex
	s_hbox.add_child(s_icon)

	silver_label = Label.new()
	silver_label.text = _format_number(current_silver)
	silver_label.add_theme_font_size_override("font_size", 12)
	silver_label.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
	s_hbox.add_child(silver_label)

	var s_plus = Label.new()
	s_plus.text = "＋"
	s_plus.add_theme_font_size_override("font_size", 12)
	s_plus.add_theme_color_override("font_color", Color(0.2, 0.85, 1.0, 1.0))
	s_hbox.add_child(s_plus)

	silver_btn.add_child(s_hbox)
	header_hbox.add_child(silver_btn)

	# Diamond Capsule
	var gold_btn = Button.new()
	gold_btn.custom_minimum_size = Vector2(100, 34)
	gold_btn.tooltip_text = "💎 Kim Cương: %s" % _format_number(current_gold)
	_style_glass_action_button(gold_btn, 17, Color(0.65, 0.57, 0.32, 0.7))
	gold_btn.pressed.connect(func(): _show_modal("TRÂN BẢO CÁC", _build_shop_content()))

	var g_hbox = HBoxContainer.new()
	g_hbox.set_anchors_preset(PRESET_FULL_RECT)
	g_hbox.offset_left = 8
	g_hbox.offset_right = -8
	g_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	g_hbox.add_theme_constant_override("separation", 5)
	g_hbox.mouse_filter = MOUSE_FILTER_IGNORE

	var g_icon = TextureRect.new()
	g_icon.custom_minimum_size = Vector2(16, 16)
	g_icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	g_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var g_tex = load("res://assets/ui/icon_diamond.png")
	if g_tex: g_icon.texture = g_tex
	g_hbox.add_child(g_icon)

	gold_label = Label.new()
	gold_label.text = _format_number(current_gold)
	gold_label.add_theme_font_size_override("font_size", 12)
	gold_label.add_theme_color_override("font_color", Color(0.2, 0.85, 1.0, 1.0))
	g_hbox.add_child(gold_label)

	var g_plus = Label.new()
	g_plus.text = "＋"
	g_plus.add_theme_font_size_override("font_size", 12)
	g_plus.add_theme_color_override("font_color", Color(0.2, 0.85, 1.0, 1.0))
	g_hbox.add_child(g_plus)

	gold_btn.add_child(g_hbox)
	header_hbox.add_child(gold_btn)

	# Friends Button (🤝)
	var friend_btn = Button.new()
	friend_btn.custom_minimum_size = Vector2(34, 34)
	friend_btn.text = "🤝"
	_style_round_icon_button(friend_btn, 12)
	friend_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_show_friends_modal()
	)
	friend_nav_btn = friend_btn
	header_hbox.add_child(friend_btn)

	# Mail Button (✉️) with red dot badge
	var mail_btn = Button.new()
	mail_btn.custom_minimum_size = Vector2(34, 34)
	mail_btn.text = "✉️"
	_style_round_icon_button(mail_btn, 12)
	mail_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_open_mailbox_modal()
	)

	mail_badge = PanelContainer.new()
	mail_badge.custom_minimum_size = Vector2(8, 8)
	mail_badge.position = Vector2(22, 3)
	var m_dot_sb = StyleBoxFlat.new()
	m_dot_sb.bg_color = Color(1.0, 0.2, 0.2, 1.0)
	m_dot_sb.corner_radius_top_left = 4
	m_dot_sb.corner_radius_top_right = 4
	m_dot_sb.corner_radius_bottom_right = 4
	m_dot_sb.corner_radius_bottom_left = 4
	mail_badge.add_theme_stylebox_override("panel", m_dot_sb)
	mail_badge.mouse_filter = MOUSE_FILTER_IGNORE
	mail_btn.add_child(mail_badge)

	header_hbox.add_child(mail_btn)

	# Settings Button (⚙️)
	var settings_btn = Button.new()
	settings_btn.custom_minimum_size = Vector2(34, 34)
	settings_btn.text = "⚙️"
	_style_round_icon_button(settings_btn, 12)
	settings_btn.pressed.connect(func(): _show_modal("THIẾT LẬP CHIẾN TRƯỜNG", _build_settings_content()))
	header_hbox.add_child(settings_btn)

func _make_svg_icon_rect(icon_path: String, icon_size: Vector2) -> TextureRect:
	var tr := TextureRect.new()
	tr.custom_minimum_size = icon_size
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tr.mouse_filter = MOUSE_FILTER_IGNORE
	if ResourceLoader.exists(icon_path):
		tr.texture = load(icon_path)
	return tr

func _make_neon_left_button(label_text: String, icon_path: String, border_col: Color, callback: Callable) -> Button:
	var btn := Button.new()
	btn.custom_minimum_size = Vector2(142, 38)
	_style_glass_action_button(btn, 11, Color(0.76, 0.65, 0.36, border_col.a))
	var row := HBoxContainer.new()
	row.set_anchors_preset(PRESET_FULL_RECT)
	row.offset_left = 10
	row.offset_right = -10
	row.alignment = BoxContainer.ALIGNMENT_BEGIN
	row.add_theme_constant_override("separation", 8)
	row.mouse_filter = MOUSE_FILTER_IGNORE
	row.add_child(_make_svg_icon_rect(icon_path, Vector2(18, 18)))
	var lbl := Label.new()
	lbl.text = label_text
	lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lbl.add_theme_font_size_override("font_size", 11)
	lbl.add_theme_color_override("font_color", Color(0.96, 0.97, 1.0, 1.0))
	lbl.mouse_filter = MOUSE_FILTER_IGNORE
	row.add_child(lbl)
	btn.add_child(row)
	btn.pressed.connect(func():
		AudioManager.play_card_select()
		callback.call()
	)
	return btn

func _build_hero_center_stage() -> void:
	var stage := Control.new()
	stage.name = "HeroCenterStage"
	stage.position = Vector2(290, 56)
	stage.size = Vector2(515, 616)
	stage.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(stage)

	# Vành đồng sau chân dung.
	var aura_panel := Panel.new()
	aura_panel.position = Vector2(62, 92)
	aura_panel.size = Vector2(390, 390)
	aura_panel.mouse_filter = MOUSE_FILTER_IGNORE
	var aura_sb := StyleBoxFlat.new()
	aura_sb.bg_color = Color("#382a1d30")
	aura_sb.border_color = Color("#bb935c52")
	aura_sb.set_border_width_all(2)
	aura_sb.set_corner_radius_all(195)
	aura_sb.shadow_color = Color("#422c1d38")
	aura_sb.shadow_size = 34
	aura_panel.add_theme_stylebox_override("panel", aura_sb)
	stage.add_child(aura_panel)

	var inner_ring := Panel.new()
	inner_ring.position = Vector2(94, 124)
	inner_ring.size = Vector2(326, 326)
	inner_ring.mouse_filter = MOUSE_FILTER_IGNORE
	var ir_sb := StyleBoxFlat.new()
	ir_sb.bg_color = Color.TRANSPARENT
	ir_sb.border_color = Color("#bd9d672e")
	ir_sb.set_border_width_all(1)
	ir_sb.set_corner_radius_all(163)
	inner_ring.add_theme_stylebox_override("panel", ir_sb)
	stage.add_child(inner_ring)

	# Standing Hero Portrait
	hero_sprite = TextureRect.new()
	hero_sprite.name = "HeroStagePortrait"
	hero_sprite.position = Vector2(68, 56)
	hero_sprite.size = Vector2(380, 448)
	hero_sprite.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	hero_sprite.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	hero_sprite.pivot_offset = Vector2(190, 224)
	hero_sprite.mouse_filter = MOUSE_FILTER_IGNORE
	stage.add_child(hero_sprite)

	# Subtle Neon Pedestal Shadow + Breathing Float Animation
	var float_tw := hero_sprite.create_tween().set_loops()
	float_tw.tween_property(hero_sprite, "position:y", 48.0, 2.2).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	float_tw.tween_property(hero_sprite, "position:y", 56.0, 2.2).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)

	# Clickable hitbox over Hero Stage -> quote/voice reaction
	var tap_btn := Button.new()
	tap_btn.position = Vector2(95, 72)
	tap_btn.size = Vector2(325, 420)
	_style_transparent_button(tap_btn)
	tap_btn.accessibility_name = "Nghe thoại Danh Tướng"
	tap_btn.pressed.connect(_trigger_hero_interaction)
	stage.add_child(tap_btn)

	# Speech Dialogue Bubble
	hero_dialogue_bubble = PanelContainer.new()
	hero_dialogue_bubble.position = Vector2(276, 56)
	hero_dialogue_bubble.custom_minimum_size = Vector2(216, 48)
	hero_dialogue_bubble.visible = false
	hero_dialogue_bubble.z_index = 12
	hero_dialogue_bubble.mouse_filter = MOUSE_FILTER_IGNORE
	var db_sb := StyleBoxFlat.new()
	db_sb.bg_color = Color(0.055, 0.15, 0.115, 0.97)
	db_sb.border_color = Color(0.20, 0.88, 1.0, 0.92)
	db_sb.set_border_width_all(2)
	db_sb.set_corner_radius_all(10)
	db_sb.content_margin_left = 10
	db_sb.content_margin_right = 10
	db_sb.content_margin_top = 6
	db_sb.content_margin_bottom = 6
	db_sb.shadow_color = Color(0.15, 0.85, 1.0, 0.35)
	db_sb.shadow_size = 10
	hero_dialogue_bubble.add_theme_stylebox_override("panel", db_sb)
	stage.add_child(hero_dialogue_bubble)

	hero_dialogue_label = Label.new()
	hero_dialogue_label.custom_minimum_size = Vector2(196, 0)
	hero_dialogue_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hero_dialogue_label.add_theme_font_size_override("font_size", 11)
	hero_dialogue_label.add_theme_color_override("font_color", Color(0.95, 0.98, 1.0, 1.0))
	hero_dialogue_bubble.add_child(hero_dialogue_label)

	var init_bg_id: int = AuthManager.current_profile_bg if AuthManager else 0
	_select_hero_by_id(init_bg_id if init_bg_id > 0 else 47)

func _build_left_character_column() -> void:
	var col = Control.new()
	col.anchors_preset = PRESET_FULL_RECT
	col.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(col)

	var left_box = VBoxContainer.new()
	left_box.position = Vector2(18, 66)
	left_box.custom_minimum_size = Vector2(142, 220)
	left_box.add_theme_constant_override("separation", 8)
	col.add_child(left_box)

	left_box.add_child(_make_neon_left_button("KHO TƯỚNG", "res://assets/ui/icons/icon_heroes.svg", Color(0.20, 0.85, 1.0, 0.92), _show_fullscreen_heroes))
	left_box.add_child(_make_neon_left_button("TÚI ĐỒ", "res://assets/ui/icons/icon_bag.svg", Color(1.0, 0.75, 0.25, 0.92), _open_inventory_modal))

	_checkin_nav_btn = _make_neon_left_button("ĐIỂM DANH", "res://assets/ui/icons/icon_event.svg", Color(0.32, 0.92, 0.64, 0.90), _show_monthly_checkin_modal)
	var ci_dot = PanelContainer.new()
	ci_dot.custom_minimum_size = Vector2(10, 10)
	ci_dot.position = Vector2(124, 6)
	var ci_sb = StyleBoxFlat.new()
	ci_sb.bg_color = Color(1.0, 0.2, 0.2, 1.0)
	ci_sb.set_corner_radius_all(5)
	ci_sb.shadow_color = Color(1.0, 0.2, 0.2, 0.7)
	ci_sb.shadow_size = 4
	ci_dot.add_theme_stylebox_override("panel", ci_sb)
	ci_dot.mouse_filter = MOUSE_FILTER_IGNORE
	_checkin_badge_dot = ci_dot
	_checkin_nav_btn.add_child(ci_dot)
	left_box.add_child(_checkin_nav_btn)

	_custom_room_nav_btn = _make_neon_left_button("PHÒNG ĐẤU", "res://assets/ui/icons/icon_match.svg", Color(1.0, 0.45, 0.78, 0.92), _open_custom_room_hub_modal)
	left_box.add_child(_custom_room_nav_btn)
	season_nav = _make_neon_left_button("CHIẾU CHỈ MÙA", "res://assets/ui/icons/icon_event.svg", Color("#efc77f"), _open_season)
	var season_dot := ci_dot.duplicate() as PanelContainer
	season_dot.name = "RewardDot"
	season_nav.add_child(season_dot)
	left_box.add_child(season_nav)

func _refresh_left_character_cards() -> void:
	pass

func _open_north_map() -> void:
	get_tree().change_scene_to_file("res://scenes/north_map.tscn")

func _on_left_hero_prev_page() -> void:
	pass

func _on_left_hero_next_page() -> void:
	pass

func _select_hero_by_id(hero_id: int) -> void:
	var target_id: int = hero_id if hero_id > 0 else 47
	var prev_id: int = _active_hero_id
	var slug: String = "ly_thuong_kiet"
	var avatar_path: String = "res://assets/ui/ly_thuong_kiet.png"
	if HeroDatabase:
		var hd: Dictionary = HeroDatabase.get_hero(target_id)
		if hd.is_empty() and target_id != 47:
			target_id = 47
			hd = HeroDatabase.get_hero(47)
		if not hd.is_empty():
			target_id = int(hd.get("id", target_id))
			slug = str(hd.get("slug", slug))
			avatar_path = str(hd.get("avatarPath", avatar_path))
	_active_hero_id = target_id
	_active_hero_slug = slug
	if prev_id != _active_hero_id:
		AudioManager.stop_lobby_quote()
		if is_instance_valid(hero_dialogue_bubble):
			hero_dialogue_bubble.hide()
		_last_hero_quote_idx = -1

	var hero_tex: Texture2D = null
	var eq_skin_id: String = HeroDatabase.get_equipped_skin_id(_active_hero_id) if HeroDatabase else "default"
	if HeroDatabase:
		hero_tex = HeroDatabase.get_skin_texture(_active_hero_id, eq_skin_id)
		if not hero_tex:
			hero_tex = HeroDatabase.get_avatar_texture(avatar_path, _active_hero_id)
	if not hero_tex:
		var trans_path = "res://assets/heroes_transparent/%s.png" % _active_hero_slug
		if ResourceLoader.exists(trans_path):
			hero_tex = load(trans_path)
		elif ResourceLoader.exists("res://assets/ui/%s.png" % _active_hero_slug):
			hero_tex = load("res://assets/ui/%s.png" % _active_hero_slug)

	if is_instance_valid(hero_sprite) and hero_tex:
		hero_sprite.texture = hero_tex

	if is_instance_valid(_top_avatar_rect):
		_top_avatar_rect.get_node("WaveFrame").visible = AuthManager.equipped_avatar_frame == "avatar_frame_bach_dang"
		if hero_tex:
			_top_avatar_rect.texture = hero_tex
		else:
			var av_path = "res://assets/ui/%s.png" % _active_hero_slug
			if ResourceLoader.exists(av_path):
				_top_avatar_rect.texture = load(av_path)

func _select_hero_by_slug(slug: String) -> void:
	var target_id: int = 47
	if HeroDatabase:
		for h in HeroDatabase.get_all_heroes():
			if str(h.get("slug", "")).to_lower() == slug.to_lower() or str(h.get("avatarPath", "")).get_file().get_basename().to_lower() == slug.to_lower():
				target_id = int(h.get("id", target_id))
				break
	_select_hero_by_id(target_id)

func _on_hero_skin_equipped(hero_id: int, _skin_id: String) -> void:
	if hero_id == _active_hero_id or hero_id == (AuthManager.current_profile_bg if AuthManager else 0):
		_select_hero_by_id(_active_hero_id)

func _build_right_action_deck() -> void:
	var deck = Control.new()
	deck.anchors_preset = PRESET_FULL_RECT
	deck.mouse_filter = MOUSE_FILTER_IGNORE
	add_child(deck)

	# Tìm trận.
	var battle_card = Panel.new()
	battle_card.position = Vector2(936, 66)
	battle_card.custom_minimum_size = Vector2(324, 122)
	battle_card.size = Vector2(324, 122)

	var bc_style = StyleBoxFlat.new()
	bc_style.bg_color = Color("#20503df4")
	bc_style.border_width_left = 2
	bc_style.border_width_top = 2
	bc_style.border_width_right = 2
	bc_style.border_width_bottom = 2
	bc_style.border_color = Color("#edc16e")
	bc_style.corner_radius_top_left = 16
	bc_style.corner_radius_top_right = 16
	bc_style.corner_radius_bottom_right = 16
	bc_style.corner_radius_bottom_left = 16
	bc_style.shadow_color = Color("#2c171489")
	bc_style.shadow_size = 12
	bc_style.shadow_offset = Vector2(0, 3)
	battle_card.add_theme_stylebox_override("panel", bc_style)
	deck.add_child(battle_card)

	battle_cta_btn = Button.new()
	battle_cta_btn.set_anchors_preset(PRESET_FULL_RECT)
	_style_transparent_button(battle_cta_btn)
	battle_cta_btn.pressed.connect(_on_battle_cta_pressed)
	battle_card.add_child(battle_cta_btn)

	var bc_hbox = HBoxContainer.new()
	bc_hbox.set_anchors_preset(PRESET_FULL_RECT)
	bc_hbox.offset_left = 16
	bc_hbox.offset_right = -16
	bc_hbox.offset_top = 10
	bc_hbox.offset_bottom = -10
	bc_hbox.add_theme_constant_override("separation", 12)
	bc_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	bc_hbox.mouse_filter = MOUSE_FILTER_IGNORE
	battle_card.add_child(bc_hbox)

	var bc_icon_wrap := PanelContainer.new()
	bc_icon_wrap.custom_minimum_size = Vector2(52, 52)
	bc_icon_wrap.size = Vector2(52, 52)
	bc_icon_wrap.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	bc_icon_wrap.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	bc_icon_wrap.mouse_filter = MOUSE_FILTER_IGNORE
	var bi_sb := StyleBoxFlat.new()
	bi_sb.bg_color = Color("#15382bef")
	bi_sb.border_color = Color("#b99357")
	bi_sb.set_border_width_all(2)
	bi_sb.set_corner_radius_all(26)
	bi_sb.content_margin_left = 8
	bi_sb.content_margin_right = 8
	bi_sb.content_margin_top = 8
	bi_sb.content_margin_bottom = 8
	bc_icon_wrap.add_theme_stylebox_override("panel", bi_sb)
	bc_icon_wrap.add_child(_make_svg_icon_rect("res://assets/ui/icons/icon_match.svg", Vector2(34, 34)))
	bc_hbox.add_child(bc_icon_wrap)

	var bc_vbox = VBoxContainer.new()
	bc_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
	bc_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	bc_vbox.add_theme_constant_override("separation", 6)
	bc_vbox.mouse_filter = MOUSE_FILTER_IGNORE

	_battle_card_title_lbl = Label.new()
	_battle_card_title_lbl.text = "Tìm trận"
	_battle_card_title_lbl.add_theme_font_size_override("font_size", 26)
	_battle_card_title_lbl.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
	_battle_card_title_lbl.add_theme_color_override("font_shadow_color", Color("#25120f"))
	_battle_card_title_lbl.add_theme_constant_override("shadow_offset_x", 0)
	_battle_card_title_lbl.add_theme_constant_override("shadow_offset_y", 2)
	_battle_card_title_lbl.mouse_filter = MOUSE_FILTER_IGNORE
	bc_vbox.add_child(_battle_card_title_lbl)

	mode_selector_btn = Button.new()
	mode_selector_btn.custom_minimum_size = Vector2(180, 28)
	mode_selector_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var mode_btn_sb = StyleBoxFlat.new()
	mode_btn_sb.bg_color = Color("#1c4032")
	mode_btn_sb.corner_radius_top_left = 10
	mode_btn_sb.corner_radius_top_right = 10
	mode_btn_sb.corner_radius_bottom_right = 10
	mode_btn_sb.corner_radius_bottom_left = 10
	mode_btn_sb.border_width_left = 1
	mode_btn_sb.border_width_top = 1
	mode_btn_sb.border_width_right = 1
	mode_btn_sb.border_width_bottom = 1
	mode_btn_sb.border_color = Color("#b7955d")
	var mode_btn_hover = mode_btn_sb.duplicate() as StyleBoxFlat
	mode_btn_hover.bg_color = Color("#3e6745")
	mode_selector_btn.add_theme_stylebox_override("normal", mode_btn_sb)
	mode_selector_btn.add_theme_stylebox_override("hover", mode_btn_hover)
	mode_selector_btn.add_theme_stylebox_override("pressed", mode_btn_hover)
	mode_selector_btn.add_theme_stylebox_override("focus", mode_btn_hover)
	mode_selector_btn.pressed.connect(_toggle_mode_drawer)

	mode_title_lbl = Label.new()
	mode_title_lbl.name = "ModeTitle"
	mode_title_lbl.set_anchors_preset(PRESET_FULL_RECT)
	mode_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	mode_title_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	mode_title_lbl.text = "Đấu Trường 2v2 ▾"
	mode_title_lbl.add_theme_font_size_override("font_size", 11)
	mode_title_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.96, 1.0))
	mode_selector_btn.add_child(mode_title_lbl)
	bc_vbox.add_child(mode_selector_btn)

	bc_hbox.add_child(bc_vbox)

	# 2. 2x2 Feature Grid (Added BEFORE mode_drawer_panel so mode_drawer_panel renders ON TOP)
	var grid = GridContainer.new()
	grid.position = Vector2(936, 200)
	grid.custom_minimum_size = Vector2(324, 224)
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)
	deck.add_child(grid)

	var cards_data = [
		{
			"id": "shop",
			"title": "Cửa hàng",
			"sub": "Trân Bảo Các",
			"icon_path": "res://assets/ui/icons/icon_shop.svg",
			"border_color": Color(1.0, 0.65, 0.15, 1.0),
			"bg_color": Color(0.14, 0.10, 0.08, 0.92),
			"glow_color": Color(1.0, 0.65, 0.15, 0.45),
			"action": func(): _show_modal("TRÂN BẢO CÁC", _build_shop_content())
		},
		{
			"id": "than_dien",
			"title": "Thần Điện",
			"sub": "Chiêu Mộ Tướng",
			"icon_path": "res://assets/ui/icons/icon_shrine.svg",
			"border_color": Color(0.15, 0.85, 1.0, 1.0),
			"bg_color": Color(0.08, 0.12, 0.18, 0.92),
			"glow_color": Color(0.15, 0.85, 1.0, 0.45),
			"action": func(): _show_fullscreen_than_dien()
		},
		{
			"id": "quests",
			"title": "Nhiệm vụ",
			"sub": "Quân Lệnh",
			"icon_path": "res://assets/ui/icons/icon_quests.svg",
			"border_color": Color(0.20, 0.75, 1.0, 1.0),
			"bg_color": Color(0.08, 0.11, 0.18, 0.92),
			"glow_color": Color(0.20, 0.75, 1.0, 0.45),
			"action": func(): _open_quests_modal()
		},
		{
			"id": "events",
			"title": "Sự kiện",
			"sub": "Đua Top 15 Ngày",
			"icon_path": "res://assets/ui/icons/icon_event.svg",
			"border_color": Color(0.85, 0.30, 0.98, 1.0),
			"bg_color": Color(0.14, 0.08, 0.18, 0.92),
			"glow_color": Color(0.85, 0.30, 0.98, 0.45),
			"action": func(): _show_modal("SỰ KIỆN: ĐUA TOP 2v2 (15 NGÀY)", _build_15day_event_content())
		}
	]

	for c in cards_data:
		var card_btn = Button.new()
		card_btn.custom_minimum_size = Vector2(157, 106)
		card_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

		var card_sb = StyleBoxFlat.new()
		card_sb.bg_color = Color("#183b2fef")
		card_sb.border_width_left = 2
		card_sb.border_width_top = 2
		card_sb.border_width_right = 2
		card_sb.border_width_bottom = 2
		card_sb.border_color = Color("#86704b")
		card_sb.corner_radius_top_left = 12
		card_sb.corner_radius_top_right = 12
		card_sb.corner_radius_bottom_right = 12
		card_sb.corner_radius_bottom_left = 12
		card_sb.shadow_color = Color("#18161388")
		card_sb.shadow_size = 3
		card_sb.shadow_offset = Vector2(0, 2)

		var card_hover = card_sb.duplicate() as StyleBoxFlat
		card_hover.shadow_size = 5
		card_hover.shadow_color = Color("#45382188")
		card_hover.border_width_left = 2
		card_hover.border_width_top = 2
		card_hover.border_width_right = 2
		card_hover.border_width_bottom = 2

		card_btn.add_theme_stylebox_override("normal", card_sb)
		card_btn.add_theme_stylebox_override("hover", card_hover)
		card_btn.add_theme_stylebox_override("pressed", card_hover)
		card_btn.add_theme_stylebox_override("focus", card_hover)

		var c_vbox = VBoxContainer.new()
		c_vbox.set_anchors_preset(PRESET_FULL_RECT)
		c_vbox.offset_left = 8
		c_vbox.offset_right = -8
		c_vbox.offset_top = 8
		c_vbox.offset_bottom = -8
		c_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		c_vbox.add_theme_constant_override("separation", 4)
		c_vbox.mouse_filter = MOUSE_FILTER_IGNORE

		var icon_center := CenterContainer.new()
		icon_center.mouse_filter = MOUSE_FILTER_IGNORE
		icon_center.add_child(_make_svg_icon_rect(str(c["icon_path"]), Vector2(32, 32)))
		c_vbox.add_child(icon_center)

		var title_lbl = Label.new()
		title_lbl.text = c["title"]
		title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		title_lbl.add_theme_font_size_override("font_size", 14)
		title_lbl.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
		title_lbl.mouse_filter = MOUSE_FILTER_IGNORE
		c_vbox.add_child(title_lbl)

		if str(c["sub"]).strip_edges() != "":
			var sub_lbl = Label.new()
			sub_lbl.text = c["sub"]
			sub_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			sub_lbl.add_theme_font_size_override("font_size", 10)
			sub_lbl.add_theme_color_override("font_color", Color("#cfc3aa"))
			sub_lbl.mouse_filter = MOUSE_FILTER_IGNORE
			c_vbox.add_child(sub_lbl)

		card_btn.add_child(c_vbox)

		if c["id"] == "quests":
			quest_nav_btn = card_btn
			var badge = PanelContainer.new()
			badge.custom_minimum_size = Vector2(12, 12)
			badge.position = Vector2(137, 8)
			var b_sb = StyleBoxFlat.new()
			b_sb.bg_color = Color(1.0, 0.2, 0.2, 1.0)
			b_sb.corner_radius_top_left = 6
			b_sb.corner_radius_top_right = 6
			b_sb.corner_radius_bottom_right = 6
			b_sb.corner_radius_bottom_left = 6
			b_sb.shadow_color = Color(1.0, 0.2, 0.2, 0.7)
			b_sb.shadow_size = 4
			badge.add_theme_stylebox_override("panel", b_sb)
			badge.mouse_filter = MOUSE_FILTER_IGNORE
			_quest_badge_dot = badge
			card_btn.add_child(badge)
			_update_quest_nav_indicator()

		var action_fn = c["action"]
		card_btn.pressed.connect(func():
			AudioManager.play_card_select()
			action_fn.call()
		)
		grid.add_child(card_btn)

	var campaign_button := Button.new()
	campaign_button.name = "CampaignButton"
	campaign_button.text = "CHIẾN DỊCH"
	campaign_button.icon = preload("res://assets/ui/icons/icon_target.svg")
	campaign_button.expand_icon = true
	campaign_button.add_theme_constant_override("icon_max_width", 30)
	campaign_button.position = Vector2(936, 438)
	campaign_button.size = Vector2(324, 62)
	_style_glass_action_button(campaign_button, 12, Color(0.92, 0.73, 0.30))
	campaign_button.add_theme_font_size_override("font_size", 23)
	campaign_button.pressed.connect(_open_north_map)
	deck.add_child(campaign_button)

	# 3. Popover Mode Drawer (Added AFTER grid with z_index=50 so it is NEVER covered)
	mode_drawer_panel = PanelContainer.new()
	mode_drawer_panel.custom_minimum_size = Vector2(324, 296)
	mode_drawer_panel.position = Vector2(936, 194)
	mode_drawer_panel.visible = false
	mode_drawer_panel.z_index = 50
	var md_style = StyleBoxFlat.new()
	md_style.bg_color = Color("#14352bfa")
	md_style.border_width_left = 2
	md_style.border_width_top = 2
	md_style.border_width_right = 2
	md_style.border_width_bottom = 2
	md_style.border_color = Color("#a88750")
	md_style.corner_radius_top_left = 16
	md_style.corner_radius_top_right = 16
	md_style.corner_radius_bottom_right = 16
	md_style.corner_radius_bottom_left = 16
	md_style.shadow_color = Color(0, 0, 0, 0.8)
	md_style.shadow_size = 18
	md_style.shadow_offset = Vector2(0, 6)
	mode_drawer_panel.add_theme_stylebox_override("panel", md_style)

	var md_vbox = VBoxContainer.new()
	md_vbox.set_anchors_preset(PRESET_FULL_RECT)
	md_vbox.offset_left = 10
	md_vbox.offset_right = -10
	md_vbox.offset_top = 8
	md_vbox.offset_bottom = -8
	md_vbox.add_theme_constant_override("separation", 4)

	var md_hdr = Label.new()
	md_hdr.text = "CHỌN CHIẾN TRƯỜNG TRANH HÙNG"
	md_hdr.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	md_hdr.add_theme_font_size_override("font_size", 11)
	md_hdr.add_theme_color_override("font_color", Color(0.98, 0.45, 0.75, 1.0))
	md_vbox.add_child(md_hdr)

	var modes_list = [
		{"id": "2v2", "icon": "⚔️", "tex": "icon_duel", "title": "Đấu Trường 2v2", "sub": "Xếp Hạng (Người Chơi)"},
		{"id": "dynasty_5", "icon": "👑", "tex": "rank_emperor", "title": "Vương Triều 5 người", "sub": "Vương Triều"},
		{"id": "dynasty_8", "icon": "👑", "tex": "rank_emperor", "title": "Vương Triều 8 người", "sub": "Vương Triều"},
		{"id": "brawl_weekly", "icon": "⚑", "tex": AuthManager.Rewards.mutator_visuals(AuthManager.Season.weekly_mutator()).icon, "title": "Loạn Đấu Tuần", "sub": AuthManager.Season.MUTATORS[AuthManager.Season.weekly_mutator()][0]},
		{"id":"boss_coop","icon":"⚔","tex":"icon_duel","title":"Hộ Quốc Công Boss","sub":"Ba tướng đồng minh"},
		{"id": "tutorial", "icon": "🎓", "tex": "icon_treasure", "title": "Hướng Dẫn Tân Thủ", "sub": "Hướng Dẫn Cơ Bản"}
	]

	for m in modes_list:
		var m_btn = Button.new()
		m_btn.custom_minimum_size = Vector2(0, 32)
		m_btn.text = "%s — %s" % [m["title"], m["sub"]]
		var mode_tex: Texture2D = AuthManager.Rewards.item_texture(str(m.get("tex", "")))
		if mode_tex:
			m_btn.icon = mode_tex
			m_btn.expand_icon = true
		m_btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		_style_secondary_mode_button(m_btn)
		m_btn.add_theme_font_size_override("font_size", 11)
		var mode_id = m["id"]
		var m_title_str = m["title"]
		m_btn.pressed.connect(func():
			_select_mode(mode_id, m["icon"], m_title_str + " ▾")
		)
		if mode_id == "tutorial":
			tutorial_mode_btn = m_btn
		md_vbox.add_child(m_btn)

	_progress_button(md_vbox, "Quân Đoàn", _guild_refresh)
	var custom_room_shortcut = Button.new()
	custom_room_shortcut.custom_minimum_size = Vector2(0, 30)
	custom_room_shortcut.text = "🏰  Tạo / Vào Phòng Bằng ID (6 Chữ Số)"
	custom_room_shortcut.alignment = HORIZONTAL_ALIGNMENT_LEFT
	_style_secondary_mode_button(custom_room_shortcut)
	custom_room_shortcut.add_theme_font_size_override("font_size", 11)
	custom_room_shortcut.pressed.connect(func():
		AudioManager.play_card_select()
		if is_instance_valid(mode_drawer_panel):
			mode_drawer_panel.visible = false
		_open_custom_room_hub_modal()
	)
	md_vbox.add_child(custom_room_shortcut)

	mode_drawer_panel.add_child(md_vbox)
	deck.add_child(mode_drawer_panel)
	_update_tutorial_mode_visibility()

func _build_15day_event_content() -> Control:
	var container = VBoxContainer.new()
	container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	container.add_theme_constant_override("separation", 14)

	# 1. Event Banner & Info
	var banner = PanelContainer.new()
	banner.custom_minimum_size = Vector2(0, 96)
	var b_style = StyleBoxFlat.new()
	b_style.bg_color = Color(0.075, 0.19, 0.14, 0.95)
	b_style.border_width_left = 2
	b_style.border_width_top = 2
	b_style.border_width_right = 2
	b_style.border_width_bottom = 2
	b_style.border_color = Color(0.98, 0.28, 0.65, 0.9)
	b_style.corner_radius_top_left = 14
	b_style.corner_radius_top_right = 14
	b_style.corner_radius_bottom_right = 14
	b_style.corner_radius_bottom_left = 14
	b_style.shadow_color = Color(0.98, 0.28, 0.65, 0.35)
	b_style.shadow_size = 12
	banner.add_theme_stylebox_override("panel", b_style)

	var b_margin = MarginContainer.new()
	b_margin.add_theme_constant_override("margin_left", 16)
	b_margin.add_theme_constant_override("margin_right", 16)
	b_margin.add_theme_constant_override("margin_top", 10)
	b_margin.add_theme_constant_override("margin_bottom", 10)

	var b_vbox = VBoxContainer.new()
	b_vbox.add_theme_constant_override("separation", 4)

	var title_lbl = Label.new()
	title_lbl.text = "⚔️ ĐẠI CHIẾN HOÀNG TRIỀU: ĐUA TOP 2v2 (MÙA GIẢI 15 NGÀY)"
	title_lbl.add_theme_font_size_override("font_size", 16)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.38, 1.0))
	b_vbox.add_child(title_lbl)

	var desc_lbl = Label.new()
	desc_lbl.text = "Tham gia Đấu Trường 2v2 Xếp Hạng để tích lũy Sao và thăng Bậc xếp hạng. Khi mùa giải 15 ngày kết thúc, triều đình sẽ phát rương báu phần thưởng vinh dự cho Top 10 cao thủ đứng đầu Bảng Phong Thần!"
	desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc_lbl.add_theme_font_size_override("font_size", 12)
	desc_lbl.add_theme_color_override("font_color", Color(0.85, 0.88, 0.95, 1.0))
	b_vbox.add_child(desc_lbl)

	var time_lbl = Label.new()
	time_lbl.add_theme_font_size_override("font_size", 11)
	time_lbl.add_theme_color_override("font_color", Color(0.25, 0.88, 1.0, 1.0))
	b_vbox.add_child(time_lbl)

	var update_countdown = func():
		if not is_instance_valid(time_lbl):
			return
		var now_unix = int(Time.get_unix_time_from_system())
		var end_unix = 1793466000 # 00:00:00 01/11/2026 GMT+7
		var diff = end_unix - now_unix
		if diff <= 0:
			time_lbl.text = "🏁 Mùa giải 15 ngày đã khép lại (00:00 01/11/2026)! Triều đình đang tổng kết và trao thưởng."
			time_lbl.add_theme_color_override("font_color", Color(1.0, 0.45, 0.45, 1.0))
		else:
			var d = diff / 86400
			var h = (diff % 86400) / 3600
			var m = (diff % 3600) / 60
			var s = diff % 60
			time_lbl.text = "⏳ Kết thúc: 00:00 ngày 01/11/2026 • Còn lại: %d ngày %02d giờ %02d phút %02d giây" % [d, h, m, s]

	update_countdown.call()
	var cd_timer = Timer.new()
	cd_timer.wait_time = 1.0
	cd_timer.autostart = true
	cd_timer.timeout.connect(update_countdown)
	container.add_child(cd_timer)

	b_margin.add_child(b_vbox)
	banner.add_child(b_margin)
	container.add_child(banner)

	# 2. Treasure Chest Container (Icon Hộp Phần Thưởng Thu Nhỏ - Bấm Để Mở Xem Chi Tiết)
	var chest_box = PanelContainer.new()
	var cb_style = StyleBoxFlat.new()
	cb_style.bg_color = Color(0.07, 0.18, 0.13, 0.98) # Gỗ lim sơn son thếp vàng
	cb_style.border_width_left = 2
	cb_style.border_width_top = 2
	cb_style.border_width_right = 2
	cb_style.border_width_bottom = 2
	cb_style.border_color = Color(0.96, 0.78, 0.28, 1.0) # Viền kim loại hoàng kim
	cb_style.corner_radius_top_left = 14
	cb_style.corner_radius_top_right = 14
	cb_style.corner_radius_bottom_right = 14
	cb_style.corner_radius_bottom_left = 14
	cb_style.shadow_color = Color(0.95, 0.65, 0.15, 0.35)
	cb_style.shadow_size = 14
	cb_style.shadow_offset = Vector2(0, 4)
	chest_box.add_theme_stylebox_override("panel", cb_style)

	var cb_vbox = VBoxContainer.new()
	cb_vbox.add_theme_constant_override("separation", 6)

	# Nút bấm hình Hộp quà / Rương báu
	var chest_btn = Button.new()
	_style_transparent_button(chest_btn)
	chest_btn.custom_minimum_size = Vector2(0, 72)

	var cl_margin = MarginContainer.new()
	cl_margin.set_anchors_preset(PRESET_FULL_RECT)
	cl_margin.add_theme_constant_override("margin_left", 14)
	cl_margin.add_theme_constant_override("margin_right", 14)
	cl_margin.add_theme_constant_override("margin_top", 8)
	cl_margin.add_theme_constant_override("margin_bottom", 8)
	cl_margin.mouse_filter = Control.MOUSE_FILTER_IGNORE

	var cl_hbox = HBoxContainer.new()
	cl_hbox.add_theme_constant_override("separation", 12)
	cl_hbox.mouse_filter = Control.MOUSE_FILTER_IGNORE

	var c_emoji = Label.new()
	c_emoji.text = "🎁"
	c_emoji.add_theme_font_size_override("font_size", 24)
	c_emoji.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	cl_hbox.add_child(c_emoji)

	var cl_text_vbox = VBoxContainer.new()
	cl_text_vbox.add_theme_constant_override("separation", 2)
	cl_text_vbox.mouse_filter = Control.MOUSE_FILTER_IGNORE

	var cl_title = Label.new()
	cl_title.text = "RƯƠNG BÁU PHẦN THƯỞNG MÙA GIẢI (TOP 1 - 10)"
	cl_title.add_theme_font_size_override("font_size", 13)
	cl_title.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0))
	cl_text_vbox.add_child(cl_title)

	var cl_sub = Label.new()
	cl_sub.text = "👉 Nhấp vào hộp quà để mở xem chi tiết các Top được thưởng gì"
	cl_sub.add_theme_font_size_override("font_size", 11)
	cl_sub.add_theme_color_override("font_color", Color(0.85, 0.88, 0.95, 0.85))
	cl_text_vbox.add_child(cl_sub)
	cl_hbox.add_child(cl_text_vbox)

	var cl_spacer = Control.new()
	cl_spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cl_spacer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cl_hbox.add_child(cl_spacer)

	var cl_status = Label.new()
	cl_status.text = "🔍 XEM PHẦN THƯỞNG ▾"
	cl_status.add_theme_font_size_override("font_size", 12)
	cl_status.add_theme_color_override("font_color", Color(0.35, 0.90, 0.50, 1.0))
	cl_status.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	cl_hbox.add_child(cl_status)

	cl_margin.add_child(cl_hbox)
	chest_btn.add_child(cl_margin)
	cb_vbox.add_child(chest_btn)

	# Thân hộp rương (Thu nhỏ mặc định, ấn vào mới mở ra)
	var cb_margin = MarginContainer.new()
	cb_margin.add_theme_constant_override("margin_left", 14)
	cb_margin.add_theme_constant_override("margin_right", 14)
	cb_margin.add_theme_constant_override("margin_top", 4)
	cb_margin.add_theme_constant_override("margin_bottom", 12)
	cb_margin.visible = false # Mặc định thu nhỏ trong hộp

	var cb_content_vbox = VBoxContainer.new()
	cb_content_vbox.add_theme_constant_override("separation", 8)

	var div_line = HSeparator.new()
	var d_style = StyleBoxLine.new()
	d_style.color = Color(0.96, 0.78, 0.28, 0.4)
	div_line.add_theme_stylebox_override("separator", d_style)
	cb_content_vbox.add_child(div_line)

	var rewards_grid = GridContainer.new()
	rewards_grid.columns = 2
	rewards_grid.add_theme_constant_override("h_separation", 10)
	rewards_grid.add_theme_constant_override("v_separation", 8)

	var tiers = [
		{
			"rank": "🥇 RƯƠNG TOP 1 (ĐẠI QUỐC CÔNG)",
			"reward": "10 Vé Quay Tướng + 1 Vé Quay Trang Phục",
			"border": Color(1.0, 0.85, 0.25, 1.0),
			"bg": Color(0.24, 0.17, 0.07, 0.95)
		},
		{
			"rank": "🥈 RƯƠNG TOP 2 (THƯỢNG TƯỚNG QUÂN)",
			"reward": "7 Vé Quay Tướng",
			"border": Color(0.78, 0.88, 0.98, 1.0),
			"bg": Color(0.12, 0.16, 0.22, 0.95)
		},
		{
			"rank": "🥉 RƯƠNG TOP 3 (ĐẠI TƯỚNG QUÂN)",
			"reward": "5 Vé Quay Tướng",
			"border": Color(0.95, 0.65, 0.30, 1.0),
			"bg": Color(0.18, 0.12, 0.08, 0.95)
		},
		{
			"rank": "🎖️ RƯƠNG TOP 4 - 5 (TRUNG ĐẠI PHU)",
			"reward": "3 Vé Quay Tướng",
			"border": Color(0.25, 0.80, 0.95, 0.85),
			"bg": Color(0.08, 0.14, 0.20, 0.95)
		},
		{
			"rank": "🎗️ RƯƠNG TOP 6 - 10 (TIÊN PHONG HÀO KIỆT)",
			"reward": "1 Vé Quay Tướng",
			"border": Color(0.75, 0.50, 0.95, 0.85),
			"bg": Color(0.12, 0.25, 0.18, 0.95)
		}
	]

	for t in tiers:
		var card = PanelContainer.new()
		card.custom_minimum_size = Vector2(340, 48)
		var c_style = StyleBoxFlat.new()
		c_style.bg_color = t["bg"]
		c_style.border_width_left = 1
		c_style.border_width_top = 1
		c_style.border_width_right = 1
		c_style.border_width_bottom = 1
		c_style.border_color = t["border"]
		c_style.corner_radius_top_left = 8
		c_style.corner_radius_top_right = 8
		c_style.corner_radius_bottom_right = 8
		c_style.corner_radius_bottom_left = 8
		card.add_theme_stylebox_override("panel", c_style)

		var c_margin = MarginContainer.new()
		c_margin.add_theme_constant_override("margin_left", 12)
		c_margin.add_theme_constant_override("margin_right", 12)
		c_margin.add_theme_constant_override("margin_top", 6)
		c_margin.add_theme_constant_override("margin_bottom", 6)

		var c_v = VBoxContainer.new()
		c_v.add_theme_constant_override("separation", 2)

		var r_lbl = Label.new()
		r_lbl.text = t["rank"]
		r_lbl.add_theme_font_size_override("font_size", 12)
		r_lbl.add_theme_color_override("font_color", t["border"])
		c_v.add_child(r_lbl)

		var rew_lbl = Label.new()
		rew_lbl.text = "🎁 %s" % t["reward"]
		rew_lbl.add_theme_font_size_override("font_size", 11)
		rew_lbl.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 0.95))
		c_v.add_child(rew_lbl)

		c_margin.add_child(c_v)
		card.add_child(c_margin)
		rewards_grid.add_child(card)

	cb_content_vbox.add_child(rewards_grid)

	var chest_hint = Label.new()
	chest_hint.text = "💡 Rương báu sẽ được trao tự động qua Hòm Thư cho Top 10 Tướng Quân sau khi mùa giải 15 ngày khép lại vào 00:00 01/11/2026."
	chest_hint.add_theme_font_size_override("font_size", 10)
	chest_hint.add_theme_color_override("font_color", Color(0.85, 0.78, 0.65, 0.85))
	cb_content_vbox.add_child(chest_hint)

	cb_margin.add_child(cb_content_vbox)
	cb_vbox.add_child(cb_margin)
	chest_box.add_child(cb_vbox)
	container.add_child(chest_box)

	# Bấm vào hộp để mở ra / đóng lại
	chest_btn.pressed.connect(func():
		if _scroll_gesture.dragging or (Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180):
			return
		AudioManager.play_card_select()
		cb_margin.visible = not cb_margin.visible
		if cb_margin.visible:
			c_emoji.text = "✨📦"
			cl_sub.text = "Đang mở hộp: Danh sách phần thưởng dự kiến trao lúc 00:00 01/11/2026"
			cl_status.text = "▲ THU GỌN"
			cl_status.add_theme_color_override("font_color", Color(1.0, 0.85, 0.35, 1.0))
		else:
			c_emoji.text = "🎁"
			cl_sub.text = "👉 Nhấp vào hộp quà để mở xem chi tiết các Top được thưởng gì"
			cl_status.text = "🔍 XEM PHẦN THƯỞNG ▾"
			cl_status.add_theme_color_override("font_color", Color(0.35, 0.90, 0.50, 1.0))
	)

	# 3. Your Current Rank Status (Theo Bậc và Sao như Bảng Xếp Hạng)
	var my_status_card = PanelContainer.new()
	var ms_style = StyleBoxFlat.new()
	ms_style.bg_color = Color(0.07, 0.18, 0.13, 0.96)
	ms_style.border_width_left = 1
	ms_style.border_width_top = 1
	ms_style.border_width_right = 1
	ms_style.border_width_bottom = 1
	ms_style.border_color = Color(0.20, 0.85, 1.0, 0.8)
	ms_style.corner_radius_top_left = 10
	ms_style.corner_radius_top_right = 10
	ms_style.corner_radius_bottom_right = 10
	ms_style.corner_radius_bottom_left = 10
	my_status_card.add_theme_stylebox_override("panel", ms_style)

	var ms_margin = MarginContainer.new()
	ms_margin.add_theme_constant_override("margin_left", 14)
	ms_margin.add_theme_constant_override("margin_right", 14)
	ms_margin.add_theme_constant_override("margin_top", 8)
	ms_margin.add_theme_constant_override("margin_bottom", 8)

	var ms_hbox = HBoxContainer.new()
	ms_hbox.add_theme_constant_override("separation", 16)

	var my_status_lbl_left = Label.new()
	my_status_lbl_left.add_theme_font_size_override("font_size", 12)
	my_status_lbl_left.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
	ms_hbox.add_child(my_status_lbl_left)

	var ms_sp = Control.new()
	ms_sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ms_hbox.add_child(ms_sp)

	var my_status_lbl_right = Label.new()
	my_status_lbl_right.add_theme_font_size_override("font_size", 11)
	ms_hbox.add_child(my_status_lbl_right)

	ms_margin.add_child(ms_hbox)
	my_status_card.add_child(ms_margin)
	container.add_child(my_status_card)

	# 4. Top 10 Live Preview (Theo Sao như Bảng Xếp Hạng)
	var top10_panel = PanelContainer.new()
	var tp_style = StyleBoxFlat.new()
	tp_style.bg_color = Color(0.055, 0.15, 0.115, 0.96)
	tp_style.border_width_left = 1
	tp_style.border_width_top = 1
	tp_style.border_width_right = 1
	tp_style.border_width_bottom = 1
	tp_style.border_color = Color(0.40, 0.32, 0.20, 0.60)
	tp_style.corner_radius_top_left = 10
	tp_style.corner_radius_top_right = 10
	tp_style.corner_radius_bottom_right = 10
	tp_style.corner_radius_bottom_left = 10
	top10_panel.add_theme_stylebox_override("panel", tp_style)

	var tp_margin = MarginContainer.new()
	tp_margin.add_theme_constant_override("margin_left", 14)
	tp_margin.add_theme_constant_override("margin_right", 14)
	tp_margin.add_theme_constant_override("margin_top", 10)
	tp_margin.add_theme_constant_override("margin_bottom", 10)

	var tp_vbox = VBoxContainer.new()
	tp_vbox.add_theme_constant_override("separation", 6)

	var top10_hdr_box = HBoxContainer.new()
	var top10_hdr = Label.new()
	top10_hdr.text = "👑 BẢNG ANH HÀO TOP 10 (THEO SAO ĐẤU TRƯỜNG 2v2)"
	top10_hdr.add_theme_font_size_override("font_size", 13)
	top10_hdr.add_theme_color_override("font_color", Color(0.98, 0.85, 0.35, 1.0))
	top10_hdr_box.add_child(top10_hdr)

	var th_sp = Control.new()
	th_sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top10_hdr_box.add_child(th_sp)

	var live_tag = Label.new()
	live_tag.text = "🟢"
	live_tag.add_theme_font_size_override("font_size", 11)
	live_tag.add_theme_color_override("font_color", Color(0.35, 0.85, 0.45, 1.0))
	top10_hdr_box.add_child(live_tag)
	tp_vbox.add_child(top10_hdr_box)

	# Table Header Row
	var th_row = PanelContainer.new()
	var thr_sb = StyleBoxFlat.new()
	thr_sb.bg_color = Color(0.075, 0.19, 0.14, 0.95)
	thr_sb.border_width_bottom = 1
	thr_sb.border_color = Color(0.40, 0.32, 0.20, 0.8)
	thr_sb.corner_radius_top_left = 6
	thr_sb.corner_radius_top_right = 6
	thr_sb.corner_radius_bottom_right = 6
	thr_sb.corner_radius_bottom_left = 6
	th_row.add_theme_stylebox_override("panel", thr_sb)

	var thr_margin = MarginContainer.new()
	thr_margin.add_theme_constant_override("margin_left", 12)
	thr_margin.add_theme_constant_override("margin_right", 12)
	thr_margin.add_theme_constant_override("margin_top", 6)
	thr_margin.add_theme_constant_override("margin_bottom", 6)

	var thr_hbox = HBoxContainer.new()
	thr_hbox.add_theme_constant_override("separation", 12)

	var h_col1 = Label.new()
	h_col1.custom_minimum_size = Vector2(75, 0)
	h_col1.text = "HẠNG"
	h_col1.add_theme_font_size_override("font_size", 11)
	h_col1.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	thr_hbox.add_child(h_col1)

	var h_col2 = Label.new()
	h_col2.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h_col2.text = "TƯỚNG QUÂN"
	h_col2.add_theme_font_size_override("font_size", 11)
	h_col2.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	thr_hbox.add_child(h_col2)

	var h_col3 = Label.new()
	h_col3.custom_minimum_size = Vector2(160, 0)
	h_col3.text = "BẬC XẾP HẠNG"
	h_col3.add_theme_font_size_override("font_size", 11)
	h_col3.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	thr_hbox.add_child(h_col3)

	var h_col4 = Label.new()
	h_col4.custom_minimum_size = Vector2(160, 0)
	h_col4.text = "SAO & TÍCH LŨY"
	h_col4.add_theme_font_size_override("font_size", 11)
	h_col4.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	thr_hbox.add_child(h_col4)

	var h_col5 = Label.new()
	h_col5.custom_minimum_size = Vector2(110, 0)
	h_col5.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	h_col5.text = "THẮNG / BẠI"
	h_col5.add_theme_font_size_override("font_size", 11)
	h_col5.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	thr_hbox.add_child(h_col5)

	thr_margin.add_child(thr_hbox)
	th_row.add_child(thr_margin)
	tp_vbox.add_child(th_row)

	var top10_list = VBoxContainer.new()
	top10_list.add_theme_constant_override("separation", 4)
	tp_vbox.add_child(top10_list)

	tp_margin.add_child(tp_vbox)
	top10_panel.add_child(tp_margin)
	container.add_child(top10_panel)

	# Initial render
	_populate_15day_top10(top10_list, my_status_lbl_left, my_status_lbl_right)

	# Tự động tải Top 10 mới nhất
	if AuthManager and AuthManager.has_method("fetch_leaderboard_players"):
		AuthManager.fetch_leaderboard_players(func(fetched_players: Array):
			if not fetched_players.is_empty():
				_leaderboard_cached_players = fetched_players
			if is_instance_valid(top10_list):
				_populate_15day_top10(top10_list, my_status_lbl_left, my_status_lbl_right)
		)

	# 5. Bottom Navigation Action Buttons
	var act_row = HBoxContainer.new()
	act_row.add_theme_constant_override("separation", 12)
	act_row.alignment = BoxContainer.ALIGNMENT_CENTER

	var enter_2v2_btn = Button.new()
	enter_2v2_btn.text = "⚔️ VÀO ĐẤU TRƯỜNG 2v2 NGAY"
	enter_2v2_btn.custom_minimum_size = Vector2(240, 44)
	_style_bronze_drum_cta(enter_2v2_btn)
	enter_2v2_btn.pressed.connect(func():
		_hide_modal()
		_start_mode_2v2()
	)
	act_row.add_child(enter_2v2_btn)

	var checkin_btn = Button.new()
	checkin_btn.text = "📅 Lịch Điểm Danh"
	checkin_btn.custom_minimum_size = Vector2(170, 44)
	_style_secondary_mode_button(checkin_btn)
	checkin_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_show_monthly_checkin_modal()
	)
	act_row.add_child(checkin_btn)
	checkin_btn_ref = checkin_btn

	var lb_full_btn = Button.new()
	lb_full_btn.text = "👑 Bảng Phong Thần"
	lb_full_btn.custom_minimum_size = Vector2(170, 44)
	_style_secondary_mode_button(lb_full_btn)
	lb_full_btn.pressed.connect(func():
		_show_modal("BẢNG PHONG THẦN", _build_leaderboard_content())
	)
	act_row.add_child(lb_full_btn)

	container.add_child(act_row)
	return container

func _populate_15day_top10(top10_list: VBoxContainer, my_status_lbl_left: Label = null, my_status_lbl_right: Label = null) -> void:
	if not is_instance_valid(top10_list):
		return
	for child in top10_list.get_children():
		child.queue_free()

	var players = _prepare_leaderboard_players(_leaderboard_cached_players)
	_sort_leaderboard_players(players, 0)

	var my_uid = AuthManager.current_user_id if AuthManager else ""
	var my_email = AuthManager.current_user_email.to_lower() if AuthManager else ""
	var my_name = AuthManager.current_user_name if AuthManager else ""
	var my_rank_pos = -1

	for i in range(players.size()):
		var p = players[i]
		var p_uid = str(p.get("user_id", ""))
		var p_email = str(p.get("email", "")).to_lower()
		var p_name = str(p.get("name", ""))
		var is_self = false
		if not my_uid.is_empty() and p_uid == my_uid:
			is_self = true
		elif not my_email.is_empty() and p_email == my_email:
			is_self = true
		elif my_uid.is_empty() and my_email.is_empty() and not my_name.is_empty() and p_name == my_name:
			is_self = true
		if is_self and my_rank_pos == -1:
			my_rank_pos = i + 1
			break

	if is_instance_valid(my_status_lbl_left):
		var my_rank_idx = AuthManager.current_2v2_rank_index if AuthManager else 0
		var my_stars = AuthManager.current_2v2_stars if AuthManager else 0
		var my_acc = AuthManager.current_2v2_accumulation_points if AuthManager else 0
		var my_wins = AuthManager.current_wins if AuthManager else 0
		var my_losses = AuthManager.current_losses if AuthManager else 0
		var r_name = RankSystem.get_rank_name(my_rank_idx) if RankSystem else "Dân Binh"
		var r_info = RankSystem.get_rank_info(my_rank_idx) if RankSystem else {}
		var badge = str(r_info.get("badge", "🛡️"))
		var s_text = ("👑 %d⭐ (Hoàng Tộc)" % my_stars) if my_rank_idx >= 11 else ("%d/5 ⭐" % my_stars)
		my_status_lbl_left.text = "👤 Bạn: %s  |  %s %s • %s (%d/100 Tích Lũy)  |  %dT - %dB" % [
			my_name, badge, r_name, s_text, my_acc, my_wins, my_losses
		]

	if is_instance_valid(my_status_lbl_right):
		if my_rank_pos >= 1 and my_rank_pos <= 10:
			my_status_lbl_right.text = "👑 Vị trí mùa giải: TOP %d (Đang trong nhóm nhận rương thưởng!)" % my_rank_pos
			my_status_lbl_right.add_theme_color_override("font_color", Color(1.0, 0.85, 0.25, 1.0))
		elif my_rank_pos > 10:
			my_status_lbl_right.text = "📍 Vị trí mùa giải: #%d (Ngoài Top 10 - Hãy đấu để lọt Top!)" % my_rank_pos
			my_status_lbl_right.add_theme_color_override("font_color", Color(0.35, 0.85, 0.95, 1.0))
		else:
			my_status_lbl_right.text = "📍 Vị trí mùa giải: Chưa vào bảng (Hãy đấu 2v2 để ghi danh!)"
			my_status_lbl_right.add_theme_color_override("font_color", COLOR_TEXT_MUTED)

	var max_top = min(10, players.size())
	if max_top == 0:
		var empty_lbl = Label.new()
		empty_lbl.text = "Đang đồng bộ dữ liệu Top 10 từ máy chủ Appwrite Singapore..."
		empty_lbl.add_theme_font_size_override("font_size", 12)
		empty_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		empty_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		top10_list.add_child(empty_lbl)
		return

	for i in range(max_top):
		var p = players[i]
		var p_uid = str(p.get("user_id", ""))
		var p_email = str(p.get("email", "")).to_lower()
		var p_name = str(p.get("name", "Đại Tướng Quân")).strip_edges()
		if p_name.contains("@"):
			p_name = p_name.split("@")[0]
		if p_name.is_empty():
			p_name = "Đại Tướng Quân"

		var is_self = false
		if not my_uid.is_empty() and p_uid == my_uid:
			is_self = true
		elif not my_email.is_empty() and p_email == my_email:
			is_self = true
		elif my_uid.is_empty() and my_email.is_empty() and not my_name.is_empty() and p_name == my_name:
			is_self = true

		var rank_idx = int(p.get("rank_index", p.get("rank2v2Index", 0)))
		var stars = int(p.get("rank_stars", p.get("rank2v2Stars", 0)))
		var acc_pts = int(p.get("rank_acc", p.get("rank2v2AccPoints", 0)))
		var wins = int(p.get("wins", 0))
		var losses = int(p.get("losses", 0))
		var lvl = int(p.get("level", 1))

		var rank_name = str(p.get("rank_name", ""))
		if rank_name.is_empty() and RankSystem:
			rank_name = RankSystem.get_rank_name(rank_idx)
		if rank_name.is_empty():
			rank_name = "Dân Binh"

		var rank_info = {}
		if RankSystem:
			rank_info = RankSystem.get_rank_info(rank_idx)
		var tier_badge = str(rank_info.get("badge", "🛡️"))
		var tier_color: Color = rank_info.get("color", Color(0.8, 0.8, 0.8))

		var row_panel = PanelContainer.new()
		var rp_sb = StyleBoxFlat.new()
		rp_sb.corner_radius_top_left = 6
		rp_sb.corner_radius_top_right = 6
		rp_sb.corner_radius_bottom_right = 6
		rp_sb.corner_radius_bottom_left = 6

		if is_self:
			rp_sb.bg_color = Color(0.24, 0.18, 0.08, 0.95)
			rp_sb.border_width_left = 1
			rp_sb.border_width_top = 1
			rp_sb.border_width_right = 1
			rp_sb.border_width_bottom = 1
			rp_sb.border_color = Color(1.0, 0.85, 0.25, 0.9)
		elif i == 0:
			rp_sb.bg_color = Color(0.20, 0.15, 0.06, 0.92)
			rp_sb.border_width_left = 1
			rp_sb.border_width_top = 1
			rp_sb.border_width_right = 1
			rp_sb.border_width_bottom = 1
			rp_sb.border_color = Color(1.0, 0.85, 0.25, 0.8)
		elif i == 1:
			rp_sb.bg_color = Color(0.12, 0.14, 0.18, 0.92)
			rp_sb.border_width_left = 1
			rp_sb.border_width_top = 1
			rp_sb.border_width_right = 1
			rp_sb.border_width_bottom = 1
			rp_sb.border_color = Color(0.80, 0.86, 0.95, 0.8)
		elif i == 2:
			rp_sb.bg_color = Color(0.16, 0.12, 0.08, 0.92)
			rp_sb.border_width_left = 1
			rp_sb.border_width_top = 1
			rp_sb.border_width_right = 1
			rp_sb.border_width_bottom = 1
			rp_sb.border_color = Color(0.92, 0.62, 0.35, 0.8)
		else:
			rp_sb.bg_color = Color(0.09, 0.07, 0.12, 0.80)
			rp_sb.border_width_left = 1
			rp_sb.border_width_top = 1
			rp_sb.border_width_right = 1
			rp_sb.border_width_bottom = 1
			rp_sb.border_color = Color(0.25, 0.20, 0.30, 0.40)

		row_panel.add_theme_stylebox_override("panel", rp_sb)

		var row_margin = MarginContainer.new()
		row_margin.add_theme_constant_override("margin_left", 12)
		row_margin.add_theme_constant_override("margin_right", 12)
		row_margin.add_theme_constant_override("margin_top", 6)
		row_margin.add_theme_constant_override("margin_bottom", 6)

		var row_hbox = HBoxContainer.new()
		row_hbox.add_theme_constant_override("separation", 12)

		# 1. Hạng
		var r_badge = Label.new()
		r_badge.custom_minimum_size = Vector2(75, 0)
		var rank_str = "#%d" % (i + 1)
		var r_color = Color(0.8, 0.85, 0.9)
		if i == 0:
			rank_str = "🥇 TOP 1"
			r_color = Color(1.0, 0.85, 0.25, 1.0)
		elif i == 1:
			rank_str = "🥈 TOP 2"
			r_color = Color(0.82, 0.88, 1.0, 1.0)
		elif i == 2:
			rank_str = "🥉 TOP 3"
			r_color = Color(0.95, 0.65, 0.30, 1.0)
		r_badge.text = rank_str
		r_badge.add_theme_font_size_override("font_size", 12)
		r_badge.add_theme_color_override("font_color", r_color)
		row_hbox.add_child(r_badge)

		# 2. Tướng quân & Danh hiệu
		var p_name_box = HBoxContainer.new()
		p_name_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		p_name_box.add_theme_constant_override("separation", 6)

		var p_name_lbl = Label.new()
		p_name_lbl.text = "%s (Lv.%d)%s" % [p_name, lvl, " (Bạn)" if is_self else ""]
		p_name_lbl.add_theme_font_size_override("font_size", 12)
		p_name_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0) if is_self else Color(1.0, 1.0, 1.0, 1.0))
		p_name_box.add_child(p_name_lbl)

		var p_title_id: String = str(p.get("title", "")).strip_edges().to_lower()
		if p_title_id == "admin":
			var tb = preload("res://scripts/ui/title_badge.gd").new("admin")
			p_name_box.add_child(tb)
		elif not p_title_id.is_empty():
			var tb = preload("res://scripts/ui/title_badge.gd").new(p_title_id)
			p_name_box.add_child(tb)

		row_hbox.add_child(p_name_box)

		# 3. Bậc xếp hạng
		var tier_lbl = Label.new()
		tier_lbl.custom_minimum_size = Vector2(160, 0)
		tier_lbl.text = "%s %s" % [tier_badge, rank_name]
		tier_lbl.add_theme_font_size_override("font_size", 12)
		tier_lbl.add_theme_color_override("font_color", tier_color)
		row_hbox.add_child(tier_lbl)

		# 4. Sao & Tích lũy
		var stars_lbl = Label.new()
		stars_lbl.custom_minimum_size = Vector2(160, 0)
		var s_disp = ("👑 %d⭐" % stars) if rank_idx >= 11 else ("%d/5 ⭐" % stars)
		stars_lbl.text = "%s (%dđ)" % [s_disp, acc_pts]
		stars_lbl.add_theme_font_size_override("font_size", 12)
		stars_lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.3, 1.0))
		row_hbox.add_child(stars_lbl)

		# 5. Thắng / Bại
		var rec_lbl = Label.new()
		rec_lbl.custom_minimum_size = Vector2(110, 0)
		rec_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		var tot = wins + losses
		var wr = int(float(wins) / float(tot) * 100.0) if tot > 0 else 0
		rec_lbl.text = "%dT - %dB (%d%%)" % [wins, losses, wr]
		rec_lbl.add_theme_font_size_override("font_size", 11)
		rec_lbl.add_theme_color_override("font_color", Color(0.4, 0.85, 0.5) if wr >= 50 else COLOR_TEXT_MUTED)
		row_hbox.add_child(rec_lbl)

		row_margin.add_child(row_hbox)
		row_panel.add_child(row_margin)

		# Bấm vào dòng người chơi để xem chi tiết hồ sơ
		var click_row_btn = Button.new()
		click_row_btn.set_anchors_preset(PRESET_FULL_RECT)
		_style_transparent_button(click_row_btn)
		click_row_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		var cap_p = p.duplicate(true)
		click_row_btn.pressed.connect(func():
			if _scroll_gesture.dragging or (Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180):
				return
			AudioManager.play_card_select()
			_show_player_profile(cap_p)
		)
		row_panel.add_child(click_row_btn)

		top10_list.add_child(row_panel)


func _build_four_game_modes() -> void:
	pass

func _build_hero_stage() -> void:
	pass

func _build_bottom_nav_dock() -> void:
	pass

func _style_round_icon_button(btn: Button, radius: int) -> void:
	btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var normal = StyleBoxFlat.new()
	normal.bg_color = Color(0.075, 0.20, 0.15, 0.95)
	normal.border_width_left = 1
	normal.border_width_top = 1
	normal.border_width_right = 1
	normal.border_width_bottom = 1
	normal.border_color = Color(0.65, 0.57, 0.32, 0.6)
	normal.corner_radius_top_left = radius
	normal.corner_radius_top_right = radius
	normal.corner_radius_bottom_right = radius
	normal.corner_radius_bottom_left = radius

	var hover = normal.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.16, 0.32, 0.22, 0.98)
	hover.border_color = Color(0.94, 0.78, 0.43, 0.9)

	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", hover)
	btn.add_theme_stylebox_override("focus", hover)
	btn.add_theme_font_size_override("font_size", 18)
	btn.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))

func _style_glass_action_button(btn: Button, radius: int, border_col: Color) -> void:
	btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var normal = StyleBoxFlat.new()
	normal.bg_color = Color(0.07, 0.18, 0.14, 0.96)
	normal.border_width_left = 1
	normal.border_width_top = 1
	normal.border_width_right = 1
	normal.border_width_bottom = 1
	normal.border_color = border_col
	normal.corner_radius_top_left = radius
	normal.corner_radius_top_right = radius
	normal.corner_radius_bottom_right = radius
	normal.corner_radius_bottom_left = radius
	normal.shadow_color = Color(border_col.r, border_col.g, border_col.b, 0.12)
	normal.shadow_size = 6

	var hover = normal.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.15, 0.29, 0.21, 0.98)
	hover.shadow_size = 10
	hover.shadow_color = Color(border_col.r, border_col.g, border_col.b, 0.3)

	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", hover)
	btn.add_theme_stylebox_override("focus", hover)
	btn.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
	btn.add_theme_font_size_override("font_size", 12)

## Hàm dùng chung cho các nút dạng overlay / card / thu nhỏ mở rộng
## Đảm bảo khi click hoặc ở trạng thái đang chọn (focus/pressed) KHÔNG BAO GIỜ bị phủ trắng
func _style_transparent_button(btn: Button, keep_pointer_cursor: bool = true) -> Button:
	if not is_instance_valid(btn):
		return btn
	if UIScaleManager and UIScaleManager.has_method("style_transparent_button"):
		return UIScaleManager.style_transparent_button(btn, keep_pointer_cursor)
	btn.flat = true
	btn.focus_mode = Control.FOCUS_ALL
	if keep_pointer_cursor:
		btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var empty_sb = StyleBoxEmpty.new()
	btn.add_theme_stylebox_override("normal", empty_sb)
	btn.add_theme_stylebox_override("hover", empty_sb)
	btn.add_theme_stylebox_override("pressed", empty_sb)
	btn.add_theme_stylebox_override("focus", empty_sb)
	btn.add_theme_stylebox_override("disabled", empty_sb)
	return btn

func _style_bronze_drum_cta(btn: Button) -> void:
	var normal = StyleBoxFlat.new()
	normal.bg_color = Color(0.17, 0.36, 0.24, 0.98)
	normal.border_width_left = 2
	normal.border_width_top = 2
	normal.border_width_right = 2
	normal.border_width_bottom = 2
	normal.border_color = Color(1.0, 0.86, 0.35, 1.0)
	normal.corner_radius_top_left = 18
	normal.corner_radius_top_right = 18
	normal.corner_radius_bottom_right = 18
	normal.corner_radius_bottom_left = 18
	normal.shadow_color = Color(0.12, 0.27, 0.14, 0.4)
	normal.shadow_size = 14
	normal.shadow_offset = Vector2(0, 5)

	var hover = normal.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.25, 0.46, 0.30, 1.0)
	hover.border_color = Color(1.0, 0.95, 0.55, 1.0)
	hover.shadow_size = 20
	hover.shadow_offset = Vector2(0, 6)

	var pressed = normal.duplicate() as StyleBoxFlat
	pressed.bg_color = Color(0.10, 0.25, 0.17, 1.0)
	pressed.shadow_size = 4
	pressed.shadow_offset = Vector2(0, 2)

	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", pressed)
	btn.add_theme_stylebox_override("focus", hover)

func _toggle_mode_drawer() -> void:
	AudioManager.play_card_select()
	if is_instance_valid(mode_drawer_panel):
		mode_drawer_panel.visible = not mode_drawer_panel.visible
		if mode_drawer_panel.visible:
			mode_drawer_panel.move_to_front()
			if is_instance_valid(hero_dialogue_bubble):
				hero_dialogue_bubble.hide()
			AudioManager.stop_lobby_quote()

func _select_mode(mode_id: String, icon_str: String, title_str: String) -> void:
	AudioManager.play_card_select()
	_set_home_mode(mode_id, title_str)

func _set_home_mode(mode_id: String, title_str: String) -> void:
	current_selected_mode = mode_id
	_battle_card_title_lbl.text = "Hướng dẫn" if mode_id == "tutorial" else "Tìm trận"
	if is_instance_valid(mode_title_lbl):
		mode_title_lbl.text = title_str
	if is_instance_valid(mode_drawer_panel):
		mode_drawer_panel.visible = false

func _on_battle_cta_pressed() -> void:
	AudioManager.play_slash()
	match current_selected_mode:
		"boss_coop":
			_open_expedition()
		"brawl_weekly":
			_start_2v2_matchmaking("brawl_weekly")
		"2v2":
			_start_mode_2v2()
		"dynasty_5":
			_start_mode_dynasty()
		"dynasty_8":
			_start_mode_dynasty()
		"tutorial":
			_start_mode_tutorial()
		_:
			_start_mode_2v2()

func _trigger_hero_interaction() -> void:
	if is_instance_valid(mode_drawer_panel) and mode_drawer_panel.visible:
		return
	if is_instance_valid(hero_dialogue_bubble):
		var display_seconds := 3.8
		if _hero_dialogue_tween and _hero_dialogue_tween.is_valid():
			_hero_dialogue_tween.kill()
		hero_dialogue_bubble.visible = true
		hero_dialogue_bubble.modulate.a = 1.0
		if is_instance_valid(hero_dialogue_label):
			var quotes: Array[String] = HeroDatabase.get_hero_quotes(_active_hero_id) if HeroDatabase and HeroDatabase.has_method("get_hero_quotes") else [
				"Nam quốc sơn hà Nam đế cư!",
				"Quyết chiến vì giang sơn Đại Việt!",
				"Tướng quân đã sẵn sàng xuất trận chưa?"
			]
			var q_idx := randi() % quotes.size()
			if quotes.size() > 1 and q_idx == _last_hero_quote_idx:
				q_idx = (q_idx + 1 + (randi() % (quotes.size() - 1))) % quotes.size()
			_last_hero_quote_idx = q_idx
			hero_dialogue_label.text = quotes[q_idx]
			display_seconds = maxf(display_seconds, AudioManager.play_lobby_quote(_active_hero_id, q_idx))
		var tw = create_tween()
		_hero_dialogue_tween = tw
		tw.tween_property(hero_dialogue_bubble, "scale", Vector2(1.05, 1.05), 0.15)
		tw.tween_property(hero_dialogue_bubble, "scale", Vector2(1.0, 1.0), 0.15)
		tw.tween_interval(display_seconds)
		tw.tween_property(hero_dialogue_bubble, "modulate:a", 0.0, 0.4)
		tw.tween_callback(func():
			if is_instance_valid(hero_dialogue_bubble):
				hero_dialogue_bubble.visible = false
		)

func _exit_tree() -> void:
	AudioManager.stop_lobby_quote()

func _style_secondary_mode_button(btn: Button) -> void:
	var normal = StyleBoxFlat.new()
	normal.bg_color = Color(0.075, 0.19, 0.14, 0.96)
	normal.border_width_left = 1
	normal.border_width_top = 1
	normal.border_width_right = 1
	normal.border_width_bottom = 1
	normal.border_color = Color(0.85, 0.70, 0.22, 0.6)
	normal.corner_radius_top_left = 8
	normal.corner_radius_top_right = 8
	normal.corner_radius_bottom_right = 8
	normal.corner_radius_bottom_left = 8
	var hover = normal.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.16, 0.30, 0.21, 1.0)
	hover.border_color = COLOR_GOLD_ACCENT
	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", normal)
	btn.add_theme_stylebox_override("focus", hover)
	btn.add_theme_color_override("font_color", Color(0.95, 0.92, 0.85, 1.0))
	btn.add_theme_font_size_override("font_size", 12)

func _on_social_connection_established() -> void:
	NetworkClient.register_social_profile()
	NetworkClient.request_friend_list()

func _on_social_list_updated(friends: Array, incoming: Array) -> void:
	_social_friends = friends
	_social_incoming = incoming
	_update_friend_nav_indicator()
	if is_instance_valid(modal_title_label) and modal_title_label.text == "🤝 KẾT BẠN":
		_refresh_friends_modal()

func _on_social_search_completed(results: Array) -> void:
	_social_search_results = results
	if is_instance_valid(modal_title_label) and modal_title_label.text == "🤝 KẾT BẠN":
		_refresh_friends_modal()

func _on_social_error(message: String) -> void:
	if is_instance_valid(modal_title_label) and modal_title_label.text == "🤝 KẾT BẠN":
		_show_friends_modal(message)

func _update_friend_nav_indicator() -> void:
	if is_instance_valid(friend_nav_btn):
		friend_nav_btn.text = "🤝" if _social_incoming.is_empty() else "🤝(%d)" % _social_incoming.size()

func _show_friends_modal(status_text: String = "") -> void:
	if NetworkClient and NetworkClient.is_connected_to_server:
		NetworkClient.register_social_profile()
		NetworkClient.request_friend_list()
	_show_modal("🤝 KẾT BẠN", _build_friends_content(status_text), Vector2(840, 530))

func _refresh_friends_modal() -> void:
	if not is_instance_valid(modal_content_container):
		return
	for child in modal_content_container.get_children():
		child.queue_free()
	modal_content_container.add_child(_build_friends_content())

func _build_friends_content(status_text: String = "") -> Control:
	var show_empty_state := _social_friends.is_empty() and _last_friend_search_query.is_empty()
	var root = VBoxContainer.new()
	root.size_flags_horizontal = SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 12)

	if not show_empty_state:
		var intro = Label.new()
		intro.text = "Tìm Chiến Tướng trực tuyến, gửi lời mời và cùng kề vai chiến đấu."
		intro.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		intro.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		root.add_child(intro)

	var search_row = HBoxContainer.new()
	search_row.add_theme_constant_override("separation", 8)
	var search_input = LineEdit.new()
	search_input.placeholder_text = "Tên hoặc ID Chiến Tướng"
	search_input.size_flags_horizontal = SIZE_EXPAND_FILL
	search_input.add_theme_font_size_override("font_size", 13)
	search_input.clear_button_enabled = true
	search_input.text = _last_friend_search_query
	search_row.add_child(search_input)

	var search_btn = Button.new()
	search_btn.text = "🔎 TÌM"
	search_btn.custom_minimum_size = Vector2(96, 44)
	_style_white_gold_button(search_btn, 7, 3, Vector2(0, 2))
	search_row.add_child(search_btn)
	root.add_child(search_row)

	var execute_search = func(query: String):
		_last_friend_search_query = query.strip_edges()
		if _last_friend_search_query.length() >= 1 and NetworkClient and NetworkClient.is_connected_to_server:
			NetworkClient.search_friends(_last_friend_search_query)
		elif _last_friend_search_query.is_empty():
			_social_search_results.clear()
			_refresh_friends_modal()

	search_btn.pressed.connect(func():
		execute_search.call(search_input.text)
	)

	search_input.text_submitted.connect(func(query: String):
		execute_search.call(query)
	)

	search_input.text_changed.connect(func(new_text: String):
		_last_friend_search_query = new_text.strip_edges()
		if _last_friend_search_query.is_empty():
			_social_search_results.clear()
			_refresh_friends_modal()
			return
		if NetworkClient and NetworkClient.is_connected_to_server:
			NetworkClient.search_friends(_last_friend_search_query)
	)

	if not status_text.is_empty():
		var status = Label.new()
		status.text = "⚠️ " + status_text
		status.add_theme_color_override("font_color", Color(1.0, 0.65, 0.35, 1.0))
		root.add_child(status)

	if show_empty_state:
		var empty_card := _make_row_card(COLOR_GOLD_BORDER, Color("#10272b"), 12)
		var empty_content := VBoxContainer.new()
		empty_content.add_theme_constant_override("separation", 6)
		empty_card.add_child(empty_content)
		var empty_title := _collection_label("Chưa có bạn bè", 16, COLOR_TEXT_GOLD)
		empty_content.add_child(empty_title)
		var hint := _collection_label("Tìm theo tên hoặc ID để gửi lời mời đầu tiên.", 13, COLOR_TEXT_MUTED)
		hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		empty_content.add_child(hint)
		var find_friend := _progress_button(empty_content, "TÌM CHIẾN TƯỚNG", func():
			search_input.grab_focus()
			modal_scroll.ensure_control_visible(search_input)
		)
		find_friend.name = "FriendsEmptySearch"
		find_friend.size_flags_horizontal = SIZE_SHRINK_BEGIN
		find_friend.custom_minimum_size.y = maxf(find_friend.custom_minimum_size.y, 44.0)
		root.add_child(empty_card)

	if not _social_search_results.is_empty():
		var result_title = Label.new()
		result_title.text = "🔍 KẾT QUẢ TÌM KIẾM (%d)" % _social_search_results.size()
		result_title.add_theme_font_size_override("font_size", 15)
		result_title.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		root.add_child(result_title)
		for player in _social_search_results:
			root.add_child(_build_friend_row(player, false, false))
	elif not _last_friend_search_query.is_empty():
		var no_res_lbl = Label.new()
		no_res_lbl.text = "Không tìm thấy Chiến Tướng nào với từ khóa: '%s'" % _last_friend_search_query
		no_res_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		no_res_lbl.add_theme_font_size_override("font_size", 12)
		root.add_child(no_res_lbl)

	var pending_title = Label.new()
	pending_title.text = "LỜI MỜI ĐẾN (%d)" % _social_incoming.size()
	pending_title.add_theme_font_size_override("font_size", 15)
	pending_title.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	root.add_child(pending_title)
	if _social_incoming.is_empty():
		var empty_pending = Label.new()
		empty_pending.text = "Chưa có lời mời kết bạn."
		empty_pending.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		root.add_child(empty_pending)
	else:
		for request in _social_incoming:
			root.add_child(_build_friend_row(request, true, false))

	# Filtered friends
	var display_friends: Array = []
	if _last_friend_search_query.is_empty():
		display_friends = _social_friends
	else:
		for f in _social_friends:
			var fname = str(f.get("userName", ""))
			var fuid = str(f.get("userId", ""))
			if VietnameseSearch.matches(fname, _last_friend_search_query) or VietnameseSearch.matches(fuid, _last_friend_search_query):
				display_friends.append(f)

	if show_empty_state:
		return root

	var friend_title = Label.new()
	if _last_friend_search_query.is_empty():
		friend_title.text = "BẠN BÈ (%d)" % _social_friends.size()
	else:
		friend_title.text = "BẠN BÈ PHÙ HỢP (%d / %d)" % [display_friends.size(), _social_friends.size()]
	friend_title.add_theme_font_size_override("font_size", 15)
	friend_title.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	root.add_child(friend_title)

	if _social_friends.is_empty():
		var empty_friends = Label.new()
		empty_friends.text = "Chưa có bạn bè."
		empty_friends.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		root.add_child(empty_friends)
	elif display_friends.is_empty():
		var no_friends_match = Label.new()
		no_friends_match.text = "Không có người bạn nào khớp với từ khóa tìm kiếm."
		no_friends_match.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		root.add_child(no_friends_match)
	else:
		for player in display_friends:
			root.add_child(_build_friend_row(player, false, true))
	return root

func _build_friend_row(data: Dictionary, is_incoming: bool, is_friend: bool) -> PanelContainer:
	var panel = PanelContainer.new()
	var style = StyleBoxFlat.new()
	style.bg_color = Color(0.075, 0.19, 0.14, 0.96)
	style.border_width_left = 1
	style.border_width_top = 1
	style.border_width_right = 1
	style.border_width_bottom = 1
	style.border_color = COLOR_GOLD_BORDER
	style.corner_radius_top_left = 8
	style.corner_radius_top_right = 8
	style.corner_radius_bottom_left = 8
	style.corner_radius_bottom_right = 8
	panel.add_theme_stylebox_override("panel", style)
	var row = HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	panel.add_child(row)
	var name = Label.new()
	name.size_flags_horizontal = SIZE_EXPAND_FILL
	var display_name = str(data.get("fromUserName", data.get("userName", "Chiến Tướng")))
	var level = int(data.get("level", 1))
	name.text = "👤 %s (Lv.%d)" % [display_name, level]
	name.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	name.add_theme_font_size_override("font_size", 14)
	row.add_child(name)
	if is_incoming:
		var accept_btn = Button.new()
		accept_btn.text = "ĐỒNG Ý"
		_style_white_gold_button(accept_btn, 6, 2, Vector2(0, 1))
		accept_btn.pressed.connect(func(): NetworkClient.respond_friend_request(str(data.get("requestId", "")), true))
		row.add_child(accept_btn)
		var decline_btn = Button.new()
		decline_btn.text = "TỪ CHỐI"
		_style_white_gold_button(decline_btn, 6, 2, Vector2(0, 1))
		decline_btn.pressed.connect(func(): NetworkClient.respond_friend_request(str(data.get("requestId", "")), false))
		row.add_child(decline_btn)
	elif is_friend:
		var online = Label.new()
		online.text = "● ONLINE" if bool(data.get("online", false)) else "○ NGOẠI TUYẾN"
		online.add_theme_color_override("font_color", Color(0.35, 0.95, 0.55, 1.0) if bool(data.get("online", false)) else COLOR_TEXT_MUTED)
		row.add_child(online)
	else:
		var online = Label.new()
		online.text = "● ONLINE" if bool(data.get("online", false)) else "○ NGOẠI TUYẾN"
		online.add_theme_color_override("font_color", Color(0.35, 0.95, 0.55, 1.0) if bool(data.get("online", false)) else COLOR_TEXT_MUTED)
		row.add_child(online)
		var add_btn = Button.new()
		add_btn.text = "KẾT BẠN"
		_style_white_gold_button(add_btn, 6, 2, Vector2(0, 1))
		add_btn.pressed.connect(func(): NetworkClient.send_friend_request(str(data.get("userId", ""))))
		row.add_child(add_btn)
	return panel

func _build_modal_layer() -> void:
	modal_overlay = ColorRect.new()
	modal_overlay.set_anchors_preset(PRESET_FULL_RECT)
	modal_overlay.color = Color(0.02, 0.04, 0.08, 0.75)
	modal_overlay.z_index = 250
	modal_overlay.visible = false
	add_child(modal_overlay)

	# Click outside to close
	modal_overlay.gui_input.connect(func(event: InputEvent):
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			if is_matchmaking_active:
				return
			if is_instance_valid(modal_panel):
				var rect = modal_panel.get_global_rect()
				if rect.has_point(event.global_position):
					return
			_hide_modal()
	)

	modal_panel = PanelContainer.new()
	modal_panel.mouse_filter = Control.MOUSE_FILTER_STOP
	modal_panel.custom_minimum_size = Vector2(840, 530)
	modal_panel.set_anchors_preset(PRESET_CENTER)
	modal_panel.grow_horizontal = GROW_DIRECTION_BOTH
	modal_panel.grow_vertical = GROW_DIRECTION_BOTH

	var mp_style = StyleBoxFlat.new()
	mp_style.bg_color = Color(0.055, 0.15, 0.115, 0.98) # Jade lacquer modal
	mp_style.border_width_left = 3
	mp_style.border_width_top = 3
	mp_style.border_width_right = 3
	mp_style.border_width_bottom = 3
	mp_style.border_color = COLOR_GOLD_PRIMARY
	mp_style.corner_radius_top_left = 14
	mp_style.corner_radius_top_right = 14
	mp_style.corner_radius_bottom_right = 14
	mp_style.corner_radius_bottom_left = 14
	mp_style.shadow_color = Color(0, 0, 0, 0.75)
	mp_style.shadow_size = 24
	mp_style.shadow_offset = Vector2(0, 10)
	modal_panel.add_theme_stylebox_override("panel", mp_style)
	modal_overlay.add_child(modal_panel)
	modal_overlay.resized.connect(_fit_modal_to_viewport)

	var m_vbox = VBoxContainer.new()
	m_vbox.set_anchors_preset(PRESET_FULL_RECT)
	m_vbox.offset_left = 18
	m_vbox.offset_right = -18
	m_vbox.offset_top = 16
	m_vbox.offset_bottom = -16
	m_vbox.add_theme_constant_override("separation", 10)
	modal_panel.add_child(m_vbox)

	# Modal Header
	var m_hdr = HBoxContainer.new()
	modal_title_label = Label.new()
	modal_title_label.text = "THÔNG TIN CHI TIẾT"
	modal_title_label.size_flags_horizontal = SIZE_EXPAND_FILL
	modal_title_label.add_theme_font_size_override("font_size", 20)
	modal_title_label.add_theme_color_override("font_color", Color(1.0, 0.88, 0.38, 1.0))
	m_hdr.add_child(modal_title_label)

	var close_btn = Button.new()
	close_btn.custom_minimum_size = Vector2(36, 36)
	close_btn.text = "✖"
	_style_white_gold_button(close_btn, 8, 4, Vector2(0, 2))
	close_btn.pressed.connect(_hide_modal)
	m_hdr.add_child(close_btn)
	m_vbox.add_child(m_hdr)

	var m_div = ColorRect.new()
	m_div.custom_minimum_size = Vector2(0, 2)
	m_div.color = COLOR_GOLD_PRIMARY
	m_vbox.add_child(m_div)

	# Modal Scroll Container for content
	modal_scroll = ScrollContainer.new()
	modal_scroll.size_flags_vertical = SIZE_EXPAND_FILL
	modal_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED

	modal_content_container = VBoxContainer.new()
	modal_content_container.size_flags_horizontal = SIZE_EXPAND_FILL
	modal_content_container.add_theme_constant_override("separation", 10)
	modal_scroll.add_child(modal_content_container)
	m_vbox.add_child(modal_scroll)

# --- Button Styling Helpers with Prominent Shadows ---
func _style_white_gold_button(btn: Button, corner_radius: int = 8, shadow_size: int = 5, shadow_offset: Vector2 = Vector2(0, 3)) -> void:
	# Normal StyleBox
	var normal = StyleBoxFlat.new()
	normal.bg_color = COLOR_WHITE_BASE
	normal.border_width_left = 2
	normal.border_width_top = 2
	normal.border_width_right = 2
	normal.border_width_bottom = 2
	normal.border_color = COLOR_GOLD_BORDER
	normal.corner_radius_top_left = corner_radius
	normal.corner_radius_top_right = corner_radius
	normal.corner_radius_bottom_right = corner_radius
	normal.corner_radius_bottom_left = corner_radius
	normal.shadow_color = COLOR_SHADOW
	normal.shadow_size = shadow_size
	normal.shadow_offset = shadow_offset
	normal.content_margin_left = 10
	normal.content_margin_right = 10
	normal.content_margin_top = 4
	normal.content_margin_bottom = 4

	# Hover StyleBox
	var hover = normal.duplicate() as StyleBoxFlat
	hover.bg_color = COLOR_WHITE_HOVER
	hover.border_color = COLOR_GOLD_ACCENT
	hover.shadow_color = COLOR_SHADOW_DEEP
	hover.shadow_size = shadow_size + 3
	hover.shadow_offset = shadow_offset + Vector2(0, 1)

	# Pressed StyleBox
	var pressed = normal.duplicate() as StyleBoxFlat
	pressed.bg_color = COLOR_WHITE_PRESSED
	pressed.shadow_size = 2
	pressed.shadow_offset = Vector2(0, 1)

	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", pressed)
	btn.add_theme_stylebox_override("focus", hover)

	btn.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	btn.add_theme_color_override("font_hover_color", Color(1.0, 0.92, 0.45, 1.0))
	btn.add_theme_color_override("font_pressed_color", Color(0.85, 0.70, 0.25, 1.0))
	btn.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.8))
	btn.add_theme_constant_override("shadow_offset_x", 1)
	btn.add_theme_constant_override("shadow_offset_y", 1)

func _style_white_gold_action_button(btn: Button) -> void:
	# Prominent CTA Button on Mode Cards
	var normal = StyleBoxFlat.new()
	normal.bg_color = Color(0.96, 0.80, 0.28, 1.0) # Radiant Gold fill
	normal.border_width_left = 2
	normal.border_width_top = 2
	normal.border_width_right = 2
	normal.border_width_bottom = 2
	normal.border_color = Color(0.72, 0.54, 0.12, 1.0)
	normal.corner_radius_top_left = 8
	normal.corner_radius_top_right = 8
	normal.corner_radius_bottom_right = 8
	normal.corner_radius_bottom_left = 8
	normal.shadow_color = COLOR_SHADOW_DEEP
	normal.shadow_size = 6
	normal.shadow_offset = Vector2(0, 4)

	var hover = normal.duplicate() as StyleBoxFlat
	hover.bg_color = Color(1.0, 0.88, 0.38, 1.0)
	hover.shadow_size = 8
	hover.shadow_offset = Vector2(0, 5)

	var pressed = normal.duplicate() as StyleBoxFlat
	pressed.bg_color = Color(0.88, 0.72, 0.22, 1.0)
	pressed.shadow_size = 2
	pressed.shadow_offset = Vector2(0, 1)

	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", pressed)
	btn.add_theme_stylebox_override("focus", hover)

	btn.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	btn.add_theme_color_override("font_hover_color", Color(0.18, 0.12, 0.02, 1.0))
	btn.add_theme_color_override("font_pressed_color", Color(0.06, 0.04, 0.01, 1.0))
	btn.add_theme_font_size_override("font_size", 14)

func _format_number(num: int) -> String:
	var s = str(abs(num))
	var res = ""
	var cnt = 0
	for i in range(s.length() - 1, -1, -1):
		res = s[i] + res
		cnt += 1
		if cnt % 3 == 0 and i > 0:
			res = "," + res
	if num < 0:
		res = "-" + res
	return res

# --- Data Loading ---
func _refresh_user_profile_ui() -> void:
	_load_user_data()

func _load_user_data() -> void:
	if AuthManager:
		_update_tutorial_mode_visibility()
		var name_str = AuthManager.current_user_name
		if name_str == "" or name_str == "Đại Tướng Quân":
			if AuthManager.current_user_email != "":
				name_str = AuthManager.current_user_email.split("@")[0].to_upper()
			else:
				name_str = "LÝ THƯỜNG KIỆT"
		if is_instance_valid(player_name_label):
			player_name_label.text = name_str

		if is_instance_valid(level_badge_label):
			level_badge_label.text = "Lv.%d" % AuthManager.current_level

		var mil_info = AuthManager.get_military_rank_info()
		if is_instance_valid(rank_label):
			rank_label.text = "Quân Hàm: %s (%d/%dđ)" % [mil_info["full_name"], mil_info["points"], mil_info["next_min"]]

		var next_exp = AuthManager.get_exp_to_next_level()
		if is_instance_valid(exp_bar):
			exp_bar.max_value = next_exp
			exp_bar.value = AuthManager.current_exp
		if is_instance_valid(exp_text_label):
			exp_text_label.text = "%d/%d EXP" % [AuthManager.current_exp, next_exp]

		current_silver = AuthManager.current_silver
		current_gold = AuthManager.current_gold
		current_hero_tickets = AuthManager.current_hero_tickets
		current_skin_tickets = AuthManager.current_skin_tickets
		if is_instance_valid(silver_label):
			silver_label.text = _format_number(current_silver)
		if is_instance_valid(gold_label):
			gold_label.text = _format_number(current_gold)
		if is_instance_valid(ticket_label):
			ticket_label.text = "%s Vé" % _format_number(current_hero_tickets)

		# Cập nhật ảnh Danh Tướng trung tâm và avatar cạnh tên theo Hình Nền Hồ Sơ (mặc định Lý Thường Kiệt #47)
		var bg_hero_id: int = AuthManager.current_profile_bg if AuthManager else 0
		_select_hero_by_id(bg_hero_id if bg_hero_id > 0 else 47)
		_update_quest_nav_indicator()
		_refresh_inventory_content()
		_update_mail_badge()
		_update_checkin_button_status()

func _update_tutorial_mode_visibility() -> void:
	if not is_instance_valid(tutorial_mode_btn):
		return
	tutorial_mode_btn.visible = true

# --- Ambient Particle Embers ---
func _start_ambient_effects() -> void:
	for i in range(16):
		var ember = ColorRect.new()
		var s = randf_range(3.0, 6.0)
		ember.custom_minimum_size = Vector2(s, s)
		ember.color = Color(1.0, randf_range(0.7, 0.9), 0.3, randf_range(0.3, 0.7))
		ember.position = Vector2(randf_range(0, 1280), randf_range(0, 720))
		ember.set_meta("speed_y", randf_range(20.0, 50.0))
		ember.set_meta("drift_x", randf_range(-15.0, 15.0))
		embers_layer.add_child(ember)
		ember_particles.append(ember)

func _find_scroll_container_at(node: Node, pos: Vector2) -> ScrollContainer:
	if node is Control:
		if not node.is_visible_in_tree() or (node.clip_contents and not node.get_global_rect().has_point(pos)):
			return null
	var children := node.get_children()
	children.reverse()
	for child in children:
		var found := _find_scroll_container_at(child, pos)
		if found:
			return found
	if node is ScrollContainer and node.get_global_rect().has_point(pos):
		return node
	return null

func _input(event: InputEvent) -> void:
	var target: ScrollContainer
	if (event is InputEventScreenTouch or (event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT)) and event.pressed:
		var layer: Control = self
		for overlay in [_hero_detail_overlay, modal_overlay, _gacha_reveal_layer, _fullscreen_heroes_panel, _fullscreen_than_dien_panel]:
			if is_instance_valid(overlay) and overlay.is_visible_in_tree():
				layer = overlay
				break
		target = _find_scroll_container_at(layer, event.position)
	if _scroll_gesture.update(event, target):
		get_viewport().set_input_as_handled()

func _process(delta: float) -> void:
	for p in ember_particles:
		var pos = p.position
		pos.y -= p.get_meta("speed_y") * delta
		pos.x += p.get_meta("drift_x") * delta * sin(Time.get_ticks_msec() * 0.002)
		if pos.y < -10:
			pos.y = 730
			pos.x = randf_range(0, 1280)
		p.position = pos

# --- Scene Navigation ---
func _start_mode_tutorial() -> void:
	if NetworkClient and NetworkClient.has_active_match():
		_check_active_match_reconnect()
		return
	get_tree().change_scene_to_file("res://scenes/tutorial_battle.tscn")

func _start_mode_dynasty() -> void:
	_start_2v2_matchmaking(current_selected_mode)

func _start_mode_2v2() -> void:
	_start_2v2_matchmaking()

func _start_mode_national_war() -> void:
	_show_modal("QUỐC CHIẾN BỐN CÕI", _build_national_war_content())

func _on_profile_clicked() -> void:
	AudioManager.play_card_select()
	_show_player_profile({})

func _show_player_profile(player_data: Dictionary = {}) -> void:
	var my_uid = AuthManager.current_user_id if AuthManager else ""
	var p_uid = str(player_data.get("user_id", ""))
	var my_name = AuthManager.current_user_name if AuthManager else ""
	var p_name = str(player_data.get("name", ""))
	var is_self = player_data.is_empty() or (not my_uid.is_empty() and p_uid == my_uid) or (my_uid.is_empty() and not my_name.is_empty() and p_name == my_name)

	# If viewing another player, check if we have richer data in _leaderboard_cached_players
	if not is_self and not player_data.is_empty():
		for p in _leaderboard_cached_players:
			if not (p is Dictionary):
				continue
			var cached_uid = str(p.get("user_id", ""))
			var cached_name = str(p.get("name", ""))
			if (not p_uid.is_empty() and cached_uid == p_uid) or (p_uid.is_empty() and cached_name == p_name):
				for k in ["wins", "losses", "rank_stars", "rank_acc", "military_points", "generals_count", "exp", "level", "title", "profile_bg", "rank_index"]:
					if not player_data.has(k) or int(player_data.get(k, 0)) == 0:
						if p.has(k) and int(p.get(k, 0)) != 0:
							player_data[k] = p[k]
				if str(player_data.get("profile_bg_skin", "")).is_empty() or str(player_data.get("profile_bg_skin", "")) == "default":
					var cached_skin := str(p.get("profile_bg_skin", p.get("profileBgSkinId", "")))
					if not cached_skin.is_empty() and cached_skin != "default":
						player_data["profile_bg_skin"] = cached_skin
				break

	var title_text = "HỒ SƠ TƯỚNG QUÂN" if is_self else ("HỒ SƠ: %s" % str(player_data.get("name", "Đại Tướng Quân")).to_upper())
	_show_modal(title_text, _build_profile_content(player_data))

func _show_title_selection_modal() -> void:
	_show_modal("DANH HIỆU TƯỚNG QUÂN", _build_title_selection_content())

func _show_profile_bg_selection_modal() -> void:
	_show_modal("CHỌN NỀN HỒ SƠ TƯỚNG", _build_profile_bg_selection_content())

# --- Modal System ---
func _cancel_matchmaking_internal() -> void:
	mm_is_cancelled = true
	is_matchmaking_active = false
	if NetworkClient and NetworkClient.has_method("send_matchmaking_stop"):
		NetworkClient.send_matchmaking_stop()
	var my_uid = mm_session_user_id
	if my_uid.is_empty() and AppwriteMatchmaking:
		my_uid = AppwriteMatchmaking.my_session_user_id
	if my_uid.is_empty() and AuthManager:
		my_uid = AuthManager.current_user_id
	if mm_is_host and mm_active_room_id != "":
		AppwriteMatchmaking.delete_room(mm_active_room_id)
	elif mm_active_room_id != "" and my_uid != "":
		AppwriteMatchmaking.leave_room_slot(mm_active_room_id, my_uid)

## Giữ đồng bộ z_index và thứ tự node con để overlay lớp trên luôn hiển thị và nhận thao tác chuột/chạm trước lớp dưới.
func _sync_overlay_order() -> void:
	var toast: Node = get_node_or_null("HeroUpgradeToast")
	var layers: Array = [
		{"node": _fullscreen_heroes_panel, "z": 85},
		{"node": _fullscreen_than_dien_panel, "z": 85},
		{"node": _gacha_reveal_layer, "z": 120},
		{"node": modal_overlay, "z": 250},
		{"node": levelup_overlay, "z": 280},
		{"node": toast, "z": 300}
	]
	for item in layers:
		var n = item["node"]
		if n != null and is_instance_valid(n):
			if n is CanvasItem:
				(n as CanvasItem).z_index = int(item["z"])
			n.move_to_front()

func _close_mode_drawer() -> void:
	if is_instance_valid(mode_drawer_panel):
		mode_drawer_panel.visible = false

func _hide_modal_immediate() -> void:
	_modal_open_seq += 1
	if _modal_tween != null and _modal_tween.is_valid():
		_modal_tween.kill()
		_modal_tween = null
	_close_mode_drawer()
	if is_instance_valid(modal_overlay):
		modal_overlay.visible = false
	if is_instance_valid(modal_panel):
		modal_panel.scale = Vector2.ONE
		modal_panel.modulate.a = 1.0
		modal_panel.custom_minimum_size = Vector2(840, 530)
	if is_instance_valid(modal_scroll):
		modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		modal_scroll.scroll_vertical = 0
	if is_instance_valid(modal_content_container):
		for child in modal_content_container.get_children():
			child.queue_free()

func _fit_modal_to_viewport() -> void:
	if not modal_overlay.visible or _modal_preferred_size == Vector2.ZERO:
		return
	var available := (modal_overlay.size - Vector2(24, 28)).max(Vector2.ZERO)
	modal_panel.size = _modal_preferred_size.min(available)
	modal_panel.position = (modal_overlay.size - modal_panel.size) * 0.5

func _show_modal(title_text: String, content_node: Node, preferred_size := Vector2.ZERO) -> void:
	if is_matchmaking_active and not title_text.begins_with("⚔️ TÌM TRẬN"):
		_cancel_matchmaking_internal()

	_modal_open_seq += 1
	if _modal_tween != null and _modal_tween.is_valid():
		_modal_tween.kill()
		_modal_tween = null

	_close_mode_drawer()

	var prev_title := modal_title_label.text if is_instance_valid(modal_title_label) else ""
	AudioManager.play_card_draw()
	if is_instance_valid(modal_title_label):
		modal_title_label.text = title_text
	if prev_title != title_text and is_instance_valid(modal_scroll):
		modal_scroll.scroll_vertical = 0

	# Clear previous content
	if is_instance_valid(modal_content_container):
		for child in modal_content_container.get_children():
			child.queue_free()

		if content_node:
			modal_content_container.add_child(content_node)

	if is_instance_valid(modal_overlay):
		modal_overlay.visible = true
	_sync_overlay_order()
	var restore_default_size := _modal_preferred_size != Vector2.ZERO and preferred_size == Vector2.ZERO
	_modal_preferred_size = preferred_size
	modal_content_container.size_flags_vertical = SIZE_EXPAND_FILL if preferred_size != Vector2.ZERO else SIZE_FILL
	if is_instance_valid(modal_panel):
		if preferred_size != Vector2.ZERO:
			var title_padding := StyleBoxEmpty.new()
			title_padding.content_margin_left = 10
			modal_title_label.add_theme_stylebox_override("normal", title_padding)
			modal_panel.custom_minimum_size = Vector2.ZERO
			modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
			_fit_modal_to_viewport()
		elif title_text.begins_with("⚔️ TÌM TRẬN") or title_text == "TRẬN ĐẤU ĐANG DIỄN RA":
			modal_panel.custom_minimum_size = Vector2(580, 310)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		elif title_text.begins_with("HỒ SƠ") or title_text.begins_with("CHỌN NỀN"):
			modal_panel.custom_minimum_size = Vector2(1060, 600)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		elif title_text.begins_with("🏰 PHÒNG"):
			var is_eight_player_room := title_text.contains("VƯƠNG TRIỀU 8")
			modal_panel.custom_minimum_size = Vector2(960, 610 if is_eight_player_room else 520)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		elif title_text.begins_with("📅 LỊCH ĐIỂM DANH"):
			modal_panel.custom_minimum_size = Vector2(980, 640)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		elif title_text == "TRÂN BẢO CÁC":
			modal_panel.custom_minimum_size = Vector2(1100, 640)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		elif title_text.begins_with("TÚI ĐỒ"):
			modal_panel.custom_minimum_size = Vector2(980, 590)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		elif title_text == "BẢNG PHONG THẦN" or title_text.begins_with("SỰ KIỆN"):
			modal_panel.custom_minimum_size = Vector2(880, 560)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		elif title_text in ["HỘ QUỐC CÔNG BOSS","QUÂN ĐOÀN"]:
			modal_panel.custom_minimum_size = Vector2(1060, 635) if UIScaleManager.is_mobile_mode() else Vector2(840, 570)
			modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		elif title_text == "QUÂN LỆNH TRIỀU ĐÌNH":
			modal_panel.custom_minimum_size = Vector2(880, 560)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		else:
			modal_panel.custom_minimum_size = Vector2(840, 530)
			if is_instance_valid(modal_scroll):
				modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		if restore_default_size:
			modal_title_label.remove_theme_stylebox_override("normal")
			modal_panel.reset_size()
			modal_panel.position = (modal_overlay.size - modal_panel.size) * 0.5
		modal_panel.scale = Vector2(0.9, 0.9)
		modal_panel.modulate.a = 0.0
		var tw = create_tween().set_parallel(true)
		_modal_tween = tw
		tw.tween_property(modal_panel, "scale", Vector2(1.0, 1.0), 0.2).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tw.tween_property(modal_panel, "modulate:a", 1.0, 0.15)

func _hide_modal() -> void:
	if is_matchmaking_active:
		_cancel_matchmaking_internal()
	if not _active_custom_room.is_empty():
		_leave_active_custom_room()

	_modal_open_seq += 1
	var hide_seq: int = _modal_open_seq
	if _modal_tween != null and _modal_tween.is_valid():
		_modal_tween.kill()
		_modal_tween = null

	AudioManager.play_card_select()
	if is_instance_valid(modal_panel):
		var tw = create_tween().set_parallel(true)
		_modal_tween = tw
		tw.tween_property(modal_panel, "scale", Vector2(0.9, 0.9), 0.15)
		tw.tween_property(modal_panel, "modulate:a", 0.0, 0.15)
		await tw.finished
		if _modal_open_seq != hide_seq:
			return
		_modal_tween = null
	if is_instance_valid(modal_overlay):
		modal_overlay.visible = false
	if is_instance_valid(modal_panel):
		modal_panel.scale = Vector2.ONE
		modal_panel.modulate.a = 1.0
		modal_panel.custom_minimum_size = Vector2(840, 530)
		if is_instance_valid(modal_scroll):
			modal_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	if is_instance_valid(modal_content_container):
		for child in modal_content_container.get_children():
			child.queue_free()

func _check_active_match_reconnect() -> void:
	if not NetworkClient:
		return
	if NetworkClient.has_active_match():
		var match_data = NetworkClient.get_active_match()
		if not match_data.is_empty():
			await get_tree().create_timer(0.35).timeout
			_show_modal("TRẬN ĐẤU ĐANG DIỄN RA", _build_reconnect_prompt_content(match_data))

func _build_reconnect_prompt_content(match_data: Dictionary) -> Control:
	var container = VBoxContainer.new()
	container.add_theme_constant_override("separation", 18)
	container.alignment = BoxContainer.ALIGNMENT_CENTER

	var r_id = str(match_data.get("roomId", ""))
	var seat = int(match_data.get("seat", 1))
	var mode_id = str(match_data.get("modeId", "2v2"))
	var mode_name = "Loạn Đấu Tuần" if mode_id == "brawl_weekly" else "Đấu Trường 2v2" if mode_id == "2v2" else ("Vương Triều 5 Người" if mode_id == "dynasty_5" else ("Vương Triều 8 Người" if mode_id == "dynasty_8" else mode_id))

	var icon_lbl = Label.new()
	icon_lbl.text = "⚡ ⚔️ 🤖"
	icon_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	icon_lbl.add_theme_font_size_override("font_size", 32)
	container.add_child(icon_lbl)

	var msg_lbl = Label.new()
	msg_lbl.text = "Bạn có một trận đấu đang diễn ra chưa kết thúc!\n\nPhòng: [ %s ] | Chế độ: %s | Ghế của bạn: %d\n\nHiện tại Bot AI đang tạm thời đánh thay bạn để trận đấu không bị gián đoạn.\nBạn có muốn vào lại để tiếp tục trận chiến?" % [r_id, mode_name, seat]
	msg_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	msg_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	msg_lbl.add_theme_font_size_override("font_size", 14)
	msg_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	container.add_child(msg_lbl)

	var btn_hbox = HBoxContainer.new()
	btn_hbox.add_theme_constant_override("separation", 24)
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER

	# Reconnect button
	var rejoin_btn = Button.new()
	rejoin_btn.text = "⚡ VÀO LẠI TRẬN"
	rejoin_btn.custom_minimum_size = Vector2(200, 48)
	var rejoin_style = StyleBoxFlat.new()
	rejoin_style.bg_color = COLOR_GOLD_PRIMARY
	rejoin_style.corner_radius_top_left = 8
	rejoin_style.corner_radius_top_right = 8
	rejoin_style.corner_radius_bottom_left = 8
	rejoin_style.corner_radius_bottom_right = 8
	rejoin_btn.add_theme_stylebox_override("normal", rejoin_style)
	rejoin_btn.add_theme_color_override("font_color", Color(0.1, 0.08, 0.02, 1.0))
	rejoin_btn.add_theme_font_size_override("font_size", 15)
	rejoin_btn.pressed.connect(func():
		_hide_modal()
		_rejoin_active_match(match_data)
	)
	btn_hbox.add_child(rejoin_btn)

	# Abandon button
	var abandon_btn = Button.new()
	abandon_btn.text = "✕ BỎ TRẬN"
	abandon_btn.custom_minimum_size = Vector2(160, 48)
	var abandon_style = StyleBoxFlat.new()
	abandon_style.bg_color = Color(0.3, 0.12, 0.12, 0.9)
	abandon_style.border_width_left = 1
	abandon_style.border_width_top = 1
	abandon_style.border_width_right = 1
	abandon_style.border_width_bottom = 1
	abandon_style.border_color = Color(0.8, 0.25, 0.25, 0.8)
	abandon_style.corner_radius_top_left = 8
	abandon_style.corner_radius_top_right = 8
	abandon_style.corner_radius_bottom_left = 8
	abandon_style.corner_radius_bottom_right = 8
	abandon_btn.add_theme_stylebox_override("normal", abandon_style)
	abandon_btn.add_theme_color_override("font_color", Color(0.95, 0.75, 0.75, 1.0))
	abandon_btn.add_theme_font_size_override("font_size", 14)
	abandon_btn.pressed.connect(func():
		if NetworkClient:
			NetworkClient.clear_active_match()
		_hide_modal()
	)
	btn_hbox.add_child(abandon_btn)

	container.add_child(btn_hbox)
	return container

func _rejoin_active_match(match_data: Dictionary) -> void:
	var r_id = str(match_data.get("roomId", ""))
	var seat = int(match_data.get("seat", 1))
	var mode_id = str(match_data.get("modeId", "2v2"))
	var draft_slots = match_data.get("draftSlots", [])
	var resume_draft := str(match_data.get("phase", "")) == "draft"
	if not match_data.has("phase") and draft_slots is Array and not draft_slots.is_empty():
		# Older draft saves contain lobby seats. Battle saves contain chosenHero.
		resume_draft = draft_slots.all(func(s): return s is Dictionary and not s.has("chosenHero"))
	if NetworkClient:
		NetworkClient.pending_draft_opening = false
		NetworkClient.room_id = r_id
		NetworkClient.my_seat = seat
		NetworkClient.active_mode_id = mode_id
	if AppwriteMatchmaking:
		AppwriteMatchmaking.current_room = {
			"roomId": r_id,
			"modeId": mode_id,
			"draft_slots": draft_slots
		}
		if draft_slots is Array and not draft_slots.is_empty():
			AppwriteMatchmaking.draft_slots = draft_slots
		if resume_draft:
			AppwriteMatchmaking.current_room["slots"] = draft_slots
			AppwriteMatchmaking.current_room["status"] = "STARTED"
			for s in draft_slots:
				if int(s.get("seatNumber", 0)) == seat:
					AppwriteMatchmaking.my_session_user_id = str(s.get("userId", ""))
					AppwriteMatchmaking.my_session_user_name = str(s.get("userName", ""))
					break
	if resume_draft:
		get_tree().change_scene_to_file("res://scenes/hero_select.tscn")
		return
	get_tree().change_scene_to_file("res://scenes/battle_2v2.tscn")

# --- EXP Animation & Level Up System ---
func _check_pending_exp_gain(on_done := Callable()) -> void:
	if AuthManager and not AuthManager.pending_exp_gain.is_empty():
		var p_gain = AuthManager.pending_exp_gain.duplicate()
		AuthManager.pending_exp_gain.clear()
		await get_tree().create_timer(0.4).timeout
		if p_gain.get("show_modal", false):
			_show_level_up_modal(p_gain.get("old_level", 1), p_gain.get("new_level", 2), on_done)
			return
	if on_done.is_valid():
		on_done.call()

func gain_exp_animated(amount: int, on_finished: Callable = Callable()) -> void:
	if not AuthManager:
		if on_finished.is_valid(): on_finished.call()
		return
	var start_lvl = AuthManager.current_level
	var start_exp = AuthManager.current_exp
	_run_exp_animation_loop(start_lvl, start_exp, amount, on_finished)

func _run_exp_animation_loop(lvl: int, cur_exp: int, remaining: int, on_finished: Callable = Callable()) -> void:
	var req = AuthManager.get_exp_required_for_level(lvl + 1)
	if is_instance_valid(exp_bar):
		exp_bar.max_value = req
		exp_bar.value = cur_exp
	if is_instance_valid(exp_text_label):
		exp_text_label.text = "%d/%d EXP" % [cur_exp, req]
	if is_instance_valid(level_badge_label):
		level_badge_label.text = " CẤP %d " % lvl

	var target_exp = cur_exp + remaining
	if target_exp < req:
		var last_tick = cur_exp
		var tw = create_tween()
		var fill_dur = clampf(float(remaining) * 0.05, 0.4, 1.2)
		tw.tween_method(func(val: float):
			if is_instance_valid(exp_bar): exp_bar.value = val
			var int_v = int(val)
			if is_instance_valid(exp_text_label): exp_text_label.text = "%d/%d EXP" % [int_v, req]
			if int_v > last_tick:
				last_tick = int_v
				var progress = float(int_v) / float(req)
				AudioManager.play_exp_tick(lerpf(1.0, 1.45, progress), -2.0)
		, float(cur_exp), float(target_exp), fill_dur).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

		tw.tween_callback(func():
			AuthManager.current_level = lvl
			AuthManager.current_exp = target_exp
			AuthManager.save_session()
			AuthManager.save_profile_to_appwrite()
			_load_user_data()
			if on_finished.is_valid(): on_finished.call()
		)
	else:
		var last_tick = cur_exp
		var tw = create_tween()
		var to_full = req - cur_exp
		var fill_dur = clampf(float(to_full) * 0.045, 0.4, 1.0)
		tw.tween_method(func(val: float):
			if is_instance_valid(exp_bar): exp_bar.value = val
			var int_v = int(val)
			if is_instance_valid(exp_text_label): exp_text_label.text = "%d/%d EXP" % [int_v, req]
			if int_v > last_tick:
				last_tick = int_v
				var progress = float(int_v) / float(req)
				AudioManager.play_exp_tick(lerpf(1.0, 1.5, progress), -2.0)
		, float(cur_exp), float(req), fill_dur).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

		tw.tween_callback(func():
			if is_instance_valid(exp_bar):
				var flash_tw = create_tween()
				flash_tw.tween_property(exp_bar, "modulate", Color(1.8, 1.6, 0.8, 1.0), 0.15)
				flash_tw.tween_property(exp_bar, "modulate", Color.WHITE, 0.15)

			AudioManager.play_levelup()

			_show_level_up_modal(lvl, lvl + 1, func():
				var leftover = remaining - to_full
				var next_lvl = lvl + 1
				AuthManager.current_level = next_lvl
				AuthManager.current_exp = 0
				AuthManager.save_session()
				AuthManager.save_profile_to_appwrite()

				if is_instance_valid(level_badge_label):
					level_badge_label.text = " CẤP %d " % next_lvl
					var bounce_tw = create_tween()
					bounce_tw.tween_property(level_badge_label, "scale", Vector2(1.35, 1.35), 0.15)
					bounce_tw.tween_property(level_badge_label, "scale", Vector2(1.0, 1.0), 0.15)

				if leftover > 0:
					_run_exp_animation_loop(next_lvl, 0, leftover, on_finished)
				else:
					var next_req = AuthManager.get_exp_required_for_level(next_lvl + 1)
					if is_instance_valid(exp_bar):
						exp_bar.max_value = next_req
						exp_bar.value = 0
					if is_instance_valid(exp_text_label):
						exp_text_label.text = "0/%d EXP" % next_req
					_load_user_data()
					if on_finished.is_valid(): on_finished.call()
			)
		)

func _show_level_up_modal(old_lvl: int, new_lvl: int, on_close: Callable = Callable()) -> void:
	_close_mode_drawer()
	if levelup_overlay != null and is_instance_valid(levelup_overlay):
		levelup_overlay.queue_free()

	levelup_overlay = Control.new()
	levelup_overlay.set_anchors_preset(PRESET_FULL_RECT)
	levelup_overlay.z_index = 280
	add_child(levelup_overlay)
	_sync_overlay_order()

	# 1. Dark Vignette Background
	var bg_dim = ColorRect.new()
	bg_dim.set_anchors_preset(PRESET_FULL_RECT)
	bg_dim.color = Color(0.01, 0.02, 0.04, 0.82)
	levelup_overlay.add_child(bg_dim)

	# 2. Rotating Imperial Sunburst Rays behind modal
	var rays_center = Control.new()
	rays_center.position = Vector2(640, 360)
	levelup_overlay.add_child(rays_center)

	var num_rays = 16
	for i in range(num_rays):
		var ray = Line2D.new()
		var angle = (float(i) / float(num_rays)) * TAU
		var dir = Vector2(cos(angle), sin(angle))
		ray.points = PackedVector2Array([Vector2.ZERO, dir * 550])
		ray.width = 48.0
		ray.default_color = Color(1.0, 0.85, 0.35, 0.07 if i % 2 == 0 else 0.03)
		rays_center.add_child(ray)

	var rays_tw = rays_center.create_tween().set_loops()
	rays_tw.tween_property(rays_center, "rotation", TAU, 24.0).as_relative()

	# 3. Floating Golden Sparkle Particles
	for i in range(20):
		var sp = Label.new()
		sp.text = "✦" if i % 3 == 0 else ("✨" if i % 3 == 1 else "⭐")
		sp.add_theme_font_size_override("font_size", randi_range(12, 20))
		sp.add_theme_color_override("font_color", Color(1.0, randf_range(0.8, 0.95), randf_range(0.3, 0.6), randf_range(0.5, 0.9)))
		sp.position = Vector2(randf_range(300, 980), randf_range(150, 600))
		levelup_overlay.add_child(sp)

		var float_tw = sp.create_tween().set_loops()
		var dur = randf_range(2.0, 4.0)
		float_tw.tween_property(sp, "position:y", sp.position.y - randf_range(60, 120), dur)
		float_tw.parallel().tween_property(sp, "modulate:a", 0.1, dur)
		float_tw.tween_property(sp, "position:y", sp.position.y, 0.01)
		float_tw.tween_property(sp, "modulate:a", 1.0, 0.01)

	# 4. Main Imperial Celebration Box
	var box = PanelContainer.new()
	box.custom_minimum_size = Vector2(620, 470)
	box.set_anchors_preset(PRESET_CENTER)
	box.grow_horizontal = GROW_DIRECTION_BOTH
	box.grow_vertical = GROW_DIRECTION_BOTH

	var box_style = StyleBoxFlat.new()
	box_style.bg_color = Color(0.98, 0.97, 0.93, 0.98)
	box_style.border_width_left = 3
	box_style.border_width_top = 3
	box_style.border_width_right = 3
	box_style.border_width_bottom = 3
	box_style.border_color = Color(0.88, 0.72, 0.22, 1.0)
	box_style.corner_radius_top_left = 14
	box_style.corner_radius_top_right = 14
	box_style.corner_radius_bottom_right = 14
	box_style.corner_radius_bottom_left = 14
	box_style.shadow_color = Color(0, 0, 0, 0.65)
	box_style.shadow_size = 28
	box_style.shadow_offset = Vector2(0, 10)
	box.add_theme_stylebox_override("panel", box_style)
	levelup_overlay.add_child(box)

	var vbox = VBoxContainer.new()
	vbox.set_anchors_preset(PRESET_FULL_RECT)
	vbox.offset_left = 22
	vbox.offset_right = -22
	vbox.offset_top = 18
	vbox.offset_bottom = -18
	vbox.add_theme_constant_override("separation", 10)
	vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	box.add_child(vbox)

	# Header Crown & Title
	var crown_lbl = Label.new()
	crown_lbl.text = "👑  TRIỀU ĐÌNH ĐẠI VIỆT SẮC PHONG  👑"
	crown_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	crown_lbl.add_theme_font_size_override("font_size", 12)
	crown_lbl.add_theme_color_override("font_color", Color(0.72, 0.52, 0.10, 1.0))
	vbox.add_child(crown_lbl)

	var title_lbl = Label.new()
	title_lbl.text = "🎉  THĂNG CẤP HOÀNG TRIỀU  🎉"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 22)
	title_lbl.add_theme_color_override("font_color", Color(0.68, 0.44, 0.04, 1.0))
	title_lbl.add_theme_color_override("font_shadow_color", Color(1.0, 0.88, 0.45, 0.7))
	title_lbl.add_theme_constant_override("shadow_offset_x", 1)
	title_lbl.add_theme_constant_override("shadow_offset_y", 2)
	vbox.add_child(title_lbl)

	var div = ColorRect.new()
	div.custom_minimum_size = Vector2(0, 2)
	div.color = Color(0.88, 0.72, 0.22, 0.8)
	vbox.add_child(div)

	# Centerpiece: Level Upgrade Transition (CẤP X →→→ CẤP Y)
	var trans_hbox = HBoxContainer.new()
	trans_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	trans_hbox.add_theme_constant_override("separation", 18)

	# Old Level Badge
	var old_badge = PanelContainer.new()
	old_badge.custom_minimum_size = Vector2(100, 48)
	var ob_style = StyleBoxFlat.new()
	ob_style.bg_color = Color(0.90, 0.89, 0.85, 1.0)
	ob_style.border_width_left = 1
	ob_style.border_width_top = 1
	ob_style.border_width_right = 1
	ob_style.border_width_bottom = 1
	ob_style.border_color = Color(0.70, 0.68, 0.62, 1.0)
	ob_style.corner_radius_top_left = 8
	ob_style.corner_radius_top_right = 8
	ob_style.corner_radius_bottom_right = 8
	ob_style.corner_radius_bottom_left = 8
	old_badge.add_theme_stylebox_override("panel", ob_style)

	var old_lbl = Label.new()
	old_lbl.text = "CẤP %d" % old_lvl
	old_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	old_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	old_lbl.add_theme_font_size_override("font_size", 16)
	old_lbl.add_theme_color_override("font_color", Color(0.45, 0.42, 0.38, 1.0))
	old_badge.add_child(old_lbl)
	trans_hbox.add_child(old_badge)

	# Glowing Golden Arrow
	var arrow_lbl = Label.new()
	arrow_lbl.text = "→→→"
	arrow_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	arrow_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	arrow_lbl.add_theme_font_size_override("font_size", 22)
	arrow_lbl.add_theme_color_override("font_color", Color(0.96, 0.65, 0.05, 1.0))
	trans_hbox.add_child(arrow_lbl)

	# New Level Radiant Golden Medal
	var new_badge = PanelContainer.new()
	new_badge.custom_minimum_size = Vector2(130, 56)
	var nb_style = StyleBoxFlat.new()
	nb_style.bg_color = Color(0.98, 0.85, 0.30, 1.0)
	nb_style.border_width_left = 2
	nb_style.border_width_top = 2
	nb_style.border_width_right = 2
	nb_style.border_width_bottom = 2
	nb_style.border_color = Color(0.72, 0.52, 0.08, 1.0)
	nb_style.corner_radius_top_left = 10
	nb_style.corner_radius_top_right = 10
	nb_style.corner_radius_bottom_right = 10
	nb_style.corner_radius_bottom_left = 10
	nb_style.shadow_color = Color(0, 0, 0, 0.35)
	nb_style.shadow_size = 8
	nb_style.shadow_offset = Vector2(0, 3)
	new_badge.add_theme_stylebox_override("panel", nb_style)

	var nb_vbox = VBoxContainer.new()
	nb_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	nb_vbox.add_theme_constant_override("separation", 0)

	var nb_sub = Label.new()
	nb_sub.text = "⭐ TIẾN CẤP ⭐"
	nb_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	nb_sub.add_theme_font_size_override("font_size", 9)
	nb_sub.add_theme_color_override("font_color", Color(0.45, 0.30, 0.02, 1.0))
	nb_vbox.add_child(nb_sub)

	var new_lbl = Label.new()
	new_lbl.text = "CẤP %d" % new_lvl
	new_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	new_lbl.add_theme_font_size_override("font_size", 22)
	new_lbl.add_theme_color_override("font_color", Color(0.12, 0.08, 0.02, 1.0))
	nb_vbox.add_child(new_lbl)

	new_badge.add_child(nb_vbox)
	trans_hbox.add_child(new_badge)
	vbox.add_child(trans_hbox)

	# Congratulatory Speech Plaque
	var speech_panel = PanelContainer.new()
	var sp_style = StyleBoxFlat.new()
	sp_style.bg_color = Color(0.95, 0.94, 0.89, 1.0)
	sp_style.border_width_left = 2
	sp_style.border_color = Color(0.85, 0.70, 0.22, 0.9)
	sp_style.corner_radius_top_left = 6
	sp_style.corner_radius_top_right = 6
	sp_style.corner_radius_bottom_right = 6
	sp_style.corner_radius_bottom_left = 6
	speech_panel.add_theme_stylebox_override("panel", sp_style)

	var speech_hbox = HBoxContainer.new()
	speech_hbox.offset_left = 10
	speech_hbox.offset_right = -10
	speech_hbox.offset_top = 8
	speech_hbox.offset_bottom = -8
	speech_hbox.add_theme_constant_override("separation", 10)

	var hero_av = TextureRect.new()
	hero_av.custom_minimum_size = Vector2(40, 40)
	hero_av.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	hero_av.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var h_tex = load("res://assets/ui/ly_thuong_kiet.png")
	if h_tex: hero_av.texture = h_tex
	speech_hbox.add_child(hero_av)

	var s_lbl = Label.new()
	s_lbl.text = "“Trảm tướng đoạt kỳ, uy danh vang dội non sông! Triều đình đặc cách phong tước và ban phát bổng lộc hoàng triều cho Tướng Quân!”"
	s_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	s_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	s_lbl.add_theme_font_size_override("font_size", 11)
	s_lbl.add_theme_color_override("font_color", Color(0.20, 0.16, 0.08, 1.0))
	speech_hbox.add_child(s_lbl)

	speech_panel.add_child(speech_hbox)
	vbox.add_child(speech_panel)

	# 3 Reward & Perk Cards (Đã xóa Khí Lực và không tặng Vàng free)
	var perk_hbox = HBoxContainer.new()
	perk_hbox.add_theme_constant_override("separation", 10)
	perk_hbox.custom_minimum_size = Vector2(0, 95)

	var perks = [
		{"icon": "🔓", "title": "MỞ KHÓA TÍNH NĂNG", "desc": "Đấu Trường 2v2 Xếp Hạng\nVương Triều Tranh Bá", "c": Color(0.75, 0.35, 0.15, 1.0)},
		{"icon": "🪙", "title": "BỔNG LỘC TRIỀU ĐÌNH", "desc": "+1,000 BẠC\nQuân lương triều đình phong thưởng", "c": Color(0.25, 0.45, 0.70, 1.0)},
		{"icon": "🎖️", "title": "QUÂN CÔNG THĂNG TRẬT", "desc": "Uy Danh Vang Dội Tứ Hải\nTriều Đình Đặc Cách Gia Phong", "c": Color(0.20, 0.55, 0.25, 1.0)}
	]

	for p in perks:
		var p_card = PanelContainer.new()
		p_card.size_flags_horizontal = SIZE_EXPAND_FILL
		var pc_style = StyleBoxFlat.new()
		pc_style.bg_color = Color(0.96, 0.95, 0.91, 1.0)
		pc_style.border_width_left = 1
		pc_style.border_width_top = 1
		pc_style.border_width_right = 1
		pc_style.border_width_bottom = 1
		pc_style.border_color = Color(0.85, 0.70, 0.22, 0.7)
		pc_style.corner_radius_top_left = 6
		pc_style.corner_radius_top_right = 6
		pc_style.corner_radius_bottom_right = 6
		pc_style.corner_radius_bottom_left = 6
		pc_style.shadow_color = Color(0, 0, 0, 0.20)
		pc_style.shadow_size = 4
		pc_style.shadow_offset = Vector2(0, 2)
		p_card.add_theme_stylebox_override("panel", pc_style)

		var pv = VBoxContainer.new()
		pv.offset_left = 6
		pv.offset_right = -6
		pv.offset_top = 6
		pv.offset_bottom = -6
		pv.alignment = BoxContainer.ALIGNMENT_CENTER
		pv.add_theme_constant_override("separation", 2)

		var p_icon = Label.new()
		p_icon.text = "%s %s" % [p["icon"], p["title"]]
		p_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		p_icon.add_theme_font_size_override("font_size", 10)
		p_icon.add_theme_color_override("font_color", p["c"])
		pv.add_child(p_icon)

		var p_desc = Label.new()
		p_desc.text = p["desc"]
		p_desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		p_desc.add_theme_font_size_override("font_size", 10)
		p_desc.add_theme_color_override("font_color", Color(0.18, 0.15, 0.10, 1.0))
		pv.add_child(p_desc)

		p_card.add_child(pv)
		perk_hbox.add_child(p_card)

	vbox.add_child(perk_hbox)

	# Action Button
	var confirm_btn = Button.new()
	confirm_btn.custom_minimum_size = Vector2(340, 44)
	confirm_btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	confirm_btn.text = "TIẾP NHẬN BỔNG LỘC & TIẾP TỤC →"
	_style_white_gold_action_button(confirm_btn)

	confirm_btn.pressed.connect(func():
		confirm_btn.release_focus()
		confirm_btn.disabled = true
		AudioManager.play_card_select()

		if AuthManager:
			AuthManager.current_silver += 1000
			AuthManager.save_session()
			AuthManager.save_profile_to_appwrite()
			_load_user_data()

		var close_tw = create_tween().set_parallel(true)
		close_tw.tween_property(box, "scale", Vector2(0.8, 0.8), 0.2)
		close_tw.tween_property(levelup_overlay, "modulate:a", 0.0, 0.2)
		await close_tw.finished
		levelup_overlay.queue_free()
		levelup_overlay = null

		if on_close.is_valid():
			on_close.call()
	)
	vbox.add_child(confirm_btn)

	# Pop-in Animation
	box.scale = Vector2(0.65, 0.65)
	box.modulate.a = 0.0
	var pop_tw = create_tween().set_parallel(true)
	pop_tw.tween_property(box, "scale", Vector2(1.0, 1.0), 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	pop_tw.tween_property(box, "modulate:a", 1.0, 0.25)

func _build_shard_progress_bar(shards: int, target: int = 100, bar_height: float = 16.0, show_text: bool = true, is_max_level: bool = false, compact: bool = false) -> Control:
	var wrap = Control.new()
	wrap.custom_minimum_size = Vector2(0, bar_height)
	wrap.size_flags_horizontal = SIZE_EXPAND_FILL
	wrap.mouse_filter = Control.MOUSE_FILTER_IGNORE

	var safe_target := maxi(1, target)
	var ratio := 1.0 if is_max_level else clampf(float(shards) / float(safe_target), 0.0, 1.0)
	var is_ready := (not is_max_level) and shards >= safe_target

	var track = Panel.new()
	track.set_anchors_preset(PRESET_FULL_RECT)
	track.mouse_filter = Control.MOUSE_FILTER_IGNORE
	track.clip_contents = true
	var tr_style = StyleBoxFlat.new()
	tr_style.bg_color = Color(0.045, 0.14, 0.10, 0.96)
	tr_style.border_width_left = 1
	tr_style.border_width_top = 1
	tr_style.border_width_right = 1
	tr_style.border_width_bottom = 1
	if is_max_level:
		tr_style.border_color = Color(0.85, 0.62, 1.0, 0.90)
	elif is_ready:
		tr_style.border_color = Color(1.0, 0.85, 0.30, 0.95)
	else:
		tr_style.border_color = Color(0.32, 0.66, 0.92, 0.72)
	var r := int(clampf(bar_height * 0.45, 2.0, 8.0))
	tr_style.corner_radius_top_left = r
	tr_style.corner_radius_top_right = r
	tr_style.corner_radius_bottom_right = r
	tr_style.corner_radius_bottom_left = r
	track.add_theme_stylebox_override("panel", tr_style)
	wrap.add_child(track)

	if ratio > 0.0:
		var fill = Panel.new()
		fill.anchor_left = 0.0
		fill.anchor_top = 0.0
		fill.anchor_right = ratio
		fill.anchor_bottom = 1.0
		fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var fl_style = StyleBoxFlat.new()
		if is_max_level:
			fl_style.bg_color = Color(0.58, 0.30, 0.85, 0.95)
		elif is_ready:
			fl_style.bg_color = Color(0.95, 0.74, 0.20, 0.96)
		else:
			fl_style.bg_color = Color(0.20, 0.68, 0.96, 0.94)
		fl_style.corner_radius_top_left = maxi(1, r - 1)
		fl_style.corner_radius_top_right = maxi(1, r - 1)
		fl_style.corner_radius_bottom_right = maxi(1, r - 1)
		fl_style.corner_radius_bottom_left = maxi(1, r - 1)
		fill.add_theme_stylebox_override("panel", fl_style)
		track.add_child(fill)

	if show_text:
		var lbl = Label.new()
		lbl.set_anchors_preset(PRESET_FULL_RECT)
		lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		if is_max_level:
			lbl.text = "★ ĐÃ ĐẠT LEVEL 2 (%d Mảnh)" % shards if not compact else "★ LEVEL 2"
			lbl.add_theme_color_override("font_color", Color(1.0, 0.95, 0.75, 1.0))
		elif is_ready:
			lbl.text = "✨ ĐỦ %d/%d MẢNH — ĐỘT PHÁ NGAY!" % [shards, safe_target] if not compact else "✨ ĐỦ %d/%d" % [shards, safe_target]
			lbl.add_theme_color_override("font_color", Color(0.10, 0.06, 0.0, 1.0))
		else:
			lbl.text = "🧩 %d / %d Mảnh" % [shards, safe_target] if not compact else "%d/%d" % [shards, safe_target]
			lbl.add_theme_color_override("font_color", Color(0.94, 0.98, 1.0, 1.0))
		if is_ready:
			lbl.add_theme_constant_override("outline_size", 0)
		else:
			lbl.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
			lbl.add_theme_constant_override("outline_size", 2)
		lbl.add_theme_font_size_override("font_size", 10 if compact else 11)
		wrap.add_child(lbl)

	return wrap

func _show_hero_upgrade_toast(hero_name: String) -> void:
	var old_toast := get_node_or_null("HeroUpgradeToast")
	if is_instance_valid(old_toast):
		old_toast.free()
	var toast = PanelContainer.new()
	toast.name = "HeroUpgradeToast"
	toast.z_index = 300
	toast.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast.set_anchors_preset(PRESET_CENTER_TOP)
	toast.grow_horizontal = GROW_DIRECTION_BOTH
	toast.offset_top = 24
	var st = StyleBoxFlat.new()
	st.bg_color = Color(0.12, 0.08, 0.22, 0.97)
	st.border_color = Color(1.0, 0.85, 0.30, 1.0)
	st.border_width_left = 2
	st.border_width_top = 2
	st.border_width_right = 2
	st.border_width_bottom = 2
	st.corner_radius_top_left = 10
	st.corner_radius_top_right = 10
	st.corner_radius_bottom_right = 10
	st.corner_radius_bottom_left = 10
	st.shadow_color = Color(1.0, 0.78, 0.22, 0.55)
	st.shadow_size = 14
	st.content_margin_left = 20
	st.content_margin_right = 20
	st.content_margin_top = 10
	st.content_margin_bottom = 10
	toast.add_theme_stylebox_override("panel", st)

	var lbl = Label.new()
	lbl.text = "✨ ĐỘT PHÁ THÀNH CÔNG! %s ĐẠT LEVEL 2 (Lượt đầu: +1 lá rút · +1 giới hạn giữ bài)" % hero_name.to_upper()
	lbl.add_theme_font_size_override("font_size", 14)
	lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.45, 1.0))
	toast.add_child(lbl)
	add_child(toast)
	_sync_overlay_order()

	toast.modulate.a = 0.0
	var tw = toast.create_tween()
	tw.tween_property(toast, "modulate:a", 1.0, 0.18)
	tw.tween_interval(2.2)
	tw.tween_property(toast, "modulate:a", 0.0, 0.35)
	tw.tween_callback(toast.queue_free)

func _execute_hero_lv2_upgrade(hero_id: int) -> Dictionary:
	if not AuthManager:
		return {"ok": false, "reason": "Chưa kết nối tài khoản."}
	var res := AuthManager.upgrade_hero_to_level2(hero_id)
	if res.get("ok", false):
		AudioManager.play_victory()
		_refresh_user_profile_ui()
		_refresh_inventory_content()
		var h_info := HeroDatabase.get_hero(hero_id) if HeroDatabase else {}
		_show_hero_upgrade_toast(str(h_info.get("name", "Tướng #%d" % hero_id)))
	else:
		AudioManager.play_parry()
	return res

func _hero_status(owned: bool, level: int) -> String:
	return "Level %d" % level if owned else "Chưa sở hữu"

func _collection_label(caption: String, font_size: int, tint: Color) -> Label:
	var label := Label.new()
	label.text = caption
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", tint)
	return label

func _collection_backdrop(parent: Control) -> void:
	var art := TextureRect.new()
	art.texture = preload("res://assets/ui/estate_landscape.svg")
	art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	art.mouse_filter = Control.MOUSE_FILTER_IGNORE
	art.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	parent.add_child(art)
	var shade := ColorRect.new()
	shade.color = Color(0.07, 0.055, 0.085, 0.73)
	shade.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	parent.add_child(shade)

func _collection_rail(parent: HBoxContainer, heading: String, choices: PackedStringArray) -> ButtonGroup:
	var rail := VBoxContainer.new()
	rail.custom_minimum_size.x = 154
	rail.add_theme_constant_override("separation", 8)
	parent.add_child(rail)
	var title := _collection_label(heading, 16, Color("#f2d59b"))
	title.custom_minimum_size.y = 50
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	rail.add_child(title)
	var group := ButtonGroup.new()
	for i in range(choices.size()):
		var button := Button.new()
		button.text = choices[i]
		button.custom_minimum_size.y = 46
		button.toggle_mode = true
		button.button_group = group
		button.set_meta("filter_index", i)
		button.button_pressed = i == 0
		button.mouse_default_cursor_shape = CURSOR_POINTING_HAND
		button.add_theme_font_size_override("font_size", 15)
		var normal := StyleBoxFlat.new()
		normal.bg_color = Color("#30292bef")
		normal.set_corner_radius_all(4)
		normal.border_color = Color("#736346")
		normal.set_border_width_all(1)
		var active := normal.duplicate() as StyleBoxFlat
		active.bg_color = Color("#61492f")
		active.border_color = Color("#e1bd75")
		active.border_width_left = 4
		button.add_theme_stylebox_override("normal", normal)
		button.add_theme_stylebox_override("pressed", active)
		button.add_theme_stylebox_override("hover_pressed", active)
		button.add_theme_color_override("font_pressed_color", Color("#fff1c1"))
		rail.add_child(button)
	return group

func _show_fullscreen_heroes(temple_only: bool = false) -> void:
	_hide_modal_immediate()
	if is_instance_valid(_fullscreen_heroes_panel):
		_fullscreen_heroes_panel.queue_free()
		_fullscreen_heroes_panel = null

	var fs = Control.new()
	fs.name = "FullscreenHeroesPanel"
	fs.set_anchors_preset(PRESET_FULL_RECT)
	fs.z_index = 85
	_fullscreen_heroes_panel = fs
	add_child(fs)
	_sync_overlay_order()

	_collection_backdrop(fs)
	if temple_only and is_instance_valid(_fullscreen_than_dien_panel):
		_fullscreen_than_dien_panel.hide()
		fs.tree_exiting.connect(func():
			if is_instance_valid(_fullscreen_than_dien_panel):
				_fullscreen_than_dien_panel.show()
		)

	var main_vbox = VBoxContainer.new()
	main_vbox.set_anchors_preset(PRESET_FULL_RECT)
	main_vbox.add_theme_constant_override("separation", 0)
	fs.add_child(main_vbox)

	# 1. Top Header Bar
	var header_panel = PanelContainer.new()
	header_panel.custom_minimum_size = Vector2(0, 64)
	var hp_style = StyleBoxFlat.new()
	hp_style.bg_color = Color(0.08, 0.09, 0.14, 0.98)
	hp_style.border_width_bottom = 2
	hp_style.border_color = Color(0.85, 0.72, 0.32, 0.5)
	hp_style.content_margin_left = 28
	hp_style.content_margin_right = 28
	hp_style.content_margin_top = 8
	hp_style.content_margin_bottom = 8
	header_panel.add_theme_stylebox_override("panel", hp_style)
	main_vbox.add_child(header_panel)

	var header_hbox = HBoxContainer.new()
	header_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	header_panel.add_child(header_hbox)

	# Title & Subtitle on left
	var title_vbox = VBoxContainer.new()
	title_vbox.add_theme_constant_override("separation", 2)
	header_hbox.add_child(title_vbox)

	var title_lbl = Label.new()
	title_lbl.text = "Hào kiệt Thần Điện" if temple_only else "Kho danh tướng"
	title_lbl.add_theme_font_size_override("font_size", 22)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.42, 1.0))
	title_vbox.add_child(title_lbl)

	# Đếm số lượng tướng sở hữu và ưu tiên sắp xếp tướng đã sở hữu hiển thị trước, tiếp theo là ID tăng dần
	var all_heroes: Array[Dictionary] = HeroDatabase.get_all_heroes().duplicate() if HeroDatabase else []
	if temple_only:
		all_heroes = all_heroes.filter(func(h): return int(h.id) >= 1 and int(h.id) <= 50)
	var owned_map: Dictionary = {}
	for h in all_heroes:
		var hid: int = int(h.get("id", 0))
		var is_owned: bool = HeroDatabase.is_hero_owned(hid) if HeroDatabase else false
		owned_map[hid] = is_owned

	all_heroes.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		var a_id: int = int(a.get("id", 0))
		var b_id: int = int(b.get("id", 0))
		var a_owned: bool = owned_map.get(a_id, false)
		var b_owned: bool = owned_map.get(b_id, false)
		if a_owned != b_owned:
			return a_owned
		return a_id < b_id
	)

	var count_lbl = Label.new()
	count_lbl.add_theme_font_size_override("font_size", 13)
	count_lbl.add_theme_color_override("font_color", Color(0.55, 0.88, 0.7, 1.0))
	title_vbox.add_child(count_lbl)

	# Spacer pushing close button to the far right
	var spacer = Control.new()
	spacer.size_flags_horizontal = SIZE_EXPAND_FILL
	header_hbox.add_child(spacer)

	var chronicle := Button.new()
	chronicle.name = "Chronicle"
	chronicle.text = "SỬ KÝ"
	chronicle.custom_minimum_size = Vector2(95, 42)
	_style_white_gold_button(chronicle, 6, 1)
	chronicle.pressed.connect(_open_chronicle)
	header_hbox.add_child(chronicle)

	# Smart Search Panel in Gallery Header
	var search_panel = PanelContainer.new()
	search_panel.custom_minimum_size = Vector2(225, 38)
	var sp_search_style = StyleBoxFlat.new()
	sp_search_style.bg_color = Color(0.12, 0.14, 0.20, 0.95)
	sp_search_style.border_color = Color(0.85, 0.72, 0.32, 0.7)
	sp_search_style.border_width_left = 1
	sp_search_style.border_width_top = 1
	sp_search_style.border_width_right = 1
	sp_search_style.border_width_bottom = 1
	sp_search_style.corner_radius_top_left = 8
	sp_search_style.corner_radius_top_right = 8
	sp_search_style.corner_radius_bottom_right = 8
	sp_search_style.corner_radius_bottom_left = 8
	sp_search_style.content_margin_left = 12
	sp_search_style.content_margin_right = 12
	sp_search_style.content_margin_top = 3
	sp_search_style.content_margin_bottom = 3
	search_panel.add_theme_stylebox_override("panel", sp_search_style)

	var hero_search_input = LineEdit.new()
	hero_search_input.placeholder_text = "Tìm tên, phe, kỹ năng…"
	hero_search_input.size_flags_horizontal = SIZE_EXPAND_FILL
	hero_search_input.clear_button_enabled = true
	hero_search_input.flat = true
	hero_search_input.add_theme_font_size_override("font_size", 13)
	hero_search_input.add_theme_color_override("font_color", Color(1.0, 0.95, 0.85, 1.0))
	hero_search_input.add_theme_color_override("font_placeholder_color", Color(0.65, 0.68, 0.75, 0.7))
	search_panel.add_child(hero_search_input)
	header_hbox.add_child(search_panel)
	var factions := PackedStringArray()
	for hero in all_heroes:
		var faction_name := str(hero.get("faction", "Đại Việt"))
		if not factions.has(faction_name):
			factions.append(faction_name)
	factions.sort()
	var right_gap = Control.new()
	right_gap.custom_minimum_size = Vector2(16, 0)
	header_hbox.add_child(right_gap)

	# Close Button on the far right
	var close_btn = Button.new()
	close_btn.text = "✕ ĐÓNG"
	close_btn.custom_minimum_size = Vector2(110, 42)
	close_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var cb_normal = StyleBoxFlat.new()
	cb_normal.bg_color = Color(0.42, 0.11, 0.14, 0.95)
	cb_normal.border_color = Color(0.95, 0.45, 0.48, 1.0)
	cb_normal.border_width_left = 1
	cb_normal.border_width_top = 1
	cb_normal.border_width_right = 1
	cb_normal.border_width_bottom = 1
	cb_normal.corner_radius_top_left = 8
	cb_normal.corner_radius_top_right = 8
	cb_normal.corner_radius_bottom_right = 8
	cb_normal.corner_radius_bottom_left = 8
	var cb_hover = cb_normal.duplicate()
	cb_hover.bg_color = Color(0.62, 0.16, 0.20, 1.0)
	close_btn.add_theme_stylebox_override("normal", cb_normal)
	close_btn.add_theme_stylebox_override("hover", cb_hover)
	close_btn.add_theme_stylebox_override("pressed", cb_hover)
	close_btn.add_theme_font_size_override("font_size", 14)
	close_btn.add_theme_color_override("font_color", Color(1.0, 0.95, 0.95, 1.0))

	var close_action = func():
		AudioManager.play_card_select()
		if is_instance_valid(fs):
			var tw = fs.create_tween()
			tw.tween_property(fs, "modulate:a", 0.0, 0.15)
			tw.tween_callback(func():
				if is_instance_valid(fs):
					fs.queue_free()
				_fullscreen_heroes_panel = null
			)

	close_btn.pressed.connect(close_action)
	header_hbox.add_child(close_btn)

	var margins := MarginContainer.new()
	margins.size_flags_vertical = SIZE_EXPAND_FILL
	margins.add_theme_constant_override("margin_left", 18)
	margins.add_theme_constant_override("margin_right", 18)
	margins.add_theme_constant_override("margin_top", 10)
	main_vbox.add_child(margins)
	var body := HBoxContainer.new()
	body.add_theme_constant_override("separation", 12)
	margins.add_child(body)
	factions.insert(0, "Mọi phe")
	var faction_filter := _collection_rail(body, "Triều đại", factions)
	var scroll = ScrollContainer.new()
	_heroes_gallery_scroll = scroll
	scroll.size_flags_horizontal = SIZE_EXPAND_FILL
	scroll.size_flags_vertical = SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	body.add_child(scroll)
	var status_filter := _collection_rail(body, "Sở hữu", ["Tất cả", "Đã có", "Có thể đột phá", "Chưa sở hữu"])

	var scroll_margin = MarginContainer.new()
	scroll_margin.size_flags_horizontal = SIZE_EXPAND_FILL
	scroll_margin.add_theme_constant_override("margin_left", 12)
	scroll_margin.add_theme_constant_override("margin_right", 12)
	scroll_margin.add_theme_constant_override("margin_top", 8)
	scroll_margin.add_theme_constant_override("margin_bottom", 20)
	scroll.add_child(scroll_margin)

	var content_vbox = VBoxContainer.new()
	content_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
	content_vbox.add_theme_constant_override("separation", 16)
	scroll_margin.add_child(content_vbox)

	var grid = GridContainer.new()
	var resize_grid := func():
		grid.columns = clampi(floori((scroll.size.x - 24 - scroll.get_v_scroll_bar().size.x + 14) / 176.0), 1, 4)
	scroll.resized.connect(resize_grid)
	resize_grid.call()
	grid.size_flags_horizontal = SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 14)
	grid.add_theme_constant_override("v_separation", 16)
	content_vbox.add_child(grid)

	var no_hero_lbl = Label.new()
	no_hero_lbl.text = "Chưa có tướng phù hợp. Thử đổi bộ lọc hoặc xóa từ khóa."
	no_hero_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	no_hero_lbl.add_theme_font_size_override("font_size", 16)
	no_hero_lbl.add_theme_color_override("font_color", Color(0.70, 0.72, 0.78, 0.8))
	no_hero_lbl.visible = false
	content_vbox.add_child(no_hero_lbl)
	var reset_filters := Button.new()
	reset_filters.text = "Xóa bộ lọc"
	reset_filters.size_flags_horizontal = SIZE_SHRINK_CENTER
	content_vbox.add_child(reset_filters)

	var hero_card_records: Array = []

	# Grayscale Shader Material for unowned heroes (Black & White)
	var gray_shader = Shader.new()
	gray_shader.code = """
shader_type canvas_item;
void fragment() {
	vec4 col = texture(TEXTURE, UV);
	float gray = dot(col.rgb, vec3(0.299, 0.587, 0.114));
	COLOR = vec4(vec3(gray * 0.72), col.a);
}
"""
	var gray_mat = ShaderMaterial.new()
	gray_mat.shader = gray_shader

	for h in all_heroes:
		var hid = int(h.get("id", 0))
		var is_owned = owned_map.get(hid, false)
		var hname = str(h.get("name", "Vô Danh"))
		var faction = str(h.get("faction", "Đại Việt"))
		var avatar_path = str(h.get("avatarPath", ""))

		# Card Container
		var card = PanelContainer.new()
		card.custom_minimum_size = Vector2(154, 0)
		card.name = "Hero%d" % hid
		card.size_flags_horizontal = SIZE_EXPAND_FILL

		var card_style := StyleBoxFlat.new()
		card_style.bg_color = Color("#102b24e8") if is_owned else Color("#15251fe0")
		card_style.shadow_color = Color(0, 0, 0, 0.3)
		card_style.shadow_size = 4
		card.add_theme_stylebox_override("panel", card_style)
		var padding := MarginContainer.new()
		for edge in ["left", "top", "right", "bottom"]:
			padding.add_theme_constant_override("margin_" + edge, 12)
		card.add_child(padding)
		var cv = VBoxContainer.new()
		cv.add_theme_constant_override("separation", 5)
		padding.add_child(cv)
		var gilded := HeroLevelBadge.GildedFrame.new(1, is_owned)
		card.add_child(gilded)

		var portrait_stage = Control.new()
		portrait_stage.custom_minimum_size = Vector2(0, 172)
		portrait_stage.clip_contents = true
		portrait_stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
		cv.add_child(portrait_stage)

		var img = TextureRect.new()
		img.set_anchors_preset(Control.PRESET_FULL_RECT)
		img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		var tex = HeroDatabase.get_avatar_texture(avatar_path, hid)
		if tex:
			img.texture = tex
		if not is_owned:
			img.material = gray_mat
		portrait_stage.add_child(img)

		# Name
		var name_lbl = Label.new()
		name_lbl.text = hname
		name_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		name_lbl.add_theme_font_size_override("font_size", 15)
		name_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65, 1.0) if is_owned else Color(0.70, 0.72, 0.76, 0.9))
		cv.add_child(name_lbl)

		var stats_lbl := Label.new()
		stats_lbl.name = "HeroStats"
		stats_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		stats_lbl.add_theme_font_size_override("font_size", 13)
		stats_lbl.add_theme_color_override("font_color", HeroDatabase.get_faction_color(faction).lightened(0.2))
		cv.add_child(stats_lbl)

		var skill_lbl := Label.new()
		skill_lbl.name = "HeroSkills"
		skill_lbl.text = HeroDatabase.get_skill_summary(hid)
		skill_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		skill_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		skill_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		skill_lbl.max_lines_visible = 2
		skill_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		skill_lbl.add_theme_font_size_override("font_size", 13)
		skill_lbl.custom_minimum_size.y = ceilf(skill_lbl.get_theme_font("font").get_height(13)) * 2 + skill_lbl.get_theme_constant("line_spacing")
		cv.add_child(skill_lbl)

		var status_chip := PanelContainer.new()
		status_chip.position = Vector2(2, 4)
		var status_lbl := HeroLevelBadge.new()
		status_chip.add_child(status_lbl)
		portrait_stage.add_child(status_chip)
		var reward_dot := _collection_label("●", 19, Color("#ff655d"))
		reward_dot.name = "MasteryReady"
		reward_dot.set_anchors_and_offsets_preset(PRESET_TOP_RIGHT)
		reward_dot.offset_left = -23
		reward_dot.tooltip_text = "Có thưởng Công Huân"
		portrait_stage.add_child(reward_dot)

		# Clickable Button overlay
		var click_btn = Button.new()
		click_btn.set_anchors_preset(PRESET_FULL_RECT)
		_style_transparent_button(click_btn)
		var captured_hero = h
		click_btn.tooltip_text = hname
		click_btn.pressed.connect(func():
			AudioManager.play_card_select()
			_show_hero_detail_popup(captured_hero, HeroDatabase.is_hero_owned(hid), fs)
		)
		card.add_child(click_btn)

		grid.add_child(card)

		var skills_text = ""
		var hero_skills = h.get("skills", [])
		if hero_skills is Array:
			for sk in hero_skills:
				if sk is Dictionary:
					skills_text += " " + str(sk.get("name", "")) + " " + str(sk.get("desc", ""))
		hero_card_records.append({
			"card": card,
			"img_node": img, "gilded": gilded,
			"stats": stats_lbl,
			"status": status_lbl, "reward_dot": reward_dot,
			"name": hname,
			"faction": faction,
			"skills": skills_text,
			"id": str(hid)
		})

	if HeroDatabase and HeroDatabase.has_signal("skin_equipped"):
		var on_skin_equipped = func(ch_hid: int, _s_id: String):
			for item in hero_card_records:
				if int(item.get("id", 0)) == ch_hid:
					var c_img = item.get("img_node")
					if is_instance_valid(c_img):
						var updated_tex = HeroDatabase.get_avatar_texture("", ch_hid)
						if updated_tex:
							c_img.texture = updated_tex
		HeroDatabase.skin_equipped.connect(on_skin_equipped)
		fs.tree_exiting.connect(func():
			if HeroDatabase and HeroDatabase.has_signal("skin_equipped") and HeroDatabase.skin_equipped.is_connected(on_skin_equipped):
				HeroDatabase.skin_equipped.disconnect(on_skin_equipped)
		)

	var refresh_gallery := func():
		var query: String = hero_search_input.text.strip_edges()
		var faction := factions[int(faction_filter.get_pressed_button().get_meta("filter_index"))]
		var status_index := int(status_filter.get_pressed_button().get_meta("filter_index"))
		var matched := 0
		var owned := 0
		for item in hero_card_records:
			var state := AuthManager.can_upgrade_hero_to_lv2(int(item.id))
			var hp := HeroDatabase.get_hero_hp_stats(int(item.id), int(state.level))
			item.stats.text = "%s · %d/%d máu" % [item.faction, hp.starting_hp, hp.max_hp]
			var has_hero := bool(state.is_owned)
			owned += int(has_hero)
			item.img_node.material = null if has_hero else gray_mat
			item.reward_dot.visible = AuthManager.mastery_ready(int(item.id))
			item.status.set_level(has_hero, int(state.level))
			item.gilded.set_level(has_hero, int(state.level))
			var eligible := status_index == 0 or (status_index == 1 and has_hero) or (status_index == 2 and bool(state.can_upgrade)) or (status_index == 3 and not has_hero)
			var matches: bool = query.is_empty() or VietnameseSearch.matches(item.name, query) or VietnameseSearch.matches(item.faction, query) or VietnameseSearch.matches(item.skills, query) or VietnameseSearch.matches(item.id, query)
			item.card.visible = eligible and matches and (faction == factions[0] or faction == item.faction)
			matched += int(item.card.visible)
		no_hero_lbl.visible = matched == 0
		reset_filters.visible = matched == 0
		count_lbl.text = "Đã chiêu mộ %d / %d" % [owned, all_heroes.size()] if query.is_empty() and status_index == 0 and faction == factions[0] else "%d tướng phù hợp" % matched
	var change_filter := func(_value):
		scroll.scroll_vertical = 0
		refresh_gallery.call()
	hero_search_input.text_changed.connect(change_filter)
	status_filter.pressed.connect(change_filter)
	faction_filter.pressed.connect(change_filter)
	reset_filters.pressed.connect(func():
		hero_search_input.clear()
		status_filter.get_buttons()[0].button_pressed = true
		faction_filter.get_buttons()[0].button_pressed = true
		change_filter.call(0)
	)
	AuthManager.profile_updated.connect(refresh_gallery)
	fs.tree_exiting.connect(func():
		AuthManager.profile_updated.disconnect(refresh_gallery)
		status_filter.pressed.disconnect(change_filter)
		faction_filter.pressed.disconnect(change_filter)
	)
	refresh_gallery.call()

	# Fade in animation
	fs.modulate.a = 0.0
	var tw = fs.create_tween()
	tw.tween_property(fs, "modulate:a", 1.0, 0.18)

# --- Hero Detail Popup (Opened from Fullscreen Gallery) ---
func _show_hero_detail_popup(hero: Dictionary, is_owned: bool, parent_layer: Control, initial_tab: String = "skills", initial_skin: String = "") -> void:
	if not is_instance_valid(parent_layer):
		return

	var existing = parent_layer.get_node_or_null("HeroDetailPopup")
	if is_instance_valid(existing):
		existing.queue_free()

	var popup = Control.new()
	popup.name = "HeroDetailPopup"
	popup.set_anchors_preset(PRESET_FULL_RECT)
	popup.z_index = 95
	parent_layer.add_child(popup)
	_hero_detail_overlay = popup

	_collection_backdrop(popup)
	var close_popup := func():
		AudioManager.play_card_select()
		popup.queue_free()

	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 62)
	margin.add_theme_constant_override("margin_right", 62)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 22)
	popup.add_child(margin)
	var page := VBoxContainer.new()
	page.add_theme_constant_override("separation", 10)
	margin.add_child(page)
	var header := HBoxContainer.new()
	page.add_child(header)
	var title := _collection_label("Danh tướng", 20, Color("#e9cd95"))
	title.size_flags_horizontal = SIZE_EXPAND_FILL
	header.add_child(title)
	var back := Button.new()
	back.text = "✕"
	back.tooltip_text = "Quay lại"
	back.custom_minimum_size = Vector2(52, 40)
	back.pressed.connect(close_popup)
	header.add_child(back)

	var columns := HBoxContainer.new()
	columns.size_flags_vertical = SIZE_EXPAND_FILL
	columns.add_theme_constant_override("separation", 28)
	page.add_child(columns)
	var portrait := PanelContainer.new()
	portrait.size_flags_horizontal = SIZE_EXPAND_FILL
	portrait.size_flags_stretch_ratio = 0.82
	columns.add_child(portrait)
	portrait.add_theme_stylebox_override("panel", StyleBoxEmpty.new())
	var stage := Control.new()
	stage.clip_contents = true
	portrait.add_child(stage)
	var hid := int(hero.id)
	var hero_skins := HeroDatabase.get_hero_skins(hid)
	var big_img := TextureRect.new()
	big_img.name = "HeroPortrait"
	big_img.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	big_img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	big_img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	big_img.mouse_filter = MOUSE_FILTER_IGNORE
	big_img.offset_left = 10
	big_img.offset_top = 10
	big_img.offset_right = -10
	big_img.offset_bottom = -10
	stage.add_child(big_img)
	var portrait_rim := HeroLevelBadge.GildedFrame.new()
	portrait_rim.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	var plaque := PanelContainer.new()
	stage.add_child(plaque)
	plaque.set_anchors_and_offsets_preset(PRESET_BOTTOM_WIDE)
	plaque.grow_vertical = GROW_DIRECTION_BEGIN
	var plaque_style := StyleBoxFlat.new()
	plaque_style.bg_color = Color("#102c23f2")
	plaque_style.border_color = Color("#a58a59")
	plaque_style.border_width_top = 1
	plaque_style.content_margin_left = 14
	plaque_style.content_margin_right = 14
	plaque_style.content_margin_top = 7
	plaque_style.content_margin_bottom = 7
	plaque.add_theme_stylebox_override("panel", plaque_style)
	var legends := VBoxContainer.new()
	plaque.add_child(legends)
	var name_row := HBoxContainer.new()
	legends.add_child(name_row)
	var name_lbl := _collection_label(str(hero.name), 25, Color("#ffe6a9"))
	name_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	name_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	name_row.add_child(name_lbl)
	var level_chip := PanelContainer.new()
	level_chip.size_flags_vertical = SIZE_SHRINK_CENTER
	name_row.add_child(level_chip)
	var level_lbl := HeroLevelBadge.new()
	level_chip.add_child(level_lbl)
	var vitals := HBoxContainer.new()
	legends.add_child(vitals)
	var faction := str(hero.get("faction", "Đại Việt"))
	vitals.add_child(_collection_label(faction, 15, HeroDatabase.get_faction_color(faction).lightened(0.35)))
	vitals.add_spacer(false)
	var lotus := HBoxContainer.new()
	lotus.add_theme_constant_override("separation", 1)
	vitals.add_child(lotus)
	var hp_lbl := _collection_label("", 14, Color("#e3e9dc"))
	vitals.add_child(hp_lbl)
	var skin_badge_lbl := _collection_label("", 14, Color("#dde6f2"))
	legends.add_child(skin_badge_lbl)
	var refresh_detail_hero_stats := func():
		var state := AuthManager.can_upgrade_hero_to_lv2(hid)
		level_lbl.set_level(bool(state.is_owned), int(state.level))
		portrait_rim.set_level(bool(state.is_owned), int(state.level))
		var hp := HeroDatabase.get_hero_hp_stats(hid, int(state.level))
		hp_lbl.text = "%d/%d máu" % [hp.starting_hp, hp.max_hp]
		for old_icon in lotus.get_children():
			old_icon.free()
		for index in range(int(hp.max_hp)):
			var icon := TextureRect.new()
			icon.custom_minimum_size = Vector2(18, 18)
			icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			icon.texture = preload("res://assets/ui/lotus_full.png") if index < int(hp.starting_hp) else preload("res://assets/ui/lotus_empty.png")
			lotus.add_child(icon)
	refresh_detail_hero_stats.call()
	stage.add_child(portrait_rim)

	var right_col := VBoxContainer.new()
	right_col.size_flags_horizontal = SIZE_EXPAND_FILL
	right_col.add_theme_constant_override("separation", 8)
	columns.add_child(right_col)
	var tabs := HBoxContainer.new()
	right_col.add_child(tabs)
	var group := ButtonGroup.new()
	for caption in ["Kỹ năng", "Ngoại trang", "Đột phá", "Công Huân"]:
		var tab := Button.new()
		tab.text = caption
		tab.size_flags_horizontal = SIZE_EXPAND_FILL
		tab.custom_minimum_size.y = 42
		tab.toggle_mode = true
		tab.button_group = group
		tabs.add_child(tab)
	var tab_skills_btn := tabs.get_child(0) as Button
	var tab_skins_btn := tabs.get_child(1) as Button
	var tab_upgrade_btn := tabs.get_child(2) as Button
	var info := PanelContainer.new()
	info.size_flags_vertical = SIZE_EXPAND_FILL
	var info_style := plaque_style.duplicate() as StyleBoxFlat
	info_style.set_border_width_all(1)
	info.add_theme_stylebox_override("panel", info_style)
	right_col.add_child(info)
	var skill_scroll := ScrollContainer.new()
	skill_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	info.add_child(skill_scroll)
	var skill_list := VBoxContainer.new()
	skill_list.size_flags_horizontal = SIZE_EXPAND_FILL
	skill_list.add_theme_constant_override("separation", 10)
	skill_scroll.add_child(skill_list)
	var skin_info_scroll := ScrollContainer.new()
	skin_info_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	info.add_child(skin_info_scroll)
	var skin_info := VBoxContainer.new()
	skin_info.size_flags_horizontal = SIZE_EXPAND_FILL
	skin_info.add_theme_constant_override("separation", 8)
	skin_info_scroll.add_child(skin_info)
	var skin_title := _collection_label("", 22, Color("#ffe1a1"))
	skin_info.add_child(skin_title)
	var skin_desc := _collection_label("", 16, Color("#e4e5e9"))
	skin_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	skin_info.add_child(skin_desc)
	var upgrade_scroll := ScrollContainer.new()
	upgrade_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	info.add_child(upgrade_scroll)
	var upgrade_vbox := VBoxContainer.new()
	upgrade_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
	upgrade_vbox.add_theme_constant_override("separation", 8)
	upgrade_scroll.add_child(upgrade_vbox)
	var mastery_scroll := ScrollContainer.new()
	mastery_scroll.name = "MasteryScroll"
	mastery_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	info.add_child(mastery_scroll)
	var mastery_box := VBoxContainer.new()
	mastery_box.size_flags_horizontal = SIZE_EXPAND_FILL
	mastery_box.add_theme_constant_override("separation", 7)
	mastery_scroll.add_child(mastery_box)
	var mastery_tab := tabs.get_child(3) as Button
	var refresh_mastery := func():
		mastery_tab.text = "● Công Huân" if AuthManager.mastery_ready(hid) else "Công Huân"
		if mastery_scroll.visible: _fill_mastery(mastery_box, hid)
	AuthManager.profile_updated.connect(refresh_mastery)
	popup.tree_exiting.connect(func(): AuthManager.profile_updated.disconnect(refresh_mastery))
	var strip_header := HBoxContainer.new()
	right_col.add_child(strip_header)
	var strip_title := _collection_label("Trang phục · %d" % hero_skins.size(), 17, Color("#efdaa7"))
	strip_title.size_flags_horizontal = SIZE_EXPAND_FILL
	strip_header.add_child(strip_title)
	var equip := Button.new()
	equip.name = "EquipSkin"
	equip.custom_minimum_size = Vector2(138, 38)
	strip_header.add_child(equip)
	var strip := ScrollContainer.new()
	strip.name = "SkinStrip"
	strip.custom_minimum_size.y = 185
	strip.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	strip.follow_focus = true
	right_col.add_child(strip)
	var skin_list := HBoxContainer.new()
	skin_list.add_theme_constant_override("separation", 12)
	strip.add_child(skin_list)
	var switch_to_tab := func(tab_name: String, play_sfx: bool = true):
		if play_sfx:
			AudioManager.play_card_select()
		skill_scroll.visible = tab_name == "skills"
		skin_info_scroll.visible = tab_name == "skins"
		upgrade_scroll.visible = tab_name == "upgrade"
		var active := tab_upgrade_btn if upgrade_scroll.visible else (tab_skins_btn if skin_info_scroll.visible else tab_skills_btn)
		mastery_scroll.visible = tab_name == "mastery"
		strip.visible = not mastery_scroll.visible
		strip_header.visible = strip.visible
		if mastery_scroll.visible: active = mastery_tab
		active.button_pressed = true
		refresh_mastery.call()
	var refresh_upgrade_panel = func():
		for child in upgrade_vbox.get_children():
			child.queue_free()
		var up_info: Dictionary = AuthManager.can_upgrade_hero_to_lv2(hid) if AuthManager else {
			"can_upgrade": false, "is_owned": is_owned, "is_max_level": false, "level": 1,
			"shards": 0, "shards_needed": 100, "silver": 0, "silver_needed": 50000, "reason": "Chưa kết nối"
		}
		var cur_lv: int = int(up_info.get("level", 1))
		var is_lv2: bool = bool(up_info.get("is_max_level", false))
		var can_up: bool = bool(up_info.get("can_upgrade", false))
		var cur_sh: int = int(up_info.get("shards", 0))
		var req_sh: int = int(up_info.get("shards_needed", 100))
		var cur_sil: int = int(up_info.get("silver", 0))
		var req_sil: int = int(up_info.get("silver_needed", 50000))
		var h_base: Dictionary = HeroDatabase.get_hero_hp_stats(hid, 1) if (HeroDatabase and HeroDatabase.has_method("get_hero_hp_stats")) else {}
		var b_max := int(h_base.get("max_hp", 4))
		var b_start := int(h_base.get("starting_hp", b_max))

		tab_upgrade_btn.tooltip_text = "Level %d" % cur_lv
		# 1. Comparison Card: Lv.1 vs Lv.2
		var comp_card = PanelContainer.new()
		var cc_s = StyleBoxFlat.new()
		cc_s.bg_color = Color(0.07, 0.08, 0.14, 0.96)
		cc_s.border_color = Color(1.0, 0.85, 0.32, 0.9) if is_lv2 else Color(0.42, 0.78, 1.0, 0.65)
		cc_s.border_width_left = 2
		cc_s.border_width_top = 1
		cc_s.border_width_right = 1
		cc_s.border_width_bottom = 1
		cc_s.corner_radius_top_left = 10
		cc_s.corner_radius_top_right = 10
		cc_s.corner_radius_bottom_right = 10
		cc_s.corner_radius_bottom_left = 10
		cc_s.content_margin_left = 14
		cc_s.content_margin_right = 14
		cc_s.content_margin_top = 12
		cc_s.content_margin_bottom = 12
		comp_card.add_theme_stylebox_override("panel", cc_s)
		upgrade_vbox.add_child(comp_card)

		var cc_v = VBoxContainer.new()
		cc_v.add_theme_constant_override("separation", 8)
		comp_card.add_child(cc_v)

		var comp_hdr = Label.new()
		comp_hdr.text = "👑 TƯỚNG ĐÃ ĐẠT CẤP ĐỘ TỐI ĐA (LEVEL 2)" if is_lv2 else "⚡ ĐỘT PHÁ DANH TƯỚNG LÊN LEVEL 2"
		comp_hdr.add_theme_font_size_override("font_size", 14)
		comp_hdr.add_theme_color_override("font_color", Color(1.0, 0.90, 0.42, 1.0))
		cc_v.add_child(comp_hdr)

		var tiers_hbox = HBoxContainer.new()
		tiers_hbox.add_theme_constant_override("separation", 10)
		cc_v.add_child(tiers_hbox)

		var lv1_box = PanelContainer.new()
		lv1_box.size_flags_horizontal = SIZE_EXPAND_FILL
		var l1s = StyleBoxFlat.new()
		l1s.bg_color = Color(0.10, 0.12, 0.18, 0.92)
		l1s.border_color = Color(0.45, 0.55, 0.70, 0.5)
		l1s.border_width_left = 1
		l1s.border_width_top = 1
		l1s.border_width_right = 1
		l1s.border_width_bottom = 1
		l1s.corner_radius_top_left = 8
		l1s.corner_radius_top_right = 8
		l1s.corner_radius_bottom_right = 8
		l1s.corner_radius_bottom_left = 8
		l1s.content_margin_left = 10
		l1s.content_margin_right = 10
		l1s.content_margin_top = 8
		l1s.content_margin_bottom = 8
		lv1_box.add_theme_stylebox_override("panel", l1s)
		var l1_lbl = Label.new()
		var lv1_hp_txt := "%d/%d" % [b_start, b_max] if b_start < b_max else "%d" % b_max
		l1_lbl.text = "LEVEL 1 (Mặc định)\n🪷 Máu: %s" % lv1_hp_txt
		l1_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		l1_lbl.add_theme_font_size_override("font_size", 12)
		l1_lbl.add_theme_color_override("font_color", Color(0.78, 0.84, 0.94, 0.9))
		lv1_box.add_child(l1_lbl)
		tiers_hbox.add_child(lv1_box)

		var arrow_lbl = Label.new()
		arrow_lbl.text = "➜"
		arrow_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		arrow_lbl.add_theme_font_size_override("font_size", 20)
		arrow_lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.30, 1.0))
		tiers_hbox.add_child(arrow_lbl)

		var lv2_box = PanelContainer.new()
		lv2_box.size_flags_horizontal = SIZE_EXPAND_FILL
		var l2s = StyleBoxFlat.new()
		l2s.bg_color = Color(0.22, 0.14, 0.32, 0.96) if is_lv2 else Color(0.15, 0.29, 0.21, 0.98)
		l2s.border_color = Color(1.0, 0.85, 0.32, 0.95)
		l2s.border_width_left = 2
		l2s.border_width_top = 2
		l2s.border_width_right = 2
		l2s.border_width_bottom = 2
		l2s.corner_radius_top_left = 8
		l2s.corner_radius_top_right = 8
		l2s.corner_radius_bottom_right = 8
		l2s.corner_radius_bottom_left = 8
		l2s.content_margin_left = 10
		l2s.content_margin_right = 10
		l2s.content_margin_top = 8
		l2s.content_margin_bottom = 8
		lv2_box.add_theme_stylebox_override("panel", l2s)
		var l2_lbl = Label.new()
		l2_lbl.text = "★ LEVEL 2\n🎴 Lượt đầu: rút thêm 1 lá · giữ thêm 1 lá"
		l2_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		l2_lbl.add_theme_font_size_override("font_size", 12)
		l2_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.48, 1.0))
		lv2_box.add_child(l2_lbl)
		tiers_hbox.add_child(lv2_box)

		# 2. Progress & Requirements Card
		var req_card = PanelContainer.new()
		var rc_s = StyleBoxFlat.new()
		rc_s.bg_color = Color(0.06, 0.07, 0.12, 0.95)
		rc_s.border_color = Color(0.35, 0.45, 0.65, 0.55)
		rc_s.border_width_left = 1
		rc_s.border_width_top = 1
		rc_s.border_width_right = 1
		rc_s.border_width_bottom = 1
		rc_s.corner_radius_top_left = 10
		rc_s.corner_radius_top_right = 10
		rc_s.corner_radius_bottom_right = 10
		rc_s.corner_radius_bottom_left = 10
		rc_s.content_margin_left = 14
		rc_s.content_margin_right = 14
		rc_s.content_margin_top = 12
		rc_s.content_margin_bottom = 12
		req_card.add_theme_stylebox_override("panel", rc_s)
		upgrade_vbox.add_child(req_card)

		var rc_v = VBoxContainer.new()
		rc_v.add_theme_constant_override("separation", 8)
		req_card.add_child(rc_v)

		var bar_title = Label.new()
		bar_title.text = "🧩 TIẾN ĐỘ MẢNH TƯỚNG %s:" % str(hero.get("name", "TƯỚNG")).to_upper()
		bar_title.add_theme_font_size_override("font_size", 12)
		bar_title.add_theme_color_override("font_color", Color(0.62, 0.90, 1.0, 1.0))
		rc_v.add_child(bar_title)

		rc_v.add_child(_build_shard_progress_bar(cur_sh, req_sh, 22.0, true, is_lv2, false))

		if not is_lv2:
			var shard_row = Label.new()
			var ok_sh := cur_sh >= req_sh
			shard_row.text = "• Mảnh tướng: %d / %d %s" % [cur_sh, req_sh, ("✅ Đã đủ" if ok_sh else "(Thiếu %d)" % (req_sh - cur_sh))]
			shard_row.add_theme_font_size_override("font_size", 12)
			shard_row.add_theme_color_override("font_color", Color(0.55, 0.96, 0.72, 1.0) if ok_sh else Color(0.86, 0.90, 0.96, 0.92))
			rc_v.add_child(shard_row)

			var sil_row = Label.new()
			var ok_sil := cur_sil >= req_sil
			sil_row.text = "• Phí nâng cấp: %s / %s Bạc 🪙 %s" % [_format_number(cur_sil), _format_number(req_sil), ("✅ Đã đủ" if ok_sil else "(Thiếu %s Bạc)" % _format_number(req_sil - cur_sil))]
			sil_row.add_theme_font_size_override("font_size", 12)
			sil_row.add_theme_color_override("font_color", Color(0.55, 0.96, 0.72, 1.0) if ok_sil else Color(1.0, 0.62, 0.52, 0.95))
			rc_v.add_child(sil_row)

			var up_btn = Button.new()
			up_btn.custom_minimum_size = Vector2(0, 42)
			up_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND if can_up else Control.CURSOR_ARROW
			if can_up:
				up_btn.text = "⬆️ NÂNG TƯỚNG LÊN LEVEL 2 (-100 MẢNH, -50,000 BẠC)"
				var u_s = StyleBoxFlat.new()
				u_s.bg_color = Color(0.92, 0.70, 0.16, 1.0)
				u_s.border_color = Color(1.0, 0.92, 0.55, 1.0)
				u_s.border_width_left = 2
				u_s.border_width_top = 2
				u_s.border_width_right = 2
				u_s.border_width_bottom = 2
				u_s.corner_radius_top_left = 8
				u_s.corner_radius_top_right = 8
				u_s.corner_radius_bottom_right = 8
				u_s.corner_radius_bottom_left = 8
				u_s.shadow_color = Color(1.0, 0.80, 0.22, 0.5)
				u_s.shadow_size = 8
				up_btn.add_theme_stylebox_override("normal", u_s)
				var u_h = u_s.duplicate()
				u_h.bg_color = Color(1.0, 0.80, 0.25, 1.0)
				up_btn.add_theme_stylebox_override("hover", u_h)
				up_btn.add_theme_color_override("font_color", Color(0.10, 0.06, 0.0, 1.0))
				up_btn.add_theme_font_size_override("font_size", 13)
				up_btn.pressed.connect(_execute_hero_lv2_upgrade.bind(hid))
			else:
				up_btn.text = "🔒 CHƯA ĐỦ ĐIỀU KIỆN (%s)" % str(up_info.get("reason", ""))
				up_btn.disabled = true
				var ud_s = StyleBoxFlat.new()
				ud_s.bg_color = Color(0.14, 0.15, 0.20, 0.82)
				ud_s.corner_radius_top_left = 8
				ud_s.corner_radius_top_right = 8
				ud_s.corner_radius_bottom_right = 8
				ud_s.corner_radius_bottom_left = 8
				up_btn.add_theme_stylebox_override("disabled", ud_s)
				up_btn.add_theme_color_override("font_disabled_color", Color(0.65, 0.68, 0.76, 0.85))
				up_btn.add_theme_font_size_override("font_size", 12)
			rc_v.add_child(up_btn)
		else:
			var maxed_note = Label.new()
			maxed_note.text = "✨ Level 2: ở lượt đầu rút thêm 1 lá và tăng giới hạn giữ bài thêm 1."
			maxed_note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			maxed_note.add_theme_font_size_override("font_size", 12)
			maxed_note.add_theme_color_override("font_color", Color(0.70, 0.96, 0.80, 1.0))
			rc_v.add_child(maxed_note)

	refresh_upgrade_panel.call()
	switch_to_tab.call(initial_tab, false)
	tab_skills_btn.pressed.connect(func(): switch_to_tab.call("skills"))
	tab_skins_btn.pressed.connect(func(): switch_to_tab.call("skins"))
	tab_upgrade_btn.pressed.connect(func(): switch_to_tab.call("upgrade"))
	mastery_tab.pressed.connect(func(): switch_to_tab.call("mastery"))

	var thumbnails := ButtonGroup.new()
	var preview_skin := func(button: BaseButton):
		var skin: Dictionary = hero_skins[int(button.get_meta("skin_index"))]
		var sid := str(skin.id)
		big_img.texture = HeroDatabase.get_skin_texture(hid, sid)
		skin_title.text = str(skin.name)
		skin_desc.text = str(skin.get("desc", ""))
		var equipped := sid == HeroDatabase.get_equipped_skin_id(hid)
		var available := HeroDatabase.is_hero_owned(hid) and HeroDatabase.is_skin_owned(hid, sid)
		skin_badge_lbl.text = ("Đang mang · %s" if equipped and available else "Xem thử · %s") % skin.name
		equip.text = ("Đang mang" if equipped else "Trang bị") if available else "Chưa sở hữu"
		equip.disabled = equipped or not available
	var initial_tile: Button
	for index in range(hero_skins.size()):
		var skin: Dictionary = hero_skins[index]
		var tile := Button.new()
		tile.custom_minimum_size = Vector2(150, 176)
		tile.toggle_mode = true
		tile.button_group = thumbnails
		tile.set_meta("skin_index", index)
		tile.tooltip_text = "Xem thử %s" % skin.name
		for state in ["normal", "hover", "pressed", "hover_pressed", "disabled"]:
			tile.add_theme_stylebox_override(state, StyleBoxEmpty.new())
		skin_list.add_child(tile)
		var thumb := TextureRect.new()
		thumb.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
		thumb.offset_left = 10
		thumb.offset_top = 10
		thumb.offset_right = -10
		thumb.offset_bottom = -52
		thumb.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		thumb.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		thumb.texture = HeroDatabase.get_skin_texture(hid, str(skin.id))
		thumb.mouse_filter = MOUSE_FILTER_IGNORE
		tile.add_child(thumb)
		var skin_rim := HeroLevelBadge.GildedFrame.new()
		skin_rim.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
		skin_rim.offset_bottom = -48
		tile.add_child(skin_rim)
		tile.toggled.connect(skin_rim.set_selected)
		var selected_mark := _collection_label("✓", 20, Color("#edc978"))
		selected_mark.name = "SkinSelected"
		selected_mark.set_anchors_and_offsets_preset(PRESET_TOP_RIGHT)
		selected_mark.position = Vector2(-28, 4)
		selected_mark.mouse_filter = MOUSE_FILTER_IGNORE
		selected_mark.visible = false
		tile.add_child(selected_mark)
		tile.toggled.connect(selected_mark.set_visible)
		var caption := _collection_label(str(skin.name), 13, Color("#f1e6cc"))
		caption.set_anchors_and_offsets_preset(PRESET_BOTTOM_WIDE)
		caption.offset_left = 4
		caption.offset_right = -4
		caption.offset_top = -54
		caption.offset_bottom = -22
		caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		caption.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		caption.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		caption.add_theme_constant_override("line_spacing", 0)
		caption.mouse_filter = MOUSE_FILTER_IGNORE
		tile.add_child(caption)
		var tier := _collection_label(str(skin.tier), 14, Color("#75baff"))
		tier.name = "SkinTier"
		tier.set_anchors_and_offsets_preset(PRESET_BOTTOM_WIDE)
		tier.offset_top = -23
		tier.offset_bottom = -2
		tier.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		tier.mouse_filter = MOUSE_FILTER_IGNORE
		tile.add_child(tier)
		if str(skin.id) == HeroDatabase.get_equipped_skin_id(hid):
			tile.button_pressed = true
		if skin.id == initial_skin:
			initial_tile = tile
	if initial_tile:
		initial_tile.button_pressed = true
		strip.ensure_control_visible.call_deferred(initial_tile)
	thumbnails.pressed.connect(preview_skin)
	preview_skin.call(thumbnails.get_pressed_button())
	equip.pressed.connect(func():
		var chosen := thumbnails.get_pressed_button()
		var skin: Dictionary = hero_skins[int(chosen.get_meta("skin_index"))]
		if HeroDatabase.is_hero_owned(hid) and HeroDatabase.is_skin_owned(hid, str(skin.id)):
			HeroDatabase.equip_skin(hid, str(skin.id))
			AudioManager.play_card_select()
			preview_skin.call(chosen)
	)
	var refresh_detail := func():
		refresh_detail_hero_stats.call()
		refresh_upgrade_panel.call()
		preview_skin.call(thumbnails.get_pressed_button())
	AuthManager.profile_updated.connect(refresh_detail)
	popup.tree_exiting.connect(func(): AuthManager.profile_updated.disconnect(refresh_detail))
	var skills = hero.get("skills", [])
	if skills is Array and not skills.is_empty():
		for sk in skills:
			if not (sk is Dictionary):
				continue
			var sk_name = str(sk.get("name", "Kỹ năng"))
			var sk_desc = str(sk.get("desc", ""))

			var sk_card = PanelContainer.new()
			sk_card.size_flags_horizontal = SIZE_EXPAND_FILL
			var sc_style = StyleBoxFlat.new()
			sc_style.bg_color = Color(0.06, 0.07, 0.11, 0.95)
			sc_style.border_color = Color(0.85, 0.72, 0.32, 0.6)
			sc_style.border_width_left = 2
			sc_style.border_width_top = 1
			sc_style.border_width_right = 1
			sc_style.border_width_bottom = 1
			sc_style.corner_radius_top_left = 8
			sc_style.corner_radius_top_right = 8
			sc_style.corner_radius_bottom_right = 8
			sc_style.corner_radius_bottom_left = 8
			sc_style.content_margin_left = 14
			sc_style.content_margin_right = 14
			sc_style.content_margin_top = 10
			sc_style.content_margin_bottom = 10
			sk_card.add_theme_stylebox_override("panel", sc_style)

			var sk_vbox = VBoxContainer.new()
			sk_vbox.add_theme_constant_override("separation", 6)
			sk_card.add_child(sk_vbox)

			var sk_hdr = HBoxContainer.new()
			var name_tag = Label.new()
			name_tag.text = "❖  " + sk_name
			name_tag.add_theme_font_size_override("font_size", 15)
			name_tag.add_theme_color_override("font_color", Color(1.0, 0.88, 0.42, 1.0))
			sk_hdr.add_child(name_tag)

			var sk_spacer = Control.new()
			sk_spacer.size_flags_horizontal = SIZE_EXPAND_FILL
			sk_hdr.add_child(sk_spacer)

			# Skill type pill
			var lower_desc = (sk_name + " " + sk_desc).to_lower()
			var type_text = "BỊ ĐỘNG"
			if "bật:" in lower_desc or "trong giai đoạn" in lower_desc or "một lần mỗi lượt" in lower_desc or "có thể dùng" in lower_desc or "bỏ 1 lá" in lower_desc or "đổi 2 lá" in lower_desc:
				type_text = "CHỦ ĐỘNG"
			elif "khi rơi vào" in lower_desc or "khi mất máu" in lower_desc or "khi bị" in lower_desc or "sau khi" in lower_desc or "khi đánh ra" in lower_desc or "khi bạn dùng" in lower_desc or "khi bạn gây" in lower_desc or "khi người khác" in lower_desc:
				type_text = "KÍCH HOẠT"

			var type_lbl = Label.new()
			type_lbl.text = "〔 %s 〕" % type_text
			type_lbl.add_theme_font_size_override("font_size", 11)
			type_lbl.add_theme_color_override("font_color", Color(0.55, 0.85, 1.0, 0.9))
			sk_hdr.add_child(type_lbl)
			sk_vbox.add_child(sk_hdr)

			var desc_lbl = Label.new()
			desc_lbl.text = sk_desc
			desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			desc_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
			desc_lbl.add_theme_font_size_override("font_size", 13)
			desc_lbl.add_theme_color_override("font_color", Color(0.90, 0.92, 0.95, 0.95))
			sk_vbox.add_child(desc_lbl)

			skill_list.add_child(sk_card)

	popup.modulate.a = 0.0
	popup.create_tween().tween_property(popup, "modulate:a", 1.0, 0.14)

func _progress_button(parent: Control, caption: String, action: Callable, enabled := true) -> Button:
	var button := Button.new()
	button.text = caption
	button.custom_minimum_size.y = 56 if UIScaleManager.is_mobile_mode() else 42
	button.disabled = not enabled
	_style_white_gold_button(button, 6, 1)
	button.pressed.connect(action)
	parent.add_child(button)
	return button

func _make_row_card(border_col := Color("#4c4232"), bg_col := Color(0.08, 0.07, 0.13, 0.92), pad := 10) -> PanelContainer:
	var card := PanelContainer.new()
	card.size_flags_horizontal = SIZE_EXPAND_FILL
	var st := StyleBoxFlat.new()
	st.bg_color = bg_col
	st.border_color = border_col
	st.set_border_width_all(1)
	st.set_corner_radius_all(8)
	st.set_content_margin_all(pad)
	card.add_theme_stylebox_override("panel", st)
	return card

func _make_mini_frame_icon(hid: int, is_gold: bool) -> Control:
	var box := PanelContainer.new()
	box.custom_minimum_size = Vector2(28, 28)
	box.size_flags_vertical = SIZE_SHRINK_CENTER
	var st := StyleBoxFlat.new()
	st.bg_color = Color("#eeba4b26") if is_gold else Color(0.08, 0.14, 0.16, 0.95)
	st.border_color = Color("#ffd477") if is_gold else Color("#a3e6dc")
	st.set_border_width_all(2)
	st.set_corner_radius_all(5)
	st.set_content_margin_all(2)
	box.add_theme_stylebox_override("panel", st)
	var hero := HeroDatabase.get_hero(hid)
	var tex := HeroDatabase.get_avatar_texture(str(hero.get("avatarPath", "")), hid)
	if tex:
		var av := TextureRect.new()
		av.texture = tex
		av.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		av.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		av.set_anchors_preset(PRESET_FULL_RECT)
		box.add_child(av)
	return box

func _make_mastery_reward_icon(hid: int, reward_tier: int) -> Control:
	var db = AuthManager.Rewards
	match reward_tier:
		2:
			return _make_mini_frame_icon(hid, false)
		3:
			return db.make_item_icon("earn_bounty", 28)
		4:
			return db.make_item_icon("silver", 26)
		5:
			return _make_mini_frame_icon(hid, false)
		6:
			return db.make_item_icon("silver", 26) if AuthManager.is_hero_level2(hid) else _make_mini_frame_icon(hid, false)
		7:
			return db.make_item_icon("skin_ticket", 28)
		8:
			return _make_mini_frame_icon(hid, true)
		9:
			return db.make_item_icon("ngoc_ty", 28)
		10:
			return db.make_item_icon("rank_emperor", 28)
	return null

func _build_mastery_earn_guide() -> Control:
	var card := PanelContainer.new()
	var st := StyleBoxFlat.new()
	st.bg_color = Color(0.07, 0.06, 0.12, 0.92)
	st.border_color = Color("#876b39")
	st.set_border_width_all(1)
	st.set_corner_radius_all(8)
	st.set_content_margin_all(9)
	card.add_theme_stylebox_override("panel", st)
	var wrap := VBoxContainer.new()
	wrap.add_theme_constant_override("separation", 6)
	card.add_child(wrap)
	var hdr := HBoxContainer.new()
	wrap.add_child(hdr)
	var title := _collection_label("Cách kiếm Công Huân  ·  tối đa +65 / trận", 13, Color("#ffd988"))
	title.size_flags_horizontal = SIZE_EXPAND_FILL
	hdr.add_child(title)
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 6)
	wrap.add_child(grid)
	var db = AuthManager.Rewards
	for item in [
		["earn_battle", "Đấu +15 · Thắng +20", "Mọi chế độ đấu người"],
		["earn_damage", "Gây ≥ 4 sát thương", "+10 XP"],
		["earn_kill", "Hạ gục ≥ 1 tướng", "+10 XP"],
		["earn_bounty", "Xong Mật Lệnh trận", "+10 XP"],
	]:
		var cell := HBoxContainer.new()
		cell.size_flags_horizontal = SIZE_EXPAND_FILL
		cell.add_theme_constant_override("separation", 7)
		var icon: TextureRect = db.make_item_icon(item[0], 26)
		if icon:
			icon.size_flags_vertical = SIZE_SHRINK_CENTER
			cell.add_child(icon)
		var txt := VBoxContainer.new()
		txt.size_flags_horizontal = SIZE_EXPAND_FILL
		txt.add_theme_constant_override("separation", 0)
		var l1 := _collection_label(item[1], 12, Color("#f2e4c8"))
		var l2 := _collection_label(item[2], 12, Color("#9ee5c3"))
		txt.add_child(l1)
		txt.add_child(l2)
		cell.add_child(txt)
		grid.add_child(cell)
	var note := _collection_label("Điều kiện: đánh ≥ 2 lá, gây ≥ 1 sát thương hoặc sống ≥ 2 lượt (không thoát giữa trận).", 11, Color("#a5a9b5"))
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	wrap.add_child(note)
	return card

func _fill_mastery(box: VBoxContainer, hid: int) -> void:
	for child in box.get_children():
		box.remove_child(child)
		child.queue_free()
	var xp := AuthManager.mastery_xp_for(hid)
	var tier := AuthManager.Albums.tier(xp)
	var next := int(AuthManager.Albums.XP[mini(9, tier)])
	box.add_child(_collection_label("Bậc %d   ·   %d / %d Công Huân" % [tier, xp, next], 19, Color("#ffe1a1")))
	box.add_child(_build_shard_progress_bar(xp, next, 10, false, tier == 10))
	box.add_child(_build_mastery_earn_guide())
	if AuthManager.mastery_shard_boxes > 0:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 6)
		var chest_icon: TextureRect = AuthManager.Rewards.make_item_icon("shard_box", 28)
		if chest_icon: row.add_child(chest_icon)
		var pick := OptionButton.new()
		for h in HeroDatabase.get_all_heroes(): pick.add_item(h.name, h.id)
		pick.select(pick.get_item_index(hid))
		pick.size_flags_horizontal = SIZE_EXPAND_FILL
		row.add_child(pick)
		_progress_button(row, "Mở rương · 20 mảnh", func(): AuthManager.open_mastery_shard_box(pick.get_selected_id()))
		box.add_child(row)
	if AuthManager.mastery_claimed(hid, 4):
		_progress_button(box, "▶ Nghe thoại · " + str(HeroDatabase.get_hero(hid).name), func():
			AudioManager.play_lobby_quote(hid, randi_range(0, HeroDatabase.get_hero_quotes(hid).size() - 1))
		)
	for reward_tier in range(2, 11):
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		var icon := _make_mastery_reward_icon(hid, reward_tier)
		if icon:
			icon.size_flags_vertical = SIZE_SHRINK_CENTER
			row.add_child(icon)
		var claimed := AuthManager.mastery_claimed(hid, reward_tier)
		var reward := str(AuthManager.Albums.REWARDS[reward_tier])
		if reward_tier == 3: reward = HeroDatabase.mastery_title(hid)
		var label := _collection_label("Bậc %d   ·   %s" % [reward_tier, reward], 15, Color("#f0dfc6") if reward_tier <= tier else Color("#b5b1ad"))
		label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		label.size_flags_horizontal = SIZE_EXPAND_FILL
		row.add_child(label)
		var status := "Đã nhận" if claimed else ("Nhận" if reward_tier <= tier else "%d XP" % AuthManager.Albums.XP[reward_tier - 1])
		var claim := _progress_button(row, status, AuthManager.claim_hero_mastery_reward.bind(hid, reward_tier), not claimed and reward_tier <= tier)
		claim.custom_minimum_size.x = 114
		claim.name = "ClaimTier%d" % reward_tier
		box.add_child(row)

func _open_chronicle(page := "co_viet") -> void:
	var db = AuthManager.Albums
	var entry: Dictionary = db.PAGES[page]
	var state := AuthManager.album_progress(page)
	var box := VBoxContainer.new()
	box.size_flags_horizontal = SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 8)
	var chapters := OptionButton.new()
	chapters.name = "Chapters"
	var keys: Array = db.PAGES.keys()
	for key in keys: chapters.add_item(db.PAGES[key].title)
	chapters.select(keys.find(page))
	chapters.custom_minimum_size.y = 44
	chapters.item_selected.connect(func(index: int): _open_chronicle(keys[index]))
	if UIScaleManager.is_mobile_mode(): chapters.custom_minimum_size.y = 56
	box.add_child(chapters)
	var summary := HBoxContainer.new()
	summary.add_theme_constant_override("separation", 14)
	box.add_child(summary)
	var back := TextureRect.new()
	back.custom_minimum_size = Vector2(72, 100)
	back.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	back.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	back.texture = db.card_back(page)
	summary.add_child(back)
	var heading := VBoxContainer.new()
	heading.alignment = BoxContainer.ALIGNMENT_CENTER
	summary.add_child(heading)
	heading.add_child(_collection_label(entry.title, 22, Color("#ffe2a2")))
	heading.add_child(_collection_label("Sở hữu %d/%d   ·   Tinh thông %d/%d" % [state.owned, state.total, state.trained, state.needed], 16, Color("#d9c6a3")))
	var reward_chips := [
		[["silver", "1.000 Bạc"], ["hero_ticket", "1 Vé Tướng"]],
		[["silver", "2.000 Bạc"], ["earn_bounty", "“%s”" % entry.emote]],
		[["silver", "Lưng bài"], ["rank_emperor", entry.epic]]
	]
	var goals := ["Sở hữu %d tướng" % ceili(state.total * 0.6), "Sở hữu cả trang", "%d tướng Level 2 hoặc Công Huân 5" % state.needed]
	var medal_icons := [AuthManager.Rewards.item_texture("hero_ticket"), AuthManager.Rewards.item_texture("earn_bounty"), db.card_back(page)]
	for i in db.MEDALS.size():
		var medal: String = db.MEDALS[i]
		var card := _make_row_card(Color("#c49d56") if state[medal] else Color("#3c352c"))
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		card.add_child(row)
		if medal_icons[i]:
			var m_icon := TextureRect.new()
			m_icon.texture = medal_icons[i]
			m_icon.custom_minimum_size = Vector2(30, 30)
			m_icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			m_icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			m_icon.size_flags_vertical = SIZE_SHRINK_CENTER
			row.add_child(m_icon)
		var info_col := VBoxContainer.new()
		info_col.size_flags_horizontal = SIZE_EXPAND_FILL
		info_col.add_theme_constant_override("separation", 3)
		info_col.add_child(_collection_label("%s  ·  %s" % [medal, goals[i]], 15, Color("#efd6a4")))
		var r_strip := HFlowContainer.new()
		r_strip.add_theme_constant_override("h_separation", 12)
		for idx_chip in reward_chips[i].size():
			var chip_pair: Array = reward_chips[i][idx_chip]
			if i == 2 and idx_chip == 0 and db.card_back(page):
				var back_row := HBoxContainer.new()
				back_row.add_theme_constant_override("separation", 5)
				var b_rect := TextureRect.new()
				b_rect.texture = db.card_back(page)
				b_rect.custom_minimum_size = Vector2(18, 24)
				b_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
				b_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
				back_row.add_child(b_rect)
				back_row.add_child(_collection_label("Lưng bài", 13, Color("#a5e4d2")))
				r_strip.add_child(back_row)
			else:
				r_strip.add_child(AuthManager.Rewards.make_reward_chip(str(chip_pair[0]), str(chip_pair[1]), 18, Color("#c7e7dc"), 13))
		info_col.add_child(r_strip)
		row.add_child(info_col)
		var claimed := AuthManager.album_claimed(page, medal)
		if claimed and medal == "Vàng":
			_progress_button(row, "Tháo lưng bài" if AuthManager.equipped_card_back == "album_back_" + page else "Dùng lưng bài", func():
				AuthManager.equip_album_back(page)
				_open_chronicle(page)
			)
		else:
			_progress_button(row, "Đã nhận" if claimed else ("Nhận thưởng" if state[medal] else "Chưa đạt"), func():
				if AuthManager.claim_album_milestone(page, medal): _open_chronicle(page)
			, not claimed and state[medal])
		box.add_child(card)
	box.add_child(HSeparator.new())
	var roster := GridContainer.new()
	roster.columns = 3
	roster.add_theme_constant_override("h_separation", 10)
	roster.add_theme_constant_override("v_separation", 6)
	box.add_child(roster)
	for hid in entry.hero_ids:
		var hero := HeroDatabase.get_hero(hid)
		var owns := HeroDatabase.is_hero_owned(hid)
		var trained := owns and (AuthManager.is_hero_level2(hid) or AuthManager.Albums.tier(AuthManager.mastery_xp_for(hid)) >= 5)
		var cell := HBoxContainer.new()
		cell.size_flags_horizontal = SIZE_EXPAND_FILL
		cell.add_theme_constant_override("separation", 6)
		var av_box := _make_mini_frame_icon(hid, trained)
		if not owns:
			av_box.modulate = Color(0.65, 0.65, 0.72, 0.45)
		elif not trained:
			var st := StyleBoxFlat.new()
			st.bg_color = Color(0.08, 0.14, 0.16, 0.95)
			st.border_color = Color("#58b69d")
			st.set_border_width_all(1)
			st.set_corner_radius_all(5)
			st.set_content_margin_all(2)
			av_box.add_theme_stylebox_override("panel", st)
		cell.add_child(av_box)
		var sign := " ★" if trained else ""
		var label := _collection_label(str(hero.name) + sign, 14, Color("#efd88b") if trained else (Color("#a4dec9") if owns else Color("#8f95a3")))
		label.size_flags_horizontal = SIZE_EXPAND_FILL
		cell.add_child(label)
		roster.add_child(cell)
	var inset := MarginContainer.new()
	for edge in ["left", "right", "top", "bottom"]: inset.add_theme_constant_override("margin_" + edge, 14)
	inset.add_child(box)
	_show_modal("SỬ KÝ TRIỀU ĐẠI", inset)

func _build_heroes_content() -> Control:
	call_deferred("_show_fullscreen_heroes")
	var dummy = Control.new()
	dummy.custom_minimum_size = Vector2(1, 1)
	return dummy

# --- LỊCH ĐIỂM DANH THÁNG ---
func _format_short_silver(amount: int) -> String:
	if amount >= 1000:
		var k := float(amount) / 1000.0
		return ("%.1fK" % k).replace(".0K", "K")
	return str(amount)

func _format_compact_reward(reward: Dictionary) -> String:
	var parts: Array[String] = []
	var tickets := int(reward.get("tickets", 0))
	var gold := int(reward.get("gold", 0))
	var silver := int(reward.get("silver", 0))
	if tickets > 0:
		parts.append("📜%d" % tickets)
	if gold > 0:
		parts.append("💎%d" % gold)
	if silver > 0:
		parts.append("🪙%s" % _format_short_silver(silver))
	return "  ".join(parts)

func _show_monthly_checkin_modal() -> void:
	var ctx: Dictionary = AuthManager.get_monthly_calendar_context() if AuthManager and AuthManager.has_method("get_monthly_calendar_context") else {
		"year": 2026, "month": 11, "day": 1
	}
	var m_num := int(ctx.get("month", 11))
	var y_num := int(ctx.get("year", 2026))
	_show_modal("📅 LỊCH ĐIỂM DANH THÁNG %02d/%d" % [m_num, y_num], _build_monthly_checkin_content())

func _update_checkin_button_status() -> void:
	var has_reward: bool = AuthManager.can_claim_any_monthly_reward() if AuthManager and AuthManager.has_method("can_claim_any_monthly_reward") else false
	if is_instance_valid(_checkin_badge_dot):
		_checkin_badge_dot.visible = has_reward
	if is_instance_valid(checkin_btn_ref):
		if AuthManager and AuthManager.has_method("get_monthly_calendar_context"):
			var ctx := AuthManager.get_monthly_calendar_context()
			var cnt: int = AuthManager.monthly_checkin_days.size()
			var total_d: int = int(ctx.get("days_in_month", 30))
			if has_reward:
				checkin_btn_ref.text = "📅 Điểm Danh (%d/%d · Có Quà!)" % [cnt, total_d]
			else:
				checkin_btn_ref.text = "📅 Lịch Điểm Danh (%d/%d)" % [cnt, total_d]

func _build_7day_rewards_content() -> Control:
	return _build_monthly_checkin_content()

func _build_monthly_checkin_content() -> Control:
	var container = VBoxContainer.new()
	container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	container.add_theme_constant_override("separation", 10)

	var ctx: Dictionary = AuthManager.get_monthly_calendar_context() if AuthManager and AuthManager.has_method("get_monthly_calendar_context") else {
		"year": 2026, "month": 11, "day": 26, "days_in_month": 30, "first_weekday_idx": 6
	}
	var year_num: int = int(ctx.get("year", 2026))
	var month_num: int = int(ctx.get("month", 11))
	var today_day: int = int(ctx.get("day", 1))
	var days_in_month: int = int(ctx.get("days_in_month", 30))
	var first_weekday_idx: int = int(ctx.get("first_weekday_idx", 0))
	var claimed_count: int = AuthManager.monthly_checkin_days.size() if AuthManager else 0
	var can_claim_today: bool = AuthManager.can_claim_monthly_checkin_today() if AuthManager and AuthManager.has_method("can_claim_monthly_checkin_today") else false

	# 1. Header Banner (Tháng / Năm + Tổng tiến trình + Nút Điểm Danh Hôm Nay)
	var status_panel = PanelContainer.new()
	var sp_style = StyleBoxFlat.new()
	sp_style.bg_color = Color(0.08, 0.11, 0.18, 0.96)
	sp_style.border_color = Color(0.22, 0.84, 1.0, 0.72)
	sp_style.set_border_width_all(2)
	sp_style.set_corner_radius_all(12)
	sp_style.content_margin_left = 14
	sp_style.content_margin_right = 14
	sp_style.content_margin_top = 10
	sp_style.content_margin_bottom = 10
	status_panel.add_theme_stylebox_override("panel", sp_style)

	var status_hbox = HBoxContainer.new()
	status_hbox.add_theme_constant_override("separation", 14)

	var info_vbox = VBoxContainer.new()
	info_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	info_vbox.add_theme_constant_override("separation", 3)

	var month_hdr = Label.new()
	month_hdr.text = "🗓️ THÁNG %02d · NĂM %d  —  ĐIỂM DANH MỖI NGÀY" % [month_num, year_num]
	month_hdr.add_theme_font_size_override("font_size", 14)
	month_hdr.add_theme_color_override("font_color", Color(1.0, 0.88, 0.40, 1.0))
	info_vbox.add_child(month_hdr)

	var sub_lbl = Label.new()
	sub_lbl.text = "Hôm nay: %02d/%02d/%d   •   Đã điểm danh: %d/%d ngày trong tháng" % [today_day, month_num, year_num, claimed_count, days_in_month]
	sub_lbl.add_theme_font_size_override("font_size", 12)
	sub_lbl.add_theme_color_override("font_color", Color(0.75, 0.86, 0.96, 0.95))
	info_vbox.add_child(sub_lbl)
	status_hbox.add_child(info_vbox)

	var claim_today_btn = Button.new()
	claim_today_btn.custom_minimum_size = Vector2(215, 42)
	if can_claim_today:
		claim_today_btn.text = "🎁 ĐIỂM DANH NGÀY %02d" % today_day
		_style_bronze_drum_cta(claim_today_btn)
		claim_today_btn.pressed.connect(func():
			claim_today_btn.disabled = true
			if AuthManager:
				AuthManager.claim_monthly_checkin_today()
			AudioManager.play_victory()
			_refresh_user_profile_ui()
			_update_checkin_button_status()
			_show_monthly_checkin_modal()
		)
	else:
		claim_today_btn.text = "✓ ĐÃ ĐIỂM DANH HÔM NAY"
		claim_today_btn.disabled = true
		_style_white_gold_button(claim_today_btn, 8, 1, Vector2.ZERO)
	status_hbox.add_child(claim_today_btn)

	status_panel.add_child(status_hbox)
	container.add_child(status_panel)

	# 2. Mốc tích lũy trong tháng (5 / 10 / 15 / 20 / 25 ngày)
	var milestones_row = HBoxContainer.new()
	milestones_row.add_theme_constant_override("separation", 8)
	var milestones_list = AuthManager.MONTHLY_MILESTONES if AuthManager else []
	for ms in milestones_list:
		var target_d: int = int(ms["days"])
		var ms_claimed: bool = AuthManager.is_monthly_milestone_claimed(target_d) if AuthManager else false
		var ms_ready: bool = AuthManager.can_claim_monthly_milestone(target_d) if AuthManager else false

		var ms_card = PanelContainer.new()
		ms_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var ms_sb = StyleBoxFlat.new()
		if ms_claimed:
			ms_sb.bg_color = Color(0.08, 0.16, 0.13, 0.95)
			ms_sb.border_color = Color(0.28, 0.82, 0.52, 0.72)
		elif ms_ready:
			ms_sb.bg_color = Color(0.20, 0.12, 0.08, 0.98)
			ms_sb.border_color = Color(1.0, 0.84, 0.30, 1.0)
		else:
			ms_sb.bg_color = Color(0.06, 0.08, 0.13, 0.94)
			ms_sb.border_color = Color(0.28, 0.34, 0.46, 0.55)
		ms_sb.set_border_width_all(2 if ms_ready else 1)
		ms_sb.set_corner_radius_all(8)
		ms_sb.content_margin_left = 8
		ms_sb.content_margin_right = 8
		ms_sb.content_margin_top = 6
		ms_sb.content_margin_bottom = 6
		ms_card.add_theme_stylebox_override("panel", ms_sb)

		var ms_hb = HBoxContainer.new()
		ms_hb.add_theme_constant_override("separation", 6)

		var ms_info = VBoxContainer.new()
		ms_info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		ms_info.add_theme_constant_override("separation", 1)

		var ms_title = Label.new()
		ms_title.text = "🏆 %s" % str(ms.get("label", "%d Ngày" % target_d))
		ms_title.add_theme_font_size_override("font_size", 11)
		ms_title.add_theme_color_override("font_color", Color(1.0, 0.88, 0.42) if not ms_claimed else Color(0.45, 0.92, 0.65))
		ms_info.add_child(ms_title)

		var ms_rew = Label.new()
		ms_rew.text = _format_compact_reward(ms)
		ms_rew.add_theme_font_size_override("font_size", 10)
		ms_rew.add_theme_color_override("font_color", Color(0.88, 0.92, 0.98))
		ms_info.add_child(ms_rew)
		ms_hb.add_child(ms_info)

		var ms_btn = Button.new()
		ms_btn.custom_minimum_size = Vector2(56, 28)
		ms_btn.add_theme_font_size_override("font_size", 10)
		if ms_claimed:
			ms_btn.text = "✓"
			ms_btn.disabled = true
			_style_white_gold_button(ms_btn, 6, 1, Vector2.ZERO)
		elif ms_ready:
			ms_btn.text = "NHẬN"
			_style_bronze_drum_cta(ms_btn)
			var cap_d := target_d
			ms_btn.pressed.connect(func():
				ms_btn.disabled = true
				if AuthManager:
					AuthManager.claim_monthly_milestone(cap_d)
				AudioManager.play_victory()
				_refresh_user_profile_ui()
				_update_checkin_button_status()
				_show_monthly_checkin_modal()
			)
		else:
			ms_btn.text = "%d/%d" % [mini(claimed_count, target_d), target_d]
			ms_btn.disabled = true
			_style_white_gold_button(ms_btn, 6, 1, Vector2.ZERO)
		ms_hb.add_child(ms_btn)

		ms_card.add_child(ms_hb)
		milestones_row.add_child(ms_card)
	container.add_child(milestones_row)

	# 3. Khung Cuốn Lịch Tháng (7 Cột: Thứ 2 -> Chủ Nhật)
	var calendar_frame = PanelContainer.new()
	var cf_style = StyleBoxFlat.new()
	cf_style.bg_color = Color(0.045, 0.055, 0.095, 0.98)
	cf_style.border_color = Color(0.85, 0.68, 0.25, 0.65)
	cf_style.set_border_width_all(2)
	cf_style.set_corner_radius_all(12)
	cf_style.content_margin_left = 10
	cf_style.content_margin_right = 10
	cf_style.content_margin_top = 8
	cf_style.content_margin_bottom = 10
	calendar_frame.add_theme_stylebox_override("panel", cf_style)

	var cal_vbox = VBoxContainer.new()
	cal_vbox.add_theme_constant_override("separation", 6)

	# Header thứ trong tuần
	var weekday_hdr = GridContainer.new()
	weekday_hdr.columns = 7
	weekday_hdr.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	weekday_hdr.add_theme_constant_override("h_separation", 6)
	var weekday_names := ["THỨ 2", "THỨ 3", "THỨ 4", "THỨ 5", "THỨ 6", "THỨ 7", "CHỦ NHẬT"]
	for w_idx in range(7):
		var w_pill = PanelContainer.new()
		w_pill.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var wp_sb = StyleBoxFlat.new()
		wp_sb.bg_color = Color(0.11, 0.14, 0.22, 0.95) if w_idx < 5 else Color(0.16, 0.11, 0.20, 0.95)
		wp_sb.set_corner_radius_all(6)
		wp_sb.content_margin_top = 4
		wp_sb.content_margin_bottom = 4
		w_pill.add_theme_stylebox_override("panel", wp_sb)
		var w_lbl = Label.new()
		w_lbl.text = weekday_names[w_idx]
		w_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		w_lbl.add_theme_font_size_override("font_size", 11)
		if w_idx == 5:
			w_lbl.add_theme_color_override("font_color", Color(0.32, 0.88, 1.0, 1.0))
		elif w_idx == 6:
			w_lbl.add_theme_color_override("font_color", Color(1.0, 0.48, 0.65, 1.0))
		else:
			w_lbl.add_theme_color_override("font_color", Color(0.92, 0.84, 0.56, 1.0))
		w_pill.add_child(w_lbl)
		weekday_hdr.add_child(w_pill)
	cal_vbox.add_child(weekday_hdr)

	# Lưới các ngày trong tháng
	var date_grid = GridContainer.new()
	date_grid.columns = 7
	date_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	date_grid.add_theme_constant_override("h_separation", 6)
	date_grid.add_theme_constant_override("v_separation", 6)

	var make_empty_cell := func() -> PanelContainer:
		var filler = PanelContainer.new()
		filler.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		filler.custom_minimum_size = Vector2(0, 52)
		var fs = StyleBoxFlat.new()
		fs.bg_color = Color(0.03, 0.035, 0.06, 0.55)
		fs.border_color = Color(0.14, 0.16, 0.22, 0.35)
		fs.set_border_width_all(1)
		fs.set_corner_radius_all(8)
		filler.add_theme_stylebox_override("panel", fs)
		return filler

	for _lead in range(first_weekday_idx):
		date_grid.add_child(make_empty_cell.call())

	for d_num in range(1, days_in_month + 1):
		var reward := AuthManager.get_monthly_day_reward(d_num, days_in_month) if AuthManager else {"day": d_num, "silver": 1000}
		var is_claimed: bool = AuthManager.is_monthly_day_claimed(d_num) if AuthManager else false
		var is_today: bool = (d_num == today_day)
		var is_claimable: bool = (is_today and can_claim_today)
		var is_missed: bool = (d_num < today_day and not is_claimed)
		var is_special: bool = bool(reward.get("special", false))
		var col_idx: int = (first_weekday_idx + d_num - 1) % 7

		var cell = PanelContainer.new()
		cell.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cell.custom_minimum_size = Vector2(0, 52)
		var cs = StyleBoxFlat.new()
		if is_claimable:
			cs.bg_color = Color(0.20, 0.13, 0.07, 0.98)
			cs.border_color = Color(1.0, 0.84, 0.28, 1.0)
			cs.set_border_width_all(2)
			cs.shadow_color = Color(1.0, 0.72, 0.15, 0.45)
			cs.shadow_size = 8
		elif is_claimed:
			cs.bg_color = Color(0.07, 0.16, 0.12, 0.96)
			cs.border_color = Color(0.28, 0.82, 0.52, 0.78)
			cs.set_border_width_all(2 if is_today else 1)
		elif is_missed:
			cs.bg_color = Color(0.05, 0.06, 0.09, 0.82)
			cs.border_color = Color(0.18, 0.20, 0.26, 0.42)
			cs.set_border_width_all(1)
		elif is_special:
			cs.bg_color = Color(0.11, 0.09, 0.17, 0.96)
			cs.border_color = Color(0.86, 0.56, 0.96, 0.65)
			cs.set_border_width_all(1)
		else:
			cs.bg_color = Color(0.07, 0.09, 0.14, 0.95)
			cs.border_color = Color(0.24, 0.29, 0.39, 0.55)
			cs.set_border_width_all(1)
		cs.set_corner_radius_all(8)
		cs.content_margin_left = 7
		cs.content_margin_right = 7
		cs.content_margin_top = 5
		cs.content_margin_bottom = 5
		cell.add_theme_stylebox_override("panel", cs)

		var cv = VBoxContainer.new()
		cv.add_theme_constant_override("separation", 3)
		cv.mouse_filter = Control.MOUSE_FILTER_IGNORE

		# Top line of date cell: date number + tag
		var top_row = HBoxContainer.new()
		top_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var num_lbl = Label.new()
		num_lbl.text = "%02d" % d_num
		num_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		num_lbl.add_theme_font_size_override("font_size", 13)
		if is_claimable:
			num_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.40, 1.0))
		elif is_claimed:
			num_lbl.add_theme_color_override("font_color", Color(0.45, 0.95, 0.65, 1.0))
		elif is_missed:
			num_lbl.add_theme_color_override("font_color", Color(0.42, 0.46, 0.54, 0.75))
		elif col_idx == 6:
			num_lbl.add_theme_color_override("font_color", Color(1.0, 0.52, 0.68, 1.0))
		elif col_idx == 5:
			num_lbl.add_theme_color_override("font_color", Color(0.35, 0.88, 1.0, 1.0))
		else:
			num_lbl.add_theme_color_override("font_color", Color(0.95, 0.96, 1.0, 1.0))
		top_row.add_child(num_lbl)

		var tag_lbl = Label.new()
		tag_lbl.add_theme_font_size_override("font_size", 9)
		if is_claimable:
			tag_lbl.text = "HÔM NAY"
			tag_lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.25, 1.0))
		elif is_claimed:
			tag_lbl.text = "✓ NHẬN"
			tag_lbl.add_theme_color_override("font_color", Color(0.40, 0.95, 0.60, 1.0))
		elif is_missed:
			tag_lbl.text = "Đã qua"
			tag_lbl.add_theme_color_override("font_color", Color(0.45, 0.48, 0.56, 0.7))
		elif is_special:
			tag_lbl.text = "★ QUÀ LỚN"
			tag_lbl.add_theme_color_override("font_color", Color(0.95, 0.72, 1.0, 0.95))
		top_row.add_child(tag_lbl)
		cv.add_child(top_row)

		# Bottom line of date cell: rewards
		var rew_lbl = Label.new()
		rew_lbl.text = _format_compact_reward(reward)
		rew_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		rew_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		rew_lbl.size_flags_vertical = Control.SIZE_EXPAND_FILL
		rew_lbl.add_theme_font_size_override("font_size", 11)
		if is_missed:
			rew_lbl.add_theme_color_override("font_color", Color(0.48, 0.52, 0.60, 0.65))
		elif is_claimed:
			rew_lbl.add_theme_color_override("font_color", Color(0.65, 0.85, 0.74, 0.85))
		elif is_claimable:
			rew_lbl.add_theme_color_override("font_color", Color(1.0, 0.94, 0.68, 1.0))
		else:
			rew_lbl.add_theme_color_override("font_color", Color(0.88, 0.92, 0.98, 0.95))
		cv.add_child(rew_lbl)
		cell.add_child(cv)

		if is_claimable:
			var tap_day = Button.new()
			tap_day.set_anchors_preset(PRESET_FULL_RECT)
			_style_transparent_button(tap_day)
			tap_day.tooltip_text = "Nhấn để điểm danh ngày %02d/%02d" % [d_num, month_num]
			tap_day.pressed.connect(func():
				tap_day.disabled = true
				if AuthManager:
					AuthManager.claim_monthly_checkin_today()
				AudioManager.play_victory()
				_refresh_user_profile_ui()
				_update_checkin_button_status()
				_show_monthly_checkin_modal()
			)
			cell.add_child(tap_day)

		date_grid.add_child(cell)

	var total_cells := first_weekday_idx + days_in_month
	var trailing := (7 - (total_cells % 7)) % 7
	for _trail in range(trailing):
		date_grid.add_child(make_empty_cell.call())

	cal_vbox.add_child(date_grid)
	calendar_frame.add_child(cal_vbox)
	container.add_child(calendar_frame)

	# 4. Developer / Tester Helper Bar
	if AuthManager and AuthManager.is_dev_machine():
		var dev_bar = HBoxContainer.new()
		dev_bar.alignment = BoxContainer.ALIGNMENT_CENTER
		dev_bar.add_theme_constant_override("separation", 10)

		var test_lbl = Label.new()
		test_lbl.text = "⚡ Tester Tools:"
		test_lbl.add_theme_font_size_override("font_size", 11)
		test_lbl.add_theme_color_override("font_color", Color(0.6, 0.8, 1.0, 1.0))
		dev_bar.add_child(test_lbl)

		var btn_adv = Button.new()
		var next_sim_day := mini(today_day + 1, days_in_month)
		btn_adv.text = "⏩ Thử ngày %02d" % next_sim_day
		btn_adv.add_theme_font_size_override("font_size", 11)
		_style_white_gold_button(btn_adv, 4, 1, Vector2.ZERO)
		btn_adv.pressed.connect(func():
			AuthManager.dev_set_calendar_day(next_sim_day)
			_update_checkin_button_status()
			_show_monthly_checkin_modal()
		)
		dev_bar.add_child(btn_adv)

		var btn_rst = Button.new()
		btn_rst.text = "🔄 Reset lịch tháng"
		btn_rst.add_theme_font_size_override("font_size", 11)
		_style_white_gold_button(btn_rst, 4, 1, Vector2.ZERO)
		btn_rst.pressed.connect(func():
			AuthManager.dev_reset_monthly_checkin()
			_update_checkin_button_status()
			_show_monthly_checkin_modal()
		)
		dev_bar.add_child(btn_rst)

		var btn_tickets = Button.new()
		btn_tickets.text = "📜 +10 Vé Quay"
		btn_tickets.add_theme_font_size_override("font_size", 11)
		_style_white_gold_button(btn_tickets, 4, 1, Vector2.ZERO)
		btn_tickets.pressed.connect(func():
			AuthManager.add_hero_tickets(10)
			_refresh_user_profile_ui()
			_show_monthly_checkin_modal()
		)
		dev_bar.add_child(btn_tickets)

		container.add_child(dev_bar)

	return container

# --- THẦN ĐIỆN (SANCTUARY / GACHA) BUTTON STYLES ---
func _style_than_dien_summon_1_btn(btn: Button) -> void:
	var normal = StyleBoxFlat.new()
	normal.bg_color = Color(0.70, 0.12, 0.08, 0.96) # Royal lacquer scarlet
	normal.border_width_left = 2
	normal.border_width_top = 2
	normal.border_width_right = 2
	normal.border_width_bottom = 2
	normal.border_color = Color(1.0, 0.86, 0.35, 1.0) # Bright gold
	normal.corner_radius_top_left = 14
	normal.corner_radius_top_right = 14
	normal.corner_radius_bottom_right = 14
	normal.corner_radius_bottom_left = 14
	normal.shadow_color = Color(0.68, 0.10, 0.05, 0.55)
	normal.shadow_size = 12
	normal.shadow_offset = Vector2(0, 4)

	var hover = normal.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.82, 0.16, 0.10, 1.0)
	hover.border_color = Color(1.0, 0.95, 0.55, 1.0)
	hover.shadow_size = 18
	hover.shadow_offset = Vector2(0, 5)

	var pressed = normal.duplicate() as StyleBoxFlat
	pressed.bg_color = Color(0.55, 0.08, 0.05, 1.0)
	pressed.shadow_size = 4
	pressed.shadow_offset = Vector2(0, 2)

	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", pressed)
	btn.add_theme_stylebox_override("focus", hover)

func _style_than_dien_summon_5_btn(btn: Button) -> void:
	var normal = StyleBoxFlat.new()
	normal.bg_color = Color(0.82, 0.54, 0.08, 0.96) # Imperial radiant gold
	normal.border_width_left = 2
	normal.border_width_top = 2
	normal.border_width_right = 2
	normal.border_width_bottom = 2
	normal.border_color = Color(1.0, 0.95, 0.55, 1.0) # Bright celestial gold
	normal.corner_radius_top_left = 14
	normal.corner_radius_top_right = 14
	normal.corner_radius_bottom_right = 14
	normal.corner_radius_bottom_left = 14
	normal.shadow_color = Color(0.92, 0.65, 0.10, 0.55)
	normal.shadow_size = 14
	normal.shadow_offset = Vector2(0, 4)

	var hover = normal.duplicate() as StyleBoxFlat
	hover.bg_color = Color(0.92, 0.62, 0.10, 1.0)
	hover.border_color = Color(1.0, 1.0, 0.75, 1.0)
	hover.shadow_size = 20
	hover.shadow_offset = Vector2(0, 5)

	var pressed = normal.duplicate() as StyleBoxFlat
	pressed.bg_color = Color(0.65, 0.40, 0.05, 1.0)
	pressed.shadow_size = 4
	pressed.shadow_offset = Vector2(0, 2)

	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", pressed)
	btn.add_theme_stylebox_override("focus", hover)

# --- THẦN ĐIỆN (SANCTUARY / GACHA) ---
func _show_fullscreen_than_dien() -> void:
	_hide_modal_immediate()
	if is_instance_valid(_fullscreen_than_dien_panel):
		_fullscreen_than_dien_panel.queue_free()
		_fullscreen_than_dien_panel = null

	var fs = Control.new()
	fs.name = "FullscreenThanDienPanel"
	fs.set_anchors_preset(PRESET_FULL_RECT)
	fs.z_index = 85
	_fullscreen_than_dien_panel = fs
	add_child(fs)
	_sync_overlay_order()

	# 1. Dark royal backdrop with temple atmosphere
	var bg = ColorRect.new()
	bg.set_anchors_preset(PRESET_FULL_RECT)
	bg.color = Color(0.04, 0.045, 0.075, 0.985)
	fs.add_child(bg)

	var bg_img = TextureRect.new()
	bg_img.set_anchors_preset(PRESET_FULL_RECT)
	bg_img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg_img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	bg_img.modulate = Color(0.4, 0.4, 0.5, 0.22)
	var t_bg = load("res://assets/ui/estate_landscape.svg")
	if t_bg: bg_img.texture = t_bg
	fs.add_child(bg_img)

	var main_vbox = VBoxContainer.new()
	main_vbox.set_anchors_preset(PRESET_FULL_RECT)
	main_vbox.add_theme_constant_override("separation", 0)
	fs.add_child(main_vbox)

	# 2. Top Header Bar
	var header_panel = PanelContainer.new()
	header_panel.custom_minimum_size = Vector2(0, 64)
	var hp_style = StyleBoxFlat.new()
	hp_style.bg_color = Color(0.08, 0.09, 0.14, 0.98)
	hp_style.border_width_bottom = 2
	hp_style.border_color = Color(0.85, 0.72, 0.32, 0.5)
	hp_style.content_margin_left = 28
	hp_style.content_margin_right = 28
	hp_style.content_margin_top = 8
	hp_style.content_margin_bottom = 8
	header_panel.add_theme_stylebox_override("panel", hp_style)
	main_vbox.add_child(header_panel)

	var header_hbox = HBoxContainer.new()
	header_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	header_panel.add_child(header_hbox)

	var title_vbox = VBoxContainer.new()
	title_vbox.add_theme_constant_override("separation", 2)
	header_hbox.add_child(title_vbox)

	var title_lbl = Label.new()
	title_lbl.text = "⛩️ THẦN ĐIỆN HIỆU TRIỆU"
	title_lbl.add_theme_font_size_override("font_size", 22)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.42, 1.0))
	title_vbox.add_child(title_lbl)

	var shards_per_dupe_hd: int = AuthManager.SHARDS_PER_DUPLICATE_HERO if AuthManager else 10
	var sub_title = Label.new()
	sub_title.text = "Hiệu triệu 50 Hào Kiệt Đại Việt (Tướng 1 → 50) • Trùng tướng nhận +%d Mảnh tướng đó" % shards_per_dupe_hd
	sub_title.add_theme_font_size_override("font_size", 12)
	sub_title.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	title_vbox.add_child(sub_title)

	var h_spacer = Control.new()
	h_spacer.size_flags_horizontal = SIZE_EXPAND_FILL
	header_hbox.add_child(h_spacer)

	# Right Utilities in Header: Tickets, Silver, 7-Day gifts button, Close button
	var ticket_pill = PanelContainer.new()
	ticket_pill.custom_minimum_size = Vector2(140, 38)
	var tps = StyleBoxFlat.new()
	tps.bg_color = Color(0.18, 0.08, 0.08, 0.95)
	tps.border_color = Color(0.95, 0.40, 0.25, 0.85)
	tps.border_width_left = 1
	tps.border_width_right = 1
	tps.border_width_top = 1
	tps.border_width_bottom = 1
	tps.corner_radius_top_left = 8
	tps.corner_radius_top_right = 8
	tps.corner_radius_bottom_right = 8
	tps.corner_radius_bottom_left = 8
	tps.content_margin_left = 10
	tps.content_margin_right = 10
	ticket_pill.add_theme_stylebox_override("panel", tps)

	var tp_lbl = Label.new()
	tp_lbl.text = "📜 %d Vé Hiệu Triệu" % (AuthManager.current_hero_tickets if AuthManager else 0)
	tp_lbl.add_theme_font_size_override("font_size", 13)
	tp_lbl.add_theme_color_override("font_color", Color(1.0, 0.65, 0.45, 1.0))
	ticket_pill.add_child(tp_lbl)
	header_hbox.add_child(ticket_pill)

	var silver_pill = PanelContainer.new()
	silver_pill.custom_minimum_size = Vector2(140, 38)
	var sps = StyleBoxFlat.new()
	sps.bg_color = Color(0.10, 0.14, 0.20, 0.95)
	sps.border_color = Color(0.40, 0.70, 0.90, 0.85)
	sps.border_width_left = 1
	sps.border_width_right = 1
	sps.border_width_top = 1
	sps.border_width_bottom = 1
	sps.corner_radius_top_left = 8
	sps.corner_radius_top_right = 8
	sps.corner_radius_bottom_right = 8
	sps.corner_radius_bottom_left = 8
	sps.content_margin_left = 10
	sps.content_margin_right = 10
	silver_pill.add_theme_stylebox_override("panel", sps)

	var sp_lbl = Label.new()
	sp_lbl.text = "🪙 %s Bạc" % _format_number(AuthManager.current_silver if AuthManager else 0)
	sp_lbl.add_theme_font_size_override("font_size", 13)
	sp_lbl.add_theme_color_override("font_color", Color(0.95, 0.88, 0.50, 1.0))
	silver_pill.add_child(sp_lbl)
	header_hbox.add_child(silver_pill)

	var btn_7d = Button.new()
	btn_7d.custom_minimum_size = Vector2(146, 38)
	btn_7d.text = "📅 Lịch Điểm Danh"
	_style_white_gold_button(btn_7d, 6, 2, Vector2(0, 1))
	btn_7d.pressed.connect(func():
		AudioManager.play_card_select()
		_show_monthly_checkin_modal()
	)
	header_hbox.add_child(btn_7d)

	var close_btn = Button.new()
	close_btn.custom_minimum_size = Vector2(40, 40)
	close_btn.text = "✖"
	close_btn.add_theme_font_size_override("font_size", 18)
	_style_white_gold_button(close_btn, 8, 3, Vector2(0, 2))
	close_btn.pressed.connect(func():
		AudioManager.play_card_select()
		if is_instance_valid(_fullscreen_than_dien_panel):
			_fullscreen_than_dien_panel.queue_free()
			_fullscreen_than_dien_panel = null
	)
	header_hbox.add_child(close_btn)

	# 3. Center Altar Main Stage (Balanced Two-Wing Temple Layout)
	var stage_margin = MarginContainer.new()
	stage_margin.size_flags_vertical = SIZE_EXPAND_FILL
	stage_margin.size_flags_horizontal = SIZE_EXPAND_FILL
	stage_margin.add_theme_constant_override("margin_left", 28)
	stage_margin.add_theme_constant_override("margin_right", 28)
	stage_margin.add_theme_constant_override("margin_top", 10)
	stage_margin.add_theme_constant_override("margin_bottom", 10)
	main_vbox.add_child(stage_margin)

	var stage_hbox = HBoxContainer.new()
	stage_hbox.set_anchors_preset(PRESET_FULL_RECT)
	stage_hbox.size_flags_horizontal = SIZE_EXPAND_FILL
	stage_hbox.size_flags_vertical = SIZE_EXPAND_FILL
	stage_hbox.add_theme_constant_override("separation", 20)
	# Kỹ năng dài được cuộn trong sân khấu, giữ thanh hiệu triệu trong màn hình.
	var stage_scroll = ScrollContainer.new()
	stage_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	stage_scroll.size_flags_horizontal = SIZE_EXPAND_FILL
	stage_scroll.size_flags_vertical = SIZE_EXPAND_FILL
	stage_margin.add_child(stage_scroll)
	stage_scroll.add_child(stage_hbox)

	# --- WING 1: FEATURED HERO SPOTLIGHT ALTAR (LEFT, ~460px) ---
	var featured_ids = [3, 9, 22, 1, 4, 5, 10, 18, 29, 30, 31, 35, 36, 37, 38, 40]
	if not (_than_dien_selected_hero_id in featured_ids):
		_than_dien_selected_hero_id = 3

	var current_spotlight_hero = HeroDatabase.get_hero(_than_dien_selected_hero_id) if HeroDatabase else {}
	var is_spotlight_owned = HeroDatabase.is_hero_owned(_than_dien_selected_hero_id) if HeroDatabase else false

	var spotlight_panel = PanelContainer.new()
	spotlight_panel.custom_minimum_size = Vector2(460, 0)
	spotlight_panel.size_flags_vertical = SIZE_EXPAND_FILL

	var sp_style = StyleBoxFlat.new()
	sp_style.bg_color = Color(0.07, 0.08, 0.12, 0.96)
	sp_style.border_width_left = 2
	sp_style.border_width_top = 2
	sp_style.border_width_right = 2
	sp_style.border_width_bottom = 2
	sp_style.border_color = Color(0.85, 0.72, 0.32, 0.85)
	sp_style.corner_radius_top_left = 12
	sp_style.corner_radius_top_right = 12
	sp_style.corner_radius_bottom_right = 12
	sp_style.corner_radius_bottom_left = 12
	sp_style.shadow_color = Color(0, 0, 0, 0.55)
	sp_style.shadow_size = 12
	sp_style.content_margin_left = 14
	sp_style.content_margin_right = 14
	sp_style.content_margin_top = 10
	sp_style.content_margin_bottom = 10
	spotlight_panel.add_theme_stylebox_override("panel", sp_style)
	stage_hbox.add_child(spotlight_panel)

	var sp_vbox = VBoxContainer.new()
	sp_vbox.set_anchors_preset(PRESET_FULL_RECT)
	sp_vbox.add_theme_constant_override("separation", 6)
	spotlight_panel.add_child(sp_vbox)

	# Spotlight Header row
	var sp_top_row = HBoxContainer.new()
	sp_top_row.alignment = BoxContainer.ALIGNMENT_CENTER
	sp_vbox.add_child(sp_top_row)

	var sp_faction_pill = PanelContainer.new()
	var sfp_style = StyleBoxFlat.new()
	var faction_str = str(current_spotlight_hero.get("faction", "Đại Việt"))
	sfp_style.bg_color = HeroDatabase.get_faction_color(faction_str) if HeroDatabase else Color(0.2, 0.6, 0.4)
	sfp_style.bg_color.a = 0.25
	sfp_style.border_color = HeroDatabase.get_faction_color(faction_str) if HeroDatabase else Color(0.4, 0.9, 0.6)
	sfp_style.border_width_left = 1
	sfp_style.border_width_top = 1
	sfp_style.border_width_right = 1
	sfp_style.border_width_bottom = 1
	sfp_style.corner_radius_top_left = 4
	sfp_style.corner_radius_top_right = 4
	sfp_style.corner_radius_bottom_right = 4
	sfp_style.corner_radius_bottom_left = 4
	sfp_style.content_margin_left = 6
	sfp_style.content_margin_right = 6
	sfp_style.content_margin_top = 2
	sfp_style.content_margin_bottom = 2
	sp_faction_pill.add_theme_stylebox_override("panel", sfp_style)

	var sp_fac_lbl = Label.new()
	sp_fac_lbl.text = "〔 %s 〕" % faction_str
	sp_fac_lbl.add_theme_font_size_override("font_size", 11)
	sp_fac_lbl.add_theme_color_override("font_color", HeroDatabase.get_faction_color(faction_str) if HeroDatabase else Color.WHITE)
	sp_faction_pill.add_child(sp_fac_lbl)
	sp_top_row.add_child(sp_faction_pill)

	var sp_title_lbl = Label.new()
	sp_title_lbl.text = "⭐ DANH TƯỚNG TIÊU BIỂU ⭐"
	sp_title_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	sp_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sp_title_lbl.add_theme_font_size_override("font_size", 12)
	sp_title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.42, 1.0))
	sp_top_row.add_child(sp_title_lbl)

	var sp_id_lbl = Label.new()
	sp_id_lbl.text = "#%02d" % _than_dien_selected_hero_id
	sp_id_lbl.add_theme_font_size_override("font_size", 12)
	sp_id_lbl.add_theme_color_override("font_color", Color(0.7, 0.75, 0.85, 0.8))
	sp_top_row.add_child(sp_id_lbl)

	# Spotlight Visual Center Area (Rotating Lotus Halo + Hero Transparent Art + Navigation Arrows)
	var sp_visual_ctrl = Control.new()
	sp_visual_ctrl.custom_minimum_size = Vector2(0, 245)
	sp_visual_ctrl.size_flags_vertical = SIZE_EXPAND_FILL
	sp_vbox.add_child(sp_visual_ctrl)

	# Rotating Halo in background of portrait
	var sp_halo = TextureRect.new()
	sp_halo.custom_minimum_size = Vector2(250, 250)
	sp_halo.size = Vector2(250, 250)
	sp_halo.set_anchors_preset(PRESET_CENTER)
	sp_halo.pivot_offset = Vector2(125, 125)
	sp_halo.grow_horizontal = GROW_DIRECTION_BOTH
	sp_halo.grow_vertical = GROW_DIRECTION_BOTH
	sp_halo.modulate = Color(1.0, 0.85, 0.3, 0.26)
	sp_halo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	sp_halo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var h_tex = load("res://assets/ui/lotus_halo.png")
	if h_tex: sp_halo.texture = h_tex
	sp_visual_ctrl.add_child(sp_halo)

	var sp_halo_tw = sp_visual_ctrl.create_tween().set_loops()
	sp_halo_tw.tween_property(sp_halo, "rotation", TAU, 22.0).from(0.0)

	# Hero Transparent Texture
	var sp_hero_img = TextureRect.new()
	sp_hero_img.set_anchors_preset(PRESET_FULL_RECT)
	sp_hero_img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	sp_hero_img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED

	var sp_avatar_path = str(current_spotlight_hero.get("avatarPath", ""))
	var sp_slug = str(current_spotlight_hero.get("slug", ""))
	var sp_hero_tex: Texture2D = null
	if HeroDatabase and sp_avatar_path != "":
		sp_hero_tex = HeroDatabase.get_avatar_texture(sp_avatar_path)
	if not sp_hero_tex and sp_slug != "":
		var p1 = "res://assets/heroes_transparent/%s.png" % sp_slug
		if ResourceLoader.exists(p1):
			sp_hero_tex = load(p1)
	if not sp_hero_tex and ResourceLoader.exists("res://assets/ui/game_avatar.png"):
		sp_hero_tex = load("res://assets/ui/game_avatar.png")
	if sp_hero_tex:
		sp_hero_img.texture = sp_hero_tex
	sp_visual_ctrl.add_child(sp_hero_img)

	# Left/Right navigation arrows to browse featured heroes
	var btn_prev_hero = Button.new()
	btn_prev_hero.text = "◀"
	btn_prev_hero.custom_minimum_size = Vector2(34, 52)
	btn_prev_hero.set_anchors_preset(PRESET_CENTER_LEFT)
	btn_prev_hero.grow_vertical = GROW_DIRECTION_BOTH
	btn_prev_hero.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	_style_white_gold_button(btn_prev_hero, 6, 2, Vector2.ZERO)
	btn_prev_hero.pressed.connect(func():
		AudioManager.play_card_select()
		var curr_idx = featured_ids.find(_than_dien_selected_hero_id)
		var next_idx = (curr_idx - 1 + featured_ids.size()) % featured_ids.size()
		_than_dien_selected_hero_id = featured_ids[next_idx]
		_show_fullscreen_than_dien()
	)
	sp_visual_ctrl.add_child(btn_prev_hero)

	var btn_next_hero = Button.new()
	btn_next_hero.text = "▶"
	btn_next_hero.custom_minimum_size = Vector2(34, 52)
	btn_next_hero.set_anchors_preset(PRESET_CENTER_RIGHT)
	btn_next_hero.grow_vertical = GROW_DIRECTION_BOTH
	btn_next_hero.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	_style_white_gold_button(btn_next_hero, 6, 2, Vector2.ZERO)
	btn_next_hero.pressed.connect(func():
		AudioManager.play_card_select()
		var curr_idx = featured_ids.find(_than_dien_selected_hero_id)
		var next_idx = (curr_idx + 1) % featured_ids.size()
		_than_dien_selected_hero_id = featured_ids[next_idx]
		_show_fullscreen_than_dien()
	)
	sp_visual_ctrl.add_child(btn_next_hero)

	# Hero Name & Lotus HP Row
	var sp_name_lbl = Label.new()
	sp_name_lbl.text = str(current_spotlight_hero.get("name", "Hào Kiệt"))
	sp_name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sp_name_lbl.add_theme_font_size_override("font_size", 20)
	sp_name_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45, 1.0))
	sp_vbox.add_child(sp_name_lbl)

	var sp_hp = int(current_spotlight_hero.get("maxHp", 4))
	var sp_start_hp = int(current_spotlight_hero.get("starting_hp", current_spotlight_hero.get("startingHp", sp_hp)))
	var lotus_text = ""
	for i in range(sp_hp):
		if i < sp_start_hp:
			lotus_text += "🪷 "
		else:
			lotus_text += "🥀 "
	var sp_hp_lbl = Label.new()
	if sp_start_hp < sp_hp:
		sp_hp_lbl.text = "%s (%d/%d Máu)" % [lotus_text.strip_edges(), sp_start_hp, sp_hp]
	else:
		sp_hp_lbl.text = "%s (%d Máu Tối Đa)" % [lotus_text.strip_edges(), sp_hp]
	sp_hp_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sp_hp_lbl.add_theme_font_size_override("font_size", 12)
	sp_hp_lbl.add_theme_color_override("font_color", Color(0.4, 0.92, 0.60, 0.95))
	sp_vbox.add_child(sp_hp_lbl)

	# Hero Skill Details Card
	var sp_skills = current_spotlight_hero.get("skills", [])
	var sp_sk_name = "Võ Công"
	var sp_sk_desc = "Hiệu triệu danh tướng để kích hoạt thần lực trên chiến trường."
	if sp_skills is Array and not sp_skills.is_empty() and sp_skills[0] is Dictionary:
		sp_sk_name = str(sp_skills[0].get("name", "Võ Công"))
		sp_sk_desc = str(sp_skills[0].get("desc", ""))

	var sp_skill_card = PanelContainer.new()
	var spsc_style = StyleBoxFlat.new()
	spsc_style.bg_color = Color(0.05, 0.06, 0.09, 0.92)
	spsc_style.border_color = Color(0.85, 0.72, 0.32, 0.5)
	spsc_style.border_width_left = 1
	spsc_style.border_width_top = 1
	spsc_style.border_width_right = 1
	spsc_style.border_width_bottom = 1
	spsc_style.corner_radius_top_left = 6
	spsc_style.corner_radius_top_right = 6
	spsc_style.corner_radius_bottom_right = 6
	spsc_style.corner_radius_bottom_left = 6
	spsc_style.content_margin_left = 8
	spsc_style.content_margin_right = 8
	spsc_style.content_margin_top = 6
	spsc_style.content_margin_bottom = 6
	sp_skill_card.add_theme_stylebox_override("panel", spsc_style)

	var sp_sk_vbox = VBoxContainer.new()
	sp_sk_vbox.add_theme_constant_override("separation", 2)
	sp_skill_card.add_child(sp_sk_vbox)

	var sp_sk_title = Label.new()
	sp_sk_title.text = "❖ %s" % sp_sk_name
	sp_sk_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sp_sk_title.add_theme_font_size_override("font_size", 13)
	sp_sk_title.add_theme_color_override("font_color", Color(1.0, 0.88, 0.42, 1.0))
	sp_sk_vbox.add_child(sp_sk_title)

	var sp_sk_desc_lbl = Label.new()
	sp_sk_desc_lbl.text = sp_sk_desc
	sp_sk_desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sp_sk_desc_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sp_sk_desc_lbl.add_theme_font_size_override("font_size", 11)
	sp_sk_desc_lbl.add_theme_color_override("font_color", Color(0.9, 0.92, 0.95, 0.95))
	sp_sk_vbox.add_child(sp_sk_desc_lbl)
	sp_vbox.add_child(sp_skill_card)

	# Ownership Pill
	var sp_owned_panel = PanelContainer.new()
	var spop_style = StyleBoxFlat.new()
	if is_spotlight_owned:
		spop_style.bg_color = Color(0.08, 0.28, 0.16, 0.95)
		spop_style.border_color = Color(0.35, 0.88, 0.58, 0.9)
	else:
		spop_style.bg_color = Color(0.20, 0.14, 0.08, 0.95)
		spop_style.border_color = Color(1.0, 0.75, 0.25, 0.9)
	spop_style.border_width_left = 1
	spop_style.border_width_top = 1
	spop_style.border_width_right = 1
	spop_style.border_width_bottom = 1
	spop_style.corner_radius_top_left = 6
	spop_style.corner_radius_top_right = 6
	spop_style.corner_radius_bottom_right = 6
	spop_style.corner_radius_bottom_left = 6
	spop_style.content_margin_top = 4
	spop_style.content_margin_bottom = 4
	sp_owned_panel.add_theme_stylebox_override("panel", spop_style)

	var sp_owned_lbl = Label.new()
	sp_owned_lbl.text = _hero_status(is_spotlight_owned, AuthManager.get_hero_level(_than_dien_selected_hero_id))
	sp_owned_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sp_owned_lbl.add_theme_font_size_override("font_size", 11)
	sp_owned_lbl.add_theme_color_override("font_color", Color(0.65, 1.0, 0.8, 1.0) if is_spotlight_owned else Color(1.0, 0.88, 0.4, 1.0))
	sp_owned_panel.add_child(sp_owned_lbl)
	sp_vbox.add_child(sp_owned_panel)

	# --- WING 2: SACRED SHRINE TABLET & POOL SHOWCASE (RIGHT, ~700px) ---
	var tablet_panel = PanelContainer.new()
	tablet_panel.size_flags_horizontal = SIZE_EXPAND_FILL
	tablet_panel.size_flags_vertical = SIZE_EXPAND_FILL

	var tp_style = StyleBoxFlat.new()
	tp_style.bg_color = Color(0.06, 0.07, 0.11, 0.96)
	tp_style.border_width_left = 2
	tp_style.border_width_top = 2
	tp_style.border_width_right = 2
	tp_style.border_width_bottom = 2
	tp_style.border_color = Color(0.85, 0.72, 0.32, 0.80)
	tp_style.corner_radius_top_left = 12
	tp_style.corner_radius_top_right = 12
	tp_style.corner_radius_bottom_right = 12
	tp_style.corner_radius_bottom_left = 12
	tp_style.shadow_color = Color(0, 0, 0, 0.5)
	tp_style.shadow_size = 12
	tp_style.content_margin_left = 16
	tp_style.content_margin_right = 16
	tp_style.content_margin_top = 10
	tp_style.content_margin_bottom = 10
	tablet_panel.add_theme_stylebox_override("panel", tp_style)
	stage_hbox.add_child(tablet_panel)

	var tp_vbox = VBoxContainer.new()
	tp_vbox.set_anchors_preset(PRESET_FULL_RECT)
	tp_vbox.add_theme_constant_override("separation", 10)
	tablet_panel.add_child(tp_vbox)

	# Section 1: Collection Progress Tablet ("Bách Tướng Đồ")
	var owned_count_50 = 0
	for hid in range(1, 51):
		if HeroDatabase and HeroDatabase.is_hero_owned(hid):
			owned_count_50 += 1

	var prog_header = HBoxContainer.new()
	tp_vbox.add_child(prog_header)

	var prog_title = Label.new()
	prog_title.text = "📜 BÁCH TƯỚNG BẢNG (TIẾN ĐỘ THU THẬP TƯỚNG 1 → 50)"
	prog_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	prog_title.size_flags_horizontal = SIZE_EXPAND_FILL
	prog_title.add_theme_font_size_override("font_size", 13)
	prog_title.add_theme_color_override("font_color", Color(1.0, 0.88, 0.42, 1.0))
	prog_header.add_child(prog_title)

	var prog_sp = Control.new()
	prog_sp.size_flags_horizontal = SIZE_EXPAND_FILL
	prog_header.add_child(prog_sp)

	var prog_num_lbl = Label.new()
	var pct = int((float(owned_count_50) / 50.0) * 100.0)
	prog_num_lbl.text = "%d / 50 Danh Tướng (%d%%)" % [owned_count_50, pct]
	prog_num_lbl.add_theme_font_size_override("font_size", 13)
	prog_num_lbl.add_theme_color_override("font_color", Color(0.4, 0.92, 0.6, 1.0))
	prog_header.add_child(prog_num_lbl)
	var open_collection := Button.new()
	open_collection.text = "Xem tướng"
	open_collection.pressed.connect(_show_28_heroes_modal)
	prog_header.add_child(open_collection)

	# Progress Bar
	var pbar = ProgressBar.new()
	pbar.custom_minimum_size = Vector2(0, 12)
	pbar.max_value = 50
	pbar.value = owned_count_50
	pbar.show_percentage = false

	var pb_bg = StyleBoxFlat.new()
	pb_bg.bg_color = Color(0.08, 0.10, 0.15, 0.95)
	pb_bg.corner_radius_top_left = 6
	pb_bg.corner_radius_top_right = 6
	pb_bg.corner_radius_bottom_right = 6
	pb_bg.corner_radius_bottom_left = 6

	var pb_fill = StyleBoxFlat.new()
	pb_fill.bg_color = Color(0.85, 0.70, 0.22, 1.0)
	pb_fill.corner_radius_top_left = 6
	pb_fill.corner_radius_top_right = 6
	pb_fill.corner_radius_bottom_right = 6
	pb_fill.corner_radius_bottom_left = 6

	pbar.add_theme_stylebox_override("background", pb_bg)
	pbar.add_theme_stylebox_override("fill", pb_fill)
	tp_vbox.add_child(pbar)

	# Section 2: Pool Showcase Roster (4 Mini Hero Cards)
	var pool_hdr = Label.new()
	pool_hdr.text = "⭐ MỘT SỐ HÀO KIỆT NỔI BẬT ĐANG CÓ MẶT TRONG BỂ HIỆU TRIỆU:"
	pool_hdr.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	pool_hdr.add_theme_font_size_override("font_size", 12)
	pool_hdr.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	tp_vbox.add_child(pool_hdr)

	var pool_cards_hbox = HBoxContainer.new()
	pool_cards_hbox.size_flags_horizontal = SIZE_EXPAND_FILL
	pool_cards_hbox.add_theme_constant_override("separation", 10)
	tp_vbox.add_child(pool_cards_hbox)

	var sample_pool_ids = [1, 4, 9, 22] # Cao Lỗ, Lê Chân, Triệu Thị Trinh, Ngô Quyền
	for hid in sample_pool_ids:
		var hero_item = HeroDatabase.get_hero(hid) if HeroDatabase else {}
		var is_item_owned = HeroDatabase.is_hero_owned(hid) if HeroDatabase else false

		var mc = PanelContainer.new()
		mc.size_flags_horizontal = SIZE_EXPAND_FILL
		mc.custom_minimum_size = Vector2(0, 160)

		var mc_style = StyleBoxFlat.new()
		mc_style.bg_color = Color(0.08, 0.09, 0.14, 0.95)
		mc_style.border_color = Color(0.85, 0.72, 0.32, 0.7) if hid == _than_dien_selected_hero_id else Color(0.35, 0.40, 0.50, 0.5)
		mc_style.border_width_left = 2 if hid == _than_dien_selected_hero_id else 1
		mc_style.border_width_top = 2 if hid == _than_dien_selected_hero_id else 1
		mc_style.border_width_right = 2 if hid == _than_dien_selected_hero_id else 1
		mc_style.border_width_bottom = 2 if hid == _than_dien_selected_hero_id else 1
		mc_style.corner_radius_top_left = 8
		mc_style.corner_radius_top_right = 8
		mc_style.corner_radius_bottom_right = 8
		mc_style.corner_radius_bottom_left = 8
		mc_style.content_margin_left = 6
		mc_style.content_margin_right = 6
		mc_style.content_margin_top = 6
		mc_style.content_margin_bottom = 6
		mc.add_theme_stylebox_override("panel", mc_style)

		var mcv = VBoxContainer.new()
		mcv.add_theme_constant_override("separation", 3)
		mc.add_child(mcv)

		# Top mini tag
		var m_top = HBoxContainer.new()
		var m_id = Label.new()
		m_id.text = "#%02d" % hid
		m_id.add_theme_font_size_override("font_size", 10)
		m_id.add_theme_color_override("font_color", Color(0.8, 0.8, 0.8, 0.8))
		m_top.add_child(m_id)

		var m_sp = Control.new()
		m_sp.size_flags_horizontal = SIZE_EXPAND_FILL
		m_top.add_child(m_sp)

		var m_fac = Label.new()
		m_fac.text = str(hero_item.get("faction", "Đại Việt"))
		m_fac.add_theme_font_size_override("font_size", 9)
		m_fac.add_theme_color_override("font_color", HeroDatabase.get_faction_color(m_fac.text) if HeroDatabase else Color.WHITE)
		m_top.add_child(m_fac)
		mcv.add_child(m_top)

		# Mini Portrait
		var m_img = TextureRect.new()
		m_img.custom_minimum_size = Vector2(0, 90)
		m_img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		m_img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		var m_av = str(hero_item.get("avatarPath", ""))
		var m_tex: Texture2D = null
		if HeroDatabase and m_av != "":
			m_tex = HeroDatabase.get_avatar_texture(m_av)
		if not m_tex and ResourceLoader.exists("res://assets/ui/game_avatar.png"):
			m_tex = load("res://assets/ui/game_avatar.png")
		if m_tex: m_img.texture = m_tex
		mcv.add_child(m_img)

		# Name
		var m_name = Label.new()
		m_name.text = str(hero_item.get("name", "Võ Tướng"))
		m_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		m_name.add_theme_font_size_override("font_size", 12)
		m_name.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45, 1.0))
		mcv.add_child(m_name)

		# Ownership Pill
		var m_own = Label.new()
		m_own.text = _hero_status(is_item_owned, AuthManager.get_hero_level(hid))
		m_own.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		m_own.add_theme_font_size_override("font_size", 10)
		m_own.add_theme_color_override("font_color", Color(0.3, 0.85, 0.4, 1.0) if is_item_owned else Color(0.7, 0.75, 0.85, 0.8))
		mcv.add_child(m_own)

		# Clickable button overlay to switch spotlight
		var m_btn = Button.new()
		m_btn.set_anchors_preset(PRESET_FULL_RECT)
		_style_transparent_button(m_btn)
		var captured_id = hid
		m_btn.pressed.connect(func():
			AudioManager.play_card_select()
			_than_dien_selected_hero_id = captured_id
			_show_fullscreen_than_dien()
		)
		mc.add_child(m_btn)

		pool_cards_hbox.add_child(mc)

	# Section 3: Sacred Shrine Guarantees & Duplicate Conversion
	var rules_panel = PanelContainer.new()
	var rp_style = StyleBoxFlat.new()
	rp_style.bg_color = Color(0.09, 0.11, 0.16, 0.95)
	rp_style.border_color = Color(0.85, 0.72, 0.32, 0.5)
	rp_style.border_width_left = 1
	rp_style.border_width_top = 1
	rp_style.border_width_right = 1
	rp_style.border_width_bottom = 1
	rp_style.corner_radius_top_left = 8
	rp_style.corner_radius_top_right = 8
	rp_style.corner_radius_bottom_right = 8
	rp_style.corner_radius_bottom_left = 8
	rp_style.content_margin_left = 12
	rp_style.content_margin_right = 12
	rp_style.content_margin_top = 8
	rp_style.content_margin_bottom = 8
	rules_panel.add_theme_stylebox_override("panel", rp_style)
	tp_vbox.add_child(rules_panel)

	var rpv = VBoxContainer.new()
	rpv.add_theme_constant_override("separation", 4)
	rules_panel.add_child(rpv)

	var r_title = Label.new()
	r_title.text = "⚖️ QUY TẮC HIỆU TRIỆU & BẢO HIỂM TRÙNG LẶP:"
	r_title.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	r_title.add_theme_font_size_override("font_size", 12)
	r_title.add_theme_color_override("font_color", Color(1.0, 0.88, 0.42, 1.0))
	rpv.add_child(r_title)

	var r1 = Label.new()
	r1.text = "• Bể Hiệu Triệu gồm toàn bộ 50 Hào Kiệt Đại Việt lịch sử đầu tiên (ID từ 1 đến 50)."
	r1.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	r1.add_theme_font_size_override("font_size", 11)
	r1.add_theme_color_override("font_color", Color(0.85, 0.88, 0.92, 0.95))
	rpv.add_child(r1)

	var shards_per_dupe_rule: int = AuthManager.SHARDS_PER_DUPLICATE_HERO if AuthManager else 10
	var shards_lv2_rule: int = AuthManager.UPGRADE_LV2_SHARDS_COST if AuthManager else 100
	var silver_lv2_rule: int = AuthManager.UPGRADE_LV2_SILVER_COST if AuthManager else 50000
	var shards_per_tkt_rule: int = AuthManager.SHARDS_TO_HERO_TICKET if AuthManager else 30
	var r2 = Label.new()
	r2.text = "• Khi quay trúng Danh Tướng đã sở hữu → Quy đổi +%d MẢNH TƯỚNG ĐÓ 🧩 (%d mảnh + %s Bạc nâng Level 2: lượt đầu +1 lá rút và giới hạn giữ bài +1; hoặc %d mảnh đổi 1 Vé)!" % [shards_per_dupe_rule, shards_lv2_rule, _format_number(silver_lv2_rule), shards_per_tkt_rule]
	r2.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	r2.add_theme_font_size_override("font_size", 11)
	r2.add_theme_color_override("font_color", Color(0.55, 0.90, 1.0, 1.0))
	rpv.add_child(r2)

	var r3 = Label.new()
	r3.text = "• Nhận thêm Vé Triệu Hồi, Bạc & Kim Cương miễn phí mỗi ngày tại Lịch Điểm Danh Hằng Tháng!"
	r3.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	r3.add_theme_font_size_override("font_size", 11)
	r3.add_theme_color_override("font_color", Color(0.4, 0.92, 0.6, 0.95))
	rpv.add_child(r3)

	# 4. Bottom Command Altar Bar (Summon Buttons)
	var bottom_panel = PanelContainer.new()
	bottom_panel.custom_minimum_size = Vector2(0, 108)
	var bp_style = StyleBoxFlat.new()
	bp_style.bg_color = Color(0.06, 0.07, 0.11, 0.98)
	bp_style.border_width_top = 2
	bp_style.border_color = Color(0.85, 0.72, 0.32, 0.5)
	bottom_panel.add_theme_stylebox_override("panel", bp_style)
	main_vbox.add_child(bottom_panel)

	var bottom_vbox = VBoxContainer.new()
	bottom_vbox.set_anchors_preset(PRESET_FULL_RECT)
	bottom_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	bottom_vbox.add_theme_constant_override("separation", 6)
	bottom_panel.add_child(bottom_vbox)

	var summon_hbox = HBoxContainer.new()
	summon_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	summon_hbox.add_theme_constant_override("separation", 32)
	bottom_vbox.add_child(summon_hbox)

	# Button Quay 1 Lần
	var btn_roll_1 = Button.new()
	btn_roll_1.custom_minimum_size = Vector2(280, 56)
	btn_roll_1.text = "⛩️ HIỆU TRIỆU 1 LẦN\n(Tiêu hao: 1 Vé Quay)"
	_style_than_dien_summon_1_btn(btn_roll_1)
	btn_roll_1.pressed.connect(func():
		AudioManager.play_card_select()
		_execute_gacha_summon(1)
	)
	summon_hbox.add_child(btn_roll_1)

	# Button Quay 10 Lần
	var btn_roll_10 = Button.new()
	btn_roll_10.custom_minimum_size = Vector2(280, 56)
	btn_roll_10.text = "🌟 HIỆU TRIỆU 10 LẦN\n(Tiêu hao: 10 Vé Quay)"
	_style_than_dien_summon_5_btn(btn_roll_10)
	btn_roll_10.pressed.connect(func():
		AudioManager.play_card_select()
		_execute_gacha_summon(10)
	)
	summon_hbox.add_child(btn_roll_10)

	var shards_per_dupe_note: int = AuthManager.SHARDS_PER_DUPLICATE_HERO if AuthManager else 10
	var note_lbl = Label.new()
	note_lbl.text = "• Bể hiệu triệu gồm 50 Danh Tướng • Tự động quy đổi +%d Mảnh tướng đó khi trùng lặp" % shards_per_dupe_note
	note_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	note_lbl.add_theme_font_size_override("font_size", 11)
	note_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	bottom_vbox.add_child(note_lbl)

func _execute_gacha_summon(count: int, from_inventory := false) -> void:
	if not AuthManager or count not in [1, 10]:
		return

	if not AuthManager.consume_hero_tickets(count):
		AudioManager.play_parry()
		_show_modal("THÔNG BÁO VÉ QUAY TƯỚNG", _build_insufficient_tickets_content(count))
		return

	var shards_per_dupe: int = AuthManager.SHARDS_PER_DUPLICATE_HERO
	var results: Array[Dictionary] = []
	for i in range(count):
		# Pool: heroes 1 -> 50
		var rolled_id = randi_range(1, 50)
		var hero = HeroDatabase.get_hero(rolled_id) if HeroDatabase else {}
		var is_owned = HeroDatabase.is_hero_owned(rolled_id) if HeroDatabase else false
		var hero_name = str(hero.get("name", "Tướng #%d" % rolled_id))

		if is_owned:
			# Quy đổi thành mảnh của chính Danh Tướng vừa quay trúng
			var updated_shards := AuthManager.add_hero_shards(rolled_id, shards_per_dupe, false)
			results.append({
				"hero": hero,
				"id": rolled_id,
				"hero_name": hero_name,
				"is_new": false,
				"shards_gain": shards_per_dupe,
				"total_shards": updated_shards,
				"silver_gain": 0
			})
		else:
			var slug = hero.get("slug", "")
			if slug != "":
				AuthManager.add_general(slug)
			else:
				AuthManager.add_general(str(rolled_id))
			results.append({
				"hero": hero,
				"id": rolled_id,
				"hero_name": hero_name,
				"is_new": true,
				"shards_gain": 0,
				"total_shards": AuthManager.get_hero_shards(rolled_id),
				"silver_gain": 0
			})

	AuthManager.save_session()
	AuthManager.save_profile_to_appwrite()
	AuthManager.profile_updated.emit()
	_refresh_user_profile_ui()
	_refresh_inventory_content()

	_play_gacha_reveal_animation(results, count, from_inventory)

func _build_gacha_card(res: Dictionary, is_small: bool, is_compact_ten := false) -> Control:
	var hero: Dictionary = res.get("hero", {})
	var is_new: bool = res.get("is_new", false)
	var shards_gain: int = int(res.get("shards_gain", 0))
	var total_shards: int = int(res.get("total_shards", 0))
	var hero_name: String = str(res.get("hero_name", hero.get("name", "Danh Tướng")))

	var card = PanelContainer.new()
	var card_size = Vector2(210, 232) if is_compact_ten else (Vector2(215, 412) if is_small else Vector2(340, 540))
	card.custom_minimum_size = card_size
	card.pivot_offset = card_size / 2.0
	card.mouse_filter = Control.MOUSE_FILTER_STOP
	card.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	card.gui_input.connect(func(event: InputEvent):
		if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
			AudioManager.play_card_select()
			_show_hero_detail_popup(hero, true, _gacha_reveal_layer)
	)

	var cs = StyleBoxFlat.new()
	if is_new:
		cs.bg_color = Color(0.12, 0.08, 0.05, 0.98)
		cs.border_color = Color(1.0, 0.88, 0.35, 1.0)
		cs.border_width_left = 3
		cs.border_width_right = 3
		cs.border_width_top = 3
		cs.border_width_bottom = 3
		cs.shadow_color = Color(1.0, 0.75, 0.2, 0.5)
		cs.shadow_size = 14
	else:
		cs.bg_color = Color(0.08, 0.10, 0.16, 0.98)
		cs.border_color = Color(0.45, 0.72, 0.92, 0.8)
		cs.border_width_left = 2
		cs.border_width_right = 2
		cs.border_width_top = 2
		cs.border_width_bottom = 2
		cs.shadow_color = Color(0.2, 0.5, 0.8, 0.35)
		cs.shadow_size = 8

	cs.corner_radius_top_left = 12
	cs.corner_radius_top_right = 12
	cs.corner_radius_bottom_right = 12
	cs.corner_radius_bottom_left = 12
	card.add_theme_stylebox_override("panel", cs)

	var vbox = VBoxContainer.new()
	vbox.set_anchors_preset(PRESET_FULL_RECT)
	vbox.offset_left = 10
	vbox.offset_right = -10
	vbox.offset_top = 10
	vbox.offset_bottom = -10
	vbox.add_theme_constant_override("separation", 6)
	card.add_child(vbox)

	# 1. Top Status Badge
	var tag_panel = PanelContainer.new()
	var ts = StyleBoxFlat.new()
	if is_new:
		ts.bg_color = Color(0.85, 0.20, 0.10, 0.95)
		ts.border_color = Color(1.0, 0.90, 0.40, 1.0)
	else:
		ts.bg_color = Color(0.15, 0.30, 0.45, 0.95)
		ts.border_color = Color(0.40, 0.80, 1.0, 0.8)
	ts.border_width_left = 1
	ts.border_width_right = 1
	ts.border_width_top = 1
	ts.border_width_bottom = 1
	ts.corner_radius_top_left = 6
	ts.corner_radius_top_right = 6
	ts.corner_radius_bottom_right = 6
	ts.corner_radius_bottom_left = 6
	tag_panel.add_theme_stylebox_override("panel", ts)

	var tag_lbl = Label.new()
	tag_lbl.text = "✨ TÂN TƯỚNG GIA NHẬP! ✨" if is_new else "♻️ ĐÃ SỞ HỮU"
	tag_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tag_lbl.add_theme_font_size_override("font_size", 12 if is_small else 14)
	tag_lbl.add_theme_color_override("font_color", Color.WHITE)
	tag_panel.add_child(tag_lbl)
	vbox.add_child(tag_panel)

	# 2. Hero Avatar Portrait
	var avatar_wrap = Control.new()
	avatar_wrap.custom_minimum_size = Vector2(0, 82 if is_compact_ten else (170 if is_small else 240))
	avatar_wrap.size_flags_vertical = SIZE_EXPAND_FILL

	var tex_rect = TextureRect.new()
	tex_rect.set_anchors_preset(PRESET_FULL_RECT)
	tex_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tex_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED

	var avatar_path = str(hero.get("avatarPath", ""))
	var slug = str(hero.get("slug", ""))
	var hero_tex: Texture2D = null
	if HeroDatabase and avatar_path != "":
		hero_tex = HeroDatabase.get_avatar_texture(avatar_path)
	if not hero_tex and slug != "":
		var p1 = "res://assets/heroes_transparent/%s.png" % slug
		if ResourceLoader.exists(p1):
			hero_tex = load(p1)
	if not hero_tex and avatar_path != "" and ResourceLoader.exists(avatar_path):
		hero_tex = load(avatar_path)
	if not hero_tex and ResourceLoader.exists("res://assets/ui/game_avatar.png"):
		hero_tex = load("res://assets/ui/game_avatar.png")
	if hero_tex:
		tex_rect.texture = hero_tex
	avatar_wrap.add_child(tex_rect)
	vbox.add_child(avatar_wrap)

	# 3. Hero Name & Faction
	var name_lbl = Label.new()
	name_lbl.text = str(hero.get("name", "Danh Tướng"))
	name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_lbl.add_theme_font_size_override("font_size", 15 if is_small else 20)
	name_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45, 1.0))
	vbox.add_child(name_lbl)

	var max_hp = int(hero.get("maxHp", 4))
	var start_hp = int(hero.get("starting_hp", hero.get("startingHp", max_hp)))
	var fact_hp_str = "%d/%d Máu" % [start_hp, max_hp] if start_hp < max_hp else "%d Máu" % max_hp
	var fact_lbl = Label.new()
	fact_lbl.text = "%s  •  🪷 %s" % [hero.get("faction", "Đại Việt"), fact_hp_str]
	fact_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	fact_lbl.add_theme_font_size_override("font_size", 11 if is_small else 13)
	fact_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	vbox.add_child(fact_lbl)

	# 4. Skill or Duplicate Silver Conversion
	var skills = hero.get("skills", [])
	var sk_name = "Võ Công"
	var sk_desc = ""
	if skills is Array and not skills.is_empty() and skills[0] is Dictionary:
		sk_name = str(skills[0].get("name", "Võ Công"))
		sk_desc = str(skills[0].get("desc", ""))

	if is_new:
		var sk_lbl = Label.new()
		if is_small:
			sk_lbl.text = "⚡ %s" % sk_name
		else:
			sk_lbl.text = "⚡ %s: %s" % [sk_name, sk_desc]
			sk_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		sk_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		sk_lbl.add_theme_font_size_override("font_size", 11 if is_small else 12)
		sk_lbl.add_theme_color_override("font_color", Color(0.75, 0.92, 1.0, 0.95))
		vbox.add_child(sk_lbl)
	else:
		var conv_panel = PanelContainer.new()
		var g_hid := int(res.get("id", hero.get("id", 0)))
		var g_lv2 := AuthManager.is_hero_level2(g_hid) if AuthManager else false
		var req_lv2_sh: int = AuthManager.UPGRADE_LV2_SHARDS_COST if AuthManager else 100
		var is_ready_lv2 := (not g_lv2) and total_shards >= req_lv2_sh
		var cps = StyleBoxFlat.new()
		cps.bg_color = Color(0.14, 0.12, 0.24, 0.96) if (g_lv2 or is_ready_lv2) else Color(0.08, 0.16, 0.28, 0.96)
		cps.border_color = Color(1.0, 0.85, 0.30, 0.95) if is_ready_lv2 else Color(0.42, 0.84, 1.0, 0.92)
		cps.border_width_left = 1
		cps.border_width_right = 1
		cps.border_width_top = 1
		cps.border_width_bottom = 1
		cps.corner_radius_top_left = 8
		cps.corner_radius_top_right = 8
		cps.corner_radius_bottom_right = 8
		cps.corner_radius_bottom_left = 8
		cps.content_margin_left = 8
		cps.content_margin_right = 8
		cps.content_margin_top = 6
		cps.content_margin_bottom = 6
		conv_panel.add_theme_stylebox_override("panel", cps)

		var conv_vbox = VBoxContainer.new()
		conv_vbox.add_theme_constant_override("separation", 4)
		conv_panel.add_child(conv_vbox)

		var conv_lbl = Label.new()
		if is_small:
			conv_lbl.text = "+%d Mảnh %s 🧩" % [shards_gain, hero_name]
		else:
			conv_lbl.text = "+%d MẢNH %s 🧩" % [shards_gain, hero_name.to_upper()]
		conv_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		conv_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		conv_lbl.add_theme_font_size_override("font_size", 11 if is_small else 13)
		conv_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45, 1.0) if is_ready_lv2 else Color(0.62, 0.92, 1.0, 1.0))
		conv_vbox.add_child(conv_lbl)
		conv_vbox.add_child(_build_shard_progress_bar(total_shards, req_lv2_sh, 14.0 if is_small else 16.0, true, g_lv2, is_small))
		vbox.add_child(conv_panel)

	# 5. Button Xem Kỹ Năng
	var btn_view_skill = Button.new()
	btn_view_skill.text = "🔍 Xem Kỹ Năng"
	btn_view_skill.visible = not is_compact_ten
	btn_view_skill.custom_minimum_size = Vector2(0, 26 if is_small else 32)
	btn_view_skill.add_theme_font_size_override("font_size", 10 if is_small else 12)
	btn_view_skill.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	btn_view_skill.focus_mode = Control.FOCUS_NONE
	var bvs_style = StyleBoxFlat.new()
	bvs_style.bg_color = Color(0.12, 0.18, 0.28, 0.95)
	bvs_style.border_color = Color(0.40, 0.70, 0.95, 0.8)
	bvs_style.border_width_left = 1
	bvs_style.border_width_right = 1
	bvs_style.border_width_top = 1
	bvs_style.border_width_bottom = 1
	bvs_style.corner_radius_top_left = 6
	bvs_style.corner_radius_top_right = 6
	bvs_style.corner_radius_bottom_right = 6
	bvs_style.corner_radius_bottom_left = 6
	btn_view_skill.add_theme_stylebox_override("normal", bvs_style)
	var bvs_hover = bvs_style.duplicate()
	bvs_hover.bg_color = Color(0.20, 0.30, 0.45, 1.0)
	btn_view_skill.add_theme_stylebox_override("hover", bvs_hover)
	btn_view_skill.add_theme_color_override("font_color", Color(0.88, 0.94, 1.0, 1.0))
	btn_view_skill.add_theme_color_override("font_hover_color", Color(1.0, 0.92, 0.55, 1.0))
	btn_view_skill.pressed.connect(func():
		AudioManager.play_card_select()
		_show_hero_detail_popup(hero, true, _gacha_reveal_layer)
	)
	vbox.add_child(btn_view_skill)

	return card

func _play_gacha_reveal_animation(results: Array, count: int, from_inventory := false) -> void:
	_hide_modal_immediate()
	if is_instance_valid(_gacha_reveal_layer):
		_gacha_reveal_layer.queue_free()
		_gacha_reveal_layer = null

	var rev = Control.new()
	rev.name = "GachaRevealLayer"
	rev.set_anchors_preset(PRESET_FULL_RECT)
	rev.z_index = 120
	_gacha_reveal_layer = rev
	add_child(rev)
	_sync_overlay_order()

	# Deep mystical dark backdrop
	var bg = ColorRect.new()
	bg.set_anchors_preset(PRESET_FULL_RECT)
	bg.color = Color(0.02, 0.025, 0.05, 0.97)
	rev.add_child(bg)

	# Central Rotating Sunburst / Lotus Halo
	var halo = TextureRect.new()
	halo.custom_minimum_size = Vector2(500, 500)
	halo.size = Vector2(500, 500)
	halo.set_anchors_preset(PRESET_CENTER)
	halo.pivot_offset = Vector2(250, 250)
	halo.grow_horizontal = GROW_DIRECTION_BOTH
	halo.grow_vertical = GROW_DIRECTION_BOTH
	halo.modulate = Color(1.0, 0.85, 0.3, 0.35)
	halo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	halo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var halo_tex = load("res://assets/ui/lotus_halo.png")
	if halo_tex:
		halo.texture = halo_tex
	rev.add_child(halo)

	# Halo Continuous Rotation
	if not AudioManager.reduced_motion:
		var halo_tw = rev.create_tween().set_loops()
		halo_tw.tween_property(halo, "rotation", TAU, 16.0).from(0.0)

	# Flash Shockwave Effect
	var flash = ColorRect.new()
	flash.set_anchors_preset(PRESET_FULL_RECT)
	flash.mouse_filter = MOUSE_FILTER_IGNORE
	flash.color = Color(1.0, 0.95, 0.7, 0.0 if AudioManager.reduced_motion else 0.3)
	rev.add_child(flash)
	var flash_tw = rev.create_tween()
	flash_tw.tween_property(flash, "color:a", 0.0, 0.35).set_ease(Tween.EASE_OUT)
	flash_tw.tween_callback(flash.queue_free)

	var new_count := results.filter(func(r): return r.get("is_new", false)).size()
	if new_count > 0:
		AudioManager.play_victory()
	else:
		AudioManager.play_card_draw()

	# Main VBox
	var main_vbox = VBoxContainer.new()
	main_vbox.set_anchors_preset(PRESET_FULL_RECT)
	main_vbox.offset_left = 32
	main_vbox.offset_right = -32
	main_vbox.offset_top = 24
	main_vbox.offset_bottom = -24
	main_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	main_vbox.add_theme_constant_override("separation", 16)
	rev.add_child(main_vbox)

	# Header Title
	var title_lbl = Label.new()
	title_lbl.text = "KẾT QUẢ CHIÊU MỘ"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 22)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45, 1.0))
	main_vbox.add_child(title_lbl)

	var sub_lbl = Label.new()
	sub_lbl.text = "Chạm vào thẻ để xem kỹ năng."
	sub_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub_lbl.add_theme_font_size_override("font_size", 13)
	sub_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	main_vbox.add_child(sub_lbl)

	# Cards Center Container (single row up to 5 cards, 2x5 grid for 10x summon)
	var use_ten_grid := results.size() > 5
	var cards_wrap: Control
	var row_boxes: Array[HBoxContainer] = []
	if use_ten_grid:
		var grid_rows := VBoxContainer.new()
		grid_rows.alignment = BoxContainer.ALIGNMENT_CENTER
		grid_rows.add_theme_constant_override("separation", 10)
		for _r in range(ceili(float(results.size()) / 5.0)):
			var row_box := HBoxContainer.new()
			row_box.alignment = BoxContainer.ALIGNMENT_CENTER
			row_box.add_theme_constant_override("separation", 12)
			grid_rows.add_child(row_box)
			row_boxes.append(row_box)
		cards_wrap = grid_rows
	else:
		var row_box := HBoxContainer.new()
		row_box.alignment = BoxContainer.ALIGNMENT_CENTER
		row_box.add_theme_constant_override("separation", 14)
		row_boxes.append(row_box)
		cards_wrap = row_box
	main_vbox.add_child(cards_wrap)

	var is_single = (count == 1)
	var reveals: Array[Tween] = []
	var card_nodes: Array[Control] = []
	var skip := Button.new()
	skip.text = "Hiện tất cả"
	skip.visible = not is_single and not AudioManager.reduced_motion
	skip.size_flags_horizontal = SIZE_SHRINK_CENTER
	main_vbox.add_child(skip)
	skip.pressed.connect(func():
		for tw in reveals:
			tw.kill()
		for card in card_nodes:
			card.scale = Vector2.ONE
			card.modulate.a = 1.0
		skip.hide()
	)

	for i in range(results.size()):
		var res_item = results[i]
		var card_ctrl = _build_gacha_card(res_item, not is_single, use_ten_grid)
		row_boxes[i / 5].add_child(card_ctrl)
		card_nodes.append(card_ctrl)
		if AudioManager.reduced_motion:
			continue
		card_ctrl.scale = Vector2(0.9, 0.9)
		card_ctrl.modulate.a = 0.0

		var delay = (i * 0.10 if use_ten_grid else i * 0.18) if not is_single else 0.05
		var card_tw = rev.create_tween()
		reveals.append(card_tw)
		card_tw.tween_interval(delay)
		if i > 0:
			card_tw.tween_callback(AudioManager.play_card_draw)
		card_tw.set_parallel(true)
		card_tw.tween_property(card_ctrl, "scale", Vector2(1.06, 1.06), 0.28).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		card_tw.tween_property(card_ctrl, "modulate:a", 1.0, 0.20)
		card_tw.chain().tween_property(card_ctrl, "scale", Vector2.ONE, 0.12)
		if i == results.size() - 1:
			card_tw.finished.connect(skip.hide)

	# Summary Bar
	var total_shards_gained := 0
	for r_item in results:
		total_shards_gained += int(r_item.get("shards_gain", 0))

	var sum_lbl = Label.new()
	sum_lbl.text = "%d tướng mới   ·   +%d mảnh tướng   ·   Còn %d vé" % [new_count, total_shards_gained, AuthManager.current_hero_tickets]
	sum_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sum_lbl.add_theme_font_size_override("font_size", 14)
	sum_lbl.add_theme_color_override("font_color", Color(0.95, 0.88, 0.50, 1.0))
	main_vbox.add_child(sum_lbl)

	# Action Buttons
	var btn_hbox = HBoxContainer.new()
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_hbox.add_theme_constant_override("separation", 18)
	main_vbox.add_child(btn_hbox)

	var btn_again_1 = Button.new()
	btn_again_1.custom_minimum_size = Vector2(190, 44)
	btn_again_1.text = "Quay Tiếp 1 Lần (1 Vé)"
	btn_again_1.disabled = AuthManager.current_hero_tickets < 1
	_style_white_gold_button(btn_again_1, 8, 3, Vector2(0, 2))
	btn_again_1.pressed.connect(func():
		AudioManager.play_card_select()
		_execute_gacha_summon(1, from_inventory)
	)
	btn_hbox.add_child(btn_again_1)

	var btn_again_10 = Button.new()
	btn_again_10.custom_minimum_size = Vector2(210, 44)
	btn_again_10.text = "Quay Tiếp 10 Lần (10 Vé)"
	btn_again_10.disabled = AuthManager.current_hero_tickets < 10
	_style_white_gold_button(btn_again_10, 8, 3, Vector2(0, 2))
	btn_again_10.pressed.connect(func():
		AudioManager.play_card_select()
		_execute_gacha_summon(10, from_inventory)
	)
	btn_hbox.add_child(btn_again_10)

	var btn_close = Button.new()
	btn_close.custom_minimum_size = Vector2(140, 44)
	btn_close.text = "Về túi đồ" if from_inventory else "Về Thần Điện"
	_style_bronze_drum_cta(btn_close)
	btn_close.pressed.connect(func():
		if _gacha_reveal_layer != rev:
			return
		AudioManager.play_card_select()
		rev.hide()
		rev.queue_free()
		_gacha_reveal_layer = null
		if from_inventory:
			_open_inventory_modal()
		elif is_instance_valid(_fullscreen_than_dien_panel):
			_show_fullscreen_than_dien()
	)
	btn_hbox.add_child(btn_close)

func _build_insufficient_tickets_content(needed: int) -> Control:
	var container = VBoxContainer.new()
	container.add_theme_constant_override("separation", 14)
	container.alignment = BoxContainer.ALIGNMENT_CENTER

	var icon_l = Label.new()
	icon_l.text = "⛩️"
	icon_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	icon_l.add_theme_font_size_override("font_size", 42)
	container.add_child(icon_l)

	var msg_l = Label.new()
	msg_l.text = "Bạn không đủ Vé Quay Tướng!\nCần: %d Vé  |  Hiện có: %d Vé\n\nHãy nhận ngay tại Lịch Điểm Danh Tháng để thu thập thêm Vé Quay Tướng hoàn toàn miễn phí!" % [
		needed, AuthManager.current_hero_tickets if AuthManager else 0
	]
	msg_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	msg_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	msg_l.add_theme_font_size_override("font_size", 14)
	msg_l.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	container.add_child(msg_l)

	var btn_hbox = HBoxContainer.new()
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_hbox.add_theme_constant_override("separation", 12)
	container.add_child(btn_hbox)

	var btn_shop = Button.new()
	btn_shop.text = "🪙 MUA VÉ TẠI TRÂN BẢO CÁC (25K BẠC)"
	btn_shop.custom_minimum_size = Vector2(280, 42)
	_style_bronze_drum_cta(btn_shop)
	btn_shop.pressed.connect(func():
		_show_modal("TRÂN BẢO CÁC", _build_shop_content())
	)
	btn_hbox.add_child(btn_shop)

	var btn_claim = Button.new()
	btn_claim.text = "📅 LỊCH ĐIỂM DANH"
	btn_claim.custom_minimum_size = Vector2(170, 42)
	_style_white_gold_button(btn_claim, 8, 4, Vector2(0, 2))
	btn_claim.pressed.connect(func():
		_show_monthly_checkin_modal()
	)
	btn_hbox.add_child(btn_claim)

	return container

func _show_28_heroes_modal() -> void:
	_show_fullscreen_heroes(true)

func _build_equipment_content() -> Control:
	var container = VBoxContainer.new()
	container.add_theme_constant_override("separation", 10)

	var items = [
		{"type": "Vũ Khí", "art": "card_weapon_thuan_thien", "name": "Kiếm Thuận Thiên", "desc": "Tầm đánh +3. Khi Trảm trúng đích hồi phục 1 sinh mệnh."},
		{"type": "Vũ Khí", "art": "card_weapon_no_than", "name": "Nỏ Thần Kim Quy", "desc": "Bỏ qua khoảng cách mục tiêu. Không giới hạn số lần dùng Trảm."},
		{"type": "Phòng Cụ", "art": "card_armor_khien_may", "name": "Khiên Mây Bện", "desc": "Khi bị Trảm/Mưa Tên, lật phán xét màu Đỏ hoặc Trắng tự động Đỡ, Vàng hoặc Đen thất bại."},
		{"type": "Phòng Cụ", "art": "card_armor_ao_bao", "name": "Áo Bào Hoàng Tộc", "desc": "Chặn tối đa 2 sát thương, rồi bị hủy."},
		{"type": "Thú Cưỡi", "art": "card_mount_voi_chien", "name": "Voi Chiến Đại Việt", "desc": "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người."},
		{"type": "Bảo Vật", "art": "ngoc_ty", "name": "Ngọc Tỷ Truyền Quốc", "desc": "Mỗi lượt cho phép rút thêm 1 lá bài cẩm nang hoàng triều."},
	]

	for it in items:
		var panel = PanelContainer.new()
		var ps = StyleBoxFlat.new()
		ps.bg_color = Color(0.96, 0.95, 0.91, 1.0)
		ps.border_width_left = 3
		ps.border_color = COLOR_GOLD_PRIMARY
		ps.set_corner_radius_all(6)
		ps.set_content_margin_all(8)
		ps.shadow_color = COLOR_SHADOW
		ps.shadow_size = 4
		ps.shadow_offset = Vector2(0, 2)
		panel.add_theme_stylebox_override("panel", ps)

		var row = HBoxContainer.new()
		row.add_theme_constant_override("separation", 12)

		var art_tex: Texture2D = AuthManager.Rewards.item_texture(str(it.get("art", "")))
		if art_tex:
			var art := TextureRect.new()
			art.texture = art_tex
			art.custom_minimum_size = Vector2(44, 54)
			art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			art.size_flags_vertical = SIZE_SHRINK_CENTER
			row.add_child(art)

		var badge = Label.new()
		badge.text = "[%s]" % it["type"]
		badge.add_theme_font_size_override("font_size", 12)
		badge.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		row.add_child(badge)

		var name_l = Label.new()
		name_l.text = it["name"]
		name_l.custom_minimum_size = Vector2(160, 0)
		name_l.add_theme_font_size_override("font_size", 13)
		name_l.add_theme_color_override("font_color", COLOR_TEXT_DARK)
		row.add_child(name_l)

		var desc_l = Label.new()
		desc_l.text = it["desc"]
		desc_l.size_flags_horizontal = SIZE_EXPAND_FILL
		desc_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		desc_l.add_theme_font_size_override("font_size", 12)
		desc_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		row.add_child(desc_l)

		panel.add_child(row)
		container.add_child(panel)

	return container

# --- Leaderboard System (Bảng Vàng / Bảng Phong Thần) ---
func _build_leaderboard_content() -> Control:
	var container = VBoxContainer.new()
	container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	container.size_flags_vertical = Control.SIZE_EXPAND_FILL
	container.add_theme_constant_override("separation", 10)

	# 1. Top Bar: Tabs & Refresh Button
	var top_bar = HBoxContainer.new()
	top_bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_bar.add_theme_constant_override("separation", 10)

	var tab_btn_0 = Button.new()
	tab_btn_0.text = "⚔️ XẾP HẠNG 2v2"
	tab_btn_0.custom_minimum_size = Vector2(200, 40)
	_style_leaderboard_tab_button(tab_btn_0, _leaderboard_current_tab == 0)

	var tab_btn_1 = Button.new()
	tab_btn_1.text = "🎖️ QUÂN HÀM TRIỀU ĐÌNH"
	tab_btn_1.custom_minimum_size = Vector2(220, 40)
	_style_leaderboard_tab_button(tab_btn_1, _leaderboard_current_tab == 1)

	var spacer = Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL

	var refresh_btn = Button.new()
	refresh_btn.text = "🔄 Làm Mới"
	refresh_btn.custom_minimum_size = Vector2(100, 40)
	_style_secondary_mode_button(refresh_btn)

	top_bar.add_child(tab_btn_0)
	top_bar.add_child(tab_btn_1)
	top_bar.add_child(spacer)
	top_bar.add_child(refresh_btn)
	container.add_child(top_bar)

	# 2. Server Status & Tab Subtitle Banner
	var sub_bar = HBoxContainer.new()
	sub_bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL

	var desc_label = Label.new()
	desc_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	desc_label.add_theme_font_size_override("font_size", 12)
	desc_label.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	_update_leaderboard_subtitle(desc_label)
	sub_bar.add_child(desc_label)

	var server_status_lbl = Label.new()
	server_status_lbl.add_theme_font_size_override("font_size", 11)
	server_status_lbl.add_theme_color_override("font_color", Color(0.35, 0.85, 0.45))
	server_status_lbl.text = "🔄 Đang kết nối máy chủ Appwrite Singapore..."
	sub_bar.add_child(server_status_lbl)

	container.add_child(sub_bar)

	# 3. Table Rows Container
	var table_rows_container = VBoxContainer.new()
	table_rows_container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	table_rows_container.add_theme_constant_override("separation", 6)
	container.add_child(table_rows_container)

	# 4. Bottom Pin Container (Thẻ Vị Trí Của Bạn)
	var bottom_pin_container = PanelContainer.new()
	bottom_pin_container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	container.add_child(bottom_pin_container)

	# Tab click events
	tab_btn_0.pressed.connect(func():
		if _leaderboard_current_tab != 0:
			_leaderboard_current_tab = 0
			_style_leaderboard_tab_button(tab_btn_0, true)
			_style_leaderboard_tab_button(tab_btn_1, false)
			_update_leaderboard_subtitle(desc_label)
			_render_leaderboard_rows(table_rows_container, bottom_pin_container)
	)

	tab_btn_1.pressed.connect(func():
		if _leaderboard_current_tab != 1:
			_leaderboard_current_tab = 1
			_style_leaderboard_tab_button(tab_btn_0, false)
			_style_leaderboard_tab_button(tab_btn_1, true)
			_update_leaderboard_subtitle(desc_label)
			_render_leaderboard_rows(table_rows_container, bottom_pin_container)
	)

	refresh_btn.pressed.connect(func():
		_fetch_and_render_leaderboard(table_rows_container, bottom_pin_container, server_status_lbl, refresh_btn, true)
	)

	# Render danh sách tạm
	_render_leaderboard_rows(table_rows_container, bottom_pin_container)

	# Tự động gửi HTTP GET trực tiếp tới Appwrite Singapore ngay khi mở bảng
	_fetch_and_render_leaderboard(table_rows_container, bottom_pin_container, server_status_lbl, refresh_btn, false)

	return container

func _update_leaderboard_subtitle(desc_label: Label) -> void:
	if not is_instance_valid(desc_label):
		return
	if _leaderboard_current_tab == 0:
		desc_label.text = "⚔️ Bảng Phong Thần xếp hạng theo Bậc Đấu, Số Sao và Điểm Tích Lũy Đấu Trường 2v2."
	else:
		desc_label.text = "🎖️ Bảng Binh Lực Hoàng Triều xếp hạng theo Quân Hàm và Danh Tướng Sở Hữu (5 điểm / Tướng)."

func _style_leaderboard_tab_button(btn: Button, is_active: bool) -> void:
	var sb = StyleBoxFlat.new()
	sb.corner_radius_top_left = 6
	sb.corner_radius_top_right = 6
	sb.corner_radius_bottom_right = 6
	sb.corner_radius_bottom_left = 6
	if is_active:
		sb.bg_color = COLOR_GOLD_PRIMARY
		sb.border_width_left = 1
		sb.border_width_right = 1
		sb.border_width_top = 1
		sb.border_width_bottom = 1
		sb.border_color = COLOR_GOLD_ACCENT
		btn.add_theme_color_override("font_color", Color(0.10, 0.07, 0.02, 1.0))
		btn.add_theme_color_override("font_hover_color", Color(0.10, 0.07, 0.02, 1.0))
	else:
		sb.bg_color = Color(0.14, 0.11, 0.18, 0.90)
		sb.border_width_left = 1
		sb.border_width_right = 1
		sb.border_width_top = 1
		sb.border_width_bottom = 1
		sb.border_color = Color(0.40, 0.32, 0.20, 0.60)
		btn.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		btn.add_theme_color_override("font_hover_color", COLOR_GOLD_ACCENT)
	btn.add_theme_stylebox_override("normal", sb)
	btn.add_theme_stylebox_override("hover", sb)
	btn.add_theme_stylebox_override("pressed", sb)

func _fetch_and_render_leaderboard(table_rows_container: VBoxContainer, bottom_pin_container: PanelContainer, server_status_lbl: Label = null, refresh_btn: Button = null, force: bool = false) -> void:
	if not is_instance_valid(table_rows_container):
		return
	_leaderboard_is_loading = true
	if is_instance_valid(refresh_btn):
		refresh_btn.text = "⏳ Đang tải..."
		refresh_btn.disabled = true
	if is_instance_valid(server_status_lbl):
		server_status_lbl.text = "🔄 Đang tải số liệu từ Appwrite Singapore..."
		server_status_lbl.add_theme_color_override("font_color", Color(0.95, 0.8, 0.3))

	if AuthManager and AuthManager.has_method("fetch_leaderboard_players"):
		AuthManager.fetch_leaderboard_players(func(players: Array):
			_leaderboard_is_loading = false
			if is_instance_valid(refresh_btn):
				refresh_btn.text = "🔄 Làm Mới"
				refresh_btn.disabled = false
			if not is_instance_valid(table_rows_container):
				return
			if not players.is_empty():
				_leaderboard_cached_players = players
			if is_instance_valid(server_status_lbl):
				var count_real = _leaderboard_cached_players.size()
				server_status_lbl.text = "🟢 %d tướng • %s" % [count_real, Time.get_time_string_from_system()]
				server_status_lbl.add_theme_color_override("font_color", Color(0.35, 0.85, 0.45))
			_render_leaderboard_rows(table_rows_container, bottom_pin_container)
		, force)
	else:
		_leaderboard_is_loading = false
		if is_instance_valid(refresh_btn):
			refresh_btn.text = "🔄 Làm Mới"
			refresh_btn.disabled = false

func _render_leaderboard_rows(table_rows_container: VBoxContainer, bottom_pin_container: PanelContainer) -> void:
	if not is_instance_valid(table_rows_container):
		return

	# Clear previous rows
	for child in table_rows_container.get_children():
		child.queue_free()

	# 1. Header Row
	var header = _create_leaderboard_header_row()
	table_rows_container.add_child(header)

	# 2. Prepare & Sort Players
	var players = _prepare_leaderboard_players(_leaderboard_cached_players)
	_sort_leaderboard_players(players, _leaderboard_current_tab)

	# 3. Build Player Rows
	if players.is_empty():
		var empty_panel = PanelContainer.new()
		var ps = StyleBoxFlat.new()
		ps.bg_color = Color(0.11, 0.08, 0.14, 0.85)
		ps.corner_radius_top_left = 6
		ps.corner_radius_top_right = 6
		ps.corner_radius_bottom_right = 6
		ps.corner_radius_bottom_left = 6
		empty_panel.add_theme_stylebox_override("panel", ps)
		var empty_lbl = Label.new()
		empty_lbl.text = "🔄 Đang tải số liệu từ máy chủ Appwrite Singapore..." if _leaderboard_is_loading else "Chưa có dữ liệu người chơi trên máy chủ."
		empty_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		empty_lbl.add_theme_font_size_override("font_size", 13)
		empty_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		empty_panel.add_child(empty_lbl)
		table_rows_container.add_child(empty_panel)
		return

	var my_rank_pos = -1
	var my_player_dict = {}

	var my_uid = AuthManager.current_user_id if AuthManager else ""
	var my_email = AuthManager.current_user_email.to_lower() if AuthManager else ""
	var my_name = AuthManager.current_user_name if AuthManager else ""

	for i in range(players.size()):
		var p = players[i]
		var p_uid = str(p.get("user_id", ""))
		var p_email = str(p.get("email", "")).to_lower()
		var p_name = str(p.get("name", ""))

		var is_self = false
		if not my_uid.is_empty() and p_uid == my_uid:
			is_self = true
		elif not my_email.is_empty() and p_email == my_email:
			is_self = true
		elif my_uid.is_empty() and my_email.is_empty() and not my_name.is_empty() and p_name == my_name:
			is_self = true

		if is_self and my_rank_pos == -1:
			my_rank_pos = i + 1
			my_player_dict = p

		var row = _create_leaderboard_player_row(i + 1, p, is_self)
		table_rows_container.add_child(row)

	# 4. Render Bottom Pin Card
	if is_instance_valid(bottom_pin_container):
		for child in bottom_pin_container.get_children():
			child.queue_free()
		var pin_card = _create_my_position_card(my_rank_pos, my_player_dict)
		bottom_pin_container.add_child(pin_card)

func _create_leaderboard_header_row() -> PanelContainer:
	var panel = PanelContainer.new()
	var ps = StyleBoxFlat.new()
	ps.bg_color = Color(0.08, 0.06, 0.10, 0.95)
	ps.border_width_left = 1
	ps.border_width_right = 1
	ps.border_width_top = 1
	ps.border_width_bottom = 2
	ps.border_color = Color(0.40, 0.32, 0.18, 0.8)
	ps.corner_radius_top_left = 6
	ps.corner_radius_top_right = 6
	ps.corner_radius_bottom_right = 6
	ps.corner_radius_bottom_left = 6
	panel.add_theme_stylebox_override("panel", ps)

	var hbox = HBoxContainer.new()
	hbox.offset_left = 14
	hbox.offset_right = -14
	hbox.offset_top = 8
	hbox.offset_bottom = -8
	hbox.add_theme_constant_override("separation", 14)

	var h_rank = Label.new()
	h_rank.text = "HẠNG"
	h_rank.custom_minimum_size = Vector2(55, 0)
	h_rank.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	h_rank.add_theme_font_size_override("font_size", 12)
	h_rank.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	hbox.add_child(h_rank)

	var h_name = Label.new()
	h_name.text = "TƯỚNG QUÂN"
	h_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h_name.add_theme_font_size_override("font_size", 12)
	h_name.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	hbox.add_child(h_name)

	if _leaderboard_current_tab == 0:
		var h_tier = Label.new()
		h_tier.text = "BẬC XẾP HẠNG"
		h_tier.custom_minimum_size = Vector2(160, 0)
		h_tier.add_theme_font_size_override("font_size", 12)
		h_tier.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		hbox.add_child(h_tier)

		var h_stars = Label.new()
		h_stars.text = "SAO & TÍCH LŨY"
		h_stars.custom_minimum_size = Vector2(170, 0)
		h_stars.add_theme_font_size_override("font_size", 12)
		h_stars.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		hbox.add_child(h_stars)

		var h_stat = Label.new()
		h_stat.text = "THẮNG / BẠI"
		h_stat.custom_minimum_size = Vector2(130, 0)
		h_stat.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		h_stat.add_theme_font_size_override("font_size", 12)
		h_stat.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		hbox.add_child(h_stat)
	else:
		var h_mil = Label.new()
		h_mil.text = "QUÂN HÀM"
		h_mil.custom_minimum_size = Vector2(170, 0)
		h_mil.add_theme_font_size_override("font_size", 12)
		h_mil.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		hbox.add_child(h_mil)

		var h_pts = Label.new()
		h_pts.text = "BINH ĐIỂM"
		h_pts.custom_minimum_size = Vector2(140, 0)
		h_pts.add_theme_font_size_override("font_size", 12)
		h_pts.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		hbox.add_child(h_pts)

		var h_gen = Label.new()
		h_gen.text = "SỞ HỮU TƯỚNG"
		h_gen.custom_minimum_size = Vector2(150, 0)
		h_gen.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		h_gen.add_theme_font_size_override("font_size", 12)
		h_gen.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		hbox.add_child(h_gen)

	panel.add_child(hbox)
	return panel

func _create_leaderboard_player_row(rank_num: int, player: Dictionary, is_self: bool) -> PanelContainer:
	var panel = PanelContainer.new()
	var ps = StyleBoxFlat.new()
	ps.corner_radius_top_left = 6
	ps.corner_radius_top_right = 6
	ps.corner_radius_bottom_right = 6
	ps.corner_radius_bottom_left = 6

	if is_self:
		ps.bg_color = Color(0.22, 0.17, 0.08, 0.95)
		ps.border_width_left = 2
		ps.border_width_right = 2
		ps.border_width_top = 2
		ps.border_width_bottom = 2
		ps.border_color = COLOR_GOLD_PRIMARY
		ps.shadow_color = Color(0.9, 0.7, 0.2, 0.25)
		ps.shadow_size = 5
	elif rank_num == 1:
		ps.bg_color = Color(0.20, 0.16, 0.06, 0.92)
		ps.border_width_left = 1
		ps.border_width_right = 1
		ps.border_width_top = 1
		ps.border_width_bottom = 1
		ps.border_color = Color(1.0, 0.84, 0.2, 0.9)
		ps.shadow_color = Color(0.8, 0.6, 0.1, 0.2)
		ps.shadow_size = 4
	elif rank_num == 2:
		ps.bg_color = Color(0.15, 0.15, 0.18, 0.92)
		ps.border_width_left = 1
		ps.border_width_right = 1
		ps.border_width_top = 1
		ps.border_width_bottom = 1
		ps.border_color = Color(0.82, 0.85, 0.90, 0.8)
		ps.shadow_color = COLOR_SHADOW
		ps.shadow_size = 3
	elif rank_num == 3:
		ps.bg_color = Color(0.18, 0.13, 0.09, 0.92)
		ps.border_width_left = 1
		ps.border_width_right = 1
		ps.border_width_top = 1
		ps.border_width_bottom = 1
		ps.border_color = Color(0.85, 0.55, 0.30, 0.8)
		ps.shadow_color = COLOR_SHADOW
		ps.shadow_size = 3
	else:
		ps.bg_color = Color(0.11, 0.08, 0.14, 0.85)
		ps.border_width_left = 1
		ps.border_width_right = 1
		ps.border_width_top = 1
		ps.border_width_bottom = 1
		ps.border_color = Color(0.30, 0.24, 0.36, 0.40)
		ps.shadow_color = COLOR_SHADOW
		ps.shadow_size = 2

	panel.add_theme_stylebox_override("panel", ps)

	var hbox = HBoxContainer.new()
	hbox.offset_left = 14
	hbox.offset_right = -14
	hbox.offset_top = 8
	hbox.offset_bottom = -8
	hbox.add_theme_constant_override("separation", 14)

	# Column 1: Rank Position
	var r_lbl = Label.new()
	r_lbl.custom_minimum_size = Vector2(55, 0)
	r_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	if rank_num == 1:
		r_lbl.text = "🥇 1"
		r_lbl.add_theme_font_size_override("font_size", 16)
		r_lbl.add_theme_color_override("font_color", Color(1.0, 0.84, 0.0))
	elif rank_num == 2:
		r_lbl.text = "🥈 2"
		r_lbl.add_theme_font_size_override("font_size", 15)
		r_lbl.add_theme_color_override("font_color", Color(0.85, 0.88, 0.92))
	elif rank_num == 3:
		r_lbl.text = "🥉 3"
		r_lbl.add_theme_font_size_override("font_size", 15)
		r_lbl.add_theme_color_override("font_color", Color(0.92, 0.62, 0.35))
	else:
		r_lbl.text = "#%d" % rank_num
		r_lbl.add_theme_font_size_override("font_size", 13)
		r_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	hbox.add_child(r_lbl)

	# Column 2: Player Name & Level Badge
	var name_box = VBoxContainer.new()
	name_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name_box.add_theme_constant_override("separation", 2)

	var name_row = HBoxContainer.new()
	name_row.add_theme_constant_override("separation", 6)

	var n_lbl = Label.new()
	var display_name = str(player.get("name", "Đại Tướng Quân")).strip_edges()
	if display_name.contains("@"):
		display_name = display_name.split("@")[0]
	if display_name.is_empty():
		display_name = "Đại Tướng Quân"
	n_lbl.text = display_name
	n_lbl.add_theme_font_size_override("font_size", 14)
	if is_self:
		n_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	else:
		n_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	name_row.add_child(n_lbl)

	var lvl = int(player.get("level", 1))
	var lvl_lbl = Label.new()
	lvl_lbl.text = "Lv.%d" % lvl
	lvl_lbl.add_theme_font_size_override("font_size", 11)
	lvl_lbl.add_theme_color_override("font_color", Color(0.70, 0.85, 0.98))
	name_row.add_child(lvl_lbl)

	if is_self:
		var self_tag = Label.new()
		self_tag.text = "(Bạn)"
		self_tag.add_theme_font_size_override("font_size", 11)
		self_tag.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY)
		name_row.add_child(self_tag)

	var p_title_id: String = str(player.get("title", "")).strip_edges().to_lower()
	if p_title_id == "admin":
		var tb = preload("res://scripts/ui/title_badge.gd").new("admin")
		name_row.add_child(tb)
	elif not p_title_id.is_empty():
		var tb = preload("res://scripts/ui/title_badge.gd").new(p_title_id)
		name_row.add_child(tb)

	name_box.add_child(name_row)

	hbox.add_child(name_box)

	# Tab-specific columns
	if _leaderboard_current_tab == 0:
		# --- TAB 0: RANK 2v2 ---
		var rank_idx = int(player.get("rank_index", 0))
		var rank_name = str(player.get("rank_name", "Dân Binh"))
		var stars = int(player.get("rank_stars", 0))
		var acc_pts = int(player.get("rank_acc", 0))
		var wins = int(player.get("wins", 0))
		var losses = int(player.get("losses", 0))

		var rank_info = {}
		if RankSystem:
			rank_info = RankSystem.get_rank_info(rank_idx)

		var tier_badge = str(rank_info.get("badge", "🛡️"))
		var tier_color: Color = rank_info.get("color", Color(0.8, 0.8, 0.8))

		# BẬC ĐẤU
		var tier_lbl = Label.new()
		tier_lbl.text = "%s %s" % [tier_badge, rank_name]
		tier_lbl.custom_minimum_size = Vector2(160, 0)
		tier_lbl.add_theme_font_size_override("font_size", 13)
		tier_lbl.add_theme_color_override("font_color", tier_color)
		hbox.add_child(tier_lbl)

		# SAO & TÍCH LŨY
		var star_box = VBoxContainer.new()
		star_box.custom_minimum_size = Vector2(170, 0)
		star_box.add_theme_constant_override("separation", 2)

		var star_lbl = Label.new()
		if rank_idx >= 11:
			star_lbl.text = "👑 %d⭐ (Hoàng Tộc)" % stars
			star_lbl.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY)
		else:
			star_lbl.text = "%d/5 ⭐" % stars
			star_lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.3))
		star_lbl.add_theme_font_size_override("font_size", 13)
		star_box.add_child(star_lbl)

		var acc_lbl = Label.new()
		acc_lbl.text = "(%d/100 Điểm Tích Lũy)" % acc_pts
		acc_lbl.add_theme_font_size_override("font_size", 10)
		acc_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		star_box.add_child(acc_lbl)

		hbox.add_child(star_box)

		# THẮNG / BẠI
		var stat_box = VBoxContainer.new()
		stat_box.custom_minimum_size = Vector2(130, 0)
		stat_box.add_theme_constant_override("separation", 2)

		var total_games = wins + losses
		var winrate = int(float(wins) / float(total_games) * 100.0) if total_games > 0 else 0

		var win_lbl = Label.new()
		win_lbl.text = "%dT - %dB" % [wins, losses]
		win_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		win_lbl.add_theme_font_size_override("font_size", 13)
		win_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
		stat_box.add_child(win_lbl)

		var wr_lbl = Label.new()
		wr_lbl.text = "Tỉ lệ: %d%%" % winrate
		wr_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		wr_lbl.add_theme_font_size_override("font_size", 10)
		wr_lbl.add_theme_color_override("font_color", Color(0.4, 0.85, 0.5) if winrate >= 50 else COLOR_TEXT_MUTED)
		stat_box.add_child(wr_lbl)

		hbox.add_child(stat_box)

	else:
		# --- TAB 1: QUÂN HÀM TRIỀU ĐÌNH ---
		var mil_pts = int(player.get("military_points", 0))
		var gen_cnt = int(player.get("generals_count", 1))
		var mil_tier_name = str(player.get("military_name", "Tân Binh"))
		var mil_badge = str(player.get("military_badge", "🔰"))

		if mil_tier_name.is_empty() or mil_tier_name == "Tân Binh":
			var m_info = _get_military_info_for_points(mil_pts)
			mil_tier_name = m_info["name"]
			mil_badge = m_info["badge"]

		# QUÂN HÀM
		var m_lbl = Label.new()
		m_lbl.text = "%s %s" % [mil_badge, mil_tier_name]
		m_lbl.custom_minimum_size = Vector2(170, 0)
		m_lbl.add_theme_font_size_override("font_size", 13)
		m_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
		hbox.add_child(m_lbl)

		# BINH ĐIỂM
		var pts_box = VBoxContainer.new()
		pts_box.custom_minimum_size = Vector2(140, 0)
		pts_box.add_theme_constant_override("separation", 2)

		var pts_lbl = Label.new()
		pts_lbl.text = "⭐ %d Điểm" % mil_pts
		pts_lbl.add_theme_font_size_override("font_size", 13)
		pts_lbl.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY)
		pts_box.add_child(pts_lbl)

		var pts_sub = Label.new()
		pts_sub.text = "(5đ / Tướng)"
		pts_sub.add_theme_font_size_override("font_size", 10)
		pts_sub.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		pts_box.add_child(pts_sub)

		hbox.add_child(pts_box)

		# SỞ HỮU TƯỚNG
		var gen_box = VBoxContainer.new()
		gen_box.custom_minimum_size = Vector2(150, 0)
		gen_box.add_theme_constant_override("separation", 2)

		var gen_lbl = Label.new()
		gen_lbl.text = "👥 %d / 50 Tướng" % gen_cnt
		gen_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		gen_lbl.add_theme_font_size_override("font_size", 13)
		gen_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
		gen_box.add_child(gen_lbl)

		var pct = int(float(gen_cnt) / 50.0 * 100.0)
		var pct_lbl = Label.new()
		pct_lbl.text = "%d%% Danh Tướng" % pct
		pct_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		pct_lbl.add_theme_font_size_override("font_size", 10)
		pct_lbl.add_theme_color_override("font_color", Color(0.85, 0.70, 0.3))
		gen_box.add_child(pct_lbl)

		hbox.add_child(gen_box)

	panel.add_child(hbox)

	var click_p_btn = Button.new()
	click_p_btn.set_anchors_preset(PRESET_FULL_RECT)
	_style_transparent_button(click_p_btn)
	click_p_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	var cap_player = player.duplicate(true)
	click_p_btn.pressed.connect(func():
		if _scroll_gesture.dragging or (Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180):
			return
		AudioManager.play_card_select()
		_show_player_profile(cap_player)
	)
	panel.add_child(click_p_btn)

	return panel

func _create_my_position_card(my_pos: int, my_data: Dictionary) -> PanelContainer:
	var panel = PanelContainer.new()
	var ps = StyleBoxFlat.new()
	ps.bg_color = Color(0.18, 0.13, 0.06, 0.98)
	ps.border_width_left = 2
	ps.border_width_right = 2
	ps.border_width_top = 2
	ps.border_width_bottom = 2
	ps.border_color = COLOR_GOLD_PRIMARY
	ps.corner_radius_top_left = 8
	ps.corner_radius_top_right = 8
	ps.corner_radius_bottom_right = 8
	ps.corner_radius_bottom_left = 8
	ps.shadow_color = Color(0.9, 0.7, 0.1, 0.3)
	ps.shadow_size = 6
	panel.add_theme_stylebox_override("panel", ps)

	var hbox = HBoxContainer.new()
	hbox.offset_left = 16
	hbox.offset_right = -16
	hbox.offset_top = 10
	hbox.offset_bottom = -10
	hbox.add_theme_constant_override("separation", 16)

	var left_box = VBoxContainer.new()
	left_box.custom_minimum_size = Vector2(180, 0)
	left_box.add_theme_constant_override("separation", 2)

	var title_lbl = Label.new()
	title_lbl.text = "👑 THỨ HẠNG CỦA BẠN"
	title_lbl.add_theme_font_size_override("font_size", 11)
	title_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	left_box.add_child(title_lbl)

	var pos_lbl = Label.new()
	if my_pos > 0:
		pos_lbl.text = "HẠNG #%d TOÀN SERVER" % my_pos
	else:
		pos_lbl.text = "CHƯA XẾP HẠNG"
	pos_lbl.add_theme_font_size_override("font_size", 15)
	pos_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65))
	left_box.add_child(pos_lbl)

	hbox.add_child(left_box)

	var center_box = VBoxContainer.new()
	center_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	center_box.add_theme_constant_override("separation", 2)

	if _leaderboard_current_tab == 0:
		var r_idx = int(my_data.get("rank_index", 0)) if not my_data.is_empty() else (AuthManager.current_2v2_rank_index if AuthManager else 0)
		var r_stars = int(my_data.get("rank_stars", 0)) if not my_data.is_empty() else (AuthManager.current_2v2_stars if AuthManager else 0)
		var r_acc = int(my_data.get("rank_acc", 0)) if not my_data.is_empty() else (AuthManager.current_2v2_accumulation_points if AuthManager else 0)
		var r_name = RankSystem.get_rank_name(r_idx) if RankSystem else "Dân Binh"
		var r_info = RankSystem.get_rank_info(r_idx) if RankSystem else {}
		var badge = str(r_info.get("badge", "🛡️"))

		var stat_lbl = Label.new()
		stat_lbl.text = "%s %s • %d⭐ (%d/100 Điểm Tích Lũy)" % [badge, r_name, r_stars, r_acc]
		stat_lbl.add_theme_font_size_override("font_size", 13)
		stat_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
		center_box.add_child(stat_lbl)

		var wins = int(my_data.get("wins", 0)) if not my_data.is_empty() else (AuthManager.current_wins if AuthManager else 0)
		var losses = int(my_data.get("losses", 0)) if not my_data.is_empty() else (AuthManager.current_losses if AuthManager else 0)
		var tot = wins + losses
		var wr = int(float(wins) / float(tot) * 100.0) if tot > 0 else 0

		var sub_lbl = Label.new()
		sub_lbl.text = "Chiến tích: %d Thắng - %d Bại (Tỉ lệ thắng: %d%%)" % [wins, losses, wr]
		sub_lbl.add_theme_font_size_override("font_size", 11)
		sub_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		center_box.add_child(sub_lbl)
	else:
		var m_pts = int(my_data.get("military_points", 0)) if not my_data.is_empty() else (AuthManager.get_military_points() if AuthManager else 5)
		var gen_cnt = int(my_data.get("generals_count", 1)) if not my_data.is_empty() else (AuthManager.current_generals.size() if AuthManager else 1)
		var m_info = _get_military_info_for_points(m_pts)

		var stat_lbl = Label.new()
		stat_lbl.text = "%s %s • %d Điểm Quân Hàm (5đ/Tướng)" % [m_info.get("badge", "🔰"), m_info.get("name", "Tân Binh"), m_pts]
		stat_lbl.add_theme_font_size_override("font_size", 13)
		stat_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
		center_box.add_child(stat_lbl)

		var sub_lbl = Label.new()
		sub_lbl.text = "Đã chiêu mộ: %d / 50 Danh Tướng (%d%% Bộ Sưu Tập)" % [gen_cnt, int(float(gen_cnt) / 50.0 * 100.0)]
		sub_lbl.add_theme_font_size_override("font_size", 11)
		sub_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		center_box.add_child(sub_lbl)

	hbox.add_child(center_box)

	var right_box = VBoxContainer.new()
	right_box.custom_minimum_size = Vector2(160, 0)
	right_box.add_theme_constant_override("separation", 2)

	var inspire_lbl = Label.new()
	if _leaderboard_current_tab == 0:
		inspire_lbl.text = "⚔️ Đấu Trận 2v2 Để Leo Top!"
	else:
		inspire_lbl.text = "⛩️ Chiêu Mộ Tướng Tại Thần Điện!"
	inspire_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	inspire_lbl.add_theme_font_size_override("font_size", 11)
	inspire_lbl.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY)
	right_box.add_child(inspire_lbl)

	hbox.add_child(right_box)

	panel.add_child(hbox)
	return panel

func _get_military_info_for_points(pts: int) -> Dictionary:
	if AuthManager:
		for i in range(AuthManager.MILITARY_TIERS.size() - 1, -1, -1):
			if pts >= AuthManager.MILITARY_TIERS[i]["min"]:
				var t = AuthManager.MILITARY_TIERS[i].duplicate()
				var next_min = AuthManager.MILITARY_TIERS[min(i + 1, AuthManager.MILITARY_TIERS.size() - 1)]["min"] if i < AuthManager.MILITARY_TIERS.size() - 1 else t["max"]
				t["points"] = pts
				t["next_min"] = next_min
				return t
	return {"tier": 1, "name": "Tân Binh", "badge": "🔰", "points": pts, "next_min": 100}

func _prepare_leaderboard_players(fetched_players: Array) -> Array:
	var list: Array = []
	var seen_keys = {}

	# 1. First, insert all real fetched players from Appwrite
	for p in fetched_players:
		if not (p is Dictionary):
			continue
		var uid = str(p.get("user_id", ""))
		var email = str(p.get("email", "")).to_lower()
		var name = str(p.get("name", ""))
		var key = uid if not uid.is_empty() else (email if not email.is_empty() else name)
		if key.is_empty() or seen_keys.has(key):
			continue
		seen_keys[key] = true
		list.append(p)

	# 2. Ensure current local user is present and has latest live stats
	if AuthManager:
		var my_data = AuthManager.get_leaderboard_player_data()
		var my_uid = str(my_data.get("user_id", ""))
		var my_email = str(my_data.get("email", "")).to_lower()
		var my_key = my_uid if not my_uid.is_empty() else (my_email if not my_email.is_empty() else str(my_data.get("name", "")))
		var found_my_entry = false
		for i in range(list.size()):
			var p = list[i]
			var p_uid = str(p.get("user_id", ""))
			var p_email = str(p.get("email", "")).to_lower()
			if (not my_uid.is_empty() and p_uid == my_uid) or (not my_email.is_empty() and p_email == my_email):
				list[i] = my_data
				found_my_entry = true
				break
		if not found_my_entry and not my_key.is_empty():
			list.append(my_data)
			seen_keys[my_key] = true

	return list

func _sort_leaderboard_players(players: Array, tab: int) -> void:
	if tab == 0:
		# ⚔️ XẾP HẠNG 2v2:
		# 1. rank_index DESC (Tier 11 Hoàng Đế -> 0 Dân Binh)
		# 2. rank_stars DESC
		# 3. rank_acc DESC
		# 4. wins DESC
		# 5. rank_points DESC
		players.sort_custom(func(a, b):
			var r_a = int(a.get("rank_index", 0))
			var r_b = int(b.get("rank_index", 0))
			if r_a != r_b: return r_a > r_b
			var s_a = int(a.get("rank_stars", 0))
			var s_b = int(b.get("rank_stars", 0))
			if s_a != s_b: return s_a > s_b
			var acc_a = int(a.get("rank_acc", 0))
			var acc_b = int(b.get("rank_acc", 0))
			if acc_a != acc_b: return acc_a > acc_b
			var w_a = int(a.get("wins", 0))
			var w_b = int(b.get("wins", 0))
			if w_a != w_b: return w_a > w_b
			return int(a.get("rank_points", 0)) > int(b.get("rank_points", 0))
		)
	else:
		# 🎖️ QUÂN HÀM HOÀNG TRIỀU:
		# 1. military_points DESC (5đ/tướng)
		# 2. generals_count DESC
		# 3. level DESC
		# 4. exp DESC
		players.sort_custom(func(a, b):
			var m_a = int(a.get("military_points", 0))
			var m_b = int(b.get("military_points", 0))
			if m_a != m_b: return m_a > m_b
			var g_a = int(a.get("generals_count", 0))
			var g_b = int(b.get("generals_count", 0))
			if g_a != g_b: return g_a > g_b
			var l_a = int(a.get("level", 0))
			var l_b = int(b.get("level", 0))
			if l_a != l_b: return l_a > l_b
			return int(a.get("exp", 0)) > int(b.get("exp", 0))
		)



func _append_season_reward_chips(parent: Control, rewards_db, reward: Dictionary) -> void:
	if bool(reward.get("back", false)):
		parent.add_child(rewards_db.make_reward_chip("season_back", "Lưng bài Chiếu Chỉ", 26, Color("#ffe39a"), 14))
	elif bool(reward.get("skin", false)):
		parent.add_child(rewards_db.make_reward_chip("season_kim_diem", "Kim Diễm", 30, Color("#ffe39a"), 14))
		parent.add_child(preload("res://scripts/ui/title_badge.gd").new("season_title"))
	elif reward.has("silver"):
		parent.add_child(rewards_db.make_reward_chip("silver", "%s Bạc" % _format_number(int(reward.silver)), 22, Color("#ffe39a"), 14))
	elif reward.has("hero_tickets"):
		parent.add_child(rewards_db.make_reward_chip("hero_ticket", "%d Vé Quay Tướng" % int(reward.hero_tickets), 22, Color("#9ee8ff"), 14))
	elif reward.has("skin_tickets"):
		parent.add_child(rewards_db.make_reward_chip("skin_ticket", "%d Vé Skin Hoàng Gia" % int(reward.skin_tickets), 22, Color("#ffd1f7"), 14))
	elif reward.has("shards"):
		parent.add_child(rewards_db.make_reward_chip("shard_box", "%d Mảnh Tướng Tự Chọn" % int(reward.shards), 22, Color("#b9f2d8"), 14))
	elif reward.get("materials") is Dictionary:
		for mat in reward.materials:
			var label: String = str(rewards_db.MATERIALS.get(mat, [mat])[0])
			parent.add_child(rewards_db.make_reward_chip(str(mat), "%d %s" % [int(reward.materials[mat]), label], 22, Color("#e8d9bc"), 14))
	else:
		parent.add_child(_collection_label(str(reward.get("label", "")), 14, Color("#e5d7ba")))

func _open_expedition(boss := "") -> void:
	var db = AuthManager.Boss
	if not db.BOSSES.has(boss): boss = db.active()
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation",10)
	var pick := OptionButton.new()
	var ids: Array = db.BOSSES.keys()
	for id in ids: pick.add_item(str(db.BOSSES[id][0]) + (" · Tuần này" if id == db.active() else ""))
	pick.select(ids.find(boss))
	pick.item_selected.connect(func(i): _open_expedition(ids[i]))
	box.add_child(pick)
	var info := _collection_label("%d máu · %s" % [db.BOSSES[boss][1],db.BOSSES[boss][2]],18,Color("#ffdfa1"))
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	box.add_child(info)
	var actions := HBoxContainer.new()
	box.add_child(actions)
	_progress_button(actions,"Tìm đồng minh · " + str(db.BOSSES[db.active()][0]),_start_2v2_matchmaking.bind("boss_coop")).size_flags_horizontal = SIZE_EXPAND_FILL
	box.add_child(_collection_label("Thánh Vật   %d/2     ·     %d điểm Công Boss" % [AuthManager.boss_loadout.size(),AuthManager.boss_points],17,Color.WHITE))
	if AuthManager.boss_loadout.size() == 2:
		box.add_child(_collection_label("Bỏ chọn một Thánh Vật để đổi.",15,Color("#dbc69f")))
	for id in db.RELICS:
		var row: Array = db.RELICS[id]
		var picked := AuthManager.boss_loadout.has(id)
		var unlocked := AuthManager.boss_points >= int(row[1])
		var btn := _progress_button(box,("%s  " % ("✓" if picked else "+")) + str(row[0]) + (" · %d điểm" % row[1] if not unlocked else " · " + str(row[2])),func():
			if AuthManager.boss_loadout.has(id): AuthManager.boss_loadout.erase(id)
			elif AuthManager.boss_loadout.size() < 2: AuthManager.boss_loadout.append(id)
			AuthManager.save_session()
			AuthManager.save_profile_to_appwrite()
			_open_expedition(boss)
		,unlocked and (picked or AuthManager.boss_loadout.size()<2))
		btn.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_progress_button(box,"Bảng Công Boss",_guild_refresh.bind({"action":"ranking"}))
	_progress_button(box,"Quân Đoàn",_guild_refresh)
	_show_modal("HỘ QUỐC CÔNG BOSS",box)

func _guild_refresh(input := {"action":"view"}, discover := true) -> void:
	var waiting := VBoxContainer.new()
	_home_label(waiting, "Đang tải Quân Đoàn…", 18)
	_show_modal("QUÂN ĐOÀN", waiting, Vector2(840, 570))
	var seq := _modal_open_seq
	var data := await AuthManager.expedition_action(input)
	if seq != _modal_open_seq or not modal_overlay.visible: return
	if discover and data.has("guild") and data.guild == null:
		_open_guild_directory(true)
	else:
		_show_guild_data(data)

func _open_guild_directory(can_join: bool, pages: Array[String] = [""]) -> void:
	var waiting := VBoxContainer.new()
	_home_label(waiting, "Đang tải danh sách quân đoàn…", 18)
	_show_modal("QUÂN ĐOÀN", waiting, Vector2(840, 570))
	var seq := _modal_open_seq
	var data := await AuthManager.expedition_action({"action":"directory", "cursor":pages.back()})
	if seq == _modal_open_seq and modal_overlay.visible:
		_show_guild_directory(data, can_join, pages)

func _show_guild_directory(data: Dictionary, can_join: bool, pages: Array[String] = [""]) -> void:
	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 8)
	margin.add_theme_constant_override("margin_right", 8)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 8)
	margin.add_child(box)

	var header := HBoxContainer.new()
	box.add_child(header)
	var heading := _home_label(header, "Danh sách quân đoàn", 19, Color("#ffdc92"))
	heading.size_flags_horizontal = SIZE_EXPAND_FILL
	heading.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var back := _home_button(header, "Lập đoàn / Nhập thẻ" if can_join else "Quân đoàn của tôi",
		_guild_refresh.bind({"action":"view"}, false))
	back.custom_minimum_size.y = 44
	UIScaleManager.scale_node_font(back, 14)

	if not data.get("guilds") is Array:
		var error := _home_label(box, str(data.get("error", "Chưa tải được danh sách quân đoàn.")), 16, Color("#ffb397"))
		error.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		_home_button(box, "Tải lại danh sách", _open_guild_directory.bind(can_join, pages)).custom_minimum_size.y = 44
	else:
		var guilds: Array = data.guilds
		if guilds.is_empty():
			_home_label(box, "Chưa có quân đoàn nào." if pages.size() == 1 else "Trang này không còn quân đoàn.", 16)
		for guild in guilds:
			if not guild is Dictionary or not guild.get("id") is String:
				continue
			var member_count = guild.get("memberCount")
			var member_limit = guild.get("capacity")
			if not (member_count is int or member_count is float) or not (member_limit is int or member_limit is float):
				continue
			var count := int(member_count)
			var capacity := int(member_limit)
			if count < 0 or capacity <= 0:
				continue
			var full := count >= capacity
			var card := _make_row_card(Color("#536953"), Color("#142c31"), 8)
			box.add_child(card)
			var row := HBoxContainer.new()
			card.add_child(row)
			var details := VBoxContainer.new()
			details.size_flags_horizontal = SIZE_EXPAND_FILL
			row.add_child(details)
			var caption := _home_label(details, "[%s] %s" % [guild.get("tag", ""), guild.get("name", "")], 16, Color("#f3dfad"))
			caption.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			_home_label(details, "%d/%d thành viên" % [count, capacity], 14, Color("#adcec1"))
			if can_join:
				var join := _home_button(row, "Đã đầy" if full else "Gia nhập",
					_guild_refresh.bind({"action":"join", "guild":guild.id}), not full)
				join.custom_minimum_size = Vector2(92, 44)
				join.size_flags_vertical = SIZE_SHRINK_CENTER
				join.disabled = full
				UIScaleManager.scale_node_font(join, 14)

	var next_cursor := str(data.get("nextCursor", ""))
	if pages.size() > 1 or (not next_cursor.is_empty() and not pages.has(next_cursor)):
		var navigation := HBoxContainer.new()
		box.add_child(navigation)
		if pages.size() > 1:
			_home_button(navigation, "Trang trước", _open_guild_directory.bind(can_join, pages.slice(0, -1))).custom_minimum_size.y = 44
		if not next_cursor.is_empty() and not pages.has(next_cursor):
			var next_pages := pages.duplicate()
			next_pages.append(next_cursor)
			_home_button(navigation, "Trang sau", _open_guild_directory.bind(can_join, next_pages)).custom_minimum_size.y = 44
	_show_modal("QUÂN ĐOÀN", margin, Vector2(840, 570))
	modal_scroll.scroll_vertical = 0

func _show_guild_data(data: Dictionary) -> void:
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation",10)
	var guild = data.get("guild")
	if data.has("error"):
		box.add_child(_collection_label(str(data.error),18,Color("#ffb397")))
		_progress_button(box,"Xem lại Quân Đoàn",_guild_refresh)
	elif data.has("ranking"):
		box.add_child(_collection_label("Bảng Công Boss",22,Color("#ffdc92")))
		if data.ranking.is_empty(): box.add_child(_collection_label("Chưa có chiến công.",16,Color.WHITE))
		for i in data.ranking.size():
			box.add_child(_collection_label("%d.  %s   ·   %d điểm" % [i+1,data.ranking[i].name,data.ranking[i].points],17,Color.WHITE))
	elif not guild is Dictionary:
		_progress_button(box, "Danh sách quân đoàn", _open_guild_directory.bind(true))
		var name_input := LineEdit.new()
		name_input.placeholder_text = "Tên quân đoàn"
		name_input.max_length = 40
		box.add_child(name_input)
		var tag_input := LineEdit.new()
		tag_input.placeholder_text = "Thẻ quân đoàn · 3–4 chữ hoặc số"
		tag_input.max_length = 4
		box.add_child(tag_input)
		_progress_button(box,"Lập quân đoàn",func(): _guild_refresh({"action":"create","name":name_input.text,"tag":tag_input.text}))
		_progress_button(box,"Gia nhập theo thẻ",func(): _guild_refresh({"action":"join","guild":"g_"+tag_input.text.strip_edges().to_upper()}))
	else:
		box.add_child(_collection_label("[%s] %s   ·   %d điểm tuần" % [guild.tag,guild.name,guild.points],21,Color("#ffdc92")))
		if guild.has("capacity"):
			_home_label(box, "%d/%d thành viên" % [int(guild.memberCount), int(guild.capacity)], 16, Color("#adcec1"))
		_progress_button(box, "Danh sách quân đoàn", _open_guild_directory.bind(false))
		box.add_child(_collection_label("Cống hiến của bạn · %d" % data.points,16,Color.WHITE))
		for tier in [1000,3000,6000,10000]:
			var claimed := (data.claimed as Array).has(float(tier)) or (data.claimed as Array).has(tier)
			_progress_button(box,"%d điểm · %d Bạc%s" % [tier,tier/2," · Đã nhận" if claimed else ""],_guild_refresh.bind({"action":"chest","tier":tier}),not claimed and data.points>0 and guild.points>=tier)
		var heroes := OptionButton.new()
		for hero in HeroDatabase.get_all_heroes(): heroes.add_item(str(hero.name),int(hero.id))
		box.add_child(heroes)
		if int(data.asked) > 0:
			heroes.select(heroes.get_item_index(int(data.asked)))
			heroes.disabled = true
			box.add_child(_collection_label("Đã nhận %d/5 mảnh hôm nay" % int(data.received),17,Color("#ffdc92")))
		else:
			_progress_button(box,"Xin 5 mảnh tướng hôm nay",func(): _guild_refresh({"action":"request","hero":heroes.get_selected_id()}))
		for member in data.members:
			var title := "%s%s · %d cống hiến" % [member.name," · Đoàn trưởng" if member.role=="LEADER" else "",member.points]
			box.add_child(_collection_label(title,16,Color.WHITE))
			if int(member.hero)>0 and int(member.received)<5:
				var hero: Dictionary = HeroDatabase.get_hero(int(member.hero))
				_progress_button(box,"Tặng 1 mảnh %s · %d/5" % [hero.get("name",""),member.received],_guild_refresh.bind({"action":"donate","to":member.id,"hero":member.hero}),member.id!=AuthManager.current_user_id and AuthManager.get_hero_shards(int(member.hero))>0)
		_progress_button(box,"Rời quân đoàn",func():
			var confirm := ConfirmationDialog.new()
			confirm.dialog_text = "Rời quân đoàn %s?" % guild.name
			add_child(confirm)
			confirm.confirmed.connect(func(): confirm.queue_free(); _guild_refresh({"action":"leave"}))
			confirm.canceled.connect(confirm.queue_free)
			confirm.popup_centered()
		)
	_progress_button(box,"Hộ Quốc Công Boss",_open_expedition)
	for label in box.find_children("*","Label",true,false): label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	for button in box.find_children("*","Button",true,false): button.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_show_modal("QUÂN ĐOÀN", box, Vector2(840, 570))
	modal_scroll.scroll_vertical = 0

func _home_style(background: Color, border: Color, radius: int = 8) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = background
	style.border_color = border
	style.set_border_width_all(1)
	style.set_corner_radius_all(radius)
	return style

func _home_label(parent: Node, text: String, font_size: int, color: Color = Color("#f1e8d8")) -> Label:
	var label := Label.new()
	label.text = text
	label.mouse_filter = MOUSE_FILTER_IGNORE
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", color)
	parent.add_child(label)
	return label

func _home_button(parent: Node, text: String, callback: Callable, primary: bool = false) -> Button:
	var button := Button.new()
	button.text = text
	button.custom_minimum_size.y = 42
	button.mouse_default_cursor_shape = CURSOR_POINTING_HAND
	button.add_theme_font_size_override("font_size", 17)
	button.add_theme_color_override("font_color", Color("#fff2da"))
	button.add_theme_stylebox_override("normal", _home_style(Color("#943b2d") if primary else Color("#122a2ce8"), Color("#b98e59") if primary else Color("#6d726565")))
	button.add_theme_stylebox_override("hover", _home_style(Color("#ae4b36") if primary else Color("#284449"), Color("#ddbb81")))
	button.add_theme_stylebox_override("pressed", _home_style(Color("#6a2c26") if primary else Color("#0b1c20"), Color("#ddbb81")))
	button.add_theme_stylebox_override("focus", _home_style(Color.TRANSPARENT, Color("#f5d395")))
	button.pressed.connect(callback)
	parent.add_child(button)
	return button

func _open_season(section := "season", focus_tier := 0) -> void:
	AuthManager.ensure_season_data()
	if is_instance_valid(modal_scroll): modal_scroll.scroll_vertical = 0
	var data: Dictionary = AuthManager.season_pass_data
	var level := AuthManager.season_level()
	var db = AuthManager.Season
	var rdb = AuthManager.Rewards
	var box := VBoxContainer.new()
	box.size_flags_horizontal = SIZE_EXPAND_FILL
	box.size_flags_vertical = SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 6)
	var layout := box
	var compact := size.y < 500
	var rewards_scroll: ScrollContainer
	var reward_focus := 0
	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 6)
	for entry in [["season","Chiếu Chỉ","season_back"], ["weekly","Nhiệm vụ tuần","nav_quests"], ["brawl","Loạn Đấu","icon_duel"]]:
		var tab := _home_button(tabs, entry[1], _open_season.bind(entry[0]))
		tab.custom_minimum_size.y = 44
		UIScaleManager.scale_node_font(tab, 13 if size.x < 700 else 15)
		tab.icon = rdb.item_texture(entry[2])
		tab.expand_icon = true
		tab.add_theme_constant_override("icon_max_width", 22)
		if section == entry[0]:
			tab.add_theme_stylebox_override("normal", _home_style(Color("#355b52"), Color("#e4bd72"), 7))
			tab.add_theme_stylebox_override("hover", _home_style(Color("#416e61"), Color("#f2d28e"), 7))
			tab.add_theme_color_override("font_color", Color("#fff0c4"))
			tab.add_theme_color_override("font_hover_color", Color("#fff6dc"))
		else:
			tab.add_theme_stylebox_override("normal", _home_style(Color("#102d2d"), Color("#31504c"), 7))
			tab.add_theme_stylebox_override("hover", _home_style(Color("#244640"), Color("#8db99c"), 7))
		tab.size_flags_horizontal = SIZE_EXPAND_FILL
	box.add_child(tabs)
	if section != "season":
		var detail_scroll := ScrollContainer.new()
		detail_scroll.size_flags_vertical = SIZE_EXPAND_FILL
		detail_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		layout.add_child(detail_scroll)
		box = VBoxContainer.new()
		box.size_flags_horizontal = SIZE_EXPAND_FILL
		box.add_theme_constant_override("separation", 8)
		detail_scroll.add_child(box)
	if section == "season":
		var ready_count := 0
		for tier in range(1, level + 1):
			if not data.claimedTiers.has(tier):
				ready_count += 1
				if reward_focus == 0: reward_focus = tier
		var body := HBoxContainer.new()
		body.size_flags_vertical = SIZE_EXPAND_FILL
		body.add_theme_constant_override("separation", 5 if compact else 10)
		box.add_child(body)
		var showcase := _make_row_card(Color("#b69861"), Color("#182e30"), 6 if compact else 14)
		showcase.name = "SeasonShowcase"
		var showcase_style := showcase.get_theme_stylebox("panel") as StyleBoxFlat
		if showcase_style:
			showcase_style.set_border_width_all(2)
			showcase_style.shadow_color = Color(0.0, 0.0, 0.0, 0.34)
			showcase_style.shadow_size = 8
			showcase_style.shadow_offset = Vector2(0, 3)
		showcase.size_flags_horizontal = 0
		# Keep the cosmetic teaser readable without letting it steal the reward track.
		showcase.custom_minimum_size.x = clampf(size.x * 0.19, 136 if compact else 150, 220)
		body.add_child(showcase)
		var feature := VBoxContainer.new()
		feature.add_theme_constant_override("separation", 1 if compact else 3)
		showcase.add_child(feature)
		var showcase_kicker := _home_label(feature, "QUÀ MỐC 40" if compact else "MỐC 40 · NGOẠI TRANG ĐỘC QUYỀN", 9 if compact else 11, Color("#b9d2c4"))
		showcase_kicker.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		showcase_kicker.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var showcase_title := _home_label(feature, "KIM DIỄM", 19 if compact else 27, Color("#f1d598"))
		showcase_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		if not compact:
			var showcase_status := _home_label(feature, "Kèm danh hiệu Thiên Hạ Quy Tâm", 12, Color("#e6c87f"))
			showcase_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			showcase_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var art_stage := Control.new()
		art_stage.name = "SeasonHeroStage"
		art_stage.custom_minimum_size = Vector2(80 if compact else 0, 82 if compact else 174)
		art_stage.size_flags_horizontal = SIZE_EXPAND_FILL
		feature.add_child(art_stage)
		var card_back := TextureRect.new()
		card_back.texture = preload("res://assets/ui/card_back_chieu_chi.png")
		card_back.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		card_back.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		card_back.size = Vector2(45 if compact else 88, 65 if compact else 142)
		card_back.set_anchors_preset(Control.PRESET_CENTER)
		card_back.position = -card_back.size * 0.5
		card_back.modulate = Color(0.68, 0.78, 0.72, 0.62)
		card_back.mouse_filter = Control.MOUSE_FILTER_IGNORE
		art_stage.add_child(card_back)
		var art := TextureRect.new()
		art.texture = HeroDatabase.get_skin_texture(47, "season_kim_diem")
		art.name = "SeasonHeroArt"
		art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		art.size = Vector2(95 if compact else 168, 82 if compact else 174)
		art.set_anchors_preset(Control.PRESET_CENTER)
		art.position = -art.size * 0.5
		art.tooltip_text = "Kim Diễm · phần thưởng mốc 40"
		art.mouse_filter = Control.MOUSE_FILTER_IGNORE
		art_stage.add_child(art)
		var collection_text := "Chọn tướng" if AuthManager.pending_season_shards > 0 else "Xem quà mùa"
		var collection := _home_button(feature, collection_text, _open_season_collection)
		collection.name = "SeasonCollection"
		collection.tooltip_text = "Còn %d mảnh tướng tự chọn" % AuthManager.pending_season_shards if AuthManager.pending_season_shards > 0 else "Xem ngoại trang và danh hiệu mùa"
		collection.custom_minimum_size.y = 44
		UIScaleManager.scale_node_font(collection, 12 if compact else 14)
		var track := VBoxContainer.new()
		track.size_flags_horizontal = SIZE_EXPAND_FILL
		track.add_theme_constant_override("separation", 6)
		body.add_child(track)
		var banner := HBoxContainer.new()
		banner.add_theme_constant_override("separation", 8)
		track.add_child(banner)
		var b_col := VBoxContainer.new()
		b_col.size_flags_horizontal = SIZE_EXPAND_FILL
		b_col.add_theme_constant_override("separation", 3)
		banner.add_child(b_col)
		var headline := _home_label(b_col, "Mùa %d · Cấp %d/40" % [int(data.seasonId), level], 14 if compact else 19, Color("#efd69c"))
		headline.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		headline.tooltip_text = "Mùa %d · %d / 4.000 điểm" % [data.seasonId, int(data.seasonXp)]
		var progress_text := "%d / 4.000 điểm · Còn %d ngày" % [int(data.seasonXp), db.days_left()]
		if level == 40: progress_text = "Đã chinh phục 40 mốc · Còn %d ngày" % db.days_left()
		var progress_label := _home_label(b_col, progress_text, 12, Color("#b8d4ca"))
		progress_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		progress_label.tooltip_text = progress_text
		var season_progress := ProgressBar.new()
		season_progress.show_percentage = false
		season_progress.max_value = 4000
		season_progress.value = int(data.seasonXp)
		season_progress.custom_minimum_size.y = 6
		season_progress.add_theme_stylebox_override("background", _home_style(Color("#102422"), Color("#466256"), 3))
		season_progress.add_theme_stylebox_override("fill", _home_style(Color("#cfac65"), Color("#cfac65"), 3))
		b_col.add_child(season_progress)
		var next_reward := str(db.tier_reward(level + 1).get("label", "")) if level < 40 else "Toàn bộ phần thưởng đã mở"
		if not compact:
			var next_label := _home_label(track, "TIẾP THEO · Cấp %d: %s" % [level + 1, next_reward] if level < 40 else "HOÀN THÀNH · 40/40 mốc", 13, Color("#f1d598"))
			next_label.name = "SeasonNextReward"
			next_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
			next_label.tooltip_text = next_reward
			next_label.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.7))
			next_label.add_theme_constant_override("shadow_offset_y", 1)
		var action_text := "Loạn Đấu tuần" if level == 40 else "Đấu 2v2"
		var claim_all := _home_button(banner, "Nhận %d quà" % ready_count if ready_count > 0 else action_text, func():
			if ready_count == 0:
				if level == 40:
					_open_season("brawl")
				else:
					_on_quest_ranked_pressed()
				return
			for tier in range(1, level + 1):
				if not AuthManager.season_pass_data.claimedTiers.has(tier): AuthManager.claim_season_tier(tier)
			_open_season("season")
		, ready_count > 0)
		claim_all.name = "SeasonClaimAll"
		claim_all.custom_minimum_size = Vector2(104 if compact else 132, 44)
		if ready_count > 0:
			claim_all.tooltip_text = "Nhận tất cả phần thưởng đã mở"
		UIScaleManager.scale_node_font(claim_all, 12 if compact else 15)
		rewards_scroll = ScrollContainer.new()
		rewards_scroll.name = "SeasonRewardsScroll"
		rewards_scroll.size_flags_vertical = SIZE_EXPAND_FILL
		rewards_scroll.size_flags_horizontal = SIZE_EXPAND_FILL
		rewards_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		rewards_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
		rewards_scroll.follow_focus = true
		var rewards_row := HBoxContainer.new()
		rewards_row.name = "SeasonRewardsRow"
		rewards_row.size_flags_vertical = SIZE_EXPAND_FILL
		rewards_row.add_theme_constant_override("separation", 8)
		rewards_scroll.add_child(rewards_row)
		track.add_child(rewards_scroll)
		for tier in range(1, 41):
			var claimed: bool = data.claimedTiers.has(tier)
			var ready: bool = not claimed and tier <= level
			var reward: Dictionary = db.tier_reward(tier)
			var featured := tier in [20, 40]
			var is_current := tier == level and level > 0
			var is_next := tier == level + 1 and level < 40
			var border_c := Color("#ffe39a") if is_next else (Color("#dfb76d") if ready or is_current or featured else (Color("#75b99b") if claimed else Color("#354b48")))
			var card_bg := Color("#49351e") if is_next else (Color("#3b3020") if ready else (Color("#252b27") if featured or is_current else Color("#142a2b")))
			var card := _make_row_card(border_c, card_bg, 6 if compact else 12)
			card.name = "SeasonReward%d" % tier
			card.set_meta("season_current", is_current)
			card.set_meta("season_next", is_next)
			var card_style := card.get_theme_stylebox("panel") as StyleBoxFlat
			if card_style and (is_current or is_next or featured):
				card_style.set_border_width_all(2 if is_next or featured else 1)
			card.size_flags_horizontal = SIZE_SHRINK_BEGIN
			card.size_flags_vertical = SIZE_SHRINK_BEGIN
			card.custom_minimum_size = Vector2(132 if compact else (176 if featured else 162), 148 if compact else 210)
			var column := VBoxContainer.new()
			column.add_theme_constant_override("separation", 1 if compact else 8)
			card.add_child(column)
			var tier_caption := "MỐC %02d" % tier if featured else ("CẤP %02d · HIỆN TẠI" % tier if is_current else ("MỞ TIẾP · %02d" % tier if is_next else "CẤP %02d" % tier))
			var tier_lbl := _collection_label(tier_caption, 10 if compact else 12, Color("#fff0bf") if is_current or is_next else (Color("#ffe39a") if ready else (Color("#9de8cb") if claimed else (Color("#e7c98d") if featured else Color("#b8c9c5")))))
			tier_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			column.add_child(tier_lbl)
			var icon_id := "season_back" if reward.get("back", false) else ("season_kim_diem" if reward.get("skin", false) else ("silver" if reward.has("silver") else ("hero_ticket" if reward.has("hero_tickets") else ("skin_ticket" if reward.has("skin_tickets") else ("shard_box" if reward.has("shards") else str(reward.get("materials", {}).keys()[0]))))))
			var icon_size := 34 if compact else 76
			var icon := rdb.make_item_icon(icon_id, icon_size)
			if icon:
				icon.size_flags_horizontal = SIZE_SHRINK_CENTER
				icon.size_flags_vertical = SIZE_SHRINK_CENTER
				column.add_child(icon)
			var caption := str(reward.get("label", ""))
			if tier == 40: caption = "Kim Diễm\n+ Danh hiệu"
			elif reward.has("shards"): caption = "5 Mảnh tướng\nTự chọn"
			elif tier % 10 == 7: caption = "3 Gỗ Lim\n3 Trầm Hương"
			var reward_lbl := _home_label(column, caption, 12 if compact else 14, Color("#ffe2a6") if ready else Color("#e0e5db"))
			reward_lbl.tooltip_text = str(reward.get("label", ""))
			reward_lbl.add_theme_constant_override("line_spacing", 0)
			reward_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			reward_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			reward_lbl.custom_minimum_size.y = 34 if compact else 46
			reward_lbl.size_flags_vertical = SIZE_EXPAND_FILL
			reward_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			var button := _home_button(column, "Đã nhận ✓" if claimed else ("Nhận quà" if ready else "%d điểm" % (tier * 100)), func():
				if AuthManager.claim_season_tier(tier): _open_season("season", tier)
			, ready)
			button.disabled = not ready
			button.add_theme_stylebox_override("disabled", _home_style(Color("#102422"), Color("#39554a") if claimed else Color("#354542")))
			button.add_theme_color_override("font_disabled_color", Color("#9dc4ad") if claimed else Color("#9aaea7"))
			button.tooltip_text = "Đã nhận phần thưởng" if claimed else ("Nhận phần thưởng cấp %d" % tier if ready else "Đạt tổng cộng %d điểm để mở mốc này" % (tier * 100))
			UIScaleManager.scale_node_font(button, 12 if compact else 14)
			button.name = "SeasonTier%d" % tier
			button.custom_minimum_size.y = 44
			rewards_row.add_child(card)
		if not compact:
			var footer := HBoxContainer.new()
			track.add_child(footer)
			_home_label(footer, "Kéo ngang để xem đủ 40 mốc", 12, Color("#a7bfb4")).size_flags_horizontal = SIZE_EXPAND_FILL
			var last := _home_button(footer, "Mốc 40 →", func(): rewards_scroll.ensure_control_visible(rewards_row.get_child(39)))
			UIScaleManager.scale_node_font(last, 13)
	elif section == "weekly":
		var weekly_hint := _home_label(box, "Tổng thưởng tuần · 1.000 điểm Chiếu Chỉ", 12, Color("#eed49d"))
		weekly_hint.tooltip_text = "Tuần bắt đầu %s" % AuthManager.weekly_quests_data.week
		for id in DailyQuestSystem.WEEKLY_QUEST_DEFS:
			var def: Dictionary = DailyQuestSystem.WEEKLY_QUEST_DEFS[id]
			var progress := int(AuthManager.weekly_quests_data.progress.get(id, 0))
			var target := int(def.target)
			var claimed: bool = AuthManager.weekly_quests_data.claimed.has(id)
			var ready: bool = not claimed and progress >= target
			var q_card := _make_row_card(Color("#d8af56") if ready else Color("#3f6259"), Color("#142a2b"), 5 if compact else 8)
			q_card.name = "WeeklyQuest_%s" % id
			var row := HBoxContainer.new()
			row.add_theme_constant_override("separation", 8 if compact else 12)
			q_card.add_child(row)
			var q_icon := rdb.make_item_icon(rdb.quest_icon_id(id), 26 if compact else 32)
			if q_icon:
				q_icon.size_flags_vertical = SIZE_SHRINK_CENTER
				row.add_child(q_icon)
			var col := VBoxContainer.new()
			col.size_flags_horizontal = SIZE_EXPAND_FILL
			col.size_flags_vertical = SIZE_SHRINK_CENTER
			col.add_theme_constant_override("separation", 1)
			var title_row := HBoxContainer.new()
			col.add_child(title_row)
			var quest_name := _home_label(title_row, str(def.name), 14, Color("#e6d8be"))
			quest_name.size_flags_horizontal = SIZE_EXPAND_FILL
			quest_name.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			var xp := _home_label(title_row, "+%d điểm" % int(def.xp), 12, Color("#efd19a"))
			xp.tooltip_text = "Hoàn thành rồi nhấn Nhận để cộng điểm Chiếu Chỉ."
			var p_row := HBoxContainer.new()
			p_row.add_theme_constant_override("separation", 8)
			var bar := _build_shard_progress_bar(progress, target, 4, false)
			bar.size_flags_vertical = SIZE_SHRINK_CENTER
			bar.size_flags_horizontal = SIZE_EXPAND_FILL
			p_row.add_child(bar)
			p_row.add_child(_collection_label("%d/%d" % [progress, target], 13, Color("#9fe8be") if progress >= target else Color("#b6c0cf")))
			col.add_child(p_row)
			row.add_child(col)
			var receive := _home_button(row, "Đã nhận ✓" if claimed else ("Nhận" if ready else "Đang làm"), func():
				if AuthManager.claim_weekly_quest(id): _open_season("weekly")
			, ready)
			receive.disabled = not ready
			receive.add_theme_stylebox_override("disabled", _home_style(Color("#102422"), Color("#39554a")))
			receive.add_theme_color_override("font_disabled_color", Color("#9dc4ad"))
			receive.custom_minimum_size = Vector2(90, 44)
			receive.size_flags_vertical = SIZE_SHRINK_CENTER
			UIScaleManager.scale_node_font(receive, 13)
			box.add_child(q_card)
		var play := _home_button(layout, "Đấu 2v2 · Tích điểm Chiếu Chỉ", _on_quest_ranked_pressed, true)
		play.name = "SeasonPlay"
		play.custom_minimum_size.y = 44
		UIScaleManager.scale_node_font(play, 14)
	else:
		var active: String = db.weekly_mutator()
		var vis: Dictionary = rdb.mutator_visuals(active)
		var rule_card := _make_row_card(Color("#b69861"), Color("#182e30"), 5 if compact else 10)
		var rule_body := VBoxContainer.new()
		rule_card.add_child(rule_body)
		var rule_row := HBoxContainer.new()
		rule_row.add_theme_constant_override("separation", 8 if compact else 14)
		rule_body.add_child(rule_row)
		var art_col := HBoxContainer.new()
		art_col.add_theme_constant_override("separation", 4 if compact else 6)
		art_col.size_flags_vertical = SIZE_SHRINK_CENTER
		for cid in vis.get("cards", []):
			var c_frame := _make_row_card(Color("#8b7040"), Color(0.06, 0.05, 0.10, 0.96), 2 if compact else 4)
			c_frame.size_flags_horizontal = 0
			var c_img := rdb.make_item_icon(str(cid), 46)
			if c_img:
				c_img.custom_minimum_size = Vector2(26, 34) if compact else Vector2(44, 56)
				c_frame.add_child(c_img)
			art_col.add_child(c_frame)
		rule_row.add_child(art_col)
		var rule_name := _home_label(rule_row, str(db.MUTATORS[active][0]), 16 if compact else 19, Color("#ffe39a"))
		rule_name.size_flags_horizontal = SIZE_EXPAND_FILL
		rule_name.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		var rule_details := VBoxContainer.new()
		rule_details.name = "BrawlRuleDetails"
		rule_details.add_theme_constant_override("separation", 4)
		rule_details.visible = not compact
		if compact:
			var rule_toggle := _home_button(rule_row, "Xem luật", func():
				rule_details.visible = not rule_details.visible
			)
			rule_toggle.name = "BrawlRuleToggle"
			rule_toggle.toggle_mode = true
			rule_toggle.toggled.connect(func(open: bool): rule_toggle.text = "Thu gọn" if open else "Xem luật")
			rule_toggle.custom_minimum_size = Vector2(88, 44)
			UIScaleManager.scale_node_font(rule_toggle, 13)
		rule_body.add_child(rule_details)
		var chip_flow := HFlowContainer.new()
		chip_flow.add_theme_constant_override("h_separation", 12)
		chip_flow.add_theme_constant_override("v_separation", 4)
		for chip_pair in vis.get("chips", []):
			chip_flow.add_child(rdb.make_reward_chip(str(chip_pair[0]), str(chip_pair[1]), 20, Color("#bde8da"), 13))
		rule_details.add_child(chip_flow)
		var rule_desc := _collection_label(str(db.MUTATORS[active][1]), 12, Color("#cfc6b2"))
		rule_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		rule_details.add_child(rule_desc)
		box.add_child(rule_card)

		var wins := int(AuthManager.weekly_brawl_progress.wins)
		var win_row := HBoxContainer.new()
		win_row.add_theme_constant_override("separation", 8)
		win_row.add_child(rdb.make_reward_chip("badge_faction", "Tuần này thắng %d/5 trận" % wins, 18, Color("#b7dfd2"), 13))
		var win_bar := _build_shard_progress_bar(wins, 5, 5, false)
		win_bar.size_flags_vertical = SIZE_SHRINK_CENTER
		win_bar.size_flags_horizontal = SIZE_EXPAND_FILL
		win_row.add_child(win_bar)
		box.add_child(win_row)

		var milestone_items := {
			1: [["silver", "500 Bạc"], ["dong_do", "5 Đồng Đỏ"]],
			3: [["hero_ticket", "1 Vé Tướng"], ["go_lim", "3 Gỗ Lim"], ["tram_huong", "3 Trầm Hương"]],
			5: [["ngoc_ty", "1 Ngọc Tỷ"], ["shard_box", "5 Mảnh Tướng"]],
		}
		for target in [1,3,5]:
			var claimed: bool = AuthManager.weekly_brawl_progress.claimed.has(target)
			var ready: bool = not claimed and wins >= target
			var m_card := _make_row_card(Color("#d8af56") if ready else Color("#3f6259"), Color("#142a2b"), 5 if compact else 9)
			m_card.name = "BrawlMilestone%d" % target
			var row := HBoxContainer.new()
			row.add_theme_constant_override("separation", 10)
			m_card.add_child(row)
			row.add_child(rdb.make_reward_chip("rank_emperor" if target == 5 else "badge_faction", "%d trận thắng" % target, 24, Color("#ffe09b"), 14))
			var rewards_flow := HFlowContainer.new()
			rewards_flow.size_flags_horizontal = SIZE_EXPAND_FILL
			rewards_flow.add_theme_constant_override("h_separation", 12)
			for item_pair in milestone_items[target]:
				rewards_flow.add_child(rdb.make_reward_chip(str(item_pair[0]), str(item_pair[1]), 22, Color("#ead9bc"), 13))
			row.add_child(rewards_flow)
			var receive := _home_button(row, "Đã nhận ✓" if claimed else ("Nhận" if ready else "Còn %d thắng" % (target - wins)), func():
				if AuthManager.claim_brawl_milestone(target): _open_season("brawl")
			, ready)
			receive.disabled = not ready
			receive.add_theme_stylebox_override("disabled", _home_style(Color("#102422"), Color("#39554a")))
			receive.add_theme_color_override("font_disabled_color", Color("#9dc4ad"))
			receive.custom_minimum_size.y = 44
			receive.size_flags_vertical = SIZE_SHRINK_CENTER
			UIScaleManager.scale_node_font(receive, 13)
			box.add_child(m_card)
		var cta_row := HBoxContainer.new()
		cta_row.add_theme_constant_override("separation", 10)
		var find_btn := _home_button(cta_row, "Tìm trận Loạn Đấu", _start_2v2_matchmaking.bind("brawl_weekly"), true)
		find_btn.name = "SeasonPlay"
		find_btn.custom_minimum_size.y = 44
		UIScaleManager.scale_node_font(find_btn, 14)
		find_btn.icon = rdb.item_texture("icon_duel")
		find_btn.expand_icon = true
		find_btn.size_flags_horizontal = SIZE_EXPAND_FILL
		layout.add_child(cta_row)
	var margin := MarginContainer.new()
	margin.size_flags_vertical = SIZE_EXPAND_FILL
	for edge in ["left", "right", "top", "bottom"]: margin.add_theme_constant_override("margin_" + edge, 6)
	margin.add_child(layout)
	_show_modal("CHIẾU CHỈ THIÊN HẠ", margin, Vector2(1120, 500 if section == "season" else 570))
	if section == "season":
		if rewards_scroll:
			await get_tree().process_frame
			if is_instance_valid(rewards_scroll) and rewards_scroll.is_inside_tree():
				var target := clampi(focus_tier, 1, 40) if focus_tier > 0 else (reward_focus if reward_focus > 0 else mini(level + 1, 40))
				var card := rewards_scroll.get_child(0).get_child(maxi(0, target - 2)) as Control
				rewards_scroll.scroll_horizontal = roundi(card.position.x)

func _open_season_collection() -> void:
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	var hint := _home_label(box, "Mốc 20: Lưng bài Chiếu Chỉ · Mốc 40: Kim Diễm và danh hiệu Thiên Hạ Quy Tâm", 16, Color("#efd69c"))
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if AuthManager.pending_season_shards > 0:
		_home_label(box, "Còn %d mảnh tướng tự chọn" % AuthManager.pending_season_shards, 16)
		var row := HBoxContainer.new()
		box.add_child(row)
		var choice := OptionButton.new()
		choice.name = "SeasonShardChoice"
		for hero in HeroDatabase.get_all_heroes(): choice.add_item(hero.name, hero.id)
		choice.size_flags_horizontal = SIZE_EXPAND_FILL
		row.add_child(choice)
		var receive := _home_button(row, "Nhận %d mảnh" % mini(5, AuthManager.pending_season_shards), func():
			if AuthManager.claim_season_shards(choice.get_selected_id()): _open_season_collection()
		, true)
		receive.name = "SeasonShardClaim"
	var back_row := HBoxContainer.new()
	box.add_child(back_row)
	back_row.add_child(AuthManager.Rewards.make_item_icon("season_back", 66))
	var owns_back := AuthManager.season_cosmetics.has("season_back")
	var back := _home_button(back_row, ("Tháo lưng bài" if AuthManager.equipped_card_back == "season_back" else "Dùng lưng bài") if owns_back else "Lưng bài Chiếu Chỉ · Mở ở cấp 20", func():
		AuthManager.equip_season_back()
		_open_season_collection()
	)
	back.disabled = not owns_back
	back.size_flags_horizontal = SIZE_EXPAND_FILL
	var skin := _home_button(box, "Xem ngoại trang Kim Diễm" if AuthManager.season_cosmetics.has("season_kim_diem") else "Xem trước Kim Diễm · Mở ở cấp 40", func():
		_hide_modal_immediate()
		_show_fullscreen_heroes()
		_show_hero_detail_popup(HeroDatabase.get_hero(47), true, _fullscreen_heroes_panel, "skins", "season_kim_diem")
	)
	skin.name = "SeasonSkinPreview"
	skin.icon = AuthManager.Rewards.item_texture("season_kim_diem")
	skin.expand_icon = true
	skin.add_theme_constant_override("icon_max_width", 30)
	var wearing := AuthManager.current_title == "season_title"
	var title := _home_button(box, "Đang mang · Thiên Hạ Quy Tâm" if wearing else "Dùng danh hiệu Thiên Hạ Quy Tâm", func():
		AuthManager.equip_title("season_title")
		_open_season_collection()
	)
	title.disabled = wearing or not AuthManager.season_cosmetics.has("season_title")
	_home_button(box, "Về Chiếu Chỉ", _open_season)
	for button in box.find_children("*", "Button", true, false): button.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_show_modal("QUÀ MÙA CHIẾU CHỈ", box, Vector2(620, 510))

func _open_quests_modal() -> void:
	if DailyQuestSystem and DailyQuestSystem.has_method("ensure_today_quests"):
		DailyQuestSystem.ensure_today_quests()
	_show_modal("QUÂN LỆNH TRIỀU ĐÌNH", _build_quests_content())

func _on_quest_ranked_pressed() -> void:
	if NetworkClient.has_active_match():
		_check_active_match_reconnect()
		return
	_hide_modal_immediate()
	_select_mode("2v2", "⚔️", "Đấu Trường 2v2 ▾")
	_start_mode_2v2()

func _update_quest_nav_indicator() -> void:
	if is_instance_valid(season_nav): season_nav.get_node("RewardDot").visible = AuthManager.season_has_rewards()
	if not is_instance_valid(quest_nav_btn):
		return
	var has_unclaimed: bool = false
	if DailyQuestSystem and DailyQuestSystem.has_method("has_unclaimed_rewards"):
		has_unclaimed = DailyQuestSystem.has_unclaimed_rewards()
	# Thẻ đã có icon và tiêu đề riêng; chỉ cập nhật chấm báo để tránh chồng chữ.
	quest_nav_btn.text = ""
	if is_instance_valid(_quest_badge_dot):
		_quest_badge_dot.visible = has_unclaimed

func _refresh_quests_content(receipt := "") -> void:
	if is_instance_valid(modal_title_label) and modal_title_label.text == "QUÂN LỆNH TRIỀU ĐÌNH":
		if is_instance_valid(modal_content_container):
			for child in modal_content_container.get_children():
				child.queue_free()
			modal_content_container.add_child(_build_quests_content(receipt))
	_update_quest_nav_indicator()

func _build_quests_content(receipt := "") -> Control:
	if DailyQuestSystem and DailyQuestSystem.has_method("ensure_today_quests"):
		DailyQuestSystem.ensure_today_quests()

	var container = VBoxContainer.new()
	container.size_flags_horizontal = SIZE_EXPAND_FILL
	container.add_theme_constant_override("separation", 14)

	var cur_pts: int = 0
	if DailyQuestSystem and DailyQuestSystem.has_method("get_activity_points"):
		cur_pts = DailyQuestSystem.get_activity_points()
	elif AuthManager and AuthManager.daily_quests_data is Dictionary:
		cur_pts = int(AuthManager.daily_quests_data.get("activity_points", 0))

	var claimed_milestones: Array = []
	if DailyQuestSystem and DailyQuestSystem.has_method("get_claimed_milestones"):
		claimed_milestones = DailyQuestSystem.get_claimed_milestones()
	elif AuthManager and AuthManager.daily_quests_data is Dictionary:
		var raw_arr = AuthManager.daily_quests_data.get("claimed_milestones", [])
		if raw_arr is Array:
			claimed_milestones = raw_arr

	var has_unclaimed: bool = false
	if DailyQuestSystem and DailyQuestSystem.has_method("has_unclaimed_rewards"):
		has_unclaimed = DailyQuestSystem.has_unclaimed_rewards()

	# ==========================================
	# 1. BẢNG MỐC NĂNG ĐỘNG & RƯƠNG THƯỞNG (0 -> 100)
	# ==========================================
	var top_panel = PanelContainer.new()
	var top_style = StyleBoxFlat.new()
	top_style.bg_color = Color(0.075, 0.19, 0.14, 0.95)
	top_style.border_width_left = 2
	top_style.border_width_top = 2
	top_style.border_width_right = 2
	top_style.border_width_bottom = 2
	top_style.border_color = COLOR_GOLD_PRIMARY
	top_style.corner_radius_top_left = 10
	top_style.corner_radius_top_right = 10
	top_style.corner_radius_bottom_right = 10
	top_style.corner_radius_bottom_left = 10
	top_style.shadow_color = COLOR_SHADOW_DEEP
	top_style.shadow_size = 8
	top_style.shadow_offset = Vector2(0, 3)
	top_panel.add_theme_stylebox_override("panel", top_style)

	var top_margin = MarginContainer.new()
	top_margin.add_theme_constant_override("margin_left", 16)
	top_margin.add_theme_constant_override("margin_right", 16)
	top_margin.add_theme_constant_override("margin_top", 12)
	top_margin.add_theme_constant_override("margin_bottom", 12)
	top_panel.add_child(top_margin)

	var top_vbox = VBoxContainer.new()
	top_vbox.add_theme_constant_override("separation", 10)
	top_margin.add_child(top_vbox)

	# Hàng 1: Thông tin điểm năng động & Nút Nhận Tất Cả
	var header_hbox = HBoxContainer.new()
	header_hbox.alignment = BoxContainer.ALIGNMENT_CENTER

	var points_hbox = HBoxContainer.new()
	points_hbox.size_flags_horizontal = SIZE_EXPAND_FILL
	points_hbox.add_theme_constant_override("separation", 8)

	var star_icon = AuthManager.Rewards.make_item_icon("rank_emperor", 24)
	if star_icon:
		points_hbox.add_child(star_icon)

	var pts_title = Label.new()
	pts_title.text = "NĂNG ĐỘNG HÔM NAY:"
	pts_title.add_theme_font_size_override("font_size", 14)
	pts_title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	points_hbox.add_child(pts_title)

	var pts_val = Label.new()
	pts_val.text = "%d điểm" % cur_pts
	pts_val.add_theme_font_size_override("font_size", 16)
	pts_val.add_theme_color_override("font_color", Color(1.0, 0.95, 0.55, 1.0))
	points_hbox.add_child(pts_val)

	var pts_sub = Label.new()
	pts_sub.text = "Đã nhận đủ rương hôm nay"
	pts_sub.add_theme_font_size_override("font_size", 11)
	pts_sub.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	points_hbox.add_child(pts_sub)

	header_hbox.add_child(points_hbox)

	var claim_all_btn = Button.new()
	claim_all_btn.custom_minimum_size = Vector2(170, 36)
	claim_all_btn.text = "🎁  NHẬN TẤT CẢ"
	if has_unclaimed:
		var active_style = StyleBoxFlat.new()
		active_style.bg_color = Color(0.92, 0.75, 0.22, 1.0)
		active_style.border_width_left = 1
		active_style.border_width_top = 1
		active_style.border_width_right = 1
		active_style.border_width_bottom = 1
		active_style.border_color = Color(1.0, 0.92, 0.6, 1.0)
		active_style.corner_radius_top_left = 8
		active_style.corner_radius_top_right = 8
		active_style.corner_radius_bottom_right = 8
		active_style.corner_radius_bottom_left = 8
		active_style.shadow_color = Color(0.92, 0.75, 0.22, 0.5)
		active_style.shadow_size = 6
		claim_all_btn.add_theme_stylebox_override("normal", active_style)
		claim_all_btn.add_theme_stylebox_override("hover", active_style)
		claim_all_btn.add_theme_color_override("font_color", Color(0.12, 0.08, 0.02, 1.0))
		claim_all_btn.disabled = false
	else:
		_style_white_gold_button(claim_all_btn, 8, 3, Vector2(0, 2))
		claim_all_btn.disabled = true
		claim_all_btn.modulate = Color(0.6, 0.6, 0.6, 0.7)

	claim_all_btn.pressed.connect(func():
		var res := DailyQuestSystem.claim_all_available()
		var summary := PackedStringArray()
		for entry in [["points_gained", "điểm"], ["silver_gained", "Bạc"], ["tickets_gained", "vé"]]:
			var amount := int(res.get(entry[0], 0))
			if amount > 0:
				summary.append("%d %s" % [amount, entry[1]])
		if not summary.is_empty():
			AudioManager.play_victory()
		_load_user_data()
		_refresh_quests_content("Đã nhận " + ", ".join(summary) if not summary.is_empty() else "Đã nhận hết phần thưởng hiện có.")
	)
	header_hbox.add_child(claim_all_btn)
	top_vbox.add_child(header_hbox)

	# Hàng 2: Thanh tiến trình năng động ProgressBar
	var pbar = ProgressBar.new()
	pbar.min_value = 0
	pbar.max_value = 100
	pbar.value = clamp(cur_pts, 0, 100)
	pbar.show_percentage = false
	pbar.custom_minimum_size = Vector2(0, 12)

	var pbar_bg = StyleBoxFlat.new()
	pbar_bg.bg_color = Color(0.06, 0.05, 0.08, 1.0)
	pbar_bg.border_width_left = 1
	pbar_bg.border_width_top = 1
	pbar_bg.border_width_right = 1
	pbar_bg.border_width_bottom = 1
	pbar_bg.border_color = Color(0.4, 0.35, 0.25, 0.8)
	pbar_bg.corner_radius_top_left = 6
	pbar_bg.corner_radius_top_right = 6
	pbar_bg.corner_radius_bottom_right = 6
	pbar_bg.corner_radius_bottom_left = 6
	pbar.add_theme_stylebox_override("background", pbar_bg)

	var pbar_fill = StyleBoxFlat.new()
	pbar_fill.bg_color = Color(0.95, 0.78, 0.22, 1.0)
	pbar_fill.corner_radius_top_left = 6
	pbar_fill.corner_radius_top_right = 6
	pbar_fill.corner_radius_bottom_right = 6
	pbar_fill.corner_radius_bottom_left = 6
	pbar.add_theme_stylebox_override("fill", pbar_fill)
	top_vbox.add_child(pbar)

	# Hàng 3: 5 Mốc Rương Năng Động (20, 40, 60, 80, 100)
	var chests_hbox = HBoxContainer.new()
	chests_hbox.size_flags_horizontal = SIZE_EXPAND_FILL
	chests_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	chests_hbox.add_theme_constant_override("separation", 10)

	var milestones = DailyQuestSystem.MILESTONES if (DailyQuestSystem and "MILESTONES" in DailyQuestSystem) else [
		{"points": 20, "silver": 50, "tickets": 0, "name": "Rương Tiền Đồn"},
		{"points": 40, "silver": 100, "tickets": 0, "name": "Rương Quân Nhu"},
		{"points": 60, "silver": 150, "tickets": 0, "name": "Rương Tướng Hiệu"},
		{"points": 80, "silver": 250, "tickets": 0, "name": "Rương Đô Đốc"},
		{"points": 100, "silver": 350, "tickets": 1, "name": "Đại Rương Khải Hoàn"}
	]
	var next_chest_found := false
	for m in milestones:
		var m_pts: int = int(m["points"])
		var m_silver: int = int(m["silver"])
		var m_tickets: int = int(m["tickets"])
		var m_name: String = str(m["name"])
		var is_claimed: bool = false
		if DailyQuestSystem and DailyQuestSystem.has_method("is_milestone_claimed"):
			is_claimed = DailyQuestSystem.is_milestone_claimed(m_pts)
		elif m_pts in claimed_milestones:
			is_claimed = true
		elif AuthManager and AuthManager.daily_quests_data is Dictionary:
			var raw_arr = AuthManager.daily_quests_data.get("claimed_milestones", [])
			is_claimed = int(m_pts) in raw_arr
		var is_unlocked: bool = cur_pts >= m_pts and not is_claimed
		if not next_chest_found and not is_claimed:
			next_chest_found = true
			pts_sub.text = "Có thể nhận %s" % m_name if is_unlocked else "Còn %d điểm mở %s" % [m_pts - cur_pts, m_name]

		var m_card = PanelContainer.new()
		m_card.size_flags_horizontal = SIZE_EXPAND_FILL
		var mc_style = StyleBoxFlat.new()
		if is_unlocked:
			mc_style.bg_color = Color(0.24, 0.18, 0.10, 0.95)
			mc_style.border_color = Color(1.0, 0.85, 0.35, 1.0)
		elif is_claimed:
			mc_style.bg_color = Color(0.09, 0.08, 0.11, 0.7)
			mc_style.border_color = Color(0.35, 0.35, 0.35, 0.5)
		else:
			mc_style.bg_color = Color(0.10, 0.08, 0.13, 0.9)
			mc_style.border_color = Color(0.45, 0.40, 0.30, 0.6)
		mc_style.border_width_left = 1
		mc_style.border_width_top = 1
		mc_style.border_width_right = 1
		mc_style.border_width_bottom = 1
		mc_style.corner_radius_top_left = 8
		mc_style.corner_radius_top_right = 8
		mc_style.corner_radius_bottom_right = 8
		mc_style.corner_radius_bottom_left = 8
		m_card.add_theme_stylebox_override("panel", mc_style)

		var mc_margin = MarginContainer.new()
		mc_margin.add_theme_constant_override("margin_left", 8)
		mc_margin.add_theme_constant_override("margin_right", 8)
		mc_margin.add_theme_constant_override("margin_top", 8)
		mc_margin.add_theme_constant_override("margin_bottom", 8)
		m_card.add_child(mc_margin)

		var mc_vbox = VBoxContainer.new()
		mc_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		mc_vbox.add_theme_constant_override("separation", 4)
		mc_margin.add_child(mc_vbox)

		# Điểm mốc
		var badge = Label.new()
		badge.text = "%d Điểm" % m_pts
		badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		badge.add_theme_font_size_override("font_size", 12)
		badge.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY if is_unlocked else (Color(0.5, 0.8, 0.5, 1.0) if is_claimed else COLOR_TEXT_MUTED))
		mc_vbox.add_child(badge)

		var chest_art: TextureRect = AuthManager.Rewards.make_item_icon("shard_box" if m_tickets > 0 else "icon_treasure", 30)
		if chest_art:
			chest_art.size_flags_horizontal = SIZE_SHRINK_CENTER
			chest_art.modulate = Color(1, 1, 1, 0.55) if is_claimed else Color.WHITE
			mc_vbox.add_child(chest_art)

		# Nút mở rương
		var c_btn = Button.new()
		c_btn.custom_minimum_size = Vector2(0, 32)
		if is_claimed:
			c_btn.text = "✓ ĐÃ MỞ"
			c_btn.disabled = true
			var claimed_sb := StyleBoxFlat.new()
			claimed_sb.bg_color = Color(0.09, 0.20, 0.16, 0.92)
			claimed_sb.border_color = Color(0.32, 0.72, 0.50, 0.65)
			claimed_sb.set_border_width_all(1)
			claimed_sb.set_corner_radius_all(6)
			c_btn.add_theme_stylebox_override("disabled", claimed_sb)
			c_btn.add_theme_stylebox_override("normal", claimed_sb)
			c_btn.add_theme_color_override("font_disabled_color", Color(0.65, 0.94, 0.76, 0.95))
			c_btn.add_theme_font_size_override("font_size", 11)
		elif is_unlocked:
			c_btn.text = "🎁 MỞ"
			var ob_style = StyleBoxFlat.new()
			ob_style.bg_color = Color(0.95, 0.75, 0.20, 1.0)
			ob_style.corner_radius_top_left = 6
			ob_style.corner_radius_top_right = 6
			ob_style.corner_radius_bottom_right = 6
			ob_style.corner_radius_bottom_left = 6
			ob_style.shadow_color = Color(1.0, 0.8, 0.2, 0.6)
			ob_style.shadow_size = 6
			c_btn.add_theme_stylebox_override("normal", ob_style)
			c_btn.add_theme_stylebox_override("hover", ob_style)
			c_btn.add_theme_color_override("font_color", Color(0.1, 0.08, 0.02, 1.0))
			c_btn.pressed.connect(func():
				var res := DailyQuestSystem.claim_milestone(m_pts)
				if res.get("success", false):
					AudioManager.play_victory()
				_load_user_data()
				_refresh_quests_content()
			)
		else:
			c_btn.text = "🔒 KHÓA"
			c_btn.disabled = true
			var locked_sb := StyleBoxFlat.new()
			locked_sb.bg_color = Color(0.14, 0.15, 0.20, 0.94)
			locked_sb.border_color = Color(0.40, 0.44, 0.54, 0.65)
			locked_sb.set_border_width_all(1)
			locked_sb.set_corner_radius_all(6)
			c_btn.add_theme_stylebox_override("disabled", locked_sb)
			c_btn.add_theme_stylebox_override("normal", locked_sb)
			c_btn.add_theme_color_override("font_disabled_color", Color(0.76, 0.80, 0.88, 0.95))
			c_btn.add_theme_font_size_override("font_size", 11)
		mc_vbox.add_child(c_btn)

		# Phần thưởng
		var rew_col = VBoxContainer.new()
		rew_col.alignment = BoxContainer.ALIGNMENT_CENTER
		rew_col.add_theme_constant_override("separation", 2)
		var rew_tint: Color = Color(1.0, 0.9, 0.6, 1.0) if is_unlocked else COLOR_TEXT_MUTED
		var silver_chip: HBoxContainer = AuthManager.Rewards.make_reward_chip("silver", "%d Bạc" % m_silver, 16, rew_tint, 11)
		silver_chip.alignment = BoxContainer.ALIGNMENT_CENTER
		rew_col.add_child(silver_chip)
		if m_tickets > 0:
			var ticket_chip: HBoxContainer = AuthManager.Rewards.make_reward_chip("hero_ticket", "+%d Vé" % m_tickets, 16, Color("#9ee8ff") if is_unlocked else COLOR_TEXT_MUTED, 11)
			ticket_chip.alignment = BoxContainer.ALIGNMENT_CENTER
			rew_col.add_child(ticket_chip)
		mc_vbox.add_child(rew_col)

		chests_hbox.add_child(m_card)

	top_vbox.add_child(chests_hbox)
	container.add_child(top_panel)
	if not receipt.is_empty():
		var receipt_label := Label.new()
		receipt_label.text = receipt
		container.add_child(receipt_label)

	# ==========================================
	# 2. DANH SÁCH 7 NHIỆM VỤ NGÀY
	# ==========================================
	var list_hdr_row := HBoxContainer.new()
	list_hdr_row.add_theme_constant_override("separation", 8)
	var list_icon := AuthManager.Rewards.make_item_icon("earn_bounty", 22)
	if list_icon:
		list_hdr_row.add_child(list_icon)
	var list_header = Label.new()
	list_header.text = "DANH SÁCH QUÂN LỆNH TRIỀU ĐÌNH"
	list_header.add_theme_font_size_override("font_size", 14)
	list_header.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	list_hdr_row.add_child(list_header)
	container.add_child(list_hdr_row)

	var quests_list = DailyQuestSystem.get_quests_list() if (DailyQuestSystem and DailyQuestSystem.has_method("get_quests_list")) else []
	for q in quests_list:
		var q_id: String = str(q["id"])
		var q_name: String = str(q["name"])
		var q_desc: String = str(q["desc"])
		var q_icon: String = str(q["icon"])
		var q_prog: int = int(q["progress"])
		var q_target: int = int(q["target"])
		var q_pts: int = int(q["points"])
		var q_claimed: bool = bool(q["claimed"])
		var is_ready_to_claim: bool = (not q_claimed and q_prog >= q_target)

		var q_panel = PanelContainer.new()
		var qs = StyleBoxFlat.new()
		if is_ready_to_claim:
			qs.bg_color = Color(0.20, 0.16, 0.12, 0.95)
			qs.border_color = Color(1.0, 0.85, 0.35, 1.0)
			qs.border_width_left = 3
		elif q_claimed:
			qs.bg_color = Color(0.09, 0.08, 0.11, 0.75)
			qs.border_color = Color(0.3, 0.3, 0.3, 0.4)
			qs.border_width_left = 2
		else:
			qs.bg_color = Color(0.12, 0.10, 0.16, 0.95)
			qs.border_color = Color(0.45, 0.40, 0.30, 0.6)
			qs.border_width_left = 2
		qs.border_width_top = 1
		qs.border_width_right = 1
		qs.border_width_bottom = 1
		qs.corner_radius_top_left = 8
		qs.corner_radius_top_right = 8
		qs.corner_radius_bottom_right = 8
		qs.corner_radius_bottom_left = 8
		qs.shadow_color = COLOR_SHADOW
		qs.shadow_size = 4
		qs.shadow_offset = Vector2(0, 2)
		q_panel.add_theme_stylebox_override("panel", qs)

		var q_margin = MarginContainer.new()
		q_margin.add_theme_constant_override("margin_left", 14)
		q_margin.add_theme_constant_override("margin_right", 14)
		q_margin.add_theme_constant_override("margin_top", 8)
		q_margin.add_theme_constant_override("margin_bottom", 8)
		q_panel.add_child(q_margin)

		var row = HBoxContainer.new()
		row.add_theme_constant_override("separation", 14)
		row.alignment = BoxContainer.ALIGNMENT_CENTER
		q_margin.add_child(row)

		# Icon
		var icon_frame := _make_row_card(Color("#6b5835"), Color(0.07, 0.06, 0.11, 0.96), 4)
		icon_frame.size_flags_horizontal = 0
		icon_frame.custom_minimum_size = Vector2(40, 40)
		var q_art := AuthManager.Rewards.make_item_icon(AuthManager.Rewards.quest_icon_id(q_id), 30)
		if q_art:
			q_art.size_flags_horizontal = SIZE_SHRINK_CENTER
			q_art.size_flags_vertical = SIZE_SHRINK_CENTER
			icon_frame.add_child(q_art)
		else:
			var icon_lbl = Label.new()
			icon_lbl.text = q_icon
			icon_lbl.add_theme_font_size_override("font_size", 22)
			icon_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			icon_frame.add_child(icon_lbl)
		row.add_child(icon_frame)

		# Name & Description
		var text_vbox = VBoxContainer.new()
		text_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
		text_vbox.add_theme_constant_override("separation", 2)

		var title_lbl = Label.new()
		title_lbl.text = q_name
		title_lbl.add_theme_font_size_override("font_size", 14)
		title_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.70, 1.0) if is_ready_to_claim else (COLOR_TEXT_MUTED if q_claimed else COLOR_TEXT_DARK))
		text_vbox.add_child(title_lbl)

		var desc_lbl = Label.new()
		desc_lbl.text = q_desc
		desc_lbl.add_theme_font_size_override("font_size", 11)
		desc_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		text_vbox.add_child(desc_lbl)
		row.add_child(text_vbox)

		# Reward Points Badge
		var rew_chip: HBoxContainer = AuthManager.Rewards.make_reward_chip("rank_noble", "+%d Điểm" % q_pts, 18, COLOR_TEXT_GOLD, 13)
		rew_chip.custom_minimum_size = Vector2(105, 0)
		rew_chip.alignment = BoxContainer.ALIGNMENT_CENTER
		row.add_child(rew_chip)

		# Progress Label
		var prog_lbl = Label.new()
		prog_lbl.text = "%d / %d" % [q_prog, q_target]
		prog_lbl.custom_minimum_size = Vector2(65, 0)
		prog_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		prog_lbl.add_theme_font_size_override("font_size", 13)
		if q_prog >= q_target:
			prog_lbl.add_theme_color_override("font_color", Color(0.4, 0.9, 0.4, 1.0))
		else:
			prog_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		row.add_child(prog_lbl)

		# Action Button
		var btn = Button.new()
		btn.custom_minimum_size = Vector2(110, 34)
		if q_claimed:
			btn.text = "✓ ĐÃ NHẬN"
			btn.disabled = true
			var q_claimed_sb := StyleBoxFlat.new()
			q_claimed_sb.bg_color = Color(0.09, 0.20, 0.16, 0.92)
			q_claimed_sb.border_color = Color(0.32, 0.72, 0.50, 0.65)
			q_claimed_sb.set_border_width_all(1)
			q_claimed_sb.set_corner_radius_all(6)
			btn.add_theme_stylebox_override("disabled", q_claimed_sb)
			btn.add_theme_stylebox_override("normal", q_claimed_sb)
			btn.add_theme_color_override("font_disabled_color", Color(0.65, 0.94, 0.76, 0.95))
			btn.add_theme_font_size_override("font_size", 11)
		elif is_ready_to_claim:
			btn.text = "🎁 NHẬN"
			var r_style = StyleBoxFlat.new()
			r_style.bg_color = Color(0.92, 0.75, 0.22, 1.0)
			r_style.corner_radius_top_left = 6
			r_style.corner_radius_top_right = 6
			r_style.corner_radius_bottom_right = 6
			r_style.corner_radius_bottom_left = 6
			r_style.shadow_color = Color(0.92, 0.75, 0.22, 0.4)
			r_style.shadow_size = 5
			btn.add_theme_stylebox_override("normal", r_style)
			btn.add_theme_stylebox_override("hover", r_style)
			btn.add_theme_color_override("font_color", Color(0.1, 0.08, 0.02, 1.0))
			btn.pressed.connect(func():
				var res := DailyQuestSystem.claim_quest(q_id)
				if res.get("success", false):
					AudioManager.play_victory()
				_load_user_data()
				_refresh_quests_content()
			)
		else:
			match q.get("nav_action", "none"):
				"battle", "ranked":
					btn.text = "Tìm trận 2v2"
					btn.icon = AuthManager.Rewards.item_texture("icon_duel")
					btn.expand_icon = true
					btn.pressed.connect(_on_quest_ranked_pressed)
				_:
					btn.visible = false
		row.add_child(btn)

		container.add_child(q_panel)

	return container

func _open_inventory_modal() -> void:
	_show_modal("TÚI ĐỒ TƯỚNG QUÂN", _build_inventory_content())

func _refresh_inventory_content() -> void:
	if is_instance_valid(modal_title_label) and modal_title_label.text == "TÚI ĐỒ TƯỚNG QUÂN":
		if is_instance_valid(modal_content_container):
			for child in modal_content_container.get_children():
				child.queue_free()
			modal_content_container.add_child(_build_inventory_content())

func _open_workshop(id := "shard_box", notice := "", choice := 0) -> void:
	var db = AuthManager.Rewards
	var recipe: Dictionary = db.RECIPES[id]
	var box := VBoxContainer.new()
	box.name = "Workshop"
	box.size_flags_horizontal = SIZE_EXPAND_FILL
	box.add_theme_constant_override("separation", 10)
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 8)
	box.add_child(grid)
	for key in db.RECIPES:
		var select := Button.new()
		select.text = db.RECIPES[key].name
		var btn_tex: Texture2D = db.item_texture(key)
		if btn_tex:
			select.icon = btn_tex
			select.expand_icon = true
			select.icon_alignment = HORIZONTAL_ALIGNMENT_LEFT
		select.size_flags_horizontal = SIZE_EXPAND_FILL
		select.custom_minimum_size.y = 44
		select.toggle_mode = true
		_style_white_gold_button(select, 6, 1)
		select.add_theme_color_override("font_pressed_color",Color("#ffe3a8"))
		select.button_pressed = key == id
		select.pressed.connect(_open_workshop.bind(key))
		grid.add_child(select)
	box.add_child(HSeparator.new())
	var detail_row := HBoxContainer.new()
	detail_row.add_theme_constant_override("separation", 14)
	box.add_child(detail_row)
	var item_tex: Texture2D = db.item_texture(id)
	if item_tex:
		var preview_frame := PanelContainer.new()
		preview_frame.custom_minimum_size = Vector2(92, 92)
		preview_frame.size_flags_vertical = SIZE_SHRINK_CENTER
		var pf_style := StyleBoxFlat.new()
		pf_style.bg_color = Color(0.08, 0.06, 0.12, 0.95)
		pf_style.border_color = Color("#d8b264")
		pf_style.set_border_width_all(2)
		pf_style.set_corner_radius_all(8)
		pf_style.set_content_margin_all(4)
		preview_frame.add_theme_stylebox_override("panel", pf_style)
		var preview := TextureRect.new()
		preview.texture = item_tex
		preview.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		preview.set_anchors_preset(PRESET_FULL_RECT)
		preview_frame.add_child(preview)
		detail_row.add_child(preview_frame)
	var info_col := VBoxContainer.new()
	info_col.size_flags_horizontal = SIZE_EXPAND_FILL
	info_col.add_theme_constant_override("separation", 6)
	detail_row.add_child(info_col)
	var heading := Label.new()
	heading.text = recipe.name
	heading.add_theme_font_size_override("font_size", 17)
	heading.add_theme_color_override("font_color", Color("#efd297"))
	info_col.add_child(heading)
	if id == "title_doc_chien":
		info_col.add_child(preload("res://scripts/ui/title_badge.gd").new(id))
	for mat in recipe.cost:
		var have: int = AuthManager.get_material_count(mat)
		var need: int = int(recipe.cost[mat])
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		var mat_icon: TextureRect = db.make_item_icon(mat, 24)
		if mat_icon: row.add_child(mat_icon)
		var mat_lbl := Label.new()
		mat_lbl.text = "%s   %d / %d" % [db.MATERIALS[mat][0], have, need]
		mat_lbl.add_theme_color_override("font_color", Color("#9fe8be") if have >= need else Color("#f0a388"))
		row.add_child(mat_lbl)
		info_col.add_child(row)
	if recipe.has("silver"):
		var s_need: int = int(recipe.silver)
		var s_row := HBoxContainer.new()
		s_row.add_theme_constant_override("separation", 8)
		var s_icon: TextureRect = db.make_item_icon("silver", 24)
		if s_icon: s_row.add_child(s_icon)
		var s_lbl := Label.new()
		s_lbl.text = "Bạc   %s / %s" % [_format_number(AuthManager.current_silver), _format_number(s_need)]
		s_lbl.add_theme_color_override("font_color", Color("#9fe8be") if AuthManager.current_silver >= s_need else Color("#f0a388"))
		s_row.add_child(s_lbl)
		info_col.add_child(s_row)
	if recipe.has("limit"):
		var limit := Label.new()
		limit.text = "Tuần này đã chế tác %d/%d · Làm mới thứ Hai" % [AuthManager.weekly_crafts(id),recipe.limit]
		box.add_child(limit)
	var picker: OptionButton
	var params := {}
	if id == "shard_box" or id == "dynasty_summon":
		picker = OptionButton.new()
		if id == "shard_box":
			for hero in HeroDatabase.get_all_heroes(): picker.add_item(hero.name, hero.id)
		else:
			for era in db.ERAS: picker.add_item(era)
		picker.select(clampi(choice, 0, picker.item_count-1))
		picker.get_popup().max_size.y = maxi(180, int(get_viewport_rect().size.y * 0.6))
		picker.custom_minimum_size.y = 42
		var update_choice := func(index: int):
			if id == "shard_box": params.hero_id = picker.get_item_id(index)
			else: params.era = picker.get_item_text(index)
		update_choice.call(picker.selected)
		picker.item_selected.connect(update_choice)
		box.add_child(picker)
	var owned := AuthManager.unlocked_cosmetics.has(id)
	var equipped := id in [AuthManager.equipped_card_back, AuthManager.equipped_avatar_frame, AuthManager.current_title]
	var error := AuthManager.craft_error(id, params)
	var action := Button.new()
	action.name = "WorkshopAction"
	_style_white_gold_button(action, 6, 2)
	action.text = ("Tháo trang bị" if equipped else "Trang bị") if owned else "Chế tác"
	action.disabled = not owned and not error.is_empty()
	action.custom_minimum_size.y = 42
	action.pressed.connect(func():
		if owned:
			AuthManager.set_workshop_cosmetic(id, not equipped)
			_open_workshop(id, "Đã tháo trang bị." if equipped else "Đã trang bị.")
		else:
			var result := AuthManager.craft_recipe(id, params)
			_open_workshop(id, result.message, picker.selected if is_instance_valid(picker) else 0)
	)
	box.add_child(action)
	var status := Label.new()
	status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	status.text = notice if not notice.is_empty() else (error if not owned else "")
	status.add_theme_color_override("font_color", Color("#dec798"))
	box.add_child(status)
	_show_modal("QUÂN XƯỞNG", box)

func _build_inventory_content() -> Control:
	var root = VBoxContainer.new()
	root.custom_minimum_size = Vector2(940, 520)
	root.size_flags_horizontal = SIZE_EXPAND_FILL
	root.size_flags_vertical = SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 10)

	# Lấy dữ liệu người chơi
	var tickets: int = AuthManager.current_hero_tickets if AuthManager else current_hero_tickets
	var skin_tickets: int = AuthManager.current_skin_tickets if AuthManager else current_skin_tickets
	var silver: int = AuthManager.current_silver if AuthManager else current_silver
	var gold: int = AuthManager.current_gold if AuthManager else current_gold
	# Danh mục tất cả vật phẩm chuẩn RPG
	var all_items: Array[Dictionary] = [
		{
			"id": "hero_ticket",
			"name": "Vé Hiệu Triệu",
			"category": 1,
			"category_name": "Lệnh Bài Thần Điện",
			"rarity": "legendary",
			"rarity_name": "Hoàng Kim",
			"rarity_color": Color(1.0, 0.82, 0.28, 1.0),
			"icon": "",
			"texture": AuthManager.Rewards.item_texture("hero_ticket") if AuthManager else null,
			"count": tickets,
			"desc": "Lệnh bài triệu hồi truyền thừa từ Thần Điện cổ xưa. Dùng để chiêu mộ và triệu hồi các bậc Danh Tướng, Hào Kiệt Đại Việt vào trướng phủ bảo vệ giang sơn xã tắc.",
			"usage_tip": "💡 Nhận qua: Hoàn thành Quân Lệnh Triều Đình, Lịch Điểm Danh Tháng, Trân Bảo Các."
		},
		{
			"id": "skin_ticket",
			"name": "Vé Quay Trang Phục",
			"category": 1,
			"category_name": "Bảo Vật Thần Điện",
			"rarity": "epic",
			"rarity_name": "Sử Thi",
			"rarity_color": Color(0.85, 0.50, 0.95, 1.0),
			"icon": "",
			"texture": AuthManager.Rewards.item_texture("skin_ticket") if AuthManager else null,
			"count": skin_tickets,
			"desc": "Lệnh bài gấm hoa tôn vinh chiến tướng. Dùng để mở khóa và triệu hồi các trang phục đặc biệt, chiến giáp lộng lẫy và hiệu ứng chiến trận của các vị Danh Tướng.",
			"usage_tip": "💡 Nhận qua: Trân Bảo Các, Quà Sự Kiện Đua Top, Thưởng Mùa Giải."
		},
		{
			"id": "silver",
			"name": "Bạc",
			"category": 2,
			"category_name": "Tiền Tệ",
			"rarity": "common",
			"rarity_name": "Bạc",
			"rarity_color": Color(0.85, 0.90, 0.98, 1.0),
			"icon": "",
			"texture": AuthManager.Rewards.item_texture("silver") if AuthManager else null,
			"count": silver,
			"desc": "Tiền tệ phổ biến lưu hành toàn cõi Đại Việt. Dùng để bổng lộc quân sĩ, mua vé triệu hồi danh tướng và trang phục tại Trân Bảo Các.",
			"usage_tip": "💡 Nhận qua: Chiến thắng trận đấu 2v2, Lịch Điểm Danh Tháng, Thưởng Quân Lệnh, Giftcode."
		},
		{
			"id": "gold",
			"name": "Kim Cương",
			"category": 2,
			"category_name": "Tiền Tệ Quý",
			"rarity": "mythic",
			"rarity_name": "Kim Cương",
			"rarity_color": Color(0.25, 0.85, 1.0, 1.0),
			"icon": "",
			"texture": AuthManager.Rewards.item_texture("gold") if AuthManager else null,
			"count": gold,
			"desc": "Đá quý cao cấp và quý giá nhất Đại Việt. Dùng để quy đổi các bảo vật vô song, vé triệu hồi và đặc quyền tối thượng tại Trân Bảo Các.",
			"usage_tip": "💡 Nhận qua: Sự kiện Đua Top 15 Ngày, Lịch Điểm Danh Tháng, Quà Tri Ân, Giftcode."
		}
	]

	for mat in AuthManager.Rewards.MATERIALS:
		var def: Array = AuthManager.Rewards.MATERIALS[mat]
		all_items.append({"id":mat, "name":def[0],"category":4,"category_name":"Nguyên liệu Quân Xưởng",
			"rarity":"material","rarity_name":def[1],"rarity_color":Color("#d4b878"),"icon":"",
			"texture":AuthManager.Rewards.item_texture(mat),
			"count":AuthManager.get_material_count(mat),"desc":"Nguyên liệu chế tác tại Quân Xưởng.","usage_tip":"Nhận từ Túi Quân Nhu sau mỗi trận đấu đủ cống hiến."})
	# Bổ sung toàn bộ Mảnh Tướng đang sở hữu (mỗi tướng > 0 mảnh là 1 ô riêng trong Túi Đồ)
	var shards_map: Dictionary = AuthManager.hero_shards if AuthManager else {}
	var shard_ids: Array[int] = []
	for shard_key in shards_map.keys():
		var sh_id := int(str(shard_key))
		if sh_id > 0 and int(shards_map[shard_key]) > 0:
			shard_ids.append(sh_id)
	shard_ids.sort()
	var shards_per_ticket: int = AuthManager.SHARDS_TO_HERO_TICKET if AuthManager else 30
	var shards_lv2_req: int = AuthManager.UPGRADE_LV2_SHARDS_COST if AuthManager else 100
	var silver_lv2_req: int = AuthManager.UPGRADE_LV2_SILVER_COST if AuthManager else 50000
	for sh_id in shard_ids:
		var sh_count := int(shards_map[str(sh_id)])
		var sh_hero: Dictionary = HeroDatabase.get_hero(sh_id) if HeroDatabase else {}
		var sh_name := str(sh_hero.get("name", "Tướng #%d" % sh_id))
		var sh_faction := str(sh_hero.get("faction", "Đại Việt"))
		var sh_avatar := str(sh_hero.get("avatarPath", ""))
		var sh_tex: Texture2D = HeroDatabase.get_avatar_texture(sh_avatar, sh_id) if HeroDatabase else null
		var up_info: Dictionary = AuthManager.can_upgrade_hero_to_lv2(sh_id) if AuthManager else {"level": 1, "can_upgrade": false, "is_max_level": false}
		var sh_lv: int = int(up_info.get("level", 1))
		var sh_is_max: bool = bool(up_info.get("is_max_level", false))
		var sh_can_up: bool = bool(up_info.get("can_upgrade", false))
		var sh_color := Color(0.86, 0.56, 1.0, 1.0) if sh_is_max else (Color(1.0, 0.85, 0.30, 1.0) if sh_count >= shards_lv2_req else Color(0.42, 0.84, 1.0, 1.0))
		all_items.append({
			"id": "hero_shard_%d" % sh_id,
			"item_type": "hero_shard",
			"hero_id": sh_id,
			"hero_name": sh_name,
			"hero_data": sh_hero,
			"hero_level": sh_lv,
			"is_max_level": sh_is_max,
			"can_upgrade": sh_can_up,
			"upgrade_info": up_info,
			"name": "Mảnh %s" % sh_name,
			"category": 3,
			"category_name": "Mảnh Danh Tướng",
			"rarity": "lv2" if sh_is_max else ("ready" if sh_can_up else "shard"),
			"rarity_name": ("%s · ★Lv.2" % sh_faction) if sh_is_max else ("%s · Lv.1" % sh_faction),
			"rarity_color": sh_color,
			"icon": "🧩",
			"texture": sh_tex,
			"count": sh_count,
			"desc": "Mảnh tướng riêng của %s (%s). Đủ %d mảnh và %s Bạc để đột phá lên Level 2 (lượt đầu rút thêm 1 lá và giới hạn giữ bài +1)." % [sh_name, sh_faction, shards_lv2_req, _format_number(silver_lv2_req)],
			"usage_tip": "💡 Cũng có thể quy đổi %d Mảnh = 1 Vé Hiệu Triệu 📜 tại bên dưới." % shards_per_ticket
		})

	if _inventory_current_tab > 4:
		_inventory_current_tab = 0

	# Lọc theo tab hiện tại
	var filtered_items: Array[Dictionary] = []
	for it in all_items:
		if _inventory_current_tab == 0 or it["category"] == _inventory_current_tab:
			filtered_items.append(it)

	# Đảm bảo có vật phẩm được chọn hợp lệ
	var selected_item: Dictionary = {}
	if not _inventory_selected_item_id.is_empty() and _inventory_selected_item_id != "empty":
		for it in filtered_items:
			if it["id"] == _inventory_selected_item_id:
				selected_item = it
				break
	if selected_item.is_empty() and not filtered_items.is_empty():
		selected_item = filtered_items[0]
		_inventory_selected_item_id = selected_item["id"]

	# --- 1. Top Bar: Category Tabs & Mini Capacity / Balance ---
	var top_bar = HBoxContainer.new()
	top_bar.custom_minimum_size = Vector2(0, 38)
	top_bar.add_theme_constant_override("separation", 8)
	root.add_child(top_bar)

	var tabs_info = [
		{"idx": 0, "text": "🎒 TẤT CẢ"},
		{"idx": 1, "text": "📜 LỆNH BÀI"},
		{"idx": 2, "text": "🪙 TIỀN TỆ"},
		{"idx": 3, "text": "🧩 MẢNH"},
		{"idx": 4, "text": "Nguyên liệu"}
	]

	for ti in tabs_info:
		var tab_btn = Button.new()
		tab_btn.text = ti["text"]
		tab_btn.custom_minimum_size = Vector2(96, 34)
		var is_active = (_inventory_current_tab == ti["idx"])
		var tb_style = StyleBoxFlat.new()
		tb_style.corner_radius_top_left = 6
		tb_style.corner_radius_top_right = 6
		tb_style.corner_radius_bottom_left = 6
		tb_style.corner_radius_bottom_right = 6
		if is_active:
			tb_style.bg_color = Color(0.24, 0.18, 0.12, 0.95)
			tb_style.border_width_left = 2
			tb_style.border_width_top = 2
			tb_style.border_width_right = 2
			tb_style.border_width_bottom = 2
			tb_style.border_color = Color(1.0, 0.85, 0.35, 1.0)
			tb_style.shadow_color = Color(0.95, 0.75, 0.2, 0.4)
			tb_style.shadow_size = 4
			tab_btn.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65))
		else:
			tb_style.bg_color = Color(0.10, 0.08, 0.14, 0.80)
			tb_style.border_width_left = 1
			tb_style.border_width_top = 1
			tb_style.border_width_right = 1
			tb_style.border_width_bottom = 1
			tb_style.border_color = Color(0.35, 0.30, 0.45, 0.60)
			tab_btn.add_theme_color_override("font_color", Color(0.70, 0.70, 0.75))
		tab_btn.add_theme_stylebox_override("normal", tb_style)
		tab_btn.add_theme_stylebox_override("hover", tb_style)
		tab_btn.add_theme_font_size_override("font_size", 12)
		var tid = ti["idx"]
		tab_btn.pressed.connect(func():
			if _inventory_current_tab != tid:
				AudioManager.play_card_select()
				_inventory_current_tab = tid
				_refresh_inventory_content()
		)
		top_bar.add_child(tab_btn)

	var workshop := Button.new()
	workshop.text = "QUÂN XƯỞNG"
	_style_white_gold_button(workshop, 6, 1)
	workshop.pressed.connect(_open_workshop)
	top_bar.add_child(workshop)
	var top_spacer = Control.new()
	top_spacer.size_flags_horizontal = SIZE_EXPAND_FILL
	top_bar.add_child(top_spacer)

	# Dung lượng ô & Số dư thu nhỏ
	var cap_panel = PanelContainer.new()
	var cp_style = StyleBoxFlat.new()
	cp_style.bg_color = Color(0.08, 0.07, 0.12, 0.90)
	cp_style.border_width_left = 1
	cp_style.border_width_top = 1
	cp_style.border_width_right = 1
	cp_style.border_width_bottom = 1
	cp_style.border_color = Color(0.40, 0.35, 0.50, 0.60)
	cp_style.corner_radius_top_left = 6
	cp_style.corner_radius_top_right = 6
	cp_style.corner_radius_bottom_right = 6
	cp_style.corner_radius_bottom_left = 6
	cp_style.content_margin_left = 10
	cp_style.content_margin_right = 10
	cp_style.content_margin_top = 4
	cp_style.content_margin_bottom = 4
	cap_panel.add_theme_stylebox_override("panel", cp_style)
	top_bar.add_child(cap_panel)

	var cap_hbox = HBoxContainer.new()
	cap_hbox.add_theme_constant_override("separation", 12)
	cap_panel.add_child(cap_hbox)

	var total_slots_cap: int = maxi(24, int(ceil(float(filtered_items.size()) / 6.0)) * 6)
	var cap_lbl = Label.new()
	cap_lbl.text = "📦 Ô chứa: %d/%d" % [filtered_items.size(), total_slots_cap]
	cap_lbl.add_theme_font_size_override("font_size", 11)
	cap_lbl.add_theme_color_override("font_color", Color(0.85, 0.85, 0.90))
	cap_hbox.add_child(cap_lbl)

	var s_chip = Label.new()
	s_chip.text = "🪙 %s" % _format_number(silver)
	s_chip.add_theme_font_size_override("font_size", 11)
	s_chip.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0))
	cap_hbox.add_child(s_chip)

	var g_chip = Label.new()
	g_chip.text = "💎 %s" % _format_number(gold)
	g_chip.add_theme_font_size_override("font_size", 11)
	g_chip.add_theme_color_override("font_color", Color(0.30, 0.88, 1.0))
	cap_hbox.add_child(g_chip)

	# --- 2. Main RPG Body: Left Grid + Right Item Inspector ---
	var body_hbox = HBoxContainer.new()
	body_hbox.size_flags_horizontal = SIZE_EXPAND_FILL
	body_hbox.size_flags_vertical = SIZE_EXPAND_FILL
	body_hbox.add_theme_constant_override("separation", 12)
	root.add_child(body_hbox)

	# --- 2.1 LEFT PANEL: RPG Slots Grid ---
	var left_panel = PanelContainer.new()
	left_panel.custom_minimum_size = Vector2(540, 440)
	left_panel.size_flags_vertical = SIZE_EXPAND_FILL
	var lp_style = StyleBoxFlat.new()
	lp_style.bg_color = Color(0.06, 0.05, 0.09, 0.96)
	lp_style.border_width_left = 1
	lp_style.border_width_top = 1
	lp_style.border_width_right = 1
	lp_style.border_width_bottom = 1
	lp_style.border_color = Color(0.85, 0.70, 0.25, 0.5)
	lp_style.corner_radius_top_left = 10
	lp_style.corner_radius_top_right = 10
	lp_style.corner_radius_bottom_right = 10
	lp_style.corner_radius_bottom_left = 10
	lp_style.shadow_color = Color(0.0, 0.0, 0.0, 0.4)
	lp_style.shadow_size = 6
	left_panel.add_theme_stylebox_override("panel", lp_style)
	body_hbox.add_child(left_panel)

	var left_margin = MarginContainer.new()
	left_margin.add_theme_constant_override("margin_left", 12)
	left_margin.add_theme_constant_override("margin_right", 12)
	left_margin.add_theme_constant_override("margin_top", 12)
	left_margin.add_theme_constant_override("margin_bottom", 12)
	left_panel.add_child(left_margin)

	var grid_scroll = ScrollContainer.new()
	grid_scroll.size_flags_horizontal = SIZE_EXPAND_FILL
	grid_scroll.size_flags_vertical = SIZE_EXPAND_FILL
	grid_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	grid_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	left_margin.add_child(grid_scroll)

	var slots_grid = GridContainer.new()
	slots_grid.columns = 6
	slots_grid.add_theme_constant_override("h_separation", 8)
	slots_grid.add_theme_constant_override("v_separation", 8)
	grid_scroll.add_child(slots_grid)

	# --- 2.2 RIGHT PANEL: Item Inspector ---
	var right_panel = PanelContainer.new()
	right_panel.custom_minimum_size = Vector2(380, 440)
	right_panel.size_flags_horizontal = SIZE_EXPAND_FILL
	right_panel.size_flags_vertical = SIZE_EXPAND_FILL
	var rp_style = StyleBoxFlat.new()
	rp_style.bg_color = Color(0.08, 0.06, 0.12, 0.98)
	rp_style.border_width_left = 1
	rp_style.border_width_top = 1
	rp_style.border_width_right = 1
	rp_style.border_width_bottom = 1
	rp_style.border_color = Color(0.85, 0.70, 0.25, 0.6)
	rp_style.corner_radius_top_left = 10
	rp_style.corner_radius_top_right = 10
	rp_style.corner_radius_bottom_right = 10
	rp_style.corner_radius_bottom_left = 10
	rp_style.shadow_color = Color(0.85, 0.65, 0.15, 0.2)
	rp_style.shadow_size = 6
	right_panel.add_theme_stylebox_override("panel", rp_style)
	body_hbox.add_child(right_panel)

	var right_margin = MarginContainer.new()
	right_margin.add_theme_constant_override("margin_left", 14)
	right_margin.add_theme_constant_override("margin_right", 14)
	right_margin.add_theme_constant_override("margin_top", 12)
	right_margin.add_theme_constant_override("margin_bottom", 12)
	right_panel.add_child(right_margin)

	var inspector_vbox = VBoxContainer.new()
	inspector_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
	inspector_vbox.size_flags_vertical = SIZE_EXPAND_FILL
	inspector_vbox.add_theme_constant_override("separation", 10)
	right_margin.add_child(inspector_vbox)

	# Lưu danh sách button các ô để cập nhật viền sáng chọn khi click
	var slot_buttons: Array[Dictionary] = []

	var update_slot_styles = func():
		for entry in slot_buttons:
			var btn: Button = entry["btn"]
			var it: Dictionary = entry["item"]
			var is_empty: bool = entry["is_empty"]
			var is_sel = (it.get("id", "") == _inventory_selected_item_id) if not is_empty else (_inventory_selected_item_id == "empty")

			var s = StyleBoxFlat.new()
			s.corner_radius_top_left = 8
			s.corner_radius_top_right = 8
			s.corner_radius_bottom_left = 8
			s.corner_radius_bottom_right = 8

			if is_sel:
				s.bg_color = Color(0.20, 0.15, 0.26, 0.98)
				s.border_width_left = 3
				s.border_width_top = 3
				s.border_width_right = 3
				s.border_width_bottom = 3
				s.border_color = Color(1.0, 0.95, 0.45, 1.0)
				s.shadow_color = Color(1.0, 0.85, 0.25, 0.6)
				s.shadow_size = 8
			elif is_empty:
				s.bg_color = Color(0.06, 0.05, 0.09, 0.55)
				s.border_width_left = 1
				s.border_width_top = 1
				s.border_width_right = 1
				s.border_width_bottom = 1
				s.border_color = Color(0.24, 0.22, 0.32, 0.45)
			else:
				s.bg_color = Color(0.11, 0.09, 0.15, 0.95)
				s.border_width_left = 2
				s.border_width_top = 2
				s.border_width_right = 2
				s.border_width_bottom = 2
				var r_col: Color = it.get("rarity_color", Color(0.85, 0.70, 0.25))
				s.border_color = Color(r_col.r, r_col.g, r_col.b, 0.75)
				s.shadow_color = Color(0.0, 0.0, 0.0, 0.3)
				s.shadow_size = 3

			btn.add_theme_stylebox_override("normal", s)
			btn.add_theme_stylebox_override("hover", s)
			btn.add_theme_stylebox_override("pressed", s)
			btn.add_theme_stylebox_override("focus", s)

	# Điền các ô vật phẩm (tối thiểu 24 ô chuẩn RPG, bội số 6 nếu nhiều mảnh tướng)
	var total_slots: int = total_slots_cap
	for idx in range(total_slots):
		var btn = Button.new()
		btn.custom_minimum_size = Vector2(76, 76)
		btn.focus_mode = Control.FOCUS_NONE

		if idx < filtered_items.size():
			var item = filtered_items[idx]
			btn.tooltip_text = "%s (%s)" % [item["name"], item["rarity_name"]]

			# Icon hoặc Chân dung tướng ở giữa (cùng khung nền & thanh tiến độ mảnh tướng)
			var is_shard_slot := (str(item.get("item_type", "")) == "hero_shard")
			var item_tex = item.get("texture", null)
			if item_tex is Texture2D:
				if is_shard_slot:
					var slot_bg = TextureRect.new()
					slot_bg.texture = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
					slot_bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
					slot_bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
					slot_bg.set_anchors_preset(PRESET_FULL_RECT)
					slot_bg.offset_left = 3
					slot_bg.offset_top = 3
					slot_bg.offset_right = -3
					slot_bg.offset_bottom = -3
					slot_bg.modulate = Color(0.55, 0.42, 0.85, 0.24) if bool(item.get("is_max_level", false)) else Color(0.28, 0.56, 0.88, 0.22)
					slot_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
					btn.add_child(slot_bg)

				var tex_rect = TextureRect.new()
				tex_rect.texture = item_tex
				tex_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
				tex_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
				tex_rect.set_anchors_preset(PRESET_FULL_RECT)
				tex_rect.offset_left = 7
				tex_rect.offset_top = 6
				tex_rect.offset_right = -7
				tex_rect.offset_bottom = -10 if is_shard_slot else -7
				tex_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
				btn.add_child(tex_rect)

				var tag_txt := str(item.get("icon", ""))
				if is_shard_slot or not tag_txt.is_empty():
					var shard_tag = Label.new()
					shard_tag.position = Vector2(4, 2)
					shard_tag.mouse_filter = Control.MOUSE_FILTER_IGNORE
					if is_shard_slot and bool(item.get("is_max_level", false)):
						shard_tag.text = "★2"
						shard_tag.add_theme_font_size_override("font_size", 10)
						shard_tag.add_theme_color_override("font_color", Color(1.0, 0.90, 0.42, 1.0))
					elif is_shard_slot and int(item.get("count", 0)) >= (AuthManager.UPGRADE_LV2_SHARDS_COST if AuthManager else 100):
						shard_tag.text = "⬆"
						shard_tag.add_theme_font_size_override("font_size", 11)
						shard_tag.add_theme_color_override("font_color", Color(1.0, 0.88, 0.30, 1.0))
					else:
						shard_tag.text = tag_txt if not tag_txt.is_empty() else "🧩"
						shard_tag.add_theme_font_size_override("font_size", 10)
					btn.add_child(shard_tag)

				if is_shard_slot:
					var mini_bar := _build_shard_progress_bar(int(item.get("count", 0)), AuthManager.UPGRADE_LV2_SHARDS_COST if AuthManager else 100, 4.0, false, bool(item.get("is_max_level", false)), true)
					mini_bar.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
					mini_bar.offset_left = 4
					mini_bar.offset_right = -4
					mini_bar.offset_top = -6
					mini_bar.offset_bottom = -2
					btn.add_child(mini_bar)
			else:
				var icon_lbl = Label.new()
				icon_lbl.text = item["icon"]
				icon_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
				icon_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
				icon_lbl.set_anchors_preset(PRESET_FULL_RECT)
				icon_lbl.add_theme_font_size_override("font_size", 30)
				icon_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
				btn.add_child(icon_lbl)

			# Số lượng ở góc dưới phải
			var qty_badge = PanelContainer.new()
			qty_badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
			qty_badge.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
			qty_badge.grow_horizontal = Control.GROW_DIRECTION_BEGIN
			qty_badge.grow_vertical = Control.GROW_DIRECTION_BEGIN
			qty_badge.offset_right = -3
			qty_badge.offset_bottom = -8 if is_shard_slot else -3

			var qb_style = StyleBoxFlat.new()
			qb_style.bg_color = Color(0.02, 0.02, 0.06, 0.88)
			qb_style.corner_radius_top_left = 4
			qb_style.corner_radius_top_right = 4
			qb_style.corner_radius_bottom_right = 4
			qb_style.corner_radius_bottom_left = 4
			qb_style.content_margin_left = 4
			qb_style.content_margin_right = 4
			qb_style.content_margin_top = 1
			qb_style.content_margin_bottom = 1
			qty_badge.add_theme_stylebox_override("panel", qb_style)

			var qb_lbl = Label.new()
			var cnt = int(item["count"])
			if cnt >= 1000000:
				qb_lbl.text = "%.1fM" % (float(cnt) / 1000000.0)
			elif cnt >= 1000:
				qb_lbl.text = "%.1fk" % (float(cnt) / 1000.0)
			else:
				qb_lbl.text = "x%d" % cnt
			qb_lbl.add_theme_font_size_override("font_size", 9)
			qb_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45))
			qty_badge.add_child(qb_lbl)
			btn.add_child(qty_badge)

			var cur_item = item
			btn.pressed.connect(func():
				AudioManager.play_card_select()
				_inventory_selected_item_id = cur_item["id"]
				update_slot_styles.call()
				_populate_inventory_inspector(inspector_vbox, cur_item)
			)

			slot_buttons.append({"btn": btn, "item": item, "is_empty": false})
		else:
			# Ô trống
			btn.tooltip_text = "Ô hành trang trống"
			var dot_lbl = Label.new()
			dot_lbl.text = "·"
			dot_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			dot_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			dot_lbl.set_anchors_preset(PRESET_FULL_RECT)
			dot_lbl.add_theme_font_size_override("font_size", 22)
			dot_lbl.add_theme_color_override("font_color", Color(0.35, 0.32, 0.45, 0.35))
			dot_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
			btn.add_child(dot_lbl)

			btn.pressed.connect(func():
				AudioManager.play_card_select()
				_inventory_selected_item_id = "empty"
				update_slot_styles.call()
				_populate_inventory_inspector(inspector_vbox, {})
			)

			slot_buttons.append({"btn": btn, "item": {}, "is_empty": true})

		slots_grid.add_child(btn)

	update_slot_styles.call()
	_populate_inventory_inspector(inspector_vbox, selected_item)

	return root

func _populate_inventory_inspector(inspector_vbox: VBoxContainer, item: Dictionary) -> void:
	for child in inspector_vbox.get_children():
		child.queue_free()

	if item.is_empty():
		var empty_top = HBoxContainer.new()
		empty_top.add_theme_constant_override("separation", 12)

		var empty_icon_panel = PanelContainer.new()
		empty_icon_panel.custom_minimum_size = Vector2(64, 64)
		var eip_style = StyleBoxFlat.new()
		eip_style.bg_color = Color(0.10, 0.08, 0.14, 0.9)
		eip_style.border_width_left = 1
		eip_style.border_width_top = 1
		eip_style.border_width_right = 1
		eip_style.border_width_bottom = 1
		eip_style.border_color = Color(0.35, 0.30, 0.45, 0.6)
		eip_style.corner_radius_top_left = 8
		eip_style.corner_radius_top_right = 8
		eip_style.corner_radius_bottom_right = 8
		eip_style.corner_radius_bottom_left = 8
		empty_icon_panel.add_theme_stylebox_override("panel", eip_style)

		var e_icon = Label.new()
		e_icon.text = "🎒"
		e_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		e_icon.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		e_icon.add_theme_font_size_override("font_size", 30)
		e_icon.set_anchors_preset(Control.PRESET_FULL_RECT)
		empty_icon_panel.add_child(e_icon)
		empty_top.add_child(empty_icon_panel)

		var empty_meta = VBoxContainer.new()
		empty_meta.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		empty_meta.add_theme_constant_override("separation", 2)

		var e_title = Label.new()
		e_title.text = "Ô Hành Trang Trống"
		e_title.add_theme_font_size_override("font_size", 16)
		e_title.add_theme_color_override("font_color", Color(0.85, 0.85, 0.90))
		empty_meta.add_child(e_title)

		var e_sub = Label.new()
		e_sub.text = "[Dung lượng khả dụng]"
		e_sub.add_theme_font_size_override("font_size", 11)
		e_sub.add_theme_color_override("font_color", Color(0.55, 0.55, 0.65))
		empty_meta.add_child(e_sub)
		empty_top.add_child(empty_meta)
		inspector_vbox.add_child(empty_top)

		var sep = HSeparator.new()
		sep.modulate = Color(0.5, 0.45, 0.6, 0.3)
		inspector_vbox.add_child(sep)

		var lore_panel = PanelContainer.new()
		lore_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
		var lp_style = StyleBoxFlat.new()
		lp_style.bg_color = Color(0.05, 0.04, 0.08, 0.85)
		lp_style.corner_radius_top_left = 6
		lp_style.corner_radius_top_right = 6
		lp_style.corner_radius_bottom_right = 6
		lp_style.corner_radius_bottom_left = 6
		lp_style.content_margin_left = 12
		lp_style.content_margin_right = 12
		lp_style.content_margin_top = 10
		lp_style.content_margin_bottom = 10
		lore_panel.add_theme_stylebox_override("panel", lp_style)

		var lore_vbox = VBoxContainer.new()
		lore_vbox.add_theme_constant_override("separation", 8)
		var desc_lbl = Label.new()
		desc_lbl.text = "Ô này hiện chưa chứa vật phẩm. Tướng Quân có thể tham gia các trận chiến 2v2, hoàn thành Quân Lệnh Triều Đình hoặc đổi bổng lộc tại Trân Bảo Các để thu thập thêm nhiều bảo vật."
		desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		desc_lbl.add_theme_font_size_override("font_size", 12)
		desc_lbl.add_theme_color_override("font_color", Color(0.75, 0.75, 0.82))
		lore_vbox.add_child(desc_lbl)
		lore_panel.add_child(lore_vbox)
		inspector_vbox.add_child(lore_panel)

		var act_vbox = VBoxContainer.new()
		act_vbox.add_theme_constant_override("separation", 6)

		var shop_btn = Button.new()
		shop_btn.text = "🛒 VÀO TRÂN BẢO CÁC"
		shop_btn.custom_minimum_size = Vector2(0, 36)
		_style_white_gold_button(shop_btn, 6, 2, Vector2(0, 1))
		shop_btn.pressed.connect(func():
			AudioManager.play_card_select()
			_show_modal("TRÂN BẢO CÁC", _build_shop_content())
		)
		act_vbox.add_child(shop_btn)

		var q_btn = Button.new()
		q_btn.text = "📜 QUÂN LỆNH TRIỀU ĐÌNH"
		q_btn.custom_minimum_size = Vector2(0, 34)
		_style_white_gold_button(q_btn, 6, 2, Vector2(0, 1))
		q_btn.pressed.connect(func():
			AudioManager.play_card_select()
			_open_quests_modal()
		)
		act_vbox.add_child(q_btn)

		inspector_vbox.add_child(act_vbox)
		return

	# --- Occupied item inspector ---
	var item_top = HBoxContainer.new()
	item_top.add_theme_constant_override("separation", 12)

	var icon_panel = PanelContainer.new()
	icon_panel.custom_minimum_size = Vector2(64, 64)
	var ip_style = StyleBoxFlat.new()
	ip_style.bg_color = Color(0.14, 0.11, 0.18, 0.95)
	ip_style.border_width_left = 2
	ip_style.border_width_top = 2
	ip_style.border_width_right = 2
	ip_style.border_width_bottom = 2
	var r_col: Color = item.get("rarity_color", Color(0.85, 0.70, 0.25))
	ip_style.border_color = r_col
	ip_style.corner_radius_top_left = 8
	ip_style.corner_radius_top_right = 8
	ip_style.corner_radius_bottom_right = 8
	ip_style.corner_radius_bottom_left = 8
	ip_style.shadow_color = Color(r_col.r, r_col.g, r_col.b, 0.4)
	ip_style.shadow_size = 6
	icon_panel.add_theme_stylebox_override("panel", ip_style)

	var insp_tex = item.get("texture", null)
	if insp_tex is Texture2D:
		var insp_rect = TextureRect.new()
		insp_rect.texture = insp_tex
		insp_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		insp_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		insp_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
		insp_rect.offset_left = 4
		insp_rect.offset_top = 4
		insp_rect.offset_right = -4
		insp_rect.offset_bottom = -4
		icon_panel.add_child(insp_rect)

		var insp_tag := str(item.get("icon", ""))
		if str(item.get("item_type", "")) == "hero_shard" or not insp_tag.is_empty():
			var corner_tag = Label.new()
			corner_tag.text = insp_tag if not insp_tag.is_empty() else "🧩"
			corner_tag.set_anchors_preset(Control.PRESET_TOP_RIGHT)
			corner_tag.offset_left = -18
			corner_tag.offset_top = 1
			corner_tag.offset_right = -2
			corner_tag.add_theme_font_size_override("font_size", 11)
			icon_panel.add_child(corner_tag)
	else:
		var i_icon = Label.new()
		i_icon.text = str(item.get("icon", "📦"))
		i_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		i_icon.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		i_icon.add_theme_font_size_override("font_size", 32)
		i_icon.set_anchors_preset(Control.PRESET_FULL_RECT)
		icon_panel.add_child(i_icon)
	item_top.add_child(icon_panel)

	var item_meta = VBoxContainer.new()
	item_meta.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	item_meta.add_theme_constant_override("separation", 2)

	var name_lbl = Label.new()
	name_lbl.text = str(item.get("name", "Vật phẩm"))
	name_lbl.add_theme_font_size_override("font_size", 16)
	name_lbl.add_theme_color_override("font_color", r_col)
	item_meta.add_child(name_lbl)

	var sub_lbl = Label.new()
	sub_lbl.text = "[%s · %s]" % [str(item.get("category_name", "Vật phẩm")), str(item.get("rarity_name", "Thường"))]
	sub_lbl.add_theme_font_size_override("font_size", 11)
	sub_lbl.add_theme_color_override("font_color", Color(0.75, 0.70, 0.85))
	item_meta.add_child(sub_lbl)

	var cnt_val = int(item.get("count", 1))
	var count_disp = _format_number(cnt_val) if cnt_val > 999 else ("x%d" % cnt_val)
	var qty_lbl = Label.new()
	qty_lbl.text = "📦 Đang có: %s" % count_disp
	qty_lbl.add_theme_font_size_override("font_size", 12)
	qty_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45))
	item_meta.add_child(qty_lbl)

	item_top.add_child(item_meta)
	inspector_vbox.add_child(item_top)

	var sep = HSeparator.new()
	sep.modulate = Color(0.85, 0.70, 0.25, 0.4)
	inspector_vbox.add_child(sep)

	# Lore & Usage Tip
	var lore_panel = PanelContainer.new()
	lore_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var lp_style = StyleBoxFlat.new()
	lp_style.bg_color = Color(0.05, 0.04, 0.08, 0.85)
	lp_style.corner_radius_top_left = 6
	lp_style.corner_radius_top_right = 6
	lp_style.corner_radius_bottom_right = 6
	lp_style.corner_radius_bottom_left = 6
	lp_style.content_margin_left = 12
	lp_style.content_margin_right = 12
	lp_style.content_margin_top = 10
	lp_style.content_margin_bottom = 10
	lore_panel.add_theme_stylebox_override("panel", lp_style)

	var lore_vbox = VBoxContainer.new()
	lore_vbox.add_theme_constant_override("separation", 6)

	var desc_lbl = Label.new()
	desc_lbl.text = str(item.get("desc", ""))
	desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc_lbl.add_theme_font_size_override("font_size", 12)
	desc_lbl.add_theme_color_override("font_color", Color(0.88, 0.88, 0.92))
	lore_vbox.add_child(desc_lbl)

	if str(item.get("item_type", "")) == "hero_shard":
		var det_hid := int(item.get("hero_id", 0))
		var det_cnt := int(item.get("count", 0))
		var det_is_max := bool(item.get("is_max_level", false))
		var det_req_lv2 := AuthManager.UPGRADE_LV2_SHARDS_COST if AuthManager else 100
		var det_fee := AuthManager.UPGRADE_LV2_SILVER_COST if AuthManager else 50000
		var det_cur_sil := AuthManager.current_silver if AuthManager else 0

		lore_vbox.add_child(_build_shard_progress_bar(det_cnt, det_req_lv2, 18.0, true, det_is_max, false))

		var bonus_card = PanelContainer.new()
		var bc_s = StyleBoxFlat.new()
		bc_s.bg_color = Color(0.10, 0.12, 0.22, 0.94)
		bc_s.border_color = Color(0.95, 0.80, 0.32, 0.7) if (det_is_max or det_cnt >= det_req_lv2) else Color(0.38, 0.68, 0.92, 0.5)
		bc_s.border_width_left = 1
		bc_s.border_width_top = 1
		bc_s.border_width_right = 1
		bc_s.border_width_bottom = 1
		bc_s.corner_radius_top_left = 6
		bc_s.corner_radius_top_right = 6
		bc_s.corner_radius_bottom_right = 6
		bc_s.corner_radius_bottom_left = 6
		bc_s.content_margin_left = 8
		bc_s.content_margin_right = 8
		bc_s.content_margin_top = 6
		bc_s.content_margin_bottom = 6
		bonus_card.add_theme_stylebox_override("panel", bc_s)
		var bc_lbl = Label.new()
		if det_is_max:
			bc_lbl.text = "👑 Cấp hiện tại: LEVEL 2\nLượt đầu đã kích hoạt: rút thêm 1 lá và giữ thêm 1 lá."
			bc_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.48, 1.0))
		else:
			bc_lbl.text = "⬆️ Đột phá Lv.2: lượt đầu rút thêm 1 lá và tăng giới hạn giữ bài +1\n💰 Phí: 100 Mảnh + %s Bạc (Đang có: %s Bạc)" % [_format_number(det_fee), _format_number(det_cur_sil)]
			bc_lbl.add_theme_color_override("font_color", Color(0.76, 0.94, 1.0, 1.0))
		bc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		bc_lbl.add_theme_font_size_override("font_size", 11)
		bonus_card.add_child(bc_lbl)
		lore_vbox.add_child(bonus_card)

	var tip_lbl = Label.new()
	tip_lbl.text = str(item.get("usage_tip", ""))
	tip_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	tip_lbl.add_theme_font_size_override("font_size", 11)
	tip_lbl.add_theme_color_override("font_color", Color(0.65, 0.78, 0.92))
	lore_vbox.add_child(tip_lbl)

	lore_panel.add_child(lore_vbox)
	inspector_vbox.add_child(lore_panel)

	# Dynamic Action Buttons
	var act_vbox = VBoxContainer.new()
	act_vbox.add_theme_constant_override("separation", 6)

	var item_id: String = str(item.get("id", ""))
	match item_id:
		"hero_ticket":
			var tickets = int(item.get("count", 0))
			var s1_btn = Button.new()
			s1_btn.custom_minimum_size = Vector2(0, 36)
			if tickets > 0:
				s1_btn.text = "Chiêu mộ · 1 vé"
				var s1_style = StyleBoxFlat.new()
				s1_style.bg_color = Color(0.92, 0.75, 0.22, 1.0)
				s1_style.corner_radius_top_left = 6
				s1_style.corner_radius_top_right = 6
				s1_style.corner_radius_bottom_right = 6
				s1_style.corner_radius_bottom_left = 6
				s1_style.shadow_color = Color(0.92, 0.75, 0.22, 0.4)
				s1_style.shadow_size = 4
				s1_btn.add_theme_stylebox_override("normal", s1_style)
				s1_btn.add_theme_stylebox_override("hover", s1_style)
				s1_btn.add_theme_color_override("font_color", Color(0.1, 0.08, 0.02, 1.0))
				s1_btn.pressed.connect(func():
					AudioManager.play_card_select()
					_execute_gacha_summon(1, true)
				)
			else:
				s1_btn.text = "⛩️ DÙNG (CẦN 1 VÉ)"
				s1_btn.disabled = true
				var dis_style = StyleBoxFlat.new()
				dis_style.bg_color = Color(0.16, 0.14, 0.20, 0.7)
				dis_style.corner_radius_top_left = 6
				dis_style.corner_radius_top_right = 6
				dis_style.corner_radius_bottom_right = 6
				dis_style.corner_radius_bottom_left = 6
				s1_btn.add_theme_stylebox_override("disabled", dis_style)
				s1_btn.add_theme_color_override("font_color_disabled", Color(0.55, 0.55, 0.60))
			act_vbox.add_child(s1_btn)

			if tickets >= 10:
				var s10_btn = Button.new()
				s10_btn.custom_minimum_size = Vector2(0, 34)
				s10_btn.text = "🌟 QUAY 10 VÉ"
				var s10_style = StyleBoxFlat.new()
				s10_style.bg_color = Color(0.85, 0.35, 0.20, 1.0)
				s10_style.corner_radius_top_left = 6
				s10_style.corner_radius_top_right = 6
				s10_style.corner_radius_bottom_right = 6
				s10_style.corner_radius_bottom_left = 6
				s10_style.shadow_color = Color(0.85, 0.35, 0.20, 0.4)
				s10_style.shadow_size = 4
				s10_btn.add_theme_stylebox_override("normal", s10_style)
				s10_btn.add_theme_stylebox_override("hover", s10_style)
				s10_btn.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
				s10_btn.pressed.connect(func():
					AudioManager.play_card_select()
					_execute_gacha_summon(10, true)
				)
				act_vbox.add_child(s10_btn)

			var goto_td = Button.new()
			goto_td.custom_minimum_size = Vector2(0, 32)
			goto_td.text = "⛩️ ĐẾN THẦN ĐIỆN"
			_style_white_gold_button(goto_td, 6, 2, Vector2(0, 1))
			goto_td.pressed.connect(func():
				AudioManager.play_card_select()
				if is_instance_valid(modal_overlay): modal_overlay.visible = false
				_show_fullscreen_than_dien()
			)
			act_vbox.add_child(goto_td)

			var shop_btn = Button.new()
			shop_btn.custom_minimum_size = Vector2(0, 32)
			shop_btn.text = "🛒 MUA THÊM VÉ TẠI SHOP"
			_style_white_gold_button(shop_btn, 6, 2, Vector2(0, 1))
			shop_btn.pressed.connect(func():
				AudioManager.play_card_select()
				_show_modal("TRÂN BẢO CÁC", _build_shop_content())
			)
			act_vbox.add_child(shop_btn)

		"skin_ticket":
			var open_heroes = Button.new()
			open_heroes.custom_minimum_size = Vector2(0, 36)
			open_heroes.text = "👘 KHO TRANG PHỤC TƯỚNG"
			var sh_style = StyleBoxFlat.new()
			sh_style.bg_color = Color(0.55, 0.25, 0.70, 1.0)
			sh_style.corner_radius_top_left = 6
			sh_style.corner_radius_top_right = 6
			sh_style.corner_radius_bottom_right = 6
			sh_style.corner_radius_bottom_left = 6
			sh_style.shadow_color = Color(0.55, 0.25, 0.70, 0.4)
			sh_style.shadow_size = 4
			open_heroes.add_theme_stylebox_override("normal", sh_style)
			open_heroes.add_theme_stylebox_override("hover", sh_style)
			open_heroes.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
			open_heroes.pressed.connect(func():
				AudioManager.play_card_select()
				if is_instance_valid(modal_overlay): modal_overlay.visible = false
				_show_fullscreen_heroes()
			)
			act_vbox.add_child(open_heroes)

			var goto_td = Button.new()
			goto_td.custom_minimum_size = Vector2(0, 32)
			goto_td.text = "⛩️ ĐẾN THẦN ĐIỆN"
			_style_white_gold_button(goto_td, 6, 2, Vector2(0, 1))
			goto_td.pressed.connect(func():
				AudioManager.play_card_select()
				if is_instance_valid(modal_overlay): modal_overlay.visible = false
				_show_fullscreen_than_dien()
			)
			act_vbox.add_child(goto_td)

			var shop_btn = Button.new()
			shop_btn.custom_minimum_size = Vector2(0, 32)
			shop_btn.text = "🛒 MUA VÉ TẠI SHOP"
			_style_white_gold_button(shop_btn, 6, 2, Vector2(0, 1))
			shop_btn.pressed.connect(func():
				AudioManager.play_card_select()
				_show_modal("TRÂN BẢO CÁC", _build_shop_content())
			)
			act_vbox.add_child(shop_btn)

		"silver":
			var shop_btn = Button.new()
			shop_btn.custom_minimum_size = Vector2(0, 36)
			shop_btn.text = "🛒 VÀO TRÂN BẢO CÁC (ĐỔI VÉ)"
			var sb_style = StyleBoxFlat.new()
			sb_style.bg_color = Color(0.92, 0.75, 0.22, 1.0)
			sb_style.corner_radius_top_left = 6
			sb_style.corner_radius_top_right = 6
			sb_style.corner_radius_bottom_right = 6
			sb_style.corner_radius_bottom_left = 6
			shop_btn.add_theme_stylebox_override("normal", sb_style)
			shop_btn.add_theme_color_override("font_color", Color(0.1, 0.08, 0.02, 1.0))
			shop_btn.pressed.connect(func():
				AudioManager.play_card_select()
				_show_modal("TRÂN BẢO CÁC", _build_shop_content())
			)
			act_vbox.add_child(shop_btn)

			var q_btn = Button.new()
			q_btn.custom_minimum_size = Vector2(0, 32)
			q_btn.text = "📜 LÀM QUÂN LỆNH (KIẾM BẠC)"
			_style_white_gold_button(q_btn, 6, 2, Vector2(0, 1))
			q_btn.pressed.connect(func():
				AudioManager.play_card_select()
				_open_quests_modal()
			)
			act_vbox.add_child(q_btn)

		"gold":
			var shop_btn = Button.new()
			shop_btn.custom_minimum_size = Vector2(0, 36)
			shop_btn.text = "🛒 VÀO TRÂN BẢO CÁC"
			var gb_style = StyleBoxFlat.new()
			gb_style.bg_color = Color(0.18, 0.55, 0.75, 1.0)
			gb_style.corner_radius_top_left = 6
			gb_style.corner_radius_top_right = 6
			gb_style.corner_radius_bottom_right = 6
			gb_style.corner_radius_bottom_left = 6
			shop_btn.add_theme_stylebox_override("normal", gb_style)
			shop_btn.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
			shop_btn.pressed.connect(func():
				AudioManager.play_card_select()
				_show_modal("TRÂN BẢO CÁC", _build_shop_content())
			)
			act_vbox.add_child(shop_btn)

			var checkin_btn = Button.new()
			checkin_btn.custom_minimum_size = Vector2(0, 32)
			checkin_btn.text = "📅 LỊCH ĐIỂM DANH THÁNG"
			_style_white_gold_button(checkin_btn, 6, 2, Vector2(0, 1))
			checkin_btn.pressed.connect(func():
				AudioManager.play_card_select()
				_show_monthly_checkin_modal()
			)
			act_vbox.add_child(checkin_btn)

	if str(item.get("item_type", "")) == "hero_shard":
		var sh_id := int(item.get("hero_id", 0))
		var sh_count := int(item.get("count", 0))
		var req_shards: int = AuthManager.SHARDS_TO_HERO_TICKET if AuthManager else 30
		var up_info: Dictionary = item.get("upgrade_info", AuthManager.can_upgrade_hero_to_lv2(sh_id) if AuthManager else {})
		var can_up_lv2: bool = bool(up_info.get("can_upgrade", false))
		var is_max_lv: bool = bool(up_info.get("is_max_level", false))

		# Primary Action: Upgrade Hero to Level 2
		var up_btn = Button.new()
		up_btn.custom_minimum_size = Vector2(0, 38)
		if is_max_lv:
			up_btn.text = "👑 ĐÃ ĐẠT LEVEL 2 (LƯỢT ĐẦU +1 LÁ · GIỮ BÀI +1)"
			up_btn.disabled = true
			var max_st = StyleBoxFlat.new()
			max_st.bg_color = Color(0.24, 0.12, 0.36, 0.95)
			max_st.border_color = Color(0.95, 0.80, 0.32, 0.8)
			max_st.border_width_left = 1
			max_st.border_width_top = 1
			max_st.border_width_right = 1
			max_st.border_width_bottom = 1
			max_st.corner_radius_top_left = 6
			max_st.corner_radius_top_right = 6
			max_st.corner_radius_bottom_right = 6
			max_st.corner_radius_bottom_left = 6
			up_btn.add_theme_stylebox_override("disabled", max_st)
			up_btn.add_theme_color_override("font_color_disabled", Color(1.0, 0.90, 0.45))
			up_btn.add_theme_font_size_override("font_size", 11)
		elif can_up_lv2 and AuthManager:
			up_btn.text = "⬆️ NÂNG TƯỚNG LÊN LEVEL 2 (-100 MẢNH, -50,000 BẠC)"
			var up_style = StyleBoxFlat.new()
			up_style.bg_color = Color(0.92, 0.72, 0.16, 1.0)
			up_style.border_color = Color(1.0, 0.92, 0.55, 1.0)
			up_style.border_width_left = 2
			up_style.border_width_top = 2
			up_style.border_width_right = 2
			up_style.border_width_bottom = 2
			up_style.corner_radius_top_left = 6
			up_style.corner_radius_top_right = 6
			up_style.corner_radius_bottom_right = 6
			up_style.corner_radius_bottom_left = 6
			up_btn.add_theme_stylebox_override("normal", up_style)
			up_btn.add_theme_stylebox_override("hover", up_style)
			up_btn.add_theme_color_override("font_color", Color(0.10, 0.06, 0.0, 1.0))
			up_btn.add_theme_font_size_override("font_size", 11)
			up_btn.pressed.connect(func():
				_execute_hero_lv2_upgrade(sh_id)
			)
		else:
			up_btn.text = "🔒 NÂNG LEVEL 2 (%s)" % str(up_info.get("reason", "Cần 100 Mảnh + 50,000 Bạc"))
			up_btn.disabled = true
			var dis_up = StyleBoxFlat.new()
			dis_up.bg_color = Color(0.14, 0.13, 0.20, 0.78)
			dis_up.corner_radius_top_left = 6
			dis_up.corner_radius_top_right = 6
			dis_up.corner_radius_bottom_right = 6
			dis_up.corner_radius_bottom_left = 6
			up_btn.add_theme_stylebox_override("disabled", dis_up)
			up_btn.add_theme_color_override("font_color_disabled", Color(0.62, 0.66, 0.76))
			up_btn.add_theme_font_size_override("font_size", 11)
		act_vbox.add_child(up_btn)

		# Secondary compact row: Ticket exchange + Hero Detail / Thần Điện
		var sec_row = HBoxContainer.new()
		sec_row.add_theme_constant_override("separation", 6)

		var ex_btn = Button.new()
		ex_btn.size_flags_horizontal = SIZE_EXPAND_FILL
		ex_btn.custom_minimum_size = Vector2(0, 32)
		if sh_count >= req_shards and AuthManager:
			ex_btn.text = "📜 ĐỔI %d MẢNH → 1 VÉ" % req_shards
			var ex_style = StyleBoxFlat.new()
			ex_style.bg_color = Color(0.16, 0.48, 0.78, 1.0)
			ex_style.corner_radius_top_left = 6
			ex_style.corner_radius_top_right = 6
			ex_style.corner_radius_bottom_right = 6
			ex_style.corner_radius_bottom_left = 6
			ex_btn.add_theme_stylebox_override("normal", ex_style)
			ex_btn.add_theme_stylebox_override("hover", ex_style)
			ex_btn.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
			ex_btn.add_theme_font_size_override("font_size", 11)
			ex_btn.pressed.connect(func():
				var res := AuthManager.exchange_hero_shards_for_ticket(sh_id, 1)
				if res.get("ok", false):
					AudioManager.play_victory()
					_refresh_user_profile_ui()
					_refresh_inventory_content()
				else:
					AudioManager.play_parry()
			)
		else:
			ex_btn.text = "📜 ĐỔI VÉ (%d/%d)" % [sh_count, req_shards]
			ex_btn.disabled = true
			var dis_ex = StyleBoxFlat.new()
			dis_ex.bg_color = Color(0.16, 0.14, 0.20, 0.7)
			dis_ex.corner_radius_top_left = 6
			dis_ex.corner_radius_top_right = 6
			dis_ex.corner_radius_bottom_right = 6
			dis_ex.corner_radius_bottom_left = 6
			ex_btn.add_theme_stylebox_override("disabled", dis_ex)
			ex_btn.add_theme_color_override("font_color_disabled", Color(0.58, 0.62, 0.72))
			ex_btn.add_theme_font_size_override("font_size", 11)
		sec_row.add_child(ex_btn)

		var inspect_hero_btn = Button.new()
		inspect_hero_btn.custom_minimum_size = Vector2(110, 32)
		inspect_hero_btn.text = "👁️ XEM TƯỚNG"
		_style_white_gold_button(inspect_hero_btn, 6, 2, Vector2(0, 1))
		inspect_hero_btn.add_theme_font_size_override("font_size", 11)
		var captured_sh_hero: Dictionary = item.get("hero_data", HeroDatabase.get_hero(sh_id) if HeroDatabase else {})
		inspect_hero_btn.pressed.connect(func():
			AudioManager.play_card_select()
			if is_instance_valid(modal_overlay):
				_show_hero_detail_popup(captured_sh_hero, HeroDatabase.is_hero_owned(sh_id) if HeroDatabase else true, modal_overlay, "upgrade")
		)
		sec_row.add_child(inspect_hero_btn)
		act_vbox.add_child(sec_row)

	inspector_vbox.add_child(act_vbox)

func _build_shop_content() -> Control:
	var root = VBoxContainer.new()
	root.custom_minimum_size = Vector2(1040, 560)
	root.size_flags_horizontal = SIZE_EXPAND_FILL
	root.size_flags_vertical = SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 10)

	# 1. Top Balance & Treasury Bar (Thanh Ngân Khố Hoàng Gia)
	var balance_panel = PanelContainer.new()
	var bp_style = StyleBoxFlat.new()
	bp_style.bg_color = Color(0.10, 0.08, 0.14, 0.96)
	bp_style.border_width_left = 1
	bp_style.border_width_top = 1
	bp_style.border_width_right = 1
	bp_style.border_width_bottom = 1
	bp_style.border_color = Color(0.96, 0.80, 0.30, 0.90)
	bp_style.corner_radius_top_left = 10
	bp_style.corner_radius_top_right = 10
	bp_style.corner_radius_bottom_right = 10
	bp_style.corner_radius_bottom_left = 10
	bp_style.content_margin_left = 16
	bp_style.content_margin_right = 16
	bp_style.content_margin_top = 8
	bp_style.content_margin_bottom = 8
	bp_style.shadow_color = Color(0.95, 0.70, 0.20, 0.25)
	bp_style.shadow_size = 8
	bp_style.shadow_offset = Vector2(0, 2)
	balance_panel.add_theme_stylebox_override("panel", bp_style)
	root.add_child(balance_panel)

	var b_hbox = HBoxContainer.new()
	b_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	b_hbox.add_theme_constant_override("separation", 28)
	balance_panel.add_child(b_hbox)

	var s_val_lbl = Label.new()
	s_val_lbl.text = "🪙 Bạc: %s" % _format_number(AuthManager.current_silver if AuthManager else current_silver)
	s_val_lbl.add_theme_font_size_override("font_size", 13)
	s_val_lbl.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))
	b_hbox.add_child(s_val_lbl)

	var t_val_lbl = Label.new()
	t_val_lbl.text = "🎫 Vé Tướng: %s" % _format_number(AuthManager.current_hero_tickets if AuthManager else current_hero_tickets)
	t_val_lbl.add_theme_font_size_override("font_size", 13)
	t_val_lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.35, 1.0))
	b_hbox.add_child(t_val_lbl)

	var skin_val_lbl = Label.new()
	skin_val_lbl.text = "👘 Vé Skin: %s" % _format_number(AuthManager.current_skin_tickets if AuthManager else current_skin_tickets)
	skin_val_lbl.add_theme_font_size_override("font_size", 13)
	skin_val_lbl.add_theme_color_override("font_color", Color(0.85, 0.60, 1.0, 1.0))
	b_hbox.add_child(skin_val_lbl)

	var g_val_lbl = Label.new()
	g_val_lbl.text = "💎 Kim Cương: %s" % _format_number(AuthManager.current_gold if AuthManager else current_gold)
	g_val_lbl.add_theme_font_size_override("font_size", 13)
	g_val_lbl.add_theme_color_override("font_color", Color(0.20, 0.85, 1.0, 1.0))
	b_hbox.add_child(g_val_lbl)

	# 2. Status / Feedback Message Bar
	var status_panel = PanelContainer.new()
	var sp_style = StyleBoxFlat.new()
	sp_style.bg_color = Color(0.12, 0.09, 0.16, 0.85)
	sp_style.border_width_left = 1
	sp_style.border_width_top = 1
	sp_style.border_width_right = 1
	sp_style.border_width_bottom = 1
	sp_style.border_color = Color(0.35, 0.30, 0.45, 0.60)
	sp_style.corner_radius_top_left = 6
	sp_style.corner_radius_top_right = 6
	sp_style.corner_radius_bottom_right = 6
	sp_style.corner_radius_bottom_left = 6
	sp_style.content_margin_left = 12
	sp_style.content_margin_right = 12
	sp_style.content_margin_top = 5
	sp_style.content_margin_bottom = 5
	status_panel.add_theme_stylebox_override("panel", sp_style)
	root.add_child(status_panel)

	var status_lbl = Label.new()
	status_lbl.text = "🏛️ Trân Bảo Các Triều Đình: Nơi cung ứng Lệnh Bài Triệu Hồi Danh Tướng & Lệnh Phù Trang Phục Thần Điện."
	status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	status_lbl.add_theme_font_size_override("font_size", 11)
	status_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	status_panel.add_child(status_lbl)

	var update_balances = func():
		var sil = AuthManager.current_silver if AuthManager else current_silver
		var tic = AuthManager.current_hero_tickets if AuthManager else current_hero_tickets
		var stic = AuthManager.current_skin_tickets if AuthManager else current_skin_tickets
		var gol = AuthManager.current_gold if AuthManager else current_gold
		s_val_lbl.text = "🪙 Bạc: %s" % _format_number(sil)
		t_val_lbl.text = "🎫 Vé Tướng: %s" % _format_number(tic)
		skin_val_lbl.text = "👘 Vé Skin: %s" % _format_number(stic)
		g_val_lbl.text = "💎 Kim Cương: %s" % _format_number(gol)
		current_silver = sil
		current_hero_tickets = tic
		current_skin_tickets = stic
		current_gold = gol
		if is_instance_valid(silver_label):
			silver_label.text = _format_number(sil)
		if is_instance_valid(gold_label):
			gold_label.text = _format_number(gol)

	# 3. Scroll Container for Shop Items
	var scroll = ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(1040, 440)
	scroll.size_flags_horizontal = SIZE_EXPAND_FILL
	scroll.size_flags_vertical = SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	root.add_child(scroll)

	var scroll_vbox = VBoxContainer.new()
	scroll_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
	scroll_vbox.add_theme_constant_override("separation", 14)
	scroll.add_child(scroll_vbox)

	# --- MỤC 1: VÉ TRIỆU HỒI DANH TƯỚNG (THẦN ĐIỆN) ---
	var sec1_header = PanelContainer.new()
	var s1_style = StyleBoxFlat.new()
	s1_style.bg_color = Color(0.20, 0.13, 0.07, 0.90)
	s1_style.border_width_left = 3
	s1_style.border_color = Color(1.0, 0.85, 0.25, 1.0)
	s1_style.corner_radius_top_left = 6
	s1_style.corner_radius_bottom_left = 6
	s1_style.content_margin_left = 12
	s1_style.content_margin_right = 12
	s1_style.content_margin_top = 5
	s1_style.content_margin_bottom = 5
	sec1_header.add_theme_stylebox_override("panel", s1_style)

	var s1_hbox = HBoxContainer.new()
	var sec1_lbl = Label.new()
	sec1_lbl.text = "🎫 LỆNH BÀI TRIỆU HỒI DANH TƯỚNG (THẦN ĐIỆN)"
	sec1_lbl.add_theme_font_size_override("font_size", 13)
	sec1_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0))
	s1_hbox.add_child(sec1_lbl)

	var s1_sp = Control.new()
	s1_sp.size_flags_horizontal = SIZE_EXPAND_FILL
	s1_hbox.add_child(s1_sp)

	var sec1_hint = Label.new()
	sec1_hint.text = "Chiêu mộ & Triệu hồi 50 Danh Tướng Hào Kiệt Đại Việt"
	sec1_hint.add_theme_font_size_override("font_size", 11)
	sec1_hint.add_theme_color_override("font_color", Color(0.85, 0.75, 0.60, 0.85))
	s1_hbox.add_child(sec1_hint)
	sec1_header.add_child(s1_hbox)
	scroll_vbox.add_child(sec1_header)

	var grid_tickets = GridContainer.new()
	grid_tickets.columns = 3
	grid_tickets.add_theme_constant_override("h_separation", 12)
	grid_tickets.add_theme_constant_override("v_separation", 8)
	scroll_vbox.add_child(grid_tickets)

	var hero_packs = [
		{
			"id": "hero_pack_1",
			"name": "1 Vé Triệu Hồi",
			"icon": "🎫",
			"badge": "✦ ĐƠN LỆNH",
			"badge_color": Color(0.70, 0.85, 1.0, 1.0),
			"badge_bg": Color(0.12, 0.18, 0.28, 0.9),
			"sub": "Chiêu mộ 1 Danh Tướng tại Thần Điện",
			"strike": "",
			"cost_silver": 25000,
			"tickets": 1,
			"cost_desc": "25.000 Bạc"
		},
		{
			"id": "hero_pack_5",
			"name": "5 Vé Triệu Hồi",
			"icon": "🎟️",
			"badge": "🔥 GIẢM 15K",
			"badge_color": Color(1.0, 0.60, 0.20, 1.0),
			"badge_bg": Color(0.28, 0.10, 0.05, 0.95),
			"sub": "Đủ 1 lượt Quay 5 Tướng liên hoàn",
			"strike": "Gốc: 125.000",
			"cost_silver": 110000,
			"tickets": 5,
			"cost_desc": "110.000 Bạc"
		},
		{
			"id": "hero_pack_10",
			"name": "10 Vé Triệu Hồi",
			"icon": "⛩️",
			"badge": "👑 GIẢM 35K",
			"badge_color": Color(1.0, 0.85, 0.25, 1.0),
			"badge_bg": Color(0.30, 0.20, 0.05, 0.95),
			"sub": "Đại gói chiêu binh khai sáng triều đại",
			"strike": "Gốc: 250.000",
			"cost_silver": 215000,
			"tickets": 10,
			"cost_desc": "215.000 Bạc"
		}
	]

	for hp in hero_packs:
		var card = PanelContainer.new()
		card.custom_minimum_size = Vector2(330, 86)
		card.size_flags_horizontal = SIZE_EXPAND_FILL
		var cs = StyleBoxFlat.new()
		cs.bg_color = Color(0.14, 0.10, 0.07, 0.96)
		cs.border_width_left = 1
		cs.border_width_top = 1
		cs.border_width_right = 1
		cs.border_width_bottom = 1
		cs.border_color = Color(0.96, 0.78, 0.28, 0.85)
		cs.corner_radius_top_left = 8
		cs.corner_radius_top_right = 8
		cs.corner_radius_bottom_right = 8
		cs.corner_radius_bottom_left = 8
		cs.shadow_color = Color(0.95, 0.65, 0.15, 0.15)
		cs.shadow_size = 5
		cs.shadow_offset = Vector2(0, 2)
		cs.content_margin_left = 10
		cs.content_margin_right = 10
		cs.content_margin_top = 6
		cs.content_margin_bottom = 6
		card.add_theme_stylebox_override("panel", cs)

		var chbox = HBoxContainer.new()
		chbox.alignment = BoxContainer.ALIGNMENT_CENTER
		chbox.add_theme_constant_override("separation", 10)
		card.add_child(chbox)

		# Left: Icon & Badge
		var left_vbox = VBoxContainer.new()
		left_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		left_vbox.custom_minimum_size = Vector2(64, 0)
		left_vbox.add_theme_constant_override("separation", 2)

		var icon = Label.new()
		icon.text = hp["icon"]
		icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		icon.add_theme_font_size_override("font_size", 22)
		left_vbox.add_child(icon)

		var b_panel = PanelContainer.new()
		var bps = StyleBoxFlat.new()
		bps.bg_color = hp["badge_bg"]
		bps.border_width_left = 1
		bps.border_width_top = 1
		bps.border_width_right = 1
		bps.border_width_bottom = 1
		bps.border_color = hp["badge_color"]
		bps.corner_radius_top_left = 4
		bps.corner_radius_top_right = 4
		bps.corner_radius_bottom_right = 4
		bps.corner_radius_bottom_left = 4
		bps.content_margin_left = 4
		bps.content_margin_right = 4
		bps.content_margin_top = 1
		bps.content_margin_bottom = 1
		b_panel.add_theme_stylebox_override("panel", bps)

		var badge = Label.new()
		badge.text = hp["badge"]
		badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		badge.add_theme_font_size_override("font_size", 8)
		badge.add_theme_color_override("font_color", hp["badge_color"])
		b_panel.add_child(badge)
		left_vbox.add_child(b_panel)
		chbox.add_child(left_vbox)

		# Center: Name, Subtitle, Price
		var mid_vbox = VBoxContainer.new()
		mid_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
		mid_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		mid_vbox.add_theme_constant_override("separation", 2)

		var tname = Label.new()
		tname.text = hp["name"]
		tname.add_theme_font_size_override("font_size", 13)
		tname.add_theme_color_override("font_color", Color(1.0, 0.92, 0.70, 1.0))
		mid_vbox.add_child(tname)

		var sub_l = Label.new()
		sub_l.text = hp["sub"]
		sub_l.add_theme_font_size_override("font_size", 9)
		sub_l.add_theme_color_override("font_color", Color(0.80, 0.80, 0.85, 0.75))
		sub_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		mid_vbox.add_child(sub_l)

		var price_hbox = HBoxContainer.new()
		price_hbox.add_theme_constant_override("separation", 6)

		var price_lbl = Label.new()
		price_lbl.text = "🪙 %s" % hp["cost_desc"]
		price_lbl.add_theme_font_size_override("font_size", 11)
		price_lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.25, 1.0))
		price_hbox.add_child(price_lbl)

		if hp["strike"] != "":
			var strike_lbl = Label.new()
			strike_lbl.text = "(%s)" % hp["strike"]
			strike_lbl.add_theme_font_size_override("font_size", 8.5)
			strike_lbl.add_theme_color_override("font_color", Color(0.65, 0.60, 0.60, 0.8))
			price_hbox.add_child(strike_lbl)

		mid_vbox.add_child(price_hbox)
		chbox.add_child(mid_vbox)

		# Right: Buy Button
		var right_vbox = VBoxContainer.new()
		right_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		right_vbox.custom_minimum_size = Vector2(76, 0)

		var buy_btn = Button.new()
		buy_btn.text = "MUA"
		buy_btn.custom_minimum_size = Vector2(76, 30)
		buy_btn.add_theme_font_size_override("font_size", 11)
		buy_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		_style_bronze_drum_cta(buy_btn)

		var item_silver_cost = int(hp["cost_silver"])
		var item_tickets_gain = int(hp["tickets"])
		var item_name = str(hp["name"])

		buy_btn.pressed.connect(func():
			var cur_s = AuthManager.current_silver if AuthManager else current_silver
			if cur_s < item_silver_cost:
				AudioManager.play_parry()
				status_lbl.text = "⚠️ Không đủ Bạc! Cần %s Bạc để mua %s (Hiện có: %s Bạc)." % [
					_format_number(item_silver_cost),
					item_name,
					_format_number(cur_s)
				]
				status_lbl.add_theme_color_override("font_color", Color(0.95, 0.45, 0.25, 1.0))
				return

			if AuthManager:
				if AuthManager.consume_silver(item_silver_cost):
					AuthManager.add_hero_tickets(item_tickets_gain)
					AudioManager.play_card_draw()
					update_balances.call()
					status_lbl.text = "✅ Mua thành công %s! (+%d Vé Triệu Hồi Tướng) [- %s Bạc]" % [
						item_name, item_tickets_gain, _format_number(item_silver_cost)
					]
					status_lbl.add_theme_color_override("font_color", Color(0.25, 0.85, 0.45, 1.0))
			else:
				current_silver -= item_silver_cost
				current_hero_tickets += item_tickets_gain
				AudioManager.play_card_draw()
				update_balances.call()
				status_lbl.text = "✅ Mua thành công %s! (+%d Vé Triệu Hồi Tướng)" % [item_name, item_tickets_gain]
				status_lbl.add_theme_color_override("font_color", Color(0.25, 0.85, 0.45, 1.0))
		)
		right_vbox.add_child(buy_btn)
		chbox.add_child(right_vbox)

		grid_tickets.add_child(card)

	# --- MỤC 2: VÉ TRIỆU HỒI TRANG PHỤC / SKIN (THẦN ĐIỆN) ---
	var sec2_header = PanelContainer.new()
	var s2_style = StyleBoxFlat.new()
	s2_style.bg_color = Color(0.18, 0.10, 0.26, 0.90)
	s2_style.border_width_left = 3
	s2_style.border_color = Color(0.85, 0.45, 1.0, 1.0)
	s2_style.corner_radius_top_left = 6
	s2_style.corner_radius_bottom_left = 6
	s2_style.content_margin_left = 12
	s2_style.content_margin_right = 12
	s2_style.content_margin_top = 5
	s2_style.content_margin_bottom = 5
	sec2_header.add_theme_stylebox_override("panel", s2_style)

	var s2_hbox = HBoxContainer.new()
	var sec2_lbl = Label.new()
	sec2_lbl.text = "👘 LỆNH PHÙ TRIỆU HỒI TRANG PHỤC (QUAY SKIN THẦN ĐIỆN)"
	sec2_lbl.add_theme_font_size_override("font_size", 13)
	sec2_lbl.add_theme_color_override("font_color", Color(0.92, 0.70, 1.0, 1.0))
	s2_hbox.add_child(sec2_lbl)

	var s2_sp = Control.new()
	s2_sp.size_flags_horizontal = SIZE_EXPAND_FILL
	s2_hbox.add_child(s2_sp)

	var sec2_hint = Label.new()
	sec2_hint.text = "Triệu hồi trang phục thần thoại, mão giáp kim quang & bảo khí"
	sec2_hint.add_theme_font_size_override("font_size", 11)
	sec2_hint.add_theme_color_override("font_color", Color(0.85, 0.75, 0.95, 0.85))
	s2_hbox.add_child(sec2_hint)
	sec2_header.add_child(s2_hbox)
	scroll_vbox.add_child(sec2_header)

	var grid_skins = GridContainer.new()
	grid_skins.columns = 3
	grid_skins.add_theme_constant_override("h_separation", 12)
	grid_skins.add_theme_constant_override("v_separation", 8)
	scroll_vbox.add_child(grid_skins)

	var skin_packs = [
		{
			"id": "skin_pack_1",
			"name": "1 Vé Trang Phục",
			"icon": "👘",
			"badge": "✦ THÁI HƯ PHÙ",
			"badge_color": Color(0.85, 0.65, 1.0, 1.0),
			"badge_bg": Color(0.20, 0.12, 0.30, 0.9),
			"sub": "1 lượt triệu hồi skin thần binh tại Thần Điện",
			"strike": "",
			"cost_silver": 59000,
			"tickets": 1,
			"cost_desc": "59.000 Bạc"
		},
		{
			"id": "skin_pack_5",
			"name": "5 Vé Trang Phục",
			"icon": "🎴",
			"badge": "🔥 TIẾT KIỆM 10K",
			"badge_color": Color(1.0, 0.55, 0.35, 1.0),
			"badge_bg": Color(0.30, 0.10, 0.12, 0.95),
			"sub": "Đủ 1 lượt Quay 5 Skin liên hoàn",
			"strike": "Gốc: 295.000",
			"cost_silver": 285000,
			"tickets": 5,
			"cost_desc": "285.000 Bạc"
		},
		{
			"id": "skin_pack_10",
			"name": "10 Vé Trang Phục",
			"icon": "✨",
			"badge": "👑 TIẾT KIỆM 40K",
			"badge_color": Color(1.0, 0.85, 0.25, 1.0),
			"badge_bg": Color(0.32, 0.18, 0.38, 0.95),
			"sub": "Đại gói thu thập trọn bộ chiến bào thần thoại",
			"strike": "Gốc: 590.000",
			"cost_silver": 550000,
			"tickets": 10,
			"cost_desc": "550.000 Bạc"
		}
	]

	for sp in skin_packs:
		var card = PanelContainer.new()
		card.custom_minimum_size = Vector2(330, 86)
		card.size_flags_horizontal = SIZE_EXPAND_FILL
		var cs = StyleBoxFlat.new()
		cs.bg_color = Color(0.12, 0.08, 0.18, 0.96)
		cs.border_width_left = 1
		cs.border_width_top = 1
		cs.border_width_right = 1
		cs.border_width_bottom = 1
		cs.border_color = Color(0.78, 0.45, 0.98, 0.85)
		cs.corner_radius_top_left = 8
		cs.corner_radius_top_right = 8
		cs.corner_radius_bottom_right = 8
		cs.corner_radius_bottom_left = 8
		cs.shadow_color = Color(0.75, 0.35, 0.95, 0.15)
		cs.shadow_size = 5
		cs.shadow_offset = Vector2(0, 2)
		cs.content_margin_left = 10
		cs.content_margin_right = 10
		cs.content_margin_top = 6
		cs.content_margin_bottom = 6
		card.add_theme_stylebox_override("panel", cs)

		var chbox = HBoxContainer.new()
		chbox.alignment = BoxContainer.ALIGNMENT_CENTER
		chbox.add_theme_constant_override("separation", 10)
		card.add_child(chbox)

		# Left: Icon & Badge
		var left_vbox = VBoxContainer.new()
		left_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		left_vbox.custom_minimum_size = Vector2(64, 0)
		left_vbox.add_theme_constant_override("separation", 2)

		var icon = Label.new()
		icon.text = sp["icon"]
		icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		icon.add_theme_font_size_override("font_size", 22)
		left_vbox.add_child(icon)

		var b_panel = PanelContainer.new()
		var bps = StyleBoxFlat.new()
		bps.bg_color = sp["badge_bg"]
		bps.border_width_left = 1
		bps.border_width_top = 1
		bps.border_width_right = 1
		bps.border_width_bottom = 1
		bps.border_color = sp["badge_color"]
		bps.corner_radius_top_left = 4
		bps.corner_radius_top_right = 4
		bps.corner_radius_bottom_right = 4
		bps.corner_radius_bottom_left = 4
		bps.content_margin_left = 4
		bps.content_margin_right = 4
		bps.content_margin_top = 1
		bps.content_margin_bottom = 1
		b_panel.add_theme_stylebox_override("panel", bps)

		var badge = Label.new()
		badge.text = sp["badge"]
		badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		badge.add_theme_font_size_override("font_size", 8)
		badge.add_theme_color_override("font_color", sp["badge_color"])
		b_panel.add_child(badge)
		left_vbox.add_child(b_panel)
		chbox.add_child(left_vbox)

		# Center: Name, Subtitle, Price
		var mid_vbox = VBoxContainer.new()
		mid_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
		mid_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		mid_vbox.add_theme_constant_override("separation", 2)

		var tname = Label.new()
		tname.text = sp["name"]
		tname.add_theme_font_size_override("font_size", 13)
		tname.add_theme_color_override("font_color", Color(0.95, 0.85, 1.0, 1.0))
		mid_vbox.add_child(tname)

		var sub_l = Label.new()
		sub_l.text = sp["sub"]
		sub_l.add_theme_font_size_override("font_size", 9)
		sub_l.add_theme_color_override("font_color", Color(0.85, 0.80, 0.90, 0.75))
		sub_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		mid_vbox.add_child(sub_l)

		var price_hbox = HBoxContainer.new()
		price_hbox.add_theme_constant_override("separation", 6)

		var price_lbl = Label.new()
		price_lbl.text = "🪙 %s" % sp["cost_desc"]
		price_lbl.add_theme_font_size_override("font_size", 11)
		price_lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.25, 1.0))
		price_hbox.add_child(price_lbl)

		if sp["strike"] != "":
			var strike_lbl = Label.new()
			strike_lbl.text = "(%s)" % sp["strike"]
			strike_lbl.add_theme_font_size_override("font_size", 8.5)
			strike_lbl.add_theme_color_override("font_color", Color(0.65, 0.60, 0.65, 0.8))
			price_hbox.add_child(strike_lbl)

		mid_vbox.add_child(price_hbox)
		chbox.add_child(mid_vbox)

		# Right: Buy Button
		var right_vbox = VBoxContainer.new()
		right_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		right_vbox.custom_minimum_size = Vector2(76, 0)

		var buy_btn = Button.new()
		buy_btn.text = "MUA"
		buy_btn.custom_minimum_size = Vector2(76, 30)
		buy_btn.add_theme_font_size_override("font_size", 11)
		buy_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

		var btn_sb = StyleBoxFlat.new()
		btn_sb.bg_color = Color(0.28, 0.12, 0.38, 0.95)
		btn_sb.border_width_left = 1
		btn_sb.border_width_top = 1
		btn_sb.border_width_right = 1
		btn_sb.border_width_bottom = 1
		btn_sb.border_color = Color(0.85, 0.50, 1.0, 0.9)
		btn_sb.corner_radius_top_left = 6
		btn_sb.corner_radius_top_right = 6
		btn_sb.corner_radius_bottom_right = 6
		btn_sb.corner_radius_bottom_left = 6

		var btn_hover = btn_sb.duplicate() as StyleBoxFlat
		btn_hover.bg_color = Color(0.38, 0.16, 0.50, 1.0)
		btn_hover.border_color = Color(0.98, 0.70, 1.0, 1.0)

		buy_btn.add_theme_stylebox_override("normal", btn_sb)
		buy_btn.add_theme_stylebox_override("hover", btn_hover)
		buy_btn.add_theme_stylebox_override("pressed", btn_hover)
		buy_btn.add_theme_stylebox_override("focus", btn_hover)
		buy_btn.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0, 1.0))

		var item_silver_cost = int(sp["cost_silver"])
		var item_tickets_gain = int(sp["tickets"])
		var item_name = str(sp["name"])

		buy_btn.pressed.connect(func():
			var cur_s = AuthManager.current_silver if AuthManager else current_silver
			if cur_s < item_silver_cost:
				AudioManager.play_parry()
				status_lbl.text = "⚠️ Không đủ Bạc! Cần %s Bạc để mua %s (Hiện có: %s Bạc)." % [
					_format_number(item_silver_cost),
					item_name,
					_format_number(cur_s)
				]
				status_lbl.add_theme_color_override("font_color", Color(0.95, 0.45, 0.25, 1.0))
				return

			if AuthManager:
				if AuthManager.consume_silver(item_silver_cost):
					AuthManager.add_skin_tickets(item_tickets_gain)
					AudioManager.play_card_draw()
					update_balances.call()
					status_lbl.text = "✅ Mua thành công %s! (+%d Vé Trang Phục) [- %s Bạc]" % [
						item_name, item_tickets_gain, _format_number(item_silver_cost)
					]
					status_lbl.add_theme_color_override("font_color", Color(0.35, 0.90, 0.50, 1.0))
			else:
				current_silver -= item_silver_cost
				current_skin_tickets += item_tickets_gain
				AudioManager.play_card_draw()
				update_balances.call()
				status_lbl.text = "✅ Mua thành công %s! (+%d Vé Trang Phục)" % [item_name, item_tickets_gain]
				status_lbl.add_theme_color_override("font_color", Color(0.35, 0.90, 0.50, 1.0))
		)
		right_vbox.add_child(buy_btn)
		chbox.add_child(right_vbox)

		grid_skins.add_child(card)

	# 4. Bottom Navigation Action Row
	var bottom_row = HBoxContainer.new()
	bottom_row.alignment = BoxContainer.ALIGNMENT_CENTER
	bottom_row.add_theme_constant_override("separation", 16)
	root.add_child(bottom_row)

	var go_than_dien_btn = Button.new()
	go_than_dien_btn.text = "⛩️ ĐẾN THẦN ĐIỆN CHIÊU MỘ NGAY"
	go_than_dien_btn.custom_minimum_size = Vector2(280, 38)
	_style_bronze_drum_cta(go_than_dien_btn)
	go_than_dien_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_show_fullscreen_than_dien()
	)
	bottom_row.add_child(go_than_dien_btn)

	var go_inv_btn = Button.new()
	go_inv_btn.text = "🎒 MỞ TÚI ĐỒ KIỂM TRA"
	go_inv_btn.custom_minimum_size = Vector2(220, 38)
	_style_secondary_mode_button(go_inv_btn)
	go_inv_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_open_inventory_modal()
	)
	bottom_row.add_child(go_inv_btn)

	return root

# --- Mailbox System ---
func _update_mail_badge() -> void:
	if not is_instance_valid(mail_badge):
		return
	var has_unclaimed = false
	if AuthManager:
		if not AuthManager.is_mail_deleted("tan_thu_gift") and not AuthManager.is_mail_claimed("tan_thu_gift"):
			has_unclaimed = true
	mail_badge.visible = has_unclaimed

func _open_mailbox_modal() -> void:
	_show_modal("HỘP THƯ TRIỀU ĐÌNH", _build_mail_content())

func _open_mail_detail(mail_id: String) -> void:
	_show_modal("HỘP THƯ TRIỀU ĐÌNH", _build_mail_detail(mail_id))

func _get_all_system_mails() -> Array[Dictionary]:
	var list: Array[Dictionary] = [
		{
			"id": "tan_thu_gift",
			"title": "Quà Tân Thủ Tướng Quân",
			"from": "Triều Đình Đại Việt",
			"date": "2026-10-15",
			"sub": "Chiếu chỉ ban tặng bổng lộc tân chiến tướng",
			"content": "Kính gửi Tướng Quân dũng mãnh,\n\nTriều đình vô cùng hân hoan đón chào Tướng Quân đã gia nhập chiến trường Đại Việt Chiến! Non sông gấm vóc ngàn đời đang cần những bậc hào kiệt dốc lòng gìn giữ non sông xã tắc.\n\nĐể trợ lực cho Tướng Quân bước vào những trận đấu oanh liệt đầu tiên, Triều đình xin ban tặng bổng lộc khởi đầu:\n• 5.000 Bạc để chiêu binh mãi mã, chuẩn bị quân nhu.\n• 1 Vé Triệu Hồi Danh Tướng để chiêu hiền đãi sĩ nơi sa trường.\n\nChúc Tướng Quân mưu lược xuất chúng, bách chiến bách thắng!",
			"rewards": [
				{"icon": "🪙", "name": "Bạc", "amount": 5000, "text": "+5.000 Bạc"},
				{"icon": "🎫", "name": "Vé Triệu Hồi", "amount": 1, "text": "x1 Vé Triệu Hồi Tướng"}
			]
		}
	]
	return list

func _build_mail_content() -> Control:
	var container = VBoxContainer.new()
	container.size_flags_horizontal = SIZE_EXPAND_FILL
	container.add_theme_constant_override("separation", 10)

	var all_mails = _get_all_system_mails()
	var visible_mails: Array[Dictionary] = []
	for m in all_mails:
		if AuthManager and AuthManager.is_mail_deleted(m["id"]):
			continue
		visible_mails.append(m)

	if visible_mails.is_empty():
		var empty_box = PanelContainer.new()
		var eb_style = StyleBoxFlat.new()
		eb_style.bg_color = Color(0.12, 0.09, 0.16, 0.85)
		eb_style.border_width_left = 1
		eb_style.border_width_top = 1
		eb_style.border_width_right = 1
		eb_style.border_width_bottom = 1
		eb_style.border_color = Color(COLOR_GOLD_PRIMARY.r, COLOR_GOLD_PRIMARY.g, COLOR_GOLD_PRIMARY.b, 0.4)
		eb_style.corner_radius_top_left = 10
		eb_style.corner_radius_top_right = 10
		eb_style.corner_radius_bottom_right = 10
		eb_style.corner_radius_bottom_left = 10
		empty_box.add_theme_stylebox_override("panel", eb_style)
		empty_box.custom_minimum_size = Vector2(0, 220)

		var ev = VBoxContainer.new()
		ev.alignment = BoxContainer.ALIGNMENT_CENTER
		ev.size_flags_horizontal = SIZE_EXPAND_FILL
		ev.size_flags_vertical = SIZE_EXPAND_FILL
		ev.add_theme_constant_override("separation", 8)

		var icon = Label.new()
		icon.text = "📭"
		icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		icon.add_theme_font_size_override("font_size", 42)
		ev.add_child(icon)

		var lbl = Label.new()
		lbl.text = "HỘP THƯ TRỐNG"
		lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lbl.add_theme_font_size_override("font_size", 16)
		lbl.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY)
		ev.add_child(lbl)

		var desc = Label.new()
		desc.text = "Tướng Quân hiện không có bức thư nào mới từ Triều đình."
		desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		desc.add_theme_font_size_override("font_size", 13)
		desc.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		ev.add_child(desc)

		empty_box.add_child(ev)
		container.add_child(empty_box)
		return container

	for m in visible_mails:
		var mail_id = m["id"]
		var is_claimed = AuthManager.is_mail_claimed(mail_id) if AuthManager else false

		var panel = PanelContainer.new()
		var ps = StyleBoxFlat.new()
		ps.bg_color = Color(0.13, 0.10, 0.17, 0.95)
		ps.border_width_left = 2
		ps.border_width_top = 1
		ps.border_width_right = 1
		ps.border_width_bottom = 1
		ps.border_color = COLOR_GOLD_PRIMARY if not is_claimed else Color(0.4, 0.35, 0.45, 0.7)
		ps.corner_radius_top_left = 8
		ps.corner_radius_top_right = 8
		ps.corner_radius_bottom_right = 8
		ps.corner_radius_bottom_left = 8
		ps.shadow_color = COLOR_SHADOW
		ps.shadow_size = 4
		ps.shadow_offset = Vector2(0, 2)
		panel.add_theme_stylebox_override("panel", ps)

		var margin = MarginContainer.new()
		margin.add_theme_constant_override("margin_left", 14)
		margin.add_theme_constant_override("margin_right", 14)
		margin.add_theme_constant_override("margin_top", 10)
		margin.add_theme_constant_override("margin_bottom", 10)

		var row = HBoxContainer.new()
		row.add_theme_constant_override("separation", 14)

		var icon = Label.new()
		icon.text = "🎁" if not is_claimed else "📩"
		icon.add_theme_font_size_override("font_size", 24)
		icon.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		row.add_child(icon)

		var v = VBoxContainer.new()
		v.size_flags_horizontal = SIZE_EXPAND_FILL
		v.add_theme_constant_override("separation", 4)

		var title_row = HBoxContainer.new()
		title_row.add_theme_constant_override("separation", 8)

		var title_lbl = Label.new()
		title_lbl.text = m["title"]
		title_lbl.add_theme_font_size_override("font_size", 14)
		title_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT if not is_claimed else COLOR_TEXT_DARK)
		title_row.add_child(title_lbl)

		var badge_lbl = Label.new()
		badge_lbl.text = "[Chưa nhận]" if not is_claimed else "[Đã nhận]"
		badge_lbl.add_theme_font_size_override("font_size", 11)
		badge_lbl.add_theme_color_override("font_color", Color(0.3, 0.95, 0.4, 1.0) if not is_claimed else COLOR_TEXT_MUTED)
		title_row.add_child(badge_lbl)
		v.add_child(title_row)

		var sub_lbl = Label.new()
		sub_lbl.text = "Người gửi: %s | Đính kèm: 5.000 Bạc + 1 Vé Triệu Hồi" % m["from"]
		sub_lbl.add_theme_font_size_override("font_size", 12)
		sub_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		v.add_child(sub_lbl)

		row.add_child(v)

		var view_btn = Button.new()
		view_btn.custom_minimum_size = Vector2(110, 36)
		view_btn.text = "XEM THƯ →"
		_style_white_gold_button(view_btn, 6, 3, Vector2(0, 2))
		view_btn.pressed.connect(func():
			if _scroll_gesture.dragging or (Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180):
				return
			AudioManager.play_card_select()
			_open_mail_detail(mail_id)
		)
		row.add_child(view_btn)

		margin.add_child(row)
		panel.add_child(margin)

		panel.gui_input.connect(func(event: InputEvent):
			if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed:
				if _scroll_gesture.dragging or (Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180):
					return
				AudioManager.play_card_select()
				_open_mail_detail(mail_id)
		)

		container.add_child(panel)

	return container

func _build_mail_detail(mail_id: String) -> Control:
	var container = VBoxContainer.new()
	container.size_flags_horizontal = SIZE_EXPAND_FILL
	container.add_theme_constant_override("separation", 12)

	var all_mails = _get_all_system_mails()
	var target_mail: Dictionary = {}
	for m in all_mails:
		if m["id"] == mail_id:
			target_mail = m
			break

	if target_mail.is_empty():
		_open_mailbox_modal()
		return container

	var is_claimed = AuthManager.is_mail_claimed(mail_id) if AuthManager else false

	# 1. Navigation Top Bar: Back button & Status
	var top_nav = HBoxContainer.new()
	top_nav.add_theme_constant_override("separation", 10)

	var back_btn = Button.new()
	back_btn.text = "← DANH SÁCH THƯ"
	back_btn.custom_minimum_size = Vector2(150, 34)
	_style_white_gold_button(back_btn, 6, 2, Vector2(0, 1))
	back_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_open_mailbox_modal()
	)
	top_nav.add_child(back_btn)

	var nav_spacer = Control.new()
	nav_spacer.size_flags_horizontal = SIZE_EXPAND_FILL
	top_nav.add_child(nav_spacer)

	var status_lbl = Label.new()
	status_lbl.text = "Trạng thái: Đã nhận" if is_claimed else "Trạng thái: Chưa nhận"
	status_lbl.add_theme_font_size_override("font_size", 12)
	status_lbl.add_theme_color_override("font_color", Color(0.3, 0.95, 0.4, 1.0) if not is_claimed else COLOR_TEXT_MUTED)
	top_nav.add_child(status_lbl)

	container.add_child(top_nav)

	# 2. Divider line
	var div = ColorRect.new()
	div.custom_minimum_size = Vector2(0, 1)
	div.color = Color(COLOR_GOLD_PRIMARY.r, COLOR_GOLD_PRIMARY.g, COLOR_GOLD_PRIMARY.b, 0.4)
	container.add_child(div)

	# 3. Mail Header
	var header_vbox = VBoxContainer.new()
	header_vbox.add_theme_constant_override("separation", 4)

	var title_lbl = Label.new()
	title_lbl.text = "📜 " + str(target_mail["title"]).to_upper()
	title_lbl.add_theme_font_size_override("font_size", 16)
	title_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	header_vbox.add_child(title_lbl)

	var meta_lbl = Label.new()
	meta_lbl.text = "Người gửi: %s  |  Thời gian: Hoàng Triều Khởi Đấu" % target_mail["from"]
	meta_lbl.add_theme_font_size_override("font_size", 12)
	meta_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	header_vbox.add_child(meta_lbl)

	container.add_child(header_vbox)

	# 4. Mail Content Body
	var body_panel = PanelContainer.new()
	var bp_style = StyleBoxFlat.new()
	bp_style.bg_color = Color(0.09, 0.07, 0.12, 0.9)
	bp_style.border_width_left = 1
	bp_style.border_width_top = 1
	bp_style.border_width_right = 1
	bp_style.border_width_bottom = 1
	bp_style.border_color = Color(COLOR_GOLD_PRIMARY.r, COLOR_GOLD_PRIMARY.g, COLOR_GOLD_PRIMARY.b, 0.3)
	bp_style.corner_radius_top_left = 8
	bp_style.corner_radius_top_right = 8
	bp_style.corner_radius_bottom_right = 8
	bp_style.corner_radius_bottom_left = 8
	body_panel.add_theme_stylebox_override("panel", bp_style)

	var body_margin = MarginContainer.new()
	body_margin.add_theme_constant_override("margin_left", 14)
	body_margin.add_theme_constant_override("margin_right", 14)
	body_margin.add_theme_constant_override("margin_top", 12)
	body_margin.add_theme_constant_override("margin_bottom", 12)

	var content_lbl = Label.new()
	content_lbl.text = target_mail["content"]
	content_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	content_lbl.add_theme_font_size_override("font_size", 13)
	content_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	content_lbl.add_theme_constant_override("line_spacing", 4)
	body_margin.add_child(content_lbl)
	body_panel.add_child(body_margin)

	container.add_child(body_panel)

	# 5. Attachments Box
	var attach_panel = PanelContainer.new()
	var ap_style = StyleBoxFlat.new()
	ap_style.bg_color = Color(0.14, 0.11, 0.18, 0.9)
	ap_style.border_width_left = 1
	ap_style.border_width_top = 1
	ap_style.border_width_right = 1
	ap_style.border_width_bottom = 1
	ap_style.border_color = COLOR_GOLD_PRIMARY
	ap_style.corner_radius_top_left = 8
	ap_style.corner_radius_top_right = 8
	ap_style.corner_radius_bottom_right = 8
	ap_style.corner_radius_bottom_left = 8
	attach_panel.add_theme_stylebox_override("panel", ap_style)

	var attach_margin = MarginContainer.new()
	attach_margin.add_theme_constant_override("margin_left", 14)
	attach_margin.add_theme_constant_override("margin_right", 14)
	attach_margin.add_theme_constant_override("margin_top", 10)
	attach_margin.add_theme_constant_override("margin_bottom", 10)

	var attach_vbox = VBoxContainer.new()
	attach_vbox.add_theme_constant_override("separation", 8)

	var attach_title = Label.new()
	attach_title.text = "🎁 VẬT PHẨM ĐÍNH KÈM"
	attach_title.add_theme_font_size_override("font_size", 12)
	attach_title.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY)
	attach_vbox.add_child(attach_title)

	var items_hbox = HBoxContainer.new()
	items_hbox.add_theme_constant_override("separation", 16)

	for r in target_mail.get("rewards", []):
		var item_card = PanelContainer.new()
		var ic_style = StyleBoxFlat.new()
		ic_style.bg_color = Color(0.20, 0.16, 0.25, 0.9)
		ic_style.border_width_left = 1
		ic_style.border_width_top = 1
		ic_style.border_width_right = 1
		ic_style.border_width_bottom = 1
		ic_style.border_color = COLOR_GOLD_BORDER
		ic_style.corner_radius_top_left = 6
		ic_style.corner_radius_top_right = 6
		ic_style.corner_radius_bottom_right = 6
		ic_style.corner_radius_bottom_left = 6
		item_card.add_theme_stylebox_override("panel", ic_style)
		item_card.custom_minimum_size = Vector2(160, 50)

		var ic_margin = MarginContainer.new()
		ic_margin.add_theme_constant_override("margin_left", 10)
		ic_margin.add_theme_constant_override("margin_right", 10)
		ic_margin.add_theme_constant_override("margin_top", 6)
		ic_margin.add_theme_constant_override("margin_bottom", 6)

		var item_row = HBoxContainer.new()
		item_row.add_theme_constant_override("separation", 10)

		var item_icon = Label.new()
		item_icon.text = r["icon"]
		item_icon.add_theme_font_size_override("font_size", 20)
		item_icon.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		item_row.add_child(item_icon)

		var item_info = VBoxContainer.new()
		item_info.add_theme_constant_override("separation", 2)

		var item_name = Label.new()
		item_name.text = r["text"]
		item_name.add_theme_font_size_override("font_size", 13)
		item_name.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
		item_info.add_child(item_name)

		var item_sub = Label.new()
		item_sub.text = r["name"]
		item_sub.add_theme_font_size_override("font_size", 10)
		item_sub.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		item_info.add_child(item_sub)

		item_row.add_child(item_info)
		ic_margin.add_child(item_row)
		item_card.add_child(ic_margin)
		items_hbox.add_child(item_card)

	attach_vbox.add_child(items_hbox)
	attach_margin.add_child(attach_vbox)
	attach_panel.add_child(attach_margin)
	container.add_child(attach_panel)

	# 6. Action Button (NHẬN THƯ or XÓA THƯ)
	var action_box = HBoxContainer.new()
	action_box.alignment = BoxContainer.ALIGNMENT_CENTER
	action_box.custom_minimum_size = Vector2(0, 48)

	if not is_claimed:
		var claim_btn = Button.new()
		claim_btn.text = "🎁 NHẬN THƯ"
		claim_btn.custom_minimum_size = Vector2(220, 44)
		_style_bronze_drum_cta(claim_btn)
		claim_btn.pressed.connect(func():
			if AuthManager:
				var claim_res = AuthManager.claim_mail_reward(mail_id)
				AudioManager.play_victory()
				_load_user_data()
				_update_mail_badge()
				_open_mail_detail(mail_id)
		)
		action_box.add_child(claim_btn)
	else:
		var del_btn = Button.new()
		del_btn.text = "🗑️ XÓA THƯ"
		del_btn.custom_minimum_size = Vector2(180, 42)
		var del_style = StyleBoxFlat.new()
		del_style.bg_color = Color(0.24, 0.08, 0.10, 0.95)
		del_style.border_width_left = 2
		del_style.border_width_top = 2
		del_style.border_width_right = 2
		del_style.border_width_bottom = 2
		del_style.border_color = Color(0.9, 0.3, 0.3, 0.9)
		del_style.corner_radius_top_left = 8
		del_style.corner_radius_top_right = 8
		del_style.corner_radius_bottom_right = 8
		del_style.corner_radius_bottom_left = 8
		del_btn.add_theme_stylebox_override("normal", del_style)
		var del_hover = del_style.duplicate()
		del_hover.bg_color = Color(0.35, 0.10, 0.12, 1.0)
		del_btn.add_theme_stylebox_override("hover", del_hover)
		del_btn.add_theme_stylebox_override("pressed", del_hover)
		del_btn.add_theme_color_override("font_color", Color(1.0, 0.85, 0.85, 1.0))
		del_btn.add_theme_font_size_override("font_size", 13)

		del_btn.pressed.connect(func():
			if AuthManager:
				AuthManager.delete_mail(mail_id)
				AudioManager.play_parry()
				_update_mail_badge()
				_open_mailbox_modal()
		)
		action_box.add_child(del_btn)

	container.add_child(action_box)

	return container

func _build_settings_content() -> Control:
	var container = VBoxContainer.new()
	container.add_theme_constant_override("separation", 16)

	# Audio Controls (persisted via AudioManager)
	var mute_row := HBoxContainer.new()
	mute_row.add_theme_constant_override("separation", 10)
	var mute_lbl := Label.new()
	mute_lbl.text = "🔊 Âm thanh trò chơi"
	mute_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mute_lbl.add_theme_font_size_override("font_size", 14)
	mute_lbl.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	mute_row.add_child(mute_lbl)

	var mute_btn := Button.new()
	mute_btn.custom_minimum_size = Vector2(126, 30)
	mute_btn.add_theme_font_size_override("font_size", 12)
	var _sync_mute_btn := func() -> void:
		var muted := AudioManager != null and AudioManager.is_muted
		mute_btn.text = "🔇 ĐANG TẮT" if muted else "🔊 ĐANG BẬT"
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(0.28, 0.12, 0.14, 0.94) if muted else Color(0.08, 0.24, 0.20, 0.94)
		sb.border_color = Color(0.95, 0.42, 0.42, 0.9) if muted else Color(0.32, 0.88, 0.65, 0.9)
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(6)
		mute_btn.add_theme_stylebox_override("normal", sb)
		mute_btn.add_theme_stylebox_override("hover", sb)
		mute_btn.add_theme_color_override("font_color", Color(1.0, 0.88, 0.88, 1.0) if muted else Color(0.88, 1.0, 0.94, 1.0))
	_sync_mute_btn.call()
	mute_btn.pressed.connect(func():
		if AudioManager:
			AudioManager.toggle_mute()
		_sync_mute_btn.call()
	)
	mute_row.add_child(mute_btn)
	container.add_child(mute_row)

	var cur_bgm := int(round((AudioManager.bgm_volume if AudioManager else 0.80) * 100.0))
	var cur_sfx := int(round((AudioManager.sfx_volume if AudioManager else 0.90) * 100.0))
	var cur_voice := int(round((AudioManager.voice_volume if AudioManager else 0.95) * 100.0))
	var sliders = [
		{"key": "bgm", "name": "Nhạc nền (BGM)", "val": cur_bgm},
		{"key": "sfx", "name": "Hiệu ứng chiến đấu (SFX)", "val": cur_sfx},
		{"key": "voice", "name": "Giọng nói danh tướng (Voice)", "val": cur_voice},
	]

	for s in sliders:
		var v = VBoxContainer.new()
		v.add_theme_constant_override("separation", 3)
		var hdr := HBoxContainer.new()
		var l = Label.new()
		l.text = str(s["name"])
		l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		l.add_theme_font_size_override("font_size", 13)
		l.add_theme_color_override("font_color", COLOR_TEXT_DARK)
		hdr.add_child(l)
		var pct_lbl := Label.new()
		pct_lbl.text = "%d%%" % int(s["val"])
		pct_lbl.add_theme_font_size_override("font_size", 12)
		pct_lbl.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
		hdr.add_child(pct_lbl)
		v.add_child(hdr)

		var hslider = HSlider.new()
		hslider.min_value = 0
		hslider.max_value = 100
		hslider.step = 1
		hslider.value = s["val"]
		var s_key: String = str(s["key"])
		hslider.value_changed.connect(func(new_val: float):
			pct_lbl.text = "%d%%" % int(round(new_val))
			if AudioManager:
				if AudioManager.is_muted and new_val > 0:
					AudioManager.set_muted(false)
					_sync_mute_btn.call()
				match s_key:
					"bgm": AudioManager.set_bgm_volume(new_val / 100.0)
					"sfx": AudioManager.set_sfx_volume(new_val / 100.0)
					"voice": AudioManager.set_voice_volume(new_val / 100.0)
		)
		hslider.drag_ended.connect(func(value_changed: bool):
			if value_changed and AudioManager:
				if s_key == "sfx":
					AudioManager.play_card_select()
				elif s_key == "voice":
					AudioManager.play_voice("Trảm", false)
		)
		v.add_child(hslider)
		container.add_child(v)

	var div = ColorRect.new()
	div.custom_minimum_size = Vector2(0, 1)
	div.color = COLOR_GOLD_PRIMARY
	container.add_child(div)

	# --- Giftcode Section ---
	var gift_v = VBoxContainer.new()
	gift_v.add_theme_constant_override("separation", 8)

	var gift_title_lbl = Label.new()
	gift_title_lbl.text = "🎁 MÃ QUÀ TẶNG CHIẾN TƯỚNG (GIFTCODE):"
	gift_title_lbl.add_theme_font_size_override("font_size", 13)
	gift_title_lbl.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	gift_v.add_child(gift_title_lbl)

	var gift_row = HBoxContainer.new()
	gift_row.add_theme_constant_override("separation", 8)

	var gift_input = LineEdit.new()
	gift_input.placeholder_text = "Nhập mã CODE (Ví dụ: DAIVIETCHIEN)..."
	gift_input.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	gift_input.custom_minimum_size = Vector2(0, 38)
	gift_input.alignment = HORIZONTAL_ALIGNMENT_CENTER
	gift_input.add_theme_font_size_override("font_size", 13)
	gift_row.add_child(gift_input)

	var gift_submit_btn = Button.new()
	gift_submit_btn.text = "✨ NHẬP CODE"
	gift_submit_btn.custom_minimum_size = Vector2(130, 38)
	gift_submit_btn.add_theme_font_size_override("font_size", 12)
	_style_white_gold_button(gift_submit_btn, 8, 4, Vector2(0, 2))
	gift_row.add_child(gift_submit_btn)

	gift_v.add_child(gift_row)

	var gift_status_lbl = Label.new()
	gift_status_lbl.text = "Nhập mã CODE hợp lệ từ Khởi Nguyên Studio để nhận Vé quay tướng, Bạc, Kim Cương!"
	gift_status_lbl.add_theme_font_size_override("font_size", 11)
	gift_status_lbl.add_theme_color_override("font_color", Color(0.75, 0.75, 0.8, 1.0))
	gift_status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	gift_v.add_child(gift_status_lbl)

	gift_submit_btn.pressed.connect(func():
		var code_str = gift_input.text.strip_edges()
		if code_str.is_empty():
			gift_status_lbl.text = "⚠️ Vui lòng nhập mã CODE trước khi bấm nhận!"
			gift_status_lbl.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35, 1.0))
			return
		gift_submit_btn.disabled = true
		gift_status_lbl.text = "⏳ Đang kết nối máy chủ Appwrite kiểm tra mã quà..."
		gift_status_lbl.add_theme_color_override("font_color", Color(0.9, 0.8, 0.3, 1.0))

		AuthManager.redeem_giftcode(code_str, func(success: bool, msg: String, reward_data: Dictionary):
			gift_submit_btn.disabled = false
			gift_status_lbl.text = msg
			if success:
				gift_status_lbl.add_theme_color_override("font_color", Color(0.35, 1.0, 0.45, 1.0))
				gift_input.text = ""
				AudioManager.play_victory()
				_refresh_user_profile_ui()
			else:
				gift_status_lbl.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35, 1.0))
				if AudioManager.has_method("play_card_cancel"):
					AudioManager.play_card_cancel()
				else:
					AudioManager.play_parry()
		)
	)

	gift_input.text_submitted.connect(func(_new_text):
		if not gift_submit_btn.disabled:
			gift_submit_btn.pressed.emit()
	)

	if AuthManager and (AuthManager.is_admin() or AuthManager.current_user_email == "vdthanh224@gmail.com"):
		var admin_btn = Button.new()
		admin_btn.text = "⚙️ QUẢN LÝ CODE & PHẦN THƯỞNG (THÀNH HYDRO)"
		admin_btn.custom_minimum_size = Vector2(0, 36)
		admin_btn.add_theme_font_size_override("font_size", 11)
		_style_white_gold_button(admin_btn, 8, 3, Vector2(0, 2))
		admin_btn.pressed.connect(func():
			_show_modal("QUẢN LÝ CODE (THÀNH HYDRO)", _build_admin_giftcode_management_content())
		)
		gift_v.add_child(admin_btn)

	container.add_child(gift_v)

	var div_gift = ColorRect.new()
	div_gift.custom_minimum_size = Vector2(0, 1)
	div_gift.color = COLOR_GOLD_PRIMARY
	container.add_child(div_gift)

	# Realtime match and draft state always use the shared online server.
	var srv_v = VBoxContainer.new()
	srv_v.add_theme_constant_override("separation", 6)
	var srv_lbl = Label.new()
	srv_lbl.text = "🌐"
	srv_lbl.add_theme_font_size_override("font_size", 13)
	srv_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	srv_v.add_child(srv_lbl)

	var srv_value = Label.new()
	srv_value.text = "Khởi Nguyên Studio: Đại Việt Chiến"
	srv_value.add_theme_font_size_override("font_size", 12)
	srv_value.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	srv_v.add_child(srv_value)
	container.add_child(srv_v)

	var div2 = ColorRect.new()
	div2.custom_minimum_size = Vector2(0, 1)
	div2.color = COLOR_GOLD_PRIMARY
	container.add_child(div2)

	# Logout Button
	var logout_btn = Button.new()
	logout_btn.custom_minimum_size = Vector2(0, 42)
	logout_btn.text = "🚪 ĐĂNG XUẤT TÀI KHOẢN"
	_style_white_gold_button(logout_btn, 8, 4, Vector2(0, 2))
	logout_btn.pressed.connect(func():
		AudioManager.play_card_select()
		if AuthManager:
			AuthManager.delete_current_session(func():
				get_tree().change_scene_to_file("res://scenes/auth_login.tscn")
			)
		else:
			get_tree().change_scene_to_file("res://scenes/auth_login.tscn")
	)
	container.add_child(logout_btn)

	return container

func _build_admin_giftcode_management_content() -> Control:
	var container = VBoxContainer.new()
	container.add_theme_constant_override("separation", 14)

	var info_lbl = Label.new()
	info_lbl.text = "👑 Quyền Quản Trị Triều Đình (Thành Hydro)\nThiết lập mã CODE và phần thưởng trên Appwrite. Mọi người chơi nhập đúng mã này sẽ nhận được quà tương ứng!"
	info_lbl.add_theme_font_size_override("font_size", 12)
	info_lbl.add_theme_color_override("font_color", COLOR_TEXT_GOLD)
	info_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	container.add_child(info_lbl)

	var code_box = VBoxContainer.new()
	code_box.add_theme_constant_override("separation", 4)
	var c_lbl = Label.new()
	c_lbl.text = "MÃ CODE QUÀ TẶNG (Tự động in hoa):"
	c_lbl.add_theme_font_size_override("font_size", 11)
	c_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	code_box.add_child(c_lbl)

	var c_edit = LineEdit.new()
	c_edit.text = AuthManager.admin_gift_code if AuthManager else "DAIVIETCHIEN"
	c_edit.custom_minimum_size = Vector2(0, 38)
	c_edit.alignment = HORIZONTAL_ALIGNMENT_CENTER
	c_edit.add_theme_font_size_override("font_size", 13)
	code_box.add_child(c_edit)
	container.add_child(code_box)

	var reward_box = VBoxContainer.new()
	reward_box.add_theme_constant_override("separation", 4)
	var r_lbl = Label.new()
	r_lbl.text = "PHẦN THƯỞNG (VD: '5 vé quay tướng', '10000 bạc', '50 kim cương', '2 vé trang phục'):"
	r_lbl.add_theme_font_size_override("font_size", 11)
	r_lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	reward_box.add_child(r_lbl)

	var r_edit = LineEdit.new()
	r_edit.text = AuthManager.admin_gift_reward if AuthManager else "5 vé quay tướng"
	r_edit.custom_minimum_size = Vector2(0, 38)
	r_edit.alignment = HORIZONTAL_ALIGNMENT_CENTER
	r_edit.add_theme_font_size_override("font_size", 13)
	reward_box.add_child(r_edit)
	container.add_child(reward_box)

	var status_lbl = Label.new()
	status_lbl.text = ""
	status_lbl.add_theme_font_size_override("font_size", 12)
	status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	container.add_child(status_lbl)

	var btn_row = HBoxContainer.new()
	btn_row.add_theme_constant_override("separation", 10)

	var back_btn = Button.new()
	back_btn.text = "◀ QUAY LẠI THIẾT LẬP"
	back_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	back_btn.custom_minimum_size = Vector2(0, 42)
	_style_white_gold_button(back_btn, 8, 4, Vector2(0, 2))
	back_btn.pressed.connect(func():
		_show_modal("THIẾT LẬP CHIẾN TRƯỜNG", _build_settings_content())
	)
	btn_row.add_child(back_btn)

	var save_btn = Button.new()
	save_btn.text = "💾 LƯU LÊN APPWRITE"
	save_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	save_btn.custom_minimum_size = Vector2(0, 42)
	_style_white_gold_action_button(save_btn)
	save_btn.pressed.connect(func():
		var new_c = c_edit.text.strip_edges().to_upper()
		var new_r = r_edit.text.strip_edges()
		if new_c.is_empty():
			status_lbl.text = "⚠️ Mã CODE không được để trống!"
			status_lbl.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35, 1.0))
			return
		save_btn.disabled = true
		status_lbl.text = "⏳ Đang đồng bộ CODE và QUÀ lên máy chủ Appwrite..."
		status_lbl.add_theme_color_override("font_color", Color(0.9, 0.8, 0.3, 1.0))

		AuthManager.update_admin_giftcode_to_appwrite(new_c, new_r, func(success: bool):
			save_btn.disabled = false
			if success:
				status_lbl.text = "✅ Đã lưu CODE [%s] và QUÀ [%s] lên Appwrite thành công!" % [new_c, new_r]
				status_lbl.add_theme_color_override("font_color", Color(0.35, 1.0, 0.45, 1.0))
				AudioManager.play_victory()
			else:
				status_lbl.text = "⚠️ Đồng bộ Appwrite có cảnh báo nhưng đã lưu cục bộ."
				status_lbl.add_theme_color_override("font_color", Color(1.0, 0.7, 0.2, 1.0))
		)
	)
	btn_row.add_child(save_btn)

	container.add_child(btn_row)

	return container

func _build_profile_content(player_data: Dictionary = {}) -> Control:
	var my_uid = AuthManager.current_user_id if AuthManager else ""
	var p_uid = str(player_data.get("user_id", ""))
	var my_name = AuthManager.current_user_name if AuthManager else ""
	var p_name = str(player_data.get("name", ""))
	var is_self = player_data.is_empty() or (not my_uid.is_empty() and p_uid == my_uid) or (my_uid.is_empty() and not my_name.is_empty() and p_name == my_name)

	# Khung bao bọc lớn chia làm 2 cột: BÊN TRÁI là thông tin hồ sơ, BÊN PHẢI là hình nền tướng đẹp rộng rãi
	var root_wrapper = PanelContainer.new()
	root_wrapper.custom_minimum_size = Vector2(1020, 520)
	root_wrapper.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	root_wrapper.size_flags_vertical = Control.SIZE_EXPAND_FILL

	var wrap_style = StyleBoxFlat.new()
	wrap_style.bg_color = Color(0.03, 0.04, 0.07, 0.96)
	wrap_style.border_width_left = 2
	wrap_style.border_width_top = 2
	wrap_style.border_width_right = 2
	wrap_style.border_width_bottom = 2
	wrap_style.border_color = Color(0.85, 0.70, 0.25, 0.6)
	wrap_style.corner_radius_top_left = 12
	wrap_style.corner_radius_top_right = 12
	wrap_style.corner_radius_bottom_right = 12
	wrap_style.corner_radius_bottom_left = 12
	root_wrapper.add_theme_stylebox_override("panel", wrap_style)

	var margin_wrap = MarginContainer.new()
	margin_wrap.add_theme_constant_override("margin_left", 12)
	margin_wrap.add_theme_constant_override("margin_right", 12)
	margin_wrap.add_theme_constant_override("margin_top", 12)
	margin_wrap.add_theme_constant_override("margin_bottom", 12)
	root_wrapper.add_child(margin_wrap)

	var main_hbox = HBoxContainer.new()
	main_hbox.add_theme_constant_override("separation", 14)
	main_hbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	main_hbox.size_flags_vertical = Control.SIZE_EXPAND_FILL
	margin_wrap.add_child(main_hbox)

	# =========================================================================
	# === CỘT TRÁI: CÁC THÔNG TIN HỒ SƠ (TÊN, RANK, CẤP, QUÂN HÀM, TỈ LỆ) ===
	# =========================================================================
	var left_col = VBoxContainer.new()
	left_col.custom_minimum_size = Vector2(530, 0)
	left_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_col.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left_col.add_theme_constant_override("separation", 8)
	main_hbox.add_child(left_col)

	# --- 1. BANNER TÊN CHIẾN TƯỚNG & DANH HIỆU & NÚT DANH HIỆU ---
	var name_panel = PanelContainer.new()
	var np_style = StyleBoxFlat.new()
	np_style.bg_color = Color(0.06, 0.08, 0.14, 0.95)
	np_style.border_width_left = 1
	np_style.border_width_top = 1
	np_style.border_width_right = 1
	np_style.border_width_bottom = 1
	np_style.border_color = Color(0.85, 0.70, 0.25, 0.6)
	np_style.corner_radius_top_left = 8
	np_style.corner_radius_top_right = 8
	np_style.corner_radius_bottom_right = 8
	np_style.corner_radius_bottom_left = 8
	name_panel.add_theme_stylebox_override("panel", np_style)

	var np_margin = MarginContainer.new()
	np_margin.add_theme_constant_override("margin_top", 6)
	np_margin.add_theme_constant_override("margin_bottom", 6)
	np_margin.add_theme_constant_override("margin_left", 12)
	np_margin.add_theme_constant_override("margin_right", 12)
	name_panel.add_child(np_margin)

	var name_hbox = HBoxContainer.new()
	name_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	name_hbox.add_theme_constant_override("separation", 8)
	np_margin.add_child(name_hbox)

	var user_name_str = (AuthManager.current_user_name if AuthManager and AuthManager.current_user_name != "" else "ĐẠI TƯỚNG QUÂN") if is_self else str(player_data.get("name", "Đại Tướng Quân"))

	var frame_id: String = AuthManager.equipped_avatar_frame if is_self else str(player_data.get("avatarFrame", player_data.get("avatar_frame", "")))
	if frame_id == "avatar_frame_bach_dang":
		var portrait := TextureRect.new()
		var portrait_id := AuthManager.current_profile_bg if is_self else int(player_data.get("profile_bg",player_data.get("profileBg",0)))
		var hero := HeroDatabase.get_hero(portrait_id if portrait_id > 0 else 47)
		portrait.texture = HeroDatabase.get_avatar_texture(hero.avatarPath,hero.id)
		portrait.custom_minimum_size = Vector2(44,44)
		portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		name_hbox.add_child(portrait)
		var rim := TextureRect.new()
		rim.texture = preload("res://assets/ui/avatar_frame_bach_dang.png")
		rim.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		rim.mouse_filter = MOUSE_FILTER_IGNORE
		portrait.add_child(rim)
		rim.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	var name_lbl = Label.new()
	name_lbl.text = "👑 " + user_name_str.to_upper()
	name_lbl.add_theme_font_size_override("font_size", 16)
	name_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0))
	name_lbl.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	name_lbl.add_theme_constant_override("shadow_offset_y", 1)
	name_hbox.add_child(name_lbl)

	# Danh hiệu đang mang (nếu là ADMIN -> hiện huy hiệu 7 sắc cầu vồng nhấp nháy neon)
	var title_id: String = (AuthManager.current_title if AuthManager else "").strip_edges().to_lower() if is_self else str(player_data.get("title", "")).strip_edges().to_lower()
	if title_id == "admin":
		var tb = preload("res://scripts/ui/title_badge.gd").new("admin")
		name_hbox.add_child(tb)
	elif not title_id.is_empty():
		var tb = preload("res://scripts/ui/title_badge.gd").new(title_id)
		name_hbox.add_child(tb)
	else:
		var title_tag = Label.new()
		title_tag.text = "• TƯỚNG QUÂN"
		title_tag.add_theme_font_size_override("font_size", 11)
		title_tag.add_theme_color_override("font_color", Color(0.70, 0.78, 0.88, 0.85))
		name_hbox.add_child(title_tag)

	var sp_banner = Control.new()
	sp_banner.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name_hbox.add_child(sp_banner)

	# Nếu là hồ sơ bản thân -> Nút trang bị danh hiệu
	if is_self:
		var btn_title = Button.new()
		btn_title.text = "🏷️ DANH HIỆU"
		btn_title.custom_minimum_size = Vector2(110, 30)
		_style_white_gold_button(btn_title, 7, 2, Vector2(0, 1))
		btn_title.pressed.connect(func():
			AudioManager.play_card_select()
			_show_title_selection_modal()
		)
		name_hbox.add_child(btn_title)

	left_col.add_child(name_panel)

	# --- 2. SCROLL CHỨA CÁC THẺ THÔNG TIN CHI TIẾT ---
	var scroll_cards = ScrollContainer.new()
	scroll_cards.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll_cards.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll_cards.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll_cards.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	left_col.add_child(scroll_cards)

	var cards_vbox = VBoxContainer.new()
	cards_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cards_vbox.add_theme_constant_override("separation", 6)
	scroll_cards.add_child(cards_vbox)

	# Thẻ 1: CẤP ĐỘ CHIẾN TƯỚNG
	var lvl = (AuthManager.current_level if AuthManager else 1) if is_self else int(player_data.get("level", 1))
	var exp_c = (AuthManager.current_exp if AuthManager else 0) if is_self else int(player_data.get("exp", 0))
	var exp_req = (AuthManager.get_exp_to_next_level() if AuthManager else 20) if is_self else max(10, (lvl + 1) * 10)
	var exp_pct = int(clampf(float(exp_c) / max(1, exp_req) * 100.0, 0.0, 100.0))

	var exp_vbox = VBoxContainer.new()
	exp_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	exp_vbox.add_theme_constant_override("separation", 2)

	var exp_lbl = Label.new()
	exp_lbl.text = "Tiến độ: %d / %d EXP (%d%%)" % [exp_c, exp_req, exp_pct]
	exp_lbl.add_theme_font_size_override("font_size", 11)
	exp_lbl.add_theme_color_override("font_color", Color(0.75, 0.85, 0.95))
	exp_vbox.add_child(exp_lbl)

	var exp_pbar = ProgressBar.new()
	exp_pbar.custom_minimum_size = Vector2(0, 8)
	exp_pbar.max_value = exp_req
	exp_pbar.value = exp_c
	exp_pbar.show_percentage = false
	var p_bg = StyleBoxFlat.new()
	p_bg.bg_color = Color(0.08, 0.11, 0.18, 0.9)
	p_bg.corner_radius_top_left = 4
	p_bg.corner_radius_top_right = 4
	p_bg.corner_radius_bottom_right = 4
	p_bg.corner_radius_bottom_left = 4
	var p_fg = StyleBoxFlat.new()
	p_fg.bg_color = Color(0.25, 0.75, 0.95, 1.0)
	p_fg.corner_radius_top_left = 4
	p_fg.corner_radius_top_right = 4
	p_fg.corner_radius_bottom_right = 4
	p_fg.corner_radius_bottom_left = 4
	exp_pbar.add_theme_stylebox_override("background", p_bg)
	exp_pbar.add_theme_stylebox_override("fill", p_fg)
	exp_vbox.add_child(exp_pbar)

	var lvl_icon = Label.new()
	lvl_icon.text = "⭐"
	lvl_icon.add_theme_font_size_override("font_size", 20)
	lvl_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	cards_vbox.add_child(_create_profile_card_row(
		lvl_icon,
		"CẤP ĐỘ CHIẾN TƯỚNG",
		"CẤP %d" % lvl,
		Color(1.0, 0.90, 0.35),
		exp_vbox
	))

	# Thẻ 2: QUÂN HÀM TRIỀU ĐÌNH
	var mil_info = {}
	if is_self:
		mil_info = AuthManager.get_military_rank_info() if AuthManager else {"badge": "🔰", "name": "Tân Binh", "tier": 1, "points": 5, "next_min": 100}
	else:
		var mil_p = int(player_data.get("military_points", 0))
		mil_info = _get_military_info_for_points(mil_p)
	var mil_pts = mil_info.get("points", 0)
	var mil_next = max(1, mil_info.get("next_min", 100))
	var mil_pct = int(clampf(float(mil_pts) / float(mil_next) * 100.0, 0.0, 100.0))

	var mil_vbox = VBoxContainer.new()
	mil_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	mil_vbox.add_theme_constant_override("separation", 2)

	var mil_lbl = Label.new()
	mil_lbl.text = "Chiến công: %d / %d điểm (%d%%)" % [mil_pts, mil_next, mil_pct]
	mil_lbl.add_theme_font_size_override("font_size", 11)
	mil_lbl.add_theme_color_override("font_color", Color(0.88, 0.82, 0.70))
	mil_vbox.add_child(mil_lbl)

	var mil_pbar = ProgressBar.new()
	mil_pbar.custom_minimum_size = Vector2(0, 8)
	mil_pbar.max_value = mil_next
	mil_pbar.value = mil_pts
	mil_pbar.show_percentage = false
	var m_fg = StyleBoxFlat.new()
	m_fg.bg_color = Color(0.90, 0.70, 0.22, 1.0)
	m_fg.corner_radius_top_left = 4
	m_fg.corner_radius_top_right = 4
	m_fg.corner_radius_bottom_right = 4
	m_fg.corner_radius_bottom_left = 4
	mil_pbar.add_theme_stylebox_override("background", p_bg)
	mil_pbar.add_theme_stylebox_override("fill", m_fg)
	mil_vbox.add_child(mil_pbar)

	var mil_icon = Label.new()
	mil_icon.text = mil_info.get("badge", "🔰")
	mil_icon.add_theme_font_size_override("font_size", 20)
	mil_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	cards_vbox.add_child(_create_profile_card_row(
		mil_icon,
		"QUÂN HÀM TRIỀU ĐÌNH",
		"%s (BẬC %d/12)" % [mil_info.get("name", "Tân Binh").to_upper(), mil_info.get("tier", 1)],
		Color(0.95, 0.85, 0.45),
		mil_vbox
	))

	# Thẻ 3: TỈ LỆ THẮNG TRẬN
	var wins = (AuthManager.current_wins if AuthManager else 0) if is_self else int(player_data.get("wins", 0))
	var losses = (AuthManager.current_losses if AuthManager else 0) if is_self else int(player_data.get("losses", 0))
	var total_matches = wins + losses
	var rate_val = (float(wins) / float(total_matches) * 100.0) if total_matches > 0 else 0.0

	var win_vbox = VBoxContainer.new()
	win_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	win_vbox.add_theme_constant_override("separation", 2)

	var win_lbl = Label.new()
	if total_matches > 0:
		win_lbl.text = "%d Thắng  •  %d Bại (Tổng: %d trận)" % [wins, losses, total_matches]
	else:
		win_lbl.text = "Chưa tham gia đấu trận (0/0)"
	win_lbl.add_theme_font_size_override("font_size", 11)
	win_lbl.add_theme_color_override("font_color", Color(0.75, 0.85, 0.95))
	win_vbox.add_child(win_lbl)

	var win_pbar = ProgressBar.new()
	win_pbar.custom_minimum_size = Vector2(0, 8)
	win_pbar.max_value = 100.0
	win_pbar.value = rate_val if total_matches > 0 else 0.0
	win_pbar.show_percentage = false
	var w_bg = StyleBoxFlat.new()
	w_bg.bg_color = Color(0.65, 0.20, 0.20, 0.85) if total_matches > 0 else Color(0.08, 0.11, 0.18, 0.9)
	w_bg.corner_radius_top_left = 4
	w_bg.corner_radius_top_right = 4
	w_bg.corner_radius_bottom_right = 4
	w_bg.corner_radius_bottom_left = 4
	var w_fg = StyleBoxFlat.new()
	w_fg.bg_color = Color(0.20, 0.85, 0.40, 1.0)
	w_fg.corner_radius_top_left = 4
	w_fg.corner_radius_top_right = 4
	w_fg.corner_radius_bottom_right = 4
	w_fg.corner_radius_bottom_left = 4
	win_pbar.add_theme_stylebox_override("background", w_bg)
	win_pbar.add_theme_stylebox_override("fill", w_fg)
	win_vbox.add_child(win_pbar)

	var win_icon = Label.new()
	win_icon.text = "⚔️"
	win_icon.add_theme_font_size_override("font_size", 20)
	win_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	cards_vbox.add_child(_create_profile_card_row(
		win_icon,
		"TỈ LỆ THẮNG TRẬN",
		"%.1f%%" % rate_val if total_matches > 0 else "0.0%",
		Color(0.35, 0.95, 0.45) if rate_val >= 50.0 else Color(1.0, 0.45, 0.45),
		win_vbox
	))

	# Thẻ 4: ĐẤU TRƯỜNG 2v2 XẾP HẠNG
	var rank_idx = (AuthManager.current_2v2_rank_index if AuthManager else 0) if is_self else int(player_data.get("rank_index", player_data.get("rank2v2Index", 0)))
	var rank_stars = (AuthManager.current_2v2_stars if AuthManager else 0) if is_self else int(player_data.get("rank_stars", player_data.get("rank2v2Stars", 0)))
	var rank_acc = (AuthManager.current_2v2_accumulation_points if AuthManager else 0) if is_self else int(player_data.get("rank_acc", player_data.get("rank2v2AccPoints", 0)))
	var rank_info = RankSystem.get_rank_info(rank_idx) if RankSystem else {}
	var r_color = rank_info.get("color", Color(1.0, 0.85, 0.4))

	var badge_tex = TextureRect.new()
	badge_tex.custom_minimum_size = Vector2(34, 34)
	badge_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	badge_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var r_path = RankSystem.get_rank_icon_path(rank_idx) if RankSystem else ""
	if ResourceLoader.exists(r_path):
		badge_tex.texture = load(r_path)

	var rank_vbox = VBoxContainer.new()
	rank_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	rank_vbox.add_theme_constant_override("separation", 2)

	var stars_hbox = HBoxContainer.new()
	stars_hbox.add_theme_constant_override("separation", 2)
	for s in range(5):
		var s_lbl = Label.new()
		s_lbl.text = "⭐"
		s_lbl.add_theme_font_size_override("font_size", 14)
		if s < rank_stars:
			s_lbl.modulate = Color(1.3, 1.2, 0.5, 1.0)
			s_lbl.add_theme_color_override("font_color", Color(1.0, 0.95, 0.3, 1.0))
			s_lbl.add_theme_color_override("font_shadow_color", Color(1.0, 0.6, 0.0, 0.9))
		else:
			s_lbl.modulate = Color(0.18, 0.20, 0.28, 0.28)
			s_lbl.add_theme_color_override("font_color", Color(0.2, 0.22, 0.3, 0.5))
		stars_hbox.add_child(s_lbl)

	var s_count = Label.new()
	s_count.text = "  %d/5 Sao" % rank_stars
	s_count.add_theme_font_size_override("font_size", 11)
	s_count.add_theme_color_override("font_color", Color(0.85, 0.88, 0.95))
	stars_hbox.add_child(s_count)
	rank_vbox.add_child(stars_hbox)

	var acc_lbl = Label.new()
	acc_lbl.text = "Tích lũy dũng cảm: %d/100đ" % rank_acc
	acc_lbl.add_theme_font_size_override("font_size", 10)
	acc_lbl.add_theme_color_override("font_color", Color(0.3, 0.85, 1.0))
	rank_vbox.add_child(acc_lbl)

	cards_vbox.add_child(_create_profile_card_row(
		badge_tex,
		"ĐẤU TRƯỜNG 2v2 XẾP HẠNG",
		RankSystem.get_rank_name(rank_idx).to_upper() if RankSystem else "DÂN BINH",
		r_color,
		rank_vbox
	))

	# Thẻ 5: BỘ SƯU TẬP DANH TƯỚNG
	var generals_cnt = (AuthManager.current_generals.size() if AuthManager else 1) if is_self else int(player_data.get("generals_count", 1))
	var gen_vbox = VBoxContainer.new()
	gen_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	gen_vbox.add_theme_constant_override("separation", 2)

	var gen_p_lbl = Label.new()
	gen_p_lbl.text = "Đã chiêu mộ: %d / 50 Danh Tướng (%d%%)" % [generals_cnt, int(float(generals_cnt) / 50.0 * 100.0)]
	gen_p_lbl.add_theme_font_size_override("font_size", 11)
	gen_p_lbl.add_theme_color_override("font_color", Color(0.95, 0.85, 0.45))
	gen_vbox.add_child(gen_p_lbl)

	var gen_pbar = ProgressBar.new()
	gen_pbar.custom_minimum_size = Vector2(0, 8)
	gen_pbar.max_value = 50
	gen_pbar.value = generals_cnt
	gen_pbar.show_percentage = false
	var g_fg = StyleBoxFlat.new()
	g_fg.bg_color = Color(0.85, 0.55, 0.20, 1.0)
	g_fg.corner_radius_top_left = 4
	g_fg.corner_radius_top_right = 4
	g_fg.corner_radius_bottom_right = 4
	g_fg.corner_radius_bottom_left = 4
	gen_pbar.add_theme_stylebox_override("background", p_bg)
	gen_pbar.add_theme_stylebox_override("fill", g_fg)
	gen_vbox.add_child(gen_pbar)

	var gen_icon = Label.new()
	gen_icon.text = "👥"
	gen_icon.add_theme_font_size_override("font_size", 20)
	gen_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER

	cards_vbox.add_child(_create_profile_card_row(
		gen_icon,
		"BỘ SƯU TẬP DANH TƯỚNG",
		"%d / 50 TƯỚNG" % generals_cnt,
		Color(1.0, 0.85, 0.35),
		gen_vbox
	))

	# =========================================================================
	# === CỘT PHẢI: HÌNH NỀN TƯỚNG ĐẸP RỘNG RÃI KHÔNG BỊ CHE ĐI ================
	# =========================================================================
	var right_panel = PanelContainer.new()
	right_panel.custom_minimum_size = Vector2(440, 0)
	right_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL

	var rp_style = StyleBoxFlat.new()
	rp_style.bg_color = Color(0.04, 0.05, 0.09, 0.98)
	rp_style.border_width_left = 2
	rp_style.border_width_top = 2
	rp_style.border_width_right = 2
	rp_style.border_width_bottom = 2
	rp_style.border_color = Color(0.90, 0.74, 0.28, 0.85)
	rp_style.corner_radius_top_left = 10
	rp_style.corner_radius_top_right = 10
	rp_style.corner_radius_bottom_right = 10
	rp_style.corner_radius_bottom_left = 10
	rp_style.shadow_color = Color(0.85, 0.65, 0.15, 0.22)
	right_panel.clip_contents = true
	right_panel.add_theme_stylebox_override("panel", rp_style)
	main_hbox.add_child(right_panel)

	# Lấy thông tin Tướng được chọn làm nền (Nếu chưa chọn -> Mặc định Lý Thường Kiệt #47)
	var bg_hero_id: int = (AuthManager.current_profile_bg if AuthManager else 0) if is_self else int(player_data.get("profile_bg", player_data.get("profileBg", 0)))
	var display_hero_id: int = bg_hero_id if bg_hero_id > 0 else 47
	var remote_skin_id := str(player_data.get("profile_bg_skin", player_data.get("profileBgSkinId", "default"))).strip_edges()
	var eq_skin_id: String = (HeroDatabase.get_equipped_skin_id(display_hero_id) if HeroDatabase else "default") if is_self else (remote_skin_id if not remote_skin_id.is_empty() else "default")

	var hd: Dictionary = HeroDatabase.get_hero(display_hero_id) if HeroDatabase else {}
	var hero_name: String = str(hd.get("name", "Lý Thường Kiệt"))
	var hero_title: String = str(hd.get("title", "Nam Quốc Sơn Hà"))
	var hero_faction: String = str(hd.get("faction", "Đại Việt"))

	# Lấy texture hình nền / tranh tướng
	var hero_tex: Texture2D = null
	if HeroDatabase:
		hero_tex = HeroDatabase.get_skin_texture(display_hero_id, eq_skin_id)
		if not hero_tex:
			var av = str(hd.get("avatarPath", ""))
			if HeroDatabase.has_method("get_avatar_texture_for_skin"):
				hero_tex = HeroDatabase.get_avatar_texture_for_skin(av, display_hero_id, "default")
			else:
				hero_tex = HeroDatabase.get_avatar_texture(av, display_hero_id)
	if not hero_tex:
		var fallback_path = "res://assets/heroes_transparent/ly_thuong_kiet.png"
		if ResourceLoader.exists(fallback_path):
			hero_tex = load(fallback_path)

	# Container bên trong cột phải (xếp chồng lớp: Nền nghệ thuật -> Tranh tướng -> Plaque tên)
	var right_stack = Control.new()
	right_stack.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_stack.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_panel.add_child(right_stack)

	# 1. Nền hoa văn phía sau tranh tướng
	var faction_bg_tex: Texture2D = null
	var faction_path = "res://assets/ui/hero_backgrounds/bg_hero_yellow.png"
	if hero_faction == "Đại Việt" or hero_faction == "Trần":
		faction_path = "res://assets/ui/hero_backgrounds/bg_hero_yellow.png"
	elif hero_faction == "Hậu Lê":
		faction_path = "res://assets/ui/hero_backgrounds/bg_hero_red.png"
	elif hero_faction == "Nguyễn":
		faction_path = "res://assets/ui/hero_backgrounds/bg_hero_green.png"
	elif hero_faction == "Tây Sơn":
		faction_path = "res://assets/ui/hero_backgrounds/bg_hero_blue.png"
	if ResourceLoader.exists(faction_path):
		faction_bg_tex = load(faction_path)

	if faction_bg_tex:
		var f_rect = TextureRect.new()
		f_rect.texture = faction_bg_tex
		f_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
		f_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		f_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		f_rect.modulate = Color(1.0, 1.0, 1.0, 0.40)
		right_stack.add_child(f_rect)

	# 2. Tranh tướng toàn thân / splash art sắc nét, rộng rãi, sáng rõ 100%
	if hero_tex:
		var hero_img = TextureRect.new()
		hero_img.texture = hero_tex
		hero_img.set_anchors_preset(Control.PRESET_FULL_RECT)
		hero_img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		hero_img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		hero_img.mouse_filter = Control.MOUSE_FILTER_IGNORE
		hero_img.modulate = Color.WHITE
		right_stack.add_child(hero_img)

	# 3. Huy hiệu góc trên: "DANH TƯỚNG ĐẠI DIỆN"
	var top_badge = PanelContainer.new()
	top_badge.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	top_badge.anchor_left = 1.0
	top_badge.anchor_right = 1.0
	top_badge.offset_left = -160
	top_badge.offset_right = -10
	top_badge.offset_top = 10
	top_badge.offset_bottom = 34
	var tb_st = StyleBoxFlat.new()
	tb_st.bg_color = Color(0.04, 0.06, 0.12, 0.85)
	tb_st.border_width_left = 1
	tb_st.border_width_top = 1
	tb_st.border_width_right = 1
	tb_st.border_width_bottom = 1
	tb_st.border_color = Color(0.90, 0.75, 0.30, 0.75)
	tb_st.corner_radius_top_left = 6
	tb_st.corner_radius_top_right = 6
	tb_st.corner_radius_bottom_right = 6
	tb_st.corner_radius_bottom_left = 6
	top_badge.add_theme_stylebox_override("panel", tb_st)

	var tb_lbl = Label.new()
	tb_lbl.text = "🖼️ HÌNH NỀN HỒ SƠ"
	tb_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tb_lbl.add_theme_font_size_override("font_size", 10)
	tb_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.45))
	top_badge.add_child(tb_lbl)
	right_stack.add_child(top_badge)

	# 4. Thanh thông tin ở chân tranh tướng (Bottom Plaque): Tên tướng & Nút đổi nền
	var btm_plaque = PanelContainer.new()
	btm_plaque.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	btm_plaque.offset_top = -68
	var bp_st = StyleBoxFlat.new()
	bp_st.bg_color = Color(0.03, 0.04, 0.08, 0.88)
	bp_st.border_width_top = 1
	bp_st.border_color = Color(0.85, 0.70, 0.25, 0.6)
	bp_st.corner_radius_bottom_left = 10
	bp_st.corner_radius_bottom_right = 10
	btm_plaque.add_theme_stylebox_override("panel", bp_st)

	var bp_margin = MarginContainer.new()
	bp_margin.add_theme_constant_override("margin_left", 14)
	bp_margin.add_theme_constant_override("margin_right", 14)
	bp_margin.add_theme_constant_override("margin_top", 8)
	bp_margin.add_theme_constant_override("margin_bottom", 8)
	btm_plaque.add_child(bp_margin)

	var bp_hbox = HBoxContainer.new()
	bp_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	bp_hbox.add_theme_constant_override("separation", 10)
	bp_margin.add_child(bp_hbox)

	var t_vbox = VBoxContainer.new()
	t_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	t_vbox.add_theme_constant_override("separation", 2)

	var h_name_lbl = Label.new()
	h_name_lbl.text = "⚔️ " + hero_name.to_upper()
	h_name_lbl.add_theme_font_size_override("font_size", 15)
	h_name_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.40))
	h_name_lbl.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	h_name_lbl.add_theme_constant_override("shadow_offset_y", 1)
	t_vbox.add_child(h_name_lbl)

	var h_sub_lbl = Label.new()
	h_sub_lbl.text = "%s • %s" % [hero_faction, hero_title]
	h_sub_lbl.add_theme_font_size_override("font_size", 11)
	h_sub_lbl.add_theme_color_override("font_color", Color(0.78, 0.82, 0.92, 0.85))
	t_vbox.add_child(h_sub_lbl)
	bp_hbox.add_child(t_vbox)

	if is_self:
		var btn_change_bg = Button.new()
		btn_change_bg.text = "🖼️ ĐỔI NỀN"
		btn_change_bg.custom_minimum_size = Vector2(100, 32)
		_style_white_gold_button(btn_change_bg, 7, 2, Vector2(0, 1))
		btn_change_bg.pressed.connect(func():
			AudioManager.play_card_select()
			_show_profile_bg_selection_modal()
		)
		bp_hbox.add_child(btn_change_bg)

	right_stack.add_child(btm_plaque)

	return root_wrapper

func _build_title_selection_content() -> Control:
	var container = VBoxContainer.new()
	container.custom_minimum_size = Vector2(850, 520)
	container.add_theme_constant_override("separation", 14)

	var hint = Label.new()
	hint.text = "🎖️ Chọn danh hiệu tôn quý để hiển thị bên cạnh tên Tướng Quân trong khung hồ sơ, bảng xếp hạng và kênh trò chuyện:"
	hint.add_theme_font_size_override("font_size", 12)
	hint.add_theme_color_override("font_color", Color(0.85, 0.88, 0.95))
	hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	container.add_child(hint)

	var scroll = ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var list_vbox = VBoxContainer.new()
	list_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_vbox.add_theme_constant_override("separation", 10)
	scroll.add_child(list_vbox)
	container.add_child(scroll)

	var titles = AuthManager.get_available_titles() if AuthManager else []
	for t in titles:
		var t_id = str(t.get("id", ""))
		var t_name = str(t.get("name", ""))
		var t_desc = str(t.get("desc", ""))
		var t_req = str(t.get("req_text", ""))
		var is_unlocked = bool(t.get("unlocked", false))
		var is_equipped = (AuthManager.current_title == t_id) if AuthManager else false

		var card = PanelContainer.new()
		card.custom_minimum_size = Vector2(0, 84)
		var cs = StyleBoxFlat.new()
		cs.bg_color = Color(0.08, 0.10, 0.16, 0.95) if is_unlocked else Color(0.06, 0.07, 0.10, 0.80)
		cs.border_width_left = 2 if is_equipped else 1
		cs.border_width_top = 1
		cs.border_width_right = 1
		cs.border_width_bottom = 1
		cs.border_color = Color(1.0, 0.85, 0.3) if is_equipped else (Color(0.8, 0.4, 0.9, 0.6) if is_unlocked else Color(0.3, 0.3, 0.4, 0.4))
		cs.corner_radius_top_left = 8
		cs.corner_radius_top_right = 8
		cs.corner_radius_bottom_right = 8
		cs.corner_radius_bottom_left = 8
		card.add_theme_stylebox_override("panel", cs)

		var margin = MarginContainer.new()
		margin.add_theme_constant_override("margin_left", 16)
		margin.add_theme_constant_override("margin_right", 16)
		margin.add_theme_constant_override("margin_top", 10)
		margin.add_theme_constant_override("margin_bottom", 10)
		card.add_child(margin)

		var hbox = HBoxContainer.new()
		hbox.add_theme_constant_override("separation", 16)
		margin.add_child(hbox)

		# 1. Live Badge Preview
		var badge_box = CenterContainer.new()
		badge_box.custom_minimum_size = Vector2(100, 0)
		var badge_node = preload("res://scripts/ui/title_badge.gd").new(t_id)
		badge_box.add_child(badge_node)
		hbox.add_child(badge_box)

		# 2. Info
		var info_v = VBoxContainer.new()
		info_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		info_v.add_theme_constant_override("separation", 3)

		var title_lbl = Label.new()
		title_lbl.text = "DANH HIỆU %s" % t_name
		title_lbl.add_theme_font_size_override("font_size", 14)
		title_lbl.add_theme_color_override("font_color", Color(1.0, 0.9, 0.4) if is_unlocked else COLOR_TEXT_MUTED)
		info_v.add_child(title_lbl)

		var desc_lbl = Label.new()
		desc_lbl.text = t_desc
		desc_lbl.add_theme_font_size_override("font_size", 11)
		desc_lbl.add_theme_color_override("font_color", Color(0.75, 0.8, 0.9, 0.85))
		info_v.add_child(desc_lbl)

		var req_lbl = Label.new()
		if is_unlocked:
			req_lbl.text = "✓ Đã mở khóa"
			req_lbl.add_theme_color_override("font_color", Color(0.3, 0.9, 0.5))
		else:
			req_lbl.text = "🔒 " + t_req
			req_lbl.add_theme_color_override("font_color", Color(0.95, 0.45, 0.35))
		req_lbl.add_theme_font_size_override("font_size", 10)
		info_v.add_child(req_lbl)

		hbox.add_child(info_v)

		# 3. Action Button
		var act_box = CenterContainer.new()
		act_box.custom_minimum_size = Vector2(150, 0)
		if is_unlocked:
			if is_equipped:
				var btn_unequip = Button.new()
				btn_unequip.text = "❌ THÁO RA"
				btn_unequip.custom_minimum_size = Vector2(140, 36)
				_style_white_gold_button(btn_unequip, 6, 2, Vector2(0, 1))
				btn_unequip.pressed.connect(func():
					AudioManager.play_card_select()
					AuthManager.unequip_title()
					_show_title_selection_modal()
				)
				act_box.add_child(btn_unequip)
			else:
				var btn_equip = Button.new()
				btn_equip.text = "⚡ TRANG BỊ"
				btn_equip.custom_minimum_size = Vector2(140, 36)
				_style_bronze_drum_cta(btn_equip)
				btn_equip.pressed.connect(func():
					AudioManager.play_card_select()
					AuthManager.equip_title(t_id)
					_show_title_selection_modal()
				)
				act_box.add_child(btn_equip)
		else:
			var btn_locked = Button.new()
			btn_locked.text = "CHƯA MỞ KHÓA"
			btn_locked.disabled = true
			btn_locked.custom_minimum_size = Vector2(140, 36)
			act_box.add_child(btn_locked)

		hbox.add_child(act_box)
		list_vbox.add_child(card)

	# Bottom row: Back to Profile button
	var bot_hbox = HBoxContainer.new()
	bot_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	var back_btn = Button.new()
	back_btn.text = "← QUAY LẠI HỒ SƠ"
	back_btn.custom_minimum_size = Vector2(220, 38)
	_style_white_gold_button(back_btn, 8, 2, Vector2(0, 1))
	back_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_on_profile_clicked()
	)
	bot_hbox.add_child(back_btn)
	container.add_child(bot_hbox)

	return container

func _build_profile_bg_selection_content() -> Control:
	var container = VBoxContainer.new()
	container.custom_minimum_size = Vector2(850, 520)
	container.add_theme_constant_override("separation", 12)

	var hint = Label.new()
	hint.text = "🖼️ Chọn 1 Danh Tướng đã sở hữu (với trang phục đang mang) để làm nền cho khung hồ sơ Tướng Quân:"
	hint.add_theme_font_size_override("font_size", 12)
	hint.add_theme_color_override("font_color", Color(0.85, 0.88, 0.95))
	container.add_child(hint)

	var scroll = ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	var grid = GridContainer.new()
	grid.columns = 4
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 14)
	grid.add_theme_constant_override("v_separation", 14)
	scroll.add_child(grid)
	container.add_child(scroll)

	var cur_bg_id = AuthManager.current_profile_bg if AuthManager else 0

	# 1. Thẻ mặc định (Không dùng nền ảnh)
	var def_card = PanelContainer.new()
	def_card.custom_minimum_size = Vector2(195, 230)
	var ds = StyleBoxFlat.new()
	ds.bg_color = Color(0.08, 0.10, 0.16, 0.95)
	ds.border_width_left = 2 if cur_bg_id == 0 else 1
	ds.border_width_top = 2 if cur_bg_id == 0 else 1
	ds.border_width_right = 2 if cur_bg_id == 0 else 1
	ds.border_width_bottom = 2 if cur_bg_id == 0 else 1
	ds.border_color = Color(1.0, 0.85, 0.3) if cur_bg_id == 0 else Color(0.4, 0.4, 0.5, 0.5)
	ds.corner_radius_top_left = 10
	ds.corner_radius_top_right = 10
	ds.corner_radius_bottom_right = 10
	ds.corner_radius_bottom_left = 10
	def_card.add_theme_stylebox_override("panel", ds)

	var def_v = VBoxContainer.new()
	def_v.alignment = BoxContainer.ALIGNMENT_CENTER
	def_v.add_theme_constant_override("separation", 8)

	var def_icon = Label.new()
	def_icon.text = "🌌"
	def_icon.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	def_icon.add_theme_font_size_override("font_size", 48)
	def_v.add_child(def_icon)

	var def_name = Label.new()
	def_name.text = "Mặc Định"
	def_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	def_name.add_theme_font_size_override("font_size", 14)
	def_name.add_theme_color_override("font_color", Color(1.0, 0.85, 0.3))
	def_v.add_child(def_name)

	var def_sub = Label.new()
	def_sub.text = "Nền tối hoàng gia"
	def_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	def_sub.add_theme_font_size_override("font_size", 10)
	def_sub.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	def_v.add_child(def_sub)

	if cur_bg_id == 0:
		var active_lbl = Label.new()
		active_lbl.text = "✅ ĐANG DÙNG"
		active_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		active_lbl.add_theme_font_size_override("font_size", 11)
		active_lbl.add_theme_color_override("font_color", Color(0.3, 0.9, 0.5))
		def_v.add_child(active_lbl)
	else:
		var btn_pick = Button.new()
		btn_pick.text = "CHỌN NỀN NÀY"
		btn_pick.custom_minimum_size = Vector2(130, 32)
		_style_white_gold_button(btn_pick, 6, 2, Vector2(0, 1))
		btn_pick.pressed.connect(func():
			AudioManager.play_card_select()
			AuthManager.set_profile_bg(0)
			_on_profile_clicked()
		)
		def_v.add_child(btn_pick)
	def_card.add_child(def_v)
	grid.add_child(def_card)

	# 2. Thẻ các tướng đã sở hữu
	if HeroDatabase:
		var all_heroes = HeroDatabase.get_all_heroes()
		for h in all_heroes:
			var hid = int(h.get("id", 0))
			if not HeroDatabase.is_hero_owned(hid):
				continue
			var eq_skin_id = HeroDatabase.get_equipped_skin_id(hid)
			var skin_tex = HeroDatabase.get_skin_texture(hid, eq_skin_id)
			if not skin_tex:
				var av = str(h.get("avatarPath", h.get("avatar", "")))
				if ResourceLoader.exists(av): skin_tex = load(av)

			var h_card = PanelContainer.new()
			h_card.custom_minimum_size = Vector2(195, 230)
			var cs = StyleBoxFlat.new()
			var is_cur = (cur_bg_id == hid)
			cs.bg_color = Color(0.08, 0.10, 0.16, 0.95)
			cs.border_width_left = 2 if is_cur else 1
			cs.border_width_top = 2 if is_cur else 1
			cs.border_width_right = 2 if is_cur else 1
			cs.border_width_bottom = 2 if is_cur else 1
			cs.border_color = Color(1.0, 0.85, 0.3) if is_cur else Color(0.4, 0.4, 0.5, 0.5)
			cs.corner_radius_top_left = 10
			cs.corner_radius_top_right = 10
			cs.corner_radius_bottom_right = 10
			cs.corner_radius_bottom_left = 10
			h_card.add_theme_stylebox_override("panel", cs)

			var hv = VBoxContainer.new()
			hv.alignment = BoxContainer.ALIGNMENT_CENTER
			hv.add_theme_constant_override("separation", 6)

			var img_rect = TextureRect.new()
			img_rect.custom_minimum_size = Vector2(100, 110)
			img_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			img_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			if skin_tex: img_rect.texture = skin_tex
			hv.add_child(img_rect)

			var name_l = Label.new()
			name_l.text = str(h.get("name", "Danh Tướng"))
			name_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			name_l.add_theme_font_size_override("font_size", 12)
			name_l.add_theme_color_override("font_color", Color(1.0, 0.9, 0.4))
			hv.add_child(name_l)

			var skin_l = Label.new()
			skin_l.text = "Trang phục đang dùng" if eq_skin_id != "default" else "Mặc định"
			skin_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			skin_l.add_theme_font_size_override("font_size", 9)
			skin_l.add_theme_color_override("font_color", Color(0.7, 0.8, 0.9, 0.8))
			hv.add_child(skin_l)

			if is_cur:
				var active_l = Label.new()
				active_l.text = "✅ ĐANG LÀM NỀN"
				active_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
				active_l.add_theme_font_size_override("font_size", 11)
				active_l.add_theme_color_override("font_color", Color(0.3, 0.9, 0.5))
				hv.add_child(active_l)
			else:
				var btn_set = Button.new()
				btn_set.text = "CHỌN LÀM NỀN"
				btn_set.custom_minimum_size = Vector2(130, 32)
				_style_bronze_drum_cta(btn_set)
				var cap_hid = hid
				btn_set.pressed.connect(func():
					AudioManager.play_card_select()
					AuthManager.set_profile_bg(cap_hid)
					_on_profile_clicked()
				)
				hv.add_child(btn_set)

			h_card.add_child(hv)
			grid.add_child(h_card)

	# Bottom row: Back to Profile button
	var bot_hbox = HBoxContainer.new()
	bot_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	var back_btn = Button.new()
	back_btn.text = "← QUAY LẠI HỒ SƠ"
	back_btn.custom_minimum_size = Vector2(220, 38)
	_style_white_gold_button(back_btn, 8, 2, Vector2(0, 1))
	back_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_on_profile_clicked()
	)
	bot_hbox.add_child(back_btn)
	container.add_child(bot_hbox)

	return container

func _create_profile_card_row(icon_node: Control, title_text: String, main_val_text: String, main_val_color: Color, sub_widget: Control) -> PanelContainer:
	var card = PanelContainer.new()
	card.custom_minimum_size = Vector2(0, 62)
	var cs = StyleBoxFlat.new()
	cs.bg_color = Color(0.06, 0.08, 0.14, 0.95)
	cs.border_width_left = 1
	cs.border_width_top = 1
	cs.border_width_right = 1
	cs.border_width_bottom = 1
	cs.border_color = Color(0.85, 0.70, 0.25, 0.35)
	cs.corner_radius_top_left = 8
	cs.corner_radius_top_right = 8
	cs.corner_radius_bottom_right = 8
	cs.corner_radius_bottom_left = 8
	cs.shadow_color = Color(0, 0, 0, 0.5)
	cs.shadow_size = 3
	cs.shadow_offset = Vector2(0, 1)
	card.add_theme_stylebox_override("panel", cs)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 12)
	margin.add_theme_constant_override("margin_right", 12)
	margin.add_theme_constant_override("margin_top", 6)
	margin.add_theme_constant_override("margin_bottom", 6)
	card.add_child(margin)

	var hbox = HBoxContainer.new()
	hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	hbox.add_theme_constant_override("separation", 10)
	margin.add_child(hbox)

	# 1. Khung Icon bên trái
	var icon_box = PanelContainer.new()
	icon_box.custom_minimum_size = Vector2(38, 38)
	var ib_style = StyleBoxFlat.new()
	ib_style.bg_color = Color(0.12, 0.15, 0.22, 0.9)
	ib_style.border_width_left = 1
	ib_style.border_width_top = 1
	ib_style.border_width_right = 1
	ib_style.border_width_bottom = 1
	ib_style.border_color = Color(0.9, 0.75, 0.3, 0.5)
	ib_style.corner_radius_top_left = 6
	ib_style.corner_radius_top_right = 6
	ib_style.corner_radius_bottom_right = 6
	ib_style.corner_radius_bottom_left = 6
	icon_box.add_theme_stylebox_override("panel", ib_style)

	icon_node.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	icon_node.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	icon_box.add_child(icon_node)
	hbox.add_child(icon_box)

	# 2. Thông tin chính ở giữa
	var mid_vbox = VBoxContainer.new()
	mid_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	mid_vbox.add_theme_constant_override("separation", 2)
	mid_vbox.custom_minimum_size = Vector2(148, 0)

	var t_lbl = Label.new()
	t_lbl.text = title_text
	t_lbl.add_theme_font_size_override("font_size", 10)
	t_lbl.add_theme_color_override("font_color", Color(0.70, 0.75, 0.85, 0.9))
	mid_vbox.add_child(t_lbl)

	var v_lbl = Label.new()
	v_lbl.text = main_val_text
	v_lbl.add_theme_font_size_override("font_size", 14)
	v_lbl.add_theme_color_override("font_color", main_val_color)
	v_lbl.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	v_lbl.add_theme_constant_override("shadow_offset_y", 1)
	mid_vbox.add_child(v_lbl)

	hbox.add_child(mid_vbox)

	# Vách ngăn dọc
	var sep = VSeparator.new()
	var sep_style = StyleBoxLine.new()
	sep_style.color = Color(0.4, 0.5, 0.65, 0.25)
	sep_style.vertical = true
	sep.add_theme_stylebox_override("separator", sep_style)
	hbox.add_child(sep)

	# 3. Widget chi tiết bên phải
	sub_widget.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hbox.add_child(sub_widget)

	return card

func _build_2v2_content() -> Control:
	var container = VBoxContainer.new()
	container.add_theme_constant_override("separation", 12)

	var lbl = Label.new()
	lbl.text = "Sảnh Ghép Đội Đấu Trường 2v2 Xếp Hạng:"
	lbl.add_theme_font_size_override("font_size", 14)
	lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	container.add_child(lbl)

	var desc = Label.new()
	desc.text = "Hệ thống sẽ ghép ngẫu nhiên 4 danh tướng chia làm 2 phe đối đầu theo luật bài tiêu chuẩn Đại Việt."
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc.add_theme_font_size_override("font_size", 12)
	desc.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	container.add_child(desc)

	var play_btn = Button.new()
	play_btn.custom_minimum_size = Vector2(0, 48)
	play_btn.text = "⚔️ TÌM TRẬN 2v2 XẾP HẠNG"
	_style_white_gold_action_button(play_btn)
	play_btn.pressed.connect(func():
		_start_2v2_matchmaking()
	)
	container.add_child(play_btn)

	return container

# --- 2v2 Real-Player Matchmaking System (Appwrite Singapore) ---
func _mode_player_count(mode_id: String) -> int:
	return 5 if mode_id == "dynasty_5" else (8 if mode_id == "dynasty_8" else 4)

func _mode_custom_title(mode_id: String) -> String:
	match mode_id:
		"dynasty_5":
			return "VƯƠNG TRIỀU 5 NGƯỜI"
		"dynasty_8":
			return "VƯƠNG TRIỀU 8 NGƯỜI"
		_:
			return "2v2 (2 CHỖ CÙNG PHE)"

func _open_custom_room_hub_modal() -> void:
	if not _active_custom_room.is_empty():
		var code := str(_active_custom_room.get("code", ""))
		_show_modal("🏰 PHÒNG #%s — %s" % [code, _mode_custom_title(str(_active_custom_room.get("modeId", "2v2")))], _build_custom_room_lobby_content(_active_custom_room))
	else:
		_show_modal("🏰 PHÒNG ĐẤU — TẠO & VÀO BẰNG ID", _build_custom_room_hub_content())

func _leave_active_custom_room() -> void:
	var code := str(_active_custom_room.get("code", ""))
	_active_custom_room = {}
	if NetworkClient and not code.is_empty():
		NetworkClient.leave_custom_room(code)

func _set_custom_room_status(msg: String, is_error: bool = true) -> void:
	if is_instance_valid(_custom_room_status_lbl):
		_custom_room_status_lbl.text = msg
		_custom_room_status_lbl.add_theme_color_override("font_color", Color(1.0, 0.42, 0.42) if is_error else Color(0.40, 0.95, 0.65))

func _on_custom_room_updated(room: Dictionary, extra: Dictionary) -> void:
	_active_custom_room = room.duplicate(true)
	var code := str(room.get("code", ""))
	var mode_id := str(room.get("modeId", "2v2"))
	var returned := bool(extra.get("returnedFromMatchmaking", false))
	if returned and is_matchmaking_active:
		_cancel_matchmaking_internal()
		_party_match_code = ""
		_party_members_snapshot = []
		_party_is_host = false
		_party_host_uid = ""
	_show_modal("🏰 PHÒNG #%s — %s" % [code, _mode_custom_title(mode_id)], _build_custom_room_lobby_content(room))

func _on_custom_room_error(err_msg: String) -> void:
	AudioManager.play_parry()
	_set_custom_room_status("⚠️ " + err_msg, true)

func _on_custom_room_closed(code: String, reason: String) -> void:
	var active_code := str(_active_custom_room.get("code", ""))
	var was_our_room := (not code.is_empty() and (code == active_code or code == _party_match_code))
	_active_custom_room = {}
	if not was_our_room:
		return
	if is_matchmaking_active:
		_cancel_matchmaking_internal()
	_party_match_code = ""
	_party_members_snapshot = []
	_party_is_host = false
	_party_host_uid = ""
	_show_modal("🏰 PHÒNG ĐẤU — TẠO & VÀO BẰNG ID", _build_custom_room_hub_content())
	_set_custom_room_status("⚠️ " + reason, true)

func _on_custom_room_started(payload: Dictionary) -> void:
	_active_custom_room = {}
	mm_is_cancelled = false
	is_matchmaking_active = false
	_party_match_code = ""
	_party_members_snapshot = []
	_party_is_host = false
	_party_host_uid = ""
	var room_dict: Dictionary = payload.get("room", {})
	var my_uid := NetworkClient.get_party_session_user_id() if NetworkClient else (AuthManager.current_user_id if AuthManager else "")
	var my_name := NetworkClient.get_party_session_user_name() if NetworkClient else (AuthManager.current_user_name if AuthManager else "Đại Tướng Quân")
	var host_uid := str(room_dict.get("hostUserId", ""))
	mm_current_room = room_dict
	mm_active_room_id = str(room_dict.get("roomId", payload.get("roomId", "")))
	mm_is_host = (host_uid == my_uid)
	_sync_my_seat_from_room(room_dict, my_uid, my_name)
	if AppwriteMatchmaking:
		AppwriteMatchmaking.my_session_user_id = my_uid
		AppwriteMatchmaking.my_session_user_name = my_name
		AppwriteMatchmaking.current_room = room_dict
		AppwriteMatchmaking.is_host = mm_is_host
	AudioManager.play_victory()
	_hide_modal_immediate()
	get_tree().change_scene_to_file("res://scenes/hero_select.tscn")

func _on_custom_room_matchmaking(payload: Dictionary) -> void:
	_active_custom_room = {}
	var mode_id := str(payload.get("modeId", "2v2"))
	_start_2v2_matchmaking(mode_id, payload)

func _on_custom_room_party_redirect(code: String, new_match_room_id: String) -> void:
	if code.is_empty() or code != _party_match_code or new_match_room_id.is_empty():
		return
	mm_active_room_id = new_match_room_id
	mm_is_host = false
	if AppwriteMatchmaking:
		AppwriteMatchmaking.is_host = false

func _style_custom_mode_option(btn: Button, selected: bool) -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.11, 0.20, 0.34, 0.98) if selected else Color(0.06, 0.09, 0.15, 0.92)
	sb.border_color = COLOR_GOLD_PRIMARY if selected else Color(0.28, 0.36, 0.50, 0.72)
	sb.set_border_width_all(2 if selected else 1)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	var hov := sb.duplicate() as StyleBoxFlat
	hov.border_color = Color(1.0, 0.90, 0.45, 1.0)
	btn.add_theme_stylebox_override("normal", sb)
	btn.add_theme_stylebox_override("hover", hov)
	btn.add_theme_stylebox_override("pressed", hov)
	btn.add_theme_stylebox_override("focus", hov)
	btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	btn.focus_mode = Control.FOCUS_NONE

func _build_custom_room_hub_content() -> Control:
	var root := VBoxContainer.new()
	root.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 12)

	var cols := HBoxContainer.new()
	cols.add_theme_constant_override("separation", 16)
	root.add_child(cols)

	# Left: Create Room with mode picker
	var create_panel := PanelContainer.new()
	create_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var cp_sb := StyleBoxFlat.new()
	cp_sb.bg_color = Color(0.06, 0.08, 0.14, 0.96)
	cp_sb.border_color = Color(0.25, 0.72, 0.95, 0.65)
	cp_sb.set_border_width_all(2)
	cp_sb.set_corner_radius_all(12)
	cp_sb.set_content_margin_all(16)
	create_panel.add_theme_stylebox_override("panel", cp_sb)
	cols.add_child(create_panel)

	var cv := VBoxContainer.new()
	cv.add_theme_constant_override("separation", 10)
	create_panel.add_child(cv)

	var c_hdr := Label.new()
	c_hdr.text = "✨ TẠO PHÒNG MỚI"
	c_hdr.add_theme_font_size_override("font_size", 16)
	c_hdr.add_theme_color_override("font_color", Color(1.0, 0.88, 0.40))
	cv.add_child(c_hdr)

	var c_sub := Label.new()
	c_sub.text = "Chọn chế độ để nhận ID phòng 6 chữ số riêng biệt mời bạn bè:"
	c_sub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	c_sub.add_theme_font_size_override("font_size", 12)
	c_sub.add_theme_color_override("font_color", Color(0.75, 0.84, 0.95))
	cv.add_child(c_sub)

	var mode_specs := [
		{"id":"boss_coop","title":"Hộ Quốc Công Boss · 3 người","desc":"Mời tối đa hai bạn cùng đánh Boss, ghế còn thiếu được bổ sung máy."},
		{
			"id": "2v2",
			"title": "⚔️ 2v2 Xếp Hạng (2 Chỗ · Cùng 1 Phe)",
			"desc": "Chỉ mở 2 slot để 2 người chung đội (Phe Rồng), khi tìm trận giữ cùng team & tính Rank Sao."
		},
		{
			"id": "dynasty_5",
			"title": "👑 Vương Triều 5 Người (5 Chỗ Trống)",
			"desc": "Tạo 5 chỗ để bạn bè cùng vào chơi; chỗ còn trống tự ghép thêm khi bắt đầu tìm trận."
		},
		{
			"id": "dynasty_8",
			"title": "🏯 Vương Triều 8 Người (8 Chỗ Trống)",
			"desc": "Tạo 8 chỗ để tối đa 8 người cùng chơi; chỗ còn trống tự ghép thêm khi bắt đầu tìm trận."
		}
	]
	var mode_btns: Dictionary = {}
	for spec in mode_specs:
		var m_id := str(spec["id"])
		var btn := Button.new()
		btn.custom_minimum_size = Vector2(0, 68)
		btn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		btn.text = "%s
%s" % [str(spec["title"]), str(spec["desc"])]
		btn.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		btn.add_theme_font_size_override("font_size", 12)
		btn.add_theme_color_override("font_color", Color(0.95, 0.97, 1.0))
		_style_custom_mode_option(btn, _custom_room_create_mode == m_id)
		btn.pressed.connect(func():
			AudioManager.play_card_select()
			_custom_room_create_mode = m_id
			for k in mode_btns.keys():
				_style_custom_mode_option(mode_btns[k], k == _custom_room_create_mode)
		)
		mode_btns[m_id] = btn
		cv.add_child(btn)

	var create_btn := Button.new()
	create_btn.custom_minimum_size = Vector2(0, 48)
	create_btn.text = "➕ TẠO PHÒNG & LẤY ID 6 SỐ"
	_style_bronze_drum_cta(create_btn)
	create_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_set_custom_room_status("⏳ Đang khởi tạo phòng trên máy chủ...", false)
		if NetworkClient:
			if not NetworkClient.is_connected_to_server:
				NetworkClient.connect_to_server()
			NetworkClient.create_custom_room(_custom_room_create_mode)
	)
	cv.add_child(create_btn)

	# Right: Join by 6-digit Room ID
	var join_panel := PanelContainer.new()
	join_panel.custom_minimum_size = Vector2(360, 0)
	var jp_sb := StyleBoxFlat.new()
	jp_sb.bg_color = Color(0.08, 0.06, 0.13, 0.96)
	jp_sb.border_color = Color(0.96, 0.34, 0.68, 0.68)
	jp_sb.set_border_width_all(2)
	jp_sb.set_corner_radius_all(12)
	jp_sb.set_content_margin_all(16)
	join_panel.add_theme_stylebox_override("panel", jp_sb)
	cols.add_child(join_panel)

	var jv := VBoxContainer.new()
	jv.add_theme_constant_override("separation", 12)
	join_panel.add_child(jv)

	var j_hdr := Label.new()
	j_hdr.text = "🔑 NHẬP ID VÀO PHÒNG"
	j_hdr.add_theme_font_size_override("font_size", 16)
	j_hdr.add_theme_color_override("font_color", Color(1.0, 0.62, 0.85))
	jv.add_child(j_hdr)

	var j_desc := Label.new()
	j_desc.text = "Nhập chính xác ID phòng gồm 6 chữ số từ bạn bè để tham gia ngay (2v2 cùng phe hoặc Vương Triều 5/8 người)."
	j_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	j_desc.add_theme_font_size_override("font_size", 12)
	j_desc.add_theme_color_override("font_color", Color(0.78, 0.82, 0.92))
	jv.add_child(j_desc)

	var code_edit := LineEdit.new()
	code_edit.custom_minimum_size = Vector2(0, 56)
	code_edit.max_length = 6
	code_edit.alignment = HORIZONTAL_ALIGNMENT_CENTER
	code_edit.placeholder_text = "Nhập 6 số (VD: 482913)"
	code_edit.add_theme_font_size_override("font_size", 24)
	code_edit.add_theme_color_override("font_color", Color(1.0, 0.92, 0.45))
	var ce_norm := StyleBoxFlat.new()
	ce_norm.bg_color = Color(0.03, 0.04, 0.08, 1.0)
	ce_norm.border_color = Color(0.45, 0.55, 0.72, 0.85)
	ce_norm.set_border_width_all(2)
	ce_norm.set_corner_radius_all(10)
	var ce_focus := ce_norm.duplicate() as StyleBoxFlat
	ce_focus.border_color = COLOR_GOLD_PRIMARY
	code_edit.add_theme_stylebox_override("normal", ce_norm)
	code_edit.add_theme_stylebox_override("focus", ce_focus)
	_custom_room_code_input = code_edit
	jv.add_child(code_edit)

	var submit_join := func():
		AudioManager.play_card_select()
		var raw_code := code_edit.text.strip_edges()
		var digits_only := ""
		for i in range(raw_code.length()):
			var ch := raw_code.substr(i, 1)
			if ch >= "0" and ch <= "9":
				digits_only += ch
		if digits_only.length() != 6:
			_set_custom_room_status("⚠️ Vui lòng nhập đúng ID gồm 6 chữ số.", true)
			return
		_set_custom_room_status("⏳ Đang vào phòng #%s..." % digits_only, false)
		if NetworkClient:
			if not NetworkClient.is_connected_to_server:
				NetworkClient.connect_to_server()
			NetworkClient.join_custom_room(digits_only)

	code_edit.text_submitted.connect(func(_t: String): submit_join.call())

	var join_btn := Button.new()
	join_btn.custom_minimum_size = Vector2(0, 48)
	join_btn.text = "🚪 VÀO PHÒNG BẰNG ID"
	var jb_norm := StyleBoxFlat.new()
	jb_norm.bg_color = Color(0.12, 0.44, 0.72, 1.0)
	jb_norm.border_color = Color(0.38, 0.88, 1.0, 0.95)
	jb_norm.set_border_width_all(2)
	jb_norm.set_corner_radius_all(10)
	var jb_hov := jb_norm.duplicate() as StyleBoxFlat
	jb_hov.bg_color = Color(0.18, 0.54, 0.86, 1.0)
	join_btn.add_theme_stylebox_override("normal", jb_norm)
	join_btn.add_theme_stylebox_override("hover", jb_hov)
	join_btn.add_theme_stylebox_override("pressed", jb_norm)
	join_btn.add_theme_stylebox_override("focus", jb_hov)
	join_btn.add_theme_color_override("font_color", Color.WHITE)
	join_btn.add_theme_color_override("font_hover_color", Color.WHITE)
	join_btn.add_theme_font_size_override("font_size", 15)
	join_btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	join_btn.pressed.connect(submit_join)
	jv.add_child(join_btn)

	var tip_lbl := Label.new()
	tip_lbl.text = "💡 Phòng lưu trực tiếp trên máy chủ trận đấu — không tốn tài nguyên và giữ nguyên đội hình khi ghép trận."
	tip_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	tip_lbl.add_theme_font_size_override("font_size", 11)
	tip_lbl.add_theme_color_override("font_color", Color(0.58, 0.72, 0.85, 0.9))
	jv.add_child(tip_lbl)

	_custom_room_status_lbl = Label.new()
	_custom_room_status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_custom_room_status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_custom_room_status_lbl.add_theme_font_size_override("font_size", 13)
	if NetworkClient and not NetworkClient.is_connected_to_server:
		_set_custom_room_status("⚠️ Đang kết nối máy chủ Render...", true)
	else:
		_custom_room_status_lbl.text = ""
	root.add_child(_custom_room_status_lbl)

	return root

func _build_custom_room_slot_card(slot: Dictionary, code: String, is_2v2_room: bool, am_host: bool, my_uid: String) -> Control:
	var is_empty := bool(slot.get("isEmpty", true))
	var s_num := int(slot.get("slotNumber", 1))
	var is_slot_host := bool(slot.get("isHost", false))
	var uid := str(slot.get("userId", ""))
	var is_me := (not is_empty and not my_uid.is_empty() and uid == my_uid)

	var card := PanelContainer.new()
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	card.custom_minimum_size = Vector2(0, 128 if is_2v2_room else 112)
	var sb := StyleBoxFlat.new()
	if is_empty:
		sb.bg_color = Color(0.05, 0.06, 0.10, 0.78)
		sb.border_color = Color(0.25, 0.30, 0.42, 0.55)
	elif is_2v2_room:
		sb.bg_color = Color(0.07, 0.16, 0.28, 0.96)
		sb.border_color = COLOR_GOLD_PRIMARY if is_me else Color(0.25, 0.82, 1.0, 0.88)
	else:
		sb.bg_color = Color(0.11, 0.14, 0.24, 0.96) if is_me else Color(0.07, 0.10, 0.17, 0.94)
		sb.border_color = COLOR_GOLD_PRIMARY if is_me else Color(0.40, 0.65, 0.92, 0.75)
	sb.set_border_width_all(2 if (is_me or not is_empty) else 1)
	sb.set_corner_radius_all(10)
	sb.set_content_margin_all(10)
	card.add_theme_stylebox_override("panel", sb)

	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 4)
	card.add_child(vb)

	var top_row := HBoxContainer.new()
	var slot_lbl := Label.new()
	slot_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slot_lbl.text = "🐉 ĐỒNG ĐỘI %d" % s_num if is_2v2_room else "CHỖ %d" % s_num
	slot_lbl.add_theme_font_size_override("font_size", 11)
	slot_lbl.add_theme_color_override("font_color", Color(0.40, 0.88, 1.0) if is_2v2_room else Color(0.75, 0.82, 0.92))
	top_row.add_child(slot_lbl)

	if not is_empty and is_slot_host:
		var h_lbl := Label.new()
		h_lbl.text = "👑 CHỦ PHÒNG"
		h_lbl.add_theme_font_size_override("font_size", 10)
		h_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
		top_row.add_child(h_lbl)
	elif not is_empty and am_host and not is_me:
		var kick_btn := Button.new()
		kick_btn.text = "✕"
		kick_btn.tooltip_text = "Mời ra khỏi phòng"
		kick_btn.custom_minimum_size = Vector2(22, 22)
		_style_cancel_red_button(kick_btn)
		kick_btn.add_theme_font_size_override("font_size", 10)
		var cap_slot := s_num
		kick_btn.pressed.connect(func():
			AudioManager.play_card_select()
			if NetworkClient:
				NetworkClient.kick_custom_room_member(code, cap_slot)
		)
		top_row.add_child(kick_btn)
	vb.add_child(top_row)

	if is_empty:
		var empty_lbl := Label.new()
		empty_lbl.text = "⏳ Chỗ trống
Nhập ID %s" % code
		empty_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		empty_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		empty_lbl.size_flags_vertical = Control.SIZE_EXPAND_FILL
		empty_lbl.add_theme_font_size_override("font_size", 12)
		empty_lbl.add_theme_color_override("font_color", Color(0.50, 0.56, 0.68))
		vb.add_child(empty_lbl)
	else:
		var uname := str(slot.get("userName", "Chiến Tướng"))
		var name_lbl := Label.new()
		name_lbl.text = ("%s (BẠN)" % uname) if is_me else uname
		name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		name_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		name_lbl.add_theme_font_size_override("font_size", 14 if is_2v2_room else 13)
		name_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.52) if is_me else Color.WHITE)
		vb.add_child(name_lbl)

		var sub := Label.new()
		var lv := int(slot.get("level", 1))
		if is_2v2_room and RankSystem:
			var r_idx := int(slot.get("rankIndex", 0))
			var r_stars := int(slot.get("rankStars", 0))
			sub.text = "Cấp %d · %s (%d⭐)" % [lv, RankSystem.get_rank_name(r_idx), r_stars]
		else:
			sub.text = "Cấp %d · ✅ Sẵn sàng" % lv
		sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		sub.add_theme_font_size_override("font_size", 11)
		sub.add_theme_color_override("font_color", Color(0.45, 0.92, 0.62))
		vb.add_child(sub)

	return card

func _build_custom_room_lobby_content(room: Dictionary) -> Control:
	var code := str(room.get("code", ""))
	var mode_id := str(room.get("modeId", "2v2"))
	var is_2v2_room := (mode_id in ["2v2", "brawl_weekly","boss_coop"])
	var lobby_slots: int = int(room.get("lobbySlots", 2 if is_2v2_room else 5))
	var match_max: int = int(room.get("matchMaxPlayers", 4 if is_2v2_room else lobby_slots))
	var member_count: int = int(room.get("memberCount", 1))
	var host_uid := str(room.get("hostUserId", ""))
	var my_uid := NetworkClient.get_party_session_user_id() if NetworkClient else (AuthManager.current_user_id if AuthManager else "")
	var am_host := (not my_uid.is_empty() and host_uid == my_uid)

	var root := VBoxContainer.new()
	root.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	root.add_theme_constant_override("separation", 12)

	# 1. Top Room Code + Switch Mode Banner
	var banner := PanelContainer.new()
	var b_sb := StyleBoxFlat.new()
	b_sb.bg_color = Color(0.06, 0.09, 0.16, 0.96)
	b_sb.border_color = COLOR_GOLD_PRIMARY
	b_sb.set_border_width_all(2)
	b_sb.set_corner_radius_all(12)
	b_sb.set_content_margin_all(14)
	banner.add_theme_stylebox_override("panel", b_sb)
	root.add_child(banner)

	var bh := HBoxContainer.new()
	bh.add_theme_constant_override("separation", 14)
	banner.add_child(bh)

	var id_vb := VBoxContainer.new()
	id_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	id_vb.add_theme_constant_override("separation", 3)
	bh.add_child(id_vb)

	var id_lbl := Label.new()
	id_lbl.text = "🔑 ID PHÒNG:  %s" % code
	id_lbl.add_theme_font_size_override("font_size", 24)
	id_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.42))
	id_vb.add_child(id_lbl)

	var sub_lbl := Label.new()
	if is_2v2_room:
		sub_lbl.text = "⚔️ 2v2 Dual Cùng Phe (%d/2 chỗ) — Giữ cả 2 người chung Phe Rồng, tìm thêm 2 đối thủ & tính Rank Sao" % member_count
	else:
		sub_lbl.text = "👑 %s (%d/%d người) — Đủ %d người vào chọn tướng ngay, thiếu sẽ tìm trận ghép thêm như bình thường" % [
			_mode_custom_title(mode_id), member_count, lobby_slots, match_max
		]
	sub_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sub_lbl.add_theme_font_size_override("font_size", 12)
	sub_lbl.add_theme_color_override("font_color", Color(0.74, 0.86, 0.98))
	id_vb.add_child(sub_lbl)

	var copy_box := VBoxContainer.new()
	copy_box.alignment = BoxContainer.ALIGNMENT_CENTER
	copy_box.add_theme_constant_override("separation", 4)
	bh.add_child(copy_box)

	var copy_btn := Button.new()
	copy_btn.custom_minimum_size = Vector2(148, 38)
	copy_btn.text = "📋 SAO CHÉP ID"
	_style_white_gold_button(copy_btn, 8, 2, Vector2.ZERO)
	copy_box.add_child(copy_btn)

	_custom_room_copy_feedback_lbl = Label.new()
	_custom_room_copy_feedback_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_custom_room_copy_feedback_lbl.add_theme_font_size_override("font_size", 11)
	_custom_room_copy_feedback_lbl.add_theme_color_override("font_color", Color(0.40, 0.95, 0.62))
	copy_box.add_child(_custom_room_copy_feedback_lbl)

	copy_btn.pressed.connect(func():
		AudioManager.play_card_select()
		DisplayServer.clipboard_set(code)
		if is_instance_valid(_custom_room_copy_feedback_lbl):
			_custom_room_copy_feedback_lbl.text = "✓ Đã chép %s!" % code
	)

	if am_host:
		var switch_row := HBoxContainer.new()
		switch_row.alignment = BoxContainer.ALIGNMENT_CENTER
		switch_row.add_theme_constant_override("separation", 10)
		var modes_switch := [
			{"id":"boss_coop","label":"Công Boss · 3 người"},
			{"id": "2v2", "label": "⚔️ 2v2 (2 Chỗ Cùng Phe)"},
			{"id": "dynasty_5", "label": "👑 Vương Triều 5 Người"},
			{"id": "dynasty_8", "label": "🏯 Vương Triều 8 Người"}
		]
		for sw in modes_switch:
			var sw_id := str(sw["id"])
			var sw_btn := Button.new()
			sw_btn.custom_minimum_size = Vector2(175, 42)
			sw_btn.text = str(sw["label"])
			_style_custom_mode_option(sw_btn, sw_id == mode_id)
			sw_btn.add_theme_color_override("font_color", Color(1.0, 0.92, 0.45) if sw_id == mode_id else Color(0.84, 0.90, 0.98))
			sw_btn.pressed.connect(func():
				AudioManager.play_card_select()
				if sw_id != mode_id and NetworkClient:
					NetworkClient.set_custom_room_mode(code, sw_id)
			)
			switch_row.add_child(sw_btn)
		root.add_child(switch_row)

	# 2. Slots Grid (2 for 2v2, 5 for dynasty_5, 8 for dynasty_8)
	var grid := GridContainer.new()
	grid.columns = 2 if is_2v2_room else (5 if lobby_slots == 5 else 4)
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 12)
	var slots_arr: Array = room.get("slots", [])
	for s in slots_arr:
		if s is Dictionary:
			grid.add_child(_build_custom_room_slot_card(s, code, is_2v2_room, am_host, my_uid))
	root.add_child(grid)

	_custom_room_status_lbl = Label.new()
	_custom_room_status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_custom_room_status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_custom_room_status_lbl.add_theme_font_size_override("font_size", 13)
	root.add_child(_custom_room_status_lbl)

	# 3. Bottom Action Buttons
	var act_row := HBoxContainer.new()
	act_row.alignment = BoxContainer.ALIGNMENT_CENTER
	act_row.add_theme_constant_override("separation", 16)
	root.add_child(act_row)

	if am_host:
		var start_btn := Button.new()
		start_btn.custom_minimum_size = Vector2(300, 46)
		if not is_2v2_room and member_count >= match_max:
			start_btn.text = "⚔️ BẮT ĐẦU NGAY (ĐỦ %d/%d)" % [member_count, match_max]
		else:
			start_btn.text = "🔍 TÌM TRẬN NGAY (%d/%d)" % [member_count, match_max]
		_style_bronze_drum_cta(start_btn)
		start_btn.pressed.connect(func():
			AudioManager.play_slash()
			start_btn.disabled = true
			_set_custom_room_status("⏳ Đang chuẩn bị vào trận...", false)
			if NetworkClient:
				NetworkClient.start_custom_room(code)
		)
		act_row.add_child(start_btn)
	else:
		var host_name := "Chủ phòng"
		for s in slots_arr:
			if s is Dictionary and bool(s.get("isHost", false)):
				host_name = str(s.get("userName", "Chủ phòng"))
				break
		var wait_lbl := Label.new()
		wait_lbl.text = "⏳ Đang chờ %s bắt đầu tìm trận..." % host_name
		wait_lbl.add_theme_font_size_override("font_size", 14)
		wait_lbl.add_theme_color_override("font_color", Color(0.45, 0.88, 1.0))
		act_row.add_child(wait_lbl)

	var leave_btn := Button.new()
	leave_btn.custom_minimum_size = Vector2(180, 46)
	leave_btn.text = "🚪 RỜI PHÒNG"
	_style_cancel_red_button(leave_btn)
	leave_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_hide_modal()
	)
	act_row.add_child(leave_btn)

	return root

func _start_2v2_matchmaking(mode_id: String = "2v2", custom_match_payload: Dictionary = {}) -> void:
	_cancel_matchmaking_internal()
	var target_player_count := _mode_player_count(mode_id)
	var is_dynasty_mode := mode_id.begins_with("dynasty_")
	var mode_title := "HỘ QUỐC CÔNG BOSS" if mode_id == "boss_coop" else "LOẠN ĐẤU TUẦN" if mode_id == "brawl_weekly" else ("VƯƠNG TRIỀU %d NGƯỜI" % target_player_count if target_player_count > 4 else "2v2 XẾP HẠNG")

	var container = VBoxContainer.new()
	container.add_theme_constant_override("separation", 18)

	# Lấy thông tin Rank và Số Sao của người chơi
	var rank_idx = 0
	var rank_stars = 0
	if mode_id == "2v2" and AuthManager:
		rank_idx = AuthManager.current_2v2_rank_index
		rank_stars = AuthManager.current_2v2_stars

	var rank_name = "Dân Binh"
	var rank_icon_path = "res://assets/ui/ranks/dan_binh.png"
	var rank_color = Color(1.0, 0.85, 0.4)
	if mode_id == "2v2" and RankSystem:
		var rank_info = RankSystem.get_rank_info(rank_idx)
		rank_name = RankSystem.get_rank_name(rank_idx)
		rank_icon_path = RankSystem.get_rank_icon_path(rank_idx)
		rank_color = rank_info.get("color", Color(1.0, 0.85, 0.4))

	# 1. Matchmaking Status Card (Bên trái: Rank & Sao & Chức vị; Bên phải: Đang tìm trận & Số giây)
	var search_card = PanelContainer.new()
	search_card.custom_minimum_size = Vector2(500, 160)
	var sc_style = StyleBoxFlat.new()
	sc_style.bg_color = Color(0.06, 0.09, 0.15, 0.95)
	sc_style.border_width_left = 1
	sc_style.border_width_top = 1
	sc_style.border_width_right = 1
	sc_style.border_width_bottom = 1
	sc_style.border_color = COLOR_GOLD_PRIMARY
	sc_style.corner_radius_top_left = 12
	sc_style.corner_radius_top_right = 12
	sc_style.corner_radius_bottom_right = 12
	sc_style.corner_radius_bottom_left = 12
	sc_style.shadow_color = Color(0, 0, 0, 0.5)
	sc_style.shadow_size = 6
	sc_style.shadow_offset = Vector2(0, 3)
	search_card.add_theme_stylebox_override("panel", sc_style)

	var sc_margin = MarginContainer.new()
	sc_margin.add_theme_constant_override("margin_left", 24)
	sc_margin.add_theme_constant_override("margin_right", 24)
	sc_margin.add_theme_constant_override("margin_top", 16)
	sc_margin.add_theme_constant_override("margin_bottom", 16)
	search_card.add_child(sc_margin)

	var main_hbox = HBoxContainer.new()
	main_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	main_hbox.add_theme_constant_override("separation", 28)
	sc_margin.add_child(main_hbox)

	if mode_id == "2v2":
		# --- CỘT TRÁI: HÌNH RANK -> SỐ SAO -> TÊN CHỨC RANK ---
		var rank_col = VBoxContainer.new()
		rank_col.alignment = BoxContainer.ALIGNMENT_CENTER
		rank_col.custom_minimum_size = Vector2(160, 0)
		rank_col.add_theme_constant_override("separation", 6)
		main_hbox.add_child(rank_col)

		var rank_icon_rect = TextureRect.new()
		rank_icon_rect.custom_minimum_size = Vector2(88, 88)
		rank_icon_rect.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		rank_icon_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		rank_icon_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		if ResourceLoader.exists(rank_icon_path):
			rank_icon_rect.texture = load(rank_icon_path)
		rank_col.add_child(rank_icon_rect)

		var stars_hbox = HBoxContainer.new()
		stars_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
		stars_hbox.add_theme_constant_override("separation", 4)
		if rank_idx >= 11:
			var star_lbl = Label.new()
			star_lbl.text = "⭐"
			star_lbl.add_theme_font_size_override("font_size", 20)
			star_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.2, 1.0))
			stars_hbox.add_child(star_lbl)
			var count_lbl = Label.new()
			count_lbl.text = "x %d" % rank_stars
			count_lbl.add_theme_font_size_override("font_size", 16)
			count_lbl.add_theme_color_override("font_color", Color(1.0, 0.9, 0.5, 1.0))
			stars_hbox.add_child(count_lbl)
		else:
			for s in range(5):
				var star_lbl = Label.new()
				star_lbl.text = "⭐"
				star_lbl.add_theme_font_size_override("font_size", 20)
				if s < rank_stars:
					star_lbl.modulate = Color(1.3, 1.2, 0.5, 1.0)
					star_lbl.add_theme_color_override("font_color", Color(1.0, 0.95, 0.3, 1.0))
					star_lbl.add_theme_color_override("font_shadow_color", Color(1.0, 0.6, 0.0, 0.9))
				else:
					star_lbl.modulate = Color(0.18, 0.20, 0.28, 0.28)
					star_lbl.add_theme_color_override("font_color", Color(0.2, 0.22, 0.3, 0.5))
				stars_hbox.add_child(star_lbl)
		rank_col.add_child(stars_hbox)

		var rank_name_lbl = Label.new()
		rank_name_lbl.text = rank_name.to_upper()
		rank_name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		rank_name_lbl.add_theme_font_size_override("font_size", 16)
		rank_name_lbl.add_theme_color_override("font_color", rank_color)
		rank_name_lbl.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
		rank_col.add_child(rank_name_lbl)

		# --- ĐƯỜNG PHÂN CÁCH DỌC ---
		var sep = VSeparator.new()
		var sep_style = StyleBoxLine.new()
		sep_style.color = Color(0.4, 0.48, 0.6, 0.3)
		sep_style.vertical = true
		sep_style.thickness = 1
		sep.add_theme_stylebox_override("separator", sep_style)
		sep.custom_minimum_size = Vector2(1, 110)
		main_hbox.add_child(sep)

	# --- CỘT PHẢI: HIỆN ĐANG TÌM TRẬN VÀ SỐ GIÂY ---
	var status_col = VBoxContainer.new()
	status_col.alignment = BoxContainer.ALIGNMENT_CENTER
	status_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	status_col.add_theme_constant_override("separation", 14)
	main_hbox.add_child(status_col)

	var status_lbl = Label.new()
	status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	status_lbl.text = "🔍 Đang tìm trận..."
	status_lbl.add_theme_font_size_override("font_size", 18)
	status_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65, 1.0))
	status_col.add_child(status_lbl)

	var timer_badge = PanelContainer.new()
	timer_badge.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	var tb_style = StyleBoxFlat.new()
	tb_style.bg_color = Color(0.04, 0.07, 0.12, 0.95)
	tb_style.border_width_left = 1
	tb_style.border_width_top = 1
	tb_style.border_width_right = 1
	tb_style.border_width_bottom = 1
	tb_style.border_color = Color(0.35, 0.75, 0.95, 0.8)
	tb_style.corner_radius_top_left = 6
	tb_style.corner_radius_top_right = 6
	tb_style.corner_radius_bottom_right = 6
	tb_style.corner_radius_bottom_left = 6
	timer_badge.add_theme_stylebox_override("panel", tb_style)

	var tb_margin = MarginContainer.new()
	tb_margin.add_theme_constant_override("margin_left", 24)
	tb_margin.add_theme_constant_override("margin_right", 24)
	tb_margin.add_theme_constant_override("margin_top", 6)
	tb_margin.add_theme_constant_override("margin_bottom", 6)
	timer_badge.add_child(tb_margin)

	var timer_lbl = Label.new()
	timer_lbl.text = "⏳ 00:00"
	timer_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	timer_lbl.add_theme_font_size_override("font_size", 22)
	timer_lbl.add_theme_color_override("font_color", Color(0.4, 0.85, 1.0, 1.0))
	tb_margin.add_child(timer_lbl)
	status_col.add_child(timer_badge)

	container.add_child(search_card)

	# 2. Cancel Button
	var btn_hbox = HBoxContainer.new()
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	container.add_child(btn_hbox)

	var cancel_btn = Button.new()
	cancel_btn.custom_minimum_size = Vector2(260, 44)
	cancel_btn.text = "✕ HỦY TÌM TRẬN"
	_style_cancel_red_button(cancel_btn)
	cancel_btn.pressed.connect(func():
		AudioManager.play_card_select()
		_cancel_2v2_matchmaking()
	)
	btn_hbox.add_child(cancel_btn)

	var slot_nodes: Array = []

	var party_code := str(custom_match_payload.get("code", ""))
	var modal_title := ("⚔️ TÌM TRẬN %s (PHÒNG #%s)" % [mode_title, party_code]) if not party_code.is_empty() else ("⚔️ TÌM TRẬN %s" % mode_title)
	_show_modal(modal_title, container)

	is_matchmaking_active = true
	mm_is_cancelled = false
	if NetworkClient and NetworkClient.has_method("send_matchmaking_start"):
		NetworkClient.send_matchmaking_start(mode_id)
	mm_search_started_at_ms = Time.get_ticks_msec()
	mm_active_room_id = ""
	mm_is_host = false
	mm_current_room = {}
	mm_session_user_id = ""
	_party_match_code = str(custom_match_payload.get("code", ""))
	_party_host_uid = str(custom_match_payload.get("hostUserId", ""))
	_party_members_snapshot = []
	_party_is_host = false
	if AppwriteMatchmaking:
		AppwriteMatchmaking.current_room = {}
		AppwriteMatchmaking.my_session_user_id = ""
		AppwriteMatchmaking.my_session_user_name = ""

	_run_2v2_matchmaking_loop(status_lbl, timer_lbl, slot_nodes, mode_id, target_player_count, custom_match_payload)
	_update_matchmaking_timer(timer_lbl)

func _update_matchmaking_timer(timer_lbl: Label) -> void:
	while is_matchmaking_active and not mm_is_cancelled and is_instance_valid(timer_lbl):
		var elapsed = max(0, int((Time.get_ticks_msec() - mm_search_started_at_ms) / 1000))
		timer_lbl.text = "⏳ %02d:%02d" % [elapsed / 60, elapsed % 60]
		await get_tree().create_timer(1.0).timeout

func _style_cancel_red_button(btn: Button) -> void:
	var norm = StyleBoxFlat.new()
	norm.bg_color = Color(0.80, 0.20, 0.22, 1.0)
	norm.border_width_left = 2
	norm.border_width_top = 2
	norm.border_width_right = 2
	norm.border_width_bottom = 2
	norm.border_color = Color(1.0, 0.85, 0.35, 0.9)
	norm.corner_radius_top_left = 8
	norm.corner_radius_top_right = 8
	norm.corner_radius_bottom_right = 8
	norm.corner_radius_bottom_left = 8
	norm.shadow_color = Color(0, 0, 0, 0.4)
	norm.shadow_size = 5
	norm.shadow_offset = Vector2(0, 3)

	var hov = norm.duplicate()
	hov.bg_color = Color(0.92, 0.26, 0.28, 1.0)
	hov.border_color = Color(1.0, 0.95, 0.6, 1.0)

	var press = norm.duplicate()
	press.bg_color = Color(0.68, 0.15, 0.18, 1.0)

	btn.add_theme_stylebox_override("normal", norm)
	btn.add_theme_stylebox_override("hover", hov)
	btn.add_theme_stylebox_override("pressed", press)
	btn.add_theme_color_override("font_color", Color.WHITE)
	btn.add_theme_color_override("font_hover_color", Color.WHITE)
	btn.add_theme_font_size_override("font_size", 14)

func _cancel_2v2_matchmaking() -> void:
	var p_code := _party_match_code
	var was_p_host := _party_is_host
	_cancel_matchmaking_internal()
	if not p_code.is_empty():
		_party_match_code = ""
		_party_members_snapshot = []
		_party_is_host = false
		_party_host_uid = ""
		if was_p_host and NetworkClient:
			NetworkClient.cancel_custom_room_match(p_code)
			return
		if NetworkClient:
			NetworkClient.leave_custom_room(p_code)
	_hide_modal()

func _update_matchmaking_status_count(status_lbl: Label, room: Dictionary, _time_remaining: float = -1.0) -> void:
	if not is_instance_valid(status_lbl):
		return
	var count = 1
	var slots = room.get("slots", [])
	var is_boss := str(room.get("modeId","")) == "boss_coop"
	if slots is Array and not slots.is_empty():
		var non_empty = 0
		for s in slots:
			if s is Dictionary and (not is_boss or int(s.get("seatNumber",0)) != 4) and not s.get("isEmpty", false) and s.get("userId", "") != "" and s.get("userId", "") != "empty":
				non_empty += 1
		count = clampi(non_empty, 1, maxi(4, slots.size()))
	var target_count = 3 if is_boss else maxi(4, slots.size())
	if count >= target_count:
		status_lbl.text = "⚔️ Đã tìm thấy trận đấu! Đang vào trận..."
		status_lbl.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
	elif not _party_match_code.is_empty():
		status_lbl.text = "🔍 Phòng #%s đang ghép trận (%d/%d người)..." % [_party_match_code, count, target_count]
		status_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65, 1.0))
	else:
		status_lbl.text = "🔍 Đang tìm trận..."
		status_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65, 1.0))

func _update_matchmaking_slots_visual(room: Dictionary, my_user_id: String, slot_nodes: Array) -> void:
	if room.is_empty():
		return
	var slots = room.get("slots", [])
	for i in range(slot_nodes.size()):
		if i >= slot_nodes.size():
			break
		var node_dict = slot_nodes[i]
		var sp_style: StyleBoxFlat = node_dict.get("style", null)
		var name_l: Label = node_dict.get("name_lbl", null)
		var status_l: Label = node_dict.get("status_lbl", null)
		var rank_l: Label = node_dict.get("rank_lbl", null)
		var t_badge: Label = node_dict.get("team_badge", null)

		if not is_instance_valid(name_l) or not is_instance_valid(status_l) or not is_instance_valid(rank_l) or not is_instance_valid(sp_style):
			continue

		if i < slots.size():
			var s = slots[i]
			if not (s is Dictionary):
				continue
			var is_empty = bool(s.get("isEmpty", false)) or s.get("userId", "") == "" or s.get("userId", "") == "empty"
			var is_drag = bool(s.get("isDragon", (i == 0 or i == 2)))
			var is_ai = bool(s.get("isAI", false))
			var my_user_name = AuthManager.current_user_name if AuthManager else ""
			var is_me = false
			if AppwriteMatchmaking:
				is_me = AppwriteMatchmaking.is_same_user(s.get("userId", ""), s.get("userName", ""), my_user_id, my_user_name)
			else:
				is_me = (s.get("userId", "") == my_user_id)

			if is_empty:
				name_l.text = "Ghế %d: Đang tìm người chơi..." % (i + 1)
				name_l.add_theme_color_override("font_color", Color(0.55, 0.62, 0.75, 1.0))
				status_l.text = "⏳ Đang tìm kiếm..."
				status_l.add_theme_color_override("font_color", Color(0.45, 0.52, 0.65, 1.0))
				rank_l.text = ""
				sp_style.bg_color = Color(0.06, 0.09, 0.15, 0.95)
				sp_style.border_color = Color(0.2, 0.28, 0.4, 0.7)
			else:
				# Hiển thị tên người chơi rõ ràng
				var uname = s.get("userName", "").strip_edges()
				if is_me:
					name_l.text = "BẠN (%s)" % (uname if not uname.is_empty() else "Tôi")
					name_l.add_theme_color_override("font_color", Color(1.0, 0.92, 0.55, 1.0))
					sp_style.bg_color = Color(0.1, 0.22, 0.38, 0.95)
					sp_style.border_color = COLOR_GOLD_PRIMARY
				elif is_drag:
					name_l.text = uname if not uname.is_empty() else ("Người chơi %d" % (i + 1))
					name_l.add_theme_color_override("font_color", Color(0.65, 0.9, 1.0, 1.0))
					sp_style.bg_color = Color(0.07, 0.16, 0.26, 0.95)
					sp_style.border_color = Color(0.25, 0.65, 0.95, 0.8)
				else:
					name_l.text = uname if not uname.is_empty() else ("Người chơi %d" % (i + 1))
					name_l.add_theme_color_override("font_color", Color(1.0, 0.75, 0.8, 1.0))
					sp_style.bg_color = Color(0.22, 0.08, 0.12, 0.95)
					sp_style.border_color = Color(0.9, 0.35, 0.45, 0.8)

				status_l.text = "✅ ĐÃ SẴN SÀNG"
				status_l.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
				rank_l.text = ""

func _sync_my_seat_from_room(room_data: Dictionary, my_uid: String, my_name: String) -> void:
	if not NetworkClient or room_data.is_empty():
		return
	var slots = room_data.get("slots", [])
	for idx in range(slots.size()):
		var sl = slots[idx]
		if AppwriteMatchmaking and AppwriteMatchmaking.is_same_user(str(sl.get("userId", "")), str(sl.get("userName", "")), my_uid, my_name):
			NetworkClient.my_seat = int(sl.get("seatNumber", idx + 1))
			NetworkClient.seat_is_explicit = true
			NetworkClient.update_debug_window_title(my_name)
			print("[Matchmaking] Đồng bộ vị trí cố định: Ghế %d (UID: %s, Tên: %s, Phe: %s)" % [NetworkClient.my_seat, my_uid, my_name, "Rồng" if sl.get("isDragon", false) else "Phượng"])
			return

func _run_2v2_matchmaking_loop(status_lbl: Label, timer_lbl: Label, slot_nodes: Array, mode_id: String = "2v2", target_player_count: int = 4, custom_match_payload: Dictionary = {}) -> void:
	var base_uid = AuthManager.current_user_id if AuthManager and AuthManager.current_user_id != "" else ""
	var pid_suffix = str(OS.get_process_id())
	var my_user_id = base_uid
	if OS.is_debug_build() or base_uid.is_empty():
		my_user_id = (base_uid if not base_uid.is_empty() else "guest") + "_" + pid_suffix
	mm_session_user_id = my_user_id

	var my_user_name = AuthManager.current_user_name if AuthManager and AuthManager.current_user_name != "" else ""
	if (my_user_name == "" or my_user_name == "Đại Tướng Quân") and AuthManager and AuthManager.current_user_email != "":
		my_user_name = AuthManager.current_user_email.split("@")[0].to_upper()
	var my_rank_points = 0 if mode_id.begins_with("dynasty_") else ((AuthManager.current_2v2_rank_index * 6 + AuthManager.current_2v2_stars) if AuthManager else 0)
	# Đã bỏ giới hạn tìm trận theo rank: Tất cả người chơi ở mọi bậc rank đều có thể tìm thấy nhau
	var rank_diff = 999999

	if AppwriteMatchmaking:
		AppwriteMatchmaking.my_session_user_id = my_user_id
		AppwriteMatchmaking.my_session_user_name = my_user_name
		# A previous cancelled search can leave this user's old room behind.
		# Remove it before publishing the new room so a returning player cannot
		# match against their own stale room.
		await AppwriteMatchmaking.cleanup_user_waiting_rooms(my_user_id)

	var is_party_match := not custom_match_payload.is_empty()
	var party_room_seed: Dictionary = custom_match_payload.get("matchRoom", {}) if is_party_match else {}
	var party_user_ids: Array = []
	_party_members_snapshot = []
	var am_party_leader := (not is_party_match) or (_party_host_uid == my_user_id)
	_party_is_host = am_party_leader
	if is_party_match:
		for ps in party_room_seed.get("slots", []):
			if ps is Dictionary and not bool(ps.get("isEmpty", true)) and str(ps.get("userId", "")) != "":
				_party_members_snapshot.append(ps.duplicate(true))
				party_user_ids.append(str(ps.get("userId", "")))
	var party_size := maxi(1, _party_members_snapshot.size()) if is_party_match else 1
	var require_2v2_pair := (is_party_match and mode_id in ["2v2", "brawl_weekly"] and party_size >= 2)

	var inst_idx = NetworkClient.auto_instance_index if NetworkClient else 1
	var own_room_id := ""
	var own_room: Dictionary = {}
	var found_room: Dictionary = {}
	var saw_waiting_room := false

	if am_party_leader:
		if is_party_match and not party_room_seed.is_empty():
			own_room = party_room_seed.duplicate(true)
			own_room_id = str(own_room.get("roomId", ""))
		else:
			own_room_id = "room_" + str(randi()).md5_text().substr(0, 8)
			var own_dragon_seats: Array = [1, 3] if mode_id in ["2v2", "brawl_weekly"] else [1]
			own_room = {
				"roomId": own_room_id,
				"modeId": mode_id,
				"hostUserId": my_user_id,
				"status": "WAITING",
				"version": 1,
				"hostRankPoints": my_rank_points,
				"slots": []
			}
			for seat in range(1, target_player_count + 1):
				own_room["slots"].append({"seatNumber": seat, "isDragon": own_dragon_seats.has(seat), "isAI": false, "userId": my_user_id if seat == 1 else "", "userName": my_user_name if seat == 1 else "", "rankPoints": my_rank_points if seat == 1 else 0, "isEmpty": seat != 1})

		if mode_id == "boss_coop" and own_room.slots.size() == 4:
			for slot in own_room.slots: slot.isDragon = slot.seatNumber != 4
			own_room.slots[3] = {"seatNumber":4,"isDragon":false,"isAI":true,"isEmpty":false,"userId":"bot_boss","userName":"Chủ tướng địch","rankPoints":0}
		var own_created = await AppwriteMatchmaking.create_waiting_room(own_room)
		if not own_created:
			if NetworkClient and NetworkClient.has_method("send_matchmaking_stop"):
				NetworkClient.send_matchmaking_stop()
			is_matchmaking_active = false
			if is_instance_valid(status_lbl):
				status_lbl.text = "❌ Không thể tham gia hàng chờ. Vui lòng thử lại."
			return
		mm_current_room = own_room
		mm_active_room_id = own_room_id
		mm_is_host = true
		if AppwriteMatchmaking:
			AppwriteMatchmaking.is_host = true
		_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)
		if NetworkClient:
			NetworkClient.send_matchmaking_start(mode_id, own_room_id)

		found_room = await AppwriteMatchmaking.find_best_waiting_room(my_user_id, my_rank_points, rank_diff, my_user_name, own_room_id, mode_id, party_size, require_2v2_pair, party_user_ids)
	else:
		mm_current_room = party_room_seed.duplicate(true)
		mm_active_room_id = str(mm_current_room.get("roomId", ""))
		mm_is_host = false
		if AppwriteMatchmaking:
			AppwriteMatchmaking.is_host = false
		_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)
		if NetworkClient:
			NetworkClient.send_matchmaking_start(mode_id, mm_active_room_id)
		await get_tree().create_timer(0.35).timeout
	if mm_is_cancelled or not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
		return

	saw_waiting_room = not found_room.is_empty()
	if am_party_leader and not found_room.is_empty():
		var target_real_count = 0
		for target_slot in found_room.get("slots", []):
			if not target_slot.get("isEmpty", false) and not target_slot.get("isAI", false) and target_slot.get("userId", "") != "":
				target_real_count += 1
		# Merge into the best candidate immediately. The finder already applies
		# the fullest-room and stable roomId tie-break, so every client converges
		# on the same room instead of waiting for a second pass.
		var should_merge = str(found_room.get("roomId", "")) != own_room_id
		if not should_merge:
			# Our room won the deterministic election. Keep it as the host anchor;
			# clearing it here made the later race retry treat the same room as a
			# fresh join and could leave every client without a host.
			print("[Matchmaking] Giữ phòng neo %s." % own_room_id)
		else:
			var old_room_id = mm_active_room_id
			var party_to_join := _party_members_snapshot if is_party_match else [{"userId": my_user_id, "userName": my_user_name, "rankPoints": my_rank_points}]
			var joined = await AppwriteMatchmaking.join_party_to_room(found_room, party_to_join, inst_idx, mode_id in ["2v2", "brawl_weekly"])
			if mm_is_cancelled or not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
				return
			if not joined.is_empty():
				mm_current_room = joined
				mm_active_room_id = joined.get("roomId", "")
				mm_is_host = false
				_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)
				if old_room_id != mm_active_room_id:
					if is_party_match and NetworkClient:
						NetworkClient.redirect_custom_room_match(_party_match_code, mm_active_room_id)
					await AppwriteMatchmaking.retire_merged_room(old_room_id)
				if AppwriteMatchmaking:
					AppwriteMatchmaking.is_host = false
			elif not is_party_match:
				found_room = {}
				for retry in range(10):
					if mm_is_cancelled:
						return
					await get_tree().create_timer(0.5).timeout
					var retry_room = await AppwriteMatchmaking.find_best_waiting_room(my_user_id, my_rank_points, rank_diff, my_user_name, mm_active_room_id, mode_id, party_size, require_2v2_pair, party_user_ids)
					if retry_room.is_empty():
						continue
					var retry_joined = await AppwriteMatchmaking.join_party_to_room(retry_room, party_to_join, inst_idx, mode_id in ["2v2", "brawl_weekly"])
					if retry_joined.is_empty():
						continue
					mm_current_room = retry_joined
					mm_active_room_id = retry_joined.get("roomId", "")
					mm_is_host = false
					found_room = retry_joined
					_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)
					if AppwriteMatchmaking:
						AppwriteMatchmaking.is_host = false
					break

	# A candidate can become full while this client is joining. Keep the
	# client's own room alive and let the merge loop retry on the next poll.
	if found_room.is_empty() and saw_waiting_room and is_instance_valid(status_lbl):
		status_lbl.text = "🔍 Đang tìm trận..."

	# Several clients can press the button at the same time. Give the first
	# client time to publish its waiting room before creating another room.
	if found_room.is_empty() and mm_active_room_id.is_empty() and not mm_is_cancelled:
		for race_retry in range(6):
			await get_tree().create_timer(0.5).timeout
			if mm_is_cancelled:
				return
			var race_room = await AppwriteMatchmaking.find_best_waiting_room(my_user_id, my_rank_points, rank_diff, my_user_name, mm_active_room_id, mode_id)
			if race_room.is_empty():
				continue
			var race_joined = await AppwriteMatchmaking.join_room_slot(race_room, my_user_id, my_user_name, my_rank_points, inst_idx)
			if race_joined.is_empty():
				continue
			mm_current_room = race_joined
			mm_active_room_id = race_joined.get("roomId", "")
			mm_is_host = false
			found_room = race_joined
			_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)
			if AppwriteMatchmaking:
				AppwriteMatchmaking.is_host = false
			break

	# The client already published its own room before the election. If that
	# room wins the stable tie-break, keep it; never create a second room.
	if found_room.is_empty() and mm_active_room_id.is_empty() and not mm_is_cancelled:
		if is_instance_valid(status_lbl):
			status_lbl.text = "🔍 Đang tìm trận..."
		var new_room_id = "room_" + str(randi()).md5_text().substr(0, 8)
		var random_team_seats = range(1, target_player_count + 1)
		random_team_seats.shuffle()
		var dragon_seats = random_team_seats.slice(0, maxi(1, target_player_count / 2))
		var new_room = {
			"roomId": new_room_id,
			"modeId": mode_id,
			"hostUserId": my_user_id,
			"status": "WAITING",
			"version": 1,
			"hostRankPoints": my_rank_points,
			"slots": []
		}
		for seat in range(1, target_player_count + 1):
			new_room["slots"].append({"seatNumber": seat, "isDragon": dragon_seats.has(seat), "isAI": false, "userId": my_user_id if seat == 1 else "", "userName": my_user_name if seat == 1 else "", "rankPoints": my_rank_points if seat == 1 else 0, "isEmpty": seat != 1})
		if mode_id == "boss_coop":
			for slot in new_room.slots: slot.isDragon = slot.seatNumber != 4
			new_room.slots[3] = {"seatNumber":4,"isDragon":false,"isAI":true,"isEmpty":false,"userId":"bot_boss","userName":"Chủ tướng địch","rankPoints":0}
		var created = await AppwriteMatchmaking.create_waiting_room(new_room)
		if mm_is_cancelled or not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
			return

		mm_current_room = new_room
		mm_active_room_id = new_room_id
		mm_is_host = true
		if AppwriteMatchmaking:
			AppwriteMatchmaking.is_host = true
		if not created:
			print("[Matchmaking] Appwrite notice: Đang ở chế độ dự phòng ghép bot...")

	if mm_is_cancelled or mm_current_room.is_empty() or not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
		return

	_update_matchmaking_slots_visual(mm_current_room, my_user_id, slot_nodes)
	_update_matchmaking_status_count(status_lbl, mm_current_room)

	var is_fast_test = "--screenshot-matchmaking-filled" in OS.get_cmdline_user_args() or "--screenshot-matchmaking-filled" in OS.get_cmdline_args()
	# Đúng 15s kể từ người cuối cùng ghép vào phòng, nếu chưa đủ 4 người thì bổ sung AI và vào trận luôn
	var bot_fill_timeout: float = 1.0 if is_fast_test else 15.0
	var bot_fill_timer: float = 0.0
	var last_real_player_at_ms: int = Time.get_ticks_msec()
	var heartbeat_timer: float = 0.0
	var poll_timer: float = 0.0 # Thăm dò Appwrite mỗi 2.0 giây
	var required_humans := 3 if mode_id == "boss_coop" else target_player_count
	var last_real_player_count: int = 0
	var guest_wait_timer: float = 0.0
	for initial_slot in mm_current_room.get("slots", []):
		if initial_slot is Dictionary and not initial_slot.get("isEmpty", false) and not initial_slot.get("isAI", false) and initial_slot.get("userId", "") != "":
			last_real_player_count += 1
	# This timestamp is the authoritative start of the current room's wait.
	# It is independent of how long the first Appwrite request takes.
	last_real_player_at_ms = Time.get_ticks_msec()

	_update_matchmaking_status_count(status_lbl, mm_current_room, bot_fill_timeout)

	while not mm_is_cancelled:
		if not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
			return

		bot_fill_timer = float(Time.get_ticks_msec() - last_real_player_at_ms) / 1000.0
		heartbeat_timer -= 0.5
		poll_timer -= 0.5
		guest_wait_timer = bot_fill_timer

		# Do not enter a slow Appwrite request after the deadline. The old
		# half-second counter kept running only after each request returned,
		# which made a 15s wait visibly become 22-23s on a slow network.
		var wait_remaining := bot_fill_timeout - bot_fill_timer
		if last_real_player_count < required_humans and wait_remaining <= 0.0:
			# Khách không được tự tách phòng chỉ vì đã chờ đủ 15 giây. Các nick
			# vào cùng lúc có thể đọc Appwrite lệch nhịp; chỉ chuyển quyền khi
			# heartbeat của chủ phòng đã mất thực sự.
			if mm_is_host:
				break
		if last_real_player_count >= required_humans:
			break
		if last_real_player_count < required_humans and wait_remaining > 0.0 and wait_remaining < 0.75 and not is_fast_test:
			await get_tree().create_timer(0.1).timeout
			continue

		if poll_timer <= 0.0 or is_fast_test:
			poll_timer = 4.5 # Đặt lại chu kỳ 4.5s để giảm lượt đọc Appwrite

			if am_party_leader:
				var merge_candidate = await AppwriteMatchmaking.find_best_waiting_room(my_user_id, my_rank_points, rank_diff, my_user_name, mm_active_room_id, mode_id, party_size, require_2v2_pair, party_user_ids)
				if not merge_candidate.is_empty() and str(merge_candidate.get("roomId", "")) != mm_active_room_id:
					var current_count = 0
					for current_slot in mm_current_room.get("slots", []):
						if not current_slot.get("isEmpty", false) and not current_slot.get("isAI", false) and current_slot.get("userId", "") != "":
							current_count += 1
					var candidate_count = 0
					for candidate_slot in merge_candidate.get("slots", []):
						if not candidate_slot.get("isEmpty", false) and not candidate_slot.get("isAI", false) and candidate_slot.get("userId", "") != "":
							candidate_count += 1
					print("[Matchmaking] Bầu phòng hiện tại=%s/%d ứng viên=%s/%d" % [mm_active_room_id, current_count, str(merge_candidate.get("roomId", "")), candidate_count])
					var should_merge_live = candidate_count > current_count or (candidate_count == current_count and str(merge_candidate.get("roomId", "")) < mm_active_room_id)
					if should_merge_live:
						var previous_room_id = mm_active_room_id
						var party_to_merge := _party_members_snapshot if is_party_match else [{"userId": my_user_id, "userName": my_user_name, "rankPoints": my_rank_points}]
						var merged_room = await AppwriteMatchmaking.join_party_to_room(merge_candidate, party_to_merge, inst_idx, mode_id in ["2v2", "brawl_weekly"])
						if not merged_room.is_empty():
							mm_current_room = merged_room
							mm_active_room_id = merged_room.get("roomId", "")
							mm_is_host = false
							AppwriteMatchmaking.is_host = false
							_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)
							if previous_room_id != mm_active_room_id:
								if is_party_match and NetworkClient:
									NetworkClient.redirect_custom_room_match(_party_match_code, mm_active_room_id)
								await AppwriteMatchmaking.retire_merged_room(previous_room_id)
								last_real_player_at_ms = Time.get_ticks_msec()
								guest_wait_timer = 0.0
								var merged_real := 0
								for ms_slot in mm_current_room.get("slots", []):
									if ms_slot is Dictionary and not ms_slot.get("isEmpty", false) and not ms_slot.get("isAI", false) and str(ms_slot.get("userId", "")) != "":
										merged_real += 1
								last_real_player_count = merged_real
								print("[Matchmaking] Gộp phòng %s vào %s (%d -> %d người thật)." % [previous_room_id, mm_active_room_id, current_count, merged_real])

			if mm_is_host:
				if heartbeat_timer <= 0.0:
					heartbeat_timer = 6.0
					AppwriteMatchmaking.send_host_heartbeat(mm_active_room_id)

				var polled = await AppwriteMatchmaking.poll_room_state(mm_active_room_id)
				if mm_is_cancelled or not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
					return
				if not polled.is_empty():
					mm_current_room = polled

				var current_real_count = 0
				for s in mm_current_room.get("slots", []):
					if not (s is Dictionary):
						continue
					if not s.get("isEmpty", false) and not s.get("isAI", false) and s.get("userId", "") != "":
						current_real_count += 1

				# Cứ có người chơi mới vào phòng -> reset 15s đếm ngầm lại từ đầu
				if current_real_count > last_real_player_count:
					last_real_player_at_ms = Time.get_ticks_msec()
					bot_fill_timer = 0.0
					last_real_player_count = current_real_count
					print("[Matchmaking] Có người mới tham gia (%d/%d)! Đặt lại 15s đếm ngầm từ đầu." % [current_real_count, target_player_count])
				elif current_real_count < last_real_player_count:
					last_real_player_count = current_real_count

				_update_matchmaking_slots_visual(mm_current_room, my_user_id, slot_nodes)
				bot_fill_timer = float(Time.get_ticks_msec() - last_real_player_at_ms) / 1000.0
				var host_time_left = maxf(0.0, bot_fill_timeout - bot_fill_timer)
				_update_matchmaking_status_count(status_lbl, mm_current_room, host_time_left)

				# Đủ 4 người thật hoặc đã hết 15s kể từ người cuối cùng ghép vào -> bắt đầu ngay
				if current_real_count >= required_humans or (current_real_count < required_humans and bot_fill_timer >= bot_fill_timeout):
					break
			else:
				var polled = await AppwriteMatchmaking.poll_room_state(mm_active_room_id)
				if mm_is_cancelled or not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
					return
				if not polled.is_empty():
					mm_current_room = polled

				if not mm_current_room.is_empty():
					var current_real_count = 0
					for s in mm_current_room.get("slots", []):
						if not (s is Dictionary):
							continue
						if not s.get("isEmpty", false) and not s.get("isAI", false) and s.get("userId", "") != "":
							current_real_count += 1
					if current_real_count > last_real_player_count:
						last_real_player_at_ms = Time.get_ticks_msec()
						guest_wait_timer = 0.0
						last_real_player_count = current_real_count
						print("[Matchmaking] (Khách) Có người mới tham gia (%d/%d)! Đặt lại 15s từ đầu." % [current_real_count, target_player_count])
					elif current_real_count < last_real_player_count:
						last_real_player_count = current_real_count

					_update_matchmaking_slots_visual(mm_current_room, my_user_id, slot_nodes)
					var guest_time_left = maxf(0.0, bot_fill_timeout - guest_wait_timer)
					_update_matchmaking_status_count(status_lbl, mm_current_room, guest_time_left)

					if mm_current_room.get("status") == "STARTED":
						break
					if mm_current_room.get("status") != "WAITING":
						# The room host may have merged this room into another one.
						# Re-scan immediately so this client cannot wait forever on a
						# retired room.
						var replacement = await AppwriteMatchmaking.find_best_waiting_room(my_user_id, my_rank_points, rank_diff, my_user_name, mm_active_room_id, mode_id)
						if not replacement.is_empty():
							var replacement_joined = await AppwriteMatchmaking.join_room_slot(replacement, my_user_id, my_user_name, my_rank_points, inst_idx)
							if not replacement_joined.is_empty():
								mm_current_room = replacement_joined
								mm_active_room_id = replacement_joined.get("roomId", "")
								mm_is_host = false
								AppwriteMatchmaking.is_host = false
								guest_wait_timer = 0.0
								_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)
								_update_matchmaking_slots_visual(mm_current_room, my_user_id, slot_nodes)
								_update_matchmaking_status_count(status_lbl, mm_current_room, bot_fill_timeout)

					# Chỉ thăng cấp khi heartbeat của chủ phòng mất. Mốc chờ đủ 15s
					# không đủ để kết luận phòng hỏng vì các nick có thể đang join
					# đồng thời và Appwrite có độ trễ đọc/ghi.
					if guest_wait_timer >= bot_fill_timeout:
						var room_update_ms := int(mm_current_room.get("updateTimestamp", 0))
						var room_stale_ms: int = AppwriteMatchmaking.get_now_ms() - room_update_ms if room_update_ms > 0 else 0
						if room_stale_ms > 15000:
							print("[Matchmaking] Chủ phòng mất heartbeat %dms, chuyển quyền để bổ sung AI." % room_stale_ms)
							mm_is_host = true
							AppwriteMatchmaking.is_host = true
							break

				if guest_wait_timer > 120.0:
					if is_instance_valid(status_lbl):
						status_lbl.text = "❌ Mất kết nối với chủ phòng!"
						status_lbl.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35, 1.0))
					await get_tree().create_timer(2.0).timeout
					_hide_modal()
					return

		bot_fill_timer = float(Time.get_ticks_msec() - last_real_player_at_ms) / 1000.0
		if mm_is_host and (bot_fill_timer >= bot_fill_timeout):
			break

		await get_tree().create_timer(0.5).timeout

	if mm_is_cancelled or not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
		return

	if mm_is_host:
		var final_party := _party_members_snapshot if is_party_match else [{"userId": my_user_id, "userName": my_user_name, "rankPoints": my_rank_points}]
		for election_round in range(4):
			var final_candidate = await AppwriteMatchmaking.find_best_waiting_room(my_user_id, my_rank_points, rank_diff, my_user_name, mm_active_room_id, mode_id, party_size, require_2v2_pair, party_user_ids)
			if final_candidate.is_empty() or str(final_candidate.get("roomId", "")) == mm_active_room_id:
				break
			var final_joined = await AppwriteMatchmaking.join_party_to_room(final_candidate, final_party, inst_idx, mode_id in ["2v2", "brawl_weekly"])
			if final_joined.is_empty():
				await get_tree().create_timer(0.35).timeout
				continue
			var previous_final_room_id := mm_active_room_id
			mm_current_room = final_joined
			mm_active_room_id = str(final_joined.get("roomId", ""))
			mm_is_host = false
			AppwriteMatchmaking.is_host = false
			_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)
			if previous_final_room_id != mm_active_room_id:
				if is_party_match and NetworkClient:
					NetworkClient.redirect_custom_room_match(_party_match_code, mm_active_room_id)
				await AppwriteMatchmaking.retire_merged_room(previous_final_room_id)
			break

	if not mm_is_host:
		# Khách chỉ rời hàng chờ khi chủ phòng đã ghi STARTED. Nếu vào scene
		# sớm ở đây, 4 nick vẫn có thể nhìn thấy cùng room nhưng chạy draft ở
		# các trạng thái khác nhau.
		var room_started := false
		for _started_poll in range(240):
			var started_state = await AppwriteMatchmaking.poll_room_state(mm_active_room_id)
			if not started_state.is_empty():
				mm_current_room = started_state
			if str(mm_current_room.get("status", "")) == "STARTED":
				room_started = true
				break
			var update_ms := int(mm_current_room.get("updateTimestamp", 0))
			if update_ms > 0 and AppwriteMatchmaking.get_now_ms() - update_ms > 15000:
				mm_is_host = true
				AppwriteMatchmaking.is_host = true
				break
			await get_tree().create_timer(0.5).timeout
		if not room_started and not mm_is_host:
			return

	if mm_is_host:
		var fresh = await AppwriteMatchmaking.poll_room_state(mm_active_room_id)
		if not fresh.is_empty():
			mm_current_room = fresh

		var used_names: Array = [my_user_name]
		for s in mm_current_room.get("slots", []):
			if not (s is Dictionary):
				continue
			if not s.get("isEmpty", false) and s.get("userName", "") != "":
				used_names.append(s.get("userName"))

		var bot_seed_base = AppwriteMatchmaking.get_deterministic_hash_code(mm_active_room_id)
		var existing_players: Array = []
		var seen_uids: Dictionary = {}
		for s in mm_current_room.get("slots", []):
			if not (s is Dictionary):
				continue
			var uid_str = str(s.get("userId", "")).strip_edges()
			if not s.get("isEmpty", false) and uid_str != "" and uid_str != "empty":
				if not seen_uids.has(uid_str):
					seen_uids[uid_str] = true
					existing_players.append(s.duplicate(true))

		# Giới hạn số người chơi không vượt quá số lượng tối đa của chế độ
		if mode_id == "boss_coop": existing_players = existing_players.filter(func(p): return str(p.get("userId","")) != "bot_boss")
		if existing_players.size() > target_player_count:
			existing_players = existing_players.slice(0, target_player_count)

		# Bổ sung bot nếu chưa đủ người
		while existing_players.size() < (3 if mode_id == "boss_coop" else target_player_count):
			var i = existing_players.size()
			var bot_name = AppwriteMatchmaking.get_realistic_gamer_name(bot_seed_base + i * 17, used_names)
			used_names.append(bot_name)
			existing_players.append({
				"userId": "bot_" + str(randi()).md5_text().substr(0, 6),
				"userName": bot_name,
				"rankPoints": 0 if mode_id.begins_with("dynasty_") else maxi(20, my_rank_points + randi_range(-15, 15)),
				"isAI": true,
				"isEmpty": false
			})

		var final_slots: Array = []
		if mode_id == "boss_coop":
			existing_players = existing_players.filter(func(p): return str(p.get("userId","")) != "bot_boss")
			for i in 3:
				var defender: Dictionary = existing_players[i] if i < existing_players.size() else {"userId":"bot_guard_%d" % i,"userName":"Đồng đội AI","isAI":true}
				defender.merge({"seatNumber":i+1,"isDragon":true,"isEmpty":false},true)
				final_slots.append(defender)
			final_slots.append({"seatNumber":4,"userId":"bot_boss","userName":"Chủ tướng địch","isDragon":false,"isEmpty":false,"isAI":true})
		elif target_player_count == 4 and mode_id in ["2v2", "brawl_weekly"]:
			# Bảo toàn cặp Phe Rồng (ghế 1, 3) & Phe Phượng (ghế 2, 4) để bạn bè 2v2 luôn chung 1 đội!
			var seats_2v2: Array = [null, null, null, null]
			var leftover_players: Array = []
			for p in existing_players:
				var desired := int(p.get("seatNumber", 0))
				if desired >= 1 and desired <= 4 and seats_2v2[desired - 1] == null:
					seats_2v2[desired - 1] = p
				else:
					leftover_players.append(p)
			for p in leftover_players:
				var want_drag := bool(p.get("isDragon", true))
				var pref_order: Array = [0, 2, 1, 3] if want_drag else [1, 3, 0, 2]
				for idx in pref_order:
					if seats_2v2[idx] == null:
						seats_2v2[idx] = p
						break
			for idx in range(4):
				var s_num := idx + 1
				var p = seats_2v2[idx]
				if p == null:
					var bot_name = AppwriteMatchmaking.get_realistic_gamer_name(bot_seed_base + s_num * 17, used_names)
					used_names.append(bot_name)
					p = {
						"userId": "bot_" + str(randi()).md5_text().substr(0, 6),
						"userName": bot_name,
						"rankPoints": maxi(20, my_rank_points + randi_range(-15, 15)),
						"isAI": true
					}
				final_slots.append({
					"seatNumber": s_num,
					"userId": str(p.get("userId", "")),
					"userName": str(p.get("userName", "")),
					"rankPoints": int(p.get("rankPoints", 0)),
					"isDragon": (s_num == 1 or s_num == 3),
					"isAI": bool(p.get("isAI", false)),
					"isEmpty": false
				})
		else:
			existing_players.shuffle()
			var team_roles: Array[bool] = []
			if target_player_count == 5:
				team_roles = [true, true, false, false, false]
				team_roles.shuffle()
			elif target_player_count == 8:
				team_roles = [true, true, true, true, false, false, false, false]
				team_roles.shuffle()
			else:
				for i in range(target_player_count):
					team_roles.append(i % 2 == 0)
				team_roles.shuffle()
			for idx in range(existing_players.size()):
				var p = existing_players[idx]
				var s_num = idx + 1
				var is_drag: bool = team_roles[idx] if (idx >= 0 and idx < team_roles.size()) else (idx % 2 == 0)
				final_slots.append({
					"seatNumber": s_num,
					"userId": str(p.get("userId", "")),
					"userName": str(p.get("userName", "")),
					"rankPoints": int(p.get("rankPoints", 0)),
					"isDragon": is_drag,
					"isAI": bool(p.get("isAI", false)),
					"isEmpty": false
				})

		mm_current_room["slots"] = final_slots
		mm_current_room["status"] = "STARTED"
		await AppwriteMatchmaking.update_room_state(mm_current_room)

	# Đảm bảo cả chủ phòng và khách đều có bản room state mới nhất với 4 ghế và phe cố định
	var fresh_final = await AppwriteMatchmaking.poll_room_state(mm_active_room_id)
	if not fresh_final.is_empty():
		mm_current_room = fresh_final

	if mm_is_cancelled or not is_instance_valid(status_lbl) or not is_instance_valid(timer_lbl):
		return

	is_matchmaking_active = false
	if NetworkClient and NetworkClient.has_method("send_matchmaking_stop"):
		NetworkClient.send_matchmaking_stop()
	if is_instance_valid(status_lbl):
		status_lbl.text = "⚔️ ĐÃ TÌM THẤY TRẬN ĐẤU! Bắt đầu vào trận..."
		status_lbl.add_theme_color_override("font_color", Color(0.3, 0.95, 0.45, 1.0))
	if is_instance_valid(timer_lbl):
		timer_lbl.text = "⚔️ SẴN SÀNG VÀO TRẬN!"
		timer_lbl.add_theme_color_override("font_color", Color(0.3, 0.95, 0.45, 1.0))
	AudioManager.play_victory()
	_update_matchmaking_slots_visual(mm_current_room, my_user_id, slot_nodes)

	# Cập nhật ghế chính xác và tiêu đề cửa sổ debug trước khi vào chọn tướng
	_sync_my_seat_from_room(mm_current_room, my_user_id, my_user_name)

	# Lưu phòng vào AppwriteMatchmaking để hero_select.tscn có thể hiển thị chính xác tên 4 người
	if AppwriteMatchmaking:
		AppwriteMatchmaking.current_room = mm_current_room
		AppwriteMatchmaking.is_host = mm_is_host

	await get_tree().create_timer(1.2).timeout
	if mm_is_cancelled:
		return
	_party_match_code = ""
	_party_members_snapshot = []
	_party_is_host = false
	_party_host_uid = ""
	_hide_modal()
	get_tree().change_scene_to_file("res://scenes/hero_select.tscn")

func _build_national_war_content() -> Control:
	var container = VBoxContainer.new()
	container.add_theme_constant_override("separation", 12)

	var lbl = Label.new()
	lbl.text = "Chiến Trường Bốn Cõi Phân Tranh:"
	lbl.add_theme_font_size_override("font_size", 14)
	lbl.add_theme_color_override("font_color", COLOR_TEXT_DARK)
	container.add_child(lbl)

	var desc = Label.new()
	desc.text = "Chọn thế lực đại diện để tham gia viễn chinh công thành và tích lũy bổng lộc quân công!"
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc.add_theme_font_size_override("font_size", 12)
	desc.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	container.add_child(desc)

	var war_btn = Button.new()
	war_btn.custom_minimum_size = Vector2(0, 48)
	war_btn.text = "🚩 THAM GIA XUẤT QUÂN"
	_style_white_gold_action_button(war_btn)
	war_btn.pressed.connect(func():
		_hide_modal()
		if AppwriteMatchmaking:
			AppwriteMatchmaking.is_host = true
			AppwriteMatchmaking.current_room = {}
		get_tree().change_scene_to_file("res://scenes/hero_select.tscn")
	)
	container.add_child(war_btn)

	return container

# --- Automated Verification Screenshot Helper ---
func _run_automated_screenshot(show_modal_test: bool) -> void:
	if show_modal_test:
		print("[Home] Mở modal Danh Tướng để kiểm thử...")
		_show_modal("KHO DANH TƯỚNG ĐẠI VIỆT", _build_heroes_content())

	print("[Home] Chế độ chụp ảnh kiểm thử được kích hoạt. Chờ 0.6 giây để dựng hình...")
	await get_tree().create_timer(0.6).timeout

	var img = get_viewport().get_texture().get_image()
	var screenshot_path = "res://home_modal_screenshot.png" if show_modal_test else "res://home_screenshot.png"
	if OS.has_environment("DVC_SCREENSHOT_DIR"):
		screenshot_path = OS.get_environment("DVC_SCREENSHOT_DIR").path_join(screenshot_path.get_file())
	var err = img.save_png(screenshot_path)
	if err == OK:
		print("[Home] Đã lưu ảnh chụp thành công tại: ", screenshot_path)
	else:
		print("[Home] Lỗi lưu ảnh chụp: ", err)

	await get_tree().create_timer(0.2).timeout
	get_tree().quit()

func _run_automated_screenshot_levelup() -> void:
	print("[Home] Kích hoạt kiểm thử Modal Thăng Cấp...")
	_show_level_up_modal(1, 2)
	await get_tree().create_timer(0.6).timeout
	var img = get_viewport().get_texture().get_image()
	var path = "res://home_levelup_screenshot.png"
	var err = img.save_png(path)
	if err == OK:
		print("[Home] Đã lưu ảnh chụp Thăng Cấp tại: ", path)
	else:
		print("[Home] Lỗi lưu ảnh chụp Thăng Cấp: ", err)
	await get_tree().create_timer(0.2).timeout
	get_tree().quit()

func _run_automated_screenshot_exp() -> void:
	print("[Home] Kích hoạt kiểm thử chạy thanh Kinh Nghiệm...")
	gain_exp_animated(20)
	await get_tree().create_timer(0.5).timeout
	var img = get_viewport().get_texture().get_image()
	var path = "res://home_exp_fill_screenshot.png"
	var err = img.save_png(path)
	if err == OK:
		print("[Home] Đã lưu ảnh chụp Thanh Kinh Nghiệm tại: ", path)
	else:
		print("[Home] Lỗi lưu ảnh chụp: ", err)
	await get_tree().create_timer(0.2).timeout
	get_tree().quit()

func _run_automated_screenshot_matchmaking() -> void:
	print("[Home] Kích hoạt kiểm thử Modal Tìm Trận 2v2...")
	_start_2v2_matchmaking()
	await get_tree().create_timer(4.0).timeout
	var img = get_viewport().get_texture().get_image()
	var path = "res://home_matchmaking_screenshot.png"
	var err = img.save_png(path)
	if err == OK:
		print("[Home] Đã lưu ảnh chụp Tìm Trận 2v2 tại: ", path)
	else:
		print("[Home] Lỗi lưu ảnh chụp: ", err)
	_cancel_2v2_matchmaking()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit()

func _run_automated_screenshot_matchmaking_filled() -> void:
	print("[Home] Kích hoạt kiểm thử Modal Tìm Trận 2v2 (Đầy 4 ghế)...")
	_start_2v2_matchmaking()
	var wait_limit = 10.0
	while wait_limit > 0.0:
		await get_tree().create_timer(0.5).timeout
		wait_limit -= 0.5
		if mm_current_room.get("status") == "STARTED":
			break
	await get_tree().create_timer(0.5).timeout
	var img = get_viewport().get_texture().get_image()
	var path = "res://home_matchmaking_filled_screenshot.png"
	var err = img.save_png(path)
	if err == OK:
		print("[Home] Đã lưu ảnh chụp 4 ghế Tìm Trận 2v2 tại: ", path)
	else:
		print("[Home] Lỗi lưu ảnh chụp: ", err)
	_cancel_2v2_matchmaking()
	await get_tree().create_timer(0.3).timeout
	get_tree().quit()

func _run_automated_screenshot_profile() -> void:
	print("[Home] Kích hoạt kiểm thử Modal Hồ Sơ Tướng Quân...")
	_on_profile_clicked()
	await get_tree().create_timer(0.8).timeout
	var img = get_viewport().get_texture().get_image()
	if img:
		var path = "res://home_profile_screenshot.png"
		var err = img.save_png(path)
		if err == OK:
			print("[Home] Đã lưu ảnh chụp Hồ Sơ Tướng Quân tại: ", path)
	get_tree().quit()

func _run_automated_screenshot_quests() -> void:
	print("[Home] Kích hoạt kiểm thử Modal Quân Lệnh Triều Đình (Nhiệm Vụ Ngày)...")
	_open_quests_modal()
	await get_tree().create_timer(0.8).timeout
	var img = get_viewport().get_texture().get_image()
	if img:
		var path = "res://home_quests_screenshot.png"
		if OS.has_environment("DVC_SCREENSHOT_DIR"):
			path = OS.get_environment("DVC_SCREENSHOT_DIR").path_join(path.get_file())
		var err = img.save_png(path)
		if err == OK:
			print("[Home] Đã lưu ảnh chụp Quân Lệnh Triều Đình tại: ", path)
	await get_tree().create_timer(0.2).timeout
	get_tree().quit()

func _run_automated_screenshot_inventory() -> void:
	print("[Home] Kích hoạt kiểm thử Modal Túi Đồ Tướng Quân...")
	_open_inventory_modal()
	await get_tree().create_timer(0.8).timeout
	var img = get_viewport().get_texture().get_image()
	if img:
		var path = "res://home_inventory_screenshot.png"
		var err = img.save_png(path)
		if err == OK:
			print("[Home] Đã lưu ảnh chụp Túi Đồ Tướng Quân tại: ", path)
	await get_tree().create_timer(0.2).timeout
	get_tree().quit()
