// Sinh boi ra_policy_phe1.mjs tu skill100+mapping cum01+DD47. Khong sua tay.
export const POLICY_PHE1_NGUON={"cum06/scratch/server/skill100_data.js":"873aecbaec9261f6fedf99fd212138c8fa8a87b7959757fc763801229d2d6bbe","cum06/scratch/server/functions/game-engine/src/handlerDd47.js":"0050c8d4bf1942c5bc1bc8468ed5d3247ee3f30e91d86c4f9b984593ee57e408","cum01/mapping-phe1.json":"cf0dfe5fa5235d537bc67d6f0a0af90becc6a6c487e11478753a4d7145f027fa"};
export const POLICY_PHE1_TONG={"tuong":25,"kyNang":50,"slot1":25,"slot2":25,"slot3":0,"legacyEngine":29,"dd47PolicyChuaHieuUng":6,"chuaCoHandler":15,"dd47Tong":7,"sideChuaRo":["Trống Đồng","Hát Môn","Trưng Vương","Nối Nghiệp","Bố Cái"],"coCucTri":["Trăm Trứng","Lên Núi","Văn Lang","Tiên Dung","Trưng Vương","Tô Lịch","Vạn Xuân","Bố Cái","Giảm Thuế","Hoa Lư"],"coPrompt":23};
export const POLICY_PHE1=[
 {
  "key": "CT0010_BACH_VIET",
  "poolIndex": 1,
  "heroId": 101,
  "heroCode": "HERO_101",
  "tuong": "Lạc Long Quân",
  "slot": 1,
  "kyNang": "Bách Việt",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, mọi người trong khoảng cách 2 làm con cháu Bách Việt tới đầu lượt sau. Họ được +10 Thống tạm thời và binh lính cuối lượt của họ ưu tiên đánh kẻ vừa gây sát thương cho Lạc Long Quân.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "moi_nguoi",
   "confidence": 0.94
  },
  "side": "toan-bo",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "trong khoang cach 2",
  "legacyId": "BACH_VIET",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "mọi người trong khoảng cách 2 làm con cháu Bách Việt tới"
   },
   {
    "goc": 10,
    "loaiUngVien": "KHAC",
    "nguCanh": "tới đầu lượt sau. Họ được +10 Thống tạm thời và binh lí"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_DIET_YEU",
  "poolIndex": 1,
  "heroId": 101,
  "heroCode": "HERO_101",
  "tuong": "Lạc Long Quân",
  "slot": 2,
  "kyNang": "Diệt Yêu",
  "text": "Khi một địch gây sát thương cho người Bách Việt, Lạc Long Quân có thể bỏ 1 lá để Trảm kẻ đó không tính khoảng cách. Trảm này gây thêm 30 sát thương vì là đòn diệt yêu quái.",
  "trigger": {
   "code": "khi_gay_sat_thuong",
   "confidence": 0.9
  },
  "targetSkill100": {
   "code": "dich",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "DIET_YEU",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ệt, Lạc Long Quân có thể bỏ 1 lá để Trảm kẻ đó không tín"
   },
   {
    "goc": 30,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "ảng cách. Trảm này gây thêm 30 sát thương vì là đòn diệt"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TRAM_TRUNG",
  "poolIndex": 2,
  "heroId": 102,
  "heroCode": "HERO_102",
  "tuong": "Âu Cơ",
  "slot": 1,
  "kyNang": "Trăm Trứng",
  "text": "Đầu trận, Âu Cơ nhận 100 Trứng. Mỗi Trứng chặn 1 sát thương cho Âu Cơ hoặc người ít máu nhất khi họ sắp nhận sát thương chí tử, tiêu số Trứng bằng sát thương chặn được.",
  "trigger": {
   "code": "dau_tran",
   "confidence": 0.98
  },
  "targetSkill100": {
   "code": "nguoi_it_mau_nhat",
   "confidence": 0.96
  },
  "side": "toan-bo",
  "prompt": "khong",
  "cucTri": {
   "truong": "mau",
   "chon": "it-nhat",
   "phamVi": "toan-ban"
  },
  "dieuKien": "",
  "legacyId": "BOC_TRUNG",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 100,
    "loaiUngVien": "KHAC",
    "nguCanh": "Đầu trận, Âu Cơ nhận 100 Trứng. Mỗi Trứng chặn 1"
   },
   {
    "goc": 1,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "n 100 Trứng. Mỗi Trứng chặn 1 sát thương cho Âu Cơ hoặc"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_LEN_NUI",
  "poolIndex": 2,
  "heroId": 102,
  "heroCode": "HERO_102",
  "tuong": "Âu Cơ",
  "slot": 2,
  "kyNang": "Lên Núi",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, địch gần nhất lên núi cùng Âu Cơ tới đầu lượt sau. Người đó khoảng cách tới địch +1 và giới hạn trữ bài +1.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "dich_gan_nhat",
   "confidence": 0.96
  },
  "side": "dich",
  "prompt": "khong",
  "cucTri": {
   "truong": "kcTuActor",
   "chon": "gan-nhat",
   "phamVi": "dich"
  },
  "dieuKien": "",
  "legacyId": "LEN_NUI",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ời đó khoảng cách tới địch +1 và giới hạn trữ bài +1."
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ịch +1 và giới hạn trữ bài +1."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_VAN_LANG",
  "poolIndex": 3,
  "heroId": 103,
  "heroCode": "HERO_103",
  "tuong": "Hùng Vương",
  "slot": 1,
  "kyNang": "Văn Lang",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, người ít máu nhất làm dân Văn Lang tới đầu lượt sau. Dân Văn Lang dùng Cẩm Nang thì Hùng Vương có thể bỏ 1 lá để lá đó thêm một mục tiêu hợp lệ.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "nguoi_it_mau_nhat",
   "confidence": 0.89
  },
  "side": "toan-bo",
  "prompt": "khong",
  "cucTri": {
   "truong": "mau",
   "chon": "it-nhat",
   "phamVi": "toan-ban"
  },
  "dieuKien": "",
  "legacyId": "VAN_LANG",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ng thì Hùng Vương có thể bỏ 1 lá để lá đó thêm một mục t"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TRONG_DONG",
  "poolIndex": 3,
  "heroId": 103,
  "heroCode": "HERO_103",
  "tuong": "Hùng Vương",
  "slot": 2,
  "kyNang": "Trống Đồng",
  "text": "Một lần mỗi vòng, khi địch dùng Trảm vào dân Văn Lang, Hùng Vương đánh trống đồng. Mục tiêu được rút 1 lá, kẻ Trảm phải bỏ 1 lá nếu muốn đòn Trảm tiếp tục.",
  "trigger": {
   "code": "khi_bi_tram",
   "confidence": 0.94
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.87
  },
  "side": "CHUA_RO",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "dan Van Lang (danh dau boi Van Lang)",
  "legacyId": "TRONG_DONG",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ống đồng. Mục tiêu được rút 1 lá, kẻ Trảm phải bỏ 1 lá n"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "c rút 1 lá, kẻ Trảm phải bỏ 1 lá nếu muốn đòn Trảm tiếp"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_DANG_NUI",
  "poolIndex": 4,
  "heroId": 104,
  "heroCode": "HERO_104",
  "tuong": "Sơn Tinh",
  "slot": 1,
  "kyNang": "Dâng Núi",
  "text": "Khi Sơn Tinh hoặc một người chơi do ông chọn sắp nhận sát thương, ông có thể bỏ 1 lá để dựng núi chắn đòn. Sát thương giảm 60, kẻ gây sát thương bị đẩy xa thêm 1 khoảng cách tới đầu lượt sau.",
  "trigger": {
   "code": "khi_nhan_sat_thuong",
   "confidence": 0.92
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.83
  },
  "side": "toan-bo",
  "prompt": "tuy-chon-bo-la-chon-nguoi",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "DANG_NUI",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "n sát thương, ông có thể bỏ 1 lá để dựng núi chắn đòn. S"
   },
   {
    "goc": 60,
    "loaiUngVien": "GIAM",
    "nguCanh": "i chắn đòn. Sát thương giảm 60, kẻ gây sát thương bị đẩy"
   },
   {
    "goc": 1,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "y sát thương bị đẩy xa thêm 1 khoảng cách tới đầu lượt s"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TAN_VIEN",
  "poolIndex": 4,
  "heroId": 104,
  "heroCode": "HERO_104",
  "tuong": "Sơn Tinh",
  "slot": 2,
  "kyNang": "Tản Viên",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Sơn Tinh đứng trên núi Tản Viên tới đầu lượt sau. Khoảng cách từ địch tới ông +1, Trảm của ông bỏ qua 1 khoảng cách.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "TAN_VIEN",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "hoảng cách từ địch tới ông +1, Trảm của ông bỏ qua 1 kho"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ông +1, Trảm của ông bỏ qua 1 khoảng cách."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_DANG_LU",
  "poolIndex": 5,
  "heroId": 105,
  "heroCode": "HERO_105",
  "tuong": "Thủy Tinh",
  "slot": 1,
  "kyNang": "Dâng Lũ",
  "text": "Cuối lượt, Thủy Tinh dâng lũ vào 1 địch trong khoảng cách 2. Địch đó nhận 40 sát thương và lượt sau giới hạn trữ bài giảm 1.",
  "trigger": {
   "code": "cuoi_luot",
   "confidence": 0.96
  },
  "targetSkill100": {
   "code": "dich",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "chon-muc-tieu",
  "cucTri": null,
  "dieuKien": "trong khoang cach 2",
  "legacyId": "DANG_LU",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "lượt, Thủy Tinh dâng lũ vào 1 địch trong khoảng cách 2."
   },
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "ào 1 địch trong khoảng cách 2. Địch đó nhận 40 sát thươn"
   },
   {
    "goc": 40,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "khoảng cách 2. Địch đó nhận 40 sát thương và lượt sau gi"
   },
   {
    "goc": 1,
    "loaiUngVien": "GIAM",
    "nguCanh": "t sau giới hạn trữ bài giảm 1."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TRANH_HON",
  "poolIndex": 5,
  "heroId": 105,
  "heroCode": "HERO_105",
  "tuong": "Thủy Tinh",
  "slot": 2,
  "kyNang": "Tranh Hôn",
  "text": "Khi một người chơi hồi máu, Thủy Tinh có thể bỏ 1 lá để tranh phần lễ vật. Người hồi máu bỏ 1 lá trên tay, Thủy Tinh hồi 40 máu.",
  "trigger": {
   "code": "khi_hoi_mau",
   "confidence": 0.93
  },
  "targetSkill100": {
   "code": "mot_nguoi_choi",
   "confidence": 0.86
  },
  "side": "toan-bo",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "nguoi vua hoi mau",
  "legacyId": "TRANH_HON",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ồi máu, Thủy Tinh có thể bỏ 1 lá để tranh phần lễ vật. N"
   },
   {
    "goc": 1,
    "loaiUngVien": "HOI",
    "nguCanh": "ần lễ vật. Người hồi máu bỏ 1 lá trên tay, Thủy Tinh hồi"
   },
   {
    "goc": 40,
    "loaiUngVien": "HOI",
    "nguCanh": "lá trên tay, Thủy Tinh hồi 40 máu."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_NGUA_SAT",
  "poolIndex": 6,
  "heroId": 106,
  "heroCode": "HERO_106",
  "tuong": "Thánh Gióng",
  "slot": 1,
  "kyNang": "Ngựa Sắt",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Thánh Gióng cưỡi ngựa sắt tới đầu lượt sau. Khoảng cách từ ông tới mọi địch là 1, Trảm đầu tiên trong lượt gây thêm 40 sát thương.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "NGUA_SAT",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "cách từ ông tới mọi địch là 1, Trảm đầu tiên trong lượt"
   },
   {
    "goc": 40,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "ầu tiên trong lượt gây thêm 40 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TRE_NGA",
  "poolIndex": 6,
  "heroId": 106,
  "heroCode": "HERO_106",
  "tuong": "Thánh Gióng",
  "slot": 2,
  "kyNang": "Tre Ngà",
  "text": "Khi không còn lá Trảm trên tay, Thánh Gióng có thể dùng 1 lá bất kỳ như Trảm bằng tre ngà. Mỗi lượt tối đa 2 Trảm tre ngà, mỗi lần dùng ông mất 20 máu.",
  "trigger": {
   "code": "passive",
   "confidence": 0.74
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "tuy-chon-dung-la",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "TRE_NGA",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ay, Thánh Gióng có thể dùng 1 lá bất kỳ như Trảm bằng tr"
   },
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "ng tre ngà. Mỗi lượt tối đa 2 Trảm tre ngà, mỗi lần dùng"
   },
   {
    "goc": 20,
    "loaiUngVien": "KHAC",
    "nguCanh": "e ngà, mỗi lần dùng ông mất 20 máu."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TIEN_DUNG",
  "poolIndex": 7,
  "heroId": 107,
  "heroCode": "HERO_107",
  "tuong": "Chử Đồng Tử",
  "slot": 1,
  "kyNang": "Tiên Dung",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, người nhiều bài trên tay nhất kết duyên Tiên Dung tới đầu lượt sau. Khi một trong hai người hồi máu, người còn lại hồi 40 máu.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "nguoi_nhieu_bai_nhat",
   "confidence": 0.96
  },
  "side": "toan-bo",
  "prompt": "khong",
  "cucTri": {
   "truong": "soBaiTrenTay",
   "chon": "nhieu-nhat",
   "phamVi": "toan-ban"
  },
  "dieuKien": "",
  "legacyId": "TIEN_DUNG",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 40,
    "loaiUngVien": "HOI",
    "nguCanh": "hồi máu, người còn lại hồi 40 máu."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_GAY_NON",
  "poolIndex": 7,
  "heroId": 107,
  "heroCode": "HERO_107",
  "tuong": "Chử Đồng Tử",
  "slot": 2,
  "kyNang": "Gậy Nón",
  "text": "Khi Chử Đồng Tử sắp nhận sát thương, ông có thể bỏ 1 lá để gậy nón hóa thành thành quách. Sát thương giảm 70 và ông rút 1 lá.",
  "trigger": {
   "code": "khi_nhan_sat_thuong",
   "confidence": 0.92
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "GAY_NON",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "n sát thương, ông có thể bỏ 1 lá để gậy nón hóa thành th"
   },
   {
    "goc": 70,
    "loaiUngVien": "GIAM",
    "nguCanh": "hành quách. Sát thương giảm 70 và ông rút 1 lá."
   },
   {
    "goc": 1,
    "loaiUngVien": "GIAM",
    "nguCanh": "t thương giảm 70 và ông rút 1 lá."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_DUA_HAU",
  "poolIndex": 8,
  "heroId": 108,
  "heroCode": "HERO_108",
  "tuong": "Mai An Tiêm",
  "slot": 1,
  "kyNang": "Dưa Hấu",
  "text": "tặng 1 quả dưa hấu, Giai đoạn ra bài, một lần mỗi lượt, Mai An Tiêm chọn một người chơi hồi 60 máu hoặc rút 1 lá.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "mot_nguoi_choi",
   "confidence": 0.86
  },
  "side": "toan-bo",
  "prompt": "chon-nguoi-va-lua-chon",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "DUA_HAU",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "tặng 1 quả dưa hấu, Giai đoạn ra"
   },
   {
    "goc": 60,
    "loaiUngVien": "HOI",
    "nguCanh": "iêm chọn một người chơi hồi 60 máu hoặc rút 1 lá."
   },
   {
    "goc": 1,
    "loaiUngVien": "HOI",
    "nguCanh": "ời chơi hồi 60 máu hoặc rút 1 lá."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_DAO_HOANG",
  "poolIndex": 8,
  "heroId": 108,
  "heroCode": "HERO_108",
  "tuong": "Mai An Tiêm",
  "slot": 2,
  "kyNang": "Đảo Hoang",
  "text": "Khi Mai An Tiêm không có trang bị, khoảng cách từ địch tới ông +1. Cuối lượt, nếu ông không gây sát thương trong lượt, ông hồi 40 máu nhờ tự lập trên đảo.",
  "trigger": {
   "code": "cuoi_luot",
   "confidence": 0.91
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "DAO_HOANG",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "hoảng cách từ địch tới ông +1. Cuối lượt, nếu ông không"
   },
   {
    "goc": 40,
    "loaiUngVien": "HOI",
    "nguCanh": "thương trong lượt, ông hồi 40 máu nhờ tự lập trên đảo."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_CHAN_TINH",
  "poolIndex": 9,
  "heroId": 109,
  "heroCode": "HERO_109",
  "tuong": "Thạch Sanh",
  "slot": 1,
  "kyNang": "Chằn Tinh",
  "text": "đánh Chằn Tinh, Trảm của Thạch Sanh vào địch có nhiều máu hơn ông gây thêm 40 sát thương. Nếu Trảm hạ gục địch, ông hồi 60 máu.",
  "trigger": {
   "code": "passive",
   "confidence": 0.74
  },
  "targetSkill100": {
   "code": "dich",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "dich nhieu mau hon ban than",
  "legacyId": "CHAN_TINH",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 40,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "nhiều máu hơn ông gây thêm 40 sát thương. Nếu Trảm hạ g"
   },
   {
    "goc": 60,
    "loaiUngVien": "HOI",
    "nguCanh": "u Trảm hạ gục địch, ông hồi 60 máu."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_DAN_THAN",
  "poolIndex": 9,
  "heroId": 109,
  "heroCode": "HERO_109",
  "tuong": "Thạch Sanh",
  "slot": 2,
  "kyNang": "Đàn Thần",
  "text": "Một lần mỗi vòng, khi địch dùng Cẩm Nang nhắm Thạch Sanh hoặc một người ông chọn, ông gảy đàn thần. Lá Cẩm Nang đó mất tác dụng, người dùng phải bỏ thêm 1 lá.",
  "trigger": {
   "code": "khi_dung_cam_nang",
   "confidence": 0.92
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.87
  },
  "side": "dich",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "ke dung Cam Nang; nguoi duoc bao ve co the la nguoi chon",
  "legacyId": "DAN_THAN",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ng, người dùng phải bỏ thêm 1 lá."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_CO_LOA",
  "poolIndex": 10,
  "heroId": 110,
  "heroCode": "HERO_110",
  "tuong": "An Dương Vương",
  "slot": 1,
  "kyNang": "Cổ Loa",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, người có trang bị vũ khí vào thành Cổ Loa tới đầu lượt sau. Người trong thành giảm 30 sát thương nhận vào, nhưng Trảm của họ không bỏ qua khoảng cách.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.9
  },
  "side": "toan-bo",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "co trang bi vu khi",
  "legacyId": "CO_LOA",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 30,
    "loaiUngVien": "GIAM",
    "nguCanh": "sau. Người trong thành giảm 30 sát thương nhận vào, nhưn"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_NO_THAN",
  "poolIndex": 10,
  "heroId": 110,
  "heroCode": "HERO_110",
  "tuong": "An Dương Vương",
  "slot": 2,
  "kyNang": "Nỏ Thần",
  "text": "Một lần mỗi lượt, An Dương Vương có thể bỏ 1 lá để bắn nỏ thần vào 1 địch trong khoảng cách 3. Địch đó nhận 60 sát thương, nếu họ bỏ 1 trang bị thì chỉ nhận 30.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "dich",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "tuy-chon-bo-la-chon-muc-tieu",
  "cucTri": null,
  "dieuKien": "trong khoang cach 3",
  "legacyId": "NO_THAN",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "t, An Dương Vương có thể bỏ 1 lá để bắn nỏ thần vào 1 đị"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "bỏ 1 lá để bắn nỏ thần vào 1 địch trong khoảng cách 3."
   },
   {
    "goc": 3,
    "loaiUngVien": "KHAC",
    "nguCanh": "ào 1 địch trong khoảng cách 3. Địch đó nhận 60 sát thươn"
   },
   {
    "goc": 60,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "khoảng cách 3. Địch đó nhận 60 sát thương, nếu họ bỏ 1 t"
   },
   {
    "goc": 1,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "ận 60 sát thương, nếu họ bỏ 1 trang bị thì chỉ nhận 30."
   },
   {
    "goc": 30,
    "loaiUngVien": "KHAC",
    "nguCanh": "bỏ 1 trang bị thì chỉ nhận 30."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_LIEN_CHAU",
  "poolIndex": 11,
  "heroId": 1,
  "heroCode": "HERO_1",
  "tuong": "Cao Lỗ",
  "slot": 1,
  "kyNang": "Liên Châu",
  "text": "Trảm của Cao Lỗ bị Đỡ thì ông có thể bỏ 1 lá để bắn tiếp một mũi tên liên châu. Mục tiêu phải Đỡ thêm lần nữa, không Đỡ được thì nhận sát thương bằng Võ Lực của Cao Lỗ.",
  "trigger": {
   "code": "passive",
   "confidence": 0.74
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "dich",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "muc tieu Tram bi Do",
  "legacyId": "LIEN_CHAU",
  "trangThaiSlot": "KHOP_LECH_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "Lỗ bị Đỡ thì ông có thể bỏ 1 lá để bắn tiếp một mũi tên"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_LAY_NO",
  "poolIndex": 11,
  "heroId": 1,
  "heroCode": "HERO_1",
  "tuong": "Cao Lỗ",
  "slot": 2,
  "kyNang": "Lẫy Nỏ",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Cao Lỗ kích hoạt hiệu ứng Lẫy lên một trang bị vũ khí của một người chơi. Vũ khí có Lẫy tăng tầm đánh thêm 1 tới đầu lượt sau của Cao Lỗ.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "mot_nguoi_choi",
   "confidence": 0.86
  },
  "side": "toan-bo",
  "prompt": "chon-nguoi",
  "cucTri": null,
  "dieuKien": "co trang bi vu khi",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "í có Lẫy tăng tầm đánh thêm 1 tới đầu lượt sau của Cao L"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_LONG_NGONG",
  "poolIndex": 12,
  "heroId": 111,
  "heroCode": "HERO_111",
  "tuong": "Mỵ Châu",
  "slot": 1,
  "kyNang": "Lông Ngỗng",
  "text": "Khi Mỵ Châu bị Trảm trúng, cô rắc lông ngỗng đánh hiệu ứng kẻ Trảm tới hết vòng. Người chơi khác Trảm kẻ có hiệu ứng Lông Ngỗng thì gây thêm 30 sát thương.",
  "trigger": {
   "code": "khi_bi_tram",
   "confidence": 0.94
  },
  "targetSkill100": {
   "code": "ke_gay_sat_thuong",
   "confidence": 0.89
  },
  "side": "dich",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "ke Tram",
  "legacyId": "LONG_NGONG",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 30,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "ứng Lông Ngỗng thì gây thêm 30 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_MAT_NO",
  "poolIndex": 12,
  "heroId": 111,
  "heroCode": "HERO_111",
  "tuong": "Mỵ Châu",
  "slot": 2,
  "kyNang": "Mất Nỏ",
  "text": "mất nỏ thần, Đầu trận, Mỵ Châu giữ 1 hiệu ứng Nỏ. Cô có thể bỏ hiệu ứng Nỏ để một địch trong khoảng cách 3 nhận 70 sát thương, nhưng sau đó giới hạn trữ bài của cô giảm 1 tới hết trận.",
  "trigger": {
   "code": "dau_tran",
   "confidence": 0.98
  },
  "targetSkill100": {
   "code": "dich",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "tuy-chon-chon-muc-tieu",
  "cucTri": null,
  "dieuKien": "trong khoang cach 3",
  "legacyId": "MAT_NO",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "thần, Đầu trận, Mỵ Châu giữ 1 hiệu ứng Nỏ. Cô có thể bỏ"
   },
   {
    "goc": 3,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "một địch trong khoảng cách 3 nhận 70 sát thương, nhưng"
   },
   {
    "goc": 70,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "ch trong khoảng cách 3 nhận 70 sát thương, nhưng sau đó"
   },
   {
    "goc": 1,
    "loaiUngVien": "GIAM",
    "nguCanh": "iới hạn trữ bài của cô giảm 1 tới hết trận."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_HAT_MON",
  "poolIndex": 13,
  "heroId": 112,
  "heroCode": "HERO_112",
  "tuong": "Trưng Trắc",
  "slot": 1,
  "kyNang": "Hát Môn",
  "text": "Khi một người chơi do Trưng Trắc chọn sắp nhận sát thương chí tử, bà có thể bỏ 2 lá để cùng họ tuẫn tiết ở Hát Môn. Sát thương chí tử bị hủy, cả hai hồi về 80 máu và bỏ toàn bộ trang bị.",
  "trigger": {
   "code": "hap_hoi",
   "confidence": 0.95
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.87
  },
  "side": "CHUA_RO",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "nguoi duoc chon sap chi tu",
  "legacyId": "HAT_MON",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "thương chí tử, bà có thể bỏ 2 lá để cùng họ tuẫn tiết ở"
   },
   {
    "goc": 80,
    "loaiUngVien": "HOI",
    "nguCanh": "hí tử bị hủy, cả hai hồi về 80 máu và bỏ toàn bộ trang b"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TRUNG_VUONG",
  "poolIndex": 13,
  "heroId": 112,
  "heroCode": "HERO_112",
  "tuong": "Trưng Trắc",
  "slot": 2,
  "kyNang": "Trưng Vương",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Trưng Trắc xưng vương và chọn người vừa gây sát thương gần nhất làm quân khởi nghĩa tới đầu lượt sau. Quân khởi nghĩa Trảm trúng thì binh lính cuối lượt của họ gây thêm 15 sát thương.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.83
  },
  "side": "CHUA_RO",
  "prompt": "khong",
  "cucTri": {
   "truong": "thoiDiemGaySatThuong",
   "chon": "gan-nhat",
   "phamVi": "CHUA_RO"
  },
  "dieuKien": "",
  "legacyId": "TRUNG_VUONG",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 15,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "h cuối lượt của họ gây thêm 15 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_SONG_TRUNG",
  "poolIndex": 14,
  "heroId": 113,
  "heroCode": "HERO_113",
  "tuong": "Trưng Nhị",
  "slot": 1,
  "kyNang": "Song Trưng",
  "text": "Khi một người chơi khác dùng Trảm trúng địch, Trưng Nhị có thể bỏ 1 lá để đánh bồi như hai chị em cùng khởi nghĩa. Địch đó nhận thêm 40 sát thương.",
  "trigger": {
   "code": "khi_tram_trung",
   "confidence": 0.9
  },
  "targetSkill100": {
   "code": "mot_nguoi_choi",
   "confidence": 0.86
  },
  "side": "dich",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "SONG_TRUNG",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "g địch, Trưng Nhị có thể bỏ 1 lá để đánh bồi như hai chị"
   },
   {
    "goc": 40,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "ởi nghĩa. Địch đó nhận thêm 40 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_CAM_KHE",
  "poolIndex": 14,
  "heroId": 113,
  "heroCode": "HERO_113",
  "tuong": "Trưng Nhị",
  "slot": 2,
  "kyNang": "Cẩm Khê",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Trưng Nhị giữ đất Cẩm Khê tới đầu lượt sau. Địch Trảm bà phải bỏ thêm 1 lá, không bỏ thì Trảm mất tác dụng.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "CAM_KHE",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": ". Địch Trảm bà phải bỏ thêm 1 lá, không bỏ thì Trảm mất"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_CHU_DIEN",
  "poolIndex": 15,
  "heroId": 3,
  "heroCode": "HERO_3",
  "tuong": "Thi Sách",
  "slot": 1,
  "kyNang": "Chu Diên",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Thi Sách chọn 1 địch trong khoảng cách 2 làm kẻ thù Chu Diên tới đầu lượt sau. Trảm của ông vào kẻ đó gây thêm 30 sát thương.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "dich",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "chon-muc-tieu",
  "cucTri": null,
  "dieuKien": "trong khoang cach 2",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "lần mỗi lượt, Thi Sách chọn 1 địch trong khoảng cách 2 l"
   },
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "ọn 1 địch trong khoảng cách 2 làm kẻ thù Chu Diên tới đầ"
   },
   {
    "goc": 30,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "của ông vào kẻ đó gây thêm 30 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TUAN_TIET",
  "poolIndex": 15,
  "heroId": 3,
  "heroCode": "HERO_3",
  "tuong": "Thi Sách",
  "slot": 2,
  "kyNang": "Tuẫn Tiết",
  "text": "tuẫn tiết, Khi Thi Sách sắp nhận sát thương chí tử, ông có thể chọn 1 địch trong khoảng cách 2. Ông còn 1 máu, địch đó nhận 70 sát thương và bỏ 1 trang bị.",
  "trigger": {
   "code": "hap_hoi",
   "confidence": 0.95
  },
  "targetSkill100": {
   "code": "dich",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "tuy-chon-chon-muc-tieu",
  "cucTri": null,
  "dieuKien": "trong khoang cach 2; ban than sap chi tu",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ơng chí tử, ông có thể chọn 1 địch trong khoảng cách 2."
   },
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "ọn 1 địch trong khoảng cách 2. Ông còn 1 máu, địch đó nh"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "rong khoảng cách 2. Ông còn 1 máu, địch đó nhận 70 sát t"
   },
   {
    "goc": 70,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "Ông còn 1 máu, địch đó nhận 70 sát thương và bỏ 1 trang"
   },
   {
    "goc": 1,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "đó nhận 70 sát thương và bỏ 1 trang bị."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "DD47_AN_BIEN",
  "poolIndex": 16,
  "heroId": 4,
  "heroCode": "HERO_4",
  "tuong": "Lê Chân",
  "slot": 1,
  "kyNang": "An Biên",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Lê Chân chọn mọi người cùng màu lá phán xét gần nhất đứng đất An Biên tới đầu lượt sau. Người đó khoảng cách tới địch +1, giới hạn trữ bài +1 và Trảm bỏ qua 1 khoảng cách.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "moi_nguoi",
   "confidence": 0.91
  },
  "side": "dong-minh-hoac-ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "cung mau la phan xet gan nhat (text) / cung mau phan xet (DD47)",
  "legacyId": "AN_BIEN",
  "trangThaiSlot": "KHOP_LECH_VI_TRI",
  "nguonPolicy": "DD47-DD202",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": [
   {
    "role": "nguoi-nhan-buff",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "cùng màu phán xét"
   }
  ],
  "soDd47": [
   {
    "ten": "KC cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ],
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ời đó khoảng cách tới địch +1, giới hạn trữ bài +1 và Tr"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "địch +1, giới hạn trữ bài +1 và Trảm bỏ qua 1 khoảng cá"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "n trữ bài +1 và Trảm bỏ qua 1 khoảng cách."
   }
  ],
  "thangTrangThai": "DA_CHOT_DD47"
 },
 {
  "key": "CT0010_SONG_BIEN",
  "poolIndex": 16,
  "heroId": 4,
  "heroCode": "HERO_4",
  "tuong": "Lê Chân",
  "slot": 2,
  "kyNang": "Sóng Biển",
  "text": "Khi địch dùng Trảm vào Lê Chân, bà có thể bỏ 1 lá để sóng biển đẩy đòn Trảm lệch hướng. Sát thương giảm 50, kẻ Trảm bị đẩy xa thêm 1 khoảng cách tới đầu lượt sau.",
  "trigger": {
   "code": "khi_bi_tram",
   "confidence": 0.94
  },
  "targetSkill100": {
   "code": "ke_gay_sat_thuong",
   "confidence": 0.92
  },
  "side": "dich",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "ke Tram",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "m vào Lê Chân, bà có thể bỏ 1 lá để sóng biển đẩy đòn Tr"
   },
   {
    "goc": 50,
    "loaiUngVien": "GIAM",
    "nguCanh": "lệch hướng. Sát thương giảm 50, kẻ Trảm bị đẩy xa thêm 1"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "50, kẻ Trảm bị đẩy xa thêm 1 khoảng cách tới đầu lượt s"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_NHUY_KIEU",
  "poolIndex": 17,
  "heroId": 9,
  "heroCode": "HERO_9",
  "tuong": "Triệu Thị Trinh",
  "slot": 1,
  "kyNang": "Nhụy Kiều",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Triệu Thị Trinh mặc áo Nhụy Kiều tới đầu lượt sau. Trảm của bà gây thêm 30 sát thương, địch Trảm bà phải bỏ thêm 1 lá.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 30,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "t sau. Trảm của bà gây thêm 30 sát thương, địch Trảm bà"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": ", địch Trảm bà phải bỏ thêm 1 lá."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_CUOI_VOI",
  "poolIndex": 17,
  "heroId": 9,
  "heroCode": "HERO_9",
  "tuong": "Triệu Thị Trinh",
  "slot": 2,
  "kyNang": "Cưỡi Voi",
  "text": "cưỡi voi, Khi Triệu Thị Trinh dùng Trảm, khoảng cách tới mục tiêu giảm 2. Nếu Trảm trúng, binh lính cuối lượt của bà gây thêm 20 sát thương.",
  "trigger": {
   "code": "khi_tram_trung",
   "confidence": 0.9
  },
  "targetSkill100": {
   "code": "muc_tieu",
   "confidence": 0.88
  },
  "side": "dich",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "muc tieu Tram",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 2,
    "loaiUngVien": "GIAM",
    "nguCanh": "oảng cách tới mục tiêu giảm 2. Nếu Trảm trúng, binh lính"
   },
   {
    "goc": 20,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "h cuối lượt của bà gây thêm 20 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "DD47_TO_LICH",
  "poolIndex": 18,
  "heroId": 10,
  "heroCode": "HERO_10",
  "tuong": "Lý Bí",
  "slot": 1,
  "kyNang": "Tô Lịch",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Lý Bí chọn địch xa nhất giữ thành Tô Lịch tới đầu lượt sau. Người đó giảm 40 sát thương nhận vào và giới hạn trữ bài +1.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "dich_xa_nhat",
   "confidence": 0.93
  },
  "side": "dong-minh-khac",
  "prompt": "khong",
  "cucTri": {
   "truong": "kcTuActor",
   "chon": "xa-nhat",
   "phamVi": "dong-minh-khac"
  },
  "dieuKien": "DD47 phan 11:10 dong minh xa nhat, ghi de text dich xa nhat",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "DD47-DD202",
  "hieuUng": "DD47_POLICY_CHUA_HIEU_UNG",
  "vaiTroDd47": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-khac",
    "dieuKien": "đồng minh xa nhất; hòa khoảng cách chọn trong nhóm xa nhất"
   }
  ],
  "soDd47": [
   {
    "ten": "giảm",
    "loai": "GIAM",
    "goc": 40,
    "heSo": 1,
    "dich": 40
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ],
  "soText": [
   {
    "goc": 40,
    "loaiUngVien": "GIAM",
    "nguCanh": "đầu lượt sau. Người đó giảm 40 sát thương nhận vào và gi"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ận vào và giới hạn trữ bài +1."
   }
  ],
  "thangTrangThai": "DA_CHOT_DD47"
 },
 {
  "key": "DD47_VAN_XUAN",
  "poolIndex": 18,
  "heroId": 10,
  "heroCode": "HERO_10",
  "tuong": "Lý Bí",
  "slot": 2,
  "kyNang": "Vạn Xuân",
  "text": "tích khí Vạn Xuân, Khi một người chơi do Lý Bí chọn dùng Cẩm Nang hoặc Trảm trúng địch, Lý Bí đếm số lần kích hoạt, tối đa 3. Giai đoạn ra bài, một lần mỗi lượt, ông có thể khi đã kích hoạt đủ 3 lần, người ít binh lính nhất hồi 60 máu.",
  "trigger": {
   "code": "khi_dung_cam_nang",
   "confidence": 0.92
  },
  "targetSkill100": {
   "code": "nguoi_it_binh_nhat",
   "confidence": 0.89
  },
  "side": "dong-minh-hoac-ban-than",
  "prompt": "khong",
  "cucTri": {
   "truong": "soBinhLinh",
   "chon": "it-nhat",
   "phamVi": "pool-doi"
  },
  "dieuKien": "DD47: it linh nhat trong pool doi, khong hoi dich",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "DD47-DD202",
  "hieuUng": "DD47_POLICY_CHUA_HIEU_UNG",
  "vaiTroDd47": [
   {
    "role": "nguoi-hoi",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "ít lính nhất trong pool đội; không hồi địch"
   }
  ],
  "soDd47": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 60,
    "heSo": 1,
    "dich": 60
   },
   {
    "ten": "đếm kích hoạt tối đa",
    "loai": "KHAC",
    "goc": 3,
    "heSo": 1,
    "dich": 3
   }
  ],
  "soText": [
   {
    "goc": 3,
    "loaiUngVien": "KHAC",
    "nguCanh": "ếm số lần kích hoạt, tối đa 3. Giai đoạn ra bài, một lần"
   },
   {
    "goc": 3,
    "loaiUngVien": "KHAC",
    "nguCanh": "có thể khi đã kích hoạt đủ 3 lần, người ít binh lính nh"
   },
   {
    "goc": 60,
    "loaiUngVien": "HOI",
    "nguCanh": "người ít binh lính nhất hồi 60 máu."
   }
  ],
  "thangTrangThai": "DA_CHOT_DD47"
 },
 {
  "key": "CT0010_PHUC_KICH_DAM",
  "poolIndex": 19,
  "heroId": 14,
  "heroCode": "HERO_14",
  "tuong": "Triệu Quang Phục",
  "slot": 1,
  "kyNang": "Phục Kích Đầm",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Triệu Quang Phục ẩn trong đầm tới đầu lượt sau. Địch Trảm ông phải bỏ thêm 1 lá, Trảm đầu tiên của ông trong lượt gây thêm 40 sát thương.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "Địch Trảm ông phải bỏ thêm 1 lá, Trảm đầu tiên của ông"
   },
   {
    "goc": 40,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "của ông trong lượt gây thêm 40 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_NOI_NGHIEP",
  "poolIndex": 19,
  "heroId": 14,
  "heroCode": "HERO_14",
  "tuong": "Triệu Quang Phục",
  "slot": 2,
  "kyNang": "Nối Nghiệp",
  "text": "Khi một người chơi do Triệu Quang Phục chọn bị hạ gục hoặc sắp nhận sát thương chí tử, ông nối nghiệp kháng chiến. Ông hồi 60 máu, lượt sau được dùng thêm 1 Trảm.",
  "trigger": {
   "code": "khi_bi_ha_guc",
   "confidence": 0.89
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.87
  },
  "side": "CHUA_RO",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "nguoi duoc chon bi ha guc/chi tu",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 60,
    "loaiUngVien": "HOI",
    "nguCanh": "nghiệp kháng chiến. Ông hồi 60 máu, lượt sau được dùng t"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "áu, lượt sau được dùng thêm 1 Trảm."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_BO_CAI",
  "poolIndex": 20,
  "heroId": 15,
  "heroCode": "HERO_15",
  "tuong": "Phùng Hưng",
  "slot": 1,
  "kyNang": "Bố Cái",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Phùng Hưng chọn người nhiều binh lính nhất làm dân được che chở tới đầu lượt sau. Khi dân được che chở nhận sát thương, Phùng Hưng có thể nhận thay 40 sát thương.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "nguoi_nhieu_binh_nhat",
   "confidence": 0.89
  },
  "side": "CHUA_RO",
  "prompt": "khong",
  "cucTri": {
   "truong": "soBinhLinh",
   "chon": "nhieu-nhat",
   "phamVi": "CHUA_RO"
  },
  "dieuKien": "",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 40,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "Phùng Hưng có thể nhận thay 40 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_DUONG_LAM",
  "poolIndex": 20,
  "heroId": 15,
  "heroCode": "HERO_15",
  "tuong": "Phùng Hưng",
  "slot": 2,
  "kyNang": "Đường Lâm",
  "text": "Khi địch dùng Cẩm Nang nhắm Phùng Hưng hoặc dân được che chở, ông có thể bỏ 1 lá để giữ đất Đường Lâm. Lá Cẩm Nang đó mất tác dụng.",
  "trigger": {
   "code": "khi_dung_cam_nang",
   "confidence": 0.92
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "ke dung Cam Nang",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "được che chở, ông có thể bỏ 1 lá để giữ đất Đường Lâm. L"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_HAC_DE",
  "poolIndex": 21,
  "heroId": 17,
  "heroCode": "HERO_17",
  "tuong": "Mai Thúc Loan",
  "slot": 1,
  "kyNang": "Hắc Đế",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Mai Thúc Loan xưng Hắc Đế tới đầu lượt sau. Binh lính cuối lượt của ông gây thêm 20 sát thương, Trảm của ông gây thêm 20 sát thương.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 20,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "cuối lượt của ông gây thêm 20 sát thương, Trảm của ông"
   },
   {
    "goc": 20,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "ương, Trảm của ông gây thêm 20 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_HOAN_CHAU",
  "poolIndex": 21,
  "heroId": 17,
  "heroCode": "HERO_17",
  "tuong": "Mai Thúc Loan",
  "slot": 2,
  "kyNang": "Hoan Châu",
  "text": "Khi Mai Thúc Loan nhận sát thương, ông có thể bỏ 1 lá để dân Hoan Châu nổi dậy. Kẻ gây sát thương nhận 40 sát thương.",
  "trigger": {
   "code": "khi_nhan_sat_thuong",
   "confidence": 0.92
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "dich",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "ke gay sat thuong",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "n sát thương, ông có thể bỏ 1 lá để dân Hoan Châu nổi dậ"
   },
   {
    "goc": 40,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "dậy. Kẻ gây sát thương nhận 40 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_TU_CHU",
  "poolIndex": 22,
  "heroId": 18,
  "heroCode": "HERO_18",
  "tuong": "Khúc Thừa Dụ",
  "slot": 1,
  "kyNang": "Tự Chủ",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Khúc Thừa Dụ tuyên bố tự chủ tới đầu lượt sau. Địch dùng Cẩm Nang nhắm ông phải bỏ thêm 1 lá, không bỏ thì lá mất tác dụng.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "ban_than",
   "confidence": 0.82
  },
  "side": "ban-than",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": "TU_CHU",
  "trangThaiSlot": "KHOP_DUNG_VI_TRI",
  "nguonPolicy": "SKILL100+LEGACY_SLOT",
  "hieuUng": "LEGACY_ENGINE",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "Nang nhắm ông phải bỏ thêm 1 lá, không bỏ thì lá mất tá"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "DD47_TIET_DO",
  "poolIndex": 22,
  "heroId": 18,
  "heroCode": "HERO_18",
  "tuong": "Khúc Thừa Dụ",
  "slot": 2,
  "kyNang": "Tiết Độ",
  "text": "Một lần mỗi lượt, Khúc Thừa Dụ có thể bỏ 1 lá để ban lệnh tiết độ cho 1 người chơi. Người đó lượt này được dùng thêm 1 Cẩm Nang hoặc rút 1 lá, do họ chọn.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "mot_nguoi_choi",
   "confidence": 0.86
  },
  "side": "dong-minh-hoac-ban-than",
  "prompt": "nguoi-nhan-chon",
  "cucTri": null,
  "dieuKien": "text: nguoi nhan chon them Cam Nang/rut la; DD47 hoiNguoiChoi=false (lech ghi ro)",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "DD47-DD202",
  "hieuUng": "DD47_POLICY_CHUA_HIEU_UNG",
  "vaiTroDd47": [
   {
    "role": "nguoi-nhan",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "soDd47": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ],
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ượt, Khúc Thừa Dụ có thể bỏ 1 lá để ban lệnh tiết độ cho"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "lá để ban lệnh tiết độ cho 1 người chơi. Người đó lượt"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "đó lượt này được dùng thêm 1 Cẩm Nang hoặc rút 1 lá, do"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ng thêm 1 Cẩm Nang hoặc rút 1 lá, do họ chọn."
   }
  ],
  "thangTrangThai": "DA_CHOT_DD47"
 },
 {
  "key": "DD47_GIAM_THUE",
  "poolIndex": 23,
  "heroId": 19,
  "heroCode": "HERO_19",
  "tuong": "Khúc Hạo",
  "slot": 1,
  "kyNang": "Giảm Thuế",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, mọi người trong khoảng cách 2 chênh lệch bài tay ít nhất 2. Người nhiều bài chuyển cho người ít bài 1 lá do người ít bài chọn úp, tối đa 2 lá nếu chênh lệch từ 4.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "moi_nguoi",
   "confidence": 0.94
  },
  "side": "dong-minh-hoac-ban-than",
  "prompt": "nguoi-it-bai-chon-la-up",
  "cucTri": {
   "truong": "soBaiTrenTay",
   "chon": "chenh-lech",
   "phamVi": "khoang-cach-2"
  },
  "dieuKien": "DD47: nguoi it bai, khong chuyen cho dich",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "DD47-DD202",
  "hieuUng": "DD47_POLICY_CHUA_HIEU_UNG",
  "vaiTroDd47": [
   {
    "role": "nguoi-nhan-la-chuyen",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "người ít bài; không chuyển bài cho địch"
   }
  ],
  "soDd47": [
   {
    "ten": "lá chuyển tối đa",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2
   }
  ],
  "soText": [
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "mọi người trong khoảng cách 2 chênh lệch bài tay ít nhất"
   },
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "chênh lệch bài tay ít nhất 2. Người nhiều bài chuyển ch"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "bài chuyển cho người ít bài 1 lá do người ít bài chọn úp"
   },
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "gười ít bài chọn úp, tối đa 2 lá nếu chênh lệch từ 4."
   },
   {
    "goc": 4,
    "loaiUngVien": "KHAC",
    "nguCanh": "i đa 2 lá nếu chênh lệch từ 4."
   }
  ],
  "thangTrangThai": "DA_CHOT_DD47"
 },
 {
  "key": "DD47_CHIA_XA",
  "poolIndex": 23,
  "heroId": 19,
  "heroCode": "HERO_19",
  "tuong": "Khúc Hạo",
  "slot": 2,
  "kyNang": "Chia Xã",
  "text": "Khi Giảm Thuế thành công với 3 người chơi khác nhau, Khúc Hạo chia xã giáp. Từ nay đầu lượt ông có thể bỏ 1 lá để một người chơi hồi 50 máu.",
  "trigger": {
   "code": "dau_luot",
   "confidence": 0.91
  },
  "targetSkill100": {
   "code": "mot_nguoi_choi",
   "confidence": 0.86
  },
  "side": "dong-minh-hoac-ban-than",
  "prompt": "tuy-chon-bo-la-chon-nguoi",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "DD47-DD202",
  "hieuUng": "DD47_POLICY_CHUA_HIEU_UNG",
  "vaiTroDd47": [
   {
    "role": "nguoi-hoi",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "soDd47": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 50,
    "heSo": 1,
    "dich": 50
   }
  ],
  "soText": [
   {
    "goc": 3,
    "loaiUngVien": "GIAM",
    "nguCanh": "hi Giảm Thuế thành công với 3 người chơi khác nhau, Khúc"
   },
   {
    "goc": 1,
    "loaiUngVien": "HOI",
    "nguCanh": "nay đầu lượt ông có thể bỏ 1 lá để một người chơi hồi 5"
   },
   {
    "goc": 50,
    "loaiUngVien": "HOI",
    "nguCanh": "1 lá để một người chơi hồi 50 máu."
   }
  ],
  "thangTrangThai": "DA_CHOT_DD47"
 },
 {
  "key": "CT0010_BACH_DANG",
  "poolIndex": 24,
  "heroId": 22,
  "heroCode": "HERO_22",
  "tuong": "Ngô Quyền",
  "slot": 1,
  "kyNang": "Bạch Đằng",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Ngô Quyền chọn 1 địch vào bãi Bạch Đằng tới đầu lượt sau. Địch đó dùng Trảm thì phải bỏ thêm 1 lá, binh lính cuối lượt của Ngô Quyền ưu tiên đánh địch đó và gây thêm 20 sát thương.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "dich",
   "confidence": 0.9
  },
  "side": "dich",
  "prompt": "chon-muc-tieu",
  "cucTri": null,
  "dieuKien": "",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ần mỗi lượt, Ngô Quyền chọn 1 địch vào bãi Bạch Đằng tới"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "dùng Trảm thì phải bỏ thêm 1 lá, binh lính cuối lượt củ"
   },
   {
    "goc": 20,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "ên đánh địch đó và gây thêm 20 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "CT0010_COC_GO",
  "poolIndex": 24,
  "heroId": 22,
  "heroCode": "HERO_22",
  "tuong": "Ngô Quyền",
  "slot": 2,
  "kyNang": "Cọc Gỗ",
  "text": "Khi địch dùng Trảm vào Ngô Quyền hoặc một người ông chọn, ông có thể bỏ 1 lá để cọc gỗ đâm thuyền địch. Sát thương giảm 50, kẻ Trảm nhận 40 sát thương.",
  "trigger": {
   "code": "khi_bi_tram",
   "confidence": 0.94
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.83
  },
  "side": "dich",
  "prompt": "tuy-chon-bo-la",
  "cucTri": null,
  "dieuKien": "ke Tram; nguoi duoc bao ve co the la nguoi chon",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ười ông chọn, ông có thể bỏ 1 lá để cọc gỗ đâm thuyền đị"
   },
   {
    "goc": 50,
    "loaiUngVien": "GIAM",
    "nguCanh": "huyền địch. Sát thương giảm 50, kẻ Trảm nhận 40 sát thươ"
   },
   {
    "goc": 40,
    "loaiUngVien": "GIAM",
    "nguCanh": "hương giảm 50, kẻ Trảm nhận 40 sát thương."
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 },
 {
  "key": "DD47_HOA_LU",
  "poolIndex": 25,
  "heroId": 30,
  "heroCode": "HERO_30",
  "tuong": "Đinh Bộ Lĩnh",
  "slot": 1,
  "kyNang": "Hoa Lư",
  "text": "Giai đoạn ra bài, một lần mỗi lượt, Đinh Bộ Lĩnh chọn địch gần nhất vào Hoa Lư tới đầu lượt sau. Người trong Hoa Lư giảm 30 sát thương nhận vào và giới hạn trữ bài +1.",
  "trigger": {
   "code": "giai_doan_ra_bai",
   "confidence": 0.97
  },
  "targetSkill100": {
   "code": "dich_gan_nhat",
   "confidence": 0.93
  },
  "side": "dong-minh-khac",
  "prompt": "khong",
  "cucTri": {
   "truong": "kcTuActor",
   "chon": "gan-nhat",
   "phamVi": "dong-minh-khac"
  },
  "dieuKien": "DD47 phan 11:10 dong minh gan nhat, ghi de text dich gan nhat",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "DD47-DD202",
  "hieuUng": "DD47_POLICY_CHUA_HIEU_UNG",
  "vaiTroDd47": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-khac",
    "dieuKien": "đồng minh gần nhất; hòa khoảng cách chọn trong nhóm gần nhất"
   }
  ],
  "soDd47": [
   {
    "ten": "giảm",
    "loai": "GIAM",
    "goc": 30,
    "heSo": 1,
    "dich": 30
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ],
  "soText": [
   {
    "goc": 30,
    "loaiUngVien": "GIAM",
    "nguCanh": "au. Người trong Hoa Lư giảm 30 sát thương nhận vào và gi"
   },
   {
    "goc": 1,
    "loaiUngVien": "KHAC",
    "nguCanh": "ận vào và giới hạn trữ bài +1."
   }
  ],
  "thangTrangThai": "DA_CHOT_DD47"
 },
 {
  "key": "CT0010_DEP_LOAN",
  "poolIndex": 25,
  "heroId": 30,
  "heroCode": "HERO_30",
  "tuong": "Đinh Bộ Lĩnh",
  "slot": 2,
  "kyNang": "Dẹp Loạn",
  "text": "Khi một địch gây sát thương cho người trong Hoa Lư, Đinh Bộ Lĩnh kích hoạt hiệu ứng Loạn lên địch đó, tối đa 2. Trảm của ông vào địch có hiệu ứng Loạn gây thêm 30 sát thương mỗi hiệu ứng, rồi xóa hiệu ứng.",
  "trigger": {
   "code": "khi_gay_sat_thuong",
   "confidence": 0.9
  },
  "targetSkill100": {
   "code": "nguoi_duoc_chon",
   "confidence": 0.87
  },
  "side": "dich",
  "prompt": "khong",
  "cucTri": null,
  "dieuKien": "dich gay sat thuong cho nguoi Hoa Lu",
  "legacyId": null,
  "trangThaiSlot": "LECH_TEN_KHONG_CO_SLOT",
  "nguonPolicy": "SKILL100_TEXT",
  "hieuUng": "CHUA_CO_HANDLER",
  "vaiTroDd47": null,
  "soDd47": null,
  "soText": [
   {
    "goc": 2,
    "loaiUngVien": "KHAC",
    "nguCanh": "ng Loạn lên địch đó, tối đa 2. Trảm của ông vào địch có"
   },
   {
    "goc": 30,
    "loaiUngVien": "TAN_CONG_UNG_VIEN",
    "nguCanh": "h có hiệu ứng Loạn gây thêm 30 sát thương mỗi hiệu ứng,"
   }
  ],
  "thangTrangThai": "CHUA_CHOT_H13_KHONG_TU_NHAN"
 }
];
