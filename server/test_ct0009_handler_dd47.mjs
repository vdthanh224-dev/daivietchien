// Test adapter handler 41 skill đợt5 cụm02 — phủ 41/41 + ca biên fail-closed. Chạy: node test_adapter_handler_41.mjs
import assert from 'node:assert/strict';
import { MAPPING, SIDE, adaptSkill, scaleNumber, validateTarget, handlerDd47Enabled, configureHandlerDd47, configureHandlerDd47FromEnv, handlerDd47ConfigSummary, precheckHandlerDd47, findMappingByHandlerKey, taoCongPrompt } from './functions/game-engine/src/handlerDd47.js';

let groups = 0;
const ok = (name, fn) => { fn(); groups++; console.log('ok -', name); };

const actor = { id: 'A', team: 1, alive: true };
const self = { id: 'A', team: 1, alive: true };
const ally = { id: 'B', team: 1, alive: true };
const enemy = { id: 'C', team: 2, alive: true };
function targetFor(side) {
  if (side === SIDE.ALLY_OTHER || side === SIDE.ALLY_OR_SELF) return ally;
  if (side === SIDE.ENEMY) return enemy;
  if (side === SIDE.TOAN_BO) return enemy; // toàn bàn: địch phải qua
  if (side === SIDE.ENEMY_OR_ALLY_OTHER) return enemy;
  return self;
}
const actorFor=(skill)=>({...actor,heroCode:MAPPING.find(m=>m.skillNguon===skill).heroCodeDich});
function optionsFor(m, targets) {
  const o = {};
  if (m.hoiNguoiChoi) { // H5: vé prompt server một lần, đúng người A
    o.luaChonNguoiChoi = true;
    o.promptGate = taoCongPrompt();
    o.promptTicket = o.promptGate.phat({ nguoiChon: actor.id, hetHan: Date.now() + 60000, skill: m.handlerDich }).ve;
  }
  if (m.chonPhia) o.phiaChon = SIDE.ENEMY;
  return o;
}

ok('mapping đủ 41 skill, handler/skill duy nhất, neo tướng đủ', () => {
  assert.equal(MAPPING.length, 41);
  assert.equal(new Set(MAPPING.map(m => m.skillNguon)).size, 41);
  assert.equal(new Set(MAPPING.map(m => m.handlerDich)).size, 41);
  assert.equal(MAPPING.reduce((s, m) => s + m.vaiTro.length, 0), 46);
  for (const m of MAPPING) {
    assert.ok(m.handlerDich.startsWith('DD47_'), m.skillNguon);
    assert.ok(Number.isInteger(m.heroIdDich) && m.heroCodeDich === 'HERO_' + m.heroIdDich, m.skillNguon);
    assert.ok(Array.isArray(m.skillIdDichHienHanh) && m.skillIdDichHienHanh.length >= 2, m.skillNguon);
  }
  assert.equal(MAPPING.filter(m => m.tenSkillThayTrongSnapshot.length).length, 3);
  assert.equal(MAPPING.filter(m => m.neoTuong === 'alias-DD48-csv').length, 1);
});

let covered = 0;
for (const m of MAPPING) {
  const targets = {};
  for (const v of m.vaiTro) targets[v.role] = targetFor(v.side);
  if (m.skillNguon === 'Hoa Lư Kế') targets['ke-tan-cong'] = { id: 'D', team: 2, alive: true }; // H4 hai vai hai người
  const r = adaptSkill({ skill: m.skillNguon, tuong: m.tuongNguon,
    actor: { ...actor, heroCode: m.heroCodeDich }, targets, options: optionsFor(m, targets) });
  assert.equal(r.ok, true, `${m.skillNguon}: ${JSON.stringify(r)}`);
  assert.equal(r.handlerDich, m.handlerDich);
  assert.equal(r.heroCodeDich, m.heroCodeDich);
  for (const s of r.so) {
    const src = m.so.find(x => x.ten === s.ten);
    assert.equal(s.dich, src.dich, `${m.skillNguon}/${s.ten}`);
    if (s.loai === 'TAN_CONG') assert.equal(s.dich, s.goc * 2.5);
    else assert.equal(s.dich, s.goc, `${m.skillNguon}/${s.ten} không được nhân`);
  }
  covered++;
}
ok(`phủ 41/41 skill qua adaptSkill (đếm thật ${covered})`, () => assert.equal(covered, 41));

ok('thang: tấn công x2.5, giảm/hồi/khác/tự-thang giữ nguyên', () => {
  assert.equal(scaleNumber({ ten: 'x', loai: 'TAN_CONG', goc: 50 }).dich, 125);
  assert.equal(scaleNumber({ ten: 'x', loai: 'GIAM', goc: 50 }).dich, 50);
  assert.equal(scaleNumber({ ten: 'x', loai: 'HOI', goc: 50 }).dich, 50);
  assert.equal(scaleNumber({ ten: 'x', loai: 'KHAC', goc: 20 }).dich, 20);
  assert.equal(scaleNumber({ ten: 'x', loai: 'TU_THANG', goc: 5 }).dich, 5);
  // ca hỗn hợp Hoa Lư Kế: nhận thay 50 giữ, phản 50 -> 125
  const m = MAPPING.find(x => x.skillNguon === 'Hoa Lư Kế');
  const gateHLK = taoCongPrompt();
  const r = adaptSkill({ skill: 'Hoa Lư Kế', actor: actorFor('Hoa Lư Kế'),
    options: { luaChonNguoiChoi: true, promptGate: gateHLK,
      promptTicket: gateHLK.phat({ nguoiChon: actor.id, hetHan: Date.now() + 60000, skill: 'DD47_HOA_LU_KE' }).ve },
    targets: { 'nguoi-duoc-nhan-thay': enemy, 'ke-tan-cong': { id: 'D', team: 2, alive: true } } });
  assert.deepEqual(r.so.map(s => s.dich), [50, 125]);
  // Khai Quốc Công: Võ +10 không nhân chồng, hồi 20 giữ
  const k = MAPPING.find(x => x.skillNguon === 'Khai Quốc Công');
  const rk = adaptSkill({ skill: 'Khai Quốc Công', actor: actorFor('Khai Quốc Công'),
    targets: Object.fromEntries(k.vaiTro.map(v => [v.role, ally])) });
  assert.deepEqual(rk.so.map(s => s.dich), [10, 20]);
});

ok('Tô Lịch/Hoa Lư: đồng minh qua, địch/bản thân bị chặn', () => {
  for (const skill of ['Tô Lịch', 'Hoa Lư']) {
    const role = MAPPING.find(m => m.skillNguon === skill).vaiTro[0].role;
    assert.equal(validateTarget(skill, role, actor, ally).ok, true, skill);
    assert.equal(validateTarget(skill, role, actor, enemy).code, 'SAI_PHIA_MUC_TIEU', skill);
    assert.equal(validateTarget(skill, role, actor, self).code, 'SAI_PHIA_MUC_TIEU', skill);
  }
});

ok('4 ca giữ toàn bàn: địch qua phía', () => {
  for (const skill of ['Quốc Hiệu Mới', 'Hai Triều Hậu', 'Chiếu Thiên Đô', 'Khuyến Lý Lên']) {
    const m = MAPPING.find(x => x.skillNguon === skill);
    for (const v of m.vaiTro) assert.equal(validateTarget(skill, v.role, actor, enemy).ok, true, skill);
  }
});

ok('Hoa Lư Kế/Thái Phó Triều: thiếu lựa chọn fail-closed, có lựa chọn qua, Hoa Lư Kế không nhận thay bản thân', () => {
  for (const skill of ['Hoa Lư Kế', 'Thái Phó Triều']) {
    const m = MAPPING.find(x => x.skillNguon === skill);
    const targets = Object.fromEntries(m.vaiTro.map(v => [v.role, enemy]));
    if (skill === 'Hoa Lư Kế') targets['ke-tan-cong'] = { id: 'D', team: 2, alive: true };
    assert.equal(adaptSkill({ skill, actor: actorFor(skill), targets }).code, 'CHO_NGUOI_CHOI_CHON', skill);
    assert.equal(adaptSkill({ skill, actor: actorFor(skill), targets, options: { luaChonNguoiChoi: false } }).code, 'CHO_NGUOI_CHOI_CHON', skill);
    const gate = taoCongPrompt();
    assert.equal(adaptSkill({ skill, actor: actorFor(skill), targets,
      options: { luaChonNguoiChoi: true, promptGate: gate,
        promptTicket: gate.phat({ nguoiChon: actor.id, hetHan: Date.now() + 60000, skill: m.handlerDich }).ve } }).ok, true, skill);
  }
  assert.equal(validateTarget('Hoa Lư Kế', 'nguoi-duoc-nhan-thay', actor, self,
    { luaChonNguoiChoi: true }).code, 'SAI_PHIA_MUC_TIEU');
});

ok('Đáp Triều Nguyên: chọn địch/đồng minh đều qua đúng phía, thiếu/sai phía/bản thân bị chặn', () => {
  const role = 'nguoi-dau';
  assert.equal(validateTarget('Đáp Triều Nguyên', role, actor, enemy, { phiaChon: 'dich' }).ok, true);
  assert.equal(validateTarget('Đáp Triều Nguyên', role, actor, ally, { phiaChon: 'dong-minh-khac' }).ok, true);
  assert.equal(validateTarget('Đáp Triều Nguyên', role, actor, enemy).code, 'CHO_NGUOI_CHOI_CHON');
  assert.equal(validateTarget('Đáp Triều Nguyên', role, actor, enemy, { phiaChon: 'dong-minh-khac' }).code, 'SAI_PHIA_DA_CHON');
  assert.equal(validateTarget('Đáp Triều Nguyên', role, actor, ally, { phiaChon: 'dich' }).code, 'SAI_PHIA_DA_CHON');
  assert.equal(validateTarget('Đáp Triều Nguyên', role, actor, self, { phiaChon: 'dich' }).code, 'SAI_PHIA_DA_CHON');
});

ok('fail-closed: skill/vai trò lạ, tướng/hero lệch, thiếu dữ liệu, mục tiêu chết, sai phía', () => {
  assert.equal(adaptSkill({ skill: 'Skill Không Có', actor, targets: {} }).code, 'SKILL_LA');
  assert.equal(validateTarget('An Biên', 'vai-tro-la', actor, ally).code, 'VAI_TRO_LA');
  assert.equal(adaptSkill({ skill: 'An Biên', tuong: 'Lý Bí', actor, targets: {} }).code, 'TUONG_KHONG_KHOP_SKILL');
  assert.equal(adaptSkill({ skill: 'An Biên', actor: { ...actor, heroCode: 'HERO_10' }, targets: {} }).code, 'HERO_DICH_KHONG_KHOP');
  assert.equal(validateTarget('An Biên', 'nguoi-nhan-buff', actor, null).code, 'THIEU_DU_LIEU_NGUOI');
  assert.equal(validateTarget('An Biên', 'nguoi-nhan-buff', actor, { id: 'B', alive: true }).code, 'THIEU_DU_LIEU_NGUOI');
  assert.equal(validateTarget('An Biên', 'nguoi-nhan-buff', actor, { ...ally, alive: false }).code, 'MUC_TIEU_DA_CHET');
  assert.equal(validateTarget('An Biên', 'nguoi-nhan-buff', actor, enemy).code, 'SAI_PHIA_MUC_TIEU');
  assert.equal(adaptSkill({ skill: 'An Biên', actor: actorFor('An Biên'), targets: {} }).ok, false);
});

ok('fail-closed số: loại lạ, không hữu hạn, nhân thang hai lần', () => {
  assert.equal(scaleNumber({ loai: 'LA', goc: 10 }).code, 'LOAI_SO_LA');
  assert.equal(scaleNumber({ loai: 'TAN_CONG', goc: NaN }).code, 'SO_KHONG_HUU_HAN');
  assert.equal(scaleNumber({ loai: 'TAN_CONG', goc: Infinity }).code, 'SO_KHONG_HUU_HAN');
  assert.equal(scaleNumber({ loai: 'TAN_CONG', goc: 125, daNhanThang: true }).code, 'NHAN_THANG_HAI_LAN');
  const m = MAPPING.find(x => x.skillNguon === 'An Biên');
  const targets = Object.fromEntries(m.vaiTro.map(v => [v.role, ally]));
  assert.equal(adaptSkill({ skill: 'An Biên', actor: actorFor('An Biên'), targets,
    soTuyChinh: [{ ten: 'x', loai: 'LA', goc: 1 }] }).code, 'SO_TUY_CHINH_LECH_MAPPING');
});

ok('probe Ngự Sử: prototype/actor chết/thiếu alive/soTuyChinh rác/null/cờ rác/ke-tan-cong bản thân', () => {
  assert.equal(scaleNumber({ loai: 'constructor', goc: 10 }).ok, false);
  assert.equal(scaleNumber({ loai: 'toString', goc: 10 }).ok, false);
  assert.equal(scaleNumber({ loai: 'TAN_CONG', goc: -50 }).ok, false);
  assert.equal(validateTarget('An Biên', 'nguoi-nhan-buff', { ...actor, alive: false }, ally).code, 'ACTOR_DA_CHET');
  assert.equal(validateTarget('An Biên', 'nguoi-nhan-buff', actor, { id: 'B', team: 1 }).code, 'MUC_TIEU_DA_CHET');
  assert.equal(validateTarget('Hoa Lư Kế', 'ke-tan-cong', actor, self, { luaChonNguoiChoi: true }).ok, false);
  assert.equal(adaptSkill(null).code, 'DAU_VAO_RAC');
  assert.equal(validateTarget('Hoa Lư Kế', 'ke-tan-cong', actor, enemy, null).code, 'CHO_NGUOI_CHOI_CHON');
  const m = MAPPING.find(x => x.skillNguon === 'An Biên');
  const targets = Object.fromEntries(m.vaiTro.map(v => [v.role, ally]));
  assert.equal(adaptSkill({ skill: 'An Biên', targets }).code, 'HERO_DICH_KHONG_KHOP');
  assert.equal(handlerDd47Enabled({}), false);
  assert.equal(handlerDd47Enabled({ HANDLER_DD47_ENABLED: 'xyz' }), false);
  assert.equal(handlerDd47Enabled({ HANDLER_DD47_ENABLED: '1' }), true);
  assert.equal(handlerDd47Enabled({ CT0009_HANDLER_ENABLED: 'off' }), false);
});

console.log(`PASS adapter handler 41/41 skill, ${groups} nhóm assert, fail-closed đủ ca biên`);

ok('CT0009 tiền-kiểm: mặc định tắt + allowlist rỗng -> nhường legacy', () => {
  configureHandlerDd47(); // reset mặc định
  assert.deepEqual(handlerDd47ConfigSummary(), { enabled: false, allowlist: [] });
  const base = { skillId: 'dd47_to_lich', actorHeroCode: 'HERO_10', actorAlive: true, targetAlive: true, relation: 'dich' };
  assert.equal(precheckHandlerDd47(base), null); // tắt: sai phía cũng nhường legacy
  configureHandlerDd47({ enabled: true, skills: [] });
  assert.equal(precheckHandlerDd47(base), null); // allowlist rỗng
  configureHandlerDd47({ enabled: false, skills: ['DD47_TO_LICH'] });
  assert.equal(precheckHandlerDd47(base), null); // cờ tắt
});
ok('CT0009 tiền-kiểm: đủ điều kiện mới chặn, đúng phía nhường legacy', () => {
  configureHandlerDd47({ enabled: true, skills: 'DD47_TO_LICH, DD47_HOA_LU_KE, DD47_DAP_TRIEU_NGUYEN, constructor, __proto__, MA_LA' });
  assert.deepEqual(handlerDd47ConfigSummary().allowlist, ['DD47_DAP_TRIEU_NGUYEN','DD47_HOA_LU_KE','DD47_TO_LICH']);
  const base = { skillId: 'DD47_TO_LICH', actorHeroCode: 'HERO_10', actorAlive: true, targetAlive: true };
  assert.equal(precheckHandlerDd47({ ...base, relation: 'dich' }).code, 'SAI_PHIA_MUC_TIEU');
  assert.equal(precheckHandlerDd47({ ...base, relation: 'ban-than' }).code, 'SAI_PHIA_MUC_TIEU');
  assert.equal(precheckHandlerDd47({ ...base, relation: 'dong-minh-khac' }), null);
  assert.equal(precheckHandlerDd47({ ...base, relation: 'dich', actorHeroCode: 'HERO_30' }), null); // không sở hữu/neo sai -> legacy
  assert.equal(precheckHandlerDd47({ ...base, relation: 'dich', actorLost: true }), null);
  assert.equal(precheckHandlerDd47({ ...base, skillId: 'AN_BIEN', relation: 'dich' }), null); // legacy skill
  assert.equal(precheckHandlerDd47({ ...base, skillId: 'constructor', relation: 'dich' }), null);
  assert.equal(findMappingByHandlerKey('toString'), null);
  assert.equal(findMappingByHandlerKey('__proto__'), null);
  // đa vai trò: thiếu vai trò/lựa chọn -> chặn; đủ -> qua
  const hl = { skillId: 'DD47_HOA_LU_KE', actorHeroCode: 'HERO_31', actorAlive: true, targetAlive: true, relation: 'dich' };
  assert.equal(precheckHandlerDd47(hl).code, 'THIEU_VAI_TRO');
  assert.equal(precheckHandlerDd47({ ...hl, role: 'ke-tan-cong' }).code, 'CHO_NGUOI_CHOI_CHON');
  const gateHl = taoCongPrompt();
  assert.equal(precheckHandlerDd47({ ...hl, actorId: 1, role: 'ke-tan-cong',
    options: { luaChonNguoiChoi: true, promptGate: gateHl,
      promptTicket: gateHl.phat({ nguoiChon: 1, hetHan: Date.now() + 60000, skill: 'DD47_HOA_LU_KE' }).ve } }), null);
  assert.equal(precheckHandlerDd47({ ...hl, role: 'ke-tan-cong', relation: 'ban-than', options: { luaChonNguoiChoi: true } }).code, 'SAI_PHIA_MUC_TIEU');
  const dt = { skillId: 'DD47_DAP_TRIEU_NGUYEN', actorHeroCode: 'HERO_69', actorAlive: true, targetAlive: true, relation: 'dich' };
  assert.equal(precheckHandlerDd47(dt).code, 'CHO_NGUOI_CHOI_CHON');
  assert.equal(precheckHandlerDd47({ ...dt, options: { phiaChon: 'dong-minh-khac' } }).code, 'SAI_PHIA_DA_CHON');
  assert.equal(precheckHandlerDd47({ ...dt, options: { phiaChon: 'dich' } }), null);
  assert.equal(precheckHandlerDd47({ ...dt, relation: 'nguoi-khac', boiCanhVuongTrieu: true, options: { phiaChon: 'dong-minh-khac' } }), null); // Vương Triều ghế tự chọn, engine khẳng định
  configureHandlerDd47FromEnv({ CT0009_HANDLER_ENABLED: 'rac', CT0009_HANDLER_SKILLS: 'DD47_TO_LICH' });
  assert.equal(handlerDd47ConfigSummary().enabled, false); // env rác = tắt
  configureHandlerDd47(); // reset cho test khác cùng tiến trình
});
console.log('PASS CT0009 tiền-kiểm móc engine (tắt/allowlist/chặn đủ điều kiện/prototype)');
