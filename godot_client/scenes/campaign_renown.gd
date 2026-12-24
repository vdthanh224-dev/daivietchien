extends Control

const GOLD := Color("#e6c477")
var auto_refresh := true
var data: Dictionary = {}
var countdown: Label
var summary: Label
var rows: VBoxContainer
var prizes: VBoxContainer
var tabs: TabContainer
var refresh: Button
var _server_time := 0
var _received_at := 0
var _busy := false
var _reload_after := 0
var _gesture := preload("res://scripts/ui/scroll_gesture.gd").new()

func _ready() -> void:
    theme = preload("res://resources/themes/royal_gold_theme.tres")
    _build_ui()
    resized.connect(_layout)
    if auto_refresh: _load_scores()

func _label(value: String, pixels := 16, color := Color("#f2e9d0")) -> Label:
    var label := Label.new()
    label.text = value
    label.add_theme_font_size_override("font_size", pixels)
    label.add_theme_color_override("font_color", color)
    label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    label.mouse_filter = MOUSE_FILTER_IGNORE
    return label

func _build_ui() -> void:
    var art := TextureRect.new()
    art.texture = preload("res://assets/ui/campaign_frontline.webp")
    art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
    art.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
    art.mouse_filter = MOUSE_FILTER_IGNORE
    add_child(art)
    var veil := ColorRect.new()
    veil.color = Color(0.03, 0.08, 0.1, 0.62)
    veil.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
    veil.mouse_filter = MOUSE_FILTER_IGNORE
    add_child(veil)
    var margin := MarginContainer.new()
    margin.set_anchors_and_offsets_preset(PRESET_FULL_RECT)
    for edge in ["left", "right", "top", "bottom"]: margin.add_theme_constant_override("margin_" + edge, 12)
    add_child(margin)
    var column := VBoxContainer.new()
    column.add_theme_constant_override("separation", 6)
    margin.add_child(column)
    var heading := HBoxContainer.new()
    column.add_child(heading)
    var title := _label("CHIẾN CÔNG · BẢNG VÀNG", 24, GOLD)
    title.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
    title.size_flags_horizontal = SIZE_EXPAND_FILL
    heading.add_child(title)
    refresh = Button.new()
    refresh.text = "↻ TẢI LẠI"
    refresh.custom_minimum_size.y = 44
    refresh.pressed.connect(_load_scores)
    heading.add_child(refresh)
    var back := Button.new()
    back.text = "‹ CHIẾN DỊCH"
    back.custom_minimum_size.y = 44
    back.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/north_map.tscn"))
    heading.add_child(back)
    countdown = _label("Mỗi đợt 4 ngày · Chốt lúc 00:00 giờ Việt Nam", 14, GOLD)
    column.add_child(countdown)
    summary = _label("Đang tải chiến công…", 17, GOLD)
    var own := PanelContainer.new()
    var own_style := StyleBoxFlat.new()
    own_style.bg_color = Color(0.08, 0.19, 0.18, 0.94)
    own_style.border_color = GOLD
    own_style.set_border_width_all(1)
    own_style.set_corner_radius_all(10)
    own_style.set_content_margin_all(10)
    own.add_theme_stylebox_override("panel", own_style)
    var own_row := HBoxContainer.new()
    own_row.add_theme_constant_override("separation", 12)
    own.add_child(own_row)
    summary.size_flags_horizontal = SIZE_EXPAND_FILL
    own_row.add_child(summary)
    var frontline := Button.new()
    frontline.text = "RA CHIẾN TUYẾN"
    frontline.custom_minimum_size = Vector2(160, 44)
    frontline.tooltip_text = "Về bản đồ để điều binh và ghi thêm chiến công"
    frontline.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/north_map.tscn"))
    own_row.add_child(frontline)
    column.add_child(own)
    tabs = TabContainer.new()
    tabs.size_flags_vertical = SIZE_EXPAND_FILL
    tabs.add_theme_font_size_override("font_size", 16)
    tabs.add_theme_constant_override("side_margin", 8)
    column.add_child(tabs)
    for caption in ["BẢNG TOP", "QUÀ TOP"]:
        var scroll := ScrollContainer.new()
        scroll.name = caption
        scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
        tabs.add_child(scroll)
        var list := VBoxContainer.new()
        list.size_flags_horizontal = SIZE_EXPAND_FILL
        list.add_theme_constant_override("separation", 8)
        scroll.add_child(list)
        if caption == "BẢNG TOP": rows = list
        else: prizes = list
func _row(parent: VBoxContainer, rank: String, caption: String, score: String, own := false) -> void:
    var panel := PanelContainer.new()
    var style := StyleBoxFlat.new()
    style.bg_color = Color("#203935") if own else Color("#142c31")
    style.border_color = GOLD if own else Color("#746448")
    style.set_border_width_all(1)
    style.set_corner_radius_all(10)
    style.set_content_margin_all(10)
    panel.add_theme_stylebox_override("panel", style)
    panel.size_flags_horizontal = SIZE_EXPAND_FILL
    parent.add_child(panel)
    var line := HBoxContainer.new()
    panel.add_child(line)
    var badge := _label(rank, 19, GOLD)
    badge.custom_minimum_size.x = 34
    line.add_child(badge)
    var name_label := _label(caption, 16)
    name_label.size_flags_horizontal = SIZE_EXPAND_FILL
    line.add_child(name_label)
    var amount := _label(score, 16, GOLD)
    amount.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
    amount.custom_minimum_size.x = 132 if score.contains("\n") else 76
    line.add_child(amount)

func _apply_reply(reply: Dictionary) -> void:
    data = reply.get("renown", {})
    _server_time = int(reply.get("serverTime", 0))
    _received_at = Time.get_ticks_msec()
    for list in [rows, prizes]:
        for child in list.get_children():
            list.remove_child(child)
            child.queue_free()
    var rank := "Chưa xếp hạng" if data.get("rank") == null else "Hạng #%d" % int(data.rank)
    summary.text = "%s · %d chiến công\nTích lũy: %d · %d người tham gia" % [rank, int(data.get("points", 0)), int(data.get("total", 0)), int(data.get("participants", 0))]
    for entry in data.get("entries", []):
        _row(rows, str(entry.rank), str(entry.name) + (" · Bạn" if bool(entry.get("self", false)) else ""), str(entry.points), bool(entry.get("self", false)))
    if rows.get_child_count() == 0:
        rows.add_child(_label("Chưa có chiến công trong đợt này.\nRa chiến tuyến để ghi tên trên bảng vàng!", 17))
    for prize in data.get("prizes", []):
        _row(prizes, "♛", "Top %d" % int(prize.from) if int(prize.from) == int(prize.to) else "Top %d–%d" % [int(prize.from), int(prize.to)], "%s Bạc\n%s kg lúa" % [prize.silver, prize.foodKg])
    prizes.add_child(_label("Hạ lính: 50 Bạc + 47 chiến công.\nHạ người chơi: 125 Bạc + 108 chiến công.", 13))
    prizes.add_child(_label("Tự động cộng vào ví và kho sau khi chốt đợt, kể cả khi bạn vắng mặt.\nChỉ xếp hạng người có chiến công. Bằng điểm: người đạt điểm sớm hơn đứng trước. Tổng chiến công được giữ lại qua các đợt.", 14))
    var last: Variant = data.get("lastReward")
    if last is Dictionary:
        prizes.add_child(_label("ĐỢT TRƯỚC · Hạng #%d\nĐã nhận %d Bạc + %d kg lúa" % [int(last.rank), int(last.silver), int(last.foodKg)], 16, GOLD))
    _process(0)
    _layout()

func _layout() -> void:
    if data.is_empty(): return
    var rank := "Chưa xếp hạng" if data.get("rank") == null else "Hạng #%d" % int(data.rank)
    var divider := " · " if size.y < 450 else "\n"
    summary.text = "%s · %d chiến công%sTích lũy: %d" % [rank, int(data.get("points", 0)), divider, int(data.get("total", 0))]
    if size.y >= 450: summary.text += " · %d người tham gia" % int(data.get("participants", 0))

func _process(_delta: float) -> void:
    if data.is_empty(): return
    var remaining := maxi(0, ceili((int(data.get("endsAt", 0)) - _server_time - Time.get_ticks_msec() + _received_at) / 1000.0))
    countdown.text = "CHỐT TOP · %d ngày %02d:%02d:%02d" % [remaining / 86400, remaining % 86400 / 3600, remaining % 3600 / 60, remaining % 60]
    if remaining == 0 and auto_refresh and not _busy and Time.get_ticks_msec() >= _reload_after:
        _reload_after = Time.get_ticks_msec() + 60000
        _load_scores.call_deferred()

func _input(event: InputEvent) -> void:
    var target: ScrollContainer
    var current := tabs.get_current_tab_control() as ScrollContainer
    if current and (event is InputEventScreenTouch or event is InputEventScreenDrag or event is InputEventMouse):
        if current.get_global_rect().has_point(event.position): target = current
    if _gesture.update(event, target): get_viewport().set_input_as_handled()

func _load_scores() -> void:
    if _busy: return
    _busy = true
    refresh.disabled = true
    var reply: Dictionary = await AuthManager.expedition_action({"action":"campaign_renown_view"})
    if not is_inside_tree(): return
    _busy = false
    refresh.disabled = false
    if reply.has("error"):
        summary.text = str(reply.error)
        return
    _apply_reply(reply)
