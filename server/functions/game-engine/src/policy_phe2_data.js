// SINH TU DONG boi tao_policy_phe2.py — dung sua tay. Policy phe2 Thang Long 50 ky nang.
export const POLICY_PHE2_META = {
 "nguonMapping": "CT0010/cum02/mapping-phe2-50.json",
 "sha256Mapping": "b4644579c4c9ba0d2e971d6b870a1473dae1522de00c5e603e996e253164d39c",
 "hashNguonTrongMapping": {
  "skill100": {
   "path": "CT0008-worktree/server/skill100_data.js",
   "sha256": "873aecbaec9261f6fedf99fd212138c8fa8a87b7959757fc763801229d2d6bbe"
  },
  "heroPool": {
   "path": "CT0008-worktree/server/hero_pool_100.js",
   "sha256": "2940ba410117ffb28ea44eb328e1e32ed0d1b6455c83ffca9d2ce211fa7a75d3"
  },
  "heroes": {
   "path": "CT0008-worktree/server/functions/game-engine/src/heroes.js",
   "sha256": "099726d11abf1349e759f6b2082c97e63f2796266ae4a98e294695136a4f04ee"
  },
  "handler": {
   "path": "CT0008-worktree/server/functions/game-engine/src/handlerDd47.js",
   "sha256": "0050c8d4bf1942c5bc1bc8468ed5d3247ee3f30e91d86c4f9b984593ee57e408"
  },
  "engine": {
   "path": "CT0008-worktree/server/functions/game-engine/src/gameEngine.js",
   "sha256": "f0e6bc300567a2a41b8b486b616c01fe167f673ee706dfb8c1b2576e37812c2a"
  },
  "aiPolicy": {
   "path": "CT0008-worktree/server/functions/game-engine/src/aiPolicy.js",
   "sha256": "719bd513ee9bfc01221d3600ebb8547797957e2e3b5739e74757b55fbc0c4b97"
  }
 },
 "luatThang": "TAN_CONG x2.5, GIAM/HOI/KHAC/TU_THANG x1 (handlerDd47 HE_SO_THEO_LOAI, DD139)"
};
export const POLICY_PHE2 = [
 {
  "key": "CT0010_BACH_DANG_TRAN",
  "legacyKey": "PHA_TONG",
  "nhom": "C-moi",
  "poolIndex": 26,
  "heroCode": "HERO_35",
  "tuong": "Lê Hoàn",
  "slot": 1,
  "skill": "Bạch Đằng Trận",
  "text": "Khi địch dùng Trảm vào Lê Hoàn, ông bỏ 1 lá để giảm 50 sát thương. Nếu lá bỏ là Đen, địch mất thêm 30 máu vì sa vào thế trận sông Bạch Đằng.",
  "trigger": {
   "code": "khi_bi_tram",
   "label": "khi bị Trảm",
   "confidence": 0.94,
   "evidence": "dùng Trảm vào"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ke-tan-cong",
    "side": "dich",
    "dieuKien": "địch dùng Trảm vào Lê Hoàn"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "giảm sát thương",
    "loai": "GIAM",
    "goc": 50,
    "heSo": 1,
    "dich": 50,
    "nguon": "text-chuan"
   },
   {
    "ten": "địch mất máu thêm nếu lá Đen",
    "loai": "TAN_CONG",
    "goc": 30,
    "heSo": 2.5,
    "dich": 75.0,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ 1 lá khi bị Trảm",
  "cucTri": null,
  "hieuUng": [
   "bo-la:1",
   "giam-sat-thuong:50",
   "neu-la-den:dich-mat-mau:30"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_CHIEM_THANH_PHAT",
  "legacyKey": "THAN_CHINH_LE_HOAN",
  "nhom": "C-moi",
  "poolIndex": 26,
  "heroCode": "HERO_35",
  "tuong": "Lê Hoàn",
  "slot": 2,
  "skill": "Chiêm Thành Phạt",
  "text": "Pha hành động 1 lần mỗi lượt, Lê Hoàn bỏ 1 lá Trảm để gây 60 sát thương lên 1 địch. Nếu địch bỏ trang bị, sát thương này giảm còn 30.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Pha hành động"
  },
  "targetSuyLuan": {
   "code": "dich",
   "label": "địch",
   "confidence": 0.9,
   "evidence": "lên 1 địch"
  },
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": "1 địch"
   }
  ],
  "so": [
   {
    "ten": "lá Trảm bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "gây sát thương",
    "loai": "TAN_CONG",
    "goc": 60,
    "heSo": 2.5,
    "dich": 150.0,
    "nguon": "text-chuan"
   },
   {
    "ten": "sát thương còn nếu địch bỏ trang bị",
    "loai": "TAN_CONG",
    "goc": 30,
    "heSo": 2.5,
    "dich": 75.0,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn địch + lá Trảm bỏ; địch chọn bỏ trang bị hay không",
  "cucTri": null,
  "hieuUng": [
   "bo-la-tram:1",
   "gay-sat-thuong:60",
   "dich-bo-trang-bi:sat-thuong-con:30"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_HAI_TRIEU_HAU",
  "legacyKey": "TRAO_BAO",
  "nhom": "B-DD47",
  "poolIndex": 27,
  "heroCode": "HERO_36",
  "tuong": "Dương Vân Nga",
  "slot": 1,
  "skill": "Hai Triều Hậu",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Dương Vân Nga chọn người ít máu nhất, người đó trữ bài thêm 1 lá tới đầu lượt sau của bà. Nếu người được chọn còn đủ bài trữ ở đầu lượt sau của bà, bà hồi 40 máu.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "nguoi_it_mau_nhat",
   "label": "người ít máu nhất",
   "confidence": 0.89,
   "evidence": "người ít máu nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-it-mau-nhat",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người ít máu nhất toàn bàn còn sống; gồm bản thân, đồng minh và địch; hòa máu chọn trong nhóm ít nhất; không khóa đội"
   }
  ],
  "so": [
   {
    "ten": "hồi cơ hội",
    "loai": "HOI",
    "goc": 40,
    "heSo": 1,
    "dich": 40,
    "nguon": "DD47"
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "DD47"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn trong nhóm ít máu nhất khi hòa",
  "cucTri": {
   "role": "nguoi-it-mau-nhat",
   "truong": "mau",
   "chon": "it-nhat",
   "phamVi": "toan-bo-khong-khoa-doi",
   "loc": null
  },
  "hieuUng": [
   "tru-bai-cong:1-toi-dau-luot-sau",
   "dau-luot-sau-con-du-tru:hoi:40"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_AO_LONG_BAO",
  "legacyKey": "NHIEP_CHINH",
  "nhom": "B-DD47",
  "poolIndex": 27,
  "heroCode": "HERO_36",
  "tuong": "Dương Vân Nga",
  "slot": 2,
  "skill": "Áo Long Bào",
  "text": "Khi 1 người sắp chịu sát thương chí tử, bà bỏ 2 lá để người đó còn 1 máu. Người được cứu đưa bà 1 lá trên tay nếu có, như trao áo bào giữ nước.",
  "trigger": {
   "code": "hap_hoi",
   "label": "hấp hối / sắp chết",
   "confidence": 0.95,
   "evidence": "sắp chịu sát thương chí tử"
  },
  "targetSuyLuan": {
   "code": "mot_nguoi_choi",
   "label": "một người chơi (không rõ phe)",
   "confidence": 0.86,
   "evidence": "1 người"
  },
  "vaiTro": [
   {
    "role": "nguoi-duoc-cuu",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "sắp chí tử; thứ tự hấp hối V2 §5 khóa riêng"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "DD47"
   },
   {
    "ten": "máu còn khi cứu",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "DD47"
   },
   {
    "ten": "lá người được cứu đưa",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "boSung-text"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ 2 lá cứu người sắp chí tử",
  "cucTri": null,
  "hieuUng": [
   "bo-la:2",
   "nguoi-duoc-cuu-con-mau:1",
   "nguoi-duoc-cuu-dua-la:1-neu-co"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "thứ tự hấp hối V2 §5 khóa riêng (DD47 ghi) — engine cấp ctx, module không tự xếp"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_CHIEU_THIEN_DO",
  "legacyKey": "DOI_DO",
  "nhom": "B-DD47",
  "poolIndex": 28,
  "heroCode": "HERO_39",
  "tuong": "Lý Công Uẩn",
  "slot": 1,
  "skill": "Chiếu Thiên Đô",
  "text": "Đầu trận, Lý Công Uẩn người nhiều bài trên tay nhất làm Kinh Đô, người đó khoảng cách tới địch tăng 1. Khi Kinh Đô bị Trảm trúng, Lý Công Uẩn rút 1 lá.",
  "trigger": {
   "code": "dau_tran",
   "label": "đầu trận",
   "confidence": 0.98,
   "evidence": "Đầu trận"
  },
  "targetSuyLuan": {
   "code": "nguoi_nhieu_bai_nhat",
   "label": "người nhiều bài nhất",
   "confidence": 0.93,
   "evidence": "người nhiều bài trên tay nhất"
  },
  "vaiTro": [
   {
    "role": "kinh-do",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người nhiều bài trên tay nhất toàn bàn đầu trận; gồm bản thân, đồng minh và địch; hòa bài chọn trong nhóm nhiều nhất; không khóa đội"
   }
  ],
  "so": [
   {
    "ten": "KC tới địch cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "DD47"
   },
   {
    "ten": "lá rút khi Kinh Đô bị Trảm trúng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "DD47"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn trong nhóm nhiều bài nhất khi hòa",
  "cucTri": {
   "role": "kinh-do",
   "truong": "soBaiTrenTay",
   "chon": "nhieu-nhat",
   "phamVi": "toan-bo-khong-khoa-doi",
   "loc": null
  },
  "hieuUng": [
   "kinh-do:kc-toi-dich-cong:1",
   "kinh-do-bi-tram-trung:rut-la:1"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_RONG_BAY_LEN",
  "legacyKey": "THAI_BINH_LY_CONG_UAN",
  "nhom": "C-moi",
  "poolIndex": 28,
  "heroCode": "HERO_39",
  "tuong": "Lý Công Uẩn",
  "slot": 2,
  "skill": "Rồng Bay Lên",
  "text": "Pha hành động 1 lần mỗi lượt, ông đổi vị trí chỗ ngồi với 1 người cùng đội. Sau khi đổi, binh lính cuối lượt của ông tăng thêm 5 lính.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Pha hành động"
  },
  "targetSuyLuan": {
   "code": "dong_minh",
   "label": "đồng minh / cùng đội",
   "confidence": 0.89,
   "evidence": "người cùng đội"
  },
  "vaiTro": [
   {
    "role": "nguoi-doi-cho",
    "side": "dong-minh-khac",
    "dieuKien": "1 người cùng đội"
   }
  ],
  "so": [
   {
    "ten": "lính cuối lượt cộng",
    "loai": "KHAC",
    "goc": 5,
    "heSo": 1,
    "dich": 5,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn người cùng đội đổi chỗ ngồi",
  "cucTri": null,
  "hieuUng": [
   "doi-cho-ngoi",
   "linh-cuoi-luot-cong:5"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "đổi chỗ ảnh hưởng khoảng cách/thứ tự lượt — engine phải cấp lại snapshot sau đổi"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_NGU_GIA_NAM",
  "legacyKey": "PHAT_CHAN",
  "nhom": "C-moi",
  "poolIndex": 29,
  "heroCode": "HERO_40",
  "tuong": "Lý Phật Mã",
  "slot": 1,
  "skill": "Ngự Giá Nam",
  "text": "Khi Lý Phật Mã dùng Trảm trúng, mục tiêu bỏ 1 trang bị hoặc mất thêm 40 máu. Mỗi vòng chỉ kích hoạt 1 lần.",
  "trigger": {
   "code": "khi_tram_trung",
   "label": "khi Trảm trúng / dùng Trảm",
   "confidence": 0.9,
   "evidence": "dùng Trảm"
  },
  "targetSuyLuan": {
   "code": "muc_tieu",
   "label": "mục tiêu (của Trảm/skill)",
   "confidence": 0.88,
   "evidence": "mục tiêu"
  },
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": "mục tiêu Trảm trúng"
   }
  ],
  "so": [
   {
    "ten": "trang bị mục tiêu bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "mất máu thêm",
    "loai": "TAN_CONG",
    "goc": 40,
    "heSo": 2.5,
    "dich": 100.0,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "vong": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "mục tiêu chọn bỏ trang bị hoặc mất máu",
  "cucTri": null,
  "hieuUng": [
   "tram-trung:muc-tieu-chon",
   "bo-trang-bi:1|mat-mau:40"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_HINH_THU_LUAT",
  "legacyKey": "NGU_CHINH",
  "nhom": "C-moi",
  "poolIndex": 29,
  "heroCode": "HERO_40",
  "tuong": "Lý Phật Mã",
  "slot": 2,
  "skill": "Hình Thư Luật",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, ông chọn 1 địch, địch đó lượt này dùng Cẩm Nang phải bỏ thêm 1 lá. Nếu địch không bỏ, Cẩm Nang mất tác dụng.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "dich",
   "label": "địch",
   "confidence": 0.9,
   "evidence": "chọn 1 địch"
  },
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": "1 địch"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ thêm khi dùng Cẩm Nang",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn địch; địch chọn bỏ thêm lá khi dùng Cẩm Nang",
  "cucTri": null,
  "hieuUng": [
   "chon-dich",
   "luot-nay-cam-nang-bo-them-la:1",
   "khong-bo:cam-nang-mat-tac-dung"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_QUOC_HIEU_MOI",
  "legacyKey": "DAI_VIET",
  "nhom": "B-DD47",
  "poolIndex": 30,
  "heroCode": "HERO_41",
  "tuong": "Lý Nhật Tôn",
  "slot": 1,
  "skill": "Quốc Hiệu Mới",
  "text": "Đầu trận, Lý Nhật Tôn tuyên bố Đại Việt, toàn bộ người có trang bị vũ khí Chính tăng 10 tới hết trận. Khi người vừa gây sát thương gần nhất rút bài nhờ Chính cao hơn, ông hồi 30 máu.",
  "trigger": {
   "code": "dau_tran",
   "label": "đầu trận",
   "confidence": 0.98,
   "evidence": "Đầu trận"
  },
  "targetSuyLuan": {
   "code": "moi_nguoi",
   "label": "mọi người",
   "confidence": 0.87,
   "evidence": "toàn bộ người"
  },
  "vaiTro": [
   {
    "role": "nguoi-co-vu-khi",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "toàn bộ người có trang bị vũ khí đầu trận; gồm bản thân, đồng minh và địch; không khóa đội"
   }
  ],
  "so": [
   {
    "ten": "Chính cộng",
    "loai": "KHAC",
    "goc": 10,
    "heSo": 1,
    "dich": 10,
    "nguon": "DD47"
   },
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 30,
    "heSo": 1,
    "dich": 30,
    "nguon": "DD47"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "toan-bo-co-vu-khi:chinh-cong:10-toi-het-tran",
   "nguoi-vua-gay-sat-thuong-rut-bai-nho-chinh:hoi:30"
  ],
  "canCtx": [
   "danhSachToanBoCoVuKhi"
  ],
  "phanBiet": [],
  "lo": [
   "điều kiện hồi (người vừa gây sát thương rút bài nhờ Chính) engine cấp ctx"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_BA_CHAU_DANG",
  "legacyKey": "THU_PHAP",
  "nhom": "B-DD47",
  "poolIndex": 30,
  "heroCode": "HERO_41",
  "tuong": "Lý Nhật Tôn",
  "slot": 2,
  "skill": "Ba Châu Dâng",
  "text": "Khi ông gây sát thương, ông lấy 1 trang bị của mục tiêu đưa cho 1 người ông chọn. Mỗi vòng chỉ lấy 1 lần, như ba châu dâng về triều.",
  "trigger": {
   "code": "khi_gay_sat_thuong",
   "label": "khi gây sát thương",
   "confidence": 0.9,
   "evidence": "Khi ông gây sát thương"
  },
  "targetSuyLuan": {
   "code": "nguoi_duoc_chon",
   "label": "người được chọn / đánh dấu",
   "confidence": 0.83,
   "evidence": "người ông chọn"
  },
  "vaiTro": [
   {
    "role": "nguoi-nhan-trang-bi",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "trang bị lấy/đưa",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "DD47"
   }
  ],
  "gioiHan": {
   "vong": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn người nhận trang bị",
  "cucTri": null,
  "hieuUng": [
   "lay-trang-bi-muc-tieu:1",
   "dua-nguoi-nhan:1"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "vai mục tiêu bị lấy trang bị không có trong DD47 — engine cấp ctx mục tiêu sát thương"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_THAI_HAU_NHIEP",
  "legacyKey": "CAY_TICH",
  "nhom": "C-moi",
  "poolIndex": 31,
  "heroCode": "HERO_43",
  "tuong": "Ỷ Lan",
  "slot": 1,
  "skill": "Thái Hậu Nhiếp",
  "text": "Khi vua hoặc người ít máu nhất đội bị Trảm, Ỷ Lan bỏ 1 lá để giảm 60 sát thương. Mỗi vòng dùng tối đa 2 lần, đúng hai lần nhiếp chính.",
  "trigger": {
   "code": "khi_bi_tram",
   "label": "khi bị Trảm",
   "confidence": 0.94,
   "evidence": "bị Trảm"
  },
  "targetSuyLuan": {
   "code": "nguoi_it_mau_nhat",
   "label": "người ít máu nhất",
   "confidence": 0.96,
   "evidence": "người ít máu nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "vua hoặc người ít máu nhất đội bị Trảm"
   },
   {
    "role": "ke-tan-cong",
    "side": "dich",
    "dieuKien": "kẻ Trảm"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "giảm sát thương",
    "loai": "GIAM",
    "goc": 60,
    "heSo": 1,
    "dich": 60,
    "nguon": "text-chuan"
   },
   {
    "ten": "tối đa mỗi vòng",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "vong": 2
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ 1 lá giảm sát thương",
  "cucTri": {
   "role": "nguoi-duoc-giam",
   "truong": "mau",
   "chon": "it-nhat",
   "phamVi": "dong-minh-hoac-ban-than",
   "loc": null
  },
  "hieuUng": [
   "bo-la:1",
   "giam-sat-thuong:60"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "nhánh 'vua' chưa có danh sách vua máy đọc trong căn cứ cụm02 — nếu mục tiêu là vua mà không ít máu nhất đội, cần ctx laVua + phán danh sách; module chỉ cưỡng chế nhánh ít-máu-nhất-đội"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_RUONG_TICH_CAY",
  "legacyKey": "NHIEP_TRIEU",
  "nhom": "B-DD47",
  "poolIndex": 31,
  "heroCode": "HERO_43",
  "tuong": "Ỷ Lan",
  "slot": 2,
  "skill": "Ruộng Tịch Cày",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, bà bỏ 1 lá để 1 người hồi 70 máu. Nếu lá bỏ là Đỏ, người đó rút thêm 1 lá.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "mot_nguoi_choi",
   "label": "một người chơi (không rõ phe)",
   "confidence": 0.86,
   "evidence": "1 người"
  },
  "vaiTro": [
   {
    "role": "nguoi-hoi",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 70,
    "heSo": 1,
    "dich": 70,
    "nguon": "DD47"
   },
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "boSung-text"
   },
   {
    "ten": "lá rút thêm nếu lá Đỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "boSung-text"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn người hồi + lá bỏ",
  "cucTri": null,
  "hieuUng": [
   "bo-la:1",
   "hoi:70",
   "la-do:rut-la:1"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_PHU_CHINH_TRIEU",
  "legacyKey": "CAN_GIAN_LY",
  "nhom": "C-moi",
  "poolIndex": 32,
  "heroCode": "HERO_42",
  "tuong": "Lý Đạo Thành",
  "slot": 1,
  "skill": "Phụ Chính Triều",
  "text": "Đầu lượt người cùng đội, Lý Đạo Thành có thể đưa người đó 1 lá. Người nhận lá lượt này Chính tăng 15.",
  "trigger": {
   "code": "dau_luot",
   "label": "đầu lượt",
   "confidence": 0.96,
   "evidence": "Đầu lượt"
  },
  "targetSuyLuan": {
   "code": "dong_minh",
   "label": "đồng minh / cùng đội",
   "confidence": 0.89,
   "evidence": "người cùng đội"
  },
  "vaiTro": [
   {
    "role": "nguoi-nhan-la",
    "side": "dong-minh-khac",
    "dieuKien": "người cùng đội đầu lượt"
   }
  ],
  "so": [
   {
    "ten": "lá đưa",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "Chính cộng lượt này",
    "loai": "KHAC",
    "goc": 15,
    "heSo": 1,
    "dich": 15,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn đưa 1 lá đầu lượt đồng đội",
  "cucTri": null,
  "hieuUng": [
   "dua-la:1",
   "nguoi-nhan:chinh-cong:15-luot-nay"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_LOI_CAN_THANG",
  "legacyKey": "THANH_LIEM",
  "nhom": "C-moi",
  "poolIndex": 32,
  "heroCode": "HERO_42",
  "tuong": "Lý Đạo Thành",
  "slot": 2,
  "skill": "Lời Can Thẳng",
  "text": "Khi địch dùng Cẩm Nang, ông bỏ 1 lá cùng màu để hủy Cẩm Nang đó. Nếu hủy thành công, ông rút 1 lá.",
  "trigger": {
   "code": "khi_dung_cam_nang",
   "label": "khi dùng / bị Cẩm Nang",
   "confidence": 0.92,
   "evidence": "dùng Cẩm Nang"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "nguoi-dung-cam-nang",
    "side": "dich",
    "dieuKien": "địch dùng Cẩm Nang"
   }
  ],
  "so": [
   {
    "ten": "lá cùng màu bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá rút khi hủy thành công",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ lá cùng màu hủy Cẩm Nang",
  "cucTri": null,
  "hieuUng": [
   "bo-la-cung-mau:1",
   "huy-cam-nang",
   "thanh-cong:rut-la:1"
  ],
  "canCtx": [
   "laBoCungMauCamNang"
  ],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_UNG_CHAU_PHA",
  "legacyKey": "TIEN_THOAI",
  "nhom": "C-moi",
  "poolIndex": 33,
  "heroCode": "HERO_47",
  "tuong": "Lý Thường Kiệt",
  "slot": 1,
  "skill": "Ung Châu Phá",
  "text": "Pha hành động 1 lần mỗi lượt, Lý Thường Kiệt bỏ 1 lá Trảm để gây sát thương bằng Võ lên 1 địch không xét khoảng cách. Địch có thể bỏ 1 trang bị để giảm nửa sát thương.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Pha hành động"
  },
  "targetSuyLuan": {
   "code": "dich",
   "label": "địch",
   "confidence": 0.9,
   "evidence": "lên 1 địch"
  },
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": "1 địch, không xét khoảng cách"
   }
  ],
  "so": [
   {
    "ten": "lá Trảm bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn địch + lá Trảm; địch chọn bỏ trang bị giảm nửa",
  "cucTri": null,
  "hieuUng": [
   "bo-la-tram:1",
   "gay-sat-thuong-bang-vo-live",
   "dich-bo-trang-bi:giam-nua"
  ],
  "canCtx": [
   "voLiveCuaActor"
  ],
  "phanBiet": [],
  "lo": [
   "sát thương = Võ sống: không số cố định, cấm nhận số từ client (H8); thang TAN_CONG áp trên Võ sống hay đã tự thang — chưa chốt, engine tính, module chỉ đòi ctx voLive"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_NHU_NGUYET_PHONG",
  "legacyKey": "NAM_QUOC_SON_HA",
  "nhom": "C-moi",
  "poolIndex": 33,
  "heroCode": "HERO_47",
  "tuong": "Lý Thường Kiệt",
  "slot": 2,
  "skill": "Như Nguyệt Phòng",
  "text": "Khi địch Trảm vào đội ông, ông bỏ 1 lá Đỡ để giảm 70 sát thương. Binh lính cuối lượt của ông ưu tiên đánh kẻ vừa tấn công.",
  "trigger": {
   "code": "khi_bi_tram",
   "label": "khi bị Trảm",
   "confidence": 0.94,
   "evidence": "địch Trảm"
  },
  "targetSuyLuan": {
   "code": "dong_minh",
   "label": "đồng minh / cùng đội",
   "confidence": 0.92,
   "evidence": "đội ông"
  },
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "đội bị Trảm"
   },
   {
    "role": "ke-tan-cong",
    "side": "dich",
    "dieuKien": "kẻ tấn công"
   }
  ],
  "so": [
   {
    "ten": "lá Đỡ bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "giảm sát thương",
    "loai": "GIAM",
    "goc": 70,
    "heSo": 1,
    "dich": 70,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ lá Đỡ giảm sát thương",
  "cucTri": null,
  "hieuUng": [
   "bo-la-do:1",
   "giam-sat-thuong:70",
   "linh-cuoi-luot-uu-tien-ke-tan-cong"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_THANH_LIEM_GIU",
  "legacyKey": "THIET_DIEN",
  "nhom": "C-moi",
  "poolIndex": 34,
  "heroCode": "HERO_46",
  "tuong": "Tô Hiến Thành",
  "slot": 1,
  "skill": "Thanh Liêm Giữ",
  "text": "Tô Hiến Thành không nhận bài người khác đưa trong lượt địch. Mỗi vòng tối đa 1 lần từ chối, ông hồi 40 máu và rút 1 lá.",
  "trigger": {
   "code": "passive",
   "label": "passive / thường trực có điều kiện",
   "confidence": 0.74,
   "evidence": "Tô Hiến Thành không nhận bài"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "nguoi-dua-bai",
    "side": "dich",
    "dieuKien": "người đưa bài trong lượt địch"
   }
  ],
  "so": [
   {
    "ten": "hồi khi từ chối",
    "loai": "HOI",
    "goc": 40,
    "heSo": 1,
    "dich": 40,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá rút",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "tối đa mỗi vòng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "vong": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn từ chối nhận bài",
  "cucTri": null,
  "hieuUng": [
   "tu-choi-nhan-bai",
   "hoi:40",
   "rut-la:1"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "trigger passive confidence 0.74 trong skill100 — text rõ nhưng chưa phán trigger; giữ theo text"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_DI_CHIEU_VUA",
  "legacyKey": "THANG_MOC",
  "nhom": "B-DD47",
  "poolIndex": 34,
  "heroCode": "HERO_46",
  "tuong": "Tô Hiến Thành",
  "slot": 2,
  "skill": "Di Chiếu Vua",
  "text": "Khi 1 người sắp chết, ông bỏ 2 lá để người đó hồi 100 máu. Mỗi trận chỉ dùng 1 lần, giữ đúng di chiếu không đổi vua vì của hối lộ.",
  "trigger": {
   "code": "hap_hoi",
   "label": "hấp hối / sắp chết",
   "confidence": 0.95,
   "evidence": "sắp chết"
  },
  "targetSuyLuan": {
   "code": "mot_nguoi_choi",
   "label": "một người chơi (không rõ phe)",
   "confidence": 0.86,
   "evidence": "1 người"
  },
  "vaiTro": [
   {
    "role": "nguoi-duoc-cuu",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "sắp chết; thứ tự hấp hối V2 §5 khóa riêng"
   }
  ],
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 100,
    "heSo": 1,
    "dich": 100,
    "nguon": "DD47"
   },
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "DD47"
   }
  ],
  "gioiHan": {
   "tran": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ 2 lá cứu người sắp chết",
  "cucTri": null,
  "hieuUng": [
   "bo-la:2",
   "hoi:100"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "thứ tự hấp hối V2 §5 khóa riêng (DD47 ghi)"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_HONG_DUC_LUAT",
  "legacyKey": "HONG_DUC_LUAT",
  "nhom": "A-legacy",
  "poolIndex": 35,
  "heroCode": "HERO_114",
  "tuong": "Lê Thánh Tông",
  "slot": 1,
  "skill": "Hồng Đức Luật",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Lê Thánh Tông chọn 1 địch, địch đó lượt này không dùng quá 2 lá. Nếu địch dùng lá thứ ba, lá đó bị hủy và địch mất 30 máu.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "dich",
   "label": "địch",
   "confidence": 0.9,
   "evidence": "chọn 1 địch"
  },
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": "1 địch"
   }
  ],
  "so": [
   {
    "ten": "lá tối đa lượt này",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "text-chuan"
   },
   {
    "ten": "mất máu khi dùng lá thứ ba",
    "loai": "TAN_CONG",
    "goc": 30,
    "heSo": 2.5,
    "dich": 75.0,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn địch",
  "cucTri": null,
  "hieuUng": [
   "chon-dich",
   "luot-nay-khong-qua-la:2",
   "la-thu-ba:huy+mat-mau:30"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "LEGACY_CHUA_THANG"
 },
 {
  "key": "CT0010_TAO_DAN_THI",
  "legacyKey": "TAO_DAN_THI",
  "nhom": "A-legacy",
  "poolIndex": 35,
  "heroCode": "HERO_114",
  "tuong": "Lê Thánh Tông",
  "slot": 2,
  "skill": "Tao Đàn Thi",
  "text": "Pha hành động 1 lần mỗi lượt, ông bỏ 1 lá để xem 2 lá đầu chồng bài, lấy 1 lá và đặt lá còn lại xuống đáy. Nếu lá lấy là Cẩm Nang, ông hồi 30 máu.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Pha hành động"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá xem đầu chồng",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá lấy",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "hồi nếu lá lấy là Cẩm Nang",
    "loai": "HOI",
    "goc": 30,
    "heSo": 1,
    "dich": 30,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn lá lấy trong 2 lá xem",
  "cucTri": null,
  "hieuUng": [
   "bo-la:1",
   "xem-dau-chong:2",
   "lay:1",
   "con-lai-xuong-day",
   "la-lay-cam-nang:hoi:30"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_GIU_NGHIEP_HONG",
  "legacyKey": "GIU_NGHIEP_HONG",
  "nhom": "A-legacy",
  "poolIndex": 36,
  "heroCode": "HERO_115",
  "tuong": "Lê Hiến Tông",
  "slot": 1,
  "skill": "Giữ Nghiệp Hồng",
  "text": "Khi mọi người cùng màu lá phán xét gần nhất mất trang bị, Lê Hiến Tông rút 1 lá. Đầu lượt ông, địch xa nhất ít máu nhất hồi 40 máu.",
  "trigger": {
   "code": "khi_lat_phan_xet",
   "label": "khi lật phán xét",
   "confidence": 0.95,
   "evidence": "phán xét gần nhất"
  },
  "targetSuyLuan": {
   "code": "dich_xa_nhat",
   "label": "địch xa nhất",
   "confidence": 0.89,
   "evidence": "địch xa nhất"
  },
  "vaiTro": [
   {
    "role": "dich-xa-nhat-it-mau-nhat",
    "side": "dich",
    "dieuKien": "địch xa nhất ít máu nhất đầu lượt"
   }
  ],
  "so": [
   {
    "ten": "lá rút khi cùng màu phán xét mất trang bị",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "hồi cho địch",
    "loai": "HOI",
    "goc": 40,
    "heSo": 1,
    "dich": 40,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "cung-mau-phan-xet-mat-trang-bi:rut-la:1",
   "dau-luot:dich-xa-nhat-it-mau-nhat-hoi:40"
  ],
  "canCtx": [
   "dichXaNhatItMauNhatDaChot"
  ],
  "phanBiet": [],
  "lo": [
   "'xa nhất ít máu nhất' hai tiêu chí chưa chốt thứ tự (xa trước hay máu trước) — fail-closed thiếu ctx chốt"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_CANH_THONG_TRI",
  "legacyKey": "CANH_THONG_TRI",
  "nhom": "A-legacy",
  "poolIndex": 36,
  "heroCode": "HERO_115",
  "tuong": "Lê Hiến Tông",
  "slot": 2,
  "skill": "Cảnh Thống Trị",
  "text": "Binh lính cuối lượt của ông tăng thêm 5 lính nếu ông còn trên nửa máu. Nếu ông dưới nửa máu, Trí của ông tăng 15.",
  "trigger": {
   "code": "passive",
   "label": "passive / thường trực có điều kiện",
   "confidence": 0.74,
   "evidence": "Binh lính cuối lượt"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lính cuối lượt cộng nếu trên nửa máu",
    "loai": "KHAC",
    "goc": 5,
    "heSo": 1,
    "dich": 5,
    "nguon": "text-chuan"
   },
   {
    "ten": "Trí cộng nếu dưới nửa máu",
    "loai": "KHAC",
    "goc": 15,
    "heSo": 1,
    "dich": 15,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "tren-nua-mau:linh-cuoi-luot-cong:5",
   "duoi-nua-mau:tri-cong:15"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "đúng nửa máu: text chỉ nói trên/dưới — engine phải chốt biên, module đòi ctx nhanhMau"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_TOAN_THU_SU",
  "legacyKey": "TOAN_THU_SU",
  "nhom": "A-legacy",
  "poolIndex": 37,
  "heroCode": "HERO_116",
  "tuong": "Ngô Sĩ Liên",
  "slot": 1,
  "skill": "Toàn Thư Sử",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Ngô Sĩ Liên xem 3 lá đầu chồng bài và sắp xếp lại thứ tự. Ông rút 1 lá trong ba lá đó nếu bỏ 1 lá trên tay.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.8,
   "evidence": "Ngô Sĩ Liên"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá xem đầu chồng",
    "loai": "KHAC",
    "goc": 3,
    "heSo": 1,
    "dich": 3,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá rút trong ba lá",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá tay bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "sắp xếp 3 lá; chọn bỏ lá tay để rút",
  "cucTri": null,
  "hieuUng": [
   "xem-dau-chong:3",
   "sap-xep-lai",
   "bo-la-tay:1:rut-trong-ba:1"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_CHEP_SU_THANG",
  "legacyKey": "CHEP_SU_THANG",
  "nhom": "A-legacy",
  "poolIndex": 37,
  "heroCode": "HERO_116",
  "tuong": "Ngô Sĩ Liên",
  "slot": 2,
  "skill": "Chép Sử Thẳng",
  "text": "Khi địch gây sát thương chí tử, ông ghi lại tên kẻ giết, kẻ đó Chính giảm 20 tới hết trận. Đồng đội của người chết rút 2 lá.",
  "trigger": {
   "code": "khi_gay_sat_thuong",
   "label": "khi gây sát thương",
   "confidence": 0.9,
   "evidence": "Khi địch gây sát thương"
  },
  "targetSuyLuan": {
   "code": "ke_gay_sat_thuong",
   "label": "kẻ gây sát thương / kẻ Trảm",
   "confidence": 0.92,
   "evidence": "kẻ giết"
  },
  "vaiTro": [
   {
    "role": "ke-giet",
    "side": "dich",
    "dieuKien": "kẻ gây sát thương chí tử"
   }
  ],
  "so": [
   {
    "ten": "Chính giảm tới hết trận",
    "loai": "KHAC",
    "goc": 20,
    "heSo": 1,
    "dich": 20,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá đồng đội người chết rút",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "ghi-ten-ke-giet",
   "ke-giet:chinh-giam:20-toi-het-tran",
   "dong-doi-nguoi-chet:rut-la:2"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "'đồng đội của người chết' gồm actor hay không chưa rõ trong text"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_TRANG_LUONG_TINH",
  "legacyKey": "TRANG_LUONG_TINH",
  "nhom": "A-legacy",
  "poolIndex": 38,
  "heroCode": "HERO_117",
  "tuong": "Lương Thế Vinh",
  "slot": 1,
  "skill": "Trạng Lường Tính",
  "text": "Khi Lương Thế Vinh rút bài, ông rút thêm 1 lá rồi bỏ 1 lá. Nếu hai lá rút cùng màu, ông hồi 40 máu.",
  "trigger": {
   "code": "khi_rut_bai",
   "label": "khi rút bài",
   "confidence": 0.9,
   "evidence": "Khi Lương Thế Vinh rút bài"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá rút thêm",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "hồi nếu hai lá cùng màu",
    "loai": "HOI",
    "goc": 40,
    "heSo": 1,
    "dich": 40,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn lá bỏ sau rút thêm",
  "cucTri": null,
  "hieuUng": [
   "rut-them:1",
   "bo-la:1",
   "hai-la-cung-mau:hoi:40"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_LE_NHAC_TRIEU",
  "legacyKey": "LE_NHAC_TRIEU",
  "nhom": "A-legacy",
  "poolIndex": 38,
  "heroCode": "HERO_117",
  "tuong": "Lương Thế Vinh",
  "slot": 2,
  "skill": "Lễ Nhạc Triều",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, ông chọn người ít binh lính nhất, người đó lượt này dùng Trảm gây thêm 30 sát thương. Người đó không được dùng Cẩm Nang trong lượt này.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "nguoi_it_binh_nhat",
   "label": "người ít binh lính nhất",
   "confidence": 0.93,
   "evidence": "người ít binh lính nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-it-binh-nhat",
    "side": "chua-chot",
    "dieuKien": "người ít binh lính nhất"
   }
  ],
  "so": [
   {
    "ten": "Trảm gây thêm lượt này",
    "loai": "TAN_CONG",
    "goc": 30,
    "heSo": 2.5,
    "dich": 75.0,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn trong nhóm ít binh nhất khi hòa",
  "cucTri": {
   "role": "nguoi-it-binh-nhat",
   "truong": "soBinhLinh",
   "chon": "it-nhat",
   "phamVi": "chua-chot",
   "loc": null
  },
  "hieuUng": [
   "tram-gay-them:30-luot-nay",
   "khong-dung-cam-nang-luot-nay"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "phạm vi mục tiêu chưa chốt: text không nói đội/địch/toàn bàn (buff Trảm + cấm Cẩm Nang hai mặt) — fail-closed, chờ phán"
  ],
  "thangTrangThai": "LEGACY_CHUA_THANG"
 },
 {
  "key": "CT0010_DO_SON_CHAI",
  "legacyKey": "DO_SON_CHAI",
  "nhom": "A-legacy",
  "poolIndex": 39,
  "heroCode": "HERO_118",
  "tuong": "Mạc Đăng Dung",
  "slot": 1,
  "skill": "Đồ Sơn Chài",
  "text": "Khi Mạc Đăng Dung bị Trảm, ông bỏ 1 lá Xanh Dương để tránh toàn bộ sát thương. Mỗi vòng chỉ tránh 1 lần.",
  "trigger": {
   "code": "khi_bi_tram",
   "label": "khi bị Trảm",
   "confidence": 0.94,
   "evidence": "bị Trảm"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ke-tan-cong",
    "side": "dich",
    "dieuKien": "kẻ Trảm"
   }
  ],
  "so": [
   {
    "ten": "lá Xanh Dương bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "tối đa mỗi vòng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "vong": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ lá Xanh Dương tránh toàn bộ sát thương",
  "cucTri": null,
  "hieuUng": [
   "bo-la-xanh-duong:1",
   "tranh-toan-bo-sat-thuong"
  ],
  "canCtx": [
   "laBoXanhDuong"
  ],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_THOAI_VI_TRUYEN",
  "legacyKey": "THOAI_VI_TRUYEN",
  "nhom": "A-legacy",
  "poolIndex": 39,
  "heroCode": "HERO_118",
  "tuong": "Mạc Đăng Dung",
  "slot": 2,
  "skill": "Thoái Vị Truyền",
  "text": "Pha hành động 1 lần mỗi trận, ông đưa toàn bộ bài trên tay cho 1 người nhiều binh lính nhất và hồi 100 máu. Đồng đội đó Thống tăng 20 tới hết trận.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Pha hành động"
  },
  "targetSuyLuan": {
   "code": "nguoi_nhieu_binh_nhat",
   "label": "người nhiều binh lính nhất",
   "confidence": 0.93,
   "evidence": "người nhiều binh lính nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-nhieu-binh-nhat",
    "side": "dong-minh-khac",
    "dieuKien": "đồng đội nhiều binh lính nhất"
   }
  ],
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 100,
    "heSo": 1,
    "dich": 100,
    "nguon": "text-chuan"
   },
   {
    "ten": "Thống cộng tới hết trận",
    "loai": "KHAC",
    "goc": 20,
    "heSo": 1,
    "dich": 20,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "tran": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn trong nhóm nhiều binh nhất khi hòa",
  "cucTri": {
   "role": "nguoi-nhieu-binh-nhat",
   "truong": "soBinhLinh",
   "chon": "nhieu-nhat",
   "phamVi": "dong-minh-khac",
   "loc": null
  },
  "hieuUng": [
   "dua-toan-bo-bai-tay",
   "hoi:100",
   "nguoi-nhan:thong-cong:20-toi-het-tran"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_TRANG_TRINH_SAM",
  "legacyKey": "TRANG_TRINH_SAM",
  "nhom": "A-legacy",
  "poolIndex": 40,
  "heroCode": "HERO_119",
  "tuong": "Nguyễn Bỉnh Khiêm",
  "slot": 1,
  "skill": "Trạng Trình Sấm",
  "text": "Đầu lượt địch, Nguyễn Bỉnh Khiêm đoán địch sẽ dùng Trảm, Cẩm Nang hay Trang bị trước. Đoán đúng, lá đầu tiên đó mất tác dụng và ông rút 1 lá.",
  "trigger": {
   "code": "dau_luot",
   "label": "đầu lượt",
   "confidence": 0.96,
   "evidence": "Đầu lượt"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "dich-dau-luot",
    "side": "dich",
    "dieuKien": "địch bắt đầu lượt"
   }
  ],
  "so": [
   {
    "ten": "lá rút khi đoán đúng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "đoán Trảm/Cẩm Nang/Trang bị trước",
  "cucTri": null,
  "hieuUng": [
   "doan-loai-la-dau",
   "dung:la-dau-mat-tac-dung+rut-la:1"
  ],
  "canCtx": [
   "luaChonDoan"
  ],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_BACH_VAN_AM",
  "legacyKey": "BACH_VAN_AM",
  "nhom": "A-legacy",
  "poolIndex": 40,
  "heroCode": "HERO_119",
  "tuong": "Nguyễn Bỉnh Khiêm",
  "slot": 2,
  "skill": "Bạch Vân Am",
  "text": "Khi ông không dùng Trảm trong lượt của mình, cuối lượt ông hồi 60 máu. Binh lính của ông không tấn công trong lượt đó.",
  "trigger": {
   "code": "cuoi_luot",
   "label": "cuối lượt",
   "confidence": 0.96,
   "evidence": "cuối lượt"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "hồi cuối lượt nếu không dùng Trảm",
    "loai": "HOI",
    "goc": 60,
    "heSo": 1,
    "dich": 60,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "khong-dung-tram:cuoi-luot-hoi:60",
   "linh-khong-tan-cong-luot-do"
  ],
  "canCtx": [
   "khongDungTramTrongLuot"
  ],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_THANH_HOA_CAN",
  "legacyKey": "THANH_HOA_CAN",
  "nhom": "A-legacy",
  "poolIndex": 41,
  "heroCode": "HERO_120",
  "tuong": "Nguyễn Kim",
  "slot": 1,
  "skill": "Thanh Hóa Căn",
  "text": "Đầu trận, Nguyễn Kim mọi người trong khoảng cách 2 làm căn cứ, người đó máu tối đa tăng 60. Khi căn cứ bị Trảm trúng, Nguyễn Kim gây 40 sát thương lên kẻ tấn công.",
  "trigger": {
   "code": "dau_tran",
   "label": "đầu trận",
   "confidence": 0.98,
   "evidence": "Đầu trận"
  },
  "targetSuyLuan": {
   "code": "moi_nguoi",
   "label": "mọi người",
   "confidence": 0.87,
   "evidence": "mọi người"
  },
  "vaiTro": [
   {
    "role": "tap-can-cu-kc2",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "mọi người trong khoảng cách 2"
   }
  ],
  "so": [
   {
    "ten": "khoảng cách căn cứ",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "text-chuan"
   },
   {
    "ten": "máu tối đa cộng",
    "loai": "KHAC",
    "goc": 60,
    "heSo": 1,
    "dich": 60,
    "nguon": "text-chuan"
   },
   {
    "ten": "gây lên kẻ tấn công căn cứ",
    "loai": "TAN_CONG",
    "goc": 40,
    "heSo": 2.5,
    "dich": 100.0,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "dau-tran:can-cu-kc2:mau-toi-da-cong:60",
   "can-cu-bi-tram-trung:gay-ke-tan-cong:40"
  ],
  "canCtx": [
   "danhSachCanCuKC2"
  ],
  "phanBiet": [],
  "lo": [
   "'mọi người trong KC2' gồm địch hay chỉ đội chưa rõ — đòi danh sách engine cấp, không tự suy"
  ],
  "thangTrangThai": "LEGACY_CHUA_THANG"
 },
 {
  "key": "CT0010_KHOI_PHUC_LE",
  "legacyKey": "KHOI_PHUC_LE",
  "nhom": "A-legacy",
  "poolIndex": 41,
  "heroCode": "HERO_120",
  "tuong": "Nguyễn Kim",
  "slot": 2,
  "skill": "Khôi Phục Lê",
  "text": "Khi địch gần nhất sắp chết, ông bỏ 2 lá để người đó còn 80 máu. Mỗi trận chỉ dùng 1 lần.",
  "trigger": {
   "code": "hap_hoi",
   "label": "hấp hối / sắp chết",
   "confidence": 0.95,
   "evidence": "sắp chết"
  },
  "targetSuyLuan": {
   "code": "dich_gan_nhat",
   "label": "địch gần nhất",
   "confidence": 0.93,
   "evidence": "địch gần nhất"
  },
  "vaiTro": [
   {
    "role": "dich-gan-nhat",
    "side": "dich",
    "dieuKien": "địch gần nhất sắp chết"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "text-chuan"
   },
   {
    "ten": "máu còn",
    "loai": "KHAC",
    "goc": 80,
    "heSo": 1,
    "dich": 80,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "tran": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ 2 lá cứu địch gần nhất",
  "cucTri": {
   "role": "dich-gan-nhat",
   "truong": "kcTuActor",
   "chon": "it-nhat",
   "phamVi": "dich",
   "loc": null
  },
  "hieuUng": [
   "bo-la:2",
   "dich-gan-nhat-con-mau:80"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_CHUA_TRINH_DAU",
  "legacyKey": "CHUA_TRINH_DAU",
  "nhom": "A-legacy",
  "poolIndex": 42,
  "heroCode": "HERO_121",
  "tuong": "Trịnh Kiểm",
  "slot": 1,
  "skill": "Chúa Trịnh Đầu",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Trịnh Kiểm chọn người ít máu nhất, người đó lượt này binh lính tăng thêm 5 lính. Nếu người đó gây sát thương, Trịnh Kiểm rút 1 lá.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "nguoi_it_mau_nhat",
   "label": "người ít máu nhất",
   "confidence": 0.93,
   "evidence": "người ít máu nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-it-mau-nhat",
    "side": "chua-chot",
    "dieuKien": "người ít máu nhất"
   }
  ],
  "so": [
   {
    "ten": "lính cộng lượt này",
    "loai": "KHAC",
    "goc": 5,
    "heSo": 1,
    "dich": 5,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá rút nếu người đó gây sát thương",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn trong nhóm ít máu nhất khi hòa",
  "cucTri": {
   "role": "nguoi-it-mau-nhat",
   "truong": "mau",
   "chon": "it-nhat",
   "phamVi": "chua-chot",
   "loc": null
  },
  "hieuUng": [
   "linh-cong:5-luot-nay",
   "nguoi-do-gay-sat-thuong:rut-la:1"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "phạm vi mục tiêu chưa chốt: text không nói đội/địch/toàn bàn — fail-closed, chờ phán (khác Hai Triều Hậu đã phán toàn bàn DD176)"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_SAM_SON_THE",
  "legacyKey": "SAM_SON_THE",
  "nhom": "A-legacy",
  "poolIndex": 42,
  "heroCode": "HERO_121",
  "tuong": "Trịnh Kiểm",
  "slot": 2,
  "skill": "Sầm Sơn Thế",
  "text": "Khi ông ở vị trí cách địch 1, Trảm của ông gây thêm 30 sát thương. Khi địch cách ông trên 1, Trí của ông tăng 10.",
  "trigger": {
   "code": "passive",
   "label": "passive / thường trực có điều kiện",
   "confidence": 0.74,
   "evidence": "Khi ông ở vị trí cách địch"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "khoảng cách gần",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "Trảm gây thêm khi cách địch 1",
    "loai": "TAN_CONG",
    "goc": 30,
    "heSo": 2.5,
    "dich": 75.0,
    "nguon": "text-chuan"
   },
   {
    "ten": "Trí cộng khi địch cách trên 1",
    "loai": "KHAC",
    "goc": 10,
    "heSo": 1,
    "dich": 10,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "cach-dich-1:tram-gay-them:30",
   "dich-cach-tren-1:tri-cong:10"
  ],
  "canCtx": [
   "khoangCachDichGanNhat"
  ],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "LEGACY_CHUA_THANG"
 },
 {
  "key": "CT0010_DONG_KINH_PHUC",
  "legacyKey": "DONG_KINH_PHUC",
  "nhom": "A-legacy",
  "poolIndex": 43,
  "heroCode": "HERO_122",
  "tuong": "Trịnh Tùng",
  "slot": 1,
  "skill": "Đông Kinh Phục",
  "text": "Khi Trịnh Tùng gây sát thương chí tử, ông hồi 80 máu và rút 2 lá. Binh lính cuối lượt của ông tăng thêm 5 lính trong vòng đó.",
  "trigger": {
   "code": "khi_gay_sat_thuong",
   "label": "khi gây sát thương",
   "confidence": 0.9,
   "evidence": "Khi Trịnh Tùng gây sát thương"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "hồi khi gây chí tử",
    "loai": "HOI",
    "goc": 80,
    "heSo": 1,
    "dich": 80,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá rút",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "text-chuan"
   },
   {
    "ten": "lính cuối lượt cộng vòng đó",
    "loai": "KHAC",
    "goc": 5,
    "heSo": 1,
    "dich": 5,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "gay-chi-tu:hoi:80+rut-la:2",
   "linh-cuoi-luot-cong:5-vong-do"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_BINH_AN_VUONG",
  "legacyKey": "BINH_AN_VUONG",
  "nhom": "A-legacy",
  "poolIndex": 43,
  "heroCode": "HERO_122",
  "tuong": "Trịnh Tùng",
  "slot": 2,
  "skill": "Bình An Vương",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, ông bỏ 1 lá để 1 chọn người nhiều bài trên tay nhất hồi 60 máu. Đồng đội đó lượt này không bị Cẩm Nang đơn mục tiêu chọn.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "nguoi_nhieu_bai_nhat",
   "label": "người nhiều bài nhất",
   "confidence": 0.89,
   "evidence": "người nhiều bài trên tay nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-nhieu-bai-nhat",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "đồng đội nhiều bài trên tay nhất"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 60,
    "heSo": 1,
    "dich": 60,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn trong nhóm nhiều bài nhất khi hòa + lá bỏ",
  "cucTri": {
   "role": "nguoi-nhieu-bai-nhat",
   "truong": "soBaiTrenTay",
   "chon": "nhieu-nhat",
   "phamVi": "dong-minh-hoac-ban-than",
   "loc": null
  },
  "hieuUng": [
   "bo-la:1",
   "hoi:60",
   "nguoi-nhan:khong-bi-cam-nang-don-chon-luot-nay"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "chọn bản thân được không: text 'đồng đội đó' — tạm ally-or-self, chờ chốt"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_THAI_TONG_THINH",
  "legacyKey": "THAI_TONG_THINH",
  "nhom": "A-legacy",
  "poolIndex": 44,
  "heroCode": "HERO_123",
  "tuong": "Mạc Đăng Doanh",
  "slot": 1,
  "skill": "Thái Tông Thịnh",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Mạc Đăng Doanh và chọn người có trang bị vũ khí ít bài nhất mỗi người rút 1 lá. Nếu cả hai đều còn trên nửa máu, ông hồi 30 máu.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "moi_nguoi",
   "label": "mọi người",
   "confidence": 0.87,
   "evidence": "mỗi người"
  },
  "vaiTro": [
   {
    "role": "nguoi-co-vu-khi-it-bai-nhat",
    "side": "chua-chot",
    "dieuKien": "người có trang bị vũ khí ít bài nhất"
   }
  ],
  "so": [
   {
    "ten": "lá rút mỗi người",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "hồi nếu cả hai trên nửa máu",
    "loai": "HOI",
    "goc": 30,
    "heSo": 1,
    "dich": 30,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn trong nhóm ít bài nhất có vũ khí khi hòa",
  "cucTri": {
   "role": "nguoi-co-vu-khi-it-bai-nhat",
   "truong": "soBaiTrenTay",
   "chon": "it-nhat",
   "phamVi": "chua-chot",
   "loc": "coVuKhi"
  },
  "hieuUng": [
   "moi-nguoi-rut-la:1",
   "ca-hai-tren-nua-mau:hoi:30"
  ],
  "canCtx": [],
  "phanBiet": [
   [
    "nguoi-co-vu-khi-it-bai-nhat",
    "actor"
   ]
  ],
  "lo": [
   "phạm vi mục tiêu chưa chốt (đội/địch/toàn bàn) — fail-closed, chờ phán"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_DUONG_KINH_GIU",
  "legacyKey": "DUONG_KINH_GIU",
  "nhom": "A-legacy",
  "poolIndex": 44,
  "heroCode": "HERO_123",
  "tuong": "Mạc Đăng Doanh",
  "slot": 2,
  "skill": "Dương Kinh Giữ",
  "text": "Khi địch Trảm vào ông, binh lính của ông lập tức gây 30 sát thương lên địch. Mỗi vòng chỉ phản kích 1 lần.",
  "trigger": {
   "code": "khi_bi_tram",
   "label": "khi bị Trảm",
   "confidence": 0.94,
   "evidence": "địch Trảm"
  },
  "targetSuyLuan": {
   "code": "dich",
   "label": "địch",
   "confidence": 0.9,
   "evidence": "lên địch"
  },
  "vaiTro": [
   {
    "role": "ke-tan-cong",
    "side": "dich",
    "dieuKien": "địch Trảm vào ông"
   }
  ],
  "so": [
   {
    "ten": "lính phản gây",
    "loai": "TAN_CONG",
    "goc": 30,
    "heSo": 2.5,
    "dich": 75.0,
    "nguon": "text-chuan"
   },
   {
    "ten": "tối đa mỗi vòng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "vong": 1
  },
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "linh-phan-gay:30"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "LEGACY_CHUA_THANG"
 },
 {
  "key": "CT0010_NAM_VIET_VUONG",
  "legacyKey": "TRU_QUAN",
  "nhom": "C-moi",
  "poolIndex": 45,
  "heroCode": "HERO_31",
  "tuong": "Đinh Liễn",
  "slot": 1,
  "skill": "Nam Việt Vương",
  "text": "Trảm của Đinh Liễn gây thêm 20 sát thương lên địch Chính cao hơn ông. Khi ông Trảm trúng, ông rút 1 lá nếu mục tiêu bỏ trang bị.",
  "trigger": {
   "code": "passive",
   "label": "passive / thường trực có điều kiện",
   "confidence": 0.74,
   "evidence": "Trảm của"
  },
  "targetSuyLuan": {
   "code": "dich",
   "label": "địch",
   "confidence": 0.87,
   "evidence": "lên địch"
  },
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": "địch Chính cao hơn ông"
   }
  ],
  "so": [
   {
    "ten": "Trảm gây thêm",
    "loai": "TAN_CONG",
    "goc": 20,
    "heSo": 2.5,
    "dich": 50.0,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá rút nếu mục tiêu bỏ trang bị",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "tram-gay-them:20-neu-chinh-cao-hon",
   "tram-trung-muc-tieu-bo-trang-bi:rut-la:1"
  ],
  "canCtx": [
   "chinhMucTieuCaoHonActor"
  ],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_HOA_LU_KE",
  "legacyKey": "COT_KINH",
  "nhom": "B-DD47",
  "poolIndex": 45,
  "heroCode": "HERO_31",
  "tuong": "Đinh Liễn",
  "slot": 2,
  "skill": "Hoa Lư Kế",
  "text": "Khi người vừa gây sát thương gần nhất bị Trảm, ông có thể nhận thay 50 sát thương. Nếu ông còn sống sau khi nhận thay, ông gây 50 sát thương lên kẻ tấn công.",
  "trigger": {
   "code": "khi_gay_sat_thuong",
   "label": "khi gây sát thương",
   "confidence": 0.86,
   "evidence": "Khi người vừa gây sát thương"
  },
  "targetSuyLuan": {
   "code": "nguoi_duoc_chon",
   "label": "người được chọn / đánh dấu",
   "confidence": 0.87,
   "evidence": "người vừa gây sát thương gần nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-duoc-nhan-thay",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người vừa gây sát thương gần nhất đang bị Trảm; không khóa đội nhưng phải hỏi người chơi từng lần, không tự động nhận thay, không nhận thay bản thân"
   },
   {
    "role": "ke-tan-cong",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "kẻ đang Trảm người vừa gây sát thương gần nhất; chỉ bị phản khi ông chọn nhận thay và còn sống sau khi nhận thay"
   }
  ],
  "so": [
   {
    "ten": "nhận thay",
    "loai": "GIAM",
    "goc": 50,
    "heSo": 1,
    "dich": 50,
    "nguon": "DD47"
   },
   {
    "ten": "phản gây",
    "loai": "TAN_CONG",
    "goc": 50,
    "heSo": 2.5,
    "dich": 125,
    "nguon": "DD47"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "hỏi nhận thay từng lần (DD47)",
  "cucTri": null,
  "hieuUng": [
   "nhan-thay:50",
   "con-song:gay-ke-tan-cong:50"
  ],
  "canCtx": [],
  "phanBiet": [
   [
    "nguoi-duoc-nhan-thay",
    "ke-tan-cong"
   ]
  ],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_KHAI_QUOC_CONG",
  "legacyKey": "CO_LAU",
  "nhom": "B-DD47",
  "poolIndex": 46,
  "heroCode": "HERO_33",
  "tuong": "Nguyễn Bặc",
  "slot": 1,
  "skill": "Khai Quốc Công",
  "text": "Đầu trận, Nguyễn Bặc mọi người cùng màu lá phán xét gần nhất, người đó Võ tăng 10 tới hết trận. Khi người đó gây sát thương, Nguyễn Bặc hồi 20 máu.",
  "trigger": {
   "code": "dau_tran",
   "label": "đầu trận",
   "confidence": 0.98,
   "evidence": "Đầu trận"
  },
  "targetSuyLuan": {
   "code": "moi_nguoi",
   "label": "mọi người",
   "confidence": 0.87,
   "evidence": "mọi người"
  },
  "vaiTro": [
   {
    "role": "nguoi-nhan-vo",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "fallback: bản thân hoặc đồng minh Võ cao nhất"
   }
  ],
  "so": [
   {
    "ten": "Võ cộng (chỉ số, hiệu quả Trảm +25 qua công thức)",
    "loai": "TU_THANG",
    "goc": 10,
    "heSo": 1,
    "dich": 10,
    "nguon": "DD47"
   },
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 20,
    "heSo": 1,
    "dich": 20,
    "nguon": "DD47"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "nguoi-nhan-vo:vo-cong:10-toi-het-tran",
   "nguoi-do-gay-sat-thuong:hoi:20"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "text 'mọi người cùng màu lá phán xét gần nhất' lệch DD47 fallback 'bản thân/đồng minh Võ cao nhất' — giữ DD47 đã phán, chờ đối chiếu text"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_DINH_SU_QUAN",
  "legacyKey": "DINH_QUOC",
  "nhom": "C-moi",
  "poolIndex": 46,
  "heroCode": "HERO_33",
  "tuong": "Nguyễn Bặc",
  "slot": 2,
  "skill": "Định Sứ Quân",
  "text": "Pha hành động 1 lần mỗi lượt, ông bỏ 1 lá để hủy 1 trang bị của địch. Nếu địch còn trang bị khác, địch mất 30 máu.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Pha hành động"
  },
  "targetSuyLuan": {
   "code": "dich",
   "label": "địch",
   "confidence": 0.9,
   "evidence": "địch còn"
  },
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": "địch có trang bị"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "trang bị hủy",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "mất máu nếu còn trang bị khác",
    "loai": "TAN_CONG",
    "goc": 30,
    "heSo": 2.5,
    "dich": 75.0,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn địch + trang bị hủy",
  "cucTri": null,
  "hieuUng": [
   "bo-la:1",
   "huy-trang-bi-dich:1",
   "con-trang-bi-khac:mat-mau:30"
  ],
  "canCtx": [
   "mucTieuCoTrangBi"
  ],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_HOA_LU_THU",
  "legacyKey": "TRUNG_TIET",
  "nhom": "B-DD47",
  "poolIndex": 47,
  "heroCode": "HERO_32",
  "tuong": "Đinh Điền",
  "slot": 1,
  "skill": "Hoa Lư Thủ",
  "text": "Khi địch Trảm vào địch xa nhất cách Đinh Điền 1, ông bỏ 1 lá để giảm 60 sát thương. Mỗi vòng dùng tối đa 2 lần.",
  "trigger": {
   "code": "khi_bi_tram",
   "label": "khi bị Trảm",
   "confidence": 0.94,
   "evidence": "địch Trảm"
  },
  "targetSuyLuan": {
   "code": "dich_xa_nhat",
   "label": "địch xa nhất",
   "confidence": 0.93,
   "evidence": "địch xa nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "bản thân hoặc đồng minh cách 1"
   }
  ],
  "so": [
   {
    "ten": "giảm",
    "loai": "GIAM",
    "goc": 60,
    "heSo": 1,
    "dich": 60,
    "nguon": "DD47"
   },
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "boSung-text"
   },
   {
    "ten": "tối đa mỗi vòng",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "boSung-text"
   }
  ],
  "gioiHan": {
   "vong": 2
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn bỏ lá giảm sát thương",
  "cucTri": null,
  "hieuUng": [
   "bo-la:1",
   "giam-sat-thuong:60"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "text 'địch Trảm vào địch xa nhất cách Đinh Điền 1' khó đọc, lệch vai DD47 'bản thân/đồng minh cách 1' — giữ DD47 đã phán"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_NGOAI_GIAP_TUONG",
  "legacyKey": "CAN_VE",
  "nhom": "C-moi",
  "poolIndex": 47,
  "heroCode": "HERO_32",
  "tuong": "Đinh Điền",
  "slot": 2,
  "skill": "Ngoại Giáp Tướng",
  "text": "Binh lính cuối lượt của ông tăng thêm 5 lính. Khi binh lính gây sát thương, ông rút 1 lá nếu mục tiêu bỏ bài.",
  "trigger": {
   "code": "passive",
   "label": "passive / thường trực có điều kiện",
   "confidence": 0.74,
   "evidence": "Binh lính cuối lượt"
  },
  "targetSuyLuan": {
   "code": "muc_tieu",
   "label": "mục tiêu (của Trảm/skill)",
   "confidence": 0.88,
   "evidence": "mục tiêu"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lính cuối lượt cộng",
    "loai": "KHAC",
    "goc": 5,
    "heSo": 1,
    "dich": 5,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá rút nếu mục tiêu bỏ bài",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "linh-cuoi-luot-cong:5",
   "linh-gay-sat-thuong-muc-tieu-bo-bai:rut-la:1"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_NAM_TRIEU_BENH",
  "legacyKey": "BAO_NO",
  "nhom": "C-moi",
  "poolIndex": 48,
  "heroCode": "HERO_37",
  "tuong": "Lê Long Đĩnh",
  "slot": 1,
  "skill": "Nằm Triều Bệnh",
  "text": "Lê Long Đĩnh vào trận với 82% máu tối đa. Giai đoạn ra bài, một lần mỗi lượt, ông hồi 30 máu nhưng lượt này không rút thêm bài nhờ Chính.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "label": "giai đoạn ra bài",
   "confidence": 0.97,
   "evidence": "Giai đoạn ra bài"
  },
  "targetSuyLuan": {
   "code": "ban_than",
   "label": "bản thân",
   "confidence": 0.82,
   "evidence": "ông"
  },
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "máu vào trận phần trăm tối đa",
    "loai": "KHAC",
    "goc": 82,
    "heSo": 1,
    "dich": 82,
    "nguon": "text-chuan"
   },
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 30,
    "heSo": 1,
    "dich": 30,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": {
   "luot": 1
  },
  "hoiNguoiChoi": true,
  "prompt": "chọn hồi trong pha hành động",
  "cucTri": null,
  "hieuUng": [
   "vao-tran-mau:82-phan-tram-toi-da",
   "hoi:30",
   "luot-nay-khong-rut-them-nho-chinh"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_UNG_THIEN_BAO",
  "legacyKey": "TRAC_LAC",
  "nhom": "C-moi",
  "poolIndex": 48,
  "heroCode": "HERO_37",
  "tuong": "Lê Long Đĩnh",
  "slot": 2,
  "skill": "Ứng Thiên Bạo",
  "text": "Khi ông gây sát thương, ông gây thêm 40 sát thương và tự mất 30 máu. Nếu mục tiêu chết, ông hồi 60 máu.",
  "trigger": {
   "code": "khi_gay_sat_thuong",
   "label": "khi gây sát thương",
   "confidence": 0.9,
   "evidence": "Khi ông gây sát thương"
  },
  "targetSuyLuan": {
   "code": "muc_tieu",
   "label": "mục tiêu (của Trảm/skill)",
   "confidence": 0.88,
   "evidence": "mục tiêu"
  },
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": "mục tiêu sát thương"
   }
  ],
  "so": [
   {
    "ten": "gây thêm",
    "loai": "TAN_CONG",
    "goc": 40,
    "heSo": 2.5,
    "dich": 100.0,
    "nguon": "text-chuan"
   },
   {
    "ten": "tự mất máu",
    "loai": "KHAC",
    "goc": 30,
    "heSo": 1,
    "dich": 30,
    "nguon": "text-chuan"
   },
   {
    "ten": "hồi nếu mục tiêu chết",
    "loai": "HOI",
    "goc": 60,
    "heSo": 1,
    "dich": 60,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "gay-them:40",
   "tu-mat-mau:30",
   "muc-tieu-chet:hoi:60"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [
   "tự mất máu xếp KHAC (không nhân thang) — chưa phán riêng, chờ chốt H13"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_KHUYEN_LY_LEN",
  "legacyKey": "PHO_TA",
  "nhom": "B-DD47",
  "poolIndex": 49,
  "heroCode": "HERO_38",
  "tuong": "Đào Cam Mộc",
  "slot": 1,
  "skill": "Khuyến Lý Lên",
  "text": "Đầu trận, Đào Cam Mộc người ít binh lính nhất làm Tân Vương, người đó Chính tăng 20. Khi Tân Vương bị Trảm trúng, Đào Cam Mộc rút 1 lá.",
  "trigger": {
   "code": "dau_tran",
   "label": "đầu trận",
   "confidence": 0.98,
   "evidence": "Đầu trận"
  },
  "targetSuyLuan": {
   "code": "nguoi_it_binh_nhat",
   "label": "người ít binh lính nhất",
   "confidence": 0.93,
   "evidence": "người ít binh lính nhất"
  },
  "vaiTro": [
   {
    "role": "tan-vuong",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người ít binh lính nhất toàn bàn đầu trận; gồm bản thân, đồng minh và địch; hòa lính chọn trong nhóm ít nhất; không khóa đội"
   }
  ],
  "so": [
   {
    "ten": "Chính cộng",
    "loai": "KHAC",
    "goc": 20,
    "heSo": 1,
    "dich": 20,
    "nguon": "DD47"
   },
   {
    "ten": "lá rút",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "DD47"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn trong nhóm ít lính nhất khi hòa",
  "cucTri": {
   "role": "tan-vuong",
   "truong": "soBinhLinh",
   "chon": "it-nhat",
   "phamVi": "toan-bo-khong-khoa-doi",
   "loc": null
  },
  "hieuUng": [
   "tan-vuong:chinh-cong:20",
   "tan-vuong-bi-tram-trung:rut-la:1"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_THAI_PHO_TRIEU",
  "legacyKey": "MUU_DINH",
  "nhom": "B-DD47",
  "poolIndex": 49,
  "heroCode": "HERO_38",
  "tuong": "Đào Cam Mộc",
  "slot": 2,
  "skill": "Thái Phó Triều",
  "text": "Đầu lượt người nhiều binh lính nhất, ông có thể bỏ 1 lá để người đó hồi 50 máu. Mỗi vòng dùng tối đa 2 lần.",
  "trigger": {
   "code": "dau_luot",
   "label": "đầu lượt",
   "confidence": 0.96,
   "evidence": "Đầu lượt"
  },
  "targetSuyLuan": {
   "code": "nguoi_nhieu_binh_nhat",
   "label": "người nhiều binh lính nhất",
   "confidence": 0.93,
   "evidence": "người nhiều binh lính nhất"
  },
  "vaiTro": [
   {
    "role": "nguoi-nhieu-linh-nhat",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người nhiều binh lính nhất toàn bàn đang bắt đầu lượt; gồm bản thân, đồng minh và địch; hòa lính đều thuộc nhóm nhiều nhất; không khóa đội nhưng phải hỏi người chơi bỏ 1 lá hồi 50 hay bỏ qua, không tự động hồi, mỗi vòng tối đa 2 lần"
   }
  ],
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 50,
    "heSo": 1,
    "dich": 50,
    "nguon": "DD47"
   },
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "DD47"
   }
  ],
  "gioiHan": {
   "vong": 2
  },
  "hoiNguoiChoi": true,
  "prompt": "hỏi bỏ 1 lá hồi hay bỏ qua (DD47)",
  "cucTri": {
   "role": "nguoi-nhieu-linh-nhat",
   "truong": "soBinhLinh",
   "chon": "nhieu-nhat",
   "phamVi": "toan-bo-khong-khoa-doi",
   "loc": null
  },
  "hieuUng": [
   "bo-la:1",
   "hoi:50"
  ],
  "canCtx": [],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "CT0010_BIEN_AI_GIU",
  "legacyKey": "AO_CHAM",
  "nhom": "C-moi",
  "poolIndex": 50,
  "heroCode": "HERO_45",
  "tuong": "Thân Cảnh Phúc",
  "slot": 1,
  "skill": "Biên Ải Giữ",
  "text": "Khi địch cách Thân Cảnh Phúc trên 1 dùng Trảm vào đội ông, sát thương giảm 40. Ông rút 1 lá nếu địch bỏ trang bị để vẫn gây đủ sát thương.",
  "trigger": {
   "code": "khi_bi_tram",
   "label": "khi bị Trảm",
   "confidence": 0.94,
   "evidence": "dùng Trảm vào"
  },
  "targetSuyLuan": {
   "code": "dong_minh",
   "label": "đồng minh / cùng đội",
   "confidence": 0.92,
   "evidence": "đội ông"
  },
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "đội bị Trảm"
   },
   {
    "role": "ke-tan-cong",
    "side": "dich",
    "dieuKien": "địch cách trên 1"
   }
  ],
  "so": [
   {
    "ten": "khoảng cách địch trên",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   },
   {
    "ten": "giảm sát thương",
    "loai": "GIAM",
    "goc": 40,
    "heSo": 1,
    "dich": 40,
    "nguon": "text-chuan"
   },
   {
    "ten": "lá rút nếu địch bỏ trang bị",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "text-chuan"
   }
  ],
  "gioiHan": null,
  "hoiNguoiChoi": true,
  "prompt": "chọn kích giảm sát thương",
  "cucTri": null,
  "hieuUng": [
   "giam-sat-thuong:40",
   "dich-bo-trang-bi:rut-la:1"
  ],
  "canCtx": [
   "kcKeTanCongTren1"
  ],
  "phanBiet": [],
  "lo": [],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 },
 {
  "key": "DD47_PHO_MA_LY",
  "legacyKey": "VUON_TRONG",
  "nhom": "B-DD47",
  "poolIndex": 50,
  "heroCode": "HERO_45",
  "tuong": "Thân Cảnh Phúc",
  "slot": 2,
  "skill": "Phò Mã Lý",
  "text": "Khi mọi người trong khoảng cách 2 nữ hoặc vua bị Trảm, ông gây 50 sát thương lên kẻ tấn công. Mỗi vòng chỉ kích hoạt 1 lần.",
  "trigger": {
   "code": "khi_bi_tram",
   "label": "khi bị Trảm",
   "confidence": 0.94,
   "evidence": "bị Trảm"
  },
  "targetSuyLuan": {
   "code": "moi_nguoi",
   "label": "mọi người",
   "confidence": 0.91,
   "evidence": "mọi người"
  },
  "vaiTro": [
   {
    "role": "nguoi-bi-tram-kich-phan",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "nữ hoặc vua theo danh sách V2 §9, trong KC 2"
   },
   {
    "role": "ke-tan-cong",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "phản gây",
    "loai": "TAN_CONG",
    "goc": 50,
    "heSo": 2.5,
    "dich": 125,
    "nguon": "DD47"
   },
   {
    "ten": "khoảng cách kích",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2,
    "nguon": "boSung-text"
   },
   {
    "ten": "tối đa mỗi vòng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1,
    "nguon": "boSung-text"
   }
  ],
  "gioiHan": {
   "vong": 1
  },
  "hoiNguoiChoi": false,
  "prompt": null,
  "cucTri": null,
  "hieuUng": [
   "gay-ke-tan-cong:50"
  ],
  "canCtx": [
   "nguoiBiTramLaNuHoacVuaKC2"
  ],
  "phanBiet": [],
  "lo": [
   "danh sách nữ/vua V2 §9 chưa có máy đọc trong căn cứ cụm02 — engine cấp ctx"
  ],
  "thangTrangThai": "DA_THANG_THEO_LOAI"
 }
];
