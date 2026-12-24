extends SceneTree

func _initialize() -> void:
	call_deferred("_run")
	create_timer(30).timeout.connect(func(): quit(1))

func _run() -> void:
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	root.get_node("AuthManager").disable_session_save = true
	var board = load("res://scenes/battle_2v2.tscn").instantiate()
	root.add_child(board)
	await process_frame
	var cards := [
		{"id":"a", "name":"Trảm", "rank":1, "suit":"Heart", "category":1},
		{"id":"b", "name":"Đỡ", "rank":2, "suit":"Spade", "category":1},
		{"id":"c", "name":"Chiến Mã", "rank":3, "suit":"Club", "category":1}
	]
	for dimensions in [Vector2i(640, 360), Vector2i(915, 412), Vector2i(1280, 720)]:
		root.size = dimensions
		await process_frame
		board._show_drum_reveal_modal(2, cards)
		_assert_popup_inside(board.drum_reveal_modal, "Drum reveal", dimensions)
		board.drum_reveal_modal.hide()
		board._show_doi_do_modal()
		_assert_popup_inside(board.doi_do_modal, "Dời Đô", dimensions)
		board.doi_do_modal.hide()
		board._show_muu_dinh_modal(cards)
		_assert_popup_inside(board.muu_dinh_modal, "Mưu Định", dimensions)
		board.muu_dinh_modal.hide()
		board._show_phong_duyen_modal(cards, true, true)
		_assert_popup_inside(board.phong_duyen_modal, "Phòng Duyên", dimensions)
		board.phong_duyen_modal.hide()
	board.queue_free()
	print("PASS responsive battle card choice popups")
	quit()

func _assert_popup_inside(popup: Control, label: String, dimensions: Vector2i) -> void:
	await process_frame
	var panels := popup.find_children("*", "PanelContainer", true, false)
	var panel := panels[0] as Control if not panels.is_empty() else null
	if panel == null:
		push_error("%s panel missing" % label)
		quit(1)
		return
	if not Rect2(Vector2.ZERO, Vector2(dimensions)).encloses(panel.get_global_rect()):
		push_error("%s panel exceeds %s: %s" % [label, dimensions, panel.get_global_rect()])
		quit(1)
		return
