extends Control

const GOLD := Color(0.94, 0.78, 0.43)
const PALE := Color(0.94, 0.91, 0.82)
const LOTUS = preload("res://assets/ui/lotus_full.png")
const LOTUS_EMPTY = preload("res://assets/ui/lotus_empty.png")
const RICE = preload("res://assets/ui/estate_rice.svg")
var selected_hero_id := 0
var _busy := false
var _grid: GridContainer
var _status: Label
var _confirm: Button
var _cards: Dictionary = {}
var _preview: ColorRect
var _preview_panel: PanelContainer
var _preview_title: Label
var _preview_text: RichTextLabel
var _preview_choose: Button
var _food: Label
var _heal_controls: Dictionary = {}
var _scroll: ScrollContainer
var _gesture := preload("res://scripts/ui/scroll_gesture.gd").new()
var _preview_portrait: TextureRect
var _preview_health: HBoxContainer

func _ready() -> void:
    NetworkClient.campaign_mode = false
    theme = preload("res://resources/themes/royal_gold_theme.tres")
    _build_ui()
    resized.connect(_layout_grid)
    _load_campaign()

func _panel(accent := GOLD) -> StyleBoxFlat:
    var style := StyleBoxFlat.new()
    style.bg_color = Color("#142f28f7")
    style.border_color = accent
    style.set_border_width_all(1)
    style.set_corner_radius_all(12)
    style.set_content_margin_all(10)
    style.shadow_color = Color(0, 0, 0, 0.2)
    style.shadow_size = 4
    style.shadow_offset = Vector2(0, 3)
    return style

func _label(value: String, size_px: int, color := PALE) -> Label:
    var label := Label.new()
    label.text = value
    label.mouse_filter = MOUSE_FILTER_IGNORE
    label.add_theme_font_size_override("font_size", size_px)
    label.add_theme_color_override("font_color", color)
    label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    return label

func _build_ui() -> void:
    var bg := TextureRect.new()
    bg.texture = preload("res://assets/ui/estate_landscape.svg")
    bg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    bg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
    bg.set_anchors_preset(PRESET_FULL_RECT)
    bg.mouse_filter = MOUSE_FILTER_IGNORE
    add_child(bg)
    var margin := MarginContainer.new()
    margin.set_anchors_preset(PRESET_FULL_RECT)
    for edge in ["left", "right", "top", "bottom"]:
        margin.add_theme_constant_override("margin_" + edge, 12)
    add_child(margin)
    var column := VBoxContainer.new()
    column.add_theme_constant_override("separation", 10)
    margin.add_child(column)
    var header := HBoxContainer.new()
    column.add_child(header)
    var title := _label("ĐIỂM TƯỚNG", 24, GOLD)
    title.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
    title.size_flags_horizontal = SIZE_EXPAND_FILL
    header.add_child(title)
    var back := Button.new()
    back.text = "‹ BẢN ĐỒ"
    back.custom_minimum_size.y = 44
    back.add_theme_stylebox_override("normal", _panel())
    back.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/north_map.tscn"))
    header.add_child(back)
    _status = _label("Đang tải quân đóng tỉnh...", 15)
    column.add_child(_status)
    _food = _label("Lương thảo: 0 kg · Hồi 1 máu: 100 kg", 14, GOLD)
    column.add_child(_food)
    _scroll = ScrollContainer.new()
    var scroll := _scroll
    scroll.size_flags_vertical = SIZE_EXPAND_FILL
    scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    column.add_child(scroll)
    _grid = GridContainer.new()
    _grid.size_flags_horizontal = SIZE_EXPAND_FILL
    _grid.add_theme_constant_override("h_separation", 10)
    _grid.add_theme_constant_override("v_separation", 10)
    scroll.add_child(_grid)
    _confirm = Button.new()
    _confirm.text = "CHỌN TƯỚNG ĐỂ GIAO CHIẾN"
    _confirm.custom_minimum_size.y = 48
    _confirm.icon = preload("res://assets/ui/icons/icon_match.svg")
    _confirm.expand_icon = true
    _confirm.add_theme_constant_override("icon_max_width", 24)
    _confirm.disabled = true
    _confirm.add_theme_stylebox_override("normal", _panel())
    _confirm.pressed.connect(_begin)
    column.add_child(_confirm)
    _preview = ColorRect.new()
    _preview.name = "HeroSkillPreview"
    _preview.color = Color(0.015, 0.045, 0.03, 0.92)
    _preview.set_anchors_preset(PRESET_FULL_RECT)
    _preview.hide()
    add_child(_preview)
    _preview.gui_input.connect(func(event: InputEvent):
        if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
            _preview.hide())
    var center := CenterContainer.new()
    center.set_anchors_preset(PRESET_FULL_RECT)
    center.mouse_filter = MOUSE_FILTER_IGNORE
    _preview.add_child(center)
    _preview_panel = PanelContainer.new()
    _preview_panel.mouse_filter = MOUSE_FILTER_STOP
    _preview_panel.add_theme_stylebox_override("panel", _panel())
    center.add_child(_preview_panel)
    var detail := VBoxContainer.new()
    detail.add_theme_constant_override("separation", 12)
    _preview_panel.add_child(detail)
    var preview_header := HBoxContainer.new()
    preview_header.add_theme_constant_override("separation", 12)
    detail.add_child(preview_header)
    _preview_portrait = TextureRect.new()
    _preview_portrait.custom_minimum_size = Vector2(68, 80)
    _preview_portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    _preview_portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
    preview_header.add_child(_preview_portrait)
    var preview_info := VBoxContainer.new()
    preview_info.size_flags_horizontal = SIZE_EXPAND_FILL
    preview_header.add_child(preview_info)
    _preview_title = _label("", 20, GOLD)
    preview_info.add_child(_preview_title)
    _preview_health = HBoxContainer.new()
    preview_info.add_child(_preview_health)
    _preview_text = RichTextLabel.new()
    _preview_text.size_flags_vertical = SIZE_EXPAND_FILL
    _preview_text.bbcode_enabled = true
    _preview_text.add_theme_font_size_override("normal_font_size", 17)
    detail.add_child(_preview_text)
    var choose := Button.new()
    _preview_choose = choose
    choose.text = "DÙNG TƯỚNG NÀY"
    choose.custom_minimum_size.y = 44
    choose.pressed.connect(func():
        _preview.hide()
        _begin())
    detail.add_child(choose)
    var close := Button.new()
    close.text = "XEM TƯỚNG KHÁC"
    close.custom_minimum_size.y = 44
    close.pressed.connect(func(): _preview.hide())
    detail.add_child(close)
    _layout_grid()

func _layout_grid() -> void:
    if _grid:
        _grid.columns = 1 if size.x < 620 else (2 if size.x < 1200 else 4)
    if _preview_panel:
        _preview_panel.custom_minimum_size = Vector2(minf(560, size.x - 24), minf(580, size.y - 24))
        _preview_panel.size = _preview_panel.custom_minimum_size

func _unhandled_input(event: InputEvent) -> void:
    if _preview.visible and event.is_action_pressed("ui_cancel"):
        _preview.hide()
        get_viewport().set_input_as_handled()

func _input(event: InputEvent) -> void:
    if _preview.visible and event is InputEventScreenDrag and _preview_text.get_global_rect().has_point(event.position):
        _preview_text.get_v_scroll_bar().value -= event.relative.y
        get_viewport().set_input_as_handled()
    elif not _preview.visible:
        var target: ScrollContainer
        if event is InputEventScreenTouch or event is InputEventScreenDrag or event is InputEventMouse:
            if _scroll.get_global_rect().has_point(event.position): target = _scroll
        if _gesture.update(event, target): get_viewport().set_input_as_handled()

func _load_campaign() -> void:
    var reply: Dictionary = await AuthManager.expedition_action({"action": "campaign_view"})
    if not is_inside_tree():
        return
    if reply.has("error"):
        _status.text = str(reply.error)
        return
    NetworkClient.campaign_state = reply
    if not bool(reply.get("needsHero", false)) and reply.get("battleState") is Dictionary and (int(reply.get("seat", 0)) > 0 or bool(reply.get("queued", false))):
        NetworkClient.campaign_mode = true
        NetworkClient.apply_campaign_reply(reply, true)
        get_tree().change_scene_to_file("res://scenes/battle_2v2.tscn")
        return
    var player: Dictionary = reply.get("player", {})
    if player.get("defeat") is Dictionary and NetworkClient.campaign_role != "defend":
        NetworkClient.campaign_role = "manage"
    _confirm.visible = player.get("assault") is Dictionary or (NetworkClient.campaign_role == "defend" and not str(player.get("side", "")).is_empty())
    if not _confirm.visible:
        _status.text = "Dưỡng quân tại %s · Chạm tướng để xem kỹ năng" % str(player.get("province", "thủ đô"))
        _populate_heroes()
        return
    var target := str(player.get("province", ""))
    var placement := "Phòng thủ: xếp sau ba vị trí đầu; nhường người đã xếp hàng" if NetworkClient.campaign_role == "defend" else "Chọn tướng tham gia hàng công"
    _status.text = "%s · %s · Công %d · Thủ %d" % [target, placement, reply.get("attackQueue", []).size(), reply.get("defenseQueue", []).size()]
    _populate_heroes()

func _populate_heroes() -> void:
    for child in _grid.get_children():
        _grid.remove_child(child)
        child.queue_free()
    _cards.clear()
    _heal_controls.clear()
    var food := int(NetworkClient.campaign_state.get("player", {}).get("foodKg", 0))
    _food.text = "🌾 %d kg     ✚ 100 kg / máu" % food
    var heroes: Array[Dictionary] = HeroDatabase.get_available_pick_heroes()
    for hero in heroes:
        var hid := int(hero.get("id", 0))
        if hid < 1 or hid > 100:
            continue
        var card := Button.new()
        card.custom_minimum_size = Vector2(150, 216)
        card.size_flags_horizontal = SIZE_EXPAND_FILL
        var health := _hero_health(hid)
        card.add_theme_stylebox_override("normal", _panel(Color("#a55d51") if health.hp <= 0 else Color("#648266")))
        card.add_theme_stylebox_override("hover", _panel(GOLD))
        var tile := VBoxContainer.new()
        tile.size_flags_horizontal = SIZE_EXPAND_FILL
        _grid.add_child(tile)
        tile.add_child(card)
        var row := HBoxContainer.new()
        row.mouse_filter = MOUSE_FILTER_IGNORE
        card.add_child(row)
        row.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
        row.offset_left = 8
        row.offset_top = 8
        row.offset_right = -8
        row.offset_bottom = -8
        var portrait := TextureRect.new()
        portrait.custom_minimum_size = Vector2(92, 148)
        portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
        portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
        portrait.mouse_filter = MOUSE_FILTER_IGNORE
        portrait.texture = HeroDatabase.get_avatar_texture_for_skin(str(hero.get("avatarPath", "")), hid, HeroDatabase.get_equipped_skin_id(hid))
        row.add_child(portrait)
        var text_column := VBoxContainer.new()
        text_column.mouse_filter = MOUSE_FILTER_IGNORE
        text_column.size_flags_horizontal = SIZE_EXPAND_FILL
        row.add_child(text_column)
        text_column.add_child(_label(str(hero.get("name", "Tướng")), 16, GOLD))
        text_column.add_child(_label("Lv.%d" % AuthManager.get_hero_level(hid), 13, GOLD))
        var hp := HBoxContainer.new()
        hp.name = "HeroHealth"
        text_column.add_child(hp)
        _fill_health(hp, health)
        text_column.add_child(_label("%d / %d" % [health.hp, health.maxHp], 18, Color("#e89179") if health.hp < health.healthyHp else Color("#c7e3a7")))
        text_column.add_child(_label("✚ CẦN HỒI PHỤC" if health.hp <= 0 else ("✚ BỊ THƯƠNG" if health.hp < health.healthyHp else "✓ SẴN SÀNG"), 12, Color("#e89179") if health.hp < health.healthyHp else Color("#b6c99b")))
        if health.hp <= 0: portrait.modulate = Color(0.55, 0.6, 0.52)
        if hid == 3:
            text_column.add_child(_label("↻ ĐÃ DÙNG" if health.hichNghiaRevived else "↻ HỒI SINH", 12, GOLD))
        for skill in HeroDatabase.get_hero_skills(hid):
            text_column.add_child(_label("✦ " + str(skill.get("name", "")), 13, PALE))
        card.tooltip_text = "%s · %d/%d máu · Chạm xem kỹ năng" % [str(hero.get("name", "")), health.hp, health.maxHp]
        card.accessibility_name = card.tooltip_text
        card.pressed.connect(_select_hero.bind(hid))
        _cards[hid] = card
        var missing := int(health.healthyHp) - int(health.hp)
        if missing > 0:
            var healing := HBoxContainer.new()
            healing.add_theme_constant_override("separation", 6)
            tile.add_child(healing)
            var amount := SpinBox.new()
            amount.min_value = 1
            amount.max_value = missing
            amount.step = 1
            amount.value = 1
            amount.suffix = "máu"
            amount.custom_minimum_size = Vector2(96, 44)
            amount.get_line_edit().virtual_keyboard_type = LineEdit.KEYBOARD_TYPE_NUMBER
            healing.add_child(amount)
            var heal := Button.new()
            heal.custom_minimum_size.y = 44
            heal.size_flags_horizontal = SIZE_EXPAND_FILL
            heal.add_theme_stylebox_override("normal", _panel())
            heal.icon = RICE
            heal.expand_icon = true
            heal.add_theme_constant_override("icon_max_width", 22)
            healing.add_child(heal)
            var refresh := func(_value: float = 1.0):
                var cost := int(amount.value) * 100
                heal.text = "✚ %d kg" % cost
                heal.disabled = _busy or food < cost
                heal.tooltip_text = "Không đủ lương thảo" if food < cost else "Hồi máu chiến dịch; không khôi phục lượt hồi sinh"
            amount.value_changed.connect(refresh)
            refresh.call()
            heal.pressed.connect(func(): _heal_hero(hid, int(amount.value)))
            _heal_controls[hid] = {"amount": amount, "button": heal}
    if heroes.is_empty():
        _status.text = "Chưa có tướng khả dụng để xuất chinh."

func _select_hero(hid: int) -> void:
    if _gesture.dragging or Time.get_ticks_msec() - _gesture.finished_msec < 180: return
    selected_hero_id = hid
    var health := _hero_health(hid)
    _confirm.disabled = _busy or health.hp <= 0
    _preview_choose.visible = _confirm.visible
    _preview_choose.disabled = _confirm.disabled
    for id in _cards:
        _cards[id].add_theme_stylebox_override("normal", _panel(GOLD if int(id) == hid else Color(0.33, 0.43, 0.5)))
    _confirm.text = "XUẤT CHIẾN · %s" % str(HeroDatabase.get_hero(hid).get("name", "Tướng"))
    _preview_title.text = "%s · Level %d" % [HeroDatabase.get_hero(hid).get("name", "Tướng"), AuthManager.get_hero_level(hid)]
    _preview_portrait.texture = HeroDatabase.get_avatar_texture_for_skin(str(HeroDatabase.get_hero(hid).get("avatarPath", "")), hid, HeroDatabase.get_equipped_skin_id(hid))
    _fill_health(_preview_health, health)
    _preview_text.clear()
    _preview_text.append_text("Máu chiến dịch: %d/%d\n\n" % [health.hp, health.maxHp])
    if hid == 3:
        _preview_text.add_text(("Hồi sinh: đã dùng, sẽ không được làm mới." if health.hichNghiaRevived else "Hồi sinh: chưa dùng. Khởi đầu %d/%d là bình thường; hồi phục tối đa đến %d máu." % [health.healthyHp, health.maxHp, health.healthyHp]) + "\n\n")
    if health.hp <= 0:
        _preview_text.add_text("Tướng đã gục. Hãy hồi phục trước khi giao chiến." + "\n\n")
    for skill in HeroDatabase.get_hero_skills(hid):
        _preview_text.push_color(GOLD)
        _preview_text.add_text(str(skill.get("name", "Kỹ năng")))
        _preview_text.pop()
        _preview_text.add_text("\n%s\n\n" % str(skill.get("desc", "")))
    if AuthManager.get_hero_level(hid) >= 2:
        _preview_text.add_text("Level 2: Lượt đầu rút thêm 1 lá; giới hạn trữ bài +1.")
    var attributes: Dictionary = NetworkClient.campaign_state.get("player", {}).get("attributes", {})
    _preview_text.add_text("\n\nChủ tướng · Võ lực %d: ưu tiên lượt đi. Trí lực %d: +%d lá mỗi giai đoạn rút. Thống soái %d: +%d máu và máu tối đa." % [int(attributes.get("force", 75)), int(attributes.get("intellect", 75)), int(attributes.get("intellect", 75)) / 50, int(attributes.get("command", 75)), maxi(0, int(attributes.get("command", 75)) - 75) / 25])
    _preview_text.scroll_to_line(0)
    _preview.show()

func _fill_health(row: HBoxContainer, health: Dictionary) -> void:
    for child in row.get_children():
        row.remove_child(child)
        child.queue_free()
    row.add_theme_constant_override("separation", 2)
    for i in range(int(health.maxHp)):
        var lotus := TextureRect.new()
        lotus.texture = LOTUS if i < int(health.hp) else LOTUS_EMPTY
        lotus.custom_minimum_size = Vector2(19, 19)
        lotus.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
        lotus.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
        lotus.mouse_filter = MOUSE_FILTER_IGNORE
        row.add_child(lotus)

func _begin() -> void:
    if _busy or selected_hero_id <= 0 or _hero_health(selected_hero_id).hp <= 0:
        return
    _busy = true
    _confirm.disabled = true
    var reply: Dictionary = await AuthManager.expedition_action({"action": "campaign_begin", "heroId": selected_hero_id, "heroLevel": AuthManager.get_hero_level(selected_hero_id)})
    _busy = false
    if not is_inside_tree():
        return
    if reply.has("error"):
        _status.text = str(reply.error)
        _confirm.disabled = false
        return
    NetworkClient.campaign_mode = true
    NetworkClient.apply_campaign_reply(reply, true)
    get_tree().change_scene_to_file("res://scenes/battle_2v2.tscn" if reply.get("battleState") is Dictionary else "res://scenes/north_map.tscn")

func _hero_health(hid: int) -> Dictionary:
    var stats := HeroDatabase.get_hero_hp_stats(hid)
    var saved: Dictionary = NetworkClient.campaign_state.get("player", {}).get("heroes", {}).get(str(hid), {})
    var command := int(NetworkClient.campaign_state.get("player", {}).get("attributes", {}).get("command", 75))
    var bonus := maxi(0, command - 75) / 25
    var delta := bonus - int(saved.get("commandBonus", 0))
    var maximum := int(saved.get("maxHp", stats.max_hp)) + delta
    var revived := bool(saved.get("hichNghiaRevived", false))
    var healthy := mini(maximum, int(stats.starting_hp) + bonus) if hid == 3 and not revived else maximum
    var hp := int(saved.get("hp", healthy - delta))
    return {"hp": clampi(hp + delta if hp > 0 else 0, 0, maximum), "maxHp": maximum, "healthyHp": healthy, "hichNghiaRevived": revived}

func _heal_hero(hid: int, amount: int) -> void:
    if _busy or _gesture.dragging or Time.get_ticks_msec() - _gesture.finished_msec < 180:
        return
    _busy = true
    _confirm.disabled = true
    for controls in _heal_controls.values():
        controls.button.disabled = true
    var request_id := Crypto.new().generate_random_bytes(16).hex_encode()
    var reply: Dictionary = await AuthManager.expedition_action({"action": "campaign_heal", "heroId": hid, "amount": amount, "requestId": request_id})
    _busy = false
    if not is_inside_tree():
        return
    if reply.has("error"):
        _status.text = str(reply.error)
    else:
        NetworkClient.campaign_state = reply
        _status.text = "Đã hồi %d máu · dùng %d kg lương thảo." % [amount, amount * 100]
    _populate_heroes()
    _confirm.disabled = selected_hero_id <= 0 or _hero_health(selected_hero_id).hp <= 0
