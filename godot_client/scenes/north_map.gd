extends Control

const MapData = preload("res://scripts/resources/north_map_data.gd")
const MAP_SIZE := Vector2(2400, 2700)
const MIN_ZOOM := 0.06
const LOCAL_ZOOM := 0.55
const MAX_ZOOM := 2.4
const SEA := Color("#18313c")
const PROVINCE := Color("#777d7d")
const OUTLINE := Color("#c5c9c5")
const TRINH := Color("#287abf")
const NGUYEN := Color("#3aab69")
const GOLD := Color("#e3c17d")

var provinces: Array = MapData.new().provinces
var selected_index := -1
var zoom := 1.0
var map_offset := Vector2.ZERO
var map_area: Control
var canvas: Control
var selection_layer: Control
var detail: PanelContainer
var detail_rows: VBoxContainer
var detail_scroll: ScrollContainer
var detail_footer: VBoxContainer
var pinned_action: Button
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
var campaign_summary: Label
var campaign_queue_button: Button
var campaign_status: Label
var overview_button: Button
var map_tools_toggle: Button
var map_tools_expanded := false
var overview: PanelContainer
var trinh_summary: Label
var nguyen_summary: Label
var journey: Label
var hot_spots: VBoxContainer
var campaign_hint: Label
var capital_labels: Array[Label] = []
var player_marker: Control
var faction_overlay: ColorRect
var faction_panel: PanelContainer
var faction_hint: Label
var retry_button: Button
var trinh_button: Button
var nguyen_button: Button
var faction_confirm: Button
var faction_choice := ""
var action_confirm: ColorRect
var action_panel: PanelContainer
var action_title: Label
var action_route: Label
var action_cost: Label
var action_warning: Label
var action_confirm_button: Button
var action_cancel_button: Button
var confirmed_province := -1
var gift_overlay: ColorRect
var gift_panel: PanelContainer
var gift_claim: Button
var gift_status: Label
var campaign: Dictionary = {"provinces": {"Hà Nội": {"owner": "trinh"}, "TP. Hồ Chí Minh": {"owner": "nguyen"}}}
var _server_time_ms := 0
var _server_tick_ms := 0
var _campaign_busy := false
var _following_queue := false
var _next_queue_poll := 0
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
var _detail_gesture := preload("res://scripts/ui/scroll_gesture.gd").new()

func _ready() -> void:
    if AuthManager.current_level < 8:
        set_process(false)
        get_tree().change_scene_to_file.call_deferred("res://scenes/home.tscn")
        return
    theme = Theme.new()
    theme.default_font = preload("res://resources/themes/app_font.tres")
    _build_ui()
    resized.connect(_layout)
    _following_queue = NetworkClient.campaign_queue_minimized and NetworkClient.campaign_mode
    if _following_queue:
        _apply_campaign(NetworkClient.campaign_state)
        _next_refresh_tick = Time.get_ticks_msec() + 60000
    _layout()
    call_deferred("_fit_map")
    if auto_refresh and not _following_queue:
        call_deferred("_refresh_campaign")
    set_process(auto_refresh)

func _build_ui() -> void:
    var background := TextureRect.new()
    background.texture = preload("res://assets/ui/campaign_sea.svg")
    background.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    background.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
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
    for capital in ["Hà Nội", "TP. Hồ Chí Minh"]:
        var label := _label(capital, 13, GOLD)
        label.add_theme_color_override("font_outline_color", Color("#10282d"))
        label.add_theme_constant_override("outline_size", 5)
        label.mouse_filter = MOUSE_FILTER_IGNORE
        map_area.add_child(label)
        capital_labels.append(label)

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
    title.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
    title.custom_minimum_size.x = 30
    title.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
    title.size_flags_horizontal = SIZE_EXPAND_FILL
    bar.add_child(title)
    campaign_summary = _label("Đang tải hồ sơ Chiến Dịch…", 14, Color("#dfebe6"))
    campaign_summary.name = "CampaignSummary"
    campaign_summary.size_flags_horizontal = SIZE_EXPAND_FILL
    campaign_summary.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
    campaign_summary.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
    bar.add_child(campaign_summary)
    campaign_queue_button = _button("", "CampaignQueueButton")
    campaign_queue_button.mouse_default_cursor_shape = CURSOR_POINTING_HAND
    campaign_queue_button.pressed.connect(_show_campaign_queue)
    _accent(campaign_queue_button, GOLD)
    var queue_hover := campaign_queue_button.get_theme_stylebox("normal").duplicate() as StyleBoxFlat
    queue_hover.bg_color = GOLD.lightened(0.15)
    campaign_queue_button.add_theme_stylebox_override("hover", queue_hover)
    campaign_queue_button.add_theme_color_override("font_hover_color", Color("#172b2b"))
    campaign_queue_button.hide()
    bar.add_child(campaign_queue_button)
    var navigation := HFlowContainer.new()
    navigation.name = "CampaignNavigation"
    navigation.add_theme_constant_override("h_separation", 6)
    navigation.add_theme_constant_override("v_separation", 4)
    navigation.minimum_size_changed.connect(_layout.call_deferred)
    add_child(navigation)
    overview_button = _button("THẾ CỤC", "CampaignOverviewToggle")
    overview_button.toggle_mode = true
    overview_button.toggled.connect(func(_pressed: bool): _layout())
    navigation.add_child(overview_button)
    var heroes_button := _button("TƯỚNG", "CampaignHeroes")
    heroes_button.pressed.connect(func():
        get_node("/root/NetworkClient").campaign_state = campaign
        get_node("/root/NetworkClient").campaign_role = "manage"
        get_tree().change_scene_to_file("res://scenes/campaign_hero_select.tscn"))
    navigation.add_child(heroes_button)
    var back := _button("VỀ SẢNH", "ReturnHome")
    back.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/home.tscn"))
    navigation.add_child(back)
    map_tools_toggle = _button("CÔNG CỤ BẢN ĐỒ", "MapToolsToggle")
    map_tools_toggle.toggle_mode = true
    map_tools_toggle.accessibility_name = "Mở công cụ phóng to và định vị bản đồ"
    map_tools_toggle.toggled.connect(func(pressed: bool):
        map_tools_expanded = pressed
        _layout())
    navigation.add_child(map_tools_toggle)

    var tools := HFlowContainer.new()
    tools.name = "ZoomControls"
    tools.add_theme_constant_override("h_separation", 6)
    tools.add_theme_constant_override("v_separation", 6)
    tools.minimum_size_changed.connect(_layout.call_deferred)
    add_child(tools)
    var locate := _button("VỊ TRÍ CỦA TÔI", "LocatePlayer")
    locate.pressed.connect(_locate_player)
    tools.add_child(locate)
    var fit := _button("TOÀN BẢN ĐỒ", "FitMap")
    fit.pressed.connect(_fit_map)
    tools.add_child(fit)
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
    var estate_button := _button("DINH THỰ", "CampaignEstate")
    estate_button.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/estate.tscn"))
    estate_button.icon = preload("res://assets/ui/estate_villa.svg")
    estate_button.expand_icon = true
    estate_button.add_theme_constant_override("icon_max_width", 36)
    navigation.add_child(estate_button)
    var renown_button := _button("CHIẾN CÔNG", "CampaignRenown")
    renown_button.icon = preload("res://assets/ui/icons/icon_event.svg")
    renown_button.expand_icon = true
    renown_button.add_theme_constant_override("icon_max_width", 24)
    renown_button.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/campaign_renown.tscn"))
    navigation.add_child(renown_button)
    navigation.move_child(back, -1)
    campaign_status = _label("Đang tải chiến dịch…", 14, Color("#f2d9aa"))
    campaign_status.mouse_filter = MOUSE_FILTER_IGNORE
    campaign_status.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
    campaign_status.hide()
    add_child(campaign_status)
    source_label = _label("Ranh giới: geoBoundaries gbOpen VNM ADM1 (2008)", 10, Color("#afc2c1"))
    source_label.mouse_filter = MOUSE_FILTER_IGNORE
    add_child(source_label)

    overview = PanelContainer.new()
    overview.name = "CampaignOverview"
    overview.add_theme_stylebox_override("panel", _panel_style())
    add_child(overview)
    var overview_scroll := ScrollContainer.new()
    overview_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    overview.add_child(overview_scroll)
    var summary := VBoxContainer.new()
    summary.size_flags_horizontal = SIZE_EXPAND_FILL
    summary.add_theme_constant_override("separation", 12)
    overview_scroll.add_child(summary)
    var summary_title := _label("THẾ CỤC THIÊN HẠ", 18, GOLD)
    summary_title.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
    summary.add_child(summary_title)
    for side in ["trinh", "nguyen"]:
        var side_card := PanelContainer.new()
        var side_style := _panel_style()
        side_style.border_color = TRINH if side == "trinh" else NGUYEN
        side_style.bg_color = Color("#183c4d") if side == "trinh" else Color("#173e34")
        side_card.add_theme_stylebox_override("panel", side_style)
        summary.add_child(side_card)
        var label := _label("", 15, Color("#e6eee0"))
        side_card.add_child(label)
        if side == "trinh": trinh_summary = label
        else: nguyen_summary = label
    journey = _label("Đang tải vị trí…", 14, GOLD)
    journey.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    summary.add_child(journey)
    summary.add_child(HSeparator.new())
    summary.add_child(_label("ĐIỂM NÓNG GIAO TRANH", 13, GOLD))
    hot_spots = VBoxContainer.new()
    hot_spots.add_theme_constant_override("separation", 6)
    summary.add_child(hot_spots)
    campaign_hint = _label("Chọn một tỉnh để điều binh hoặc chiếm đóng.\nXây Dinh Thự để tiếp tế lương thảo.", 13, Color("#b6c8c3"))
    campaign_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    summary.add_child(campaign_hint)

    detail = PanelContainer.new()
    detail.name = "ProvinceDetail"
    detail.custom_minimum_size.y = 116
    detail.add_theme_stylebox_override("panel", _panel_style())
    add_child(detail)
    var detail_stack := VBoxContainer.new()
    detail_stack.add_theme_constant_override("separation", 4)
    detail.add_child(detail_stack)
    detail_scroll = ScrollContainer.new()
    detail_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    detail_scroll.size_flags_vertical = SIZE_EXPAND_FILL
    detail_stack.add_child(detail_scroll)
    detail_rows = VBoxContainer.new()
    detail_rows.size_flags_horizontal = SIZE_EXPAND_FILL
    detail_rows.add_theme_constant_override("separation", 7)
    detail_scroll.add_child(detail_rows)
    detail_rows.minimum_size_changed.connect(_layout.call_deferred)
    var title_row := HBoxContainer.new()
    detail_stack.add_child(title_row)
    detail_stack.move_child(title_row, 0)
    province_name = _label("Chạm một tỉnh để xem", 21, Color("#f6e4bc"))
    province_name.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
    province_name.size_flags_horizontal = SIZE_EXPAND_FILL
    province_name.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
    title_row.add_child(province_name)
    var close := _button("×", "CloseProvince")
    close.custom_minimum_size = Vector2(36, 36)
    close.accessibility_name = "Đóng thông tin tỉnh"
    close.pressed.connect(func():
        selected_index = -1
        detail.hide()
        selection_layer.queue_redraw()
        _layout())
    title_row.add_child(close)
    owner_name = _label("", 14, Color("#afc2c1"))
    detail_rows.add_child(owner_name)
    province_stats = _label("", 13, Color("#dfebe6"))
    province_stats.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    detail_rows.add_child(province_stats)
    var action_row := VBoxContainer.new()
    detail_rows.add_child(action_row)
    status_label = _label("Đang tải chiến dịch...", 12, Color("#afc2c1"))
    status_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    status_label.size_flags_horizontal = SIZE_EXPAND_FILL
    action_row.add_child(status_label)
    action_button = _button("", "ProvinceAction")
    action_button.visible = false
    action_button.pressed.connect(_confirm_move)
    action_row.add_child(action_button)
    _accent(action_button, GOLD)
    assault_button = _button("CHỌN TƯỚNG GIAO CHIẾN", "AssaultButton")
    assault_button.visible = false
    assault_button.pressed.connect(_open_assault)
    detail_rows.add_child(assault_button)
    _accent(assault_button, GOLD)
    watch_button = _button("XEM CHIẾN ĐẤU", "WatchBattle")
    watch_button.hide()
    watch_button.pressed.connect(_watch_battle)
    detail_rows.add_child(watch_button)
    _accent(watch_button, GOLD)
    defend_button = _button("CHỌN TƯỚNG PHÒNG THỦ", "DefendProvince")
    defend_button.hide()
    defend_button.pressed.connect(func():
        get_node("/root/NetworkClient").campaign_role = "defend"
        get_node("/root/NetworkClient").campaign_state = campaign
        get_tree().change_scene_to_file("res://scenes/campaign_hero_select.tscn"))
    detail_rows.add_child(defend_button)
    _accent(defend_button, TRINH)
    retreat_button = _button("RÚT QUÂN", "RetreatButton")
    retreat_button.visible = false
    retreat_button.pressed.connect(_confirm_retreat)
    detail_rows.add_child(retreat_button)
    detail_footer = VBoxContainer.new()
    detail_footer.add_theme_constant_override("separation", 4)
    detail_stack.add_child(detail_footer)
    action_confirm = ColorRect.new()
    action_confirm.name = "CampaignActionConfirmation"
    action_confirm.color = Color("#060e14d9")
    action_confirm.set_anchors_preset(PRESET_FULL_RECT)
    action_confirm.mouse_filter = MOUSE_FILTER_STOP
    action_confirm.hide()
    add_child(action_confirm)
    var action_center := CenterContainer.new()
    action_center.set_anchors_preset(PRESET_FULL_RECT)
    action_confirm.add_child(action_center)
    action_panel = PanelContainer.new()
    action_panel.name = "ConfirmationPanel"
    var action_panel_style := _panel_style()
    action_panel_style.bg_color = Color("#102521")
    action_panel_style.border_color = Color("#d5b66f")
    action_panel_style.set_border_width_all(2)
    action_panel_style.set_content_margin_all(20)
    action_panel.add_theme_stylebox_override("panel", action_panel_style)
    action_center.add_child(action_panel)
    var action_content := VBoxContainer.new()
    action_content.name = "ConfirmationContent"
    action_content.add_theme_constant_override("separation", 14)
    action_panel.add_child(action_content)
    action_title = _label("HÀNH QUÂN", 21, GOLD)
    action_title.name = "ConfirmationTitle"
    action_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    action_title.add_theme_font_override("font", preload("res://assets/fonts/main_font_bold.ttf"))
    action_content.add_child(action_title)
    var action_rule := ColorRect.new()
    action_rule.custom_minimum_size.y = 1
    action_rule.color = Color("#ad9259")
    action_content.add_child(action_rule)
    action_route = _label("", 18, Color("#eef0e7"))
    action_route.name = "ConfirmationRoute"
    action_route.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    action_route.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    action_content.add_child(action_route)
    action_cost = _label("", 16, Color("#e5c987"))
    action_cost.name = "ConfirmationCost"
    action_cost.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    action_cost.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    action_content.add_child(action_cost)
    action_warning = _label("", 15, Color("#e2b6a2"))
    action_warning.name = "ConfirmationWarning"
    action_warning.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    action_warning.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    action_content.add_child(action_warning)
    var action_buttons := HBoxContainer.new()
    action_buttons.name = "ConfirmationButtons"
    action_buttons.add_theme_constant_override("separation", 10)
    action_content.add_child(action_buttons)
    action_cancel_button = _button("QUAY LẠI", "CancelCampaignAction")
    action_cancel_button.custom_minimum_size.y = 48
    action_cancel_button.size_flags_horizontal = SIZE_EXPAND_FILL
    action_cancel_button.pressed.connect(_close_campaign_confirmation)
    action_buttons.add_child(action_cancel_button)
    action_confirm_button = _button("HÀNH QUÂN", "ConfirmCampaignAction")
    action_confirm_button.custom_minimum_size.y = 48
    action_confirm_button.size_flags_horizontal = SIZE_EXPAND_FILL
    action_confirm_button.pressed.connect(_confirm_campaign_action)
    action_buttons.add_child(action_confirm_button)
    _accent(action_confirm_button, GOLD)

    faction_overlay = ColorRect.new()
    faction_overlay.name = "FactionOverlay"
    faction_overlay.color = Color("#060e14cc")
    faction_overlay.set_anchors_preset(PRESET_FULL_RECT)
    faction_overlay.mouse_filter = MOUSE_FILTER_STOP
    faction_overlay.hide()
    add_child(faction_overlay)
    var center_box := CenterContainer.new()
    center_box.set_anchors_preset(PRESET_FULL_RECT)
    faction_overlay.add_child(center_box)
    faction_panel = PanelContainer.new()
    faction_panel.name = "FactionPanel"
    faction_panel.custom_minimum_size = Vector2(520, 0)
    faction_panel.add_theme_stylebox_override("panel", _panel_style())
    center_box.add_child(faction_panel)
    var choices := VBoxContainer.new()
    choices.name = "Choices"
    choices.add_theme_constant_override("separation", 12)
    faction_panel.add_child(choices)
    choices.add_child(_label("Chọn phe chiến dịch", 24, Color("#f2d69e")))
    var intro := _label("Bạn chỉ chọn phe một lần. Phe đã chọn quyết định nơi đóng quân ban đầu.", 15, Color("#d0dcd7"))
    intro.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    choices.add_child(intro)
    faction_hint = _label("Đang tải chiến dịch...", 14, Color("#f1d291"))
    faction_hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    choices.add_child(faction_hint)
    var choice_buttons := HBoxContainer.new()
    choice_buttons.add_theme_constant_override("separation", 8)
    choices.add_child(choice_buttons)
    var factions := ButtonGroup.new()
    trinh_button = _button("Phe Trịnh\nHà Nội", "JoinTrinh")
    trinh_button.toggle_mode = true
    trinh_button.button_group = factions
    trinh_button.pressed.connect(_pick_faction.bind("trinh"))
    choice_buttons.add_child(trinh_button)
    trinh_button.size_flags_horizontal = SIZE_EXPAND_FILL
    _accent(trinh_button, TRINH.darkened(0.38))
    nguyen_button = _button("Phe Nguyễn\nTP. Hồ Chí Minh", "JoinNguyen")
    nguyen_button.toggle_mode = true
    nguyen_button.button_group = factions
    nguyen_button.pressed.connect(_pick_faction.bind("nguyen"))
    choice_buttons.add_child(nguyen_button)
    nguyen_button.size_flags_horizontal = SIZE_EXPAND_FILL
    _accent(nguyen_button, NGUYEN.darkened(0.42))
    for choice in [trinh_button, nguyen_button]:
        choice.custom_minimum_size.y = 64
        choice.mouse_default_cursor_shape = CURSOR_POINTING_HAND
    faction_confirm = _button("XÁC NHẬN CHỌN PHE", "ConfirmFaction")
    faction_confirm.disabled = true
    faction_confirm.pressed.connect(func(): _join_side(faction_choice))
    choices.add_child(faction_confirm)
    _accent(faction_confirm, GOLD)
    retry_button = _button("TẢI LẠI", "RetryCampaign")
    retry_button.pressed.connect(_refresh_campaign)
    get_node("ZoomControls").add_child(retry_button)
    var faction_retry := _button("TẢI LẠI THẾ CỤC", "RetryFaction")
    faction_retry.pressed.connect(_refresh_campaign)
    faction_retry.hide()
    choices.add_child(faction_retry)
    var leave_button := _button("VỀ SẢNH", "LeaveCampaign")
    leave_button.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/home.tscn"))
    leave_button.size_flags_horizontal = SIZE_SHRINK_END
    choices.add_child(leave_button)
    trinh_button.disabled = true
    nguyen_button.disabled = true
    retry_button.visible = false
    _build_starter_gift()
    _update_overview()

func _build_starter_gift() -> void:
    gift_overlay = ColorRect.new()
    gift_overlay.name = "StarterGift"
    gift_overlay.color = Color("#060e14cc")
    gift_overlay.set_anchors_preset(PRESET_FULL_RECT)
    gift_overlay.hide()
    add_child(gift_overlay)
    var center := CenterContainer.new()
    center.set_anchors_preset(PRESET_FULL_RECT)
    gift_overlay.add_child(center)
    gift_panel = PanelContainer.new()
    gift_panel.custom_minimum_size.x = 380
    gift_panel.add_theme_stylebox_override("panel", _panel_style())
    center.add_child(gift_panel)
    var column := VBoxContainer.new()
    column.add_theme_constant_override("separation", 14)
    gift_panel.add_child(column)
    var title := _label("QUÀ TÂN THỦ", 25, GOLD)
    title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    column.add_child(title)
    var hint := _label("Lương thảo đã sẵn. Khởi hành dựng nghiệp!", 14, Color("#c5d6b9"))
    hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    hint.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    column.add_child(hint)
    var rewards := HBoxContainer.new()
    rewards.alignment = BoxContainer.ALIGNMENT_CENTER
    rewards.add_theme_constant_override("separation", 30)
    column.add_child(rewards)
    for reward in [[preload("res://assets/ui/estate_rice.svg"), "500 kg", "Lúa"], [preload("res://assets/ui/icon_silver.png"), "10.000", "Bạc"]]:
        var stack := VBoxContainer.new()
        stack.size_flags_horizontal = SIZE_EXPAND_FILL
        rewards.add_child(stack)
        var icon := TextureRect.new()
        icon.texture = reward[0]
        icon.custom_minimum_size = Vector2(64, 64)
        icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
        icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
        stack.add_child(icon)
        for value in [reward[1], reward[2]]:
            var label := _label(value, 20 if value == reward[1] else 14, GOLD)
            label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
            stack.add_child(label)
    gift_status = _label("Nhận một lần cho mỗi tài khoản.", 13, Color("#b5c8af"))
    gift_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    gift_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    column.add_child(gift_status)
    gift_claim = _button("NHẬN QUÀ", "ClaimStarterGift")
    _accent(gift_claim, GOLD)
    gift_claim.pressed.connect(_claim_starter_gift)
    column.add_child(gift_claim)

func _claim_starter_gift() -> void:
    if _campaign_busy: return
    _campaign_busy = true
    gift_claim.disabled = true
    var reply: Dictionary = await AuthManager.expedition_action({"action":"campaign_claim_starter"})
    if not is_inside_tree(): return
    _campaign_busy = false
    gift_claim.disabled = false
    if reply.has("error"):
        gift_status.text = str(reply.error)
        return
    _apply_campaign(reply)
    status_label.text = "Đã nhận 500 kg lúa và 10.000 Bạc."
    AudioManager.play_exp_tick(1.1, -4)

func _draw_map() -> void:
    var states: Dictionary = campaign.get("provinces", {})
    for province in provinces:
        var side := str(states.get(province["name"], {}).get("owner", ""))
        var tint := PROVINCE if side.is_empty() else (TRINH if side == "trinh" else NGUYEN)
        for polygon in province["polygons"]:
            if polygon.size() >= 3:
                # One tiny source island has crossing edges; retain its outline without an invalid fill.
                if not Geometry2D.triangulate_polygon(polygon).is_empty():
                    selection_layer.draw_colored_polygon(polygon, tint)
                var colored_border: PackedVector2Array = polygon.duplicate()
                colored_border.append(polygon[0])
                selection_layer.draw_polyline(colored_border, Color("#b5c2ba"), 1.4, true)
    if selected_index != -1:
        for polygon in provinces[selected_index]["polygons"]:
            if polygon.size() < 3:
                continue
            if not Geometry2D.triangulate_polygon(polygon).is_empty():
                selection_layer.draw_colored_polygon(polygon, Color(0.96, 0.82, 0.55, 0.2))
            var border: PackedVector2Array = polygon.duplicate()
            border.append(polygon[0])
            selection_layer.draw_polyline(border, GOLD, 5.0, true)
    var trip: Variant = campaign.get("player", {}).get("travel")
    if trip is Dictionary:
        var origin := _province_center(str(trip.origin))
        var target := _province_center(str(trip.target))
        selection_layer.draw_dashed_line(origin, target, GOLD, 4.0, 20.0, true)

func _layout() -> void:
    if not map_area:
        return
    var header: PanelContainer = get_node("MapHeader")
    var compact := size.y < 480 or size.x < 760
    var landscape := size.x >= 600
    header.position = Vector2(12, 8)
    header.size = Vector2(maxf(0, size.x - 24), 42 if compact else 49)
    var title: Label = get_node("MapHeader/HeaderRow/CampaignTitle")
    title.text = "CHIẾN DỊCH" if size.x < 760 else "CHIẾN DỊCH · TRỊNH–NGUYỄN"
    title.size_flags_horizontal = SIZE_SHRINK_BEGIN
    title.add_theme_font_size_override("font_size", 16 if compact else 21)
    title.custom_minimum_size.x = title.get_theme_font("font").get_string_size(title.text, HORIZONTAL_ALIGNMENT_LEFT, -1, title.get_theme_font_size("font_size")).x
    _update_campaign_queue_button()
    var navigation: HFlowContainer = get_node("CampaignNavigation")
    navigation.position = Vector2(12, header.get_rect().end.y + 5)
    navigation.size = Vector2(maxf(0, size.x - 24), 0)
    var tools: HFlowContainer = get_node("ZoomControls")
    tools.get_node("FitMap").text = "TOÀN BẢN ĐỒ" if landscape else "TOÀN BỘ"
    tools.get_node("LocatePlayer").text = "VỊ TRÍ CỦA TÔI" if landscape else "VỊ TRÍ"
    var inline_tools := size.x >= 915
    var compact_tools := not inline_tools
    map_tools_toggle.visible = compact_tools
    map_tools_toggle.text = ("ẨN CÔNG CỤ" if map_tools_expanded else "CÔNG CỤ") if size.x < 400 else ("ẨN CÔNG CỤ" if map_tools_expanded else "CÔNG CỤ BẢN ĐỒ")
    tools.visible = inline_tools or map_tools_expanded
    tools.position = Vector2(size.x - 425.0, navigation.position.y) if inline_tools else Vector2(12, navigation.get_rect().end.y + 5)
    tools.size = Vector2(413 if inline_tools else maxf(0, size.x - 24), 0)
    var content_top := (maxf(navigation.get_rect().end.y, tools.get_rect().end.y) if inline_tools else (tools.get_rect().end.y if tools.visible else navigation.get_rect().end.y)) + 8
    campaign_status.position = Vector2(12, content_top)
    campaign_status.size = Vector2(maxf(0, size.x - 24), 24)
    if campaign_status.visible:
        content_top = campaign_status.get_rect().end.y + 4
    source_label.position = Vector2(12, size.y - 16)
    source_label.size.x = maxf(0, size.x - 24)
    var content_bottom := source_label.position.y - 4
    var content_height := maxf(1, content_bottom - content_top)
    var overview_width := 216.0 if landscape else minf(240, size.x - 24)
    var detail_width := clampf(size.x * 0.33, 238, 320) if landscape else minf(308, size.x - 24)
    var overview_inline := overview_button.button_pressed and size.x >= 1040
    overview.visible = overview_button.button_pressed
    overview.position = Vector2(12, content_top)
    overview.size = Vector2(overview_width, content_height)
    var body_height := detail.get_combined_minimum_size().y + detail_rows.get_combined_minimum_size().y
    var detail_height := clampf(body_height, 116, maxf(116, content_height))
    if not landscape:
        detail_height = minf(detail_height, maxf(116, size.y * 0.4))
    var detail_top := content_top if landscape else maxf(content_top, content_bottom - detail_height)
    detail.set_position(Vector2(size.x - 12 - detail_width, detail_top), true)
    detail.set_size(Vector2(detail_width, detail_height), true)
    var map_left := 12.0 + (overview_width + 8.0 if overview_inline else 0.0)
    var map_right := size.x - 12.0 - (detail_width + 8.0 if landscape and detail.visible else 0.0)
    var old_center := map_area.size * 0.5
    map_area.position = Vector2(map_left, content_top)
    map_area.size = Vector2(maxf(1, map_right - map_left), content_height)
    map_offset += map_area.size * 0.5 - old_center
    faction_panel.custom_minimum_size.x = minf(520, maxf(0, size.x - 24))
    gift_panel.custom_minimum_size.x = minf(380, maxf(0, size.x - 24))
    faction_panel.get_node("Choices").get_child(0).add_theme_font_size_override("font_size", 19 if size.x < 400 else 24)
    _apply_transform()

func _fit_map() -> void:
    if not map_area or map_area.size.x <= 0:
        return
    zoom = maxf(MIN_ZOOM, minf(map_area.size.x / MAP_SIZE.x, map_area.size.y / MAP_SIZE.y) * 0.94)
    map_offset = (map_area.size - MAP_SIZE * zoom) * 0.5
    _apply_transform()

func _input(event: InputEvent) -> void:
    var target: ScrollContainer
    if not faction_overlay.visible and not gift_overlay.visible and (event is InputEventScreenTouch or event is InputEventScreenDrag or event is InputEventMouse):
        if overview.visible and overview.get_global_rect().has_point(event.position):
            target = overview.get_child(0) as ScrollContainer
        elif detail.visible and detail_scroll.get_global_rect().has_point(event.position):
            target = detail_scroll
    if _detail_gesture.update(event, target):
        get_viewport().set_input_as_handled()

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
    if scaled.y <= map_area.size.y:
        map_offset.y = (map_area.size.y - scaled.y) * 0.5
    else:
        map_offset.y = clampf(map_offset.y, map_area.size.y - scaled.y, 0)
    canvas.position = map_offset
    canvas.scale = Vector2.ONE * zoom
    _place_marker()
    _place_fires()
    for marker in island_markers:
        marker.position = map_offset + marker.get_meta("map_position") * zoom - marker.size * 0.5
        var caption: Label = marker.get_node("Caption")
        if size.x < 760:
            caption.text = "QUẦN ĐẢO\nHOÀNG SA" if marker.name == "HoangSa" else "QUẦN ĐẢO\nTRƯỜNG SA"
            caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
            caption.position = Vector2((marker.size.x - caption.get_minimum_size().x) * 0.5, 46)
        else:
            caption.text = "QUẦN ĐẢO HOÀNG SA" if marker.name == "HoangSa" else "QUẦN ĐẢO TRƯỜNG SA"
            caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
            caption.position = Vector2(-caption.get_minimum_size().x - 4 if marker.position.x + 53 + caption.get_minimum_size().x > map_area.size.x - 8 else 53, 12)
    for label in capital_labels:
        var center := map_offset + _province_center(label.text) * zoom
        label.position = center + Vector2(24, -8)
        label.visible = Rect2(Vector2.ZERO, map_area.size).has_point(center)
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
    var now := Time.get_ticks_msec()
    if _following_queue:
        var live: Dictionary = NetworkClient.campaign_state
        if not NetworkClient.campaign_queue_minimized:
            _leave_campaign_queue_view()
            _apply_campaign(live)
            _next_refresh_tick = now
        elif int(live.get("seat", 0)) > 0 and live.get("battleState") is Dictionary:
            _resume_campaign_battle()
            return
        elif now >= _next_queue_poll and not _campaign_busy:
            _next_queue_poll = now + 5000
            NetworkClient.send_get_state()
    if campaign_queue_button.visible:
        _update_campaign_queue_button()
    var trip: Variant = campaign.get("player", {}).get("travel")
    if trip is Dictionary:
        var remaining := maxi(0, ceili((int(trip.get("arriveAt", 0)) - _campaign_now()) / 1000.0))
        if remaining != _last_countdown:
            _last_countdown = remaining
            _update_detail()
        if remaining == 0 and now >= _next_refresh_tick and not _campaign_busy:
            _refresh_campaign()
    elif now >= _next_refresh_tick and not _campaign_busy:
        _refresh_campaign()

func _refresh_campaign() -> void:
    if _campaign_busy:
        return
    _campaign_busy = true
    var result: Dictionary = await get_node("/root/AuthManager").expedition_action({"action": "campaign_view"})
    if not is_inside_tree():
        return
    _campaign_busy = false
    _next_refresh_tick = Time.get_ticks_msec() + (10000 if campaign.get("player", {}).get("travel") is Dictionary else 60000)
    if result.has("error"):
        _show_campaign_status(str(result.error))
        faction_hint.text = str(result.error)
        faction_panel.get_node("Choices/RetryFaction").show()
        retry_button.show()
        return
    _apply_campaign(result)

func _apply_campaign(result: Dictionary) -> void:
    var was_at_map := not str(campaign.get("player", {}).get("side", "")).is_empty() and not gift_overlay.visible
    var just_arrived := campaign.get("player", {}).get("travel") is Dictionary and result.get("player", {}).get("assault") is Dictionary
    campaign = result
    if _following_queue:
        NetworkClient.apply_campaign_reply(result)
    else:
        NetworkClient.campaign_state = result
        NetworkClient.update_campaign_queue_clock(result)
    _server_time_ms = int(result.get("serverTime", 0))
    _server_tick_ms = Time.get_ticks_msec()
    var player: Dictionary = result.get("player", {})
    var side := str(player.get("side", ""))
    faction_overlay.visible = side.is_empty()
    gift_overlay.visible = not side.is_empty() and not bool(player.get("starterGiftClaimed", false))
    trinh_button.disabled = not side.is_empty()
    nguyen_button.disabled = not side.is_empty()
    faction_confirm.disabled = not side.is_empty() or faction_choice.is_empty()
    faction_panel.get_node("Choices/RetryFaction").hide()
    retry_button.visible = false
    _show_campaign_status("")
    var sides: Dictionary = result.get("sides", {})
    var trinh := int(sides.get("trinh", 0))
    var nguyen := int(sides.get("nguyen", 0))
    faction_hint.text = "Phe Trịnh: %d người · Phe Nguyễn: %d người" % [trinh, nguyen]
    if trinh != nguyen:
        faction_hint.text += " | Vào phe %s thưởng 3.000 Bạc." % ("Trịnh" if trinh < nguyen else "Nguyễn")
    _update_fire_markers()
    _update_overview()
    _update_detail()
    _place_marker()
    selection_layer.queue_redraw()
    _layout()
    if not was_at_map and not side.is_empty() and not gift_overlay.visible and not NetworkClient.campaign_queue_minimized:
        _locate_player()
    if just_arrived:
        _open_assault()

func _pick_faction(side: String) -> void:
    faction_choice = side
    faction_confirm.disabled = false
    faction_confirm.text = "XÁC NHẬN PHE TRỊNH" if side == "trinh" else "XÁC NHẬN PHE NGUYỄN"

func _join_side(side: String) -> void:
    if _campaign_busy or side.is_empty():
        return
    _campaign_busy = true
    faction_confirm.disabled = true
    trinh_button.disabled = true
    nguyen_button.disabled = true
    faction_hint.text = "Đang gia nhập phe..."
    var result: Dictionary = await get_node("/root/AuthManager").expedition_action({"action": "campaign_join", "side": side})
    if not is_inside_tree():
        return
    _campaign_busy = false
    if result.has("error"):
        faction_hint.text = str(result.error)
        faction_confirm.disabled = false
        trinh_button.disabled = false
        nguyen_button.disabled = false
        faction_panel.get_node("Choices/RetryFaction").show()
        return
    _apply_campaign(result)
    if int(result.get("bonus", 0)) > 0:
        gift_status.text = "Đã nhận 3.000 Bạc thưởng cân bằng phe."

func _campaign_queue_province() -> String:
    var province: Variant = campaign.get("player", {}).get("queueProvince")
    return str(province) if province != null else ""

func _update_campaign_queue_button() -> void:
    var province := _campaign_queue_province()
    var started: int = NetworkClient.campaign_queue_started_ms
    campaign_queue_button.visible = not province.is_empty() and started >= 0
    if not campaign_queue_button.visible:
        return
    var elapsed := _format_time(maxi(0, (Time.get_ticks_msec() - started) / 1000))
    var ready := int(campaign.get("seat", 0)) > 0
    var caption := "Đến lượt" if ready else ("Chờ " + province if size.x >= 760 else "Chờ giao chiến")
    var text := caption if ready else "%s · %s" % [caption, elapsed]
    if campaign_queue_button.text != text:
        campaign_queue_button.text = text
        campaign_queue_button.accessibility_name = "Mở giao chiến tại %s · %s" % [province, elapsed if not ready else caption]
        campaign_queue_button.tooltip_text = campaign_queue_button.accessibility_name

func _show_campaign_queue() -> void:
    var province := _campaign_queue_province()
    if not province.is_empty():
        _locate_hot_spot(province)

func _update_detail() -> void:
    var player: Dictionary = campaign.get("player", {})
    var trip: Variant = player.get("travel")
    var assault: Variant = player.get("assault")
    var queue_province := _campaign_queue_province()
    var has_assault := assault is Dictionary or not queue_province.is_empty()
    var show_assault: bool = has_assault and (not NetworkClient.campaign_queue_minimized or (selected_index >= 0 and str(provinces[selected_index].name) == queue_province))
    action_button.hide()
    watch_button.hide()
    defend_button.hide()
    assault_button.visible = show_assault or player.get("defeat") is Dictionary
    detail.visible = selected_index != -1 or assault_button.visible
    assault_button.text = "DƯỠNG QUÂN" if player.get("defeat") is Dictionary else "VÀO GIAO CHIẾN"
    retreat_button.visible = show_assault
    _update_summary(player)
    if trip is Dictionary:
        status_label.text = "Đang hành quân đến %s · còn %s" % [str(trip.get("target", "")), _format_time(maxi(0, ceili((int(trip.get("arriveAt", 0)) - _campaign_now()) / 1000.0)))]
    else:
        status_label.text = "Vị trí: %s" % str(player.get("province", "Chưa chọn phe"))
    if selected_index == -1:
        province_name.text = queue_province
        if province_name.text.is_empty():
            province_name.text = str(assault.get("target", "") if assault is Dictionary else player.get("province", ""))
        owner_name.text = ""
        province_stats.text = ""
        action_button.visible = false
        if assault is Dictionary:
            status_label.text = "Đang chiếm đóng %s" % str(assault.get("target", ""))
            if player.get("battle") is Dictionary:
                status_label.text += " · lính #%d" % int(player.battle.get("soldierNumber", 0))
        elif player.get("defeat") is Dictionary:
            status_label.text = "Tướng bị thương · mở Điểm Tướng để hồi phục."
        elif retreat_button.visible:
            status_label.text = "Đã xếp hàng giao chiến."
        _pin_province_action()
        return
    var name := str(provinces[selected_index]["name"])
    var states: Dictionary = campaign.get("provinces", {})
    var state: Dictionary = states.get(name, {})
    var owner := str(state.get("owner", ""))
    province_name.text = name
    owner_name.text = "Đất Trịnh" if owner == "trinh" else ("Đất Nguyễn" if owner == "nguyen" else "Đất chưa thuộc phe nào")
    owner_name.add_theme_color_override("font_color", Color("#90c8f4") if owner == "trinh" else (Color("#81d89e") if owner == "nguyen" else Color("#b5c0bf")))
    province_stats.text = "%d lính · %d người chơi đóng quân" % [int(state.get("soldiers", 0)), int(state.get("players", 0))]
    var side := str(player.get("side", ""))
    watch_button.visible = bool(state.get("burning", false))
    if queue_province == name:
        status_label.text += " · Đã xếp hàng giao chiến"
    defend_button.visible = not side.is_empty() and owner == side and name == str(player.get("province", "")) and not (trip is Dictionary) and not has_assault
    action_button.visible = false
    action_button.disabled = _campaign_busy
    if side.is_empty() or trip is Dictionary or has_assault or name == str(player.get("province", "")):
        _pin_province_action()
        return
    var seconds := _travel_cost(str(player.get("province", "")), name)
    action_button.icon = preload("res://assets/ui/estate_rice.svg")
    action_button.expand_icon = true
    action_button.add_theme_constant_override("icon_max_width", 22)
    if owner == side:
        action_button.text = "ĐIỀU BINH · %d kg" % seconds
        action_button.visible = true
    else:
        if _can_attack(name, side, states):
            action_button.text = "CHIẾM ĐÓNG · %d kg" % seconds
            action_button.visible = true
    if action_button.visible:
        status_label.text = "◷ %s · %d kg lúa" % [_format_time(seconds), seconds]
        if int(player.get("foodKg", 0)) < seconds:
            action_button.disabled = true
            status_label.text += " · Thiếu lúa (%d kg)" % (seconds - int(player.get("foodKg", 0)))
    elif owner != side:
        status_label.text += "\nChỉ tiến đánh trong hai tỉnh tiếp giáp đất phe bạn."
    _pin_province_action()

func _pin_province_action() -> void:
    var primary: Button
    for button in [assault_button, watch_button, defend_button, action_button]:
        if button.visible:
            primary = button
            break
    if pinned_action != primary:
        if is_instance_valid(pinned_action):
            pinned_action.reparent(detail_rows, false)
        pinned_action = primary
        if is_instance_valid(pinned_action):
            pinned_action.reparent(detail_footer, false)
    if is_instance_valid(pinned_action):
        detail_footer.move_child(pinned_action, 0)
    _layout.call_deferred()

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
    if _campaign_busy or _detail_gesture.dragging or Time.get_ticks_msec() - _detail_gesture.finished_msec < 180:
        return
    _campaign_busy = true
    var reply: Dictionary = await AuthManager.expedition_action({"action":"campaign_watch", "province":province_id})
    _campaign_busy = false
    if not is_inside_tree():
        return
    if reply.has("error") or not (reply.get("battleState") is Dictionary):
        _show_campaign_status(str(reply.get("error", "Trận chiến vừa kết thúc.")))
        retry_button.show()
        return
    var net := get_node("/root/NetworkClient")
    _following_queue = false
    net.campaign_queue_minimized = false
    net.campaign_mode = true
    net.apply_campaign_reply(reply, true)
    get_tree().change_scene_to_file("res://scenes/battle_2v2.tscn")

func _open_assault() -> void:
    if _campaign_busy or _detail_gesture.dragging or Time.get_ticks_msec() - _detail_gesture.finished_msec < 180:
        return
    var player: Dictionary = campaign.get("player", {})
    if not (player.get("assault") is Dictionary or player.get("defeat") is Dictionary or not _campaign_queue_province().is_empty()):
        return
    if _following_queue and NetworkClient.campaign_state.get("battleState") is Dictionary:
        _resume_campaign_battle()
        return
    _leave_campaign_queue_view()
    get_node("/root/NetworkClient").campaign_state = campaign
    get_node("/root/NetworkClient").campaign_mode = false
    get_node("/root/NetworkClient").campaign_role = "manage" if player.get("defeat") is Dictionary else "attack"
    get_tree().change_scene_to_file("res://scenes/campaign_hero_select.tscn")

func _confirm_retreat() -> void:
    if _campaign_busy or _detail_gesture.dragging or Time.get_ticks_msec() - _detail_gesture.finished_msec < 180:
        return
    confirmed_province = -1
    action_title.text = "XÁC NHẬN RÚT QUÂN"
    action_route.text = "Rời khỏi hàng giao chiến hiện tại"
    action_cost.text = ""
    action_cost.hide()
    action_warning.text = "Nếu đang giao chiến, rút quân sẽ tính thua trận hiện tại."
    action_warning.show()
    action_confirm_button.text = "XÁC NHẬN RÚT"
    _accent(action_confirm_button, Color("#ad5941"))
    _open_campaign_confirmation()

func _retreat() -> void:
    if _campaign_busy or _detail_gesture.dragging or Time.get_ticks_msec() - _detail_gesture.finished_msec < 180:
        return
    _campaign_busy = true
    var result: Dictionary = await AuthManager.expedition_action({"action": "campaign_retreat"})
    if not is_inside_tree():
        return
    _campaign_busy = false
    if result.has("error"):
        _show_campaign_status(str(result.error))
        return
    _leave_campaign_queue_view()
    _apply_campaign(result)

func _resume_campaign_battle() -> void:
    _following_queue = false
    NetworkClient.campaign_queue_minimized = false
    get_tree().change_scene_to_file("res://scenes/battle_2v2.tscn")

func _leave_campaign_queue_view() -> void:
    if not _following_queue:
        return
    _following_queue = false
    NetworkClient.campaign_queue_minimized = false
    NetworkClient.campaign_mode = false
    NetworkClient.stop_campaign_stream()

func _exit_tree() -> void:
    _leave_campaign_queue_view()

func _format_time(seconds: int) -> String:
    return "%02d:%02d" % [seconds / 60, seconds % 60]

func _show_campaign_status(message: String) -> void:
    campaign_status.text = message
    campaign_status.tooltip_text = message
    campaign_status.visible = not message.is_empty()
    _layout()

func _confirm_move() -> void:
    if _campaign_busy or selected_index == -1 or action_button.disabled or _detail_gesture.dragging or Time.get_ticks_msec() - _detail_gesture.finished_msec < 180:
        return
    confirmed_province = selected_index
    var player: Dictionary = campaign.get("player", {})
    var origin := str(player.get("province", ""))
    var target := str(provinces[confirmed_province]["name"])
    var cost := _travel_cost(origin, target)
    var owner := str(campaign.get("provinces", {}).get(target, {}).get("owner", ""))
    action_title.text = "ĐIỀU BINH" if owner == str(player.get("side", "")) else "CHIẾM ĐÓNG"
    action_route.text = "%s  →  %s" % [origin, target]
    action_cost.text = "%d kg lúa   ·   %s" % [cost, _format_time(cost)]
    action_cost.show()
    action_warning.hide()
    action_confirm_button.text = "XÁC NHẬN HÀNH QUÂN"
    _accent(action_confirm_button, GOLD)
    _open_campaign_confirmation()

func _open_campaign_confirmation() -> void:
    action_panel.custom_minimum_size.x = minf(480.0, maxf(280.0, size.x - 32.0))
    action_confirm.show()
    action_confirm_button.grab_focus()

func _close_campaign_confirmation() -> void:
    action_confirm.hide()

func _confirm_campaign_action() -> void:
    action_confirm.hide()
    if confirmed_province == -1:
        _retreat()
    elif selected_index == confirmed_province and action_button.visible and not action_button.disabled:
        _submit_move()

func _travel_cost(origin: String, target: String) -> int:
    return maxi(1, ceili(_province_center(origin).distance_to(_province_center(target)) / 2.0))

func _submit_move() -> void:
    if _campaign_busy or selected_index == -1 or _detail_gesture.dragging or Time.get_ticks_msec() - _detail_gesture.finished_msec < 180:
        return
    _campaign_busy = true
    action_button.disabled = true
    var target := str(provinces[selected_index]["name"])
    var result: Dictionary = await get_node("/root/AuthManager").expedition_action({"action": "campaign_move", "target": target})
    if not is_inside_tree():
        return
    _campaign_busy = false
    action_button.disabled = false
    if result.has("error"):
        _show_campaign_status(str(result.error))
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
    button.custom_minimum_size = Vector2(44, 44)
    button.add_theme_font_size_override("font_size", 14)
    button.add_theme_color_override("font_color", Color("#f7ebd1"))
    button.add_theme_stylebox_override("normal", _panel_style())
    var hover := _panel_style()
    hover.bg_color = Color("#31583e")
    hover.border_color = Color("#f2d99d")
    button.add_theme_stylebox_override("hover", hover)
    var pressed := _panel_style()
    pressed.bg_color = Color("#10281f")
    button.add_theme_stylebox_override("pressed", pressed)
    return button

func _accent(button: Button, color: Color) -> void:
    var normal := _panel_style()
    normal.bg_color = color.darkened(0.1)
    normal.border_color = color.lightened(0.3)
    button.add_theme_stylebox_override("normal", normal)
    var pressed := normal.duplicate() as StyleBoxFlat
    pressed.border_color = GOLD.lightened(0.4)
    pressed.set_border_width_all(2)
    button.add_theme_stylebox_override("pressed", pressed)
    button.add_theme_stylebox_override("hover_pressed", pressed)
    button.add_theme_color_override("font_color", Color("#172b2b") if color == GOLD else Color("#fff0d4"))

func _locate_player() -> void:
    var current := str(campaign.get("player", {}).get("province", ""))
    if current.is_empty(): return
    zoom = LOCAL_ZOOM
    map_offset = map_area.size * 0.5 - _player_map_position() * zoom
    _apply_transform()
    _select_at(map_offset + _province_center(current) * zoom)

func _update_summary(player: Dictionary) -> void:
    var side := str(player.get("side", ""))
    if side.is_empty():
        campaign_summary.text = "Lv.8 · Chưa chọn phe" if campaign.has("player") else "Đang tải hồ sơ Chiến Dịch…"
        return
    var faction := "Phe Trịnh" if side == "trinh" else "Phe Nguyễn"
    var place := str(player.get("province", ""))
    var trip: Variant = player.get("travel")
    if trip is Dictionary:
        place += " → " + str(trip.get("target", ""))
    campaign_summary.text = "%s · %s · %d kg lúa" % [faction, place, int(player.get("foodKg", 0))]
    campaign_summary.tooltip_text = campaign_summary.text

func _update_overview() -> void:
    var states: Dictionary = campaign.get("provinces", {})
    var trinh := 0
    var nguyen := 0
    var burning: Array[String] = []
    for province in provinces:
        var state: Dictionary = states.get(province.name, {})
        if state.get("owner") == "trinh": trinh += 1
        if state.get("owner") == "nguyen": nguyen += 1
        if bool(state.get("burning", false)): burning.append(str(province.name))
    trinh_summary.text = "PHE TRỊNH\n%d tỉnh · %d người" % [trinh, int(campaign.get("sides", {}).get("trinh", 0))]
    nguyen_summary.text = "PHE NGUYỄN\n%d tỉnh · %d người" % [nguyen, int(campaign.get("sides", {}).get("nguyen", 0))]
    var player: Dictionary = campaign.get("player", {})
    journey.text = "%s · %s\nKho lương: %d kg" % ["Phe Trịnh" if player.get("side") == "trinh" else "Phe Nguyễn", str(player.get("province", "Chưa chọn phe")), int(player.get("foodKg", 0))] if not str(player.get("side", "")).is_empty() else "Chọn phe để bắt đầu hành trình."
    for child in hot_spots.get_children():
        hot_spots.remove_child(child)
        child.queue_free()
    for province_id in burning.slice(0, 3):
        var button := _button("🔥 " + province_id, "HotSpot")
        button.pressed.connect(_locate_hot_spot.bind(province_id))
        hot_spots.add_child(button)
    if burning.is_empty():
        hot_spots.add_child(_label("Chưa có giao tranh.\nChọn lãnh thổ để mở chiến tuyến.", 13, Color("#b6c8c3")))
    get_node("ZoomControls/LocatePlayer").disabled = str(player.get("province", "")).is_empty()

func _locate_hot_spot(province_id: String) -> void:
    if size.x < 1040:
        overview_button.button_pressed = false
    zoom = LOCAL_ZOOM
    map_offset = map_area.size * 0.5 - _province_center(province_id) * zoom
    _apply_transform()
    _select_at(map_offset + _province_center(province_id) * zoom)

func _panel_style() -> StyleBoxFlat:
    var style := StyleBoxFlat.new()
    style.bg_color = Color("#10272bf5")
    style.border_color = Color("#ae935f")
    style.set_border_width_all(1)
    style.set_corner_radius_all(8)
    style.set_content_margin_all(10)
    style.shadow_color = Color(0, 0, 0, 0.25)
    style.shadow_size = 5
    style.shadow_offset = Vector2(0, 3)
    return style
