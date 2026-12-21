extends Control

const GOLD := Color("#e6c477")
const PALE := Color("#f2e9d0")
const HAMMER = preload("res://assets/ui/estate_hammer.svg")
const VILLA = preload("res://assets/ui/estate_villa.svg")
const FIELD = preload("res://assets/ui/estate_field.svg")
const RIPE = preload("res://assets/ui/estate_field_ripe.svg")
const RICE = preload("res://assets/ui/estate_rice.svg")
const LANDSCAPE = preload("res://assets/ui/estate_landscape.svg")
const BUILD_SECONDS := [2, 60, 300, 900, 1800, 3600, 7200, 14400, 28800, 43200, 64800, 86400, 172800, 259200, 432000]
var auto_refresh := true
var data: Dictionary = {}
var slots: Array[Dictionary] = []
var field_grid: GridContainer
var estate_scroll: ScrollContainer
var silver_label: Label
var food_label: Label
var yield_label: Label
var pending_label: Label
var harvest_all: Button
var toast: Label
var status: Label
var retry: Button
var _busy := false
var _server_time := 0
var _received_at := 0
var _finish_refresh_at := 0
var _pending_request: Dictionary = {}
var _harvest_request: Dictionary = {}
var _ui_tick := 0.0
var _toast_until := 0
var _scroll_gesture := preload("res://scripts/ui/scroll_gesture.gd").new()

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
    style.shadow_color = Color(0, 0, 0, 0.18)
    style.shadow_size = 4
    style.shadow_offset = Vector2(0, 3)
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

func _gold_button(button: Button) -> void:
    button.add_theme_stylebox_override("normal", _style(Color("#b9914d"), Color("#f2d99b")))
    button.add_theme_stylebox_override("hover", _style(Color("#d7b66f"), Color("#ffedb9")))
    button.add_theme_stylebox_override("pressed", _style(Color("#9c7638")))
    button.add_theme_color_override("font_color", Color("#192b24"))
    button.add_theme_color_override("font_hover_color", Color("#192b24"))
    button.add_theme_color_override("font_pressed_color", Color("#192b24"))

func _build_ui() -> void:
    var bg := TextureRect.new()
    bg.texture = LANDSCAPE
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
    column.add_theme_constant_override("separation", 8)
    margin.add_child(column)
    var header := HBoxContainer.new()
    header.add_theme_constant_override("separation", 10)
    column.add_child(header)
    var title := _label("DINH THỰ", 25, GOLD)
    title.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
    title.size_flags_horizontal = SIZE_EXPAND_FILL
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
    header.add_child(title)
    var back := _button("‹ CHIẾN DỊCH")
    back.name = "ReturnCampaign"
    back.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/north_map.tscn"))
    header.add_child(back)
    var resources := HBoxContainer.new()
    resources.add_theme_constant_override("separation", 8)
    column.add_child(resources)
    for resource in ["silver", "food"]:
        var pill := PanelContainer.new()
        pill.size_flags_horizontal = SIZE_EXPAND_FILL
        pill.add_theme_stylebox_override("panel", _style(Color("#172f2a"), Color("#6d7050")))
        resources.add_child(pill)
        var value := _label("Đang tải…", 15, GOLD)
        pill.add_child(value)
        if resource == "silver": silver_label = value
        else: food_label = value
    estate_scroll = ScrollContainer.new()
    var scroll := estate_scroll
    scroll.name = "EstateScroll"
    scroll.size_flags_vertical = SIZE_EXPAND_FILL
    scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    scroll.scroll_deadzone = 10
    column.add_child(scroll)
    var center := CenterContainer.new()
    center.size_flags_horizontal = SIZE_EXPAND_FILL
    scroll.add_child(center)
    var grounds := VBoxContainer.new()
    grounds.name = "Grounds"
    grounds.size_flags_horizontal = SIZE_EXPAND_FILL
    grounds.add_theme_constant_override("separation", 12)
    center.add_child(grounds)
    _add_slot(grounds, "villa", -1)
    var field_header := HBoxContainer.new()
    grounds.add_child(field_header)
    var field_title := _label("ĐIỀN VIÊN", 18, GOLD)
    field_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
    field_title.size_flags_horizontal = SIZE_EXPAND_FILL
    field_header.add_child(field_title)
    yield_label = _label("4 thửa ruộng", 14, Color("#b9c49e"))
    yield_label.autowrap_mode = TextServer.AUTOWRAP_OFF
    field_header.add_child(yield_label)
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
    var dock := PanelContainer.new()
    dock.add_theme_stylebox_override("panel", _style(Color("#142d27"), GOLD))
    column.add_child(dock)
    var dock_row := HBoxContainer.new()
    dock_row.add_theme_constant_override("separation", 8)
    dock.add_child(dock_row)
    pending_label = _label("Lúa chờ thu\n— kg", 16, GOLD)
    pending_label.size_flags_horizontal = SIZE_EXPAND_FILL
    pending_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
    dock_row.add_child(pending_label)
    harvest_all = _button("THU TẤT CẢ")
    harvest_all.icon = RICE
    harvest_all.expand_icon = true
    harvest_all.add_theme_constant_override("icon_max_width", 26)
    harvest_all.accessibility_name = "Thu lúa từ tất cả thửa ruộng vào kho"
    _gold_button(harvest_all)
    harvest_all.pressed.connect(_harvest.bind(-1))
    dock_row.add_child(harvest_all)
    toast = _label("", 18, GOLD)
    toast.name = "HarvestToast"
    toast.mouse_filter = MOUSE_FILTER_IGNORE
    toast.add_theme_stylebox_override("normal", _style(Color("#152e27")))
    toast.hide()
    add_child(toast)

func _add_slot(parent: Node, kind: String, index: int) -> void:
    var panel := PanelContainer.new()
    panel.name = "Villa" if kind == "villa" else "Field%d" % index
    panel.size_flags_horizontal = SIZE_EXPAND_FILL
    panel.add_theme_stylebox_override("panel", _style(Color(0.08, 0.19, 0.16, 0.94), Color("#797653")))
    parent.add_child(panel)
    var body := BoxContainer.new()
    body.vertical = kind != "villa" or size.x < 600
    body.add_theme_constant_override("separation", 12)
    panel.add_child(body)
    var column := VBoxContainer.new()
    column.size_flags_horizontal = SIZE_EXPAND_FILL
    column.size_flags_vertical = SIZE_SHRINK_CENTER
    column.add_theme_constant_override("separation", 5)
    body.add_child(column)
    var heading := BoxContainer.new()
    heading.vertical = kind == "field"
    heading.add_theme_constant_override("separation", 2)
    column.add_child(heading)
    var title := _label("", 20 if kind == "villa" else 16, GOLD)
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
    title.size_flags_horizontal = SIZE_EXPAND_FILL
    heading.add_child(title)
    var state := _label("", 12, Color("#b7c3a5"))
    state.autowrap_mode = TextServer.AUTOWRAP_OFF
    state.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
    heading.add_child(state)
    var art := TextureRect.new()
    art.texture = VILLA if kind == "villa" else FIELD
    art.custom_minimum_size.y = 100 if kind == "villa" else 68
    art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
    art.mouse_filter = MOUSE_FILTER_IGNORE
    if kind == "villa":
        body.add_child(art)
        body.move_child(art, 0)
    else:
        column.add_child(art)
    var amount := _label("", 23, GOLD)
    amount.visible = kind == "field"
    column.add_child(amount)
    var info := _label("", 14)
    column.add_child(info)
    var progress := ProgressBar.new()
    progress.custom_minimum_size.y = 8
    progress.show_percentage = false
    progress.max_value = 1.0
    for part in ["background", "fill"]:
        var track := StyleBoxFlat.new()
        track.bg_color = Color("#10271f") if part == "background" else GOLD
        track.set_corner_radius_all(4)
        progress.add_theme_stylebox_override(part, track)
    column.add_child(progress)
    var upgrade_info := _label("", 12, Color("#b7c3a5"))
    column.add_child(upgrade_info)
    var actions := BoxContainer.new()
    actions.vertical = size.x < 900
    actions.add_theme_constant_override("separation", 6)
    column.add_child(actions)
    var button := _button("")
    button.size_flags_horizontal = SIZE_EXPAND_FILL
    _gold_button(button)
    button.icon = HAMMER
    button.expand_icon = true
    button.add_theme_constant_override("icon_max_width", 30)
    button.accessibility_name = "Xây hoặc nâng cấp Biệt Viện" if kind == "villa" else "Xây thửa ruộng"
    button.pressed.connect(_build.bind(kind, index))
    actions.add_child(button)
    var upgrade := _button("NÂNG CẤP")
    upgrade.size_flags_horizontal = SIZE_EXPAND_FILL
    upgrade.icon = HAMMER
    upgrade.expand_icon = true
    upgrade.add_theme_constant_override("icon_max_width", 22)
    upgrade.pressed.connect(_build.bind(kind, index, true))
    actions.add_child(upgrade)
    slots.append({"kind":kind, "index":index, "panel":panel, "body":body, "actions":actions, "title":title, "state":state, "art":art, "amount":amount, "info":info, "progress":progress, "button":button, "upgrade":upgrade, "upgrade_info":upgrade_info})

func _layout() -> void:
    field_grid.columns = 1 if size.x < 380 else (2 if size.x < 900 else 4)
    var grounds: Control = field_grid.get_parent()
    grounds.custom_minimum_size.x = minf(1040, maxf(0, size.x - 36))
    grounds.size_flags_horizontal = SIZE_SHRINK_CENTER
    slots[0].body.vertical = size.x < 600
    slots[0].art.custom_minimum_size.x = 0 if size.x < 600 else 300
    for slot in slots:
        slot.actions.vertical = size.x < 900

func _input(event: InputEvent) -> void:
    var target: ScrollContainer
    if event is InputEventScreenTouch or event is InputEventScreenDrag or event is InputEventMouse:
        if estate_scroll.get_global_rect().has_point(event.position):
            target = estate_scroll
    if _scroll_gesture.update(event, target):
        get_viewport().set_input_as_handled()

func _now() -> int:
    return _server_time + Time.get_ticks_msec() - _received_at

func _apply_reply(reply: Dictionary) -> void:
    data = reply
    _server_time = int(reply.get("serverTime", 0))
    _received_at = Time.get_ticks_msec()
    _finish_refresh_at = 0
    status.text = "Xây Biệt Viện để mở bốn thửa ruộng." if int(reply.get("estate", {}).get("villa", {}).get("level", 0)) < 1 else "Lúa vẫn lớn khi bạn rời Dinh Thự. Chạm Thu để đưa vào kho."
    if NetworkClient.campaign_state.get("player") is Dictionary:
        NetworkClient.campaign_state.player["foodKg"] = int(reply.get("foodKg", 0))
    retry.hide()
    _update_slots()
    if int(reply.get("harvestedKg", 0)) > 0:
        _harvest_feedback(int(reply.harvestedKg), reply.get("harvestedFields", []))

func _field_rice(field: Dictionary) -> int:
    var level := int(field.get("level", 0))
    var start := int(field.get("riceAt", _now()))
    var units := int(field.get("riceRemainder", 0))
    var job: Variant = field.get("job")
    if job is Dictionary and int(job.finishAt) <= _now():
        units += maxi(0, int(job.finishAt) - start) * _rate(level)
        start = int(job.finishAt)
        level = int(job.level)
    units += maxi(0, _now() - start) * _rate(level)
    return int(field.get("storedKg", 0)) + int(units / 3600000.0)

func _rate(level: int) -> int:
    return 25 + (level - 1) * 3 if level > 0 else 0

func _duration(seconds: int) -> String:
    if seconds < 60: return "%d giây" % seconds
    if seconds < 3600: return "%d phút" % ceili(seconds / 60.0)
    if seconds < 86400:
        return "%d giờ" % (seconds / 3600) if seconds % 3600 == 0 else "%d giờ %d phút" % [seconds / 3600, (seconds % 3600) / 60]
    return "%d ngày" % ceili(seconds / 86400.0)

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
    var hourly := 0
    var field_count := 0
    var pending := 0
    for field in estate.get("fields", []):
        if int(field.get("level", 0)) > 0:
            hourly += _rate(int(field.level))
            field_count += 1
            pending += _field_rice(field)
    food_label.text = "Kho: %s kg lúa" % _money(int(data.get("foodKg", 0))) if not data.is_empty() else "Kho: đang tải…"
    yield_label.text = "%d/4 ruộng · +%d kg/giờ" % [field_count, hourly]
    pending_label.text = "Lúa chờ thu\n%s kg" % _money(pending)
    harvest_all.disabled = _busy or pending < 1
    for slot in slots:
        var building: Dictionary = estate.get("villa", {}) if slot.kind == "villa" else estate.get("fields", [{}, {}, {}, {}])[slot.index]
        var level := int(building.get("level", 0))
        var job: Variant = building.get("job")
        var villa: bool = slot.kind == "villa"
        var locked := not villa and villa_level < 1
        var built := not villa and level > 0
        var maximum := level >= 15
        var cost := (5000 if villa else 2500) * (level + 1)
        var seconds: int = data.get("buildSeconds", BUILD_SECONDS)[mini(level, 14)]
        var expense := "%s Bạc · %s" % [_money(cost), _duration(seconds)]
        var rice := _field_rice(building) if not villa else 0
        slot.title.text = ("Biệt Viện Lv.%d" % level if level > 0 else "Biệt Viện · Chưa xây") if villa else "Thửa ruộng"
        slot.art.texture = VILLA if villa else (RIPE if rice > 0 else FIELD)
        slot.art.modulate = Color.WHITE if level > 0 else Color(0.65, 0.69, 0.57, 0.6)
        slot.button.disabled = _busy or data.is_empty() or locked or built or job is Dictionary or available < cost or maximum
        slot.button.icon = null if built or locked else HAMMER
        slot.button.text = "ĐÃ XÂY" if built else ("CHƯA MỞ" if locked else ("NÂNG CẤP" if level > 0 else "XÂY DỰNG"))
        slot.info.text = "Kinh phí: %s\nCần Biệt Viện Lv.1" % expense if locked else "Kinh phí: %s" % expense
        slot.progress.visible = job is Dictionary
        slot.state.text = "ĐÃ MỞ" if villa and level > 0 else ("CHƯA MỞ" if locked else "CHỜ XÂY")
        slot.amount.text = "%s kg" % _money(rice) if built else ""
        slot.amount.visible = built
        slot.upgrade.visible = built
        slot.upgrade_info.visible = built
        slot.upgrade.disabled = _busy or maximum or job is Dictionary or available < cost or level >= villa_level
        slot.upgrade.text = "TỐI ĐA" if maximum else "Lv.%d ↑" % (level + 1)
        slot.upgrade.accessibility_name = "Nâng thửa ruộng lên Lv.%d, %s" % [level + 1, expense] if not maximum else "Thửa ruộng đã đạt Lv.15"
        slot.upgrade_info.text = "Sản lượng tối đa: 67 kg/giờ" if maximum else "%s\n%d → %d kg/giờ" % [expense, _rate(level), _rate(level + 1)]
        if built and not maximum and level >= villa_level:
            slot.upgrade_info.text += "\nCần Biệt Viện Lv.%d" % (level + 1)
        if maximum and villa:
            slot.button.text = "ĐẠT CẤP TỐI ĐA"
            slot.info.text = "Lv.15 / 15 · Biệt Viện hoàn thiện"
        if built:
            slot.state.text = "Lv.%d · %s" % [level, "SẴN SÀNG" if rice > 0 else "ĐANG LỚN"]
            slot.state.add_theme_color_override("font_color", GOLD if rice > 0 else Color("#b7c3a5"))
            slot.button.text = "THU HOẠCH" if rice > 0 else "ĐANG LỚN"
            slot.button.icon = RICE
            slot.button.disabled = _busy or rice < 1
            slot.button.accessibility_name = "Thu %d kg lúa từ thửa ruộng" % rice
            var rate := _rate(level)
            var units := int(building.get("riceRemainder", 0)) + maxi(0, _now() - int(building.get("riceAt", _now()))) * rate
            var next_rice := maxi(1, ceili((3600000 - units % 3600000) / float(rate) / 1000.0))
            slot.info.text = "%d kg lúa/giờ\n+1 kg sau %02d:%02d" % [rate, next_rice / 60, next_rice % 60]
        if job is Dictionary:
            slot.state.text = "THI CÔNG → Lv.%d" % int(job.level)
            var remaining := maxi(0, int(job.finishAt) - _now())
            slot.progress.value = clampf(1.0 - remaining / maxf(1, int(job.finishAt) - int(job.startedAt)), 0, 1)
            var countdown := "Còn %s" % _duration(ceili(remaining / 1000.0)) if remaining > 0 else "Đang xác nhận hoàn tất…"
            if built:
                slot.upgrade.text = "NÂNG…"
                slot.upgrade_info.text = countdown + "\nVẫn sản xuất %d kg/giờ" % _rate(level)
            else:
                slot.button.text = "ĐANG XÂY" if level == 0 else "ĐANG NÂNG CẤP"
                slot.info.text = countdown

func _process(delta: float) -> void:
    if toast.visible and Time.get_ticks_msec() >= _toast_until:
        toast.hide()
    if data.is_empty():
        return
    _ui_tick += delta
    if _ui_tick < 0.2:
        return
    _ui_tick = 0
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

func _build(kind: String, index: int, upgrade := false) -> void:
    if _busy or data.is_empty() or _scroll_gesture.dragging or Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180:
        return
    var building: Dictionary = data.estate.villa if kind == "villa" else data.estate.fields[index]
    if kind == "field" and int(building.get("level", 0)) > 0 and not upgrade:
        _harvest(index)
        return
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

func _harvest(index: int) -> void:
    if _busy or data.is_empty() or _scroll_gesture.dragging or Time.get_ticks_msec() - _scroll_gesture.finished_msec < 180:
        return
    # Keep the receipt for a lost response; retrying must never harvest a second time.
    if _harvest_request.is_empty() or int(_harvest_request.fieldIndex) != index:
        _harvest_request = {"action":"estate_harvest", "fieldIndex":index, "requestId":Crypto.new().generate_random_bytes(16).hex_encode()}
    _busy = true
    status.text = "Đang đưa lúa vào kho…"
    _update_slots()
    var reply: Dictionary = await AuthManager.expedition_action(_harvest_request)
    if not is_inside_tree():
        return
    _busy = false
    if reply.has("error"):
        status.text = str(reply.error)
        retry.show()
        _update_slots()
        return
    _harvest_request.clear()
    reply["availableSilver"] = AuthManager.current_silver
    _apply_reply(reply)

func _harvest_feedback(kg: int, fields: Array) -> void:
    toast.text = "+%s kg lúa vào kho" % _money(kg)
    toast.size = Vector2(minf(300, size.x - 32), 48)
    toast.position = Vector2((size.x - toast.size.x) / 2, 116)
    toast.show()
    _toast_until = Time.get_ticks_msec() + 2500
    AudioManager.play_exp_tick(1.1, -6)
    if AudioManager.reduced_motion:
        return
    var destination := food_label.get_global_rect().get_center() - Vector2(12, 12)
    for index in fields:
        if int(index) < 0 or int(index) > 3:
            continue
        var source: Rect2 = slots[int(index) + 1].art.get_global_rect()
        # Offscreen fields do not throw particles across the scroll viewport.
        var scroll: Control = find_child("EstateScroll", true, false)
        if not scroll.get_global_rect().has_point(source.get_center()):
            continue
        for n in range(3):
            var grain := TextureRect.new()
            grain.name = "HarvestGrain"
            grain.texture = RICE
            grain.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
            grain.size = Vector2(24, 24)
            grain.position = source.get_center() + Vector2(n * 12 - 24, -12)
            grain.mouse_filter = MOUSE_FILTER_IGNORE
            add_child(grain)
            var flight := create_tween()
            flight.tween_interval(n * 0.07)
            flight.tween_property(grain, "position", destination, 0.55).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN_OUT)
            flight.tween_callback(grain.queue_free)
