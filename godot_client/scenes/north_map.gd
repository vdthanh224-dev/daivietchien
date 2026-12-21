extends Control

const MapData = preload("res://scripts/resources/north_map_data.gd")
const MAP_SIZE := Vector2(2400, 2700)
const MIN_ZOOM := 0.12
const MAX_ZOOM := 2.4
const SEA := Color("#18313c")
const PROVINCE := Color("#777d7d")
const OUTLINE := Color("#c5c9c5")
const TRINH := Color("#287abf")
const NGUYEN := Color("#3aab69")

var provinces: Array = MapData.new().provinces
var selected_index := -1
var zoom := 1.0
var map_offset := Vector2.ZERO
var map_area: Control
var canvas: Control
var selection_layer: Control
var detail: PanelContainer
var province_name: Label
var owner_name: Label
var province_stats: Label
var action_button: Button
var assault_button: Button
var retreat_button: Button
var watch_button: Button
var defend_button: Button
var fire_markers: Dictionary = {}
var status_label: Label
var zoom_text: Label
var source_label: Label
var player_marker: Control
var faction_overlay: ColorRect
var faction_panel: PanelContainer
var faction_hint: Label
var retry_button: Button
var trinh_button: Button
var nguyen_button: Button
var campaign: Dictionary = {"provinces": {"Hà Nội": {"owner": "trinh"}, "TP. Hồ Chí Minh": {"owner": "nguyen"}}}
var _server_time_ms := 0
var _server_tick_ms := 0
var _campaign_busy := false
var auto_refresh := true
var _next_refresh_tick := 0
var _last_countdown := -1
var island_markers: Array[Control] = []
var _dragging := false
var _mouse_origin := Vector2.ZERO
var _touches := {}
var _pinch_distance := 0.0
var _tap_origin := Vector2.ZERO
var _tap_moved := false

func _ready() -> void:
    _build_ui()
    resized.connect(_layout)
    _layout()
    call_deferred("_fit_map")
    if auto_refresh:
        call_deferred("_refresh_campaign")
    set_process(auto_refresh)

func _build_ui() -> void:
    var background := ColorRect.new()
    background.color = SEA
    background.set_anchors_preset(PRESET_FULL_RECT)
    background.mouse_filter = MOUSE_FILTER_IGNORE
    add_child(background)

    map_area = Control.new()
    map_area.name = "MapArea"
    map_area.clip_contents = true
    map_area.mouse_filter = MOUSE_FILTER_STOP
    map_area.gui_input.connect(_on_map_input)
    add_child(map_area)
    canvas = Control.new()
    canvas.name = "ProvinceCanvas"
    canvas.size = MAP_SIZE
    canvas.mouse_filter = MOUSE_FILTER_IGNORE
    map_area.add_child(canvas)
    var texture := TextureRect.new()
    texture.texture = preload("res://assets/ui/vietnam_map.png")
    texture.size = MAP_SIZE
    texture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    texture.stretch_mode = TextureRect.STRETCH_SCALE
    texture.mouse_filter = MOUSE_FILTER_IGNORE
    canvas.add_child(texture)
    selection_layer = Control.new()
    selection_layer.name = "SelectionLayer"
    selection_layer.size = MAP_SIZE
    selection_layer.mouse_filter = MOUSE_FILTER_IGNORE
    selection_layer.draw.connect(_draw_map)
    canvas.add_child(selection_layer)
    player_marker = Control.new()
    player_marker.name = "PlayerMarker"
    player_marker.size = Vector2(44, 44)
    player_marker.mouse_filter = MOUSE_FILTER_IGNORE
    player_marker.visible = false
    player_marker.draw.connect(_draw_player_marker)
    map_area.add_child(player_marker)
    var portrait := TextureRect.new()
    portrait.name = "Portrait"
    portrait.position = Vector2(6, 6)
    portrait.size = Vector2(32, 32)
    portrait.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    portrait.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
    portrait.mouse_filter = MOUSE_FILTER_IGNORE
    var crop := Shader.new()
    crop.code = "shader_type canvas_item; void fragment() { if (distance(UV, vec2(0.5)) > 0.5) discard; }"
    var crop_material := ShaderMaterial.new()
    crop_material.shader = crop
    portrait.material = crop_material
    player_marker.add_child(portrait)
    var auth := get_node_or_null("/root/AuthManager")
    var heroes := get_node_or_null("/root/HeroDatabase")
    var hero_id: int = auth.current_profile_bg if auth and auth.current_profile_bg > 0 else 47
    var hero: Dictionary = heroes.get_hero(hero_id) if heroes else {}
    var avatar_path := str(hero.get("avatarPath", "res://assets/ui/ly_thuong_kiet.png"))
    portrait.texture = heroes.get_skin_texture(hero_id, heroes.get_equipped_skin_id(hero_id)) if heroes else null
    if not portrait.texture:
        portrait.texture = heroes.get_avatar_texture(avatar_path, hero_id) if heroes else load(avatar_path)
    if auth and auth.equipped_avatar_frame == "avatar_frame_bach_dang":
        var frame := TextureRect.new()
        frame.name = "EquippedFrame"
        frame.texture = preload("res://assets/ui/avatar_frame_bach_dang.png")
        frame.size = player_marker.size
        frame.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
        frame.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
        frame.mouse_filter = MOUSE_FILTER_IGNORE
        player_marker.add_child(frame)
    _add_island_marker("QUẦN ĐẢO HOÀNG SA", Vector2(1650, 1260))
    _add_island_marker("QUẦN ĐẢO TRƯỜNG SA", Vector2(1890, 2080))

    var header := PanelContainer.new()
    header.name = "MapHeader"
    header.add_theme_stylebox_override("panel", _panel_style())
    add_child(header)
    var bar := HBoxContainer.new()
    bar.name = "HeaderRow"
    bar.add_theme_constant_override("separation", 8)
    header.add_child(bar)
    var title := _label("CHIẾN DỊCH · TRỊNH NGUYỄN PHÂN TRANH", 19, Color("#f1d291"))
    title.name = "CampaignTitle"
    title.custom_minimum_size.x = 30
    title.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
    title.size_flags_horizontal = SIZE_EXPAND_FILL
    bar.add_child(title)
    var heroes_button := _button("TƯỚNG", "CampaignHeroes")
    heroes_button.pressed.connect(func():
        get_node("/root/NetworkClient").campaign_state = campaign
        get_node("/root/NetworkClient").campaign_role = "manage"
        get_tree().change_scene_to_file("res://scenes/campaign_hero_select.tscn"))
    bar.add_child(heroes_button)
    var back := _button("VỀ SẢNH", "ReturnHome")
    back.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/home.tscn"))
    bar.add_child(back)

    var tools := HFlowContainer.new()
    tools.name = "ZoomControls"
    tools.add_theme_constant_override("h_separation", 6)
    tools.add_theme_constant_override("v_separation", 6)
    tools.minimum_size_changed.connect(_layout)
    tools.resized.connect(_layout)
    add_child(tools)
    var minus := _button("−", "ZoomOut")
    minus.accessibility_name = "Thu nhỏ bản đồ"
    minus.pressed.connect(func(): _zoom_at(zoom / 1.25, map_area.size * 0.5))
    tools.add_child(minus)
    zoom_text = _label("100%", 13, Color("#f5e9d1"))
    zoom_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    zoom_text.custom_minimum_size.x = 54
    tools.add_child(zoom_text)
    var plus := _button("+", "ZoomIn")
    plus.accessibility_name = "Phóng to bản đồ"
    plus.pressed.connect(func(): _zoom_at(zoom * 1.25, map_area.size * 0.5))
    tools.add_child(plus)
    var fit := _button("TOÀN BẢN ĐỒ", "FitMap")
    fit.pressed.connect(_fit_map)
    tools.add_child(fit)
    var estate_button := _button("DINH THỰ", "CampaignEstate")
    estate_button.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/estate.tscn"))
    tools.add_child(estate_button)
    source_label = _label("Ranh giới: geoBoundaries gbOpen VNM ADM1 (2008)", 10, Color("#afc2c1"))
    source_label.mouse_filter = MOUSE_FILTER_IGNORE
    add_child(source_label)

    detail = PanelContainer.new()
    detail.name = "ProvinceDetail"
    detail.add_theme_stylebox_override("panel", _panel_style())
    add_child(detail)
    var detail_rows := VBoxContainer.new()
    detail_rows.add_theme_constant_override("separation", 2)
    detail.add_child(detail_rows)
    var headline := HBoxContainer.new()
    detail_rows.add_child(headline)
    province_name = _label("Chạm một tỉnh để xem", 16, Color("#f6e4bc"))
    province_name.size_flags_horizontal = SIZE_EXPAND_FILL
    province_name.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
    headline.add_child(province_name)
    owner_name = _label("", 14, Color("#afc2c1"))
    headline.add_child(owner_name)
    province_stats = _label("", 13, Color("#dfebe6"))
    province_stats.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    detail_rows.add_child(province_stats)
    var action_row := HBoxContainer.new()
    detail_rows.add_child(action_row)
    status_label = _label("Đang tải chiến dịch...", 12, Color("#afc2c1"))
    status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    status_label.size_flags_horizontal = SIZE_EXPAND_FILL
    action_row.add_child(status_label)
    action_button = _button("", "ProvinceAction")
    action_button.visible = false
    action_button.pressed.connect(_submit_move)
    action_row.add_child(action_button)
    assault_button = _button("CHỌN TƯỚNG GIAO CHIẾN", "AssaultButton")
    assault_button.visible = false
    assault_button.pressed.connect(_open_assault)
    detail_rows.add_child(assault_button)
    watch_button = _button("XEM CHIẾN ĐẤU", "WatchBattle")
    watch_button.hide()
    watch_button.pressed.connect(_watch_battle)
    detail_rows.add_child(watch_button)
    defend_button = _button("CHỌN TƯỚNG PHÒNG THỦ", "DefendProvince")
    defend_button.hide()
    defend_button.pressed.connect(func():
        get_node("/root/NetworkClient").campaign_role = "defend"
        get_node("/root/NetworkClient").campaign_state = campaign
        get_tree().change_scene_to_file("res://scenes/campaign_hero_select.tscn"))
    detail_rows.add_child(defend_button)
    retreat_button = _button("RÚT QUÂN", "RetreatButton")
    retreat_button.visible = false
    retreat_button.pressed.connect(_retreat)
    detail_rows.add_child(retreat_button)

    faction_overlay = ColorRect.new()
    faction_overlay.name = "FactionOverlay"
    faction_overlay.color = Color(0.02, 0.06, 0.09, 0.75)
    faction_overlay.set_anchors_preset(PRESET_FULL_RECT)
    faction_overlay.mouse_filter = MOUSE_FILTER_STOP
    faction_overlay.hide()
    add_child(faction_overlay)
    var center_box := CenterContainer.new()
    center_box.set_anchors_preset(PRESET_FULL_RECT)
    faction_overlay.add_child(center_box)
    faction_panel = PanelContainer.new()
    faction_panel.name = "FactionPanel"
    faction_panel.custom_minimum_size = Vector2(460, 210)
    faction_panel.add_theme_stylebox_override("panel", _panel_style())
    center_box.add_child(faction_panel)
    var choices := VBoxContainer.new()
    choices.name = "Choices"
    choices.add_theme_constant_override("separation", 12)
    faction_panel.add_child(choices)
    choices.add_child(_label("TRỊNH NGUYỄN PHÂN TRANH", 20, Color("#f1d291")))
    var intro := _label("Đây là Bản đồ Trịnh Nguyễn phân tranh. Chọn phe để bắt đầu tại Hà Nội hoặc TP. Hồ Chí Minh.", 15, Color("#f5e9d1"))
    intro.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    choices.add_child(intro)
    faction_hint = _label("Đang tải chiến dịch...", 14, Color("#f1d291"))
    faction_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    choices.add_child(faction_hint)
    var choice_buttons := HBoxContainer.new()
    choices.add_child(choice_buttons)
    trinh_button = _button("VÀO PHE TRỊNH", "JoinTrinh")
    trinh_button.pressed.connect(func(): _join_side("trinh"))
    choice_buttons.add_child(trinh_button)
    nguyen_button = _button("VÀO PHE NGUYỄN", "JoinNguyen")
    nguyen_button.pressed.connect(func(): _join_side("nguyen"))
    choice_buttons.add_child(nguyen_button)
    retry_button = _button("TẢI LẠI", "RetryCampaign")
    retry_button.pressed.connect(_refresh_campaign)
    get_node("ZoomControls").add_child(retry_button)
    var leave_button := _button("VỀ SẢNH", "LeaveCampaign")
    leave_button.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/home.tscn"))
    choices.add_child(leave_button)
    trinh_button.disabled = true
    nguyen_button.disabled = true
    retry_button.visible = false

func _draw_map() -> void:
    var states: Dictionary = campaign.get("provinces", {})
    for province in provinces:
        var side := str(states.get(province["name"], {}).get("owner", ""))
        if side.is_empty():
            continue
        var tint := TRINH if side == "trinh" else NGUYEN
        tint.a = 0.87
        for polygon in province["polygons"]:
            if polygon.size() >= 3:
                selection_layer.draw_colored_polygon(polygon, tint)
                var colored_border: PackedVector2Array = polygon.duplicate()
                colored_border.append(polygon[0])
                selection_layer.draw_polyline(colored_border, OUTLINE, 2.0, true)
    if selected_index == -1:
        return
    for polygon in provinces[selected_index]["polygons"]:
        if polygon.size() < 3:
            continue
        var border: PackedVector2Array = polygon.duplicate()
        border.append(polygon[0])
        selection_layer.draw_polyline(border, Color("#f6d18b"), 4.0, true)

func _layout() -> void:
    if not map_area:
        return
    map_area.position = Vector2.ZERO
    map_area.size = size
    var header: PanelContainer = get_node("MapHeader")
    header.position = Vector2(12, 8)
    header.size = Vector2(maxf(0, size.x - 24), 52)
    var title: Label = get_node("MapHeader/HeaderRow/CampaignTitle")
    title.text = "CHIẾN DỊCH" if size.x < 620 else "CHIẾN DỊCH · TRỊNH NGUYỄN PHÂN TRANH"
    title.add_theme_font_size_override("font_size", 14 if size.x < 620 else 19)
    var tools: HFlowContainer = get_node("ZoomControls")
    tools.get_node("FitMap").text = "TOÀN BẢN ĐỒ" if size.x >= 620 else "TOÀN BỘ"
    tools.position = Vector2(20, 74)
    tools.size.x = maxf(0, size.x - 40)
    source_label.position = Vector2(20, tools.position.y + tools.size.y + 5)
    source_label.size.x = maxf(0, size.x - 40)
    var detail_width := minf(430, maxf(0, size.x - 24))
    var detail_top := maxf(144, source_label.position.y + 25) if size.x < 760 else 72.0
    detail.offset_left = size.x - 12 - detail_width
    detail.offset_top = detail_top
    detail.offset_right = size.x - 12
    detail.offset_bottom = detail_top + 116
    faction_panel.custom_minimum_size.x = minf(460, maxf(0, size.x - 24))
    _apply_transform()

func _fit_map() -> void:
    if not map_area or map_area.size.x <= 0:
        return
    zoom = minf(map_area.size.x / MAP_SIZE.x, (map_area.size.y - 72) / MAP_SIZE.y) * 0.94
    zoom = maxf(MIN_ZOOM, zoom)
    map_offset = Vector2((map_area.size.x - MAP_SIZE.x * zoom) * 0.5, (map_area.size.y + 64 - MAP_SIZE.y * zoom) * 0.5)
    _apply_transform()

func _zoom_at(value: float, point: Vector2) -> void:
    var new_zoom := clampf(value, MIN_ZOOM, MAX_ZOOM)
    if is_equal_approx(new_zoom, zoom):
        return
    map_offset = point - (point - map_offset) * (new_zoom / zoom)
    zoom = new_zoom
    _apply_transform()

func _apply_transform() -> void:
    if not canvas:
        return
    var scaled := MAP_SIZE * zoom
    if scaled.x <= map_area.size.x:
        map_offset.x = (map_area.size.x - scaled.x) * 0.5
    else:
        map_offset.x = clampf(map_offset.x, map_area.size.x - scaled.x, 0)
    if scaled.y <= map_area.size.y - 72:
        map_offset.y = (map_area.size.y + 64 - scaled.y) * 0.5
    else:
        map_offset.y = clampf(map_offset.y, map_area.size.y - scaled.y, 0)
    canvas.position = map_offset
    canvas.scale = Vector2.ONE * zoom
    _place_marker()
    _place_fires()
    for marker in island_markers:
        marker.position = map_offset + marker.get_meta("map_position") * zoom - marker.size * 0.5
    if zoom_text:
        zoom_text.text = "%d%%" % roundi(zoom * 100)

func _on_map_input(event: InputEvent) -> void:
    if event.device == InputEvent.DEVICE_ID_EMULATION:
        return
    if event is InputEventMouseButton:
        if event.button_index == MOUSE_BUTTON_WHEEL_UP and event.pressed:
            _zoom_at(zoom * 1.15, event.position)
            accept_event()
        elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN and event.pressed:
            _zoom_at(zoom / 1.15, event.position)
            accept_event()
        elif event.button_index == MOUSE_BUTTON_LEFT:
            if event.pressed:
                _dragging = true
                _mouse_origin = event.position
                _tap_origin = event.position
                _tap_moved = false
            else:
                if _dragging and not _tap_moved:
                    _select_at(event.position)
                _dragging = false
    elif event is InputEventMouseMotion and _dragging:
        if event.position.distance_to(_tap_origin) > 8:
            _tap_moved = true
        map_offset += event.position - _mouse_origin
        _mouse_origin = event.position
        _apply_transform()
    elif event is InputEventScreenTouch:
        if event.pressed:
            _touches[event.index] = event.position
            if _touches.size() == 1:
                _tap_origin = event.position
                _tap_moved = false
            else:
                _tap_moved = true
                _pinch_distance = _touch_distance()
        else:
            if _touches.size() == 1 and not _tap_moved:
                _select_at(event.position)
            _touches.erase(event.index)
            _pinch_distance = _touch_distance() if _touches.size() == 2 else 0.0
    elif event is InputEventScreenDrag and _touches.has(event.index):
        var old: Vector2 = _touches[event.index]
        _touches[event.index] = event.position
        if _touches.size() == 1:
            if event.position.distance_to(_tap_origin) > 8:
                _tap_moved = true
            map_offset += event.position - old
            _apply_transform()
        elif _touches.size() == 2:
            _tap_moved = true
            var distance := _touch_distance()
            var values := _touches.values()
            var center: Vector2 = (values[0] + values[1]) * 0.5
            if _pinch_distance > 0:
                _zoom_at(zoom * distance / _pinch_distance, center)
            _pinch_distance = distance
    elif event is InputEventMagnifyGesture:
        _zoom_at(zoom * event.factor, event.position)

func _touch_distance() -> float:
    if _touches.size() != 2:
        return 0.0
    var values := _touches.values()
    return values[0].distance_to(values[1])

func _select_at(screen_point: Vector2) -> void:
    var point := (screen_point - map_offset) / zoom
    selected_index = -1
    for index in range(provinces.size() - 1, -1, -1):
        for polygon in provinces[index]["polygons"]:
            if Geometry2D.is_point_in_polygon(point, polygon):
                selected_index = index
                break
        if selected_index != -1:
            break
    _update_detail()
    selection_layer.queue_redraw()

func _add_island_marker(title: String, point: Vector2) -> void:
    var marker := Control.new()
    marker.name = "HoangSa" if title.contains("HOÀNG SA") else "TruongSa"
    marker.set_meta("map_position", point)
    marker.mouse_filter = MOUSE_FILTER_IGNORE
    marker.size = Vector2(52, 44)
    marker.draw.connect(func():
        marker.draw_arc(Vector2(26, 22), 20, 0, TAU, 32, Color("#e3cf9c", 0.75), 1.4)
        for isle in [Vector2(15, 17), Vector2(28, 13), Vector2(38, 23), Vector2(21, 31), Vector2(33, 33)]:
            marker.draw_circle(isle, 2.8, Color("#e3cf9c"))
    )
    map_area.add_child(marker)
    var caption := _label(title, 12, Color("#e5ece6"))
    caption.name = "Caption"
    caption.position = Vector2(53, 12)
    caption.mouse_filter = MOUSE_FILTER_IGNORE
    marker.add_child(caption)
    island_markers.append(marker)

func _draw_player_marker() -> void:
    var center := player_marker.size * 0.5
    var side := str(campaign.get("player", {}).get("side", ""))
    player_marker.draw_circle(center, 22, Color("#121d26"))
    player_marker.draw_arc(center, 21, 0, TAU, 32, TRINH if side == "trinh" else NGUYEN, 3)

func _campaign_now() -> int:
    return _server_time_ms + Time.get_ticks_msec() - _server_tick_ms

func _province_center(name: String) -> Vector2:
    for province in provinces:
        if province["name"] == name:
            return province["center"]
    return Vector2.ZERO

func _player_map_position() -> Vector2:
    var player: Dictionary = campaign.get("player", {})
    var current := str(player.get("province", ""))
    var position := _province_center(current)
    var trip: Variant = player.get("travel")
    if trip is Dictionary:
        var origin := _province_center(str(trip.get("origin", current)))
        var destination := _province_center(str(trip.get("target", current)))
        var duration := maxf(1.0, float(trip.get("arriveAt", 0)) - float(trip.get("departAt", 0)))
        var progress := clampf((float(_campaign_now()) - float(trip.get("departAt", 0))) / duration, 0.0, 1.0)
        position = origin.lerp(destination, progress)
    return position

func _place_marker() -> void:
    if not is_instance_valid(player_marker):
        return
    var player: Dictionary = campaign.get("player", {})
    player_marker.visible = not str(player.get("side", "")).is_empty()
    if player_marker.visible:
        player_marker.position = map_offset + _player_map_position() * zoom - player_marker.size * 0.5

func _process(_delta: float) -> void:
    _place_marker()
    var trip: Variant = campaign.get("player", {}).get("travel")
    if trip is Dictionary:
        var remaining := maxi(0, ceili((int(trip.get("arriveAt", 0)) - _campaign_now()) / 1000.0))
        if remaining != _last_countdown:
            _last_countdown = remaining
            _update_detail()
        if remaining == 0 and Time.get_ticks_msec() >= _next_refresh_tick and not _campaign_busy:
            _next_refresh_tick = Time.get_ticks_msec() + 10000
            _refresh_campaign()
    elif Time.get_ticks_msec() >= _next_refresh_tick and not _campaign_busy:
        _next_refresh_tick = Time.get_ticks_msec() + 60000
        _refresh_campaign()

func _refresh_campaign() -> void:
    if _campaign_busy:
        return
    _campaign_busy = true
    var result: Dictionary = await get_node("/root/AuthManager").expedition_action({"action": "campaign_view"})
    if not is_inside_tree():
        return
    _campaign_busy = false
    _next_refresh_tick = Time.get_ticks_msec() + 60000
    if result.has("error"):
        status_label.text = str(result.error)
        retry_button.show()
        return
    _apply_campaign(result)

func _apply_campaign(result: Dictionary) -> void:
    var just_arrived := campaign.get("player", {}).get("travel") is Dictionary and result.get("player", {}).get("assault") is Dictionary
    campaign = result
    NetworkClient.campaign_state = result
    _server_time_ms = int(result.get("serverTime", 0))
    _server_tick_ms = Time.get_ticks_msec()
    var player: Dictionary = result.get("player", {})
    var side := str(player.get("side", ""))
    faction_overlay.visible = side.is_empty()
    trinh_button.disabled = not side.is_empty()
    nguyen_button.disabled = not side.is_empty()
    retry_button.visible = false
    var sides: Dictionary = result.get("sides", {})
    var trinh := int(sides.get("trinh", 0))
    var nguyen := int(sides.get("nguyen", 0))
    faction_hint.text = "Phe Trịnh: %d người · Phe Nguyễn: %d người" % [trinh, nguyen]
    if trinh != nguyen:
        faction_hint.text += " | Vào phe %s thưởng 3.000 Bạc." % ("Trịnh" if trinh < nguyen else "Nguyễn")
    _update_fire_markers()
    _update_detail()
    _place_marker()
    selection_layer.queue_redraw()
    if just_arrived:
        _open_assault()

func _join_side(side: String) -> void:
    if _campaign_busy:
        return
    _campaign_busy = true
    faction_hint.text = "Đang gia nhập phe..."
    var result: Dictionary = await get_node("/root/AuthManager").expedition_action({"action": "campaign_join", "side": side})
    _campaign_busy = false
    if result.has("error"):
        faction_hint.text = str(result.error)
        retry_button.visible = true
        return
    _apply_campaign(result)
    if int(result.get("bonus", 0)) > 0:
        status_label.text = "Đã nhận 3.000 Bạc thưởng chọn phe ít người."

func _update_detail() -> void:
    detail.visible = selected_index != -1 or campaign.get("player", {}).get("assault") is Dictionary
    var player: Dictionary = campaign.get("player", {})
    var trip: Variant = player.get("travel")
    var assault: Variant = player.get("assault")
    watch_button.hide()
    defend_button.hide()
    assault_button.visible = assault is Dictionary or player.get("defeat") is Dictionary or not str(player.get("queueProvince", "")).is_empty()
    detail.visible = detail.visible or assault_button.visible
    assault_button.text = "CHỌN TƯỚNG" if player.get("defeat") is Dictionary else "VÀO GIAO CHIẾN"
    retreat_button.visible = assault_button.visible
    if trip is Dictionary:
        status_label.text = "Đang hành quân đến %s · còn %s" % [str(trip.get("target", "")), _format_time(maxi(0, ceili((int(trip.get("arriveAt", 0)) - _campaign_now()) / 1000.0)))]
    else:
        status_label.text = "Vị trí: %s" % str(player.get("province", "Chưa chọn phe"))
    if selected_index == -1:
        province_name.text = "Chạm một tỉnh để xem"
        owner_name.text = ""
        province_stats.text = ""
        action_button.visible = false
        if assault is Dictionary:
            status_label.text = "Đang chiếm đóng %s" % str(assault.get("target", ""))
            if player.get("battle") is Dictionary:
                status_label.text += " · lính #%d" % int(player.battle.get("soldierNumber", 0))
        return
    var name := str(provinces[selected_index]["name"])
    var states: Dictionary = campaign.get("provinces", {})
    var state: Dictionary = states.get(name, {})
    var owner := str(state.get("owner", ""))
    province_name.text = name
    owner_name.text = "Đất Trịnh" if owner == "trinh" else ("Đất Nguyễn" if owner == "nguyen" else "Đất chưa thuộc phe nào")
    owner_name.add_theme_color_override("font_color", TRINH if owner == "trinh" else (NGUYEN if owner == "nguyen" else Color("#b5c0bf")))
    province_stats.text = "Lính đóng quân: %d · Người chơi đóng quân: %d" % [int(state.get("soldiers", 0)), int(state.get("players", 0))]
    var side := str(player.get("side", ""))
    watch_button.visible = bool(state.get("burning", false))
    if str(player.get("queueProvince", "")) == name:
        status_label.text += " · Đã xếp hàng giao chiến"
    defend_button.visible = not side.is_empty() and owner == side and name == str(player.get("province", "")) and not (trip is Dictionary) and not (assault is Dictionary) and str(player.get("queueProvince", "")).is_empty()
    action_button.visible = false
    if side.is_empty() or trip is Dictionary or assault is Dictionary or name == str(player.get("province", "")):
        return
    if owner == side:
        action_button.text = "ĐIỀU BINH"
        action_button.visible = true
    else:
        if _can_attack(name, side, states):
            var seconds := maxi(1, ceili(_province_center(str(player.get("province", ""))).distance_to(_province_center(name)) / 2.0))
            action_button.text = "CHIẾM ĐÓNG (%s)" % _format_time(seconds)
            action_button.visible = true

func _can_attack(target: String, side: String, states: Dictionary) -> bool:
    for neighbor in states.get(target, {}).get("neighbors", []):
        if states.get(neighbor, {}).get("owner", "") == side:
            return true
        for next in states.get(neighbor, {}).get("neighbors", []):
            if states.get(next, {}).get("owner", "") == side:
                return true
    return false

func _update_fire_markers() -> void:
    for marker in fire_markers.values():
        marker.queue_free()
    fire_markers.clear()
    for province in provinces:
        var province_id := str(province.name)
        if not bool(campaign.get("provinces", {}).get(province_id, {}).get("burning", false)):
            continue
        var marker := Button.new()
        marker.text = "🔥"
        marker.tooltip_text = province_id + " · Xem chiến đấu"
        marker.size = Vector2(36, 36)
        marker.add_theme_font_size_override("font_size", 22)
        marker.add_theme_stylebox_override("normal", StyleBoxEmpty.new())
        marker.pressed.connect(func(): _watch_province(province_id))
        map_area.add_child(marker)
        fire_markers[province_id] = marker
    _place_fires()

func _place_fires() -> void:
    for province_id in fire_markers:
        var marker: Button = fire_markers[province_id]
        marker.position = map_offset + _province_center(province_id) * zoom - Vector2(18, 36)

func _watch_battle() -> void:
    if selected_index >= 0:
        _watch_province(str(provinces[selected_index].name))

func _watch_province(province_id: String) -> void:
    if _campaign_busy:
        return
    _campaign_busy = true
    var reply: Dictionary = await AuthManager.expedition_action({"action":"campaign_watch", "province":province_id})
    _campaign_busy = false
    if not is_inside_tree():
        return
    if reply.has("error") or not (reply.get("battleState") is Dictionary):
        status_label.text = str(reply.get("error", "Trận chiến vừa kết thúc."))
        _refresh_campaign()
        return
    var net := get_node("/root/NetworkClient")
    net.campaign_mode = true
    net.apply_campaign_reply(reply, true)
    get_tree().change_scene_to_file("res://scenes/battle_2v2.tscn")

func _open_assault() -> void:
    var player: Dictionary = campaign.get("player", {})
    if not (player.get("assault") is Dictionary or player.get("defeat") is Dictionary or not str(player.get("queueProvince", "")).is_empty()):
        return
    get_node("/root/NetworkClient").campaign_state = campaign
    get_node("/root/NetworkClient").campaign_mode = false
    get_node("/root/NetworkClient").campaign_role = str(player.get("defeat", {}).get("role", "attack")) if player.get("defeat") is Dictionary else "attack"
    get_tree().change_scene_to_file("res://scenes/campaign_hero_select.tscn")

func _retreat() -> void:
    if _campaign_busy:
        return
    _campaign_busy = true
    var result: Dictionary = await AuthManager.expedition_action({"action": "campaign_retreat"})
    _campaign_busy = false
    if result.has("error"):
        status_label.text = str(result.error)
        return
    _apply_campaign(result)

func _format_time(seconds: int) -> String:
    return "%02d:%02d" % [seconds / 60, seconds % 60]

func _submit_move() -> void:
    if _campaign_busy or selected_index == -1:
        return
    _campaign_busy = true
    action_button.disabled = true
    var target := str(provinces[selected_index]["name"])
    var result: Dictionary = await get_node("/root/AuthManager").expedition_action({"action": "campaign_move", "target": target})
    _campaign_busy = false
    action_button.disabled = false
    if result.has("error"):
        status_label.text = str(result.error)
        return
    _apply_campaign(result)

func _label(value: String, font_size: int, color: Color) -> Label:
    var label := Label.new()
    label.text = value
    label.add_theme_font_size_override("font_size", font_size)
    label.add_theme_color_override("font_color", color)
    return label

func _button(value: String, node_name: String) -> Button:
    var button := Button.new()
    button.name = node_name
    button.text = value
    button.custom_minimum_size = Vector2(42, 40)
    button.add_theme_font_size_override("font_size", 14)
    button.add_theme_color_override("font_color", Color("#f7ebd1"))
    button.add_theme_stylebox_override("normal", _panel_style())
    return button

func _panel_style() -> StyleBoxFlat:
    var style := StyleBoxFlat.new()
    style.bg_color = Color("#1b3037")
    style.border_color = Color("#a68855")
    style.set_border_width_all(1)
    style.set_corner_radius_all(6)
    style.set_content_margin_all(7)
    return style
