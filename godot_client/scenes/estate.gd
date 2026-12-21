extends Control

const GOLD := Color("#e6c477")
const PALE := Color("#f2e9d0")
const HAMMER = preload("res://assets/ui/estate_hammer.svg")
const VILLA = preload("res://assets/ui/estate_villa.svg")
const FIELD = preload("res://assets/ui/estate_field.svg")
var auto_refresh := true
var data: Dictionary = {}
var slots: Array[Dictionary] = []
var field_grid: GridContainer
var silver_label: Label
var food_label: Label
var status: Label
var retry: Button
var _busy := false
var _server_time := 0
var _received_at := 0
var _finish_refresh_at := 0
var _pending_request: Dictionary = {}

func _ready() -> void:
    theme = Theme.new()
    theme.default_font = preload("res://resources/themes/app_font.tres")
    _build_ui()
    resized.connect(_layout)
    _layout()
    if auto_refresh:
        _refresh()

func _style(background: Color, border := GOLD) -> StyleBoxFlat:
    var style := StyleBoxFlat.new()
    style.bg_color = background
    style.border_color = border
    style.set_border_width_all(1)
    style.set_corner_radius_all(12)
    style.set_content_margin_all(12)
    return style

func _label(value: String, pixels: int, color := PALE) -> Label:
    var label := Label.new()
    label.text = value
    label.add_theme_font_size_override("font_size", pixels)
    label.add_theme_color_override("font_color", color)
    label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    return label

func _button(value: String) -> Button:
    var button := Button.new()
    button.text = value
    button.custom_minimum_size.y = 46
    button.add_theme_font_size_override("font_size", 15)
    button.add_theme_color_override("font_color", PALE)
    button.add_theme_color_override("font_disabled_color", Color("#a8b7a4"))
    button.add_theme_stylebox_override("normal", _style(Color("#284a3b")))
    button.add_theme_stylebox_override("hover", _style(Color("#3d6249"), Color("#fff0b2")))
    button.add_theme_stylebox_override("pressed", _style(Color("#192f29")))
    button.add_theme_stylebox_override("disabled", _style(Color("#20332c"), Color("#5e715b")))
    return button

func _build_ui() -> void:
    var bg := ColorRect.new()
    bg.color = Color("#112c28")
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
    header.add_theme_constant_override("separation", 10)
    column.add_child(header)
    var title := _label("DINH THỰ", 24, GOLD)
    title.size_flags_horizontal = SIZE_EXPAND_FILL
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
    header.add_child(title)
    var back := _button("CHIẾN DỊCH")
    back.name = "ReturnCampaign"
    back.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/north_map.tscn"))
    header.add_child(back)
    silver_label = _label("Bạc: đang tải…", 18, GOLD)
    column.add_child(silver_label)
    food_label = _label("Lúa: đang tải…", 15, GOLD)
    column.add_child(food_label)
    var scroll := ScrollContainer.new()
    scroll.name = "EstateScroll"
    scroll.size_flags_vertical = SIZE_EXPAND_FILL
    scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    column.add_child(scroll)
    var center := CenterContainer.new()
    center.size_flags_horizontal = SIZE_EXPAND_FILL
    scroll.add_child(center)
    var grounds := VBoxContainer.new()
    grounds.name = "Grounds"
    grounds.size_flags_horizontal = SIZE_EXPAND_FILL
    grounds.add_theme_constant_override("separation", 14)
    center.add_child(grounds)
    _add_slot(grounds, "villa", -1)
    grounds.add_child(_label("ĐIỀN VIÊN  ·  BỐN THỬA RUỘNG", 16, GOLD))
    field_grid = GridContainer.new()
    field_grid.add_theme_constant_override("h_separation", 10)
    field_grid.add_theme_constant_override("v_separation", 10)
    grounds.add_child(field_grid)
    for i in range(4):
        _add_slot(field_grid, "field", i)
    status = _label("Đang tải Dinh Thự…", 14)
    column.add_child(status)
    retry = _button("TẢI LẠI")
    retry.hide()
    retry.pressed.connect(_refresh)
    column.add_child(retry)

func _add_slot(parent: Node, kind: String, index: int) -> void:
    var panel := PanelContainer.new()
    panel.name = "Villa" if kind == "villa" else "Field%d" % index
    panel.size_flags_horizontal = SIZE_EXPAND_FILL
    panel.add_theme_stylebox_override("panel", _style(Color("#1c3c32"), Color("#8f875b")))
    parent.add_child(panel)
    var column := VBoxContainer.new()
    column.add_theme_constant_override("separation", 7)
    panel.add_child(column)
    var title := _label("", 20 if kind == "villa" else 16, GOLD)
    column.add_child(title)
    var art := TextureRect.new()
    art.texture = VILLA if kind == "villa" else FIELD
    art.custom_minimum_size.y = 184 if kind == "villa" else 90
    art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
    art.mouse_filter = MOUSE_FILTER_IGNORE
    column.add_child(art)
    var info := _label("", 14)
    column.add_child(info)
    var progress := ProgressBar.new()
    progress.custom_minimum_size.y = 8
    progress.show_percentage = false
    progress.max_value = 1.0
    progress.add_theme_stylebox_override("background", _style(Color("#10271f"), Color("#405a43")))
    progress.add_theme_stylebox_override("fill", _style(Color("#d8b76b")))
    column.add_child(progress)
    var button := _button("")
    button.icon = HAMMER
    button.expand_icon = true
    button.add_theme_constant_override("icon_max_width", 30)
    button.accessibility_name = "Xây hoặc nâng cấp Biệt Viện" if kind == "villa" else "Xây thửa ruộng %d" % (index + 1)
    button.pressed.connect(_build.bind(kind, index))
    column.add_child(button)
    slots.append({"kind":kind, "index":index, "panel":panel, "title":title, "art":art, "info":info, "progress":progress, "button":button})

func _layout() -> void:
    field_grid.columns = 1 if size.x < 380 else (2 if size.x < 900 else 4)
    var grounds: Control = field_grid.get_parent()
    grounds.custom_minimum_size.x = minf(1040, maxf(0, size.x - 36))
    grounds.size_flags_horizontal = SIZE_SHRINK_CENTER

func _now() -> int:
    return _server_time + Time.get_ticks_msec() - _received_at

func _apply_reply(reply: Dictionary) -> void:
    data = reply
    _server_time = int(reply.get("serverTime", 0))
    _received_at = Time.get_ticks_msec()
    _finish_refresh_at = 0
    status.text = "Xây Biệt Viện trước để mở bốn thửa ruộng." if int(reply.get("estate", {}).get("villa", {}).get("level", 0)) < 1 else "Chạm búa để xây dựng hoặc nâng cấp."
    retry.hide()
    _update_slots()

func _money(value: int) -> String:
    var text := str(value)
    var result := ""
    for i in range(text.length()):
        if i > 0 and (text.length() - i) % 3 == 0:
            result += "."
        result += text[i]
    return result

func _update_slots() -> void:
    var estate: Dictionary = data.get("estate", {})
    var available := int(data.get("availableSilver", 0))
    silver_label.text = "Bạc: %s" % _money(available) if not data.is_empty() else "Bạc: đang tải…"
    var villa_level := int(estate.get("villa", {}).get("level", 0))
    var food := int(data.get("foodKg", 0))
    var hourly := 0
    for field in estate.get("fields", []):
        if int(field.get("level", 0)) > 0:
            hourly += 25
            food += maxi(0, int((_now() - int(field.get("riceAt", _now()))) / 144000.0))
    food_label.text = "Lúa: %s kg · +%d kg/giờ" % [_money(food), hourly] if not data.is_empty() else "Lúa: đang tải…"
    for slot in slots:
        var building: Dictionary = estate.get("villa", {}) if slot.kind == "villa" else estate.get("fields", [{}, {}, {}, {}])[slot.index]
        var level := int(building.get("level", 0))
        var job: Variant = building.get("job")
        var villa: bool = slot.kind == "villa"
        var locked := not villa and villa_level < 1
        var built := not villa and level > 0
        var cost := 5000 * (level + 1) if villa else 2500
        slot.title.text = ("Biệt Viện Lv.%d" % level if level > 0 else "Biệt Viện · Chưa xây") if villa else "Thửa ruộng %d" % (slot.index + 1)
        slot.art.modulate = Color.WHITE if level > 0 else Color(0.65, 0.69, 0.57, 0.6)
        slot.button.disabled = _busy or data.is_empty() or locked or built or job is Dictionary or available < cost
        slot.button.icon = null if built or locked else HAMMER
        slot.button.text = "ĐÃ XÂY" if built else ("CHƯA MỞ" if locked else ("NÂNG CẤP" if level > 0 else "XÂY DỰNG"))
        slot.info.text = "Kinh phí: 2.500 Bạc · 2 giây\nCần Biệt Viện Lv.1" if locked else ("Sản lượng: 25 kg lúa/giờ" if built else "Kinh phí: %s Bạc · 2 giây" % _money(cost))
        slot.progress.visible = job is Dictionary
        if job is Dictionary:
            var remaining := maxi(0, int(job.finishAt) - _now())
            slot.progress.value = clampf(1.0 - remaining / 2000.0, 0, 1)
            slot.button.text = "ĐANG XÂY" if level == 0 else "ĐANG NÂNG CẤP"
            slot.info.text = "Kinh phí: %s Bạc · còn %.1f giây" % [_money(int(job.cost)), remaining / 1000.0] if remaining > 0 else "Đang xác nhận hoàn tất…"

func _process(_delta: float) -> void:
    if data.is_empty():
        return
    _update_slots()
    if not auto_refresh or _busy or Time.get_ticks_msec() < _finish_refresh_at:
        return
    var estate: Dictionary = data.estate
    for building in [estate.villa] + estate.fields:
        if building.get("job") is Dictionary and int(building.job.finishAt) <= _now():
            _finish_refresh_at = Time.get_ticks_msec() + 5000
            _refresh()
            return

func _refresh() -> void:
    if _busy:
        return
    _busy = true
    _update_slots()
    var reply: Dictionary = await AuthManager.expedition_action({"action":"estate_view"})
    if not is_inside_tree():
        return
    _busy = false
    if reply.has("error"):
        status.text = str(reply.error)
        retry.show()
        _update_slots()
        return
    reply["availableSilver"] = AuthManager.current_silver
    _apply_reply(reply)

func _build(kind: String, index: int) -> void:
    if _busy or data.is_empty():
        return
    var building: Dictionary = data.estate.villa if kind == "villa" else data.estate.fields[index]
    # Retry the same purchase after a lost response; never spend twice on a network retry.
    if _pending_request.is_empty() or _pending_request.building != kind or int(_pending_request.fieldIndex) != index or int(_pending_request.expectedLevel) != int(building.get("level", 0)):
        _pending_request = {"action":"estate_build", "building":kind, "fieldIndex":index, "expectedLevel":int(building.get("level", 0)), "requestId":Crypto.new().generate_random_bytes(16).hex_encode()}
    _busy = true
    status.text = "Đang khởi công…"
    _update_slots()
    var reply: Dictionary = await AuthManager.expedition_action(_pending_request)
    if not is_inside_tree():
        return
    _busy = false
    if reply.has("error"):
        status.text = str(reply.error)
        retry.show()
        _update_slots()
        return
    _pending_request.clear()
    reply["availableSilver"] = AuthManager.current_silver
    _apply_reply(reply)
