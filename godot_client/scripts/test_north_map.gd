extends SceneTree


func _initialize() -> void:
    call_deferred("_run")
    create_timer(45).timeout.connect(func(): quit(1))

func _run() -> void:
    root.content_scale_size = Vector2i.ZERO
    var map = load("res://scenes/north_map.tscn").instantiate()
    map.auto_refresh = false
    root.add_child(map)
    await process_frame
    await process_frame
    assert(map.provinces.size() == 63)
    var names := {}
    for province in map.provinces:
        assert(not names.has(province["name"]))
        names[province["name"]] = true
        assert(not province["polygons"].is_empty())
        var inside := false
        for polygon in province["polygons"]:
            if Geometry2D.is_point_in_polygon(province["center"], polygon):
                inside = true
                break
        assert(inside)
    assert(names.has("Hà Nội") and names.has("TP. Hồ Chí Minh") and names.has("Huế"))
    assert(not names.has("Thừa Thiên Huế"))
    assert(map.get_node("MapHeader/HeaderRow/ReturnHome").text == "VỀ SẢNH")
    assert(map.get_node("ZoomControls/ZoomIn") != null)
    assert(map.get_node("ZoomControls/ZoomOut") != null)
    assert(map.get_node("ZoomControls/FitMap") != null)
    assert(map.get_node("ZoomControls/CampaignEstate").text == "DINH THỰ")
    assert(not map.gift_overlay.visible)
    assert(map.PROVINCE == Color("#777d7d"))
    assert(map.detail.size.y >= 116)
    assert(not map.faction_overlay.visible)
    assert(map.trinh_button.disabled and map.nguyen_button.disabled)
    assert(map.faction_panel.get_node("Choices/LeaveCampaign") != null)
    assert(map.island_markers.size() == 2)
    assert(map.island_markers[0].get_node("Caption").text.contains("HOÀNG SA"))
    assert(map.island_markers[1].get_node("Caption").text.contains("TRƯỜNG SA"))
    var states := {}
    for province in map.provinces:
        states[province["name"]] = {"owner": "", "soldiers": 0, "players": 0, "neighbors": []}
    states["Hà Nội"] = {"owner": "trinh", "soldiers": 0, "players": 1, "neighbors": []}
    states["TP. Hồ Chí Minh"] = {"owner": "nguyen", "soldiers": 0, "players": 0, "neighbors": []}
    states["Bắc Ninh"]["neighbors"] = ["Hà Nội"]
    map._apply_campaign({"player": {"side": "", "province": "", "travel": null}, "provinces": states, "sides": {"trinh": 1, "nguyen": 2}, "serverTime": 1000})
    assert(map.faction_overlay.visible and map.trinh_button.disabled == false)
    assert(map.faction_hint.text.contains("Vào phe Trịnh thưởng 3.000 Bạc"))
    if "--capture-map" in OS.get_cmdline_user_args():
        await process_frame
        assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/trinh-nguyen-chon-phe-1280x720.png")) == OK)
    map._apply_campaign({"player": {"side": "trinh", "province": "Hà Nội", "travel": null, "starterGiftClaimed": true, "foodKg": 5000}, "provinces": states, "sides": {"trinh": 1, "nguyen": 2}, "serverTime": 1000})
    assert(not map.faction_overlay.visible)
    map.campaign.player.starterGiftClaimed = false
    map._apply_campaign(map.campaign.duplicate(true))
    assert(map.gift_overlay.visible and not map.faction_overlay.visible)
    assert(map.gift_claim.custom_minimum_size.y >= 44)
    for gift_size in [Vector2i(320, 568), Vector2i(390, 844), Vector2i(640, 360), Vector2i(1280, 720)]:
        root.size = gift_size
        for frame in range(4): await process_frame
        var gift_rect: Rect2 = map.gift_panel.get_global_rect()
        assert(Rect2(Vector2.ZERO, Vector2(gift_size)).grow(1).encloses(gift_rect), "Gift panel exceeds screen: %s at %s" % [gift_rect, gift_size])
        if "--capture-map" in OS.get_cmdline_user_args():
            assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/campaign-gift-%dx%d.png" % [gift_size.x, gift_size.y])) == OK)
    map.campaign.player.starterGiftClaimed = true
    map.campaign.provinces = states
    map._apply_campaign(map.campaign)
    assert(not map.gift_overlay.visible)
    assert(map.faction_hint.text.contains("Vào phe Trịnh thưởng 3.000 Bạc"))
    assert(map.trinh_button.disabled and map.nguyen_button.disabled)
    assert(map.player_marker.visible)
    assert(map.trinh_summary.text.contains("1 tỉnh · 1 người"))
    assert(map.nguyen_summary.text.contains("1 tỉnh · 2 người"))
    assert(not map.get_node("ZoomControls/LocatePlayer").disabled)
    map._locate_player()
    assert(map.province_name.text == "Hà Nội" and map.zoom >= 0.55)
    map._fit_map()
    assert(map.player_marker.position + map.player_marker.size * 0.5 == map.map_offset + map._province_center("Hà Nội") * map.zoom)
    map._select_at(map._province_center("Hà Nội") * map.zoom + map.map_offset)
    assert(map.owner_name.text == "Đất Trịnh")
    assert(map.province_stats.text.contains("Người chơi đóng quân: 1"))
    map._select_at(map._province_center("Bắc Ninh") * map.zoom + map.map_offset)
    assert(map.action_button.visible and map.action_button.text.begins_with("CHIẾM ĐÓNG"))
    assert(map.action_button.text.contains("kg") and not map.action_button.disabled)
    map.campaign.player.foodKg = 0
    map._update_detail()
    assert(map.action_button.disabled and map.status_label.text.contains("Thiếu lúa"))
    map.campaign.player.foodKg = 5000
    map._update_detail()
    assert(not map.action_button.disabled)
    map._select_at(map._province_center("TP. Hồ Chí Minh") * map.zoom + map.map_offset)
    assert(map.owner_name.text == "Đất Nguyễn")
    assert(not map.action_button.visible)
    states["Bắc Giang"]["neighbors"] = ["Bắc Ninh"]
    assert(map._can_attack("Bắc Giang", "trinh", states))
    states["Bắc Ninh"]["burning"] = true
    map._update_fire_markers()
    assert(map.fire_markers.has("Bắc Ninh"))
    map._update_overview()
    assert(map.hot_spots.get_child_count() == 1 and map.hot_spots.get_child(0).text.contains("Bắc Ninh"))
    map._select_at(map._province_center("Bắc Ninh") * map.zoom + map.map_offset)
    assert(map.watch_button.visible)
    map._select_at(map._province_center("Hà Nội") * map.zoom + map.map_offset)
    assert(map.defend_button.visible)
    states["Bắc Ninh"]["owner"] = "trinh"
    map._select_at(map._province_center("Bắc Ninh") * map.zoom + map.map_offset)
    assert(map.owner_name.text == "Đất Trịnh")
    assert(map.action_button.visible and map.action_button.text.begins_with("ĐIỀU BINH"))
    map.campaign["player"]["travel"] = {"origin": "Hà Nội", "target": "Bắc Ninh", "departAt": 1000, "arriveAt": 5000}
    map._server_time_ms = 3000
    map._server_tick_ms = Time.get_ticks_msec()
    map._update_detail()
    assert(not map.action_button.visible)
    assert(map.status_label.text.contains("Đang hành quân"))
    assert(map._player_map_position().distance_to(map._province_center("Hà Nội").lerp(map._province_center("Bắc Ninh"), 0.5)) < 2.0)
    map.campaign["player"]["travel"] = null
    var before: float = map.zoom
    map._zoom_at(before * 1.25, map.map_area.size * 0.5)
    assert(map.zoom > before)
    map._fit_map()
    assert(map.zoom < before * 1.25)
    for province in map.provinces:
        var center: Vector2 = province["center"]
        map._select_at(center * map.zoom + map.map_offset)
        assert(map.province_name.text == province["name"])
    assert(map.source_label.text.contains("geoBoundaries"))
    assert(ResourceLoader.load("res://scenes/home.tscn") != null)
    root.size = Vector2i(1280, 720)
    await process_frame
    map._fit_map()
    assert(map.get_node("MapHeader").get_rect().end.x <= map.size.x)
    assert(map.detail.get_rect().end.x <= map.size.x)
    if "--capture-map" in OS.get_cmdline_user_args():
        map.selected_index = -1
        map._update_detail()
        map.selection_layer.queue_redraw()
        await process_frame
        assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/trinh-nguyen-map-1280x720.png")) == OK)
    map._zoom_at(0.8, map.map_area.size * 0.5)
    var drag_from := Vector2(640, 360)
    var offset_before: Vector2 = map.map_offset
    var mouse_down := InputEventMouseButton.new()
    mouse_down.button_index = MOUSE_BUTTON_LEFT
    mouse_down.pressed = true
    mouse_down.position = drag_from
    map._on_map_input(mouse_down)
    var mouse_move := InputEventMouseMotion.new()
    mouse_move.position = drag_from + Vector2(70, 40)
    map._on_map_input(mouse_move)
    assert(map.map_offset != offset_before)
    var mouse_up := InputEventMouseButton.new()
    mouse_up.button_index = MOUSE_BUTTON_LEFT
    mouse_up.position = mouse_move.position
    map._on_map_input(mouse_up)
    var zoom_before: float = map.zoom
    var wheel := InputEventMouseButton.new()
    wheel.button_index = MOUSE_BUTTON_WHEEL_UP
    wheel.pressed = true
    wheel.position = drag_from
    map._on_map_input(wheel)
    assert(map.zoom > zoom_before)
    var touch_a := InputEventScreenTouch.new()
    touch_a.index = 0
    touch_a.pressed = true
    touch_a.position = Vector2(400, 300)
    map._on_map_input(touch_a)
    offset_before = map.map_offset
    var swipe := InputEventScreenDrag.new()
    swipe.index = 0
    swipe.position = Vector2(450, 300)
    map._on_map_input(swipe)
    assert(map.map_offset != offset_before)
    offset_before = map.map_offset
    var emulated_mouse := InputEventMouseMotion.new()
    emulated_mouse.device = InputEvent.DEVICE_ID_EMULATION
    emulated_mouse.position = Vector2(500, 300)
    map._on_map_input(emulated_mouse)
    assert(map.map_offset == offset_before)
    var touch_b := InputEventScreenTouch.new()
    touch_b.index = 1
    touch_b.pressed = true
    touch_b.position = Vector2(600, 300)
    map._on_map_input(touch_b)
    zoom_before = map.zoom
    var pinch := InputEventScreenDrag.new()
    pinch.index = 1
    pinch.position = Vector2(650, 300)
    map._on_map_input(pinch)
    assert(map.zoom > zoom_before)
    touch_a.pressed = false
    map._on_map_input(touch_a)
    touch_b.pressed = false
    map._on_map_input(touch_b)
    root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
    root.content_scale_size = Vector2i.ZERO
    root.size = Vector2i(800, 450)
    await process_frame
    await process_frame
    map._fit_map()
    assert(map.zoom > 0 and map.zoom <= map.MAX_ZOOM)
    assert(map.get_node("MapHeader").get_rect().end.x <= map.size.x)
    assert(map.detail.get_rect().end.x <= map.size.x)
    assert(map.source_label.get_rect().end.x <= map.size.x)
    if "--capture-map" in OS.get_cmdline_user_args():
        map.selected_index = -1
        map._update_detail()
        map.selection_layer.queue_redraw()
        await process_frame
        assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/trinh-nguyen-map-800x450.png")) == OK)
        map._select_at(map._province_center("Hà Nội") * map.zoom + map.map_offset)
        await process_frame
        assert(map.detail.size.y >= 116)
        assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/trinh-nguyen-chi-tiet-800x450.png")) == OK)
        map._apply_campaign({"player": {"side": "", "province": "", "travel": null}, "provinces": states, "sides": {"trinh": 1, "nguyen": 2}, "serverTime": 1000})
        await process_frame
        assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/trinh-nguyen-chon-phe-800x450.png")) == OK)
    for phone_size in [Vector2i(320, 568), Vector2i(390, 844)]:
        root.size = phone_size
        map._apply_campaign({"player": {"side": "trinh", "province": "Hà Nội", "travel": null, "starterGiftClaimed": true, "foodKg": 5000}, "provinces": states, "sides": {"trinh": 1, "nguyen": 2}, "serverTime": 1000})
        map._select_at(map._province_center("Bắc Ninh") * map.zoom + map.map_offset)
        await process_frame
        await process_frame
        assert(map.detail.position.x >= 0)
        assert(map.detail.get_rect().end.x <= map.size.x)
        assert(map.detail.position.y >= map.get_node("ZoomControls").get_rect().end.y, "Detail %s overlaps tools %s at %s" % [map.detail.get_rect(), map.get_node("ZoomControls").get_rect(), phone_size])
        assert(map.watch_button.get_global_rect().end.x <= map.size.x)
        assert(map.get_node("ZoomControls/CampaignEstate").get_global_rect().end.x <= map.size.x)
        assert(map.action_button.get_global_rect().end.x <= map.size.x)
        assert(map.detail.get_rect().end.y <= map.size.y, "Province detail extends below screen")
        assert(not map.overview.visible, "Overview obscures phone map")
        assert(map.action_button.custom_minimum_size.y >= 44)
        if phone_size.x == 320:
            var touch := InputEventScreenTouch.new()
            touch.pressed = true
            touch.position = map.detail_scroll.get_global_rect().get_center()
            root.push_input(touch)
            await process_frame
            var swipe_detail := InputEventScreenDrag.new()
            swipe_detail.position = touch.position - Vector2(0, 80)
            swipe_detail.relative = Vector2(0, -80)
            root.push_input(swipe_detail)
            await process_frame
            touch.pressed = false
            touch.position = swipe_detail.position
            root.push_input(touch)
            await process_frame
            assert(map.detail_scroll.scroll_vertical > 0, "Phone swipe did not scroll province actions")
            map.detail_scroll.scroll_vertical = 0
        if "--capture-map" in OS.get_cmdline_user_args():
            assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/campaign-map-%dx%d.png" % [phone_size.x, phone_size.y])) == OK)
    map.campaign.player["defeat"] = {"province":"Hà Nội", "role":"defend"}
    map._update_detail()
    assert(map.assault_button.visible and map.assault_button.text == "DƯỠNG QUÂN")
    assert(not map.retreat_button.visible and not map.faction_overlay.visible)
    map.detail.find_child("CloseProvince", true, false).pressed.emit()
    assert(not map.detail.visible and map.selected_index == -1)
    var second_map = load("res://scenes/north_map.tscn").instantiate()
    second_map.auto_refresh = false
    root.add_child(second_map)
    await process_frame
    assert(not second_map.faction_overlay.visible, "Re-entering campaign flashed faction choice while loading")
    second_map._apply_campaign(map.campaign.duplicate(true))
    assert(not second_map.faction_overlay.visible, "Chosen faction was offered again")
    second_map.queue_free()
    assert(map.get_node("MapHeader/HeaderRow/CampaignHeroes").text == "TƯỚNG")
    assert(FileAccess.get_file_as_string("res://scenes/home.gd").contains("CHIẾN DỊCH"))
    print("test_north_map: PASS")
    quit()
