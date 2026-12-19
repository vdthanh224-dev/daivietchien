extends RefCounted

const BOSSES := {
	"TO_DINH":["Tô Định",16,"Rút 3 lá, dùng 2 Trảm mỗi lượt. Từ 8 máu, mỗi lần trúng đòn thu 1 lá ngẫu nhiên của một đồng minh, người hết bài mất 1 máu."],
	"O_MA_NHI":["Ô Mã Nhi",18,"Mọi Trảm hóa Thủy, bỏ qua Ngựa Thủ. Từ 9 máu, Sóng Dữ buộc từng đồng minh bỏ Đỡ hoặc Trang bị trên tay, nếu không sẽ chịu 1 sát thương Thủy."],
	"THOAT_HOAN":["Thoát Hoan",20,"Mỗi đòn ngoài hệ Hỏa gây tối đa 2 sát thương. Từ 10 máu, rút 4 lá đầu lượt và rút 1 lá khi có người dùng Bánh Chưng."]
}
const RELICS := {
	"drum":["Trống Đồng Cổ",0,"Đòn Trảm đầu đánh trúng Boss mỗi vòng gây thêm 1 sát thương."],
	"book":["Binh Thư Yếu Lược",0,"Thêm 1 lá đầu trận và 2 giới hạn bài trên tay."],
	"herb":["Linh Dược Mê Linh",100,"Mỗi 2 Cẩm Nang hồi 1 máu cho đồng minh còn ít máu nhất."],
	"arrow":["Mũi Tên Cổ Loa",200,"Rút 1 lá mỗi lần Boss Đỡ Trảm của bạn."],
	"armor":["Giáp Cọc Bạch Đằng",300,"Giảm 1 sát thương diện rộng lần đầu mỗi vòng."],
	"seal":["Ấn Hộ Quốc",400,"Thêm 1 máu và 1 máu tối đa đầu trận."]
}
static func active(unix := -1) -> String:
	var now := unix if unix >= 0 else int(Time.get_unix_time_from_system())
	return BOSSES.keys()[posmod(floori(float(now - 1796576400) / 604800.0),3)]

static func select_relics(ids: Array, points: int) -> Array:
	var result := []
	for id in ids:
		if RELICS.has(id) and points >= int(RELICS[id][1]) and not result.has(id):
			result.append(id)
			if result.size() == 2: break
	return result
