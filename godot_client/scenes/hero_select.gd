extends Control

const VietnameseSearch = preload("res://scripts/ui/vietnamese_search.gd")
const HeroKySu = preload("res://scripts/ui/hero_ky_su.gd")

const DynastyRoleInfo = preload("res://scripts/dynasty_roles.gd")

# Màn Chọn Tướng 2v2 (Draft Phase) - Chuẩn Unity Battle2v2UI.cs
# - Tướng xoay tua Thứ 2 hàng tuần (10 tướng Free tuần)
# - Tướng người chơi đã sở hữu (Appwrite / AuthManager)
# - Bố cục 3 cột: 4 Ghế bên trái, Lưới thẻ tướng ở giữa, Soi tuyệt kỹ & Khóa tướng bên phải

# Palette Màu Hoàng Triều
const COLOR_GOLD_PRIMARY = Color(0.85, 0.70, 0.25, 1.0)
const COLOR_GOLD_ACCENT  = Color(1.00, 0.88, 0.40, 1.0)
const COLOR_BG_DARK      = Color(0.035, 0.11, 0.08, 1.0)
const COLOR_PANEL_BG     = Color(0.07, 0.18, 0.14, 0.97)
const COLOR_DRAGON_CYAN  = Color(0.55, 0.80, 0.92, 1.0)
const COLOR_PHOENIX_RED  = Color(1.00, 0.38, 0.45, 1.0)
const COLOR_TEXT_MUTED   = Color(0.72, 0.78, 0.66, 1.0)

# Trạng thái phòng & lượt chọn
var room_data: Dictionary = {}
var draft_slots: Array[Dictionary] = []
var available_heroes: Array[Dictionary] = []
var selected_hero_ids: Array[int] = []
var inspecting_hero: Dictionary = {}
var current_picker_index: int = 0
var turn_timer: float = 40.0
var is_draft_active: bool = true
var is_player_locked: bool = false
var current_room_id: String = ""
var current_mode_id: String = "2v2"
var my_role: String = ""
var is_host: bool = false
var is_network_mode: bool = false
var _draft_joined: bool = false
var _draft_ever_joined: bool = false
var _draft_join_in_progress: bool = false
var _pending_pick_hero_id: int = 0
var _pending_pick_seat: int = 0
var _pending_pick_revision: int = 0
var _pending_pick_retry_sent: bool = false
var _battle_launch_in_progress: bool = false
var _draft_snapshot_retry_sent: bool = false
# Drop delayed draft snapshots so a late packet cannot roll a client back.
var _last_draft_revision: int = 0
var active_pick_seats: Array = []
var draft_round: int = 1
var my_candidate_hero_ids: Array = []
# Bể tướng máy chủ cấp cho ghế mình; chưa nhận thì lưới trống, không hiện tướng ngoài bể.
var _server_pool_received: bool = false
# BE0-2V2-KHAN-20261228: xin lai JOIN khi dung luot ma be rong, tran 3 lan.
var _pool_empty_rejoin_attempts: int = 0
var _pool_empty_rejoin_last_msec: int = 0
var full_available_heroes_pool: Array[Dictionary] = []

# UI References
var draft_title_lbl: Label
var draft_status_lbl: Label
var turn_timer_lbl: Label
var draft_exit_btn: Button
var _draft_exit_spacer: Control
var left_slot_nodes: Array[Dictionary] = []
var hero_card_nodes: Dictionary = {} # hero_id -> card Node
var right_inspect_panel: Control
var _draft_body: HBoxContainer
var _draft_roster_strip: HBoxContainer
var _draft_roster: Control
var _draft_roster_title: Label
var _draft_footer: HBoxContainer
var _draft_inspect_actions: VBoxContainer
var _draft_center_col: Control
var _draft_inspect_split: BoxContainer
var _draft_profile_col: VBoxContainer
var _draft_skill_col: VBoxContainer
var _draft_inspect_divider: Control
var _draft_roster_divider: Control
var _draft_detail_button: Button
var _draft_role_button: Button
var _draft_skill_details: Button
var _draft_compact := false
var _hero_original_canvas := Vector2i(1280, 720) # GIAM-GIAO-DIEN-CUM-B-20261228
var _hero_canvas_ready := false
var hero_grid_scroll: ScrollContainer = null
var hero_wait_lbl: Label = null
var _scroll_gesture := preload("res://scripts/ui/scroll_gesture.gd").new()
var _draft_skill_scroll: ScrollContainer
var inspect_title_lbl: Label
var inspect_sub_lbl: Label
var inspect_avatar_rect: TextureRect
var inspect_lotus_container: HBoxContainer
var inspect_skill_title_lbl: Label
var inspect_skill_desc_lbl: RichTextLabel
var _skill_mode_tabs_box: GridContainer
var _skill_mode_hero_id: int = 0
var _skill_mode_id: String = "goc"
var _hero_unavailable_banner: PanelContainer
var _inspect_view: String = "skills"
var _inspect_ky_su_panel: PanelContainer
var _inspect_skill_view_btn: Button
var _inspect_ky_su_btn: Button
var _hero_unavailable_label: Label
var lock_in_btn: Button
var draft_filter_faction: String = "Tất cả"
var draft_empty_hint: Button
var draft_search_query: String = ""
# LE-BO-THE45 lop dan chon tuong 100
var draft_filter_style: String = "Tất cả"
var _fav_hero_ids: Array = []
var _recent_hero_ids: Array = []
var _style_buttons: Dictionary = {}
var _suggest_lbl: Label = null
var _fav_btn: Button = null
var draft_faction_buttons: Dictionary = {}
var draft_pool_title_lbl: Label = null
var _free_week_strip: PanelContainer = null
var _free_week_lbl: Label = null
var _free_week_count_lbl: Label = null
var _free_week_retry_btn: Button = null
var _free_week_timer: Timer = null
var _free_week_refreshing: bool = false
var _draft_inspect_avatar_frame: PanelContainer = null
var _draft_search_edit: LineEdit = null
var draft_exit_confirm_modal: Control = null
var lock_in_btn_lbl: Label
var role_info_lbl: Label
var dynasty_role_description: RichTextLabel
var dynasty_phase_label: RichTextLabel
var king_hero_portrait: TextureRect
var king_hero_name_label: Label
var king_hero_skill_label: Label
var dynasty_seat_label: Label
var _draft_header: PanelContainer
var _draft_timer_box: PanelContainer
var _draft_filter_row: HFlowContainer
var _draft_style_row: HFlowContainer
var _draft_filter_scroll: ScrollContainer
var _draft_filter_box: HBoxContainer
var _draft_filter_compact_active := false
var _draft_short := false

# CUM-C-20261231: bang che do thong nhat (guong modeRegistry): ten hien thi + so ghe.
const MODE_SEAT_COUNTS := {"1v1": 2, "2v2": 4, "dynasty_5": 5, "dynasty_8": 8, "quoc_chien": 8, "4v4": 8, "ffa_8": 8, "ffa_4": 4, "boss_coop": 4, "guild_boss_solo": 2, "brawl_weekly": 4}
const MODE_DISPLAY_NAMES := {"1v1": "1v1", "2v2": "2v2", "dynasty_5": "Vương Triều 5", "dynasty_8": "Vương Triều 8", "quoc_chien": "Quốc Chiến", "4v4": "4v4", "ffa_8": "FFA 8", "ffa_4": "FFA 4", "boss_coop": "Công Boss", "guild_boss_solo": "Boss Quân Đoàn 1v1", "brawl_weekly": "Loạn Đấu"}

func _mode_seat_count(mode_id: String, fallback: int = 4) -> int:
	return int(MODE_SEAT_COUNTS.get(mode_id, fallback))

func _mode_display_name() -> String:
	if MODE_DISPLAY_NAMES.has(current_mode_id):
		return str(MODE_DISPLAY_NAMES[current_mode_id])
	if current_mode_id.begins_with("dynasty_"):
		return "Vương Triều %d" % maxi(draft_slots.size(), _mode_seat_count(current_mode_id, draft_slots.size()))
	return current_mode_id

# Doi A-B-B-A (ghe 1&4 la A/Long) chi la fallback khi server khong gui doi.
func _fallback_is_dragon(seat_num: int) -> bool:
	var r := (maxi(1, seat_num) - 1) % 4
	return r == 0 or r == 3

func _has_team_info(data: Dictionary) -> bool:
	if data.has("isDragon") and data.get("isDragon") != null:
		return true
	for key in ["teamId", "team_id", "team"]:
		if data.has(key) and data.get(key) != null and not str(data.get(key)).strip_edges().is_empty():
			return true
	return false

# Nguon su that la isDragon/teamId tu state server; thieu moi fallback A-B-B-A.
func _slot_is_dragon(data: Dictionary, seat_num: int) -> bool:
	if data.has("isDragon") and data.get("isDragon") != null:
		return bool(data.get("isDragon"))
	for key in ["teamId", "team_id", "team"]:
		if not data.has(key) or data.get(key) == null:
			continue
		var raw = data.get(key)
		if raw is int or raw is float:
			if int(raw) == 0:
				return true
			if int(raw) == 1:
				return false
			continue
		var t := str(raw).strip_edges().to_lower()
		if t in ["a", "dragon", "long", "team_a", "teama", "team1", "team_1", "0"]:
			return true
		if t in ["b", "phoenix", "phung", "phượng", "team_b", "teamb", "team2", "team_2", "1"]:
			return false
	return _fallback_is_dragon(seat_num)

func _resolve_is_dragon(data: Dictionary, seat_num: int) -> bool:
	if _has_team_info(data):
		return _slot_is_dragon(data, seat_num)
	if current_mode_id in ["boss_coop", "guild_boss_solo"]:
		return (seat_num == 1) if current_mode_id == "guild_boss_solo" else (seat_num != 4)
	return _fallback_is_dragon(seat_num)

func _team_id_text(is_dragon: bool) -> String:
	return "A" if is_dragon else "B"

# teamId server gui rong/null thi suy tu isDragon, khong de chuoi rong troi xuong battle.
func _team_id_of(data: Dictionary, is_dragon: bool) -> String:
	for key in ["teamId", "team_id"]:
		var raw := str(data.get(key, "")).strip_edges()
		if not raw.is_empty() and raw != "<null>":
			return raw
	return _team_id_text(is_dragon)

# Tab ky nang mac dinh theo che do dang choi, khop theo id/nhan tab san co.
func _default_skill_tab_id(specs: Array) -> String:
	var wanted: Array = ["gốc", "goc", "2v2"]
	if current_mode_id == "quoc_chien":
		wanted = ["quốc chiến", "quoc_chien", "quoc chien"]
	elif current_mode_id.begins_with("dynasty_"):
		wanted = ["vương triều", "dynasty", "vuong trieu", "vuong_trieu"]
	elif current_mode_id == "1v1":
		wanted = ["1v1"]
	for spec in specs:
		if not (spec is Dictionary):
			continue
		var sid := str(spec.get("id", "")).to_lower()
		var label := str(spec.get("label", "")).to_lower()
		for w in wanted:
			if str(w) in sid or str(w) in label:
				return str(spec.get("id", "goc"))
	for spec in specs:
		if spec is Dictionary and str(spec.get("id", "")) == "goc":
			return "goc"
	return str(specs[0].get("id", "goc")) if not specs.is_empty() and specs[0] is Dictionary else "goc"

func _reduced_motion() -> bool:
	return AudioManager != null and bool(AudioManager.get("reduced_motion"))

# --- Nâng cấp giao diện lần 2-10: helper dùng chung (không đổi logic/node) ---
func _ui_feedback(kind: String, silent: bool = false) -> void:
	if not silent and AudioManager != null:
		match kind:
			"danger":
				if AudioManager.has_method("play_sfx"): AudioManager.play_sfx("sfx_damage", -6.0)
			"reward", "lock":
				if AudioManager.has_method("play_exp_tick"): AudioManager.play_exp_tick(1.18, -6.0)
			"close":
				if AudioManager.has_method("play_card_select"): AudioManager.play_card_select()
			_:
				if AudioManager.has_method("play_card_draw"): AudioManager.play_card_draw()
	if not (_reduced_motion()) and OS.has_feature("mobile"):
		Input.vibrate_handheld(28 if kind == "danger" else 16)

func _ui_pulse(ctrl: Control, peak: float = 1.04) -> void:
	if ctrl == null or not is_instance_valid(ctrl) or (_reduced_motion()):
		return
	ctrl.pivot_offset = ctrl.size * 0.5
	var tw := create_tween()
	tw.tween_property(ctrl, "scale", Vector2.ONE * peak, 0.13).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_property(ctrl, "scale", Vector2.ONE, 0.18).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

func _ui_skeleton(parent: Node, rows: int = 3) -> Control:
	_ui_clear_skeleton(parent)
	var box := VBoxContainer.new()
	box.name = "UiSkeleton"
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	box.add_theme_constant_override("separation", 7)
	parent.add_child(box)
	for i in range(maxi(1, rows)):
		var row := PanelContainer.new()
		row.custom_minimum_size = Vector2(0, 30 if i == 0 else 22)
		row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var style := StyleBoxFlat.new()
		style.bg_color = Color("#1c4634aa")
		style.border_color = Color("#c9a65c55")
		style.set_border_width_all(1)
		style.set_corner_radius_all(9)
		row.add_theme_stylebox_override("panel", style)
		box.add_child(row)
	if not (_reduced_motion()):
		var tw := create_tween().set_loops().bind_node(box)
		tw.tween_property(box, "modulate:a", 0.45, 0.55).set_trans(Tween.TRANS_SINE)
		tw.tween_property(box, "modulate:a", 1.0, 0.55).set_trans(Tween.TRANS_SINE)
	return box

func _ui_clear_skeleton(parent: Node) -> void:
	if parent == null:
		return
	var old := parent.get_node_or_null("UiSkeleton")
	if old != null:
		parent.remove_child(old)
		old.queue_free()

func _ui_empty_state(parent: Node, title_text: String, body_text: String) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.name = "UiEmptyState"
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#0e2a20e6")
	style.border_color = Color("#c9a65c88")
	style.set_border_width_all(1)
	style.set_corner_radius_all(14)
	style.set_content_margin_all(14)
	panel.add_theme_stylebox_override("panel", style)
	var col := VBoxContainer.new()
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.add_theme_constant_override("separation", 5)
	panel.add_child(col)
	var title := Label.new()
	title.text = title_text
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.autowrap_mode = TextServer.AUTOWRAP_OFF
	title.clip_text = true
	title.add_theme_font_size_override("font_size", 16)
	title.add_theme_color_override("font_color", Color("#ffedb9"))
	col.add_child(title)
	var body := Label.new()
	body.text = body_text
	body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.add_theme_font_size_override("font_size", 13)
	body.add_theme_color_override("font_color", Color("#b7c8a9"))
	col.add_child(body)
	parent.add_child(panel)
	return panel

func _ui_group_int(value: int) -> String:
	var sign_text := "-" if value < 0 else ""
	var digits := str(absi(value))
	var out := ""
	for i in range(digits.length()):
		if i > 0 and (digits.length() - i) % 3 == 0:
			out += "."
		out += digits[i]
	return sign_text + out

func _ui_count_step(value: float, label: Label, prefix: String, suffix: String) -> void:
	if is_instance_valid(label):
		label.text = prefix + _ui_group_int(int(round(value))) + suffix

func _ui_count_label(label: Label, from_value: int, to_value: int, prefix: String = "", suffix: String = "") -> void:
	if label == null or not is_instance_valid(label):
		return
	if (_reduced_motion()) or from_value == to_value:
		_ui_count_step(float(to_value), label, prefix, suffix)
		return
	var tw := create_tween().bind_node(label)
	tw.tween_method(Callable(self, "_ui_count_step").bind(label, prefix, suffix), float(from_value), float(to_value), 0.55).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

func _ui_fly_step(t: float, chip: Control, start: Vector2, mid: Vector2, finish: Vector2) -> void:
	if is_instance_valid(chip):
		var a := start.lerp(mid, t)
		var b := mid.lerp(finish, t)
		chip.global_position = a.lerp(b, t)

func _ui_fly_chip(text: String, from_global: Vector2, to_global: Vector2, accent: Color = Color("#e6c477")) -> void:
	if (_reduced_motion()):
		return
	var chip := Label.new()
	chip.name = "UiFlyChip"
	chip.text = text
	chip.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chip.z_index = 900
	chip.z_as_relative = false
	chip.autowrap_mode = TextServer.AUTOWRAP_OFF
	chip.clip_text = true
	chip.add_theme_font_size_override("font_size", 15)
	chip.add_theme_color_override("font_color", Color("#14291c"))
	var style := StyleBoxFlat.new()
	style.bg_color = accent
	style.border_color = Color("#ffedb9")
	style.set_border_width_all(1)
	style.set_corner_radius_all(999)
	style.content_margin_left = 10
	style.content_margin_right = 10
	style.content_margin_top = 4
	style.content_margin_bottom = 4
	chip.add_theme_stylebox_override("normal", style)
	add_child(chip)
	chip.global_position = from_global
	var mid := (from_global + to_global) * 0.5 + Vector2(0, -72)
	var tw := create_tween().bind_node(chip)
	tw.tween_method(Callable(self, "_ui_fly_step").bind(chip, from_global, mid, to_global), 0.0, 1.0, 0.62).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	tw.parallel().tween_property(chip, "modulate:a", 0.0, 0.18).set_delay(0.44)
	tw.tween_callback(chip.queue_free)


func _draft_lock_stamp(slot_node: Dictionary) -> void:
	# Lần 8: đóng dấu khóa tướng lên ghế draft, không đổi dữ liệu ghế.
	var status_l: Label = slot_node.get("status", null)
	if status_l != null and is_instance_valid(status_l):
		_ui_pulse(status_l, 1.16)
	var avatar: TextureRect = slot_node.get("avatar", null)
	if avatar != null and is_instance_valid(avatar):
		_ui_pulse(avatar, 1.06)
	_ui_feedback("lock", true)


func _v_gradient(top: Color, bottom: Color) -> TextureRect:
	var gradient := Gradient.new()
	gradient.set_color(0, top)
	gradient.set_color(1, bottom)
	var tex := GradientTexture2D.new()
	tex.gradient = gradient
	tex.fill = GradientTexture2D.FILL_LINEAR
	tex.fill_from = Vector2(0.5, 0.0)
	tex.fill_to = Vector2(0.5, 1.0)
	tex.width = 8
	tex.height = 128
	var rect := TextureRect.new()
	rect.texture = tex
	rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	rect.stretch_mode = TextureRect.STRETCH_SCALE
	rect.mouse_filter = MOUSE_FILTER_IGNORE
	return rect

func _h_gradient(left: Color, right: Color) -> TextureRect:
	var gradient := Gradient.new()
	gradient.set_color(0, left)
	gradient.set_color(1, right)
	var tex := GradientTexture2D.new()
	tex.gradient = gradient
	tex.fill = GradientTexture2D.FILL_LINEAR
	tex.fill_from = Vector2(0.0, 0.5)
	tex.fill_to = Vector2(1.0, 0.5)
	tex.width = 128
	tex.height = 8
	var rect := TextureRect.new()
	rect.texture = tex
	rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	rect.stretch_mode = TextureRect.STRETCH_SCALE
	rect.mouse_filter = MOUSE_FILTER_IGNORE
	return rect

func _ornament_divider(width: float = 150.0) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.custom_minimum_size = Vector2(width, 14)
	row.size_flags_horizontal = SIZE_SHRINK_CENTER
	row.add_theme_constant_override("separation", 6)
	row.mouse_filter = MOUSE_FILTER_IGNORE
	for side in range(2):
		var line := ColorRect.new()
		line.custom_minimum_size = Vector2(0, 1)
		line.size_flags_horizontal = SIZE_EXPAND_FILL
		line.size_flags_vertical = SIZE_SHRINK_CENTER
		line.color = Color("#d9a441")
		line.mouse_filter = MOUSE_FILTER_IGNORE
		row.add_child(line)
		if side == 0:
			var diamond := Label.new()
			diamond.text = "◆"
			diamond.add_theme_font_size_override("font_size", 10)
			diamond.add_theme_color_override("font_color", Color("#ffedb9"))
			row.add_child(diamond)
	return row

func _attach_button_motion(button: Button) -> void:
	if button.has_meta("motion_attached"):
		return
	button.set_meta("motion_attached", true)
	button.mouse_default_cursor_shape = CURSOR_POINTING_HAND
	button.mouse_entered.connect(func() -> void:
		if _reduced_motion() or button.disabled:
			return
		button.pivot_offset = button.size * 0.5
		create_tween().tween_property(button, "scale", Vector2(1.03, 1.03), 0.14).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	)
	button.mouse_exited.connect(func() -> void:
		if _reduced_motion():
			return
		create_tween().tween_property(button, "scale", Vector2.ONE, 0.16).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	)
	button.button_down.connect(func() -> void:
		if _reduced_motion() or button.disabled:
			return
		button.pivot_offset = button.size * 0.5
		create_tween().tween_property(button, "scale", Vector2(0.97, 0.97), 0.07)
	)
	button.button_up.connect(func() -> void:
		if _reduced_motion():
			return
		var target := Vector2(1.03, 1.03) if button.is_hovered() and not button.disabled else Vector2.ONE
		create_tween().tween_property(button, "scale", target, 0.14).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	)

func _add_hover_shine(button: Button) -> void:
	if _reduced_motion() or button.get_node_or_null("HoverShine"):
		return
	button.clip_contents = true
	var shine := _h_gradient(Color(1, 1, 1, 0), Color(1, 1, 1, 0.4))
	shine.name = "HoverShine"
	shine.size = Vector2(52, 140)
	shine.position = Vector2(-110, -36)
	shine.rotation_degrees = 18.0
	button.add_child(shine)
	button.mouse_entered.connect(func() -> void:
		if button.disabled:
			return
		shine.position.x = -110.0
		create_tween().tween_property(shine, "position:x", button.size.x + 80.0, 0.55).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	)

func _footer_tab_style(active: bool) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#d9a441") if active else Color("#0e2a20e6")
	style.border_color = Color("#ffedb9") if active else Color("#55705a")
	style.set_border_width_all(1)
	style.set_corner_radius_all(8)
	style.shadow_size = 0
	style.content_margin_top = 2
	style.content_margin_bottom = 2
	return style

# KHOA-XEP-ADMIN-MIEN-20261228: màn khóa xếp trận ở cổng chọn tướng.
func _show_pvp_queue_lock_gate() -> void:
	if get_node_or_null("PvpQueueLockGate"):
		return
	var gate := ColorRect.new()
	gate.name = "PvpQueueLockGate"
	gate.color = Color("#06150fee")
	gate.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(gate)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	gate.add_child(center)
	var panel := PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#0a241af2")
	style.border_color = Color("#d9a441")
	style.set_border_width_all(2)
	style.set_corner_radius_all(16)
	style.set_content_margin_all(22)
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 14)
	panel.add_child(col)
	var title := Label.new()
	title.name = "PvpQueueLockGateTitle"
	title.text = "ĐANG KHÓA XẾP TRẬN PvP"
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", Color("#ff9a8a"))
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	col.add_child(title)
	var body := Label.new()
	body.name = "PvpQueueLockGateText"
	body.add_theme_font_size_override("font_size", 16)
	body.add_theme_color_override("font_color", Color("#f2e9d0"))
	body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	body.custom_minimum_size = Vector2(520, 0)
	col.add_child(body)
	var back_btn := Button.new()
	back_btn.name = "PvpQueueLockGateBack"
	back_btn.text = "Về sảnh"
	back_btn.custom_minimum_size = Vector2(220, 52)
	back_btn.add_theme_font_size_override("font_size", 16)
	back_btn.pressed.connect(func() -> void:
		get_tree().change_scene_to_file("res://scenes/home.tscn")
	)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_child(back_btn)
	col.add_child(row)
	while is_instance_valid(body) and is_inside_tree():
		var remain: int = int(NetworkClient.pvp_queue_lock_remaining(current_mode_id)) if NetworkClient else 0
		var penalty: Dictionary = NetworkClient.pvp_penalty_view() if NetworkClient and NetworkClient.has_method("pvp_penalty_view") else {}
		var streak: int = clampi(int(penalty.get("abandonStreak", penalty.get("abandonCount", 0))), 0, 99)
		var why: String = "bỏ lúc chọn tướng (draft) PvP" if str(penalty.get("reason", "")).to_lower() == "draft" or "DRAFT" in str(penalty.get("code", "")).to_upper() else ("bỏ trận PvP liên tiếp lần %d" % streak if streak >= 2 else "bỏ trận PvP")
		if remain > 0:
			body.text = "Lý do: %s · đã tính thua -10 điểm hạng (thang khóa 5 / 15 / 30 phút).\nCòn %d:%02d nữa mới tìm trận PvP được. Boss, Chiến Dịch và đấu máy vẫn chơi bình thường." % [why, remain / 60, remain % 60]
		elif bool(penalty.get("lockUnknown", false)):
			body.text = "Lý do: %s · đã tính thua -10 điểm hạng (thang khóa 5 / 15 / 30 phút).\nMáy chủ chưa trả thời gian còn lại; hãy về sảnh rồi bấm Kiểm tra lại để đồng bộ đếm ngược." % why
		else:
			body.text = "Đã hết khóa xếp trận PvP. Hãy về sảnh rồi tìm trận lại."
		if remain <= 0:
			break
		await get_tree().create_timer(1.0).timeout

func _ready() -> void:
	# GIAM-GIAO-DIEN-CUM-B-20261228: canvas compact nhu auth/home (1 logical = 1px vat ly o
	# 844x390/932x430) truoc khi dung UI, de nut/chu khong bi nen 0,54.
	_hero_original_canvas = get_window().content_scale_size
	_resize_hero_canvas()
	get_window().size_changed.connect(_resize_hero_canvas)
	AudioManager.play_bgm("bgm_court")
	AudioManager.play_sfx("sfx_match", -3.0)
	var current_room = AppwriteMatchmaking.current_room if AppwriteMatchmaking else {}
	current_room_id = current_room.get("roomId", "")
	var _raw_mode := str(current_room.get("modeId", "")).strip_edges().to_lower()
	current_mode_id = _raw_mode if not _raw_mode.is_empty() and _raw_mode != "<null>" else "2v2"
	if current_room_id.is_empty():
		current_room_id = "room_1"
	var args = OS.get_cmdline_user_args() + OS.get_cmdline_args()
	if "--guest-test" in args and AppwriteMatchmaking:
		AppwriteMatchmaking.is_host = false

	if AppwriteMatchmaking and ("is_host" in AppwriteMatchmaking):
		is_host = AppwriteMatchmaking.is_host
	else:
		var my_uid = AppwriteMatchmaking.my_session_user_id if AppwriteMatchmaking and not AppwriteMatchmaking.my_session_user_id.is_empty() else (AuthManager.current_user_id if AuthManager else "")
		var host_uid = current_room.get("hostUserId", "")
		if host_uid.is_empty() or host_uid == my_uid:
			is_host = true
		elif AppwriteMatchmaking:
			is_host = AppwriteMatchmaking.is_same_user(host_uid, "", my_uid, "")
		else:
			is_host = false
	# KHOA-XEP-ADMIN-MIEN-20261228: cổng cuối trước chọn tướng. Còn khóa
	# xếp PvP (admin miễn, resume trận dang dở không phải xếp mới) thì chỉ
	# hiện màn khóa đếm ngược, không dựng draft, không nối draft.
	if NetworkClient and NetworkClient.has_method("pvp_queue_lock_remaining") and not NetworkClient.resume_intent and int(NetworkClient.pvp_queue_lock_remaining(current_mode_id)) > 0:
		_show_pvp_queue_lock_gate()
		return
	print("[HeroSelect] Vai trò phòng: %s (Room ID: %s)" % ["MÁY CHỦ (HOST)" if is_host else "MÁY KHÁCH (GUEST)", current_room_id])
	print("[HeroSelect] Draft room status=%s slots=%d network_url=%s" % [str(current_room.get("status", "")), int(current_room.get("slots", []).size()), NetworkClient.active_server_url if NetworkClient else "NONE"])

	# Khởi tạo dữ liệu tướng khả dụng từ HeroDatabase
	if HeroDatabase:
		available_heroes = HeroDatabase.get_available_pick_heroes()
	else:
		available_heroes = []

	var is_user_admin = AuthManager and AuthManager.is_admin()
	if not is_user_admin:
		var filtered_heroes: Array[Dictionary] = []
		for h in available_heroes:
			var hid = int(h.get("id", 0))
			if _is_pickable_hero_id(hid):
				filtered_heroes.append(h)
		available_heroes = filtered_heroes
	available_heroes = HeroDatabase.filter_heroes_for_mode(available_heroes, current_mode_id)
	full_available_heroes_pool = available_heroes.duplicate()

	_setup_draft_slots()

	if current_mode_id in ["2v2", "brawl_weekly","boss_coop","guild_boss_solo"]:
		active_pick_seats.clear()
		if not draft_slots.is_empty():
			active_pick_seats.append(int(draft_slots[0].get("seatNumber", 1)))
		else:
			active_pick_seats.append(1)
		_setup_local_disjoint_hero_pools(1)
		var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
		var my_slot_idx = _find_draft_slot_index(my_seat_num)
		if my_slot_idx >= 0 and my_slot_idx < draft_slots.size():
			var cand = draft_slots[my_slot_idx].get("candidateHeroes", [])
			if not cand.is_empty():
				available_heroes = cand
	elif not is_user_admin and current_mode_id.begins_with("dynasty_"):
		# FREE-TUAN-BE-CHON-20261228: free tuan vao be 8 truoc, con lai ngau nhien.
		var dynasty_free: Array[Dictionary] = []
		var dynasty_rest: Array[Dictionary] = []
		for dh in available_heroes:
			if bool(dh.get("is_weekly_free", false)):
				dynasty_free.append(dh)
			else:
				dynasty_rest.append(dh)
		dynasty_rest.shuffle()
		var dynasty_pool: Array[Dictionary] = dynasty_free + dynasty_rest
		available_heroes = dynasty_pool.slice(0, mini(8, dynasty_pool.size()))

	# Chưa nhận bể từ máy chủ thì không hiện tướng nào: hiện bể tự chế rồi
	# bấm bị báo "không nằm trong bể tướng của bạn" là lỗi Bệ hạ đã phán.
	# Chỉ bản chụp màn hình offline mới dùng bể cục bộ.
	if not (NetworkClient and NetworkClient.screenshot_test_offline) and "--screenshot-hero-select" not in args:
		available_heroes = []
	_build_ui()
	var initial_seat = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 else 1
	if current_mode_id in ["2v2", "brawl_weekly","boss_coop","guild_boss_solo"] and initial_seat != 1:
		if hero_wait_lbl and is_instance_valid(hero_wait_lbl):
			hero_wait_lbl.text = "⏳ Đang chờ tới lượt — bể tướng của bạn sẽ hiện khi máy chủ cấp"
			hero_wait_lbl.visible = true
		draft_status_lbl.text = "⏳ Đang chờ người chơi 1 chọn..."
		draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)

	if not available_heroes.is_empty():
		_inspect_hero(available_heroes[0])

	_connect_network_draft()
	if NetworkClient.screenshot_test_offline and "--screenshot-hero-select" not in args:
		return

	if "--screenshot-hero-select" in args:
		is_network_mode = false
		_run_automated_screenshot()
		return

	is_network_mode = true
	_update_lock_in_button_state()
	if not NetworkClient.is_connected_to_server:
		NetworkClient.connect_to_server()
	_start_draft_sequence()

func _setup_draft_slots() -> void:
	draft_slots.clear()
	var current_room = AppwriteMatchmaking.current_room if AppwriteMatchmaking else {}
	var slots = current_room.get("slots", [])

	var my_name = ""
	var my_uid = ""
	if AppwriteMatchmaking and not AppwriteMatchmaking.my_session_user_id.is_empty():
		my_uid = AppwriteMatchmaking.my_session_user_id
		my_name = AppwriteMatchmaking.my_session_user_name
	if my_uid.is_empty() and AuthManager:
		my_uid = AuthManager.current_user_id
	if my_name.is_empty() and AuthManager and AuthManager.current_user_name != "":
		my_name = AuthManager.current_user_name
	if my_name.is_empty():
		my_name = "Đại Tướng Quân"

	# Ưu tiên xác định ghế dựa trên UID phiên làm việc thực tế trong phòng đã ghép.
	var my_seat_idx = -1
	if slots.size() >= 2:
		# 1. Khớp chính xác theo UID trong danh sách slot phòng
		if not my_uid.is_empty():
			for i in range(slots.size()):
				var s = slots[i]
				if not bool(s.get("isEmpty", false)):
					var slot_uid = str(s.get("userId", "")).strip_edges()
					if slot_uid == my_uid:
						my_seat_idx = i
						break

		# 2. Khớp theo tên tài khoản nếu UID chưa tìm thấy
		if my_seat_idx == -1 and not my_name.is_empty():
			for i in range(slots.size()):
				var s = slots[i]
				if not bool(s.get("isEmpty", false)):
					var slot_name = str(s.get("userName", "")).strip_edges()
					if slot_name.to_lower() == my_name.to_lower():
						my_seat_idx = i
						break

		# 3. Chạy trực tiếp qua tham số dòng lệnh (--seat=X) khi không khớp phòng
		if my_seat_idx == -1 and NetworkClient and NetworkClient.seat_is_explicit and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8:
			my_seat_idx = NetworkClient.my_seat - 1

		# Do not claim another player's lobby slot when this client has no match.
		# The server confirms the requested debug seat after JOIN_DRAFT.
	elif NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8:
		my_seat_idx = NetworkClient.my_seat - 1

	if my_seat_idx == -1:
		my_seat_idx = 0

	var my_seat_num = int(slots[my_seat_idx].get("seatNumber", my_seat_idx + 1)) if (my_seat_idx >= 0 and my_seat_idx < slots.size() and slots[my_seat_idx] is Dictionary) else (my_seat_idx + 1)
	if NetworkClient:
		NetworkClient.my_seat = my_seat_num
		if not (OS.is_debug_build() or OS.has_feature("editor")):
			NetworkClient.seat_is_explicit = false
		NetworkClient.update_debug_window_title(my_name)
	print("[HeroSelect] Xác định ghế của bạn: Ghế %d (UID: %s, Tên: %s)" % [my_seat_num, my_uid, my_name])

	var used_names: Array = []

	if slots.size() >= 2:
		for i in range(slots.size()):
			var s = slots[i]
			var s_num = int(s.get("seatNumber", i + 1))
			var is_me = (i == my_seat_idx)

			var uname = ""
			if is_me:
				uname = my_name
			else:
				uname = s.get("userName", "").strip_edges()
				if uname.is_empty() or uname in used_names:
					if AppwriteMatchmaking:
						uname = AppwriteMatchmaking.get_realistic_gamer_name(s_num * 101 + 42, used_names)
					else:
						uname = "Chiến Tướng %d" % s_num

			used_names.append(uname)

			var is_drag = _resolve_is_dragon(s, s_num)
			var role_tag = "?"
			var uid_str = str(s.get("userId", "")).strip_edges()
			var is_bot = bool(s.get("isAI", false)) or uid_str.begins_with("bot_")
			if uid_str != "" and uid_str != "empty" and not uid_str.begins_with("bot_"):
				is_bot = false
			var is_ai = false if is_me else is_bot

			draft_slots.append({
				"seatNumber": s_num,
				"userId": s.get("userId", ""),
				"userName": uname,
				"roleTag": role_tag,
				"isPlayer": is_me,
				"isDragon": is_drag,
				"teamId": _team_id_of(s, is_drag),
				"role": str(s.get("role", "")), 
				"isAI": is_ai,
				"chosenHero": null,
				"isLocked": false
			})
		# Phong gui thieu ghe: bu du so ghe cua che do, doi fallback A-B-B-A.
		var expected_seats := _mode_seat_count(current_mode_id, draft_slots.size())
		for s_num in range(1, expected_seats + 1):
			var seat_exists := false
			for existing in draft_slots:
				if int(existing.get("seatNumber", 0)) == s_num:
					seat_exists = true
					break
			if seat_exists:
				continue
			var pad_drag := _resolve_is_dragon({}, s_num)
			draft_slots.append({"seatNumber": s_num, "userId": "", "userName": my_name if s_num == my_seat_num else "Chiến Tướng %d" % s_num, "roleTag": "?", "isPlayer": s_num == my_seat_num, "isDragon": pad_drag, "teamId": _team_id_text(pad_drag), "role": "", "isAI": false, "chosenHero": null, "isLocked": false})
		draft_slots.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return int(a.get("seatNumber", 0)) < int(b.get("seatNumber", 0)))
	else:
		# Ghe theo bang che do (quoc_chien/4v4/ffa_8=8, 1v1=2, ffa_4=4...).
		var local_seat = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
		var seat_count := _mode_seat_count(current_mode_id, maxi(4, slots.size()))
		seat_count = maxi(seat_count, slots.size())
		var is_debug = OS.is_debug_build() or OS.has_feature("editor")
		draft_slots = []
		for s_num in range(1, seat_count + 1):
			var is_me = (s_num == local_seat)
			var uname = my_name if is_me else ("Chiến Tướng %d" % s_num)
			var is_drag = _resolve_is_dragon({}, s_num)
			var role_tag = "?"
			draft_slots.append({
				"seatNumber": s_num,
				"userName": uname,
				"roleTag": role_tag,
				"isPlayer": is_me,
				"isDragon": is_drag,
				"teamId": _team_id_text(is_drag),
				"role": "",
				"isAI": false if is_debug else (not is_me),
				"chosenHero": null,
				"isLocked": false
			})

func _setup_local_disjoint_hero_pools(round_num: int) -> void:
	if not current_mode_id in ["2v2", "brawl_weekly","boss_coop","guild_boss_solo"] or draft_slots.size() < (2 if current_mode_id == "guild_boss_solo" else 4):
		return
	var pool_source: Array[Dictionary] = HeroDatabase.filter_heroes_for_mode(full_available_heroes_pool, current_mode_id)
	if pool_source.is_empty():
		pool_source = HeroDatabase.filter_heroes_for_mode(available_heroes, current_mode_id)
	pool_source.shuffle()

	if round_num == 1:
		var slot0 = draft_slots[0]
		var slot1 = draft_slots[1]
		var half1: Array[Dictionary] = []
		var half2: Array[Dictionary] = []
		for h in pool_source:
			var hid = int(h.get("id", 0))
			if not ((AuthManager and AuthManager.is_admin() and hid >= 1 and hid <= 110) or _is_pickable_hero_id(hid)): continue
			if half1.size() < 8:
				half1.append(h)
			elif half2.size() < 8:
				half2.append(h)
			if half1.size() >= 8 and half2.size() >= 8:
				break
		slot0["candidateHeroes"] = half1
		var cids0: Array[int] = []
		for c in half1: cids0.append(int(c.get("id", 0)))
		slot0["candidateHeroIds"] = cids0

		slot1["candidateHeroes"] = half2
		var cids1: Array[int] = []
		for c in half2: cids1.append(int(c.get("id", 0)))
		slot1["candidateHeroIds"] = cids1
	elif round_num == 2 and current_mode_id != "guild_boss_solo":
		var slot2 = draft_slots[2]
		var slot3 = draft_slots[3]
		var half3: Array[Dictionary] = []
		var half4: Array[Dictionary] = []
		for h in pool_source:
			var hid = int(h.get("id", 0))
			if not ((AuthManager and AuthManager.is_admin() and hid >= 1 and hid <= 110) or _is_pickable_hero_id(hid)) or hid in selected_hero_ids: continue
			if half3.size() < 8:
				half3.append(h)
			elif half4.size() < 8:
				half4.append(h)
			if half3.size() >= 8 and half4.size() >= 8:
				break
		slot2["candidateHeroes"] = half3
		var cids2: Array[int] = []
		for c in half3: cids2.append(int(c.get("id", 0)))
		slot2["candidateHeroIds"] = cids2

		slot3["candidateHeroes"] = half4
		var cids3: Array[int] = []
		for c in half4: cids3.append(int(c.get("id", 0)))
		slot3["candidateHeroIds"] = cids3

	# Admin được chọn toàn bộ tướng khả dụng ở ghế của mình.
	if AuthManager and AuthManager.is_admin():
		var admin_seat := NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 else 1
		var admin_slot_idx := _find_draft_slot_index(admin_seat)
		if admin_slot_idx >= 0:
			var admin_pool: Array[Dictionary] = []
			var admin_ids: Array[int] = []
			for hero in full_available_heroes_pool:
				var hero_id := int(hero.get("id", 0))
				if not selected_hero_ids.has(hero_id) and not HeroDatabase.is_hero_unavailable_for_mode(hero_id, current_mode_id):
					admin_pool.append(hero)
					admin_ids.append(hero_id)
			draft_slots[admin_slot_idx]["candidateHeroes"] = admin_pool
			draft_slots[admin_slot_idx]["candidateHeroIds"] = admin_ids

# HB101-110-20261228: tuong chon duoc thuong la 1-50 + Hong Bang 101-110
# (server cap be/so huu); admin thay toan bo 1-110.
func _is_pickable_hero_id(hid: int) -> bool:
	return (hid >= 1 and hid <= 50) or (hid >= 101 and hid <= 110)

func _sanitize_pool_ids(raw: Array) -> Array[int]:
	var out: Array[int] = []
	for cid in raw:
		if not (cid is int or cid is float):
			continue
		var hid := int(cid)
		if hid < 1 or hid > 110 or out.has(hid):
			continue
		if HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
			continue
		out.append(hid)
	return out

func _pool_heroes_from_ids(ids: Array) -> Array[Dictionary]:
	# FREE-TUAN-BE-CHON-20261228: giu nguyen tap be server cap, chi gan
	# co free/so huu + dua free tuan len dau (on dinh theo thu tu server).
	var free_part: Array[Dictionary] = []
	var rest_part: Array[Dictionary] = []
	var free_ids: Array = HeroDatabase.get_weekly_free_hero_ids() if HeroDatabase else []
	for hid in _sanitize_pool_ids(ids):
		if hid in selected_hero_ids and not is_player_locked:
			continue
		var h: Dictionary = HeroDatabase.get_hero(hid) if HeroDatabase else {}
		if not h.is_empty():
			var flagged: Dictionary = HeroDatabase.annotate_hero_pick_flags(h, free_ids)
			if bool(flagged.get("is_weekly_free", false)):
				free_part.append(flagged)
			else:
				rest_part.append(flagged)
	return free_part + rest_part

# Chỉ hiện tướng trong bể máy chủ cấp cho ghế mình. Chưa tới lượt/chưa nhận
# bể thì trả rỗng (lưới trống + dòng chờ), tuyệt đối không hiện toàn bộ
# danh tướng làm "xem trước" vì bấm vào sẽ bị báo không trong bể.
func _get_preview_pool() -> Array[Dictionary]:
	if _server_pool_received:
		return _pool_heroes_from_ids(my_candidate_hero_ids)
	if is_network_mode or _server_state_received:
		return []
	return HeroDatabase.filter_heroes_for_mode(available_heroes, current_mode_id)


# LE-BO-THE45: phan loai loi choi tu chu ky nang, do kho tu do phuc tap chu (khong suc manh)
func _hero_style(hero: Dictionary) -> String:
	var t := HeroDatabase.get_skill_details(int(hero.get("id", 0))).to_lower()
	if "hồi máu" in t or "đồng minh" in t or "bảo vệ" in t: return "Hỗ trợ"
	if "giảm sát thương" in t or "né" in t or "khiên" in t or "miễn" in t: return "Phòng thủ"
	if "rút bài" in t or "phán xét" in t or "bỏ bài" in t or "đổi" in t: return "Mưu"
	return "Tấn công"
func _hero_difficulty(hero: Dictionary) -> String:
	var n := HeroDatabase.get_skill_details(int(hero.get("id", 0))).length()
	return "Dễ chơi" if n <= 220 else ("Vừa" if n <= 420 else "Khó")
func _load_fav_recent() -> void:
	var cfg := ConfigFile.new()
	if cfg.load("user://hero_favorites.cfg") == OK:
		_fav_hero_ids = cfg.get_value("heroes", "favorites", [])
		_recent_hero_ids = cfg.get_value("heroes", "recent", [])
func _save_fav_recent() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("heroes", "favorites", _fav_hero_ids)
	cfg.set_value("heroes", "recent", _recent_hero_ids)
	cfg.save("user://hero_favorites.cfg")
func _matches_style(hero: Dictionary) -> bool:
	var hid := int(hero.get("id", 0))
	match draft_filter_style:
		"Tất cả": return true
		"Yêu thích": return hid in _fav_hero_ids
		"Gần đây": return hid in _recent_hero_ids
		"Dễ chơi", "Vừa", "Khó": return _hero_difficulty(hero) == draft_filter_style
		_: return _hero_style(hero) == draft_filter_style
func _refresh_suggestion() -> void:
	if not is_instance_valid(_suggest_lbl): return
	var picks: Array[String] = []
	for h in available_heroes:
		if picks.size() >= 3: break
		if int(h.get("id", 0)) in _recent_hero_ids or int(h.get("id", 0)) in _fav_hero_ids:
			picks.append("%s (%s)" % [h.get("name", ""), "tướng tủ của bạn"])
	if picks.is_empty():
		for h in available_heroes:
			if picks.size() >= 3: break
			if _hero_difficulty(h) == "Dễ chơi":
				picks.append("%s (%s, dễ làm quen)" % [h.get("name", ""), _hero_style(h)])
	_suggest_lbl.text = "Gợi ý: " + " · ".join(picks) if not picks.is_empty() else "Gợi ý: chạm thẻ tướng để xem tuyệt kỹ"

func _hero_matches_draft_filter(hero: Dictionary) -> bool:
	if HeroDatabase.is_hero_unavailable_for_mode(int(hero.get("id", 0)), current_mode_id):
		return false
	if draft_filter_faction != "Tất cả":
		# be_tuong100_4phe25_v1: lọc theo phe bể 100 (4 phe x 25); tướng chưa vào
		# bể mới thì giữ phe roster hiện tại, tướng ngoài bể server vẫn không hiện.
		var fac := HeroDatabase.get_hero_pool_faction(int(hero.get("id", 0)))
		if fac.is_empty():
			fac = str(hero.get("faction", "")).strip_edges()
		if fac != draft_filter_faction:
			return false
	if not _matches_style(hero):
		return false
	var q := draft_search_query.strip_edges()
	if q.is_empty():
		return true
	if q.to_lower() in ["free", "free tuần", "miễn phí", "miễn phí tuần", "mien phi", "mien phi tuan"]:
		return int(hero.get("id", 0)) in HeroDatabase.get_weekly_free_hero_ids()
	var hid := int(hero.get("id", 0))
	if q.is_valid_int():
		return q.to_int() == hid
	var text := "%s %s %s %s" % [hero.get("name", ""), hero.get("faction", ""), HeroDatabase.get_hero_pool_faction(hid), HeroDatabase.get_skill_details(hid)]
	return VietnameseSearch.matches(text, q)

func _apply_hero_grid_filters() -> void:
	var has_candidate := false
	var has_match := false
	for hid_key in hero_card_nodes.keys():
		var card := hero_card_nodes[hid_key] as Control
		if not is_instance_valid(card):
			continue
		var hid_val := int(hid_key)
		if hid_val in selected_hero_ids and (not is_player_locked or available_heroes.size() > 1):
			card.visible = false
			card.mouse_filter = Control.MOUSE_FILTER_IGNORE
			continue
		has_candidate = true
		var matched := _hero_matches_draft_filter(HeroDatabase.get_hero(hid_val))
		has_match = has_match or matched
		card.visible = matched
		card.mouse_filter = Control.MOUSE_FILTER_STOP if matched else Control.MOUSE_FILTER_IGNORE

	if is_instance_valid(draft_empty_hint):
		draft_empty_hint.visible = has_candidate and not has_match

func _rebuild_hero_grid(heroes_to_show: Array[Dictionary]) -> void:
	heroes_to_show = HeroDatabase.filter_heroes_for_mode(heroes_to_show, current_mode_id)
	available_heroes = heroes_to_show
	if draft_pool_title_lbl and is_instance_valid(draft_pool_title_lbl):
		# BE0-2V2-KHAN-20261228: be chua ve khong hien "(0 TUONG)".
		var free_in_pool: int = 0
		for fh in heroes_to_show:
			if bool(fh.get("is_weekly_free", false)):
				free_in_pool += 1
		var _admin_note := " • ADMIN ĐỦ 100" if (AuthManager and AuthManager.is_admin()) else ""
		draft_pool_title_lbl.text = ("BỂ TƯỚNG CỦA BẠN (%d TƯỚNG • %d MIỄN PHÍ TUẦN)%s • Chạm thẻ để xem tuyệt kỹ:"% [heroes_to_show.size(), free_in_pool, _admin_note]) if not heroes_to_show.is_empty() else "BỂ TƯỚNG CỦA BẠN • Chờ máy chủ cấp bể:"
	_refresh_free_week_strip()
	if hero_wait_lbl and is_instance_valid(hero_wait_lbl):
		if heroes_to_show.is_empty() and not is_player_locked:
			hero_wait_lbl.text = "⏳ Đang đồng bộ bể tướng từ máy chủ — đang xin lại bể của bạn..." if _is_my_turn() else "⏳ Bể tướng của bạn hiện khi tới lượt chọn"
		hero_wait_lbl.visible = ((not _is_my_turn() and not is_player_locked and current_mode_id in ["2v2", "brawl_weekly","boss_coop","guild_boss_solo"]) or heroes_to_show.is_empty()) and not (_draft_short and not heroes_to_show.is_empty())
	if hero_grid_scroll and is_instance_valid(hero_grid_scroll):
		hero_grid_scroll.visible = not heroes_to_show.is_empty()
	if not is_instance_valid(hero_grid_scroll): return
	var grid = hero_grid_scroll.get_child(0) as GridContainer
	if not is_instance_valid(grid): return
	for c in grid.get_children():
		c.queue_free()
	hero_card_nodes.clear()
	for hero in available_heroes:
		var card = _create_hero_grid_card(hero)
		grid.add_child(card)
		hero_card_nodes[hero["id"]] = card
	_apply_hero_grid_filters()

	# Nếu người chơi đã khóa tướng, ưu tiên hiển thị và soi chính tướng đã chọn của mình
	if is_player_locked:
		var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
		var own_idx := _find_draft_slot_index(my_seat_num)
		var own_hero: Dictionary = draft_slots[own_idx].get("chosenHero", {}) if own_idx >= 0 else {}
		if own_hero is Dictionary and not own_hero.is_empty():
			_inspect_hero(own_hero)
		elif not heroes_to_show.is_empty():
			_inspect_hero(heroes_to_show[0])
		return

	if heroes_to_show.is_empty():
		return

	var cur_id := int(inspecting_hero.get("id", 0)) if inspecting_hero is Dictionary else 0
	var inspect_valid := false
	if cur_id > 0 and not cur_id in selected_hero_ids:
		for h in heroes_to_show:
			if int(h.get("id", 0)) == cur_id:
				inspect_valid = true
				break

	if not inspect_valid:
		var first_cand := _get_first_available_candidate()
		if not first_cand.is_empty():
			_inspect_hero(first_cand)
		elif not available_heroes.is_empty():
			_inspect_hero(available_heroes[0])

func _show_fallback_candidate_pool() -> void:
	# Không tự chế bể dự phòng: bể tự chế khác bể máy chủ nên tướng hiện ra
	# bấm vào bị báo "không nằm trong bể tướng của bạn". Chưa có bể thì
	# lưới trống, chờ máy chủ cấp đúng bể của ghế mình.
	_rebuild_hero_grid(_get_preview_pool())
	if hero_wait_lbl and is_instance_valid(hero_wait_lbl):
		hero_wait_lbl.text = "⏳ Đang đồng bộ bể tướng của bạn từ máy chủ..."
		hero_wait_lbl.visible = not (_draft_short and is_instance_valid(hero_grid_scroll) and hero_grid_scroll.visible)

func _get_anonymous_slot_name(slot_idx: int) -> String:
	if slot_idx < 0 or slot_idx >= draft_slots.size():
		return "Người chơi"
	var s = draft_slots[slot_idx]
	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	var s_num = int(s.get("seatNumber", slot_idx + 1))
	var is_me = bool(s.get("isPlayer", false)) or (s_num == my_seat_num)
	var uname = str(s.get("userName", "")).strip_edges()
	var display_name = uname if not uname.is_empty() else ("Người chơi %d" % s_num)
	if bool(s.get("isAdmin", false)):
		display_name = "[ADMIN] " + display_name

	if is_me:
		return "BẠN (%s)" % display_name

	if current_mode_id in ["boss_coop", "guild_boss_solo"]:
		return "%s (Boss)" % display_name if s_num == (2 if current_mode_id == "guild_boss_solo" else 4) else ("%s (Khiêu chiến)" % display_name if current_mode_id == "guild_boss_solo" else "%s (Đồng minh)" % display_name)

	# Phe của người chơi
	var my_is_dragon = _fallback_is_dragon(my_seat_num)
	for local_s in draft_slots:
		if bool(local_s.get("isPlayer", false)) or int(local_s.get("seatNumber", 0)) == my_seat_num:
			my_is_dragon = _slot_is_dragon(local_s, my_seat_num)
			break

	var is_ally = (_slot_is_dragon(s, s_num) == my_is_dragon)
	if is_ally:
		return "%s (Đồng minh)" % display_name
	return "%s (Đối thủ)" % display_name

func _build_ui() -> void:
	# 1. Nền màn hình chính: tranh Sơn Hà + gradient + trống đồng + hạt lửa
	var bg_art := TextureRect.new()
	bg_art.texture = preload("res://assets/ui/son_ha_background.webp")
	bg_art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg_art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	bg_art.mouse_filter = MOUSE_FILTER_IGNORE
	bg_art.scale = Vector2(1.04, 1.04)
	bg_art.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	add_child(bg_art)
	var bg_shade := _v_gradient(Color("#04150fb8"), Color("#020d08f5"))
	bg_shade.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	add_child(bg_shade)
	var bg_glow := _v_gradient(Color("#d9a44114"), Color(0, 0, 0, 0))
	bg_glow.set_anchors_and_offsets_preset(PRESET_TOP_WIDE)
	bg_glow.offset_bottom = 220
	add_child(bg_glow)
	var drum := TextureRect.new()
	drum.texture = preload("res://icon.png")
	drum.modulate = Color(1.0, 0.85, 0.45, 0.07)
	drum.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	drum.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	drum.mouse_filter = MOUSE_FILTER_IGNORE
	drum.set_anchors_preset(PRESET_CENTER_RIGHT)
	drum.offset_left = -560
	drum.offset_right = -40
	drum.offset_top = -260
	drum.offset_bottom = 260
	add_child(drum)
	if not _reduced_motion():
		drum.pivot_offset = Vector2(260, 260)
		var drum_tw := drum.create_tween().set_loops()
		drum_tw.tween_property(drum, "rotation", TAU, 140.0).from(0.0)
		for i in range(16):
			var ember := ColorRect.new()
			var ember_size := randf_range(2.0, 4.5)
			ember.size = Vector2(ember_size, ember_size)
			ember.color = Color(1.0, randf_range(0.72, 0.88), 0.35, randf_range(0.18, 0.5))
			ember.mouse_filter = MOUSE_FILTER_IGNORE
			ember.anchor_left = randf()
			ember.anchor_right = ember.anchor_left
			ember.anchor_top = randf()
			ember.anchor_bottom = ember.anchor_top
			add_child(ember)
			var rise := randf_range(46.0, 110.0)
			var drift := randf_range(-26.0, 26.0)
			var duration := randf_range(3.2, 6.0)
			var ember_tw := ember.create_tween().set_loops()
			ember_tw.tween_property(ember, "offset_top", -rise, duration).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
			ember_tw.parallel().tween_property(ember, "offset_left", drift, duration).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
			ember_tw.parallel().tween_property(ember, "modulate:a", 0.15, duration)
			ember_tw.tween_property(ember, "offset_top", 0.0, duration).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
			ember_tw.parallel().tween_property(ember, "offset_left", 0.0, duration).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
			ember_tw.parallel().tween_property(ember, "modulate:a", 1.0, duration)

	# 2. Header Bar (y: 0..56)
	_build_header()

	# 3. Thân chọn tướng: Vương Triều dùng khu riêng, không hiển thị ghế khác.
	var body_hbox = HBoxContainer.new()
	_draft_body = body_hbox
	body_hbox.set_anchors_preset(PRESET_FULL_RECT)
	body_hbox.offset_left = 14
	body_hbox.offset_right = -14
	body_hbox.offset_top = 68
	body_hbox.offset_bottom = -10
	body_hbox.add_theme_constant_override("separation", 10)
	add_child(body_hbox)

	if current_mode_id.begins_with("dynasty_"):
		var role_scroll := ScrollContainer.new()
		role_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
		var role_column := _build_dynasty_role_column()
		role_column.custom_minimum_size.x = 0
		role_column.size_flags_horizontal = SIZE_EXPAND_FILL
		role_scroll.add_child(role_column)
		_draft_roster = role_scroll
	else:
		_draft_roster = _build_left_slots_column()
	_draft_roster.custom_minimum_size.x = 204
	body_hbox.add_child(_draft_roster)
	# Cột Giữa: Lưới Danh Tướng Khả Dụng (Expand)
	var center_col = _build_center_grid_column()
	_draft_center_col = center_col
	center_col.size_flags_horizontal = SIZE_EXPAND_FILL
	body_hbox.add_child(center_col)

	# Cột Phải: Soi Tuyệt Kỹ & Khóa Tướng (width: 256px)
	var right_col = _build_right_inspect_column()
	right_inspect_panel = right_col
	right_col.custom_minimum_size = Vector2(256, 0)
	body_hbox.add_child(right_col)
	_draft_roster_strip = HBoxContainer.new()
	_draft_roster_strip.set_anchors_and_offsets_preset(PRESET_TOP_WIDE)
	_draft_roster_strip.offset_left = 14
	_draft_roster_strip.offset_right = -14
	_draft_roster_strip.offset_top = 60
	add_child(_draft_roster_strip)
	_draft_footer = HBoxContainer.new()
	_draft_footer.set_anchors_and_offsets_preset(PRESET_BOTTOM_WIDE)
	_draft_footer.offset_left = 14
	_draft_footer.offset_right = -14
	_draft_footer.offset_top = -60
	_draft_footer.offset_bottom = -8
	_draft_footer.add_theme_constant_override("separation", 8)
	add_child(_draft_footer)
	_draft_detail_button = Button.new()
	_draft_detail_button.text = "Kỹ năng"
	_draft_detail_button.toggle_mode = true
	_draft_detail_button.custom_minimum_size.x = 100
	_draft_detail_button.add_theme_stylebox_override("normal", _footer_tab_style(false))
	_draft_detail_button.add_theme_stylebox_override("hover", _footer_tab_style(false))
	_draft_detail_button.add_theme_stylebox_override("pressed", _footer_tab_style(true))
	_draft_detail_button.add_theme_stylebox_override("hover_pressed", _footer_tab_style(true))
	_draft_detail_button.add_theme_color_override("font_color", Color("#f2e9d0"))
	_draft_detail_button.add_theme_color_override("font_pressed_color", Color("#14291c"))
	_attach_button_motion(_draft_detail_button)
	_draft_detail_button.toggled.connect(_update_draft_inspector_visibility.unbind(1))
	_draft_footer.add_child(_draft_detail_button)
	var _footer_spacer := Control.new()
	_footer_spacer.size_flags_horizontal = SIZE_EXPAND_FILL
	_footer_spacer.mouse_filter = MOUSE_FILTER_IGNORE
	_draft_footer.add_child(_footer_spacer)
	if current_mode_id.begins_with("dynasty_"):
		_draft_role_button = Button.new()
		_draft_role_button.text = "Vai trò"
		_draft_role_button.toggle_mode = true
		_draft_role_button.add_theme_stylebox_override("normal", _footer_tab_style(false))
		_draft_role_button.add_theme_stylebox_override("hover", _footer_tab_style(false))
		_draft_role_button.add_theme_stylebox_override("pressed", _footer_tab_style(true))
		_draft_role_button.add_theme_stylebox_override("hover_pressed", _footer_tab_style(true))
		_draft_role_button.add_theme_color_override("font_color", Color("#f2e9d0"))
		_draft_role_button.add_theme_color_override("font_pressed_color", Color("#14291c"))
		_attach_button_motion(_draft_role_button)
		_draft_role_button.toggled.connect(_draft_roster.set_visible)
		_draft_role_button.toggled.connect(func(visible_now: bool):
			if visible_now:
				_draft_detail_button.button_pressed = false)
		_draft_detail_button.toggled.connect(func(visible_now: bool):
			if visible_now:
				_draft_role_button.button_pressed = false)
		_draft_footer.add_child(_draft_role_button)
	resized.connect(_layout_draft)
	get_window().size_changed.connect(_layout_draft)
	hero_grid_scroll.resized.connect(_layout_draft_grid)
	_layout_draft()
	_update_dynasty_draft_ui()
	var shot_args := OS.get_cmdline_user_args() + OS.get_cmdline_args()
	if not _reduced_motion() and "--screenshot-hero-select" not in shot_args:
		var entrance_tw := create_tween().set_parallel(true)
		var entrance_index := 0
		for column in body_hbox.get_children():
			if column is Control:
				var ctrl := column as Control
				ctrl.modulate.a = 0.0
				entrance_tw.tween_property(ctrl, "modulate:a", 1.0, 0.5).set_delay(0.08 + float(entrance_index) * 0.12)
				entrance_index += 1

func _resize_hero_canvas() -> void:
	if not is_inside_tree():
		return
	var window_size := get_window().size
	if window_size.x < 320 or window_size.y < 180:
		window_size = Vector2i(get_viewport_rect().size)
	var height := clampi(window_size.y, 360, 720)
	var target := Vector2i(roundi(float(window_size.x) * height / maxf(1, window_size.y)), height)
	if get_window().content_scale_size != target:
		get_window().content_scale_size = target
	_hero_canvas_ready = true
	if is_instance_valid(_draft_body):
		_layout_draft.call_deferred()

func _exit_tree() -> void:
	if is_instance_valid(get_window()):
		get_window().content_scale_size = _hero_original_canvas

# Kho thap: don tim kiem + nut loc vao 1 hang cuon ngang; kho cao tra ve 2 hang cu.
func _set_filter_compact(short: bool) -> void:
	if not is_instance_valid(_draft_filter_scroll) or not is_instance_valid(_draft_filter_box):
		return
	if short == _draft_filter_compact_active:
		_draft_filter_scroll.visible = short
		if is_instance_valid(_draft_filter_row):
			_draft_filter_row.visible = not short
		if is_instance_valid(_draft_style_row):
			_draft_style_row.visible = not short
		if is_instance_valid(_suggest_lbl):
			_suggest_lbl.visible = not short
		return
	_draft_filter_compact_active = short
	if short:
		if is_instance_valid(_draft_search_edit):
			_draft_search_edit.reparent(_draft_filter_box, false)
		for fac_key in ["Tất cả", "Hồng Bàng", "Thăng Long", "Đông A", "Cận Đại"]:
			var fac_btn := draft_faction_buttons.get(fac_key) as Button
			if is_instance_valid(fac_btn):
				fac_btn.reparent(_draft_filter_box, false)
		for style_key in ["Tất cả", "Dễ chơi", "Tấn công", "Phòng thủ", "Hỗ trợ", "Mưu", "Yêu thích", "Gần đây"]:
			var style_btn := _style_buttons.get(style_key) as Button
			if is_instance_valid(style_btn):
				style_btn.reparent(_draft_filter_box, false)
	else:
		if is_instance_valid(_draft_search_edit) and is_instance_valid(_draft_filter_row):
			_draft_search_edit.reparent(_draft_filter_row, false)
		for fac_key in ["Tất cả", "Hồng Bàng", "Thăng Long", "Đông A", "Cận Đại"]:
			var fac_btn := draft_faction_buttons.get(fac_key) as Button
			if is_instance_valid(fac_btn) and is_instance_valid(_draft_filter_row):
				fac_btn.reparent(_draft_filter_row, false)
		for style_key in ["Tất cả", "Dễ chơi", "Tấn công", "Phòng thủ", "Hỗ trợ", "Mưu", "Yêu thích", "Gần đây"]:
			var style_btn := _style_buttons.get(style_key) as Button
			if is_instance_valid(style_btn) and is_instance_valid(_draft_style_row):
				style_btn.reparent(_draft_style_row, false)
	_draft_filter_scroll.visible = short
	if is_instance_valid(_draft_filter_row):
		_draft_filter_row.visible = not short
	if is_instance_valid(_draft_style_row):
		_draft_style_row.visible = not short
	if is_instance_valid(_suggest_lbl):
		_suggest_lbl.visible = not short

func _layout_draft() -> void:
	var compact := size.x < 1090 or get_window().size.y < 560 or UIScaleManager.is_mobile_mode()
	# Kho thap dien thoai ngang 844x390/932x430: uu tien luoi tuong >=45% chieu cao.
	var short := (size.y > 0 and size.y < 560) or get_window().size.y < 560
	_draft_short = short
	if is_instance_valid(_draft_header):
		_draft_header.offset_bottom = 52 if short else 60  # LAN-C: nut Roi 44 + le 8
	if is_instance_valid(_draft_timer_box):
		_draft_timer_box.custom_minimum_size = Vector2(84, 44) if short else Vector2(104, 44)
	if is_instance_valid(_draft_roster_strip):
		_draft_roster_strip.offset_top = 54 if short else 60
	_set_filter_compact(short)
	if is_instance_valid(_draft_filter_scroll):
		_draft_filter_scroll.custom_minimum_size.y = 44.0  # LAN-C: dich cham >=44
	if is_instance_valid(_draft_center_col):
		(_draft_center_col as VBoxContainer).add_theme_constant_override("separation", 4 if short else 6)
	if is_instance_valid(dynasty_phase_label):
		# Trang thai "VUA dang chon tuong" da o header; an dong rieng o kho thap.
		dynasty_phase_label.visible = not short
	if is_instance_valid(draft_pool_title_lbl):
		draft_pool_title_lbl.visible = not short
	if is_instance_valid(hero_grid_scroll):
		hero_grid_scroll.custom_minimum_size.y = clampf(minf(size.y * 0.45, size.y - 200.0), 120.0, 230.0) if short else 0.0  # LAN-C: tran theo than con lai
	if is_instance_valid(_free_week_strip):
		_free_week_strip.visible = not short  # LAN-C: kho thap an dai (truoc bi cat 26px, nut Thu lai 26px)
		_free_week_strip.custom_minimum_size.y = 46
		var _fw_sb := _free_week_strip.get_theme_stylebox("panel") as StyleBoxFlat
		if _fw_sb != null:
			_fw_sb.content_margin_top = 1.0 if short else 3.0
			_fw_sb.content_margin_bottom = 1.0 if short else 3.0
	if is_instance_valid(_free_week_lbl):
		_free_week_lbl.autowrap_mode = TextServer.AUTOWRAP_OFF if short else TextServer.AUTOWRAP_WORD_SMART
		_free_week_lbl.clip_text = short
		_free_week_lbl.max_lines_visible = 1 if short else -1
		_free_week_lbl.add_theme_font_size_override("font_size", 10 if short else 11)
	if is_instance_valid(_free_week_count_lbl):
		_free_week_count_lbl.custom_minimum_size = Vector2(104, 0) if short else Vector2(158, 40)
		_free_week_count_lbl.clip_text = short
		_free_week_count_lbl.add_theme_font_size_override("font_size", 10 if short else 11)
	if is_instance_valid(_free_week_retry_btn):
		_free_week_retry_btn.custom_minimum_size = Vector2(72, 44)
	if is_instance_valid(hero_wait_lbl):
		# Kho thap + luoi dang hien: trang thai cho da o header, an dong nay de
		# luoi tuong giu >=45% chieu cao ma khong tran than man 844x390.
		if short and is_instance_valid(hero_grid_scroll) and hero_grid_scroll.visible:
			hero_wait_lbl.visible = false
		hero_wait_lbl.custom_minimum_size.y = 16 if short else 28
		hero_wait_lbl.autowrap_mode = TextServer.AUTOWRAP_OFF if short else TextServer.AUTOWRAP_WORD_SMART
		hero_wait_lbl.clip_text = short
	if is_instance_valid(draft_empty_hint):
		draft_empty_hint.custom_minimum_size.y = 44
	# Mobile ngang (Thành chốt): lưới 50% trái, chân dung 25% giữa, skill 25% phải.
	_draft_body.offset_left = 10 if compact else 14
	_draft_body.offset_right = -10 if compact else -14
	_draft_body.add_theme_constant_override("separation", 8 if compact else 10)
	if is_instance_valid(_draft_center_col):
		_draft_center_col.size_flags_stretch_ratio = 1.0
		_draft_center_col.custom_minimum_size.x = 0
	if is_instance_valid(_draft_inspect_split):
		_draft_inspect_split.vertical = not compact
		_draft_inspect_split.add_theme_constant_override("separation", 8 if compact else 6)
	for col in [_draft_profile_col, _draft_skill_col]:
		if is_instance_valid(col):
			col.add_theme_constant_override("separation", 3 if compact else 5)
			col.size_flags_horizontal = SIZE_EXPAND_FILL
			col.size_flags_vertical = SIZE_EXPAND_FILL
			col.size_flags_stretch_ratio = 1.0
			col.custom_minimum_size.x = 0
	_draft_body.offset_top = 54 if short else 68
	_draft_body.offset_bottom = -52 if short else (-62 if compact else -10)
	_draft_footer.offset_top = -48 if short else (-56 if compact else -60)  # LAN-C: nut chan 44 + le 4
	_draft_footer.offset_bottom = -4 if short else (-6 if compact else -8)
	_draft_footer.offset_left = 10 if compact else 14
	_draft_footer.offset_right = -10 if compact else -14
	_draft_footer.visible = compact
	_draft_roster_strip.visible = compact and _draft_role_button == null
	if _draft_role_button != null:
		_draft_roster.custom_minimum_size.x = 204
		_draft_roster.visible = not compact or _draft_role_button.button_pressed
	else:
		var roster_parent: Control = _draft_roster_strip if compact else _draft_body
		if _draft_roster.get_parent() != roster_parent:
			_draft_roster.reparent(roster_parent, false)
			roster_parent.move_child(_draft_roster, 0)
		(_draft_roster as BoxContainer).vertical = not compact
		_draft_roster_title.visible = not compact
		if is_instance_valid(_draft_roster_divider):
			_draft_roster_divider.visible = not compact
		_draft_roster.custom_minimum_size.x = 0 if compact else 204
		_draft_roster.size_flags_horizontal = SIZE_EXPAND_FILL if compact else SIZE_FILL
		for slot in left_slot_nodes:
			slot.panel.custom_minimum_size.y = 38 if short else (52 if compact else 96)
			slot.panel.size_flags_horizontal = SIZE_EXPAND_FILL
			slot.avatar.get_parent().visible = not short
			slot.avatar.get_parent().custom_minimum_size = Vector2(22, 24) if compact else Vector2(42, 54)
			if slot.has("margin") and is_instance_valid(slot.margin):
				slot.margin.add_theme_constant_override("margin_top", 2 if short else 5)
				slot.margin.add_theme_constant_override("margin_bottom", 2 if short else 5)
			if slot.has("status") and is_instance_valid(slot.status):
				slot.status.visible = not short
	if compact and _draft_role_button == null:
		# Thân bắt đầu dưới đáy thật của dải ghế (nội dung ghế cao hơn min-size),
		# tránh khung ghế đè dòng DANH TƯỚNG KHẢ DỤNG trên điện thoại ngang.
		var strip_h := maxf(38.0 if short else 44.0, _draft_roster_strip.get_combined_minimum_size().y)
		_draft_body.offset_top = (54.0 if short else 58.0) + strip_h + 4.0
	right_inspect_panel.custom_minimum_size.x = 0 if compact else 256
	right_inspect_panel.size_flags_horizontal = SIZE_EXPAND_FILL
	right_inspect_panel.size_flags_stretch_ratio = 1.0
	if is_instance_valid(_draft_inspect_avatar_frame):
		_draft_inspect_avatar_frame.custom_minimum_size = (Vector2(150, 176) if size.y >= 560 else (Vector2(80, 88) if size.y >= 430 else Vector2(66, 70))) if compact else Vector2(158, 196)
	if is_instance_valid(inspect_skill_desc_lbl):
		inspect_skill_desc_lbl.add_theme_font_size_override("normal_font_size", 12 if compact else 13)
		inspect_skill_desc_lbl.add_theme_font_size_override("bold_font_size", 12 if compact else 13)
		inspect_skill_desc_lbl.add_theme_constant_override("line_separation", 2 if compact else 2)
	if is_instance_valid(inspect_skill_title_lbl):
		inspect_skill_title_lbl.add_theme_font_size_override("font_size", 12 if compact else 14)
		inspect_skill_title_lbl.add_theme_color_override("font_color", Color("#ffd86b"))
	if is_instance_valid(inspect_sub_lbl):
		inspect_sub_lbl.add_theme_font_size_override("font_size", 11 if compact else 11)
	if is_instance_valid(inspect_title_lbl):
		inspect_title_lbl.add_theme_font_size_override("font_size", 16 if compact else 20)
	if is_instance_valid(_draft_inspect_divider):
		_draft_inspect_divider.visible = not compact or size.y >= 560
	if is_instance_valid(draft_pool_title_lbl):
		draft_pool_title_lbl.add_theme_font_size_override("font_size", 11 if compact else 13)
		draft_pool_title_lbl.custom_minimum_size.y = 14 if compact else 18
	if is_instance_valid(_draft_search_edit):
		_draft_search_edit.custom_minimum_size = Vector2(150, 44) if short else (Vector2(118, 44) if compact else Vector2(144, 44))
		_draft_search_edit.size_flags_horizontal = SIZE_FILL if short else SIZE_EXPAND_FILL
		_draft_search_edit.add_theme_font_size_override("font_size", 11 if short else (12 if compact else 14))
	for fac_key in draft_faction_buttons.keys():
		var fac_btn := draft_faction_buttons[fac_key] as Button
		if is_instance_valid(fac_btn):
			fac_btn.custom_minimum_size = Vector2(62, 44) if short else (Vector2(66, 44) if compact else Vector2(76, 44))
			fac_btn.add_theme_font_size_override("font_size", 11 if short else (12 if compact else 14))
	for style_key in _style_buttons.keys():
		var style_btn := _style_buttons[style_key] as Button
		if is_instance_valid(style_btn):
			style_btn.custom_minimum_size = Vector2(58, 44) if short else Vector2(66, 44)
			style_btn.add_theme_font_size_override("font_size", 11 if short else 12)
	# Thành phán chữ compact hơi to: giảm đồng bộ toàn màn, giữ đích chạm và hierarchy.
	if is_instance_valid(draft_title_lbl):
		draft_title_lbl.add_theme_font_size_override("font_size", 14 if short else (16 if compact else 20))
		draft_title_lbl.custom_minimum_size.x = 120 if short else 140
	if is_instance_valid(draft_status_lbl):
		draft_status_lbl.add_theme_font_size_override("font_size", 11 if short else (12 if compact else 15))
	if is_instance_valid(turn_timer_lbl):
		turn_timer_lbl.add_theme_font_size_override("font_size", 13 if short else (15 if compact else 19))
	if is_instance_valid(draft_exit_btn):
		# CUM-C-20261231: nut Roi luon nhin thay, ke ca dien thoai ngang kho thap.
		draft_exit_btn.visible = true
		draft_exit_btn.custom_minimum_size = Vector2(62, 44)  # LAN-C: nut Roi >=44 moi kho
		draft_exit_btn.add_theme_font_size_override("font_size", 11)
	if is_instance_valid(_draft_exit_spacer):
		_draft_exit_spacer.visible = true
	if is_instance_valid(hero_wait_lbl):
		hero_wait_lbl.add_theme_font_size_override("font_size", 12 if compact else 12)
	if is_instance_valid(role_info_lbl):
		role_info_lbl.add_theme_font_size_override("font_size", 12 if compact else 13)
	if is_instance_valid(_draft_skill_details):
		_draft_skill_details.add_theme_font_size_override("font_size", 12 if compact else 11)
	if is_instance_valid(_draft_detail_button):
		_draft_detail_button.add_theme_font_size_override("font_size", 13 if compact else 14)
		_draft_detail_button.custom_minimum_size = Vector2(88, 44) if short else (Vector2(96, 48) if compact else Vector2(100, 48))
	if is_instance_valid(_draft_role_button):
		_draft_role_button.add_theme_font_size_override("font_size", 13 if compact else 14)
		_draft_role_button.custom_minimum_size = Vector2(88, 44) if short else (Vector2(96, 48) if compact else Vector2(0, 48))
	if is_instance_valid(lock_in_btn):
		lock_in_btn.add_theme_font_size_override("font_size", 15 if compact else 15)
	for slot in left_slot_nodes:
		var team_label := slot.get("team") as Label
		var player_label := slot.get("player") as Label
		var hero_label := slot.get("hero_name") as Label
		var status_label := slot.get("status") as Label
		if is_instance_valid(team_label):
			team_label.add_theme_font_size_override("font_size", 11 if compact else 11)
		if is_instance_valid(player_label):
			player_label.add_theme_font_size_override("font_size", 11 if compact else 11)
		if is_instance_valid(hero_label):
			hero_label.add_theme_font_size_override("font_size", 12 if compact else 14)
		if is_instance_valid(status_label):
			status_label.add_theme_font_size_override("font_size", 11 if compact else 11)
	for card_key in hero_card_nodes.keys():
		var hero_card := hero_card_nodes[card_key] as Control
		if is_instance_valid(hero_card):
			hero_card.custom_minimum_size = Vector2(104, 104) if compact else Vector2(128, 172)
			var card_name_label := hero_card.get_meta("name_label", null) as Label
			var card_faction_label := hero_card.get_meta("faction_label", null) as Label
			var card_skill_label := hero_card.get_meta("skill_label", null) as Label
			if is_instance_valid(card_name_label):
				# Tên dài (Triệu Quang Phục) phải hiện trọn: đo font thật, co dần tới sàn 8.
				var name_size := 12 if compact else 14
				var name_font := card_name_label.get_theme_font("font")
				var name_max_w := 92.0 if compact else 108.0
				while name_size > 10 and name_font.get_string_size(card_name_label.text, HORIZONTAL_ALIGNMENT_LEFT, -1, name_size).x > name_max_w:
					name_size -= 1
				card_name_label.add_theme_font_size_override("font_size", name_size)
			# Thành chốt: thẻ trái compact chỉ tên + sen máu + hình; thế lực/skill đã có cột giữa/phải.
			if is_instance_valid(card_faction_label):
				card_faction_label.visible = not compact
				card_faction_label.add_theme_font_size_override("font_size", 10)
			if is_instance_valid(card_skill_label):
				card_skill_label.visible = not compact
				card_skill_label.add_theme_font_size_override("font_size", 10)
			var info_box := hero_card.get_meta("info_box", null) as VBoxContainer
			if is_instance_valid(info_box):
				info_box.offset_top = -24 if compact else -76
				info_box.offset_bottom = -4 if compact else -8
				info_box.offset_left = 6 if compact else 11
				info_box.offset_right = -6 if compact else -9
			var lotus_box := hero_card.get_meta("lotus_box", null) as HBoxContainer
			if is_instance_valid(lotus_box):
				lotus_box.offset_top = 4 if compact else 7
				for lotus_rect in lotus_box.get_children():
					(lotus_rect as Control).custom_minimum_size = Vector2(8, 8) if compact else Vector2(11, 11)
	if _draft_compact != compact:
		_draft_skill_details.button_pressed = true
	var actions_parent: Control = _draft_footer if compact else _draft_inspect_actions
	if lock_in_btn.get_parent() != actions_parent:
		lock_in_btn.reparent(actions_parent, false)
	lock_in_btn.size_flags_horizontal = SIZE_SHRINK_END if compact else SIZE_EXPAND_FILL
	lock_in_btn.custom_minimum_size = Vector2(220, 44) if short else (Vector2(240, 48) if compact else Vector2(0, 48))
	_draft_compact = compact
	_update_draft_inspector_visibility()
	_layout_draft_grid()

func _layout_draft_grid() -> void:
	var grid := hero_grid_scroll.get_child(0) as GridContainer
	if _draft_compact:
		grid.add_theme_constant_override("h_separation", 6)
		grid.add_theme_constant_override("v_separation", 6)
		grid.columns = clampi(floori((hero_grid_scroll.size.x - 4.0) / 112.0), 1, 8)
		# GIAM-GIAO-DIEN-CUM-B-20261228: the tuong cao theo khung cuon de lap than man,
		# khong con nua duoi trong (2 hang vua khung o 844x390/932x430).
		if hero_grid_scroll.size.y > 120.0:
			var card_h := clampf((hero_grid_scroll.size.y - 6.0) * 0.5, 84.0 if _draft_short else 104.0, 168.0)
			for card_key in hero_card_nodes.keys():
				var hero_card := hero_card_nodes[card_key] as Control
				if is_instance_valid(hero_card):
					hero_card.custom_minimum_size.y = card_h
	else:
		grid.columns = clampi(floori((hero_grid_scroll.size.x - 12.0) / 130.0), 1, 6)

func _update_draft_inspector_visibility() -> void:
	var can_inspect := not current_mode_id.begins_with("dynasty_") or _is_my_turn() or is_player_locked
	_draft_detail_button.disabled = not can_inspect
	right_inspect_panel.visible = can_inspect and (not _draft_compact or _draft_detail_button.button_pressed)

func _build_dynasty_role_column() -> Control:
	var col = VBoxContainer.new()
	col.custom_minimum_size.x = 204
	col.add_theme_constant_override("separation", 8)
	var title = Label.new()
	title.text = "VAI TRÒ CỦA BẠN"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 16)
	title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	col.add_child(title)
	dynasty_seat_label = Label.new()
	dynasty_seat_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	dynasty_seat_label.add_theme_font_size_override("font_size", 14)
	dynasty_seat_label.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)
	dynasty_seat_label.text = "VỊ TRÍ CỦA BẠN: GHẾ %d"% (NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 else 1)
	col.add_child(dynasty_seat_label)
	dynasty_role_description = RichTextLabel.new()
	dynasty_role_description.name = "RoleInstructions"
	dynasty_role_description.bbcode_enabled = true
	dynasty_role_description.custom_minimum_size.y = 200
	dynasty_role_description.size_flags_vertical = SIZE_EXPAND_FILL
	dynasty_role_description.add_theme_font_size_override("normal_font_size", 14)
	col.add_child(dynasty_role_description)
	var king_panel = PanelContainer.new()
	king_panel.custom_minimum_size.y = 300
	var style = StyleBoxFlat.new()
	style.bg_color = Color("#0a241ae6")
	style.border_color = Color("#d9a441")
	style.set_border_width_all(1)
	style.set_corner_radius_all(16)
	style.shadow_color = Color(0,0,0,0.45)
	style.shadow_size = 16
	style.shadow_offset = Vector2(0,6)
	style.set_content_margin_all(10)
	king_panel.add_theme_stylebox_override("panel", style)
	col.add_child(king_panel)
	var king_box = VBoxContainer.new()
	king_box.add_theme_constant_override("separation", 6)
	king_panel.add_child(king_box)
	var king_title = Label.new()
	king_title.text = "TƯỚNG CỦA VUA"
	king_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	king_title.add_theme_font_size_override("font_size", 15)
	king_title.add_theme_color_override("font_color", DynastyRoleInfo.get_color("KING"))
	king_box.add_child(king_title)
	king_hero_portrait = TextureRect.new()
	king_hero_portrait.custom_minimum_size.y = 105
	king_hero_portrait.size_flags_vertical = SIZE_EXPAND_FILL
	king_hero_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	king_hero_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	king_box.add_child(king_hero_portrait)
	king_hero_name_label = Label.new()
	king_hero_name_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	king_hero_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	king_hero_name_label.add_theme_font_size_override("font_size", 14)
	king_hero_name_label.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	king_box.add_child(king_hero_name_label)
	king_hero_skill_label = Label.new()
	king_hero_skill_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	king_hero_skill_label.vertical_alignment = VERTICAL_ALIGNMENT_TOP
	king_hero_skill_label.add_theme_font_size_override("font_size", 12)
	king_hero_skill_label.add_theme_color_override("font_color", Color(0.88, 0.94, 1.0, 0.95))
	king_hero_skill_label.text = "Kỹ năng của Vua sẽ hiện sau khi Vua khóa tướng."
	king_box.add_child(king_hero_skill_label)
	return col

func _get_king_slot() -> Dictionary:
	for slot in draft_slots:
		if str(slot.get("role", "")) == "KING":
			return slot
	return {}

func _can_reveal_draft_hero(slot: Dictionary) -> bool:
	var own_seat: int = NetworkClient.my_seat if NetworkClient else 1
	return (current_mode_id in ["boss_coop", "guild_boss_solo"] and int(slot.get("seatNumber",0)) == (2 if current_mode_id == "guild_boss_solo" else 4)) or int(slot.get("seatNumber", 0)) == own_seat or (current_mode_id.begins_with("dynasty_") and str(slot.get("role", "")) == "KING" and bool(slot.get("isLocked", false)))

func _update_dynasty_draft_ui() -> void:
	if not current_mode_id.begins_with("dynasty_"):
		return
	if is_instance_valid(dynasty_role_description):
		dynasty_role_description.text = DynastyRoleInfo.instructions(my_role, draft_slots.size())
	if is_instance_valid(dynasty_seat_label):
		var own_seat := NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 else 1
		dynasty_seat_label.text = "VỊ TRÍ CỦA BẠN: GHẾ %d"% own_seat
	var king_slot := _get_king_slot()
	var king_locked := bool(king_slot.get("isLocked", false))
	var phase_text := "VUA đang chọn tướng"
	if king_locked:
		phase_text = "Đang chờ những người khác chọn tướng" if my_role == "KING" else "Đang chờ bạn và những người khác chọn tướng"
	if is_instance_valid(dynasty_phase_label):
		dynasty_phase_label.text = "[center]%s[/center]"% DynastyRoleInfo.colorize(phase_text)
	if is_instance_valid(draft_status_lbl):
		draft_status_lbl.text = phase_text
		draft_status_lbl.add_theme_color_override("font_color", DynastyRoleInfo.get_color("KING") if not king_locked else COLOR_GOLD_ACCENT)
	if is_instance_valid(hero_wait_lbl):
		hero_wait_lbl.hide()
	if is_instance_valid(role_info_lbl):
		role_info_lbl.hide()
	if is_instance_valid(right_inspect_panel):
		_update_draft_inspector_visibility()
	if is_instance_valid(king_hero_name_label):
		var hero = king_slot.get("chosenHero", {})
		if king_locked and hero is Dictionary and not hero.is_empty():
			king_hero_name_label.text = str(hero.get("name", ""))
			king_hero_name_label.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
			var king_hid := int(hero.get("id", 0))
			var king_skin_id := str(king_slot.get("skinId", king_slot.get("skin_id", "default"))).strip_edges()
			if king_skin_id.is_empty():
				king_skin_id = "default"
			if HeroDatabase and HeroDatabase.has_method("get_avatar_texture_for_skin"):
				king_hero_portrait.texture = HeroDatabase.get_avatar_texture_for_skin(hero.get("avatarPath", ""), king_hid, king_skin_id)
			elif HeroDatabase:
				king_hero_portrait.texture = HeroDatabase.get_avatar_texture(hero.get("avatarPath", ""))
			else:
				king_hero_portrait.texture = null
			if is_instance_valid(king_hero_skill_label):
				var hero_id := int(hero.get("id", 0))
				var skill_summary := HeroDatabase.get_skill_summary(hero_id) if HeroDatabase and hero_id > 0 else "Kỹ năng chưa có dữ liệu"
				var skill_details := HeroDatabase.get_skill_details(hero_id) if HeroDatabase and hero_id > 0 else ""
				king_hero_skill_label.text = "%s\n%s"% [skill_summary if not skill_summary.is_empty() else "Kỹ năng", skill_details if not skill_details.is_empty() else "Chưa có mô tả kỹ năng."]
		else:
			king_hero_name_label.text = "VUA chưa chọn tướng"
			king_hero_name_label.add_theme_color_override("font_color", DynastyRoleInfo.get_color("KING"))
			king_hero_portrait.texture = null
			if is_instance_valid(king_hero_skill_label):
				king_hero_skill_label.text = "Kỹ năng của Vua sẽ hiện sau khi Vua khóa tướng."

func _build_header() -> void:
	var header = PanelContainer.new()
	_draft_header = header
	header.set_anchors_preset(PRESET_TOP_WIDE)
	header.offset_bottom = 60
	var h_style = StyleBoxFlat.new()
	h_style.bg_color = Color("#0a241af2")
	h_style.border_width_bottom = 1
	h_style.border_color = Color("#d9a441")
	header.add_theme_stylebox_override("panel", h_style)
	add_child(header)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 14)
	margin.add_theme_constant_override("margin_right", 14)
	margin.add_theme_constant_override("margin_top", 4)
	margin.add_theme_constant_override("margin_bottom", 4)
	header.add_child(margin)

	var hbox = HBoxContainer.new()
	hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	margin.add_child(hbox)

	# Tiêu đề game
	var title = Label.new()
	draft_title_lbl = title
	title.text = "Chọn tướng · " + _mode_display_name()
	title.custom_minimum_size.x = 140
	title.size_flags_horizontal = SIZE_EXPAND_FILL
	title.clip_text = true
	title.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	title.tooltip_text = title.text
	title.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	hbox.add_child(title)

	var spacer1 = Control.new()
	spacer1.size_flags_horizontal = SIZE_FILL
	hbox.add_child(spacer1)

	# Trạng thái lượt chọn
	draft_status_lbl = Label.new()
	draft_status_lbl.text = "⏳ Đang chuẩn bị lượt chọn tướng 1..%d..."% draft_slots.size()
	draft_status_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	draft_status_lbl.add_theme_font_size_override("font_size", 15)
	draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)
	draft_status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	draft_status_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	draft_status_lbl.clip_text = true
	draft_status_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	hbox.add_child(draft_status_lbl)

	var spacer2 = Control.new()
	spacer2.size_flags_horizontal = SIZE_FILL
	hbox.add_child(spacer2)

	# Đồng hồ đếm ngược lượt chọn
	var timer_box = PanelContainer.new()
	_draft_timer_box = timer_box
	timer_box.custom_minimum_size = Vector2(104, 44)
	var tb_style = StyleBoxFlat.new()
	tb_style.bg_color = Color("#071711")
	tb_style.border_width_left = 1
	tb_style.border_width_top = 1
	tb_style.border_width_right = 1
	tb_style.border_width_bottom = 1
	tb_style.border_color = COLOR_GOLD_PRIMARY
	tb_style.corner_radius_top_left = 999
	tb_style.corner_radius_top_right = 999
	tb_style.corner_radius_bottom_right = 999
	tb_style.corner_radius_bottom_left = 999
	timer_box.add_theme_stylebox_override("panel", tb_style)
	hbox.add_child(timer_box)

	var tb_hbox = HBoxContainer.new()
	tb_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	timer_box.add_child(tb_hbox)

	turn_timer_lbl = Label.new()
	turn_timer_lbl.text = "⏳ 40s"
	turn_timer_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	turn_timer_lbl.add_theme_font_size_override("font_size", 19)
	turn_timer_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	tb_hbox.add_child(turn_timer_lbl)

	var exit_spacer := Control.new()
	_draft_exit_spacer = exit_spacer
	exit_spacer.custom_minimum_size = Vector2(10, 0)
	hbox.add_child(exit_spacer)

	# Nút Rời Phòng / Hủy (tách khỏi đồng hồ + xác nhận trước khi thoát)
	var exit_btn = Button.new()
	draft_exit_btn = exit_btn
	exit_btn.custom_minimum_size = Vector2(62, 44)
	exit_btn.text = "Rời"
	exit_btn.tooltip_text = "Rời phòng chọn tướng"
	exit_btn.add_theme_font_size_override("font_size", 11)
	_style_cancel_small_btn(exit_btn)
	exit_btn.pressed.connect(_on_exit_pressed)
	hbox.add_child(exit_btn)

func _build_left_slots_column() -> Control:
	var col := BoxContainer.new()
	col.vertical = true
	col.add_theme_constant_override("separation", 6)

	var title = Label.new()
	_draft_roster_title = title
	title.text = "THỨ TỰ CHỌN (#1 → #%d):"% draft_slots.size()
	title.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	title.add_theme_font_size_override("font_size", 12)
	title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	col.add_child(title)
	_draft_roster_divider = _ornament_divider(150)
	col.add_child(_draft_roster_divider)

	left_slot_nodes.clear()
	for i in range(draft_slots.size()):
		var slot_data = draft_slots[i]
		var slot_panel = PanelContainer.new()
		slot_panel.custom_minimum_size = Vector2(0, 96 if draft_slots.size() <= 4 else 72)

		var sp_style = StyleBoxFlat.new()
		sp_style.bg_color = Color("#0a241ae6")
		sp_style.set_border_width_all(1)
		sp_style.border_color = COLOR_GOLD_ACCENT if str(slot_data.get("role", "")) == "KING" else Color("#55705a88")
		sp_style.set_corner_radius_all(12)
		sp_style.shadow_color = Color(0, 0, 0, 0.4)
		sp_style.shadow_size = 10
		sp_style.shadow_offset = Vector2(0, 4)
		slot_panel.add_theme_stylebox_override("panel", sp_style)
		col.add_child(slot_panel)

		var s_margin = MarginContainer.new()
		s_margin.add_theme_constant_override("margin_left", 6)
		s_margin.add_theme_constant_override("margin_right", 6)
		s_margin.add_theme_constant_override("margin_top", 5)
		s_margin.add_theme_constant_override("margin_bottom", 5)
		slot_panel.add_child(s_margin)

		var s_vbox = VBoxContainer.new()
		s_vbox.add_theme_constant_override("separation", 3)
		s_margin.add_child(s_vbox)

		# Row 1: Team tag + Seat + Player title
		var r1_hbox = HBoxContainer.new()
		s_vbox.add_child(r1_hbox)

		var team_lbl = Label.new()
		var slot_is_dragon := _slot_is_dragon(slot_data, int(slot_data.get("seatNumber", i + 1)))
		team_lbl.text = "VƯƠNG" if str(slot_data.get("role", "")) == "KING" else ("LONG" if slot_is_dragon else "PHỤNG")
		team_lbl.add_theme_font_size_override("font_size", 11)
		team_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT if str(slot_data.get("role", "")) == "KING" else (COLOR_DRAGON_CYAN if slot_is_dragon else COLOR_PHOENIX_RED))
		team_lbl.visible = current_mode_id not in ["boss_coop", "guild_boss_solo"]
		r1_hbox.add_child(team_lbl)

		var seat_lbl = Label.new()
		seat_lbl.text = _get_anonymous_slot_name(i)
		seat_lbl.add_theme_font_size_override("font_size", 11)
		seat_lbl.add_theme_color_override("font_color", Color(0.9, 0.95, 1.0, 1.0) if slot_data["isPlayer"] else Color.WHITE)
		seat_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
		seat_lbl.clip_text = true
		seat_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		r1_hbox.add_child(seat_lbl)

		# Row 2: Avatar + Hero Name + Status
		var r2_hbox = HBoxContainer.new()
		r2_hbox.add_theme_constant_override("separation", 6)
		s_vbox.add_child(r2_hbox)

		var av_panel = PanelContainer.new()
		av_panel.custom_minimum_size = Vector2(42, 54)
		var av_style = StyleBoxFlat.new()
		av_style.bg_color = Color("#071711")
		av_style.border_color = Color("#c9a65c88")
		av_style.set_border_width_all(1)
		av_style.set_corner_radius_all(10)
		av_style.set_content_margin_all(0)
		av_panel.add_theme_stylebox_override("panel", av_style)
		av_panel.clip_contents = true

		var av_bg = TextureRect.new()
		av_bg.set_anchors_preset(Control.PRESET_FULL_RECT)
		av_bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		av_bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		av_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
		av_bg.texture = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
		av_panel.add_child(av_bg)

		var av_rect = TextureRect.new()
		av_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
		av_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		av_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		av_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var def_tex = HeroDatabase.get_avatar_texture("") if HeroDatabase else null
		if def_tex: av_rect.texture = def_tex
		av_rect.modulate = Color(1.0, 1.0, 1.0, 0.4)
		av_panel.add_child(av_rect)
		r2_hbox.add_child(av_panel)

		var info_v = VBoxContainer.new()
		info_v.size_flags_horizontal = SIZE_EXPAND_FILL
		info_v.alignment = BoxContainer.ALIGNMENT_CENTER
		r2_hbox.add_child(info_v)

		var hero_name_l = Label.new()
		hero_name_l.text = "Chưa chọn..."
		hero_name_l.clip_text = true
		hero_name_l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		hero_name_l.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
		hero_name_l.add_theme_font_size_override("font_size", 14)
		hero_name_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
		info_v.add_child(hero_name_l)

		var status_l = Label.new()
		status_l.text = "⏳ Chờ lượt..."
		status_l.clip_text = true
		status_l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		status_l.add_theme_font_size_override("font_size", 11)
		status_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
		info_v.add_child(status_l)

		left_slot_nodes.append({
			"panel": slot_panel,
			"margin": s_margin,
			"style": sp_style,
			"team": team_lbl,
			"player": seat_lbl,
			"avatar": av_rect,
			"bg": av_bg,
			"hero_name": hero_name_l,
			"status": status_l,
			"data": slot_data
		})

	return col


# FREE-TUAN-CAN-PHE-20261228: dai 4 phe + dem nguoc server, Thử lại >=44.
func _build_free_week_strip(col: VBoxContainer) -> void:
	_free_week_strip = PanelContainer.new()
	_free_week_strip.name = "FreeWeekStrip"
	_free_week_strip.custom_minimum_size = Vector2(0, 46)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("#071711e6")
	sb.border_color = Color("#d9a441")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 10
	sb.content_margin_right = 8
	sb.content_margin_top = 3
	sb.content_margin_bottom = 3
	_free_week_strip.add_theme_stylebox_override("panel", sb)
	col.add_child(_free_week_strip)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	_free_week_strip.add_child(row)
	_free_week_lbl = Label.new()
	_free_week_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	_free_week_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_free_week_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_free_week_lbl.clip_text = false
	_free_week_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	_free_week_lbl.add_theme_font_size_override("font_size", 11)
	_free_week_lbl.add_theme_color_override("font_color", Color("#ffedb9"))
	row.add_child(_free_week_lbl)
	_free_week_count_lbl = Label.new()
	_free_week_count_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_free_week_count_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_free_week_count_lbl.autowrap_mode = TextServer.AUTOWRAP_OFF
	_free_week_count_lbl.clip_text = false
	_free_week_count_lbl.custom_minimum_size = Vector2(158, 40)
	_free_week_count_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	_free_week_count_lbl.add_theme_font_size_override("font_size", 11)
	_free_week_count_lbl.add_theme_color_override("font_color", Color("#b8f0d8"))
	row.add_child(_free_week_count_lbl)
	_free_week_retry_btn = Button.new()
	_free_week_retry_btn.text = "Thử lại"
	_free_week_retry_btn.custom_minimum_size = Vector2(72, 44)
	_free_week_retry_btn.add_theme_font_size_override("font_size", 12)
	_free_week_retry_btn.pressed.connect(_on_free_week_retry_pressed)
	row.add_child(_free_week_retry_btn)
	_free_week_timer = Timer.new()
	_free_week_timer.wait_time = 1.0
	_free_week_timer.timeout.connect(_refresh_free_week_strip)
	add_child(_free_week_timer)
	_free_week_timer.start()
	_refresh_free_week_strip()

func _refresh_free_week_strip() -> void:
	if not is_instance_valid(_free_week_lbl) or not HeroDatabase:
		return
	var st: Dictionary = HeroDatabase.get_free_week_state()
	var ids: Array = st.get("heroIds", [])
	var counts: Dictionary = st.get("factionCounts", {})
	var usable := 0
	for hid_value in ids:
		if not HeroDatabase.is_hero_unavailable_for_mode(int(hid_value), current_mode_id):
			usable += 1
	var status := str(st.get("status", "local"))
	var head := "MIỄN PHÍ TUẦN · %d tướng" % ids.size()
	var missing: Array = st.get("missingFactions", [])
	if missing.is_empty():
		for fac_name in ["Hồng Bàng", "Thăng Long", "Đông A", "Cận Đại"]:
			if int(counts.get(fac_name, 0)) == 0:
				missing.append(fac_name)
	if bool(st.get("balanced", false)):
		head += " · cân phe chuẩn"
	elif not missing.is_empty():
		head += " · %s đang thiếu tướng khả dụng" % ", ".join(missing)
	elif status == "server":
		head += " · chưa cân phe chuẩn"
	elif status != "balanced":
		head += " · đang đồng bộ cân phe"
	_free_week_lbl.text = "%s\nHồng Bàng %d · Thăng Long %d · Đông A %d · Cận Đại %d · dùng được %d/%d" % [head, int(counts.get("Hồng Bàng", 0)), int(counts.get("Thăng Long", 0)), int(counts.get("Đông A", 0)), int(counts.get("Cận Đại", 0)), usable, ids.size()]
	_free_week_count_lbl.text = str(st.get("countdownText", "Đang đồng bộ đếm ngược"))
	var remaining := int(st.get("remainingMs", -1))
	_free_week_count_lbl.add_theme_color_override("font_color", Color("#ffb3a0") if (status == "expired" or (remaining >= 0 and remaining < 3600000)) else Color("#b8f0d8"))
	if is_instance_valid(_free_week_retry_btn):
		_free_week_retry_btn.visible = not status in ["balanced", "server"]
		_free_week_retry_btn.disabled = _free_week_refreshing
	if status == "expired" and not _free_week_refreshing:
		_on_free_week_retry_pressed()

func _on_free_week_retry_pressed() -> void:
	if _free_week_refreshing or not AuthManager or not AuthManager.has_method("fetch_hero_catalog"):
		return
	_free_week_refreshing = true
	_refresh_free_week_strip()
	await AuthManager.fetch_hero_catalog(true)
	_free_week_refreshing = false
	_refresh_free_week_strip()
	_rebuild_hero_grid(_get_preview_pool())

func _build_center_grid_column() -> Control:
	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)
	if current_mode_id.begins_with("dynasty_"):
		dynasty_phase_label = RichTextLabel.new()
		dynasty_phase_label.name = "DraftPhaseNotice"
		dynasty_phase_label.bbcode_enabled = true
		dynasty_phase_label.fit_content = true
		dynasty_phase_label.scroll_active = false
		dynasty_phase_label.add_theme_font_size_override("normal_font_size", 24)
		col.add_child(dynasty_phase_label)

	draft_pool_title_lbl = Label.new()
	draft_pool_title_lbl.text = ("BỂ TƯỚNG CỦA BẠN (%d TƯỚNG) • Chạm thẻ để xem tuyệt kỹ:"% available_heroes.size()) if not available_heroes.is_empty() else "BỂ TƯỚNG CỦA BẠN • Chờ máy chủ cấp bể:"
	draft_pool_title_lbl.autowrap_mode = TextServer.AUTOWRAP_OFF
	draft_pool_title_lbl.clip_text = true
	draft_pool_title_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	draft_pool_title_lbl.custom_minimum_size.y = 18
	draft_pool_title_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	draft_pool_title_lbl.add_theme_font_size_override("font_size", 13)
	draft_pool_title_lbl.add_theme_color_override("font_color", Color("#ffedb9"))
	col.add_child(draft_pool_title_lbl)
	_build_free_week_strip(col)

	hero_wait_lbl = Label.new()
	hero_wait_lbl.text = "⏳ Đang đồng bộ bể tướng của bạn từ máy chủ — tướng ngoài bể sẽ không hiện"
	hero_wait_lbl.add_theme_font_size_override("font_size", 12)
	hero_wait_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	hero_wait_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hero_wait_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	hero_wait_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hero_wait_lbl.custom_minimum_size = Vector2(0, 28)
	hero_wait_lbl.visible = available_heroes.is_empty()
	col.add_child(hero_wait_lbl)

	# Thanh tìm kiếm & lọc Thế lực nhanh (Hồng Bàng / Thăng Long / Đông A / Cận Đại)
	var filter_row := HFlowContainer.new()
	_draft_filter_row = filter_row
	filter_row.add_theme_constant_override("h_separation", 6)
	col.add_child(filter_row)
	# LE-BO-THE45 hang loc loi choi/do kho/yeu thich + goi y mot dong
	_load_fav_recent()
	var style_row := HFlowContainer.new()
	_draft_style_row = style_row
	style_row.add_theme_constant_override("h_separation", 6)
	col.add_child(style_row)
	# Kho thap (<560px): tim kiem + loc phe + loc loi choi gop 1 hang cuon ngang.
	_draft_filter_scroll = ScrollContainer.new()
	_draft_filter_scroll.name = "DraftFilterScroll"
	_draft_filter_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_draft_filter_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	_draft_filter_scroll.custom_minimum_size.y = 40
	_draft_filter_scroll.size_flags_horizontal = SIZE_EXPAND_FILL
	_draft_filter_scroll.visible = false
	col.add_child(_draft_filter_scroll)
	_draft_filter_box = HBoxContainer.new()
	_draft_filter_box.add_theme_constant_override("separation", 6)
	_draft_filter_scroll.add_child(_draft_filter_box)
	for style_name in ["Tất cả", "Dễ chơi", "Tấn công", "Phòng thủ", "Hỗ trợ", "Mưu", "Yêu thích", "Gần đây"]:
		var sbtn := Button.new()
		sbtn.text = style_name
		sbtn.custom_minimum_size = Vector2(66, 44)
		sbtn.add_theme_font_size_override("font_size", 12)
		var s_str: String = style_name
		sbtn.pressed.connect(func():
			draft_filter_style = s_str
			for k in _style_buttons.keys():
				(_style_buttons[k] as Button).modulate = Color(1.25, 1.1, 0.7) if k == draft_filter_style else Color.WHITE
			_apply_hero_grid_filters()
			_refresh_suggestion()
		)
		_style_buttons[style_name] = sbtn
		style_row.add_child(sbtn)
	_suggest_lbl = Label.new()
	_suggest_lbl.add_theme_font_size_override("font_size", 12)
	_suggest_lbl.add_theme_color_override("font_color", Color("#ffedb9"))
	_suggest_lbl.clip_text = true
	col.add_child(_suggest_lbl)
	_refresh_suggestion()

	var search_edit := LineEdit.new()
	_draft_search_edit = search_edit
	search_edit.placeholder_text = "Tìm tướng, kỹ năng, phe hoặc ID"
	search_edit.clear_button_enabled = true
	search_edit.size_flags_horizontal = SIZE_EXPAND_FILL
	search_edit.custom_minimum_size = Vector2(144, 44)
	search_edit.add_theme_font_size_override("font_size", 14)
	var search_style := StyleBoxFlat.new()
	search_style.bg_color = Color("#071711e6")
	search_style.border_color = Color("#55705a")
	search_style.set_border_width_all(1)
	search_style.set_corner_radius_all(999)
	search_style.content_margin_left = 16
	search_style.content_margin_right = 16
	var search_focus := search_style.duplicate() as StyleBoxFlat
	search_focus.border_color = Color("#d9a441")
	search_edit.add_theme_stylebox_override("normal", search_style)
	search_edit.add_theme_stylebox_override("focus", search_focus)
	search_edit.add_theme_color_override("font_color", Color("#f2e9d0"))
	search_edit.add_theme_color_override("font_placeholder_color", Color("#8fa892"))
	search_edit.text_changed.connect(func(q: String):
		draft_search_query = q
		_apply_hero_grid_filters()
	)
	filter_row.add_child(search_edit)

	draft_faction_buttons.clear()
	for fac_name in ["Tất cả", "Hồng Bàng", "Thăng Long", "Đông A", "Cận Đại"]: # be_tuong100_4phe25_v1
		var fbtn := Button.new()
		fbtn.text = fac_name
		fbtn.custom_minimum_size = Vector2(76, 44)
		fbtn.add_theme_font_size_override("font_size", 14)
		var f_str: String = fac_name
		var _apply_pill_style := func(b: Button, active: bool) -> void:
			var sb := StyleBoxFlat.new()
			sb.bg_color = Color("#d9a441") if active else Color("#0e2a20e6")
			sb.border_color = Color("#ffedb9") if active else Color("#55705a")
			sb.set_border_width_all(1)
			sb.set_corner_radius_all(999)
			sb.content_margin_left = 12
			sb.content_margin_right = 12
			sb.shadow_color = Color(0, 0, 0, 0.3)
			sb.shadow_size = 6
			sb.shadow_offset = Vector2(0, 3)
			b.add_theme_stylebox_override("normal", sb)
			b.add_theme_stylebox_override("hover", sb)
			b.add_theme_stylebox_override("pressed", sb)
			b.add_theme_color_override("font_color", Color("#14291c") if active else Color("#f2e9d0"))
			b.add_theme_color_override("font_hover_color", Color("#14291c") if active else Color("#ffedb9"))
		_apply_pill_style.call(fbtn, fac_name == draft_filter_faction)
		_attach_button_motion(fbtn)
		fbtn.pressed.connect(func():
			AudioManager.play_card_select()
			draft_filter_faction = f_str
			for k in draft_faction_buttons.keys():
				_apply_pill_style.call(draft_faction_buttons[k], k == draft_filter_faction)
			_apply_hero_grid_filters()
		)
		draft_faction_buttons[fac_name] = fbtn
		filter_row.add_child(fbtn)

	draft_empty_hint = Button.new()
	draft_empty_hint.text = "Không có tướng phù hợp · Xóa bộ lọc"
	draft_empty_hint.size_flags_horizontal = SIZE_SHRINK_CENTER
	draft_empty_hint.custom_minimum_size = Vector2(220, 44)
	draft_empty_hint.hide()
	draft_empty_hint.pressed.connect(func():
		search_edit.clear()
		draft_search_query = ""
		draft_filter_style = "Tất cả"
		draft_faction_buttons["Tất cả"].pressed.emit()
		search_edit.grab_focus()
	)
	col.add_child(draft_empty_hint)

	var scroll = ScrollContainer.new()
	hero_grid_scroll = scroll
	scroll.size_flags_vertical = SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	col.add_child(scroll)

	var grid = GridContainer.new()
	grid.columns = 5
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)
	grid.size_flags_horizontal = SIZE_EXPAND_FILL
	scroll.add_child(grid)

	hero_card_nodes.clear()
	for hero in available_heroes:
		var card = _create_hero_grid_card(hero)
		grid.add_child(card)
		hero_card_nodes[hero["id"]] = card

	return col

func _notification(what: int) -> void:
	# Android Back: đường thoát thay nút Rời đã bỏ ở compact.
	if what == NOTIFICATION_WM_GO_BACK_REQUEST and not has_node("DraftConnectionAlert"):
		_on_exit_pressed()

func _input(event: InputEvent) -> void:
	if has_node("DraftConnectionAlert"):
		return
	if event.is_action_pressed("ui_cancel"):
		_on_exit_pressed()
		get_viewport().set_input_as_handled()
		return
	var target: ScrollContainer
	if (event is InputEventScreenTouch or (event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT)) and event.pressed:
		for candidate in [hero_grid_scroll, _draft_skill_scroll]:
			if is_instance_valid(candidate) and candidate.is_visible_in_tree() and candidate.get_global_rect().has_point(event.position):
				target = candidate
				break
	if _scroll_gesture.update(event, target):
		get_viewport().set_input_as_handled()

func _create_hero_grid_card(hero: Dictionary) -> Control:
	var hid = int(hero.get("id", 1))
	var is_free = bool(hero.get("is_weekly_free", false))
	var faction_name := str(hero.get("faction", ""))
	var faction_color: Color = HeroDatabase.get_faction_color(faction_name) if HeroDatabase else Color("#c9a65c")

	var card_btn = Button.new()
	card_btn.custom_minimum_size = Vector2(92, 78) if _draft_compact else Vector2(128, 172)
	card_btn.size_flags_horizontal = SIZE_EXPAND_FILL
	card_btn.accessibility_name = str(hero.get("name", "Tướng"))
	card_btn.pivot_offset = Vector2(64, 86)
	card_btn.focus_mode = Control.FOCUS_NONE
	card_btn.clip_contents = true
	card_btn.mouse_default_cursor_shape = CURSOR_POINTING_HAND

	var base_style = StyleBoxFlat.new()
	base_style.bg_color = Color("#0a1f16")
	base_style.set_border_width_all(1)
	base_style.border_color = Color("#ffedb9") if is_free else faction_color
	base_style.set_corner_radius_all(12)
	base_style.set_content_margin_all(0)
	base_style.shadow_color = Color(0, 0, 0, 0.45)
	base_style.shadow_size = 12
	base_style.shadow_offset = Vector2(0, 5)
	var hover_style = base_style.duplicate() as StyleBoxFlat
	hover_style.set_border_width_all(2)
	hover_style.border_color = Color("#ffedb9")
	hover_style.shadow_color = Color(0.85, 0.64, 0.25, 0.4)
	hover_style.shadow_size = 18
	card_btn.add_theme_stylebox_override("normal", base_style)
	card_btn.add_theme_stylebox_override("hover", hover_style)
	card_btn.add_theme_stylebox_override("pressed", base_style)
	card_btn.set_meta("base_border", base_style.border_color)

	var portrait := TextureRect.new()
	portrait.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	portrait.mouse_filter = MOUSE_FILTER_IGNORE
	var tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", "")) if HeroDatabase else null
	if tex: portrait.texture = tex
	else: # LE-BO-NANG-XIN-45-37 fallback focal co phong theo phe, the khong trong
		var focal_by_faction := {"Hồng Bàng": "res://assets/ui/focal_ho_so.png", "Thăng Long": "res://assets/ui/focal_tim_tran.png", "Đông A": "res://assets/ui/focal_danh_hieu.png", "Cận Đại": "res://assets/ui/focal_avatar.png"}
		var focal_path: String = str(focal_by_faction.get(faction_name, "res://assets/ui/empty_onboarding.png"))
		if ResourceLoader.exists(focal_path):
			portrait.texture = load(focal_path)
			portrait.modulate = Color(0.92, 0.98, 0.94, 0.92)
	card_btn.add_child(portrait)
	var gold_frame := Panel.new() # LE-BO-NANG-XIN-45-37 vien vang ngoc trong the
	gold_frame.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	gold_frame.offset_left = 3; gold_frame.offset_top = 3; gold_frame.offset_right = -3; gold_frame.offset_bottom = -3
	gold_frame.mouse_filter = MOUSE_FILTER_IGNORE
	var gf_s := StyleBoxFlat.new()
	gf_s.bg_color = Color.TRANSPARENT
	gf_s.border_color = Color(0.85, 0.64, 0.25, 0.55)
	gf_s.set_border_width_all(1); gf_s.set_corner_radius_all(10)
	gold_frame.add_theme_stylebox_override("panel", gf_s)
	card_btn.add_child(gold_frame)

	var top_grad := _v_gradient(Color(0, 0, 0, 0.42), Color(0, 0, 0, 0))
	top_grad.set_anchors_and_offsets_preset(PRESET_TOP_WIDE)
	top_grad.offset_bottom = 52
	card_btn.add_child(top_grad)
	var bottom_grad := _v_gradient(Color(0, 0, 0, 0), Color(0.01, 0.07, 0.045, 0.97))
	bottom_grad.set_anchors_and_offsets_preset(PRESET_BOTTOM_WIDE)
	bottom_grad.offset_top = -104
	card_btn.add_child(bottom_grad)
	var accent := ColorRect.new()
	accent.color = faction_color
	accent.set_anchors_and_offsets_preset(PRESET_LEFT_WIDE)
	accent.offset_right = 4
	accent.mouse_filter = MOUSE_FILTER_IGNORE
	card_btn.add_child(accent)

	var hp_stats: Dictionary = HeroDatabase.get_hero_hp_stats(hid) if (HeroDatabase and HeroDatabase.has_method("get_hero_hp_stats")) else {}
	var max_hp = int(hp_stats.get("max_hp", hero.get("maxHp", 440)))
	var start_hp = int(hp_stats.get("starting_hp", hero.get("starting_hp", hero.get("startingHp", max_hp))))
	var card_hero_lv = int(hp_stats.get("level", 1))
	var lotus_hbox = HBoxContainer.new()
	lotus_hbox.add_theme_constant_override("separation", 1)
	lotus_hbox.set_anchors_and_offsets_preset(PRESET_TOP_RIGHT)
	lotus_hbox.offset_left = -84
	lotus_hbox.offset_right = -7
	lotus_hbox.offset_top = 7
	lotus_hbox.alignment = BoxContainer.ALIGNMENT_END
	lotus_hbox.mouse_filter = MOUSE_FILTER_IGNORE
	card_btn.add_child(lotus_hbox)
	if max_hp > 10:
		var hp_chip := Label.new()
		hp_chip.text = ("%d/%d" % [start_hp, max_hp]) if start_hp < max_hp else ("%d HP" % max_hp)
		hp_chip.add_theme_font_size_override("font_size", 11)
		hp_chip.add_theme_color_override("font_color", Color("#ffedb9"))
		hp_chip.add_theme_color_override("font_outline_color", Color.BLACK)
		hp_chip.add_theme_constant_override("outline_size", 2)
		hp_chip.mouse_filter = MOUSE_FILTER_IGNORE
		lotus_hbox.add_child(hp_chip)
	else:
		var lotus_full_tex = load("res://assets/ui/lotus_full.png") if ResourceLoader.exists("res://assets/ui/lotus_full.png") else null
		var lotus_empty_tex = load("res://assets/ui/lotus_empty.png") if ResourceLoader.exists("res://assets/ui/lotus_empty.png") else null
		for i in range(max_hp):
			var l_rect = TextureRect.new()
			l_rect.custom_minimum_size = Vector2(11, 11)
			l_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			l_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			l_rect.mouse_filter = MOUSE_FILTER_IGNORE
			if i < start_hp:
				if lotus_full_tex: l_rect.texture = lotus_full_tex
			else:
				if lotus_empty_tex: l_rect.texture = lotus_empty_tex
				l_rect.modulate = Color(1, 1, 1, 0.75)
			lotus_hbox.add_child(l_rect)

	var is_owned_card: bool = bool(hero.get("is_owned", false)) and not (AuthManager and AuthManager.is_admin())
	var badge_top := 7
	if is_free:
		var free_badge = PanelContainer.new()
		free_badge.name = "FreeWeekBadge"
		free_badge.offset_left = 6
		free_badge.offset_top = badge_top
		var fb_s = StyleBoxFlat.new()
		fb_s.bg_color = Color("#8f1d12")
		fb_s.border_color = Color("#ffd76a")
		fb_s.set_border_width_all(1)
		fb_s.set_corner_radius_all(999)
		fb_s.content_margin_left = 6
		fb_s.content_margin_right = 6
		fb_s.content_margin_top = 2
		fb_s.content_margin_bottom = 2
		free_badge.add_theme_stylebox_override("panel", fb_s)
		free_badge.mouse_filter = MOUSE_FILTER_IGNORE
		card_btn.add_child(free_badge)
		var fb_lbl = Label.new()
		fb_lbl.text = "MIỄN PHÍ TUẦN"
		fb_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
		fb_lbl.add_theme_font_size_override("font_size", 10)
		fb_lbl.add_theme_color_override("font_color", Color("#ffe9a8"))
		fb_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		free_badge.add_child(fb_lbl)
		badge_top += 23
	if is_owned_card:
		var owned_badge = PanelContainer.new()
		owned_badge.name = "OwnedBadge"
		owned_badge.offset_left = 6
		owned_badge.offset_top = badge_top
		var ob_s = StyleBoxFlat.new()
		ob_s.bg_color = Color("#0e5c46")
		ob_s.border_color = Color("#b8f0d8")
		ob_s.set_border_width_all(1)
		ob_s.set_corner_radius_all(999)
		ob_s.content_margin_left = 6
		ob_s.content_margin_right = 6
		ob_s.content_margin_top = 2
		ob_s.content_margin_bottom = 2
		owned_badge.add_theme_stylebox_override("panel", ob_s)
		owned_badge.mouse_filter = MOUSE_FILTER_IGNORE
		card_btn.add_child(owned_badge)
		var ob_lbl = Label.new()
		ob_lbl.text = "✓ ĐÃ SỞ HỮU"
		ob_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
		ob_lbl.add_theme_font_size_override("font_size", 10)
		ob_lbl.add_theme_color_override("font_color", Color.WHITE)
		ob_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		owned_badge.add_child(ob_lbl)
		badge_top += 23

	if card_hero_lv >= 2:
		var lv_badge = PanelContainer.new()
		lv_badge.set_anchors_preset(Control.PRESET_TOP_LEFT)
		lv_badge.offset_left = 8
		lv_badge.offset_top = badge_top
		var lb_s = StyleBoxFlat.new()
		lb_s.bg_color = Color("#0a241ae6")
		lb_s.border_color = Color("#ffedb9")
		lb_s.set_border_width_all(1)
		lb_s.set_corner_radius_all(999)
		lb_s.content_margin_left = 7
		lb_s.content_margin_right = 7
		lb_s.content_margin_top = 2
		lb_s.content_margin_bottom = 2
		lv_badge.add_theme_stylebox_override("panel", lb_s)
		lv_badge.mouse_filter = MOUSE_FILTER_IGNORE
		card_btn.add_child(lv_badge)
		var lb_lbl = Label.new()
		lb_lbl.text = "Lv.2"
		lb_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
		lb_lbl.add_theme_font_size_override("font_size", 9)
		lb_lbl.add_theme_color_override("font_color", Color("#ffedb9"))
		lb_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lv_badge.add_child(lb_lbl)

	var info := VBoxContainer.new()
	info.set_anchors_and_offsets_preset(PRESET_BOTTOM_WIDE)
	info.offset_left = 11
	info.offset_right = -9
	info.offset_top = -76
	info.offset_bottom = -8
	info.add_theme_constant_override("separation", 2)
	info.mouse_filter = MOUSE_FILTER_IGNORE
	card_btn.add_child(info)

	var name_lbl = Label.new()
	name_lbl.text = str(hero.get("name", ""))
	name_lbl.clip_text = true
	name_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	name_lbl.tooltip_text = name_lbl.text
	name_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	name_lbl.add_theme_font_size_override("font_size", 14)
	name_lbl.add_theme_color_override("font_color", Color("#ffedb9"))
	name_lbl.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.85))
	name_lbl.add_theme_constant_override("shadow_offset_y", 1)
	info.add_child(name_lbl)

	var name_rule := ColorRect.new()
	name_rule.custom_minimum_size = Vector2(30, 2)
	name_rule.size_flags_horizontal = SIZE_SHRINK_BEGIN
	name_rule.color = Color("#d9a441")
	name_rule.mouse_filter = MOUSE_FILTER_IGNORE
	info.add_child(name_rule)

	var fac_lbl = Label.new()
	fac_lbl.text = faction_name
	fac_lbl.clip_text = true
	fac_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	fac_lbl.add_theme_font_size_override("font_size", 10)
	fac_lbl.add_theme_color_override("font_color", faction_color.lightened(0.35))
	info.add_child(fac_lbl)

	var skill_lbl = Label.new()
	skill_lbl.text = "%s"% HeroDatabase.get_skill_summary(hid)
	skill_lbl.clip_text = true
	skill_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	skill_lbl.tooltip_text = skill_lbl.text
	skill_lbl.add_theme_font_size_override("font_size", 10)
	skill_lbl.add_theme_color_override("font_color", Color("#efe6cfd9"))
	info.add_child(skill_lbl)
	card_btn.set_meta("info_box", info)
	card_btn.set_meta("lotus_box", lotus_hbox)
	card_btn.set_meta("name_label", name_lbl)
	card_btn.set_meta("faction_label", fac_lbl)
	card_btn.set_meta("skill_label", skill_lbl)

	var inner_frame := PanelContainer.new()
	var inner_style := StyleBoxFlat.new()
	inner_style.bg_color = Color(0, 0, 0, 0)
	inner_style.border_color = Color("#d9a44140")
	inner_style.set_border_width_all(1)
	inner_style.set_corner_radius_all(9)
	inner_frame.add_theme_stylebox_override("panel", inner_style)
	inner_frame.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	inner_frame.offset_left = 5
	inner_frame.offset_top = 5
	inner_frame.offset_right = -5
	inner_frame.offset_bottom = -5
	inner_frame.mouse_filter = MOUSE_FILTER_IGNORE
	card_btn.add_child(inner_frame)

	var card_shine := _h_gradient(Color(1, 1, 1, 0), Color(1, 1, 1, 0.28))
	card_shine.size = Vector2(46, 240)
	card_shine.position = Vector2(-100, -40)
	card_shine.rotation_degrees = 16.0
	card_btn.add_child(card_shine)

	card_btn.pressed.connect(func():
		if _scroll_gesture.dragging or (Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180):
			return
		AudioManager.play_card_select()
		var tween = card_btn.create_tween()
		tween.tween_property(card_btn, "scale", Vector2(1.04, 1.04), 0.08)
		tween.tween_property(card_btn, "scale", Vector2.ONE, 0.12)
		_inspect_hero(hero)
		if _draft_compact:
			_draft_detail_button.button_pressed = true
	)
	card_btn.mouse_entered.connect(func():
		if _reduced_motion():
			return
		card_btn.z_index = 5
		card_btn.pivot_offset = card_btn.size * 0.5
		portrait.pivot_offset = portrait.size * 0.5
		var tw := card_btn.create_tween().set_parallel(true)
		tw.tween_property(card_btn, "scale", Vector2(1.035, 1.035), 0.15).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		tw.tween_property(portrait, "scale", Vector2(1.08, 1.08), 0.22).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		card_shine.position.x = -100.0
		card_shine.modulate.a = 1.0
		card_shine.visible = true
		tw.tween_property(card_shine, "position:x", card_btn.size.x + 60.0, 0.5).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		tw.tween_property(card_shine, "modulate:a", 0.0, 0.18).set_delay(0.34)
		tw.tween_callback(func(): card_shine.visible = false)
	)
	card_btn.mouse_exited.connect(func():
		card_btn.z_index = 0
		card_shine.visible = false
		card_shine.position.x = -100.0
		if _reduced_motion():
			return
		var tw := card_btn.create_tween().set_parallel(true)
		tw.tween_property(card_btn, "scale", Vector2.ONE, 0.16).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
		tw.tween_property(portrait, "scale", Vector2.ONE, 0.2).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	)

	return card_btn

func _build_right_inspect_column() -> Control:
	var panel = PanelContainer.new()
	var p_style = StyleBoxFlat.new()
	p_style.bg_color = Color("#0a241ae6")
	p_style.set_border_width_all(1)
	p_style.border_color = Color("#d9a441")
	p_style.set_corner_radius_all(16)
	p_style.shadow_color = Color(0, 0, 0, 0.5)
	p_style.shadow_size = 22
	p_style.shadow_offset = Vector2(0, 8)
	panel.add_theme_stylebox_override("panel", p_style)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 10)
	margin.add_theme_constant_override("margin_right", 10)
	margin.add_theme_constant_override("margin_top", 10)
	margin.add_theme_constant_override("margin_bottom", 10)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 6)
	margin.add_child(vbox)
	_draft_inspect_actions = vbox
	# Compact: hai cột 25/25 (chân dung | skill); desktop xếp dọc như cũ.
	var split = BoxContainer.new()
	split.vertical = false
	split.add_theme_constant_override("separation", 8)
	split.size_flags_vertical = SIZE_EXPAND_FILL
	vbox.add_child(split)
	_draft_inspect_split = split
	var profile_col = VBoxContainer.new()
	profile_col.add_theme_constant_override("separation", 5)
	profile_col.size_flags_horizontal = SIZE_EXPAND_FILL
	profile_col.size_flags_stretch_ratio = 1.0
	split.add_child(profile_col)
	_draft_profile_col = profile_col
	var skill_col = VBoxContainer.new()
	skill_col.add_theme_constant_override("separation", 5)
	skill_col.size_flags_horizontal = SIZE_EXPAND_FILL
	skill_col.size_flags_stretch_ratio = 1.0
	split.add_child(skill_col)
	_draft_skill_col = skill_col

	# 1. Tên tướng lớn
	inspect_title_lbl = Label.new()
	inspect_title_lbl.text = "LÝ THƯỜNG KIỆT"
	inspect_title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	inspect_title_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	inspect_title_lbl.add_theme_font_size_override("font_size", 20)
	inspect_title_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	inspect_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	profile_col.add_child(inspect_title_lbl)
	_draft_inspect_divider = _ornament_divider(120)
	profile_col.add_child(_draft_inspect_divider)

	# 2. Phụ đề thế lực & tag
	inspect_sub_lbl = Label.new()
	inspect_sub_lbl.text = "Phe: Thăng Long • Máu: 532 • Võ: 92 • Trí: 88 • Chính: 76 • Thống: 95"
	inspect_sub_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	inspect_sub_lbl.add_theme_font_size_override("font_size", 11)
	inspect_sub_lbl.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
	inspect_sub_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	profile_col.add_child(inspect_sub_lbl)

	# 3. Avatar lớn
	var av_center = CenterContainer.new()
	profile_col.add_child(av_center)

	var av_frame = PanelContainer.new()
	_draft_inspect_avatar_frame = av_frame
	av_frame.custom_minimum_size = Vector2(158, 196)
	av_frame.clip_contents = true
	var af_s = StyleBoxFlat.new()
	af_s.bg_color = Color("#071711")
	af_s.set_border_width_all(1)
	af_s.border_color = Color("#d9a441")
	af_s.set_corner_radius_all(14)
	af_s.set_content_margin_all(0)
	af_s.shadow_color = Color(0.85, 0.64, 0.25, 0.3)
	af_s.shadow_size = 16
	af_s.shadow_offset = Vector2(0, 6)
	av_frame.add_theme_stylebox_override("panel", af_s)
	av_center.add_child(av_frame)

	var inspect_bg = TextureRect.new()
	inspect_bg.set_anchors_preset(PRESET_FULL_RECT)
	inspect_bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	inspect_bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	inspect_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inspect_bg.texture = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
	av_frame.add_child(inspect_bg)

	inspect_avatar_rect = TextureRect.new()
	inspect_avatar_rect.set_anchors_preset(PRESET_FULL_RECT)
	inspect_avatar_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	inspect_avatar_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	av_frame.add_child(inspect_avatar_rect)
	var inspect_grad := _v_gradient(Color(0, 0, 0, 0), Color(0.01, 0.07, 0.045, 0.85))
	inspect_grad.set_anchors_and_offsets_preset(PRESET_BOTTOM_WIDE)
	inspect_grad.offset_top = -80
	av_frame.add_child(inspect_grad)
	if not _reduced_motion(): # LE-BO-NANG-XIN-45-37 anh quet nhe panel phai
		var shine := _h_gradient(Color(1, 0.9, 0.6, 0), Color(1, 0.9, 0.6, 0.16))
		shine.set_anchors_and_offsets_preset(PRESET_LEFT_WIDE)
		shine.offset_left = -70; shine.offset_right = 0
		av_frame.add_child(shine)
		var shine_tw := shine.create_tween().set_loops()
		shine_tw.tween_property(shine, "offset_left", 190.0, 3.4).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
		shine_tw.tween_property(shine, "offset_left", -70.0, 0.01)
		shine_tw.tween_interval(2.2)

	# 4. Hàng Sen Máu Lớn
	inspect_lotus_container = HBoxContainer.new()
	inspect_lotus_container.alignment = BoxContainer.ALIGNMENT_CENTER
	inspect_lotus_container.add_theme_constant_override("separation", 4)
	profile_col.add_child(inspect_lotus_container)

	# 5. Khung Tuyệt Kỹ
	var skill_panel = PanelContainer.new()
	skill_panel.custom_minimum_size.y = 0
	skill_panel.size_flags_vertical = SIZE_EXPAND_FILL
	var sp_s = StyleBoxFlat.new()
	sp_s.bg_color = Color("#0e2a20e6")
	sp_s.set_border_width_all(1)
	sp_s.border_color = Color("#55705a88")
	sp_s.set_corner_radius_all(12)
	sp_s.shadow_color = Color(0, 0, 0, 0.35)
	sp_s.shadow_size = 10
	sp_s.shadow_offset = Vector2(0, 4)
	skill_panel.add_theme_stylebox_override("panel", sp_s)
	skill_col.add_child(skill_panel)

	role_info_lbl = Label.new()
	role_info_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	role_info_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	role_info_lbl.add_theme_font_size_override("font_size", 13)
	role_info_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	role_info_lbl.text = ""
	profile_col.add_child(role_info_lbl)

	var sp_margin = MarginContainer.new()
	sp_margin.add_theme_constant_override("margin_left", 10)
	sp_margin.add_theme_constant_override("margin_right", 10)
	sp_margin.add_theme_constant_override("margin_top", 8)
	sp_margin.add_theme_constant_override("margin_bottom", 8)
	skill_panel.add_child(sp_margin)

	var sp_vbox = VBoxContainer.new()
	sp_vbox.add_theme_constant_override("separation", 6)
	sp_vbox.size_flags_horizontal = SIZE_EXPAND_FILL
	sp_vbox.size_flags_vertical = SIZE_EXPAND_FILL
	var skill_scroll = ScrollContainer.new()
	skill_scroll.custom_minimum_size.y = 0
	_draft_skill_scroll = skill_scroll
	skill_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	skill_scroll.size_flags_vertical = SIZE_EXPAND_FILL
	skill_scroll.add_child(sp_vbox)
	sp_margin.add_child(skill_scroll)

	var view_row := HBoxContainer.new()
	view_row.name = "InspectViewRow"
	view_row.add_theme_constant_override("separation", 6)
	sp_vbox.add_child(view_row)
	var view_group := ButtonGroup.new()
	for view_spec in [["skills", "Kỹ năng"], ["ky_su", "Ký sử"]]:
		var view_btn := Button.new()
		view_btn.name = "InspectView_" + str(view_spec[0])
		view_btn.text = str(view_spec[1])
		view_btn.custom_minimum_size = Vector2(0, 44)
		view_btn.size_flags_horizontal = SIZE_EXPAND_FILL
		view_btn.toggle_mode = true
		view_btn.button_group = view_group
		view_btn.button_pressed = str(view_spec[0]) == _inspect_view
		view_btn.clip_text = true
		view_btn.mouse_default_cursor_shape = CURSOR_POINTING_HAND
		view_btn.add_theme_font_size_override("font_size", 13)
		var view_normal := StyleBoxFlat.new()
		view_normal.bg_color = Color("#123527")
		view_normal.border_color = Color("#55705a")
		view_normal.set_border_width_all(1)
		view_normal.set_corner_radius_all(10)
		var view_pressed := StyleBoxFlat.new()
		view_pressed.bg_color = Color("#d9a441")
		view_pressed.border_color = Color("#ffedb9")
		view_pressed.set_border_width_all(2)
		view_pressed.set_corner_radius_all(10)
		view_btn.add_theme_stylebox_override("normal", view_normal)
		view_btn.add_theme_stylebox_override("hover", view_normal)
		view_btn.add_theme_stylebox_override("pressed", view_pressed)
		view_btn.add_theme_stylebox_override("hover_pressed", view_pressed)
		view_btn.add_theme_color_override("font_color", Color("#f2e9d0"))
		view_btn.add_theme_color_override("font_pressed_color", Color("#14291c"))
		_attach_button_motion(view_btn)
		var captured_view: String = str(view_spec[0])
		view_btn.pressed.connect(func(): _set_inspect_view(captured_view))
		view_row.add_child(view_btn)
		if captured_view == "skills":
			_inspect_skill_view_btn = view_btn
		else:
			_inspect_ky_su_btn = view_btn
	inspect_skill_title_lbl = Label.new()
	inspect_skill_title_lbl.text = "TIẾN THOÁI"
	inspect_skill_title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	inspect_skill_title_lbl.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	inspect_skill_title_lbl.add_theme_font_size_override("font_size", 14)
	inspect_skill_title_lbl.add_theme_color_override("font_color", COLOR_GOLD_PRIMARY)
	sp_vbox.add_child(inspect_skill_title_lbl)

	inspect_skill_desc_lbl = RichTextLabel.new()
	inspect_skill_desc_lbl.bbcode_enabled = true
	inspect_skill_desc_lbl.fit_content = false
	inspect_skill_desc_lbl.custom_minimum_size.y = 0
	inspect_skill_desc_lbl.scroll_active = false
	inspect_skill_desc_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inspect_skill_desc_lbl.add_theme_font_size_override("normal_font_size", 13)
	inspect_skill_desc_lbl.add_theme_font_size_override("bold_font_size", 13)
	inspect_skill_desc_lbl.add_theme_color_override("default_color", Color("#efe6cf"))
	inspect_skill_desc_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
	inspect_skill_desc_lbl.size_flags_vertical = SIZE_EXPAND_FILL
	var details_toggle := Button.new()
	_draft_skill_details = details_toggle
	details_toggle.text = "Chi tiết kỹ năng"
	details_toggle.custom_minimum_size = Vector2(0, 44)  # LE-BO-NUT44-20261229
	details_toggle.focus_mode = Control.FOCUS_NONE
	details_toggle.add_theme_font_size_override("font_size", 11)
	var dt_sb := StyleBoxFlat.new()
	dt_sb.bg_color = Color("#0e2a20e6")
	dt_sb.border_color = Color("#55705a")
	dt_sb.set_border_width_all(1)
	dt_sb.set_corner_radius_all(999)
	dt_sb.content_margin_top = 2
	dt_sb.content_margin_bottom = 2
	details_toggle.add_theme_stylebox_override("normal", dt_sb)
	details_toggle.add_theme_stylebox_override("hover", dt_sb)
	details_toggle.add_theme_stylebox_override("pressed", dt_sb)
	details_toggle.add_theme_color_override("font_color", Color("#f2e9d0"))
	_attach_button_motion(details_toggle)
	details_toggle.toggle_mode = true
	details_toggle.button_pressed = true
	inspect_skill_desc_lbl.visible = details_toggle.button_pressed
	details_toggle.toggled.connect(inspect_skill_desc_lbl.set_visible)
	sp_vbox.add_child(details_toggle)
	_hero_unavailable_banner = HeroDatabase.make_hero_unavailable_banner(0, ["goc"])
	_hero_unavailable_banner.visible = false
	_hero_unavailable_label = _hero_unavailable_banner.find_child("HeroUnavailableText", true, false) as Label
	sp_vbox.add_child(_hero_unavailable_banner)
	_skill_mode_tabs_box = GridContainer.new()
	_skill_mode_tabs_box.name = "SkillModeTabs"
	_skill_mode_tabs_box.columns = 2
	_skill_mode_tabs_box.add_theme_constant_override("h_separation", 6)
	_skill_mode_tabs_box.add_theme_constant_override("v_separation", 6)
	sp_vbox.add_child(_skill_mode_tabs_box)
	sp_vbox.add_child(inspect_skill_desc_lbl)
	_inspect_ky_su_panel = HeroKySu.build_panel(0, true)
	_inspect_ky_su_panel.visible = false
	sp_vbox.add_child(_inspect_ky_su_panel)

	# 6. Nút Khóa Tướng Lớn
	lock_in_btn = Button.new()
	lock_in_btn.custom_minimum_size = Vector2(0, 50)
	lock_in_btn.focus_mode = Control.FOCUS_ALL
	lock_in_btn.mouse_filter = Control.MOUSE_FILTER_STOP
	lock_in_btn.text = "XÁC NHẬN CHỌN TƯỚNG"
	lock_in_btn.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
	lock_in_btn.add_theme_font_size_override("font_size", 15)
	lock_in_btn.add_theme_color_override("font_color", Color.WHITE)
	lock_in_btn.add_theme_color_override("font_hover_color", Color(1.0, 1.0, 0.9, 1.0))
	lock_in_btn.add_theme_color_override("font_pressed_color", Color(0.9, 0.85, 0.7, 1.0))
	lock_in_btn.add_theme_color_override("font_disabled_color", Color(0.6, 0.65, 0.7, 0.8))
	_style_gold_confirm_btn(lock_in_btn)
	_attach_button_motion(lock_in_btn)
	_add_hover_shine(lock_in_btn)
	vbox.add_child(lock_in_btn)

	lock_in_btn.pressed.connect(_on_confirm_pick_pressed)
	# LE-BO-THE45 yeu thich + thu tuong tap huan khong thuong, Ky su hien ngay
	var fav_trial_row := HBoxContainer.new()
	fav_trial_row.add_theme_constant_override("separation", 6)
	vbox.add_child(fav_trial_row)
	_fav_btn = Button.new()
	_fav_btn.text = "Yêu thích"
	_fav_btn.custom_minimum_size = Vector2(0, 44)
	_fav_btn.size_flags_horizontal = SIZE_EXPAND_FILL
	_fav_btn.pressed.connect(func():
		var hid := int(inspecting_hero.get("id", 0))
		if hid <= 0: return
		if hid in _fav_hero_ids: _fav_hero_ids.erase(hid)
		else: _fav_hero_ids.append(hid)
		_save_fav_recent()
		_refresh_suggestion()
	)
	fav_trial_row.add_child(_fav_btn)
	var trial_btn := Button.new()
	trial_btn.text = "Thử tướng"
	trial_btn.custom_minimum_size = Vector2(0, 44)
	trial_btn.size_flags_horizontal = SIZE_EXPAND_FILL
	trial_btn.pressed.connect(func():
		_set_inspect_view("ky_su")
		if is_instance_valid(draft_status_lbl):
			draft_status_lbl.text = "Thử tướng tập huấn — không thưởng, đọc Ký sử rồi khóa chọn khi sẵn sàng"
	)
	fav_trial_row.add_child(trial_btn)

	return panel

func _set_lock_in_text(txt: String) -> void:
	if lock_in_btn and is_instance_valid(lock_in_btn):
		lock_in_btn.text = txt

func _refresh_skill_mode_tabs(hero_id: int) -> void:
	_skill_mode_hero_id = hero_id
	var specs: Array = HeroDatabase.get_skill_mode_tabs(hero_id)
	_skill_mode_id = _default_skill_tab_id(specs)
	if not is_instance_valid(_skill_mode_tabs_box):
		return
	for child in _skill_mode_tabs_box.get_children():
		child.queue_free()
	var group := ButtonGroup.new()
	for spec in specs:
		var spec_d: Dictionary = spec
		var mode_id: String = str(spec_d.get("id", "goc"))
		var changed: bool = bool(spec_d.get("changed", false))
		var btn := Button.new()
		btn.name = "SkillModeTab_" + mode_id
		btn.text = str(spec_d.get("label", mode_id)) + (" ●" if changed else "")
		btn.custom_minimum_size = Vector2(0, 44)
		btn.size_flags_horizontal = SIZE_EXPAND_FILL
		btn.toggle_mode = true
		btn.button_group = group
		btn.button_pressed = mode_id == _skill_mode_id
		btn.mouse_default_cursor_shape = CURSOR_POINTING_HAND
		btn.add_theme_font_size_override("font_size", 12)
		btn.add_theme_color_override("font_color", Color.WHITE)
		btn.add_theme_color_override("font_hover_color", Color.WHITE)
		btn.add_theme_color_override("font_pressed_color", Color.WHITE)
		var cold_hot := Color("#BE3720") if changed else Color("#1F6984")
		var normal := StyleBoxFlat.new()
		normal.bg_color = cold_hot
		normal.border_color = Color(1, 1, 1, 0.25)
		normal.set_border_width_all(1)
		normal.set_corner_radius_all(9)
		btn.add_theme_stylebox_override("normal", normal)
		var hover := normal.duplicate() as StyleBoxFlat
		hover.bg_color = cold_hot.lightened(0.15)
		btn.add_theme_stylebox_override("hover", hover)
		var pressed := normal.duplicate() as StyleBoxFlat
		pressed.bg_color = cold_hot.lightened(0.12)
		pressed.border_color = Color("#ffd76a")
		pressed.set_border_width_all(3)
		btn.add_theme_stylebox_override("pressed", pressed)
		btn.add_theme_stylebox_override("hover_pressed", pressed)
		_attach_button_motion(btn)
		var captured_id := mode_id
		var captured_diff: String = str(spec_d.get("diff", "Không đổi"))
		var captured_label: String = str(spec_d.get("label", mode_id))
		btn.toggled.connect(func(on: bool):
			if not on:
				return
			_skill_mode_id = captured_id
			if captured_id == "goc":
				inspect_skill_desc_lbl.text = _format_skill_bbcode(HeroDatabase.get_skill_details(_skill_mode_hero_id)) + "\n\n" + HeroDatabase.damage_rule_note()
			elif captured_diff == "Không đổi":
				inspect_skill_desc_lbl.text = "Không đổi"
			else:
				inspect_skill_desc_lbl.text = "[b]Khác ở " + captured_label + ":[/b]\n" + captured_diff
		)
		_skill_mode_tabs_box.add_child(btn)
	# Hien ngay noi dung tab mac dinh cua che do (Quoc Chien/Vuong Trieu/1v1).
	if _skill_mode_id != "goc" and is_instance_valid(inspect_skill_desc_lbl):
		for spec in specs:
			if spec is Dictionary and str(spec.get("id", "")) == _skill_mode_id:
				var default_diff := str(spec.get("diff", "Không đổi"))
				inspect_skill_desc_lbl.text = "Không đổi" if default_diff == "Không đổi" else "[b]Khác ở " + str(spec.get("label", _skill_mode_id)) + ":[/b]\n" + default_diff
				break

func _set_inspect_view(view_name: String) -> void:
	_inspect_view = "ky_su" if view_name == "ky_su" else "skills"
	var show_ky: bool = _inspect_view == "ky_su"
	if is_instance_valid(_inspect_skill_view_btn):
		_inspect_skill_view_btn.button_pressed = not show_ky
	if is_instance_valid(_inspect_ky_su_btn):
		_inspect_ky_su_btn.button_pressed = show_ky
	if is_instance_valid(inspect_skill_title_lbl):
		inspect_skill_title_lbl.visible = not show_ky
	if is_instance_valid(_draft_skill_details):
		_draft_skill_details.visible = not show_ky
	if is_instance_valid(_skill_mode_tabs_box):
		_skill_mode_tabs_box.visible = not show_ky
	if is_instance_valid(inspect_skill_desc_lbl):
		inspect_skill_desc_lbl.visible = not show_ky and (not is_instance_valid(_draft_skill_details) or _draft_skill_details.button_pressed)
	if is_instance_valid(_inspect_ky_su_panel):
		_inspect_ky_su_panel.visible = show_ky

func _inspect_hero(hero: Dictionary) -> void:
	if not (hero is Dictionary) or hero.is_empty():
		return
	inspecting_hero = hero
	# LE-BO-THE45 gan day local
	var _rid := int(hero.get("id", 0))
	if _rid > 0:
		_recent_hero_ids.erase(_rid)
		_recent_hero_ids.push_front(_rid)
		if _recent_hero_ids.size() > 10: _recent_hero_ids.resize(10)
		_save_fav_recent()

	var hid = int(hero.get("id", 1))
	for card_key in hero_card_nodes.keys():
		var grid_card := hero_card_nodes[card_key] as Button
		if grid_card == null:
			continue
		var grid_style := grid_card.get_theme_stylebox("normal") as StyleBoxFlat
		if grid_style == null:
			continue
		if int(card_key) == hid:
			grid_style.border_color = Color("#ffedb9")
			grid_style.set_border_width_all(2)
			grid_style.shadow_color = Color(0.85, 0.64, 0.25, 0.45)
		else:
			grid_style.border_color = grid_card.get_meta("base_border", Color("#55705a"))
			grid_style.set_border_width_all(1)
			grid_style.shadow_color = Color(0, 0, 0, 0.45)
	var hname = hero.get("name", "")
	var is_free = bool(hero.get("is_weekly_free", false)) or int(hero.get("id", 0)) in HeroDatabase.get_weekly_free_hero_ids()
	var tag = "[MIỄN PHÍ TUẦN]" if is_free else "[ĐÃ SỞ HỮU]"
	if is_free and HeroDatabase.is_hero_owned(hid) and not (AuthManager and AuthManager.is_admin()):
		tag = "[MIỄN PHÍ TUẦN • ✓ ĐÃ SỞ HỮU]"

	var fac = hero.get("faction", "")
	var hp_stats: Dictionary = HeroDatabase.get_hero_hp_stats(hid) if (HeroDatabase and HeroDatabase.has_method("get_hero_hp_stats")) else {}
	var inspect_lv := int(hp_stats.get("level", 1))
	var inspect_max_hp = int(hp_stats.get("max_hp", hero.get("maxHp", 440)))
	var inspect_start_hp = int(hp_stats.get("starting_hp", hero.get("starting_hp", hero.get("startingHp", inspect_max_hp))))
	inspect_title_lbl.text = ("%s   LV.2"% hname.to_upper()) if inspect_lv >= 2 else hname.to_upper()
	var inspect_hp_str = "%d/%d" % [inspect_start_hp, inspect_max_hp] if inspect_start_hp < inspect_max_hp else "%d" % inspect_max_hp
	var lv_note := " • ★Lv.2 (lượt đầu +1 lá, giới hạn giữ bài +1)" if inspect_lv >= 2 else ""
	inspect_sub_lbl.text = "Phe: %s %s\n%s"% [fac, tag, HeroDatabase.format_hero_large_hp_attributes(hid) if (HeroDatabase and HeroDatabase.has_method("format_hero_large_hp_attributes")) else ("Máu: %s" % inspect_hp_str)]

	var tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", "")) if HeroDatabase else null
	if tex:
		inspect_avatar_rect.texture = tex
		if not _reduced_motion() and is_instance_valid(inspect_avatar_rect):
			inspect_avatar_rect.modulate.a = 0.25
			inspect_avatar_rect.pivot_offset = inspect_avatar_rect.size * 0.5
			inspect_avatar_rect.scale = Vector2(1.06, 1.06)
			var inspect_tw := create_tween().set_parallel(true)
			inspect_tw.tween_property(inspect_avatar_rect, "modulate:a", 1.0, 0.4)
			inspect_tw.tween_property(inspect_avatar_rect, "scale", Vector2.ONE, 0.55).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)

	# Cập nhật hiển thị máu inspect (tránh tạo 500+ node sen với thang 400 HP)
	for child in inspect_lotus_container.get_children():
		child.queue_free()

	var max_hp = inspect_max_hp
	var start_hp = inspect_start_hp
	if max_hp > 10:
		var inspect_hp_lbl := Label.new()
		inspect_hp_lbl.text = "Máu: %d/%d" % [start_hp, max_hp] if start_hp < max_hp else "Máu: %d" % max_hp
		inspect_hp_lbl.add_theme_font_size_override("font_size", 14)
		inspect_hp_lbl.add_theme_color_override("font_color", Color("#ffedb9"))
		inspect_lotus_container.add_child(inspect_hp_lbl)
	else:
		var lotus_full_tex = load("res://assets/ui/lotus_full.png") if ResourceLoader.exists("res://assets/ui/lotus_full.png") else null
		var lotus_empty_tex = load("res://assets/ui/lotus_empty.png") if ResourceLoader.exists("res://assets/ui/lotus_empty.png") else null
		for i in range(max_hp):
			var l_rect = TextureRect.new()
			l_rect.custom_minimum_size = Vector2(18, 18)
			l_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			l_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			if i < start_hp:
				if lotus_full_tex: l_rect.texture = lotus_full_tex
			else:
				if lotus_empty_tex: l_rect.texture = lotus_empty_tex
				l_rect.modulate = Color(1, 1, 1, 0.75)
			inspect_lotus_container.add_child(l_rect)

	if is_instance_valid(_hero_unavailable_banner):
		HeroDatabase.update_hero_unavailable_banner(_hero_unavailable_banner, hid)
	inspect_skill_title_lbl.text = HeroDatabase.get_skill_summary(int(hero.get("id", 0))).to_upper().replace(", ", " · ")
	inspect_skill_desc_lbl.text = _format_skill_bbcode(HeroDatabase.get_skill_details(int(hero.get("id", 0)))) + "\n\n" + HeroDatabase.damage_rule_note()
	_refresh_skill_mode_tabs(hid)
	HeroKySu.set_panel_hero(_inspect_ky_su_panel, hid)
	_set_inspect_view(_inspect_view)

	if _draft_joined and _server_state_received and _is_my_turn() and not is_player_locked and NetworkClient.is_connected_to_server and _is_valid_draft_hover(hid):
		NetworkClient.send_hover_hero(hid, hname)

	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	if _is_my_turn() and _is_valid_draft_hover(hid):
		for node in left_slot_nodes:
			if int(node.get("data", {}).get("seatNumber", 0)) == my_seat_num:
				var av: TextureRect = node["avatar"]
				var hname_l: Label = node["hero_name"]
				var status_l: Label = node["status"]
				var slot_data = node["data"]
				if not bool(slot_data.get("isLocked", false)):
					var preview_tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", "")) if HeroDatabase else null
					if preview_tex: av.texture = preview_tex
					av.modulate = Color.WHITE
					hname_l.text = hname
					hname_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
					status_l.text = "⏳ Đang chọn..."
					status_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
				break

	_update_lock_in_button_state()

func _is_my_turn() -> bool:
	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	if current_mode_id.begins_with("dynasty_"):
		var king_slot := _get_king_slot()
		var own_idx := _find_draft_slot_index(my_seat_num)
		if king_slot.is_empty() or own_idx < 0 or bool(draft_slots[own_idx].get("isLocked", false)):
			return false
		return my_role == "KING" if not bool(king_slot.get("isLocked", false)) else true
	# Vương Triều: sau khi Quân Vương khóa, mỗi ghế còn lại được chọn độc lập.
	if current_mode_id.begins_with("dynasty_") and draft_slots.size() > 4 and bool(draft_slots[0].get("isLocked", false)):
		var own_idx := _find_draft_slot_index(my_seat_num)
		if own_idx >= 0:
			return not bool(draft_slots[own_idx].get("isLocked", false))
	if current_mode_id in ["2v2", "brawl_weekly","boss_coop","guild_boss_solo"]:
		return active_pick_seats.has(my_seat_num) and not is_player_locked
	if current_picker_index >= 0 and current_picker_index < draft_slots.size():
		var slot = draft_slots[current_picker_index]
		var s_num = int(slot.get("seatNumber", slot.get("seat", current_picker_index + 1)))
		return bool(slot.get("isPlayer", false)) or s_num == my_seat_num
	return false

func _update_lock_in_button_state() -> void:
	if not is_draft_active:
		lock_in_btn.disabled = true
		_set_lock_in_text("⚔️ TRẬN ĐẤU SẴN SÀNG")
		return
	if _pending_pick_hero_id > 0:
		lock_in_btn.disabled = true
		_set_lock_in_text("⏳ ĐANG CHỜ MÁY CHỦ XÁC NHẬN...")
		return
	if is_network_mode and (not NetworkClient.is_connected_to_server or not _draft_joined or not _server_state_received):
		lock_in_btn.disabled = true
		_set_lock_in_text("⏳ ĐANG ĐỒNG BỘ PHÒNG...")
		return

	if _is_my_turn():
		if is_player_locked:
			lock_in_btn.disabled = true
			_set_lock_in_text("✅ BẠN ĐÃ KHÓA TƯỚNG")
		else:
			var hid = int(inspecting_hero.get("id", 0))
			if hid <= 0:
				lock_in_btn.disabled = true
				_set_lock_in_text("Chọn tướng để xem trước")
			elif HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
				lock_in_btn.disabled = true
				var unavailable_sub: String = HeroDatabase.hero_unavailable_subtext(hid)
				_set_lock_in_text("◆ " + HeroDatabase.hero_unavailable_text(hid) + ("" if unavailable_sub.is_empty() else " · " + unavailable_sub))
			elif hid in selected_hero_ids:
				lock_in_btn.disabled = true
				_set_lock_in_text("⚠️ TƯỚNG NÀY ĐÃ ĐƯỢC CHỌN")
			elif (is_network_mode or _server_state_received) and not _is_valid_draft_hover(hid):
				lock_in_btn.disabled = true
				_set_lock_in_text("⏳ ĐANG ĐỒNG BỘ BỂ TƯỚNG CỦA BẠN...")
			else:
				lock_in_btn.disabled = false
				_set_lock_in_text("Khóa %s" % inspecting_hero.name)
	else:
		lock_in_btn.disabled = true
		if is_player_locked:
			_set_lock_in_text("✅ ĐÃ KHÓA (Đang chờ người khác chọn tướng...)")
		else:
			_set_lock_in_text("⏳ Đang chờ người khác chọn tướng...")

# --- Luồng Chọn Tướng Theo Lượt (Turn-based Draft Sequence chuẩn Unity) ---
func _show_no_server_modal(message: String = "", title_text := "Mất kết nối trận đấu") -> void:
	is_draft_active = false
	if has_node("DraftConnectionAlert"):
		return
	var dim := ColorRect.new()
	dim.name = "DraftConnectionAlert"
	dim.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	dim.color = Color("#03120fe6")
	dim.z_index = 200
	add_child(dim)

	var panel := PanelContainer.new()
	panel.name = "AlertPanel"
	panel.set_anchors_preset(PRESET_TOP_LEFT)
	var style := StyleBoxFlat.new()
	style.bg_color = Color("#0c261bf5")
	style.set_border_width_all(1)
	style.border_width_top = 2
	style.border_color = Color("#d9a441")
	style.set_corner_radius_all(18)
	style.shadow_color = Color("#000000a0")
	style.shadow_size = 16
	panel.add_theme_stylebox_override("panel", style)
	dim.add_child(panel)

	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 16)
	margin.add_theme_constant_override("margin_bottom", 16)
	panel.add_child(margin)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 12)
	margin.add_child(vbox)

	var title_lbl := Label.new()
	title_lbl.text = title_text
	title_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	title_lbl.add_theme_font_size_override("font_size", 24)
	title_lbl.add_theme_color_override("font_color", Color("#f2d69e"))
	vbox.add_child(title_lbl)

	var desc_lbl := Label.new()
	desc_lbl.text = message if not message.is_empty() else "Kết nối đến máy chủ đã gián đoạn. Bạn có thể về sảnh để tìm trận lại."
	desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc_lbl.add_theme_font_size_override("font_size", 17)
	desc_lbl.add_theme_color_override("font_color", Color("#c8d6d2"))
	vbox.add_child(desc_lbl)

	var btn := Button.new()
	btn.text = "Về sảnh"
	btn.custom_minimum_size = Vector2(136, 44)
	btn.size_flags_horizontal = SIZE_SHRINK_END
	btn.mouse_default_cursor_shape = CURSOR_POINTING_HAND
	_style_gold_confirm_btn(btn)
	for state in ["font_color", "font_hover_color", "font_focus_color", "font_pressed_color"]:
		btn.add_theme_color_override(state, Color("#241b12"))
	btn.pressed.connect(func():
		btn.disabled = true
		if NetworkClient:
			NetworkClient.room_id = ""
		get_tree().change_scene_to_file("res://scenes/home.tscn")
	)
	vbox.add_child(btn)
	btn.grab_focus()
	var fit := func():
		panel.custom_minimum_size.x = minf(480.0, maxf(0.0, dim.size.x - 32))
		panel.reset_size()
		panel.position = (dim.size - panel.size) * 0.5
	dim.resized.connect(fit)
	panel.minimum_size_changed.connect(func(): fit.call_deferred())
	fit.call()

var _server_state_received: bool = false

# --- Luồng Chọn Tướng Theo Lượt (chỉ qua Render Cloud) ---
func _start_draft_sequence() -> void:
	if not is_draft_active or _server_state_received:
		return
	if not is_network_mode:
		_show_no_server_modal("Kết nối đến máy chủ bị gián đoạn trước khi chọn tướng. Hãy về sảnh để tìm trận lại.")
		return
	# Keep the local eligible pool visible while the authoritative snapshot arrives.
	# The server still validates every lock-in against its candidateHeroIds.
	draft_status_lbl.text = "Đang đồng bộ tiến trình chọn tướng từ Render Cloud..."
	draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)

func _start_network_draft_watchdog() -> void:
	var peer := NetworkClient.socket
	await get_tree().create_timer(10.0).timeout
	if not is_draft_active or _server_state_received or NetworkClient.socket != peer or not NetworkClient.is_connected_to_server:
		return
	if _draft_joined and not _draft_snapshot_retry_sent:
		_draft_snapshot_retry_sent = true
		_on_network_connected_for_draft(true)
	else:
		# A fresh socket restarts the join even if its acknowledgement was lost.
		peer.close()

func _run_local_draft_loop() -> void:
	print("[HeroSelect] ⚙️ Đang chạy chọn tướng chế độ Cục Bộ (Local Draft 2v2)...")
	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1

	if current_mode_id in ["2v2", "brawl_weekly","boss_coop","guild_boss_solo"] and draft_slots.size() >= (2 if current_mode_id == "guild_boss_solo" else 4):
		for slot_idx in range(2 if current_mode_id == "guild_boss_solo" else 4):
			if not is_draft_active:
				return
			draft_round = 1 if slot_idx < 2 else 2
			if slot_idx == 0 or slot_idx == 2:
				_setup_local_disjoint_hero_pools(draft_round)
			var active_slot: Dictionary = draft_slots[slot_idx]
			active_pick_seats.clear()
			active_pick_seats.append(int(active_slot["seatNumber"]))
			turn_timer = 40.0

			var player_in_this_round = int(active_slot["seatNumber"]) == my_seat_num
			if player_in_this_round:
				var c_heroes = active_slot.get("candidateHeroes", [])
				if not c_heroes.is_empty():
					_rebuild_hero_grid(c_heroes)

			_highlight_active_picker()
			_update_lock_in_button_state()

			if player_in_this_round:
				draft_status_lbl.text = "ĐẾN LƯỢT BẠN CHỌN TƯỚNG! (Bạn có 40 giây)"
				draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
			else:
				draft_status_lbl.text = "⏳ Đang chờ người khác chọn tướng..."
				draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)

			while turn_timer > 0.0 and is_draft_active:
				if bool(active_slot.get("isLocked", false)):
					break

				turn_timer = maxf(0.0, turn_timer - 0.5)
				turn_timer_lbl.text = "⏳ %ds"% maxi(0, int(ceilf(turn_timer)))

				if not bool(active_slot.get("isLocked", false)):
					# A remote human seat may not have joined this client yet; only an
					# explicit AI flag is allowed to trigger an automatic pick.
					var is_bot = bool(active_slot.get("isAI", false))
					if is_bot and turn_timer <= 38.5:
						_lock_hero_for_slot(active_slot, _choose_bot_hero(active_slot))

				await get_tree().create_timer(0.5).timeout

			if not bool(active_slot.get("isLocked", false)):
				_lock_hero_for_slot(active_slot, _choose_bot_hero(active_slot))

			await get_tree().create_timer(0.5).timeout
	else:
		var pick_order: Array[int] = []
		if current_mode_id.begins_with("dynasty_"):
			var king_idx := -1
			for i in range(draft_slots.size()):
				if draft_slots[i].get("role", "") == "KING":
					king_idx = i
					break
			if king_idx < 0 and not draft_slots.is_empty():
				king_idx = 0
			if king_idx >= 0:
				pick_order.append(king_idx)
			for i in range(draft_slots.size()):
				if i != king_idx and bool(draft_slots[i].get("isPlayer", false)) and not bool(draft_slots[i].get("isAI", false)):
					pick_order.append(i)
			for i in range(draft_slots.size()):
				if not pick_order.has(i):
					pick_order.append(i)
		else:
			for i in range(draft_slots.size()):
				pick_order.append(i)

		for slot_idx in pick_order:
			if not is_draft_active:
				return
			current_picker_index = slot_idx
			var slot = draft_slots[slot_idx]
			turn_timer = 40.0
			_highlight_active_picker(slot_idx)
			_update_lock_in_button_state()
			var is_player = bool(slot.get("isPlayer", false))
			if is_player:
				draft_status_lbl.text = "ĐẾN LƯỢT BẠN CHỌN TƯỚNG! (Bạn có 40 giây)"
				draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
			else:
				draft_status_lbl.text = "⏳ Đang chờ người khác chọn tướng..."
				draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)

			while not bool(slot.get("isLocked", false)) and turn_timer > 0.0 and is_draft_active:
				turn_timer = maxf(0.0, turn_timer - 0.5)
				turn_timer_lbl.text = "⏳ %ds"% maxi(0, int(ceilf(turn_timer)))
				if bool(slot.get("isAI", false)) and turn_timer <= 38.5:
					var bot_pick = _choose_bot_hero(slot)
					_lock_hero_for_slot(slot, bot_pick)
					break
				await get_tree().create_timer(0.5).timeout

			if not bool(slot.get("isLocked", false)) and is_draft_active:
				var fallback = _get_first_available_candidate()
				_lock_hero_for_slot(slot, fallback)
			await get_tree().create_timer(0.5).timeout

	# Đếm ngược 3 giây vào trận
	AudioManager.play_victory()
	for c in range(3, 0, -1):
		if not is_draft_active:
			break
		draft_status_lbl.text = "CẢ %d CHIẾN TƯỚNG ĐÃ SẴN SÀNG! VÀO TRẬN SAU %ds..."% [draft_slots.size(), c]
		draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
		turn_timer_lbl.text = "%ds"% c
		await get_tree().create_timer(1.0).timeout

	_on_draft_completed()

func _highlight_active_picker(idx: int = -1) -> void:
	for i in range(left_slot_nodes.size()):
		var node = left_slot_nodes[i]
		var sp_style: StyleBoxFlat = node["style"]
		var status_l: Label = node["status"]
		var slot_data = node["data"]
		var s_num = int(slot_data.get("seatNumber", i + 1))
		var is_current = active_pick_seats.has(s_num) if current_mode_id in ["2v2", "brawl_weekly","boss_coop","guild_boss_solo"] else (i == idx)

		if slot_data.get("isLocked", false):
			sp_style.border_color = COLOR_GOLD_ACCENT
			sp_style.bg_color = Color("#123527e6")
			status_l.text = "ĐÃ KHÓA"
			status_l.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
		elif is_current:
			sp_style.border_color = Color("#ffedb9")
			sp_style.set_border_width_all(2)
			sp_style.bg_color = Color("#1c4634f2")
			sp_style.shadow_color = Color(0.85, 0.64, 0.25, 0.4)
			status_l.text = "⏳ Đang chọn..."
			status_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
		else:
			sp_style.border_color = Color("#55705a66")
			sp_style.set_border_width_all(1)
			sp_style.bg_color = Color("#071711cc")
			sp_style.shadow_color = Color(0, 0, 0, 0.4)
			status_l.text = "Chờ lượt..."
			status_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)

func _lock_hero_for_slot(slot: Dictionary, hero: Dictionary) -> void:
	var hid = int(hero.get("id", 1))
	if HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
		if bool(slot.get("isPlayer", false)):
			var unavailable_sub: String = HeroDatabase.hero_unavailable_subtext(hid)
			draft_status_lbl.text = HeroDatabase.hero_unavailable_text(hid) + ("" if unavailable_sub.is_empty() else " · " + unavailable_sub) + " · hãy chọn tướng khác"
			var replacement: Dictionary = _get_first_available_candidate()
			if not replacement.is_empty():
				_inspect_hero(replacement)
			_update_lock_in_button_state()
			return
		var bot_replacement: Dictionary = _choose_bot_hero(slot)
		if bot_replacement.is_empty() or int(bot_replacement.get("id", 0)) == hid:
			return
		hero = bot_replacement
		hid = int(hero.get("id", 1))
	var hname = str(hero.get("name", ""))
	slot["chosenHero"] = hero
	slot["heroId"] = hid
	slot["heroName"] = hname
	# Online: cap/skin chi theo server tra, thieu thi Lv1/default, khong
	# muon local (gia duoc). Offline dau may moi dung cap/skin tren may.
	var slot_lv := clampi(int(slot.get("heroLevel", 0)), 0, 2)
	if slot_lv <= 0:
		slot_lv = HeroDatabase.get_hero_level(hid) if (not is_network_mode and bool(slot.get("isPlayer", false)) and HeroDatabase and HeroDatabase.has_method("get_hero_level")) else 1
	slot["heroLevel"] = slot_lv
	var slot_skin_id := str(slot.get("skinId", slot.get("skin_id", ""))).strip_edges()
	if slot_skin_id.is_empty() and not is_network_mode:
		slot_skin_id = HeroDatabase.get_equipped_skin_id(hid) if (bool(slot.get("isPlayer", false)) and HeroDatabase and HeroDatabase.has_method("get_equipped_skin_id")) else "default"
	if slot_skin_id.is_empty() or (HeroDatabase and HeroDatabase.has_method("skin_exists_for_hero") and not HeroDatabase.skin_exists_for_hero(hid, slot_skin_id)):
		slot_skin_id = "default"
	slot["skinId"] = slot_skin_id
	if not slot.has("maxHp") and HeroDatabase and HeroDatabase.has_method("get_hero_hp_stats"):
		var hp_st: Dictionary = HeroDatabase.get_hero_hp_stats(hid, slot_lv)
		var slot_max := int(hp_st.get("max_hp", int(hero.get("maxHp", 4)))) + (1 if str(slot.get("role", "")) == "KING" else 0)
		var base_start := int(hp_st.get("base_starting_hp", int(hero.get("startingHp", 4))))
		var base_max := int(hp_st.get("base_max_hp", int(hero.get("maxHp", 4))))
		var slot_start := int(hp_st.get("starting_hp", slot_max)) if base_start < base_max else slot_max
		slot["maxHp"] = slot_max
		slot["startingHp"] = slot_start
		slot["hp"] = slot_start
	slot["isLocked"] = true

	if slot.get("isPlayer", false):
		is_player_locked = true
		_inspect_hero(hero)

	if not hid in selected_hero_ids:
		selected_hero_ids.append(hid)

	if hero_card_nodes.has(hid):
		if not bool(slot.get("isPlayer", false)):
			hero_card_nodes[hid].visible = false
			hero_card_nodes[hid].mouse_filter = Control.MOUSE_FILTER_IGNORE

	var cur_inspect_id = int(inspecting_hero.get("id", 0)) if inspecting_hero is Dictionary else 0
	if cur_inspect_id == hid and not is_player_locked:
		var next_cand = _get_first_available_candidate()
		if not next_cand.is_empty():
			_inspect_hero(next_cand)

	if not _can_reveal_draft_hero(slot):
		return

	AudioManager.play_card_select()

	# Cập nhật slot visual bên trái
	for node in left_slot_nodes:
		if node["data"]["seatNumber"] == slot["seatNumber"]:
			var av: TextureRect = node["avatar"]
			var hname_l: Label = node["hero_name"]
			var status_l: Label = node["status"]

			var tex: Texture2D = null
			if HeroDatabase:
				if HeroDatabase.has_method("get_avatar_texture_for_skin"):
					tex = HeroDatabase.get_avatar_texture_for_skin(hero.get("avatarPath", ""), hid, slot_skin_id)
				else:
					tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", ""))
			if tex: av.texture = tex
			if current_mode_id in ["boss_coop", "guild_boss_solo"]and int(slot.get("seatNumber",0)) == (2 if current_mode_id == "guild_boss_solo" else 4): av.texture = preload("res://assets/ui/thu_linh_son_tac.png")
			av.modulate = Color.WHITE

			hname_l.text = hero.get("name", "")
			hname_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)

			status_l.text = "ĐÃ KHÓA"
			status_l.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
			_draft_lock_stamp(node)

	# Làm mờ thẻ tướng đã chọn trong grid
	if hero_card_nodes.has(hid):
		var card = hero_card_nodes[hid]
		card.modulate = Color(0.4, 0.4, 0.4, 0.8)

	_update_lock_in_button_state()

func _choose_bot_hero(slot: Dictionary = {}) -> Dictionary:
	var candidate_ids: Array = slot.get("candidateHeroIds", [])
	var pool: Array[Dictionary] = []
	if not candidate_ids.is_empty():
		for cid in candidate_ids:
			var hid = int(cid)
			if not hid in selected_hero_ids and _is_pickable_hero_id(hid) and not HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
				var h = HeroDatabase.get_hero(hid) if HeroDatabase else {}
				if not h.is_empty():
					pool.append(h)
	if pool.is_empty():
		var all_pool = available_heroes.duplicate()
		for h in all_pool:
			var hid = int(h.get("id", 0))
			if not hid in selected_hero_ids and _is_pickable_hero_id(hid) and not HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
				pool.append(h)
	if pool.is_empty() and HeroDatabase:
		for h in HeroDatabase.all_heroes:
			var hid = int(h.get("id", 0))
			if _is_pickable_hero_id(hid) and not hid in selected_hero_ids and not HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
				pool.append(h)
	if not pool.is_empty():
		pool.shuffle()
		return pool[0]
	var safe_fallback: Dictionary = _get_first_available_candidate()
	return safe_fallback if not safe_fallback.is_empty() else {}

func _get_first_available_candidate() -> Dictionary:
	var is_user_admin := AuthManager != null and AuthManager.is_admin()
	for h in available_heroes:
		var hid = int(h.get("id", 0))
		if not hid in selected_hero_ids and hid >= 1 and hid <= 110 and (is_user_admin or _is_pickable_hero_id(hid)) and not HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
			return h
	if is_network_mode or _server_state_received:
		return {}
	if HeroDatabase:
		for h in HeroDatabase.all_heroes:
			var hid = int(h.get("id", 0))
			if not is_user_admin and not _is_pickable_hero_id(hid):
				continue
			if not hid in selected_hero_ids and not HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
				return h
	var fallback_id = 47 if (AuthManager and AuthManager.is_admin()) else 1
	return HeroDatabase.get_hero(fallback_id) if HeroDatabase and not HeroDatabase.is_hero_unavailable_for_mode(fallback_id, current_mode_id) else {}

func _get_locked_hero_id(idx: int) -> int:
	if idx >= 0 and idx < draft_slots.size():
		var h = draft_slots[idx].get("chosenHero", null)
		if h is Dictionary and not h.is_empty():
			return int(h.get("id", 0))
	return 0

func _find_draft_slot_index(seat_number: int) -> int:
	if seat_number <= 0:
		return -1
	for i in range(draft_slots.size()):
		if int(draft_slots[i].get("seatNumber", i + 1)) == seat_number:
			return i
	return -1

func _on_confirm_pick_pressed() -> void:
	if not is_draft_active or _pending_pick_hero_id > 0:
		return
	if is_network_mode and (not NetworkClient.is_connected_to_server or not _draft_joined or not _server_state_received):
		_update_lock_in_button_state()
		return
	if _is_my_turn() and not is_player_locked:
		if not (inspecting_hero is Dictionary) or inspecting_hero.is_empty():
			return
		var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
		var pick_index := _find_draft_slot_index(my_seat_num)
		if pick_index < 0 or pick_index >= draft_slots.size():
			pick_index = current_picker_index
		if pick_index < 0 or pick_index >= draft_slots.size():
			return
		var slot = draft_slots[pick_index]
		var hid = int(inspecting_hero.get("id", 0))
		var hname = inspecting_hero.get("name", "")
		if HeroDatabase.is_hero_unavailable_for_mode(hid, current_mode_id):
			var unavailable_sub: String = HeroDatabase.hero_unavailable_subtext(hid)
			draft_status_lbl.text = HeroDatabase.hero_unavailable_text(hid) + ("" if unavailable_sub.is_empty() else " · " + unavailable_sub) + " · hãy chọn tướng khác"
			var replacement: Dictionary = _get_first_available_candidate()
			if not replacement.is_empty():
				_inspect_hero(replacement)
			_update_lock_in_button_state()
			return
		if hid in selected_hero_ids:
			_update_lock_in_button_state()
			return
		if (is_network_mode or _server_state_received) and not _is_valid_draft_hover(hid):
			# Tướng ngoài bể không được gửi khóa; soi lại tướng đầu bể thật.
			var in_pool: Dictionary = _get_first_available_candidate()
			if not in_pool.is_empty():
				_inspect_hero(in_pool)
			_update_lock_in_button_state()
			return

		if NetworkClient and NetworkClient.is_connected_to_server:
			if not _draft_joined or not _server_state_received:
				_set_lock_in_text("⏳ ĐANG ĐỒNG BỘ PHÒNG...")
				lock_in_btn.disabled = true
				return
			# Network draft is authoritative. Keep the pick pending until the next
			# server snapshot, so an older broadcast cannot show a false lock.
			_pending_pick_hero_id = hid
			_pending_pick_seat = int(slot.get("seatNumber", pick_index + 1))
			_pending_pick_revision = _last_draft_revision
			_pending_pick_retry_sent = false
			lock_in_btn.disabled = true
			_set_lock_in_text("⏳ ĐANG GỬI LỰA CHỌN...")
			NetworkClient.send_pick_hero(hid, hname)
		else:
			is_player_locked = true
			_lock_hero_for_slot(slot, inspecting_hero)
			lock_in_btn.disabled = true
			_set_lock_in_text("✅ BẠN ĐÃ KHÓA TƯỚNG")

func _rollback_pending_pick() -> void:
	if _pending_pick_hero_id <= 0:
		return
	for slot in draft_slots:
		if int(slot.get("seatNumber", 0)) == _pending_pick_seat:
			var hero = slot.get("chosenHero", {})
			if hero is Dictionary and int(hero.get("id", 0)) == _pending_pick_hero_id:
				slot["chosenHero"] = null
				slot["isLocked"] = false
				break
	selected_hero_ids.erase(_pending_pick_hero_id)
	_pending_pick_hero_id = 0
	_pending_pick_seat = 0
	_pending_pick_revision = 0
	_pending_pick_retry_sent = false
	is_player_locked = false
	_highlight_active_picker(current_picker_index)
	_update_lock_in_button_state()

# --- Kết Nối Đồng Bộ Render Server (Authoritative Draft Phase) ---
func _connect_network_draft() -> void:
	if not NetworkClient:
		return
	if not NetworkClient.draft_state_updated.is_connected(_on_server_draft_state_updated):
		NetworkClient.draft_state_updated.connect(_on_server_draft_state_updated)
	if not NetworkClient.draft_hover_updated.is_connected(_on_server_draft_hover_updated):
		NetworkClient.draft_hover_updated.connect(_on_server_draft_hover_updated)
	if not NetworkClient.draft_completed.is_connected(_on_server_draft_completed):
		NetworkClient.draft_completed.connect(_on_server_draft_completed)
	if not NetworkClient.draft_joined.is_connected(_on_network_draft_joined):
		NetworkClient.draft_joined.connect(_on_network_draft_joined)
	if not NetworkClient.connection_closed.is_connected(_on_network_draft_closed):
		NetworkClient.connection_closed.connect(_on_network_draft_closed)
	if not NetworkClient.connection_established.is_connected(_on_network_connected_for_draft):
		NetworkClient.connection_established.connect(_on_network_connected_for_draft)
	if not NetworkClient.error_received.is_connected(_on_network_draft_error):
		NetworkClient.error_received.connect(_on_network_draft_error)

	if NetworkClient.is_connected_to_server:
		is_network_mode = true
		_on_network_connected_for_draft()

func _on_network_connected_for_draft(force: bool = false) -> void:
	if not is_draft_active or not NetworkClient or _draft_join_in_progress:
		return
	if _draft_joined and not force:
		return
	if force:
		_draft_joined = false
		_server_state_received = false
	is_network_mode = true
	# A reconnect must accept the server's current revision as the new baseline.
	_last_draft_revision = 0
	var my_seat_num = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	var my_uid = AuthManager.current_user_id if AuthManager else ""
	var my_name = AuthManager.current_user_name if AuthManager else "Đại Tướng Quân"
	if AppwriteMatchmaking and not AppwriteMatchmaking.my_session_user_id.is_empty():
		my_uid = AppwriteMatchmaking.my_session_user_id
		my_name = AppwriteMatchmaking.my_session_user_name

	var slots_data: Array = []
	for s in draft_slots:
		var slot_seat := int(s.get("seatNumber", 1))
		var preserve_pending := slot_seat == _pending_pick_seat and _pending_pick_hero_id > 0
		slots_data.append({
			"seatNumber": slot_seat,
			"userId": str(s.get("userId", "")),
			"userName": str(s.get("userName", "")),
			"isAI": bool(s.get("isAI", false)),
			"isDragon": _slot_is_dragon(s, slot_seat),
			"teamId": _team_id_of(s, _slot_is_dragon(s, slot_seat)),
			"isLocked": bool(s.get("isLocked", false)) or preserve_pending,
			"heroId": _pending_pick_hero_id if preserve_pending else int(s.get("heroId", 0)),
			"heroName": str(s.get("heroName", "")) if not preserve_pending else str(inspecting_hero.get("name", ""))
		})

	print("[HeroSelect] Gửi JOIN_DRAFT: room=%s, seat=%d, user=%s" % [current_room_id, my_seat_num, my_name])
	var available_ids: Array[int] = []
	for hero in full_available_heroes_pool:
		if hero is Dictionary:
			var hero_id := int(hero.get("id", 0))
			if hero_id > 0 and not HeroDatabase.is_hero_unavailable_for_mode(hero_id, current_mode_id):
				available_ids.append(hero_id)
	_draft_join_in_progress = true
	var peer := NetworkClient.socket
	# JOIN-DRAFT-KHAN-20261228: send that bai (JWT/ghe/socket) thi mo khoa
	# join ngay, khong ket 10 giay cho watchdog dong socket.
	var join_sent: bool = await NetworkClient.send_join_draft(current_room_id, my_seat_num, my_uid, my_name, slots_data, current_mode_id, available_ids, _draft_ever_joined or NetworkClient.resume_intent)
	if not join_sent:
		_draft_join_in_progress = false
		_update_lock_in_button_state()
		return
	if is_inside_tree() and is_draft_active and NetworkClient.socket == peer:
		_start_network_draft_watchdog()

# BE0-2V2-KHAN-20261228: xin lai JOIN_DRAFT khi dung luot ma be rong.
func _pool_empty_rejoin() -> void:
	if not is_draft_active or is_player_locked or _draft_join_in_progress:
		return
	if not _sanitize_pool_ids(my_candidate_hero_ids).is_empty() or not _is_my_turn():
		return
	_on_network_connected_for_draft(true)

func _on_network_draft_joined(assigned_seat: int) -> void:
	_draft_joined = true
	_draft_ever_joined = true
	_draft_join_in_progress = false
	if assigned_seat >= 1 and assigned_seat <= 8 and NetworkClient:
		NetworkClient.my_seat = assigned_seat
		var my_name = AppwriteMatchmaking.my_session_user_name if AppwriteMatchmaking else ""
		NetworkClient.update_debug_window_title(my_name)
		for slot in draft_slots:
			slot["isPlayer"] = int(slot.get("seatNumber", 0)) == assigned_seat
		for i in range(left_slot_nodes.size()):
			var node = left_slot_nodes[i]
			var s_data = node.get("data", {})
			var s_num = int(s_data.get("seatNumber", i + 1))
			var is_me = (s_num == assigned_seat)
			var seat_lbl: Label = node.get("player")
			if seat_lbl and is_instance_valid(seat_lbl):
				seat_lbl.text = _get_anonymous_slot_name(i)
				seat_lbl.add_theme_color_override("font_color", Color(0.9, 0.95, 1.0, 1.0) if is_me else Color.WHITE)
		_highlight_active_picker(current_picker_index)
		_update_lock_in_button_state()


# Hover chỉ hợp lệ khi tướng nằm trong bể ứng viên máy chủ cấp cho ghế mình.
# Chưa nhận bể thì chỉ tướng đang hiện trong lưới chọn (1-50 + 101-110, admin 1-110).
# Chặn hover ngoài bể thành preview rồi bị khóa khi hết giờ.
func _is_valid_draft_hover(hero_id: int) -> bool:
	if hero_id <= 0 or hero_id > 110 or selected_hero_ids.has(hero_id) or HeroDatabase.is_hero_unavailable_for_mode(hero_id, current_mode_id):
		return false
	if is_network_mode or _server_state_received:
		# Online: chỉ tướng trong bể máy chủ cấp mới hợp lệ; chưa có bể
		# thì không tướng nào hợp lệ (không lấy lưới hiện tại làm bể).
		for cid in my_candidate_hero_ids:
			if (cid is int or cid is float) and int(cid) == hero_id:
				return true
		return false
	var in_cap := (hero_id >= 1 and hero_id <= 110) if (AuthManager and AuthManager.is_admin()) else _is_pickable_hero_id(hero_id)
	return in_cap and hero_card_nodes.has(hero_id)

func _draft_hover_display_name(hero_id: int) -> String:
	var hero: Dictionary = HeroDatabase.get_hero(hero_id) if HeroDatabase else {}
	return str(hero.get("name", "Tướng %d" % hero_id))

func _on_server_draft_hover_updated(seat: int, hero_id: int, hero_name: String) -> void:
	if not is_draft_active:
		return
	if seat != (NetworkClient.my_seat if NetworkClient else 1):
		return
	if hero_id > 0 and not _is_valid_draft_hover(hero_id):
		return
	for local_s in draft_slots:
		if int(local_s.get("seatNumber", local_s.get("seat", 0))) == seat:
			if bool(local_s.get("isLocked", false)):
				return
			local_s["hoverHeroId"] = hero_id
			local_s["hoverHeroName"] = _draft_hover_display_name(hero_id) if hero_id > 0 else ""
			var hero = HeroDatabase.get_hero(hero_id) if (HeroDatabase and hero_id > 0) else {}
			for node in left_slot_nodes:
				if int(node.get("data", {}).get("seatNumber", 0)) == seat:
					var av: TextureRect = node["avatar"]
					var hname_l: Label = node["hero_name"]
					var status_l: Label = node["status"]
					if hero_id > 0:
						var tex = HeroDatabase.get_avatar_texture(hero.get("avatarPath", "")) if (HeroDatabase and not hero.is_empty()) else null
						if tex: av.texture = tex
						av.modulate = Color.WHITE
						hname_l.text = _draft_hover_display_name(hero_id)
						hname_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
						status_l.text = "⏳ Đang chọn..."
						status_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
					else:
						var def_tex = HeroDatabase.get_avatar_texture("") if HeroDatabase else null
						if def_tex: av.texture = def_tex
						av.modulate = Color(1.0, 1.0, 1.0, 0.4)
						hname_l.text = "Chưa chọn..."
						hname_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
						status_l.text = "Chờ lượt..."
						status_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
					break
			break

func _on_network_draft_error(message: String) -> void:
	if not is_draft_active:
		return
	print("[HeroSelect] ⚠️ Server phản hồi lỗi: %s" % message)
	var lowered := message.to_lower()
	var is_pick_rejection := "tướng không hợp lệ" in lowered or "đã được chọn" in lowered or "chưa đến lượt" in lowered or "bể tướng" in lowered
	if _pending_pick_hero_id > 0 and is_pick_rejection:
		_rollback_pending_pick()
	# JOIN-DRAFT-KHAN-20261228: loi JOIN (JWT/ghe/resume/mode) phai mo
	# join_in_progress + hien ly do, khong ket man chon tuong.
	if not _draft_joined:
		_draft_join_in_progress = false
		if draft_status_lbl:
			draft_status_lbl.text = message
			_update_lock_in_button_state()
		# PHAT-BO-4CA-20261228: loi JOIN_DRAFT do khoa xep mo cong dem nguoc.
		if NetworkClient and NetworkClient.has_method("pvp_penalty_view"):
			var penalty: Dictionary = NetworkClient.pvp_penalty_view()
			if int(penalty.get("queueLockSeconds", 0)) > 0 or bool(penalty.get("lockUnknown", false)):
				_show_pvp_queue_lock_gate()
	if NetworkClient.is_connected_to_server and ("đã được khóa vào phòng" in lowered or "chưa tham gia phòng" in lowered):
		_on_network_connected_for_draft(true)

func _on_network_draft_closed() -> void:
	if not is_draft_active:
		return
	_draft_joined = false
	_draft_join_in_progress = false
	_server_state_received = false
	_server_pool_received = false
	my_candidate_hero_ids.clear()
	if not is_player_locked:
		_rebuild_hero_grid([])
	_pending_pick_revision = -1
	_pending_pick_retry_sent = false
	_draft_snapshot_retry_sent = false
	_update_lock_in_button_state()
	draft_status_lbl.text = "Mất kết nối máy chủ chọn tướng, đang kết nối lại..."

func _apply_authoritative_draft_slots(server_slots: Array, reveal_for_battle: bool = false, server_selected_ids: Array = []) -> void:
	if server_slots.is_empty():
		return
	for s_info in server_slots:
		if not (s_info is Dictionary):
			continue
		var s_num = int(s_info.get("seatNumber", s_info.get("seat", 0)))
		for local_s in draft_slots:
			if int(local_s.get("seatNumber", local_s.get("seat", 0))) != s_num:
				continue
			var was_locked = bool(local_s.get("isLocked", false))
			var old_hero = local_s.get("chosenHero", {})
			var old_hid = int(old_hero.get("id", 0)) if old_hero is Dictionary else 0
			var old_skin_id := str(local_s.get("skinId", "default"))
			local_s["userId"] = s_info.get("userId", local_s.get("userId", ""))
			local_s["userName"] = s_info.get("userName", local_s.get("userName", ""))
			# Doi theo server lam nguon su that; snapshot thieu doi thi giu doi da biet.
			if _has_team_info(s_info):
				local_s["isDragon"] = _slot_is_dragon(s_info, s_num)
				local_s["teamId"] = _team_id_of(s_info, bool(local_s["isDragon"]))
			if int(s_info.get("seatNumber", s_info.get("seat", 0))) == (NetworkClient.my_seat if NetworkClient else 0):
				my_role = str(s_info.get("role", my_role))
			local_s["role"] = str(s_info.get("role", ""))
			local_s["roleTag"] = DynastyRoleInfo.display_name(local_s["role"])
			local_s["isAI"] = bool(s_info.get("isAI", local_s.get("isAI", false)))
			var hid = int(s_info.get("heroId", 0))
			var server_locked := bool(s_info.get("isLocked", false))
			var is_own_slot: bool = s_num == (NetworkClient.my_seat if NetworkClient else 0)
			if is_own_slot:
				is_player_locked = server_locked
			# A locked VUA is public. All other players remain hidden until battle data arrives.
			if not reveal_for_battle and not _can_reveal_draft_hero({"seatNumber":s_num, "role":local_s["role"], "isLocked":server_locked}):
				hid = 0
			var is_locked := server_locked
			if is_locked:
				var locked_hero: Dictionary = {}
				if hid > 0:
					var hero_value = {}
					if current_mode_id in ["boss_coop", "guild_boss_solo"] and s_num == (2 if current_mode_id == "guild_boss_solo" else 4):
						hero_value = {"id": hid, "name": s_info.get("heroName", "Hộ Quốc Công"), "maxHp": int(s_info.get("maxHp", 16)), "startingHp": int(s_info.get("startingHp", s_info.get("maxHp", 16)))}
					elif HeroDatabase:
						hero_value = HeroDatabase.get_hero(hid)
					if hero_value is Dictionary:
						locked_hero = hero_value
					if locked_hero.is_empty():
						locked_hero = {"id": hid, "name": s_info.get("heroName", "Tướng %d" % hid), "maxHp": int(s_info.get("maxHp", 4))}
					local_s["chosenHero"] = locked_hero
					local_s["heroId"] = hid
					local_s["heroName"] = locked_hero.get("name", s_info.get("heroName", ""))
				else:
					local_s["chosenHero"] = null
				local_s["isLocked"] = true
				local_s["masteryTier"] = int(s_info.get("masteryTier", 0)) if hid > 0 else 0
				local_s["frameId"] = str(s_info.get("frameId", "default")) if hid > 0 else "default"
				local_s["heroLevel"] = clampi(int(s_info.get("heroLevel", 1)), 1, 2)
				var incoming_skin := str(s_info.get("skinId", s_info.get("skin_id", "default"))).strip_edges()
				if incoming_skin.is_empty() or (hid > 0 and HeroDatabase and HeroDatabase.has_method("skin_exists_for_hero") and not HeroDatabase.skin_exists_for_hero(hid, incoming_skin)):
					incoming_skin = "default"
				local_s["skinId"] = incoming_skin
				local_s["maxHp"] = int(s_info.get("maxHp", locked_hero.get("maxHp", 4)))
				if s_info.has("startingHp"):
					local_s["startingHp"] = int(s_info.get("startingHp", local_s["maxHp"]))
				if s_info.has("hp"):
					local_s["hp"] = int(s_info.get("hp", local_s.get("startingHp", local_s["maxHp"])))
				local_s["hoverHeroId"] = 0
				local_s["hoverHeroName"] = ""
				if not was_locked or old_hid != hid or old_skin_id != str(local_s.get("skinId", "default")):
					if not locked_hero.is_empty():
						_lock_hero_for_slot(local_s, locked_hero)
				if is_own_slot and not locked_hero.is_empty():
					_inspect_hero(locked_hero)
				for node in left_slot_nodes:
					if int(node.get("data", {}).get("seatNumber", 0)) == s_num:
						var hidden_status: Label = node["status"]
						hidden_status.text = "Đã chọn tướng"
						hidden_status.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
						break
			else:
				local_s["chosenHero"] = null
				local_s["isLocked"] = false
				if local_s.get("isPlayer", false) and _pending_pick_hero_id <= 0:
					is_player_locked = false
				var hover_hid = int(s_info.get("hoverHeroId", 0)) if is_own_slot else 0
				if hover_hid > 0 and not _is_valid_draft_hover(hover_hid):
					hover_hid = 0
				var hover_hname = _draft_hover_display_name(hover_hid) if hover_hid > 0 else ""
				local_s["hoverHeroId"] = hover_hid
				local_s["hoverHeroName"] = hover_hname
				if hover_hid > 0:
					local_s["hoverHeroId"] = hover_hid
					local_s["hoverHeroName"] = hover_hname
				var active_hid = hover_hid if hover_hid > 0 else int(local_s.get("hoverHeroId", 0))
				var active_hname = hover_hname if not hover_hname.is_empty() else str(local_s.get("hoverHeroName", ""))
				for node in left_slot_nodes:
					if int(node.get("data", {}).get("seatNumber", 0)) == s_num:
						var av: TextureRect = node["avatar"]
						var hname_l: Label = node["hero_name"]
						var status_l: Label = node["status"]
						if active_hid > 0:
							var hero_h = HeroDatabase.get_hero(active_hid) if HeroDatabase else {}
							var tex = HeroDatabase.get_avatar_texture(hero_h.get("avatarPath", "")) if HeroDatabase else null
							if tex: av.texture = tex
							av.modulate = Color.WHITE
							hname_l.text = _draft_hover_display_name(active_hid)
							hname_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
							status_l.text = "⏳ Đang chọn..."
							status_l.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
						elif not local_s.get("isPlayer", false) or not _is_my_turn():
							var def_tex = HeroDatabase.get_avatar_texture("") if HeroDatabase else null
							if def_tex: av.texture = def_tex
							av.modulate = Color(1.0, 1.0, 1.0, 0.4)
							hname_l.text = "Chưa chọn..."
							hname_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
							status_l.text = "Chờ lượt..."
							status_l.add_theme_color_override("font_color", COLOR_TEXT_MUTED)
						break
			if not _can_reveal_draft_hero(local_s):
				for node in left_slot_nodes:
					if int(node.get("data", {}).get("seatNumber", 0)) == s_num:
						node["avatar"].texture = HeroDatabase.get_avatar_texture("") if HeroDatabase else null
						node["avatar"].modulate = Color(1, 1, 1, 0.4)
						node["hero_name"].text = "Tướng được giữ kín"if server_locked else "Chưa chọn..."
						break
			for node in left_slot_nodes:
				if int(node.get("data", {}).get("seatNumber", 0)) != s_num:
					continue
				var team_lbl = node.get("team")
				if team_lbl and is_instance_valid(team_lbl):
					var role_text := str(local_s.get("role", ""))
					if not role_text.is_empty():
						team_lbl.text = DynastyRoleInfo.display_name(role_text)
						team_lbl.add_theme_color_override("font_color", DynastyRoleInfo.get_color(role_text))
					else:
						var slot_dragon := _slot_is_dragon(local_s, s_num)
						team_lbl.text = "LONG" if slot_dragon else "PHỤNG"
						team_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN if slot_dragon else COLOR_PHOENIX_RED)
				var av_bg = node.get("bg")
				if av_bg and is_instance_valid(av_bg):
					av_bg.texture = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
				var seat_lbl = node.get("player")
				if seat_lbl and is_instance_valid(seat_lbl):
					seat_lbl.text = _get_anonymous_slot_name(_find_draft_slot_index(s_num))
				break
			break
	selected_hero_ids.clear()
	for s_hid in server_selected_ids:
		var hid_val := int(s_hid)
		if hid_val > 0 and not selected_hero_ids.has(hid_val):
			selected_hero_ids.append(hid_val)
	for local_s in draft_slots:
		if local_s.get("isLocked", false):
			var chosen = local_s.get("chosenHero", {})
			if chosen is Dictionary and chosen.has("id"):
				var hid_val := int(chosen["id"])
				if hid_val > 0 and not selected_hero_ids.has(hid_val):
					selected_hero_ids.append(hid_val)
	var own_hero_id := 0
	for local_s in draft_slots:
		if local_s.get("isPlayer", false):
			var chosen = local_s.get("chosenHero", {})
			if chosen is Dictionary and chosen.has("id"):
				own_hero_id = int(chosen["id"])
			break
	for hid in selected_hero_ids:
		if hero_card_nodes.has(hid):
			if hid != own_hero_id or not is_player_locked:
				hero_card_nodes[hid].visible = false
				hero_card_nodes[hid].mouse_filter = Control.MOUSE_FILTER_IGNORE
			hero_card_nodes[hid].modulate = Color(0.4, 0.4, 0.4, 0.8)
	var cur_inspect_id := int(inspecting_hero.get("id", 0)) if inspecting_hero is Dictionary else 0
	if cur_inspect_id > 0 and cur_inspect_id in selected_hero_ids and not is_player_locked:
		var next_cand := _get_first_available_candidate()
		if not next_cand.is_empty():
			_inspect_hero(next_cand)
	if _pending_pick_hero_id > 0:
		var my_slot: Dictionary = {}
		for local_s in draft_slots:
			if int(local_s.get("seatNumber", 0)) == _pending_pick_seat:
				my_slot = local_s
				break
		if not my_slot.is_empty():
			var pending_hero = my_slot.get("chosenHero", {})
			var is_locked = bool(my_slot.get("isLocked", false))
			var picked_hid = int(pending_hero.get("id", 0)) if pending_hero is Dictionary else 0
			if is_locked and picked_hid == _pending_pick_hero_id:
				_pending_pick_hero_id = 0
				_pending_pick_seat = 0
				_pending_pick_revision = 0
				_pending_pick_retry_sent = false
				is_player_locked = true
			elif is_locked:
				_pending_pick_hero_id = 0
				_pending_pick_seat = 0
				_pending_pick_revision = 0
				_pending_pick_retry_sent = false
				is_player_locked = is_locked
			elif _last_draft_revision > _pending_pick_revision and not _pending_pick_retry_sent and _is_my_turn() and NetworkClient and NetworkClient.is_connected_to_server:
				# The room advanced without echoing the lock. Retry once against the
				# newer authoritative revision instead of forcing a second manual pick.
				_pending_pick_retry_sent = true
				_pending_pick_revision = _last_draft_revision
				var retry_hero := HeroDatabase.get_hero(_pending_pick_hero_id) if HeroDatabase else {}
				NetworkClient.send_pick_hero(_pending_pick_hero_id, str(retry_hero.get("name", "")))

func _on_server_draft_state_updated(data: Dictionary) -> void:
	if not is_draft_active:
		return
	if current_mode_id in ["boss_coop", "guild_boss_solo"] and data.get("slots", []).size() == (2 if current_mode_id == "guild_boss_solo" else 4):
		for slot in data.slots:
			if int(slot.get("seat", slot.get("seatNumber", 0))) == (2 if current_mode_id == "guild_boss_solo" else 4) and not (slot.get("isLocked", false) and int(slot.get("heroId", 0)) == 101):
				NetworkClient.leave_room()
				_show_no_server_modal("Máy chủ chưa cấp tướng Boss. Vui lòng thử tìm trận lại hoặc về sảnh.", "Phòng Boss chưa sẵn sàng")
				return
	_server_state_received = true
	if HeroDatabase and HeroDatabase.has_method("apply_free_week_contract"):
		HeroDatabase.apply_free_week_contract(data, "server")
	_refresh_free_week_strip()
	_draft_snapshot_retry_sent = false
	var incoming_slots = data.get("slots", [])
	var incoming_snapshot_complete := incoming_slots is Array and _draft_snapshot_is_complete(incoming_slots)
	var revision := int(data.get("revision", 0))
	# A complete roster can recover a lost DRAFT_COMPLETED packet even when its
	# revision was queued before a later timer snapshot; never discard it first.
	if revision > 0 and revision < _last_draft_revision and not incoming_snapshot_complete:
		return
	# A reconnect can deliver snapshots queued before our pick. Do not let one
	# of those snapshots reopen the local seat while the server is confirming it.
	# A complete snapshot is an exception: it is enough to recover from a lost
	# DRAFT_COMPLETED packet and must never be discarded as an older echo.
	if _pending_pick_hero_id > 0 and _draft_joined and _server_state_received and revision > 0 and revision <= _pending_pick_revision and not incoming_snapshot_complete:
		return
	if revision > 0:
		_last_draft_revision = revision

	var phase = data.get("phase", "PICKING")
	var t = int(data.get("timer", 0))
	turn_timer = float(t)
	# Vương Triều: Quân Vương (ghế 1) luôn khóa tướng trước; các ghế còn lại
	# chỉ được mở sau khi ghế 1 đã khóa.
	if current_mode_id.begins_with("dynasty_") and draft_slots.size() > 4 and not bool(draft_slots[0].get("isLocked", false)):
		current_picker_index = 0
		if not _is_my_turn():
			draft_status_lbl.text = "⏳ Đang chờ Quân Vương chọn tướng..."
			draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)

	if phase == "COUNTDOWN":
		draft_status_lbl.text = "ĐÃ KHÓA ĐỦ %d CHIẾN TƯỚNG! VÀO TRẬN TRONG %d..."% [draft_slots.size(), t]
		draft_status_lbl.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
		turn_timer_lbl.text = "%ds"% t

	# Đọc danh sách ghế đang chọn và vòng chọn từ Server (2 người chọn 1 lúc)
	var server_active = data.get("activeSeats", [])
	if server_active is Array and not server_active.is_empty():
		active_pick_seats.clear()
		for s in server_active:
			active_pick_seats.append(int(s))
	else:
		# Older Cloud snapshots omit activeSeats; currentSeat is still authoritative.
		active_pick_seats.clear()
		var fallback_seat := int(data.get("currentSeat", 0))
		if fallback_seat > 0:
			active_pick_seats.append(fallback_seat)
	draft_round = int(data.get("round", 1))

	# The server publishes a seat and a canonical index. Resolve by seat locally
	# because matchmaking snapshots can arrive with slots in a different order.
	var server_current_seat := int(data.get("currentSeat", 0))
	var local_picker_index := _find_draft_slot_index(server_current_seat)
	if local_picker_index >= 0:
		current_picker_index = local_picker_index
	else:
		current_picker_index = int(data.get("currentPickerIndex", 0))
	turn_timer_lbl.text = "⏳ %ds"% t
	var server_seat = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	for local_s in draft_slots:
		local_s["isPlayer"] = int(local_s.get("seatNumber", local_s.get("seat", 0))) == server_seat

	# Đồng bộ trạng thái khóa và phe từ Server.
	var server_slots = incoming_slots
	var server_selected_ids = data.get("selectedHeroIds", [])
	if server_slots is Array:
		# COUNTDOWN snapshots are also authoritative completion snapshots.  A
		# DRAFT_COMPLETED packet can be lost during a reconnect, so keep the
		# complete roster and launch from this snapshot instead of returning above.
		_apply_authoritative_draft_slots(server_slots, incoming_snapshot_complete, server_selected_ids if server_selected_ids is Array else [])
		# Older/overloaded gateways can drop the final DRAFT_COMPLETED packet.
		# The authoritative snapshot already contains the same completion state, so
		# enter the battle as soon as every seat is locked.
		if incoming_snapshot_complete:
			_on_draft_completed()
			return
		# Do not let an incomplete countdown snapshot fall through and reopen the
		# picker while the server is finishing the draft.
		if phase == "COUNTDOWN":
			return
		var is_my_active_seat := _is_my_turn()
		# Đồng bộ bể tướng máy chủ cấp cho ghế mình (candidateHeroIds).
		# Lưới chỉ hiện đúng bể này; chưa tới lượt bể rỗng thì lưới trống,
		# không hiện danh tướng xem trước rồi bấm bị báo không trong bể.
		for s_info in server_slots:
			if not (s_info is Dictionary):
				continue
			if int(s_info.get("seatNumber", s_info.get("seat", 0))) == server_seat:
				var c_ids = s_info.get("candidateHeroIds", [])
				var new_ids: Array[int] = _sanitize_pool_ids(c_ids) if c_ids is Array else []
				var pool_changed := new_ids != _sanitize_pool_ids(my_candidate_hero_ids)
				my_candidate_hero_ids = new_ids
				_server_pool_received = not new_ids.is_empty()
				# BE0-2V2-KHAN-20261228: dung luot ma be rong thi xin lai
				# JOIN (tran 3 lan, cach 2,5 giay) de server sinh be; co be
				# that thi reset dem. Chua toi luot be rong la dung, khong xin.
				if not new_ids.is_empty():
					_pool_empty_rejoin_attempts = 0
				elif is_my_active_seat and not is_player_locked and _draft_joined and not _draft_join_in_progress and _pool_empty_rejoin_attempts < 3 and Time.get_ticks_msec() - _pool_empty_rejoin_last_msec >= 2500:
					_pool_empty_rejoin_attempts += 1
					_pool_empty_rejoin_last_msec = Time.get_ticks_msec()
					call_deferred("_pool_empty_rejoin")
				if not is_player_locked and (pool_changed or hero_card_nodes.size() != _get_preview_pool().size()):
					_rebuild_hero_grid(_get_preview_pool())
				break
	if current_mode_id.begins_with("dynasty_"):
		# Do not render any other seat's selection, name, preview, or role on this screen.
		for node in left_slot_nodes:
			var node_data: Dictionary = node.get("data", {})
			var node_seat := int(node_data.get("seatNumber", 0))
			if node_seat == server_seat:
				continue
			var other_name: Label = node.get("hero_name")
			var other_status: Label = node.get("status")
			if other_name and is_instance_valid(other_name): other_name.text = ""
			if other_status and is_instance_valid(other_status): other_status.text = ""

	_highlight_active_picker(current_picker_index)
	_update_lock_in_button_state()
	if current_mode_id.begins_with("dynasty_"):
		if _is_my_turn():
			var inspecting_id := int(inspecting_hero.get("id", 0))
			if inspecting_id <= 0 or not hero_card_nodes.has(inspecting_id) or inspecting_id in selected_hero_ids:
				var candidate := _get_first_available_candidate()
				if not candidate.is_empty():
					_inspect_hero(candidate)
		if is_player_locked:
			var own_idx := _find_draft_slot_index(server_seat)
			var own_hero = draft_slots[own_idx].get("chosenHero", {}) if own_idx >= 0 else {}
			if own_hero is Dictionary and not own_hero.is_empty() and (hero_card_nodes.size() != 1 or not hero_card_nodes.has(int(own_hero.get("id", 0)))):
				_rebuild_hero_grid([own_hero])
		_update_dynasty_draft_ui()
		return

	# Cập nhật nhãn trạng thái theo lượt
	var active_slot: Dictionary = draft_slots[current_picker_index] if current_picker_index < draft_slots.size() else {}
	if current_mode_id.begins_with("dynasty_") and not my_role.is_empty():
		var role_name: String = DynastyRoleInfo.display_name(my_role)
		var role_goal: String = str({"KING": "bảo vệ bản thân và tiêu diệt mọi kẻ thù", "LOYALIST": "tiêu diệt hết Phản Tặc và Nội Gián", "REBEL": "tiêu diệt Quân Vương", "SPY": "tiêu diệt tất cả ngoại trừ Quân Vương, sau đó tiêu diệt Quân Vương"}.get(my_role, "hoàn thành mục tiêu vai trò"))
		var role_text: String = "Bạn là %s\n%s\nNgồi vị trí: %d" % [role_name, role_goal, NetworkClient.my_seat if NetworkClient else 1]
		if role_info_lbl and is_instance_valid(role_info_lbl):
			role_info_lbl.text = role_text
			role_info_lbl.add_theme_color_override("font_color", DynastyRoleInfo.get_color(my_role))
	if _is_my_turn():
		if not is_player_locked:
			var cur_hid = int(inspecting_hero.get("id", 0)) if inspecting_hero is Dictionary else 0
			if cur_hid == 0 or cur_hid in selected_hero_ids:
				var candidate = _get_first_available_candidate()
				if not candidate.is_empty():
					_inspect_hero(candidate)
		draft_status_lbl.text = "ĐẾN LƯỢT BẠN CHỌN TƯỚNG! (Còn %d giây)"% t
		draft_status_lbl.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	else:
		if current_mode_id in ["2v2", "brawl_weekly","boss_coop","guild_boss_solo"] and not active_pick_seats.has(server_seat):
			var waiting_seat = int(active_slot.get("seatNumber", server_current_seat))
			var own_slot_idx := _find_draft_slot_index(server_seat)
			var own_slot: Dictionary = draft_slots[own_slot_idx] if own_slot_idx >= 0 else {}
			var own_hero = own_slot.get("chosenHero", {})
			if bool(own_slot.get("isLocked", false)) and own_hero is Dictionary and not own_hero.is_empty():
				_rebuild_hero_grid([own_hero])
				draft_status_lbl.text = "BẠN ĐÃ CHỌN: %s"% own_hero.get("name", "TƯỚNG")
			else:
				if hero_card_nodes.is_empty():
					_rebuild_hero_grid(_get_preview_pool())
				if hero_wait_lbl and is_instance_valid(hero_wait_lbl):
					hero_wait_lbl.text = "⏳ Đang chờ Người chơi %d chọn — bể tướng của bạn hiện khi tới lượt"% waiting_seat
					hero_wait_lbl.visible = true
				draft_status_lbl.text = "ĐANG CHỜ NGƯỜI CHƠI %d CHỌN"% waiting_seat
		elif current_mode_id.begins_with("dynasty_"):
			draft_status_lbl.text = "⏳ Đang chờ người chơi khác chọn tướng (%ds)..."% t
		else:
			draft_status_lbl.text = "⏳ Đang chờ người khác chọn tướng (%ds)..."% t
		draft_status_lbl.add_theme_color_override("font_color", COLOR_DRAGON_CYAN)

func _draft_snapshot_is_complete(server_slots: Array) -> bool:
	if server_slots.size() < draft_slots.size() or draft_slots.is_empty():
		return false
	for slot in server_slots:
		if not (slot is Dictionary) or not bool(slot.get("isLocked", false)) or int(slot.get("heroId", 0)) <= 0:
			return false
	return true

func _on_server_draft_completed(data: Dictionary) -> void:
	if is_draft_active and not _battle_launch_in_progress:
		var server_slots = data.get("slots", [])
		var server_selected_ids = data.get("selectedHeroIds", [])
		if server_slots is Array:
			_apply_authoritative_draft_slots(server_slots, true, server_selected_ids if server_selected_ids is Array else [])
		current_picker_index = draft_slots.size()
		_on_draft_completed()

func _on_draft_completed() -> void:
	if not is_draft_active or _battle_launch_in_progress:
		return
	_battle_launch_in_progress = true
	is_draft_active = false
	turn_timer_lbl.text = "SẴN SÀNG!"
	draft_status_lbl.text = "TẤT CẢ XUẤT TRẬN!"
	draft_status_lbl.add_theme_color_override("font_color", Color(0.35, 0.95, 0.5, 1.0))
	AudioManager.play_victory()

	# Đảm bảo tất cả các ghế đều đã có tướng hợp lệ
	for slot in draft_slots:
		var hero = slot.get("chosenHero", null)
		if not bool(slot.get("isLocked", false)) or hero == null or not (hero is Dictionary) or hero.is_empty():
			var cand = _get_first_available_candidate()
			_lock_hero_for_slot(slot, cand)

	# Lưu danh sách 4 tướng đã chọn vào AppwriteMatchmaking để battle_2v2.tscn sử dụng
	if AppwriteMatchmaking:
		if AppwriteMatchmaking.current_room is Dictionary:
			AppwriteMatchmaking.current_room["draft_slots"] = draft_slots
		AppwriteMatchmaking.draft_slots = draft_slots

	draft_status_lbl.text = "Đang mở bàn đấu…"
	_ui_feedback("reward", true)
	_ui_pulse(draft_status_lbl, 1.08)
	var scene_path := "res://scenes/battle_2v2.tscn"
	# A threaded request can remain in progress forever on a partially imported
	# client resource. Load the packed scene directly so draft completion cannot
	# leave the player stuck on this screen.
	var battle_scene := ResourceLoader.load(scene_path, "PackedScene") as PackedScene
	if battle_scene == null:
		_battle_launch_in_progress = false
		_show_no_server_modal("Hãy về sảnh để thử lại.", "Không thể tải bàn đấu")
		return
	print("[HeroSelect] DRAFT_COMPLETED đã nhận, chuyển sang bàn đấu.")
	NetworkClient.pending_draft_opening = true
	if get_tree().change_scene_to_packed(battle_scene) != OK:
		_battle_launch_in_progress = false
		NetworkClient.pending_draft_opening = false
		_show_no_server_modal("Hãy về sảnh để thử lại.", "Không thể mở bàn đấu")

func _show_battle_launch_dialog() -> void:
	var overlay = ColorRect.new()
	overlay.set_anchors_preset(PRESET_FULL_RECT)
	overlay.color = Color(0.02, 0.04, 0.08, 0.85)
	add_child(overlay)

	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(560, 360)
	panel.set_anchors_preset(PRESET_TOP_LEFT)
	var p_style = StyleBoxFlat.new()
	p_style.bg_color = Color(0.08, 0.22, 0.15, 0.98)
	p_style.border_width_left = 2
	p_style.border_width_top = 2
	p_style.border_width_right = 2
	p_style.border_width_bottom = 2
	p_style.border_color = COLOR_GOLD_PRIMARY
	p_style.corner_radius_top_left = 10
	p_style.corner_radius_top_right = 10
	p_style.corner_radius_bottom_right = 10
	p_style.corner_radius_bottom_left = 10
	panel.add_theme_stylebox_override("panel", p_style)
	overlay.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 20)
	margin.add_theme_constant_override("margin_right", 20)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 20)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 14)
	margin.add_child(vbox)

	var title = Label.new()
	title.text = "BOSS QUÂN ĐOÀN 1v1 · SẴN SÀNG" if current_mode_id == "guild_boss_solo" else ("HỘ QUỐC CÔNG BOSS · ĐỘI HÌNH SẴN SÀNG" if current_mode_id == "boss_coop" else "ĐỘI HÌNH XUẤT QUÂN 2v2 ĐÃ SẴN SÀNG")
	title.add_theme_font_size_override("font_size", 16)
	title.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vbox.add_child(title)

	var teams_vbox = VBoxContainer.new()
	teams_vbox.add_theme_constant_override("separation", 8)
	vbox.add_child(teams_vbox)

	for i in range(draft_slots.size()):
		var s = draft_slots[i]
		if not (s is Dictionary):
			continue
		var hero = s.get("chosenHero", {})
		if not (hero is Dictionary):
			hero = {}
		var hname = hero.get("name", "Vô Danh Tướng")
		var row = HBoxContainer.new()
		var team_tag = Label.new()
		team_tag.text = "VƯƠNG"if str(s.get("role", "")) == "KING"else "?"
		if current_mode_id in ["boss_coop", "guild_boss_solo"]: team_tag.text = "BOSS"if int(s.seatNumber) == (2 if current_mode_id == "guild_boss_solo" else 4) else ("KHIÊU CHIẾN" if current_mode_id == "guild_boss_solo" else "HỘ QUỐC")
		team_tag.add_theme_color_override("font_color", COLOR_GOLD_ACCENT if str(s.get("role", "")) == "KING" else COLOR_TEXT_MUTED)
		team_tag.add_theme_font_size_override("font_size", 13)
		row.add_child(team_tag)

		var p_lbl = Label.new()
		p_lbl.text = "%s → Tướng: %s"% [_get_anonymous_slot_name(i), hname]
		p_lbl.add_theme_font_size_override("font_size", 13)
		p_lbl.add_theme_color_override("font_color", Color.WHITE)
		row.add_child(p_lbl)

		teams_vbox.add_child(row)

	var btn_hbox = HBoxContainer.new()
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_hbox.add_theme_constant_override("separation", 16)
	vbox.add_child(btn_hbox)

	var home_btn = Button.new()
	home_btn.custom_minimum_size = Vector2(200, 44)
	home_btn.text = "VỀ ĐẠI SẢNH"
	_style_cancel_small_btn(home_btn)
	home_btn.pressed.connect(func():
		if NetworkClient:
			NetworkClient.room_id = ""
		get_tree().change_scene_to_file("res://scenes/home.tscn")
	)
	btn_hbox.add_child(home_btn)

func _format_skill_bbcode(raw_text: String) -> String:
	var out := raw_text.replace("[", "[lb]").replace("]", "[rb]")
	# Tên skill đầu dòng: viết đặc biệt màu vàng + in đậm (Thành chốt).
	var name_re := RegEx.new()
	if name_re.compile("(?m)^([^:\n]{2,42}):") == OK:
		out = name_re.sub(out, "[b][color=#FFD86B]$1:[/color][/b]", true)
	var patterns := [
		["(*UTF)(*UCP)(?i)\\b(sát thương|Trảm - Hỏa|Trảm - Thủy|Trảm - Lôi|Trảm|Huyết Chiến|Mưa Tên Liên Châu|Giặc Tới|Đại Hồng Thủy)\\b", "[b][color=#FF7A7A]$1[/color][/b]"],
		["(*UTF)(*UCP)(?i)\\b(hồi [0-9]+ Máu|Bánh Chưng|Hủ Rượu|Đỡ)\\b", "[b][color=#6EE7B7]$1[/color][/b]"],
		["(*UTF)(*UCP)(?i)\\b(rút thêm [0-9X]+ lá(?: bài)?|rút [0-9X]+ lá(?: bài)?|Ngựa \\+1|Ngựa -1|Trang bị|Vũ Khí|Áo Giáp|Cẩm Nang)\\b", "[b][color=#5CE1E6]$1[/color][/b]"],
		["(*UTF)(*UCP)(?i)\\b(Cuối lượt|Đầu lượt|Giai đoạn Rút bài|Giai đoạn Ra bài|Giai đoạn Bỏ bài|Phán xét|bài Đen|bài Đỏ|bài Cam|bài Xanh Dương|lá Đen|lá Đỏ|lá Cam|lá Xanh Dương|Đen|Đỏ|Cam|Xanh Dương)\\b", "[b][color=#FFD86B]$1[/color][/b]"]
	]
	for p in patterns:
		var re := RegEx.new()
		if re.compile(p[0]) == OK:
			out = re.sub(out, p[1], true)
	out = out.replace("[lb]", "[").replace("[rb]", "]")
	return out

func _on_exit_pressed() -> void:
	AudioManager.play_card_select()
	if draft_exit_confirm_modal and is_instance_valid(draft_exit_confirm_modal) and draft_exit_confirm_modal.visible:
		draft_exit_confirm_modal.visible = false
		return
	if not is_draft_active or OS.has_feature("headless"):
		_confirm_exit_draft()
		return
	_show_draft_exit_confirm_modal()

func _show_draft_exit_confirm_modal() -> void:
	if draft_exit_confirm_modal and is_instance_valid(draft_exit_confirm_modal):
		draft_exit_confirm_modal.visible = true
		return
	draft_exit_confirm_modal = Control.new()
	draft_exit_confirm_modal.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	draft_exit_confirm_modal.z_index = 400
	draft_exit_confirm_modal.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(draft_exit_confirm_modal)

	var dim := ColorRect.new()
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.color = Color(0.01, 0.02, 0.05, 0.80)
	draft_exit_confirm_modal.add_child(dim)

	var panel := Panel.new()
	panel.name = "DraftExitPanel"
	panel.set_anchors_preset(PRESET_TOP_LEFT)
	panel.custom_minimum_size = Vector2.ZERO
	var ps := StyleBoxFlat.new()
	ps.bg_color = Color(0.06, 0.17, 0.12, 0.98)
	ps.border_color = Color(0.95, 0.42, 0.42, 0.92)
	ps.set_border_width_all(2)
	ps.set_corner_radius_all(12)
	ps.content_margin_left = 20
	ps.content_margin_right = 20
	ps.content_margin_top = 16
	ps.content_margin_bottom = 16
	panel.add_theme_stylebox_override("panel", ps)
	draft_exit_confirm_modal.add_child(panel)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 12)
	vb.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	vb.offset_left = 20
	vb.offset_right = -20
	vb.offset_top = 16
	vb.offset_bottom = -16
	panel.add_child(vb)

	var t := Label.new()
	t.text = "RỜI PHÒNG CHỌN TƯỚNG?"
	t.add_theme_font_size_override("font_size", 16)
	t.add_theme_color_override("font_color", COLOR_GOLD_ACCENT)
	vb.add_child(t)

	var d := Label.new()
	d.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d.size_flags_horizontal = SIZE_EXPAND_FILL
	# PHAT-BO-PVP-20261228: bỏ draft PvP cũng phạt như bỏ trận.
	var is_pvp_draft: bool = NetworkClient != null and NetworkClient.has_method("is_pvp_rank_mode") and bool(NetworkClient.is_pvp_rank_mode(current_mode_id))
	d.text = NetworkClient.pvp_penalty_warning_text("draft") if is_pvp_draft else "Nếu thoát ngay bây giờ, quá trình chọn tướng của bạn sẽ bị hủy và quay lại Sảnh chính."
	d.add_theme_font_size_override("font_size", 13)
	d.add_theme_color_override("font_color", Color(0.88, 0.92, 0.98, 1.0))
	vb.add_child(d)

	var hb := HBoxContainer.new()
	hb.alignment = BoxContainer.ALIGNMENT_END
	hb.size_flags_horizontal = SIZE_EXPAND_FILL
	hb.add_theme_constant_override("separation", 10)
	vb.add_child(hb)

	var stay := Button.new()
	stay.text = "Ở LẠI CHỌN TƯỚNG"
	stay.custom_minimum_size = Vector2(0, 44)
	stay.pressed.connect(func():
		if is_instance_valid(draft_exit_confirm_modal):
			draft_exit_confirm_modal.visible = false
	)
	hb.add_child(stay)

	var leave := Button.new()
	leave.text = "BỎ DRAFT · −10 HẠNG" if (NetworkClient and NetworkClient.has_method("is_pvp_rank_mode") and bool(NetworkClient.is_pvp_rank_mode(current_mode_id))) else "RỜI PHÒNG"
	leave.custom_minimum_size = Vector2(0, 44)
	_style_cancel_small_btn(leave)
	leave.pressed.connect(_confirm_exit_draft)
	hb.add_child(leave)
	for button in [stay, leave]:
		button.size_flags_horizontal = SIZE_EXPAND_FILL
		button.add_theme_font_size_override("font_size", 12)
	var fit_actions := func():
		var compact := panel.size.x < 400.0
		stay.custom_minimum_size.x = 0.0 if compact else 160.0
		leave.custom_minimum_size.x = 0.0 if compact else 120.0
		stay.size_flags_horizontal = SIZE_EXPAND_FILL if compact else SIZE_SHRINK_END
		leave.size_flags_horizontal = SIZE_EXPAND_FILL if compact else SIZE_SHRINK_END
	panel.resized.connect(fit_actions)
	var fit_panel := func():
		draft_exit_confirm_modal.set_size(get_viewport_rect().size)
		draft_exit_confirm_modal.position = Vector2.ZERO
		var panel_width := minf(430.0, maxf(0.0, get_viewport_rect().size.x - 32.0))
		panel.size = Vector2(panel_width, 238.0 if (NetworkClient and NetworkClient.has_method("is_pvp_rank_mode") and bool(NetworkClient.is_pvp_rank_mode(current_mode_id))) else 190.0)
		panel.position = (get_viewport_rect().size - panel.size) * 0.5
		fit_actions.call()
	get_viewport().size_changed.connect(fit_panel)
	fit_panel.call()

func _confirm_exit_draft() -> void:
	# PHAT-BO-PVP-20261228: gửi ABANDON_MATCH thật; chưa gửi được thì giữ
	# active match để popup sảnh thử lại, không lách phạt bằng xóa local.
	is_draft_active = false
	if NetworkClient:
		var sent: bool = false
		if NetworkClient.has_method("abandon_current_match"):
			sent = bool(NetworkClient.abandon_current_match(current_mode_id, "draft"))
		if sent:
			NetworkClient.clear_active_match()
		NetworkClient.room_id = ""
	get_tree().change_scene_to_file("res://scenes/home.tscn")

# --- Button Styling Helpers ---
func _style_gold_confirm_btn(btn: Button) -> void:
	var norm = StyleBoxFlat.new()
	norm.bg_color = Color("#d9a441")
	norm.set_border_width_all(1)
	norm.border_color = Color("#ffedb9")
	norm.set_corner_radius_all(12)
	norm.shadow_color = Color(0.85, 0.64, 0.25, 0.4)
	norm.shadow_size = 12
	norm.shadow_offset = Vector2(0, 4)

	var hov = norm.duplicate()
	hov.bg_color = Color("#eabd5f")
	hov.shadow_size = 16

	var press = norm.duplicate()
	press.bg_color = Color("#b9852f")
	press.shadow_size = 5

	var dis = norm.duplicate()
	dis.bg_color = Color("#3c4a3e")
	dis.border_color = Color("#6d7a68")
	dis.shadow_size = 0
	btn.add_theme_color_override("font_color", Color("#14291c"))
	btn.add_theme_color_override("font_hover_color", Color("#0c1f14"))
	btn.add_theme_color_override("font_pressed_color", Color("#0c1f14"))
	btn.add_theme_color_override("font_disabled_color", Color("#c8d2bd"))

	btn.add_theme_stylebox_override("normal", norm)
	btn.add_theme_stylebox_override("hover", hov)
	btn.add_theme_stylebox_override("pressed", press)
	btn.add_theme_stylebox_override("disabled", dis)

func _style_cancel_small_btn(btn: Button) -> void:
	var norm = StyleBoxFlat.new()
	norm.bg_color = Color("#0e2a20e6")
	norm.set_border_width_all(1)
	norm.border_color = Color("#c9a65c88")
	norm.set_corner_radius_all(12)
	norm.shadow_color = Color(0, 0, 0, 0.35)
	norm.shadow_size = 8
	norm.shadow_offset = Vector2(0, 3)

	var hov = norm.duplicate()
	hov.bg_color = Color("#4a171c")
	hov.border_color = Color("#ff8a7a")
	_attach_button_motion(btn)

	btn.add_theme_stylebox_override("normal", norm)
	btn.add_theme_stylebox_override("hover", hov)
	btn.add_theme_stylebox_override("pressed", norm)
	btn.add_theme_color_override("font_color", Color.WHITE)

# --- Automated Verification Helper ---
func _run_automated_screenshot() -> void:
	print("[HeroSelect] Chờ dựng hình giao diện Chọn Tướng...")
	await get_tree().create_timer(0.6).timeout
	var tex = get_viewport().get_texture()
	if tex:
		var img = tex.get_image()
		if img:
			var path = "res://hero_select_screenshot.png"
			if OS.has_environment("DVC_SCREENSHOT_DIR"):
				path = OS.get_environment("DVC_SCREENSHOT_DIR").path_join(path.get_file())
			var err = img.save_png(path)
			if err == OK:
				print("[HeroSelect] Đã lưu ảnh chụp Chọn Tướng tại: ", path)
			else:
				print("[HeroSelect] Lỗi lưu ảnh chụp: ", err)
	await get_tree().create_timer(0.2).timeout
	get_tree().quit()
