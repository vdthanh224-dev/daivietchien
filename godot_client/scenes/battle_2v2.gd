extends Control

const CardUIScene = preload("res://scenes/components/card_ui.tscn")
const GeneralAvatarScene = preload("res://scenes/components/general_avatar_ui.tscn")
const DynastyRoleInfo = preload("res://scripts/dynasty_roles.gd")
const AI_CARD_PLAY_DELAY: float = 1.5
const AI_TURN_WATCHDOG_TIMEOUT: float = 60.0
const IRON_CHAIN_DESCRIPTION := "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới."
const HERO_SKILL_ACTIONS := {
	"CO_BIEN_TRIGGERED": {"name": "Cơ Biến"},
	"LIEN_CHAU_TRIGGERED": {"name": "Liên Châu"},
	"XUNG_VUONG_DISCARD_PROMPT": {"name": "Xưng Vương"},
	"PHU_TRAN_DRAW": {"name": "Phù Trấn"},
	"UAT_KHI_DRAW": {"name": "Uất Khí"},
	"UAT_KHI_TRIGGERED": {"name": "Uất Khí"},
	"TRIEU_DANG_DESTROY": {"name": "Triều Dâng"},
	"LAP_LANG_DRAW": {"name": "Lập Làng"},
	"THU_MUC_PROMPT": {"name": "Thủ Mục"},
	"THU_MUC_REDUCED": {"name": "Thủ Mục"},
	"TRINH_LIET_STEAL": {"name": "Trinh Liệt"},
	"BAT_NA_TRIGGERED": {"name": "Bát Nạ"},
	"TRAN_TIEN_DRAW": {"name": "Trận Tiền"},
	"TRAN_TIEN_HEAL": {"name": "Trận Tiền"},
	"TIEN_PHONG_DRAW": {"name": "Tiên Phong"},
	"KHOI_BINH_PROMPT": {"name": "Khởi Binh"},
	"KHOI_BINH_DRAW": {"name": "Khởi Binh"},
	"KHOI_BINH_DECLINED": {"name": "Khởi Binh"},
	"HUYNH_TRUONG_TRIGGERED": {"name": "Huynh Trưởng"},
	"HUYNH_TRUONG_PROMPT": {"name": "Huynh Trưởng"},
	"HUYNH_TRUONG_DECLINED": {"name": "Huynh Trưởng"},
	"OAI_NHUOC_DISCARD": {"name": "Oai Nhược"},
	"OAI_NHUOC_HP_LOSS": {"name": "Oai Nhược"},
	"DUNG_NUOC_PROMPT": {"name": "Dựng Nước"},
	"DUNG_NUOC_TRIGGERED": {"name": "Dựng Nước"},
	"DUNG_NUOC_DECLINED": {"name": "Dựng Nước"},
	"XUNG_DE_TRIGGERED": {"name": "Xưng Đế"},
	"TUNG_NGHIA_DRAW": {"name": "Tùng Nghĩa"},
	"LUC_DICH_DRAW": {"name": "Lực Địch"},
	"TRUNG_KIEN_TRIGGERED": {"name": "Trung Kiên"},
	"HICH_NGHIA_TRIGGERED": {"name": "Hịch Nghĩa"},
	"HICH_NGHIA_REVIVE": {"name": "Hịch Nghĩa"},
	"HICH_NGHIA_PROMPT": {"name": "Hịch Nghĩa"},
	"VAN_SACH_PROMPT": {"name": "Văn Sách"},
	"VAN_SACH_TRIGGERED": {"name": "Văn Sách"},
	"VAN_SACH_DECLINED": {"name": "Văn Sách"},
	"HAN_LAM_KEEP": {"name": "Hán Lâm"},
	"HAN_LAM_BOTTOM": {"name": "Hán Lâm"},
	"TRAN_NAM_IMMUNE": {"name": "Trấn Nam"},
	"HOA_DAN_PROMPT": {"name": "Hóa Dân"},
	"HOA_DAN_TRIGGERED": {"name": "Hóa Dân"},
	"HOA_DAN_DECLINED": {"name": "Hóa Dân"},
	"DA_TRACH_TRIGGERED": {"name": "Dạ Trạch", "owner": "target"},
	"AN_DAN_PROMPT": {"name": "An Dân"},
	"AN_DAN_TRIGGERED": {"name": "An Dân"},
	"AN_DAN_DECLINED": {"name": "An Dân"},
	"AN_DAN_DUEL_PROMPT": {"name": "An Dân"},
	"AN_DAN_DUEL": {"name": "An Dân"},
	"HUNG_SUC_TRIGGERED": {"name": "Hùng Sức"},
	"VAN_AN_TRIGGERED": {"name": "Vạn An"},
	"DE_NGHIEP_DRAW": {"name": "Đế Nghiệp"},
	"KHOAN_GIAN_DRAW": {"name": "Khoan Giản"},
	"CHINH_THONG_GIVE": {"name": "Chính Thống"},
	"CHINH_THONG_REVEAL": {"name": "Chính Thống"},
	"KHOAN_HOA_PROMPT": {"name": "Khoan Hòa"},
	"KHOAN_HOA_DRAW": {"name": "Khoan Hòa"},
	"CAI_CACH_TRIGGERED": {"name": "Cải Cách"},
	"THIEN_CAM_CLEARED": {"name": "Thiên Cảm"},
	"THIEN_CAM_RECAST": {"name": "Thiên Cảm"},
	"THIEN_CAM_BLOCKED": {"name": "Thiên Cảm"},
	"NAM_TAN_DRAW": {"name": "Nam Tấn"},
	"BINH_SAN_DRAW": {"name": "Bình Sạn"},
	"CAT_CU_DRAW": {"name": "Cát Cứ"},
	"HOI_HO_REDUCED": {"name": "Hồi Hồ"},
	"TAY_PHU_TRIGGERED": {"name": "Tây Phu"},
	"NGHIA_TU_TRIGGERED": {"name": "Nghĩa Tử"},
	"DUONG_BINH_DRAW": {"name": "Dưỡng Binh"},
	"UU_THIEP_STEAL": {"name": "Ưu Thiếp"},
	"UU_THIEP_NO_CARDS": {"name": "Ưu Thiếp"},
	"UU_THIEP_NO_EQUIPMENT": {"name": "Ưu Thiếp"},
	"UU_THIEP_TRIGGERED": {"name": "Ưu Thiếp"},
	"UU_THIEP_SKIPPED": {"name": "Ưu Thiếp"},
	"CO_LAU_DRAW": {"name": "Cờ Lau"},
	"CO_LAU_DESTROY": {"name": "Cờ Lau"},
	"THU_PHUC_TRIGGERED": {"name": "Thu Phục"},
	"VAN_THANG_TRIGGERED": {"name": "Vạn Thắng"},
	"TRU_QUAN_TRIGGERED": {"name": "Trữ Quân"},
	"TRU_QUAN_PROMPT": {"name": "Trữ Quân"},
	"COT_KINH_TRIGGERED": {"name": "Cột Kinh"},
	"COT_KINH_TARGET_CHOSEN": {"name": "Cột Kinh"},
	"TRUNG_TIET_TRIGGERED": {"name": "Trung Tiết"},
	"CAN_VE_TRIGGERED": {"name": "Cận Vệ"},
	"DINH_QUOC_TRIGGERED": {"name": "Định Quốc"},
	"TAN_TRUNG_DRAW": {"name": "Tận Trung"},
	"BAO_LAM_DRAW": {"name": "Bao Lăm"},
	"TRAN_THU_TRIGGERED": {"name": "Trấn Thủ"},
	"PHA_TONG_TRIGGERED": {"name": "Phá Tống"},
	"THAN_CHINH_LE_HOAN_TRIGGERED": {"name": "Thân Chinh"},
	"TRAO_BAO_TRIGGERED": {"name": "Trao Bào"},
	"NHIEP_CHINH_TRIGGERED": {"name": "Nhiếp Chính"},
	"BAO_NO_DAMAGE": {"name": "Bạo Nộ"},
	"NGOA_TRIEU_BLOCKED": {"name": "Ngọa Triều"},
	"PHO_TA_PROMPT": {"name": "Phò Tá"},
	"PHO_TA_TRIGGERED": {"name": "Phò Tá"},
	"PHO_TA_DECLINED": {"name": "Phò Tá"},
	"MUU_DINH_TRIGGERED": {"name": "Mưu Định"},
	"DOI_DO_TRIGGERED": {"name": "Dời Đô"},
	"THAI_BINH_TRIGGERED": {"name": "Thái Bình"},
	"THAN_CHINH_BONUS_SLASH": {"name": "Thân Chinh"},
	"PHAT_CHAM_HEAL": {"name": "Phạt Chăm"},
	"GIAI_ACH_DRAW": {"name": "Giải Ách"},
	"TIEN_THOAI_ACTIVATED": {"name": "Tiến Thoái"},
	"NAM_QUOC_SON_HA_BUFF": {"name": "Nam Quốc Sơn Hà"},
	"AN_TICH_HIDDEN": {"name": "Ẩn Tích"}
	,"AN_TICH_PROMPT": {"name": "Ẩn Tích"}
	,"AP_PHU_TRIGGERED": {"name": "Ấp Phụ"}
	,"BAO_QUOC_TRIGGERED": {"name": "Bảo Quốc"}
	,"BON_PHAN_GIFT": {"name": "Bổn Phận"}
	,"BON_PHAN_PROMPT": {"name": "Bổn Phận"}
	,"BON_TOC_REVEAL": {"name": "Bổn Tộc"}
	,"CAM_LAC_DRAW": {"name": "Cam Lạc"}
	,"CAN_GIAN_TRIGGERED": {"name": "Can Gián"}
	,"CAN_VE_PROMPT": {"name": "Cận Vệ"}
	,"CHUYEN_CHE_PROMPT": {"name": "Chuyên Chế"}
	,"DAI_VIET_COLOR_CHOSEN": {"name": "Đại Việt"}
	,"DAI_VIET_DRAW": {"name": "Đại Việt"}
	,"DAN_CAU_PROMPT": {"name": "Dẫn Cầu"}
	,"DAN_CAU_STEAL_PROMPT": {"name": "Dẫn Cầu"}
	,"DAN_CAU_STEAL": {"name": "Dẫn Cầu"}
	,"DAN_CAU_SLASH_CONFIRMED": {"name": "Dẫn Cầu"}
	,"DAN_CAU_REFUSED": {"name": "Dẫn Cầu"}
	,"DA_TRACH_DISCARD_PROMPT": {"name": "Dạ Trạch"}
	,"DA_TRACH_DISCARD": {"name": "Dạ Trạch"}
	,"DA_TRACH_DRAW": {"name": "Dạ Trạch"}
	,"DIEN_HONG_TRIGGERED": {"name": "Diên Hồng"}
	,"DINH_TRIEU_RESOLVED": {"name": "Định Triều"}
	,"DOAT_LUONG_DRAW": {"name": "Đoạt Lương"}
	,"DOAT_QUYEN_STEAL": {"name": "Đoạt Quyền"}
	,"DONG_HOA_TRIGGERED": {"name": "Đồng Hóa"}
	,"DONG_PHUC_DRAW": {"name": "Động Phục"}
	,"HICH_TUONG_RESOLVED": {"name": "Hịch Tướng"}
	,"HOI_NGHI_TRIGGERED": {"name": "Hội Nghị"}
	,"KHAI_SANG_HEAL": {"name": "Khai Sáng"}
	,"LIET_CHIEN_HEAL": {"name": "Liệt Chiến"}
	,"LIET_CHIEN_DRAW": {"name": "Liệt Chiến"}
	,"NAM_QUOC_SON_HA_PROMPT": {"name": "Nam Quốc Sơn Hà"}
	,"NAM_QUOC_SON_HA_DECLINED": {"name": "Nam Quốc Sơn Hà"}
	,"NGHICH_Y_PROMPT": {"name": "Nghịch Ý"}
	,"NGHICH_Y_TRIGGERED": {"name": "Nghịch Ý"}
	,"NHIEP_CHINH_GIFT": {"name": "Nhiếp Chính"}
	,"NHIEP_CHINH_PROMPT": {"name": "Nhiếp Chính"}
	,"PHONG_DUYEN_PROMPT": {"name": "Phòng Duyện"}
	,"PHONG_DUYEN_TRIGGERED": {"name": "Phòng Duyện"}
	,"PHONG_DUYEN_DECLINED": {"name": "Phòng Duyện"}
	,"PHONG_DUYEN_RECOVER": {"name": "Phòng Duyện"}
	,"SLASH_ATTACK_UNAVOIDABLE": {"name": "Phá Tống"}
	,"THAI_BINH_EQUIP": {"name": "Thái Bình"}
	,"THANG_MOC_ATTACHED": {"name": "Thang Mộc"}
	,"THANG_MOC_ATTACH_PROMPT": {"name": "Thang Mộc"}
	,"THANG_MOC_PROMPT": {"name": "Thang Mộc"}
	,"THAN_CHINH_LE_HOAN_PROMPT": {"name": "Thân Chinh"}
	,"THIEN_TAM_ATTEMPT": {"name": "Thiền Tâm"}
	,"THIEN_TAM_SUCCESS": {"name": "Thiền Tâm"}
	,"THUY_CHIEN_TRIGGERED": {"name": "Thủy Chiến"}
	,"THU_PHAP_DRAW": {"name": "Thủ Pháp"}
	,"TRAC_LAC_WINE": {"name": "Trác Lạc"}
	,"TRAO_BAO_OFFERED": {"name": "Trao Bào"}
	,"TRUC_LAM_DRAW": {"name": "Trúc Lâm"}
	,"TRUC_THUYEN_DESTROY": {"name": "Trực Thuyền"}
	,"TRUNG_TIET_BONUS_DRAW": {"name": "Trung Tiết"}
	,"TRUNG_TIET_PROMPT": {"name": "Trung Tiết"}
	,"COT_KINH_PROMPT": {"name": "Cột Kinh"}
	,"COT_KINH_DISCARD_PROMPT": {"name": "Cột Kinh"}
	,"COT_KINH_DECLINED": {"name": "Cột Kinh"}
	,"THU_PHUC_PROMPT": {"name": "Thu Phục"}
	,"THU_PHUC_DECLINED": {"name": "Thu Phục"}
	,"THU_PHAP_DISCARD": {"name": "Thủ Pháp"}
	,"CHINH_THONG_PROMPT": {"name": "Chính Thống"}
	,"CHINH_THONG_DECLINED": {"name": "Chính Thống"}
	,"UAT_KHI_DECLINED": {"name": "Uất Khí"}
	,"UAT_KHI_TARGET_PROMPT": {"name": "Uất Khí"}
	,"VAN_KIEP_TRIGGERED": {"name": "Vạn Kiếp"}
	,"SLASH_BLOCKED_BY_GIAP_TAY_SON": {"name": "Giáp Tây Sơn"}
	,"SLASH_BLOCKED_BY_ARMOR": {"name": "Giáp Đồng Sơn Vi"}
	,"SONG_CUNG_PROMPT": {"name": "Song Cung Mường Nhạ"}
	,"KHUYEN_NONG_PROMPT": {"name": "Khuyến Nông"}
	,"KHUYEN_NONG_DRAW": {"name": "Khuyến Nông"}
	,"KHUYEN_NONG_DECLINED": {"name": "Khuyến Nông"}
	,"AN_DAN_SELECT": {"name": "An Dân"}
	,"COT_KINH_DISCARD": {"name": "Cột Kinh"}
	,"COT_KINH_EMPTY_HAND": {"name": "Cột Kinh"}
	# Phủ Để Trừu Tân is a card effect, not a hero skill.  Its card action is
	# rendered by the normal card showcase path below.
	,"HAN_LAM_PROMPT": {"name": "Hán Lâm"}
	# Card-only actions deliberately do not appear in HERO_SKILL_ACTIONS.
	,"BAI_COC_BLOCKED_THUY_CHIEN": {"name": "Thủy Chiến"}
	,"LIEM_DAO_DRAW": {"name": "Liêm Đao"}
	,"VAN_SACH_NO_TARGET": {"name": "Văn Sách"}
	,"CHUYEN_CHE_SLASH_SUCCESS": {"name": "Chuyên Chế"}
	,"CHUYEN_CHE_FAILED": {"name": "Chuyên Chế"}
	,"THANG_MOC_DECLINED": {"name": "Thang Mộc"}
	,"TRAO_BAO_RESOLVED": {"name": "Trao Bào"}
	,"NHIEP_CHINH_DECLINED": {"name": "Nhiếp Chính"}
	,"NHIEP_CHINH_DUEL_RESULT": {"name": "Nhiếp Chính"}
	,"NHIEP_CHINH_HEALED": {"name": "Nhiếp Chính"}
	,"NHIEP_CHINH_AWAIT_HEAL_TARGET": {"name": "Nhiếp Chính"}
	# Mở Kho Cứu Tế and Đoạn Đao are card/equipment effects, not hero skills.
	,"SONG_CUNG_TRIGGERED": {"name": "Song Cung Mường Nhạ"}
	,"TRUNG_KIEN_PROMPT": {"name": "Trung Kiên"}
	,"NGHIA_TU_PROMPT": {"name": "Nghĩa Tử"}
	,"DAI_VIET_PROMPT": {"name": "Đại Việt"}
	,"CHINH_THONG_TARGETED": {"name": "Chính Thống"}
	# Hổ Phù Trần Triều is equipment, not a hero skill.
	,"MUU_DINH_PROMPT": {"name": "Mưu Định"}

	# DODGE_SUCCESS, RESCUE_SUCCESS and NULLIFY_PLAYED are card responses.
}
# UI Node References
@onready var table_top: Control = $TableTop
@onready var seat_bottom_right = $TableTop/Seats/SeatBottomRight/PlayerAvatar
@onready var seat_top_right = $TableTop/Seats/SeatTopRight/Enemy1Avatar
@onready var seat_top_left = $TableTop/Seats/SeatTopLeft/AllyAvatar
@onready var seat_mid_left = $TableTop/Seats/SeatMidLeft/Enemy2Avatar

@onready var hand_container: Control = $TableTop/HandCards
@onready var deck_label: Label = $TableTop/DeckHUD/DeckPlaque/DeckLabel
@onready var log_text: RichTextLabel = $TableTop/LogPanel/Margin/VBox/Scroll/LogText
@onready var log_panel: Control = $TableTop/LogPanel
@onready var deck_hud: Control = $TableTop/DeckHUD
@onready var desc_text: Label = $TableTop/CardDescBar/Margin/Scroll/DescText
var action_btn_box: HBoxContainer = null
@onready var card_play_btn: Button = ($TableTop/ActionButtonsBar/CardPlayBtn if has_node("TableTop/ActionButtonsBar/CardPlayBtn") else $TableTop/CardPlayBtn) as Button
@onready var hich_recast_btn: Button = ($TableTop/ActionButtonsBar/HichRecastBtn if has_node("TableTop/ActionButtonsBar/HichRecastBtn") else $TableTop/HichRecastBtn) as Button
@onready var end_turn_btn: Button = ($TableTop/ActionButtonsBar/EndTurnBtn if has_node("TableTop/ActionButtonsBar/EndTurnBtn") else $TableTop/EndTurnBtn) as Button
@onready var turn_indicator: Label = $TableTop/TurnInfoBar/TurnLabel

@onready var center_showcase: Control = $CenterArea/CardShowcase
@onready var showcase_card_slot: Control = $CenterArea/CardShowcase/CardSlot
@onready var showcase_label: Label = $CenterArea/CardShowcase/ActionBanner/ShowcaseName

@onready var bg_rect: TextureRect = $Background
@onready var embers_layer: Control = $EmbersLayer

@onready var dodge_modal: Control = $DodgeModal
@onready var dodge_title_lbl: Label = $DodgeModal/Dim/Box/Margin/VBox/Title
@onready var dodge_desc_lbl: Label = $DodgeModal/Dim/Box/Margin/VBox/Desc
@onready var dodge_timer_lbl: Label = $DodgeModal/Dim/Box/Margin/VBox/TimerLbl
@onready var dodge_confirm_btn: Button = $DodgeModal/Dim/Box/Margin/VBox/HBox/DodgeBtn
@onready var dodge_pass_btn: Button = $DodgeModal/Dim/Box/Margin/VBox/HBox/PassBtn
@onready var dodge_card_selector_hbox: HBoxContainer = $DodgeModal/Dim/Box/Margin/VBox/CardSelectorScroll/CardSelectorHBox
@onready var dodge_card_selector_scroll: ScrollContainer = $DodgeModal/Dim/Box/Margin/VBox/CardSelectorScroll
@onready var dodge_selected_lbl: Label = $DodgeModal/Dim/Box/Margin/VBox/SelectedCardStatus
var dodge_khien_may_btn: Button = null

@onready var rescue_modal: Control = $RescueModal
@onready var rescue_desc_lbl: Label = $RescueModal/Dim/Box/Margin/VBox/Desc
@onready var rescue_timer_lbl: Label = $RescueModal/Dim/Box/Margin/VBox/TimerLbl
@onready var rescue_confirm_btn: Button = $RescueModal/Dim/Box/Margin/VBox/HBox/RescueBtn
@onready var rescue_pass_btn: Button = $RescueModal/Dim/Box/Margin/VBox/HBox/PassBtn
var rescue_card_selector_hbox: HBoxContainer = null
var rescue_card_selector_scroll: ScrollContainer = null

@onready var general_info_modal: Control = $GeneralInfoModal
@onready var info_close_x_btn: Button = $GeneralInfoModal.get_node_or_null("Dim/Box/Margin/VBox/HeaderHBox/CloseXBtn")
@onready var info_close_btn: Button = $GeneralInfoModal.get_node_or_null("Dim/Box/Margin/VBox/FooterHBox/CloseModalBtn")

@onready var victory_defeat_modal: Control = $VictoryDefeatModal
@onready var victory_title: Label = $VictoryDefeatModal/Dim/Box/Margin/VBox/Title
@onready var victory_desc: Label = $VictoryDefeatModal/Dim/Box/Margin/VBox/Desc
@onready var victory_return_btn: Button = $VictoryDefeatModal/Dim/Box/Margin/VBox/ReturnBtn

# Iron Chain Modal (Xích Tâm Tỏa đa mục tiêu)
@onready var iron_chain_modal: Control = $IronChainModal
@onready var iron_chain_grid: HBoxContainer = $IronChainModal/Dim/Box/Margin/VBox/GeneralsScroll/GeneralsGrid
@onready var iron_chain_status_lbl: Label = $IronChainModal/Dim/Box/Margin/VBox/StatusLbl
@onready var iron_chain_confirm_btn: Button = $IronChainModal/Dim/Box/Margin/VBox/HBox/ConfirmBtn
@onready var iron_chain_cancel_btn: Button = $IronChainModal/Dim/Box/Margin/VBox/HBox/CancelBtn

# Card Pick Modal (Cướp / Phá Hủy bài mục tiêu)
@onready var card_pick_modal: Control = $CardPickModal
@onready var card_pick_title: Label = $CardPickModal/Dim/Box/Margin/VBox/Title
@onready var card_pick_desc: Label = $CardPickModal/Dim/Box/Margin/VBox/Desc
@onready var card_pick_options_hbox: HBoxContainer = $CardPickModal/Dim/Box/Margin/VBox/Scroll/OptionsHBox
@onready var card_pick_equipment_hbox: HBoxContainer = $CardPickModal/Dim/Box/Margin/VBox/EquipmentScroll/OptionsHBox
@onready var card_pick_equip_scroll: ScrollContainer = $CardPickModal/Dim/Box/Margin/VBox/EquipmentScroll
@onready var card_pick_hand_scroll: ScrollContainer = $CardPickModal/Dim/Box/Margin/VBox/Scroll
@onready var card_pick_status_lbl: Label = $CardPickModal/Dim/Box/Margin/VBox/SelectedStatusLbl
@onready var card_pick_confirm_btn: Button = $CardPickModal/Dim/Box/Margin/VBox/HBox/ConfirmBtn
@onready var card_pick_cancel_btn: Button = $CardPickModal/Dim/Box/Margin/VBox/HBox/CancelBtn

# Battle State
var my_seat: int = 1
var my_team_is_dragon: bool = true
var current_turn_seat: int = 1
var turn_generation: int = 0
var battle_seat_count: int = 4
var battle_seat_nodes: Dictionary = {}
var ai_turn_watchdog_seat: int = -1
var ai_turn_watchdog_elapsed: float = 0.0
var ai_turn_watchdog_active: bool = false
var ai_turn_watchdog_recovering: bool = false

func _build_battle_seat_avatar_map(seat_count: int) -> Dictionary:
	var map: Dictionary = {}
	var base_nodes: Array = [seat_bottom_right, seat_top_right, seat_top_left, seat_mid_left]
	var seats_root: Control = $TableTop/Seats
	var center := Vector2(640.0, 355.0)
	var radius := Vector2(470.0, 220.0)
	# Eight players need separate slots around the table instead of sharing
	# the smaller ellipse. Reserve the lower middle area for the local hand.
	var four_player_positions: Array[Vector2] = [
		Vector2(seats_root.size.x * 0.69 - 78.5, 48.0),
		Vector2(seats_root.size.x * 0.48 - 78.5, 44.0),
		Vector2(60.0, seats_root.size.y * 0.27)
	]
	# Place seats from the local player toward the right, then continue around
	# the table counter-clockwise; after the last seat, wrap back to seat 1.
	var other_seat_order: Array[int] = []
	for offset in range(1, seat_count):
		other_seat_order.append(((my_seat - 1 + offset) % seat_count) + 1)
	for old_node in seats_root.get_children():
		if old_node is Control and old_node.has_meta("dynamic_battle_seat"):
			old_node.queue_free()
	battle_seat_nodes.clear()
	for offset in range(seat_count):
		var avatar = base_nodes[offset] if offset < base_nodes.size() else null
		var holder: Control = avatar.get_parent() if avatar and is_instance_valid(avatar) else null
		if holder == null:
			holder = Control.new()
			holder.name = "DynastySeat%d" % (offset + 1)
			holder.set_meta("dynamic_battle_seat", true)
			holder.custom_minimum_size = Vector2(157, 214) if seat_count == 8 else Vector2(170, 230)
			seats_root.add_child(holder)
			avatar = GeneralAvatarScene.instantiate()
			holder.add_child(avatar)
		avatar.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		avatar.set_compact_table_layout(seat_count == 8)
		# The local player keeps the existing lower-right 2v2 position. Other seats
		# use the open upper and side arc so the lower area remains exclusively ours.
		if offset == 0:
			var player_seat := ((my_seat - 1 + offset) % seat_count) + 1
			map[player_seat] = avatar
			battle_seat_nodes[player_seat] = avatar
			continue
		var other_index := offset - 1
		var other_count := seat_count - 1
		# The first other seat is on the right. Decreasing screen-space angles
		# continue counter-clockwise toward the left side.
		var angle := -0.35 - 2.50 * float(other_index) / float(maxi(1, other_count - 1))
		holder.set_anchors_preset(Control.PRESET_TOP_LEFT)
		if seat_count == 8:
			var side_seat := other_index == 0 or other_index == 6
			var anchor_x := lerpf(0.78, 0.22, (other_index - 1) / 4.0)
			var inset := -78.5
			if side_seat:
				anchor_x = 1.0 if other_index == 0 else 0.0
				inset = -177.0 if other_index == 0 else 20.0
			holder.anchor_left = anchor_x
			holder.anchor_right = anchor_x
			holder.anchor_top = 0.23 if side_seat else 0.0
			holder.anchor_bottom = holder.anchor_top
			holder.offset_left = inset
			holder.offset_top = 0.0 if side_seat else 38.0 + 8.0 * absi(other_index - 3)
			holder.size = Vector2(157, 214)
		elif seat_count == 4 and other_index < four_player_positions.size():
			var horizontal_anchor: float = [0.69, 0.48, 0.0][other_index]
			holder.anchor_left = horizontal_anchor
			holder.anchor_right = horizontal_anchor
			if other_index == 2:
				holder.anchor_top = 0.27
				holder.anchor_bottom = 0.27
			holder.position = four_player_positions[other_index]
			holder.size = Vector2(157, 214)
		else:
			holder.position = center + Vector2(cos(angle) * radius.x, sin(angle) * radius.y) - Vector2(85, 115)
			holder.size = Vector2(170, 230)
		var seat_number := other_seat_order[other_index]
		map[seat_number] = avatar
		battle_seat_nodes[seat_number] = avatar
	return map
var current_turn_timer: float = 40.0
var current_server_phase: String = "PLAY"
var is_player_turn: bool = false
var slashes_used_this_turn: int = 0
var is_wine_buff_active: bool = false
var wine_used_this_turn: bool = false
var deck_count: int = 80
var selected_card_ui: Control = null
var selected_target_seat: int = -1
var uat_khi_pending: bool = false
var uat_khi_target_seat: int = -1
var uat_khi_submission_pending: bool = false
var is_targeting_trieu_dang: bool = false
var is_targeting_bat_na: bool = false
var is_targeting_van_sach: bool = false
var is_targeting_hung_suc: bool = false
var is_targeting_van_an: bool = false
var local_van_an_uses: int = 0
var is_targeting_dan_cau: bool = false
var is_targeting_thuy_chien: bool = false
var is_targeting_coc_ngam: bool = false
var is_targeting_nghich_y: bool = false
var selected_nghich_y_card_id: String = ""
var is_targeting_thien_cam: bool = false
var is_targeting_co_bien: bool = false
var is_targeting_phu_tran: bool = false
var dan_cau_forced_target_seat: int = -1
var is_targeting_cai_cach: bool = false
var is_targeting_binh_san: bool = false
var is_targeting_tay_phu: bool = false
var is_targeting_dinh_quoc: bool = false
var is_targeting_trao_bao: bool = false
var is_targeting_nhiep_chinh_y_lan: bool = false
var is_targeting_dinh_trieu: bool = false
var is_targeting_chuyen_che: bool = false
var selected_two_card_skill_nodes: Array[Control] = []
var is_targeting_chinh_thong: bool = false
var is_targeting_khoan_hoa: bool = false
var hung_suc_submission_pending: bool = false
var huynh_truong_pending: bool = false
var local_turn_dealt_damage: bool = false
var local_turn_damage_dealt_amount: int = 0
var lap_lang_triggered_this_turn: bool = false
var is_targeting_drum_skill: bool = false
var is_targeting_ho_phu_skill: bool = false
var selected_nam_quoc_targets: Array[int] = []
var borrow_sword_owner_seat: int = -1
var borrow_sword_target_seat: int = -1
const CARD_REMOVAL_SCROLLS := ["Đột Kích Trộm Lương", "Vườn Không Nhà Trống"]
const BORROW_SWORD := "Mượn Gươm Diệt Địch"
var pending_target_scroll: Dictionary = {}
var is_game_over: bool = false
var exit_battle_btn: Button = null
var ai_fast_forward_active: bool = false
var fast_forward_started_at_msec: int = 0
var match_result_recorded: bool = false
var pending_match_result: Dictionary = {}
var battle_mode_id: String = "2v2"
var match_entry_stake_recorded: bool = false
var match_entry_star_amount: int = 0
var match_damage_dealt: int = 0
var match_cards_used: int = 0
var match_turns_played: int = 0
var seen_match_stat_action_seqs: Dictionary = {}
var server_match_player_stats: Dictionary = {}
var network_cards_used_from_actions: int = 0
var battle_util_bar: HBoxContainer = null
var battle_util_audio_btn: Button = null
var battle_util_popup: Control = null
var drag_aim_line: Line2D = null
var drag_drop_hint_lbl: Label = null
var drag_active_card: Control = null
var drag_hover_seat := 0
enum DropMode { NONE, TABLE, TARGET, SLASH, MULTIPLE }
var drop_mode := DropMode.NONE
var card_inspect_overlay: Control = null
var doi_do_used_this_turn: bool = false
var doi_do_modal: Control = null
var doi_do_grid: HBoxContainer = null
var doi_do_status_lbl: Label = null
var doi_do_confirm_btn: Button = null
var doi_do_decline_btn: Button = null
var doi_do_cancel_btn: Button = null
var selected_doi_do_seats: Array = []
var muu_dinh_used_this_turn: bool = false
var muu_dinh_modal: Control = null
var muu_dinh_cards_container: HBoxContainer = null
var muu_dinh_targets_container: HBoxContainer = null
var muu_dinh_status_lbl: Label = null
var muu_dinh_confirm_btn: Button = null
var muu_dinh_cancel_btn: Button = null
var muu_dinh_peeked_cards: Array = []
var selected_muu_dinh_card_idx: int = -1
var selected_muu_dinh_target_seat: int = -1
var is_using_trac_lac: bool = false

# Multi-target Chain State
var selected_chain_seats: Array = []
var lien_chau_target_seat: int = -1
var lien_chau_cost_card: Control = null
var is_selecting_lien_chau_target: bool = false
var lien_chau_prompt_decided: bool = false
var lien_chau_prompt: ConfirmationDialog = null

# Card Pick (Steal / Destroy) State
var card_pick_is_steal: bool = false
var card_pick_target_seat: int = -1
var selected_card_pick_option: Dictionary = {}
var card_pick_source_card_id: String = ""
var card_pick_source_card_name: String = ""
var card_pick_effect_type: String = ""
var pending_pha_tong_data: Dictionary = {}
var local_card_pick_completed: bool = true
var card_pick_submission_pending: bool = false
var card_pick_submitted_selection_id: String = ""
var card_pick_current_selection: Dictionary = {}
var is_targeting_tau_vi: bool = false

# Remote Player State (Real Human Player on other machine)
var is_remote_turn_active: bool = false
var remote_turn_timer: float = 40.0
var remote_poll_timer: float = 0.0
var is_network_mode: bool = false
var reconnect_banner_panel: PanelContainer = null
var reconnect_banner_label: Label = null
var reconnect_banner_tween: Tween = null
var pending_discard_card_ids: Array = []
var reaction_submission_pending: bool = false
var reaction_input_started_ms := -1
var reaction_submission_version: int = -1
var last_server_version: int = -1
var last_played_card_info: Dictionary = {}
var latest_server_state: Dictionary = {}
var last_played_scroll_card: Dictionary = {}
var pending_damage_elements: Dictionary = {}
var pending_major_damage: Dictionary = {}
var bai_coc_judgement_visual_until_msec: int = 0
const BAI_COC_JUDGEMENT_VISUAL_MSEC := 4300
const BAI_COC_JUDGEMENT_DEDUPE_MSEC := 8000
var last_bai_coc_judgement_signature: String = ""
var last_bai_coc_judgement_at_msec: int = -BAI_COC_JUDGEMENT_DEDUPE_MSEC
var pending_bai_coc_state: Dictionary = {}
var bai_coc_state_sync_until_msec: int = 0
var hand_sync_recovery_sent: bool = false

# Card showcase, history, and draw/discard VFX
var showcase_center: CenterContainer = null
var showcase_row: HBoxContainer = null
var showcase_entries: Array = []
var card_fx_layer: Control = null
var last_slash_card_ray_origin: Vector2 = Vector2.ZERO
var last_slash_card_ray_time: int = 0
var history_button: Button = null
var history_popup: Control = null
var history_refresh_pending := false
var rendered_history_entries: Array[String] = []
var history_entries: Array[String] = []
var history_list: VBoxContainer = null
var history_scroll: ScrollContainer = null
var history_count_label: Label = null

# Waiting for Dodge reaction
signal custom_reaction_finished(accepted: bool)
signal song_cung_response_finished(accepted: bool)
signal harvest_card_chosen(card_id: String)
signal thuy_trieu_rut_give_finished
var custom_reaction_callback: Callable = Callable()
var song_cung_local_callback: Callable = Callable()
var last_custom_reaction_card_info: Dictionary = {}
var is_waiting_dodge: bool = false
var is_waiting_oai_nhuoc: bool = false
var is_waiting_nghia_tu: bool = false
var selected_oai_nhuoc_card_nodes: Array = []
var is_waiting_song_cung: bool = false
var song_cung_target_seat: int = 0
var song_cung_pending_damage: int = 1
var song_cung_pending_element: String = "NORMAL"
var selected_song_cung_card_nodes: Array = []
var is_waiting_thuy_trieu_rut_give: bool = false
var thuy_trieu_rut_give_sent: bool = false
var thuy_trieu_rut_giver_seat: int = 0
var thuy_trieu_rut_receiver_seat: int = 0
var thuy_trieu_rut_given_card_info: Dictionary = {}
var dodge_attacker_seat: int = -1
var is_current_reaction_slash: bool = true
var dodge_time_left: float = 40.0
var incoming_slash_damage: int = 1
var incoming_slash_element: String = "NORMAL"
var selected_dodge_card_ui: Control = null
var current_reaction_pass_text: String = ""
var current_reaction_confirm_prefix: String = ""
var current_reaction_required_type: String = "Đỡ"
var current_reaction_allow_dodge_as_slash: bool = false
var is_giac_toi_reaction: bool = false
var current_waiting_seat: int = 0
var current_waiting_timer: float = 0.0

# Waiting for Rescue (Bánh Chưng / Hủ Rượu)
var is_waiting_rescue: bool = false
var rescue_victim_seat: int = -1
var rescue_time_left: float = 40.0
var rescue_card_to_use: Control = null
var near_death_victim_seat: int = -1
var near_death_attacker_seat: int = -1
var near_death_asker_queue: Array = []
var harvest_modal: Control = null
var harvest_panel: PanelContainer
var harvest_cards_box: HBoxContainer = null
var harvest_status_lbl: Label = null
var harvest_timer_lbl: Label = null
var harvest_confirm_btn: Button = null
var selected_harvest_card_ui: Control = null
var selected_harvest_card_id: String = ""
var harvest_modal_local: bool = false
var harvest_choice_sent: bool = false
var harvest_modal_signature: String = ""
var harvest_waiting_seat: int = 0
var harvest_picked_card_ids: Array[String] = []

# Phòng Duyện Modal (Kiều Thuận - lật 6 lá, chọn các lá khác màu nhau trong 4 màu)
signal phong_duyen_local_resolved(result: Dictionary)
var phong_duyen_modal: Control = null
var phong_duyen_panel: PanelContainer = null
var phong_duyen_cards_box: HBoxContainer = null
var phong_duyen_status_lbl: Label = null
var phong_duyen_color_summary_lbl: Label = null
var phong_duyen_timer_lbl: Label = null
var phong_duyen_confirm_btn: Button = null
var phong_duyen_skip_btn: Button = null
var phong_duyen_peeked_cards: Array = []
var selected_phong_duyen_card_ids: Array[String] = []
var phong_duyen_modal_signature: String = ""
var phong_duyen_submission_pending: bool = false
var phong_duyen_is_local: bool = false
var phong_duyen_can_choose: bool = false

# Drum Reveal Modal (Trống Đồng Đông Sơn - Điểm Trống xem toàn bộ bài trên tay)
var drum_reveal_modal: Control = null
var drum_reveal_cards_box: HBoxContainer = null
var drum_reveal_title_lbl: Label = null
var drum_reveal_desc_lbl: Label = null
var drum_reveal_status_lbl: Label = null
var drum_reveal_close_btn: Button = null
var drum_reveal_dismissed: bool = false

# Discard Phase State (Bỏ bài thừa)
var is_discard_phase: bool = false
var cards_to_discard_count: int = 0
var selected_discard_nodes: Array = []
var discard_submission_pending: bool = false
var recent_heal_seats: Dictionary = {}
var last_processed_network_action_sig: String = ""
var last_processed_history_seq: int = -1

# Dynamic Background & Embers
var ember_particles: Array = []
var bg_anim_timer: float = 0.0

# General Info Table (Key: seatNumber 1..4)
var generals_data: Dictionary = {}

# 52-card standard deck pile
var card_deck_pile: Array = []
var hand_layout_refresh_timer: float = 0.0

func _show_no_server_modal(message: String = "") -> void:
	print("[Battle 2v2] ❌ Không có kết nối WebSocket Render Cloud Server! Dừng trận đấu.")
	is_game_over = true
	var dim = ColorRect.new()
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.z_as_relative = false
	dim.z_index = 320
	dim.color = Color(0.0, 0.0, 0.0, 0.88)
	add_child(dim)

	var center = CenterContainer.new()
	center.set_anchors_preset(PRESET_FULL_RECT)
	dim.add_child(center)

	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(480, 240)
	var style = StyleBoxFlat.new()
	style.bg_color = Color(0.08, 0.10, 0.16, 0.98)
	style.border_width_left = 2
	style.border_width_top = 2
	style.border_width_right = 2
	style.border_width_bottom = 2
	style.border_color = Color(0.95, 0.35, 0.35, 0.9)
	style.corner_radius_top_left = 12
	style.corner_radius_top_right = 12
	style.corner_radius_bottom_left = 12
	style.corner_radius_bottom_right = 12
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 20)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 16)
	margin.add_child(vbox)

	var title_lbl = Label.new()
	title_lbl.text = "⚠️ MẤT KẾT NỐI MÁY CHỦ TRẬN ĐẤU"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 16)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.4, 0.4))
	vbox.add_child(title_lbl)

	var desc_lbl = Label.new()
	desc_lbl.text = message if message != "" else "Không thể kết nối Máy Chủ Trận Đấu (Render Cloud).\nTrận đấu đã bị dừng do không có máy chủ điều phối."
	desc_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc_lbl.add_theme_font_size_override("font_size", 13)
	desc_lbl.add_theme_color_override("font_color", Color(0.8, 0.85, 0.9))
	vbox.add_child(desc_lbl)

	var btn = Button.new()
	btn.text = "↩️ QUAY VỀ SẢNH CHÍNH"
	btn.custom_minimum_size = Vector2(200, 44)
	btn.size_flags_horizontal = SIZE_SHRINK_CENTER
	var btn_style = StyleBoxFlat.new()
	btn_style.bg_color = Color(0.2, 0.25, 0.35, 1.0)
	btn_style.corner_radius_top_left = 8
	btn_style.corner_radius_top_right = 8
	btn_style.corner_radius_bottom_left = 8
	btn_style.corner_radius_bottom_right = 8
	btn.add_theme_stylebox_override("normal", btn_style)
	btn.pressed.connect(func():
		if NetworkClient:
			NetworkClient.room_id = ""
		get_tree().change_scene_to_file("res://scenes/home.tscn")
	)
	vbox.add_child(btn)

func _show_battle_player_profile(player_data: Dictionary) -> void:
	if player_data.is_empty() or dodge_modal.visible or rescue_modal.visible:
		return
	var old_overlay = get_node_or_null("BattlePlayerProfileOverlay")
	if is_instance_valid(old_overlay):
		remove_child(old_overlay)
		old_overlay.queue_free()

	if AudioManager:
		AudioManager.play_card_draw()

	var dim = ColorRect.new()
	dim.name = "BattlePlayerProfileOverlay"
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.z_as_relative = false
	dim.z_index = 450
	dim.color = Color(0.0, 0.0, 0.0, 0.82)
	add_child(dim)

	var center = CenterContainer.new()
	center.set_anchors_preset(PRESET_FULL_RECT)
	dim.add_child(center)

	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(1020, 540)
	var style = StyleBoxFlat.new()
	style.bg_color = Color(0.04, 0.05, 0.09, 0.98)
	style.border_width_left = 2
	style.border_width_top = 2
	style.border_width_right = 2
	style.border_width_bottom = 2
	style.border_color = Color(0.85, 0.70, 0.25, 0.8)
	style.corner_radius_top_left = 12
	style.corner_radius_top_right = 12
	style.corner_radius_bottom_left = 12
	style.corner_radius_bottom_right = 12
	style.shadow_color = Color(0.85, 0.65, 0.15, 0.25)
	style.shadow_size = 8
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 14)
	margin.add_theme_constant_override("margin_right", 14)
	margin.add_theme_constant_override("margin_top", 10)
	margin.add_theme_constant_override("margin_bottom", 10)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	margin.add_child(vbox)

	# Header bar with Title & Close button
	var top_bar = HBoxContainer.new()
	var title_lbl = Label.new()
	title_lbl.text = "📜 HỒ SƠ TƯỚNG QUÂN"
	title_lbl.add_theme_font_size_override("font_size", 16)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.35))
	top_bar.add_child(title_lbl)

	var spacer = Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top_bar.add_child(spacer)

	var close_x = Button.new()
	close_x.text = "✕"
	close_x.custom_minimum_size = Vector2(32, 32)
	close_x.pressed.connect(func(): if is_instance_valid(dim): dim.queue_free())
	top_bar.add_child(close_x)
	vbox.add_child(top_bar)

	# Main 2-column layout
	var main_hbox = HBoxContainer.new()
	main_hbox.add_theme_constant_override("separation", 14)
	main_hbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	main_hbox.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vbox.add_child(main_hbox)

	# =========================================================================
	# === CỘT TRÁI: THÔNG TIN HỒ SƠ (TÊN, AVATAR, DANH HIỆU, STATS) ==========
	# =========================================================================
	var left_col = VBoxContainer.new()
	left_col.custom_minimum_size = Vector2(520, 0)
	left_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_col.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left_col.add_theme_constant_override("separation", 8)
	main_hbox.add_child(left_col)

	var banner_panel = PanelContainer.new()
	var bp_style = StyleBoxFlat.new()
	bp_style.bg_color = Color(0.06, 0.08, 0.14, 0.95)
	bp_style.border_width_left = 1
	bp_style.border_width_top = 1
	bp_style.border_width_right = 1
	bp_style.border_width_bottom = 1
	bp_style.border_color = Color(0.85, 0.70, 0.25, 0.5)
	bp_style.corner_radius_top_left = 8
	bp_style.corner_radius_top_right = 8
	bp_style.corner_radius_bottom_right = 8
	bp_style.corner_radius_bottom_left = 8
	banner_panel.add_theme_stylebox_override("panel", bp_style)

	var b_margin = MarginContainer.new()
	b_margin.add_theme_constant_override("margin_left", 14)
	b_margin.add_theme_constant_override("margin_right", 14)
	b_margin.add_theme_constant_override("margin_top", 10)
	b_margin.add_theme_constant_override("margin_bottom", 10)
	banner_panel.add_child(b_margin)

	var b_hbox = HBoxContainer.new()
	b_hbox.add_theme_constant_override("separation", 12)
	b_margin.add_child(b_hbox)

	var p_name = str(player_data.get("name", "Người chơi")).strip_edges()
	var p_title = str(player_data.get("title", "")).strip_edges().to_lower()
	var p_lvl = int(player_data.get("level", 1))
	var p_rank_idx = int(player_data.get("rank_index", 0))

	var av_lbl = Label.new()
	av_lbl.text = "👑"
	av_lbl.add_theme_font_size_override("font_size", 32)
	b_hbox.add_child(av_lbl)

	var name_box = VBoxContainer.new()
	name_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name_box.add_theme_constant_override("separation", 3)

	var name_row = HBoxContainer.new()
	name_row.add_theme_constant_override("separation", 8)

	var name_lbl = Label.new()
	name_lbl.text = p_name
	name_lbl.add_theme_font_size_override("font_size", 18)
	name_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65))
	name_row.add_child(name_lbl)

	if not p_title.is_empty():
		var TitleBadgeScript = preload("res://scripts/ui/title_badge.gd")
		var tb = TitleBadgeScript.new(p_title)
		name_row.add_child(tb)

	name_box.add_child(name_row)

	var sub_lbl = Label.new()
	sub_lbl.text = "Cấp độ %d • Đại Tướng Quân Đại Việt" % p_lvl
	sub_lbl.add_theme_font_size_override("font_size", 11)
	sub_lbl.add_theme_color_override("font_color", Color(0.75, 0.78, 0.85))
	name_box.add_child(sub_lbl)

	b_hbox.add_child(name_box)
	left_col.add_child(banner_panel)

	var p_stars = int(player_data.get("rank_stars", player_data.get("rankStars", 0)))
	var p_acc = int(player_data.get("rank_acc", player_data.get("rankAcc", 0)))
	var p_mil = int(player_data.get("military_points", player_data.get("militaryPoints", 0)))
	var p_wins = int(player_data.get("wins", 0))
	var p_losses = int(player_data.get("losses", 0))
	var p_total = p_wins + p_losses
	var p_rate = (float(p_wins) / float(p_total) * 100.0) if p_total > 0 else 0.0
	var p_gen = int(player_data.get("generals_count", player_data.get("generalsCount", 1)))
	var p_exp = int(player_data.get("exp", 0))

	var mil_info = {}
	if AuthManager:
		for i in range(AuthManager.MILITARY_TIERS.size() - 1, -1, -1):
			if p_mil >= AuthManager.MILITARY_TIERS[i]["min"]:
				mil_info = AuthManager.MILITARY_TIERS[i]
				break
	var m_name = str(mil_info.get("name", "Tân Binh"))
	var m_tier = int(mil_info.get("tier", 1))
	var m_badge = str(mil_info.get("badge", "🔰"))

	# Stats grid
	var stats_grid = GridContainer.new()
	stats_grid.columns = 2
	stats_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stats_grid.size_flags_vertical = Control.SIZE_EXPAND_FILL
	stats_grid.add_theme_constant_override("h_separation", 10)
	stats_grid.add_theme_constant_override("v_separation", 10)

	var r_info = RankSystem.get_rank_info(p_rank_idx) if RankSystem else {}
	var r_name = RankSystem.get_rank_name(p_rank_idx) if RankSystem else "Dân Binh"
	var r_badge = str(r_info.get("badge", "🛡️"))
	stats_grid.add_child(_create_battle_profile_stat_card("⚔️ THỨ HẠNG 2v2", "%s %s" % [r_badge, r_name], "%d/5 ⭐ · Tích lũy: %d/100đ" % [p_stars, p_acc]))
	stats_grid.add_child(_create_battle_profile_stat_card("⭐ CẤP ĐỘ CHIẾN TƯỚNG", "Cấp %d" % p_lvl, "Tiến độ: %d/%d EXP" % [p_exp, max(10, (p_lvl + 1) * 10)]))

	var bg_hero_id: int = int(player_data.get("profile_bg", player_data.get("profileBg", 0)))
	var bg_name = "Lý Thường Kiệt"
	if bg_hero_id > 0 and HeroDatabase:
		var hd = HeroDatabase.get_hero(bg_hero_id)
		bg_name = str(hd.get("name", "Danh tướng"))

	var t_disp = "Chưa trang bị"
	if p_title == "admin":
		t_disp = "ADMIN (Neon 7 sắc)"
	elif not p_title.is_empty():
		t_disp = p_title.to_upper()

	stats_grid.add_child(_create_battle_profile_stat_card("⚔️ TỈ LỆ THẮNG TRẬN", "%.1f%%" % p_rate if p_total > 0 else "0.0%", "%d Thắng · %d Bại (Tổng: %d)" % [p_wins, p_losses, p_total]))
	stats_grid.add_child(_create_battle_profile_stat_card("🎖️ QUÂN HÀM TRIỀU ĐÌNH", "%s %s (Bậc %d)" % [m_badge, m_name, m_tier], "Chiến công: %d điểm" % p_mil))
	stats_grid.add_child(_create_battle_profile_stat_card("👥 DANH TƯỚNG SỞ HỮU", "%d / 50 Danh Tướng" % p_gen, "Chiêu mộ: %d%% bộ sưu tập" % int(float(p_gen) / 50.0 * 100.0)))
	stats_grid.add_child(_create_battle_profile_stat_card("🏷️ DANH HIỆU & NỀN", t_disp, "Hình nền: %s" % bg_name))

	left_col.add_child(stats_grid)

	var btm_box = HBoxContainer.new()
	btm_box.alignment = BoxContainer.ALIGNMENT_CENTER
	var close_btn = Button.new()
	close_btn.text = "ĐÓNG HỒ SƠ"
	close_btn.custom_minimum_size = Vector2(160, 36)
	var cb_style = StyleBoxFlat.new()
	cb_style.bg_color = Color(0.20, 0.25, 0.35, 1.0)
	cb_style.corner_radius_top_left = 6
	cb_style.corner_radius_top_right = 6
	cb_style.corner_radius_bottom_right = 6
	cb_style.corner_radius_bottom_left = 6
	close_btn.add_theme_stylebox_override("normal", cb_style)
	close_btn.pressed.connect(func(): if is_instance_valid(dim): dim.queue_free())
	btm_box.add_child(close_btn)
	left_col.add_child(btm_box)

	# =========================================================================
	# === CỘT PHẢI: HÌNH NỀN TƯỚNG ĐẸP RỘNG RÃI KHÔNG BỊ CHE ĐI ================
	# =========================================================================
	var right_panel = PanelContainer.new()
	right_panel.custom_minimum_size = Vector2(440, 0)
	right_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_panel.clip_contents = true

	var rp_style = StyleBoxFlat.new()
	rp_style.bg_color = Color(0.04, 0.05, 0.09, 0.98)
	rp_style.border_width_left = 2
	rp_style.border_width_top = 2
	rp_style.border_width_right = 2
	rp_style.border_width_bottom = 2
	rp_style.border_color = Color(0.90, 0.74, 0.28, 0.85)
	rp_style.corner_radius_top_left = 10
	rp_style.corner_radius_top_right = 10
	rp_style.corner_radius_bottom_right = 10
	rp_style.corner_radius_bottom_left = 10
	rp_style.shadow_color = Color(0.85, 0.65, 0.15, 0.22)
	rp_style.shadow_size = 6
	right_panel.add_theme_stylebox_override("panel", rp_style)
	main_hbox.add_child(right_panel)

	var display_hero_id: int = bg_hero_id if bg_hero_id > 0 else 47
	var p_uid: String = str(player_data.get("user_id", player_data.get("userId", "")))
	var my_uid: String = AuthManager.current_user_id if AuthManager else ""
	var is_self_profile: bool = p_uid.is_empty() or (not my_uid.is_empty() and p_uid == my_uid)
	var bg_skin_id: String = str(player_data.get("profile_bg_skin", player_data.get("profileBgSkinId", ""))).strip_edges()
	if bg_skin_id.is_empty():
		bg_skin_id = HeroDatabase.get_equipped_skin_id(display_hero_id) if (is_self_profile and HeroDatabase and HeroDatabase.has_method("get_equipped_skin_id")) else "default"
	var hd: Dictionary = HeroDatabase.get_hero(display_hero_id) if HeroDatabase else {}
	var hero_name: String = str(hd.get("name", "Lý Thường Kiệt"))
	var hero_title: String = str(hd.get("title", "Nam Quốc Sơn Hà"))
	var hero_faction: String = str(hd.get("faction", "Đại Việt"))

	var hero_tex: Texture2D = null
	if HeroDatabase:
		hero_tex = HeroDatabase.get_skin_texture(display_hero_id, bg_skin_id)
		if not hero_tex:
			var av = str(hd.get("avatarPath", ""))
			if HeroDatabase.has_method("get_avatar_texture_for_skin"):
				hero_tex = HeroDatabase.get_avatar_texture_for_skin(av, display_hero_id, "default")
			else:
				hero_tex = HeroDatabase.get_avatar_texture(av, display_hero_id)
	if not hero_tex:
		var fallback_path = "res://assets/heroes_transparent/ly_thuong_kiet.png"
		if ResourceLoader.exists(fallback_path):
			hero_tex = load(fallback_path)

	var right_stack = Control.new()
	right_stack.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_stack.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right_panel.add_child(right_stack)

	var faction_path = "res://assets/ui/hero_backgrounds/bg_hero_yellow.png"
	if hero_faction == "Hậu Lê":
		faction_path = "res://assets/ui/hero_backgrounds/bg_hero_red.png"
	elif hero_faction == "Nguyễn":
		faction_path = "res://assets/ui/hero_backgrounds/bg_hero_green.png"
	elif hero_faction == "Tây Sơn":
		faction_path = "res://assets/ui/hero_backgrounds/bg_hero_blue.png"
	if ResourceLoader.exists(faction_path):
		var f_rect = TextureRect.new()
		f_rect.texture = load(faction_path)
		f_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
		f_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		f_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		f_rect.modulate = Color(1.0, 1.0, 1.0, 0.40)
		right_stack.add_child(f_rect)

	if hero_tex:
		var hero_img = TextureRect.new()
		hero_img.texture = hero_tex
		hero_img.set_anchors_preset(Control.PRESET_FULL_RECT)
		hero_img.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		hero_img.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		hero_img.mouse_filter = Control.MOUSE_FILTER_IGNORE
		hero_img.modulate = Color.WHITE
		right_stack.add_child(hero_img)

	var top_badge = PanelContainer.new()
	top_badge.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	top_badge.anchor_left = 1.0
	top_badge.anchor_right = 1.0
	top_badge.offset_left = -160
	top_badge.offset_right = -10
	top_badge.offset_top = 10
	top_badge.offset_bottom = 34
	var tb_st = StyleBoxFlat.new()
	tb_st.bg_color = Color(0.04, 0.06, 0.12, 0.85)
	tb_st.border_width_left = 1
	tb_st.border_width_top = 1
	tb_st.border_width_right = 1
	tb_st.border_width_bottom = 1
	tb_st.border_color = Color(0.90, 0.75, 0.30, 0.75)
	tb_st.corner_radius_top_left = 6
	tb_st.corner_radius_top_right = 6
	tb_st.corner_radius_bottom_right = 6
	tb_st.corner_radius_bottom_left = 6
	top_badge.add_theme_stylebox_override("panel", tb_st)

	var tb_lbl = Label.new()
	tb_lbl.text = "🖼️ HÌNH NỀN HỒ SƠ"
	tb_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tb_lbl.add_theme_font_size_override("font_size", 10)
	tb_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.45))
	top_badge.add_child(tb_lbl)
	right_stack.add_child(top_badge)

	var btm_plaque = PanelContainer.new()
	btm_plaque.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	btm_plaque.offset_top = -60
	var bp_st = StyleBoxFlat.new()
	bp_st.bg_color = Color(0.03, 0.04, 0.08, 0.88)
	bp_st.border_width_top = 1
	bp_st.border_color = Color(0.85, 0.70, 0.25, 0.6)
	bp_st.corner_radius_bottom_left = 10
	bp_st.corner_radius_bottom_right = 10
	btm_plaque.add_theme_stylebox_override("panel", bp_st)

	var bp_margin = MarginContainer.new()
	bp_margin.add_theme_constant_override("margin_left", 14)
	bp_margin.add_theme_constant_override("margin_right", 14)
	bp_margin.add_theme_constant_override("margin_top", 8)
	bp_margin.add_theme_constant_override("margin_bottom", 8)
	btm_plaque.add_child(bp_margin)

	var t_vbox = VBoxContainer.new()
	t_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	t_vbox.add_theme_constant_override("separation", 2)

	var h_name_lbl = Label.new()
	h_name_lbl.text = "⚔️ " + hero_name.to_upper()
	h_name_lbl.add_theme_font_size_override("font_size", 15)
	h_name_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.40))
	h_name_lbl.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	h_name_lbl.add_theme_constant_override("shadow_offset_y", 1)
	t_vbox.add_child(h_name_lbl)

	var h_sub_lbl = Label.new()
	h_sub_lbl.text = "%s • %s" % [hero_faction, hero_title]
	h_sub_lbl.add_theme_font_size_override("font_size", 11)
	h_sub_lbl.add_theme_color_override("font_color", Color(0.78, 0.82, 0.92, 0.85))
	t_vbox.add_child(h_sub_lbl)
	bp_margin.add_child(t_vbox)

	right_stack.add_child(btm_plaque)

func _create_battle_profile_stat_card(title: String, val_str: String, sub: String) -> PanelContainer:
	var pc = PanelContainer.new()
	pc.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	var ps = StyleBoxFlat.new()
	ps.bg_color = Color(0.08, 0.10, 0.16, 0.88)
	ps.border_width_left = 1
	ps.border_width_top = 1
	ps.border_width_right = 1
	ps.border_width_bottom = 1
	ps.border_color = Color(0.35, 0.45, 0.60, 0.5)
	ps.corner_radius_top_left = 8
	ps.corner_radius_top_right = 8
	ps.corner_radius_bottom_right = 8
	ps.corner_radius_bottom_left = 8
	pc.add_theme_stylebox_override("panel", ps)

	var m = MarginContainer.new()
	m.add_theme_constant_override("margin_left", 14)
	m.add_theme_constant_override("margin_right", 14)
	m.add_theme_constant_override("margin_top", 10)
	m.add_theme_constant_override("margin_bottom", 10)
	pc.add_child(m)

	var vb = VBoxContainer.new()
	vb.add_theme_constant_override("separation", 4)
	m.add_child(vb)

	var t_lbl = Label.new()
	t_lbl.text = title
	t_lbl.add_theme_font_size_override("font_size", 11)
	t_lbl.add_theme_color_override("font_color", Color(0.65, 0.75, 0.90))
	vb.add_child(t_lbl)

	var v_lbl = Label.new()
	v_lbl.text = val_str
	v_lbl.add_theme_font_size_override("font_size", 16)
	v_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65))
	vb.add_child(v_lbl)

	var s_lbl = Label.new()
	s_lbl.text = sub
	s_lbl.add_theme_font_size_override("font_size", 10)
	s_lbl.add_theme_color_override("font_color", Color(0.50, 0.55, 0.65))
	vb.add_child(s_lbl)

	return pc

func _ready() -> void:
	randomize()
	AudioManager.play_bgm("bgm_field")
	_setup_history_ui()
	var chat = preload("res://scenes/components/chat_panel.gd").new()
	chat.channel = "battle"
	chat.z_index = 40
	chat.player_profile_requested.connect(_show_battle_player_profile)
	add_child(chat)
	for reaction in [dodge_modal, rescue_modal]:
		reaction.visibility_changed.connect(func():
			var waiting: bool = dodge_modal.visible or rescue_modal.visible
			chat.toggle_button.disabled = waiting
			if waiting and chat.panel.visible:
				chat._set_open(false)
		)
	for overlay in [dodge_modal, rescue_modal, general_info_modal, victory_defeat_modal, iron_chain_modal, card_pick_modal]:
		overlay.z_as_relative = false
		overlay.z_index = 320
	# The reaction panels deliberately leave the hand area uncovered so cards stay selectable.
	dodge_modal.mouse_filter = Control.MOUSE_FILTER_IGNORE
	rescue_modal.mouse_filter = Control.MOUSE_FILTER_IGNORE

	# Connect buttons
	card_play_btn.pressed.connect(_on_card_play_btn_clicked)
	dodge_modal.visibility_changed.connect(_update_showcase_layout)
	resized.connect(_update_showcase_layout)
	$DodgeModal/Dim/Box.item_rect_changed.connect(_update_showcase_layout)
	end_turn_btn.pressed.connect(_on_end_turn_btn_clicked)
	hich_recast_btn.pressed.connect(_on_hich_recast_btn_clicked)
	if "--measure-reactions" in OS.get_cmdline_user_args():
		dodge_modal.visibility_changed.connect(func():
			reaction_input_started_ms = Time.get_ticks_msec() if dodge_modal.is_visible_in_tree() else -1
		)
		dodge_confirm_btn.pressed.connect(_measure_reaction_choice.bind("card"))
		dodge_pass_btn.pressed.connect(_measure_reaction_choice.bind("pass"))
	dodge_confirm_btn.pressed.connect(_on_dodge_confirmed)
	dodge_pass_btn.pressed.connect(_on_dodge_passed)

	# Nút bấm Khiên Mây Bện phán xét trong Dodge Modal (chỉ hiển thị khi có trang bị)
	var dodge_btn_hbox = dodge_confirm_btn.get_parent()
	if dodge_btn_hbox:
		dodge_khien_may_btn = Button.new()
		dodge_khien_may_btn.custom_minimum_size = Vector2(170, 36)
		dodge_khien_may_btn.text = "🎲 LẬT KHIÊN MÂY (ĐỎ = ĐỠ)"
		dodge_khien_may_btn.add_theme_font_size_override("font_size", 11)

		var km_style = StyleBoxFlat.new()
		km_style.bg_color = Color(0.10, 0.22, 0.35, 0.96)
		km_style.border_width_left = 2
		km_style.border_width_top = 2
		km_style.border_width_right = 2
		km_style.border_width_bottom = 2
		km_style.border_color = Color(0.35, 0.75, 1.0, 0.95)
		km_style.corner_radius_top_left = 6
		km_style.corner_radius_top_right = 6
		km_style.corner_radius_bottom_right = 6
		km_style.corner_radius_bottom_left = 6
		dodge_khien_may_btn.add_theme_stylebox_override("normal", km_style)
		dodge_khien_may_btn.add_theme_color_override("font_color", Color(0.75, 0.92, 1.0, 1.0))

		var dodge_style := StyleBoxFlat.new()
		dodge_style.bg_color = Color(0.08, 0.26, 0.16, 0.96)
		dodge_style.border_width_left = 2
		dodge_style.border_width_top = 2
		dodge_style.border_width_right = 2
		dodge_style.border_width_bottom = 2
		dodge_style.border_color = Color(0.35, 0.88, 0.50, 0.95)
		dodge_style.corner_radius_top_left = 6
		dodge_style.corner_radius_top_right = 6
		dodge_style.corner_radius_bottom_right = 6
		dodge_style.corner_radius_bottom_left = 6
		var dodge_hover := dodge_style.duplicate() as StyleBoxFlat
		dodge_hover.bg_color = Color(0.12, 0.36, 0.22, 1.0)
		dodge_hover.border_color = Color(0.52, 0.98, 0.65, 1.0)
		var dodge_disabled := dodge_style.duplicate() as StyleBoxFlat
		dodge_disabled.bg_color = Color(0.13, 0.15, 0.20, 0.94)
		dodge_disabled.border_color = Color(0.42, 0.46, 0.55, 0.82)
		dodge_confirm_btn.add_theme_stylebox_override("normal", dodge_style)
		dodge_confirm_btn.add_theme_stylebox_override("hover", dodge_hover)
		dodge_confirm_btn.add_theme_stylebox_override("pressed", dodge_style)
		dodge_confirm_btn.add_theme_stylebox_override("disabled", dodge_disabled)
		dodge_confirm_btn.add_theme_color_override("font_color", Color(0.85, 1.0, 0.90, 1.0))
		dodge_confirm_btn.add_theme_color_override("font_hover_color", Color.WHITE)
		dodge_confirm_btn.add_theme_color_override("font_disabled_color", Color(0.82, 0.86, 0.92, 0.98))

		var pass_style := StyleBoxFlat.new()
		pass_style.bg_color = Color(0.26, 0.08, 0.08, 0.96)
		pass_style.border_width_left = 2
		pass_style.border_width_top = 2
		pass_style.border_width_right = 2
		pass_style.border_width_bottom = 2
		pass_style.border_color = Color(0.92, 0.35, 0.30, 0.95)
		pass_style.corner_radius_top_left = 6
		pass_style.corner_radius_top_right = 6
		pass_style.corner_radius_bottom_right = 6
		pass_style.corner_radius_bottom_left = 6
		dodge_pass_btn.add_theme_stylebox_override("normal", pass_style)
		dodge_pass_btn.add_theme_color_override("font_color", Color(1.0, 0.88, 0.85, 1.0))

		dodge_btn_hbox.add_child(dodge_khien_may_btn)
		dodge_btn_hbox.move_child(dodge_khien_may_btn, 0)
		if "--measure-reactions" in OS.get_cmdline_user_args():
			dodge_khien_may_btn.pressed.connect(_measure_reaction_choice.bind("shield"))
		dodge_khien_may_btn.pressed.connect(_on_dodge_khien_may_clicked)
		dodge_khien_may_btn.visible = false

	rescue_confirm_btn.pressed.connect(_on_rescue_confirmed)
	rescue_pass_btn.pressed.connect(_on_rescue_passed)
	if is_instance_valid(info_close_x_btn):
		info_close_x_btn.pressed.connect(_hide_general_info_modal)
	if is_instance_valid(info_close_btn):
		info_close_btn.pressed.connect(_hide_general_info_modal)
	victory_return_btn.pressed.connect(_on_return_home_clicked)
	iron_chain_confirm_btn.pressed.connect(_on_iron_chain_confirmed)
	iron_chain_cancel_btn.pressed.connect(_hide_iron_chain_modal)
	card_pick_confirm_btn.pressed.connect(_on_card_pick_confirmed)
	card_pick_cancel_btn.pressed.connect(_hide_card_pick_modal)
	_setup_lien_chau_prompt()
	_setup_action_button_styles()
	_setup_battle_utility_bar()

	dodge_modal.visible = false
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false
	rescue_modal.visible = false
	general_info_modal.visible = false
	victory_defeat_modal.visible = false
	iron_chain_modal.visible = false
	card_pick_modal.visible = false
	card_pick_modal.mouse_filter = Control.MOUSE_FILTER_IGNORE
	card_pick_submission_pending = false
	card_pick_submitted_selection_id = ""
	card_pick_current_selection.clear()
	local_card_pick_completed = true
	center_showcase.visible = false
	card_play_btn.visible = false
	hich_recast_btn.visible = false
	end_turn_btn.visible = false
	if has_node("TableTop/TurnInfoBar"):
		get_node("TableTop/TurnInfoBar").visible = false

	_start_ambient_effects()
	_init_deck()
	if "--screenshot-eight-seats" in OS.get_cmdline_user_args():
		var roles := ["LOYALIST", "REBEL", "KING", "REBEL", "SPY", "LOYALIST", "REBEL", "REBEL"]
		var slots := []
		for i in roles.size():
			slots.append({"seat": i + 1, "role": roles[i]})
		AppwriteMatchmaking.current_room = {"modeId": "dynasty_8", "slots": slots}
	_init_generals_from_draft()
	chat.set_battle_seat_count(battle_seat_count)

	# Handle headless screenshot test
	var cmd_args = OS.get_cmdline_user_args()
	if cmd_args.is_empty():
		cmd_args = OS.get_cmdline_args()

	var is_screenshot_test = false
	for a in cmd_args:
		if a.begins_with("--screenshot"):
			is_screenshot_test = true
			break
	var is_forced_practice := (NetworkClient != null and NetworkClient.pending_offline_practice)
	var lesson := NetworkClient.practice_lesson if is_forced_practice else ""
	if NetworkClient:
		NetworkClient.pending_offline_practice = false
		NetworkClient.practice_lesson = ""
		if NetworkClient.pending_draft_opening:
			NetworkClient.pending_draft_opening = false
			if not is_screenshot_test:
				_show_battle_opening()
	if is_forced_practice:
		battle_mode_id = "practice_2v2"
	elif not is_screenshot_test:
		_apply_match_entry_stake()

	# Kết nối WebSocket Realtime Local Server
	if NetworkClient and not is_screenshot_test and not is_forced_practice:
		if not NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.connect(_on_network_action_received)
		if not NetworkClient.connection_established.is_connected(_on_network_connected):
			NetworkClient.connection_established.connect(_on_network_connected)
		if not NetworkClient.connection_closed.is_connected(_on_network_connection_closed):
			NetworkClient.connection_closed.connect(_on_network_connection_closed)
		if not NetworkClient.player_joined.is_connected(_on_network_player_joined):
			NetworkClient.player_joined.connect(_on_network_player_joined)
		if not NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.connect(_on_network_game_state_updated)
		if not NetworkClient.error_received.is_connected(_on_network_error_received):
			NetworkClient.error_received.connect(_on_network_error_received)
		var is_online_match = not is_screenshot_test and (
			(AppwriteMatchmaking and AppwriteMatchmaking.current_room is Dictionary and not AppwriteMatchmaking.current_room.is_empty())
			or (NetworkClient and not NetworkClient.room_id.is_empty())
			or (NetworkClient and NetworkClient.has_active_match())
			or (NetworkClient and (NetworkClient.is_connected_to_server or NetworkClient.is_connecting()))
		)
		if is_online_match:
			is_network_mode = true
			if NetworkClient.is_connected_to_server:
				_on_network_connected()
			else:
				_show_reconnect_banner(true, "🌐 Đang kết nối máy chủ để đồng bộ trận đấu...")
				var wait_t = 0.0
				while wait_t < 12.0 and not NetworkClient.is_connected_to_server:
					await get_tree().create_timer(0.2).timeout
					wait_t += 0.2
				if NetworkClient.is_connected_to_server:
					_on_network_connected()
				else:
					_show_reconnect_banner(true, "⚠️ Mất kết nối tới máy chủ. Đang thử kết nối lại...")
		elif NetworkClient.is_connected_to_server:
			is_network_mode = true
			_on_network_connected()

	_add_log("⚔️ Đấu Trường Đại Việt: vai trò Vương Triều được giữ bí mật.")
	_add_log("📜 Thứ tự ra bài bắt đầu từ Quân Vương rồi lần lượt theo ghế.")

	if not is_network_mode and (not is_screenshot_test or not lesson.is_empty()):
		_add_log("⚔️ Chế độ Đấu Trường Cục Bộ (Local vs AI).")
		_show_battle_opening()
		if lesson in ["range", "borrow"]:
			_prepare_practice_lesson(lesson)
		_deal_initial_hands()
		_start_turn(1)
		if lesson == "range":
			desc_text.text = "Chọn Trảm, thử ghế 3 ngoài tầm rồi chọn ghế 2 để đánh."
		elif lesson == "borrow":
			desc_text.text = "Chọn Mượn Gươm, chạm chủ kiếm ở ghế 2 rồi chọn người bị Trảm ở ghế 4."
	if "--screenshot-delayed-tricks" in cmd_args:
		# Chờ đồng bộ mạng ổn định
		await get_tree().create_timer(0.8).timeout
		# Gắn Cắt Đường Lương lên Ghế 2, Trầm Ảo Sa Bẫy lên Ghế 3, và Đại Hồng Thủy lên Ghế 1
		if generals_data.has(1):
			var p1 = generals_data[1]
			p1["has_dai_hong_thuy"] = true
			p1["has_lightning"] = true # Legacy snapshot compatibility.
			p1["avatar_node"].set_delayed_trick("dai_hong_thuy", true)
		if generals_data.has(2):
			var p2 = generals_data[2]
			p2["has_cat_luong"] = true
			p2["avatar_node"].set_delayed_trick("cat_luong", true)
		if generals_data.has(3):
			var p3 = generals_data[3]
			p3["has_tram_ao"] = true
			p3["avatar_node"].set_delayed_trick("tram_ao", true)
		if generals_data.has(4):
			var p4 = generals_data[4]
			p4["has_cat_luong"] = true
			p4["has_tram_ao"] = true
			p4["avatar_node"].set_delayed_trick("cat_luong", true)
			p4["avatar_node"].set_delayed_trick("tram_ao", true)

		await get_tree().create_timer(0.6).timeout
		_save_viewport_screenshot("res://battle_2v2_delayed_tricks_screenshot.png")
		get_tree().quit()

	if "--screenshot-bai-coc" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().create_timer(0.3).timeout
		if generals_data.has(1):
			var p1 = generals_data[1]
			p1["has_bai_coc"] = true
			p1["avatar_node"].set_delayed_trick("bai_coc", true)
		var test_judge_card = {"id": "D80_TH_S9_BaiCocBachDang", "name": "Bãi Cọc Bạch Đằng", "suit": "Spade", "rank": 9}
		_show_judgement_result(false, "Bãi Cọc Bạch Đằng", test_judge_card)
		await get_tree().create_timer(0.85).timeout
		_save_viewport_screenshot("res://battle_2v2_bai_coc_screenshot.png")
		_stop_test_audio()
		var bai_coc_test_root = get_node_or_null("JudgementRevealRoot")
		if bai_coc_test_root and is_instance_valid(bai_coc_test_root):
			bai_coc_test_root.queue_free()
		await get_tree().process_frame
		get_tree().quit()

	if "--screenshot-bai-coc-safe" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().create_timer(0.3).timeout
		if generals_data.has(1):
			var p1 = generals_data[1]
			p1["has_bai_coc"] = true
			p1["avatar_node"].set_delayed_trick("bai_coc", true)
		var test_judge_card = {"id": "D80_CB_H8_BanhChung", "name": "Bánh Chưng", "suit": "Heart", "rank": 8}
		_show_judgement_result(true, "Bãi Cọc Bạch Đằng", test_judge_card)
		await get_tree().create_timer(0.85).timeout
		_save_viewport_screenshot("res://battle_2v2_bai_coc_safe_screenshot.png")
		_stop_test_audio()
		var bai_coc_safe_test_root = get_node_or_null("JudgementRevealRoot")
		if bai_coc_safe_test_root and is_instance_valid(bai_coc_safe_test_root):
			bai_coc_safe_test_root.queue_free()
		await get_tree().process_frame
		get_tree().quit()

	if "--test-table-card-choices" in cmd_args:
		var choices_ok := await _test_table_card_choices()
		_stop_test_audio()
		await get_tree().create_timer(0.9).timeout
		get_tree().quit(0 if choices_ok else 1)
		return

	if "--test-reaction-card-selection" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().process_frame
		var test_passed = _run_reaction_card_selection_test()
		_stop_test_audio()
		var test_judgement = get_node_or_null("JudgementRevealRoot")
		if test_judgement and is_instance_valid(test_judgement):
			test_judgement.queue_free()
		await get_tree().process_frame
		await get_tree().create_timer(0.9).timeout
		if test_passed:
			print("[TEST PASS] Rescue cards, Borrow Sword Slash, and Bai Coc judgement")
			get_tree().quit(0)
		else:
			push_error("[TEST FAIL] Reaction card selection regression")
			get_tree().quit(1)

	if "--test-hung-suc-action" in cmd_args:
		is_network_mode = false
		is_player_turn = true
		current_server_phase = "PLAY"
		generals_data[my_seat]["equipment_cards"] = [{
			"id": "test_hung_suc_equipped",
			"name": "Trường Đao Nam Sơn",
			"rank": 7,
			"suit": "Spade",
			"category": 1,
			"subType": 6,
			"desc": "Vũ khí đang trang bị"
		}]
		_on_general_skill_clicked(my_seat, "hung_suc")
		await get_tree().process_frame
		var equipped_preview: Control = null
		for child in hand_container.get_children():
			if child.has_meta("hung_suc_equipped_preview"):
				equipped_preview = child
				break
		var equipped_badge = equipped_preview.get_node_or_null("EquippedBadge") if is_instance_valid(equipped_preview) else null
		var equipped_preview_ok = is_instance_valid(equipped_preview) and is_instance_valid(equipped_badge) \
			and equipped_badge.text == "ĐANG MANG" and equipped_badge.get_theme_color("font_color") == Color(1.0, 0.08, 0.08, 1.0)
		hung_suc_submission_pending = true
		selected_target_seat = 2
		_on_network_action_received({
			"type": "HUNG_SUC_TRIGGERED",
			"actionSeq": 999001,
			"casterSeat": my_seat,
			"targetSeat": 2,
			"cardId": "test_hung_suc_weapon",
			"cardName": "Trường Đao Nam Sơn",
			"description": "Phùng Hải kích hoạt Hùng Sức."
		})
		await get_tree().process_frame
		var preview_removed = true
		for child in hand_container.get_children():
			if child.has_meta("hung_suc_equipped_preview"):
				preview_removed = false
		_on_general_skill_clicked(my_seat, "hung_suc")
		var second_use_blocked = (not is_targeting_hung_suc) and ("HungSuc" in (generals_data[my_seat].get("used_skills_keys", []) as Array))
		if equipped_preview_ok and preview_removed and second_use_blocked and not is_targeting_hung_suc and not hung_suc_submission_pending and selected_target_seat == -1:
			print("[TEST PASS] Hùng Sức chọn được Vũ Khí đang mang")
			await get_tree().create_timer(2.5).timeout
			get_tree().quit(0)
		else:
			push_error("[TEST FAIL] Hùng Sức chưa hiện hoặc chưa bỏ được Vũ Khí đang mang")
			get_tree().quit(1)

	if "--test-cai-cach-equipment" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().process_frame
		is_player_turn = true
		current_server_phase = "PLAY"
		var test_cai_cach_equipment = {
			"id": "test_cai_cach_armor",
			"name": "Giáp Đồng Sơn Vi",
			"rank": 8,
			"suit": "Club",
			"category": 1,
			"subType": 7,
			"desc": "Áo giáp đang trang bị"
		}
		_sync_player_equipments_from_server(my_seat, [test_cai_cach_equipment])
		_on_general_skill_clicked(my_seat, "cai_cach")
		await get_tree().process_frame
		var cai_cach_preview: Control = null
		for child in hand_container.get_children():
			if child.has_meta("hung_suc_equipped_preview"):
				cai_cach_preview = child
				break
		var cai_cach_badge = cai_cach_preview.get_node_or_null("EquippedBadge") if is_instance_valid(cai_cach_preview) else null
		var preview_ok = is_instance_valid(cai_cach_preview) and is_instance_valid(cai_cach_badge) and cai_cach_badge.text == "ĐANG MANG"
		_on_general_skill_clicked(my_seat, "cai_cach")
		await get_tree().process_frame
		var preview_removed_after_cancel = true
		for child in hand_container.get_children():
			if child.has_meta("hung_suc_equipped_preview"):
				preview_removed_after_cancel = false
		var avatar = generals_data[my_seat].get("avatar_node")
		var armor_label = avatar.get_node_or_null("Frame/EquipContainer/ArmorSlot/Label") if is_instance_valid(avatar) else null
		var equipment_preserved = generals_data[my_seat].get("equipment_cards", []).size() == 1 \
			and is_instance_valid(armor_label) and "Giáp Đồng Sơn Vi" in armor_label.text
		if preview_ok and preview_removed_after_cancel and equipment_preserved and not is_targeting_cai_cach:
			print("[TEST PASS] Cải Cách chọn được Trang bị đang mang và hủy không làm mất Trang bị")
			await get_tree().create_timer(2.5).timeout
			get_tree().quit(0)
		else:
			push_error("[TEST FAIL] Cải Cách: preview=%s removed=%s preserved=%s targeting=%s equips=%s equipped_armor=%s armor=%s" % [preview_ok, preview_removed_after_cancel, equipment_preserved, is_targeting_cai_cach, generals_data[my_seat].get("equipment_cards", []).size(), generals_data[my_seat].get("equipped_armor", "<missing>"), armor_label.text if is_instance_valid(armor_label) else "<missing>"])
			get_tree().quit(1)

	if "--test-chinh-thong-button" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().process_frame
		current_server_phase = "AWAIT_CHINH_THONG_TARGET"
		current_waiting_seat = my_seat
		is_player_turn = false
		is_targeting_chinh_thong = true
		selected_target_seat = -1
		_update_action_btn()
		var initial_button_ok = card_play_btn.visible and card_play_btn.disabled
		var chinh_thong_target = 2 if my_seat != 2 else 3
		_on_general_avatar_clicked(chinh_thong_target)
		_update_action_btn()
		_update_action_btn()
		var selected_button_ok = card_play_btn.visible and not card_play_btn.disabled and selected_target_seat == chinh_thong_target and card_play_btn.text == "📜 DÙNG CHÍNH THỐNG"
		if initial_button_ok and selected_button_ok:
			print("[TEST PASS] Nút Chính Thống giữ nguyên sau khi chọn mục tiêu và cập nhật UI")
			await get_tree().create_timer(2.5).timeout
			get_tree().quit(0)
		else:
			push_error("[TEST FAIL] Nút Chính Thống bị ẩn hoặc vô hiệu sau khi chọn mục tiêu")
			get_tree().quit(1)

	if "--test-da-trach-banner" in cmd_args:
		is_network_mode = false
		_on_network_action_received({
			"type": "DA_TRACH_TRIGGERED",
			"actionSeq": 999002,
			"casterSeat": my_seat,
			"targetSeat": 2,
			"cardId": "test_da_trach_slash",
			"cardName": "Trảm",
			"description": "Triệu Quang Phục kích hoạt Dạ Trạch."
		})
		await get_tree().process_frame
		var da_trach_avatar = generals_data.get(2, {}).get("avatar_node")
		var banner_started = is_instance_valid(da_trach_avatar) and da_trach_avatar.get_node_or_null("SkillActivationBanner") != null
		await get_tree().create_timer(1.7).timeout
		var banner_still_visible = is_instance_valid(da_trach_avatar) and da_trach_avatar.get_node_or_null("SkillActivationBanner") != null
		await get_tree().create_timer(0.5).timeout
		var banner_finished = is_instance_valid(da_trach_avatar) and da_trach_avatar.get_node_or_null("SkillActivationBanner") == null
		if banner_started and banner_still_visible and banner_finished:
			print("[TEST PASS] Dạ Trạch hiện trên tướng 2 giây rồi biến mất")
			get_tree().quit(0)
		else:
			push_error("[TEST FAIL] Thời gian hiển thị Dạ Trạch không đúng")
			get_tree().quit(1)

	if "--test-ai-slash-da-trach" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().process_frame

		# Setup Seat 1 as Triệu Quang Phục (Hero 14)
		generals_data[1]["hero_id"] = 14
		generals_data[1]["name"] = "Triệu Quang Phục"
		generals_data[1]["hero_data"] = {"id": 14, "name": "Triệu Quang Phục"}
		generals_data[1]["hand_count"] = 0
		generals_data[1]["hand_cards"] = []
		generals_data[1]["is_alive"] = true
		generals_data[1]["hp"] = 4
		generals_data[1]["isDragon"] = true
		if is_instance_valid(hand_container) and my_seat == 1:
			for c in hand_container.get_children():
				c.queue_free()

		# Setup Seat 3 as another general (Cao Lỗ) with cards
		generals_data[3]["hero_id"] = 1
		generals_data[3]["name"] = "Cao Lỗ"
		generals_data[3]["hero_data"] = {"id": 1, "name": "Cao Lỗ"}
		generals_data[3]["hand_count"] = 2
		generals_data[3]["hand_cards"] = [{"name": "Đỡ"}, {"name": "Trảm"}]
		generals_data[3]["is_alive"] = true
		generals_data[3]["hp"] = 3
		generals_data[3]["isDragon"] = true

		# Setup Seat 2 as AI (Team Tiger)
		generals_data[2]["isDragon"] = false
		generals_data[2]["is_alive"] = true
		generals_data[2]["hp"] = 4
		generals_data[2]["hand_cards"] = [{"name": "Trảm", "suit": "Spade", "rank": 7}]
		generals_data[2]["hand_count"] = 1

		# 1. Test immunity helper
		var tqp_empty_blocked = _is_da_trach_slash_blocked(1)
		var other_blocked = _is_da_trach_slash_blocked(3)
		if not tqp_empty_blocked or other_blocked:
			push_error("[TEST FAIL] _is_da_trach_slash_blocked: tqp_empty=%s (want true), other=%s (want false)" % [tqp_empty_blocked, other_blocked])
			get_tree().quit(1)
			return

		# 2. When Triệu Quang Phục has cards, he is NOT blocked
		generals_data[1]["hand_count"] = 1
		generals_data[1]["hand_cards"] = [{"name": "Trảm"}]
		if my_seat == 1 and is_instance_valid(hand_container):
			generals_data[1]["isPlayer"] = false # test as general dict
		var tqp_with_cards_blocked = _is_da_trach_slash_blocked(1)
		if tqp_with_cards_blocked:
			push_error("[TEST FAIL] Triệu Quang Phục có bài nhưng vẫn bị tính là Dạ Trạch chặn!")
			get_tree().quit(1)
			return

		# Reset Triệu Quang Phục to 0 cards
		generals_data[1]["hand_count"] = 0
		generals_data[1]["hand_cards"] = []

		# 3. Test AI filtering: enemies = [1, 3]
		var enemies_test = [1, 3]
		var valid_targets: Array = []
		for e_seat in enemies_test:
			if _is_da_trach_slash_blocked(e_seat):
				continue
			valid_targets.append(e_seat)

		if valid_targets != [3]:
			push_error("[TEST FAIL] valid_targets should be [3], got %s" % str(valid_targets))
			get_tree().quit(1)
			return

		# 4. Test AI when ONLY Triệu Quang Phục with 0 cards is enemy
		var solo_enemy = [1]
		var solo_valid: Array = []
		for e_seat in solo_enemy:
			if _is_da_trach_slash_blocked(e_seat):
				continue
			solo_valid.append(e_seat)

		if not solo_valid.is_empty():
			push_error("[TEST FAIL] solo_valid should be empty, got %s" % str(solo_valid))
			get_tree().quit(1)
			return

		print("[TEST PASS] AI Trảm skip Triệu Quang Phục khi không có bài hoàn toàn chính xác!")
		_stop_test_audio()
		await get_tree().create_timer(0.3).timeout
		get_tree().quit(0)
		return


	if "--test-skill-voice-variants" in cmd_args:
		AudioManager.is_muted = false
		AudioManager.voice_volume = 1.0
		var voice_cases := [
			["Dạ Trạch", false, "da_trach.wav"],
			["Dạ Trạch", true, "da_trach_female.wav"],
			["Cải Cách", false, "cai_cach_female.wav"],
			["Vạn An", true, "van_an.wav"],
			["Nam Quốc Sơn Hà", false, "nam_quoc_son_ha.wav"],
		]
		for voice_case in voice_cases:
			AudioManager.voice_player.stop()
			AudioManager.voice_player.stream = null
			AudioManager.play_voice(voice_case[0], voice_case[1])
			var stream := AudioManager.voice_player.stream
			if not AudioManager.has_voice(voice_case[0]) or not stream or not AudioManager.voice_player.playing or stream.resource_path.get_file() != voice_case[2]:
				push_error("[TEST FAIL] Skill voice playback: %s" % voice_case[2])
				get_tree().quit(1)
				return
		_stop_test_audio()
		print("[TEST PASS] Skill voices: default, female and female-only fallback")
		get_tree().quit(0)
		return

	if "--test-all-skill-feedback" in cmd_args:
		is_network_mode = false
		AudioManager.is_muted = false
		AudioManager.voice_volume = 1.0
		AudioManager.stop_battle_voice()
		var checks := {}
		var missing: Array[String] = []
		for hero in HeroDatabase.all_heroes:
			var clip := load("res://assets/audio/hero_quotes/%s.ogg" % hero.slug) as AudioStreamOggVorbis
			if not clip or clip.get_length() <= 0.0 or clip.loop:
				missing.append(hero.slug)
		checks["roster"] = missing.is_empty() and HeroDatabase.all_heroes.size() == 100
		var male = generals_data[2]["avatar_node"]
		var female = generals_data[3]["avatar_node"]
		male.general_id = "ly_thuong_kiet"
		female.general_id = "le_chan"
		var player := AudioManager.voice_player
		_on_network_action_received({"type": "USE_SKILL", "casterSeat": 2, "actionSeq": 101,
			"skillActivations": [{"name": "Tiến Thoái", "seat": 2}, {"name": "Tiến Thoái", "seat": 3}]})
		AudioManager.play_voice("Trảm")
		checks["owners"] = player.stream != null and player.stream.resource_path.ends_with("/ly_thuong_kiet.ogg") and male.skill_banner.text == "TIẾN THOÁI" and female.skill_banner.text == "TIẾN THOÁI"
		checks["legacy_defense"] = _get_skill_activations({"type": "DODGE_SUCCESS", "targetSeat": 3, "defenseSkill": "Ẩn Tích"}) == [{"name": "Ẩn Tích", "seat": 3}]
		var deadline := Time.get_ticks_msec() + 3500
		while Time.get_ticks_msec() < deadline and not (player.stream and player.stream.resource_path.ends_with("/le_chan.ogg")):
			await get_tree().process_frame
		checks["next_speaker"] = player.stream != null and player.stream.resource_path.ends_with("/le_chan.ogg")
		AudioManager.play_hero_quote("HERO_47")
		AudioManager.stop_battle_voice()
		checks["exit"] = not player.playing and AudioManager._pending_quotes.is_empty()
		_on_network_action_received({"type": "NAM_QUOC_SON_HA_PROMPT", "casterSeat": 2, "actionSeq": 102})
		checks["prompt_silent"] = not player.playing
		_on_network_action_received({"type": "NAM_QUOC_SON_HA_BUFF", "casterSeat": 2, "targetSeats": [4], "actionSeq": 103})
		checks["confirmed_immediately"] = player.playing and player.stream.resource_path.ends_with("/ly_thuong_kiet.ogg")
		AudioManager.stop_battle_voice()
		_show_activated_skills([{"name": "Giáp Đồng Sơn Vi", "seat": 4}])
		checks["equipment"] = not player.playing
		AudioManager.play_hero_quote("unknown_general")
		checks["unknown"] = not player.playing
		AudioManager.is_muted = true
		AudioManager.play_hero_quote("4")
		checks["muted"] = not player.playing
		AudioManager.is_muted = false
		AudioManager.play_voice("Trảm")
		checks["card"] = player.stream != null and player.stream.resource_path.ends_with("/tram.wav")
		_stop_test_audio()
		await get_tree().create_timer(0.35).timeout
		if not checks.values().has(false):
			print("[TEST PASS] Giọng kỹ năng theo tướng, chữ trên đúng ghế và thứ tự phát")
			get_tree().quit(0)
		else:
			push_error("[TEST FAIL] Skill quotes: %s missing=%s" % [checks, missing])
			get_tree().quit(1)
		return

	if "--test-equipment-card-pick" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		var equipment_labels_are_correct = _get_equipment_slot_title({"subType": 6}, "Nỏ Thần Kim Quy") == "🗡️ VŨ KHÍ" \
			and _get_equipment_slot_title({"subType": 7}, "Giáp Đồng Sơn Vi") == "🛡️ ÁO GIÁP" \
			and _get_equipment_slot_title({"subType": 8}, "Ngựa Trắng Thuần Nông") == "🐎 NGỰA CÔNG" \
			and _get_equipment_slot_title({"subType": 9}, "Voi Chiến Đại Việt") == "🐘 NGỰA THỦ" \
			and _get_equipment_slot_title({"subType": 27}, "Trống Đồng Đông Sơn") == "🥁 BẢO VẬT"
		var old_judgement = get_node_or_null("JudgementRevealRoot")
		if old_judgement and is_instance_valid(old_judgement):
			old_judgement.queue_free()
		await get_tree().process_frame
		_on_network_action_received({
			"actionSeq": 987654,
			"type": "SLASH_BLOCKED_BY_ARMOR",
			"casterSeat": 2,
			"targetSeat": 1,
			"cardName": "Trảm",
			"judgeCard": {"id": "stale_judge", "name": "Bài Phán Xét", "suit": "Spade", "rank": 9}
		})
		await get_tree().process_frame
		var armor_block_keeps_bai_coc_judgement = get_node_or_null("JudgementRevealRoot") != null
		var test_judgement = get_node_or_null("JudgementRevealRoot")
		if test_judgement and is_instance_valid(test_judgement):
			await test_judgement.tree_exited
		for entry in showcase_entries:
			var showcase_node = entry.get("node")
			if showcase_node and is_instance_valid(showcase_node):
				showcase_node.queue_free()
		showcase_entries.clear()
		await get_tree().process_frame
		# Đợi tween Giáp Đồng khép lại trước khi đóng tiến trình test.
		await get_tree().create_timer(2.0).timeout
		if equipment_labels_are_correct and armor_block_keeps_bai_coc_judgement:
			print("[TEST PASS] Equipment labels and Bãi Cọc before Giáp Đồng block")
			_stop_test_audio()
			await get_tree().create_timer(0.25).timeout
			get_tree().quit(0)
		else:
			push_error("[TEST FAIL] Equipment labels or Bãi Cọc judgement regression")
			get_tree().quit(1)

	if "--screenshot-song-cung-modal" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().create_timer(0.3).timeout
		_deal_initial_hands()
		if generals_data.has(1):
			generals_data[1]["equipped_weapon"] = "Song Cung Mường Nhạ"
			generals_data[1]["avatar_node"].set_equipment("weapon", "Song Cung Mường Nhạ", "K Đen")
		_prompt_song_cung_modal(2, 40.0)
		if hand_container.get_child_count() > 0:
			_handle_song_cung_card_selection(hand_container.get_child(0))
		await get_tree().create_timer(0.6).timeout
		_save_viewport_screenshot("res://battle_2v2_song_cung_screenshot.png")
		get_tree().quit()

	if "--screenshot-mua-ten" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().create_timer(0.3).timeout
		for ch in hand_container.get_children():
			ch.queue_free()
		await get_tree().process_frame
		var test_hand = [
			{"id": "c1", "name": "Trảm", "suit": "Spade", "rank": 7, "cat": 0, "subType": 0, "desc": "Tấn công 1 tướng trong tầm"},
			{"id": "c2", "name": "Đỡ", "suit": "Diamond", "rank": 2, "cat": 0, "subType": 3, "desc": "Hóa giải Trảm hoặc Mưa Tên"},
			{"id": "c3", "name": "Bánh Chưng", "suit": "Heart", "rank": 9, "cat": 0, "subType": 4, "desc": "Hồi 1 máu"},
			{"id": "c4", "name": "Mượn Gươm", "suit": "Club", "rank": 9, "cat": 2, "subType": 14, "desc": "Mượn vũ khí"}
		]
		for c in test_hand:
			var card_ui = CardUIScene.instantiate()
			hand_container.add_child(card_ui)
			card_ui.setup_card_data(c["id"], c["name"], c["rank"], c["suit"], c["cat"], c["desc"], c["subType"])
			card_ui.card_clicked.connect(func(_node): _on_player_hand_card_clicked(card_ui, c))
		_relayout_hand_cards()
		dodge_attacker_seat = 2
		_prompt_reaction_modal(
			"🏹 NÉ MƯA TÊN LIÊN CHÂU",
			"⚠️ Tướng 2 vừa dùng [Mưa Tên Liên Châu]!\nHãy chạm chọn 1 lá [Đỡ] trên tay để hóa giải hoặc bấm [CHỊU ĐÒN]:",
			"Đỡ",
			_format_damage_pass_text(1),
			"🛡️ ĐÁNH [ĐỠ] ĐỂ NÉ",
			40.0,
			false,
			true,
			false,
			false
		)
		await get_tree().create_timer(0.6).timeout
		_save_viewport_screenshot("res://battle_2v2_mua_ten_screenshot.png")
		get_tree().quit()

	if "--screenshot-drum-reveal" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if NetworkClient and NetworkClient.action_received.is_connected(_on_network_action_received):
			NetworkClient.action_received.disconnect(_on_network_action_received)
		await get_tree().create_timer(0.3).timeout
		_deal_initial_hands()
		var sample_cards = [
			{"id": "d1", "name": "Trảm - Hỏa", "suit": "Heart", "rank": 9, "category": 0, "subType": 1, "desc": "Tấn công 1 tướng trong tầm gây 1 sát thương Hỏa"},
			{"id": "d2", "name": "Đỡ", "suit": "Diamond", "rank": 2, "category": 0, "subType": 3, "desc": "Hóa giải đòn Trảm"},
			{"id": "d3", "name": "Song Cung Mường Nhạ", "suit": "Spade", "rank": 9, "category": 1, "subType": 6, "desc": "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương"},
			{"id": "d4", "name": "Bánh Chưng", "suit": "Heart", "rank": 8, "category": 0, "subType": 4, "desc": "Hồi 1 đóa sen máu khi bị thương"},
			{"id": "d5", "name": "Dụng Binh Như Thần", "suit": "Club", "rank": 7, "category": 2, "subType": 13, "desc": "Rút ngay 2 lá bài từ cọc rút"}
		]
		_show_drum_reveal_modal(2, sample_cards)
		if drum_reveal_cards_box and drum_reveal_cards_box.get_child_count() > 0:
			var first_card = drum_reveal_cards_box.get_child(0)
			if first_card.has_method("set_selected"):
				first_card.set_selected(true)
			if drum_reveal_status_lbl:
				drum_reveal_status_lbl.text = "👉 [10 Đỏ Trảm - Hỏa]: Tấn công 1 tướng trong tầm gây 1 sát thương Hỏa, lan qua Xích Tâm Tỏa."
		await get_tree().create_timer(0.6).timeout
		_save_viewport_screenshot("res://battle_2v2_drum_reveal_screenshot.png")
		get_tree().quit()

	if "--screenshot-drum-button" in cmd_args:
		await get_tree().create_timer(0.3).timeout
		var drum_owner = generals_data.get(my_seat, {})
		var drum_avatar = drum_owner.get("avatar_node")
		if drum_owner.is_empty() or not is_instance_valid(drum_avatar) or not is_instance_valid(drum_avatar.skill_btn):
			push_error("[Test Drum Button] Không tạo được nút Điểm Trống.")
			get_tree().quit()
			return
		drum_owner["equipped_treasure"] = "Trống Đồng Đông Sơn"
		drum_avatar.set_equipment("treasure", "Trống Đồng Đông Sơn", "K Đen")
		drum_avatar.set_skill("🥁 ĐIỂM TRỐNG")
		drum_avatar.set_skill_buttons([
			{"id": "drum", "text": "🥁 ĐIỂM TRỐNG"},
			{"id": "future_skill", "text": "⚡ KỸ NĂNG MỚI"}
		])
		await get_tree().process_frame
		var stack_buttons = drum_avatar.skill_buttons
		var stacked_without_overlap = stack_buttons.size() >= 2 and stack_buttons[0].get_global_rect().end.y <= stack_buttons[1].get_global_rect().position.y
		var stack_receives_clicks_above_avatar = drum_avatar.skill_button_stack.z_index > drum_avatar.click_btn.z_index \
			and not drum_avatar.skill_button_stack.z_as_relative \
			and drum_avatar.skill_button_stack.mouse_filter == Control.MOUSE_FILTER_STOP \
			and drum_avatar.skill_btn.mouse_filter == Control.MOUSE_FILTER_STOP \
			and drum_avatar.skill_button_stack.get_index() > drum_avatar.click_btn.get_index()
		drum_avatar.set_skill("🥁 ĐIỂM TRỐNG")
		is_player_turn = true
		current_server_phase = "PLAY"
		# Đi qua luồng input thật để phát hiện lớp ClickBtn che nút kỹ năng.
		var drum_click_position = drum_avatar.skill_btn.get_global_rect().get_center()
		var drum_mouse_down = InputEventMouseButton.new()
		drum_mouse_down.button_index = MOUSE_BUTTON_LEFT
		drum_mouse_down.button_mask = MOUSE_BUTTON_MASK_LEFT
		drum_mouse_down.pressed = true
		drum_mouse_down.position = drum_click_position
		drum_mouse_down.global_position = drum_click_position
		Input.parse_input_event(drum_mouse_down)
		await get_tree().process_frame
		var drum_mouse_up = InputEventMouseButton.new()
		drum_mouse_up.button_index = MOUSE_BUTTON_LEFT
		drum_mouse_up.button_mask = 0
		drum_mouse_up.pressed = false
		drum_mouse_up.position = drum_click_position
		drum_mouse_up.global_position = drum_click_position
		Input.parse_input_event(drum_mouse_up)
		await get_tree().process_frame
		var avatar_rect = drum_avatar.get_global_rect()
		var button_rect = drum_avatar.skill_btn.get_global_rect()
		var signal_activates_treasure = is_targeting_drum_skill
		var button_is_left_and_compact = button_rect.end.x <= avatar_rect.position.x - 4.0 \
			and button_rect.position.x >= avatar_rect.position.x - button_rect.size.x - 12.0 \
			and button_rect.size.y <= avatar_rect.size.y * 0.25
		if not is_targeting_drum_skill or not button_is_left_and_compact or not stacked_without_overlap or not stack_receives_clicks_above_avatar:
			print("[Test Drum Button] targeting=%s signal=%s compact=%s stacked=%s input=%s" % [is_targeting_drum_skill, signal_activates_treasure, button_is_left_and_compact, stacked_without_overlap, stack_receives_clicks_above_avatar])
			push_error("[Test Drum Button] Stack kỹ năng chưa nhận thao tác, chưa gọn bên trái tướng, hoặc các nút đang chồng lên nhau.")
		else:
			print("[Test Drum Button] PASS: Điểm Trống nhận thao tác; stack kỹ năng nằm gọn bên trái và không chồng lấn.")
		await get_tree().create_timer(0.25).timeout
		_save_viewport_screenshot("res://battle_2v2_drum_button_screenshot.png")
		get_tree().quit()

	if "--test-card-aim" in cmd_args:
		var aim_ok := await _test_card_aim()
		_stop_test_audio()
		await get_tree().create_timer(1.0).timeout
		get_tree().quit(0 if aim_ok else 1)
		return

	if "--test-scroll-aim" in cmd_args:
		var scroll_ok := await _test_scroll_aim()
		_stop_test_audio()
		await get_tree().create_timer(1.0).timeout
		get_tree().quit(0 if scroll_ok else 1)
		return

	if "--test-action-clock" in cmd_args:
		var clock_ok := await _test_action_clock()
		_stop_test_audio()
		await get_tree().create_timer(0.9).timeout
		get_tree().quit(0 if clock_ok else 1)
		return

	if "--test-combat-showcase" in cmd_args:
		var passed := await _test_combat_showcase()
		_stop_test_audio()
		await get_tree().create_timer(0.3).timeout
		if passed:
			print("[Combat Showcase] PASS")
		get_tree().quit(0 if passed else 1)
		return

	if "--test-showcase-cards-ignore-input" in cmd_args:
		var display_card = CardUIScene.instantiate()
		_make_card_display_only(display_card)
		var display_click_button := display_card.get_node_or_null("ClickButton") as Button
		var display_card_ignores_clicks = display_card.mouse_filter == Control.MOUSE_FILTER_IGNORE \
			and display_click_button != null \
			and display_click_button.mouse_filter == Control.MOUSE_FILTER_IGNORE \
			and display_click_button.focus_mode == Control.FOCUS_NONE \
			and display_click_button.disabled
		if not display_card_ignores_clicks:
			push_error("[Test Showcase Input] Lá bài trình bày ở giữa bàn vẫn nhận thao tác chuột.")
		else:
			print("[Test Showcase Input] PASS: Lá bài trình bày không nhận thao tác chuột.")
		display_card.queue_free()
		_stop_test_audio()
		await get_tree().create_timer(0.25).timeout
		get_tree().quit(0 if display_card_ignores_clicks else 1)

	if "--test-hich-recast-button" in cmd_args:
		is_network_mode = false
		is_player_turn = true
		current_server_phase = "PLAY"
		for hand_card in hand_container.get_children():
			hand_card.queue_free()
		await get_tree().process_frame
		var hich_card = CardUIScene.instantiate()
		hand_container.add_child(hich_card)
		hich_card.setup_card_data("test_hich_recast", "Hịch Tướng Sĩ", 13, "Diamond", 2, "Bỏ lá này để rút 1 lá khác.", 26)
		selected_card_ui = hich_card
		_update_action_btn()
		await get_tree().process_frame
		var hand_count_before_recast = hand_container.get_child_count()
		var recast_button_is_visible = hich_recast_btn.visible and not hich_recast_btn.disabled
		var recast_button_is_clear = not hich_recast_btn.get_global_rect().intersects(card_play_btn.get_global_rect()) and not hich_recast_btn.get_global_rect().intersects(end_turn_btn.get_global_rect())
		is_player_turn = true
		is_network_mode = false
		current_server_phase = "PLAY"
		_on_hich_recast_btn_clicked()
		await get_tree().process_frame
		await get_tree().process_frame
		var hand_count_is_preserved = hand_container.get_child_count() == hand_count_before_recast
		var recast_is_complete = selected_card_ui == null
		if not recast_button_is_visible or not recast_button_is_clear or not hand_count_is_preserved or not recast_is_complete:
			push_error("[Test Hich Recast] Nút đổi Hịch chưa hiển thị đúng hoặc bỏ-rút bài không hoàn tất.")
		else:
			print("[Test Hich Recast] PASS: Đổi Hịch Tướng Sĩ rút 1 lá mới, không chồng nút.")
		for test_card in hand_container.get_children():
			hand_container.remove_child(test_card)
			test_card.queue_free()
		for entry in showcase_entries:
			var showcase_node = entry.get("node")
			if showcase_node and is_instance_valid(showcase_node):
				showcase_node.queue_free()
		showcase_entries.clear()
		_stop_test_audio()
		await get_tree().create_timer(3.0).timeout
		get_tree().quit()

	if "--test-van-sach-ui" in cmd_args:
		is_network_mode = false
		current_server_phase = "AWAIT_VAN_SACH"
		current_waiting_seat = my_seat
		current_waiting_timer = 40.0
		generals_data[2] = {"name": "Đinh Bộ Lĩnh", "is_alive": true}
		generals_data[3] = {"name": "Đinh Bộ Lĩnh", "is_alive": true}
		latest_server_state = {
			"phase": "AWAIT_VAN_SACH",
			"waitingTargetSeat": my_seat,
			"pendingVanSach": {
				"seat": my_seat,
				"lastScroll": {
					"card": {
						"id": "test_scroll_1",
						"name": "Vô Trung Sinh Hữu",
						"cat": 2
					},
					"targetSeat": 0
				}
			}
		}
		selected_card_ui = null
		selected_target_seat = -1
		_update_action_btn()
		await get_tree().process_frame

		var play_btn_visible = card_play_btn.visible
		var play_btn_disabled = card_play_btn.disabled
		var recast_btn_visible = hich_recast_btn.visible
		var recast_btn_disabled = hich_recast_btn.disabled
		var end_btn_visible = end_turn_btn.visible
		var end_btn_disabled = end_turn_btn.disabled
		var recast_text_initial = hich_recast_btn.text
		var no_overlap = not card_play_btn.get_global_rect().intersects(hich_recast_btn.get_global_rect()) and not hich_recast_btn.get_global_rect().intersects(end_turn_btn.get_global_rect())

		for hand_card in hand_container.get_children():
			hand_card.queue_free()
		await get_tree().process_frame

		var test_card = CardUIScene.instantiate()
		hand_container.add_child(test_card)
		test_card.setup_card_data("test_discard", "Trảm", 7, "Heart", 0, "Đánh ra 1 lá Trảm", 1)
		selected_card_ui = test_card
		_update_action_btn()
		await get_tree().process_frame

		var play_btn_ready = card_play_btn.visible and not card_play_btn.disabled
		var recast_btn_ready = hich_recast_btn.visible and not hich_recast_btn.disabled
		var play_text_selected = card_play_btn.text

		selected_target_seat = 2 if my_seat != 2 else 3
		_update_action_btn()
		await get_tree().process_frame
		var recast_text_with_target = hich_recast_btn.text

		var pass_initial = play_btn_visible and play_btn_disabled and recast_btn_visible and recast_btn_disabled and end_btn_visible and not end_btn_disabled
		var pass_recast_name = "VÔ TRUNG SINH HỮU" in recast_text_initial
		var pass_selected = play_btn_ready and recast_btn_ready and ("BỎ LÁ" in play_text_selected or "RÚT 1" in play_text_selected)
		var pass_target = "→" in recast_text_with_target

		if pass_initial and pass_recast_name and pass_selected and pass_target and no_overlap:
			print("[Test Van Sach UI] PASS: Cả nút Rút lá và Dùng lại Cẩm Nang đều hiển thị rõ ràng, layout chuẩn không chồng nút.")
		else:
			push_error("[Test Van Sach UI] FAIL: initial=%s name=%s sel=%s tgt=%s no_overlap=%s" % [pass_initial, pass_recast_name, pass_selected, pass_target, no_overlap])

		if is_instance_valid(test_card):
			test_card.queue_free()
		_apply_action_buttons_layout(false)
		_stop_test_audio()
		await get_tree().create_timer(0.3).timeout
		get_tree().quit()

	if "--screenshot-battle-2v2" in cmd_args:
		# Equip items and Đại Hồng Thủy badge to verify font size x1.4 and UI layout
		if generals_data.has(1):
			var p1 = generals_data[1]
			p1["equipped_weapon"] = "Nỏ Thần Kim Quy"
			p1["avatar_node"].set_equipment("weapon", "Nỏ Thần Kim Quy", "")
			p1["equipped_armor"] = "Khiên Mây Bện"
			p1["avatar_node"].set_equipment("armor", "Khiên Mây Bện", "")
			p1["has_dai_hong_thuy"] = true
			p1["has_lightning"] = true # Legacy snapshot compatibility.
			p1["avatar_node"].set_delayed_trick("dai_hong_thuy", true)
		if generals_data.has(2):
			var p2 = generals_data[2]
			p2["equipped_weapon"] = "Kiếm Thuận Thiên"
			p2["avatar_node"].set_equipment("weapon", "Kiếm Thuận Thiên", "")
			p2["equipped_def_horse"] = "Voi Chiến Đại Việt"
			p2["avatar_node"].set_equipment("def_horse", "Voi Chiến Đại Việt", "")

		await get_tree().create_timer(1.5).timeout
		_save_viewport_screenshot("res://battle_2v2_screenshot.png")
		get_tree().quit()

	if "--screenshot-victory" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if AuthManager:
			AuthManager.disable_session_save = true
			AuthManager.current_2v2_rank_index = 0 # Dân Binh
			AuthManager.current_2v2_stars = 2 # 2 sao -> lên 3 sao (+1 sao)
			AuthManager.current_2v2_accumulation_points = 50 # 50 -> 75đ (+25đ)
		match_damage_dealt = 5
		match_cards_used = 8
		pending_match_result = {"matchId":"screenshot", "isWinner":true, "winnerLabel":"Đội Rồng", "statsBySeat":{str(my_seat):{"damageDealt":5}}}
		_show_victory_defeat_modal(true)
		await get_tree().create_timer(3.5).timeout
		_save_viewport_screenshot("res://battle_2v2_victory_screenshot.png")
		_stop_test_audio()
		await get_tree().create_timer(0.3).timeout
		get_tree().quit()

	if "--screenshot-promotion" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if AuthManager:
			AuthManager.disable_session_save = true
			AuthManager.current_2v2_rank_index = 0 # Dân Binh
			AuthManager.current_2v2_stars = 4 # 4 sao
			AuthManager.current_2v2_accumulation_points = 80 # 80 + 25 = 105 -> Đầy 100đ thưởng thêm 1 sao = 6 sao -> Thăng hạng Hương Dũng 0 sao, 5đ!
		match_damage_dealt = 6
		match_cards_used = 11
		_show_victory_defeat_modal(true)
		await get_tree().create_timer(4.5).timeout
		_save_viewport_screenshot("res://battle_2v2_promotion_screenshot.png")
		get_tree().quit()

	if "--screenshot-defeat" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if AuthManager:
			AuthManager.disable_session_save = true
			AuthManager.current_2v2_rank_index = 1 # Hương Dũng
			AuthManager.current_2v2_stars = 3 # 3 sao -> giảm xuống 2 sao (-1 sao)
			AuthManager.current_2v2_accumulation_points = 20 # 20 -> 32đ (+12đ an ủi)
		match_damage_dealt = 2
		match_cards_used = 5
		if generals_data.has(my_seat):
			generals_data[my_seat]["hp"] = 0
		_show_victory_defeat_modal(false)
		await get_tree().create_timer(3.5).timeout
		_save_viewport_screenshot("res://battle_2v2_defeat_screenshot.png")
		get_tree().quit()

	if "--screenshot-history" in cmd_args:
		_add_log("⚔️ Lý Thường Kiệt dùng [Trảm] lên Trần Hưng Đạo.")
		_add_log("🛡️ Trần Hưng Đạo dùng [Đỡ] hóa giải đòn tấn công.")
		_add_log("🌊 [Đại Hồng Thủy] phán xét bài Đen 7: Trúng bão lũ, chịu 3 sát thương Thủy.")
		_add_log("🌾 [Cắt Đường Lương] hiệu lực: bỏ qua giai đoạn rút bài.")
		_add_log("🍲 Bạn hồi phục 1 Máu bằng [Bánh Chưng] (3/4).")
		_add_log("💥 Tướng Ghế 4 chịu 1 sát thương thường.")
		_add_log("📜 Lượt của Trương Hán Siêu bắt đầu.")
		_show_history_popup()
		await get_tree().create_timer(0.7).timeout
		_save_viewport_screenshot("res://battle_2v2_history_screenshot.png")
		get_tree().quit()

	if "--screenshot-my-turn" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		_start_turn(my_seat)
		await get_tree().create_timer(0.5).timeout
		_save_viewport_screenshot("res://battle_2v2_my_turn_screenshot.png")
		get_tree().quit()

	if "--screenshot-dodge-modal" in cmd_args:
		# Trang bị Khiên Mây Bện để kiểm tra nút lật phán xét đồng thời với lựa chọn bài trên tay
		if generals_data.has(my_seat):
			generals_data[my_seat]["equipped_armor"] = "Khiên Mây Bện"
			generals_data[my_seat]["avatar_node"].set_equipment("armor", "Khiên Mây Bện", "")

		# Add 2 Dodge cards with different suits/ranks to test selection
		_add_card_to_player_hand({"id": "D80_DO_D2", "name": "Đỡ", "rank": 2, "suit": "Diamond", "cat": 0, "desc": "Hóa giải hoàn toàn 1 đòn Trảm"})
		_add_card_to_player_hand({"id": "D80_DO_H7", "name": "Đỡ", "rank": 7, "suit": "Heart", "cat": 0, "desc": "Hóa giải hoàn toàn 1 đòn Trảm"})
		await get_tree().create_timer(0.5).timeout
		_prompt_dodge_reaction(2, 1, "NORMAL")
		await get_tree().create_timer(0.4).timeout

		# Test switching to the second valid card (♦ 2 Đỡ) to prove manual selection works
		var valid_cards = _get_valid_dodge_cards(2)
		if valid_cards.size() >= 2:
			_select_dodge_card(valid_cards[1])

		await get_tree().create_timer(0.6).timeout
		_save_viewport_screenshot("res://battle_2v2_dodge_screenshot.png")
		_stop_test_audio()
		await get_tree().create_timer(0.3).timeout
		get_tree().quit()

	if "--screenshot-dodge-nododge" in cmd_args:
		# Discard all dodge cards from hand so player has no Dodge
		for ch in hand_container.get_children():
			var info = _get_card_info_from_ui(ch)
			if "đỡ" in info.get("name", "").to_lower():
				ch.queue_free()
		await get_tree().create_timer(0.5).timeout
		_prompt_dodge_reaction(2, 1, "NORMAL")
		await get_tree().create_timer(0.6).timeout
		_save_viewport_screenshot("res://battle_2v2_dodge_nododge_screenshot.png")
		_stop_test_audio()
		await get_tree().create_timer(0.3).timeout
		get_tree().quit()

	if "--screenshot-chain-modal" in cmd_args:
		await get_tree().create_timer(0.5).timeout
		_show_iron_chain_modal()
		await get_tree().create_timer(0.4).timeout
		# Select seat 2 (Cao Lỗ - ally) and seat 4 (enemy) to showcase multi-target & ally chaining
		_toggle_chain_selection(2)
		_toggle_chain_selection(4)
		await get_tree().create_timer(0.6).timeout
		_save_viewport_screenshot("res://battle_2v2_chain_screenshot.png")
		get_tree().quit()

	if "--screenshot-nhiep-chinh-duel" in cmd_args:
		is_network_mode = false
		await get_tree().create_timer(0.4).timeout
		_animate_nhiep_chinh_duel({
			"type": "NHIEP_CHINH_DUEL_RESULT",
			"casterSeat": 1,
			"targetSeat": 2,
			"dvnGeneralName": "Dương Vân Nga",
			"oppGeneralName": "Cao Lỗ",
			"dvnCard": {
				"id": "D80_HOA_D9",
				"name": "Hỏa Sát",
				"rank": 9,
				"suit": "Diamond",
				"cat": 0,
				"desc": "Trảm thuộc tính Hỏa gây 1 sát thương"
			},
			"oppCard": {
				"id": "D80_DO_S8",
				"name": "Đỡ",
				"rank": 8,
				"suit": "Spade",
				"cat": 0,
				"desc": "Hóa giải hoàn toàn 1 đòn Trảm"
			},
			"dvnRank": 9,
			"oppRank": 8,
			"dvnWon": true,
			"description": "👑 ĐẤU ĐIỂM [Nhiếp Chính]: Dương Vân Nga ra Hỏa Sát (Điểm 9), Cao Lỗ ra Đỡ (Điểm 8) → 👑 DƯƠNG VÂN NGA THẮNG!"
		})
		await get_tree().create_timer(0.8).timeout
		_save_viewport_screenshot("res://battle_2v2_nhiep_chinh_duel_screenshot.png")
		get_tree().quit()

	if "--screenshot-nhiep-chinh-duel-lose" in cmd_args:
		is_network_mode = false
		await get_tree().create_timer(0.4).timeout
		_animate_nhiep_chinh_duel({
			"type": "NHIEP_CHINH_DUEL_RESULT",
			"casterSeat": 1,
			"targetSeat": 2,
			"dvnGeneralName": "Dương Vân Nga",
			"oppGeneralName": "Cao Lỗ",
			"dvnCard": {
				"id": "D80_DO_H5",
				"name": "Đỡ",
				"rank": 5,
				"suit": "Heart",
				"cat": 0,
				"desc": "Hóa giải hoàn toàn 1 đòn Trảm"
			},
			"oppCard": {
				"id": "D80_TRAM_C10",
				"name": "Trảm",
				"rank": 10,
				"suit": "Club",
				"cat": 0,
				"desc": "Tấn công gây 1 sát thương"
			},
			"dvnRank": 5,
			"oppRank": 10,
			"dvnWon": false,
			"description": "👑 ĐẤU ĐIỂM [Nhiếp Chính]: Dương Vân Nga ra Đỡ (Điểm 5), Cao Lỗ ra Trảm (Điểm 10) → ❌ THẤT BẠI (Điểm không lớn hơn)!"
		})
		await get_tree().create_timer(0.8).timeout
		_save_viewport_screenshot("res://battle_2v2_nhiep_chinh_duel_lose_screenshot.png")
		get_tree().quit()

	if "--screenshot-iron-chain-direct" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		if dodge_modal: dodge_modal.visible = false
		is_waiting_dodge = false
		await get_tree().create_timer(0.5).timeout
		if dodge_modal: dodge_modal.visible = false
		is_waiting_dodge = false
		# Set seat 2 and seat 4 as chained to showcase Unity chain visuals
		if generals_data.has(2):
			generals_data[2]["is_chained"] = true
			generals_data[2]["avatar_node"].set_chained(true)
		if generals_data.has(4):
			generals_data[4]["is_chained"] = true
			generals_data[4]["avatar_node"].set_chained(true)

		# Find or add Xích Tâm Tỏa card
		var found_chain_card: Control = null
		for c_ui in hand_container.get_children():
			var c_info = _get_card_info_from_ui(c_ui)
			if c_info.get("name", "") == "Xích Tâm Tỏa":
				found_chain_card = c_ui
				break
		if not found_chain_card:
			_add_card_to_player_hand({
				"id": "xichtam_demo",
				"name": "Xích Tâm Tỏa",
				"suit": "Spade",
				"rank": 9,
				"cat": 2,
				"desc": "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"
			})
			if hand_container.get_child_count() > 0:
				found_chain_card = hand_container.get_child(hand_container.get_child_count() - 1)

		if found_chain_card:
			is_player_turn = true
			current_turn_seat = my_seat
			current_server_phase = "PLAY"
			var c_info = _get_card_info_from_ui(found_chain_card)
			_on_player_hand_card_clicked(found_chain_card, c_info)

		_on_general_avatar_clicked(3)
		_on_general_avatar_clicked(4)
		if "--third-target" in cmd_args:
			_on_general_avatar_clicked(2)

		await get_tree().create_timer(0.6).timeout
		if not DisplayServer.get_name().to_lower().contains("headless"):
			_save_viewport_screenshot("res://battle_2v2_chain_direct_screenshot.png")
		get_tree().quit()

	if "--screenshot-discard-40s" in cmd_args or "--test-discard-hand" in cmd_args:
		var discard_ok := await _test_discard_hand("--screenshot-discard-40s" in cmd_args)
		_stop_test_audio()
		await get_tree().create_timer(0.9).timeout
		get_tree().quit(0 if discard_ok else 1)
		return

	if "--screenshot-card-pick-modal" in cmd_args:
		# Equip some items to seat 2 to show both face-down cards & equipment options
		if generals_data.has(2):
			generals_data[2]["equipped_weapon"] = "Nỏ Thần Kim Quy"
			generals_data[2]["avatar_node"].set_equipment("weapon", "Nỏ Thần Kim Quy", "Nỏ Thần Kim Quy")
			generals_data[2]["equipped_def_horse"] = "Voi Chiến Đại Việt"
			generals_data[2]["avatar_node"].set_equipment("def_horse", "Voi Chiến Đại Việt", "Voi Chiến Đại Việt")
			generals_data[2]["hand_count"] = 4
		await get_tree().create_timer(0.5).timeout
		_show_card_pick_modal(true, 2)
		await get_tree().create_timer(0.4).timeout
		for child in card_pick_equipment_hbox.get_children():
			if child.card_name == "Nỏ Thần Kim Quy":
				child.click_button.pressed.emit()
				break
		await get_tree().create_timer(0.6).timeout
		_save_viewport_screenshot("res://battle_2v2_card_pick_screenshot.png")
		_stop_test_audio()
		await get_tree().create_timer(0.9).timeout
		get_tree().quit()

	if "--screenshot-damage-effect" in cmd_args:
		await get_tree().create_timer(0.6).timeout
		# Gây sát thương lên Ghế 1 (Bản thân - Fire) và Ghế 2 (Đối thủ - Water)
		_apply_damage_to_general(my_seat, 1, 2, "FIRE")
		_apply_damage_to_general(2, 1, 1, "WATER")
		await get_tree().create_timer(0.18).timeout
		_save_viewport_screenshot("res://battle_2v2_damage_screenshot.png")
		get_tree().quit()

	if "--screenshot-hero-3hp" in cmd_args:
		is_network_mode = false
		if NetworkClient and NetworkClient.game_state_updated.is_connected(_on_network_game_state_updated):
			NetworkClient.game_state_updated.disconnect(_on_network_game_state_updated)
		await get_tree().create_timer(0.2).timeout
		if generals_data.has(my_seat):
			var lc = HeroDatabase.get_hero(4) if HeroDatabase else {}
			generals_data[my_seat]["hero_data"] = lc
			generals_data[my_seat]["name"] = "Lê Chân"
			generals_data[my_seat]["hp"] = 3
			generals_data[my_seat]["max_hp"] = 3
			generals_data[my_seat]["avatar_node"].setup_general("le_chan", "Lê Chân", "Hồng Bàng", 3, 3, "[1] RỒNG")
		if generals_data.has(2):
			var nt = HeroDatabase.get_hero(87) if HeroDatabase else {}
			generals_data[2]["hero_data"] = nt
			generals_data[2]["name"] = "Nguyễn Trãi"
			generals_data[2]["hp"] = 3
			generals_data[2]["max_hp"] = 3
			generals_data[2]["avatar_node"].setup_general("nguyen_trai", "Nguyễn Trãi", "Đông A", 3, 3, "[2] PHƯỢNG")

		_on_network_game_state_updated({
			"players": [
				{"seat": my_seat, "hp": 3, "maxHp": 3, "generalName": "Lê Chân", "heroId": "HERO_4"},
				{"seat": 2, "hp": 3, "maxHp": 3, "generalName": "Nguyễn Trãi", "heroId": "HERO_87"},
				{"seat": 3, "hp": 4, "maxHp": 4, "generalName": "Lý Thường Kiệt", "heroId": "HERO_47"},
				{"seat": 4, "hp": 4, "maxHp": 4, "generalName": "Trần Hưng Đạo", "heroId": "HERO_53"}
			]
		})
		await get_tree().create_timer(0.5).timeout
		_save_viewport_screenshot("res://battle_2v2_hero_3hp_screenshot.png")
		get_tree().quit()

func _process(delta: float) -> void:
	# Subtle background breathing animation
	if not AudioManager.reduced_motion:
		bg_anim_timer += delta * 0.35
	if bg_rect and is_instance_valid(bg_rect):
		var scale_v = 1.02 + sin(bg_anim_timer) * 0.02
		bg_rect.scale = Vector2(scale_v, scale_v)
		bg_rect.position = Vector2(cos(bg_anim_timer * 0.6) * 8.0 - 40.0, sin(bg_anim_timer * 0.4) * 6.0 - 25.0)

	# Floating Golden Embers
	embers_layer.visible = not AudioManager.reduced_motion
	for p in ember_particles:
		if AudioManager.reduced_motion:
			break
		if is_instance_valid(p):
			var pos = p.position
			pos.y -= p.get_meta("speed_y") * delta
			pos.x += p.get_meta("drift_x") * delta * sin(Time.get_ticks_msec() * 0.002)
			if pos.y < -10:
				pos.y = 730
				pos.x = randf_range(0, 1280)
			p.position = pos

	_process_showcase_queue()
	hand_layout_refresh_timer -= delta
	if hand_layout_refresh_timer <= 0.0:
		hand_layout_refresh_timer = 0.1
		_update_distance_labels()
		_relayout_hand_cards()
	if is_instance_valid(drag_drop_hint_lbl) and drag_drop_hint_lbl.visible and not _can_keep_drag():
		_end_drag_aim()

	var card_desc_bar := get_node_or_null("TableTop/CardDescBar") as Control
	if is_instance_valid(card_desc_bar):
		var modal_active: bool = (dodge_modal != null and dodge_modal.visible) \
			or (rescue_modal != null and rescue_modal.visible) \
			or (iron_chain_modal != null and iron_chain_modal.visible) \
			or (card_pick_modal != null and card_pick_modal.visible) \
			or (is_instance_valid(harvest_modal) and harvest_modal.visible) \
			or (is_instance_valid(phong_duyen_modal) and phong_duyen_modal.visible) \
			or (victory_defeat_modal != null and victory_defeat_modal.visible)
		card_desc_bar.visible = not modal_active and not is_instance_valid(drag_active_card) and not desc_text.text.is_empty()

	if is_game_over:
		return
	_process_ai_turn_watchdog(delta)

	# Handle Reaction Timer (Đếm 40s trên đầu người bị trảm hoặc người đang phản hồi)
	if generals_data.has(current_waiting_seat):
		current_waiting_timer -= delta
		var sec_wait = max(0, int(ceil(current_waiting_timer)))
		if generals_data.has(current_waiting_seat) and generals_data[current_waiting_seat].has("avatar_node") and is_instance_valid(generals_data[current_waiting_seat]["avatar_node"]):
			generals_data[current_waiting_seat]["avatar_node"].update_turn_timer(sec_wait)
		if is_instance_valid(phong_duyen_modal) and phong_duyen_modal.visible and not phong_duyen_is_local and is_instance_valid(phong_duyen_timer_lbl):
			phong_duyen_timer_lbl.text = "⏳ %ds" % sec_wait

		if current_waiting_seat == my_seat:
			if uat_khi_pending:
				if current_waiting_timer <= 0 and not uat_khi_submission_pending:
					_on_end_turn_btn_clicked()
			elif is_waiting_dodge:
				dodge_time_left = current_waiting_timer
				if dodge_timer_lbl and is_instance_valid(dodge_timer_lbl):
					dodge_timer_lbl.text = "⏳ Còn lại: %ds" % sec_wait
				if current_waiting_timer <= 0:
					_on_dodge_passed()
			elif is_waiting_thuy_trieu_rut_give:
				dodge_time_left = current_waiting_timer
				if dodge_timer_lbl and is_instance_valid(dodge_timer_lbl):
					dodge_timer_lbl.text = "⏳ Còn lại: %ds" % sec_wait
				if current_waiting_timer <= 0:
					_on_dodge_confirmed()
			elif is_waiting_rescue:
				rescue_time_left = current_waiting_timer
				if rescue_timer_lbl and is_instance_valid(rescue_timer_lbl):
					rescue_timer_lbl.text = "⏳ Còn lại: %ds" % sec_wait
				if current_waiting_timer <= 0:
					_on_rescue_passed()
			elif is_waiting_song_cung:
				dodge_time_left = current_waiting_timer
				if dodge_timer_lbl and is_instance_valid(dodge_timer_lbl):
					dodge_timer_lbl.text = "⏳ Còn lại: %ds" % sec_wait
				if current_waiting_timer <= 0:
					_on_song_cung_passed()
		else:
			if is_network_mode:
				if is_waiting_dodge or is_waiting_song_cung:
					_close_song_cung_modal()
					_close_dodge_reaction_state()
				if is_waiting_rescue:
					_close_rescue_modal()

	# Handle Dodge Reaction Timer fallback (Local mode only)
	elif not is_network_mode and is_waiting_dodge:
		dodge_time_left -= delta
		var sec = max(0, int(ceil(dodge_time_left)))
		if dodge_timer_lbl and is_instance_valid(dodge_timer_lbl):
			dodge_timer_lbl.text = "⏳ Còn lại: %ds" % sec
		if generals_data.has(my_seat) and generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
			generals_data[my_seat]["avatar_node"].update_turn_timer(sec)
		if dodge_time_left <= 0:
			_on_dodge_passed()

	# Handle Song Cung Mường Nhạ Reaction Timer fallback (Local mode only)
	elif not is_network_mode and is_waiting_song_cung:
		dodge_time_left -= delta
		var sec = max(0, int(ceil(dodge_time_left)))
		if dodge_timer_lbl and is_instance_valid(dodge_timer_lbl):
			dodge_timer_lbl.text = "⏳ Còn lại: %ds" % sec
		if generals_data.has(my_seat) and generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
			generals_data[my_seat]["avatar_node"].update_turn_timer(sec)
		if dodge_time_left <= 0:
			_on_song_cung_passed()

	# Handle Rescue Reaction Timer fallback (Local mode only)
	elif not is_network_mode and is_waiting_rescue:
		rescue_time_left -= delta
		var sec = max(0, int(ceil(rescue_time_left)))
		if rescue_timer_lbl and is_instance_valid(rescue_timer_lbl):
			rescue_timer_lbl.text = "⏳ Còn lại: %ds" % sec
		if generals_data.has(my_seat) and generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
			generals_data[my_seat]["avatar_node"].update_turn_timer(sec)
		if rescue_time_left <= 0:
			_on_rescue_passed()

	# Handle Local Player Turn Timer (Chỉ đếm khi không có bất kỳ phản ứng chờ nào)
	elif is_player_turn:
		current_turn_timer -= delta
		var sec = max(0, int(ceil(current_turn_timer)))
		if is_discard_phase:
			turn_indicator.text = "⏳ BỎ %d LÁ BÀI THỪA (%ds)!" % [cards_to_discard_count, sec]
		else:
			turn_indicator.text = "⏳ LƯỢT CỦA BẠN (%ds)" % sec
		if generals_data.has(my_seat) and generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
			generals_data[my_seat]["avatar_node"].update_turn_timer(sec)
		if current_turn_timer <= 0:
			_on_player_turn_timeout()

	# Handle Remote / AI Turn Timer (Chỉ đếm khi không có phản ứng chờ)
	elif current_turn_seat > 0 and generals_data.has(current_turn_seat) and is_instance_valid(generals_data[current_turn_seat]["avatar_node"]):
		remote_turn_timer -= delta
		var sec_remote = max(0, int(ceil(remote_turn_timer)))
		generals_data[current_turn_seat]["avatar_node"].update_turn_timer(sec_remote)
		var turn_gen = generals_data.get(current_turn_seat, {})
		var turn_gen_name = turn_gen.get("name", "Ghế %d" % current_turn_seat)
		turn_indicator.text = "⏳ LƯỢT %s (GHẾ %d) - %ds..." % [turn_gen_name, current_turn_seat, sec_remote]

func _start_ambient_effects() -> void:
	if not is_instance_valid(embers_layer):
		return
	var gradient := Gradient.new()
	gradient.colors = PackedColorArray([Color.WHITE, Color(1, 1, 1, 0)])
	var soft_dot := GradientTexture2D.new()
	soft_dot.gradient = gradient
	soft_dot.width = 16
	soft_dot.height = 16
	soft_dot.fill = GradientTexture2D.FILL_RADIAL
	soft_dot.fill_from = Vector2(0.5, 0.5)
	soft_dot.fill_to = Vector2(1, 0.5)
	for i in range(12):
		var ember := TextureRect.new()
		ember.texture = soft_dot
		ember.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		ember.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var s = randf_range(3.0, 7.0)
		ember.custom_minimum_size = Vector2(s, s)
		ember.modulate = Color(1.0, 0.83, 0.46, randf_range(0.35, 0.68))
		ember.position = Vector2(randf_range(0, 1280), randf_range(0, 720))
		ember.set_meta("speed_y", randf_range(25.0, 60.0))
		ember.set_meta("drift_x", randf_range(-18.0, 18.0))
		embers_layer.add_child(ember)
		ember_particles.append(ember)

func _init_deck() -> void:
	card_deck_pile.clear()
	card_deck_pile = CardDatabase.create_deck_80()
	var room_id = ""
	if AppwriteMatchmaking and AppwriteMatchmaking.current_room is Dictionary:
		room_id = AppwriteMatchmaking.current_room.get("roomId", "")
	elif NetworkClient and NetworkClient.room_id != "":
		room_id = NetworkClient.room_id

	if room_id != "":
		# Đồng bộ 100% hạt giống xáo bài giữa các máy người chơi trong cùng một phòng đấu
		seed(hash(room_id))
	else:
		randomize()

	# Xáo bài đa tầng (5-pass shuffle) để phá vỡ hoàn toàn các cụm bài Trảm / Đỡ khởi tạo tuần tự:
	for p in range(5):
		card_deck_pile.shuffle()
	deck_count = card_deck_pile.size()
	_update_deck_hud()

func _update_deck_hud() -> void:
	if deck_label:
		deck_label.text = "🎴 %d" % deck_count

func _draw_card_from_pile() -> Dictionary:
	if card_deck_pile.is_empty():
		_init_deck()
	deck_count = max(0, deck_count - 1)
	_update_deck_hud()
	return card_deck_pile.pop_back()

func _init_generals_from_draft() -> void:
	var draft = []
	if AppwriteMatchmaking and AppwriteMatchmaking.draft_slots is Array and not AppwriteMatchmaking.draft_slots.is_empty():
		draft = AppwriteMatchmaking.draft_slots
	elif AppwriteMatchmaking and AppwriteMatchmaking.current_room is Dictionary:
		var room_draft = AppwriteMatchmaking.current_room.get("draft_slots", [])
		var room_slots = AppwriteMatchmaking.current_room.get("slots", [])
		if room_draft is Array and not room_draft.is_empty():
			draft = room_draft
		elif room_slots is Array and not room_slots.is_empty():
			draft = room_slots

	# Xác định ghế của người chơi tại máy
	var session_uid = AppwriteMatchmaking.my_session_user_id if AppwriteMatchmaking else ""
	var auth_uid = AuthManager.current_user_id if AuthManager else ""
	var my_name = AppwriteMatchmaking.my_session_user_name if AppwriteMatchmaking else ""
	if str(my_name).is_empty() and AuthManager:
		my_name = AuthManager.current_user_name

	my_seat = NetworkClient.my_seat if NetworkClient and NetworkClient.my_seat >= 1 and NetworkClient.my_seat <= 8 else 1
	var mode_id: String = str(AppwriteMatchmaking.current_room.get("modeId", "2v2")) if (AppwriteMatchmaking and AppwriteMatchmaking.current_room is Dictionary and not AppwriteMatchmaking.current_room.is_empty()) else (NetworkClient.active_mode_id if NetworkClient and not NetworkClient.active_mode_id.is_empty() else "2v2")
	battle_mode_id = mode_id
	if mode_id == "dynasty_5" and draft.size() < 5:
		battle_seat_count = 5
	elif mode_id == "dynasty_8" and draft.size() < 8:
		battle_seat_count = 8
	else:
		battle_seat_count = maxi(4, draft.size())
	dodge_modal.position.y = 32.0 if battle_seat_count == 8 else 0.0
	if mode_id.begins_with("dynasty_") and battle_seat_count > 4:
		print("[Battle] Khởi tạo Vương Triều %d người với state %d ghế" % [battle_seat_count, battle_seat_count])
	var matching_seats: Array[int] = []
	for slot in draft:
		if not (slot is Dictionary):
			continue
		var slot_uid = str(slot.get("userId", ""))
		var slot_name = str(slot.get("userName", ""))
		var is_session_match = session_uid != "" and (slot_uid == session_uid or (AppwriteMatchmaking and AppwriteMatchmaking.is_same_user(slot_uid, slot_name, session_uid, my_name)))
		var is_auth_match = auth_uid != "" and (slot_uid == auth_uid or (AppwriteMatchmaking and AppwriteMatchmaking.is_same_user(slot_uid, slot_name, auth_uid, my_name)))
		var is_name_match = slot.get("isPlayer", false) and slot_name == my_name and not my_name.is_empty()
		if is_session_match or is_auth_match or is_name_match:
			matching_seats.append(int(slot.get("seatNumber", slot.get("seat", 1))))
	# UID/tên trùng trong nhiều cửa sổ debug: ghế server đã cấp mới là định danh duy nhất.
	if matching_seats.size() == 1:
		my_seat = matching_seats[0]
	if NetworkClient:
		NetworkClient.my_seat = my_seat
		NetworkClient.update_debug_window_title(my_name)

	print("[Battle 2v2] Xác định Ghế người chơi tại máy: Ghế %d (UID: %s, Tên: %s)" % [my_seat, session_uid, my_name])

	my_team_is_dragon = (my_seat == 1 or my_seat == 3)
	for slot in draft:
		if int(slot.get("seatNumber", slot.get("seat", 0))) == my_seat:
			my_team_is_dragon = bool(slot.get("isDragon", my_team_is_dragon))
			break

	var fallback_hero_ids = [53, 1, 3, 47, 2, 4, 5, 6]

	# Ánh xạ layout bàn cờ theo chuẩn Unity:
	# Bạn (Người chơi tại máy) luôn ngồi góc Dưới Phải (SeatBottomRight)
	# Offset 1 (seat + 1): Top-Right
	# Offset 2 (seat + 2): Top-Left (Đồng Đội)
	# Offset 3 (seat + 3): Mid-Left
	var seat_to_avatar = _build_battle_seat_avatar_map(battle_seat_count)
	var seat_count := battle_seat_count
	var local_dynasty_role := ""
	if mode_id.begins_with("dynasty_"):
		for draft_slot in draft:
			if draft_slot is Dictionary and int(draft_slot.get("seatNumber", draft_slot.get("seat", 0))) == my_seat:
				local_dynasty_role = str(draft_slot.get("role", ""))
				break

	for i in range(seat_count):
		var s_num = i + 1
		var slot_data = {}
		for candidate in draft:
			if candidate is Dictionary and int(candidate.get("seatNumber", candidate.get("seat", 0))) == s_num:
				slot_data = candidate
				break

		var is_p = (s_num == my_seat)
		var is_drag = bool(slot_data.get("isDragon", s_num == 1 or s_num == 3))
		var slot_uid = slot_data.get("userId", "")
		var is_ai = false
		if is_p:
			is_ai = false
		elif slot_data.has("isAI"):
			is_ai = bool(slot_data["isAI"])
		elif slot_uid != "" and not slot_uid.begins_with("bot_") and slot_uid != "empty":
			is_ai = false
		else:
			is_ai = bool(slot_data.get("isAI", not is_p))

		# heroId is authoritative.  A draft snapshot can retain chosenHero from
		# the previous pick, which used to give Ỷ Lan Dương Vân Nga's buttons.
		var hero_info = null
		var raw_hid = slot_data.get("heroId", slot_data.get("hero_id", 0))
		var hid = 0
		if raw_hid is int or raw_hid is float:
			hid = int(raw_hid)
		elif raw_hid is String:
			if raw_hid.begins_with("HERO_"):
				hid = int(raw_hid.trim_prefix("HERO_"))
			elif raw_hid.is_valid_int():
				hid = int(raw_hid)
		if hid > 0 and HeroDatabase:
			var db_h = HeroDatabase.get_hero(hid)
			if db_h is Dictionary and not db_h.is_empty():
				hero_info = db_h
		# Legacy snapshots may have no ID.  Only then fall back to their embedded
		# hero or name so an old room remains playable.
		if (hero_info == null or not (hero_info is Dictionary) or hero_info.is_empty()):
			var embedded_hero = slot_data.get("chosenHero", null)
			if embedded_hero is Dictionary and not embedded_hero.is_empty():
				hero_info = embedded_hero
		if (hero_info == null or not (hero_info is Dictionary) or hero_info.is_empty()) and slot_data.get("heroName", "") != "" and HeroDatabase:
			var db_by_name = HeroDatabase.get_hero_by_name(str(slot_data["heroName"]))
			if db_by_name is Dictionary and not db_by_name.is_empty():
				hero_info = db_by_name
		if hero_info == null or not (hero_info is Dictionary) or hero_info.is_empty():
			hero_info = HeroDatabase.get_hero(fallback_hero_ids[i % fallback_hero_ids.size()])

		var h_id_resolved := int(hero_info.get("id", s_num))
		var slot_hero_lv := int(slot_data.get("heroLevel", slot_data.get("hero_level", 0)))
		if slot_hero_lv <= 0:
			slot_hero_lv = HeroDatabase.get_hero_level(h_id_resolved) if (is_p and HeroDatabase and HeroDatabase.has_method("get_hero_level")) else 1
		var slot_skin_id := str(slot_data.get("skinId", slot_data.get("skin_id", ""))).strip_edges()
		if slot_skin_id.is_empty():
			slot_skin_id = HeroDatabase.get_equipped_skin_id(h_id_resolved) if (is_p and HeroDatabase and HeroDatabase.has_method("get_equipped_skin_id")) else "default"
		var lv_hp_stats: Dictionary = HeroDatabase.get_hero_hp_stats(h_id_resolved, slot_hero_lv) if (HeroDatabase and HeroDatabase.has_method("get_hero_hp_stats")) else {}
		var h_name = hero_info.get("name", "Tướng %d" % s_num)
		var h_faction = hero_info.get("faction", "Thăng Long")
		var role_code_hp := str(slot_data.get("role", ""))
		var h_hp = int(slot_data.get("maxHp", int(lv_hp_stats.get("max_hp", hero_info.get("maxHp", hero_info.get("hp", 4)))) + (1 if role_code_hp == "KING" else 0)))
		
		var slug = hero_info.get("slug", "")
		if slug == "":
			var h_id_int = int(hero_info.get("id", 0))
			if HeroDatabase:
				var db_h = HeroDatabase.get_hero(h_id_int)
				if db_h is Dictionary and not db_h.is_empty():
					slug = db_h.get("slug", "")
					h_faction = db_h.get("faction", h_faction)
		if slug == "":
			slug = str(hero_info.get("id", s_num))

		var is_dynasty := mode_id.begins_with("dynasty_")
		var role_code := str(slot_data.get("role", ""))
		var role_str = (DynastyRoleInfo.display_name(role_code) if is_p or role_code == "KING" else "?") if is_dynasty else ("RỒNG" if is_drag else "PHƯỢNG")

		var slot_user_name := str(slot_data.get("userName", "")).strip_edges()
		if is_p:
			if slot_user_name.is_empty():
				slot_user_name = my_name
			if slot_user_name.is_empty():
				slot_user_name = "Bạn"
		else:
			if slot_user_name.is_empty():
				slot_user_name = "Chiến Tướng %d" % s_num
		var is_ally: bool = (is_drag == my_team_is_dragon) if not is_dynasty else (role_code in ["KING", "LOYALIST"] and local_dynasty_role in ["KING", "LOYALIST"])

		var avatar_node = seat_to_avatar[s_num]
		var hero_starting_hp = int(lv_hp_stats.get("starting_hp", hero_info.get("starting_hp", hero_info.get("startingHp", 0))))
		var start_hp = 0
		if slot_data.has("startingHp") or slot_data.has("starting_hp"):
			start_hp = int(slot_data.get("startingHp", slot_data.get("starting_hp", 0)))
		elif int(lv_hp_stats.get("base_starting_hp", hero_starting_hp)) < int(lv_hp_stats.get("base_max_hp", h_hp)):
			start_hp = hero_starting_hp
		elif slot_data.has("hp"):
			start_hp = int(slot_data["hp"])
		if start_hp <= 0:
			start_hp = h_hp
		avatar_node.setup_general(slug, h_name, h_faction, start_hp, h_hp, role_str, s_num, slot_user_name, is_p, is_ally, slot_skin_id, h_id_resolved)
		if is_dynasty:
			var can_guess_role := (not is_p and role_code.is_empty())
			avatar_node.set_role_guess_enabled(can_guess_role, "?")

		# Explicitly verify portrait texture with skin support
		avatar_node.set_hero_portrait(slug, slot_skin_id, h_id_resolved)

		# Every active skill is rendered in the avatar's left-side button stack.
		var skill_btn = avatar_node.skill_btn
		if skill_btn:
			skill_btn.custom_minimum_size = Vector2(92, 24)

		avatar_node.set_skill("")

		# Connect click signals
		avatar_node.clicked.connect(func(): _on_general_avatar_clicked(s_num))
		avatar_node.info_clicked.connect(func(): _show_general_info_modal(s_num))
		avatar_node.skill_button_clicked.connect(func(skill_key: String): _on_general_skill_clicked(s_num, skill_key))
		avatar_node.role_guess_changed.connect(func(guess: String): _on_role_guess_changed(s_num, guess))

		generals_data[s_num] = {
			"seat": s_num,
			"isPlayer": is_p,
			"isAI": is_ai,
			"isDragon": is_drag,
			"role": role_code,
			"role_guess": "?" if (is_dynasty and not is_p and role_code.is_empty()) else "",
			"name": h_name,
			"player_name": slot_user_name,
			"hero_id": int(hero_info.get("id", s_num)),
			"hero_level": slot_hero_lv,
			"skin_id": slot_skin_id,
			"faction": h_faction,
			"hp": start_hp,
			"max_hp": h_hp,
			"hand_count": 0,
			"an_tich_count": 0,
			"hand_cards": [],
			"is_alive": true,
			"hero_data": hero_info,
			"avatar_node": avatar_node,
			"equipped_weapon": "",
			"equipped_armor": "",
			"equipped_off_horse": "",
			"equipped_def_horse": "",
			"equipped_treasure": "",
			"equipment_cards": [],
			"is_chained": false,
			"has_dai_hong_thuy": false,
			"has_lightning": false, # Legacy state alias.
			"has_cat_luong": false,
			"has_tram_ao": false,
			"has_bai_coc": false,
			"bai_coc_judgement_count": 0,
			"ao_bao_charges": 0,
			"che_no_active": false,
			"suc_soi_turns_remaining": 0,
			"nam_quoc_son_ha_range_buff": 0,
			"hp_synced": false
		}
		_refresh_local_skill_buttons(s_num)

func _hero_has_skill(g: Dictionary, skill_id: String) -> bool:
	var hero = g.get("hero_data", {})
	# The numeric hero_id is authoritative.  hero_data may be retained from an
	# older draft snapshot (for example Dương Vân Nga data on an Ỷ Lan slot).
	var hero_id = int(g.get("hero_id", 0))
	if hero_id <= 0 and hero is Dictionary:
		hero_id = int(hero.get("id", 0))
	if hero_id <= 0 and g.has("heroId"):
		var raw_hid = str(g.get("heroId", ""))
		if raw_hid.begins_with("HERO_"):
			hero_id = int(raw_hid.trim_prefix("HERO_"))
		elif raw_hid.is_valid_int():
			hero_id = int(raw_hid)
	if hero_id <= 0 and HeroDatabase:
		var h = HeroDatabase.get_hero_by_name(str(g.get("name", "")))
		if h is Dictionary and not h.is_empty():
			hero_id = int(h.get("id", 0))
	var s_id = skill_id.to_lower().strip_edges()
	if s_id == "hich_nghia" and g.get("hich_nghia_lost", false):
		return false
	if g.has("lost_skills") and g["lost_skills"] is Array and s_id in g["lost_skills"]:
		return false
	# These two heroes share a legacy skill name in old snapshots. Their numeric
	# IDs are authoritative so a stale hero_data/skills array can never leak
	# Dương Vân Nga's Trao Bào button onto Ỷ Lan.
	if s_id == "trao_bao":
		return hero_id == 36
	if s_id == "nhiep_chinh_y_lan":
		return hero_id == 43
	if s_id == "nhiep_chinh":
		return hero_id == 36
	if s_id == "chuyen_che":
		return hero_id == 49
	if hero_id == 37 and (s_id == "trac_lac" or s_id == "bao_no" or s_id == "ngoa_trieu"):
		return true
	var skills_arr = g.get("skills", [])
	if hero_id <= 0 and skills_arr is Array:
		for sk in skills_arr:
			var sk_str = str(sk).to_lower().strip_edges()
			if sk_str == s_id or sk_str.begins_with(s_id + "_") or s_id.begins_with(sk_str + "_"):
				return true
	if hero_id > 0 and HeroDatabase:
		return HeroDatabase.has_hero_skill(hero_id, s_id)
	return false

func _get_hero_skill(g: Dictionary, skill_key: String = "") -> Dictionary:
	var hero = g.get("hero_data", {})
	var hero_id := int(g.get("hero_id", 0))
	if hero_id <= 0 and hero is Dictionary:
		hero_id = int(hero.get("id", 0))
	var skills = HeroDatabase.get_hero_skills(hero_id) if HeroDatabase and hero_id > 0 else []
	if not (skills is Array):
		return {}
	var wanted := skill_key.to_lower().strip_edges()
	for skill in skills:
		if not (skill is Dictionary):
			continue
		var skill_id := str(skill.get("id", "")).to_lower().strip_edges()
		if wanted.is_empty() or skill_id == wanted:
			return skill
	return {}

func _is_da_trach_slash_blocked(target_seat: int) -> bool:
	if not generals_data.has(target_seat):
		return false
	var tgt = generals_data[target_seat]
	if not tgt.get("is_alive", false):
		return false
	var is_da_trach: bool = _hero_has_skill(tgt, "da_trach") or int(tgt.get("hero_id", 0)) == 14 or "Triệu Quang Phục" in str(tgt.get("name", ""))
	if not is_da_trach:
		return false
	var hand_cnt: int = int(tgt.get("hand_count", 0))
	if not is_network_mode and tgt.has("hand_cards") and tgt["hand_cards"] is Array:
		hand_cnt = max(hand_cnt, tgt["hand_cards"].size())
	if not is_network_mode and (tgt.get("isPlayer", false) or target_seat == my_seat) and is_instance_valid(hand_container):
		hand_cnt = max(hand_cnt, hand_container.get_child_count())
	return hand_cnt == 0


func _can_use_lien_chau(g: Dictionary) -> bool:
	var hero = g.get("hero_data", {})
	var hero_id = str(g.get("hero_id", hero.get("id", ""))).to_upper()
	return _hero_has_skill(g, "lien_chau") or hero_id == "1" or hero_id == "HERO_1" or str(g.get("name", "")) == "Cao Lỗ"

func _has_no_than(g: Dictionary) -> bool:
	var weapon = str(g.get("equipped_weapon", ""))
	return "Nỏ Thần" in weapon or "No Than" in weapon

func _has_equipped_horse(g: Dictionary) -> bool:
	if not str(g.get("equipped_off_horse", "")).is_empty() or not str(g.get("equipped_def_horse", "")).is_empty():
		return true
	for eq in g.get("equipments", []):
		if typeof(eq) == TYPE_DICTIONARY:
			var sub_type = eq.get("subType", "")
			if sub_type == 7 or sub_type == 8 or "HORSE" in str(sub_type).to_upper():
				return true
	return false

func _is_server_skill_active(player: Dictionary, skill_name: String) -> bool:
	var keys = player.get("activeSkillsKeys", [])
	var values = player.get("activeSkillsValues", [])
	if not (keys is Array) or not (values is Array):
		return false
	var index = keys.find(skill_name)
	return index >= 0 and index < values.size() and bool(values[index])

func _refresh_local_skill_buttons(seat: int) -> void:
	if not generals_data.has(seat):
		return
	var g = generals_data[seat]
	var avatar = g.get("avatar_node")
	if not is_instance_valid(avatar):
		return
	var buttons: Array = []
	var has_an_tich := int(g.get("an_tich_count", 0)) > 0
	var has_delayed_scroll := false
	if seat == my_seat:
		for hand_card in hand_container.get_children():
			var hand_info = _get_card_info_from_ui(hand_card)
			if int(hand_info.get("cat", hand_info.get("category", -1))) == 3:
				has_delayed_scroll = true
				break
	if seat == my_seat and _hero_has_skill(g, "an_tich") and has_an_tich and current_server_phase == "AWAIT_SLASH_DEFENSE" and current_waiting_seat == my_seat:
		buttons.append({"id": "an_tich", "text": "🌫️ ẨN TÍCH (%d)" % int(g.get("an_tich_count", 0)), "description": "Chọn 1 lá Ẩn để dùng như Đỡ cho đòn Trảm."})
	if seat == my_seat and _hero_has_skill(g, "thien_cam") and int(g.get("hp", 0)) <= 1 and current_server_phase == "PLAY" and current_turn_seat == my_seat and has_delayed_scroll:
		buttons.append({"id": "thien_cam", "text": "🌙 THIÊN CẢM", "description": "Bỏ 1 Cẩm Nang Trì Hoãn trên tay để rút 2 lá mới.", "selected": is_targeting_thien_cam})
	if seat == my_seat and _hero_has_skill(g, "phu_tran") and current_server_phase == "PLAY" and current_turn_seat == my_seat:
		buttons.append({"id": "phu_tran", "text": "🏹 PHÙ TRẤN", "description": "Đổi 1 lá Vũ Khí trên tay hoặc đang mang lấy 1 lá mới.", "selected": is_targeting_phu_tran})
	if seat == my_seat and _hero_has_skill(g, "che_no"):
		buttons.append({"id": "che_no", "text": "🎯 CHẾ NỎ", "description": "Bật: mọi lá bài Đen trên tay trở thành Nỏ Thần Kim Quy. Khi sử dụng Nỏ Thần Kim Quy, bốc 1 lá bài.", "selected": bool(g.get("che_no_active", false))})
	if seat == my_seat and _hero_has_skill(g, "co_bien") and current_server_phase == "PLAY" and current_turn_seat == my_seat:
		buttons.append({"id": "co_bien", "text": "🔄 CƠ BIẾN", "description": "Đổi 1 lá bài Đen trên tay hoặc đang mang lấy 1 lá mới.", "selected": is_targeting_co_bien})
	if seat == my_seat and _hero_has_skill(g, "trieu_dang"):
		buttons.append({"id": "trieu_dang", "text": "🌊 TRIỀU DÂNG", "description": "Chọn 1 người khác có trang bị để hủy 1 trang bị của họ.", "selected": is_targeting_trieu_dang})
	if seat == my_seat and _hero_has_skill(g, "bat_na"):
		buttons.append({"id": "bat_na", "text": "🎭 BÁT NẠ", "description": "1 lần/lượt: biến 1 lá bài thành Trảm không tính giới hạn (Cơ bản: rút 1; Cẩm nang: hủy 1 bài mục tiêu; Vũ khí: vô hạn tầm; Giáp: bỏ qua giáp).", "selected": is_targeting_bat_na})
	if seat == my_seat and _hero_has_skill(g, "hung_suc"):
		var hung_suc_used = "HungSuc" in (g.get("used_skills_keys", []) as Array)
		if hung_suc_used:
			buttons.append({"id": "hung_suc", "text": "💪 ĐÃ DÙNG HÙNG SỨC", "description": "Giai đoạn ra bài, giới hạn 1 lần.", "disabled": true})
		else:
			buttons.append({"id": "hung_suc", "text": "💪 HÙNG SỨC", "description": "Giai đoạn ra bài, giới hạn 1 lần, bỏ 1 Vũ Khí trên tay hoặc đang trang bị để gây 1 sát thương cho mục tiêu trong Tầm 1, sau đó rút 1 lá.", "selected": is_targeting_hung_suc})
	if seat == my_seat and _hero_has_skill(g, "van_an"):
		buttons.append({"id": "van_an", "text": "🏯 VẠN AN", "description": "Giới hạn mỗi lượt 2 lần: bỏ 2 lá bài bất kỳ trên tay để dùng Bãi Cọc Bạch Đằng. Lần đầu mỗi lượt, rút 1 lá.", "selected": is_targeting_van_an})
	if seat == my_seat and _hero_has_skill(g, "cai_cach"):
		buttons.append({"id": "cai_cach", "text": "🔄 CẢI CÁCH", "description": "Mỗi lượt 1 lần: đổi 2 lá bài trên tay hoặc đang mang lấy 2 lá mới.", "selected": is_targeting_cai_cach})
	if seat == my_seat and _hero_has_skill(g, "binh_san"):
		buttons.append({"id": "binh_san", "text": "🪨 BÌNH SẠN", "description": "Bỏ 1 lá trang bị để hủy 1 lá trong vùng chơi của mục tiêu, sau đó, rút 1 lá.", "selected": is_targeting_binh_san})
	if seat == my_seat and _hero_has_skill(g, "tay_phu"):
		buttons.append({"id": "tay_phu", "text": "⚔️ TÂY PHU", "description": "Bỏ 2 lá trên tay để dùng như Huyết Chiến.", "selected": is_targeting_tay_phu})
	if seat == my_seat and _hero_has_skill(g, "dan_cau"):
		buttons.append({"id": "dan_cau", "text": "🌉 DẪN CẦU", "description": "Mỗi lượt 1 lần: trao 1 lá, ép Trảm mục tiêu chỉ định hoặc cướp 2 lá.", "selected": is_targeting_dan_cau})
	if seat == my_seat and _hero_has_skill(g, "thuy_chien"):
		buttons.append({"id": "thuy_chien", "text": "🌊 THỦY CHIẾN", "description": "Dùng bài Trắng hoặc bài Vàng như Bãi Cọc Bạch Đằng.", "selected": is_targeting_thuy_chien})
	if seat == my_seat and _hero_has_skill(g, "coc_ngam"):
		buttons.append({"id": "coc_ngam", "text": "🪵 CỌC NGẦM", "description": "Dùng lá bài Đen bất kỳ như Trảm Thủy.", "selected": is_targeting_coc_ngam})
	if seat == my_seat and _hero_has_skill(g, "trac_lac"):
		var cur_hp = int(g.get("hp", 4))
		if cur_hp <= 2:
			buttons.append({"id": "trac_lac", "text": "🍶 TRÁC LẠC", "description": "Khi <= 2 Máu, mọi lá Đen trên tay có thể xem như lá Rượu.", "selected": is_using_trac_lac})
		else:
			buttons.append({"id": "trac_lac", "text": "🍶 TRÁC LẠC (≤2 MÁU)", "description": "Chỉ kích hoạt khi bạn có <= 2 Máu.", "disabled": true})
	if seat == my_seat and _hero_has_skill(g, "dinh_quoc"):
		buttons.append({"id": "dinh_quoc", "text": "⚔️ ĐỊNH QUỐC", "description": "Dùng bất kỳ lá bài Đen nào như Huyết Chiến.", "selected": is_targeting_dinh_quoc})
	if seat == my_seat and _hero_has_skill(g, "trao_bao"):
		buttons.append({"id": "trao_bao", "text": "👑 TRAO BÀO", "description": "Chuyển 1 trang bị cho người khác: hồi 1 máu, bạn rút 1 lá.", "selected": is_targeting_trao_bao})
	if seat == my_seat and _hero_has_skill(g, "nhiep_chinh_y_lan"):
		buttons.append({"id": "nhiep_chinh_y_lan", "text": "👑 NHIẾP CHÍNH", "description": "Tặng 1 lá bài trên tay cho người khác trong lượt của bạn.", "selected": is_targeting_nhiep_chinh_y_lan})
	if seat == my_seat and _hero_has_skill(g, "muu_dinh"):
		if muu_dinh_used_this_turn:
			buttons.append({"id": "muu_dinh", "text": "📜 ĐÃ DÙNG MƯU ĐỊNH", "description": "Mưu Định chỉ dùng 1 lần mỗi lượt.", "disabled": true})
		else:
			buttons.append({"id": "muu_dinh", "text": "📜 MƯU ĐỊNH", "description": "Xem 2 lá đầu xấp rút, trao 1 lá cho người bất kỳ, đặt 1 lá lại lên đầu."})
	if seat == my_seat and _hero_has_skill(g, "doi_do"):
		if doi_do_used_this_turn:
			buttons.append({"id": "doi_do", "text": "🏯 ĐÃ DÙNG DỜI ĐÔ", "description": "Dời Đô chỉ dùng 1 lần mỗi lượt.", "disabled": true})
		else:
			buttons.append({"id": "doi_do", "text": "🏯 DỜI ĐÔ", "description": "Bỏ toàn bộ bài trên tay: rút lại + 1 lá, chọn tối đa 4 người mỗi người rút 1 lá."})
	if seat == my_seat and _hero_has_skill(g, "dinh_trieu"):
		var dinh_trieu_used = "DinhTrieu" in (g.get("used_skills_keys", []) as Array)
		if dinh_trieu_used:
			buttons.append({"id": "dinh_trieu", "text": "📜 ĐÃ DÙNG ĐỊNH TRIỀU", "description": "Định Triều chỉ dùng 1 lần mỗi lượt.", "disabled": true})
		else:
			buttons.append({"id": "dinh_trieu", "text": "📜 ĐỊNH TRIỀU", "description": "Giai đoạn ra bài: đưa 1 lá Cẩm Nang trên tay cho 1 người khác, rồi rút 1 lá.", "selected": is_targeting_dinh_trieu})
	if seat == my_seat and _hero_has_skill(g, "chuyen_che") and current_server_phase == "PLAY" and current_turn_seat == my_seat:
		var has_hand_cards := false
		if is_instance_valid(hand_container) and hand_container.get_child_count() > 0:
			has_hand_cards = true
		var has_opp_equip := false
		for s in generals_data.keys():
			if s != my_seat and generals_data[s].get("is_alive", false):
				var tgt_g = generals_data[s]
				var tgt_has_eq = not str(tgt_g.get("equipped_weapon", "")).is_empty() or not str(tgt_g.get("equipped_armor", "")).is_empty() or not str(tgt_g.get("equipped_def_horse", "")).is_empty() or not str(tgt_g.get("equipped_off_horse", "")).is_empty() or not str(tgt_g.get("equipped_treasure", "")).is_empty() or (tgt_g.get("equipment_cards", []) is Array and tgt_g.get("equipment_cards", []).size() > 0)
				if tgt_has_eq:
					has_opp_equip = true
					break
		if not has_hand_cards:
			buttons.append({"id": "chuyen_che", "text": "⚔️ CHUYÊN CHẾ", "description": "Cần có ít nhất 1 lá bài trên tay để bỏ.", "disabled": true})
		elif not has_opp_equip:
			buttons.append({"id": "chuyen_che", "text": "⚔️ CHUYÊN CHẾ", "description": "Không có người chơi nào khác đang có trang bị.", "disabled": true})
		else:
			buttons.append({"id": "chuyen_che", "text": "⚔️ CHUYÊN CHẾ", "description": "Bỏ 1 lá bài trên tay để hủy 1 trang bị của người khác; họ phải ra 1 Trảm hoặc mất 1 Máu.", "selected": is_targeting_chuyen_che})
	if seat == my_seat and (int(g.get("hero_id", 0)) == 47 or _hero_has_skill(g, "tien_thoai")):
		buttons.append({"id": "tien_thoai", "text": "⚡ TIẾN THOÁI", "description": "Hoán chuyển Trảm ⟷ Đỡ trên tay để sử dụng."})
	var treasure = str(g.get("equipped_treasure", ""))
	if seat == my_seat and treasure == "Trống Đồng Đông Sơn":
		var drum_used := bool(g.get("diem_trong_used", false)) or ("DiemTrong" in (g.get("used_skills_keys", []) as Array))
		if not drum_used:
			buttons.append({"id": "treasure_drum", "text": "🥁 ĐIỂM TRỐNG"})
	elif seat == my_seat and treasure == "Hổ Phù Trần Triều":
		buttons.append({"id": "treasure_ho_phu", "text": "🐯 HỔ PHÙ"})
	avatar.set_skill_buttons(buttons)
	if avatar.has_method("set_skill_button_selected"):
		avatar.set_skill_button_selected("phu_tran", is_targeting_phu_tran)
		avatar.set_skill_button_selected("che_no", bool(g.get("che_no_active", false)))
		avatar.set_skill_button_selected("co_bien", is_targeting_co_bien)
		avatar.set_skill_button_selected("trieu_dang", is_targeting_trieu_dang)
		avatar.set_skill_button_selected("bat_na", is_targeting_bat_na)
		avatar.set_skill_button_selected("van_sach", is_targeting_van_sach)
		avatar.set_skill_button_selected("hung_suc", is_targeting_hung_suc)
		avatar.set_skill_button_selected("van_an", is_targeting_van_an)
		avatar.set_skill_button_selected("cai_cach", is_targeting_cai_cach)
		avatar.set_skill_button_selected("binh_san", is_targeting_binh_san)
		avatar.set_skill_button_selected("tay_phu", is_targeting_tay_phu)
		avatar.set_skill_button_selected("dinh_quoc", is_targeting_dinh_quoc)
		avatar.set_skill_button_selected("trao_bao", is_targeting_trao_bao)
		avatar.set_skill_button_selected("nhiep_chinh_y_lan", is_targeting_nhiep_chinh_y_lan)
		avatar.set_skill_button_selected("trac_lac", is_using_trac_lac)
		avatar.set_skill_button_selected("dinh_trieu", is_targeting_dinh_trieu)
		avatar.set_skill_button_selected("chuyen_che", is_targeting_chuyen_che)
		avatar.set_skill_button_selected("thuy_chien", is_targeting_thuy_chien)
		avatar.set_skill_button_selected("coc_ngam", is_targeting_coc_ngam)
	if avatar.has_method("set_treasure_skill_selected"):
		avatar.set_treasure_skill_selected(is_targeting_drum_skill or is_targeting_ho_phu_skill)
	_relayout_hand_cards()

func _set_local_che_no_hand(active: bool) -> void:
	for card_ui in hand_container.get_children():
		if not (card_ui is Control) or card_ui == exit_battle_btn:
			continue
		var info = _get_card_info_from_ui(card_ui)
		var is_black = _get_card_color(str(info.get("suit", ""))) == "BLACK"
		if active:
			if is_black:
				if not card_ui.has_meta("che_no_original"):
					card_ui.set_meta("che_no_original", info.duplicate())
				card_ui.setup_card_data(str(info.get("id", "")), "Nỏ Thần Kim Quy", info.get("rank", 0), str(info.get("suit", "Spade")), 1, "Tầm 1. Không giới hạn số Trảm trong lượt", 6, true)
				card_ui.modulate = Color.WHITE
			else:
				card_ui.modulate = Color(0.38, 0.4, 0.46, 0.72)
		else:
			card_ui.modulate = Color.WHITE
			if card_ui.has_meta("che_no_original"):
				var original = card_ui.get_meta("che_no_original") as Dictionary
				card_ui.remove_meta("che_no_original")
				card_ui.setup_card_data(str(original.get("id", "")), str(original.get("name", "Bài")), original.get("rank", 0), str(original.get("suit", "Spade")), int(original.get("cat", 0)), str(original.get("desc", "")), int(original.get("subType", -1)), true)

func _on_general_skill_clicked(s_num: int, skill_key: String = "") -> void:
	if not generals_data.has(s_num):
		return
	if s_num == my_seat and skill_key != "trao_bao" and is_targeting_trao_bao:
		is_targeting_trao_bao = false
		_clear_trao_bao_equipped_previews()
	if s_num == my_seat and skill_key != "nhiep_chinh_y_lan" and is_targeting_nhiep_chinh_y_lan:
		is_targeting_nhiep_chinh_y_lan = false
	if s_num == my_seat and skill_key != "dinh_trieu" and is_targeting_dinh_trieu:
		is_targeting_dinh_trieu = false
	if s_num == my_seat and skill_key != "chuyen_che" and is_targeting_chuyen_che:
		is_targeting_chuyen_che = false
	var g = generals_data[s_num]
	var h_data = g.get("hero_data", {})
	if not (h_data is Dictionary):
		h_data = {}
	var h_id = int(g.get("hero_id", 0))
	if h_id <= 0:
		h_id = int(h_data.get("id", 0))
	var h_name = g.get("name", "")
	if s_num == my_seat and skill_key == "thang_moc":
		desc_text.text = "📜 [THANG MỘC]: Vào cuối lượt của người chơi khác, bạn có thể rút 2 lá bài và tự gài 1 Cẩm Nang Trì Hoãn lên bản thân."
		return
	if s_num == my_seat and skill_key == "an_tich":
		if current_server_phase != "AWAIT_SLASH_DEFENSE" or current_waiting_seat != my_seat or int(g.get("an_tich_count", 0)) <= 0:
			desc_text.text = "⚠️ Không có lá Ẩn để dùng lúc này."
			return
		var hidden_options: Array = []
		for hidden in g.get("an_tich_cards", []):
			if hidden is Dictionary:
				hidden_options.append({"token": "AN_TICH:%s" % str(hidden.get("id", "")), "zone": "AN_TICH", "label": "ẨN", "card": hidden})
		if hidden_options.size() == 1:
			NetworkClient.send_respond_action(true, "AN_TICH:%s" % str(hidden_options[0].get("card", {}).get("id", "")))
		else:
			_show_card_pick_modal(true, my_seat, {"effectType": "AN_TICH_DEFENSE", "options": hidden_options})
		desc_text.text = "🌫️ Chọn 1 lá Ẩn để Đỡ đòn."
		return
	if s_num == my_seat and skill_key == "thien_cam":
		if current_server_phase != "PLAY" or current_turn_seat != my_seat or int(g.get("hp", 0)) > 1:
			desc_text.text = "⚠️ [THIÊN CẢM] chỉ dùng khi còn không quá 1 Máu trong lượt của bạn."
			return
		is_targeting_thien_cam = not is_targeting_thien_cam
		selected_card_ui = null
		if is_targeting_thien_cam:
			desc_text.text = "🌙 [THIÊN CẢM] Chọn 1 Cẩm Nang Trì Hoãn trên tay để đổi thành 2 lá mới."
			turn_indicator.text = "🌙 THIÊN CẢM: CHỌN CẨM NANG TRÌ HOÃN"
		else:
			desc_text.text = "🌙 Đã hủy chọn [THIÊN CẢM]."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "phu_tran":
		if current_server_phase != "PLAY" or current_turn_seat != my_seat:
			desc_text.text = "⚠️ [PHÙ TRẤN] chỉ dùng trong lượt của bạn."
			return
		is_targeting_phu_tran = not is_targeting_phu_tran
		selected_card_ui = null
		if is_targeting_phu_tran:
			_refresh_hung_suc_equipped_weapon_previews()
			desc_text.text = "🏹 [PHÙ TRẤN] Chọn 1 lá Vũ Khí trên tay hoặc đang mang để đổi thành lá mới."
			turn_indicator.text = "🏹 PHÙ TRẤN: CHỌN 1 VŨ KHÍ"
		else:
			_clear_hung_suc_equipped_weapon_previews()
			desc_text.text = "🏹 Đã hủy chọn [PHÙ TRẤN]."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "co_bien":
		if current_server_phase != "PLAY" or current_turn_seat != my_seat:
			desc_text.text = "⚠️ [CƠ BIẾN] chỉ dùng trong lượt của bạn."
			return
		is_targeting_co_bien = not is_targeting_co_bien
		selected_card_ui = null
		if is_targeting_co_bien:
			_refresh_hung_suc_equipped_weapon_previews()
			desc_text.text = "🔄 [CƠ BIẾN] Chọn 1 lá bài Đen trên tay hoặc đang mang để đổi thành lá khác."
			turn_indicator.text = "🔄 CƠ BIẾN: CHỌN 1 LÁ BÀI ĐEN"
		else:
			_clear_hung_suc_equipped_weapon_previews()
			desc_text.text = "🔄 Đã hủy chọn [CƠ BIẾN]."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "binh_san":
		if not is_player_turn or current_server_phase != "PLAY":
			desc_text.text = "⚠️ [BÌNH SẠN] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		is_targeting_binh_san = not is_targeting_binh_san
		is_targeting_tay_phu = false
		selected_two_card_skill_nodes.clear()
		selected_target_seat = -1
		selected_card_ui = null
		if is_targeting_binh_san:
			_refresh_hung_suc_equipped_weapon_previews()
		else:
			_clear_hung_suc_equipped_weapon_previews()
		desc_text.text = "🪨 [BÌNH SẠN] Chọn 1 trang bị để bỏ và 1 mục tiêu."
		turn_indicator.text = "🪨 BÌNH SẠN: CHỌN TRANG BỊ VÀ MỤC TIÊU"
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "tay_phu":
		if not is_player_turn or current_server_phase != "PLAY":
			desc_text.text = "⚠️ [TÂY PHU] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		is_targeting_tay_phu = not is_targeting_tay_phu
		is_targeting_binh_san = false
		_clear_hung_suc_equipped_weapon_previews()
		selected_two_card_skill_nodes.clear()
		selected_target_seat = -1
		desc_text.text = "⚔️ [TÂY PHU] Chọn 2 lá trên tay và 1 mục tiêu Huyết Chiến."
		turn_indicator.text = "⚔️ TÂY PHU: CHỌN 2 LÁ VÀ MỤC TIÊU"
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and (skill_key == "che_no" or (skill_key.is_empty() and _hero_has_skill(g, "che_no"))):
		g["che_no_active"] = not bool(g.get("che_no_active", false))
		_set_local_che_no_hand(g["che_no_active"])
		_refresh_local_skill_buttons(s_num)
		if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
			NetworkClient.send_toggle_skill("Chế Nỏ")
		var state_text = "bật" if g["che_no_active"] else "tắt"
		desc_text.text = "🎯 [CHẾ NỎ] đã %s: lá bài Đen trên tay %s Nỏ Thần Kim Quy. Sử dụng để bốc 1 lá bài." % [state_text, "trở thành" if g["che_no_active"] else "trở lại"]
		return
	if s_num == my_seat and (skill_key == "trieu_dang" or (skill_key.is_empty() and _hero_has_skill(g, "trieu_dang"))):
		if not is_player_turn:
			desc_text.text = "⚠️ [TRIỀU DÂNG] chỉ dùng trong lượt của bạn."
			return
		if is_targeting_trieu_dang:
			is_targeting_trieu_dang = false
			if selected_target_seat > 0 and generals_data.has(selected_target_seat):
				generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
			selected_target_seat = -1
			card_play_btn.visible = false
			desc_text.text = "🌊 Đã hủy chọn [TRIỀU DÂNG]."
		else:
			_clear_treasure_targeting()
			is_targeting_trieu_dang = true
			desc_text.text = "🌊 [TRIỀU DÂNG] Chọn 1 người khác có trang bị để hủy 1 lá."
			turn_indicator.text = "🌊 TRIỀU DÂNG: CHỌN TƯỚNG CÓ TRANG BỊ"
			AudioManager.play_card_select()
		_refresh_local_skill_buttons(s_num)
		return
	if s_num == my_seat and (skill_key == "bat_na" or (skill_key.is_empty() and _hero_has_skill(g, "bat_na"))):
		if not is_player_turn:
			desc_text.text = "⚠️ [BÁT NẠ] chỉ dùng trong lượt của bạn."
			return
		is_targeting_bat_na = not is_targeting_bat_na
		desc_text.text = "🎭 [BÁT NẠ] Chọn 1 lá bài và 1 mục tiêu (Cơ bản: rút 1; Cẩm nang: hủy 1; Vũ khí: vô hạn tầm; Giáp: bỏ qua giáp)."
		turn_indicator.text = "🎭 BÁT NẠ: CHỌN BÀI VÀ MỤC TIÊU"
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "van_sach":
		desc_text.text = "📚 [VĂN SÁCH] Tự kích hoạt sau khi bạn sử dụng lá Cẩm Nang thứ hai trong lượt để bỏ 1 lá rút 1 lá hoặc dùng lại cẩm nang."
		return
	if s_num == my_seat and skill_key == "hung_suc":
		if not is_player_turn or current_server_phase != "PLAY":
			desc_text.text = "⚠️ [HÙNG SỨC] chỉ dùng trong Giai đoạn ra bài."
			return
		var hung_suc_used = "HungSuc" in (g.get("used_skills_keys", []) as Array)
		if hung_suc_used:
			desc_text.text = "⚠️ [HÙNG SỨC] Giai đoạn ra bài, giới hạn 1 lần."
			return
		is_targeting_hung_suc = not is_targeting_hung_suc
		if is_targeting_hung_suc:
			_refresh_hung_suc_equipped_weapon_previews()
		else:
			_clear_hung_suc_equipped_weapon_previews()
		desc_text.text = "💪 [HÙNG SỨC] Chọn 1 Vũ Khí trên tay hoặc đang đeo và 1 mục tiêu trong Tầm 1."
		turn_indicator.text = "💪 HÙNG SỨC: CHỌN VŨ KHÍ VÀ MỤC TIÊU"
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key in ["van_an", "cai_cach", "dan_cau", "thuy_chien", "coc_ngam"]:
		if not is_player_turn or current_server_phase != "PLAY":
			desc_text.text = "⚠️ Kỹ năng này chỉ dùng trong Giai đoạn Ra bài."
			return
		is_targeting_van_an = skill_key == "van_an" and not is_targeting_van_an
		is_targeting_dan_cau = skill_key == "dan_cau" and not is_targeting_dan_cau
		is_targeting_thuy_chien = skill_key == "thuy_chien" and not is_targeting_thuy_chien
		is_targeting_coc_ngam = skill_key == "coc_ngam" and not is_targeting_coc_ngam
		is_targeting_cai_cach = skill_key == "cai_cach" and not is_targeting_cai_cach
		selected_target_seat = -1
		dan_cau_forced_target_seat = -1
		_clear_normal_hand_selection()
		selected_card_ui = null
		for card_node in selected_two_card_skill_nodes:
			if is_instance_valid(card_node): card_node.set_selected(false)
		selected_two_card_skill_nodes.clear()
		if is_targeting_cai_cach:
			_refresh_hung_suc_equipped_weapon_previews()
			desc_text.text = "🔄 [CẢI CÁCH] Chọn đúng 2 lá trên tay hoặc đang mang."
			turn_indicator.text = "🔄 CẢI CÁCH: CHỌN 2 LÁ"
		elif is_targeting_van_an:
			_clear_hung_suc_equipped_weapon_previews()
			desc_text.text = "🏯 [VẠN AN] Chọn 2 lá bất kỳ và 1 mục tiêu."
			turn_indicator.text = "🏯 VẠN AN: CHỌN 2 LÁ BẤT KỲ VÀ MỤC TIÊU"
		elif is_targeting_dan_cau:
			desc_text.text = "🌉 [DẪN CẦU] Chọn 1 lá, người bị ép và mục tiêu Trảm."
			turn_indicator.text = "🌉 DẪN CẦU: CHỌN BÀI VÀ 2 MỤC TIÊU"
		elif is_targeting_thuy_chien:
			desc_text.text = "🌊 [THỦY CHIẾN] Chọn 1 lá bài Trắng/bài Vàng và mục tiêu."
			turn_indicator.text = "🌊 THỦY CHIẾN: CHỌN BÀI VÀ MỤC TIÊU"
		elif is_targeting_coc_ngam:
			desc_text.text = "🪵 [CỌC NGẦM] Chọn 1 lá bài Đen và mục tiêu trong tầm đánh."
			turn_indicator.text = "🪵 CỌC NGẦM: CHỌN BÀI ĐEN VÀ MỤC TIÊU"
		else:
			_clear_hung_suc_equipped_weapon_previews()
			desc_text.text = "🔄 Đã hủy chọn kỹ năng."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "doi_do":
		if not is_player_turn or (is_network_mode and current_server_phase != "PLAY"):
			desc_text.text = "⚠️ [DỜI ĐÔ] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		if doi_do_used_this_turn:
			desc_text.text = "⚠️ [DỜI ĐÔ] chỉ dùng 1 lần mỗi lượt."
			return
		_show_doi_do_modal()
		return
	if s_num == my_seat and skill_key == "muu_dinh":
		if not is_player_turn or (is_network_mode and current_server_phase != "PLAY"):
			desc_text.text = "⚠️ [MƯU ĐỊNH] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		if muu_dinh_used_this_turn:
			desc_text.text = "⚠️ [MƯU ĐỊNH] chỉ dùng 1 lần mỗi lượt."
			return
		if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
			NetworkClient.send_use_skill("Mưu Định", 0)
			desc_text.text = "📜 Đang phát động [MƯU ĐỊNH]..."
		else:
			_execute_local_muu_dinh_start()
		return
	if s_num == my_seat and skill_key == "trac_lac":
		if not is_player_turn or (is_network_mode and current_server_phase != "PLAY"):
			desc_text.text = "⚠️ [TRÁC LẠC] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		var cur_hp = int(generals_data.get(my_seat, {}).get("hp", 4))
		if cur_hp > 2:
			desc_text.text = "⚠️ [TRÁC LẠC] chỉ kích hoạt khi bạn còn <= 2 Máu."
			return
		is_using_trac_lac = not is_using_trac_lac
		if is_using_trac_lac:
			desc_text.text = "🍶 [TRÁC LẠC] Chọn 1 lá bài Đen trên tay để dùng như Hủ Rượu (+1 sát thương Trảm)."
			turn_indicator.text = "🍶 TRÁC LẠC: CHỌN 1 LÁ ĐEN ĐỂ UỐNG RƯỢU"
		else:
			desc_text.text = "🍶 Đã hủy chọn [TRÁC LẠC]."
		_update_action_btn()
		_refresh_local_skill_buttons(s_num)
		return
	if s_num == my_seat and skill_key == "dinh_quoc":
		if not is_player_turn or current_server_phase != "PLAY":
			desc_text.text = "⚠️ [ĐỊNH QUỐC] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		is_targeting_dinh_quoc = not is_targeting_dinh_quoc
		is_targeting_trao_bao = false
		is_targeting_dinh_trieu = false
		_clear_trao_bao_equipped_previews()
		_clear_hung_suc_equipped_weapon_previews()
		selected_target_seat = -1
		if is_targeting_dinh_quoc:
			desc_text.text = "⚔️ [ĐỊNH QUỐC] Chọn 1 lá bài Đen trên tay và 1 mục tiêu để Huyết Chiến."
			turn_indicator.text = "⚔️ ĐỊNH QUỐC: CHỌN LÁ ĐEN VÀ MỤC TIÊU"
		else:
			desc_text.text = "⚔️ Đã hủy chọn [ĐỊNH QUỐC]."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "trao_bao":
		if not is_player_turn or (is_network_mode and current_server_phase != "PLAY"):
			desc_text.text = "⚠️ [TRAO BÀO] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		is_targeting_trao_bao = not is_targeting_trao_bao
		is_targeting_dinh_quoc = false
		is_targeting_dinh_trieu = false
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
			selected_card_ui = null
		if is_targeting_trao_bao:
			_refresh_trao_bao_equipped_previews()
			desc_text.text = "👑 [TRAO BÀO] Chọn 1 trang bị (trên tay hoặc đang đeo) và 1 người chơi nhận bài."
			turn_indicator.text = "👑 TRAO BÀO: CHỌN TRANG BỊ VÀ NGƯỜI NHẬN"
		else:
			_clear_trao_bao_equipped_previews()
			desc_text.text = "👑 Đã hủy chọn [TRAO BÀO]."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "nhiep_chinh_y_lan":
		if not is_player_turn or (is_network_mode and current_server_phase != "PLAY"):
			desc_text.text = "⚠️ [NHIẾP CHÍNH] của Ỷ Lan chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		is_targeting_nhiep_chinh_y_lan = not is_targeting_nhiep_chinh_y_lan
		is_targeting_trao_bao = false
		is_targeting_dinh_quoc = false
		is_targeting_dinh_trieu = false
		_clear_trao_bao_equipped_previews()
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
			selected_card_ui = null
		if is_targeting_nhiep_chinh_y_lan:
			desc_text.text = "👑 [NHIẾP CHÍNH] Chọn 1 lá bài trên tay và 1 người chơi để tặng."
			turn_indicator.text = "👑 NHIẾP CHÍNH: CHỌN BÀI VÀ NGƯỜI NHẬN"
		else:
			desc_text.text = "👑 Đã hủy chọn [NHIẾP CHÍNH]."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "dinh_trieu":
		if not is_player_turn or (is_network_mode and current_server_phase != "PLAY"):
			desc_text.text = "⚠️ [ĐỊNH TRIỀU] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		var dinh_trieu_used = "DinhTrieu" in (g.get("used_skills_keys", []) as Array)
		if dinh_trieu_used:
			desc_text.text = "⚠️ [ĐỊNH TRIỀU] Bạn đã dùng Định Triều trong lượt này rồi."
			return
		is_targeting_dinh_trieu = not is_targeting_dinh_trieu
		is_targeting_trao_bao = false
		is_targeting_dinh_quoc = false
		_clear_trao_bao_equipped_previews()
		_clear_hung_suc_equipped_weapon_previews()
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
			selected_card_ui = null
		if is_targeting_dinh_trieu:
			desc_text.text = "📜 [ĐỊNH TRIỀU] Chọn 1 lá Bài Cẩm Nang trên tay và 1 người chơi để trao bài."
			turn_indicator.text = "📜 ĐỊNH TRIỀU: CHỌN CẨM NANG VÀ NGƯỜI NHẬN"
		else:
			desc_text.text = "📜 Đã hủy chọn [ĐỊNH TRIỀU]."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and skill_key == "chuyen_che":
		if not is_player_turn or (is_network_mode and current_server_phase != "PLAY"):
			desc_text.text = "⚠️ [CHUYÊN CHẾ] chỉ dùng trong Giai đoạn Ra bài của bạn."
			return
		is_targeting_chuyen_che = not is_targeting_chuyen_che
		is_targeting_trao_bao = false
		is_targeting_dinh_quoc = false
		is_targeting_dinh_trieu = false
		is_targeting_nhiep_chinh_y_lan = false
		_clear_trao_bao_equipped_previews()
		_clear_hung_suc_equipped_weapon_previews()
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
			selected_card_ui = null
		if is_targeting_chuyen_che:
			desc_text.text = "⚔️ [CHUYÊN CHẾ] Chọn 1 lá bài trên tay và 1 người chơi có trang bị."
			turn_indicator.text = "⚔️ CHUYÊN CHẾ: CHỌN BÀI VÀ MỤC TIÊU CÓ TRANG BỊ"
			AudioManager.play_card_select()
		else:
			desc_text.text = "⚔️ Đã hủy chọn [CHUYÊN CHẾ]."
		_refresh_local_skill_buttons(s_num)
		_update_action_btn()
		return
	if s_num == my_seat and "hổ phù" in str(g.get("equipped_treasure", "")).to_lower():
		if is_targeting_ho_phu_skill:
			_clear_treasure_targeting()
			desc_text.text = "🐯 Đã hủy kích hoạt Hổ Phù."
			return
		_clear_treasure_targeting()
		is_targeting_ho_phu_skill = true
		_set_treasure_skill_selected(true)
		desc_text.text = "🐯 Hổ Phù: Chọn 1 tướng khác, rồi chọn 1 lá trên tay để giao."
		turn_indicator.text = "🐯 HỔ PHÙ: CHỌN TƯỚNG VÀ LÁ BÀI"
		_animate_showcase_card("Hổ Phù Trần Triều", "Chọn người nhận và 1 lá bài để giao.")
		AudioManager.play_card_select()
		_update_action_btn()
		return
	if s_num == my_seat and "trống đồng" in str(g.get("equipped_treasure", "")).to_lower():
		if is_targeting_drum_skill:
			_clear_treasure_targeting()
			desc_text.text = "🥁 Đã hủy kích hoạt Trống Đồng Đông Sơn."
			return

		_clear_treasure_targeting()
		is_targeting_drum_skill = true
		_set_treasure_skill_selected(true)
		var drum_instruction = "🥁 Điểm Trống: Chọn 1 tướng khác có bài trên tay. Người đó phải tự bỏ 1 lá hoặc lộ toàn bộ bài trên tay cho bạn xem."
		desc_text.text = drum_instruction
		turn_indicator.text = "🥁 ĐIỂM TRỐNG: CHỌN 1 TƯỚNG CÓ BÀI TRÊN TAY"
		_animate_showcase_card("Trống Đồng Đông Sơn", drum_instruction)
		AudioManager.play_card_select()

		if selected_card_ui and is_instance_valid(selected_card_ui):
			if selected_card_ui.has_method("set_selected"):
				selected_card_ui.set_selected(false)
			selected_card_ui = null

		if selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false):
			var tgt = generals_data[selected_target_seat]
			card_play_btn.text = "🥁 DÙNG TRỐNG ĐỒNG → %s" % tgt["name"]
			card_play_btn.disabled = false
			card_play_btn.visible = true
			desc_text.text = "🥁 [TRỐNG ĐỒNG ĐÔNG SƠN - ĐIỂM TRỐNG]: Đã chọn %s. Nhấn nút kích hoạt để bắt đầu!" % tgt["name"]
		else:
			card_play_btn.text = "🥁 DÙNG TRỐNG ĐỒNG: CHỌN MỤC TIÊU..."
			card_play_btn.disabled = true
			card_play_btn.visible = true
			desc_text.text = "🥁 [TRỐNG ĐỒNG ĐÔNG SƠN - ĐIỂM TRỐNG]: Hãy chọn 1 Tướng trên bàn để kích hoạt! Mục tiêu phải chọn bỏ 1 lá bài hoặc lộ toàn bộ bài trên tay."
		return
	if s_num == my_seat and (skill_key == "tien_thoai" or (skill_key.is_empty() and (h_id == 47 or "Lý Thường Kiệt" in h_name or _hero_has_skill(g, "tien_thoai")))):
		var converted_count = 0
		var sample_card_info: Dictionary = {}
		var sample_from := ""
		var sample_to := ""
		for card_ui in hand_container.get_children():
			var info = _get_card_info_from_ui(card_ui)
			var c_name = str(info.get("name", ""))
			if "Trảm" in c_name:
				converted_count += 1
				sample_card_info = info
				sample_from = "Trảm"
				sample_to = "Đỡ"
				var c_id = str(info.get("id", ""))
				var r = info.get("rank", 0)
				var s = str(info.get("suit", ""))
				var tw = card_ui.create_tween()
				tw.tween_property(card_ui, "scale:x", 0.05, 0.18).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
				tw.tween_callback(func():
					card_ui.setup_card_data(c_id, "Đỡ", r, s, 0, "Hóa giải hoàn toàn 1 đòn Trảm (Tiến Thoái)")
				)
				tw.tween_property(card_ui, "scale:x", 1.0, 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			elif c_name == "Đỡ":
				converted_count += 1
				sample_card_info = info
				sample_from = "Đỡ"
				sample_to = "Trảm"
				var c_id = str(info.get("id", ""))
				var r = info.get("rank", 0)
				var s = str(info.get("suit", ""))
				var tw = card_ui.create_tween()
				tw.tween_property(card_ui, "scale:x", 0.05, 0.18).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
				tw.tween_callback(func():
					card_ui.setup_card_data(c_id, "Trảm", r, s, 0, "Tấn công gây 1 sát thương (Tiến Thoái)")
				)
				tw.tween_property(card_ui, "scale:x", 1.0, 0.18).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
		if converted_count > 0:
			var morph_from = sample_from if sample_from != "" else "Trảm"
			var morph_to = sample_to if sample_to != "" else "Đỡ"
			_animate_tien_thoai_morph(my_seat, morph_from, morph_to, sample_card_info)
			_add_log("✨ [TIẾN THOÁI] Lý Thường Kiệt đã hoán chuyển %d lá Trảm ⟷ Đỡ trên tay!" % converted_count)
			if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
				NetworkClient.send_use_skill("Tiến Thoái", 0)
			if is_waiting_dodge:
				_set_reaction_hand_focus(true, current_reaction_required_type, dodge_attacker_seat if is_current_reaction_slash else 0, current_reaction_allow_dodge_as_slash, is_current_reaction_slash)
				_select_dodge_card(null)
			elif selected_card_ui:
				_update_action_btn()
		else:
			desc_text.text = "💡 [Tiến Thoái]: Không có lá Trảm hoặc Đỡ nào trên tay để hoán đổi!"
		return

	if s_num == my_seat and skill_key == "nam_quoc_son_ha":
		desc_text.text = "📜 [NAM QUỐC SƠN HÀ]: Khi bạn Trảm gây sát thương, bạn có thể chọn tùy ý số lượng người để tăng 1 tầm đánh trong vòng 1 lượt."
		return

	var skill_name = ""
	var skills = HeroDatabase.get_hero_skills(int(g.get("hero_id", h_data.get("id", 0))))
	var selected_skill := _get_hero_skill(g, skill_key)
	if selected_skill.is_empty() and skills is Array and not skills.is_empty() and skills[0] is Dictionary:
		selected_skill = skills[0]
	if not selected_skill.is_empty():
		skill_name = str(selected_skill.get("name", ""))
	if is_network_mode and s_num == my_seat and NetworkClient and NetworkClient.is_connected_to_server:
		if "Chế Nỏ" in skill_name or "Chế Nỏ" in h_name:
			NetworkClient.send_toggle_skill(skill_name if not skill_name.is_empty() else "Chế Nỏ")
		else:
			NetworkClient.send_use_skill(skill_name if not skill_name.is_empty() else h_name, selected_target_seat if selected_target_seat > 0 else 0)
	else:
		var skill_desc = ""
		if not selected_skill.is_empty():
			skill_desc = selected_skill.get("desc", "")
		desc_text.text = "📜 Kỹ năng của %s: %s" % [g.get("name", ""), skill_desc]
		desc_text.get_parent().scroll_vertical = 0

func _set_treasure_skill_selected(selected: bool) -> void:
	var avatar = generals_data.get(my_seat, {}).get("avatar_node")
	if is_instance_valid(avatar) and avatar.has_method("set_treasure_skill_selected"):
		avatar.set_treasure_skill_selected(selected)

func _clear_treasure_targeting() -> void:
	is_targeting_drum_skill = false
	is_targeting_ho_phu_skill = false
	if selected_target_seat > 0 and generals_data.has(selected_target_seat):
		generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
	selected_target_seat = -1
	card_play_btn.visible = false
	_set_treasure_skill_selected(false)

func _clear_all_skill_targeting() -> void:
	if is_targeting_ho_phu_skill or is_targeting_drum_skill:
		_clear_treasure_targeting()
	is_targeting_trieu_dang = false
	is_targeting_bat_na = false
	is_targeting_van_sach = false
	is_targeting_hung_suc = false
	is_targeting_van_an = false
	is_targeting_cai_cach = false
	is_targeting_thien_cam = false
	is_targeting_co_bien = false
	is_targeting_phu_tran = false
	is_targeting_dinh_quoc = false
	is_targeting_trao_bao = false
	is_targeting_nhiep_chinh_y_lan = false
	is_targeting_dinh_trieu = false
	is_targeting_chuyen_che = false
	is_targeting_binh_san = false
	is_targeting_tay_phu = false
	is_targeting_dan_cau = false
	is_targeting_thuy_chien = false
	is_targeting_coc_ngam = false
	is_targeting_nghich_y = false
	selected_nghich_y_card_id = ""
	is_targeting_chinh_thong = false
	is_targeting_khoan_hoa = false
	is_targeting_tau_vi = false
	is_using_trac_lac = false
	hung_suc_submission_pending = false
	_clear_all_equipped_previews()
	selected_two_card_skill_nodes.clear()
	_clear_lien_chau_selection()
	if selected_target_seat > 0 and generals_data.has(selected_target_seat):
		var tgt_av = generals_data[selected_target_seat].get("avatar_node")
		if is_instance_valid(tgt_av):
			tgt_av.set_target_highlight(false)
	selected_target_seat = -1
	if generals_data.has(my_seat):
		_refresh_local_skill_buttons(my_seat)

func _prepare_practice_lesson(lesson: String) -> void:
	# Move the real cards before dealing so their IDs remain unique in this game.
	var names := ["Trảm"] if lesson == "range" else ["Kiếm Thuận Thiên", BORROW_SWORD]
	for card_name in names:
		var index := card_deck_pile.find_custom(func(card): return card.name == card_name)
		if index < 0:
			continue
		var card: Dictionary = card_deck_pile.pop_at(index)
		if card_name == "Kiếm Thuận Thiên":
			var owner: Dictionary = generals_data[2]
			owner.equipped_weapon = card.name
			owner.equipment_cards = [card]
			owner.avatar_node.set_equipment("weapon", card.name, "")
			deck_count = card_deck_pile.size()
		else:
			card_deck_pile.push_back(card)

func _deal_initial_hands() -> void:
	var is_two_v_two_rule := (not _is_dynasty_battle()) and battle_seat_count == 4
	for s_num in range(1, battle_seat_count + 1):
		var g = generals_data[s_num]
		# In 2v2, the last seat starts with 5 cards (+1 bonus) while seats 1..3 start with 4.
		var initial_hand_count := 5 if (is_two_v_two_rule and s_num == battle_seat_count) else 4
		for k in range(initial_hand_count):
			var card_info = _draw_card_from_pile()
			if g["isPlayer"]:
				_add_card_to_player_hand(card_info)
			else:
				g["hand_cards"].append(card_info)
				g["hand_count"] = g["hand_cards"].size()
				_animate_draw_to_seat(s_num)
		g["avatar_node"].update_hand_count(g["hand_count"])

func _add_card_to_player_hand(c_info: Dictionary) -> void:
	var g = generals_data[my_seat]
	g["hand_count"] += 1
	g["avatar_node"].update_hand_count(g["hand_count"])

	if c_info.get("name", "") == "Hịch Tướng Sĩ" or int(c_info.get("subType", -1)) == 26:
		c_info["desc"] = "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."

	var card_ui = CardUIScene.instantiate()
	card_ui.position.x = hand_container.size.x
	card_ui.modulate.a = 0.0
	hand_container.add_child(card_ui)
	card_ui.setup_card_data(c_info["id"], c_info["name"], c_info["rank"], c_info["suit"], c_info["cat"], c_info["desc"], int(c_info.get("subType", -1)))
	_wire_hand_card_interactions(card_ui, c_info)
	var fade_in_tw = card_ui.create_tween()
	fade_in_tw.tween_property(card_ui, "modulate:a", 1.0, 0.18)
	_relayout_hand_cards()
	_animate_draw_to_seat(my_seat)
	AudioManager.play_card_draw()

func _clear_hung_suc_equipped_weapon_previews() -> void:
	for child in hand_container.get_children():
		if child.has_meta("hung_suc_equipped_preview"):
			selected_two_card_skill_nodes.erase(child)
			if selected_card_ui == child:
				selected_card_ui = null
			hand_container.remove_child(child)
			child.queue_free()
	_relayout_hand_cards()

func _clear_trao_bao_equipped_previews() -> void:
	for child in hand_container.get_children():
		if child.has_meta("trao_bao_equipped_preview"):
			if selected_card_ui == child:
				selected_card_ui = null
			hand_container.remove_child(child)
			child.queue_free()
	_relayout_hand_cards()

func _clear_song_cung_equipped_previews() -> void:
	for child in hand_container.get_children():
		if child.has_meta("song_cung_equipped_preview"):
			selected_song_cung_card_nodes.erase(child)
			if selected_card_ui == child:
				selected_card_ui = null
			hand_container.remove_child(child)
			child.queue_free()
	_relayout_hand_cards()

func _clear_tran_thu_equipped_previews() -> void:
	for child in hand_container.get_children():
		if child.has_meta("tran_thu_equipped_preview"):
			if selected_dodge_card_ui == child:
				selected_dodge_card_ui = null
			hand_container.remove_child(child)
			child.queue_free()
	_relayout_hand_cards()

func _clear_tau_vi_equipped_previews() -> void:
	for child in hand_container.get_children():
		if child.has_meta("tau_vi_equipped_preview"):
			if selected_card_ui == child:
				selected_card_ui = null
			hand_container.remove_child(child)
			child.queue_free()
	_relayout_hand_cards()

func _clear_all_equipped_previews() -> void:
	# Skill previews are temporary cards displayed in the hand area. They must
	# disappear together with the real equipment when a penalty removes every
	# equipment card (for example, Vua killing a Trung Thần).
	var preview_meta := [
		"hung_suc_equipped_preview",
		"song_cung_equipped_preview",
		"trao_bao_equipped_preview",
		"tran_thu_equipped_preview",
		"tau_vi_equipped_preview"
	]
	for child in hand_container.get_children():
		var is_preview := false
		for meta_name in preview_meta:
			if child.has_meta(meta_name):
				is_preview = true
				break
		if not is_preview:
			continue
		if selected_card_ui == child:
			selected_card_ui = null
		if selected_dodge_card_ui == child:
			selected_dodge_card_ui = null
		selected_two_card_skill_nodes.erase(child)
		selected_song_cung_card_nodes.erase(child)
		hand_container.remove_child(child)
		child.queue_free()
	_relayout_hand_cards()

func _refresh_tau_vi_equipped_previews() -> void:
	if not is_targeting_tau_vi or not generals_data.has(my_seat):
		_clear_tau_vi_equipped_previews()
		return
	var desired: Dictionary = {}
	for equipment in _get_local_equipment_cards_for_song_cung(generals_data[my_seat]):
		if equipment is Dictionary:
			desired[str(equipment.get("id", ""))] = equipment
	for child in hand_container.get_children():
		if not child.has_meta("tau_vi_equipped_preview"):
			continue
		var preview_id := str(child.get_meta("tau_vi_equipped_preview"))
		if desired.has(preview_id):
			desired.erase(preview_id)
		else:
			if selected_card_ui == child:
				selected_card_ui = null
			hand_container.remove_child(child)
			child.queue_free()
	for equipment_id in desired:
		var equipment: Dictionary = desired[equipment_id]
		var card_ui = CardUIScene.instantiate()
		hand_container.add_child(card_ui)
		card_ui.setup_card_data(str(equipment.get("id", "")), _get_card_display_name(equipment), equipment.get("rank", 0), str(equipment.get("suit", "Spade")), int(equipment.get("category", 1)), str(equipment.get("desc", "")), int(equipment.get("subType", -1)))
		card_ui.set_meta("tau_vi_equipped_preview", equipment_id)
		if card_ui.has_method("set_equipped_badge"):
			card_ui.set_equipped_badge(true)
		var c_info = {"id": equipment_id, "name": _get_card_display_name(equipment), "rank": equipment.get("rank", 0), "suit": str(equipment.get("suit", "Spade")), "cat": int(equipment.get("category", 1)), "desc": str(equipment.get("desc", "")), "subType": int(equipment.get("subType", -1)), "is_equipped": true, "card_node": card_ui}
		_wire_hand_card_interactions(card_ui, c_info)
	_relayout_hand_cards()

func _refresh_tran_thu_equipped_previews() -> void:
	if not is_waiting_dodge or current_server_phase != "AWAIT_SLASH_DEFENSE" or not generals_data.has(my_seat):
		_clear_tran_thu_equipped_previews()
		return
	var my_gen = generals_data.get(my_seat, {})
	if not _hero_has_skill(my_gen, "tran_thu"):
		_clear_tran_thu_equipped_previews()
		return
	var desired: Dictionary = {}
	var equipment_cards = _get_local_equipment_cards_for_song_cung(generals_data[my_seat])
	if equipment_cards is Array:
		for equipment in equipment_cards:
			if equipment is Dictionary:
				desired[str(equipment.get("id", ""))] = equipment
	for child in hand_container.get_children():
		if not child.has_meta("tran_thu_equipped_preview"):
			continue
		var preview_id := str(child.get_meta("tran_thu_equipped_preview"))
		if desired.has(preview_id):
			desired.erase(preview_id)
		else:
			hand_container.remove_child(child)
			child.queue_free()
	for equipment_id in desired:
		var equipment: Dictionary = desired[equipment_id]
		var card_ui = CardUIScene.instantiate()
		hand_container.add_child(card_ui)
		card_ui.setup_card_data(str(equipment.get("id", "")), _get_card_display_name(equipment), equipment.get("rank", 0), str(equipment.get("suit", "Spade")), int(equipment.get("category", 1)), str(equipment.get("desc", "")), int(equipment.get("subType", -1)))
		card_ui.set_meta("tran_thu_equipped_preview", equipment_id)
		if card_ui.has_method("set_equipped_badge"):
			card_ui.set_equipped_badge(true)
		var c_info = {"id": equipment_id, "name": _get_card_display_name(equipment), "rank": equipment.get("rank", 0), "suit": str(equipment.get("suit", "Spade")), "cat": int(equipment.get("category", 1)), "desc": str(equipment.get("desc", "")), "subType": int(equipment.get("subType", -1)), "is_equipped": true, "card_node": card_ui}
		_wire_hand_card_interactions(card_ui, c_info)
	_relayout_hand_cards()

func _refresh_song_cung_equipped_previews() -> void:
	if not is_waiting_song_cung or not generals_data.has(my_seat):
		_clear_song_cung_equipped_previews()
		return
	var desired: Dictionary = {}
	var equipment_cards = _get_local_equipment_cards_for_song_cung(generals_data[my_seat])
	if equipment_cards is Array:
		for equipment in equipment_cards:
			if equipment is Dictionary and not _is_song_cung_equipment(equipment):
				desired[str(equipment.get("id", ""))] = equipment
	for child in hand_container.get_children():
		if not child.has_meta("song_cung_equipped_preview"):
			continue
		var preview_id := str(child.get_meta("song_cung_equipped_preview"))
		if desired.has(preview_id):
			desired.erase(preview_id)
		else:
			selected_song_cung_card_nodes.erase(child)
			if selected_card_ui == child:
				selected_card_ui = null
			hand_container.remove_child(child)
			child.queue_free()
	for equipment_id in desired:
		var equipment: Dictionary = desired[equipment_id]
		var card_ui = CardUIScene.instantiate()
		hand_container.add_child(card_ui)
		card_ui.setup_card_data(
			str(equipment.get("id", "")),
			_get_card_display_name(equipment),
			equipment.get("rank", 0),
			str(equipment.get("suit", "Spade")),
			int(equipment.get("category", 1)),
			str(equipment.get("desc", "")),
			int(equipment.get("subType", -1))
		)
		card_ui.set_meta("song_cung_equipped_preview", equipment_id)
		if card_ui.has_method("set_equipped_badge"):
			card_ui.set_equipped_badge(true)
		var c_info = {
			"id": equipment_id,
			"name": _get_card_display_name(equipment),
			"rank": equipment.get("rank", 0),
			"suit": str(equipment.get("suit", "Spade")),
			"cat": int(equipment.get("category", 1)),
			"desc": str(equipment.get("desc", "")),
			"subType": int(equipment.get("subType", -1)),
			"is_equipped": true,
			"card_node": card_ui
		}
		_wire_hand_card_interactions(card_ui, c_info)
	_relayout_hand_cards()

func _refresh_trao_bao_equipped_previews() -> void:
	if not is_targeting_trao_bao or not generals_data.has(my_seat):
		_clear_trao_bao_equipped_previews()
		return
	var desired: Dictionary = {}
	var equipment_cards = _get_local_equipment_cards_for_song_cung(generals_data[my_seat])
	if equipment_cards is Array:
		for equipment in equipment_cards:
			if equipment is Dictionary:
				desired[str(equipment.get("id", ""))] = equipment
	for child in hand_container.get_children():
		if not child.has_meta("trao_bao_equipped_preview"):
			continue
		var preview_id := str(child.get_meta("trao_bao_equipped_preview"))
		if desired.has(preview_id):
			desired.erase(preview_id)
		else:
			if selected_card_ui == child:
				selected_card_ui = null
			hand_container.remove_child(child)
			child.queue_free()
	for equipment_id in desired:
		var equipment: Dictionary = desired[equipment_id]
		var card_ui = CardUIScene.instantiate()
		hand_container.add_child(card_ui)
		card_ui.setup_card_data(
			str(equipment.get("id", "")),
			_get_card_display_name(equipment),
			equipment.get("rank", 0),
			str(equipment.get("suit", "Spade")),
			int(equipment.get("category", 1)),
			str(equipment.get("desc", "")),
			int(equipment.get("subType", -1))
		)
		card_ui.set_meta("trao_bao_equipped_preview", equipment_id)
		if card_ui.has_method("set_equipped_badge"):
			card_ui.set_equipped_badge(true)
		var c_info = {
			"id": equipment_id,
			"name": _get_card_display_name(equipment),
			"rank": equipment.get("rank", 0),
			"suit": str(equipment.get("suit", "Spade")),
			"cat": int(equipment.get("category", 1)),
			"desc": str(equipment.get("desc", "")),
			"subType": int(equipment.get("subType", -1)),
			"is_equipped": true,
			"card_node": card_ui
		}
		_wire_hand_card_interactions(card_ui, c_info)
	_relayout_hand_cards()

func _is_song_cung_equipment(equipment: Dictionary) -> bool:
	var equipment_name := _get_card_display_name(equipment).to_lower()
	var equipment_id := str(equipment.get("id", "")).to_lower()
	return "song cung" in equipment_name or "songcung" in equipment_id

func _get_local_equipment_cards_for_song_cung(g: Dictionary) -> Array:
	var equipment_cards = g.get("equipment_cards", [])
	var result: Array = equipment_cards.duplicate(true) if equipment_cards is Array else []
	var known_names: Dictionary = {}
	for equipment in result:
		if equipment is Dictionary:
			known_names[_get_card_display_name(equipment).to_lower()] = true
	# Older local sessions only tracked slot names. Rebuild lightweight cards so
	# Song Cung can still offer those equipped slots as costs.
	var slots = [
		["equipped_weapon", 6],
		["equipped_armor", 7],
		["equipped_def_horse", 9],
		["equipped_off_horse", 8],
		["equipped_treasure", 27]
	]
	for slot in slots:
		var item_name := str(g.get(slot[0], "")).strip_edges()
		if item_name.is_empty() or known_names.has(item_name.to_lower()):
			continue
		var fallback_card := {
			"id": "LOCAL_EQUIP_%s" % slot[0],
			"name": item_name,
			"category": 1,
			"subType": int(slot[1]),
			"desc": ""
		}
		result.append(fallback_card)
		known_names[item_name.to_lower()] = true
	return result

func _record_local_equipment_card(card_info: Dictionary) -> void:
	if not generals_data.has(my_seat):
		return
	var g = generals_data[my_seat]
	var equipment_cards: Array = g.get("equipment_cards", []).duplicate(true)
	var new_card := card_info.duplicate(true)
	new_card["category"] = int(new_card.get("cat", new_card.get("category", 1)))
	new_card["subType"] = int(new_card.get("subType", -1))
	new_card["name"] = str(new_card.get("name", ""))
	var subtype := int(new_card.get("subType", -1))
	if subtype != 6:
		for i in range(equipment_cards.size() - 1, -1, -1):
			if equipment_cards[i] is Dictionary and int(equipment_cards[i].get("subType", -1)) == subtype:
				equipment_cards.remove_at(i)
	equipment_cards.append(new_card)
	g["equipment_cards"] = equipment_cards

func _is_weapon_card_item(c_info: Dictionary, node: Control = null) -> bool:
	if node != null and node.has_meta("hung_suc_equipped_preview"):
		return true
	if int(c_info.get("subType", -1)) == 6:
		return true
	var c_name = str(c_info.get("name", ""))
	if c_name in ["Kiếm Thuận Thiên", "Song Cung Mường Nhạ", "Nỏ Thần Kim Quy", "Trường Đao Nam Sơn", "Thương Ngâu Lãng Bạc", "Súng Thần Công Hồ Triều", "Hỏa Mai Tây Sơn", "Liêm Đao Đống Đa", "Đoản Đao Lam Sơn"]:
		return true
	var n = c_name.to_lower()
	return "kiếm thuận thiên" in n or "song cung" in n or "nỏ thần" in n or "trường đao" in n or "thương ngâu" in n or "súng thần công" in n or "hỏa mai" in n or "liêm đao" in n or "đoản đao" in n

func _refresh_hung_suc_equipped_weapon_previews() -> void:
	if not (is_targeting_hung_suc or is_targeting_cai_cach or is_targeting_binh_san or is_targeting_co_bien or is_targeting_phu_tran) or not generals_data.has(my_seat):
		_clear_hung_suc_equipped_weapon_previews()
		return
	var desired_weapons: Dictionary = {}
	var equipment_cards = generals_data[my_seat].get("equipment_cards", [])
	if equipment_cards is Array:
		for equipment in equipment_cards:
			if equipment is Dictionary and (is_targeting_cai_cach or is_targeting_binh_san or (is_targeting_co_bien and _is_black_card(equipment)) or int(equipment.get("subType", -1)) == 6):
				desired_weapons[str(equipment.get("id", ""))] = equipment
	for child in hand_container.get_children():
		if child.has_meta("hung_suc_equipped_preview"):
			var preview_id := str(child.get_meta("hung_suc_equipped_preview"))
			if desired_weapons.has(preview_id):
				desired_weapons.erase(preview_id)
			else:
				if selected_card_ui == child:
					selected_card_ui = null
				hand_container.remove_child(child)
				child.queue_free()
	for weapon_id in desired_weapons:
		var equipment: Dictionary = desired_weapons[weapon_id]
		var card_ui = CardUIScene.instantiate()
		hand_container.add_child(card_ui)
		card_ui.setup_card_data(
			str(equipment.get("id", "")),
			_get_card_display_name(equipment),
			equipment.get("rank", 0),
			str(equipment.get("suit", "Spade")),
			int(equipment.get("category", 1)),
			str(equipment.get("desc", "")),
			int(equipment.get("subType", 6))
		)
		card_ui.set_meta("hung_suc_equipped_preview", str(equipment.get("id", "")))
		if card_ui.has_method("set_equipped_badge"):
			card_ui.set_equipped_badge(true)
		var c_info = {
			"id": str(equipment.get("id", "")),
			"name": _get_card_display_name(equipment),
			"rank": equipment.get("rank", 0),
			"suit": str(equipment.get("suit", "Spade")),
			"cat": int(equipment.get("category", 1)),
			"desc": str(equipment.get("desc", "")),
			"subType": int(equipment.get("subType", 6)),
			"is_equipped": true,
			"card_node": card_ui
		}
		_wire_hand_card_interactions(card_ui, c_info)
	_relayout_hand_cards()

func _wire_hand_card_interactions(card_ui: Control, c_info: Dictionary) -> void:
	if not is_instance_valid(card_ui):
		return
	card_ui.card_clicked.connect(func(_c): _on_player_hand_card_clicked(card_ui, c_info))
	if card_ui.has_signal("card_drag_started"):
		card_ui.card_drag_started.connect(func(_c, pos): _on_hand_card_drag_started(card_ui, c_info, pos))
	if card_ui.has_signal("card_drag_moved"):
		card_ui.card_drag_moved.connect(func(_c, pos): _on_hand_card_drag_moved(card_ui, pos))
	if card_ui.has_signal("card_drag_released"):
		card_ui.card_drag_released.connect(func(_c, pos): _on_hand_card_drag_released(card_ui, pos))
		card_ui.card_drag_canceled.connect(func(_c):
			if drag_active_card == card_ui:
				_end_drag_aim()
		)
	if card_ui.has_signal("card_hold_inspect"):
		card_ui.card_hold_inspect.connect(func(_c, active): _on_hand_card_hold_inspect(card_ui, active))

func _ensure_drag_aim_ui() -> void:
	if not drag_aim_line or not is_instance_valid(drag_aim_line):
		drag_aim_line = Line2D.new()
		drag_aim_line.width = 2.5
		drag_aim_line.antialiased = true
		drag_aim_line.begin_cap_mode = Line2D.LINE_CAP_ROUND
		drag_aim_line.end_cap_mode = Line2D.LINE_CAP_ROUND
		drag_aim_line.z_index = 170
		drag_aim_line.visible = false
		add_child(drag_aim_line)
		var edge := Line2D.new()
		edge.name = "Outline"
		edge.width = 6.0
		edge.default_color = Color("#19151bd9")
		edge.antialiased = true
		edge.show_behind_parent = true
		drag_aim_line.add_child(edge)
	if not is_instance_valid(drag_drop_hint_lbl):
		drag_drop_hint_lbl = Label.new()
		drag_drop_hint_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		drag_drop_hint_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		drag_drop_hint_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		drag_drop_hint_lbl.add_theme_font_size_override("font_size", 16)
		var plaque := StyleBoxFlat.new()
		plaque.bg_color = Color("#18171bf5")
		plaque.border_color = Color("#af935e")
		plaque.set_border_width_all(1)
		plaque.set_corner_radius_all(5)
		plaque.content_margin_left = 12
		plaque.content_margin_right = 12
		plaque.content_margin_top = 3
		plaque.content_margin_bottom = 3
		drag_drop_hint_lbl.add_theme_stylebox_override("normal", plaque)
		drag_drop_hint_lbl.z_index = 171
		drag_drop_hint_lbl.hide()
		add_child(drag_drop_hint_lbl)

func _seat_at_global_pos(gpos: Vector2) -> int:
	for s in generals_data.keys():
		var g: Dictionary = generals_data[s]
		var av = g.get("avatar_node")
		if av and is_instance_valid(av) and av.get_global_rect().has_point(gpos):
			return int(s)
	return 0

func _on_hand_card_drag_started(card_ui: Control, c_info: Dictionary, gpos: Vector2) -> void:
	if not _in_drag_play_phase():
		return
	if selected_card_ui != card_ui:
		_on_player_hand_card_clicked(card_ui, c_info)
	if selected_card_ui != card_ui or drop_mode == DropMode.NONE or not card_play_btn.is_visible_in_tree():
		return
	drag_active_card = card_ui
	_ensure_drag_aim_ui()
	drag_aim_line.show()
	drag_drop_hint_lbl.show()
	_on_hand_card_drag_moved(card_ui, gpos)

func _in_drag_play_phase() -> bool:
	return is_player_turn and not is_game_over and not is_discard_phase and not is_waiting_dodge and not is_waiting_rescue and (not is_network_mode or current_server_phase == "PLAY")

func _can_keep_drag() -> bool:
	return is_instance_valid(drag_active_card) and not drag_active_card.is_queued_for_deletion() and drag_active_card == selected_card_ui and _in_drag_play_phase() and drop_mode != DropMode.NONE and card_play_btn.is_visible_in_tree()

func _end_drag_aim() -> void:
	drag_active_card = null
	drag_hover_seat = 0
	drag_aim_line.hide()
	drag_drop_hint_lbl.hide()

func _over_open_table(gpos: Vector2) -> bool:
	var board := get_global_rect()
	return board.has_point(gpos) and gpos.y >= deck_hud.get_global_rect().end.y and gpos.y < action_btn_box.get_global_rect().position.y

func _drag_target_issue(seat: int) -> String:
	var card_name: String = selected_card_ui.card_name
	if drop_mode == DropMode.TARGET and card_name in CARD_REMOVAL_SCROLLS:
		return _removal_target_issue(card_name, seat)
	if drop_mode == DropMode.MULTIPLE and card_name == BORROW_SWORD:
		if borrow_sword_owner_seat < 0:
			return _sword_owner_issue(seat)
		if seat in [borrow_sword_owner_seat, borrow_sword_target_seat]:
			return ""
		return _sword_victim_issue(borrow_sword_owner_seat, seat)
	var target: Dictionary = generals_data[seat]
	if not target.get("is_alive", false) or int(target.get("hp", 0)) <= 0:
		return "Mục tiêu đã gục"
	if drop_mode == DropMode.SLASH:
		return _slash_target_issue(selected_card_ui.card_name, seat)
	if drop_mode == DropMode.TARGET and seat == my_seat:
		return "Chọn một tướng khác"
	return ""

func _has_cards_in_play(target: Dictionary) -> bool:
	if int(target.get("hand_count", 0)) > 0:
		return true
	for slot in ["equipped_weapon", "equipped_armor", "equipped_off_horse", "equipped_def_horse", "equipped_treasure", "has_dai_hong_thuy", "has_cat_luong", "has_tram_ao", "has_bai_coc"]:
		if target.get(slot):
			return true
	return false

func _removal_target_issue(card_name: String, seat: int) -> String:
	var target: Dictionary = generals_data.get(seat, {})
	if target.is_empty() or seat == my_seat:
		return "Chọn một tướng khác"
	if not target.is_alive or target.hp <= 0:
		return "Mục tiêu đã gục"
	if _hero_has_skill(target, "thiet_dien"):
		return "Miễn nhiễm · Thiết Diện"
	if target.hp <= 1 and _hero_has_skill(target, "ngoa_trieu"):
		return "Miễn nhiễm · Ngọa Triều"
	if card_name == "Đột Kích Trộm Lương":
		var distance := _calculate_distance(my_seat, seat)
		if distance > 1:
			return "Ngoài tầm · cự ly %d, cần 1" % distance
	return "" if _has_cards_in_play(target) else "Hết bài trong vùng chơi"

func _sword_owner_issue(seat: int) -> String:
	var owner: Dictionary = generals_data.get(seat, {})
	if seat == my_seat or owner.is_empty():
		return "Chọn tướng khác có vũ khí"
	if not owner.is_alive or owner.hp <= 0:
		return "Chủ vũ khí đã gục"
	return "Chưa có vũ khí" if str(owner.equipped_weapon).is_empty() else ""

func _sword_victim_issue(owner: int, victim: int) -> String:
	var issue := _sword_owner_issue(owner)
	if not issue.is_empty():
		return issue
	var target: Dictionary = generals_data.get(victim, {})
	if target.is_empty() or owner == victim:
		return "Chọn người bị Trảm"
	if not target.is_alive or target.hp <= 0:
		return "Mục tiêu đã gục"
	var distance := _calculate_distance(owner, victim)
	var reach := _get_attack_range(owner)
	if distance > reach:
		return "Ngoài tầm · cự ly %d, tầm đánh %d" % [distance, reach]
	return "Dạ Trạch · tay trống" if _is_da_trach_slash_blocked(victim) else ""

func _clear_single_target() -> void:
	if generals_data.has(selected_target_seat):
		generals_data[selected_target_seat].avatar_node.set_target_highlight(false)
	selected_target_seat = -1

func _reject_scroll_target(issue: String) -> void:
	if drop_mode == DropMode.TARGET and selected_card_ui.card_name in CARD_REMOVAL_SCROLLS:
		_clear_single_target()
	elif drop_mode == DropMode.MULTIPLE and selected_card_ui.card_name == BORROW_SWORD:
		borrow_sword_target_seat = -1
		_update_borrow_sword_target_highlights()
	_update_action_btn()
	desc_text.text = issue

func _on_hand_card_drag_moved(card_ui: Control, gpos: Vector2) -> void:
	if drag_active_card != card_ui or not is_instance_valid(drag_aim_line):
		return
	if not _can_keep_drag():
		_end_drag_aim()
		return
	var hit := _seat_at_global_pos(gpos)
	drag_hover_seat = hit
	var endpoint := gpos
	var origin := card_ui.get_global_rect().get_center()
	var borrowing: bool = drop_mode == DropMode.MULTIPLE and card_ui.card_name == BORROW_SWORD
	var aimed := false
	if borrowing and borrow_sword_owner_seat > 0:
		origin = _get_seat_ray_anchor(borrow_sword_owner_seat)
	var color := Color("#d0c8b7")
	var hint := "Thả để hủy kéo"
	if hit > 0:
		var issue := _drag_target_issue(hit)
		var hero_name := str(generals_data[hit].name)
		if not issue.is_empty():
			color = Color("#ffaaa1")
			hint = "%s · %s" % [hero_name, issue]
		elif drop_mode != DropMode.TABLE:
			aimed = true
			color = Color("#ffda79")
			endpoint = _get_seat_ray_anchor(hit)
			if borrowing:
				if hit in [borrow_sword_owner_seat, borrow_sword_target_seat]:
					hint = "Thả để bỏ chọn · %s" % hero_name
				elif borrow_sword_owner_seat > 0:
					hint = "%s Trảm %s" % [generals_data[borrow_sword_owner_seat].name, hero_name]
				else:
					hint = "Mượn gươm của %s" % hero_name
			elif drop_mode == DropMode.MULTIPLE or is_selecting_lien_chau_target:
				hint = "Thả để chọn · %s" % hero_name
			elif drop_mode == DropMode.SLASH and _is_da_trach_slash_blocked(hit):
				hint = "%s · Dạ Trạch" % hero_name
			else:
				var action: String = "Trảm" if drop_mode == DropMode.SLASH else card_ui.card_name
				hint = "%s → %s" % [action, hero_name]
		else:
			hint = "Thả giữa bàn để dùng lá"
	elif _over_open_table(gpos):
		if drop_mode == DropMode.TABLE or drop_mode == DropMode.MULTIPLE:
			hint = card_play_btn.text if card_play_btn.disabled else "Thả · %s" % card_play_btn.text
			if not card_play_btn.disabled:
				color = Color("#ffda79")
		else:
			hint = "Chọn chân dung mục tiêu"
	var inverse := get_global_transform().affine_inverse()
	drag_aim_line.points = PackedVector2Array([inverse * origin, inverse * endpoint])
	if aimed and origin.distance_to(endpoint) > 20.0:
		var tip := inverse * endpoint
		var back := tip.direction_to(inverse * origin) * 12.0
		drag_aim_line.add_point(tip + back.rotated(0.45))
		drag_aim_line.add_point(tip)
		drag_aim_line.add_point(tip + back.rotated(-0.45))
		drag_aim_line.add_point(tip)
	drag_aim_line.default_color = color
	(drag_aim_line.get_node("Outline") as Line2D).points = drag_aim_line.points
	drag_drop_hint_lbl.add_theme_color_override("font_color", color)
	drag_drop_hint_lbl.text = hint
	drag_drop_hint_lbl.reset_size()
	var dock_center: Vector2 = $TableTop/CardDescBar.get_global_rect().get_center()
	drag_drop_hint_lbl.position = inverse * dock_center - drag_drop_hint_lbl.size * 0.5

func _on_hand_card_drag_released(card_ui: Control, gpos: Vector2) -> void:
	if drag_active_card != card_ui:
		return
	var can_drop := _can_keep_drag()
	_end_drag_aim()
	if not can_drop:
		return
	var hit := _seat_at_global_pos(gpos)
	if hit > 0:
		var issue := _drag_target_issue(hit)
		if not issue.is_empty():
			_reject_scroll_target(issue)
			return
		if drop_mode == DropMode.TABLE:
			return
		if drop_mode == DropMode.MULTIPLE or is_selecting_lien_chau_target:
			_on_general_avatar_clicked(hit)
			return
		if selected_target_seat != hit:
			_on_general_avatar_clicked(hit)
		if selected_target_seat != hit:
			return
	elif not _over_open_table(gpos) or drop_mode not in [DropMode.TABLE, DropMode.MULTIPLE]:
		return
	if selected_card_ui == card_ui and card_play_btn.is_visible_in_tree() and not card_play_btn.disabled:
		_on_card_play_btn_clicked()

func _on_hand_card_hold_inspect(card_ui: Control, active: bool) -> void:
	if not active:
		if card_inspect_overlay and is_instance_valid(card_inspect_overlay):
			card_inspect_overlay.visible = false
		return
	if not is_instance_valid(card_ui) or dodge_modal.visible or rescue_modal.visible:
		return
	var info := _get_card_info_from_ui(card_ui)
	if not card_inspect_overlay or not is_instance_valid(card_inspect_overlay):
		card_inspect_overlay = Control.new()
		card_inspect_overlay.set_anchors_preset(PRESET_FULL_RECT)
		card_inspect_overlay.z_as_relative = false
		card_inspect_overlay.z_index = 450
		card_inspect_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(card_inspect_overlay)
	for c in card_inspect_overlay.get_children():
		c.queue_free()
	var center := CenterContainer.new()
	center.set_anchors_preset(PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	card_inspect_overlay.add_child(center)
	var box := PanelContainer.new()
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var bs := StyleBoxFlat.new()
	bs.bg_color = Color(0.04, 0.06, 0.12, 0.96)
	bs.border_color = Color(1.0, 0.85, 0.35, 0.95)
	bs.set_border_width_all(2)
	bs.set_corner_radius_all(14)
	bs.content_margin_left = 18
	bs.content_margin_right = 18
	bs.content_margin_top = 16
	bs.content_margin_bottom = 16
	bs.shadow_color = Color(0, 0, 0, 0.78)
	bs.shadow_size = 24
	box.add_theme_stylebox_override("panel", bs)
	center.add_child(box)
	var hbox := HBoxContainer.new()
	hbox.add_theme_constant_override("separation", 18)
	box.add_child(hbox)
	var card_holder := Control.new()
	card_holder.custom_minimum_size = Vector2(200, 286)
	card_holder.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hbox.add_child(card_holder)
	var preview := CardUIScene.instantiate()
	_make_card_display_only(preview)
	preview.scale = Vector2(1.7, 1.7)
	card_holder.add_child(preview)
	preview.setup_card_data(str(info.get("id", "")), str(info.get("name", "Bài")), info.get("rank", 0), str(info.get("suit", "Spade")), int(info.get("cat", 0)), str(info.get("desc", "")), int(info.get("subType", -1)), true)
	var txt_col := VBoxContainer.new()
	txt_col.custom_minimum_size = Vector2(260, 0)
	txt_col.alignment = BoxContainer.ALIGNMENT_CENTER
	txt_col.add_theme_constant_override("separation", 8)
	hbox.add_child(txt_col)
	var t_lbl := Label.new()
	t_lbl.text = str(info.get("name", "Lá bài")).to_upper()
	t_lbl.add_theme_font_size_override("font_size", 18)
	t_lbl.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45, 1.0))
	txt_col.add_child(t_lbl)
	var d_lbl := Label.new()
	d_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	d_lbl.text = str(info.get("desc", ""))
	d_lbl.add_theme_font_size_override("font_size", 13)
	d_lbl.add_theme_color_override("font_color", Color(0.92, 0.95, 1.0, 1.0))
	txt_col.add_child(d_lbl)
	card_inspect_overlay.visible = true

func _on_player_hand_card_clicked(card_node: Control, c_info: Dictionary) -> void:
	if not pending_target_scroll.is_empty():
		card_node.set_selected(card_node == selected_card_ui)
		return
	# Giai đoạn bỏ bài thừa: Chọn / Bỏ chọn nhiều lá cùng một lúc (Multi-select)
	if is_discard_phase:
		if discard_submission_pending:
			card_node.set_selected(selected_discard_nodes.has(card_node))
			return
		if card_node.has_meta("hung_suc_equipped_preview") or card_node.has_meta("trao_bao_equipped_preview") or card_node.has_meta("tau_vi_equipped_preview") or card_node.has_meta("song_cung_equipped_preview") or card_node.has_meta("tran_thu_equipped_preview"):
			card_node.set_selected(false)
			return
		if selected_discard_nodes.has(card_node):
			selected_discard_nodes.erase(card_node)
		elif selected_discard_nodes.size() < cards_to_discard_count:
			selected_discard_nodes.append(card_node)
		else:
			card_node.set_selected(false)
			desc_text.text = "Đã chọn đủ. Chạm lại một lá đang sáng để đổi."
			return
		card_node.set_selected(selected_discard_nodes.has(card_node))
		AudioManager.play_card_select()
		_update_action_btn()
		return
	if generals_data.has(my_seat) and bool(generals_data[my_seat].get("che_no_active", false)) and _get_card_color(str(c_info.get("suit", ""))) != "BLACK" and not is_discard_phase:
		desc_text.text = "⚠️ [CHẾ NỎ] Đang kích hoạt: Các lá không phải màu Đen bị tối. Tắt Chế Nỏ để sử dụng lá này."
		return
	if is_waiting_song_cung:
		_handle_song_cung_card_selection(card_node)
		return
	if is_targeting_tau_vi:
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		if selected_card_ui == card_node:
			selected_card_ui = null
		else:
			selected_card_ui = card_node
			card_node.set_selected(true)
		_update_action_btn()
		return
	if is_waiting_thuy_trieu_rut_give:
		_select_dodge_card(card_node)
		return
	if is_waiting_rescue:
		_handle_rescue_hand_card_selection(card_node, c_info)
		return
	if is_waiting_dodge:
		_handle_dodge_hand_card_selection(card_node, c_info)
		return
	if is_network_mode and current_server_phase not in ["PLAY", "AWAIT_HUYNH_TRUONG", "AWAIT_DA_TRACH_DISCARD", "AWAIT_VAN_SACH", "AWAIT_THU_PHAP_DISCARD", "AWAIT_NGHICH_Y", "AWAIT_NHIEP_CHINH", "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "AWAIT_THAN_CHINH_LE_HOAN", "AWAIT_TARGET_CARD"] and not is_discard_phase:
		card_play_btn.visible = false
		_clear_normal_hand_selection()
		return
	if not is_player_turn and not is_discard_phase:
		if current_server_phase not in ["AWAIT_DA_TRACH_DISCARD", "AWAIT_VAN_SACH", "AWAIT_THU_PHAP_DISCARD", "AWAIT_NGHICH_Y", "AWAIT_NHIEP_CHINH", "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "AWAIT_THAN_CHINH_LE_HOAN", "AWAIT_TARGET_CARD"] or current_waiting_seat != my_seat:
			return
	if current_server_phase in ["AWAIT_NHIEP_CHINH", "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "AWAIT_THAN_CHINH_LE_HOAN"] and current_waiting_seat == my_seat:
		if selected_card_ui and is_instance_valid(selected_card_ui) and selected_card_ui != card_node:
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		card_play_btn.visible = true
		if current_server_phase == "AWAIT_NHIEP_CHINH":
			if selected_target_seat > 0 and generals_data.has(selected_target_seat):
				card_play_btn.text = "👑 ĐẤU ĐIỂM → %s" % generals_data[selected_target_seat]["name"].to_upper()
				card_play_btn.disabled = false
			else:
				card_play_btn.text = "👑 CHỌN ĐỐI THỦ ĐẤU ĐIỂM"
				card_play_btn.disabled = true
		elif current_server_phase == "AWAIT_NHIEP_CHINH_DUEL_OPPONENT":
			card_play_btn.text = "👑 RA LÁ ĐẤU ĐIỂM: [%s]" % str(c_info.get("name", "Bài")).to_upper()
			card_play_btn.disabled = false
		elif current_server_phase == "AWAIT_THAN_CHINH_LE_HOAN":
			card_play_btn.text = "⚔️ GIAO LÁ [%s]" % str(c_info.get("name", "Bài")).to_upper()
			card_play_btn.disabled = false
		return
	if current_server_phase == "AWAIT_DA_TRACH_DISCARD" and current_waiting_seat == my_seat:
		if selected_card_ui and is_instance_valid(selected_card_ui) and selected_card_ui != card_node:
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		_update_action_btn()
		return
	if current_server_phase == "AWAIT_VAN_SACH" and current_waiting_seat == my_seat:
		if selected_card_ui == card_node:
			selected_card_ui.set_selected(false)
			selected_card_ui = null
			_update_action_btn()
			return
		if selected_card_ui and is_instance_valid(selected_card_ui) and selected_card_ui != card_node:
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		_update_action_btn()
		return
	if current_server_phase == "AWAIT_THU_PHAP_DISCARD" and current_waiting_seat == my_seat:
		if selected_card_ui == card_node:
			selected_card_ui.set_selected(false)
			selected_card_ui = null
			_update_action_btn()
			return
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		_update_action_btn()
		return
	if is_targeting_dan_cau:
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		_update_action_btn()
		return
	if is_targeting_thuy_chien:
		var suit = str(c_info.get("suit", ""))
		if _get_card_color(suit) not in ["WHITE", "YELLOW"]:
			desc_text.text = "⚠️ Thủy Chiến chỉ dùng lá bài Trắng hoặc bài Vàng."
			return
		if selected_card_ui and is_instance_valid(selected_card_ui): selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		_update_action_btn()
		return
	if is_targeting_coc_ngam:
		var suit = str(c_info.get("suit", ""))
		if _get_card_color(suit) != "BLACK":
			desc_text.text = "⚠️ Cọc Ngầm chỉ dùng lá bài Đen."
			return
		if selected_card_ui and is_instance_valid(selected_card_ui): selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		_update_action_btn()
		return
	if is_targeting_nghich_y:
		if selected_card_ui and is_instance_valid(selected_card_ui): selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		selected_nghich_y_card_id = str(c_info.get("id", ""))
		card_node.set_selected(true)
		_update_action_btn()
		return
	if is_targeting_thien_cam:
		if int(c_info.get("cat", c_info.get("category", -1))) != 3:
			desc_text.text = "⚠️ [THIÊN CẢM] chỉ chọn Cẩm Nang Trì Hoãn."
			return
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		_update_action_btn()
		return
	if is_targeting_phu_tran:
		if not _is_weapon_card_item(c_info, card_node):
			desc_text.text = "⚠️ [PHÙ TRẤN] chỉ chọn lá Vũ Khí."
			return
		if selected_card_ui == card_node:
			selected_card_ui.set_selected(false)
			selected_card_ui = null
			desc_text.text = "🏹 [PHÙ TRẤN] Chọn 1 lá Vũ Khí trên tay hoặc đang mang để đổi thành lá mới."
			_update_action_btn()
			return
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		AudioManager.play_card_select()
		_update_action_btn()
		return
	if is_targeting_co_bien:
		if not _is_black_card(c_info):
			desc_text.text = "⚠️ [CƠ BIẾN] chỉ chọn lá bài Đen."
			return
		if selected_card_ui == card_node:
			selected_card_ui.set_selected(false)
			selected_card_ui = null
			desc_text.text = "🔄 [CƠ BIẾN] Chọn 1 lá bài Đen trên tay hoặc đang mang để đổi thành lá khác."
			_update_action_btn()
			return
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		AudioManager.play_card_select()
		_update_action_btn()
		return
	if is_targeting_trao_bao:
		var is_eq = int(c_info.get("cat", c_info.get("category", -1))) == 1 or card_node.has_meta("trao_bao_equipped_preview") or card_node.has_meta("hung_suc_equipped_preview")
		if not is_eq:
			desc_text.text = "⚠️ [TRAO BÀO] chỉ chọn lá Trang Bị trên tay hoặc đang đeo."
			return
		if selected_card_ui == card_node:
			selected_card_ui.set_selected(false)
			selected_card_ui = null
			desc_text.text = "👑 [TRAO BÀO] Chọn 1 trang bị (trên tay hoặc đang đeo) và 1 người chơi nhận bài."
			_update_action_btn()
			return
		if selected_card_ui and is_instance_valid(selected_card_ui) and selected_card_ui != card_node:
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		AudioManager.play_card_select()
		var c_name = c_info.get("name", "")
		desc_text.text = "👑 [TRAO BÀO] Đã chọn [%s]%s. Chọn 1 người chơi nhận bài." % [c_name, " (Đang mang)" if card_node.has_meta("trao_bao_equipped_preview") else ""]
		_update_action_btn()
		return
	if is_targeting_nhiep_chinh_y_lan:
		if card_node.has_meta("trao_bao_equipped_preview") or card_node.has_meta("hung_suc_equipped_preview"):
			desc_text.text = "⚠️ [NHIẾP CHÍNH] của Ỷ Lan chỉ tặng lá bài trên tay."
			return
		if selected_card_ui == card_node:
			selected_card_ui.set_selected(false)
			selected_card_ui = null
		else:
			if selected_card_ui and is_instance_valid(selected_card_ui):
				selected_card_ui.set_selected(false)
			selected_card_ui = card_node
			card_node.set_selected(true)
		AudioManager.play_card_select()
		desc_text.text = "👑 [NHIẾP CHÍNH] Đã chọn [%s]. Chọn 1 người chơi nhận bài." % str(c_info.get("name", "Bài")) if selected_card_ui else "👑 [NHIẾP CHÍNH] Chọn 1 lá bài trên tay và 1 người chơi để tặng."
		_update_action_btn()
		return
	if is_targeting_dinh_trieu:
		var is_scroll = int(c_info.get("cat", c_info.get("category", -1))) in [2, 3] or _is_scroll_card_name(str(c_info.get("name", "")))
		if not is_scroll:
			desc_text.text = "⚠️ [ĐỊNH TRIỀU] chỉ chọn lá Bài Cẩm Nang trên tay."
			return
		if selected_card_ui == card_node:
			selected_card_ui.set_selected(false)
			selected_card_ui = null
			desc_text.text = "📜 [ĐỊNH TRIỀU] Chọn 1 lá Bài Cẩm Nang trên tay và 1 người chơi để trao bài."
			_update_action_btn()
			return
		if selected_card_ui and is_instance_valid(selected_card_ui) and selected_card_ui != card_node:
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		AudioManager.play_card_select()
		var c_name_dt = c_info.get("name", "")
		desc_text.text = "📜 [ĐỊNH TRIỀU] Đã chọn [%s]. Chọn 1 người chơi nhận bài." % c_name_dt
		_update_action_btn()
		return
	if is_targeting_chuyen_che:
		if card_node.has_meta("trao_bao_equipped_preview") or card_node.has_meta("hung_suc_equipped_preview"):
			desc_text.text = "⚠️ [CHUYÊN CHẾ] chỉ bỏ lá bài trên tay."
			return
		if selected_card_ui == card_node:
			selected_card_ui.set_selected(false)
			selected_card_ui = null
		else:
			if selected_card_ui and is_instance_valid(selected_card_ui):
				selected_card_ui.set_selected(false)
			selected_card_ui = card_node
			card_node.set_selected(true)
		AudioManager.play_card_select()
		desc_text.text = "⚔️ [CHUYÊN CHẾ] Đã chọn [%s]. Chọn 1 người chơi có trang bị." % str(c_info.get("name", "Bài")) if selected_card_ui else "⚔️ [CHUYÊN CHẾ] Chọn 1 lá bài trên tay và 1 người chơi có trang bị."
		_update_action_btn()
		return
	if is_targeting_binh_san:
		if int(c_info.get("cat", c_info.get("category", -1))) != 1 and not card_node.has_meta("hung_suc_equipped_preview"):
			desc_text.text = "⚠️ [BÌNH SẠN] chỉ bỏ được lá trang bị."
			return
		if selected_card_ui and is_instance_valid(selected_card_ui) and selected_card_ui != card_node:
			selected_card_ui.set_selected(false)
		selected_card_ui = card_node
		card_node.set_selected(true)
		_update_action_btn()
		return
	if is_targeting_tay_phu:
		if card_node.has_meta("hung_suc_equipped_preview"):
			desc_text.text = "⚠️ [TÂY PHU] chỉ chọn lá đang có trên tay."
			return
		if card_node in selected_two_card_skill_nodes:
			selected_two_card_skill_nodes.erase(card_node)
			card_node.set_selected(false)
		elif selected_two_card_skill_nodes.size() < 2:
			selected_two_card_skill_nodes.append(card_node)
			card_node.set_selected(true)
		else:
			desc_text.text = "⚠️ [TÂY PHU] chỉ chọn đúng 2 lá."
		_update_action_btn()
		return
	if is_targeting_van_an or is_targeting_cai_cach:
		if card_node in selected_two_card_skill_nodes:
			selected_two_card_skill_nodes.erase(card_node)
			card_node.set_selected(false)
		elif selected_two_card_skill_nodes.size() < 2:
			selected_two_card_skill_nodes.append(card_node)
			card_node.set_selected(true)
		else:
			card_node.set_selected(false)
			desc_text.text = "⚠️ Kỹ năng này chỉ chọn đúng 2 lá."
			return
		_update_action_btn()
		return
	if lien_chau_target_seat > 0:
		if card_node == selected_card_ui:
			desc_text.text = "🏹 Liên Châu cần chọn 1 lá khác để bỏ."
			return
		if lien_chau_cost_card and is_instance_valid(lien_chau_cost_card):
			lien_chau_cost_card.set_selected(false)
		lien_chau_cost_card = card_node
		card_node.set_selected(true)
		desc_text.text = "🏹 Đã chọn lá phí Liên Châu. Nhấn nút để Trảm 2 mục tiêu."
		_update_action_btn()
		return


	if selected_card_ui == card_node:
		# Deselect
		if card_node.card_name in CARD_REMOVAL_SCROLLS:
			_clear_single_target()
		_clear_borrow_sword_targets()
		_clear_lien_chau_selection()
		selected_card_ui = null
		if not selected_chain_seats.is_empty():
			selected_chain_seats.clear()
			_update_chain_target_highlights()
		desc_text.text = ""
		_update_action_btn()
		return

	# Select new card
	if is_instance_valid(selected_card_ui) and selected_card_ui.card_name in CARD_REMOVAL_SCROLLS:
		_clear_single_target()
	_clear_borrow_sword_targets()
	_clear_lien_chau_selection()
	# Bảo vật giữ trạng thái kích hoạt khi người chơi chọn mục tiêu hoặc lá bài.
	for other_card in hand_container.get_children():
		if other_card != card_node and other_card.has_method("set_selected"):
			other_card.set_selected(false)

	selected_card_ui = card_node
	selected_card_ui.set_selected(true)
	AudioManager.play_card_select()

	var c_name = c_info.get("name", "")
	var c_desc = _get_card_description_for_display(card_node, c_info)
	var suit = c_info.get("suit", "")
	var rank = _normalize_card_rank_value(c_info.get("rank", 0))

	if c_name == "Xích Tâm Tỏa":
		selected_chain_seats.clear()
		_update_chain_target_highlights()
	else:
		if not selected_chain_seats.is_empty():
			selected_chain_seats.clear()
			_update_chain_target_highlights()
	if c_name == BORROW_SWORD or c_name in CARD_REMOVAL_SCROLLS:
		_clear_single_target()

	var s_name = _get_suit_name(suit)
	var r_str = _format_rank(rank)
	var card_color_tag = "%s %s" % [r_str, s_name] if not s_name.is_empty() else r_str
	desc_text.text = "🎴 [%s] %s: %s" % [card_color_tag, c_name, c_desc]
	desc_text.get_parent().scroll_vertical = 0

	_update_action_btn()

func _handle_dodge_hand_card_selection(card_node: Control, _c_info: Dictionary) -> void:
	if not is_waiting_dodge:
		return
	if is_waiting_oai_nhuoc:
		_handle_oai_nhuoc_card_selection(card_node)
		return
	var is_valid = _is_card_valid_for_reaction(
		card_node,
		current_reaction_required_type,
		dodge_attacker_seat if is_current_reaction_slash else 0,
		current_reaction_allow_dodge_as_slash,
		is_current_reaction_slash
	)
	if is_valid:
		_select_dodge_card(card_node)
	else:
		if card_node.has_method("set_selected"):
			card_node.set_selected(false)
		var info = _get_card_info_from_ui(card_node)
		var c_name = info.get("name", "Lá bài")
		var atk = generals_data.get(dodge_attacker_seat, {}) if is_current_reaction_slash else {}
		var slash_suit = atk.get("last_slash_suit", "") if is_current_reaction_slash else ""
		var card_suit = info.get("suit", "")
		var card_rank = int(info.get("rank", 0))
		var is_tho_binh_active = false
		if is_current_reaction_slash and dodge_attacker_seat > 0:
			if is_network_mode:
				var last_state_dict = NetworkClient.last_state if NetworkClient else {}
				var active_c = last_state_dict.get("activeCard", {}) if last_state_dict is Dictionary else {}
				if active_c is Dictionary and bool(active_c.get("thoBinhActive", false)):
					is_tho_binh_active = true
			if not is_tho_binh_active and (_hero_has_skill(atk, "tho_binh") or atk.get("hero_id", -1) == 44):
				if _calculate_distance(dodge_attacker_seat, my_seat) <= 2:
					is_tho_binh_active = true

		if is_current_reaction_slash and is_tho_binh_active and card_rank >= 1 and card_rank <= 5:
			desc_text.text = "❌ Do kỹ năng [Thổ Binh] của Tông Đản (Cự ly ≤ 2), không thể dùng lá Đỡ từ 1 đến 5!"
		elif is_current_reaction_slash and _has_equipped_weapon_name(atk, "Súng Thần Công Hồ Triều") and card_rank < 5:
			desc_text.text = "❌ Súng Thần Công chỉ cho phép dùng lá Đỡ từ 5 trở lên!"
		else:
			var required_label = _get_reaction_required_label(current_reaction_required_type)
			desc_text.text = "❌ Lá [%s] không thể dùng cho phản ứng này! Hãy chạm lá [%s] hợp lệ trên tay." % [c_name, required_label]
		AudioManager.play_skill()

func _handle_rescue_hand_card_selection(card_node: Control, _c_info: Dictionary) -> void:
	if not is_waiting_rescue:
		return
	var info = _get_card_info_from_ui(card_node)
	var c_name = info.get("name", "")
	var is_valid = _is_card_valid_for_reaction(card_node, "Cứu")

	if is_valid:
		if rescue_card_to_use and is_instance_valid(rescue_card_to_use) and rescue_card_to_use != card_node:
			if rescue_card_to_use.has_method("set_selected"):
				rescue_card_to_use.set_selected(false)
		rescue_card_to_use = card_node
		if card_node.has_method("set_selected"):
			card_node.set_selected(true)
		AudioManager.play_card_select()
		var suit_sym = _get_suit_icon(info.get("suit", ""))
		var rank_str = _format_rank(info.get("rank", 0))
		var is_tl_rescue = (c_name != "Bánh Chưng" and c_name != "Hủ Rượu" and _hero_has_skill(generals_data.get(my_seat, {}), "trac_lac") and _is_black_card(info))
		if is_tl_rescue:
			rescue_confirm_btn.text = "🍶 TỰ CỨU (TRÁC LẠC) [%s %s]" % [suit_sym, c_name.to_upper()]
		else:
			rescue_confirm_btn.text = "🍲 DÙNG [%s %s %s]" % [suit_sym, rank_str, c_name.to_upper()]
		rescue_confirm_btn.disabled = false
		var req_msg = _get_rescue_requirement_text(rescue_victim_seat)
		rescue_desc_lbl.text = "%s\n👉 Đã chọn lá [%s %s %s]. Bấm nút CỨU để xác nhận!" % [req_msg, suit_sym, rank_str, c_name]
		desc_text.text = "🍲 Đã chọn lá [%s %s %s]. Bấm nút CỨU để xác nhận!" % [suit_sym, rank_str, c_name]
	else:
		if card_node.has_method("set_selected"):
			card_node.set_selected(false)
		var req_label = "Bánh Chưng hoặc Hủ Rượu" if rescue_victim_seat == my_seat else "Bánh Chưng"
		desc_text.text = "❌ Lá [%s] không thể dùng để cứu! Hãy chọn lá [%s] trên tay." % [c_name, req_label]
		AudioManager.play_skill()

func _on_general_avatar_clicked(seat_num: int) -> void:
	if is_game_over or not pending_target_scroll.is_empty():
		return

	var g = generals_data.get(seat_num, null)
	if not g or not g["is_alive"]:
		return
	if current_server_phase == "AWAIT_NAM_QUOC_SON_HA" and current_waiting_seat == my_seat:
		var target_idx = selected_nam_quoc_targets.find(seat_num)
		if target_idx >= 0:
			selected_nam_quoc_targets.remove_at(target_idx)
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].set_target_highlight(false)
		else:
			selected_nam_quoc_targets.append(seat_num)
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].set_target_highlight(true)
		AudioManager.play_card_select()
		if selected_nam_quoc_targets.size() > 0:
			card_play_btn.text = "⚔️ TĂNG TẦM: %d TƯỚNG (+1 TẦM)" % selected_nam_quoc_targets.size()
		else:
			card_play_btn.text = "📜 TĂNG TẦM: TẤT CẢ ĐỒNG MINH (+1 TẦM)"
		card_play_btn.visible = true
		card_play_btn.disabled = false
		return
	if is_targeting_nghich_y:
		var nghich_active_card = NetworkClient.last_state.get("activeCard", {}) if NetworkClient and NetworkClient.last_state is Dictionary else {}
		var nghich_caster_seat = int(nghich_active_card.get("casterSeat", 0)) if nghich_active_card is Dictionary else 0
		if seat_num == my_seat or seat_num == nghich_caster_seat or _calculate_distance(my_seat, seat_num) > _get_attack_range(my_seat):
			desc_text.text = "⚠️ [NGHỊCH Ý] phải chọn người khác (không phải người ra Trảm) trong Tầm đánh."
			return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		_update_action_btn()
		return
	if current_server_phase == "AWAIT_VAN_SACH" and current_waiting_seat == my_seat:
		if seat_num == my_seat:
			desc_text.text = "⚠️ Hãy chọn một người chơi khác."
			return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		_update_action_btn()
		return
	if current_server_phase == "AWAIT_NHIEP_CHINH_HEAL" and current_waiting_seat == my_seat:
		var tgt_hp = int(g.get("hp", 0))
		var tgt_max = int(g.get("max_hp", 3))
		if tgt_hp >= tgt_max:
			desc_text.text = "⚠️ %s đang đầy máu (%d/%d), không thể hồi máu!" % [g["name"], tgt_hp, tgt_max]
			return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		card_play_btn.visible = true
		card_play_btn.disabled = false
		card_play_btn.text = "👑 HỒI 1 MÁU → %s" % g["name"].to_upper()
		return
	if is_targeting_chinh_thong or is_targeting_khoan_hoa or current_server_phase in ["AWAIT_AN_DAN_DUEL", "AWAIT_XUNG_VUONG_TARGET", "AWAIT_COT_KINH_TARGET", "AWAIT_THU_PHUC", "AWAIT_PHO_TA", "AWAIT_NHIEP_CHINH"]:
		if seat_num == my_seat:
			desc_text.text = "⚠️ Hãy chọn một người chơi khác."
			return
		if current_server_phase == "AWAIT_THU_PHUC":
			var my_hp = int(generals_data[my_seat].get("hp", 0))
			var tgt_hp = int(g.get("hp", 0))
			if tgt_hp < my_hp:
				desc_text.text = "⚠️ [THU PHỤC] mục tiêu phải có số Máu (%d) không ít hơn bạn (%d)!" % [tgt_hp, my_hp]
				return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		card_play_btn.visible = true
		card_play_btn.disabled = false
		if is_targeting_chinh_thong:
			card_play_btn.text = "📜 DÙNG CHÍNH THỐNG"
		elif is_targeting_khoan_hoa:
			card_play_btn.text = "🤝 CÙNG RÚT BÀI"
		elif current_server_phase == "AWAIT_AN_DAN_DUEL":
			card_play_btn.text = "🏘️ CHỌN MỤC TIÊU HUYẾT CHIẾN"
		elif current_server_phase == "AWAIT_COT_KINH_TARGET":
			card_play_btn.text = "🏛️ ÉP %s BỎ 1 LÁ" % g["name"].to_upper()
			desc_text.text = "🏛️ [Cột Kinh]: Đã chọn %s. Nhấn [Ép %s Bỏ 1 Lá] để bắt người này bỏ 1 lá bài trên tay." % [g["name"], g["name"].to_upper()]
		elif current_server_phase == "AWAIT_THU_PHUC":
			card_play_btn.text = "👑 THU PHỤC → %s" % g["name"].to_upper()
		elif current_server_phase == "AWAIT_PHO_TA":
			card_play_btn.text = "📜 PHÒ TÁ → %s" % g["name"].to_upper()
		elif current_server_phase == "AWAIT_NHIEP_CHINH":
			card_play_btn.text = "👑 ĐẤU ĐIỂM → %s" % g["name"].to_upper()
		else:
			card_play_btn.text = "👑 YÊU CẦU BỎ BÀI"
		return

	if is_targeting_trieu_dang:
		if seat_num == my_seat:
			desc_text.text = "⚠️ [TRIỀU DÂNG] phải chọn một người khác."
			AudioManager.play_skill()
			return
		var has_equipment = not str(g.get("equipped_weapon", "")).is_empty() or not str(g.get("equipped_armor", "")).is_empty() or not str(g.get("equipped_def_horse", "")).is_empty() or not str(g.get("equipped_off_horse", "")).is_empty() or not str(g.get("equipped_treasure", "")).is_empty()
		if not has_equipment:
			desc_text.text = "⚠️ %s không có trang bị để [TRIỀU DÂNG] hủy." % g["name"]
			AudioManager.play_skill()
			return
		if selected_target_seat > 0 and selected_target_seat != seat_num and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		card_play_btn.text = "🌊 HỦY TRANG BỊ CỦA %s" % g["name"].to_upper()
		card_play_btn.disabled = false
		card_play_btn.visible = true
		desc_text.text = "🌊 [TRIỀU DÂNG] Chọn 1 trang bị của %s để hủy." % g["name"]
		AudioManager.play_card_select()
		return

	if is_targeting_chuyen_che:
		if seat_num == my_seat:
			desc_text.text = "⚠️ [CHUYÊN CHẾ] phải chọn một người khác."
			AudioManager.play_skill()
			return
		if not g.get("is_alive", false):
			desc_text.text = "⚠️ Không thể chọn người chơi đã tử trận."
			AudioManager.play_skill()
			return
		var has_equipment = not str(g.get("equipped_weapon", "")).is_empty() or not str(g.get("equipped_armor", "")).is_empty() or not str(g.get("equipped_def_horse", "")).is_empty() or not str(g.get("equipped_off_horse", "")).is_empty() or not str(g.get("equipped_treasure", "")).is_empty() or (g.get("equipment_cards", []) is Array and g.get("equipment_cards", []).size() > 0)
		if not has_equipment:
			desc_text.text = "⚠️ %s không có trang bị nào để hủy." % g.get("name", "Người chơi")
			AudioManager.play_skill()
			return
		if selected_target_seat > 0 and selected_target_seat != seat_num and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		AudioManager.play_card_select()
		_update_action_btn()
		return

	if is_targeting_dan_cau:
		if seat_num == my_seat:
			desc_text.text = "⚠️ Dẫn Cầu phải chọn người khác."
			return
		if selected_target_seat <= 0:
			selected_target_seat = seat_num
			g["avatar_node"].set_target_highlight(true)
			desc_text.text = "🌉 Đã chọn người bị ép. Chọn tiếp mục tiêu Trảm."
		else:
			if seat_num == selected_target_seat:
				g["avatar_node"].set_target_highlight(false)
				if dan_cau_forced_target_seat > 0 and generals_data.has(dan_cau_forced_target_seat):
					generals_data[dan_cau_forced_target_seat]["avatar_node"].set_target_highlight(false)
				dan_cau_forced_target_seat = -1
				selected_target_seat = -1
				desc_text.text = "🌉 Đã hủy người bị ép. Chọn lại mục tiêu."
				_update_action_btn()
				return
			if seat_num == dan_cau_forced_target_seat:
				g["avatar_node"].set_target_highlight(false)
				dan_cau_forced_target_seat = -1
				desc_text.text = "🌉 Đã hủy mục tiêu Trảm. Chọn lại mục tiêu."
				_update_action_btn()
				return
			if dan_cau_forced_target_seat > 0 and generals_data.has(dan_cau_forced_target_seat):
				generals_data[dan_cau_forced_target_seat]["avatar_node"].set_target_highlight(false)
			dan_cau_forced_target_seat = seat_num
			g["avatar_node"].set_target_highlight(true)
			desc_text.text = "🌉 Đã chọn mục tiêu Trảm."
		_update_action_btn()
		return

	if is_targeting_thuy_chien:
		if seat_num == my_seat:
			desc_text.text = "⚠️ Thủy Chiến phải chọn người khác."
			return
		if _hero_has_skill(g, "thuy_chien"):
			desc_text.text = "⚠️ %s có kỹ năng [Thủy Chiến], không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng!" % g["name"]
			return
		if g.get("hp", 0) <= 1 and _hero_has_skill(g, "thien_cam"):
			desc_text.text = "⚠️ %s có [Thiên Cảm] (Máu ≤ 1), miễn nhiễm Cẩm Nang Trì Hoãn!" % g["name"]
			return
		if g.get("has_bai_coc", false):
			desc_text.text = "⚠️ %s đã có Bãi Cọc Bạch Đằng!" % g["name"]
			return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		_update_action_btn()
		return

	if is_targeting_coc_ngam:
		if seat_num == my_seat:
			desc_text.text = "⚠️ Không thể nhắm đòn Trảm Thủy vào chính mình."
			return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		desc_text.text = "🪵 Đã chọn mục tiêu %s cho Trảm Thủy [Cọc Ngầm]." % g["name"]
		_update_action_btn()
		return

	if is_targeting_bat_na or is_targeting_hung_suc or is_targeting_van_an or is_targeting_binh_san or is_targeting_tay_phu or is_targeting_dinh_quoc or is_targeting_trao_bao or is_targeting_nhiep_chinh_y_lan or is_targeting_dinh_trieu or huynh_truong_pending:
		if seat_num == my_seat:
			desc_text.text = "⚠️ Kỹ năng này phải chọn một người khác."
			return
		if is_targeting_hung_suc and _calculate_distance(my_seat, seat_num) > 1:
			desc_text.text = "⚠️ [HÙNG SỨC] mục tiêu phải ở trong Tầm 1."
			return
		if is_targeting_nhiep_chinh_y_lan:
			if selected_card_ui == null or not is_instance_valid(selected_card_ui):
				desc_text.text = "⚠️ [NHIẾP CHÍNH] của Ỷ Lan cần chọn 1 lá bài trên tay trước."
				return
			if selected_target_seat > 0 and selected_target_seat != seat_num and generals_data.has(selected_target_seat):
				generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
			selected_target_seat = seat_num
			g["avatar_node"].set_target_highlight(true)
			card_play_btn.text = "👑 TẶNG BÀI CHO %s" % g["name"].to_upper()
			card_play_btn.disabled = false
			card_play_btn.visible = true
			desc_text.text = "👑 [NHIẾP CHÍNH] Tặng lá đã chọn cho %s." % g["name"]
			_update_action_btn()
			return
		if is_targeting_van_an and selected_two_card_skill_nodes.size() != 2:
			desc_text.text = "⚠️ [VẠN AN] cần chọn đúng 2 lá bài trước."
			return
		if is_targeting_van_an and _hero_has_skill(g, "thuy_chien"):
			desc_text.text = "⚠️ %s có kỹ năng [Thủy Chiến], không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng!" % g["name"]
			return
		if is_targeting_van_an and g.get("hp", 0) <= 1 and _hero_has_skill(g, "thien_cam"):
			desc_text.text = "⚠️ %s có [Thiên Cảm] (Máu ≤ 1), miễn nhiễm Cẩm Nang Trì Hoãn!" % g["name"]
			return
		if is_targeting_van_an and g.get("has_bai_coc", false):
			desc_text.text = "⚠️ %s đã có Bãi Cọc Bạch Đằng!" % g["name"]
			return
		if selected_target_seat > 0 and selected_target_seat != seat_num and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		_update_action_btn()
		return

	if uat_khi_pending:
		if seat_num == my_seat or int(g.get("hp", 0)) <= 0 or not g.get("is_alive", false):
			desc_text.text = "⚠️ Chỉ có thể chọn người chơi khác còn sống!"
			return
		_clear_uat_khi_selection()
		uat_khi_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		card_play_btn.text = "💢 CHO %s HỒI 1 MÁU & RÚT 2 LÁ" % g["name"].to_upper()
		card_play_btn.disabled = false
		card_play_btn.visible = true
		desc_text.text = "💢 [UẤT KHÍ] Chọn %s hồi 1 máu và rút 2 lá bài." % g["name"]
		AudioManager.play_card_select()
		return

	if is_targeting_ho_phu_skill:
		if seat_num == my_seat:
			desc_text.text = "⚠️ Hổ Phù phải giao bài cho một tướng khác."
			AudioManager.play_skill()
			return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		AudioManager.play_card_select()
		desc_text.text = "🐯 Đã chọn %s. Chọn 1 lá trên tay để giao, rồi nhấn [GIAO BÀI]." % g["name"]
		_update_action_btn()
		return

	if is_targeting_drum_skill:
		if bool(g.get("diem_trong_used", false)) or ("DiemTrong" in (g.get("used_skills_keys", []) as Array)):
			desc_text.text = "⚠️ [ĐIỂM TRỐNG] chỉ dùng 1 lần mỗi lượt."
			return
		if seat_num == my_seat:
			desc_text.text = "⚠️ Không thể tự dùng Điểm Trống lên chính mình!"
			AudioManager.play_skill()
			return
		if not g["is_alive"]:
			desc_text.text = "⚠️ Mục tiêu đã tử trận!"
			AudioManager.play_skill()
			return
		var h_count = int(g.get("hand_count", 0))
		if h_count <= 0 and g.get("hand_cards", []).is_empty():
			desc_text.text = "⚠️ %s không có bài trên tay để Điểm Trống!" % g["name"]
			AudioManager.play_skill()
			return
		if selected_target_seat == seat_num:
			desc_text.text = "🥁 Đã chọn %s. Bấm [DÙNG TRỐNG ĐỒNG] để kích hoạt." % g["name"]
			return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = seat_num
		g["avatar_node"].set_target_highlight(true)
		AudioManager.play_card_select()
		card_play_btn.text = "🥁 DÙNG TRỐNG ĐỒNG → %s" % g["name"]
		card_play_btn.disabled = false
		card_play_btn.visible = true
		desc_text.text = "🥁 [TRỐNG ĐỒNG]: Đã chọn %s. Nhấn [DÙNG TRỐNG ĐỒNG] để kích hoạt." % g["name"]
		return

	# Handle Xích Tâm Tỏa direct targeting on the battlefield (Unity Battle2v2UI.cs:9808-9828)
	if selected_card_ui and is_instance_valid(selected_card_ui):
		var cur_info = _get_card_info_from_ui(selected_card_ui)
		if cur_info.get("name", "") == "Xích Tâm Tỏa":
			AudioManager.play_card_select()
			var replaced_name := ""
			if seat_num in selected_chain_seats:
				selected_chain_seats.erase(seat_num)
				_add_log("⛓️ Đã bỏ chọn tướng <b>%s</b>." % g["name"])
			else:
				if selected_chain_seats.size() >= 2:
					var replaced_seat: int = selected_chain_seats.pop_front()
					replaced_name = str(generals_data[replaced_seat]["name"])
				selected_chain_seats.append(seat_num)
				_add_log("⛓️ Đã chọn tướng <b>%s</b> (%d/2)." % [g["name"], selected_chain_seats.size()])

			_update_chain_target_highlights()
			_update_action_btn()
			if not replaced_name.is_empty():
				var change := "Đã thay %s bằng %s." % [replaced_name, g["name"]]
				desc_text.text = change + " " + desc_text.text
				_add_log(change)
			return

		if cur_info.get("name", "") == BORROW_SWORD and drop_mode == DropMode.MULTIPLE:
			if seat_num == borrow_sword_owner_seat:
				_clear_borrow_sword_targets()
			elif seat_num == borrow_sword_target_seat:
				borrow_sword_target_seat = -1
			else:
				var issue := _drag_target_issue(seat_num)
				if not issue.is_empty():
					_reject_scroll_target(issue)
					return
				if borrow_sword_owner_seat < 0:
					borrow_sword_owner_seat = seat_num
				else:
					borrow_sword_target_seat = seat_num
			_update_borrow_sword_target_highlights()
			_update_action_btn()
			return

	# Don't target self for attack or invalid scroll target
	if selected_card_ui:
		var c_info = _get_card_info_from_ui(selected_card_ui)
		var c_name = c_info.get("name", "")
		if drop_mode == DropMode.TARGET and c_name in CARD_REMOVAL_SCROLLS:
			var issue := _removal_target_issue(c_name, seat_num)
			if not issue.is_empty() or seat_num == selected_target_seat:
				_reject_scroll_target(issue if not issue.is_empty() else "Chọn một tướng khác.")
				return
		if drop_mode == DropMode.SLASH and not is_selecting_lien_chau_target and lien_chau_target_seat <= 0:
			var issue := _slash_target_issue(c_name, seat_num)
			if not issue.is_empty() or seat_num == selected_target_seat:
				if selected_target_seat > 0 and generals_data.has(selected_target_seat):
					generals_data[selected_target_seat].avatar_node.set_target_highlight(false)
				selected_target_seat = -1
				_update_action_btn()
				desc_text.text = issue if not issue.is_empty() else "Chọn tướng trong tầm Trảm."
				return
		if c_name == "Bãi Cọc Bạch Đằng":
			if seat_num == my_seat:
				desc_text.text = "⚠️ Không thể tự gài Bãi Cọc Bạch Đằng lên chính mình!"
				return
			if _hero_has_skill(g, "thuy_chien"):
				desc_text.text = "⚠️ %s có kỹ năng [Thủy Chiến], không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng!" % g["name"]
				return
			if g.get("hp", 0) <= 1 and _hero_has_skill(g, "thien_cam"):
				desc_text.text = "⚠️ %s có [Thiên Cảm] (Máu ≤ 1), miễn nhiễm Cẩm Nang Trì Hoãn!" % g["name"]
				return
			if g.get("has_bai_coc", false):
				desc_text.text = "⚠️ %s đã có Bãi Cọc Bạch Đằng!" % g["name"]
				return
	if selected_card_ui and selected_target_seat > 0 and seat_num != selected_target_seat:
		var slash_info = _get_card_info_from_ui(selected_card_ui)
		var me = generals_data.get(my_seat, {})
		if is_selecting_lien_chau_target and "Trảm" in str(slash_info.get("name", "")) and _can_use_lien_chau(me) and _has_no_than(me):
			if seat_num == my_seat or not g.get("is_alive", false) or _calculate_distance(my_seat, seat_num) > _get_attack_range(my_seat):
				desc_text.text = "⚠️ Mục tiêu Liên Châu phải còn sống, khác bạn và trong tầm đánh."
				return
			lien_chau_target_seat = seat_num
			g["avatar_node"].set_target_highlight(true)
			desc_text.text = "🏹 Liên Châu: chọn 1 lá khác trên tay để bỏ."
			_update_action_btn()
			return

	# Clear previous target border
	if selected_target_seat > 0 and generals_data.has(selected_target_seat):
		generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)

	selected_target_seat = seat_num
	g["avatar_node"].set_target_highlight(true)
	_update_action_btn()

func _update_chain_target_highlights() -> void:
	for s in range(1, battle_seat_count + 1):
		if generals_data.has(s) and generals_data[s].has("avatar_node") and is_instance_valid(generals_data[s]["avatar_node"]):
			var is_sel = (s in selected_chain_seats)
			generals_data[s]["avatar_node"].set_target_highlight(is_sel)

func _update_borrow_sword_target_highlights() -> void:
	for s in range(1, battle_seat_count + 1):
		if generals_data.has(s) and generals_data[s].has("avatar_node") and is_instance_valid(generals_data[s]["avatar_node"]):
			var is_selected = s == borrow_sword_owner_seat or s == borrow_sword_target_seat
			generals_data[s]["avatar_node"].set_target_highlight(is_selected)

func _clear_borrow_sword_targets() -> void:
	for s in [borrow_sword_owner_seat, borrow_sword_target_seat]:
		if s > 0 and generals_data.has(s) and generals_data[s].has("avatar_node") and is_instance_valid(generals_data[s]["avatar_node"]):
			generals_data[s]["avatar_node"].set_target_highlight(false)
	borrow_sword_owner_seat = -1
	borrow_sword_target_seat = -1

func _get_card_info_from_ui(ui_node: Control) -> Dictionary:
	if not ui_node or not is_instance_valid(ui_node):
		return {}
	var c_name = ui_node.get("card_name")
	var suit = ""
	var rank = 0
	var desc = ""
	var cat = 0
	var id = ""
	if ui_node.get("card_data") and ui_node.card_data != null:
		if c_name == null or c_name == "":
			c_name = ui_node.card_data.card_name
		suit = ui_node.card_data.suit
		rank = ui_node.card_data.rank
		desc = ui_node.card_data.description
		cat = ui_node.card_data.category
		id = ui_node.card_data.id
	return {
		"id": id,
		"name": c_name if c_name != null else "",
		"suit": suit,
		"rank": rank,
		"desc": desc,
		"cat": cat,
		"subType": ui_node.card_data.sub_type if ui_node.get("card_data") and ui_node.card_data != null else -1,
		"is_equipped": ui_node.has_meta("hung_suc_equipped_preview") or ui_node.has_meta("song_cung_equipped_preview") or ui_node.has_meta("trao_bao_equipped_preview") or ui_node.has_meta("tran_thu_equipped_preview") or ui_node.has_meta("tau_vi_equipped_preview"),
		"card_node": ui_node
	}

func _get_card_description_for_display(card_node: Control, c_info: Dictionary) -> String:
	# Use the same card resource as the hover tooltip.
	var card_data = card_node.get("card_data") if card_node and is_instance_valid(card_node) else null
	var card_name := str(c_info.get("name", ""))
	var card_id := str(c_info.get("id", ""))
	var description := ""
	if card_data != null:
		if card_name.is_empty():
			card_name = str(card_data.get("card_name"))
		description = str(card_data.description)
	if description.is_empty() and not str(c_info.get("desc", "")).is_empty():
		description = str(c_info.get("desc"))
	if description.is_empty() and CardDatabase and not card_id.is_empty():
		var database_card = CardDatabase.get_card(card_id)
		if database_card != null and not str(database_card.description).is_empty():
			description = str(database_card.description)
	if description.is_empty() and not card_name.is_empty():
		var database_info = _find_card_dict_by_name(card_name)
		description = str(database_info.get("desc", database_info.get("description", "")))
	return description if not description.is_empty() else card_name

func _is_scroll_card_name(cname: String) -> bool:
	var scrolls = [
		"Mở Kho Cứu Tế", "Mở Yến Tiệc", "Dụng Binh Như Thần", "Diệu Kế Phá Mưu",
		"Vô Trung Sinh Hữu", "Hoán Đổi Càn Khôn", "Đào Tẩu", "Giặc Tới",
		"Mưa Tên Liên Châu", "Huyết Chiến", "Bãi Cọc Bạch Đằng", "Đột Kích Trộm Lương",
		"Vườn Không Nhà Trống", "Cắt Đường Lương", "Trầm Ảo Sa Bẫy", "Thủy Triều Rút",
		"Xích Tâm Tỏa", "Hỏa Công", "Đại Hồng Thủy", "Hịch Tướng Sĩ", "Mượn Kiếm Giết Người"
	]
	return cname in scrolls

func _get_van_sach_last_scroll_name() -> String:
	# 1. State from server pendingVanSach
	var vs_state = latest_server_state if latest_server_state is Dictionary and not latest_server_state.is_empty() else (NetworkClient.last_state if NetworkClient else {})
	if vs_state is Dictionary:
		var p_vs = vs_state.get("pendingVanSach", {})
		if p_vs is Dictionary:
			var ls = p_vs.get("lastScroll", {})
			if ls is Dictionary:
				var c = ls.get("card", {})
				if c is Dictionary and str(c.get("name", "")) != "":
					return str(c.get("name", ""))
	# 2. Locally recorded last played scroll
	if last_played_scroll_card is Dictionary and not last_played_scroll_card.is_empty():
		var cname = str(last_played_scroll_card.get("name", ""))
		if cname != "":
			return cname
	# 3. Last played card info if it is a scroll
	if last_played_card_info is Dictionary and not last_played_card_info.is_empty():
		var cat = int(last_played_card_info.get("cat", -1))
		var cname = str(last_played_card_info.get("name", ""))
		if (cat in [2, 3] or _is_scroll_card_name(cname)) and cname != "":
			return cname
	# 4. Search actionHistory from latest server state
	if vs_state is Dictionary and vs_state.has("actionHistory"):
		var hist = vs_state.get("actionHistory", [])
		if hist is Array:
			for i in range(hist.size() - 1, -1, -1):
				var item = hist[i]
				if item is Dictionary and int(item.get("casterSeat", 0)) == my_seat:
					var card_name = str(item.get("cardName", item.get("name", "")))
					if card_name != "" and _is_scroll_card_name(card_name):
						return card_name
	return ""

func _ensure_action_buttons_bar() -> void:
	if action_btn_box and is_instance_valid(action_btn_box):
		return
	action_btn_box = get_node_or_null("TableTop/ActionButtonsBar") as HBoxContainer
	if not action_btn_box:
		action_btn_box = HBoxContainer.new()
		action_btn_box.name = "ActionButtonsBar"
		action_btn_box.alignment = BoxContainer.ALIGNMENT_END
		action_btn_box.add_theme_constant_override("separation", 12)
		action_btn_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
		action_btn_box.set_anchors_preset(Control.PRESET_TOP_LEFT)
		action_btn_box.offset_left = 478.0
		action_btn_box.offset_right = 1050.0
		action_btn_box.offset_top = 428.0
		action_btn_box.offset_bottom = 472.0
		action_btn_box.custom_minimum_size = Vector2(572, 44)
		$TableTop.add_child(action_btn_box)
	else:
		action_btn_box.alignment = BoxContainer.ALIGNMENT_END
		action_btn_box.add_theme_constant_override("separation", 12)
		action_btn_box.set_anchors_preset(Control.PRESET_TOP_LEFT)
		action_btn_box.offset_left = 478.0
		action_btn_box.offset_right = 1050.0
		action_btn_box.offset_top = 428.0
		action_btn_box.offset_bottom = 472.0
	action_btn_box.z_as_relative = false
	action_btn_box.z_index = 171 # Above flying cards, below reaction panels.
	if card_play_btn and is_instance_valid(card_play_btn) and card_play_btn.get_parent() != action_btn_box:
		card_play_btn.reparent(action_btn_box, false)
	if hich_recast_btn and is_instance_valid(hich_recast_btn) and hich_recast_btn.get_parent() != action_btn_box:
		hich_recast_btn.reparent(action_btn_box, false)
	if end_turn_btn and is_instance_valid(end_turn_btn) and end_turn_btn.get_parent() != action_btn_box:
		end_turn_btn.reparent(action_btn_box, false)

func _setup_action_button_styles() -> void:
	_ensure_action_buttons_bar()
	if not is_instance_valid(card_play_btn) or not is_instance_valid(end_turn_btn) or not is_instance_valid(hich_recast_btn):
		return

	# 1. Nút Xuất bài / Tấn công / Ra đòn (Crimson Vermilion & Gold)
	var play_normal := StyleBoxFlat.new()
	play_normal.bg_color = Color(0.68, 0.16, 0.14, 0.98)
	play_normal.border_width_left = 2
	play_normal.border_width_top = 2
	play_normal.border_width_right = 2
	play_normal.border_width_bottom = 2
	play_normal.border_color = Color(1.0, 0.86, 0.38, 1.0)
	play_normal.corner_radius_top_left = 8
	play_normal.corner_radius_top_right = 8
	play_normal.corner_radius_bottom_right = 8
	play_normal.corner_radius_bottom_left = 8
	play_normal.shadow_color = Color(0.7, 0.15, 0.1, 0.45)
	play_normal.shadow_size = 6
	play_normal.shadow_offset = Vector2(0, 2)
	play_normal.content_margin_left = 18.0
	play_normal.content_margin_right = 18.0
	play_normal.content_margin_top = 4.0
	play_normal.content_margin_bottom = 4.0
	card_play_btn.add_theme_stylebox_override("normal", play_normal)

	var play_hover := play_normal.duplicate() as StyleBoxFlat
	play_hover.bg_color = Color(0.80, 0.22, 0.18, 1.0)
	play_hover.border_color = Color(1.0, 0.94, 0.60, 1.0)
	play_hover.shadow_size = 9
	card_play_btn.add_theme_stylebox_override("hover", play_hover)

	var play_pressed := play_normal.duplicate() as StyleBoxFlat
	play_pressed.bg_color = Color(0.50, 0.10, 0.08, 1.0)
	play_pressed.border_color = Color(0.85, 0.68, 0.25, 1.0)
	card_play_btn.add_theme_stylebox_override("pressed", play_pressed)

	var play_disabled := play_normal.duplicate() as StyleBoxFlat
	play_disabled.bg_color = Color(0.18, 0.16, 0.16, 0.75)
	play_disabled.border_color = Color(0.42, 0.42, 0.42, 0.55)
	play_disabled.shadow_size = 0
	card_play_btn.add_theme_stylebox_override("disabled", play_disabled)

	card_play_btn.add_theme_color_override("font_color", Color(1.0, 0.96, 0.88, 1.0))
	card_play_btn.add_theme_color_override("font_hover_color", Color.WHITE)
	card_play_btn.add_theme_color_override("font_disabled_color", Color("#c6c4bd"))

	# 2. Nút Kết thúc lượt (Obsidian Bronze & Royal Gold)
	var end_normal := StyleBoxFlat.new()
	end_normal.bg_color = Color(0.08, 0.12, 0.19, 0.96)
	end_normal.border_width_left = 2
	end_normal.border_width_top = 2
	end_normal.border_width_right = 2
	end_normal.border_width_bottom = 2
	end_normal.border_color = Color(0.88, 0.72, 0.28, 0.95)
	end_normal.corner_radius_top_left = 8
	end_normal.corner_radius_top_right = 8
	end_normal.corner_radius_bottom_right = 8
	end_normal.corner_radius_bottom_left = 8
	end_normal.shadow_color = Color(0, 0, 0, 0.55)
	end_normal.shadow_size = 5
	end_normal.shadow_offset = Vector2(0, 2)
	end_normal.content_margin_left = 18.0
	end_normal.content_margin_right = 18.0
	end_normal.content_margin_top = 4.0
	end_normal.content_margin_bottom = 4.0
	end_turn_btn.add_theme_stylebox_override("normal", end_normal)

	var end_hover := end_normal.duplicate() as StyleBoxFlat
	end_hover.bg_color = Color(0.14, 0.20, 0.30, 1.0)
	end_hover.border_color = Color(1.0, 0.88, 0.45, 1.0)
	end_hover.shadow_size = 8
	end_turn_btn.add_theme_stylebox_override("hover", end_hover)

	var end_pressed := end_normal.duplicate() as StyleBoxFlat
	end_pressed.bg_color = Color(0.05, 0.08, 0.12, 1.0)
	var end_disabled := end_normal.duplicate() as StyleBoxFlat
	end_disabled.bg_color = Color(0.11, 0.13, 0.18, 0.90)
	end_disabled.border_color = Color(0.38, 0.42, 0.50, 0.65)
	end_disabled.shadow_size = 0
	end_turn_btn.add_theme_stylebox_override("pressed", end_pressed)
	end_turn_btn.add_theme_stylebox_override("disabled", end_disabled)

	end_turn_btn.add_theme_color_override("font_color", Color(1.0, 0.90, 0.55, 1.0))
	end_turn_btn.add_theme_color_override("font_hover_color", Color.WHITE)
	end_turn_btn.add_theme_color_override("font_disabled_color", Color(0.74, 0.78, 0.86, 0.92))

	# 3. Nút Đổi Hịch / Tái Thi Triển (Teal Azure & Gold)
	var recast_normal := StyleBoxFlat.new()
	recast_normal.bg_color = Color(0.10, 0.18, 0.26, 0.96)
	recast_normal.border_width_left = 2
	recast_normal.border_width_top = 2
	recast_normal.border_width_right = 2
	recast_normal.border_width_bottom = 2
	recast_normal.border_color = Color(0.38, 0.76, 0.98, 0.95)
	recast_normal.corner_radius_top_left = 8
	recast_normal.corner_radius_top_right = 8
	recast_normal.corner_radius_bottom_right = 8
	recast_normal.corner_radius_bottom_left = 8
	recast_normal.shadow_color = Color(0, 0, 0, 0.55)
	recast_normal.shadow_size = 5
	recast_normal.shadow_offset = Vector2(0, 2)
	recast_normal.content_margin_left = 16.0
	recast_normal.content_margin_right = 16.0
	recast_normal.content_margin_top = 4.0
	recast_normal.content_margin_bottom = 4.0
	hich_recast_btn.add_theme_stylebox_override("normal", recast_normal)

	var recast_hover := recast_normal.duplicate() as StyleBoxFlat
	recast_hover.bg_color = Color(0.16, 0.28, 0.40, 1.0)
	recast_hover.border_color = Color(0.60, 0.90, 1.0, 1.0)
	var recast_disabled := recast_normal.duplicate() as StyleBoxFlat
	recast_disabled.bg_color = Color(0.12, 0.14, 0.19, 0.90)
	recast_disabled.border_color = Color(0.38, 0.44, 0.52, 0.65)
	recast_disabled.shadow_size = 0
	hich_recast_btn.add_theme_stylebox_override("hover", recast_hover)
	hich_recast_btn.add_theme_stylebox_override("disabled", recast_disabled)
	hich_recast_btn.add_theme_color_override("font_color", Color(0.85, 0.95, 1.0, 1.0))
	hich_recast_btn.add_theme_color_override("font_disabled_color", Color(0.74, 0.78, 0.86, 0.92))

func _apply_action_buttons_layout(is_van_sach: bool = false) -> void:
	if not is_instance_valid(card_play_btn) or not is_instance_valid(end_turn_btn) or not is_instance_valid(hich_recast_btn):
		return
	_ensure_action_buttons_bar()
	if is_van_sach:
		card_play_btn.custom_minimum_size = Vector2(200.0, 42.0)
		hich_recast_btn.custom_minimum_size = Vector2(210.0, 42.0)
		end_turn_btn.custom_minimum_size = Vector2(110.0, 42.0)
	else:
		if card_play_btn.visible:
			card_play_btn.custom_minimum_size = Vector2(200.0, 42.0)
			end_turn_btn.custom_minimum_size = Vector2(145.0, 42.0)
			if hich_recast_btn.visible:
				hich_recast_btn.custom_minimum_size = Vector2(120.0, 42.0)
		else:
			if hich_recast_btn.visible:
				hich_recast_btn.custom_minimum_size = Vector2(130.0, 42.0)
				end_turn_btn.custom_minimum_size = Vector2(150.0, 42.0)
			else:
				end_turn_btn.custom_minimum_size = Vector2(160.0, 42.0)
	if action_btn_box and is_instance_valid(action_btn_box):
		action_btn_box.queue_sort()

func _update_action_btn() -> void:
	drop_mode = DropMode.NONE
	if not pending_target_scroll.is_empty():
		card_play_btn.text = "Đang gửi…"
		card_play_btn.disabled = true
		card_play_btn.visible = true
		return
	if is_discard_phase:
		var chosen_count := selected_discard_nodes.size()
		card_play_btn.visible = true
		card_play_btn.disabled = chosen_count == 0 or discard_submission_pending
		desc_text.text = ""
		if discard_submission_pending:
			card_play_btn.text = "Đang gửi…"
		elif chosen_count == 0:
			card_play_btn.text = "Chọn %d lá để bỏ" % cards_to_discard_count
		elif chosen_count < cards_to_discard_count:
			card_play_btn.text = "Bỏ %d lá · còn %d lá" % [chosen_count, cards_to_discard_count - chosen_count]
		else:
			card_play_btn.text = "Bỏ đủ %d lá" % chosen_count
		return
	var in_van_sach := (current_server_phase == "AWAIT_VAN_SACH" and current_waiting_seat == my_seat)
	_apply_action_buttons_layout(in_van_sach)
	hich_recast_btn.visible = in_van_sach
	if not in_van_sach:
		hich_recast_btn.tooltip_text = "Bỏ Hịch Tướng Sĩ để rút 1 lá bài khác."
	if current_server_phase == "AWAIT_DA_TRACH_DISCARD" and current_waiting_seat == my_seat:
		var da_trach_ready := selected_card_ui != null and is_instance_valid(selected_card_ui)
		card_play_btn.visible = true
		card_play_btn.disabled = not da_trach_ready
		card_play_btn.text = "🌙 BỎ 1 LÁ" if da_trach_ready else "🌙 CHỌN 1 LÁ ĐỂ BỎ"
		return
	if in_van_sach:
		var van_sach_card_valid := selected_card_ui != null and is_instance_valid(selected_card_ui)
		card_play_btn.visible = true
		card_play_btn.disabled = not van_sach_card_valid
		card_play_btn.text = "📚 BỎ LÁ ĐỂ RÚT 1 LÁ" if van_sach_card_valid else "📚 CHỌN 1 LÁ ĐỂ BỎ"
		hich_recast_btn.visible = true
		hich_recast_btn.disabled = not van_sach_card_valid
		hich_recast_btn.tooltip_text = "Bỏ 1 lá trên tay để sử dụng lại lá Cẩm Nang gần nhất vừa dùng."
		var last_name = _get_van_sach_last_scroll_name()
		if last_name != "":
			if selected_target_seat > 0 and generals_data.has(selected_target_seat):
				hich_recast_btn.text = "📜 DÙNG LẠI [%s] → %s" % [last_name.to_upper(), generals_data[selected_target_seat]["name"].to_upper()]
			else:
				hich_recast_btn.text = "📜 DÙNG LẠI [%s]" % last_name.to_upper()
		else:
			if selected_target_seat > 0 and generals_data.has(selected_target_seat):
				hich_recast_btn.text = "📜 DÙNG LẠI CẨM NANG → %s" % generals_data[selected_target_seat]["name"].to_upper()
			else:
				hich_recast_btn.text = "📜 DÙNG LẠI CẨM NANG"
		end_turn_btn.visible = true
		end_turn_btn.disabled = false
		end_turn_btn.text = "BỎ QUA"
		return
	if current_server_phase == "AWAIT_CAN_GIAN" and current_waiting_seat == my_seat:
		var can_gian_valid := selected_card_ui != null and is_instance_valid(selected_card_ui)
		card_play_btn.visible = true
		card_play_btn.disabled = not can_gian_valid
		if can_gian_valid:
			var c_info = _get_card_info_from_ui(selected_card_ui)
			card_play_btn.text = "📜 CAN GIÁN BẰNG [%s]" % str(c_info.get("name", "Bài Đỏ")).to_upper()
		else:
			card_play_btn.text = "📜 CHỌN 1 LÁ ĐỎ ĐỂ CAN GIÁN"
		return
	if current_server_phase == "AWAIT_THU_PHAP_DISCARD" and current_waiting_seat == my_seat:
		var thu_phap_valid := selected_card_ui != null and is_instance_valid(selected_card_ui)
		card_play_btn.visible = true
		card_play_btn.disabled = not thu_phap_valid
		if thu_phap_valid:
			var c_info = _get_card_info_from_ui(selected_card_ui)
			card_play_btn.text = "🗑️ BỎ [%s] (THỦ PHÁP)" % str(c_info.get("name", "Bài")).to_upper()
		else:
			card_play_btn.text = "📜 CHỌN 1 LÁ ĐỂ BỎ"
		return
	if is_targeting_chinh_thong and current_server_phase == "AWAIT_CHINH_THONG_TARGET" and current_waiting_seat == my_seat:
		var chinh_thong_ready: bool = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and bool(generals_data[selected_target_seat].get("is_alive", false))
		card_play_btn.visible = true
		card_play_btn.disabled = not chinh_thong_ready
		card_play_btn.text = "📜 DÙNG CHÍNH THỐNG" if chinh_thong_ready else "📜 CHÍNH THỐNG: CHỌN 1 NGƯỜI"
		return
	if is_targeting_khoan_hoa and current_server_phase == "AWAIT_KHOAN_HOA" and current_waiting_seat == my_seat:
		var khoan_hoa_ready: bool = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and bool(generals_data[selected_target_seat].get("is_alive", false))
		card_play_btn.visible = true
		card_play_btn.disabled = not khoan_hoa_ready
		card_play_btn.text = "🤝 CÙNG RÚT BÀI" if khoan_hoa_ready else "🤝 KHOAN HÒA: CHỌN 1 NGƯỜI"
		return
	if current_server_phase == "AWAIT_XUNG_VUONG_TARGET" and current_waiting_seat == my_seat:
		var xung_vuong_ready: bool = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and bool(generals_data[selected_target_seat].get("is_alive", false))
		card_play_btn.visible = true
		card_play_btn.disabled = not xung_vuong_ready
		card_play_btn.text = "👑 YÊU CẦU BỎ BÀI" if xung_vuong_ready else "👑 XƯNG VƯƠNG: CHỌN 1 NGƯỜI"
		return
	if current_server_phase == "AWAIT_COT_KINH_TARGET" and current_waiting_seat == my_seat:
		var cot_kinh_ready: bool = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and bool(generals_data[selected_target_seat].get("is_alive", false))
		card_play_btn.visible = true
		card_play_btn.disabled = not cot_kinh_ready
		if cot_kinh_ready:
			card_play_btn.text = "🏛️ ÉP %s BỎ 1 LÁ" % generals_data[selected_target_seat]["name"].to_upper()
		else:
			card_play_btn.text = "🏛️ CỘT KINH: CHỌN 1 MỤC TIÊU"
		end_turn_btn.visible = true
		end_turn_btn.disabled = false
		end_turn_btn.text = "BỎ QUA"
		return
	if is_targeting_van_an:
		var van_an_ready := selected_two_card_skill_nodes.size() == 2 and selected_target_seat > 0 and selected_target_seat != my_seat
		card_play_btn.visible = true
		card_play_btn.disabled = not van_an_ready
		card_play_btn.text = "🏯 DÙNG VẠN AN" if van_an_ready else "🏯 VẠN AN: CHỌN 2 LÁ VÀ MỤC TIÊU"
		return
	if is_targeting_dan_cau:
		var dan_target_in_range := false
		if selected_target_seat > 0 and dan_cau_forced_target_seat > 0:
			dan_target_in_range = _calculate_distance(selected_target_seat, dan_cau_forced_target_seat) <= _get_attack_range(selected_target_seat)
		var dan_ready := selected_card_ui != null and is_instance_valid(selected_card_ui) and selected_target_seat > 0 and dan_cau_forced_target_seat > 0 and dan_target_in_range
		card_play_btn.visible = true
		card_play_btn.disabled = not dan_ready
		card_play_btn.text = "🌉 DÙNG DẪN CẦU" if dan_ready else "🌉 DẪN CẦU: MỤC TIÊU 2 PHẢI TRONG TẦM NGƯỜI BỊ ÉP"
		return
	if is_targeting_thuy_chien:
		var thuy_ready := selected_card_ui != null and is_instance_valid(selected_card_ui) and selected_target_seat > 0
		card_play_btn.visible = true
		card_play_btn.disabled = not thuy_ready
		card_play_btn.text = "🌊 DÙNG THỦY CHIẾN" if thuy_ready else "🌊 THỦY CHIẾN: CHỌN BÀI VÀ MỤC TIÊU"
		return
	if is_targeting_coc_ngam:
		var coc_card_info := _get_card_info_from_ui(selected_card_ui) if selected_card_ui and is_instance_valid(selected_card_ui) else {}
		var is_black = not coc_card_info.is_empty() and _get_card_color(str(coc_card_info.get("suit", ""))) == "BLACK"
		var in_range = false
		if selected_target_seat > 0:
			var dist = _calculate_distance(my_seat, selected_target_seat)
			var atk_range = _get_attack_range(my_seat)
			in_range = dist <= atk_range
		var coc_ready := is_black and selected_target_seat > 0 and in_range
		card_play_btn.visible = true
		card_play_btn.disabled = not coc_ready
		if not is_black:
			card_play_btn.text = "🪵 CỌC NGẦM: CHỌN LÁ BÀI ĐEN"
		elif selected_target_seat <= 0:
			card_play_btn.text = "🪵 CỌC NGẦM: CHỌN MỤC TIÊU"
		elif not in_range:
			card_play_btn.text = "🪵 CỌC NGẦM: MỤC TIÊU NGOÀI TẦM ĐÁNH"
		else:
			var tgt_name = generals_data[selected_target_seat]["name"] if generals_data.has(selected_target_seat) else "Mục tiêu"
			card_play_btn.text = "🌊 TRẢM THỦY [CỌC NGẦM] → %s" % tgt_name
		return
	if is_targeting_nghich_y:
		var nghich_ready := not selected_nghich_y_card_id.is_empty() and selected_target_seat > 0
		card_play_btn.visible = true
		card_play_btn.disabled = not nghich_ready
		card_play_btn.text = "🌀 DÙNG NGHỊCH Ý" if nghich_ready else "🌀 NGHỊCH Ý: CHỌN BÀI VÀ MỤC TIÊU"
		return
	if is_targeting_thien_cam:
		var thien_cam_info := _get_card_info_from_ui(selected_card_ui) if selected_card_ui and is_instance_valid(selected_card_ui) else {}
		var thien_cam_ready := not thien_cam_info.is_empty() and int(thien_cam_info.get("cat", thien_cam_info.get("category", -1))) == 3
		card_play_btn.visible = true
		card_play_btn.disabled = not thien_cam_ready
		card_play_btn.text = "🌙 ĐỔI TRÌ HOÃN LẤY 2 LÁ" if thien_cam_ready else "🌙 THIÊN CẢM: CHỌN 1 CẨM NANG TRÌ HOÃN"
		return
	if is_targeting_phu_tran:
		var pt_info := _get_card_info_from_ui(selected_card_ui) if selected_card_ui and is_instance_valid(selected_card_ui) else {}
		var is_weapon_card := not pt_info.is_empty() and _is_weapon_card_item(pt_info, selected_card_ui)
		card_play_btn.visible = true
		card_play_btn.disabled = not is_weapon_card
		card_play_btn.text = "🏹 ĐỔI VŨ KHÍ" if is_weapon_card else "🏹 PHÙ TRẤN: CHỌN 1 VŨ KHÍ"
		return
	if is_targeting_co_bien:
		var co_bien_info := _get_card_info_from_ui(selected_card_ui) if selected_card_ui and is_instance_valid(selected_card_ui) else {}
		var is_black_card := not co_bien_info.is_empty() and _is_black_card(co_bien_info)
		card_play_btn.visible = true
		card_play_btn.disabled = not is_black_card
		card_play_btn.text = "🔄 ĐỔI LÁ ĐEN" if is_black_card else "🔄 CƠ BIẾN: CHỌN 1 LÁ BÀI ĐEN"
		return
	if is_targeting_binh_san:
		var binh_san_info := _get_card_info_from_ui(selected_card_ui) if selected_card_ui and is_instance_valid(selected_card_ui) else {}
		var binh_san_card_valid := not binh_san_info.is_empty() and (int(binh_san_info.get("cat", binh_san_info.get("category", -1))) == 1 or selected_card_ui.has_meta("hung_suc_equipped_preview"))
		var binh_san_target_valid := selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and bool(generals_data[selected_target_seat].get("is_alive", false))
		var binh_san_ready := binh_san_card_valid and binh_san_target_valid
		card_play_btn.visible = true
		card_play_btn.disabled = not binh_san_ready
		card_play_btn.text = "🪨 DÙNG BÌNH SẠN" if binh_san_ready else "🪨 BÌNH SẠN: CHỌN TRANG BỊ VÀ MỤC TIÊU"
		return
	if is_targeting_tay_phu:
		var tay_phu_ready := selected_two_card_skill_nodes.size() == 2 and selected_target_seat > 0 and selected_target_seat != my_seat
		card_play_btn.visible = true
		card_play_btn.disabled = not tay_phu_ready
		card_play_btn.text = "⚔️ DÙNG TÂY PHU" if tay_phu_ready else "⚔️ TÂY PHU: CHỌN 2 LÁ VÀ MỤC TIÊU"
		return
	if is_targeting_tau_vi:
		var tau_vi_ready := selected_card_ui != null and is_instance_valid(selected_card_ui)
		card_play_btn.visible = true
		card_play_btn.disabled = not tau_vi_ready
		card_play_btn.text = "🏃 BỎ TRANG BỊ VÀ RÚT 2 LÁ" if tau_vi_ready else "🏃 TẨU VI: CHỌN TRANG BỊ"
		return
	if is_targeting_cai_cach:
		var cai_cach_ready := selected_two_card_skill_nodes.size() == 2
		card_play_btn.visible = true
		card_play_btn.disabled = not cai_cach_ready
		card_play_btn.text = "🔄 ĐỔI 2 LÁ" if cai_cach_ready else "🔄 CẢI CÁCH: CHỌN 2 LÁ TRÊN TAY/ĐANG MANG"
		return
	if is_targeting_hung_suc:
		var hung_target_valid = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false) and _calculate_distance(my_seat, selected_target_seat) <= 1
		var hung_card_valid = selected_card_ui != null and is_instance_valid(selected_card_ui)
		if hung_card_valid:
			var hung_card = _get_card_info_from_ui(selected_card_ui)
			hung_card_valid = int(hung_card.get("cat", -1)) == 1 and int(hung_card.get("subType", -1)) == 6
		card_play_btn.visible = true
		card_play_btn.disabled = not (hung_target_valid and hung_card_valid)
		card_play_btn.text = "💪 HÙNG SỨC → %s" % generals_data[selected_target_seat]["name"] if hung_target_valid and hung_card_valid else "💪 HÙNG SỨC: CHỌN VŨ KHÍ VÀ MỤC TIÊU"
		return

	if huynh_truong_pending:
		var huynh_target_valid = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false)
		var huynh_card_valid = selected_card_ui != null and is_instance_valid(selected_card_ui)
		card_play_btn.visible = true
		card_play_btn.disabled = not (huynh_target_valid and huynh_card_valid)
		card_play_btn.text = "🤝 ĐƯA BÀI → %s" % generals_data[selected_target_seat]["name"] if huynh_target_valid and huynh_card_valid else "🤝 HUYNH TRƯỞNG: CHỌN TƯỚNG VÀ BÀI"
		return
	if is_targeting_bat_na:
		var bat_na_card = _get_card_info_from_ui(selected_card_ui) if (selected_card_ui != null and is_instance_valid(selected_card_ui)) else {}
		var bat_na_card_valid = not bat_na_card.is_empty()
		var card_cat = int(bat_na_card.get("cat", -1))
		var card_sub = int(bat_na_card.get("sub", -1))
		var is_weapon = (card_cat == 1 and card_sub == 6)
		var is_armor = (card_cat == 1 and card_sub == 7)
		var is_scroll = (card_cat == 2 or card_cat == 3)
		var is_basic = (card_cat == 0)

		var target_in_range = true
		if selected_target_seat > 0 and not is_weapon:
			target_in_range = _calculate_distance(my_seat, selected_target_seat) <= _get_attack_range(my_seat)

		var bat_na_target_valid = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false) and target_in_range
		card_play_btn.visible = true
		card_play_btn.disabled = not (bat_na_target_valid and bat_na_card_valid)

		if bat_na_target_valid and bat_na_card_valid:
			var effect_suffix = ""
			if is_basic:
				effect_suffix = " (RÚT 1 LÁ)"
			elif is_scroll:
				effect_suffix = " (HỦY 1 LÁ)"
			elif is_weapon:
				effect_suffix = " (VÔ HẠN TẦM)"
			elif is_armor:
				effect_suffix = " (BỎ QUA GIÁP)"
			card_play_btn.text = "🎭 BÁT NẠ%s → %s" % [effect_suffix, generals_data[selected_target_seat]["name"].to_upper()]
		else:
			if selected_target_seat > 0 and not target_in_range:
				card_play_btn.text = "⚠️ MỤC TIÊU NGOÀI TẦM ĐÁNH"
			else:
				card_play_btn.text = "🎭 BÁT NẠ: CHỌN BÀI VÀ MỤC TIÊU"
		return
	if is_targeting_dinh_quoc:
		var dq_target_valid = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false)
		var dq_card_info = _get_card_info_from_ui(selected_card_ui) if selected_card_ui != null and is_instance_valid(selected_card_ui) else {}
		var dq_card_valid = not dq_card_info.is_empty() and _get_card_color(str(dq_card_info.get("suit", ""))) == "BLACK"
		card_play_btn.visible = true
		card_play_btn.disabled = not (dq_target_valid and dq_card_valid)
		card_play_btn.text = "⚔️ ĐỊNH QUỐC → %s" % generals_data[selected_target_seat]["name"] if dq_target_valid and dq_card_valid else "⚔️ ĐỊNH QUỐC: CHỌN LÁ ĐEN VÀ MỤC TIÊU"
		return
	if is_targeting_trao_bao:
		var tb_target_valid = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false)
		var tb_card_info = _get_card_info_from_ui(selected_card_ui) if selected_card_ui != null and is_instance_valid(selected_card_ui) else {}
		var tb_card_valid = not tb_card_info.is_empty() and (int(tb_card_info.get("cat", tb_card_info.get("category", -1))) == 1 or (selected_card_ui != null and (selected_card_ui.has_meta("trao_bao_equipped_preview") or selected_card_ui.has_meta("hung_suc_equipped_preview"))))
		card_play_btn.visible = true
		card_play_btn.disabled = not (tb_target_valid and tb_card_valid)
		var card_name_str = str(tb_card_info.get("name", "TRANG BỊ"))
		if tb_target_valid and tb_card_valid:
			card_play_btn.text = "👑 TRAO [%s] → %s" % [card_name_str.to_upper(), generals_data[selected_target_seat]["name"].to_upper()]
		elif tb_card_valid:
			card_play_btn.text = "👑 TRAO BÀO: CHỌN NGƯỜI NHẬN..."
		elif tb_target_valid:
			card_play_btn.text = "👑 TRAO BÀO: CHỌN TRANG BỊ..."
		else:
			card_play_btn.text = "👑 TRAO BÀO: CHỌN TRANG BỊ VÀ MỤC TIÊU"
		return
	if is_targeting_dinh_trieu:
		var dt_target_valid = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false)
		var dt_card_info = _get_card_info_from_ui(selected_card_ui) if selected_card_ui != null and is_instance_valid(selected_card_ui) else {}
		var dt_card_valid = not dt_card_info.is_empty() and (int(dt_card_info.get("cat", dt_card_info.get("category", -1))) in [2, 3] or _is_scroll_card_name(str(dt_card_info.get("name", ""))))
		card_play_btn.visible = true
		card_play_btn.disabled = not (dt_target_valid and dt_card_valid)
		var card_name_str = str(dt_card_info.get("name", "CẨM NANG"))
		if dt_target_valid and dt_card_valid:
			card_play_btn.text = "📜 ĐỊNH TRIỀU [%s] → %s" % [card_name_str.to_upper(), generals_data[selected_target_seat]["name"].to_upper()]
		elif dt_card_valid:
			card_play_btn.text = "📜 ĐỊNH TRIỀU: CHỌN NGƯỜI NHẬN..."
		elif dt_target_valid:
			card_play_btn.text = "📜 ĐỊNH TRIỀU: CHỌN CẨM NANG..."
		else:
			card_play_btn.text = "📜 ĐỊNH TRIỀU: CHỌN CẨM NANG VÀ NGƯỜI NHẬN"
		return
	if is_targeting_chuyen_che:
		var cc_target_valid = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false)
		if cc_target_valid:
			var tgt_g = generals_data[selected_target_seat]
			var tgt_has_eq = not str(tgt_g.get("equipped_weapon", "")).is_empty() or not str(tgt_g.get("equipped_armor", "")).is_empty() or not str(tgt_g.get("equipped_def_horse", "")).is_empty() or not str(tgt_g.get("equipped_off_horse", "")).is_empty() or not str(tgt_g.get("equipped_treasure", "")).is_empty() or (tgt_g.get("equipment_cards", []) is Array and tgt_g.get("equipment_cards", []).size() > 0)
			if not tgt_has_eq:
				cc_target_valid = false
		var cc_card_info = _get_card_info_from_ui(selected_card_ui) if selected_card_ui != null and is_instance_valid(selected_card_ui) else {}
		var cc_card_valid = not cc_card_info.is_empty() and not (selected_card_ui != null and (selected_card_ui.has_meta("trao_bao_equipped_preview") or selected_card_ui.has_meta("hung_suc_equipped_preview")))
		card_play_btn.visible = true
		card_play_btn.disabled = not (cc_target_valid and cc_card_valid)
		var card_name_str = str(cc_card_info.get("name", "BÀI"))
		if cc_target_valid and cc_card_valid:
			card_play_btn.text = "⚔️ CHUYÊN CHẾ [%s] → %s" % [card_name_str.to_upper(), generals_data[selected_target_seat]["name"].to_upper()]
		elif cc_card_valid:
			card_play_btn.text = "⚔️ CHUYÊN CHẾ: CHỌN MỤC TIÊU CÓ TRANG BỊ..."
		elif cc_target_valid:
			card_play_btn.text = "⚔️ CHUYÊN CHẾ: CHỌN 1 LÁ BÀI TRÊN TAY..."
		else:
			card_play_btn.text = "⚔️ CHUYÊN CHẾ: CHỌN 1 LÁ VÀ MỤC TIÊU"
		return
	if is_targeting_ho_phu_skill:
		var ho_phu_target_valid = selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false)
		var ho_phu_card_valid = selected_card_ui != null and is_instance_valid(selected_card_ui)
		card_play_btn.visible = true
		card_play_btn.disabled = not (ho_phu_target_valid and ho_phu_card_valid)
		if ho_phu_target_valid and ho_phu_card_valid:
			var given_name = str(_get_card_info_from_ui(selected_card_ui).get("name", "lá bài"))
			card_play_btn.text = "🐯 GIAO [%s] → %s" % [given_name.to_upper(), generals_data[selected_target_seat]["name"]]
		elif not ho_phu_target_valid:
			card_play_btn.text = "🐯 HỔ PHÙ: CHỌN TƯỚNG..."
		else:
			card_play_btn.text = "🐯 HỔ PHÙ: CHỌN 1 LÁ BÀI..."
		return
	if is_targeting_drum_skill:
		if selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat):
			var tgt = generals_data[selected_target_seat]
			if tgt.get("is_alive", false):
				card_play_btn.text = "🥁 DÙNG TRỐNG ĐỒNG → %s" % tgt["name"]
				card_play_btn.disabled = false
				card_play_btn.visible = true
				return
		card_play_btn.text = "🥁 DÙNG TRỐNG ĐỒNG: CHỌN MỤC TIÊU..."
		card_play_btn.disabled = true
		card_play_btn.visible = true
		return

	if not is_player_turn or selected_card_ui == null or is_waiting_dodge or is_waiting_rescue or (is_network_mode and current_server_phase != "PLAY"):
		card_play_btn.visible = false
		_apply_action_buttons_layout(false)
		return

	var c_info = _get_card_info_from_ui(selected_card_ui)
	var c_name = c_info.get("name", "")
	card_play_btn.disabled = false

	var p_gen_tl = generals_data.get(my_seat, {})
	var is_trac_lac_hero = _hero_has_skill(p_gen_tl, "trac_lac") and int(p_gen_tl.get("hp", 4)) <= 2
	var card_is_black = _is_black_card(c_info)

	if is_using_trac_lac:
		hich_recast_btn.visible = false
		if card_is_black:
			card_play_btn.disabled = false
			card_play_btn.text = "🍶 UỐNG RƯỢU [TRÁC LẠC]"
			card_play_btn.visible = true
			desc_text.text = "🍶 Dùng lá Đen [%s] như Hủ Rượu (+1 sát thương cho đòn Trảm kế tiếp)." % c_name
		else:
			card_play_btn.disabled = true
			card_play_btn.text = "⚠️ CHỌN LÁ MÀU ĐEN"
			card_play_btn.visible = true
			desc_text.text = "⚠️ [TRÁC LẠC] chỉ dùng cho lá bài màu Đen!"
		return

	drop_mode = DropMode.TABLE
	if c_name in ["Xích Tâm Tỏa", "Mượn Gươm Diệt Địch"]:
		drop_mode = DropMode.MULTIPLE
	elif c_name in ["Vườn Không Nhà Trống", "Đột Kích Trộm Lương", "Bãi Cọc Bạch Đằng", "Huyết Chiến", "Thủy Triều Rút", "Hịch Tướng Sĩ", "Phủ Để Trừu Tân", "Cắt Đường Lương", "Trầm Ảo Sa Bẫy"]:
		drop_mode = DropMode.TARGET
	var tien_thoai: bool = c_name == "Đỡ" and (int(p_gen_tl.get("hero_id", -1)) == 47 or _hero_has_skill(p_gen_tl, "tien_thoai"))
	var coc_ngam: bool = c_name == "Đỡ" and _hero_has_skill(p_gen_tl, "coc_ngam") and _get_card_color(c_info.suit) == "BLACK"
	if "Trảm" in c_name or tien_thoai or coc_ngam:
		drop_mode = DropMode.SLASH
		var p_gen = generals_data.get(my_seat, {})
		var max_slashes = _get_max_slashes_allowed(p_gen)
		var slash_limit_reached: bool = slashes_used_this_turn >= max_slashes
		if slash_limit_reached and not tien_thoai:
			drop_mode = DropMode.NONE
			card_play_btn.visible = false
			card_play_btn.disabled = true
			desc_text.text = "⚠️ Bạn đã hết lượt Trảm trong lượt này."
			return
		if tien_thoai or coc_ngam:
			desc_text.text = "Đỡ dùng như Trảm nhờ Tiến Thoái." if tien_thoai else "Đỡ đen dùng như Trảm Thủy nhờ Cọc Ngầm."
		if lien_chau_target_seat > 0 and generals_data.has(lien_chau_target_seat):
			drop_mode = DropMode.NONE
			card_play_btn.text = "🏹 LIÊN CHÂU → %s & %s" % [generals_data[selected_target_seat]["name"], generals_data[lien_chau_target_seat]["name"]]
			card_play_btn.disabled = lien_chau_cost_card == null or not is_instance_valid(lien_chau_cost_card)
			card_play_btn.visible = true
			return
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			var tgt = generals_data[selected_target_seat]
			var issue := _slash_target_issue(c_name, selected_target_seat)
			if not issue.is_empty():
				card_play_btn.text = issue
				card_play_btn.disabled = true
				card_play_btn.visible = true
				return
			if tgt["is_alive"]:
				var slash_suffix = ""
				if _hero_has_skill(p_gen, "tien_phong") and int(p_gen.get("turns_taken", 0)) <= 1:
					var hand_slashes = _count_hand_slashes()
					if hand_slashes >= 3:
						slash_suffix = " (RÚT 1 LÁ)"
					else:
						slash_suffix = " (KHÔNG THỂ NÉ)"
				elif _hero_has_skill(p_gen, "tran_nam") and c_name == "Trảm" and _get_card_color(c_info.get("suit", "")) in ["BLACK", "YELLOW"]:
					slash_suffix = " (KHÔNG THỂ ĐỠ)"
				var action: String = "Trảm · Tiến Thoái" if tien_thoai else ("Trảm Thủy · Cọc Ngầm" if coc_ngam else c_name)
				card_play_btn.text = "%s%s → %s" % [action, slash_suffix, tgt["name"]]
				card_play_btn.visible = true
				return
		card_play_btn.text = "Chọn tướng ◇ để Trảm" if battle_seat_count == 8 else "Chọn tướng để Trảm"
		card_play_btn.disabled = true
		card_play_btn.visible = true
	elif c_name == "Bánh Chưng":
		var p_gen = generals_data[my_seat]
		if p_gen["hp"] < p_gen["max_hp"]:
			card_play_btn.text = "🍲 DÙNG BÁNH CHƯNG (HỒI 1 MÁU)"
			card_play_btn.visible = true
		else:
			card_play_btn.text = "MÁU ĐÃ ĐẦY (KHÔNG THỂ DÙNG)"
			card_play_btn.disabled = true
			card_play_btn.visible = true
	elif c_name == "Hủ Rượu":
		var can_unlimited_wine = _hero_has_skill(generals_data.get(my_seat, {}), "bao_no")
		card_play_btn.disabled = wine_used_this_turn and not can_unlimited_wine
		card_play_btn.text = "🍶 ĐÃ UỐNG RƯỢU TRONG LƯỢT" if (wine_used_this_turn and not can_unlimited_wine) else "🍶 UỐNG RƯỢU (+1 SÁT THƯƠNG)"
		card_play_btn.visible = true
	elif c_name == "Đỡ":
		if is_trac_lac_hero and card_is_black:
			card_play_btn.disabled = false
			card_play_btn.text = "🍶 UỐNG RƯỢU [TRÁC LẠC]"
			card_play_btn.visible = true
			desc_text.text = "🍶 [TRÁC LẠC] Dùng lá Đỡ màu Đen [%s] như Hủ Rượu (+1 sát thương cho đòn Trảm kế tiếp)." % c_name
		else:
			# Đỡ chỉ hợp lệ trong pha phản ứng; trong lượt thường không có hành động để dùng.
			card_play_btn.visible = false
			desc_text.text = "🛡️ Lá Đỡ chỉ dùng khi bạn đang bị yêu cầu phản ứng."
		return
	elif c_name in ["Kiếm Thuận Thiên", "Song Cung Mường Nhạ", "Nỏ Thần Kim Quy", "Trường Đao Nam Sơn", "Thương Ngâu Lãng Bạc", "Súng Thần Công Hồ Triều"]:
		card_play_btn.text = "🗡️ TRANG BỊ VŨ KHÍ [%s]" % c_name
		card_play_btn.visible = true
	elif c_name in ["Giáp Đồng Sơn Vi", "Khiên Mây Bện", "Áo Bào Hoàng Tộc"]:
		card_play_btn.text = "🛡️ TRANG BỊ ÁO GIÁP [%s]" % c_name
		card_play_btn.visible = true
	elif c_name == "Voi Chiến Đại Việt":
		card_play_btn.text = "🐘 TRANG BỊ NGỰA THỦ (+1 K/CÁCH)"
		card_play_btn.visible = true
	elif c_name == "Ngựa Trắng Thuần Nông":
		card_play_btn.text = "🐎 TRANG BỊ NGỰA CÔNG (-1 K/CÁCH)"
		card_play_btn.visible = true
	elif c_name == "Xích Tâm Tỏa":
		card_play_btn.visible = true
		if selected_chain_seats.is_empty():
			card_play_btn.disabled = false
			card_play_btn.text = "🔄 ĐỔI LÁ XÍCH (RÚT 1)"
			desc_text.text = "⛓️ " + IRON_CHAIN_DESCRIPTION
		elif selected_chain_seats.size() == 1:
			card_play_btn.disabled = false
			var n1 = generals_data[selected_chain_seats[0]]["name"].to_upper() if generals_data.has(selected_chain_seats[0]) else "TƯỚNG"
			card_play_btn.text = "⚔️ KHÓA/GỠ XÍCH [%s] (1/2)" % n1
			desc_text.text = "⛓️ %s Đã chọn 1 mục tiêu; chạm thêm tướng hoặc xác nhận." % IRON_CHAIN_DESCRIPTION
		else:
			card_play_btn.disabled = false
			var n1 = generals_data[selected_chain_seats[0]]["name"].to_upper() if generals_data.has(selected_chain_seats[0]) else "TƯỚNG 1"
			var n2 = generals_data[selected_chain_seats[1]]["name"].to_upper() if generals_data.has(selected_chain_seats[1]) else "TƯỚNG 2"
			card_play_btn.text = "⚔️ KHÓA/GỠ XÍCH [%s & %s] (2/2)" % [n1, n2]
			desc_text.text = "⛓️ %s Đã chọn 2 mục tiêu; nhấn xác nhận hoặc chạm avatar để đổi." % IRON_CHAIN_DESCRIPTION
	elif _is_dai_hong_thuy_name(c_name):
		card_play_btn.text = "🌊 ĐẶT [ĐẠI HỒNG THỦY] (VÀO BẢN THÂN)"
		card_play_btn.visible = true
	elif c_name == "Diệu Kế Phá Mưu":
		card_play_btn.text = "📜 CHỈ DÙNG KHI ĐƯỢC HỎI"
		card_play_btn.disabled = true
		card_play_btn.visible = true
	elif c_name in CARD_REMOVAL_SCROLLS:
		var issue := _removal_target_issue(c_name, selected_target_seat)
		var verb := "Cướp" if c_name == "Đột Kích Trộm Lương" else "Phá"
		card_play_btn.disabled = not issue.is_empty()
		card_play_btn.text = "Chọn tướng để %s bài" % verb.to_lower() if card_play_btn.disabled else "%s bài · %s" % [verb, generals_data[selected_target_seat].name]
		if card_play_btn.disabled and battle_seat_count == 8:
			card_play_btn.text = "Chọn tướng ◇ để %s bài" % verb.to_lower()
		card_play_btn.visible = true
	elif c_name == "Giặc Tới":
		card_play_btn.text = "🪵 GIẶC TỚI (TẤT CẢ NGƯỜI KHÁC)"
		card_play_btn.visible = true
	elif c_name == "Bãi Cọc Bạch Đằng":
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			card_play_btn.text = "🪵 BÃI CỌC BẠCH ĐẰNG → %s" % generals_data[selected_target_seat]["name"]
		else:
			card_play_btn.text = "🪵 CHỌN MỤC TIÊU ĐỂ GÀI BÃI CỌC..."
		card_play_btn.visible = true
	elif c_name == "Mưa Tên Liên Châu":
		card_play_btn.text = "🏹 MƯA TÊN LIÊN CHÂU (TẤT CẢ NGƯỜI KHÁC)"
		card_play_btn.visible = true
	elif c_name == "Huyết Chiến":
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			var tgt = generals_data[selected_target_seat]
			if tgt["seat"] != my_seat and tgt["is_alive"]:
				card_play_btn.text = "⚔️ HUYẾT CHIẾN → %s" % tgt["name"]
				card_play_btn.visible = true
				return
		card_play_btn.text = "⚔️ CHỌN MỤC TIÊU HUYẾT CHIẾN..."
		card_play_btn.visible = true
	elif c_name == "Mở Kho Cứu Tế":
		card_play_btn.text = "🌾 MỞ KHO CỨU TẾ (CHIA ĐỀU BÀI)"
		card_play_btn.visible = true
	elif c_name == "Dụng Binh Như Thần":
		card_play_btn.text = "📜 RÚT 2 LÁ BÀI (DỤNG BINH)"
		card_play_btn.visible = true
	elif c_name == "Thủy Triều Rút":
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			var tide_target = generals_data[selected_target_seat]
			if selected_target_seat != my_seat and tide_target.get("is_alive", false) and int(tide_target.get("hand_count", 0)) > 0:
				card_play_btn.text = "🌊 THỦY TRIỀU RÚT → %s" % tide_target["name"]
			else:
				card_play_btn.disabled = true
				card_play_btn.text = "🌊 CHỌN MỤC TIÊU CÒN BÀI TAY..."
		else:
			card_play_btn.disabled = true
			card_play_btn.text = "🌊 CHỌN MỤC TIÊU THỦY TRIỀU RÚT..."
		card_play_btn.visible = true
	elif c_name == BORROW_SWORD:
		if borrow_sword_owner_seat > 0 and not _sword_owner_issue(borrow_sword_owner_seat).is_empty():
			_clear_borrow_sword_targets()
		if borrow_sword_target_seat > 0 and not _sword_victim_issue(borrow_sword_owner_seat, borrow_sword_target_seat).is_empty():
			borrow_sword_target_seat = -1
			_update_borrow_sword_target_highlights()
		card_play_btn.disabled = borrow_sword_target_seat < 0
		if borrow_sword_owner_seat < 0:
			card_play_btn.text = "1/2 · Chọn chủ vũ khí ◇" if battle_seat_count == 8 else "1/2 · Chọn chủ vũ khí"
			desc_text.text = "Chọn tướng khác đang có vũ khí."
		elif borrow_sword_target_seat < 0:
			card_play_btn.text = "2/2 · Chọn đích Trảm ◇" if battle_seat_count == 8 else "2/2 · Chọn người bị Trảm"
			desc_text.text = "Chọn người trong tầm đánh của %s." % generals_data[borrow_sword_owner_seat].name
		else:
			card_play_btn.text = "Dùng Mượn Gươm"
			desc_text.text = "%s Trảm %s. Chạm lại chân dung để đổi." % [generals_data[borrow_sword_owner_seat].name, generals_data[borrow_sword_target_seat].name]
		card_play_btn.visible = true
	elif c_name == "Hịch Tướng Sĩ":
		hich_recast_btn.visible = true
		hich_recast_btn.disabled = false
		if selected_target_seat > 0 and selected_target_seat != my_seat and generals_data.has(selected_target_seat) and generals_data[selected_target_seat].get("is_alive", false):
			card_play_btn.text = "📣 HỊCH TƯỚNG SĨ → %s" % generals_data[selected_target_seat]["name"]
		else:
			card_play_btn.disabled = true
			card_play_btn.text = "📣 CHỌN 1 NGƯỜI KHÁC CÒN SỐNG..."
		card_play_btn.visible = true
	elif c_name == "Mở Yến Tiệc":
		card_play_btn.text = "🍽️ MỞ YẾN TIỆC (HỒI 1 MÁU TOÀN BÀN)"
		card_play_btn.visible = true
	elif c_name == "Trống Đồng Đông Sơn":
		card_play_btn.text = "🥁 TRANG BỊ TRỐNG ĐỒNG ĐÔNG SƠN"
		card_play_btn.visible = true
	else:
		card_play_btn.text = "DÙNG [%s]" % c_name
		card_play_btn.visible = true
	_apply_action_buttons_layout(false)

func _reset_player_turn_timer() -> void:
	if is_player_turn:
		current_turn_timer = 40.0
		turn_indicator.text = "⏳ LƯỢT CỦA BẠN (40s)"
		if generals_data.has(my_seat) and generals_data[my_seat].has("avatar_node"):
			generals_data[my_seat]["avatar_node"].update_turn_timer(40)

func _on_hich_recast_btn_clicked() -> void:
	if current_server_phase == "AWAIT_VAN_SACH" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [VĂN SÁCH] hãy chọn 1 lá trên tay để bỏ."
			return
		var discard_id = str(_get_card_info_from_ui(selected_card_ui).get("id", ""))
		var tgt_seat = selected_target_seat if selected_target_seat > 0 and selected_target_seat != my_seat else 0
		NetworkClient.send_respond_action(true, discard_id, "RECAST", [], tgt_seat, {"choice": "RECAST", "recast": true})
		card_play_btn.disabled = true
		hich_recast_btn.disabled = true
		return
	if not is_player_turn or not selected_card_ui or not is_instance_valid(selected_card_ui):
		return
	var c_info = _get_card_info_from_ui(selected_card_ui)
	var c_name = c_info.get("name", "")
	var c_id = str(c_info.get("id", ""))
	if c_id.is_empty(): c_id = c_name

	if c_info.get("name", "") != "Hịch Tướng Sĩ":
		return
	if c_id.is_empty():
		desc_text.text = "⚠️ Không xác định được lá Hịch Tướng Sĩ để đổi."
		return

	_discard_player_card(selected_card_ui)
	selected_card_ui = null
	card_play_btn.visible = false
	hich_recast_btn.visible = false
	_reset_player_turn_timer()
	AudioManager.play_voice("Hịch Tướng Sĩ")
	AudioManager.play_skill()
	_broadcast_player_battle_action("PLAY_CARD", c_id, 0, my_seat, 0, [], true)
	_animate_showcase_card("Hịch Tướng Sĩ", "Bạn đổi Hịch Tướng Sĩ để rút 1 lá mới!", c_info)
	_add_log("🔄 Bạn đổi [Hịch Tướng Sĩ] để rút 1 lá bài khác.")
	if not is_network_mode:
		_add_card_to_player_hand(_draw_card_from_pile())
	# Thêm lá mới có thể làm cập nhật UI; không để nút đổi của lá Hịch cũ hiện lại.
	hich_recast_btn.visible = false
	hich_recast_btn.call_deferred("hide")

func _resolve_local_hich_tuong_si(target_seat: int) -> void:
	_prompt_reaction_modal(
		"📣 HỊCH TƯỚNG SĨ",
		"Chạm chọn 1 lá bài để bỏ và nhận Sục Sôi, hoặc bấm [BỎ QUA].",
		"Bỏ bài",
		"BỎ QUA",
		"📣 BỎ 1 LÁ NHẬN SỤC SÔI",
		40.0,
		false,
		true,
		false,
		false
	)
	custom_reaction_callback = func(accepted: bool, _card_info: Dictionary):
		var caster = generals_data.get(my_seat, {})
		if accepted:
			caster["suc_soi_turns_remaining"] = 1
			caster["hand_count"] = hand_container.get_child_count()
			caster["avatar_node"].update_hand_count(caster["hand_count"])
			_add_log("📣 Bạn bỏ 1 lá, nhận [SỤC SÔI].")
		else:
			_add_log("📣 Bạn từ chối nhận [SỤC SÔI].")

		var target = generals_data.get(target_seat, {})
		if not target.is_empty() and int(target.get("hand_count", 0)) > 0:
			target["hand_count"] -= 1
			if target.get("hand_cards", []) is Array and not target["hand_cards"].is_empty():
				target["hand_cards"].pop_back()
			target["suc_soi_turns_remaining"] = 1
			target["avatar_node"].update_hand_count(target["hand_count"])
			_animate_discard_from_seat(target_seat)
			_add_log("📣 %s bỏ 1 lá, nhận [SỤC SÔI]." % target["name"])
		else:
			_add_log("📣 %s không có bài để nhận [SỤC SÔI]." % target.get("name", "Mục tiêu"))

func _on_card_play_btn_clicked() -> void:
	if not pending_target_scroll.is_empty():
		return
	if is_discard_phase:
		if discard_submission_pending or selected_discard_nodes.is_empty():
			return

		pending_discard_card_ids.clear()
		var discarded_names: Array = []
		var discarded_cards_info: Array = []
		for c_node in selected_discard_nodes:
			if is_instance_valid(c_node):
				var info_d = _get_card_info_from_ui(c_node)
				var c_name_d = info_d.get("name", "Bài")
				var c_id_d = info_d.get("id", c_name_d)
				if c_id_d.is_empty(): c_id_d = c_name_d
				pending_discard_card_ids.append(c_id_d)
				discarded_names.append(c_name_d)
				discarded_cards_info.append(info_d)
				if not is_network_mode:
					_discard_player_card(c_node)

		var discarded_count = pending_discard_card_ids.size()
		if is_network_mode:
			discard_submission_pending = true
			_update_action_btn()
			_broadcast_player_battle_action("DISCARD_CARDS", "")
			return
		selected_discard_nodes.clear()
		cards_to_discard_count = max(0, cards_to_discard_count - discarded_count)
		is_discard_phase = cards_to_discard_count > 0
		card_play_btn.visible = is_discard_phase
		_add_log("🗑️ Bạn đã bỏ %d lá bài thừa: [%s]." % [pending_discard_card_ids.size(), ", ".join(discarded_names)])
		for info_d in discarded_cards_info:
			var c_name_d = str(info_d.get("name", "Bài"))
			_animate_showcase_card(c_name_d, "Bạn đã bỏ lá [%s]" % c_name_d, info_d, 2.5)
		AudioManager.play_card_draw()

		if is_discard_phase:
			_update_action_btn()
		else:
			_finish_player_end_turn()
		return

	if is_targeting_nhiep_chinh_y_lan:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui) or selected_target_seat <= 0 or selected_target_seat == my_seat:
			desc_text.text = "⚠️ [NHIẾP CHÍNH] của Ỷ Lan cần chọn 1 lá bài trên tay và 1 người nhận."
			return
		var gift_id := str(_get_card_info_from_ui(selected_card_ui).get("id", ""))
		if gift_id.is_empty():
			desc_text.text = "⚠️ Không tìm thấy lá bài cần tặng."
			return
		if is_network_mode:
			NetworkClient.send_use_skill("Nhiếp Chính", selected_target_seat, gift_id)
		else:
			_execute_local_nhiep_chinh_y_lan(selected_target_seat, selected_card_ui, _get_card_info_from_ui(selected_card_ui))
		is_targeting_nhiep_chinh_y_lan = false
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = null
		card_play_btn.disabled = true
		card_play_btn.visible = false
		_refresh_local_skill_buttons(my_seat)
		return
	if current_server_phase == "AWAIT_NAM_QUOC_SON_HA" and current_waiting_seat == my_seat:
		var targets_str = ""
		if selected_nam_quoc_targets.size() > 0:
			var str_seats: Array[String] = []
			for s in selected_nam_quoc_targets:
				str_seats.append(str(s))
			targets_str = ",".join(str_seats)
		else:
			targets_str = "all"
		NetworkClient.send_respond_action(true, targets_str)
		_clear_nam_quoc_son_ha_selection()
		card_play_btn.disabled = true
		end_turn_btn.disabled = true
		return
	if current_server_phase == "AWAIT_CHINH_THONG_TARGET" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0:
			desc_text.text = "⚠️ [CHÍNH THỐNG] cần chọn 1 người khác."
			return
		NetworkClient.send_use_skill("Chính Thống", selected_target_seat)
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_NGHICH_Y" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0 or selected_nghich_y_card_id.is_empty():
			desc_text.text = "⚠️ [NGHỊCH Ý] cần chọn 1 lá bỏ và 1 mục tiêu khác trong tầm đánh."
			return
		var nghich_card_id := selected_nghich_y_card_id
		if selected_card_ui and is_instance_valid(selected_card_ui):
			nghich_card_id = str(_get_card_info_from_ui(selected_card_ui).get("id", nghich_card_id))
		NetworkClient.send_use_skill("Nghịch Ý", selected_target_seat, nghich_card_id)
		is_targeting_nghich_y = false
		selected_nghich_y_card_id = ""
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
			selected_card_ui = null
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		card_play_btn.disabled = true
		card_play_btn.visible = false
		end_turn_btn.disabled = true
		return
	if is_targeting_thien_cam:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [THIÊN CẢM] hãy chọn 1 Cẩm Nang Trì Hoãn trên tay."
			return
		var thien_card = _get_card_info_from_ui(selected_card_ui)
		if int(thien_card.get("cat", thien_card.get("category", -1))) != 3:
			desc_text.text = "⚠️ [THIÊN CẢM] chỉ chọn Cẩm Nang Trì Hoãn."
			return
		NetworkClient.send_use_skill("Thiên Cảm", 0, str(thien_card.get("id", "")))
		is_targeting_thien_cam = false
		selected_card_ui.set_selected(false)
		selected_card_ui = null
		card_play_btn.disabled = true
		_refresh_local_skill_buttons(my_seat)
		return
	if is_targeting_phu_tran:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [PHÙ TRẤN] hãy chọn 1 lá Vũ Khí."
			return
		var pt_card = _get_card_info_from_ui(selected_card_ui)
		if not _is_weapon_card_item(pt_card, selected_card_ui):
			desc_text.text = "⚠️ [PHÙ TRẤN] chỉ chọn lá Vũ Khí."
			return
		var card_id_to_send := str(pt_card.get("id", ""))
		if is_network_mode:
			NetworkClient.send_use_skill("Phù Trấn", 0, card_id_to_send)
		else:
			if selected_card_ui.has_meta("hung_suc_equipped_preview"):
				var p_gen = generals_data[my_seat]
				p_gen["equipped_weapon"] = ""
				if p_gen.has("avatar_node") and is_instance_valid(p_gen["avatar_node"]):
					p_gen["avatar_node"].set_equipment("weapon", "", "")
				var eq_cards = p_gen.get("equipment_cards", [])
				for i in range(eq_cards.size() - 1, -1, -1):
					if str(eq_cards[i].get("id", "")) == card_id_to_send or int(eq_cards[i].get("subType", -1)) == 6:
						eq_cards.remove_at(i)
						break
			else:
				_discard_player_card(selected_card_ui)
			_add_card_to_player_hand(_draw_card_from_pile())
			_add_log("🏹 [PHÙ TRẤN] Đào Hãn đổi vũ khí [%s] lấy 1 lá mới." % str(pt_card.get("name", "Vũ Khí")))
		if selected_card_ui.has_meta("hung_suc_equipped_preview"):
			_clear_hung_suc_equipped_weapon_previews()
		else:
			if is_network_mode:
				_discard_player_card(selected_card_ui)
		is_targeting_phu_tran = false
		if is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = null
		card_play_btn.disabled = true
		_refresh_local_skill_buttons(my_seat)
		return
	if is_targeting_co_bien:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [CƠ BIẾN] hãy chọn 1 lá bài Đen."
			return
		var cb_card = _get_card_info_from_ui(selected_card_ui)
		if not _is_black_card(cb_card):
			desc_text.text = "⚠️ [CƠ BIẾN] chỉ chọn lá bài Đen."
			return
		NetworkClient.send_use_skill("Cơ Biến", 0, str(cb_card.get("id", "")))
		if selected_card_ui.has_meta("hung_suc_equipped_preview"):
			_clear_hung_suc_equipped_weapon_previews()
		else:
			_discard_player_card(selected_card_ui)
		is_targeting_co_bien = false
		if is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = null
		card_play_btn.disabled = true
		_refresh_local_skill_buttons(my_seat)
		return
	if is_targeting_binh_san:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui) or selected_target_seat <= 0:
			desc_text.text = "⚠️ [BÌNH SẠN] cần chọn 1 trang bị để bỏ và 1 mục tiêu."
			return
		var binh_san_cost_info := _get_card_info_from_ui(selected_card_ui)
		var binh_san_cost_id := str(binh_san_cost_info.get("id", ""))
		if not is_network_mode:
			var target_gen: Dictionary = generals_data.get(selected_target_seat, {})
			if target_gen.is_empty() or not bool(target_gen.get("is_alive", false)):
				desc_text.text = "⚠️ [BÌNH SẠN] mục tiêu không hợp lệ."
				return
			if not _has_cards_in_play(target_gen):
				desc_text.text = "⚠️ Mục tiêu không có bài trong vùng chơi để Bình Sạn!"
				return
			if selected_card_ui.has_meta("hung_suc_equipped_preview"):
				var local_owner = generals_data.get(my_seat, {})
				var removed_name := str(binh_san_cost_info.get("name", ""))
				for slot in ["equipped_weapon", "equipped_armor", "equipped_def_horse", "equipped_off_horse", "equipped_treasure"]:
					if str(local_owner.get(slot, "")) == removed_name:
						local_owner[slot] = ""
						var slot_type := "treasure" if slot == "equipped_treasure" else ("armor" if slot == "equipped_armor" else ("def_horse" if slot == "equipped_def_horse" else ("off_horse" if slot == "equipped_off_horse" else "weapon")))
						if local_owner.has("avatar_node") and is_instance_valid(local_owner["avatar_node"]):
							local_owner["avatar_node"].set_equipment(slot_type, "", "")
							if slot == "equipped_treasure": local_owner["avatar_node"].set_skill("")
						break
				var eq_cards = local_owner.get("equipment_cards", [])
				for eq_i in range(eq_cards.size() - 1, -1, -1):
					if str(eq_cards[eq_i].get("id", "")) == binh_san_cost_id or str(eq_cards[eq_i].get("name", "")) == removed_name:
						eq_cards.remove_at(eq_i)
						break
				_clear_hung_suc_equipped_weapon_previews()
			else:
				_discard_player_card(selected_card_ui)
			var binh_san_target_seat := selected_target_seat
			is_targeting_binh_san = false
			selected_card_ui = null
			selected_target_seat = -1
			_refresh_local_skill_buttons(my_seat)
			card_play_btn.disabled = true
			_show_card_pick_modal(false, binh_san_target_seat, {"effectType": "BINH_SAN", "cardName": "Bình Sạn"})
			return
		NetworkClient.send_use_skill("Bình Sạn", selected_target_seat, binh_san_cost_id)
		var binh_san_cost = selected_card_ui
		if binh_san_cost.has_meta("hung_suc_equipped_preview"):
			_clear_hung_suc_equipped_weapon_previews()
		else:
			_discard_player_card(binh_san_cost)
		is_targeting_binh_san = false
		if is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = null
		selected_target_seat = -1
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.disabled = true
		return
	if is_targeting_tau_vi:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [TẨU VI] hãy chọn 1 trang bị trên tay hoặc đang mang để bỏ."
			return
		var tau_vi_card = _get_card_info_from_ui(selected_card_ui)
		if int(tau_vi_card.get("cat", tau_vi_card.get("category", -1))) != 1:
			desc_text.text = "⚠️ [TẨU VI] chỉ được chọn trang bị."
			return
		var tau_vi_token := "EQUIPMENT:%s" % str(tau_vi_card.get("id", ""))
		if not selected_card_ui.has_meta("tau_vi_equipped_preview"):
			var hand_index := 0
			for child in hand_container.get_children():
				if child == selected_card_ui:
					break
				if child != exit_battle_btn and not child.has_meta("song_cung_equipped_preview") and not child.has_meta("hung_suc_equipped_preview") and not child.has_meta("trao_bao_equipped_preview") and not child.has_meta("tran_thu_equipped_preview") and not child.has_meta("tau_vi_equipped_preview"):
					hand_index += 1
			tau_vi_token = "HAND:%d" % hand_index
		if not is_network_mode:
			var local_owner = generals_data.get(my_seat, {})
			if selected_card_ui.has_meta("tau_vi_equipped_preview"):
				var removed_name := str(tau_vi_card.get("name", ""))
				for slot in ["equipped_weapon", "equipped_armor", "equipped_def_horse", "equipped_off_horse", "equipped_treasure"]:
					if str(local_owner.get(slot, "")) == removed_name:
						local_owner[slot] = ""
						var slot_type := "treasure" if slot == "equipped_treasure" else ("armor" if slot == "equipped_armor" else ("def_horse" if slot == "equipped_def_horse" else ("off_horse" if slot == "equipped_off_horse" else "weapon")))
						local_owner["avatar_node"].set_equipment(slot_type, "", "")
						if slot == "equipped_treasure": local_owner["avatar_node"].set_skill("")
						break
				_clear_tau_vi_equipped_previews()
			else:
				_discard_player_card(selected_card_ui)
			_trigger_local_cat_cu(my_seat, "Tẩu Vi Thượng Sách")
			for _i in range(2):
				_add_card_to_player_hand(_draw_card_from_pile())
			is_targeting_tau_vi = false
			selected_card_ui = null
			card_play_btn.visible = false
			_animate_showcase_card("Tẩu Vi Thượng Sách", "Bỏ 1 Trang bị của mình để rút 2 lá.")
			return
		NetworkClient.send_respond_action(true, "", tau_vi_token)
		is_targeting_tau_vi = false
		if selected_card_ui.has_meta("tau_vi_equipped_preview"):
			_clear_tau_vi_equipped_previews()
		else:
			_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		return
	if is_targeting_tay_phu:
		if selected_two_card_skill_nodes.size() != 2 or selected_target_seat <= 0:
			desc_text.text = "⚠️ [TÂY PHU] cần chọn đúng 2 lá trên tay và 1 mục tiêu."
			return
		var tay_ids: Array[String] = []
		for card_node in selected_two_card_skill_nodes:
			tay_ids.append(str(_get_card_info_from_ui(card_node).get("id", "")))
		NetworkClient.send_use_skill("Tây Phu", selected_target_seat, "|".join(tay_ids))
		is_targeting_tay_phu = false
		for card_node in selected_two_card_skill_nodes:
			if is_instance_valid(card_node): card_node.set_selected(false)
		selected_two_card_skill_nodes.clear()
		selected_target_seat = -1
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_AN_TICH" and current_waiting_seat == my_seat:
		NetworkClient.send_respond_action(false, "")
		return
	if current_server_phase == "AWAIT_KHOAN_HOA" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0:
			desc_text.text = "⚠️ [KHOAN HÒA] cần chọn 1 người khác."
			return
		NetworkClient.send_use_skill("Khoan Hòa", selected_target_seat)
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_XUNG_VUONG_TARGET" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0:
			desc_text.text = "⚠️ [XƯNG VƯƠNG] cần chọn 1 người khác."
			return
		NetworkClient.send_respond_action(true, str(selected_target_seat))
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_AN_DAN_DUEL" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0 or selected_target_seat == my_seat:
			desc_text.text = "⚠️ [AN DÂN] cần chọn 1 mục tiêu khác."
			return
		NetworkClient.send_respond_action(true, str(selected_target_seat))
		card_play_btn.disabled = true
		return
	if is_targeting_dan_cau:
		if selected_card_ui == null or selected_target_seat <= 0 or dan_cau_forced_target_seat <= 0:
			desc_text.text = "⚠️ Dẫn Cầu cần chọn 1 lá và 2 mục tiêu."
			return
		var dan_card_id = str(_get_card_info_from_ui(selected_card_ui).get("id", ""))
		NetworkClient.send_use_skill("Dẫn Cầu", selected_target_seat, dan_card_id + "|" + str(dan_cau_forced_target_seat))
		is_targeting_dan_cau = false
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = null
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		if dan_cau_forced_target_seat > 0 and generals_data.has(dan_cau_forced_target_seat):
			generals_data[dan_cau_forced_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		dan_cau_forced_target_seat = -1
		card_play_btn.disabled = true
		card_play_btn.visible = false
		return
	if is_targeting_thuy_chien:
		if selected_card_ui == null or selected_target_seat <= 0:
			desc_text.text = "⚠️ Thủy Chiến cần chọn 1 lá và mục tiêu."
			return
		var tgt_gen = generals_data.get(selected_target_seat, {})
		if _hero_has_skill(tgt_gen, "thuy_chien"):
			desc_text.text = "⚠️ %s có kỹ năng [Thủy Chiến], không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng!" % tgt_gen.get("name", "Mục tiêu")
			return
		NetworkClient.send_use_skill("Thủy Chiến", selected_target_seat, str(_get_card_info_from_ui(selected_card_ui).get("id", "")))
		is_targeting_thuy_chien = false
		return
	if is_targeting_coc_ngam:
		if selected_card_ui == null or selected_target_seat <= 0:
			desc_text.text = "⚠️ [CỌC NGẦM] cần chọn 1 lá bài Đen và 1 mục tiêu."
			return
		var coc_card_info := _get_card_info_from_ui(selected_card_ui)
		if _get_card_color(str(coc_card_info.get("suit", ""))) != "BLACK":
			desc_text.text = "⚠️ [CỌC NGẦM] chỉ dùng được lá bài Đen."
			return
		if _calculate_distance(my_seat, selected_target_seat) > _get_attack_range(my_seat):
			desc_text.text = "⚠️ [CỌC NGẦM] mục tiêu ngoài tầm đánh."
			return
		NetworkClient.send_use_skill("Cọc Ngầm", selected_target_seat, str(coc_card_info.get("id", "")))
		is_targeting_coc_ngam = false
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.disabled = true
		return
	if is_targeting_van_an or is_targeting_cai_cach:
		if selected_two_card_skill_nodes.size() != 2:
			desc_text.text = "⚠️ Cần chọn đúng 2 lá bài."
			return
		if is_targeting_van_an and selected_target_seat <= 0:
			desc_text.text = "⚠️ [VẠN AN] cần chọn 1 người chơi khác."
			return
		if is_targeting_van_an:
			var tgt_gen = generals_data.get(selected_target_seat, {})
			if _hero_has_skill(tgt_gen, "thuy_chien"):
				desc_text.text = "⚠️ %s có kỹ năng [Thủy Chiến], không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng!" % tgt_gen.get("name", "Mục tiêu")
				return
		var skill_card_ids: Array[String] = []
		for card_node in selected_two_card_skill_nodes:
			skill_card_ids.append(str(_get_card_info_from_ui(card_node).get("id", "")))
		if is_network_mode:
			NetworkClient.send_use_skill("Vạn An" if is_targeting_van_an else "Cải Cách", selected_target_seat if is_targeting_van_an else 0, "|".join(skill_card_ids))
		else:
			if is_targeting_van_an:
				_execute_local_van_an(selected_target_seat, selected_two_card_skill_nodes.duplicate())
		is_targeting_van_an = false
		is_targeting_cai_cach = false
		_clear_hung_suc_equipped_weapon_previews()
		selected_two_card_skill_nodes.clear()
		card_play_btn.disabled = true
		_refresh_local_skill_buttons(my_seat)
		return
	if current_server_phase == "AWAIT_DA_TRACH_DISCARD" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [DẠ TRẠCH] hãy chọn 1 lá trên tay."
			return
		NetworkClient.send_respond_action(true, str(_get_card_info_from_ui(selected_card_ui).get("id", "")))
		card_play_btn.disabled = true
		return
	if current_server_phase in ["AWAIT_AN_DAN", "AWAIT_HOA_DAN", "AWAIT_DUNG_NUOC", "AWAIT_HAN_LAM", "AWAIT_TRUNG_KIEN", "AWAIT_TRU_QUAN", "AWAIT_TRUNG_TIET", "AWAIT_CAN_VE", "AWAIT_HICH_NGHIA_REVIVE"] and current_waiting_seat == my_seat:
		NetworkClient.send_respond_action(true, "")
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_COT_KINH_TARGET" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0 or selected_target_seat == my_seat:
			desc_text.text = "⚠️ [CỘT KINH] hãy chọn 1 người chơi khác."
			return
		NetworkClient.send_respond_action(true, str(selected_target_seat))
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_THU_PHUC" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0 or selected_target_seat == my_seat:
			desc_text.text = "⚠️ [THU PHỤC] hãy chọn 1 người chơi có số Máu không ít hơn bạn."
			return
		NetworkClient.send_respond_action(true, "", "", [], selected_target_seat)
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_PHO_TA" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0 or selected_target_seat == my_seat:
			desc_text.text = "⚠️ [PHÒ TÁ] hãy chọn 1 người chơi khác để nhận bài."
			return
		NetworkClient.send_respond_action(true, "", "", [], selected_target_seat)
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_THAN_CHINH_LE_HOAN" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [THÂN CHINH] hãy chọn 1 lá bài trên tay để giao cho Lê Hoàn."
			return
		NetworkClient.send_respond_action(true, str(_get_card_info_from_ui(selected_card_ui).get("id", "")))
		card_play_btn.disabled = true
	if current_server_phase == "AWAIT_TRAO_BAO_EQUIP" and current_waiting_seat == my_seat:
		NetworkClient.send_respond_action(true, "")
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_NHIEP_CHINH" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [NHIẾP CHÍNH] hãy chọn 1 lá bài trên tay để đấu điểm."
			return
		if selected_target_seat <= 0 or selected_target_seat == my_seat:
			desc_text.text = "⚠️ [NHIẾP CHÍNH] hãy chọn 1 người chơi khác để đấu điểm."
			return
		var card_id_to_send := str(_get_card_info_from_ui(selected_card_ui).get("id", ""))
		NetworkClient.send_respond_action(true, card_id_to_send, "", [], selected_target_seat)
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_NHIEP_CHINH_DUEL_OPPONENT" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [NHIẾP CHÍNH] hãy chọn 1 lá bài trên tay để ra đấu điểm."
			return
		var card_id_to_send := str(_get_card_info_from_ui(selected_card_ui).get("id", ""))
		NetworkClient.send_respond_action(true, card_id_to_send)
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_NHIEP_CHINH_HEAL" and current_waiting_seat == my_seat:
		if selected_target_seat <= 0:
			desc_text.text = "⚠️ [NHIẾP CHÍNH] hãy chọn 1 người đang mất máu để hồi 1 Máu."
			return
		NetworkClient.send_respond_action(true, "", "", [], selected_target_seat)
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_KHOI_BINH" and current_waiting_seat == my_seat:
		NetworkClient.send_respond_action(true, "")
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_VAN_SACH" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [VĂN SÁCH] hãy chọn 1 lá trên tay để bỏ."
			return
		var discard_id = str(_get_card_info_from_ui(selected_card_ui).get("id", ""))
		NetworkClient.send_respond_action(true, discard_id, "DRAW", [], 0, {"choice": "DRAW"})
		card_play_btn.disabled = true
		hich_recast_btn.disabled = true
		return
	if current_server_phase == "AWAIT_CAN_GIAN" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [CAN GIÁN] hãy chọn 1 lá bài màu ĐỎ trên tay để bỏ."
			return
		var c_info = _get_card_info_from_ui(selected_card_ui)
		var suit = str(c_info.get("suit", ""))
		if _get_card_color(suit) != "RED":
			desc_text.text = "⚠️ [CAN GIÁN] chỉ chấp nhận lá bài màu Đỏ."
			return
		NetworkClient.send_respond_action(true, str(c_info.get("id", "")))
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_THU_PHAP_DISCARD" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [THỦ PHÁP] hãy chọn 1 lá bài trên tay để bỏ."
			return
		var c_info = _get_card_info_from_ui(selected_card_ui)
		var c_id = str(c_info.get("id", ""))
		NetworkClient.send_respond_action(true, c_id)
		card_play_btn.disabled = true
		return
	if huynh_truong_pending:
		if selected_target_seat <= 0 or selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [HUYNH TRƯỞNG] cần chọn một người khác và 1 lá bài."
			return
		NetworkClient.send_use_skill("Huynh Trưởng", selected_target_seat, str(_get_card_info_from_ui(selected_card_ui).get("id", "")))
		card_play_btn.disabled = true
		return
	if is_targeting_bat_na:
		if selected_target_seat <= 0 or selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [BÁT NẠ] cần chọn 1 lá bài và 1 mục tiêu."
			return
		var bat_na_card = _get_card_info_from_ui(selected_card_ui)
		var card_cat = int(bat_na_card.get("cat", -1))
		var card_sub = int(bat_na_card.get("sub", -1))
		var is_weapon = (card_cat == 1 and card_sub == 6)
		if not is_weapon and _calculate_distance(my_seat, selected_target_seat) > _get_attack_range(my_seat):
			desc_text.text = "⚠️ [BÁT NẠ] mục tiêu ngoài tầm đánh (chỉ bài Vũ Khí mới không giới hạn khoảng cách)."
			return
		NetworkClient.send_use_skill("Bát Nạ", selected_target_seat, str(bat_na_card.get("id", "")))
		is_targeting_bat_na = false
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.disabled = true
		return
	if is_targeting_dinh_quoc:
		if selected_target_seat <= 0 or selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [ĐỊNH QUỐC] cần chọn 1 lá bài Đen và 1 mục tiêu."
			return
		var dq_card = _get_card_info_from_ui(selected_card_ui)
		if _get_card_color(str(dq_card.get("suit", ""))) != "BLACK":
			desc_text.text = "⚠️ [ĐỊNH QUỐC] chỉ dùng được lá bài Đen."
			return
		NetworkClient.send_use_skill("Định Quốc", selected_target_seat, str(dq_card.get("id", "")))
		is_targeting_dinh_quoc = false
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.disabled = true
		return
	if is_targeting_trao_bao:
		if selected_target_seat <= 0 or selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [TRAO BÀO] cần chọn 1 trang bị và 1 mục tiêu."
			return
		var tb_card = _get_card_info_from_ui(selected_card_ui)
		var is_tb_eq = int(tb_card.get("cat", tb_card.get("category", -1))) == 1 or selected_card_ui.has_meta("trao_bao_equipped_preview") or selected_card_ui.has_meta("hung_suc_equipped_preview")
		if not is_tb_eq:
			desc_text.text = "⚠️ [TRAO BÀO] chỉ trao được lá Trang Bị trên tay hoặc đang đeo."
			return
		var card_id_to_send := str(tb_card.get("id", ""))
		if is_network_mode:
			NetworkClient.send_use_skill("Trao Bào", selected_target_seat, card_id_to_send)
		else:
			_execute_local_trao_bao(selected_target_seat, selected_card_ui, tb_card)
		is_targeting_trao_bao = false
		_clear_trao_bao_equipped_previews()
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		selected_card_ui = null
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.disabled = true
		return

	if is_targeting_dinh_trieu:
		if selected_target_seat <= 0 or selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [ĐỊNH TRIỀU] cần chọn 1 lá Bài Cẩm Nang và 1 người chơi nhận bài."
			return
		var dt_card = _get_card_info_from_ui(selected_card_ui)
		var is_dt_scroll = int(dt_card.get("cat", dt_card.get("category", -1))) in [2, 3] or _is_scroll_card_name(str(dt_card.get("name", "")))
		if not is_dt_scroll:
			desc_text.text = "⚠️ [ĐỊNH TRIỀU] chỉ đưa được lá Bài Cẩm Nang trên tay."
			return
		var card_id_to_send := str(dt_card.get("id", ""))
		if is_network_mode:
			NetworkClient.send_use_skill("Định Triều", selected_target_seat, card_id_to_send)
		else:
			_execute_local_dinh_trieu(selected_target_seat, selected_card_ui, dt_card)
		is_targeting_dinh_trieu = false
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		selected_card_ui = null
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.disabled = true
		return

	if is_targeting_chuyen_che:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui) or selected_target_seat <= 0 or selected_target_seat == my_seat:
			desc_text.text = "⚠️ [CHUYÊN CHẾ] cần chọn 1 lá bài trên tay và 1 người chơi có trang bị."
			return
		var cc_card_info = _get_card_info_from_ui(selected_card_ui)
		var cost_card_id := str(cc_card_info.get("id", ""))
		if cost_card_id.is_empty():
			cost_card_id = str(cc_card_info.get("name", ""))
		if cost_card_id.is_empty():
			desc_text.text = "⚠️ Không tìm thấy lá bài cần bỏ."
			return
		var cc_target_seat := selected_target_seat
		var tgt_g = generals_data.get(cc_target_seat, {})
		var has_eq = not str(tgt_g.get("equipped_weapon", "")).is_empty() \
			or not str(tgt_g.get("equipped_armor", "")).is_empty() \
			or not str(tgt_g.get("equipped_def_horse", "")).is_empty() \
			or not str(tgt_g.get("equipped_off_horse", "")).is_empty() \
			or not str(tgt_g.get("equipped_treasure", "")).is_empty() \
			or (tgt_g.get("equipment_cards", []) is Array and tgt_g.get("equipment_cards", []).size() > 0)
		if not has_eq:
			desc_text.text = "⚠️ %s không có trang bị nào để hủy." % tgt_g.get("name", "Người chơi")
			return

		var cost_node = selected_card_ui
		is_targeting_chuyen_che = false
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
		selected_card_ui = null
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.disabled = true
		card_play_btn.visible = false

		_show_card_pick_modal(false, cc_target_seat, {
			"effectType": "CHUYEN_CHE",
			"costCardId": cost_card_id,
			"costCardNode": cost_node,
			"targetSeat": cc_target_seat
		})
		return

	if is_targeting_hung_suc:
		if hung_suc_submission_pending:
			return
		if selected_target_seat <= 0 or selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [HÙNG SỨC] cần chọn 1 Vũ Khí và 1 mục tiêu trong Tầm 1."
			return
		var hung_card = _get_card_info_from_ui(selected_card_ui)
		if int(hung_card.get("cat", -1)) != 1 or int(hung_card.get("subType", -1)) != 6:
			desc_text.text = "⚠️ [HÙNG SỨC] chỉ bỏ được lá Vũ Khí trên tay hoặc đang đeo."
			return
		NetworkClient.send_use_skill("Hùng Sức", selected_target_seat, str(hung_card.get("id", "")))
		hung_suc_submission_pending = true
		card_play_btn.disabled = true
		card_play_btn.text = "💪 ĐANG KÍCH HOẠT HÙNG SỨC..."
		return
	if uat_khi_pending:
		if uat_khi_target_seat <= 0 or not generals_data.has(uat_khi_target_seat):
			desc_text.text = "⚠️ [UẤT KHÍ] hãy chọn một người còn sống."
			return
		var uat_target = generals_data[uat_khi_target_seat]
		if not uat_target.get("is_alive", false) or int(uat_target.get("hp", 0)) <= 0:
			desc_text.text = "⚠️ Mục tiêu [UẤT KHÍ] không hợp lệ."
			_clear_uat_khi_selection()
			return
		if is_network_mode:
			uat_khi_submission_pending = true
			card_play_btn.disabled = true
			NetworkClient.send_respond_action(true, str(uat_khi_target_seat))
		else:
			var max_hp = int(uat_target.get("max_hp", 3))
			uat_target["hp"] = min(max_hp, int(uat_target.get("hp", 1)) + 1)
			if uat_target.has("avatar_node") and is_instance_valid(uat_target["avatar_node"]):
				uat_target["avatar_node"].update_hp(uat_target["hp"], max_hp)
			for _d in range(2):
				var drawn_card = _draw_card_from_pile()
				if uat_khi_target_seat == my_seat:
					_add_card_to_player_hand(drawn_card)
				else:
					uat_target["hand_cards"].append(drawn_card)
					uat_target["hand_count"] = uat_target["hand_cards"].size()
					uat_target["avatar_node"].update_hand_count(uat_target["hand_count"])
				_animate_draw_to_seat(uat_khi_target_seat)
			_add_log("💢 [UẤT KHÍ] %s chọn %s: hồi 1 máu và rút 2 lá bài." % [generals_data[my_seat]["name"], uat_target["name"]])
			_clear_uat_khi_selection()
			uat_khi_pending = false
			current_waiting_seat = 0
			current_waiting_timer = 0.0
			card_play_btn.visible = false
			end_turn_btn.visible = false
			_show_dead_player_exit()
		return

	if is_targeting_trieu_dang:
		if selected_target_seat <= 0 or selected_target_seat == my_seat or not generals_data.has(selected_target_seat):
			desc_text.text = "⚠️ [TRIỀU DÂNG] hãy chọn một người khác có trang bị."
			return
		var trieu_target = generals_data[selected_target_seat]
		var target_has_equipment = not str(trieu_target.get("equipped_weapon", "")).is_empty() or not str(trieu_target.get("equipped_armor", "")).is_empty() or not str(trieu_target.get("equipped_def_horse", "")).is_empty() or not str(trieu_target.get("equipped_off_horse", "")).is_empty() or not str(trieu_target.get("equipped_treasure", "")).is_empty()
		if not target_has_equipment:
			desc_text.text = "⚠️ %s không còn trang bị để hủy." % trieu_target["name"]
			return
		var trieu_target_seat = selected_target_seat
		if generals_data.has(trieu_target_seat):
			generals_data[trieu_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		is_targeting_trieu_dang = false
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.visible = false
		if is_network_mode:
			NetworkClient.send_use_skill("Triều Dâng", trieu_target_seat)
		else:
			_show_card_pick_modal(false, trieu_target_seat, {"effectType": "TRIEU_DANG"})
		return

	if is_targeting_drum_skill:
		var drum_owner = generals_data.get(my_seat, {})
		if bool(drum_owner.get("diem_trong_used", false)) or ("DiemTrong" in (drum_owner.get("used_skills_keys", []) as Array)):
			desc_text.text = "⚠️ [ĐIỂM TRỐNG] chỉ dùng 1 lần mỗi lượt."
			_clear_treasure_targeting()
			return
		if selected_target_seat <= 0 or not generals_data.has(selected_target_seat):
			desc_text.text = "🥁 Vui lòng chọn 1 Tướng trên bàn để phát động Điểm Trống!"
			return
		_activate_drum_skill(selected_target_seat)
		return

	if is_targeting_ho_phu_skill:
		_activate_ho_phu_skill()
		return

	if not is_player_turn or selected_card_ui == null:
		return

	var c_info = _get_card_info_from_ui(selected_card_ui)
	var c_name = c_info.get("name", "")
	var c_id = c_info.get("id", c_name)
	last_played_card_info = c_info.duplicate()
	var played_cat = int(c_info.get("cat", -1))
	if played_cat in [2, 3] or _is_scroll_card_name(c_name):
		last_played_scroll_card = c_info.duplicate()

	var p_gen_play = generals_data.get(my_seat, {})
	var is_trac_lac_hero_play = _hero_has_skill(p_gen_play, "trac_lac") and int(p_gen_play.get("hp", 4)) <= 2
	var card_is_black_play = _is_black_card(c_info)
	var is_trac_lac_play = is_using_trac_lac or (is_trac_lac_hero_play and card_is_black_play and (c_name == "Đỡ" or card_play_btn.text.begins_with("🍶 UỐNG RƯỢU")))

	if is_trac_lac_play:
		if not card_is_black_play:
			desc_text.text = "⚠️ [TRÁC LẠC] chỉ dùng cho lá bài màu Đen!"
			return
		is_using_trac_lac = false
		if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
			NetworkClient.send_use_skill("Trác Lạc", 0, c_id)
		else:
			_execute_local_trac_lac(c_id, selected_card_ui, c_info)
		_clear_normal_hand_selection()
		_update_action_btn()
		_refresh_local_skill_buttons(my_seat)
		return

	var p_gen = generals_data[my_seat]
	var is_tien_thoai_hero = p_gen.get("hero_id", -1) == 47 or _hero_has_skill(p_gen, "tien_thoai")
	var is_coc_ngam_hero = _hero_has_skill(p_gen, "coc_ngam") and _get_card_color(c_info.get("suit", "")) == "BLACK"
	if "Trảm" in c_name or (c_name == "Đỡ" and is_tien_thoai_hero) or (c_name == "Đỡ" and is_coc_ngam_hero):
		if selected_target_seat <= 0 or not generals_data.has(selected_target_seat):
			desc_text.text = "⚠️ Vui lòng nhấp chọn 1 Tướng còn sống trên bàn để Trảm!"
			return
		var tgt = generals_data[selected_target_seat]
		var issue := _slash_target_issue(c_name, selected_target_seat)
		if not issue.is_empty():
			desc_text.text = issue
			return
		var da_trach_blocks = _is_da_trach_slash_blocked(selected_target_seat)
		if da_trach_blocks:
			if is_network_mode:
				card_play_btn.disabled = true
				card_play_btn.text = "🌙 ĐANG KIỂM TRA DẠ TRẠCH..."
				_broadcast_player_battle_action("PLAY_CARD", c_id, tgt["seat"], my_seat)
			else:
				_show_hero_skill(tgt["seat"], "Dạ Trạch")
				desc_text.text = "🌙 [DẠ TRẠCH] %s không thể trở thành mục tiêu của Trảm khi không có bài trên tay." % tgt["name"]
			return

		var max_slashes = _get_max_slashes_allowed(p_gen)
		# Network server owns the Slash limit; local cached counters must not block Bát Nạ follow-ups.
		if not is_network_mode and slashes_used_this_turn >= max_slashes:
			desc_text.text = "⚠️ Bạn đã hết số lần Trảm trong lượt này!"
			return
		if _offer_lien_chau_after_first_target():
			return

		if not is_network_mode and generals_data.has(my_seat) and generals_data[my_seat].get("has_bai_coc", false):
			if not await _resolve_local_bai_coc_action(my_seat, my_seat):
				_discard_player_card(selected_card_ui)
				selected_card_ui = null
				card_play_btn.visible = false
				_reset_player_turn_timer()
				return
		elif is_network_mode and p_gen.get("has_bai_coc", false):
			# Máy chủ sẽ trả về phán xét trước PLAY_SLASH; không phát hiệu ứng Trảm lạc quan trước đó.
			var lien_targets: Array = [tgt["seat"]]
			var lien_cost_id := ""
			if lien_chau_target_seat > 0 and lien_chau_cost_card and is_instance_valid(lien_chau_cost_card):
				lien_targets.append(lien_chau_target_seat)
				lien_cost_id = str(_get_card_info_from_ui(lien_chau_cost_card).get("id", ""))
				_discard_player_card(lien_chau_cost_card)
			_clear_lien_chau_selection()
			_discard_player_card(selected_card_ui)
			selected_card_ui = null
			card_play_btn.visible = false
			_reset_player_turn_timer()
			_broadcast_player_battle_action("PLAY_CARD", c_id, tgt["seat"], my_seat, 0, lien_targets, false, lien_cost_id)
			desc_text.text = "🪵 Đang phán xét [Bãi Cọc Bạch Đằng] trước khi tung Trảm..."
			return

		# Chỉ tiêu lượt Trảm và hiệu lực Hủ Rượu sau khi Bãi Cọc đã phán xét xong.
		var slash_dmg = 1
		var is_wine = is_wine_buff_active
		if is_wine_buff_active:
			slash_dmg += 1
			is_wine_buff_active = false
		var elem = "NORMAL"
		if "Hỏa" in c_name or p_gen.get("equipped_weapon", "") == "Hỏa Mai Tây Sơn": elem = "FIRE"
		elif "Thủy" in c_name or "Lôi" in c_name or is_coc_ngam_hero: elem = "WATER" # Accept old card names.
		slashes_used_this_turn += 1
		var lien_targets: Array = [tgt["seat"]]
		var lien_cost_id := ""
		if lien_chau_target_seat > 0 and lien_chau_cost_card and is_instance_valid(lien_chau_cost_card):
			lien_targets.append(lien_chau_target_seat)
			lien_cost_id = str(_get_card_info_from_ui(lien_chau_cost_card).get("id", ""))
			_discard_player_card(lien_chau_cost_card)
		_clear_lien_chau_selection()
		if not is_network_mode and _hero_has_skill(p_gen, "phu_tran") and str(p_gen.get("equipped_weapon", "")).is_empty():
			for _d in range(3):
				_add_card_to_player_hand(_draw_card_from_pile())
			_add_log("🏹 [PHÙ TRẤN] %s không đeo vũ khí, rút 3 lá khi dùng Trảm." % p_gen["name"])

		var can_pha_tong: bool = _hero_has_skill(p_gen, "pha_tong") or int(p_gen.get("hero_id", 0)) == 35 or "Lê Hoàn" in str(p_gen.get("name", ""))
		var slash_rank = int(c_info.get("rank", 0))
		var pha_tong_options: Array = []
		if can_pha_tong and slash_rank > 0:
			for child in hand_container.get_children():
				if child == selected_card_ui:
					continue
				var cand_info = _get_card_info_from_ui(child)
				var cand_rank = int(cand_info.get("rank", 0))
				if cand_rank > 0 and cand_rank < slash_rank:
					pha_tong_options.append({
						"card": cand_info,
						"id": str(cand_info.get("id", "")),
						"name": str(cand_info.get("name", "Bài")),
						"rank": cand_rank,
						"suit": str(cand_info.get("suit", ""))
					})

		if not pha_tong_options.is_empty():
			pending_pha_tong_data = {
				"targetSeat": tgt["seat"],
				"slashCardUi": selected_card_ui,
				"cardInfo": c_info,
				"lienTargets": lien_targets,
				"lienCostId": lien_cost_id,
				"isWine": is_wine,
				"slashDmg": slash_dmg,
				"elem": elem
			}
			_show_card_pick_modal(false, tgt["seat"], {
				"effectType": "PHA_TONG",
				"slashRank": slash_rank,
				"options": pha_tong_options
			})
			return

		_execute_slash_attack_action(tgt["seat"], selected_card_ui, c_info, lien_targets, lien_cost_id, is_wine, slash_dmg, elem, "", null)

	elif c_name == "Bánh Chưng":
		p_gen = generals_data[my_seat]
		if p_gen["hp"] >= p_gen["max_hp"]:
			desc_text.text = "⚠️ Máu của bạn đã đầy (%d/%d)!" % [p_gen["hp"], p_gen["max_hp"]]
			return
		recent_heal_seats[my_seat] = Time.get_ticks_msec()
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		p_gen["hp"] = min(p_gen["max_hp"], p_gen["hp"] + 1)
		if p_gen.has("avatar_node") and is_instance_valid(p_gen["avatar_node"]):
			p_gen["avatar_node"].update_hp(p_gen["hp"], p_gen["max_hp"])
		_broadcast_player_battle_action("PLAY_CARD", c_id, my_seat)
		_animate_showcase_card(c_name, "Bạn ăn Bánh Chưng hồi 1 Máu!", c_info)
		_add_log("🍲 Bạn hồi phục 1 Máu bằng [Bánh Chưng] (%d/%d)." % [p_gen["hp"], p_gen["max_hp"]])
		desc_text.text = "🍲 Đã dùng [Bánh Chưng] hồi 1 Máu (%d/%d)!" % [p_gen["hp"], p_gen["max_hp"]]
		if DailyQuestSystem:
			DailyQuestSystem.record_progress("heal", 1)

	elif c_name == "Hủ Rượu":
		var can_unlimited_wine = _hero_has_skill(generals_data.get(my_seat, {}), "bao_no")
		if wine_used_this_turn and not can_unlimited_wine:
			desc_text.text = "⚠️ Mỗi lượt chỉ được dùng 1 Hủ Rượu để tăng sát thương."
			return
		is_wine_buff_active = true
		wine_used_this_turn = true
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, my_seat)
		_animate_showcase_card(c_name, "Bạn uống Hủ Rượu (+1 Sát Thương)!", c_info)
		_add_log("🍶 Bạn đã uống [Hủ Rượu], đòn Trảm kế tiếp được +1 Sát Thương!")

	elif c_name == "Xích Tâm Tỏa":
		var is_chain_recast = selected_chain_seats.is_empty()
		var target_seats_list = selected_chain_seats.duplicate()
		if not target_seats_list.is_empty():
			_play_smart_card_rays(c_name, my_seat, target_seats_list, selected_card_ui)

		var c_to_discard = selected_card_ui
		_discard_player_card(c_to_discard)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()

		if is_chain_recast:
			_animate_showcase_card(c_name, "Đổi lá để rút 1 lá mới!", c_info)
			_add_log("🔄 Bạn đổi [Xích Tâm Tỏa] để rút 1 lá bài.")
		else:
			_animate_showcase_card(c_name, "Đổi trạng thái xích cho %d tướng!" % target_seats_list.size(), c_info)

		for s in target_seats_list:
			if generals_data.has(s) and generals_data[s]["is_alive"]:
				var g = generals_data[s]
				g["is_chained"] = !g.get("is_chained", false)
				if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
					g["avatar_node"].set_chained(g["is_chained"])
				var act_str = "trói vào Xích Liên Hoàn" if g["is_chained"] else "gỡ Xích Liên Hoàn"
				_add_log("⛓️ [XÍCH TÂM TỎA]: Đã %s cho <b>%s</b> (Ghế %d)!" % [act_str, g["name"], s])

		var seat1 = target_seats_list[0] if target_seats_list.size() > 0 else 0
		var seat2 = target_seats_list[1] if target_seats_list.size() > 1 else 0

		_broadcast_player_battle_action("PLAY_CARD", c_id, seat1, my_seat, seat2, target_seats_list, is_chain_recast)
		if not is_chain_recast and target_seats_list.size() == 1 and not is_network_mode:
			_trigger_local_cat_cu(my_seat, c_name)
		if is_chain_recast and not is_network_mode:
			_add_card_to_player_hand(_draw_card_from_pile())

		selected_chain_seats.clear()
		_update_chain_target_highlights()
		return

	elif c_name == "Dụng Binh Như Thần":
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, my_seat)
		_animate_showcase_card(c_name, "Rút ngay bài!", c_info)
		_add_log("📜 Bạn thi triển [Dụng Binh Như Thần]!")
		if not is_network_mode:
			_trigger_local_cat_cu(my_seat, c_name)
			var p_gen_db = generals_data.get(my_seat, {})
			var draw_num = 3 if p_gen_db.get("hero_id", 0) == 68 else 2
			for k in range(draw_num):
				var c_draw = _draw_card_from_pile()
				_add_card_to_player_hand(c_draw)

	elif c_name in CARD_REMOVAL_SCROLLS:
		var issue := _removal_target_issue(c_name, selected_target_seat)
		if not issue.is_empty():
			_reject_scroll_target(issue)
			return
		if is_network_mode:
			_submit_target_scroll(c_info, selected_target_seat)
		else:
			_trigger_local_cat_cu(my_seat, c_name)
			_show_card_pick_modal(c_name == "Đột Kích Trộm Lương", selected_target_seat)
		return

	elif c_name == "Diệu Kế Phá Mưu":
		desc_text.text = "⚠️ Diệu Kế Phá Mưu chỉ được dùng khi bảng phản ứng đang hỏi."
		return

	elif c_name == "Giặc Tới":
		_play_smart_card_rays(c_name, my_seat, _get_aoe_ray_targets(my_seat), selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice("Giặc Tới")
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, 0)
		_animate_showcase_card(c_name, "Giặc Tới: Toàn bộ người chơi khác phải đánh 1 Trảm!", c_info)
		_add_log("🪵 Bạn phát động [Giặc Tới]! Toàn bộ người chơi khác phải đánh 1 lá Trảm hoặc mất 1 Máu.")
		desc_text.text = "🪵 Đã phát động [Giặc Tới]! Đang chờ người chơi khác phản hồi..."
		if not is_network_mode:
			_execute_aoe_attack(my_seat, "Giặc Tới", "Trảm")

	elif c_name == "Mưa Tên Liên Châu":
		_play_smart_card_rays(c_name, my_seat, _get_aoe_ray_targets(my_seat), selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice("Mưa Tên Liên Châu")
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, 0)
		_animate_showcase_card(c_name, "Mưa Tên Liên Châu: Toàn bộ người chơi khác phải đánh 1 Đỡ!", c_info)
		_add_log("🏹 Bạn thi triển [Mưa Tên Liên Châu]! Toàn bộ người chơi khác phải đánh 1 lá Đỡ hoặc mất 1 Máu.")
		desc_text.text = "🏹 Đã thi triển [Mưa Tên Liên Châu]! Đang chờ người chơi khác phản hồi..."
		if not is_network_mode:
			_execute_aoe_attack(my_seat, "Mưa Tên Liên Châu", "Đỡ")

	elif c_name == "Huyết Chiến":
		if selected_target_seat <= 0 or not generals_data.has(selected_target_seat):
			desc_text.text = "⚠️ Vui lòng nhấp chọn 1 Tướng trên bàn để Huyết Chiến!"
			return
		if selected_target_seat == my_seat:
			desc_text.text = "⚠️ Không thể tự Huyết Chiến chính mình!"
			return
		var tgt = generals_data[selected_target_seat]
		if not tgt["is_alive"]:
			desc_text.text = "⚠️ Mục tiêu đã tử trận!"
			return
		_play_smart_card_rays(c_name, my_seat, [tgt["seat"]], selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice("Huyết Chiến")
		AudioManager.play_slash()
		_broadcast_player_battle_action("PLAY_CARD", c_id, tgt["seat"])
		_animate_showcase_card(c_name, "Bạn huyết chiến %s!" % tgt["name"], c_info)
		_add_log("⚔️ Bạn phát động [Huyết Chiến] lên %s (Ghế %d)!" % [tgt["name"], tgt["seat"]])
		desc_text.text = "⚔️ Đã phát động [Huyết Chiến] lên %s! Đang chờ phản hồi..." % tgt["name"]
		if not is_network_mode:
			_trigger_local_cat_cu(my_seat, c_name)
			_execute_duel(my_seat, selected_target_seat)

	elif c_name == "Bãi Cọc Bạch Đằng":
		if selected_target_seat <= 0 or not generals_data.has(selected_target_seat):
			desc_text.text = "⚠️ Vui lòng chọn 1 Tướng trên bàn để gài [Bãi Cọc Bạch Đằng]!"
			return
		if selected_target_seat == my_seat:
			desc_text.text = "⚠️ Không thể tự gài Bãi Cọc Bạch Đằng lên mình!"
			return
		var trap_target = generals_data[selected_target_seat]
		_play_smart_card_rays(c_name, my_seat, [trap_target["seat"]], selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, trap_target["seat"])
		_animate_showcase_card(c_name, "Bạn gài [Bãi Cọc Bạch Đằng] lên %s!" % trap_target["name"], c_info)
		_add_log("🪵 Bạn gài [Bãi Cọc Bạch Đằng] lên %s. Lần Trảm hoặc dùng Chiến Mã kế tiếp sẽ bị phán xét 1 lần, sau đó Bãi Cọc rời đi." % trap_target["name"])
		trap_target["has_bai_coc"] = true
		trap_target["bai_coc_caster_seat"] = my_seat
		trap_target["bai_coc_judgement_count"] = 0
		if trap_target.has("avatar_node") and is_instance_valid(trap_target["avatar_node"]):
			trap_target["avatar_node"].set_delayed_trick("bai_coc", true)

	elif c_name == "Thủy Triều Rút":
		if selected_target_seat <= 0 or not generals_data.has(selected_target_seat) or selected_target_seat == my_seat:
			desc_text.text = "⚠️ Vui lòng chọn 1 Tướng khác để dùng Thủy Triều Rút!"
			return
		var tide_target = generals_data[selected_target_seat]
		if not tide_target.get("is_alive", false) or int(tide_target.get("hand_count", 0)) <= 0:
			desc_text.text = "⚠️ Mục tiêu Thủy Triều Rút phải còn sống và có ít nhất 1 lá trên tay!"
			return
		_play_smart_card_rays(c_name, my_seat, [tide_target["seat"]], selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		_broadcast_player_battle_action("PLAY_CARD", c_id, tide_target["seat"])
		AudioManager.play_voice(c_name)
		_animate_showcase_card(c_name, "Bạn dùng [Thủy Triều Rút] lên %s!" % tide_target["name"], c_info)
		_add_log("🌊 Bạn dùng [Thủy Triều Rút] lên %s." % tide_target["name"])
		if not is_network_mode:
			_trigger_local_cat_cu(my_seat, c_name)
			await _resolve_local_thuy_trieu_rut(my_seat, tide_target["seat"])

	elif c_name == BORROW_SWORD:
		var issue := _sword_victim_issue(borrow_sword_owner_seat, borrow_sword_target_seat)
		if not issue.is_empty():
			_reject_scroll_target(issue)
			return
		var sword_owner: Dictionary = generals_data[borrow_sword_owner_seat]
		var forced_target: Dictionary = generals_data[borrow_sword_target_seat]
		if is_network_mode:
			_submit_target_scroll(c_info, borrow_sword_owner_seat, borrow_sword_target_seat)
			return
		_play_smart_card_rays("Trảm", sword_owner["seat"], [forced_target["seat"]])
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		_broadcast_player_battle_action("PLAY_CARD", c_id, sword_owner["seat"], my_seat, forced_target["seat"])
		AudioManager.play_voice(c_name)
		_animate_showcase_card(c_name, "Bạn mượn gươm của %s, buộc đánh %s!" % [sword_owner["name"], forced_target["name"]], c_info)
		_add_log("🗡️ Bạn mượn gươm của %s, chọn %s làm mục tiêu bị buộc Trảm." % [sword_owner["name"], forced_target["name"]])
		_clear_borrow_sword_targets()
		_trigger_local_cat_cu(my_seat, c_name)
		await _resolve_local_borrow_sword(my_seat, sword_owner["seat"], forced_target["seat"])

	elif c_name == "Khổ Nhục Kế":
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		_broadcast_player_battle_action("PLAY_CARD", c_id, 0)
		_animate_showcase_card(c_name, "Bạn nhận 1 sát thương rồi rút 3 lá!", c_info)
		if not is_network_mode:
			_trigger_local_cat_cu(my_seat, c_name)
			_apply_damage_to_general(my_seat, 1, my_seat)
			for _i in range(3):
				_add_card_to_player_hand(_draw_card_from_pile())

	elif c_name == "Tẩu Vi Thượng Sách":
		var has_hand_equipment := false
		for hand_card in hand_container.get_children():
			var hand_info = _get_card_info_from_ui(hand_card)
			if int(hand_info.get("cat", hand_info.get("category", -1))) == 1:
				has_hand_equipment = true
				break
		if str(generals_data[my_seat].get("equipped_weapon", "")).is_empty() and str(generals_data[my_seat].get("equipped_armor", "")).is_empty() and str(generals_data[my_seat].get("equipped_off_horse", "")).is_empty() and str(generals_data[my_seat].get("equipped_def_horse", "")).is_empty() and str(generals_data[my_seat].get("equipped_treasure", "")).is_empty() and not has_hand_equipment:
			desc_text.text = "⚠️ Cần có ít nhất 1 Trang bị để dùng Tẩu Vi Thượng Sách!"
			return
		if is_network_mode:
			is_targeting_tau_vi = true
			_discard_player_card(selected_card_ui)
			selected_card_ui = null
			card_play_btn.visible = true
			_reset_player_turn_timer()
			_broadcast_player_battle_action("PLAY_CARD", c_id, 0)
			_refresh_tau_vi_equipped_previews()
			_update_action_btn()
			return
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		is_targeting_tau_vi = true
		card_play_btn.visible = true
		_reset_player_turn_timer()
		_broadcast_player_battle_action("PLAY_CARD", c_id, 0)
		_refresh_tau_vi_equipped_previews()
		_update_action_btn()

	elif c_name == "Phủ Để Trừu Tân":
		if selected_target_seat <= 0 or selected_target_seat == my_seat or not generals_data.has(selected_target_seat):
			desc_text.text = "⚠️ Phủ Để Trừu Tân cần chọn 1 tướng khác có Trang bị!"
			return
		var phu_de_target = generals_data[selected_target_seat]
		if str(phu_de_target.get("equipped_weapon", "")).is_empty() and str(phu_de_target.get("equipped_armor", "")).is_empty() and str(phu_de_target.get("equipped_off_horse", "")).is_empty() and str(phu_de_target.get("equipped_def_horse", "")).is_empty() and str(phu_de_target.get("equipped_treasure", "")).is_empty():
			desc_text.text = "⚠️ Mục tiêu không có Trang bị để trả về tay!"
			return
		_play_smart_card_rays(c_name, my_seat, [selected_target_seat], selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		_broadcast_player_battle_action("PLAY_CARD", c_id, selected_target_seat)
		_animate_showcase_card(c_name, "Đưa 1 Trang bị của %s về tay họ." % phu_de_target["name"], c_info)
		if not is_network_mode:
			_trigger_local_cat_cu(my_seat, c_name)

	elif c_name == "Hịch Tướng Sĩ":
		if selected_target_seat <= 0 or selected_target_seat == my_seat or not generals_data.has(selected_target_seat) or not generals_data[selected_target_seat].get("is_alive", false):
			desc_text.text = "⚠️ Hịch Tướng Sĩ cần chọn đúng 1 người chơi khác còn sống!"
			return
		var hich_targets: Array = [selected_target_seat]
		_play_smart_card_rays(c_name, my_seat, hich_targets, selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		_broadcast_player_battle_action("PLAY_CARD", c_id, 0, my_seat, 0, hich_targets)
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_animate_showcase_card(c_name, "Bạn phát Hịch Tướng Sĩ!", c_info)
		_add_log("📣 Bạn phát [Hịch Tướng Sĩ]%s." % (" cùng %s" % generals_data[hich_targets[0]]["name"] if not hich_targets.is_empty() else ""))
		if not is_network_mode:
			_trigger_local_cat_cu(my_seat, c_name)
			_resolve_local_hich_tuong_si(hich_targets[0])

	elif c_name == "Mở Yến Tiệc":
		_play_smart_card_rays(c_name, my_seat, _get_aoe_ray_targets(my_seat), selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		_broadcast_player_battle_action("PLAY_CARD", c_id, 0)
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_animate_showcase_card(c_name, "Bạn mở Yến Tiệc cho toàn bàn!", c_info)
		_add_log("🍽️ Bạn dùng [Mở Yến Tiệc].")

	elif c_name in ["Trống Đồng Đông Sơn", "Hổ Phù Trần Triều"]:
		var drum_gen = generals_data[my_seat]
		drum_gen["equipped_treasure"] = c_name
		_record_local_equipment_card(c_info)
		if drum_gen.has("avatar_node") and is_instance_valid(drum_gen["avatar_node"]):
			drum_gen["avatar_node"].set_equipment("treasure", c_name, "K Đen")
			drum_gen["avatar_node"].set_skill("🥁 ĐIỂM TRỐNG" if c_name == "Trống Đồng Đông Sơn" else "🐯 HỔ PHÙ")
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		_broadcast_player_battle_action("PLAY_CARD", c_id, my_seat)
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_animate_showcase_card(c_name, "Bạn trang bị [Trống Đồng Đông Sơn]!", c_info)
		_add_log("🥁 Bạn trang bị [Trống Đồng Đông Sơn].")

	elif c_name == "Mở Kho Cứu Tế":
		_play_smart_card_rays(c_name, my_seat, _get_aoe_ray_targets(my_seat), selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice("Mở Kho Cứu Tế")
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, 0)
		_animate_showcase_card(c_name, "Mở kho phát bài cho tất cả người chơi!", c_info)
		_add_log("🌾 Bạn thi triển [Mở Kho Cứu Tế]! Chia bài cho toàn bộ người chơi còn sống.")
		if not is_network_mode:
			_execute_harvest(my_seat)

	elif _is_dai_hong_thuy_name(c_name):
		p_gen = generals_data[my_seat]
		p_gen["has_dai_hong_thuy"] = true
		p_gen["dai_hong_thuy_caster_seat"] = my_seat
		p_gen["has_lightning"] = true # Legacy state alias.
		if p_gen.has("avatar_node") and is_instance_valid(p_gen["avatar_node"]):
			p_gen["avatar_node"].set_delayed_trick("dai_hong_thuy", true)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, my_seat)
		_animate_showcase_card("Đại Hồng Thủy", "Bạn tự đặt [Đại Hồng Thủy] vào khu phán xét!", c_info)
		_add_log("🌊 Bạn đã đặt Cẩm Nang Trì Hoãn [Đại Hồng Thủy] vào khu phán xét của chính mình!")

	elif c_name in ["Cắt Đường Lương", "Trầm Ảo Sa Bẫy"]:
		if selected_target_seat <= 0 or not generals_data.has(selected_target_seat):
			desc_text.text = "⚠️ Vui lòng nhấp chọn 1 Tướng trên bàn để dán [Cẩm Nang Trì Hoãn]!"
			return
		if c_name == "Cắt Đường Lương" and _calculate_distance(my_seat, selected_target_seat) > 1:
			desc_text.text = "⚠️ Lá bài này cần dùng trong tầm Ngựa."
			return
		var tgt = generals_data[selected_target_seat]
		if c_name == "Cắt Đường Lương":
			tgt["has_cat_luong"] = true
			if tgt.has("avatar_node") and is_instance_valid(tgt["avatar_node"]):
				tgt["avatar_node"].set_delayed_trick("cat_luong", true)
		else:
			tgt["has_tram_ao"] = true
			if tgt.has("avatar_node") and is_instance_valid(tgt["avatar_node"]):
				tgt["avatar_node"].set_delayed_trick("tram_ao", true)
		_play_smart_card_rays(c_name, my_seat, [tgt["seat"]], selected_card_ui)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, tgt["seat"])
		_animate_showcase_card(c_name, "Đặt [%s] lên %s!" % [c_name, tgt["name"]], c_info)
		_add_log("⏳ Bạn đặt Cẩm Nang Trì Hoãn [%s] vào khu phán xét của %s (Ghế %d)!" % [c_name, tgt["name"], tgt["seat"]])

	elif c_name in ["Kiếm Thuận Thiên", "Song Cung Mường Nhạ", "Nỏ Thần Kim Quy", "Trường Đao Nam Sơn", "Thương Ngâu Lãng Bạc", "Súng Thần Công Hồ Triều", "Hỏa Mai Tây Sơn", "Liêm Đao Đống Đa", "Đoản Đao Lam Sơn"]:
		p_gen = generals_data[my_seat]
		p_gen["equipped_weapon"] = c_name
		_record_local_equipment_card(c_info)
		if p_gen.has("avatar_node") and is_instance_valid(p_gen["avatar_node"]):
			p_gen["avatar_node"].set_equipment("weapon", c_name, "")
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, my_seat)
		_animate_showcase_card(c_name, "Bạn trang bị [%s]!" % c_name, c_info)
		_add_log("🗡️ Bạn đã trang bị Vũ Khí: [%s]!" % c_name)
		if not is_network_mode and _hero_has_skill(p_gen, "che_no") and c_name == "Nỏ Thần Kim Quy":
			var drawn_card = _draw_card_from_pile()
			_add_card_to_player_hand(drawn_card)
			_animate_draw_to_seat(my_seat)
			_add_log("🎯 [CHẾ NỎ] Cao Lỗ sử dụng [Nỏ Thần Kim Quy], bốc 1 lá bài!")

	elif c_name in ["Giáp Đồng Sơn Vi", "Khiên Mây Bện", "Áo Bào Hoàng Tộc", "Giáp Tây Sơn"]:
		p_gen = generals_data[my_seat]
		p_gen["equipped_armor"] = c_name
		_record_local_equipment_card(c_info)
		if c_name == "Áo Bào Hoàng Tộc":
			p_gen["ao_bao_charges"] = 2
		if p_gen.has("avatar_node") and is_instance_valid(p_gen["avatar_node"]):
			p_gen["avatar_node"].set_equipment("armor", c_name, "")
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, my_seat)
		_animate_showcase_card(c_name, "Bạn trang bị [%s]!" % c_name, c_info)
		_add_log("🛡️ Bạn đã trang bị Áo Giáp: [%s]!" % c_name)

	elif "Voi Chiến" in c_name or "Ngựa Trắng" in c_name or "Thuyền Bạch Đằng" in c_name or c_name in ["Voi Chiến Đại Việt", "Ngựa Trắng Thuần Nông"]:
		p_gen = generals_data[my_seat]
		var slot_type = "def_horse" if ("Voi Chiến" in c_name) else "off_horse"
		if not await _resolve_local_bai_coc_action(my_seat, my_seat):
			_discard_player_card(selected_card_ui)
			selected_card_ui = null
			card_play_btn.visible = false
			_reset_player_turn_timer()
			return
		if "Voi Chiến" in c_name:
			p_gen["equipped_def_horse"] = c_name
		else:
			p_gen["equipped_off_horse"] = c_name
		_record_local_equipment_card(c_info)
		if p_gen.has("avatar_node") and is_instance_valid(p_gen["avatar_node"]):
			var horse_rank := int(c_info.get("rank", 0))
			var horse_suit_rank := _get_suit_icon(str(c_info.get("suit", ""))) + (_format_rank(horse_rank) if horse_rank > 0 else "")
			p_gen["avatar_node"].set_equipment(slot_type, c_name, horse_suit_rank)
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, my_seat)
		_animate_showcase_card(c_name, "Bạn cưỡi [%s]!" % c_name, c_info)
		_add_log("🐎 Bạn đã trang bị Chiến Mã: [%s]!" % c_name)

	else:
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
		card_play_btn.visible = false
		_reset_player_turn_timer()
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
		_broadcast_player_battle_action("PLAY_CARD", c_id, 0)
		_animate_showcase_card(c_name, "Bạn đã dùng [%s]!" % c_name, c_info)
		_add_log("🎴 Bạn đã dùng [%s]." % c_name)

func _submit_target_scroll(info: Dictionary, target: int, victim := 0) -> void:
	if not NetworkClient or not NetworkClient.is_connected_to_server:
		desc_text.text = "Chờ kết nối lại để dùng lá."
		return
	var card := info.duplicate()
	card.erase("card_node")
	pending_target_scroll = {"card": card, "target": target, "victim": victim}
	_update_action_btn()
	_broadcast_player_battle_action("PLAY_CARD", card.id, target, my_seat, victim)

func _broadcast_player_battle_action(act_type: String, card_id: String, target_seat: int = 0, caster_seat: int = 0, target_seat2: int = 0, target_seats: Array = [], recast: bool = false, lien_chau_card_id: String = "", pha_tong_card_id: String = "") -> void:
	var c_seat = caster_seat if caster_seat > 0 else my_seat
	var is_my_action := (caster_seat == 0 or caster_seat == my_seat)
	if act_type == "PLAY_CARD" and is_my_action:
		if not is_network_mode:
			match_cards_used += 1
		var played_cat: int = int(last_played_card_info.get("cat", -1))
		var is_trick = played_cat in [2, 3] or "_CN_" in card_id
		if is_trick and DailyQuestSystem:
			DailyQuestSystem.record_progress("trick", 1)

	if NetworkClient and NetworkClient.is_connected_to_server:
		if act_type == "PLAY_CARD":
			NetworkClient.send_play_card_for_seat(c_seat, card_id, target_seat, target_seat2, target_seats, recast, lien_chau_card_id, pha_tong_card_id)
		elif act_type == "END_TURN":
			NetworkClient.send_end_turn_for_seat(c_seat)
		elif act_type == "DODGE_RESPONSE":
			var accepted = (card_id != "pass" and not card_id.is_empty())
			var resp_card = "" if card_id == "pass" else card_id
			NetworkClient.send_respond_action(accepted, resp_card)
		elif act_type == "RESPOND_ACTION":
			var accepted = (card_id != "pass" and not card_id.is_empty())
			NetworkClient.send_respond_action(accepted, card_id)
		elif act_type == "RESCUE_RESPONSE":
			var accepted = (card_id != "pass" and not card_id.is_empty())
			var resp_card = "" if card_id == "pass" else card_id
			NetworkClient.send_respond_action(accepted, resp_card)
		elif act_type == "DISCARD_CARDS":
			NetworkClient.send_discard_cards(pending_discard_card_ids)

func _execute_slash_attack_action(tgt_seat: int, slash_card_ui: Control, c_info: Dictionary, lien_targets: Array, lien_cost_id: String, is_wine: bool, slash_dmg: int, elem: String, pha_tong_card_id: String = "", pha_tong_node: Control = null) -> void:
	if not generals_data.has(tgt_seat):
		return
	var tgt = generals_data[tgt_seat]
	var c_name = str(c_info.get("name", "Trảm"))
	var c_id = str(c_info.get("id", c_name))

	if pha_tong_node and is_instance_valid(pha_tong_node):
		_discard_player_card(pha_tong_node)

	if slash_card_ui and is_instance_valid(slash_card_ui):
		_play_smart_card_rays(c_name, my_seat, lien_targets, slash_card_ui)
		_discard_player_card(slash_card_ui)
	selected_card_ui = null
	card_play_btn.visible = false

	var is_tien_thoai_slash = (c_name == "Đỡ") and (generals_data.has(my_seat) and (generals_data[my_seat].get("hero_id", -1) == 47 or _hero_has_skill(generals_data[my_seat], "tien_thoai")))

	if not is_tien_thoai_slash:
		AudioManager.play_voice(c_name)
		AudioManager.play_slash()
	_broadcast_player_battle_action("PLAY_CARD", c_id, tgt["seat"], my_seat, 0, lien_targets, false, lien_cost_id, pha_tong_card_id)
	if not pha_tong_card_id.is_empty():
		if not is_network_mode:
			_show_hero_skill(my_seat, "Phá Tống")
		_animate_showcase_card("Phá Tống", "⚔️ Đòn Trảm không thể bị Đỡ!", c_info)
		_add_log("⚔️ [PHÁ TỐNG] Bạn bỏ thêm lá bài kích hoạt [Phá Tống], đòn Trảm không thể bị Đỡ!")
	if is_tien_thoai_slash:
		_animate_tien_thoai_morph(my_seat, "Đỡ", "Trảm", c_info)
		_add_log("⚡ [TIẾN THOÁI] Bạn dùng [Đỡ] như [Trảm]%s lên %s (Ghế %d)%s." % [" (kèm Hủ Rượu: +1 Sát Thương)" if is_wine else "", tgt["name"], tgt["seat"], " [KÈM PHÁ TỐNG: KHÔNG THỂ ĐỠ]" if not pha_tong_card_id.is_empty() else ""])
	else:
		_animate_showcase_card(c_name, "Bạn dùng [%s] tấn công %s!" % [c_name, tgt["name"]], c_info, -1.0, my_seat)
		_add_log("⚔️ Bạn dùng [%s]%s lên %s (Ghế %d)%s." % [c_name, " (kèm Hủ Rượu: +1 Sát Thương)" if is_wine else "", tgt["name"], tgt["seat"], " [KÈM PHÁ TỐNG: KHÔNG THỂ ĐỠ]" if not pha_tong_card_id.is_empty() else ""])
	desc_text.text = "⚔️ Đã xuất Trảm lên %s! Đang chờ đối phương phản hồi..." % tgt["name"]
	if DailyQuestSystem:
		DailyQuestSystem.record_progress("slash", 1)

	if not is_network_mode:
		var local_slash_caster: Dictionary = generals_data.get(my_seat, {})
		if _hero_has_skill(local_slash_caster, "nam_tan"):
			_add_card_to_player_hand(_draw_card_from_pile())
			_animate_draw_to_seat(my_seat)
			if local_slash_caster.has("avatar_node") and is_instance_valid(local_slash_caster["avatar_node"]) and local_slash_caster["avatar_node"].has_method("show_skill_banner"):
				local_slash_caster["avatar_node"].show_skill_banner("NAM TẤN", 2.0, true)
			_add_log("⚔️ [NAM TẤN] %s sử dụng Trảm, rút 1 lá bài." % local_slash_caster.get("name", "Ngô Xương Văn"))
		var slash_suit = c_info.get("suit", "")
		if not pha_tong_card_id.is_empty() and generals_data.has(my_seat):
			generals_data[my_seat]["pha_tong_active"] = true
		await _handle_slash_attack(my_seat, tgt["seat"], slash_dmg, elem, slash_suit)
		if lien_targets.size() == 2:
			await _handle_slash_attack(my_seat, lien_targets[1], slash_dmg, elem, slash_suit)
		if generals_data.has(my_seat):
			generals_data[my_seat]["pha_tong_active"] = false

func _build_initial_server_players() -> Array:
	var players = []
	for seat in range(1, battle_seat_count + 1):
		if not generals_data.has(seat):
			continue
		var g = generals_data[seat]
		var h_info = g.get("hero_data", {})
		var h_id = str(h_info.get("id", seat))
		var is_p = (seat == my_seat)
		var is_ai = g.get("isAI", not is_p)
		var u_id = ""
		if AppwriteMatchmaking and AppwriteMatchmaking.draft_slots.size() >= seat:
			u_id = AppwriteMatchmaking.draft_slots[seat - 1].get("userId", "")
		elif AppwriteMatchmaking and AppwriteMatchmaking.current_room is Dictionary and AppwriteMatchmaking.current_room.get("slots", []).size() >= seat:
			u_id = AppwriteMatchmaking.current_room["slots"][seat - 1].get("userId", "")
		if u_id.is_empty():
			u_id = ("user_%d" % seat) if not is_ai else ("bot_%d" % seat)

		players.append({
			"seat": seat,
			"userId": u_id,
			"heroId": "HERO_" + h_id if not h_id.begins_with("HERO_") else h_id,
			"heroLevel": int(g.get("hero_level", 1)),
			"skinId": str(g.get("skin_id", "default")),
			"generalName": g.get("name", "Tướng %d" % seat),
			"maxHp": g.get("max_hp", 4),
			"hp": g.get("hp", 4),
			"isAlly": bool(g.get("isDragon", false)),
			"isAI": is_ai,
			"role": str(g.get("role", ""))
		})
	return players

func _show_reconnect_banner(show: bool, text: String = "") -> void:
	if show:
		if not reconnect_banner_panel:
			reconnect_banner_panel = PanelContainer.new()
			reconnect_banner_panel.name = "ReconnectBanner"
			reconnect_banner_panel.z_as_relative = false
			reconnect_banner_panel.z_index = 350
			reconnect_banner_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
			reconnect_banner_panel.custom_minimum_size = Vector2(460, 38)
			
			var st = StyleBoxFlat.new()
			st.bg_color = Color(0.85, 0.15, 0.15, 0.95)
			st.border_width_left = 2
			st.border_width_top = 2
			st.border_width_right = 2
			st.border_width_bottom = 2
			st.border_color = Color(1.0, 0.85, 0.3, 1.0)
			st.corner_radius_bottom_left = 8
			st.corner_radius_bottom_right = 8
			st.content_margin_left = 16
			st.content_margin_right = 16
			st.content_margin_top = 6
			st.content_margin_bottom = 6
			reconnect_banner_panel.add_theme_stylebox_override("panel", st)
			
			reconnect_banner_label = Label.new()
			reconnect_banner_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			reconnect_banner_label.add_theme_font_size_override("font_size", 12)
			reconnect_banner_label.add_theme_color_override("font_color", Color.WHITE)
			reconnect_banner_panel.add_child(reconnect_banner_label)
			add_child(reconnect_banner_panel)
			
		reconnect_banner_label.text = text if not text.is_empty() else "⚠️ MẤT KẾT NỐI MẠNG! Bot AI đang tự động đánh thay... Đang kết nối lại..."
		reconnect_banner_panel.reset_size()
		reconnect_banner_panel.position = Vector2((size.x - reconnect_banner_panel.size.x) * 0.5, 0)
		reconnect_banner_panel.visible = true
		
		if reconnect_banner_tween and reconnect_banner_tween.is_valid():
			reconnect_banner_tween.kill()
		reconnect_banner_tween = create_tween().set_loops()
		reconnect_banner_tween.tween_property(reconnect_banner_panel, "modulate:a", 0.65, 0.7)
		reconnect_banner_tween.tween_property(reconnect_banner_panel, "modulate:a", 1.0, 0.7)
	else:
		if reconnect_banner_tween and reconnect_banner_tween.is_valid():
			reconnect_banner_tween.kill()
		if reconnect_banner_panel and is_instance_valid(reconnect_banner_panel):
			reconnect_banner_panel.visible = false

func _show_reconnect_success_toast(text: String = "⚡ ĐÃ KẾT NỐI LẠI THÀNH CÔNG! Đã lấy lại quyền điều khiển từ Bot AI.") -> void:
	_show_reconnect_banner(false)
	_add_log(text)
	if desc_text and is_instance_valid(desc_text):
		desc_text.text = text

func _on_network_connection_closed() -> void:
	if not pending_target_scroll.is_empty():
		pending_target_scroll.clear()
		_update_action_btn()
	if not is_game_over:
		_show_reconnect_banner(true, "⚠️ MẤT KẾT NỐI MẠNG! Bot AI đang tự động đánh thay... Đang kết nối lại...")
		_add_log("⚠️ [MẤT KẾT NỐI] Đã ngắt kết nối với máy chủ! Bot AI đang đánh thay tạm thời...")

func _on_network_connected() -> void:
	if not NetworkClient:
		return
	is_network_mode = true
	var r_id = "room_1"
	if AppwriteMatchmaking and AppwriteMatchmaking.current_room is Dictionary:
		var appwrite_r_id = AppwriteMatchmaking.current_room.get("roomId", "")
		if not appwrite_r_id.is_empty():
			r_id = appwrite_r_id
	elif NetworkClient and NetworkClient.room_id != "":
		r_id = NetworkClient.room_id
	var mode_id: String = str(AppwriteMatchmaking.current_room.get("modeId", "2v2")) if (AppwriteMatchmaking and AppwriteMatchmaking.current_room is Dictionary and not AppwriteMatchmaking.current_room.is_empty()) else (NetworkClient.active_mode_id if NetworkClient and not NetworkClient.active_mode_id.is_empty() else "2v2")
	var initial_players = _build_initial_server_players()
	NetworkClient.send_join_room(r_id, my_seat, initial_players, mode_id)
	var s_name = NetworkClient.active_server_name if ("active_server_name" in NetworkClient and not NetworkClient.active_server_name.is_empty()) else "Game Server"
	var s_url = NetworkClient.active_server_url if ("active_server_url" in NetworkClient and not NetworkClient.active_server_url.is_empty()) else NetworkClient.server_url
	_add_log("🌐 [ĐỒNG BỘ MẠNG] Ưu tiên: Đã kết nối %s (%s)! Phòng: %s, Ghế: %d" % [s_name, s_url, r_id, my_seat])
	if reconnect_banner_panel and reconnect_banner_panel.visible:
		_show_reconnect_success_toast()

func _on_network_player_joined(joined_seat: int, active_seats: Array) -> void:
	for s in active_seats:
		var s_num = int(s)
		if generals_data.has(s_num) and s_num != my_seat:
			if generals_data[s_num].get("isAI", false):
				generals_data[s_num]["isAI"] = false
				_add_log("👤 [KẾT NỐI MẠNG] Người chơi thật đã nhận Ghế %d! Chuyển quyền điều khiển cho người thật." % s_num)
	if joined_seat > 0 and joined_seat != my_seat:
		_add_log("👋 Tướng Ghế %d đã tham gia phòng qua Local Server!" % joined_seat)

func _on_network_error_received(err_msg: String) -> void:
	if not pending_target_scroll.is_empty():
		pending_target_scroll.clear()
		_update_action_btn()
		desc_text.text = err_msg
	_clear_lien_chau_selection()
	if current_server_phase == "AWAIT_NGHICH_Y" and not end_turn_btn.disabled:
		# Keep the card and target selected so a transient rejected/stale request can be retried.
		is_targeting_nghich_y = true
		_update_action_btn()
	if hung_suc_submission_pending:
		hung_suc_submission_pending = false
		_update_action_btn()
	reaction_submission_pending = false
	reaction_submission_version = -1
	if discard_submission_pending:
		discard_submission_pending = false
		pending_discard_card_ids.clear()
		if is_discard_phase:
			_update_action_btn()
	uat_khi_submission_pending = false
	card_pick_submission_pending = false
	card_pick_submitted_selection_id = ""
	thuy_trieu_rut_give_sent = false
	if harvest_choice_sent and current_server_phase == "AWAIT_HARVEST":
		harvest_choice_sent = false
		harvest_modal_signature = ""

	if ai_fast_forward_active:
		ai_fast_forward_active = false
		Engine.time_scale = 1.0
		if exit_battle_btn and is_instance_valid(exit_battle_btn):
			exit_battle_btn.disabled = false
			exit_battle_btn.text = "🚪 THOÁT TRẬN (TUA NHANH)"
		desc_text.text = "⚠️ " + err_msg

	if err_msg.contains("Không phải lượt phản ứng") or err_msg.contains("Chưa tới lượt"):
		_close_dodge_reaction_state()
		_close_rescue_modal()
		_close_song_cung_modal()
		if err_msg.contains("Chưa tới lượt"):
			is_player_turn = false
			is_discard_phase = false
			card_play_btn.visible = false
			end_turn_btn.visible = false

	if NetworkClient and NetworkClient.is_connected_to_server:
		NetworkClient.send_get_state()
	_add_log("⚠️ [MẠNG SERVER] %s" % err_msg)

func _sync_player_hand_from_server(server_hand: Array) -> void:
	# Luôn dựng lại tay theo máy chủ, kể cả trong pha bỏ bài. Nếu giữ tay cũ
	# trong lúc đang chờ xác nhận, các lá còn lại sau Lập Làng có thể biến mất
	# khỏi UI và người chơi không thể chọn để bỏ tiếp.
	if server_hand.is_empty():
		selected_discard_nodes.clear()
		pending_discard_card_ids.clear()
		discard_submission_pending = false
		for child in hand_container.get_children():
			if child == exit_battle_btn or child.has_meta("song_cung_equipped_preview") or child.has_meta("trao_bao_equipped_preview") or child.has_meta("tran_thu_equipped_preview") or child.has_meta("tau_vi_equipped_preview"):
				continue
			selected_song_cung_card_nodes.erase(child)
			hand_container.remove_child(child)
			child.queue_free()
		selected_card_ui = null
		if generals_data.has(my_seat):
			generals_data[my_seat]["hand_count"] = 0
			if generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
				generals_data[my_seat]["avatar_node"].update_hand_count(0)
		_relayout_hand_cards()
		return

	# Không được xóa tay hiện tại khi server gửi nhầm tay đã ẩn.
	var has_hidden_card = false
	for server_card in server_hand:
		if server_card is Dictionary and (str(server_card.get("id", "")) == "HIDDEN" or str(server_card.get("name", "")) == "Ẩn"):
			has_hidden_card = true
			break
	if has_hidden_card:
		print("[Battle 2v2] Cảnh báo: Nhận trúng gói bài ẩn (HIDDEN), giữ tay hiện tại và yêu cầu đồng bộ lại.")
		if generals_data.has(my_seat):
			generals_data[my_seat]["hand_count"] = server_hand.size()
			if generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
				generals_data[my_seat]["avatar_node"].update_hand_count(server_hand.size())
		if not hand_sync_recovery_sent and NetworkClient and NetworkClient.is_connected_to_server:
			hand_sync_recovery_sent = true
			NetworkClient.send_get_state()
		return
	hand_sync_recovery_sent = false
	if discard_submission_pending and not server_hand.any(func(card): return card.get("id", "") in pending_discard_card_ids):
		discard_submission_pending = false
		pending_discard_card_ids.clear()

	var current_cards: Array = []
	for child in hand_container.get_children():
		if child == exit_battle_btn or child.has_meta("hung_suc_equipped_preview") or child.has_meta("song_cung_equipped_preview") or child.has_meta("trao_bao_equipped_preview") or child.has_meta("tran_thu_equipped_preview") or child.has_meta("tau_vi_equipped_preview"):
			continue
		var info = _get_card_info_from_ui(child)
		current_cards.append([str(info.get("id", "")), str(info.get("name", "")), int(info.get("subType", -1))])

	var server_cards: Array = []
	for c in server_hand:
		server_cards.append([str(c.get("id", "")), str(c.get("name", "")), int(c.get("subType", -1))])

	if current_cards == server_cards:
		return
	var selected_card_id := ""
	if selected_card_ui and is_instance_valid(selected_card_ui):
		selected_card_id = str(_get_card_info_from_ui(selected_card_ui).get("id", ""))
	var selected_reaction_card_id := ""
	if selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui):
		selected_reaction_card_id = str(_get_card_info_from_ui(selected_dodge_card_ui).get("id", ""))
	var selected_song_cung_ids: Array[String] = []
	for node in selected_song_cung_card_nodes:
		if is_instance_valid(node) and not node.has_meta("song_cung_equipped_preview"):
			selected_song_cung_ids.append(str(_get_card_info_from_ui(node).get("id", "")))

	# Thu thập các thẻ bài hiện có theo id để tái sử dụng, tránh hủy và tạo lại gây giật/nháy hình
	var existing_nodes_by_id: Dictionary = {}
	for child in hand_container.get_children():
		if child == exit_battle_btn or child.has_meta("hung_suc_equipped_preview") or child.has_meta("song_cung_equipped_preview") or child.has_meta("trao_bao_equipped_preview") or child.has_meta("tran_thu_equipped_preview") or child.has_meta("tau_vi_equipped_preview"):
			continue
		var cid = str(_get_card_info_from_ui(child).get("id", ""))
		if not cid.is_empty() and not existing_nodes_by_id.has(cid):
			existing_nodes_by_id[cid] = child
		else:
			hand_container.remove_child(child)
			child.queue_free()

	# Xóa những lá bài không còn trong server_hand
	var server_ids_map: Dictionary = {}
	for c in server_hand:
		server_ids_map[str(c.get("id", ""))] = true

	for cid in existing_nodes_by_id.keys():
		if not server_ids_map.has(cid):
			var node_to_remove = existing_nodes_by_id[cid]
			if node_to_remove == selected_card_ui:
				selected_card_ui = null
			if node_to_remove == selected_dodge_card_ui:
				selected_dodge_card_ui = null
			selected_song_cung_card_nodes.erase(node_to_remove)
			selected_discard_nodes.erase(node_to_remove)
			hand_container.remove_child(node_to_remove)
			node_to_remove.queue_free()
			existing_nodes_by_id.erase(cid)

	# Giữ hoặc khởi tạo các lá bài theo thứ tự server_hand
	var target_order_nodes: Array[Control] = []
	for c in server_hand:
		var c_id = str(c.get("id", ""))
		var card_ui: Control = null
		if existing_nodes_by_id.has(c_id):
			card_ui = existing_nodes_by_id[c_id]
		else:
			var c_name = str(c.get("name", "Bài"))
			if _is_dai_hong_thuy_name(c_name):
				c_name = "Đại Hồng Thủy"
			var c_rank = _normalize_card_rank_value(c.get("rank", 0))
			var c_suit = str(c.get("suit", "Spade"))
			var c_cat = int(c.get("category", 0))
			var c_desc = str(c.get("desc", ""))
			var c_sub_type = int(c.get("subType", -1))
			if c_sub_type == 26 or c_name == "Hịch Tướng Sĩ":
				c_desc = "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."

			card_ui = CardUIScene.instantiate()
			var init_x = hand_container.size.x
			if not target_order_nodes.is_empty() and is_instance_valid(target_order_nodes.back()):
				init_x = target_order_nodes.back().position.x + 30.0
			card_ui.position.x = init_x
			card_ui.modulate.a = 0.0
			hand_container.add_child(card_ui)
			card_ui.setup_card_data(c_id, c_name, c_rank, c_suit, c_cat, c_desc, c_sub_type)
			var fade_in_tw = card_ui.create_tween()
			fade_in_tw.tween_property(card_ui, "modulate:a", 1.0, 0.18)
			var c_info = {
				"id": c_id,
				"name": c_name,
				"rank": c_rank,
				"suit": c_suit,
				"cat": c_cat,
				"desc": c_desc,
				"subType": c_sub_type,
				"card_node": card_ui
			}
			_wire_hand_card_interactions(card_ui, c_info)
		target_order_nodes.append(card_ui)
		if is_waiting_song_cung and c_id in selected_song_cung_ids:
			if not selected_song_cung_card_nodes.has(card_ui):
				selected_song_cung_card_nodes.append(card_ui)
			card_ui.set_selected(true)

	for i in range(target_order_nodes.size()):
		var node = target_order_nodes[i]
		if node.get_parent() == hand_container and node.get_index() != i:
			hand_container.move_child(node, i)

	if generals_data.has(my_seat):
		generals_data[my_seat]["hand_count"] = server_hand.size()
		if generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
			generals_data[my_seat]["avatar_node"].update_hand_count(server_hand.size())

	_relayout_hand_cards()

	if selected_card_ui == null and not selected_card_id.is_empty():
		for card_ui in hand_container.get_children():
			if str(_get_card_info_from_ui(card_ui).get("id", "")) == selected_card_id:
				selected_card_ui = card_ui
				card_ui.set_selected(true)
				break
	if not selected_reaction_card_id.is_empty() and is_waiting_dodge:
		for card_ui in hand_container.get_children():
			if str(_get_card_info_from_ui(card_ui).get("id", "")) == selected_reaction_card_id:
				selected_dodge_card_ui = card_ui
				card_ui.set_selected(true)
				var reaction_info := _get_card_info_from_ui(card_ui)
				var suit_name := _get_suit_name(reaction_info.get("suit", ""))
				var rank_str := _format_rank(reaction_info.get("rank", 0))
				var reaction_name := str(reaction_info.get("name", "Bài"))
				var card_tag := "%s %s" % [rank_str, suit_name] if not suit_name.is_empty() else rank_str
				dodge_confirm_btn.disabled = false
				dodge_confirm_btn.text = "%s [%s %s]" % [current_reaction_confirm_prefix, card_tag, reaction_name]
				if dodge_selected_lbl:
					dodge_selected_lbl.text = "👉 Đang chọn: [%s %s] (Bấm nút để xác nhận)" % [card_tag, reaction_name]
				break
	_update_action_btn()

	if generals_data.has(my_seat):
		var g = generals_data[my_seat]
		g["hand_count"] = server_hand.size()
		if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			g["avatar_node"].update_hand_count(g["hand_count"])
			g["avatar_node"].update_an_tich_count(int(g.get("an_tich_count", 0)))

func _clear_normal_hand_selection() -> void:
	_clear_lien_chau_selection()
	for card_node in hand_container.get_children():
		if card_node.has_method("set_selected"):
			card_node.set_selected(false)
	selected_card_ui = null

func _clear_uat_khi_selection() -> void:
	if uat_khi_target_seat > 0 and generals_data.has(uat_khi_target_seat):
		var target = generals_data[uat_khi_target_seat]
		if target.has("avatar_node") and is_instance_valid(target["avatar_node"]):
			target["avatar_node"].set_target_highlight(false)
	uat_khi_target_seat = -1

func _clear_nam_quoc_son_ha_selection() -> void:
	for seat_num in selected_nam_quoc_targets:
		if generals_data.has(seat_num) and generals_data[seat_num].has("avatar_node"):
			var av = generals_data[seat_num]["avatar_node"]
			if is_instance_valid(av):
				av.set_target_highlight(false)
	selected_nam_quoc_targets.clear()

func _begin_uat_khi_prompt() -> void:
	_clear_uat_khi_selection()
	uat_khi_pending = true
	uat_khi_submission_pending = false
	current_waiting_seat = my_seat
	current_waiting_timer = 40.0
	end_turn_btn.visible = true
	end_turn_btn.disabled = false
	end_turn_btn.text = "BỎ QUA"
	if generals_data.has(my_seat) and generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
		generals_data[my_seat]["avatar_node"].set_turn_active(true)
		generals_data[my_seat]["avatar_node"].update_turn_timer(40)

func _choose_ai_uat_khi_targets(ai_seat: int) -> Array[int]:
	var ai_gen = generals_data.get(ai_seat, {})
	var ai_team = ai_gen.get("isDragon", (ai_seat == 1 or ai_seat == 3))
	var other_allies: Array[int] = []
	for s in generals_data.keys():
		var s_num = int(s)
		if s_num != ai_seat and generals_data.has(s_num):
			var g = generals_data[s_num]
			if g.get("is_alive", false) and int(g.get("hp", 0)) > 0:
				var s_team = g.get("isDragon", (s_num == 1 or s_num == 3))
				if s_team == ai_team:
					other_allies.append(s_num)
	if other_allies.is_empty():
		return []
	other_allies.sort_custom(func(a: int, b: int) -> bool:
		var hp_a = float(generals_data[a].get("hp", 1)) / float(max(1, generals_data[a].get("max_hp", 1)))
		var hp_b = float(generals_data[b].get("hp", 1)) / float(max(1, generals_data[b].get("max_hp", 1)))
		if hp_a != hp_b:
			return hp_a < hp_b
		var count_a = hand_container.get_child_count() if a == my_seat else int(generals_data[a].get("hand_count", 0))
		var count_b = hand_container.get_child_count() if b == my_seat else int(generals_data[b].get("hand_count", 0))
		return count_a < count_b
	)
	var result: Array[int] = []
	for i in range(min(2, other_allies.size())):
		result.append(other_allies[i])
	return result

func _choose_ai_uat_khi_target(ai_seat: int) -> int:
	var targets = _choose_ai_uat_khi_targets(ai_seat)
	return targets[0] if not targets.is_empty() else 0

func _clear_lien_chau_selection() -> void:
	if lien_chau_cost_card and is_instance_valid(lien_chau_cost_card):
		lien_chau_cost_card.set_selected(false)
	lien_chau_cost_card = null
	is_selecting_lien_chau_target = false
	lien_chau_prompt_decided = false
	if lien_chau_target_seat > 0 and generals_data.has(lien_chau_target_seat):
		var avatar = generals_data[lien_chau_target_seat].get("avatar_node")
		if is_instance_valid(avatar):
			avatar.set_target_highlight(false)
	lien_chau_target_seat = -1

func _setup_lien_chau_prompt() -> void:
	lien_chau_prompt = ConfirmationDialog.new()
	lien_chau_prompt.title = "🏹 LIÊN CHÂU"
	lien_chau_prompt.dialog_text = "Bỏ 1 lá bài khác để chọn thêm 1 mục tiêu trong tầm đánh?"
	lien_chau_prompt.ok_button_text = "DÙNG LIÊN CHÂU"
	lien_chau_prompt.cancel_button_text = "BỎ QUA"
	lien_chau_prompt.exclusive = true
	lien_chau_prompt.confirmed.connect(_on_lien_chau_prompt_confirmed)
	lien_chau_prompt.canceled.connect(_on_lien_chau_prompt_canceled)
	add_child(lien_chau_prompt)

func _offer_lien_chau_after_first_target() -> bool:
	if lien_chau_prompt_decided or lien_chau_target_seat > 0 or is_selecting_lien_chau_target or not selected_card_ui or not is_instance_valid(selected_card_ui):
		return false
	var card_info = _get_card_info_from_ui(selected_card_ui)
	var me = generals_data.get(my_seat, {})
	if "Trảm" not in str(card_info.get("name", "")) or not _can_use_lien_chau(me) or not _has_no_than(me):
		return false
	var has_cost_card := false
	for hand_card in hand_container.get_children():
		if hand_card != selected_card_ui:
			has_cost_card = true
			break
	if not has_cost_card:
		return false
	for seat in generals_data:
		var target = generals_data[seat]
		if seat != my_seat and seat != selected_target_seat and target.get("is_alive", false) and _calculate_distance(my_seat, seat) <= _get_attack_range(my_seat):
			lien_chau_prompt.popup_centered()
			return true
	return false

func _on_lien_chau_prompt_confirmed() -> void:
	if not selected_card_ui or not is_instance_valid(selected_card_ui) or selected_target_seat <= 0:
		return
	lien_chau_prompt_decided = true
	is_selecting_lien_chau_target = true
	desc_text.text = "🏹 Liên Châu: chọn thêm 1 mục tiêu khác trong tầm đánh."

func _on_lien_chau_prompt_canceled() -> void:
	lien_chau_prompt_decided = true
	is_selecting_lien_chau_target = false
	desc_text.text = "⚔️ Đã bỏ qua Liên Châu. Bấm Trảm để tấn công %s." % generals_data.get(selected_target_seat, {}).get("name", "mục tiêu")

func _sync_player_equipments_from_server(seat: int, equips: Array) -> void:
	if not generals_data.has(seat) or not generals_data[seat].has("avatar_node"):
		return
	var g = generals_data[seat]
	var clean_equips: Array = []
	for raw_equipment in equips:
		if not (raw_equipment is Dictionary):
			continue
		var equipment: Dictionary = raw_equipment.duplicate(true) as Dictionary
		var raw_name := str(equipment.get("name", equipment.get("cardName", ""))).strip_edges()
		var raw_id := str(equipment.get("id", ""))
		var canonical_id := CardDatabase.canonical_id(raw_id) if CardDatabase and not raw_id.is_empty() else raw_id
		var canonical = CardDatabase.get_card(canonical_id) if CardDatabase and not canonical_id.is_empty() else null
		if canonical != null and str(canonical.id) == canonical_id:
			raw_name = str(canonical.card_name)
			equipment["name"] = raw_name
			equipment["suit"] = str(canonical.suit)
			equipment["rank"] = int(canonical.rank)
			equipment["category"] = int(canonical.category)
			equipment["subType"] = int(canonical.sub_type)
			equipment["desc"] = str(canonical.description)
			if int(canonical.category) != 1:
				continue
		# A stale snapshot can label a delayed scroll as equipment.  Never let it
		# enter an equipment slot just because its old subtype was 6/7.
		if raw_name in ["Trầm Ảo Sa Bẫy", "Cắt Đường Lương", "Vườn Không Nhà Trống", "Đột Kích Trộm Lương", "Bãi Cọc Bạch Đằng", "Đại Hồng Thủy"]:
			continue
		clean_equips.append(equipment)
	g["equipment_cards"] = clean_equips
	var avatar = g["avatar_node"]
	if not is_instance_valid(avatar):
		return

	var weapon_names: Array[String] = []
	var weapon_suits: Array[String] = []
	var armor = ""
	var armor_sr = ""
	var off_h = ""
	var off_h_sr = ""
	var treasure = ""
	var treasure_sr = ""
	var def_h = ""
	var def_h_sr = ""

	for e in clean_equips:
		if not (e is Dictionary):
			continue
		var st = int(e.get("subType", -1))
		var e_name = _get_card_display_name(e)
		# Equipment IDs are canonical. Correct stale public payload metadata before
		# assigning an avatar slot, otherwise a delayed scroll can appear as armor
		# and a weapon can be shown in the wrong slot.
		var equipment_id := str(e.get("id", ""))
		if CardDatabase and not equipment_id.is_empty():
			var canonical_equipment_id := CardDatabase.canonical_id(equipment_id)
			var canonical_equipment = CardDatabase.get_card(canonical_equipment_id)
			if canonical_equipment != null and str(canonical_equipment.id) == canonical_equipment_id:
				st = int(canonical_equipment.sub_type)
				e_name = canonical_equipment.card_name
				# Known IDs own their metadata; stale network fields must not put a
				# delayed scroll or weapon into the wrong equipment slot.
				e["category"] = int(canonical_equipment.category)
				e["subType"] = st
				e["name"] = e_name
				e["suit"] = str(canonical_equipment.suit)
				e["rank"] = int(canonical_equipment.rank)
				e["desc"] = str(canonical_equipment.description)
				if int(canonical_equipment.category) != 1:
					continue
		# Resolve the known equipment names before using stale subtype metadata.
		if e_name in ["Kiếm Thuận Thiên", "Song Cung Mường Nhạ", "Nỏ Thần Kim Quy", "Trường Đao Nam Sơn", "Thương Ngâu Lãng Bạc", "Súng Thần Công Hồ Triều", "Hỏa Mai Tây Sơn", "Liêm Đao Đống Đa", "Đoản Đao Lam Sơn"]:
			st = 6
		elif e_name in ["Giáp Đồng Sơn Vi", "Khiên Mây Bện", "Áo Bào Hoàng Tộc", "Giáp Tây Sơn"]:
			st = 7
		elif e_name == "Ngựa Trắng Thuần Nông":
			st = 8
		elif e_name == "Voi Chiến Đại Việt":
			st = 9
		elif e_name == "Thuyền Bạch Đằng":
			st = 8
		elif e_name in ["Trống Đồng Đông Sơn", "Hổ Phù Trần Triều"]:
			st = 27
		var s_icon = _get_suit_icon(str(e.get("suit", "")))
		var r_str = _format_rank(e.get("rank", 0))
		var sr = (s_icon + r_str).strip_edges()

		if st == 6 or "Kiếm" in e_name or "Cung" in e_name or "Nỏ" in e_name or "Đao" in e_name or "Thương" in e_name or "Súng" in e_name:
			weapon_names.append(e_name)
			weapon_suits.append(sr)
		elif st == 7 or "Giáp" in e_name or "Khiên" in e_name or "Áo Bào" in e_name:
			armor = e_name
			armor_sr = sr
		elif st == 8 or "Ngựa Trắng" in e_name or "ngựa công" in e_name.to_lower():
			off_h = e_name
			off_h_sr = sr
		elif st == 9 or "Voi Chiến" in e_name or "ngựa thủ" in e_name.to_lower():
			def_h = e_name
			def_h_sr = sr
		elif st == 27 or "Trống Đồng" in e_name:
			treasure = e_name
			treasure_sr = sr

	var weapon = " + ".join(weapon_names)
	var weapon_sr = " + ".join(weapon_suits)
	g["equipped_weapon"] = weapon
	g["equipped_armor"] = armor
	g["equipped_off_horse"] = off_h
	g["equipped_def_horse"] = def_h
	g["equipped_treasure"] = treasure
	# Đồng bộ lại nhãn cả khi state không đổi: node UI có thể vừa được khởi tạo lại.
	avatar.set_equipment("weapon", weapon, weapon_sr)
	avatar.set_equipment("armor", armor, armor_sr)
	avatar.set_equipment("off_horse", off_h, off_h_sr)
	avatar.set_equipment("def_horse", def_h, def_h_sr)
	avatar.set_equipment("treasure", treasure, treasure_sr)
	_refresh_local_skill_buttons(seat)
	if seat == my_seat and (is_targeting_hung_suc or is_targeting_cai_cach):
		_refresh_hung_suc_equipped_weapon_previews()
	if seat == my_seat and is_targeting_trao_bao:
		_refresh_trao_bao_equipped_previews()
	if seat == my_seat and is_waiting_song_cung:
		_refresh_song_cung_equipped_previews()
		_update_song_cung_ui()
	if seat == my_seat and is_targeting_tau_vi:
		_refresh_tau_vi_equipped_previews()
	if seat == my_seat and is_waiting_dodge and current_server_phase == "AWAIT_SLASH_DEFENSE":
		if _hero_has_skill(generals_data.get(my_seat, {}), "tran_thu"):
			_refresh_tran_thu_equipped_previews()
		else:
			_clear_tran_thu_equipped_previews()

func _has_equipped_weapon_name(general: Dictionary, weapon_name: String) -> bool:
	return weapon_name in str(general.get("equipped_weapon", ""))

func _enter_discard_phase(excess: int) -> void:
	_clear_all_skill_targeting()
	is_player_turn = true
	is_discard_phase = true
	discard_submission_pending = false
	cards_to_discard_count = excess
	selected_discard_nodes.clear()
	pending_discard_card_ids.clear()
	current_turn_timer = 40.0
	turn_indicator.text = "⏳ BỎ %d LÁ BÀI THỪA (40s)!" % cards_to_discard_count
	_set_action_clock(my_seat, 40, "Bỏ bài")

	# Bỏ hoàn toàn nút BỎ HẾT & KẾT THÚC
	end_turn_btn.visible = false

	# Bỏ chọn mọi lá bài trên tay trước đó
	for c in hand_container.get_children():
		if c.has_method("set_selected"):
			c.set_selected(false)
	selected_card_ui = null

	hich_recast_btn.visible = false
	_update_action_btn()
	_add_log("⚠️ [BỎ BÀI]: Bạn cần chọn %d lá bài thừa trên tay để bỏ và kết thúc lượt!" % cards_to_discard_count)

func _on_network_game_state_updated(state: Dictionary) -> void:
	if not is_network_mode:
		return
	if state == null or not (state is Dictionary) or state.is_empty():
		return
	if str(state.get("status", "")) == "FINISHED":
		pending_bai_coc_state.clear()
		bai_coc_state_sync_until_msec = 0
		_apply_network_game_state(state)
		return
	var now_msec = Time.get_ticks_msec()
	var state_delta = state.get("delta", {})
	var has_bai_coc_judgement = state_delta is Dictionary and (
		str(state_delta.get("type", "")).begins_with("BAI_COC_BACH_DANG")
		or (state_delta.get("baiCocJudgeCard", {}) is Dictionary and not state_delta.get("baiCocJudgeCard", {}).is_empty())
	)
	if has_bai_coc_judgement or now_msec < bai_coc_state_sync_until_msec:
		pending_bai_coc_state = state.duplicate(true)
		if now_msec >= bai_coc_state_sync_until_msec:
			bai_coc_state_sync_until_msec = now_msec + BAI_COC_JUDGEMENT_VISUAL_MSEC
			get_tree().create_timer(float(BAI_COC_JUDGEMENT_VISUAL_MSEC) / 1000.0).timeout.connect(_apply_pending_bai_coc_state_sync, CONNECT_ONE_SHOT)
		return
	_apply_network_game_state(state)

func _on_role_guess_changed(seat: int, guess: String) -> void:
	if not generals_data.has(seat):
		return
	var g: Dictionary = generals_data[seat]
	if str(g.get("role", "")).is_empty() and seat != my_seat and battle_mode_id.begins_with("dynasty_"):
		g["role_guess"] = guess

func _apply_pending_bai_coc_state_sync() -> void:
	var deferred_state = pending_bai_coc_state
	pending_bai_coc_state = {}
	bai_coc_state_sync_until_msec = 0
	if not deferred_state.is_empty():
		_apply_network_game_state(deferred_state)

func _should_replay_history_effect(history_type: String, current_delta: Dictionary) -> bool:
	if history_type.begins_with("BAI_COC_BACH_DANG"):
		var delta_type = str(current_delta.get("type", current_delta.get("actionType", "")))
		var attached_judge = current_delta.get("baiCocJudgeCard", {})
		if delta_type.begins_with("BAI_COC_BACH_DANG"):
			return false
		if attached_judge is Dictionary and not attached_judge.is_empty():
			return false
	return true

func _get_han_lam_revealed_card(state: Dictionary, current_delta: Dictionary) -> Dictionary:
	var card = state.get("hanLamRevealedCard", {})
	if card is Dictionary and not card.is_empty():
		return card
	card = current_delta.get("revealedCard", {})
	if card is Dictionary and not card.is_empty():
		return card
	var last_action = state.get("lastAction", {})
	if last_action is Dictionary and str(last_action.get("type", "")) == "HAN_LAM_PROMPT":
		card = last_action.get("revealedCard", {})
		if card is Dictionary:
			return card
	return {}

func _apply_network_game_state(state: Dictionary) -> void:
	if state == null or not (state is Dictionary) or state.is_empty():
		return
	is_network_mode = true
	var incoming_mode_id := str(state.get("modeId", "")).strip_edges()
	if not incoming_mode_id.is_empty():
		battle_mode_id = incoming_mode_id
	var previous_server_phase = current_server_phase
	var server_version = int(state.get("version", -1))
	if server_version >= 0 and server_version < last_server_version:
		return
	if server_version > last_server_version:
		last_server_version = server_version
	latest_server_state = state
	_sync_match_stats_from_state(state)
	if str(state.get("status", "")) == "FINISHED":
		_show_authoritative_match_result(state)
		return
	if reaction_submission_pending and reaction_submission_version >= 0 and server_version > reaction_submission_version:
		# A state refresh in the same reaction phase can arrive before the server
		# handles the submitted card. Keep the modal locked until the phase or
		# waiting seat changes, otherwise Dẫn Cầu briefly reopens and clears the
		# selected Trảm.
		var incoming_phase := str(state.get("phase", current_server_phase))
		var incoming_waiting_seat := int(state.get("waitingTargetSeat", current_waiting_seat))
		if incoming_phase not in ["AWAIT_SLASH_DEFENSE", "AWAIT_DAN_CAU", "AWAIT_TARGET_CARD"] or incoming_waiting_seat != my_seat:
			reaction_submission_pending = false
			reaction_submission_version = -1

	var match_status := str(state.get("status", ""))
	if match_status == "FINISHED":
		if NetworkClient:
			NetworkClient.clear_active_match()

	# 1. Đồng bộ người chơi (HP, MaxHP, Chained, Equipments, Hand)
	var players = state.get("players", [])
	if not (players is Array):
		return
	# The authoritative server owns the draw pile in network games. Keep the
	# HUD tied to that value instead of the local demo pile counter.
	if state.has("deckCount"):
		deck_count = max(0, int(state.get("deckCount", deck_count)))
		_update_deck_hud()
	var server_history = state.get("actionHistory", [])
	var current_delta = state.get("delta", {})
	if not (current_delta is Dictionary):
		current_delta = {}
	if server_history is Array and not server_history.is_empty():
		var initial_history_sync := last_processed_history_seq < 0
		var newest_history_seq := -1
		for history_item in server_history:
			if history_item is Dictionary:
				newest_history_seq = maxi(newest_history_seq, int(history_item.get("seq", -1)))
		history_entries.clear()
		for history_item in server_history:
			if history_item is Dictionary:
				var desc_str = str(history_item.get("description", ""))
				if not desc_str.is_empty():
					history_entries.append(desc_str)
				var h_seq = int(history_item.get("seq", -1))
				if h_seq > last_processed_history_seq:
					last_processed_history_seq = h_seq
					var h_type = str(history_item.get("type", ""))
					var has_skill_feedback := not _get_skill_activations(history_item).is_empty()
					var should_replay_skill := has_skill_feedback and (not initial_history_sync or h_seq == newest_history_seq)
					var is_judgement_or_discard: bool = h_type in [
						"DISCARD_CARDS", "THU_PHAP_DISCARD", "DA_TRACH_DISCARD", "COT_KINH_DISCARD",
						"DAI_HONG_THUY_HIT", "DAI_HONG_THUY_PASSED",
						"LIGHTNING_HIT", "LIGHTNING_PASSED",
						"SUPPLY_SHORTAGE_TRIGGERED", "SUPPLY_SHORTAGE_PASSED",
						"ACEDIA_TRIGGERED", "ACEDIA_PASSED",
						"KHIEN_MAY_SUCCESS", "KHIEN_MAY_FAILED",
						"BAI_COC_BACH_DANG_SAFE", "BAI_COC_BACH_DANG_TRIGGERED",
						"NHIEP_CHINH_DUEL_RESULT"
					]
					var should_replay_action := (not initial_history_sync or h_seq >= newest_history_seq - 1) and (should_replay_skill or is_judgement_or_discard)
					if _should_replay_history_effect(h_type, current_delta) and should_replay_action:
						_on_network_action_received(history_item)
		while history_entries.size() > 50:
			history_entries.pop_front()
		_queue_history_refresh()
	for p in players:
		if not (p is Dictionary):
			continue
		var seat = int(p.get("seat", 0))
		if not generals_data.has(seat):
			continue
		var g = generals_data[seat]
		var p_is_takeover = bool(p.get("isDisconnected", false)) or bool(p.get("isAiTakeover", false))
		g["isAI"] = bool(p.get("isAI", g.get("isAI", false)))
		g["isAiTakeover"] = p_is_takeover
		g["isDisconnected"] = bool(p.get("isDisconnected", false))
		if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			if g["avatar_node"].has_method("set_ai_takeover"):
				g["avatar_node"].set_ai_takeover(p_is_takeover)
		var p_user_name := str(p.get("userName", "")).strip_edges()
		if not p_user_name.is_empty() and g.get("player_name", "") != p_user_name:
			g["player_name"] = p_user_name
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				var is_ally = g.get("isDragon", false) == my_team_is_dragon
				g["avatar_node"].set_player_name(p_user_name, seat == my_seat, is_ally)
		if seat == my_seat and not p_is_takeover:
			_show_reconnect_banner(false)
		g["che_no_active"] = _is_server_skill_active(p, "Chế Nỏ")
		var old_hand_count = int(g.get("hand_count", 0))
		if p.has("isAlly"):
			g["isDragon"] = bool(p.get("isAlly", g.get("isDragon", false)))
			if seat == my_seat:
				my_team_is_dragon = g["isDragon"]
		var server_hp = int(p.get("hp", g["hp"]))
		var server_max_hp = int(p.get("maxHp", g["max_hp"]))
		if p.has("heroLevel"):
			g["hero_level"] = int(p.get("heroLevel", g.get("hero_level", 1)))
		# The server hides other players' roles. Do not erase a role already
		# received from the private draft snapshot when the incoming value is empty.
		# 2v2 is team based; any legacy server fallback role must never replace
		# the Rồng/Phượng presentation initialized from the draft.
		var incoming_role := str(p.get("role", "")) if battle_mode_id.begins_with("dynasty_") else ""
		if not incoming_role.is_empty():
			g["role"] = incoming_role
			g["role_guess"] = ""
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]) and g["avatar_node"].has_method("set_revealed_role"):
				g["avatar_node"].set_revealed_role(incoming_role)
		elif battle_mode_id.begins_with("dynasty_") and seat != my_seat and g.get("is_alive", true) and g.get("role", "").is_empty():
			g["role_guess"] = g.get("role_guess", "?")
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]) and g["avatar_node"].has_method("set_role_guess_enabled"):
				g["avatar_node"].set_role_guess_enabled(true, g["role_guess"])
		var server_is_alive = bool(p.get("isAlive", g.get("is_alive", true)))
		var was_alive = bool(g.get("is_alive", true))
		if not server_is_alive and str(g.get("role", "")).is_empty() and g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			g["role_guess"] = ""
			if g["avatar_node"].has_method("set_role_guess_enabled"):
				g["avatar_node"].set_role_guess_enabled(false)
		g["suc_soi_turns_remaining"] = max(0, int(p.get("sucSoiTurnsRemaining", g.get("suc_soi_turns_remaining", 0))))
		g["nam_quoc_son_ha_range_buff"] = max(0, int(p.get("namQuocSonHaRangeBuff", g.get("nam_quoc_son_ha_range_buff", 0))))
		g["extra_slash_limit"] = max(0, int(p.get("extraSlashLimit", g.get("extra_slash_limit", 0))))
		if seat == my_seat and g["extra_slash_limit"] > 0:
			g["than_chinh_slash_bonus"] = true
		g["is_wine_buff_active"] = bool(p.get("isWineBuffActive", g.get("is_wine_buff_active", false)))
		g["wine_used_this_turn"] = bool(p.get("wineUsedThisTurn", g.get("wine_used_this_turn", false)))
		g["used_skills_keys"] = p.get("usedSkillsKeys", []) if p.get("usedSkillsKeys", []) is Array else []
		if p.has("permanentHandLimit") and p["permanentHandLimit"] != null:
			g["permanent_hand_limit"] = int(p["permanentHandLimit"])
		if bool(p.get("hichNghiaLost", false)):
			g["hich_nghia_lost"] = true
		g["an_tich_count"] = int(p.get("anTichCount", 1 if bool(p.get("hasAnTich", false)) else 0))
		g["an_tich_cards"] = p.get("anTichCards", []) if p.get("anTichCards", []) is Array else []
		if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			g["avatar_node"].update_an_tich_count(g["an_tich_count"])
		if seat == my_seat:
			is_wine_buff_active = g["is_wine_buff_active"]
			wine_used_this_turn = g["wine_used_this_turn"]
			if current_server_phase == "PLAY" and current_turn_seat == my_seat:
				g["diem_trong_used"] = "DiemTrong" in (g.get("used_skills_keys", []) as Array)
		if g.get("is_alive", true) and not server_is_alive:
			if not g.get("hp_synced", false):
				set_meta("first_fall_seen", true)
			g["is_alive"] = false
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].set_defeated(true)
			if seat == my_seat and was_alive:
				_show_dead_player_exit()
		var is_first_sync = not g.get("hp_synced", false)
		g["hp_synced"] = true

		if server_hp != g["hp"] or server_max_hp != g["max_hp"] or is_first_sync:
			var old_hp = g["hp"]
			g["hp"] = server_hp
			g["max_hp"] = server_max_hp
			var now_msec = Time.get_ticks_msec()
			var just_healed = recent_heal_seats.has(seat) and (now_msec - recent_heal_seats[seat] < 1500)
			var has_explicit_damage = pending_damage_elements.has(seat)

			if not is_first_sync and server_hp < old_hp and old_hp > 0 and server_hp < server_max_hp:
				var dmg = old_hp - server_hp
				var effect_element = str(pending_damage_elements.get(seat, "NORMAL"))
				var is_major_damage = bool(pending_major_damage.get(seat, false))
				pending_damage_elements.erase(seat)
				pending_major_damage.erase(seat)
				if not just_healed or has_explicit_damage:
					_trigger_damage_effects(seat, dmg, effect_element, is_major_damage)
			elif not is_first_sync and server_hp > old_hp:
				pending_damage_elements.erase(seat)
				pending_major_damage.erase(seat)
				recent_heal_seats[seat] = now_msec
				if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
					g["avatar_node"].play_heal_effect()
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].update_hp(g["hp"], server_max_hp, is_first_sync)

		# Đồng bộ danh tướng (Tên, Ảnh chân dung, Trang phục, Kỹ năng) từ Server
		var s_hero_name = str(p.get("generalName", ""))
		var s_hero_id = str(p.get("heroId", ""))
		var resolved_skin_id := str(g.get("skin_id", "default"))
		if p.has("skinId") or p.has("skin_id"):
			var incoming_skin_id := str(p.get("skinId", p.get("skin_id", "default"))).strip_edges()
			resolved_skin_id = incoming_skin_id if not incoming_skin_id.is_empty() else "default"
		var skin_changed := resolved_skin_id != str(g.get("skin_id", "default"))
		g["skin_id"] = resolved_skin_id
		var incoming_hero_num := 0
		if s_hero_id.begins_with("HERO_"):
			incoming_hero_num = int(s_hero_id.trim_prefix("HERO_"))
		elif s_hero_id.is_valid_int():
			incoming_hero_num = int(s_hero_id)
		var hero_id_changed := incoming_hero_num > 0 and int(g.get("hero_id", 0)) != incoming_hero_num
		# Prefer the authoritative numeric hero ID. The public name can be stale
		# in snapshots written before the hero draft was finalized.
		var h_data: Dictionary = {}
		if HeroDatabase and incoming_hero_num > 0:
			h_data = HeroDatabase.get_hero(incoming_hero_num)
		elif HeroDatabase and not s_hero_name.is_empty():
			h_data = HeroDatabase.get_hero_by_name(s_hero_name)
		if h_data is Dictionary and not h_data.is_empty():
			g["hero_data"] = h_data
			g["hero_id"] = int(h_data.get("id", incoming_hero_num))
			g["name"] = str(h_data.get("name", s_hero_name))
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				if g["avatar_node"].name_label and is_instance_valid(g["avatar_node"].name_label):
					g["avatar_node"].name_label.text = g["name"]
				var slug = str(h_data.get("slug", ""))
				if slug != "":
					var cur_portrait_missing: bool = (not is_instance_valid(g["avatar_node"].portrait_rect)) or g["avatar_node"].portrait_rect.texture == null
					if hero_id_changed or skin_changed or g["avatar_node"].general_id != slug or g["avatar_node"].current_skin_id != resolved_skin_id or cur_portrait_missing:
						g["avatar_node"].set_hero_portrait(slug, resolved_skin_id, int(g["hero_id"]))
				var synced_treasure = str(g.get("equipped_treasure", ""))
				g["avatar_node"].set_skill("🥁 ĐIỂM TRỐNG" if (synced_treasure == "Trống Đồng Đông Sơn" and seat == my_seat) else ("🐯 HỔ PHÙ" if (synced_treasure == "Hổ Phù Trần Triều" and seat == my_seat) else ""))
				if seat == my_seat and g["avatar_node"].has_method("set_treasure_skill_selected"):
					g["avatar_node"].set_treasure_skill_selected(is_targeting_drum_skill or is_targeting_ho_phu_skill)
		elif not s_hero_name.is_empty():
			g["name"] = s_hero_name
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]) and g["avatar_node"].name_label and is_instance_valid(g["avatar_node"].name_label):
				g["avatar_node"].name_label.text = s_hero_name
		# Rebuild skill buttons after every authoritative hero update. This keeps
		# Ỷ Lan's buttons tied to HERO_43 even when an earlier snapshot carried
		# Dương Vân Nga's data.
		_refresh_local_skill_buttons(seat)

		g["turns_taken"] = int(p.get("turnsTaken", 0))
		var is_chained = bool(p.get("isChained", false))
		if is_chained != g.get("is_chained", false):
			g["is_chained"] = is_chained
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].set_chained(is_chained)

		# Đồng bộ bài
		if seat != my_seat:
			var server_hand_count = int(p.get("handCount", g["hand_count"]))
			if server_hand_count > old_hand_count:
				_animate_draw_to_seat(seat, server_hand_count - old_hand_count)
			if server_hand_count != g["hand_count"]:
				g["hand_count"] = server_hand_count
				if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
					g["avatar_node"].update_hand_count(server_hand_count)
		else:
			var server_hand = p.get("hand", [])
			if server_hand is Array and (not server_hand.is_empty() or p.has("hand")):
				if server_hand.size() > old_hand_count:
					_animate_draw_to_seat(my_seat, server_hand.size() - old_hand_count)
				_sync_player_hand_from_server(server_hand)
				# Keep every existing and newly drawn Spade visually transformed.
				if g["che_no_active"]:
					_set_local_che_no_hand(true)
			if seat == my_seat and not server_is_alive:
				_show_dead_player_exit()

		# Đồng bộ trang bị
		var equips = p.get("equipments", [])
		if equips is Array:
			_sync_player_equipments_from_server(seat, equips)

		# Đồng bộ cẩm nang trì hoãn (Khu Phán Xét / Judgements) từ Server
		var judgements = p.get("judgements", [])
		var has_dai_hong_thuy = false
		var has_cat_luong = false
		var has_tram_ao = false
		var has_bai_coc = false
		if judgements is Array:
			for j_card in judgements:
				if not (j_card is Dictionary):
					continue
				var c_sub = int(j_card.get("subType", 0))
				var c_n = str(j_card.get("name", "")).to_lower()
				if c_sub == 19 or "đại hồng thủy" in c_n or "dai hong thuy" in c_n or "sấm" in c_n or "lightning" in c_n:
					has_dai_hong_thuy = true
				elif c_sub == 20 or "lương" in c_n or "supply" in c_n:
					has_cat_luong = true
				elif c_sub == 21 or "trầm" in c_n or "acedia" in c_n:
					has_tram_ao = true
				elif c_sub == 22 or "bạch đằng" in c_n or "bai coc bach dang" in c_n:
					has_bai_coc = true

		if _hero_has_skill(g, "thuy_chien"):
			has_bai_coc = false

		g["has_dai_hong_thuy"] = has_dai_hong_thuy
		g["has_lightning"] = has_dai_hong_thuy # Legacy state alias.
		g["has_cat_luong"] = has_cat_luong
		g["has_tram_ao"] = has_tram_ao
		g["has_bai_coc"] = has_bai_coc
		if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			g["avatar_node"].set_delayed_trick("dai_hong_thuy", has_dai_hong_thuy)
			g["avatar_node"].set_delayed_trick("cat_luong", has_cat_luong)
			g["avatar_node"].set_delayed_trick("tram_ao", has_tram_ao)
			g["avatar_node"].set_delayed_trick("bai_coc", has_bai_coc)

	# 2. Đồng bộ Lượt và Giai đoạn (Authoritative Turn & Phase từ Server)
	var server_turn_seat = int(state.get("turnSeat", 1))
	var server_phase = str(state.get("phase", "PLAY"))
	var server_turn_timer = int(state.get("turnTimer", 40))
	var server_waiting_seat = int(state.get("waitingTargetSeat", 0))
	var server_waiting_timer = int(state.get("waitingTimer", 0))

	current_server_phase = server_phase
	if not pending_target_scroll.is_empty():
		var active: Dictionary = state.activeCard if state.get("activeCard") is Dictionary else {}
		var card: Dictionary = pending_target_scroll.card
		var owner: int = pending_target_scroll.target
		var victim: int = pending_target_scroll.victim
		var confirmed: bool = server_phase != "PLAY" and str(active.get("cardId", "")) == card.id and int(active.get("casterSeat", 0)) == my_seat and int(active.get("targetSeat", 0)) == owner
		if confirmed:
			var target_name: String = generals_data[owner].name
			var caption := "%s → %s" % [card.name, target_name]
			if victim > 0:
				caption = "%s Trảm %s" % [target_name, generals_data[victim].name]
				_play_smart_card_rays("Trảm", owner, [victim])
			else:
				_play_smart_card_rays(card.name, my_seat, [owner])
			_animate_showcase_card(card.name, caption, card, -1, my_seat)
			AudioManager.play_voice(card.name)
		if confirmed or server_phase != "PLAY" or server_turn_seat != my_seat or not is_instance_valid(selected_card_ui):
			pending_target_scroll.clear()
			_clear_single_target()
			_clear_borrow_sword_targets()
			_update_action_btn()
	if server_phase != "PLAY" or server_turn_seat != my_seat:
		_clear_borrow_sword_targets()
	if is_discard_phase and (server_phase != "DISCARD" or server_turn_seat != my_seat):
		is_discard_phase = false
		discard_submission_pending = false
		pending_discard_card_ids.clear()
		for card in selected_discard_nodes:
			if is_instance_valid(card):
				card.set_selected(false)
		selected_discard_nodes.clear()
		card_play_btn.visible = false
	current_turn_seat = server_turn_seat
	current_waiting_seat = server_waiting_seat
	current_waiting_timer = float(server_waiting_timer)
	if server_phase != "AWAIT_TARGET_CARD" and is_targeting_tau_vi:
		is_targeting_tau_vi = false
		_clear_tau_vi_equipped_previews()
	if previous_server_phase == "AWAIT_NGHICH_Y" and server_phase != "AWAIT_NGHICH_Y":
		is_targeting_nghich_y = false
		selected_nghich_y_card_id = ""
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		card_play_btn.visible = false
	if previous_server_phase == "AWAIT_VAN_SACH" and server_phase != "AWAIT_VAN_SACH":
		_apply_action_buttons_layout(false)
		hich_recast_btn.visible = false
	# Uất Khí chỉ tồn tại trong đúng pha chờ server; dọn trạng thái cũ
	# trước khi phần render pha hiện tại thiết lập lại nút hành động.
	if server_phase != "AWAIT_UAT_KHI" and server_phase != "AWAIT_UAT_KHI_TARGET" and uat_khi_pending:
		_clear_uat_khi_selection()
		uat_khi_pending = false
		uat_khi_submission_pending = false
	if server_phase != "AWAIT_HARVEST" and harvest_modal and harvest_modal.visible:
		_hide_harvest_modal()
	if server_phase != "AWAIT_NEAR_DEATH" and is_waiting_rescue:
		_close_rescue_modal()
	if server_phase != "AWAIT_MUU_DINH_CHOICE" and muu_dinh_modal and muu_dinh_modal.visible:
		_close_muu_dinh_modal()
	if server_phase != "AWAIT_PHONG_DUYEN":
		phong_duyen_submission_pending = false
		phong_duyen_modal_signature = ""
		if phong_duyen_modal and is_instance_valid(phong_duyen_modal) and phong_duyen_modal.visible:
			_close_phong_duyen_modal()
	if server_phase != "PLAY" and doi_do_modal and doi_do_modal.visible:
		doi_do_modal.visible = false
	if server_phase != "AWAIT_THANG_MOC" and card_pick_modal and card_pick_modal.visible and card_pick_effect_type == "THANG_MOC":
		card_pick_modal.visible = false
		card_pick_effect_type = ""
		card_pick_target_seat = -1
		selected_card_pick_option.clear()
		card_pick_submission_pending = false
	# Cứu Hấp Hối và Mượn Gươm là các phản ứng độc quyền. Nếu state vừa đổi
	# pha, không để modal Đỡ/Trảm cũ chiếm lần bấm đầu tiên trên bài trên tay.
	if server_waiting_seat != my_seat:
		if is_waiting_dodge or is_waiting_song_cung or is_waiting_oai_nhuoc:
			_close_song_cung_modal()
			_close_dodge_reaction_state()
		if is_waiting_rescue:
			_close_rescue_modal()
		reaction_submission_pending = false
	elif previous_server_phase != server_phase and server_phase in ["AWAIT_NEAR_DEATH", "AWAIT_BORROW_SWORD"]:
		_close_dodge_reaction_state()
	elif previous_server_phase in ["AWAIT_SLASH_DEFENSE", "AWAIT_OAI_NHUOC", "AWAIT_HICH_CASTER_DISCARD", "AWAIT_HICH_TARGET_DISCARD", "AWAIT_DRUM_CHOICE", "AWAIT_SONG_CUNG_FOLLOW_UP", "AWAIT_DAN_CAU", "AWAIT_CAN_GIAN", "AWAIT_THU_PHAP_DISCARD"] and server_phase != previous_server_phase and (is_waiting_dodge or is_waiting_song_cung):
		_close_song_cung_modal()
		_close_dodge_reaction_state()
	if previous_server_phase != server_phase and server_phase == "AWAIT_THANG_MOC":
		reaction_submission_pending = false
		card_pick_submission_pending = false
		card_pick_submitted_selection_id = ""
	if previous_server_phase == "AWAIT_THANG_MOC" and server_phase != "AWAIT_THANG_MOC":
		reaction_submission_pending = false
		card_pick_submission_pending = false
		if card_pick_submitted_selection_id == "THANG_MOC_SUBMITTED":
			card_pick_submitted_selection_id = ""
		if card_pick_modal.visible and card_pick_effect_type == "THANG_MOC":
			card_pick_modal.visible = false
			card_pick_effect_type = ""
		_refresh_local_skill_buttons(my_seat)
	if server_phase not in ["AWAIT_SLASH_DEFENSE", "AWAIT_DAN_CAU", "AWAIT_TARGET_CARD"] or server_waiting_seat != my_seat:
		reaction_submission_pending = false
	if server_phase != "AWAIT_AOE":
		is_giac_toi_reaction = false
	if server_phase != "AWAIT_THUY_TRIEU_RUT_GIVE":
		thuy_trieu_rut_give_sent = false
		if is_waiting_thuy_trieu_rut_give:
			_close_thuy_trieu_rut_give_prompt()
	if server_phase != "AWAIT_HARVEST":
		harvest_choice_sent = false
		harvest_modal_signature = ""
		harvest_waiting_seat = 0
		_hide_harvest_modal()
	elif server_waiting_seat != harvest_waiting_seat:
		harvest_choice_sent = false
		harvest_modal_signature = ""
	if server_phase != "AWAIT_NAM_QUOC_SON_HA" and not selected_nam_quoc_targets.is_empty():
		_clear_nam_quoc_son_ha_selection()
	var keep_reaction_hand_selection = server_waiting_seat == my_seat and (is_waiting_dodge or is_waiting_thuy_trieu_rut_give or is_waiting_song_cung or server_phase in ["AWAIT_DA_TRACH_DISCARD", "AWAIT_VAN_SACH", "AWAIT_THU_PHAP_DISCARD", "AWAIT_NGHICH_Y", "AWAIT_NHIEP_CHINH", "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "AWAIT_THAN_CHINH_LE_HOAN"])
	if server_phase not in ["PLAY", "DISCARD", "AWAIT_HUYNH_TRUONG", "AWAIT_DA_TRACH_DISCARD", "AWAIT_VAN_SACH", "AWAIT_THU_PHAP_DISCARD", "AWAIT_NGHICH_Y", "AWAIT_XUNG_VUONG_TARGET", "AWAIT_NHIEP_CHINH", "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "AWAIT_NHIEP_CHINH_HEAL", "AWAIT_TRAO_BAO_EQUIP", "AWAIT_THAN_CHINH_LE_HOAN", "AWAIT_NAM_QUOC_SON_HA", "AWAIT_HICH_NGHIA_REVIVE"] or (server_phase == "DISCARD" and server_turn_seat != my_seat):
		card_play_btn.visible = false
		if not keep_reaction_hand_selection:
			_clear_normal_hand_selection()
		if server_waiting_seat != my_seat:
			_set_reaction_hand_focus(false)
			if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
				dodge_card_selector_scroll.visible = false
	if server_phase not in ["PLAY", "DISCARD", "AWAIT_HUYNH_TRUONG", "AWAIT_DA_TRACH_DISCARD", "AWAIT_VAN_SACH", "AWAIT_THU_PHAP_DISCARD", "AWAIT_NGHICH_Y", "AWAIT_XUNG_VUONG_TARGET", "AWAIT_NHIEP_CHINH", "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "AWAIT_NHIEP_CHINH_HEAL", "AWAIT_TRAO_BAO_EQUIP", "AWAIT_THAN_CHINH_LE_HOAN", "AWAIT_NAM_QUOC_SON_HA", "AWAIT_HICH_NGHIA_REVIVE"]:
		is_player_turn = false
		is_discard_phase = false
		card_play_btn.visible = false
		if not keep_reaction_hand_selection and not (server_phase == "AWAIT_TARGET_CARD" and server_waiting_seat == my_seat):
			_clear_normal_hand_selection()

	# Đồng bộ trạng thái hấp hối (Near-Death) trên toàn bàn cờ
	if server_phase != "AWAIT_NEAR_DEATH":
		for s in generals_data.keys():
			var g_node = generals_data[s].get("avatar_node")
			if is_instance_valid(g_node):
				g_node.set_near_death(false)

	if state.has("slashesUsedThisTurn"):
		slashes_used_this_turn = int(state.get("slashesUsedThisTurn", 0))

	var active_action_seat = server_waiting_seat if (server_waiting_seat > 0 and generals_data.has(server_waiting_seat) and generals_data[server_waiting_seat]["is_alive"]) else server_turn_seat
	var action_seconds = server_waiting_timer if active_action_seat == server_waiting_seat else server_turn_timer
	_set_action_clock(active_action_seat, action_seconds, _phase_clock_label(server_phase, state))

	var turn_gen = generals_data.get(server_turn_seat, {})
	var turn_gen_name = turn_gen.get("name", "Ghế %d" % server_turn_seat)

	if server_phase != "AWAIT_TARGET_CARD" and server_phase != "AWAIT_THANG_MOC":
		if card_pick_modal.visible and card_pick_effect_type not in ["PHA_TONG", "AN_TICH_DEFENSE", "THANG_MOC"]:
			card_pick_modal.visible = false
		card_pick_submission_pending = false
		card_pick_submitted_selection_id = ""

	if server_phase == "PLAY":
		is_targeting_chinh_thong = false
		is_targeting_khoan_hoa = false
		huynh_truong_pending = false
		# Refresh skill availability after authoritative HP/hand/turn data is applied.
		_refresh_local_skill_buttons(my_seat)
		current_waiting_seat = 0
		current_waiting_timer = 0.0
		if is_waiting_song_cung:
			_close_song_cung_modal()
		if is_waiting_dodge:
			_close_dodge_reaction_state()
		if is_waiting_rescue:
			_close_rescue_modal()
		reaction_submission_pending = false
		if server_turn_seat == my_seat:
			if not is_player_turn:
				slashes_used_this_turn = int(state.get("slashesUsedThisTurn", 0))
				doi_do_used_this_turn = false
				muu_dinh_used_this_turn = false
				if generals_data.has(my_seat):
					generals_data[my_seat]["diem_trong_used"] = false
				is_using_trac_lac = false
			is_player_turn = true
			is_discard_phase = false
			current_turn_timer = float(server_turn_timer)
			if is_instance_valid(selected_card_ui) and (selected_card_ui.card_name == BORROW_SWORD or selected_card_ui.card_name in CARD_REMOVAL_SCROLLS):
				_update_action_btn()
			end_turn_btn.visible = true
			end_turn_btn.disabled = false
			end_turn_btn.text = "KẾT THÚC LƯỢT"
			turn_indicator.text = "⏳ LƯỢT CỦA BẠN (%ds)" % server_turn_timer
			if not card_play_btn.visible:
				desc_text.text = "💡 Lượt của bạn: Hãy chọn bài trên tay và mục tiêu để tấn công!"
		else:
			is_player_turn = false
			remote_turn_timer = float(server_turn_timer)
			end_turn_btn.visible = false
			card_play_btn.visible = false
			turn_indicator.text = "⏳ LƯỢT %s (GHẾ %d) - %ds..." % [turn_gen_name, server_turn_seat, server_turn_timer]
			desc_text.text = ""
			if selected_card_ui and is_instance_valid(selected_card_ui):
				if selected_card_ui.has_method("set_selected"):
					selected_card_ui.set_selected(false)
				selected_card_ui = null
			_update_action_btn()

	elif server_phase == "AWAIT_CHINH_THONG_TARGET":
		is_player_turn = false
		if server_waiting_seat == my_seat:
			is_targeting_chinh_thong = true
			end_turn_btn.visible = true
			end_turn_btn.disabled = false
			end_turn_btn.text = "TỪ CHỐI"
			turn_indicator.text = "📜 CHÍNH THỐNG: CHỌN NGƯỜI (%ds)" % server_waiting_timer
			desc_text.text = "Chọn 1 người khác; họ phải giao 1 lá hoặc lộ toàn bộ bài trên tay."
		else:
			is_targeting_chinh_thong = false
			end_turn_btn.visible = false
		_update_action_btn()

	elif server_phase == "AWAIT_CHINH_THONG_GIVE":
		is_player_turn = false
		card_play_btn.visible = false
		end_turn_btn.visible = false
		if server_waiting_seat == my_seat and not is_waiting_dodge:
			_prompt_reaction_modal("📜 CHÍNH THỐNG", "Chọn 1 lá để giao; hoặc bấm [LỘ BÀI].", "Bài", "LỘ BÀI", "GIAO 1 LÁ", server_waiting_timer, false, true, false, false)
			custom_reaction_callback = func(accepted: bool, card_info: Dictionary):
				NetworkClient.send_respond_action(accepted, str(card_info.get("id", "")))

	elif server_phase == "AWAIT_KHOAN_HOA":
		is_player_turn = false
		if server_waiting_seat == my_seat:
			is_targeting_khoan_hoa = true
			end_turn_btn.visible = true
			end_turn_btn.disabled = false
			end_turn_btn.text = "CHỈ MÌNH RÚT"
			turn_indicator.text = "🤝 KHOAN HÒA: CHỌN THÊM 1 NGƯỜI (%ds)" % server_waiting_timer
			desc_text.text = "Chọn tối đa 2 người khác, mỗi người rút 1 lá; hoặc bấm bỏ qua để kết thúc."
		else:
			is_targeting_khoan_hoa = false
			end_turn_btn.visible = false
		_update_action_btn()

	elif server_phase == "AWAIT_XUNG_VUONG_TARGET":
		is_player_turn = false
		if server_waiting_seat == my_seat:
			is_targeting_khoan_hoa = false
			card_play_btn.visible = true
			end_turn_btn.visible = true
			end_turn_btn.text = "BỎ QUA"
			turn_indicator.text = "👑 XƯNG VƯƠNG: CHỌN NGƯỜI (%ds)" % server_waiting_timer
			desc_text.text = "Chọn tối đa 2 người chơi khác để họ tự bỏ 1 lá trên tay hoặc trang bị."
		else:
			card_play_btn.visible = false
			end_turn_btn.visible = false
		_update_action_btn()

	elif server_phase == "AWAIT_NGHIA_TU":
		is_player_turn = false
		card_play_btn.visible = false
		end_turn_btn.visible = false
		if server_waiting_seat == my_seat and not is_waiting_dodge:
			var protected_seat := int(state.get("nghiaTuTargetSeat", 0))
			if protected_seat <= 0:
				var last_action = state.get("lastAction", {})
				if last_action is Dictionary and str(last_action.get("type", "")) == "NGHIA_TU_PROMPT":
					protected_seat = int(last_action.get("targetSeat", 0))
			var protected_general = generals_data.get(protected_seat, {})
			var protected_name := str(protected_general.get("name", "người chơi bị thương")) if protected_general is Dictionary else "người chơi bị thương"
			is_waiting_nghia_tu = true
			_prompt_oai_nhuoc(state.get("activeCard", {}), server_waiting_timer)
			is_waiting_nghia_tu = true
			dodge_title_lbl.text = "🛡️ NGHĨA TỬ"
			dodge_desc_lbl.text = "Chọn 1 lá để chịu thay 1 sát thương cho %s rồi rút 3 lá; hoặc từ chối." % protected_name
			dodge_pass_btn.text = "TỪ CHỐI"
			turn_indicator.text = "🛡️ NGHĨA TỬ: CHỊU THAY CHO %s? (%ds)" % [protected_name.to_upper(), server_waiting_timer]
			_update_oai_nhuoc_selection()

	elif server_phase in ["AWAIT_UAT_KHI", "AWAIT_UAT_KHI_TARGET"]:
		card_play_btn.visible = false
		is_player_turn = false
		if server_waiting_seat == my_seat:
			if not uat_khi_pending:
				_begin_uat_khi_prompt()
			uat_khi_pending = true
			end_turn_btn.visible = true
			end_turn_btn.text = "BỎ QUA"
			end_turn_btn.disabled = uat_khi_submission_pending
			turn_indicator.text = "💢 UẤT KHÍ: CHỌN MỤC TIÊU (%ds)" % server_waiting_timer
			card_play_btn.visible = true
			card_play_btn.disabled = uat_khi_submission_pending or uat_khi_target_seat <= 0
			card_play_btn.text = "💢 CHỌN MỤC TIÊU UẤT KHÍ" if uat_khi_target_seat <= 0 else "💢 CHO %s HỒI 1 MÁU & RÚT 2 LÁ" % generals_data[uat_khi_target_seat]["name"].to_upper()
			desc_text.text = "💢 [UẤT KHÍ] Chọn người còn sống (tối đa 2 người) để hồi 1 máu và rút 2 lá."
		else:
			end_turn_btn.visible = false
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "💢 ĐANG CHỜ %s DÙNG UẤT KHÍ (%ds)..." % [wait_name.to_upper(), server_waiting_timer]
			desc_text.text = "💢 %s đang chọn mục tiêu [UẤT KHÍ]." % wait_name

	elif server_phase == "AWAIT_KHOI_BINH":
		is_player_turn = false
		if server_waiting_seat == my_seat:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			card_play_btn.text = "⚔️ PHÁT ĐỘNG KHỞI BINH"
			end_turn_btn.visible = true
			end_turn_btn.disabled = false
			end_turn_btn.text = "TỪ CHỐI"
			turn_indicator.text = "⚔️ KHỞI BINH: QUYẾT ĐỊNH (%ds)" % server_waiting_timer
			desc_text.text = "⚔️ [KHỞI BINH]: Cho bạn và người dùng Trảm rút 1 lá (nếu bạn rút bài Đỏ tiếp tục rút)."
		else:
			card_play_btn.visible = false
			end_turn_btn.visible = false

	elif server_phase == "AWAIT_HUYNH_TRUONG":
		if server_waiting_seat == my_seat:
			huynh_truong_pending = true
			is_player_turn = true
			end_turn_btn.visible = true
			end_turn_btn.disabled = false
			end_turn_btn.text = "TỪ CHỐI"
			turn_indicator.text = "🤝 HUYNH TRƯỞNG: CHỌN TƯỚNG VÀ BÀI (%ds)" % server_waiting_timer
			desc_text.text = "🤝 [HUYNH TRƯỞNG]: Đưa 1 lá trên tay cho người khác, sau đó rút 2 lá; hoặc từ chối."
			_update_action_btn()
		else:
			huynh_truong_pending = false
			card_play_btn.visible = false
			end_turn_btn.visible = false

	elif server_phase == "AWAIT_NGHICH_Y":
		is_player_turn = false
		if server_waiting_seat == my_seat:
			if previous_server_phase != server_phase:
				is_targeting_nghich_y = true
				selected_nghich_y_card_id = ""
				selected_target_seat = -1
				if selected_card_ui and is_instance_valid(selected_card_ui):
					selected_card_ui.set_selected(false)
				selected_card_ui = null
			card_play_btn.visible = is_targeting_nghich_y
			end_turn_btn.visible = is_targeting_nghich_y
			end_turn_btn.text = "BỎ QUA"
			turn_indicator.text = "🌀 NGHỊCH Ý: CHỌN BÀI VÀ MỤC TIÊU (%ds)" % server_waiting_timer
			desc_text.text = "Chọn 1 lá bỏ và 1 người khác trong tầm đánh để chuyển Trảm."
			_update_action_btn()
		else:
			is_targeting_nghich_y = false
			card_play_btn.visible = false
			end_turn_btn.visible = false

	elif server_phase == "AWAIT_DAN_CAU":
		is_player_turn = false
		if server_waiting_seat == my_seat and not is_waiting_dodge and not reaction_submission_pending:
			_prompt_reaction_modal("🌉 DẪN CẦU", "Đánh 1 lá Trảm vào mục tiêu chỉ định, hoặc để Kiều Công Tiễn chọn cướp 2 lá trong vùng chơi.", "Trảm", "🗡️ BỊ CƯỚP 2 LÁ", "⚔️ CHỌN TRẢM", server_waiting_timer, false, true, false, false)
		else:
			card_play_btn.visible = false
			end_turn_btn.visible = false
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "🌉 ĐANG CHỜ %s PHẢN ỨNG DẪN CẦU (%ds)..." % [wait_name.to_upper(), server_waiting_timer]
			desc_text.text = "🌉 %s đang chọn Trảm mục tiêu chỉ định hoặc chấp nhận để Kiều Công Tiễn cướp 2 lá..." % wait_name

	elif server_phase == "AWAIT_OAI_NHUOC":
		is_player_turn = false
		end_turn_btn.visible = false
		card_play_btn.visible = false
		if server_waiting_seat == my_seat and not is_waiting_dodge:
			_prompt_oai_nhuoc(state.get("activeCard", {}), server_waiting_timer)
			turn_indicator.text = "🐘 OAI NHƯỢC: BỎ 1 LÁ + ĐỠ HOẶC CHỊU ĐÒN (%ds)" % server_waiting_timer
		elif server_waiting_seat != my_seat:
			turn_indicator.text = "🐘 ĐANG CHỜ MỤC TIÊU CHỌN OAI NHƯỢC (%ds)..." % server_waiting_timer

	elif server_phase in ["AWAIT_AN_DAN", "AWAIT_AN_DAN_DUEL", "AWAIT_DA_TRACH_DISCARD", "AWAIT_HOA_DAN", "AWAIT_DUNG_NUOC", "AWAIT_HAN_LAM", "AWAIT_VAN_SACH", "AWAIT_TRUNG_KIEN", "AWAIT_TRU_QUAN", "AWAIT_COT_KINH_TARGET", "AWAIT_TRUNG_TIET", "AWAIT_CAN_VE", "AWAIT_THU_PHUC", "AWAIT_PHO_TA", "AWAIT_THAN_CHINH_LE_HOAN", "AWAIT_NHIEP_CHINH", "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "AWAIT_NHIEP_CHINH_HEAL", "AWAIT_TRAO_BAO_EQUIP", "AWAIT_HICH_NGHIA_REVIVE"]:
		is_player_turn = false
		if server_waiting_seat == my_seat:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			end_turn_btn.visible = true
			end_turn_btn.disabled = false
			end_turn_btn.text = "TỪ CHỐI"
			if server_phase == "AWAIT_TRAO_BAO_EQUIP":
				var eq_name = "trang bị"
				if state.has("pendingTraoBao") and state["pendingTraoBao"] is Dictionary:
					var eq_card = state["pendingTraoBao"].get("card", {})
					eq_name = str(eq_card.get("name", "Trang bị"))
				card_play_btn.text = "👑 ĐEO NGAY"
				end_turn_btn.text = "GIỮ TRÊN TAY"
				turn_indicator.text = "👑 TRAO BÀO: ĐEO NGAY TRANG BỊ? (%ds)" % server_waiting_timer
				desc_text.text = "Dương Vân Nga trao [%s] cho bạn. Chọn ĐEO NGAY hoặc GIỮ TRÊN TAY (sau đó hồi 1 Máu)." % eq_name
			elif server_phase == "AWAIT_DA_TRACH_DISCARD":
				card_play_btn.text = "🌙 BỎ 1 LÁ"
				end_turn_btn.text = "BỎ QUA"
				turn_indicator.text = "🌙 DẠ TRẠCH: BỎ THÊM 1 LÁ? (%ds)" % server_waiting_timer
				desc_text.text = "Bạn có muốn bỏ 1 lá bài không?"
				_update_action_btn()
			elif server_phase == "AWAIT_AN_DAN_DUEL":
				card_play_btn.text = "🏘️ CHỌN MỤC TIÊU HUYẾT CHIẾN"
				turn_indicator.text = "🏘️ AN DÂN: CHỌN MỤC TIÊU HUYẾT CHIẾN (%ds)" % server_waiting_timer
				desc_text.text = "Sau khi di chuyển Cẩm Nang Trì Hoãn, chọn 1 mục tiêu để xem như sử dụng Huyết Chiến."
			elif server_phase == "AWAIT_AN_DAN":
				card_play_btn.text = "🏘️ PHÁT ĐỘNG AN DÂN"
				turn_indicator.text = "🏘️ AN DÂN: QUYẾT ĐỊNH (%ds)" % server_waiting_timer
				desc_text.text = "Bỏ qua rút bài để chuyển 1 Cẩm Nang Trì Hoãn đang đặt lên một người sang người khác."
			elif server_phase == "AWAIT_HOA_DAN":
				card_play_btn.text = "🌾 PHÁT ĐỘNG HÓA DÂN"
				turn_indicator.text = "🌾 HÓA DÂN: QUYẾT ĐỊNH (%ds)" % server_waiting_timer
				desc_text.text = "Bỏ 1 Trang bị bất kỳ để hồi 1 Máu."
			elif server_phase == "AWAIT_DUNG_NUOC":
				card_play_btn.text = "🏯 PHÁT ĐỘNG DỰNG NƯỚC"
				turn_indicator.text = "🏯 DỰNG NƯỚC: QUYẾT ĐỊNH (%ds)" % server_waiting_timer
				desc_text.text = "Bỏ qua rút 2 lá để hồi 1 Máu và lấy ngẫu nhiên 1 lá bài Đỏ từ xấp bỏ nếu có."
			elif server_phase == "AWAIT_HAN_LAM":
				var han_card = _get_han_lam_revealed_card(state, current_delta)
				var han_name = str(han_card.get("name", "lá trên cùng")) if han_card is Dictionary else "lá trên cùng"
				card_play_btn.text = "📖 ĐỂ TRÊN CÙNG [%s]" % han_name.to_upper()
				end_turn_btn.text = "ĐẶT XUỐNG ĐÁY"
				turn_indicator.text = "📖 HÁN LÂM: ĐỂ TRÊN CÙNG HAY XUỐNG ĐÁY? (%ds)" % server_waiting_timer
				desc_text.text = "Lá trên cùng là [%s]. Chọn để trên cùng hoặc xuống đáy, sau đó rút 1 lá." % han_name
			elif server_phase == "AWAIT_VAN_SACH":
				card_play_btn.text = "📚 BỎ LÁ ĐỂ RÚT 1 LÁ"
				end_turn_btn.text = "BỎ QUA"
				turn_indicator.text = "📚 VĂN SÁCH: BỎ 1 LÁ ĐỂ RÚT HOẶC DÙNG LẠI (%ds)" % server_waiting_timer
				desc_text.text = "Sau khi dùng Cẩm Nang thứ hai trong lượt, chọn 1 lá trên tay để bỏ rồi chọn Rút 1 lá hoặc Dùng lại cẩm nang vừa dùng."
				_update_action_btn()
			elif server_phase == "AWAIT_TRU_QUAN":
				card_play_btn.text = "👑 GIẢM 1 MÁU RÚT 2 LÁ"
				turn_indicator.text = "👑 TRỮ QUÂN: RÚT THÊM 2 LÁ? (%ds)" % server_waiting_timer
				desc_text.text = "Tự giảm 1 Máu để được rút thêm 2 lá bài ở đầu giai đoạn rút bài."
			elif server_phase == "AWAIT_COT_KINH_TARGET":
				card_play_btn.text = "🏛️ CHỌN MỤC TIÊU BỎ BÀI"
				turn_indicator.text = "🏛️ CỘT KINH: CHỌN NGƯỜI CHƠI BỎ BÀI (%ds)" % server_waiting_timer
				desc_text.text = "🏛️ [Cột Kinh]: Bạn vừa mất máu! Hãy chọn 1 người chơi khác để bắt người đó phải bỏ 1 lá bài trên tay (hoặc bấm [Từ Chối] để bỏ qua)."
			elif server_phase == "AWAIT_TRUNG_TIET":
				card_play_btn.text = "🛡️ MẤT 1 MÁU RÚT 3 LÁ"
				turn_indicator.text = "🛡️ TRUNG TIẾT: CỨU NẠN NHÂN (%ds)" % server_waiting_timer
				desc_text.text = "Tự mất 1 Máu để rút 3 lá (nếu nạn nhân sống sót, bạn rút thêm 1 lá)."
			elif server_phase == "AWAIT_CAN_VE":
				card_play_btn.text = "🛡️ ĐỠ TRẢM THAY ĐỒNG ĐỘI"
				turn_indicator.text = "🛡️ CẬN VỆ: CHUYỂN TRẢM SANG BẢN THÂN (%ds)" % server_waiting_timer
				desc_text.text = "Thay đổi mục tiêu bị Trảm của người trong Tầm 1 thành bản thân."
			elif server_phase == "AWAIT_THU_PHUC":
				card_play_btn.text = "👑 CHỌN MỤC TIÊU THU PHỤC"
				turn_indicator.text = "👑 THU PHỤC: LẤY 1 LÁ BÀI TỪ TAY (%ds)" % server_waiting_timer
				desc_text.text = "Chọn 1 người chơi có số Máu không ít hơn bạn để lấy 1 lá bài ngẫu nhiên từ tay họ."
			elif server_phase == "AWAIT_PHO_TA":
				card_play_btn.text = "📜 CHỌN NGƯỜI NHẬN BÀI"
				turn_indicator.text = "📜 PHÒ TÁ: CHO NGƯỜI KHÁC RÚT 2 LÁ (%ds)" % server_waiting_timer
				desc_text.text = "Chọn 1 người chơi khác để họ rút 2 lá thay bạn, bản thân bạn rút 1 lá."
			elif server_phase == "AWAIT_THAN_CHINH_LE_HOAN":
				card_play_btn.text = "⚔️ GIAO 1 LÁ BÀI"
				end_turn_btn.text = "CHỊU 1 SÁT THƯƠNG"
				turn_indicator.text = "⚔️ THÂN CHINH: GIAO BÀI HOẶC CHỊU ĐÒN (%ds)" % server_waiting_timer
				desc_text.text = "Chọn 1 lá bài trên tay để giao cho Lê Hoàn, hoặc chọn chịu thêm 1 sát thương."
			elif server_phase == "AWAIT_NHIEP_CHINH":
				end_turn_btn.text = "BỎ QUA"
				turn_indicator.text = "👑 NHIẾP CHÍNH: ĐẤU ĐIỂM HỒI MÁU (%ds)" % server_waiting_timer
				if selected_target_seat > 0 and generals_data.has(selected_target_seat):
					var opp_name = generals_data[selected_target_seat]["name"]
					card_play_btn.text = "👑 ĐẤU ĐIỂM → %s" % opp_name.to_upper()
					card_play_btn.disabled = (selected_card_ui == null)
				else:
					card_play_btn.text = "👑 CHỌN ĐỐI THỦ & 1 LÁ"
					card_play_btn.disabled = true
				desc_text.text = "Chọn 1 lá bài trên tay và 1 người chơi khác để đấu điểm rank; nếu thắng giúp 1 người mất máu hồi 1 Máu."
			elif server_phase == "AWAIT_NHIEP_CHINH_DUEL_OPPONENT":
				end_turn_btn.visible = false
				turn_indicator.text = "👑 NHIẾP CHÍNH: CHỌN 1 LÁ ĐẤU ĐIỂM (%ds)" % server_waiting_timer
				if selected_card_ui != null and is_instance_valid(selected_card_ui):
					var opp_card_info = _get_card_info_from_ui(selected_card_ui)
					card_play_btn.text = "👑 RA LÁ: [%s]" % str(opp_card_info.get("name", "Bài")).to_upper()
					card_play_btn.disabled = false
				else:
					card_play_btn.text = "👑 CHỌN 1 LÁ TRÊN TAY"
					card_play_btn.disabled = true
				desc_text.text = "Dương Vân Nga kích hoạt [Nhiếp Chính] đấu điểm! Hãy chọn 1 lá bài trên tay để so điểm rank."
			elif server_phase == "AWAIT_NHIEP_CHINH_HEAL":
				end_turn_btn.visible = false
				turn_indicator.text = "👑 NHIẾP CHÍNH THẮNG: CHỌN NGƯỜI HỒI MÁU (%ds)" % server_waiting_timer
				if selected_target_seat > 0 and generals_data.has(selected_target_seat):
					var heal_name = generals_data[selected_target_seat]["name"]
					card_play_btn.text = "👑 HỒI 1 MÁU → %s" % heal_name.to_upper()
					card_play_btn.disabled = false
				else:
					card_play_btn.text = "👑 CHỌN NGƯỜI ĐANG MẤT MÁU"
					card_play_btn.disabled = true
				desc_text.text = "Bạn đã thắng đấu điểm! Hãy nhấp chọn 1 người đang bị mất máu để hồi 1 Máu."
			elif server_phase == "AWAIT_HICH_NGHIA_REVIVE":
				card_play_btn.visible = true
				card_play_btn.disabled = false
				card_play_btn.text = "✨ HỒI 4 MÁU"
				end_turn_btn.visible = true
				end_turn_btn.disabled = false
				end_turn_btn.text = "TỪ CHỐI"
				turn_indicator.text = "✨ HỊCH NGHĨA: HỒI 4 MÁU? (%ds)" % server_waiting_timer
				desc_text.text = "Máu của bạn về 0. Bạn có thể chọn hồi lên đến 4 máu và mất kỹ năng này (giới hạn trữ bài vĩnh viễn là 4)."
			elif server_phase == "AWAIT_TRUNG_KIEN":
				card_play_btn.text = "🛡️ PHÁT ĐỘNG TRUNG KIÊN (RÚT 3 LÁ)"
				turn_indicator.text = "🛡️ TRUNG KIÊN: CỨU NGƯỜI SẮP TỬ TRẬN (%ds)" % server_waiting_timer
				desc_text.text = "Tự giảm 1 Máu để giúp người đó hồi đến 1 Máu. Sau đó, bạn rút 3 lá bài."
			else:
				card_play_btn.text = "🛡️ PHÁT ĐỘNG TRUNG KIÊN"
				turn_indicator.text = "🛡️ TRUNG KIÊN: CỨU NGƯỜI SẮP TỬ TRẬN (%ds)" % server_waiting_timer
		else:
			card_play_btn.visible = false
			end_turn_btn.visible = false
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			if server_phase == "AWAIT_COT_KINH_TARGET":
				turn_indicator.text = "🏛️ ĐANG CHỜ %s PHÁT ĐỘNG CỘT KINH (%ds)..." % [wait_name.to_upper(), server_waiting_timer]
				desc_text.text = "🏛️ %s vừa mất máu, đang phát động [Cột Kinh] để chỉ định 1 người chơi khác phải tự bỏ 1 lá trên tay..." % wait_name
			elif server_phase == "AWAIT_NHIEP_CHINH":
				turn_indicator.text = "👑 ĐANG CHỜ %s PHÁT ĐỘNG NHIẾP CHÍNH (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "👑 %s đang quyết định đấu điểm [Nhiếp Chính]..." % wait_name
			elif server_phase == "AWAIT_HICH_NGHIA_REVIVE":
				turn_indicator.text = "✨ ĐANG CHỜ %s QUYẾT ĐỊNH HỊCH NGHĨA (%ds)..." % [wait_name.to_upper(), server_waiting_timer]
				desc_text.text = "✨ %s đang chọn hồi 4 Máu bằng [Hịch Nghĩa]..." % wait_name
			elif server_phase == "AWAIT_NHIEP_CHINH_DUEL_OPPONENT":
				turn_indicator.text = "👑 ĐANG CHỜ %s RA LÁ ĐẤU ĐIỂM (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "👑 %s đang chọn 1 lá trên tay để đấu điểm..." % wait_name
			elif server_phase == "AWAIT_NHIEP_CHINH_HEAL":
				turn_indicator.text = "👑 ĐANG CHỜ %s CHỌN NGƯỜI HỒI MÁU (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "👑 %s đang chọn người mất máu để hồi 1 Máu..." % wait_name
			elif server_phase == "AWAIT_TRAO_BAO_EQUIP":
				turn_indicator.text = "👑 ĐANG CHỜ %s CHỌN TRANG BỊ (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "👑 %s đang quyết định trang bị [Trao Bào]..." % wait_name
			elif server_phase == "AWAIT_THAN_CHINH_LE_HOAN":
				turn_indicator.text = "⚔️ ĐANG CHỜ %s PHẢN HỒI THÂN CHINH (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "⚔️ %s đang chọn giao 1 lá bài hoặc chịu 1 sát thương..." % wait_name
			else:
				turn_indicator.text = "⏳ ĐANG CHỜ %s QUYẾT ĐỊNH (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "⏳ Đang chờ %s phản hồi..." % wait_name

	elif server_phase == "AWAIT_NAM_QUOC_SON_HA":
		is_player_turn = false
		if server_waiting_seat == my_seat:
			card_play_btn.visible = true
			card_play_btn.disabled = false
			end_turn_btn.visible = true
			end_turn_btn.disabled = false
			end_turn_btn.text = "BỎ QUA"
			if selected_nam_quoc_targets.size() > 0:
				card_play_btn.text = "⚔️ TĂNG TẦM: %d TƯỚNG (+1 TẦM)" % selected_nam_quoc_targets.size()
			else:
				card_play_btn.text = "📜 TĂNG TẦM: TẤT CẢ ĐỒNG MINH (+1 TẦM)"
			turn_indicator.text = "📜 NAM QUỐC SƠN HÀ: CHỌN MỤC TIÊU TĂNG TẦM (%ds)" % server_waiting_timer
			desc_text.text = "📜 [Nam Quốc Sơn Hà]: Nhấp vào các tướng trên bàn để chọn ai được tăng 1 tầm đánh trong 1 lượt, rồi nhấn nút Xác nhận (hoặc nhấn nút luôn để tăng tầm cho toàn đội, hoặc Bỏ qua)."
		else:
			card_play_btn.visible = false
			end_turn_btn.visible = false
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "📜 ĐANG CHỜ %s CHỌN MỤC TIÊU NAM QUỐC SƠN HÀ (%ds)..." % [wait_name.to_upper(), server_waiting_timer]
			desc_text.text = "📜 %s đang chọn mục tiêu để tăng 1 tầm đánh theo [Nam Quốc Sơn Hà]..." % wait_name

	elif server_phase == "AWAIT_THU_PHAP_DISCARD":
		is_player_turn = false
		card_play_btn.visible = false
		end_turn_btn.visible = false
		if server_waiting_seat == my_seat:
			if not is_waiting_dodge:
				_prompt_reaction_modal(
					"📜 THỦ PHÁP (LÝ NHẬT TÔN)",
					"Bạn đã kích hoạt [Thủ Pháp] và rút 3 lá bài.\nHãy chọn 1 lá bài trên tay để bỏ hoàn tất lượt:",
					"Bỏ bài",
					"",
					"🗑️ BỎ LÁ",
					server_waiting_timer,
					false,
					false,
					false,
					false
				)
				custom_reaction_callback = func(accepted: bool, card_info: Dictionary):
					var cid = str(card_info.get("id", ""))
					NetworkClient.send_respond_action(true, cid)
			elif dodge_timer_lbl and is_instance_valid(dodge_timer_lbl):
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
		else:
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "📜 ĐANG CHỜ %s BỎ BÀI THEO THỦ PHÁP (%ds)..." % [wait_name, server_waiting_timer]
			desc_text.text = "📜 %s đang chọn 1 lá trên tay để bỏ theo kỹ năng [Thủ Pháp]..." % wait_name

	elif server_phase == "AWAIT_THANG_MOC":
		is_player_turn = false
		card_play_btn.visible = false
		end_turn_btn.visible = false
		_refresh_local_skill_buttons(my_seat)
		if server_waiting_seat == my_seat:
			if (reaction_submission_pending or card_pick_submission_pending) and card_pick_submitted_selection_id == "THANG_MOC_SUBMITTED":
				return
			var thang_moc_data = state.get("pendingThangMoc", {}) if state.get("pendingThangMoc") is Dictionary else {}
			var caster_s = int(thang_moc_data.get("casterSeat", server_turn_seat))
			var available_scrolls = thang_moc_data.get("availableScrolls", [])
			if not card_pick_modal.visible or card_pick_effect_type != "THANG_MOC":
				_show_thang_moc_modal(caster_s, available_scrolls)
			turn_indicator.text = "📜 THANG MỘC: CHỌN CẨM NANG (%ds)" % server_waiting_timer
			desc_text.text = "📜 Kích hoạt [Thang Mộc] để rút 2 lá và tự gài 1 Cẩm Nang Trì Hoãn, hoặc bấm [TỪ CHỐI]."
		else:
			if card_pick_modal.visible and card_pick_effect_type == "THANG_MOC":
				card_pick_modal.visible = false
				card_pick_effect_type = ""
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "📜 ĐANG CHỜ %s QUYẾT ĐỊNH THANG MỘC (%ds)..." % [wait_name, server_waiting_timer]
			desc_text.text = "📜 %s đang xem xét kích hoạt kỹ năng [Thang Mộc]..." % wait_name

	elif server_phase == "AWAIT_CAN_GIAN":
		is_player_turn = false
		card_play_btn.visible = false
		end_turn_btn.visible = false
		if server_waiting_seat == my_seat:
			if not is_waiting_dodge:
				var pending_cg = state.get("pendingCanGian", {}) if state.get("pendingCanGian") is Dictionary else {}
				var scroll_card = pending_cg.get("card", {}) if pending_cg.get("card") is Dictionary else {}
				var scroll_name = str(scroll_card.get("name", "Cẩm nang trì hoãn"))
				var tgt_seat = int(pending_cg.get("targetSeat", 0))
				var tgt_name = "bản thân"
				if tgt_seat > 0 and tgt_seat != my_seat and generals_data.has(tgt_seat):
					tgt_name = generals_data[tgt_seat].get("name", "Ghế %d" % tgt_seat)
				elif tgt_seat == my_seat:
					tgt_name = "bản thân"
				var prompt_msg = "Cẩm nang [%s] đang gài vào %s.\nBỏ 1 lá bài màu ĐỎ trên tay để hủy bỏ, hoặc chọn [TỪ CHỐI]:" % [scroll_name, tgt_name]
				_prompt_reaction_modal("📜 CAN GIÁN (LÝ ĐẠO THÀNH)", prompt_msg, "Bỏ bài Đỏ", "TỪ CHỐI", "📜 CAN GIÁN", server_waiting_timer, false, false, false, false)
				custom_reaction_callback = func(accepted: bool, card_info: Dictionary):
					var cid = str(card_info.get("id", "")) if accepted else ""
					NetworkClient.send_respond_action(accepted, cid)
			elif dodge_timer_lbl and is_instance_valid(dodge_timer_lbl):
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
		else:
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "📜 ĐANG CHỜ %s QUYẾT ĐỊNH CAN GIÁN (%ds)..." % [wait_name, server_waiting_timer]
			desc_text.text = "📜 %s đang xem xét kích hoạt kỹ năng [Can Gián]..." % wait_name

	elif server_phase == "AWAIT_AN_TICH":
		is_player_turn = false
		if server_waiting_seat == my_seat and not is_waiting_dodge:
			_prompt_reaction_modal("🌫️ ẨN TÍCH", "Chọn 1 lá trên tay để đặt úp làm Đỡ, hoặc bỏ qua.", "Bài", "BỎ QUA", "🌫️ ĐẶT ẨN", server_waiting_timer, false, true, false, false)
			custom_reaction_callback = func(accepted: bool, card_info: Dictionary):
				NetworkClient.send_respond_action(accepted, str(card_info.get("id", "")))
		else:
			card_play_btn.visible = false
			end_turn_btn.visible = false

	elif server_phase == "AWAIT_THU_MUC":
		is_player_turn = false
		if server_waiting_seat == my_seat and not is_waiting_dodge:
			_prompt_reaction_modal("🛡️ THỦ MỤC", "Bỏ 1 lá bài Đỏ hoặc bài Trắng để giảm 1 sát thương Trảm, hoặc bỏ qua.", "Bỏ bài Đỏ/Trắng", "BỎ QUA", "🛡️ BỎ LÁ ĐỎ/TRẮNG", server_waiting_timer, false, true, false, false)
			custom_reaction_callback = func(accepted: bool, card_info: Dictionary):
				NetworkClient.send_respond_action(accepted, str(card_info.get("id", "")))
		elif server_waiting_seat != my_seat:
			card_play_btn.visible = false
			end_turn_btn.visible = false

	elif server_phase == "AWAIT_MUU_DINH_CHOICE":
		is_player_turn = false
		card_play_btn.visible = false
		end_turn_btn.visible = false
		if server_waiting_seat == my_seat:
			var cards_to_show = []
			if state.has("muuDinhCards") and state["muuDinhCards"] is Array and not state["muuDinhCards"].is_empty():
				cards_to_show = state["muuDinhCards"]
			elif state.has("pendingMuuDinh") and state["pendingMuuDinh"] is Dictionary and state["pendingMuuDinh"].has("cards"):
				cards_to_show = state["pendingMuuDinh"]["cards"]
			_show_muu_dinh_modal(cards_to_show, "ĐANG CHỜ DỮ LIỆU 2 LÁ BÀI...")
			turn_indicator.text = "📜 MƯU ĐỊNH: CHỌN 1 LÁ & 1 NGƯỜI (%ds)" % server_waiting_timer
			desc_text.text = "📜 Đang xem 2 lá đầu xấp bài. Hãy chọn 1 lá để trao cho 1 người chơi!"
		else:
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			_show_muu_dinh_modal([], "ĐANG CHỜ %s CHỌN MƯU ĐỊNH..." % wait_name.to_upper())
			turn_indicator.text = "📜 ĐANG CHỜ %s CHỌN MƯU ĐỊNH (%ds)..." % [wait_name, server_waiting_timer]
			desc_text.text = "📜 %s đang xem 2 lá đầu xấp bài để chọn Mưu Định..." % wait_name

	elif server_phase == "AWAIT_PHONG_DUYEN":
		is_player_turn = false
		card_play_btn.visible = false
		end_turn_btn.visible = false
		var pd_cards: Array = []
		var pending_pd = state.get("pendingPhongDuyen", null)
		if pending_pd is Dictionary and pending_pd.get("cards") is Array:
			pd_cards = pending_pd["cards"]
		var wait_gen_pd = generals_data.get(server_waiting_seat, {})
		var wait_name_pd = wait_gen_pd.get("name", "Ghế %d" % server_waiting_seat) if wait_gen_pd is Dictionary else "Ghế %d" % server_waiting_seat
		if server_waiting_seat == my_seat:
			_show_phong_duyen_modal(pd_cards, true, false, server_waiting_seat)
			turn_indicator.text = "🛡️ PHÒNG DUYỆN: CHỌN LÁ KHÁC MÀU (%ds)" % server_waiting_timer
			desc_text.text = "🛡️ Phòng Duyện: Lật %d lá trên cùng. Hãy chọn lấy các lá khác màu nhau (Đỏ / Trắng / Vàng / Đen)!" % pd_cards.size()
		else:
			_show_phong_duyen_modal(pd_cards, false, false, server_waiting_seat)
			turn_indicator.text = "🛡️ ĐANG CHỜ %s CHỌN PHÒNG DUYỆN (%ds)..." % [wait_name_pd, server_waiting_timer]
			desc_text.text = "🛡️ %s đang xem %d lá từ [Phòng Duyện]..." % [wait_name_pd, pd_cards.size()]

	elif server_phase == "AWAIT_JUDGEMENT":
		current_waiting_seat = 0
		current_waiting_timer = float(server_waiting_timer if server_waiting_timer > 0 else 3)
		remote_turn_timer = current_waiting_timer
		card_play_btn.visible = false
		end_turn_btn.visible = false
		is_player_turn = false
		turn_indicator.text = "📜 ĐANG PHÁN XÉT: %s..." % turn_gen_name.to_upper()
		desc_text.text = "📜 Đang lật bài phán xét cẩm nang trì hoãn cho %s..." % turn_gen_name
		if generals_data.has(server_turn_seat) and generals_data[server_turn_seat].has("avatar_node") and is_instance_valid(generals_data[server_turn_seat]["avatar_node"]):
			generals_data[server_turn_seat]["avatar_node"].update_turn_timer(int(current_waiting_timer))

	elif server_phase == "AWAIT_BORROW_SWORD":
		card_play_btn.visible = false
		if server_waiting_seat == my_seat:
			var active_c = state.get("activeCard", {})
			if not (active_c is Dictionary):
				active_c = {}
			var forced_target_seat = int(active_c.get("forcedTargetSeat", 0))
			var forced_target = generals_data.get(forced_target_seat, {})
			var target_name = forced_target.get("name", "Ghế %d" % forced_target_seat) if forced_target is Dictionary else "Ghế %d" % forced_target_seat
			if not is_waiting_dodge and not reaction_submission_pending:
				var borrower_seat = int(active_c.get("casterSeat", 0))
				var borrower = generals_data.get(borrower_seat, {})
				var borrower_name = borrower.get("name", "Ghế %d" % borrower_seat) if borrower is Dictionary else "Ghế %d" % borrower_seat
				_prompt_reaction_modal(
					"🗡️ MƯỢN GƯƠM DIỆT ĐỊCH",
					"[Mượn Gươm Diệt Địch] của %s đang ép bạn đánh [Trảm] lên %s.\nBạn phải ra Trảm lên %s hoặc cho %s vũ khí." % [borrower_name, target_name, target_name, borrower_name],
					"Trảm",
					"🎁 CHO VŨ KHÍ",
					"⚔️ ĐÁNH [TRẢM]",
					server_waiting_timer,
					false,
					false,
					false
				)
			dodge_time_left = float(server_waiting_timer)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "🗡️ BẠN PHẢI ĐÁNH %s HOẶC CHO VŨ KHÍ (%ds)!" % [target_name.to_upper(), server_waiting_timer]
		else:
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "🗡️ ĐANG CHỜ %s QUYẾT ĐỊNH MƯỢN GƯƠM (%ds)..." % [wait_name, server_waiting_timer]
			desc_text.text = "🗡️ %s phải đánh Trảm hoặc cho vũ khí." % wait_name

	elif server_phase == "AWAIT_SLASH_DEFENSE":
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.visible = false
		if not (server_waiting_seat == my_seat and is_waiting_dodge):
			_clear_normal_hand_selection()
		var active_c = state.get("activeCard", {})
		if not (active_c is Dictionary):
			active_c = {}
		var atk_s = int(active_c.get("casterSeat", 0))
		var is_tho_binh = bool(active_c.get("thoBinhActive", false))
		if not is_tho_binh and atk_s > 0:
			var atk_gen = generals_data.get(atk_s, {})
			if atk_gen is Dictionary and (_hero_has_skill(atk_gen, "tho_binh") or atk_gen.get("hero_id", -1) == 44):
				if _calculate_distance(atk_s, server_waiting_seat) <= 2:
					is_tho_binh = true

		if server_waiting_seat == my_seat:
			if not is_waiting_dodge and not reaction_submission_pending:
				var dmg = _get_effect_damage(active_c)
				var elem = str(active_c.get("damageElement", active_c.get("element", "NORMAL")))
				var slash_suit = str(active_c.get("suit", ""))
				if generals_data.has(atk_s):
					generals_data[atk_s]["last_slash_suit"] = slash_suit
				_prompt_dodge_reaction(atk_s, dmg, elem, slash_suit, server_waiting_timer)
			dodge_time_left = float(server_waiting_timer)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			if is_tho_binh:
				turn_indicator.text = "🛡️ [THỔ BINH] KHÔNG THỂ DÙNG ĐỠ 1->5 (%ds)" % server_waiting_timer
		else:
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			var wait_gen = generals_data.get(server_waiting_seat, {})
			if not (wait_gen is Dictionary):
				wait_gen = {}
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat)
			if is_tho_binh:
				turn_indicator.text = "🛡️ ĐANG CHỜ %s ĐỠ [THỔ BINH 1->5] (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "🛡️ %s bị Trảm bởi Tông Đản [Thổ Binh] (Cự ly ≤ 2: không thể dùng lá Đỡ từ 1 đến 5)..." % wait_name
			else:
				turn_indicator.text = "🛡️ ĐANG CHỜ %s ĐỠ ĐÒN (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "🛡️ Đang chờ %s phản hồi đòn Trảm..." % wait_name

	elif server_phase == "AWAIT_AOE":
		var active_c = state.get("activeCard", {})
		if not (active_c is Dictionary):
			active_c = {}
		var aoe_name = str(active_c.get("cardName", active_c.get("name", "")))
		var req_name = str(active_c.get("reqName", ""))
		var req_type = str(active_c.get("reqType", ""))
		var wait_rx = str(state.get("waitingReactionType", ""))
		if req_type.is_empty():
			req_type = "DODGE" if wait_rx == "DODGE" else "SLASH"
		if req_name.is_empty():
			req_name = "Đỡ" if req_type == "DODGE" else "Trảm"
		if aoe_name.is_empty() or aoe_name == "Cẩm Nang Diện Rộng":
			aoe_name = "Mưa Tên Liên Châu" if req_type == "DODGE" else "Giặc Tới"
		var atk_s = int(active_c.get("casterSeat", 0))
		if atk_s <= 0 and server_turn_seat > 0:
			atk_s = server_turn_seat
		var atk_gen = generals_data.get(atk_s, {})
		if not (atk_gen is Dictionary):
			atk_gen = {}
		var atk_name = atk_gen.get("name", "Ghế %d" % atk_s)
		var wait_gen = generals_data.get(server_waiting_seat, {})
		if not (wait_gen is Dictionary):
			wait_gen = {}
		var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat)
		if server_waiting_seat == my_seat:
			if not is_waiting_dodge:
				dodge_attacker_seat = atk_s
				var is_giac_toi = "Giặc Tới" in aoe_name or "Bãi Cọc" in aoe_name
				is_giac_toi_reaction = is_giac_toi
				var prompt_title = "🪵 TRẢM GIẶC TỚI" if is_giac_toi else "🏹 NÉ MƯA TÊN LIÊN CHÂU"
				var prompt_desc = "⚠️ [%s] của %s đang tác động lên bạn!\nHãy chạm chọn 1 lá [Trảm] trên tay để Trảm Giặc hoặc bấm [CHỊU ĐÒN]:" % [aoe_name, atk_name] if is_giac_toi else "⚠️ [%s] của %s đang tác động lên bạn!\nHãy chạm chọn 1 lá [%s] trên tay để hóa giải hoặc bấm [CHỊU ĐÒN]:" % [aoe_name, atk_name, req_name]
				var pass_txt = _format_damage_pass_text(_get_effect_damage(active_c))
				var confirm_txt = "⚔️ DÙNG [TRẢM] TRẢM GIẶC" if is_giac_toi else "🛡️ ĐÁNH [%s] ĐỂ NÉ" % req_name.to_upper()
				_prompt_reaction_modal(prompt_title, prompt_desc, req_name, pass_txt, confirm_txt, server_waiting_timer, (req_type == "DODGE"), true, true, false)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "⚠️ BẠN ĐANG BỊ TẤN CÔNG BỞI [%s] (%ds)!" % [aoe_name.to_upper(), server_waiting_timer]
		else:
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			turn_indicator.text = "🏹 [%s]: ĐANG CHỜ %s RA [%s] (%ds)..." % [aoe_name.to_upper(), wait_name, req_name.to_upper(), server_waiting_timer]
			desc_text.text = "🏹 %s đang đợi %s ra lá [%s] để né..." % [aoe_name, wait_name, req_name]

	elif server_phase == "AWAIT_DUEL":
		var active_c = state.get("activeCard", {})
		if not (active_c is Dictionary):
			active_c = {}
		var atk_s = int(active_c.get("casterSeat", 0))
		var atk_gen = generals_data.get(atk_s, {})
		if not (atk_gen is Dictionary):
			atk_gen = {}
		var atk_name = atk_gen.get("name", "Ghế %d" % atk_s)
		var wait_gen = generals_data.get(server_waiting_seat, {})
		if not (wait_gen is Dictionary):
			wait_gen = {}
		var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat)
		var required_slashes = max(1, int(active_c.get("duelRequiredSlashes", 1)))
		var used_slashes = max(0, int(active_c.get("duelSlashesUsed", 0)))
		var remaining_slashes = max(1, required_slashes - used_slashes)
		var phuc_ho_note := "Cần dùng hai lá Trảm mỗi lượt Huyết Chiến do kỹ năng Phục Hổ của Phùng Hưng." if required_slashes > 1 else ""
		var phuc_ho_active := false
		for duel_seat in [int(active_c.get("casterSeat", 0)), int(active_c.get("targetSeat", 0))]:
			if duel_seat > 0 and generals_data.has(duel_seat) and _hero_has_skill(generals_data[duel_seat], "phuc_ho"):
				phuc_ho_active = true
				break

		if server_waiting_seat == my_seat:
			if not is_waiting_dodge:
				dodge_attacker_seat = atk_s
				var prompt_title = "⚔️ HUYẾT CHIẾN ĐỐI KHÁNG"
				var prompt_desc = "⚠️ [Huyết Chiến] của %s đang đối kháng với bạn.\nHãy chạm chọn 1 lá Trảm để đáp trả hoặc bấm [NHẬN THUA]." % atk_name
				if not phuc_ho_note.is_empty():
					prompt_desc += "\n🐯 " + phuc_ho_note
				var pass_txt = _format_damage_pass_text(_get_effect_damage(active_c), "NHẬN THUA")
				var confirm_txt = "⚔️ ĐÁP TRẢ [TRẢM]"
				_prompt_reaction_modal(prompt_title, prompt_desc, "Trảm", pass_txt, confirm_txt, server_waiting_timer, false, true, true, false)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "⚔️ ĐẾN LƯỢT BẠN ĐÁNH TRẢM TRONG HUYẾT CHIẾN (%ds)!" % server_waiting_timer
		else:
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			var slash_label = "%d lá Trảm" % remaining_slashes if remaining_slashes > 1 else "1 lá Trảm"
			turn_indicator.text = "⚔️ HUYẾT CHIẾN: ĐANG CHỜ %s ĐÁNH %s (%ds)..." % [wait_name, slash_label, server_waiting_timer]
			desc_text.text = "⚔️ Đang chờ %s đáp trả %s trong Huyết Chiến..." % [wait_name, slash_label]
			if not phuc_ho_note.is_empty():
				desc_text.text += "\n🐯 " + phuc_ho_note

	elif server_phase == "AWAIT_CHUYEN_CHE_RESPOND":
		var caster_s = int(state.get("chuyenCheSourceSeat", 0))
		if caster_s <= 0 and server_turn_seat > 0:
			caster_s = server_turn_seat
		var caster_gen = generals_data.get(caster_s, {})
		var caster_name = caster_gen.get("name", "Trần Thủ Độ") if caster_gen is Dictionary else "Trần Thủ Độ"
		var wait_gen = generals_data.get(server_waiting_seat, {})
		var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat

		if server_waiting_seat == my_seat:
			if not is_waiting_dodge:
				dodge_attacker_seat = caster_s
				var prompt_title = "⚔️ CHUYÊN CHẾ ĐÒI TRẢM"
				var prompt_desc = "⚠️ [%s] vừa dùng [Chuyên Chế] hủy trang bị của bạn!\nHãy chạm chọn 1 lá Trảm để đáp trả hoặc bấm [CHỊU 1 SÁT THƯƠNG]." % caster_name
				var pass_txt = "CHỊU 1 SÁT THƯƠNG"
				var confirm_txt = "⚔️ ĐÁP TRẢ [TRẢM]"
				_prompt_reaction_modal(prompt_title, prompt_desc, "Trảm", pass_txt, confirm_txt, server_waiting_timer, false, true, true, false)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "⚔️ CHUYÊN CHẾ: ĐÁP TRẢ 1 LÁ TRẢM HOẶC MẤT 1 MÁU (%ds)!" % server_waiting_timer
		else:
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			turn_indicator.text = "⚔️ CHUYÊN CHẾ: ĐANG CHỜ %s ĐÁNH TRẢM (%ds)..." % [wait_name, server_waiting_timer]
			desc_text.text = "⚔️ Đang chờ %s ra 1 lá Trảm đối kháng [Chuyên Chế] của %s..." % [wait_name, caster_name]

	elif server_phase == "AWAIT_NULLIFY":
		var chain = state.get("nullifyChain", {})
		if not (chain is Dictionary):
			chain = {}
		var root_c = chain.get("rootCard", {})
		if not (root_c is Dictionary):
			root_c = {}
		var root_name = root_c.get("name", "Mưu kế")
		var is_canceled = bool(chain.get("isCanceled", false))
		var root_caster_seat = int(chain.get("casterSeat", 0))
		var root_target_seat = int(chain.get("targetSeat", 0))
		var root_caster_name = generals_data[root_caster_seat].get("name", "Ghế %d" % root_caster_seat) if generals_data.has(root_caster_seat) else "Người dùng mưu kế"
		var root_target_name = generals_data[root_target_seat].get("name", "Ghế %d" % root_target_seat) if generals_data.has(root_target_seat) else "toàn bàn"
		var wait_gen = generals_data.get(server_waiting_seat, {})
		if not (wait_gen is Dictionary):
			wait_gen = {}
		var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat)

		if server_waiting_seat == my_seat:
			if not is_waiting_dodge:
				dodge_attacker_seat = 0
				var prompt_title = "📜 DIỆU KẾ PHÁ MƯU"
				var action_intent = "phá bỏ hiệu ứng" if not is_canceled else "khôi phục hiệu lực"
				var prompt_desc = "[%s] của %s đang tác động lên %s.\nHãy chạm chọn [Diệu Kế Phá Mưu] để %s [%s] lên %s, hoặc bấm [BỎ QUA]:" % [root_name, root_caster_name, root_target_name, action_intent, root_name, root_target_name]
				var pass_txt = "BỎ QUA"
				var confirm_txt = "📜 DÙNG DIỆU KẾ"
				_prompt_reaction_modal(prompt_title, prompt_desc, "Diệu Kế", pass_txt, confirm_txt, server_waiting_timer, false, true, false, false)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "📜 BẠN CÓ MUỐN DÙNG DIỆU KẾ PHÁ MƯU KHÔNG (%ds)?" % server_waiting_timer
		else:
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			turn_indicator.text = "📜 ĐANG CÓ NGƯỜI SUY NGHĨ DÙNG DIỆU KẾ PHÁ MƯU (%ds)..." % server_waiting_timer
			desc_text.text = "📜 Đang chờ một người chơi phản hồi Diệu Kế Phá Mưu..."

	elif server_phase in ["AWAIT_HICH_CASTER_DISCARD", "AWAIT_HICH_TARGET_DISCARD"]:
		var active_hich = state.get("activeCard", {})
		if not (active_hich is Dictionary):
			active_hich = {}
		var hich_caster_seat = int(active_hich.get("casterSeat", 0))
		var hich_target_seat = int(active_hich.get("targetSeat", 0))
		var hich_caster = generals_data.get(hich_caster_seat, {})
		var hich_caster_name = hich_caster.get("name", "người phát Hịch") if hich_caster is Dictionary else "người phát Hịch"
		var hich_target = generals_data.get(hich_target_seat, {})
		var hich_target_name = hich_target.get("name", "mục tiêu") if hich_target is Dictionary else "mục tiêu"
		if server_waiting_seat == my_seat:
			if not is_waiting_dodge and not reaction_submission_pending:
				dodge_attacker_seat = hich_caster_seat
				_prompt_reaction_modal(
					"📣 HỊCH TƯỚNG SĨ",
					"[Hịch Tướng Sĩ] của %s đang tác động lên %s.\nChạm chọn 1 lá trên tay để bỏ và nhận Sục Sôi (1 vòng: Trảm không giới hạn, Tầm đánh +1), hoặc bấm [BỎ QUA]." % [hich_caster_name, hich_target_name],
					"Bỏ bài",
					"BỎ QUA",
					"📣 BỎ 1 LÁ NHẬN SỤC SÔI",
					server_waiting_timer,
					false,
					true,
					false,
					false
				)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "📣 BỎ 1 LÁ NHẬN SỤC SÔI (+1 TẦM, TRẢM VÔ HẠN) (%ds)!" % server_waiting_timer
		else:
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "📣 ĐANG CHỜ %s PHẢN HỒI HỊCH TƯỚNG SĨ (%ds)..." % [wait_name, server_waiting_timer]

	elif server_phase == "AWAIT_TARGET_CARD":
		var sel = state.get("targetCardSelection", {})
		if not (sel is Dictionary):
			sel = {}
		var is_steal = (sel.get("operation", "") == "STEAL")
		var tgt_s = int(sel.get("targetSeat", 0))
		var wait_gen = generals_data.get(server_waiting_seat, {})
		if not (wait_gen is Dictionary):
			wait_gen = {}
		var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat)
		var effect_type = str(sel.get("effectType", ""))
		var current_sel_id = _get_target_card_selection_id(sel)

		if server_waiting_seat == my_seat:
			if current_sel_id != card_pick_submitted_selection_id:
				card_pick_submission_pending = false

			if effect_type == "TAU_VI":
				if not is_targeting_tau_vi:
					is_targeting_tau_vi = true
					_refresh_tau_vi_equipped_previews()
					_update_action_btn()
			elif not sel.is_empty() and not card_pick_submission_pending:
				# Rebuild the prompt when the server changes selection type; otherwise
				# an old Vườn Không Nhà Trống modal can remain over a new skill prompt.
				var shown_sel_id = _get_target_card_selection_id(card_pick_current_selection)
				if not card_pick_modal.visible or shown_sel_id != current_sel_id:
					card_pick_modal.visible = false
					_show_card_pick_modal(is_steal, tgt_s, sel)
			if effect_type == "COT_KINH_DISCARD":
				var owner_seat_ck = int(sel.get("ownerSeat", 0))
				var owner_name_ck = generals_data[owner_seat_ck].get("name", "Đinh Liễn") if generals_data.has(owner_seat_ck) else "Đinh Liễn"
				turn_indicator.text = "🏛️ CỘT KINH: BỎ 1 LÁ TRÊN TAY (%ds)!" % server_waiting_timer
				desc_text.text = "🏛️ [Cột Kinh]: Bạn bị %s chỉ định sau khi mất máu, bắt buộc phải chọn 1 lá bài trên tay để bỏ." % owner_name_ck
			else:
				turn_indicator.text = "🗡️ BẠN ĐANG CHỌN BÀI MỤC TIÊU (%ds)!" % server_waiting_timer
		else:
			if card_pick_modal.visible:
				card_pick_modal.visible = false
			card_pick_submission_pending = false
			card_pick_submitted_selection_id = ""
			if effect_type == "COT_KINH_DISCARD":
				var owner_seat_ck = int(sel.get("ownerSeat", 0))
				var owner_name_ck = generals_data[owner_seat_ck].get("name", "Đinh Liễn") if generals_data.has(owner_seat_ck) else "Đinh Liễn"
				turn_indicator.text = "🏛️ %s ĐANG BỎ BÀI THEO CỘT KINH (%ds)..." % [wait_name.to_upper(), server_waiting_timer]
				desc_text.text = "🏛️ %s bị %s chỉ định bởi [Cột Kinh], đang chọn 1 lá bài trên tay để tự bỏ..." % [wait_name, owner_name_ck]
			else:
				turn_indicator.text = "🗡️ %s ĐANG CHỌN BÀI MỤC TIÊU (%ds)..." % [wait_name, server_waiting_timer]
				desc_text.text = "🗡️ Đang chờ %s chọn lá bài để cướp hoặc phá..." % wait_name

	elif server_phase == "AWAIT_TRAN_TIEN":
		if server_waiting_seat == my_seat and not dodge_modal.visible:
			_prompt_reaction_modal(
				"⚔️ TRẬN TIỀN (NÀNG NỘI)",
				"Bạn vừa hạ gục một đối thủ!
Hãy chọn rút 2 lá bài hoặc hồi 1 Máu:",
				"NONE",
				"📜 RÚT 2 LÁ BÀI",
				"❤️ HỒI 1 MÁU"
			)
			custom_reaction_callback = func(choose_heal: bool, _card_info: Dictionary):
				if NetworkClient and NetworkClient.is_connected_to_server:
					NetworkClient.send_respond_action(choose_heal, "HEAL_1" if choose_heal else "DRAW_2")
			turn_indicator.text = "⚔️ TRẬN TIỀN: CHỌN RÚT 2 LÁ HOẶC HỒI 1 MÁU (%ds)!" % server_waiting_timer
		else:
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "⚔️ ĐANG CHỜ %s CHỌN TRẬN TIỀN (%ds)..." % [wait_name, server_waiting_timer]

	elif server_phase == "AWAIT_DOAN_DAO_CHOICE":
		if server_waiting_seat == my_seat and not dodge_modal.visible:
			var doan_card = state.get("activeCard", {})
			if not (doan_card is Dictionary):
				doan_card = {}
			var doan_attacker_seat = int(doan_card.get("casterSeat", 0))
			var doan_target_seat = int(doan_card.get("targetSeat", 0))
			var doan_attacker_name = generals_data[doan_attacker_seat].get("name", "Người dùng Trảm") if generals_data.has(doan_attacker_seat) else "Người dùng Trảm"
			var doan_target_name = generals_data[doan_target_seat].get("name", "mục tiêu") if generals_data.has(doan_target_seat) else "mục tiêu"
			_prompt_reaction_modal(
				"🗡️ ĐOẢN ĐAO LAM SƠN",
				"[Trảm] của %s đã trúng %s.\nChọn hủy 2 lá trên tay/trang bị của %s, hoặc gây sát thương như bình thường." % [doan_attacker_name, doan_target_name, doan_target_name],
				"NONE",
				"💥 GÂY SÁT THƯƠNG",
				"🗡️ HỦY 2 LÁ CỦA MỤC TIÊU"
			)
			custom_reaction_callback = func(use_dao: bool, _card_info: Dictionary):
				if NetworkClient and NetworkClient.is_connected_to_server:
					NetworkClient.send_respond_action(use_dao, "")
			turn_indicator.text = "🗡️ CHỌN HIỆU ỨNG ĐOẢN ĐAO (%ds)!" % server_waiting_timer
		else:
			turn_indicator.text = "🗡️ ĐANG CHỜ NGƯỜI ĐÁNH CHỌN HIỆU ỨNG ĐOẢN ĐAO (%ds)..." % server_waiting_timer

	elif server_phase == "AWAIT_HARVEST":
		var wait_gen = generals_data.get(server_waiting_seat, {})
		if not (wait_gen is Dictionary):
			wait_gen = {}
		var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat)

		var pool = state.get("harvestDisplayPool", state.get("harvestPool", []))
		if not (pool is Array):
			pool = []
		var picked_ids_raw = state.get("harvestPickedCardIds", [])
		var picked_ids: Array[String] = []
		if picked_ids_raw is Array:
			for picked_id in picked_ids_raw:
				picked_ids.append(str(picked_id))
		var pool_signature = ""
		var pool_ids: Array = []
		for pool_card in pool:
			if pool_card is Dictionary:
				pool_ids.append(str(pool_card.get("id", "")))
		pool_signature = "%s|%s|%d" % [",".join(pool_ids), ",".join(picked_ids), server_waiting_seat]
		var harvest_visible = is_instance_valid(harvest_modal) and harvest_modal.visible
		var can_choose_harvest = server_waiting_seat == my_seat and not harvest_choice_sent
		if pool.is_empty():
			_hide_harvest_modal()
		elif not harvest_visible or harvest_modal_signature != pool_signature:
			_show_harvest_modal(pool, false, picked_ids, can_choose_harvest, server_waiting_seat)
		if harvest_timer_lbl:
			harvest_timer_lbl.text = "%d giây" % server_waiting_timer

		if server_waiting_seat == my_seat:
			turn_indicator.text = "Kho Cứu Tế · %s" % ("Đã gửi lựa chọn" if harvest_choice_sent else "Đến lượt bạn")
		else:
			turn_indicator.text = "Kho Cứu Tế · Lượt %s" % wait_name

	elif server_phase == "AWAIT_THUY_TRIEU_RUT_GIVE":
		var tide_selection = state.get("thuyTrieuRutSelection", {})
		if not (tide_selection is Dictionary):
			tide_selection = {}
		var giver_seat = int(tide_selection.get("giverSeat", tide_selection.get("richerSeat", 0)))
		var receiver_seat = int(tide_selection.get("receiverSeat", tide_selection.get("poorerSeat", 0)))
		var active_tide = state.get("activeCard", {})
		if not (active_tide is Dictionary):
			active_tide = {}
		if giver_seat <= 0:
			giver_seat = int(active_tide.get("giverSeat", active_tide.get("richerSeat", server_waiting_seat)))
		if receiver_seat <= 0:
			receiver_seat = int(active_tide.get("receiverSeat", active_tide.get("poorerSeat", 0)))
		var giver_gen = generals_data.get(giver_seat, {})
		var receiver_gen = generals_data.get(receiver_seat, {})
		var giver_name = giver_gen.get("name", "Ghế %d" % giver_seat) if giver_gen is Dictionary else "Ghế %d" % giver_seat
		var receiver_name = receiver_gen.get("name", "Ghế %d" % receiver_seat) if receiver_gen is Dictionary else "Ghế %d" % receiver_seat
		if server_waiting_seat == my_seat:
			if not is_waiting_thuy_trieu_rut_give and not thuy_trieu_rut_give_sent:
				_prompt_thuy_trieu_rut_give(giver_seat, receiver_seat, server_waiting_timer)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "🌊 BẠN PHẢI ĐƯA 1 LÁ CHO %s (%ds)!" % [receiver_name.to_upper(), server_waiting_timer]
		else:
			if is_waiting_thuy_trieu_rut_give:
				_close_thuy_trieu_rut_give_prompt()
			turn_indicator.text = "🌊 THỦY TRIỀU RÚT: ĐANG CHỜ %s ĐƯA 1 LÁ (%ds)..." % [giver_name, server_waiting_timer]
			desc_text.text = "🌊 %s phải đưa 1 lá cho %s. Nếu lá đưa không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy." % [giver_name, receiver_name]

	elif server_phase == "AWAIT_DRUM_CHOICE":
		var drum_sel = state.get("drumSelection", {})
		if not (drum_sel is Dictionary):
			drum_sel = {}
		var owner_s = int(drum_sel.get("ownerSeat", 0))
		var target_s = int(drum_sel.get("targetSeat", server_waiting_seat))
		var owner_name = generals_data[owner_s].get("name", "Ghế %d" % owner_s) if generals_data.has(owner_s) else "Người dùng Trống Đồng"
		var target_name = generals_data[target_s].get("name", "Ghế %d" % target_s) if generals_data.has(target_s) else "Ghế %d" % target_s

		if server_waiting_seat == my_seat:
			if not is_waiting_dodge:
				dodge_attacker_seat = owner_s
				_prompt_reaction_modal(
					"🥁 ĐIỂM TRỐNG - TRỐNG ĐỒNG",
				"🥁 [Điểm Trống] của %s đang tác động lên %s.\nBạn phải chọn: chạm 1 lá bài trên tay để BỎ hoặc LỘ BÀI cho %s xem." % [owner_name, target_name, owner_name],
					"Bài",
					"👁️ LỘ BÀI TRÊN TAY",
					"🗑️ BỎ",
					server_waiting_timer,
					false,
					true,
					false,
					false
				)
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "🥁 ĐIỂM TRỐNG: BẠN PHẢI BỎ 1 LÁ HOẶC LỘ BÀI (%ds)!" % server_waiting_timer
		else:
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			turn_indicator.text = "🥁 ĐIỂM TRỐNG: ĐANG CHỜ %s CHỌN (%ds)..." % [target_name, server_waiting_timer]
			desc_text.text = "🥁 %s đang chọn: bỏ 1 lá bài hoặc lộ toàn bộ bài trên tay cho %s xem..." % [target_name, owner_name]

	elif server_phase == "AWAIT_SONG_CUNG_FOLLOW_UP":
		card_play_btn.visible = false
		var active_c = state.get("activeCard", {})
		if not (active_c is Dictionary):
			active_c = {}
		var target_s = int(active_c.get("targetSeat", 0))
		var tgt_gen = generals_data.get(target_s, {})
		var tgt_name = tgt_gen.get("name", "Ghế %d" % target_s) if tgt_gen is Dictionary else "Ghế %d" % target_s

		if server_waiting_seat == my_seat:
			if not is_waiting_song_cung:
				_prompt_song_cung_modal(target_s, server_waiting_timer, int(active_c.get("damage", 1)), str(active_c.get("element", "NORMAL")))
			if dodge_timer_lbl:
				dodge_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
			turn_indicator.text = "🏹 BẠN CÓ MUỐN KÍCH HOẠT SONG CUNG ÉP %s CHỊU ĐÒN (%ds)?" % [tgt_name.to_upper(), server_waiting_timer]
		else:
			if is_waiting_song_cung:
				_close_song_cung_modal()
			if is_waiting_dodge:
				dodge_modal.visible = false
				is_waiting_dodge = false
			var wait_gen = generals_data.get(server_waiting_seat, {})
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat) if wait_gen is Dictionary else "Ghế %d" % server_waiting_seat
			turn_indicator.text = "🏹 SONG CUNG: ĐANG CHỜ %s QUYẾT ĐỊNH (%ds)..." % [wait_name, server_waiting_timer]
			desc_text.text = "🏹 %s đang chọn bỏ 2 lá trên tay hoặc đang mang để ép %s chịu sát thương..." % [wait_name, tgt_name]

	elif server_phase == "AWAIT_NEAR_DEATH":
		var victim_seat = int(state.get("nearDeathVictimSeat", 0))
		for s in generals_data.keys():
			var g_node = generals_data[s].get("avatar_node")
			if is_instance_valid(g_node):
				g_node.set_near_death(s == victim_seat)

		if server_waiting_seat == my_seat:
			if not is_waiting_rescue:
				_prompt_rescue_reaction(victim_seat, server_waiting_timer)
			if rescue_timer_lbl:
				rescue_timer_lbl.text = "⏳ Còn lại: %ds" % server_waiting_timer
		else:
			if is_waiting_rescue:
				_close_rescue_modal()
			var wait_gen = generals_data.get(server_waiting_seat, {})
			if not (wait_gen is Dictionary):
				wait_gen = {}
			var wait_name = wait_gen.get("name", "Ghế %d" % server_waiting_seat)
			var victim_gen = generals_data.get(victim_seat, {})
			var victim_name = victim_gen.get("name", "Ghế %d" % victim_seat) if victim_gen is Dictionary else "Ghế %d" % victim_seat
			turn_indicator.text = "💮 ĐANG CHỜ %s SUY NGHĨ CÓ CỨU %s HAY KHÔNG (%ds)..." % [wait_name.to_upper(), victim_name.to_upper(), server_waiting_timer]
			desc_text.text = "%s đang quyết định tự cứu." % wait_name if server_waiting_seat == victim_seat else "%s đang quyết định cứu %s." % [wait_name, victim_name]

	elif server_phase == "DISCARD":
		_clear_all_skill_targeting()
		if is_waiting_dodge:
			dodge_modal.visible = false
			is_waiting_dodge = false
		if is_waiting_rescue:
			rescue_modal.visible = false
			is_waiting_rescue = false

		if server_turn_seat == my_seat:
			is_player_turn = true
			var excess = max(0, generals_data[my_seat]["hand_count"] - _get_general_hand_limit(generals_data[my_seat]))
			if not is_discard_phase and excess > 0:
				_enter_discard_phase(excess)
			elif is_discard_phase:
				cards_to_discard_count = excess
				while selected_discard_nodes.size() > excess:
					selected_discard_nodes.pop_back().set_selected(false)
				_update_action_btn()
				card_play_btn.visible = excess > 0 or discard_submission_pending
			current_turn_timer = float(server_waiting_timer)
			turn_indicator.text = "🗑️ BẠN CẦN BỎ %d LÁ BÀI THỪA (%ds)!" % [cards_to_discard_count, server_waiting_timer]
			if generals_data.has(my_seat) and generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
				generals_data[my_seat]["avatar_node"].update_turn_timer(server_waiting_timer)
		else:
			is_player_turn = false
			is_discard_phase = false
			card_play_btn.visible = false
			turn_indicator.text = "🗑️ %s ĐANG BỎ BÀI THỪA (%ds)..." % [turn_gen_name, server_waiting_timer]
			desc_text.text = "🗑️ %s đang bỏ bớt bài thừa trên tay..." % turn_gen_name
			if generals_data.has(server_turn_seat) and generals_data[server_turn_seat].has("avatar_node") and is_instance_valid(generals_data[server_turn_seat]["avatar_node"]):
				generals_data[server_turn_seat]["avatar_node"].update_turn_timer(server_waiting_timer)

	# Hiển thị bài lộ từ Điểm Trống nếu mình là người xem
	if state.has("drumReveal") and state["drumReveal"] is Dictionary:
		var d_rev = state["drumReveal"]
		var v_seat = int(d_rev.get("viewerSeat", 0))
		var t_seat = int(d_rev.get("targetSeat", 0))
		var rev_cards = d_rev.get("cards", [])
		if v_seat == my_seat and rev_cards is Array and not rev_cards.is_empty() and not drum_reveal_dismissed:
			if not (drum_reveal_modal and is_instance_valid(drum_reveal_modal) and drum_reveal_modal.visible):
				_show_drum_reveal_modal(t_seat, rev_cards)
	else:
		if not (state.has("chinhThongReveal") and state["chinhThongReveal"] is Dictionary):
			drum_reveal_dismissed = false
	if state.has("chinhThongReveal") and state["chinhThongReveal"] is Dictionary:
		var ct_reveal = state["chinhThongReveal"]
		var ct_viewer = int(ct_reveal.get("viewerSeat", 0))
		var ct_target = int(ct_reveal.get("targetSeat", 0))
		var ct_cards = ct_reveal.get("cards", [])
		if ct_viewer == my_seat and ct_cards is Array and not drum_reveal_dismissed:
			if not (drum_reveal_modal and is_instance_valid(drum_reveal_modal) and drum_reveal_modal.visible):
				_show_drum_reveal_modal(ct_target, ct_cards, "📜 CHÍNH THỐNG")

	# 3. Kết thúc ván đấu
	if state.get("status") == "FINISHED" and not is_game_over:
		is_game_over = true
		_check_victory_condition()
	_update_dead_exit_button_visibility()

func _get_rescue_requirement_text(victim_seat: int) -> String:
	var banh_count = 0
	var ruou_count = 0
	var victim_data = generals_data.get(victim_seat, {})
	var cards_needed = max(1, 1 - int(victim_data.get("hp", 0))) if victim_data is Dictionary else 1
	for card_node in hand_container.get_children():
		var info = _get_card_info_from_ui(card_node)
		var card_name = str(info.get("name", "")).to_lower()
		var card_sub_type = int(info.get("subType", -1))
		if card_sub_type == 4 or "bánh chưng" in card_name:
			banh_count += 1
		elif card_sub_type == 5 or "hủ rượu" in card_name:
			ruou_count += 1

	if victim_seat == my_seat:
		return "Tự cứu cần %d lá. Bạn có %d Bánh Chưng và %d Hủ Rượu." % [cards_needed, banh_count, ruou_count]
	return "Cứu cần %d Bánh Chưng. Bạn có %d." % [cards_needed, banh_count]

func _get_valid_rescue_cards(victim_seat: int) -> Array:
	var valid_list: Array = []
	for card_ui in hand_container.get_children():
		var info = _get_card_info_from_ui(card_ui)
		var c_name = str(info.get("name", "")).to_lower()
		var c_sub_type = int(info.get("subType", -1))
		if c_sub_type == 4 or "bánh chưng" in c_name:
			valid_list.append(card_ui)
		elif (c_sub_type == 5 or "hủ rượu" in c_name) and victim_seat == my_seat:
			valid_list.append(card_ui)
	return valid_list

func _ensure_rescue_card_selector_container() -> void:
	if rescue_card_selector_scroll and is_instance_valid(rescue_card_selector_scroll):
		rescue_card_selector_scroll.visible = false

func _build_rescue_card_selector_buttons(_valid_cards: Array) -> void:
	if rescue_card_selector_scroll and is_instance_valid(rescue_card_selector_scroll):
		rescue_card_selector_scroll.visible = false

func _update_rescue_card_selector_buttons() -> void:
	pass

func _close_rescue_modal() -> void:
	if is_waiting_rescue and not is_network_mode and current_waiting_seat == my_seat:
		current_waiting_seat = 0
		current_waiting_timer = 0.0
		var left := current_turn_timer if current_turn_seat == my_seat else remote_turn_timer
		_set_action_clock(current_turn_seat, ceili(left), "Ra bài")
	if rescue_modal and is_instance_valid(rescue_modal):
		rescue_modal.visible = false
	is_waiting_rescue = false
	rescue_card_to_use = null
	_set_reaction_hand_focus(false)

func _prompt_rescue_reaction(victim_seat: int, seconds: int = 40) -> void:
	if ai_fast_forward_active or not generals_data.has(my_seat) or not bool(generals_data[my_seat].get("is_alive", true)):
		_on_rescue_passed()
		return
	if not generals_data.has(victim_seat):
		return
	var victim = generals_data[victim_seat]
	# Người chơi tự chọn trực tiếp lá bài trên tay; không lựa chọn trên popup.
	_prioritise_hand_prompt(rescue_modal)
	rescue_card_to_use = null
	for card_node in hand_container.get_children():
		if card_node.has_method("set_selected"):
			card_node.set_selected(false)

	is_waiting_rescue = true
	rescue_victim_seat = victim_seat
	rescue_time_left = seconds
	current_waiting_seat = my_seat
	current_waiting_timer = seconds
	_set_action_clock(my_seat, seconds, "Cứu")

	var who_text = "BẠN ĐANG HẤP HỐI!" if victim_seat == my_seat else ("TƯỚNG %s ĐANG CẬN TỬ!" % victim["name"])
	var req_label = "Bánh Chưng hoặc Hủ Rượu" if victim_seat == my_seat else "Bánh Chưng"
	rescue_desc_lbl.text = "%s\n%s" % [who_text, _get_rescue_requirement_text(victim_seat)]
	rescue_pass_btn.text = "Bỏ lượt cứu"
	rescue_confirm_btn.text = "✅ CHỌN LÁ TRÊN TAY ĐỂ CỨU"
	rescue_confirm_btn.disabled = true
	rescue_timer_lbl.text = "⏳ Còn lại: %ds" % seconds

	if rescue_card_selector_scroll and is_instance_valid(rescue_card_selector_scroll):
		rescue_card_selector_scroll.visible = false

	_set_reaction_hand_focus(true, "Cứu", victim_seat)
	desc_text.text = "🆘 Hãy bấm trực tiếp lá [%s] sáng trên tay bạn để chọn cứu!" % req_label

	rescue_modal.visible = true

func _close_dodge_reaction_state() -> void:
	_clear_tran_thu_equipped_previews()
	for card_node in selected_oai_nhuoc_card_nodes:
		if is_instance_valid(card_node) and card_node.has_method("set_selected"):
			card_node.set_selected(false)
	selected_oai_nhuoc_card_nodes.clear()
	is_waiting_oai_nhuoc = false
	is_waiting_nghia_tu = false
	if selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui) and selected_dodge_card_ui.has_method("set_selected"):
		selected_dodge_card_ui.set_selected(false)
	selected_dodge_card_ui = null
	is_waiting_dodge = false
	is_current_reaction_slash = false
	if dodge_modal and is_instance_valid(dodge_modal):
		dodge_modal.visible = false
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false
	if dodge_confirm_btn and is_instance_valid(dodge_confirm_btn):
		dodge_confirm_btn.modulate = Color.WHITE
	_set_reaction_hand_focus(false)

func _prompt_oai_nhuoc(active_card_value: Variant, timeout_sec: float) -> void:
	var active_card: Dictionary = active_card_value if active_card_value is Dictionary else {}
	dodge_attacker_seat = int(active_card.get("casterSeat", 0))
	incoming_slash_damage = _get_effect_damage(active_card)
	incoming_slash_element = str(active_card.get("damageElement", "NORMAL"))
	if generals_data.has(dodge_attacker_seat):
		generals_data[dodge_attacker_seat]["last_slash_suit"] = str(active_card.get("suit", ""))
	is_waiting_dodge = true
	is_waiting_oai_nhuoc = true
	is_current_reaction_slash = true
	selected_dodge_card_ui = null
	selected_oai_nhuoc_card_nodes.clear()
	custom_reaction_callback = Callable()
	dodge_time_left = timeout_sec
	current_waiting_seat = my_seat
	current_waiting_timer = timeout_sec
	if generals_data.has(my_seat) and generals_data[my_seat].has("avatar_node") and is_instance_valid(generals_data[my_seat]["avatar_node"]):
		generals_data[my_seat]["avatar_node"].set_turn_active(true)
		generals_data[my_seat]["avatar_node"].update_turn_timer(int(timeout_sec))
	if generals_data.has(dodge_attacker_seat) and generals_data[dodge_attacker_seat].has("avatar_node") and is_instance_valid(generals_data[dodge_attacker_seat]["avatar_node"]):
		generals_data[dodge_attacker_seat]["avatar_node"].set_turn_active(false)
	current_reaction_required_type = "Bài"
	current_reaction_allow_dodge_as_slash = false
	current_reaction_pass_text = "💥 CHỊU %d SÁT THƯƠNG" % incoming_slash_damage
	current_reaction_confirm_prefix = "🛡️ BỎ 1 LÁ + ĐỠ"
	if dodge_title_lbl and is_instance_valid(dodge_title_lbl):
		dodge_title_lbl.text = "🐘 OAI NHƯỢC"
	dodge_desc_lbl.text = "Chọn đúng 2 lá trên tay, trong đó có ít nhất 1 lá Đỡ hợp lệ; hoặc chịu sát thương của đòn Trảm."
	dodge_timer_lbl.text = "⏳ Còn lại: %ds" % int(timeout_sec)
	dodge_pass_btn.text = current_reaction_pass_text
	dodge_pass_btn.visible = true
	dodge_pass_btn.disabled = false
	if dodge_khien_may_btn:
		dodge_khien_may_btn.visible = false
	dodge_confirm_btn.visible = true
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false
	_set_reaction_hand_focus(true, "Bài")
	_update_oai_nhuoc_selection()
	_show_dodge_panel()

func _handle_oai_nhuoc_card_selection(card_node: Control) -> void:
	if not is_instance_valid(card_node):
		return
	if is_waiting_nghia_tu:
		for selected_card in selected_oai_nhuoc_card_nodes:
			if selected_card != card_node and is_instance_valid(selected_card) and selected_card.has_method("set_selected"):
				selected_card.set_selected(false)
		selected_oai_nhuoc_card_nodes.assign([card_node])
		if card_node.has_method("set_selected"):
			card_node.set_selected(true)
		AudioManager.play_card_select()
		_update_oai_nhuoc_selection()
		return
	if card_node in selected_oai_nhuoc_card_nodes:
		selected_oai_nhuoc_card_nodes.erase(card_node)
		if card_node.has_method("set_selected"):
			card_node.set_selected(false)
	elif selected_oai_nhuoc_card_nodes.size() < (1 if is_waiting_nghia_tu else 2):
		selected_oai_nhuoc_card_nodes.append(card_node)
		if card_node.has_method("set_selected"):
			card_node.set_selected(true)
	else:
		desc_text.text = "❌ Nghĩa Tử chỉ cho chọn 1 lá." if is_waiting_nghia_tu else "❌ Oai Nhược chỉ cho chọn đúng 2 lá. Bỏ chọn một lá trước."
		AudioManager.play_skill()
		return
	AudioManager.play_card_select()
	_update_oai_nhuoc_selection()

func _update_oai_nhuoc_selection() -> void:
	if is_waiting_nghia_tu:
		var nghia_tu_valid := selected_oai_nhuoc_card_nodes.size() == 1
		dodge_confirm_btn.disabled = not nghia_tu_valid
		dodge_confirm_btn.text = "🛡️ CHỊU THAY (%d/1)" % selected_oai_nhuoc_card_nodes.size()
		if dodge_selected_lbl:
			dodge_selected_lbl.text = "Đã chọn %d/1 lá" % selected_oai_nhuoc_card_nodes.size()
		desc_text.text = "🛡️ Có thể xác nhận Nghĩa Tử." if nghia_tu_valid else "👉 Chọn 1 lá để chịu thay 1 sát thương."
		return
	var has_valid_dodge := false
	for card_node in selected_oai_nhuoc_card_nodes:
		if _is_card_valid_for_dodge(card_node, dodge_attacker_seat, true):
			has_valid_dodge = true
			break
	var valid := selected_oai_nhuoc_card_nodes.size() == 2 and has_valid_dodge
	dodge_confirm_btn.disabled = not valid
	dodge_confirm_btn.text = "🛡️ BỎ 1 LÁ + ĐỠ (%d/2)" % selected_oai_nhuoc_card_nodes.size()
	dodge_confirm_btn.modulate = Color(0.65, 1.0, 0.65) if valid else Color.WHITE
	if dodge_selected_lbl:
		dodge_selected_lbl.text = "Đã chọn %d/2 lá%s" % [selected_oai_nhuoc_card_nodes.size(), " — hợp lệ" if valid else " — cần có 1 lá Đỡ hợp lệ"]
	desc_text.text = "🛡️ Có thể xác nhận Oai Nhược." if valid else "👉 Chọn đúng 2 lá, trong đó có ít nhất 1 lá Đỡ hợp lệ."

func _close_oai_nhuoc_prompt() -> void:
	_close_dodge_reaction_state()

func _test_scroll_aim() -> bool:
	var checks := {}
	var hand := []
	for card_name in [CARD_REMOVAL_SCROLLS[0], CARD_REMOVAL_SCROLLS[1], BORROW_SWORD]:
		hand.append(_get_showcase_card_info(card_name))
	var state := {"players": [{"seat": my_seat, "hand": hand, "hp": 4}, {"seat": 2, "handCount": 1, "hp": 4}, {"seat": 3, "handCount": 0, "hp": 4}], "turnSeat": my_seat, "phase": "PLAY", "turnTimer": 32}
	_apply_network_game_state(state)
	await get_tree().create_timer(0.35).timeout
	var steal := hand_container.get_child(0) as CardUI
	var destroy := hand_container.get_child(1) as CardUI
	var sword := hand_container.get_child(2) as CardUI
	var near: Dictionary = generals_data[2]
	var far: Dictionary = generals_data[3]
	var near_pos := _get_seat_ray_anchor(2)
	var far_pos := _get_seat_ray_anchor(3)
	steal.click_button.pressed.emit()
	checks.no_target = card_play_btn.disabled
	_on_general_avatar_clicked(2)
	checks.hand_only = selected_target_seat == 2 and not card_play_btn.disabled
	steal.card_drag_started.emit(steal, far_pos)
	checks.range_hint = "Ngoài tầm" in drag_drop_hint_lbl.text
	steal.card_drag_released.emit(steal, far_pos)
	checks.no_stale_play = selected_card_ui == steal and selected_target_seat < 0 and card_play_btn.disabled and pending_target_scroll.is_empty()
	_on_general_avatar_clicked(2)
	near.hand_count = 0
	_on_card_play_btn_clicked()
	checks.final_guard = "Hết bài" in desc_text.text and selected_card_ui == steal and card_play_btn.disabled
	near.equipped_armor = "Giáp Đồng Sơn Vi"
	_on_general_avatar_clicked(2)
	checks.equipment_only = not card_play_btn.disabled
	near.hero_id = 46
	_on_general_avatar_clicked(2)
	checks.thiet_dien = card_play_btn.disabled and "Thiết Diện" in desc_text.text
	near.hero_id = 37
	near.hp = 1
	_on_general_avatar_clicked(2)
	checks.ngoa_trieu = card_play_btn.disabled and "Ngọa Triều" in desc_text.text
	near.hp = 2
	_on_general_avatar_clicked(2)
	checks.ngoa_above_one = not card_play_btn.disabled
	destroy.click_button.pressed.emit()
	far.has_cat_luong = true
	_on_general_avatar_clicked(3)
	checks.judgement_only = selected_target_seat == 3 and not card_play_btn.disabled
	is_network_mode = false
	_on_card_play_btn_clicked()
	checks.local_picker = card_pick_modal.visible and card_pick_target_seat == 3 and card_pick_equipment_hbox.get_child_count() > 0
	card_pick_modal.hide()
	is_network_mode = true
	_apply_network_game_state(state)
	sword.click_button.pressed.emit()
	sword.card_drag_started.emit(sword, near_pos)
	checks.no_weapon = "Chưa có vũ khí" in drag_drop_hint_lbl.text
	sword.card_drag_released.emit(sword, near_pos)
	checks.step_one = borrow_sword_owner_seat < 0 and card_play_btn.disabled
	var weapon := _get_showcase_card_info("Nỏ Thần Kim Quy")
	state.players[1].equipments = [weapon]
	state.players[1].heroId = "HERO_1"
	state.players[2].heroId = "HERO_13"
	_apply_network_game_state(state)
	sword.card_drag_started.emit(sword, near_pos)
	sword.card_drag_released.emit(sword, near_pos)
	checks.step_two = borrow_sword_owner_seat == 2 and card_play_btn.disabled and "2/2" in card_play_btn.text
	sword.card_drag_started.emit(sword, far_pos)
	await get_tree().create_timer(0.25).timeout
	checks.direction = drag_aim_line.points[0].distance_to(near_pos) < 1 and drag_aim_line.points[-1].distance_to(far_pos) < 1 and near.name in drag_drop_hint_lbl.text and far.name in drag_drop_hint_lbl.text
	if battle_seat_count == 8:
		checks.aim_badges = near.avatar_node.distance_label.text == "Chủ vũ khí" and far.avatar_node.distance_label.text == "Đang ngắm" and not near.avatar_node.player_name_label.visible
	if OS.has_environment("DVC_SCREENSHOT_DIR"):
		_save_viewport_screenshot("res://muon-guom-%d-ghe.png" % battle_seat_count)
	sword.card_drag_released.emit(sword, far_pos)
	_update_distance_labels()
	if battle_seat_count == 8:
		checks.victim_badge = far.avatar_node.distance_label.text == "Đích Trảm"
		if OS.has_environment("DVC_SCREENSHOT_DIR") and DisplayServer.get_name() != "headless":
			await RenderingServer.frame_post_draw
			_save_viewport_screenshot("res://muon-guom-da-chon-8-ghe.png")
	checks.confirm_separately = selected_card_ui == sword and borrow_sword_target_seat == 3 and not card_play_btn.disabled
	_on_general_avatar_clicked(3)
	checks.undo_victim = borrow_sword_owner_seat == 2 and borrow_sword_target_seat < 0
	_on_general_avatar_clicked(my_seat)
	checks.self_victim = borrow_sword_target_seat == my_seat and not card_play_btn.disabled
	_on_general_avatar_clicked(4)
	checks.owner_range = card_play_btn.disabled and "Ngoài tầm" in desc_text.text
	far.hero_id = 14
	far.hand_cards = [{"id": "stale-offline-card"}]
	_on_general_avatar_clicked(3)
	checks.da_trach = card_play_btn.disabled and "Dạ Trạch" in desc_text.text
	_on_general_avatar_clicked(my_seat)
	state.players[1].equipments = []
	_apply_network_game_state(state)
	checks.lost_weapon = borrow_sword_owner_seat < 0 and borrow_sword_target_seat < 0 and card_play_btn.disabled
	state.players[1].equipments = [weapon]
	_apply_network_game_state(state)
	_on_general_avatar_clicked(2)
	steal.click_button.pressed.emit()
	checks.switch = borrow_sword_owner_seat < 0 and borrow_sword_target_seat < 0 and card_play_btn.disabled
	_on_general_avatar_clicked(2)
	# Simulate the transport between sending PLAY_CARD and receiving the authoritative state.
	NetworkClient.is_connected_to_server = true
	_on_card_play_btn_clicked()
	NetworkClient.is_connected_to_server = false
	_apply_network_game_state(state)
	destroy.click_button.pressed.emit()
	checks.pending = not pending_target_scroll.is_empty() and selected_card_ui == steal and steal.is_selected and not destroy.is_selected and card_play_btn.disabled and showcase_entries.is_empty()
	_on_network_error_received("Mục tiêu đã thay đổi")
	checks.retry = pending_target_scroll.is_empty() and not card_play_btn.disabled and selected_card_ui == steal and desc_text.text == "Mục tiêu đã thay đổi"
	NetworkClient.is_connected_to_server = true
	_on_card_play_btn_clicked()
	NetworkClient.is_connected_to_server = false
	state.players[0].hand = hand.slice(1)
	state.phase = "AWAIT_TARGET_CARD"
	state.waitingTargetSeat = my_seat
	state.activeCard = {"cardId": hand[0].id, "cardName": hand[0].name, "casterSeat": my_seat, "targetSeat": 2}
	state.targetCardSelection = {"effectType": "TARGET_CARD", "operation": "STEAL", "cardId": hand[0].id, "chooserSeat": my_seat, "targetSeat": 2, "options": [{"zone": "HAND", "token": "HAND:0"}]}
	_apply_network_game_state(state)
	_apply_network_game_state(state)
	checks.confirmed_once = pending_target_scroll.is_empty() and hand_container.get_child_count() == 2 and showcase_entries.size() == 1 and card_pick_modal.visible
	print("[Scroll Aim] ", checks)
	if false in checks.values():
		push_error("[TEST FAIL] Scroll aim")
		return false
	print("[TEST PASS] Scroll aim (%d checks, %d seats)" % [checks.size(), battle_seat_count])
	return true

func _test_card_aim() -> bool:
	var checks := {}
	var hand := []
	for card_name in ["Đỡ", "Xích Tâm Tỏa", "Hủ Rượu", "Trảm"]:
		hand.append(_get_showcase_card_info(card_name))
	var state := {"players": [{"seat": my_seat, "hand": hand, "hp": 4}], "turnSeat": my_seat, "phase": "PLAY", "turnTimer": 32}
	_apply_network_game_state(state)
	await get_tree().create_timer(0.35).timeout
	var slash := hand_container.get_child(3) as CardUI
	var chain := hand_container.get_child(1) as CardUI
	var wine := hand_container.get_child(2) as CardUI
	var near_seat := 2
	var far_seat := 3
	var near_pos := _get_seat_ray_anchor(near_seat)
	var far_pos := _get_seat_ray_anchor(far_seat)
	var open_table := Vector2(get_global_rect().get_center().x, action_btn_box.get_global_rect().position.y - 20)
	slash.click_button.pressed.emit()
	_update_distance_labels()
	var near_badge: Label = generals_data[near_seat].avatar_node.distance_label
	var far_badge: Label = generals_data[far_seat].avatar_node.distance_label
	checks.range = card_play_btn.disabled and near_badge.visible and near_badge.text == ("◇" if battle_seat_count == 8 else "Trong tầm") and far_badge.text == "Ngoài tầm" and far_badge.visible == (battle_seat_count != 8)
	_on_general_avatar_clicked(near_seat)
	checks.tap = not card_play_btn.disabled and generals_data[near_seat].name in card_play_btn.text
	_on_general_avatar_clicked(near_seat)
	checks.undo = selected_target_seat < 0 and card_play_btn.disabled
	_on_general_avatar_clicked(near_seat)
	var touch := InputEventScreenTouch.new()
	touch.index = 0
	touch.pressed = true
	touch.position = slash.click_button.get_global_rect().get_center()
	get_viewport().push_input(touch, true)
	var move := InputEventScreenDrag.new()
	move.index = 0
	move.position = far_pos
	get_viewport().push_input(move, true)
	checks.touch = drag_active_card == slash and is_instance_valid(drag_drop_hint_lbl) and "Ngoài tầm" in drag_drop_hint_lbl.text
	touch.pressed = false
	touch.position = far_pos
	get_viewport().push_input(touch, true)
	checks.rejected = selected_card_ui == slash and slashes_used_this_turn == 0 and drag_active_card == null
	for drop_pos in [_get_seat_ray_anchor(my_seat), open_table, slash.get_global_rect().get_center()]:
		slash.card_drag_started.emit(slash, drop_pos)
		slash.card_drag_released.emit(slash, drop_pos)
	checks.no_fallback = selected_card_ui == slash and slashes_used_this_turn == 0
	_on_general_avatar_clicked(far_seat)
	checks.bad_tap = selected_target_seat < 0 and card_play_btn.disabled and "Ngoài tầm" in desc_text.text
	generals_data[my_seat].equipped_off_horse = "Thuyền Bạch Đằng"
	generals_data[far_seat].equipped_def_horse = "Voi Chiến Đại Việt"
	checks.boat = _slash_target_issue("Trảm Thủy", far_seat).is_empty() and not _slash_target_issue("Trảm", far_seat).is_empty()
	generals_data[my_seat].equipped_off_horse = ""
	generals_data[far_seat].equipped_def_horse = ""
	touch.position = slash.click_button.get_global_rect().get_center()
	touch.pressed = true
	get_viewport().push_input(touch, true)
	move.position = near_pos
	get_viewport().push_input(move, true)
	await get_tree().create_timer(0.25).timeout
	checks.aim = drag_active_card == slash and drag_drop_hint_lbl.is_visible_in_tree() and generals_data[near_seat].name in drag_drop_hint_lbl.text and drag_aim_line.points[-1].distance_to(near_pos) < 1
	if OS.has_environment("DVC_SCREENSHOT_DIR"):
		_save_viewport_screenshot("res://ngam-tram-%d-ghe.png" % battle_seat_count)
	touch.position = near_pos
	touch.pressed = false
	touch.canceled = true
	get_viewport().push_input(touch, true)
	checks.canceled = drag_active_card == null and selected_card_ui == slash and slashes_used_this_turn == 0
	slash.card_drag_started.emit(slash, near_pos)
	is_player_turn = false
	slash.card_drag_released.emit(slash, near_pos)
	checks.turn_changed = drag_active_card == null and slashes_used_this_turn == 0
	is_player_turn = true
	chain.card_drag_started.emit(chain, near_pos)
	chain.card_drag_released.emit(chain, near_pos)
	chain.card_drag_started.emit(chain, far_pos)
	chain.card_drag_released.emit(chain, far_pos)
	checks.multiple = selected_card_ui == chain and selected_chain_seats == [near_seat, far_seat] and not card_play_btn.disabled
	wine.card_drag_started.emit(wine, near_pos)
	wine.card_drag_released.emit(wine, near_pos)
	checks.table_only = selected_card_ui == wine and not is_wine_buff_active
	is_network_mode = true
	slash.card_drag_started.emit(slash, near_pos)
	slash.card_drag_released.emit(slash, near_pos)
	checks.played = selected_card_ui == null and slashes_used_this_turn == 1 and generals_data[near_seat].name in desc_text.text
	_update_distance_labels()
	checks.clear = generals_data[far_seat].avatar_node.distance_label.text.begins_with("Cự ly")
	for count in [2, 6, 12]:
		var pile := []
		for i in range(count):
			var entry := _get_showcase_card_info(BORROW_SWORD if i == 1 else "Trảm").duplicate()
			entry.id = "test_layout_%d" % i
			pile.append(entry)
		state.players[0].hand = pile
		_apply_network_game_state(state)
		await get_tree().create_timer(0.24).timeout
		var middle = hand_container.get_child(1)
		middle.click_button.pressed.emit()
		_relayout_hand_cards()
		await get_tree().create_timer(0.24).timeout
		var label: Label = middle.name_lbl
		checks["title_%d" % count] = label.text == BORROW_SWORD and label.get_visible_line_count() == 2 and label.get_line_count() == 2
		checks["hand_%d" % count] = hand_container.get_child_count() == count and hand_container.get_child(-1).position.x + 118 <= hand_container.size.x + 1
		if count > 2 and hand_container.size.x >= 236 + (count - 2) * 36:
			checks["selected_width_%d" % count] = hand_container.get_child(2).position.x - middle.position.x >= 117
		if count == 12 and OS.has_environment("DVC_SCREENSHOT_DIR"):
			_save_viewport_screenshot("res://tay-12-la-%d-ghe.png" % battle_seat_count)
		hand_container.get_child(-1).click_button.pressed.emit()
		checks["last_%d" % count] = selected_card_ui == hand_container.get_child(-1) or (count == 2 and selected_card_ui == null)
	print("[Card Aim] ", checks)
	if false in checks.values():
		push_error("[TEST FAIL] Card aim")
		return false
	print("[TEST PASS] Card aim (%d seats)" % battle_seat_count)
	return true

func _test_action_clock() -> bool:
	var checks := {}
	var mine = generals_data[my_seat].avatar_node
	var other = generals_data[2].avatar_node
	var victim = generals_data[3].avatar_node
	var original_scale: Vector2 = victim.scale
	var state := {"phase": "AWAIT_SLASH_DEFENSE", "turnSeat": 3, "waitingTargetSeat": 2, "waitingTimer": 12, "activeCard": {"casterSeat": 3}}
	_apply_network_game_state(state)
	checks.remote_defense = other.turn_timer_badge.visible and other.turn_timer_label.text == "Đỡ · 12s" and not mine.turn_timer_badge.visible
	state.phase = "AWAIT_AOE"
	state.activeCard = {"casterSeat": 3, "reqType": "SLASH", "cardName": "Giặc Tới"}
	_apply_network_game_state(state)
	var spectator_message := turn_indicator.text
	await get_tree().process_frame
	await get_tree().process_frame
	checks.same_second = other.turn_timer_label.text == "Trảm · 12s" and turn_indicator.text == spectator_message
	state.phase = "AWAIT_SLASH_DEFENSE"
	state.waitingTargetSeat = my_seat
	state.waitingTimer = 5
	var chat = get_node("ChatPanel")
	chat._set_open(true)
	chat.input.text = "Đang viết"
	_show_battle_player_profile({"name": "Kiểm tra"})
	checks.profile_open = has_node("BattlePlayerProfileOverlay")
	_show_general_info_modal(2)
	_show_history_popup()
	_apply_network_game_state(state)
	_show_battle_player_profile({"name": "Kiểm tra"})
	_show_history_popup()
	checks.prompt_focus = not general_info_modal.visible and not history_popup.visible and not has_node("BattlePlayerProfileOverlay")
	checks.chat_draft = not chat.panel.visible and chat.toggle_button.disabled and chat.input.text == "Đang viết"
	checks.join_defense = current_waiting_timer == 5 and dodge_time_left == 5 and mine.turn_timer_label.text == "Đỡ · 5s" and not other.turn_timer_badge.visible
	state.phase = "AWAIT_NEAR_DEATH"
	state.nearDeathVictimSeat = 3
	state.players = [{"seat": 3, "hp": 0, "maxHp": 4, "isAlive": true}]
	_apply_network_game_state(state)
	checks.join_rescue = current_waiting_timer == 5 and rescue_time_left == 5 and mine.turn_timer_label.text == "Cứu · 5s"
	state.waitingTargetSeat = 2
	_apply_network_game_state(state)
	await get_tree().create_timer(0.2).timeout
	checks.pass_rescue = not rescue_modal.visible and not mine.turn_timer_badge.visible and other.turn_timer_badge.visible and other.turn_timer_label.text == "Cứu · 5s" and desc_text.text == "%s đang quyết định cứu %s." % [generals_data[2].name, generals_data[3].name]
	checks.badge_fits = get_global_rect().encloses(other.turn_timer_badge.get_global_rect()) and other.turn_timer_label.get_minimum_size().x <= other.turn_timer_badge.size.x
	checks.victim = victim.distance_label.text == "Cận tử" and victim.scale == original_scale and victim.near_death_halo.visible
	if OS.has_environment("DVC_SCREENSHOT_DIR"):
		_save_viewport_screenshot("res://cho-cuu-%d-ghe.png" % battle_seat_count)
	state.phase = "PLAY"
	state.players[0].hp = 1
	state.waitingTargetSeat = 0
	state.turnTimer = 34
	_apply_network_game_state(state)
	var actor = generals_data[3].avatar_node
	checks.chat_available = not chat.toggle_button.disabled
	_clear_history()
	for i in range(50):
		_add_log("Sự kiện %d" % i)
	_show_history_popup()
	await get_tree().create_timer(0.15).timeout
	var bar := history_scroll.get_v_scroll_bar()
	checks.history_latest = bar.value > 0 and bar.value + bar.page >= bar.max_value - 2
	history_scroll.scroll_vertical = 360
	await get_tree().process_frame
	await get_tree().process_frame
	var row_y: float = history_list.get_child(7).get_global_rect().position.y
	_add_log("Sự kiện mới nhất")
	await get_tree().create_timer(0.1).timeout
	checks.history_read = absf(history_list.get_child(6).get_global_rect().position.y - row_y) <= 2 and "Sự kiện mới nhất" in history_list.get_child(-1).find_children("*", "Label", true, false)[-1].text
	_hide_history_popup()
	checks.resume = actor.turn_timer_badge.visible and actor.turn_timer_label.text == "Ra bài · 34s" and not other.turn_timer_badge.visible
	_update_distance_labels()
	checks.recovered = victim.distance_label.text.begins_with("Cự ly ") and not victim.near_death_halo.visible
	state.phase = "AWAIT_JUDGEMENT"
	state.waitingTimer = 3
	_apply_network_game_state(state)
	await get_tree().process_frame
	await get_tree().process_frame
	checks.judgement = actor.turn_timer_label.text == "Phán xét · 3s"
	is_network_mode = false
	_prompt_rescue_reaction(3)
	_close_rescue_modal()
	checks.local_resume = not mine.turn_timer_badge.visible and actor.turn_timer_badge.visible and current_waiting_seat == 0
	var motion_before := AudioManager.reduced_motion
	AudioManager.reduced_motion = true
	victim.set_near_death(true)
	checks.reduced_motion = victim.near_death_tween == null and victim.near_death_halo.visible
	victim.set_near_death(false)
	_on_network_action_received({"type":"SUPPLY_SHORTAGE_TRIGGERED", "targetSeat":2, "actionSeq":977})
	var judgement := get_node("JudgementRevealRoot/JudgementCenter")
	checks.judge_event = judgement.find_children("*", "Label", true, false).any(func(l): return "Bỏ qua bước rút bài" in l.text) and judgement.find_children("*", "CardUI", true, false).is_empty()
	_show_judgement_result(true, "Bãi Cọc Bạch Đằng", {"id":"D80_TH_S9_BaiCocBachDang", "name":"Bãi Cọc Bạch Đằng", "suit":"Trắng", "rank":4})
	judgement = get_node("JudgementRevealRoot/JudgementCenter")
	var face := judgement.find_children("*", "CardUI", true, false)[0] as CardUI
	checks.judge_card = face.card_data.get_suit_name() == "Trắng" and face.card_data.rank == 4 and judgement.find_children("*", "Label", true, false).any(func(l): return "Tiếp tục hành động" in l.text)
	AudioManager.reduced_motion = motion_before
	if false in checks.values():
		push_error("[TEST FAIL] Action clock: %s" % checks)
		return false
	print("[TEST PASS] Action clock (%d seats): %s" % [battle_seat_count, checks])
	return true

func _test_combat_showcase() -> bool:
	is_network_mode = false
	var motion_before := AudioManager.reduced_motion
	AudioManager.reduced_motion = false
	var checks := {}
	var info := _get_showcase_card_info("Đỡ")
	var caster := 4
	_add_card_to_player_hand(info)
	_add_card_to_player_hand(_get_showcase_card_info("Hủ Rượu"))
	_add_card_to_player_hand(_get_showcase_card_info("Trảm"))
	var frame_dir := OS.get_environment("DVC_COMBAT_FRAME_DIR")
	var clock := [Time.get_ticks_msec() - 100]
	var capture_frame := func():
		var now := Time.get_ticks_msec()
		if now - int(clock[0]) >= 80:
			clock[0] = now
			get_viewport().get_texture().get_image().save_png(frame_dir.path_join("combat-%010d.png" % now))
	if not frame_dir.is_empty() and DisplayServer.get_name() != "headless":
		RenderingServer.frame_post_draw.connect(capture_frame)
	await get_tree().create_timer(0.3).timeout
	_animate_tien_thoai_morph(caster, "Đỡ", "Trảm", info)
	var entry: Control = showcase_entries.back().node
	var card := entry.find_children("*", "CardUI", true, false).front() as CardUI
	await get_tree().create_timer(0.26).timeout
	checks["source_face"] = card.card_name == "Đỡ"
	var face := card.get_global_rect()
	var hand_top := hand_container.get_global_rect().position.y
	checks["center"] = absf(face.get_center().x - get_global_rect().get_center().x) < 6.0 and face.get_center().y > hand_top * 0.5 and face.get_center().y < hand_top * 0.82 and face.end.y < hand_top
	var room_clear := true
	for avatar in battle_seat_nodes.values():
		var plaque := (avatar as Control).get_node_or_null("BottomInfoPanel") as Control
		if is_instance_valid(plaque) and plaque.is_visible_in_tree() and face.intersects(plaque.get_global_rect()):
			room_clear = false
	checks["seat_names_clear"] = room_clear
	if OS.has_environment("DVC_SCREENSHOT_DIR"):
		_save_viewport_screenshot("res://combat-01-center.png")
	await get_tree().create_timer(0.53).timeout
	_prompt_dodge_reaction(caster)
	await get_tree().create_timer(0.5).timeout
	var box := $DodgeModal/Dim/Box as Control
	face = card.get_global_rect()
	checks["reaction_face"] = card.is_visible_in_tree() and card.card_name == "Trảm" and not face.intersects(box.get_global_rect()) and get_global_rect().encloses(face)
	if OS.has_environment("DVC_SCREENSHOT_DIR"):
		_save_viewport_screenshot("res://combat-02-response.png")
	var hp_before := int(generals_data[my_seat].hp)
	dodge_pass_btn.pressed.emit()
	await get_tree().create_timer(0.13).timeout
	checks["hit"] = int(generals_data[my_seat].hp) == hp_before - 1 and not dodge_modal.visible and not is_game_over
	if NetworkClient.screenshot_test_offline:
		checks["offline_save_disabled"] = AuthManager.disable_session_save and not NetworkClient.has_active_match()
	if OS.has_environment("DVC_SCREENSHOT_DIR"):
		_save_viewport_screenshot("res://combat-03-impact.png")
	await get_tree().create_timer(0.80).timeout
	if RenderingServer.frame_post_draw.is_connected(capture_frame):
		RenderingServer.frame_post_draw.disconnect(capture_frame)
	_animate_tien_thoai_morph(2, "Trảm", "Đỡ", {}, 0.1)
	var evicted: Control = showcase_entries.back().node
	_animate_showcase_card("Trảm", "Trảm", {}, 0.36, my_seat)
	_animate_showcase_card("Đỡ", "Đỡ", {}, 0.36, 2)
	await get_tree().create_timer(0.55).timeout
	checks["interrupted_flip"] = not is_instance_valid(evicted)
	checks["expired"] = showcase_entries.is_empty() and showcase_row.get_child_count() == 0 and not showcase_center.visible
	AudioManager.reduced_motion = true
	_animate_tien_thoai_morph(my_seat, "Trảm", "Đỡ", {}, 0.35)
	var quiet_entry: Control = showcase_entries.back().node
	var quiet_card := quiet_entry.find_children("*", "CardUI", true, false).front() as CardUI
	await get_tree().create_timer(0.1).timeout
	checks["reduced_motion"] = quiet_card.card_name == "Đỡ" and quiet_card.scale.x > 0.5
	if battle_seat_count == 8:
		for name_on_card in ["Bánh Chưng", "Khiên Mây Bện", "Đỡ", "Trảm", "Xích Tâm Tỏa", "Hủ Rượu", "Bánh Chưng", "Trảm"]:
			_add_card_to_player_hand(_get_showcase_card_info(name_on_card))
		var fallen = battle_seat_nodes[2]
		fallen.show_skill_banner("TIẾN THOÁI", 3.0)
		fallen.set_defeated(true)
		fallen.set_revealed_role("REBEL")
		fallen.set_turn_active(true)
		fallen.show_skill_banner("UẤT KHÍ")
		var death_skill := fallen.get_node_or_null("SkillActivationBanner") as Label
		checks["death_skill_immediate"] = is_instance_valid(death_skill) and death_skill.text == "UẤT KHÍ"
		await get_tree().process_frame
		await get_tree().process_frame
		var seal_bounds: Rect2 = fallen.defeated_label.get_global_transform() * Rect2(Vector2.ZERO, fallen.defeated_label.size)
		checks["death_skill_clear"] = is_instance_valid(death_skill) and fallen.get_global_rect().encloses(death_skill.get_global_rect()) and death_skill.get_global_rect().end.y + 2.0 <= seal_bounds.position.y
		if not checks["death_skill_clear"] and is_instance_valid(death_skill):
			print("[Combat Showcase] avatar=", fallen.get_global_rect(), " skill=", death_skill.get_global_rect(), " seal=", seal_bounds)
		var seats_inside := true
		for seat_avatar in battle_seat_nodes.values():
			var number_box: Rect2 = seat_avatar.seat_label.get_global_rect()
			seats_inside = seats_inside and seat_avatar.seat_label.is_visible_in_tree() and seat_avatar.get_global_rect().encloses(number_box) and get_global_rect().encloses(number_box)
		checks["seat_numbers_inside"] = seats_inside
		var acting = battle_seat_nodes[my_seat]
		battle_seat_nodes[caster].set_turn_active(false)
		current_turn_seat = my_seat
		is_player_turn = true
		current_turn_timer = 5.0
		acting.set_turn_active(true)
		await get_tree().create_timer(0.55).timeout
		checks["revealed_seat"] = fallen.defeated_label.is_visible_in_tree() and "Phản Tặc" in fallen.defeated_label.text and not fallen.turn_outline.visible
		checks["active_seat"] = acting.turn_outline.is_visible_in_tree() and acting.displayed_turn_seconds in [4, 5] and acting.turn_outline.border_color.is_equal_approx(Color("#ff9677"))
		var first := hand_container.get_child(0) as Control
		var last := hand_container.get_child(-1) as Control
		checks["hand_bounds"] = absf(first.position.x) < 1 and last.get_global_rect().end.x < acting.get_global_rect().position.x
		if OS.has_environment("DVC_SCREENSHOT_DIR"):
			_save_viewport_screenshot("res://combat-04-status.png")
		var chat_window := get_node("ChatPanel/ChatWindow") as Control
		chat_window.show()
		await get_tree().create_timer(0.35).timeout
		checks["chat_clear"] = first.get_global_rect().position.x >= chat_window.get_global_rect().end.x and last.get_global_rect().end.x < acting.get_global_rect().position.x
		chat_window.hide()
	AudioManager.reduced_motion = motion_before
	print("[Combat Showcase] ", checks)
	return not checks.values().has(false)

func _stop_test_audio() -> void:
	if not AudioManager:
		return
	AudioManager.stop_battle_voice()
	for audio_node in AudioManager.get_children():
		if audio_node is AudioStreamPlayer:
			audio_node.stop()
			if audio_node != AudioManager.bgm_player and audio_node != AudioManager.sfx_player and audio_node != AudioManager.voice_player:
				audio_node.queue_free()

func _test_discard_hand(capture: bool) -> bool:
	var hand := []
	var names := ["Trảm", "Đỡ", "Bánh Chưng", "Hủ Rượu", "Huyết Chiến", "Hỏa Công", "Trảm", "Đỡ", "Bánh Chưng"]
	for i in names.size():
		hand.append({"id": "test_discard_%d" % i, "name": names[i], "suit": ["Spade", "Heart", "Diamond"][i % 3], "rank": i})
	var player := {"seat": my_seat, "hand": hand, "hp": 4}
	var state := {"players": [player], "turnSeat": my_seat, "phase": "DISCARD", "waitingTargetSeat": my_seat, "waitingTimer": 40}
	_apply_network_game_state(state)
	var need := cards_to_discard_count
	var checks := {}
	checks.start = need >= 2 and card_play_btn.disabled and not end_turn_btn.visible
	var first := hand_container.get_child(0) as CardUI
	var second := hand_container.get_child(1) as CardUI
	first.click_button.pressed.emit()
	second.click_button.pressed.emit()
	state.waitingTimer = 39
	_apply_network_game_state(state)
	checks.timer = selected_discard_nodes == [first, second] and first.is_selected and second.is_selected
	checks.layers = action_btn_box.z_index > card_fx_layer.z_index and action_btn_box.z_index < dodge_modal.z_index
	await get_tree().create_timer(0.5).timeout
	if capture:
		_save_viewport_screenshot("res://battle_2v2_discard_40s_screenshot.png")
	first.click_button.pressed.emit()
	checks.undo = not first.is_selected and card_play_btn.text == "Bỏ 1 lá · còn %d lá" % (need - 1)
	card_play_btn.pressed.emit()
	_apply_network_game_state(state)
	first.click_button.pressed.emit()
	card_play_btn.pressed.emit()
	checks.wait = discard_submission_pending and card_play_btn.disabled and not first.is_selected and pending_discard_card_ids == [hand[1].id] and hand_container.get_child_count() == hand.size()
	_on_network_error_received("Thử lại")
	checks.retry = not card_play_btn.disabled and selected_discard_nodes == [second]
	card_play_btn.pressed.emit()
	hand.remove_at(1)
	_apply_network_game_state(state)
	checks.partial = not discard_submission_pending and selected_discard_nodes.is_empty() and cards_to_discard_count == need - 1 and card_play_btn.disabled
	for i in cards_to_discard_count:
		hand_container.get_child(i).click_button.pressed.emit()
	var extra := hand_container.get_child(cards_to_discard_count) as CardUI
	extra.click_button.pressed.emit()
	checks.limit = not extra.is_selected and selected_discard_nodes.size() == need - 1 and card_play_btn.text == "Bỏ đủ %d lá" % (need - 1)
	card_play_btn.pressed.emit()
	player.hand = hand.slice(need - 1)
	state.phase = "PLAY"
	state.turnSeat = 2
	state.waitingTargetSeat = 0
	_apply_network_game_state(state)
	checks.next_turn = not discard_submission_pending and not is_discard_phase and not card_play_btn.visible
	is_network_mode = false
	_enter_discard_phase(2)
	hand_container.get_child(1).click_button.pressed.emit()
	card_play_btn.pressed.emit()
	checks.local_partial = is_discard_phase and cards_to_discard_count == 1 and card_play_btn.text == "Chọn 1 lá để bỏ" and hand_container.get_child_count() == player.hand.size() - 1
	if false in checks.values():
		push_error("[TEST FAIL] Discard hand: %s" % checks)
		return false
	print("[TEST PASS] Discard hand: %s" % checks)
	return true

func _test_table_card_choices() -> bool:
	var checks := {}
	var hidden := {"zone": "HAND", "token": "HAND:3", "card": {"name": "Bí mật"}}
	var weapon := {"zone": "EQUIPMENT", "token": "EQUIPMENT:bow", "card": {"name": "Nỏ Thần Kim Quy", "subType": 6}}
	var box := $CardPickModal/Dim/Box as PanelContainer
	_show_card_pick_modal(true, 2, {"options": [hidden, {"zone": "HAND", "token": "HAND:5"}, weapon]})
	await get_tree().process_frame
	await get_tree().process_frame
	var back := card_pick_options_hbox.get_child(0) as Button
	var other := card_pick_options_hbox.get_child(1) as Button
	var other_rect := other.get_global_rect()
	var full_height := box.size.y
	back.pressed.emit()
	await get_tree().process_frame
	checks.hidden_choice = selected_card_pick_option.token == "HAND:3" and back.tooltip_text == "Lá úp 4" and back.icon != null and card_pick_confirm_btn.text == "Cướp Lá úp 4"
	checks.fixed_hand = other.get_global_rect().is_equal_approx(other_rect) and back.size == other.size
	var bow := card_pick_equipment_hbox.get_child(0) as CardUI
	bow.click_button.pressed.emit()
	checks.equipment = bow.is_selected and selected_card_pick_option.token == "EQUIPMENT:bow" and card_pick_confirm_btn.text == "Cướp Nỏ Thần Kim Quy"
	_show_card_pick_modal(false, 2, {"options": [weapon]})
	_show_card_pick_modal(false, 2, {"options": [hidden]})
	await get_tree().process_frame
	await get_tree().process_frame
	checks.one_row = card_pick_hand_scroll.visible and not card_pick_equip_scroll.visible and card_pick_options_hbox.get_child_count() == 1 and box.size.y < full_height - 100
	_show_card_pick_modal(false, 2, {"options": [weapon]})
	_show_thang_moc_modal(2, [])
	checks.thang_moc = card_pick_hand_scroll.visible and not card_pick_equip_scroll.visible and card_pick_options_hbox.get_child_count() == 4 and not card_pick_confirm_btn.disabled
	_show_card_pick_modal(false, my_seat, {"effectType": "DAI_VIET_COLOR", "options": [{"zone": "EQUIPMENT", "token": "COLOR:Heart", "card": {"name": "Đại Việt: Đỏ", "suit": "Heart"}}]})
	card_pick_options_hbox.get_child(0).pressed.emit()
	checks.color = card_pick_title.text.contains("CHỌN MÀU") and selected_card_pick_option.token == "COLOR:Heart" and card_pick_options_hbox.get_child(0).custom_minimum_size.y == 72
	_show_card_pick_modal(false, 2, {"options": []})
	checks.empty = not card_pick_modal.visible

	var pool := [{"id": "slash", "name": "Trảm", "suit": "Spade", "rank": 5}, {"id": "dodge", "name": "Đỡ", "suit": "Diamond", "rank": 2}, {"id": "heal", "name": "Bánh Chưng", "suit": "Heart", "rank": 4}]
	var state := {"phase": "AWAIT_HARVEST", "waitingTargetSeat": my_seat, "waitingTimer": 14, "harvestDisplayPool": pool, "harvestPickedCardIds": ["slash"]}
	_apply_network_game_state(state)
	var taken := harvest_cards_box.get_child(0) as CardUI
	var dodge := harvest_cards_box.get_child(1) as CardUI
	var heal := harvest_cards_box.get_child(2) as CardUI
	checks.taken = taken.click_button.disabled and taken.equipped_badge.text == "Đã lấy" and harvest_confirm_btn.disabled
	dodge.click_button.pressed.emit()
	heal.click_button.pressed.emit()
	state.waitingTimer = 13
	_apply_network_game_state(state)
	checks.timer = harvest_timer_lbl.text == "13 giây" and selected_harvest_card_ui == heal and not dodge.is_selected and heal.is_selected and harvest_confirm_btn.text == "Lấy Bánh Chưng"
	await get_tree().process_frame
	await get_tree().process_frame
	checks.clear_table = not $TableTop/CardDescBar.visible
	if OS.has_environment("DVC_SCREENSHOT_DIR"):
		await get_tree().create_timer(0.2).timeout
		_save_viewport_screenshot("res://mo-kho-cuu-te.png")
	harvest_confirm_btn.pressed.emit()
	dodge.card_clicked.emit(dodge)
	harvest_confirm_btn.pressed.emit()
	_apply_network_game_state(state)
	checks.locked = harvest_choice_sent and harvest_confirm_btn.disabled and dodge.click_button.disabled and selected_harvest_card_id == "heal" and harvest_status_lbl.text == "Đã gửi lựa chọn"
	state.waitingTargetSeat = 2
	state.harvestPickedCardIds = ["slash", "heal"]
	_apply_network_game_state(state)
	checks.spectator = not harvest_choice_sent and not harvest_confirm_btn.visible and harvest_status_lbl.text.contains(str(generals_data[2].name)) and harvest_cards_box.get_child(1).click_button.disabled
	state.harvestDisplayPool = []
	_apply_network_game_state(state)
	checks.no_pool = not harvest_modal.visible
	var choices := []
	harvest_card_chosen.connect(func(id): choices.append(id), CONNECT_ONE_SHOT)
	_show_harvest_modal(pool, true)
	harvest_cards_box.get_child(1).click_button.pressed.emit()
	harvest_confirm_btn.pressed.emit()
	harvest_confirm_btn.pressed.emit()
	checks.local = choices == ["dodge"] and not harvest_modal.visible
	if false in checks.values():
		push_error("[TEST FAIL] Table card choices: %s" % checks)
		return false
	print("[TEST PASS] Table card choices: %s" % checks)
	return true

func _run_reaction_card_selection_test() -> bool:
	for card_node in hand_container.get_children():
		hand_container.remove_child(card_node)
		card_node.queue_free()
	_prompt_dodge_reaction(2)
	var empty_hand_offers_pass := dodge_pass_btn.visible and not dodge_confirm_btn.visible and dodge_desc_lbl.text.contains("Không có lá Đỡ hợp lệ")
	_show_failed_shield_hint()
	var failed_shield_offers_pass := dodge_desc_lbl.text.contains("Chịu đòn") and not dodge_desc_lbl.text.contains("Chọn lá Đỡ")
	var passed := []
	custom_reaction_callback = func(accepted: bool, _card: Dictionary): passed.append(accepted)
	dodge_pass_btn.pressed.emit()
	var empty_hand_passes := passed == [false] and not dodge_modal.visible
	_close_dodge_reaction_state()
	var test_cards = [
		{"id": "test_banh_chung", "name": "Bánh Chưng", "suit": "Heart", "rank": 8, "cat": 0, "subType": 4, "desc": "Cứu hấp hối"},
		{"id": "test_hu_ruou", "name": "Hủ Rượu", "suit": "Diamond", "rank": 9, "cat": 0, "subType": 5, "desc": "Tự cứu hấp hối"},
		{"id": "test_tram", "name": "Trảm", "suit": "Spade", "rank": 7, "cat": 0, "subType": 0, "desc": "Tấn công"},
		{"id": "test_do_first", "name": "Đỡ", "suit": "Heart", "rank": 2, "cat": 0, "subType": 3, "desc": "Né đòn"},
		{"id": "test_do_second", "name": "Đỡ", "suit": "Diamond", "rank": 7, "cat": 0, "subType": 3, "desc": "Né đòn"}
	]
	for card_info in test_cards:
		_add_card_to_player_hand(card_info)
	if hand_container.get_child_count() != test_cards.size():
		return false
	var banh_chung = hand_container.get_child(0)
	var hu_ruou = hand_container.get_child(1)
	var tram = hand_container.get_child(2)
	var first_dodge = hand_container.get_child(3)
	var second_dodge = hand_container.get_child(4)

	# Cứu phải được ưu tiên cả khi một phản ứng cũ chưa kịp đóng.
	is_waiting_dodge = true
	is_waiting_rescue = true
	rescue_victim_seat = my_seat
	_on_player_hand_card_clicked(banh_chung, _get_card_info_from_ui(banh_chung))
	var banh_chung_selected = rescue_card_to_use == banh_chung
	_on_player_hand_card_clicked(banh_chung, _get_card_info_from_ui(banh_chung))
	var rescue_second_click_keeps_selection = is_waiting_rescue and rescue_card_to_use == banh_chung
	if banh_chung.has_method("set_selected"):
		banh_chung.set_selected(false)
	rescue_card_to_use = null
	_on_player_hand_card_clicked(hu_ruou, _get_card_info_from_ui(hu_ruou))
	var hu_ruou_selected = rescue_card_to_use == hu_ruou
	_close_rescue_modal()

	# Sau khi Mượn Gươm thay pha, lá Trảm phải được chọn theo phản ứng mới.
	is_waiting_dodge = true
	current_reaction_required_type = "Trảm"
	current_reaction_allow_dodge_as_slash = false
	is_current_reaction_slash = false
	_on_player_hand_card_clicked(tram, _get_card_info_from_ui(tram))
	var tram_selected = selected_dodge_card_ui == tram
	_close_dodge_reaction_state()

	# Mọi modal phản ứng phải để người chơi tự chọn lá Đỡ mong muốn.
	_prompt_reaction_modal("KIỂM TRA", "Chọn Đỡ", "Đỡ", "BỎ", "DÙNG", 40.0, false, false, false, false)
	var generic_starts_unselected = selected_dodge_card_ui == null
	_on_player_hand_card_clicked(second_dodge, _get_card_info_from_ui(second_dodge))
	var generic_accepts_second_dodge = selected_dodge_card_ui == second_dodge
	_on_player_hand_card_clicked(second_dodge, _get_card_info_from_ui(second_dodge))
	var reaction_second_click_keeps_selection = is_waiting_dodge and selected_dodge_card_ui == second_dodge
	_close_dodge_reaction_state()

	_prompt_dodge_reaction(2, 1, "NORMAL")
	var slash_starts_unselected = selected_dodge_card_ui == null
	var direct_slash_is_compact := not dodge_selected_lbl.visible and not dodge_timer_lbl.visible
	_show_failed_shield_hint()
	var failed_shield_keeps_card := dodge_desc_lbl.text.contains("Chọn lá Đỡ") and dodge_confirm_btn.visible
	first_dodge.click_button.grab_focus()
	var key := InputEventKey.new()
	key.keycode = KEY_ENTER
	key.pressed = true
	get_viewport().push_input(key)
	key = key.duplicate()
	key.pressed = false
	get_viewport().push_input(key)
	var keyboard_selected: bool = selected_dodge_card_ui == first_dodge
	var tab_key := InputEventKey.new()
	tab_key.keycode = KEY_TAB
	tab_key.pressed = true
	get_viewport().push_input(tab_key)
	var keyboard_reaches_confirm := dodge_confirm_btn.has_focus()
	_on_player_hand_card_clicked(first_dodge, _get_card_info_from_ui(first_dodge))
	_on_player_hand_card_clicked(second_dodge, _get_card_info_from_ui(second_dodge))
	var slash_accepts_second_dodge = selected_dodge_card_ui == second_dodge
	_on_player_hand_card_clicked(second_dodge, _get_card_info_from_ui(second_dodge))
	var slash_second_click_keeps_selection = is_waiting_dodge and selected_dodge_card_ui == second_dodge
	_close_dodge_reaction_state()

	_prompt_thuy_trieu_rut_give(my_seat, 2, 40.0)
	var tide_shows_details := dodge_selected_lbl.visible and dodge_timer_lbl.visible
	var tide_starts_unselected = selected_dodge_card_ui == null
	var tide_only_shows_give_button = not dodge_pass_btn.visible and "ĐƯA" in dodge_confirm_btn.text
	_on_player_hand_card_clicked(second_dodge, _get_card_info_from_ui(second_dodge))
	var tide_accepts_second_card = selected_dodge_card_ui == second_dodge
	_on_player_hand_card_clicked(second_dodge, _get_card_info_from_ui(second_dodge))
	var tide_second_click_keeps_selection = is_waiting_thuy_trieu_rut_give and selected_dodge_card_ui == second_dodge
	_close_thuy_trieu_rut_give_prompt()

	# Dẫn Cầu có thể nhận state refresh trong lúc người bị ép đang chọn Trảm.
	# Việc dựng lại tay phải giữ lá đã chọn và nút xác nhận đang bật.
	current_server_phase = "AWAIT_DAN_CAU"
	is_network_mode = true
	_prompt_reaction_modal("🌉 DẪN CẦU", "Chọn Trảm", "Trảm", "🗡️ BỊ CƯỚP 2 LÁ", "⚔️ CHỌN TRẢM", 40.0, false, false, false, false)
	_on_player_hand_card_clicked(tram, _get_card_info_from_ui(tram))
	var dan_cau_selected_before_sync = selected_dodge_card_ui == tram and not dodge_confirm_btn.disabled
	var refreshed_dan_cau_hand: Array = []
	for card_info in test_cards:
		refreshed_dan_cau_hand.append({
			"id": card_info["id"],
			"name": card_info["name"],
			"suit": card_info["suit"],
			"rank": card_info["rank"],
			"category": card_info["cat"],
			"subType": card_info["subType"],
			"desc": card_info["desc"]
		})
	refreshed_dan_cau_hand.append({"id": "test_dan_cau_refresh", "name": "Rượu", "suit": "Club", "rank": 3, "category": 0, "subType": 5, "desc": "Ép dựng lại tay"})
	_sync_player_hand_from_server(refreshed_dan_cau_hand)
	var dan_cau_selection_survives_sync = selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui) \
		and str(_get_card_info_from_ui(selected_dodge_card_ui).get("id", "")) == "test_tram" \
		and not dodge_confirm_btn.disabled and "Trảm" in dodge_confirm_btn.text
	_close_dodge_reaction_state()

	_prompt_dodge_reaction(2, 2, "NORMAL")
	var wine_damage_label_is_accurate = dodge_pass_btn.visible and "-2 MÁU" in dodge_pass_btn.text
	var wine_damage_from_active_card_is_accurate = _get_effect_damage({"damage": 1, "isWineBuff": true}) == 2
	_close_dodge_reaction_state()
	generals_data[2]["is_wine_buff_active"] = false
	_on_network_action_received({
		"actionSeq": 999998,
		"type": "PLAY_SLASH",
		"casterSeat": 2,
		"targetSeat": my_seat,
		"cardId": "test_wine_slash",
		"cardName": "Trảm",
		"card": {"id": "test_wine_slash", "name": "Trảm", "suit": "Spade", "rank": 7},
		"damage": 2,
		"isWineBuff": true
	})
	var remote_wine_delta_keeps_damage = incoming_slash_damage == 2 and dodge_pass_btn.visible and "-2 MÁU" in dodge_pass_btn.text
	_close_dodge_reaction_state()

	_ensure_harvest_modal()
	_ensure_drum_reveal_modal()
	_ensure_showcase_layer()
	var static_overlays = [dodge_modal, rescue_modal, general_info_modal, victory_defeat_modal, iron_chain_modal, card_pick_modal]
	var static_popups_are_frontmost = true
	for overlay in static_overlays:
		static_popups_are_frontmost = static_popups_are_frontmost and overlay.z_as_relative == false and overlay.z_index >= 320
	var reaction_hand_is_reachable = dodge_modal.mouse_filter == Control.MOUSE_FILTER_IGNORE and rescue_modal.mouse_filter == Control.MOUSE_FILTER_IGNORE
	var dynamic_popups_are_frontmost = history_popup and history_popup.z_as_relative == false and history_popup.z_index >= 320 \
		and harvest_modal and harvest_modal.z_as_relative == false and harvest_modal.z_index >= 320 \
		and drum_reveal_modal and drum_reveal_modal.z_as_relative == false and drum_reveal_modal.z_index >= 320 \
		and showcase_center and showcase_center.z_as_relative == false and showcase_center.z_index >= 280
	var showcase_started_at = Time.get_ticks_msec() / 1000.0
	_animate_showcase_card("Kiếm Thuận Thiên", "Vườn Không Nhà Trống phá hủy [Kiếm Thuận Thiên] của mục tiêu!", _get_showcase_card_info("Kiếm Thuận Thiên"), 2.0)
	var village_destroy_duration_is_two_seconds = not showcase_entries.is_empty() and abs(float(showcase_entries.back().get("expires_at", 0.0)) - showcase_started_at - 2.0) < 0.1

	_on_network_action_received({
		"actionSeq": 999999,
		"type": "BAI_COC_BACH_DANG_TRIGGERED",
		"casterSeat": 2,
		"targetSeat": 2,
		"judgeCard": {"id": "test_judge", "name": "Bài Phán Xét", "suit": "Spade", "rank": 9}
	})
	var judgement_root = get_node_or_null("JudgementRevealRoot")
	var judgement_visible = judgement_root != null
	var judgement_is_frontmost = judgement_root and judgement_root.z_as_relative == false and judgement_root.z_index >= 300
	last_bai_coc_judgement_at_msec = Time.get_ticks_msec() - BAI_COC_JUDGEMENT_VISUAL_MSEC - 100
	var duplicate_bai_coc_tween = _show_judgement_result(false, "Bãi Cọc Bạch Đằng", {"id": "test_judge", "name": "Bài Phán Xét", "suit": "Spade", "rank": 9})
	var bai_coc_visual_is_deduplicated = duplicate_bai_coc_tween == null
	var bai_coc_history_is_deduplicated = not _should_replay_history_effect("BAI_COC_BACH_DANG_TRIGGERED", {
		"type": "BAI_COC_BACH_DANG_TRIGGERED",
		"judgeCard": {"id": "test_judge", "suit": "Spade", "rank": 9}
	}) and not _should_replay_history_effect("BAI_COC_BACH_DANG_SAFE", {
		"baiCocJudgeCard": {"id": "test_judge", "suit": "Spade", "rank": 9}
	}) and _should_replay_history_effect("BAI_COC_BACH_DANG_TRIGGERED", {})
	var rescued_avatar = generals_data[my_seat].get("avatar_node")
	rescued_avatar.set_near_death(true)
	rescued_avatar.update_hp(1, rescued_avatar.max_hp)
	var rescued_avatar_stops_flashing = rescued_avatar.near_death_tween == null and (not rescued_avatar.near_death_halo or not rescued_avatar.near_death_halo.visible) and rescued_avatar.scale == Vector2.ONE and rescued_avatar.modulate == Color.WHITE
	rescued_avatar.scale = Vector2(1.04, 1.04)
	rescued_avatar.set_near_death(false)
	var repeated_state_sync_keeps_hover_scale = rescued_avatar.scale == Vector2(1.04, 1.04)
	rescued_avatar.scale = Vector2.ONE
	var human_alive_states: Dictionary = {}
	for seat in generals_data:
		var test_general = generals_data[seat]
		if not test_general.get("isAI", false):
			human_alive_states[seat] = test_general.get("is_alive", false)
			test_general["is_alive"] = false
	var bots_continue_after_all_players_die = _is_ai_controller()
	for seat in human_alive_states:
		generals_data[seat]["is_alive"] = human_alive_states[seat]
	var ai_card_delay_is_one_point_five_seconds = AI_CARD_PLAY_DELAY == 1.5
	var han_lam_name_uses_state = str(_get_han_lam_revealed_card({"hanLamRevealedCard": {"name": "Trảm - Hỏa"}}, {}).get("name", "")) == "Trảm - Hỏa"
	var tung_nghia_discard_limit_is_correct = _get_general_hand_limit({
		"hp": 4,
		"max_hp": 4,
		"hero_data": {"id": 11},
		"equipped_armor": "Khiên Mây Bện"
	}) == 5
	var khoan_gian_minimum_is_correct = _get_general_hand_limit({
		"hp": 3,
		"max_hp": 3,
		"hero_data": {"id": 18}
	}) == 3
	var khoan_gian_rounding_is_correct = _get_general_hand_limit({
		"hp": 3,
		"max_hp": 3,
		"hero_data": {"id": 18},
		"equipped_weapon": "Trường Đao Nam Sơn",
		"equipped_armor": "Khiên Mây Bện",
		"equipped_treasure": "Trống Đồng Đông Sơn"
	}) == 5
	is_waiting_nghia_tu = true
	_prompt_oai_nhuoc(null, 40.0)
	is_waiting_nghia_tu = true
	_handle_oai_nhuoc_card_selection(tram)
	_handle_oai_nhuoc_card_selection(tram)
	var nghia_tu_single_selection_stays_enabled = selected_oai_nhuoc_card_nodes.size() == 1 and selected_oai_nhuoc_card_nodes[0] == tram and not dodge_confirm_btn.disabled and dodge_confirm_btn.visible
	_close_oai_nhuoc_prompt()
	_prompt_oai_nhuoc({"casterSeat": 2, "damage": 2, "damageElement": "FIRE", "suit": "Spade"}, 40.0)
	_handle_oai_nhuoc_card_selection(tram)
	_handle_oai_nhuoc_card_selection(first_dodge)
	var oai_nhuoc_valid_pair_enables_dodge = not dodge_confirm_btn.disabled and "(2/2)" in dodge_confirm_btn.text and dodge_confirm_btn.modulate == Color(0.65, 1.0, 0.65)
	var oai_nhuoc_uses_slash_damage = dodge_pass_btn.visible and dodge_pass_btn.text == "💥 CHỊU 2 SÁT THƯƠNG"
	_close_oai_nhuoc_prompt()
	_prompt_oai_nhuoc({"casterSeat": 2, "damage": 1, "damageElement": "FIRE", "suit": "Spade"}, 40.0)
	_handle_oai_nhuoc_card_selection(tram)
	_handle_oai_nhuoc_card_selection(banh_chung)
	var oai_nhuoc_rejects_pair_without_dodge = dodge_confirm_btn.disabled
	_close_dodge_reaction_state()
	var checks := {
		"empty_hand_offers_pass": empty_hand_offers_pass,
		"direct_slash_is_compact": direct_slash_is_compact,
		"tide_shows_details": tide_shows_details,
		"empty_hand_passes": empty_hand_passes,
		"failed_shield_offers_pass": failed_shield_offers_pass,
		"failed_shield_keeps_card": failed_shield_keeps_card,
		"keyboard_selected": keyboard_selected,
		"keyboard_reaches_confirm": keyboard_reaches_confirm,
		"banh_chung_selected": banh_chung_selected,
		"rescue_second_click_keeps_selection": rescue_second_click_keeps_selection,
		"hu_ruou_selected": hu_ruou_selected,
		"tram_selected": tram_selected,
		"generic_starts_unselected": generic_starts_unselected,
		"generic_accepts_second_dodge": generic_accepts_second_dodge,
		"reaction_second_click_keeps_selection": reaction_second_click_keeps_selection,
		"slash_starts_unselected": slash_starts_unselected,
		"slash_accepts_second_dodge": slash_accepts_second_dodge,
		"slash_second_click_keeps_selection": slash_second_click_keeps_selection,
		"tide_starts_unselected": tide_starts_unselected,
		"tide_only_shows_give_button": tide_only_shows_give_button,
		"tide_accepts_second_card": tide_accepts_second_card,
		"tide_second_click_keeps_selection": tide_second_click_keeps_selection,
		"dan_cau_selected_before_sync": dan_cau_selected_before_sync,
		"dan_cau_selection_survives_sync": dan_cau_selection_survives_sync,
		"wine_damage_label_is_accurate": wine_damage_label_is_accurate,
		"wine_damage_from_active_card_is_accurate": wine_damage_from_active_card_is_accurate,
		"remote_wine_delta_keeps_damage": remote_wine_delta_keeps_damage,
		"static_popups_are_frontmost": static_popups_are_frontmost,
		"reaction_hand_is_reachable": reaction_hand_is_reachable,
		"dynamic_popups_are_frontmost": dynamic_popups_are_frontmost,
		"village_destroy_duration_is_two_seconds": village_destroy_duration_is_two_seconds,
		"judgement_visible": judgement_visible,
		"judgement_is_frontmost": judgement_is_frontmost,
		"bai_coc_visual_is_deduplicated": bai_coc_visual_is_deduplicated,
		"bai_coc_history_is_deduplicated": bai_coc_history_is_deduplicated,
		"rescued_avatar_stops_flashing": rescued_avatar_stops_flashing,
		"repeated_state_sync_keeps_hover_scale": repeated_state_sync_keeps_hover_scale,
		"bots_continue_after_all_players_die": bots_continue_after_all_players_die,
		"ai_card_delay_is_one_point_five_seconds": ai_card_delay_is_one_point_five_seconds,
		"han_lam_name_uses_state": han_lam_name_uses_state,
		"tung_nghia_discard_limit_is_correct": tung_nghia_discard_limit_is_correct,
		"khoan_gian_minimum_is_correct": khoan_gian_minimum_is_correct,
		"khoan_gian_rounding_is_correct": khoan_gian_rounding_is_correct,
		"nghia_tu_single_selection_stays_enabled": nghia_tu_single_selection_stays_enabled,
		"oai_nhuoc_valid_pair_enables_dodge": oai_nhuoc_valid_pair_enables_dodge,
		"oai_nhuoc_uses_slash_damage": oai_nhuoc_uses_slash_damage,
		"oai_nhuoc_rejects_pair_without_dodge": oai_nhuoc_rejects_pair_without_dodge
	}
	var all_ok := true
	for k in checks.keys():
		if not bool(checks[k]):
			push_error("[REACTION TEST FAIL DETAIL] %s = false" % k)
			all_ok = false
	return all_ok

func _prompt_reaction_modal(title_text: String, desc_text_msg: String, required_type: String, pass_text: String, confirm_prefix: String, timeout_sec: float = 40.0, allow_khien_may: bool = false, _auto_select_first: bool = false, allow_dodge_as_slash: bool = true, is_slash_attack: bool = false) -> void:
	var requires_card := required_type.strip_edges().to_upper() != "NONE"
	dodge_confirm_btn.show()
	if dodge_title_lbl and is_instance_valid(dodge_title_lbl):
		dodge_title_lbl.text = title_text
	dodge_desc_lbl.text = desc_text_msg
	dodge_timer_lbl.text = "⏳ Còn lại: %ds" % int(timeout_sec)
	current_reaction_pass_text = pass_text
	current_reaction_confirm_prefix = confirm_prefix
	current_reaction_required_type = required_type
	current_reaction_allow_dodge_as_slash = allow_dodge_as_slash
	is_current_reaction_slash = is_slash_attack
	dodge_pass_btn.text = pass_text
	dodge_pass_btn.visible = !pass_text.is_empty()
	dodge_pass_btn.disabled = false
	dodge_confirm_btn.text = "%s [CHỌN BÀI]" % confirm_prefix if requires_card else confirm_prefix
	dodge_confirm_btn.disabled = requires_card

	dodge_time_left = timeout_sec
	current_waiting_seat = my_seat
	current_waiting_timer = timeout_sec
	is_waiting_dodge = true
	selected_dodge_card_ui = null
	custom_reaction_callback = Callable()

	# Luôn ẩn selector button trong modal vì toàn bộ chọn bài chuyển xuống trên tay:
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false
	_build_dodge_card_selector_buttons([])

	if not is_network_mode:
		_set_action_clock(my_seat, ceili(timeout_sec), required_type if required_type in ["Đỡ", "Trảm"] else "Phản hồi")

	if selected_card_ui and is_instance_valid(selected_card_ui):
		if selected_card_ui.has_method("set_selected"):
			selected_card_ui.set_selected(false)
		selected_card_ui = null

	if requires_card:
		_set_reaction_hand_focus(true, required_type, dodge_attacker_seat if is_slash_attack else 0, allow_dodge_as_slash, is_slash_attack)
		# Phản ứng dùng bài luôn chờ người chơi tự chọn lá trên tay.
		_select_dodge_card(null)
	else:
		_set_reaction_hand_focus(false)
		if dodge_selected_lbl:
			dodge_selected_lbl.text = "👉 Chọn một trong hai hiệu ứng, không cần chọn bài trên tay."

	var failed_km_modal = false
	if is_network_mode:
		var last_state_dict = NetworkClient.last_state if NetworkClient else {}
		var active_c = last_state_dict.get("activeCard", {}) if last_state_dict is Dictionary else {}
		if active_c is Dictionary:
			var failed_seats = active_c.get("khienMayFailedSeats", [])
			if failed_seats is Array and my_seat in failed_seats:
				failed_km_modal = true

	var my_gen = generals_data.get(my_seat, {})
	var has_khien_may = (allow_khien_may and "Khiên Mây" in str(my_gen.get("equipped_armor", "")) and not failed_km_modal)
	if dodge_khien_may_btn:
		if has_khien_may:
			dodge_khien_may_btn.visible = true
			dodge_khien_may_btn.disabled = false
			dodge_khien_may_btn.text = "🎲 LẬT KHIÊN MÂY (ĐỎ = ĐỠ)"
		else:
			dodge_khien_may_btn.visible = false

	_show_dodge_panel()

func _prompt_thuy_trieu_rut_give(giver_seat: int, receiver_seat: int, timeout_sec: float) -> void:
	if giver_seat != my_seat or receiver_seat <= 0:
		return
	thuy_trieu_rut_giver_seat = giver_seat
	thuy_trieu_rut_receiver_seat = receiver_seat
	is_waiting_thuy_trieu_rut_give = true
	selected_dodge_card_ui = null
	current_reaction_pass_text = ""
	current_reaction_confirm_prefix = "🌊 ĐƯA"
	current_reaction_required_type = "Bài"
	current_reaction_allow_dodge_as_slash = false
	dodge_time_left = timeout_sec
	current_waiting_seat = my_seat
	current_waiting_timer = timeout_sec
	if dodge_title_lbl and is_instance_valid(dodge_title_lbl):
		dodge_title_lbl.text = "🌊 THỦY TRIỀU RÚT"
	var receiver_gen = generals_data.get(receiver_seat, {})
	var receiver_name = receiver_gen.get("name", "Ghế %d" % receiver_seat) if receiver_gen is Dictionary else "Ghế %d" % receiver_seat
	dodge_desc_lbl.text = "Hãy chọn 1 lá trên tay để đưa cho %s. Nếu lá đưa không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy:" % receiver_name
	dodge_timer_lbl.text = "⏳ Còn lại: %ds" % int(timeout_sec)
	dodge_pass_btn.visible = false
	dodge_confirm_btn.text = "🌊 ĐƯA [CHỌN BÀI]"
	dodge_confirm_btn.visible = true
	dodge_confirm_btn.disabled = true
	if dodge_khien_may_btn:
		dodge_khien_may_btn.visible = false

	is_current_reaction_slash = false
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false
	_build_dodge_card_selector_buttons([])
	_set_reaction_hand_focus(true, "Bài", 0, false, false)
	_select_dodge_card(null)
	_show_dodge_panel()

func _close_thuy_trieu_rut_give_prompt() -> void:
	if selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui) and selected_dodge_card_ui.has_method("set_selected"):
		selected_dodge_card_ui.set_selected(false)
	selected_dodge_card_ui = null
	is_waiting_thuy_trieu_rut_give = false
	thuy_trieu_rut_giver_seat = 0
	thuy_trieu_rut_receiver_seat = 0
	_set_reaction_hand_focus(false)
	if dodge_modal:
		dodge_modal.visible = false
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false

func _is_dai_hong_thuy_name(card_name: String) -> bool:
	var normalized = card_name.to_lower()
	return "đại hồng thủy" in normalized or "dai hong thuy" in normalized or "thần sấm" in normalized or "than sam" in normalized

func _get_friendly_card_name(card_id: String) -> String:
	var cid = card_id.to_lower()
	if cid.is_empty() or cid == "pass": return "Bỏ qua"
	# Known deck IDs are authoritative. Short legacy aliases such as `vk`, `ta`
	# and `do` are too broad and can turn Đoản Đao into Vườn Không or Trầm Ảo.
	if CardDatabase and not card_id.is_empty():
		var canonical_id := CardDatabase.canonical_id(card_id)
		var canonical = CardDatabase.get_card(canonical_id)
		if canonical != null and str(canonical.id) == canonical_id and str(canonical.card_name) not in ["", "Thẻ Bài"]:
			return str(canonical.card_name)
	if "thuanthien" in cid: return "Kiếm Thuận Thiên"
	if "songcung" in cid: return "Song Cung Mường Nhạ"
	if "nothan" in cid: return "Nỏ Thần Kim Quy"
	if "truongdao" in cid or "tdao" in cid: return "Trường Đao Nam Sơn"
	if "thuongngau" in cid: return "Thương Ngâu Lãng Bạc"
	if "sungthancong" in cid or "stc" in cid: return "Súng Thần Công Hồ Triều"
	if "hoamai" in cid: return "Hỏa Mai Tây Sơn"
	if "liemdao" in cid: return "Liêm Đao Đống Đa"
	if "doandao" in cid: return "Đoản Đao Lam Sơn"
	if "giapdong" in cid or "gd" in cid: return "Giáp Đồng Sơn Vi"
	if "khienmay" in cid or "km" in cid: return "Khiên Mây Bện"
	if "aobao" in cid or "ab" in cid: return "Áo Bào Hoàng Tộc"
	if "giaptayson" in cid: return "Giáp Tây Sơn"
	if "voichien" in cid or "vc" in cid: return "Voi Chiến Đại Việt"
	if "nguatrang" in cid or "ntr" in cid: return "Ngựa Trắng Thuần Nông"
	if "thuyenbachdang" in cid: return "Thuyền Bạch Đằng"
	if "trongdong" in cid or "bronzedrum" in cid: return "Trống Đồng Đông Sơn"
	if "dieuke" in cid or "dk" in cid or "nullify" in cid or "flawless" in cid: return "Diệu Kế Phá Mưu"
	if "vuonkhong" in cid: return "Vườn Không Nhà Trống"
	if "dotkich" in cid: return "Đột Kích Trộm Lương"
	if "dungbinh" in cid or "db" in cid: return "Dụng Binh Như Thần"
	if "thachdau" in cid or "huyetchien" in cid or "td" in cid: return "Huyết Chiến"
	if "mokho" in cid or "mk" in cid: return "Mở Kho Cứu Tế"
	if "thuytrieurut" in cid: return "Thủy Triều Rút"
	if "baicocbachdang" in cid: return "Bãi Cọc Bạch Đằng"
	if "giactoi" in cid or "bcn" in cid: return "Giặc Tới"
	if "muaten" in cid or "mt" in cid: return "Mưa Tên Liên Châu"
	if "daihongthuy" in cid or "samset" in cid or "thansam" in cid or "ts" in cid: return "Đại Hồng Thủy"
	if "catluong" in cid or "cl" in cid: return "Cắt Đường Lương"
	if "tramao" in cid: return "Trầm Ảo Sa Bẫy"
	if "xichtam" in cid or "xich" in cid or "xt" in cid: return "Xích Tâm Tỏa"
	if "banh" in cid: return "Bánh Chưng"
	if "ruou" in cid: return "Hủ Rượu"
	if cid.begins_with("d80_do_") or cid.begins_with("d150_do_"): return "Đỡ"
	if "tl_" in cid or "loi" in cid or "thuy" in cid: return "Trảm - Thủy"
	if "th_" in cid or "hoa" in cid: return "Trảm - Hỏa"
	if "tn_" in cid or "tram" in cid: return "Trảm"
	return card_id

func _get_card_display_name(card: Dictionary) -> String:
	var name = str(card.get("name", card.get("cardName", ""))).strip_edges()
	var card_id = str(card.get("id", "")).strip_edges()
	var friendly = _get_friendly_card_name(card_id).strip_edges()
	# IDs are authoritative. This prevents a stale generic name (for example
	# "Giặc Tới" on a Bãi Cọc Bạch Đằng payload) from leaking into the HUD.
	if not friendly.is_empty() and friendly != card_id:
		return friendly
	if _is_dai_hong_thuy_name(name):
		return "Đại Hồng Thủy"
	if not name.is_empty() and name != "null":
		return name
	if CardDatabase and not card_id.is_empty():
		var resource = CardDatabase.get_card(card_id)
		if resource:
			var db_name = str(resource.get("card_name")).strip_edges()
			if not db_name.is_empty() and db_name != "null":
				return db_name
	return friendly if not friendly.is_empty() else card_id

func _on_network_action_received(delta: Dictionary) -> void:
	if delta == null or not (delta is Dictionary) or delta.is_empty():
		return
	if is_network_mode:
		_record_match_stats_from_action(delta)
	if is_game_over:
		return
	var caster_seat = int(delta.get("casterSeat", delta.get("seat", 0)))
	if caster_seat == 0 and delta.has("turnSeat"):
		caster_seat = int(delta.get("turnSeat", 0))

	var act_type = delta.get("actionType", delta.get("type", delta.get("action", "")))
	var target_seat = int(delta.get("targetSeat", 0))
	var is_armor_event = act_type in ["SLASH_BLOCKED_BY_ARMOR", "KHIEN_MAY_SUCCESS", "KHIEN_MAY_FAILED"] \
		or str(delta.get("armorEffect", "")) == "AO_BAO_HOANG_TOC"
	var is_judgement_event = act_type in [
		"DAI_HONG_THUY_HIT", "DAI_HONG_THUY_PASSED",
		"LIGHTNING_HIT", "LIGHTNING_PASSED",
		"SUPPLY_SHORTAGE_TRIGGERED", "SUPPLY_SHORTAGE_PASSED",
		"ACEDIA_TRIGGERED", "ACEDIA_PASSED",
		"KHIEN_MAY_SUCCESS", "KHIEN_MAY_FAILED",
		"BAI_COC_BACH_DANG_SAFE", "BAI_COC_BACH_DANG_TRIGGERED"
	]
	var is_uat_khi_prompt = act_type in ["UAT_KHI_PROMPT", "UAT_KHI_TARGET_PROMPT"]
	var skill_activations := _get_skill_activations(delta)
	var is_visible_hero_skill_event = not skill_activations.is_empty()
	var is_an_tich_defense = str(delta.get("defenseSkill", "")) == "Ẩn Tích"
	var attached_bai_coc_judge = delta.get("baiCocJudgeCard", {})
	var is_confirmed_slash_after_bai_coc = act_type in ["PLAY_SLASH", "SLASH_ATTACK"] \
		and attached_bai_coc_judge is Dictionary and not attached_bai_coc_judge.is_empty()
	var is_visible_target_card_action = act_type in ["PLAY_SNATCH", "PLAY_DISMANTLE", "TRIEU_DANG_DESTROY", "THUONG_NGAU_DESTROY", "PLAY_FLAWLESS_DEFENSE", "BINH_SAN_DESTROY", "CO_LAU_DESTROY", "UU_THIEP_STEAL"]
	var is_discard_event = act_type in ["DISCARD_CARDS", "THU_PHAP_DISCARD", "DA_TRACH_DISCARD", "COT_KINH_DISCARD"]
	var is_duel_event = act_type == "NHIEP_CHINH_DUEL_RESULT"
	# Giáp, Phán xét, Bỏ bài, Đấu điểm phải hiện cho tất cả người chơi (kể cả nạn nhân vừa ra bài / người đang phán xét / Cột Kinh).
	if caster_seat == my_seat and caster_seat > 0 and not is_discard_event and not is_an_tich_defense and not is_armor_event and not is_judgement_event and not is_visible_target_card_action and not is_confirmed_slash_after_bai_coc and not is_uat_khi_prompt and not is_visible_hero_skill_event and not is_duel_event:
		return
	var target_seats = delta.get("targetSeats", [])
	if not (target_seats is Array):
		target_seats = []
	var card_name = str(delta.get("cardName", ""))
	var card_id = str(delta.get("cardId", ""))
	var played_card = delta.get("card", {})
	if not (played_card is Dictionary):
		played_card = {}

	var act_sig = "%s_%s_%s_%s_%s_%s" % [
		str(delta.get("actionSeq", delta.get("seq", ""))),
		act_type,
		caster_seat,
		target_seat,
		card_id,
		str(target_seats)
	]
	if not act_sig.begins_with("____") and act_sig == last_processed_network_action_sig:
		return
	last_processed_network_action_sig = act_sig
	var action_name := str(act_type)
	var announce_skill := not (action_name.ends_with("_DECLINED") or action_name.ends_with("_PROMPT") or action_name.ends_with("_SKIPPED"))
	_show_activated_skills(skill_activations, announce_skill)

	if delta.has("activeCard") and delta["activeCard"] is Dictionary:
		if card_id.is_empty():
			card_id = str(delta["activeCard"].get("cardId", delta["activeCard"].get("id", "")))
		if card_name.is_empty():
			card_name = str(delta["activeCard"].get("name", ""))
	if card_id.is_empty() and played_card is Dictionary:
		card_id = str(played_card.get("id", ""))
	if card_name.is_empty():
		card_name = _get_friendly_card_name(card_id)
	# Resolve the visible label from the canonical card ID before rendering.
	if not card_id.is_empty():
		var canonical_card := {"id": card_id, "name": card_name}
		if played_card is Dictionary:
			canonical_card.merge(played_card, true)
		canonical_card["id"] = card_id
		card_name = _get_card_display_name(canonical_card)
	if not played_card.is_empty():
		last_played_card_info = played_card.duplicate()
		if caster_seat == my_seat:
			var cat = int(played_card.get("cat", -1))
			var c_name_str = str(played_card.get("name", card_name))
			if cat in [2, 3] or _is_scroll_card_name(c_name_str):
				last_played_scroll_card = played_card.duplicate()

	# Bãi Cọc can arrive either as its own judgement action or attached to the
	# resumed action. Support both payload shapes so every connected client sees it.
	var b_judge = delta.get("baiCocJudgeCard", delta.get("judgeCard", {}))
	if not is_judgement_event and b_judge is Dictionary and not b_judge.is_empty():
		var b_safe := _get_card_color(str(b_judge.get("suit", "")).strip_edges()) in ["RED", "WHITE"]
		var judgement_tween = _show_judgement_result(b_safe, "Bãi Cọc Bạch Đằng", b_judge)
		if judgement_tween:
			await judgement_tween.finished

	# Một delta PLAY_SLASH có thể đến ngay sau delta phán xét Bãi Cọc.
	# Giữ hiệu ứng Trảm phía sau hoạt ảnh phán xét trong trường hợp đó.
	if not is_judgement_event and "Trảm" in card_name:
		var remaining_msec = bai_coc_judgement_visual_until_msec - Time.get_ticks_msec()
		if remaining_msec > 0:
			await get_tree().create_timer(float(remaining_msec) / 1000.0).timeout

	# Xử lý toàn bộ các loại hành động ra bài từ Server (PLAY_SLASH, PLAY_PEACH, PLAY_WINE, PLAY_IRON_CHAIN, PLAY_EX_NIHILO, PLAY_AOE, PLAY_DUEL, PLAY_SCROLL, EQUIP...)
	var is_play_action = act_type.begins_with("PLAY_") or act_type in ["PLAY_CARD", "play_card", "CARD_PLAYED", "SLASH_ATTACK", "EQUIP"]
	if str(delta.get("armorEffect", "")) == "AO_BAO_HOANG_TOC" and act_type in ["NEAR_DEATH", "PLAYER_DIED"]:
		_play_armor_effect(target_seat, "Áo Bào Hoàng Tộc", true, int(delta.get("armorChargesRemaining", -1)))
		AudioManager.play_voice("Áo Bào Hoàng Tộc")
	if is_visible_target_card_action:
		var target_card = delta.get("targetCard", {})
		var target_zone = str(delta.get("targetCardZone", ""))
		var actor_name = generals_data[caster_seat].get("name", "Ghế %d" % caster_seat) if generals_data.has(caster_seat) else "Ghế %d" % caster_seat
		var target_owner_name = generals_data[target_seat].get("name", "Ghế %d" % target_seat) if generals_data.has(target_seat) else "Ghế %d" % target_seat
		if target_zone != "HAND" and target_card is Dictionary and not target_card.is_empty():
			var target_name = _get_card_display_name(target_card)
			var action_verb = "cướp" if act_type in ["PLAY_SNATCH", "UU_THIEP_STEAL"] else "phá hủy"
			if act_type == "BINH_SAN_DESTROY":
				action_verb = "dùng Bình Sạn phá hủy"
			elif act_type == "CO_LAU_DESTROY":
				action_verb = "dùng Cờ Lau phá hủy"
			elif act_type == "UU_THIEP_STEAL":
				action_verb = "dùng Ưu Thiếp cướp"
			var display_duration = 2.0 if card_name == "Vườn Không Nhà Trống" and action_verb == "phá hủy" else -1.0
			_animate_showcase_card(target_name, "%s %s [%s] của %s!" % [actor_name, action_verb, target_name, target_owner_name], target_card, display_duration)
		elif act_type == "UU_THIEP_STEAL":
			_animate_showcase_card("Ưu Thiếp", "%s dùng Ưu Thiếp cướp 1 lá trên tay của %s!" % [actor_name, target_owner_name], {}, 1.6)
		if act_type in ["BINH_SAN_DESTROY", "CO_LAU_DESTROY", "UU_THIEP_STEAL"]:
			AudioManager.play_skill()
	elif act_type == "RECAST_IRON_CHAIN":
		# Recast discards and redraws without targeting anyone, so it must not use
		# the normal remote-card path that subtracts a card from the remote hand.
		if caster_seat > 0 and caster_seat != my_seat:
			var recast_card = played_card.duplicate() if not played_card.is_empty() else _get_showcase_card_info("Xích Tâm Tỏa")
			var caster_name = generals_data[caster_seat].get("name", "Ghế %d" % caster_seat) if generals_data.has(caster_seat) else "Ghế %d" % caster_seat
			_animate_showcase_card("Xích Tâm Tỏa", "%s đổi [Xích Tâm Tỏa] để rút 1 lá bài." % caster_name, recast_card)
			_animate_discard_from_seat(caster_seat)
			_animate_draw_to_seat(caster_seat)
			AudioManager.play_voice("Xích Tâm Tỏa")
			AudioManager.play_skill()
	elif is_play_action:
		if card_name.is_empty() or card_name == card_id:
			if act_type == "PLAY_SLASH": card_name = "Trảm"
			elif act_type == "PLAY_PEACH": card_name = "Bánh Chưng"
			elif act_type == "PLAY_WINE": card_name = "Hủ Rượu"
			elif act_type == "PLAY_IRON_CHAIN": card_name = "Xích Tâm Tỏa"
			elif act_type == "PLAY_EX_NIHILO": card_name = "Dụng Binh Như Thần"
			elif act_type == "PLAY_DUEL": card_name = "Huyết Chiến"
			elif act_type == "PLAY_AOE":
				var desc_str = str(delta.get("description", ""))
				if "Bãi Cọc" in desc_str or "baicocbachdang" in card_id.to_lower(): card_name = "Bãi Cọc Bạch Đằng"
				elif "Giặc Tới" in desc_str or "giactoi" in card_id.to_lower(): card_name = "Giặc Tới"
				else: card_name = "Mưa Tên Liên Châu"
			elif act_type == "EQUIP":
				card_name = _get_friendly_card_name(card_id)
		if act_type == "PLAY_PEACH" or card_name == "Bánh Chưng":
			recent_heal_seats[caster_seat] = Time.get_ticks_msec()
		if caster_seat > 0 and (caster_seat != my_seat or is_confirmed_slash_after_bai_coc):
			# STATE_UPDATE is applied before its delta; it already contains the new hand count.
			var effect_card = played_card.duplicate()
			if delta.has("damage"):
				effect_card["damage"] = int(delta.get("damage", 0))
			if delta.has("isWineBuff"):
				effect_card["isWineBuff"] = bool(delta.get("isWineBuff", false))
			if delta.has("tienThoaiConvert"):
				effect_card["tienThoaiConvert"] = delta.get("tienThoaiConvert")
			if delta.has("originalCardName"):
				effect_card["originalCardName"] = delta.get("originalCardName")
			_handle_remote_card_play(
				caster_seat,
				card_id if not card_id.is_empty() else card_name,
				target_seat,
				effect_card,
				card_name,
				target_seats,
				false,
				caster_seat != my_seat
			)
	elif act_type in ["DODGE_RESPONSE", "dodge_response", "DODGE_SUCCESS"]:
		var resp_seat = caster_seat if caster_seat > 0 else target_seat
		var defense_skill := str(delta.get("defenseSkill", ""))
		if defense_skill == "Ẩn Tích":
			_play_dodge_response_ray(null, resp_seat)
			_animate_showcase_card("Ẩn Tích", str(delta.get("description", "🌫️ [Ẩn Tích] dùng 1 lá Ẩn để Đỡ đòn Trảm!")))
			_add_log(str(delta.get("description", "🌫️ [Ẩn Tích] dùng 1 lá Ẩn để Đỡ đòn Trảm!")))
			AudioManager.play_parry()
			return
		if resp_seat == my_seat:
			return # Không phát lại âm thanh nếu chính mình vừa đỡ
		if "SUCCESS" in act_type or (card_name != "pass" and card_id != "pass" and not card_id.is_empty()):
			_play_dodge_response_ray(null, resp_seat)
			_show_remote_card_use(delta, "phản ứng")
			_add_log("🛡️ Tướng Ghế %d đã phản ứng thành công!" % resp_seat)
			var is_tien_thoai_defense = delta.has("tienThoaiConvert") or defense_skill == "Tiến Thoái"
			if not is_tien_thoai_defense:
				if AudioManager.has_voice(card_name):
					_play_card_voice(card_name, resp_seat)
				else:
					var resolved_name = _get_friendly_card_name(card_id)
					if AudioManager.has_voice(resolved_name):
						_play_card_voice(resolved_name, resp_seat)
					else:
						_play_card_voice("Đỡ", resp_seat)
				AudioManager.play_parry()
		else:
			_add_log("💥 Tướng Ghế %d không đỡ đòn!" % resp_seat)
	elif act_type in ["AOE_DEFENDED", "DUEL_RESPOND", "RESCUE_SUCCESS", "RESCUE_ATTEMPT", "HICH_TUONG_SI_DISCARD", "NULLIFY_PLAYED", "BORROW_SWORD_SLASH", "NAM_SON_FOLLOW_UP_PLAYED", "DRUM_DISCARD", "HARVEST_PICKED"]:
		if act_type == "BORROW_SWORD_SLASH" and caster_seat > 0 and target_seat > 0:
			_play_smart_card_rays("Trảm", caster_seat, [target_seat])
		_show_remote_card_use(delta, "phản ứng")
		if act_type == "RESCUE_SUCCESS":
			var vic_s = int(delta.get("targetSeat", 0))
			if vic_s > 0 and generals_data.has(vic_s) and is_instance_valid(generals_data[vic_s].get("avatar_node")):
				generals_data[vic_s]["avatar_node"].set_near_death(false)
	elif act_type == "THUY_TRIEU_RUT_GIVE":
		var given_card = delta.get("givenCard", {})
		if not (given_card is Dictionary):
			given_card = {}
		var giver_seat = int(delta.get("giverSeat", delta.get("richerSeat", 0)))
		var receiver_seat = int(delta.get("receiverSeat", delta.get("poorerSeat", 0)))
		var giver_name = generals_data[giver_seat].get("name", "Ghế %d" % giver_seat) if generals_data.has(giver_seat) else "Ghế %d" % giver_seat
		var receiver_name = generals_data[receiver_seat].get("name", "Ghế %d" % receiver_seat) if generals_data.has(receiver_seat) else "Ghế %d" % receiver_seat
		_animate_showcase_card(_get_card_display_name(given_card), "%s đưa 1 lá cho %s." % [giver_name, receiver_name], given_card)
	elif act_type == "NHIEP_CHINH_DUEL_RESULT":
		_animate_nhiep_chinh_duel(delta)
	elif act_type in ["PLAY_SCROLL", "DELAYED_SCROLL_ATTACHED", "HARVEST_START", "THUY_TRIEU_RUT_PROMPT_GIVE", "HICH_TUONG_SI_PROMPT", "TARGET_CARD_PROMPT"]:
		_show_remote_card_use(delta, "thi triển")
	elif act_type in ["END_TURN", "end_turn", "TURN_ENDED", "TURN_START"]:
		if is_remote_turn_active and (current_turn_seat == caster_seat or act_type == "TURN_START"):
			is_remote_turn_active = false
	elif act_type == "SLASH_BLOCKED_BY_ARMOR":
		_play_armor_effect(target_seat, "Giáp Đồng Sơn Vi")
		AudioManager.play_voice("Giáp Đồng Sơn Vi")
	elif act_type == "DAMAGE_TAKEN":
		var victim_seat = int(delta.get("targetSeat", 0))
		pending_damage_elements[victim_seat] = str(delta.get("element", "NORMAL"))
		if not pending_major_damage.has(victim_seat):
			pending_major_damage[victim_seat] = bool(delta.get("isMajorDamage", false))
		if str(delta.get("armorEffect", "")) == "AO_BAO_HOANG_TOC":
			_play_armor_effect(victim_seat, "Áo Bào Hoàng Tộc", true, int(delta.get("armorChargesRemaining", -1)))
			AudioManager.play_voice("Áo Bào Hoàng Tộc")
	elif (act_type == "UAT_KHI_PROMPT" or act_type == "UAT_KHI_TARGET_PROMPT") and caster_seat == my_seat:
		_begin_uat_khi_prompt()
		desc_text.text = "💢 [UẤT KHÍ] Chọn người còn sống (tối đa 2 người) để hồi 1 máu và rút 2 lá."
	elif act_type == "PLAYER_DIED":
		var victim_seat = int(delta.get("targetSeat", 0))
		if victim_seat > 0 and generals_data.has(victim_seat):
			generals_data[victim_seat]["is_alive"] = false
			if generals_data[victim_seat].has("avatar_node") and is_instance_valid(generals_data[victim_seat]["avatar_node"]):
				generals_data[victim_seat]["avatar_node"].set_near_death(false)
				generals_data[victim_seat]["avatar_node"].set_defeated(true)
				_mark_first_fall(victim_seat)
	elif act_type in ["DISCARD_CARDS", "THU_PHAP_DISCARD", "DA_TRACH_DISCARD", "COT_KINH_DISCARD"]:
		var discarded_cards = delta.get("cards", [])
		if not (discarded_cards is Array) or discarded_cards.is_empty():
			if delta.has("card") and delta["card"] is Dictionary and not delta["card"].is_empty():
				discarded_cards = [delta["card"]]
		var d_count = discarded_cards.size() if (discarded_cards is Array and not discarded_cards.is_empty()) else int(delta.get("discardedCount", 1))
		var who_discarded = target_seat if (act_type == "COT_KINH_DISCARD" and target_seat > 0) else caster_seat
		_animate_discard_from_seat(who_discarded, d_count)
		if who_discarded != my_seat:
			var actor = generals_data[who_discarded].get("name", "Ghế %d" % who_discarded) if generals_data.has(who_discarded) and who_discarded > 0 else "Một người chơi"
			if discarded_cards is Array and not discarded_cards.is_empty():
				for card_obj in discarded_cards:
					if card_obj is Dictionary:
						var c_name = str(card_obj.get("name", "Bài"))
						var banner = "%s đã bỏ lá [%s]" % [actor, c_name]
						if act_type == "COT_KINH_DISCARD":
							banner = "%s đã bỏ lá [%s] theo [Cột Kinh]!" % [actor, c_name]
						_animate_showcase_card(c_name, banner, card_obj, 3.0)
		else:
			if discarded_cards is Array and not discarded_cards.is_empty():
				for card_obj in discarded_cards:
					if card_obj is Dictionary:
						var c_name = str(card_obj.get("name", "Bài"))
						var banner = "Bạn đã bỏ lá [%s]" % c_name
						if act_type == "COT_KINH_DISCARD":
							banner = "Bạn đã bỏ lá [%s] theo [Cột Kinh]!" % c_name
						_animate_showcase_card(c_name, banner, card_obj, 3.0)
		AudioManager.play_card_draw()
	elif act_type == "CHAIN_DAMAGE_SPREAD":
		_show_chain_spread(int(delta.get("sourceSeat", 0)), target_seat)
		pending_damage_elements[target_seat] = str(delta.get("element", "NORMAL"))
		pending_major_damage[target_seat] = false
	elif act_type == "DRUM_PROMPT":
		_animate_showcase_card("Trống Đồng Đông Sơn", delta.get("description", "Điểm Trống"))
		AudioManager.play_skill()
	elif act_type == "DRUM_REVEAL":
		var c_seat = int(delta.get("casterSeat", 0))
		var t_seat = int(delta.get("targetSeat", 0))
		if c_seat == my_seat:
			var rev_cards = delta.get("cards", [])
			if rev_cards is Array and not rev_cards.is_empty():
				drum_reveal_dismissed = false
				_show_drum_reveal_modal(t_seat, rev_cards)
	elif act_type == "SONG_CUNG_PROMPT":
		_animate_showcase_card("Song Cung Mường Nhạ", delta.get("description", "Song Cung Mường Nhạ"))
		AudioManager.play_voice("Song Cung Mường Nhạ")
		AudioManager.play_skill()
	elif act_type == "SONG_CUNG_TRIGGERED":
		_show_remote_card_use(delta, "kích hoạt Song Cung")
		AudioManager.play_voice("Song Cung Mường Nhạ")
		AudioManager.play_skill()
		_animate_showcase_card("Song Cung Mường Nhạ", delta.get("description", "Bỏ qua Đỡ để Trảm gây sát thương!"))
	elif act_type == "SONG_CUNG_PASSED":
		var p_desc = str(delta.get("description", "Không kích hoạt Song Cung."))
		_add_log(p_desc)
	elif act_type == "TRAO_BAO_OFFERED":
		if caster_seat == my_seat:
			is_targeting_trao_bao = false
			_clear_trao_bao_equipped_previews()
			if selected_target_seat > 0 and generals_data.has(selected_target_seat):
				generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
			selected_target_seat = -1
			selected_card_ui = null
			_refresh_local_skill_buttons(my_seat)
			card_play_btn.visible = false
		_play_smart_card_rays("Trao Bào", caster_seat, [target_seat])
		_animate_showcase_card("Trao Bào", str(delta.get("description", "Trao Bào được kích hoạt.")), played_card if not played_card.is_empty() else _get_showcase_card_info(card_name))
		AudioManager.play_skill()
	elif act_type == "TRAO_BAO_RESOLVED":
		_animate_showcase_card("Trao Bào", str(delta.get("description", "Trao Bào đã được hoàn tất.")))
		AudioManager.play_skill()
	elif act_type == "DINH_TRIEU_RESOLVED":
		if caster_seat == my_seat:
			is_targeting_dinh_trieu = false
			if selected_target_seat > 0 and generals_data.has(selected_target_seat):
				generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
			selected_target_seat = -1
			selected_card_ui = null
			_refresh_local_skill_buttons(my_seat)
			card_play_btn.visible = false
		_play_smart_card_rays("Định Triều", caster_seat, [target_seat])
		_animate_showcase_card("Định Triều", str(delta.get("description", "Định Triều đã được hoàn tất.")), played_card if not played_card.is_empty() else _get_showcase_card_info(card_name))
		AudioManager.play_skill()
	elif act_type == "CHUYEN_CHE_PROMPT":
		if caster_seat == my_seat:
			is_targeting_chuyen_che = false
			if selected_target_seat > 0 and generals_data.has(selected_target_seat):
				generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
			selected_target_seat = -1
			selected_card_ui = null
			_refresh_local_skill_buttons(my_seat)
			card_play_btn.visible = false
		_play_smart_card_rays("Chuyên Chế", caster_seat, [target_seat])
		_animate_showcase_card("Chuyên Chế", str(delta.get("description", "Chuyên Chế được kích hoạt.")), played_card if not played_card.is_empty() else _get_showcase_card_info(card_name))
		AudioManager.play_skill()
	elif act_type == "CHUYEN_CHE_SLASH_SUCCESS":
		_show_remote_card_use(delta, "ra Trảm hóa giải Chuyên Chế")
		_animate_showcase_card("Chuyên Chế", str(delta.get("description", "Hóa giải Chuyên Chế thành công.")))
		AudioManager.play_slash()
	elif act_type == "CHUYEN_CHE_FAILED":
		_animate_showcase_card("Chuyên Chế", str(delta.get("description", "Không ra Trảm, chịu 1 sát thương từ Chuyên Chế.")))
		AudioManager.play_damage()
	elif act_type == "HUNG_SUC_TRIGGERED":
		hung_suc_submission_pending = false
		is_targeting_hung_suc = false
		_clear_hung_suc_equipped_weapon_previews()
		if caster_seat == my_seat and generals_data.has(my_seat):
			var my_g = generals_data[my_seat]
			var used_arr = my_g.get("used_skills_keys", []) as Array
			if not ("HungSuc" in used_arr):
				used_arr.append("HungSuc")
				my_g["used_skills_keys"] = used_arr
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		selected_card_ui = null
		_refresh_local_skill_buttons(my_seat)
		card_play_btn.visible = false
		_play_smart_card_rays("Hùng Sức", caster_seat, [target_seat])
		_animate_showcase_card("Hùng Sức", str(delta.get("description", "Hùng Sức được kích hoạt.")), played_card if not played_card.is_empty() else _get_showcase_card_info(card_name))
	elif act_type == "DA_TRACH_TRIGGERED":
		if caster_seat == my_seat:
			_update_action_btn()
	elif act_type == "LAP_LANG_DRAW":
		_animate_showcase_card("Lập Làng", str(delta.get("description", "Lập Làng rút bài.")))
	elif act_type == "MUU_DINH_PROMPT":
		_animate_showcase_card("Mưu Định", str(delta.get("description", "Đang xem 2 lá đầu xấp bài...")))
		AudioManager.play_skill()
	elif act_type == "MUU_DINH_TRIGGERED":
		_close_muu_dinh_modal()
		if caster_seat == my_seat:
			muu_dinh_used_this_turn = true
			_refresh_local_skill_buttons(my_seat)
		_play_smart_card_rays("Mưu Định", caster_seat, [target_seat])
		_animate_showcase_card("Mưu Định", str(delta.get("description", "Mưu Định được kích hoạt.")), played_card if not played_card.is_empty() else _get_showcase_card_info(card_name))
		AudioManager.play_skill()
	elif act_type == "PHONG_DUYEN_PROMPT":
		_animate_showcase_card("Phòng Duyện", str(delta.get("description", "Phòng Duyện lật 6 lá trên cùng...")))
		AudioManager.play_skill()
	elif act_type in ["PHONG_DUYEN_TRIGGERED", "PHONG_DUYEN_DECLINED"]:
		phong_duyen_submission_pending = false
		_close_phong_duyen_modal()
		_animate_showcase_card("Phòng Duyện", str(delta.get("description", "Phòng Duyện đã hoàn tất.")), played_card if not played_card.is_empty() else _get_showcase_card_info(card_name))
		AudioManager.play_skill()
	elif act_type == "THAN_CHINH_BONUS_SLASH":
		var c_seat = int(delta.get("casterSeat", 0))
		if generals_data.has(c_seat):
			generals_data[c_seat]["extra_slash_limit"] = int(generals_data[c_seat].get("extra_slash_limit", 0)) + 1
			generals_data[c_seat]["than_chinh_slash_bonus"] = true
		_animate_showcase_card("Thân Chinh", str(delta.get("description", "Được đánh thêm 1 lá Trảm lượt này!")))
		AudioManager.play_skill()
		if c_seat == my_seat:
			_update_action_btn()
	elif act_type == "TRAC_LAC_WINE":
		_animate_showcase_card("Trác Lạc", str(delta.get("description", "Trác Lạc dùng lá Đen như Hủ Rượu!")), played_card if not played_card.is_empty() else _get_showcase_card_info(card_name))
		AudioManager.play_voice("Hủ Rượu")
		AudioManager.play_skill()
		if caster_seat == my_seat:
			is_using_trac_lac = false
			_update_action_btn()
			_refresh_local_skill_buttons(my_seat)
	elif act_type == "UU_THIEP_NO_CARDS":
		var c_name = generals_data.get(caster_seat, {}).get("name", "Lã Đường")
		var t_name = generals_data.get(target_seat, {}).get("name", "mục tiêu")
		_add_log("🐎 [ƯU THIẾP] %s dùng Trảm, nhưng %s không có bài để cướp." % [c_name, t_name])
	elif act_type == "UU_THIEP_NO_EQUIPMENT":
		AudioManager.play_skill()
		var c_name = generals_data.get(caster_seat, {}).get("name", "Lã Đường")
		_animate_showcase_card("Ưu Thiếp", "🐎 %s kích hoạt [Ưu Thiếp], nhưng không có mục tiêu nào mang Trang bị để cướp!" % c_name, {}, 2.0)
		_add_log("🐎 [ƯU THIẾP] %s kích hoạt Ưu Thiếp thành công, nhưng không ai có Trang bị để cướp." % c_name)
	elif act_type == "UU_THIEP_SKIPPED":
		var c_name = generals_data.get(caster_seat, {}).get("name", "Lã Đường")
		_add_log("🐎 [ƯU THIẾP] %s đã bỏ qua kích hoạt Ưu Thiếp." % c_name)
	elif act_type == "GIAI_ACH_DRAW":
		_animate_showcase_card("Giải Ách", str(delta.get("description", "Giải Ách: Thoát khỏi cẩm nang trì hoãn, rút 1 lá bài!")))
		AudioManager.play_skill()
	elif act_type == "TIEN_THOAI_ACTIVATED":
		var c_seat = int(delta.get("casterSeat", 0))
		var c_name = generals_data.get(c_seat, {}).get("name", "Lý Thường Kiệt")
		if c_seat != my_seat:
			_animate_tien_thoai_morph(c_seat, "Trảm", "Đỡ")
	elif act_type == "NAM_QUOC_SON_HA_BUFF":
		var c_seat = int(delta.get("casterSeat", 0))
		var c_name = generals_data.get(c_seat, {}).get("name", "Lý Thường Kiệt")
		target_seats = delta.get("targetSeats", [])
		if target_seats is Array:
			var target_int_seats: Array[int] = []
			for s in target_seats:
				target_int_seats.append(int(s))
			if not target_int_seats.is_empty():
				_play_smart_card_rays("Nam Quốc Sơn Hà", c_seat, target_int_seats)
		_animate_showcase_card("Nam Quốc Sơn Hà", str(delta.get("description", "%s kích hoạt [Nam Quốc Sơn Hà] tăng 1 tầm đánh!" % c_name)))
		AudioManager.play_skill()
	elif act_type in ["OAI_NHUOC_DISCARD", "DUNG_NUOC_TRIGGERED", "TUNG_NGHIA_DRAW", "VAN_SACH_TRIGGERED", "HAN_LAM_KEEP", "HAN_LAM_BOTTOM", "TRUNG_KIEN_TRIGGERED", "LUC_DICH_DRAW", "DUONG_BINH_DRAW", "NGHIA_TU_TRIGGERED"]:
		var skill_effect_names = {
			"OAI_NHUOC_DISCARD": "Oai Nhược",
			"DUNG_NUOC_TRIGGERED": "Dựng Nước",
			"TUNG_NGHIA_DRAW": "Tùng Nghĩa",
			"VAN_SACH_TRIGGERED": "Văn Sách",
			"HAN_LAM_KEEP": "Hán Lâm",
			"HAN_LAM_BOTTOM": "Hán Lâm",
			"TRUNG_KIEN_TRIGGERED": "Trung Kiên",
			"LUC_DICH_DRAW": "Lực Địch",
			"DUONG_BINH_DRAW": "Dưỡng Binh",
			"NGHIA_TU_TRIGGERED": "Nghĩa Tử"
		}
		_animate_showcase_card(str(skill_effect_names.get(act_type, "Kỹ năng")), str(delta.get("description", "Kỹ năng được kích hoạt.")))
	elif act_type in ["DAI_HONG_THUY_HIT", "DAI_HONG_THUY_PASSED", "LIGHTNING_HIT", "LIGHTNING_PASSED", "SUPPLY_SHORTAGE_TRIGGERED", "SUPPLY_SHORTAGE_PASSED", "ACEDIA_TRIGGERED", "ACEDIA_PASSED", "KHIEN_MAY_SUCCESS", "KHIEN_MAY_FAILED", "BAI_COC_BACH_DANG_SAFE", "BAI_COC_BACH_DANG_TRIGGERED"]:
		if act_type in ["DAI_HONG_THUY_HIT", "LIGHTNING_HIT"] and target_seat > 0:
			pending_damage_elements[target_seat] = "WATER"
			pending_major_damage[target_seat] = true
		var judgement_success = act_type in ["DAI_HONG_THUY_HIT", "LIGHTNING_HIT", "SUPPLY_SHORTAGE_TRIGGERED", "ACEDIA_TRIGGERED"]
		if act_type in ["KHIEN_MAY_SUCCESS", "BAI_COC_BACH_DANG_SAFE"]:
			judgement_success = true
		elif act_type in ["KHIEN_MAY_FAILED", "BAI_COC_BACH_DANG_TRIGGERED"]:
			judgement_success = false
		var judgement_name = "Bãi Cọc Bạch Đằng" if act_type.begins_with("BAI_COC") else ("Khiên Mây Bện" if act_type.begins_with("KHIEN") else ("Đại Hồng Thủy" if act_type.begins_with("DAI_HONG_THUY") or act_type.begins_with("LIGHTNING") else ("Cắt Đường Lương" if act_type.begins_with("SUPPLY") else ("Trầm Ảo Sa Bẫy" if act_type.begins_with("ACEDIA") else "Xích Liên Hoàn"))))
		var judge_card = delta.get("judgeCard", delta.get("baiCocJudgeCard", delta.get("revealedCard", {})))
		if judge_card == null or not (judge_card is Dictionary):
			judge_card = {}
		if act_type.begins_with("KHIEN"):
			_play_armor_effect(target_seat, "Khiên Mây Bện", act_type == "KHIEN_MAY_SUCCESS")
			AudioManager.play_voice("Khiên Mây Bện")
			if act_type == "KHIEN_MAY_SUCCESS":
				if target_seat == my_seat:
					dodge_modal.visible = false
					is_waiting_dodge = false
					_set_reaction_hand_focus(false)
			elif act_type == "KHIEN_MAY_FAILED":
				if target_seat == my_seat:
					_show_failed_shield_hint()
					dodge_modal.visible = true
					is_waiting_dodge = true
					reaction_submission_pending = false
		_show_judgement_result(judgement_success, judgement_name, judge_card)

	if delta.has("description") and not str(delta["description"]).is_empty():
		_add_log(str(delta["description"]))

func _get_skill_activations(delta: Dictionary) -> Array[Dictionary]:
	var activations: Array[Dictionary] = []
	var server_activations = delta.get("skillActivations", [])
	if server_activations is Array:
		for raw_activation in server_activations:
			if raw_activation is Dictionary:
				var server_name := str(raw_activation.get("name", "")).strip_edges()
				var server_seat := int(raw_activation.get("seat", 0))
				if not server_name.is_empty() and server_seat > 0:
					activations.append({"name": server_name, "seat": server_seat})
	if not activations.is_empty():
		return activations

	var act_type := str(delta.get("actionType", delta.get("type", delta.get("action", ""))))
	var caster_seat := int(delta.get("casterSeat", delta.get("seat", delta.get("turnSeat", 0))))
	var target_seat := int(delta.get("targetSeat", 0))
	if act_type == "TOGGLE_SKILL" and "bật" in str(delta.get("description", "")).to_lower():
		activations.append({"name": "Chế Nỏ", "seat": caster_seat})
	elif act_type in ["DODGE_SUCCESS", "DODGE_RESPONSE", "dodge_response"] and str(delta.get("defenseSkill", "")) == "Ẩn Tích":
		activations.append({"name": "Ẩn Tích", "seat": caster_seat if caster_seat > 0 else target_seat})
	elif act_type == "USE_SKILL":
		var description := str(delta.get("description", ""))
		if "Hịch Nghĩa" in description:
			activations.append({"name": "Hịch Nghĩa", "seat": caster_seat})
	elif HERO_SKILL_ACTIONS.has(act_type):
		var action_data: Dictionary = HERO_SKILL_ACTIONS[act_type]
		var owner_seat := target_seat if str(action_data.get("owner", "caster")) == "target" else caster_seat
		activations.append({"name": str(action_data.get("name", "")), "seat": owner_seat})
	return activations

func _show_activated_skills(activations: Array[Dictionary], announce: bool = true) -> void:
	for activation in activations:
		var skill_name := str(activation.get("name", "")).strip_edges()
		var owner_seat := int(activation.get("seat", 0))
		if skill_name.is_empty() or owner_seat <= 0 or not generals_data.has(owner_seat):
			continue
		if skill_name == "Thái Bình":
			generals_data[owner_seat]["thai_binh_buff"] = 2
		var is_equipment := skill_name in ["Giáp Đồng Sơn Vi", "Giáp Tây Sơn", "Song Cung Mường Nhạ", "Khiên Mây Bện", "Liêm Đao"]
		_show_hero_skill(owner_seat, skill_name, announce and not is_equipment)

func _show_hero_skill(seat: int, skill_name: String, announce: bool = true) -> void:
	var avatar = generals_data.get(seat, {}).get("avatar_node")
	if is_instance_valid(avatar):
		avatar.show_skill_banner(skill_name.to_upper(), 2.0, announce)

func _show_remote_card_use(delta: Dictionary, action_label: String) -> void:
	var seat = int(delta.get("casterSeat", delta.get("targetSeat", 0)))
	if seat == my_seat and seat > 0:
		return
	var used_card = delta.get("card", {})
	if not (used_card is Dictionary) or used_card.is_empty():
		var fallback_name = str(delta.get("cardName", ""))
		if fallback_name.is_empty():
			fallback_name = _get_friendly_card_name(str(delta.get("cardId", "")))
		used_card = _get_showcase_card_info(fallback_name)
	var card_payload: Dictionary = used_card.duplicate() if used_card is Dictionary else {}
	if card_payload.has("rank"):
		card_payload["rank"] = _normalize_card_rank_value(card_payload.get("rank", 0))
	if not card_payload.has("id") or str(card_payload.get("id", "")).is_empty():
		card_payload["id"] = str(delta.get("cardId", ""))
	if not card_payload.has("name") or str(card_payload.get("name", "")).is_empty():
		card_payload["name"] = str(delta.get("cardName", ""))
	var card_name = _get_card_display_name(card_payload)
	if card_name.is_empty():
		card_name = "Bài"
	var suit = _get_suit_icon(str(card_payload.get("suit", "")))
	var rank = _format_rank(card_payload.get("rank", used_card.get("rank", 0)))
	var actor = generals_data[seat].get("name", "Ghế %d" % seat) if generals_data.has(seat) and seat > 0 else "Một người chơi"

	var tien_thoai_conv = delta.get("tienThoaiConvert", null)
	if tien_thoai_conv == null and used_card is Dictionary and used_card.has("tienThoaiConvert"):
		tien_thoai_conv = used_card.get("tienThoaiConvert", null)
	if tien_thoai_conv == null and generals_data.has(seat) and (generals_data[seat].get("hero_id", -1) == 47 or _hero_has_skill(generals_data[seat], "tien_thoai")):
		var orig = str(delta.get("originalCardName", ""))
		if orig == "Trảm" and card_name == "Đỡ":
			tien_thoai_conv = {"from": "Trảm", "to": "Đỡ"}
		elif orig == "Đỡ" and card_name == "Trảm":
			tien_thoai_conv = {"from": "Đỡ", "to": "Trảm"}

	if tien_thoai_conv is Dictionary:
		var from_c = str(tien_thoai_conv.get("from", "Trảm"))
		var to_c = str(tien_thoai_conv.get("to", "Đỡ"))
		if is_network_mode and {"name": "Tiến Thoái", "seat": seat} not in _get_skill_activations(delta):
			_show_hero_skill(seat, "Tiến Thoái")
		_animate_tien_thoai_morph(seat, from_c, to_c, card_payload)
		return

	var aoe_name = str(delta.get("aoeName", ""))
	var active_card = delta.get("activeCard", {})
	var source = aoe_name
	if source.is_empty() and active_card is Dictionary:
		source = str(active_card.get("cardName", active_card.get("name", "")))
	var banner = "%s dùng [%s %s %s] %s." % [actor, suit, rank, card_name, action_label]
	if source in ["Giặc Tới", "Mưa Tên Liên Châu"]:
		banner = "%s dùng [%s %s %s] %s [%s]." % [actor, suit, rank, card_name, action_label, source]
	_animate_showcase_card(card_name, banner, card_payload, -1.0, seat)
	if AudioManager.has_voice(card_name):
		_play_card_voice(card_name, seat)

func _relayout_hand_cards() -> void:
	if not is_inside_tree() or not is_instance_valid(hand_container) or not hand_container.is_inside_tree():
		return
	var count = hand_container.get_child_count()
	var card_width := 118.0
	var normal_step := card_width - 10.0
	var viewport_size := get_viewport_rect().size
	var left_limit := 18.0
	var right_limit := viewport_size.x - 10.0
	var chat_window := get_node_or_null("ChatPanel/ChatWindow") as Control
	if is_instance_valid(chat_window) and chat_window.is_visible_in_tree():
		left_limit = maxf(left_limit, chat_window.get_global_rect().end.x + 12.0)
	if battle_seat_count == 8:
		var hand_rect: Rect2 = hand_container.get_global_rect()
		for seat in battle_seat_nodes:
			if int(seat) == my_seat:
				continue
			var other_avatar: Control = battle_seat_nodes[seat]
			var other_rect := other_avatar.get_global_rect()
			if other_rect.end.y <= hand_rect.position.y or other_rect.position.y >= hand_rect.end.y:
				continue
			if other_rect.get_center().x < viewport_size.x * 0.5:
				var occupied_right := other_rect.end.x
				for extra in [other_avatar.get_node_or_null("InfoBtn"), other_avatar.get_node_or_null("BottomInfoPanel")]:
					if is_instance_valid(extra) and extra.is_visible_in_tree():
						occupied_right = maxf(occupied_right, extra.get_global_rect().end.x)
				left_limit = maxf(left_limit, occupied_right + 12.0)
	var avatar = generals_data.get(my_seat, {}).get("avatar_node")
	if is_instance_valid(avatar):
		# The hand must stop before the avatar even when no skill button is visible.
		var avatar_rect: Rect2 = avatar.get_global_rect()
		if avatar_rect.size.x > 0.0:
			right_limit = minf(right_limit, avatar_rect.position.x - 10.0)
		var skill_stack = avatar.get_node_or_null("SkillButtonStack")
		if is_instance_valid(skill_stack) and skill_stack.visible:
			right_limit = minf(right_limit, skill_stack.get_global_rect().position.x - 10.0)

	var parent_control := hand_container.get_parent() as Control
	if not is_instance_valid(parent_control):
		return
	var parent_inverse: Transform2D = parent_control.get_global_transform().affine_inverse()
	var left_local: float = float((parent_inverse * Vector2(left_limit, 0.0)).x)
	var right_local: float = float((parent_inverse * Vector2(right_limit, 0.0)).x)
	var available_width: float = maxf(card_width, right_local - left_local)
	hand_container.position.x = left_local
	hand_container.size.x = available_width
	var card_desc_bar := get_node_or_null("TableTop/CardDescBar") as Control
	if is_instance_valid(card_desc_bar):
		card_desc_bar.custom_minimum_size.x = available_width
		card_desc_bar.offset_left = left_local
		card_desc_bar.offset_right = right_local
		card_desc_bar.offset_top = hand_container.offset_top - 40.0
		card_desc_bar.offset_bottom = hand_container.offset_top - 2.0
	if count == 0:
		return

	var step := normal_step
	if count > 1:
		step = minf(normal_step, (available_width - card_width) / float(count - 1))

	var selected_index := -1
	for index in range(count):
		var card = hand_container.get_child(index)
		card.z_index = index
		if card.has_method("set_selected") and bool(card.get("is_selected")):
			selected_index = index

	var selected_step := step
	if selected_index >= 0 and selected_index < count - 1:
		# Leave the rank and suit of each neighbouring card exposed.
		selected_step = clampf(available_width - card_width - (count - 2) * minf(36.0, step), step, card_width)
		if count > 2:
			step = minf(normal_step, (available_width - card_width - selected_step) / float(count - 2))

	var x := 0.0
	for index in range(count):
		var card = hand_container.get_child(index)
		var target_x: float = x
		if not card.has_meta("is_animating_discard"):
			# _process() recalculates the hand layout every frame. Reuse the
			# existing tween while its destination is unchanged; recreating it
			# every frame made mobile devices continuously allocate and kill tweens.
			var previous_target := float(card.get_meta("layout_target_x", INF))
			if abs(previous_target - target_x) > 0.5:
				if card.has_meta("layout_tween"):
					var prev_tween = card.get_meta("layout_tween")
					if prev_tween and (prev_tween is Tween) and prev_tween.is_valid():
						prev_tween.kill()
				if abs(card.position.x - target_x) > 1.5:
					var t = card.create_tween()
					t.tween_property(card, "position:x", target_x, 0.16).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
					card.set_meta("layout_tween", t)
				else:
					card.position.x = target_x
				card.set_meta("layout_target_x", target_x)
		x += selected_step if index == selected_index else step

func _update_distance_labels() -> void:
	if not generals_data.has(my_seat):
		return
	var aiming := is_instance_valid(selected_card_ui) and _in_drag_play_phase() and card_play_btn.is_visible_in_tree() and not is_selecting_lien_chau_target
	var card_name: String = selected_card_ui.card_name if aiming else ""
	var borrowing := card_name == BORROW_SWORD and drop_mode == DropMode.MULTIPLE
	var compact_aim := battle_seat_count == 8 and aiming and (borrowing or drop_mode == DropMode.SLASH or (drop_mode == DropMode.TARGET and card_name in CARD_REMOVAL_SCROLLS))
	var from_seat := borrow_sword_owner_seat if borrowing and borrow_sword_owner_seat > 0 else my_seat
	for seat in generals_data:
		var g = generals_data[seat]
		var avatar = g.get("avatar_node")
		if avatar and is_instance_valid(avatar) and avatar.has_method("set_distance_label"):
			var distance := _calculate_distance(from_seat, int(seat)) if int(seat) != from_seat and g.get("is_alive", false) else -1
			var cue := ""
			if borrowing and seat == borrow_sword_owner_seat:
				cue = "Chủ vũ khí"
			elif borrowing and distance > 0 and distance < 999:
				if borrow_sword_owner_seat > 0:
					cue = _sword_victim_issue(borrow_sword_owner_seat, seat).get_slice(" · ", 0)
					if cue.is_empty():
						cue = "Đã chọn" if seat == borrow_sword_target_seat else "Trong tầm"
				else:
					cue = "Có vũ khí" if _sword_owner_issue(seat).is_empty() else "Tay không"
			elif drop_mode == DropMode.TARGET and card_name in CARD_REMOVAL_SCROLLS and distance > 0 and distance < 999:
				cue = _removal_target_issue(card_name, seat).get_slice(" · ", 0)
				if cue.is_empty():
					cue = "Đã chọn" if seat == selected_target_seat else "Có thể chọn"
				elif cue == "Hết bài trong vùng chơi":
					cue = "Hết bài"
			elif aiming and drop_mode == DropMode.SLASH and distance > 0 and distance < 999:
				cue = _slash_target_issue(card_name, seat, distance)
				if cue.is_empty():
					if _is_da_trach_slash_blocked(seat):
						cue = "Dạ Trạch"
					else:
						cue = "Đã chọn" if seat == selected_target_seat else "Trong tầm"
				elif cue.begins_with("Ngoài tầm"):
					cue = "Ngoài tầm"
			if compact_aim and seat == borrow_sword_target_seat and borrowing:
				cue = "Đích Trảm"
			elif compact_aim and seat == drag_hover_seat and cue in ["Trong tầm", "Có vũ khí", "Có thể chọn"]:
				cue = "Đang ngắm"
			avatar.set_distance_label(distance, cue, compact_aim)

func _slash_target_issue(card_name: String, seat: int, distance := -1) -> String:
	var target: Dictionary = generals_data.get(seat, {})
	if seat == my_seat:
		return "Chọn một tướng khác"
	if not target.get("is_alive", false) or int(target.get("hp", 0)) <= 0:
		return "Mục tiêu đã gục"
	var caster: Dictionary = generals_data[my_seat]
	if distance < 0:
		distance = _calculate_distance(my_seat, seat)
	var reach := _get_attack_range(my_seat)
	if distance <= reach or (_hero_has_skill(caster, "te_giang") and not _has_equipped_horse(target)):
		return ""
	var water := "Thủy" in card_name or "Lôi" in card_name or (card_name == "Đỡ" and _hero_has_skill(caster, "coc_ngam"))
	if water and caster.get("equipped_off_horse", "") == "Thuyền Bạch Đằng":
		return ""
	return "Ngoài tầm · cự ly %d, tầm đánh %d" % [distance, reach]

func _ensure_card_fx_layer() -> void:
	if card_fx_layer and is_instance_valid(card_fx_layer):
		return
	card_fx_layer = Control.new()
	card_fx_layer.name = "CardFxLayer"
	card_fx_layer.set_anchors_preset(PRESET_FULL_RECT)
	card_fx_layer.mouse_filter = MOUSE_FILTER_IGNORE
	card_fx_layer.z_index = 170
	add_child(card_fx_layer)

func _get_seat_ray_anchor(seat: int) -> Vector2:
	if not generals_data.has(seat):
		return Vector2.ZERO
	var avatar = generals_data[seat].get("avatar_node")
	if avatar and is_instance_valid(avatar):
		return avatar.get_global_rect().get_center()
	return Vector2.ZERO

func _get_ray_color(card_name: String) -> Color:
	var normalized = card_name.to_lower()
	if "đỡ" in normalized or "do" == normalized:
		return Color(0.26, 0.88, 1.0, 1.0)
	if card_name in ["Giặc Tới", "Mưa Tên Liên Châu"]:
		return Color(1.0, 0.72, 0.20, 1.0)
	if "trảm" in normalized or "tram" in normalized:
		return Color(1.0, 0.30, 0.18, 1.0)
	return Color(0.94, 0.78, 0.28, 1.0)

func _play_card_target_ray(start_global: Vector2, end_global: Vector2, color: Color, delay: float = 0.0) -> void:
	if start_global == Vector2.ZERO or end_global == Vector2.ZERO:
		return
	_ensure_card_fx_layer()
	var to_local = card_fx_layer.get_global_transform().affine_inverse()
	var start = to_local * start_global
	var finish = to_local * end_global
	var distance = start.distance_to(finish)
	if distance < 12.0:
		return
	if AudioManager.reduced_motion:
		var line := Line2D.new()
		line.width = 3
		line.default_color = color
		line.points = PackedVector2Array([start, finish])
		line.visible = false
		card_fx_layer.add_child(line)
		var cue := line.create_tween()
		cue.tween_interval(delay)
		cue.tween_callback(line.show)
		cue.tween_interval(0.22)
		cue.tween_callback(line.queue_free)
		return
	var travel_time = clampf(distance / 3200.0, 0.16, 0.28)

	var glow = Line2D.new()
	glow.width = 14.0
	glow.default_color = Color(color.r, color.g, color.b, 0.20)
	glow.begin_cap_mode = Line2D.LINE_CAP_ROUND
	glow.end_cap_mode = Line2D.LINE_CAP_ROUND
	glow.antialiased = true
	glow.points = PackedVector2Array([start, start])
	card_fx_layer.add_child(glow)

	var core = Line2D.new()
	core.width = 4.0
	core.default_color = color
	core.begin_cap_mode = Line2D.LINE_CAP_ROUND
	core.end_cap_mode = Line2D.LINE_CAP_ROUND
	core.antialiased = true
	core.points = PackedVector2Array([start, start])
	card_fx_layer.add_child(core)

	var bolt = Polygon2D.new()
	bolt.polygon = PackedVector2Array([Vector2(-10, 0), Vector2(0, -7), Vector2(12, 0), Vector2(0, 7)])
	bolt.color = Color(1.0, 0.96, 0.72, 1.0)
	bolt.position = start
	card_fx_layer.add_child(bolt)

	var impact = Polygon2D.new()
	impact.polygon = PackedVector2Array([Vector2(-18, 0), Vector2(0, -18), Vector2(18, 0), Vector2(0, 18)])
	impact.color = color
	impact.position = finish
	impact.scale = Vector2(0.18, 0.18)
	impact.modulate.a = 0.0
	card_fx_layer.add_child(impact)

	var flight = create_tween()
	if delay > 0.0:
		flight.tween_interval(delay)
	flight.tween_method(func(progress: float):
		var point = start.lerp(finish, progress)
		glow.points = PackedVector2Array([start, point])
		core.points = PackedVector2Array([start, point])
		bolt.position = point
	, 0.0, 1.0, travel_time).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	flight.tween_property(bolt, "modulate:a", 0.0, 0.08)

	var hit = create_tween()
	if delay + travel_time > 0.0:
		hit.tween_interval(delay + travel_time)
	hit.set_parallel(true)
	hit.tween_property(impact, "modulate:a", 0.95, 0.05)
	hit.tween_property(impact, "scale", Vector2.ONE, 0.12).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	hit.chain().tween_property(impact, "modulate:a", 0.0, 0.18)

	var cleanup = create_tween()
	cleanup.tween_interval(delay + travel_time + 0.42)
	cleanup.tween_callback(glow.queue_free)
	cleanup.tween_callback(core.queue_free)
	cleanup.tween_callback(bolt.queue_free)
	cleanup.tween_callback(impact.queue_free)

func _play_smart_card_rays(card_name: String, caster_seat: int, target_seats: Array, source_card: Control = null) -> void:
	var source = source_card.get_global_rect().get_center() if source_card and is_instance_valid(source_card) else _get_seat_ray_anchor(caster_seat)
	if source == Vector2.ZERO:
		return
	var ray_color = _get_ray_color(card_name)
	var ray_index = 0
	for raw_seat in target_seats:
		var target_seat = int(raw_seat)
		if target_seat <= 0 or target_seat == caster_seat or not generals_data.has(target_seat):
			continue
		if not generals_data[target_seat].get("is_alive", false):
			continue
		_play_card_target_ray(source, _get_seat_ray_anchor(target_seat), ray_color, ray_index * 0.07)
		ray_index += 1
	if ("trảm" in card_name.to_lower() or "tram" in card_name.to_lower()) and ray_index > 0:
		last_slash_card_ray_origin = source
		last_slash_card_ray_time = Time.get_ticks_msec()

func _get_aoe_ray_targets(caster_seat: int) -> Array:
	var targets: Array = []
	for seat in range(1, battle_seat_count + 1):
		if seat != caster_seat and generals_data.has(seat) and generals_data[seat].get("is_alive", false):
			targets.append(seat)
	return targets

func _play_dodge_response_ray(card_node: Control = null, responder_seat: int = 0) -> void:
	var source = card_node.get_global_rect().get_center() if card_node and is_instance_valid(card_node) else _get_seat_ray_anchor(responder_seat)
	var destination = last_slash_card_ray_origin
	if Time.get_ticks_msec() - last_slash_card_ray_time > 45000 or destination == Vector2.ZERO:
		destination = _get_seat_ray_anchor(dodge_attacker_seat)
	_play_card_target_ray(source, destination, _get_ray_color("Đỡ"))

func _card_back_fx(start: Vector2, target: Vector2, delay: float = 0.0) -> void:
	_ensure_card_fx_layer()
	var card = TextureRect.new()
	card.texture = load("res://assets/ui/card_back_bg.png")
	card.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	card.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	card.size = Vector2(54, 78)
	card.pivot_offset = card.size * 0.5
	card.position = start - card.size * 0.5
	card.mouse_filter = MOUSE_FILTER_IGNORE
	card.modulate = Color(1.0, 1.0, 1.0, 0.92)
	card_fx_layer.add_child(card)
	var tw = create_tween()
	if delay > 0.0:
		tw.tween_interval(delay)
	var flight := tw.tween_property(card, "position", target - card.size * 0.5, 0.36).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(card, "scale", Vector2(0.58, 0.58), 0.36)
	tw.parallel().tween_property(card, "modulate:a", 0.0, 0.16).set_delay(0.22)
	tw.tween_callback(card.queue_free)

func _animate_draw_to_seat(seat: int, count: int = 1) -> void:
	if not deck_hud or not is_instance_valid(deck_hud):
		return
	var start = deck_hud.get_global_rect().get_center()
	var target = Vector2.ZERO
	if seat == my_seat and is_instance_valid(hand_container):
		var hand_rect := hand_container.get_global_rect()
		target = Vector2(hand_rect.position.x + hand_rect.size.x * 0.78, hand_rect.position.y + hand_rect.size.y * 0.55)
	elif seat != my_seat and generals_data.has(seat):
		var avatar = generals_data[seat].get("avatar_node")
		if avatar and is_instance_valid(avatar):
			target = avatar.get_global_rect().get_center()
	if target == Vector2.ZERO:
		return
	for idx in range(max(1, count)):
		_card_back_fx(start, target, idx * 0.07)

func _discard_pile_center() -> Vector2:
	var pile := get_node_or_null("TableTop/DiscardPile") as Label
	if not pile:
		pile = Label.new()
		pile.name = "DiscardPile"
		pile.text = "BÀI BỎ"
		pile.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pile.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		pile.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		pile.add_theme_font_size_override("font_size", 13)
		pile.add_theme_color_override("font_color", Color("#eadabd"))
		var plaque := StyleBoxFlat.new()
		plaque.bg_color = Color("#242526e5")
		plaque.border_color = Color("#927a56")
		plaque.set_border_width_all(1)
		plaque.set_corner_radius_all(4)
		pile.add_theme_stylebox_override("normal", plaque)
		$TableTop.add_child(pile)
		pile.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
		pile.offset_left = 132
		pile.offset_right = 204
		pile.offset_top = 12
		pile.offset_bottom = 40
	return pile.get_global_rect().get_center()

func _animate_discard_to_history(card_node: Control) -> void:
	if not is_instance_valid(card_node):
		return
	var start = card_node.get_global_rect().get_center()
	_card_back_fx(start, _discard_pile_center())

func _animate_discard_from_seat(seat: int, count: int = 1) -> void:
	if not history_button or not is_instance_valid(history_button):
		return
	var start = Vector2.ZERO
	if seat == my_seat:
		start = hand_container.get_global_rect().get_center()
	elif generals_data.has(seat):
		var avatar = generals_data[seat].get("avatar_node")
		if avatar and is_instance_valid(avatar):
			start = avatar.get_global_rect().get_center()
	if start == Vector2.ZERO:
		return
	var target = _discard_pile_center()
	for idx in range(max(1, count)):
		_card_back_fx(start + Vector2(float(idx * 8), float(idx * -4)), target, idx * 0.05)

func _discard_player_card(card_node: Control) -> void:
	if not card_node or not is_instance_valid(card_node):
		return
	_animate_discard_to_history(card_node)
	hand_container.remove_child(card_node)
	card_node.queue_free()
	var g = generals_data[my_seat]
	g["hand_count"] = max(0, g["hand_count"] - 1)
	g["avatar_node"].update_hand_count(g["hand_count"])
	_relayout_hand_cards()

func _phase_clock_label(phase: String, state: Dictionary) -> String:
	match phase:
		"PLAY": return "Ra bài"
		"DISCARD", "AWAIT_DA_TRACH_DISCARD", "AWAIT_THU_PHAP_DISCARD", "AWAIT_HICH_CASTER_DISCARD", "AWAIT_HICH_TARGET_DISCARD": return "Bỏ bài"
		"AWAIT_SLASH_DEFENSE", "AWAIT_OAI_NHUOC": return "Đỡ"
		"AWAIT_NEAR_DEATH": return "Cứu"
		"AWAIT_AOE":
			var active = state.get("activeCard", {})
			var required = str(active.get("reqType", "")) if active is Dictionary else ""
			if required.is_empty():
				required = str(state.get("waitingReactionType", ""))
			return "Đỡ" if required == "DODGE" else "Trảm"
		"AWAIT_DUEL": return "Trảm"
		"AWAIT_NULLIFY": return "Phá mưu"
		"AWAIT_HARVEST", "AWAIT_TARGET_CARD", "AWAIT_THANG_MOC": return "Chọn bài"
		"AWAIT_JUDGEMENT": return "Phán xét"
		_: return "Phản hồi"

func _set_action_clock(seat: int, seconds: int, action: String) -> void:
	for s in generals_data:
		var avatar = generals_data[s].get("avatar_node")
		if is_instance_valid(avatar):
			var active: bool = s == seat and generals_data[s].get("is_alive", false)
			avatar.set_turn_active(active)
			if active:
				avatar.update_turn_timer(seconds, action)

func _restore_turn_timer_to_attacker(attacker_seat: int, _victim_seat: int = 0) -> void:
	current_waiting_seat = 0
	current_waiting_timer = 0.0
	_set_action_clock(attacker_seat, 40, "Ra bài")
	if card_pick_modal and card_pick_modal.visible:
		return
	if attacker_seat == my_seat:
		is_player_turn = true
		current_turn_timer = 40.0
		turn_indicator.text = "⏳ LƯỢT CỦA BẠN (40s)"
		desc_text.text = "💡 Lượt của bạn: Hãy chọn bài trên tay và mục tiêu để tấn công!"
	else:
		remote_turn_timer = 40.0
		var atk_name = generals_data[attacker_seat]["name"] if generals_data.has(attacker_seat) else "Ghế %d" % attacker_seat
		turn_indicator.text = "⏳ LƯỢT %s (GHẾ %d) - 40s..." % [atk_name, attacker_seat]
		desc_text.text = ""

func _restore_truong_dao_slash_allowance(attacker_seat: int) -> void:
	if is_network_mode or attacker_seat != my_seat or slashes_used_this_turn <= 0:
		return
	var attacker = generals_data.get(attacker_seat, {})
	if not _has_equipped_weapon_name(attacker, "Trường Đao Nam Sơn"):
		return
	slashes_used_this_turn -= 1
	_add_log("🗡️ [Trường Đao Nam Sơn] Trảm vừa bị Đỡ, lượt Trảm của bạn được hoàn lại.")

func _handle_slash_attack(attacker_seat: int, target_seat: int, damage_amount: int = 1, damage_element: String = "NORMAL", slash_card_suit: String = "") -> void:
	var tgt = generals_data[target_seat]
	var atk = generals_data.get(attacker_seat, {})
	if not is_network_mode and attacker_seat == current_turn_seat and generals_data.has(attacker_seat):
		generals_data[attacker_seat]["used_slash_in_own_turn"] = true

	# Kiểm tra Dạ Trạch (Triệu Quang Phục không có bài trên tay miễn nhiễm với đòn Trảm)
	if _is_da_trach_slash_blocked(target_seat):
		if not is_network_mode:
			_show_hero_skill(target_seat, "Dạ Trạch")
		_add_log("🌙 [DẠ TRẠCH] %s không có bài trên tay nên miễn nhiễm với đòn Trảm!" % tgt["name"])
		if not is_network_mode:
			_restore_turn_timer_to_attacker(attacker_seat, target_seat)
		return

	atk["last_slash_suit"] = slash_card_suit
	if not is_network_mode:
		await _trigger_local_uu_thiep_if_applicable(attacker_seat, target_seat)
	var has_thuan_thien = _has_equipped_weapon_name(atk, "Kiếm Thuận Thiên")

	# Trong chế độ cục bộ (Local): Đếm 40s trên đầu người bị trảm, tạm tắt trên đầu người đánh
	if not is_network_mode:
		current_waiting_seat = target_seat
		current_waiting_timer = 40.0
		_set_action_clock(target_seat, 40, "Đỡ")
		if attacker_seat == my_seat:
			turn_indicator.text = "🛡️ ĐANG CHỜ %s ĐỠ ĐÒN (40s)..." % tgt["name"]
			desc_text.text = "🛡️ Đang chờ %s quyết định Đỡ hay Chịu đòn..." % tgt["name"]

	# 1. Kiểm tra Giáp Đồng Sơn Vi (chỉ chặn Trảm Thường, bị Kiếm Thuận Thiên xuyên qua)
	if not has_thuan_thien and damage_element == "NORMAL" and "Giáp Đồng" in tgt.get("equipped_armor", ""):
		_play_armor_effect(target_seat, "Giáp Đồng Sơn Vi")
		AudioManager.play_voice("Giáp Đồng Sơn Vi")
		_add_log("🛡️ [Giáp Đồng Sơn Vi] của %s đã vô hiệu hóa hoàn toàn đòn Trảm Thường!" % tgt["name"])
		if not is_network_mode:
			_restore_turn_timer_to_attacker(attacker_seat, target_seat)
		return
	if not has_thuan_thien and _get_card_color(slash_card_suit) in ["BLACK", "YELLOW"] and "Giáp Tây Sơn" in tgt.get("equipped_armor", ""):
		_play_armor_effect(target_seat, "Giáp Tây Sơn")
		_add_log("🛡️ [Giáp Tây Sơn] của %s đã vô hiệu hóa Trảm bài Đen hoặc bài Vàng!" % tgt["name"])
		if not is_network_mode:
			_restore_turn_timer_to_attacker(attacker_seat, target_seat)
		return

	# 2. Đòn Trảm không thể Đỡ:
	# - Bùi Bị (Hero 98 - Dũng Hãn): Nếu Máu mục tiêu > Máu người Trảm thì không thể Đỡ
	# - Phạm Tu (Hero 13 - Trấn Nam): Trảm thường Đen hoặc Vàng thì mục tiêu không thể Đỡ
	var cannot_be_dodged = false
	if atk.get("hero_id", -1) == 98 and tgt.get("hp", 0) > atk.get("hp", 0):
		cannot_be_dodged = true
		_add_log("⚔️ Kỹ năng [Dũng Hãn] của %s: Đòn Trảm không thể bị Đỡ!" % atk["name"])
	elif _hero_has_skill(atk, "tran_nam") and damage_element == "NORMAL" and _get_card_color(slash_card_suit) in ["BLACK", "YELLOW"]:
		cannot_be_dodged = true
		_add_log("⚔️ Kỹ năng [Trấn Nam] của %s: Trảm thường Đen/Vàng không thể bị Đỡ!" % atk["name"])

	if cannot_be_dodged:
		_animate_showcase_card("Không Thể Đỡ", "Đòn Trảm không thể bị hóa giải!")
		_apply_damage_to_general(target_seat, damage_amount, attacker_seat, damage_element)
		if not is_network_mode:
			_trigger_local_than_chinh_if_applicable(attacker_seat)
			_restore_turn_timer_to_attacker(attacker_seat, target_seat)
		return

	# 3. Mục tiêu là NGƯỜI CHƠI THẬT: Luôn mở DodgeModal để người chơi tự quyết định
	# (Tự bấm Lật Khiên Mây Bện nếu có, tự chọn lá Đỡ trên tay, hoặc tự bấm Chịu Đòn)
	if target_seat == my_seat or tgt.get("isPlayer", false):
		_prompt_dodge_reaction(attacker_seat, damage_amount, damage_element)
		return

	# Trong chế độ Server (Network Mode), Server là nguồn chân lý duy nhất tính toán cho các ghế khác và AI
	if is_network_mode:
		return

	# 4. Mục tiêu là BOT AI:
	# 4.1. AI phán xét Khiên Mây Bện nếu có trang bị
	if not has_thuan_thien and "Khiên Mây" in tgt.get("equipped_armor", ""):
		var judge_card = _draw_card_from_pile()
		var is_red = (judge_card.get("suit", "") in ["Heart", "Diamond"])
		var suit_sym = _get_suit_icon(judge_card.get("suit", ""))
		var rank_str = _format_rank(judge_card.get("rank", 0))
		if is_red:
			_animate_showcase_card("Khiên Mây Bện", "%s lật [%s %s] (ĐỎ) -> Đỡ thành công!" % [tgt["name"], suit_sym, rank_str], judge_card)
			_play_armor_effect(target_seat, "Khiên Mây Bện", true)
			AudioManager.play_voice("Khiên Mây Bện")
			_show_judgement_result(true, "Khiên Mây Bện", judge_card)
			_add_log("🛡️ [Khiên Mây Bện] của %s lật [%s %s] (ĐỎ) -> Tự động Đỡ thành công!" % [tgt["name"], suit_sym, rank_str])
			AudioManager.play_parry()
			_restore_truong_dao_slash_allowance(attacker_seat)
			await _resolve_local_song_cung_if_applicable(attacker_seat, target_seat, damage_amount, damage_element)
			_restore_turn_timer_to_attacker(attacker_seat, target_seat)
			await get_tree().create_timer(1.5).timeout
			return
		else:
			_animate_showcase_card("Khiên Mây Bện", "%s lật [%s %s] (VÀNG/ĐEN) -> Phán xét thất bại!" % [tgt["name"], suit_sym, rank_str], judge_card)
			_play_armor_effect(target_seat, "Khiên Mây Bện", false)
			AudioManager.play_voice("Khiên Mây Bện")
			_show_judgement_result(false, "Khiên Mây Bện", judge_card)
			_add_log("🛡️ [Khiên Mây Bện] của %s lật [%s %s] (ĐEN) -> Phán xét thất bại!" % [tgt["name"], suit_sym, rank_str])

	# 4.2. AI tìm lá Đỡ trên tay
	await get_tree().create_timer(1.5).timeout
	var dodge_idx = -1
	for idx in range(tgt["hand_cards"].size()):
		var c = tgt["hand_cards"][idx]
		if c.get("name", "") == "Đỡ":
			# Súng Thần Công Hồ Triều chỉ cho phép lá Đỡ từ 5 trở lên.
			var has_sung = _has_equipped_weapon_name(atk, "Súng Thần Công Hồ Triều")
			if has_sung and int(c.get("rank", 0)) < 5:
				continue
			# Thổ Binh: Cự ly <= 2 không được dùng Đỡ từ 1..5
			if (_hero_has_skill(atk, "tho_binh") or atk.get("hero_id", -1) == 44) and _calculate_distance(attacker_seat, target_seat) <= 2:
				var c_rank = int(c.get("rank", 0))
				if c_rank >= 1 and c_rank <= 5:
					continue
			dodge_idx = idx
			break

	if dodge_idx < 0 and (tgt.get("hero_id", -1) == 47 or _hero_has_skill(tgt, "tien_thoai")):
		for idx in range(tgt["hand_cards"].size()):
			var c = tgt["hand_cards"][idx]
			if "Trảm" in c.get("name", ""):
				var has_sung = _has_equipped_weapon_name(atk, "Súng Thần Công Hồ Triều")
				if has_sung and int(c.get("rank", 0)) < 5:
					continue
				if (_hero_has_skill(atk, "tho_binh") or atk.get("hero_id", -1) == 44) and _calculate_distance(attacker_seat, target_seat) <= 2:
					var c_rank = int(c.get("rank", 0))
					if c_rank >= 1 and c_rank <= 5:
						continue
				dodge_idx = idx
				break

	if dodge_idx >= 0:
		var used_dodge = tgt["hand_cards"][dodge_idx]
		tgt["hand_cards"].remove_at(dodge_idx)
		tgt["hand_count"] = tgt["hand_cards"].size()
		tgt["avatar_node"].update_hand_count(tgt["hand_count"])
		var suit_sym = _get_suit_icon(used_dodge.get("suit", ""))
		var rank_str = _format_rank(used_dodge.get("rank", 0))
		var is_tien_thoai_ai_dodge = (tgt.get("hero_id", -1) == 47 or _hero_has_skill(tgt, "tien_thoai")) and ("Trảm" in used_dodge.get("name", ""))
		if is_tien_thoai_ai_dodge:
			_animate_tien_thoai_morph(target_seat, "Trảm", "Đỡ", used_dodge)
			_add_log("⚡ [TIẾN THOÁI] %s đã dùng lá [%s %s Trảm] như [Đỡ] hóa giải đòn Trảm thành công!" % [tgt["name"], suit_sym, rank_str])
		else:
			_animate_showcase_card("Đỡ", "%s dùng [%s %s Đỡ] hóa giải đòn tấn công!" % [tgt["name"], suit_sym, rank_str], used_dodge)
			_add_log("🛡️ %s đã dùng lá [%s %s Đỡ] hóa giải đòn Trảm thành công!" % [tgt["name"], suit_sym, rank_str])
			AudioManager.play_voice("Đỡ")
			AudioManager.play_parry()
		_play_dodge_response_ray(null, target_seat)

		_restore_truong_dao_slash_allowance(attacker_seat)
		await _resolve_local_song_cung_if_applicable(attacker_seat, target_seat, damage_amount, damage_element)
		_restore_turn_timer_to_attacker(attacker_seat, target_seat)
	else:
		_apply_damage_to_general(target_seat, damage_amount, attacker_seat, damage_element)
		if not is_network_mode:
			_trigger_local_than_chinh_if_applicable(attacker_seat)
		_restore_turn_timer_to_attacker(attacker_seat, target_seat)

func _get_effect_damage(card_data: Dictionary, fallback: int = 1) -> int:
	var damage = max(fallback, int(card_data.get("damage", fallback)))
	if bool(card_data.get("isWineBuff", false)):
		damage = max(damage, fallback + 1)
	return damage

func _format_damage_pass_text(damage_amount: int, action_label: String = "CHỊU ĐÒN") -> String:
	return "💥 %s (-%d MÁU)" % [action_label, max(1, damage_amount)]

func _prompt_dodge_reaction(attacker_seat: int, damage_amount: int = 1, damage_element: String = "NORMAL", slash_suit_override: String = "", seconds: int = 40) -> void:
	if ai_fast_forward_active or not generals_data.has(my_seat) or not bool(generals_data[my_seat].get("is_alive", true)):
		_on_dodge_passed()
		return
	var atk = generals_data[attacker_seat]
	if slash_suit_override != "":
		atk["last_slash_suit"] = slash_suit_override
	dodge_attacker_seat = attacker_seat
	incoming_slash_damage = max(1, damage_amount)
	incoming_slash_element = damage_element
	dodge_time_left = seconds
	current_waiting_seat = my_seat
	current_waiting_timer = seconds
	is_waiting_dodge = true
	selected_dodge_card_ui = null

	_set_action_clock(my_seat, seconds, "Đỡ")

	# Hủy chọn bài đang chọn ở lượt trước nếu có
	if selected_card_ui and is_instance_valid(selected_card_ui):
		if selected_card_ui.has_method("set_selected"):
			selected_card_ui.set_selected(false)
		selected_card_ui = null

	if dodge_title_lbl and is_instance_valid(dodge_title_lbl):
		dodge_title_lbl.text = "%s ra Trảm → %s" % [atk["name"], generals_data[my_seat].get("name", "Bạn")]

	var slash_suit = atk.get("last_slash_suit", "")
	var defender_name = generals_data[my_seat].get("name", "Bạn") if generals_data.has(my_seat) else "Bạn"
	var has_sung = _has_equipped_weapon_name(atk, "Súng Thần Công Hồ Triều")
	var is_tho_binh = false
	if is_network_mode:
		var last_state_dict = NetworkClient.last_state if NetworkClient else {}
		var active_c = last_state_dict.get("activeCard", {}) if last_state_dict is Dictionary else {}
		if active_c is Dictionary and bool(active_c.get("thoBinhActive", false)):
			is_tho_binh = true
	if not is_tho_binh and (_hero_has_skill(atk, "tho_binh") or atk.get("hero_id", -1) == 44):
		if _calculate_distance(attacker_seat, my_seat) <= 2:
			is_tho_binh = true

	if is_tho_binh:
		_add_log("⚠️ [THỔ BINH] %s tung chiêu Trảm lên %s (Cự ly ≤ 2): Mục tiêu không thể dùng lá Đỡ từ 1 đến 5!" % [atk["name"], defender_name])

	dodge_timer_lbl.text = "⏳ Còn lại: %ds" % seconds
	current_reaction_pass_text = _format_damage_pass_text(incoming_slash_damage)
	current_reaction_confirm_prefix = "🛡️ DÙNG"
	current_reaction_required_type = "Đỡ"
	current_reaction_allow_dodge_as_slash = false
	dodge_pass_btn.text = current_reaction_pass_text
	dodge_pass_btn.visible = true
	dodge_pass_btn.disabled = false

	# Kiểm tra Khiên Mây Bện của Người chơi
	var p_gen = generals_data.get(my_seat, {})
	var has_khien_may = "Khiên Mây" in str(p_gen.get("equipped_armor", ""))
	var atk_has_thuan_thien = _has_equipped_weapon_name(atk, "Kiếm Thuận Thiên")

	var failed_km = false
	var ignore_armor = false
	if is_network_mode:
		var last_state_dict = NetworkClient.last_state if NetworkClient else {}
		var active_c = last_state_dict.get("activeCard", {}) if last_state_dict is Dictionary else {}
		if active_c is Dictionary:
			var failed_seats = active_c.get("khienMayFailedSeats", [])
			if failed_seats is Array and my_seat in failed_seats:
				failed_km = true
			if bool(active_c.get("ignoreArmor", false)):
				ignore_armor = true

	var can_use_shield := has_khien_may and not atk_has_thuan_thien and not ignore_armor and not failed_km
	if dodge_khien_may_btn:
		dodge_khien_may_btn.visible = can_use_shield
		dodge_khien_may_btn.disabled = not can_use_shield
		dodge_khien_may_btn.text = "LẬT KHIÊN MÂY"

	is_current_reaction_slash = true
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false
	_build_dodge_card_selector_buttons([])

	if _hero_has_skill(generals_data.get(my_seat, {}), "tran_thu"):
		_refresh_tran_thu_equipped_previews()
	else:
		_clear_tran_thu_equipped_previews()
	var valid_cards = _get_valid_dodge_cards(attacker_seat, true)
	_set_reaction_hand_focus(true, "Đỡ", attacker_seat, false, true)
	_select_dodge_card(null)
	var hints := PackedStringArray()
	if failed_km:
		hints.append("Khiên Mây vừa lật bài đen.")
	if is_tho_binh:
		hints.append("Thổ Binh chỉ cho dùng Đỡ từ 6 điểm.")
	elif has_sung:
		hints.append("Súng Thần Công chỉ cho dùng Đỡ từ 5 điểm.")
	hints.append("Chọn lá Đỡ sáng trên tay." if not valid_cards.is_empty() else "Không có lá Đỡ hợp lệ.")
	if can_use_shield:
		hints.append("Lật Khiên Mây được bài đỏ sẽ đỡ đòn.")
	dodge_desc_lbl.text = " ".join(hints)
	desc_text.text = dodge_desc_lbl.text

	_show_dodge_panel(true)

func _show_dodge_panel(direct_slash: bool = false) -> void:
	_prioritise_hand_prompt(dodge_modal)
	dodge_selected_lbl.visible = not direct_slash
	dodge_timer_lbl.visible = not direct_slash
	dodge_modal.show()

func _prioritise_hand_prompt(prompt: Control) -> void:
	if general_info_modal.visible:
		general_info_modal.hide()
	if not prompt.visible:
		var profile := get_node_or_null("BattlePlayerProfileOverlay")
		if profile:
			remove_child(profile)
			profile.queue_free()
		_hide_history_popup()
		_on_hand_card_hold_inspect(null, false)
		AudioManager.play_reaction_cue()

func _is_card_valid_for_dodge(card_ui: Control, attacker_seat: int, is_slash_attack: bool = true) -> bool:
	if not card_ui or not is_instance_valid(card_ui):
		return false
	var info = _get_card_info_from_ui(card_ui)
	var c_name = info.get("name", "")
	var suit = info.get("suit", "")
	var rank = _normalize_card_rank_value(info.get("rank", 0))

	var my_gen = generals_data.get(my_seat, {})
	var atk_gen = generals_data.get(attacker_seat, {}) if attacker_seat > 0 else {}

	# Các điều kiện hạn chế né đòn này CHỈ áp dụng cho đòn TRẢM trực tiếp, không áp dụng cho cẩm nang Mưa Tên Liên Châu:
	if is_slash_attack and attacker_seat > 0 and atk_gen is Dictionary and not atk_gen.is_empty():
		# 1. Súng Thần Công Hồ Triều: Mục tiêu không được dùng Đỡ nhỏ hơn 5
		if _has_equipped_weapon_name(atk_gen, "Súng Thần Công Hồ Triều"):
			if rank < 5:
				return false

		# 2. Hero 72: Trần Duệ Tông ("Trực Chiến"): Đỡ phải >= 6
		if atk_gen.get("hero_id", -1) == 72:
			if rank < 5:
				return false

		# 3. Hero 44: Tông Đản ("Thổ Binh"): Cự ly <= 2 không được dùng Đỡ từ 1..5
		var is_tho_binh = false
		if is_network_mode:
			var last_state_dict = NetworkClient.last_state if NetworkClient else {}
			var active_c = last_state_dict.get("activeCard", {}) if last_state_dict is Dictionary else {}
			if active_c is Dictionary and bool(active_c.get("thoBinhActive", false)):
				is_tho_binh = true
		if not is_tho_binh and (_hero_has_skill(atk_gen, "tho_binh") or atk_gen.get("hero_id", -1) == 44):
			var dist = _calculate_distance(attacker_seat, my_seat)
			if dist <= 2:
				is_tho_binh = true
		if is_tho_binh and rank >= 1 and rank <= 5:
			return false

	# Cơ bản: Lá bài "Đỡ"
	if "đỡ" in c_name.to_lower():
		return true
	if _hero_has_skill(my_gen, "tran_thu") and (card_ui.has_meta("tran_thu_equipped_preview") or int(info.get("cat", info.get("category", -1))) == 1):
		return true

	# Hero 47: Lý Thường Kiệt ("Tiến Thoái"): Dùng Trảm như Đỡ
	if (my_gen.get("hero_id", -1) == 47 or _hero_has_skill(my_gen, "tien_thoai")) and "trảm" in c_name.to_lower():
		return true

	# Hero 83: Nguyễn Cảnh Chân ("Thủy Binh"): Dùng bài Vàng như Đỡ
	if my_gen.get("hero_id", -1) == 83 and _get_card_color(suit) == "YELLOW":
		return true

	return false

func _is_card_valid_for_reaction(card_ui: Control, required_type: String, attacker_seat: int = 0, allow_dodge_as_slash: bool = false, is_slash_attack: bool = true) -> bool:
	if not card_ui or not is_instance_valid(card_ui):
		return false
	var info = _get_card_info_from_ui(card_ui)
	var c_name = str(info.get("name", "")).to_lower()
	var c_sub_type = int(info.get("subType", -1))
	if required_type == "Đỡ":
		return _is_card_valid_for_dodge(card_ui, attacker_seat, is_slash_attack)
	if required_type == "Trảm":
		if "trảm" in c_name:
			return true
		var my_gen = generals_data.get(my_seat, {})
		if allow_dodge_as_slash and (my_gen.get("hero_id", -1) == 47 or _hero_has_skill(my_gen, "tien_thoai")) and "đỡ" in c_name:
			return true
		if _hero_has_skill(my_gen, "coc_ngam") and _get_card_color(str(info.get("suit", ""))) == "BLACK":
			return true
		return false
	if required_type in ["Diệu Kế", "Diệu Kế Phá Mưu"]:
		return "diệu kế" in c_name or c_sub_type == 10
	if required_type in ["Bỏ bài", "Bài"]:
		return true
	if required_type == "Bỏ bài Đỏ":
		return _get_card_color(str(info.get("suit", ""))) == "RED"
	if required_type == "Cứu":
		if c_sub_type == 4 or "bánh chưng" in c_name:
			return true
		if (c_sub_type == 5 or "hủ rượu" in c_name) and rescue_victim_seat == my_seat:
			return true
		if rescue_victim_seat == my_seat and _hero_has_skill(generals_data.get(my_seat, {}), "trac_lac") and int(generals_data.get(my_seat, {}).get("hp", 0)) <= 2:
			var s_col = _get_card_color(str(info.get("suit", "")))
			if s_col in ["BLACK", "YELLOW", "BLACK_SPADE", "BLACK_CLUB"] or str(info.get("suit", "")).to_lower() in ["spade", "club", "bich", "chuon", "tep"]:
				return true
		return false
	return false

func _get_reaction_required_label(required_type: String) -> String:
	if required_type == "Bỏ bài":
		return "Bài"
	if required_type == "Bỏ bài Đỏ":
		return "Bài Đỏ"
	if required_type == "Diệu Kế Phá Mưu":
		return "Diệu Kế"
	if required_type == "Cứu":
		return "Bánh Chưng / Hủ Rượu" if rescue_victim_seat == my_seat else "Bánh Chưng"
	return required_type if not required_type.is_empty() else "Bài"

func _get_reaction_empty_label() -> String:
	return "❌ Không có lá [%s] phù hợp trên tay" % _get_reaction_required_label(current_reaction_required_type)

func _set_reaction_hand_focus(active: bool, required_type: String = "Đỡ", attacker_seat: int = 0, allow_dodge_as_slash: bool = false, is_slash_attack: bool = true) -> void:
	for card_ui in hand_container.get_children():
		if not (card_ui is Control):
			continue
		if not active:
			card_ui.modulate = Color.WHITE
			if card_ui is CardUI and card_ui.click_button and not card_ui.click_button.disabled:
				card_ui.click_button.focus_mode = Control.FOCUS_ALL
				card_ui.click_button.focus_next = NodePath()
			continue
		var valid = _is_card_valid_for_reaction(card_ui, required_type, attacker_seat, allow_dodge_as_slash, is_slash_attack)
		card_ui.modulate = Color.WHITE if valid else Color(0.38, 0.4, 0.46, 0.72)
		if card_ui is CardUI and card_ui.click_button:
			card_ui.click_button.focus_mode = Control.FOCUS_ALL if valid and not card_ui.click_button.disabled else Control.FOCUS_NONE

func _get_valid_dodge_cards(attacker_seat: int, is_slash_attack: bool = true) -> Array:
	var valid_list: Array = []
	for card_ui in hand_container.get_children():
		if _is_card_valid_for_dodge(card_ui, attacker_seat, is_slash_attack):
			valid_list.append(card_ui)
	return valid_list

func _build_dodge_card_selector_buttons(_valid_cards: Array) -> void:
	if dodge_card_selector_hbox:
		for ch in dodge_card_selector_hbox.get_children():
			ch.queue_free()
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false

func _update_dodge_card_selector_buttons() -> void:
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false

func _select_dodge_card(card_ui: Control) -> void:
	if card_ui != null and card_ui == selected_dodge_card_ui:
		card_ui.set_selected(true)
		return
	if card_ui == null:
		if selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui) and selected_dodge_card_ui.has_method("set_selected"):
			selected_dodge_card_ui.set_selected(false)
		selected_dodge_card_ui = null
		var has_valid_card = false
		var reaction_attacker = dodge_attacker_seat if is_current_reaction_slash else 0
		for hand_card in hand_container.get_children():
			if _is_card_valid_for_reaction(hand_card, current_reaction_required_type, reaction_attacker, current_reaction_allow_dodge_as_slash, is_current_reaction_slash):
				has_valid_card = true
				break
		dodge_confirm_btn.disabled = true
		dodge_confirm_btn.modulate = Color.WHITE
		var req_lbl = _get_reaction_required_label(current_reaction_required_type)
		dodge_confirm_btn.visible = has_valid_card or not (is_current_reaction_slash and current_reaction_required_type == "Đỡ")
		if has_valid_card:
			dodge_confirm_btn.text = "%s [CHỌN BÀI]" % current_reaction_confirm_prefix if not current_reaction_confirm_prefix.is_empty() else dodge_confirm_btn.text
		else:
			dodge_confirm_btn.text = "❌ KHÔNG CÓ %s" % req_lbl.to_upper()
		if is_waiting_thuy_trieu_rut_give:
			dodge_pass_btn.visible = false
		elif not current_reaction_pass_text.is_empty():
			dodge_pass_btn.text = current_reaction_pass_text
			dodge_pass_btn.visible = true
		elif not custom_reaction_callback.is_valid():
			dodge_pass_btn.text = _format_damage_pass_text(incoming_slash_damage)
			dodge_pass_btn.visible = true
		if not is_waiting_thuy_trieu_rut_give:
			dodge_pass_btn.disabled = false
		if dodge_selected_lbl:
			dodge_selected_lbl.text = "👉 Hãy chạm chọn 1 lá [%s] sáng trên tay bạn để đưa đi." % req_lbl if is_waiting_thuy_trieu_rut_give else "👉 Hãy chạm chọn 1 lá [%s] sáng trên tay bạn (hoặc bấm %s)." % [req_lbl, dodge_pass_btn.text]
			if is_current_reaction_slash and current_reaction_required_type == "Đỡ":
				dodge_selected_lbl.text = "Chưa chọn lá" if has_valid_card else "Trên tay không có lá Đỡ hợp lệ."
		desc_text.text = "👉 Hãy chọn lá [%s] bạn muốn dùng trên tay." % req_lbl if has_valid_card else "💥 Bạn không có sẵn lá [%s] phù hợp trên tay!" % req_lbl
		_update_dodge_card_selector_buttons()
		return

	if selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui) and selected_dodge_card_ui != card_ui:
		if selected_dodge_card_ui.has_method("set_selected"):
			selected_dodge_card_ui.set_selected(false)

	selected_dodge_card_ui = card_ui
	dodge_confirm_btn.show()
	if card_ui is CardUI and card_ui.click_button and card_ui.click_button.has_focus():
		card_ui.click_button.focus_next = card_ui.click_button.get_path_to(dodge_confirm_btn)
	if selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui):
		if selected_dodge_card_ui.has_method("set_selected"):
			selected_dodge_card_ui.set_selected(true)

	AudioManager.play_card_select()

	var info = _get_card_info_from_ui(card_ui)
	var suit_sym = _get_suit_icon(info.get("suit", ""))
	var rank_str = _format_rank(info.get("rank", 0))
	var c_name = info.get("name", "Bài")

	# The reaction button is enabled only after a valid card is actually selected.
	dodge_confirm_btn.disabled = false
	dodge_confirm_btn.modulate = Color.WHITE
	if not current_reaction_confirm_prefix.is_empty():
		dodge_confirm_btn.text = "%s [%s %s %s]" % [current_reaction_confirm_prefix, suit_sym, rank_str, c_name]
	elif custom_reaction_callback.is_valid():
		dodge_confirm_btn.text = "✅ DÙNG [%s %s %s]" % [suit_sym, rank_str, c_name]
	else:
		dodge_confirm_btn.text = "🛡️ DÙNG [%s %s %s]" % [suit_sym, rank_str, c_name]

	if dodge_selected_lbl:
		dodge_selected_lbl.text = "Lá đã chọn: %s %s %s" % [c_name, rank_str, suit_sym]
	desc_text.text = "🛡️ Đã chọn lá [%s %s %s]! Bấm nút để dùng." % [suit_sym, rank_str, c_name]

	_update_dodge_card_selector_buttons()

func _measure_reaction_choice(choice: String) -> void:
	if reaction_input_started_ms < 0 or reaction_submission_pending:
		return
	var elapsed := Time.get_ticks_msec() - reaction_input_started_ms
	reaction_input_started_ms = -1
	var valid_count := 0
	for card in hand_container.get_children():
		if _is_card_valid_for_reaction(card, current_reaction_required_type, dodge_attacker_seat, current_reaction_allow_dodge_as_slash, is_current_reaction_slash):
			valid_count += 1
	print("[ReactionTiming] ", JSON.stringify({"choice": choice, "required": current_reaction_required_type, "valid_hand_cards": valid_count, "shield": dodge_khien_may_btn.visible, "input_ms": elapsed, "ping_ms": NetworkClient.get_ping_ms() if is_network_mode else -1}))

func _on_dodge_khien_may_clicked() -> void:
	if not is_waiting_dodge:
		return
	if dodge_khien_may_btn:
		dodge_khien_may_btn.disabled = true

	if is_network_mode:
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		_broadcast_player_battle_action("DODGE_RESPONSE", "KHIEN_MAY", dodge_attacker_seat)
		_add_log("🎲 [Khiên Mây Bện] Bạn gửi yêu cầu phán xét Khiên Mây lên Server...")
		return

	var judge_card = _draw_card_from_pile()
	var j_suit = judge_card.get("suit", "")
	var j_rank = int(judge_card.get("rank", 0))
	var suit_sym = _get_suit_icon(j_suit)
	var rank_str = _format_rank(j_rank)
	var is_red = (j_suit in ["Heart", "Diamond"])

	# HIỂN THỊ HOẠT ẢNH PHÁN XÉT KHIÊN MÂY BỆN RÕ RÀNG (Lá bài bay ra + Con Dấu Stamp)
	_show_judgement_result(is_red, "Khiên Mây Bện", judge_card)
	_play_armor_effect(my_seat, "Khiên Mây Bện", is_red)
	AudioManager.play_voice("Khiên Mây Bện")

	if is_red:
		_animate_showcase_card("Khiên Mây Bện", "Phán xét [%s %s] (ĐỎ) -> Đỡ thành công!" % [suit_sym, rank_str], judge_card)
		_add_log("🛡️ [Khiên Mây Bện] Bạn kích hoạt lật phán xét [%s %s] (ĐỎ) -> Hóa giải đòn đánh thành công!" % [suit_sym, rank_str])
		AudioManager.play_voice("Đỡ")
		AudioManager.play_parry()
		if DailyQuestSystem:
			DailyQuestSystem.record_progress("dodge", 1)

		dodge_modal.visible = false
		is_waiting_dodge = false
		_set_reaction_hand_focus(false)
		if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
			dodge_card_selector_scroll.visible = false
		if selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui):
			if selected_dodge_card_ui.has_method("set_selected"):
				selected_dodge_card_ui.set_selected(false)
			selected_dodge_card_ui = null

		if custom_reaction_callback.is_valid():
			var cb = custom_reaction_callback
			custom_reaction_callback = Callable()
			cb.call(true, judge_card)
		else:
			_broadcast_player_battle_action("DODGE_RESPONSE", "khien_may", dodge_attacker_seat)

			_restore_truong_dao_slash_allowance(dodge_attacker_seat)
			await _resolve_local_song_cung_if_applicable(dodge_attacker_seat, my_seat, incoming_slash_damage, incoming_slash_element)
			_restore_turn_timer_to_attacker(dodge_attacker_seat, my_seat)
	else:
		_animate_showcase_card("Khiên Mây Bện", "Phán xét [%s %s] (ĐEN) -> Thất bại!" % [suit_sym, rank_str], judge_card)
		_add_log("🛡️ [Khiên Mây Bện] Bạn lật [%s %s] đen, phán xét thất bại." % [suit_sym, rank_str])
		AudioManager.play_skill()
		_show_failed_shield_hint()

func _show_failed_shield_hint() -> void:
	dodge_khien_may_btn.hide()
	var has_card := not _get_valid_dodge_cards(dodge_attacker_seat, is_current_reaction_slash).is_empty()
	var next_step := "Chọn lá Đỡ sáng trên tay hoặc chịu đòn." if has_card else "Không có lá Đỡ hợp lệ. Chọn Chịu đòn."
	dodge_desc_lbl.text = "Khiên Mây vừa lật bài đen. " + next_step
	desc_text.text = dodge_desc_lbl.text

func _on_dodge_confirmed() -> void:
	if is_network_mode and current_waiting_seat != my_seat:
		_close_dodge_reaction_state()
		return
	if is_network_mode and reaction_submission_pending:
		return
	if is_waiting_song_cung:
		_on_song_cung_confirmed()
		return
	if is_waiting_oai_nhuoc:
		var required_card_count := 1 if is_waiting_nghia_tu else 2
		if selected_oai_nhuoc_card_nodes.size() != required_card_count or dodge_confirm_btn.disabled:
			return
		var confirmed_nghia_tu := is_waiting_nghia_tu
		var card_ids: Array = []
		for card_node in selected_oai_nhuoc_card_nodes:
			var card_info = _get_card_info_from_ui(card_node)
			card_ids.append(str(card_info.get("id", card_info.get("name", ""))))
		_close_oai_nhuoc_prompt()
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		NetworkClient.send_respond_action(true, "", "", card_ids)
		_add_log("🛡️ [NGHĨA TỬ] Bạn bỏ 1 lá để chịu thay sát thương." if confirmed_nghia_tu else "🛡️ [OAI NHƯỢC] Bạn bỏ 1 lá và dùng 1 lá Đỡ. Đang chờ Server đồng bộ...")
		return
	if is_waiting_thuy_trieu_rut_give:
		if not selected_dodge_card_ui or not is_instance_valid(selected_dodge_card_ui):
			return
		var give_card = selected_dodge_card_ui
		var give_info = _get_card_info_from_ui(give_card)
		var give_id = str(give_info.get("id", give_info.get("name", "")))
		if give_id.is_empty():
			return
		if give_card.has_method("set_selected"):
			give_card.set_selected(false)
		selected_dodge_card_ui = null
		is_waiting_thuy_trieu_rut_give = false
		thuy_trieu_rut_give_sent = true
		dodge_modal.visible = false
		if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
			dodge_card_selector_scroll.visible = false
		var receiver_label = "Ghế %d" % thuy_trieu_rut_receiver_seat
		if generals_data.has(thuy_trieu_rut_receiver_seat):
			receiver_label = generals_data[thuy_trieu_rut_receiver_seat].get("name", receiver_label)
		if is_network_mode:
			_broadcast_player_battle_action("RESPOND_ACTION", give_id)
			_add_log("🌊 [THỦY TRIỀU RÚT] Bạn đưa 1 lá cho %s. Đang chờ Server đồng bộ..." % receiver_label)
			_animate_showcase_card(str(give_info.get("name", "Lá bài")), "Bạn đưa 1 lá cho %s." % receiver_label, give_info)
			_discard_player_card(give_card)
		else:
			hand_container.remove_child(give_card)
			give_card.queue_free()
			var giver = generals_data.get(my_seat, {})
			giver["hand_count"] = max(0, int(giver.get("hand_count", 0)) - 1)
			if giver.has("avatar_node") and is_instance_valid(giver["avatar_node"]):
				giver["avatar_node"].update_hand_count(giver["hand_count"])
			_relayout_hand_cards()
			thuy_trieu_rut_given_card_info = give_info.duplicate()
			current_waiting_seat = 0
			current_waiting_timer = 0.0
			thuy_trieu_rut_give_finished.emit()
		return
	if not is_waiting_dodge:
		return
	if custom_reaction_callback.is_valid() and current_reaction_required_type.strip_edges().to_upper() == "NONE":
		dodge_modal.visible = false
		is_waiting_dodge = false
		_set_reaction_hand_focus(false)
		var choice_callback = custom_reaction_callback
		custom_reaction_callback = Callable()
		choice_callback.call(true, {})
		return
	if not selected_dodge_card_ui or not is_instance_valid(selected_dodge_card_ui):
		_on_dodge_passed()
		return

	var chosen_card = selected_dodge_card_ui
	var card_info = _get_card_info_from_ui(chosen_card)
	var c_name = card_info.get("name", "Bài")
	var suit_sym = _get_suit_icon(card_info.get("suit", ""))
	var rank_str = _format_rank(card_info.get("rank", 0))
	if is_current_reaction_slash:
		_play_dodge_response_ray(chosen_card, my_seat)

	if chosen_card.has_method("set_selected"):
		chosen_card.set_selected(false)
	_discard_player_card(chosen_card)
	selected_dodge_card_ui = null
	if not is_network_mode and current_reaction_required_type in ["", "Đỡ", "Trảm", "Diệu Kế", "Diệu Kế Phá Mưu"]:
		match_cards_used += 1

	dodge_modal.visible = false
	is_waiting_dodge = false
	_set_reaction_hand_focus(false)
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false

	if custom_reaction_callback.is_valid():
		var cb = custom_reaction_callback
		custom_reaction_callback = Callable()
		last_custom_reaction_card_info = card_info
		_animate_showcase_card(c_name, "Bạn dùng [%s %s %s]." % [suit_sym, rank_str, c_name], card_info)
		if DailyQuestSystem:
			if "trảm" in c_name.to_lower():
				DailyQuestSystem.record_progress("slash", 1)
			elif "đỡ" in c_name.to_lower():
				DailyQuestSystem.record_progress("dodge", 1)
			elif "diệu kế" in c_name.to_lower() or int(card_info.get("cat", -1)) in [2, 3]:
				DailyQuestSystem.record_progress("trick", 1)
		if AudioManager.has_voice(c_name):
			AudioManager.play_voice(c_name)
		elif not current_reaction_required_type.is_empty() and AudioManager.has_voice(current_reaction_required_type):
			AudioManager.play_voice(current_reaction_required_type)
		cb.call(true, card_info)
		return

	var card_id = card_info.get("id", c_name)
	if is_network_mode:
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		if current_server_phase == "AWAIT_DAN_CAU":
			NetworkClient.send_respond_action(true, str(card_id))
			_add_log("⚔️ Bạn dùng lá [%s %s %s] theo Dẫn Cầu. Đang chờ Server đồng bộ..." % [suit_sym, rank_str, c_name])
			_animate_showcase_card(c_name, "Bạn dùng [%s %s %s] đánh theo Dẫn Cầu." % [suit_sym, rank_str, c_name], card_info)
			return
		if current_server_phase == "AWAIT_DRUM_CHOICE":
			NetworkClient.send_respond_action(true, card_id)
			_add_log("🥁 Bạn chọn BỎ lá [%s] theo Điểm Trống." % c_name)
			_animate_showcase_card(c_name, "Bạn bỏ 1 lá theo Điểm Trống.", card_info)
			return
	_broadcast_player_battle_action("DODGE_RESPONSE", card_id, dodge_attacker_seat)

	var req_type = current_reaction_required_type
	var p_gen = generals_data.get(my_seat, {})
	var is_ltk = p_gen.get("hero_id", -1) == 47 or _hero_has_skill(p_gen, "tien_thoai")
	var is_tien_thoai_dodge = is_ltk and (req_type == "Đỡ" or req_type.is_empty()) and ("trảm" in c_name.to_lower())
	var is_tien_thoai_slash = is_ltk and (req_type == "Trảm" or is_giac_toi_reaction) and ("đỡ" in c_name.to_lower())

	var is_dieu_ke = req_type in ["Diệu Kế", "Diệu Kế Phá Mưu"] or "diệu kế" in c_name.to_lower()
	var is_tram_reaction = not is_tien_thoai_dodge and (req_type == "Trảm" or is_giac_toi_reaction or (req_type != "Đỡ" and "trảm" in c_name.to_lower()))
	var is_discard_reaction = req_type in ["Bỏ bài", "Bài"]

	if is_tien_thoai_dodge:
		_animate_tien_thoai_morph(my_seat, "Trảm", "Đỡ", card_info)
		_add_log("⚡ [TIẾN THOÁI] Bạn đã dùng lá [%s %s %s] như [Đỡ] hóa giải đòn Trảm thành công!" % [suit_sym, rank_str, c_name])
		if DailyQuestSystem:
			DailyQuestSystem.record_progress("dodge", 1)
	elif is_tien_thoai_slash:
		_animate_tien_thoai_morph(my_seat, "Đỡ", "Trảm", card_info)
		_add_log("⚡ [TIẾN THOÁI] Bạn đã dùng lá [%s %s %s] như [Trảm] đáp trả thành công!" % [suit_sym, rank_str, c_name])
		if DailyQuestSystem:
			DailyQuestSystem.record_progress("slash", 1)
	elif is_dieu_ke:
		_animate_showcase_card(c_name, "Bạn dùng [%s %s %s] hóa giải mưu kế!" % [suit_sym, rank_str, c_name], card_info)
		_add_log("📜 Bạn đã dùng lá [%s %s %s] hóa giải mưu kế thành công!" % [suit_sym, rank_str, c_name])
		if DailyQuestSystem:
			DailyQuestSystem.record_progress("trick", 1)
	elif is_tram_reaction:
		_animate_showcase_card(c_name, "Bạn dùng [%s %s %s] đáp trả đòn đánh!" % [suit_sym, rank_str, c_name], card_info)
		_add_log("⚔️ Bạn đã dùng lá [%s %s %s] đáp trả đòn đánh thành công!" % [suit_sym, rank_str, c_name])
		if DailyQuestSystem:
			DailyQuestSystem.record_progress("slash", 1)
	elif is_discard_reaction:
		_animate_showcase_card(c_name, "Bạn bỏ [%s %s %s] hưởng ứng Hịch Tướng Sĩ." % [suit_sym, rank_str, c_name], card_info)
		_add_log("📣 Bạn đã bỏ lá [%s %s %s] hưởng ứng Hịch Tướng Sĩ!" % [suit_sym, rank_str, c_name])
	else:
		_animate_showcase_card(c_name, "Bạn dùng [%s %s %s] hóa giải đòn Trảm!" % [suit_sym, rank_str, c_name], card_info)
		_add_log("🛡️ Bạn đã tự chọn dùng lá [%s %s %s] hóa giải đòn Trảm thành công!" % [suit_sym, rank_str, c_name])
		if DailyQuestSystem:
			DailyQuestSystem.record_progress("dodge", 1)

	if not is_tien_thoai_dodge and not is_tien_thoai_slash:
		if AudioManager.has_voice(c_name):
			AudioManager.play_voice(c_name)
		elif not req_type.is_empty() and AudioManager.has_voice(req_type):
			AudioManager.play_voice(req_type)
		else:
			AudioManager.play_voice("Trảm" if is_giac_toi_reaction else "Đỡ")

		if is_tram_reaction:
			AudioManager.play_slash()
		else:
			AudioManager.play_parry()

	# Local mode resolves immediately; network mode waits for authoritative state.
	if not is_network_mode:
		_restore_truong_dao_slash_allowance(dodge_attacker_seat)
		await _resolve_local_song_cung_if_applicable(dodge_attacker_seat, my_seat, incoming_slash_damage, incoming_slash_element)
		_restore_turn_timer_to_attacker(dodge_attacker_seat, my_seat)

	if is_network_mode:
		return

func _on_dodge_passed() -> void:
	if is_network_mode and current_waiting_seat != my_seat:
		_close_dodge_reaction_state()
		return
	if is_network_mode and reaction_submission_pending:
		return
	if is_waiting_song_cung:
		_on_song_cung_passed()
		return
	if is_waiting_oai_nhuoc:
		var declined_nghia_tu := is_waiting_nghia_tu
		_close_oai_nhuoc_prompt()
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		NetworkClient.send_respond_action(false, "")
		_add_log("🛡️ Bạn từ chối [NGHĨA TỬ]." if declined_nghia_tu else "💥 [OAI NHƯỢC] Bạn chọn chịu sát thương của đòn Trảm. Đang chờ Server tính sát thương...")
		return
	if not is_waiting_dodge:
		return
	if selected_dodge_card_ui and is_instance_valid(selected_dodge_card_ui):
		if selected_dodge_card_ui.has_method("set_selected"):
			selected_dodge_card_ui.set_selected(false)
	selected_dodge_card_ui = null
	dodge_modal.visible = false
	is_waiting_dodge = false
	_set_reaction_hand_focus(false)
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false

	if custom_reaction_callback.is_valid():
		var cb = custom_reaction_callback
		custom_reaction_callback = Callable()
		last_custom_reaction_card_info = {}
		cb.call(false, {})
		return

	if is_network_mode and current_server_phase == "AWAIT_DAN_CAU":
		NetworkClient.send_respond_action(false, "")
		_add_log("🌉 Bạn từ chối Trảm theo Dẫn Cầu, để Kiều Công Tiễn cướp 2 lá.")
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		return

	if is_network_mode and current_server_phase == "AWAIT_DRUM_CHOICE":
		NetworkClient.send_respond_action(false, "")
		_add_log("🥁 Bạn chọn LỘ TOÀN BỘ BÀI TRÊN TAY theo Điểm Trống.")
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		return

	_broadcast_player_battle_action("DODGE_RESPONSE", "pass", dodge_attacker_seat)
	if not is_network_mode:
		_apply_damage_to_general(my_seat, incoming_slash_damage, dodge_attacker_seat, incoming_slash_element)
		_trigger_local_than_chinh_if_applicable(dodge_attacker_seat)
	else:
		_add_log("💥 Bạn chấp nhận Chịu Đòn! Đang chờ Server tính sát thương...")

	if is_network_mode:
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
	else:
		_restore_turn_timer_to_attacker(dodge_attacker_seat, my_seat)

func _prompt_custom_reaction_async(title_text: String, desc_text_msg: String, required_type: String, pass_text: String, confirm_text: String, timeout_sec: float = 40.0) -> bool:
	if ai_fast_forward_active or not generals_data.has(my_seat) or not bool(generals_data[my_seat].get("is_alive", true)):
		return false
	if dodge_title_lbl and is_instance_valid(dodge_title_lbl):
		dodge_title_lbl.text = title_text
	dodge_desc_lbl.text = desc_text_msg
	dodge_timer_lbl.text = "⏳ Còn lại: %ds" % int(timeout_sec)
	dodge_pass_btn.text = pass_text
	dodge_pass_btn.visible = true
	dodge_pass_btn.disabled = false
	dodge_confirm_btn.text = confirm_text
	dodge_confirm_btn.disabled = true
	dodge_confirm_btn.modulate = Color.WHITE
	current_reaction_pass_text = pass_text
	current_reaction_confirm_prefix = ""
	current_reaction_required_type = required_type
	current_reaction_allow_dodge_as_slash = true

	dodge_time_left = timeout_sec
	is_waiting_dodge = true
	selected_dodge_card_ui = null

	if not is_network_mode:
		_set_action_clock(my_seat, ceili(timeout_sec), required_type if required_type in ["Đỡ", "Trảm"] else "Phản hồi")

	var my_gen = generals_data.get(my_seat, {})
	dodge_card_selector_scroll.visible = false
	_set_reaction_hand_focus(true, required_type, 0, current_reaction_allow_dodge_as_slash, false)
	_select_dodge_card(null)
	# Keep the confirm button visibly inactive until a valid reaction card is selected.
	if required_type == "Đỡ" and _get_valid_dodge_cards(0, false).is_empty():
		dodge_confirm_btn.disabled = true
		dodge_confirm_btn.modulate = Color.WHITE

	var failed_km_custom = false
	if is_network_mode:
		var last_state_dict = NetworkClient.last_state if NetworkClient else {}
		var active_c = last_state_dict.get("activeCard", {}) if last_state_dict is Dictionary else {}
		if active_c is Dictionary:
			var failed_seats = active_c.get("khienMayFailedSeats", [])
			if failed_seats is Array and my_seat in failed_seats:
				failed_km_custom = true

	var has_khien_may_custom = (required_type == "Đỡ" and "Khiên Mây" in str(my_gen.get("equipped_armor", "")) and not failed_km_custom)
	if dodge_khien_may_btn:
		if has_khien_may_custom:
			dodge_khien_may_btn.visible = true
			dodge_khien_may_btn.disabled = false
			dodge_khien_may_btn.text = "🎲 LẬT KHIÊN MÂY (ĐỎ = ĐỠ)"
		else:
			dodge_khien_may_btn.visible = false

	_show_dodge_panel()

	custom_reaction_callback = func(accepted: bool, _card_info: Dictionary):
		custom_reaction_finished.emit(accepted)

	var accepted_res = await custom_reaction_finished
	return accepted_res

func _calculate_distance(seat_a: int, seat_b: int) -> int:
	if seat_a == seat_b:
		return 0
	var living_seats: Array[int] = []
	for seat in range(1, battle_seat_count + 1):
		if generals_data.has(seat) and generals_data[seat].get("is_alive", true) and generals_data[seat].get("hp", 0) > 0:
			living_seats.append(seat)
	var from_index = living_seats.find(seat_a)
	var to_index = living_seats.find(seat_b)
	if from_index < 0 or to_index < 0 or living_seats.size() <= 1:
		return 999
	var diff = abs(from_index - to_index)
	var d = min(diff, living_seats.size() - diff)
	if generals_data.has(seat_a) and generals_data[seat_a].get("equipped_off_horse", "") != "":
		d -= 1
	if generals_data.has(seat_b) and generals_data[seat_b].get("equipped_def_horse", "") != "":
		d += 1
	if generals_data.has(seat_b) and _hero_has_skill(generals_data[seat_b], "chien_tuong"):
		d += 1
	# Cố Thủ increases the defensive distance while the target is wearing armor.
	if generals_data.has(seat_b) \
		and _hero_has_skill(generals_data[seat_b], "co_thu") \
		and str(generals_data[seat_b].get("equipped_armor", "")) != "":
		d += 1
	if generals_data.has(seat_a) and _hero_has_skill(generals_data[seat_a], "xa_thuan"):
		d -= 2
	var from_pho_vuong := _hero_has_skill(generals_data[seat_a], "pho_vuong")
	var to_pho_vuong := _hero_has_skill(generals_data[seat_b], "pho_vuong")
	if from_pho_vuong or to_pho_vuong:
		var max_equips := 1
		for seat in living_seats:
			max_equips = maxi(max_equips, _equipped_count(generals_data[seat]))
		if from_pho_vuong and _equipped_count(generals_data[seat_a]) == max_equips:
			d -= 1
		if to_pho_vuong and _equipped_count(generals_data[seat_b]) == max_equips:
			d += 1
	return max(1, d)

func _equipped_count(g: Dictionary) -> int:
	var count := str(g.get("equipped_weapon", "")).split(" + ", false).size()
	for slot in ["equipped_armor", "equipped_off_horse", "equipped_def_horse", "equipped_treasure"]:
		if g.get(slot):
			count += 1
	return count

func _get_attack_range(seat_num: int) -> int:
	if not generals_data.has(seat_num):
		return 1
	var general = generals_data[seat_num]
	if _hero_has_skill(general, "no_dinh") and int(general.get("hp", 0)) <= 2:
		return 999
	if general.get("equipped_off_horse") and general.get("equipped_def_horse") and _hero_has_skill(general, "thuong_tuong"):
		return 999
	var weapon_names = str(general.get("equipped_weapon", "")).split(" + ", false)
	var base_range = 1
	if _hero_has_skill(general, "luc_dich") and weapon_names.size() > 1:
		base_range = 0
		for weapon_name in weapon_names:
			base_range += _get_weapon_range(str(weapon_name))
	elif not weapon_names.is_empty():
		base_range = _get_weapon_range(str(weapon_names[0]))
	return base_range + (1 if int(generals_data[seat_num].get("suc_soi_turns_remaining", 0)) > 0 else 0) + int(generals_data[seat_num].get("nam_quoc_son_ha_range_buff", 0))

func _get_weapon_range(weapon_name: String) -> int:
	if "Súng Thần Công" in weapon_name: return 5
	if "Thương Ngâu" in weapon_name or "Hỏa Mai" in weapon_name: return 4
	if "Trường Đao" in weapon_name: return 3
	if "Liêm Đao" in weapon_name or "Đoản Đao" in weapon_name or "Kiếm Thuận Thiên" in weapon_name or "Song Cung" in weapon_name: return 2
	return 1

func _get_suit_icon(_suit: String) -> String:
	# Game Việt Nam: Không sử dụng 4 chất bài tây (♥ ♦ ♣ ♠)
	return ""

func _get_card_color(suit: String) -> String:
	var s = suit.to_lower()
	if s in ["heart", "co", "cơ", "đỏ", "do", "red", "♥"]: return "RED"
	if s in ["diamond", "ro", "rô", "trắng", "trang", "white", "♦"]: return "WHITE"
	if s in ["club", "chuon", "chuồn", "tep", "tép", "vàng", "vang", "yellow", "♣"]: return "YELLOW"
	if s in ["spade", "bich", "bích", "đen", "den", "black", "♠"]: return "BLACK"
	return ""

func _get_dai_viet_color_bg(suit: String) -> Color:
	match _get_card_color(suit):
		"RED": return Color(0.62, 0.16, 0.16, 0.96)
		"WHITE": return Color(0.76, 0.78, 0.82, 0.96)
		"YELLOW": return Color(0.65, 0.48, 0.10, 0.96)
		"BLACK": return Color(0.12, 0.14, 0.20, 0.98)
	return Color(0.18, 0.22, 0.32, 0.98)

func _is_black_card(info: Dictionary) -> bool:
	var s = str(info.get("suit", "")).to_lower().strip_edges()
	var col = _get_card_color(s)
	if col in ["BLACK", "YELLOW", "BLACK_SPADE", "BLACK_CLUB"]:
		return true
	return s in ["spade", "club", "bich", "bích", "chuon", "chuồn", "tep", "tép", "black", "yellow", "♠", "♣"]

func _get_suit_name(suit: String) -> String:
	var s = suit.to_lower()
	if s in ["heart", "co", "cơ", "đỏ", "do", "red", "♥"]: return "Đỏ"
	if s in ["diamond", "ro", "rô", "trắng", "trang", "white", "♦"]: return "Trắng"
	if s in ["club", "chuon", "chuồn", "tep", "tép", "vàng", "vang", "yellow", "♣"]: return "Vàng"
	if s in ["spade", "bich", "bích", "đen", "den", "black", "♠"]: return "Đen"
	return ""

func _is_same_card_color(first_suit: String, second_suit: String) -> bool:
	var c1 = _get_card_color(first_suit)
	var c2 = _get_card_color(second_suit)
	return not c1.is_empty() and c1 == c2

func _format_rank(r: Variant) -> String:
	var val = int(r)
	if val >= 10 and val <= 13:
		val = clampi(int(round(float(val - 1) * 9.0 / 12.0)), 0, 9)
	return str(clampi(val, 0, 9))

func _normalize_card_rank_value(r: Variant) -> int:
	return int(_format_rank(r))

func _format_duel_rank(r: Variant) -> String:
	return str(clampi(int(r), 0, 9))

var _damage_vignette: ColorRect = null
var _battlefield_shake_tween: Tween = null

func _shake_battlefield(intensity: float = 8.0) -> void:
	var table = get_node_or_null("TableTop")
	if not table or not is_instance_valid(table):
		return
	if _battlefield_shake_tween and _battlefield_shake_tween.is_valid():
		_battlefield_shake_tween.kill()
	table.position = Vector2.ZERO
	var orig_pos = Vector2.ZERO
	_battlefield_shake_tween = create_tween()
	_battlefield_shake_tween.tween_property(table, "position", orig_pos + Vector2(-intensity, intensity * 0.7), 0.04)
	_battlefield_shake_tween.tween_property(table, "position", orig_pos + Vector2(intensity * 0.8, -intensity), 0.04)
	_battlefield_shake_tween.tween_property(table, "position", orig_pos + Vector2(-intensity * 0.5, intensity * 0.4), 0.04)
	_battlefield_shake_tween.tween_property(table, "position", orig_pos + Vector2(intensity * 0.3, -intensity * 0.2), 0.04)
	_battlefield_shake_tween.tween_property(table, "position", orig_pos, 0.04)
	_battlefield_shake_tween.tween_callback(func(): _battlefield_shake_tween = null)

func _flash_screen_damage_vignette() -> void:
	if not _damage_vignette or not is_instance_valid(_damage_vignette):
		_damage_vignette = ColorRect.new()
		_damage_vignette.set_anchors_preset(PRESET_FULL_RECT)
		_damage_vignette.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_damage_vignette.color = Color(0.85, 0.05, 0.05, 0.0)
		_damage_vignette.z_index = 85
		add_child(_damage_vignette)

	var tw = create_tween()
	tw.tween_property(_damage_vignette, "color:a", 0.45, 0.05)
	tw.tween_property(_damage_vignette, "color:a", 0.0, 0.35).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

func _canonical_damage_element(damage_element: String) -> String:
	return "WATER" if damage_element.to_upper() == "LIGHTNING" else damage_element.to_upper()

func _trigger_damage_effects(target_seat: int, amount: int, damage_element: String = "NORMAL", is_major_damage: bool = false) -> void:
	if not generals_data.has(target_seat):
		return
	damage_element = _canonical_damage_element(damage_element)
	var tgt = generals_data[target_seat]
	if tgt.has("avatar_node") and is_instance_valid(tgt["avatar_node"]):
		tgt["avatar_node"].play_damage_effect(damage_element)
		tgt["avatar_node"].spawn_damage_number(amount, damage_element)

	AudioManager.play_damage()

	# Chỉ Đại Hồng Thủy trúng phán xét (-3 Máu) làm rung bàn cờ.
	if not AudioManager.reduced_motion and is_major_damage and amount == 3 and damage_element == "WATER":
		_shake_battlefield(18.0 if target_seat == my_seat else 8.0)

func _show_chain_spread(source: int, target: int) -> void:
	if not generals_data.has(source) or not generals_data.has(target):
		return
	AudioManager.play_sfx("sfx_chain", -4.0)
	_play_card_target_ray(_get_seat_ray_anchor(source), _get_seat_ray_anchor(target), Color("#a9d3ce"))

func _play_armor_effect(target_seat: int, armor_name: String, success: bool = true, charges_left: int = -1) -> void:
	if not generals_data.has(target_seat):
		return
	var tgt = generals_data[target_seat]
	var avatar = tgt.get("avatar_node")
	if avatar and is_instance_valid(avatar) and avatar.has_method("play_armor_effect"):
		avatar.play_armor_effect(armor_name, success, charges_left)
	# Showcase bài trung tâm màn hình để mọi người chơi đều thấy rõ giáp kích hoạt
	if "Giáp Đồng" in armor_name:
		_animate_showcase_card("Giáp Đồng Sơn Vi", "🛡️ [Giáp Đồng Sơn Vi] của %s đã vô hiệu hóa đòn Trảm Thường!" % tgt["name"])
	elif "Áo Bào" in armor_name:
		var charges_msg = " (Còn %d lần)" % charges_left if charges_left >= 0 else ""
		_animate_showcase_card("Áo Bào Hoàng Tộc", "🛡️ [Áo Bào Hoàng Tộc] của %s chặn sát thương%s!" % [tgt["name"], charges_msg])
	elif "Khiên Mây" in armor_name:
		if success:
			_animate_showcase_card("Khiên Mây Bện", "🛡️ [Khiên Mây Bện] của %s lật ĐỎ -> Tự động Đỡ thành công!" % tgt["name"])
		else:
			_animate_showcase_card("Khiên Mây Bện", "🛡️ [Khiên Mây Bện] của %s lật ĐEN -> Phán xét thất bại!" % tgt["name"])

func _trigger_hich_nghia_on_hp_loss(damaged_seat: int) -> void:
	for s_num in generals_data.keys():
		var g = generals_data[s_num]
		if not g.get("is_alive", false):
			continue
		if not _hero_has_skill(g, "hich_nghia"):
			continue
		if int(g.get("hp", 0)) <= 0:
			continue
		g["hp"] = max(0, int(g["hp"]) - 1)
		g["avatar_node"].update_hp(g["hp"], g["max_hp"])
		for _i in range(3):
			var hich_card = _draw_card_from_pile()
			if s_num == my_seat:
				_add_card_to_player_hand(hich_card)
			else:
				g["hand_cards"].append(hich_card)
				g["hand_count"] = g["hand_cards"].size()
				_animate_draw_to_seat(s_num)
		if s_num != my_seat:
			g["avatar_node"].update_hand_count(g["hand_count"])
		_add_log("🩸 [HỊCH NGHĨA] %s kích hoạt: Có người mất máu, tự mất 1 Máu và rút 3 lá bài!" % g["name"])

		if int(g["hp"]) <= 0:
			g["hp"] = 4
			g["avatar_node"].update_hp(4, g["max_hp"])
			g["hich_nghia_lost"] = true
			g["permanent_hand_limit"] = 4
			_add_log("✨ [HỊCH NGHĨA] %s máu về 0, kích hoạt hồi phục lên 4 Máu và mất kỹ năng này! Giới hạn trữ bài vĩnh viễn là 4." % g["name"])

func _apply_damage_to_general(target_seat: int, amount: int, attacker_seat: int = -1, damage_element: String = "NORMAL", is_major_damage: bool = false) -> void:
	if not generals_data.has(target_seat):
		return
	damage_element = _canonical_damage_element(damage_element)
	var tgt = generals_data[target_seat]
	var atk = generals_data.get(attacker_seat, {})
	var has_thuan_thien = _has_equipped_weapon_name(atk, "Kiếm Thuận Thiên")

	if not is_network_mode and amount > 0 and _hero_has_skill(tgt, "hoi_ho") and bool(tgt.get("hoi_ho_shield_active", false)):
		tgt["hoi_ho_shield_active"] = false
		amount = max(0, amount - 1)
		_show_hero_skill(target_seat, "Hồi Hồ")
		_animate_showcase_card("Hồi Hồ", "🛡️ %s kích hoạt [Hồi Hồ], giảm 1 sát thương nhận!" % tgt.get("name", "Kiều Thuận"))
		_add_log("🛡️ [HỒI HỒ] %s kích hoạt [Hồi Hồ], giảm 1 sát thương nhận." % tgt.get("name", "Kiều Thuận"))
		AudioManager.play_skill()

	# Áo Bào hấp thụ tối đa hai điểm sát thương trước khi bị hủy.
	if not has_thuan_thien and amount > 0 and "Áo Bào" in tgt.get("equipped_armor", ""):
		tgt["ao_bao_charges"] = tgt.get("ao_bao_charges", 2)
		if tgt["ao_bao_charges"] > 0:
			var absorbed_damage: int = mini(amount, int(tgt["ao_bao_charges"]))
			tgt["ao_bao_charges"] -= absorbed_damage
			amount -= absorbed_damage
			_play_armor_effect(target_seat, "Áo Bào Hoàng Tộc", true, tgt["ao_bao_charges"])
			AudioManager.play_voice("Áo Bào Hoàng Tộc")
			_add_log("🛡️ [Áo Bào Hoàng Tộc] của %s chặn %d sát thương (Còn %d điểm)." % [tgt["name"], absorbed_damage, tgt["ao_bao_charges"]])
			if tgt["ao_bao_charges"] <= 0:
				tgt["equipped_armor"] = ""
				tgt["avatar_node"].set_equipment("armor", "", "")
				_add_log("🛡️ [Áo Bào Hoàng Tộc] của %s đã hết linh lực và tan biến!" % tgt["name"])

	# Kiểm tra Thương Ngâu Lãng Bạc của người đánh
	if amount > 0 and _has_equipped_weapon_name(atk, "Thương Ngâu Lãng Bạc"):
		tgt["hand_count"] = max(0, tgt["hand_count"] - 1)
		tgt["avatar_node"].update_hand_count(tgt["hand_count"])
		_add_log("🗡️ [Thương Ngâu Lãng Bạc] của %s phá hủy 1 lá bài của %s!" % [atk.get("name", "Người đánh"), tgt["name"]])

	tgt["hp"] = max(0, tgt["hp"] - amount)
	if amount > 0:
		_trigger_damage_effects(target_seat, amount, damage_element, is_major_damage)
		if attacker_seat == my_seat and target_seat != my_seat:
			match_damage_dealt += amount
		if attacker_seat == current_turn_seat and attacker_seat != target_seat:
			local_turn_dealt_damage = true
			local_turn_damage_dealt_amount += amount
		_trigger_hich_nghia_on_hp_loss(target_seat)
	tgt["avatar_node"].update_hp(tgt["hp"], tgt["max_hp"])

	_add_log("💥 %s nhận %d sát thương! Còn (%d/%d) Máu." % [tgt["name"], amount, tgt["hp"], tgt["max_hp"]])

	# Lan truyền Xích Liên Hoàn nếu là sát thương Thủy hoặc Hỏa.
	var is_elemental = (damage_element == "FIRE" or damage_element == "WATER")
	if is_elemental and tgt.get("is_chained", false) and amount > 0:
		tgt["is_chained"] = false
		if tgt.has("avatar_node") and is_instance_valid(tgt["avatar_node"]):
			tgt["avatar_node"].set_chained(false)
		# Lan theo vòng chơi, bắt đầu từ người kế tiếp người nhận sát thương.
		for step in range(1, battle_seat_count):
			var other_seat = ((target_seat - 1 + step) % battle_seat_count) + 1
			if not generals_data.has(other_seat):
				continue
			var other = generals_data[other_seat]
			if other["is_alive"] and other.get("is_chained", false):
				other["is_chained"] = false
				if other.has("avatar_node") and is_instance_valid(other["avatar_node"]):
					other["avatar_node"].set_chained(false)
				_add_log("⛓️🌊 [XÍCH LIÊN HOÀN]: Sát thương %s (%d điểm) lan truyền sang %s và gỡ xích!" % ["Hỏa" if damage_element == "FIRE" else "Thủy", amount, other["name"]])
				# The chained victim is only a relay; keep the original attacker so
				# Dynasty kill rewards and other death effects credit the real killer.
				_show_chain_spread(target_seat, other_seat)
				_apply_damage_to_general(other_seat, amount, attacker_seat, damage_element)

	if tgt["hp"] <= 0:
		if _hero_has_skill(tgt, "hich_nghia"):
			tgt["hp"] = 4
			tgt["avatar_node"].update_hp(4, tgt["max_hp"])
			tgt["hich_nghia_lost"] = true
			tgt["permanent_hand_limit"] = 4
			_add_log("✨ [HỊCH NGHĨA] %s máu về 0, kích hoạt hồi phục lên 4 Máu và mất kỹ năng này! Giới hạn trữ bài vĩnh viễn là 4." % tgt["name"])
			_check_victory_condition()
			return
		near_death_attacker_seat = attacker_seat
		_prompt_near_death_check(target_seat)
	else:
		_check_victory_condition()

func _prompt_near_death_check(victim_seat: int) -> void:
	if not generals_data.has(victim_seat):
		return
	var victim = generals_data[victim_seat]
	if not victim["is_alive"]:
		return

	near_death_victim_seat = victim_seat
	near_death_asker_queue.clear()
	var start_seat = current_turn_seat if current_turn_seat > 0 else my_seat
	for offset in range(battle_seat_count):
		var asker_seat = ((start_seat - 1 + offset) % battle_seat_count) + 1
		if not generals_data.has(asker_seat):
			continue
		var asker = generals_data[asker_seat]
		if asker.get("is_alive", false) or asker_seat == victim_seat:
			near_death_asker_queue.append(asker_seat)

	_add_log("🚨 CẬN TỬ: %s đang cận tử (%d Máu)! Hỏi cứu lần lượt từng ghế." % [victim["name"], victim["hp"]])
	if victim.has("avatar_node") and is_instance_valid(victim["avatar_node"]):
		victim["avatar_node"].set_near_death(true)
	_advance_near_death_rescue()

func _advance_near_death_rescue() -> void:
	if near_death_victim_seat <= 0 or not generals_data.has(near_death_victim_seat):
		return
	var victim_seat = near_death_victim_seat
	var victim = generals_data[victim_seat]
	if victim.get("hp", 0) > 0:
		if victim.has("avatar_node") and is_instance_valid(victim["avatar_node"]):
			victim["avatar_node"].set_near_death(false)
		near_death_asker_queue.clear()
		near_death_victim_seat = -1
		if victim.has("avatar_node") and is_instance_valid(victim["avatar_node"]):
			victim["avatar_node"].set_near_death(false)
		_check_victory_condition()
		return

	if near_death_asker_queue.is_empty():
		if victim.has("avatar_node") and is_instance_valid(victim["avatar_node"]):
			victim["avatar_node"].set_near_death(false)
		near_death_victim_seat = -1
		_handle_general_death(victim_seat)
		near_death_attacker_seat = -1
		_check_victory_condition()
		return

	var asker_seat = int(near_death_asker_queue.pop_front())
	if not generals_data.has(asker_seat):
		_advance_near_death_rescue()
		return
	var asker = generals_data[asker_seat]
	if not asker.get("is_alive", false) and asker_seat != victim_seat:
		_advance_near_death_rescue()
		return
	if asker_seat != victim_seat and _is_dynasty_battle() and _ai_is_enemy_seat(asker_seat, victim_seat):
		_advance_near_death_rescue()
		return
	if asker_seat != victim_seat and not _is_dynasty_battle() and asker.get("isDragon", false) != victim.get("isDragon", false):
		_advance_near_death_rescue()
		return

	_add_log("🆘 Đang hỏi Ghế %d (%s) cứu %s." % [asker_seat, asker["name"], victim["name"]])
	if asker_seat == my_seat:
		_prompt_rescue_reaction(victim_seat)
		return

	var rescue_idx = -1
	var rescue_name = ""
	for idx in range(asker.get("hand_cards", []).size()):
		var card = asker["hand_cards"][idx]
		var card_name = card.get("name", "")
		if card_name == "Bánh Chưng" or (card_name == "Hủ Rượu" and asker_seat == victim_seat):
			rescue_idx = idx
			rescue_name = card_name
			break
		if asker_seat == victim_seat and _hero_has_skill(asker, "trac_lac") and int(asker.get("hp", 0)) <= 2:
			var s_col = _get_card_color(str(card.get("suit", "")))
			if s_col in ["BLACK", "YELLOW", "BLACK_SPADE", "BLACK_CLUB"] or str(card.get("suit", "")).to_lower() in ["spade", "club", "bich", "chuon", "tep"]:
				rescue_idx = idx
				rescue_name = "Hủ Rượu (Trác Lạc)"
				break

	if rescue_idx >= 0:
		var rescue_card = asker["hand_cards"].pop_at(rescue_idx)
		asker["hand_count"] = asker["hand_cards"].size()
		asker["avatar_node"].update_hand_count(asker["hand_count"])
		victim["hp"] = min(victim["max_hp"], victim["hp"] + 1)
		victim["avatar_node"].update_hp(victim["hp"], victim["max_hp"])
		_animate_showcase_card(rescue_name, "%s dùng [%s] cứu sống %s!" % [asker["name"], rescue_name, victim["name"]], rescue_card)
		_add_log("💮 %s đã dùng [%s] cứu sống %s thoát khỏi Cận Tử (%d/%d Máu)!" % [asker["name"], rescue_name, victim["name"], victim["hp"], victim["max_hp"]])
		AudioManager.play_voice(rescue_name)
		AudioManager.play_skill()
		near_death_asker_queue.clear()
		near_death_victim_seat = -1
		if victim.has("avatar_node") and is_instance_valid(victim["avatar_node"]):
			victim["avatar_node"].set_near_death(false)
		_check_victory_condition()
		return

	_add_log("⏭️ Ghế %d (%s) không dùng lá cứu." % [asker_seat, asker["name"]])
	_advance_near_death_rescue()

func _on_rescue_confirmed() -> void:
	if not is_waiting_rescue or not generals_data.has(rescue_victim_seat):
		return
	if not rescue_card_to_use or not is_instance_valid(rescue_card_to_use):
		desc_text.text = "⚠️ Vui lòng chọn 1 lá bài cứu trước khi bấm xác nhận!"
		return
	var chosen_card = rescue_card_to_use
	var victim_seat = rescue_victim_seat
	_close_rescue_modal()

	var victim = generals_data[victim_seat]
	var info = _get_card_info_from_ui(chosen_card)
	var c_name = info.get("name", "Bánh Chưng")
	var c_id = info.get("id", c_name)
	_discard_player_card(chosen_card)
	if not is_network_mode:
		match_cards_used += 1
	if is_network_mode:
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
	_broadcast_player_battle_action("RESCUE_RESPONSE", c_id, victim_seat)
	var is_trac_lac_rescue = victim_seat == my_seat and _hero_has_skill(generals_data.get(my_seat, {}), "trac_lac") and int(generals_data.get(my_seat, {}).get("hp", 0)) <= 2 and c_name != "Bánh Chưng" and c_name != "Hủ Rượu"
	if is_trac_lac_rescue:
		_animate_showcase_card("Trác Lạc", "Bạn dùng lá Đen [%s] như Hủ Rượu tự cứu (+1 Máu)!" % c_name, info)
		_add_log("🍶 [TRÁC LẠC] Bạn dùng lá Đen [%s] như Hủ Rượu tự cứu thoát Cận Tử!" % c_name)
	else:
		_animate_showcase_card(c_name, "Bạn cứu sống %s (+1 Máu)!" % victim["name"], info)
		_add_log("💮 Bạn dùng [%s] cứu sống %s!" % [c_name, victim["name"]])
	if c_name == "Bánh Chưng" and DailyQuestSystem:
		DailyQuestSystem.record_progress("heal", 1)
	if is_trac_lac_rescue and not is_network_mode:
		_show_hero_skill(my_seat, "Trác Lạc")
	else:
		AudioManager.play_voice(c_name)
		AudioManager.play_skill()
	victim["hp"] = min(victim["max_hp"], victim["hp"] + 1)
	if victim.has("avatar_node") and is_instance_valid(victim["avatar_node"]):
		victim["avatar_node"].update_hp(victim["hp"], victim["max_hp"])
	if is_network_mode:
		return
	near_death_asker_queue.clear()
	near_death_victim_seat = -1

	if victim["hp"] <= 0:
		_advance_near_death_rescue()
	else:
		_check_victory_condition()

func _on_rescue_passed() -> void:
	if not is_waiting_rescue:
		return
	var victim_seat = rescue_victim_seat
	_close_rescue_modal()
	_broadcast_player_battle_action("RESCUE_RESPONSE", "pass", victim_seat)
	if not is_network_mode:
		_advance_near_death_rescue()

func _mark_first_fall(seat: int) -> void:
	if has_meta("first_fall_seen"):
		return
	set_meta("first_fall_seen", true)
	var fallen: Dictionary = generals_data[seat]
	_add_log("Tử trận đầu tiên · %s (ghế %d)." % [fallen.name, seat])
	var seal: Label = fallen.avatar_node.defeated_label
	if is_instance_valid(seal) and not AudioManager.reduced_motion:
		var cue := seal.create_tween()
		cue.tween_property(seal, "self_modulate", Color.WHITE, 0.7).from(Color("#ffe299"))

func _handle_general_death(seat_num: int) -> void:
	var g = generals_data[seat_num]
	g["is_alive"] = false
	if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
		g["avatar_node"].set_near_death(false)
		g["avatar_node"].set_defeated(true)
		_mark_first_fall(seat_num)
		# Local games already know every hidden role. Reveal it on the fallen
		# avatar immediately, matching the server's post-death snapshot.
		if _is_dynasty_battle() and g.has("role") and not str(g.get("role", "")).is_empty() and g["avatar_node"].has_method("set_revealed_role"):
			g["avatar_node"].set_revealed_role(str(g["role"]))
	_add_log("☠️ Tướng %s (Ghế %d) đã ngã xuống trên chiến trường!" % [g["name"], seat_num])
	var killer_seat := near_death_attacker_seat
	var killer: Dictionary = generals_data.get(killer_seat, {})
	if _is_dynasty_battle() and not killer.is_empty() and killer_seat != seat_num:
		var killer_role := str(killer.get("role", ""))
		var victim_role := str(g.get("role", ""))
		if killer_role == "KING" and victim_role == "LOYALIST":
			var lost_hand := int(killer.get("hand_count", killer.get("hand_cards", []).size()))
			var lost_equipment := 0
			if killer_seat == my_seat:
				_clear_all_equipped_previews()
				for child in hand_container.get_children():
					if child != exit_battle_btn:
						child.queue_free()
				killer["hand_cards"].clear()
				killer["hand_count"] = 0
				lost_equipment = int(killer.get("equipment_cards", []).size())
			else:
				killer["hand_cards"].clear()
				killer["hand_count"] = 0
				lost_equipment = int(killer.get("equipment_cards", []).size())
			killer["equipment_cards"] = []
			killer["equipped_weapon"] = ""
			killer["equipped_armor"] = ""
			killer["equipped_off_horse"] = ""
			killer["equipped_def_horse"] = ""
			killer["equipped_treasure"] = ""
			if killer.has("avatar_node") and is_instance_valid(killer["avatar_node"]):
				for slot in ["weapon", "armor", "off_horse", "def_horse", "treasure"]:
					killer["avatar_node"].set_equipment(slot, "", "")
				killer["avatar_node"].update_hand_count(0)
			_add_log("⚖️ Vua giết Trung Thần %s nên mất toàn bộ bài trên tay và trang bị; khu vực phán xét được giữ nguyên." % g["name"])
		if victim_role == "REBEL":
			for _draw_index in range(3):
				var reward_card := _draw_card_from_pile()
				if killer_seat == my_seat:
					_add_card_to_player_hand(reward_card)
				else:
					killer["hand_cards"].append(reward_card)
					killer["hand_count"] = killer["hand_cards"].size()
					if killer.has("avatar_node") and is_instance_valid(killer["avatar_node"]):
						killer["avatar_node"].update_hand_count(killer["hand_count"])
				_animate_draw_to_seat(killer_seat)
			_add_log("⚔️ %s hạ Phản Tặc %s và rút 3 lá bài." % [killer["name"], g["name"]])
	# In local 2v2 games, the surviving teammate draws one card after the death.
	if not is_network_mode and battle_seat_count == 4:
		for teammate_seat in range(1, battle_seat_count + 1):
			if teammate_seat == seat_num or not generals_data.has(teammate_seat):
				continue
			var teammate = generals_data[teammate_seat]
			if not teammate.get("is_alive", false) or teammate.get("isDragon", false) != g.get("isDragon", false):
				continue
			var death_draw = _draw_card_from_pile()
			if teammate_seat == my_seat:
				_add_card_to_player_hand(death_draw)
			else:
				teammate["hand_cards"].append(death_draw)
				teammate["hand_count"] = teammate["hand_cards"].size()
				if teammate.has("avatar_node") and is_instance_valid(teammate["avatar_node"]):
					teammate["avatar_node"].update_hand_count(teammate["hand_count"])
			_animate_draw_to_seat(teammate_seat)
			_add_log("🃏 %s rút 1 lá vì đồng đội %s đã tử trận." % [teammate["name"], g["name"]])
			break

	if not is_network_mode and _hero_has_skill(g, "uat_khi"):
		if seat_num == my_seat:
			_begin_uat_khi_prompt()
			desc_text.text = "💢 [UẤT KHÍ] Chọn người còn sống (tối đa 2 người) để hồi 1 máu và rút 2 lá."
		else:
			var chosen_seats = _choose_ai_uat_khi_targets(seat_num)
			for c_seat in chosen_seats:
				if generals_data.has(c_seat):
					var c_gen = generals_data[c_seat]
					var max_hp = int(c_gen.get("max_hp", 3))
					c_gen["hp"] = min(max_hp, int(c_gen.get("hp", 1)) + 1)
					if c_gen.has("avatar_node") and is_instance_valid(c_gen["avatar_node"]):
						c_gen["avatar_node"].update_hp(c_gen["hp"], max_hp)
					for _d in range(2):
						var drawn = _draw_card_from_pile()
						if c_seat == my_seat:
							_add_card_to_player_hand(drawn)
						else:
							c_gen["hand_cards"].append(drawn)
							c_gen["hand_count"] = c_gen["hand_cards"].size()
							if c_gen.has("avatar_node") and is_instance_valid(c_gen["avatar_node"]):
								c_gen["avatar_node"].update_hand_count(c_gen["hand_count"])
						_animate_draw_to_seat(c_seat)
					_add_log("💢 [UẤT KHÍ] %s chọn %s: hồi 1 máu và rút 2 lá." % [g["name"], c_gen["name"]])
		_show_hero_skill(seat_num, "Uất Khí")

	if not uat_khi_pending:
		_update_dead_exit_button_visibility()

func _is_near_death_active() -> bool:
	if is_waiting_rescue:
		return true
	if current_server_phase == "AWAIT_NEAR_DEATH":
		return true
	if latest_server_state is Dictionary and str(latest_server_state.get("phase", "")) == "AWAIT_NEAR_DEATH":
		return true
	if near_death_victim_seat > 0:
		return true
	if rescue_modal and is_instance_valid(rescue_modal) and rescue_modal.visible:
		return true
	if generals_data.has(my_seat):
		var my_gen = generals_data[my_seat]
		if bool(my_gen.get("is_alive", true)) and int(my_gen.get("hp", 1)) <= 0:
			return true
	return false

func _show_dead_player_exit() -> void:
	if not generals_data.has(my_seat) or bool(generals_data[my_seat].get("is_alive", true)) or _is_near_death_active():
		return
	_clear_normal_hand_selection()
	for child in hand_container.get_children():
		child.queue_free()
	card_play_btn.visible = false
	end_turn_btn.visible = false
	hich_recast_btn.visible = false
	_update_dead_exit_button_visibility()

func _is_seat_ai(seat_num: int) -> bool:
	if not generals_data.has(seat_num):
		return false
	if not is_network_mode:
		return seat_num != my_seat
	var g = generals_data[seat_num]
	if bool(g.get("isAI", false)):
		return true
	if bool(g.get("isAiTakeover", false)):
		return true
	if bool(g.get("isDisconnected", false)):
		return true
	return false

func _should_show_dead_exit_button() -> bool:
	if is_game_over:
		return false
	if not generals_data.has(my_seat):
		return false
	var my_gen = generals_data[my_seat]
	# Người chơi chưa chết (còn sống hoặc đang hấp hối chờ cứu) thì tuyệt đối không hiện nút thoát / tua nhanh
	if bool(my_gen.get("is_alive", true)):
		return false
	if _is_near_death_active():
		return false
	if uat_khi_pending:
		return false

	var living_other_count := 0
	var ai_living_count := 0
	for s_num in range(1, battle_seat_count + 1):
		if s_num == my_seat:
			continue
		if not generals_data.has(s_num):
			continue
		var g = generals_data[s_num]
		var is_alive = bool(g.get("is_alive", false))
		if is_alive:
			living_other_count += 1
			if _is_seat_ai(s_num):
				ai_living_count += 1

	return living_other_count > 0 and living_other_count == ai_living_count

func _ensure_dead_exit_button_created() -> void:
	if exit_battle_btn and is_instance_valid(exit_battle_btn):
		return
	exit_battle_btn = Button.new()
	exit_battle_btn.name = "ExitBattleBtn"
	exit_battle_btn.text = "Xem nhanh kết quả"
	exit_battle_btn.custom_minimum_size = Vector2(280, 52)
	exit_battle_btn.position = Vector2(500, 560)
	exit_battle_btn.add_theme_font_size_override("font_size", 16)
	exit_battle_btn.pressed.connect(_on_exit_battle_clicked)
	if table_top and is_instance_valid(table_top):
		table_top.add_child(exit_battle_btn)
	else:
		add_child(exit_battle_btn)

func _update_dead_exit_button_visibility() -> void:
	if is_game_over:
		if exit_battle_btn and is_instance_valid(exit_battle_btn):
			exit_battle_btn.visible = false
		return

	if not generals_data.has(my_seat):
		return
	var my_gen = generals_data[my_seat]
	var is_actually_dead = not bool(my_gen.get("is_alive", true))

	# Nếu người chơi chưa chết (còn sống hoặc đang hấp hối), ẩn nút thoát trận và không ghi đè trạng thái
	if not is_actually_dead or _is_near_death_active():
		if exit_battle_btn and is_instance_valid(exit_battle_btn):
			exit_battle_btn.visible = false
		return

	card_play_btn.visible = false
	end_turn_btn.visible = false
	hich_recast_btn.visible = false

	var should_show = _should_show_dead_exit_button()
	if should_show:
		_ensure_dead_exit_button_created()
		exit_battle_btn.visible = true
		if not ai_fast_forward_active:
			desc_text.text = "Bạn đang quan sát. Các ghế còn lại đều do máy điều khiển. Có thể xem nhanh đến lúc nhận thưởng."
	else:
		if exit_battle_btn and is_instance_valid(exit_battle_btn):
			exit_battle_btn.visible = false
		if not is_game_over and not ai_fast_forward_active:
			desc_text.text = "Bạn đang quan sát các ghế còn sống. Khi trận kết thúc, bạn sẽ thấy kết quả và phần thưởng."

func _on_exit_battle_clicked() -> void:
	if ai_fast_forward_active:
		return
	if not _should_show_dead_exit_button():
		if exit_battle_btn and is_instance_valid(exit_battle_btn):
			exit_battle_btn.visible = false
		return
	if exit_battle_btn and is_instance_valid(exit_battle_btn):
		exit_battle_btn.disabled = true
		exit_battle_btn.text = "⏩ ĐANG TUA NHANH..."
	ai_fast_forward_active = true
	fast_forward_started_at_msec = Time.get_ticks_msec()
	desc_text.text = "⏩ Đang tăng tốc độ đánh của AI tối đa..."

	# Đóng ngay lập tức các modal lựa chọn đang mở cho người chơi đã chết
	_close_dodge_reaction_state()
	_close_rescue_modal()
	_close_song_cung_modal()
	_hide_harvest_modal()
	_close_phong_duyen_modal()
	if card_pick_modal and is_instance_valid(card_pick_modal):
		card_pick_modal.visible = false
	if drum_reveal_modal and is_instance_valid(drum_reveal_modal):
		drum_reveal_modal.visible = false

	if NetworkClient and NetworkClient.is_connected_to_server and is_network_mode:
		Engine.time_scale = 5.0
		NetworkClient.send_fast_forward_match()
	else:
		Engine.time_scale = 10.0
		_run_local_fast_forward_loop()

func _run_local_fast_forward_loop() -> void:
	if not is_inside_tree():
		_check_victory_condition()
		return
	if is_player_turn or current_turn_seat == my_seat:
		is_player_turn = false
		_next_turn()
	var safety_counter := 0
	while not is_game_over and safety_counter < 3000:
		safety_counter += 1
		_check_victory_condition()
		if is_game_over:
			break
		if is_player_turn or current_turn_seat == my_seat:
			is_player_turn = false
			_next_turn()
		if current_waiting_seat == my_seat:
			if is_waiting_dodge:
				_on_dodge_passed()
			elif is_waiting_rescue:
				_on_rescue_passed()
			elif is_waiting_song_cung:
				_on_song_cung_passed()
			else:
				current_waiting_seat = 0
				current_waiting_timer = 0.0
		if ai_turn_watchdog_active and ai_turn_watchdog_elapsed > 2.0:
			_recover_stuck_ai_turn(ai_turn_watchdog_seat)
		await get_tree().process_frame
	_check_victory_condition()

func _check_victory_condition() -> void:
	if is_network_mode:
		if str(latest_server_state.get("status", "")) == "FINISHED":
			_show_authoritative_match_result(latest_server_state)
		return
	if _is_dynasty_battle():
		var king_alive := false
		var rebels_alive := 0
		var spy_alive := 0
		for s_num in range(1, battle_seat_count + 1):
			var dynasty_general: Dictionary = generals_data.get(s_num, {})
			if not dynasty_general.get("is_alive", false):
				continue
			match str(dynasty_general.get("role", "")):
				"KING": king_alive = true
				"REBEL": rebels_alive += 1
				"SPY": spy_alive += 1
		if not king_alive or (rebels_alive == 0 and spy_alive == 0):
			is_game_over = true
			var own_role := str(generals_data.get(my_seat, {}).get("role", ""))
			var player_won := (not king_alive and rebels_alive > 0 and own_role == "REBEL") or (not king_alive and rebels_alive == 0 and spy_alive == 1 and own_role == "SPY") or (king_alive and rebels_alive == 0 and spy_alive == 0 and own_role in ["KING", "LOYALIST"])
			_show_victory_defeat_modal(player_won)
			return
	var dragon_alive = 0
	var phoenix_alive = 0

	for s_num in range(1, battle_seat_count + 1):
		var g = generals_data[s_num]
		if g["is_alive"]:
			if g["isDragon"]:
				dragon_alive += 1
			else:
				phoenix_alive += 1

	if dragon_alive == 0 or phoenix_alive == 0:
		is_game_over = true
		var player_won = (my_team_is_dragon and phoenix_alive == 0) or (not my_team_is_dragon and dragon_alive == 0)
		if pending_match_result.is_empty():
			var local_winner_label := "Đội Rồng" if phoenix_alive == 0 else "Đội Phượng"
			pending_match_result = {"matchId": "local:%d" % get_instance_id(), "isWinner": player_won, "winnerLabel": local_winner_label}
		_show_victory_defeat_modal(player_won)
		return

func _apply_match_entry_stake() -> void:
	# Trừ ngầm tối đa 1 sao ngay khi trận xếp hạng bắt đầu.
	if match_entry_stake_recorded or not AuthManager or not RankSystem:
		return
	var mode_id := "2v2"
	var room_id := ""
	if AppwriteMatchmaking and AppwriteMatchmaking.current_room is Dictionary:
		mode_id = str(AppwriteMatchmaking.current_room.get("modeId", "2v2"))
		room_id = str(AppwriteMatchmaking.current_room.get("roomId", ""))
	if mode_id != "2v2":
		return
	if not room_id.is_empty() and AuthManager.current_2v2_entry_stake_room_id == room_id:
		match_entry_stake_recorded = true
		match_entry_star_amount = int(AuthManager.current_2v2_entry_stake_amount)
		return

	var cur_rank_idx := int(AuthManager.current_2v2_rank_index)
	var cur_stars := int(AuthManager.current_2v2_stars)
	var cur_acc := int(AuthManager.current_2v2_accumulation_points)
	match_entry_star_amount = 1 if cur_stars > 0 or cur_rank_idx > 0 else 0
	var stake_res = RankSystem.process_match_result_adjusted(false, cur_rank_idx, cur_stars, cur_acc, -match_entry_star_amount, 0)
	AuthManager.current_2v2_rank_index = stake_res["rank_index"]
	AuthManager.current_2v2_stars = stake_res["stars"]
	AuthManager.current_2v2_accumulation_points = stake_res["accumulation_points"]
	if not room_id.is_empty():
		AuthManager.current_2v2_entry_stake_room_id = room_id
		AuthManager.current_2v2_entry_stake_amount = match_entry_star_amount
	match_entry_stake_recorded = true
	if AuthManager.has_method("save_profile_to_appwrite"):
		AuthManager.save_profile_to_appwrite(Callable(), true)


func _record_match_stats_from_action(action: Dictionary) -> void:
	if action == null or not (action is Dictionary) or action.is_empty():
		return
	var seq := int(action.get("actionSeq", action.get("seq", 0)))
	if seq > 0:
		if seen_match_stat_action_seqs.has(seq):
			return
		seen_match_stat_action_seqs[seq] = true
	var act_type := str(action.get("actionType", action.get("type", action.get("action", ""))))
	var atk_seat := int(action.get("casterSeat", action.get("seat", 0)))
	var vic_seat := int(action.get("targetSeat", 0))
	if act_type in ["DAMAGE_TAKEN", "NEAR_DEATH"]:
		var dmg := int(action.get("damage", 0))
		if atk_seat == my_seat and vic_seat != my_seat and dmg > 0:
			match_damage_dealt += dmg
		return
	if atk_seat == my_seat:
		if act_type == "DODGE_SUCCESS" and (atk_seat != vic_seat or str(action.get("defenseSkill", "")) == "Khiên Mây Bện"):
			return
		if act_type in [
			"PLAY_SLASH", "BORROW_SWORD_SLASH", "DAN_CAU_SLASH_CONFIRMED",
			"PLAY_PEACH", "PLAY_WINE", "TRAC_LAC_WINE", "CHUYEN_CHE_SLASH_SUCCESS", "EQUIP", "PLAY_KHO_NHUC_KE",
			"RECAST_IRON_CHAIN", "PLAY_IRON_CHAIN", "PLAY_THUY_TRIEU_RUT",
			"PLAY_MO_YEN_TIEC", "RECAST_HICH_TUONG_SI", "PLAY_MUON_GUOM_DIET_DICH",
			"PLAY_EX_NIHILO", "HARVEST_START", "PLAY_AOE", "PLAY_DUEL",
			"DELAYED_SCROLL_ATTACHED", "PLAY_SCROLL", "NULLIFY_PLAYED",
			"DODGE_PARTIAL", "DODGE_SUCCESS", "AOE_DEFENDED",
			"DUEL_RESPOND_PARTIAL", "DUEL_RESPOND", "RESCUE_SUCCESS", "RESCUE_ATTEMPT"
		]:
			network_cards_used_from_actions += 1

func _sync_match_stats_from_state(state: Dictionary) -> void:
	if state == null or not (state is Dictionary) or state.is_empty():
		return
	var stats_by_seat = null
	var result_dict = state.get("result", {})
	if result_dict is Dictionary and result_dict.get("statsBySeat") is Dictionary:
		stats_by_seat = result_dict.get("statsBySeat")
	elif state.get("matchStatsBySeat") is Dictionary:
		stats_by_seat = state.get("matchStatsBySeat")
	if stats_by_seat is Dictionary:
		var seat_stats = stats_by_seat.get(str(my_seat), stats_by_seat.get(my_seat, null))
		if seat_stats is Dictionary:
			server_match_player_stats = seat_stats.duplicate(true)
	var hist = state.get("actionHistory", [])
	if hist is Array:
		for item in hist:
			if item is Dictionary:
				_record_match_stats_from_action(item)

func _show_authoritative_match_result(state: Dictionary) -> void:
	if match_result_recorded:
		return
	battle_mode_id = str(state.get("modeId", battle_mode_id))
	_sync_match_stats_from_state(state)
	for player in state.get("players", []):
		var seat := int(player.get("seat", 0))
		if not generals_data.has(seat):
			continue
		var general: Dictionary = generals_data[seat]
		# A Rebel kill can also end the match immediately.  The final network
		# snapshot still contains the authoritative reward, so sync hand counts
		# (and the local hand) before showing the result modal.
		var final_hand_count := int(player.get("handCount", general.get("hand_count", 0)))
		general["hand_count"] = final_hand_count
		if is_instance_valid(general.get("avatar_node")):
			general["avatar_node"].update_hand_count(final_hand_count)
		if seat == my_seat and player.has("hand") and player.get("hand") is Array:
			_sync_player_hand_from_server(player.get("hand", []))
		general.hp = int(player.get("hp", general.hp))
		general.max_hp = int(player.get("maxHp", general.max_hp))
		general.is_alive = bool(player.get("isAlive", general.is_alive))
		var own_role := str(player.get("role", ""))
		if not own_role.is_empty():
			general.role = own_role
		if is_instance_valid(general.get("avatar_node")):
			general.avatar_node.update_hp(general.hp, general.max_hp, true)
			general.avatar_node.set_defeated(not general.is_alive)
	var result = state.get("result", {})
	if result is Dictionary and not result.is_empty():
		pending_match_result = result.duplicate(true)
	else:
		# Accept a final snapshot from the older server until Render is updated.
		var outcome := str(state.get("winningRole", ""))
		var team_label := ""
		for action in state.get("actionHistory", []):
			if action is Dictionary and str(action.get("type", "")) == "GAME_OVER":
				outcome = str(action.get("winningRole", outcome))
				team_label = str(action.get("winningTeam", ""))
		var own_role := str(generals_data.get(my_seat, {}).get("role", ""))
		var won := false
		if battle_mode_id.begins_with("dynasty_"):
			won = (outcome == "KING" and own_role in ["KING", "LOYALIST"]) or (outcome == "REBELS" and own_role == "REBEL") or (outcome == "SPY" and own_role == "SPY")
		else:
			won = (my_team_is_dragon and "Rồng" in team_label) or (not my_team_is_dragon and "Phượng" in team_label)
		pending_match_result = {
			"matchId": str(state.get("roomId", NetworkClient.room_id)), "isWinner": won,
			"winningRole": outcome, "winnerLabel": {"KING":"VUA và Trung Thần", "REBELS":"Phản Tặc", "SPY":"Nội Gián"}.get(outcome, team_label)
		}
	Engine.time_scale = 1.0
	ai_fast_forward_active = false
	is_game_over = true
	is_player_turn = false
	card_play_btn.hide()
	end_turn_btn.hide()
	hich_recast_btn.hide()
	for popup in [dodge_modal, rescue_modal, general_info_modal, iron_chain_modal, card_pick_modal, harvest_modal, drum_reveal_modal, doi_do_modal, muu_dinh_modal, phong_duyen_modal]:
		if is_instance_valid(popup):
			popup.hide()
	for entry in showcase_entries:
		if is_instance_valid(entry.get("node")):
			entry.node.queue_free()
	showcase_entries.clear()
	if is_instance_valid(showcase_center):
		showcase_center.hide()
	_show_victory_defeat_modal(bool(pending_match_result.get("isWinner", false)))

func _show_battle_opening() -> void:
	if has_meta("opening_shown"):
		return
	set_meta("opening_shown", true)
	AudioManager.play_sfx("sfx_opening", -3.0)
	if int(generals_data.get(my_seat, {}).get("hero_id", 0)) == 47:
		AudioManager.play_lobby_quote(47, 0)
		_add_log("Lý Thường Kiệt · " + HeroDatabase.get_hero_quotes(47)[0])
	var opening := Label.new()
	opening.text = "KHAI CHIẾN"
	opening.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	opening.mouse_filter = Control.MOUSE_FILTER_IGNORE
	opening.add_theme_font_size_override("font_size", 26)
	opening.add_theme_color_override("font_color", Color("#f7dd99"))
	opening.add_theme_constant_override("outline_size", 5)
	add_child(opening)
	opening.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	var cue := create_tween()
	cue.tween_interval(0.6)
	cue.tween_property(opening, "modulate:a", 0.0, 0.2)
	cue.tween_callback(opening.queue_free)

func _damage_leaders(stats: Dictionary) -> Array[int]:
	var leaders: Array[int] = []
	var best := 0
	for seat in range(1, battle_seat_count + 1):
		var row: Dictionary = stats.get(str(seat), stats.get(seat, {}))
		var damage := int(row.get("damageDealt", 0))
		if damage <= 0 or damage < best or not generals_data.has(seat):
			continue
		if damage > best:
			leaders.clear()
			best = damage
		leaders.append(seat)
	return leaders

func _result_label(parent: Node, text: String, font_size: int, color: Color) -> Label:
	var label := Label.new()
	label.text = text
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.add_theme_color_override("font_color", color)
	UIScaleManager.scale_node_font(label, font_size)
	parent.add_child(label)
	return label

func _show_victory_defeat_modal(is_win: bool) -> void:
	Engine.time_scale = 1.0
	ai_fast_forward_active = false
	if not is_instance_valid(victory_defeat_modal) or match_result_recorded:
		return
	match_result_recorded = true
	is_game_over = true
	var is_practice := (battle_mode_id == "practice_2v2")
	if pending_match_result.is_empty():
		var fallback_winner := ("Đội Rồng" if (my_team_is_dragon == is_win) else "Đội Phượng") if (not is_practice and not battle_mode_id.begins_with("dynasty_")) else ""
		pending_match_result = {"matchId":"local:%d" % get_instance_id(), "isWinner":is_win, "winnerLabel":fallback_winner}
	if NetworkClient:
		NetworkClient.clear_active_match()
	if is_instance_valid(exit_battle_btn):
		exit_battle_btn.hide()
	if is_instance_valid(battle_util_popup):
		battle_util_popup.queue_free()
	victory_defeat_modal.z_index = 1000
	victory_defeat_modal.show()
	var box := victory_defeat_modal.get_node("Dim/Box") as PanelContainer
	box.custom_minimum_size = Vector2(650, 440)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.045, 0.068, 0.12, 0.98)
	style.border_color = Color("#edcb64") if is_win else Color("#e57676")
	style.set_border_width_all(2)
	style.set_corner_radius_all(16)
	style.shadow_color = Color(style.border_color.r, style.border_color.g, style.border_color.b, 0.38)
	style.shadow_size = 24
	box.add_theme_stylebox_override("panel", style)
	var content := victory_defeat_modal.get_node("Dim/Box/Margin/VBox") as VBoxContainer
	for child in content.get_children():
		content.remove_child(child)
		child.queue_free()
	content.add_theme_constant_override("separation", 10)

	_result_label(content, "👑 CHIẾN THẮNG!" if is_win else "⚔️ THẤT BẠI", 26, style.border_color)
	var seat_stats: Dictionary = pending_match_result.get("statsBySeat", {})
	var leaders := _damage_leaders(seat_stats)
	if not leaders.is_empty():
		var honour := HBoxContainer.new()
		honour.alignment = BoxContainer.ALIGNMENT_CENTER
		content.add_child(honour)
		var names := PackedStringArray()
		for seat in leaders:
			names.append(generals_data[seat].name)
		var leader := leaders[0]
		if leaders.size() == 1:
			var picture := TextureRect.new()
			picture.custom_minimum_size = Vector2(60, 60)
			picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			picture.texture = generals_data[leader].avatar_node.portrait_rect.texture
			honour.add_child(picture)
		var damage: int = seat_stats.get(str(leader), seat_stats.get(leader, {})).damageDealt
		var credit := _result_label(honour, "%s · %d sát thương\n%s" % ["Gây nhiều sát thương nhất" if leaders.size() == 1 else "Đồng hạng sát thương", damage, ", ".join(names)], 15, Color("#f1d799"))
		if leaders.size() == 1:
			credit.custom_minimum_size.x = 250
		else:
			credit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var winner_label := str(pending_match_result.get("winnerLabel", ""))
	if is_practice:
		_result_label(content, "Đấu Tập 2v2 (Luyện tập cùng Máy • Không trừ Sao)", 13, Color("#8ee3ff"))
	elif not winner_label.is_empty():
		var faction_label := RichTextLabel.new()
		faction_label.bbcode_enabled = true
		faction_label.fit_content = true
		faction_label.scroll_active = false
		faction_label.text = "[center]%s chiến thắng[/center]" % DynastyRoleInfo.colorize(winner_label)
		UIScaleManager.scale_node_font(faction_label, 15, "normal_font_size")
		content.add_child(faction_label)

	if battle_mode_id.begins_with("dynasty_"):
		var role := str(generals_data.get(my_seat, {}).get("role", ""))
		_result_label(content, "Vai trò của bạn: %s" % DynastyRoleInfo.display_name(role), 15, DynastyRoleInfo.get_color(role))
	elif battle_mode_id == "2v2" and RankSystem and AuthManager:
		var rank_result := RankSystem.process_match_result_for_match(is_win, AuthManager.current_2v2_rank_index,
			AuthManager.current_2v2_stars, AuthManager.current_2v2_accumulation_points,
			match_entry_stake_recorded, match_entry_star_amount)
		var new_rank_idx: int = clampi(int(rank_result.rank_index), 0, RankSystem.RANK_DATA.size() - 1)
		var rank_info: Dictionary = RankSystem.RANK_DATA[new_rank_idx]
		var start_total_stars := AuthManager.current_2v2_rank_index * (RankSystem.STARS_PER_TIER + 1) + AuthManager.current_2v2_stars
		if match_entry_stake_recorded:
			start_total_stars += match_entry_star_amount
		var final_total_stars := new_rank_idx * (RankSystem.STARS_PER_TIER + 1) + int(rank_result.stars)
		var total_star_delta := final_total_stars - start_total_stars
		var rank_change := "Không đổi sao" if total_star_delta == 0 else (("+" if total_star_delta > 0 else "") + "%d sao" % total_star_delta)

		var rank_card := PanelContainer.new()
		var rc_sb := StyleBoxFlat.new()
		rc_sb.bg_color = Color(0.08, 0.11, 0.19, 0.94)
		rc_sb.border_color = Color(rank_info.get("color", Color.GOLD).r, rank_info.get("color", Color.GOLD).g, rank_info.get("color", Color.GOLD).b, 0.72)
		rc_sb.set_border_width_all(1)
		rc_sb.set_corner_radius_all(10)
		rc_sb.content_margin_left = 14
		rc_sb.content_margin_right = 14
		rc_sb.content_margin_top = 10
		rc_sb.content_margin_bottom = 10
		rank_card.add_theme_stylebox_override("panel", rc_sb)
		content.add_child(rank_card)

		var rc_hbox := HBoxContainer.new()
		rc_hbox.add_theme_constant_override("separation", 14)
		rc_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
		rank_card.add_child(rc_hbox)

		var emblem := TextureRect.new()
		emblem.custom_minimum_size = Vector2(62, 62)
		emblem.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		emblem.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		var icon_path := str(rank_info.get("icon_path", ""))
		if not icon_path.is_empty() and ResourceLoader.exists(icon_path):
			emblem.texture = load(icon_path)
		rc_hbox.add_child(emblem)

		var r_vbox := VBoxContainer.new()
		r_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		r_vbox.add_theme_constant_override("separation", 4)
		rc_hbox.add_child(r_vbox)

		var title_row := HBoxContainer.new()
		title_row.add_theme_constant_override("separation", 8)
		var rank_lbl := Label.new()
		rank_lbl.text = "%s • %s" % [str(rank_info.get("name", "")), rank_change]
		rank_lbl.add_theme_font_size_override("font_size", 15)
		rank_lbl.add_theme_color_override("font_color", rank_info.get("color", Color("#b9d9ff")))
		title_row.add_child(rank_lbl)
		if bool(rank_result.get("promoted", false)):
			var promo := Label.new()
			promo.text = "🎉 THĂNG HẠNG!"
			promo.add_theme_font_size_override("font_size", 13)
			promo.add_theme_color_override("font_color", Color("#ffd86b"))
			title_row.add_child(promo)
		elif bool(rank_result.get("demoted", false)):
			var demo := Label.new()
			demo.text = "⬇ XUỐNG HẠNG"
			demo.add_theme_font_size_override("font_size", 12)
			demo.add_theme_color_override("font_color", Color("#ff8a8a"))
			title_row.add_child(demo)
		r_vbox.add_child(title_row)

		var stars_row := HBoxContainer.new()
		stars_row.add_theme_constant_override("separation", 5)
		var cur_stars := int(rank_result.stars)
		for st_idx in range(RankSystem.STARS_PER_TIER):
			var st := Label.new()
			st.text = "★" if st_idx < cur_stars else "☆"
			st.add_theme_font_size_override("font_size", 16)
			st.add_theme_color_override("font_color", Color(1.0, 0.84, 0.22, 1.0) if st_idx < cur_stars else Color(0.42, 0.48, 0.58, 0.85))
			stars_row.add_child(st)
		var star_note := Label.new()
		var note_parts: Array[String] = []
		if match_entry_stake_recorded and match_entry_star_amount > 0:
			note_parts.append("Hoàn +%d sao cược" % match_entry_star_amount if is_win else "Đã trừ cược khi vào trận")
		if bool(rank_result.get("star_bonus_from_points", false)):
			note_parts.append("+1 sao thưởng đủ 100đ")
		if not note_parts.is_empty():
			star_note.text = "  (" + " • ".join(note_parts) + ")"
		star_note.add_theme_font_size_override("font_size", 11)
		star_note.add_theme_color_override("font_color", Color("#ffd875"))
		stars_row.add_child(star_note)
		r_vbox.add_child(stars_row)

		var acc_delta := RankSystem.WIN_ACCUMULATION_POINTS if is_win else RankSystem.LOSE_ACCUMULATION_POINTS
		var acc_bar := ProgressBar.new()
		acc_bar.custom_minimum_size = Vector2(0, 14)
		acc_bar.max_value = RankSystem.MAX_ACCUMULATION_POINTS
		acc_bar.value = int(rank_result.accumulation_points)
		acc_bar.show_percentage = false
		var ab_bg := StyleBoxFlat.new()
		ab_bg.bg_color = Color(0.04, 0.06, 0.10, 1.0)
		ab_bg.set_corner_radius_all(4)
		var ab_fg := StyleBoxFlat.new()
		ab_fg.bg_color = Color(0.95, 0.76, 0.24, 1.0)
		ab_fg.set_corner_radius_all(4)
		acc_bar.add_theme_stylebox_override("background", ab_bg)
		acc_bar.add_theme_stylebox_override("fill", ab_fg)
		r_vbox.add_child(acc_bar)

		var acc_lbl := Label.new()
		acc_lbl.text = "Điểm tích lũy: %d/100 (+%dđ)" % [int(rank_result.accumulation_points), acc_delta]
		acc_lbl.add_theme_font_size_override("font_size", 11)
		acc_lbl.add_theme_color_override("font_color", Color("#9fd9ff"))
		r_vbox.add_child(acc_lbl)

	# Quick Match Stats Summary strip
	var stats := _setup_victory_modal_stats()
	var stats_row := HBoxContainer.new()
	stats_row.alignment = BoxContainer.ALIGNMENT_CENTER
	stats_row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stats_row.add_theme_constant_override("separation", 10)
	for stat_pair in [
		["⚔️ Sát thương", "%d" % int(stats["dmg"])],
		["🃏 Lá đã dùng", "%d" % int(stats["played"])],
		["❤️ Máu cuối", "%d/%d" % [int(stats["hp"]), int(stats["max_hp"])]],
		["🛡️ Danh tướng", str(stats["hero_name"])]
	]:
		var sp := PanelContainer.new()
		sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		sp.custom_minimum_size = Vector2(126, 48)
		var ssb := StyleBoxFlat.new()
		ssb.bg_color = Color(0.08, 0.11, 0.18, 0.90)
		ssb.border_color = Color(0.32, 0.42, 0.58, 0.58)
		ssb.set_border_width_all(1)
		ssb.set_corner_radius_all(8)
		ssb.content_margin_left = 8
		ssb.content_margin_right = 8
		ssb.content_margin_top = 4
		ssb.content_margin_bottom = 4
		sp.add_theme_stylebox_override("panel", ssb)
		var svbox := VBoxContainer.new()
		svbox.alignment = BoxContainer.ALIGNMENT_CENTER
		svbox.add_theme_constant_override("separation", 1)
		var s_title := Label.new()
		s_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		s_title.text = stat_pair[0]
		s_title.add_theme_font_size_override("font_size", 10)
		s_title.add_theme_color_override("font_color", Color(0.68, 0.78, 0.92, 0.95))
		svbox.add_child(s_title)
		var s_val := Label.new()
		s_val.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		s_val.text = stat_pair[1]
		s_val.clip_text = true
		s_val.add_theme_font_size_override("font_size", 13)
		s_val.add_theme_color_override("font_color", Color(0.96, 0.97, 1.0, 1.0))
		svbox.add_child(s_val)
		sp.add_child(svbox)
		stats_row.add_child(sp)
	content.add_child(stats_row)

	var reward_silver := (30 if is_win else 15) if is_practice else int(pending_match_result.get("silver", 150 if is_win else 75))
	var reward_exp := (10 if is_win else 5) if is_practice else int(pending_match_result.get("exp", 20 if is_win else 12))
	_result_label(content, "🪙 +%d Bạc   •   ✨ +%d EXP" % [reward_silver, reward_exp], 19, Color("#ffdc75"))

	var btn_row := HBoxContainer.new()
	btn_row.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_row.add_theme_constant_override("separation", 14)
	content.add_child(btn_row)

	if is_practice:
		var replay_btn := Button.new()
		replay_btn.name = "PracticeReplayBtn"
		replay_btn.text = "🔄 ĐẤU LẠI VÁN MỚI"
		replay_btn.custom_minimum_size = Vector2(210, 48)
		UIScaleManager.scale_node_font(replay_btn, 14)
		replay_btn.pressed.connect(_on_practice_replay_clicked)
		btn_row.add_child(replay_btn)

	elif battle_mode_id in ["2v2", "dynasty_5", "dynasty_8"]:
		var next_match := Button.new()
		next_match.text = "Tìm trận tiếp"
		next_match.custom_minimum_size = Vector2(180, 48)
		next_match.pressed.connect(_on_return_home_clicked.bind(true))
		btn_row.add_child(next_match)

	var claim_button := Button.new()
	claim_button.name = "ClaimRewardBtn"
	claim_button.text = "🏠 NHẬN THƯỞNG VỀ TRANG CHỦ"
	claim_button.custom_minimum_size = Vector2(280, 48)
	UIScaleManager.scale_node_font(claim_button, 15)
	claim_button.pressed.connect(_on_return_home_clicked)
	btn_row.add_child(claim_button)
	claim_button.grab_focus()
	if not AudioManager.reduced_motion:
		var reveal := content.create_tween().set_parallel(true)
		for detail in content.get_children():
			if detail != content.get_child(0) and detail != btn_row:
				detail.modulate.a = 0.0
				reveal.tween_property(detail, "modulate:a", 1.0, 0.18).set_delay(0.22)
		victory_defeat_modal.gui_input.connect(func(event: InputEvent):
			if reveal.is_valid() and ((event is InputEventMouseButton and event.pressed) or (event is InputEventScreenTouch and event.pressed)):
				reveal.custom_step(1.0)
		)

	if AuthManager and not AuthManager.disable_session_save:
		_claim_match_reward()
	if is_win:
		AudioManager.play_victory()
		if int(generals_data.get(my_seat, {}).get("hero_id", 0)) == 47:
			AudioManager.play_lobby_quote(47, 3)
			_add_log("Lý Thường Kiệt · " + HeroDatabase.get_hero_quotes(47)[3])
	else:
		AudioManager.play_defeat()

func _claim_match_reward() -> bool:
	if pending_match_result.is_empty() or not AuthManager:
		return false
	return AuthManager.claim_match_reward(pending_match_result, battle_mode_id, match_entry_stake_recorded, match_entry_star_amount)

func _on_return_home_clicked(play_next := false) -> void:
	if not is_inside_tree() or is_queued_for_deletion():
		return
	Engine.time_scale = 1.0
	ai_fast_forward_active = false
	_claim_match_reward()
	if NetworkClient:
		NetworkClient.return_battle_mode = battle_mode_id
		NetworkClient.queue_next_match = play_next
		NetworkClient.clear_active_match()
		NetworkClient.room_id = ""
	get_tree().change_scene_to_file("res://scenes/home.tscn")

func _exit_tree() -> void:
	AudioManager.stop_battle_voice()
	Engine.time_scale = 1.0
	ai_fast_forward_active = false

func _is_ai_controller() -> bool:
	var lowest_human_seat = 99
	for s in range(1, battle_seat_count + 1):
		if generals_data.has(s):
			var g = generals_data[s]
			if g.get("is_alive", false) and not g.get("isAI", false) and s < lowest_human_seat:
				lowest_human_seat = s
	if lowest_human_seat == 99:
		return true
	return (my_seat == lowest_human_seat)

func _start_turn(seat_num: int) -> void:
	if is_game_over:
		return
	if is_network_mode:
		return
	_update_dead_exit_button_visibility()
	var is_first_turn := turn_generation == 0
	turn_generation += 1
	_reset_ai_turn_watchdog()

	# Skip dead generals
	var g = generals_data[seat_num]
	if not g["is_alive"]:
		_next_turn()
		return

	current_turn_seat = seat_num
	local_turn_dealt_damage = false
	local_turn_damage_dealt_amount = 0
	lap_lang_triggered_this_turn = false
	g["used_trieu_dang_this_turn"] = false
	var reset_used_keys := g.get("used_skills_keys", []) as Array
	reset_used_keys.erase("HungSuc")
	g["used_skills_keys"] = reset_used_keys
	slashes_used_this_turn = 0
	local_van_an_uses = 0
	doi_do_used_this_turn = false
	muu_dinh_used_this_turn = false
	g["than_chinh_bonus_used"] = false
	g["extra_slash_limit"] = 0
	g["than_chinh_slash_bonus"] = false
	is_using_trac_lac = false
	g["thai_binh_buff"] = 0
	g["hoi_ho_shield_active"] = false
	g["used_slash_in_own_turn"] = false
	g["is_wine_buff_active"] = false
	g["wine_used_this_turn"] = false
	if seat_num == my_seat:
		is_wine_buff_active = false
		wine_used_this_turn = false
	is_discard_phase = false
	cards_to_discard_count = 0
	var turn_role := DynastyRoleInfo.display_name(str(g.get("role", ""))) if int(g.get("seat", 0)) == my_seat or str(g.get("role", "")) == "KING" else "?"
	_add_log("📜 [LƯỢT %d] Tướng %s (%s) bước vào lượt chiến đấu." % [seat_num, g["name"], turn_role])

	_set_action_clock(seat_num, 40, "Ra bài")

	# GIAI ĐOẠN PHÁN XÉT (JUDGEMENT PHASE)
	# 1. Đại Hồng Thủy
	if g.get("has_dai_hong_thuy", g.get("has_lightning", false)):
		await _handle_dai_hong_thuy_judgement(seat_num)
		if not g["is_alive"] or is_game_over:
			_next_turn()
			return

	# 2. Cắt Đường Lương (Supply Shortage)
	var skip_draw_phase = false
	if g.get("has_cat_luong", false):
		skip_draw_phase = await _handle_supply_shortage_judgement(seat_num)
		if not g["is_alive"] or is_game_over:
			_next_turn()
			return

	# 3. Trầm Ảo Sa Bẫy (Acedia)
	var skip_play_phase = false
	if g.get("has_tram_ao", false):
		skip_play_phase = await _handle_acedia_judgement(seat_num)
		if not g["is_alive"] or is_game_over:
			_next_turn()
			return

	# Draw Phase
	var extra_thai_binh = 0
	var extra_tien_phong := 0
	var extra_nhiep_chinh := 0
	var extra_cuong_ky := 0
	var is_hero_first_turn := int(g.get("turns_taken", 0)) == 0
	g["turns_taken"] = int(g.get("turns_taken", 0)) + 1
	if not skip_draw_phase and _hero_has_skill(g, "tien_phong") and is_hero_first_turn:
		extra_tien_phong = 2
		if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			g["avatar_node"].show_skill_banner("TIÊN PHONG", 2.0, true)
		_add_log("🐎 %s kích hoạt [Tiên Phong], lượt đầu tiên được rút thêm 2 lá bài!" % g["name"])

	if not skip_draw_phase and (_hero_has_skill(g, "thai_binh") or _hero_has_skill(g, "thai_binh_ly_cong_uan")):
		var no_one_lost_2_hp = true
		for s in range(1, battle_seat_count + 1):
			if generals_data.has(s) and generals_data[s].get("is_alive", false):
				var p_hp = int(generals_data[s].get("hp", 0))
				var p_max = int(generals_data[s].get("max_hp", 4))
				if p_max - p_hp >= 2:
					no_one_lost_2_hp = false
					break
		if no_one_lost_2_hp:
			extra_thai_binh = 2
			g["thai_binh_buff"] = 2
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].show_skill_banner("THÁI BÌNH", 2.0, true)
			_add_log("🕊️ %s kích hoạt [Thái Bình], không ai mất từ 2 Máu trở lên nên rút thêm 2 lá và giới hạn giữ bài +2 lượt này." % g["name"])

	if not skip_draw_phase and _hero_has_skill(g, "nhiep_chinh_y_lan"):
		extra_nhiep_chinh = 1
	if not skip_draw_phase and _hero_has_skill(g, "cuong_ky") and not str(g.get("equipped_weapon", "")).is_empty() and not str(g.get("equipped_armor", "")).is_empty():
		extra_cuong_ky = 1

	var extra_luc_dich := 0
	if not skip_draw_phase and _hero_has_skill(g, "luc_dich"):
		var eq_count: int = _get_local_equipment_cards_for_song_cung(g).size()
		extra_luc_dich = clampi(4 - eq_count, 0, 4)
		if extra_luc_dich > 0:
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].show_skill_banner("LỰC ĐỊCH", 2.0, true)
			_add_log("💪 %s kích hoạt [Lực Địch], chưa mang %d ô Trang bị nên rút thêm %d lá bài." % [g["name"], extra_luc_dich, extra_luc_dich])

	var last_drawn_count := 0
	if not skip_draw_phase:
		var base_draw_count := (2 if _is_dynasty_battle() else 1) if is_first_turn else 2
		var draw_cards_count = base_draw_count + extra_thai_binh + extra_luc_dich + extra_tien_phong + extra_nhiep_chinh + extra_cuong_ky
		last_drawn_count = draw_cards_count
		for k in range(draw_cards_count):
			var card_info = _draw_card_from_pile()
			if g["isPlayer"]:
				_add_card_to_player_hand(card_info)
			else:
				g["hand_cards"].append(card_info)
				g["hand_count"] = g["hand_cards"].size()
		g["avatar_node"].update_hand_count(g["hand_count"])
	else:
		_add_log("🌾 [CẮT ĐƯỜNG LƯƠNG] %s bị tước quyền rút 2 lá bài lượt này!" % g["name"])

	# Play Phase
	if skip_play_phase:
		_add_log("🕸️ [TRẦM ẢO SA BẪY] %s bị phong ấn, mất lượt ra bài!" % g["name"])
		await get_tree().create_timer(1.2).timeout
		if not is_network_mode and not is_game_over and _hero_has_skill(g, "phong_duyen") and int(g.get("hp", 0)) < int(g.get("max_hp", 4)):
			await _resolve_local_phong_duyen(seat_num)
		_next_turn()
		return

	# PHÂN LUỒNG: NGƯỜI THẬT CỤC BỘ vs NGƯỜI THẬT TỪ XA vs BOT AI
	if g["isPlayer"]:
		# 1. Người chơi tại máy: Điều khiển tự do, 40 giây
		is_player_turn = true
		current_turn_timer = 40.0
		turn_indicator.text = "⏳ LƯỢT CỦA BẠN (40s)"
		end_turn_btn.visible = true
		card_play_btn.visible = false
		desc_text.text = ("💡 Lượt của bạn: Rút %d lá bài. Hãy chọn bài trên tay và mục tiêu để tấn công!" % last_drawn_count) if not skip_draw_phase else "🌾 Bạn bị [Cắt Đường Lương] tước quyền rút bài lượt này!"
	elif not g["isAI"]:
		# 2. Người thật từ xa qua mạng: Chờ đủ 40s, không để AI đánh hộ!
		is_player_turn = false
		end_turn_btn.visible = false
		card_play_btn.visible = false
		turn_indicator.text = "⏳ LƯỢT %s (GHẾ %d) - ĐANG CHỜ RA BÀI (40s)" % [g["name"], seat_num]
		desc_text.text = ""
		_execute_remote_player_turn(seat_num)
	else:
		# 3. Bot máy (AI): Chỉ Client là AI Controller (chủ phòng / lowest human seat) mới tính toán và phát sóng
		is_player_turn = false
		end_turn_btn.visible = false
		card_play_btn.visible = false
		if _is_ai_controller():
			_arm_ai_turn_watchdog(seat_num)
			turn_indicator.text = "🤖 Lượt của %s (Máy)..." % g["name"]
			desc_text.text = ""
			_execute_ai_turn(seat_num)
		else:
			turn_indicator.text = "⏳ LƯỢT %s (MÁY) - CHỜ ĐIỀU PHỐI..." % g["name"]
			desc_text.text = "⏳ Đang đồng bộ lượt máy của %s từ chủ phòng..." % g["name"]
			_execute_remote_player_turn(seat_num)

func _execute_remote_player_turn(remote_seat: int) -> void:
	if is_network_mode:
		return
	var g = generals_data[remote_seat]
	remote_turn_timer = 40.0
	is_remote_turn_active = true

	_add_log("👉 Đang chờ người chơi %s (Ghế %d) ra bài..." % [g["name"], remote_seat])

	while is_remote_turn_active and remote_turn_timer > 0.0 and not is_game_over:
		await get_tree().create_timer(0.2).timeout
		remote_turn_timer -= 0.2
		var sec = max(0, int(ceil(remote_turn_timer)))
		turn_indicator.text = "⏳ LƯỢT %s (GHẾ %d) - %ds..." % [g["name"], remote_seat, sec]

	is_remote_turn_active = false
	if remote_turn_timer <= 0:
		_add_log("⏰ Hết 40s thời gian lượt của %s." % g["name"])
	await get_tree().create_timer(0.5).timeout
	_next_turn()

func _handle_remote_card_play(caster_seat: int, card_id: String, target_seat: int, played_card: Dictionary = {}, display_name: String = "", target_seats: Array = [], decrement_hand: bool = true, resolve_reaction: bool = true) -> void:
	if not generals_data.has(caster_seat):
		return
	var caster = generals_data[caster_seat]
	if decrement_hand:
		caster["hand_count"] = max(0, caster["hand_count"] - 1)
		caster["avatar_node"].update_hand_count(caster["hand_count"])
	var used_card = played_card.duplicate()
	var explicit_card_name = display_name.strip_edges()
	if explicit_card_name.is_empty():
		explicit_card_name = str(used_card.get("name", used_card.get("cardName", ""))).strip_edges()
	if explicit_card_name.is_empty():
		explicit_card_name = _get_card_display_name(used_card)
	if str(used_card.get("name", "")).strip_edges().is_empty() and not explicit_card_name.is_empty():
		used_card["name"] = explicit_card_name

	# Resolve by canonical ID first. A substring check such as `"do" in
	# "D80_VK_S7_DoanDao"` would otherwise render Đoản Đao as Đỡ.
	var card_name = _get_card_display_name(used_card)
	if card_name.is_empty() or card_name == card_id:
		card_name = _get_friendly_card_name(card_id)
	if card_name.is_empty() or card_name == card_id:
		card_name = explicit_card_name if not explicit_card_name.is_empty() else card_id
	if card_name in ["Giặc Tới", "Mưa Tên Liên Châu"]:
		_play_smart_card_rays(card_name, caster_seat, _get_aoe_ray_targets(caster_seat))
	elif target_seat > 0 and card_name in ["Huyết Chiến", "Bãi Cọc Bạch Đằng", "Đột Kích Trộm Lương", "Vườn Không Nhà Trống", "Cắt Đường Lương", "Trầm Ảo Sa Bẫy", "Thủy Triều Rút"]:
		_play_smart_card_rays(card_name, caster_seat, [target_seat])
	elif card_name == "Xích Tâm Tỏa" and not target_seats.is_empty():
		_play_smart_card_rays(card_name, caster_seat, target_seats)

	if card_name == "Bánh Chưng":
		recent_heal_seats[caster_seat] = Time.get_ticks_msec()
		if not is_network_mode:
			caster["hp"] = min(caster["max_hp"], caster["hp"] + 1)
			caster["avatar_node"].update_hp(caster["hp"], caster["max_hp"])
		_play_card_voice(card_name, caster_seat)
		_animate_showcase_card(card_name, "%s dùng [Bánh Chưng] hồi 1 Máu!" % caster["name"], used_card)
		_add_log("🍲 %s dùng [Bánh Chưng] hồi 1 Máu." % caster["name"])
	elif card_name == "Hủ Rượu":
		caster["is_wine_buff_active"] = true
		caster["wine_used_this_turn"] = true
		_play_card_voice("Hủ Rượu", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s uống Hủ Rượu (+1 Sát Thương)!" % caster["name"], used_card)
		_add_log("🍶 %s đã uống [Hủ Rượu]!" % caster["name"])
	elif _is_dai_hong_thuy_name(card_name):
		caster["has_dai_hong_thuy"] = true
		caster["dai_hong_thuy_caster_seat"] = caster_seat
		caster["has_lightning"] = true # Legacy state alias.
		if caster.has("avatar_node") and is_instance_valid(caster["avatar_node"]):
			caster["avatar_node"].set_delayed_trick("dai_hong_thuy", true)
		_play_card_voice("Đại Hồng Thủy", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card("Đại Hồng Thủy", "%s đặt [Đại Hồng Thủy] vào khu phán xét!" % caster["name"], used_card)
		_add_log("🌊 %s đã tự gắn [Đại Hồng Thủy] vào khu phán xét!" % caster["name"])
	elif card_name == "Giặc Tới":
		_play_card_voice("Giặc Tới", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card("Giặc Tới", "%s phát động [Giặc Tới]!" % caster["name"], used_card)
		_add_log("🪵 %s phát động [Giặc Tới]! Toàn bộ người chơi khác phải đánh 1 Trảm." % caster["name"])
		if not is_network_mode:
			_execute_aoe_attack(caster_seat, "Giặc Tới", "Trảm")
	elif card_name == "Bãi Cọc Bạch Đằng":
		if target_seat > 0 and generals_data.has(target_seat):
			var trap_target = generals_data[target_seat]
			if _hero_has_skill(trap_target, "thuy_chien"):
				_add_log("🛡️ %s có kỹ năng [Thủy Chiến], miễn nhiễm hoàn toàn với Bãi Cọc Bạch Đằng!" % trap_target["name"])
			else:
				trap_target["has_bai_coc"] = true
				trap_target["bai_coc_caster_seat"] = caster_seat
				if trap_target.has("avatar_node") and is_instance_valid(trap_target["avatar_node"]):
					trap_target["avatar_node"].set_delayed_trick("bai_coc", true)
				AudioManager.play_skill()
				_animate_showcase_card(card_name, "%s gài [Bãi Cọc Bạch Đằng] lên mục tiêu!" % caster["name"], used_card)
				_add_log("🪵 %s gài [Bãi Cọc Bạch Đằng] lên %s!" % [caster["name"], trap_target["name"]])
	elif card_name == "Mưa Tên Liên Châu":
		_play_card_voice("Mưa Tên Liên Châu", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card("Mưa Tên Liên Châu", "%s phát động [Mưa Tên Liên Châu]!" % caster["name"], used_card)
		_add_log("🏹 %s phát động [Mưa Tên Liên Châu]! Toàn bộ người chơi khác phải đánh 1 Đỡ." % caster["name"])
		if not is_network_mode:
			_execute_aoe_attack(caster_seat, "Mưa Tên Liên Châu", "Đỡ")
	elif card_name == "Huyết Chiến":
		if target_seat > 0 and generals_data.has(target_seat):
			var tgt_duel = generals_data[target_seat]
			_play_card_voice("Huyết Chiến", caster_seat)
			AudioManager.play_slash()
			_animate_showcase_card("Huyết Chiến", "%s huyết chiến %s!" % [caster["name"], tgt_duel["name"]], used_card)
			_add_log("⚔️ %s phát động [Huyết Chiến] lên %s!" % [caster["name"], tgt_duel["name"]])
			if not is_network_mode:
				_execute_duel(caster_seat, target_seat)
	elif card_name == "Mở Kho Cứu Tế":
		_play_card_voice("Mở Kho Cứu Tế", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card("Mở Kho Cứu Tế", "%s phát động [Mở Kho Cứu Tế]!" % caster["name"], used_card)
		_add_log("🌾 %s phát động [Mở Kho Cứu Tế]! Mở kho phát lương cho toàn bàn." % caster["name"])
		if not is_network_mode:
			_execute_harvest(caster_seat)
	elif card_name == "Thủy Triều Rút":
		_play_card_voice("Thủy Triều Rút", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s dùng [Thủy Triều Rút]!" % caster["name"], used_card)
		_add_log("🌊 %s dùng [Thủy Triều Rút]." % caster["name"])
	elif card_name == "Mượn Gươm Diệt Địch":
		_play_card_voice("Mượn Gươm Diệt Địch", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s dùng [Mượn Gươm Diệt Địch]!" % caster["name"], used_card)
		_add_log("🗡️ %s dùng [Mượn Gươm Diệt Địch]." % caster["name"])
	elif card_name == "Mở Yến Tiệc":
		_play_card_voice("Mở Yến Tiệc", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s mở [Mở Yến Tiệc]!" % caster["name"], used_card)
		_add_log("🍽️ %s mở [Mở Yến Tiệc]." % caster["name"])
	elif card_name == "Hịch Tướng Sĩ":
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s phát [Hịch Tướng Sĩ]!" % caster["name"], used_card)
		_add_log("📣 %s phát [Hịch Tướng Sĩ]." % caster["name"])
	elif card_name == "Trống Đồng Đông Sơn":
		caster["equipped_treasure"] = card_name
		if caster.has("avatar_node") and is_instance_valid(caster["avatar_node"]):
			var drum_suit = _get_suit_icon(str(used_card.get("suit", "")))
			var drum_rank = _format_rank(used_card.get("rank", 0)) if int(used_card.get("rank", 0)) > 0 else ""
			caster["avatar_node"].set_equipment("treasure", card_name, (drum_suit + drum_rank).strip_edges())
			caster["avatar_node"].set_skill("🥁 ĐIỂM TRỐNG" if caster_seat == my_seat else "")
		_play_card_voice("Trống Đồng Đông Sơn", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s trang bị [Trống Đồng Đông Sơn]!" % caster["name"], used_card)
		_add_log("🥁 %s trang bị [Trống Đồng Đông Sơn]." % caster["name"])
	elif card_name == "Dụng Binh Như Thần":
		if not is_network_mode:
			var draw_num = 3 if caster.get("hero_id", 0) == 68 else 2
			caster["hand_count"] += draw_num
			caster["avatar_node"].update_hand_count(caster["hand_count"])
		_play_card_voice("Dụng Binh Như Thần", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card("Dụng Binh Như Thần", "%s dùng [Dụng Binh Như Thần] rút bài!" % caster["name"], used_card)
		_add_log("📜 %s dùng [Dụng Binh Như Thần]!" % caster["name"])
	elif card_name == "Đột Kích Trộm Lương":
		if target_seat > 0 and generals_data.has(target_seat):
			var tgt_d = generals_data[target_seat]
			if not is_network_mode:
				if target_seat == my_seat and hand_container.get_child_count() > 0:
					var stolen_c = hand_container.get_child(hand_container.get_child_count() - 1)
					_discard_player_card(stolen_c)
				elif tgt_d["equipped_weapon"] != "":
					tgt_d["equipped_weapon"] = ""
					tgt_d["avatar_node"].set_equipment("weapon", "", "")
				elif tgt_d["equipped_armor"] != "":
					tgt_d["equipped_armor"] = ""
					tgt_d["avatar_node"].set_equipment("armor", "", "")
				else:
					tgt_d["hand_count"] = max(0, tgt_d["hand_count"] - 1)
					tgt_d["avatar_node"].update_hand_count(tgt_d["hand_count"])
				caster["hand_count"] += 1
				caster["avatar_node"].update_hand_count(caster["hand_count"])
			_play_card_voice("Đột Kích Trộm Lương", caster_seat)
			AudioManager.play_skill()
			_animate_showcase_card("Đột Kích Trộm Lương", "%s cướp 1 lá của %s!" % [caster["name"], tgt_d["name"]], used_card)
			_add_log("🗡️ %s dùng [Đột Kích Trộm Lương] cướp bài của %s!" % [caster["name"], tgt_d["name"]])
	elif card_name in ["Vườn Không Nhà Trống", "Diệu Kế Phá Mưu"]:
		if target_seat > 0 and generals_data.has(target_seat):
			var tgt_v = generals_data[target_seat]
			if not is_network_mode:
				if target_seat == my_seat and hand_container.get_child_count() > 0:
					var rem_c = hand_container.get_child(hand_container.get_child_count() - 1)
					_discard_player_card(rem_c)
				elif tgt_v["equipped_weapon"] != "":
					tgt_v["equipped_weapon"] = ""
					tgt_v["avatar_node"].set_equipment("weapon", "", "")
				elif tgt_v["equipped_armor"] != "":
					tgt_v["equipped_armor"] = ""
					tgt_v["avatar_node"].set_equipment("armor", "", "")
				else:
					tgt_v["hand_count"] = max(0, tgt_v["hand_count"] - 1)
					tgt_v["avatar_node"].update_hand_count(tgt_v["hand_count"])
			_play_card_voice(card_name, caster_seat)
			AudioManager.play_skill()
			_animate_showcase_card(card_name, "%s phá hủy 1 lá của %s!" % [caster["name"], tgt_v["name"]], used_card)
			_add_log("🌾 %s dùng [%s] phá hủy 1 lá bài của %s!" % [caster["name"], card_name, tgt_v["name"]])
	elif card_name in ["Kiếm Thuận Thiên", "Song Cung Mường Nhạ", "Nỏ Thần Kim Quy", "Trường Đao Nam Sơn", "Thương Ngâu Lãng Bạc", "Súng Thần Công Hồ Triều", "Hỏa Mai Tây Sơn", "Liêm Đao Đống Đa", "Đoản Đao Lam Sơn"]:
		caster["equipped_weapon"] = card_name
		caster["avatar_node"].set_equipment("weapon", card_name, "")
		_play_card_voice(card_name, caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s trang bị vũ khí [%s]!" % [caster["name"], card_name], used_card)
		_add_log("🗡️ %s trang bị Vũ Khí: [%s]!" % [caster["name"], card_name])
	elif card_name in ["Giáp Đồng Sơn Vi", "Khiên Mây Bện", "Áo Bào Hoàng Tộc", "Giáp Tây Sơn"]:
		caster["equipped_armor"] = card_name
		if card_name == "Áo Bào Hoàng Tộc": caster["ao_bao_charges"] = 2
		caster["avatar_node"].set_equipment("armor", card_name, "")
		_play_card_voice(card_name, caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s trang bị áo giáp [%s]!" % [caster["name"], card_name], used_card)
		_add_log("🛡️ %s trang bị Áo Giáp: [%s]!" % [caster["name"], card_name])
	elif "Voi Chiến" in card_name or "Ngựa Trắng" in card_name or card_name in ["Voi Chiến Đại Việt", "Ngựa Trắng Thuần Nông", "Thuyền Bạch Đằng"]:
		var slot_m = "def_horse" if "Voi Chiến" in card_name else "off_horse"
		caster["equipped_" + slot_m] = card_name
		if caster.has("avatar_node") and is_instance_valid(caster["avatar_node"]):
			caster["avatar_node"].set_equipment(slot_m, card_name, "")
		_play_card_voice(card_name, caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card(card_name, "%s trang bị [%s]!" % [caster["name"], card_name], used_card)
		_add_log("🐎 %s trang bị Chiến Mã: [%s]!" % [caster["name"], card_name])
	elif card_name == "Xích Tâm Tỏa":
		_play_card_voice(card_name, caster_seat)
		AudioManager.play_skill()
		var chain_targets: Array = []
		for raw_target in target_seats:
			var chain_seat = int(raw_target)
			if chain_seat > 0 and not chain_targets.has(chain_seat):
				chain_targets.append(chain_seat)
		if chain_targets.is_empty():
			var card_targets = used_card.get("targetSeats", [])
			if card_targets is Array:
				for raw_target in card_targets:
					var chain_seat = int(raw_target)
					if chain_seat > 0 and not chain_targets.has(chain_seat):
						chain_targets.append(chain_seat)
		if chain_targets.is_empty() and target_seat > 0:
			chain_targets.append(target_seat)
		for chain_seat in chain_targets:
			if not generals_data.has(chain_seat):
				continue
			var tgt_x = generals_data[chain_seat]
			tgt_x["is_chained"] = !tgt_x.get("is_chained", false)
			if tgt_x.has("avatar_node") and is_instance_valid(tgt_x["avatar_node"]):
				tgt_x["avatar_node"].set_chained(tgt_x["is_chained"])
		_animate_showcase_card(card_name, "%s dùng [Xích Tâm Tỏa]!" % caster["name"], used_card)
		_add_log("⛓️ %s dùng [Xích Tâm Tỏa]!" % caster["name"])
	elif card_name == "Cắt Đường Lương" or card_id.contains("catluong"):
		if target_seat > 0 and generals_data.has(target_seat):
			var tgt_c = generals_data[target_seat]
			tgt_c["has_cat_luong"] = true
			if tgt_c.has("avatar_node") and is_instance_valid(tgt_c["avatar_node"]):
				tgt_c["avatar_node"].set_delayed_trick("supply_shortage", true)
		_play_card_voice("Cắt Đường Lương", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card("Cắt Đường Lương", "%s đặt [Cắt Đường Lương] lên đối thủ!" % caster["name"], used_card)
		_add_log("🌾 %s đặt [Cắt Đường Lương] vào khu phán xét của Ghế %d!" % [caster["name"], target_seat])
	elif card_name == "Trầm Ảo Sa Bẫy" or card_id.contains("tramao"):
		if target_seat > 0 and generals_data.has(target_seat):
			var tgt_t = generals_data[target_seat]
			tgt_t["has_tram_ao"] = true
			if tgt_t.has("avatar_node") and is_instance_valid(tgt_t["avatar_node"]):
				tgt_t["avatar_node"].set_delayed_trick("acedia", true)
		_play_card_voice("Trầm Ảo Sa Bẫy", caster_seat)
		AudioManager.play_skill()
		_animate_showcase_card("Trầm Ảo Sa Bẫy", "%s đặt [Trầm Ảo Sa Bẫy] lên đối thủ!" % caster["name"], used_card)
		_add_log("🕸️ %s đặt [Trầm Ảo Sa Bẫy] vào khu phán xét của Ghế %d!" % [caster["name"], target_seat])
	elif target_seat > 0 and generals_data.has(target_seat):
		var tgt = generals_data[target_seat]
		var cached_wine_buff = bool(caster.get("is_wine_buff_active", false))
		var used_wine = bool(used_card.get("isWineBuff", false)) or cached_wine_buff
		var slash_damage = _get_effect_damage(used_card)
		if slash_damage <= 1 and cached_wine_buff:
			slash_damage = 2
		caster["is_wine_buff_active"] = false
		var elem = "NORMAL"
		if "Hỏa" in card_name: elem = "FIRE"
		elif "Thủy" in card_name or "Lôi" in card_name: elem = "WATER" # Accept old card names.
		var is_tien_thoai = used_card.has("tienThoaiConvert") and used_card["tienThoaiConvert"] is Dictionary
		if not is_tien_thoai and (caster.get("hero_id", -1) == 47 or _hero_has_skill(caster, "tien_thoai")):
			if used_card.get("originalCardName", "") == "Đỡ" or str(used_card.get("name", "")) == "Đỡ":
				is_tien_thoai = true
				used_card["tienThoaiConvert"] = {"from": "Đỡ", "to": "Trảm"}

		if is_tien_thoai:
			var conv = used_card.get("tienThoaiConvert", {"from": "Đỡ", "to": "Trảm"})
			var from_c = str(conv.get("from", "Đỡ"))
			var to_c = str(conv.get("to", "Trảm"))
			_animate_tien_thoai_morph(caster_seat, from_c, to_c, used_card)
			_add_log("⚡ [TIẾN THOÁI] %s dùng [%s] như [%s]%s lên %s (Ghế %d)." % [
				caster["name"],
				from_c,
				to_c,
				" (kèm Hủ Rượu: +1 Sát Thương)" if used_wine else "",
				tgt["name"],
				target_seat
			])
		else:
			_play_card_voice(card_name, caster_seat)
			AudioManager.play_slash()
			_animate_showcase_card(card_name, "%s dùng [%s] tấn công %s!" % [caster["name"], card_name, tgt["name"]], used_card, -1.0, caster_seat)
			_add_log("⚔️ %s dùng [%s]%s lên %s (Ghế %d)." % [caster["name"], card_name, " (kèm Hủ Rượu: +1 Sát Thương)" if used_wine else "", tgt["name"], target_seat])
		_play_smart_card_rays(card_name, caster_seat, [target_seat])
		if resolve_reaction:
			_handle_slash_attack(caster_seat, target_seat, slash_damage, elem, str(used_card.get("suit", "")))

func _is_dynasty_battle() -> bool:
	return battle_mode_id.begins_with("dynasty_")

func _ai_is_enemy_seat(ai_seat: int, target_seat: int) -> bool:
	if ai_seat == target_seat or not generals_data.has(target_seat):
		return false
	var ai_gen: Dictionary = generals_data.get(ai_seat, {})
	var target: Dictionary = generals_data.get(target_seat, {})
	if not _is_dynasty_battle():
		return bool(target.get("isDragon", false)) != bool(ai_gen.get("isDragon", false))
	var ai_role := str(ai_gen.get("role", ""))
	var target_role := str(target.get("role", ""))
	if ai_role == "" or target_role == "":
		return bool(target.get("isDragon", false)) != bool(ai_gen.get("isDragon", false))
	if ai_role == "REBEL":
		return target_role != "REBEL"
	if ai_role in ["KING", "LOYALIST"]:
		return target_role not in ["KING", "LOYALIST"]
	# The spy has no permanent ally and must eventually eliminate every role.
	return true

func _ai_target_role_score(ai_seat: int, target_seat: int, purpose: String = "attack") -> float:
	if not generals_data.has(ai_seat) or not generals_data.has(target_seat):
		return -INF
	var target: Dictionary = generals_data[target_seat]
	if not target.get("is_alive", false) or not _ai_is_enemy_seat(ai_seat, target_seat):
		return -INF
	var score := 0.0
	var hp := int(target.get("hp", 0))
	var max_hp := maxi(1, int(target.get("max_hp", 4)))
	var hand_count := int(target.get("hand_count", target.get("hand_cards", []).size()))
	score += float(max_hp - hp) * 45.0
	score += float(target.get("equipment_cards", []).size()) * (55.0 if purpose == "disrupt" else 18.0)
	if hp <= 1:
		score += 1000.0
	if not _is_dynasty_battle():
		return score
	var ai_role := str(generals_data[ai_seat].get("role", ""))
	var target_role := str(target.get("role", ""))
	if ai_role == "REBEL":
		score += 2600.0 if target_role == "KING" else (80.0 if target_role == "SPY" else -120.0)
	elif ai_role == "SPY":
		var remaining_non_king := 0
		for other_seat in generals_data:
			var other: Dictionary = generals_data[other_seat]
			if other_seat != ai_seat and other.get("is_alive", false) and str(other.get("role", "")) != "KING":
				remaining_non_king += 1
		if target_role == "KING":
			score += 2600.0 if remaining_non_king <= 1 else -1400.0
		else:
			score += 180.0 if target_role == "REBEL" else (40.0 if target_role == "LOYALIST" else 90.0)
	elif ai_role in ["KING", "LOYALIST"]:
		score += 1200.0 if target_role == "REBEL" else (950.0 if target_role == "SPY" else -180.0)
	return score

func _choose_ai_target_seat(ai_seat: int, candidates: Array, purpose: String = "attack") -> int:
	var best_seat := 0
	var best_score := -INF
	for raw_seat in candidates:
		var seat := int(raw_seat)
		var score := _ai_target_role_score(ai_seat, seat, purpose)
		if score > best_score or (is_equal_approx(score, best_score) and (best_seat == 0 or seat < best_seat)):
			best_score = score
			best_seat = seat
	return best_seat

func _execute_ai_turn(ai_seat: int) -> void:
	if is_network_mode:
		return
	var ai_turn_token := turn_generation
	if not ai_fast_forward_active:
		await get_tree().create_timer(AI_CARD_PLAY_DELAY).timeout
	else:
		await get_tree().process_frame
	if is_game_over or ai_turn_token != turn_generation or ai_turn_watchdog_recovering:
		return

	var ai_gen = generals_data[ai_seat]
	if not ai_gen["is_alive"]:
		_next_turn()
		return

	# 1. AI kiểm tra hồi máu bằng Bánh Chưng nếu mất máu
	if ai_gen["hp"] < ai_gen["max_hp"]:
		var bc_idx = -1
		for idx in range(ai_gen["hand_cards"].size()):
			if ai_gen["hand_cards"][idx].get("name", "") == "Bánh Chưng":
				bc_idx = idx
				break
		if bc_idx >= 0:
			var used_bc = ai_gen["hand_cards"][bc_idx]
			ai_gen["hand_cards"].remove_at(bc_idx)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
			ai_gen["hp"] = min(ai_gen["max_hp"], ai_gen["hp"] + 1)
			ai_gen["avatar_node"].update_hp(ai_gen["hp"], ai_gen["max_hp"])
			AudioManager.play_voice("Bánh Chưng")
			AudioManager.play_skill()
			_animate_showcase_card("Bánh Chưng", "%s dùng [Bánh Chưng] hồi 1 Máu!" % ai_gen["name"], used_bc)
			_add_log("🍲 %s dùng [Bánh Chưng] hồi 1 Máu (%d/%d)." % [ai_gen["name"], ai_gen["hp"], ai_gen["max_hp"]])
			await _wait_for_ai_card_play()

	# 2. AI trang bị Vũ Khí / Áo Giáp / Chiến Mã nếu rút trúng
	var equip_idx = -1
	for idx in range(ai_gen["hand_cards"].size()):
		var c = ai_gen["hand_cards"][idx]
		var c_name = c.get("name", "")
		if c_name in ["Kiếm Thuận Thiên", "Song Cung Mường Nhạ", "Nỏ Thần Kim Quy", "Trường Đao Nam Sơn", "Thương Ngâu Lãng Bạc", "Súng Thần Công Hồ Triều", "Hỏa Mai Tây Sơn", "Liêm Đao Đống Đa", "Đoản Đao Lam Sơn"]:
			equip_idx = idx
			ai_gen["equipped_weapon"] = c_name
			ai_gen["avatar_node"].set_equipment("weapon", c_name, "")
			_animate_showcase_card(c_name, "%s trang bị vũ khí [%s]!" % [ai_gen["name"], c_name], c)
			_add_log("🗡️ %s trang bị Vũ Khí: [%s]!" % [ai_gen["name"], c_name])
			break
		elif c_name in ["Giáp Đồng Sơn Vi", "Khiên Mây Bện", "Áo Bào Hoàng Tộc", "Giáp Tây Sơn"]:
			equip_idx = idx
			ai_gen["equipped_armor"] = c_name
			if c_name == "Áo Bào Hoàng Tộc":
				ai_gen["ao_bao_charges"] = 2
			ai_gen["avatar_node"].set_equipment("armor", c_name, "")
			_animate_showcase_card(c_name, "%s trang bị áo giáp [%s]!" % [ai_gen["name"], c_name], c)
			_add_log("🛡️ %s trang bị Áo Giáp: [%s]!" % [ai_gen["name"], c_name])
			break
		elif c_name in ["Voi Chiến Đại Việt", "Ngựa Trắng Thuần Nông"]:
			equip_idx = idx
			if not await _resolve_local_bai_coc_action(ai_seat, ai_seat):
				break
			var ai_horse_rank := int(c.get("rank", 0))
			var ai_horse_suit_rank := _get_suit_icon(str(c.get("suit", ""))) + (_format_rank(ai_horse_rank) if ai_horse_rank > 0 else "")
			if c_name == "Voi Chiến Đại Việt":
				ai_gen["equipped_def_horse"] = c_name
				ai_gen["avatar_node"].set_equipment("def_horse", c_name, ai_horse_suit_rank)
			else:
				ai_gen["equipped_off_horse"] = c_name
				ai_gen["avatar_node"].set_equipment("off_horse", c_name, ai_horse_suit_rank)
			_animate_showcase_card(c_name, "%s trang bị chiến mã [%s]!" % [ai_gen["name"], c_name], c)
		elif c_name == "Trống Đồng Đông Sơn":
			equip_idx = idx
			ai_gen["equipped_treasure"] = c_name
			ai_gen["avatar_node"].set_equipment("treasure", c_name, "")
			_animate_showcase_card(c_name, "%s trang bị bảo vật [%s]!" % [ai_gen["name"], c_name], c)
			_add_log("🥁 %s trang bị Bảo Vật: [%s]!" % [ai_gen["name"], c_name])
			break

	if equip_idx >= 0:
		ai_gen["hand_cards"].remove_at(equip_idx)
		ai_gen["hand_count"] = ai_gen["hand_cards"].size()
		ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
		AudioManager.play_skill()
		await _wait_for_ai_card_play()

	# 3. AI dùng Cẩm Nang nếu có
	var enemies: Array[int] = []
	for s in range(1, battle_seat_count + 1):
		var other = generals_data.get(s, {})
		if other.get("is_alive", false) and _ai_is_enemy_seat(ai_seat, s):
			enemies.append(s)
	enemies.sort_custom(func(a: int, b: int) -> bool:
		var score_a := _ai_target_role_score(ai_seat, a)
		var score_b := _ai_target_role_score(ai_seat, b)
		return score_a > score_b if not is_equal_approx(score_a, score_b) else a < b
	)

	# AI sử dụng Trống Đồng Đông Sơn (Điểm Trống) nếu có
	if ai_gen.get("equipped_treasure", "") == "Trống Đồng Đông Sơn":
		for enemy_s in enemies:
			var e_gen = generals_data.get(enemy_s, {})
			if e_gen.get("is_alive", false) and (int(e_gen.get("hand_count", 0)) > 0 or not e_gen.get("hand_cards", []).is_empty()):
				_animate_showcase_card("Điểm Trống", "🥁 %s phát động [Điểm Trống] lên %s!" % [ai_gen["name"], e_gen["name"]])
				_add_log("🥁 <b>%s</b> phát động [Điểm Trống] lên <b>%s</b>!" % [ai_gen["name"], e_gen["name"]])
				AudioManager.play_skill()
				await _wait_for_ai_card_play()
				_execute_local_drum_skill(ai_seat, enemy_s)
				break

	# AI Lê Chân sử dụng Triều Dâng phá hủy 1 trang bị của kẻ địch nếu có
	if _hero_has_skill(ai_gen, "trieu_dang") and not ai_gen.get("used_trieu_dang_this_turn", false):
		for enemy_s in enemies:
			var e_gen = generals_data.get(enemy_s, {})
			if not e_gen.get("is_alive", false):
				continue
			var target_slot := ""
			var target_item := ""
			if e_gen.get("equipped_weapon", "") != "":
				target_slot = "weapon"
				target_item = e_gen.get("equipped_weapon", "")
			elif e_gen.get("equipped_armor", "") != "":
				target_slot = "armor"
				target_item = e_gen.get("equipped_armor", "")
			elif e_gen.get("equipped_def_horse", "") != "":
				target_slot = "def_horse"
				target_item = e_gen.get("equipped_def_horse", "")
			elif e_gen.get("equipped_off_horse", "") != "":
				target_slot = "off_horse"
				target_item = e_gen.get("equipped_off_horse", "")
			elif e_gen.get("equipped_treasure", "") != "":
				target_slot = "treasure"
				target_item = e_gen.get("equipped_treasure", "")
			if target_slot != "":
				ai_gen["used_trieu_dang_this_turn"] = true
				e_gen["equipped_" + target_slot] = ""
				if e_gen.has("avatar_node") and is_instance_valid(e_gen["avatar_node"]):
					e_gen["avatar_node"].set_equipment(target_slot, "", "")
				_animate_showcase_card("Triều Dâng", "🌊 %s dùng [Triều Dâng] hủy [%s] của %s!" % [ai_gen["name"], target_item, e_gen["name"]])
				_add_log("🌊 [TRIỀU DÂNG] %s đã dùng kỹ năng phá hủy [%s] của %s." % [ai_gen["name"], target_item, e_gen["name"]])
				_show_hero_skill(ai_seat, "Triều Dâng")
				await _wait_for_ai_card_play()
				break

	var scroll_idx = -1
	for idx in range(ai_gen["hand_cards"].size()):
		var c = ai_gen["hand_cards"][idx]
		var c_name = c.get("name", "")

		# AI tự đặt Đại Hồng Thủy vào bản thân nếu chưa có.
		if _is_dai_hong_thuy_name(c_name) and not ai_gen.get("has_dai_hong_thuy", ai_gen.get("has_lightning", false)):
			scroll_idx = idx
			ai_gen["hand_cards"].remove_at(scroll_idx)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
			ai_gen["has_dai_hong_thuy"] = true
			ai_gen["has_lightning"] = true # Legacy state alias.
			if ai_gen.has("avatar_node") and is_instance_valid(ai_gen["avatar_node"]):
				ai_gen["avatar_node"].set_delayed_trick("dai_hong_thuy", true)
			AudioManager.play_voice("Đại Hồng Thủy")
			AudioManager.play_skill()
			_animate_showcase_card("Đại Hồng Thủy", "%s tự gắn [Đại Hồng Thủy] vào khu phán xét!" % ai_gen["name"], c)
			_add_log("🌊 %s đã tự gắn [Đại Hồng Thủy] vào khu phán xét của mình!" % ai_gen["name"])
			await _wait_for_ai_card_play()
			break

		if c_name == "Thủy Triều Rút":
			var tide_targets: Array = []
			for target_s in range(1, battle_seat_count + 1):
				if target_s != ai_seat and generals_data.has(target_s) and generals_data[target_s].get("is_alive", false) and int(generals_data[target_s].get("hand_count", 0)) > 0:
					tide_targets.append(target_s)
			if not tide_targets.is_empty():
				scroll_idx = idx
				var tide_target_seat := _choose_ai_target_seat(ai_seat, tide_targets, "disrupt")
				var tide_target = generals_data[tide_target_seat]
				ai_gen["hand_cards"].remove_at(scroll_idx)
				ai_gen["hand_count"] = ai_gen["hand_cards"].size()
				ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
				AudioManager.play_skill()
				_broadcast_player_battle_action("PLAY_CARD", str(c.get("id", c_name)), tide_target_seat, ai_seat)
				_animate_showcase_card(c_name, "%s dùng [Thủy Triều Rút] lên %s!" % [ai_gen["name"], tide_target["name"]], c)
				_add_log("🌊 %s dùng [Thủy Triều Rút] lên %s." % [ai_gen["name"], tide_target["name"]])
				_trigger_local_cat_cu(ai_seat, c_name)
				await _resolve_local_thuy_trieu_rut(ai_seat, tide_target_seat)
				await _wait_for_ai_card_play()
				break

		if c_name == "Giặc Tới":
			scroll_idx = idx
			ai_gen["hand_cards"].remove_at(scroll_idx)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
			AudioManager.play_voice("Giặc Tới")
			AudioManager.play_skill()
			_broadcast_player_battle_action("PLAY_CARD", str(c.get("id", c_name)), 0, ai_seat)
			_animate_showcase_card("Giặc Tới", "%s dùng [Giặc Tới]!" % ai_gen["name"], c)
			_add_log("🪵 %s phát động [Giặc Tới]! Mọi người phải đánh Trảm hoặc mất 1 Máu." % ai_gen["name"])
			_play_smart_card_rays(c_name, ai_seat, _get_aoe_ray_targets(ai_seat))
			await _execute_aoe_attack(ai_seat, "Giặc Tới", "Trảm")
			await _wait_for_ai_card_play()
			break

		if c_name == "Mưa Tên Liên Châu":
			scroll_idx = idx
			ai_gen["hand_cards"].remove_at(scroll_idx)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
			AudioManager.play_voice("Mưa Tên Liên Châu")
			AudioManager.play_skill()
			_broadcast_player_battle_action("PLAY_CARD", "D80_CN_MuaTen", 0, ai_seat)
			_animate_showcase_card("Mưa Tên Liên Châu", "%s dùng [Mưa Tên Liên Châu]!" % ai_gen["name"], c)
			_add_log("🏹 %s phát động [Mưa Tên Liên Châu]! Mọi người phải đánh Đỡ hoặc mất 1 Máu." % ai_gen["name"])
			_play_smart_card_rays(c_name, ai_seat, _get_aoe_ray_targets(ai_seat))
			await _execute_aoe_attack(ai_seat, "Mưa Tên Liên Châu", "Đỡ")
			await _wait_for_ai_card_play()
			break

		if c_name == "Huyết Chiến" and not enemies.is_empty():
			scroll_idx = idx
			var tgt_s := _choose_ai_target_seat(ai_seat, enemies)
			var tgt_e = generals_data[tgt_s]
			ai_gen["hand_cards"].remove_at(scroll_idx)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
			AudioManager.play_voice("Huyết Chiến")
			AudioManager.play_slash()
			_broadcast_player_battle_action("PLAY_CARD", str(c.get("id", c_name)), tgt_s, ai_seat)
			_animate_showcase_card("Huyết Chiến", "%s huyết chiến %s!" % [ai_gen["name"], tgt_e["name"]], c)
			_add_log("⚔️ %s phát động [Huyết Chiến] lên %s!" % [ai_gen["name"], tgt_e["name"]])
			_trigger_local_cat_cu(ai_seat, c_name)
			await _execute_duel(ai_seat, tgt_s)
			await _wait_for_ai_card_play()
			break

		if c_name == "Dụng Binh Như Thần":
			scroll_idx = idx
			ai_gen["hand_cards"].remove_at(scroll_idx)
			var draw_num = 3 if ai_gen.get("hero_id", 0) == 68 else 2
			for k in range(draw_num):
				var card_drawn = _draw_card_from_pile()
				ai_gen["hand_cards"].append(card_drawn)
				_animate_draw_to_seat(ai_seat)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
			AudioManager.play_voice("Dụng Binh Như Thần")
			AudioManager.play_skill()
			_broadcast_player_battle_action("PLAY_CARD", str(c.get("id", c_name)), 0, ai_seat)
			_animate_showcase_card("Dụng Binh Như Thần", "%s dùng [Dụng Binh Như Thần] rút %d lá!" % [ai_gen["name"], draw_num], c)
			_add_log("📜 %s thi triển [Dụng Binh Như Thần] rút ngay %d lá bài!" % [ai_gen["name"], draw_num])
			_trigger_local_cat_cu(ai_seat, c_name)
			await _wait_for_ai_card_play()
			break

		if c_name == "Mở Kho Cứu Tế":
			scroll_idx = idx
			ai_gen["hand_cards"].remove_at(scroll_idx)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
			AudioManager.play_voice("Mở Kho Cứu Tế")
			AudioManager.play_skill()
			_broadcast_player_battle_action("PLAY_CARD", str(c.get("id", c_name)), 0, ai_seat)
			_animate_showcase_card("Mở Kho Cứu Tế", "%s dùng [Mở Kho Cứu Tế]!" % ai_gen["name"], c)
			_add_log("🌾 %s thi triển [Mở Kho Cứu Tế]! Mở kho phát lương cho toàn bàn." % ai_gen["name"])
			await _execute_harvest(ai_seat)
			await _wait_for_ai_card_play()
			break

		if c_name in ["Cắt Đường Lương", "Trầm Ảo Sa Bẫy"] and not enemies.is_empty():
			scroll_idx = idx
			var tgt_s := _choose_ai_target_seat(ai_seat, enemies, "disrupt")
			var tgt_e = generals_data[tgt_s]
			ai_gen["hand_cards"].remove_at(scroll_idx)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
			if c_name == "Cắt Đường Lương":
				tgt_e["has_cat_luong"] = true
				if tgt_e.has("avatar_node") and is_instance_valid(tgt_e["avatar_node"]):
					tgt_e["avatar_node"].set_delayed_trick("supply_shortage", true)
			else:
				tgt_e["has_tram_ao"] = true
				if tgt_e.has("avatar_node") and is_instance_valid(tgt_e["avatar_node"]):
					tgt_e["avatar_node"].set_delayed_trick("acedia", true)
			AudioManager.play_voice(c_name)
			AudioManager.play_skill()
			_broadcast_player_battle_action("PLAY_CARD", c_name, tgt_s, ai_seat)
			_animate_showcase_card(c_name, "%s đặt [%s] lên %s!" % [ai_gen["name"], c_name, tgt_e["name"]], c)
			_add_log("⏳ %s đặt Cẩm Nang Trì Hoãn [%s] vào khu phán xét của %s!" % [ai_gen["name"], c_name, tgt_e["name"]])
			await _wait_for_ai_card_play()
			break

		if c_name in ["Đột Kích Trộm Lương", "Vườn Không Nhà Trống", "Diệu Kế Phá Mưu", "Xích Tâm Tỏa"] and not enemies.is_empty():
			scroll_idx = idx
			var tgt_s := _choose_ai_target_seat(ai_seat, enemies, "disrupt")
			var tgt_e = generals_data[tgt_s]
			ai_gen["hand_cards"].remove_at(scroll_idx)
			ai_gen["hand_count"] = ai_gen["hand_cards"].size()
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])

			if c_name in ["Đột Kích Trộm Lương", "Vườn Không Nhà Trống", "Diệu Kế Phá Mưu"]:
				_trigger_local_cat_cu(ai_seat, c_name)

			if c_name == "Đột Kích Trộm Lương":
				if tgt_e["isPlayer"]:
					if hand_container.get_child_count() > 0:
						var stolen_c = hand_container.get_child(hand_container.get_child_count() - 1)
						var info_s = _get_card_info_from_ui(stolen_c)
						_discard_player_card(stolen_c)
						ai_gen["hand_cards"].append(info_s)
						ai_gen["hand_count"] = ai_gen["hand_cards"].size()
						ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
				else:
					if not tgt_e["hand_cards"].is_empty():
						var stolen_c = tgt_e["hand_cards"].pop_back()
						tgt_e["hand_count"] = tgt_e["hand_cards"].size()
						tgt_e["avatar_node"].update_hand_count(tgt_e["hand_count"])
						ai_gen["hand_cards"].append(stolen_c)
						ai_gen["hand_count"] = ai_gen["hand_cards"].size()
						ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
				_animate_showcase_card(c_name, "%s dùng [Đột Kích Trộm Lương] lên %s!" % [ai_gen["name"], tgt_e["name"]], c)
				_add_log("🗡️ %s dùng [Đột Kích Trộm Lương] cướp bài của %s!" % [ai_gen["name"], tgt_e["name"]])

			elif c_name in ["Vườn Không Nhà Trống", "Diệu Kế Phá Mưu"]:
				if tgt_e["equipped_weapon"] != "":
					var old_w = tgt_e["equipped_weapon"]
					tgt_e["equipped_weapon"] = ""
					tgt_e["avatar_node"].set_equipment("weapon", "", "")
					_add_log("🌾 %s dùng [%s] phá hủy vũ khí [%s] của %s!" % [ai_gen["name"], c_name, old_w, tgt_e["name"]])
					if c_name == "Vườn Không Nhà Trống":
						_animate_showcase_card(old_w, "Vườn Không Nhà Trống phá hủy [%s] của %s!" % [old_w, tgt_e["name"]], _get_showcase_card_info(old_w), 2.0)
				elif tgt_e["equipped_armor"] != "":
					var old_a = tgt_e["equipped_armor"]
					tgt_e["equipped_armor"] = ""
					tgt_e["avatar_node"].set_equipment("armor", "", "")
					_add_log("🌾 %s dùng [%s] phá hủy giáp [%s] của %s!" % [ai_gen["name"], c_name, old_a, tgt_e["name"]])
					if c_name == "Vườn Không Nhà Trống":
						_animate_showcase_card(old_a, "Vườn Không Nhà Trống phá hủy [%s] của %s!" % [old_a, tgt_e["name"]], _get_showcase_card_info(old_a), 2.0)
				else:
					if tgt_e["isPlayer"] and hand_container.get_child_count() > 0:
						var c_rem = hand_container.get_child(hand_container.get_child_count() - 1)
						_discard_player_card(c_rem)
					elif not tgt_e["hand_cards"].is_empty():
						tgt_e["hand_cards"].pop_back()
						tgt_e["hand_count"] = tgt_e["hand_cards"].size()
						tgt_e["avatar_node"].update_hand_count(tgt_e["hand_count"])
					_add_log("🌾 %s dùng [%s] ép %s bỏ 1 lá bài!" % [ai_gen["name"], c_name, tgt_e["name"]])
				_animate_showcase_card(c_name, "%s dùng [%s] lên %s!" % [ai_gen["name"], c_name, tgt_e["name"]], c)

			elif c_name == "Xích Tâm Tỏa":
				var chain_targets: Array = [tgt_s]
				var other_enemies = enemies.duplicate()
				other_enemies.erase(tgt_s)
				if not other_enemies.is_empty():
					chain_targets.append(_choose_ai_target_seat(ai_seat, other_enemies, "disrupt"))
				var chain_names: Array[String] = []
				for chain_seat in chain_targets:
					if not generals_data.has(chain_seat):
						continue
					var chain_target = generals_data[chain_seat]
					chain_target["is_chained"] = !chain_target.get("is_chained", false)
					if chain_target.has("avatar_node") and is_instance_valid(chain_target["avatar_node"]):
						chain_target["avatar_node"].set_chained(chain_target["is_chained"])
					chain_names.append("%s (%s)" % [chain_target["name"], "khóa" if chain_target["is_chained"] else "gỡ"])
				_animate_showcase_card(c_name, "%s dùng [Xích Tâm Tỏa] lên %s!" % [ai_gen["name"], ", ".join(chain_names)], c)
				_add_log("⛓️ %s dùng [Xích Tâm Tỏa] lên %s." % [ai_gen["name"], ", ".join(chain_names)])
				_broadcast_player_battle_action("PLAY_CARD", str(c.get("id", c_name)), chain_targets[0], ai_seat, chain_targets[1] if chain_targets.size() > 1 else 0, chain_targets)
				if chain_targets.size() == 1:
					_trigger_local_cat_cu(ai_seat, c_name)
				AudioManager.play_skill()
				await _wait_for_ai_card_play()
				break

			AudioManager.play_skill()
			_broadcast_player_battle_action("PLAY_CARD", c_name, tgt_s, ai_seat)
			await _wait_for_ai_card_play()
			break

	# 4. AI tấn công kẻ địch bằng Trảm
	if not enemies.is_empty():
		var slash_idx = -1
		for idx in range(ai_gen["hand_cards"].size()):
			if "Trảm" in ai_gen["hand_cards"][idx].get("name", ""):
				slash_idx = idx
				break

		if slash_idx < 0 and (ai_gen.get("hero_id", -1) == 47 or _hero_has_skill(ai_gen, "tien_thoai")):
			for idx in range(ai_gen["hand_cards"].size()):
				if "Đỡ" in ai_gen["hand_cards"][idx].get("name", ""):
					slash_idx = idx
					break

		if slash_idx >= 0:
			var slash_card = ai_gen["hand_cards"][slash_idx]
			var card_name = slash_card.get("name", "Trảm")
			var elem = "NORMAL"
			if "Hỏa" in card_name: elem = "FIRE"
			elif "Thủy" in card_name or "Lôi" in card_name: elem = "WATER" # Accept old card names.

			# Lọc các mục tiêu hợp lệ: trong tầm đánh và không bị Dạ Trạch chặn khi Triệu Quang Phục không có bài
			var valid_slash_targets: Array = []
			for e_seat in enemies:
				if _is_da_trach_slash_blocked(e_seat):
					continue
				var dist = _calculate_distance(ai_seat, e_seat)
				var max_r = _get_attack_range(ai_seat)
				var water_bach_dang = ("Thủy" in card_name and ai_gen.get("equipped_off_horse", "") == "Thuyền Bạch Đằng")
				var te_giang_ignore = (_hero_has_skill(ai_gen, "te_giang") and not _has_equipped_horse(generals_data[e_seat]))
				if dist <= max_r or water_bach_dang or te_giang_ignore:
					valid_slash_targets.append(e_seat)

			if not valid_slash_targets.is_empty():
				ai_gen["hand_cards"].remove_at(slash_idx)
				ai_gen["hand_count"] = ai_gen["hand_cards"].size()
				ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])

				if ai_gen.get("has_bai_coc", false):
					if not await _resolve_local_bai_coc_action(ai_seat, ai_seat):
						slash_idx = -1

				if slash_idx >= 0 and ai_gen.get("is_alive", false) and not is_game_over:
					var chosen_tgt_seat := _choose_ai_target_seat(ai_seat, valid_slash_targets)

					var tgt_gen = generals_data[chosen_tgt_seat]
					var is_tien_thoai_ai_slash = (slash_card.get("name", "") == "Đỡ") and (ai_gen.get("hero_id", -1) == 47 or _hero_has_skill(ai_gen, "tien_thoai"))

					_broadcast_player_battle_action("PLAY_CARD", card_name, chosen_tgt_seat, ai_seat)
					if is_tien_thoai_ai_slash:
						_animate_tien_thoai_morph(ai_seat, "Đỡ", "Trảm", slash_card)
						_add_log("⚡ [TIẾN THOÁI] %s (Ghế %d) dùng [Đỡ] như [Trảm] lên %s (Ghế %d)." % [ai_gen["name"], ai_seat, tgt_gen["name"], chosen_tgt_seat])
					else:
						AudioManager.play_voice(card_name)
						AudioManager.play_slash()
						_animate_showcase_card(card_name, "%s dùng [%s] tấn công %s!" % [ai_gen["name"], card_name, tgt_gen["name"]], slash_card, -1.0, ai_seat)
						_add_log("⚔️ %s (Ghế %d) dùng [%s] lên %s (Ghế %d)." % [ai_gen["name"], ai_seat, card_name, tgt_gen["name"], chosen_tgt_seat])
					_play_smart_card_rays(card_name, ai_seat, [chosen_tgt_seat])

					if _hero_has_skill(ai_gen, "nam_tan"):
						ai_gen["hand_cards"].append(_draw_card_from_pile())
						ai_gen["hand_count"] = ai_gen["hand_cards"].size()
						if ai_gen.has("avatar_node") and is_instance_valid(ai_gen["avatar_node"]):
							ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
							if ai_gen["avatar_node"].has_method("show_skill_banner"):
								ai_gen["avatar_node"].show_skill_banner("NAM TẤN", 2.0, true)
						_animate_draw_to_seat(ai_seat)
						_add_log("⚔️ [NAM TẤN] %s sử dụng Trảm, rút 1 lá bài." % ai_gen.get("name", "Ngô Xương Văn"))
					var ai_slash_suit = slash_card.get("suit", "Spade")
					var ai_slash_damage = 1
					if ai_gen.get("is_wine_buff_active", false):
						ai_slash_damage += 1
						ai_gen["is_wine_buff_active"] = false
					await _handle_slash_attack(ai_seat, chosen_tgt_seat, ai_slash_damage, elem, ai_slash_suit)

					if chosen_tgt_seat == my_seat:
						while is_waiting_dodge and not is_game_over:
							if ai_fast_forward_active:
								_on_dodge_passed()
								break
							await get_tree().create_timer(0.3).timeout
					else:
						await _wait_for_ai_card_play()

	# 5. AI Discard Phase (Bỏ bài thừa)
	var ai_hand_limit = _get_general_hand_limit(ai_gen)
	var ai_excess = ai_gen["hand_cards"].size() - ai_hand_limit
	if ai_excess > 0:
		var ai_discarded_cards: Array = []
		for d in range(ai_excess):
			if not ai_gen["hand_cards"].is_empty():
				var discarded_c = ai_gen["hand_cards"].pop_back()
				ai_discarded_cards.append(discarded_c)
		ai_gen["hand_count"] = ai_gen["hand_cards"].size()
		ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
		_animate_discard_from_seat(ai_seat, ai_excess)
		for discarded_c in ai_discarded_cards:
			if discarded_c is Dictionary:
				var c_name_ai = str(discarded_c.get("name", "Bài"))
				var banner_ai = "%s đã bỏ lá [%s]" % [ai_gen["name"], c_name_ai]
				_animate_showcase_card(c_name_ai, banner_ai, discarded_c, 3.0)
		_add_log("🗑️ %s đã bỏ %d lá bài thừa (Còn %d lá theo giới hạn trữ bài)." % [ai_gen["name"], ai_excess, ai_hand_limit])
		AudioManager.play_card_draw()
		await _wait_for_ai_card_play()

	# Lập Làng được xử lý sau khi AI đã bỏ đủ bài thừa.
	if _hero_has_skill(ai_gen, "lap_lang") and not lap_lang_triggered_this_turn:
		lap_lang_triggered_this_turn = true
		var draw_count = local_turn_damage_dealt_amount if local_turn_damage_dealt_amount > 0 else 2
		for _draw_index in range(draw_count):
			var drawn_c = _draw_card_from_pile()
			if drawn_c is Dictionary and not drawn_c.is_empty():
				ai_gen["hand_cards"].append(drawn_c)
		ai_gen["hand_count"] = ai_gen["hand_cards"].size()
		if ai_gen.has("avatar_node") and is_instance_valid(ai_gen["avatar_node"]):
			ai_gen["avatar_node"].update_hand_count(ai_gen["hand_count"])
		_show_hero_skill(ai_seat, "Lập Làng")
		if local_turn_damage_dealt_amount > 0:
			_animate_showcase_card("Lập Làng", "🌾 %s đã gây %d sát thương trong lượt, kích hoạt [Lập Làng] rút %d lá bài." % [ai_gen["name"], local_turn_damage_dealt_amount, draw_count])
			_add_log("🌾 [LẬP LÀNG] %s đã gây %d sát thương trong lượt, kích hoạt [Lập Làng] rút %d lá bài." % [ai_gen["name"], local_turn_damage_dealt_amount, draw_count])
		else:
			_animate_showcase_card("Lập Làng", "🏘️ %s không gây sát thương trong lượt, kích hoạt [Lập Làng] rút 2 lá bài." % ai_gen["name"])
			_add_log("🏘️ [LẬP LÀNG] %s không gây sát thương trong lượt, kích hoạt [Lập Làng] rút 2 lá bài." % ai_gen["name"])
		await _wait_for_ai_card_play()

	if not is_network_mode and not is_game_over and ai_turn_token == turn_generation and not ai_turn_watchdog_recovering and _hero_has_skill(ai_gen, "phong_duyen") and int(ai_gen.get("hp", 0)) < int(ai_gen.get("max_hp", 4)):
		await _resolve_local_phong_duyen(ai_seat)

	# End AI turn. A watchdog recovery may have already advanced the match.
	if ai_turn_token != turn_generation or ai_turn_watchdog_recovering:
		return
	_reset_ai_turn_watchdog()
	_broadcast_player_battle_action("END_TURN", "", 0, ai_seat)
	if not ai_fast_forward_active:
		await get_tree().create_timer(AI_CARD_PLAY_DELAY).timeout
	else:
		await get_tree().process_frame
	_next_turn()

func _wait_for_ai_card_play() -> void:
	if not is_inside_tree():
		return
	if ai_fast_forward_active:
		await get_tree().process_frame
		return
	await get_tree().create_timer(AI_CARD_PLAY_DELAY).timeout

func _reset_ai_turn_watchdog() -> void:
	ai_turn_watchdog_seat = -1
	ai_turn_watchdog_elapsed = 0.0
	ai_turn_watchdog_active = false
	ai_turn_watchdog_recovering = false

func _arm_ai_turn_watchdog(ai_seat: int) -> void:
	ai_turn_watchdog_seat = ai_seat
	ai_turn_watchdog_elapsed = 0.0
	ai_turn_watchdog_active = true
	ai_turn_watchdog_recovering = false

func _process_ai_turn_watchdog(delta: float) -> void:
	if not ai_turn_watchdog_active or ai_turn_watchdog_recovering or is_network_mode or is_game_over:
		return
	if ai_turn_watchdog_seat != current_turn_seat or not generals_data.has(ai_turn_watchdog_seat):
		_reset_ai_turn_watchdog()
		return
	var ai_gen = generals_data[ai_turn_watchdog_seat]
	if not ai_gen.get("isAI", false) or not ai_gen.get("is_alive", false) or not _is_ai_controller():
		_reset_ai_turn_watchdog()
		return
	# Reaction timers own the flow while another seat is answering an AI attack.
	# If a reaction flag survives after its timer expired, keep the watchdog active
	# so a stale modal cannot freeze the match forever.
	var reaction_active := current_waiting_timer > 0.0 and (current_waiting_seat > 0 or is_waiting_dodge or is_waiting_rescue or is_waiting_song_cung or is_waiting_thuy_trieu_rut_give)
	if reaction_active:
		ai_turn_watchdog_elapsed = 0.0
		return
	ai_turn_watchdog_elapsed += delta
	if ai_turn_watchdog_elapsed < AI_TURN_WATCHDOG_TIMEOUT:
		return
	_recover_stuck_ai_turn(ai_turn_watchdog_seat)

func _recover_stuck_ai_turn(ai_seat: int) -> void:
	if ai_turn_watchdog_recovering or is_game_over or ai_seat != current_turn_seat:
		return
	ai_turn_watchdog_recovering = true
	ai_turn_watchdog_active = false
	ai_turn_watchdog_elapsed = 0.0
	_add_log("⚠️ AI %s bị kẹt quá %.0fs, tự động bỏ lượt để tiếp tục trận đấu." % [generals_data.get(ai_seat, {}).get("name", "Ghế %d" % ai_seat), AI_TURN_WATCHDOG_TIMEOUT])
	turn_indicator.text = "⚠️ AI bị kẹt — đang tự khôi phục lượt..."
	# Invalidate any stale async AI coroutine before advancing the turn.
	turn_generation += 1
	await get_tree().create_timer(0.2).timeout
	if not is_game_over:
		_next_turn()

func _get_general_hand_limit(general: Dictionary) -> int:
	if general.has("permanent_hand_limit") and general["permanent_hand_limit"] != null and int(general["permanent_hand_limit"]) >= 0:
		return int(general["permanent_hand_limit"])
	var limit = int(general.get("hp", 0))
	if general.get("thai_binh_buff", 0) > 0:
		limit += int(general.get("thai_binh_buff", 0))
	var has_horse_or_armor = not str(general.get("equipped_armor", "")).is_empty() \
		or not str(general.get("equipped_def_horse", "")).is_empty() \
		or not str(general.get("equipped_off_horse", "")).is_empty()
	if _hero_has_skill(general, "tung_nghia") and has_horse_or_armor:
		limit += 1
	if _hero_has_skill(general, "khoan_gian"):
		var equipment_count = 0
		for equipment_key in ["equipped_weapon", "equipped_weapon_2", "equipped_armor", "equipped_def_horse", "equipped_off_horse", "equipped_treasure"]:
			if not str(general.get(equipment_key, "")).is_empty():
				equipment_count += 1
		var x = int(ceil(float(equipment_count) / 2.0))
		limit += x
	return limit

func _on_end_turn_btn_clicked() -> void:
	if not pending_target_scroll.is_empty():
		return
	if current_server_phase == "AWAIT_NGHICH_Y" and current_waiting_seat == my_seat:
		# Nghịch Ý là phản ứng tùy chọn, không phải kết thúc lượt.
		NetworkClient.send_respond_action(false, "")
		is_targeting_nghich_y = false
		selected_nghich_y_card_id = ""
		if selected_card_ui and is_instance_valid(selected_card_ui):
			selected_card_ui.set_selected(false)
			selected_card_ui = null
		if selected_target_seat > 0 and generals_data.has(selected_target_seat):
			generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
		card_play_btn.visible = false
		end_turn_btn.disabled = true
		return
	if current_server_phase == "AWAIT_NAM_QUOC_SON_HA" and current_waiting_seat == my_seat:
		_clear_nam_quoc_son_ha_selection()
		NetworkClient.send_respond_action(false, "")
		card_play_btn.disabled = true
		end_turn_btn.disabled = true
		return
	if current_server_phase in ["AWAIT_CHINH_THONG_TARGET", "AWAIT_KHOAN_HOA", "AWAIT_XUNG_VUONG_TARGET"] and current_waiting_seat == my_seat:
		NetworkClient.send_respond_action(false, "")
		end_turn_btn.disabled = true
		return
	if current_server_phase == "AWAIT_DA_TRACH_DISCARD" and current_waiting_seat == my_seat:
		NetworkClient.send_respond_action(false, "")
		end_turn_btn.disabled = true
		return
	if current_server_phase == "AWAIT_AN_DAN_DUEL" and current_waiting_seat == my_seat:
		NetworkClient.send_respond_action(false, "")
		end_turn_btn.disabled = true
		return
	if current_server_phase == "AWAIT_DA_TRACH_DISCARD" and current_waiting_seat == my_seat:
		if selected_card_ui == null or not is_instance_valid(selected_card_ui):
			desc_text.text = "⚠️ [DẠ TRẠCH] hãy chọn 1 lá trên tay."
			return
		NetworkClient.send_respond_action(true, str(_get_card_info_from_ui(selected_card_ui).get("id", "")))
		card_play_btn.disabled = true
		return
	if current_server_phase == "AWAIT_THU_PHAP_DISCARD" and current_waiting_seat == my_seat:
		desc_text.text = "⚠️ [Thủ Pháp]: Bạn bắt buộc phải chọn 1 lá bài trên tay để bỏ."
		return
	if current_server_phase in ["AWAIT_AN_DAN", "AWAIT_HOA_DAN", "AWAIT_DUNG_NUOC", "AWAIT_HAN_LAM", "AWAIT_TRUNG_KIEN", "AWAIT_VAN_SACH", "AWAIT_CAN_GIAN", "AWAIT_TRU_QUAN", "AWAIT_COT_KINH_TARGET", "AWAIT_TRUNG_TIET", "AWAIT_CAN_VE", "AWAIT_THU_PHUC", "AWAIT_PHO_TA", "AWAIT_THAN_CHINH_LE_HOAN", "AWAIT_NHIEP_CHINH", "AWAIT_TRAO_BAO_EQUIP", "AWAIT_MUU_DINH_CHOICE", "AWAIT_HICH_NGHIA_REVIVE"] and current_waiting_seat == my_seat:
		_close_muu_dinh_modal()
		NetworkClient.send_respond_action(false, "")
		end_turn_btn.disabled = true
		return
	if current_server_phase == "AWAIT_KHOI_BINH" and current_waiting_seat == my_seat:
		NetworkClient.send_respond_action(false, "")
		return
	if huynh_truong_pending:
		NetworkClient.send_use_skill("Huynh Trưởng", 0)
		return
	if uat_khi_pending:
		if is_network_mode:
			uat_khi_submission_pending = true
			end_turn_btn.disabled = true
			NetworkClient.send_respond_action(false, "")
		else:
			_clear_uat_khi_selection()
			uat_khi_pending = false
			current_waiting_seat = 0
			current_waiting_timer = 0.0
			end_turn_btn.visible = false
			_add_log("💢 Bạn từ chối phát động [UẤT KHÍ].")
			_show_dead_player_exit()
		return

	if not is_player_turn and not is_discard_phase:
		return

	var p_gen = generals_data[my_seat]
	var current_cards = hand_container.get_child_count()
	var excess = current_cards - _get_general_hand_limit(p_gen)

	# 1. Nếu đang trong pha bỏ bài, TUYỆT ĐỐI không cho phép bấm kết thúc lượt để auto bỏ hết:
	if is_discard_phase:
		return

	# 2. Nếu có bài thừa so với máu: chuyển sang pha bỏ bài bắt buộc
	_clear_all_skill_targeting()
	if excess > 0:
		_enter_discard_phase(excess)
		if is_network_mode:
			_broadcast_player_battle_action("END_TURN", "", 0)
		return

	_finish_player_end_turn()

func _on_player_turn_timeout() -> void:
	if discard_submission_pending or (is_network_mode and current_server_phase == "DISCARD"):
		return
	_clear_all_skill_targeting()
	var p_gen = generals_data[my_seat]
	var hand_limit = _get_general_hand_limit(p_gen)
	var auto_discard_ids: Array = []
	while hand_container.get_child_count() > hand_limit and hand_container.get_child_count() > 0:
		var c_last = hand_container.get_child(hand_container.get_child_count() - 1)
		var info = _get_card_info_from_ui(c_last)
		var cid = info.get("id", info.get("name", ""))
		if not cid.is_empty():
			auto_discard_ids.append(cid)
		_discard_player_card(c_last)
		_add_log("⏰ Hết giờ: Tự động bỏ lá bài thừa [%s]." % info.get("name", "Bài"))
	selected_discard_nodes.clear()
	if is_network_mode:
		# Dù tự bỏ khi hết giờ, vẫn phải chờ máy chủ xác nhận và chuyển lượt.
		pending_discard_card_ids = auto_discard_ids
		_broadcast_player_battle_action("DISCARD_CARDS", "")
		pending_discard_card_ids.clear()
		is_discard_phase = true
		discard_submission_pending = true
		card_play_btn.visible = true
		card_play_btn.disabled = true
		card_play_btn.text = "🗑️ ĐANG XÁC NHẬN..."
		desc_text.text = "🗑️ Đang chờ máy chủ xác nhận bài bỏ khi hết giờ..."
	else:
		is_discard_phase = false
		_finish_player_end_turn()

func _finish_player_end_turn(send_network_end_turn: bool = true) -> void:
	if not is_network_mode and generals_data.has(my_seat):
		var local_player = generals_data[my_seat]
		local_player["suc_soi_turns_remaining"] = max(0, int(local_player.get("suc_soi_turns_remaining", 0)) - 1)
		if _hero_has_skill(local_player, "lap_lang") and not lap_lang_triggered_this_turn:
			lap_lang_triggered_this_turn = true
			var draw_count = local_turn_damage_dealt_amount if local_turn_damage_dealt_amount > 0 else 2
			for _draw_index in range(draw_count):
				_add_card_to_player_hand(_draw_card_from_pile())
			_show_hero_skill(my_seat, "Lập Làng")
			if local_turn_damage_dealt_amount > 0:
				_animate_showcase_card("Lập Làng", "🌾 Đã gây %d sát thương trong lượt, kích hoạt [Lập Làng] rút %d lá bài." % [local_turn_damage_dealt_amount, draw_count])
				_add_log("🌾 [LẬP LÀNG] Bạn đã gây %d sát thương trong lượt, kích hoạt [Lập Làng] rút %d lá bài." % [local_turn_damage_dealt_amount, draw_count])
			else:
				_animate_showcase_card("Lập Làng", "🏘️ Không gây sát thương trong lượt, kích hoạt [Lập Làng] rút 2 lá bài.")
				_add_log("🏘️ [LẬP LÀNG] Bạn không gây sát thương trong lượt, kích hoạt [Lập Làng] rút 2 lá bài.")
	is_player_turn = false
	is_discard_phase = false
	_clear_all_skill_targeting()
	slashes_used_this_turn = 0
	local_van_an_uses = 0
	is_wine_buff_active = false
	wine_used_this_turn = false
	if generals_data.has(my_seat):
		generals_data[my_seat]["is_wine_buff_active"] = false
		generals_data[my_seat]["wine_used_this_turn"] = false
		generals_data[my_seat]["than_chinh_bonus_used"] = false
		generals_data[my_seat]["extra_slash_limit"] = 0
		generals_data[my_seat]["than_chinh_slash_bonus"] = false
	selected_discard_nodes.clear()
	end_turn_btn.visible = false
	card_play_btn.visible = false
	for c in hand_container.get_children():
		if c.has_method("set_selected"):
			c.set_selected(false)
	if not selected_chain_seats.is_empty():
		selected_chain_seats.clear()
		_update_chain_target_highlights()
	if selected_card_ui and is_instance_valid(selected_card_ui):
		selected_card_ui.set_selected(false)
		selected_card_ui = null
	_clear_lien_chau_selection()
	if selected_target_seat > 0 and generals_data.has(selected_target_seat):
		generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
	_clear_borrow_sword_targets()
	if send_network_end_turn:
		_broadcast_player_battle_action("END_TURN", "", 0)
	_add_log("⌛ Bạn đã kết thúc lượt của mình.")
	if not is_network_mode:
		var end_turn_gen := turn_generation
		var pd_player: Dictionary = generals_data.get(my_seat, {})
		if not is_game_over and not pd_player.is_empty() and _hero_has_skill(pd_player, "phong_duyen") and int(pd_player.get("hp", 0)) < int(pd_player.get("max_hp", 4)):
			await _resolve_local_phong_duyen(my_seat)
			if turn_generation != end_turn_gen or is_game_over:
				return
		_next_turn()

func _get_next_alive_seat(current_seat: int) -> int:
	for step in range(1, battle_seat_count + 1):
		var next_s = ((current_seat - 1 + step) % battle_seat_count) + 1
		if generals_data.has(next_s) and generals_data[next_s].get("is_alive", false):
			return next_s
	return -1

func _create_local_borrowed_weapon_card(weapon_name: String) -> Dictionary:
	for card in CardDatabase.create_deck_80():
		if card is Dictionary and str(card.get("name", "")) == weapon_name:
			return card.duplicate()
	return {
		"id": "borrowed_%s" % weapon_name.to_lower().replace(" ", "_"),
		"name": weapon_name,
		"rank": 0,
		"suit": "Spade",
		"cat": 1,
		"subType": 6,
		"desc": _get_equipment_description(weapon_name)
	}

func _resolve_local_borrow_sword(caster_seat: int, weapon_owner_seat: int, forced_target_seat: int) -> void:
	if is_network_mode:
		return
	if not generals_data.has(caster_seat) or not generals_data.has(weapon_owner_seat) or not generals_data.has(forced_target_seat):
		return
	var caster = generals_data[caster_seat]
	var weapon_owner = generals_data[weapon_owner_seat]
	var forced_target = generals_data[forced_target_seat]
	if not weapon_owner.get("is_alive", false) or not forced_target.get("is_alive", false):
		return

	var weapon_name = str(weapon_owner.get("equipped_weapon", ""))
	if weapon_name.is_empty():
		_add_log("🗡️ [MƯỢN GƯƠM] %s không còn vũ khí, hiệu ứng kết thúc." % weapon_owner.get("name", "Mục tiêu"))
		return
	var weapon_range = _get_attack_range(weapon_owner_seat)
	if _calculate_distance(weapon_owner_seat, forced_target_seat) > weapon_range:
		_add_log("🗡️ [MƯỢN GƯƠM] Mục tiêu đã ngoài tầm vũ khí của %s, hiệu ứng kết thúc." % weapon_owner.get("name", "Mục tiêu"))
		return

	var owner_cards: Array = weapon_owner.get("hand_cards", [])
	var slash_index = -1
	for index in range(owner_cards.size()):
		var candidate = owner_cards[index]
		if candidate is Dictionary and "trảm" in str(candidate.get("name", "")).to_lower():
			slash_index = index
			break

	if slash_index >= 0:
		var slash_card: Dictionary = owner_cards[slash_index]
		# Bãi Cọc phải phán xét trước khi bỏ lá, phát hiệu ứng hoặc xử lý Trảm.
		if not await _resolve_local_bai_coc_action(weapon_owner_seat, weapon_owner_seat):
			owner_cards.remove_at(slash_index)
			weapon_owner["hand_cards"] = owner_cards
			weapon_owner["hand_count"] = owner_cards.size()
			if weapon_owner.has("avatar_node") and is_instance_valid(weapon_owner["avatar_node"]):
				weapon_owner["avatar_node"].update_hand_count(weapon_owner["hand_count"])
			return
		owner_cards.remove_at(slash_index)
		weapon_owner["hand_cards"] = owner_cards
		weapon_owner["hand_count"] = owner_cards.size()
		if weapon_owner.has("avatar_node") and is_instance_valid(weapon_owner["avatar_node"]):
			weapon_owner["avatar_node"].update_hand_count(weapon_owner["hand_count"])

		var slash_name = str(slash_card.get("name", "Trảm"))
		var slash_element = "NORMAL"
		if "Hỏa" in slash_name:
			slash_element = "FIRE"
		elif "Thủy" in slash_name or "Lôi" in slash_name:
			slash_element = "WATER"
		var slash_damage = 1
		if weapon_owner.get("is_wine_buff_active", false):
			slash_damage += 1
			weapon_owner["is_wine_buff_active"] = false

		_animate_discard_from_seat(weapon_owner_seat)
		_animate_showcase_card(slash_name, "%s bị buộc dùng [%s] tấn công %s!" % [weapon_owner["name"], slash_name, forced_target["name"]], slash_card)
		_add_log("🗡️ [MƯỢN GƯƠM] %s dùng [%s] tấn công %s." % [weapon_owner["name"], slash_name, forced_target["name"]])
		AudioManager.play_voice(slash_name)
		AudioManager.play_slash()
		_play_smart_card_rays(slash_name, weapon_owner_seat, [forced_target_seat])
		await _handle_slash_attack(weapon_owner_seat, forced_target_seat, slash_damage, slash_element, str(slash_card.get("suit", "")))
		return

	weapon_owner["equipped_weapon"] = ""
	if weapon_owner.has("avatar_node") and is_instance_valid(weapon_owner["avatar_node"]):
		weapon_owner["avatar_node"].set_equipment("weapon", "", "")
	var borrowed_weapon = _create_local_borrowed_weapon_card(weapon_name)
	if caster_seat == my_seat:
		_add_card_to_player_hand(borrowed_weapon)
	else:
		var caster_cards: Array = caster.get("hand_cards", [])
		caster_cards.append(borrowed_weapon)
		caster["hand_cards"] = caster_cards
		caster["hand_count"] = caster_cards.size()
		if caster.has("avatar_node") and is_instance_valid(caster["avatar_node"]):
			caster["avatar_node"].update_hand_count(caster["hand_count"])
	_animate_showcase_card(weapon_name, "%s không dùng Trảm; %s nhận [%s] vào tay." % [weapon_owner["name"], caster["name"], weapon_name], borrowed_weapon)
	_add_log("🗡️ [MƯỢN GƯƠM] %s không đánh Trảm, giao [%s] cho %s." % [weapon_owner["name"], weapon_name, caster["name"]])
	AudioManager.play_skill()

func _resolve_local_thuy_trieu_rut(caster_seat: int, target_seat: int) -> void:
	if not generals_data.has(caster_seat) or not generals_data.has(target_seat):
		return
	var caster = generals_data[caster_seat]
	var giver = generals_data[target_seat]
	if not giver.get("is_alive", false) or int(giver.get("hand_count", 0)) <= 0:
		_add_log("🌊 [THỦY TRIỀU RÚT] %s không có lá bài để đưa, không có hiệu ứng." % giver.get("name", "Mục tiêu"))
		return

	var given_card: Dictionary = {}
	if target_seat == my_seat:
		thuy_trieu_rut_given_card_info.clear()
		_prompt_thuy_trieu_rut_give(target_seat, caster_seat, 40.0)
		await thuy_trieu_rut_give_finished
		given_card = thuy_trieu_rut_given_card_info.duplicate()
	else:
		var hand_cards: Array = giver.get("hand_cards", [])
		if hand_cards.is_empty():
			_add_log("🌊 [THỦY TRIỀU RÚT] Không thể xác định lá bài của %s, bỏ qua hiệu ứng cục bộ." % giver.get("name", "Mục tiêu"))
			return
		given_card = hand_cards.pop_back()
		giver["hand_cards"] = hand_cards
		giver["hand_count"] = hand_cards.size()
		if giver.has("avatar_node") and is_instance_valid(giver["avatar_node"]):
			giver["avatar_node"].update_hand_count(giver["hand_count"])

	if given_card.is_empty():
		return
	if caster_seat == my_seat:
		_add_card_to_player_hand(given_card)
	else:
		var caster_cards: Array = caster.get("hand_cards", [])
		caster_cards.append(given_card)
		caster["hand_cards"] = caster_cards
		caster["hand_count"] = caster_cards.size()
		if caster.has("avatar_node") and is_instance_valid(caster["avatar_node"]):
			caster["avatar_node"].update_hand_count(caster["hand_count"])

	_animate_showcase_card(str(given_card.get("name", "Lá bài")), "%s đưa 1 lá cho %s." % [giver.get("name", "Mục tiêu"), caster.get("name", "Người dùng")], given_card)
	if int(given_card.get("category", -1)) == 0:
		_add_log("🌊 [THỦY TRIỀU RÚT] %s đưa một Bài Cơ Bản, không so số bài và không gây sát thương Thủy." % giver.get("name", "Mục tiêu"))
		return
	if int(giver.get("hand_count", 0)) == int(caster.get("hand_count", 0)):
		_add_log("🌊 [THỦY TRIỀU RÚT] Lá đưa không phải Bài Cơ Bản, nhưng hai bên bằng số bài sau chuyển, không ai chịu sát thương.")
		return
	var victim_seat = giver["seat"] if int(giver.get("hand_count", 0)) < int(caster.get("hand_count", 0)) else caster["seat"]
	var victim = generals_data[victim_seat]
	_add_log("🌊 [THỦY TRIỀU RÚT] Lá đưa không phải Bài Cơ Bản; %s ít bài hơn sau chuyển, chịu 1 sát thương Thủy." % victim.get("name", "Mục tiêu"))
	_apply_damage_to_general(victim_seat, 1, caster_seat, "WATER")

func _trigger_local_cat_cu(caster_seat: int, scroll_name: String, is_single_target_instant: bool = true) -> void:
	if is_network_mode or not is_single_target_instant:
		return
	var caster_name := str(generals_data.get(caster_seat, {}).get("name", "Người chơi khác"))
	for seat in range(1, battle_seat_count + 1):
		if seat == caster_seat:
			continue
		var owner: Dictionary = generals_data.get(seat, {})
		if owner.is_empty() or not bool(owner.get("is_alive", false)) or not _hero_has_skill(owner, "cat_cu"):
			continue
		if seat == my_seat:
			_add_card_to_player_hand(_draw_card_from_pile())
		else:
			var drawn = _draw_card_from_pile()
			owner["hand_cards"].append(drawn)
			owner["hand_count"] = owner["hand_cards"].size()
			if owner.has("avatar_node") and is_instance_valid(owner["avatar_node"]):
				owner["avatar_node"].update_hand_count(owner["hand_count"])
		_animate_draw_to_seat(seat)
		_show_hero_skill(seat, "Cát Cứ")
		_add_log("🏯 [CÁT CỨ] %s rút 1 lá bài vì %s sử dụng cẩm nang đơn mục tiêu [%s]." % [owner.get("name", "Đỗ Cảnh Thạc"), caster_name, scroll_name])

func _trigger_local_liet_chien(winner_seat: int, participant_seats: Array) -> void:
	if is_network_mode:
		return
	var seen_seats: Dictionary = {}
	for raw_seat in participant_seats:
		var seat := int(raw_seat)
		if seat <= 0 or seen_seats.has(seat):
			continue
		seen_seats[seat] = true
		var owner: Dictionary = generals_data.get(seat, {})
		if owner.is_empty() or not bool(owner.get("is_alive", false)) or not _hero_has_skill(owner, "liet_chien"):
			continue
		var owner_name := str(owner.get("name", "Nguyễn Siêu"))
		if seat == winner_seat:
			var max_hp := int(owner.get("max_hp", 4))
			var before_hp := int(owner.get("hp", 0))
			var after_hp: int = min(max_hp, before_hp + 1)
			if after_hp > before_hp:
				owner["hp"] = after_hp
				if owner.has("avatar_node") and is_instance_valid(owner["avatar_node"]):
					owner["avatar_node"].update_hp(after_hp, max_hp)
				_show_hero_skill(seat, "Liệt Chiến")
				_animate_showcase_card("Liệt Chiến", "⚔️ %s thắng Huyết Chiến, hồi 1 Máu!" % owner_name)
				_add_log("⚔️ [LIỆT CHIẾN] %s thắng Huyết Chiến nên hồi 1 Máu (%d/%d)." % [owner_name, after_hp, max_hp])
				AudioManager.play_skill()
		else:
			if seat == my_seat:
				_add_card_to_player_hand(_draw_card_from_pile())
			else:
				var drawn := _draw_card_from_pile()
				owner["hand_cards"].append(drawn)
				owner["hand_count"] = owner["hand_cards"].size()
				if owner.has("avatar_node") and is_instance_valid(owner["avatar_node"]):
					owner["avatar_node"].update_hand_count(owner["hand_count"])
			_animate_draw_to_seat(seat)
			_show_hero_skill(seat, "Liệt Chiến")
			_animate_showcase_card("Liệt Chiến", "⚔️ %s không thắng Huyết Chiến, rút 1 lá bài!" % owner_name)
			_add_log("⚔️ [LIỆT CHIẾN] %s không thắng Huyết Chiến nên rút 1 lá bài." % owner_name)
			AudioManager.play_skill()

func _trigger_local_giai_ach(general_data: Dictionary, delayed_name: String = "") -> void:
	if not _hero_has_skill(general_data, "giai_ach"):
		return
	var seat = int(general_data.get("seat", 0))
	var gen_name = str(general_data.get("name", "Tô Hiến Thành"))
	_animate_showcase_card("Giải Ách", "📜 %s kích hoạt [Giải Ách], thoát khỏi %s và rút 1 lá bài!" % [gen_name, delayed_name if not delayed_name.is_empty() else "cẩm nang trì hoãn"])
	_show_hero_skill(seat, "Giải Ách")
	_add_log("📜 <b>%s</b> kích hoạt [Giải Ách], thoát khỏi %s và được rút 1 lá bài!" % [gen_name, delayed_name if not delayed_name.is_empty() else "cẩm nang trì hoãn"])
	if seat == my_seat:
		_add_card_to_player_hand(_draw_card_from_pile())
	else:
		var c = _draw_card_from_pile()
		general_data["hand_cards"].append(c)
		general_data["hand_count"] = general_data["hand_cards"].size()
		if general_data.has("avatar_node") and is_instance_valid(general_data["avatar_node"]):
			general_data["avatar_node"].update_hand_count(general_data["hand_count"])

func _handle_dai_hong_thuy_judgement(seat_num: int) -> void:
	var g = generals_data[seat_num]
	if await _maybe_local_nullify_delayed(g, "Đại Hồng Thủy", "hủy phán xét Đại Hồng Thủy"):
		g["has_dai_hong_thuy"] = false
		g["has_lightning"] = false
		g["avatar_node"].set_delayed_trick("dai_hong_thuy", false)
		_trigger_local_giai_ach(g, "Đại Hồng Thủy")
		return
	_add_log("🌊 [GIAI ĐOẠN PHÁN XÉT] %s đang mang [Đại Hồng Thủy]! Bắt đầu lật bài phán xét..." % g["name"])
	_animate_showcase_card("Đại Hồng Thủy", "🌊 [Đại Hồng Thủy]: Phán xét bài Đen 1..6!")
	if not ai_fast_forward_active:
		await get_tree().create_timer(1.2).timeout
	else:
		await get_tree().process_frame

	var judge_card = _draw_card_from_pile()
	var j_suit = judge_card.get("suit", "")
	var j_rank = int(judge_card.get("rank", 0))
	var suit_name = _get_suit_name(j_suit)
	var rank_str = _format_rank(j_rank)

	# Điều kiện trúng Đại Hồng Thủy: Bài Đen từ 1 đến 6.
	var is_hit = (_get_card_color(j_suit) == "BLACK" and j_rank >= 1 and j_rank <= 6)
	var flood_caster := int(g.get("dai_hong_thuy_caster_seat", seat_num))
	g["dai_hong_thuy_caster_seat"] = 0
	if is_hit:
		g["has_dai_hong_thuy"] = false
		g["has_lightning"] = false
		if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			g["avatar_node"].set_delayed_trick("dai_hong_thuy", false)
		_animate_showcase_card("Đại Hồng Thủy ập đến!", "🌊🌊🌊 Lật [Bài %s %s]: ĐẠI HỒNG THỦY CUỐN TRÔI %s (-3 MÁU)!" % [rank_str, suit_name, g["name"]], judge_card)
		_show_judgement_result(true, "Đại Hồng Thủy", judge_card)
		_add_log("🌊🌊🌊 [Đại Hồng Thủy] ập đến! Lật [Bài %s %s] (bài Đen 1..6) → %s chịu 3 Sát Thương Thủy!" % [rank_str, suit_name, g["name"]])
		AudioManager.play_voice("Đại Hồng Thủy")
		AudioManager.play_skill()
		_apply_damage_to_general(seat_num, 3, flood_caster, "WATER", true)
		if not ai_fast_forward_active:
			await get_tree().create_timer(1.2).timeout
		else:
			await get_tree().process_frame
	else:
		g["has_dai_hong_thuy"] = false
		g["has_lightning"] = false
		if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			g["avatar_node"].set_delayed_trick("dai_hong_thuy", false)

		var next_seat = _get_next_alive_seat(seat_num)
		if next_seat > 0 and generals_data.has(next_seat):
			var next_g = generals_data[next_seat]
			next_g["has_dai_hong_thuy"] = true
			next_g["dai_hong_thuy_caster_seat"] = flood_caster
			next_g["has_lightning"] = true # Legacy state alias.
			if next_g.has("avatar_node") and is_instance_valid(next_g["avatar_node"]):
				next_g["avatar_node"].set_delayed_trick("dai_hong_thuy", true)
			_animate_showcase_card("Đại Hồng Thủy rút lui", "🌊 Phán xét [Bài %s %s] thoát hiểm! Chuyển sang %s!" % [rank_str, suit_name, next_g["name"]], judge_card)
			_show_judgement_result(false, "Đại Hồng Thủy", judge_card)
			_add_log("🌊 [Đại Hồng Thủy] Phán xét an toàn: Lật [Bài %s %s]. Lá Đại Hồng Thủy được truyền sang khu phán xét của %s (Ghế %d)!" % [rank_str, suit_name, next_g["name"], next_seat])
		else:
			_show_judgement_result(false, "Đại Hồng Thủy", judge_card)
			_add_log("🌊 [Đại Hồng Thủy] Phán xét an toàn: Lật [Bài %s %s]. Không còn tướng nhận, lá bài bị loại bỏ!" % [rank_str, suit_name])
		_trigger_local_giai_ach(g, "Đại Hồng Thủy")
		if not ai_fast_forward_active:
			await get_tree().create_timer(1.0).timeout
		else:
			await get_tree().process_frame

func _handle_supply_shortage_judgement(seat_num: int) -> bool:
	var g = generals_data[seat_num]
	if await _maybe_local_nullify_delayed(g, "Cắt Đường Lương", "hủy phán xét Cắt Đường Lương"):
		g["has_cat_luong"] = false
		g["avatar_node"].set_delayed_trick("supply_shortage", false)
		_trigger_local_giai_ach(g, "Cắt Đường Lương")
		return false
	_add_log("🌾 [PHÁN XÉT CẮT LƯƠNG] %s bị [Cắt Đường Lương]! Bắt đầu lật bài phán xét..." % g["name"])
	_animate_showcase_card("Cắt Đường Lương", "🌾 Phán xét: Không phải bài Vàng -> Cấm rút bài!")
	if not ai_fast_forward_active:
		await get_tree().create_timer(1.2).timeout
	else:
		await get_tree().process_frame

	var judge_card = _draw_card_from_pile()
	var j_suit = judge_card.get("suit", "")
	var j_rank = int(judge_card.get("rank", 0))
	var suit_name = _get_suit_name(j_suit)
	var rank_str = _format_rank(j_rank)

	g["has_cat_luong"] = false
	if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
		g["avatar_node"].set_delayed_trick("supply_shortage", false)

	# Thoát nếu lật được bài Vàng
	var is_safe = (_get_card_color(j_suit) == "YELLOW")
	if is_safe:
		_show_judgement_result(false, "Cắt Đường Lương", judge_card)
		_animate_showcase_card("Thoát Cắt Lương", "🌾 Lật [Bài %s %s]: Thoát hiểm! Được rút bài bình thường." % [rank_str, suit_name], judge_card)
		_add_log("🌾 [Cắt Đường Lương] Thoát hiểm: Lật [Bài %s %s] (bài Vàng) -> %s được rút bài!" % [rank_str, suit_name, g["name"]])
		AudioManager.play_parry()
		_trigger_local_giai_ach(g, "Cắt Đường Lương")
		if not ai_fast_forward_active:
			await get_tree().create_timer(1.0).timeout
		else:
			await get_tree().process_frame
		return false
	else:
		_show_judgement_result(true, "Cắt Đường Lương", judge_card)
		_animate_showcase_card("Bị Cắt Lương!", "🌾 Lật [Bài %s %s]: CẤM RÚT BÀI LƯỢT NÀY!" % [rank_str, suit_name], judge_card)
		_add_log("🌾 [Cắt Đường Lương] Hiệu lực: Lật [Bài %s %s] (Không phải bài Vàng) -> %s bị tước quyền rút bài!" % [rank_str, suit_name, g["name"]])
		AudioManager.play_voice("Cắt Đường Lương")
		AudioManager.play_skill()
		if not ai_fast_forward_active:
			await get_tree().create_timer(1.0).timeout
		else:
			await get_tree().process_frame
		return true

func _handle_acedia_judgement(seat_num: int) -> bool:
	var g = generals_data[seat_num]
	if await _maybe_local_nullify_delayed(g, "Trầm Ảo Sa Bẫy", "hủy phán xét Trầm Ảo Sa Bẫy"):
		g["has_tram_ao"] = false
		g["avatar_node"].set_delayed_trick("acedia", false)
		_trigger_local_giai_ach(g, "Trầm Ảo Sa Bẫy")
		return false
	_add_log("🕸️ [PHÁN XÉT TRẦM ẢO] %s bị [Trầm Ảo Sa Bẫy]! Bắt đầu lật bài phán xét..." % g["name"])
	_animate_showcase_card("Trầm Ảo Sa Bẫy", "🕸️ Phán xét: Không phải bài Đỏ -> Cấm ra bài!")
	if not ai_fast_forward_active:
		await get_tree().create_timer(1.2).timeout
	else:
		await get_tree().process_frame

	var judge_card = _draw_card_from_pile()
	var j_suit = judge_card.get("suit", "")
	var j_rank = int(judge_card.get("rank", 0))
	var suit_name = _get_suit_name(j_suit)
	var rank_str = _format_rank(j_rank)

	g["has_tram_ao"] = false
	if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
		g["avatar_node"].set_delayed_trick("acedia", false)

	# Thoát nếu lật được bài Đỏ
	var is_safe = (_get_card_color(j_suit) == "RED")
	if is_safe:
		_show_judgement_result(false, "Trầm Ảo Sa Bẫy", judge_card)
		_animate_showcase_card("Thoát Trầm Ảo", "🕸️ Lật [Bài %s %s]: Thoát bẫy! Được ra bài bình thường." % [rank_str, suit_name], judge_card)
		_add_log("🕸️ [Trầm Ảo Sa Bẫy] Thoát bẫy: Lật [Bài %s %s] (bài Đỏ) -> %s được ra bài!" % [rank_str, suit_name, g["name"]])
		AudioManager.play_parry()
		_trigger_local_giai_ach(g, "Trầm Ảo Sa Bẫy")
		if not ai_fast_forward_active:
			await get_tree().create_timer(1.0).timeout
		else:
			await get_tree().process_frame
		return false
	else:
		_show_judgement_result(true, "Trầm Ảo Sa Bẫy", judge_card)
		_animate_showcase_card("Sa Vào Trầm Ảo!", "🕸️ Lật [Bài %s %s]: BỎ QUA GIAI ĐOẠN RA BÀI!" % [rank_str, suit_name], judge_card)
		_add_log("🕸️ [Trầm Ảo Sa Bẫy] Hiệu lực: Lật [Bài %s %s] (Không phải bài Đỏ) -> %s mất lượt ra bài!" % [rank_str, suit_name, g["name"]])
		AudioManager.play_voice("Trầm Ảo Sa Bẫy")
		AudioManager.play_skill()
		if not ai_fast_forward_active:
			await get_tree().create_timer(1.0).timeout
		else:
			await get_tree().process_frame
		return true

func _next_turn() -> void:
	if is_game_over:
		return
	if is_network_mode:
		return
	if generals_data.has(current_turn_seat):
		var prev_g: Dictionary = generals_data[current_turn_seat]
		prev_g["is_wine_buff_active"] = false
		prev_g["wine_used_this_turn"] = false
		prev_g["hoi_ho_shield_active"] = bool(prev_g.get("is_alive", false)) and _hero_has_skill(prev_g, "hoi_ho") and not bool(prev_g.get("used_slash_in_own_turn", false))
		prev_g["used_slash_in_own_turn"] = false
	var next_seat = _get_next_alive_seat(current_turn_seat)
	if next_seat <= 0:
		next_seat = (current_turn_seat % battle_seat_count) + 1
	_start_turn(next_seat)

func _showcase_band() -> Vector2:
	var hand_top := hand_container.get_global_rect().position.y
	var middle_x := get_global_rect().get_center().x
	var upper := hand_top * 0.5
	for avatar in battle_seat_nodes.values():
		var plaque := (avatar as Control).get_node_or_null("BottomInfoPanel") as Control
		if not is_instance_valid(plaque) or not plaque.is_visible_in_tree():
			continue
		var rect := plaque.get_global_rect()
		if rect.end.x >= middle_x - 185.0 and rect.position.x <= middle_x + 185.0 and rect.end.y < hand_top - 70.0:
			upper = maxf(upper, rect.end.y)
	return Vector2(upper + 5.0, hand_top - 44.0)

func _update_showcase_layout() -> void:
	if not showcase_center or not is_instance_valid(showcase_center):
		return
	var reacting := dodge_modal.is_visible_in_tree()
	var band := _showcase_band()
	var middle := Vector2(get_global_rect().get_center().x, (band.x + band.y) * 0.5)
	var offset := get_global_transform().affine_inverse() * middle - size * 0.5
	if reacting:
		var box := $DodgeModal/Dim/Box as Control
		var rect := box.get_global_rect()
		var dock := Vector2(rect.position.x - 74.0, rect.get_center().y)
		offset = get_global_transform().affine_inverse() * dock - size * 0.5
	showcase_center.set_anchors_preset(Control.PRESET_CENTER)
	showcase_center.offset_left = offset.x
	showcase_center.offset_right = offset.x
	showcase_center.offset_top = offset.y
	showcase_center.offset_bottom = offset.y
	for record in showcase_entries:
		var entry: Control = record.node
		if is_instance_valid(entry):
			entry.visible = not reacting or (entry == showcase_entries.back().node and record.has("banner"))
			if record.has("banner"):
				record.banner.visible = not reacting

func _ensure_showcase_layer() -> void:
	if showcase_center and is_instance_valid(showcase_center):
		_update_showcase_layout()
		return
	showcase_center = CenterContainer.new()
	showcase_center.name = "ShowcaseCenter"
	showcase_center.use_top_left = true
	showcase_center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	showcase_center.z_as_relative = false
	showcase_center.z_index = 280
	add_child(showcase_center)
	_update_showcase_layout()
	showcase_row = HBoxContainer.new()
	showcase_row.name = "ShowcaseRow"
	showcase_row.alignment = BoxContainer.ALIGNMENT_CENTER
	showcase_row.add_theme_constant_override("separation", 14)
	showcase_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	showcase_center.add_child(showcase_row)
	center_showcase.visible = false

func _make_card_display_only(card_ui: CardUI) -> void:
	if not card_ui:
		return
	card_ui.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var click_button := card_ui.get_node_or_null("ClickButton") as Button
	if click_button:
		click_button.disabled = true
		click_button.focus_mode = Control.FOCUS_NONE
		click_button.mouse_filter = Control.MOUSE_FILTER_IGNORE

func _get_showcase_card_info(c_name: String, card_info: Dictionary = {}) -> Dictionary:
	var info = card_info.duplicate()
	if not info.is_empty() and not str(info.get("name", info.get("cardName", ""))).strip_edges().is_empty():
		return info
	var info_name = str(info.get("name", info.get("cardName", "")))
	if info_name != c_name:
		var last_name = str(last_played_card_info.get("name", last_played_card_info.get("cardName", "")))
		if last_name == c_name:
			info = last_played_card_info.duplicate()
		else:
			info = {}
	if info.is_empty() and CardDatabase:
		for candidate in CardDatabase.create_deck_80():
			if str(candidate.get("name", "")) == c_name:
				info = candidate.duplicate()
				break
	if info.is_empty():
		info = {"id": "showcase", "name": c_name, "rank": 0, "suit": "Spade", "category": 0, "desc": ""}
	elif str(info.get("name", info.get("cardName", ""))).strip_edges().is_empty():
		info["name"] = c_name
	return info

func _process_showcase_queue() -> void:
	if showcase_entries.is_empty():
		return
	var now = Time.get_ticks_msec() / 1000.0
	for idx in range(showcase_entries.size() - 1, -1, -1):
		var entry = showcase_entries[idx]
		var remaining: float = float(entry.get("expires_at", 0.0)) - now
		if remaining <= 0.0:
			var node = entry.get("node")
			if node and is_instance_valid(node):
				node.queue_free()
			showcase_entries.remove_at(idx)
		elif remaining < 0.18 and is_instance_valid(entry.node):
			entry.node.modulate.a = minf(entry.node.modulate.a, remaining / 0.18)
	if showcase_entries.is_empty() and showcase_center and is_instance_valid(showcase_center):
		showcase_center.visible = false

func _save_viewport_screenshot(path: String) -> void:
	if DisplayServer.get_name().to_lower().contains("headless"):
		return
	var texture = get_viewport().get_texture()
	if not texture:
		return
	var image = texture.get_image()
	if image:
		var global_path = ProjectSettings.globalize_path(path)
		if OS.has_environment("DVC_SCREENSHOT_DIR"):
			global_path = OS.get_environment("DVC_SCREENSHOT_DIR").path_join(path.get_file())
		if image.save_png(global_path) != OK:
			push_error("Không thể lưu ảnh: %s" % global_path)
			return
		print("[Screenshot] Đã lưu %s!" % global_path)

func _animate_showcase_card(c_name: String, banner_text: String, card_info: Dictionary = {}, duration_override: float = -1.0, source_seat: int = 0, override_face: bool = false) -> CardUI:
	if ai_fast_forward_active:
		return null
	_ensure_showcase_layer()

	# Giới hạn tối đa 2 lá bài cùng lúc giữa bàn để không tràn sang hai bên che khuất các tướng
	while showcase_entries.size() >= 2:
		var old = showcase_entries.pop_front()
		var old_node = old.get("node")
		if old_node and is_instance_valid(old_node):
			old_node.queue_free()

	var info = _get_showcase_card_info(c_name, card_info)
	var entry = VBoxContainer.new()
	entry.custom_minimum_size = Vector2(172, 0)
	entry.alignment = BoxContainer.ALIGNMENT_CENTER
	entry.mouse_filter = Control.MOUSE_FILTER_IGNORE
	entry.pivot_offset = Vector2(69, 102)
	entry.modulate.a = 0.0

	var band := _showcase_band()
	var target_s := clampf((band.y - band.x - 44.0) / 168.0, 0.5, 0.85)
	var target_scale = Vector2(target_s, target_s)
	var art_slot := Control.new()
	art_slot.custom_minimum_size = Vector2(172, 168 * target_s)
	art_slot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	entry.add_child(art_slot)

	var card_ui := CardUIScene.instantiate() as CardUI
	_make_card_display_only(card_ui)
	art_slot.add_child(card_ui)
	card_ui.pivot_offset = card_ui.size * 0.5
	card_ui.position = art_slot.custom_minimum_size * 0.5 - card_ui.pivot_offset
	card_ui.scale = target_scale
	card_ui.setup_card_data(
		str(info.get("id", "showcase")),
		str(info.get("name", c_name)),
		info.get("rank", 0),
		str(info.get("suit", "Spade")),
		int(info.get("category", info.get("cat", 0))),
		str(info.get("desc", "")),
		int(info.get("subType", -1)), override_face
	)

	var banner_panel = PanelContainer.new()
	banner_panel.custom_minimum_size = Vector2(172, 38)
	banner_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var banner_style = StyleBoxFlat.new()
	banner_style.bg_color = Color(0.05, 0.07, 0.12, 0.94)
	banner_style.border_width_left = 1
	banner_style.border_width_top = 1
	banner_style.border_width_right = 1
	banner_style.border_width_bottom = 1
	banner_style.border_color = Color(0.90, 0.78, 0.35, 0.85)
	banner_style.corner_radius_top_left = 6
	banner_style.corner_radius_top_right = 6
	banner_style.corner_radius_bottom_right = 6
	banner_style.corner_radius_bottom_left = 6
	banner_style.content_margin_left = 6
	banner_style.content_margin_right = 6
	banner_style.content_margin_top = 2
	banner_style.content_margin_bottom = 2
	banner_panel.add_theme_stylebox_override("panel", banner_style)

	var banner = Label.new()
	banner.text = banner_text if c_name in banner_text else "%s · %s" % [c_name, banner_text]
	banner.max_lines_visible = 2
	banner.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	banner.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	banner.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	banner.custom_minimum_size.y = 32.0
	banner.add_theme_font_size_override("font_size", 14)
	banner.add_theme_color_override("font_color", Color(1.0, 0.92, 0.65, 1.0))
	banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	banner_panel.add_child(banner)
	entry.add_child(banner_panel)

	showcase_row.add_child(entry)
	var display_duration = duration_override if duration_override > 0.0 else (3.0 if "Phán xét" in banner_text or "Lật [" in banner_text else (3.0 if _is_aoe_showcase(c_name, banner_text) else 2.0))
	showcase_entries.append({
		"node": entry,
		"banner": banner_panel,
		"expires_at": Time.get_ticks_msec() / 1000.0 + display_duration
	})
	showcase_center.visible = true
	_update_showcase_layout()
	var tw := entry.create_tween().set_parallel(true)
	tw.tween_property(entry, "modulate:a", 1.0, 0.16)
	if not AudioManager.reduced_motion:
		var arrival := Vector2(0, 24)
		var origin := _get_seat_ray_anchor(source_seat)
		if origin != Vector2.ZERO:
			arrival = (origin - showcase_center.global_position).limit_length(112.0)
		var landing := card_ui.position
		tw.tween_property(card_ui, "position", landing, 0.22).from(landing + arrival).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	return card_ui

func _animate_nhiep_chinh_duel(data: Dictionary) -> void:
	if ai_fast_forward_active:
		return
	_ensure_showcase_layer()

	for entry in showcase_entries:
		var node = entry.get("node")
		if node and is_instance_valid(node):
			node.queue_free()
	showcase_entries.clear()

	var dvn_seat: int = int(data.get("casterSeat", 0))
	var opp_seat: int = int(data.get("targetSeat", 0))
	var dvn_card_data: Dictionary = data.get("dvnCard", {})
	var opp_card_data: Dictionary = data.get("oppCard", {})
	var dvn_rank: int = int(data.get("dvnRank", dvn_card_data.get("rank", 0)))
	var opp_rank: int = int(data.get("oppRank", opp_card_data.get("rank", 0)))
	var dvn_won: bool = bool(data.get("dvnWon", dvn_rank > opp_rank))

	var dvn_name: String = str(data.get("dvnGeneralName", ""))
	if dvn_name.is_empty():
		dvn_name = generals_data[dvn_seat].get("name", "Dương Vân Nga") if generals_data.has(dvn_seat) else "Dương Vân Nga"

	var opp_name: String = str(data.get("oppGeneralName", ""))
	if opp_name.is_empty():
		opp_name = generals_data[opp_seat].get("name", "Ghế %d" % opp_seat) if generals_data.has(opp_seat) else "Đối thủ"

	var duel_wrapper = PanelContainer.new()
	duel_wrapper.name = "NhiepChinhDuelWrapper"
	duel_wrapper.custom_minimum_size = Vector2(410, 255)
	duel_wrapper.mouse_filter = Control.MOUSE_FILTER_IGNORE
	duel_wrapper.pivot_offset = Vector2(205, 127.5)
	duel_wrapper.modulate.a = 0.0

	var duel_scale: float = 0.52 if battle_seat_count == 8 else 0.58
	var target_duel_scale = Vector2(duel_scale, duel_scale)
	duel_wrapper.scale = target_duel_scale * 0.75

	var wrapper_style = StyleBoxFlat.new()
	wrapper_style.bg_color = Color(0.03, 0.045, 0.08, 0.94)
	wrapper_style.border_width_left = 2
	wrapper_style.border_width_top = 2
	wrapper_style.border_width_right = 2
	wrapper_style.border_width_bottom = 2
	wrapper_style.border_color = Color(0.85, 0.70, 0.28, 0.95)
	wrapper_style.corner_radius_top_left = 12
	wrapper_style.corner_radius_top_right = 12
	wrapper_style.corner_radius_bottom_right = 12
	wrapper_style.corner_radius_bottom_left = 12
	wrapper_style.content_margin_left = 12
	wrapper_style.content_margin_right = 12
	wrapper_style.content_margin_top = 6
	wrapper_style.content_margin_bottom = 6
	wrapper_style.shadow_color = Color(0, 0, 0, 0.7)
	wrapper_style.shadow_size = 12
	duel_wrapper.add_theme_stylebox_override("panel", wrapper_style)

	var main_vbox = VBoxContainer.new()
	main_vbox.mouse_filter = Control.MOUSE_FILTER_IGNORE
	main_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
	main_vbox.add_theme_constant_override("separation", 6)
	duel_wrapper.add_child(main_vbox)

	var title_lbl = Label.new()
	title_lbl.text = "👑 ĐẤU ĐIỂM [NHIẾP CHÍNH] 👑"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 13)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.45, 1.0))
	main_vbox.add_child(title_lbl)

	var duel_row = HBoxContainer.new()
	duel_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	duel_row.alignment = BoxContainer.ALIGNMENT_CENTER
	duel_row.add_theme_constant_override("separation", 16)
	main_vbox.add_child(duel_row)

	var col_dvn = _build_duel_card_column(dvn_name, dvn_card_data, dvn_won, true)
	duel_row.add_child(col_dvn)

	var vs_box = VBoxContainer.new()
	vs_box.custom_minimum_size = Vector2(90, 210)
	vs_box.alignment = BoxContainer.ALIGNMENT_CENTER
	vs_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vs_box.add_theme_constant_override("separation", 6)

	var vs_lbl = Label.new()
	vs_lbl.text = "⚔️ VS ⚔️"
	vs_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vs_lbl.add_theme_font_size_override("font_size", 16)
	vs_lbl.add_theme_color_override("font_color", Color(1.0, 0.9, 0.5, 1.0))
	vs_box.add_child(vs_lbl)

	var rank_str_dvn = _format_duel_rank(dvn_rank)
	var rank_str_opp = _format_duel_rank(opp_rank)
	var score_lbl = Label.new()
	score_lbl.text = "Điểm:\n%s  vs  %s" % [rank_str_dvn, rank_str_opp]
	score_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	score_lbl.add_theme_font_size_override("font_size", 12)
	score_lbl.add_theme_color_override("font_color", Color(0.85, 0.92, 1.0, 1.0))
	vs_box.add_child(score_lbl)

	var outcome_lbl = Label.new()
	outcome_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	outcome_lbl.add_theme_font_size_override("font_size", 11)
	if dvn_won:
		outcome_lbl.text = "Dương Vân Nga\nThắng!"
		outcome_lbl.add_theme_color_override("font_color", Color(0.35, 0.95, 0.55, 1.0))
	else:
		outcome_lbl.text = "Dương Vân Nga\nThất Bại!"
		outcome_lbl.add_theme_color_override("font_color", Color(1.0, 0.45, 0.45, 1.0))
	vs_box.add_child(outcome_lbl)

	duel_row.add_child(vs_box)

	var col_opp = _build_duel_card_column(opp_name, opp_card_data, not dvn_won, false)
	duel_row.add_child(col_opp)

	showcase_row.add_child(duel_wrapper)
	showcase_center.visible = true

	var display_duration := 4.2
	showcase_entries.append({
		"node": duel_wrapper,
		"expires_at": Time.get_ticks_msec() / 1000.0 + display_duration
	})

	_add_log(str(data.get("description", "👑 [Nhiếp Chính] Đấu điểm!")))
	if not is_network_mode:
		_show_hero_skill(dvn_seat, "Nhiếp Chính")

	var tw = create_tween().set_parallel(true)
	tw.tween_property(duel_wrapper, "modulate:a", 1.0, 0.2)
	tw.tween_property(duel_wrapper, "scale", target_duel_scale, 0.28).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _build_duel_card_column(general_name: String, card_data: Dictionary, is_winner: bool, is_dvn: bool) -> VBoxContainer:
	var col = VBoxContainer.new()
	col.custom_minimum_size = Vector2(130, 220)
	col.alignment = BoxContainer.ALIGNMENT_CENTER
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_theme_constant_override("separation", 4)

	# 1. Tên tướng đã xuất bài đó
	var name_panel = PanelContainer.new()
	name_panel.custom_minimum_size = Vector2(128, 22)
	name_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var name_style = StyleBoxFlat.new()
	name_style.bg_color = Color(0.06, 0.09, 0.16, 0.96)
	name_style.border_width_left = 1
	name_style.border_width_top = 1
	name_style.border_width_right = 1
	name_style.border_width_bottom = 1
	name_style.border_color = Color(0.95, 0.80, 0.30, 0.95) if is_dvn else Color(0.40, 0.80, 1.0, 0.85)
	name_style.corner_radius_top_left = 6
	name_style.corner_radius_top_right = 6
	name_style.corner_radius_bottom_right = 6
	name_style.corner_radius_bottom_left = 6
	name_style.content_margin_left = 4
	name_style.content_margin_right = 4
	name_style.content_margin_top = 2
	name_style.content_margin_bottom = 2
	name_panel.add_theme_stylebox_override("panel", name_style)

	var name_lbl = Label.new()
	name_lbl.text = ("👑 " if is_dvn else "⚔️ ") + general_name
	name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	name_lbl.add_theme_font_size_override("font_size", 10)
	name_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.60, 1.0) if is_dvn else Color(0.85, 0.95, 1.0, 1.0))
	name_lbl.clip_text = true
	name_panel.add_child(name_lbl)
	col.add_child(name_panel)

	# 2. Lá bài xuất ra
	var c_name = str(card_data.get("name", "Bài"))
	var info = _get_showcase_card_info(c_name, card_data)
	var card_ui = CardUIScene.instantiate()
	_make_card_display_only(card_ui)
	col.add_child(card_ui)
	card_ui.setup_card_data(
		str(info.get("id", "duel_card")),
		str(info.get("name", c_name)),
		info.get("rank", 0),
		str(info.get("suit", "Spade")),
		int(info.get("category", info.get("cat", 0))),
		str(info.get("desc", "")),
		int(info.get("subType", -1)),
		true
	)

	# 3. 1 chữ Thắng và 1 chữ Thua (Result Badge)
	var result_panel = PanelContainer.new()
	result_panel.custom_minimum_size = Vector2(128, 26)
	result_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var res_style = StyleBoxFlat.new()
	if is_winner:
		res_style.bg_color = Color(0.05, 0.26, 0.12, 0.98)
		res_style.border_width_left = 2
		res_style.border_width_top = 2
		res_style.border_width_right = 2
		res_style.border_width_bottom = 2
		res_style.border_color = Color(0.25, 0.95, 0.50, 1.0)
		res_style.shadow_color = Color(0.15, 0.85, 0.40, 0.45)
		res_style.shadow_size = 6
	else:
		res_style.bg_color = Color(0.26, 0.05, 0.07, 0.98)
		res_style.border_width_left = 2
		res_style.border_width_top = 2
		res_style.border_width_right = 2
		res_style.border_width_bottom = 2
		res_style.border_color = Color(1.0, 0.35, 0.35, 1.0)
		res_style.shadow_color = Color(0.85, 0.15, 0.15, 0.35)
		res_style.shadow_size = 5
	res_style.corner_radius_top_left = 6
	res_style.corner_radius_top_right = 6
	res_style.corner_radius_bottom_right = 6
	res_style.corner_radius_bottom_left = 6
	res_style.content_margin_top = 2
	res_style.content_margin_bottom = 2
	result_panel.add_theme_stylebox_override("panel", res_style)

	var res_lbl = Label.new()
	res_lbl.text = "👑 THẮNG" if is_winner else "❌ THUA"
	res_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	res_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	res_lbl.add_theme_font_size_override("font_size", 12)
	res_lbl.add_theme_color_override("font_color", Color(0.45, 1.0, 0.65, 1.0) if is_winner else Color(1.0, 0.60, 0.60, 1.0))
	result_panel.add_child(res_lbl)
	col.add_child(result_panel)

	return col

func _animate_tien_thoai_morph(caster_seat: int, from_name: String, to_name: String, card_info: Dictionary = {}, duration_override: float = 3.4) -> void:
	var source := _get_showcase_card_info(from_name)
	var result := _get_showcase_card_info(to_name)
	source["suit"] = card_info.get("suit", source.get("suit", "Heart"))
	source["rank"] = card_info.get("rank", source.get("rank", 0))
	var card := _animate_showcase_card(from_name, "%s → %s" % [from_name, to_name], source, duration_override, caster_seat, true)
	if not is_instance_valid(card):
		return
	if not is_network_mode:
		_show_hero_skill(caster_seat, "Tiến Thoái")

	var face_scale := card.scale.x
	var flip := card.create_tween()
	if not AudioManager.reduced_motion:
		flip.tween_interval(0.28)
		flip.tween_property(card, "scale:x", face_scale * 0.04, 0.13).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	flip.tween_callback(func():
		card.setup_card_data(str(result.get("id", "")), to_name, source.rank, str(source.suit), int(result.get("category", result.get("cat", 0))), str(result.get("desc", "")), int(result.get("subType", -1)), true)
		if to_name == "Trảm":
			AudioManager.play_slash()
		else:
			AudioManager.play_parry()
	)
	if not AudioManager.reduced_motion:
		flip.tween_property(card, "scale:x", face_scale, 0.16).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

func _is_aoe_showcase(c_name: String, banner_text: String) -> bool:
	return c_name in ["Giặc Tới", "Mưa Tên Liên Châu"] \
		or "Giặc Tới" in banner_text \
		or "Mưa Tên Liên Châu" in banner_text

func _show_toast(msg: String) -> void:
	if desc_text and is_instance_valid(desc_text):
		desc_text.text = "⚠️ " + msg
	_add_log("⚠️ " + msg)

func _add_log(msg: String) -> void:
	msg = _normalize_log_markup(msg)
	history_entries.append(msg)
	if history_entries.size() > 50:
		history_entries.pop_front()
	if log_text:
		log_text.text += "\n" + msg
		log_text.scroll_to_line(log_text.get_line_count() - 1)
	_queue_history_refresh()

func _setup_battle_utility_bar() -> void:
	if battle_util_bar and is_instance_valid(battle_util_bar):
		return
	battle_util_bar = HBoxContainer.new()
	battle_util_bar.name = "TopUtilBar"
	battle_util_bar.z_index = 45
	battle_util_bar.set_anchors_preset(PRESET_TOP_RIGHT)
	battle_util_bar.offset_left = -268.0
	battle_util_bar.offset_top = 10.0
	battle_util_bar.offset_right = -90.0
	battle_util_bar.offset_bottom = 38.0
	battle_util_bar.alignment = BoxContainer.ALIGNMENT_END
	battle_util_bar.add_theme_constant_override("separation", 6)

	var make_util_btn := func(label_text: String, tip: String, min_w: float, accent: Color) -> Button:
		var b := Button.new()
		b.text = label_text
		b.tooltip_text = tip
		b.custom_minimum_size = Vector2(min_w, 28)
		b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
		b.add_theme_font_size_override("font_size", 11)
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(0.055, 0.09, 0.15, 0.94)
		sb.border_color = accent
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(6)
		var hb := sb.duplicate() as StyleBoxFlat
		hb.bg_color = Color(0.12, 0.17, 0.26, 0.98)
		hb.border_color = Color(1.0, 0.88, 0.45, 1.0)
		b.add_theme_stylebox_override("normal", sb)
		b.add_theme_stylebox_override("hover", hb)
		b.add_theme_stylebox_override("pressed", hb)
		b.add_theme_color_override("font_color", Color(0.95, 0.93, 0.88, 1.0))
		b.add_theme_color_override("font_hover_color", Color.WHITE)
		return b

	battle_util_audio_btn = make_util_btn.call("🔇" if (AudioManager and AudioManager.is_muted) else "🔊", "Cài đặt âm lượng trận đấu", 34.0, Color(0.42, 0.78, 0.96, 0.85))
	battle_util_audio_btn.pressed.connect(_show_battle_audio_popup)
	battle_util_bar.add_child(battle_util_audio_btn)

	var guide_btn: Button = make_util_btn.call("📖 Luật", "Hướng dẫn luật chơi, loại bài & cự ly", 64.0, Color(0.92, 0.72, 0.28, 0.85))
	guide_btn.pressed.connect(_show_battle_rules_popup)
	battle_util_bar.add_child(guide_btn)

	var leave_btn: Button = make_util_btn.call("🏳️ Thoát", "Rời trận đấu hoặc đầu hàng", 66.0, Color(0.88, 0.36, 0.36, 0.85))
	leave_btn.pressed.connect(_show_battle_leave_confirm_popup)
	battle_util_bar.add_child(leave_btn)

	if has_node("TableTop"):
		$TableTop.add_child(battle_util_bar)
	else:
		add_child(battle_util_bar)

func _create_battle_util_modal(title_text: String, accent: Color, modal_size: Vector2 = Vector2(460, 310)) -> VBoxContainer:
	if battle_util_popup and is_instance_valid(battle_util_popup):
		battle_util_popup.queue_free()
	battle_util_popup = Control.new()
	battle_util_popup.name = "BattleUtilPopup"
	battle_util_popup.set_anchors_preset(PRESET_FULL_RECT)
	battle_util_popup.z_as_relative = false
	battle_util_popup.z_index = 420
	battle_util_popup.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(battle_util_popup)

	var dim := ColorRect.new()
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.color = Color(0.01, 0.02, 0.05, 0.78)
	dim.gui_input.connect(func(ev: InputEvent):
		if ev is InputEventMouseButton and ev.pressed and ev.button_index == MOUSE_BUTTON_LEFT:
			if is_instance_valid(battle_util_popup):
				battle_util_popup.queue_free()
	)
	battle_util_popup.add_child(dim)

	var center := CenterContainer.new()
	center.set_anchors_preset(PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	battle_util_popup.add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = modal_size
	panel.mouse_filter = Control.MOUSE_FILTER_STOP
	var ps := StyleBoxFlat.new()
	ps.bg_color = Color(0.05, 0.075, 0.13, 0.98)
	ps.border_color = accent
	ps.set_border_width_all(2)
	ps.set_corner_radius_all(14)
	ps.content_margin_left = 18
	ps.content_margin_right = 18
	ps.content_margin_top = 14
	ps.content_margin_bottom = 16
	ps.shadow_color = Color(0, 0, 0, 0.72)
	ps.shadow_size = 18
	panel.add_theme_stylebox_override("panel", ps)
	center.add_child(panel)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	panel.add_child(vbox)

	var hdr := HBoxContainer.new()
	var title := Label.new()
	title.text = title_text
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 16)
	title.add_theme_color_override("font_color", Color(1.0, 0.90, 0.45, 1.0))
	hdr.add_child(title)
	var close_btn := Button.new()
	close_btn.text = "✕"
	close_btn.custom_minimum_size = Vector2(30, 28)
	var csb := StyleBoxFlat.new()
	csb.bg_color = Color(0.14, 0.15, 0.20, 0.95)
	csb.border_color = Color(0.55, 0.48, 0.35, 0.8)
	csb.set_border_width_all(1)
	csb.set_corner_radius_all(6)
	close_btn.add_theme_stylebox_override("normal", csb)
	close_btn.add_theme_stylebox_override("hover", csb)
	close_btn.add_theme_color_override("font_color", Color(0.95, 0.92, 0.85, 1.0))
	close_btn.pressed.connect(func():
		if is_instance_valid(battle_util_popup):
			battle_util_popup.queue_free()
	)
	hdr.add_child(close_btn)
	vbox.add_child(hdr)
	return vbox

func _show_battle_audio_popup() -> void:
	var vbox := _create_battle_util_modal("🔊 ÂM THANH TRẬN ĐẤU", Color(0.42, 0.78, 0.96, 0.95), Vector2(420, 270))
	var motion := CheckButton.new()
	motion.text = "Giảm chớp và rung"
	motion.button_pressed = AudioManager.reduced_motion
	motion.toggled.connect(AudioManager.set_reduced_motion)
	vbox.add_child(motion)
	var mute_row := HBoxContainer.new()
	var mute_lbl := Label.new()
	mute_lbl.text = "Chế độ âm thanh"
	mute_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mute_lbl.add_theme_font_size_override("font_size", 13)
	mute_lbl.add_theme_color_override("font_color", Color(0.92, 0.94, 0.98, 1.0))
	mute_row.add_child(mute_lbl)
	var mute_btn := Button.new()
	mute_btn.custom_minimum_size = Vector2(124, 30)
	var _sync := func() -> void:
		var muted := AudioManager != null and AudioManager.is_muted
		mute_btn.text = "🔇 ĐANG TẮT" if muted else "🔊 ĐANG BẬT"
		if is_instance_valid(battle_util_audio_btn):
			battle_util_audio_btn.text = "🔇" if muted else "🔊"
		var mb := StyleBoxFlat.new()
		mb.bg_color = Color(0.28, 0.12, 0.14, 0.95) if muted else Color(0.08, 0.25, 0.20, 0.95)
		mb.border_color = Color(0.95, 0.42, 0.42, 0.9) if muted else Color(0.32, 0.88, 0.65, 0.9)
		mb.set_border_width_all(1)
		mb.set_corner_radius_all(6)
		mute_btn.add_theme_stylebox_override("normal", mb)
		mute_btn.add_theme_stylebox_override("hover", mb)
		mute_btn.add_theme_color_override("font_color", Color.WHITE)
	_sync.call()
	mute_btn.pressed.connect(func():
		if AudioManager:
			AudioManager.toggle_mute()
		_sync.call()
	)
	mute_row.add_child(mute_btn)
	vbox.add_child(mute_row)

	var channels := [
		{"key": "bgm", "title": "Nhạc nền (BGM)", "val": int(round((AudioManager.bgm_volume if AudioManager else 0.8) * 100.0))},
		{"key": "sfx", "title": "Hiệu ứng (SFX)", "val": int(round((AudioManager.sfx_volume if AudioManager else 0.9) * 100.0))},
		{"key": "voice", "title": "Giọng nói tướng", "val": int(round((AudioManager.voice_volume if AudioManager else 0.95) * 100.0))},
	]
	for ch in channels:
		var row := VBoxContainer.new()
		row.add_theme_constant_override("separation", 2)
		var top := HBoxContainer.new()
		var nl := Label.new()
		nl.text = str(ch["title"])
		nl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		nl.add_theme_font_size_override("font_size", 12)
		nl.add_theme_color_override("font_color", Color(0.84, 0.88, 0.96, 1.0))
		top.add_child(nl)
		var pl := Label.new()
		pl.text = "%d%%" % int(ch["val"])
		pl.add_theme_font_size_override("font_size", 12)
		pl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.45, 1.0))
		top.add_child(pl)
		row.add_child(top)
		var sl := HSlider.new()
		sl.min_value = 0
		sl.max_value = 100
		sl.step = 1
		sl.value = ch["val"]
		var ck: String = str(ch["key"])
		sl.value_changed.connect(func(v: float):
			pl.text = "%d%%" % int(round(v))
			if AudioManager:
				if AudioManager.is_muted and v > 0:
					AudioManager.set_muted(false)
					_sync.call()
				match ck:
					"bgm": AudioManager.set_bgm_volume(v / 100.0)
					"sfx": AudioManager.set_sfx_volume(v / 100.0)
					"voice": AudioManager.set_voice_volume(v / 100.0)
		)
		row.add_child(sl)
		vbox.add_child(row)

func _show_battle_rules_popup() -> void:
	var vbox := _create_battle_util_modal("📖 HƯỚNG DẪN LUẬT CHƠI & CỰ LY", Color(0.92, 0.72, 0.28, 0.95), Vector2(560, 360))
	var rich := RichTextLabel.new()
	rich.bbcode_enabled = true
	rich.fit_content = true
	rich.size_flags_vertical = Control.SIZE_EXPAND_FILL
	rich.add_theme_font_size_override("normal_font_size", 13)
	rich.text = """[b][color=#FFD86B]Nhóm lá bài & Cự ly chiến đấu:[/color][/b]
• [b]Cơ Bản:[/b] [b]Trảm[/b] (mỗi lượt 1 lần trong tầm đánh), [b]Đỡ[/b] (né Trảm), [b]Bánh Chưng[/b] (hồi +1 Máu), [b]Hủ Rượu[/b] (+1 sát thương Trảm kế hoặc tự cứu Cận Tử).
• [b]Cẩm Nang:[/b] Mưu lược dùng ngay trong lượt (Rút 2 lá, Thân Chinh, Giặc Tới, Mưa Tên Liên Châu, Bắt Lính, Thủy Triều Rút, Diệu Kế Phá Mưu...).
• [b]Trì Hoãn:[/b] Gài vào khu phán xét đầu lượt (Cắt Đường Lương, Trầm Ảo Sa Bẫy, Đại Hồng Thủy, Bãi Cọc Bạch Đằng).
• [b]Trang Bị & Cự ly:[/b] [b]Vũ Khí[/b] mở rộng tầm đánh Trảm; [b]Ngựa -1[/b] kéo gần mục tiêu; [b]Ngựa +1[/b] đẩy xa kẻ địch đánh tới bạn.

[b][color=#5CE1E6]Thao tác nhanh trên bàn:[/color][/b]
• Chạm 1 lần để chọn lá bài → chọn mục tiêu sáng viền → bấm [b]Xuất bài[/b].
• Hoặc [b]KÉO THẢ[/b] lá bài trực tiếp lên bàn / vào tướng mục tiêu để đánh nhanh!
• [b]NHẤN GIỮ (0.35s)[/b] hoặc rê chuột lên lá bài để xem chi tiết phóng to."""
	vbox.add_child(rich)

func _show_battle_leave_confirm_popup() -> void:
	var is_ranked_online := is_network_mode and not battle_mode_id.begins_with("practice")
	var observing := not bool(generals_data.get(my_seat, {}).get("is_alive", true))
	var vbox := _create_battle_util_modal("🏳️ XÁC NHẬN RỜI TRẬN", Color(0.92, 0.38, 0.38, 0.95), Vector2(450, 220))
	var desc := Label.new()
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc.add_theme_font_size_override("font_size", 13)
	desc.add_theme_color_override("font_color", Color(0.90, 0.92, 0.97, 1.0))
	desc.text = "Bạn vẫn đang trong trận đấu!\n" + ("Nếu rời trận Xếp Hạng ngay lúc này, BOT sẽ tự đánh thay ghế của bạn cho tới hết trận." if is_ranked_online else "Thoát ván Đấu Tập ngay lúc này và quay về Sảnh chính?")
	if observing:
		desc.text = "Bạn đang quan sát. Ở lại đến cuối trận để xem kết quả và nhận thưởng. Về sảnh sẽ đóng bàn đấu này."
	vbox.add_child(desc)

	var btn_row := HBoxContainer.new()
	btn_row.alignment = BoxContainer.ALIGNMENT_END
	btn_row.add_theme_constant_override("separation", 10)
	var stay_btn := Button.new()
	stay_btn.text = "Tiếp tục quan sát" if observing else "Ở lại chiến đấu"
	stay_btn.custom_minimum_size = Vector2(150, 38)
	stay_btn.pressed.connect(func():
		if is_instance_valid(battle_util_popup):
			battle_util_popup.queue_free()
	)
	btn_row.add_child(stay_btn)

	var quit_btn := Button.new()
	quit_btn.text = "Rời trận ngay" if is_ranked_online and not observing else "Về sảnh"
	quit_btn.custom_minimum_size = Vector2(170, 38)
	var qsb := StyleBoxFlat.new()
	qsb.bg_color = Color(0.55, 0.14, 0.14, 0.96)
	qsb.border_color = Color(1.0, 0.55, 0.45, 0.95)
	qsb.set_border_width_all(1)
	qsb.set_corner_radius_all(8)
	quit_btn.add_theme_stylebox_override("normal", qsb)
	quit_btn.add_theme_stylebox_override("hover", qsb)
	quit_btn.add_theme_color_override("font_color", Color.WHITE)
	quit_btn.pressed.connect(func():
		Engine.time_scale = 1.0
		ai_fast_forward_active = false
		if NetworkClient:
			NetworkClient.clear_active_match()
			NetworkClient.room_id = ""
		if AppwriteMatchmaking:
			AppwriteMatchmaking.current_room = {}
			AppwriteMatchmaking.draft_slots.clear()
		get_tree().change_scene_to_file("res://scenes/home.tscn")
	)
	btn_row.add_child(quit_btn)
	vbox.add_child(btn_row)

func _setup_victory_modal_stats() -> Dictionary:
	var dmg := match_damage_dealt
	var played := match_cards_used
	if is_network_mode:
		if not server_match_player_stats.is_empty():
			dmg = int(server_match_player_stats.get("damageDealt", dmg))
			played = int(server_match_player_stats.get("cardsPlayed", played))
		else:
			played = network_cards_used_from_actions
	var my_gen: Dictionary = generals_data.get(my_seat, {})
	var hp_max := maxi(1, int(my_gen.get("max_hp", 4)))
	var hp_now := clampi(int(my_gen.get("hp", 0)), 0, hp_max)
	return {"dmg": dmg, "played": played, "hp": hp_now, "max_hp": hp_max, "hero_name": str(my_gen.get("name", "Tướng Quân"))}

func _on_practice_replay_clicked() -> void:
	Engine.time_scale = 1.0
	ai_fast_forward_active = false
	_claim_match_reward()
	if NetworkClient:
		NetworkClient.pending_offline_practice = true
		NetworkClient.active_mode_id = "practice_2v2"
		NetworkClient.clear_active_match()
		NetworkClient.room_id = ""
	if AppwriteMatchmaking:
		AppwriteMatchmaking.current_room = {}
	get_tree().reload_current_scene()

func _setup_history_ui() -> void:
	if log_panel and is_instance_valid(log_panel):
		log_panel.visible = false
	history_entries = ["📜 Bắt đầu trận chiến 2v2."]
	history_button = Button.new()
	history_button.name = "HistoryButton"
	history_button.text = "📜  NHẬT KÝ"
	history_button.tooltip_text = "Mở nhật ký diễn biến trận đấu"
	history_button.custom_minimum_size = Vector2(124, 28)
	history_button.size = Vector2(124, 28)
	history_button.set_anchors_preset(PRESET_TOP_LEFT)
	history_button.position = Vector2(12, 10)
	history_button.z_index = 40
	var button_style = StyleBoxFlat.new()
	button_style.bg_color = Color(0.055, 0.09, 0.15, 0.97)
	button_style.border_width_left = 2
	button_style.border_width_top = 2
	button_style.border_width_right = 2
	button_style.border_width_bottom = 2
	button_style.border_color = Color(0.92, 0.69, 0.24, 0.95)
	button_style.corner_radius_top_left = 6
	button_style.corner_radius_top_right = 6
	button_style.corner_radius_bottom_left = 6
	button_style.corner_radius_bottom_right = 6
	button_style.shadow_color = Color(0.0, 0.0, 0.0, 0.55)
	button_style.shadow_size = 6
	history_button.add_theme_stylebox_override("normal", button_style)
	var hover_style = button_style.duplicate()
	hover_style.bg_color = Color(0.12, 0.18, 0.26, 1.0)
	hover_style.border_color = Color(1.0, 0.84, 0.40, 1.0)
	history_button.add_theme_stylebox_override("hover", hover_style)
	history_button.add_theme_color_override("font_color", Color(1.0, 0.88, 0.45, 1.0))
	history_button.add_theme_font_size_override("font_size", 12)
	history_button.pressed.connect(_show_history_popup)
	add_child(history_button)

	history_popup = Control.new()
	history_popup.name = "HistoryPopup"
	history_popup.set_anchors_preset(PRESET_FULL_RECT)
	history_popup.mouse_filter = MOUSE_FILTER_STOP
	history_popup.z_as_relative = false
	history_popup.z_index = 320
	history_popup.visible = false
	add_child(history_popup)

	var dim = ColorRect.new()
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.color = Color(0.01, 0.02, 0.05, 0.82)
	dim.mouse_filter = MOUSE_FILTER_STOP
	history_popup.add_child(dim)

	var center = CenterContainer.new()
	center.set_anchors_preset(PRESET_FULL_RECT)
	dim.add_child(center)
	var panel = PanelContainer.new()
	panel.name = "HistoryPanel"
	panel.custom_minimum_size = Vector2(900, 580)
	var panel_style = StyleBoxFlat.new()
	panel_style.bg_color = Color(0.035, 0.055, 0.095, 0.99)
	panel_style.border_width_left = 2
	panel_style.border_width_top = 2
	panel_style.border_width_right = 2
	panel_style.border_width_bottom = 2
	panel_style.border_color = Color(0.91, 0.70, 0.26, 0.95)
	panel_style.corner_radius_top_left = 8
	panel_style.corner_radius_top_right = 8
	panel_style.corner_radius_bottom_left = 8
	panel_style.corner_radius_bottom_right = 8
	panel_style.shadow_color = Color(0.0, 0.0, 0.0, 0.8)
	panel_style.shadow_size = 26
	panel.add_theme_stylebox_override("panel", panel_style)
	center.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 20)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_right", 20)
	margin.add_theme_constant_override("margin_bottom", 18)
	panel.add_child(margin)
	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 8)
	margin.add_child(vbox)
	var header = HBoxContainer.new()
	header.custom_minimum_size = Vector2(0, 38)
	vbox.add_child(header)
	var title = Label.new()
	title.text = "NHẬT KÝ TRẬN ĐẤU"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 19)
	title.add_theme_color_override("font_color", Color(1.0, 0.86, 0.42, 1.0))
	title.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	header.add_child(title)
	history_count_label = Label.new()
	history_count_label.custom_minimum_size = Vector2(116, 30)
	history_count_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	history_count_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	history_count_label.add_theme_font_size_override("font_size", 11)
	history_count_label.add_theme_color_override("font_color", Color(0.70, 0.86, 1.0, 1.0))
	var count_style = StyleBoxFlat.new()
	count_style.bg_color = Color(0.08, 0.16, 0.25, 0.95)
	count_style.border_width_left = 1
	count_style.border_width_top = 1
	count_style.border_width_right = 1
	count_style.border_width_bottom = 1
	count_style.border_color = Color(0.28, 0.58, 0.88, 0.82)
	count_style.corner_radius_top_left = 5
	count_style.corner_radius_top_right = 5
	count_style.corner_radius_bottom_left = 5
	count_style.corner_radius_bottom_right = 5
	history_count_label.add_theme_stylebox_override("normal", count_style)
	header.add_child(history_count_label)
	var clear = Button.new()
	clear.text = "Xóa"
	clear.tooltip_text = "Xóa toàn bộ nhật ký trận đấu"
	clear.custom_minimum_size = Vector2(54, 28)
	clear.add_theme_font_size_override("font_size", 11)
	clear.add_theme_color_override("font_color", Color(0.84, 0.78, 0.72, 1))
	clear.add_theme_color_override("font_hover_color", Color(1.0, 0.85, 0.82, 1))
	clear.add_theme_color_override("font_pressed_color", Color(1.0, 0.7, 0.65, 1))
	var clear_sb := StyleBoxFlat.new()
	clear_sb.bg_color = Color(0.14, 0.11, 0.12, 0.92)
	clear_sb.border_color = Color(0.55, 0.34, 0.32, 0.75)
	clear_sb.set_border_width_all(1)
	clear_sb.set_corner_radius_all(6)
	var clear_hover_sb := clear_sb.duplicate()
	clear_hover_sb.bg_color = Color(0.32, 0.14, 0.15, 0.96)
	clear_hover_sb.border_color = Color(0.86, 0.42, 0.38, 0.95)
	clear.add_theme_stylebox_override("normal", clear_sb)
	clear.add_theme_stylebox_override("hover", clear_hover_sb)
	clear.add_theme_stylebox_override("pressed", clear_hover_sb)
	clear.pressed.connect(_clear_history)
	header.add_child(clear)
	var close = Button.new()
	close.text = "✕"
	close.tooltip_text = "Đóng nhật ký"
	close.custom_minimum_size = Vector2(30, 28)
	close.add_theme_font_size_override("font_size", 13)
	close.add_theme_color_override("font_color", Color(0.92, 0.88, 0.80, 1))
	close.add_theme_color_override("font_hover_color", Color(1.0, 0.96, 0.86, 1))
	var close_sb := StyleBoxFlat.new()
	close_sb.bg_color = Color(0.15, 0.14, 0.17, 0.94)
	close_sb.border_color = Color(0.58, 0.48, 0.32, 0.8)
	close_sb.set_border_width_all(1)
	close_sb.set_corner_radius_all(6)
	var close_hover_sb := close_sb.duplicate()
	close_hover_sb.bg_color = Color(0.24, 0.21, 0.26, 0.98)
	close_hover_sb.border_color = Color(0.92, 0.78, 0.45, 0.95)
	close.add_theme_stylebox_override("normal", close_sb)
	close.add_theme_stylebox_override("hover", close_hover_sb)
	close.add_theme_stylebox_override("pressed", close_hover_sb)
	close.pressed.connect(_hide_history_popup)
	header.add_child(close)
	var sep = HSeparator.new()
	vbox.add_child(sep)
	history_scroll = ScrollContainer.new()
	history_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	history_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vbox.add_child(history_scroll)
	history_list = VBoxContainer.new()
	history_list.name = "HistoryEventList"
	history_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	history_list.add_theme_constant_override("separation", 6)
	history_scroll.add_child(history_list)
	_render_history()
	dim.gui_input.connect(func(event):
		if event is InputEventMouseButton and event.pressed and not panel.get_global_rect().has_point(event.position):
			_hide_history_popup()
	)

func _history_event_tone(message: String) -> Dictionary:
	var content = message.to_lower()
	if "phán xét" in content or "bãi cọc" in content or "đại hồng thủy" in content:
		return {"tag": "PHÁN XÉT", "accent": Color(0.34, 0.78, 1.0, 1.0), "surface": Color(0.045, 0.13, 0.22, 0.96)}
	if "sát thương" in content or "mất " in content or "chết" in content or "thất bại" in content:
		return {"tag": "GIAO TRANH", "accent": Color(1.0, 0.34, 0.28, 1.0), "surface": Color(0.20, 0.045, 0.055, 0.96)}
	if "hồi" in content or "bánh chưng" in content or "đỡ" in content or "thoát" in content:
		return {"tag": "HỖ TRỢ", "accent": Color(0.34, 0.95, 0.62, 1.0), "surface": Color(0.035, 0.18, 0.12, 0.96)}
	if "lượt" in content or "rút" in content or "bỏ" in content:
		return {"tag": "DIỄN BIẾN", "accent": Color(1.0, 0.76, 0.28, 1.0), "surface": Color(0.20, 0.13, 0.035, 0.96)}
	return {"tag": "HỆ THỐNG", "accent": Color(0.60, 0.70, 0.86, 1.0), "surface": Color(0.075, 0.105, 0.16, 0.96)}

func _history_plain_text(message: String) -> String:
	var plain := _normalize_log_markup(message)
	# Strip only known BBCode formatting tags so card/skill names in [brackets] remain visible.
	var tag_re := RegEx.new()
	tag_re.compile("\\[(/?(?:b|i|u|s|p|center|left|right|fill|indent|code|table|cell|ul|ol|wave|pulse|tornado|shake|fade|rainbow|color|bgcolor|fgcolor|url|hint|font|font_size|outline_size|outline_color|dropcap|img)(?:=[^\\]]*)?)\\]")
	return tag_re.sub(plain, "", true)

func _normalize_log_markup(message: String) -> String:
	var normalized := message
	normalized = normalized.replace("<b>", "[b]").replace("</b>", "[/b]")
	var color_re = RegEx.new()
	color_re.compile("<color=([^>]+)>")
	normalized = color_re.sub(normalized, "[color=$1]", true)
	normalized = normalized.replace("</color>", "[/color]")
	var html_re = RegEx.new()
	html_re.compile("<[^>]+>")
	return html_re.sub(normalized, "", true)

func _queue_history_refresh() -> void:
	if is_instance_valid(history_popup) and history_popup.visible and not history_refresh_pending:
		history_refresh_pending = true
		_render_history.call_deferred()

func _render_history(opening := false) -> void:
	history_refresh_pending = false
	if not is_instance_valid(history_popup) or not history_popup.visible:
		return
	if history_count_label and is_instance_valid(history_count_label):
		history_count_label.text = "%d SỰ KIỆN" % history_entries.size()
	if rendered_history_entries == history_entries:
		if opening:
			_scroll_history_to_bottom()
		return
	var bar := history_scroll.get_v_scroll_bar()
	var follow_latest := opening or bar.value + bar.page >= bar.max_value - 2
	# When the 50-event window rolls over, keep the surviving rows under the reader.
	var shift := 0
	while not follow_latest and shift < rendered_history_entries.size() and rendered_history_entries.slice(shift) != history_entries.slice(0, rendered_history_entries.size() - shift):
		shift += 1
	var old_rows := history_list.get_children()
	var scroll_y := history_scroll.scroll_vertical
	if not follow_latest and shift > 0 and shift < old_rows.size():
		scroll_y = maxi(0, scroll_y - roundi(old_rows[shift].position.y))
	rendered_history_entries = history_entries.duplicate()
	for child in old_rows:
		history_list.remove_child(child)
		child.queue_free()
	for index in range(history_entries.size()):
		var tone = _history_event_tone(history_entries[index])
		var row = PanelContainer.new()
		row.custom_minimum_size = Vector2(0, 52)
		var row_style = StyleBoxFlat.new()
		row_style.bg_color = tone["surface"]
		row_style.border_width_left = 4
		row_style.border_width_top = 1
		row_style.border_width_right = 1
		row_style.border_width_bottom = 1
		row_style.border_color = Color(tone["accent"].r, tone["accent"].g, tone["accent"].b, 0.68)
		row_style.corner_radius_top_left = 5
		row_style.corner_radius_top_right = 5
		row_style.corner_radius_bottom_left = 5
		row_style.corner_radius_bottom_right = 5
		row.add_theme_stylebox_override("panel", row_style)
		history_list.add_child(row)

		var row_margin = MarginContainer.new()
		row_margin.add_theme_constant_override("margin_left", 10)
		row_margin.add_theme_constant_override("margin_top", 7)
		row_margin.add_theme_constant_override("margin_right", 12)
		row_margin.add_theme_constant_override("margin_bottom", 7)
		row.add_child(row_margin)
		var line = HBoxContainer.new()
		line.add_theme_constant_override("separation", 10)
		row_margin.add_child(line)

		var sequence = Label.new()
		sequence.text = "%02d" % (index + 1)
		sequence.custom_minimum_size = Vector2(30, 0)
		sequence.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		sequence.add_theme_font_size_override("font_size", 11)
		sequence.add_theme_color_override("font_color", Color(0.62, 0.70, 0.82, 1.0))
		line.add_child(sequence)
		var tag = Label.new()
		tag.text = str(tone["tag"])
		tag.custom_minimum_size = Vector2(82, 0)
		tag.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		tag.add_theme_font_size_override("font_size", 10)
		tag.add_theme_color_override("font_color", tone["accent"])
		line.add_child(tag)
		var event_text = Label.new()
		event_text.text = _history_plain_text(history_entries[index])
		event_text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		event_text.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		event_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		event_text.add_theme_font_size_override("font_size", 13)
		event_text.add_theme_color_override("font_color", Color(0.91, 0.94, 0.98, 1.0))
		line.add_child(event_text)
	if follow_latest:
		_scroll_history_to_bottom.call_deferred()
	else:
		history_scroll.set_deferred("scroll_vertical", scroll_y)

func _scroll_history_to_bottom() -> void:
	if history_scroll and is_instance_valid(history_scroll):
		history_scroll.scroll_vertical = int(history_scroll.get_v_scroll_bar().max_value)

func _clear_history() -> void:
	history_entries.clear()
	_render_history()

func _show_history_popup() -> void:
	if is_instance_valid(history_popup) and not (dodge_modal.visible or rescue_modal.visible):
		history_popup.visible = true
		_render_history(true)

func _hide_history_popup() -> void:
	if history_popup and is_instance_valid(history_popup):
		history_popup.visible = false

func _create_judgement_visual_effect(root: Control, judgement_name: String, is_success: bool, rank: int) -> void:
	# The reveal card stays readable while each judgement gets a short, distinct battlefield cue.
	var effect = Control.new()
	effect.name = "JudgementVisualEffect"
	effect.set_anchors_preset(PRESET_FULL_RECT)
	effect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	effect.z_index = -1
	root.add_child(effect)

	var title = judgement_name.to_lower()
	var accent = Color(0.3, 0.8, 1.0, 0.85)
	var fill = Color(0.04, 0.14, 0.24, 0.42)
	var glow = Color(0.25, 0.72, 1.0, 0.48)
	var burst_count = 8
	var burst_distance = 250.0
	var is_bai_coc = "bãi cọc" in title or "bai coc" in title

	if is_bai_coc:
		accent = Color(0.42, 0.95, 0.72, 0.9) if is_success else Color(1.0, 0.26, 0.18, 0.95)
		fill = Color(0.02, 0.22, 0.23, 0.52) if is_success else Color(0.20, 0.035, 0.025, 0.58)
		glow = Color(0.08, 0.8, 0.68, 0.58) if is_success else Color(1.0, 0.14, 0.08, 0.62)
		burst_count = 12
		burst_distance = 300.0
	elif "đại hồng thủy" in title:
		accent = Color(0.26, 0.78, 1.0, 0.9)
		fill = Color(0.025, 0.10, 0.28, 0.52)
		glow = Color(0.12, 0.56, 1.0, 0.62)
		burst_count = 10
	elif "cắt đường lương" in title:
		accent = Color(1.0, 0.77, 0.2, 0.92)
		fill = Color(0.27, 0.13, 0.015, 0.50)
		glow = Color(1.0, 0.57, 0.08, 0.60)
	elif "trầm ảo" in title or "sa bẫy" in title:
		accent = Color(0.98, 0.35, 0.77, 0.92)
		fill = Color(0.20, 0.025, 0.28, 0.52)
		glow = Color(0.84, 0.18, 0.72, 0.60)
	elif "khiên mây" in title:
		accent = Color(0.48, 0.96, 0.74, 0.9) if is_success else Color(1.0, 0.36, 0.38, 0.92)
		fill = Color(0.04, 0.22, 0.19, 0.46) if is_success else Color(0.24, 0.035, 0.06, 0.52)
		glow = Color(0.30, 0.92, 0.68, 0.56) if is_success else Color(1.0, 0.22, 0.26, 0.56)

	var wash = ColorRect.new()
	wash.set_anchors_preset(PRESET_FULL_RECT)
	wash.color = fill
	wash.modulate.a = 0.0
	wash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	effect.add_child(wash)

	var halo = Panel.new()
	halo.set_anchors_preset(PRESET_CENTER)
	halo.offset_left = -135
	halo.offset_top = -135
	halo.offset_right = 135
	halo.offset_bottom = 135
	halo.pivot_offset = Vector2(135, 135)
	halo.modulate.a = 0.0
	halo.scale = Vector2(0.25, 0.25)
	halo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var halo_style = StyleBoxFlat.new()
	halo_style.bg_color = Color(glow.r, glow.g, glow.b, 0.17)
	halo_style.border_width_left = 4
	halo_style.border_width_top = 4
	halo_style.border_width_right = 4
	halo_style.border_width_bottom = 4
	halo_style.border_color = accent
	halo_style.corner_radius_top_left = 135
	halo_style.corner_radius_top_right = 135
	halo_style.corner_radius_bottom_right = 135
	halo_style.corner_radius_bottom_left = 135
	halo_style.shadow_color = glow
	halo_style.shadow_size = 28
	halo.add_theme_stylebox_override("panel", halo_style)
	effect.add_child(halo)

	var vfx_center = Control.new()
	vfx_center.set_anchors_preset(PRESET_CENTER)
	vfx_center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	effect.add_child(vfx_center)

	var tw = effect.create_tween()
	tw.tween_property(wash, "modulate:a", 1.0, 0.16)
	tw.parallel().tween_property(halo, "modulate:a", 1.0, 0.10)
	tw.parallel().tween_property(halo, "scale", Vector2(1.28, 1.28), 0.54).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_property(halo, "modulate:a", 0.0, 0.38).set_delay(0.18)
	tw.parallel().tween_property(wash, "modulate:a", 0.0, 0.45).set_delay(0.44)
	var accents := effect.create_tween().set_parallel(true)

	# Bãi Cọc exposes the stakes before they surge inward; the other cards emit their theme-colored judgement burst.
	if is_bai_coc:
		for i in range(11):
			var stake = Panel.new()
			var stake_width = 9.0 + float(i % 3) * 2.0
			var stake_height = 54.0 + float((i * 17) % 42)
			stake.size = Vector2(stake_width, stake_height)
			stake.position = Vector2(-122.0 + float(i) * 24.0, 148.0 + float(i % 2) * 14.0)
			stake.pivot_offset = Vector2(stake_width * 0.5, stake_height)
			stake.rotation = -0.22 + float(i % 4) * 0.14
			stake.modulate.a = 0.0
			stake.mouse_filter = Control.MOUSE_FILTER_IGNORE
			var stake_style = StyleBoxFlat.new()
			stake_style.bg_color = Color(0.30, 0.13, 0.035, 0.96)
			stake_style.border_width_left = 2
			stake_style.border_width_top = 2
			stake_style.border_width_right = 2
			stake_style.border_width_bottom = 2
			stake_style.border_color = accent
			stake_style.corner_radius_top_left = 4
			stake_style.corner_radius_top_right = 4
			stake_style.shadow_color = glow
			stake_style.shadow_size = 9
			stake.add_theme_stylebox_override("panel", stake_style)
			vfx_center.add_child(stake)
			accents.tween_property(stake, "modulate:a", 1.0, 0.12).set_delay(0.04 + float(i % 3) * 0.035)
			accents.tween_property(stake, "position:y", stake.position.y - (82.0 if is_success else 122.0), 0.34).set_delay(0.08 + float(i % 3) * 0.035).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			accents.tween_property(stake, "rotation", stake.rotation * 0.25, 0.34).set_delay(0.08 + float(i % 3) * 0.035)
			accents.tween_property(stake, "modulate:a", 0.0, 0.26).set_delay(0.78)
	else:
		for i in range(burst_count):
			var shard = ColorRect.new()
			var shard_size = 5.0 + float(i % 3) * 3.0
			shard.size = Vector2(shard_size, shard_size * (1.8 if i % 2 == 0 else 1.0))
			shard.position = Vector2(-shard_size * 0.5, -shard_size * 0.5)
			shard.pivot_offset = shard.size * 0.5
			shard.color = accent
			shard.mouse_filter = Control.MOUSE_FILTER_IGNORE
			vfx_center.add_child(shard)
			var angle = TAU * float(i) / float(burst_count) + 0.16 * float(rank % 3)
			var target = Vector2(cos(angle), sin(angle)) * (burst_distance * (0.68 + float(i % 4) * 0.09))
			accents.tween_property(shard, "position", target, 0.46).set_delay(0.06).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
			accents.tween_property(shard, "rotation", angle + 1.4, 0.46).set_delay(0.06)
			accents.tween_property(shard, "modulate:a", 0.0, 0.30).set_delay(0.28)
	accents.chain().tween_callback(effect.queue_free)

func _show_judgement_result(is_success: bool, judgement_name: String = "", judge_card: Dictionary = {}) -> Tween:
	if "bãi cọc" in judgement_name.to_lower() or "bai coc" in judgement_name.to_lower():
		var now_msec := Time.get_ticks_msec()
		var judgement_signature := "%s|%s|%s" % [
			str(judge_card.get("id", judge_card.get("name", ""))),
			str(judge_card.get("suit", "")),
			_format_rank(judge_card.get("rank", 0))
		]
		if judgement_signature == last_bai_coc_judgement_signature and now_msec - last_bai_coc_judgement_at_msec < BAI_COC_JUDGEMENT_DEDUPE_MSEC:
			return null
		last_bai_coc_judgement_signature = judgement_signature
		last_bai_coc_judgement_at_msec = now_msec
		bai_coc_judgement_visual_until_msec = now_msec + BAI_COC_JUDGEMENT_VISUAL_MSEC
	var existing = get_node_or_null("JudgementRevealRoot")
	if existing and is_instance_valid(existing):
		remove_child(existing)
		existing.queue_free()

	# Tạo container trung tâm hiển thị lá bài phán xét bay ra
	var root = Control.new()
	root.name = "JudgementRevealRoot"
	root.set_anchors_preset(PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.z_as_relative = false
	root.z_index = 330
	add_child(root)

	var effect_rank = int(judge_card.get("rank", 0))
	if not AudioManager.reduced_motion:
		_create_judgement_visual_effect(root, judgement_name, is_success, effect_rank)

	# 1. Hộp trung tâm chứa Title, CardUI, và Stamp kết quả
	var center = VBoxContainer.new()
	center.name = "JudgementCenter"
	center.alignment = BoxContainer.ALIGNMENT_CENTER
	center.set_anchors_preset(PRESET_CENTER)
	center.offset_left = -110
	center.offset_top = -160
	center.offset_right = 110
	center.offset_bottom = 160
	center.pivot_offset = Vector2(110, 160)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	center.modulate.a = 0.0
	center.scale = Vector2(0.3, 0.3)
	center.rotation = -0.15
	root.add_child(center)

	# Tiêu đề phán xét
	var j_title = judgement_name if not judgement_name.is_empty() else "PHÁN XÉT"
	var title_lbl = Label.new()
	title_lbl.text = "Phán xét · %s" % judgement_name if not judgement_name.is_empty() else "Phán xét"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 15)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.3, 1.0))
	title_lbl.add_theme_color_override("font_outline_color", Color(0.02, 0.03, 0.06, 0.95))
	title_lbl.add_theme_constant_override("outline_size", 5)
	center.add_child(title_lbl)

	# Lá bài bay ra (CardUI)
	var card_container = Control.new()
	card_container.custom_minimum_size = Vector2(140, 174)
	card_container.mouse_filter = Control.MOUSE_FILTER_IGNORE
	center.add_child(card_container)

	if not judge_card.is_empty():
		var card_ui: CardUI = CardUIScene.instantiate()
		_make_card_display_only(card_ui)
		card_container.add_child(card_ui)
		card_ui.set_anchors_and_offsets_preset(PRESET_CENTER, PRESET_MODE_KEEP_SIZE)
		var color := _get_card_color(str(judge_card.get("suit", "")).strip_edges())
		var suit: String = {"RED": "Heart", "WHITE": "Diamond", "YELLOW": "Club", "BLACK": "Spade"}.get(color, "")
		var id := str(judge_card.get("id", "judge_card"))
		var info: Dictionary = CardDatabase.get_card_info(id) if id.begins_with("D80_") or id.begins_with("D150_") else {}
		card_ui.setup_card_data(id, str(info.get("name", judge_card.get("name", "Bài phán xét"))),
				judge_card.get("rank", info.get("rank", 0)), suit if not suit.is_empty() else str(info.get("suit", "")),
				int(info.get("category", 0)), str(info.get("desc", j_title)), int(info.get("subType", -1)), true)
		if not judge_card.has("rank") and info.is_empty():
			card_ui.suit_rank_lbl.text = card_ui.card_data.get_suit_name()
	else:
		card_container.custom_minimum_size.y = 0

	# The event already contains the outcome, including skill overrides and reconnects.
	var stamp_is_green := is_success
	var stamp_text := ""
	match judgement_name:
		"Bãi Cọc Bạch Đằng":
			stamp_text = "✓ Tiếp tục hành động" if is_success else "✗ Hủy hành động · 1 sát thương"
		"Khiên Mây Bện":
			stamp_text = "✓ Đã đỡ đòn" if is_success else "✗ Khiên không đỡ được"
		"Đại Hồng Thủy":
			stamp_is_green = not is_success
			stamp_text = "✗ Trúng lũ · 3 sát thương Thủy" if is_success else "✓ Thoát lũ"
		"Cắt Đường Lương":
			stamp_is_green = not is_success
			stamp_text = "✗ Bỏ qua bước rút bài" if is_success else "✓ Được rút bài"
		"Trầm Ảo Sa Bẫy":
			stamp_is_green = not is_success
			stamp_text = "✗ Bỏ qua bước ra bài" if is_success else "✓ Được ra bài"
		_:
			stamp_text = "✓ Thành công" if is_success else "✗ Thất bại"

	# 3. Panel Con Dấu (Stamp) dập lên mặt lá bài
	var stamp_panel = PanelContainer.new()
	stamp_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var stamp_style = StyleBoxFlat.new()
	stamp_style.bg_color = Color(0.04, 0.1, 0.04, 0.94) if stamp_is_green else Color(0.15, 0.02, 0.02, 0.94)
	stamp_style.border_width_left = 3
	stamp_style.border_width_top = 3
	stamp_style.border_width_right = 3
	stamp_style.border_width_bottom = 3
	stamp_style.border_color = Color(0.2, 1.0, 0.4, 1.0) if stamp_is_green else Color(1.0, 0.25, 0.25, 1.0)
	stamp_style.corner_radius_top_left = 8
	stamp_style.corner_radius_top_right = 8
	stamp_style.corner_radius_bottom_left = 8
	stamp_style.corner_radius_bottom_right = 8
	stamp_panel.add_theme_stylebox_override("panel", stamp_style)
	stamp_panel.custom_minimum_size = Vector2(220, 32)
	stamp_panel.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	stamp_panel.pivot_offset = stamp_panel.custom_minimum_size / 2
	stamp_panel.modulate.a = 0.0
	stamp_panel.scale = Vector2(1.15, 1.15)
	center.add_child(stamp_panel)

	var stamp_lbl = Label.new()
	stamp_lbl.text = stamp_text
	stamp_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stamp_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	stamp_lbl.add_theme_font_size_override("font_size", 13)
	stamp_lbl.add_theme_color_override("font_color", Color(0.96, 0.96, 0.94))
	stamp_lbl.add_theme_color_override("font_outline_color", Color(0.0, 0.0, 0.0, 1.0))
	stamp_lbl.add_theme_constant_override("outline_size", 4)
	stamp_panel.add_child(stamp_lbl)

	# 4. Âm thanh hiệu ứng
	if stamp_is_green:
		if "Bãi Cọc" in j_title:
			AudioManager.play_card_sound("Bãi Cọc Bạch Đằng")
		AudioManager.play_exp_tick(1.15, 2.0)
	else:
		if "Bãi Cọc" in j_title:
			AudioManager.play_damage()
		AudioManager.play_skill()

	# 5. Hoạt ảnh bài bay ra & con dấu dập xuống
	var tw = create_tween()
	if AudioManager.reduced_motion:
		center.scale = Vector2.ONE
		center.rotation = 0
		center.modulate.a = 1
		stamp_panel.scale = Vector2.ONE
		stamp_panel.modulate.a = 1
		tw.tween_interval(1.0)
		tw.tween_callback(root.queue_free)
		return tw
	tw.tween_property(center, "modulate:a", 1.0, 0.18)
	tw.parallel().tween_property(center, "scale", Vector2(1.12, 1.12), 0.22).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.parallel().tween_property(center, "rotation", 0.0, 0.22).set_trans(Tween.TRANS_SINE)
	tw.tween_property(center, "scale", Vector2(1.0, 1.0), 0.08)

	tw.tween_property(stamp_panel, "modulate:a", 1.0, 0.12)
	tw.parallel().tween_property(stamp_panel, "scale", Vector2(1.0, 1.0), 0.16).set_trans(Tween.TRANS_BOUNCE).set_ease(Tween.EASE_OUT)

	# Keep every judgement visible one second longer so all players can read the result.
	tw.tween_interval(3.2)
	tw.tween_property(root, "modulate:a", 0.0, 0.3)
	tw.tween_callback(root.queue_free)
	return tw

func _show_general_info_modal(seat_num: int) -> void:
	if dodge_modal.visible or rescue_modal.visible:
		return
	var g = generals_data.get(seat_num, null)
	if not g:
		return
	if general_info_modal.has_method("display_general"):
		general_info_modal.display_general(g, my_seat)
	else:
		general_info_modal.visible = true

func _hide_general_info_modal() -> void:
	if general_info_modal.has_method("close_modal"):
		general_info_modal.close_modal()
	else:
		general_info_modal.visible = false

func _is_seat_female(seat: int) -> bool:
	var g = generals_data.get(seat, {})
	if g.is_empty():
		return false
	var hero_id = int(g.get("hero_id", -1))
	var hero_name = str(g.get("name", ""))
	var hero_db = get_node_or_null("/root/HeroDatabase")
	if hero_db and hero_db.has_method("is_female_hero"):
		if hero_id > 0 and hero_db.is_female_hero(hero_id):
			return true
		if not hero_name.is_empty() and hero_db.is_female_hero(hero_name):
			return true
	return false

func _play_card_voice(card_name: String, seat: int = 0) -> void:
	if ai_fast_forward_active:
		return
	var target_seat = seat if seat > 0 else current_turn_seat
	var is_fem = _is_seat_female(target_seat)
	AudioManager.play_voice(card_name, is_fem)

func _get_equipment_description(item_name: String) -> String:
	match item_name:
		"Kiếm Thuận Thiên": return "Tầm 2; Trảm bỏ qua giáp mục tiêu."
		"Song Cung Mường Nhạ": return "Tầm 2; Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương."
		"Nỏ Thần Kim Quy": return "Tầm 1; không giới hạn số lá Trảm trong lượt."
		"Trường Đao Nam Sơn": return "Tầm 3; khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này."
		"Thương Ngâu Lãng Bạc": return "Tầm 4; Trảm trúng hủy 1 lá tay hoặc trang bị."
		"Súng Thần Công Hồ Triều": return "Tầm 5; mục tiêu không được dùng Đỡ nhỏ hơn 5."
		"Hỏa Mai Tây Sơn": return "Tầm 4; Trảm Thường có thể xem như Trảm Hỏa."
		"Liêm Đao Đống Đa": return "Tầm 2; lần đầu mỗi lượt gây sát thương, rút 1 lá."
		"Đoản Đao Lam Sơn": return "Tầm 2; Trảm trúng có thể hủy 2 lá trên tay hoặc trang bị của mục tiêu thay vì gây sát thương."
		"Giáp Đồng Sơn Vi": return "Vô hiệu hóa Trảm Thường."
		"Giáp Tây Sơn": return "Vô hiệu hóa mọi Trảm bài Đen hoặc bài Vàng."
		"Khiên Mây Bện": return "Khi cần Đỡ: phán xét bài Đỏ hoặc bài Trắng tự động Đỡ, bài Vàng hoặc bài Đen thất bại."
		"Áo Bào Hoàng Tộc": return "Chặn tối đa 2 sát thương, rồi bị hủy."
		"Voi Chiến Đại Việt": return "Ngựa Thủ: +1 khoảng cách từ người khác tới bạn."
		"Ngựa Trắng Thuần Nông": return "Ngựa Công: -1 khoảng cách từ bạn tới người khác."
		"Thuyền Bạch Đằng": return "Ngựa Công: Trảm Thủy bỏ qua khoảng cách."
		"Trống Đồng Đông Sơn": return "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ bài."
		"Hổ Phù Trần Triều": return "Mỗi lượt đưa 1 lá trên tay cho người khác; nếu họ dùng trước lượt kế tiếp, bạn rút 1 lá."
		_: return "Hiệu ứng trang bị."

# ==========================================================
# 🌪️ CẨM NANG DIỆN RỘNG (AOE): BÃI CỌC NGẦM & MƯA TÊN LIÊN CHÂU
# ==========================================================
func _execute_aoe_attack(caster_seat: int, aoe_name: String, required_card_name: String, damage_amount: int = 1) -> void:
	var caster = generals_data.get(caster_seat, {})
	var caster_name = caster.get("name", "Tướng")
	var incoming_damage = max(1, damage_amount)

	var victims_order: Array = []
	for i in range(1, battle_seat_count):
		var s = ((caster_seat - 1 + i) % battle_seat_count) + 1
		if generals_data.has(s) and generals_data[s]["is_alive"]:
			victims_order.append(s)

	_add_log("🌪️ <b>%s</b> phát động [%s]! Lần lượt kiểm tra các tướng theo chiều kim đồng hồ..." % [caster_name, aoe_name])

	for target_seat in victims_order:
		if is_game_over:
			break
		var tgt = generals_data[target_seat]
		if not tgt["is_alive"] or tgt["hp"] <= 0:
			continue

		# 1. Kiểm tra Miễn Nhiễm Tướng đối với Giặc Tới (Nam Man Nhập Xâm):
		# Phạm Tu (Hero 13 - Khang Dũng), Ngô Quyền (Hero 22 - Thủy Trận), Yết Kiêu (Hero 60 - Thủy Chiến)
		if aoe_name == "Giặc Tới":
			var hero_id = tgt.get("hero_id", -1)
			if hero_id in [13, 22, 60]:
				var skill_reason = "Khang Dũng" if hero_id == 13 else ("Thủy Trận" if hero_id == 22 else "Thủy Chiến")
				_animate_showcase_card("Miễn Nhiễm", "%s miễn nhiễm Giặc Tới nhờ [%s]!" % [tgt["name"], skill_reason])
				_add_log("🛡️ [Miễn Nhiễm] %s miễn nhiễm sát thương từ [Giặc Tới] nhờ kỹ năng [%s]!" % [tgt["name"], skill_reason])
				if not ai_fast_forward_active:
					await get_tree().create_timer(0.6).timeout
				else:
					await get_tree().process_frame
				continue

		# Hỏi Diệu Kế riêng cho từng nạn nhân trước khi hỏi lá phản ứng AOE.
		if await _maybe_local_nullify_delayed(tgt, aoe_name, "hủy tác động riêng lên %s" % tgt["name"]):
			_add_log("🛡️ Diệu Kế Phá Mưu đã hủy tác động [%s] lên %s." % [aoe_name, tgt["name"]])
			if not ai_fast_forward_active:
				await get_tree().create_timer(0.4).timeout
			else:
				await get_tree().process_frame
			continue

		# 2. Phản ứng: Người chơi thật (Luôn cho người chơi tự chọn)
		if target_seat == my_seat or tgt.get("isPlayer", false):
			var is_giac_toi = aoe_name == "Giặc Tới"
			var prompt_title = "🪵 TRẢM GIẶC TỚI" if is_giac_toi else "🏹 NÉ MƯA TÊN LIÊN CHÂU"
			var prompt_desc = "⚠️ %s vừa dùng [Giặc Tới]!\nHãy chạm chọn 1 lá [Trảm] trên tay để Trảm Giặc hoặc bấm [CHỊU ĐÒN]:" % caster_name if is_giac_toi else "⚠️ %s vừa dùng [%s]!\nHãy chạm chọn 1 lá [%s] trên tay để hóa giải hoặc bấm [CHỊU ĐÒN]:" % [caster_name, aoe_name, required_card_name]
			if aoe_name == "Mưa Tên Liên Châu" and "Khiên Mây" in tgt.get("equipped_armor", ""):
				prompt_desc = "⚠️ %s vừa dùng [Mưa Tên Liên Châu]!\nBạn có thể [🎲 LẬT KHIÊN MÂY], chạm chọn lá [Đỡ] trên tay để né hoặc [💥 CHỊU ĐÒN]:" % caster_name

			var pass_btn_txt = _format_damage_pass_text(incoming_damage)
			var confirm_btn_txt = "⚔️ DÙNG [TRẢM] TRẢM GIẶC" if is_giac_toi else "🛡️ ĐÁNH [ĐỠ] ĐỂ NÉ"

			dodge_attacker_seat = caster_seat
			is_current_reaction_slash = false

			var satisfied = await _prompt_custom_reaction_async(
				prompt_title,
				prompt_desc,
				required_card_name,
				pass_btn_txt,
				confirm_btn_txt,
				40.0
			)

			if satisfied:
				_animate_showcase_card(required_card_name, "Bạn né [%s] thành công!" % aoe_name, last_custom_reaction_card_info)
				_add_log("🛡️ Bạn đã né [%s] thành công!" % aoe_name)
				_play_card_voice("Trảm" if is_giac_toi else (required_card_name if AudioManager.has_voice(required_card_name) else "Đỡ"), my_seat)
				AudioManager.play_parry()
			else:
				_add_log("💥 Bạn không đánh lá [%s], chịu %d sát thương từ [%s]!" % [required_card_name, incoming_damage, aoe_name])
				_apply_damage_to_general(target_seat, incoming_damage, caster_seat, "NORMAL")
			if not ai_fast_forward_active:
				await get_tree().create_timer(0.6).timeout
			else:
				await get_tree().process_frame

		# 3. Phản ứng: Bot AI
		else:
			# AI kiểm tra Khiên Mây Bện nếu là Mưa Tên Liên Châu
			if aoe_name == "Mưa Tên Liên Châu" and "Khiên Mây" in tgt.get("equipped_armor", ""):
				var judge_card = _draw_card_from_pile()
				var is_red = (_get_card_color(judge_card.get("suit", "")) in ["RED", "WHITE"])
				var suit_name = _get_suit_name(judge_card.get("suit", ""))
				var rank_str = _format_rank(judge_card.get("rank", 0))
				if is_red:
					_animate_showcase_card("Khiên Mây Bện", "%s lật [Bài %s %s] (Bài Đỏ/Bài Trắng) -> Đỡ Mưa Tên!" % [tgt["name"], rank_str, suit_name], judge_card)
					_play_armor_effect(target_seat, "Khiên Mây Bện", true)
					_play_card_voice("Khiên Mây Bện", target_seat)
					_show_judgement_result(true, "Khiên Mây Bện", judge_card)
					_add_log("🛡️ [Khiên Mây Bện] của %s lật [Bài %s %s] (Bài Đỏ/Bài Trắng) -> Tự động Đỡ Mưa Tên thành công!" % [tgt["name"], rank_str, suit_name])
					AudioManager.play_parry()
					if not ai_fast_forward_active:
						await get_tree().create_timer(0.8).timeout
					else:
						await get_tree().process_frame
					continue
				else:
					_animate_showcase_card("Khiên Mây Bện", "%s lật [Bài %s %s] (Bài Vàng/Bài Đen) -> Phán xét thất bại!" % [tgt["name"], rank_str, suit_name], judge_card)
					_play_armor_effect(target_seat, "Khiên Mây Bện", false)
					_play_card_voice("Khiên Mây Bện", target_seat)
					_show_judgement_result(false, "Khiên Mây Bện", judge_card)
					_add_log("🛡️ [Khiên Mây Bện] của %s lật [Bài %s %s] (Bài Vàng/Bài Đen) -> Phán xét thất bại!" % [tgt["name"], rank_str, suit_name])
					if not ai_fast_forward_active:
						await get_tree().create_timer(0.5).timeout
					else:
						await get_tree().process_frame

			if not ai_fast_forward_active:
				await get_tree().create_timer(0.8).timeout
			else:
				await get_tree().process_frame
			var matched_idx = -1
			for idx in range(tgt["hand_cards"].size()):
				var c = tgt["hand_cards"][idx]
				var c_name = c.get("name", "").to_lower()
				if aoe_name == "Giặc Tới":
					if "trảm" in c_name:
						matched_idx = idx
						break
				else:
					if "đỡ" in c_name:
						matched_idx = idx
						break

			if matched_idx >= 0:
				var used_c = tgt["hand_cards"][matched_idx]
				tgt["hand_cards"].remove_at(matched_idx)
				tgt["hand_count"] = tgt["hand_cards"].size()
				tgt["avatar_node"].update_hand_count(tgt["hand_count"])
				_animate_showcase_card(required_card_name, "%s dùng [%s] né [%s]!" % [tgt["name"], required_card_name, aoe_name], used_c)
				_add_log("🛡️ %s đã đánh 1 lá [%s] né [%s]!" % [tgt["name"], required_card_name, aoe_name])
				_play_card_voice(required_card_name, target_seat)
				AudioManager.play_parry()
			else:
				_add_log("💥 %s không có lá [%s], chịu %d sát thương từ [%s]!" % [tgt["name"], required_card_name, incoming_damage, aoe_name])
				_apply_damage_to_general(target_seat, incoming_damage, caster_seat, "NORMAL")
			if not ai_fast_forward_active:
				await get_tree().create_timer(0.6).timeout
			else:
				await get_tree().process_frame

# ==========================================================
# ⚔️ HUYẾT CHIẾN (DUEL): ĐỐI KHÁNG 1v1 LUÂN PHIÊN ĐÁNH TRẢM
# ==========================================================
func _execute_duel(caster_seat: int, target_seat: int) -> void:
	var caster = generals_data.get(caster_seat, {})
	var target = generals_data.get(target_seat, {})
	var caster_name = caster.get("name", "Tướng")
	var target_name = target.get("name", "Tướng")

	_animate_showcase_card("Huyết Chiến", "⚔️ HUYẾT CHIẾN: %s ⚔️ %s!" % [caster_name, target_name])
	_add_log("⚔️ <b>HUYẾT CHIẾN PHÁT ĐỘNG!</b> %s huyết chiến %s! Hai bên luân phiên đánh Trảm." % [caster_name, target_name])
	_play_card_voice("Huyết Chiến", caster_seat)
	AudioManager.play_slash()

	var current_duelist = target_seat
	var other_duelist = caster_seat
	var duel_ended = false
	var phuc_ho_seat := 0
	for duel_seat in [caster_seat, target_seat]:
		if generals_data.has(duel_seat) and _hero_has_skill(generals_data[duel_seat], "phuc_ho"):
			phuc_ho_seat = duel_seat
			break

	while not duel_ended and not is_game_over:
		var cur_gen = generals_data.get(current_duelist, {})
		var oth_gen = generals_data.get(other_duelist, {})
		if not cur_gen.get("is_alive", false) or not oth_gen.get("is_alive", false):
			break

		var played_slash = false
		var required_slashes := 2 if phuc_ho_seat > 0 and current_duelist != phuc_ho_seat else 1
		for slash_index in range(required_slashes):
			if not cur_gen.get("is_alive", false) or not oth_gen.get("is_alive", false):
				break

			var slash_played := false
			if cur_gen["isPlayer"]:
				slash_played = await _prompt_custom_reaction_async(
				"⚔️ HUYẾT CHIẾN ĐỐI KHÁNG",
				"⚠️ Đến lượt bạn đáp trả [TRẢM] trong Huyết Chiến với %s!\nHãy chọn 1 lá Trảm hoặc bấm [NHẬN THUA].%s" % [oth_gen["name"], "\n🐯 Cần dùng hai lá Trảm mỗi lượt Huyết Chiến do kỹ năng Phục Hổ của Phùng Hưng." if required_slashes > 1 else ""],
				"Trảm",
				_format_damage_pass_text(1, "NHẬN THUA"),
				"⚔️ ĐÁP TRẢ [TRẢM]",
				40.0
				)
			else:
				if not ai_fast_forward_active:
					await get_tree().create_timer(0.9).timeout
				else:
					await get_tree().process_frame
				var s_idx = -1
				for idx in range(cur_gen["hand_cards"].size()):
					if "trảm" in cur_gen["hand_cards"][idx].get("name", "").to_lower():
						s_idx = idx
						break
				if s_idx >= 0:
					var s_card = cur_gen["hand_cards"][s_idx]
					cur_gen["hand_cards"].remove_at(s_idx)
					cur_gen["hand_count"] = cur_gen["hand_cards"].size()
					cur_gen["avatar_node"].update_hand_count(cur_gen["hand_count"])
					_animate_showcase_card("Trảm", "%s đáp trả [Trảm] trong Huyết Chiến!" % cur_gen["name"], s_card)
					_add_log("⚔️ %s đáp trả 1 lá [Trảm] trong Huyết Chiến!" % cur_gen["name"])
					_play_card_voice("Trảm", current_duelist)
					AudioManager.play_slash()
					slash_played = true
			if slash_played:
				played_slash = true
				if cur_gen["isPlayer"]:
					_animate_showcase_card("Trảm", "Bạn đáp trả 1 lá [Trảm] trong Huyết Chiến!", last_custom_reaction_card_info)
					_add_log("⚔️ Bạn đáp trả 1 lá [Trảm] trong Huyết Chiến!")
					_play_card_voice("Trảm", my_seat)
					AudioManager.play_slash()
			else:
				played_slash = false

		if played_slash:
			var temp = current_duelist
			current_duelist = other_duelist
			other_duelist = temp
			await get_tree().create_timer(0.5).timeout
		else:
			duel_ended = true
			_add_log("💥 <b>%s</b> hết Trảm đáp trả, thất bại trong Huyết Chiến và mất 1 Máu!" % cur_gen["name"])
			_animate_showcase_card("Thất Bại Huyết Chiến", "%s thất bại trong Huyết Chiến!" % cur_gen["name"])
			_trigger_local_liet_chien(other_duelist, [caster_seat, target_seat])
			_apply_damage_to_general(current_duelist, 1, other_duelist, "NORMAL")
			await get_tree().create_timer(0.6).timeout

# ==========================================================
# 🌾 MỞ KHO CỨU TẾ: CHIA ĐỀU BÀI CHO TOÀN BỘ NGƯỜI CHƠI
# ==========================================================
func _execute_harvest(caster_seat: int) -> void:
	var caster = generals_data.get(caster_seat, {})
	_animate_showcase_card("Mở Kho Cứu Tế", "Mở kho phát lương cho tất cả người chơi!")
	_add_log("🌾 <b>%s</b> thi triển [Mở Kho Cứu Tế]! Lật bài cho từng người còn sống tự chọn 1 lá." % caster.get("name", "Người chơi"))
	AudioManager.play_voice("Mở Kho Cứu Tế")
	AudioManager.play_skill()

	var pool: Array = []
	var pickers: Array = []
	for i in range(0, 4):
		var s = ((caster_seat - 1 + i) % battle_seat_count) + 1
		if generals_data.has(s) and generals_data[s]["is_alive"]:
			pickers.append(s)
			pool.append(_draw_card_from_pile())
			_animate_draw_to_seat(s)

	for s in pickers:
		if pool.is_empty():
			break
		var g = generals_data[s]
		if await _maybe_local_nullify_delayed(g, "Mở Kho Cứu Tế", "hủy lượt bốc Kho Cứu Tế"):
			_add_log("🛡️ Diệu Kế Phá Mưu đã hủy lượt bốc Kho Cứu Tế của %s." % g["name"])
			if not ai_fast_forward_active:
				await get_tree().create_timer(0.4).timeout
			else:
				await get_tree().process_frame
			continue
		var picked_index = 0
		if g["isPlayer"] and not ai_fast_forward_active and bool(g.get("is_alive", true)):
			_show_harvest_modal(pool, true)
			var picked_id = await harvest_card_chosen
			for i in pool.size():
				if str(pool[i].get("id", "")) == picked_id:
					picked_index = i
					break
		var card = pool.pop_at(picked_index)
		if g["isPlayer"] and not ai_fast_forward_active and bool(g.get("is_alive", true)):
			_add_card_to_player_hand(card)
			_add_log("🌾 Bạn đã chọn [%s] từ Kho Cứu Tế." % card.get("name", "Bài"))
		else:
			_animate_draw_to_seat(s)
			g["hand_cards"].append(card)
			g["hand_count"] = g["hand_cards"].size()
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].update_hand_count(g["hand_count"])
			_add_log("🌾 %s đã chọn 1 lá từ Kho Cứu Tế." % g["name"])
		if not ai_fast_forward_active:
			await get_tree().create_timer(0.4).timeout
		else:
			await get_tree().process_frame
	_hide_harvest_modal()
	pool.clear()

func _maybe_local_nullify_delayed(actor: Dictionary, root_name: String, intent: String) -> bool:
	if ai_fast_forward_active or actor.is_empty() or not actor.get("is_alive", false):
		return false
	if actor.get("isPlayer", false):
		for card_node in hand_container.get_children():
			var info = _get_card_info_from_ui(card_node)
			if "diệu kế" in str(info.get("name", "")).to_lower() or int(info.get("subType", -1)) == 10:
				var used_nullify: bool = await _prompt_custom_reaction_async(
					"📜 DIỆU KẾ PHÁ MƯU",
					"[%s] sắp phán xét. Bạn có muốn dùng [Diệu Kế Phá Mưu] để %s không?" % [root_name, intent],
					"Diệu Kế Phá Mưu",
					"BỎ QUA",
					"📜 DÙNG DIỆU KẾ",
					40.0
				)
				if used_nullify:
					_trigger_local_cat_cu(int(actor.get("seat", my_seat)), "Diệu Kế Phá Mưu")
				return used_nullify
		return false

	var cards = actor.get("hand_cards", [])
	for idx in range(cards.size()):
		var info = cards[idx]
		if "diệu kế" in str(info.get("name", "")).to_lower() or int(info.get("subType", -1)) == 10:
			cards.remove_at(idx)
			actor["hand_count"] = cards.size()
			actor["avatar_node"].update_hand_count(actor["hand_count"])
			_animate_showcase_card("Diệu Kế Phá Mưu", "%s dùng [Diệu Kế Phá Mưu] để %s!" % [actor["name"], intent], info)
			_add_log("🛡️ %s dùng [Diệu Kế Phá Mưu] để %s." % [actor["name"], intent])
			AudioManager.play_voice("Diệu Kế Phá Mưu")
			AudioManager.play_skill()
			_trigger_local_cat_cu(int(actor.get("seat", 0)), "Diệu Kế Phá Mưu")
			return true
	return false

func _resolve_local_bai_coc_action(actor_seat: int, attacker_seat: int) -> bool:
	if is_network_mode or not generals_data.has(actor_seat):
		return true
	var actor = generals_data[actor_seat]
	if not actor.get("has_bai_coc", false):
		return true
	var trap_caster := int(actor.get("bai_coc_caster_seat", attacker_seat))
	if _hero_has_skill(actor, "thuy_chien"):
		actor["has_bai_coc"] = false
		actor["bai_coc_caster_seat"] = 0
		actor["bai_coc_judgement_count"] = 0
		if actor.has("avatar_node") and is_instance_valid(actor["avatar_node"]):
			actor["avatar_node"].set_delayed_trick("bai_coc", false)
		return true
	if await _maybe_local_nullify_delayed(actor, "Bãi Cọc Bạch Đằng", "phá Bãi Cọc Bạch Đằng"):
		actor["has_bai_coc"] = false
		actor["bai_coc_caster_seat"] = 0
		actor["bai_coc_judgement_count"] = 0
		actor["avatar_node"].set_delayed_trick("bai_coc", false)
		_add_log("🛡️ Diệu Kế Phá Mưu đã phá Bãi Cọc Bạch Đằng của %s." % actor["name"])
		_trigger_local_giai_ach(actor, "Bãi Cọc Bạch Đằng")
		return true

	var judge_card = _draw_card_from_pile()
	var suit = str(judge_card.get("suit", ""))
	var safe = _get_card_color(suit) in ["RED", "WHITE"]
	var judgement_count = 1
	var exhausted = true
	actor["bai_coc_judgement_count"] = judgement_count
	var suit_name = _get_suit_name(suit)
	var rank_text = _format_rank(judge_card.get("rank", 0))
	var judgement_tween = _show_judgement_result(safe, "Bãi Cọc Bạch Đằng", judge_card)
	if judgement_tween:
		await judgement_tween.finished
	if safe:
		actor["has_bai_coc"] = false
		actor["bai_coc_caster_seat"] = 0
		actor["bai_coc_judgement_count"] = 0
		actor["avatar_node"].set_delayed_trick("bai_coc", false)
		_animate_showcase_card("Bãi Cọc Bạch Đằng", "Phán xét [Bài %s %s] Bài Đỏ/Bài Trắng -> hành động được tiếp tục. Bãi Cọc rời đi." % [rank_text, suit_name], judge_card)
		_add_log("🪵 [Bãi Cọc Bạch Đằng] phán xét Bài Đỏ/Bài Trắng cho %s, hành động tiếp tục; Bãi Cọc rời đi." % actor["name"])
		_trigger_local_giai_ach(actor, "Bãi Cọc Bạch Đằng")
		return true

	_animate_showcase_card("Bãi Cọc Bạch Đằng", "Phán xét [Bài %s %s] Bài Vàng/Bài Đen -> hủy hành động, -1 Máu thường. Bãi Cọc rời đi." % [rank_text, suit_name], judge_card)
	_add_log("🪵 [Bãi Cọc Bạch Đằng] phán xét Bài Vàng/Bài Đen: %s bị hủy hành động và chịu 1 sát thương thường; Bãi Cọc rời đi." % actor["name"])
	if exhausted:
		actor["has_bai_coc"] = false
		actor["bai_coc_caster_seat"] = 0
		actor["bai_coc_judgement_count"] = 0
		actor["avatar_node"].set_delayed_trick("bai_coc", false)
	AudioManager.play_damage()
	_apply_damage_to_general(actor_seat, 1, trap_caster, "NORMAL")
	return false

func _ensure_harvest_modal() -> void:
	if harvest_modal and is_instance_valid(harvest_modal):
		return
	harvest_modal = Control.new()
	harvest_modal.name = "HarvestModal"
	harvest_modal.set_anchors_preset(PRESET_FULL_RECT)
	harvest_modal.mouse_filter = MOUSE_FILTER_IGNORE
	harvest_modal.z_as_relative = false
	harvest_modal.z_index = 320
	add_child(harvest_modal)

	var dim = ColorRect.new()
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.color = Color(0.02, 0.03, 0.06, 0.22)
	dim.mouse_filter = MOUSE_FILTER_IGNORE
	harvest_modal.add_child(dim)

	var center = CenterContainer.new()
	center.set_anchors_preset(PRESET_FULL_RECT)
	dim.add_child(center)

	center.offset_bottom = -54
	harvest_panel = PanelContainer.new()
	harvest_panel.add_theme_stylebox_override("panel", $CardPickModal/Dim/Box.get_theme_stylebox("panel"))
	center.add_child(harvest_panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 22)
	margin.add_theme_constant_override("margin_right", 22)
	margin.add_theme_constant_override("margin_top", 10)
	margin.add_theme_constant_override("margin_bottom", 10)
	harvest_panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	margin.add_child(vbox)

	var header := HBoxContainer.new()
	vbox.add_child(header)
	var title = Label.new()
	title.text = "Mở Kho Cứu Tế"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 18)
	title.add_theme_color_override("font_color", Color(1.0, 0.86, 0.3, 1.0))
	header.add_child(title)
	harvest_timer_lbl = Label.new()
	header.add_child(harvest_timer_lbl)
	harvest_status_lbl = Label.new()
	vbox.add_child(harvest_status_lbl)

	var scroll = ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(0, 182)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.follow_focus = true
	vbox.add_child(scroll)
	harvest_cards_box = HBoxContainer.new()
	harvest_cards_box.alignment = BoxContainer.ALIGNMENT_CENTER
	harvest_cards_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	harvest_cards_box.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	harvest_cards_box.add_theme_constant_override("separation", 12)
	scroll.add_child(harvest_cards_box)

	harvest_confirm_btn = Button.new()
	harvest_confirm_btn.custom_minimum_size = Vector2(240, 42)
	harvest_confirm_btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	harvest_confirm_btn.pressed.connect(_on_harvest_confirmed)
	header.add_child(harvest_confirm_btn)

func _show_harvest_modal(pool: Array, local_mode: bool, picked_ids: Array[String] = [], can_choose: bool = true, waiting_seat: int = 0) -> void:
	_ensure_harvest_modal()
	harvest_modal_local = local_mode
	if local_mode:
		harvest_choice_sent = false
	harvest_picked_card_ids = picked_ids.duplicate()
	selected_harvest_card_ui = null
	selected_harvest_card_id = ""
	harvest_waiting_seat = my_seat if local_mode else waiting_seat
	harvest_panel.custom_minimum_size.x = clampi(50 + pool.size() * 130, 320, 742)
	for child in harvest_cards_box.get_children():
		harvest_cards_box.remove_child(child)
		child.queue_free()
	for card_data in pool:
		if not (card_data is Dictionary):
			continue
		var card_ui = CardUIScene.instantiate()
		card_ui.lift_on_interaction = false
		harvest_cards_box.add_child(card_ui)
		card_ui.setup_card_data(
			str(card_data.get("id", "")),
			str(card_data.get("name", "Bài")),
			int(card_data.get("rank", 0)),
			str(card_data.get("suit", "")),
			int(card_data.get("category", card_data.get("cat", 0))),
			str(card_data.get("desc", "")),
			int(card_data.get("subType", -1))
		)
		var is_picked = harvest_picked_card_ids.has(str(card_data.get("id", "")))
		if is_picked:
			card_ui.panel.modulate = Color(0.47, 0.47, 0.47)
			card_ui.set_equipped_badge(true)
			card_ui.equipped_badge.text = "Đã lấy"
			card_ui.equipped_badge.add_theme_color_override("font_color", Color("#f1e6ca"))
		if not can_choose or is_picked:
			var click_button = card_ui.get_node_or_null("ClickButton")
			if click_button:
				click_button.disabled = true
		else:
			card_ui.card_clicked.connect(_on_harvest_card_clicked.bind(card_ui, str(card_data.get("id", ""))))
	if harvest_choice_sent:
		harvest_status_lbl.text = "Đã gửi lựa chọn"
	elif can_choose:
		harvest_status_lbl.text = "Lượt bạn · Chọn một lá để lấy về tay"
	else:
		var seat_name = generals_data.get(harvest_waiting_seat, {}).get("name", "Ghế %d" % harvest_waiting_seat)
		harvest_status_lbl.text = "%s đang chọn bài" % seat_name
	harvest_timer_lbl.text = ""
	harvest_timer_lbl.visible = not local_mode
	harvest_confirm_btn.text = "Lấy bài"
	harvest_confirm_btn.visible = can_choose
	harvest_confirm_btn.disabled = true
	harvest_modal_signature = "%s|%s|%d" % [",".join(pool.map(func(c): return str(c.get("id", "")))), ",".join(harvest_picked_card_ids), harvest_waiting_seat]
	harvest_modal.visible = true

func _on_harvest_card_clicked(_card: Control, card_ui: Control, card_id: String) -> void:
	if not harvest_modal.visible or not harvest_confirm_btn.visible or harvest_choice_sent or harvest_picked_card_ids.has(card_id):
		return
	if selected_harvest_card_ui and is_instance_valid(selected_harvest_card_ui) and selected_harvest_card_ui != card_ui:
		selected_harvest_card_ui.set_selected(false)
	selected_harvest_card_ui = card_ui
	selected_harvest_card_id = card_id
	card_ui.set_selected(true)
	harvest_confirm_btn.disabled = false
	harvest_confirm_btn.text = "Lấy %s" % card_ui.card_name
	AudioManager.play_card_select()

func _on_harvest_confirmed() -> void:
	if not harvest_modal.visible or harvest_choice_sent or harvest_confirm_btn.disabled or selected_harvest_card_id.is_empty():
		return
	var picked_id = selected_harvest_card_id
	harvest_confirm_btn.disabled = true
	if harvest_modal_local:
		_hide_harvest_modal()
		harvest_card_chosen.emit(picked_id)
	else:
		harvest_choice_sent = true
		for card in harvest_cards_box.get_children():
			card.click_button.disabled = true
		harvest_status_lbl.text = "Đã gửi lựa chọn"
		_broadcast_player_battle_action("RESPOND_ACTION", picked_id)
		_add_log("🌾 Bạn đã chọn 1 lá từ Kho Cứu Tế.")

func _hide_harvest_modal() -> void:
	if harvest_modal and is_instance_valid(harvest_modal):
		harvest_modal.visible = false

# ==========================================================
# ⛓️ XÍCH TÂM TỎA: CHỌN ĐA MỤC TIÊU (TỐI ĐA 2 TƯỚNG)
# ==========================================================
func _show_iron_chain_modal() -> void:
	if not iron_chain_modal:
		return
	selected_chain_seats.clear()
	for child in iron_chain_grid.get_children():
		child.queue_free()

	for s in range(1, battle_seat_count + 1):
		if not generals_data.has(s):
			continue
		var g = generals_data[s]
		if not g["is_alive"]:
			continue

		var item_box = PanelContainer.new()
		item_box.custom_minimum_size = Vector2(150, 125)
		var style = StyleBoxFlat.new()
		style.bg_color = Color(0.1, 0.14, 0.22, 0.95)
		style.border_width_left = 2
		style.border_width_top = 2
		style.border_width_right = 2
		style.border_width_bottom = 2
		style.border_color = Color(1.0, 0.4, 0.4, 1.0) if g.get("is_chained", false) else Color(0.83, 0.68, 0.22, 0.8)
		style.corner_radius_top_left = 8
		style.corner_radius_top_right = 8
		style.corner_radius_bottom_right = 8
		style.corner_radius_bottom_left = 8
		item_box.add_theme_stylebox_override("panel", style)

		var margin = MarginContainer.new()
		margin.add_theme_constant_override("margin_left", 8)
		margin.add_theme_constant_override("margin_top", 8)
		margin.add_theme_constant_override("margin_right", 8)
		margin.add_theme_constant_override("margin_bottom", 8)
		item_box.add_child(margin)

		var vbox = VBoxContainer.new()
		vbox.add_theme_constant_override("separation", 4)
		margin.add_child(vbox)

		# Role label
		var role_tag = "(Bạn)" if s == my_seat else ("(Đồng Đội)" if g["isDragon"] == my_team_is_dragon else "(Đối Thủ)")
		var name_lbl = Label.new()
		name_lbl.text = "[%d] %s" % [s, g["name"]]
		name_lbl.add_theme_font_size_override("font_size", 12)
		name_lbl.add_theme_color_override("font_color", Color(1.0, 0.9, 0.5, 1.0))
		name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(name_lbl)

		var role_lbl = Label.new()
		role_lbl.text = role_tag
		role_lbl.add_theme_font_size_override("font_size", 10)
		role_lbl.add_theme_color_override("font_color", Color(0.4, 0.8, 1.0, 1.0) if g["isDragon"] == my_team_is_dragon else Color(1.0, 0.5, 0.5, 1.0))
		role_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(role_lbl)

		var hp_lbl = Label.new()
		hp_lbl.text = "❤️ %d/%d Máu" % [g["hp"], g["max_hp"]]
		hp_lbl.add_theme_font_size_override("font_size", 10)
		hp_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(hp_lbl)

		var chain_lbl = Label.new()
		chain_lbl.text = "⛓️ Đang Xích" if g.get("is_chained", false) else "○ Chưa xích"
		chain_lbl.add_theme_font_size_override("font_size", 10)
		chain_lbl.add_theme_color_override("font_color", Color(1.0, 0.45, 0.45, 1.0) if g.get("is_chained", false) else Color(0.75, 0.88, 0.95, 1.0))
		chain_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(chain_lbl)

		var check_btn = Button.new()
		check_btn.text = "☐ CHỌN"
		check_btn.custom_minimum_size = Vector2(0, 26)
		check_btn.add_theme_font_size_override("font_size", 11)
		vbox.add_child(check_btn)

		var s_target = s
		check_btn.pressed.connect(func(): _toggle_chain_selection(s_target))
		iron_chain_grid.add_child(item_box)

	_update_iron_chain_ui()
	iron_chain_modal.visible = true

func _toggle_chain_selection(s: int) -> void:
	if s in selected_chain_seats:
		selected_chain_seats.erase(s)
	else:
		if selected_chain_seats.size() >= 2:
			desc_text.text = "⚠️ Xích Tâm Tỏa chỉ được chọn tối đa 2 tướng!"
			return
		selected_chain_seats.append(s)

	AudioManager.play_card_select()
	_update_iron_chain_ui()

func _update_iron_chain_ui() -> void:
	var count = selected_chain_seats.size()
	iron_chain_status_lbl.text = "👉 Đã chọn: %d/2 tướng" % count if count > 0 else "👉 Chưa chọn mục tiêu: có thể đổi lá để rút 1 lá mới."
	iron_chain_confirm_btn.disabled = false
	iron_chain_confirm_btn.text = "⛓️ XÁC NHẬN XÍCH (%d TƯỚNG)" % count if count > 0 else "🔄 ĐỔI LÁ XÍCH (RÚT 1)"

	var child_idx = 0
	for s in range(1, battle_seat_count + 1):
		if not generals_data.has(s) or not generals_data[s]["is_alive"]:
			continue
		if child_idx < iron_chain_grid.get_child_count():
			var item_box = iron_chain_grid.get_child(child_idx) as PanelContainer
			var vbox = item_box.get_child(0).get_child(0) as VBoxContainer
			var check_btn = vbox.get_child(4) as Button
			var is_sel = (s in selected_chain_seats)
			var style = item_box.get_theme_stylebox("panel") as StyleBoxFlat
			if is_sel:
				style.bg_color = Color(0.32, 0.22, 0.08, 0.98)
				style.border_color = Color(1.0, 0.9, 0.35, 1.0)
				check_btn.text = "☑ ĐÃ CHỌN"
				check_btn.modulate = Color(1.0, 0.95, 0.4)
			else:
				var is_ch = generals_data[s].get("is_chained", false)
				style.bg_color = Color(0.1, 0.14, 0.22, 0.95)
				style.border_color = Color(1.0, 0.4, 0.4, 1.0) if is_ch else Color(0.83, 0.68, 0.22, 0.8)
				check_btn.text = "☐ CHỌN"
				check_btn.modulate = Color(1, 1, 1)
		child_idx += 1

func _on_iron_chain_confirmed() -> void:
	var c_info = _get_card_info_from_ui(selected_card_ui) if (selected_card_ui and is_instance_valid(selected_card_ui)) else {}
	if c_info.is_empty():
		desc_text.text = "⚠️ Hãy chọn lá [Xích Tâm Tỏa] trước khi xác nhận."
		return
	var is_chain_recast = selected_chain_seats.is_empty()
	var c_id = str(c_info.get("id", "Xích Tâm Tỏa"))
	if c_id.is_empty(): c_id = "Xích Tâm Tỏa"
	last_played_card_info = c_info.duplicate()
	iron_chain_modal.visible = false

	if selected_card_ui and is_instance_valid(selected_card_ui):
		_discard_player_card(selected_card_ui)
		selected_card_ui = null
	card_play_btn.visible = false

	AudioManager.play_voice("Xích Tâm Tỏa")
	AudioManager.play_skill()
	if is_chain_recast:
		_animate_showcase_card("Xích Tâm Tỏa", "Đổi lá để rút 1 lá mới!", c_info)
		_add_log("🔄 Bạn đổi [Xích Tâm Tỏa] để rút 1 lá bài.")
	else:
		_animate_showcase_card("Xích Tâm Tỏa", "Đổi trạng thái xích cho %d tướng!" % selected_chain_seats.size(), c_info)

	for s in selected_chain_seats:
		var g = generals_data[s]
		g["is_chained"] = !g.get("is_chained", false)
		if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
			g["avatar_node"].set_chained(g["is_chained"])
		var act_str = "trói vào Xích Liên Hoàn" if g["is_chained"] else "gỡ Xích Liên Hoàn"
		_add_log("⛓️ Bạn dùng [Xích Tâm Tỏa] %s cho %s (Ghế %d)!" % [act_str, g["name"], s])

	var target_seats_list = selected_chain_seats.duplicate()
	var target_seat_1 = target_seats_list[0] if target_seats_list.size() > 0 else 0
	var target_seat_2 = target_seats_list[1] if target_seats_list.size() > 1 else 0
	_broadcast_player_battle_action("PLAY_CARD", c_id, target_seat_1, my_seat, target_seat_2, target_seats_list, is_chain_recast)
	if is_chain_recast and not is_network_mode:
		_add_card_to_player_hand(_draw_card_from_pile())
	selected_chain_seats.clear()
	_update_chain_target_highlights()
	_reset_player_turn_timer()

func _hide_iron_chain_modal() -> void:
	iron_chain_modal.visible = false
	selected_chain_seats.clear()

func _get_target_card_selection_id(sel: Dictionary) -> String:
	if sel.is_empty():
		return ""
	var chooser = str(sel.get("chooserSeat", sel.get("ownerSeat", "")))
	var target = str(sel.get("targetSeat", ""))
	var card_id = str(sel.get("cardId", ""))
	var eff = str(sel.get("effectType", ""))
	var op = str(sel.get("operation", ""))
	var rem = str(sel.get("remainingCount", 1))
	return "%s|%s|%s|%s|%s|%s" % [chooser, target, card_id, eff, op, rem]

# ==========================================================
# 📜 TÔ HIẾN THÀNH: THANG MỘC
# ==========================================================
func _show_thang_moc_modal(caster_seat: int, available_scrolls: Array) -> void:
	if not card_pick_modal:
		return
	card_pick_effect_type = "THANG_MOC"
	card_pick_target_seat = my_seat
	card_pick_current_selection = {"effectType": "THANG_MOC", "selectionId": "THANG_MOC_%d_%d" % [my_seat, Time.get_ticks_msec()]}
	selected_card_pick_option.clear()
	card_pick_submission_pending = false
	reaction_submission_pending = false

	var caster_name = "đối thủ"
	if caster_seat > 0 and generals_data.has(caster_seat):
		caster_name = generals_data[caster_seat].get("name", "Ghế %d" % caster_seat)

	card_pick_title.text = "📜 THANG MỘC (TÔ HIẾN THÀNH)"
	card_pick_desc.text = "💡 Cuối lượt của %s. Bạn có thể rút 2 lá bài và tự gài 1 Cẩm Nang Trì Hoãn lên bản thân:" % caster_name
	card_pick_confirm_btn.text = "📜 XÁC NHẬN CHỌN"
	card_pick_confirm_btn.disabled = false
	card_pick_cancel_btn.text = "TỪ CHỐI"
	card_pick_cancel_btn.visible = true
	card_pick_status_lbl.text = "👉 Chọn 1 Cẩm Nang Trì Hoãn rồi bấm [XÁC NHẬN] (hoặc bấm [TỪ CHỐI])"

	_clear_card_pick_rows()

	var scrolls_to_display = available_scrolls
	if scrolls_to_display.is_empty():
		scrolls_to_display = [
			{"subType": 19, "name": "Đại Hồng Thủy", "icon": "🌊", "desc": "Phán xét: Lật bài Đen từ 1 đến 6 chịu 3 sát thương Thủy"},
			{"subType": 20, "name": "Cắt Đường Lương", "icon": "🌾", "desc": "Phán xét: Bỏ qua rút bài"},
			{"subType": 21, "name": "Trầm Ảo Sa Bẫy", "icon": "🕸️", "desc": "Phán xét: Bỏ qua ra bài"},
			{"subType": 22, "name": "Bãi Cọc Bạch Đằng", "icon": "🪵", "desc": "Phán xét: Chịu 1 ST & bỏ trang bị"}
		]

	var first_opt: Dictionary = {}
	for scroll in scrolls_to_display:
		var s_name = str(scroll.get("name", "Cẩm Nang"))
		var s_subtype = int(scroll.get("subType", 0))
		var s_icon = str(scroll.get("icon", "📜"))
		var btn = Button.new()
		btn.custom_minimum_size = Vector2(110, 80)
		btn.mouse_filter = Control.MOUSE_FILTER_STOP
		btn.text = "%s\n%s" % [s_icon, s_name]
		btn.add_theme_font_size_override("font_size", 12)

		var style = StyleBoxFlat.new()
		style.bg_color = Color(0.18, 0.15, 0.28, 0.95)
		style.border_width_left = 2
		style.border_width_top = 2
		style.border_width_right = 2
		style.border_width_bottom = 2
		style.border_color = Color(0.6, 0.65, 0.8, 0.7)
		style.corner_radius_top_left = 8
		style.corner_radius_top_right = 8
		style.corner_radius_bottom_left = 8
		style.corner_radius_bottom_right = 8
		btn.add_theme_stylebox_override("normal", style)

		var hover_style = style.duplicate()
		hover_style.bg_color = Color(0.28, 0.22, 0.42, 0.98)
		hover_style.border_color = Color(1.0, 0.9, 0.4, 1.0)
		btn.add_theme_stylebox_override("hover", hover_style)
		btn.add_theme_stylebox_override("pressed", hover_style)

		var opt = {
			"type": "thang_moc",
			"token": str(s_subtype),
			"label": s_name,
			"button": btn,
			"subType": s_subtype,
			"name": s_name,
			"confirm_text": "📜 GÀI [%s] & RÚT 2 LÁ" % s_name.to_upper()
		}
		if first_opt.is_empty():
			first_opt = opt
		btn.pressed.connect(func():
			_select_card_pick_option(opt)
		)
		card_pick_options_hbox.add_child(btn)

	if not first_opt.is_empty():
		selected_card_pick_option = first_opt
		card_pick_confirm_btn.text = first_opt["confirm_text"]
		card_pick_confirm_btn.disabled = false
		card_pick_status_lbl.text = "👉 Đã chọn: %s (Bấm [Xác nhận] để kích hoạt)" % first_opt.get("label", "")
		if first_opt.has("button") and is_instance_valid(first_opt["button"]):
			var active_st = first_opt["button"].get_theme_stylebox("normal") as StyleBoxFlat
			if active_st:
				active_st.border_color = Color(1.0, 0.95, 0.35, 1.0)
				active_st.bg_color = Color(0.35, 0.22, 0.52, 0.98)

	_layout_card_pick_rows()
	card_pick_modal.visible = true

# ==========================================================
# 🗡️🌾 CƯỚP / PHÁ HỦY BÀI: TỰ CHỌN BÀI ÚP HOẶC TRANG BỊ
# ==========================================================
func _show_card_pick_modal(is_steal: bool, target_seat: int, selection_data: Dictionary = {}) -> void:
	if not card_pick_modal or not generals_data.has(target_seat):
		return
	card_pick_current_selection = selection_data.duplicate()
	if not card_pick_current_selection.has("targetSeat"):
		card_pick_current_selection["targetSeat"] = target_seat
	if not card_pick_current_selection.has("chooserSeat"):
		card_pick_current_selection["chooserSeat"] = my_seat
	if not card_pick_current_selection.has("operation"):
		card_pick_current_selection["operation"] = "STEAL" if is_steal else "DESTROY"
	var tgt = generals_data[target_seat]
	card_pick_is_steal = is_steal
	card_pick_target_seat = target_seat
	selected_card_pick_option.clear()

	var src_info = _get_card_info_from_ui(selected_card_ui) if (selected_card_ui and is_instance_valid(selected_card_ui)) else {}
	card_pick_source_card_id = str(selection_data.get("cardId", src_info.get("id", "")))
	card_pick_source_card_name = str(selection_data.get("cardName", src_info.get("name", "")))
	card_pick_effect_type = str(selection_data.get("effectType", ""))

	_clear_card_pick_rows()

	var effect_type = card_pick_effect_type
	card_pick_cancel_btn.visible = (effect_type in ["UU_THIEP", "PHA_TONG", "CHUYEN_CHE"])
	var is_dai_viet_color: bool = effect_type == "DAI_VIET_COLOR"
	if is_dai_viet_color:
		card_pick_title.text = "🎨 ĐẠI VIỆT: CHỌN MÀU"
		card_pick_confirm_btn.text = "🎨 XÁC NHẬN MÀU"
		card_pick_desc.text = "💡 Chọn màu để kích hoạt skill Đại Việt. Mỗi khi đánh lá cùng màu trong lượt này, bạn rút 1 lá."
		card_pick_cancel_btn.visible = false
	elif effect_type == "THUONG_NGAU":
		card_pick_title.text = "🗡️ THƯƠNG NGÂU LÃNG BẠC: PHÁ HỦY BÀI CỦA %s" % tgt["name"].to_upper()
		card_pick_confirm_btn.text = "🗡️ XÁC NHẬN PHÁ HỦY"
		card_pick_desc.text = "💡 Trảm đã trúng. Chọn 1 lá bài úp trên tay hoặc 1 trang bị của %s để phá hủy:" % tgt["name"]
	elif effect_type == "DOAN_DAO":
		card_pick_title.text = "🗡️ ĐOẢN ĐAO LAM SƠN: HỦY 2 LÁ CỦA %s" % tgt["name"].to_upper()
		card_pick_confirm_btn.text = "🗡️ XÁC NHẬN HỦY"
		card_pick_desc.text = "💡 Chọn lá trên tay hoặc Trang bị. Cẩm Nang Trì Hoãn không thể chọn."
	elif effect_type == "TAU_VI":
		card_pick_title.text = "🏃 TẨU VI THƯỢNG SÁCH: BỎ TRANG BỊ"
		card_pick_confirm_btn.text = "🏃 BỎ VÀ RÚT 2 LÁ"
		card_pick_desc.text = "💡 Chọn 1 Trang bị của chính bạn để bỏ."
	elif effect_type == "PHU_DE":
		card_pick_title.text = "🔥 PHỦ ĐỂ TRỪU TÂN: TRẢ TRANG BỊ"
		card_pick_confirm_btn.text = "🔥 TRẢ VỀ TAY"
		card_pick_desc.text = "💡 Chọn 1 Trang bị của %s để đưa về tay họ." % tgt["name"]
	elif effect_type == "TRIEU_DANG":
		card_pick_title.text = "🌊 TRIỀU DÂNG: HỦY TRANG BỊ CỦA %s" % tgt["name"].to_upper()
		card_pick_confirm_btn.text = "🌊 XÁC NHẬN HỦY"
		card_pick_desc.text = "💡 Chọn 1 trang bị đang đeo của %s để hủy." % tgt["name"]
	elif effect_type == "CHUYEN_CHE":
		card_pick_title.text = "⚔️ CHUYÊN CHẾ: CHỌN TRANG BỊ CỦA %s" % tgt["name"].to_upper()
		card_pick_confirm_btn.text = "⚔️ XÁC NHẬN HỦY TRANG BỊ"
		card_pick_cancel_btn.text = "HỦY"
		card_pick_desc.text = "💡 Chọn 1 trang bị đang đeo của %s để hủy (họ phải ra 1 Trảm hoặc tự mất 1 Máu):" % tgt["name"]
	elif effect_type == "HOA_DAN":
		card_pick_title.text = "🌾 HÓA DÂN: BỎ TRANG BỊ"
		card_pick_confirm_btn.text = "🌾 BỎ VÀ HỒI 1 MÁU"
		card_pick_desc.text = "💡 Chọn 1 Trang bị bất kỳ của bạn để bỏ."
	elif effect_type == "AN_DAN":
		card_pick_title.text = "🏘️ AN DÂN: DI CHUYỂN CẨM NANG"
		card_pick_confirm_btn.text = "🏘️ XÁC NHẬN DI CHUYỂN"
		card_pick_desc.text = "💡 Chọn một phương án chuyển Cẩm Nang Trì Hoãn sang người khác."
	elif effect_type == "DAN_CAU_STEAL":
		card_pick_title.text = "🌉 DẪN CẦU: CHỌN LÁ BỊ CƯỚP TỪ %s" % tgt["name"].to_upper()
		card_pick_confirm_btn.text = "🌉 XÁC NHẬN CƯỚP"
		card_pick_desc.text = "💡 Chọn 1 lá bài của %s để Kiều Công Tiễn cướp." % tgt["name"]
	elif effect_type == "XUNG_VUONG_DISCARD":
		card_pick_title.text = "👑 XƯNG VƯƠNG: CHỌN LÁ BỎ"
		card_pick_confirm_btn.text = "👑 BỎ LÁ NÀY"
		card_pick_desc.text = "💡 Chọn trực tiếp 1 lá trên tay hoặc 1 trang bị đang mang để bỏ."
	elif effect_type == "AN_TICH_DEFENSE":
		card_pick_title.text = "🌫️ ẨN TÍCH: CHỌN LÁ ĐỠ"
		card_pick_confirm_btn.text = "🌫️ DÙNG LÁ NÀY ĐỠ"
		card_pick_desc.text = "💡 Chọn 1 lá Ẩn để dùng như Đỡ cho đòn Trảm."
	elif effect_type == "UU_THIEP":
		card_pick_title.text = "🐎 ƯU THIẾP: CƯỚP 1 LÁ CỦA %s" % tgt["name"].to_upper()
		card_pick_confirm_btn.text = "🐎 XÁC NHẬN CƯỚP"
		card_pick_cancel_btn.text = "BỎ QUA"
		card_pick_desc.text = "💡 Chọn 1 lá của %s để cướp trước khi Trảm có tác dụng (hoặc Bỏ qua):" % tgt["name"]
	elif effect_type == "CO_LAU":
		card_pick_title.text = "🎋 CỜ LAU: PHÁ HỦY TRANG BỊ CỦA %s" % tgt["name"].to_upper()
		card_pick_confirm_btn.text = "🎋 XÁC NHẬN PHÁ HỦY"
		card_pick_desc.text = "Chọn một trang bị để phá hủy."
	elif effect_type == "PHA_TONG":
		card_pick_title.text = "⚔️ PHÁ TỐNG - LÊ HOÀN"
		card_pick_confirm_btn.text = "⚔️ KÍCH HOẠT PHÁ TỐNG"
		card_pick_cancel_btn.text = "TRẢM THƯỜNG"
		var slash_rank_val = int(selection_data.get("slashRank", 0))
		card_pick_desc.text = "💡 Chọn 1 lá ít điểm hơn lá Trảm (Điểm %d) để đòn Trảm KHÔNG THỂ BỊ ĐỠ (hoặc bấm 'TRẢM THƯỜNG'):" % slash_rank_val
	elif effect_type == "COT_KINH_DISCARD":
		var owner_seat_ck = int(selection_data.get("ownerSeat", 0))
		var owner_name_ck = generals_data[owner_seat_ck].get("name", "Đinh Liễn") if generals_data.has(owner_seat_ck) else "Đinh Liễn"
		card_pick_title.text = "🏛️ CỘT KINH - %s: BỎ 1 LÁ TRÊN TAY" % owner_name_ck.to_upper()
		card_pick_confirm_btn.text = "🏛️ XÁC NHẬN BỎ LÁ NÀY"
		card_pick_desc.text = "💡 [Cột Kinh]: Bạn bị %s chỉ định sau khi mất máu, bắt buộc phải chọn 1 lá bài trên tay để tự bỏ." % owner_name_ck
	elif is_steal:
		card_pick_title.text = "Đột Kích Trộm Lương"
		card_pick_confirm_btn.text = "Cướp bài"
	else:
		card_pick_title.text = "Vườn Không Nhà Trống"
		card_pick_confirm_btn.text = "Phá bài"
	if effect_type not in ["DAI_VIET_COLOR", "THUONG_NGAU", "DOAN_DAO", "TAU_VI", "PHU_DE", "TRIEU_DANG", "HOA_DAN", "AN_DAN", "DAN_CAU_STEAL", "XUNG_VUONG_DISCARD", "AN_TICH_DEFENSE", "UU_THIEP", "CO_LAU", "PHA_TONG", "COT_KINH_DISCARD", "CHUYEN_CHE"]:
		card_pick_desc.text = "Chọn một lá của %s." % tgt["name"]

	var has_options = false
	var server_opts = selection_data.get("options", [])

	if effect_type == "PHA_TONG":
		for s_opt in server_opts:
			has_options = true
			var c_cand = s_opt.get("card", {})
			var cand_name = str(c_cand.get("name", "Bài"))
			var cand_rank = int(s_opt.get("rank", 0))
			var cand_suit = str(s_opt.get("suit", ""))
			var suit_icon = _get_suit_icon(cand_suit)
			var rank_text = _format_rank(cand_rank)
			var slot_label = "%s %s" % [suit_icon, rank_text]
			_add_visible_card_pick_option(slot_label, cand_name, "pha_tong", str(s_opt.get("id", "")), c_cand)
	elif selection_data.has("options") and server_opts is Array:
		for s_opt in server_opts:
			var zone = s_opt.get("zone", "")
			var token = s_opt.get("token", "")
			var c_dict = s_opt.get("card", {})
			if zone == "HAND":
				has_options = true
				var idx = int(token.trim_prefix("HAND:"))
				if effect_type in ["XUNG_VUONG_DISCARD", "COT_KINH_DISCARD"]:
					var local_card = {}
					if c_dict is Dictionary and not c_dict.is_empty():
						local_card = c_dict
					elif target_seat == my_seat and idx >= 0 and idx < hand_container.get_child_count():
						local_card = _get_card_info_from_ui(hand_container.get_child(idx))
					else:
						var local_cards = tgt.get("hand_cards", [])
						local_card = local_cards[idx] if idx >= 0 and idx < local_cards.size() else {}
					var slot_label = "🏛️ BỎ LÁ NÀY" if effect_type == "COT_KINH_DISCARD" else "🖐️ TRÊN TAY"
					_add_visible_card_pick_option(slot_label, str(local_card.get("name", "Lá trên tay")), "hand", token, local_card)
					continue
				_add_hidden_card_pick_option(idx, token)
			elif zone == "EQUIPMENT" and is_dai_viet_color:
				has_options = true
				var color_card = c_dict if c_dict is Dictionary else {}
				var color_name = str(color_card.get("name", s_opt.get("label", "Chọn màu")))
				var color_btn = Button.new()
				color_btn.custom_minimum_size = Vector2(92, 72)
				color_btn.text = color_name.replace("Đại Việt: ", "")
				color_btn.add_theme_font_size_override("font_size", 13)
				var color_style = StyleBoxFlat.new()
				color_style.bg_color = _get_dai_viet_color_bg(str(color_card.get("suit", "")))
				color_style.border_width_left = 2
				color_style.border_width_top = 2
				color_style.border_width_right = 2
				color_style.border_width_bottom = 2
				color_style.border_color = Color(1.0, 0.88, 0.35, 0.9)
				color_style.corner_radius_top_left = 8
				color_style.corner_radius_top_right = 8
				color_style.corner_radius_bottom_left = 8
				color_style.corner_radius_bottom_right = 8
				color_btn.add_theme_stylebox_override("normal", color_style)
				var color_opt = {"type": "dai_viet_color", "token": token, "label": color_name, "button": color_btn, "card": color_card}
				color_btn.pressed.connect(func(): _select_card_pick_option(color_opt))
				card_pick_options_hbox.add_child(color_btn)
			elif zone == "EQUIPMENT":
				has_options = true
				var item_name = c_dict.get("name", "Trang bị") if c_dict is Dictionary else "Trang bị"
				var slot_title = _get_equipment_slot_title(c_dict, item_name)
				var owner_seat = int(s_opt.get("ownerSeat", s_opt.get("targetSeat", 0)))
				if (effect_type == "UU_THIEP" or (owner_seat > 0 and owner_seat != target_seat)) and generals_data.has(owner_seat):
					var owner_name = generals_data[owner_seat].get("name", "Ghế %d" % owner_seat)
					slot_title = "%s (%s)" % [slot_title, owner_name]
				_add_visible_card_pick_option(slot_title, item_name, "equipment", token, c_dict, owner_seat)
			elif zone == "AN_TICH":
				has_options = true
				var hidden_name = c_dict.get("name", "Ẩn") if c_dict is Dictionary else "Ẩn"
				_add_visible_card_pick_option("🌫️ ẨN", hidden_name, "an_tich", token, c_dict)
			elif zone == "JUDGEMENT":
				has_options = true
				var item_name = c_dict.get("name", "Trì Hoãn") if c_dict is Dictionary else "Trì Hoãn"
				var option_label = str(s_opt.get("label", "⏳ PHÁN XÉT"))
				_add_visible_card_pick_option(option_label, item_name, "judgement", token, c_dict)
	else:
		if effect_type != "TRIEU_DANG" and effect_type != "CHUYEN_CHE":
			var hand_count = tgt["hand_count"]
			for i in range(hand_count):
				has_options = true
				_add_hidden_card_pick_option(i, "HAND:%d" % i)

		if tgt["equipped_weapon"] != "":
			has_options = true
			var eq_info = _find_general_equipment_card(tgt, tgt["equipped_weapon"])
			var eq_id = str(eq_info.get("id", tgt["equipped_weapon"]))
			_add_visible_card_pick_option("🗡️ VŨ KHÍ", tgt["equipped_weapon"], "weapon", "EQUIPMENT:%s" % eq_id, eq_info)

		if tgt["equipped_armor"] != "":
			has_options = true
			var eq_info = _find_general_equipment_card(tgt, tgt["equipped_armor"])
			var eq_id = str(eq_info.get("id", tgt["equipped_armor"]))
			_add_visible_card_pick_option("🛡️ ÁO GIÁP", tgt["equipped_armor"], "armor", "EQUIPMENT:%s" % eq_id, eq_info)

		if tgt["equipped_def_horse"] != "":
			has_options = true
			var eq_info = _find_general_equipment_card(tgt, tgt["equipped_def_horse"])
			var eq_id = str(eq_info.get("id", tgt["equipped_def_horse"]))
			_add_visible_card_pick_option("🐘 NGỰA THỦ", tgt["equipped_def_horse"], "def_horse", "EQUIPMENT:%s" % eq_id, eq_info)

		if tgt["equipped_off_horse"] != "":
			has_options = true
			var eq_info = _find_general_equipment_card(tgt, tgt["equipped_off_horse"])
			var eq_id = str(eq_info.get("id", tgt["equipped_off_horse"]))
			_add_visible_card_pick_option("🐎 NGỰA CÔNG", tgt["equipped_off_horse"], "off_horse", "EQUIPMENT:%s" % eq_id, eq_info)

		if tgt.get("equipped_treasure", "") != "":
			has_options = true
			var eq_info = _find_general_equipment_card(tgt, tgt["equipped_treasure"])
			var eq_id = str(eq_info.get("id", tgt["equipped_treasure"]))
			_add_visible_card_pick_option("🥁 BẢO VẬT", tgt["equipped_treasure"], "treasure", "EQUIPMENT:%s" % eq_id, eq_info)

		var local_judgements = [
			["has_dai_hong_thuy", "Đại Hồng Thủy", "dai_hong_thuy"],
			["has_cat_luong", "Cắt Đường Lương", "cat_luong"],
			["has_tram_ao", "Trầm Ảo Sa Bẫy", "tram_ao"],
			["has_bai_coc", "Bãi Cọc Bạch Đằng", "bai_coc"]
		]
		if effect_type != "TRIEU_DANG" and effect_type != "CHUYEN_CHE":
			for judgement in local_judgements:
				if tgt.get(judgement[0], false):
					has_options = true
					_add_visible_card_pick_option("⏳ PHÁN XÉT", judgement[1], "judgement", "JUDGEMENT:%s" % judgement[2])

	if not has_options:
		card_pick_modal.visible = false
		desc_text.text = "ℹ️ %s không có bài trên tay hoặc trang bị nào để cướp/hủy!" % tgt["name"]
		return

	_layout_card_pick_rows()
	card_pick_status_lbl.visible = effect_type not in ["", "TARGET_CARD"]
	card_pick_status_lbl.text = "Chưa chọn"
	card_pick_confirm_btn.disabled = true
	card_pick_modal.visible = true

func _find_general_equipment_card(general: Dictionary, item_name: String) -> Dictionary:
	if general.has("equipment_cards") and general["equipment_cards"] is Array:
		for eq in general["equipment_cards"]:
			if eq is Dictionary and (str(eq.get("name", "")) == item_name or str(eq.get("cardName", "")) == item_name):
				return eq
	return {}

func _get_equipment_slot_title(card_info: Dictionary, item_name: String) -> String:
	var sub_type = int(card_info.get("subType", -1))
	var card_id := str(card_info.get("id", ""))
	if CardDatabase and not card_id.is_empty():
		var canonical = CardDatabase.get_card(card_id)
		if canonical != null and int(canonical.category) == 1:
			sub_type = int(canonical.sub_type)
			item_name = canonical.card_name
	match sub_type:
		6: return "🗡️ VŨ KHÍ"
		7: return "🛡️ ÁO GIÁP"
		8: return "🐎 NGỰA CÔNG"
		9: return "🐘 NGỰA THỦ"
		27: return "🥁 BẢO VẬT"

	# Tương thích dữ liệu cũ không gửi subType cho trang bị công khai.
	var lowered_name = item_name.to_lower()
	if "giáp" in lowered_name or "khiên" in lowered_name or "áo bào" in lowered_name:
		return "🛡️ ÁO GIÁP"
	if "voi chiến" in lowered_name:
		return "🐘 NGỰA THỦ"
	if "ngựa" in lowered_name:
		return "🐎 NGỰA CÔNG"
	if "trống đồng" in lowered_name:
		return "🥁 BẢO VẬT"
	return "🗡️ VŨ KHÍ"

func _add_hidden_card_pick_option(index: int, token: String) -> void:
	var btn := Button.new()
	btn.custom_minimum_size = Vector2(78, 108)
	btn.tooltip_text = "Lá úp %d" % (index + 1)
	btn.accessibility_name = btn.tooltip_text
	btn.icon = preload("res://assets/ui/card_back_bg.png")
	btn.expand_icon = true
	btn.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var frame := StyleBoxFlat.new()
	frame.bg_color = Color("#151a26")
	frame.set_border_width_all(3)
	frame.set_corner_radius_all(5)
	frame.border_color = Color("#544c3f")
	for state in ["normal", "hover", "pressed"]:
		btn.add_theme_stylebox_override(state, frame)
	var number := Label.new()
	number.text = str(index + 1)
	number.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	number.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	number.mouse_filter = Control.MOUSE_FILTER_IGNORE
	btn.add_child(number)
	number.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var opt := {"type": "hand", "index": index, "token": token, "label": btn.tooltip_text, "button": btn}
	btn.pressed.connect(_select_card_pick_option.bind(opt))
	card_pick_options_hbox.add_child(btn)

func _add_visible_card_pick_option(slot_title: String, item_name: String, option_type: String, token: String, card_info: Dictionary = {}, owner_seat: int = 0) -> void:
	var info = _get_showcase_card_info(item_name, card_info)
	var card_ui = CardUIScene.instantiate()
	card_ui.custom_minimum_size = Vector2(118, 168)
	card_ui.lift_on_interaction = false
	card_ui.setup_card_data(
		str(info.get("id", "target_card")),
		str(info.get("name", item_name)),
		info.get("rank", 0),
		str(info.get("suit", "Spade")),
		int(info.get("category", info.get("cat", 1))),
		str(info.get("desc", info.get("description", ""))),
		int(info.get("subType", -1))
	)
	var opt = {"type": option_type, "item_name": item_name, "token": token, "label": "%s: %s" % [slot_title, item_name], "button": card_ui, "card": info, "owner_seat": owner_seat}
	card_ui.card_clicked.connect(func(_card): _select_card_pick_option(opt))
	card_pick_equipment_hbox.add_child(card_ui)

func _select_card_pick_option(opt: Dictionary) -> void:
	selected_card_pick_option = opt
	AudioManager.play_card_select()

	for btn in card_pick_options_hbox.get_children():
		var st = btn.get_theme_stylebox("normal") as StyleBoxFlat
		if st:
			if card_pick_effect_type == "THANG_MOC":
				st.border_color = Color(0.6, 0.65, 0.8, 0.7)
				st.bg_color = Color(0.18, 0.15, 0.28, 0.95)
			else:
				st.border_color = Color("#544c3f")
	for card in card_pick_equipment_hbox.get_children():
		if card.has_method("set_selected"):
			card.set_selected(false)

	if opt.has("button") and is_instance_valid(opt["button"]):
		if opt["button"].has_method("set_selected"):
			opt["button"].set_selected(true)
		else:
			var active_st = opt["button"].get_theme_stylebox("normal") as StyleBoxFlat
			if active_st:
				if card_pick_effect_type == "THANG_MOC":
					active_st.border_color = Color(1.0, 0.95, 0.35, 1.0)
					active_st.bg_color = Color(0.35, 0.22, 0.52, 0.98)
				else:
					active_st.border_color = Color(1.0, 0.95, 0.35, 1.0)
	if opt.has("confirm_text"):
		card_pick_confirm_btn.text = str(opt["confirm_text"])
	elif card_pick_effect_type in ["", "TARGET_CARD"]:
		var choice = str(opt.get("item_name", opt.label))
		card_pick_confirm_btn.text = "%s %s" % ["Cướp" if card_pick_is_steal else "Phá", choice]
	if card_pick_effect_type == "THANG_MOC":
		card_pick_status_lbl.text = "👉 Đã chọn: %s (Bấm [Xác nhận] để kích hoạt)" % opt.get("label", "")
	elif card_pick_effect_type == "COT_KINH_DISCARD":
		card_pick_status_lbl.text = "👉 Đã chọn bỏ: %s" % opt.get("label", "")
		card_pick_confirm_btn.text = "🏛️ XÁC NHẬN BỎ [%s]" % str(opt.get("item_name", "LÁ NÀY")).to_upper()
	else:
		card_pick_status_lbl.text = "👉 Đã chọn: %s" % opt.get("label", "")
	card_pick_confirm_btn.disabled = false

func _clear_card_pick_rows() -> void:
	card_pick_status_lbl.visible = true
	for row in [card_pick_options_hbox, card_pick_equipment_hbox]:
		for child in row.get_children():
			row.remove_child(child)
			child.queue_free()

func _layout_card_pick_rows() -> void:
	var panel_width := 360.0
	for row: HBoxContainer in [card_pick_options_hbox, card_pick_equipment_hbox]:
		var scroll := row.get_parent() as ScrollContainer
		scroll.visible = row.get_child_count() > 0
		scroll.scroll_horizontal = 0
		if not scroll.visible:
			continue
		var width := 0.0
		var height := 0.0
		for card: Control in row.get_children():
			var card_size := card.get_combined_minimum_size()
			width += card_size.x
			height = maxf(height, card_size.y)
		width += row.get_theme_constant("separation") * (row.get_child_count() - 1)
		panel_width = maxf(panel_width, minf(width + 52, 692))
		row.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		scroll.custom_minimum_size.y = height + (20 if width + 52 > 692 else 6)
	$CardPickModal/Dim/Box.custom_minimum_size = Vector2(panel_width, 0)

func _on_card_pick_confirmed() -> void:
	if selected_card_pick_option.is_empty() or card_pick_target_seat <= 0:
		return
	var effect_type = card_pick_effect_type
	var opt = selected_card_pick_option
	card_pick_modal.visible = false
	card_pick_confirm_btn.disabled = true
	card_pick_cancel_btn.visible = true

	if effect_type == "PHA_TONG":
		var cost_id = str(opt.get("token", opt.get("id", "")))
		var pending_data = pending_pha_tong_data.duplicate()
		pending_pha_tong_data.clear()
		card_pick_cancel_btn.text = "HỦY"
		var cost_node = null
		for child in hand_container.get_children():
			var c_dict = _get_card_info_from_ui(child)
			if str(c_dict.get("id", "")) == cost_id:
				cost_node = child
				break
		card_pick_effect_type = ""
		card_pick_target_seat = -1
		selected_card_pick_option.clear()
		_execute_slash_attack_action(
			pending_data.get("targetSeat", 0),
			pending_data.get("slashCardUi", null),
			pending_data.get("cardInfo", {}),
			pending_data.get("lienTargets", []),
			pending_data.get("lienCostId", ""),
			pending_data.get("isWine", false),
			pending_data.get("slashDmg", 1),
			pending_data.get("elem", "NORMAL"),
			cost_id,
			cost_node
		)
		return

	if effect_type == "CHUYEN_CHE":
		var cost_card_id = str(card_pick_current_selection.get("costCardId", ""))
		var cost_card_node = card_pick_current_selection.get("costCardNode", null)
		var target_seat = card_pick_target_seat
		var item_name = opt.get("item_name", "")
		if item_name.is_empty():
			var c_dict = opt.get("card", {})
			if c_dict is Dictionary:
				item_name = c_dict.get("name", "")
		if item_name.is_empty():
			item_name = str(opt.get("token", "")).replace("EQUIPMENT:", "")

		var target_equip_id = ""
		var c_info = opt.get("card", {})
		if c_info is Dictionary and not str(c_info.get("id", "")).is_empty() and str(c_info.get("id")) != "target_card":
			target_equip_id = str(c_info.get("id"))
		if target_equip_id.is_empty():
			target_equip_id = str(opt.get("token", "")).replace("EQUIPMENT:", "")
		if target_equip_id.is_empty():
			target_equip_id = item_name

		card_pick_effect_type = ""
		card_pick_target_seat = -1
		selected_card_pick_option.clear()
		card_pick_current_selection.clear()
		card_pick_modal.visible = false

		if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
			NetworkClient.send_use_skill("Chuyên Chế", target_seat, cost_card_id, target_equip_id)
		else:
			_execute_local_chuyen_che(target_seat, cost_card_id, cost_card_node, item_name, opt)
		return

	var tgt = generals_data[card_pick_target_seat]
	var opt_type = opt.get("type", "")
	var target_token = opt.get("token", "")
	if target_token.is_empty():
		if opt_type == "hand":
			target_token = "HAND:%d" % opt.get("index", 0)
		else:
			target_token = "EQUIPMENT:%s" % opt.get("item_name", "")

	if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
		card_pick_submission_pending = true
		card_pick_submitted_selection_id = _get_target_card_selection_id(card_pick_current_selection)
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		if card_pick_effect_type == "THANG_MOC":
			card_pick_submitted_selection_id = "THANG_MOC_SUBMITTED"
			NetworkClient.send_respond_action(true, str(target_token))
			var chosen_name = str(opt.get("label", "Cẩm Nang"))
			_add_log("📜 [THANG MỘC] Bạn kích hoạt Thang Mộc, rút 2 lá và tự gài [%s]!" % chosen_name)
			card_pick_effect_type = ""
			card_pick_target_seat = -1
			selected_card_pick_option.clear()
			card_pick_modal.visible = false
			return
		elif card_pick_effect_type == "DAI_VIET_COLOR":
			NetworkClient.send_respond_action(true, "", target_token)
		elif card_pick_effect_type == "AN_TICH_DEFENSE":
			NetworkClient.send_respond_action(true, target_token)
		else:
			NetworkClient.send_respond_action(true, "", target_token)
	else:
		var fallback_name = "Cột Kinh" if card_pick_effect_type == "COT_KINH_DISCARD" else ("Đại Việt" if card_pick_effect_type == "DAI_VIET_COLOR" else ("Đột Kích Trộm Lương" if card_pick_is_steal else "Vườn Không Nhà Trống"))
		var c_id = card_pick_source_card_id
		if c_id.is_empty():
			var c_info = _get_card_info_from_ui(selected_card_ui) if (selected_card_ui and is_instance_valid(selected_card_ui)) else {}
			c_id = str(c_info.get("id", fallback_name))
		if c_id.is_empty(): c_id = fallback_name

		if card_pick_effect_type == "DAI_VIET_COLOR":
			var chosen_color = str(target_token).replace("DAI_VIET:", "")
			_add_log("🎨 [ĐẠI VIỆT] Đã chọn màu %s." % chosen_color)
			card_pick_effect_type = ""
			card_pick_target_seat = -1
			selected_card_pick_option.clear()
			card_pick_modal.visible = false
			return
		elif card_pick_effect_type == "THANG_MOC":
			var chosen_name = str(opt.get("label", "Cẩm Nang"))
			var s_subtype = int(opt.get("subType", 0))
			_add_log("📜 [THANG MỘC] Bạn kích hoạt Thang Mộc, rút 2 lá và tự gài [%s]!" % chosen_name)
			for _i in range(2):
				_add_card_to_player_hand(_draw_card_from_pile())
			var my_g = generals_data[my_seat]
			match s_subtype:
				19:
					my_g["has_dai_hong_thuy"] = true
					if my_g.has("avatar_node") and is_instance_valid(my_g["avatar_node"]):
						my_g["avatar_node"].set_delayed_trick("dai_hong_thuy", true)
				20:
					my_g["has_cat_luong"] = true
					if my_g.has("avatar_node") and is_instance_valid(my_g["avatar_node"]):
						my_g["avatar_node"].set_delayed_trick("cat_luong", true)
				21:
					my_g["has_tram_ao"] = true
					if my_g.has("avatar_node") and is_instance_valid(my_g["avatar_node"]):
						my_g["avatar_node"].set_delayed_trick("tram_ao", true)
				22:
					my_g["has_bai_coc"] = true
					if my_g.has("avatar_node") and is_instance_valid(my_g["avatar_node"]):
						my_g["avatar_node"].set_delayed_trick("bai_coc", true)
			card_pick_effect_type = ""
			card_pick_target_seat = -1
			selected_card_pick_option.clear()
			card_pick_modal.visible = false
			return

		if card_pick_effect_type != "UU_THIEP" and selected_card_ui and is_instance_valid(selected_card_ui):
			_discard_player_card(selected_card_ui)
			selected_card_ui = null
		card_play_btn.visible = false

		if opt_type == "hand":
			var card_idx = opt.get("index", 0)
			var stolen_card = {}
			if not tgt.get("hand_cards", []).is_empty():
				if card_idx >= 0 and card_idx < tgt["hand_cards"].size():
					stolen_card = tgt["hand_cards"][card_idx]
					tgt["hand_cards"].remove_at(card_idx)
				else:
					stolen_card = tgt["hand_cards"].pop_back()
			else:
				stolen_card = _draw_card_from_pile()

			tgt["hand_count"] = max(0, tgt["hand_count"] - 1)
			tgt["avatar_node"].update_hand_count(tgt["hand_count"])

			var c_name = stolen_card.get("name", "Bài")
			if card_pick_effect_type == "UU_THIEP":
				_add_card_to_player_hand(stolen_card)
				AudioManager.play_skill()
				_animate_showcase_card("Ưu Thiếp", "Cướp lá trên tay [%s] từ %s!" % [c_name, tgt["name"]], stolen_card)
				_add_log("🐎 [ƯU THIẾP] Bạn cướp lá trên tay #%d của %s (%s) trước khi Trảm!" % [card_idx + 1, tgt["name"], c_name])
			elif card_pick_is_steal:
				_add_card_to_player_hand(stolen_card)
				AudioManager.play_voice("Đột Kích Trộm Lương")
				AudioManager.play_skill()
				_animate_showcase_card("Đột Kích Trộm Lương", "Cướp được [%s] từ %s!" % [c_name, tgt["name"]])
				_add_log("🗡️ Bạn đã tự chọn cướp lá bài úp #%d từ %s (đó là lá [%s])!" % [card_idx + 1, tgt["name"], c_name])
			elif card_pick_effect_type == "COT_KINH_DISCARD":
				_show_hero_skill(my_seat, "Cột Kinh")
				_animate_showcase_card("Cột Kinh", "Đã bỏ lá [%s] theo Cột Kinh!" % c_name, stolen_card)
				_add_log("🏛️ Bạn đã bỏ lá bài [%s] theo [Cột Kinh] của Đinh Liễn!" % c_name)
			elif card_pick_effect_type == "BINH_SAN":
				_show_hero_skill(my_seat, "Bình Sạn")
				_animate_showcase_card("Bình Sạn", "Hủy 1 lá bài của %s!" % tgt["name"])
				_add_log("🪨 [BÌNH SẠN] Bạn đã hủy lá bài úp #%d của %s (đó là lá [%s])!" % [card_idx + 1, tgt["name"], c_name])
			else:
				AudioManager.play_voice("Vườn Không Nhà Trống")
				AudioManager.play_skill()
				_animate_showcase_card("Vườn Không Nhà Trống", "Phá hủy 1 lá bài úp của %s!" % tgt["name"])
				_add_log("🌾 Bạn đã tự chọn phá hủy lá bài úp #%d của %s (đó là lá [%s])!" % [card_idx + 1, tgt["name"], c_name])

		elif opt_type in ["weapon", "armor", "def_horse", "off_horse", "treasure", "equipment", "judgement"]:
			var item_name = opt.get("item_name", "")
			var opt_owner_seat = int(opt.get("owner_seat", 0))
			if opt_owner_seat > 0 and generals_data.has(opt_owner_seat):
				tgt = generals_data[opt_owner_seat]
			match opt_type:
				"weapon":
					tgt["equipped_weapon"] = ""
					tgt["avatar_node"].set_equipment("weapon", "", "")
				"armor":
					tgt["equipped_armor"] = ""
					tgt["avatar_node"].set_equipment("armor", "", "")
				"def_horse":
					tgt["equipped_def_horse"] = ""
					tgt["avatar_node"].set_equipment("def_horse", "", "")
				"off_horse":
					tgt["equipped_off_horse"] = ""
					tgt["avatar_node"].set_equipment("off_horse", "", "")
				"treasure":
					tgt["equipped_treasure"] = ""
					tgt["avatar_node"].set_equipment("treasure", "", "")
					tgt["avatar_node"].set_skill("")
				"equipment":
					if tgt.get("equipped_weapon", "") == item_name:
						tgt["equipped_weapon"] = ""
						tgt["avatar_node"].set_equipment("weapon", "", "")
					elif tgt.get("equipped_armor", "") == item_name:
						tgt["equipped_armor"] = ""
						tgt["avatar_node"].set_equipment("armor", "", "")
					elif tgt.get("equipped_def_horse", "") == item_name:
						tgt["equipped_def_horse"] = ""
						tgt["avatar_node"].set_equipment("def_horse", "", "")
					elif tgt.get("equipped_off_horse", "") == item_name:
						tgt["equipped_off_horse"] = ""
						tgt["avatar_node"].set_equipment("off_horse", "", "")
					elif tgt.get("equipped_treasure", "") == item_name:
						tgt["equipped_treasure"] = ""
						tgt["avatar_node"].set_equipment("treasure", "", "")
						tgt["avatar_node"].set_skill("")
				"judgement":
					match item_name:
						"Đại Hồng Thủy":
							tgt["has_dai_hong_thuy"] = false
							tgt["has_lightning"] = false
							tgt["avatar_node"].set_delayed_trick("dai_hong_thuy", false)
						"Cắt Đường Lương":
							tgt["has_cat_luong"] = false
							tgt["avatar_node"].set_delayed_trick("cat_luong", false)
						"Trầm Ảo Sa Bẫy":
							tgt["has_tram_ao"] = false
							tgt["avatar_node"].set_delayed_trick("tram_ao", false)
						"Bãi Cọc Bạch Đằng":
							tgt["has_bai_coc"] = false
							tgt["avatar_node"].set_delayed_trick("bai_coc", false)
					_trigger_local_giai_ach(tgt, item_name)

			var target_card = opt.get("card", _find_card_dict_by_name(item_name))
			if not (target_card is Dictionary):
				target_card = _find_card_dict_by_name(item_name)
			if card_pick_effect_type == "PHU_DE":
				tgt["hand_count"] += 1
				tgt["avatar_node"].update_hand_count(tgt["hand_count"])
				_animate_showcase_card(item_name, "Phủ Để Trừu Tân đưa [%s] về tay %s!" % [item_name, tgt["name"]], target_card)
			elif card_pick_effect_type == "TRIEU_DANG":
				_animate_showcase_card("Triều Dâng", "🌊 Hủy [%s] của %s!" % [item_name, tgt["name"]], target_card)
				_add_log("🌊 [TRIỀU DÂNG] Bạn hủy [%s] của %s." % [item_name, tgt["name"]])
				_show_hero_skill(my_seat, "Triều Dâng")
			elif card_pick_effect_type == "UU_THIEP":
				_add_card_to_player_hand(target_card)
				AudioManager.play_skill()
				_animate_showcase_card(item_name, "Ưu Thiếp cướp [%s] từ %s!" % [item_name, tgt["name"]], target_card)
				_add_log("🐎 [ƯU THIẾP] Bạn cướp [%s] của %s!" % [item_name, tgt["name"]])
			elif card_pick_effect_type == "COT_KINH_DISCARD":
				_show_hero_skill(my_seat, "Cột Kinh")
				_animate_showcase_card("Cột Kinh", "Đã bỏ [%s] theo Cột Kinh!" % item_name, target_card)
				_add_log("🏛️ Bạn đã bỏ [%s] theo [Cột Kinh]!" % item_name)
			elif card_pick_effect_type == "BINH_SAN":
				_show_hero_skill(my_seat, "Bình Sạn")
				_animate_showcase_card("Bình Sạn", "Hủy [%s] của %s!" % [item_name, tgt["name"]], target_card, 2.0)
				_add_log("🪨 [BÌNH SẠN] Bạn đã hủy [%s] của %s!" % [item_name, tgt["name"]])
			elif card_pick_is_steal:
				_add_card_to_player_hand(target_card)
				AudioManager.play_voice("Đột Kích Trộm Lương")
				AudioManager.play_skill()
				_animate_showcase_card(item_name, "Cướp [%s] từ %s!" % [item_name, tgt["name"]], target_card)
				_add_log("🗡️ Bạn đã tự chọn cướp [%s] của %s!" % [item_name, tgt["name"]])
			else:
				AudioManager.play_voice("Vườn Không Nhà Trống")
				AudioManager.play_skill()
				_animate_showcase_card(item_name, "Vườn Không Nhà Trống phá hủy [%s] của %s!" % [item_name, tgt["name"]], target_card, 2.0)
				_add_log("🌾 Bạn đã tự chọn phá hủy [%s] của %s!" % [item_name, tgt["name"]])

		if card_pick_effect_type == "TAU_VI":
			for _i in range(2):
				_add_card_to_player_hand(_draw_card_from_pile())
			_animate_showcase_card("Tẩu Vi Thượng Sách", "Bỏ Trang bị, rút 2 lá bài.")
		elif card_pick_effect_type == "BINH_SAN":
			_add_card_to_player_hand(_draw_card_from_pile())
			_animate_draw_to_seat(my_seat)
			_add_log("🪨 [BÌNH SẠN] Sau khi hủy bài mục tiêu, bạn rút thêm 1 lá!")

	if card_pick_effect_type == "TRIEU_DANG" and selected_target_seat > 0 and generals_data.has(selected_target_seat):
		generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
	selected_card_pick_option.clear()
	card_pick_target_seat = -1
	card_pick_effect_type = ""
	local_card_pick_completed = true
	_reset_player_turn_timer()

func _hide_card_pick_modal() -> void:
	if card_pick_effect_type == "PHA_TONG":
		var pending_data = pending_pha_tong_data.duplicate()
		pending_pha_tong_data.clear()
		card_pick_modal.visible = false
		card_pick_confirm_btn.visible = true
		card_pick_cancel_btn.visible = true
		card_pick_cancel_btn.text = "HỦY"
		card_pick_effect_type = ""
		card_pick_target_seat = -1
		selected_card_pick_option.clear()
		_execute_slash_attack_action(
			pending_data.get("targetSeat", 0),
			pending_data.get("slashCardUi", null),
			pending_data.get("cardInfo", {}),
			pending_data.get("lienTargets", []),
			pending_data.get("lienCostId", ""),
			pending_data.get("isWine", false),
			pending_data.get("slashDmg", 1),
			pending_data.get("elem", "NORMAL"),
			"",
			null
		)
		return
	if card_pick_effect_type == "THANG_MOC":
		if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
			reaction_submission_pending = true
			card_pick_submission_pending = true
			card_pick_submitted_selection_id = "THANG_MOC_SUBMITTED"
			reaction_submission_version = last_server_version
			NetworkClient.send_respond_action(false, "")
		_add_log("📜 [THANG MỘC] Bạn đã từ chối kích hoạt Thang Mộc.")
		card_pick_modal.visible = false
		card_pick_effect_type = ""
		card_pick_target_seat = -1
		selected_card_pick_option.clear()
		return
	if is_network_mode and current_server_phase == "AWAIT_TARGET_CARD":
		card_pick_submission_pending = true
		card_pick_submitted_selection_id = _get_target_card_selection_id(card_pick_current_selection)
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		if card_pick_effect_type == "UU_THIEP":
			NetworkClient.send_respond_action(false)
	elif not is_network_mode and card_pick_effect_type == "UU_THIEP":
		_add_log("🐎 [ƯU THIẾP] Bạn đã bỏ qua kích hoạt Ưu Thiếp.")
		_reset_player_turn_timer()
	local_card_pick_completed = true
	card_pick_modal.visible = false
	card_pick_confirm_btn.visible = true
	card_pick_cancel_btn.visible = true
	card_pick_cancel_btn.text = "HỦY"
	if card_pick_effect_type == "TRIEU_DANG" and selected_target_seat > 0 and generals_data.has(selected_target_seat):
		generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
		selected_target_seat = -1
	selected_card_pick_option.clear()
	card_pick_target_seat = -1
	card_pick_effect_type = ""

func _find_card_dict_by_name(c_name: String) -> Dictionary:
	var deck = CardDatabase.create_deck_80()
	for c in deck:
		if c.get("name", "") == c_name:
			return c
	return {"id": "item", "name": c_name, "suit": "Club", "rank": 0, "cat": 1, "desc": c_name}

# ==========================================================
# 🥁 TRỐNG ĐỒNG ĐÔNG SƠN: ĐIỂM TRỐNG
# ==========================================================
func _activate_ho_phu_skill() -> void:
	if selected_target_seat <= 0 or selected_target_seat == my_seat or not generals_data.has(selected_target_seat) or not generals_data[selected_target_seat].get("is_alive", false):
		desc_text.text = "⚠️ Hổ Phù cần chọn 1 tướng khác còn sống."
		return
	if selected_card_ui == null or not is_instance_valid(selected_card_ui):
		desc_text.text = "⚠️ Hổ Phù cần chọn 1 lá trên tay để giao."
		return

	var given_card = _get_card_info_from_ui(selected_card_ui)
	var given_id = str(given_card.get("id", ""))
	if given_id.is_empty():
		desc_text.text = "⚠️ Không tìm được lá bài cần giao."
		return

	var target = generals_data[selected_target_seat]
	_play_smart_card_rays("Hổ Phù Trần Triều", my_seat, [selected_target_seat], selected_card_ui)
	if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
		NetworkClient.send_use_skill("Hổ Phù Trần Triều", selected_target_seat, given_id)
	else:
		_discard_player_card(selected_card_ui)
		var target_hand_cards: Array = target.get("hand_cards", [])
		target_hand_cards.append(given_card)
		target["hand_cards"] = target_hand_cards
		target["hand_count"] = int(target.get("hand_count", 0)) + 1
		if target.has("avatar_node") and is_instance_valid(target["avatar_node"]):
			target["avatar_node"].update_hand_count(target["hand_count"])

	if selected_target_seat > 0 and generals_data.has(selected_target_seat):
		generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
	selected_card_ui = null
	selected_target_seat = -1
	is_targeting_ho_phu_skill = false
	_set_treasure_skill_selected(false)
	card_play_btn.visible = false
	AudioManager.play_skill()
	_animate_showcase_card("Hổ Phù Trần Triều", "Đưa [%s] cho %s." % [given_card.get("name", "Bài"), target["name"]], given_card)
	_add_log("🐯 Bạn dùng [Hổ Phù Trần Triều] đưa [%s] cho %s." % [given_card.get("name", "Bài"), target["name"]])

func _activate_drum_skill(target_seat: int) -> void:
	var tgt = generals_data.get(target_seat, {})
	var owner_data = generals_data.get(my_seat, {})
	if bool(owner_data.get("diem_trong_used", false)) or ("DiemTrong" in (owner_data.get("used_skills_keys", []) as Array)):
		desc_text.text = "⚠️ [ĐIỂM TRỐNG] chỉ dùng 1 lần mỗi lượt."
		_clear_treasure_targeting()
		return
	if target_seat == my_seat or tgt.is_empty() or not tgt.get("is_alive", false):
		desc_text.text = "⚠️ Điểm Trống cần chọn 1 tướng khác còn sống."
		return
	if int(tgt.get("hand_count", 0)) <= 0 and tgt.get("hand_cards", []).is_empty():
		desc_text.text = "⚠️ %s không có bài trên tay để Điểm Trống!" % tgt.get("name", "Mục tiêu")
		return
	is_targeting_drum_skill = false
	_set_treasure_skill_selected(false)
	card_play_btn.visible = false
	if selected_target_seat > 0 and generals_data.has(selected_target_seat):
		generals_data[selected_target_seat]["avatar_node"].set_target_highlight(false)
	selected_target_seat = -1
	var tgt_name = tgt.get("name", "Ghế %d" % target_seat)
	var my_name = generals_data.get(my_seat, {}).get("name", "Bạn")

	AudioManager.play_skill()
	_animate_showcase_card("Trống Đồng Đông Sơn", "🥁 Kích hoạt [Điểm Trống] lên %s!" % tgt_name)
	_add_log("🥁 <b>%s</b> phát động [Điểm Trống] lên <b>%s</b>!" % [my_name, tgt_name])

	if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
		owner_data["diem_trong_used"] = true
		NetworkClient.send_use_skill("Điểm Trống", target_seat)
	else:
		owner_data["diem_trong_used"] = true
		_execute_local_drum_skill(my_seat, target_seat)

func _execute_local_drum_skill(caster_seat: int, target_seat: int) -> void:
	var tgt = generals_data.get(target_seat, {})
	var tgt_name = tgt.get("name", "Ghế %d" % target_seat)
	var caster = generals_data.get(caster_seat, {})
	var caster_name = caster.get("name", "Ghế %d" % caster_seat)

	# 1. Người chơi nhận hiệu ứng Điểm Trống từ AI bot
	if target_seat == my_seat:
		var cards_on_hand = hand_container.get_children()
		if cards_on_hand.is_empty():
			_add_log("🥁 Bạn không có bài trên tay để Điểm Trống.")
			return
		_prompt_reaction_modal(
			"🥁 ĐIỂM TRỐNG - TRỐNG ĐỒNG",
			"🥁 %s dùng Điểm Trống lên bạn!\nBạn phải chọn: BỎ 1 LÁ BÀI trên tay hoặc LỘ TOÀN BỘ BÀI cho %s xem." % [caster_name, caster_name],
			"Bài",
			"👁️ LỘ BÀI TRÊN TAY",
			"🗑️ BỎ",
			40.0,
			false,
			true,
			false
		)
		custom_reaction_callback = func(accepted: bool, card_info: Dictionary):
			if accepted and not card_info.is_empty():
				_add_log("🥁 <b>%s</b> (Bạn) chọn bỏ 1 lá bài [%s] theo Điểm Trống của <b>%s</b>." % [tgt_name, card_info.get("name", "Bài"), caster_name])
				_animate_showcase_card(card_info.get("name", "Bài"), "Bạn bỏ 1 lá theo Điểm Trống.", card_info)
			else:
				_add_log("🥁 <b>%s</b> (Bạn) chọn LỘ TOÀN BỘ BÀI TRÊN TAY cho <b>%s</b> xem." % [tgt_name, caster_name])
		return

	# 2. AI Bot nhận hiệu ứng Điểm Trống từ người chơi hoặc bot khác
	var bot_cards: Array = tgt.get("hand_cards", [])
	var bot_count: int = int(tgt.get("hand_count", bot_cards.size()))
	if bot_count <= 0 and bot_cards.is_empty():
		_add_log("🥁 <b>%s</b> không có bài trên tay để Điểm Trống." % tgt_name)
		return

	# AI quyết định: 70% bỏ 1 lá bài, 30% để lộ toàn bộ bài
	var roll = randf()
	if roll < 0.70 and (not bot_cards.is_empty() or bot_count > 0):
		var discarded_card = {}
		if not bot_cards.is_empty():
			discarded_card = bot_cards.pop_at(randi() % bot_cards.size())
			tgt["hand_count"] = bot_cards.size()
		else:
			tgt["hand_count"] = max(0, bot_count - 1)
			discarded_card = {"name": "Lá bài bí mật"}

		if tgt.has("avatar_node") and is_instance_valid(tgt["avatar_node"]):
			tgt["avatar_node"].update_hand_count(tgt["hand_count"])

		var card_label = discarded_card.get("name", "Bài")
		_animate_showcase_card(card_label, "%s chọn BỎ 1 LÁ BÀI theo Điểm Trống!" % tgt_name, discarded_card)
		_add_log("🥁 <b>%s</b> chọn bỏ 1 lá bài [%s] theo Điểm Trống của <b>%s</b>." % [tgt_name, card_label, caster_name])
		AudioManager.play_card_draw()
	else:
		_add_log("🥁 <b>%s</b> chọn LỘ TOÀN BỘ BÀI TRÊN TAY cho <b>%s</b> xem theo Điểm Trống!" % [tgt_name, caster_name])
		var reveal_list: Array = []
		if not bot_cards.is_empty():
			reveal_list = bot_cards.duplicate()
		else:
			var deck = CardDatabase.create_deck_80()
			for i in range(bot_count):
				reveal_list.append(deck[randi() % deck.size()])

		if caster_seat == my_seat:
			_show_drum_reveal_modal(target_seat, reveal_list)

func _execute_local_van_an(target_seat: int, card_nodes: Array) -> void:
	if local_van_an_uses >= 2:
		desc_text.text = "⚠️ [VẠN AN] chỉ dùng tối đa 2 lần mỗi lượt."
		return
	if target_seat <= 0 or not generals_data.has(target_seat):
		desc_text.text = "⚠️ [VẠN AN] cần chọn 1 người chơi khác."
		return
	var tgt = generals_data[target_seat]
	if _hero_has_skill(tgt, "thuy_chien"):
		desc_text.text = "⚠️ %s có kỹ năng [Thủy Chiến], không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng!" % tgt["name"]
		return
	if tgt.get("has_bai_coc", false):
		desc_text.text = "⚠️ %s đã có Bãi Cọc Bạch Đằng." % tgt["name"]
		return

	for c_node in card_nodes:
		if is_instance_valid(c_node):
			_discard_player_card(c_node)

	var is_first_use := (local_van_an_uses == 0)
	local_van_an_uses += 1

	if is_first_use:
		var drawn = _draw_card_from_pile()
		_add_card_to_player_hand(drawn)

	tgt["has_bai_coc"] = true
	tgt["bai_coc_caster_seat"] = my_seat
	if tgt.has("avatar_node") and is_instance_valid(tgt["avatar_node"]):
		tgt["avatar_node"].set_delayed_trick("bai_coc", true)

	_show_hero_skill(my_seat, "Vạn An")
	_animate_showcase_card("Vạn An", "%s kích hoạt [Vạn An], đặt Bãi Cọc Bạch Đằng lên %s!" % [generals_data[my_seat]["name"], tgt["name"]])
	_add_log("🏯 %s bỏ 2 lá trên tay kích hoạt [Vạn An], đặt Bãi Cọc Bạch Đằng lên %s.%s" % [
		generals_data[my_seat]["name"],
		tgt["name"],
		" Lần đầu sử dụng trong lượt: rút 1 lá." if is_first_use else ""
	])

func _ensure_drum_reveal_modal() -> void:
	if drum_reveal_modal and is_instance_valid(drum_reveal_modal):
		return

	drum_reveal_modal = Control.new()
	drum_reveal_modal.name = "DrumRevealModal"
	drum_reveal_modal.set_anchors_preset(PRESET_FULL_RECT)
	drum_reveal_modal.mouse_filter = MOUSE_FILTER_STOP
	drum_reveal_modal.z_as_relative = false
	drum_reveal_modal.z_index = 320
	add_child(drum_reveal_modal)

	var dim = ColorRect.new()
	dim.set_anchors_preset(PRESET_FULL_RECT)
	dim.color = Color(0.0, 0.0, 0.0, 0.0)
	dim.mouse_filter = MOUSE_FILTER_IGNORE
	drum_reveal_modal.add_child(dim)

	var center = CenterContainer.new()
	center.set_anchors_preset(PRESET_FULL_RECT)
	dim.add_child(center)

	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(840, 440)
	var style = StyleBoxFlat.new()
	style.bg_color = Color(0.07, 0.1, 0.18, 0.98)
	style.border_width_left = 3
	style.border_width_top = 3
	style.border_width_right = 3
	style.border_width_bottom = 3
	style.border_color = Color(0.88, 0.72, 0.25, 1.0) # Hoàng Kim / Đồng Sơn
	style.corner_radius_top_left = 16
	style.corner_radius_top_right = 16
	style.corner_radius_bottom_left = 16
	style.corner_radius_bottom_right = 16
	style.shadow_color = Color(0, 0, 0, 0.6)
	style.shadow_size = 12
	style.shadow_offset = Vector2(0, 6)
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 18)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 12)
	margin.add_child(vbox)

	drum_reveal_title_lbl = Label.new()
	drum_reveal_title_lbl.text = "🥁 ĐIỂM TRỐNG - TRỐNG ĐỒNG ĐÔNG SƠN"
	drum_reveal_title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	drum_reveal_title_lbl.add_theme_font_size_override("font_size", 20)
	drum_reveal_title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0))
	vbox.add_child(drum_reveal_title_lbl)

	drum_reveal_desc_lbl = Label.new()
	drum_reveal_desc_lbl.text = "Mục tiêu đã chọn lộ toàn bộ bài trên tay cho bạn xem:"
	drum_reveal_desc_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	drum_reveal_desc_lbl.add_theme_font_size_override("font_size", 12)
	drum_reveal_desc_lbl.add_theme_color_override("font_color", Color(0.85, 0.9, 0.98, 1.0))
	vbox.add_child(drum_reveal_desc_lbl)

	var scroll = ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(780, 215)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vbox.add_child(scroll)

	drum_reveal_cards_box = HBoxContainer.new()
	drum_reveal_cards_box.alignment = BoxContainer.ALIGNMENT_CENTER
	drum_reveal_cards_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	drum_reveal_cards_box.add_theme_constant_override("separation", 16)
	scroll.add_child(drum_reveal_cards_box)

	drum_reveal_status_lbl = Label.new()
	drum_reveal_status_lbl.text = "💡 Chạm hoặc nhấp vào từng lá bài để xem chi tiết tác dụng & mô tả."
	drum_reveal_status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	drum_reveal_status_lbl.add_theme_font_size_override("font_size", 12)
	drum_reveal_status_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.55, 1.0))
	vbox.add_child(drum_reveal_status_lbl)

	var btn_hbox = HBoxContainer.new()
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_child(btn_hbox)

	drum_reveal_close_btn = Button.new()
	drum_reveal_close_btn.text = "✅ ĐÃ XEM XONG (ĐÓNG)"
	drum_reveal_close_btn.custom_minimum_size = Vector2(240, 42)
	var btn_style = StyleBoxFlat.new()
	btn_style.bg_color = Color(0.18, 0.28, 0.45, 0.95)
	btn_style.border_width_left = 2
	btn_style.border_width_top = 2
	btn_style.border_width_right = 2
	btn_style.border_width_bottom = 2
	btn_style.border_color = Color(0.85, 0.7, 0.25, 1.0)
	btn_style.corner_radius_top_left = 8
	btn_style.corner_radius_top_right = 8
	btn_style.corner_radius_bottom_right = 8
	btn_style.corner_radius_bottom_left = 8
	drum_reveal_close_btn.add_theme_stylebox_override("normal", btn_style)
	drum_reveal_close_btn.add_theme_font_size_override("font_size", 13)
	drum_reveal_close_btn.add_theme_color_override("font_color", Color(1.0, 0.95, 0.7, 1.0))
	drum_reveal_close_btn.pressed.connect(func():
		if drum_reveal_modal and is_instance_valid(drum_reveal_modal):
			drum_reveal_dismissed = true
			drum_reveal_modal.visible = false
	)
	btn_hbox.add_child(drum_reveal_close_btn)

	drum_reveal_modal.visible = false

func _show_drum_reveal_modal(target_seat: int, cards: Array, reveal_source: String = "🥁 ĐIỂM TRỐNG") -> void:
	_ensure_drum_reveal_modal()
	if not generals_data.has(target_seat):
		return
	var tgt = generals_data[target_seat]
	var tgt_name = tgt.get("name", "Ghế %d" % target_seat)

	for c in drum_reveal_cards_box.get_children():
		c.queue_free()

	drum_reveal_title_lbl.text = "%s: TOÀN BỘ BÀI TRÊN TAY CỦA %s" % [reveal_source, tgt_name.to_upper()]
	drum_reveal_desc_lbl.text = "🎯 %s đã chọn lộ toàn bộ bài trên tay (%d lá) cho bạn xem:" % [tgt_name, cards.size()]
	drum_reveal_status_lbl.text = "💡 Chạm hoặc nhấp vào từng lá bài để xem chi tiết tác dụng & thuộc tính."

	for i in range(cards.size()):
		var c_info = cards[i]
		if not (c_info is Dictionary):
			continue
		var c_name = str(c_info.get("name", c_info.get("cardName", "Bài")))
		var c_id = str(c_info.get("id", ""))
		var c_suit = str(c_info.get("suit", "Heart")).strip_edges().capitalize()
		var c_rank = c_info.get("rank", 0)
		var c_cat = int(c_info.get("category", c_info.get("cat", 0)))
		var c_sub = int(c_info.get("subType", -1))
		var c_desc = str(c_info.get("desc", c_info.get("description", "")))

		# Tra cứu thêm từ database nếu thiếu thông tin mô tả hoặc danh mục
		var db_info = _find_card_dict_by_name(c_name)
		if not db_info.is_empty():
			if c_cat == 0 and db_info.has("cat"):
				c_cat = int(db_info["cat"])
			if c_sub < 0 and db_info.has("subType"):
				c_sub = int(db_info["subType"])
			if c_desc.is_empty() and db_info.has("desc"):
				c_desc = str(db_info["desc"])

		var card_ui = CardUIScene.instantiate()
		drum_reveal_cards_box.add_child(card_ui)
		card_ui.setup_card_data(c_id, c_name, c_rank, c_suit, c_cat, c_desc, c_sub)

		# Khi nhấp vào lá bài, phát âm thanh và hiển thị chi tiết ở thanh trạng thái
		var captured_name = c_name
		var captured_suit = c_suit
		var captured_rank = c_rank
		var captured_desc = c_desc
		card_ui.card_clicked.connect(func(clicked_node):
			for other_c in drum_reveal_cards_box.get_children():
				if other_c != clicked_node and other_c.has_method("set_selected"):
					other_c.set_selected(false)
			AudioManager.play_card_select()
			var s_icon = _get_suit_icon(captured_suit)
			var r_str = _format_rank(captured_rank)
			drum_reveal_status_lbl.text = "👉 [%s %s %s]: %s" % [s_icon, r_str, captured_name, captured_desc]
		)

	AudioManager.play_skill()
	drum_reveal_modal.visible = true

# ==========================================================
# 🏹 SONG CUNG MƯỜNG NHẠ: PHẢN ỨNG BỎ 2 LÁ ĐỂ TRẢM XUYÊN QUA ĐỠ
# ==========================================================
func _prompt_song_cung_modal(target_seat: int, timeout_sec: float = 40.0, damage_amount: int = 1, damage_element: String = "NORMAL") -> void:
	if ai_fast_forward_active or not generals_data.has(my_seat) or not bool(generals_data[my_seat].get("is_alive", true)):
		_on_song_cung_passed()
		return
	is_waiting_song_cung = true
	is_waiting_dodge = false
	song_cung_target_seat = target_seat
	song_cung_pending_damage = max(1, damage_amount)
	song_cung_pending_element = damage_element
	selected_song_cung_card_nodes.clear()
	dodge_time_left = timeout_sec
	current_waiting_timer = timeout_sec
	current_waiting_seat = my_seat

	var tgt = generals_data.get(target_seat, {})
	var tgt_name = tgt.get("name", "Ghế %d" % target_seat) if tgt is Dictionary else "Ghế %d" % target_seat

	dodge_title_lbl.text = "🏹 SONG CUNG MƯỜNG NHẠ"
	dodge_desc_lbl.text = "Bỏ 2 lá trên tay hoặc đang trang bị để Trảm xuyên Đỡ, gây %d sát thương lên %s." % [song_cung_pending_damage, tgt_name]
	if dodge_timer_lbl:
		dodge_timer_lbl.text = "⏳ Còn lại: %ds" % int(timeout_sec)

	if dodge_khien_may_btn:
		dodge_khien_may_btn.visible = false

	dodge_pass_btn.text = "❌ BỎ QUA"
	dodge_pass_btn.visible = true
	dodge_pass_btn.disabled = false

	dodge_confirm_btn.visible = true
	dodge_confirm_btn.disabled = true

	dodge_card_selector_scroll.visible = false
	_build_song_cung_card_selector_buttons()

	_refresh_song_cung_equipped_previews()
	_set_reaction_hand_focus(true, "Bài", 0, false, false)

	_update_song_cung_ui()
	_show_dodge_panel()

func _build_song_cung_card_selector_buttons() -> void:
	if dodge_card_selector_hbox:
		for ch in dodge_card_selector_hbox.get_children():
			ch.queue_free()
	if dodge_card_selector_scroll and is_instance_valid(dodge_card_selector_scroll):
		dodge_card_selector_scroll.visible = false

func _handle_song_cung_card_selection(card_node: Control) -> void:
	if not is_waiting_song_cung:
		return
	if not card_node or not is_instance_valid(card_node):
		return

	if selected_song_cung_card_nodes.has(card_node):
		selected_song_cung_card_nodes.erase(card_node)
		if card_node.has_method("set_selected"):
			card_node.set_selected(false)
		AudioManager.play_card_select()
	else:
		if selected_song_cung_card_nodes.size() >= 2:
			var oldest = selected_song_cung_card_nodes.pop_front()
			if oldest and is_instance_valid(oldest) and oldest.has_method("set_selected"):
				oldest.set_selected(false)
		selected_song_cung_card_nodes.append(card_node)
		if card_node.has_method("set_selected"):
			card_node.set_selected(true)
		AudioManager.play_card_select()

	_update_song_cung_ui()

func _update_song_cung_ui() -> void:
	var count = selected_song_cung_card_nodes.size()
	dodge_confirm_btn.text = "BỎ 2 LÁ (%d/2)" % count
	dodge_confirm_btn.disabled = (count != 2)

	var tgt = generals_data.get(song_cung_target_seat, {})
	var tgt_name = tgt.get("name", "Ghế %d" % song_cung_target_seat) if tgt is Dictionary else "Ghế %d" % song_cung_target_seat

	if count == 2:
		var n1 = _get_card_info_from_ui(selected_song_cung_card_nodes[0]).get("name", "Lá 1")
		var n2 = _get_card_info_from_ui(selected_song_cung_card_nodes[1]).get("name", "Lá 2")
		if dodge_selected_lbl:
			dodge_selected_lbl.text = "%s + %s" % [n1, n2]
		desc_text.text = "🏹 Đã chọn đủ 2 lá! Bấm nút để bỏ qua Đỡ: Trảm gây %d sát thương lên %s." % [song_cung_pending_damage, tgt_name]
	elif count == 1:
		var n1 = _get_card_info_from_ui(selected_song_cung_card_nodes[0]).get("name", "Lá 1")
		if dodge_selected_lbl:
			dodge_selected_lbl.text = "%s · Chọn thêm 1 lá" % n1
		desc_text.text = "🏹 Hãy chọn thêm 1 lá trên tay hoặc đang mang (1/2), hoặc bấm BỎ QUA."
	else:
		if dodge_selected_lbl:
			dodge_selected_lbl.text = "Chọn lá đầu tiên"
		desc_text.text = "🏹 Chạm chọn 2 lá bài trên tay hoặc đang mang để bỏ, hoặc bấm [❌ BỎ QUA]."

func _close_song_cung_modal() -> void:
	is_waiting_song_cung = false
	dodge_modal.visible = false
	dodge_card_selector_scroll.visible = false
	for node in selected_song_cung_card_nodes:
		if node and is_instance_valid(node) and node.has_method("set_selected"):
			node.set_selected(false)
	selected_song_cung_card_nodes.clear()
	_clear_song_cung_equipped_previews()
	_set_reaction_hand_focus(false)

func _on_song_cung_confirmed() -> void:
	if not is_waiting_song_cung:
		return
	if selected_song_cung_card_nodes.size() != 2:
		return

	var card_nodes = selected_song_cung_card_nodes.duplicate()
	var card_ids: Array = []
	var card_names: Array = []
	for node in card_nodes:
		if node and is_instance_valid(node):
			var info = _get_card_info_from_ui(node)
			card_ids.append(str(info.get("id", info.get("name", ""))))
			card_names.append(str(info.get("name", "Bài")))

	if is_network_mode:
		_close_song_cung_modal()
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		NetworkClient.send_respond_action(true, "", "", card_ids)
		_animate_showcase_card("Song Cung Mường Nhạ", "Bạn bỏ 2 lá kích hoạt Song Cung!")
		_add_log("🏹 Bạn bỏ 2 lá [%s, %s] kích hoạt [Song Cung Mường Nhạ]!" % [card_names[0], card_names[1]])
		AudioManager.play_voice("Song Cung Mường Nhạ")
		AudioManager.play_skill()
	else:
		# Local Mode: selected equipment is discarded from its equipped slot too.
		for node in card_nodes:
			if node and is_instance_valid(node) and node.get_parent() == hand_container:
				var card_info = _get_card_info_from_ui(node)
				if bool(card_info.get("is_equipped", false)):
					_remove_local_equipment_for_song_cung(str(card_info.get("id", "")))
				hand_container.remove_child(node)
				node.queue_free()
		_close_song_cung_modal()
		if generals_data.has(my_seat):
			var g = generals_data[my_seat]
			g["hand_count"] = hand_container.get_child_count()
			if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
				g["avatar_node"].update_hand_count(g["hand_count"])
		_relayout_hand_cards()
		AudioManager.play_voice("Song Cung Mường Nhạ")
		AudioManager.play_card_draw()

		if song_cung_local_callback.is_valid():
			var cb = song_cung_local_callback
			song_cung_local_callback = Callable()
			cb.call(true, card_nodes)
		song_cung_response_finished.emit(true)

func _remove_local_equipment_for_song_cung(equipment_id: String) -> void:
	if equipment_id.is_empty() or not generals_data.has(my_seat):
		return
	var g = generals_data[my_seat]
	if equipment_id.begins_with("LOCAL_EQUIP_"):
		var slot_key := equipment_id.trim_prefix("LOCAL_EQUIP_")
		var slot_to_avatar := {
			"equipped_weapon": ["weapon", ""],
			"equipped_armor": ["armor", ""],
			"equipped_def_horse": ["def_horse", ""],
			"equipped_off_horse": ["off_horse", ""],
			"equipped_treasure": ["treasure", ""]
		}
		if slot_to_avatar.has(slot_key):
			g[slot_key] = ""
			var avatar = g.get("avatar_node")
			if is_instance_valid(avatar):
				avatar.set_equipment(str(slot_to_avatar[slot_key][0]), "", "")
			return
	var equips: Array = g.get("equipment_cards", [])
	var index := -1
	for i in range(equips.size()):
		if equips[i] is Dictionary and str(equips[i].get("id", "")) == equipment_id:
			index = i
			break
	if index < 0:
		return
	equips.remove_at(index)
	g["equipment_cards"] = equips
	_sync_player_equipments_from_server(my_seat, equips)

func _on_song_cung_passed() -> void:
	if not is_waiting_song_cung:
		return

	_close_song_cung_modal()

	if is_network_mode:
		reaction_submission_pending = true
		reaction_submission_version = last_server_version
		NetworkClient.send_respond_action(false)
		_add_log("🏹 Bạn chọn BỎ QUA kích hoạt Song Cung Mường Nhạ.")
	else:
		_add_log("🏹 Bạn chọn BỎ QUA kích hoạt Song Cung Mường Nhạ.")
		if song_cung_local_callback.is_valid():
			var cb = song_cung_local_callback
			song_cung_local_callback = Callable()
			cb.call(false, [])
		song_cung_response_finished.emit(false)

func _prompt_song_cung_async(target_seat: int, timeout_sec: float = 40.0, damage_amount: int = 1, damage_element: String = "NORMAL") -> bool:
	_prompt_song_cung_modal(target_seat, timeout_sec, damage_amount, damage_element)
	var result = await song_cung_response_finished
	return result

func _resolve_local_song_cung_if_applicable(attacker_seat: int, target_seat: int, damage_amount: int = 1, damage_element: String = "NORMAL") -> void:
	if is_network_mode:
		return
	var atk = generals_data.get(attacker_seat, {})
	var tgt = generals_data.get(target_seat, {})
	var weapon = atk.get("equipped_weapon", "")
	if weapon != "Song Cung Mường Nhạ":
		return

	# Case 1: Attacker is the Local Player
	if attacker_seat == my_seat:
		var usable_equipment_count := 0
		for equipment in atk.get("equipment_cards", []):
			if equipment is Dictionary and _get_card_display_name(equipment) != "Song Cung Mường Nhạ":
				usable_equipment_count += 1
		var hand_cards_count = hand_container.get_child_count() + usable_equipment_count
		if hand_cards_count < 2:
			_add_log("🏹 [Song Cung Mường Nhạ]: Bạn không đủ 2 lá trên tay hoặc đang mang để kích hoạt.")
			return
		var accepted = await _prompt_song_cung_async(target_seat, 40.0, damage_amount, damage_element)
		if accepted:
			_add_log("🏹 [Song Cung Mường Nhạ] của bạn bỏ 2 lá, bỏ qua Đỡ: Trảm gây %d sát thương lên %s!" % [damage_amount, tgt.get("name", "Ghế %d" % target_seat)])
			AudioManager.play_skill()
			_apply_damage_to_general(target_seat, damage_amount, attacker_seat, damage_element)

	# Case 2: Attacker is an AI bot
	else:
		var ai_hand_cards = atk.get("hand_cards", [])
		var ai_hand_count = int(atk.get("hand_count", ai_hand_cards.size()))
		if ai_hand_count >= 2:
			var is_enemy = _ai_is_enemy_seat(attacker_seat, target_seat)
			if is_enemy:
				if not ai_hand_cards.is_empty() and ai_hand_cards.size() >= 2:
					ai_hand_cards.pop_front()
					ai_hand_cards.pop_front()
					atk["hand_count"] = ai_hand_cards.size()
				else:
					atk["hand_count"] = max(0, ai_hand_count - 2)
				if atk.has("avatar_node") and is_instance_valid(atk["avatar_node"]):
					atk["avatar_node"].update_hand_count(atk["hand_count"])
				_add_log("🏹 [Song Cung Mường Nhạ] của <b>%s</b> bỏ 2 lá, bỏ qua Đỡ: Trảm gây %d sát thương lên <b>%s</b>!" % [atk.get("name", "AI"), damage_amount, tgt.get("name", "Ghế %d" % target_seat)])
				AudioManager.play_skill()
				_apply_damage_to_general(target_seat, damage_amount, attacker_seat, damage_element)

func _give_local_stolen_card(receiver_seat: int, stolen_card: Dictionary) -> void:
	if not generals_data.has(receiver_seat):
		return
	if receiver_seat == my_seat:
		_add_card_to_player_hand(stolen_card)
		return
	var receiver: Dictionary = generals_data[receiver_seat]
	var r_cards: Array = receiver.get("hand_cards", [])
	r_cards.append(stolen_card)
	receiver["hand_cards"] = r_cards
	receiver["hand_count"] = r_cards.size()
	if receiver.has("avatar_node") and is_instance_valid(receiver["avatar_node"]):
		receiver["avatar_node"].update_hand_count(receiver["hand_count"])

func _trigger_local_uu_thiep_if_applicable(attacker_seat: int, target_seat: int) -> void:
	if is_network_mode or attacker_seat == target_seat:
		return
	if not generals_data.has(attacker_seat) or not generals_data.has(target_seat):
		return
	var atk = generals_data[attacker_seat]
	var tgt = generals_data[target_seat]
	if not atk.get("is_alive", false) or not tgt.get("is_alive", false) or not _hero_has_skill(atk, "uu_thiep"):
		return

	var tgt_name := str(tgt.get("name", "Ghế %d" % target_seat))
	var atk_name := str(atk.get("name", "Lã Đường"))
	var options: Array = []

	var tgt_hand_count: int = hand_container.get_child_count() if target_seat == my_seat else int(tgt.get("hand_count", tgt.get("hand_cards", []).size()))
	for idx in range(tgt_hand_count):
		options.append({
			"token": "HAND:%d" % idx,
			"zone": "HAND",
			"label": "TRÊN TAY",
			"card": {},
			"ownerSeat": target_seat,
			"targetSeat": target_seat
		})

	var equip_slots = [
		["equipped_weapon", "VŨ KHÍ"],
		["equipped_armor", "ÁO GIÁP"],
		["equipped_def_horse", "NGỰA THỦ"],
		["equipped_off_horse", "NGỰA CÔNG"],
		["equipped_treasure", "BẢO VẬT"]
	]
	for slot in equip_slots:
		var item_name: String = str(tgt.get(slot[0], ""))
		if not item_name.is_empty():
			var c_dict = _find_general_equipment_card(tgt, item_name)
			if not (c_dict is Dictionary) or c_dict.is_empty():
				c_dict = _find_card_dict_by_name(item_name)
			var eq_id := str(c_dict.get("id", item_name))
			options.append({
				"token": "EQUIPMENT:%s" % eq_id,
				"zone": "EQUIPMENT",
				"label": "%s (%s)" % [slot[1], tgt_name],
				"card": c_dict,
				"ownerSeat": target_seat,
				"targetSeat": target_seat
			})

	var local_judgements = [
		["has_dai_hong_thuy", "Đại Hồng Thủy", "dai_hong_thuy"],
		["has_cat_luong", "Cắt Đường Lương", "cat_luong"],
		["has_tram_ao", "Trầm Ảo Sa Bẫy", "tram_ao"],
		["has_bai_coc", "Bãi Cọc Bạch Đằng", "bai_coc"]
	]
	for judgement in local_judgements:
		if tgt.get(judgement[0], false):
			options.append({
				"token": "JUDGEMENT:%s" % judgement[2],
				"zone": "JUDGEMENT",
				"label": "TRÌ HOÃN (%s)" % tgt_name,
				"card": _find_card_dict_by_name(judgement[1]),
				"ownerSeat": target_seat,
				"targetSeat": target_seat
			})

	if options.is_empty():
		_add_log("🐎 [ƯU THIẾP] %s dùng Trảm, nhưng %s không có bài để cướp." % [atk_name, tgt_name])
		return

	var avatar = atk.get("avatar_node")
	if is_instance_valid(avatar) and avatar.has_method("show_skill_banner"):
		avatar.show_skill_banner("ƯU THIẾP", 2.0, true)

	if attacker_seat == my_seat and not ai_fast_forward_active:
		local_card_pick_completed = false
		_show_card_pick_modal(true, target_seat, {
			"effectType": "UU_THIEP",
			"options": options,
			"chooserSeat": attacker_seat,
			"targetSeat": target_seat
		})
		while not local_card_pick_completed and card_pick_modal != null and is_instance_valid(card_pick_modal) and card_pick_modal.visible and not is_game_over and not ai_fast_forward_active:
			await get_tree().create_timer(0.1).timeout
		return

	# AI Lã Đường (hoặc khi tua nhanh): ưu tiên cướp Trang bị (nhất là Áo Giáp), sau đó lá trên tay; tránh cướp Trì Hoãn của địch
	var is_enemy: bool = _ai_is_enemy_seat(attacker_seat, target_seat)
	var candidate_pool: Array = []
	for opt in options:
		var z: String = str(opt.get("zone", ""))
		if z == "JUDGEMENT" and is_enemy:
			continue
		if z != "JUDGEMENT" and not is_enemy:
			continue
		candidate_pool.append(opt)
	if candidate_pool.is_empty():
		_add_log("🐎 [ƯU THIẾP] %s bỏ qua kích hoạt Ưu Thiếp." % atk_name)
		return

	var chosen: Dictionary = {}
	for opt in candidate_pool:
		if str(opt.get("zone", "")) == "EQUIPMENT":
			var eq_c: Dictionary = opt.get("card", {})
			var eq_n: String = str(eq_c.get("name", ""))
			if eq_n == tgt.get("equipped_armor", ""):
				chosen = opt
				break
			if chosen.is_empty():
				chosen = opt
	if chosen.is_empty():
		chosen = candidate_pool[randi() % candidate_pool.size()]

	var chosen_zone: String = str(chosen.get("zone", ""))
	if chosen_zone == "HAND":
		var stolen_hand: Dictionary = {}
		if target_seat == my_seat and hand_container.get_child_count() > 0:
			var r_idx: int = randi() % hand_container.get_child_count()
			var card_ui := hand_container.get_child(r_idx)
			stolen_hand = _get_card_info_from_ui(card_ui)
			if card_ui == selected_card_ui:
				selected_card_ui = null
			hand_container.remove_child(card_ui)
			card_ui.queue_free()
			tgt["hand_count"] = max(0, hand_container.get_child_count())
			if tgt.has("avatar_node") and is_instance_valid(tgt["avatar_node"]):
				tgt["avatar_node"].update_hand_count(tgt["hand_count"])
			_relayout_hand_cards()
		else:
			var tgt_cards: Array = tgt.get("hand_cards", [])
			if not tgt_cards.is_empty():
				var r_idx2: int = randi() % tgt_cards.size()
				stolen_hand = tgt_cards[r_idx2]
				tgt_cards.remove_at(r_idx2)
				tgt["hand_cards"] = tgt_cards
				tgt["hand_count"] = tgt_cards.size()
			else:
				stolen_hand = _draw_card_from_pile()
				tgt["hand_count"] = max(0, int(tgt.get("hand_count", 1)) - 1)
			if tgt.has("avatar_node") and is_instance_valid(tgt["avatar_node"]):
				tgt["avatar_node"].update_hand_count(tgt["hand_count"])
		_give_local_stolen_card(attacker_seat, stolen_hand)
		AudioManager.play_skill()
		_animate_showcase_card("Ưu Thiếp", "%s dùng Ưu Thiếp cướp 1 lá trên tay từ %s!" % [atk_name, tgt_name], {}, 1.6)
		_add_log("🐎 [ƯU THIẾP] <b>%s</b> cướp 1 lá trên tay của <b>%s</b> trước khi Trảm!" % [atk_name, tgt_name])
		return

	var stolen_card = chosen.get("card", {})
	var item_name: String = str(stolen_card.get("name", ""))
	var tgt_avatar = tgt.get("avatar_node")
	if chosen_zone == "EQUIPMENT":
		if tgt.get("equipped_weapon", "") == item_name:
			tgt["equipped_weapon"] = ""
			if is_instance_valid(tgt_avatar): tgt_avatar.set_equipment("weapon", "", "")
		elif tgt.get("equipped_armor", "") == item_name:
			tgt["equipped_armor"] = ""
			if is_instance_valid(tgt_avatar): tgt_avatar.set_equipment("armor", "", "")
		elif tgt.get("equipped_def_horse", "") == item_name:
			tgt["equipped_def_horse"] = ""
			if is_instance_valid(tgt_avatar): tgt_avatar.set_equipment("def_horse", "", "")
		elif tgt.get("equipped_off_horse", "") == item_name:
			tgt["equipped_off_horse"] = ""
			if is_instance_valid(tgt_avatar): tgt_avatar.set_equipment("off_horse", "", "")
		elif tgt.get("equipped_treasure", "") == item_name:
			tgt["equipped_treasure"] = ""
			if is_instance_valid(tgt_avatar):
				tgt_avatar.set_equipment("treasure", "", "")
				tgt_avatar.set_skill("")
	elif chosen_zone == "JUDGEMENT":
		match item_name:
			"Đại Hồng Thủy":
				tgt["has_dai_hong_thuy"] = false
				tgt["has_lightning"] = false
				if is_instance_valid(tgt_avatar): tgt_avatar.set_delayed_trick("dai_hong_thuy", false)
			"Cắt Đường Lương":
				tgt["has_cat_luong"] = false
				if is_instance_valid(tgt_avatar): tgt_avatar.set_delayed_trick("cat_luong", false)
			"Trầm Ảo Sa Bẫy":
				tgt["has_tram_ao"] = false
				if is_instance_valid(tgt_avatar): tgt_avatar.set_delayed_trick("tram_ao", false)
			"Bãi Cọc Bạch Đằng":
				tgt["has_bai_coc"] = false
				if is_instance_valid(tgt_avatar): tgt_avatar.set_delayed_trick("bai_coc", false)
		_trigger_local_giai_ach(tgt, item_name)

	if not (stolen_card is Dictionary) or stolen_card.is_empty():
		stolen_card = _find_card_dict_by_name(item_name)
	_give_local_stolen_card(attacker_seat, stolen_card)
	AudioManager.play_skill()
	_animate_showcase_card(item_name, "%s dùng Ưu Thiếp cướp [%s] từ %s!" % [atk_name, item_name, tgt_name], stolen_card)
	_add_log("🐎 [ƯU THIẾP] <b>%s</b> cướp [%s] của <b>%s</b> trước khi Trảm!" % [atk_name, item_name, tgt_name])


# ==========================================================
# 🏯 DỜI ĐÔ (LÝ CÔNG UẨN): CHỌN NGƯỜI CHƠI NHẬN BÀI HOẶC TỪ CHỐI
# ==========================================================
func _ensure_doi_do_modal() -> void:
	if doi_do_modal != null and is_instance_valid(doi_do_modal):
		return

	doi_do_modal = Control.new()
	doi_do_modal.name = "DoiDoModal"
	doi_do_modal.set_anchors_preset(Control.PRESET_FULL_RECT)
	doi_do_modal.mouse_filter = Control.MOUSE_FILTER_STOP
	doi_do_modal.z_index = 250
	add_child(doi_do_modal)

	var dim = ColorRect.new()
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0, 0, 0, 0.75)
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	doi_do_modal.add_child(dim)

	var center = CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.add_child(center)

	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(820, 360)
	var style = StyleBoxFlat.new()
	style.bg_color = Color(0.08, 0.12, 0.20, 0.98)
	style.border_width_left = 3
	style.border_width_top = 3
	style.border_width_right = 3
	style.border_width_bottom = 3
	style.border_color = Color(0.92, 0.75, 0.28, 1.0)
	style.corner_radius_top_left = 16
	style.corner_radius_top_right = 16
	style.corner_radius_bottom_left = 16
	style.corner_radius_bottom_right = 16
	style.shadow_color = Color(0, 0, 0, 0.6)
	style.shadow_size = 12
	style.shadow_offset = Vector2(0, 6)
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 20)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 12)
	margin.add_child(vbox)

	var title_lbl = Label.new()
	title_lbl.text = "🏯 DỜI ĐÔ - LÝ CÔNG UẨN"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 20)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0))
	vbox.add_child(title_lbl)

	var desc_lbl = Label.new()
	desc_lbl.text = "Bạn sẽ bỏ toàn bộ bài trên tay để rút lại số lượng tương đương + 1 lá.\nSau đó, bạn có thể chọn tối đa 4 người chơi để mỗi người rút 1 lá bài:"
	desc_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc_lbl.add_theme_font_size_override("font_size", 12)
	desc_lbl.add_theme_color_override("font_color", Color(0.85, 0.9, 0.98, 1.0))
	vbox.add_child(desc_lbl)

	var scroll = ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(760, 140)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vbox.add_child(scroll)

	doi_do_grid = HBoxContainer.new()
	doi_do_grid.alignment = BoxContainer.ALIGNMENT_CENTER
	doi_do_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	doi_do_grid.add_theme_constant_override("separation", 14)
	scroll.add_child(doi_do_grid)

	doi_do_status_lbl = Label.new()
	doi_do_status_lbl.text = "👉 Đã chọn: 0/4 người chơi."
	doi_do_status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	doi_do_status_lbl.add_theme_font_size_override("font_size", 12)
	doi_do_status_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.55, 1.0))
	vbox.add_child(doi_do_status_lbl)

	var btn_hbox = HBoxContainer.new()
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_hbox.add_theme_constant_override("separation", 16)
	vbox.add_child(btn_hbox)

	doi_do_confirm_btn = Button.new()
	doi_do_confirm_btn.text = "✅ XÁC NHẬN CHO BÀI (0 NGƯỜI)"
	doi_do_confirm_btn.custom_minimum_size = Vector2(230, 42)
	var confirm_style = StyleBoxFlat.new()
	confirm_style.bg_color = Color(0.18, 0.40, 0.22, 0.95)
	confirm_style.border_width_left = 2
	confirm_style.border_width_top = 2
	confirm_style.border_width_right = 2
	confirm_style.border_width_bottom = 2
	confirm_style.border_color = Color(0.85, 0.75, 0.3, 1.0)
	confirm_style.corner_radius_top_left = 8
	confirm_style.corner_radius_top_right = 8
	confirm_style.corner_radius_bottom_right = 8
	confirm_style.corner_radius_bottom_left = 8
	doi_do_confirm_btn.add_theme_stylebox_override("normal", confirm_style)
	doi_do_confirm_btn.add_theme_font_size_override("font_size", 13)
	doi_do_confirm_btn.add_theme_color_override("font_color", Color.WHITE)
	doi_do_confirm_btn.pressed.connect(_on_doi_do_confirmed)
	btn_hbox.add_child(doi_do_confirm_btn)

	doi_do_decline_btn = Button.new()
	doi_do_decline_btn.text = "❌ TỪ CHỐI CHO BÀI (CHỈ RÚT BẢN THÂN)"
	doi_do_decline_btn.custom_minimum_size = Vector2(280, 42)
	var decline_style = StyleBoxFlat.new()
	decline_style.bg_color = Color(0.40, 0.20, 0.20, 0.95)
	decline_style.border_width_left = 2
	decline_style.border_width_top = 2
	decline_style.border_width_right = 2
	decline_style.border_width_bottom = 2
	decline_style.border_color = Color(0.85, 0.4, 0.4, 1.0)
	decline_style.corner_radius_top_left = 8
	decline_style.corner_radius_top_right = 8
	decline_style.corner_radius_bottom_right = 8
	decline_style.corner_radius_bottom_left = 8
	doi_do_decline_btn.add_theme_stylebox_override("normal", decline_style)
	doi_do_decline_btn.add_theme_font_size_override("font_size", 13)
	doi_do_decline_btn.add_theme_color_override("font_color", Color(1.0, 0.9, 0.9, 1.0))
	doi_do_decline_btn.pressed.connect(_on_doi_do_declined)
	btn_hbox.add_child(doi_do_decline_btn)

	doi_do_cancel_btn = Button.new()
	doi_do_cancel_btn.text = "🔙 HỦY BỎ"
	doi_do_cancel_btn.custom_minimum_size = Vector2(120, 42)
	var cancel_style = StyleBoxFlat.new()
	cancel_style.bg_color = Color(0.18, 0.22, 0.28, 0.95)
	cancel_style.border_width_left = 1
	cancel_style.border_width_top = 1
	cancel_style.border_width_right = 1
	cancel_style.border_width_bottom = 1
	cancel_style.border_color = Color(0.5, 0.55, 0.65, 0.8)
	cancel_style.corner_radius_top_left = 8
	cancel_style.corner_radius_top_right = 8
	cancel_style.corner_radius_bottom_right = 8
	cancel_style.corner_radius_bottom_left = 8
	doi_do_cancel_btn.add_theme_stylebox_override("normal", cancel_style)
	doi_do_cancel_btn.add_theme_font_size_override("font_size", 13)
	doi_do_cancel_btn.add_theme_color_override("font_color", Color(0.8, 0.85, 0.9, 1.0))
	doi_do_cancel_btn.pressed.connect(func():
		if doi_do_modal and is_instance_valid(doi_do_modal):
			doi_do_modal.visible = false
	)
	btn_hbox.add_child(doi_do_cancel_btn)

	doi_do_modal.visible = false

func _show_doi_do_modal() -> void:
	_ensure_doi_do_modal()
	selected_doi_do_seats.clear()
	for child in doi_do_grid.get_children():
		child.queue_free()

	for s in range(1, battle_seat_count + 1):
		if not generals_data.has(s):
			continue
		var g = generals_data[s]
		if not g.get("is_alive", false):
			continue

		var item_box = PanelContainer.new()
		item_box.custom_minimum_size = Vector2(150, 115)
		var style = StyleBoxFlat.new()
		style.bg_color = Color(0.1, 0.14, 0.22, 0.95)
		style.border_width_left = 2
		style.border_width_top = 2
		style.border_width_right = 2
		style.border_width_bottom = 2
		style.border_color = Color(0.83, 0.68, 0.22, 0.8)
		style.corner_radius_top_left = 8
		style.corner_radius_top_right = 8
		style.corner_radius_bottom_right = 8
		style.corner_radius_bottom_left = 8
		item_box.add_theme_stylebox_override("panel", style)

		var margin = MarginContainer.new()
		margin.add_theme_constant_override("margin_left", 8)
		margin.add_theme_constant_override("margin_top", 8)
		margin.add_theme_constant_override("margin_right", 8)
		margin.add_theme_constant_override("margin_bottom", 8)
		item_box.add_child(margin)

		var vbox = VBoxContainer.new()
		vbox.add_theme_constant_override("separation", 3)
		margin.add_child(vbox)

		var is_ally = g.get("isDragon", false) == my_team_is_dragon
		var role_tag = "(Bạn)" if s == my_seat else ("(Đồng Đội)" if is_ally else "(Đối Thủ)")
		var name_lbl = Label.new()
		name_lbl.text = "[%d] %s" % [s, g.get("name", "Ghế %d" % s)]
		name_lbl.add_theme_font_size_override("font_size", 12)
		name_lbl.add_theme_color_override("font_color", Color(1.0, 0.9, 0.5, 1.0))
		name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(name_lbl)

		var role_lbl = Label.new()
		role_lbl.text = role_tag
		role_lbl.add_theme_font_size_override("font_size", 10)
		role_lbl.add_theme_color_override("font_color", Color(0.4, 0.8, 1.0, 1.0) if (s == my_seat or is_ally) else Color(1.0, 0.5, 0.5, 1.0))
		role_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(role_lbl)

		var hp_lbl = Label.new()
		hp_lbl.text = "❤️ %d/%d Máu" % [int(g.get("hp", 0)), int(g.get("max_hp", 4))]
		hp_lbl.add_theme_font_size_override("font_size", 10)
		hp_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(hp_lbl)

		var check_btn = Button.new()
		check_btn.text = "☐ CHỌN"
		check_btn.custom_minimum_size = Vector2(0, 26)
		check_btn.add_theme_font_size_override("font_size", 11)
		vbox.add_child(check_btn)

		var s_target = s
		check_btn.pressed.connect(func(): _toggle_doi_do_selection(s_target))
		doi_do_grid.add_child(item_box)

	_update_doi_do_ui()
	doi_do_modal.visible = true

func _toggle_doi_do_selection(s: int) -> void:
	if s in selected_doi_do_seats:
		selected_doi_do_seats.erase(s)
	else:
		if selected_doi_do_seats.size() >= 4:
			desc_text.text = "⚠️ [DỜI ĐÔ] chỉ được chọn tối đa 4 người chơi!"
			return
		selected_doi_do_seats.append(s)

	AudioManager.play_card_select()
	_update_doi_do_ui()

func _update_doi_do_ui() -> void:
	var count = selected_doi_do_seats.size()
	doi_do_status_lbl.text = "👉 Đã chọn: %d/4 người chơi." % count if count > 0 else "👉 Chưa chọn ai (có thể nhấn Xác nhận nếu chỉ muốn cho %d người, hoặc Từ chối)." % count
	doi_do_confirm_btn.text = "✅ XÁC NHẬN CHO BÀI (%d NGƯỜI)" % count if count > 0 else "✅ XÁC NHẬN (0 NGƯỜI)"

	var child_idx = 0
	for s in range(1, battle_seat_count + 1):
		if not generals_data.has(s) or not generals_data[s].get("is_alive", false):
			continue
		if child_idx < doi_do_grid.get_child_count():
			var item_box = doi_do_grid.get_child(child_idx) as PanelContainer
			var vbox = item_box.get_child(0).get_child(0) as VBoxContainer
			var check_btn = vbox.get_child(3) as Button
			var is_sel = (s in selected_doi_do_seats)
			var style = item_box.get_theme_stylebox("panel") as StyleBoxFlat
			if is_sel:
				style.bg_color = Color(0.18, 0.35, 0.22, 0.98)
				style.border_color = Color(1.0, 0.9, 0.35, 1.0)
				check_btn.text = "☑ ĐÃ CHỌN"
				check_btn.modulate = Color(1.0, 0.95, 0.4)
			else:
				style.bg_color = Color(0.1, 0.14, 0.22, 0.95)
				style.border_color = Color(0.83, 0.68, 0.22, 0.8)
				check_btn.text = "☐ CHỌN"
				check_btn.modulate = Color(1, 1, 1)
		child_idx += 1

func _on_doi_do_confirmed() -> void:
	if doi_do_modal and is_instance_valid(doi_do_modal):
		doi_do_modal.visible = false
	doi_do_used_this_turn = true
	var chosen = selected_doi_do_seats.duplicate()
	if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
		var targets_str = ""
		for i in range(chosen.size()):
			targets_str += str(chosen[i]) if i == 0 else ("," + str(chosen[i]))
		NetworkClient.send_use_skill("Dời Đô", 0, targets_str if not targets_str.is_empty() else "NONE")
	else:
		_execute_local_doi_do(chosen)
	_refresh_local_skill_buttons(my_seat)

func _on_doi_do_declined() -> void:
	if doi_do_modal and is_instance_valid(doi_do_modal):
		doi_do_modal.visible = false
	doi_do_used_this_turn = true
	if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
		NetworkClient.send_use_skill("Dời Đô", 0, "DECLINE")
	else:
		_execute_local_doi_do([])
	_refresh_local_skill_buttons(my_seat)

func _execute_local_trao_bao(target_seat: int, card_ui_node: Control, card_info: Dictionary) -> void:
	if not generals_data.has(target_seat) or not generals_data.has(my_seat):
		return
	var card_id = str(card_info.get("id", ""))
	var is_preview = card_ui_node != null and is_instance_valid(card_ui_node) and card_ui_node.has_meta("trao_bao_equipped_preview")
	if is_preview or card_id.begins_with("LOCAL_EQUIP_") or card_info.get("is_equipped", false):
		_remove_local_equipment_for_song_cung(card_id)
	else:
		if card_ui_node != null and is_instance_valid(card_ui_node):
			_discard_player_card(card_ui_node)
	var target = generals_data[target_seat]
	var max_hp = int(target.get("max_hp", 3))
	target["hp"] = min(max_hp, int(target.get("hp", 1)) + 1)
	if target.has("avatar_node") and is_instance_valid(target["avatar_node"]):
		target["avatar_node"].update_hp(target["hp"], max_hp)
	var drawn_card = _draw_card_from_pile()
	_add_card_to_player_hand(drawn_card)
	_animate_showcase_card("Trao Bào", "Trao trang bị [%s] cho %s!" % [card_info.get("name", "Trang Bị"), target.get("name", "Đồng đội")])
	_add_log("👑 [TRAO BÀO] %s trao trang bị [%s] cho %s: %s hồi 1 máu, %s rút 1 lá." % [
		generals_data[my_seat]["name"],
		card_info.get("name", "Trang Bị"),
		target["name"],
		target["name"],
		generals_data[my_seat]["name"]
	])
	_show_hero_skill(my_seat, "Trao Bào")

func _execute_local_dinh_trieu(target_seat: int, card_ui_node: Control, card_info: Dictionary) -> void:
	if not generals_data.has(target_seat) or not generals_data.has(my_seat):
		return
	if card_ui_node != null and is_instance_valid(card_ui_node):
		_discard_player_card(card_ui_node)
	var target = generals_data[target_seat]
	var drawn_card = _draw_card_from_pile()
	_add_card_to_player_hand(drawn_card)
	var my_g = generals_data[my_seat]
	var used_arr = my_g.get("used_skills_keys", []) as Array
	if not ("DinhTrieu" in used_arr):
		used_arr.append("DinhTrieu")
		my_g["used_skills_keys"] = used_arr
	_animate_showcase_card("Định Triều", "Đưa cẩm nang [%s] cho %s!" % [card_info.get("name", "Cẩm Nang"), target.get("name", "Đồng đội")])
	_add_log("📜 [ĐỊNH TRIỀU] %s đưa cẩm nang [%s] cho %s và rút 1 lá bài." % [
		my_g["name"],
		card_info.get("name", "Cẩm Nang"),
		target["name"]
	])
	_show_hero_skill(my_seat, "Định Triều")

func _execute_local_nhiep_chinh_y_lan(target_seat: int, card_ui_node: Control, card_info: Dictionary) -> void:
	if not generals_data.has(target_seat) or not generals_data.has(my_seat):
		return
	if card_ui_node != null and is_instance_valid(card_ui_node):
		_discard_player_card(card_ui_node)
	var target = generals_data[target_seat]
	target["hand_count"] = int(target.get("hand_count", 0)) + 1
	if target.get("hand_cards", []) is Array:
		target["hand_cards"].append(card_info.duplicate(true))
	if target.has("avatar_node") and is_instance_valid(target["avatar_node"]):
		target["avatar_node"].update_hand_count(target["hand_count"])
	var my_g = generals_data[my_seat]
	var used_arr = my_g.get("used_skills_keys", []) as Array
	if not ("NhiepChinhGift" in used_arr):
		used_arr.append("NhiepChinhGift")
		my_g["used_skills_keys"] = used_arr
	_animate_showcase_card("Nhiếp Chính", "Ỷ Lan tặng [%s] cho %s!" % [card_info.get("name", "Bài"), target.get("name", "người chơi")], card_info)
	_add_log("👑 [NHIẾP CHÍNH] %s tặng [%s] cho %s." % [my_g.get("name", "Ỷ Lan"), card_info.get("name", "Bài"), target.get("name", "người chơi")])
	_show_hero_skill(my_seat, "Nhiếp Chính")

func _execute_local_chuyen_che(target_seat: int, cost_card_id: String, cost_card_node: Control, item_name: String, opt: Dictionary) -> void:
	if not generals_data.has(target_seat) or not generals_data.has(my_seat):
		return
	if cost_card_node != null and is_instance_valid(cost_card_node):
		_discard_player_card(cost_card_node)
	elif not cost_card_id.is_empty():
		for child in hand_container.get_children():
			var c_dict = _get_card_info_from_ui(child)
			if str(c_dict.get("id", "")) == cost_card_id or str(c_dict.get("name", "")) == cost_card_id:
				_discard_player_card(child)
				break

	var target = generals_data[target_seat]
	var removed = false
	for slot in ["equipped_weapon", "equipped_armor", "equipped_def_horse", "equipped_off_horse", "equipped_treasure"]:
		if str(target.get(slot, "")) == item_name:
			target[slot] = ""
			removed = true
			break
	if not removed:
		var eq_cards = target.get("equipment_cards", []) as Array
		for i in range(eq_cards.size()):
			var eq = eq_cards[i]
			if str(eq.get("name", "")) == item_name or str(eq.get("id", "")) == str(opt.get("token", "")).replace("EQUIPMENT:", ""):
				eq_cards.remove_at(i)
				target["equipment_cards"] = eq_cards
				break
	if target.has("avatar_node") and is_instance_valid(target["avatar_node"]):
		target["avatar_node"].update_equipments(
			target.get("equipped_weapon", ""),
			target.get("equipped_armor", ""),
			target.get("equipped_def_horse", ""),
			target.get("equipped_off_horse", ""),
			target.get("equipped_treasure", "")
		)

	var my_g = generals_data[my_seat]
	_animate_showcase_card("Chuyên Chế", "%s hủy [%s] của %s!" % [my_g.get("name", "Trần Thủ Độ"), item_name, target.get("name", "mục tiêu")], opt.get("card", {}))
	_add_log("⚔️ [CHUYÊN CHẾ] %s bỏ 1 lá hủy [%s] của %s! Mục tiêu phải ra Trảm hoặc mất 1 Máu." % [my_g.get("name", "Trần Thủ Độ"), item_name, target.get("name", "mục tiêu")])
	_show_hero_skill(my_seat, "Chuyên Chế")

	if target.get("isAI", false):
		var slash_idx = -1
		var hand_cards = target.get("hand_cards", []) as Array
		for idx in range(hand_cards.size()):
			var c = hand_cards[idx]
			if "Trảm" in str(c.get("name", "")):
				slash_idx = idx
				break
		if slash_idx < 0 and (target.get("hero_id", -1) == 47 or _hero_has_skill(target, "tien_thoai")):
			for idx in range(hand_cards.size()):
				var c = hand_cards[idx]
				if "Đỡ" in str(c.get("name", "")):
					slash_idx = idx
					break
		if slash_idx >= 0:
			var sc = hand_cards[slash_idx]
			hand_cards.remove_at(slash_idx)
			target["hand_cards"] = hand_cards
			target["hand_count"] = max(0, int(target.get("hand_count", 1)) - 1)
			if target.has("avatar_node") and is_instance_valid(target["avatar_node"]):
				target["avatar_node"].update_hand_count(target["hand_count"])
			_animate_showcase_card("Trảm", "%s ra [%s] để hóa giải Chuyên Chế!" % [target.get("name", "Mục tiêu"), sc.get("name", "Trảm")], sc)
			_add_log("⚔️ %s ra 1 lá [%s] để hóa giải [Chuyên Chế]!" % [target.get("name", "Mục tiêu"), sc.get("name", "Trảm")])
			AudioManager.play_slash()
		else:
			_add_log("🩸 %s không có Trảm, nhận 1 sát thương từ [Chuyên Chế]!" % target.get("name", "Mục tiêu"))
			_apply_damage_to_general(target_seat, 1, my_seat, "NORMAL")

func _execute_local_doi_do(chosen_seats: Array) -> void:
	var g = generals_data.get(my_seat, {})
	if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
		g["avatar_node"].show_skill_banner("DỜI ĐÔ", 2.0, true)

	# Bỏ toàn bộ bài trên tay
	var discarded_count = hand_container.get_child_count()
	for child in hand_container.get_children():
		child.queue_free()
	# Rút lại số lượng tương đương + 1
	for k in range(discarded_count + 1):
		_add_card_to_player_hand(_draw_card_from_pile())
	g["hand_count"] = hand_container.get_child_count()
	if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
		g["avatar_node"].update_hand_count(g["hand_count"])

	# Cho những người được chọn rút 1 lá
	for s in chosen_seats:
		var s_num = int(s)
		if generals_data.has(s_num) and generals_data[s_num].get("is_alive", false):
			var card_drawn = _draw_card_from_pile()
			if s_num == my_seat:
				_add_card_to_player_hand(card_drawn)
			else:
				generals_data[s_num]["hand_cards"].append(card_drawn)
				generals_data[s_num]["hand_count"] = generals_data[s_num]["hand_cards"].size()
				if generals_data[s_num].has("avatar_node") and is_instance_valid(generals_data[s_num]["avatar_node"]):
					generals_data[s_num]["avatar_node"].update_hand_count(generals_data[s_num]["hand_count"])

	if chosen_seats.is_empty():
		_add_log("🏯 %s kích hoạt [Dời Đô], bỏ %d lá rút %d lá (từ chối cho bài người khác)." % [g["name"], discarded_count, discarded_count + 1])
	else:
		var names_list: Array = []
		for s in chosen_seats:
			if generals_data.has(int(s)):
				names_list.append(generals_data[int(s)]["name"])
		_add_log("🏯 %s kích hoạt [Dời Đô], bỏ %d lá rút %d lá, và cho %s mỗi người rút 1 lá." % [g["name"], discarded_count, discarded_count + 1, ", ".join(names_list)])
	_update_action_btn()

# ==========================================================
# 📜 MƯU ĐỊNH - ĐÀO CAM MỘC MODAL
# ==========================================================
func _ensure_muu_dinh_modal() -> void:
	if muu_dinh_modal != null and is_instance_valid(muu_dinh_modal):
		return

	muu_dinh_modal = Control.new()
	muu_dinh_modal.name = "MuuDinhModal"
	muu_dinh_modal.set_anchors_preset(Control.PRESET_FULL_RECT)
	muu_dinh_modal.mouse_filter = Control.MOUSE_FILTER_STOP
	muu_dinh_modal.z_index = 250
	add_child(muu_dinh_modal)

	var dim = ColorRect.new()
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0, 0, 0, 0.75)
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	muu_dinh_modal.add_child(dim)

	var center = CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.add_child(center)

	var panel = PanelContainer.new()
	panel.custom_minimum_size = Vector2(860, 520)
	var style = StyleBoxFlat.new()
	style.bg_color = Color(0.08, 0.12, 0.20, 0.98)
	style.border_width_left = 3
	style.border_width_top = 3
	style.border_width_right = 3
	style.border_width_bottom = 3
	style.border_color = Color(0.92, 0.75, 0.28, 1.0)
	style.corner_radius_top_left = 16
	style.corner_radius_top_right = 16
	style.corner_radius_bottom_left = 16
	style.corner_radius_bottom_right = 16
	style.shadow_color = Color(0, 0, 0, 0.6)
	style.shadow_size = 12
	style.shadow_offset = Vector2(0, 6)
	panel.add_theme_stylebox_override("panel", style)
	center.add_child(panel)

	var margin = MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 18)
	margin.add_theme_constant_override("margin_bottom", 18)
	panel.add_child(margin)

	var vbox = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	margin.add_child(vbox)

	var title_lbl = Label.new()
	title_lbl.text = "📜 MƯU ĐỊNH - ĐÀO CAM MỘC"
	title_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title_lbl.add_theme_font_size_override("font_size", 20)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0))
	vbox.add_child(title_lbl)

	var desc_lbl = Label.new()
	desc_lbl.text = "Xem 2 lá trên cùng xấp rút: Chọn 1 lá để trao cho 1 người chơi, lá còn lại sẽ đặt về đầu xấp rút."
	desc_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc_lbl.add_theme_font_size_override("font_size", 12)
	desc_lbl.add_theme_color_override("font_color", Color(0.85, 0.9, 0.98, 1.0))
	vbox.add_child(desc_lbl)

	var step1_lbl = Label.new()
	step1_lbl.text = "Bước 1: Chọn 1 trong 2 lá để TRAO ĐI (lá còn lại sẽ trả về đầu xấp bài)"
	step1_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	step1_lbl.add_theme_font_size_override("font_size", 13)
	step1_lbl.add_theme_color_override("font_color", Color(0.4, 0.9, 1.0, 1.0))
	vbox.add_child(step1_lbl)

	muu_dinh_cards_container = HBoxContainer.new()
	muu_dinh_cards_container.alignment = BoxContainer.ALIGNMENT_CENTER
	muu_dinh_cards_container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	muu_dinh_cards_container.add_theme_constant_override("separation", 24)
	vbox.add_child(muu_dinh_cards_container)

	var step2_lbl = Label.new()
	step2_lbl.text = "Bước 2: Chọn 1 người chơi để NHẬN LÁ BÀI ĐÃ CHỌN"
	step2_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	step2_lbl.add_theme_font_size_override("font_size", 13)
	step2_lbl.add_theme_color_override("font_color", Color(0.4, 0.9, 1.0, 1.0))
	vbox.add_child(step2_lbl)

	var scroll = ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(800, 110)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vbox.add_child(scroll)

	muu_dinh_targets_container = HBoxContainer.new()
	muu_dinh_targets_container.alignment = BoxContainer.ALIGNMENT_CENTER
	muu_dinh_targets_container.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	muu_dinh_targets_container.add_theme_constant_override("separation", 12)
	scroll.add_child(muu_dinh_targets_container)

	muu_dinh_status_lbl = Label.new()
	muu_dinh_status_lbl.text = "👉 Hãy chọn 1 lá bài và 1 người chơi nhận bài."
	muu_dinh_status_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	muu_dinh_status_lbl.add_theme_font_size_override("font_size", 13)
	muu_dinh_status_lbl.add_theme_color_override("font_color", Color(1.0, 0.92, 0.55, 1.0))
	vbox.add_child(muu_dinh_status_lbl)

	var btn_hbox = HBoxContainer.new()
	btn_hbox.alignment = BoxContainer.ALIGNMENT_CENTER
	btn_hbox.add_theme_constant_override("separation", 16)
	vbox.add_child(btn_hbox)

	muu_dinh_confirm_btn = Button.new()
	muu_dinh_confirm_btn.text = "✅ XÁC NHẬN MƯU ĐỊNH"
	muu_dinh_confirm_btn.custom_minimum_size = Vector2(220, 36)
	muu_dinh_confirm_btn.disabled = true
	muu_dinh_confirm_btn.pressed.connect(_on_muu_dinh_confirmed)
	btn_hbox.add_child(muu_dinh_confirm_btn)

	muu_dinh_cancel_btn = Button.new()
	muu_dinh_cancel_btn.text = "❌ ĐÓNG"
	muu_dinh_cancel_btn.custom_minimum_size = Vector2(120, 36)
	muu_dinh_cancel_btn.pressed.connect(_on_muu_dinh_cancelled)
	btn_hbox.add_child(muu_dinh_cancel_btn)

	muu_dinh_modal.visible = false

func _show_muu_dinh_modal(cards: Array, empty_status: String = "ĐANG CHỜ DỮ LIỆU 2 LÁ BÀI...") -> void:
	_ensure_muu_dinh_modal()
	var same_cards = muu_dinh_peeked_cards.size() == cards.size()
	if same_cards:
		for i in range(cards.size()):
			if not (cards[i] is Dictionary) or not (muu_dinh_peeked_cards[i] is Dictionary) or str(cards[i].get("id", "")) != str(muu_dinh_peeked_cards[i].get("id", "")):
				same_cards = false
				break
	if muu_dinh_modal.visible and same_cards:
		if cards.is_empty():
			muu_dinh_status_lbl.text = empty_status
		return
	muu_dinh_peeked_cards = cards.duplicate()
	selected_muu_dinh_card_idx = 0 if not cards.is_empty() else -1
	selected_muu_dinh_target_seat = -1
	if cards.is_empty():
		muu_dinh_status_lbl.text = empty_status
		muu_dinh_status_lbl.add_theme_font_size_override("font_size", 22)
		muu_dinh_targets_container.get_parent().visible = false
		muu_dinh_confirm_btn.visible = false
		muu_dinh_cancel_btn.visible = false
	else:
		muu_dinh_status_lbl.add_theme_font_size_override("font_size", 13)
		muu_dinh_targets_container.get_parent().visible = true
		muu_dinh_confirm_btn.visible = true
		muu_dinh_cancel_btn.visible = not is_network_mode

	for child in muu_dinh_cards_container.get_children():
		child.queue_free()

	for child in muu_dinh_targets_container.get_children():
		child.queue_free()

	for i in range(cards.size()):
		var c = cards[i]
		if not (c is Dictionary):
			continue
		var muu_card_id = str(c.get("id", "c_%d" % i))
		var c_name = str(c.get("name", "Bài"))
		var c_rank = int(c.get("rank", 0))
		var c_suit = str(c.get("suit", "SPADE"))
		var c_cat = int(c.get("category", 1))
		var c_desc = str(c.get("desc", ""))
		var c_sub = int(c.get("subType", 0))

		if CardDatabase and (c_desc.is_empty() or c_sub == 0):
			var db_info = CardDatabase.get_card_info(muu_card_id)
			if not db_info.is_empty():
				if c_sub == 0 and db_info.has("subType"):
					c_sub = int(db_info["subType"])
				if c_desc.is_empty() and db_info.has("desc"):
					c_desc = str(db_info["desc"])

		var card_wrapper = PanelContainer.new()
		card_wrapper.custom_minimum_size = Vector2(170, 200)
		var wrap_style = StyleBoxFlat.new()
		wrap_style.bg_color = Color(0.1, 0.14, 0.22, 0.95)
		wrap_style.border_width_left = 2
		wrap_style.border_width_top = 2
		wrap_style.border_width_right = 2
		wrap_style.border_width_bottom = 2
		wrap_style.border_color = Color(0.83, 0.68, 0.22, 0.8)
		wrap_style.corner_radius_top_left = 8
		wrap_style.corner_radius_top_right = 8
		wrap_style.corner_radius_bottom_right = 8
		wrap_style.corner_radius_bottom_left = 8
		card_wrapper.add_theme_stylebox_override("panel", wrap_style)

		var card_vbox = VBoxContainer.new()
		card_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		card_vbox.add_theme_constant_override("separation", 6)
		card_wrapper.add_child(card_vbox)

		var card_ui = CardUIScene.instantiate()
		card_ui.custom_minimum_size = Vector2(120, 160)
		card_vbox.add_child(card_ui)
		card_ui.setup_card_data(muu_card_id, c_name, c_rank, c_suit, c_cat, c_desc, c_sub)

		var action_btn = Button.new()
		action_btn.text = "☐ CHỌN TRAO ĐI"
		action_btn.custom_minimum_size = Vector2(150, 26)
		action_btn.add_theme_font_size_override("font_size", 11)
		card_vbox.add_child(action_btn)

		var idx = i
		card_ui.card_clicked.connect(func(_node): _select_muu_dinh_card(idx))
		action_btn.pressed.connect(func(): _select_muu_dinh_card(idx))

		muu_dinh_cards_container.add_child(card_wrapper)

	var my_team_is_dragon = generals_data.get(my_seat, {}).get("isDragon", false) if generals_data.has(my_seat) else false
	for s in range(1, battle_seat_count + 1):
		if not generals_data.has(s) or not generals_data[s].get("is_alive", false):
			continue
		var g = generals_data[s]
		var item_box = PanelContainer.new()
		item_box.custom_minimum_size = Vector2(150, 95)
		var style = StyleBoxFlat.new()
		style.bg_color = Color(0.1, 0.14, 0.22, 0.95)
		style.border_width_left = 2
		style.border_width_top = 2
		style.border_width_right = 2
		style.border_width_bottom = 2
		style.border_color = Color(0.83, 0.68, 0.22, 0.8)
		style.corner_radius_top_left = 8
		style.corner_radius_top_right = 8
		style.corner_radius_bottom_right = 8
		style.corner_radius_bottom_left = 8
		item_box.add_theme_stylebox_override("panel", style)

		var margin = MarginContainer.new()
		margin.add_theme_constant_override("margin_left", 6)
		margin.add_theme_constant_override("margin_top", 4)
		margin.add_theme_constant_override("margin_right", 6)
		margin.add_theme_constant_override("margin_bottom", 4)
		item_box.add_child(margin)

		var vbox = VBoxContainer.new()
		vbox.add_theme_constant_override("separation", 2)
		margin.add_child(vbox)

		var is_ally = g.get("isDragon", false) == my_team_is_dragon
		var role_tag = "(Bạn)" if s == my_seat else ("(Đồng Đội)" if is_ally else "(Đối Thủ)")
		var name_lbl = Label.new()
		name_lbl.text = "[%d] %s" % [s, g.get("name", "Ghế %d" % s)]
		name_lbl.add_theme_font_size_override("font_size", 12)
		name_lbl.add_theme_color_override("font_color", Color(1.0, 0.9, 0.5, 1.0))
		name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(name_lbl)

		var role_lbl = Label.new()
		role_lbl.text = role_tag
		role_lbl.add_theme_font_size_override("font_size", 10)
		role_lbl.add_theme_color_override("font_color", Color(0.4, 0.8, 1.0, 1.0) if (s == my_seat or is_ally) else Color(1.0, 0.5, 0.5, 1.0))
		role_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(role_lbl)

		var hp_lbl = Label.new()
		hp_lbl.text = "❤️ %d/%d Máu" % [int(g.get("hp", 0)), int(g.get("max_hp", 4))]
		hp_lbl.add_theme_font_size_override("font_size", 10)
		hp_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		vbox.add_child(hp_lbl)

		var pick_btn = Button.new()
		pick_btn.text = "☐ CHỌN"
		pick_btn.custom_minimum_size = Vector2(0, 24)
		pick_btn.add_theme_font_size_override("font_size", 11)
		vbox.add_child(pick_btn)

		var s_target = s
		pick_btn.pressed.connect(func(): _select_muu_dinh_target(s_target))
		muu_dinh_targets_container.add_child(item_box)

	if not cards.is_empty():
		muu_dinh_cancel_btn.visible = not is_network_mode
	_update_muu_dinh_ui()
	muu_dinh_modal.visible = true

func _select_muu_dinh_card(idx: int) -> void:
	selected_muu_dinh_card_idx = idx
	AudioManager.play_card_select()
	_update_muu_dinh_ui()

func _select_muu_dinh_target(s: int) -> void:
	selected_muu_dinh_target_seat = s
	AudioManager.play_card_select()
	_update_muu_dinh_ui()

func _update_muu_dinh_ui() -> void:
	for i in range(muu_dinh_cards_container.get_child_count()):
		var wrapper = muu_dinh_cards_container.get_child(i) as PanelContainer
		if not wrapper:
			continue
		var vbox = wrapper.get_child(0) as VBoxContainer
		var card_ui = vbox.get_child(0)
		var btn = vbox.get_child(1) as Button
		var is_selected = (i == selected_muu_dinh_card_idx)
		var style = wrapper.get_theme_stylebox("panel") as StyleBoxFlat
		if card_ui.has_method("set_selected"):
			card_ui.set_selected(is_selected)
		if is_selected:
			style.bg_color = Color(0.18, 0.35, 0.22, 0.98)
			style.border_color = Color(0.3, 1.0, 0.4, 1.0)
			btn.text = "🎁 SẼ TRAO ĐI"
			btn.modulate = Color(0.4, 1.0, 0.5)
		else:
			style.bg_color = Color(0.12, 0.18, 0.28, 0.95)
			style.border_color = Color(0.4, 0.7, 1.0, 0.8)
			btn.text = "📚 ĐẶT VỀ ĐẦU XẤP"
			btn.modulate = Color(0.7, 0.85, 1.0)

	var target_child_idx = 0
	for s in range(1, battle_seat_count + 1):
		if not generals_data.has(s) or not generals_data[s].get("is_alive", false):
			continue
		if target_child_idx < muu_dinh_targets_container.get_child_count():
			var item_box = muu_dinh_targets_container.get_child(target_child_idx) as PanelContainer
			var vbox = item_box.get_child(0).get_child(0) as VBoxContainer
			var pick_btn = vbox.get_child(3) as Button
			var is_sel = (s == selected_muu_dinh_target_seat)
			var style = item_box.get_theme_stylebox("panel") as StyleBoxFlat
			if is_sel:
				style.bg_color = Color(0.18, 0.35, 0.22, 0.98)
				style.border_color = Color(1.0, 0.9, 0.35, 1.0)
				pick_btn.text = "☑ ĐÃ CHỌN"
				pick_btn.modulate = Color(1.0, 0.95, 0.4)
			else:
				style.bg_color = Color(0.1, 0.14, 0.22, 0.95)
				style.border_color = Color(0.83, 0.68, 0.22, 0.8)
				pick_btn.text = "☐ CHỌN"
				pick_btn.modulate = Color(1, 1, 1)
		target_child_idx += 1

	var ready = selected_muu_dinh_card_idx >= 0 and selected_muu_dinh_card_idx < muu_dinh_peeked_cards.size() and selected_muu_dinh_target_seat > 0
	muu_dinh_confirm_btn.disabled = not ready

	if not ready:
		if selected_muu_dinh_target_seat <= 0 and selected_muu_dinh_card_idx >= 0:
			var card_name = muu_dinh_peeked_cards[selected_muu_dinh_card_idx].get("name", "Bài")
			muu_dinh_status_lbl.text = "👉 Đã chọn trao lá [%s]. Hãy chọn 1 người nhận ở Bước 2." % card_name
		else:
			muu_dinh_status_lbl.text = "👉 Hãy chọn 1 lá bài và 1 người chơi nhận bài."
	else:
		var chosen_card = muu_dinh_peeked_cards[selected_muu_dinh_card_idx]
		var remaining_card = muu_dinh_peeked_cards[1 - selected_muu_dinh_card_idx] if muu_dinh_peeked_cards.size() > 1 else {}
		var t_name = generals_data.get(selected_muu_dinh_target_seat, {}).get("name", "Ghế %d" % selected_muu_dinh_target_seat)
		muu_dinh_status_lbl.text = "👉 Trao [%s] cho %s. Lá [%s] sẽ đặt lại lên đầu xấp bài." % [
			chosen_card.get("name", "Bài"),
		t_name,
			remaining_card.get("name", "Bài") if not remaining_card.is_empty() else "không còn"
		]

func _on_muu_dinh_confirmed() -> void:
	if selected_muu_dinh_card_idx < 0 or selected_muu_dinh_card_idx >= muu_dinh_peeked_cards.size() or selected_muu_dinh_target_seat <= 0:
		return
	var chosen_card = muu_dinh_peeked_cards[selected_muu_dinh_card_idx]
	var remaining_card = muu_dinh_peeked_cards[1 - selected_muu_dinh_card_idx] if muu_dinh_peeked_cards.size() > 1 else {}
	var target_seat = selected_muu_dinh_target_seat
	_close_muu_dinh_modal()

	muu_dinh_used_this_turn = true

	if is_network_mode and NetworkClient and NetworkClient.is_connected_to_server:
		var card_id = str(chosen_card.get("id", ""))
		NetworkClient.send_respond_action(true, card_id, "", [], target_seat)
	else:
		_execute_local_muu_dinh_confirm(chosen_card, remaining_card, target_seat)
	_refresh_local_skill_buttons(my_seat)

func _on_muu_dinh_cancelled() -> void:
	if not is_network_mode and not muu_dinh_peeked_cards.is_empty():
		for k in range(muu_dinh_peeked_cards.size() - 1, -1, -1):
			card_deck_pile.push_back(muu_dinh_peeked_cards[k])
			deck_count += 1
		_update_deck_hud()
	_close_muu_dinh_modal()

func _close_muu_dinh_modal() -> void:
	if muu_dinh_modal and is_instance_valid(muu_dinh_modal):
		muu_dinh_modal.visible = false
	muu_dinh_peeked_cards.clear()
	selected_muu_dinh_card_idx = -1
	selected_muu_dinh_target_seat = -1

func _execute_local_muu_dinh_start() -> void:
	if card_deck_pile.size() < 2:
		_init_deck()
	var card_a = _draw_card_from_pile()
	var card_b = _draw_card_from_pile()
	_show_muu_dinh_modal([card_a, card_b])

func _execute_local_muu_dinh_confirm(chosen_card: Dictionary, remaining_card: Dictionary, target_seat: int) -> void:
	var g = generals_data.get(my_seat, {})
	if g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
		g["avatar_node"].show_skill_banner("MƯU ĐỊNH", 2.0, true)

	if not remaining_card.is_empty():
		card_deck_pile.push_back(remaining_card)
		deck_count += 1
		_update_deck_hud()

	if target_seat == my_seat:
		_add_card_to_player_hand(chosen_card)
	elif generals_data.has(target_seat) and generals_data[target_seat].get("is_alive", false):
		generals_data[target_seat]["hand_cards"].append(chosen_card)
		generals_data[target_seat]["hand_count"] = generals_data[target_seat]["hand_cards"].size()
		if generals_data[target_seat].has("avatar_node") and is_instance_valid(generals_data[target_seat]["avatar_node"]):
			generals_data[target_seat]["avatar_node"].update_hand_count(generals_data[target_seat]["hand_count"])

	var target_name = generals_data.get(target_seat, {}).get("name", "Ghế %d" % target_seat)
	_play_smart_card_rays("Mưu Định", my_seat, [target_seat])
	_animate_showcase_card("Mưu Định", "Trao [%s] cho %s, đặt [%s] về đầu xấp bài." % [
		chosen_card.get("name", "Bài"),
		target_name,
		remaining_card.get("name", "Bài") if not remaining_card.is_empty() else "không còn"
	])
	_add_log("📜 %s kích hoạt [Mưu Định], trao [%s] cho %s và đặt lá còn lại về đầu xấp bài." % [g["name"], chosen_card.get("name", "Bài"), target_name])
	_update_action_btn()

func _count_hand_slashes() -> int:
	var count = 0
	if is_instance_valid(hand_container):
		for child in hand_container.get_children():
			var info = _get_card_info_from_ui(child)
			var c_name = str(info.get("name", ""))
			var c_sub = int(info.get("sub", -1))
			if "Trảm" in c_name or c_sub in [0, 1, 2]:
				count += 1
	return count

func _get_max_slashes_allowed(g: Dictionary) -> int:
	if _has_no_than(g) or int(g.get("suc_soi_turns_remaining", 0)) > 0:
		return 999
	if _hero_has_skill(g, "tien_phong") and int(g.get("turns_taken", 0)) <= 1:
		return 999
	var extra = int(g.get("extra_slash_limit", 0))
	if bool(g.get("than_chinh_slash_bonus", false)):
		extra = max(extra, 1)
	return 1 + extra

func _trigger_local_than_chinh_if_applicable(attacker_seat: int) -> void:
	if is_network_mode or attacker_seat <= 0 or not generals_data.has(attacker_seat):
		return
	var atk = generals_data[attacker_seat]
	if _hero_has_skill(atk, "than_chinh_ly_phat_ma") and not bool(atk.get("than_chinh_bonus_used", false)):
		atk["than_chinh_bonus_used"] = true
		atk["extra_slash_limit"] = int(atk.get("extra_slash_limit", 0)) + 1
		atk["than_chinh_slash_bonus"] = true
		_animate_showcase_card("Thân Chinh", "%s gây sát thương thành công, được đánh thêm 1 lá Trảm lượt này!" % atk["name"])
		_add_log("🗡️ [THÂN CHINH] %s dùng Trảm gây sát thương thành công, được đánh thêm 1 lá Trảm lượt này!" % atk["name"])
		_show_hero_skill(attacker_seat, "Thân Chinh")
		if attacker_seat == my_seat:
			_update_action_btn()

func _execute_local_trac_lac(card_id: String, card_ui_node: Control, card_info: Dictionary) -> void:
	var g = generals_data.get(my_seat, {})
	if card_ui_node != null and is_instance_valid(card_ui_node):
		_discard_player_card(card_ui_node)
		match_cards_used += 1
	is_wine_buff_active = true
	wine_used_this_turn = true
	g["is_wine_buff_active"] = true
	g["wine_used_this_turn"] = true
	_animate_showcase_card("Trác Lạc", "Uống lá Đen [%s] như Hủ Rượu: Đòn Trảm kế tiếp được +1 Sát thương!" % card_info.get("name", "Bài"), card_info)
	_add_log("🍶 [TRÁC LẠC] %s dùng lá Đen [%s] như Hủ Rượu: Đòn Trảm kế tiếp được +1 Sát thương!" % [g["name"], card_info.get("name", "Bài")])
	_show_hero_skill(my_seat, "Trác Lạc")
	_update_action_btn()

# ==========================================================
# 🛡️ PHÒNG DUYỆN - KIỀU THUẬN (4 MÀU: ĐỎ / TRẮNG / VÀNG / ĐEN)
# ==========================================================
var phong_duyen_card_entries: Array[Dictionary] = []

func _phong_duyen_color_meta(suit: String) -> Dictionary:
	match _get_card_color(suit):
		"RED": return {"key": "RED", "label": "Đỏ", "badge": "🔴 Đỏ", "color": Color(1.0, 0.42, 0.42, 1.0)}
		"WHITE": return {"key": "WHITE", "label": "Trắng", "badge": "⚪ Trắng", "color": Color(0.92, 0.94, 0.98, 1.0)}
		"YELLOW": return {"key": "YELLOW", "label": "Vàng", "badge": "🟡 Vàng", "color": Color(1.0, 0.85, 0.28, 1.0)}
		"BLACK": return {"key": "BLACK", "label": "Đen", "badge": "⚫ Đen", "color": Color(0.72, 0.78, 0.88, 1.0)}
	var fallback := suit.strip_edges()
	return {"key": "SUIT:" + fallback.to_lower(), "label": fallback, "badge": fallback, "color": Color(0.85, 0.85, 0.85, 1.0)}

func _ensure_phong_duyen_modal() -> void:
	if phong_duyen_modal != null and is_instance_valid(phong_duyen_modal):
		return
	phong_duyen_modal = Control.new()
	phong_duyen_modal.name = "PhongDuyenModal"
	phong_duyen_modal.set_anchors_preset(Control.PRESET_FULL_RECT)
	phong_duyen_modal.mouse_filter = Control.MOUSE_FILTER_STOP
	phong_duyen_modal.z_as_relative = false
	phong_duyen_modal.z_index = 320
	add_child(phong_duyen_modal)

	var dim := ColorRect.new()
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.color = Color(0.02, 0.03, 0.06, 0.65)
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	phong_duyen_modal.add_child(dim)

	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	center.offset_bottom = -42
	dim.add_child(center)

	phong_duyen_panel = PanelContainer.new()
	var pick_box := get_node_or_null("CardPickModal/Dim/Box")
	if pick_box != null and pick_box.has_theme_stylebox("panel"):
		phong_duyen_panel.add_theme_stylebox_override("panel", pick_box.get_theme_stylebox("panel"))
	else:
		var fallback_style := StyleBoxFlat.new()
		fallback_style.bg_color = Color(0.08, 0.12, 0.20, 0.98)
		fallback_style.border_color = Color(0.92, 0.75, 0.28, 1.0)
		fallback_style.set_border_width_all(3)
		fallback_style.set_corner_radius_all(14)
		phong_duyen_panel.add_theme_stylebox_override("panel", fallback_style)
	center.add_child(phong_duyen_panel)

	var margin := MarginContainer.new()
	margin.add_theme_constant_override("margin_left", 20)
	margin.add_theme_constant_override("margin_right", 20)
	margin.add_theme_constant_override("margin_top", 12)
	margin.add_theme_constant_override("margin_bottom", 14)
	phong_duyen_panel.add_child(margin)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 8)
	margin.add_child(vbox)

	var header := HBoxContainer.new()
	header.add_theme_constant_override("separation", 10)
	vbox.add_child(header)

	var title_lbl := Label.new()
	title_lbl.text = "🛡️ PHÒNG DUYỆN - CHỌN CÁC LÁ KHÁC MÀU"
	title_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_lbl.add_theme_font_size_override("font_size", 18)
	title_lbl.add_theme_color_override("font_color", Color(1.0, 0.88, 0.35, 1.0))
	header.add_child(title_lbl)

	phong_duyen_timer_lbl = Label.new()
	phong_duyen_timer_lbl.add_theme_font_size_override("font_size", 14)
	phong_duyen_timer_lbl.add_theme_color_override("font_color", Color(0.95, 0.85, 0.55, 1.0))
	header.add_child(phong_duyen_timer_lbl)

	phong_duyen_confirm_btn = Button.new()
	phong_duyen_confirm_btn.custom_minimum_size = Vector2(180, 36)
	phong_duyen_confirm_btn.pressed.connect(_on_phong_duyen_confirmed)
	header.add_child(phong_duyen_confirm_btn)

	phong_duyen_skip_btn = Button.new()
	phong_duyen_skip_btn.text = "❌ BỎ QUA"
	phong_duyen_skip_btn.custom_minimum_size = Vector2(110, 36)
	phong_duyen_skip_btn.pressed.connect(_on_phong_duyen_skipped)
	header.add_child(phong_duyen_skip_btn)

	phong_duyen_status_lbl = Label.new()
	phong_duyen_status_lbl.add_theme_font_size_override("font_size", 13)
	phong_duyen_status_lbl.add_theme_color_override("font_color", Color(0.86, 0.92, 1.0, 1.0))
	vbox.add_child(phong_duyen_status_lbl)

	phong_duyen_color_summary_lbl = Label.new()
	phong_duyen_color_summary_lbl.add_theme_font_size_override("font_size", 13)
	phong_duyen_color_summary_lbl.add_theme_color_override("font_color", Color(1.0, 0.93, 0.62, 1.0))
	vbox.add_child(phong_duyen_color_summary_lbl)

	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(0, 232)
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vbox.add_child(scroll)

	phong_duyen_cards_box = HBoxContainer.new()
	phong_duyen_cards_box.alignment = BoxContainer.ALIGNMENT_CENTER
	phong_duyen_cards_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	phong_duyen_cards_box.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	phong_duyen_cards_box.add_theme_constant_override("separation", 12)
	scroll.add_child(phong_duyen_cards_box)

	phong_duyen_modal.visible = false

func _show_phong_duyen_modal(cards: Array, can_choose: bool, local_mode: bool, waiting_seat: int = 0) -> void:
	_ensure_phong_duyen_modal()
	phong_duyen_is_local = local_mode
	phong_duyen_can_choose = can_choose
	var id_parts: Array[String] = []
	for c in cards:
		if c is Dictionary:
			id_parts.append(str(c.get("id", "")))
	var sig := "%s|%d|%s" % [",".join(id_parts), waiting_seat, str(can_choose)]
	if phong_duyen_modal.visible and phong_duyen_modal_signature == sig:
		_refresh_phong_duyen_selection_ui()
		return
	phong_duyen_modal_signature = sig
	phong_duyen_peeked_cards = cards.duplicate()
	selected_phong_duyen_card_ids.clear()
	phong_duyen_card_entries.clear()
	if local_mode:
		phong_duyen_submission_pending = false

	var view_w := get_viewport_rect().size.x if get_viewport() else 1280.0
	phong_duyen_panel.custom_minimum_size.x = clampf(72.0 + cards.size() * 142.0, 360.0, maxf(400.0, view_w * 0.94))

	for child in phong_duyen_cards_box.get_children():
		phong_duyen_cards_box.remove_child(child)
		child.queue_free()

	for i in range(cards.size()):
		var c = cards[i]
		if not (c is Dictionary):
			continue
		var cid := str(c.get("id", "pd_%d" % i))
		var c_name := str(c.get("name", "Bài"))
		var c_rank := int(c.get("rank", 0))
		var c_suit := str(c.get("suit", ""))
		var c_cat := int(c.get("category", c.get("cat", 0)))
		var c_desc := str(c.get("desc", ""))
		var c_sub := int(c.get("subType", -1))
		var color_meta := _phong_duyen_color_meta(c_suit)

		var wrapper := PanelContainer.new()
		wrapper.custom_minimum_size = Vector2(128, 218)
		var wrap_style := StyleBoxFlat.new()
		wrap_style.bg_color = Color(0.10, 0.14, 0.22, 0.95)
		wrap_style.border_color = Color(0.45, 0.56, 0.72, 0.85)
		wrap_style.set_border_width_all(2)
		wrap_style.set_corner_radius_all(8)
		wrapper.add_theme_stylebox_override("panel", wrap_style)

		var card_vbox := VBoxContainer.new()
		card_vbox.alignment = BoxContainer.ALIGNMENT_CENTER
		card_vbox.add_theme_constant_override("separation", 4)
		wrapper.add_child(card_vbox)

		var color_lbl := Label.new()
		color_lbl.text = str(color_meta["badge"])
		color_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		color_lbl.add_theme_font_size_override("font_size", 12)
		color_lbl.add_theme_color_override("font_color", color_meta["color"])
		card_vbox.add_child(color_lbl)

		var card_ui = CardUIScene.instantiate()
		card_ui.lift_on_interaction = false
		card_vbox.add_child(card_ui)
		card_ui.setup_card_data(cid, c_name, c_rank, c_suit, c_cat, c_desc, c_sub)

		var pick_btn := Button.new()
		pick_btn.custom_minimum_size = Vector2(114, 26)
		pick_btn.add_theme_font_size_override("font_size", 11)
		pick_btn.visible = can_choose
		card_vbox.add_child(pick_btn)

		if can_choose:
			var ck := str(color_meta["key"])
			card_ui.card_clicked.connect(func(_node): _on_phong_duyen_card_toggled(cid, ck))
			pick_btn.pressed.connect(func(): _on_phong_duyen_card_toggled(cid, ck))
		else:
			var click_button = card_ui.get_node_or_null("ClickButton")
			if click_button:
				click_button.disabled = true

		phong_duyen_cards_box.add_child(wrapper)
		phong_duyen_card_entries.append({
			"panel": wrapper,
			"card_ui": card_ui,
			"btn": pick_btn,
			"card_id": cid,
			"color_key": str(color_meta["key"]),
			"color_label": str(color_meta["label"])
		})

	phong_duyen_timer_lbl.visible = not local_mode
	phong_duyen_confirm_btn.visible = can_choose
	phong_duyen_skip_btn.visible = can_choose
	if can_choose:
		phong_duyen_status_lbl.text = "Lật xem %d lá trên cùng. Chọn tối đa 1 lá mỗi màu (4 màu: Đỏ, Trắng, Vàng, Đen); lá còn lại vào xấp bài bỏ." % cards.size()
	else:
		var actor_name := str(generals_data.get(waiting_seat, {}).get("name", "Ghế %d" % waiting_seat))
		phong_duyen_status_lbl.text = "%s đang chọn các lá khác màu nhau từ %d lá đã lật..." % [actor_name, cards.size()]
	_refresh_phong_duyen_selection_ui()
	phong_duyen_modal.visible = true

func _on_phong_duyen_card_toggled(cid: String, color_key: String) -> void:
	if not phong_duyen_modal or not phong_duyen_modal.visible or not phong_duyen_can_choose or phong_duyen_submission_pending:
		return
	if cid in selected_phong_duyen_card_ids:
		selected_phong_duyen_card_ids.erase(cid)
	else:
		# Selecting another card of the same color replaces the previous pick for that color.
		for entry in phong_duyen_card_entries:
			var existing_id := str(entry["card_id"])
			if existing_id in selected_phong_duyen_card_ids and str(entry["color_key"]) == color_key:
				selected_phong_duyen_card_ids.erase(existing_id)
		selected_phong_duyen_card_ids.append(cid)
	AudioManager.play_card_select()
	_refresh_phong_duyen_selection_ui()

func _refresh_phong_duyen_selection_ui() -> void:
	var selected_colors := {}
	for entry in phong_duyen_card_entries:
		if str(entry["card_id"]) in selected_phong_duyen_card_ids:
			selected_colors[str(entry["color_key"])] = str(entry["card_id"])

	for entry in phong_duyen_card_entries:
		var cid := str(entry["card_id"])
		var ck := str(entry["color_key"])
		var is_sel := cid in selected_phong_duyen_card_ids
		var color_taken := selected_colors.has(ck) and not is_sel
		var wrapper := entry["panel"] as PanelContainer
		var card_ui = entry["card_ui"]
		var btn := entry["btn"] as Button
		if card_ui and card_ui.has_method("set_selected"):
			card_ui.set_selected(is_sel)
		if wrapper:
			var style := wrapper.get_theme_stylebox("panel") as StyleBoxFlat
			if style:
				if is_sel:
					style.bg_color = Color(0.16, 0.34, 0.22, 0.98)
					style.border_color = Color(0.32, 1.0, 0.45, 1.0)
				elif color_taken:
					style.bg_color = Color(0.08, 0.10, 0.15, 0.85)
					style.border_color = Color(0.35, 0.38, 0.45, 0.65)
				else:
					style.bg_color = Color(0.10, 0.14, 0.22, 0.95)
					style.border_color = Color(0.55, 0.72, 0.95, 0.85)
		if btn and phong_duyen_can_choose:
			btn.disabled = phong_duyen_submission_pending
			if is_sel:
				btn.text = "☑ ĐÃ CHỌN"
			elif color_taken:
				btn.text = "🔄 ĐỔI MÀU NÀY"
			else:
				btn.text = "☐ CHỌN LẤY"

	var summary_parts: Array[String] = []
	for pair in [["RED", "🔴 Đỏ"], ["WHITE", "⚪ Trắng"], ["YELLOW", "🟡 Vàng"], ["BLACK", "⚫ Đen"]]:
		summary_parts.append("%s: %s" % [pair[1], "✓" if selected_colors.has(pair[0]) else "—"])
	if is_instance_valid(phong_duyen_color_summary_lbl):
		phong_duyen_color_summary_lbl.text = "4 màu đã chọn (%d lá): %s" % [selected_phong_duyen_card_ids.size(), "  |  ".join(summary_parts)]

	if is_instance_valid(phong_duyen_confirm_btn):
		phong_duyen_confirm_btn.disabled = phong_duyen_submission_pending or selected_phong_duyen_card_ids.is_empty()
		phong_duyen_confirm_btn.text = "✅ LẤY %d LÁ ĐÃ CHỌN" % selected_phong_duyen_card_ids.size() if not selected_phong_duyen_card_ids.is_empty() else "✅ CHỌN LÁ KHÁC MÀU"
	if is_instance_valid(phong_duyen_skip_btn):
		phong_duyen_skip_btn.disabled = phong_duyen_submission_pending

func _on_phong_duyen_confirmed() -> void:
	if not phong_duyen_modal or not phong_duyen_modal.visible or not phong_duyen_can_choose or phong_duyen_submission_pending:
		return
	if selected_phong_duyen_card_ids.is_empty():
		return
	var chosen_ids := selected_phong_duyen_card_ids.duplicate()
	if phong_duyen_is_local or not (is_network_mode and NetworkClient and NetworkClient.is_connected_to_server):
		var chosen_cards: Array = []
		var discarded_cards: Array = []
		for c in phong_duyen_peeked_cards:
			if c is Dictionary and str(c.get("id", "")) in chosen_ids:
				chosen_cards.append(c)
			else:
				discarded_cards.append(c)
		_close_phong_duyen_modal()
		phong_duyen_local_resolved.emit({"chosen": chosen_cards, "discarded": discarded_cards})
		return
	phong_duyen_submission_pending = true
	_refresh_phong_duyen_selection_ui()
	NetworkClient.send_respond_action(true, chosen_ids[0], "", chosen_ids)

func _on_phong_duyen_skipped() -> void:
	if not phong_duyen_modal or not phong_duyen_modal.visible or not phong_duyen_can_choose or phong_duyen_submission_pending:
		return
	if phong_duyen_is_local or not (is_network_mode and NetworkClient and NetworkClient.is_connected_to_server):
		var discarded_cards := phong_duyen_peeked_cards.duplicate()
		_close_phong_duyen_modal()
		phong_duyen_local_resolved.emit({"chosen": [], "discarded": discarded_cards})
		return
	phong_duyen_submission_pending = true
	_refresh_phong_duyen_selection_ui()
	NetworkClient.send_respond_action(false, "")

func _close_phong_duyen_modal() -> void:
	if phong_duyen_modal and is_instance_valid(phong_duyen_modal):
		phong_duyen_modal.visible = false
	phong_duyen_peeked_cards.clear()
	phong_duyen_card_entries.clear()
	selected_phong_duyen_card_ids.clear()
	phong_duyen_modal_signature = ""

func _score_local_phong_duyen_card(card: Dictionary, owner: Dictionary) -> float:
	var sub := int(card.get("subType", -1))
	var injured := int(owner.get("hp", 4)) < int(owner.get("max_hp", 4))
	if sub == 4:
		return 100.0 if injured else 35.0
	if sub == 13:
		return 95.0
	if sub in [10, 11, 12, 23, 30]:
		return 75.0
	if sub in [0, 1, 2, 3, 5, 14, 17, 18]:
		return 60.0
	if int(card.get("category", card.get("cat", 0))) == 1:
		return 55.0
	return 40.0

func _pick_local_phong_duyen_cards(owner: Dictionary, revealed_cards: Array) -> Dictionary:
	var best_by_color: Dictionary = {}
	for c in revealed_cards:
		if not (c is Dictionary):
			continue
		var color_key := str(_phong_duyen_color_meta(str(c.get("suit", "")))["key"])
		var score := _score_local_phong_duyen_card(c, owner)
		if not best_by_color.has(color_key) or score > float(best_by_color[color_key]["score"]):
			best_by_color[color_key] = {"card": c, "score": score}
	var chosen: Array = []
	for c in revealed_cards:
		if not (c is Dictionary):
			continue
		var color_key := str(_phong_duyen_color_meta(str(c.get("suit", "")))["key"])
		if best_by_color.has(color_key) and best_by_color[color_key]["card"] == c:
			chosen.append(c)
	var discarded: Array = []
	for c in revealed_cards:
		if not chosen.has(c):
			discarded.append(c)
	return {"chosen": chosen, "discarded": discarded}

func _resolve_local_phong_duyen(seat_num: int) -> void:
	if is_network_mode or is_game_over or not generals_data.has(seat_num):
		return
	var g: Dictionary = generals_data[seat_num]
	if not bool(g.get("is_alive", false)) or not _hero_has_skill(g, "phong_duyen"):
		return
	if int(g.get("hp", 0)) >= int(g.get("max_hp", 4)):
		return

	var revealed: Array = []
	for _i in range(6):
		var c := _draw_card_from_pile()
		if c is Dictionary and not c.is_empty():
			revealed.append(c)
	if revealed.is_empty():
		return

	_show_hero_skill(seat_num, "Phòng Duyện")
	var result: Dictionary = {}
	if seat_num == my_seat and bool(g.get("isPlayer", false)) and not ai_fast_forward_active:
		_add_log("🛡️ %s đang mất máu (%d/%d), kích hoạt [Phòng Duyện] lật %d lá bài trên cùng..." % [g.get("name", "Kiều Thuận"), int(g.get("hp", 0)), int(g.get("max_hp", 4)), revealed.size()])
		_show_phong_duyen_modal(revealed, true, true, seat_num)
		result = await phong_duyen_local_resolved
	else:
		result = _pick_local_phong_duyen_cards(g, revealed)

	var chosen: Array = result.get("chosen", [])
	var discarded: Array = result.get("discarded", [])
	var picked_names: Array[String] = []
	for c in chosen:
		if not (c is Dictionary):
			continue
		picked_names.append("%s (%s)" % [str(c.get("name", "Bài")), _get_suit_name(str(c.get("suit", "")))])
		if seat_num == my_seat and bool(g.get("isPlayer", false)):
			_add_card_to_player_hand(c)
		else:
			g["hand_cards"].append(c)
			g["hand_count"] = g["hand_cards"].size()
			_animate_draw_to_seat(seat_num)
	if not (seat_num == my_seat and bool(g.get("isPlayer", false))) and g.has("avatar_node") and is_instance_valid(g["avatar_node"]):
		g["avatar_node"].update_hand_count(g["hand_count"])

	var g_name := str(g.get("name", "Kiều Thuận"))
	if chosen.is_empty():
		_animate_showcase_card("Phòng Duyện", "%s bỏ qua [Phòng Duyện], đưa %d lá vào xấp bài bỏ." % [g_name, discarded.size()])
		_add_log("🛡️ [PHÒNG DUYỆN] %s không lấy lá nào, đưa %d lá vào xấp bài bỏ." % [g_name, discarded.size()])
	else:
		_animate_showcase_card("Phòng Duyện", "%s lấy %d lá khác màu (%s)." % [g_name, chosen.size(), ", ".join(picked_names)])
		_add_log("🛡️ [PHÒNG DUYỆN] %s lấy %d lá khác màu (%s) và đưa %d lá còn lại vào xấp bài bỏ." % [g_name, chosen.size(), ", ".join(picked_names), discarded.size()])
	AudioManager.play_skill()
	if not ai_fast_forward_active and is_inside_tree():
		await get_tree().create_timer(0.45).timeout
