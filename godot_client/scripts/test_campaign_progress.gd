extends SceneTree

func _initialize() -> void:
    call_deferred("_run")
    create_timer(30).timeout.connect(func(): quit(1))

func _run() -> void:
    assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
    root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
    root.content_scale_size = Vector2i.ZERO
    var score = load("res://scenes/campaign_renown.tscn").instantiate()
    score.auto_refresh = false
    root.add_child(score)
    await process_frame
    var entries: Array = []
    for i in range(100): entries.append({"rank":i + 1, "name":"Người chơi tên dài %d" % i, "points":4700 - i * 47, "self":i == 2})
    var prizes := [{"from":1,"to":1,"silver":20000,"foodKg":2000},{"from":2,"to":2,"silver":15000,"foodKg":1500},{"from":3,"to":3,"silver":12000,"foodKg":1200},{"from":4,"to":10,"silver":8000,"foodKg":800},{"from":11,"to":50,"silver":4000,"foodKg":400},{"from":51,"to":100,"silver":2000,"foodKg":200}]
    score._apply_reply({"serverTime":1000000,"renown":{"rank":3,"points":4606,"total":8500,"participants":100,"endsAt":1000000 + 345600000,"entries":entries,"prizes":prizes,"lastReward":{"rank":2,"silver":15000,"foodKg":1500}}})
    assert(score.rows.get_child_count() == 100 and score.prizes.get_child_count() == 9)
    assert(score.summary.text.contains("Hạng #3") and score.countdown.text.contains("4 ngày"))
    for dimensions in [Vector2i(320,568),Vector2i(390,844),Vector2i(640,360),Vector2i(1280,720)]:
        root.size = dimensions
        for frame in range(5): await process_frame
        for tab in range(2):
            score.tabs.current_tab = tab
            for frame in range(3): await process_frame
            var scroll: ScrollContainer = score.tabs.get_current_tab_control()
            assert(scroll.size.y >= 60, "Leaderboard has no readable area")
            assert(scroll.get_h_scroll_bar().max_value <= scroll.size.x + 1, "Leaderboard overflows horizontally")
            var rect: Rect2 = score.refresh.get_global_rect()
            assert(rect.end.y <= dimensions.y + 1 and rect.end.x <= dimensions.x + 1, "Leaderboard controls left screen")
            if tab == 0 and dimensions.x == 390:
                await _swipe(scroll)
                assert(scroll.scroll_vertical > 0, "Leaderboard did not scroll on touch")
            scroll.scroll_vertical = 0
            if "--capture-progress" in OS.get_cmdline_user_args():
                await RenderingServer.frame_post_draw
                assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/campaign-renown-%d-%dx%d.png" % [tab,dimensions.x,dimensions.y])) == OK)
    score._apply_reply({"renown":{"entries":[],"prizes":prizes}})
    assert(score.rows.get_child_count() == 1 and score.summary.text.contains("Chưa xếp hạng"))
    score.queue_free()
    await process_frame
    var estate = load("res://scenes/estate.tscn").instantiate()
    estate.auto_refresh = false
    root.add_child(estate)
    await process_frame
    estate._apply_reply({"estate":{"villa":{"level":2},"fields":[{"level":1,"riceAt":1000000},{"level":0},{"level":0},{"level":0}]},"attributes":{"force":75,"intellect":75,"politics":100,"command":100},"serverTime":1000000,"availableSilver":50000,"foodKg":500})
    assert(estate.attribute_values.force.text == "75" and estate.attribute_values.command.text == "100")
    assert(estate.attribute_effects.force.text.contains("3") and estate.attribute_effects.intellect.text.contains("+1"))
    assert(estate.attribute_effects.politics.text.contains("133") and estate.attribute_effects.command.text.contains("+1"))
    assert(estate.slots[1].info.text.contains("33,33"))
    for dimensions in [Vector2i(320,568),Vector2i(390,844),Vector2i(640,360),Vector2i(1280,720)]:
        root.size = dimensions
        for frame in range(5): await process_frame
        if dimensions.x == 1280:
            assert(estate.attributes_panel.get_global_rect().end.x <= estate.slots[0].panel.global_position.x, "Villa should sit right of attributes")
        estate._show_attribute_help()
        for frame in range(5): await process_frame
        var rect: Rect2 = estate.attribute_help_panel.get_global_rect()
        assert(rect.position.x >= 0 and rect.position.y >= 0 and rect.end.x <= dimensions.x + 1 and rect.end.y <= dimensions.y + 1, "Attribute help overflows screen: %s in %s" % [rect, dimensions])
        var close: Button = estate.find_child("CloseAttributeHelp", true, false)
        assert(close.get_global_rect().end.y <= dimensions.y and close.size.y >= 44, "Help close button is unreachable")
        if dimensions.x == 390:
            await _swipe(estate.attribute_help_scroll)
            assert(estate.attribute_help_scroll.scroll_vertical > 0, "Attribute explanation did not scroll")
        estate.attribute_help_scroll.scroll_vertical = 0
        if "--capture-progress" in OS.get_cmdline_user_args():
            await RenderingServer.frame_post_draw
            assert(root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://.review/estate-help-%dx%d.png" % [dimensions.x,dimensions.y])) == OK)
        close.pressed.emit()
        assert(not estate.attribute_help.visible)
    estate.queue_free()
    await process_frame
    print("PASS renown ranks, rewards, empty state, phone scroll/layout and estate attribute values/help")
    quit(0)

func _swipe(scroll: ScrollContainer) -> void:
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
