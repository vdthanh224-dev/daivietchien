extends Control

const DynastyRoleInfo = preload("res://scripts/dynasty_roles.gd")

signal clicked()
signal skill_clicked()
signal skill_button_clicked(skill_key: String)
signal info_clicked()
signal role_guess_changed(guess: String)

@onready var portrait_rect: TextureRect = $Frame/Portrait
@onready var chain_overlay: Control = $Frame/Portrait/ChainOverlay
@onready var background_rect: TextureRect = $Frame.get_node_or_null("Background")

const BG_DRAGON_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_green.png")
const BG_PHOENIX_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_red.png")
const BG_ROLE_KING_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_red.png")
const BG_ROLE_LOYALIST_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_yellow.png")
const BG_ROLE_REBEL_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_green.png")
const BG_ROLE_SPY_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_blue.png")
const BG_GUESS_UNKNOWN_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
const BG_GUESS_TRUNG_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_yellow.png")
const BG_GUESS_PHAN_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_green.png")
const BG_GUESS_NOI_TEX = preload("res://assets/ui/hero_backgrounds/bg_hero_blue.png")
@onready var name_label: Label = $Frame/TopBanner/Margin/HBox/NameLabel
@onready var role_badge: Label = $Frame/TopBanner/Margin/HBox/RoleBadge
@onready var health_rail: PanelContainer = $HealthRail
@onready var lotus_container: VBoxContainer = $HealthRail/LotusContainer
@onready var hand_count_label: Label = $Frame/HandBadge/HandLabel
@onready var an_tich_count_label: Label = $Frame/AnTichBadge/AnTichLabel
@onready var target_border: ReferenceRect = $TargetBorder
@onready var target_marker: TextureRect = $Frame/TargetMarker
@onready var skill_button_stack: VBoxContainer = $SkillButtonStack
@onready var skill_btn: Button = $SkillButtonStack/SkillBtn
@onready var click_btn: Button = $ClickBtn
var name_info_btn: Button = null
@onready var seat_label: Label = $SeatLabel
@onready var frame_panel: Panel = $Frame
@onready var inner_rim: Panel = $Frame/InnerRim
@onready var top_banner: PanelContainer = $Frame/TopBanner

@onready var weapon_slot = $Frame/EquipContainer/WeaponSlot
@onready var weapon_label = $Frame/EquipContainer/WeaponSlot/Label
@onready var armor_slot = $Frame/EquipContainer/ArmorSlot
@onready var armor_label = $Frame/EquipContainer/ArmorSlot/Label
@onready var defensive_mount_slot = $Frame/EquipContainer/MountRow/DefensiveMountSlot
@onready var defensive_mount_label = $Frame/EquipContainer/MountRow/DefensiveMountSlot/Label
@onready var offensive_mount_slot = $Frame/EquipContainer/MountRow/OffensiveMountSlot
@onready var offensive_mount_label = $Frame/EquipContainer/MountRow/OffensiveMountSlot/Label
@onready var mount_divider: Label = $Frame/EquipContainer/MountRow/MountDivider
@onready var mount_row = $Frame/EquipContainer/MountRow
@onready var treasure_slot = $Frame/EquipContainer/TreasureSlot
@onready var treasure_label = $Frame/EquipContainer/TreasureSlot/Label

var general_id: String = "tran_hung_dao"
var current_skin_id: String = "default"
var current_hero_num_id: int = 0
var current_hp: int = 4
var max_hp: int = 4
var has_initialized_hp: bool = false
var hand_count: int = 4
var an_tich_count: int = 0
var equipped_items: Dictionary = {
	"weapon": "",
	"armor": "",
	"defensive_mount": "",
	"offensive_mount": "",
	"treasure": ""
}
var defensive_mount_suit_rank := ""
var offensive_mount_suit_rank := ""
var defensive_mount_equipped := false
var offensive_mount_equipped := false

var is_turn_active: bool = false
var displayed_turn_seconds: int = -1
var turn_action := "Ra bài"
var displayed_distance: int = -2
var slash_range_cue := ""
var compact_aim_active := false
var is_near_death: bool = false
var turn_outline: ReferenceRect
var turn_timer_badge: PanelContainer = null
var turn_timer_label: Label = null
var is_chained: bool = false
var delayed_tricks_container: Container = null
var compact_table_layout: bool = false
var portrait_table_layout := false
var skill_toggle: Button
var skills_collapsed := false
var equipment_images: Dictionary = {}
var health_column: VBoxContainer
const DEFAULT_CARD_BACK = preload("res://assets/ui/card_back_bg.png")
var active_delayed_tricks: Dictionary = {}
var last_damage_effect_time: float = 0.0
var defeated_overlay: ColorRect = null
var defeated_label: Label = null
var is_defeated: bool = false
var distance_label: Label = null
var skill_state_row: HFlowContainer = null
var skill_state_signature: String = ""
var bottom_info_panel: PanelContainer = null
var player_name_label: Label = null
var player_name: String = ""
var is_self_player: bool = false
var is_ally_player: bool = false
var near_death_tween: Tween = null
var near_death_halo: ReferenceRect = null
var skill_buttons: Array[Button] = []
var depth_light_rim: Panel = null
var depth_shade_rim: Panel = null
var mastery_frame_id := "default"
var equipped_item_names: Dictionary = {}
var equipment_hint_panel: PanelContainer = null
var equipment_hint_title: Label = null
var equipment_hint_desc: Label = null
var equipment_hint_timer: Timer = null

func set_mastery_frame(tier: int, id: String) -> void:
	var required := {"mastery_jade":5, "mastery_gold_aura":8, "mastery_dragon":10}
	if not required.has(id) or tier < int(required.get(id, 0)): id = "default"
	if mastery_frame_id == id: return
	mastery_frame_id = id
	var rim := frame_panel.get_node_or_null("MasteryFrame") as Panel
	if rim:
		frame_panel.remove_child(rim)
		rim.queue_free()
	if id == "default": return
	var gold := id != "mastery_jade"
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#eeba4b10") if gold else Color.TRANSPARENT
	style.border_color = Color("#ffd477") if gold else Color("#a3e6dc")
	style.set_border_width_all(2)
	style.set_corner_radius_all(7)
	style.shadow_color = Color("#ffba4b70") if gold else Color("#9ee7d734")
	style.shadow_size = 4 if gold else 2
	rim = Panel.new()
	rim.name = "MasteryFrame"
	rim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	rim.add_theme_stylebox_override("panel", style)
	frame_panel.add_child(rim)
	rim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	rim.offset_left = 3
	rim.offset_top = 3
	rim.offset_right = -3
	rim.offset_bottom = -3
	if id == "mastery_dragon":
		var seal := TextureRect.new()
		seal.name = "DragonSeal"
		seal.texture = preload("res://assets/ui/ranks/hoang_de.png")
		seal.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		seal.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		seal.size = Vector2(30, 30)
		seal.mouse_filter = Control.MOUSE_FILTER_IGNORE
		seal.position = Vector2(5, 22)
		rim.add_child(seal)

var frame_rest_position: Vector2
# DD101: ti le nghi cua ghe (battle dat qua set_table_rest_scale); hover chi
# phong tuong doi 1,04 quanh tam, khong dat scale tuyet doi.
var table_rest_scale: Vector2 = Vector2.ONE
var _dd101_hover_tween: Tween = null
func set_table_rest_scale(s: Vector2) -> void:
	table_rest_scale = s
	pivot_offset = Vector2(83, 115)
	# Bu vi tri de goc tren-trai khung van o goc holder (scale quanh tam
	# khong day khung lech +31/+43px o ti le compact 0,6265).
	position = pivot_offset * (s - Vector2.ONE)
	scale = s

func set_status_inside_frame(inside: bool) -> void:
	# GIAO-DIEN-1421-D: battle danh dau ghe ma nhan trang thai tren
	# khung se de HUD/cat dinh; nhan XICH/HAP HOI nam trong khung.
	if status_inside_frame == inside:
		return
	status_inside_frame = inside
	if is_instance_valid(_status_summary_label):
		_refresh_status_summary()

func set_touch_min_units(units: float) -> void:
	# GIAO-DIEN-1421-D: bu vung cham nut ten/"?"/ky nang len >=44px
	# vat ly khi ghe bi thu them compact_fit (640x360: truoc 27-38px).
	# Chi noi hitbox trong suot, vong ve "?" giu nguyen vi tri.
	touch_min_units = clampf(units, 74.0, 124.0)
	if is_instance_valid(name_info_btn):
		name_info_btn.offset_bottom = -24.0 + touch_min_units
	if is_instance_valid(role_guess_button):
		role_guess_button.offset_left = -4.0 - touch_min_units
		role_guess_button.offset_right = -4.0
		role_guess_button.offset_top = -36.0
		role_guess_button.offset_bottom = -36.0 + touch_min_units
		role_guess_button.custom_minimum_size = Vector2(touch_min_units, touch_min_units)
		if is_instance_valid(role_guess_visual):
			role_guess_visual.offset_left = touch_min_units - 62.0
			role_guess_visual.offset_right = touch_min_units - 14.0
			role_guess_visual.offset_top = 12.0
			role_guess_visual.offset_bottom = 60.0
	if is_instance_valid(skill_toggle):
		skill_toggle.custom_minimum_size.y = maxf(74.0, touch_min_units)
	for b in skill_buttons:
		if is_instance_valid(b):
			b.custom_minimum_size.y = maxf(60.0, touch_min_units)
var frame_shake_tween: Tween = null
var ai_takeover_badge: PanelContainer = null
var is_ai_takeover: bool = false
var role_guess_button: Button = null
var role_guess_visual: Label = null
var role_guess_menu: PanelContainer = null
var role_guess_menu_open: bool = false
var role_guess_enabled: bool = false
var status_inside_frame: bool = false # GIAO-DIEN-1421-D: nhan XICH trong khung ghe tren/canh
var touch_min_units: float = 74.0 # GIAO-DIEN-1421-D: vung cham >=44px sau scale ghe+compact_fit
var role_guess: String = "?"
var role_revealed: bool = false
var base_background_texture: Texture2D = null
var revealed_role_display: String = ""

const DRAGON_TEAM_COLOR := Color(0.22, 0.82, 0.42, 1.0)
const PHOENIX_TEAM_COLOR := Color(0.93, 0.24, 0.22, 1.0)
const NEUTRAL_TEAM_COLOR := Color(0.9, 0.75, 0.28, 1.0)

func _ready() -> void:
	frame_rest_position = frame_panel.position
	# Keep the name and faction banner above the health rail and frame border.
	if is_instance_valid(top_banner):
		top_banner.z_as_relative = false
		top_banner.z_index = 40
		top_banner.move_to_front()
	if is_instance_valid(name_label):
		name_label.z_as_relative = false
		name_label.z_index = 41
	if is_instance_valid(role_badge):
		role_badge.z_as_relative = false
		role_badge.z_index = 41
	if skill_button_stack:
		skill_button_stack.mouse_filter = Control.MOUSE_FILTER_STOP
		skill_button_stack.z_as_relative = false
		skill_button_stack.z_index = 100
		skill_button_stack.offset_left = -150.0
		skill_button_stack.offset_right = -4.0
		skill_button_stack.move_to_front()
	if click_btn:
		# Avatar click target must always stay below the equipment skill controls.
		move_child(click_btn, 0)
		click_btn.z_as_relative = false
		click_btn.z_index = -10
		click_btn.pressed.connect(_on_avatar_clicked)
		var focus_outline := ReferenceRect.new()
		focus_outline.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		focus_outline.border_color = Color("#ffe29c")
		focus_outline.border_width = 3
		focus_outline.editor_only = false
		focus_outline.mouse_filter = Control.MOUSE_FILTER_IGNORE
		focus_outline.z_index = 45
		focus_outline.hide()
		add_child(focus_outline)
		click_btn.focus_entered.connect(focus_outline.show)
		click_btn.focus_exited.connect(focus_outline.hide)
		click_btn.mouse_entered.connect(_on_mouse_entered)
		click_btn.mouse_exited.connect(_on_mouse_exited)

	if skill_btn:
		skill_buttons.append(skill_btn)
		skill_btn.pressed.connect(_on_skill_button_pressed.bind(skill_btn))

	# Khung tên kéo hết chiều ngang (chiếm chỗ nút "!" cũ) và chính khung tên
	# là vùng bấm mở thông tin tướng.
	name_info_btn = Button.new()
	name_info_btn.name = "NameInfoBtn"
	name_info_btn.flat = true
	name_info_btn.focus_mode = Control.FOCUS_NONE
	name_info_btn.mouse_filter = Control.MOUSE_FILTER_STOP
	name_info_btn.mouse_default_cursor_shape = CURSOR_POINTING_HAND
	name_info_btn.tooltip_text = "Chi tiết tướng"
	var name_normal := StyleBoxFlat.new()
	name_normal.bg_color = Color(0, 0, 0, 0)
	name_normal.set_corner_radius_all(6)
	var name_hover := StyleBoxFlat.new()
	name_hover.bg_color = Color(0.85, 0.64, 0.25, 0.22)
	name_hover.border_color = Color("#ffedb9")
	name_hover.set_border_width_all(1)
	name_hover.set_corner_radius_all(6)
	var name_pressed := name_hover.duplicate() as StyleBoxFlat
	name_pressed.bg_color = Color(0.85, 0.64, 0.25, 0.4)
	name_info_btn.add_theme_stylebox_override("normal", name_normal)
	name_info_btn.add_theme_stylebox_override("hover", name_hover)
	name_info_btn.add_theme_stylebox_override("pressed", name_pressed)
	name_info_btn.add_theme_stylebox_override("focus", StyleBoxEmpty.new())
	name_info_btn.pressed.connect(func() -> void: info_clicked.emit())
	top_banner.mouse_filter = Control.MOUSE_FILTER_STOP
	# GIAM-GIAO-DIEN-CUM-B-20261228: nut ten nam ngoai PanelContainer
	# (container nuot offset) de vung cham cao 74 don vi avatar
	# (>=44px vat ly ke ca khi ghe compact thu nho 0,60).
	add_child(name_info_btn)
	name_info_btn.set_anchors_preset(Control.PRESET_TOP_WIDE)
	name_info_btn.offset_left = 0.0
	name_info_btn.offset_right = 0.0
	name_info_btn.offset_top = -24.0
	name_info_btn.offset_bottom = 50.0
	name_info_btn.z_index = 41

	_init_equipment_slots()
	_build_turn_indicators()
	_build_distance_label()
	_build_depth_rim()
	_build_role_guess_button()

func _build_role_guess_button() -> void:
	if is_instance_valid(role_guess_button):
		return
	role_guess_button = Button.new()
	role_guess_button.name = "RoleGuessButton"
	# SUA-LOI-A-20261231 (P0 nut ? che mau): truoc day nut 76x76 o giua mep
	# trai de kin cot mau/hoa sen (HealthRail x 0..24) moi kho. Nay nut o
	# GOC TREN-PHAI, tach han cot mau: hitbox 72x72 don vi avatar trong
	# suot (o scale ghe compact 0,602 van ~43px vat ly, >=40px vung cham),
	# chi ve vong tron 48x48 o tam hitbox de khong che ten tuong/huy hieu
	# bai (HandBadge y 26..52) qua 6 don vi o goc duoi vong.
	role_guess_button.anchor_left = 1.0
	role_guess_button.anchor_top = 0.0
	role_guess_button.anchor_right = 1.0
	role_guess_button.anchor_bottom = 0.0
	# GIAO-DIEN-1421-D: hitbox nam TRONG khung (truoc day lo +32 don vi
	# sang phai, vong tron cat 2-12px o ghe phai 844/932/1280); vong ve
	# y -24..24 de khe huy hieu bai (y26..52) 2 don vi.
	role_guess_button.offset_left = -78.0
	role_guess_button.offset_top = -36.0
	role_guess_button.offset_right = -4.0
	role_guess_button.offset_bottom = 38.0
	role_guess_button.size = Vector2(74, 74)
	role_guess_button.custom_minimum_size = Vector2(74, 74)
	role_guess_button.focus_mode = Control.FOCUS_NONE
	role_guess_button.mouse_filter = Control.MOUSE_FILTER_STOP
	role_guess_button.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	role_guess_button.z_index = 91
	role_guess_button.visible = false
	role_guess_button.tooltip_text = "Đoán vai trò"
	var empty_sb := StyleBoxEmpty.new()
	for sb_name in ["normal", "hover", "pressed", "focus", "disabled"]:
		role_guess_button.add_theme_stylebox_override(sb_name, empty_sb)
	role_guess_visual = Label.new()
	role_guess_visual.name = "RoleGuessVisual"
	role_guess_visual.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	role_guess_visual.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	role_guess_visual.autowrap_mode = TextServer.AUTOWRAP_OFF
	role_guess_visual.clip_text = false
	role_guess_visual.mouse_filter = Control.MOUSE_FILTER_IGNORE
	role_guess_visual.offset_left = 12.0
	role_guess_visual.offset_top = 12.0
	role_guess_visual.offset_right = 60.0
	role_guess_visual.offset_bottom = 60.0
	role_guess_visual.pivot_offset = Vector2(24, 24)
	role_guess_button.add_child(role_guess_visual)
	role_guess_button.mouse_entered.connect(func() -> void:
		if is_instance_valid(role_guess_visual): role_guess_visual.modulate = Color(1.18, 1.18, 1.18, 1.0))
	role_guess_button.mouse_exited.connect(func() -> void:
		if is_instance_valid(role_guess_visual): role_guess_visual.modulate = Color.WHITE)
	role_guess_button.button_down.connect(func() -> void:
		if is_instance_valid(role_guess_visual): role_guess_visual.scale = Vector2(0.92, 0.92))
	role_guess_button.button_up.connect(func() -> void:
		if is_instance_valid(role_guess_visual): role_guess_visual.scale = Vector2.ONE)
	role_guess_button.pressed.connect(_toggle_role_guess_menu)
	add_child(role_guess_button)
	_build_role_guess_menu()
	_update_role_guess_display()

func _build_role_guess_menu() -> void:
	role_guess_menu = PanelContainer.new()
	role_guess_menu.name = "RoleGuessMenu"
	# SUA-LOI-A-20261231: menu mo duoi nut "?" goc tren-phai, can mep phai
	# theo khung; nut chon dich cham lon giu nguyen.
	role_guess_menu.anchor_left = 1.0
	role_guess_menu.anchor_top = 0.0
	role_guess_menu.anchor_right = 1.0
	role_guess_menu.anchor_bottom = 0.0
	role_guess_menu.offset_left = -248.0
	role_guess_menu.offset_top = 48.0
	role_guess_menu.offset_right = -8.0
	role_guess_menu.offset_bottom = 216.0
	role_guess_menu.size = Vector2(240, 168)
	role_guess_menu.custom_minimum_size = Vector2(240, 168)
	role_guess_menu.mouse_filter = Control.MOUSE_FILTER_STOP
	role_guess_menu.z_index = 2000
	role_guess_menu.visible = false
	var menu_style := StyleBoxFlat.new()
	menu_style.bg_color = Color("#0a241af8")
	menu_style.border_width_left = 2
	menu_style.border_width_top = 2
	menu_style.border_width_right = 2
	menu_style.border_width_bottom = 2
	menu_style.border_color = Color(1.0, 0.84, 0.28, 0.95)
	menu_style.corner_radius_top_left = 8
	menu_style.corner_radius_top_right = 8
	menu_style.corner_radius_bottom_left = 8
	menu_style.corner_radius_bottom_right = 8
	menu_style.content_margin_left = 5
	menu_style.content_margin_top = 5
	menu_style.content_margin_right = 5
	menu_style.content_margin_bottom = 5
	role_guess_menu.add_theme_stylebox_override("panel", menu_style)

	var choices := GridContainer.new()
	choices.name = "Choices"
	choices.columns = 2
	choices.add_theme_constant_override("h_separation", 4)
	choices.add_theme_constant_override("v_separation", 4)
	role_guess_menu.add_child(choices)
	for choice in [
		{"code": "?", "label": "?", "color": Color("#0e2a20")},
		{"code": "LOYALIST", "label": "Trung", "color": Color(0.78, 0.58, 0.08, 1.0)},
		{"code": "REBEL", "label": "Phản", "color": Color(0.08, 0.48, 0.18, 1.0)},
		{"code": "SPY", "label": "Nội", "color": Color(0.08, 0.24, 0.68, 1.0)}
	]:
		var choice_button := Button.new()
		choice_button.name = "Choice_%s" % str(choice["code"])
		choice_button.text = str(choice["label"])
		choice_button.custom_minimum_size = Vector2(112, 76)
		choice_button.focus_mode = Control.FOCUS_NONE
		choice_button.mouse_filter = Control.MOUSE_FILTER_STOP
		choice_button.add_theme_font_size_override("font_size", 19 if choice["code"] != "?" else 28)
		choice_button.add_theme_color_override("font_color", Color(1.0, 0.97, 0.85, 1.0))
		choice_button.add_theme_color_override("font_hover_color", Color.WHITE)
		choice_button.add_theme_stylebox_override("normal", _role_guess_choice_style(choice["color"]))
		var hover_style := _role_guess_choice_style(choice["color"].lightened(0.18))
		choice_button.add_theme_stylebox_override("hover", hover_style)
		choice_button.pressed.connect(_select_role_guess.bind(str(choice["code"])))
		choices.add_child(choice_button)
	add_child(role_guess_menu)

func _role_guess_choice_style(color: Color) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.border_width_left = 1
	style.border_width_top = 1
	style.border_width_right = 1
	style.border_width_bottom = 1
	style.border_color = Color(1.0, 0.88, 0.45, 0.72)
	style.corner_radius_top_left = 5
	style.corner_radius_top_right = 5
	style.corner_radius_bottom_left = 5
	style.corner_radius_bottom_right = 5
	return style

func _role_guess_style(color: Color) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.border_width_left = 3
	style.border_width_top = 3
	style.border_width_right = 3
	style.border_width_bottom = 3
	style.border_color = Color(1.0, 0.9, 0.45, 0.95)
	style.corner_radius_top_left = 24
	style.corner_radius_top_right = 24
	style.corner_radius_bottom_left = 24
	style.corner_radius_bottom_right = 24
	style.shadow_color = Color(0.0, 0.0, 0.0, 0.65)
	style.shadow_size = 5
	return style

func _update_role_guess_display() -> void:
	if not is_instance_valid(role_guess_button):
		return
	var is_unknown := role_guess == "?" and not role_revealed
	# SUA-LOI-A-20261231: chu/style ve tren vong tron 48 (visual), nut chi
	# la hitbox trong suot. Co chu goc vua vong sau scale: "?" 26, chu 13.
	var guess_text := "?" if is_unknown else ("Trung" if role_guess == "LOYALIST" else ("Phản" if role_guess == "REBEL" else ("Nội" if role_guess == "SPY" else "?")))
	if is_instance_valid(role_guess_visual):
		role_guess_visual.text = guess_text
		UIScaleManager.scale_node_font(role_guess_visual, 26 if is_unknown else 13)
		role_guess_visual.add_theme_color_override("font_color", Color(1.0, 0.98, 0.86, 1.0))
	var bg_color := Color("#071711f0")
	if role_guess == "LOYALIST":
		bg_color = Color(0.8, 0.62, 0.08, 0.96)
	elif role_guess == "REBEL":
		bg_color = Color(0.08, 0.5, 0.18, 0.96)
	elif role_guess == "SPY":
		bg_color = Color(0.08, 0.25, 0.7, 0.96)
	var normal := _role_guess_style(bg_color)
	# Hover/pressed the hien bang modulate/scale cua visual (noi o _build);
	# nut giu stylebox rong de hitbox 72 khong ve khung che mau/ten.
	if is_instance_valid(role_guess_visual):
		role_guess_visual.add_theme_stylebox_override("normal", normal)
	role_guess_button.visible = role_guess_enabled and not role_revealed
	if is_instance_valid(role_guess_menu):
		role_guess_menu.visible = role_guess_menu_open and role_guess_button.visible
	_apply_role_guess_background()

func _toggle_role_guess_menu() -> void:
	if not role_guess_enabled or role_revealed:
		return
	role_guess_menu_open = not role_guess_menu_open
	_update_role_guess_display()

func _select_role_guess(guess: String) -> void:
	if not role_guess_enabled or role_revealed:
		return
	if guess not in ["?", "LOYALIST", "REBEL", "SPY"]:
		return
	role_guess = guess
	role_guess_menu_open = false
	_update_role_guess_display()
	role_guess_changed.emit(role_guess)

func _apply_role_guess_background() -> void:
	if not is_instance_valid(background_rect):
		return
	if role_guess_enabled and not role_revealed:
		if role_guess == "LOYALIST":
			background_rect.texture = BG_GUESS_TRUNG_TEX
		elif role_guess == "REBEL":
			background_rect.texture = BG_GUESS_PHAN_TEX
		elif role_guess == "SPY":
			background_rect.texture = BG_GUESS_NOI_TEX
		else:
			background_rect.texture = BG_GUESS_UNKNOWN_TEX
	else:
		background_rect.texture = base_background_texture

func _role_background_texture(role_or_name: String) -> Texture2D:
	match role_or_name:
		"KING", "VUA":
			return BG_ROLE_KING_TEX
		"LOYALIST", "Trung Thần":
			return BG_ROLE_LOYALIST_TEX
		"REBEL", "Phản Tặc":
			return BG_ROLE_REBEL_TEX
		"SPY", "Nội Gián":
			return BG_ROLE_SPY_TEX
	return null

func set_role_guess_enabled(enabled: bool, current_guess: String = "?") -> void:
	var normalized_guess := current_guess if current_guess in ["?", "LOYALIST", "REBEL", "SPY"] else "?"
	var state_unchanged := role_guess_enabled == enabled and role_guess == normalized_guess and not role_revealed
	role_guess_enabled = enabled
	role_revealed = false
	role_guess = normalized_guess
	# Network snapshots refresh this control frequently. Do not close a menu the
	# player just opened when the snapshot still contains the same guess.
	if not state_unchanged:
		role_guess_menu_open = false
	revealed_role_display = ""
	if is_instance_valid(role_badge) and enabled:
		role_badge.visible = false
	_update_role_guess_display()

func set_revealed_role(role_code: String) -> void:
	role_revealed = true
	role_guess_enabled = false
	role_guess = "?"
	role_guess_menu_open = false
	revealed_role_display = DynastyRoleInfo.display_name(role_code)
	var role_background := _role_background_texture(role_code)
	if role_background != null:
		base_background_texture = role_background
	if is_instance_valid(role_guess_button):
		role_guess_button.visible = false
	if is_instance_valid(role_guess_menu):
		role_guess_menu.visible = false
	_apply_role_guess_background()
	if not is_instance_valid(role_badge):
		return
	var display := revealed_role_display
	if role_code.is_empty() or display == "?":
		return
	role_badge.visible = true
	role_badge.text = " %s " % display
	role_badge.add_theme_color_override("font_color", DynastyRoleInfo.get_color(role_code))
	_update_defeated_role_label()

func _update_defeated_role_label() -> void:
	if not is_instance_valid(defeated_label):
		return
	defeated_label.text = "TỬ TRẬN" if revealed_role_display.is_empty() or revealed_role_display == "?" else "TỬ TRẬN\n%s" % revealed_role_display

func _build_distance_label() -> void:
	if is_instance_valid(bottom_info_panel):
		return

	bottom_info_panel = PanelContainer.new()
	bottom_info_panel.name = "BottomInfoPanel"
	bottom_info_panel.anchor_right = 1.0
	bottom_info_panel.anchor_top = 1.0
	bottom_info_panel.anchor_bottom = 1.0
	bottom_info_panel.offset_left = 1.0
	bottom_info_panel.offset_right = -1.0
	bottom_info_panel.offset_top = 0.0
	bottom_info_panel.offset_bottom = 17.0
	bottom_info_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bottom_info_panel.z_index = 30

	var plaque_style := StyleBoxFlat.new()
	plaque_style.bg_color = Color("#0a241ae6")
	plaque_style.corner_radius_bottom_right = 4
	plaque_style.corner_radius_bottom_left = 4
	plaque_style.content_margin_left = 4
	plaque_style.content_margin_right = 4
	plaque_style.content_margin_top = 1
	plaque_style.content_margin_bottom = 1
	bottom_info_panel.add_theme_stylebox_override("panel", plaque_style)
	add_child(bottom_info_panel)

	var bottom_info_container := HBoxContainer.new()
	bottom_info_container.name = "BottomInfoContainer"
	bottom_info_container.alignment = BoxContainer.ALIGNMENT_CENTER
	bottom_info_container.add_theme_constant_override("separation", 4)
	bottom_info_container.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bottom_info_panel.add_child(bottom_info_container)

	distance_label = Label.new()
	distance_label.name = "DistanceLabel"
	distance_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	distance_label.add_theme_font_size_override("font_size", 15)
	distance_label.add_theme_color_override("font_color", Color(0.92, 0.84, 0.55, 1.0))
	distance_label.add_theme_color_override("font_outline_color", Color(0.03, 0.04, 0.08, 1.0))
	distance_label.add_theme_constant_override("outline_size", 2)
	distance_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	distance_label.visible = false

	player_name_label = Label.new()
	player_name_label.name = "PlayerNameLabel"
	player_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	# SUA-LOI-A-20261231 (loi 7): ten dai rot 2 dong de top_banner ten tuong
	# va de nhan trang thai XICH. Chot 1 dong ellipsis; _fit_player_name_font
	# co chu truoc, chi ten qua dai moi bi cat duoi dang "..." (ten day du
	# van o tooltip nut ten tuong). Thay quy uoc cu 20261229 theo bao cao loi.
	player_name_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	player_name_label.clip_text = true
	player_name_label.autowrap_mode = TextServer.AUTOWRAP_OFF
	player_name_label.max_lines_visible = 1
	player_name_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	player_name_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	player_name_label.add_theme_font_size_override("font_size", 16)
	player_name_label.add_theme_color_override("font_color", Color(0.95, 0.92, 0.85, 1.0))
	player_name_label.add_theme_color_override("font_outline_color", Color(0.02, 0.03, 0.06, 1.0))
	player_name_label.add_theme_constant_override("outline_size", 2)
	player_name_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	player_name_label.visible = false
	bottom_info_container.add_child(player_name_label)
	bottom_info_container.add_child(distance_label)
	_update_bottom_info_visibility()

func _update_bottom_info_visibility() -> void:
	if not is_instance_valid(bottom_info_panel):
		return
	var has_content := (distance_label and distance_label.visible and not distance_label.text.is_empty()) \
		or (not portrait_table_layout and player_name_label and player_name_label.visible and not player_name_label.text.is_empty()) \
		or (portrait_table_layout and not active_delayed_tricks.is_empty())
	bottom_info_panel.visible = has_content


func set_skill_state_chips(chips: Array) -> void:
	var sig: String = str(chips)
	if sig == skill_state_signature and is_instance_valid(skill_state_row):
		return
	skill_state_signature = sig
	if not is_instance_valid(skill_state_row):
		skill_state_row = HFlowContainer.new()
		skill_state_row.name = "SkillStateChips"
		skill_state_row.alignment = FlowContainer.ALIGNMENT_CENTER
		skill_state_row.add_theme_constant_override("h_separation", 3)
		skill_state_row.add_theme_constant_override("v_separation", 2)
		skill_state_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
		skill_state_row.z_index = 31
		skill_state_row.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
		skill_state_row.offset_left = 2
		skill_state_row.offset_right = -2
		skill_state_row.offset_top = -56
		skill_state_row.offset_bottom = -36
		add_child(skill_state_row)
	for child in skill_state_row.get_children():
		child.queue_free()
	skill_state_row.visible = not chips.is_empty()
	var shown: int = mini(chips.size(), 3)
	for i in range(shown):
		var c: Dictionary = chips[i] if chips[i] is Dictionary else {}
		var chip := Label.new()
		chip.text = " %s " % str(c.get("text", ""))
		chip.tooltip_text = str(c.get("tooltip", ""))
		chip.mouse_filter = Control.MOUSE_FILTER_IGNORE
		chip.autowrap_mode = TextServer.AUTOWRAP_OFF
		chip.clip_text = true
		chip.add_theme_font_size_override("font_size", 11)
		var tone: String = str(c.get("tone", "gold"))
		var fg: Color = Color("#ffe9a8")
		var bg: Color = Color(0.16, 0.12, 0.04, 0.92)
		if tone == "jade": fg = Color("#b8ffd9"); bg = Color(0.03, 0.22, 0.14, 0.92)
		elif tone == "red": fg = Color("#ffd2c2"); bg = Color(0.28, 0.07, 0.05, 0.92)
		elif tone == "dim": fg = Color("#cfd4d8"); bg = Color(0.12, 0.13, 0.14, 0.92)
		chip.add_theme_color_override("font_color", fg)
		var st := StyleBoxFlat.new()
		st.bg_color = bg
		st.border_color = Color("#d8b45e")
		st.set_border_width_all(1)
		st.set_corner_radius_all(6)
		st.content_margin_left = 4; st.content_margin_right = 4
		st.content_margin_top = 1; st.content_margin_bottom = 1
		chip.add_theme_stylebox_override("normal", st)
		skill_state_row.add_child(chip)
	if chips.size() > shown:
		var more := Label.new()
		more.text = " +%d " % (chips.size() - shown)
		more.mouse_filter = Control.MOUSE_FILTER_IGNORE
		more.add_theme_font_size_override("font_size", 11)
		more.add_theme_color_override("font_color", Color("#ffe9a8"))
		skill_state_row.add_child(more)

func set_distance_label(distance: int, cue := "", compact_aim := false) -> void:
	if displayed_distance == distance and slash_range_cue == cue and compact_aim_active == compact_aim:
		return
	displayed_distance = distance
	slash_range_cue = cue
	compact_aim_active = compact_aim
	_refresh_distance_label()

func _refresh_distance_label() -> void:
	if distance_label:
		distance_label.visible = is_near_death or not slash_range_cue.is_empty() or (displayed_distance > 0 and displayed_distance < 999)
		distance_label.text = "Cận tử" if is_near_death else ("Cự ly %d" % displayed_distance if distance_label.visible else "")
		if not slash_range_cue.is_empty() and not is_near_death:
			distance_label.text = slash_range_cue
		var color := Color("#ebd68c")
		if slash_range_cue in ["Trong tầm", "Có vũ khí", "Có thể chọn"]:
			color = Color("#a5ecc8")
		elif slash_range_cue in ["Ngoài tầm", "Dạ Trạch", "Miễn nhiễm", "Hết bài", "Tay không"]:
			color = Color("#d3bab2")
		elif slash_range_cue in ["Đã chọn", "Chủ vũ khí"]:
			color = Color("#ffda79")
		distance_label.add_theme_color_override("font_color", color)
		if portrait_table_layout and not is_near_death and displayed_distance > 0 and displayed_distance < 999:
			distance_label.text = "Cự ly: %d" % displayed_distance
			if not slash_range_cue.is_empty():
				distance_label.text += " · " + slash_range_cue
		if compact_aim_active:
			var eligible := slash_range_cue in ["Trong tầm", "Có vũ khí", "Có thể chọn"]
			var focused := slash_range_cue in ["Đã chọn", "Chủ vũ khí", "Đích Trảm", "Đang ngắm"]
			distance_label.visible = is_near_death or focused
			if focused and not is_near_death:
				distance_label.add_theme_color_override("font_color", Color("#ffe594"))
			portrait_rect.self_modulate = Color.WHITE if focused or eligible or is_turn_active or is_near_death else Color("#a9afb6")
		else:
			portrait_rect.self_modulate = Color.WHITE
		player_name_label.visible = not compact_aim_active and not player_name.is_empty() and not (portrait_table_layout and is_self_player)
		if is_instance_valid(name_info_btn): name_info_btn.self_modulate = Color("#abb4bd") if compact_aim_active else Color.WHITE
	_update_bottom_info_visibility()

func set_player_name(p_name: String, is_self: bool = false, is_ally: bool = false) -> void:
	player_name = p_name.strip_edges()
	is_self_player = is_self
	is_ally_player = is_ally
	if not is_instance_valid(player_name_label):
		return
	if is_instance_valid(name_info_btn): name_info_btn.tooltip_text = "Chi tiết tướng · %s" % player_name if not player_name.is_empty() else "Chi tiết tướng"
	if player_name.is_empty():
		player_name_label.visible = false
		player_name_label.text = ""
		_update_bottom_info_visibility()
		return

	player_name_label.visible = not compact_aim_active and not (portrait_table_layout and is_self_player)
	if is_self:
		if not player_name.ends_with("(Bạn)") and player_name != "Bạn" and player_name != "Tôi":
			player_name_label.text = "%s (Bạn)" % player_name
		else:
			player_name_label.text = player_name
		player_name_label.add_theme_color_override("font_color", Color(1.0, 0.92, 0.55, 1.0))
	elif is_ally:
		player_name_label.text = player_name
		player_name_label.add_theme_color_override("font_color", Color(0.65, 0.90, 1.0, 1.0))
	else:
		player_name_label.text = player_name
		player_name_label.add_theme_color_override("font_color", Color(0.95, 0.88, 0.85, 1.0))
	_fit_player_name_font()
	_update_bottom_info_visibility()

func _fit_player_name_font() -> void:
	# SUA-LOI-A-20261231 (loi 7): co chu do font that de ten vua 1 DONG
	# trong be rong nhan, san 11; do theo co THUC sau scale (scale_font)
	# va gan bang scale_node_font de UIScaleManager khong nhan de lam
	# tran dong. Ten van qua dai o san 11 thi ellipsis cat, khong rot dong.
	if not is_instance_valid(player_name_label) or player_name_label.text.is_empty():
		return
	var font := player_name_label.get_theme_font("font")
	var avail := 158.0  # FIX1091: khop be rong nhan trong khung, tru dem 2 ben
	var chosen := 11
	for fs in range(16, 10, -1):
		var eff := UIScaleManager.scale_font(fs)
		var total := font.get_string_size(player_name_label.text, HORIZONTAL_ALIGNMENT_LEFT, -1, eff).x
		if total <= avail:
			chosen = fs
			break
	UIScaleManager.scale_node_font(player_name_label, chosen)

func _build_depth_rim() -> void:
	var light_rim = Panel.new()
	light_rim.name = "DepthLightRim"
	light_rim.set_anchors_preset(PRESET_FULL_RECT)
	light_rim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	light_rim.z_index = 8
	var light_style = StyleBoxFlat.new()
	light_style.bg_color = Color(0, 0, 0, 0)
	light_style.border_width_left = 2
	light_style.border_width_top = 2
	light_style.border_color = Color(1.0, 0.92, 0.55, 0.72)
	light_style.corner_radius_top_left = 10
	light_style.corner_radius_top_right = 10
	light_style.corner_radius_bottom_left = 10
	light_style.corner_radius_bottom_right = 10
	light_rim.add_theme_stylebox_override("panel", light_style)
	add_child(light_rim)
	depth_light_rim = light_rim

	var shade_rim = Panel.new()
	shade_rim.name = "DepthShadeRim"
	shade_rim.set_anchors_preset(PRESET_FULL_RECT)
	shade_rim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	shade_rim.z_index = 9
	var shade_style = StyleBoxFlat.new()
	shade_style.bg_color = Color(0, 0, 0, 0)
	shade_style.border_width_right = 3
	shade_style.border_width_bottom = 4
	shade_style.border_color = Color(0.01, 0.015, 0.04, 0.72)
	shade_style.corner_radius_top_left = 10
	shade_style.corner_radius_top_right = 10
	shade_style.corner_radius_bottom_left = 10
	shade_style.corner_radius_bottom_right = 10
	shade_rim.add_theme_stylebox_override("panel", shade_style)
	add_child(shade_rim)
	depth_shade_rim = shade_rim

func _apply_team_presentation(p_role: String) -> void:
	var team_color := NEUTRAL_TEAM_COLOR
	if p_role.contains("RỒNG"):
		team_color = DRAGON_TEAM_COLOR
	elif p_role.contains("PHƯỢNG"):
		team_color = PHOENIX_TEAM_COLOR
	# Keep the team surfaces visibly colored while preserving readable text.
	if portrait_table_layout:
		team_color = Color("#bd7462") if p_role.contains("PHƯỢNG") else Color("#66ac92")
		role_badge.hide()
		var seal_style := StyleBoxFlat.new()
		seal_style.bg_color = Color("#142024")
		seal_style.border_color = team_color
		seal_style.set_border_width_all(1)
		seal_style.set_corner_radius_all(8)
		if p_role.contains("PHƯỢNG"):
			seal_style.corner_radius_top_left = 3
			seal_style.corner_radius_top_right = 3
		seat_label.add_theme_stylebox_override("normal", seal_style)
		seat_label.add_theme_color_override("font_color", team_color)
	var team_surface := Color(
		0.03 + team_color.r * 0.18,
		0.075 + team_color.g * 0.18,
		0.055 + team_color.b * 0.18,
		0.97
	)

	_apply_team_style(frame_panel, team_color, 2, 0.24)
	_apply_team_style(inner_rim, Color(team_color.r, team_color.g, team_color.b, 0.78), 1, 0.0)
	_apply_team_style(top_banner, Color(team_color.r, team_color.g, team_color.b, 0.92), 1, 0.0, team_surface)
	_apply_team_style(health_rail, Color(team_color.r, team_color.g, team_color.b, 0.98), 1 if portrait_table_layout else 4, 0.0, team_surface)
	_apply_team_style(depth_light_rim, Color(team_color.r, team_color.g, team_color.b, 0.42), 1, 0.0)

	# Nền đằng sau hình tướng: Rồng = xanh lá, Phượng = đỏ
	if not is_instance_valid(background_rect):
		background_rect = $Frame.get_node_or_null("Background")
		if not is_instance_valid(background_rect) and is_instance_valid(frame_panel):
			background_rect = TextureRect.new()
			background_rect.name = "Background"
			background_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
			background_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
			background_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			background_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			frame_panel.add_child(background_rect)
			frame_panel.move_child(background_rect, 0)

	if is_instance_valid(background_rect):
		# Vương Triều dùng màu nền theo thân phận; các trận 2v2 tiếp tục dùng
		# màu phe Rồng/Phượng như trước.
		var role_background := _role_background_texture(p_role)
		if role_background != null:
			background_rect.texture = role_background
		elif p_role.contains("PHƯỢNG"):
			background_rect.texture = BG_PHOENIX_TEX
		else:
			background_rect.texture = BG_DRAGON_TEX
		background_rect.visible = true
		base_background_texture = background_rect.texture
		_apply_role_guess_background()

	if is_instance_valid(role_badge):
		var badge_style := role_badge.get_theme_stylebox("normal") as StyleBoxFlat
		if badge_style:
			badge_style = badge_style.duplicate() as StyleBoxFlat
			badge_style.bg_color = Color(team_color.r * 0.12, team_color.g * 0.12, team_color.b * 0.12, 0.96)
			badge_style.border_color = Color(team_color.r, team_color.g, team_color.b, 0.9)
			role_badge.add_theme_stylebox_override("normal", badge_style)

	for corner_name in ["CornerTL", "CornerTR", "CornerBL", "CornerBR"]:
		var corner := $Frame.get_node_or_null(corner_name) as Label
		if corner:
			corner.add_theme_color_override("font_color", Color(team_color.r, team_color.g, team_color.b, 0.95))

func _apply_team_style(panel: Control, border_color: Color, border_width: int, shadow_alpha: float, fill_color: Color = Color(0, 0, 0, 0)) -> void:
	if not is_instance_valid(panel):
		return
	var style := panel.get_theme_stylebox("panel") as StyleBoxFlat
	if not style:
		return
	style = style.duplicate() as StyleBoxFlat
	style.border_width_left = border_width
	style.border_width_top = border_width
	style.border_width_right = border_width
	style.border_width_bottom = border_width
	style.border_color = border_color
	style.set_corner_radius_all(12)
	if fill_color.a > 0.0:
		style.bg_color = fill_color
	if shadow_alpha > 0.0:
		style.shadow_color = Color(border_color.r, border_color.g, border_color.b, shadow_alpha)
		style.shadow_size = 14
		style.shadow_offset = Vector2(0, 5)
	panel.add_theme_stylebox_override("panel", style)

func _build_turn_indicators() -> void:
	turn_outline = ReferenceRect.new()
	turn_outline.editor_only = false
	turn_outline.border_width = 3
	turn_outline.border_color = Color("#ffedb9")
	turn_outline.mouse_filter = MOUSE_FILTER_IGNORE
	turn_outline.z_index = 25
	add_child(turn_outline)
	turn_outline.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	turn_outline.hide()
	turn_timer_badge = PanelContainer.new()
	turn_timer_badge.custom_minimum_size = Vector2(124, 27)
	turn_timer_badge.mouse_filter = MOUSE_FILTER_IGNORE
	turn_timer_badge.z_index = 30
	turn_timer_badge.visible = false

	var badge_style = StyleBoxFlat.new()
	badge_style.bg_color = Color("#071711f2")
	badge_style.border_width_left = 1
	badge_style.border_width_top = 1
	badge_style.border_width_right = 1
	badge_style.border_width_bottom = 1
	badge_style.border_color = Color("#d9a441")
	badge_style.set_corner_radius_all(999)
	badge_style.shadow_color = Color(0.85, 0.64, 0.25, 0.4)
	badge_style.shadow_size = 10
	badge_style.shadow_offset = Vector2(0, 2)
	turn_timer_badge.add_theme_stylebox_override("panel", badge_style)

	turn_timer_label = Label.new()
	turn_timer_label.text = "Ra bài · 40s"
	turn_timer_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	turn_timer_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	turn_timer_label.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	turn_timer_label.add_theme_font_size_override("font_size", 16)
	turn_timer_label.add_theme_color_override("font_color", Color("#ffedb9"))
	turn_timer_badge.add_child(turn_timer_label)

	add_child(turn_timer_badge)
	turn_timer_badge.set_anchors_and_offsets_preset(PRESET_CENTER_TOP)
	# DD101: chip trong khung (local y54..74, duoi banner ten 50), rong dung
	# 124 can giua 166; truoc day y-22..-2 de len ten/role va huy hieu ghe ke.
	turn_timer_badge.offset_left = -62
	turn_timer_badge.offset_right = 62
	turn_timer_badge.offset_top = 54
	turn_timer_badge.offset_bottom = 74


var _status_summary_label: Label = null
var _bounty_amount: int = 0

func set_bounty(amount: int) -> void:
	_bounty_amount = maxi(0, amount)
	_refresh_status_summary()

func _refresh_status_summary() -> void:
	# Lần 4: cụm trạng thái thống nhất trên ghế (máu/xích/trì hoãn/tiền thưởng/sắp chết).
	if _status_summary_label == null or not is_instance_valid(_status_summary_label):
		_status_summary_label = Label.new()
		_status_summary_label.name = "StatusSummary"
		_status_summary_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_status_summary_label.z_index = 46
		_status_summary_label.z_as_relative = false
		_status_summary_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_status_summary_label.autowrap_mode = TextServer.AUTOWRAP_OFF
		_status_summary_label.clip_text = true
		_status_summary_label.add_theme_font_size_override("font_size", 11)
		var chip := StyleBoxFlat.new()
		chip.bg_color = Color("#071711d9")
		chip.border_color = Color("#c9a65c88")
		chip.set_border_width_all(1)
		chip.set_corner_radius_all(999)
		chip.content_margin_left = 7
		chip.content_margin_right = 7
		chip.content_margin_top = 2
		chip.content_margin_bottom = 2
		_status_summary_label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		_status_summary_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		_status_summary_label.add_theme_stylebox_override("normal", chip)
		add_child(_status_summary_label)
	# SUA-LOI-A-20261231 (loi 7): o portrait_table_layout ten nguoi choi
	# nam tren khung y -40..-2, nhan trang thai (XICH...) cu y -42..-24 de
	# kin ten. Day nhan len tren ten, khe 8 don vi (y -68..-48); layout
	# thuong ten o duoi khung nen giu y -42..-24. Dat lai moi lan refresh
	# de dung ca khi nhan tao truoc luc bat portrait layout.
	_status_summary_label.anchor_left = 0.5
	_status_summary_label.anchor_right = 0.5
	_status_summary_label.anchor_top = 0.0
	_status_summary_label.anchor_bottom = 0.0
	if portrait_table_layout and status_inside_frame:
		# GIAO-DIEN-1421-D: ghe tren/canh/dong minh nhan tren khung de
		# hang HUD (chat/thoai/util/deck) hoac cat dinh man; dua nhan
		# vao trong khung duoi banner ten (y28..49), hep 116 don vi
		# de khe cot mau (x0..24).
		_status_summary_label.offset_left = -58
		_status_summary_label.offset_right = 58
		_status_summary_label.offset_top = 28
		_status_summary_label.offset_bottom = 49
	elif portrait_table_layout:
		_status_summary_label.offset_left = -72
		_status_summary_label.offset_right = 72
		_status_summary_label.offset_top = -69
		_status_summary_label.offset_bottom = -48
	else:
		_status_summary_label.offset_top = -45
		_status_summary_label.offset_bottom = -24
	var parts: Array[String] = []
	if is_near_death:
		parts.append("HẤP HỐI")
	elif current_hp <= 1 and not is_defeated:
		parts.append("SẮP CHẾT")
	if is_chained:
		parts.append("XÍCH")
	if not active_delayed_tricks.is_empty():
		parts.append("TRÌ HOÃN %d" % active_delayed_tricks.size())
	if _bounty_amount > 0:
		parts.append("THƯỞNG %d" % _bounty_amount)
	_status_summary_label.text = " · ".join(parts)
	_status_summary_label.visible = not parts.is_empty() and not is_defeated
	_status_summary_label.add_theme_color_override("font_color", Color("#ff9a86") if is_near_death or current_hp <= 1 else Color("#ffedb9"))

func set_turn_active(active: bool) -> void:
	active = active and not is_defeated
	if is_turn_active == active:
		return
	is_turn_active = active
	if compact_aim_active:
		_refresh_distance_label()
	if turn_outline:
		turn_outline.visible = active
	if turn_timer_badge:
		turn_timer_badge.visible = active
	_update_delayed_tricks_position()

func update_turn_timer(seconds_left: int, action: String = "") -> void:
	var seconds: int = maxi(0, seconds_left)
	if displayed_turn_seconds == seconds and (action.is_empty() or action == turn_action):
		return
	if not action.is_empty():
		turn_action = action
	displayed_turn_seconds = seconds
	if turn_outline:
		turn_outline.border_color = Color("#ff9677") if seconds <= 5 else Color("#ffedb9")
	if turn_timer_label:
		turn_timer_label.text = "%s · %ds" % [turn_action, seconds]
		if seconds == 5 and turn_timer_badge != null and not AudioManager.reduced_motion:
			turn_timer_badge.pivot_offset = turn_timer_badge.size * 0.5
			var urgency_tw := create_tween().bind_node(turn_timer_badge)
			urgency_tw.tween_property(turn_timer_badge, "scale", Vector2(1.12, 1.12), 0.13).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			urgency_tw.tween_property(turn_timer_badge, "scale", Vector2.ONE, 0.18)
		if seconds <= 5:
			turn_timer_label.add_theme_color_override("font_color", Color(1.0, 0.35, 0.35, 1.0))
		else:
			turn_timer_label.add_theme_color_override("font_color", Color(1.0, 0.92, 0.4, 1.0))

func set_chained(chained: bool) -> void:
	is_chained = chained
	chain_overlay.visible = is_chained and not is_defeated
	_refresh_status_summary()

func set_near_death(active: bool) -> void:
	active = active and not is_defeated
	if is_near_death == active:
		return
	is_near_death = active
	_refresh_distance_label()
	_refresh_status_summary()
	if near_death_tween:
		near_death_tween.kill()
		near_death_tween = null
	if active:
		if not near_death_halo:
			near_death_halo = ReferenceRect.new()
			near_death_halo.name = "NearDeathHalo"
			near_death_halo.mouse_filter = Control.MOUSE_FILTER_IGNORE
			near_death_halo.editor_only = false
			near_death_halo.border_color = Color(1.0, 0.15, 0.15, 1.0)
			near_death_halo.border_width = 4.0
			near_death_halo.set_anchors_preset(PRESET_FULL_RECT)
			near_death_halo.offset_left = -4
			near_death_halo.offset_top = -4
			near_death_halo.offset_right = 4
			near_death_halo.offset_bottom = 4
			near_death_halo.z_index = 28
			add_child(near_death_halo)
		near_death_halo.visible = true
		near_death_halo.border_color = Color("#ff775e")
		if not AudioManager.reduced_motion:
			near_death_tween = create_tween().set_loops().set_trans(Tween.TRANS_SINE)
			near_death_tween.tween_property(near_death_halo, "border_color:a", 0.55, 0.65)
			near_death_tween.tween_property(near_death_halo, "border_color:a", 1.0, 0.65)
	else:
		if near_death_halo:
			near_death_halo.visible = false

func set_defeated(defeated: bool) -> void:
	if is_defeated == defeated and (not defeated or defeated_overlay != null):
		return
	is_defeated = defeated
	if defeated:
		set_target_hint(false)
		skill_banner_queue.clear()
		_remove_skill_banner()
		# A defeated general no longer accepts guesses. Restore the real team
		# background until the server sends the revealed role badge.
		role_guess_enabled = false
		role_guess_menu_open = false
		_apply_role_guess_background()
		if is_instance_valid(role_guess_button):
			role_guess_button.visible = false
		if is_instance_valid(role_guess_menu):
			role_guess_menu.visible = false
		set_near_death(false)
		if not defeated_overlay:
			defeated_overlay = ColorRect.new()
			defeated_overlay.name = "DefeatedOverlay"
			defeated_overlay.color = Color(0.03, 0.03, 0.04, 0.72)
			defeated_overlay.set_anchors_preset(PRESET_FULL_RECT)
			defeated_overlay.mouse_filter = MOUSE_FILTER_IGNORE
			defeated_overlay.z_index = 70
			add_child(defeated_overlay)

			defeated_label = Label.new()
			defeated_label.name = "DefeatedLabel"
			add_child(defeated_label)
			defeated_label.set_anchors_and_offsets_preset(PRESET_CENTER)
			defeated_label.offset_left = -69
			defeated_label.offset_right = 69
			defeated_label.offset_top = -30
			defeated_label.offset_bottom = 30
			defeated_label.pivot_offset = Vector2(69, 30)
			defeated_label.rotation = deg_to_rad(-8)
			var seal := StyleBoxFlat.new()
			seal.bg_color = Color("#351b21")
			seal.border_color = Color("#dd8878")
			seal.set_border_width_all(2)
			seal.set_corner_radius_all(3)
			defeated_label.add_theme_stylebox_override("normal", seal)
			defeated_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			defeated_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			defeated_label.add_theme_font_size_override("font_size", 20)
			defeated_label.add_theme_color_override("font_color", Color("#ffe4d5"))
			defeated_label.mouse_filter = MOUSE_FILTER_IGNORE
			defeated_label.z_index = 71
		_update_defeated_role_label()
		defeated_overlay.visible = true
		defeated_label.visible = true
		modulate = Color(0.72, 0.72, 0.78, 1.0)
		set_turn_active(false)
		set_chained(false)
	else:
		if defeated_overlay:
			defeated_overlay.visible = false
		if defeated_label:
			defeated_label.visible = false
		modulate = Color.WHITE

func set_ai_takeover(active: bool) -> void:
	if is_ai_takeover == active and (not active or ai_takeover_badge != null):
		return
	is_ai_takeover = active
	if active:
		if not ai_takeover_badge:
			ai_takeover_badge = PanelContainer.new()
			ai_takeover_badge.name = "AiTakeoverBadge"
			var st = StyleBoxFlat.new()
			st.bg_color = Color(0.85, 0.15, 0.15, 0.95)
			st.border_width_left = 1
			st.border_width_top = 1
			st.border_width_right = 1
			st.border_width_bottom = 1
			st.border_color = Color(1.0, 0.8, 0.2, 0.9)
			st.corner_radius_top_left = 4
			st.corner_radius_top_right = 4
			st.corner_radius_bottom_left = 4
			st.corner_radius_bottom_right = 4
			st.content_margin_left = 5
			st.content_margin_right = 5
			st.content_margin_top = 2
			st.content_margin_bottom = 2
			ai_takeover_badge.add_theme_stylebox_override("panel", st)
			ai_takeover_badge.z_as_relative = false
			ai_takeover_badge.z_index = 85
			ai_takeover_badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
			var lbl = Label.new()
			lbl.text = "🤖 BOT ĐÁNH THAY"
			lbl.add_theme_font_size_override("font_size", 15)
			lbl.add_theme_color_override("font_color", Color(1.0, 0.95, 0.8))
			ai_takeover_badge.add_child(lbl)
			add_child(ai_takeover_badge)
			ai_takeover_badge.position = Vector2(6, 26)
		ai_takeover_badge.visible = true
	else:
		if ai_takeover_badge:
			ai_takeover_badge.visible = false

func set_compact_table_layout(enabled: bool) -> void:
	compact_table_layout = enabled
	_ensure_hp_numeric_label().add_theme_font_size_override("font_size", 16 if portrait_table_layout else 15)
	if not enabled:
		return
	for label in [weapon_label, armor_label, treasure_label]:
		if is_instance_valid(label):
			label.clip_text = true
			label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	var equipment_box = weapon_slot.get_parent() if is_instance_valid(weapon_slot) else null
	if is_instance_valid(equipment_box):
		equipment_box.offset_right = -6.0

func enable_portrait_table_layout(local_player: bool) -> void:
	if portrait_table_layout:
		return
	portrait_table_layout = true
	top_banner.offset_right = 0.0
	# The seat number shares the banner with the general name.
	var banner_row := name_label.get_parent() as HBoxContainer
	seat_label.reparent(banner_row, false)
	banner_row.move_child(seat_label, 0)
	seat_label.custom_minimum_size = Vector2(25, 23)
	seat_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	seat_label.add_theme_font_size_override("font_size", 17)
	seat_label.z_index = name_label.z_index
	seat_label.z_as_relative = false

	frame_panel.offset_left = 24
	frame_rest_position = frame_panel.position
	top_banner.offset_left = -24
	portrait_rect.offset_left = 3
	portrait_rect.offset_right = -3
	portrait_rect.offset_top = 24
	portrait_rect.offset_bottom = -34
	portrait_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	background_rect.offset_left = 3
	background_rect.offset_right = -3
	background_rect.offset_top = 24
	background_rect.offset_bottom = portrait_rect.offset_bottom
	health_rail.offset_right = 24
	health_rail.offset_top = 22
	health_rail.offset_bottom = portrait_rect.offset_bottom
	health_column = VBoxContainer.new()
	health_column.alignment = BoxContainer.ALIGNMENT_END
	health_column.add_theme_constant_override("separation", 2)
	health_column.mouse_filter = Control.MOUSE_FILTER_IGNORE
	health_rail.add_child(health_column)
	lotus_container.reparent(health_column, false)
	var hp_pill := _ensure_hp_numeric_label().get_parent() as PanelContainer
	hp_pill.reparent(health_column, false)
	health_column.move_child(hp_pill, 0)

	var equipment := weapon_slot.get_parent() as VBoxContainer
	equipment.offset_left = 5
	equipment.offset_top = 24
	equipment.offset_right = -5
	equipment.offset_bottom = portrait_rect.offset_bottom - 3
	equipment.add_theme_constant_override("separation", 3)
	mount_row.alignment = BoxContainer.ALIGNMENT_BEGIN
	mount_divider.hide()
	player_name_label.reparent(self, false)
	player_name_label.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	# FIX1091: nhan ten dung be rong khung, khong de khung ghe ke.
	player_name_label.offset_left = 0
	player_name_label.offset_right = 0
	player_name_label.z_as_relative = false
	player_name_label.z_index = 45
	var player_name_bg := StyleBoxFlat.new()
	player_name_bg.bg_color = Color(0.02, 0.10, 0.07, 0.82)
	player_name_bg.corner_radius_top_left = 6
	player_name_bg.corner_radius_top_right = 6
	player_name_bg.corner_radius_bottom_left = 6
	player_name_bg.corner_radius_bottom_right = 6
	player_name_label.add_theme_stylebox_override("normal", player_name_bg)
	player_name_label.offset_top = -40
	player_name_label.offset_bottom = -2
	# SUA-LOI-A-20261231 (loi 7): khong dat thang 16 de ghi de co da fit
	# 1 dong; fit lai theo ten hien co va day nhan XICH len tren ten.
	UIScaleManager.scale_node_font(player_name_label, 16)
	_fit_player_name_font()
	if is_instance_valid(_status_summary_label):
		_refresh_status_summary()
	if not local_player:
		turn_timer_badge.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
		turn_timer_badge.offset_top = -52  # DD101: trong khung, tren huy hieu linh
		turn_timer_badge.offset_bottom = -32
	var status_row := HFlowContainer.new()
	status_row.alignment = FlowContainer.ALIGNMENT_CENTER
	status_row.add_theme_constant_override("h_separation", 3)
	status_row.add_theme_constant_override("v_separation", 1)
	status_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var old_status_row := distance_label.get_parent()
	bottom_info_panel.add_child(status_row)
	distance_label.reparent(status_row, false)
	old_status_row.free()
	bottom_info_panel.offset_top = portrait_rect.offset_bottom
	bottom_info_panel.offset_bottom = -2
	bottom_info_panel.offset_left = 3
	bottom_info_panel.offset_right = -3
	distance_label.add_theme_font_size_override("font_size", 15)
	lotus_container.size_flags_horizontal = Control.SIZE_SHRINK_CENTER

	for spec in [["weapon", weapon_slot, weapon_label], ["armor", armor_slot, armor_label],
			["defensive_mount", defensive_mount_slot, defensive_mount_label],
			["offensive_mount", offensive_mount_slot, offensive_mount_label], ["treasure", treasure_slot, treasure_label]]:
		var slot: PanelContainer = spec[1]
		var label: Label = spec[2]
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 2)
		row.mouse_filter = Control.MOUSE_FILTER_IGNORE
		slot.add_child(row)
		var icon := TextureRect.new()
		icon.custom_minimum_size = Vector2(19, 19)
		icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(icon)
		label.reparent(row, false)
		label.clip_text = true
		label.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
		label.add_theme_font_size_override("font_size", 15)
		slot.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
		equipment_images[spec[0]] = icon
	var hand_badge := hand_count_label.get_parent() as PanelContainer
	for badge in [hand_badge, $Frame/AnTichBadge]:
		badge.set_anchors_preset(Control.PRESET_TOP_RIGHT)
		badge.offset_right = -5.0
		badge.offset_left = badge.offset_right - 44.0
		badge.offset_top = 26.0 if badge == hand_badge else 56.0
		badge.offset_bottom = badge.offset_top + 26.0
	var badge_row := HBoxContainer.new()
	badge_row.add_theme_constant_override("separation", 3)
	badge_row.alignment = BoxContainer.ALIGNMENT_CENTER
	badge_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hand_badge.add_child(badge_row)
	var back := TextureRect.new()
	back.name = "CardBack"
	back.texture = DEFAULT_CARD_BACK
	back.custom_minimum_size = Vector2(14, 20)
	back.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	back.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	back.mouse_filter = Control.MOUSE_FILTER_IGNORE
	badge_row.add_child(back)
	hand_count_label.reparent(badge_row, false)
	hand_count_label.add_theme_font_size_override("font_size", 18)
	update_hand_count(hand_count)
	_refresh_portrait_table_equipment()

	if local_player:
		skill_toggle = _get_or_create_skill_button(skill_buttons.size())
		skill_buttons.erase(skill_toggle)
		skill_toggle.name = "SkillToggle"
		skill_button_stack.move_child(skill_toggle, 0)
		skill_toggle.custom_minimum_size = Vector2(124, maxf(74.0, touch_min_units)) # FIX1091 + GIAO-DIEN-1421-D bu cham 640
		skill_toggle.add_theme_font_size_override("font_size", 16)
		skill_toggle.pressed.disconnect(_on_skill_button_pressed.bind(skill_toggle))
		skill_toggle.pressed.connect(func():
			skills_collapsed = not skills_collapsed
			_layout_portrait_table_skills()
		)
		skill_button_stack.set_anchors_preset(Control.PRESET_TOP_RIGHT)
		skill_button_stack.offset_right = 0
		skill_button_stack.offset_left = -150

func _portrait_table_art(item_name: String) -> Texture2D:
	var card := CardResource.new()
	card.card_name = item_name.get_slice(" + ", 0)
	var path := card.get_artwork_path()
	return load(path) as Texture2D if not path.is_empty() and ResourceLoader.exists(path) else null

func _refresh_portrait_table_equipment() -> void:
	var labels := {"weapon":weapon_label, "armor":armor_label, "treasure":treasure_label,
		"defensive_mount":defensive_mount_label, "offensive_mount":offensive_mount_label}
	for key in labels:
		var label: Label = labels[key]
		var slot: PanelContainer = label.get_parent().get_parent()
		var icon: TextureRect = equipment_images[key]
		var item := str(equipped_item_names.get(key, ""))
		slot.visible = not item.is_empty()
		if item.is_empty():
			continue
		match key:
			"defensive_mount": label.text = "+1"
			"offensive_mount": label.text = "−3" if _has_default_offensive_mount() else "−1"
			_:
				label.text = {
					"Kiếm Thuận Thiên": "Thuận Thiên",
					"Khiên Mây Bện": "Khiên Mây",
					"Nỏ Thần Kim Quy": "Nỏ Thần",
					"Trống Đồng Đông Sơn": "Trống Đồng",
				}.get(item, _shorten_equipment_name(item))
		if str(icon.get_meta("item", "")) != item:
			icon.set_meta("item", item)
			icon.texture = _portrait_table_art(item)
		icon.visible = icon.texture != null
		slot.tooltip_text = item
		var font := label.get_theme_font("font")
		var font_size := label.get_theme_font_size("font_size")
		label.custom_minimum_size.x = minf(118.0, ceilf(font.get_string_size(label.text, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x))  # FIX1091
	mount_row.visible = defensive_mount_slot.visible or offensive_mount_slot.visible
	weapon_slot.get_parent().visible = not equipped_item_names.is_empty()

func _layout_portrait_table_skills() -> void:
	var count := 0
	for button in skill_buttons:
		var active := bool(button.get_meta("skill_available", false))
		button.visible = active and not skills_collapsed
		if active:
			count += 1
	skill_toggle.text = "Kỹ năng" if skills_collapsed else "Thu nhỏ"
	skill_button_stack.visible = count > 0
	var height := skill_button_stack.get_combined_minimum_size().y
	skill_button_stack.size = Vector2(150, height)
	skill_button_stack.position = Vector2(size.x - skill_button_stack.size.x, -height - 5.0)
	# DD101: chip trong khung: ghe minh duoi banner ten (54..74), ghe khac
	# tren huy hieu linh (-52..-32); khong de ten/huy hieu ghe ke o cot phai.
	if is_self_player:
		turn_timer_badge.offset_top = 54.0
		turn_timer_badge.offset_bottom = 74.0
	else:
		turn_timer_badge.offset_top = -52.0
		turn_timer_badge.offset_bottom = -32.0

func _update_delayed_tricks_position() -> void:
	if portrait_table_layout:
		_update_bottom_info_visibility()
		return
	if delayed_tricks_container:
		delayed_tricks_container.reset_size()
		var cont_w = max(84.0, delayed_tricks_container.size.x)
		var target_y = -28.0  # DD101: chip gio da vao trong khung, trich hoan giu -28
		if compact_table_layout:
			target_y = 40.0
		delayed_tricks_container.position = Vector2((size.x - cont_w) * 0.5, target_y)

func _normalize_delayed_trick_type(raw_type: String) -> String:
	var norm = raw_type.to_lower().strip_edges()
	if "dai_hong_thuy" in norm or "dai hong thuy" in norm or "đại hồng thủy" in norm or "lightning" in norm or "sam" in norm or "sấm" in norm or norm == "19" or norm == "8":
		return "dai_hong_thuy"
	elif "supply" in norm or "luong" in norm or "lương" in norm or norm == "12":
		return "cat_luong"
	elif "acedia" in norm or "tram" in norm or "trầm" in norm or "indulgence" in norm or norm == "13":
		return "tram_ao"
	elif "bai coc" in norm or "bãi cọc" in norm or "bachdang" in norm or norm == "22":
		return "bai_coc"
	return norm

func _delayed_trick_name(key: String) -> String:
	return {
		"dai_hong_thuy": "Đại Hồng Thủy",
		"cat_luong": "Cắt Đường Lương",
		"tram_ao": "Trầm Ảo Sa Bẫy",
		"bai_coc": "Bãi Cọc Bạch Đằng"
	}.get(key, key)

func set_delayed_trick(trick_type: String, active: bool) -> void:
	var key = _normalize_delayed_trick_type(trick_type)

	if not delayed_tricks_container:
		if compact_table_layout:
			var grid := GridContainer.new()
			grid.columns = 2
			grid.add_theme_constant_override("h_separation", 4)
			grid.add_theme_constant_override("v_separation", 2)
			delayed_tricks_container = grid
		else:
			var row := HBoxContainer.new()
			row.alignment = BoxContainer.ALIGNMENT_CENTER
			delayed_tricks_container = row
		delayed_tricks_container.name = "DelayedTricksContainer"
		delayed_tricks_container.add_theme_constant_override("separation", 4)
		delayed_tricks_container.mouse_filter = Control.MOUSE_FILTER_IGNORE
		delayed_tricks_container.z_index = 25
		if portrait_table_layout:
			bottom_info_panel.get_child(0).add_child(delayed_tricks_container)
			bottom_info_panel.get_child(0).move_child(delayed_tricks_container, 0)
		else:
			add_child(delayed_tricks_container)

	if active:
		if not active_delayed_tricks.has(key):
			var badge = PanelContainer.new()
			badge.mouse_filter = Control.MOUSE_FILTER_STOP
			var style = StyleBoxFlat.new()
			style.corner_radius_top_left = 6
			style.corner_radius_top_right = 6
			style.corner_radius_bottom_right = 6
			style.corner_radius_bottom_left = 6
			style.border_width_left = 1
			style.border_width_top = 1
			style.border_width_right = 1
			style.border_width_bottom = 1
			style.shadow_size = 4

			var lbl = Label.new()
			lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
			lbl.add_theme_font_size_override("font_size", 15)

			badge.custom_minimum_size = Vector2(102, 28)
			if key == "dai_hong_thuy":
				badge.custom_minimum_size = Vector2(134, 28)
				style.bg_color = Color(0.12, 0.15, 0.38, 0.95)
				style.border_color = Color(0.4, 0.8, 1.0, 1.0)
				style.shadow_color = Color(0.2, 0.6, 1.0, 0.6)
				lbl.text = "🌊 ĐẠI HỒNG THỦY"
				lbl.add_theme_color_override("font_color", Color(0.65, 0.95, 1.0, 1.0))
			elif key == "cat_luong":
				style.bg_color = Color(0.35, 0.20, 0.05, 0.95)
				style.border_color = Color(1.0, 0.85, 0.3, 1.0)
				style.shadow_color = Color(0.8, 0.5, 0.1, 0.6)
				lbl.text = "🌾 CẮT LƯƠNG"
				lbl.add_theme_color_override("font_color", Color(1.0, 0.9, 0.3, 1.0))
			elif key == "tram_ao":
				style.bg_color = Color(0.20, 0.08, 0.28, 0.95)
				style.border_color = Color(0.95, 0.35, 0.75, 1.0)
				style.shadow_color = Color(0.8, 0.2, 0.6, 0.6)
				lbl.text = "🕸️ TRẦM ẢO"
				lbl.add_theme_color_override("font_color", Color(1.0, 0.65, 0.85, 1.0))
			elif key == "bai_coc":
				style.bg_color = Color(0.12, 0.28, 0.24, 0.95)
				style.border_color = Color(0.35, 0.9, 0.75, 1.0)
				style.shadow_color = Color(0.15, 0.65, 0.5, 0.6)
				lbl.text = "🪵 BÃI CỌC BẠCH ĐẰNG"
				lbl.add_theme_color_override("font_color", Color(0.65, 1.0, 0.85, 1.0))
			else:
				style.bg_color = Color(0.2, 0.2, 0.2, 0.95)
				style.border_color = Color(0.7, 0.7, 0.7, 1.0)
				lbl.text = trick_type

			if compact_table_layout:
				badge.custom_minimum_size.x = 102.0
				badge.tooltip_text = lbl.text
				lbl.text = {"dai_hong_thuy":"🌊 Hồng Thủy", "cat_luong":"🌾 Cắt Lương", "tram_ao":"🕸 Trầm Ảo", "bai_coc":"🪵 Bãi Cọc"}.get(key, lbl.text)
			badge.add_theme_stylebox_override("panel", style)
			badge.add_child(lbl)
			if portrait_table_layout:
				lbl.hide()
				var icon := TextureRect.new()
				icon.texture = _portrait_table_art(_delayed_trick_name(key))
				icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
				icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
				icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
				icon.custom_minimum_size = Vector2(22, 22)
				badge.custom_minimum_size = Vector2(26, 26)
				badge.tooltip_text = _delayed_trick_name(key)
				badge.add_child(icon)
			badge.gui_input.connect(func(event: InputEvent):
				if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
					_show_delayed_trick_hint(key)
					get_viewport().set_input_as_handled()
				elif event is InputEventScreenTouch and event.pressed:
					_show_delayed_trick_hint(key)
					get_viewport().set_input_as_handled()
			)
			delayed_tricks_container.add_child(badge)
			active_delayed_tricks[key] = badge

			# GridContainer owns each row's position; animate opacity there so
			# the second row cannot be pulled over the first by the entrance tween.
			badge.pivot_offset = Vector2(42, 11)
			var tw = create_tween()
			tw.set_parallel(true)
			if compact_table_layout or portrait_table_layout:
				badge.modulate.a = 0.0
				tw.tween_property(badge, "modulate:a", 1.0, 0.28)
			else:
				badge.position.y += 28.0
				tw.tween_property(badge, "position:y", 0.0, 0.28).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			tw.tween_property(badge, "scale", Vector2(1.12, 1.12), 0.12).set_trans(Tween.TRANS_BACK)
			tw.chain().tween_property(badge, "scale", Vector2.ONE, 0.12)
	else:
		if active_delayed_tricks.has(key):
			var badge = active_delayed_tricks[key]
			if is_instance_valid(badge):
				badge.hide()
				badge.queue_free()
			active_delayed_tricks.erase(key)

	_update_delayed_tricks_position()

func _style_equip_slot(slot: PanelContainer, border_col: Color, bg_col: Color) -> void:
	if not is_instance_valid(slot):
		return
	var style := StyleBoxFlat.new()
	style.bg_color = bg_col
	style.border_width_left = 1
	style.border_width_top = 1
	style.border_width_right = 1
	style.border_width_bottom = 1
	style.border_color = border_col
	style.corner_radius_top_left = 4
	style.corner_radius_top_right = 4
	style.corner_radius_bottom_right = 4
	style.corner_radius_bottom_left = 4
	style.content_margin_left = 4
	style.content_margin_right = 4
	style.content_margin_top = 1
	style.content_margin_bottom = 1
	slot.add_theme_stylebox_override("panel", style)

func _init_equipment_slots() -> void:
	var equip_container = weapon_slot.get_parent() if is_instance_valid(weapon_slot) else null
	if equip_container:
		equip_container.z_index = 20
		equip_container.move_child(weapon_slot, 0)
		equip_container.move_child(armor_slot, 1)
		equip_container.move_child(defensive_mount_slot.get_parent(), 2)
		equip_container.move_child(treasure_slot, 3)

	_style_equip_slot(weapon_slot, Color(0.95, 0.40, 0.30, 0.90), Color(0.14, 0.04, 0.05, 0.88))
	_style_equip_slot(armor_slot, Color(0.35, 0.72, 0.95, 0.90), Color(0.04, 0.11, 0.20, 0.88))
	_style_equip_slot(defensive_mount_slot, Color(0.30, 0.85, 0.50, 0.90), Color(0.04, 0.16, 0.09, 0.88))
	_style_equip_slot(offensive_mount_slot, Color(0.95, 0.75, 0.25, 0.90), Color(0.18, 0.13, 0.04, 0.88))
	_style_equip_slot(treasure_slot, Color(0.95, 0.85, 0.35, 0.92), Color(0.18, 0.14, 0.04, 0.88))
	_bind_equipment_hint(weapon_slot, "weapon")
	_bind_equipment_hint(armor_slot, "armor")
	_bind_equipment_hint(defensive_mount_slot, "defensive_mount")
	_bind_equipment_hint(offensive_mount_slot, "offensive_mount")
	_bind_equipment_hint(treasure_slot, "treasure")

	if is_instance_valid(weapon_slot):
		weapon_slot.visible = (equipped_items.get("weapon", "") != "")
		if is_instance_valid(weapon_label):
			weapon_label.add_theme_font_size_override("font_size", 14)
			weapon_label.text = ""
			weapon_label.modulate.a = 1.0
	if is_instance_valid(armor_slot):
		armor_slot.visible = (equipped_items.get("armor", "") != "")
		if is_instance_valid(armor_label):
			armor_label.add_theme_font_size_override("font_size", 14)
			armor_label.text = ""
			armor_label.modulate.a = 1.0
	if is_instance_valid(defensive_mount_slot):
		defensive_mount_slot.visible = defensive_mount_equipped
		if is_instance_valid(defensive_mount_label):
			defensive_mount_label.add_theme_font_size_override("font_size", 14)
			defensive_mount_label.text = ""
			defensive_mount_label.modulate.a = 1.0
	if is_instance_valid(offensive_mount_slot):
		offensive_mount_slot.visible = offensive_mount_equipped
		if is_instance_valid(offensive_mount_label):
			offensive_mount_label.add_theme_font_size_override("font_size", 14)
			offensive_mount_label.text = ""
			offensive_mount_label.modulate.a = 1.0
	if is_instance_valid(treasure_slot):
		treasure_slot.visible = (equipped_items.get("treasure", "") != "")
		if is_instance_valid(treasure_label):
			treasure_label.add_theme_font_size_override("font_size", 14)
			treasure_label.text = ""
			treasure_label.modulate.a = 1.0
	_refresh_mount_slots_visibility()

func _bind_equipment_hint(slot: Control, slot_key: String) -> void:
	if not is_instance_valid(slot):
		return
	slot.mouse_filter = Control.MOUSE_FILTER_STOP
	slot.gui_input.connect(func(event: InputEvent):
		if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
			_show_equipment_hint(slot_key)
			get_viewport().set_input_as_handled()
		elif event is InputEventScreenTouch and event.pressed:
			_show_equipment_hint(slot_key)
			get_viewport().set_input_as_handled()
	)

func _equipment_description(item_name: String) -> String:
	var clean_name := item_name.strip_edges()
	if clean_name.is_empty():
		return ""
	if " + " in clean_name:
		var descriptions := PackedStringArray()
		for part in clean_name.split(" + ", false):
			descriptions.append("%s: %s" % [part, _equipment_description(part)])
		return "\n\n".join(descriptions)
	for card in CardDatabase.create_deck_80():
		if str(card.get("name", "")) == clean_name:
			return str(card.get("description", card.get("desc", "")))
	for card in CardDatabase.create_deck_150():
		if str(card.get("name", "")) == clean_name:
			return str(card.get("description", card.get("desc", "")))
	var lower_name := clean_name.to_lower()
	if "ngựa trắng" in lower_name:
		return "Ngựa (-): Khoảng cách từ bạn đến người khác giảm 1."
	if "voi chiến" in lower_name:
		return "Ngựa (+): Khoảng cách từ người khác đến bạn tăng 1."
	return "Chưa có mô tả cho trang bị này."

func _show_delayed_trick_hint(trick_key: String) -> void:
	_show_item_hint(_delayed_trick_name(_normalize_delayed_trick_type(trick_key)))

func _show_item_hint(item_name: String) -> void:
	var clean_name := item_name.strip_edges()
	if clean_name.is_empty():
		if is_instance_valid(equipment_hint_panel):
			equipment_hint_panel.visible = false
		return
	var description := _equipment_description(clean_name)
	if not is_instance_valid(equipment_hint_panel):
		_build_equipment_hint()
	var display_description := description if portrait_table_layout else description.left(140).strip_edges() + ("…" if description.length() > 140 else "")
	equipment_hint_title.text = _wrap_equipment_hint_text(clean_name, 22)
	equipment_hint_desc.text = _wrap_equipment_hint_text(display_description, 30)
	get_tree().call_group("equipment_hints", "hide")
	equipment_hint_panel.visible = false
	equipment_hint_panel.custom_minimum_size = Vector2.ZERO
	equipment_hint_panel.size = Vector2.ZERO
	var desired_size := equipment_hint_panel.get_combined_minimum_size()
	var max_width := minf(230.0, maxf(120.0, get_viewport_rect().size.x - 16.0))
	if desired_size.x > max_width:
		desired_size.x = max_width
	equipment_hint_panel.custom_minimum_size = Vector2(desired_size.x, desired_size.y)
	equipment_hint_panel.size = desired_size
	equipment_hint_panel.visible = true
	_position_equipment_hint()
	equipment_hint_timer.start(clampf(3.2 + description.length() / 100.0, 3.2, 7.0))

func _show_equipment_hint(slot_key: String) -> void:
	var item_name := str(equipped_item_names.get(slot_key, "")).strip_edges()
	_show_item_hint(item_name)

func _wrap_equipment_hint_text(text: String, max_chars: int) -> String:
	var wrapped := PackedStringArray()
	for paragraph in text.split("\n", false):
		var line := ""
		for word in paragraph.split(" ", false):
			var candidate := word if line.is_empty() else "%s %s" % [line, word]
			if not line.is_empty() and candidate.length() > max_chars:
				wrapped.append(line)
				line = word
			else:
				line = candidate
		if not line.is_empty():
			wrapped.append(line)
	return "\n".join(wrapped)

func _position_equipment_hint() -> void:
	var viewport_size := get_viewport_rect().size
	var hint_size := equipment_hint_panel.size
	var anchor := get_global_transform_with_canvas() * Vector2(size.x * 0.5, size.y * 0.48)
	var hint_pos := anchor + Vector2(-hint_size.x * 0.5, -hint_size.y - 8.0)
	if hint_pos.y < 8.0:
		hint_pos.y = anchor.y + 8.0
	hint_pos.x = clampf(hint_pos.x, 8.0, maxf(8.0, viewport_size.x - hint_size.x - 8.0))
	hint_pos.y = clampf(hint_pos.y, 8.0, maxf(8.0, viewport_size.y - hint_size.y - 8.0))
	equipment_hint_panel.global_position = hint_pos

func _build_equipment_hint() -> void:
	equipment_hint_panel = PanelContainer.new()
	equipment_hint_panel.name = "EquipmentHint"
	equipment_hint_panel.set_as_top_level(true)
	equipment_hint_panel.set_anchors_preset(Control.PRESET_TOP_LEFT)
	equipment_hint_panel.custom_minimum_size = Vector2.ZERO
	equipment_hint_panel.clip_contents = true
	equipment_hint_panel.mouse_filter = Control.MOUSE_FILTER_STOP
	equipment_hint_panel.z_as_relative = false
	equipment_hint_panel.z_index = 220
	equipment_hint_panel.visible = false
	var panel_style := StyleBoxFlat.new()
	panel_style.bg_color = Color("#191207f7")
	panel_style.border_color = Color("#e3ad3d")
	panel_style.set_border_width_all(2)
	panel_style.set_corner_radius_all(9)
	panel_style.shadow_color = Color("#000000b8")
	panel_style.shadow_size = 8
	panel_style.anti_aliasing = true
	equipment_hint_panel.add_theme_stylebox_override("panel", panel_style)
	add_child(equipment_hint_panel)
	equipment_hint_panel.add_to_group("equipment_hints")
	equipment_hint_panel.resized.connect(_position_equipment_hint)
	equipment_hint_timer = Timer.new()
	equipment_hint_timer.one_shot = true
	equipment_hint_timer.timeout.connect(equipment_hint_panel.hide)
	equipment_hint_panel.add_child(equipment_hint_timer)
	var margin := MarginContainer.new()
	margin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.add_theme_constant_override("margin_left", 6)
	margin.add_theme_constant_override("margin_right", 6)
	margin.add_theme_constant_override("margin_top", 5)
	margin.add_theme_constant_override("margin_bottom", 5)
	equipment_hint_panel.add_child(margin)
	var box := VBoxContainer.new()
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_theme_constant_override("separation", 2)
	margin.add_child(box)
	var accent := ColorRect.new()
	accent.custom_minimum_size = Vector2(0, 2)
	accent.color = Color("#f6d477")
	accent.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_child(accent)
	equipment_hint_title = Label.new()
	equipment_hint_title.add_theme_font_size_override("font_size", 17)
	equipment_hint_title.add_theme_color_override("font_color", Color("#ffe39a"))
	equipment_hint_title.add_theme_color_override("font_outline_color", Color("#6f4712"))
	equipment_hint_title.add_theme_constant_override("outline_size", 3)
	equipment_hint_title.autowrap_mode = TextServer.AUTOWRAP_OFF
	box.add_child(equipment_hint_title)
	equipment_hint_desc = Label.new()
	equipment_hint_desc.add_theme_font_size_override("font_size", 15)
	equipment_hint_desc.add_theme_color_override("font_color", Color("#fff4d5"))
	equipment_hint_desc.autowrap_mode = TextServer.AUTOWRAP_OFF
	box.add_child(equipment_hint_desc)

func _refresh_mount_slots_visibility() -> void:
	var has_defensive := defensive_mount_equipped
	var has_offensive := offensive_mount_equipped or _has_default_offensive_mount()
	if is_instance_valid(defensive_mount_slot):
		defensive_mount_slot.visible = has_defensive
		defensive_mount_slot.modulate.a = 1.0
	if is_instance_valid(offensive_mount_slot):
		offensive_mount_slot.visible = has_offensive
		offensive_mount_slot.modulate.a = 1.0
	var mount_row = defensive_mount_slot.get_parent() if is_instance_valid(defensive_mount_slot) else null
	if mount_row:
		# Ngựa cộng (+) luôn ở nửa trái, Ngựa trừ (-) luôn ở nửa phải.
		mount_row.move_child(defensive_mount_slot, 0)
		mount_row.move_child(mount_divider, 1)
		mount_row.move_child(offensive_mount_slot, 2)
		mount_row.z_index = 2
		mount_row.alignment = BoxContainer.ALIGNMENT_CENTER
		mount_row.visible = has_defensive or has_offensive
		if is_instance_valid(mount_divider):
			mount_divider.visible = has_defensive and has_offensive

func _on_avatar_clicked() -> void:
	clicked.emit()

func _input(event: InputEvent) -> void:
	if is_instance_valid(equipment_hint_panel) and equipment_hint_panel.visible:
		var outside := false
		if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
			outside = not equipment_hint_panel.get_global_rect().has_point(event.position)
		elif event is InputEventScreenTouch and event.pressed:
			outside = not equipment_hint_panel.get_global_rect().has_point(event.position)
		if outside:
			# A second badge tap is still an intentional hint change, even while
			# the previous hint is open; do not let the outside-click dismiss it.
			for trick_key in active_delayed_tricks:
				var open_badge = active_delayed_tricks[trick_key]
				if is_instance_valid(open_badge) and open_badge.visible and open_badge.get_global_rect().has_point(event.position):
					_show_delayed_trick_hint(str(trick_key))
					get_viewport().set_input_as_handled()
					return
			equipment_hint_panel.hide()
			get_viewport().set_input_as_handled()
			return
	# The stack intentionally extends beyond the avatar's rect; reserve that exposed area before Control hit-testing discards it.
	var is_primary_pointer: bool = (event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed) or (event is InputEventScreenTouch and event.pressed)
	if not is_primary_pointer:
		return
	for trick_key in active_delayed_tricks:
		var trick_badge = active_delayed_tricks[trick_key]
		if is_instance_valid(trick_badge) and trick_badge.visible and trick_badge.get_global_rect().has_point(event.position):
			_show_delayed_trick_hint(str(trick_key))
			get_viewport().set_input_as_handled()
			return
	# Điện thoại: một lần chạm sinh cả InputEventScreenTouch lẫn chuột giả lập.
	# Bỏ qua chuột giả lập và khóa nút tới khi nhả tay, nếu không skill bị bật rồi tắt ngay.
	if event is InputEventMouseButton and event.device == InputEvent.DEVICE_ID_EMULATION:
		return
	for button in skill_buttons:
		if is_instance_valid(button) and button.visible and not button.disabled and button.get_global_rect().has_point(event.position):
			if button.has_meta("manual_skill_press_active"):
				if Time.get_ticks_msec() - int(button.get_meta("manual_skill_press_active")) < 2000:
					get_viewport().set_input_as_handled()
					return
				button.remove_meta("manual_skill_press_active")
				button.remove_meta("manual_skill_press_consumed")
			button.set_meta("manual_skill_press_active", Time.get_ticks_msec())
			button.set_meta("manual_skill_press_consumed", true)
			if not button.has_meta("manual_skill_guard_connected"):
				button.set_meta("manual_skill_guard_connected", true)
				var guarded := button
				button.button_up.connect(func() -> void:
					# Xóa khóa sau khi tín hiệu pressed của lần nhả này đã xử lý xong.
					guarded.remove_meta.call_deferred("manual_skill_press_active"))
			button.remove_meta("manual_skill_press_consumed")
			_on_skill_button_pressed(button)
			button.set_meta("manual_skill_press_consumed", true)
			get_viewport().set_input_as_handled()
			return

func set_skill(skill_title: String) -> void:
	set_skill_buttons([{"id": "primary", "text": skill_title}])

func set_skill_buttons(button_specs: Array) -> void:
	var visible_count = 0
	for spec_index in range(button_specs.size()):
		var spec = button_specs[spec_index]
		if not (spec is Dictionary):
			continue
		var title = str(spec.get("text", spec.get("title", ""))).strip_edges()
		if title.is_empty():
			continue
		var button = _get_or_create_skill_button(visible_count)
		button.text = title
		button.tooltip_text = str(spec.get("description", title))
		button.set_meta("skill_key", str(spec.get("id", "skill_%d" % visible_count)))
		button.visible = true
		button.set_meta("skill_available", true)
		button.disabled = bool(spec.get("disabled", false))
		button.mouse_filter = Control.MOUSE_FILTER_STOP
		button.custom_minimum_size = Vector2(124, maxf(60.0, touch_min_units)) # GIAM-GIAO-DIEN-CUM-B + bu cham 640
		UIScaleManager.scale_node_font(button, 15)
		_set_skill_button_style(button, bool(spec.get("selected", false)))
		visible_count += 1

	for button_index in range(visible_count, skill_buttons.size()):
		var button = skill_buttons[button_index]
		if is_instance_valid(button):
			button.visible = false
			button.set_meta("skill_available", false)
			button.disabled = true

	if is_instance_valid(skill_toggle):
		_layout_portrait_table_skills()
	elif is_instance_valid(skill_button_stack):
		skill_button_stack.mouse_filter = Control.MOUSE_FILTER_STOP
		skill_button_stack.z_as_relative = false
		skill_button_stack.z_index = 100
		skill_button_stack.offset_left = -150.0
		skill_button_stack.offset_right = -4.0
		skill_button_stack.move_to_front()
		skill_button_stack.visible = visible_count > 0
		var stack_height = max(22.0, float(visible_count * 22 + max(0, visible_count - 1) * 2))
		skill_button_stack.custom_minimum_size = Vector2(150.0, stack_height if visible_count > 0 else 0.0)
		skill_button_stack.offset_top = -stack_height * 0.5
		skill_button_stack.offset_bottom = stack_height * 0.5
		skill_button_stack.size = Vector2(150.0, stack_height if visible_count > 0 else 0.0)
		skill_button_stack.position.y = size.y * 0.5 - stack_height * 0.5
		skill_button_stack.queue_sort()
	if visible_count > 0 and ("ĐIỂM TRỐNG" in skill_buttons[0].text or "HỔ PHÙ" in skill_buttons[0].text):
		set_treasure_skill_selected(false)

func set_treasure_skill_selected(selected: bool) -> void:
	for button in skill_buttons:
		if not is_instance_valid(button) or not button.visible or not str(button.get_meta("skill_key", "")) in ["treasure_drum", "treasure_ho_phu"]:
			continue
		_set_skill_button_style(button, selected)

func set_skill_button_selected(skill_key: String, selected: bool) -> void:
	for button in skill_buttons:
		if is_instance_valid(button) and button.visible and str(button.get_meta("skill_key", "")) == skill_key:
			_set_skill_button_style(button, selected)

func _set_skill_button_style(button: Button, selected: bool) -> void:
	var background = Color("#d9a441") if selected else Color("#0e2a20e6")
	var border = Color("#ffedb9") if selected else Color("#c9a65c")
	var style = StyleBoxFlat.new()
	style.bg_color = background
	style.set_border_width_all(1)
	style.border_color = border
	style.set_corner_radius_all(8)
	style.content_margin_left = 5.0
	style.content_margin_right = 5.0
	style.content_margin_top = 2.0
	style.content_margin_bottom = 2.0
	style.shadow_color = Color(0.85, 0.64, 0.25, 0.45) if selected else Color(0, 0, 0, 0.45)
	style.shadow_size = 8
	style.shadow_offset = Vector2(0, 2)
	var hover := style.duplicate() as StyleBoxFlat
	hover.bg_color = Color("#eabd5f") if selected else Color("#1c4634")
	hover.border_color = Color("#ffedb9")
	var pressed := style.duplicate() as StyleBoxFlat
	pressed.bg_color = Color("#b9852f") if selected else Color("#081a13")
	button.add_theme_stylebox_override("normal", style)
	button.add_theme_stylebox_override("hover", hover)
	button.add_theme_stylebox_override("pressed", pressed)
	button.add_theme_stylebox_override("disabled", style)
	button.add_theme_color_override("font_color", Color("#14291c") if selected else Color("#ffedb9"))
	button.add_theme_color_override("font_hover_color", Color("#14291c") if selected else Color("#fff6d8"))
	button.mouse_default_cursor_shape = CURSOR_POINTING_HAND
	if not button.has_meta("skill_motion"):
		button.set_meta("skill_motion", true)
		button.mouse_entered.connect(func() -> void:
			if not button.disabled:
				button.pivot_offset = button.size * 0.5
				create_tween().tween_property(button, "scale", Vector2(1.05, 1.05), 0.12).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT))
		button.mouse_exited.connect(func() -> void:
			create_tween().tween_property(button, "scale", Vector2.ONE, 0.12))
		button.button_down.connect(func() -> void:
			button.pivot_offset = button.size * 0.5
			button.scale = Vector2(0.95, 0.95))
		button.button_up.connect(func() -> void:
			create_tween().tween_property(button, "scale", Vector2.ONE, 0.16).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT))

func _get_or_create_skill_button(button_index: int) -> Button:
	if button_index < skill_buttons.size() and is_instance_valid(skill_buttons[button_index]):
		return skill_buttons[button_index]
	var button = Button.new()
	button.custom_minimum_size = Vector2(124, 60) # GIAM-GIAO-DIEN-CUM-B-20261228
	button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UIScaleManager.scale_node_font(button, 15)
	button.add_theme_color_override("font_color", Color(1.0, 0.95, 0.7, 1.0))
	button.add_theme_stylebox_override("normal", skill_btn.get_theme_stylebox("normal"))
	button.add_theme_stylebox_override("hover", skill_btn.get_theme_stylebox("hover"))
	button.add_theme_stylebox_override("pressed", skill_btn.get_theme_stylebox("pressed"))
	button.pressed.connect(_on_skill_button_pressed.bind(button))
	skill_button_stack.add_child(button)
	skill_buttons.append(button)
	return button

func _on_skill_button_pressed(pressed_button: Button) -> void:
	# Lần nhấn đã xử lý ở _input (chạm/chuột thật): tín hiệu pressed lúc nhả tay
	# là cùng một lần ấn, không được kích hoạt lần hai dù giữ lâu bao nhiêu.
	if is_instance_valid(pressed_button) and pressed_button.has_meta("manual_skill_press_active") and pressed_button.has_meta("manual_skill_press_consumed"):
		pressed_button.remove_meta("manual_skill_press_consumed")
		return
	var skill_key = str(pressed_button.get_meta("skill_key", "primary")) if is_instance_valid(pressed_button) else "primary"
	skill_button_clicked.emit(skill_key)
	skill_clicked.emit()

func set_target_hint(available: bool, selected := false) -> void:
	target_marker.visible = available and not is_defeated
	target_marker.self_modulate = Color("#ffdf83") if selected else Color.WHITE
	target_marker.scale = Vector2.ONE * (1.12 if selected else 1.0)

func set_target_highlight(active: bool) -> void:
	if is_instance_valid(target_border):
		target_border.visible = active
		if active:
			var tw = target_border.create_tween().set_loops(4)
			tw.tween_property(target_border, "border_color", Color(1, 1, 0.5, 1), 0.2)
			tw.tween_property(target_border, "border_color", Color(1, 0.7, 0.1, 1), 0.2)

func _format_equip_str(icon: String, suit_rank: String, item_name: String) -> String:
	var name = item_name.strip_edges()
	if name.is_empty():
		return ""
	var display_name := _shorten_equipment_name(name)
	var rank = suit_rank.strip_edges()
	var formatted := "%s %s %s" % [icon, rank, display_name] if not rank.is_empty() else "%s %s" % [icon, display_name]
	return formatted

func _shorten_equipment_name(item_name: String) -> String:
	var name := item_name.strip_edges()
	var abbreviations := {
		"Súng Thần Công Hồ Triều": "S.úng TCHT",
		"Trống Đồng Đông Sơn": "Trống Đồng ĐS",
		"Thuyền Bạch Đằng": "Thuyền BĐ",
		"Voi Chiến Đại Việt": "Voi Chiến ĐV",
		"Ngựa Trắng Thuần Nông": "Ngựa Trắng TN",
		"Kiếm Thuận Thiên": "Kiếm TT",
		"Song Cung Mường Nhạ": "Song Cung MN",
		"Nỏ Thần Kim Quy": "Nỏ Thần KQ",
		"Trường Đao Nam Sơn": "Trường Đao NS",
		"Thương Ngâu Lãng Bạc": "Thương NL B",
		"Thủy Kích Bạch Đằng": "Thủy Kích BĐ",
		"Liêm Đao Đống Đa": "Liêm Đao ĐĐ",
		"Đoản Đao Lam Sơn": "Đoản Đao LS",
		"Giáp Đồng Sơn Vi": "Giáp ĐSNC",
		"Giáp Đồng Sơn Ngự Chúng": "Giáp ĐSNC",
		"Khiên Mây Bện": "Khiên MB",
		"Áo Bào Hoàng Tộc": "Áo Bào HT",
		"Giáp Tây Sơn": "Giáp TS",
		"Hổ Phù Trần Triều": "Hổ Phù TT"
	}
	return str(abbreviations.get(name, name))

func _refresh_mount_labels() -> void:
	if portrait_table_layout:
		_refresh_portrait_table_equipment()
		return
	var defensive_modifier := 1 if defensive_mount_equipped else 0
	var has_default_offensive := _has_default_offensive_mount()
	var offensive_modifier := -2 if has_default_offensive else 0
	if offensive_mount_equipped:
		offensive_modifier -= 1
	if is_instance_valid(defensive_mount_label):
		defensive_mount_label.text = ("🐘 " + _format_mount_modifier(defensive_modifier, defensive_mount_suit_rank)) if defensive_mount_equipped else ""
		defensive_mount_label.modulate.a = 1.0 if defensive_mount_equipped else 0.45
	if is_instance_valid(offensive_mount_label):
		offensive_mount_label.text = ("🐎 " + _format_mount_modifier(offensive_modifier, offensive_mount_suit_rank)) if (offensive_mount_equipped or has_default_offensive) else ""
		offensive_mount_label.modulate.a = 1.0 if (offensive_mount_equipped or has_default_offensive) else 0.45
	if is_instance_valid(mount_divider):
		mount_divider.visible = defensive_mount_equipped and (offensive_mount_equipped or has_default_offensive)
	if is_instance_valid(mount_row):
		mount_row.visible = true
		mount_row.z_index = 50

func _has_default_offensive_mount() -> bool:
	return general_id.to_lower() in ["dao_han", "2", "hero_2"]

func _format_mount_modifier(modifier: int, suit_rank: String) -> String:
	if modifier == 0:
		return ""
	var sign := "+" if modifier > 0 else ""
	var rank := suit_rank.strip_edges()
	if rank.length() > 1:
		var suit := rank.substr(0, 1)
		var card_rank := rank.substr(1).strip_edges()
		return "%s%d %s%s" % [sign, modifier, card_rank, suit]
	return "%s%d" % [sign, modifier]

func set_equipment(slot_type: String, item_name: String, suit_rank: String = "") -> void:
	var key = ""
	var s_lower = slot_type.to_lower().strip_edges()
	match s_lower:
		"weapon", "vu_khi":
			key = "weapon"
			if is_instance_valid(weapon_slot):
				weapon_slot.visible = (item_name != "")
				if is_instance_valid(weapon_label):
					if item_name != "":
						weapon_label.text = _format_equip_str("🗡️", suit_rank, item_name)
						weapon_label.modulate.a = 1.0
					else:
						weapon_label.text = ""
						weapon_label.modulate.a = 0.45
		"armor", "giap":
			key = "armor"
			if is_instance_valid(armor_slot):
				armor_slot.visible = (item_name != "")
				if is_instance_valid(armor_label):
					if item_name != "":
						armor_label.text = _format_equip_str("🛡️", suit_rank, item_name)
						armor_label.modulate.a = 1.0
					else:
						armor_label.text = ""
						armor_label.modulate.a = 0.45
		"defensive_mount", "mount_defense", "ngua_thu", "mount", "def_horse", "defensive_horse", "horse_def":
			key = "defensive_mount"
			defensive_mount_equipped = not item_name.is_empty()
			defensive_mount_suit_rank = suit_rank if not item_name.is_empty() else ""
		"offensive_mount", "mount_offense", "ngua_cong", "off_horse", "offensive_horse", "horse_off":
			key = "offensive_mount"
			offensive_mount_equipped = not item_name.is_empty()
			offensive_mount_suit_rank = suit_rank if not item_name.is_empty() else ""
		"treasure", "bao_vat":
			key = "treasure"
			if is_instance_valid(treasure_slot):
				treasure_slot.visible = (item_name != "")
				if is_instance_valid(treasure_label):
					if item_name != "":
						treasure_label.text = _format_equip_str("👑", suit_rank, item_name)
						treasure_label.modulate.a = 1.0
					else:
						treasure_label.text = ""
						treasure_label.modulate.a = 0.45
		"horse":
			if "voi" in item_name.to_lower() or "+1" in item_name:
				set_equipment("def_horse", item_name, suit_rank)
			else:
				set_equipment("off_horse", item_name, suit_rank)
			return

	if key != "":
		var val = ""
		if item_name != "":
			var sr = suit_rank.strip_edges()
			var iname = item_name.strip_edges()
			val = ("%s %s" % [sr, iname]) if sr != "" else iname
		if item_name.strip_edges().is_empty():
			equipped_item_names.erase(key)
		else:
			equipped_item_names[key] = item_name.strip_edges()
		equipped_items[key] = val
		if compact_table_layout:
			for label in [weapon_label, armor_label, treasure_label]:
				if is_instance_valid(label):
					label.tooltip_text = label.text
		if key == "defensive_mount":
			equipped_items["def_horse"] = val
		elif key == "offensive_mount":
			equipped_items["off_horse"] = val
		if portrait_table_layout:
			_refresh_portrait_table_equipment()
		elif key in ["defensive_mount", "offensive_mount"]:
			_refresh_mount_labels()
			_refresh_mount_slots_visibility()

func has_armor() -> bool:
	return equipped_items.get("armor", "") != ""

func get_armor_name() -> String:
	return equipped_items.get("armor", "")

func play_damage_effect(damage_element: String = "NORMAL") -> void:
	if damage_element == "LIGHTNING":
		damage_element = "WATER"
	last_damage_effect_time = float(Time.get_ticks_msec())
	if AudioManager.reduced_motion:
		return

	# 1. Rung lắc chấn động mạnh trên Frame nội bộ
	var frame_node = get_node_or_null("Frame")
	if frame_node and is_instance_valid(frame_node):
		if frame_shake_tween and frame_shake_tween.is_valid():
			frame_shake_tween.kill()
		frame_node.position = frame_rest_position
		frame_shake_tween = create_tween()
		frame_shake_tween.tween_property(frame_node, "position", frame_rest_position + Vector2(-12, 7), 0.04)
		frame_shake_tween.tween_property(frame_node, "position", frame_rest_position + Vector2(11, -8), 0.04)
		frame_shake_tween.tween_property(frame_node, "position", frame_rest_position + Vector2(-8, 5), 0.04)
		frame_shake_tween.tween_property(frame_node, "position", frame_rest_position + Vector2(5, -3), 0.04)
		frame_shake_tween.tween_property(frame_node, "position", frame_rest_position, 0.04)
		frame_shake_tween.tween_callback(func(): frame_shake_tween = null)

	# 2. Chớp đỏ rực / thuộc tính trên chân dung tướng
	var flash_color = Color(3.2, 0.3, 0.3, 1.0)
	if damage_element == "FIRE":
		flash_color = Color(3.5, 1.4, 0.2, 1.0)
	elif damage_element == "WATER":
		flash_color = Color(0.25, 1.7, 3.5, 1.0)

	if portrait_rect and is_instance_valid(portrait_rect):
		var tw = create_tween()
		tw.tween_property(portrait_rect, "modulate", flash_color, 0.06)
		tw.tween_property(portrait_rect, "modulate", Color.WHITE, 0.28)

	# 3. Vết chém kiếm rạch ngang thẻ tướng (Slash VFX)
	_spawn_slash_cut_vfx(damage_element)

func play_heal_effect() -> void:
	if AudioManager.reduced_motion:
		return
	# 1. Hào quang ngọc bích / xanh lá tỏa sáng êm dịu trên chân dung tướng
	var heal_color = Color(0.4, 2.8, 1.2, 1.0)
	if portrait_rect and is_instance_valid(portrait_rect):
		var tw = create_tween()
		tw.tween_property(portrait_rect, "modulate", heal_color, 0.08)
		tw.tween_property(portrait_rect, "modulate", Color.WHITE, 0.45).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

	# 2. Vòng sáng hồi phục tỏa ra viền tướng
	_spawn_heal_aura_vfx()

func play_armor_effect(armor_name: String, success: bool = true, charges_left: int = -1) -> void:
	var color = Color(0.45, 0.85, 1.0, 1.0)
	var title = "GIÁP ĐỒNG SƠN NGỰ CHÚNG\nVÔ HIỆU HÓA ĐÒN ĐÁNH!"
	var fill = Color(0.08, 0.28, 0.48, 0.90)
	var border = Color(0.55, 0.9, 1.0, 1.0)
	var icon_path = "res://assets/ui/cards/card_armor_giap_dong.png"

	if "Khiên Mây" in armor_name:
		if success:
			color = Color(0.4, 0.95, 0.65, 1.0)
			title = "KHIÊN MÂY BỆN\nHÓA GIẢI ĐÒN!"
			fill = Color(0.08, 0.38, 0.22, 0.90)
			border = Color(0.5, 1.0, 0.7, 1.0)
		else:
			color = Color(0.95, 0.35, 0.35, 1.0)
			title = "KHIÊN MÂY BỆN\nPHÁN XÉT THẤT BẠI!"
			fill = Color(0.42, 0.08, 0.12, 0.90)
			border = Color(0.95, 0.4, 0.45, 1.0)
		icon_path = "res://assets/ui/cards/card_armor_khien_may.png"
	elif "Áo Bào" in armor_name:
		color = Color(1.0, 0.82, 0.3, 1.0)
		title = "ÁO BÀO HOÀNG TỘC\nCHẶN SÁT THƯƠNG!" if charges_left != 0 else "ÁO BÀO HOÀNG TỘC\nĐÃ KIỆT LỰC!"
		fill = Color(0.4, 0.18, 0.45, 0.90)
		border = Color(1.0, 0.82, 0.35, 1.0)
		icon_path = "res://assets/ui/cards/card_armor_ao_bao.png"

	if not ResourceLoader.exists(icon_path):
		icon_path = "res://assets/ui/icon_armor.png"

	if success:
		var am = get_node_or_null("/root/AudioManager")
		if am and am.has_method("play_parry"):
			am.play_parry()

	# Root VFX container over this avatar - render above all seat containers
	var fx = Control.new()
	fx.set_anchors_preset(PRESET_FULL_RECT)
	fx.mouse_filter = MOUSE_FILTER_IGNORE
	fx.z_as_relative = false
	fx.z_index = 180
	add_child(fx)

	# Full avatar aura glow
	var aura = Panel.new()
	aura.set_anchors_preset(PRESET_FULL_RECT)
	aura.mouse_filter = MOUSE_FILTER_IGNORE
	var aura_style = StyleBoxFlat.new()
	aura_style.bg_color = Color(fill.r, fill.g, fill.b, 0.3)
	aura_style.border_width_left = 4
	aura_style.border_width_top = 4
	aura_style.border_width_right = 4
	aura_style.border_width_bottom = 4
	aura_style.border_color = border
	aura_style.corner_radius_top_left = 10
	aura_style.corner_radius_top_right = 10
	aura_style.corner_radius_bottom_right = 10
	aura_style.corner_radius_bottom_left = 10
	aura_style.shadow_color = Color(color.r, color.g, color.b, 0.8)
	aura_style.shadow_size = 20
	aura.add_theme_stylebox_override("panel", aura_style)
	fx.add_child(aura)

	# Shield Root positioned at center
	var avatar_center = size * 0.5
	if avatar_center == Vector2.ZERO:
		avatar_center = Vector2(87, 119)

	var shield_root = Control.new()
	shield_root.position = avatar_center
	shield_root.scale = Vector2(0.2, 0.2)
	shield_root.modulate.a = 0.0
	shield_root.mouse_filter = MOUSE_FILTER_IGNORE
	fx.add_child(shield_root)

	# Shockwave circular barrier
	var shockwave = Panel.new()
	shockwave.custom_minimum_size = Vector2(160, 160)
	shockwave.size = Vector2(160, 160)
	shockwave.position = -Vector2(80, 80)
	shockwave.mouse_filter = MOUSE_FILTER_IGNORE
	var sw_style = StyleBoxFlat.new()
	sw_style.bg_color = Color(color.r, color.g, color.b, 0.16)
	sw_style.border_width_left = 5
	sw_style.border_width_top = 5
	sw_style.border_width_right = 5
	sw_style.border_width_bottom = 5
	sw_style.border_color = border
	sw_style.corner_radius_top_left = 80
	sw_style.corner_radius_top_right = 80
	sw_style.corner_radius_bottom_right = 80
	sw_style.corner_radius_bottom_left = 80
	sw_style.shadow_color = Color(color.r, color.g, color.b, 0.9)
	sw_style.shadow_size = 25
	shockwave.add_theme_stylebox_override("panel", sw_style)
	shield_root.add_child(shockwave)

	# Flying Armor Badge / Card
	var shield_card = Panel.new()
	var card_w = 90.0
	var card_h = 124.0
	shield_card.custom_minimum_size = Vector2(card_w, card_h)
	shield_card.size = Vector2(card_w, card_h)
	shield_card.position = Vector2(-card_w * 0.5, -card_h * 0.5 - 14.0)
	shield_card.mouse_filter = MOUSE_FILTER_IGNORE
	var card_style = StyleBoxFlat.new()
	card_style.bg_color = fill
	card_style.border_width_left = 4
	card_style.border_width_top = 4
	card_style.border_width_right = 4
	card_style.border_width_bottom = 4
	card_style.border_color = border
	card_style.corner_radius_top_left = 10
	card_style.corner_radius_top_right = 10
	card_style.corner_radius_bottom_right = 10
	card_style.corner_radius_bottom_left = 10
	card_style.shadow_color = Color(color.r, color.g, color.b, 0.95)
	card_style.shadow_size = 22
	shield_card.add_theme_stylebox_override("panel", card_style)
	shield_root.add_child(shield_card)

	# Armor Card Texture
	if ResourceLoader.exists(icon_path):
		var tex_rect = TextureRect.new()
		tex_rect.texture = load(icon_path)
		tex_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tex_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tex_rect.set_anchors_preset(PRESET_FULL_RECT)
		tex_rect.offset_left = 6
		tex_rect.offset_top = 6
		tex_rect.offset_right = -6
		tex_rect.offset_bottom = -6
		tex_rect.mouse_filter = MOUSE_FILTER_IGNORE
		shield_card.add_child(tex_rect)

	# Deflection banner label
	var label = Label.new()
	label.custom_minimum_size = Vector2(190, 44)
	label.size = Vector2(190, 44)
	label.position = Vector2(-95, 52)
	label.mouse_filter = MOUSE_FILTER_IGNORE
	label.text = title
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.add_theme_font_size_override("font_size", 15)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_outline_color", Color(0.02, 0.03, 0.06, 0.98))
	label.add_theme_constant_override("outline_size", 6)
	shield_root.add_child(label)

	# Parry sparks
	var sparks_container = Control.new()
	sparks_container.mouse_filter = MOUSE_FILTER_IGNORE
	shield_root.add_child(sparks_container)

	# Animation sequence
	var tw = create_tween()

	if success:
		# Rapid pop forward with back-ease (flying armor slams into position)
		tw.parallel().tween_property(shield_root, "scale", Vector2(1.22, 1.22), 0.13).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tw.parallel().tween_property(shield_root, "modulate:a", 1.0, 0.08)
		tw.parallel().tween_property(aura, "scale", Vector2(1.08, 1.08), 0.14).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

		# Deflection impact: shockwave expands and fades
		tw.parallel().tween_property(shockwave, "scale", Vector2(2.1, 2.1), 0.32).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.parallel().tween_property(shockwave, "modulate:a", 0.0, 0.32).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

		# Shield bright flash upon absorbing hit
		tw.parallel().tween_property(shield_card, "modulate", Color(1.8, 1.8, 1.8, 1.0), 0.07)
		tw.chain().tween_property(shield_card, "modulate", Color.WHITE, 0.12)
		tw.parallel().tween_property(shield_root, "scale", Vector2(1.05, 1.05), 0.12).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

		# Spawn flying deflection spark particles
		for i in range(6):
			var spark = ColorRect.new()
			spark.custom_minimum_size = Vector2(5, 5)
			spark.size = Vector2(5, 5)
			spark.color = border
			spark.position = Vector2.ZERO
			spark.mouse_filter = MOUSE_FILTER_IGNORE
			sparks_container.add_child(spark)
			var angle = (float(i) / 6.0) * TAU + randf_range(-0.3, 0.3)
			var dist = randf_range(40.0, 70.0)
			var target_pos = Vector2(cos(angle), sin(angle)) * dist
			tw.parallel().tween_property(spark, "position", target_pos, 0.28).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			tw.parallel().tween_property(spark, "scale", Vector2.ZERO, 0.28).set_delay(0.08)

		# The final charge has to remain visible before the equipped armor disappears.
		tw.chain().tween_interval(1.35 if ("Áo Bào" in armor_name and charges_left == 0) else 0.85)

		# Smooth floating exit
		tw.chain().tween_property(shield_root, "position:y", avatar_center.y - 22.0, 0.32).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.parallel().tween_property(fx, "modulate:a", 0.0, 0.32).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tw.chain().tween_callback(fx.queue_free)
	else:
		# Judgement failed: pop up, then shatter and fade down.
		tw.parallel().tween_property(shield_root, "scale", Vector2(1.0, 1.0), 0.12).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		tw.parallel().tween_property(shield_root, "modulate:a", 1.0, 0.08)
		# Chỉ làm hiệu ứng vỡ và rơi; phán xét thất bại không rung màn hình.
		tw.chain().tween_property(shield_root, "position:y", avatar_center.y + 25.0, 0.3).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		tw.parallel().tween_property(fx, "modulate:a", 0.0, 0.3)
		tw.chain().tween_callback(fx.queue_free)

func _spawn_heal_aura_vfx() -> void:
	var panel = Panel.new()
	panel.set_anchors_preset(PRESET_FULL_RECT)
	panel.mouse_filter = MOUSE_FILTER_IGNORE
	var style = StyleBoxFlat.new()
	style.bg_color = Color(0.2, 0.9, 0.5, 0.25)
	style.border_width_left = 3
	style.border_width_top = 3
	style.border_width_right = 3
	style.border_width_bottom = 3
	style.border_color = Color(0.4, 1.0, 0.7, 0.9)
	style.corner_radius_top_left = 8
	style.corner_radius_top_right = 8
	style.corner_radius_bottom_right = 8
	style.corner_radius_bottom_left = 8
	panel.add_theme_stylebox_override("panel", style)
	panel.modulate = Color(1.0, 1.0, 1.0, 0.0)
	panel.z_index = 45
	add_child(panel)

	var tw = create_tween()
	tw.tween_property(panel, "modulate:a", 0.9, 0.1)
	tw.tween_property(panel, "modulate:a", 0.0, 0.5).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.chain().tween_callback(panel.queue_free)

func _spawn_slash_cut_vfx(damage_element: String = "NORMAL") -> void:
	if damage_element == "LIGHTNING":
		damage_element = "WATER"
	var slash_overlay = Control.new()
	slash_overlay.set_anchors_preset(PRESET_FULL_RECT)
	slash_overlay.mouse_filter = MOUSE_FILTER_IGNORE
	slash_overlay.z_index = 45
	add_child(slash_overlay)

	var slash_color = Color(1.0, 0.2, 0.2, 0.95)
	var core_color = Color(1.0, 0.95, 0.85, 1.0)
	if damage_element == "FIRE":
		slash_color = Color(1.0, 0.5, 0.1, 0.95)
	elif damage_element == "WATER":
		slash_color = Color(0.15, 0.7, 1.0, 0.95)

	# Lớp viền phát sáng của nhát chém
	var outer_slash = Line2D.new()
	outer_slash.width = 16.0
	outer_slash.default_color = slash_color
	outer_slash.begin_cap_mode = Line2D.LINE_CAP_ROUND
	outer_slash.end_cap_mode = Line2D.LINE_CAP_ROUND

	# Lớp lõi sắc bén sáng rực
	var blade_core = Line2D.new()
	blade_core.width = 5.0
	blade_core.default_color = core_color
	blade_core.begin_cap_mode = Line2D.LINE_CAP_ROUND
	blade_core.end_cap_mode = Line2D.LINE_CAP_ROUND

	var p_start = Vector2(size.x * 0.88, size.y * 0.15)
	var p_end = Vector2(size.x * 0.12, size.y * 0.85)

	outer_slash.add_point(p_start)
	outer_slash.add_point(p_start)
	blade_core.add_point(p_start)
	blade_core.add_point(p_start)

	slash_overlay.add_child(outer_slash)
	slash_overlay.add_child(blade_core)

	# Vệt chém vung ngang trong 0.06s
	var slice_tw = create_tween().set_parallel(true)
	slice_tw.tween_method(func(pt: Vector2):
		if is_instance_valid(outer_slash) and outer_slash.get_point_count() >= 2:
			outer_slash.set_point_position(1, pt)
		if is_instance_valid(blade_core) and blade_core.get_point_count() >= 2:
			blade_core.set_point_position(1, pt)
	, p_start, p_end, 0.06).set_trans(Tween.TRANS_EXPO).set_ease(Tween.EASE_OUT)

	# Đốm tóe máu/lửa văng ra từ giữa vết chém
	var p_mid = (p_start + p_end) * 0.5
	for i in range(4):
		var spark = ColorRect.new()
		spark.custom_minimum_size = Vector2(4, 4)
		spark.color = slash_color
		spark.position = p_mid
		slash_overlay.add_child(spark)
		var spark_target = p_mid + Vector2(randf_range(-35.0, 35.0), randf_range(-35.0, 35.0))
		slice_tw.tween_property(spark, "position", spark_target, 0.25).set_trans(Tween.TRANS_QUAD)
		slice_tw.tween_property(spark, "scale", Vector2.ZERO, 0.25).set_delay(0.05)

	# Tản rộng và tan biến mượt mà
	slice_tw.chain().tween_property(slash_overlay, "modulate:a", 0.0, 0.24).set_trans(Tween.TRANS_QUAD)
	slice_tw.parallel().tween_property(outer_slash, "width", 24.0, 0.24)
	slice_tw.chain().tween_callback(slash_overlay.queue_free)

func spawn_damage_number(amount: int, damage_element: String = "NORMAL") -> void:
	if damage_element == "LIGHTNING":
		damage_element = "WATER"
	var lbl = Label.new()
	var elem_symbol = "🩸"
	var text_color = Color(1.0, 0.2, 0.2, 1.0)
	if damage_element == "FIRE":
		elem_symbol = "🔥"
		text_color = Color(1.0, 0.45, 0.1, 1.0)
	elif damage_element == "WATER":
		elem_symbol = "🌊"
		text_color = Color(0.2, 0.75, 1.0, 1.0)

	lbl.text = "-%d MÁU %s" % [amount, elem_symbol]
	lbl.add_theme_font_size_override("font_size", 30)
	lbl.add_theme_color_override("font_color", text_color)
	lbl.add_theme_constant_override("outline_size", 6)
	lbl.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.95))
	lbl.add_theme_constant_override("shadow_offset_x", 2)
	lbl.add_theme_constant_override("shadow_offset_y", 2)
	lbl.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.8))

	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.custom_minimum_size = Vector2(size.x, 36)
	lbl.position = Vector2(0, size.y * 0.42)
	lbl.pivot_offset = Vector2(size.x * 0.5, 18)
	lbl.z_index = 60
	add_child(lbl)
	if AudioManager.reduced_motion:
		_fade_stationary_number(lbl)
		return
	lbl.scale = Vector2(1.7, 1.7)
	var tw = create_tween()
	tw.tween_property(lbl, "scale", Vector2(1.0, 1.0), 0.12).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(lbl, "position:y", lbl.position.y - 10.0, 0.12)
	tw.tween_property(lbl, "position:y", lbl.position.y - 60.0, 0.65).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(lbl, "modulate:a", 0.0, 0.65).set_delay(0.15)
	tw.chain().tween_callback(lbl.queue_free)

func spawn_heal_number(amount: int) -> void:
	var lbl = Label.new()
	lbl.text = "+%d MÁU 💚" % amount
	lbl.add_theme_font_size_override("font_size", 28)
	lbl.add_theme_color_override("font_color", Color(0.25, 1.0, 0.4, 1.0))
	lbl.add_theme_constant_override("outline_size", 5)
	lbl.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 0.95))

	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.custom_minimum_size = Vector2(size.x, 36)
	lbl.position = Vector2(0, size.y * 0.42)
	lbl.pivot_offset = Vector2(size.x * 0.5, 18)
	lbl.z_index = 60
	add_child(lbl)
	if AudioManager.reduced_motion:
		_fade_stationary_number(lbl)
		return
	lbl.scale = Vector2(1.5, 1.5)
	var tw = create_tween()
	tw.tween_property(lbl, "scale", Vector2(1.0, 1.0), 0.12).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_property(lbl, "position:y", lbl.position.y - 50.0, 0.65).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(lbl, "modulate:a", 0.0, 0.65).set_delay(0.15)
	tw.chain().tween_callback(lbl.queue_free)

func _fade_stationary_number(label: Label) -> void:
	var fade := label.create_tween()
	fade.tween_interval(0.7)
	fade.tween_property(label, "modulate:a", 0.0, 0.15)
	fade.tween_callback(label.queue_free)

var skill_banner_queue: Array[Dictionary] = []
var skill_banner: Label

func show_skill_banner(skill_name: String, duration: float = 2.0, play_voice: bool = false) -> void:
	if play_voice:
		var hero_key := general_id.to_lower().trim_prefix("hero_")
		var hero_id := current_hero_num_id if current_hero_num_id > 0 else (hero_key.to_int() if hero_key.is_valid_int() else HeroDatabase.get_hero_id_by_avatar_path(hero_key))
		AudioManager.play_hero_battle_quote(hero_id, "skill", skill_name)
		AudioManager.play_skill()
	skill_banner_queue.append({"name": skill_name, "duration": duration})
	if not is_instance_valid(skill_banner):
		_display_next_skill_banner()

func _remove_skill_banner() -> void:
	if is_instance_valid(skill_banner):
		remove_child(skill_banner)
		skill_banner.queue_free()
		skill_banner = null

func _display_next_skill_banner() -> void:
	_remove_skill_banner()
	if skill_banner_queue.is_empty():
		return
	var banner_data: Dictionary = skill_banner_queue.pop_front()
	var skill_name := str(banner_data.get("name", "KỸ NĂNG"))
	var duration := float(banner_data.get("duration", 2.0))
	var label := Label.new()
	skill_banner = label
	label.name = "SkillActivationBanner"
	label.text = skill_name
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.position = Vector2(26.0, 33.0 if is_defeated else size.y * 0.52)
	label.size = Vector2(size.x - 29.0, 28.0 if is_defeated else 36.0)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.modulate.a = 0.0
	label.z_index = 72 if is_defeated else 55
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.add_theme_font_size_override("font_size", 18)
	label.add_theme_color_override("font_color", Color("#e1fff5"))
	var strip := StyleBoxFlat.new()
	strip.bg_color = Color("#132a29ea")
	strip.border_color = Color("#8abcb1")
	strip.border_width_bottom = 1
	label.add_theme_stylebox_override("normal", strip)
	label.add_theme_color_override("font_outline_color", Color(0.01, 0.08, 0.12, 1.0))
	label.add_theme_constant_override("outline_size", 2)
	add_child(label)
	var tween := label.create_tween()
	tween.tween_property(label, "modulate:a", 1.0, 0.12)
	tween.tween_interval(max(0.0, duration - 0.42))
	tween.tween_property(label, "modulate:a", 0.0, 0.3)
	tween.tween_callback(_display_next_skill_banner)

func setup_general(p_id: String, p_name: String, p_faction: String = "Trần", p_hp: int = 4, p_max_hp: int = 4, p_role: String = "", p_seat: int = 0, p_player_name: String = "", p_is_self: bool = false, p_is_ally: bool = false, p_skin_id: String = "default", p_hero_num_id: int = 0) -> void:
	general_id = p_id
	current_skin_id = p_skin_id.strip_edges() if not p_skin_id.strip_edges().is_empty() else "default"
	current_hero_num_id = p_hero_num_id
	_refresh_mount_labels()
	if is_instance_valid(name_label):
		name_label.text = p_name
		# HINH-BO-VUONG-TRIEU-COMPACT-20261229: co chu do font that, bo ellipsis.
		name_label.clip_text = false
		name_label.text_overrun_behavior = TextServer.OVERRUN_NO_TRIMMING
		var name_font := name_label.get_theme_font("font")
		var name_avail := 108.0 if portrait_table_layout else 118.0
		var name_chosen := 11
		for nfs in range(18, 10, -1):
			if name_font.get_string_size(p_name, HORIZONTAL_ALIGNMENT_LEFT, -1, nfs).x <= name_avail:
				name_chosen = nfs
				break
		name_label.add_theme_font_size_override("font_size", name_chosen)
		# Trong Vương Triều, dấu ? nằm sát mép trái của avatar. Căn phải tên
		# để ký hiệu không che mất phần đầu tên tướng.
		name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT if p_role in ["?", "VUA", "Trung Thần", "Phản Tặc", "Nội Gián"] else HORIZONTAL_ALIGNMENT_LEFT
	var faction_color := Color.WHITE
	match p_faction:
		"Hồng Bàng": faction_color = Color(0.15, 0.85, 0.55, 1.0)
		"Thăng Long": faction_color = Color(0.15, 0.75, 0.95, 1.0)
		"Đông A": faction_color = Color(0.95, 0.45, 0.2, 1.0)
		"Đại Nam": faction_color = Color(0.95, 0.4, 0.65, 1.0)
	var faction_background := Color(faction_color.r * 0.32, faction_color.g * 0.32, faction_color.b * 0.32, 0.96)
	var rail_style := health_rail.get_theme_stylebox("panel") as StyleBoxFlat
	if rail_style:
		rail_style = rail_style.duplicate() as StyleBoxFlat
		rail_style.bg_color = faction_background
		rail_style.border_color = faction_color
		health_rail.add_theme_stylebox_override("panel", rail_style)
	var banner_style := top_banner.get_theme_stylebox("panel") as StyleBoxFlat
	if banner_style:
		banner_style = banner_style.duplicate() as StyleBoxFlat
		banner_style.bg_color = faction_background
		top_banner.add_theme_stylebox_override("panel", banner_style)
	current_hp = p_hp
	max_hp = p_max_hp
	has_initialized_hp = true

	if is_instance_valid(role_badge):
		if p_role != "":
			role_badge.visible = true
			role_badge.text = " %s " % p_role
			if DynastyRoleInfo.NAMES.values().has(p_role):
				role_badge.add_theme_color_override("font_color", DynastyRoleInfo.get_color(p_role))
			elif p_role == "RỒNG" or p_role.contains("RỒNG"):
				role_badge.add_theme_color_override("font_color", Color(0.2, 0.85, 1.0, 1.0))
			elif p_role == "PHƯỢNG" or p_role.contains("PHƯỢNG"):
				role_badge.add_theme_color_override("font_color", Color(1.0, 0.4, 0.25, 1.0))
			elif p_role == "BẠN":
				role_badge.add_theme_color_override("font_color", Color(0.4, 0.95, 0.5, 1.0))
			else:
				role_badge.add_theme_color_override("font_color", Color(1.0, 0.45, 0.45, 1.0))
		else:
			role_badge.visible = false
	if is_instance_valid(seat_label):
		seat_label.text = str(p_seat) if p_seat > 0 else ""
		seat_label.visible = p_seat > 0

	_apply_team_presentation(p_role)

	set_hero_portrait(p_id, current_skin_id, current_hero_num_id)

	update_hp(current_hp, max_hp, true)
	update_hand_count(hand_count)
	if not p_player_name.is_empty():
		set_player_name(p_player_name, p_is_self, p_is_ally)

func set_hero_portrait(p_id: String, p_skin_id: String = "default", p_hero_num_id: int = 0) -> void:
	var clean_id := p_id.strip_edges()
	var clean_skin := p_skin_id.strip_edges()
	if clean_skin.is_empty():
		clean_skin = "default"
	general_id = clean_id
	current_skin_id = clean_skin
	if p_hero_num_id > 0:
		current_hero_num_id = p_hero_num_id

	if not is_instance_valid(portrait_rect):
		return

	var hdb := get_node_or_null("/root/HeroDatabase")
	var resolved_hid := p_hero_num_id if p_hero_num_id > 0 else current_hero_num_id
	if resolved_hid <= 0 and hdb and not clean_id.is_empty() and hdb.has_method("get_hero_id_by_avatar_path"):
		resolved_hid = int(hdb.get_hero_id_by_avatar_path(clean_id + ".png"))
	if resolved_hid > 0:
		current_hero_num_id = resolved_hid

	if clean_skin != "default" and resolved_hid > 0 and hdb and hdb.has_method("get_skin_texture"):
		var skin_tex: Texture2D = hdb.get_skin_texture(resolved_hid, clean_skin)
		if skin_tex:
			portrait_rect.texture = skin_tex
			return

	var trans_path = "res://assets/heroes_transparent/" + clean_id + ".png"
	var tex_path = "res://assets/ui/" + clean_id + ".png"
	if ResourceLoader.exists(trans_path):
		portrait_rect.texture = load(trans_path)
	elif ResourceLoader.exists(tex_path):
		portrait_rect.texture = load(tex_path)
	elif hdb and resolved_hid > 0 and hdb.has_method("get_avatar_texture_for_skin"):
		var fallback_tex: Texture2D = hdb.get_avatar_texture_for_skin("", resolved_hid, "default")
		if fallback_tex:
			portrait_rect.texture = fallback_tex

const LOTUS_FULL_TEX = preload("res://assets/ui/lotus_full.png")
const LOTUS_EMPTY_TEX = preload("res://assets/ui/lotus_empty.png")
var boss_health_bar: ProgressBar
var hp_numeric_label: Label = null

func _ensure_hp_numeric_label() -> Label:
	if is_instance_valid(hp_numeric_label):
		return hp_numeric_label
	var pill := PanelContainer.new()
	pill.name = "HPNumericPill"
	pill.z_index = 42
	pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pill.position = Vector2(0, 22)
	pill.custom_minimum_size = Vector2(36, 23)
	pill.size = Vector2(36, 23)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#0a241ae0")
	sb.border_color = Color(0.68, 0.54, 0.24, 0.72)
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(7)
	sb.content_margin_left = 1
	sb.content_margin_right = 1
	pill.add_theme_stylebox_override("panel", sb)
	hp_numeric_label = Label.new()
	hp_numeric_label.name = "HPNumericLabel"
	hp_numeric_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hp_numeric_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	hp_numeric_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hp_numeric_label.add_theme_font_size_override("font_size", 16)
	hp_numeric_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 1))
	hp_numeric_label.add_theme_constant_override("outline_size", 2)
	pill.add_child(hp_numeric_label)
	add_child(pill)
	return hp_numeric_label


# --- Số lính (DD01, sửa DD110 + asset Lễ Bộ DD109, lệnh Bệ hạ 10:55) ---
# Chỗ riêng thường trực CHỈ có icon lính + số lính, KHÔNG kèm chữ
# "Lính tấn công". Chữ đó chỉ hiện trong lúc animation lính bay đánh
# tướng mục tiêu (show_soldier_attack_banner), thay chữ "Thống Soái"
# trước đây hiện như kích hoạt skill. Glyph ♟ tím cũ đã gỡ hẳn.
const SOLDIER_ICON_PATH := "res://assets/ui/icons/icon_linh.png"
var soldier_badge: PanelContainer = null
var soldier_label: Label = null
var soldier_icon_rect: TextureRect = null
var soldier_count: int = -1
var soldier_attack_banner: PanelContainer = null

func _soldier_icon_texture() -> Texture2D:
	if ResourceLoader.exists(SOLDIER_ICON_PATH):
		return load(SOLDIER_ICON_PATH) as Texture2D
	return null

# Bảng "LÍNH TẤN CÔNG ×N" (spec DD109 mục 5: nền #4a0d0a, viền vàng 3,
# bo 14, chữ 24 bold #ffe9a8, icon 42 bên trái) trên tướng tấn công, đúng
# vai trò banner "THỐNG SOÁI" cũ. Chỉ battle gọi trong lúc animation;
# dọn banner skill đang chờ để không hiện song song/hiện muộn.
func show_soldier_attack_banner(duration: float = 2.0, count: int = 0) -> void:
	skill_banner_queue.clear()
	_remove_skill_banner()
	if is_instance_valid(soldier_attack_banner):
		soldier_attack_banner.queue_free()
	var panel := PanelContainer.new()
	soldier_attack_banner = panel
	panel.name = "SoldierAttackBanner"
	panel.z_index = 80
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#4a0d0af2")
	sb.border_color = Color("#f2cd72")
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(14)
	sb.content_margin_left = 8; sb.content_margin_right = 12
	sb.content_margin_top = 4; sb.content_margin_bottom = 4
	panel.add_theme_stylebox_override("panel", sb)
	var row := HBoxContainer.new()
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_theme_constant_override("separation", 6)
	var icon := TextureRect.new()
	icon.name = "SoldierAttackBannerIcon"
	icon.custom_minimum_size = Vector2(42, 42)
	icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	icon.texture = _soldier_icon_texture()
	icon.visible = icon.texture != null
	row.add_child(icon)
	var label := Label.new()
	label.name = "SoldierAttackBannerLabel"
	label.text = "LÍNH TẤN CÔNG ×%d" % maxi(count, 1) if count > 0 else "LÍNH TẤN CÔNG"
	label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	label.add_theme_font_size_override("font_size", 24)
	label.add_theme_color_override("font_color", Color("#ffe9a8"))
	label.add_theme_color_override("font_outline_color", Color.BLACK)
	label.add_theme_constant_override("outline_size", 4)
	row.add_child(label)
	panel.add_child(row)
	add_child(panel)
	panel.reset_size()
	var w := maxf(panel.size.x, 240.0)
	panel.position = Vector2((size.x - w) * 0.5, size.y * 0.50)
	panel.size = Vector2(w, maxf(panel.size.y, 54.0))
	_clamp_soldier_attack_banner(panel)
	panel.modulate.a = 0.0
	var tw := panel.create_tween()
	tw.tween_property(panel, "modulate:a", 1.0, 0.15)
	tw.tween_interval(maxf(duration - 0.45, 0.1))
	tw.tween_property(panel, "modulate:a", 0.0, 0.3)
	tw.tween_callback(panel.queue_free)

# DD141 (CT0002, bac DD136): kep banner "LINH TAN CONG" trong bien man,
# le >= 8px hai phia. Banner la con cua avatar (co scale theo ghe) va
# can giua theo avatar, nen ghe trai nhat/phai nhat tran bien, cat icon
# + goc bo. Do global rect that roi dich local theo scale toan cuc;
# ghe giua giu nguyen vi tri DD110, chi ghe bien bi day vao trong.
# Man hep hon banner + 16px thi thu banner vua man tru 16px.
func _clamp_soldier_attack_banner(panel: PanelContainer) -> void:
	const EDGE_MARGIN := 8.0
	var viewport_w := get_viewport_rect().size.x
	var scale_x := absf(get_global_transform_with_canvas().get_scale().x)
	if scale_x <= 0.001:
		scale_x = 1.0
	var rect := panel.get_global_rect()
	var max_w := maxf(viewport_w - EDGE_MARGIN * 2.0, 1.0)
	if rect.size.x > max_w:
		panel.size.x = max_w / scale_x
		rect = panel.get_global_rect()
	var clamped_x := clampf(rect.position.x, EDGE_MARGIN,
		maxf(EDGE_MARGIN, viewport_w - rect.size.x - EDGE_MARGIN))
	panel.position.x += (clamped_x - rect.position.x) / scale_x

var ao_bao_charges_left: int = -1
var ao_bao_charges_max: int = 100
var hero_stats_tooltip: String = ""

func set_ao_bao_charges(charges: int, max_charges: int = 100) -> void:
	ao_bao_charges_left = maxi(0, charges)
	ao_bao_charges_max = maxi(1, max_charges)
	if is_instance_valid(armor_slot) and "Áo Bào" in str(equipped_items.get("armor", "")):
		armor_slot.tooltip_text = "Áo Bào Hoàng Tộc: còn %d/%d sát thương có thể chặn" % [ao_bao_charges_left, ao_bao_charges_max]
		if is_instance_valid(armor_label):
			armor_label.text = "🛡️ Áo Bào (%d/%d)" % [ao_bao_charges_left, ao_bao_charges_max]

func set_hero_stats_tooltip(stats: Dictionary) -> void:
	if stats.is_empty():
		hero_stats_tooltip = ""
		return
	hero_stats_tooltip = "Máu: %d/%d | Võ: %d | Trí: %d | Chính: %d | Thống: %d | Lính: %d" % [
		int(stats.get("hp", current_hp)),
		int(stats.get("maxHp", max_hp)),
		int(stats.get("voLuc", 70)),
		int(stats.get("triLuc", 50)),
		int(stats.get("chinhTri", 50)),
		int(stats.get("thongSoai", 50)),
		int(stats.get("soldiers", 0))
	]
	if is_instance_valid(soldier_badge):
		soldier_badge.tooltip_text = hero_stats_tooltip

func set_soldiers(count: int) -> void:
	soldier_count = count
	if not is_instance_valid(soldier_badge):
		soldier_badge = PanelContainer.new()
		soldier_badge.name = "SoldierBadge"
		soldier_badge.z_index = 44
		soldier_badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
		# Pill spec DD109: cao 40, rộng 94 (106 khi số 4 chữ số), bo 20,
		# nền #071a14 alpha ~0.92, viền #f2cd72 2px; neo góc dưới-trái.
		soldier_badge.anchor_left = 0.0
		soldier_badge.anchor_top = 1.0
		soldier_badge.anchor_right = 0.0
		soldier_badge.anchor_bottom = 1.0
		soldier_badge.offset_left = 2.0
		soldier_badge.offset_top = -44.0
		soldier_badge.offset_right = 96.0
		soldier_badge.offset_bottom = -4.0
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("#071a14eb")
		sb.border_color = Color("#f2cd72")
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(20)
		sb.content_margin_left = 4; sb.content_margin_right = 6
		sb.content_margin_top = 2; sb.content_margin_bottom = 2
		soldier_badge.add_theme_stylebox_override("panel", sb)
		var row := HBoxContainer.new()
		row.name = "SoldierBadgeRow"
		row.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_theme_constant_override("separation", 2)
		soldier_icon_rect = TextureRect.new()
		soldier_icon_rect.name = "SoldierIcon"
		soldier_icon_rect.custom_minimum_size = Vector2(34, 34)
		soldier_icon_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		soldier_icon_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		soldier_icon_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
		soldier_icon_rect.texture = _soldier_icon_texture()
		soldier_icon_rect.visible = soldier_icon_rect.texture != null
		row.add_child(soldier_icon_rect)
		soldier_label = Label.new()
		soldier_label.name = "SoldierCountLabel"
		soldier_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		soldier_label.custom_minimum_size = Vector2(44, 34)
		soldier_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		soldier_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
		soldier_label.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
		soldier_label.add_theme_font_size_override("font_size", 20)
		soldier_label.add_theme_color_override("font_color", Color("#ffe9a8"))
		soldier_label.add_theme_color_override("font_outline_color", Color.BLACK)
		soldier_label.add_theme_constant_override("outline_size", 3)
		row.add_child(soldier_label)
		soldier_badge.add_child(row)
		add_child(soldier_badge)
	soldier_label.text = "×%d" % maxi(count, 0)
	soldier_badge.offset_right = 108.0 if count >= 1000 else 96.0
	soldier_badge.visible = count >= 0
	# Hết lính ×0 mờ alpha 0.45 (spec DD109); chưa có dữ liệu (-1) thì ẩn.
	soldier_badge.modulate = Color(1, 1, 1, 0.45) if count == 0 else Color.WHITE
	soldier_badge.tooltip_text = hero_stats_tooltip if not hero_stats_tooltip.is_empty() else "Số lính còn lại"

func update_hp(p_hp: int, p_max_hp: int, is_initial: bool = false) -> void:
	var old_hp = current_hp
	# Preserve negative HP in the 400-HP PDF ruleset (healing adds from current negative HP).
	current_hp = mini(p_hp, p_max_hp)
	max_hp = p_max_hp
	var hp_lbl := _ensure_hp_numeric_label()
	hp_lbl.text = ("%d⁄%d" if portrait_table_layout else "%d/%d") % [current_hp, max_hp]
	if current_hp <= 0:
		hp_lbl.add_theme_color_override("font_color", Color(1.0, 0.25, 0.25, 1.0))
	elif current_hp <= 1 or (max_hp > 10 and current_hp * 5 <= max_hp):
		hp_lbl.add_theme_color_override("font_color", Color(1.0, 0.42, 0.42, 1.0))
	elif current_hp * 2 <= max_hp:
		hp_lbl.add_theme_color_override("font_color", Color(1.0, 0.82, 0.35, 1.0))
	else:
		hp_lbl.add_theme_color_override("font_color", Color(0.55, 0.98, 0.68, 1.0))
	# A revived general must immediately leave the near-death pulse, regardless of
	# whether the heal came from a local rescue or a synchronized server update.
	if current_hp > 0 and (near_death_tween or (near_death_halo and near_death_halo.visible)):
		set_near_death(false)
	_refresh_status_summary()

	var is_first = is_initial or (not has_initialized_hp)
	has_initialized_hp = true

	# Hiệu ứng mất máu được phát ở battle_2v2 cùng với thuộc tính sát thương
	# (Thường/Hỏa/Thủy). Không tự suy ra từ HP ở đây, vì HP sync không mang
	# thuộc tính và sẽ làm phát lại hiệu ứng sai màu hoặc phát đè lên hiệu ứng hồi máu.
	if not is_first and current_hp > old_hp:
		play_heal_effect()
		spawn_heal_number(current_hp - old_hp)

	if max_hp > 10:
		if not is_instance_valid(boss_health_bar):
			boss_health_bar = ProgressBar.new()
			boss_health_bar.fill_mode = ProgressBar.FILL_BOTTOM_TO_TOP
			boss_health_bar.show_percentage = false
			boss_health_bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
			var fill := StyleBoxFlat.new()
			fill.bg_color = Color("#df6457")
			fill.set_corner_radius_all(3)
			boss_health_bar.add_theme_stylebox_override("fill",fill)
			var track := StyleBoxFlat.new()
			track.bg_color = Color("#37191c")
			track.set_corner_radius_all(3)
			boss_health_bar.add_theme_stylebox_override("background",track)
			boss_health_bar.z_index = health_rail.z_index + 1
			add_child(boss_health_bar)
			boss_health_bar.anchor_bottom = 1.0
			boss_health_bar.offset_left = 5
			boss_health_bar.offset_right = 13
			boss_health_bar.offset_top = 58
			boss_health_bar.offset_bottom = -5
		boss_health_bar.max_value = max_hp
		boss_health_bar.value = maxi(0, current_hp)
	if is_instance_valid(boss_health_bar): boss_health_bar.visible = max_hp > 10
	if is_instance_valid(lotus_container):
		var lotus_count := (max_hp if max_hp < 6 else 0) if portrait_table_layout else mini(max_hp, 10)
		lotus_container.visible = max_hp < 6 if portrait_table_layout else max_hp <= 10
		while lotus_container.get_child_count() < lotus_count:
			var tr = TextureRect.new()
			tr.custom_minimum_size = Vector2(20, 20)
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
			lotus_container.add_child(tr)

		while lotus_container.get_child_count() > lotus_count:
			var c = lotus_container.get_child(lotus_container.get_child_count() - 1)
			lotus_container.remove_child(c)
			c.queue_free()

		for i in range(lotus_count):
			var tr = lotus_container.get_child(i)
			if is_instance_valid(tr):
				if i < current_hp:
					tr.texture = LOTUS_FULL_TEX
					tr.modulate = Color(1, 1, 1, 1)
				else:
					tr.texture = LOTUS_EMPTY_TEX
					tr.modulate = Color(1, 1, 1, 0.75)

		# Hiệu ứng nổ/vỡ của hoa sen khi mất máu hoặc nở rực khi hồi máu
		if not is_first and old_hp != current_hp and current_hp <= max_hp and current_hp >= 0:
			var anim_idx = clamp(current_hp if current_hp < old_hp else current_hp - 1, 0, max_hp - 1)
			if anim_idx < lotus_container.get_child_count():
				var anim_tr = lotus_container.get_child(anim_idx)
				if is_instance_valid(anim_tr):
					var tw = create_tween()
					if current_hp < old_hp:
						anim_tr.modulate = Color(3.0, 0.3, 0.3, 1.0)
						tw.tween_property(anim_tr, "scale", Vector2(1.65, 1.65), 0.12).set_trans(Tween.TRANS_BACK)
						tw.tween_property(anim_tr, "scale", Vector2(1.0, 1.0), 0.18)
						tw.parallel().tween_property(anim_tr, "modulate", Color(1, 1, 1, 0.75), 0.25)
					else:
						anim_tr.modulate = Color(0.4, 2.5, 0.8, 1.0)
						tw.tween_property(anim_tr, "scale", Vector2(1.5, 1.5), 0.12).set_trans(Tween.TRANS_BACK)
						tw.tween_property(anim_tr, "scale", Vector2(1.0, 1.0), 0.18)
						tw.parallel().tween_property(anim_tr, "modulate", Color(1, 1, 1, 1.0), 0.25)

func update_hand_count(count: int) -> void:
	hand_count = count
	if is_instance_valid(hand_count_label):
		hand_count_label.text = str(hand_count) if portrait_table_layout else "🎴 %d" % hand_count

func update_an_tich_count(count: int) -> void:
	an_tich_count = max(0, count)
	if is_instance_valid(an_tich_count_label):
		an_tich_count_label.text = "%d Ẩn" % an_tich_count
		an_tich_count_label.get_parent().visible = an_tich_count > 0

func _on_mouse_entered() -> void:
	# DD101: duong nao chua goi set_table_rest_scale thi chup ti le hien tai
	# lam ti le nghi truoc khi phong, khong bao gio nhay ve 1,0/1,04 tuyet doi.
	if table_rest_scale == Vector2.ONE and scale.x < 0.99:
		table_rest_scale = scale
	pivot_offset = Vector2(83, 115)
	position = pivot_offset * (table_rest_scale - Vector2.ONE)
	if _dd101_hover_tween and _dd101_hover_tween.is_valid():
		_dd101_hover_tween.kill()
	_dd101_hover_tween = create_tween()
	_dd101_hover_tween.tween_property(self, "scale", table_rest_scale * 1.04, 0.12).set_trans(Tween.TRANS_SINE)

func _on_mouse_exited() -> void:
	if _dd101_hover_tween and _dd101_hover_tween.is_valid():
		_dd101_hover_tween.kill()
	_dd101_hover_tween = create_tween()
	_dd101_hover_tween.tween_property(self, "scale", table_rest_scale, 0.12).set_trans(Tween.TRANS_SINE)
