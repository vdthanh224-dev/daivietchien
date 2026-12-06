extends RefCounted

var target: ScrollContainer
var pointer := -2
var origin := Vector2.ZERO
var start_offset := Vector2.ZERO
var dragging := false
var finished_msec := -1000

func update(event: InputEvent, under_pointer: ScrollContainer) -> bool:
	if event is InputEventMouse and event.device == InputEvent.DEVICE_ID_EMULATION:
		return dragging and event is InputEventMouseMotion
	var id := -1
	var point: Vector2
	var pressed := false
	var moving := false
	if event is InputEventScreenTouch or event is InputEventScreenDrag:
		id = event.index
		point = event.position
		moving = event is InputEventScreenDrag
		pressed = not moving and event.pressed
	elif event is InputEventMouseMotion or (event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT):
		point = event.position
		moving = event is InputEventMouseMotion
		pressed = not moving and event.pressed
	else:
		return false
	if pressed:
		if pointer == -2 and is_instance_valid(under_pointer):
			target = under_pointer
			pointer = id
			origin = point
			start_offset = Vector2(target.scroll_horizontal, target.scroll_vertical)
			dragging = false
		return false
	if pointer != id:
		return false
	if not moving or not is_instance_valid(target) or not target.is_visible_in_tree():
		if dragging:
			finished_msec = Time.get_ticks_msec()
		pointer = -2
		dragging = false
		target = null
		return false
	var delta := origin - point
	var h := target.get_h_scroll_bar()
	var v := target.get_v_scroll_bar()
	if target.horizontal_scroll_mode == ScrollContainer.SCROLL_MODE_DISABLED or h.max_value <= h.page:
		delta.x = 0
	if target.vertical_scroll_mode == ScrollContainer.SCROLL_MODE_DISABLED or v.max_value <= v.page:
		delta.y = 0
	if not dragging and delta.length() > 8:
		dragging = true
		target.propagate_notification(Control.NOTIFICATION_SCROLL_BEGIN)
	if dragging:
		target.scroll_horizontal = roundi(start_offset.x + delta.x)
		target.scroll_vertical = roundi(start_offset.y + delta.y)
	return dragging
