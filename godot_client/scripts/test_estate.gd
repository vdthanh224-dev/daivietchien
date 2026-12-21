extends SceneTree

func _initialize() -> void:
    call_deferred("_run")
    create_timer(30).timeout.connect(func(): quit(1))

func _run() -> void:
    assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
    var estate = load("res://scenes/estate.tscn").instantiate()
    estate.auto_refresh = false
    root.add_child(estate)
    await process_frame
    var reply := {"estate":{"villa":{"level":0}, "fields":[{"level":0}, {"level":0}, {"level":0}, {"level":0}]}, "availableSilver":50000, "serverTime":1000000}
    estate._apply_reply(reply.duplicate(true))
    assert(estate.slots.size() == 5)
    assert(estate.slots[0].button.icon != null and not estate.slots[0].button.disabled)
    assert(estate.slots[0].info.text.contains("5.000 Bạc") and estate.slots[0].info.text.contains("2 giây"))
    for i in range(1, 5):
        assert(estate.slots[i].button.disabled and estate.slots[i].info.text.contains("Biệt Viện Lv.1"))
    reply.estate.villa["job"] = {"level":1, "startedAt":1000000, "finishAt":1002000, "cost":5000}
    estate._apply_reply(reply.duplicate(true))
    assert(estate.slots[0].button.disabled and estate.slots[0].progress.visible)
    assert(estate.slots[0].button.text == "ĐANG XÂY")
    estate._received_at -= 1000
    estate._update_slots()
    assert(estate.slots[0].progress.value >= 0.5 and estate.slots[0].progress.value < 0.9)
    reply.estate.villa = {"level":1}
    reply.availableSilver = 45000
    estate._apply_reply(reply.duplicate(true))
    assert(estate.slots[0].title.text == "Biệt Viện Lv.1")
    assert(estate.slots[0].info.text.contains("10.000 Bạc"))
    for i in range(1, 5):
        assert(not estate.slots[i].button.disabled and estate.slots[i].button.icon != null)
        assert(estate.slots[i].info.text.contains("2.500 Bạc"))
    reply.estate.fields[0] = {"level":1, "riceAt":1000000}
    reply["foodKg"] = 50
    estate._apply_reply(reply.duplicate(true))
    assert(estate.slots[1].button.disabled and estate.slots[1].button.text == "ĐÃ XÂY")
    assert(estate.slots[1].info.text.contains("25 kg lúa/giờ"))
    assert(estate.food_label.text == "Lúa: 50 kg · +25 kg/giờ")
    estate._received_at -= 3600000
    estate._update_slots()
    assert(estate.food_label.text == "Lúa: 75 kg · +25 kg/giờ", "Rice estimate did not progress with server time")
    for i in range(4):
        reply.estate.fields[i] = {"level":1, "riceAt":1000000}
    estate._apply_reply(reply.duplicate(true))
    assert(estate.food_label.text == "Lúa: 50 kg · +100 kg/giờ")
    for i in range(1, 4):
        reply.estate.fields[i] = {"level":0}
    reply.availableSilver = 1000
    estate._apply_reply(reply.duplicate(true))
    for slot in estate.slots:
        assert(slot.button.disabled)
    reply.availableSilver = 45000
    estate._apply_reply(reply.duplicate(true))
    root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
    root.content_scale_size = Vector2i.ZERO
    for dimensions in [Vector2i(320, 568), Vector2i(390, 844), Vector2i(640, 360), Vector2i(1280, 720)]:
        root.size = dimensions
        for frame in range(5): await process_frame
        assert(estate.field_grid.columns == (1 if dimensions.x < 380 else (2 if dimensions.x < 900 else 4)))
        for slot in estate.slots:
            var rect: Rect2 = slot.panel.get_global_rect()
            assert(rect.position.x >= 0 and rect.end.x <= dimensions.x + 1, "Estate building extends beyond screen")
            assert(slot.button.size.y >= 44)
        var scroll: ScrollContainer = estate.find_child("EstateScroll", true, false)
        assert(scroll.get_h_scroll_bar().max_value <= scroll.size.x + 1, "Estate requires horizontal scrolling")
        scroll.scroll_vertical = 10000
        await process_frame
        assert(scroll.scroll_vertical > 0 if dimensions.y <= 568 else true)
        scroll.scroll_vertical = 0
        if "--capture-estate" in OS.get_cmdline_user_args():
            await RenderingServer.frame_post_draw
            assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/estate-%dx%d.png" % [dimensions.x, dimensions.y])) == OK)
    # Server expense deltas must remain negative when loaded/saved by the client.
    var auth = root.get_node("AuthManager")
    auth.disable_session_save = true
    auth.current_silver = 50000
    auth.guild_wallet = {"silver":0,"shards":{}}
    auth.apply_guild_wallet({"silver":-5000,"shards":{}}, 0)
    assert(auth.current_silver == 45000 and auth.guild_wallet.silver == -5000)
    auth.apply_guild_wallet({"silver":-5000,"shards":{}}, 0)
    assert(auth.current_silver == 45000, "Repeated estate reply spent twice")
    auth.apply_guild_wallet({"silver":-15000,"shards":{}}, 0)
    assert(auth.current_silver == 35000)
    estate.queue_free()
    await process_frame
    print("PASS estate hammer, costs, rice production display, build countdown, wallet spending and phone layouts")
    quit()
