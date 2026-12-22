extends SceneTree

# godot --headless --path . --script res://scripts/test_hero_level_style.gd -- --screenshot-test-offline
# Omit --headless and add --capture-levels to render the ten cosmetic tiers.
var Badge: GDScript

func _initialize() -> void:
	call_deferred("_check")
	create_timer(15).timeout.connect(func(): quit(1))

func _check() -> void:
	assert("--screenshot-test-offline" in OS.get_cmdline_user_args())
	Badge = load("res://scripts/ui/hero_level_badge.gd")
	root.get_node("AuthManager").disable_session_save = true
	var audio = root.get_node("AudioManager")
	var previous_motion: bool = audio.reduced_motion
	audio.reduced_motion = false
	var page := Control.new()
	page.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(page)
	var bg := ColorRect.new()
	bg.color = Color("#0c201b")
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	page.add_child(bg)
	var title := Label.new()
	title.text = "ĐẠI VIỆT CHIẾN · 10 BẬC HIỆU ỨNG LEVEL"
	title.position = Vector2(34, 16)
	title.add_theme_font_size_override("font_size", 26)
	title.add_theme_color_override("font_color", Color("#f5dba4"))
	page.add_child(title)
	var badges: Array = []
	var colors: Array = []
	for tier in range(1, 11):
		var card := Panel.new()
		card.position = Vector2(34 + (tier - 1) % 5 * 246, 68 + (tier - 1) / 5 * 315)
		card.size = Vector2(228, 292)
		var fill := StyleBoxFlat.new()
		fill.bg_color = Color("#14382c")
		card.add_theme_stylebox_override("panel", fill)
		page.add_child(card)
		var art := TextureRect.new()
		art.texture = root.get_node("HeroDatabase").get_skin_texture(1, "default")
		art.position = Vector2(12, 12)
		art.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		art.size = Vector2(204, 200)
		card.add_child(art)
		var chip := PanelContainer.new()
		chip.position = Vector2(55, 216)
		card.add_child(chip)
		var badge = Badge.new()
		chip.add_child(badge)
		badge.set_level(true, tier)
		badges.append(badge)
		assert(badge.text == "Level %d" % tier)
		var tint: Color = badge.material.get_shader_parameter("tint")
		assert(not colors.has(tint), "Each Level must have its own metal tint")
		colors.append(tint)
		assert(badge.material.get_shader_parameter("rank") == tier)
		var caption := Label.new()
		caption.text = Badge.METALS[tier - 1]
		caption.position = Vector2(12, 256)
		caption.size.x = 204
		caption.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		caption.add_theme_color_override("font_color", tint)
		card.add_child(caption)
		var rim = Badge.GildedFrame.new(tier)
		rim.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		card.add_child(rim)
		assert(rim.mouse_filter == Control.MOUSE_FILTER_IGNORE)
	await process_frame
	assert(badges[0].material != badges[9].material, "Level uniforms must not bleed between heroes")
	for badge in badges:
		audio.reduced_motion = true
		badge._process(0.1)
		assert(not badge.material.get_shader_parameter("motion"))
		audio.reduced_motion = false
		badge._process(0.1)
		assert(badge.material.get_shader_parameter("motion"))
	badges[0].set_level(false, 1)
	assert(badges[0].text == "Chưa sở hữu" and not badges[0].is_processing())
	badges[0].set_level(true, 1)
	badges[9].get_parent().hide()
	assert(not badges[9].is_processing())
	badges[9].get_parent().show()
	assert(badges[9].is_processing())
	badges[9].set_level(true, 99)
	assert(badges[9].level == 10)
	badges[0].set_level(true, -5)
	assert(badges[0].level == 1)
	if "--capture-levels" in OS.get_cmdline_user_args():
		await create_timer(0.6).timeout
		await RenderingServer.frame_post_draw
		assert(root.get_texture().get_image().save_png("res://.review/hero-levels-1-10.png") == OK)
	page.queue_free()
	await process_frame
	audio.reduced_motion = previous_motion
	print("PASS ten Level styles, independent colors, reduced motion, hidden badges and unowned state")
	quit()
