extends Control

const GOLD := Color(0.94, 0.78, 0.43)
const PALE := Color(0.94, 0.91, 0.82)
var selected_hero_id := 0
var _busy := false
var _grid: GridContainer
var _status: Label
var _confirm: Button
var _cards: Dictionary = {}

func _ready() -> void:
    NetworkClient.campaign_mode = false
    _build_ui()
    resized.connect(_layout_grid)
    _load_campaign()

func _panel(accent := GOLD) -> StyleBoxFlat:
    var style := StyleBoxFlat.new()
    style.bg_color = Color(0.065, 0.095, 0.15, 0.97)
    style.border_color = accent
    style.set_border_width_all(1)
    style.set_corner_radius_all(7)
    style.set_content_margin_all(10)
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
    var bg := ColorRect.new()
    bg.color = Color(0.025, 0.045, 0.075)
    bg.set_anchors_preset(PRESET_FULL_RECT)
    bg.mouse_filter = MOUSE_FILTER_IGNORE
    add_child(bg)
    var margin := MarginContainer.new()
    margin.set_anchors_preset(PRESET_FULL_RECT)
    margin.add_theme_constant_override("margin_left", 20)
    margin.add_theme_constant_override("margin_right", 20)
    margin.add_theme_constant_override("margin_top", 18)
    margin.add_theme_constant_override("margin_bottom", 18)
    add_child(margin)
    var column := VBoxContainer.new()
    column.add_theme_constant_override("separation", 10)
    margin.add_child(column)
    var header := VBoxContainer.new()
    column.add_child(header)
    var title := _label("CHỌN TƯỚNG XUẤT CHINH", 23, GOLD)
    title.size_flags_horizontal = SIZE_EXPAND_FILL
    header.add_child(title)
    var back := Button.new()
    back.text = "VỀ BẢN ĐỒ"
    back.add_theme_stylebox_override("normal", _panel())
    back.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/north_map.tscn"))
    header.add_child(back)
    _status = _label("Đang tải quân đóng tỉnh...", 15)
    column.add_child(_status)
    var scroll := ScrollContainer.new()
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
    _confirm.disabled = true
    _confirm.add_theme_stylebox_override("normal", _panel())
    _confirm.pressed.connect(_begin)
    column.add_child(_confirm)
    _layout_grid()

func _layout_grid() -> void:
    if _grid:
        _grid.columns = 1 if size.x < 620 else (2 if size.x < 1200 else 4)

func _load_campaign() -> void:
    var reply: Dictionary = await AuthManager.expedition_action({"action": "campaign_view"})
    if not is_inside_tree():
        return
    if reply.has("error"):
        _status.text = str(reply.error)
        return
    NetworkClient.campaign_state = reply
    if reply.get("battleState") is Dictionary:
        NetworkClient.campaign_mode = true
        NetworkClient.apply_campaign_reply(reply)
        get_tree().change_scene_to_file("res://scenes/battle_2v2.tscn")
        return
    var player: Dictionary = reply.get("player", {})
    if not (player.get("assault") is Dictionary):
        get_tree().change_scene_to_file("res://scenes/north_map.tscn")
        return
    var current: Variant = reply.get("currentSoldier")
    var target := str(player.assault.get("target", ""))
    if not (current is Dictionary):
        _status.text = "%s · Mọi lính đang giao chiến. Hãy thử lại sau hoặc rút quân trên bản đồ." % target
        return
    _status.text = "%s · Lính #%d%s · còn %d lính" % [target, int(current.get("number", 0)), " · TINH ANH" if bool(current.get("elite", false)) else "", int(reply.get("remaining", 0))]
    _populate_heroes()

func _populate_heroes() -> void:
    for child in _grid.get_children():
        child.queue_free()
    _cards.clear()
    var heroes: Array[Dictionary] = HeroDatabase.get_available_pick_heroes()
    for hero in heroes:
        var hid := int(hero.get("id", 0))
        if hid < 1 or hid > 100:
            continue
        var card := Button.new()
        card.custom_minimum_size = Vector2(150, 150)
        card.size_flags_horizontal = SIZE_EXPAND_FILL
        card.add_theme_stylebox_override("normal", _panel(Color(0.33, 0.43, 0.5)))
        card.add_theme_stylebox_override("hover", _panel(GOLD))
        _grid.add_child(card)
        var row := HBoxContainer.new()
        row.mouse_filter = MOUSE_FILTER_IGNORE
        card.add_child(row)
        row.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
        row.offset_left = 8
        row.offset_top = 8
        row.offset_right = -8
        row.offset_bottom = -8
        var portrait := TextureRect.new()
        portrait.custom_minimum_size = Vector2(76, 126)
        portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
        portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
        portrait.mouse_filter = MOUSE_FILTER_IGNORE
        portrait.texture = HeroDatabase.get_avatar_texture_for_skin(str(hero.get("avatarPath", "")), hid, HeroDatabase.get_equipped_skin_id(hid))
        row.add_child(portrait)
        var text_column := VBoxContainer.new()
        text_column.mouse_filter = MOUSE_FILTER_IGNORE
        text_column.size_flags_horizontal = SIZE_EXPAND_FILL
        row.add_child(text_column)
        text_column.add_child(_label(str(hero.get("name", "Tướng")), 16, GOLD))
        text_column.add_child(_label("Level %d" % AuthManager.get_hero_level(hid), 13))
        card.pressed.connect(_select_hero.bind(hid))
        _cards[hid] = card
    if heroes.is_empty():
        _status.text = "Chưa có tướng khả dụng để xuất chinh."

func _select_hero(hid: int) -> void:
    selected_hero_id = hid
    _confirm.disabled = false
    for id in _cards:
        _cards[id].add_theme_stylebox_override("normal", _panel(GOLD if int(id) == hid else Color(0.33, 0.43, 0.5)))
    _confirm.text = "XUẤT CHIẾN · %s" % str(HeroDatabase.get_hero(hid).get("name", "Tướng"))

func _begin() -> void:
    if _busy or selected_hero_id <= 0:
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
    NetworkClient.apply_campaign_reply(reply)
    get_tree().change_scene_to_file("res://scenes/battle_2v2.tscn")
