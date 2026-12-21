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
    assert(estate.slots[1].button.disabled and estate.slots[1].button.text == "ĐANG LỚN")
    assert(estate.slots[1].info.text.contains("25 kg lúa/giờ"))
    assert(estate.food_label.text == "Kho: 50 kg lúa")
    assert(estate.harvest_all.disabled and estate.pending_label.text.ends_with("0 kg"))
    estate._received_at -= 3600000
    estate._update_slots()
    assert(estate.food_label.text == "Kho: 50 kg lúa", "Unharvested rice entered warehouse")
    assert(estate.slots[1].amount.text == "25 kg" and not estate.slots[1].button.disabled)
    assert(estate.slots[1].state.text.contains("Lv.1 · SẴN SÀNG") and not estate.harvest_all.disabled)
    assert(estate.slots[1].art.texture == estate.RIPE)
    for i in range(4):
        reply.estate.fields[i] = {"level":1, "riceAt":1000000}
    estate._apply_reply(reply.duplicate(true))
    assert(estate.food_label.text == "Kho: 50 kg lúa" and estate.yield_label.text.ends_with("+100 kg/giờ"))
    for field in reply.estate.fields: field["storedKg"] = 25
    estate._apply_reply(reply.duplicate(true))
    assert(estate.pending_label.text.ends_with("100 kg"))
    assert(estate.slots[1].title.text == "Thửa ruộng")
    assert(estate.slots[1].upgrade.disabled and estate.slots[1].upgrade_info.text.contains("Biệt Viện Lv.2"))
    reply.estate.villa.level = 2
    estate._apply_reply(reply.duplicate(true))
    assert(not estate.slots[1].upgrade.disabled and estate.slots[1].upgrade_info.text.contains("1 phút"))
    reply.estate.fields[0] = {"level":2,"riceAt":1000000,"storedKg":25,"riceRemainder":3000000}
    estate._apply_reply(reply.duplicate(true))
    assert(estate.slots[1].info.text.contains("28 kg lúa/giờ"))
    estate._received_at -= 60000
    estate._update_slots()
    assert(estate.slots[1].amount.text == "26 kg")
    reply.estate.fields[0] = {"level":15,"riceAt":1000000,"storedKg":25}
    reply.estate.villa.level = 15
    estate._apply_reply(reply.duplicate(true))
    assert(estate.slots[1].info.text.contains("67 kg lúa/giờ") and estate.slots[1].upgrade.disabled)
    assert(estate.slots[0].button.disabled and estate.slots[0].button.text == "ĐẠT CẤP TỐI ĐA")
    reply.estate.fields[0] = {"level":1,"riceAt":1000000,"storedKg":25}
    reply.estate.villa.level = 2
    reply.estate.fields[0]["job"] = {"level":2,"startedAt":1000000,"finishAt":1060000,"cost":5000}
    estate._apply_reply(reply.duplicate(true))
    estate._received_at -= 30000
    estate._update_slots()
    assert(estate.slots[1].progress.value >= 0.5 and estate.slots[1].progress.value < 0.6)
    assert(estate.slots[1].upgrade.disabled and not estate.slots[1].button.disabled, "Upgrade blocked harvesting")
    reply.estate.fields[0].erase("job")
    estate._apply_reply(reply.duplicate(true))
    estate._busy = true
    estate._update_slots()
    assert(estate.harvest_all.disabled)
    for slot in estate.slots: assert(slot.button.disabled)
    estate._busy = false
    for i in range(1, 4):
        reply.estate.fields[i] = {"level":0}
    reply.availableSilver = 1000
    estate._apply_reply(reply.duplicate(true))
    assert(estate.slots[0].button.disabled)
    assert(not estate.slots[1].button.disabled, "Harvest must not require silver")
    for i in range(2, 5): assert(estate.slots[i].button.disabled)
    reply.availableSilver = 45000
    # Mixed states make the screenshot representative of a real estate.
    reply.estate.villa = {"level":5}
    reply.estate.fields[0] = {"level":3,"riceAt":1000000,"storedKg":25}
    reply.estate.fields[1] = {"level":1,"riceAt":1000000,"storedKg":12}
    reply.estate.fields[2] = {"level":1,"riceAt":1000000}
    reply.estate.fields[2]["job"] = {"level":2,"startedAt":1000000,"finishAt":1060000,"cost":5000}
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
        var dock_rect: Rect2 = estate.harvest_all.get_global_rect()
        assert(dock_rect.position.y >= 0 and dock_rect.end.y <= dimensions.y and dock_rect.end.x <= dimensions.x, "Harvest dock left the screen")
        if dimensions == Vector2i(390, 844):
            var touch := InputEventScreenTouch.new()
            touch.position = scroll.get_global_rect().get_center()
            touch.pressed = true
            root.push_input(touch)
            await process_frame
            for step in range(4):
                var drag := InputEventScreenDrag.new()
                drag.position = touch.position - Vector2(0, (step + 1) * 20)
                drag.relative = Vector2(0, -20)
                root.push_input(drag)
                await process_frame
            touch.pressed = false
            touch.position -= Vector2(0, 80)
            root.push_input(touch)
            await process_frame
            assert(scroll.scroll_vertical > 0, "Phone touch did not scroll estate")
        scroll.scroll_vertical = 10000
        await process_frame
        assert(scroll.scroll_vertical > 0 if dimensions.y <= 568 else true)
        scroll.scroll_vertical = 0
        if "--capture-estate" in OS.get_cmdline_user_args():
            await RenderingServer.frame_post_draw
            assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/estate-%dx%d.png" % [dimensions.x, dimensions.y])) == OK)
    var audio = root.get_node("AudioManager")
    var old_motion: bool = audio.reduced_motion
    audio.reduced_motion = true
    estate._harvest_feedback(37, [0, 1])
    assert(estate.toast.visible and estate.toast.text.contains("37 kg"))
    assert(estate.find_children("HarvestGrain", "", false, false).is_empty())
    audio.reduced_motion = false
    estate._harvest_feedback(37, [0, 1])
    await create_timer(1).timeout
    assert(estate.find_children("HarvestGrain", "", false, false).is_empty(), "Harvest animation leaked nodes")
    estate._toast_until = 0
    estate._process(0.2)
    assert(not estate.toast.visible)
    audio.reduced_motion = old_motion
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
    print("PASS estate builds, pending/warehouse separation, harvest states, busy buttons, animation cleanup, wallet spending and phone layouts")
    quit()
