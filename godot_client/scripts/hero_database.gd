extends Node

# Database of 100 Vietnamese Historical Generals
# Auto-synced with Unity HeroDatabase100.cs
# - Weekly Free Rotation (Resets 00:00 Monday UTC+7)
# - Owned generals filter from AuthManager

signal skin_equipped(hero_id: int, skin_id: String)

var all_heroes: Array[Dictionary] = []
var hero_dict: Dictionary = {}
var equipped_skins: Dictionary = {}

const HeroQuotesData = preload("res://scripts/hero_quotes_data.gd")
const V11SkillTexts = preload("res://scripts/v11_skill_texts.gd")
const EQUIPPED_SKINS_SAVE_PATH = "user://equipped_skins.json"

const HERO_SKINS_DATA: Dictionary = {
	1: [
		{
			"id": "skin_cao_lo",
			"name": "Kim Quy Thần Cơ",
			"tier": "thường",
			"desc": "Cánh cơ giới hoàng kim, Nỏ Thần hóa cỗ máy Thần Kim Quy bắn tia sét laser vàng chói lọi.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_cao_lo.png"
		}
	],
	2: [
		{
			"id": "skin_dao_han",
			"name": "Ngọc Lôi Thần Xạ",
			"tier": "thường",
			"desc": "Đôi cánh đại bàng ngọc bích sải rộng sau lưng, thần cung bích ngọc phóng lôi tiễn.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dao_han.png"
		}
	],
	3: [
		{
			"id": "skin_thi_sach",
			"name": "Chu Diên Nghĩa Khí",
			"tier": "thường",
			"desc": "Bạch Ngọc Long Kiếm phóng ra luồng kiếm quang chính khí rực rỡ xé tan bóng tối.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_thi_sach.png"
		}
	],
	4: [
		{
			"id": "skin_le_chan",
			"name": "Hải Tần Nữ Soái",
			"tier": "thường",
			"desc": "Đứng giữa vòng xoáy sóng thần đại dương cuộn trào, song kiếm nước chém tan cuồng phong.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_chan.png"
		}
	],
	5: [
		{
			"id": "skin_thanh_thien",
			"name": "Tử Lôi Chiến Thần",
			"tier": "thường",
			"desc": "Đôi cánh sấm sét tím ma mị sau lưng, cầu lôi điện tím và thương sét xé toạc không gian.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_thanh_thien.png"
		}
	],
	6: [
		{
			"id": "skin_bat_nan",
			"name": "Bạch Liên Kiếm Vũ",
			"tier": "thường",
			"desc": "Lơ lửng trên đài sen hồng phát quang, múa song kiếm tạo bão hoa sen xoay tròn tuyệt mỹ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_bat_nan.png"
		}
	],
	7: [
		{
			"id": "skin_nang_noi",
			"name": "Liệt Hỏa Tiên Phong",
			"tier": "thường",
			"desc": "Cánh Phượng Hoàng rực cháy toàn thân, hỏa thương phóng luồng dung nham thiêng bùng nổ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nang_noi.png"
		}
	],
	8: [
		{
			"id": "skin_trieu_quoc_dat",
			"name": "Cửu Chân Hổ Tướng",
			"tier": "thường",
			"desc": "Linh ảnh Bạch Hổ/Hoàng Kim Hổ khổng lồ gầm thét sau lưng, đại đao lửa cuồng nộ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_trieu_quoc_dat.png"
		}
	],
	9: [
		{
			"id": "skin_ba_trieu",
			"name": "Kình Hải Nữ Vương",
			"tier": "thường",
			"desc": "Cưỡi Thần Tượng Bạch Mao một ngà bọc giáp vàng đạp trên đỉnh sóng thần, gươm vàng trảm ba đào.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ba_trieu.png"
		}
	],
	10: [
		{
			"id": "skin_ly_bi",
			"name": "Vạn Xuân Khai Quốc",
			"tier": "thường",
			"desc": "Thần Long Hoàng Kim 5 móng khổng lồ uốn lượn uy nghiêm, Khai Quốc Thần Kiếm và Ngọc Tỉ phát sáng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_bi.png"
		}
	],
	11: [
		{
			"id": "skin_trieu_tuc",
			"name": "Khai Quốc Nguyên Lão",
			"tier": "thường",
			"desc": "Cắm thương tạo vết nứt địa chấn dung nham cùng trận đồ cổ tự hộ quốc chấn động mặt đất.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_trieu_tuc.png"
		}
	],
	12: [
		{
			"id": "skin_tinh_thieu",
			"name": "Thái Phó Bát Quái",
			"tier": "thường",
			"desc": "Bay lơ lửng trên Trận đồ Bát Quái 3D phát sáng, các thẻ tre bát quái quay vòng như đại trận.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tinh_thieu.png"
		}
	],
	13: [
		{
			"id": "skin_pham_tu",
			"name": "Trấn Quốc Hộ Pháp",
			"tier": "thường",
			"desc": "Titan Hộ Pháp hắc kim dung nham, rìu chiến khổng lồ giáng xuống phát ra sấm sét hoàng kim xé đất.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_pham_tu.png"
		}
	],
	14: [
		{
			"id": "skin_trieu_quang_phuc",
			"name": "Dạ Trạch Thần Long",
			"tier": "thường",
			"desc": "Thức tỉnh Rồng Xanh lôi điện đầm Dạ Trạch khổng lồ bay lượn sau lưng, đao rồng chém sương mù.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_trieu_quang_phuc.png"
		}
	],
	15: [
		{
			"id": "skin_phung_hung",
			"name": "Bố Cái Hàng Hổ",
			"tier": "thường",
			"desc": "Mũ đầu hổ dũng mãnh, đại chùy thiên thạch bốc cháy rừng rực cùng luồng hỏa diễm mãnh hổ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_phung_hung.png"
		}
	],
	16: [
		{
			"id": "skin_phung_hai",
			"name": "Bạt Sơn Khí Cái",
			"tier": "thường",
			"desc": "Thân hình đồng đúc vác nguyên chiếc chiến thuyền bọc đồng trên vai, vung chùy xích kinh thiên.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_phung_hai.png"
		}
	],
	17: [
		{
			"id": "skin_mai_thuc_loan",
			"name": "Hắc Đế Sa Nam",
			"tier": "thường",
			"desc": "Hắc bào hoàng kim, Hắc Long hộ thể cuộn trào lửa đỏ, Hắc Kim Trảm Long Đao rực cháy tàn tro ma mị.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_mai_thuc_loan.png"
		}
	],
	18: [
		{
			"id": "skin_khuc_thua_du",
			"name": "Khai Mở Giang Sơn",
			"tier": "thường",
			"desc": "Triều phục lam ngọc dát vàng, nâng cao Ngọc Ấn Tiết Độ Sứ phát ánh sáng giải phóng non sông thái bình.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_khuc_thua_du.png"
		}
	],
	19: [
		{
			"id": "skin_khuc_hao",
			"name": "Bình Đạo Khoan Nhân",
			"tier": "thường",
			"desc": "Bạch bào thêu mây vàng thanh nhã, sớ tre hộ tịch bay bổng phóng cổ tự hoàng kim, quạt lông hạc lan tỏa linh khí.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_khuc_hao.png"
		}
	],
	20: [
		{
			"id": "skin_duong_dinh_nghe",
			"name": "Đại La Hộ Quốc",
			"tier": "thường",
			"desc": "Khôi giáp hổ phù bạc trắng rực rỡ, hồn thiêng 3.000 nghĩa tử trợ chiến, vung ngân thương chém tan xiềng xích đô hộ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_duong_dinh_nghe.png"
		}
	],
	21: [
		{
			"id": "skin_kieu_cong_tien",
			"name": "Phong Châu Kiêu Hùng",
			"tier": "thường",
			"desc": "Chiến giáp lông quạ đen gai góc, loan đao trăng máu hắc ám cuộn xoáy khói đen tử khí ma mị.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_kieu_cong_tien.png"
		}
	],
	22: [
		{
			"id": "skin_ngo_quyen",
			"name": "Tiền Ngô Vương Quyền",
			"tier": "thường",
			"desc": "Mão phượng hoàng kim, chiến bào đỏ thẫm viền vàng, đứng trên thuyền chiến gỗ chỉ huy bãi cọc nhọn bọc sắt chôn vùi vạn chiến thuyền Nam Hán.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ngo_quyen.png"
		}
	],
	23: [
		{
			"id": "skin_duong_tam_kha",
			"name": "Bình Vương Bá Đạo",
			"tier": "thường",
			"desc": "Khôi giáp hắc kim bá vương ngút trời, đại huyết kích giáng xuống bổ nứt mặt đất phun trào dung nham.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_duong_tam_kha.png"
		}
	],
	24: [
		{
			"id": "skin_ngo_xuong_ngap",
			"name": "Thiên Sách Thần Tướng",
			"tier": "thường",
			"desc": "Chiến giáp thiên thanh viền bạc cao quý, Thiên Sách Thần Kiếm tỏa pháp trận ánh sáng vàng bảo hộ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ngo_xuong_ngap.png"
		}
	],
	25: [
		{
			"id": "skin_ngo_xuong_van",
			"name": "Nam Tấn Trấn Quốc",
			"tier": "thường",
			"desc": "Hoàng kim chiến giáp sáng chói lọi, song kiếm rồng vàng tung hoành chém ra luồng nhật quang thái dương dẹp loạn.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ngo_xuong_van.png"
		}
	],
	26: [
		{
			"id": "skin_do_canh_thac",
			"name": "Đỗ Động Mãnh Hổ",
			"tier": "thường",
			"desc": "Mũ nanh hổ hung hãn, giáp da hổ rực lửa, song chùy gai sắt nung đỏ rực bốc cháy hỏa diễm cuồng bạo.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_do_canh_thac.png"
		}
	],
	27: [
		{
			"id": "skin_kieu_thuan",
			"name": "Cương Thành Lệnh Công",
			"tier": "thường",
			"desc": "Giáp đá thạch ngọc vững như bàn thạch, đại thuẫn cương nham khổng lồ phát hào quang hộ thành bất khả xâm phạm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_kieu_thuan.png"
		}
	],
	28: [
		{
			"id": "skin_nguyen_sieu",
			"name": "Tây Phù Liệt Tướng",
			"tier": "thường",
			"desc": "Khôi giáp đại bàng bạc ròng, vung đại đao lưỡi liềm bốc lửa chiến cuồng phong cuốn phăng sóng gió sông Hồng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_sieu.png"
		}
	],
	29: [
		{
			"id": "skin_la_duong",
			"name": "Tế Giang Du Kích",
			"tier": "thường",
			"desc": "Thân pháp phi thân giữa bãi lau sậy phát sáng, thiết thương móc câu và phi tiêu sấm sét xuất quỷ nhập thần.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_la_duong.png"
		}
	],
	30: [
		{
			"id": "skin_dinh_bo_linh",
			"name": "Vạn Thắng Minh Hoàng",
			"tier": "thường",
			"desc": "Hoàng bào Rồng Vàng tối thượng, cờ lau hóa Thần Kiếm Vạn Thắng rực ánh thái dương, Kim Long hộ thể chầu ngọc tỉ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dinh_bo_linh.png"
		}
	],
	31: [
		{
			"id": "skin_dinh_lien",
			"name": "Nam Việt Khai Triều",
			"tier": "thường",
			"desc": "Hoàng tử lam kim quý phái, giương Thần Cung Nam Việt phóng tiễn quang sao băng vàng rực rỡ xé toạc màn đêm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dinh_lien.png"
		}
	],
	32: [
		{
			"id": "skin_dinh_dien",
			"name": "Tận Trung Tiết Nghĩa",
			"tier": "thường",
			"desc": "Thiết giáp Long Phù uy nghiêm, hai tay cắm đại kỳ Quốc Công thêu chữ vàng chấn hưng triều cương, khiên trung kiên bất diệt.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dinh_dien.png"
		}
	],
	33: [
		{
			"id": "skin_nguyen_bac",
			"name": "Định Quốc Thần Tướng",
			"tier": "thường",
			"desc": "Khôi giáp hắc thiết long phù, đại kỳ Định Quốc tung bay, đại đao hắc thiết trảm sơn đoạn thạch.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_bac.png"
		}
	],
	34: [
		{
			"id": "skin_pham_hap",
			"name": "Bao Lăm Dũng Tướng",
			"tier": "thường",
			"desc": "Chiến bào xám bạc đính ngọc lục bảo, ngân thương và thuẫn bạc hộ vệ phát quang phòng ngự kiên cường.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_pham_hap.png"
		}
	],
	35: [
		{
			"id": "skin_le_hoan",
			"name": "Phá Tống Bình Chiêm",
			"tier": "thường",
			"desc": "Hoàng bào đỏ son dát vàng rực lửa, Long Đao Thần Binh bốc hỏa hoàng kim thiêu rụi chiến thuyền giặc Tống.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_hoan.png"
		}
	],
	36: [
		{
			"id": "skin_duong_van_nga",
			"name": "Lưỡng Triều Hoàng Hậu",
			"tier": "thường",
			"desc": "Phượng bào ngũ sắc tuyệt mỹ, mũ phượng châu sa, tay nâng Long Bào Hoàng Kim tỏa vầng hào quang thiêng liêng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_duong_van_nga.png"
		}
	],
	37: [
		{
			"id": "skin_le_long_dinh",
			"name": "Khai Thiên Bạo Vương",
			"tier": "thường",
			"desc": "Hoàng bào hắc ám thêu long hỏa, mắt rực lửa cuồng nộ, trọng kiếm hắc diễm ma mị chém vỡ cự thạch sa trường.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_long_dinh.png"
		}
	],
	38: [
		{
			"id": "skin_dao_cam_moc",
			"name": "Khai Quốc Tòng Long",
			"tier": "thường",
			"desc": "Triều phục tím tía thêu hạc tiên, ngọc hốt phát sáng cùng chiếu thư vàng mở ra điềm lành rồng bay ngũ sắc.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dao_cam_moc.png"
		}
	],
	39: [
		{
			"id": "skin_ly_cong_uan",
			"name": "Thiên Đô Chiếu Sáng",
			"tier": "thường",
			"desc": "Long bào vàng rực uy nghiêm, Chiếu Dời Đô tỏa ánh thái dương, Kim Long Thăng Long khổng lồ bay lượn giữa mây ngũ sắc.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_cong_uan.png"
		}
	],
	40: [
		{
			"id": "skin_ly_phat_ma",
			"name": "Trấn Quốc Thân Chinh",
			"tier": "thường",
			"desc": "Chiến giáp vàng rực thêu rồng oai vệ, vung Trấn Quốc Bảo Kiếm tung hoành trận tiền dẹp loạn chư vương.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_phat_ma.png"
		}
	],
	41: [
		{
			"id": "skin_ly_nhat_ton",
			"name": "Quốc Hiệu Đại Việt",
			"tier": "thường",
			"desc": "Cẩm bào hoàng gia thêu chữ vàng ĐẠI VIỆT, Khuê Văn Các phát kim quang tri thức và thái bình thịnh trị.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_nhat_ton.png"
		}
	],
	42: [
		{
			"id": "skin_ly_dao_thanh",
			"name": "Thái Sư Thiết Thạch",
			"tier": "thường",
			"desc": "Quan phục Thái sư lam thêu sen vàng, hốt ngọc và thước công lý tỏa ánh sáng thanh bạch xua tan tà khí.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_dao_thanh.png"
		}
	],
	43: [
		{
			"id": "skin_y_lan",
			"name": "Phù Quốc Thái Hậu",
			"tier": "thường",
			"desc": "Hoàng thái hậu ngự đài sen vàng phát quang, bình cam lộ và cành dương liễu ban phúc trạch cho muôn dân.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_y_lan.png"
		}
	],
	44: [
		{
			"id": "skin_tong_dan",
			"name": "Thổ Binh Thần Dũng",
			"tier": "thường",
			"desc": "Thổ cẩm chỉ bạc và giáp nanh hổ dũng mãnh, nỏ thần phóng hỏa tiễn và đao cong sắc bén giữa vách núi mây ngàn.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tong_dan.png"
		}
	],
	45: [
		{
			"id": "skin_than_canh_phuc",
			"name": "Động Chủ Phục Kích",
			"tier": "thường",
			"desc": "Chiến bào rằn ri thêu văn cổ, trường cung gỗ mun ngắm bắn tên linh khí giữa màn sương rừng đại ngàn đầy cạm bẫy.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_than_canh_phuc.png"
		}
	],
	46: [
		{
			"id": "skin_to_hien_thanh",
			"name": "Chính Trực Đệ Nhất",
			"tier": "thường",
			"desc": "Áo quan tím thêu vân long, sớ can gián và thanh kiếm chính trực chém tan cám dỗ vàng bạc của kẻ gian thần.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_to_hien_thanh.png"
		}
	],
	47: [
		{
			"id": "skin_ly_thuong_kiet",
			"name": "Nam Quốc Sơn Hà",
			"tier": "thường",
			"desc": "Bạch kim chiến bào dát vàng thêu phượng lửa, Nam Quốc Thần Kiếm chỉ trời cao, Thơ Thần bằng đồng khắc chữ vàng rực sáng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ly_thuong_kiet.png"
		}, {
			"id": "season_kim_diem", "name": "Kim Diễm", "tier": "thường",
			"desc": "Chiến bào đỏ son và giáp ánh kim của Lý Thường Kiệt. Thưởng cấp 40 Chiếu Chỉ Mùa.",
			"texture_path": "res://assets/heroes_skins_transparent/season_kim_diem.png"
		}
	],
	48: [
		{
			"id": "skin_tran_canh",
			"name": "Khai Sáng Đông A",
			"tier": "thường",
			"desc": "Hoàng bào vàng thêu chim Lạc, Khai Quốc Trấn Thần Kiếm tỏa hào quang mặt trời thái dương khai sáng triều đại.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_canh.png"
		}
	],
	49: [
		{
			"id": "skin_tran_thu_do",
			"name": "Thiết Huyết Thái Sư",
			"tier": "thường",
			"desc": "Quan phục hắc kim dát vàng uy nghiêm, Thượng Phương Bảo Kiếm phát lôi điện tím, đại kỳ Định Quốc bốc khói đen uy áp tuyệt đối.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_thu_do.png"
		}
	],
	50: [
		{
			"id": "skin_tran_lieu",
			"name": "An Sinh Hùng Vương",
			"tier": "thường",
			"desc": "Chiến giáp đồng cổ khảm ngọc bích, vung Trảm Mã Đao rực lửa đồng đỏ, áo choàng đỏ viền vàng uy phong gia tộc.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_lieu.png"
		}
	],
	51: [
		{
			"id": "skin_tran_hoang",
			"name": "Diên Hồng Minh Đế",
			"tier": "thường",
			"desc": "Long bào đỏ son thêu rồng lửa, Lư Hương Diên Hồng tỏa khói vàng thiêng liêng, Hoàng Kim Kiếm bốc lửa ba quân rực cháy.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_hoang.png"
		}
	],
	52: [
		{
			"id": "skin_tran_kham",
			"name": "Trúc Lâm Phật Hoàng",
			"tier": "thường",
			"desc": "Cà sa hoàng kim và lam ngọc lơ lửng trên đài sen bồ đề tỏa Phật quang vạn trượng, thiền trượng vàng xua tan bóng tối sa trường.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_kham.png"
		}
	],
	53: [
		{
			"id": "skin_tran_quoc_tuan",
			"name": "Vạn Kiếp Thần Soái",
			"tier": "thường",
			"desc": "Khôi giáp bạc ròng viền vàng rực chói, Hịch Tướng Thần Kiếm chém ra lôi điện hoàng kim, Hịch Tướng Sĩ bằng đồng bốc lửa thiêng bất diệt.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_quoc_tuan.png"
		}
	],
	54: [
		{
			"id": "skin_tran_quang_khai",
			"name": "Chương Dương Thần Uy",
			"tier": "thường",
			"desc": "Chiến giáp lam ngọc dát vàng, song giản thép phát ra lôi quang sấm sét giữa sóng thần Chương Dương cuộn trào ngút trời.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_quang_khai.png"
		}
	],
	55: [
		{
			"id": "skin_tran_nhat_duat",
			"name": "Hàm Tử Tiêu Kỵ",
			"tier": "thường",
			"desc": "Giáp chiến viền lông đại bàng bạc cưỡi gió lướt sóng, đại đao lưỡi liềm phát hỏa diễm lam ngọc chém tan quân giặc Hàm Tử.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_nhat_duat.png"
		}
	],
	56: [
		{
			"id": "skin_tran_quoc_toan",
			"name": "Lục Tự Kỳ Vương",
			"tier": "thường",
			"desc": "Giáp đỏ tươi viền vàng, tay bóp Quả Cam Hoàng Kim bốc lửa hào quang, giương cao Đại Kỳ Thêu Sáu Chữ Vàng bay trong giông bão.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_quoc_toan.png"
		}
	],
	57: [
		{
			"id": "skin_tran_binh_trong",
			"name": "Bất Tử Hùng Tâm",
			"tier": "thường",
			"desc": "Mắt rực sáng linh hồn bất khuất, linh hồn Chiến Thần Đại Việt gầm thét xé toạc mây đen phương Bắc, thà làm quỷ Nam không làm vương Bắc.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_binh_trong.png"
		}
	],
	58: [
		{
			"id": "skin_tran_khanh_du",
			"name": "Vân Đồn Hải Soái",
			"tier": "thường",
			"desc": "Áo choàng vảy cá lam biếc, Thần Cung Thủy Lôi bắn 3 mũi tên băng sét xé nát đoàn thuyền lương giặc giữa biển đêm sóng gió.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_khanh_du.png"
		}
	],
	59: [
		{
			"id": "skin_pham_ngu_lao",
			"name": "Hoành Sóc Giang Sơn",
			"tier": "thường",
			"desc": "Hùng tướng giáp đồng đen vạm vỡ, cự giáo Hoành Sóc bằng đồng nung đỏ cắm sâu xuống đất tạo khe nứt dung nham cuồng bạo.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_pham_ngu_lao.png"
		}
	],
	60: [
		{
			"id": "skin_yet_kieu",
			"name": "Thủy Quái Thần Tiềm",
			"tier": "thường",
			"desc": "Giáp vảy rồng nước xanh ngọc rẽ sóng đại dương, song chùy đục thuyền bằng ngọc phát xoáy nước cuộn trào nhấn chìm tàu chiến.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_yet_kieu.png"
		}
	],
	61: [
		{
			"id": "skin_da_tuong",
			"name": "Thần Tượng Cuồng Nộ",
			"tier": "thường",
			"desc": "Cưỡi Voi Chiến Thiết Giáp khổng lồ ngà bọc sắt cắm chông nhọn, vung thiết phủ bổ đôi sa trường hộ vệ chủ soái.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_da_tuong.png"
		}
	],
	62: [
		{
			"id": "skin_do_khac_chung",
			"name": "Can Đảm Sứ Thần",
			"tier": "thường",
			"desc": "Áo quan thiên thanh phong nhã, gậy sứ giả đính lông công và cuộn sớ phát kim quang an nhiên tự tại giữa vòng vây đao kiếm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_do_khac_chung.png"
		}
	],
	63: [
		{
			"id": "skin_ha_dac",
			"name": "Ma Lục Thần Binh",
			"tier": "thường",
			"desc": "Nỏ liên châu phát quang, triệu hồi các tượng gỗ chiến binh cơ giới du kích trong rừng trúc phát sáng kỳ bí Ma Lục.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ha_dac.png"
		}
	],
	64: [
		{
			"id": "skin_ha_chuong",
			"name": "Lôi Động Sa Trường",
			"tier": "thường",
			"desc": "Giáp da báo và ngọc phỉ thúy, song đoản đao rực tia sét xanh lam xé gió phi thân giữa vách đá thác nước sấm chớp cuồn cuộn.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ha_chuong.png"
		}
	],
	65: [
		{
			"id": "skin_nguyen_khoai",
			"name": "Tiệp Bảo Thần Tướng",
			"tier": "thường",
			"desc": "Khôi giáp bạc ròng viền vàng rực rỡ, đại đao rồng vàng, chiến kỳ Tiệp Bảo thêu chữ vàng tung bay giữa sóng thần Bạch Đằng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_khoai.png"
		}
	],
	66: [
		{
			"id": "skin_tran_thi_kien",
			"name": "Thiết Diện Thanh Liêm",
			"tier": "thường",
			"desc": "Quan phục Ngự sử lục lam thêu vân mây, Thước Công Lý bằng ngọc bích phát luồng chính khí thanh khiết xua tan mọi mua chuộc gian tà.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_thi_kien.png"
		}
	],
	67: [
		{
			"id": "skin_chu_van_an",
			"name": "Thất Trảm Sư Biểu",
			"tier": "thường",
			"desc": "Bậc tiên sinh áo bào trắng thanh cao, sớ Thất Trảm phát kim quang chói lọi, 7 thanh kiếm ánh sáng uy nghiêm trừng trị gian thần.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_chu_van_an.png"
		}
	],
	68: [
		{
			"id": "skin_truong_han_sieu",
			"name": "Bạch Đằng Phú Hào",
			"tier": "thường",
			"desc": "Áo bào xanh thiên thanh thêu sóng bạc, Bút Lông Hoàng Kim viết ra những dòng thi phú chữ vàng bay lơ lửng trên dòng sông cuộn sóng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_truong_han_sieu.png"
		}
	],
	69: [
		{
			"id": "skin_mac_dinh_chi",
			"name": "Lưỡng Quốc Trạng Nguyên",
			"tier": "thường",
			"desc": "Áo trạng nguyên đỏ thắm mũ cánh chuồn hoa sen vàng, ngự trên đài sen ngọc bích phát quang thuần khiết, bút ngọc và cuộn thư vàng tỏa hương linh khí.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_mac_dinh_chi.png"
		}
	],
	70: [
		{
			"id": "skin_doan_nhu_hai",
			"name": "Thiếu Niên Sứ Thần",
			"tier": "thường",
			"desc": "Áo gấm tím thêu loan phượng phong nhã, gậy sứ thần đính lông công vàng và chiếu thư hoàng gia tỏa hào quang hòa bình.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_doan_nhu_hai.png"
		}
	],
	71: [
		{
			"id": "skin_tran_nghe_tong",
			"name": "Trung Hưng Hoàng Đế",
			"tier": "thường",
			"desc": "Long bào tím hoàng gia thêu rồng uốn lượn, Ngọc Tỉ Hoàng Đế phát ra kim quang tái sinh xã tắc giữa hào khí cung đình cổ kính.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_nghe_tong.png"
		}
	],
	72: [
		{
			"id": "skin_tran_due_tong",
			"name": "Thân Chinh Dũng Đế",
			"tier": "thường",
			"desc": "Chiến giáp hoàng kim thêu rồng lửa rực rỡ, áo choàng đỏ thẫm tung bay, Vương Kiếm rực lửa xông pha giữa trận tiền khói lửa sa trường.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_due_tong.png"
		}
	],
	73: [
		{
			"id": "skin_tran_khat_chan",
			"name": "Thần Hỏa Hải Triều",
			"tier": "thường",
			"desc": "Khôi giáp đỏ lửa viền đồng, Cỗ Pháo Thần Công Hoàng Kim khai hỏa bắn cầu lửa sáng rực xé toạc màn đêm sóng nước.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_khat_chan.png"
		}
	],
	74: [
		{
			"id": "skin_do_tu_binh",
			"name": "Chấn Quân Thiết Vệ",
			"tier": "thường",
			"desc": "Áo giáp thiết giáp xám chì nặng nề kiên cố, trường thương sắt và đại thuẫn hộ vệ dũng cảm trấn giữ yếu đạo.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_do_tu_binh.png"
		}
	],
	75: [
		{
			"id": "skin_nguyen_su_te",
			"name": "Trấn Ải Tướng Quân",
			"tier": "thường",
			"desc": "Khôi giáp hộ tâm phiến bằng đồng đỏ uy phong, đại đao sắc bén chém tan quân xâm lược bảo vệ biên cương.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_su_te.png"
		}
	],
	76: [
		{
			"id": "skin_ho_quy_ly",
			"name": "Tây Đô Cải Chế",
			"tier": "thường",
			"desc": "Vương bào đen tuyền dát vàng quyền lực trước cổng Thành Đá khổng lồ, phiến đá thạch anh phát pháp trận cải chế non sông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ho_quy_ly.png"
		}
	],
	77: [
		{
			"id": "skin_ho_han_thuong",
			"name": "Tiền Giấy Khai Nguyên",
			"tier": "thường",
			"desc": "Hoàng bào vàng nhạt thêu rồng mây, Tiền Giấy Cổ Thông Bảo Hội Sao thêu hoa văn chim phượng bay lượn phát hào quang thịnh vượng.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ho_han_thuong.png"
		}
	],
	78: [
		{
			"id": "skin_ho_nguyen_trung",
			"name": "Thần Cơ Pháo Tổ",
			"tier": "thường",
			"desc": "Giáp kỹ sư cơ giới bằng đồng và da thuộc, Đại Bác Thần Cơ Hỏa Khí phát ra sấm sét và ngọn lửa công nghệ rực rỡ.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_ho_nguyen_trung.png"
		}
	],
	79: [
		{
			"id": "skin_tran_ngoi",
			"name": "Bô Cô Phá Địch",
			"tier": "thường",
			"desc": "Khôi giáp rồng bạc viền huyết ngọc, trảm đao Bô Cô phát ánh quang tráng liệt, cờ nghĩa Hậu Trần bay phần phật trong bão lửa quật khởi.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_ngoi.png"
		}
	],
	80: [
		{
			"id": "skin_tran_quy_khoang",
			"name": "Kế Nghiệp Trùng Quang",
			"tier": "thường",
			"desc": "Hoàng bào huyết ngọc viền vàng rực rỡ, Trùng Quang Thần Kiếm triệu hồi linh hồn chân long quật khởi phục hưng cơ nghiệp.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_quy_khoang.png"
		}
	],
	81: [
		{
			"id": "skin_dang_dung",
			"name": "Thuật Hoài Mài Kiếm",
			"tier": "thường",
			"desc": "Tướng quân đầu bạc mài gươm dưới bóng trăng vằng vặc, hàn khí bạch ngân từ trường kiếm xé toạc màn đêm u tối.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dang_dung.png"
		}
	],
	82: [
		{
			"id": "skin_dang_tat",
			"name": "Đại Phong Trận Pháp",
			"tier": "thường",
			"desc": "Quốc công uy nghiêm cầm cờ lệnh Bát Quái, lốc xoáy bão cát hoàng kim và cổ tự trận đồ cuộn trào nghiền nát quân giặc.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dang_tat.png"
		}
	],
	83: [
		{
			"id": "skin_nguyen_canh_chan",
			"name": "Thủy Binh Tráng Sĩ",
			"tier": "thường",
			"desc": "Chiến giáp lam ngọc viền đồng thau, tam xoa kích rẽ sóng đại dương tung bọt sóng trắng xóa nhấn chìm chiến thuyền xâm lược.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_canh_chan.png"
		}
	],
	84: [
		{
			"id": "skin_nguyen_canh_di",
			"name": "Kỵ Chiến Xung Phong",
			"tier": "thường",
			"desc": "Thiết kỵ mãnh tướng cưỡi chiến mã bọc thép phi nước đại, ngọn giáo thép bốc lửa xé gió tạo sóng xung kích phá vây quân thù.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_canh_di.png"
		}
	],
	85: [
		{
			"id": "skin_nguyen_bieu",
			"name": "Trinh Tiết Nghĩa Sĩ",
			"tier": "thường",
			"desc": "Bậc sứ thần áo lam ngọc chính khí ngút trời, cột sáng bạch kim thuần khiết và đóa hoa sen thanh cao bảo vệ linh hồn bất khuất.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_bieu.png"
		}
	],
	86: [
		{
			"id": "skin_le_loi",
			"name": "Thuận Thiên Khởi Nghĩa",
			"tier": "thường",
			"desc": "Minh quân Bình Định Vương áo bào rồng vàng Lam Sơn, tay cầm Thuận Thiên Kiếm chói lọi nhật quang thái dương, Kim Quy linh thiêng hộ giá khai sáng triều đại.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_loi.png"
		}
	],
	87: [
		{
			"id": "skin_nguyen_trai",
			"name": "Bình Ngô Đại Cáo",
			"tier": "thường",
			"desc": "Bậc đại danh nhân áo lụa thiên thanh phiêu dật, Bút Lông Hoàng Kim viết thiên cổ hùng văn chữ vàng rực sáng hào khí thái bình muôn thuở.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_trai.png"
		}
	],
	88: [
		{
			"id": "skin_le_lai",
			"name": "Liều Thân Cứu Chúa",
			"tier": "thường",
			"desc": "Mặc long bào liều thân cứu chúa, đại đao bốc lửa đỏ rực trung dũng xông pha chém tan trùng trùng vòng vây Chí Linh.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_lai.png"
		}
	],
	89: [
		{
			"id": "skin_tran_nguyen_han",
			"name": "Thần Võ Đại Đô Đốc",
			"tier": "thường",
			"desc": "Đại tướng thủy quân Lam Sơn trên chiến thuyền bọc đồng sấm sét, song đao phóng lôi điện xanh ngắt hô mưa gọi gió.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_tran_nguyen_han.png"
		}
	],
	90: [
		{
			"id": "skin_luu_nhan_chu",
			"name": "Đại Tư Mã Tráng Tiết",
			"tier": "thường",
			"desc": "Chiến giáp sắt thiên thạch viền bạc oai dũng, vung cự chùy sắt giáng xuống mặt đất tạo sóng xung kích chấn động non sông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_luu_nhan_chu.png"
		}
	],
	91: [
		{
			"id": "skin_dinh_liet",
			"name": "Thiết Kỵ Tiên Phong",
			"tier": "thường",
			"desc": "Thiết giáp dũng tướng cưỡi chiến mã giáp sắt xung trận, ngọn mâu đỏ rực xé toạc chiến tuyến quân giặc như chẻ tre.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_dinh_liet.png"
		}
	],
	92: [
		{
			"id": "skin_pham_van_xao",
			"name": "Trấn Tây Bình Ngô",
			"tier": "thường",
			"desc": "Khôi giáp đá hoa cương kiên cố phi thường, đại thuẫn cắm chốt phong tỏa ải hiểm tạo tường thành hộ vệ bất khả xâm phạm.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_pham_van_xao.png"
		}
	],
	93: [
		{
			"id": "skin_le_sat",
			"name": "Huyết Chiến Dũng Tướng",
			"tier": "thường",
			"desc": "Đại tướng dũng mãnh giáp đỏ viền vàng, song phủ răng cưa rực huyết hỏa cuồng nộ xông xáo giữa trận tiền.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_sat.png"
		}
	],
	94: [
		{
			"id": "skin_le_ngan",
			"name": "Mật Vũ Tướng Quân",
			"tier": "thường",
			"desc": "Đô đốc khoác dạ y tím thẫm vảy bạc lướt trên mặt nước sương mờ bí ẩn, song đoản đao bóng đêm xuất quỷ nhập thần.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_ngan.png"
		}
	],
	95: [
		{
			"id": "skin_nguyen_xi",
			"name": "Khuyển Đội Thần Dũng",
			"tier": "thường",
			"desc": "Thủ lĩnh khuyển binh giáp da hổ uy dũng, cùng bầy linh khuyển mắt sáng rực lao như tên bắn cắn xé quân thù kinh hồn bạt vía.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_xi.png"
		}
	],
	96: [
		{
			"id": "skin_trinh_kha",
			"name": "Bình Định Thần Tướng",
			"tier": "thường",
			"desc": "Khôi giáp hắc ngân uy vũ viền vàng, thanh trường kiếm sắc lạnh chém đứt xiềng xích đô hộ lập nên công đầu Bình Định.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_trinh_kha.png"
		}
	],
	97: [
		{
			"id": "skin_nguyen_chich",
			"name": "Xích Bồ Thần Cơ",
			"tier": "thường",
			"desc": "Áo bào rừng xanh thanh thoát, đàn bồ câu đưa thư phát hào quang linh thiêng truyền tin tình báo thần tốc muôn dặm non sông.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_chich.png"
		}
	],
	98: [
		{
			"id": "skin_bui_bi",
			"name": "Vạn Năng Dũng Tướng",
			"tier": "thường",
			"desc": "Dũng tướng giáp đồng đỏ vạm vỡ, song chùy gai sắt rực hỏa diễm cuồng bạo xông pha phá tan thành trì Đông Quan.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_bui_bi.png"
		}
	],
	99: [
		{
			"id": "skin_le_khoi",
			"name": "Khai Biên Thần Võ",
			"tier": "thường",
			"desc": "Vương tướng giáp rồng hoàng kim tráng lệ, đại đao tỏa nhật quang thái dương mở mang bờ cõi đất phương Nam.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_le_khoi.png"
		}
	],
	100: [
		{
			"id": "skin_nguyen_nhu_lam",
			"name": "Bách Chiến Bất Bại",
			"tier": "thường",
			"desc": "Khôi giáp thạch anh ngọc bích vững như bàn thạch, trường thương trấn ải cắm sâu đỉnh đèo với pháp trận kim quang xua tan mọi cạm bẫy.",
			"texture_path": "res://assets/heroes_skins_transparent/skin_nguyen_nhu_lam.png"
		}
	]
}

func _ready() -> void:
	_load_equipped_skins()
	_init_all_heroes()

func _get_equipped_skins_save_path() -> String:
	var inst := 1
	var root := Engine.get_main_loop() as SceneTree
	if root and root.root:
		var net := root.root.get_node_or_null("NetworkClient")
		if net and "auto_instance_index" in net:
			inst = int(net.auto_instance_index)
	if inst == 1:
		for arg in (OS.get_cmdline_args() + OS.get_cmdline_user_args()):
			if arg.begins_with("--seat=") or arg.begins_with("--tester="):
				var val := arg.split("=")[1].to_int()
				if val >= 1 and val <= 8:
					inst = val
					break
	if inst > 1:
		return "user://equipped_skins_%d.json" % inst
	return EQUIPPED_SKINS_SAVE_PATH

func _load_equipped_skins() -> void:
	equipped_skins.clear()
	var save_path := _get_equipped_skins_save_path()
	if FileAccess.file_exists(save_path):
		var file = FileAccess.open(save_path, FileAccess.READ)
		if file:
			var txt = file.get_as_text()
			var json = JSON.new()
			if json.parse(txt) == OK and json.data is Dictionary:
				for k in json.data.keys():
					var hid := int(str(k).strip_edges())
					var sid := str(json.data[k]).strip_edges()
					if hid > 0 and not sid.is_empty() and sid != "default":
						equipped_skins[hid] = sid

func _save_equipped_skins() -> void:
	var file = FileAccess.open(_get_equipped_skins_save_path(), FileAccess.WRITE)
	if file:
		var save_dict = {}
		for k in equipped_skins.keys():
			var sid := str(equipped_skins[k]).strip_edges()
			if int(k) > 0 and not sid.is_empty() and sid != "default":
				save_dict[str(k)] = sid
		file.store_string(JSON.stringify(save_dict))

func apply_equipped_skins_map(raw_map: Dictionary) -> void:
	equipped_skins.clear()
	for k in raw_map.keys():
		var hid := int(str(k).strip_edges())
		var sid := str(raw_map[k]).strip_edges()
		if hid > 0 and not sid.is_empty() and sid != "default":
			equipped_skins[hid] = sid
	_save_equipped_skins()

func clear_equipped_skins() -> void:
	equipped_skins.clear()
	_save_equipped_skins()

func get_equipped_skins_map() -> Dictionary:
	var result: Dictionary = {}
	for k in equipped_skins.keys():
		var hid := int(k)
		if hid <= 0:
			continue
		var sid := get_equipped_skin_id(hid)
		if sid != "" and sid != "default":
			result[str(hid)] = sid
	return result

func get_hero_skins(hero_id: int) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	var hero = get_hero(hero_id)
	var default_avatar = str(hero.get("avatarPath", ""))
	var base_name = default_avatar.get_file()
	var default_tex_path = "res://assets/heroes_transparent/" + base_name
	if not ResourceLoader.exists(default_tex_path):
		default_tex_path = default_avatar

	result.append({
		"id": "default",
		"name": "Trang Phục Mặc Định",
		"tier": "thường",
		"desc": "Ngoại trang anh hào nguyên bản của %s." % str(hero.get("name", "danh tướng")),
		"texture_path": default_tex_path
	})

	if HERO_SKINS_DATA.has(hero_id):
		for sk in HERO_SKINS_DATA[hero_id]:
			result.append(sk.duplicate())

	return result

func is_skin_owned(hero_id: int, skin_id: String) -> bool:
	if skin_id == "default" or skin_id == "":
		return true
	# Ngoài người có label admin appwrite ra thì chưa sở hữu
	var root = Engine.get_main_loop() as SceneTree
	if root and root.root:
		var auth = root.root.get_node_or_null("AuthManager")
		if auth and skin_id == "season_kim_diem":
			return hero_id == 47 and auth.season_cosmetics.has(skin_id)
		if auth and auth.has_method("is_admin"):
			return auth.is_admin()
	return false

func get_equipped_skin_id(hero_id: int) -> String:
	var s_id = str(equipped_skins.get(hero_id, "default"))
	if not is_skin_owned(hero_id, s_id):
		return "default"
	return s_id

func equip_skin(hero_id: int, skin_id: String) -> void:
	var clean_skin := skin_id.strip_edges()
	if clean_skin.is_empty():
		clean_skin = "default"
	if not is_skin_owned(hero_id, clean_skin):
		return
	if clean_skin == "default":
		equipped_skins.erase(hero_id)
	else:
		var valid := false
		for sk in HERO_SKINS_DATA.get(hero_id, []):
			if str(sk.get("id", "")) == clean_skin:
				valid = true
				break
		if not valid:
			return
		equipped_skins[hero_id] = clean_skin
	_save_equipped_skins()
	var root = Engine.get_main_loop() as SceneTree
	if root and root.root:
		var auth = root.root.get_node_or_null("AuthManager")
		if auth and auth.has_method("set_equipped_skin"):
			auth.set_equipped_skin(hero_id, clean_skin)
	skin_equipped.emit(hero_id, clean_skin)

func get_skin_texture(hero_id: int, skin_id: String) -> Texture2D:
	if skin_id == "default" or skin_id == "":
		var hero = get_hero(hero_id)
		var avatar_path = str(hero.get("avatarPath", ""))
		var base_name = avatar_path.get_file()
		var trans_path = "res://assets/heroes_transparent/" + base_name
		if ResourceLoader.exists(trans_path):
			return load(trans_path) as Texture2D
		if ResourceLoader.exists(avatar_path):
			return load(avatar_path) as Texture2D
		return null

	var skins = HERO_SKINS_DATA.get(hero_id, [])
	for sk in skins:
		if sk.get("id", "") == skin_id:
			var path = str(sk.get("texture_path", ""))
			if ResourceLoader.exists(path):
				return load(path) as Texture2D
	return null

func get_hero_id_by_avatar_path(avatar_path: String) -> int:
	var base = avatar_path.get_file().get_basename().to_lower()
	for hid in hero_dict:
		var h = hero_dict[hid]
		var h_slug = str(h.get("slug", "")).to_lower()
		var h_avatar = str(h.get("avatarPath", "")).get_file().get_basename().to_lower()
		if base == h_slug or base == h_avatar:
			return hid
	return 0

func get_hero(id: int) -> Dictionary:
	if hero_dict.has(id):
		return hero_dict[id]
	return hero_dict.get(47, all_heroes[0] if not all_heroes.is_empty() else {})

func get_hero_by_name(name: String) -> Dictionary:
	if name.strip_edges() == "":
		return get_hero(47)
	var lower = name.to_lower()
	for h in all_heroes:
		if lower in h["name"].to_lower():
			return h
	return get_hero(47)

func get_hero_skills(hero_id: int) -> Array:
	return get_hero(hero_id).get("skills", []).duplicate(true)

func has_hero_skill(hero_id: int, skill_id: String) -> bool:
	var target = skill_id.to_lower().strip_edges()
	for skill in get_hero_skills(hero_id):
		if skill is Dictionary:
			var s_id = str(skill.get("id", "")).to_lower().strip_edges()
			var s_name = str(skill.get("name", "")).to_lower().strip_edges()
			if s_id == target or s_name == target or s_id.begins_with(target + "_") or target.begins_with(s_id + "_"):
				return true
			if s_id.trim_suffix("_ly_cong_uan").trim_suffix("_ly_phat_ma") == target:
				return true
	return false

func get_skill_summary(hero_id: int) -> String:
	var names: Array[String] = []
	for skill in get_hero_skills(hero_id):
		if skill is Dictionary:
			names.append(str(skill.get("name", "Kỹ năng")))
	return ", ".join(names)

func get_skill_details(hero_id: int) -> String:
	var details: Array[String] = []
	for skill in get_hero_skills(hero_id):
		if skill is Dictionary:
			details.append("%s: %s" % [skill.get("name", "Kỹ năng"), skill.get("desc", "Chưa có mô tả.")])
	return "\n".join(details)

# 10 Tướng Free mỗi tuần (Reset 00:00 Thứ 2 hàng tuần theo giờ Việt Nam UTC+7)
func get_weekly_free_hero_ids() -> Array[int]:
	var unix_vn = int(Time.get_unix_time_from_system()) + 7 * 3600
	var dt_vn = Time.get_datetime_dict_from_unix_time(unix_vn)
	# weekday: 0 = Sunday, 1 = Monday, 2 = Tuesday, ..., 6 = Saturday
	var wday = dt_vn.get("weekday", 1)
	var diff = (7 + (wday - 1)) % 7
	var last_monday_unix = unix_vn - diff * 86400
	var last_monday_dt = Time.get_datetime_dict_from_unix_time(last_monday_unix)
	
	var y = int(last_monday_dt.get("year", 2026))
	var m = int(last_monday_dt.get("month", 1))
	var d = int(last_monday_dt.get("day", 1))
	var day_of_year = _get_day_of_year(y, m, d)
	var week_seed = y * 1000 + day_of_year

	var rng = RandomNumberGenerator.new()
	rng.seed = week_seed

	var is_admin = AuthManager and AuthManager.is_admin()
	var max_candidate_id = 100 if is_admin else 50

	var candidates: Array[int] = []
	for i in range(1, max_candidate_id + 1):
		candidates.append(i)

	var free_ids: Array[int] = []
	var target_free_count = min(10, candidates.size())
	while free_ids.size() < target_free_count and not candidates.is_empty():
		var idx = rng.randi_range(0, candidates.size() - 1)
		free_ids.append(candidates[idx])
		candidates.remove_at(idx)

	return free_ids

func _get_day_of_year(year: int, month: int, day: int) -> int:
	var days_in_months = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
	var is_leap = (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)
	if is_leap:
		days_in_months[2] = 29
	var doy = 0
	for i in range(1, month):
		doy += days_in_months[i]
	doy += day
	return doy

func get_hero_level(hero_id: int) -> int:
	if AuthManager and AuthManager.has_method("get_hero_level"):
		return AuthManager.get_hero_level(hero_id)
	return 1

func get_hero_hp_stats(hero_id: int, level_override: int = -1) -> Dictionary:
	var hero := get_hero(hero_id)
	var base_max := int(hero.get("maxHp", 4))
	var base_start := int(hero.get("starting_hp", hero.get("startingHp", base_max)))
	if base_start <= 0:
		base_start = base_max
	var lv := level_override if level_override >= 1 else get_hero_level(hero_id)
	# Level 2 is a first-turn economy bonus. It no longer changes HP.
	var bonus := 0
	var level2_bonus := 1 if lv >= 2 else 0
	return {
		"level": lv,
		"bonus_hp": bonus,
		"level2_draw_bonus": level2_bonus,
		"level2_hand_limit_bonus": level2_bonus,
		"base_max_hp": base_max,
		"base_starting_hp": base_start,
		"max_hp": base_max + bonus,
		"starting_hp": base_start + bonus,
	}

func is_hero_owned(hero_id: int) -> bool:
	if AuthManager and AuthManager.is_admin():
		return true
	if hero_id == 1 or hero_id == 47: # Tướng khởi đầu mặc định (Cao Lỗ #1, Lý Thường Kiệt #47)
		return true
	if not AuthManager:
		return false
	
	var hero = get_hero(hero_id)
	var slug = hero.get("slug", "")
	var hero_name = hero.get("name", "")

	for item in AuthManager.current_generals:
		var item_str = str(item).strip_edges().to_lower()
		if item_str == str(hero_id):
			return true
		if item_str == slug.to_lower():
			return true
		if item_str == hero_name.to_lower():
			return true
	return false

func get_available_pick_heroes() -> Array[Dictionary]:
	var is_admin = AuthManager and AuthManager.is_admin()
	if is_admin:
		return all_heroes.duplicate()

	var free_ids = get_weekly_free_hero_ids()
	var available: Array[Dictionary] = []
	for h in all_heroes:
		var hid = int(h["id"])
		# Pool thường gồm các tướng từ 1->50.
		if hid < 1 or hid > 50:
			continue
		if hid in free_ids or is_hero_owned(hid):
			var copy = h.duplicate()
			copy["is_weekly_free"] = (hid in free_ids)
			copy["is_owned"] = is_hero_owned(hid)
			available.append(copy)
	return available

func get_all_heroes() -> Array[Dictionary]:
	return all_heroes

func mastery_title(hero_id: int) -> String:
	if hero_id == 47: return "Phạt Tống Bình Chiêm"
	if hero_id == 56: return "Phá Cường Địch"
	# The first skin already carries a named epithet for each general.
	var skins: Array = HERO_SKINS_DATA.get(hero_id, [])
	return str(skins[0].name) if not skins.is_empty() else str(get_hero(hero_id).name)

func get_hero_quotes(hero_id: int) -> Array[String]:
	var out: Array[String] = []
	var raw = HeroQuotesData.QUOTES.get(hero_id, [])
	if raw is Array:
		for line in raw:
			var clean := str(line).strip_edges()
			if not clean.is_empty():
				out.append(clean)
	if out.is_empty():
		var h = get_hero(hero_id)
		var hname := str(h.get("name", "Danh Tướng"))
		out.append("%s đã sẵn sàng xuất trận vì giang sơn Đại Việt!" % hname)
		out.append("Tướng quân cần %s ra tay chốn sa trường ư?" % hname)
		out.append("Giữ vững chính khí, quyết không lùi bước trước quân thù!")
	return out

func get_avatar_texture_for_skin(avatar_path: String, hero_id: int = 0, skin_id: String = "default") -> Texture2D:
	var hid = hero_id
	if hid <= 0 and avatar_path != "":
		hid = get_hero_id_by_avatar_path(avatar_path)

	var clean_skin := skin_id.strip_edges()
	if hid > 0 and clean_skin != "" and clean_skin != "default":
		var skin_tex = get_skin_texture(hid, clean_skin)
		if skin_tex:
			return skin_tex

	if avatar_path != "":
		var base_name = avatar_path.get_file()
		var trans_path = "res://assets/heroes_transparent/" + base_name
		if ResourceLoader.exists(trans_path):
			var trans_tex = load(trans_path) as Texture2D
			if trans_tex:
				return trans_tex
		if ResourceLoader.exists(avatar_path):
			var tex = load(avatar_path) as Texture2D
			if tex:
				return tex
	elif hid > 0:
		var hero = get_hero(hid)
		var hero_av = str(hero.get("avatarPath", ""))
		if hero_av != "":
			return get_avatar_texture_for_skin(hero_av, hid, "default")
	var def_path = "res://assets/ui/ly_thuong_kiet.png"
	if ResourceLoader.exists(def_path):
		var def_tex = load(def_path) as Texture2D
		if def_tex:
			return def_tex
	var alt_path = "res://assets/ui/game_avatar.png"
	if ResourceLoader.exists(alt_path):
		return load(alt_path) as Texture2D
	return null

func get_avatar_texture(avatar_path: String, hero_id: int = 0) -> Texture2D:
	var hid = hero_id
	if hid <= 0 and avatar_path != "":
		hid = get_hero_id_by_avatar_path(avatar_path)

	var eq_skin_id := get_equipped_skin_id(hid) if hid > 0 else "default"
	return get_avatar_texture_for_skin(avatar_path, hid, eq_skin_id)

func _init_all_heroes() -> void:
	hero_dict.clear()
	all_heroes.clear()
	_add_hero(1, "Cao Lỗ", "Hồng Bàng", 4, "Chế Nỏ", "Bạn có thể dùng bất kỳ lá bài Đen như lá trang bị Nỏ Thần Kim Quy. Khi sử dụng Nỏ Thần Kim Quy, bốc 1 lá bài.", "res://assets/ui/cao_lo.png", "cao_lo")
	_add_hero(2, "Đào Hãn", "Hồng Bàng", 4, "Xạ Thuẫn", "Bạn mặc định tăng 2 tầm Ngựa công.", "res://assets/ui/dao_han.png", "dao_han")
	_add_hero(3, "Thi Sách", "Hồng Bàng", 4, "Hịch Nghĩa", "Mỗi khi có người mất máu, bạn tự mất 1 máu và rút 3 lá. Khi máu của bạn về 0, bạn có thể chọn hồi lên đến 4 máu và mất kỹ năng này, đổi lại, giới hạn trữ bài của bạn vĩnh viễn là 4.", "res://assets/ui/thi_sach.png", "thi_sach", 2)
	_add_hero(4, "Lê Chân", "Hồng Bàng", 3, "Triều Dâng", "Một lần mỗi lượt, chỉ định hủy 1 lá trang bị của 1 người khác.", "res://assets/ui/le_chan.png", "le_chan")
	_add_hero(5, "Thánh Thiên", "Hồng Bàng", 4, "Dũng Nữ", "Đòn Trảm của bạn khiến mục tiêu phải đánh ra 2 lá Đỡ mới có thể triệt tiêu nếu mục tiêu có lượng Máu hiện tại nhiều hơn bạn.", "res://assets/ui/thanh_thien.png", "thanh_thien")
	_add_hero(6, "Vũ Thị Thục", "Hồng Bàng", 3, "Trinh Liệt", "Mỗi khi chịu sát thương từ đòn Trảm, bạn được rút 1 lá bài trong vùng chơi của nguồn gây sát thương.", "res://assets/ui/bat_nan.png", "bat_nan")
	_add_hero(7, "Nàng Nội", "Hồng Bàng", 4, "Tiên Phong", "Trong lượt chơi đầu tiên của bạn, bạn được rút thêm 2 lá bài và không bị giới hạn lượt dùng Trảm trong lượt này. Trong lượt này, nếu bạn có ít hơn 3 lá Trảm trong tay, Trảm của bạn không thể Né, nếu bạn có nhiều hơn hoặc bằng 3 Trảm trong tay, bạn rút 1 lá.", "res://assets/ui/nang_noi.png", "nang_noi")
	_add_hero(8, "Triệu Quốc Đạt", "Hồng Bàng", 4, "Khởi Binh", "Khi một nhân vật dùng Trảm gây sát thương, bạn có thể cho bạn và người gây sát thương rút 1 lá bài, nếu bạn rút ra là bài Đỏ, bạn tiếp tục được rút 1 lá bài cho đến khi ra lá bài màu khác.", "res://assets/ui/trieu_quoc_dat.png", "trieu_quoc_dat")
	_add_hero(9, "Triệu Thị Trinh", "Hồng Bàng", 4, "Chiến Tượng", "Mặc định bạn mang ngựa +1 (không thể bị hủy, nếu trang bị thêm ngựa +1 sẽ là +2). Khi có trang bị trên ô Ngựa, sát thương gây ra bởi Trảm +1.", "res://assets/ui/ba_trieu.png", "ba_trieu")
	_add_hero(10, "Lý Bí", "Hồng Bàng", 4, "Dựng Nước", "Đầu Giai đoạn Rút bài, bạn có thể bỏ qua việc rút bài để hồi 1 Máu và thu ngẫu nhiên 1 lá bài Đỏ từ xấp bài bỏ vào tay nếu có.", "res://assets/ui/ly_bi.png", "ly_bi")
	_add_hero(11, "Triệu Túc", "Hồng Bàng", 4, "Tùng Nghĩa", "Khi vùng trang bị của bạn có ít nhất 1 lá Chiến Mã hoặc Áo Giáp, cuối lượt, bạn được rút 1 lá và giới hạn trữ bài +1.", "res://assets/ui/trieu_tuc.png", "trieu_tuc")
	_add_hero(12, "Tinh Thiều", "Hồng Bàng", 3, "Hán Lâm", "Mỗi khi bạn dùng thành công một lá Bài Cẩm Nang, bạn được xem lá bài trên cùng của xấp bài rút và có quyền chọn để nguyên hay đặt xuống đáy, sau đó rút 1 lá.", "res://assets/ui/tinh_thieu.png", "tinh_thieu")
	_add_hero(13, "Phạm Tu", "Hồng Bàng", 4, "Trấn Nam", "Bạn dùng Trảm thường Đen hoặc Vàng, mục tiêu không thể Đỡ.", "res://assets/ui/pham_tu.png", "pham_tu")
	_add_hero(14, "Triệu Quang Phục", "Hồng Bàng", 4, "Dạ Trạch", "Khi bạn không còn lá bài nào trên tay, bạn không thể trở thành mục tiêu của các đòn Trảm. Đầu lượt, nếu trên tay bạn không có bài, bạn được rút thêm 1 lá. Cuối lượt, nếu trên tay bạn có bài, bạn có thể bỏ thêm 1 lá nếu muốn.", "res://assets/ui/trieu_quang_phuc.png", "trieu_quang_phuc")
	_add_hero(15, "Phùng Hưng", "Hồng Bàng", 4, "Phục Hổ", "Khi bạn sử dụng lá Huyết Chiến hoặc bị người khác chỉ định bởi Huyết Chiến, đối phương phải ra 2 lá Trảm cho mỗi lần đáp trả.", "res://assets/ui/phung_hung.png", "phung_hung")
	_add_hero(16, "Phùng Hải", "Hồng Bàng", 4, "Lực Địch", "Bạn có thể trang bị tối đa 2 lá Vũ Khí cùng lúc trên vùng trang bị của mình, tầm đánh và kỹ năng trang bị được cộng dồn. Giai đoạn Rút bài, bạn được rút thêm X lá (X là số ô Trang bị bạn chưa mang, tối đa 4).", "res://assets/ui/phung_hai.png", "phung_hai")
	_add_hero(17, "Mai Thúc Loan", "Hồng Bàng", 4, "Vạn An", "Giới hạn mỗi lượt 2 lần, bạn có thể dùng 2 lá bài bất kỳ trên tay để xem như sử dụng lá Cẩm Nang Bãi Cọc Bạch Đằng. Lần đầu sử dụng trong lượt, rút 1 lá bài.", "res://assets/ui/mai_thuc_loan.png", "mai_thuc_loan")
	_add_hero(18, "Khúc Thừa Dụ", "Hồng Bàng", 3, "Khoan Giản", "Sau giai đoạn Bỏ bài, bạn được rút X lá, giới hạn trữ bài +X (X là một nửa số trang bị bạn đang mang, làm tròn lên).", "res://assets/ui/khuc_thua_du.png", "khuc_thua_du")
	_add_hero(19, "Khúc Hạo", "Hồng Bàng", 3, "Khoan Hòa", "Cuối lượt của bạn, bạn rút 1 lá bài, sau đó bạn chọn tối đa 2 người chơi khác, mỗi người trong số họ rút 1 lá bài.", "res://assets/ui/khuc_hao.png", "khuc_hao")
	_add_hero(20, "Dương Đình Nghệ", "Hồng Bàng", 4, "Nghĩa Tử", "Khi một người chơi khác nhận sát thương, bạn có thể bỏ 1 lá trên tay để chịu thay họ 1 sát thương, sau đó rút 3 lá bài.", "res://assets/ui/duong_dinh_nghe.png", "duong_dinh_nghe")
	_add_hero(21, "Kiều Công Tiễn", "Hồng Bàng", 3, "Nghịch Ý", "Khi trở thành mục tiêu của đòn Trảm, bạn có thể bỏ 1 lá bài trên tay để chuyển mục tiêu của đòn Trảm đó sang 1 người chơi khác trong tầm đánh của bạn.", "res://assets/ui/kieu_cong_tien.png", "kieu_cong_tien")
	_add_hero(22, "Ngô Quyền", "Hồng Bàng", 3, "Thủy Chiến", "Bạn có thể dùng bất kỳ lá bài Trắng hoặc bài Vàng như một lá Bãi Cọc Bạch Đằng; bạn không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng.", "res://assets/ui/ngo_quyen.png", "ngo_quyen")
	_add_hero(23, "Dương Tam Kha", "Thăng Long", 4, "Đoạt Vị", "Khi có người chơi bị tiêu diệt, bạn thu lấy toàn bộ số bài trên tay và vùng trang bị của nạn nhân.", "res://assets/ui/duong_tam_kha.png", "duong_tam_kha")
	_add_hero(24, "Ngô Xương Ngập", "Thăng Long", 3, "Thiên Cảm", "Khi lượng Máu hiện tại của bạn từ 1 trở xuống, bạn không thể bị đặt các lá Cẩm Nang Trì Hoãn, các lá Cẩm Nang Trì Hoãn đang trên người bạn đi vào xấp bài bỏ. Bạn có thể đổi lá Cẩm Nang Trì Hoãn trên tay thành 2 lá mới.", "res://assets/ui/ngo_xuong_ngap.png", "ngo_xuong_ngap")
	_add_hero(25, "Ngô Xương Văn", "Thăng Long", 4, "Nam Tấn", "Khi bạn sử dụng Trảm, rút 1 lá.", "res://assets/ui/ngo_xuong_van.png", "ngo_xuong_van")
	_add_hero(26, "Đỗ Cảnh Thạc", "Thăng Long", 4, "Cát Cứ", "Mỗi khi người khác sử dụng cẩm nang không trì hoãn và đơn mục tiêu, bạn rút 1 lá bài.", "res://assets/ui/do_canh_thac.png", "do_canh_thac")
	_add_hero(27, "Kiều Thuận", "Thăng Long", 4, "Hồi Hồ", "Nếu trong lượt của mình bạn không sử dụng lá Trảm nào, sát thương đầu tiên bạn nhận cho tới lượt kế tiếp của bạn được giảm đi 1 điểm.", "res://assets/ui/kieu_thuan.png", "kieu_thuan")
	_add_hero(28, "Nguyễn Siêu", "Thăng Long", 4, "Liệt Chiến", "Khi tham gia vào lá Huyết Chiến, nếu bạn là người chiến thắng, hồi 1 Máu. Nếu không thắng, rút 1 lá.", "res://assets/ui/nguyen_sieu.png", "nguyen_sieu")
	_add_hero(29, "Lã Đường", "Thăng Long", 4, "Tế Giang", "Khi dùng Trảm nhắm vào mục tiêu không trang bị lá Chiến Mã, Tầm đánh của bạn tính là không giới hạn khoảng cách.", "res://assets/ui/la_duong.png", "la_duong")
	_add_hero(30, "Đinh Bộ Lĩnh", "Thăng Long", 4, "Thu Phục", "Hai lần mỗi lượt, Khi bạn sử dụng lá bài Cẩm Nang thành công, bạn có thể chỉ định 1 người chơi có số Máu không ít hơn bạn phải đưa cho bạn 1 lá bài ngẫu nhiên trên tay.", "res://assets/ui/dinh_bo_linh.png", "dinh_bo_linh")
	_add_hero(31, "Đinh Liễn", "Thăng Long", 4, "Trữ Quân", "Đầu Giai đoạn Rút bài, bạn có thể tự giảm 1 Máu để được rút thêm 3 lá bài.", "res://assets/ui/dinh_lien.png", "dinh_lien")
	_add_hero(32, "Đinh Điền", "Thăng Long", 4, "Trung Tiết", "Khi có người vào trạng thái Cận Tử mà không phải bạn, bạn rút 3 lá bài, nếu người Cận Tử sống sót, bạn rút thêm 1 lá.", "res://assets/ui/dinh_dien.png", "dinh_dien")
	_add_hero(33, "Nguyễn Bặc", "Thăng Long", 4, "Định Quốc", "Bạn có thể dùng bất kỳ lá bài màu đen như lá Huyết Chiến.", "res://assets/ui/nguyen_bac.png", "nguyen_bac")
	_add_hero(34, "Phạm Hạp", "Thăng Long", 4, "Bao Lăm", "Mỗi khi có người hồi máu, bạn rút 1 lá cho mỗi máu được hồi.", "res://assets/ui/pham_hap.png", "pham_hap")
	_add_hero(35, "Lê Hoàn", "Thăng Long", 4, "Phá Tống", "Khi đánh ra lá Trảm, bạn có thể bỏ thêm 1 lá bài ít điểm hơn trên tay để đòn Trảm đó không thể bị đối phương dùng Đỡ triệt tiêu.", "res://assets/ui/le_hoan.png", "le_hoan")
	_add_hero(36, "Dương Vân Nga", "Thăng Long", 3, "Trao Bào", "Trong Giai đoạn Ra bài, bạn có thể chuyển 1 lá bài trang bị từ tay hoặc vùng trang bị của mình cho người chơi khác, người đó có thể chọn có muốn đeo nó ngay hay không. Sau đó, người đó hồi 1 Máu và bạn được rút 1 lá.", "res://assets/ui/duong_van_nga.png", "duong_van_nga")
	_add_hero(37, "Lê Long Đĩnh", "Thăng Long", 4, "Bạo Nộ", "Bạn có thể sử dụng lá Hủ Rượu không giới hạn số lần trong một lượt, sát thương được cộng dồn; cuối lượt nếu không gây sát thương cho ai và số máu của bạn là một trong những người nhiều máu nhất, bạn tự mất 1 Máu và rút 2 lá.", "res://assets/ui/le_long_dinh.png", "le_long_dinh")
	_add_hero(38, "Đào Cam Mộc", "Thăng Long", 3, "Phò Tá", "Trong Giai đoạn Rút bài, bạn có thể cho 1 người chơi khác rút bài, thay vì bản thân. Nếu làm vậy, bạn được rút 1 lá bài.", "res://assets/ui/dao_cam_moc.png", "dao_cam_moc")
	_add_hero(39, "Lý Công Uẩn", "Thăng Long", 4, "Dời Đô", "Trong Giai đoạn Ra bài, giới hạn 1 lần, bạn có thể bỏ toàn bộ bài trên tay để rút lại số lượng lá bài tương đương +1 lá từ xấp rút. Sau đó, bạn có thể chọn tối đa 4 người, họ được rút 1 lá bài.", "res://assets/ui/ly_cong_uan.png", "ly_cong_uan")
	_add_hero(40, "Lý Phật Mã", "Thăng Long", 4, "Thân Chinh", "Khi bạn lần đầu dùng Trảm gây sát thương thành công cho mục tiêu trong lượt, bạn được quyền đánh thêm 1 lá Trảm nữa trong lượt đó. Và bạn có thể dùng bất cứ lá gì trên tay như lá Trảm thường.", "res://assets/ui/ly_phat_ma.png", "ly_phat_ma")
	_add_hero(41, "Lý Nhật Tôn", "Thăng Long", 4, "Đại Việt", "Đầu lượt, bạn chọn 1 màu bài; trong lượt đó, mỗi khi bạn đánh ra 1 lá bài có màu đã chọn, bạn lập tức được rút 1 lá bài.", "res://assets/ui/ly_nhat_ton.png", "ly_nhat_ton")
	_add_hero(42, "Lý Đạo Thành", "Thăng Long", 3, "Can Gián", "Khi bất kỳ người chơi nào bị đặt Cẩm Nang Trì Hoãn, bạn có thể bỏ 1 lá bài màu Đỏ trên tay để hủy bỏ hoàn toàn lá Cẩm Nang đó.", "res://assets/ui/ly_dao_thanh.png", "ly_dao_thanh")
	_add_hero(43, "Ỷ Lan", "Thăng Long", 3, "Nhiếp Chính", "Giai đoạn Rút bài, số lá rút của bạn +1. Trong lượt, bạn có thể tặng 1 lá bài trên tay cho người khác.", "res://assets/ui/y_lan.png", "y_lan")
	_add_hero(44, "Tông Đản", "Thăng Long", 4, "Thổ Binh", "Khi tấn công mục tiêu ở Khoảng cách <=2, đòn Trảm của bạn không thể bị vô hiệu hóa bởi các lá Đỡ có giá trị từ 0->5.", "res://assets/ui/tong_dan.png", "tong_dan")
	_add_hero(45, "Thân Cảnh Phúc", "Thăng Long", 4, "Động Phục", "Mỗi khi bạn chịu sát thương, bạn rút 2 lá bài, nếu không có lá cơ bản trong đó, bạn rút thêm 1 lá.", "res://assets/ui/than_canh_phuc.png", "than_canh_phuc")
	_add_hero(46, "Tô Hiến Thành", "Thăng Long", 3, "Thiết Diện", "Bạn miễn nhiễm hoàn toàn với Vườn Không Nhà Trống và Đột Kích Trộm Lương.", "res://assets/ui/to_hien_thanh.png", "to_hien_thanh")
	_add_hero(47, "Lý Thường Kiệt", "Thăng Long", 4, "Tiến Thoái", "Bạn có thể sử dụng lá Trảm như lá Đỡ, và sử dụng lá Đỡ như lá Trảm.", "res://assets/ui/ly_thuong_kiet.png", "ly_thuong_kiet")
	_add_hero(48, "Trần Cảnh", "Đông A", 4, "Khai Sáng", "Một lần mỗi lượt, khi bạn lắp Vũ Khí hoặc Áo Giáp vào vùng trang bị của mình, bạn hồi 1 Máu.", "res://assets/ui/tran_canh.png", "tran_canh")
	_add_hero(49, "Trần Thủ Độ", "Đông A", 3, "Chuyên Chế", "Trong Giai đoạn Ra bài, bạn có thể bỏ 1 lá bài trên tay để chỉ định hủy 1 lá trang bị của người khác đang đeo trang bị; người đó phải ra 1 lá Trảm hoặc tự mất 1 Máu.", "res://assets/ui/tran_thu_do.png", "tran_thu_do")
	_add_hero(50, "Trần Liễu", "Đông A", 4, "Ấp Phụ", "Khi bạn bị mất Máu do hành động của người chơi khác, bạn rút 1 lá và lấy 1 lá Trảm từ xấp bài bỏ vào tay (nếu có).", "res://assets/ui/tran_lieu.png", "tran_lieu")
	_add_hero(51, "Trần Hoảng", "Đông A", 4, "Hội Nghị", "Khi bạn hoặc người chơi khác sử dụng lá Mở Kho Cứu Tế, bạn được chỉ định tùy ý số người, bạn và họ rút thêm 1 lá bài.", "res://assets/ui/tran_hoang.png", "tran_hoang")
	_add_hero(52, "Trần Khâm", "Đông A", 4, "Thiền Tâm", "Khi rơi vào trạng thái Cận Tử, bạn có thể bỏ 2 lá bài trên tay để tự hồi phục 1 Máu.", "res://assets/ui/tran_kham.png", "tran_kham")
	_add_hero(53, "Trần Quốc Tuấn", "Đông A", 4, "Hịch Tướng", "Một lần trong lượt của bạn, mỗi người chơi, kể cả bạn, có thể bỏ tùy ý số lá Trảm. Bạn rút 1 lá cho mỗi lá Trảm được bỏ. Mỗi người khác rút 1 lá cho mỗi lá Trảm thuộc tính chính họ bỏ.", "res://assets/ui/tran_hung_dao.png", "tran_hung_dao")
	_add_hero(54, "Trần Quang Khải", "Đông A", 4, "Thái Bình", "Cuối lượt của bạn, nếu bạn không sử dụng bất kỳ lá Trảm nào trong lượt đó, bạn có thể lấy 1 lá Áo Giáp hoặc Chiến Mã từ xấp bài bỏ gắn trực tiếp vào vùng trang bị của mình.", "res://assets/ui/tran_quang_khai.png", "tran_quang_khai")
	_add_hero(55, "Trần Nhật Duật", "Đông A", 3, "Đồng Hóa", "Khi trở thành mục tiêu của Huyết Chiến hoặc Đột Kích Trộm Lương, bạn có thể đổi 1 lá bài trên tay của mình với 1 lá bài ngẫu nhiên trên tay kẻ phát động trước khi giải quyết hiệu ứng, sau đó rút 1 lá.", "res://assets/ui/tran_nhat_duat.png", "tran_nhat_duat")
	_add_hero(56, "Trần Quốc Toản", "Đông A", 4, "Phá Cường Địch", "Trong lượt, nếu vùng trang bị của bạn chưa gắn Vũ Khí, đòn Trảm đầu tiên bạn đánh ra sẽ gây thêm +1 sát thương nếu trúng đích.", "res://assets/ui/tran_quoc_toan.png", "tran_quoc_toan")
	_add_hero(57, "Trần Bình Trọng", "Đông A", 4, "Bảo Quốc", "Mỗi khi có người bị hạ gục, bạn phải chọn một người còn sống. Người đó bỏ toàn bộ bài trên tay, trong vùng phán xét và vùng trang bị, rồi hồi 1 máu. Nếu người bị hạ gục là bạn, người được chọn không hồi máu.", "res://assets/ui/tran_binh_trong.png", "tran_binh_trong")
	_add_hero(58, "Trần Khánh Dư", "Đông A", 4, "Đoạt Lương", "Khi bạn sử dụng thành công lá Cắt Đường Lương lên mục tiêu bất kỳ, bạn lập tức được rút 2 lá bài từ xấp rút.", "res://assets/ui/tran_khanh_du.png", "tran_khanh_du")
	_add_hero(59, "Phạm Ngũ Lão", "Đông A", 4, "Phục Kích", "Mỗi lượt 1 lần, bạn có thể dùng bất kỳ lá bài màu Đen nào trên tay như một lá Cẩm Nang Đột Kích Trộm Lương.", "res://assets/ui/pham_ngu_lao.png", "pham_ngu_lao")
	_add_hero(60, "Yết Kiêu", "Đông A", 4, "Thấu Thủy", "Bạn miễn nhiễm hoàn toàn với sát thương từ lá Bãi Cọc Bạch Đằng. Bạn có thể dùng bất kỳ lá Trảm nào như một lá Trảm - Thủy.", "res://assets/ui/yet_kieu.png", "yet_kieu")
	_add_hero(61, "Dã Tượng", "Đông A", 4, "Ngự Tượng", "Bạn mặc định sở hữu hiệu ứng tăng khoảng cách của Voi Chiến Đại Việt (+1 Khoảng cách) mà không cần phải trang bị lá bài này, nếu trang bị, khoảng cách phòng thủ của bạn trở thành +2.", "res://assets/ui/da_tuong.png", "da_tuong")
	_add_hero(62, "Đỗ Khắc Chung", "Đông A", 3, "Thuyết Khách", "Khi trở thành mục tiêu của đòn Trảm, bạn có thể bỏ 1 lá Cẩm Nang bất kỳ trên tay để vô hiệu hóa hoàn toàn đòn đánh đó.", "res://assets/ui/do_khac_chung.png", "do_khac_chung")
	_add_hero(63, "Hà Đặc", "Đông A", 4, "Tráng Khí", "Khi bạn đánh ra lá Trảm, nếu mục tiêu dùng lá Đỡ để triệt tiêu đòn đánh, bạn lập tức được rút 1 lá bài từ xấp bài rút.", "res://assets/ui/ha_dac.png", "ha_dac")
	_add_hero(64, "Hà Chương", "Đông A", 4, "Thác Binh", "Mỗi khi bạn nhận sát thương, bạn được xem 2 lá bài trên cùng của xấp bài rút, lấy 1 lá vào tay và đặt 1 lá còn lại xuống đáy xấp bài.", "res://assets/ui/ha_chuong.png", "ha_chuong")
	_add_hero(65, "Nguyễn Khoái", "Đông A", 4, "Tiệp Lộ", "Khi bạn sử dụng lá Giặc Tới, bạn có thể chỉ định tối đa 2 người chơi khác không phải chịu ảnh hưởng của lá bài này.", "res://assets/ui/nguyen_khoai.png", "nguyen_khoai")
	_add_hero(66, "Trần Thì Kiến", "Đông A", 3, "Cương Trực", "Đối phương không thể sử dụng lá Diệu Kế Phá Mưu để vô hiệu hóa các lá Cẩm Nang do bạn đánh ra.", "res://assets/ui/tran_thi_kien.png", "tran_thi_kien")
	_add_hero(67, "Chu Văn An", "Đông A", 3, "Thất Trảm", "Trong Giai đoạn Ra bài, giới hạn 2 lần, bạn có thể bỏ 2 lá bài cùng màu trên tay để phá hủy 1 lá bài bất kỳ trong vùng chơi của một người chơi khác, sau đó rút 1 lá.", "res://assets/ui/chu_van_an.png", "chu_van_an")
	_add_hero(68, "Trương Hán Siêu", "Đông A", 3, "Bạch Đằng Phú", "Khi bạn sử dụng lá Cẩm Nang Dụng Binh Như Thần, bạn được rút 3 lá bài thay vì 2 lá bài từ xấp rút.", "res://assets/ui/truong_han_sieu.png", "truong_han_sieu")
	_add_hero(69, "Mạc Đĩnh Chi", "Đông A", 3, "Lưỡng Quốc", "Giới hạn bài giữ trên tay tối đa trong Giai đoạn Bỏ bài của bạn luôn bằng Máu tối đa của bạn cộng thêm 1.", "res://assets/ui/mac_dinh_chi.png", "mac_dinh_chi")
	_add_hero(70, "Đoàn Nhữ Hài", "Đông A", 3, "Sứ Giả", "Trong Giai đoạn Ra bài, bạn có thể đưa 1 lá bài trên tay cho một người chơi khác để lấy 1 lá trang bị từ vùng trang bị của họ đưa về tay mình.", "res://assets/ui/doan_nhu_hai.png", "doan_nhu_hai")
	_add_hero(71, "Trần Nghệ Tông", "Đông A", 4, "Bảo Thủ", "Bạn miễn nhiễm hoàn toàn với hiệu ứng giam cầm của Cẩm Nang Trì Hoãn Trầm Ảo Sa Bẫy.", "res://assets/ui/tran_nghe_tong.png", "tran_nghe_tong")
	_add_hero(72, "Trần Duệ Tông", "Đông A", 4, "Trực Chiến", "Khi bạn đánh ra lá Trảm, đối phương bắt buộc phải sử dụng lá Đỡ >=7 điểm mới có thể triệt tiêu đòn đánh.", "res://assets/ui/tran_due_tong.png", "tran_due_tong")
	_add_hero(73, "Trần Khát Chân", "Đông A", 4, "Hỏa Pháo", "Khi bạn sử dụng lá Trảm - Hỏa gây sát thương thành công cho mục tiêu, bạn có thể bắt mục tiêu phải bỏ thêm 1 lá bài trên tay hoặc nhận thêm 1 sát thương thường.", "res://assets/ui/tran_khat_chan.png", "tran_khat_chan")
	_add_hero(74, "Đỗ Tử Bình", "Đông A", 4, "Úng Binh", "Khi một người chơi cùng thế lực nhận sát thương từ người khác, bạn được quyền rút ngay 1 lá bài từ xấp bài rút.", "res://assets/ui/do_tu_binh.png", "do_tu_binh")
	_add_hero(75, "Nguyễn Sư Tề", "Đông A", 4, "Chấn Giáp", "Mỗi khi bạn lắp một lá Áo Giáp vào vùng trang bị của mình, bạn được rút ngay 1 lá bài từ xấp bài rút.", "res://assets/ui/nguyen_su_te.png", "nguyen_su_te")
	_add_hero(76, "Hồ Quý Ly", "Đông A", 4, "Cải Chế", "Trong Giai đoạn Ra bài, giới hạn 1 lần, bạn có thể bỏ 1 lá bài bất kỳ trên tay để lấy 1 lá Trảm hoặc Đỡ từ xấp bài bỏ vào tay.", "res://assets/ui/ho_quy_ly.png", "ho_quy_ly")
	_add_hero(77, "Hồ Hán Thương", "Đông A", 4, "Tiền Giấy", "Trong Giai đoạn Bỏ bài, các lá bài bạn phải bỏ đi có thể được trao cho các người chơi khác tùy ý thay vì đưa vào xấp bài bỏ.", "res://assets/ui/ho_han_thuong.png", "ho_han_thuong")
	_add_hero(78, "Hồ Nguyên Trừng", "Đông A", 3, "Thần Cơ", "Bạn có thể dùng bất kỳ lá bài Đen nào như lá vũ khí Súng Thần Công Hồ Triều hoặc sử dụng như một lá Trảm - Hỏa.", "res://assets/ui/ho_nguyen_trung.png", "ho_nguyen_trung")
	_add_hero(79, "Trần Ngỗi", "Đông A", 4, "Phục Hưng", "Đầu Giai đoạn Rút bài, nếu lượng Máu hiện tại của bạn từ 2 trở xuống, bạn được rút thêm 1 lá bài từ xấp rút.", "res://assets/ui/tran_ngoi.png", "tran_ngoi")
	_add_hero(80, "Trần Quý Khoáng", "Đông A", 4, "Kế Nghiệp", "Khi một đồng minh cùng thế lực bị hạ gục, bạn được thu toàn bộ số bài trên tay và vùng trang bị còn lại của người đó vào tay mình.", "res://assets/ui/tran_quy_khoang.png", "tran_quy_khoang")
	_add_hero(81, "Đặng Dung", "Đông A", 4, "Mài Kiếm", "Bạn có thể dùng lá Hủ Rượu như một lá Trảm Thường; đòn Trảm này không thể bị triệt tiêu bởi lá Đỡ.", "res://assets/ui/dang_dung.png", "dang_dung")
	_add_hero(82, "Đặng Tất", "Đông A", 4, "Trận Pháp", "Khi bạn sử dụng lá Cẩm Nang Vườn Không Nhà Trống, bạn có thể chọn đồng thời 2 mục tiêu thay vì 1.", "res://assets/ui/dang_tat.png", "dang_tat")
	_add_hero(83, "Nguyễn Cảnh Chân", "Đông A", 4, "Thủy Binh", "Bạn có thể dùng bất kỳ lá bài Vàng nào trên tay như một lá Đỡ.", "res://assets/ui/nguyen_canh_chan.png", "nguyen_canh_chan")
	_add_hero(84, "Nguyễn Cảnh Dị", "Đông A", 4, "Kỵ Chiến", "Khoảng cách tấn công tính từ bạn tới tất cả các người chơi khác luôn được giảm 1 điểm (tương tự hiệu ứng của Ngựa Trắng Thuần Nông). Nếu mang Ngựa Trắng Thuần Nông, khoảng cách sẽ là -2.", "res://assets/ui/nguyen_canh_di.png", "nguyen_canh_di")
	_add_hero(85, "Nguyễn Biểu", "Đông A", 3, "Trinh Tiết", "Khi bạn là mục tiêu của lá Huyết Chiến, bạn có thể không ra lá Trảm mà không bị mất Máu; thay vào đó, kẻ phát động phải bỏ 1 lá bài trên tay.", "res://assets/ui/nguyen_bieu.png", "nguyen_bieu")
	_add_hero(86, "Lê Lợi", "Đông A", 4, "Khởi Nghĩa", "Khi bạn trang bị vũ khí Kiếm Thuận Thiên, mỗi đòn Trảm của bạn gây trúng đích sẽ gây thêm +1 điểm sát thương. Đầu lượt, nếu trên tay hoặc trang bị chưa có Kiếm Thuận Thiên, nếu Kiếm Thuận Thiên nằm trên chồng bài rút hoặc bài bỏ, thu lấy nó.", "res://assets/ui/le_loi.png", "le_loi")
	_add_hero(87, "Nguyễn Trãi", "Đông A", 3, "Bình Ngô", "Trong Giai đoạn Ra bài, bạn có thể bỏ 2 lá Cẩm Nang trên tay để chỉ định 1 người chơi phải bỏ toàn bộ bài trên tay xuống xấp bài bỏ.", "res://assets/ui/nguyen_trai.png", "nguyen_trai")
	_add_hero(88, "Lê Lai", "Đông A", 4, "Liều Thân", "Khi một người chơi khác nhận sát thương chí tử, bạn có thể tự giảm 1 Máu của mình để gánh toàn bộ sát thương đó thay cho mục tiêu.", "res://assets/ui/le_lai.png", "le_lai")
	_add_hero(89, "Trần Nguyên Hãn", "Đông A", 4, "Thủy Kế", "Bạn có thể sử dụng bất kỳ lá bài Trắng nào trên tay như một lá Cẩm Nang Giặc Tới.", "res://assets/ui/tran_nguyen_han.png", "tran_nguyen_han")
	_add_hero(90, "Lưu Nhân Chú", "Đông A", 4, "Tráng Tiết", "Khi bạn đánh ra lá Trảm - Thủy, đòn đánh này bỏ qua hoàn toàn các hiệu ứng phòng vệ từ các lá Áo Giáp của mục tiêu.", "res://assets/ui/luu_nhan_chu.png", "luu_nhan_chu")
	_add_hero(91, "Đinh Liệt", "Đông A", 4, "Thiết Kỵ", "Khi dùng Trảm nhắm vào mục tiêu đang gắn Chiến Mã (+1 Khoảng cách), bạn được quyền bỏ qua hiệu ứng tăng khoảng cách của lá ngựa đó.", "res://assets/ui/dinh_liet.png", "dinh_liet")
	_add_hero(92, "Phạm Văn Xảo", "Đông A", 3, "Trấn Tây", "Khi vùng trang bị của bạn hoàn toàn trống, mọi sát thương bạn phải nhận từ các đòn Trảm thường đều được giảm đi 1 điểm.", "res://assets/ui/pham_van_xao.png", "pham_van_xao")
	_add_hero(93, "Lê Sát", "Đông A", 4, "Dũng Tướng", "Bạn có thể sử dụng bất kỳ lá bài màu Đen nào trên tay như một lá Cẩm Nang Huyết Chiến.", "res://assets/ui/le_sat.png", "le_sat")
	_add_hero(94, "Lê Ngân", "Đông A", 3, "Mật Vũ", "Cuối lượt, bạn có thể đặt úp 1 lá bài trên tay vào khu vực riêng; khi bị nhắm bởi Trảm, bạn có thể lật lá bài này lên để tính như vừa đánh ra 1 lá Đỡ.", "res://assets/ui/le_ngan.png", "le_ngan")
	_add_hero(95, "Nguyễn Xí", "Đông A", 4, "Khuyển Đội", "Mỗi khi đòn Trảm của bạn gây sát thương thành công, bạn được rút ngẫu nhiên 1 lá bài trên tay của nạn nhân.", "res://assets/ui/nguyen_xi.png", "nguyen_xi")
	_add_hero(96, "Trịnh Khả", "Đông A", 4, "Bình Định", "Khi bạn sử dụng lá Vườn Không Nhà Trống lên mục tiêu, thay vì bạn chọn, nạn nhân phải đồng thời phải tự bỏ 1 lá bài trên tay và chọn phá hủy 1 lá bài trong vùng trang bị (nếu có), sau đó bạn rút 1 lá.", "res://assets/ui/trinh_kha.png", "trinh_kha")
	_add_hero(97, "Nguyễn Chích", "Đông A", 3, "Bồ Câu", "Tầm tác dụng của các lá Cẩm Nang do bạn sử dụng không bị giới hạn bởi khoảng cách bàn chơi.", "res://assets/ui/nguyen_chich.png", "nguyen_chich")
	_add_hero(98, "Bùi Bị", "Đông A", 4, "Dũng Hãn", "Khi bạn sử dụng Trảm nhắm vào mục tiêu có lượng Máu hiện tại nhiều hơn bạn, đòn Trảm đó không thể bị đối phương dùng lá Đỡ triệt tiêu.", "res://assets/ui/bui_bi.png", "bui_bi")
	_add_hero(99, "Lê Khôi", "Đông A", 4, "Khai Biên", "Mỗi khi bạn tiêu diệt thành công một người chơi khác, bạn lập tức được hồi 1 Máu và rút thêm 2 lá bài từ xấp bài rút.", "res://assets/ui/le_khoi.png", "le_khoi")
	_add_hero(100, "Nguyễn Nhữ Lãm", "Đông A", 4, "Trấn Ải", "Bạn hoàn toàn miễn nhiễm với các lá Cẩm Nang Trì Hoãn.", "res://assets/ui/nguyen_nhu_lam.png", "nguyen_nhu_lam")
	# ponytail: dùng ảnh đại diện chung cho đến khi có chân dung Âu Cơ.
	_add_hero(102, "Âu Cơ", "Hồng Bàng", 560, "Trăm Trứng", "", "res://assets/ui/game_avatar.png", "au_co")

func _add_hero(id: int, name: String, faction: String, hp: int, skill_name: String, skill_desc: String, avatar_path: String, slug: String, starting_hp: int = -1) -> void:
	var skills: Array = [{"id": "tram_trung" if id == 102 else skill_name.to_lower().replace(" ", "_"), "name": skill_name, "desc": skill_desc}]
	if id == 1:
		skills = [
			{"id": "che_no", "name": "Chế Nỏ", "desc": "Bạn có thể dùng bất kỳ lá bài Đen như lá trang bị Nỏ Thần Kim Quy. Khi sử dụng Nỏ Thần Kim Quy, bốc 1 lá bài."}
		]
	elif id == 2:
		skills = [
			{"id": "xa_thuan", "name": "Xạ Thuẫn", "desc": "Bạn mặc định tăng 2 tầm Ngựa công."},
			{"id": "phu_tran", "name": "Phù Trấn", "desc": "Khi bạn sử dụng Trảm mà không đeo vũ khí, bạn được rút 3 lá bài. Bạn có thể đổi vũ khí lấy lá mới."}
		]
	elif id == 3:
		skills = [
			{"id": "hich_nghia", "name": "Hịch Nghĩa", "desc": "Mỗi khi có người mất máu, bạn tự mất 1 máu và rút 3 lá. Khi máu của bạn về 0, bạn có thể chọn hồi lên đến 4 máu và mất kỹ năng này, đổi lại, giới hạn trữ bài của bạn vĩnh viễn là 4."},
			{"id": "uat_khi", "name": "Uất Khí", "desc": "Khi bạn tử trận, chọn tối đa 2 người, mỗi người trong họ được hồi 1 máu và rút 2 lá bài."}
		]
	elif id == 4:
		skills = [
			{"id": "trieu_dang", "name": "Triều Dâng", "desc": "Một lần mỗi lượt, chỉ định hủy 1 lá trang bị của 1 người khác."},
			{"id": "lap_lang", "name": "Lập Làng", "desc": "Cuối lượt, nếu bạn không gây sát thương, bạn rút 2 lá bài, nếu bạn gây sát thương, rút số lượng lá bài bằng số sát thương đã gây trong lượt."}
		]
	elif id == 5:
		skills = [
			{"id": "dung_nu", "name": "Dũng Nữ", "desc": "Đòn Trảm của bạn khiến mục tiêu phải đánh ra 2 lá Đỡ mới có thể triệt tiêu nếu mục tiêu có lượng Máu hiện tại nhiều hơn bạn."},
			{"id": "thu_muc", "name": "Thủ Mục", "desc": "Trước khi nhận sát thương từ lá Trảm, bạn có thể bỏ 1 lá bài Đỏ hoặc bài Trắng trên tay để khiến đòn Trảm đó bị giảm đi 1 điểm sát thương."}
		]
	elif id == 6:
		skills = [
			{"id": "trinh_liet", "name": "Trinh Liệt", "desc": "Mỗi khi chịu sát thương từ đòn Trảm, bạn được rút 1 lá bài trong vùng chơi của nguồn gây sát thương."},
			{"id": "bat_na", "name": "Bát Nạ", "desc": "Trong giai đoạn ra bài giới hạn một lần, bạn có thể dùng 1 lá bài như 1 lá Trảm thường không tính vào giới hạn sử dụng Trảm trong lượt. Nếu đó là lá cơ bản, bạn rút 1 lá; nếu đó là lá Cẩm Nang, bạn hủy 1 lá của mục tiêu trước khi Trảm có tác dụng; nếu đó là lá Vũ khí, Trảm này không giới hạn khoảng cách; nếu đó là lá Giáp, Trảm này bỏ qua Giáp mục tiêu."}
		]
	elif id == 7:
		skills = [
			{"id": "tien_phong", "name": "Tiên Phong", "desc": "Trong lượt chơi đầu tiên của bạn, bạn được rút thêm 2 lá bài và không bị giới hạn lượt dùng Trảm trong lượt này. Trong lượt này, nếu bạn có ít hơn 3 lá Trảm trong tay, Trảm của bạn không thể Né, nếu bạn có nhiều hơn hoặc bằng 3 Trảm trong tay, bạn rút 1 lá."},
			{"id": "tran_tien", "name": "Trận Tiền", "desc": "Khi bạn hạ gục 1 người, bạn được chọn rút 2 lá hoặc hồi 1 máu."}
		]
	elif id == 8:
		skills = [
			{"id": "khoi_binh", "name": "Khởi Binh", "desc": "Khi một nhân vật dùng Trảm gây sát thương, bạn có thể cho bạn và người gây sát thương rút 1 lá bài, nếu bạn rút ra là bài Đỏ, bạn tiếp tục được rút 1 lá bài cho đến khi ra lá bài màu khác."},
			{"id": "huynh_truong", "name": "Huynh Trưởng", "desc": "Khi bạn mất máu, bạn có thể chuyển 1 lá bài trên tay cho người khác, sau đó rút 2 lá."}
		]
	elif id == 9:
		skills = [
			{"id": "chien_tuong", "name": "Chiến Tượng", "desc": "Mặc định bạn mang ngựa +1 (không thể bị hủy, nếu trang bị thêm ngựa +1 sẽ là +2). Khi có trang bị trên ô Ngựa, sát thương gây ra bởi Trảm +1."},
			{"id": "oai_nhuoc", "name": "Oai Nhược", "desc": "Mỗi khi bạn đánh ra 1 lá Trảm - Hỏa hoặc Trảm - Thủy, đối phương phải bỏ 1 lá bài trên tay trước khi đánh ra lá Đỡ."}
		]
	elif id == 10:
		skills = [
			{"id": "dung_nuoc", "name": "Dựng Nước", "desc": "Đầu Giai đoạn Rút bài, bạn có thể bỏ qua việc rút bài để hồi 1 Máu và thu ngẫu nhiên 1 lá bài Đỏ từ xấp bài bỏ vào tay nếu có."},
			{"id": "xung_de", "name": "Xưng Đế", "desc": "Khi bạn không bị thương, cuối lượt, bạn rút 2 lá bài."}
		]
	elif id == 11:
		skills = [
			{"id": "tung_nghia", "name": "Tùng Nghĩa", "desc": "Khi vùng trang bị của bạn có ít nhất 1 lá Chiến Mã hoặc Áo Giáp, cuối lượt, bạn được rút 1 lá và giới hạn trữ bài +1."},
			{"id": "trung_kien", "name": "Trung Kiên", "desc": "Khi một người sắp vào trạng thái tử trận, bạn có thể tự giảm 1 Máu để giúp người đó hồi đến 1 máu. Sau đó, bạn rút 3 lá bài."}
		]
	elif id == 12:
		skills = [
			{"id": "han_lam", "name": "Hán Lâm", "desc": "Mỗi khi bạn dùng thành công một lá Bài Cẩm Nang, bạn được xem lá bài trên cùng của xấp bài rút và có quyền chọn để nguyên hay đặt xuống đáy, sau đó rút 1 lá."},
			{"id": "van_sach", "name": "Văn Sách", "desc": "Sau khi bạn sử dụng lá bài Cẩm Nang thứ hai trong lượt, bạn có thể bỏ 1 lá bài trên tay để rút 1 lá hoặc coi như là sử dụng lại lá cẩm nang gần nhất vừa sử dụng."}
		]
	elif id == 13:
		skills = [
			{"id": "tran_nam", "name": "Trấn Nam", "desc": "Bạn dùng Trảm thường Đen hoặc Vàng, mục tiêu không thể Đỡ."},
			{"id": "hoa_dan", "name": "Hóa Dân", "desc": "Cuối lượt của bạn, nếu bạn đang đeo trang bị Áo Giáp, bạn có thể bỏ 1 trang bị bất kỳ để hồi 1 máu."}
		]
	elif id == 14:
		skills = [
			{"id": "da_trach", "name": "Dạ Trạch", "desc": "Khi bạn không còn lá bài nào trên tay, bạn không thể trở thành mục tiêu của các đòn Trảm. Đầu lượt, nếu trên tay bạn không có bài, bạn được rút thêm 1 lá. Cuối lượt, nếu trên tay bạn có bài, bạn có thể bỏ thêm 1 lá nếu muốn."},
			{"id": "no_dinh", "name": "Nỏ Đỉnh", "desc": "Đòn Trảm của bạn đánh ra có Tầm đánh không giới hạn khi bạn có số Máu bé hơn hoặc bằng 2."}
		]
	elif id == 15:
		skills = [
			{"id": "phuc_ho", "name": "Phục Hổ", "desc": "Khi bạn sử dụng lá Huyết Chiến hoặc bị người khác chỉ định bởi Huyết Chiến, đối phương phải ra 2 lá Trảm cho mỗi lần đáp trả."},
			{"id": "an_dan", "name": "An Dân", "desc": "Đầu lượt, bạn có thể chọn bỏ qua việc rút bài để di chuyển 1 lá Cẩm Nang Trì Hoãn đang đặt lên người bất kỳ sang người khác. Nếu làm vậy, sau khi thao tác xong, bạn có thể chọn 1 mục tiêu xem như sử dụng 1 lá Huyết Chiến lên họ."}
		]
	elif id == 16:
		skills = [
			{"id": "luc_dich", "name": "Lực Địch", "desc": "Bạn có thể trang bị tối đa 2 lá Vũ Khí cùng lúc trên vùng trang bị của mình, tầm đánh và kỹ năng trang bị được cộng dồn. Giai đoạn Rút bài, bạn được rút thêm X lá (X là số ô Trang bị bạn chưa mang, tối đa 4)."},
			{"id": "hung_suc", "name": "Hùng Sức", "desc": "Giai đoạn ra bài, giới hạn 1 lần, bạn có thể bỏ 1 lá Vũ Khí để gây 1 sát thương lên 1 mục tiêu trong Tầm đánh 1, sau đó rút 1 lá."}
		]
	elif id == 17:
		skills = [
			{"id": "van_an", "name": "Vạn An", "desc": "Giới hạn mỗi lượt 2 lần, bạn có thể dùng 2 lá bài bất kỳ trên tay để xem như sử dụng lá Cẩm Nang Bãi Cọc Bạch Đằng. Lần đầu sử dụng trong lượt, rút 1 lá bài."},
			{"id": "de_nghiep", "name": "Đế Nghiệp", "desc": "Mỗi khi bạn gây sát thương đơn mục tiêu bằng Cẩm Nang, bạn rút 1 lá bài."}
		]
	elif id == 18:
		skills = [
			{"id": "khoan_gian", "name": "Khoan Giản", "desc": "Sau giai đoạn Bỏ bài, bạn được rút X lá, giới hạn trữ bài +X (X là một nửa số trang bị bạn đang mang, làm tròn lên)."},
			{"id": "chinh_thong", "name": "Chính Thống", "desc": "Đầu lượt của bạn, bạn có thể chọn 1 người chơi khác; người đó phải chuyển 1 lá bài trên tay cho bạn hoặc lộ diện toàn bộ bài trên tay."}
		]
	elif id == 19:
		skills = [
			{"id": "khoan_hoa", "name": "Khoan Hòa", "desc": "Cuối lượt của bạn, bạn rút 1 lá bài, sau đó bạn chọn tối đa 2 người chơi khác, mỗi người trong số họ rút 1 lá bài."},
			{"id": "cai_cach", "name": "Cải Cách", "desc": "Trong Giai đoạn Ra bài, giới hạn 1 lần, bạn có thể đổi 2 lá bài lấy 2 lá bài mới."}
		]
	elif id == 20:
		skills = [
			{"id": "nghia_tu", "name": "Nghĩa Tử", "desc": "Khi một người chơi khác nhận sát thương, bạn có thể bỏ 1 lá trên tay để chịu thay họ 1 sát thương, sau đó rút 3 lá bài."},
			{"id": "duong_binh", "name": "Dưỡng Binh", "desc": "Cuối lượt của mỗi nhân vật khác, nếu không ai nhận sát thương, bạn rút 2 lá."}
		]
	elif id == 21:
		skills = [
			{"id": "nghich_y", "name": "Nghịch Ý", "desc": "Khi trở thành mục tiêu của đòn Trảm, bạn có thể bỏ 1 lá bài trên tay để chuyển mục tiêu của đòn Trảm đó sang 1 người chơi khác trong tầm đánh của bạn."},
			{"id": "dan_cau", "name": "Dẫn Cầu", "desc": "Trong Giai đoạn Ra bài giới hạn 1 lần, bạn có thể trao 1 lá bài trên tay cho người khác để ép họ phải đánh ra 1 lá Trảm nhắm vào 1 mục tiêu do bạn chỉ định, nếu họ không đánh hoặc không thể đánh, bạn cướp 2 lá trong vùng chơi của họ."}
		]
	elif id == 22:
		skills = [
			{"id": "thuy_chien", "name": "Thủy Chiến", "desc": "Bạn có thể dùng bất kỳ lá bài Trắng hoặc bài Vàng như một lá Bãi Cọc Bạch Đằng; bạn không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng."},
			{"id": "coc_ngam", "name": "Cọc Ngầm", "desc": "Bạn có thể dùng lá bài Đen bất kỳ như Trảm Thủy. Khi đòn Trảm Thủy của bạn gây sát thương lên mục tiêu đang bị Cẩm Nang Bãi Cọc Bạch Đằng, sát thương đó được tăng thêm +1."}
		]
	elif id == 23:
		skills = [
			{"id": "doat_vi", "name": "Đoạt Vị", "desc": "Khi có người chơi bị tiêu diệt, bạn thu lấy toàn bộ số bài trên tay và vùng trang bị của nạn nhân."},
			{"id": "xung_vuong", "name": "Xưng Vương", "desc": "Giai đoạn Rút bài, nếu bạn là một trong những người có nhiều bài trên tay nhất, bạn được rút thêm 1 lá bài. Nếu bạn là một trong những người có ít bài trên tay nhất, bạn chọn tối đa 2 người, yêu cầu họ tự bỏ 1 lá trên tay hoặc trang bị."}
		]
	elif id == 24:
		skills = [
			{"id": "thien_cam", "name": "Thiên Cảm", "desc": "Khi lượng Máu hiện tại của bạn từ 1 trở xuống, bạn không thể bị đặt các lá Cẩm Nang Trì Hoãn, các lá Cẩm Nang Trì Hoãn đang trên người bạn đi vào xấp bài bỏ. Bạn có thể đổi lá Cẩm Nang Trì Hoãn trên tay thành 2 lá mới."},
			{"id": "an_tich", "name": "Ẩn Tích", "desc": "Cuối lượt của mình, nếu không gây sát thương trong lượt và chưa có “Ẩn”, bạn được đặt 1 lá bài trên tay úp xuống, gọi là “Ẩn”; khi cần dùng Đỡ, có thể bỏ lá “Ẩn” ra, xem như vừa dùng 1 lá Đỡ."}
		]
	elif id == 25:
		skills = [
			{"id": "nam_tan", "name": "Nam Tấn", "desc": "Khi bạn sử dụng Trảm, rút 1 lá."},
			{"id": "binh_san", "name": "Bình Sạn", "desc": "Trong Giai đoạn Ra bài, bạn có thể bỏ 1 lá trang bị để hủy 1 lá bài trong vùng chơi của 1 mục tiêu, sau đó, rút 1 lá."}
		]
	elif id == 26:
		skills = [
			{"id": "cat_cu", "name": "Cát Cứ", "desc": "Mỗi khi người khác sử dụng cẩm nang không trì hoãn và đơn mục tiêu, bạn rút 1 lá bài."},
			{"id": "co_thu", "name": "Cố Thủ", "desc": "Khi bạn có trang bị trên ô Áo Giáp, khoảng cách phòng thủ của bạn đối với tất cả người chơi khác +1."}
		]
	elif id == 27:
		skills = [
			{"id": "hoi_ho", "name": "Hồi Hồ", "desc": "Nếu trong lượt của mình bạn không sử dụng lá Trảm nào, sát thương đầu tiên bạn nhận cho tới lượt kế tiếp của bạn được giảm đi 1 điểm."},
			{"id": "phong_duyen", "name": "Phòng Duyện", "desc": "Nếu đang mất máu, cuối lượt bạn lật xem 6 lá trên cùng và chọn lấy những lá khác màu nhau."}
		]
	elif id == 28:
		skills = [
			{"id": "liet_chien", "name": "Liệt Chiến", "desc": "Khi tham gia vào lá Huyết Chiến, nếu bạn là người chiến thắng, hồi 1 Máu. Nếu không thắng, rút 1 lá."},
			{"id": "tay_phu", "name": "Tây Phu", "desc": "Bạn có thể dùng 2 lá trên tay để xem như sử dụng 1 lá Cẩm Nang Huyết Chiến nhắm vào mục tiêu bất kỳ."}
		]
	elif id == 29:
		skills = [
			{"id": "te_giang", "name": "Tế Giang", "desc": "Khi dùng Trảm nhắm vào mục tiêu không trang bị lá Chiến Mã, Tầm đánh của bạn tính là không giới hạn khoảng cách."},
			{"id": "uu_thiep", "name": "Ưu Thiếp", "desc": "Khi bạn sử dụng Trảm, có thể cướp 1 lá của mục tiêu trước khi nó có tác dụng."}
		]
	elif id == 30:
		skills = [
			{"id": "thu_phuc", "name": "Thu Phục", "desc": "Hai lần mỗi lượt, Khi bạn sử dụng lá bài Cẩm Nang thành công, bạn có thể chỉ định 1 người chơi có số Máu không ít hơn bạn phải đưa cho bạn 1 lá bài ngẫu nhiên trên tay."},
			{"id": "van_thang", "name": "Vạn Thắng", "desc": "Khi bạn tiêu diệt thành công 1 người, bạn rút 2 lá. Nếu đó là một trong 12 Sứ Quân, bạn hồi 1 máu."}
		]
	elif id == 31:
		skills = [
			{"id": "tru_quan", "name": "Trữ Quân", "desc": "Đầu Giai đoạn Rút bài, bạn có thể tự giảm 1 Máu để được rút thêm 3 lá bài."},
			{"id": "cot_kinh", "name": "Cột Kinh", "desc": "Mỗi khi máu của bạn giảm vì bất cứ lý do gì, bạn có thể chọn 1 người chơi khác; người đó phải bỏ 1 lá bài trên tay."}
		]
	elif id == 32:
		skills = [
			{"id": "trung_tiet", "name": "Trung Tiết", "desc": "Khi có người vào trạng thái Cận Tử mà không phải bạn, bạn rút 3 lá bài, nếu người Cận Tử sống sót, bạn rút thêm 1 lá."},
			{"id": "can_ve", "name": "Cận Vệ", "desc": "Khi có người bị tấn công bởi Trảm, bạn có thể rút 2 lá bài, nếu bạn làm vậy, mục tiêu bị Trảm thay đổi thành bạn."}
		]
	elif id == 33:
		skills = [
			{"id": "dinh_quoc", "name": "Định Quốc", "desc": "Bạn có thể dùng bất kỳ lá bài màu đen như lá Huyết Chiến."},
			{"id": "tan_trung", "name": "Tận Trung", "desc": "Tối đa 2 lần 1 lượt, sau khi bạn Huyết Chiến xong, bạn rút 1 lá bài."}
		]
	elif id == 34:
		skills = [
			{"id": "bao_lam", "name": "Bao Lăm", "desc": "Mỗi khi có người hồi máu, bạn rút 1 lá cho mỗi máu được hồi."},
			{"id": "tran_thu", "name": "Trấn Thủ", "desc": "Khi bạn bị đánh bởi Trảm, bạn có thể bỏ 1 lá bài trang bị để xem như vừa ra 1 lá Đỡ."}
		]
	elif id == 35:
		skills = [
			{"id": "pha_tong", "name": "Phá Tống", "desc": "Khi đánh ra lá Trảm, bạn có thể bỏ thêm 1 lá bài ít điểm hơn trên tay để đòn Trảm đó không thể bị đối phương dùng Đỡ triệt tiêu."},
			{"id": "than_chinh_le_hoan", "name": "Thân Chinh", "desc": "Khi bạn gây sát thương lên mục tiêu không trang bị Áo Giáp hoặc Ngựa +, họ phải chọn giữa việc chịu thêm 1 điểm sát thương hoặc đưa cho bạn 1 lá bài trên tay."}
		]
	elif id == 36:
		skills = [
			{"id": "trao_bao", "name": "Trao Bào", "desc": "Trong Giai đoạn Ra bài, bạn có thể chuyển 1 lá bài trang bị từ tay hoặc vùng trang bị của mình cho người chơi khác, người đó có thể chọn có muốn đeo nó ngay hay không. Sau đó, người đó hồi 1 Máu và bạn được rút 1 lá."},
			{"id": "nhiep_chinh", "name": "Nhiếp Chính", "desc": "Khi một người khác nhận sát thương, bạn có thể chọn 1 người khác để đấu điểm, nếu bạn thắng, bạn được chọn 1 người đang mất máu hồi 1 máu."}
		]
	elif id == 37:
		skills = [
			{"id": "bao_no", "name": "Bạo Nộ", "desc": "Bạn có thể sử dụng lá Hủ Rượu không giới hạn số lần trong một lượt, sát thương được cộng dồn; cuối lượt nếu không gây sát thương cho ai và số máu của bạn là một trong những người nhiều máu nhất, bạn tự mất 1 Máu và rút 2 lá."},
			{"id": "trac_lac", "name": "Trác Lạc", "desc": "Khi bạn có <= 2 Máu, mọi lá bài màu Đen trên tay bạn có thể xem như lá Hủ Rượu."},
			{"id": "ngoa_trieu", "name": "Ngọa Triều", "desc": "Khi bạn ở mức 1 Máu, bạn không thể bị chỉ định bởi các lá Cẩm Nang thông thường không gây sát thương."}
		]
	elif id == 38:
		skills = [
			{"id": "pho_ta", "name": "Phò Tá", "desc": "Trong Giai đoạn Rút bài, bạn có thể cho 1 người chơi khác rút bài, thay vì bản thân. Nếu làm vậy, bạn được rút 1 lá bài."},
			{"id": "muu_dinh", "name": "Mưu Định", "desc": "Giới hạn 1 lần mỗi lượt, bạn có thể xem trước 2 lá bài đầu xấp rút và trao 1 lá cho một người, lá còn lại trả lại đầu xấp rút."}
		]
	elif id == 39:
		skills = [
			{"id": "doi_do", "name": "Dời Đô", "desc": "Trong Giai đoạn Ra bài, giới hạn 1 lần, bạn có thể bỏ toàn bộ bài trên tay để rút lại số lượng lá bài tương đương +1 lá từ xấp rút. Sau đó, bạn có thể chọn tối đa 4 người, họ được rút 1 lá bài."},
			{"id": "thai_binh_ly_cong_uan", "name": "Thái Bình", "desc": "Đầu Giai đoạn Rút bài của bạn, nếu trên bàn không có người chơi nào mất từ 2 Máu trở lên, bạn được rút thêm 2 lá bài và giới hạn trữ bài được tăng thêm 2 lá."}
		]
	elif id == 40:
		skills = [
			{"id": "than_chinh_ly_phat_ma", "name": "Thân Chinh", "desc": "Khi bạn lần đầu dùng Trảm gây sát thương thành công cho mục tiêu trong lượt, bạn được quyền đánh thêm 1 lá Trảm nữa trong lượt đó. Và bạn có thể dùng bất cứ lá gì trên tay như lá Trảm thường."},
			{"id": "phat_cham", "name": "Phạt Chăm", "desc": "Một lần mỗi lượt, nếu bạn gây ít nhất 2 sát thương trong giai đoạn ra bài, bạn được hồi 1 Máu."}
		]
	elif id == 41:
		skills = [
			{"id": "dai_viet", "name": "Đại Việt", "desc": "Đầu lượt, bạn chọn 1 màu bài; trong lượt đó, mỗi khi bạn đánh ra 1 lá bài có màu đã chọn, bạn lập tức được rút 1 lá bài."},
			{"id": "thu_phap", "name": "Thủ Pháp", "desc": "Cuối lượt, nếu bạn đã đánh ra ít nhất 3 màu bài, rút 3 lá sau đó bỏ 1 lá."}
		]
	elif id == 42:
		skills = [
			{"id": "can_gian", "name": "Can Gián", "desc": "Khi bất kỳ người chơi nào bị đặt Cẩm Nang Trì Hoãn, bạn có thể ngay lập tức bỏ 1 lá bài màu Đỏ trên tay để hủy bỏ hoàn toàn lá Cẩm Nang đó."},
			{"id": "dinh_trieu", "name": "Định Triều", "desc": "Mỗi lượt 1 lần, trong giai đoạn ra bài, bạn có thể đưa 1 lá Bài Cẩm Nang trên tay cho 1 người khác, sau đó rút 1 lá."}
		]
	elif id == 43:
		skills = [
			{"id": "nhiep_chinh_y_lan", "name": "Nhiếp Chính", "desc": "Giai đoạn Rút bài, số lá rút của bạn +1. Trong lượt, bạn có thể tặng 1 lá bài trên tay cho người khác."},
			{"id": "khuyen_nong", "name": "Khuyến Nông", "desc": "Mỗi khi có người hồi máu, bạn có thể cho người đó cùng bạn, mỗi người rút 1 lá bài."}
		]
	elif id == 44:
		skills = [
			{"id": "tho_binh", "name": "Thổ Binh", "desc": "Khi tấn công mục tiêu ở Khoảng cách <=2, đòn Trảm của bạn không thể bị vô hiệu hóa bởi các lá Đỡ có giá trị từ 0->5."},
			{"id": "son_chien", "name": "Sơn Chiến", "desc": "Bạn có thể sử dụng bất cứ lá Trang Bị nào như Trảm Hỏa."}
		]
	elif id == 45:
		skills = [
			{"id": "dong_phuc", "name": "Động Phục", "desc": "Mỗi khi bạn chịu sát thương, bạn rút 2 lá bài, nếu không có lá cơ bản trong đó, bạn rút thêm 1 lá."},
			{"id": "pho_vuong", "name": "Phò Vương", "desc": "Bạn xem như đang mang ngựa (+) và (-) khi số lượng trang bị của bạn là một trong những người nhiều nhất bàn."}
		]
	elif id == 46:
		skills = [
			{"id": "thiet_dien", "name": "Thiết Diện", "desc": "Bạn miễn nhiễm hoàn toàn với Vườn Không Nhà Trống và Đột Kích Trộm Lương."},
			{"id": "thang_moc", "name": "Thang Mộc", "desc": "Cuối lượt của mỗi người chơi khác, bạn có thể rút 2 lá bài, sau đó xem như tự sử dụng 1 lá Cẩm Nang Trì Hoãn tùy chọn chưa có trên bản thân lên chính bản thân."},
			{"id": "giai_ach", "name": "Giải Ách", "desc": "Mỗi khi bạn thoát khỏi 1 lá Cẩm Nang Trì Hoãn, bạn được rút 1 lá bài."}
		]
	elif id == 47:
		skills = [
			{"id": "tien_thoai", "name": "Tiến Thoái", "desc": "Bạn có thể sử dụng lá Trảm như lá Đỡ, và sử dụng lá Đỡ như lá Trảm."},
			{"id": "nam_quoc_son_ha", "name": "Nam Quốc Sơn Hà", "desc": "Khi bạn gây sát thương, bạn có thể chọn tùy ý số lượng người, họ tăng 1 tầm đánh trong vòng 1 lượt."}
		]
	elif id == 48:
		skills = [
			{"id": "khai_sang", "name": "Khai Sáng", "desc": "Mỗi lần 1 lượt, khi bạn lắp một lá bài Vũ Khí hoặc Áo Giáp vào vùng trang bị của mình, bạn được hồi ngay 1 Máu."},
			{"id": "cuong_ky", "name": "Cương Kỷ", "desc": "Đầu lượt, bạn được rút thêm 1 lá, nếu lá đó có giá trị từ 0-5, bạn rút thêm 1 lá trong giai đoạn rút bài. Nếu bạn đang trang bị cả Áo Giáp và Vũ Khí, cuối lượt, bạn được rút 1 lá."}
		]
	elif id == 49:
		skills = [
			{"id": "chuyen_che", "name": "Chuyên Chế", "desc": "Trong Giai đoạn Ra bài, bạn có thể bỏ 1 lá bài trên tay để chỉ định hủy 1 lá trang bị của người khác đang đeo trang bị; người đó phải ra 1 lá Trảm hoặc tự mất 1 Máu."},
			{"id": "doat_quyen", "name": "Đoạt Quyền", "desc": "Mỗi khi một người chơi bị hạ gục, bạn được thu lấy 1 lá trang bị của người đó đặt vào vùng trang bị của mình."}
		]
	elif id == 50:
		skills = [
			{"id": "ap_phu", "name": "Ấp Phụ", "desc": "Khi bạn bị mất Máu do hành động của người chơi khác, bạn rút 1 lá và lấy 1 lá Trảm từ xấp bài bỏ vào tay (nếu có)."},
			{"id": "bon_phan", "name": "Bổn Phận", "desc": "Cuối lượt, bạn có thể trao 1 lá cho người chơi khác, sau đó lật 1 lá trên cùng bộ bài, nếu nó lớn hơn 5, bạn rút 3 lá bài, nếu nhỏ hơn 3 bạn hồi 1 máu (nếu có thể)."}
		]
	elif id == 51:
		skills = [
			{"id": "hoi_nghi", "name": "Hội Nghị", "desc": "Khi bạn hoặc người chơi khác sử dụng lá Mở Kho Cứu Tế, bạn được chỉ định tùy ý số người, bạn và họ rút thêm 1 lá bài."},
			{"id": "dien_hong", "name": "Diên Hồng", "desc": "Trong Giai đoạn Ra bài, bạn có thể bỏ 1 lá Cẩm Nang để tăng +1 sát thương cho đòn Trảm kế tiếp của một người khác bạn chỉ định. Sau đó, xem như bạn vừa sử dụng 1 lá Mở Kho Cứu Tế."}
		]
	elif id == 52:
		skills = [
			{"id": "thien_tam", "name": "Thiền Tâm", "desc": "Khi rơi vào trạng thái Cận Tử, bạn có thể bỏ 2 lá bài trên tay để tự hồi phục 1 Máu."},
			{"id": "truc_lam", "name": "Trúc Lâm", "desc": "Cuối lượt của bạn: 1. Nếu bài trên tay của bạn là một trong những người ít nhất trên sân, 2. Không có lá bài nào trên tay gây được sát thương, 3. Không đeo vũ khí và chiến mã, cứ mỗi mục thỏa mãn, bạn rút 1 lá bài."}
		]
	elif id == 53:
		skills = [
			{"id": "hich_tuong", "name": "Hịch Tướng", "desc": "Một lần trong lượt của bạn, mỗi người chơi, kể cả bạn, có thể bỏ tùy ý số lá Trảm. Bạn rút 1 lá cho mỗi lá Trảm được bỏ. Mỗi người khác rút 1 lá cho mỗi lá Trảm thuộc tính chính họ bỏ."},
			{"id": "van_kiep", "name": "Vạn Kiếp", "desc": "Đòn Trảm của bạn đánh ra có thể chỉ định tối đa 2 mục tiêu cùng lúc nếu bạn có trang bị Vũ Khí."}
		]
	elif id == 54:
		skills = [
			{"id": "thai_binh", "name": "Thái Bình", "desc": "Cuối lượt của bạn, nếu bạn không sử dụng bất kỳ lá Trảm nào trong lượt đó, bạn có thể lấy 1 lá Áo Giáp hoặc Chiến Mã từ xấp bài bỏ gắn trực tiếp vào vùng trang bị của mình."},
			{"id": "thuong_tuong", "name": "Thượng Tướng", "desc": "Khi bạn có cả Ngựa Công và Ngựa Thủ, tầm đánh của bạn là vô hạn và Trảm của bạn không thể Đỡ."}
		]
	elif id == 55:
		skills = [
			{"id": "dong_hoa", "name": "Đồng Hóa", "desc": "Khi trở thành mục tiêu của Huyết Chiến hoặc Đột Kích Trộm Lương, bạn có thể đổi 1 lá bài trên tay của mình với 1 lá bài ngẫu nhiên trên tay kẻ phát động trước khi giải quyết hiệu ứng, sau đó rút 1 lá."},
			{"id": "bon_toc", "name": "Bổn Tộc", "desc": "Trong mỗi giai đoạn ra bài của bạn, mỗi mục tiêu chỉ được chọn 1 lần. Bạn có thể xem bài trên tay một người khác trong tầm ngựa 1 và lấy 1 lá. Nếu lấy Bánh Chưng, bạn phải trả họ 3 lá trên tay. Nếu có ít hơn 3 lá, bạn đưa toàn bộ bài trên tay."}
		]
	elif id == 56:
		skills = [
			{"id": "pha_cuong_dich", "name": "Phá Cường Địch", "desc": "Trong lượt, nếu vùng trang bị của bạn chưa gắn Vũ Khí, đòn Trảm đầu tiên bạn đánh ra sẽ gây thêm +1 sát thương nếu trúng đích."},
			{"id": "cam_lac", "name": "Cam Lạc", "desc": "Mỗi khi bạn sử dụng hoặc mất một lá bài màu vàng, bạn rút 1 lá. Nếu lá vừa rút là Trang bị, bạn rút thêm 1 lá."}
		]
	elif id == 57:
		skills = [
			{"id": "bao_quoc", "name": "Bảo Quốc", "desc": "Mỗi khi có người bị hạ gục, bạn phải chọn một người còn sống. Người đó bỏ toàn bộ bài trên tay, trong vùng phán xét và vùng trang bị, rồi hồi 1 máu. Nếu người bị hạ gục là bạn, người được chọn không hồi máu."},
			{"id": "quy_nam", "name": "Quỷ Nam", "desc": "Sát thương bạn gây ra bằng đòn Trảm không thể bị giảm trừ."}
		]
	elif id == 58:
		skills = [
			{"id": "doat_luong", "name": "Đoạt Lương", "desc": "Khi bạn sử dụng thành công lá Cắt Đường Lương lên mục tiêu bất kỳ, bạn lập tức được rút 2 lá bài từ xấp rút."},
			{"id": "van_don", "name": "Vân Đồn", "desc": "Trong giai đoạn ra bài của bạn, tối đa 2 lần mỗi lượt, bạn có thể dùng 1 lá Trang bị như Cắt Đường Lương, sau đó rút 1 lá."}
		]
	elif id == 59:
		skills = [
			{"id": "phuc_kich", "name": "Phục Kích", "desc": "Mỗi lượt 1 lần, bạn có thể dùng bất kỳ lá bài màu Đen nào trên tay như một lá Cẩm Nang Đột Kích Trộm Lương."},
			{"id": "dan_phu", "name": "Đan Phụ", "desc": "Khi bạn đâm Trảm thành công sau khi sử dụng Đột Kích Trộm Lương trong cùng 1 lượt, đòn Trảm đó gây thêm +1 sát thương."}
		]
	elif id == 60:
		skills = [
			{"id": "thau_thuy", "name": "Thấu Thủy", "desc": "Bạn miễn nhiễm hoàn toàn với sát thương từ lá Bãi Cọc Bạch Đằng. Bạn có thể dùng bất kỳ lá Trảm nào như một lá Trảm - Thủy."},
			{"id": "truc_thuyen", "name": "Trực Thuyền", "desc": "Mỗi khi đánh ra lá Trảm - Thủy trúng đích, bạn có thể phá hủy 1 lá trang bị của nạn nhân."}
		]
	var h = {
		"id": id,
		"name": name,
		"faction": faction,
		"maxHp": hp,
		"starting_hp": starting_hp if starting_hp > 0 else hp,
		"startingHp": starting_hp if starting_hp > 0 else hp,
		"hp": starting_hp if starting_hp > 0 else hp,
		"skills": skills,
		"avatarPath": avatar_path,
		"slug": slug
	}
	var v11_key := name.strip_edges()
	if V11SkillTexts.BY_NAME.has(v11_key):
		var v11_meta: Dictionary = V11SkillTexts.BY_NAME[v11_key]
		var v11_skills: Array = []
		var raw_v11_skills: Array = v11_meta.get("skills", [])
		for idx_s in range(raw_v11_skills.size()):
			var sk_d: Dictionary = raw_v11_skills[idx_s]
			var sk_id := str(skills[idx_s].get("id", "")) if idx_s < skills.size() else str(sk_d.get("name", "")).to_lower().replace(" ", "_")
			v11_skills.append({"id": sk_id, "name": str(sk_d.get("name", "")), "desc": str(sk_d.get("desc", "")), "origin": str(sk_d.get("origin", ""))})
		if not v11_skills.is_empty():
			h["skills"] = v11_skills
		h["trait"] = str(v11_meta.get("trait", ""))
		h["origin"] = str(v11_meta.get("origin", ""))
	hero_dict[id] = h
	all_heroes.append(h)

static func get_faction_full_name(faction: String) -> String:
	match faction:
		"Hồng Bàng": return "Hồng Bàng"
		"Thăng Long": return "Thăng Long"
		"Đông A": return "Đông A"
		"Đại Nam": return "Đại Nam"
		_: return faction

static func get_faction_color(faction: String) -> Color:
	match faction:
		"Hồng Bàng": return Color(0.15, 0.85, 0.55, 1.0)
		"Thăng Long": return Color(0.15, 0.75, 0.95, 1.0)
		"Đông A": return Color(0.95, 0.45, 0.2, 1.0)
		"Đại Nam": return Color(0.95, 0.4, 0.65, 1.0)
		_: return Color(0.85, 0.85, 0.85, 1.0)

const FEMALE_HERO_IDS: Array[int] = [4, 5, 6, 7, 9, 36, 43, 102]
const FEMALE_HERO_NAMES := [
	"lê chân", "thánh thiên", "vũ thị thục", "nàng nội", "triệu thị trinh", "bà triệu", "dương vân nga", "ỷ lan"
]
const FEMALE_HERO_SLUGS := [
	"le_chan", "thanh_thien", "bat_nan", "nang_noi", "ba_trieu", "duong_van_nga", "y_lan"
]

func is_female_hero(hero_identifier) -> bool:
	if hero_identifier is int:
		return int(hero_identifier) in FEMALE_HERO_IDS
	elif hero_identifier is String:
		var s = str(hero_identifier).to_lower().strip_edges()
		if s in FEMALE_HERO_NAMES or s in FEMALE_HERO_SLUGS:
			return true
		for hid in FEMALE_HERO_IDS:
			if str(hid) == s or ("hero_" + str(hid)) == s:
				return true
		if hero_dict.has(hero_identifier):
			return int(hero_dict[hero_identifier].get("id", -1)) in FEMALE_HERO_IDS
	elif hero_identifier is Dictionary:
		var hid = int(hero_identifier.get("id", hero_identifier.get("hero_id", -1)))
		if hid in FEMALE_HERO_IDS:
			return true
		var hname = str(hero_identifier.get("name", hero_identifier.get("generalName", "")))
		if not hname.is_empty():
			return is_female_hero(hname)
	return false
