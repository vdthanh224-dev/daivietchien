class_name CardUI
extends Control

signal card_clicked(card_ui: Control)
signal card_selected_state_changed(card_ui: Control, is_selected: bool)
signal card_drag_started(card_ui: Control, global_pos: Vector2)
signal card_drag_moved(card_ui: Control, global_pos: Vector2)
signal card_drag_released(card_ui: Control, global_pos: Vector2)
signal card_drag_canceled(card_ui: Control)
signal card_hold_inspect(card_ui: Control, active: bool)

const CardResourceScript = preload("res://scripts/resources/card_resource.gd")
const CardDatabaseScript = preload("res://scripts/resources/card_database.gd")

@export var card_data: Resource

@onready var panel: Panel = $Panel
@onready var suit_rank_lbl: Label = $Panel/Margin/VBox/SubHeader/SuitRankLabel
@onready var cat_lbl: Label = $Panel/Margin/VBox/SubHeader/CategoryLabel
@onready var name_lbl: Label = $Panel/Margin/VBox/NameBanner/NameLabel
@onready var artwork_rect: TextureRect = $Panel/Margin/VBox/Artwork
@onready var border: ReferenceRect = $Panel/Border
@onready var glow_border: ReferenceRect = $Panel/GlowBorder
@onready var click_button: Button = $ClickButton

var is_selected: bool = false
var lift_on_interaction := true
var is_hovered: bool = false
var original_y: float = 0.0
var tween: Tween
var card_name: String = ""
var equipped_badge: Label = null
var _press_active: bool = false
var _press_start_global: Vector2 = Vector2.ZERO
var _is_dragging_card: bool = false
var _is_hold_inspecting: bool = false
var _hold_token: int = 0
var _suppress_next_press: bool = false

func _ready() -> void:
	if click_button:
		click_button.pressed.connect(_on_card_button_pressed)
		click_button.mouse_entered.connect(_on_card_mouse_entered)
		click_button.mouse_exited.connect(_on_card_mouse_exited)
		click_button.gui_input.connect(_on_click_button_gui_input)

	if card_data:
		update_card(card_data)

func setup_card_data(id: String, p_name: String, rank_val: Variant, suit_str: String, cat: int, desc: String, sub_type_val: int = -1, allow_override: bool = false) -> void:
	# The card ID is authoritative. Network payloads can contain stale names or
	# categories after a card was migrated; resolve known IDs through the local
	# canonical catalog before rendering or inferring anything from the name.
	var canonical_id := CardDatabaseScript.canonical_id(id) if CardDatabaseScript else id
	if not allow_override and (canonical_id.begins_with("D80_") or canonical_id.begins_with("D150_")) and CardDatabaseScript:
		var canonical = CardDatabaseScript.get_card(id)
		if canonical != null and CardDatabaseScript.canonical_id(str(canonical.id)) == canonical_id:
			p_name = canonical.card_name
			rank_val = canonical.rank
			suit_str = canonical.suit
			cat = int(canonical.category)
			desc = canonical.description
			sub_type_val = int(canonical.sub_type)
	card_name = p_name
	var res = CardResourceScript.new()
	res.id = id
	res.card_name = p_name
	res.suit = suit_str
	var r_str = str(rank_val).to_upper()
	match r_str:
		"A": res.rank = 0
		"J", "Q": res.rank = 8
		"K": res.rank = 9
		"10": res.rank = 7
		"11", "12": res.rank = 8
		"13": res.rank = 9
		_: res.rank = clampi(r_str.to_int(), 0, 9)
	res.category = cat
	if sub_type_val >= 0:
		res.sub_type = sub_type_val as CardResourceScript.CardSubType
	else:
		res.sub_type = _infer_sub_type_from_name(p_name)
		if cat == 0:
			res.category = _infer_category_from_name(p_name)
	res.description = desc
	res.set_meta("custom_override", allow_override)
	update_card(res)

static func _infer_sub_type_from_name(p_name: String) -> int:
	var n = p_name.to_lower()
	if "hỏa" in n and "trảm" in n: return CardResourceScript.CardSubType.TRAM_HOA
	if ("thủy" in n or "thuy" in n) and ("trảm" in n or "tram" in n): return CardResourceScript.CardSubType.TRAM_THUY
	if "trảm" in n: return CardResourceScript.CardSubType.TRAM
	if "đỡ" in n: return CardResourceScript.CardSubType.DO
	if "bánh chưng" in n: return CardResourceScript.CardSubType.BANH_CHUNG
	if "rượu" in n: return CardResourceScript.CardSubType.HU_RUOU
	if "khiên mây" in n or "áo bào" in n or "giáp đồng" in n or "giáp tây" in n: return CardResourceScript.CardSubType.AO_GIAP
	if "thuận thiên" in n or "song cung" in n or "nỏ thần" in n or "trường đao" in n or "thương ngâu" in n or "súng thần công" in n or "hỏa mai" in n or "thủy kích" in n or "liêm đao" in n or "đoản đao" in n: return CardResourceScript.CardSubType.VU_KHI
	if "ngựa trắng" in n: return CardResourceScript.CardSubType.NGUA_CONG
	if "voi chiến" in n: return CardResourceScript.CardSubType.NGUA_THU
	if "trống đồng" in n or "hổ phù" in n or "bảo vật" in n: return CardResourceScript.CardSubType.BRONZE_DRUM
	if "diệu kế" in n: return CardResourceScript.CardSubType.DIEU_KE
	if "vườn không" in n: return CardResourceScript.CardSubType.VUON_KHONG
	if "đột kích" in n: return CardResourceScript.CardSubType.DOT_KICH
	if "dụng binh" in n: return CardResourceScript.CardSubType.DUNG_BINH
	if "huyết chiến" in n or "quyết đấu" in n or "thách đấu" in n: return CardResourceScript.CardSubType.HUYET_CHIEN
	if "xích" in n or "tỏa" in n: return CardResourceScript.CardSubType.XICH_TAM_TOA
	if "mở kho" in n: return CardResourceScript.CardSubType.MO_KHO_CUU_TE
	if "giặc tới" in n: return CardResourceScript.CardSubType.GIAC_TOI
	if "mưa tên" in n or "vạn tiễn" in n: return CardResourceScript.CardSubType.MUA_TEN
	if "đại hồng thủy" in n: return CardResourceScript.CardSubType.DAI_HONG_THUY
	if "cắt lương" in n: return CardResourceScript.CardSubType.CAT_LUONG
	if "trầm ảo" in n: return CardResourceScript.CardSubType.TRAM_AO
	if "bãi cọc" in n: return CardResourceScript.CardSubType.BAI_COC_BACH_DANG
	if "thủy triều" in n: return CardResourceScript.CardSubType.THUY_TRIEU_RUT
	if "mượn gươm" in n: return CardResourceScript.CardSubType.MUON_GUOM_DIET_DICH
	if "mở yến tiệc" in n: return CardResourceScript.CardSubType.MO_YEN_TIEC
	if "hịch tướng sĩ" in n: return CardResourceScript.CardSubType.HICH_TUONG_SI
	if "khổ nhục" in n: return CardResourceScript.CardSubType.KHO_NHUC_KE
	if "tẩu vi" in n: return CardResourceScript.CardSubType.TAU_VI_THUONG_SACH
	if "phủ để" in n: return CardResourceScript.CardSubType.PHU_DE_TRUU_TAN
	return CardResourceScript.CardSubType.TRAM

static func _infer_category_from_name(p_name: String) -> int:
	var n = p_name.to_lower()
	if "khiên mây" in n or "áo bào" in n or "giáp đồng" in n or "giáp tây" in n or "thuận thiên" in n or "song cung" in n or "nỏ thần" in n or "trường đao" in n or "thương ngâu" in n or "súng thần công" in n or "hỏa mai" in n or "thủy kích" in n or "liêm đao" in n or "đoản đao" in n or "ngựa trắng" in n or "voi chiến" in n or "thuyền bạch" in n or "trống đồng" in n or "hổ phù" in n or "bảo vật" in n:
		return CardResourceScript.CardCategory.TRANG_BI
	if "đại hồng thủy" in n or "cắt lương" in n or "trầm ảo" in n or "bãi cọc" in n:
		return CardResourceScript.CardCategory.TRI_HOAN
	if "diệu kế" in n or "vườn không" in n or "đột kích" in n or "dụng binh" in n or "huyết chiến" in n or "quyết đấu" in n or "thách đấu" in n or "xích" in n or "mở kho" in n or "giặc tới" in n or "mưa tên" in n or "vạn tiễn" in n or "thủy triều" in n or "mượn gươm" in n or "mở yến tiệc" in n or "hịch tướng sĩ" in n or "khổ nhục" in n or "tẩu vi" in n or "phủ để" in n:
		return CardResourceScript.CardCategory.CAM_NANG
	return CardResourceScript.CardCategory.CO_BAN

func update_card(data: Resource) -> void:
	card_data = data
	card_name = data.card_name
	# Keep the hover tooltip aligned with the canonical local card description.
	if not str(data.id).is_empty() and not (data.has_meta("custom_override") and bool(data.get_meta("custom_override"))):
		var database_card = CardDatabaseScript.get_card(str(data.id))
		if database_card != null and not str(database_card.description).is_empty():
			data.description = database_card.description
	if not is_inside_tree():
		return

	var rank_str = data.get_rank_string()
	var suit_name: String = data.get_suit_name()
	var badge: String = {"Đỏ": "●", "Trắng": "□", "Vàng": "△", "Đen": "◆"}.get(suit_name, "")
	suit_rank_lbl.text = ("%s %s" % [badge, rank_str]).strip_edges()
	suit_rank_lbl.custom_minimum_size = Vector2(24, 0)
	UIScaleManager.scale_node_font(suit_rank_lbl, 12)

	_apply_card_theme(data)

	cat_lbl.text = data.get_category_name()
	cat_lbl.clip_text = false
	UIScaleManager.scale_node_font(cat_lbl, 9)
	name_lbl.text = data.card_name
	var font := name_lbl.get_theme_font("font")
	# SUA-LOI-20261231 (mat ten la): do/chon co theo co THUC sau scale
	# (scale_font), gan bang scale_node_font (luu base vao meta, manager
	# ap lai idempotent), chieu cao theo co thuc + dem 2px; meta
	# _fit_height_lines de manager tinh lai khi doi scale giua chung.
	var eff13 := UIScaleManager.scale_font(13)
	var long_name := font.get_string_size(data.card_name, HORIZONTAL_ALIGNMENT_LEFT, -1, eff13).x > 78
	var chosen_size := 10 if long_name else 13
	var effective_size := UIScaleManager.scale_font(chosen_size)
	UIScaleManager.scale_node_font(name_lbl, chosen_size)
	var name_lines := 2 if long_name else 1
	name_lbl.max_lines_visible = maxi(2, name_lines)
	name_lbl.set_meta("_fit_height_lines", name_lines)
	name_lbl.set_meta("_fit_height_pad", 2.0)
	name_lbl.custom_minimum_size.y = ceilf(font.get_height(effective_size)) * float(name_lines) + 2.0

	# Tải hình minh họa lá bài (Artwork)
	if artwork_rect:
		var art_path = ""
		if data.has_method("get_artwork_path"):
			art_path = data.get_artwork_path()
		if art_path != "" and ResourceLoader.exists(art_path):
			artwork_rect.texture = load(art_path)
			artwork_rect.visible = true
		else:
			artwork_rect.visible = false

	if click_button:
		var d_text = data.description if "description" in data and data.description != "" else data.card_name
		var full_suit_text = ("%s %s" % [suit_name, rank_str]).strip_edges()
		click_button.tooltip_text = "[%s] %s\n%s" % [full_suit_text, data.card_name, d_text]

func _apply_card_theme(data: Resource) -> void:
	if not panel:
		return
	var p_box = panel.get_theme_stylebox("panel")
	var panel_style: StyleBoxFlat = p_box.duplicate() if p_box is StyleBoxFlat else StyleBoxFlat.new()
	var banner_node = $Panel/Margin/VBox/NameBanner
	var b_box = banner_node.get_theme_stylebox("panel") if banner_node else null
	var banner_style: StyleBoxFlat = b_box.duplicate() if b_box is StyleBoxFlat else StyleBoxFlat.new()

	var is_red = data.has_method("is_red") and data.is_red()
	var is_white = data.has_method("is_white") and data.is_white()
	var is_yellow = data.has_method("is_yellow") and data.is_yellow()
	var is_black = data.has_method("is_black") and data.is_black()

	if is_red:
		# LÁ BÀI ĐỎ: Màu đỏ thắm cổ phong, viền vàng kim
		panel_style.bg_color = Color(0.70, 0.16, 0.16, 1.0)
		panel_style.border_color = Color(0.96, 0.82, 0.38, 1.0)
		banner_style.bg_color = Color(0.44, 0.08, 0.08, 0.95)
		banner_style.border_color = Color(1.0, 0.85, 0.40, 0.9)
		name_lbl.add_theme_color_override("font_color", Color(1.0, 0.96, 0.85, 1.0))
		suit_rank_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.50, 1.0))
		suit_rank_lbl.add_theme_color_override("font_outline_color", Color(0.28, 0.05, 0.05, 1.0))
		suit_rank_lbl.add_theme_constant_override("outline_size", 2)
		cat_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.72, 1.0))
		if border:
			border.border_color = Color(0.96, 0.82, 0.38, 0.85)

	elif is_white:
		# LÁ BÀI TRẮNG: Màu trắng ngà sáng thanh thoát, viền bạc xanh thép
		panel_style.bg_color = Color(0.96, 0.97, 0.98, 1.0)
		panel_style.border_color = Color(0.42, 0.50, 0.60, 1.0)
		banner_style.bg_color = Color(0.22, 0.28, 0.36, 0.95)
		banner_style.border_color = Color(0.60, 0.68, 0.78, 0.9)
		name_lbl.add_theme_color_override("font_color", Color(0.98, 0.99, 1.0, 1.0))
		suit_rank_lbl.add_theme_color_override("font_color", Color(0.12, 0.16, 0.22, 1.0))
		suit_rank_lbl.add_theme_color_override("font_outline_color", Color(0.85, 0.90, 0.96, 1.0))
		suit_rank_lbl.add_theme_constant_override("outline_size", 2)
		cat_lbl.add_theme_color_override("font_color", Color(0.30, 0.38, 0.48, 1.0))
		if border:
			border.border_color = Color(0.42, 0.50, 0.60, 0.85)

	elif is_yellow:
		# LÁ BÀI VÀNG: Màu vàng hoàng kim rực rỡ, viền vàng sáng
		panel_style.bg_color = Color(0.86, 0.66, 0.16, 1.0)
		panel_style.border_color = Color(1.0, 0.92, 0.55, 1.0)
		banner_style.bg_color = Color(0.46, 0.32, 0.05, 0.95)
		banner_style.border_color = Color(1.0, 0.88, 0.45, 0.9)
		name_lbl.add_theme_color_override("font_color", Color(1.0, 0.98, 0.90, 1.0))
		suit_rank_lbl.add_theme_color_override("font_color", Color(0.22, 0.14, 0.02, 1.0))
		suit_rank_lbl.add_theme_color_override("font_outline_color", Color(1.0, 0.94, 0.70, 1.0))
		suit_rank_lbl.add_theme_constant_override("outline_size", 2)
		cat_lbl.add_theme_color_override("font_color", Color(0.30, 0.20, 0.04, 1.0))
		if border:
			border.border_color = Color(1.0, 0.92, 0.55, 0.85)

	elif is_black:
		# LÁ BÀI ĐEN: Màu đen than obsidian quyền lực, viền bạc ánh trăng
		panel_style.bg_color = Color(0.15, 0.16, 0.19, 1.0)
		panel_style.border_color = Color(0.68, 0.72, 0.80, 1.0)
		banner_style.bg_color = Color(0.07, 0.08, 0.10, 0.95)
		banner_style.border_color = Color(0.55, 0.60, 0.70, 0.8)
		name_lbl.add_theme_color_override("font_color", Color(0.95, 0.96, 0.98, 1.0))
		suit_rank_lbl.add_theme_color_override("font_color", Color(0.90, 0.92, 0.96, 1.0))
		suit_rank_lbl.add_theme_color_override("font_outline_color", Color(0.05, 0.05, 0.07, 1.0))
		suit_rank_lbl.add_theme_constant_override("outline_size", 2)
		cat_lbl.add_theme_color_override("font_color", Color(0.70, 0.75, 0.82, 1.0))
		if border:
			border.border_color = Color(0.68, 0.72, 0.80, 0.85)

	panel.add_theme_stylebox_override("panel", panel_style)
	if banner_node:
		banner_node.add_theme_stylebox_override("panel", banner_style)

func _on_card_mouse_entered() -> void:
	is_hovered = true
	mouse_entered.emit()
	if not is_selected:
		_animate_elevation(-4.0, Vector2(1.02, 1.02))

func _on_card_mouse_exited() -> void:
	is_hovered = false
	mouse_exited.emit()
	if not is_selected:
		_animate_elevation(0.0, Vector2(1.0, 1.0))

func _on_click_button_gui_input(event: InputEvent) -> void:
	if event.is_canceled() and _press_active:
		_press_active = false
		_hold_token += 1
		_suppress_next_press = true
		if _is_hold_inspecting:
			_is_hold_inspecting = false
			card_hold_inspect.emit(self, false)
		if _is_dragging_card:
			_is_dragging_card = false
			card_drag_canceled.emit(self)
		return
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			_start_pointer_interaction(event.global_position)
		else:
			_end_pointer_interaction(event.global_position)
	elif event is InputEventMouseMotion and _press_active:
		_update_pointer_interaction(event.global_position)
	elif event is InputEventScreenTouch and event.index == 0:
		var gpos: Vector2 = click_button.get_global_transform() * event.position
		if event.pressed:
			_start_pointer_interaction(gpos)
		else:
			_end_pointer_interaction(gpos)
	elif event is InputEventScreenDrag and _press_active and event.index == 0:
		_update_pointer_interaction(click_button.get_global_transform() * event.position)

func _start_pointer_interaction(gpos: Vector2) -> void:
	_press_active = true
	_press_start_global = gpos
	_is_dragging_card = false
	_is_hold_inspecting = false
	_suppress_next_press = false
	_hold_token += 1
	var token := _hold_token
	get_tree().create_timer(0.38).timeout.connect(func():
		if _press_active and token == _hold_token and not _is_dragging_card and is_inside_tree():
			_is_hold_inspecting = true
			_suppress_next_press = true
			card_hold_inspect.emit(self, true)
	)

func _update_pointer_interaction(gpos: Vector2) -> void:
	var dist := gpos.distance_to(_press_start_global)
	if not _is_dragging_card and dist > 16.0:
		_is_dragging_card = true
		_suppress_next_press = true
		_hold_token += 1
		if _is_hold_inspecting:
			_is_hold_inspecting = false
			card_hold_inspect.emit(self, false)
		card_drag_started.emit(self, gpos)
	elif _is_dragging_card:
		card_drag_moved.emit(self, gpos)

func _end_pointer_interaction(gpos: Vector2) -> void:
	if not _press_active:
		return
	_press_active = false
	_hold_token += 1
	if _is_hold_inspecting:
		_is_hold_inspecting = false
		card_hold_inspect.emit(self, false)
	if _is_dragging_card:
		_is_dragging_card = false
		card_drag_released.emit(self, gpos)

func _on_card_button_pressed() -> void:
	if _suppress_next_press:
		_suppress_next_press = false
		return
	set_selected(not is_selected)
	card_clicked.emit(self)

func set_selected(selected: bool) -> void:
	if is_selected == selected:
		return
	is_selected = selected

	if glow_border:
		glow_border.visible = is_selected

	if is_selected:
		_animate_elevation(-10.0, Vector2(1.04, 1.04))
	else:
		if is_hovered:
			_animate_elevation(-4.0, Vector2(1.02, 1.02))
		else:
			_animate_elevation(0.0, Vector2(1.0, 1.0))

	card_selected_state_changed.emit(self, is_selected)

func set_equipped_badge(visible: bool) -> void:
	if visible and not is_instance_valid(equipped_badge):
		equipped_badge = Label.new()
		equipped_badge.name = "EquippedBadge"
		equipped_badge.text = "ĐANG MANG"
		equipped_badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		equipped_badge.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		equipped_badge.set_anchors_preset(Control.PRESET_TOP_WIDE)
		equipped_badge.offset_left = 5.0
		equipped_badge.offset_top = 62.0
		equipped_badge.offset_right = -5.0
		equipped_badge.offset_bottom = 90.0
		equipped_badge.mouse_filter = Control.MOUSE_FILTER_IGNORE
		equipped_badge.z_index = 50
		UIScaleManager.scale_node_font(equipped_badge, 15)
		equipped_badge.add_theme_color_override("font_color", Color(1.0, 0.08, 0.08, 1.0))
		equipped_badge.add_theme_color_override("font_outline_color", Color(0.08, 0.0, 0.0, 1.0))
		equipped_badge.add_theme_constant_override("outline_size", 5)
		add_child(equipped_badge)
	if is_instance_valid(equipped_badge):
		equipped_badge.visible = visible

func _animate_elevation(target_y: float, target_scale: Vector2) -> void:
	if not lift_on_interaction:
		return
	if tween and tween.is_valid():
		tween.kill()
	tween = create_tween().set_parallel(true).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_property(self, "position:y", target_y, 0.15)
	tween.tween_property(self, "scale", target_scale, 0.15)
