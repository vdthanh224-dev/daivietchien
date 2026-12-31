extends Control

signal closed

const LevelBadge = preload("res://scripts/ui/hero_level_badge.gd")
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
	"dai_hong_thuy": ["Đại Hồng Thủy", "Đầu lượt, lật 1 lá. Bài Đen từ 1 đến 6 gây 3 sát thương Thủy. Nếu trượt, chuyển lá này sang ghế kế tiếp đủ điều kiện.", "has_dai_hong_thuy", ["dai_hong_thuy", "lightning", "19", "8", "đại hồng thủy"]],
	"cat_luong": ["Cắt Đường Lương", "Đầu lượt, lật 1 lá. Nếu lá đó không phải màu Vàng, bỏ qua giai đoạn Rút Bài.", "has_cat_luong", ["cat_luong", "supply_shortage", "20", "12", "cắt đường lương"]],
	"tram_ao": ["Trầm Ảo Sa Bẫy", "Đầu lượt, lật 1 lá. Nếu lá đó không phải màu Đỏ, bỏ qua giai đoạn Ra Bài.", "has_tram_ao", ["tram_ao", "acedia", "21", "13", "trầm ảo sa bẫy"]],
	"bai_coc": ["Bãi Cọc Bạch Đằng", "Khi dùng Trảm hoặc Chiến Mã, lật 1 lá rồi bỏ Bãi Cọc. Bài Vàng hoặc Đen hủy hành động và gây 1 sát thương. Bài Đỏ hoặc Trắng cho phép tiếp tục.", "has_bai_coc", ["bai_coc", "bai_coc_bach_dang", "22", "bãi cọc bạch đằng"]],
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
const SOLDIER_ICON_PATH := "res://assets/ui/icons/icon_linh.png"
var transition: Tween
var hp_bar: ProgressBar = null
var attr_grid: GridContainer = null
var attr_value_labels: Dictionary = {}
var soldiers_card: PanelContainer = null
var soldiers_value_label: Label = null

func _ready() -> void:
	hide()
	%Level.add_child(level_badge)
	for tab in pages.get_child_count():
		pages.set_tab_title(tab, ["Kỹ năng", "Trang bị", "Phán xét"][tab])
	pages.add_theme_font_override("font", BOLD)
	pages.add_theme_color_override("font_selected_color", GOLD)
	pages.add_theme_color_override("font_unselected_color", MUTED)
	pages.add_theme_color_override("font_hovered_color", PAPER)
	var selected := _surface(Color("#224438"), Color("#a48a55"), 14, 7)
	selected.border_width_bottom = 2
	pages.add_theme_stylebox_override("tab_selected", selected)
	pages.add_theme_stylebox_override("tab_hovered", _surface(Color("#182b24"), Color("#425749"), 14, 7))
	pages.add_theme_stylebox_override("tab_unselected", _surface(INK, Color("#35473c"), 14, 7))
	pages.add_theme_stylebox_override("panel", _surface(INK, Color("#3e5245"), 9, 9))
	%HeroName.add_theme_font_override("font", BOLD)
	_build_prominent_stats_widgets()
	%Mask.gui_input.connect(_on_mask_input)
	%CloseXBtn.pressed.connect(close_modal)
	visibility_changed.connect(_reset_transition)
	resized.connect(_fit_panel)
	_fit_panel()

func _fit_panel() -> void:
	var portrait_layout := size.x < 700 and size.y > size.x
	var compact := size.y < 480 or size.x < 700
	modal_box.custom_minimum_size = Vector2(minf(1096, size.x - 24), minf(638, size.y - 20))
	%LeftCol.custom_minimum_size.x = clampf(size.x * (0.36 if compact else 0.285), 186, 326)
	content_layout.vertical = portrait_layout
	left_column.vertical = not portrait_layout
	if portrait_layout:
		%LeftCol.custom_minimum_size = Vector2(0, 158)
		portrait_card.custom_minimum_size = Vector2(clampf(size.x * 0.36, 124, 164), 0)
		portrait_card.size_flags_horizontal = SIZE_FILL
	else:
		%LeftCol.custom_minimum_size.y = 0
		portrait_card.custom_minimum_size = Vector2(0, 78)
		portrait_card.size_flags_horizontal = SIZE_EXPAND_FILL
	%HeroName.add_theme_font_size_override("font_size", 24 if compact else 34)
	%CloseXBtn.custom_minimum_size = Vector2(48, 44) if compact else Vector2(88, 78)
	%Identity.add_theme_font_size_override("font_size", 14 if compact else 19)
	%Hp.add_theme_font_size_override("font_size", 22 if compact else 30)
	if is_instance_valid(hp_bar):
		hp_bar.custom_minimum_size.y = 10 if compact else 13
	for key in attr_value_labels:
		var vl: Label = attr_value_labels[key]
		if is_instance_valid(vl):
			vl.add_theme_font_size_override("font_size", 18 if compact else 23)
	if is_instance_valid(soldiers_value_label):
		soldiers_value_label.add_theme_font_size_override("font_size", 16 if compact else 20)
	%Hand.add_theme_font_size_override("font_size", 14 if compact else 19)
	pages.add_theme_font_size_override("font_size", 16 if compact else 24)
	for state in ["tab_selected", "tab_hovered", "tab_unselected"]:
		var style := pages.get_theme_stylebox(state)
		style.content_margin_top = 10 if compact else 20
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

func close_modal() -> void:
	if visible:
		AudioManager.play_card_select()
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
	var hp := int(g.get("hp", 4))
	var max_hp := int(g.get("max_hp", 4))
	var alive := bool(g.get("is_alive", true))
	var soldier := bool(g.get("is_campaign_soldier", false))
	var hero: Dictionary = g.get("hero_data", {})
	var hero_id := int(g.get("hero_id", hero.get("id", str(g.get("heroId", "")).trim_prefix("HERO_"))))
	var avatar = g.get("avatar_node")

	if hero.is_empty() and hero_id > 0:
		hero = HeroDatabase.get_hero(hero_id)
	%HeroName.text = str(g.get("name", hero.get("name", "Vô danh")))
	var player := str(g.get("player_name", "")).strip_edges()
	var identity := ["Ghế %d" % seat, "Bạn" if own else relationship, team, player if not own else ""]
	%Identity.text = " · ".join(identity.filter(func(part): return not part.is_empty()))
	%Identity.add_theme_color_override("font_color", accent)
	%Faction.text = str(g.get("faction", hero.get("faction", "Đại Việt")))
	%Level.visible = hero_id > 0 and not soldier
	if %Level.visible:
		level_badge.set_level(true, int(g.get("hero_level", 1)))
	%PortraitBg.texture = BG_NEUTRAL if bool(context.get("neutral", false)) else BG_DRAGON if dragon else BG_PHOENIX
	var frame := _surface(INK, accent.darkened(0.35), 2, 2)
	frame.set_border_width_all(2)
	portrait_card.add_theme_stylebox_override("panel", frame)
	# The avatar is the authoritative portrait for campaign units, bosses and equipped skins.
	hero_portrait.texture = avatar.portrait_rect.texture if is_instance_valid(avatar) else null
	if not hero_portrait.texture:
		var skin := str(g.get("skin_id", g.get("skinId", "default")))
		hero_portrait.texture = preload("res://assets/ui/campaign_soldier.svg") if soldier else HeroDatabase.get_avatar_texture_for_skin(str(hero.get("avatar", "")), hero_id, skin)
	hero_portrait.self_modulate = Color.WHITE if alive else Color("#a5aaa6")

	_populate_stats(g, context, hp, max_hp, own, alive)
	_populate_skills(g, context, hero_id)
	_populate_equipment(g, avatar)
	_populate_judgments(g, avatar, bool(context.get("boss_enemy", false)))
	pages.current_tab = 0
	for page in pages.get_children():
		page.set_deferred("scroll_vertical", 0)
	if not visible:
		show()
		if not AudioManager.reduced_motion:
			modulate.a = 0.0
			transition = create_tween()
			transition.tween_property(self, "modulate:a", 1.0, 0.13)
		AudioManager.play_card_select()

func _build_prominent_stats_widgets() -> void:
	var rows := %Stats.get_node_or_null("StatsRows") as VBoxContainer
	if not rows:
		return
	var hp_title := rows.get_node_or_null("StatsLine/HpTitle") as Label
	if hp_title:
		hp_title.text = "MÁU"
		hp_title.add_theme_font_override("font", BOLD)
		hp_title.add_theme_color_override("font_color", Color("#b8f5d1"))
		hp_title.add_theme_font_size_override("font_size", 14)
	hp_bar = ProgressBar.new()
	hp_bar.name = "HpProgressBar"
	hp_bar.show_percentage = false
	hp_bar.custom_minimum_size = Vector2(0, 12)
	hp_bar.mouse_filter = MOUSE_FILTER_IGNORE
	var track := StyleBoxFlat.new()
	track.bg_color = Color("#05120d")
	track.border_color = Color("#c9a65c88")
	track.set_border_width_all(1)
	track.set_corner_radius_all(6)
	hp_bar.add_theme_stylebox_override("background", track)
	var fill := StyleBoxFlat.new()
	fill.bg_color = Color("#3ad67f")
	fill.set_corner_radius_all(5)
	hp_bar.add_theme_stylebox_override("fill", fill)
	rows.add_child(hp_bar)
	rows.move_child(hp_bar, 1)

	attr_grid = GridContainer.new()
	attr_grid.name = "CoreAttrGrid"
	attr_grid.columns = 2
	attr_grid.add_theme_constant_override("h_separation", 6)
	attr_grid.add_theme_constant_override("v_separation", 6)
	var defs := [
		["vo", "VÕ", Color("#ff8f7a")],
		["tri", "TRÍ", Color("#67e8df")],
		["chinh", "CHÍNH", Color("#f8d474")],
		["thong", "THỐNG", Color("#8ef2a4")],
	]
	for d in defs:
		var ac: Color = d[2]
		var card := PanelContainer.new()
		card.size_flags_horizontal = SIZE_EXPAND_FILL
		card.mouse_filter = MOUSE_FILTER_IGNORE
		var cs := StyleBoxFlat.new()
		cs.bg_color = Color("#081913f2")
		cs.border_color = Color(ac.r, ac.g, ac.b, 0.55)
		cs.border_width_left = 3
		cs.border_width_top = 1
		cs.border_width_right = 1
		cs.border_width_bottom = 1
		cs.set_corner_radius_all(8)
		cs.content_margin_left = 8; cs.content_margin_right = 8
		cs.content_margin_top = 4; cs.content_margin_bottom = 4
		card.add_theme_stylebox_override("panel", cs)
		var hbox := HBoxContainer.new()
		hbox.mouse_filter = MOUSE_FILTER_IGNORE
		hbox.alignment = BoxContainer.ALIGNMENT_CENTER
		var k_lbl := Label.new()
		k_lbl.text = str(d[1])
		k_lbl.size_flags_horizontal = SIZE_EXPAND_FILL
		k_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		k_lbl.add_theme_font_override("font", BOLD)
		k_lbl.add_theme_font_size_override("font_size", 12)
		k_lbl.add_theme_color_override("font_color", ac)
		var v_lbl := Label.new()
		v_lbl.text = "0"
		v_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		v_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		v_lbl.add_theme_font_override("font", BOLD)
		v_lbl.add_theme_font_size_override("font_size", 22)
		v_lbl.add_theme_color_override("font_color", Color("#fff5d8"))
		v_lbl.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
		v_lbl.add_theme_constant_override("outline_size", 2)
		hbox.add_child(k_lbl)
		hbox.add_child(v_lbl)
		card.add_child(hbox)
		attr_grid.add_child(card)
		attr_value_labels[str(d[0])] = v_lbl
	rows.add_child(attr_grid)
	rows.move_child(attr_grid, 3)

	soldiers_card = PanelContainer.new()
	soldiers_card.name = "SoldiersStatCard"
	soldiers_card.mouse_filter = MOUSE_FILTER_IGNORE
	var ss := StyleBoxFlat.new()
	ss.bg_color = Color("#122414f2")
	ss.border_color = Color("#d9a441")
	ss.set_border_width_all(1)
	ss.set_corner_radius_all(8)
	ss.content_margin_left = 10; ss.content_margin_right = 10
	ss.content_margin_top = 4; ss.content_margin_bottom = 4
	soldiers_card.add_theme_stylebox_override("panel", ss)
	var srow := HBoxContainer.new()
	srow.mouse_filter = MOUSE_FILTER_IGNORE
	srow.add_theme_constant_override("separation", 6)
	var sicon := TextureRect.new()
	sicon.custom_minimum_size = Vector2(18, 18)
	sicon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	sicon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	if ResourceLoader.exists(SOLDIER_ICON_PATH):
		sicon.texture = load(SOLDIER_ICON_PATH) as Texture2D
	sicon.visible = sicon.texture != null
	var stitle := Label.new()
	stitle.text = "Lính còn lại"
	stitle.size_flags_horizontal = SIZE_EXPAND_FILL
	stitle.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	stitle.add_theme_font_override("font", BOLD)
	stitle.add_theme_font_size_override("font_size", 13)
	stitle.add_theme_color_override("font_color", Color("#efd296"))
	soldiers_value_label = Label.new()
	soldiers_value_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	soldiers_value_label.add_theme_font_override("font", BOLD)
	soldiers_value_label.add_theme_font_size_override("font_size", 19)
	soldiers_value_label.add_theme_color_override("font_color", Color("#ffe9a8"))
	srow.add_child(sicon)
	srow.add_child(stitle)
	srow.add_child(soldiers_value_label)
	soldiers_card.add_child(srow)
	rows.add_child(soldiers_card)
	rows.move_child(soldiers_card, 4)

func _populate_stats(g: Dictionary, context: Dictionary, hp: int, max_hp: int, own: bool, alive: bool) -> void:
	var ratio := float(maxi(0, hp)) / float(maxi(1, max_hp))
	var hp_col := Color("#ff6b6b") if (hp <= 0 or ratio <= 0.25) else (Color("#ffd166") if ratio <= 0.5 else Color("#5ef59b"))
	%Hp.text = "%d/%d" % [hp, max_hp]
	%Hp.add_theme_color_override("font_color", hp_col)
	%Hp.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
	%Hp.add_theme_constant_override("outline_size", 2)
	if is_instance_valid(hp_bar):
		hp_bar.max_value = maxi(1, max_hp)
		hp_bar.value = clampf(float(hp), 0.0, float(maxi(1, max_hp)))
		var fill := hp_bar.get_theme_stylebox("fill") as StyleBoxFlat
		if fill:
			fill = fill.duplicate() as StyleBoxFlat
			fill.bg_color = hp_col
			hp_bar.add_theme_stylebox_override("fill", fill)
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
	var status := "Tử trận" if not alive else "Cận tử" if hp <= 0 else "Nguy cấp" if (hp == 1 or (max_hp > 10 and hp * 5 <= max_hp)) else ""
	var chained := alive and bool(g.get("is_chained", false))
	%Status.visible = not status.is_empty() or chained
	%StatusText.text = " · ".join([status, "Đang bị xích" if chained else ""].filter(func(part): return not part.is_empty()))
	%Chain.visible = chained
	var hero_ref: Dictionary = g.get("hero_data", {})
	var vo := int(g.get("vo_luc", hero_ref.get("vo", 0)))
	var tri := int(g.get("tri_luc", hero_ref.get("tri", 0)))
	var chinh := int(g.get("chinh_tri", hero_ref.get("chinh", 0)))
	var thong := int(g.get("thong_soai", hero_ref.get("thong", 0)))
	var soldiers := maxi(0, int(g.get("soldiers", g.get("troops_remaining", thong))))
	var show_attrs := vo > 0 or tri > 0 or chinh > 0 or thong > 0
	if is_instance_valid(attr_grid):
		attr_grid.visible = show_attrs
		if show_attrs:
			(attr_value_labels["vo"] as Label).text = str(vo)
			(attr_value_labels["tri"] as Label).text = str(tri)
			(attr_value_labels["chinh"] as Label).text = str(chinh)
			(attr_value_labels["thong"] as Label).text = str(thong)
	if is_instance_valid(soldiers_card):
		soldiers_card.visible = show_attrs or g.has("soldiers") or g.has("troops_remaining")
		soldiers_value_label.text = "×%d" % soldiers
		soldiers_value_label.add_theme_color_override("font_color", Color("#9aa39e") if soldiers == 0 else Color("#ffe9a8"))
	%Range.visible = context.has("attack_range") and alive
	var attack_range := int(context.get("attack_range", 1))
	var range_text := "Tầm đánh  %s" % ("∞" if attack_range >= 999 else str(attack_range))
	if alive and not own and context.has("distance"):
		range_text += "   ·   Cự ly %d" % int(context.distance)
	%Range.text = range_text

func _populate_skills(g: Dictionary, context: Dictionary, hero_id: int) -> void:
	_clear(%SkillsList)
	var skills: Array = context.get("skills", HeroDatabase.get_hero_skills(hero_id) if hero_id > 0 else [])
	if bool(g.get("is_campaign_soldier", false)) and bool(g.get("elite", false)) and skills.is_empty():
		skills = [{"name": "Lính tinh anh", "desc": "Mỗi giai đoạn Rút Bài, rút thêm 1 lá."}]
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
			%EquipmentList.add_child(_entry(slot[0] + "  ·  Trống", ""))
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
			%EquipmentList.add_child(_entry(name_text, desc, slot[0], card.get_artwork_path()))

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

func _entry(title: String, detail: String, kind: String = "", art_path: String = "") -> Control:
	var panel := PanelContainer.new()
	panel.mouse_filter = MOUSE_FILTER_IGNORE
	var style := _surface(Color("#132620"), Color("#344a3e"), 11, 8)
	if not detail.is_empty():
		style.border_width_left = 2
	panel.add_theme_stylebox_override("panel", style)
	var row := HBoxContainer.new()
	row.mouse_filter = MOUSE_FILTER_IGNORE
	row.add_theme_constant_override("separation", 12)
	panel.add_child(row)
	if not art_path.is_empty() and ResourceLoader.exists(art_path):
		var art := TextureRect.new()
		art.texture = load(art_path)
		art.custom_minimum_size = Vector2(48, 58)
		art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		art.size_flags_vertical = SIZE_SHRINK_BEGIN
		art.mouse_filter = MOUSE_FILTER_IGNORE
		row.add_child(art)
	var text := VBoxContainer.new()
	text.size_flags_horizontal = SIZE_EXPAND_FILL
	text.mouse_filter = MOUSE_FILTER_IGNORE
	text.add_theme_constant_override("separation", 4)
	row.add_child(text)
	var compact := size.y < 480
	if not kind.is_empty():
		text.add_child(_text(kind, 13 if compact else 19, JADE))
	text.add_child(_text(title, 18 if compact else 26, GOLD if title != "Trống" else MUTED))
	if not detail.is_empty():
		text.add_child(_text(detail, 16 if compact else 23, PAPER))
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
	style.set_corner_radius_all(6)
	style.content_margin_left = horizontal
	style.content_margin_right = horizontal
	style.content_margin_top = vertical
	style.content_margin_bottom = vertical
	return style

func _clear(container: Container) -> void:
	for child in container.get_children():
		container.remove_child(child)
		child.queue_free()
