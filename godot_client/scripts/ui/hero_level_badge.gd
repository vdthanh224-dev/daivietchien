extends Label

const TINTS := [Color("#d9aa72"), Color("#d8e6ed"), Color("#86e6b6"), Color("#8dcaff"), Color("#d8adff"), Color("#ffabc9"), Color("#ffe08b"), Color("#ffba70"), Color("#a3fff1"), Color("#fff0b0")]
const METALS := ["Đồng", "Bạc", "Ngọc bích", "Lam ngọc", "Tử tinh", "Hồng ngọc", "Hoàng kim", "Xích kim", "Thiên ngọc", "Đế kim"]
static var shine_shader: Shader
var level := 0
var owned := false
var _clock := 0.0
var _motion := true
var _seal: StyleBoxFlat

func _init() -> void:
	name = "HeroStatus"
	custom_minimum_size = Vector2(92, 28)
	horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_theme_font_size_override("font_size", 15)
	add_theme_color_override("font_color", Color.WHITE)
	add_theme_color_override("font_outline_color", Color("#10241f"))
	add_theme_constant_override("outline_size", 4)
	if shine_shader == null:
		shine_shader = Shader.new()
		shine_shader.code = """shader_type canvas_item;
uniform vec4 tint : source_color = vec4(1.0);
uniform float rank = 1.0;
uniform float width = 92.0;
uniform bool motion = true;
varying vec2 pixel;
void vertex() { pixel = VERTEX; }
void fragment() {
 float time = motion ? TIME : 0.0;
 float phase = fract(time / (8.5 - rank * 0.5));
 float band = exp(-pow((pixel.x + pixel.y * 0.45 - (phase * 1.6 - 0.3) * width) / 11.0, 2.0));
 if (rank >= 8.0) {
  float echo = exp(-pow((pixel.x + pixel.y * 0.45 - (phase * 1.6 - 0.5) * width) / 5.0, 2.0));
  band = max(band, echo * 0.65);
 }
 float metal = 0.84 + 0.16 * sin(pixel.y * 0.55);
 vec3 light = mix(tint.rgb, vec3(1.0, 0.99, 0.91), band * 0.95);
 COLOR.rgb *= light * (metal + band * (0.25 + rank * 0.045));
}"""
	material = ShaderMaterial.new()
	material.shader = shine_shader
	resized.connect(func(): material.set_shader_parameter("width", size.x))
	set_process(false)

func set_level(is_owned: bool, hero_level: int) -> void:
	var next := clampi(hero_level, 1, 10)
	if owned == is_owned and level == next: return
	owned = is_owned
	level = next
	text = "Level %d" % level if owned else "Chưa sở hữu"
	tooltip_text = "%s · %s" % [text, METALS[level - 1]] if owned else text
	var tint: Color = TINTS[level - 1] if owned else Color("#aebcb4")
	material.set_shader_parameter("tint", tint)
	material.set_shader_parameter("rank", level if owned else 0)
	_motion = not AudioManager.reduced_motion
	material.set_shader_parameter("motion", owned and _motion)
	add_theme_color_override("font_shadow_color", Color(tint, 0.12 + level * 0.05) if owned else Color.TRANSPARENT)
	add_theme_constant_override("shadow_outline_size", 1 + level / 3 if owned else 0)
	var seal := StyleBoxFlat.new()
	seal.bg_color = Color("#102b25f5")
	seal.border_color = tint.darkened(0.35)
	seal.set_border_width_all(1)
	seal.set_corner_radius_all(4)
	seal.content_margin_left = 7
	seal.content_margin_right = 7
	seal.shadow_color = Color(tint, 0.08 + level * 0.02) if owned else Color.TRANSPARENT
	seal.shadow_size = 1 + level / 3 if owned else 0
	_seal = seal
	get_parent().add_theme_stylebox_override("panel", seal)
	set_process(owned and is_visible_in_tree())
	queue_redraw()

func _notification(what: int) -> void:
	if what == NOTIFICATION_VISIBILITY_CHANGED:
		set_process(owned and is_visible_in_tree())

func _process(delta: float) -> void:
	_clock += delta
	if _clock < 0.06: return
	_clock = 0.0
	var changed := _motion == AudioManager.reduced_motion
	_motion = not AudioManager.reduced_motion
	material.set_shader_parameter("motion", _motion)
	if level >= 3 and (_motion or changed):
		var pulse := 0.5 + 0.5 * sin(Time.get_ticks_msec() / 1400.0) if _motion else 0.5
		_seal.shadow_color.a = 0.08 + level * 0.02 + pulse * level * 0.02
		queue_redraw()

func _draw() -> void:
	if not owned: return
	var tint: Color = TINTS[level - 1]
	draw_line(Vector2(0, size.y - 1), Vector2(size.x, size.y - 1), Color(tint, 0.65), 1)
	if level < 3: return
	var time := Time.get_ticks_msec() / 1000.0 if _motion else 0.0
	for index in range(1 + level / 3):
		var x := 5.0 + fmod(index * 29.0 + level * 7.0, maxf(1, size.x - 10))
		var center := Vector2(x, 3.0 if index % 2 == 0 else size.y - 3)
		var pulse := pow(maxf(0, sin(time * (1.1 + level * 0.12) + index * 2.3)), 6) if _motion else 0.45
		var radius := 1.5 + pulse * (1.5 + level * 0.14)
		if level >= 7:
			draw_circle(center, radius * 1.8, Color(tint, pulse * 0.12))
		draw_line(center - Vector2(radius, 0), center + Vector2(radius, 0), Color(tint, 0.3 + pulse * 0.7), 1, true)
		draw_line(center - Vector2(0, radius), center + Vector2(0, radius), Color(tint, 0.3 + pulse * 0.7), 1, true)
		if level >= 9:
			for diagonal in [Vector2(0.6, 0.6), Vector2(0.6, -0.6)]:
				draw_line(center - diagonal * radius, center + diagonal * radius, Color.WHITE * Color(tint, pulse * 0.65), 1, true)

class GildedFrame extends Control:
	var level := 1
	var owned := true
	var selected := false

	func _init(hero_level: int = 1, is_owned: bool = true) -> void:
		level = clampi(hero_level, 1, 10)
		owned = is_owned
		name = "GildedFrame"
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		resized.connect(queue_redraw)

	func set_level(is_owned: bool, hero_level: int) -> void:
		owned = is_owned
		level = clampi(hero_level, 1, 10)
		queue_redraw()

	func set_selected(value: bool) -> void:
		selected = value
		queue_redraw()

	func _draw() -> void:
		if size.x < 20 or size.y < 20: return
		var gold := Color("#d3b474") if owned else Color("#777968")
		var accent: Color = TINTS[level - 1] if owned else Color("#84988c")
		for index in range(5):
			var colors := [Color("#071c16"), gold.darkened(0.6), gold, Color("#fff0be"), gold.darkened(0.55)]
			var inset := float(index + 1)
			var border := Rect2(Vector2.ONE * inset, size - Vector2.ONE * inset * 2)
			draw_rect(border, colors[index] if owned else colors[index].darkened(0.2), false, 1)
		draw_rect(Rect2(Vector2(8, 8), size - Vector2(16, 16)), Color(accent, 0.85 if selected else 0.3), false, 1)
		var length := minf(22, size.x * 0.16)
		for corner in [Vector2(6, 6), Vector2(size.x - 6, 6), size - Vector2(6, 6), Vector2(6, size.y - 6)]:
			var direction := Vector2(1 if corner.x < size.x / 2 else -1, 1 if corner.y < size.y / 2 else -1)
			draw_polyline(PackedVector2Array([corner + Vector2(length * direction.x, 0), corner, corner + Vector2(0, length * direction.y)]), gold, 2, true)
			var center: Vector2 = corner + direction * 5
			draw_colored_polygon(PackedVector2Array([center + Vector2(0, -3), center + Vector2(3, 0), center + Vector2(0, 3), center + Vector2(-3, 0)]), accent)
		var crest := Vector2(size.x / 2, 5)
		draw_colored_polygon(PackedVector2Array([crest + Vector2(-9, 0), crest + Vector2(0, -4), crest + Vector2(9, 0), crest + Vector2(0, 5)]), gold.darkened(0.4))
		draw_circle(crest, 2, accent)
		if selected:
			draw_rect(Rect2(Vector2.ONE, size - Vector2(2, 2)), Color("#fff1b7"), false, 2)
