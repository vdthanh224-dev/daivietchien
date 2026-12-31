extends Control

signal closed

const LevelBadge = preload("res://scripts/ui/hero_level_badge.gd")
const CloseXButtonUI = preload("res://scripts/ui/close_x_button.gd")
const Card = preload("res://scripts/resources/card_resource.gd")
const GOLD := Color("#efd296")
const INK := Color("#0c1a18")
const PAPER := Color("#f4eddb")
const MUTED := Color("#adbbb1")
const JADE := Color("#84cdb0")
const RED := Color("#f7a8a0")
const LOTUS_FULL = preload("res://assets/ui/lotus_full.png")
const LOTUS_EMPTY = preload("res://assets/ui/lotus_empty.png")
const BOLD = preload("res://assets/fonts/main_font_bold.ttf")
const BG_DRAGON = preload("res://assets/ui/hero_backgrounds/bg_hero_green.png")
const BG_PHOENIX = preload("res://assets/ui/hero_backgrounds/bg_hero_red.png")
const BG_NEUTRAL = preload("res://assets/ui/hero_backgrounds/bg_hero_white.png")
const EQUIPMENT := [
	["Vũ khí", "weapon", "weapon", Card.CardSubType.VU_KHI],
	["Giáp", "armor", "armor", Card.CardSubType.AO_GIAP],
	["Ngựa +1", "def_horse", "defensive_mount", Card.CardSubType.NGUA_THU],
	["Ngựa −1", "off_horse", "offensive_mount", Card.CardSubType.NGUA_CONG],
	["Bảo vật", "treasure", "treasure", Card.CardSubType.BRONZE_DRUM],
]
const JUDGMENTS := {
	"dai_hong_thuy": ["Đại Hồng Thủy", "Đầu lượt, lật 1 lá. Bài Đen từ 1 đến 6 gây sát thương Thủy gốc = 7,5 × Võ người ghim lá (qua giảm Trí). Nếu trượt, chuyển lá này sang ghế kế tiếp đủ điều kiện.", "has_dai_hong_thuy", ["dai_hong_thuy", "lightning", "19", "8", "đại hồng thủy"]],
	"cat_luong": ["Cắt Đường Lương", "Đầu lượt, lật 1 lá. Nếu lá đó không phải màu Xanh Dương, bỏ qua giai đoạn Rút Bài.", "has_cat_luong", ["cat_luong", "supply_shortage", "20", "12", "cắt đường lương"]],
	"tram_ao": ["Trầm Ảo Sa Bẫy", "Đầu lượt, lật 1 lá. Nếu lá đó không phải màu Đỏ, bỏ qua giai đoạn Ra Bài.", "has_tram_ao", ["tram_ao", "acedia", "21", "13", "trầm ảo sa bẫy"]],
	"bai_coc": ["Bãi Cọc Bạch Đằng", "Chỉ kích hoạt khi mục tiêu dùng lá Trảm (không kích hoạt khi đặt Chiến Mã): lật 1 lá rồi bỏ Bãi Cọc. Bài Đen/Xanh Dương hủy hành động và gây sát thương gốc = 2,5 × Võ người ghim lá (qua giảm Trí). Bài Đỏ/Cam cho phép tiếp tục.", "has_bai_coc", ["bai_coc", "bai_coc_bach_dang", "22", "bãi cọc bạch đằng"]],
}

@onready var modal_box: PanelContainer = %Box
@onready var content_layout: BoxContainer = $Dim/Box/Margin/VBox/ContentHBox
@onready var left_column: BoxContainer = $Dim/Box/Margin/VBox/ContentHBox/LeftCol
@onready var portrait_card: PanelContainer = %PortraitCard
@onready var hero_portrait: TextureRect = %HeroPortrait
@onready var stats_panel: PanelContainer = %Stats
@onready var pages: TabContainer = %Pages
@onready var skills_scroll: ScrollContainer = %SkillsPage
@onready var level_badge: Label = LevelBadge.new()
var transition: Tween

func _ready() -> void:
	hide()
	%Level.add_child(level_badge)
	# Khung chấm than: kính ngọc viền đồng-vàng, bóng sâu, bo tròn lớn.
	%Mask.color = Color("#03120fb8")
	var box_style := _surface(Color("#0a241af8"), Color("#c9a65c"), 0, 0)
	box_style.set_corner_radius_all(20)
	box_style.shadow_color = Color(0, 0, 0, 0.65)
	box_style.shadow_size = 30
	box_style.shadow_offset = Vector2(0, 12)
	modal_box.add_theme_stylebox_override("panel", box_style)
	var rule := get_node_or_null("Dim/Box/Margin/VBox/Rule") as ColorRect
	if rule:
		rule.color = Color("#d9a44166")
		rule.custom_minimum_size.y = 2
	CloseXButtonUI.decorate(%CloseXBtn as Button)
	for tab in pages.get_child_count():
		pages.set_tab_title(tab, ["Kỹ năng", "Trang bị", "Phán xét"][tab])
	pages.add_theme_font_override("font", BOLD)
	pages.add_theme_color_override("font_selected_color", Color("#14291c"))
	pages.add_theme_color_override("font_unselected_color", MUTED)
	pages.add_theme_color_override("font_hovered_color", Color("#ffedb9"))
	var selected := _surface(Color("#d9a441"), Color("#ffedb9"), 16, 8)
	selected.corner_radius_bottom_left = 0
	selected.corner_radius_bottom_right = 0
	pages.add_theme_stylebox_override("tab_selected", selected)
	var hovered := _surface(Color("#1c4634"), Color("#c9a65c88"), 16, 8)
	hovered.corner_radius_bottom_left = 0
	hovered.corner_radius_bottom_right = 0
	pages.add_theme_stylebox_override("tab_hovered", hovered)
	var unselected := _surface(Color("#0e2a20cc"), Color("#35473c"), 16, 8)
	unselected.corner_radius_bottom_left = 0
	unselected.corner_radius_bottom_right = 0
	pages.add_theme_stylebox_override("tab_unselected", unselected)
	var page_panel := _surface(Color("#071711e6"), Color("#c9a65c55"), 12, 12)
	page_panel.set_corner_radius_all(14)
	pages.add_theme_stylebox_override("panel", page_panel)
	for page in pages.get_children():
		if page is ScrollContainer:
			var vbar := (page as ScrollContainer).get_v_scroll_bar()
			vbar.add_theme_stylebox_override("scroll", _surface(Color("#071711"), Color("#071711"), 0, 0))
			vbar.add_theme_stylebox_override("grabber", _surface(Color("#8a6428"), Color("#c9a65c"), 0, 0))
			vbar.add_theme_stylebox_override("grabber_highlight", _surface(Color("#d9a441"), Color("#ffedb9"), 0, 0))
	for lbl in [%HeroName, %Identity, %Faction]:
		(lbl as Label).clip_text = true
		(lbl as Label).autowrap_mode = TextServer.AUTOWRAP_OFF
		(lbl as Label).text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	%HeroName.add_theme_font_override("font", BOLD)
	%HeroName.add_theme_color_override("font_color", Color("#ffedb9"))
	%HeroName.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	%HeroName.add_theme_constant_override("shadow_offset_x", 1)
	%HeroName.add_theme_constant_override("shadow_offset_y", 2)
	%Identity.add_theme_font_override("font", BOLD)
	%Faction.add_theme_font_override("font", BOLD)
	%Faction.add_theme_color_override("font_color", Color("#ffedb9"))
	var faction_pill := _surface(Color("#071711d9"), Color("#d9a441"), 12, 4)
	faction_pill.set_corner_radius_all(999)
	%Faction.add_theme_stylebox_override("normal", faction_pill)
	%Level.add_theme_stylebox_override("panel", _surface(Color("#123527e6"), Color("#c9a65c88"), 10, 5))
	stats_panel.add_theme_stylebox_override("panel", _surface(Color("#0e2a20e6"), Color("#c9a65c55"), 14, 10))
	%Hp.add_theme_font_override("font", BOLD)
	%Hand.add_theme_font_override("font", BOLD)
	%Hand.add_theme_color_override("font_color", PAPER)
	%Range.add_theme_color_override("font_color", Color("#b7c8a9"))
	%StatusText.add_theme_font_override("font", BOLD)
	%StatusText.add_theme_color_override("font_color", RED)
	portrait_card.clip_contents = true
	# Dải gradient đáy tranh + khung tóc vàng bên trong cho cảm giác tranh cổ phong đóng khung.
	var gradient := Gradient.new()
	gradient.set_color(0, Color(0.01, 0.07, 0.05, 0.0))
	gradient.set_color(1, Color(0.01, 0.07, 0.05, 0.88))
	var gradient_tex := GradientTexture2D.new()
	gradient_tex.gradient = gradient
	gradient_tex.fill = GradientTexture2D.FILL_LINEAR
	gradient_tex.fill_from = Vector2(0.5, 0.45)
	gradient_tex.fill_to = Vector2(0.5, 1.0)
	gradient_tex.width = 8
	gradient_tex.height = 128
	var shade := TextureRect.new()
	shade.texture = gradient_tex
	shade.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	shade.stretch_mode = TextureRect.STRETCH_SCALE
	shade.mouse_filter = MOUSE_FILTER_IGNORE
	shade.set_anchors_preset(PRESET_FULL_RECT)
	portrait_card.add_child(shade)
	var hairline := Panel.new()
	hairline.mouse_filter = MOUSE_FILTER_IGNORE
	var hairline_style := StyleBoxFlat.new()
	hairline_style.bg_color = Color(0, 0, 0, 0)
	hairline_style.border_color = Color("#d9a44140")
	hairline_style.set_border_width_all(1)
	hairline_style.set_corner_radius_all(12)
	hairline.add_theme_stylebox_override("panel", hairline_style)
	hairline.set_anchors_preset(PRESET_FULL_RECT)
	hairline.offset_left = 6
	hairline.offset_top = 6
	hairline.offset_right = -6
	hairline.offset_bottom = -6
	portrait_card.add_child(hairline)
	portrait_card.move_child(%Faction, portrait_card.get_child_count() - 1)
	%Mask.gui_input.connect(_on_mask_input)
	%CloseXBtn.pressed.connect(close_modal)
	visibility_changed.connect(_reset_transition)
	resized.connect(_fit_panel)
	_fit_panel()

func _fit_panel() -> void:
	var portrait_layout := size.x < 700 and size.y > size.x
	var compact := size.y < 480 or size.x < 700
	# GIAM-GIAO-DIEN-CUM-B-20261228 v3: modal le 18, focal trai ~34%.
	var edge := 24.0 if compact else 36.0  # LAN-C: kho thap lay them 12px moi chieu
	modal_box.custom_minimum_size = Vector2(minf(1096, size.x - edge), minf(638, size.y - edge))
	%LeftCol.custom_minimum_size.x = clampf(size.x * (0.34 if compact else 0.265), 142, 304)
	content_layout.vertical = portrait_layout
	left_column.vertical = not portrait_layout
	if portrait_layout:
		%LeftCol.custom_minimum_size = Vector2(0, 158)
		portrait_card.custom_minimum_size = Vector2(clampf(size.x * 0.36, 124, 164), 0)
		portrait_card.size_flags_horizontal = SIZE_FILL
	else:
		%LeftCol.custom_minimum_size.y = 0
		portrait_card.custom_minimum_size = Vector2(0, 64 if size.y < 430 else 78)
		portrait_card.size_flags_horizontal = SIZE_EXPAND_FILL
	%HeroName.add_theme_font_size_override("font_size", 24 if compact else 34)
	%CloseXBtn.custom_minimum_size = Vector2(48, 48) if compact else Vector2(88, 78)
	%Identity.add_theme_font_size_override("font_size", 14 if compact else 19)
	%Hp.add_theme_font_size_override("font_size", 19 if compact else 26)
	%Hand.add_theme_font_size_override("font_size", 14 if compact else 19)
	pages.add_theme_font_size_override("font_size", 16 if compact else 24)
	for state in ["tab_selected", "tab_hovered", "tab_unselected"]:
		var style := pages.get_theme_stylebox(state)
		style.content_margin_top = 14 if compact else 20
		style.content_margin_bottom = style.content_margin_top
	# The tab body is scrollable, so the left column sets the compact height.
	%Header.add_theme_constant_override("separation", 8 if compact else 14)

func _input(event: InputEvent) -> void:
	if is_visible_in_tree() and event is InputEventKey and event.pressed and event.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		close_modal()

func _on_mask_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		close_modal()

func _reset_transition() -> void:
	if not visible:
		if transition and transition.is_valid():
			transition.kill()
		modulate.a = 1.0
		modal_box.scale = Vector2.ONE
		left_column.modulate.a = 1.0
		pages.modulate.a = 1.0
		hero_portrait.scale = Vector2.ONE

func _ui_feedback(kind: String) -> void:
	if AudioManager != null and AudioManager.has_method("play_sfx"):
		AudioManager.play_sfx("sfx_damage" if kind == "danger" else "sfx_parry", -6.0)
	if AudioManager != null and not bool(AudioManager.get("reduced_motion")) and OS.has_feature("mobile"):
		Input.vibrate_handheld(16)

func _animate_open() -> void:
	# Lần 2/7: thẻ tướng mở như thẻ sưu tầm (phóng + mờ), lớp popup cố định.
	z_index = 820
	z_as_relative = false
	if AudioManager != null and bool(AudioManager.get("reduced_motion")):
		modulate.a = 1.0
		modal_box.scale = Vector2.ONE
		return
	if transition and transition.is_valid():
		transition.kill()
	modal_box.pivot_offset = modal_box.size * 0.5
	modal_box.scale = Vector2(0.94, 0.94)
	modulate.a = 0.0
	transition = create_tween().set_parallel(true).bind_node(self)
	transition.tween_property(self, "modulate:a", 1.0, 0.22)
	transition.tween_property(modal_box, "scale", Vector2.ONE, 0.34).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func close_modal() -> void:
	if visible:
		AudioManager.play_card_select()
		_ui_feedback("close")
		hide()
		closed.emit()

func display_general(g: Dictionary, my_seat: int = 1, context: Dictionary = {}) -> void:
	if g.is_empty():
		return
	var seat := int(g.get("seat", 1))
	var own := seat == my_seat or bool(g.get("isPlayer", false))
	var dragon := bool(g.get("isDragon", true))
	var team := str(context.get("team", "Phe Rồng" if dragon else "Phe Phượng"))
	var relationship := str(context.get("relationship", "Đồng minh" if (seat % 2) == (my_seat % 2) else "Đối thủ"))
	var accent: Color = context.get("accent", JADE if dragon else RED)
	var hide_dynasty_role := bool(context.get("dynasty", false)) and seat != my_seat and not bool(context.get("role_revealed", false))
	var hp := int(g.get("hp", 4))
	var max_hp := int(g.get("max_hp", 4))
	var alive := bool(g.get("is_alive", true))
	var hero: Dictionary = g.get("hero_data", {})
	var hero_id := int(g.get("hero_id", hero.get("id", str(g.get("heroId", "")).trim_prefix("HERO_"))))
	var avatar = g.get("avatar_node")

	if hero.is_empty() and hero_id > 0:
		hero = HeroDatabase.get_hero(hero_id)
	%HeroName.text = str(g.get("name", hero.get("name", "Vô danh")))
	var player := str(g.get("player_name", "")).strip_edges()
	var identity := ["Ghế %d" % seat, "Bạn" if own else relationship, "Vai trò ẩn" if hide_dynasty_role else team, player if not own else ""]
	%Identity.text = " · ".join(identity.filter(func(part): return not part.is_empty()))
	%Identity.add_theme_color_override("font_color", accent)
	%Faction.text = str(g.get("faction", hero.get("faction", "Không rõ")))
	%Level.visible = hero_id > 0
	if %Level.visible:
		level_badge.set_level(true, int(g.get("hero_level", 1)))
	%PortraitBg.texture = BG_NEUTRAL if bool(context.get("neutral", false)) else BG_DRAGON if dragon else BG_PHOENIX
	var frame := _surface(INK, Color("#d9a441"), 0, 0)
	frame.set_border_width_all(2)
	frame.set_corner_radius_all(16)
	frame.shadow_color = Color(accent.r, accent.g, accent.b, 0.35)
	frame.shadow_size = 20
	frame.shadow_offset = Vector2(0, 8)
	portrait_card.add_theme_stylebox_override("panel", frame)
	var box_accent := modal_box.get_theme_stylebox("panel") as StyleBoxFlat
	if box_accent:
		box_accent = box_accent.duplicate() as StyleBoxFlat
		box_accent.border_color = Color(accent.r, accent.g, accent.b, 0.75)
		modal_box.add_theme_stylebox_override("panel", box_accent)
	# The avatar is the authoritative portrait for bosses and equipped skins.
	hero_portrait.texture = avatar.portrait_rect.texture if is_instance_valid(avatar) else null
	if not hero_portrait.texture:
		var skin := str(g.get("skin_id", g.get("skinId", "default")))
		hero_portrait.texture = HeroDatabase.get_avatar_texture_for_skin(str(hero.get("avatar", "")), hero_id, skin)
	hero_portrait.self_modulate = Color.WHITE if alive else Color("#a5aaa6")

	_populate_stats(g, context, hp, max_hp, own, alive)
	# Phan 11:25: ghi chu chua co o che do nao chi hien trong chi tiet tuong (modal nay).
	if hero_id > 0 and HeroDatabase.has_method("hero_unavailable_text"):
		var unavailable_note := str(HeroDatabase.call("hero_unavailable_text", hero_id))
		if not unavailable_note.is_empty():
			%Status.visible = true
			%StatusText.text = " · ".join([%StatusText.text, unavailable_note].filter(func(part): return not str(part).is_empty()))
	_populate_skills(g, context, hero_id)
	_populate_equipment(g, avatar)
	_populate_judgments(g, avatar, bool(context.get("boss_enemy", false)))
	pages.current_tab = 0
	for page in pages.get_children():
		page.set_deferred("scroll_vertical", 0)
	z_index = 820
	z_as_relative = false
	if not visible:
		show()
		if not AudioManager.reduced_motion:
			modulate.a = 0.0
			modal_box.pivot_offset = modal_box.size * 0.5
			modal_box.scale = Vector2(0.95, 0.95)
			left_column.modulate.a = 0.0
			pages.modulate.a = 0.0
			transition = create_tween().set_parallel(true)
			transition.tween_property(self, "modulate:a", 1.0, 0.2)
			transition.tween_property(modal_box, "scale", Vector2.ONE, 0.36).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			transition.tween_property(left_column, "modulate:a", 1.0, 0.3).set_delay(0.08)
			transition.tween_property(pages, "modulate:a", 1.0, 0.3).set_delay(0.16)
			hero_portrait.pivot_offset = hero_portrait.size * 0.5
			var zoom := create_tween().set_loops()
			zoom.tween_property(hero_portrait, "scale", Vector2(1.04, 1.04), 4.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
			zoom.tween_property(hero_portrait, "scale", Vector2.ONE, 4.5).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
		AudioManager.play_card_select()

func _populate_stats(g: Dictionary, context: Dictionary, hp: int, max_hp: int, own: bool, alive: bool) -> void:
	%Hp.text = "%d/%d" % [hp, max_hp]
	%Hp.add_theme_color_override("font_color", RED if hp <= 0 or (max_hp > 10 and hp * 5 <= max_hp) else GOLD)
	%Hand.text = "%d lá" % int(g.get("hand_count", 0))
	_clear(%Lotuses)
	if max_hp < 6:
		for index in maxi(0, max_hp):
			var blossom := TextureRect.new()
			blossom.texture = LOTUS_FULL if index < hp else LOTUS_EMPTY
			blossom.custom_minimum_size = Vector2(14, 14)
			blossom.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			blossom.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			blossom.mouse_filter = MOUSE_FILTER_IGNORE
			%Lotuses.add_child(blossom)
	%Lotuses.visible = %Lotuses.get_child_count() > 0
	var status := "Tử trận" if not alive else "Hấp hối" if hp <= 0 else "Nguy cấp" if (hp == 1 or (max_hp > 10 and hp * 5 <= max_hp)) else ""
	var chained := alive and bool(g.get("is_chained", false))
	%Status.visible = not status.is_empty() or chained
	%StatusText.text = " · ".join([status, "Đang bị xích" if chained else ""].filter(func(part): return not part.is_empty()))
	%Chain.visible = chained
	var hero_ref: Dictionary = g.get("hero_data", {})
	var vo := int(g.get("vo_luc", hero_ref.get("vo", 0)))
	var tri := int(g.get("tri_luc", hero_ref.get("tri", 0)))
	var chinh := int(g.get("chinh_tri", hero_ref.get("chinh", 0)))
	var thong := int(g.get("thong_soai", hero_ref.get("thong", 0)))
	var soldiers := int(g.get("soldiers", g.get("troops_remaining", thong)))
	var info_parts: Array[String] = []
	if vo > 0 or tri > 0 or chinh > 0 or thong > 0:
		info_parts.append("Võ %d · Trí %d · Chính %d · Thống %d · Lính %d" % [vo, tri, chinh, thong, maxi(0, soldiers)])
	if context.has("attack_range") and alive:
		var attack_range := int(context.get("attack_range", 1))
		var range_text := "Tầm đánh %s" % ("∞" if attack_range >= 999 else str(attack_range))
		if alive and not own and context.has("distance"):
			range_text += " · Cự ly %d" % int(context.distance)
		info_parts.append(range_text)
	%Range.visible = not info_parts.is_empty()
	%Range.text = "\n".join(info_parts)

func _populate_skills(g: Dictionary, context: Dictionary, hero_id: int) -> void:
	_clear(%SkillsList)
	var skills: Array = context.get("skills", HeroDatabase.get_hero_skills(hero_id) if hero_id > 0 else [])
	for skill in skills:
		if skill is Dictionary:
			%SkillsList.add_child(_entry(str(skill.get("name", "Kỹ năng")), str(skill.get("desc", "")), str(skill.get("type", ""))))
	if %SkillsList.get_child_count() == 0:
		%SkillsList.add_child(_text("Tướng này chưa có kỹ năng hiển thị.", 21, MUTED))

func _populate_equipment(g: Dictionary, avatar: Variant) -> void:
	_clear(%EquipmentList)
	var equipped: Dictionary = avatar.equipped_items if is_instance_valid(avatar) else {}
	var catalog := CardDatabase.create_deck_80()
	# ponytail: look up the displayed equipment for these five slots. Index by name if other views need this lookup too.
	for slot in EQUIPMENT:
		var item := str(g.get("equipped_" + slot[1], ""))
		if item.is_empty():
			item = str(equipped.get(slot[1], equipped.get(slot[2], "")))
		if item.is_empty() or item == "(Chưa trang bị)":
			%EquipmentList.add_child(_entry(slot[0] + "  ·  Trống", "", "", "", true))
			continue
		for part in item.split(" + ", false):
			var shown := str(part).strip_edges()
			var name_text := shown
			var desc := ""
			var info := {"name": name_text, "subType": slot[3], "category": 1}
			for candidate in catalog:
				var candidate_name := str(candidate.get("name", ""))
				if not candidate_name.is_empty() and shown.ends_with(candidate_name):
					info = candidate
					desc = str(candidate.get("desc", ""))
					break
			var card = CardDatabase.create_card_from_dict(info)
			%EquipmentList.add_child(_entry(name_text, desc, slot[0], card.get_artwork_path(), true))

func _populate_judgments(g: Dictionary, avatar: Variant, boss_enemy: bool) -> void:
	_clear(%JudgmentList)
	var active: Array = avatar.active_delayed_tricks.keys() if is_instance_valid(avatar) else []
	for pending in g.get("judgements", []):
		if pending is Dictionary:
			active.append(str(pending.get("subType", "")).to_lower())
			active.append(str(pending.get("name", "")).to_lower())
		else:
			active.append(str(pending).to_lower())
	for data in JUDGMENTS.values():
		var found := bool(g.get(data[2], false))
		for alias in data[3]:
			found = found or alias in active
		if not found and data[2] == "has_dai_hong_thuy":
			found = bool(g.get("has_lightning", false))
		if not found:
			continue
		var rule: String = data[1]
		if boss_enemy and data[2] == "has_cat_luong":
			rule = "Chủ tướng địch giảm 1 lá rút."
		elif boss_enemy and data[2] == "has_tram_ao":
			rule = "Chủ tướng địch giảm 1 sát thương đòn kế tiếp."
		var card := Card.new()
		card.card_name = data[0]
		%JudgmentList.add_child(_entry(data[0], rule, "", card.get_artwork_path()))
	if %JudgmentList.get_child_count() == 0:
		%JudgmentList.add_child(_text("Không có lá phán xét.", 21, MUTED))

func _entry(title: String, detail: String, kind: String = "", art_path: String = "", compact_entry: bool = false) -> Control:
	var panel := PanelContainer.new()
	panel.mouse_filter = MOUSE_FILTER_IGNORE
	var style := _surface(Color("#0e2a20e6"), Color("#c9a65c55"), 14, 11)
	style.set_corner_radius_all(12)
	if not detail.is_empty():
		style.border_width_left = 3
		style.border_color = Color("#d9a441")
	panel.add_theme_stylebox_override("panel", style)
	var row := HBoxContainer.new()
	row.mouse_filter = MOUSE_FILTER_IGNORE
	row.add_theme_constant_override("separation", 12)
	panel.add_child(row)
	if not art_path.is_empty() and ResourceLoader.exists(art_path):
		var art_frame := PanelContainer.new()
		art_frame.mouse_filter = MOUSE_FILTER_IGNORE
		art_frame.size_flags_vertical = SIZE_SHRINK_BEGIN
		var art_style := _surface(Color("#071711"), Color("#c9a65c"), 0, 0)
		art_style.set_corner_radius_all(8)
		art_style.shadow_color = Color(0, 0, 0, 0.45)
		art_style.shadow_size = 8
		art_style.shadow_offset = Vector2(0, 3)
		art_frame.add_theme_stylebox_override("panel", art_style)
		var art := TextureRect.new()
		art.texture = load(art_path)
		art.custom_minimum_size = Vector2(40, 52) if compact_entry else Vector2(52, 68)
		art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		art.mouse_filter = MOUSE_FILTER_IGNORE
		art_frame.add_child(art)
		row.add_child(art_frame)
	var text := VBoxContainer.new()
	text.size_flags_horizontal = SIZE_EXPAND_FILL
	text.mouse_filter = MOUSE_FILTER_IGNORE
	text.add_theme_constant_override("separation", 4)
	row.add_child(text)
	var compact := size.y < 480
	var empty_slot := detail.is_empty() and title.ends_with("Trống")
	# Chip loại + tên trên cùng một hàng: chip không autowrap (autowrap làm nhãn
	# co còn 1px, chữ xếp dọc từng ký tự và thẻ phình cao), tên chiếm phần còn lại.
	var header := HBoxContainer.new()
	header.mouse_filter = MOUSE_FILTER_IGNORE
	header.add_theme_constant_override("separation", 8)
	text.add_child(header)
	if not kind.is_empty():
		var chip := PanelContainer.new()
		chip.mouse_filter = MOUSE_FILTER_IGNORE
		chip.size_flags_horizontal = SIZE_SHRINK_BEGIN
		chip.size_flags_vertical = SIZE_SHRINK_CENTER
		var chip_style := _surface(Color("#123527e6"), Color("#9fd3ae88"), 10, 3)
		chip_style.set_corner_radius_all(999)
		chip.add_theme_stylebox_override("panel", chip_style)
		var chip_label := _text(kind.to_upper(), 11 if compact else 13, Color("#9fd3ae"))
		chip_label.autowrap_mode = TextServer.AUTOWRAP_OFF
		chip_label.add_theme_font_override("font", BOLD)
		chip.add_child(chip_label)
		header.add_child(chip)
	var title_label := _text(title, 16 if compact_entry else (18 if compact else 26), MUTED if empty_slot else Color("#ffedb9"))
	title_label.add_theme_font_override("font", BOLD)
	title_label.size_flags_horizontal = SIZE_EXPAND_FILL
	title_label.size_flags_vertical = SIZE_SHRINK_CENTER
	header.add_child(title_label)
	if not detail.is_empty():
		var detail_label := _text(detail, 14 if compact_entry else (16 if compact else 23), PAPER)
		detail_label.size_flags_horizontal = SIZE_EXPAND_FILL
		text.add_child(detail_label)
	if empty_slot:
		panel.modulate.a = 0.72
	return panel

func _text(content: String, font_size: int, ink: Color) -> Label:
	var label := Label.new()
	label.text = content
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_constant_override("line_spacing", 3)
	label.add_theme_color_override("font_color", ink)
	return label

func _surface(background: Color, border: Color, horizontal: int, vertical: int) -> StyleBoxFlat:
	var style := StyleBoxFlat.new()
	style.bg_color = background
	style.border_color = border
	style.set_border_width_all(1)
	style.set_corner_radius_all(12)
	style.shadow_color = Color(0, 0, 0, 0.35)
	style.shadow_size = 10
	style.shadow_offset = Vector2(0, 4)
	style.content_margin_left = horizontal
	style.content_margin_right = horizontal
	style.content_margin_top = vertical
	style.content_margin_bottom = vertical
	return style

func _clear(container: Container) -> void:
	for child in container.get_children():
		container.remove_child(child)
		child.queue_free()
