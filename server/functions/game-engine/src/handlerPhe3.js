// CT0010 cụm03-phe3 — policy/hiệu ứng 50 kỹ năng phe Đông A (25 tướng x 2 slot).
// Bệ hạ chuẩn y nối đủ 200 + đọc/sửa/test/commit/push đúng worktree server CT0010
// (2026-12-30); file này ở staging thi-hanh, CHƯA sửa shared/push/ghi máy.
// Nguồn: skill100_data.js nguyên văn 50 kỹ năng; 21 kỹ năng giữ nguyên vai trò/
// phía/số policy DD47-DD202 trong handlerDd47.js; 29 kỹ năng còn lại policy suy
// thẳng từ nguyên văn (chỗ thiếu căn cứ ghi `lo`, plan fail-closed).
// Thang phán 2026-12-31 06:17: TAN_CONG kỹ năng giữ nguyên x1 (kể cả số
// Chính/Trí/lính phẳng/Trảm cộng); x2,5 chỉ đòn Trảm = 2,5 x Võ ở engine.
// GIAM/HOI/KHAC/TU_THANG x1, không nhân chồng. Định nghĩa TAN_CONG còn chờ chốt
// H13 ("chỉ Võ khi đi đánh" vs tiền lệ DD47): số TAN_CONG không phải Võ trực
// tiếp mang trangThaiThang CHO_CHOT_H13; options.yeuCauThangDaChot=true thì
// plan fail-closed thay vì kích. Làm tròn số lẻ cũng chưa chốt: giữ nguyên
// giá trị chính xác, engine không được tự làm tròn.
// Module thuần: không đọc env, không sửa state. planPhe3Effect trả hiệu ứng
// dạng op đã giải số để engine thi hành; chặn mọi ca thiếu/sai TRƯỚC đột biến.
// Sinh phần dữ liệu bằng tao-handler-phe3.mjs, không sửa tay giữa hai mốc DATA.
export const SIDE = Object.freeze({
  SELF: "ban-than", ALLY_OTHER: "dong-minh-khac",
  ALLY_OR_SELF: "dong-minh-hoac-ban-than", ENEMY: "dich",
  TOAN_BO: "toan-bo-khong-khoa-doi", ENEMY_OR_ALLY_OTHER: "dich-hoac-dong-minh-khac",
});
export const HE_SO_THEO_LOAI = Object.freeze({ TAN_CONG: 1, GIAM: 1, HOI: 1, KHAC: 1, TU_THANG: 1 }); // phán 06:17

function deepFreeze(v) {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    for (const x of Object.values(v)) deepFreeze(x);
    Object.freeze(v);
  }
  return v;
}

//__DATA_START__
export const PHE3_POLICY = deepFreeze([
 {
  "key": "DD47_THAI_TONG_TRIEU",
  "skillName": "Thái Tông Triều",
  "vanBanChuan": "Giai đoạn ra bài, một lần mỗi lượt, chọn một người chơi khác nhận Triều Ấn. Người giữ Triều Ấn trữ bài thêm một lá và Trảm gây thêm sát thương bằng một phần tư Chính của Trần Cảnh.",
  "heroName": "Trần Cảnh",
  "heroId": 48,
  "heroCode": "HERO_48",
  "poolIndex": 51,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 478,
   "vo": 77,
   "tri": 65,
   "chinh": 78,
   "thong": 74
  },
  "maxHpChuan": 478,
  "triggerSkill100": "giai_doan_ra_bai",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "giai_doan_ra_bai"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "luot",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-nhan-trieu-an",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "Trảm cộng 1/4 Chính (giá trị mốc)",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "chi-so-phan",
     "chiSo": "chinh",
     "tu": 1,
     "mau": 4
    },
    "gocMocDd47": 19.5,
    "dichMocDd47": 19.5,
    "voTrucTiep": false
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "gan-trieu-an",
    "role": "nguoi-nhan-trieu-an",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "tru-bai-cong",
    "role": "nguoi-nhan-trieu-an",
    "tenSo": "trữ cộng",
    "dieuKien": null
   },
   {
    "op": "tram-cong-sat-thuong",
    "role": "nguoi-nhan-trieu-an",
    "tenSo": "Trảm cộng 1/4 Chính (giá trị mốc)",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "KHAI_TRIEU",
  "lo": [
   "Nguyên văn 'một người chơi khác' nhưng policy DD47 cho phép dong-minh-hoac-ban-than (gồm bản thân) — giữ DD47, chờ chốt khi mở allowlist."
  ]
 },
 {
  "key": "DD47_NHUONG_NGOI_SOM",
  "skillName": "Nhường Ngôi Sớm",
  "vanBanChuan": "Khi Trần Cảnh dưới nửa máu, chuyển Triều Ấn cho một người chơi khác và hồi 70 máu. Người nhận Triều Ấn được dùng thêm một Trảm trong lượt kế.",
  "heroName": "Trần Cảnh",
  "heroId": 48,
  "heroCode": "HERO_48",
  "poolIndex": 51,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 478,
   "vo": 77,
   "tri": 65,
   "chinh": 78,
   "thong": 74
  },
  "maxHpChuan": 478,
  "triggerSkill100": "passive",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi-duoi-nua-mau"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": "duoi-nua",
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-nhan-an",
    "side": "dong-minh-khac",
    "dieuKien": "chuyển ấn cho người khác"
   }
  ],
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "congThuc": {
     "kind": "phang",
     "goc": 70
    },
    "gocMocDd47": 70,
    "dichMocDd47": 70,
    "voTrucTiep": false
   },
   {
    "ten": "Trảm thêm (số lần)",
    "loai": "TU_THANG",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "chuyen-trieu-an",
    "role": "nguoi-nhan-an",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "hoi-mau",
    "role": "actor",
    "tenSo": "hồi",
    "dieuKien": null
   },
   {
    "op": "tram-them-luot-ke",
    "role": "nguoi-nhan-an",
    "tenSo": "Trảm thêm (số lần)",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "NHUONG_NGOI",
  "lo": []
 },
 {
  "key": "DD47_THAI_SU_QUYEN",
  "skillName": "Thái Sư Quyền",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác bỏ một lá trên tay hoặc một trang bị. Nếu họ không bỏ, Trần Thủ Độ rút một lá.",
  "heroName": "Trần Thủ Độ",
  "heroId": 49,
  "heroCode": "HERO_49",
  "poolIndex": 52,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 500,
   "vo": 40,
   "tri": 72,
   "chinh": 66,
   "thong": 26
  },
  "maxHpChuan": 500,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-bi-ep-bo-la",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá bỏ/rút",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "ep-bo-la-tay-hoac-trang-bi",
    "role": "nguoi-bi-ep-bo-la",
    "tenSo": "lá bỏ/rút",
    "dieuKien": null
   },
   {
    "op": "actor-rut-la",
    "role": "actor",
    "tenSo": "lá bỏ/rút",
    "dieuKien": "nếu họ không bỏ"
   }
  ],
  "legacyCungViTri": "CHUYEN_CHE",
  "lo": []
 },
 {
  "key": "DD47_GIU_TRIEU_TRAN",
  "skillName": "Giữ Triều Trần",
  "vanBanChuan": "Khi một người chơi khác sắp chịu sát thương, Trần Thủ Độ bỏ một lá để giảm sát thương đó bằng Chính của mình. Mỗi vòng dùng một lần.",
  "heroName": "Trần Thủ Độ",
  "heroId": 49,
  "heroCode": "HERO_49",
  "poolIndex": 52,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 500,
   "vo": 40,
   "tri": 72,
   "chinh": 66,
   "thong": 26
  },
  "maxHpChuan": 500,
  "triggerSkill100": "khi_nhan_sat_thuong",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_nhan_sat_thuong"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   },
   {
    "phamVi": "context",
    "truong": "satThuongSapNhan",
    "kieu": "so-duong"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-khac",
    "dieuKien": "người khác sắp nhận sát thương"
   }
  ],
  "so": [
   {
    "ten": "giảm =Chính (giá trị mốc)",
    "loai": "GIAM",
    "congThuc": {
     "kind": "chi-so",
     "chiSo": "chinh"
    },
    "gocMocDd47": 66,
    "dichMocDd47": 66,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "giam-sat-thuong",
    "role": "nguoi-duoc-giam",
    "tenSo": "giảm =Chính (giá trị mốc)",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "DOAT_QUYEN",
  "lo": []
 },
 {
  "key": "CT0010_KHANG_NGUYEN_HAI",
  "skillName": "Kháng Nguyên Hai",
  "vanBanChuan": "Trảm của Trần Thánh Tông gây thêm sát thương bằng một phần tư Thống. Khi Trảm trúng, binh lính cuối lượt tấn công thêm năm người.",
  "heroName": "Trần Thánh Tông",
  "heroId": 51,
  "heroCode": "HERO_51",
  "poolIndex": 53,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 460,
   "vo": 87,
   "tri": 71,
   "chinh": 86,
   "thong": 86
  },
  "maxHpChuan": 460,
  "triggerSkill100": "passive",
  "targetSkill100": "ban_than",
  "trigger": [
   "passive",
   "khi_tram_trung"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "Trảm cộng 1/4 Thống",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "chi-so-phan",
     "chiSo": "thong",
     "tu": 1,
     "mau": 4
    },
    "voTrucTiep": false
   },
   {
    "ten": "binh lính tấn công thêm người",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 5
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "tram-cong-sat-thuong",
    "role": "ban-than",
    "tenSo": "Trảm cộng 1/4 Thống",
    "dieuKien": null
   },
   {
    "op": "binh-linh-tan-cong-them-nguoi",
    "role": "ban-than",
    "tenSo": "binh lính tấn công thêm người",
    "dieuKien": "khi Trảm trúng"
   }
  ],
  "legacyCungViTri": "HOI_NGHI",
  "lo": []
 },
 {
  "key": "DD47_THUONG_HOANG_TRI",
  "skillName": "Thượng Hoàng Trị",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác hồi 50 máu hoặc rút một lá. Trần Thánh Tông không dùng Trảm trong lượt đã chọn hồi máu.",
  "heroName": "Trần Thánh Tông",
  "heroId": 51,
  "heroCode": "HERO_51",
  "poolIndex": 53,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 460,
   "vo": 87,
   "tri": 71,
   "chinh": 86,
   "thong": 86
  },
  "maxHpChuan": 460,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [
   {
    "khoa": "nhanh",
    "hopLe": [
     "hoi",
     "rut"
    ]
   }
  ],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-nhan-hoi-rut",
    "side": "dong-minh-khac",
    "dieuKien": "một người khác"
   }
  ],
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "congThuc": {
     "kind": "phang",
     "goc": 50
    },
    "gocMocDd47": 50,
    "dichMocDd47": 50,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "hoi-mau",
    "role": "nguoi-nhan-hoi-rut",
    "tenSo": "hồi",
    "dieuKien": "nhánh hoi"
   },
   {
    "op": "rut-la",
    "role": "nguoi-nhan-hoi-rut",
    "tenSo": null,
    "dieuKien": "nhánh rut (1 lá, nguyên văn)"
   },
   {
    "op": "cam-tram-luot-nay",
    "role": "actor",
    "tenSo": null,
    "dieuKien": "nếu chọn hồi máu"
   }
  ],
  "legacyCungViTri": "DIEN_HONG",
  "lo": []
 },
 {
  "key": "CT0010_TRUC_LAM_THIEN",
  "skillName": "Trúc Lâm Thiền",
  "vanBanChuan": "Khi bị Trảm, Trần Nhân Tông có thể không Đỡ để giảm sát thương bằng Trí của mình. Nếu sống sót, hồi 40 máu.",
  "heroName": "Trần Nhân Tông",
  "heroId": 52,
  "heroCode": "HERO_52",
  "poolIndex": 54,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 462,
   "vo": 62,
   "tri": 74,
   "chinh": 90,
   "thong": 92
  },
  "maxHpChuan": 462,
  "triggerSkill100": "khi_bi_tram",
  "targetSkill100": "ban_than",
  "trigger": [
   "khi_bi_tram"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "khongDo",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "context",
    "truong": "satThuongTram",
    "kieu": "so-duong"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "giảm =Trí",
    "loai": "GIAM",
    "congThuc": {
     "kind": "chi-so",
     "chiSo": "tri"
    },
    "voTrucTiep": false
   },
   {
    "ten": "hồi khi sống sót",
    "loai": "HOI",
    "congThuc": {
     "kind": "phang",
     "goc": 40
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "giam-sat-thuong",
    "role": "ban-than",
    "tenSo": "giảm =Trí",
    "dieuKien": null
   },
   {
    "op": "hoi-mau",
    "role": "ban-than",
    "tenSo": "hồi khi sống sót",
    "dieuKien": "nếu sống sót"
   }
  ],
  "legacyCungViTri": "XUAT_GIA",
  "lo": []
 },
 {
  "key": "DD47_DIEN_HONG_NGHI",
  "skillName": "Diên Hồng Nghị",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn tối đa hai người chơi khác, mỗi người rút một lá. Binh lính của Trần Nhân Tông cuối lượt gây thêm 10 sát thương.",
  "heroName": "Trần Nhân Tông",
  "heroId": 52,
  "heroCode": "HERO_52",
  "poolIndex": 54,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 462,
   "vo": 62,
   "tri": 74,
   "chinh": 90,
   "thong": 92
  },
  "maxHpChuan": 462,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "moi_nguoi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-rut",
    "side": "dong-minh-khac",
    "dieuKien": "tối đa 2 đồng minh khác"
   }
  ],
  "so": [
   {
    "ten": "lính cộng phẳng",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 10
    },
    "gocMocDd47": 10,
    "dichMocDd47": 10,
    "voTrucTiep": false
   },
   {
    "ten": "đồng minh rút tối đa",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "gocMocDd47": 2,
    "dichMocDd47": 2,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "rut-la",
    "role": "nguoi-rut",
    "tenSo": null,
    "dieuKien": "tối đa 2 người, mỗi người 1 lá (nguyên văn)"
   },
   {
    "op": "binh-linh-cong-sat-thuong",
    "role": "actor",
    "tenSo": "lính cộng phẳng",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "TU_BI",
  "lo": [
   "Vai trò nguoi-rut là một người; chọn 2 người cần danh sách mục tiêu ở tầng engine (options.nguoiNhanIds), module chưa cưỡng chế đủ danh sách như Quốc Hiệu Mới."
  ]
 },
 {
  "key": "CT0010_HUNG_DAO_VUONG",
  "skillName": "Hưng Đạo Vương",
  "vanBanChuan": "Binh lính cuối lượt tăng thêm mười người. Khi binh lính gây sát thương, mục tiêu bỏ một lá trên tay nếu có.",
  "heroName": "Trần Quốc Tuấn",
  "heroId": 53,
  "heroCode": "HERO_53",
  "poolIndex": 55,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 492,
   "vo": 88,
   "tri": 92,
   "chinh": 72,
   "thong": 98
  },
  "maxHpChuan": 492,
  "triggerSkill100": "passive",
  "targetSkill100": "muc_tieu",
  "trigger": [
   "passive",
   "khi_binh_linh_gay_sat_thuong"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   },
   {
    "role": "muc-tieu-binh-linh",
    "side": "dich",
    "dieuKien": "mục tiêu bị binh lính tấn công"
   }
  ],
  "so": [
   {
    "ten": "binh lính tăng thêm người",
    "loai": "TU_THANG",
    "congThuc": {
     "kind": "phang",
     "goc": 10
    },
    "voTrucTiep": false
   },
   {
    "ten": "mục tiêu bỏ lá tay",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "binh-linh-tang-nguoi",
    "role": "ban-than",
    "tenSo": "binh lính tăng thêm người",
    "dieuKien": null
   },
   {
    "op": "muc-tieu-bo-la-tay",
    "role": "muc-tieu-binh-linh",
    "tenSo": "mục tiêu bỏ lá tay",
    "dieuKien": "khi binh lính gây sát thương, nếu có lá"
   }
  ],
  "legacyCungViTri": "HICH_TUONG",
  "lo": [
   "Phía muc-tieu-binh-linh suy từ 'tấn công' là địch; nguyên văn chỉ nói 'mục tiêu'."
  ]
 },
 {
  "key": "CT0010_BINH_THU_LUOC",
  "skillName": "Binh Thư Lược",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, xem hai lá trên cùng bộ bài, giữ một lá và đặt lá còn lại xuống cuối bộ bài. Trảm trong lượt này bỏ qua một khoảng cách.",
  "heroName": "Trần Quốc Tuấn",
  "heroId": 53,
  "heroCode": "HERO_53",
  "poolIndex": 55,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 492,
   "vo": 88,
   "tri": 92,
   "chinh": 72,
   "thong": 98
  },
  "maxHpChuan": 492,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [
   {
    "khoa": "laGiuIndex",
    "hopLe": [
     0,
     1
    ]
   }
  ],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá xem trên cùng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá giữ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "khoảng cách Trảm bỏ qua",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "xem-la-tren-cung",
    "role": "ban-than",
    "tenSo": "lá xem trên cùng",
    "dieuKien": null
   },
   {
    "op": "giu-la-dat-la-con-lai-cuoi-bo",
    "role": "ban-than",
    "tenSo": "lá giữ",
    "dieuKien": null
   },
   {
    "op": "tram-bo-qua-khoang-cach",
    "role": "ban-than",
    "tenSo": "khoảng cách Trảm bỏ qua",
    "dieuKien": "Trảm trong lượt này"
   }
  ],
  "legacyCungViTri": "VAN_KIEP",
  "lo": []
 },
 {
  "key": "CT0010_CHUONG_DUONG_DO",
  "skillName": "Chương Dương Độ",
  "vanBanChuan": "Khi dùng Trảm, có thể bỏ một lá để Trảm gây thêm sát thương bằng một phần ba Võ. Nếu mục tiêu Đỡ được, họ bỏ một trang bị.",
  "heroName": "Trần Quang Khải",
  "heroId": 54,
  "heroCode": "HERO_54",
  "poolIndex": 56,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 462,
   "vo": 92,
   "tri": 54,
   "chinh": 50,
   "thong": 52
  },
  "maxHpChuan": 462,
  "triggerSkill100": "khi_tram_trung",
  "targetSkill100": "muc_tieu",
  "trigger": [
   "khi_dung_tram"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "muc-tieu-tram",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "Trảm cộng 1/3 Võ",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "chi-so-phan",
     "chiSo": "vo",
     "tu": 1,
     "mau": 3
    },
    "voTrucTiep": true
   },
   {
    "ten": "trang bị bỏ khi Đỡ được",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": "lá bỏ",
    "dieuKien": null
   },
   {
    "op": "tram-cong-sat-thuong",
    "role": "muc-tieu-tram",
    "tenSo": "Trảm cộng 1/3 Võ",
    "dieuKien": null
   },
   {
    "op": "muc-tieu-bo-trang-bi",
    "role": "muc-tieu-tram",
    "tenSo": "trang bị bỏ khi Đỡ được",
    "dieuKien": "nếu mục tiêu Đỡ được"
   }
  ],
  "legacyCungViTri": "DOAT_SAO",
  "lo": []
 },
 {
  "key": "CT0010_HAM_TU_QUAN",
  "skillName": "Hàm Tử Quan",
  "vanBanChuan": "Khi một người chơi khác dùng Trảm vào Trần Quang Khải, khoảng cách từ họ tới ông tăng một trong lượt đó. Nếu họ vẫn Trảm trúng, ông rút một lá.",
  "heroName": "Trần Quang Khải",
  "heroId": 54,
  "heroCode": "HERO_54",
  "poolIndex": 56,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 462,
   "vo": 92,
   "tri": 54,
   "chinh": 50,
   "thong": 52
  },
  "maxHpChuan": 462,
  "triggerSkill100": "khi_bi_tram",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_bi_tram"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ke-tram",
    "side": "dich",
    "dieuKien": "người khác dùng Trảm vào actor"
   }
  ],
  "so": [
   {
    "ten": "khoảng cách từ kẻ Trảm cộng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá rút khi vẫn trúng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "tang-khoang-cach-tu-ke-tram",
    "role": "ke-tram",
    "tenSo": "khoảng cách từ kẻ Trảm cộng",
    "dieuKien": "trong lượt đó"
   },
   {
    "op": "rut-la",
    "role": "actor",
    "tenSo": "lá rút khi vẫn trúng",
    "dieuKien": "nếu họ vẫn Trảm trúng"
   }
  ],
  "legacyCungViTri": "TUNG_BINH",
  "lo": []
 },
 {
  "key": "DD47_CHIEU_VAN_VUONG",
  "skillName": "Chiêu Văn Vương",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác, hai người trao đổi một lá trên tay. Nếu lá nhận được là Cẩm Nang, Trần Nhật Duật rút thêm một lá.",
  "heroName": "Trần Nhật Duật",
  "heroId": 55,
  "heroCode": "HERO_55",
  "poolIndex": 57,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 512,
   "vo": 97,
   "tri": 57,
   "chinh": 54,
   "thong": 58
  },
  "maxHpChuan": 512,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [
   {
    "khoa": "laTraoId",
    "hopLe": "id"
   }
  ],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   },
   {
    "phamVi": "nguoi-trao-doi",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-trao-doi",
    "side": "dong-minh-khac",
    "dieuKien": "một người khác"
   }
  ],
  "so": [
   {
    "ten": "lá trao đổi",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "trao-doi-la-tay",
    "role": "nguoi-trao-doi",
    "tenSo": "lá trao đổi",
    "dieuKien": null
   },
   {
    "op": "rut-la",
    "role": "actor",
    "tenSo": null,
    "dieuKien": "nếu lá nhận được là Cẩm Nang (1 lá, nguyên văn)"
   }
  ],
  "legacyCungViTri": "DONG_HOA",
  "lo": []
 },
 {
  "key": "CT0010_THONG_NGON_SU",
  "skillName": "Thông Ngôn Sứ",
  "vanBanChuan": "Khi một người chơi khác dùng Cẩm Nang, Trần Nhật Duật có thể bỏ một lá cùng màu để hủy Cẩm Nang đó. Mỗi vòng dùng một lần.",
  "heroName": "Trần Nhật Duật",
  "heroId": 55,
  "heroCode": "HERO_55",
  "poolIndex": 57,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 512,
   "vo": 97,
   "tri": 57,
   "chinh": 54,
   "thong": 58
  },
  "maxHpChuan": 512,
  "triggerSkill100": "khi_dung_cam_nang",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_dung_cam_nang"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "coLaCungMau",
    "giaTri": true
   },
   {
    "khoa": "daChonKichHoat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-dung-cam-nang",
    "side": "dich-hoac-dong-minh-khac",
    "dieuKien": "một người chơi khác dùng Cẩm Nang"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ cùng màu",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la-cung-mau",
    "role": "actor",
    "tenSo": "lá bỏ cùng màu",
    "dieuKien": null
   },
   {
    "op": "huy-cam-nang",
    "role": "nguoi-dung-cam-nang",
    "tenSo": null,
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "BON_TOC",
  "lo": [
   "Nguyên văn không khóa phía người dùng Cẩm Nang; policy để người chơi chọn kích hoạt từng lần, không tự hủy Cẩm Nang đồng minh."
  ]
 },
 {
  "key": "CT0010_BOP_NAT_CAM",
  "skillName": "Bóp Nát Cam",
  "vanBanChuan": "Khi bị từ chối dùng Trảm vì khoảng cách hoặc giới hạn lượt, Trần Quốc Toản mất 30 máu để dùng một Trảm không giới hạn khoảng cách. Mỗi lượt dùng một lần.",
  "heroName": "Trần Quốc Toản",
  "heroId": 56,
  "heroCode": "HERO_56",
  "poolIndex": 58,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 396,
   "vo": 76,
   "tri": 60,
   "chinh": 58,
   "thong": 64
  },
  "maxHpChuan": 396,
  "triggerSkill100": "khi_tram_trung",
  "targetSkill100": "ban_than",
  "trigger": [
   "khi_bi_tu_choi_tram"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "luot",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [
   {
    "khoa": "lyDoTuChoi",
    "hopLe": [
     "khoang-cach",
     "gioi-han-luot"
    ]
   }
  ],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "máu mất tự trả",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 30
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "mat-mau-tu-tra",
    "role": "ban-than",
    "tenSo": "máu mất tự trả",
    "dieuKien": null
   },
   {
    "op": "dung-tram-khong-gioi-han-khoang-cach",
    "role": "ban-than",
    "tenSo": null,
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "NAT_CAM",
  "lo": []
 },
 {
  "key": "CT0010_PHA_CUONG_DICH",
  "skillName": "Phá Cường Địch",
  "vanBanChuan": "Trảm gây thêm sát thương bằng số máu đã mất chia mười, tối đa 40. Khi dưới nửa máu, binh lính cuối lượt tăng thêm năm người.",
  "heroName": "Trần Quốc Toản",
  "heroId": 56,
  "heroCode": "HERO_56",
  "poolIndex": 58,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 396,
   "vo": 76,
   "tri": 60,
   "chinh": 58,
   "thong": 64
  },
  "maxHpChuan": 396,
  "triggerSkill100": "passive",
  "targetSkill100": "ban_than",
  "trigger": [
   "passive"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "Trảm cộng máu đã mất/10 tối đa",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "mau-da-mat-chia",
     "chia": 10,
     "tran": 40
    },
    "voTrucTiep": false
   },
   {
    "ten": "binh lính tăng thêm người khi dưới nửa máu",
    "loai": "TU_THANG",
    "congThuc": {
     "kind": "phang",
     "goc": 5
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "tram-cong-sat-thuong",
    "role": "ban-than",
    "tenSo": "Trảm cộng máu đã mất/10 tối đa",
    "dieuKien": null
   },
   {
    "op": "binh-linh-tang-nguoi",
    "role": "ban-than",
    "tenSo": "binh lính tăng thêm người khi dưới nửa máu",
    "dieuKien": "khi dưới nửa máu"
   }
  ],
  "legacyCungViTri": "CO_NGHIA",
  "lo": []
 },
 {
  "key": "CT0010_QUY_NUOC_NAM",
  "skillName": "Quỷ Nước Nam",
  "vanBanChuan": "Khi sắp chết, Trần Bình Trọng gây sát thương bằng Võ của mình lên kẻ vừa gây sát thương. Sau đó ông chết, không hồi sinh bằng lá hồi máu.",
  "heroName": "Trần Bình Trọng",
  "heroId": 57,
  "heroCode": "HERO_57",
  "poolIndex": 59,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 412,
   "vo": 81,
   "tri": 63,
   "chinh": 62,
   "thong": 70
  },
  "maxHpChuan": 412,
  "triggerSkill100": "khi_gay_sat_thuong",
  "targetSkill100": "ban_than",
  "trigger": [
   "khi_sap_chet"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "context",
    "truong": "satThuongChiTu",
    "kieu": "so-duong"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ke-gay-sat-thuong",
    "side": "dich",
    "dieuKien": "kẻ vừa gây sát thương"
   }
  ],
  "so": [
   {
    "ten": "gây =Võ",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "chi-so",
     "chiSo": "vo"
    },
    "voTrucTiep": true
   }
  ],
  "hieuUng": [
   {
    "op": "gay-sat-thuong",
    "role": "ke-gay-sat-thuong",
    "tenSo": "gây =Võ",
    "dieuKien": null
   },
   {
    "op": "actor-chet-khong-hoi-sinh-la-hoi-mau",
    "role": "actor",
    "tenSo": null,
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "BAO_QUOC",
  "lo": []
 },
 {
  "key": "CT0010_THIEN_MAC_THU",
  "skillName": "Thiên Mạc Thủ",
  "vanBanChuan": "Khi đứng yên không dùng Trảm trong lượt, cuối lượt hồi 50 máu và trữ bài thêm một lá. Lượt kế Trảm gây thêm 30 sát thương.",
  "heroName": "Trần Bình Trọng",
  "heroId": 57,
  "heroCode": "HERO_57",
  "poolIndex": 59,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 412,
   "vo": 81,
   "tri": 63,
   "chinh": 62,
   "thong": 70
  },
  "maxHpChuan": 412,
  "triggerSkill100": "cuoi_luot",
  "targetSkill100": "ban_than",
  "trigger": [
   "cuoi_luot"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "daDungTramTrongLuot",
    "giaTri": false
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "hồi cuối lượt",
    "loai": "HOI",
    "congThuc": {
     "kind": "phang",
     "goc": 50
    },
    "voTrucTiep": false
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "Trảm cộng lượt kế",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 30
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "hoi-mau",
    "role": "ban-than",
    "tenSo": "hồi cuối lượt",
    "dieuKien": null
   },
   {
    "op": "tru-bai-cong",
    "role": "ban-than",
    "tenSo": "trữ cộng",
    "dieuKien": null
   },
   {
    "op": "tram-cong-sat-thuong-luot-ke",
    "role": "ban-than",
    "tenSo": "Trảm cộng lượt kế",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "QUY_NAM",
  "lo": []
 },
 {
  "key": "CT0010_VAN_DON_THANG",
  "skillName": "Vân Đồn Thắng",
  "vanBanChuan": "Khi Trảm trúng, mục tiêu bỏ một trang bị hoặc hai lá trên tay. Nếu họ bỏ trang bị, Trần Khánh Dư rút một lá.",
  "heroName": "Trần Khánh Dư",
  "heroId": 58,
  "heroCode": "HERO_58",
  "poolIndex": 60,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 500,
   "vo": 86,
   "tri": 66,
   "chinh": 66,
   "thong": 76
  },
  "maxHpChuan": 500,
  "triggerSkill100": "khi_tram_trung",
  "targetSkill100": "muc_tieu",
  "trigger": [
   "khi_tram_trung"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "trang bị bỏ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá tay bỏ thay trang bị",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá rút khi họ bỏ trang bị",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "muc-tieu-bo-trang-bi-hoac-la-tay",
    "role": "muc-tieu",
    "tenSo": "trang bị bỏ",
    "dieuKien": null
   },
   {
    "op": "rut-la",
    "role": "actor",
    "tenSo": "lá rút khi họ bỏ trang bị",
    "dieuKien": "nếu họ bỏ trang bị"
   }
  ],
  "legacyCungViTri": "BAN_THAN",
  "lo": []
 },
 {
  "key": "DD47_CAT_LUONG_NGUYEN",
  "skillName": "Cắt Lương Nguyên",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác, họ trữ bài ít đi hai lá trong vòng này. Binh lính của Trần Khánh Dư cuối lượt ưu tiên tấn công người đó nếu hợp lệ.",
  "heroName": "Trần Khánh Dư",
  "heroId": 58,
  "heroCode": "HERO_58",
  "poolIndex": 60,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 500,
   "vo": 86,
   "tri": 66,
   "chinh": 66,
   "thong": 76
  },
  "maxHpChuan": 500,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-bi-cat-tru",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "trữ trừ vòng này",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "gocMocDd47": 2,
    "dichMocDd47": 2,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "tru-bai-tru",
    "role": "nguoi-bi-cat-tru",
    "tenSo": "trữ trừ vòng này",
    "dieuKien": null
   },
   {
    "op": "binh-linh-uu-tien-tan-cong",
    "role": "nguoi-bi-cat-tru",
    "tenSo": null,
    "dieuKien": "cuối lượt nếu hợp lệ"
   }
  ],
  "legacyCungViTri": "VAN_DON",
  "lo": []
 },
 {
  "key": "CT0010_DAN_SOT_DUONG",
  "skillName": "Đan Sọt Đường",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, nếu không có trang bị, Phạm Ngũ Lão rút hai lá rồi bỏ một lá. Nếu có trang bị, Trảm gây thêm 25 sát thương.",
  "heroName": "Phạm Ngũ Lão",
  "heroId": 59,
  "heroCode": "HERO_59",
  "poolIndex": 61,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 492,
   "vo": 91,
   "tri": 69,
   "chinh": 70,
   "thong": 82
  },
  "maxHpChuan": 492,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "coTrangBi",
    "kieu": "boolean"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá rút khi không trang bị",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá bỏ sau khi rút",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "Trảm cộng khi có trang bị",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 25
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "rut-la-roi-bo-la",
    "role": "ban-than",
    "tenSo": "lá rút khi không trang bị",
    "dieuKien": "nếu không có trang bị"
   },
   {
    "op": "tram-cong-sat-thuong",
    "role": "ban-than",
    "tenSo": "Trảm cộng khi có trang bị",
    "dieuKien": "nếu có trang bị"
   }
  ],
  "legacyCungViTri": "DAN_SOT",
  "lo": []
 },
 {
  "key": "CT0010_THEO_HUNG_DAO",
  "skillName": "Theo Hưng Đạo",
  "vanBanChuan": "Khi một người chơi khác gây sát thương bằng binh lính, Phạm Ngũ Lão có thể bỏ một lá để binh lính của mình tấn công ngay một địch hợp lệ. Mỗi vòng dùng một lần.",
  "heroName": "Phạm Ngũ Lão",
  "heroId": 59,
  "heroCode": "HERO_59",
  "poolIndex": 61,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 492,
   "vo": 91,
   "tri": 69,
   "chinh": 70,
   "thong": 82
  },
  "maxHpChuan": 492,
  "triggerSkill100": "khi_gay_sat_thuong",
  "targetSkill100": "dich",
  "trigger": [
   "khi_binh_linh_gay_sat_thuong"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "daChonKichHoat",
    "giaTri": true
   },
   {
    "khoa": "mucTieuHopLe",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-gay-sat-thuong-binh-linh",
    "side": "dich-hoac-dong-minh-khac",
    "dieuKien": "một người chơi khác"
   },
   {
    "role": "dich-bi-tan-cong",
    "side": "dich",
    "dieuKien": "một địch hợp lệ"
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": "lá bỏ",
    "dieuKien": null
   },
   {
    "op": "binh-linh-tan-cong-ngay",
    "role": "dich-bi-tan-cong",
    "tenSo": null,
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "PHA_TRAN",
  "lo": []
 },
 {
  "key": "CT0010_LAN_DUC_THUYEN",
  "skillName": "Lặn Đục Thuyền",
  "vanBanChuan": "Trảm của Yết Kiêu bỏ qua trang bị phòng thủ của mục tiêu. Khi Trảm trúng, mục tiêu bỏ một trang bị nếu có.",
  "heroName": "Yết Kiêu",
  "heroId": 60,
  "heroCode": "HERO_60",
  "poolIndex": 62,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 480,
   "vo": 96,
   "tri": 72,
   "chinh": 74,
   "thong": 88
  },
  "maxHpChuan": 480,
  "triggerSkill100": "passive",
  "targetSkill100": "muc_tieu",
  "trigger": [
   "passive",
   "khi_tram_trung"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "trang bị bỏ khi Trảm trúng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "tram-bo-qua-trang-bi-phong-thu",
    "role": "muc-tieu",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "muc-tieu-bo-trang-bi",
    "role": "muc-tieu",
    "tenSo": "trang bị bỏ khi Trảm trúng",
    "dieuKien": "khi Trảm trúng, nếu có"
   }
  ],
  "legacyCungViTri": "LAN_NUOC",
  "lo": []
 },
 {
  "key": "DD47_TRUNG_NGHIA_NO",
  "skillName": "Trung Nghĩa Nô",
  "vanBanChuan": "Khi một người chơi khác sắp chịu sát thương Trảm, Yết Kiêu có thể nhận thay một nửa sát thương đó. Nếu còn sống, ông rút một lá.",
  "heroName": "Yết Kiêu",
  "heroId": 60,
  "heroCode": "HERO_60",
  "poolIndex": 62,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 480,
   "vo": 96,
   "tri": 72,
   "chinh": 74,
   "thong": 88
  },
  "maxHpChuan": 480,
  "triggerSkill100": "khi_nhan_sat_thuong",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_nhan_sat_thuong"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "daChonKichHoat",
    "giaTri": true
   },
   {
    "khoa": "satThuongLaTram",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "context",
    "truong": "satThuongSapNhan",
    "kieu": "so-duong"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-duoc-nhan-thay",
    "side": "dong-minh-khac",
    "dieuKien": "người khác sắp chịu sát thương Trảm"
   }
  ],
  "so": [
   {
    "ten": "tỉ lệ nhận thay",
    "loai": "GIAM",
    "congThuc": {
     "kind": "phang",
     "goc": 0.5
    },
    "gocMocDd47": 0.5,
    "dichMocDd47": 0.5,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "nhan-thay-ti-le-sat-thuong",
    "role": "nguoi-duoc-nhan-thay",
    "tenSo": "tỉ lệ nhận thay",
    "dieuKien": null
   },
   {
    "op": "rut-la",
    "role": "actor",
    "tenSo": null,
    "dieuKien": "nếu còn sống (1 lá, nguyên văn)"
   }
  ],
  "legacyCungViTri": "DUC_THUYEN",
  "lo": []
 },
 {
  "key": "CT0010_TUONG_BINH_TRAN",
  "skillName": "Tượng Binh Trận",
  "vanBanChuan": "Binh lính cuối lượt cưỡi voi xông trận, gây thêm 20 sát thương và bỏ qua một khoảng cách. Nếu mục tiêu còn sống, họ bỏ một lá trên tay.",
  "heroName": "Dã Tượng",
  "heroId": 61,
  "heroCode": "HERO_61",
  "poolIndex": 63,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 480,
   "vo": 75,
   "tri": 75,
   "chinh": 42,
   "thong": 52
  },
  "maxHpChuan": 480,
  "triggerSkill100": "passive",
  "targetSkill100": "muc_tieu",
  "trigger": [
   "cuoi_luot"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "binh lính cộng sát thương",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 20
    },
    "voTrucTiep": false
   },
   {
    "ten": "khoảng cách binh lính bỏ qua",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá tay bỏ nếu còn sống",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "binh-linh-cong-sat-thuong",
    "role": "muc-tieu",
    "tenSo": "binh lính cộng sát thương",
    "dieuKien": null
   },
   {
    "op": "binh-linh-bo-qua-khoang-cach",
    "role": "muc-tieu",
    "tenSo": "khoảng cách binh lính bỏ qua",
    "dieuKien": null
   },
   {
    "op": "muc-tieu-bo-la-tay",
    "role": "muc-tieu",
    "tenSo": "lá tay bỏ nếu còn sống",
    "dieuKien": "nếu mục tiêu còn sống"
   }
  ],
  "legacyCungViTri": "VOI_CHIEN",
  "lo": []
 },
 {
  "key": "CT0010_GIU_VOI_CHIEN",
  "skillName": "Giữ Voi Chiến",
  "vanBanChuan": "Khi bị Trảm, Dã Tượng bỏ một lá để giảm sát thương bằng một phần ba Thống. Mỗi vòng dùng hai lần.",
  "heroName": "Dã Tượng",
  "heroId": 61,
  "heroCode": "HERO_61",
  "poolIndex": 63,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 480,
   "vo": 75,
   "tri": 75,
   "chinh": 42,
   "thong": 52
  },
  "maxHpChuan": 480,
  "triggerSkill100": "khi_bi_tram",
  "targetSkill100": "ban_than",
  "trigger": [
   "khi_bi_tram"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 2
  },
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   },
   {
    "phamVi": "context",
    "truong": "satThuongTram",
    "kieu": "so-duong"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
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
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "giảm 1/3 Thống",
    "loai": "GIAM",
    "congThuc": {
     "kind": "chi-so-phan",
     "chiSo": "thong",
     "tu": 1,
     "mau": 3
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": "lá bỏ",
    "dieuKien": null
   },
   {
    "op": "giam-sat-thuong",
    "role": "ban-than",
    "tenSo": "giảm 1/3 Thống",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "GIAM_TRAN",
  "lo": []
 },
 {
  "key": "CT0010_THAT_TRAM_SO",
  "skillName": "Thất Trảm Sớ",
  "vanBanChuan": "Lá số bảy trên tay dùng như Trảm không giới hạn khoảng cách. Trảm số bảy gây thêm 35 sát thương, mục tiêu bỏ một trang bị hoặc hai lá trên tay.",
  "heroName": "Chu Văn An",
  "heroId": 67,
  "heroCode": "HERO_67",
  "poolIndex": 64,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 536,
   "vo": 35,
   "tri": 96,
   "chinh": 95,
   "thong": 25
  },
  "maxHpChuan": 536,
  "triggerSkill100": "passive",
  "targetSkill100": "muc_tieu",
  "trigger": [
   "khi_dung_tram"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "coLaSoBay",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "muc-tieu",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "số lá dùng như Trảm",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 7
    },
    "voTrucTiep": false
   },
   {
    "ten": "Trảm số bảy cộng",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 35
    },
    "voTrucTiep": false
   },
   {
    "ten": "trang bị bỏ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá tay bỏ thay trang bị",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "la-so-bay-nhu-tram-khong-gioi-han-khoang-cach",
    "role": "muc-tieu",
    "tenSo": "số lá dùng như Trảm",
    "dieuKien": null
   },
   {
    "op": "tram-cong-sat-thuong",
    "role": "muc-tieu",
    "tenSo": "Trảm số bảy cộng",
    "dieuKien": null
   },
   {
    "op": "muc-tieu-bo-trang-bi-hoac-la-tay",
    "role": "muc-tieu",
    "tenSo": "trang bị bỏ",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "THAT_TRAM",
  "lo": []
 },
 {
  "key": "DD47_SU_BIEU_THE",
  "skillName": "Sư Biểu Thế",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác rút một lá và hồi 30 máu. Chu Văn An không dùng Trảm trong lượt đó.",
  "heroName": "Chu Văn An",
  "heroId": 67,
  "heroCode": "HERO_67",
  "poolIndex": 64,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 536,
   "vo": 35,
   "tri": 96,
   "chinh": 95,
   "thong": 25
  },
  "maxHpChuan": 536,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-nhan-rut-hoi",
    "side": "dong-minh-khac",
    "dieuKien": "một người khác"
   }
  ],
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "congThuc": {
     "kind": "phang",
     "goc": 30
    },
    "gocMocDd47": 30,
    "dichMocDd47": 30,
    "voTrucTiep": false
   },
   {
    "ten": "lá rút",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "rut-la",
    "role": "nguoi-nhan-rut-hoi",
    "tenSo": "lá rút",
    "dieuKien": null
   },
   {
    "op": "hoi-mau",
    "role": "nguoi-nhan-rut-hoi",
    "tenSo": "hồi",
    "dieuKien": null
   },
   {
    "op": "cam-tram-luot-nay",
    "role": "actor",
    "tenSo": null,
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "TRUYEN_DAO",
  "lo": []
 },
 {
  "key": "DD47_BACH_DANG_PHU",
  "skillName": "Bạch Đằng Phú",
  "vanBanChuan": "Khi một người chơi khác dùng Trảm, Trương Hán Siêu có thể bỏ một lá Đen để giảm sát thương Trảm đó bằng Trí của mình. Mỗi vòng dùng một lần.",
  "heroName": "Trương Hán Siêu",
  "heroId": 68,
  "heroCode": "HERO_68",
  "poolIndex": 65,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 500,
   "vo": 49,
   "tri": 85,
   "chinh": 84,
   "thong": 28
  },
  "maxHpChuan": 500,
  "triggerSkill100": "khi_tram_trung",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_dung_tram"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "coLaDen",
    "giaTri": true
   },
   {
    "khoa": "daChonKichHoat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "context",
    "truong": "satThuongTram",
    "kieu": "so-duong"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-bi-tram-duoc-giam",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   },
   {
    "role": "ke-tram",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "giảm =Trí (giá trị mốc)",
    "loai": "GIAM",
    "congThuc": {
     "kind": "chi-so",
     "chiSo": "tri"
    },
    "gocMocDd47": 85,
    "dichMocDd47": 85,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la-den",
    "role": "actor",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "giam-sat-thuong",
    "role": "nguoi-bi-tram-duoc-giam",
    "tenSo": "giảm =Trí (giá trị mốc)",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "BACH_DANG_TRUONG",
  "lo": []
 },
 {
  "key": "CT0010_TRAN_TRIEU_VAN",
  "skillName": "Trần Triều Văn",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, xem ba lá trên cùng bộ bài, sắp xếp lại thứ tự. Nếu lá trên cùng là Cẩm Nang, rút lá đó.",
  "heroName": "Trương Hán Siêu",
  "heroId": 68,
  "heroCode": "HERO_68",
  "poolIndex": 65,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 500,
   "vo": 49,
   "tri": 85,
   "chinh": 84,
   "thong": 28
  },
  "maxHpChuan": 500,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [
   {
    "khoa": "thuTuMoi",
    "hopLe": "thu-tu-3"
   }
  ],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá xem trên cùng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 3
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá rút nếu trên cùng là Cẩm Nang",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "xem-va-sap-xep-la-tren-cung",
    "role": "ban-than",
    "tenSo": "lá xem trên cùng",
    "dieuKien": null
   },
   {
    "op": "rut-la-tren-cung",
    "role": "ban-than",
    "tenSo": "lá rút nếu trên cùng là Cẩm Nang",
    "dieuKien": "nếu lá trên cùng là Cẩm Nang"
   }
  ],
  "legacyCungViTri": "THO_PHU",
  "lo": []
 },
 {
  "key": "CT0010_TRANG_NGUYEN_SU",
  "skillName": "Trạng Nguyên Sứ",
  "vanBanChuan": "Khi một người chơi khác dùng Cẩm Nang nhắm vào Mạc Đĩnh Chi, ông đoán màu lá đó trước khi lật. Đoán đúng thì Cẩm Nang mất tác dụng và ông rút một lá.",
  "heroName": "Mạc Đĩnh Chi",
  "heroId": 69,
  "heroCode": "HERO_69",
  "poolIndex": 66,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 506,
   "vo": 54,
   "tri": 88,
   "chinh": 88,
   "thong": 34
  },
  "maxHpChuan": 506,
  "triggerSkill100": "khi_dung_cam_nang",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_dung_cam_nang"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [
   {
    "khoa": "doanMau",
    "hopLe": [
     "RED",
     "ORANGE",
     "BLUE",
     "BLACK"
    ]
   }
  ],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ke-dung-cam-nang",
    "side": "dich",
    "dieuKien": "người khác dùng Cẩm Nang nhắm vào actor"
   }
  ],
  "so": [
   {
    "ten": "lá rút khi đoán đúng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "doan-mau-truoc-khi-lat",
    "role": "ke-dung-cam-nang",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "huy-cam-nang-va-rut-la",
    "role": "actor",
    "tenSo": "lá rút khi đoán đúng",
    "dieuKien": "nếu đoán đúng"
   }
  ],
  "legacyCungViTri": "SU_BO",
  "lo": [
   "Màu lá theo engine hiện hành RED/ORANGE/BLUE/BLACK; nguyên văn chỉ nói 'màu'. Phía ke-dung-cam-nang suy từ 'nhắm vào' là địch."
  ]
 },
 {
  "key": "DD47_DAP_TRIEU_NGUYEN",
  "skillName": "Đáp Triều Nguyên",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác, hai người cùng lộ một lá trên tay. Lá số lớn hơn thắng, người thắng rút một lá, hòa thì cả hai bỏ lá đã lộ.",
  "heroName": "Mạc Đĩnh Chi",
  "heroId": 69,
  "heroCode": "HERO_69",
  "poolIndex": 66,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 506,
   "vo": 54,
   "tri": 88,
   "chinh": 88,
   "thong": 34
  },
  "maxHpChuan": 506,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": true,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   },
   {
    "phamVi": "nguoi-dau",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-dau",
    "side": "dich-hoac-dong-minh-khac",
    "dieuKien": "một người chơi khác còn sống có lá tay để lộ; người chơi chọn đấu địch hay đồng minh khác mỗi lần qua prompt chọn phía, không khóa cứng phía, không đấu bản thân, một lần mỗi vòng"
   }
  ],
  "so": [
   {
    "ten": "lá lộ đấu",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   },
   {
    "ten": "lá rút khi thắng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "cung-lo-la-tay-dau-so",
    "role": "nguoi-dau",
    "tenSo": "lá lộ đấu",
    "dieuKien": null
   },
   {
    "op": "nguoi-thang-rut-la",
    "role": "nguoi-dau",
    "tenSo": "lá rút khi thắng",
    "dieuKien": "số lớn hơn thắng; hòa cả hai bỏ lá đã lộ"
   }
  ],
  "legacyCungViTri": "DOI_DAP",
  "lo": []
 },
 {
  "key": "DD47_HO_TRIEU_CACH",
  "skillName": "Hồ Triều Cách",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác bỏ một trang bị và rút một lá. Hồ Quý Ly rút một lá nếu trang bị bị bỏ là vũ khí.",
  "heroName": "Hồ Quý Ly",
  "heroId": 76,
  "heroCode": "HERO_76",
  "poolIndex": 67,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 522,
   "vo": 55,
   "tri": 90,
   "chinh": 88,
   "thong": 70
  },
  "maxHpChuan": 522,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-bi-bo-trang-bi",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "trang bị bỏ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "muc-tieu-bo-trang-bi-va-rut-la",
    "role": "nguoi-bi-bo-trang-bi",
    "tenSo": "trang bị bỏ",
    "dieuKien": null
   },
   {
    "op": "rut-la",
    "role": "actor",
    "tenSo": null,
    "dieuKien": "nếu trang bị bị bỏ là vũ khí (1 lá, nguyên văn)"
   }
  ],
  "legacyCungViTri": "CAI_CACH_HO",
  "lo": []
 },
 {
  "key": "CT0010_THONG_BAO_GIAY",
  "skillName": "Thông Bảo Giấy",
  "vanBanChuan": "Lá Đen trên tay dùng như Cẩm Nang rút hai lá, mỗi lượt một lần. Sau khi dùng, Hồ Quý Ly mất 20 máu.",
  "heroName": "Hồ Quý Ly",
  "heroId": 76,
  "heroCode": "HERO_76",
  "poolIndex": 67,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 522,
   "vo": 55,
   "tri": 90,
   "chinh": 88,
   "thong": 70
  },
  "maxHpChuan": 522,
  "triggerSkill100": "passive",
  "targetSkill100": "ban_than",
  "trigger": [
   "giai_doan_ra_bai"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "luot",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "coLaDen",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá rút như Cẩm Nang",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "voTrucTiep": false
   },
   {
    "ten": "máu mất sau khi dùng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 20
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "la-den-nhu-cam-nang-rut-la",
    "role": "ban-than",
    "tenSo": "lá rút như Cẩm Nang",
    "dieuKien": null
   },
   {
    "op": "mat-mau-sau-khi-dung",
    "role": "ban-than",
    "tenSo": "máu mất sau khi dùng",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "TIEN_GIAY_HO",
  "lo": []
 },
 {
  "key": "DD47_SUNG_THAN_CO",
  "skillName": "Súng Thần Cơ",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, bỏ một lá để bắn một người chơi khác trong khoảng cách hai, gây sát thương bằng Trí của Hồ Nguyên Trừng. Mỗi lượt dùng một lần, không tính là Trảm.",
  "heroName": "Hồ Nguyên Trừng",
  "heroId": 78,
  "heroCode": "HERO_78",
  "poolIndex": 68,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 506,
   "vo": 36,
   "tri": 94,
   "chinh": 62,
   "thong": 46
  },
  "maxHpChuan": 506,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": {
   "role": "nguoi-bi-ban",
   "toiDa": 2
  },
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-bi-ban",
    "side": "dich",
    "dieuKien": "KC 2 — đúng 2 hay trong 2 chưa khóa, khóa riêng"
   }
  ],
  "so": [
   {
    "ten": "gây =Trí (giá trị mốc)",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "chi-so",
     "chiSo": "tri"
    },
    "gocMocDd47": 94,
    "dichMocDd47": 94,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "gay-sat-thuong-khong-tinh-tram",
    "role": "nguoi-bi-ban",
    "tenSo": "gây =Trí (giá trị mốc)",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "THAN_CO",
  "lo": [
   "Nguyên văn 'trong khoảng cách hai' + 'một lần mỗi vòng' và 'mỗi lượt dùng một lần' mâu thuẫn giới hạn; module lấy chặt hơn 1/vòng và KC<=2, DD47 ghi KC chưa khóa — chờ chốt trước allowlist."
  ]
 },
 {
  "key": "CT0010_CHE_THAN_KHI",
  "skillName": "Chế Thần Khí",
  "vanBanChuan": "Khi một người chơi khác bỏ trang bị vũ khí, Hồ Nguyên Trừng có thể lấy trang bị đó đặt trước mặt mình. Vũ khí này tăng Võ của ông thêm 15 khi Trảm.",
  "heroName": "Hồ Nguyên Trừng",
  "heroId": 78,
  "heroCode": "HERO_78",
  "poolIndex": 68,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 506,
   "vo": 36,
   "tri": 94,
   "chinh": 62,
   "thong": 46
  },
  "maxHpChuan": 506,
  "triggerSkill100": "khi_mat_trang_bi",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_mat_trang_bi"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "daChonKichHoat",
    "giaTri": true
   },
   {
    "khoa": "trangBiBoLaVuKhi",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-bo-vu-khi",
    "side": "dich-hoac-dong-minh-khac",
    "dieuKien": "một người chơi khác bỏ trang bị vũ khí"
   }
  ],
  "so": [
   {
    "ten": "Võ cộng khi Trảm",
    "loai": "TU_THANG",
    "congThuc": {
     "kind": "phang",
     "goc": 15
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "lay-vu-khi-dat-truoc-mat",
    "role": "nguoi-bo-vu-khi",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "vo-cong-khi-tram",
    "role": "actor",
    "tenSo": "Võ cộng khi Trảm",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "MONG_LUC",
  "lo": [
   "Nguyên văn không nói chồng vũ khí khi actor đã có vũ khí; engine phải chặn/cho thay theo luật trang bị chung, module không tự quyết."
  ]
 },
 {
  "key": "CT0010_THUAT_HOAI_THI",
  "skillName": "Thuật Hoài Thi",
  "vanBanChuan": "Khi dưới nửa máu, Trảm gây thêm sát thương bằng số lá trên tay nhân mười, tối đa 40. Cuối lượt rút một lá.",
  "heroName": "Đặng Dung",
  "heroId": 81,
  "heroCode": "HERO_81",
  "poolIndex": 69,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 440,
   "vo": 79,
   "tri": 55,
   "chinh": 66,
   "thong": 88
  },
  "maxHpChuan": 440,
  "triggerSkill100": "passive",
  "targetSkill100": "ban_than",
  "trigger": [
   "passive",
   "cuoi_luot"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": "duoi-nua",
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "Trảm cộng bài tay x10 tối đa",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "bai-tren-tay-nhan",
     "nhan": 10,
     "tran": 40
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá rút cuối lượt",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "tram-cong-sat-thuong",
    "role": "ban-than",
    "tenSo": "Trảm cộng bài tay x10 tối đa",
    "dieuKien": "khi dưới nửa máu"
   },
   {
    "op": "rut-la-cuoi-luot",
    "role": "ban-than",
    "tenSo": "lá rút cuối lượt",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "MAI_KIEM",
  "lo": [
   "Vế rút cuối lượt có phụ thuộc dưới nửa máu hay không nguyên văn chưa tách rõ; module yêu cầu dưới nửa máu cho cả plan, chờ chốt."
  ]
 },
 {
  "key": "CT0010_HAU_TRAN_KHANG",
  "skillName": "Hậu Trần Kháng",
  "vanBanChuan": "Binh lính cuối lượt tăng thêm tám người. Khi binh lính gây sát thương, Đặng Dung hồi 20 máu.",
  "heroName": "Đặng Dung",
  "heroId": 81,
  "heroCode": "HERO_81",
  "poolIndex": 69,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 440,
   "vo": 79,
   "tri": 55,
   "chinh": 66,
   "thong": 88
  },
  "maxHpChuan": 440,
  "triggerSkill100": "passive",
  "targetSkill100": "ban_than",
  "trigger": [
   "passive",
   "khi_binh_linh_gay_sat_thuong"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "binh lính tăng thêm người",
    "loai": "TU_THANG",
    "congThuc": {
     "kind": "phang",
     "goc": 8
    },
    "voTrucTiep": false
   },
   {
    "ten": "hồi khi binh lính gây sát thương",
    "loai": "HOI",
    "congThuc": {
     "kind": "phang",
     "goc": 20
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "binh-linh-tang-nguoi",
    "role": "ban-than",
    "tenSo": "binh lính tăng thêm người",
    "dieuKien": null
   },
   {
    "op": "hoi-mau",
    "role": "ban-than",
    "tenSo": "hồi khi binh lính gây sát thương",
    "dieuKien": "khi binh lính gây sát thương"
   }
  ],
  "legacyCungViTri": "DA_TAP",
  "lo": []
 },
 {
  "key": "DD47_CHA_CON_NGHIA",
  "skillName": "Cha Con Nghĩa",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác nhận Nghĩa Quân Ấn. Người giữ Ấn Trảm gây thêm 25 sát thương, Đặng Tất rút một lá khi họ Trảm trúng.",
  "heroName": "Đặng Tất",
  "heroId": 82,
  "heroCode": "HERO_82",
  "poolIndex": 70,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 470,
   "vo": 84,
   "tri": 58,
   "chinh": 70,
   "thong": 52
  },
  "maxHpChuan": 470,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-nhan-nghia-quan-an",
    "side": "dong-minh-khac",
    "dieuKien": "một người khác"
   }
  ],
  "so": [
   {
    "ten": "Trảm cộng khi giữ Ấn",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 25
    },
    "gocMocDd47": 25,
    "dichMocDd47": 25,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "gan-nghia-quan-an",
    "role": "nguoi-nhan-nghia-quan-an",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "tram-cong-sat-thuong",
    "role": "nguoi-nhan-nghia-quan-an",
    "tenSo": "Trảm cộng khi giữ Ấn",
    "dieuKien": null
   },
   {
    "op": "rut-la",
    "role": "actor",
    "tenSo": null,
    "dieuKien": "khi người giữ Ấn Trảm trúng (1 lá, nguyên văn)"
   }
  ],
  "legacyCungViTri": "TRAN_PHAP",
  "lo": []
 },
 {
  "key": "CT0010_NGHE_AN_THU",
  "skillName": "Nghệ An Thủ",
  "vanBanChuan": "Khi bị Trảm, Đặng Tất bỏ một lá để khoảng cách từ kẻ tấn công tới ông tăng một trong vòng này. Nếu Trảm vẫn trúng, sát thương giảm 30.",
  "heroName": "Đặng Tất",
  "heroId": 82,
  "heroCode": "HERO_82",
  "poolIndex": 70,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 470,
   "vo": 84,
   "tri": 58,
   "chinh": 70,
   "thong": 52
  },
  "maxHpChuan": 470,
  "triggerSkill100": "khi_bi_tram",
  "targetSkill100": "ke_gay_sat_thuong",
  "trigger": [
   "khi_bi_tram"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   },
   {
    "phamVi": "context",
    "truong": "satThuongTram",
    "kieu": "so-duong"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ke-tram",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "khoảng cách từ kẻ tấn công cộng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "giảm khi Trảm vẫn trúng",
    "loai": "GIAM",
    "congThuc": {
     "kind": "phang",
     "goc": 30
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": "lá bỏ",
    "dieuKien": null
   },
   {
    "op": "tang-khoang-cach-tu-ke-tram",
    "role": "ke-tram",
    "tenSo": "khoảng cách từ kẻ tấn công cộng",
    "dieuKien": "trong vòng này"
   },
   {
    "op": "giam-sat-thuong",
    "role": "actor",
    "tenSo": "giảm khi Trảm vẫn trúng",
    "dieuKien": "nếu Trảm vẫn trúng"
   }
  ],
  "legacyCungViTri": "VAY_THANH",
  "lo": []
 },
 {
  "key": "DD47_LAM_SON_NGHIA",
  "skillName": "Lam Sơn Nghĩa",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn tối đa hai người chơi khác, mỗi người rút một lá. Binh lính của Lê Lợi cuối lượt tăng thêm năm người.",
  "heroName": "Lê Lợi",
  "heroId": 86,
  "heroCode": "HERO_86",
  "poolIndex": 71,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 458,
   "vo": 87,
   "tri": 65,
   "chinh": 74,
   "thong": 74
  },
  "maxHpChuan": 458,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "moi_nguoi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-rut",
    "side": "dong-minh-khac",
    "dieuKien": "tối đa 2 đồng minh khác"
   }
  ],
  "so": [
   {
    "ten": "lính xuất kích (số lính, ST lính V2 8/lính)",
    "loai": "TU_THANG",
    "congThuc": {
     "kind": "phang",
     "goc": 5
    },
    "gocMocDd47": 5,
    "dichMocDd47": 5,
    "voTrucTiep": false
   },
   {
    "ten": "đồng minh rút tối đa",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "gocMocDd47": 2,
    "dichMocDd47": 2,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "rut-la",
    "role": "nguoi-rut",
    "tenSo": null,
    "dieuKien": "tối đa 2 người, mỗi người 1 lá (nguyên văn)"
   },
   {
    "op": "binh-linh-tang-nguoi",
    "role": "actor",
    "tenSo": "lính xuất kích (số lính, ST lính V2 8/lính)",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "THUAN_THIEN_LE",
  "lo": [
   "Vai trò nguoi-rut là một người; chọn 2 người cần danh sách mục tiêu ở tầng engine."
  ]
 },
 {
  "key": "CT0010_HOAN_KIEM_HO",
  "skillName": "Hoàn Kiếm Hồ",
  "vanBanChuan": "Khi Trảm trúng, Lê Lợi có thể bỏ một lá để hồi 50 máu và rút một lá. Mỗi vòng dùng một lần.",
  "heroName": "Lê Lợi",
  "heroId": 86,
  "heroCode": "HERO_86",
  "poolIndex": 71,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 458,
   "vo": 87,
   "tri": 65,
   "chinh": 74,
   "thong": 74
  },
  "maxHpChuan": 458,
  "triggerSkill100": "khi_tram_trung",
  "targetSkill100": "ban_than",
  "trigger": [
   "khi_tram_trung"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "daChonKichHoat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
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
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "hồi",
    "loai": "HOI",
    "congThuc": {
     "kind": "phang",
     "goc": 50
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá rút",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": "lá bỏ",
    "dieuKien": null
   },
   {
    "op": "hoi-mau",
    "role": "ban-than",
    "tenSo": "hồi",
    "dieuKien": null
   },
   {
    "op": "rut-la",
    "role": "ban-than",
    "tenSo": "lá rút",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "BINH_NGO_LE",
  "lo": []
 },
 {
  "key": "DD47_BINH_NGO_CAO",
  "skillName": "Bình Ngô Cáo",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác, họ bỏ một lá trên tay hoặc mất 40 máu. Nếu họ bỏ lá, Nguyễn Trãi rút một lá.",
  "heroName": "Nguyễn Trãi",
  "heroId": 87,
  "heroCode": "HERO_87",
  "poolIndex": 72,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 476,
   "vo": 38,
   "tri": 97,
   "chinh": 90,
   "thong": 35
  },
  "maxHpChuan": 476,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-bi-ep",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "mất máu trực tiếp",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 40
    },
    "gocMocDd47": 40,
    "dichMocDd47": 40,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "ep-bo-la-hoac-mat-mau",
    "role": "nguoi-bi-ep",
    "tenSo": "mất máu trực tiếp",
    "dieuKien": null
   },
   {
    "op": "rut-la",
    "role": "actor",
    "tenSo": null,
    "dieuKien": "nếu họ bỏ lá (1 lá, nguyên văn)"
   }
  ],
  "legacyCungViTri": "BINH_NGO",
  "lo": []
 },
 {
  "key": "DD47_TAM_CONG_THANH",
  "skillName": "Tâm Công Thành",
  "vanBanChuan": "Khi một người chơi khác sắp dùng Trảm, Nguyễn Trãi bỏ một lá để họ chọn lại mục tiêu hợp lệ khác. Nếu không có mục tiêu khác, Trảm đó mất tác dụng.",
  "heroName": "Nguyễn Trãi",
  "heroId": 87,
  "heroCode": "HERO_87",
  "poolIndex": 72,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 476,
   "vo": 38,
   "tri": 97,
   "chinh": 90,
   "thong": 35
  },
  "maxHpChuan": 476,
  "triggerSkill100": "khi_tram_trung",
  "targetSkill100": "muc_tieu",
  "trigger": [
   "khi_sap_dung_tram"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [
   {
    "khoa": "nhanh",
    "hopLe": [
     "doi-muc-tieu",
     "huy-tram"
    ]
   }
  ],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ke-sap-tram",
    "side": "dich",
    "dieuKien": ""
   },
   {
    "role": "muc-tieu-goc",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá bỏ đổi/hủy Trảm",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": "lá bỏ đổi/hủy Trảm",
    "dieuKien": null
   },
   {
    "op": "ke-tram-chon-lai-muc-tieu-hop-le",
    "role": "ke-sap-tram",
    "tenSo": null,
    "dieuKien": "nhánh doi-muc-tieu"
   },
   {
    "op": "huy-tram",
    "role": "ke-sap-tram",
    "tenSo": null,
    "dieuKien": "nhánh huy-tram khi không có mục tiêu khác"
   }
  ],
  "legacyCungViTri": "TAM_CONG",
  "lo": []
 },
 {
  "key": "DD47_LIEU_THAN_CUU",
  "skillName": "Liều Thân Cứu",
  "vanBanChuan": "Khi một người chơi khác sắp chết, Lê Lai nhận toàn bộ sát thương đó thay họ và hồi cho họ 50 máu. Mỗi trận dùng một lần.",
  "heroName": "Lê Lai",
  "heroId": 88,
  "heroCode": "HERO_88",
  "poolIndex": 73,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 430,
   "vo": 73,
   "tri": 67,
   "chinh": 46,
   "thong": 70
  },
  "maxHpChuan": 430,
  "triggerSkill100": "hap_hoi",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_sap_chet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "tran",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "context",
    "truong": "satThuongSapNhan",
    "kieu": "so-duong"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-duoc-cuu",
    "side": "dong-minh-khac",
    "dieuKien": "người khác sắp chết"
   }
  ],
  "so": [
   {
    "ten": "tỉ lệ nhận thay",
    "loai": "GIAM",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   },
   {
    "ten": "hồi cho người được cứu",
    "loai": "HOI",
    "congThuc": {
     "kind": "phang",
     "goc": 50
    },
    "gocMocDd47": 50,
    "dichMocDd47": 50,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "nhan-toan-bo-sat-thuong-thay",
    "role": "nguoi-duoc-cuu",
    "tenSo": "tỉ lệ nhận thay",
    "dieuKien": null
   },
   {
    "op": "hoi-mau",
    "role": "nguoi-duoc-cuu",
    "tenSo": "hồi cho người được cứu",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "LIEU_THAN_LE",
  "lo": []
 },
 {
  "key": "CT0010_CHI_LINH_BAO",
  "skillName": "Chí Linh Bào",
  "vanBanChuan": "Khi bị Trảm, Lê Lai có thể bỏ toàn bộ bài trên tay để hủy Trảm đó. Sau đó rút hai lá.",
  "heroName": "Lê Lai",
  "heroId": 88,
  "heroCode": "HERO_88",
  "poolIndex": 73,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 430,
   "vo": 73,
   "tri": 67,
   "chinh": 46,
   "thong": 70
  },
  "maxHpChuan": 430,
  "triggerSkill100": "khi_bi_tram",
  "targetSkill100": "ban_than",
  "trigger": [
   "khi_bi_tram"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "daChonKichHoat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ke-tram",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "toàn bộ bài trên tay bỏ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "toan-bo-bai-tren-tay"
    },
    "voTrucTiep": false
   },
   {
    "ten": "lá rút sau đó",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 2
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-toan-bo-bai-tay",
    "role": "actor",
    "tenSo": "toàn bộ bài trên tay bỏ",
    "dieuKien": null
   },
   {
    "op": "huy-tram",
    "role": "ke-tram",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "rut-la",
    "role": "actor",
    "tenSo": "lá rút sau đó",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "AO_BAO_LE",
  "lo": [
   "Nguyên văn không nói tay rỗng có hủy được Trảm không; module fail-closed khi handCount=0."
  ]
 },
 {
  "key": "CT0010_THUY_BO_CHIEN",
  "skillName": "Thủy Bộ Chiến",
  "vanBanChuan": "Trảm bỏ qua một khoảng cách. Khi Trảm trúng, binh lính cuối lượt tấn công thêm năm người.",
  "heroName": "Trần Nguyên Hãn",
  "heroId": 89,
  "heroCode": "HERO_89",
  "poolIndex": 74,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 446,
   "vo": 78,
   "tri": 70,
   "chinh": 50,
   "thong": 76
  },
  "maxHpChuan": 446,
  "triggerSkill100": "passive",
  "targetSkill100": "ban_than",
  "trigger": [
   "passive",
   "khi_tram_trung"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "khoảng cách Trảm bỏ qua",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "voTrucTiep": false
   },
   {
    "ten": "binh lính tấn công thêm người",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 5
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "tram-bo-qua-khoang-cach",
    "role": "ban-than",
    "tenSo": "khoảng cách Trảm bỏ qua",
    "dieuKien": null
   },
   {
    "op": "binh-linh-tan-cong-them-nguoi",
    "role": "ban-than",
    "tenSo": "binh lính tấn công thêm người",
    "dieuKien": "khi Trảm trúng"
   }
  ],
  "legacyCungViTri": "THUY_QUAN",
  "lo": []
 },
 {
  "key": "DD47_DANH_DONG_QUAN",
  "skillName": "Đánh Đông Quan",
  "vanBanChuan": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, bỏ một lá để chọn một người chơi khác bỏ một trang bị. Nếu họ không có trang bị, họ mất 30 máu.",
  "heroName": "Trần Nguyên Hãn",
  "heroId": 89,
  "heroCode": "HERO_89",
  "poolIndex": 74,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 446,
   "vo": 78,
   "tri": 70,
   "chinh": 50,
   "thong": 76
  },
  "maxHpChuan": 446,
  "triggerSkill100": "khi_lat_phan_xet",
  "targetSkill100": "mot_nguoi_choi",
  "trigger": [
   "khi_lat_phan_xet"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": {
   "ky": "vong",
   "toiDa": 1
  },
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "laPhanXetDaLat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "nguoi-bi-ep",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "mất máu trực tiếp khi không trang bị",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 30
    },
    "gocMocDd47": 30,
    "dichMocDd47": 30,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "muc-tieu-bo-trang-bi",
    "role": "nguoi-bi-ep",
    "tenSo": null,
    "dieuKien": null
   },
   {
    "op": "mat-mau-truc-tiep",
    "role": "nguoi-bi-ep",
    "tenSo": "mất máu trực tiếp khi không trang bị",
    "dieuKien": "nếu họ không có trang bị"
   }
  ],
  "legacyCungViTri": "DOT_THUYEN",
  "lo": []
 },
 {
  "key": "DD47_GIU_MAT_BAC",
  "skillName": "Giữ Mặt Bắc",
  "vanBanChuan": "Khi một người chơi khác dùng Trảm, Lưu Nhân Chú có thể bỏ một lá để tăng khoảng cách từ họ tới mục tiêu thêm một. Nếu Trảm vì thế không hợp lệ, họ rút một lá.",
  "heroName": "Lưu Nhân Chú",
  "heroId": 90,
  "heroCode": "HERO_90",
  "poolIndex": 75,
  "factionName": "Đông A",
  "slot": 1,
  "statsChuan": {
   "hp": 460,
   "vo": 83,
   "tri": 73,
   "chinh": 54,
   "thong": 82
  },
  "maxHpChuan": 460,
  "triggerSkill100": "khi_tram_trung",
  "targetSkill100": "muc_tieu",
  "trigger": [
   "khi_dung_tram"
  ],
  "nguonPolicy": "DD47-DD202+skill100",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "daChonKichHoat",
    "giaTri": true
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [
   {
    "phamVi": "actor",
    "truong": "handCount",
    "kieu": "co-la-tay"
   }
  ],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ke-tram",
    "side": "dich",
    "dieuKien": ""
   },
   {
    "role": "muc-tieu-goc",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   },
   {
    "ten": "KC cộng",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 1
    },
    "gocMocDd47": 1,
    "dichMocDd47": 1,
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "bo-la",
    "role": "actor",
    "tenSo": "lá bỏ",
    "dieuKien": null
   },
   {
    "op": "tang-khoang-cach-ke-tram-toi-muc-tieu",
    "role": "ke-tram",
    "tenSo": "KC cộng",
    "dieuKien": null
   },
   {
    "op": "ke-tram-rut-la",
    "role": "ke-tram",
    "tenSo": null,
    "dieuKien": "nếu Trảm vì thế không hợp lệ (1 lá, nguyên văn)"
   }
  ],
  "legacyCungViTri": "PHUC_BINH_LUU",
  "lo": []
 },
 {
  "key": "CT0010_DEM_PHUC_KICH",
  "skillName": "Đêm Phục Kích",
  "vanBanChuan": "Cuối lượt, nếu không dùng Trảm trong lượt, binh lính tấn công thêm mười người. Lượt kế Trảm đầu tiên gây thêm 30 sát thương.",
  "heroName": "Lưu Nhân Chú",
  "heroId": 90,
  "heroCode": "HERO_90",
  "poolIndex": 75,
  "factionName": "Đông A",
  "slot": 2,
  "statsChuan": {
   "hp": 460,
   "vo": 83,
   "tri": 73,
   "chinh": 54,
   "thong": 82
  },
  "maxHpChuan": 460,
  "triggerSkill100": "cuoi_luot",
  "targetSkill100": "ban_than",
  "trigger": [
   "cuoi_luot"
  ],
  "nguonPolicy": "skill100-nguyen-van",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "gioiHan": null,
  "dieuKienMau": null,
  "dieuKienContext": [
   {
    "khoa": "daDungTramTrongLuot",
    "giaTri": false
   }
  ],
  "luaChonBatBuoc": [],
  "yeuCau": [],
  "khoangCach": null,
  "cucTri": null,
  "vaiTro": [
   {
    "role": "ban-than",
    "side": "ban-than",
    "dieuKien": ""
   }
  ],
  "so": [
   {
    "ten": "binh lính tấn công thêm người",
    "loai": "KHAC",
    "congThuc": {
     "kind": "phang",
     "goc": 10
    },
    "voTrucTiep": false
   },
   {
    "ten": "Trảm đầu lượt kế cộng",
    "loai": "TAN_CONG",
    "congThuc": {
     "kind": "phang",
     "goc": 30
    },
    "voTrucTiep": false
   }
  ],
  "hieuUng": [
   {
    "op": "binh-linh-tan-cong-them-nguoi",
    "role": "ban-than",
    "tenSo": "binh lính tấn công thêm người",
    "dieuKien": null
   },
   {
    "op": "tram-cong-sat-thuong-luot-ke",
    "role": "ban-than",
    "tenSo": "Trảm đầu lượt kế cộng",
    "dieuKien": null
   }
  ],
  "legacyCungViTri": "DEM_TAP",
  "lo": []
 }
]);
//__DATA_END__

const byKey = new Map(PHE3_POLICY.map((p) => [p.key, p]));
const byName = new Map(PHE3_POLICY.map((p) => [p.skillName, p]));
export function findPhe3Policy(keyOrName) {
  const s = String(keyOrName ?? "").trim();
  return byKey.get(s.toUpperCase()) ?? byName.get(s) ?? null;
}
export function phe3Summary() {
  const so = PHE3_POLICY.flatMap((p) => p.so);
  return {
    heroes: new Set(PHE3_POLICY.map((p) => p.heroCode)).size,
    skills: PHE3_POLICY.length,
    uniqueKeys: new Set(PHE3_POLICY.map((p) => p.key)).size,
    slot1: PHE3_POLICY.filter((p) => p.slot === 1).length,
    slot2: PHE3_POLICY.filter((p) => p.slot === 2).length,
    slot3: PHE3_POLICY.filter((p) => p.slot > 2).length,
    dd47: PHE3_POLICY.filter((p) => p.nguonPolicy.startsWith("DD47")).length,
    moi: PHE3_POLICY.filter((p) => !p.nguonPolicy.startsWith("DD47")).length,
    roles: PHE3_POLICY.reduce((n, p) => n + p.vaiTro.length, 0),
    so: so.length,
    tanCong: so.filter((s) => s.loai === "TAN_CONG").length,
    tanCongChoChotH13: so.filter((s) => s.loai === "TAN_CONG" && !s.voTrucTiep).length,
    cucTri: PHE3_POLICY.filter((p) => p.cucTri).length,
    coLo: PHE3_POLICY.filter((p) => p.lo.length).length,
  };
}

const idHopLe = (v) => (typeof v === "string" && v.length > 0)
  || (typeof v === "number" && Number.isFinite(v));
const fail = (code, extra = {}) => ({ ok: false, code, ...extra });

// Giải một số từ công thức + chỉ số sống của actor (không nhận số từ client,
// không dùng giá trị mốc đóng băng). Thiếu dữ liệu/tràn/đã nhân -> fail-closed.
export function scalePhe3Number(so, actor) {
  if (!so || !Object.hasOwn(HE_SO_THEO_LOAI, so.loai)) return fail("LOAI_SO_LA", { ten: so?.ten ?? null });
  if (so.daNhanThang) return fail("NHAN_THANG_HAI_LAN", { ten: so.ten });
  const ct = so.congThuc ?? {};
  let goc;
  if (ct.kind === "phang") goc = ct.goc;
  else if (ct.kind === "chi-so" || ct.kind === "chi-so-phan") {
    const v = actor?.stats?.[ct.chiSo];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return fail("THIEU_CHI_SO_SONG", { ten: so.ten, chiSo: ct.chiSo });
    goc = ct.kind === "chi-so" ? v : (v * ct.tu) / ct.mau;
  } else if (ct.kind === "mau-da-mat-chia") {
    const { hp, maxHp } = actor ?? {};
    if (![hp, maxHp].every((v) => typeof v === "number" && Number.isFinite(v)) || maxHp <= 0 || hp < 0 || hp > maxHp)
      return fail("THIEU_DU_LIEU_MAU", { ten: so.ten });
    goc = Math.min((maxHp - hp) / ct.chia, ct.tran);
  } else if (ct.kind === "bai-tren-tay-nhan" || ct.kind === "toan-bo-bai-tren-tay") {
    const n = actor?.handCount;
    if (!Number.isInteger(n) || n < 0) return fail("THIEU_DU_LIEU_BAI_TAY", { ten: so.ten });
    goc = ct.kind === "toan-bo-bai-tren-tay" ? n : Math.min(n * ct.nhan, ct.tran);
  } else return fail("CONG_THUC_LA", { ten: so.ten });
  if (typeof goc !== "number" || !Number.isFinite(goc) || goc < 0) return fail("SO_KHONG_HUU_HAN", { ten: so.ten });
  const heSo = HE_SO_THEO_LOAI[so.loai];
  const dich = goc * heSo;
  if (!Number.isFinite(dich)) return fail("SO_TRAN_THANG", { ten: so.ten });
  return { ok: true, ten: so.ten, loai: so.loai, goc, heSo, dich, daNhanThang: true,
    trangThaiThang: "DA_RO" }; // phán 06:17 chốt thang x1; cổng song-lớn vẫn fail-closed riêng, không tự mở ở đây
}

function relationOf(actor, target, context) {
  if (!idHopLe(actor?.id) || !idHopLe(target?.id)) return null;
  if (String(actor.id) === String(target.id)) return SIDE.SELF;
  if (typeof target.relation === "string" && target.relation) {
    if (target.relation === "nguoi-khac") {
      // Chỉ ghế Vương Triều mới sinh relation này (H10); ngoài ngữ cảnh đó chặn.
      return context?.mode === "vuong-trieu" ? "nguoi-khac" : null;
    }
    return [SIDE.ALLY_OTHER, SIDE.ENEMY].includes(target.relation) ? target.relation : null;
  }
  if (!idHopLe(actor.team) || !idHopLe(target.team)) return null;
  return String(actor.team) === String(target.team) ? SIDE.ALLY_OTHER : SIDE.ENEMY;
}
function sideAllowed(side, relation) {
  if (relation === "nguoi-khac")
    return side === SIDE.ENEMY_OR_ALLY_OTHER || side === SIDE.TOAN_BO;
  if (side === SIDE.ALLY_OR_SELF) return relation === SIDE.SELF || relation === SIDE.ALLY_OTHER;
  if (side === SIDE.TOAN_BO) return [SIDE.SELF, SIDE.ALLY_OTHER, SIDE.ENEMY].includes(relation);
  if (side === SIDE.ENEMY_OR_ALLY_OTHER) return relation === SIDE.ALLY_OTHER || relation === SIDE.ENEMY;
  return side === relation;
}
function kiemPrompt(policy, actor, options, now) {
  const canPrompt = policy.hoiNguoiChoi || policy.chonPhia;
  const prompt = options?.prompt;
  if (!canPrompt && prompt == null) return null;
  if (!prompt || typeof prompt !== "object") return fail("CHO_NGUOI_CHOI_CHON", { key: policy.key });
  if (!idHopLe(prompt.promptId)) return fail("PROMPT_THIEU_ID", { key: policy.key });
  if (!idHopLe(prompt.nguoiChon) || String(prompt.nguoiChon) !== String(actor.id))
    return fail("PROMPT_SAI_NGUOI_CHON", { key: policy.key });
  if (typeof prompt.hetHan !== "number" || !Number.isFinite(prompt.hetHan) || prompt.hetHan <= now)
    return fail("PROMPT_HET_HAN", { key: policy.key });
  if (prompt.daTieuThu) return fail("PROMPT_DA_TIEU_THU", { key: policy.key });
  if (policy.chonPhia) {
    if (![SIDE.ENEMY, SIDE.ALLY_OTHER].includes(options.phiaChon))
      return fail("CHO_NGUOI_CHOI_CHON", { key: policy.key });
  }
  return null;
}

// input: {key|skillName, actor, targets:{role:player}, context:{trigger,mode,...},
//         options:{prompt,phiaChon,luaChon,yeuCauThangDaChot}, now?}
// Trả {ok:true,...,so,hieuUng} hoặc {ok:false,code}. Không sửa input/state.
export function planPhe3Effect(input = {}) {
  if (!input || typeof input !== "object") return fail("DAU_VAO_RAC");
  const policy = findPhe3Policy(input.key ?? input.skillName);
  if (!policy) return fail("SKILL_KHONG_THUOC_PHE3", { key: input.key ?? input.skillName ?? null });
  const { actor } = input;
  const context = (input.context && typeof input.context === "object") ? input.context : {};
  const options = (input.options && typeof input.options === "object") ? input.options : {};
  const now = typeof input.now === "number" && Number.isFinite(input.now) ? input.now : Date.now();
  if (!actor || actor.heroCode !== policy.heroCode)
    return fail("NEO_TUONG_SAI", { key: policy.key, heroCodeDung: policy.heroCode });
  if (actor.alive !== true) return fail("ACTOR_DA_CHET", { key: policy.key });
  if (actor.lostSkills?.includes?.(policy.key)) return fail("ACTOR_DA_MAT_SKILL", { key: policy.key });
  if (!policy.trigger.includes(context.trigger))
    return fail("SAI_TRIGGER", { key: policy.key, triggerDung: policy.trigger, triggerNhan: context.trigger ?? null });
  if (policy.gioiHan) {
    const da = context.soLanDaDungTrongKy;
    if (!Number.isInteger(da) || da < 0) return fail("THIEU_DU_LIEU_GIOI_HAN", { key: policy.key, gioiHan: policy.gioiHan });
    if (da >= policy.gioiHan.toiDa) return fail("VUOT_GIOI_HAN", { key: policy.key, gioiHan: policy.gioiHan });
  }
  if (policy.dieuKienMau === "duoi-nua") {
    const { hp, maxHp } = actor;
    if (![hp, maxHp].every((v) => typeof v === "number" && Number.isFinite(v)) || maxHp <= 0)
      return fail("THIEU_DU_LIEU_MAU", { key: policy.key });
    if (!(hp < maxHp / 2)) return fail("CHUA_DUOI_NUA_MAU", { key: policy.key });
  }
  for (const dk of policy.dieuKienContext) {
    if (context[dk.khoa] !== dk.giaTri)
      return fail("THIEU_DIEU_KIEN_CONTEXT", { key: policy.key, khoa: dk.khoa, giaTriDung: dk.giaTri });
  }
  const loiPrompt = kiemPrompt(policy, actor, options, now);
  if (loiPrompt) return loiPrompt;
  for (const lc of policy.luaChonBatBuoc) {
    const v = options.luaChon?.[lc.khoa];
    if (lc.hopLe === "id") { if (!idHopLe(v)) return fail("CHO_CHON_LUA_CHON", { key: policy.key, khoa: lc.khoa }); }
    else if (lc.hopLe === "thu-tu-3") {
      if (!Array.isArray(v) || v.length !== 3 || new Set(v).size !== 3 || !v.every((x) => [0, 1, 2].includes(x)))
        return fail("CHO_CHON_LUA_CHON", { key: policy.key, khoa: lc.khoa });
    } else if (!lc.hopLe.includes(v)) return fail("CHO_CHON_LUA_CHON", { key: policy.key, khoa: lc.khoa, hopLe: lc.hopLe });
  }
  const targets = (input.targets && typeof input.targets === "object") ? input.targets : {};
  const roleSet = new Set(policy.vaiTro.map((v) => v.role));
  for (const role of Object.keys(targets)) {
    if (!roleSet.has(role)) return fail("VAI_TRO_THUA", { key: policy.key, role });
  }
  const daDungId = new Map();
  const ketQuaVaiTro = [];
  for (const spec of policy.vaiTro) {
    const target = targets[spec.role];
    if (!target) return fail("THIEU_VAI_TRO", { key: policy.key, role: spec.role });
    if (target.alive !== true) return fail("MUC_TIEU_DA_CHET", { key: policy.key, role: spec.role });
    const relation = relationOf(actor, target, context);
    if (!relation) return fail("THIEU_DU_LIEU_NGUOI", { key: policy.key, role: spec.role });
    if (policy.chonPhia && relation !== "nguoi-khac" && options.phiaChon !== relation)
      return fail("SAI_PHIA_DA_CHON", { key: policy.key, role: spec.role, relation });
    if (!sideAllowed(spec.side, relation))
      return fail("SAI_PHIA_MUC_TIEU", { key: policy.key, role: spec.role, side: spec.side, relation });
    const idStr = String(target.id);
    if (daDungId.has(idStr)) return fail("TRUNG_NGUOI_HAI_VAI", { key: policy.key, role: spec.role, trungVoi: daDungId.get(idStr) });
    daDungId.set(idStr, spec.role);
    ketQuaVaiTro.push({ role: spec.role, targetId: target.id, relation });
  }
  for (const yc of policy.yeuCau) {
    const nguon = yc.phamVi === "actor" ? actor : yc.phamVi === "context" ? context : targets[yc.phamVi];
    const v = nguon?.[yc.truong];
    const dat = yc.kieu === "true" ? v === true
      : yc.kieu === "boolean" ? typeof v === "boolean"
      : yc.kieu === "so-duong" ? typeof v === "number" && Number.isFinite(v) && v > 0
      : yc.kieu === "co-la-tay" ? Number.isInteger(v) && v > 0
      : false;
    if (!dat) return fail("THIEU_YEU_CAU", { key: policy.key, phamVi: yc.phamVi, truong: yc.truong });
  }
  if (policy.khoangCach) {
    const kc = targets[policy.khoangCach.role]?.kcTuActor;
    if (typeof kc !== "number" || !Number.isFinite(kc) || kc < 0)
      return fail("THIEU_DU_LIEU_KHOANG_CACH", { key: policy.key });
    if (kc > policy.khoangCach.toiDa) return fail("NGOAI_KHOANG_CACH", { key: policy.key, kc, toiDa: policy.khoangCach.toiDa });
  }
  const so = policy.so.map((s) => scalePhe3Number(s, actor));
  const soLoi = so.find((s) => !s.ok);
  if (soLoi) return { ...soLoi, key: policy.key };
  if (options.yeuCauThangDaChot === true && so.some((s) => s.trangThaiThang === "CHO_CHOT_H13"))
    return fail("THANG_TAN_CONG_CHO_CHOT_H13", { key: policy.key, soChoChot: so.filter((s) => s.trangThaiThang === "CHO_CHOT_H13").map((s) => s.ten) });
  const soTheoTen = new Map(so.map((s) => [s.ten, s]));
  const idTheoRole = new Map(ketQuaVaiTro.map((r) => [r.role, r.targetId]));
  const hieuUng = policy.hieuUng.map((h) => ({
    op: h.op, role: h.role,
    targetId: h.role === "actor" ? actor.id : (idTheoRole.get(h.role) ?? null),
    so: h.tenSo ? soTheoTen.get(h.tenSo) : null,
    dieuKien: h.dieuKien,
  }));
  if (hieuUng.some((h) => h.role !== "actor" && h.targetId === null))
    return fail("HIEU_UNG_THIEU_VAI_TRO", { key: policy.key });
  return { ok: true, code: "DAT", key: policy.key, skillName: policy.skillName,
    heroCode: policy.heroCode, slot: policy.slot, nguonPolicy: policy.nguonPolicy,
    vaiTro: ketQuaVaiTro, so, hieuUng, lo: policy.lo };
}

// Cầu nối tiền-kiểm cho handler200: khóa không thuộc phe3 -> null (nhường cổng
// khác); khóa phe3 mà thiếu ngữ cảnh đầy đủ -> chặn fail-closed, không đoán;
// plan đạt -> null để engine thi hành op (engine phải cấp phe3Context).
export function precheckPhe3(input = {}) {
  if (!input || typeof input !== "object") return null;
  const policy = findPhe3Policy(input.skillId ?? input.norm ?? input.key);
  if (!policy) return null;
  const ctx = input.options?.phe3Context;
  if (!ctx || typeof ctx !== "object")
    return { error: `CT0010 ${policy.key}: THIEU_NGU_CANH_PHE3`, code: "THIEU_NGU_CANH_PHE3", handlerKey: policy.key };
  const plan = planPhe3Effect({ ...ctx, key: policy.key });
  return plan.ok ? null
    : { error: `CT0010 ${policy.key}: ${plan.code}`, code: plan.code, handlerKey: policy.key, plan };
}
