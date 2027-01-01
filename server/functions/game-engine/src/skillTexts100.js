// Generated verbatim from D:\MUSE\05-DU-AN\dai-viet-chien\100-tuong-va-chi-so-dai-viet-chien.md (bản cân bằng Đường 1 v11 ngày 2027-01-02).
// Text-only metadata: runtime skill logic stays deferred until Bệ hạ orders implementation.

export const SKILL_TEXTS_100_BY_NAME = Object.freeze({
  "LAC LONG QUAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Bách Việt",
        "desc": "Giai đoạn ra bài, mỗi 2 vòng 1 lần, bỏ 1 lá: mọi người cùng đội trong khoảng cách 2 làm con cháu Bách Việt tới đầu lượt sau, được +10 Thống tạm thời. Binh lính của họ đánh kẻ vừa gây sát thương cho Lạc Long Quân thì gây thêm 74 sát thương. Lạc Long Quân miễn sát thương Thủy.",
        "origin": "Tổ tiên Bách Việt, diệt yêu quái cứu dân."
      },
      {
        "slot": 2,
        "name": "Diệt Yêu",
        "desc": "1 lần/vòng, khi 1 người gây sát thương cho người Bách Việt, Lạc Long Quân có thể bỏ 1 lá để Trảm người đó, không tính khoảng cách, gây thêm 69 sát thương.",
        "origin": "Tổ tiên Bách Việt, diệt yêu quái cứu dân."
      }
    ],
    "trait": "",
    "origin": "Tổ tiên Bách Việt, diệt yêu quái cứu dân."
  },
  "AU CO": {
    "skills": [
      {
        "slot": 1,
        "name": "Trăm Trứng",
        "desc": "Đầu trận, Âu Cơ nhận 100 Trứng. Khi Âu Cơ hoặc người ít máu nhất cùng đội sắp nhận sát thương chí tử, tiêu số Trứng bằng sát thương để chặn toàn bộ. Cuối mỗi vòng, 25 Trứng nở và rời đi, tích thành Trứng Nở; Trứng tiêu để chặn sát thương không tính vào Trứng Nở. Hết Trứng, Âu Cơ Giác Tỉnh: máu tối đa giảm 100, máu hiện tại vượt mức mới thì hạ xuống bằng mức đó, nhận Mẫu Nghi tới hết trận: đầu lượt hồi máu bằng số Trứng Nở, tối đa 63; binh lính cuối lượt gây thêm sát thương bằng 50% số Trứng Nở, làm tròn xuống.",
        "origin": "Sinh 100 trứng, đưa con lên núi."
      },
      {
        "slot": 2,
        "name": "Lên Núi",
        "desc": "Khi Giác Tỉnh, chọn 1 người lên núi cùng Âu Cơ trong 3 vòng. Khoảng cách từ người khác tới người đó +1, giới hạn trữ bài của người đó +1.",
        "origin": "Sinh 100 trứng, đưa con lên núi."
      }
    ],
    "trait": "",
    "origin": "Sinh 100 trứng, đưa con lên núi."
  },
  "HUNG VUONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Văn Lang",
        "desc": "Giai đoạn ra bài, mỗi 2 vòng 1 lần, người ít máu nhất làm dân Văn Lang tới đầu lượt sau. Dân Văn Lang dùng Cẩm Nang, Hùng Vương có thể bỏ 1 lá để lá đó thêm 1 mục tiêu hợp lệ.",
        "origin": "Vua nước Văn Lang, trống đồng là biểu tượng quyền uy."
      },
      {
        "slot": 2,
        "name": "Trống Đồng",
        "desc": "1 lần/vòng, khi 1 người dùng Trảm vào dân Văn Lang, Hùng Vương đánh trống đồng, sát thương Trảm đó giảm 19. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Vua nước Văn Lang, trống đồng là biểu tượng quyền uy."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Vua nước Văn Lang, trống đồng là biểu tượng quyền uy."
  },
  "SON TINH": {
    "skills": [
      {
        "slot": 1,
        "name": "Dâng Núi",
        "desc": "1 lần/vòng, khi Sơn Tinh hoặc 1 người tự chọn sắp nhận sát thương, Sơn Tinh có thể bỏ 1 lá để dựng núi chắn đòn, sát thương giảm 57.",
        "origin": "Sơn thần Tản Viên, dâng núi chống lũ."
      },
      {
        "slot": 2,
        "name": "Tản Viên",
        "desc": "Sơn Tinh miễn sát thương Hỏa. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Sơn thần Tản Viên, dâng núi chống lũ."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Sơn thần Tản Viên, dâng núi chống lũ."
  },
  "THUY TINH": {
    "skills": [
      {
        "slot": 1,
        "name": "Dâng Lũ",
        "desc": "Cuối lượt, 1 lần/vòng, có thể bỏ 1 lá để dâng lũ vào 1 người tự chọn trong khoảng cách 2. Người đó nhận 23 sát thương Thủy thường.",
        "origin": "Thần nước dâng lũ tranh hôn với Sơn Tinh."
      },
      {
        "slot": 2,
        "name": "Tranh Hôn",
        "desc": "1 lần/vòng, khi 1 người khác hồi máu, Thủy Tinh có thể bỏ 1 lá để tranh phần lễ vật. Người hồi máu bỏ 1 lá trên tay, Thủy Tinh hồi 20 máu. Thủy Tinh miễn sát thương Thủy, gồm phạt Thủy của Giáp Đồng Sơn Ngự Chúng và Cẩm Nang Thủy. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Thần nước dâng lũ tranh hôn với Sơn Tinh."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Thần nước dâng lũ tranh hôn với Sơn Tinh."
  },
  "THANH GIONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Ngựa Sắt",
        "desc": "Lá Đen dùng như Trảm Hỏa. Trảm Hỏa trúng gây thêm 303 sát thương, hồi 243 máu, rút 1 lá (tối đa 3 lần/vòng) và tích 1 dấu Phù Đổng; đủ 9 dấu, Giác Tỉnh: chọn tối đa 2 đồng minh rút 5 lá, hồi 300 máu, gây 260 sát thương Hỏa thường lên mỗi địch, rồi Thánh Gióng rời bàn, bị loại khỏi trận, đội còn lại chơi tiếp.",
        "origin": "Gióng cưỡi ngựa sắt, nhổ tre đánh giặc rồi bay về trời."
      },
      {
        "slot": 2,
        "name": "Tre Ngà",
        "desc": "Hết Trảm, bỏ 1 lá bất kỳ dùng như Trảm thường, 1 lần/lượt. Đặc tính: bài khởi đầu +4; giới hạn trữ bài +2.",
        "origin": "Gióng cưỡi ngựa sắt, nhổ tre đánh giặc rồi bay về trời."
      }
    ],
    "trait": "bài khởi đầu +4; giới hạn trữ bài +2.",
    "origin": "Gióng cưỡi ngựa sắt, nhổ tre đánh giặc rồi bay về trời."
  },
  "CHU DONG TU": {
    "skills": [
      {
        "slot": 1,
        "name": "Tiên Dung",
        "desc": "Bỏ 2 lá cùng màu, hồi 267 máu cho 1 người tự chọn, 1 lần/lượt.",
        "origin": "Kết duyên Tiên Dung; gậy nón hóa thành quách."
      },
      {
        "slot": 2,
        "name": "Gậy Nón",
        "desc": "Bị Trảm, bỏ 1 lá khác màu lá Trảm, giảm 287 sát thương, 2 lần/vòng. Đặc tính: bài khởi đầu +4; giới hạn trữ bài +4.",
        "origin": "Kết duyên Tiên Dung; gậy nón hóa thành quách."
      }
    ],
    "trait": "bài khởi đầu +4; giới hạn trữ bài +4.",
    "origin": "Kết duyên Tiên Dung; gậy nón hóa thành quách."
  },
  "MAI AN TIEM": {
    "skills": [
      {
        "slot": 1,
        "name": "Dưa Hấu",
        "desc": "Đầu lượt đặt 1 dấu Dưa. Chọn 1 người ăn dưa hồi 65 máu, bỏ 1 dấu.",
        "origin": "Bị đày đảo hoang, trồng dưa hấu dâng vua."
      },
      {
        "slot": 2,
        "name": "Đảo Hoang",
        "desc": "Đủ 4 dấu Dưa, đổi 3 dấu lấy 4 lá. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Bị đày đảo hoang, trồng dưa hấu dâng vua."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Bị đày đảo hoang, trồng dưa hấu dâng vua."
  },
  "THACH SANH": {
    "skills": [
      {
        "slot": 1,
        "name": "Chằn Tinh",
        "desc": "Trảm vào người nhiều máu hơn gây thêm 135 sát thương và rút 1 lá (1 lần/vòng); hạ gục hồi 119 máu.",
        "origin": "Đánh Chằn Tinh; đàn thần khiến quân đối phương buông vũ khí."
      },
      {
        "slot": 2,
        "name": "Đàn Thần",
        "desc": "Khi Cẩm Nang có mục tiêu được dùng, bỏ 1 lá Cam để Thạch Sanh chọn 1 trong 2: đổi mục tiêu sang 1 người hợp lệ khác, hoặc buộc người dùng bỏ 1 trang bị và Cẩm Nang mất tác dụng, 1 lần/vòng. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Đánh Chằn Tinh; đàn thần khiến quân đối phương buông vũ khí."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Đánh Chằn Tinh; đàn thần khiến quân đối phương buông vũ khí."
  },
  "AN DUONG VUONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Cổ Loa",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, chọn 1 người có trang bị vũ khí vào thành Cổ Loa tới đầu lượt sau. Người trong thành giảm 36 sát thương nhận vào, Trảm của họ không bỏ qua khoảng cách.",
        "origin": "Xây thành Cổ Loa, có nỏ thần giữ nước."
      },
      {
        "slot": 2,
        "name": "Nỏ Thần",
        "desc": "1 lần/lượt, An Dương Vương có thể bỏ 1 lá để bắn nỏ thần vào 1 người tự chọn trong khoảng cách 3. Người đó nhận 64 sát thương thường, nếu bỏ 1 trang bị thì chỉ nhận 34. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Xây thành Cổ Loa, có nỏ thần giữ nước."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Xây thành Cổ Loa, có nỏ thần giữ nước."
  },
  "CAO LO": {
    "skills": [
      {
        "slot": 1,
        "name": "Liên Châu",
        "desc": "Trảm chọn thêm 1 mục tiêu trong tầm, mục tiêu thêm nhận 89% sát thương, làm tròn xuống, 1 lần/lượt.",
        "origin": "Chế nỏ liên châu cho An Dương Vương."
      },
      {
        "slot": 2,
        "name": "Lẫy Nỏ",
        "desc": "Dùng trang bị vũ khí, rút 1 lá, 1 lần/vòng. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Chế nỏ liên châu cho An Dương Vương."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Chế nỏ liên châu cho An Dương Vương."
  },
  "MY CHAU": {
    "skills": [
      {
        "slot": 1,
        "name": "Lông Ngỗng",
        "desc": "Khi Mỵ Châu bị Trảm trúng, chọn 1 người rút 1 lá, kẻ Trảm bị đánh dấu Lông Ngỗng tới hết vòng. Người chơi khác Trảm kẻ có dấu Lông Ngỗng thì gây thêm 93 sát thương.",
        "origin": "Rắc lông ngỗng dẫn đường; nỏ thần bị đánh cắp."
      },
      {
        "slot": 2,
        "name": "Mất Nỏ",
        "desc": "Đầu trận, Mỵ Châu giữ 1 hiệu ứng Nỏ. Cô có thể bỏ hiệu ứng Nỏ để 1 người tự chọn trong khoảng cách 3 nhận 313 sát thương thường. Đầu lượt, Mỵ Châu rút 2 lá, bỏ 1 lá. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Rắc lông ngỗng dẫn đường; nỏ thần bị đánh cắp."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Rắc lông ngỗng dẫn đường; nỏ thần bị đánh cắp."
  },
  "TRUNG TRAC": {
    "skills": [
      {
        "slot": 1,
        "name": "Hát Môn",
        "desc": "Khi 1 người tự chọn sắp nhận sát thương chí tử, Trưng Trắc có thể bỏ 2 lá để cùng người đó tuẫn tiết ở Hát Môn. Sát thương chí tử bị hủy, 2 người hồi về 107 máu và bỏ toàn bộ trang bị.",
        "origin": "Khởi nghĩa chống Hán, xưng Trưng Vương."
      },
      {
        "slot": 2,
        "name": "Trưng Vương",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, Trưng Trắc xưng vương, chọn người vừa gây sát thương gần nhất làm quân khởi nghĩa tới đầu lượt sau. Quân khởi nghĩa Trảm trúng thì binh lính cuối lượt của họ gây thêm 35 sát thương. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Khởi nghĩa chống Hán, xưng Trưng Vương."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Khởi nghĩa chống Hán, xưng Trưng Vương."
  },
  "TRUNG NHI": {
    "skills": [
      {
        "slot": 1,
        "name": "Song Trưng",
        "desc": "Đầu trận, nếu không có Trưng Trắc trên bàn, chọn 1 người cùng đội (hoặc 1 nữ tướng khác nếu chơi tự do) kết nghĩa thay thế Trưng Trắc trong kỹ năng này. Khi Trưng Trắc (hoặc người kết nghĩa) còn sống, 1 người rút lá thì người kia rút theo 1 lá (mỗi 3 vòng 1 lần). Khi người đó bị hạ gục, Trảm của Trưng Nhị +30 sát thương tới hết trận.",
        "origin": "Hai chị em khởi nghĩa; giữ đất Cẩm Khê."
      },
      {
        "slot": 2,
        "name": "Cẩm Khê",
        "desc": "Người Trảm bà bỏ thêm 1 lá, không bỏ thì Trảm mất tác dụng, 1 lần/vòng. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +2.",
        "origin": "Hai chị em khởi nghĩa; giữ đất Cẩm Khê."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +2.",
    "origin": "Hai chị em khởi nghĩa; giữ đất Cẩm Khê."
  },
  "THI SACH": {
    "skills": [
      {
        "slot": 1,
        "name": "Chu Diên",
        "desc": "Chọn 1 người trong khoảng cách 2, Trảm vào người đó +96 sát thương tới đầu lượt sau, 1 lần/lượt.",
        "origin": "Chồng Trưng Trắc, bị giết trước khởi nghĩa."
      },
      {
        "slot": 2,
        "name": "Tuẫn Tiết (hạn định)",
        "desc": "Bị hạ gục, chọn 1 người nhận sát thương chuẩn bằng 40% máu tối đa của Thi Sách; chọn tối đa 2 người rút 2 lá. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Chồng Trưng Trắc, bị giết trước khởi nghĩa."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Chồng Trưng Trắc, bị giết trước khởi nghĩa."
  },
  "LE CHAN": {
    "skills": [
      {
        "slot": 1,
        "name": "An Biên",
        "desc": "Giai đoạn ra bài, 1 lần/vòng, Lê Chân chọn mọi người cùng màu với 1 lá trên tay tự chọn đứng đất An Biên tới đầu lượt sau. Họ có khoảng cách tới người khác +1, giới hạn trữ bài +1, Trảm bỏ qua 1 khoảng cách.",
        "origin": "Nữ tướng của Hai Bà Trưng, giữ vùng An Biên ven biển."
      },
      {
        "slot": 2,
        "name": "Sóng Biển",
        "desc": "Khi 1 người dùng Trảm vào Lê Chân, bà có thể bỏ 1 lá để sóng biển đẩy đòn Trảm lệch hướng. Sát thương giảm 159, kẻ Trảm bị đẩy xa thêm 1 khoảng cách tới đầu lượt sau. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +2.",
        "origin": "Nữ tướng của Hai Bà Trưng, giữ vùng An Biên ven biển."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +2.",
    "origin": "Nữ tướng của Hai Bà Trưng, giữ vùng An Biên ven biển."
  },
  "TRIEU THI TRINH": {
    "skills": [
      {
        "slot": 1,
        "name": "Nhụy Kiều",
        "desc": "1 lần/vòng, bất cứ lúc nào, Triệu Thị Trinh mặc áo Nhụy Kiều tới đầu lượt sau. Trảm của bà gây thêm 48 sát thương, người Trảm bà phải bỏ thêm 1 lá.",
        "origin": "Mặc áo nhụy kiều, cưỡi voi khởi nghĩa chống Ngô."
      },
      {
        "slot": 2,
        "name": "Cưỡi Voi",
        "desc": "Triệu Thị Trinh cưỡi voi, Trảm của bà bỏ qua 3 khoảng cách. Trảm trúng thì binh lính cuối lượt của bà gây thêm 29 sát thương. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Mặc áo nhụy kiều, cưỡi voi khởi nghĩa chống Ngô."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Mặc áo nhụy kiều, cưỡi voi khởi nghĩa chống Ngô."
  },
  "LY BI": {
    "skills": [
      {
        "slot": 1,
        "name": "Tô Lịch",
        "desc": "Giai đoạn ra bài, 1 lần/vòng, chọn 1 người giữ thành Tô Lịch tới đầu lượt sau. Người đó giảm 8 sát thương nhận vào.",
        "origin": "Lập nước Vạn Xuân, đóng đô ở Tô Lịch."
      },
      {
        "slot": 2,
        "name": "Vạn Xuân",
        "desc": "Khi 1 người tự chọn dùng Cẩm Nang hoặc Trảm trúng, Lý Bí tích 1 dấu Vạn Xuân, tối đa 3 dấu. Giai đoạn ra bài, 1 lần/lượt, đủ 3 dấu thì bỏ 3 dấu, chọn 1 người hồi 8 máu. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Lập nước Vạn Xuân, đóng đô ở Tô Lịch."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Lập nước Vạn Xuân, đóng đô ở Tô Lịch."
  },
  "TRIEU QUANG PHUC": {
    "skills": [
      {
        "slot": 1,
        "name": "Phục Kích Đầm (khóa)",
        "desc": "Người ở khoảng cách 1 Trảm vào ông bỏ thêm 1 lá, không bỏ thì Trảm mất tác dụng.",
        "origin": "Ẩn đầm Dạ Trạch, nối nghiệp Lý Bí kháng chiến."
      },
      {
        "slot": 2,
        "name": "Nối Nghiệp",
        "desc": "Binh lính của ông đánh người ở khoảng cách 1 thì gây thêm 19 sát thương. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Ẩn đầm Dạ Trạch, nối nghiệp Lý Bí kháng chiến."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Ẩn đầm Dạ Trạch, nối nghiệp Lý Bí kháng chiến."
  },
  "PHUNG HUNG": {
    "skills": [
      {
        "slot": 1,
        "name": "Bố Cái",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, Phùng Hưng chọn người nhiều binh lính nhất làm dân được che chở tới đầu lượt sau. Khi dân được che chở nhận sát thương, Phùng Hưng có thể nhận thay 120 sát thương.",
        "origin": "Được dân tôn là Bố Cái Đại Vương, quê Đường Lâm."
      },
      {
        "slot": 2,
        "name": "Đường Lâm",
        "desc": "1 lần/vòng, khi 1 người dùng Cẩm Nang nhắm Phùng Hưng hoặc dân được che chở, ông có thể bỏ 1 lá để giữ đất Đường Lâm, người bị nhắm rút 3 lá. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Được dân tôn là Bố Cái Đại Vương, quê Đường Lâm."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Được dân tôn là Bố Cái Đại Vương, quê Đường Lâm."
  },
  "MAI THUC LOAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Hắc Đế",
        "desc": "1 lần/vòng, bất cứ lúc nào, Mai Thúc Loan xưng Hắc Đế tới đầu lượt sau. Binh lính cuối lượt của ông gây thêm 45 sát thương, Trảm của ông gây thêm 45 sát thương.",
        "origin": "Xưng Hắc Đế, khởi nghĩa ở Hoan Châu chống Đường."
      },
      {
        "slot": 2,
        "name": "Hoan Châu",
        "desc": "Khi Mai Thúc Loan nhận sát thương, ông có thể bỏ 1 lá để dân Hoan Châu nổi dậy. Kẻ gây sát thương nhận 97 sát thương thường. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Xưng Hắc Đế, khởi nghĩa ở Hoan Châu chống Đường."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Xưng Hắc Đế, khởi nghĩa ở Hoan Châu chống Đường."
  },
  "KHUC THUA DU": {
    "skills": [
      {
        "slot": 1,
        "name": "Tự Chủ",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, Khúc Thừa Dụ tuyên bố tự chủ tới đầu lượt sau. Người dùng Cẩm Nang nhắm ông phải bỏ thêm 1 lá, không bỏ thì lá mất tác dụng.",
        "origin": "Giành quyền tự chủ, làm Tiết độ sứ."
      },
      {
        "slot": 2,
        "name": "Tiết Độ",
        "desc": "1 lần/vòng, Khúc Thừa Dụ ban lệnh tiết độ cho 1 người tự chọn, không cần bỏ lá. Người đó lượt này được dùng thêm 1 Cẩm Nang hoặc rút 1 lá, do họ chọn. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +2.",
        "origin": "Giành quyền tự chủ, làm Tiết độ sứ."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +2.",
    "origin": "Giành quyền tự chủ, làm Tiết độ sứ."
  },
  "KHUC HAO": {
    "skills": [
      {
        "slot": 1,
        "name": "Giảm Thuế",
        "desc": "Đổi 1 lá trên tay mình lấy 1 lá trên tay 1 người tự chọn (nếu hết bài trên tay thì lấy trực tiếp), 1 lần/vòng.",
        "origin": "Giảm thuế, chia lại xã giáp, khoan dân."
      },
      {
        "slot": 2,
        "name": "Chia Xã",
        "desc": "Lá phán xét lật, bỏ 1 lá chỉnh màu và số tự chọn, mỗi 2 vòng 1 lần. Đặc tính: bài khởi đầu +5.",
        "origin": "Giảm thuế, chia lại xã giáp, khoan dân."
      }
    ],
    "trait": "bài khởi đầu +5.",
    "origin": "Giảm thuế, chia lại xã giáp, khoan dân."
  },
  "NGO QUYEN": {
    "skills": [
      {
        "slot": 1,
        "name": "Bạch Đằng",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, Ngô Quyền chọn 1 người vào bãi Bạch Đằng tới đầu lượt sau. Người đó dùng Trảm thì phải bỏ thêm 1 lá; binh lính của Ngô Quyền đánh người trong bãi Bạch Đằng thì gây thêm 22 sát thương. Ngô Quyền miễn hiệu ứng Bãi Cọc Bạch Đằng, Trảm của ông tính thường.",
        "origin": "Đóng cọc trên sông Bạch Đằng phá quân Nam Hán."
      },
      {
        "slot": 2,
        "name": "Cọc Gỗ",
        "desc": "Khi 1 người dùng Trảm vào Ngô Quyền hoặc 1 người ông chọn, ông có thể bỏ 1 lá để cọc gỗ đâm thuyền. Sát thương giảm 58, kẻ Trảm nhận 43 sát thương thường. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Đóng cọc trên sông Bạch Đằng phá quân Nam Hán."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Đóng cọc trên sông Bạch Đằng phá quân Nam Hán."
  },
  "DINH BO LINH": {
    "skills": [
      {
        "slot": 1,
        "name": "Hoa Lư",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, Đinh Bộ Lĩnh chọn 1 người vào Hoa Lư tới đầu lượt sau. Người trong Hoa Lư giảm 20 sát thương nhận vào.",
        "origin": "Đóng đô Hoa Lư, dẹp loạn 12 sứ quân."
      },
      {
        "slot": 2,
        "name": "Dẹp Loạn",
        "desc": "Khi 1 người gây sát thương cho người trong Hoa Lư, Đinh Bộ Lĩnh đặt 1 hiệu ứng Loạn lên người đó, tối đa 2 hiệu ứng, mỗi vòng tối đa 1 hiệu ứng mới. Trảm của ông vào người có hiệu ứng Loạn gây thêm 6 sát thương mỗi hiệu ứng, rồi xóa hiệu ứng. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +3.",
        "origin": "Đóng đô Hoa Lư, dẹp loạn 12 sứ quân."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +3.",
    "origin": "Đóng đô Hoa Lư, dẹp loạn 12 sứ quân."
  },
  "LE HOAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Bạch Đằng Trận",
        "desc": "Miễn hiệu ứng Bãi Cọc Bạch Đằng, Trảm tính thường. Khi bị Trảm, bỏ 1 lá giảm 75 sát thương; lá bỏ là Đen, kẻ Trảm nhận thêm 44 sát thương chuẩn.",
        "origin": "Thắng quân Tống ở Bạch Đằng, phạt Chiêm Thành."
      },
      {
        "slot": 2,
        "name": "Chiêm Thành Phạt",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, bỏ 1 lá Trảm gây 94 sát thương thường lên 1 người bất kỳ; người đó bỏ 1 trang bị thì sát thương còn 46. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Thắng quân Tống ở Bạch Đằng, phạt Chiêm Thành."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Thắng quân Tống ở Bạch Đằng, phạt Chiêm Thành."
  },
  "DUONG VAN NGA": {
    "skills": [
      {
        "slot": 1,
        "name": "Hai Triều Hậu (Âm Dương)",
        "desc": "Đầu lượt chọn mặt Đinh lính +12 người, hoặc mặt Lê rút 1 lá, hồi 53 máu cho người tự chọn; mỗi vòng tự đổi trạng thái còn lại.",
        "origin": "Hoàng hậu hai triều Đinh, Lê; trao áo long bào."
      },
      {
        "slot": 2,
        "name": "Áo Long Bào",
        "desc": "Bỏ 2 lá cứu người sắp chí tử còn 40 máu; người được cứu đưa bà 2 lá nếu có. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Hoàng hậu hai triều Đinh, Lê; trao áo long bào."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Hoàng hậu hai triều Đinh, Lê; trao áo long bào."
  },
  "LY CONG UAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Chiếu Thiên Đô",
        "desc": "Đầu trận, chọn 1 người bất kỳ làm Kinh Đô.",
        "origin": "Ban Chiếu dời đô, lập kinh đô Thăng Long."
      },
      {
        "slot": 2,
        "name": "Rồng Bay Lên",
        "desc": "Mỗi 1 vòng 1 lần (tối đa 1 lần/trận, không chọn cùng 1 người 2 lần liên tiếp), bỏ 2 lá để đổi vị trí chỗ ngồi và thứ tự lượt hiện tại với 1 người khác; sau khi đổi, lính cuối lượt +5 người. Đặc tính: bài khởi đầu +4; giới hạn trữ bài +3.",
        "origin": "Ban Chiếu dời đô, lập kinh đô Thăng Long."
      }
    ],
    "trait": "bài khởi đầu +4; giới hạn trữ bài +3.",
    "origin": "Ban Chiếu dời đô, lập kinh đô Thăng Long."
  },
  "LY PHAT MA": {
    "skills": [
      {
        "slot": 1,
        "name": "Ngự Giá Nam",
        "desc": "Trảm trúng, mục tiêu nhận thêm 2 sát thương chuẩn, 1 lần/vòng.",
        "origin": "Thân chinh Chiêm Thành, ban Hình thư luật."
      },
      {
        "slot": 2,
        "name": "Hình Thư Luật",
        "desc": "Giai đoạn ra bài, mỗi 2 vòng 1 lần, chọn 1 người bất kỳ; người đó lượt này dùng Cẩm Nang phải bỏ thêm 1 lá. Đặc tính: bài khởi đầu +2.",
        "origin": "Thân chinh Chiêm Thành, ban Hình thư luật."
      }
    ],
    "trait": "bài khởi đầu +2.",
    "origin": "Thân chinh Chiêm Thành, ban Hình thư luật."
  },
  "LY NHAT TON": {
    "skills": [
      {
        "slot": 1,
        "name": "Quốc Hiệu Mới",
        "desc": "Đầu trận, mọi người có trang bị vũ khí Chính +6 tới hết trận. Có người rút lá nhờ Chính cao hơn, ông hồi 69 máu.",
        "origin": "Đổi quốc hiệu Đại Việt, thu ba châu dâng triều."
      },
      {
        "slot": 2,
        "name": "Ba Châu Dâng",
        "desc": "Gây sát thương, lấy tối đa 2 trang bị của mục tiêu đưa cho người tự chọn, 2 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Đổi quốc hiệu Đại Việt, thu ba châu dâng triều."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Đổi quốc hiệu Đại Việt, thu ba châu dâng triều."
  },
  "Y LAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Thái Hậu Nhiếp",
        "desc": "Người tự chọn bị Trảm, bỏ 1 lá giảm 161 sát thương, 2 lần/vòng.",
        "origin": "Hai lần nhiếp chính; cày ruộng tịch điền khuyến nông."
      },
      {
        "slot": 2,
        "name": "Ruộng Tịch Cày",
        "desc": "Bỏ giai đoạn rút bài, chọn tối đa 2 người rút 1 lá, lính +45 người, 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Hai lần nhiếp chính; cày ruộng tịch điền khuyến nông."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Hai lần nhiếp chính; cày ruộng tịch điền khuyến nông."
  },
  "LY DAO THANH": {
    "skills": [
      {
        "slot": 1,
        "name": "Phụ Chính Triều",
        "desc": "Đầu lượt 1 người bất kỳ, có thể đưa người đó 1 lá; người nhận Chính +19 trong lượt này.",
        "origin": "Phụ chính triều Lý, can thẳng giữ phép triều."
      },
      {
        "slot": 2,
        "name": "Lời Can Thẳng",
        "desc": "Có người dùng Cẩm Nang, bỏ 1 lá bất kỳ hủy Cẩm Nang đó và rút 1 lá, 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Phụ chính triều Lý, can thẳng giữ phép triều."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Phụ chính triều Lý, can thẳng giữ phép triều."
  },
  "LY THUONG KIET": {
    "skills": [
      {
        "slot": 1,
        "name": "Ung Châu Phá",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, bỏ 1 lá Trảm gây 71 sát thương thường lên 1 người bất kỳ, không xét khoảng cách; người đó bỏ 1 trang bị thì sát thương giảm nửa.",
        "origin": "Đánh Ung Châu, giữ phòng tuyến Như Nguyệt."
      },
      {
        "slot": 2,
        "name": "Như Nguyệt Phòng",
        "desc": "Người trong đội bị Trảm, bỏ 1 lá Đỡ giảm 71 sát thương. Lính cuối lượt chọn kẻ vừa tấn công đội thì lính +12 sát thương. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Đánh Ung Châu, giữ phòng tuyến Như Nguyệt."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Đánh Ung Châu, giữ phòng tuyến Như Nguyệt."
  },
  "TO HIEN THANH": {
    "skills": [
      {
        "slot": 1,
        "name": "Thanh Liêm Giữ",
        "desc": "Đầu lượt hồi 79 máu (1 lần/vòng). Không nhận bài người khác đưa trong lượt người khác, 2 lần/vòng; mỗi lần từ chối hồi 119 máu, rút 2 lá.",
        "origin": "Thanh liêm, giữ di chiếu không đổi vua vì hối lộ."
      },
      {
        "slot": 2,
        "name": "Di Chiếu Vua",
        "desc": "1 người sắp chết, bỏ 2 lá hồi 371 máu cho người đó, 1 lần/trận. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +4.",
        "origin": "Thanh liêm, giữ di chiếu không đổi vua vì hối lộ."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +4.",
    "origin": "Thanh liêm, giữ di chiếu không đổi vua vì hối lộ."
  },
  "LE THANH TONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Hồng Đức Luật",
        "desc": "Giai đoạn ra bài, 1 lần/vòng, chọn 1 người bất kỳ; người đó lượt này dùng quá 2 lá thì lá thứ 3 bị hủy, nhận 13 sát thương chuẩn.",
        "origin": "Ban luật Hồng Đức, lập Tao Đàn thi văn."
      },
      {
        "slot": 2,
        "name": "Tao Đàn Thi",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, bỏ 1 lá xem 2 lá đầu chồng bài, lấy 1 lá, đặt lá còn lại xuống đáy; lá lấy là Cẩm Nang thì hồi 12 máu. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Ban luật Hồng Đức, lập Tao Đàn thi văn."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Ban luật Hồng Đức, lập Tao Đàn thi văn."
  },
  "LE HIEN TONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Giữ Nghiệp Hồng",
        "desc": "Có người mất trang bị, rút 1 lá (2 lần/vòng). Đầu lượt, chọn 1 người bất kỳ hồi 38 máu.",
        "origin": "Giữ nghiệp Hồng Đức, trị vì niên hiệu Cảnh Thống."
      },
      {
        "slot": 2,
        "name": "Cảnh Thống Trị",
        "desc": "Còn trên nửa máu, lính cuối lượt +3 người; dưới nửa máu, Trí +9. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Giữ nghiệp Hồng Đức, trị vì niên hiệu Cảnh Thống."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Giữ nghiệp Hồng Đức, trị vì niên hiệu Cảnh Thống."
  },
  "NGO SI LIEN": {
    "skills": [
      {
        "slot": 1,
        "name": "Toàn Thư Sử",
        "desc": "Đầu lượt xem 5 lá đầu chồng bài, được giữ lại 1 lá (mỗi 2 vòng 1 lần), sắp xếp lại phần còn lại; bỏ 1 lá xem thêm 2 lá, sắp xếp lại.",
        "origin": "Soạn Đại Việt Sử Ký Toàn Thư, chép sử thẳng."
      },
      {
        "slot": 2,
        "name": "Chép Sử Thẳng",
        "desc": "Người gây sát thương chí tử bị Chính −54 tới hết trận; chọn tối đa 2 người rút 5 lá. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Soạn Đại Việt Sử Ký Toàn Thư, chép sử thẳng."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Soạn Đại Việt Sử Ký Toàn Thư, chép sử thẳng."
  },
  "LUONG THE VINH": {
    "skills": [
      {
        "slot": 1,
        "name": "Trạng Lường Tính",
        "desc": "Giai đoạn rút bài đầu lượt, rút thêm 1 lá rồi bỏ 1 lá; trong các lá vừa rút có 2 lá cùng màu thì hồi 53 máu.",
        "origin": "Trạng Lường giỏi toán, định lễ nhạc triều đình."
      },
      {
        "slot": 2,
        "name": "Lễ Nhạc Triều",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, chọn 1 người bất kỳ; người đó lượt này Trảm +121 sát thương. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Trạng Lường giỏi toán, định lễ nhạc triều đình."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Trạng Lường giỏi toán, định lễ nhạc triều đình."
  },
  "MAC DANG DUNG": {
    "skills": [
      {
        "slot": 1,
        "name": "Đồ Sơn Chài",
        "desc": "Bị Trảm, bỏ 1 lá Xanh Dương tránh toàn bộ sát thương, 1 lần/vòng.",
        "origin": "Dân chài Đồ Sơn; nhường ngôi cho con."
      },
      {
        "slot": 2,
        "name": "Thoái Vị Truyền (Giác Tỉnh)",
        "desc": "Máu dưới 1/3 máu tối đa (ngưỡng làm tròn xuống), máu tối đa giảm 110; 1 lần/vòng, 1 lá Đỏ dùng như Cẩm Nang thường tự chọn loại. Đặc tính: bài khởi đầu +2.",
        "origin": "Dân chài Đồ Sơn; nhường ngôi cho con."
      }
    ],
    "trait": "bài khởi đầu +2.",
    "origin": "Dân chài Đồ Sơn; nhường ngôi cho con."
  },
  "NGUYEN BINH KHIEM": {
    "skills": [
      {
        "slot": 1,
        "name": "Trạng Trình Sấm",
        "desc": "Đầu vòng tuyên 1 sấm: loại lá đầu tiên dùng là Trảm, Cẩm Nang hoặc Trang bị; màu phán xét đầu tiên; hoặc người đầu tiên nhận sát thương. Ứng nghiệm rút 1 lá, hồi 24 máu; hết vòng chưa xảy ra sự kiện đã tuyên thì Sấm tự hết hạn.",
        "origin": "Trạng Trình để lại sấm ký tiên tri; ở ẩn Bạch Vân Am."
      },
      {
        "slot": 2,
        "name": "Bạch Vân Am",
        "desc": "Không dùng Trảm trong lượt, cuối lượt hồi 44 máu; lính không tấn công lượt đó. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Trạng Trình để lại sấm ký tiên tri; ở ẩn Bạch Vân Am."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Trạng Trình để lại sấm ký tiên tri; ở ẩn Bạch Vân Am."
  },
  "NGUYEN KIM": {
    "skills": [
      {
        "slot": 1,
        "name": "Thanh Hóa Căn",
        "desc": "Đầu trận, chọn mọi người trong khoảng cách 2 làm căn cứ; mỗi căn cứ máu tối đa +29. Căn cứ bị Trảm trúng, kẻ Trảm nhận 14 sát thương thường.",
        "origin": "Dựng căn cứ Thanh Hóa, khôi phục nhà Lê."
      },
      {
        "slot": 2,
        "name": "Khôi Phục Lê",
        "desc": "1 người sắp chết, bỏ 2 lá cứu người đó còn 72 máu, 1 lần/trận. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Dựng căn cứ Thanh Hóa, khôi phục nhà Lê."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Dựng căn cứ Thanh Hóa, khôi phục nhà Lê."
  },
  "TRINH KIEM": {
    "skills": [
      {
        "slot": 1,
        "name": "Chúa Trịnh Đầu",
        "desc": "Giai đoạn ra bài, 1 lần/vòng, chọn 1 người bất kỳ; người đó lượt này lính +9 người, gây sát thương thì ông rút 1 lá.",
        "origin": "Chúa Trịnh đầu tiên, giữ thế Sầm Sơn."
      },
      {
        "slot": 2,
        "name": "Sầm Sơn Thế",
        "desc": "Có người khác ở khoảng cách tối đa 2, Trảm +23 sát thương. Người khác cách trên 1, Trí +3. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +2.",
        "origin": "Chúa Trịnh đầu tiên, giữ thế Sầm Sơn."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +2.",
    "origin": "Chúa Trịnh đầu tiên, giữ thế Sầm Sơn."
  },
  "TRINH TUNG": {
    "skills": [
      {
        "slot": 1,
        "name": "Đông Kinh Phục",
        "desc": "Gây sát thương chí tử, hồi 122 máu, rút 1 lá, lính cuối lượt vòng đó +3 người.",
        "origin": "Phục Đông Kinh, xưng Bình An Vương."
      },
      {
        "slot": 2,
        "name": "Bình An Vương",
        "desc": "Giai đoạn ra bài, 1 lần/vòng, bỏ 1 lá chọn 1 người bất kỳ hồi 118 máu; người đó lượt này không bị Cẩm Nang đơn mục tiêu chọn. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +2.",
        "origin": "Phục Đông Kinh, xưng Bình An Vương."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +2.",
    "origin": "Phục Đông Kinh, xưng Bình An Vương."
  },
  "MAC DANG DOANH": {
    "skills": [
      {
        "slot": 1,
        "name": "Thái Tông Thịnh",
        "desc": "Giai đoạn ra bài, 1 lần/vòng, chọn 1 người bất kỳ; cả hai còn trên nửa máu thì ông hồi 63 máu.",
        "origin": "Thái Tông nhà Mạc, giữ Dương Kinh thịnh trị."
      },
      {
        "slot": 2,
        "name": "Dương Kinh Giữ",
        "desc": "Bị Trảm, lính lập tức gây 62 sát thương thường lên kẻ Trảm, 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Thái Tông nhà Mạc, giữ Dương Kinh thịnh trị."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Thái Tông nhà Mạc, giữ Dương Kinh thịnh trị."
  },
  "DINH LIEN": {
    "skills": [
      {
        "slot": 1,
        "name": "Nam Việt Vương",
        "desc": "Trảm vào người có Chính cao hơn hoặc bằng ông gây thêm 131 sát thương và rút 1 lá (1 lần/vòng).",
        "origin": "Nam Việt Vương, con Đinh Bộ Lĩnh ở Hoa Lư."
      },
      {
        "slot": 2,
        "name": "Hoa Lư Kế",
        "desc": "1 người bất kỳ bị Trảm, có thể nhận thay 106 sát thương; còn sống thì gây 174 sát thương thường lên kẻ Trảm. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Nam Việt Vương, con Đinh Bộ Lĩnh ở Hoa Lư."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Nam Việt Vương, con Đinh Bộ Lĩnh ở Hoa Lư."
  },
  "NGUYEN BAC": {
    "skills": [
      {
        "slot": 1,
        "name": "Khai Quốc Công",
        "desc": "Đầu trận, chọn 1 người bất kỳ Võ +14 tới hết trận; người đó gây sát thương, ông hồi 68 máu.",
        "origin": "Khai quốc công thần nhà Đinh, dẹp loạn sứ quân."
      },
      {
        "slot": 2,
        "name": "Định Sứ Quân",
        "desc": "Giai đoạn ra bài, 2 lần/lượt, bỏ 1 lá hủy tối đa 2 trang bị của 1 người bất kỳ; người đó còn trang bị thì nhận 51 sát thương chuẩn. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +4.",
        "origin": "Khai quốc công thần nhà Đinh, dẹp loạn sứ quân."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +4.",
    "origin": "Khai quốc công thần nhà Đinh, dẹp loạn sứ quân."
  },
  "DINH DIEN": {
    "skills": [
      {
        "slot": 1,
        "name": "Hoa Lư Thủ",
        "desc": "Người ở khoảng cách 1 bị Trảm, bỏ 1 lá giảm 183 sát thương, 3 lần/vòng.",
        "origin": "Tướng Hoa Lư, ngoại giáp nhà Đinh."
      },
      {
        "slot": 2,
        "name": "Ngoại Giáp Tướng",
        "desc": "Lính cuối lượt +30 người. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Tướng Hoa Lư, ngoại giáp nhà Đinh."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Tướng Hoa Lư, ngoại giáp nhà Đinh."
  },
  "LE LONG DINH": {
    "skills": [
      {
        "slot": 1,
        "name": "Nằm Triều Bệnh (Âm Dương)",
        "desc": "Vào trận ở 82% máu tối đa (334/408). Đầu lượt chọn mặt Nằm Triều rút 3 lá, Trảm giảm 29 sát thương; hoặc mặt Thiết Triều Trảm +91 sát thương, cuối lượt nhận 22 sát thương chuẩn. Mỗi vòng tự đổi trạng thái còn lại.",
        "origin": "Bệnh nằm thiết triều; tính bạo liệt."
      },
      {
        "slot": 2,
        "name": "Ứng Thiên Bạo",
        "desc": "Gây sát thương thì gây thêm 73 sát thương, nhận 21 sát thương chuẩn (1 lần mỗi lần dùng lá hoặc lính xuất kích; không tự kích hoạt lại chính nó); hạ gục hồi 90 máu. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Bệnh nằm thiết triều; tính bạo liệt."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Bệnh nằm thiết triều; tính bạo liệt."
  },
  "DAO CAM MOC": {
    "skills": [
      {
        "slot": 1,
        "name": "Khuyến Lý Lên",
        "desc": "Đầu trận, chọn 1 người bất kỳ làm Tân Vương, Chính +10 tới hết trận; Tân Vương bị Trảm trúng, ông rút 1 lá.",
        "origin": "Khuyên Lý Công Uẩn lên ngôi, thái phó triều Lý."
      },
      {
        "slot": 2,
        "name": "Thái Phó Triều",
        "desc": "Đầu lượt 1 người bất kỳ, có thể bỏ 1 lá hồi 47 máu cho người đó, 2 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Khuyên Lý Công Uẩn lên ngôi, thái phó triều Lý."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Khuyên Lý Công Uẩn lên ngôi, thái phó triều Lý."
  },
  "THAN CANH PHUC": {
    "skills": [
      {
        "slot": 1,
        "name": "Biên Ải Giữ",
        "desc": "Kẻ Trảm ở khoảng cách trên 1 Trảm vào người trong đội ông, sát thương giảm 94.",
        "origin": "Giữ biên ải, phò mã triều Lý đánh Tống."
      },
      {
        "slot": 2,
        "name": "Phò Mã Lý",
        "desc": "Tướng nhãn nữ hoặc vua/chúa (xem danh sách đầu file) trong khoảng cách 2 bị Trảm, gây 108 sát thương thường lên kẻ Trảm, 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Giữ biên ải, phò mã triều Lý đánh Tống."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Giữ biên ải, phò mã triều Lý đánh Tống."
  },
  "TRAN CANH": {
    "skills": [
      {
        "slot": 1,
        "name": "Thái Tông Triều",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, chọn 1 người bất kỳ nhận Triều Ấn; người giữ Ấn trữ bài +1 lá, Trảm +19% × Chính của Trần Cảnh sát thương, làm tròn xuống.",
        "origin": "Vua đầu nhà Trần, nhường ngôi sớm làm Thái thượng hoàng."
      },
      {
        "slot": 2,
        "name": "Nhường Ngôi Sớm",
        "desc": "Khi Trần Cảnh dưới 50% máu, chuyển Triều Ấn cho 1 người bất kỳ và hồi 63 máu; người nhận Ấn được dùng thêm 1 Trảm trong lượt kế. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +1.",
        "origin": "Vua đầu nhà Trần, nhường ngôi sớm làm Thái thượng hoàng."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +1.",
    "origin": "Vua đầu nhà Trần, nhường ngôi sớm làm Thái thượng hoàng."
  },
  "TRAN THU DO": {
    "skills": [
      {
        "slot": 1,
        "name": "Thái Sư Quyền",
        "desc": "Khi lá phán xét lật, 2 lần/vòng, chọn 1 người bất kỳ bỏ 1 lá trên tay hoặc 1 trang bị; nếu họ không bỏ, Trần Thủ Độ rút 1 lá.",
        "origin": "Thái sư dựng nhà Trần, giữ triều qua biến động."
      },
      {
        "slot": 2,
        "name": "Giữ Triều Trần",
        "desc": "Khi 1 người bất kỳ sắp chịu sát thương, bỏ 1 lá để giảm 149 sát thương đó, 2 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Thái sư dựng nhà Trần, giữ triều qua biến động."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Thái sư dựng nhà Trần, giữ triều qua biến động."
  },
  "TRAN THANH TONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Kháng Nguyên Hai",
        "desc": "Trảm +20 sát thương; Trảm trúng, lính cuối lượt +6 người.",
        "origin": "Vua Trần kháng Nguyên, nhường ngôi làm thượng hoàng."
      },
      {
        "slot": 2,
        "name": "Thượng Hoàng Trị",
        "desc": "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ hồi 29 máu hoặc rút 1 lá; Trần Thánh Tông không dùng Trảm trong lượt kế tiếp của mình. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +4.",
        "origin": "Vua Trần kháng Nguyên, nhường ngôi làm thượng hoàng."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +4.",
    "origin": "Vua Trần kháng Nguyên, nhường ngôi làm thượng hoàng."
  },
  "TRAN NHAN TONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Trúc Lâm Thiền (khóa)",
        "desc": "Miễn sát thương của Cẩm Nang đầu tiên gây sát thương cho ông (mỗi 4 vòng 1 lần), kể cả Cẩm Nang trì hoãn khi nó gây sát thương; sát thương Trảm nhận vào giảm 7.",
        "origin": "Lập phái Trúc Lâm; hội nghị Diên Hồng."
      },
      {
        "slot": 2,
        "name": "Diên Hồng Nghị",
        "desc": "Lính cuối lượt +5 sát thương. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Lập phái Trúc Lâm; hội nghị Diên Hồng."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Lập phái Trúc Lâm; hội nghị Diên Hồng."
  },
  "TRAN QUOC TUAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Hưng Đạo Vương",
        "desc": "Miễn hiệu ứng Bãi Cọc Bạch Đằng, Trảm tính thường; lính cuối lượt +32 người.",
        "origin": "Hưng Đạo Vương thắng Nguyên Mông, trận Bạch Đằng."
      },
      {
        "slot": 2,
        "name": "Binh Thư Lược",
        "desc": "Khi lá phán xét lật, mỗi 2 vòng 1 lần, xem 2 lá đầu chồng bài và sắp xếp lại thứ tự. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +2.",
        "origin": "Hưng Đạo Vương thắng Nguyên Mông, trận Bạch Đằng."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +2.",
    "origin": "Hưng Đạo Vương thắng Nguyên Mông, trận Bạch Đằng."
  },
  "TRAN QUANG KHAI": {
    "skills": [
      {
        "slot": 1,
        "name": "Chương Dương Độ",
        "desc": "Khi dùng Trảm, có thể bỏ 1 lá để Trảm +57 sát thương; mục tiêu Đỡ được thì bỏ 1 trang bị.",
        "origin": "Thắng Chương Dương, Hàm Tử; thơ Tụng giá hoàn kinh."
      },
      {
        "slot": 2,
        "name": "Hàm Tử Quan",
        "desc": "1 lần/vòng, khi người khác dùng Trảm vào Trần Quang Khải, khoảng cách từ họ tới ông +1 trong lượt đó; họ vẫn Trảm trúng thì ông rút 1 lá. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Thắng Chương Dương, Hàm Tử; thơ Tụng giá hoàn kinh."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Thắng Chương Dương, Hàm Tử; thơ Tụng giá hoàn kinh."
  },
  "TRAN NHAT DUAT": {
    "skills": [
      {
        "slot": 1,
        "name": "Chiêu Văn Vương",
        "desc": "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ và xem bài trên tay họ.",
        "origin": "Chiêu Văn Vương thông ngôn, giao hảo nhiều tộc người."
      },
      {
        "slot": 2,
        "name": "Thông Ngôn Sứ",
        "desc": "Khi người khác dùng Cẩm Nang, bỏ 1 lá cùng màu để rút 2 lá, 1 lần/vòng. Đặc tính: bài khởi đầu +4.",
        "origin": "Chiêu Văn Vương thông ngôn, giao hảo nhiều tộc người."
      }
    ],
    "trait": "bài khởi đầu +4.",
    "origin": "Chiêu Văn Vương thông ngôn, giao hảo nhiều tộc người."
  },
  "TRAN QUOC TOAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Bóp Nát Cam",
        "desc": "Khi bị từ chối dùng Trảm vì khoảng cách hoặc giới hạn lượt, nhận 10 sát thương chuẩn để dùng 1 Trảm không giới hạn khoảng cách, 1 lần/lượt.",
        "origin": "Bóp nát cam, xin vua cho đánh Nguyên."
      },
      {
        "slot": 2,
        "name": "Phá Cường Địch",
        "desc": "Trảm + sát thương bằng số máu đã mất ÷ 6, làm tròn xuống, tối đa 22; dưới 50% máu, lính cuối lượt +6 người; dưới 70% máu, đầu lượt rút 1 lá. Đặc tính: bài khởi đầu +4; giới hạn trữ bài +3.",
        "origin": "Bóp nát cam, xin vua cho đánh Nguyên."
      }
    ],
    "trait": "bài khởi đầu +4; giới hạn trữ bài +3.",
    "origin": "Bóp nát cam, xin vua cho đánh Nguyên."
  },
  "TRAN BINH TRONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Quỷ Nước Nam (hạn định)",
        "desc": "Hấp hối lần đầu còn 1 máu; Trảm tiếp theo +178 sát thương; cuối vòng sau bị hạ gục.",
        "origin": "Thà làm quỷ nước Nam; tử thủ Thiên Mạc."
      },
      {
        "slot": 2,
        "name": "Thiên Mạc Thủ",
        "desc": "Không dùng Trảm trong lượt, cuối lượt hồi 169 máu, trữ bài +2; lượt kế Trảm +112 sát thương. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Thà làm quỷ nước Nam; tử thủ Thiên Mạc."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Thà làm quỷ nước Nam; tử thủ Thiên Mạc."
  },
  "TRAN KHANH DU": {
    "skills": [
      {
        "slot": 1,
        "name": "Vân Đồn Thắng",
        "desc": "Trảm trúng, mục tiêu bỏ 1 trang bị hoặc 1 lá trên tay; họ bỏ trang bị thì Trần Khánh Dư rút 1 lá.",
        "origin": "Vân Đồn đốt thuyền lương quân Nguyên."
      },
      {
        "slot": 2,
        "name": "Cắt Lương Nguyên",
        "desc": "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ trữ bài −1 lá trong vòng này; lính cuối lượt chọn người bị cắt lương thì +34 sát thương. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Vân Đồn đốt thuyền lương quân Nguyên."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Vân Đồn đốt thuyền lương quân Nguyên."
  },
  "PHAM NGU LAO": {
    "skills": [
      {
        "slot": 1,
        "name": "Đan Sọt Đường",
        "desc": "Khi lá phán xét lật, 1 lần/vòng: không có trang bị thì rút 1 lá rồi bỏ 1 lá; có trang bị thì Trảm +63 sát thương.",
        "origin": "Đan sọt nghe giảng binh thư, tướng của Hưng Đạo."
      },
      {
        "slot": 2,
        "name": "Theo Hưng Đạo",
        "desc": "Khi người khác gây sát thương bằng lính, bỏ 1 lá để 2 lính của mình tấn công ngay, gây 105 sát thương lính lên 1 người tự chọn, được chọn không tấn công, 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Đan sọt nghe giảng binh thư, tướng của Hưng Đạo."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Đan sọt nghe giảng binh thư, tướng của Hưng Đạo."
  },
  "YET KIEU": {
    "skills": [
      {
        "slot": 1,
        "name": "Lặn Đục Thuyền",
        "desc": "Trảm bỏ qua trang bị phòng thủ của mục tiêu; giảm 2% sát thương Thủy nhận vào, tính sau giảm Trí.",
        "origin": "Gia nô Yết Kiêu lặn đục thuyền Nguyên."
      },
      {
        "slot": 2,
        "name": "Trung Nghĩa Nô",
        "desc": "Khi người khác sắp chịu sát thương Trảm, có thể nhận thay 20% sát thương đó. Đặc tính: bài khởi đầu +2.",
        "origin": "Gia nô Yết Kiêu lặn đục thuyền Nguyên."
      }
    ],
    "trait": "bài khởi đầu +2.",
    "origin": "Gia nô Yết Kiêu lặn đục thuyền Nguyên."
  },
  "DA TUONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Tượng Binh Trận",
        "desc": "Lính cuối lượt +46 sát thương, bỏ qua 1 khoảng cách; mục tiêu còn sống bỏ 1 lá trên tay.",
        "origin": "Gia nô Dã Tượng giữ voi chiến cho Hưng Đạo."
      },
      {
        "slot": 2,
        "name": "Giữ Voi Chiến",
        "desc": "Khi bị Trảm, bỏ 1 lá để giảm 41 sát thương, 2 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Gia nô Dã Tượng giữ voi chiến cho Hưng Đạo."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Gia nô Dã Tượng giữ voi chiến cho Hưng Đạo."
  },
  "CHU VAN AN": {
    "skills": [
      {
        "slot": 1,
        "name": "Thất Trảm Sớ",
        "desc": "Lá số 7 trên tay dùng như Trảm không giới hạn khoảng cách; Trảm số 7 +48 sát thương, mục tiêu bỏ 1 trang bị hoặc 2 lá trên tay.",
        "origin": "Thầy giáo dâng Thất trảm sớ xin chém 7 nịnh thần."
      },
      {
        "slot": 2,
        "name": "Sư Biểu Thế",
        "desc": "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ rút 1 lá và hồi 33 máu. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Thầy giáo dâng Thất trảm sớ xin chém 7 nịnh thần."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Thầy giáo dâng Thất trảm sớ xin chém 7 nịnh thần."
  },
  "TRUONG HAN SIEU": {
    "skills": [
      {
        "slot": 1,
        "name": "Bạch Đằng Phú",
        "desc": "Khi người khác dùng Trảm, bỏ 1 lá Đen để giảm 368 sát thương Trảm đó, 2 lần/vòng; lần đầu mỗi vòng giảm thành công rút 1 lá.",
        "origin": "Soạn Bạch Đằng giang phú, văn thần nhà Trần."
      },
      {
        "slot": 2,
        "name": "Trần Triều Văn",
        "desc": "Khi lá phán xét lật, 2 lần/vòng, xem 3 lá đầu chồng bài, sắp xếp lại; lá trên cùng là Cẩm Nang thì rút lá đó. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Soạn Bạch Đằng giang phú, văn thần nhà Trần."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Soạn Bạch Đằng giang phú, văn thần nhà Trần."
  },
  "MAC DINH CHI": {
    "skills": [
      {
        "slot": 1,
        "name": "Trạng Nguyên Sứ",
        "desc": "Cẩm Nang nhắm vào ông, đoán màu lá; đúng, Cẩm Nang mất tác dụng, rút 1 lá, 1 lần/lượt.",
        "origin": "Trạng nguyên đi sứ Nguyên, đối đáp sắc sảo."
      },
      {
        "slot": 2,
        "name": "Đáp Triều Nguyên",
        "desc": "Khi 1 người khác dùng Cẩm Nang nhắm bất kỳ ai, bỏ 1 lá cùng màu để hủy Cẩm Nang đó và rút 2 lá, 2 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Trạng nguyên đi sứ Nguyên, đối đáp sắc sảo."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Trạng nguyên đi sứ Nguyên, đối đáp sắc sảo."
  },
  "HO QUY LY": {
    "skills": [
      {
        "slot": 1,
        "name": "Hồ Triều Cách",
        "desc": "Chọn 1 người bất kỳ bỏ 1 trang bị rồi rút 1 lá; trang bị là vũ khí, ông rút 1 lá, 1 lần/vòng.",
        "origin": "Cải cách triều Hồ; phát hành tiền giấy Thông Bảo."
      },
      {
        "slot": 2,
        "name": "Thông Bảo Giấy",
        "desc": "Bỏ 1 trang bị trên người mình rút 2 lá, hoặc bỏ 3 lá lấy 1 trang bị từ chồng bỏ, 1 lần/lượt. Đặc tính: bài khởi đầu +4; giới hạn trữ bài +2.",
        "origin": "Cải cách triều Hồ; phát hành tiền giấy Thông Bảo."
      }
    ],
    "trait": "bài khởi đầu +4; giới hạn trữ bài +2.",
    "origin": "Cải cách triều Hồ; phát hành tiền giấy Thông Bảo."
  },
  "HO NGUYEN TRUNG": {
    "skills": [
      {
        "slot": 1,
        "name": "Súng Thần Cơ",
        "desc": "Giai đoạn ra bài, 1 lần/lượt, bỏ 1 lá bắn 1 người bất kỳ trong khoảng cách 2, gây 149 sát thương thường, không tính Trảm.",
        "origin": "Chế súng thần cơ, con Hồ Quý Ly."
      },
      {
        "slot": 2,
        "name": "Chế Thần Khí",
        "desc": "Khi người khác bỏ trang bị vũ khí, có thể lấy trang bị đó đặt trước mặt mình (tối đa giữ 1 vũ khí chế, lấy cái mới thay cái cũ; không chiếm ô trang bị và không bị phá như trang bị thường); vũ khí này tăng Võ thêm 17 khi Trảm. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Chế súng thần cơ, con Hồ Quý Ly."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Chế súng thần cơ, con Hồ Quý Ly."
  },
  "DANG DUNG": {
    "skills": [
      {
        "slot": 1,
        "name": "Thuật Hoài Thi",
        "desc": "Dưới 50% máu, Trảm +16 sát thương; cuối lượt rút 1 lá (1 lần/vòng).",
        "origin": "Hậu Trần kháng Minh, tác giả Thuật hoài thi."
      },
      {
        "slot": 2,
        "name": "Hậu Trần Kháng",
        "desc": "Lính cuối lượt +5 người; lính gây sát thương, Đặng Dung hồi 18 máu. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Hậu Trần kháng Minh, tác giả Thuật hoài thi."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Hậu Trần kháng Minh, tác giả Thuật hoài thi."
  },
  "DANG TAT": {
    "skills": [
      {
        "slot": 1,
        "name": "Cha Con Nghĩa",
        "desc": "Khi lá phán xét lật, 1 lần/vòng, chọn 1 người bất kỳ nhận Nghĩa Quân Ấn; người giữ Ấn Trảm +96 sát thương, Đặng Tất rút 1 lá khi họ Trảm trúng.",
        "origin": "Khởi nghĩa Hậu Trần ở Nghệ An, cha Đặng Dung."
      },
      {
        "slot": 2,
        "name": "Nghệ An Thủ",
        "desc": "Khi bị Trảm, bỏ 1 lá để khoảng cách từ kẻ tấn công tới ông +1 trong vòng này; Trảm vẫn trúng, sát thương giảm 101. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Khởi nghĩa Hậu Trần ở Nghệ An, cha Đặng Dung."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Khởi nghĩa Hậu Trần ở Nghệ An, cha Đặng Dung."
  },
  "LE LOI": {
    "skills": [
      {
        "slot": 1,
        "name": "Lam Sơn Nghĩa",
        "desc": "Khi lá phán xét lật, 1 lần/vòng, chọn tối đa 1 người bất kỳ, mỗi người rút 1 lá; lính cuối lượt +7 người.",
        "origin": "Lam Sơn khởi nghĩa, hoàn kiếm Hồ Gươm."
      },
      {
        "slot": 2,
        "name": "Hoàn Kiếm Hồ",
        "desc": "Trảm trúng, có thể bỏ 1 lá để hồi 18 máu và rút 1 lá, 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Lam Sơn khởi nghĩa, hoàn kiếm Hồ Gươm."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Lam Sơn khởi nghĩa, hoàn kiếm Hồ Gươm."
  },
  "NGUYEN TRAI": {
    "skills": [
      {
        "slot": 1,
        "name": "Bình Ngô Cáo",
        "desc": "Chọn 1 người bất kỳ bỏ 1 lá hoặc nhận 20 sát thương chuẩn; họ bỏ lá, ông rút 1 lá, 1 lần/vòng.",
        "origin": "Soạn Bình Ngô Đại Cáo; đánh vào lòng người."
      },
      {
        "slot": 2,
        "name": "Tâm Công Thành",
        "desc": "Đầu lượt, người ở khoảng cách 2 chọn bỏ 1 lá hoặc nhận 17 sát thương chuẩn, mỗi người 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Soạn Bình Ngô Đại Cáo; đánh vào lòng người."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Soạn Bình Ngô Đại Cáo; đánh vào lòng người."
  },
  "LE LAI": {
    "skills": [
      {
        "slot": 1,
        "name": "Liều Thân Cứu (hạn định)",
        "desc": "Người tự chọn sắp chí tử, đổi chỗ ghế với người đó, nhận thay toàn bộ sát thương, 1 lần/trận.",
        "origin": "Mặc bào giả Lê Lợi, liều thân cứu chúa."
      },
      {
        "slot": 2,
        "name": "Chí Linh Bào",
        "desc": "Bị Trảm, bỏ toàn bộ bài trên tay hủy Trảm, rút 3 lá. Cuối lượt, nếu còn tối đa 2 lá trên tay, rút 1 lá. Đặc tính: bài khởi đầu +4; giới hạn trữ bài +6.",
        "origin": "Mặc bào giả Lê Lợi, liều thân cứu chúa."
      }
    ],
    "trait": "bài khởi đầu +4; giới hạn trữ bài +6.",
    "origin": "Mặc bào giả Lê Lợi, liều thân cứu chúa."
  },
  "TRAN NGUYEN HAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Thủy Bộ Chiến",
        "desc": "Trảm bỏ qua 3 khoảng cách; Trảm trúng, lính cuối lượt +48 người.",
        "origin": "Tướng Lê Lợi, thủy bộ đánh Đông Quan."
      },
      {
        "slot": 2,
        "name": "Đánh Đông Quan",
        "desc": "Khi lá phán xét lật, 2 lần/vòng, bỏ 1 lá chọn 1 người bất kỳ bỏ 3 trang bị; họ không có trang bị, nhận 277 sát thương chuẩn. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +4.",
        "origin": "Tướng Lê Lợi, thủy bộ đánh Đông Quan."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +4.",
    "origin": "Tướng Lê Lợi, thủy bộ đánh Đông Quan."
  },
  "LUU NHAN CHU": {
    "skills": [
      {
        "slot": 1,
        "name": "Giữ Mặt Bắc",
        "desc": "Khi người khác dùng Trảm, bỏ 1 lá để tăng khoảng cách từ họ tới mục tiêu thêm 3, không giới hạn số lần/vòng; Trảm vì thế không hợp lệ, họ rút 1 lá.",
        "origin": "Tướng Lê Lợi giữ mặt Bắc, phục kích quân Minh."
      },
      {
        "slot": 2,
        "name": "Đêm Phục Kích",
        "desc": "Cuối lượt, nếu không dùng Trảm trong lượt, lính cuối lượt +75 người; lượt kế Trảm đầu tiên +400 sát thương. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +4.",
        "origin": "Tướng Lê Lợi giữ mặt Bắc, phục kích quân Minh."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +4.",
    "origin": "Tướng Lê Lợi giữ mặt Bắc, phục kích quân Minh."
  },
  "NGUYEN HUU CANH": {
    "skills": [
      {
        "slot": 1,
        "name": "Mở Gia Định",
        "desc": "Đầu trận, chọn 1 người bất kỳ nhận Đất Mới: khoảng cách tới người đó +1.",
        "origin": "Kinh lược Gia Định, lập phủ mở đất phương Nam."
      },
      {
        "slot": 2,
        "name": "Lập Phủ",
        "desc": "Cuối lượt, nếu người có Đất Mới còn sống, lính đánh thêm 1 mục tiêu tự chọn, gây 37 sát thương thường, 1 lần/vòng. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Kinh lược Gia Định, lập phủ mở đất phương Nam."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Kinh lược Gia Định, lập phủ mở đất phương Nam."
  },
  "LE QUY DON": {
    "skills": [
      {
        "slot": 1,
        "name": "Loại Ngữ",
        "desc": "Khi 1 người dùng Cẩm Nang, xem 2 lá đầu chồng bài và xếp lại thứ tự; 1 lần/vòng, rút 1 lá.",
        "origin": "Tác giả Vân Đài Loại Ngữ và Kiến Văn Tiểu Lục."
      },
      {
        "slot": 2,
        "name": "Kiến Văn",
        "desc": "Khi lá phán xét lật, chọn 1 người bất kỳ, xem bài trên tay họ; nếu có Cẩm Nang, rút 4 lá, 2 lần/vòng. Đặc tính: bài khởi đầu +4; giới hạn trữ bài +3.",
        "origin": "Tác giả Vân Đài Loại Ngữ và Kiến Văn Tiểu Lục."
      }
    ],
    "trait": "bài khởi đầu +4; giới hạn trữ bài +3.",
    "origin": "Tác giả Vân Đài Loại Ngữ và Kiến Văn Tiểu Lục."
  },
  "DOAN THI DIEM": {
    "skills": [
      {
        "slot": 1,
        "name": "Chinh Phụ Ngâm",
        "desc": "Khi 1 người bỏ bài cuối lượt, nhặt tối đa 2 lá trong số đó, 2 lần/vòng. Cuối lượt, nếu còn tối đa 2 lá trên tay, rút 1 lá.",
        "origin": "Dịch Chinh Phụ Ngâm; nữ sĩ Hồng Hà."
      },
      {
        "slot": 2,
        "name": "Hồng Hà",
        "desc": "Bị Trảm, người Trảm bỏ 1 lá; không bỏ, sát thương giảm 102. Đặc tính: bài khởi đầu +4; giới hạn trữ bài +2.",
        "origin": "Dịch Chinh Phụ Ngâm; nữ sĩ Hồng Hà."
      }
    ],
    "trait": "bài khởi đầu +4; giới hạn trữ bài +2.",
    "origin": "Dịch Chinh Phụ Ngâm; nữ sĩ Hồng Hà."
  },
  "NGUYEN NHAC": {
    "skills": [
      {
        "slot": 1,
        "name": "Ấp Tây Sơn",
        "desc": "Đầu trận nhận thêm 15 binh lính; lính cuối lượt gây thêm 11 sát thương.",
        "origin": "Anh cả Tây Sơn, xưng Thái Đức Đế ở Quy Nhơn."
      },
      {
        "slot": 2,
        "name": "Thái Đức Đế",
        "desc": "Khi 1 người bất kỳ sắp nhận sát thương, bỏ 1 lá giảm 58 sát thương đó, 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Anh cả Tây Sơn, xưng Thái Đức Đế ở Quy Nhơn."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Anh cả Tây Sơn, xưng Thái Đức Đế ở Quy Nhơn."
  },
  "NGUYEN HUE": {
    "skills": [
      {
        "slot": 1,
        "name": "Đống Đa",
        "desc": "Trảm +18 sát thương; hạ gục được Trảm thêm 1 lần trong lượt.",
        "origin": "Đại phá quân Thanh ở Đống Đa; hành quân thần tốc."
      },
      {
        "slot": 2,
        "name": "Hành Quân Chớp (hạn định)",
        "desc": "Bỏ 2 lá trên tay để thêm 1 lượt hành động ngay sau lượt hiện tại, không rút bài, 1 lần/trận. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Đại phá quân Thanh ở Đống Đa; hành quân thần tốc."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Đại phá quân Thanh ở Đống Đa; hành quân thần tốc."
  },
  "NGUYEN LU": {
    "skills": [
      {
        "slot": 1,
        "name": "Đông Định Vương",
        "desc": "Trảm trúng, nhận 3 binh lính; binh lính tối đa không vượt Thống Soái +30.",
        "origin": "Em út Tây Sơn, Đông Định Vương giữ Gia Định."
      },
      {
        "slot": 2,
        "name": "Giữ Gia Định",
        "desc": "1 lần/vòng, người Trảm Nguyễn Lữ có khoảng cách tới ông +1 trong lượt đó; nếu vẫn Trảm trúng, ông bỏ 1 lá giảm 6 sát thương. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Em út Tây Sơn, Đông Định Vương giữ Gia Định."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Em út Tây Sơn, Đông Định Vương giữ Gia Định."
  },
  "BUI THI XUAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Tượng Chiến",
        "desc": "Lính gây sát thương tích 1 dấu Voi; tiêu 5 dấu, lính đánh thêm 1 mục tiêu tự chọn.",
        "origin": "Nữ tướng Tây Sơn, huấn luyện tượng binh."
      },
      {
        "slot": 2,
        "name": "Tượng Húc",
        "desc": "Cuối lượt, voi húc 1 người tự chọn gây 21 sát thương thường; người đó lượt sau không Trảm nhắm bà. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Nữ tướng Tây Sơn, huấn luyện tượng binh."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Nữ tướng Tây Sơn, huấn luyện tượng binh."
  },
  "TRAN QUANG DIEU": {
    "skills": [
      {
        "slot": 1,
        "name": "Hổ Tướng",
        "desc": "Trảm đầu tiên mỗi lượt không thể bị Đỡ bằng lá Đỡ thường; mục tiêu phải bỏ 3 lá mới Đỡ được.",
        "origin": "Hổ tướng Tây Sơn, giữ thành Quy Nhơn."
      },
      {
        "slot": 2,
        "name": "Giữ Quy Nhơn",
        "desc": "Dưới 50% máu, giảm 64 sát thương mỗi lần bị Trảm, tối đa 3 lần/vòng; lính gây thêm 22 sát thương nếu mục tiêu là người ít máu nhất. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Hổ tướng Tây Sơn, giữ thành Quy Nhơn."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Hổ tướng Tây Sơn, giữ thành Quy Nhơn."
  },
  "NGO VAN SO": {
    "skills": [
      {
        "slot": 1,
        "name": "Giữ Thăng Long",
        "desc": "Đầu trận nhận hiệu ứng Thành; khi còn Thành, giảm 24 sát thương mỗi lần bị đánh.",
        "origin": "Giữ Bắc Hà, lui binh Tam Điệp chờ thời."
      },
      {
        "slot": 2,
        "name": "Lui Binh",
        "desc": "Sắp nhận sát thương chí tử, bỏ Thành để hồi 102 máu và rút 2 lá, 1 lần/trận. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Giữ Bắc Hà, lui binh Tam Điệp chờ thời."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Giữ Bắc Hà, lui binh Tam Điệp chờ thời."
  },
  "NGUYEN ANH": {
    "skills": [
      {
        "slot": 1,
        "name": "Gia Long Đế",
        "desc": "Đầu lượt, nếu có người mang trang bị vũ khí, nhận 7 binh lính, 1 lần/vòng.",
        "origin": "Gia Long thống nhất đất nước, lập triều Nguyễn."
      },
      {
        "slot": 2,
        "name": "Thống Nhất",
        "desc": "Khi 1 người khác bị hạ gục, hồi 32 máu và nhận 2 binh lính. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Gia Long thống nhất đất nước, lập triều Nguyễn."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Gia Long thống nhất đất nước, lập triều Nguyễn."
  },
  "NGUYEN DU": {
    "skills": [
      {
        "slot": 1,
        "name": "Truyện Kiều",
        "desc": "Đầu lượt, xem 3 lá đầu chồng bài, lấy 1 lá, đặt các lá còn lại xuống đáy chồng.",
        "origin": "Tác giả Truyện Kiều, đoạn trường 15 năm lưu lạc."
      },
      {
        "slot": 2,
        "name": "Đoạn Trường",
        "desc": "Khi 1 người bất kỳ sắp nhận sát thương chí tử, có thể bỏ 2 lá để người đó hồi 107 máu, 1 lần/vòng. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +3.",
        "origin": "Tác giả Truyện Kiều, đoạn trường 15 năm lưu lạc."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +3.",
    "origin": "Tác giả Truyện Kiều, đoạn trường 15 năm lưu lạc."
  },
  "NGUYEN CONG TRU": {
    "skills": [
      {
        "slot": 1,
        "name": "Kim Sơn",
        "desc": "Đầu lượt, đặt Ruộng Mới lên tối đa 3 người tự chọn; cuối lượt của chủ Ruộng Mới, chủ Ruộng Mới hồi 14 máu rồi bỏ hiệu ứng, 1 lần/vòng.",
        "origin": "Khai hoang Kim Sơn; sống ngất ngưởng, thong dong."
      },
      {
        "slot": 2,
        "name": "Ngất Ngưởng",
        "desc": "Khi bị bỏ bài hoặc mất trang bị, hồi 14 máu, 1 lần/vòng. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +3.",
        "origin": "Khai hoang Kim Sơn; sống ngất ngưởng, thong dong."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +3.",
    "origin": "Khai hoang Kim Sơn; sống ngất ngưởng, thong dong."
  },
  "CAO BA QUAT": {
    "skills": [
      {
        "slot": 1,
        "name": "Mỹ Lương",
        "desc": "Giai đoạn ra bài, bỏ 1 lá chọn 1 người bất kỳ phải bỏ 5 lá trên tay hoặc nhận 47 sát thương chuẩn, 36 lần/lượt; đầu lượt 66% rút thêm 1 lá.",
        "origin": "Khởi nghĩa Mỹ Lương; chữ đẹp được khen chữ thánh."
      },
      {
        "slot": 2,
        "name": "Chữ Thánh",
        "desc": "Dùng Cẩm Nang, chọn thêm 1 mục tiêu hợp lệ; lá tác dụng lên cả 2 mục tiêu. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Khởi nghĩa Mỹ Lương; chữ đẹp được khen chữ thánh."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Khởi nghĩa Mỹ Lương; chữ đẹp được khen chữ thánh."
  },
  "TRUONG DINH": {
    "skills": [
      {
        "slot": 1,
        "name": "Bình Tây",
        "desc": "Trảm vào mục tiêu có trang bị gây thêm 148 sát thương; mục tiêu bị Trảm trúng bỏ 2 trang bị.",
        "origin": "Bình Tây Đại Nguyên Soái, kháng Pháp ở Gò Công."
      },
      {
        "slot": 2,
        "name": "Gò Công",
        "desc": "Dưới 75% máu, người chơi tự chia tổng sát thương lính 274 thành 2 đội, mỗi đội chọn 1 mục tiêu riêng; dồn cả 2 đội vào 1 người thì tổng sát thương giảm 37%. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Bình Tây Đại Nguyên Soái, kháng Pháp ở Gò Công."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Bình Tây Đại Nguyên Soái, kháng Pháp ở Gò Công."
  },
  "NGUYEN TRUNG TRUC": {
    "skills": [
      {
        "slot": 1,
        "name": "Đốt Tàu",
        "desc": "Giai đoạn ra bài, bỏ 1 lá Đỏ đốt 1 người tự chọn, gây 376 sát thương thường và hủy 2 trang bị của họ, 1 lần/lượt.",
        "origin": "Đốt tàu Pháp trên sông Nhật Tảo."
      },
      {
        "slot": 2,
        "name": "Nhật Tảo",
        "desc": "Trảm trúng, mục tiêu lượt sau không thể dùng trang bị. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Đốt tàu Pháp trên sông Nhật Tảo."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Đốt tàu Pháp trên sông Nhật Tảo."
  },
  "NGUYEN TRI PHUONG": {
    "skills": [
      {
        "slot": 1,
        "name": "Giữ Đà Nẵng",
        "desc": "Người dùng Trảm hoặc Cẩm Nang sát thương nhắm Nguyễn Tri Phương phải bỏ thêm 1 lá; không bỏ, lá mất tác dụng.",
        "origin": "Giữ Đà Nẵng và Hà Nội, tuẫn tiết theo thành."
      },
      {
        "slot": 2,
        "name": "Thành Hà Nội",
        "desc": "Sắp bị hạ gục, gây 192 sát thương thường lên kẻ gây sát thương chí tử, 1 lần/trận. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +4.",
        "origin": "Giữ Đà Nẵng và Hà Nội, tuẫn tiết theo thành."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +4.",
    "origin": "Giữ Đà Nẵng và Hà Nội, tuẫn tiết theo thành."
  },
  "HOANG DIEU": {
    "skills": [
      {
        "slot": 1,
        "name": "Tổng Đốc",
        "desc": "Đầu lượt, chọn 1 người bất kỳ giảm 50 sát thương lần đầu bị đánh trong vòng này; Hoàng Diệu nhận 14 binh lính.",
        "origin": "Tổng đốc Hà Nội, tuẫn thành năm 1882."
      },
      {
        "slot": 2,
        "name": "Tuẫn Thành",
        "desc": "Bị hạ gục, chọn 1 người bất kỳ hồi 107 máu và rút 2 lá. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Tổng đốc Hà Nội, tuẫn thành năm 1882."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Tổng đốc Hà Nội, tuẫn thành năm 1882."
  },
  "NGUYEN DINH CHIEU": {
    "skills": [
      {
        "slot": 1,
        "name": "Lục Vân Tiên",
        "desc": "Chọn 1 người, Trảm của họ +205 sát thương trong lượt của họ, 1 lần/lượt.",
        "origin": "Soạn Lục Vân Tiên và Văn Tế Nghĩa Sĩ Cần Giuộc."
      },
      {
        "slot": 2,
        "name": "Văn Tế",
        "desc": "Khi 1 người bị hạ gục, chọn tối đa 2 người rút 4 lá; lính của họ vòng sau +63 người. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +3.",
        "origin": "Soạn Lục Vân Tiên và Văn Tế Nghĩa Sĩ Cần Giuộc."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +3.",
    "origin": "Soạn Lục Vân Tiên và Văn Tế Nghĩa Sĩ Cần Giuộc."
  },
  "DINH CONG TRANG": {
    "skills": [
      {
        "slot": 1,
        "name": "Ba Đình",
        "desc": "Đầu trận nhận 3 hiệu ứng Đồn, đầu mỗi vòng nhận thêm 1 Đồn, tối đa 3; mỗi Đồn giảm 45 sát thương nhận vào, mất 1 Đồn sau mỗi lần giảm.",
        "origin": "Dựng đồn Ba Đình, lũy tre chống Pháp."
      },
      {
        "slot": 2,
        "name": "Lũy Tre",
        "desc": "Người Trảm Đinh Công Tráng khi ông còn Đồn nhận 103 sát thương chuẩn. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Dựng đồn Ba Đình, lũy tre chống Pháp."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Dựng đồn Ba Đình, lũy tre chống Pháp."
  },
  "PHAM BANH": {
    "skills": [
      {
        "slot": 1,
        "name": "Văn Thân",
        "desc": "Đầu lượt, chọn tối đa 2 người, mỗi người rút 1 lá; Phạm Bành bỏ 1 lá cho mỗi người đã chọn.",
        "origin": "Văn thân Cần Vương, cùng giữ Ba Đình."
      },
      {
        "slot": 2,
        "name": "Cần Vương",
        "desc": "mỗi 2 vòng 1 lần, khi 1 người bị Trảm hoặc Cẩm Nang sát thương, bỏ 1 lá để người đó rút 2 lá Đỡ từ chồng bài nếu có. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +1.",
        "origin": "Văn thân Cần Vương, cùng giữ Ba Đình."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +1.",
    "origin": "Văn thân Cần Vương, cùng giữ Ba Đình."
  },
  "TRINH TRANG": {
    "skills": [
      {
        "slot": 1,
        "name": "Phân Tranh",
        "desc": "Đầu lượt, chọn 1 người bất kỳ, Trảm của người đó giảm 36 sát thương tới hết vòng; Trịnh Tráng nhận 12 binh lính.",
        "origin": "Chúa Trịnh thời phân tranh Trịnh–Nguyễn; Thanh Đô Vương."
      },
      {
        "slot": 2,
        "name": "Thanh Đô",
        "desc": "Lính tấn công cuối lượt, chọn thêm 1 người bất kỳ nhận 43 sát thương thường. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Chúa Trịnh thời phân tranh Trịnh–Nguyễn; Thanh Đô Vương."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Chúa Trịnh thời phân tranh Trịnh–Nguyễn; Thanh Đô Vương."
  },
  "TRINH SAM": {
    "skills": [
      {
        "slot": 1,
        "name": "Phá Phú Xuân",
        "desc": "Trảm vào mục tiêu còn đầy máu gây thêm 45 sát thương, 1 lần/lượt; mục tiêu bị Trảm trúng bỏ 1 trang bị.",
        "origin": "Chúa Trịnh phá Phú Xuân; Tĩnh Đô Vương."
      },
      {
        "slot": 2,
        "name": "Tĩnh Đô",
        "desc": "Đầu lượt, nếu có nhiều binh lính nhất bàn, rút 1 lá (mỗi 2 vòng 1 lần). Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Chúa Trịnh phá Phú Xuân; Tĩnh Đô Vương."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Chúa Trịnh phá Phú Xuân; Tĩnh Đô Vương."
  },
  "HOANG NGU PHUC": {
    "skills": [
      {
        "slot": 1,
        "name": "Vào Phú Xuân",
        "desc": "Trảm đầu tiên mỗi lượt bỏ qua 1 khoảng cách; trang bị phòng thủ của mục tiêu mất tác dụng với Trảm này.",
        "origin": "Danh tướng Đàng Ngoài, vào Phú Xuân."
      },
      {
        "slot": 2,
        "name": "Đàng Ngoài",
        "desc": "Hạ gục 1 người, nhận 6 binh lính và hồi 15 máu, 1 lần/vòng. Đặc tính: bài khởi đầu +3; giới hạn trữ bài +2.",
        "origin": "Danh tướng Đàng Ngoài, vào Phú Xuân."
      }
    ],
    "trait": "bài khởi đầu +3; giới hạn trữ bài +2.",
    "origin": "Danh tướng Đàng Ngoài, vào Phú Xuân."
  },
  "NGUYEN TRUONG TO": {
    "skills": [
      {
        "slot": 1,
        "name": "Điều Trần",
        "desc": "Đầu lượt, xem bài trên tay 1 người tự chọn, 1 lần/vòng.",
        "origin": "Dâng điều trần canh tân đất nước."
      },
      {
        "slot": 2,
        "name": "Canh Tân",
        "desc": "Giai đoạn ra bài, bỏ 1 trang bị của mình để rút 1 lá và hồi 251 máu, 1 lần/lượt. Đặc tính: bài khởi đầu +2; giới hạn trữ bài +2.",
        "origin": "Dâng điều trần canh tân đất nước."
      }
    ],
    "trait": "bài khởi đầu +2; giới hạn trữ bài +2.",
    "origin": "Dâng điều trần canh tân đất nước."
  },
  "PHAN THANH GIAN": {
    "skills": [
      {
        "slot": 1,
        "name": "Kinh Lược",
        "desc": "Đầu lượt, chọn 1 người bất kỳ đưa Phan Thanh Giản 1 lá trên tay hoặc nhận 18 sát thương chuẩn, 1 lần/vòng.",
        "origin": "Kinh lược Nam Kỳ, tuẫn tiết sau khi mất Vĩnh Long."
      },
      {
        "slot": 2,
        "name": "Vĩnh Long",
        "desc": "Bị hạ gục, chọn 1 người nhận toàn bộ bài trên tay và trang bị của ông. Đặc tính: bài khởi đầu +1; giới hạn trữ bài +2.",
        "origin": "Kinh lược Nam Kỳ, tuẫn tiết sau khi mất Vĩnh Long."
      }
    ],
    "trait": "bài khởi đầu +1; giới hạn trữ bài +2.",
    "origin": "Kinh lược Nam Kỳ, tuẫn tiết sau khi mất Vĩnh Long."
  }
});
