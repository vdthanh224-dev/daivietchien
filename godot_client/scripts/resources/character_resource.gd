class_name CharacterResource
extends Resource

enum Faction {
	HONG_BANG = 0,
	THANG_LONG = 1,
	DONG_A = 2,
	CAN_DAI = 3
}

@export var hero_id: String = ""
@export var hero_name: String = ""
@export var title: String = ""
@export var faction: Faction = Faction.HONG_BANG
@export var max_hp: int = 440
@export var tuoi_tho: int = 40
@export var vo_luc: int = 70
@export var tri_luc: int = 50
@export var chinh_tri: int = 50
@export var thong_soai: int = 50
@export var avatar: Texture2D = null
@export var skills: Array[Dictionary] = [] # [{ "name": "Kỹ năng", "desc": "...", "type": "Chủ động" }]

func get_faction_name() -> String:
	match faction:
		Faction.HONG_BANG: return "Hồng Bàng"
		Faction.THANG_LONG: return "Thăng Long"
		Faction.DONG_A: return "Đông A"
		Faction.CAN_DAI: return "Cận Đại"
		_: return "Không rõ"

func get_faction_color() -> Color:
	match faction:
		Faction.HONG_BANG: return Color(0.15, 0.85, 0.55, 1.0)
		Faction.THANG_LONG: return Color(0.15, 0.75, 0.95, 1.0)
		Faction.DONG_A: return Color(0.95, 0.45, 0.2, 1.0)
		Faction.CAN_DAI: return Color(0.98, 0.72, 0.25, 1.0)
		_: return Color(0.85, 0.85, 0.85, 1.0)
