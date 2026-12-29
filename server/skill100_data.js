// Nguon: dai-viet-chien-skill-la-luat-can-bang-2.md (thong so cuoi, dinh chinh 01:34) + LUAT V2 S0 79972b88.
// File 48-52 KHONG dung nua. Khong sua tay.
export const SKILL100_HEROES = Object.freeze([
 {
  "poolIndex": 1,
  "code": "HB#1",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Lạc Long Quân",
  "heroId": 101,
  "stats": {
   "hp": 560,
   "vo": 88,
   "tri": 85,
   "chinh": 95,
   "thong": 98
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Bách Việt",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, mọi người trong khoảng cách 2 làm con cháu Bách Việt tới đầu lượt sau. Họ được +10 Thống tạm thời và binh lính cuối lượt của họ ưu tiên đánh kẻ vừa gây sát thương cho Lạc Long Quân.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.94,
     "evidence": "mọi người"
    }
   },
   {
    "name": "Diệt Yêu",
    "text": "Khi một địch gây sát thương cho người Bách Việt, Lạc Long Quân có thể bỏ 1 lá để Trảm kẻ đó không tính khoảng cách. Trảm này gây thêm 30 sát thương vì là đòn diệt yêu quái.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.9,
     "evidence": "Khi một địch gây sát thương"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "một địch"
    }
   }
  ]
 },
 {
  "poolIndex": 2,
  "code": "HB#2",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Âu Cơ",
  "heroId": 102,
  "stats": {
   "hp": 560,
   "vo": 45,
   "tri": 90,
   "chinh": 95,
   "thong": 80
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Trăm Trứng",
    "text": "Đầu trận, Âu Cơ nhận 100 Trứng. Mỗi Trứng chặn 1 sát thương cho Âu Cơ hoặc người ít máu nhất khi họ sắp nhận sát thương chí tử, tiêu số Trứng bằng sát thương chặn được.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "nguoi_it_mau_nhat",
     "label": "người ít máu nhất",
     "confidence": 0.96,
     "evidence": "người ít máu nhất"
    }
   },
   {
    "name": "Lên Núi",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, địch gần nhất lên núi cùng Âu Cơ tới đầu lượt sau. Người đó khoảng cách tới địch +1 và giới hạn trữ bài +1.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "dich_gan_nhat",
     "label": "địch gần nhất",
     "confidence": 0.96,
     "evidence": "địch gần nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 3,
  "code": "HB#3",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Hùng Vương",
  "heroId": 103,
  "stats": {
   "hp": 560,
   "vo": 70,
   "tri": 75,
   "chinh": 92,
   "thong": 90
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Văn Lang",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, người ít máu nhất làm dân Văn Lang tới đầu lượt sau. Dân Văn Lang dùng Cẩm Nang thì Hùng Vương có thể bỏ 1 lá để lá đó thêm một mục tiêu hợp lệ.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_it_mau_nhat",
     "label": "người ít máu nhất",
     "confidence": 0.89,
     "evidence": "người ít máu nhất"
    }
   },
   {
    "name": "Trống Đồng",
    "text": "Một lần mỗi vòng, khi địch dùng Trảm vào dân Văn Lang, Hùng Vương đánh trống đồng. Mục tiêu được rút 1 lá, kẻ Trảm phải bỏ 1 lá nếu muốn đòn Trảm tiếp tục.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "khi địch dùng Trảm vào"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.87,
     "evidence": "dân Văn Lang"
    }
   }
  ]
 },
 {
  "poolIndex": 4,
  "code": "HB#4",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Sơn Tinh",
  "heroId": 104,
  "stats": {
   "hp": 560,
   "vo": 95,
   "tri": 70,
   "chinh": 60,
   "thong": 85
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Dâng Núi",
    "text": "Khi Sơn Tinh hoặc một người chơi do ông chọn sắp nhận sát thương, ông có thể bỏ 1 lá để dựng núi chắn đòn. Sát thương giảm 60, kẻ gây sát thương bị đẩy xa thêm 1 khoảng cách tới đầu lượt sau.",
    "trigger": {
     "code": "khi_nhan_sat_thuong",
     "label": "khi nhận sát thương",
     "confidence": 0.92,
     "evidence": "sắp nhận sát thương"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.83,
     "evidence": "người chơi do ông chọn"
    }
   },
   {
    "name": "Tản Viên",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Sơn Tinh đứng trên núi Tản Viên tới đầu lượt sau. Khoảng cách từ địch tới ông +1, Trảm của ông bỏ qua 1 khoảng cách.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 5,
  "code": "HB#5",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Thủy Tinh",
  "heroId": 105,
  "stats": {
   "hp": 560,
   "vo": 95,
   "tri": 65,
   "chinh": 45,
   "thong": 90
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Dâng Lũ",
    "text": "Cuối lượt, Thủy Tinh dâng lũ vào 1 địch trong khoảng cách 2. Địch đó nhận 40 sát thương và lượt sau giới hạn trữ bài giảm 1.",
    "trigger": {
     "code": "cuoi_luot",
     "label": "cuối lượt",
     "confidence": 0.96,
     "evidence": "Cuối lượt"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "vào 1 địch"
    }
   },
   {
    "name": "Tranh Hôn",
    "text": "Khi một người chơi hồi máu, Thủy Tinh có thể bỏ 1 lá để tranh phần lễ vật. Người hồi máu bỏ 1 lá trên tay, Thủy Tinh hồi 40 máu.",
    "trigger": {
     "code": "khi_hoi_mau",
     "label": "khi hồi máu",
     "confidence": 0.93,
     "evidence": "Khi một người chơi hồi máu"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi"
    }
   }
  ]
 },
 {
  "poolIndex": 6,
  "code": "HB#6",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Thánh Gióng",
  "heroId": 106,
  "stats": {
   "hp": 384,
   "vo": 99,
   "tri": 45,
   "chinh": 40,
   "thong": 60
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Ngựa Sắt",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Thánh Gióng cưỡi ngựa sắt tới đầu lượt sau. Khoảng cách từ ông tới mọi địch là 1, Trảm đầu tiên trong lượt gây thêm 40 sát thương.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Tre Ngà",
    "text": "Khi không còn lá Trảm trên tay, Thánh Gióng có thể dùng 1 lá bất kỳ như Trảm bằng tre ngà. Mỗi lượt tối đa 2 Trảm tre ngà, mỗi lần dùng ông mất 20 máu.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Khi không"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 7,
  "code": "HB#7",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Chử Đồng Tử",
  "heroId": 107,
  "stats": {
   "hp": 560,
   "vo": 40,
   "tri": 88,
   "chinh": 75,
   "thong": 35
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Tiên Dung",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, người nhiều bài trên tay nhất kết duyên Tiên Dung tới đầu lượt sau. Khi một trong hai người hồi máu, người còn lại hồi 40 máu.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_nhieu_bai_nhat",
     "label": "người nhiều bài nhất",
     "confidence": 0.96,
     "evidence": "người nhiều bài trên tay nhất"
    }
   },
   {
    "name": "Gậy Nón",
    "text": "Khi Chử Đồng Tử sắp nhận sát thương, ông có thể bỏ 1 lá để gậy nón hóa thành thành quách. Sát thương giảm 70 và ông rút 1 lá.",
    "trigger": {
     "code": "khi_nhan_sat_thuong",
     "label": "khi nhận sát thương",
     "confidence": 0.92,
     "evidence": "sắp nhận sát thương"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 8,
  "code": "HB#8",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Mai An Tiêm",
  "heroId": 108,
  "stats": {
   "hp": 480,
   "vo": 55,
   "tri": 80,
   "chinh": 65,
   "thong": 40
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Dưa Hấu",
    "text": "tặng 1 quả dưa hấu, Giai đoạn ra bài, một lần mỗi lượt, Mai An Tiêm chọn một người chơi hồi 60 máu hoặc rút 1 lá.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "chọn một người"
    }
   },
   {
    "name": "Đảo Hoang",
    "text": "Khi Mai An Tiêm không có trang bị, khoảng cách từ địch tới ông +1. Cuối lượt, nếu ông không gây sát thương trong lượt, ông hồi 40 máu nhờ tự lập trên đảo.",
    "trigger": {
     "code": "cuoi_luot",
     "label": "cuối lượt",
     "confidence": 0.91,
     "evidence": "Cuối lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 9,
  "code": "HB#9",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Thạch Sanh",
  "heroId": 109,
  "stats": {
   "hp": 460,
   "vo": 92,
   "tri": 55,
   "chinh": 60,
   "thong": 45
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Chằn Tinh",
    "text": "đánh Chằn Tinh, Trảm của Thạch Sanh vào địch có nhiều máu hơn ông gây thêm 40 sát thương. Nếu Trảm hạ gục địch, ông hồi 60 máu.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "đánh Chằn Tinh, Trảm của"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "vào địch"
    }
   },
   {
    "name": "Đàn Thần",
    "text": "Một lần mỗi vòng, khi địch dùng Cẩm Nang nhắm Thạch Sanh hoặc một người ông chọn, ông gảy đàn thần. Lá Cẩm Nang đó mất tác dụng, người dùng phải bỏ thêm 1 lá.",
    "trigger": {
     "code": "khi_dung_cam_nang",
     "label": "khi dùng / bị Cẩm Nang",
     "confidence": 0.92,
     "evidence": "dùng Cẩm Nang"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.87,
     "evidence": "người ông chọn"
    }
   }
  ]
 },
 {
  "poolIndex": 10,
  "code": "HB#10",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "An Dương Vương",
  "heroId": 110,
  "stats": {
   "hp": 520,
   "vo": 75,
   "tri": 78,
   "chinh": 82,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Cổ Loa",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, người có trang bị vũ khí vào thành Cổ Loa tới đầu lượt sau. Người trong thành giảm 30 sát thương nhận vào, nhưng Trảm của họ không bỏ qua khoảng cách.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.9,
     "evidence": "người có trang bị vũ khí"
    }
   },
   {
    "name": "Nỏ Thần",
    "text": "Một lần mỗi lượt, An Dương Vương có thể bỏ 1 lá để bắn nỏ thần vào 1 địch trong khoảng cách 3. Địch đó nhận 60 sát thương, nếu họ bỏ 1 trang bị thì chỉ nhận 30.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Một lần mỗi lượt, An Dương Vương có thể bỏ"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "vào 1 địch"
    }
   }
  ]
 },
 {
  "poolIndex": 11,
  "code": "HB#11",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Cao Lỗ",
  "heroId": 1,
  "stats": {
   "hp": 500,
   "vo": 75,
   "tri": 71,
   "chinh": 50,
   "thong": 76
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Liên Châu",
    "text": "Trảm của Cao Lỗ bị Đỡ thì ông có thể bỏ 1 lá để bắn tiếp một mũi tên liên châu. Mục tiêu phải Đỡ thêm lần nữa, không Đỡ được thì nhận sát thương bằng Võ Lực của Cao Lỗ.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Lẫy Nỏ",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Cao Lỗ kích hoạt hiệu ứng Lẫy lên một trang bị vũ khí của một người chơi. Vũ khí có Lẫy tăng tầm đánh thêm 1 tới đầu lượt sau của Cao Lỗ.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 12,
  "code": "HB#12",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Mỵ Châu",
  "heroId": 111,
  "stats": {
   "hp": 396,
   "vo": 35,
   "tri": 55,
   "chinh": 60,
   "thong": 25
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Lông Ngỗng",
    "text": "Khi Mỵ Châu bị Trảm trúng, cô rắc lông ngỗng đánh hiệu ứng kẻ Trảm tới hết vòng. Người chơi khác Trảm kẻ có hiệu ứng Lông Ngỗng thì gây thêm 30 sát thương.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "ke_gay_sat_thuong",
     "label": "kẻ gây sát thương / kẻ Trảm",
     "confidence": 0.89,
     "evidence": "kẻ Trảm"
    }
   },
   {
    "name": "Mất Nỏ",
    "text": "mất nỏ thần, Đầu trận, Mỵ Châu giữ 1 hiệu ứng Nỏ. Cô có thể bỏ hiệu ứng Nỏ để một địch trong khoảng cách 3 nhận 70 sát thương, nhưng sau đó giới hạn trữ bài của cô giảm 1 tới hết trận.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "một địch"
    }
   }
  ]
 },
 {
  "poolIndex": 13,
  "code": "HB#13",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Trưng Trắc",
  "heroId": 112,
  "stats": {
   "hp": 440,
   "vo": 82,
   "tri": 78,
   "chinh": 85,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Hát Môn",
    "text": "Khi một người chơi do Trưng Trắc chọn sắp nhận sát thương chí tử, bà có thể bỏ 2 lá để cùng họ tuẫn tiết ở Hát Môn. Sát thương chí tử bị hủy, cả hai hồi về 80 máu và bỏ toàn bộ trang bị.",
    "trigger": {
     "code": "hap_hoi",
     "label": "hấp hối / sắp chết",
     "confidence": 0.95,
     "evidence": "sắp nhận sát thương chí tử"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.87,
     "evidence": "người chơi do Trưng Trắc chọn"
    }
   },
   {
    "name": "Trưng Vương",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Trưng Trắc xưng vương và chọn người vừa gây sát thương gần nhất làm quân khởi nghĩa tới đầu lượt sau. Quân khởi nghĩa Trảm trúng thì binh lính cuối lượt của họ gây thêm 15 sát thương.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.83,
     "evidence": "người vừa gây sát thương gần nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 14,
  "code": "HB#14",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Trưng Nhị",
  "heroId": 113,
  "stats": {
   "hp": 436,
   "vo": 84,
   "tri": 65,
   "chinh": 70,
   "thong": 80
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Song Trưng",
    "text": "Khi một người chơi khác dùng Trảm trúng địch, Trưng Nhị có thể bỏ 1 lá để đánh bồi như hai chị em cùng khởi nghĩa. Địch đó nhận thêm 40 sát thương.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   },
   {
    "name": "Cẩm Khê",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Trưng Nhị giữ đất Cẩm Khê tới đầu lượt sau. Địch Trảm bà phải bỏ thêm 1 lá, không bỏ thì Trảm mất tác dụng.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "bà"
    }
   }
  ]
 },
 {
  "poolIndex": 15,
  "code": "HB#15",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Thi Sách",
  "heroId": 3,
  "stats": {
   "hp": 430,
   "vo": 95,
   "tri": 45,
   "chinh": 66,
   "thong": 58
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Chu Diên",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Thi Sách chọn 1 địch trong khoảng cách 2 làm kẻ thù Chu Diên tới đầu lượt sau. Trảm của ông vào kẻ đó gây thêm 30 sát thương.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "chọn 1 địch"
    }
   },
   {
    "name": "Tuẫn Tiết",
    "text": "tuẫn tiết, Khi Thi Sách sắp nhận sát thương chí tử, ông có thể chọn 1 địch trong khoảng cách 2. Ông còn 1 máu, địch đó nhận 70 sát thương và bỏ 1 trang bị.",
    "trigger": {
     "code": "hap_hoi",
     "label": "hấp hối / sắp chết",
     "confidence": 0.95,
     "evidence": "sắp nhận sát thương chí tử"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "chọn 1 địch"
    }
   }
  ]
 },
 {
  "poolIndex": 16,
  "code": "HB#16",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Lê Chân",
  "heroId": 4,
  "stats": {
   "hp": 430,
   "vo": 74,
   "tri": 48,
   "chinh": 70,
   "thong": 64
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "An Biên",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Lê Chân chọn mọi người cùng màu lá phán xét gần nhất đứng đất An Biên tới đầu lượt sau. Người đó khoảng cách tới địch +1, giới hạn trữ bài +1 và Trảm bỏ qua 1 khoảng cách.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.91,
     "evidence": "mọi người"
    }
   },
   {
    "name": "Sóng Biển",
    "text": "Khi địch dùng Trảm vào Lê Chân, bà có thể bỏ 1 lá để sóng biển đẩy đòn Trảm lệch hướng. Sát thương giảm 50, kẻ Trảm bị đẩy xa thêm 1 khoảng cách tới đầu lượt sau.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "dùng Trảm vào"
    },
    "target": {
     "code": "ke_gay_sat_thuong",
     "label": "kẻ gây sát thương / kẻ Trảm",
     "confidence": 0.92,
     "evidence": "kẻ Trảm"
    }
   }
  ]
 },
 {
  "poolIndex": 17,
  "code": "HB#17",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Triệu Thị Trinh",
  "heroId": 9,
  "stats": {
   "hp": 406,
   "vo": 79,
   "tri": 51,
   "chinh": 74,
   "thong": 70
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Nhụy Kiều",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Triệu Thị Trinh mặc áo Nhụy Kiều tới đầu lượt sau. Trảm của bà gây thêm 30 sát thương, địch Trảm bà phải bỏ thêm 1 lá.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "bà"
    }
   },
   {
    "name": "Cưỡi Voi",
    "text": "cưỡi voi, Khi Triệu Thị Trinh dùng Trảm, khoảng cách tới mục tiêu giảm 2. Nếu Trảm trúng, binh lính cuối lượt của bà gây thêm 20 sát thương.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   }
  ]
 },
 {
  "poolIndex": 18,
  "code": "HB#18",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Lý Bí",
  "heroId": 10,
  "stats": {
   "hp": 458,
   "vo": 62,
   "tri": 86,
   "chinh": 86,
   "thong": 86
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Tô Lịch",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Lý Bí chọn địch xa nhất giữ thành Tô Lịch tới đầu lượt sau. Người đó giảm 40 sát thương nhận vào và giới hạn trữ bài +1.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "dich_xa_nhat",
     "label": "địch xa nhất",
     "confidence": 0.93,
     "evidence": "địch xa nhất"
    }
   },
   {
    "name": "Vạn Xuân",
    "text": "tích khí Vạn Xuân, Khi một người chơi do Lý Bí chọn dùng Cẩm Nang hoặc Trảm trúng địch, Lý Bí đếm số lần kích hoạt, tối đa 3. Giai đoạn ra bài, một lần mỗi lượt, ông có thể khi đã kích hoạt đủ 3 lần, người ít binh lính nhất hồi 60 máu.",
    "trigger": {
     "code": "khi_dung_cam_nang",
     "label": "khi dùng / bị Cẩm Nang",
     "confidence": 0.92,
     "evidence": "dùng Cẩm Nang"
    },
    "target": {
     "code": "nguoi_it_binh_nhat",
     "label": "người ít binh lính nhất",
     "confidence": 0.89,
     "evidence": "người ít binh lính nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 19,
  "code": "HB#19",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Triệu Quang Phục",
  "heroId": 14,
  "stats": {
   "hp": 480,
   "vo": 89,
   "tri": 57,
   "chinh": 46,
   "thong": 82
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Phục Kích Đầm",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Triệu Quang Phục ẩn trong đầm tới đầu lượt sau. Địch Trảm ông phải bỏ thêm 1 lá, Trảm đầu tiên của ông trong lượt gây thêm 40 sát thương.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Nối Nghiệp",
    "text": "Khi một người chơi do Triệu Quang Phục chọn bị hạ gục hoặc sắp nhận sát thương chí tử, ông nối nghiệp kháng chiến. Ông hồi 60 máu, lượt sau được dùng thêm 1 Trảm.",
    "trigger": {
     "code": "khi_bi_ha_guc",
     "label": "khi bị hạ gục",
     "confidence": 0.89,
     "evidence": "bị hạ gục"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.87,
     "evidence": "người chơi do Triệu Quang Phục chọn"
    }
   }
  ]
 },
 {
  "poolIndex": 20,
  "code": "HB#20",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Phùng Hưng",
  "heroId": 15,
  "stats": {
   "hp": 484,
   "vo": 72,
   "tri": 62,
   "chinh": 94,
   "thong": 68
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Bố Cái",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Phùng Hưng chọn người nhiều binh lính nhất làm dân được che chở tới đầu lượt sau. Khi dân được che chở nhận sát thương, Phùng Hưng có thể nhận thay 40 sát thương.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_nhieu_binh_nhat",
     "label": "người nhiều binh lính nhất",
     "confidence": 0.89,
     "evidence": "người nhiều binh lính nhất"
    }
   },
   {
    "name": "Đường Lâm",
    "text": "Khi địch dùng Cẩm Nang nhắm Phùng Hưng hoặc dân được che chở, ông có thể bỏ 1 lá để giữ đất Đường Lâm. Lá Cẩm Nang đó mất tác dụng.",
    "trigger": {
     "code": "khi_dung_cam_nang",
     "label": "khi dùng / bị Cẩm Nang",
     "confidence": 0.92,
     "evidence": "dùng Cẩm Nang"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.9,
     "evidence": "dân được che chở"
    }
   }
  ]
 },
 {
  "poolIndex": 21,
  "code": "HB#21",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Mai Thúc Loan",
  "heroId": 17,
  "stats": {
   "hp": 470,
   "vo": 77,
   "tri": 65,
   "chinh": 70,
   "thong": 74
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Hắc Đế",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Mai Thúc Loan xưng Hắc Đế tới đầu lượt sau. Binh lính cuối lượt của ông gây thêm 20 sát thương, Trảm của ông gây thêm 20 sát thương.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Hoan Châu",
    "text": "Khi Mai Thúc Loan nhận sát thương, ông có thể bỏ 1 lá để dân Hoan Châu nổi dậy. Kẻ gây sát thương nhận 40 sát thương.",
    "trigger": {
     "code": "khi_nhan_sat_thuong",
     "label": "khi nhận sát thương",
     "confidence": 0.92,
     "evidence": "nhận sát thương"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 22,
  "code": "HB#22",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Khúc Thừa Dụ",
  "heroId": 18,
  "stats": {
   "hp": 500,
   "vo": 78,
   "tri": 66,
   "chinh": 58,
   "thong": 58
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Tự Chủ",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Khúc Thừa Dụ tuyên bố tự chủ tới đầu lượt sau. Địch dùng Cẩm Nang nhắm ông phải bỏ thêm 1 lá, không bỏ thì lá mất tác dụng.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Tiết Độ",
    "text": "Một lần mỗi lượt, Khúc Thừa Dụ có thể bỏ 1 lá để ban lệnh tiết độ cho 1 người chơi. Người đó lượt này được dùng thêm 1 Cẩm Nang hoặc rút 1 lá, do họ chọn.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Một lần mỗi lượt, Khúc Thừa Dụ có thể bỏ"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "1 người chơi"
    }
   }
  ]
 },
 {
  "poolIndex": 23,
  "code": "HB#23",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Khúc Hạo",
  "heroId": 19,
  "stats": {
   "hp": 480,
   "vo": 83,
   "tri": 69,
   "chinh": 62,
   "thong": 64
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Giảm Thuế",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, mọi người trong khoảng cách 2 chênh lệch bài tay ít nhất 2. Người nhiều bài chuyển cho người ít bài 1 lá do người ít bài chọn úp, tối đa 2 lá nếu chênh lệch từ 4.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.94,
     "evidence": "mọi người"
    }
   },
   {
    "name": "Chia Xã",
    "text": "Khi Giảm Thuế thành công với 3 người chơi khác nhau, Khúc Hạo chia xã giáp. Từ nay đầu lượt ông có thể bỏ 1 lá để một người chơi hồi 50 máu.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.91,
     "evidence": "đầu lượt"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "người chơi khác"
    }
   }
  ]
 },
 {
  "poolIndex": 24,
  "code": "HB#24",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Ngô Quyền",
  "heroId": 22,
  "stats": {
   "hp": 454,
   "vo": 62,
   "tri": 74,
   "chinh": 82,
   "thong": 92
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Bạch Đằng",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Ngô Quyền chọn 1 địch vào bãi Bạch Đằng tới đầu lượt sau. Địch đó dùng Trảm thì phải bỏ thêm 1 lá, binh lính cuối lượt của Ngô Quyền ưu tiên đánh địch đó và gây thêm 20 sát thương.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "chọn 1 địch"
    }
   },
   {
    "name": "Cọc Gỗ",
    "text": "Khi địch dùng Trảm vào Ngô Quyền hoặc một người ông chọn, ông có thể bỏ 1 lá để cọc gỗ đâm thuyền địch. Sát thương giảm 50, kẻ Trảm nhận 40 sát thương.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "dùng Trảm vào"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.83,
     "evidence": "người ông chọn"
    }
   }
  ]
 },
 {
  "poolIndex": 25,
  "code": "HB#25",
  "faction": {
   "code": "HB",
   "name": "Hồng Bàng"
  },
  "name": "Đinh Bộ Lĩnh",
  "heroId": 30,
  "stats": {
   "hp": 472,
   "vo": 67,
   "tri": 77,
   "chinh": 86,
   "thong": 68
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Hoa Lư",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Đinh Bộ Lĩnh chọn địch gần nhất vào Hoa Lư tới đầu lượt sau. Người trong Hoa Lư giảm 30 sát thương nhận vào và giới hạn trữ bài +1.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "dich_gan_nhat",
     "label": "địch gần nhất",
     "confidence": 0.93,
     "evidence": "địch gần nhất"
    }
   },
   {
    "name": "Dẹp Loạn",
    "text": "Khi một địch gây sát thương cho người trong Hoa Lư, Đinh Bộ Lĩnh kích hoạt hiệu ứng Loạn lên địch đó, tối đa 2. Trảm của ông vào địch có hiệu ứng Loạn gây thêm 30 sát thương mỗi hiệu ứng, rồi xóa hiệu ứng.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.9,
     "evidence": "Khi một địch gây sát thương"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.87,
     "evidence": "người trong Hoa Lư"
    }
   }
  ]
 },
 {
  "poolIndex": 26,
  "code": "TL#1",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lê Hoàn",
  "heroId": 35,
  "stats": {
   "hp": 490,
   "vo": 72,
   "tri": 80,
   "chinh": 90,
   "thong": 74
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Bạch Đằng Trận",
    "text": "Khi địch dùng Trảm vào Lê Hoàn, ông bỏ 1 lá để giảm 50 sát thương. Nếu lá bỏ là Đen, địch mất thêm 30 máu vì sa vào thế trận sông Bạch Đằng.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "dùng Trảm vào"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Chiêm Thành Phạt",
    "text": "Pha hành động 1 lần mỗi lượt, Lê Hoàn bỏ 1 lá Trảm để gây 60 sát thương lên 1 địch. Nếu địch bỏ trang bị, sát thương này giảm còn 30.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "lên 1 địch"
    }
   }
  ]
 },
 {
  "poolIndex": 27,
  "code": "TL#2",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Dương Vân Nga",
  "heroId": 36,
  "stats": {
   "hp": 464,
   "vo": 55,
   "tri": 75,
   "chinh": 68,
   "thong": 28
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Hai Triều Hậu",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Dương Vân Nga chọn người ít máu nhất, người đó trữ bài thêm 1 lá tới đầu lượt sau của bà. Nếu người được chọn còn đủ bài trữ ở đầu lượt sau của bà, bà hồi 40 máu.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_it_mau_nhat",
     "label": "người ít máu nhất",
     "confidence": 0.89,
     "evidence": "người ít máu nhất"
    }
   },
   {
    "name": "Áo Long Bào",
    "text": "Khi 1 người sắp chịu sát thương chí tử, bà bỏ 2 lá để người đó còn 1 máu. Người được cứu đưa bà 1 lá trên tay nếu có, như trao áo bào giữ nước.",
    "trigger": {
     "code": "hap_hoi",
     "label": "hấp hối / sắp chết",
     "confidence": 0.95,
     "evidence": "sắp chịu sát thương chí tử"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "1 người"
    }
   }
  ]
 },
 {
  "poolIndex": 28,
  "code": "TL#3",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lý Công Uẩn",
  "heroId": 39,
  "stats": {
   "hp": 468,
   "vo": 82,
   "tri": 86,
   "chinh": 70,
   "thong": 86
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Chiếu Thiên Đô",
    "text": "Đầu trận, Lý Công Uẩn người nhiều bài trên tay nhất làm Kinh Đô, người đó khoảng cách tới địch tăng 1. Khi Kinh Đô bị Trảm trúng, Lý Công Uẩn rút 1 lá.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "nguoi_nhieu_bai_nhat",
     "label": "người nhiều bài nhất",
     "confidence": 0.93,
     "evidence": "người nhiều bài trên tay nhất"
    }
   },
   {
    "name": "Rồng Bay Lên",
    "text": "Pha hành động 1 lần mỗi lượt, ông đổi vị trí chỗ ngồi với 1 người cùng đội. Sau khi đổi, binh lính cuối lượt của ông tăng thêm 5 lính.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "dong_minh",
     "label": "đồng minh / cùng đội",
     "confidence": 0.89,
     "evidence": "người cùng đội"
    }
   }
  ]
 },
 {
  "poolIndex": 29,
  "code": "TL#4",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lý Phật Mã",
  "heroId": 40,
  "stats": {
   "hp": 468,
   "vo": 87,
   "tri": 89,
   "chinh": 74,
   "thong": 92
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Ngự Giá Nam",
    "text": "Khi Lý Phật Mã dùng Trảm trúng, mục tiêu bỏ 1 trang bị hoặc mất thêm 40 máu. Mỗi vòng chỉ kích hoạt 1 lần.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Hình Thư Luật",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, ông chọn 1 địch, địch đó lượt này dùng Cẩm Nang phải bỏ thêm 1 lá. Nếu địch không bỏ, Cẩm Nang mất tác dụng.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "chọn 1 địch"
    }
   }
  ]
 },
 {
  "poolIndex": 30,
  "code": "TL#5",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lý Nhật Tôn",
  "heroId": 41,
  "stats": {
   "hp": 452,
   "vo": 62,
   "tri": 62,
   "chinh": 78,
   "thong": 68
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Quốc Hiệu Mới",
    "text": "Đầu trận, Lý Nhật Tôn tuyên bố Đại Việt, toàn bộ người có trang bị vũ khí Chính tăng 10 tới hết trận. Khi người vừa gây sát thương gần nhất rút bài nhờ Chính cao hơn, ông hồi 30 máu.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.87,
     "evidence": "toàn bộ người"
    }
   },
   {
    "name": "Ba Châu Dâng",
    "text": "Khi ông gây sát thương, ông lấy 1 trang bị của mục tiêu đưa cho 1 người ông chọn. Mỗi vòng chỉ lấy 1 lần, như ba châu dâng về triều.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.9,
     "evidence": "Khi ông gây sát thương"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.83,
     "evidence": "người ông chọn"
    }
   }
  ]
 },
 {
  "poolIndex": 31,
  "code": "TL#6",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Ỷ Lan",
  "heroId": 43,
  "stats": {
   "hp": 504,
   "vo": 47,
   "tri": 87,
   "chinh": 84,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Thái Hậu Nhiếp",
    "text": "Khi vua hoặc người ít máu nhất đội bị Trảm, Ỷ Lan bỏ 1 lá để giảm 60 sát thương. Mỗi vòng dùng tối đa 2 lần, đúng hai lần nhiếp chính.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "nguoi_it_mau_nhat",
     "label": "người ít máu nhất",
     "confidence": 0.96,
     "evidence": "người ít máu nhất"
    }
   },
   {
    "name": "Ruộng Tịch Cày",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, bà bỏ 1 lá để 1 người hồi 70 máu. Nếu lá bỏ là Đỏ, người đó rút thêm 1 lá.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "1 người"
    }
   }
  ]
 },
 {
  "poolIndex": 32,
  "code": "TL#7",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lý Đạo Thành",
  "heroId": 42,
  "stats": {
   "hp": 500,
   "vo": 52,
   "tri": 90,
   "chinh": 88,
   "thong": 20
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Phụ Chính Triều",
    "text": "Đầu lượt người cùng đội, Lý Đạo Thành có thể đưa người đó 1 lá. Người nhận lá lượt này Chính tăng 15.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "dong_minh",
     "label": "đồng minh / cùng đội",
     "confidence": 0.89,
     "evidence": "người cùng đội"
    }
   },
   {
    "name": "Lời Can Thẳng",
    "text": "Khi địch dùng Cẩm Nang, ông bỏ 1 lá cùng màu để hủy Cẩm Nang đó. Nếu hủy thành công, ông rút 1 lá.",
    "trigger": {
     "code": "khi_dung_cam_nang",
     "label": "khi dùng / bị Cẩm Nang",
     "confidence": 0.92,
     "evidence": "dùng Cẩm Nang"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 33,
  "code": "TL#8",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lý Thường Kiệt",
  "heroId": 47,
  "stats": {
   "hp": 532,
   "vo": 92,
   "tri": 88,
   "chinh": 76,
   "thong": 95
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Ung Châu Phá",
    "text": "Pha hành động 1 lần mỗi lượt, Lý Thường Kiệt bỏ 1 lá Trảm để gây sát thương bằng Võ lên 1 địch không xét khoảng cách. Địch có thể bỏ 1 trang bị để giảm nửa sát thương.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "lên 1 địch"
    }
   },
   {
    "name": "Như Nguyệt Phòng",
    "text": "Khi địch Trảm vào đội ông, ông bỏ 1 lá Đỡ để giảm 70 sát thương. Binh lính cuối lượt của ông ưu tiên đánh kẻ vừa tấn công.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "địch Trảm"
    },
    "target": {
     "code": "dong_minh",
     "label": "đồng minh / cùng đội",
     "confidence": 0.92,
     "evidence": "đội ông"
    }
   }
  ]
 },
 {
  "poolIndex": 34,
  "code": "TL#9",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Tô Hiến Thành",
  "heroId": 46,
  "stats": {
   "hp": 500,
   "vo": 34,
   "tri": 96,
   "chinh": 62,
   "thong": 32
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Thanh Liêm Giữ",
    "text": "Tô Hiến Thành không nhận bài người khác đưa trong lượt địch. Mỗi vòng tối đa 1 lần từ chối, ông hồi 40 máu và rút 1 lá.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Tô Hiến Thành không nhận bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Di Chiếu Vua",
    "text": "Khi 1 người sắp chết, ông bỏ 2 lá để người đó hồi 100 máu. Mỗi trận chỉ dùng 1 lần, giữ đúng di chiếu không đổi vua vì của hối lộ.",
    "trigger": {
     "code": "hap_hoi",
     "label": "hấp hối / sắp chết",
     "confidence": 0.95,
     "evidence": "sắp chết"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "1 người"
    }
   }
  ]
 },
 {
  "poolIndex": 35,
  "code": "TL#10",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lê Thánh Tông",
  "heroId": 114,
  "stats": {
   "hp": 470,
   "vo": 62,
   "tri": 92,
   "chinh": 96,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Hồng Đức Luật",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Lê Thánh Tông chọn 1 địch, địch đó lượt này không dùng quá 2 lá. Nếu địch dùng lá thứ ba, lá đó bị hủy và địch mất 30 máu.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "chọn 1 địch"
    }
   },
   {
    "name": "Tao Đàn Thi",
    "text": "Pha hành động 1 lần mỗi lượt, ông bỏ 1 lá để xem 2 lá đầu chồng bài, lấy 1 lá và đặt lá còn lại xuống đáy. Nếu lá lấy là Cẩm Nang, ông hồi 30 máu.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 36,
  "code": "TL#11",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lê Hiến Tông",
  "heroId": 115,
  "stats": {
   "hp": 446,
   "vo": 62,
   "tri": 80,
   "chinh": 74,
   "thong": 74
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Giữ Nghiệp Hồng",
    "text": "Khi mọi người cùng màu lá phán xét gần nhất mất trang bị, Lê Hiến Tông rút 1 lá. Đầu lượt ông, địch xa nhất ít máu nhất hồi 40 máu.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "phán xét gần nhất"
    },
    "target": {
     "code": "dich_xa_nhat",
     "label": "địch xa nhất",
     "confidence": 0.89,
     "evidence": "địch xa nhất"
    }
   },
   {
    "name": "Cảnh Thống Trị",
    "text": "Binh lính cuối lượt của ông tăng thêm 5 lính nếu ông còn trên nửa máu. Nếu ông dưới nửa máu, Trí của ông tăng 15.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Binh lính cuối lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 37,
  "code": "TL#12",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Ngô Sĩ Liên",
  "heroId": 116,
  "stats": {
   "hp": 500,
   "vo": 49,
   "tri": 79,
   "chinh": 74,
   "thong": 50
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Toàn Thư Sử",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Ngô Sĩ Liên xem 3 lá đầu chồng bài và sắp xếp lại thứ tự. Ông rút 1 lá trong ba lá đó nếu bỏ 1 lá trên tay.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Ngô Sĩ Liên"
    }
   },
   {
    "name": "Chép Sử Thẳng",
    "text": "Khi địch gây sát thương chí tử, ông ghi lại tên kẻ giết, kẻ đó Chính giảm 20 tới hết trận. Đồng đội của người chết rút 2 lá.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.9,
     "evidence": "Khi địch gây sát thương"
    },
    "target": {
     "code": "ke_gay_sat_thuong",
     "label": "kẻ gây sát thương / kẻ Trảm",
     "confidence": 0.92,
     "evidence": "kẻ giết"
    }
   }
  ]
 },
 {
  "poolIndex": 38,
  "code": "TL#13",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lương Thế Vinh",
  "heroId": 117,
  "stats": {
   "hp": 470,
   "vo": 54,
   "tri": 82,
   "chinh": 78,
   "thong": 18
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Trạng Lường Tính",
    "text": "Khi Lương Thế Vinh rút bài, ông rút thêm 1 lá rồi bỏ 1 lá. Nếu hai lá rút cùng màu, ông hồi 40 máu.",
    "trigger": {
     "code": "khi_rut_bai",
     "label": "khi rút bài",
     "confidence": 0.9,
     "evidence": "Khi Lương Thế Vinh rút bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Lễ Nhạc Triều",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, ông chọn người ít binh lính nhất, người đó lượt này dùng Trảm gây thêm 30 sát thương. Người đó không được dùng Cẩm Nang trong lượt này.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_it_binh_nhat",
     "label": "người ít binh lính nhất",
     "confidence": 0.93,
     "evidence": "người ít binh lính nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 39,
  "code": "TL#14",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Mạc Đăng Dung",
  "heroId": 118,
  "stats": {
   "hp": 476,
   "vo": 77,
   "tri": 89,
   "chinh": 86,
   "thong": 92
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Đồ Sơn Chài",
    "text": "Khi Mạc Đăng Dung bị Trảm, ông bỏ 1 lá Xanh Dương để tránh toàn bộ sát thương. Mỗi vòng chỉ tránh 1 lần.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Thoái Vị Truyền",
    "text": "Pha hành động 1 lần mỗi trận, ông đưa toàn bộ bài trên tay cho 1 người nhiều binh lính nhất và hồi 100 máu. Đồng đội đó Thống tăng 20 tới hết trận.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "nguoi_nhieu_binh_nhat",
     "label": "người nhiều binh lính nhất",
     "confidence": 0.93,
     "evidence": "người nhiều binh lính nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 40,
  "code": "TL#15",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Nguyễn Bỉnh Khiêm",
  "heroId": 119,
  "stats": {
   "hp": 548,
   "vo": 30,
   "tri": 98,
   "chinh": 88,
   "thong": 20
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Trạng Trình Sấm",
    "text": "Đầu lượt địch, Nguyễn Bỉnh Khiêm đoán địch sẽ dùng Trảm, Cẩm Nang hay Trang bị trước. Đoán đúng, lá đầu tiên đó mất tác dụng và ông rút 1 lá.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Bạch Vân Am",
    "text": "Khi ông không dùng Trảm trong lượt của mình, cuối lượt ông hồi 60 máu. Binh lính của ông không tấn công trong lượt đó.",
    "trigger": {
     "code": "cuoi_luot",
     "label": "cuối lượt",
     "confidence": 0.96,
     "evidence": "cuối lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 41,
  "code": "TL#16",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Nguyễn Kim",
  "heroId": 120,
  "stats": {
   "hp": 514,
   "vo": 95,
   "tri": 47,
   "chinh": 62,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Thanh Hóa Căn",
    "text": "Đầu trận, Nguyễn Kim mọi người trong khoảng cách 2 làm căn cứ, người đó máu tối đa tăng 60. Khi căn cứ bị Trảm trúng, Nguyễn Kim gây 40 sát thương lên kẻ tấn công.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.87,
     "evidence": "mọi người"
    }
   },
   {
    "name": "Khôi Phục Lê",
    "text": "Khi địch gần nhất sắp chết, ông bỏ 2 lá để người đó còn 80 máu. Mỗi trận chỉ dùng 1 lần.",
    "trigger": {
     "code": "hap_hoi",
     "label": "hấp hối / sắp chết",
     "confidence": 0.95,
     "evidence": "sắp chết"
    },
    "target": {
     "code": "dich_gan_nhat",
     "label": "địch gần nhất",
     "confidence": 0.93,
     "evidence": "địch gần nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 42,
  "code": "TL#17",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Trịnh Kiểm",
  "heroId": 121,
  "stats": {
   "hp": 494,
   "vo": 74,
   "tri": 50,
   "chinh": 66,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Chúa Trịnh Đầu",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Trịnh Kiểm chọn người ít máu nhất, người đó lượt này binh lính tăng thêm 5 lính. Nếu người đó gây sát thương, Trịnh Kiểm rút 1 lá.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_it_mau_nhat",
     "label": "người ít máu nhất",
     "confidence": 0.93,
     "evidence": "người ít máu nhất"
    }
   },
   {
    "name": "Sầm Sơn Thế",
    "text": "Khi ông ở vị trí cách địch 1, Trảm của ông gây thêm 30 sát thương. Khi địch cách ông trên 1, Trí của ông tăng 10.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Khi ông ở vị trí cách địch"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 43,
  "code": "TL#18",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Trịnh Tùng",
  "heroId": 122,
  "stats": {
   "hp": 506,
   "vo": 79,
   "tri": 53,
   "chinh": 70,
   "thong": 58
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Đông Kinh Phục",
    "text": "Khi Trịnh Tùng gây sát thương chí tử, ông hồi 80 máu và rút 2 lá. Binh lính cuối lượt của ông tăng thêm 5 lính trong vòng đó.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.9,
     "evidence": "Khi Trịnh Tùng gây sát thương"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Bình An Vương",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, ông bỏ 1 lá để 1 chọn người nhiều bài trên tay nhất hồi 60 máu. Đồng đội đó lượt này không bị Cẩm Nang đơn mục tiêu chọn.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "nguoi_nhieu_bai_nhat",
     "label": "người nhiều bài nhất",
     "confidence": 0.89,
     "evidence": "người nhiều bài trên tay nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 44,
  "code": "TL#19",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Mạc Đăng Doanh",
  "heroId": 123,
  "stats": {
   "hp": 460,
   "vo": 72,
   "tri": 74,
   "chinh": 78,
   "thong": 92
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Thái Tông Thịnh",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, Mạc Đăng Doanh và chọn người có trang bị vũ khí ít bài nhất mỗi người rút 1 lá. Nếu cả hai đều còn trên nửa máu, ông hồi 30 máu.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.87,
     "evidence": "mỗi người"
    }
   },
   {
    "name": "Dương Kinh Giữ",
    "text": "Khi địch Trảm vào ông, binh lính của ông lập tức gây 30 sát thương lên địch. Mỗi vòng chỉ phản kích 1 lần.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "địch Trảm"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "lên địch"
    }
   }
  ]
 },
 {
  "poolIndex": 45,
  "code": "TL#20",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Đinh Liễn",
  "heroId": 31,
  "stats": {
   "hp": 430,
   "vo": 89,
   "tri": 59,
   "chinh": 42,
   "thong": 70
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Nam Việt Vương",
    "text": "Trảm của Đinh Liễn gây thêm 20 sát thương lên địch Chính cao hơn ông. Khi ông Trảm trúng, ông rút 1 lá nếu mục tiêu bỏ trang bị.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.87,
     "evidence": "lên địch"
    }
   },
   {
    "name": "Hoa Lư Kế",
    "text": "Khi người vừa gây sát thương gần nhất bị Trảm, ông có thể nhận thay 50 sát thương. Nếu ông còn sống sau khi nhận thay, ông gây 50 sát thương lên kẻ tấn công.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.86,
     "evidence": "Khi người vừa gây sát thương"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.87,
     "evidence": "người vừa gây sát thương gần nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 46,
  "code": "TL#21",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Nguyễn Bặc",
  "heroId": 33,
  "stats": {
   "hp": 470,
   "vo": 94,
   "tri": 62,
   "chinh": 46,
   "thong": 76
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Khai Quốc Công",
    "text": "Đầu trận, Nguyễn Bặc mọi người cùng màu lá phán xét gần nhất, người đó Võ tăng 10 tới hết trận. Khi người đó gây sát thương, Nguyễn Bặc hồi 20 máu.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.87,
     "evidence": "mọi người"
    }
   },
   {
    "name": "Định Sứ Quân",
    "text": "Pha hành động 1 lần mỗi lượt, ông bỏ 1 lá để hủy 1 trang bị của địch. Nếu địch còn trang bị khác, địch mất 30 máu.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "địch còn"
    }
   }
  ]
 },
 {
  "poolIndex": 47,
  "code": "TL#22",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Đinh Điền",
  "heroId": 32,
  "stats": {
   "hp": 480,
   "vo": 73,
   "tri": 65,
   "chinh": 50,
   "thong": 82
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Hoa Lư Thủ",
    "text": "Khi địch Trảm vào địch xa nhất cách Đinh Điền 1, ông bỏ 1 lá để giảm 60 sát thương. Mỗi vòng dùng tối đa 2 lần.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "địch Trảm"
    },
    "target": {
     "code": "dich_xa_nhat",
     "label": "địch xa nhất",
     "confidence": 0.93,
     "evidence": "địch xa nhất"
    }
   },
   {
    "name": "Ngoại Giáp Tướng",
    "text": "Binh lính cuối lượt của ông tăng thêm 5 lính. Khi binh lính gây sát thương, ông rút 1 lá nếu mục tiêu bỏ bài.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Binh lính cuối lượt"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   }
  ]
 },
 {
  "poolIndex": 48,
  "code": "TL#23",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Lê Long Đĩnh",
  "heroId": 37,
  "stats": {
   "hp": 408,
   "vo": 72,
   "tri": 58,
   "chinh": 35,
   "thong": 68
  },
  "startHpPercent": 82,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Nằm Triều Bệnh",
    "text": "Lê Long Đĩnh vào trận với 82% máu tối đa. Giai đoạn ra bài, một lần mỗi lượt, ông hồi 30 máu nhưng lượt này không rút thêm bài nhờ Chính.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Ứng Thiên Bạo",
    "text": "Khi ông gây sát thương, ông gây thêm 40 sát thương và tự mất 30 máu. Nếu mục tiêu chết, ông hồi 60 máu.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.9,
     "evidence": "Khi ông gây sát thương"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   }
  ]
 },
 {
  "poolIndex": 49,
  "code": "TL#24",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Đào Cam Mộc",
  "heroId": 38,
  "stats": {
   "hp": 480,
   "vo": 53,
   "tri": 89,
   "chinh": 88,
   "thong": 46
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Khuyến Lý Lên",
    "text": "Đầu trận, Đào Cam Mộc người ít binh lính nhất làm Tân Vương, người đó Chính tăng 20. Khi Tân Vương bị Trảm trúng, Đào Cam Mộc rút 1 lá.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "nguoi_it_binh_nhat",
     "label": "người ít binh lính nhất",
     "confidence": 0.93,
     "evidence": "người ít binh lính nhất"
    }
   },
   {
    "name": "Thái Phó Triều",
    "text": "Đầu lượt người nhiều binh lính nhất, ông có thể bỏ 1 lá để người đó hồi 50 máu. Mỗi vòng dùng tối đa 2 lần.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "nguoi_nhieu_binh_nhat",
     "label": "người nhiều binh lính nhất",
     "confidence": 0.93,
     "evidence": "người nhiều binh lính nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 50,
  "code": "TL#25",
  "faction": {
   "code": "TL",
   "name": "Thăng Long"
  },
  "name": "Thân Cảnh Phúc",
  "heroId": 45,
  "stats": {
   "hp": 470,
   "vo": 88,
   "tri": 74,
   "chinh": 62,
   "thong": 58
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Biên Ải Giữ",
    "text": "Khi địch cách Thân Cảnh Phúc trên 1 dùng Trảm vào đội ông, sát thương giảm 40. Ông rút 1 lá nếu địch bỏ trang bị để vẫn gây đủ sát thương.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "dùng Trảm vào"
    },
    "target": {
     "code": "dong_minh",
     "label": "đồng minh / cùng đội",
     "confidence": 0.92,
     "evidence": "đội ông"
    }
   },
   {
    "name": "Phò Mã Lý",
    "text": "Khi mọi người trong khoảng cách 2 nữ hoặc vua bị Trảm, ông gây 50 sát thương lên kẻ tấn công. Mỗi vòng chỉ kích hoạt 1 lần.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.91,
     "evidence": "mọi người"
    }
   }
  ]
 },
 {
  "poolIndex": 51,
  "code": "ĐA#1",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Cảnh",
  "heroId": 48,
  "stats": {
   "hp": 478,
   "vo": 77,
   "tri": 65,
   "chinh": 78,
   "thong": 74
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Thái Tông Triều",
    "text": "Giai đoạn ra bài, một lần mỗi lượt, chọn một người chơi khác nhận Triều Ấn. Người giữ Triều Ấn trữ bài thêm một lá và Trảm gây thêm sát thương bằng một phần tư Chính của Trần Cảnh.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Giai đoạn ra bài"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "chọn một người"
    }
   },
   {
    "name": "Nhường Ngôi Sớm",
    "text": "Khi Trần Cảnh dưới nửa máu, chuyển Triều Ấn cho một người chơi khác và hồi 70 máu. Người nhận Triều Ấn được dùng thêm một Trảm trong lượt kế.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Khi Trần Cảnh dưới nửa máu"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   }
  ]
 },
 {
  "poolIndex": 52,
  "code": "ĐA#2",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Thủ Độ",
  "heroId": 49,
  "stats": {
   "hp": 500,
   "vo": 40,
   "tri": 72,
   "chinh": 66,
   "thong": 26
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Thái Sư Quyền",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác bỏ một lá trên tay hoặc một trang bị. Nếu họ không bỏ, Trần Thủ Độ rút một lá.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Giữ Triều Trần",
    "text": "Khi một người chơi khác sắp chịu sát thương, Trần Thủ Độ bỏ một lá để giảm sát thương đó bằng Chính của mình. Mỗi vòng dùng một lần.",
    "trigger": {
     "code": "khi_nhan_sat_thuong",
     "label": "khi nhận sát thương",
     "confidence": 0.92,
     "evidence": "sắp chịu sát thương"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   }
  ]
 },
 {
  "poolIndex": 53,
  "code": "ĐA#3",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Thánh Tông",
  "heroId": 51,
  "stats": {
   "hp": 460,
   "vo": 87,
   "tri": 71,
   "chinh": 86,
   "thong": 86
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Kháng Nguyên Hai",
    "text": "Trảm của Trần Thánh Tông gây thêm sát thương bằng một phần tư Thống. Khi Trảm trúng, binh lính cuối lượt tấn công thêm năm người.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Trần Thánh Tông"
    }
   },
   {
    "name": "Thượng Hoàng Trị",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác hồi 50 máu hoặc rút một lá. Trần Thánh Tông không dùng Trảm trong lượt đã chọn hồi máu.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 54,
  "code": "ĐA#4",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Nhân Tông",
  "heroId": 52,
  "stats": {
   "hp": 462,
   "vo": 62,
   "tri": 74,
   "chinh": 90,
   "thong": 92
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Trúc Lâm Thiền",
    "text": "Khi bị Trảm, Trần Nhân Tông có thể không Đỡ để giảm sát thương bằng Trí của mình. Nếu sống sót, hồi 40 máu.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "mình"
    }
   },
   {
    "name": "Diên Hồng Nghị",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn tối đa hai người chơi khác, mỗi người rút một lá. Binh lính của Trần Nhân Tông cuối lượt gây thêm 10 sát thương.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.91,
     "evidence": "mỗi người"
    }
   }
  ]
 },
 {
  "poolIndex": 55,
  "code": "ĐA#5",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Quốc Tuấn",
  "heroId": 53,
  "stats": {
   "hp": 492,
   "vo": 88,
   "tri": 92,
   "chinh": 72,
   "thong": 98
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Hưng Đạo Vương",
    "text": "Binh lính cuối lượt tăng thêm mười người. Khi binh lính gây sát thương, mục tiêu bỏ một lá trên tay nếu có.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Binh lính cuối lượt"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Binh Thư Lược",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, xem hai lá trên cùng bộ bài, giữ một lá và đặt lá còn lại xuống cuối bộ bài. Trảm trong lượt này bỏ qua một khoảng cách.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 56,
  "code": "ĐA#6",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Quang Khải",
  "heroId": 54,
  "stats": {
   "hp": 462,
   "vo": 92,
   "tri": 54,
   "chinh": 50,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Chương Dương Độ",
    "text": "Khi dùng Trảm, có thể bỏ một lá để Trảm gây thêm sát thương bằng một phần ba Võ. Nếu mục tiêu Đỡ được, họ bỏ một trang bị.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Hàm Tử Quan",
    "text": "Khi một người chơi khác dùng Trảm vào Trần Quang Khải, khoảng cách từ họ tới ông tăng một trong lượt đó. Nếu họ vẫn Trảm trúng, ông rút một lá.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "dùng Trảm vào"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   }
  ]
 },
 {
  "poolIndex": 57,
  "code": "ĐA#7",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Nhật Duật",
  "heroId": 55,
  "stats": {
   "hp": 512,
   "vo": 97,
   "tri": 57,
   "chinh": 54,
   "thong": 58
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Chiêu Văn Vương",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác, hai người trao đổi một lá trên tay. Nếu lá nhận được là Cẩm Nang, Trần Nhật Duật rút thêm một lá.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Thông Ngôn Sứ",
    "text": "Khi một người chơi khác dùng Cẩm Nang, Trần Nhật Duật có thể bỏ một lá cùng màu để hủy Cẩm Nang đó. Mỗi vòng dùng một lần.",
    "trigger": {
     "code": "khi_dung_cam_nang",
     "label": "khi dùng / bị Cẩm Nang",
     "confidence": 0.92,
     "evidence": "dùng Cẩm Nang"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   }
  ]
 },
 {
  "poolIndex": 58,
  "code": "ĐA#8",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Quốc Toản",
  "heroId": 56,
  "stats": {
   "hp": 396,
   "vo": 76,
   "tri": 60,
   "chinh": 58,
   "thong": 64
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Bóp Nát Cam",
    "text": "Khi bị từ chối dùng Trảm vì khoảng cách hoặc giới hạn lượt, Trần Quốc Toản mất 30 máu để dùng một Trảm không giới hạn khoảng cách. Mỗi lượt dùng một lần.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Trần Quốc Toản"
    }
   },
   {
    "name": "Phá Cường Địch",
    "text": "Trảm gây thêm sát thương bằng số máu đã mất chia mười, tối đa 40. Khi dưới nửa máu, binh lính cuối lượt tăng thêm năm người.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm gây"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân (suy mặc định, text không nêu mục tiêu)",
     "confidence": 0.55,
     "evidence": ""
    }
   }
  ]
 },
 {
  "poolIndex": 59,
  "code": "ĐA#9",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Bình Trọng",
  "heroId": 57,
  "stats": {
   "hp": 412,
   "vo": 81,
   "tri": 63,
   "chinh": 62,
   "thong": 70
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Quỷ Nước Nam",
    "text": "Khi sắp chết, Trần Bình Trọng gây sát thương bằng Võ của mình lên kẻ vừa gây sát thương. Sau đó ông chết, không hồi sinh bằng lá hồi máu.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.9,
     "evidence": "Khi sắp chết, Trần Bình Trọng gây sát thương"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "mình"
    }
   },
   {
    "name": "Thiên Mạc Thủ",
    "text": "Khi đứng yên không dùng Trảm trong lượt, cuối lượt hồi 50 máu và trữ bài thêm một lá. Lượt kế Trảm gây thêm 30 sát thương.",
    "trigger": {
     "code": "cuoi_luot",
     "label": "cuối lượt",
     "confidence": 0.96,
     "evidence": "cuối lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân (suy mặc định, text không nêu mục tiêu)",
     "confidence": 0.55,
     "evidence": ""
    }
   }
  ]
 },
 {
  "poolIndex": 60,
  "code": "ĐA#10",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Khánh Dư",
  "heroId": 58,
  "stats": {
   "hp": 500,
   "vo": 86,
   "tri": 66,
   "chinh": 66,
   "thong": 76
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Vân Đồn Thắng",
    "text": "Khi Trảm trúng, mục tiêu bỏ một trang bị hoặc hai lá trên tay. Nếu họ bỏ trang bị, Trần Khánh Dư rút một lá.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "Trảm trúng"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Cắt Lương Nguyên",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác, họ trữ bài ít đi hai lá trong vòng này. Binh lính của Trần Khánh Dư cuối lượt ưu tiên tấn công người đó nếu hợp lệ.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 61,
  "code": "ĐA#11",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Phạm Ngũ Lão",
  "heroId": 59,
  "stats": {
   "hp": 492,
   "vo": 91,
   "tri": 69,
   "chinh": 70,
   "thong": 82
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Đan Sọt Đường",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, nếu không có trang bị, Phạm Ngũ Lão rút hai lá rồi bỏ một lá. Nếu có trang bị, Trảm gây thêm 25 sát thương.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Theo Hưng Đạo",
    "text": "Khi một người chơi khác gây sát thương bằng binh lính, Phạm Ngũ Lão có thể bỏ một lá để binh lính của mình tấn công ngay một địch hợp lệ. Mỗi vòng dùng một lần.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.9,
     "evidence": "Khi một người chơi khác gây sát thương"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.87,
     "evidence": "một địch"
    }
   }
  ]
 },
 {
  "poolIndex": 62,
  "code": "ĐA#12",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Yết Kiêu",
  "heroId": 60,
  "stats": {
   "hp": 480,
   "vo": 96,
   "tri": 72,
   "chinh": 74,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Lặn Đục Thuyền",
    "text": "Trảm của Yết Kiêu bỏ qua trang bị phòng thủ của mục tiêu. Khi Trảm trúng, mục tiêu bỏ một trang bị nếu có.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Trung Nghĩa Nô",
    "text": "Khi một người chơi khác sắp chịu sát thương Trảm, Yết Kiêu có thể nhận thay một nửa sát thương đó. Nếu còn sống, ông rút một lá.",
    "trigger": {
     "code": "khi_nhan_sat_thuong",
     "label": "khi nhận sát thương",
     "confidence": 0.92,
     "evidence": "sắp chịu sát thương"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   }
  ]
 },
 {
  "poolIndex": 63,
  "code": "ĐA#13",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Dã Tượng",
  "heroId": 61,
  "stats": {
   "hp": 480,
   "vo": 75,
   "tri": 75,
   "chinh": 42,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Tượng Binh Trận",
    "text": "Binh lính cuối lượt cưỡi voi xông trận, gây thêm 20 sát thương và bỏ qua một khoảng cách. Nếu mục tiêu còn sống, họ bỏ một lá trên tay.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Binh lính cuối lượt"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Giữ Voi Chiến",
    "text": "Khi bị Trảm, Dã Tượng bỏ một lá để giảm sát thương bằng một phần ba Thống. Mỗi vòng dùng hai lần.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Dã Tượng"
    }
   }
  ]
 },
 {
  "poolIndex": 64,
  "code": "ĐA#14",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Chu Văn An",
  "heroId": 67,
  "stats": {
   "hp": 536,
   "vo": 35,
   "tri": 96,
   "chinh": 95,
   "thong": 25
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Thất Trảm Sớ",
    "text": "Lá số bảy trên tay dùng như Trảm không giới hạn khoảng cách. Trảm số bảy gây thêm 35 sát thương, mục tiêu bỏ một trang bị hoặc hai lá trên tay.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Lá số bảy trên tay dùng như"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Sư Biểu Thế",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác rút một lá và hồi 30 máu. Chu Văn An không dùng Trảm trong lượt đó.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 65,
  "code": "ĐA#15",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trương Hán Siêu",
  "heroId": 68,
  "stats": {
   "hp": 500,
   "vo": 49,
   "tri": 85,
   "chinh": 84,
   "thong": 28
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Bạch Đằng Phú",
    "text": "Khi một người chơi khác dùng Trảm, Trương Hán Siêu có thể bỏ một lá Đen để giảm sát thương Trảm đó bằng Trí của mình. Mỗi vòng dùng một lần.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   },
   {
    "name": "Trần Triều Văn",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, xem ba lá trên cùng bộ bài, sắp xếp lại thứ tự. Nếu lá trên cùng là Cẩm Nang, rút lá đó.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 66,
  "code": "ĐA#16",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Mạc Đĩnh Chi",
  "heroId": 69,
  "stats": {
   "hp": 506,
   "vo": 54,
   "tri": 88,
   "chinh": 88,
   "thong": 34
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Cân bằng đầu-cuối",
   "code": "balanced"
  },
  "skills": [
   {
    "name": "Trạng Nguyên Sứ",
    "text": "Khi một người chơi khác dùng Cẩm Nang nhắm vào Mạc Đĩnh Chi, ông đoán màu lá đó trước khi lật. Đoán đúng thì Cẩm Nang mất tác dụng và ông rút một lá.",
    "trigger": {
     "code": "khi_dung_cam_nang",
     "label": "khi dùng / bị Cẩm Nang",
     "confidence": 0.92,
     "evidence": "dùng Cẩm Nang"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   },
   {
    "name": "Đáp Triều Nguyên",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác, hai người cùng lộ một lá trên tay. Lá số lớn hơn thắng, người thắng rút một lá, hòa thì cả hai bỏ lá đã lộ.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 67,
  "code": "ĐA#17",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Hồ Quý Ly",
  "heroId": 76,
  "stats": {
   "hp": 522,
   "vo": 55,
   "tri": 90,
   "chinh": 88,
   "thong": 70
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Hồ Triều Cách",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác bỏ một trang bị và rút một lá. Hồ Quý Ly rút một lá nếu trang bị bị bỏ là vũ khí.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Thông Bảo Giấy",
    "text": "Lá Đen trên tay dùng như Cẩm Nang rút hai lá, mỗi lượt một lần. Sau khi dùng, Hồ Quý Ly mất 20 máu.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Lá Đen trên tay dùng như"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Hồ Quý Ly"
    }
   }
  ]
 },
 {
  "poolIndex": 68,
  "code": "ĐA#18",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Hồ Nguyên Trừng",
  "heroId": 78,
  "stats": {
   "hp": 506,
   "vo": 36,
   "tri": 94,
   "chinh": 62,
   "thong": 46
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Súng Thần Cơ",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, bỏ một lá để bắn một người chơi khác trong khoảng cách hai, gây sát thương bằng Trí của Hồ Nguyên Trừng. Mỗi lượt dùng một lần, không tính là Trảm.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Chế Thần Khí",
    "text": "Khi một người chơi khác bỏ trang bị vũ khí, Hồ Nguyên Trừng có thể lấy trang bị đó đặt trước mặt mình. Vũ khí này tăng Võ của ông thêm 15 khi Trảm.",
    "trigger": {
     "code": "khi_mat_trang_bi",
     "label": "khi mất / bỏ trang bị",
     "confidence": 0.88,
     "evidence": "bỏ trang bị vũ khí"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   }
  ]
 },
 {
  "poolIndex": 69,
  "code": "ĐA#19",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Đặng Dung",
  "heroId": 81,
  "stats": {
   "hp": 440,
   "vo": 79,
   "tri": 55,
   "chinh": 66,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Thuật Hoài Thi",
    "text": "Khi dưới nửa máu, Trảm gây thêm sát thương bằng số lá trên tay nhân mười, tối đa 40. Cuối lượt rút một lá.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Khi dưới"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân (suy mặc định, text không nêu mục tiêu)",
     "confidence": 0.55,
     "evidence": ""
    }
   },
   {
    "name": "Hậu Trần Kháng",
    "text": "Binh lính cuối lượt tăng thêm tám người. Khi binh lính gây sát thương, Đặng Dung hồi 20 máu.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Binh lính cuối lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Đặng Dung"
    }
   }
  ]
 },
 {
  "poolIndex": 70,
  "code": "ĐA#20",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Đặng Tất",
  "heroId": 82,
  "stats": {
   "hp": 470,
   "vo": 84,
   "tri": 58,
   "chinh": 70,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Cha Con Nghĩa",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác nhận Nghĩa Quân Ấn. Người giữ Ấn Trảm gây thêm 25 sát thương, Đặng Tất rút một lá khi họ Trảm trúng.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Nghệ An Thủ",
    "text": "Khi bị Trảm, Đặng Tất bỏ một lá để khoảng cách từ kẻ tấn công tới ông tăng một trong vòng này. Nếu Trảm vẫn trúng, sát thương giảm 30.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "ke_gay_sat_thuong",
     "label": "kẻ gây sát thương / kẻ Trảm",
     "confidence": 0.92,
     "evidence": "kẻ tấn công"
    }
   }
  ]
 },
 {
  "poolIndex": 71,
  "code": "ĐA#21",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Lê Lợi",
  "heroId": 86,
  "stats": {
   "hp": 458,
   "vo": 87,
   "tri": 65,
   "chinh": 74,
   "thong": 74
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Lam Sơn Nghĩa",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn tối đa hai người chơi khác, mỗi người rút một lá. Binh lính của Lê Lợi cuối lượt tăng thêm năm người.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.91,
     "evidence": "mỗi người"
    }
   },
   {
    "name": "Hoàn Kiếm Hồ",
    "text": "Khi Trảm trúng, Lê Lợi có thể bỏ một lá để hồi 50 máu và rút một lá. Mỗi vòng dùng một lần.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "Trảm trúng"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Lê Lợi"
    }
   }
  ]
 },
 {
  "poolIndex": 72,
  "code": "ĐA#22",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Nguyễn Trãi",
  "heroId": 87,
  "stats": {
   "hp": 476,
   "vo": 38,
   "tri": 97,
   "chinh": 90,
   "thong": 35
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Bình Ngô Cáo",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác, họ bỏ một lá trên tay hoặc mất 40 máu. Nếu họ bỏ lá, Nguyễn Trãi rút một lá.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Tâm Công Thành",
    "text": "Khi một người chơi khác sắp dùng Trảm, Nguyễn Trãi bỏ một lá để họ chọn lại mục tiêu hợp lệ khác. Nếu không có mục tiêu khác, Trảm đó mất tác dụng.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.85,
     "evidence": "mục tiêu"
    }
   }
  ]
 },
 {
  "poolIndex": 73,
  "code": "ĐA#23",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Lê Lai",
  "heroId": 88,
  "stats": {
   "hp": 430,
   "vo": 73,
   "tri": 67,
   "chinh": 46,
   "thong": 70
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Liều Thân Cứu",
    "text": "Khi một người chơi khác sắp chết, Lê Lai nhận toàn bộ sát thương đó thay họ và hồi cho họ 50 máu. Mỗi trận dùng một lần.",
    "trigger": {
     "code": "hap_hoi",
     "label": "hấp hối / sắp chết",
     "confidence": 0.95,
     "evidence": "sắp chết"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người chơi khác"
    }
   },
   {
    "name": "Chí Linh Bào",
    "text": "Khi bị Trảm, Lê Lai có thể bỏ toàn bộ bài trên tay để hủy Trảm đó. Sau đó rút hai lá.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Lê Lai"
    }
   }
  ]
 },
 {
  "poolIndex": 74,
  "code": "ĐA#24",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Trần Nguyên Hãn",
  "heroId": 89,
  "stats": {
   "hp": 446,
   "vo": 78,
   "tri": 70,
   "chinh": 50,
   "thong": 76
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Thủy Bộ Chiến",
    "text": "Trảm bỏ qua một khoảng cách. Khi Trảm trúng, binh lính cuối lượt tấn công thêm năm người.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm bỏ qua"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân (suy mặc định, text không nêu mục tiêu)",
     "confidence": 0.55,
     "evidence": ""
    }
   },
   {
    "name": "Đánh Đông Quan",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, bỏ một lá để chọn một người chơi khác bỏ một trang bị. Nếu họ không có trang bị, họ mất 30 máu.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 75,
  "code": "ĐA#25",
  "faction": {
   "code": "ĐA",
   "name": "Đông A"
  },
  "name": "Lưu Nhân Chú",
  "heroId": 90,
  "stats": {
   "hp": 460,
   "vo": 83,
   "tri": 73,
   "chinh": 54,
   "thong": 82
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Giữ Mặt Bắc",
    "text": "Khi một người chơi khác dùng Trảm, Lưu Nhân Chú có thể bỏ một lá để tăng khoảng cách từ họ tới mục tiêu thêm một. Nếu Trảm vì thế không hợp lệ, họ rút một lá.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.85,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Đêm Phục Kích",
    "text": "Cuối lượt, nếu không dùng Trảm trong lượt, binh lính tấn công thêm mười người. Lượt kế Trảm đầu tiên gây thêm 30 sát thương.",
    "trigger": {
     "code": "cuoi_luot",
     "label": "cuối lượt",
     "confidence": 0.96,
     "evidence": "Cuối lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân (suy mặc định, text không nêu mục tiêu)",
     "confidence": 0.55,
     "evidence": ""
    }
   }
  ]
 },
 {
  "poolIndex": 76,
  "code": "CĐ#1",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Hữu Cảnh",
  "heroId": 124,
  "stats": {
   "hp": 460,
   "vo": 88,
   "tri": 38,
   "chinh": 58,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Mở Gia Định",
    "text": "Đầu trận, đặt hiệu ứng Đất Mới lên địch gần nhất. Người có Đất Mới được +1 khoảng cách thủ và giới hạn trữ bài +1.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "dich_gan_nhat",
     "label": "địch gần nhất",
     "confidence": 0.93,
     "evidence": "địch gần nhất"
    }
   },
   {
    "name": "Lập Phủ",
    "text": "Cuối lượt, nếu người có Đất Mới còn sống, binh lính của Nguyễn Hữu Cảnh tấn công thêm một địch trong tầm. Mỗi vòng chỉ kích hoạt một lần.",
    "trigger": {
     "code": "cuoi_luot",
     "label": "cuối lượt",
     "confidence": 0.96,
     "evidence": "Cuối lượt"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.87,
     "evidence": "người có Đất Mới"
    }
   }
  ]
 },
 {
  "poolIndex": 77,
  "code": "CĐ#2",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Lê Quý Đôn",
  "heroId": 125,
  "stats": {
   "hp": 476,
   "vo": 35,
   "tri": 98,
   "chinh": 85,
   "thong": 25
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Loại Ngữ",
    "text": "Khi một người dùng Cẩm Nang, Lê Quý Đôn có thể bỏ 1 lá để xem 2 lá đầu chồng bài và xếp lại thứ tự. Kiến thức gom đủ loại giúp ông biết trước điều sắp tới.",
    "trigger": {
     "code": "khi_dung_cam_nang",
     "label": "khi dùng / bị Cẩm Nang",
     "confidence": 0.92,
     "evidence": "dùng Cẩm Nang"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Kiến Văn",
    "text": "Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người và xem bài trên tay họ. Nếu họ có Cẩm Nang, Lê Quý Đôn rút 1 lá.",
    "trigger": {
     "code": "khi_lat_phan_xet",
     "label": "khi lật phán xét",
     "confidence": 0.95,
     "evidence": "lá phán xét của một người chơi được lật"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 78,
  "code": "CĐ#3",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Đoàn Thị Điểm",
  "heroId": 126,
  "stats": {
   "hp": 446,
   "vo": 58,
   "tri": 72,
   "chinh": 68,
   "thong": 30
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Chinh Phụ Ngâm",
    "text": "Đầu lượt, chọn người ít máu nhất, người đó bỏ 1 lá rồi rút 2 lá. Lời ngâm tiễn chồng ra trận khiến người nghe đổi bài lấy cơ hội mới.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "nguoi_it_mau_nhat",
     "label": "người ít máu nhất",
     "confidence": 0.93,
     "evidence": "người ít máu nhất"
    }
   },
   {
    "name": "Hồng Hà",
    "text": "Khi Đoàn Thị Điểm bị Trảm, kẻ Trảm phải bỏ 1 lá nếu muốn gây đủ sát thương. Không bỏ thì sát thương giảm 30.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "ke_gay_sat_thuong",
     "label": "kẻ gây sát thương / kẻ Trảm",
     "confidence": 0.92,
     "evidence": "kẻ Trảm"
    }
   }
  ]
 },
 {
  "poolIndex": 79,
  "code": "CĐ#4",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Nhạc",
  "heroId": 127,
  "stats": {
   "hp": 460,
   "vo": 67,
   "tri": 89,
   "chinh": 78,
   "thong": 92
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Ấp Tây Sơn",
    "text": "Đầu trận, Nguyễn Nhạc nhận thêm 20 binh lính. Binh lính cuối lượt của ông gây thêm 10 sát thương.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Thái Đức Đế",
    "text": "Khi người nhiều bài trên tay nhất sắp mất máu, Nguyễn Nhạc có thể bỏ 1 lá để giảm 40 sát thương đó. Mỗi vòng một lần.",
    "trigger": {
     "code": "khi_nhan_sat_thuong",
     "label": "khi nhận sát thương",
     "confidence": 0.92,
     "evidence": "sắp mất máu"
    },
    "target": {
     "code": "nguoi_nhieu_bai_nhat",
     "label": "người nhiều bài nhất",
     "confidence": 0.96,
     "evidence": "người nhiều bài trên tay nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 80,
  "code": "CĐ#5",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Huệ",
  "heroId": 128,
  "stats": {
   "hp": 440,
   "vo": 94,
   "tri": 90,
   "chinh": 78,
   "thong": 97
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Đống Đa",
    "text": "Trảm của Nguyễn Huệ gây thêm sát thương bằng một phần tư Võ Lực của ông, làm tròn xuống. Nếu Trảm hạ gục địch, ông được Trảm thêm một lần trong lượt.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Hành Quân Chớp",
    "text": "Đầu lượt, Nguyễn Huệ rút thêm 1 lá và Trảm bỏ qua 1 khoảng cách trong lượt này. Hành quân thần tốc khiến địch không kịp trở tay.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Nguyễn Huệ"
    }
   }
  ]
 },
 {
  "poolIndex": 81,
  "code": "CĐ#6",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Lữ",
  "heroId": 129,
  "stats": {
   "hp": 430,
   "vo": 77,
   "tri": 65,
   "chinh": 86,
   "thong": 74
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Đông Định Vương",
    "text": "Khi Nguyễn Lữ dùng Trảm trúng địch, ông nhận 10 binh lính. Binh lính tối đa không vượt quá Thống Soái cộng 30.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Giữ Gia Định",
    "text": "Khi địch Trảm Nguyễn Lữ, khoảng cách từ địch tới ông +1 trong lượt đó. Nếu địch vẫn Trảm trúng, ông bỏ 1 lá để giảm 30 sát thương.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "địch Trảm"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 82,
  "code": "CĐ#7",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Bùi Thị Xuân",
  "heroId": 130,
  "stats": {
   "hp": 460,
   "vo": 92,
   "tri": 56,
   "chinh": 46,
   "thong": 82
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Tượng Chiến",
    "text": "Trảm của Bùi Thị Xuân bỏ qua 1 khoảng cách. Địch bị Trảm trúng phải bỏ 1 trang bị hoặc 1 lá trên tay.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Bùi Thị Xuân"
    }
   },
   {
    "name": "Voi Chiến",
    "text": "Cuối lượt, voi chiến húc một địch trong tầm gây 40 sát thương. Địch đó lượt sau không thể dùng Trảm nhắm Bùi Thị Xuân.",
    "trigger": {
     "code": "cuoi_luot",
     "label": "cuối lượt",
     "confidence": 0.96,
     "evidence": "Cuối lượt"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "một địch"
    }
   }
  ]
 },
 {
  "poolIndex": 83,
  "code": "CĐ#8",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Trần Quang Diệu",
  "heroId": 131,
  "stats": {
   "hp": 460,
   "vo": 97,
   "tri": 59,
   "chinh": 50,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Hổ Tướng",
    "text": "Trảm đầu tiên mỗi lượt của Trần Quang Diệu không thể bị Đỡ bằng lá Đỡ thường. Mục tiêu vẫn có thể bỏ 2 lá để Đỡ.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm đầu tiên"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Trần Quang Diệu"
    }
   },
   {
    "name": "Giữ Quy Nhơn",
    "text": "Khi Trần Quang Diệu còn dưới nửa máu, ông giảm 30 sát thương mỗi lần bị Trảm, tối đa 2 lần mỗi vòng. Binh lính của ông cuối lượt tấn công địch ít máu nhất.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.89,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "nguoi_it_mau_nhat",
     "label": "người ít máu nhất",
     "confidence": 0.96,
     "evidence": "địch ít máu nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 84,
  "code": "CĐ#9",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Ngô Văn Sở",
  "heroId": 132,
  "stats": {
   "hp": 460,
   "vo": 76,
   "tri": 62,
   "chinh": 54,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Giữ Thăng Long",
    "text": "Đầu trận, kích hoạt hiệu ứng Thành lên Ngô Văn Sở. Khi còn hiệu ứng Thành, ông giảm 20 sát thương mỗi lần bị đánh.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Lui Binh",
    "text": "Khi Ngô Văn Sở sắp nhận sát thương chí tử, bỏ hiệu ứng Thành để hồi 80 máu và rút 2 lá. Mỗi trận một lần, lui để bảo toàn quân chờ thời.",
    "trigger": {
     "code": "hap_hoi",
     "label": "hấp hối / sắp chết",
     "confidence": 0.95,
     "evidence": "sắp nhận sát thương chí tử"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.8,
     "evidence": "Ngô Văn Sở"
    }
   }
  ]
 },
 {
  "poolIndex": 85,
  "code": "CĐ#10",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Ánh",
  "heroId": 133,
  "stats": {
   "hp": 476,
   "vo": 78,
   "tri": 82,
   "chinh": 80,
   "thong": 90
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Gia Long Đế",
    "text": "Đầu lượt, người có trang bị vũ khí, mỗi người rút 1 lá rồi bỏ 1 lá. Nguyễn Ánh nhận 10 binh lính cho mỗi người đã chọn.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.91,
     "evidence": "mỗi người"
    }
   },
   {
    "name": "Thống Nhất",
    "text": "Khi một địch bị hạ gục, Nguyễn Ánh hồi 50 máu và nhận 15 binh lính. Sơn hà về một mối, quân lực càng đánh càng mạnh.",
    "trigger": {
     "code": "khi_bi_ha_guc",
     "label": "khi bị hạ gục",
     "confidence": 0.93,
     "evidence": "bị hạ gục"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "một địch"
    }
   }
  ]
 },
 {
  "poolIndex": 86,
  "code": "CĐ#11",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Du",
  "heroId": 134,
  "stats": {
   "hp": 468,
   "vo": 30,
   "tri": 95,
   "chinh": 70,
   "thong": 15
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Truyện Kiều",
    "text": "Đầu lượt, xem 3 lá đầu chồng bài, lấy 1 lá, bỏ 2 lá còn lại xuống đáy chồng. Số phận Kiều mười lăm năm lưu lạc gói trong ba lá bài.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân (suy mặc định, text không nêu mục tiêu)",
     "confidence": 0.55,
     "evidence": ""
    }
   },
   {
    "name": "Đoạn Trường",
    "text": "Khi người vừa gây sát thương gần nhất sắp mất máu chí tử, Nguyễn Du bỏ 2 lá để người đó hồi 60 máu. Mỗi vòng một lần.",
    "trigger": {
     "code": "khi_gay_sat_thuong",
     "label": "khi gây sát thương",
     "confidence": 0.86,
     "evidence": "Khi người vừa gây sát thương"
    },
    "target": {
     "code": "nguoi_duoc_chon",
     "label": "người được chọn / đánh dấu",
     "confidence": 0.83,
     "evidence": "người vừa gây sát thương gần nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 87,
  "code": "CĐ#12",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Công Trứ",
  "heroId": 135,
  "stats": {
   "hp": 522,
   "vo": 91,
   "tri": 71,
   "chinh": 66,
   "thong": 70
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Kim Sơn",
    "text": "Đầu lượt, đặt hiệu ứng Ruộng Mới lên mọi người cùng màu lá phán xét gần nhất, tối đa 3 hiệu ứng trên bàn. Cuối lượt, mỗi hiệu ứng Ruộng Mới cho chủ hiệu ứng rút 1 lá rồi bỏ hiệu ứng.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.91,
     "evidence": "mọi người"
    }
   },
   {
    "name": "Ngất Ngưởng",
    "text": "Khi Nguyễn Công Trứ bị bỏ bài hoặc mất trang bị, ông rút 1 lá. Đời ngất ngưởng, mất mát chỉ làm ông thêm thong dong.",
    "trigger": {
     "code": "khi_mat_trang_bi",
     "label": "khi mất / bỏ trang bị",
     "confidence": 0.88,
     "evidence": "bị bỏ bài hoặc mất trang bị"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 88,
  "code": "CĐ#13",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Cao Bá Quát",
  "heroId": 136,
  "stats": {
   "hp": 452,
   "vo": 52,
   "tri": 76,
   "chinh": 74,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Mỹ Lương",
    "text": "Pha hành động, bỏ 1 lá để một địch phải bỏ 1 lá trên tay hoặc mất 30 máu. Mỗi lượt một lần, hiệu triệu khởi nghĩa ép địch chọn đường thua.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "một địch"
    }
   },
   {
    "name": "Chữ Thánh",
    "text": "Khi Cao Bá Quát dùng Cẩm Nang, ông có thể chọn thêm một mục tiêu hợp lệ. Lá Cẩm Nang tác dụng lên cả hai mục tiêu.",
    "trigger": {
     "code": "khi_dung_cam_nang",
     "label": "khi dùng / bị Cẩm Nang",
     "confidence": 0.92,
     "evidence": "dùng Cẩm Nang"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   }
  ]
 },
 {
  "poolIndex": 89,
  "code": "CĐ#14",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Trương Định",
  "heroId": 137,
  "stats": {
   "hp": 448,
   "vo": 75,
   "tri": 39,
   "chinh": 74,
   "thong": 82
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Bình Tây",
    "text": "Trảm của Trương Định vào địch có trang bị gây thêm 30 sát thương. Địch bị Trảm trúng phải bỏ 1 trang bị.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "vào địch"
    }
   },
   {
    "name": "Gò Công",
    "text": "Khi Trương Định còn dưới nửa máu, binh lính của ông cuối lượt tấn công hai địch khác nhau. Đất Gò Công càng nguy càng nhiều người theo.",
    "trigger": {
     "code": "khi_binh_linh_tan_cong",
     "label": "khi binh lính tấn công cuối lượt",
     "confidence": 0.9,
     "evidence": "binh lính của ông cuối lượt"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "hai địch"
    }
   }
  ]
 },
 {
  "poolIndex": 90,
  "code": "CĐ#15",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Trung Trực",
  "heroId": 138,
  "stats": {
   "hp": 420,
   "vo": 80,
   "tri": 42,
   "chinh": 42,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Đốt Tàu",
    "text": "Pha hành động, bỏ 1 lá Đỏ để đốt một địch, gây 60 sát thương và hủy 1 trang bị của họ. Mỗi lượt một lần.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "một địch"
    }
   },
   {
    "name": "Nhật Tảo",
    "text": "Khi Nguyễn Trung Trực Trảm trúng địch, địch đó lượt sau không thể dùng trang bị. Trận Nhật Tảo khiến địch mất khí giới trước khi kịp đánh.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "Trảm trúng"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "địch đó"
    }
   }
  ]
 },
 {
  "poolIndex": 91,
  "code": "CĐ#16",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Tri Phương",
  "heroId": 139,
  "stats": {
   "hp": 506,
   "vo": 85,
   "tri": 45,
   "chinh": 46,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh cuối trận",
   "code": "late"
  },
  "skills": [
   {
    "name": "Giữ Đà Nẵng",
    "text": "Khi địch dùng Trảm nhắm Nguyễn Tri Phương, địch phải bỏ thêm 1 lá mới Trảm được. Không bỏ thì Trảm mất tác dụng.",
    "trigger": {
     "code": "khi_tram_trung",
     "label": "khi Trảm trúng / dùng Trảm",
     "confidence": 0.9,
     "evidence": "dùng Trảm"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "địch phải"
    }
   },
   {
    "name": "Thành Hà Nội",
    "text": "Khi Nguyễn Tri Phương sắp bị hạ gục, ông gây 80 sát thương lên kẻ gây sát thương chí tử. Mỗi trận một lần, thành mất người vẫn giữ khí tiết.",
    "trigger": {
     "code": "hap_hoi",
     "label": "hấp hối / sắp chết",
     "confidence": 0.91,
     "evidence": "sắp bị hạ gục"
    },
    "target": {
     "code": "ke_gay_sat_thuong",
     "label": "kẻ gây sát thương / kẻ Trảm",
     "confidence": 0.92,
     "evidence": "kẻ gây sát thương"
    }
   }
  ]
 },
 {
  "poolIndex": 92,
  "code": "CĐ#17",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Hoàng Diệu",
  "heroId": 140,
  "stats": {
   "hp": 466,
   "vo": 90,
   "tri": 48,
   "chinh": 50,
   "thong": 58
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Tổng Đốc",
    "text": "Đầu lượt, chọn địch xa nhất, người đó giảm 30 sát thương lần đầu bị đánh trong vòng này. Hoàng Diệu nhận 10 binh lính.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "dich_xa_nhat",
     "label": "địch xa nhất",
     "confidence": 0.89,
     "evidence": "địch xa nhất"
    }
   },
   {
    "name": "Tuẫn Thành",
    "text": "Khi Hoàng Diệu bị hạ gục, người ít binh lính nhất, mỗi người hồi 70 máu và rút 2 lá. Ông tuẫn tiết theo thành, để lại khí phách cho người còn sống.",
    "trigger": {
     "code": "khi_bi_ha_guc",
     "label": "khi bị hạ gục",
     "confidence": 0.93,
     "evidence": "bị hạ gục"
    },
    "target": {
     "code": "nguoi_it_binh_nhat",
     "label": "người ít binh lính nhất",
     "confidence": 0.93,
     "evidence": "người ít binh lính nhất"
    }
   }
  ]
 },
 {
  "poolIndex": 93,
  "code": "CĐ#18",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Đình Chiểu",
  "heroId": 141,
  "stats": {
   "hp": 492,
   "vo": 28,
   "tri": 92,
   "chinh": 78,
   "thong": 15
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Lục Vân Tiên",
    "text": "Đầu lượt, chọn người nhiều binh lính nhất, người đó Trảm gây thêm 30 sát thương trong lượt của họ. Chữ nghĩa cứu người như Vân Tiên cứu nạn.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "nguoi_nhieu_binh_nhat",
     "label": "người nhiều binh lính nhất",
     "confidence": 0.93,
     "evidence": "người nhiều binh lính nhất"
    }
   },
   {
    "name": "Văn Tế",
    "text": "Khi một người bị hạ gục, Nguyễn Đình Chiểu rút 3 lá và gây 50 sát thương lên kẻ hạ gục. Bài văn tế nghĩa sĩ khiến địch phải trả giá.",
    "trigger": {
     "code": "khi_bi_ha_guc",
     "label": "khi bị hạ gục",
     "confidence": 0.93,
     "evidence": "bị hạ gục"
    },
    "target": {
     "code": "ke_gay_sat_thuong",
     "label": "kẻ gây sát thương / kẻ Trảm",
     "confidence": 0.85,
     "evidence": "kẻ hạ gục"
    }
   }
  ]
 },
 {
  "poolIndex": 94,
  "code": "CĐ#19",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Đinh Công Tráng",
  "heroId": 142,
  "stats": {
   "hp": 446,
   "vo": 74,
   "tri": 54,
   "chinh": 58,
   "thong": 70
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Ba Đình",
    "text": "Đầu trận, kích hoạt hiệu ứng Đồn lên Đinh Công Tráng, tối đa 3 hiệu ứng. Mỗi hiệu ứng Đồn giảm 15 sát thương ông nhận, mất 1 hiệu ứng sau mỗi lần giảm.",
    "trigger": {
     "code": "dau_tran",
     "label": "đầu trận",
     "confidence": 0.98,
     "evidence": "Đầu trận"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   },
   {
    "name": "Lũy Tre",
    "text": "Khi địch Trảm Đinh Công Tráng mà ông còn hiệu ứng Đồn, địch mất 30 máu. Lũy tre Ba Đình càng đánh càng đau tay địch.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "địch Trảm"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 95,
  "code": "CĐ#20",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Phạm Bành",
  "heroId": 143,
  "stats": {
   "hp": 480,
   "vo": 59,
   "tri": 97,
   "chinh": 68,
   "thong": 18
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Văn Thân",
    "text": "Đầu lượt, chọn tối đa 2 người, mỗi người rút 1 lá. Phạm Bành bỏ 1 lá cho mỗi người đã chọn.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "moi_nguoi",
     "label": "mọi người",
     "confidence": 0.91,
     "evidence": "mỗi người"
    }
   },
   {
    "name": "Cần Vương",
    "text": "Khi một người bị Trảm, Phạm Bành có thể bỏ 1 lá để người đó rút 1 lá Đỡ từ chồng bài nếu có. Hịch cần vương gọi người ứng cứu đúng lúc.",
    "trigger": {
     "code": "khi_bi_tram",
     "label": "khi bị Trảm",
     "confidence": 0.94,
     "evidence": "bị Trảm"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   }
  ]
 },
 {
  "poolIndex": 96,
  "code": "CĐ#21",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Trịnh Tráng",
  "heroId": 144,
  "stats": {
   "hp": 470,
   "vo": 84,
   "tri": 60,
   "chinh": 66,
   "thong": 82
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Phân Tranh",
    "text": "Đầu lượt, chọn một địch, địch đó lượt này Trảm gây giảm 30 sát thương. Trịnh Tráng nhận 10 binh lính.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "chọn một địch"
    }
   },
   {
    "name": "Thanh Đô",
    "text": "Khi binh lính của Trịnh Tráng tấn công cuối lượt, chọn thêm một địch khác chịu một nửa sát thương đó. Quân chúa Trịnh đánh một nơi, uy lan hai nơi.",
    "trigger": {
     "code": "khi_binh_linh_tan_cong",
     "label": "khi binh lính tấn công cuối lượt",
     "confidence": 0.9,
     "evidence": "binh lính của Trịnh Tráng tấn công cuối lượt"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "một địch"
    }
   }
  ]
 },
 {
  "poolIndex": 97,
  "code": "CĐ#22",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Trịnh Sâm",
  "heroId": 145,
  "stats": {
   "hp": 446,
   "vo": 89,
   "tri": 63,
   "chinh": 70,
   "thong": 88
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Phá Phú Xuân",
    "text": "Trảm của Trịnh Sâm vào địch còn đầy máu gây thêm 40 sát thương. Địch bị Trảm trúng bỏ 1 trang bị.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "vào địch"
    }
   },
   {
    "name": "Tĩnh Đô",
    "text": "Đầu lượt, nếu Trịnh Sâm có nhiều binh lính nhất bàn, ông rút 2 lá. Thế chúa mạnh, triều thần tự tìm đến.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 98,
  "code": "CĐ#23",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Hoàng Ngũ Phúc",
  "heroId": 146,
  "stats": {
   "hp": 490,
   "vo": 94,
   "tri": 66,
   "chinh": 74,
   "thong": 52
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh giữa trận",
   "code": "mid"
  },
  "skills": [
   {
    "name": "Vào Phú Xuân",
    "text": "Trảm của Hoàng Ngũ Phúc bỏ qua khoảng cách. Nếu mục tiêu có trang bị phòng thủ, trang bị đó mất tác dụng với Trảm này.",
    "trigger": {
     "code": "passive",
     "label": "passive / thường trực có điều kiện",
     "confidence": 0.74,
     "evidence": "Trảm của"
    },
    "target": {
     "code": "muc_tieu",
     "label": "mục tiêu (của Trảm/skill)",
     "confidence": 0.88,
     "evidence": "mục tiêu"
    }
   },
   {
    "name": "Đàng Ngoài",
    "text": "Khi Hoàng Ngũ Phúc hạ gục địch, ông nhận 20 binh lính và hồi 40 máu. Danh tướng Đàng Ngoài càng thắng càng vững quân.",
    "trigger": {
     "code": "khi_ha_guc",
     "label": "khi hạ gục địch",
     "confidence": 0.9,
     "evidence": "hạ gục địch"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "ông"
    }
   }
  ]
 },
 {
  "poolIndex": 99,
  "code": "CĐ#24",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Nguyễn Trường Tộ",
  "heroId": 147,
  "stats": {
   "hp": 446,
   "vo": 51,
   "tri": 83,
   "chinh": 84,
   "thong": 42
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Điều Trần",
    "text": "Đầu lượt, xem bài trên tay một người, rồi đổi 1 lá của mình với 1 lá của họ nếu muốn. Điều trần đúng bệnh, đổi cái cũ lấy cái mới.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "một người"
    }
   },
   {
    "name": "Canh Tân",
    "text": "Pha hành động, bỏ 1 trang bị của mình để rút 2 lá và hồi 40 máu. Mỗi lượt một lần, bỏ khí giới cũ học điều mới.",
    "trigger": {
     "code": "giai_doan_ra_bai",
     "label": "giai đoạn ra bài",
     "confidence": 0.97,
     "evidence": "Pha hành động"
    },
    "target": {
     "code": "ban_than",
     "label": "bản thân",
     "confidence": 0.82,
     "evidence": "mình"
    }
   }
  ]
 },
 {
  "poolIndex": 100,
  "code": "CĐ#25",
  "faction": {
   "code": "CĐ",
   "name": "Cận Đại"
  },
  "name": "Phan Thanh Giản",
  "heroId": 148,
  "stats": {
   "hp": 502,
   "vo": 56,
   "tri": 86,
   "chinh": 88,
   "thong": 48
  },
  "startHpPercent": 100,
  "tempo": {
   "label": "Mạnh đầu trận",
   "code": "early"
  },
  "skills": [
   {
    "name": "Kinh Lược",
    "text": "Đầu lượt, chọn một địch, địch đó phải đưa Phan Thanh Giản 1 lá trên tay hoặc mất 30 máu. Mỗi vòng một lần.",
    "trigger": {
     "code": "dau_luot",
     "label": "đầu lượt",
     "confidence": 0.96,
     "evidence": "Đầu lượt"
    },
    "target": {
     "code": "dich",
     "label": "địch",
     "confidence": 0.9,
     "evidence": "chọn một địch"
    }
   },
   {
    "name": "Vĩnh Long",
    "text": "Khi Phan Thanh Giản bị hạ gục, chọn một người nhận toàn bộ bài trên tay và trang bị của ông. Mất thành Vĩnh Long, ông để lại mọi thứ cho người sau.",
    "trigger": {
     "code": "khi_bi_ha_guc",
     "label": "khi bị hạ gục",
     "confidence": 0.93,
     "evidence": "bị hạ gục"
    },
    "target": {
     "code": "mot_nguoi_choi",
     "label": "một người chơi (không rõ phe)",
     "confidence": 0.86,
     "evidence": "chọn một người"
    }
   }
  ]
 }
]);
export const SKILL100_BY_POOL = new Map(SKILL100_HEROES.map(h=>[h.poolIndex,h]));
export const SKILL100_BY_HERO_ID = new Map(SKILL100_HEROES.map(h=>[h.heroId,h]));
