// Lan04 tang toc21: ten vai tro chuan hoa DD202 khop handlerDd47 (41/46), Hoa Lu Ke bo ke-tan-cong.
// DD47 — staging handler mock: khóa phía mục tiêu kỹ năng (đồng minh / địch / bản thân)
// Nguồn phân loại: DD13 (Hồng Bàng), DD24 (Thăng Long), DD31 (Đông A 1), DD37 (Đông A 2 khép 52 tướng).
// KHÔNG chứa số cân bằng nào: chỉ khóa phía (side) theo vai trò. Mọi số/thang giữ nguyên, chờ phán riêng.
// Đợt 3 Cụm 02 (2026-12-30): 9 ca từng CHO_PHAN đã hết chờ phán theo sổ Thái Giám
// SO-NHAN-LENH.md 11:10 (Tô Lịch/Hoa Lư -> đồng minh) và 11:12-11:22 (7 ca giữ nguyên/hỏi người chơi).
// Chuẩn handler: 100 tướng 4 phe x 25, mỗi tướng đúng 2 kỹ năng, tổng 200, không slot 3;
// 41 khóa dưới đây thay slot tương ứng trong 200, không cộng thêm. Cận Đại chưa có khóa.
// Không còn ca CHO_PHAN; ca hỏi người chơi fail-closed CHO_NGUOI_CHOI_CHON nếu chưa có lựa chọn.

export const SIDE = Object.freeze({
  SELF: 'ban-than',
  ALLY_OTHER: 'dong-minh-khac',
  ALLY_OR_SELF: 'dong-minh-hoac-ban-than',
  ENEMY: 'dich',
  TOAN_BO: 'toan-bo-khong-khoa-doi',
  HOI_NGUOI_CHOI: 'hoi-nguoi-choi',
  NGUOI_CHOI_CHON_PHIA: 'nguoi-choi-chon-dich-hoac-dong-minh',
});

// trangThai: 'KHOA_NGAY' (chọn tay/phạm vi kích hoạt, khóa phía là đủ),
//            'V2_DA_PHAN' (V2 §9 đã phán, handler bắt buộc theo V2),
//            'DA_PHAN_20261230' (9 ca đã phán 11:10-11:22; xem ghiChu từng ca)
const E = (tuong, skill, nguon, trangThai, vaiTro, ghiChu = '') =>
  ({ tuong, skill, nguon, trangThai, vaiTro, ghiChu });
const R = (role, side, dieuKien = '') => ({ role, side, dieuKien });

export const REGISTRY = Object.freeze([
  // ---- DD13 Hồng Bàng: khóa đồng minh (đề xuất 2 của DD13) ----
  E('Lê Chân', 'An Biên', 'DD13', 'KHOA_NGAY', [R('nguoi-nhan-buff', SIDE.ALLY_OR_SELF, 'cùng màu phán xét')]),
  E('Khúc Thừa Dụ', 'Tiết Độ', 'DD13', 'KHOA_NGAY', [R('nguoi-nhan', SIDE.ALLY_OR_SELF)]),
  E('Khúc Hạo', 'Giảm Thuế', 'DD13', 'KHOA_NGAY', [R('nguoi-nhan-la-chuyen', SIDE.ALLY_OR_SELF, 'người ít bài; không chuyển bài cho địch')]),
  E('Lý Bí', 'Vạn Xuân', 'DD13', 'KHOA_NGAY', [R('nguoi-hoi', SIDE.ALLY_OR_SELF, 'ít lính nhất trong pool đội; không hồi địch')]),
  E('Khúc Hạo', 'Chia Xã', 'DD13', 'KHOA_NGAY', [R('nguoi-hoi', SIDE.ALLY_OR_SELF)]),

  // ---- DD24 Thăng Long: 5 chọn tay không khóa đội ----
  E('Dương Vân Nga', 'Áo Long Bào', 'DD24', 'KHOA_NGAY', [R('nguoi-duoc-cuu', SIDE.ALLY_OR_SELF, 'sắp chí tử; thứ tự hấp hối V2 §5 khóa riêng')]),
  E('Lý Nhật Tôn', 'Ba Châu Dâng', 'DD24', 'KHOA_NGAY', [R('nguoi-nhan-trang-bi', SIDE.ALLY_OR_SELF)], 'Nạn nhân bị lấy trang bị là địch rõ, không cần khóa thêm.'),
  E('Ỷ Lan', 'Ruộng Tịch Cày', 'DD24', 'KHOA_NGAY', [R('nguoi-hoi', SIDE.ALLY_OR_SELF)]),
  E('Tô Hiến Thành', 'Di Chiếu Vua', 'DD24', 'KHOA_NGAY', [R('nguoi-duoc-cuu', SIDE.ALLY_OR_SELF, 'sắp chết; thứ tự hấp hối V2 §5 khóa riêng')]),
  E('Thân Cảnh Phúc', 'Phò Mã Lý', 'DD24', 'KHOA_NGAY', [
    R('nguoi-bi-tram-kich-phan', SIDE.ALLY_OR_SELF, 'nữ hoặc vua theo danh sách V2 §9, trong KC 2'),
    R('ke-tan-cong', SIDE.ENEMY),
  ]),

  // ---- DD31 Đông A phần 1: 8 chọn tay không khóa đội ----
  E('Trần Cảnh', 'Thái Tông Triều', 'DD31', 'KHOA_NGAY', [R('nguoi-nhan-trieu-an', SIDE.ALLY_OR_SELF)], 'AI ưu tiên đồng minh khác sắp tới lượt có Trảm.'),
  E('Trần Cảnh', 'Nhường Ngôi Sớm', 'DD31', 'KHOA_NGAY', [R('nguoi-nhan-an', SIDE.ALLY_OTHER, 'chuyển ấn cho người khác')]),
  E('Trần Thủ Độ', 'Thái Sư Quyền', 'DD31', 'KHOA_NGAY', [R('nguoi-bi-ep-bo-la', SIDE.ENEMY)]),
  E('Trần Thủ Độ', 'Giữ Triều Trần', 'DD31', 'KHOA_NGAY', [R('nguoi-duoc-giam', SIDE.ALLY_OTHER, 'người khác sắp nhận sát thương')]),
  E('Trần Thánh Tông', 'Thượng Hoàng Trị', 'DD31', 'KHOA_NGAY', [R('nguoi-nhan-hoi-rut', SIDE.ALLY_OTHER, 'một người khác')]),
  E('Trần Nhật Duật', 'Chiêu Văn Vương', 'DD31', 'KHOA_NGAY', [R('nguoi-trao-doi', SIDE.ALLY_OTHER, 'một người khác')],
    'Ca biên: DD31 xếp ý đồng minh nên khóa đồng minh; phương án đổi với địch lấy lá tốt sẽ mất — muốn giữ phải phán riêng như Đáp Triều Nguyên.'),
  E('Trần Khánh Dư', 'Cắt Lương Nguyên', 'DD31', 'KHOA_NGAY', [R('nguoi-bi-cat-tru', SIDE.ENEMY)]),
  E('Yết Kiêu', 'Trung Nghĩa Nô', 'DD31', 'KHOA_NGAY', [R('nguoi-duoc-nhan-thay', SIDE.ALLY_OTHER, 'người khác sắp chịu sát thương Trảm')]),

  // ---- DD37 Đông A phần 2: 7 chọn tay (trừ Đáp Triều Nguyên chờ phán) ----
  E('Chu Văn An', 'Sư Biểu Thế', 'DD37', 'KHOA_NGAY', [R('nguoi-nhan-rut-hoi', SIDE.ALLY_OTHER, 'một người khác')]),
  E('Hồ Quý Ly', 'Hồ Triều Cách', 'DD37', 'KHOA_NGAY', [R('nguoi-bi-bo-trang-bi', SIDE.ENEMY)]),
  E('Hồ Nguyên Trừng', 'Súng Thần Cơ', 'DD37', 'KHOA_NGAY', [R('nguoi-bi-ban', SIDE.ENEMY, 'KC 2 — đúng 2 hay trong 2 chưa khóa, khóa riêng')]),
  E('Đặng Tất', 'Cha Con Nghĩa', 'DD37', 'KHOA_NGAY', [R('nguoi-nhan-nghia-quan-an', SIDE.ALLY_OTHER, 'một người khác')]),
  E('Nguyễn Trãi', 'Bình Ngô Cáo', 'DD37', 'KHOA_NGAY', [R('nguoi-bi-ep', SIDE.ENEMY)]),
  E('Lê Lai', 'Liều Thân Cứu', 'DD37', 'KHOA_NGAY', [R('nguoi-duoc-cuu', SIDE.ALLY_OTHER, 'người khác sắp chết')]),
  E('Trần Nguyên Hãn', 'Đánh Đông Quan', 'DD37', 'KHOA_NGAY', [R('nguoi-bi-ep', SIDE.ENEMY)]),

  // ---- DD37: 3 phạm vi kích hoạt không khóa đội ----
  E('Trương Hán Siêu', 'Bạch Đằng Phú', 'DD37', 'KHOA_NGAY', [
    R('nguoi-bi-tram-duoc-giam', SIDE.ALLY_OR_SELF),
    R('ke-tram', SIDE.ENEMY),
  ]),
  E('Nguyễn Trãi', 'Tâm Công Thành', 'DD37', 'KHOA_NGAY', [
    R('ke-sap-tram', SIDE.ENEMY),
    R('muc-tieu-goc', SIDE.ALLY_OR_SELF),
  ], 'Mục tiêu mới do kẻ tấn công chọn trong các mục tiêu hợp lệ khác — không khóa phía mục tiêu mới ở mock này.'),
  E('Lưu Nhân Chú', 'Giữ Mặt Bắc', 'DD37', 'KHOA_NGAY', [
    R('ke-tram', SIDE.ENEMY),
    R('muc-tieu-goc', SIDE.ALLY_OR_SELF),
  ]),

  // ---- V2 §9 đã phán sẵn: handler bắt buộc theo V2, text bản (2) coi như bị ghi đè ----
  E('Đinh Điền', 'Hoa Lư Thủ', 'DD24/V2 §9', 'V2_DA_PHAN', [R('nguoi-duoc-giam', SIDE.ALLY_OR_SELF, 'bản thân hoặc đồng minh cách 1')],
    'Nguyên văn bản (2) bảo vệ địch nhưng V2 §9 đã sửa — không xếp vào chờ phán.'),
  E('Nguyễn Bặc', 'Khai Quốc Công', 'DD24/V2 §9', 'V2_DA_PHAN', [R('nguoi-nhan-vo', SIDE.ALLY_OR_SELF, 'fallback: bản thân hoặc đồng minh Võ cao nhất')]),
  E('Trần Nhân Tông', 'Diên Hồng Nghị', 'DD31/V2 §9', 'V2_DA_PHAN', [R('nguoi-rut', SIDE.ALLY_OTHER, 'tối đa 2 đồng minh khác')]),
  E('Lê Lợi', 'Lam Sơn Nghĩa', 'DD37/V2 §9', 'V2_DA_PHAN', [R('nguoi-rut', SIDE.ALLY_OTHER, 'tối đa 2 đồng minh khác')]),

  // ---- DA_PHAN_20261230: 9 ca đã hết chờ phán (sổ Thái Giám 2026-12-30) ----
  // 11:10 Tô Lịch/Hoa Lư chuyển đồng minh; số giảm/trữ giữ nguyên ở handler thật, registry không chứa số.
  E('Lý Bí', 'Tô Lịch', 'DD13', 'DA_PHAN_20261230', [R('nguoi-duoc-giam', SIDE.ALLY_OTHER, 'đồng minh xa nhất')], 'Phán 11:10: chuyển thành đồng minh, không buff địch.'),
  E('Đinh Bộ Lĩnh', 'Hoa Lư', 'DD13', 'DA_PHAN_20261230', [R('nguoi-duoc-giam', SIDE.ALLY_OTHER, 'đồng minh gần nhất')], 'Phán 11:10: chuyển thành đồng minh, không buff địch.'),
  // 11:12-11:22 bảy ca giữ nguyên/hỏi người chơi, không khóa đội ngoài điều kiện ghi rõ.
  E('Lý Nhật Tôn', 'Quốc Hiệu Mới', 'DD24', 'DA_PHAN_20261230', [R('nguoi-co-vu-khi', SIDE.TOAN_BO, 'toàn bộ người có vũ khí, kể cả địch')], 'Phán 11:12 ca 1/7: giữ nguyên toàn cục, không khóa đội.'),
  E('Dương Vân Nga', 'Hai Triều Hậu', 'DD24', 'DA_PHAN_20261230', [R('nguoi-it-mau-nhat', SIDE.TOAN_BO, 'người ít máu nhất toàn bàn, kể cả địch')], 'Phán 11:16 ca 2/7: giữ nguyên, không khóa đội.'),
  E('Lý Công Uẩn', 'Chiếu Thiên Đô', 'DD24', 'DA_PHAN_20261230', [R('kinh-do', SIDE.TOAN_BO, 'người nhiều bài nhất toàn bàn, kể cả địch')], 'Phán 11:17 ca 3/7: giữ nguyên, không khóa đội.'),
  E('Đinh Liễn', 'Hoa Lư Kế', 'DD24', 'DA_PHAN_20261230', [R('nguoi-duoc-nhan-thay', SIDE.HOI_NGUOI_CHOI, 'hỏi người chơi nhận thay/phản hay bỏ qua từng lần'), R('ke-tan-cong', SIDE.HOI_NGUOI_CHOI, 'kẻ đang Trảm người vừa gây sát thương gần nhất; chỉ phản khi người chơi chọn nhận thay')], 'Phán 11:19 ca 4/7: có thể nên hỏi người chơi, không tự động nhận thay.'),
  E('Đào Cam Mộc', 'Khuyến Lý Lên', 'DD24', 'DA_PHAN_20261230', [R('tan-vuong', SIDE.TOAN_BO, 'người ít binh lính nhất toàn bàn, kể cả địch')], 'Phán 11:20 ca 5/7: giữ nguyên, không khóa đội.'),
  E('Đào Cam Mộc', 'Thái Phó Triều', 'DD24', 'DA_PHAN_20261230', [R('nguoi-nhieu-linh-nhat', SIDE.HOI_NGUOI_CHOI, 'người nhiều binh lính nhất toàn bàn; hỏi người chơi bỏ lá hồi hay bỏ qua')], 'Phán 11:20 ca 6/7: giữ nguyên tiêu chí toàn bàn, có thể thì hỏi người chơi, không tự động hồi cho địch.'),
  E('Mạc Đĩnh Chi', 'Đáp Triều Nguyên', 'DD37', 'DA_PHAN_20261230', [R('nguoi-dau', SIDE.NGUOI_CHOI_CHON_PHIA, 'người chơi chọn đấu địch hay đồng minh mỗi lần')], 'Phán 11:22 ca 7/7: chọn phía mỗi lần; khép DD47 hết ca chờ phán.'),
]);

// Dot11: REGISTRY chi dong bang mang ngoai; entry/vaiTro sua duoc tung chen
// vai tro/slot thu ba vao mock. Dong bang sau tung entry + vaiTro + tung role.
for (const e of REGISTRY) { for (const v of e.vaiTro) Object.freeze(v); Object.freeze(e.vaiTro); Object.freeze(e); }

export function findSkill(skill) {
  return REGISTRY.find((e) => e.skill === skill) ?? null;
}

// Phân loại quan hệ target so với actor: 'ban-than' | 'dong-minh-khac' | 'dich' | null (thiếu dữ liệu)
export function relationOf(actor, target) {
  try { return relationOfInner(actor, target); } catch { return null; } // Dot15: getter id/team tung crash
}
function relationOfInner(actor, target) {
  const idOk = (v) => (typeof v === "string" && v.trim().length > 0 && v.trim().length <= 128 && !/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(v)) || (typeof v === "number" && Number.isInteger(v) && v >= 0);
  // Dot17: chup id/team mot lan, getter team lat dich->dong minh tung qua khoa muc tieu
  const a = actor && typeof actor === "object" ? { id: actor.id, team: actor.team } : null;
  const tg = target && typeof target === "object" ? { id: target.id, team: target.team } : null;
  if (!a || !tg || !idOk(a.id) || !idOk(tg.id) || !idOk(a.team) || !idOk(tg.team)) return null;
  if (String(a.id).trim() === String(tg.id).trim()) return SIDE.SELF;
  return String(a.team).trim() === String(tg.team).trim() ? SIDE.ALLY_OTHER : SIDE.ENEMY;
}

function sideAllowed(side, relation, options = {}) {
  if (side === SIDE.ALLY_OR_SELF) return relation === SIDE.SELF || relation === SIDE.ALLY_OTHER;
  if (side === SIDE.TOAN_BO) return [SIDE.SELF, SIDE.ALLY_OTHER, SIDE.ENEMY].includes(relation);
  if (side === SIDE.HOI_NGUOI_CHOI) return options.luaChonNguoiChoi === true;
  if (side === SIDE.NGUOI_CHOI_CHON_PHIA) {
    return (options.phiaChon === SIDE.ENEMY && relation === SIDE.ENEMY)
      || (options.phiaChon === SIDE.ALLY_OTHER && relation === SIDE.ALLY_OTHER);
  }
  return side === relation;
}

// Kiểm một vai trò mục tiêu. Fail-closed: skill/vai trò lạ, thiếu người đều bị chặn.
// Ca hỏi/chọn phía: options.luaChonNguoiChoi=true (Hoa Lư Kế/Thái Phó Triều) hoặc
// options.phiaChon='dich'|'dong-minh-khac' (Đáp Triều Nguyên); thiếu lựa chọn -> CHO_NGUOI_CHOI_CHON.
export function validateTarget(skill, role, actor, target, options = {}) {
  try { return validateTargetInner(skill, role, actor, target, options); }
  catch { return { ok: false, code: 'DU_LIEU_KHONG_DOC_DUOC', skill, role }; } // Dot14: getter tung crash handler
}
function validateTargetInner(skill, role, actor, target, options = {}) {
  if (!options || typeof options !== "object") options = {}; // Dot10: options null ca hoi/chon tung crash
  // Dot18: getter luaChonNguoiChoi/phiaChon lat giua kiem CHO_NGUOI_CHOI_CHON
  // va sideAllowed tung sai phia; chup actor/target/options mot lan.
  const snapP = (x) => x && typeof x === "object" ? { id: x.id, team: x.team, alive: x.alive, tuong: x.tuong, hero: x.hero } : x;
  actor = snapP(actor); target = snapP(target);
  options = { luaChonNguoiChoi: options.luaChonNguoiChoi, phiaChon: options.phiaChon };
  const entry = findSkill(skill);
  if (!entry) return { ok: false, code: 'SKILL_LA', skill };
  // Dot13: actor khai tuong khac tung dung duoc skill cua tuong nay (41 khoa
  // trong 200, moi tuong dung 2 slot); chi chan khi actor co khai tuong/hero.
  const actorHero = actor && typeof actor === "object" ? (actor.tuong ?? actor.hero) : undefined;
  if (actorHero !== undefined && actorHero !== null && actorHero !== entry.tuong) {
    return { ok: false, code: 'SAI_TUONG_KICH_SKILL', skill, role };
  }
  const spec = entry.vaiTro.find((v) => v.role === role);
  if (!spec) return { ok: false, code: 'VAI_TRO_LA', skill, role };
  const relation = relationOf(actor, target);
  if (!relation) return { ok: false, code: 'THIEU_DU_LIEU_NGUOI', skill, role };
  // Dot12: alive thieu/"0"/null va actor chet tung DAT; chi alive===true moi song.
  if (!actor || actor.alive !== true) return { ok: false, code: 'NGUOI_KICH_DA_CHET', skill, role };
  if (!target || target.alive !== true) return { ok: false, code: 'MUC_TIEU_DA_CHET', skill, role };
  if (spec.side === SIDE.HOI_NGUOI_CHOI && options.luaChonNguoiChoi !== true) {
    return { ok: false, code: 'CHO_NGUOI_CHOI_CHON', skill, role, side: spec.side, relation };
  }
  if (spec.side === SIDE.NGUOI_CHOI_CHON_PHIA && ![SIDE.ENEMY, SIDE.ALLY_OTHER].includes(options.phiaChon)) {
    return { ok: false, code: 'CHO_NGUOI_CHOI_CHON', skill, role, side: spec.side, relation };
  }
  return sideAllowed(spec.side, relation, options)
    ? { ok: true, code: 'DAT', skill, role, side: spec.side, relation }
    : { ok: false, code: 'SAI_PHIA_MUC_TIEU', skill, role, side: spec.side, relation };
}

// Kiểm mọi vai trò của một skill trong một lần kích: targets = { [role]: player }
export function validateRoles(skill, actor, targets = {}, options = {}) {
  try { return validateRolesInner(skill, actor, targets, options); }
  catch { return { ok: false, code: 'DU_LIEU_KHONG_DOC_DUOC', skill, results: [] }; } // Dot14
}
function validateRolesInner(skill, actor, targets = {}, options = {}) {
  if (!targets || typeof targets !== "object") targets = {}; // Dot10: targets null fail-closed, khong crash
  const entry = findSkill(skill);
  if (!entry) return { ok: false, code: 'SKILL_LA', skill, results: [] };
  // Dot12: vai tro thua tung bi bo qua im lang van DAT; cung mot nguoi
  // giu hai vai tro (ke tan cong = nguoi duoc cuu) cung phai chan.
  const known = new Set(entry.vaiTro.map((v) => v.role));
  const extra = Object.keys(targets).filter((k) => !known.has(k));
  if (Object.getOwnPropertySymbols(targets).length) extra.push('symbol'); // Dot14: vai tro Symbol tung lot
  if (extra.length) return { ok: false, code: 'VAI_TRO_THUA', skill, results: [], extra };
  // Dot18: chup tung target mot lan de kiem trung nguoi va validateTarget
  // cung mot ban (getter id lat giua hai vong tung lot trung vai tro).
  const snapT = {}; for (const v of entry.vaiTro) { const x = targets[v.role]; snapT[v.role] = x && typeof x === "object" ? { id: x.id, team: x.team, alive: x.alive, tuong: x.tuong, hero: x.hero } : x; }
  targets = snapT;
  const ids = entry.vaiTro.map((v) => targets[v.role]?.id).filter((v) => v != null).map((v) => String(v).trim());
  if (new Set(ids).size !== ids.length) return { ok: false, code: 'TRUNG_NGUOI_HAI_VAI_TRO', skill, results: [] };
  const results = entry.vaiTro.map((v) => validateTarget(skill, v.role, actor, targets[v.role], options));
  const code = results.every((r) => r.ok) ? 'DAT'
    : (results.find((r) => r.code === 'CHO_NGUOI_CHOI_CHON')?.code ?? 'SAI_PHIA_MUC_TIEU');
  return { ok: results.every((r) => r.ok), code, skill, results };
}
