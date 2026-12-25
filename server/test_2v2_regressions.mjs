import assert from "node:assert/strict";
import {
  applyDamageToPlayer,
  applyHichNghiaRevive,
  continueTurnStart,
  executeFallbackReactionForSeat,
  handleDiscardCards,
  handleEndTurn,
  handleAIReaction,
  handleAIStep,
  handlePlayCard,
  handleRespondAction,
  handleUseSkill,
  handleToggleSkill,
  getHandLimit,
  hydrateGameState,
  initGame,
  getNextAliveSeat,
  sanitizeGameStateForClient,
  tickGameState,
} from "./functions/game-engine/src/gameEngine.js";
import { CARD_CATEGORIES, CARD_SUBTYPES, createDeck, createDeck80, createDeck150 } from "./functions/game-engine/src/deck.js";
import { getCardRule } from "./functions/game-engine/src/cardRegistry.js";
import { HEROES, HERO_MAX_HP, SKILLS } from "./functions/game-engine/src/heroes.js";
import { getModeRules } from "./functions/game-engine/src/modeRegistry.js";

const players = [1, 2, 3, 4].map((seat) => ({
  seat,
  userId: `test_${seat}`,
  generalName: `Test ${seat}`,
  maxHp: 4,
}));

// Normal 2v2 is team based.  Its internal legacy role fallback must never be
// sent to the client, where REBEL would be displayed as “Phản Tặc”.
{
  const state = initGame("room_2v2_role_visibility", players, "2v2");
  const localView = sanitizeGameStateForClient(state, 1);
  assert.ok(localView.players.every((player) => player.role === ""));
  assert.ok(localView.players.every((player) => !String(player.generalName).includes("Phản Tặc")));

  const dynastyPlayers = [
    ...players,
    { seat: 5, userId: "test_5", generalName: "Test 5", maxHp: 4 }
  ];
  const dynastyState = initGame("room_dynasty_role_visibility", dynastyPlayers, "dynasty_5");
  const dynastyView = sanitizeGameStateForClient(dynastyState, 1);
  assert.equal(dynastyView.players.find((player) => player.seat === 1).role, "KING");
}

function freshState() {
  const state = initGame("room_2v2_regressions", players);
  for (const player of state.players) {
    player.hand = [];
    player.equipments = [];
    player.judgements = [];
    player.hp = 4;
    player.isAlive = true;
    player.isChained = false;
  }
  state.turnSeat = 1;
  state.phase = "PLAY";
  state.status = "PLAYING";
  state.activeCard = null;
  state.slashesUsedThisTurn = 0;
  return state;
}

function card(id, name, subType, category = CARD_CATEGORIES.BASIC, suit = "Heart", rank = 1) {
  return { id, name, suit, rank, category, subType, desc: "test" };
}

function put(state, seat, value) {
  state.players.find((player) => player.seat === seat).hand.push(value);
}

assert.deepEqual(HEROES.HERO_5.skills, ["DUNG_NU", "THU_MUC"]);
assert.deepEqual(HEROES.HERO_6.skills, ["TRINH_LIET", "BAT_NA"]);
assert.deepEqual(HEROES.HERO_7.skills, ["TIEN_PHONG", "TRAN_TIEN"]);
assert.deepEqual(HEROES.HERO_8.skills, ["KHOI_BINH", "HUYNH_TRUONG"]);
assert.equal(HERO_MAX_HP[7], 4);

// Dynasty AI must select according to role objectives rather than always
// attacking the first seat in turn order.
{
  const dynastyPlayers = [1, 2, 3, 4, 5].map((seat) => ({
    seat,
    userId: `dynasty_ai_${seat}`,
    generalName: `Dynasty AI ${seat}`,
    heroId: "HERO_2",
    isAI: true,
    maxHp: 4
  }));
  const slash = createDeck(80).find((candidate) => candidate.subType === CARD_SUBTYPES.ATTACK_NORMAL);
  assert.ok(slash, "test deck should contain a normal Trảm");
  const runAiSlash = (seat) => {
    const state = initGame(`room_dynasty_ai_${seat}`, dynastyPlayers, "dynasty_5");
    for (const player of state.players) {
      player.hand = [];
      player.equipments = [];
      player.judgements = [];
      player.hp = player.maxHp;
      player.isAlive = true;
      player.usedSkills = {};
    }
    state.phase = "PLAY";
    state.turnSeat = seat;
    state.turnStart = {
      seat,
      judgementCards: [],
      judgementIndex: 0,
      skipDraw: false,
      skipPlay: false,
      drawCount: 0
    };
    state.players.find((player) => player.seat === seat).hand = [{ ...slash, id: `${slash.id}_${seat}` }];
    const result = handleAIStep(state, seat);
    assert.equal(result.error, undefined);
    assert.equal(state.lastAction.type, "PLAY_SLASH");
    return state.lastAction.targetSeat;
  };
  assert.equal(runAiSlash(3), 1, "Phản Tặc must prioritize the Vua");
  assert.equal(runAiSlash(1), 3, "Vua must prioritize a Phản Tặc");
  assert.equal(runAiSlash(5), 3, "Nội Gián must remove a Phản Tặc before the Vua");
}

{
  const state = initGame("room_tien_phong", players.map((player) => ({
    ...player,
    heroId: player.seat === 1 ? "HERO_7" : "HERO_1"
  })));
  assert.equal(state.players[0].hand.length, 7);
  assert.equal(state.players[0].turnsTaken, 1);
}

{
  const state = initGame("room_ffa_registry", players, "ffa_4");
  assert.equal(state.modeId, "ffa_4");
  assert.equal(new Set(state.players.map((player) => player.teamId)).size, 4);
  assert.equal(getModeRules("ffa_4").victory, "LAST_PLAYER_STANDING");
  assert.throws(() => initGame("room_invalid_mode", players, "not_a_mode"), /Chế độ chơi không hợp lệ/);
  assert.throws(() => initGame("room_invalid_count", players.slice(0, 3), "ffa_4"), /cần từ 4 đến 4/);
}

{
  const shuffledTeams = players.map((player, index) => ({ ...player, isAlly: index === 0 || index === 1 }));
  const state = initGame("room_legacy_draft_teams", shuffledTeams);
  assert.deepEqual(state.players.map((player) => player.teamId), ["dragon", "dragon", "phoenix", "phoenix"]);
}

{
  const eightPlayers = Array.from({ length: 8 }, (_, index) => ({
    seat: index + 1,
    userId: `ffa_8_${index + 1}`,
    generalName: `FFA ${index + 1}`,
    maxHp: 4,
  }));
  const state = initGame("room_ffa_8_registry", eightPlayers, "ffa_8");
  assert.equal(state.players.length, 8);
  assert.equal(state._deck.length + state.players.reduce((total, player) => total + player.hand.length, 0), createDeck(150).length);
  for (const player of state.players.slice(1, 7)) {
    player.hp = 0;
    player.isAlive = false;
  }
  assert.equal(getNextAliveSeat(state, 1), 8);
}

{
  const state = freshState();
  state.players[0].heroId = 1; // Cao Lo
  put(state, 1, { ...card("CHE_NO_SPADE_1", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL), suit: "Spade" });
  put(state, 1, { ...card("CHE_NO_SPADE_2", "Đỡ", CARD_SUBTYPES.DODGE), suit: "Spade" });
  put(state, 1, { ...card("CHE_NO_HEART", "Bánh Chưng", CARD_SUBTYPES.PEACH), suit: "Heart" });
  assert.equal(handleUseSkill(state, 1, "Chế Nỏ").success, true);
  assert.deepEqual(state.players[0].hand.map((item) => item.name), ["Nỏ Thần Kim Quy", "Nỏ Thần Kim Quy", "Bánh Chưng"]);
}

{
  const state = freshState();
  state.players[0].heroId = 1; // Cao Lo
  state.players[0].skills = ['CHE_NO', 'LIEN_CHAU'];
  state.players[0].equipments.push({ id: "NO_THAN", name: "Nỏ Thần Kim Quy", subType: CARD_SUBTYPES.WEAPON, range: 1 });
  put(state, 1, card("LIEN_CHAU_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("LIEN_CHAU_COST", "Bài bỏ", CARD_SUBTYPES.PEACH));
  put(state, 2, card("LIEN_CHAU_DODGE_1", "Đỡ", CARD_SUBTYPES.DODGE));
  put(state, 4, card("LIEN_CHAU_DODGE_2", "Đỡ", CARD_SUBTYPES.DODGE));
  assert.equal(handlePlayCard(state, 1, "LIEN_CHAU_SLASH", 2, {
    targetSeats: [4],
    lienChauCardId: "LIEN_CHAU_COST"
  }).success, true);
  assert.equal(handleRespondAction(state, 2, true, "LIEN_CHAU_DODGE_1").success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.waitingTargetSeat, 4);
  assert.equal(handleRespondAction(state, 4, true, "LIEN_CHAU_DODGE_2").success, true);
  assert.equal(state.phase, "PLAY");
}

{
  // Test: Uất Khí triggers on death (Thi Sách), heals 1 HP and draws 2 cards for up to 2 living players
  const state = freshState();
  state.players[1].heroId = 3; // Thi Sách (Seat 2)
  state.players[1].hp = 1;
  // Ally (Seat 4) damaged
  state.players[3].hp = 2;
  const allyHandBefore = state.players[3].hand.length;

  // Thi Sách takes lethal damage
  applyDamageToPlayer(state, 2, 1, "Kiểm thử tử trận");
  if (state.phase === "AWAIT_HICH_NGHIA_REVIVE") {
    handleRespondAction(state, 2, false, null);
  }
  assert.equal(state.phase, "AWAIT_NEAR_DEATH");
  while (state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }

  // Thi Sách died, triggers Uất Khí
  assert.equal(state.players[1].hp <= 0, true);
  assert.equal(state.phase, "AWAIT_UAT_KHI_TARGET");
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(state.waitingTimer, 40);

  // A human can stop after one target or choose a second living person.
  assert.equal(handleRespondAction(state, 2, true, "4").success, true);
  assert.equal(state.players[3].hp, 3, "Đồng đội được hồi 1 máu");
  assert.equal(state.players[3].hand.length, allyHandBefore + 2, "Đồng đội được rút 2 lá");
  assert.equal(state.phase, "AWAIT_UAT_KHI_TARGET");
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.uatKhiPending, null);
}

{
  // Test: Uất Khí sequential 2-step selection (pick 1 target while another ally exists -> prompt again -> pick 2nd target)
  const state = freshState();
  state.players[1].heroId = 3; // Thi Sách (Seat 2)
  state.players[1].hichNghiaLost = true;
  state.players[1].hp = 1;
  state.players[0].hp = 2; // Enemy Seat 1
  state.players[3].hp = 2; // Ally Seat 4
  const seat1HandBefore = state.players[0].hand.length;
  const seat4HandBefore = state.players[3].hand.length;

  applyDamageToPlayer(state, 2, 1, "Kiểm thử");
  while (state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }
  assert.equal(state.phase, "AWAIT_UAT_KHI_TARGET");

  // Step 1: Pick Seat 1 first (ally Seat 4 still remains)
  assert.equal(handleRespondAction(state, 2, true, "1").success, true);
  assert.equal(state.players[0].hp, 3);
  assert.equal(state.players[0].hand.length, seat1HandBefore + 2);
  assert.equal(state.phase, "AWAIT_UAT_KHI_TARGET");
  assert.equal(state.waitingTargetSeat, 2);

  // Step 2: Pick Seat 4 (allies now exhausted / 2 targets reached)
  assert.equal(handleRespondAction(state, 2, true, "4").success, true);
  assert.equal(state.players[3].hp, 3);
  assert.equal(state.players[3].hand.length, seat4HandBefore + 2);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.uatKhiPending, null);
}

{
  // Test: Uất Khí supports choosing multiple targets at once ("4,1")
  const state = freshState();
  state.players[1].heroId = 3; // Thi Sách (Seat 2)
  state.players[1].hichNghiaLost = true;
  state.players[1].hp = 1;
  state.players[0].hp = 2; // Enemy Seat 1
  state.players[3].hp = 1; // Ally Seat 4
  const seat1HandBefore = state.players[0].hand.length;
  const seat4HandBefore = state.players[3].hand.length;

  applyDamageToPlayer(state, 2, 1, "Sát thương chí mạng");
  while (state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }

  assert.equal(state.phase, "AWAIT_UAT_KHI_TARGET");
  // Choose two seats: 4 and 1
  assert.equal(handleRespondAction(state, 2, true, "4,1").success, true);
  assert.equal(state.players[3].hp, 2);
  assert.equal(state.players[3].hand.length, seat4HandBefore + 2);
  assert.equal(state.players[0].hp, 3);
  assert.equal(state.players[0].hand.length, seat1HandBefore + 2);
  // Reached maxTargets (2) -> completes immediately
  assert.equal(state.phase, "PLAY");
  assert.equal(state.uatKhiPending, null);
}

{
  const state = freshState();
  state.players[0].heroId = "HERO_4"; // Le Chan
  state.players[0].hp = 3;
  put(state, 1, card("LAP_LANG_A", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("LAP_LANG_B", "Đỡ", CARD_SUBTYPES.DODGE));
  put(state, 1, card("LAP_LANG_C", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  put(state, 1, card("LAP_LANG_D", "Hủ Rượu", CARD_SUBTYPES.WINE));
  const beforeDiscard = state.players[0].hand.length;
  assert.equal(handleEndTurn(state, 1).success, true);
  assert.equal(state.phase, "DISCARD");
  assert.equal(state.players[0].hand.length, beforeDiscard, "Lập Làng chưa được rút trước pha bỏ bài");
  assert.equal(handleDiscardCards(state, 1, ["LAP_LANG_A"]).success, true);
  assert.equal(state.players[0].hand.length, 5, "Lập Làng phải rút 2 lá sau khi bỏ bài xong");
}

{
  const state = freshState();
  for (const player of state.players) put(state, player.seat, card(`HAND_${player.seat}`, "Bài thử", 0));
  for (const viewerSeat of [1, 2, 3, 4]) {
    const visible = sanitizeGameStateForClient(state, viewerSeat).players;
    for (const player of visible) {
      assert.equal(player.hand[0].id, player.seat === viewerSeat ? `HAND_${viewerSeat}` : "HIDDEN");
    }
  }
}

{
  const state = freshState();
  put(state, 1, {
    id: "D80_CN_H2_PhongHoa",
    name: "Phóng Hỏa",
    suit: "Heart",
    rank: 2,
    category: CARD_CATEGORIES.INSTANT_SCROLL,
    subType: 23,
    desc: "Mục tiêu công khai 1 lá; bỏ lá cùng chất để gây 1 sát thương Hỏa"
  });
  const hydrated = hydrateGameState(structuredClone(state));
  const migrated = hydrated.players[0].hand[0];
  assert.equal(migrated.id, "D80_CN_H2_ThuyTrieuRut");
  assert.equal(migrated.name, "Thủy Triều Rút");
  assert.equal(migrated.subType, CARD_SUBTYPES.THUY_TRIEU_RUT);
}

{
  const state = freshState();
  put(state, 1, {
    id: "D80_TL_S8",
    name: "Trảm - Lôi",
    suit: "Spade",
    rank: 8,
    category: CARD_CATEGORIES.BASIC,
    subType: CARD_SUBTYPES.ATTACK_THUNDER,
    desc: "Tấn công gây 1 sát thương thuộc tính Lôi"
  });
  state.players[0].judgements.push({
    id: "D80_TH_CA_SamSet",
    name: "Thần Sấm Báo Ứng",
    suit: "Club",
    rank: 1,
    category: CARD_CATEGORIES.DELAYED_SCROLL,
    subType: CARD_SUBTYPES.LIGHTNING,
    desc: "Phán xét gây sát thương Lôi"
  });
  const hydrated = hydrateGameState(structuredClone(state));
  assert.equal(hydrated.players[0].hand[0].name, "Trảm - Thủy");
  assert.equal(hydrated.players[0].hand[0].subType, CARD_SUBTYPES.ATTACK_WATER);
  assert.match(hydrated.players[0].hand[0].desc, /Thủy/);
  assert.equal(hydrated.players[0].judgements[0].name, "Đại Hồng Thủy");
  assert.equal(hydrated.players[0].judgements[0].subType, CARD_SUBTYPES.DAI_HONG_THUY);
  assert.match(hydrated.players[0].judgements[0].desc, /Thủy/);

  hydrated.players[0].hand = [{
    id: "D150_TL_S11",
    name: "Trảm - Lôi",
    category: CARD_CATEGORIES.BASIC,
    subType: CARD_SUBTYPES.ATTACK_THUNDER,
    desc: "Tấn công gây 1 sát thương thuộc tính Lôi"
  }];
  const migrated150 = hydrateGameState(structuredClone(hydrated));
  assert.equal(migrated150.players[0].hand[0].name, "Trảm - Thủy");
  assert.equal(migrated150.players[0].hand[0].subType, CARD_SUBTYPES.ATTACK_WATER);
}

{
  const state = freshState();
  state.phase = "AWAIT_THUY_TRIEU_RUT_GIVE";
  state.waitingTargetSeat = 1;
  state.waitingReactionType = "THUY_TRIEU_RUT_GIVE";
  state.activeCard = { richerSeat: 1, poorerSeat: 2 };
  state.thuyTrieuRutSelection = { casterSeat: 1, targetSeat: 2, richerSeat: 1, poorerSeat: 2 };
  const hydrated = hydrateGameState(structuredClone(state));
  assert.equal(hydrated.thuyTrieuRutSelection, null);
  assert.equal(hydrated.phase, "PLAY");
  assert.equal(hydrated.waitingTargetSeat, 0);
  assert.equal(hydrated.activeCard, null);
}

for (const rank of [10, 13]) {
  const state = freshState();
  const customCard = {
    id: "CUSTOM_DIAMOND_K",
    name: "Trảm Tự Tạo",
    suit: "Diamond",
    rank,
    category: CARD_CATEGORIES.BASIC,
    subType: CARD_SUBTYPES.ATTACK_NORMAL,
    desc: "Lá kiểm thử ngoài bộ bài chuẩn"
  };
  put(state, 1, customCard);
  assert.equal(handlePlayCard(state, 1, customCard.id, 2).success, true);
  assert.equal(state.lastDelta.card.id, customCard.id);
  assert.equal(state.lastDelta.card.name, customCard.name);
  assert.equal(state.lastDelta.card.category, customCard.category);
  assert.equal(state.lastDelta.card.subType, customCard.subType);
  assert.equal(state.lastDelta.card.desc, customCard.desc);
  assert.equal(state.lastDelta.cardName, customCard.name);
  assert.equal(state.lastDelta.card.suit, "Diamond");
  // Legacy face ranks remain compatible; current card points use 0..10.
  assert.equal(state.lastDelta.card.rank, rank === 10 ? 10 : 9);
}

function assertTeammateTargetAllowed(subType, name) {
  const state = freshState();
  put(state, 1, card("CARD_TGT", name, subType, subType >= CARD_SUBTYPES.DAI_HONG_THUY
    ? CARD_CATEGORIES.DELAYED_SCROLL
    : CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 3, card("TGT_HAND", "Bài đồng đội", CARD_SUBTYPES.ATTACK_NORMAL));
  // Ghế 1 và Ghế 3 là đồng đội, lá bài được phép nhắm mục tiêu đồng đội
  if (subType === CARD_SUBTYPES.SUPPLY_SHORTAGE || subType === CARD_SUBTYPES.SNATCH) {
    // Cần cự ly <= 1: trang bị Ngựa Công cho Ghế 1
    state.players.find(p => p.seat === 1).equipments.push({ id: "OFF_HORSE", name: "Ngựa Trắng", subType: CARD_SUBTYPES.OFFENSIVE_HORSE, distMod: -1, category: CARD_CATEGORIES.EQUIPMENT });
  }
  const result = handlePlayCard(state, 1, "CARD_TGT", 3);
  assert.equal(result.success, true, `Dùng ${name} lên đồng minh phải thành công!`);
}

assertTeammateTargetAllowed(CARD_SUBTYPES.SNATCH, "Đột Kích Trộm Lương");
assertTeammateTargetAllowed(CARD_SUBTYPES.DISMANTLE, "Vườn Không Nhà Trống");
assertTeammateTargetAllowed(CARD_SUBTYPES.SUPPLY_SHORTAGE, "Cắt Đường Lương");
assertTeammateTargetAllowed(CARD_SUBTYPES.ACEDIA, "Trầm Ảo Sa Bẫy");

{
  const state = freshState();
  put(state, 1, card("BLOOD", "Huyết Chiến", CARD_SUBTYPES.BLOOD_BATTLE, CARD_CATEGORIES.INSTANT_SCROLL));
  const result = handlePlayCard(state, 1, "BLOOD", 3);
  assert.equal(result.success, true);
  assert.equal(state.phase, "AWAIT_DUEL");
}

{
  const state = freshState();
  put(state, 1, card("BLOOD_LEGACY", "Thách Đấu", CARD_SUBTYPES.BLOOD_BATTLE, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 1, "BLOOD_LEGACY", 3).success, true);
  assert.equal(state.phase, "AWAIT_DUEL");
}

{
  const state = freshState();
  put(state, 1, card("BAI_COC_PLAY", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL));
  assert.match(handlePlayCard(state, 1, "BAI_COC_PLAY").error, /Cần chọn mục tiêu/);
  assert.equal(handlePlayCard(state, 1, "BAI_COC_PLAY", 2).success, true);
  assert.equal(state.players[1].judgements.length, 1);
}

{
  const state = freshState();
  state.players[0].equipments.push({ id: "WEAPON", name: "Vũ khí thử", subType: CARD_SUBTYPES.WEAPON, range: 2 });
  put(state, 1, card("SLASH_ALLY", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  const result = handlePlayCard(state, 1, "SLASH_ALLY", 3);
  assert.equal(result.success, true);
  assert.equal(state.waitingTargetSeat, 3);
  handleRespondAction(state, 3, false, null);
}

{
  const state = freshState();
  state.players[1].heroId = "47";
  put(state, 1, card("LY_ATTACK", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("LY_DODGE_WITH_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "LY_ATTACK", 2).success, true);
  assert.equal(handleRespondAction(state, 2, true, "LY_DODGE_WITH_SLASH").success, true);
  assert.equal(state.players[1].hand.length, 0);
  assert.equal(state._discard.some((candidate) => candidate.id === "LY_DODGE_WITH_SLASH"), true);
}

{
  const state = freshState();
  state.players[1].heroId = "";
  state.players[1].generalName = "Nguyễn Cảnh Chân";
  const clubCard = card("NGUYEN_DODGE_WITH_CLUB", "Bài Chuồn", CARD_SUBTYPES.PEACH);
  clubCard.suit = "Club";
  put(state, 1, card("NGUYEN_ATTACK", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, clubCard);
  assert.equal(handlePlayCard(state, 1, "NGUYEN_ATTACK", 2).success, true);
  assert.equal(handleRespondAction(state, 2, true, "NGUYEN_DODGE_WITH_CLUB").success, true);
  assert.equal(state.players[1].hand.length, 0);
  assert.equal(state._discard.some((candidate) => candidate.id === "NGUYEN_DODGE_WITH_CLUB"), true);
}

{
  const state = freshState();
  const trap = card("TRAP", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL);
  trap.suit = "Spade";
  state.players[1].judgements.push(trap);
  state.turnSeat = 2;
  put(state, 2, card("TRAPPED_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  state._deck = [card("BLACK_JUDGE", "Phán Xét", CARD_SUBTYPES.ATTACK_NORMAL)];
  state._deck[0].suit = "Club";
  const result = handlePlayCard(state, 2, "TRAPPED_SLASH", 1);
  assert.equal(result.success, true);
  assert.equal(state.players[1].hp, 3);
  assert.equal(state.players[1].judgements.length, 0);
}

{
  const state = freshState();
  const trap = card("TRAP_NULLIFY", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL);
  trap.attachedBySeat = 1;
  state.players[1].judgements.push(trap);
  state.turnSeat = 2;
  put(state, 2, card("TRAPPED_SLASH_NULLIFY", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 3, card("BAI_COC_NULLIFY", "Diệu Kế Phá Mưu", CARD_SUBTYPES.FLAWLESS_DEFENSE, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 2, "TRAPPED_SLASH_NULLIFY", 1).success, true);
  assert.equal(state.phase, "AWAIT_NULLIFY");
  assert.equal(state.waitingTargetSeat, 3);
  assert.equal(handleRespondAction(state, 3, true, "BAI_COC_NULLIFY").success, true);
  assert.equal(state.players[1].judgements.length, 0);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.players[1].hp, 4);
}

for (const [id, name, subType, reqType] of [
  ["AOE_GIAC_TOI", "Giặc Tới", CARD_SUBTYPES.BARBARIAN_INVASION, "SLASH"],
  ["AOE_MUA_TEN", "Mưa Tên Liên Châu", CARD_SUBTYPES.ARROW_RAIN, "DODGE"],
]) {
  const state = freshState();
  state.players[1].equipments.push({ id: `ARMOR_${id}`, name: "Áo Bào Hoàng Tộc", subType: CARD_SUBTYPES.ARMOR });
  put(state, 1, card(id, name, subType, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 1, id, 0).success, true);
  assert.equal(state.waitingReactionType, reqType);
  const victimSeat = state.waitingTargetSeat;
  assert.equal(handleRespondAction(state, victimSeat, false, null).success, true);
  assert.equal(state.lastAction.type, "AOE_HIT");
  assert.equal(state.lastAction.armorEffect, "AO_BAO_HOANG_TOC");
}

// Remote clients must receive the exact card used to answer AOE effects.
for (const [id, name, subType, reqType, response] of [
  ["AOE_RESPONSE_GIAC", "Giặc Tới", CARD_SUBTYPES.BARBARIAN_INVASION, "SLASH", ["RESP_SLASH", "Trảm Thường"]],
  ["AOE_RESPONSE_MUA", "Mưa Tên Liên Châu", CARD_SUBTYPES.ARROW_RAIN, "DODGE", ["RESP_DODGE", "Đỡ"]],
]) {
  const state = freshState();
  put(state, 1, card(id, name, subType, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card(response[0], response[1], reqType === "SLASH" ? CARD_SUBTYPES.ATTACK_NORMAL : CARD_SUBTYPES.DODGE));
  assert.equal(handlePlayCard(state, 1, id, 0).success, true);
  assert.equal(handleRespondAction(state, 2, true, response[0]).success, true);
  assert.equal(state.lastAction.type, "AOE_DEFENDED");
  assert.equal(state.lastAction.casterSeat, 2);
  assert.equal(state.lastAction.card.id, response[0]);
  assert.equal(sanitizeGameStateForClient(state, 3).delta.card.id, response[0]);
}

{
  const state = freshState();
  const trap = card("TRAP_ONE_JUDGEMENT", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL);
  state.players[1].judgements.push(trap);
  state.turnSeat = 2;
  put(state, 2, card("TRAPPED_SLASH_FIRST", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  const firstBlackJudge = card("BLACK_JUDGE_FIRST", "Phán Xét", CARD_SUBTYPES.ATTACK_NORMAL);
  firstBlackJudge.suit = "Club";
  state._deck = [firstBlackJudge];

  assert.equal(handlePlayCard(state, 2, "TRAPPED_SLASH_FIRST", 1).success, true);
  assert.equal(state.players[1].hp, 3);
  assert.equal(state.players[1].judgements.length, 0);
  assert.match(state.actionHistory.findLast((action) => /Bãi Cọc/.test(action.description || ""))?.description || "", /Bãi Cọc rời đi sau phán xét/);
}

{
  const state = freshState();
  const trap = card("TRAP_RED", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL);
  trap.attachedBySeat = 1;
  state.players[1].judgements.push(trap);
  state.turnSeat = 2;
  put(state, 2, card("TRAPPED_SLASH_RED", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  const redJudge = card("RED_JUDGE", "Phán Xét", CARD_SUBTYPES.ATTACK_NORMAL);
  redJudge.suit = "Diamond";
  state._deck = [redJudge];
  assert.equal(handlePlayCard(state, 2, "TRAPPED_SLASH_RED", 1).success, true);
  assert.equal(state.players[1].judgements.length, 0);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.players[1].hp, 4);
}

{
  const state = freshState();
  put(state, 1, card("HICH", "Hịch Tướng Sĩ", CARD_SUBTYPES.HICH_TUONG_SI, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 1, card("HICH_COST", "Bài bỏ", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 3, card("ALLY_COST", "Bài đồng đội", CARD_SUBTYPES.ATTACK_NORMAL));
  const result = handlePlayCard(state, 1, "HICH", 0, { targetSeats: [3] });
  assert.equal(result.success, true);
  assert.equal(state.phase, "AWAIT_HICH_CASTER_DISCARD");
  assert.equal(handleRespondAction(state, 1, true, "HICH_COST").success, true);
  assert.equal(state.phase, "AWAIT_HICH_TARGET_DISCARD");
  assert.equal(handleRespondAction(state, 3, true, "ALLY_COST").success, true);
  assert.equal(state.players[0].sucSoiTurnsRemaining, 1);
  assert.equal(state.players[2].sucSoiTurnsRemaining, 1);
  assert.equal(sanitizeGameStateForClient(state, 1).players[0].sucSoiTurnsRemaining, 1);

  // Sục Sôi cho phép Trảm không giới hạn trong lượt hiện tại.
  put(state, 1, card("HICH_SLASH_1", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("HICH_SLASH_2", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "HICH_SLASH_1", 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.slashesUsedThisTurn, 1);
  assert.equal(handlePlayCard(state, 1, "HICH_SLASH_2", 2).success, true);
  assert.equal(state.slashesUsedThisTurn, 2);
}

{
  const state = freshState();
  put(state, 1, card("HICH_PASS", "Hịch Tướng Sĩ", CARD_SUBTYPES.HICH_TUONG_SI, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 1, card("HICH_SELF_COST", "Bài bỏ", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 3, card("HICH_TARGET_COST", "Bài đồng đội", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "HICH_PASS", 0, { targetSeats: [3] }).success, true);
  assert.equal(handleRespondAction(state, 1, false, null).success, true);
  assert.equal(state.phase, "AWAIT_HICH_TARGET_DISCARD");
  assert.equal(handleRespondAction(state, 3, false, null).success, true);
  assert.equal(state.players[0].sucSoiTurnsRemaining, 0);
  assert.equal(state.players[2].sucSoiTurnsRemaining, 0);
}

{
  const state = freshState();
  put(state, 1, card("HICH_NO_TARGET", "Hịch Tướng Sĩ", CARD_SUBTYPES.HICH_TUONG_SI, CARD_CATEGORIES.INSTANT_SCROLL));
  const result = handlePlayCard(state, 1, "HICH_NO_TARGET", 0, { targetSeats: [] });
  assert.match(result.error, /đúng 1 người chơi khác còn sống/);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "HICH_NO_TARGET"), true);
}

{
  const state = freshState();
  put(state, 1, card("HICH_MULTIPLE_TARGETS", "Hịch Tướng Sĩ", CARD_SUBTYPES.HICH_TUONG_SI, CARD_CATEGORIES.INSTANT_SCROLL));
  const result = handlePlayCard(state, 1, "HICH_MULTIPLE_TARGETS", 0, { targetSeats: [2, 3] });
  assert.match(result.error, /đúng 1 người chơi khác còn sống/);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "HICH_MULTIPLE_TARGETS"), true);
}

{
  const state = freshState();
  put(state, 1, card("TIDE", "Thủy Triều Rút", CARD_SUBTYPES.THUY_TRIEU_RUT, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 1, card("TIDE_KEPT", "Lá giữ", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("TIDE_GIVEN", "Lá mục tiêu đưa", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "TIDE", 2).success, true);
  assert.equal(state.phase, "AWAIT_THUY_TRIEU_RUT_GIVE");
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(state.players[0].hp, 4);
  assert.equal(state.players[1].hp, 4);
  assert.equal(handleRespondAction(state, 2, true, "TIDE_GIVEN").success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "TIDE_GIVEN"), true);
  assert.equal(state.players[1].hand.some((candidate) => candidate.id === "TIDE_GIVEN"), false);
  assert.equal(state.players[1].hp, 4);
  assert.equal(state.lastAction.type, "THUY_TRIEU_RUT_GIVE");
  assert.match(state.lastAction.description, /Bài Cơ Bản nên không so số bài/);
}

{
  const state = freshState();
  put(state, 1, card("TIDE_EQUAL", "Thủy Triều Rút", CARD_SUBTYPES.THUY_TRIEU_RUT, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("TIDE_EQUAL_GIVEN", "Lá mục tiêu đưa", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("TIDE_EQUAL_KEPT", "Lá mục tiêu giữ", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "TIDE_EQUAL", 2).success, true);
  assert.equal(state.phase, "AWAIT_THUY_TRIEU_RUT_GIVE");
  assert.equal(handleRespondAction(state, 2, true, "TIDE_EQUAL_GIVEN").success, true);
  assert.equal(state.players[0].hp, 4);
  assert.equal(state.players[1].hp, 4);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.lastAction.type, "THUY_TRIEU_RUT_GIVE");
}

{
  const state = freshState();
  put(state, 1, card("TIDE_TARGET_RICH", "Thủy Triều Rút", CARD_SUBTYPES.THUY_TRIEU_RUT, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("TIDE_TARGET_GIVEN", "Lá đối thủ đưa", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("TIDE_TARGET_KEEP", "Lá đối thủ giữ", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("TIDE_TARGET_EXTRA", "Lá đối thủ thêm", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "TIDE_TARGET_RICH", 2).success, true);
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(handleRespondAction(state, 2, true, "TIDE_TARGET_GIVEN").success, true);
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "TIDE_TARGET_GIVEN"), true);
  assert.equal(state.players[0].hp, 4);
  assert.equal(state.players[1].hp, 4);
  assert.equal(state.lastAction.type, "THUY_TRIEU_RUT_GIVE");
  assert.match(state.lastAction.description, /Bài Cơ Bản nên không so số bài/);
}

{
  const state = freshState();
  state.players[0].hp = 1;
  put(state, 1, card("TIDE_NEAR_DEATH", "Thủy Triều Rút", CARD_SUBTYPES.THUY_TRIEU_RUT, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 1, card("TIDE_NEAR_DEATH_KEPT", "Lá giữ", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("TIDE_NEAR_DEATH_RESCUE", "Hủ Rượu", CARD_SUBTYPES.WINE));
  put(state, 2, card("TIDE_NEAR_DEATH_GIVEN", "Trang bị mục tiêu", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT));
  for (const id of ["TIDE_NEAR_DEATH_TARGET_2", "TIDE_NEAR_DEATH_TARGET_3", "TIDE_NEAR_DEATH_TARGET_4", "TIDE_NEAR_DEATH_TARGET_5"]) {
    put(state, 2, card(id, "Bài mục tiêu", CARD_SUBTYPES.ATTACK_NORMAL));
  }
  assert.equal(handlePlayCard(state, 1, "TIDE_NEAR_DEATH", 2).success, true);
  assert.equal(state.phase, "AWAIT_THUY_TRIEU_RUT_GIVE");
  assert.equal(handleRespondAction(state, 2, true, "TIDE_NEAR_DEATH_GIVEN").success, true);
  assert.equal(state.phase, "AWAIT_NEAR_DEATH");
  assert.equal(state.waitingTargetSeat, 1);
  assert.equal(handleRespondAction(state, 1, true, "TIDE_NEAR_DEATH_RESCUE").success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "TIDE_NEAR_DEATH_GIVEN"), true);
}

{
  const state = freshState();
  put(state, 1, card("TIDE_EMPTY_TARGET", "Thủy Triều Rút", CARD_SUBTYPES.THUY_TRIEU_RUT, CARD_CATEGORIES.INSTANT_SCROLL));
  const result = handlePlayCard(state, 1, "TIDE_EMPTY_TARGET", 2);
  assert.match(result.error, /phải có ít nhất 1 lá/);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "TIDE_EMPTY_TARGET"), true);
}

{
	const state = freshState();
	put(state, 1, card("BORROW_NO_WEAPON", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
	put(state, 3, card("BORROW_INVALID_NULLIFY", "Diệu Kế Phá Mưu", CARD_SUBTYPES.FLAWLESS_DEFENSE, CARD_CATEGORIES.INSTANT_SCROLL));
	const result = handlePlayCard(state, 1, "BORROW_NO_WEAPON", 2, { targetSeat2: 4 });
	assert.match(result.error, /chưa trang bị Vũ khí/);
	assert.equal(state.phase, "PLAY");
	assert.equal(state.waitingTargetSeat, 0);
	assert.equal(state.nullifyChain ?? null, null);
	assert.equal(state.players[0].hand.some((candidate) => candidate.id === "BORROW_NO_WEAPON"), true);
	assert.equal(state.players[2].hand.some((candidate) => candidate.id === "BORROW_INVALID_NULLIFY"), true);
}

{
	const state = freshState();
	const weapon = card("BORROW_WEAPON", "Vũ khí thử", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  put(state, 1, card("BORROW", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("BORROW_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.match(handlePlayCard(state, 1, "BORROW", 2).error, /Cần chọn mục tiêu khác/);
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "BORROW"), true);
  assert.equal(handlePlayCard(state, 1, "BORROW", 2, { targetSeat2: 4 }).success, true);
  assert.equal(state.phase, "AWAIT_BORROW_SWORD");
  assert.equal(handleRespondAction(state, 2, true, "BORROW_SLASH").success, true);
  assert.equal(state.activeCard.casterSeat, 2);
  assert.equal(state.waitingTargetSeat, 4);
  assert.equal(handleRespondAction(state, 4, false, null).success, true);
  assert.equal(state.players[3].hp, 3);
}

{
  const state = freshState();
  const weapon = card("BORROW_SELF_WEAPON", "Vũ khí thử", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  put(state, 1, card("BORROW_SELF", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 1, "BORROW_SELF", 2, { targetSeat2: 1 }).success, true);
  assert.equal(state.activeCard.forcedTargetSeat, 1);
}

{
  const state = freshState();
  const weapon = card("BORROW_AI_WEAPON", "Vũ khí AI", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  state.players[1].isAI = true;
  put(state, 1, card("BORROW_AI", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("BORROW_AI_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "BORROW_AI", 2, { targetSeat2: 3 }).success, true);
  assert.equal(handleAIReaction(state, 2).success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.waitingTargetSeat, 3);
}

{
  const state = freshState();
  const weapon = card("BORROW_TIMEOUT_WEAPON", "Vũ khí hết giờ", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  put(state, 1, card("BORROW_TIMEOUT", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 1, "BORROW_TIMEOUT", 2, { targetSeat2: 4 }).success, true);
  state.timerStartAt = Date.now() - 41000;
  assert.equal(tickGameState(state).changed, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "BORROW_TIMEOUT_WEAPON"), true);
}

{
  const state = freshState();
  const weapon = card("BORROW_GIFT_WEAPON", "Vũ khí chuyển giao", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  put(state, 1, card("BORROW_GIFT", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 1, "BORROW_GIFT", 2, { targetSeat2: 4 }).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.players[1].equipments.some((candidate) => candidate.id === "BORROW_GIFT_WEAPON"), false);
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "BORROW_GIFT_WEAPON"), true);
}

{
  const state = freshState();
  const weapon = card("BORROW_SONG_WEAPON", "Song Cung Mường Nhạ", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  put(state, 1, card("BORROW_SONG", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("BORROW_SONG_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("BORROW_SONG_COST_1", "Bài bỏ 1", CARD_SUBTYPES.PEACH));
  put(state, 2, card("BORROW_SONG_COST_2", "Bài bỏ 2", CARD_SUBTYPES.WINE));
  put(state, 4, card("BORROW_SONG_DODGE", "Đỡ", CARD_SUBTYPES.DODGE));
  assert.equal(handlePlayCard(state, 1, "BORROW_SONG", 2, { targetSeat2: 4 }).success, true);
  assert.equal(handleRespondAction(state, 2, true, "BORROW_SONG_SLASH").success, true);
  assert.equal(state.activeCard.targetSeat, 4);
  assert.equal(handleRespondAction(state, 4, true, "BORROW_SONG_DODGE").success, true);
  assert.equal(state.phase, "AWAIT_SONG_CUNG_FOLLOW_UP");
  assert.equal(handleRespondAction(state, 2, true, null, null, ["BORROW_SONG_COST_1", "BORROW_SONG_COST_2"]).success, true);
  assert.equal(state.players[1].hp, 4);
  assert.equal(state.players[3].hp, 3);
  assert.equal(state.actionHistory.some((a) => a.type === "SONG_CUNG_TRIGGERED"), true);
}

{
  const state = freshState();
  const weapon = card("BORROW_SONG_WEAPON2", "Song Cung Mường Nhạ", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  put(state, 1, card("BORROW_SONG2", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("BORROW_SONG_SLASH2", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("BORROW_SONG_COST_1B", "Bài bỏ 1", CARD_SUBTYPES.PEACH));
  put(state, 2, card("BORROW_SONG_COST_2B", "Bài bỏ 2", CARD_SUBTYPES.WINE));
  put(state, 4, card("BORROW_SONG_DODGE2", "Đỡ", CARD_SUBTYPES.DODGE));
  assert.equal(handlePlayCard(state, 1, "BORROW_SONG2", 2, { targetSeat2: 4 }).success, true);
  assert.equal(handleRespondAction(state, 2, true, "BORROW_SONG_SLASH2").success, true);
  assert.equal(handleRespondAction(state, 4, true, "BORROW_SONG_DODGE2").success, true);
  assert.equal(state.phase, "AWAIT_SONG_CUNG_FOLLOW_UP");
  assert.equal(state.lastDelta.type, "SONG_CUNG_PROMPT");
  // Player chooses to skip/pass
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.lastDelta.type, "SONG_CUNG_PASSED");
  assert.equal(state.players[3].hp, 4); // Target took no damage
  assert.equal(state.players[1].hand.length, 2); // Cards kept
}

{
  const state = freshState();
  const weapon = card("SONG_WINE_WEAPON", "Song Cung Mường Nhạ", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[0].equipments.push(weapon);
  put(state, 1, card("SONG_WINE", "Hủ Rượu", CARD_SUBTYPES.WINE));
  put(state, 1, card("SONG_WINE_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("SONG_WINE_COST_1", "Bài bỏ 1", CARD_SUBTYPES.PEACH));
  put(state, 1, card("SONG_WINE_COST_2", "Bài bỏ 2", CARD_SUBTYPES.DODGE));
  put(state, 2, card("SONG_WINE_DODGE", "Đỡ", CARD_SUBTYPES.DODGE));
  assert.equal(handlePlayCard(state, 1, "SONG_WINE", 1).success, true);
  assert.equal(handlePlayCard(state, 1, "SONG_WINE_SLASH", 2).success, true);
  assert.equal(handleRespondAction(state, 2, true, "SONG_WINE_DODGE").success, true);
  assert.equal(state.phase, "AWAIT_SONG_CUNG_FOLLOW_UP");
  assert.equal(handleRespondAction(state, 1, true, null, null, ["SONG_WINE_COST_1", "SONG_WINE_COST_2"]).success, true);
  assert.equal(state.players[1].hp, 2);
  assert.equal(state.lastAction.type, "DAMAGE_TAKEN");
  assert.equal(state.lastAction.damage, 2);
}

{
  const state = freshState();
  const weapon = card("BORROW_ARMOR_WEAPON", "Vũ khí thử", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  state.players[3].equipments.push(card("BORROW_GIAP_DONG", "Giáp Đồng Sơn Vi", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT));
  put(state, 1, card("BORROW_ARMOR", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("BORROW_ARMOR_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "BORROW_ARMOR", 2, { targetSeat2: 4 }).success, true);
  assert.equal(handleRespondAction(state, 2, true, "BORROW_ARMOR_SLASH").success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[3].hp, 4);
}

{
  const state = freshState();
  const weapon = card("BORROW_THUAN_WEAPON", "Kiếm Thuận Thiên", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  state.players[3].equipments.push(card("BORROW_THUAN_GIAP_DONG", "Giáp Đồng Sơn Vi", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT));
  put(state, 1, card("BORROW_THUAN", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("BORROW_THUAN_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "BORROW_THUAN", 2, { targetSeat2: 4 }).success, true);
  assert.equal(handleRespondAction(state, 2, true, "BORROW_THUAN_SLASH").success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(handleRespondAction(state, 4, false, null).success, true);
  assert.equal(state.players[3].hp, 3);
}

{
  const state = freshState();
  const weapon = card("BORROW_NAM_SON", "Trường Đao Nam Sơn", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  put(state, 1, card("NORMAL_SLASH_BEFORE_BORROW", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("BORROW_NAM_SON_CARD", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("BORROW_NAM_SON_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 4, card("BORROW_NAM_SON_DODGE", "Đỡ", CARD_SUBTYPES.DODGE));
  assert.equal(handlePlayCard(state, 1, "NORMAL_SLASH_BEFORE_BORROW", 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.slashesUsedThisTurn, 1);
  assert.equal(handlePlayCard(state, 1, "BORROW_NAM_SON_CARD", 2, { targetSeat2: 4 }).success, true);
  assert.equal(handleRespondAction(state, 2, true, "BORROW_NAM_SON_SLASH").success, true);
  assert.equal(handleRespondAction(state, 4, true, "BORROW_NAM_SON_DODGE").success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.slashesUsedThisTurn, 1);
}

{
  const state = freshState();
  const weapon = card("BORROW_BAI_COC_WEAPON", "Vũ khí thử", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  state.players[1].equipments.push(weapon);
  const trap = card("BORROW_BAI_COC", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL);
  trap.attachedBySeat = 1;
  state.players[1].judgements.push(trap);
  state._deck = [card("BORROW_BAI_COC_RED", "Phán Xét", CARD_SUBTYPES.ATTACK_NORMAL)];
  put(state, 1, card("BORROW_BAI_COC_CARD", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 2, card("BORROW_BAI_COC_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "BORROW_BAI_COC_CARD", 2, { targetSeat2: 4 }).success, true);
  assert.equal(handleRespondAction(state, 2, true, "BORROW_BAI_COC_SLASH").success, true);
  assert.equal(state.players[1].judgements.length, 0);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.waitingTargetSeat, 4);
}

{
  const state = freshState();
  put(state, 1, card("CHAIN", "Xích Tâm Tỏa", CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL));
  const result = handlePlayCard(state, 1, "CHAIN", 2, { targetSeats: [2, 4] });
  assert.equal(result.success, true);
  assert.equal(state.players.filter((player) => player.isChained).length, 2);
  assert.deepEqual(state.lastDelta.targetSeats, [2, 4]);
  assert.deepEqual(sanitizeGameStateForClient(state, 3).delta.targetSeats, [2, 4]);
}

{
  const state = freshState();
  put(state, 1, card("CHAIN_RECAST", "Xích Tâm Tỏa", CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL));
  state._deck = [card("CHAIN_RECAST_DRAW", "Lá rút sau đổi", CARD_SUBTYPES.ATTACK_NORMAL)];
  const noTargetResult = handlePlayCard(state, 1, "CHAIN_RECAST", 0, { targetSeats: [] });
  assert.match(noTargetResult.error, /chọn ít nhất 1 mục tiêu.*Đổi lá/);
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "CHAIN_RECAST"), true);
  assert.equal(handlePlayCard(state, 1, "CHAIN_RECAST", 0, { recast: true }).success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "CHAIN_RECAST"), false);
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "CHAIN_RECAST_DRAW"), true);
  assert.equal(state.players.some((player) => player.isChained), false);
  assert.equal(state.lastAction.type, "RECAST_IRON_CHAIN");
}

{
  const state = freshState();
  const thuanThien = card("THUAN_AOE", "Kiếm Thuận Thiên", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  thuanThien.range = 2;
  state.players[0].equipments.push(thuanThien);
  state.players[1].equipments.push(card("AO_BAO_AOE", "Áo Bào Hoàng Tộc", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT));
  state.players[1].aoBaoCharges = 2;
  put(state, 1, card("GIAC_TOI_THUAN", "Giặc Tới", CARD_SUBTYPES.BARBARIAN_INVASION, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 1, "GIAC_TOI_THUAN").success, true);
  assert.equal(state.phase, "AWAIT_AOE");
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.players[1].hp, 4);
  assert.equal(state.players[1].aoBaoCharges, 1);
}

{
  const state = freshState();
  put(state, 1, card("DIRECT_NULLIFY", "Diệu Kế Phá Mưu", CARD_SUBTYPES.FLAWLESS_DEFENSE, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.match(handlePlayCard(state, 1, "DIRECT_NULLIFY", 2).error, /lá bài phản ứng/);
  assert.equal(state.players[0].hand.some((candidate) => candidate.id === "DIRECT_NULLIFY"), true);
}

{
  const state = freshState();
  state.players[0].equipments.push(card("DRUM", "Trống Đồng Đông Sơn", CARD_SUBTYPES.BRONZE_DRUM, CARD_CATEGORIES.EQUIPMENT));
  put(state, 2, card("DRUM_TARGET", "Bài mục tiêu", CARD_SUBTYPES.ATTACK_NORMAL));
  const result = handleUseSkill(state, 1, "Điểm Trống", 2);
  assert.equal(result.success, true);
  assert.equal(state.phase, "AWAIT_DRUM_CHOICE");
  assert.equal(handleRespondAction(state, 2, true, "DRUM_TARGET").success, true);
  assert.equal(state.players[1].hand.length, 0);
}

{
  const state = freshState();
  state.players[0].equipments.push(card("DRUM_REVEAL", "Trống Đồng Đông Sơn", CARD_SUBTYPES.BRONZE_DRUM, CARD_CATEGORIES.EQUIPMENT));
  put(state, 2, card("DRUM_SECRET", "Bài bí mật", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handleUseSkill(state, 1, "Điểm Trống", 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(sanitizeGameStateForClient(state, 1).drumReveal.cards[0].id, "DRUM_SECRET");
  assert.equal(sanitizeGameStateForClient(state, 2).drumReveal, null);
  assert.equal(handleEndTurn(state, 1).success, true);
  assert.equal(state.drumReveal, null);
}

assert.equal(createDeck80().length, 104);
assert.equal(createDeck150().length, 168);
for (const card of [...createDeck80(), ...createDeck150()]) {
  assert.notEqual(getCardRule(card).id, "unknown", `Thiếu rule registry cho ${card.id}`);
}

{
  const state = freshState();
  put(state, 1, card("DELAYED", "Cắt Đường Lương", CARD_SUBTYPES.SUPPLY_SHORTAGE, CARD_CATEGORIES.DELAYED_SCROLL));
  put(state, 2, card("NULLIFY", "Diệu Kế Phá Mưu", CARD_SUBTYPES.FLAWLESS_DEFENSE, CARD_CATEGORIES.INSTANT_SCROLL));
  const result = handlePlayCard(state, 1, "DELAYED", 2);
  assert.equal(result.success, true);
  assert.equal(state.players[1].judgements.length, 1);
  assert.equal(state.phase, "PLAY");
  assert.equal(handleEndTurn(state, 1).success, true);
  assert.equal(state.phase, "AWAIT_NULLIFY");
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.phase, "AWAIT_JUDGEMENT");
  assert.ok(state.pendingJudgement);
}

{
  const state = freshState();
  put(state, 1, card("FLOOD", "Đại Hồng Thủy", CARD_SUBTYPES.DAI_HONG_THUY, CARD_CATEGORIES.DELAYED_SCROLL));
  assert.equal(handlePlayCard(state, 1, "FLOOD").success, true);
  assert.equal(state.players[0].judgements[0].name, "Đại Hồng Thủy");
  assert.equal(handleEndTurn(state, 1).success, true);
  assert.equal(handleEndTurn(state, 2).success, true);
  assert.equal(handleEndTurn(state, 3).success, true);
  state._deck = [card("FLOOD_JUDGE", "Phán Xét", CARD_SUBTYPES.ATTACK_NORMAL)];
  state._deck[0].suit = "Spade";
  state._deck[0].rank = 2;
  for (const player of state.players) player.hand = [];
  state.players[0].isChained = true;
  state.players[2].isChained = true;
  assert.equal(handleEndTurn(state, 4).success, true);
  assert.equal(state.phase, "AWAIT_JUDGEMENT");
  assert.equal(state.pendingJudgement.actionType, "DAI_HONG_THUY_HIT");
  state.timerStartAt = Date.now() - 4_000;
  assert.equal(tickGameState(state).changed, true);
  assert.deepEqual(state.players.map((player) => player.hp), [1, 4, 1, 4]);
  assert.equal(state.players.some((player) => player.isChained), false);
  assert.equal(state.actionHistory.some((action) => action.type === "DAI_HONG_THUY_HIT" && action.element === "WATER"), true);
  assert.equal(state.actionHistory.some((action) => action.type === "DAMAGE_TAKEN" && action.element === "WATER"), true);
}

{
  const state = freshState();
  put(state, 1, card("FLOOD_PASS", "Đại Hồng Thủy", CARD_SUBTYPES.DAI_HONG_THUY, CARD_CATEGORIES.DELAYED_SCROLL));
  assert.equal(handlePlayCard(state, 1, "FLOOD_PASS").success, true);
  assert.equal(handleEndTurn(state, 1).success, true);
  assert.equal(handleEndTurn(state, 2).success, true);
  assert.equal(handleEndTurn(state, 3).success, true);
  state._deck = [card("FLOOD_PASS_JUDGE", "Phán Xét", CARD_SUBTYPES.ATTACK_NORMAL)];
  state._deck[0].suit = "Heart";
  state._deck[0].rank = 10;
  for (const player of state.players) player.hand = [];
  assert.equal(handleEndTurn(state, 4).success, true);
  assert.equal(state.pendingJudgement.actionType, "DAI_HONG_THUY_PASSED");
  state.timerStartAt = Date.now() - 4_000;
  assert.equal(tickGameState(state).changed, true);
  assert.equal(state.players[0].judgements.some((card) => card.id === "FLOOD_PASS"), false);
  assert.equal(state.players[1].judgements.some((card) => card.id === "FLOOD_PASS"), true);
  assert.equal(state.actionHistory.some((action) => action.type === "DAI_HONG_THUY_PASSED"), true);
}

{
  const state = freshState();
  state.players[1].hp = 1;
  put(state, 1, card("SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  const play = handlePlayCard(state, 1, "SLASH", 2);
  assert.equal(play.success, true);
  handleRespondAction(state, 2, false, null);
  assert.equal(state.phase, "AWAIT_NEAR_DEATH");
  assert.equal(state.waitingTargetSeat, 1);
  put(state, 1, card("PEACH", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  assert.equal(handleRespondAction(state, 1, true, "PEACH").success, true);
  assert.equal(state.players[1].hp, 1);
}

{
  const state = freshState();
  state.players[1].heroId = "HERO_6"; // Vũ Thị Thục: Trinh Liệt
  state.players[1].hp = 1;
  put(state, 1, card("TRINH_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("TRINH_STEAL_TARGET", "Lá để Trinh Liệt rút", CARD_SUBTYPES.DODGE));
  put(state, 1, card("TRINH_RESCUE", "Bánh Chưng", CARD_SUBTYPES.PEACH));

  assert.equal(handlePlayCard(state, 1, "TRINH_SLASH", 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.phase, "AWAIT_NEAR_DEATH", "Phải xử lý Cận Tử trước Trinh Liệt");
  assert.notEqual(state.phase, "AWAIT_TARGET_CARD");

  assert.equal(handleRespondAction(state, 1, true, "TRINH_RESCUE").success, true);
  assert.equal(state.players[1].hp, 1);
  assert.equal(state.phase, "AWAIT_TARGET_CARD", "Sau khi cứu sống mới mở Trinh Liệt");
  assert.equal(state.waitingTargetSeat, 2);
}

{
  const state = freshState();
  state.players[1].hp = 1;
  put(state, 1, card("RESCUE_ONE", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  put(state, 1, card("RESCUE_TWO", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  put(state, 2, card("RESCUE_THREE", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  applyDamageToPlayer(state, 2, 3, "test");
  assert.equal(state.players[1].hp, -2);
  assert.equal(hydrateGameState(structuredClone(state)).players[1].hp, -2);
  assert.equal(handleRespondAction(state, 1, true, "RESCUE_ONE").success, true);
  assert.equal(state.players[1].hp, -1);
  assert.equal(state.waitingTargetSeat, 1);
  assert.equal(handleRespondAction(state, 1, true, "RESCUE_TWO").success, true);
  assert.equal(state.players[1].hp, 0);
  assert.equal(state.waitingTargetSeat, 1);
  assert.equal(handleRespondAction(state, 1, false, null).success, true);
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(handleRespondAction(state, 2, true, "RESCUE_THREE").success, true);
  assert.equal(state.players[1].hp, 1);
  assert.equal(state.phase, "PLAY");
}

{
  const state = freshState();
  state.players[1].hp = 1;
  state.players[1].isChained = true;
  state.players[3].isChained = true;
  put(state, 2, card("CHAIN_PEACH", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  const hit = applyDamageToPlayer(state, 2, 1, "test water", "WATER");
  assert.equal(hit.enteredNearDeath, true);
  assert.deepEqual(state.pendingChainSpread.targetSeats, [4]);
  assert.equal(state.waitingTargetSeat, 1);
  handleRespondAction(state, 1, false, null);
  handleRespondAction(state, 2, true, "CHAIN_PEACH");
  assert.equal(state.players[3].hp, 3);
  assert.equal(state.players[3].isChained, false);
  assert.equal(state.pendingChainSpread, null);
}

{
  const state = freshState();
  state.players[1].isChained = true;
  state.players[3].isChained = true;
  const hit = applyDamageToPlayer(state, 2, 3, "Đại Hồng Thủy", "WATER");
  assert.equal(hit.finalDamage, 3);
  assert.equal(state.players[1].hp, 1);
  assert.equal(state.players[3].hp, 1);
  assert.equal(state.players[1].isChained, false);
  assert.equal(state.players[3].isChained, false);
}

{
  const state = freshState();
  for (const player of state.players) player.isChained = true;
  applyDamageToPlayer(state, 2, 1, "test elemental", "WATER");
  assert.deepEqual(state.pendingChainSpread, null);
  assert.deepEqual(state.players.map((player) => player.hp), [3, 3, 3, 3]);
  assert.equal(state.players.some((player) => player.isChained), false);
}

for (const [subType, name] of [
  [CARD_SUBTYPES.ATTACK_FIRE, "Trảm - Hỏa"],
  [CARD_SUBTYPES.ATTACK_WATER, "Trảm - Thủy"],
]) {
  const state = freshState();
  state.players[1].isChained = true;
  state.players[3].isChained = true;
  put(state, 1, card(`ELEMENT_${subType}`, name, subType));
  assert.equal(handlePlayCard(state, 1, `ELEMENT_${subType}`, 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.players[1].hp, 3);
  assert.equal(state.players[3].hp, 3);
  assert.equal(state.players.some((player) => player.isChained), false);
}

{
  const state = freshState();
  state.players[0].hp = 1;
  state.players[2].hp = 1;
  applyDamageToPlayer(state, 1, 1, "test");
  while (state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }
  applyDamageToPlayer(state, 3, 1, "test");
  while (state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }
  assert.equal(state.status, "FINISHED");
  assert.match(state.lastAction.description, /Đội 2/);
}

{
  const state = freshState();
  state.players[0].hp = 0;
  state.players[0].isAlive = false;
  state.turnSeat = 2;
  state._deck = [
    card("HARVEST_1", "Bài Kho 1", CARD_SUBTYPES.ATTACK_NORMAL),
    card("HARVEST_2", "Bài Kho 2", CARD_SUBTYPES.ATTACK_NORMAL),
    card("HARVEST_3", "Bài Kho 3", CARD_SUBTYPES.ATTACK_NORMAL)
  ];
  put(state, 2, card("HARVEST", "Mở Kho Cứu Tế", CARD_SUBTYPES.HARVEST, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 2, "HARVEST").success, true);
  assert.equal(state.phase, "AWAIT_HARVEST");
  assert.equal(state.waitingTargetSeat, 2);
  assert.deepEqual(state.harvestPool.map((c) => c.id), ["HARVEST_3", "HARVEST_2", "HARVEST_1"]);
  assert.deepEqual(state.harvestDisplayPool.map((c) => c.id), ["HARVEST_3", "HARVEST_2", "HARVEST_1"]);
  assert.equal(handleRespondAction(state, 2, true, "HARVEST_2").success, true);
  assert.equal(state.players[1].hand.at(-1).id, "HARVEST_2");
  assert.deepEqual(state.harvestDisplayPool.map((c) => c.id), ["HARVEST_3", "HARVEST_2", "HARVEST_1"]);
  assert.deepEqual(state.harvestPickedCardIds, ["HARVEST_2"]);
  const harvestView = sanitizeGameStateForClient(state, 2);
  assert.deepEqual(harvestView.harvestDisplayPool.map((c) => c.id), ["HARVEST_3", "HARVEST_2", "HARVEST_1"]);
  assert.deepEqual(harvestView.harvestPickedCardIds, ["HARVEST_2"]);
  assert.equal(state.waitingTargetSeat, 3);
  assert.equal(handleRespondAction(state, 3, true, "HARVEST_1").success, true);
  assert.equal(state.waitingTargetSeat, 4);
  assert.equal(handleRespondAction(state, 4, true, "HARVEST_3").success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.harvestPool.length, 0);
}

{
  const state = freshState();
  state.players[0].hp = 0;
  state.players[0].isAlive = false;
  state.turnSeat = 2;
  state._deck = [
    card("HARVEST_NULL_1", "Bài Kho 1", CARD_SUBTYPES.ATTACK_NORMAL),
    card("HARVEST_NULL_2", "Bài Kho 2", CARD_SUBTYPES.ATTACK_NORMAL),
    card("HARVEST_NULL_3", "Bài Kho 3", CARD_SUBTYPES.ATTACK_NORMAL)
  ];
  put(state, 2, card("HARVEST_NULL", "Mở Kho Cứu Tế", CARD_SUBTYPES.HARVEST, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 4, card("NULLIFY_HARVEST", "Diệu Kế Phá Mưu", CARD_SUBTYPES.FLAWLESS_DEFENSE, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 2, "HARVEST_NULL").success, true);
  assert.equal(state.phase, "AWAIT_NULLIFY");
  assert.equal(state.waitingTargetSeat, 4);
  assert.equal(sanitizeGameStateForClient(state, 1).waitingTargetSeat, 0);
  assert.equal(sanitizeGameStateForClient(state, 4).waitingTargetSeat, 4);
  assert.equal(sanitizeGameStateForClient(state, 1).nullifyChain.querySeats, undefined);
  assert.match(sanitizeGameStateForClient(state, 1).lastAction.description, /một người chơi/i);
  assert.equal(handleRespondAction(state, 4, true, "NULLIFY_HARVEST").success, true);
  assert.equal(state.phase, "AWAIT_HARVEST");
  assert.equal(state.waitingTargetSeat, 3);
  assert.equal(state.players[1].hand.some((c) => c.id.startsWith("HARVEST_NULL_")), false);
  const nullifyPlayedView = sanitizeGameStateForClient(state, 1);
  const nullifyPlayedAction = nullifyPlayedView.actionHistory.find((action) => action.type === "NULLIFY_PLAYED");
  assert.ok(nullifyPlayedAction, "Diệu Kế response must remain in public action history");
  assert.equal(nullifyPlayedAction.casterSeat, 4, "Diệu Kế caster must be public after the card is played");
  assert.equal(nullifyPlayedAction.card.name, "Diệu Kế Phá Mưu", "Diệu Kế card must reach clients for the showcase");
}

{
  const state = freshState();
  state._deck = [
    card("AOE_1", "Bài AOE 1", CARD_SUBTYPES.ATTACK_NORMAL),
    card("AOE_2", "Bài AOE 2", CARD_SUBTYPES.ATTACK_NORMAL),
    card("AOE_3", "Bài AOE 3", CARD_SUBTYPES.ATTACK_NORMAL),
    card("AOE_NULL_JUDGE", "Phán Xét", CARD_SUBTYPES.ATTACK_NORMAL)
  ];
  put(state, 1, card("AOE", "Mưa Tên Liên Châu", CARD_SUBTYPES.ARROW_RAIN, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 4, card("NULLIFY_AOE", "Diệu Kế Phá Mưu", CARD_SUBTYPES.FLAWLESS_DEFENSE, CARD_CATEGORIES.INSTANT_SCROLL));
  assert.equal(handlePlayCard(state, 1, "AOE").success, true);
  assert.equal(state.phase, "AWAIT_NULLIFY");
  assert.equal(state.waitingTargetSeat, 4);
  assert.equal(handleRespondAction(state, 4, true, "NULLIFY_AOE").success, true);
  assert.equal(state.phase, "AWAIT_AOE");
  assert.equal(state.waitingTargetSeat, 3);
  assert.equal(state.players[1].hp, 4);
  assert.equal(handleRespondAction(state, 3, false, null).success, true);
  assert.equal(state.players[2].hp, 3);
  assert.equal(handleRespondAction(state, 4, false, null).success, true);
  assert.equal(state.players[3].hp, 3);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hp, 4);
}

{
  // Thương Ngâu Lãng Bạc: Trảm trúng phải cho người đánh chọn hủy bài tay hoặc trang bị.
  const state = freshState();
  state.players[0].equipments.push(card("THUONG_NGAU", "Thương Ngâu Lãng Bạc", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT));
  put(state, 2, card("THUONG_TARGET_HAND", "Bài mục tiêu", CARD_SUBTYPES.ATTACK_NORMAL));
  state.phase = "AWAIT_SLASH_DEFENSE";
  state.waitingTargetSeat = 2;
  state.activeCard = { casterSeat: 1, cardName: "Trảm", damage: 1 };

  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.waitingTargetSeat, 1);
  assert.equal(state.targetCardSelection.effectType, "THUONG_NGAU");
  assert.equal(state.targetCardSelection.options.some((option) => option.token === "HAND:0"), true);
}

{
  // Bỏ từng đợt vẫn phải giữ nguyên lượt cho tới khi số bài trên tay không vượt máu.
  const state = freshState();
  state.players[0].hp = 2;
  for (const id of ["DISCARD_1", "DISCARD_2", "DISCARD_3", "DISCARD_4", "DISCARD_5"]) {
    put(state, 1, card(id, "Bài bỏ", CARD_SUBTYPES.ATTACK_NORMAL));
  }
  assert.equal(handleEndTurn(state, 1).success, true);
  assert.equal(state.phase, "DISCARD");
  assert.equal(handleDiscardCards(state, 1, ["DISCARD_1"]).success, true);
  assert.equal(state.phase, "DISCARD");
  assert.equal(state.turnSeat, 1);
  assert.match(handleEndTurn(state, 1).error, /bỏ đủ bài thừa/);
  assert.equal(state.phase, "DISCARD");
  assert.equal(handleDiscardCards(state, 1, ["DISCARD_2", "DISCARD_3"]).success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.turnSeat, 2);
}

{
  // Test Trống Đồng Đông Sơn: Điểm Trống
  const state = freshState();
  state.players[0].equipments.push(card("BRONZE_DRUM_1", "Trống Đồng Đông Sơn", CARD_SUBTYPES.BRONZE_DRUM, CARD_CATEGORIES.EQUIPMENT));
  put(state, 2, card("TARGET_HAND_1", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("TARGET_HAND_2", "Đỡ", CARD_SUBTYPES.DODGE));

  // 1. Dùng Điểm Trống lên Ghế 2
  const useRes = handleUseSkill(state, 1, "Điểm Trống", 2);
  assert.equal(useRes.success, true);
  assert.equal(state.phase, "AWAIT_DRUM_CHOICE");
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(state.drumSelection.ownerSeat, 1);
  assert.equal(state.drumSelection.targetSeat, 2);

  // 2. Ghế 2 chọn BỎ 1 LÁ (accepted = true, cardId = TARGET_HAND_1)
  const discardRes = handleRespondAction(state, 2, true, "TARGET_HAND_1");
  assert.equal(discardRes.success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[1].hand.length, 1);
  assert.equal(state.players[1].hand[0].id, "TARGET_HAND_2");

  // 3. Điểm Trống chỉ được dùng một lần trong lượt hiện tại.
  const useRes2 = handleUseSkill(state, 1, "Điểm Trống", 2);
  assert.match(useRes2.error, /1 lần mỗi lượt/);

  // Sang lượt mới rồi kiểm tra lựa chọn LỘ BÀI (accepted = false).
  state.players[0].usedSkills = {};
  const useRes3 = handleUseSkill(state, 1, "Điểm Trống", 2);
  assert.equal(useRes3.success, true);
  assert.equal(state.phase, "AWAIT_DRUM_CHOICE");
  const revealRes = handleRespondAction(state, 2, false, null);
  assert.equal(revealRes.success, true);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.drumReveal.viewerSeat, 1);
  assert.equal(state.drumReveal.targetSeat, 2);
  assert.equal(state.drumReveal.cards.length, 1);
  assert.equal(state.drumReveal.cards[0].id, "TARGET_HAND_2");

  // Client sanitizer: chỉ viewerSeat 1 mới thấy cards trong drumReveal, viewerSeat 3 thấy null
  assert.equal(sanitizeGameStateForClient(state, 1).drumReveal.cards.length, 1);
  assert.equal(sanitizeGameStateForClient(state, 3).drumReveal, null);
}

{
  // Test Bãi Cọc Bạch Đằng: Phán xét Đỏ (An toàn) vs Đen (Sập bẫy)
  const state = freshState();
  const trapCard = card("TRAP_1", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL);
  state.players[0].judgements.push(trapCard);
  put(state, 1, card("SLASH_1", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));

  // Đặt bài phán xét trong deck là ĐỎ (Heart)
  state._deck = [{ id: "JUDGE_RED", name: "Bài Đỏ", suit: "Heart", rank: 8, subType: 0 }];
  const playRes = handlePlayCard(state, 1, "SLASH_1", 2);
  assert.equal(playRes.success, true);
  assert.equal(state.players[0].judgements.length, 0);
  assert.equal(playRes.state.lastDelta.baiCocJudgeCard?.suit, "Heart");
  assert.equal(playRes.state.lastDelta.type, "PLAY_SLASH");

  // Thử biên 4: bài Đỏ vẫn thất bại
  const stateBlack = freshState();
  stateBlack.players[0].judgements.push(trapCard);
  put(stateBlack, 1, card("SLASH_2", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  stateBlack._deck = [{ id: "JUDGE_BLACK", name: "Bài Đen", suit: "Spade", rank: 5, subType: 0 }];
  const playResBlack = handlePlayCard(stateBlack, 1, "SLASH_2", 2);
  assert.equal(playResBlack.success, true);
  assert.equal(stateBlack.players[0].hp, 3);
  assert.equal(stateBlack.actionHistory.some((a) => a.type === "BAI_COC_BACH_DANG_TRIGGERED"), true);
  assert.equal(stateBlack.lastDelta.type, "BAI_COC_BACH_DANG_TRIGGERED");
  assert.equal(stateBlack.lastDelta.judgeCard?.rank, 4);
  assert.equal(stateBlack.lastDelta.playerDeltas[0].hp, 3);

  // Thử trường hợp Chiến Mã: ĐỎ trang bị thành công và gỡ Bãi Cọc
  const stateHorseRed = freshState();
  stateHorseRed.players[0].judgements.push(trapCard);
  put(stateHorseRed, 1, card("HORSE_RED", "Voi Chiến Đại Việt", CARD_SUBTYPES.DEFENSIVE_HORSE, CARD_CATEGORIES.EQUIPMENT));
  stateHorseRed._deck = [{ id: "JUDGE_HORSE_RED", name: "Bài Đỏ", suit: "Diamond", rank: 7, subType: 0 }];
  const playHorseRed = handlePlayCard(stateHorseRed, 1, "HORSE_RED", 1);
  assert.equal(playHorseRed.success, true);
  assert.equal(stateHorseRed.players[0].judgements.length, 0);
  assert.equal(stateHorseRed.players[0].equipments.some((e) => e.subType === CARD_SUBTYPES.DEFENSIVE_HORSE), true);
  assert.equal(stateHorseRed.lastDelta.type, "EQUIP");
  assert.equal(stateHorseRed.lastDelta.baiCocJudgeCard?.suit, "Diamond");

  // Thử trường hợp Chiến Mã: ĐEN bị hủy hành động và chịu 1 sát thương
  const stateHorseBlack = freshState();
  stateHorseBlack.players[0].judgements.push(trapCard);
  put(stateHorseBlack, 1, card("HORSE_BLACK", "Ngựa Trắng Thuần Nông", CARD_SUBTYPES.OFFENSIVE_HORSE, CARD_CATEGORIES.EQUIPMENT));
  stateHorseBlack._deck = [{ id: "JUDGE_HORSE_BLACK", name: "Bài Đen", suit: "Club", rank: 4, subType: 0 }];
  const playHorseBlack = handlePlayCard(stateHorseBlack, 1, "HORSE_BLACK", 1);
  assert.equal(playHorseBlack.success, true);
  assert.equal(stateHorseBlack.players[0].hp, 3);
  assert.equal(stateHorseBlack.players[0].equipments.some((e) => e.subType === CARD_SUBTYPES.OFFENSIVE_HORSE), false);
  assert.equal(stateHorseBlack.lastDelta.type, "BAI_COC_BACH_DANG_TRIGGERED");
  assert.equal(stateHorseBlack.lastDelta.judgeCard?.suit, "Club");
}

{
  // Test Khiên Mây Bện: phán xét >4 thành công, <=4 thất bại (không theo màu)
  const state = freshState();
  const kmCard = card("KM_1", "Khiên Mây Bện", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT);
  state.players[1].equipments.push(kmCard);
  state.phase = "AWAIT_SLASH_DEFENSE";
  state.waitingTargetSeat = 2;
  state.activeCard = { casterSeat: 1, cardName: "Trảm", suit: "Spade", rank: 7 };
  state._deck.push({ id: "JUDGE_5", name: "Bài Đen 5", suit: "Spade", rank: 5 });
  const redRes = handleRespondAction(state, 2, true, "KHIEN_MAY");
  assert.equal(redRes.success, true);
  assert.equal(state.lastAction.type, "KHIEN_MAY_SUCCESS");
  assert.equal(state.lastAction.judgeCard?.rank, 5);
  assert.equal(state.lastDelta.type, "KHIEN_MAY_SUCCESS");
  assert.equal(state.lastDelta.judgeCard?.rank, 5);
  assert.equal(state.phase, "PLAY");

  // Thử biên 4: bài Đỏ vẫn thất bại
  const stateBlack = freshState();
  stateBlack.players[1].equipments.push(kmCard);
  stateBlack.phase = "AWAIT_SLASH_DEFENSE";
  stateBlack.waitingTargetSeat = 2;
  stateBlack.activeCard = { casterSeat: 1, cardName: "Trảm", suit: "Spade", rank: 7 };
  stateBlack._deck.push({ id: "JUDGE_4", name: "Bài Đỏ 4", suit: "Heart", rank: 4 });
  const blackRes = handleRespondAction(stateBlack, 2, true, "KHIEN_MAY");
  assert.equal(blackRes.success, true);
  assert.equal(stateBlack.lastAction.type, "KHIEN_MAY_FAILED");
  assert.equal(stateBlack.lastAction.judgeCard?.rank, 4);
  assert.equal(stateBlack.lastDelta.type, "KHIEN_MAY_FAILED");
  assert.equal(stateBlack.lastDelta.judgeCard?.rank, 4);
  assert.equal(stateBlack.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(stateBlack.activeCard.khienMayFailedSeats?.includes(2), true);
}

{
  // Test: Uất Khí AI reaction and timeout decline
  const state = freshState();
  state.players[1].heroId = 3; // Thi Sách (Seat 2)
  state.players[1].hichNghiaLost = true;
  state.players[1].isAI = true;
  state.players[1].hp = 1;
  state.players[3].hp = 2; // Ally Seat 4
  const allyHandBefore = state.players[3].hand.length;

  applyDamageToPlayer(state, 2, 1, "Sát thương chí mạng");
  while (state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }

  assert.equal(state.phase, "AWAIT_UAT_KHI_TARGET");
  assert.equal(state.waitingTargetSeat, 2);

  // AI reacts automatically after elapsed time
  state.timerStartAt = Date.now() - 3_000;
  tickGameState(state);

  // AI selected living ally (Seat 4), healed 1 HP and drew 2 cards, then finished
  assert.equal(state.players[3].hp, 3);
  assert.equal(state.players[3].hand.length, allyHandBefore + 2);
  assert.equal(state.phase, "PLAY");
  assert.equal(state.uatKhiPending, null);

  // Test timeout decline
  const state2 = freshState();
  state2.players[1].heroId = 3; // Thi Sách
  state2.players[1].hichNghiaLost = true;
  state2.players[1].hp = 1;
  applyDamageToPlayer(state2, 2, 1, "Sát thương chí mạng");
  while (state2.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state2, state2.waitingTargetSeat, false, null);
  }
  assert.equal(state2.phase, "AWAIT_UAT_KHI_TARGET");
  state2.timerStartAt = Date.now() - 41_000;
  tickGameState(state2);
  assert.equal(state2.phase, "PLAY");
  assert.equal(state2.uatKhiPending, null);
}

{
  const state = freshState();
  state.players[0].heroId = 5; // Thánh Thiên
  state.players[0].hp = 2;
  put(state, 1, card("DUNG_NU_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("DUNG_NU_DODGE_1", "Đỡ", CARD_SUBTYPES.DODGE));
  put(state, 2, card("DUNG_NU_DODGE_2", "Đỡ", CARD_SUBTYPES.DODGE));
  assert.equal(handlePlayCard(state, 1, "DUNG_NU_SLASH", 2).success, true);
  assert.equal(state.activeCard.requiredDodgeCount, 2);
  assert.equal(handleRespondAction(state, 2, true, "DUNG_NU_DODGE_1").success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(handleRespondAction(state, 2, true, "DUNG_NU_DODGE_2").success, true);
  assert.equal(state.players[1].hp, 4);
}

{
  const state = freshState();
  state.players[1].heroId = 5; // Thánh Thiên
  put(state, 1, card("THU_MUC_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, { ...card("THU_MUC_RED", "Bài Đỏ", CARD_SUBTYPES.PEACH), suit: "Heart" });
  assert.equal(handlePlayCard(state, 1, "THU_MUC_SLASH", 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.phase, "AWAIT_THU_MUC");
  assert.equal(handleRespondAction(state, 2, true, "THU_MUC_RED").success, true);
  assert.equal(state.players[1].hp, 4);
}

{
  const state = freshState();
  state.players[1].heroId = 5; // Thánh Thiên
  put(state, 1, card("THU_MUC_SLASH_WHITE", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, { ...card("THU_MUC_WHITE", "Bài Trắng", CARD_SUBTYPES.DODGE), suit: "Diamond" });
  assert.equal(handlePlayCard(state, 1, "THU_MUC_SLASH_WHITE", 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.phase, "AWAIT_THU_MUC");
  assert.equal(handleRespondAction(state, 2, true, "THU_MUC_WHITE").success, true);
  assert.equal(state.players[1].hp, 4);
}

{
  const state = freshState();
  state.players[1].heroId = 5; // Thánh Thiên
  put(state, 1, card("THU_MUC_SLASH_BLACK", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, { ...card("THU_MUC_BLACK", "Bài Đen", CARD_SUBTYPES.SLASH), suit: "Spade" });
  assert.equal(handlePlayCard(state, 1, "THU_MUC_SLASH_BLACK", 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  // Black card does not trigger AWAIT_THU_MUC
  assert.notEqual(state.phase, "AWAIT_THU_MUC");
}

{
  const state = freshState();
  state.players[0].heroId = 6; // Vũ Thị Thục
  put(state, 1, card("BAT_NA_BASIC", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  assert.equal(handleUseSkill(state, 1, "Bát Nạ", 2, "BAT_NA_BASIC").success, true);
  assert.equal(state.activeCard.countsTowardTurnSlashLimit, false);
  assert.equal(state.slashesUsedThisTurn, 0);
}

{
  const state = freshState();
  state.players[1].heroId = 6; // Vũ Thị Thục
  state.players[0].equipments.push(card("TRINH_LIET_EQUIP", "Kiếm", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT));
  put(state, 1, card("TRINH_LIET_SLASH", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "TRINH_LIET_SLASH", 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(handleRespondAction(state, 2, true, "EQUIPMENT:TRINH_LIET_EQUIP").success, true);
  assert.equal(state.players[1].hand.some((c) => c.id === "TRINH_LIET_EQUIP"), true);
}

{
  const state = freshState();
  state.players[2].heroId = 8; // Triệu Quốc Đạt
  state.activeCard = { casterSeat: 1 };
  const sourceCards = state.players[0].hand.length;
  const ownerCards = state.players[2].hand.length;
  applyDamageToPlayer(state, 2, 1, "Trảm", "NORMAL", true);
  assert.equal(state.phase, "AWAIT_KHOI_BINH");
  // Set deck: Attacker draws first (popped from end), then Triệu Quốc Đạt draws Spade (Black) and stops
  state._deck = [
    { id: "KB_STOP_TQD", name: "Đỡ", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "KB_ATTACKER", name: "Trảm", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  assert.equal(handleRespondAction(state, 3, true, null).success, true);
  assert.equal(state.players[0].hand.length, sourceCards + 1);
  assert.equal(state.players[2].hand.length, ownerCards + 1);
}

{
  const state = freshState();
  state.players[1].heroId = 8; // Triệu Quốc Đạt
  put(state, 2, card("HUYNH_TRUONG_GIVE", "Bài đưa", CARD_SUBTYPES.PEACH));
  applyDamageToPlayer(state, 2, 1, "Kiểm thử");
  assert.equal(state.phase, "AWAIT_HUYNH_TRUONG");
  const ownerCards = state.players[1].hand.length;
  assert.equal(handleUseSkill(state, 2, "Huynh Trưởng", 3, "HUYNH_TRUONG_GIVE").success, true);
  assert.equal(state.players[2].hand.some((c) => c.id === "HUYNH_TRUONG_GIVE"), true);
  // Huynh Trưởng: gives 1 card (-1), draws 2 cards (+2) => net +1 card
  assert.equal(state.players[1].hand.length, ownerCards + 1);
}

{
  // 1. Cao Lỗ (#1) - Chế Nỏ: converts any black card (Spade or Đen) into Nỏ Thần Kim Quy
  const state = freshState();
  state.players[0].heroId = 1;
  state.players[0].hand = [
    { id: "CN_SPADE", name: "Đỡ", suit: "Spade", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE, desc: "test" },
    { id: "CN_DEN", name: "Bánh Chưng", suit: "đen", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH, desc: "test" },
    { id: "CN_RED", name: "Trảm - Hỏa", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_FIRE, desc: "test" }
  ];
  handleToggleSkill(state, 1, "Chế Nỏ");
  assert.equal(state.players[0].hand[0].name, "Nỏ Thần Kim Quy");
  assert.equal(state.players[0].hand[0].subType, CARD_SUBTYPES.WEAPON);
  assert.equal(state.players[0].hand[1].name, "Nỏ Thần Kim Quy");
  assert.equal(state.players[0].hand[1].subType, CARD_SUBTYPES.WEAPON);
  assert.equal(state.players[0].hand[2].name, "Trảm - Hỏa");
}

{
  // 2. Phạm Tu (#13) - Trấn Nam: Black or Yellow Normal Slash cannot be Dodged
  const state = freshState();
  state.players[0].heroId = 13; // Phạm Tu
  state.players[1].hp = 4;
  // Yellow normal slash (Club): Unavoidable, cannot be dodged
  put(state, 1, {
    id: "YELLOW_SLASH",
    name: "Trảm Thường",
    suit: "Club",
    rank: 7,
    category: CARD_CATEGORIES.BASIC,
    subType: CARD_SUBTYPES.ATTACK_NORMAL
  });
  const resYellow = handlePlayCard(state, 1, "YELLOW_SLASH", 2);
  assert.equal(resYellow.success, true);
  assert.equal(state.players[1].hp, 3, "Target takes direct damage because slash cannot be dodged");
  assert.equal(state.actionHistory.some((a) => a.type === "SLASH_ATTACK_UNAVOIDABLE" && a.skillActivations?.some((s) => s.name === "Trấn Nam")), true);

  // Red normal slash (Heart): CAN be dodged -> enters AWAIT_SLASH_DEFENSE
  const stateRed = freshState();
  stateRed.players[0].heroId = 13;
  stateRed.players[1].hp = 4;
  put(stateRed, 1, {
    id: "RED_SLASH",
    name: "Trảm Thường",
    suit: "Heart",
    rank: 7,
    category: CARD_CATEGORIES.BASIC,
    subType: CARD_SUBTYPES.ATTACK_NORMAL
  });
  const resRed = handlePlayCard(stateRed, 1, "RED_SLASH", 2);
  assert.equal(resRed.success, true);
  assert.equal(stateRed.phase, "AWAIT_SLASH_DEFENSE", "Red normal slash can be dodged");
  assert.equal(stateRed.waitingTargetSeat, 2);
}

{
  // 3. Khúc Thừa Dụ (#18) - Khoan Giản: Hand limit +X and draw X cards (X = ceil(equipments / 2))
  const state = freshState();
  state.players[0].heroId = 18;
  state.players[0].hp = 3;
  // 0 equipments: X = 0 -> no hand-limit bonus
  assert.equal(getHandLimit(state.players[0]), 3);

  // 1 equipment: X = 1 -> limit += 1 -> 3 + 1 = 4
  state.players[0].equipments = [{ id: "EQ1", name: "Vũ khí", subType: CARD_SUBTYPES.WEAPON }];
  assert.equal(getHandLimit(state.players[0]), 4);

  // 3 equipments: X = 2 -> limit += 2 -> 3 + 2 = 5
  state.players[0].equipments = [
    { id: "EQ1", name: "Vũ khí", subType: CARD_SUBTYPES.WEAPON },
    { id: "EQ2", name: "Giáp", subType: CARD_SUBTYPES.ARMOR },
    { id: "EQ3", name: "Ngựa", subType: CARD_SUBTYPES.OFFENSIVE_HORSE }
  ];
  assert.equal(getHandLimit(state.players[0]), 5);

  // Draw X cards on discard/endTurn
  state.players[0].hand = [card("H1", "Bài", CARD_SUBTYPES.DODGE)];
  handleEndTurn(state, 1);
  assert.equal(state.players[0].hand.length, 3); // 1 + 2 = 3
}

{
  // 4. Mai Thúc Loan (#17) - Vạn An: max 2 uses/turn, any 2 cards, every use draws 1
  const state = freshState();
  state.players[0].heroId = 17;
  state.players[0].hand = [
    { id: "VA_1", name: "Lá 1", suit: "Heart", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH },
    { id: "VA_2", name: "Lá 2", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "VA_3", name: "Lá 3", suit: "Club", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "VA_4", name: "Lá 4", suit: "Diamond", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH },
  ];
  // 1st use: Red + Spade (different colors) on seat 2
  const use1 = handleUseSkill(state, 1, "Vạn An", 2, "VA_1|VA_2");
  assert.equal(use1.success, true);
  assert.equal(state.players[0].hand.length, 3); // 4 - 2 + 1 = 3
  assert.equal(state.players[1].judgements.some((j) => j.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG), true);

  // 2nd use: on seat 3 with remaining cards
  const remainingIds = `${state.players[0].hand[0].id}|${state.players[0].hand[1].id}`;
  const use2 = handleUseSkill(state, 1, "Vạn An", 3, remainingIds);
  assert.equal(use2.success, true);
  assert.equal(state.players[0].hand.length, 2); // 3 - 2 + 1 (lần 2 cũng rút) = 2
  assert.equal(state.players[2].judgements.some((j) => j.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG), true);

  // 3rd use attempt should fail
  put(state, 1, card("EXTRA1", "Extra 1", CARD_SUBTYPES.DODGE));
  put(state, 1, card("EXTRA2", "Extra 2", CARD_SUBTYPES.DODGE));
  const use3 = handleUseSkill(state, 1, "Vạn An", 4, `${state.players[0].hand[0].id}|${state.players[0].hand[1].id}`);
  assert.equal(use3.error, "Vạn An chỉ dùng tối đa 2 lần mỗi lượt");
}

{
  // 5. Dương Đình Nghệ (#20) - Nghĩa Tử & Dưỡng Binh
  const state = freshState();
  state.players[0].heroId = 20; // Dương Đình Nghệ
  state.players[0].hp = 4;
  put(state, 1, card("NGHIA_TU_HAND", "Lá hy sinh", CARD_SUBTYPES.PEACH));
  // Player 2 takes damage
  applyDamageToPlayer(state, 2, 1, "Trảm");
  assert.equal(state.phase, "AWAIT_NGHIA_TU");
  // Player 1 uses Nghĩa Tử
  const res = handleRespondAction(state, 1, true, "NGHIA_TU_HAND");
  assert.equal(res.success, true);
  // Player 1 took 1 damage (4 -> 3)
  assert.equal(state.players[0].hp, 3);
  // Player 1 drew 3 cards from Nghĩa Tử
  assert.equal(state.players[0].hand.length, 3);
}

{
  // 6. Ngô Quyền (#22) - Miễn nhiễm hoàn toàn với Bãi Cọc Bạch Đằng (Thủy Chiến)
  // 6a. Đánh trực tiếp Bãi Cọc từ tay vào Ngô Quyền
  const stateDirect = freshState();
  stateDirect.players[1].heroId = 22; // Ngô Quyền (seat 2)
  put(stateDirect, 1, card("BAI_COC_CARD", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL));
  const resDirect = handlePlayCard(stateDirect, 1, "BAI_COC_CARD", 2);
  assert.equal(resDirect.error, "Thủy Chiến: mục tiêu không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng");

  // 6b. Mai Thúc Loan (#17) dùng Vạn An vào Ngô Quyền (#22)
  const stateVanAn = freshState();
  stateVanAn.players[0].heroId = 17; // Mai Thúc Loan
  stateVanAn.players[1].heroId = 22; // Ngô Quyền
  put(stateVanAn, 1, card("VA_A", "Lá A", CARD_SUBTYPES.PEACH));
  put(stateVanAn, 1, card("VA_B", "Lá B", CARD_SUBTYPES.DODGE));
  const resVanAn = handleUseSkill(stateVanAn, 1, "Vạn An", 2, "VA_A|VA_B");
  assert.equal(resVanAn.error, "Thủy Chiến: mục tiêu không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng");

  // 6c. Ngô Quyền (#22) dùng Thủy Chiến vào một Ngô Quyền khác (#22)
  const stateThuyChien = freshState();
  stateThuyChien.players[0].heroId = 22;
  stateThuyChien.players[1].heroId = 22;
  put(stateThuyChien, 1, { id: "TC_CARD", name: "Lá Vàng", suit: "Diamond", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE });
  const resThuyChien = handleUseSkill(stateThuyChien, 1, "Thủy Chiến", 2, "TC_CARD");
  assert.equal(resThuyChien.error, "Thủy Chiến: mục tiêu không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng");

  // 6d. Ngô Quyền ra Trảm khi có Bãi Cọc: Bãi Cọc tự động tiêu biến mà không kích hoạt phán xét/sát thương
  const statePlaySlash = freshState();
  statePlaySlash.players[0].heroId = 22;
  statePlaySlash.players[0].judgements = [card("TRAP_NGO", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL)];
  put(statePlaySlash, 1, card("SLASH_NGO", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  const resSlash = handlePlayCard(statePlaySlash, 1, "SLASH_NGO", 2);
  assert.equal(resSlash.success, true);
  assert.equal(statePlaySlash.players[0].judgements.length, 0);
  assert.equal(statePlaySlash.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(statePlaySlash.players[0].hp, 4);

  // 6e. Mượn Gươm ép Ngô Quyền ra Trảm khi có Bãi Cọc: Bãi Cọc tự động tiêu biến, Trảm tiếp tục
  const stateBorrow = freshState();
  stateBorrow.players[1].heroId = 22; // Ngô Quyền (seat 2)
  const weapon = card("WEAPON_2", "Vũ khí", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  weapon.range = 2;
  stateBorrow.players[1].equipments = [weapon];
  stateBorrow.players[1].judgements = [card("TRAP_BORROW_NGO", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL)];
  put(stateBorrow, 1, card("BORROW_CARD", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
  put(stateBorrow, 2, card("SLASH_BORROW", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(stateBorrow, 1, "BORROW_CARD", 2, { targetSeat2: 4 }).success, true);
  assert.equal(stateBorrow.phase, "AWAIT_BORROW_SWORD");
  const resBorrow = handleRespondAction(stateBorrow, 2, true, "SLASH_BORROW");
  assert.equal(resBorrow.success, true);
  assert.equal(stateBorrow.players[1].judgements.length, 0);
  assert.equal(stateBorrow.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(stateBorrow.waitingTargetSeat, 4);
  // 6f. Phùng Hưng (#15) dùng An Dân:
  // - KHÔNG cho phép chuyển Bãi Cọc Bạch Đằng sang Ngô Quyền (#22)
  // - VẪN cho phép chuyển Bãi Cọc sang người khác không phải Ngô Quyền
  // - VẪN cho phép chuyển Cắt Đường Lương sang Ngô Quyền
  const stateAnDan = freshState();
  stateAnDan.players[0].heroId = 15; // Phùng Hưng (seat 1)
  stateAnDan.players[1].heroId = 22; // Ngô Quyền (seat 2)
  stateAnDan.players[2].heroId = 1;  // Tướng khác (seat 3)
  stateAnDan.players[3].heroId = 2;  // Tướng khác (seat 4)
  const trapCard = card("TRAP_SEAT4", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL);
  const supplyCard = card("SUPPLY_SEAT4", "Cắt Đường Lương", CARD_SUBTYPES.SUPPLY_SHORTAGE, CARD_CATEGORIES.DELAYED_SCROLL);
  stateAnDan.players[3].judgements = [trapCard, supplyCard];
  stateAnDan.phase = "AWAIT_AN_DAN";
  stateAnDan.turnStart = { seat: 1, anDanResolved: false, skipDraw: false, judgementCards: [], judgementIndex: 0, drawCount: 2 };
  stateAnDan.waitingTargetSeat = 1;
  stateAnDan.waitingReactionType = "AN_DAN";

  const resAnDanStart = handleRespondAction(stateAnDan, 1, true, null);
  assert.equal(resAnDanStart.success, true);
  assert.equal(stateAnDan.phase, "AWAIT_TARGET_CARD");
  assert.equal(stateAnDan.targetCardSelection.effectType, "AN_DAN");
  assert.equal(stateAnDan.turnStart.skipDraw, false);
  assert.ok(handleRespondAction(stateAnDan, 2, false, null).error);
  assert.equal(stateAnDan.phase, "AWAIT_TARGET_CARD");

  for (const legacySkipDraw of [false, true]) {
    const canceled = structuredClone(stateAnDan);
    const handBefore = canceled.players[0].hand.length;
    canceled.turnStart.skipDraw = legacySkipDraw;
    assert.equal(handleRespondAction(canceled, 1, false, null).success, true);
    assert.equal(canceled.phase, "PLAY");
    assert.equal(canceled.targetCardSelection, null);
    assert.equal(canceled.players[0].hand.length, handBefore + 2);
    assert.deepEqual(canceled.players[3].judgements, [trapCard, supplyCard]);
  }

  const options = stateAnDan.targetCardSelection.options;
  // Option chuyển Bãi Cọc sang Ngô Quyền (seat 2) PHẢI KHÔNG CÓ
  assert.equal(options.some((opt) => opt.card.id === "TRAP_SEAT4" && opt.token.endsWith("|2")), false);
  // Option chuyển Bãi Cọc sang Seat 3 PHẢI CÓ
  assert.equal(options.some((opt) => opt.card.id === "TRAP_SEAT4" && opt.token.endsWith("|3")), true);
  // Option chuyển Cắt Đường Lương sang Ngô Quyền (seat 2) PHẢI CÓ
  assert.equal(options.some((opt) => opt.card.id === "SUPPLY_SEAT4" && opt.token.endsWith("|2")), true);

  // Thử ép token chuyển Bãi Cọc sang Ngô Quyền phải bị lỗi
  const badToken = "AN_DAN|4|TRAP_SEAT4|2";
  const resBad = handleRespondAction(stateAnDan, 1, true, badToken);
  assert.equal(resBad.error, "Lựa chọn An Dân không còn hợp lệ");

  // Chọn token chuyển Bãi Cọc sang Seat 3 phải thành công
  const goodToken = "AN_DAN|4|TRAP_SEAT4|3";
  const resGood = handleRespondAction(stateAnDan, 1, true, goodToken);
  assert.equal(resGood.success, true);
  assert.equal(stateAnDan.players[2].judgements.some((j) => j.id === "TRAP_SEAT4"), true);
  assert.equal(stateAnDan.phase, "AWAIT_AN_DAN_DUEL");
  assert.equal(stateAnDan.turnStart.skipDraw, true);
}

{
  // Hero 29: Lã Đường - Tế Giang & Ưu Thiếp (cướp 1 lá của mục tiêu trước khi Trảm có tác dụng)
  const state = freshState();
  state.players[0].heroId = "HERO_29"; // Lã Đường (seat 1)
  state.players[1].heroId = "HERO_1";  // seat 2
  state.players[2].heroId = "HERO_2";  // seat 3 (cách 2)

  // Mục tiêu seat 3 không có ngựa và không có bài -> Tế Giang không giới hạn tầm đánh, vào thẳng AWAIT_SLASH_DEFENSE
  put(state, 1, card("SLASH_TG_1", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  const resSlash = handlePlayCard(state, 1, "SLASH_TG_1", 3);
  assert.equal(resSlash.success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  handleRespondAction(state, 3, false, null); // chịu đòn

  // Trang bị ngựa cho seat 3 -> Tế Giang không áp dụng, ngoài tầm đánh
  const horseDef = card("HORSE_DEF", "Ngựa Thủ", CARD_SUBTYPES.DEFENSIVE_HORSE, CARD_CATEGORIES.EQUIPMENT);
  state.players[2].equipments.push(horseDef);
  state.phase = "PLAY";
  state.slashesUsedThisTurn = 0;
  put(state, 1, card("SLASH_TG_2", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  const resBlocked = handlePlayCard(state, 1, "SLASH_TG_2", 3);
  assert.match(resBlocked.error, /Mục tiêu ngoài tầm đánh/);

  // Seat 2 (trong tầm 1) có ngựa + 1 lá tay, seat 3 có ngựa.
  // Lã Đường dùng Trảm lên seat 2 -> Ưu Thiếp mở TRƯỚC KHI Trảm có tác dụng và CHỈ chọn được bài của mục tiêu (seat 2).
  const horseOff = card("HORSE_OFF", "Ngựa Công", CARD_SUBTYPES.OFFENSIVE_HORSE, CARD_CATEGORIES.EQUIPMENT);
  state.players[1].equipments.push(horseOff);
  put(state, 2, card("TARGET_HAND_1", "Đỡ", CARD_SUBTYPES.DODGE));
  put(state, 1, card("SLASH_UT", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "SLASH_UT", 2).success, true);
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.targetCardSelection.effectType, "UU_THIEP");
  assert.equal(state.targetCardSelection.targetSeat, 2);
  assert.equal(state.targetCardSelection.options.length, 2); // HAND:0 (seat 2) và HORSE_OFF (seat 2), KHÔNG gồm HORSE_DEF (seat 3)
  assert.equal(state.targetCardSelection.options.some((opt) => opt.card?.id === "HORSE_DEF"), false);
  assert.equal(sanitizeGameStateForClient(state, 1).targetCardSelection.options.every((opt) => opt.ownerSeat === 2), true);

  // Lã Đường chọn cướp HORSE_OFF của seat 2 trước khi Trảm có tác dụng -> sau đó vào AWAIT_SLASH_DEFENSE
  const resStealSeat2 = handleRespondAction(state, 1, true, null, "EQUIPMENT:HORSE_OFF:2");
  assert.equal(resStealSeat2.success, true);
  assert.equal(state.players[1].equipments.some((e) => e.id === "HORSE_OFF"), false);
  assert.equal(state.players[2].equipments.some((e) => e.id === "HORSE_DEF"), true);
  assert.equal(state.players[0].hand.some((c) => c.id === "HORSE_OFF"), true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  handleRespondAction(state, 2, false, null); // seat 2 chịu đòn
  assert.equal(state.phase, "PLAY");

  // Thử bỏ qua không cướp (skip) trước khi Trảm có tác dụng -> Trảm vẫn tiếp tục bình thường
  const weaponEq = card("WEAPON_TEST", "Thanh Kiếm", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  state.players[1].equipments.push(weaponEq);
  state.phase = "PLAY";
  state.slashesUsedThisTurn = 0;
  put(state, 1, card("SLASH_UT_3", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "SLASH_UT_3", 2).success, true);
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  const resSkip = handleRespondAction(state, 1, false, null); // từ chối cướp
  assert.equal(resSkip.success, true);
  assert.equal(state.players[1].equipments.some((e) => e.id === "WEAPON_TEST"), true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  handleRespondAction(state, 2, false, null); // chịu đòn
  assert.equal(state.phase, "PLAY");
}

{
  // Hero 30: Đinh Bộ Lĩnh - Thu Phục (2 lần/lượt, HP không ít hơn bạn) & Vạn Thắng
  const state = freshState();
  state.players[0].heroId = "HERO_30"; // Đinh Bộ Lĩnh (seat 1)
  state.players[0].hp = 4;             // Đinh Bộ Lĩnh 4 HP
  state.players[1].heroId = "HERO_1";  // seat 2
  state.players[1].hp = 4;             // seat 2 có 4 HP (bằng máu, không ít hơn bạn)
  put(state, 2, card("HAND_OPP_1", "Lá Bài Đối Thủ", CARD_SUBTYPES.ATTACK_NORMAL));

  // Lần 1: Dùng Mưa Tên thành công -> Thu Phục kích hoạt (Đinh Bộ Lĩnh 4 HP, seat 2 có 4 HP >= 4 HP)
  put(state, 1, card("RAIN_1", "Mưa Tên", CARD_SUBTYPES.ARROW_RAIN, CARD_CATEGORIES.INSTANT_SCROLL));
  handlePlayCard(state, 1, "RAIN_1", 0);
  assert.equal(state.phase, "AWAIT_THU_PHUC");
  assert.equal(state.waitingTargetSeat, 1);
  const handBeforeTP1 = state.players[0].hand.length;
  handleRespondAction(state, 1, true, 2);
  assert.equal(state.players[0].hand.length, handBeforeTP1 + 1);
  assert.equal(state.players[1].hand.length, 0);
  assert.equal(state.players[0].thuPhucCountThisTurn, 1);

  // Sau khi giải quyết Thu Phục, Mưa Tên tiếp tục giai đoạn AOE
  assert.equal(state.phase, "AWAIT_AOE");
  handleRespondAction(state, 2, false, null);
  handleRespondAction(state, 3, false, null);
  handleRespondAction(state, 4, false, null);
  assert.equal(state.phase, "PLAY");

  // Lần 2: Dùng cẩm nang thứ 2 trong cùng lượt -> Thu Phục kích hoạt lần 2/2
  state.players[2].heroId = "HERO_2";
  state.players[2].hp = 4;
  put(state, 3, card("HAND_OPP_2", "Lá Bài Đối Thủ 2", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("RAIN_2", "Mưa Tên 2", CARD_SUBTYPES.ARROW_RAIN, CARD_CATEGORIES.INSTANT_SCROLL));
  handlePlayCard(state, 1, "RAIN_2", 0);
  assert.equal(state.phase, "AWAIT_THU_PHUC");
  assert.equal(state.waitingTargetSeat, 1);
  const handBeforeTP2 = state.players[0].hand.length;
  handleRespondAction(state, 1, true, 3);
  assert.equal(state.players[0].hand.length, handBeforeTP2 + 1);
  assert.equal(state.players[2].hand.length, 0);
  assert.equal(state.players[0].thuPhucCountThisTurn, 2);
  assert.equal(state.phase, "AWAIT_AOE");
  handleRespondAction(state, 2, false, null);
  handleRespondAction(state, 3, false, null);
  handleRespondAction(state, 4, false, null);
  assert.equal(state.phase, "PLAY");

  // Lần 3 trong cùng lượt: Dùng cẩm nang thứ 3 -> Thu Phục KHÔNG kích hoạt nữa (đã dùng 2 lần)
  put(state, 1, card("RAIN_3", "Mưa Tên 3", CARD_SUBTYPES.ARROW_RAIN, CARD_CATEGORIES.INSTANT_SCROLL));
  handlePlayCard(state, 1, "RAIN_3", 0);
  assert.equal(state.phase, "AWAIT_AOE"); // không qua AWAIT_THU_PHUC
  handleRespondAction(state, 2, false, null);
  handleRespondAction(state, 3, false, null);
  handleRespondAction(state, 4, false, null);
  assert.equal(state.phase, "PLAY");

  // Vạn Thắng: Tiêu diệt Đỗ Cảnh Thạc (1 trong 12 Sứ Quân) -> rút 2 lá + hồi 1 máu
  state.phase = "PLAY";
  state.slashesUsedThisTurn = 0;
  state.players[0].hp = 2; // Đinh Bộ Lĩnh mất máu
  const bow = card("BOW_RANGE", "Cung", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  bow.range = 2;
  state.players[0].equipments.push(bow);
  state.players[1].heroId = "HERO_26"; // Đỗ Cảnh Thạc (seat 2)
  state.players[1].hp = 1;
  const handBeforeVT = state.players[0].hand.length;
  put(state, 1, card("SLASH_VT", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "SLASH_VT", 2).success, true);
  handleRespondAction(state, 2, false, null); // không đỡ
  while (state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }
  assert.equal(state.players[1].isAlive, false);
  assert.equal(state.players[0].hp, 3); // hồi 1 máu
  assert.equal(state.players[0].hand.length, handBeforeVT + 2); // rút 2 lá (Vạn Thắng)
}

{
  // Hero 31: Đinh Liễn - Trữ Quân & Cột Kinh
  const state = freshState();
  state.players[0].heroId = "HERO_31"; // Đinh Liễn (seat 1)
  state.players[1].heroId = "HERO_2";  // seat 2
  put(state, 2, card("HAND_S2", "Lá trên tay", CARD_SUBTYPES.ATTACK_NORMAL));

  state.turnStart = { seat: 1, skipDraw: false, skipPlay: false };
  state.phase = "AWAIT_TRU_QUAN";
  state.waitingTargetSeat = 1;

  // Đinh Liễn kích hoạt Trữ Quân (tự giảm 1 Máu -> kích hoạt Cột Kinh)
  handleRespondAction(state, 1, true, null);
  assert.equal(state.players[0].hp, 3);
  assert.equal(state.phase, "AWAIT_COT_KINH_TARGET");
  assert.equal(state.waitingTargetSeat, 1);

  // Chọn seat 2 phải bỏ 1 lá trên tay
  handleRespondAction(state, 1, true, "2");
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.targetCardSelection.effectType, "COT_KINH_DISCARD");
  assert.equal(state.waitingTargetSeat, 2);
  assert.ok(state.targetCardSelection.title.includes("CỘT KINH"));
  assert.ok(state.targetCardSelection.description.includes("Cột Kinh"));
  assert.equal(state.targetCardSelection.ownerSeat, 1);

  const clientStateSeat2 = sanitizeGameStateForClient(state, 2);
  assert.equal(clientStateSeat2.targetCardSelection.ownerSeat, 1);
  assert.ok(clientStateSeat2.targetCardSelection.title.includes("CỘT KINH"));
  assert.ok(clientStateSeat2.targetCardSelection.options[0].card !== null);

  handleRespondAction(state, 2, true, null, "HAND:0");
  assert.equal(state.players[1].hand.length, 0);

  // Hoàn tất Cột Kinh -> tiếp tục rút bài Trữ Quân (2 cơ bản + 3 thêm = 5 lá)
  assert.equal(state.phase, "PLAY");
  assert.equal(state.players[0].hand.length, 5);
}

{
  // Hero 32: Đinh Điền - Trung Tiết & Cận Vệ (bất kỳ cự ly: rút 2 lá và đổi mục tiêu Trảm thành bản thân)
  assert.equal(
    SKILLS.CAN_VE.description,
    "Khi có người bị tấn công bởi Trảm, bạn có thể rút 2 lá bài, nếu bạn làm vậy, mục tiêu bị Trảm thay đổi thành bạn."
  );

  const state = freshState();
  state.players[0].heroId = "HERO_1";  // seat 1
  state.players[1].heroId = "HERO_32"; // Đinh Điền (seat 2)
  state.players[2].heroId = "HERO_2";  // seat 3
  state.players[3].heroId = "HERO_3";  // seat 4

  // Cận Vệ: Seat 1 Trảm seat 4 (có Ngựa Thủ -> Đinh Điền seat 2 cách seat 4 cự ly 3 > 1, vẫn kích hoạt được Cận Vệ)
  const bow = card("BOW_CV", "Cung", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  bow.range = 4;
  state.players[0].equipments.push(bow);
  const horseS4 = card("HORSE_CV_4", "Voi Chiến", CARD_SUBTYPES.DEFENSIVE_HORSE, CARD_CATEGORIES.EQUIPMENT);
  state.players[3].equipments.push(horseS4);
  const ddHandBefore = state.players[1].hand.length;
  put(state, 1, card("SLASH_CAN_VE", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "SLASH_CAN_VE", 4).success, true);
  assert.equal(state.phase, "AWAIT_CAN_VE");
  assert.equal(state.waitingTargetSeat, 2);

  // Đinh Điền kích hoạt Cận Vệ -> rút 2 lá bài và trở thành mục tiêu bị Trảm
  assert.equal(handleRespondAction(state, 2, true, null).success, true);
  assert.equal(state.players[1].hand.length, ddHandBefore + 2, "Cận Vệ phải rút 2 lá bài");
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(state.activeCard.targetSeat, 2);
  assert.equal(state.players[3].hp, 4, "Mục tiêu ban đầu không bị Trảm nữa");
  handleRespondAction(state, 2, false, null); // Đinh Điền nhận sát thương
  // Thi Sách (ghế 4) được hỏi Đoản Mệnh trước khi sát thương có hiệu lực; từ chối để đòn chạm Đinh Điền
  assert.equal(state.phase, "AWAIT_DOAN_MENH");
  assert.equal(state.waitingTargetSeat, 4);
  handleRespondAction(state, 4, false, null);
  assert.equal(state.players[1].hp, 3);

  // Từ chối Cận Vệ -> không rút bài, mục tiêu ban đầu phải đỡ
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.slashesUsedThisTurn = 0;
  const ddHandDeclineBefore = state.players[1].hand.length;
  put(state, 1, card("SLASH_CV_DECLINE", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "SLASH_CV_DECLINE", 3).success, true);
  assert.equal(state.phase, "AWAIT_CAN_VE");
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  assert.equal(state.players[1].hand.length, ddHandDeclineBefore, "Từ chối Cận Vệ không được rút bài");
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.waitingTargetSeat, 3);
  handleRespondAction(state, 3, false, null);
  assert.equal(state.phase, "AWAIT_DOAN_MENH");
  handleRespondAction(state, 4, false, null);
  assert.equal(state.players[2].hp, 3);

  // Đinh Điền mặc Giáp Tây Sơn kích hoạt Cận Vệ trước Trảm Đen -> rút 2 lá VÀ Giáp Tây Sơn vô hiệu hóa Trảm
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.slashesUsedThisTurn = 0;
  state.players[1].equipments.push(card("GTS_CV", "Giáp Tây Sơn", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT));
  const ddHandArmorBefore = state.players[1].hand.length;
  put(state, 1, card("SLASH_CV_BLACK", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, "Spade", 9));
  assert.equal(handlePlayCard(state, 1, "SLASH_CV_BLACK", 3).success, true);
  assert.equal(state.phase, "AWAIT_CAN_VE");
  assert.equal(handleRespondAction(state, 2, true, null).success, true);
  assert.equal(state.players[1].hand.length, ddHandArmorBefore + 2);
  assert.equal(state.phase, "PLAY", "Giáp Tây Sơn của Đinh Điền phải chặn Trảm Đen sau khi Cận Vệ");
  assert.equal(state.players[1].hp, 3);
  state.players[1].equipments = [];

  // AI Đinh Điền (team 2: seat 2 & seat 4): bảo vệ đồng đội seat 4 (rút 2 lá + nhận Trảm), nhưng KHÔNG cướp Trảm của đồng đội đang chém địch seat 3
  {
    const aiState = freshState();
    aiState.players[0].heroId = "HERO_1";  // team 1
    aiState.players[1].heroId = "HERO_32"; // Đinh Điền team 2 (seat 2)
    aiState.players[2].heroId = "HERO_2";  // team 1
    aiState.players[3].heroId = "HERO_3";  // team 2
    aiState.turnSeat = 1;
    aiState.players[0].equipments.push(card("BOW_CV_AI", "Cung", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT));
    aiState.players[0].equipments[0].range = 4;
    const beforeAiHand = aiState.players[1].hand.length;
    put(aiState, 1, card("SLASH_AI_ALLY", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
    assert.equal(handlePlayCard(aiState, 1, "SLASH_AI_ALLY", 4).success, true);
    assert.equal(aiState.phase, "AWAIT_CAN_VE");
    assert.equal(handleAIReaction(aiState, 2).success, true);
    assert.equal(aiState.players[1].hand.length, beforeAiHand + 2);
    assert.equal(aiState.phase, "AWAIT_SLASH_DEFENSE");
    assert.equal(aiState.waitingTargetSeat, 2, "AI Đinh Điền bảo vệ đồng đội seat 4 và rút 2 lá");
    handleRespondAction(aiState, 2, false, null);
    if (aiState.phase === "AWAIT_DOAN_MENH") handleRespondAction(aiState, 4, false, null);

    // Đồng đội seat 4 Trảm địch seat 3 -> AI Đinh Điền không phá đòn của đồng đội
    aiState.phase = "PLAY";
    aiState.turnSeat = 4;
    aiState.slashesUsedThisTurn = 0;
    const beforeNoSabotage = aiState.players[1].hand.length;
    put(aiState, 4, card("SLASH_ALLY_TO_ENEMY", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
    assert.equal(handlePlayCard(aiState, 4, "SLASH_ALLY_TO_ENEMY", 3).success, true);
    assert.equal(aiState.phase, "AWAIT_CAN_VE");
    assert.equal(handleAIReaction(aiState, 2).success, true);
    assert.equal(aiState.players[1].hand.length, beforeNoSabotage, "AI Đinh Điền không kích hoạt Cận Vệ để cản đồng đội Trảm địch");
    assert.equal(aiState.waitingTargetSeat, 3);
    handleRespondAction(aiState, 3, false, null);
    if (aiState.phase === "AWAIT_DOAN_MENH") handleRespondAction(aiState, 4, false, null);
  }

  // Trung Tiết (Tỏa Định): Seat 3 bị cận tử -> Đinh Điền tự động rút 3 lá KHÔNG mất Máu và KHÔNG dừng hỏi; nếu nạn nhân sống sót rút thêm 1 lá
  assert.equal(SKILLS.TRUNG_TIET.type, "TRIGGERED");
  assert.equal(
    SKILLS.TRUNG_TIET.description,
    "Khi có người vào trạng thái Cận Tử mà không phải bạn, bạn rút 3 lá bài, nếu người Cận Tử sống sót, bạn rút thêm 1 lá."
  );
  state.players[2].hp = 1;
  put(state, 3, card("PEACH_S3", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  const handBeforeTT = state.players[1].hand.length;
  const ddHp = state.players[1].hp;
  applyDamageToPlayer(state, 3, 1, "Sát thương");
  if (state.phase === "AWAIT_DOAN_MENH") handleRespondAction(state, 4, false, null);

  // Không dừng ở AWAIT_TRUNG_TIET; vào thẳng AWAIT_NEAR_DEATH và Đinh Điền đã tự rút 3 lá
  assert.equal(state.phase, "AWAIT_NEAR_DEATH");
  assert.equal(state.players[1].hp, ddHp, "Trung Tiết không được làm Đinh Điền mất Máu");
  assert.equal(state.players[1].hand.length, handBeforeTT + 3);
  assert.equal(state.actionHistory.some((a) => a.type === "TRUNG_TIET_TRIGGERED" && a.casterSeat === 2), true);
  assert.equal(state.actionHistory.some((a) => a.type === "TRUNG_TIET_PROMPT"), false);

  // Seat 3 được cứu sống
  assert.equal(state.phase, "AWAIT_NEAR_DEATH");
  while (state.waitingTargetSeat !== 3 && state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }
  handleRespondAction(state, 3, true, "PEACH_S3");
  assert.equal(state.players[2].hp, 1);
  // Nạn nhân sống sót -> Đinh Điền rút thêm 1 lá (tổng cộng +4 lá)
  assert.equal(state.players[1].hand.length, handBeforeTT + 4);

  // Đinh Điền còn 1 HP và đối thủ (HERO_1) cận tử (nạn nhân chết) -> tự rút 3 lá miễn phí, HP giữ nguyên 1, không nhận thêm lá thứ 4
  const enemyNdState = initGame("room_tt_enemy", [
    { seat: 1, heroId: "HERO_1", userId: "tt1", generalName: "Cao Lỗ", maxHp: 4 },
    { seat: 2, heroId: "HERO_32", userId: "tt2", generalName: "Đinh Điền", maxHp: 4 },
    { seat: 3, heroId: "HERO_19", userId: "tt3", generalName: "Khúc Hạo", maxHp: 4 },
    { seat: 4, heroId: "HERO_20", userId: "tt4", generalName: "Dương Đình Nghệ", maxHp: 4 }
  ], "2v2");
  enemyNdState.status = "PLAYING";
  enemyNdState.phase = "PLAY";
  enemyNdState.turnSeat = 3;
  enemyNdState.players.forEach((p) => { p.hand = []; p.equipments = []; p.judgements = []; p.isAlive = true; p.hp = 4; });
  enemyNdState.players[1].hp = 1;
  const handBeforeTT1Hp = enemyNdState.players[1].hand.length;
  enemyNdState.players[0].hp = 1;
  applyDamageToPlayer(enemyNdState, 1, 1, "Sát thương chí mạng", "NORMAL", false, { attackerSeat: 3 });
  assert.equal(enemyNdState.phase, "AWAIT_NEAR_DEATH");
  assert.equal(enemyNdState.players[1].hp, 1, "Đinh Điền ở 1 Máu tự kích hoạt Trung Tiết vẫn phải giữ nguyên 1 Máu");
  assert.equal(enemyNdState.players[1].hand.length, handBeforeTT1Hp + 3);
  while (enemyNdState.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(enemyNdState, enemyNdState.waitingTargetSeat, false, null);
  }
  assert.equal(enemyNdState.players[0].isAlive, false);
  assert.equal(enemyNdState.players[1].hand.length, handBeforeTT1Hp + 3, "Nạn nhân không sống sót nên không có lá thưởng thứ 4");
  assert.equal(enemyNdState.actionHistory.some((a) => a.type === "TRUNG_TIET_BONUS_DRAW"), false);

  // Đinh Điền tự cận tử -> không kích hoạt Trung Tiết cho chính mình
  const selfState = initGame("room_tt_self", [
    { seat: 1, heroId: "HERO_1", userId: "ts1", generalName: "Cao Lỗ", maxHp: 4 },
    { seat: 2, heroId: "HERO_32", userId: "ts2", generalName: "Đinh Điền", maxHp: 4 },
    { seat: 3, heroId: "HERO_19", userId: "ts3", generalName: "Khúc Hạo", maxHp: 4 },
    { seat: 4, heroId: "HERO_20", userId: "ts4", generalName: "Dương Đình Nghệ", maxHp: 4 }
  ], "2v2");
  selfState.status = "PLAYING";
  selfState.phase = "PLAY";
  selfState.players.forEach((p) => { p.hand = []; p.equipments = []; p.judgements = []; p.isAlive = true; p.hp = 4; });
  selfState.players[1].hp = 1;
  const handBeforeSelfTT = selfState.players[1].hand.length;
  applyDamageToPlayer(selfState, 2, 1, "Tự sát thương");
  assert.equal(selfState.phase, "AWAIT_NEAR_DEATH");
  assert.equal(selfState.players[1].hand.length, handBeforeSelfTT);
}

{
  // Hero 19: Khúc Hạo - Khoan Hòa (kích hoạt vô điều kiện cuối lượt)
  const state = freshState();
  state.players[0].heroId = "HERO_19"; // Khúc Hạo (seat 1)
  state.turnDamageDealt = true; // Đã gây sát thương trong lượt
  const handBefore = state.players[0].hand.length;
  handleEndTurn(state, 1);
  assert.equal(state.phase, "AWAIT_KHOAN_HOA");
  // Chọn target 1: seat 2 (Khúc Hạo rút 1, seat 2 rút 1)
  const s2HandBefore = state.players[1].hand.length;
  handleUseSkill(state, 1, "Khoan Hòa", 2);
  assert.equal(state.players[0].hand.length, handBefore + 1);
  assert.equal(state.players[1].hand.length, s2HandBefore + 1);

  // Chọn target 2: seat 3 (seat 3 rút 1) -> hoàn tất Khoan Hòa
  handleUseSkill(state, 1, "Khoan Hòa", 3);
  assert.equal(state.players[2].hand.length, 1);
  assert.notEqual(state.phase, "DISCARD");
  assert.equal(state.turnSeat, 2);
}

{
  // Hero 33: Nguyễn Bặc - Định Quốc (dùng bài Đen như Huyết Chiến) & Tận Trung (sau khi Huyết Chiến kết thúc, rút 1 lá)
  const state = freshState();
  state.players[0].heroId = "HERO_33"; // Nguyễn Bặc (seat 1)
  state.players[1].heroId = "HERO_1";  // seat 2
  const blackCard = { id: "BLACK_1", name: "Trảm", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL };
  put(state, 1, blackCard);
  const handBefore = state.players[0].hand.length;
  // Dùng Định Quốc nhắm vào seat 2
  const res = handleUseSkill(state, 1, "Định Quốc", 2, "BLACK_1");
  assert.equal(res.success, true);
  assert.equal(state.phase, "AWAIT_DUEL");
  assert.equal(state.waitingTargetSeat, 2);
  // Seat 2 không đánh Trảm -> nhận 1 sát thương, Duel kết thúc -> Tận Trung kích hoạt rút 1 lá cho Nguyễn Bặc
  handleRespondAction(state, 2, false, null);
  // Hand của Nguyễn Bặc: ban đầu handBefore, bỏ 1 lá blackCard (-1), Tận Trung rút 1 lá (+1) -> bằng handBefore
  assert.equal(state.players[0].hand.length, handBefore);
}

{
  // Hero 34: Phạm Hạp - Bao Lăm (mỗi khi có người hồi máu, kể cả bản thân, rút 1 lá cho mỗi máu được hồi) & Trấn Thủ (bỏ trang bị thay Đỡ)
  const state = freshState();
  state.players[0].heroId = "HERO_1";  // seat 1
  state.players[1].heroId = "HERO_34"; // Phạm Hạp (seat 2)
  state.players[0].hp = 2;
  const handBeforePhamHap1 = state.players[1].hand.length;
  // 1) Seat 1 dùng Bánh Chưng (Peach) hồi 1 máu -> Phạm Hạp rút 1 lá
  put(state, 1, card("PEACH_1", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  handlePlayCard(state, 1, "PEACH_1", 1);
  assert.equal(state.players[0].hp, 3);
  assert.equal(state.players[1].hand.length, handBeforePhamHap1 + 1);

  // 2) Phạm Hạp tự dùng Bánh Chưng hồi 1 máu cho chính mình -> Phạm Hạp cũng rút 1 lá (net -1 dùng bài +1 rút = không đổi)
  state.turnSeat = 2;
  state.players[1].hp = 2;
  put(state, 2, card("PEACH_SELF", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  const phHandBeforeSelfHeal = state.players[1].hand.length;
  const selfHealRes = handlePlayCard(state, 2, "PEACH_SELF", 2);
  assert.equal(selfHealRes.success, true);
  assert.equal(state.players[1].hp, 3);
  assert.equal(state.players[1].hand.length, phHandBeforeSelfHeal);
  const selfBaoLamAction = [...(state.actionHistory || [])].reverse().find((a) => a.type === "BAO_LAM_DRAW");
  assert.equal(selfBaoLamAction?.casterSeat, 2);
  assert.equal(selfBaoLamAction?.targetSeat, 2);
  assert.equal(selfBaoLamAction?.healedAmount, 1);

  // 3) Hồi nhiều máu cùng lúc (Hịch Nghĩa 0 -> 4 máu) -> Phạm Hạp rút 4 lá tương ứng 4 máu được hồi
  const hichNghiaHero = Object.values(HEROES).find((h) => h.skills.includes("HICH_NGHIA"));
  assert.ok(hichNghiaHero, "Must find a hero with HICH_NGHIA");
  state.players[2].heroId = hichNghiaHero.id;
  state.players[2].hp = 0;
  state.players[2].maxHp = 4;
  const phHandBeforeMultiHeal = state.players[1].hand.length;
  applyHichNghiaRevive(state, state.players[2]);
  assert.equal(state.players[2].hp, 4);
  assert.equal(state.players[1].hand.length, phHandBeforeMultiHeal + 4);
  const multiBaoLamAction = [...(state.actionHistory || [])].reverse().find((a) => a.type === "BAO_LAM_DRAW");
  assert.equal(multiBaoLamAction?.healedAmount, 4);

  // 4) Mở Yến Tiệc hồi máu cho những người đang mất máu; người đã đầy máu (0 máu hồi) không cho rút thêm
  // Bao Lăm draws random cards above. Remove possible nullifies so this tests healing synchronously.
  for (const player of state.players) player.hand = [];
  state.turnSeat = 1;
  state.players[0].hp = 3; // mất 1 (maxHp = 4)
  state.players[1].hp = 3; // mất 1 (maxHp = 4)
  state.players[2].hp = 4; // đầy máu (0 máu hồi)
  state.players[3].hp = 4; // đầy máu (0 máu hồi)
  const phHandBeforeFeast = state.players[1].hand.length;
  put(state, 1, card("FEAST_1", "Mở Yến Tiệc", CARD_SUBTYPES.MO_YEN_TIEC, CARD_CATEGORIES.TRICK));
  handlePlayCard(state, 1, "FEAST_1", 0);
  assert.equal(state.players[0].hp, 4);
  assert.equal(state.players[1].hp, 4);
  assert.equal(state.players[1].hand.length, phHandBeforeFeast + 2);

  // Trấn Thủ: Phạm Hạp bị Trảm, dùng 1 trang bị trên tay hoặc đang đeo thay Đỡ
  const eqHand = card("EQ_HAND", "Kiếm Test", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  put(state, 2, eqHand);
  put(state, 1, card("SLASH_1", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  handlePlayCard(state, 1, "SLASH_1", 2);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  // Phạm Hạp phản ứng bằng lá trang bị trên tay
  const phHandBeforeDodge = state.players[1].hand.length;
  const dodgeRes = handleRespondAction(state, 2, true, "EQ_HAND");
  assert.equal(dodgeRes.success, true);
  assert.equal(state.players[1].hp, 4); // Không mất máu
  assert.equal(state.players[1].hand.length, phHandBeforeDodge - 1);
}

{
  // Hero 35: Lê Hoàn - Phá Tống (Trảm không thể Đỡ) & Thân Chinh (đối thủ không Giáp/Ngựa thủ: giao 1 lá hoặc nhận +1 damage)
  const state = freshState();
  state.players[0].heroId = "HERO_35"; // Lê Hoàn (seat 1)
  state.players[1].heroId = "HERO_1";  // seat 2
  state.players[1].hp = 4;
  put(state, 2, card("OPP_HAND", "Bài trên tay", CARD_SUBTYPES.ATTACK_NORMAL));
  const slashHigh = { id: "SLASH_K", name: "Trảm", suit: "Spade", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL };
  const cardLow = { id: "CARD_LOW", name: "Bài Thấp", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH };
  put(state, 1, slashHigh);
  put(state, 1, cardLow);

  // Phá Tống: bỏ cardLow (rank 3 < rank 13) khi đánh slashHigh
  const playRes = handlePlayCard(state, 1, "SLASH_K", 2, { phaTongCardId: "CARD_LOW" });
  assert.equal(playRes.success, true);
  // Không qua AWAIT_SLASH_DEFENSE vì không thể Đỡ! Chuyển thẳng sang sát thương & Thân Chinh
  assert.equal(state.phase, "AWAIT_THAN_CHINH_LE_HOAN");
  assert.equal(state.waitingTargetSeat, 2);
  // Seat 2 bị mất 1 máu từ Trảm và giờ chọn giao bài cho Lê Hoàn
  const leHoanHandBeforeTC = state.players[0].hand.length;
  handleRespondAction(state, 2, true, "OPP_HAND");
  assert.equal(state.players[0].hand.length, leHoanHandBeforeTC + 1);
  assert.equal(state.players[1].hand.length, 0);
  assert.equal(state.players[1].hp, 3); // 1 máu từ Trảm, không nhận thêm sát thương vì đã giao bài
}

{
  // Hero 36: Dương Vân Nga - Trao Bào & Nhiếp Chính
  const state = freshState();
  state.players[0].heroId = "HERO_36"; // Dương Vân Nga (seat 1)
  state.players[1].heroId = "HERO_1";  // seat 2
  state.players[1].hp = 2; // seat 2 mất máu
  const eq = card("EQ_DVN", "Áo Giáp Test", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT);
  put(state, 1, eq);
  const handBeforeTB = state.players[0].hand.length;

  // Trao Bào: trao trang bị cho seat 2, hỏi đeo, seat 2 hồi 1 máu, seat 1 rút 1 lá
  const tbRes = handleUseSkill(state, 1, "Trao Bào", 2, "EQ_DVN");
  assert.equal(tbRes.success, true);
  assert.equal(state.phase, "AWAIT_TRAO_BAO_EQUIP");
  assert.equal(state.waitingTargetSeat, 2);
  handleRespondAction(state, 2, true, null); // seat 2 agrees to equip
  assert.equal(state.players[1].hp, 3);
  assert.equal(state.players[1].equipments.length, 1);
  assert.equal(state.players[0].hand.length, handBeforeTB); // bỏ 1 trang bị (-1) + rút 1 lá (+1)

  // Nhiếp Chính: khi người khác nhận sát thương, đấu điểm để hồi máu
  put(state, 1, { id: "DVN_HIGH", name: "Bài K", suit: "Spade", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL });
  put(state, 3, { id: "S3_LOW", name: "Bài 3", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH });
  state.players[1].hp = 2; // seat 2 bị thương
  // Gây sát thương lên seat 2
  applyDamageToPlayer(state, 2, 1, "Sát thương");
  assert.equal(state.phase, "AWAIT_NHIEP_CHINH");
  assert.equal(state.waitingTargetSeat, 1);
  // Dương Vân Nga chọn đấu điểm với seat 3
  handleRespondAction(state, 1, true, "DVN_HIGH", null, null, 3, { duelTargetSeat: 3 });
  assert.equal(state.phase, "AWAIT_NHIEP_CHINH_DUEL_OPPONENT");
  assert.equal(state.waitingTargetSeat, 3);
  // Seat 3 ra bài 3 (K vs 3 -> DVN thắng) và hồi máu cho người bị thương duy nhất (seat 2)
  handleRespondAction(state, 3, true, "S3_LOW");
  assert.equal(state.players[1].hp, 2); // ban đầu 2, nhận 1 damage = 1, hồi 1 máu = 2
}

{
  // Cột Kinh kích hoạt từ đòn Trảm của Lã Đường lên Đinh Liễn (sau khi bỏ qua Ưu Thiếp trước Trảm)
  const state = freshState();
  state.players[0].heroId = "HERO_29"; // Lã Đường (seat 1)
  state.players[0].generalName = "Lã Đường";
  state.players[1].heroId = "HERO_31"; // Đinh Liễn (seat 2)
  state.players[1].generalName = "Đinh Liễn";
  state.players[1].hp = 4;
  put(state, 1, card("SLASH_LD", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("DISCARD_LD", "Lá Bỏ", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("HAND_DL", "Lá ĐL", CARD_SUBTYPES.ATTACK_NORMAL));

  // Lã Đường Trảm Đinh Liễn -> Ưu Thiếp mở trước khi Trảm có tác dụng
  const playRes = handlePlayCard(state, 1, "SLASH_LD", 2);
  assert.equal(playRes.success, true);
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.targetCardSelection.effectType, "UU_THIEP");
  assert.equal(handleRespondAction(state, 1, false, null).success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.waitingTargetSeat, 2);

  // Đinh Liễn không né -> nhận 1 sát thương -> kích hoạt Cột Kinh
  handleRespondAction(state, 2, false, null);
  assert.equal(state.players[1].hp, 3);
  assert.equal(state.phase, "AWAIT_COT_KINH_TARGET");
  assert.equal(state.waitingTargetSeat, 2);

  // Đinh Liễn chỉ định Lã Đường (seat 1)
  handleRespondAction(state, 2, true, "1");
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.waitingTargetSeat, 1);
  assert.equal(state.targetCardSelection.effectType, "COT_KINH_DISCARD");

  // Lã Đường tự bỏ 1 lá trên tay
  handleRespondAction(state, 1, true, null, "HAND:0");

  // Game phải trở về PLAY, lượt vẫn là của Lã Đường (seat 1), activeCard đã được dọn
  assert.equal(state.phase, "PLAY");
  assert.equal(state.turnSeat, 1);
  assert.equal(state.waitingTargetSeat, 0);
  assert.equal(state.activeCard, null);
  assert.equal(state.targetCardSelection, null);
  assert.equal(state.players[0].hand.length, 0);
  assert.ok(state.actionHistory?.some((a) => a.type === "UU_THIEP_SKIPPED"));
}

{
  // Lã Đường Trảm Đinh Liễn (Đinh Liễn có Cột Kinh và Giáp): Ưu Thiếp cướp Giáp TRƯỚC KHI Trảm gây sát thương, rồi Cột Kinh kết thúc về PLAY
  const state = freshState();
  state.players[0].heroId = "HERO_29"; // Lã Đường (seat 1)
  state.players[0].generalName = "Lã Đường";
  state.players[1].heroId = "HERO_31"; // Đinh Liễn (seat 2)
  state.players[1].generalName = "Đinh Liễn";
  state.players[1].hp = 4;
  const armor = card("ARMOR_DL", "Giáp Hoàng Đế", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT);
  state.players[1].equipments.push(armor);
  put(state, 1, card("SLASH_LD_2", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("DISCARD_LD_2", "Lá Bỏ", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 2, card("HAND_DL_2", "Lá ĐL", CARD_SUBTYPES.ATTACK_NORMAL));

  // Lã Đường Trảm Đinh Liễn -> Ưu Thiếp kích hoạt trước khi Trảm có tác dụng
  const playRes = handlePlayCard(state, 1, "SLASH_LD_2", 2);
  assert.equal(playRes.success, true);
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.targetCardSelection.effectType, "UU_THIEP");
  assert.equal(state.waitingTargetSeat, 1);

  // Lã Đường chọn cướp Giáp của Đinh Liễn trước khi Trảm có tác dụng
  const stealRes = handleRespondAction(state, 1, true, null, "EQUIPMENT:ARMOR_DL:2");
  assert.equal(stealRes.success, true);
  assert.equal(state.players[1].equipments.length, 0);
  assert.equal(state.players[0].hand.some((c) => c.id === "ARMOR_DL"), true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");

  // Đinh Liễn chịu đòn -> Cột Kinh
  handleRespondAction(state, 2, false, null);
  assert.equal(state.phase, "AWAIT_COT_KINH_TARGET");

  // Đinh Liễn chọn Lã Đường
  handleRespondAction(state, 2, true, "1");
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.targetCardSelection.effectType, "COT_KINH_DISCARD");

  // Lã Đường bỏ 1 lá theo Cột Kinh
  handleRespondAction(state, 1, true, null, "HAND:0");
  assert.equal(state.phase, "PLAY");
  assert.equal(state.turnSeat, 1);
}

{
  // Test Lã Đường: Ưu Thiếp fallback token match, sanitizer ownerSeat/targetSeat, and skip option before Trảm resolves
  const state = freshState();
  state.players[0].heroId = "HERO_29";
  state.players[0].generalName = "Lã Đường";
  state.players[1].heroId = "HERO_1";
  state.players[1].generalName = "Cao Lỗ";
  const noThan = card("D80_VK_SK_NoThan", "Nỏ Thần Kim Quy", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT);
  state.players[1].equipments.push(noThan);

  put(state, 1, card("SLASH_UT_TOKEN", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  assert.equal(handlePlayCard(state, 1, "SLASH_UT_TOKEN", 2).success, true);

  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.targetCardSelection.effectType, "UU_THIEP");

  // Sanitizer preserves ownerSeat and targetSeat
  const sanitized = sanitizeGameStateForClient(state, 1);
  assert.equal(sanitized.targetCardSelection.options[0].ownerSeat, 2);
  assert.equal(sanitized.targetCardSelection.options[0].targetSeat, 2);
  assert.equal(sanitized.targetCardSelection.remainingCount, 1);

  // Client sends EQUIPMENT:Nỏ Thần Kim Quy (name token fallback) -> sau đó Trảm vào AWAIT_SLASH_DEFENSE
  const stealByName = handleRespondAction(state, 1, true, null, "EQUIPMENT:Nỏ Thần Kim Quy");
  assert.equal(stealByName.success, true);
  assert.equal(state.players[1].equipments.length, 0);
  assert.equal(state.players[0].hand.some((c) => c.name === "Nỏ Thần Kim Quy"), true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  handleRespondAction(state, 2, false, null);
  assert.equal(state.phase, "PLAY");

  // Skip Ưu Thiếp test
  const state2 = freshState();
  state2.players[0].heroId = "HERO_29";
  state2.players[0].generalName = "Lã Đường";
  state2.players[1].heroId = "HERO_1";
  state2.players[1].generalName = "Cao Lỗ";
  state2.players[1].equipments.push(noThan);
  put(state2, 1, card("SLASH_UT_SKIP", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  handlePlayCard(state2, 1, "SLASH_UT_SKIP", 2);
  assert.equal(state2.phase, "AWAIT_TARGET_CARD");
  const skipRes = handleRespondAction(state2, 1, false);
  assert.equal(skipRes.success, true);
  assert.equal(state2.phase, "AWAIT_SLASH_DEFENSE");
  assert.ok(state2.actionHistory?.some((a) => a.type === "UU_THIEP_SKIPPED"));
  handleRespondAction(state2, 2, false, null);
  assert.equal(state2.phase, "PLAY");
}

{
  // Hero 37: Lê Long Đĩnh - Bạo Nộ & Ngọa Triều
  assert.equal(
    SKILLS.BAO_NO.description,
    "Bạn có thể sử dụng lá Hủ Rượu không giới hạn số lần trong một lượt, sát thương được cộng dồn; cuối lượt nếu không gây sát thương cho ai và số máu của bạn là một trong những người nhiều máu nhất, bạn tự mất 1 Máu và rút 2 lá."
  );
  const state = freshState();
  state.players[0].heroId = "HERO_37"; // Lê Long Đĩnh (seat 1)
  state.players[1].heroId = "HERO_1";  // seat 2

  // Bạo Nộ: uống nhiều Rượu, sát thương cộng dồn; đã gây sát thương thì cuối lượt KHÔNG kích hoạt
  put(state, 1, card("WINE_1", "Hủ Rượu", CARD_SUBTYPES.WINE));
  put(state, 1, card("WINE_2", "Hủ Rượu", CARD_SUBTYPES.WINE));
  put(state, 1, card("SLASH_LLD", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  handlePlayCard(state, 1, "WINE_1", 1);
  handlePlayCard(state, 1, "WINE_2", 1);
  assert.equal(state.players[0].wineBonusDamage, 2);
  handlePlayCard(state, 1, "SLASH_LLD", 2);
  assert.equal(state.activeCard.damage, 3); // 1 gốc + 2 rượu
  handleRespondAction(state, 2, false, null); // không đỡ -> mất 3 máu (còn 1 HP)
  assert.equal(state.players[1].hp, 1);
  assert.equal(state.turnDamageDealt, true);
  const lldHandAfterSlash = state.players[0].hand.length;
  handleEndTurn(state, 1);
  assert.equal(state.players[0].hp, 4, "Đã gây sát thương trong lượt nên Bạo Nộ không tự mất máu");
  assert.equal(state.players[0].hand.length, lldHandAfterSlash);

  // Bạo Nộ cuối lượt (chưa gây sát thương): nhiều máu nhất -> tự mất 1 Máu và rút 2 lá (kể cả khi đang mang Áo Bào và không cần qua pha DISCARD)
  const baoNoHigh = freshState();
  baoNoHigh.players[0].heroId = "HERO_37";
  baoNoHigh.players[0].hp = 4;
  baoNoHigh.players[0].equipments = [card("ARMOR_BN", "Áo Bào Hoàng Tộc", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
  baoNoHigh.players[1].hp = 4; // hòa nhiều máu nhất
  baoNoHigh.players[2].hp = 3;
  baoNoHigh.players[3].hp = 2;
  put(baoNoHigh, 1, card("BN_KEEP_1", "Bài Giữ 1", CARD_SUBTYPES.ATTACK_NORMAL));
  handleEndTurn(baoNoHigh, 1);
  assert.equal(baoNoHigh.players[0].hp, 3, "Bạo Nộ khi hòa nhiều máu nhất phải tự mất 1 Máu (không bị Giáp chặn)");
  assert.equal(baoNoHigh.players[0].hand.length, 3, "Bạo Nộ phải cho rút thêm 2 lá bài");
  assert.equal(baoNoHigh.turnSeat, 2);

  // Tất cả cùng 3 Máu (vừa ít nhất vừa nhiều nhất) -> VẪN phải kích hoạt tự mất 1 Máu và rút 2 lá
  const baoNoAllTied = freshState();
  baoNoAllTied.players[0].heroId = "HERO_37";
  baoNoAllTied.players.forEach((p) => { p.hp = 3; });
  handleEndTurn(baoNoAllTied, 1);
  assert.equal(baoNoAllTied.players[0].hp, 2);
  assert.equal(baoNoAllTied.players[0].hand.length, 2);

  // Không phải nhiều máu nhất ([3, 4, 1, 1] -> seat 1 là 3 < max 4) -> KHÔNG kích hoạt dù không phải ít máu nhất
  const baoNoMid = freshState();
  baoNoMid.players[0].heroId = "HERO_37";
  baoNoMid.players[0].hp = 3;
  baoNoMid.players[1].hp = 4;
  baoNoMid.players[2].hp = 1;
  baoNoMid.players[3].hp = 1;
  handleEndTurn(baoNoMid, 1);
  assert.equal(baoNoMid.players[0].hp, 3, "Không phải nhiều máu nhất thì Bạo Nộ không được kích hoạt");
  assert.equal(baoNoMid.players[0].hand.length, 0);

  // Qua pha DISCARD (nhiều bài thừa) rồi vẫn phải mất 1 Máu và rút 2 lá sau khi bỏ bài
  const baoNoDiscard = freshState();
  baoNoDiscard.players[0].heroId = "HERO_37";
  baoNoDiscard.players[0].hp = 4;
  baoNoDiscard.players.slice(1).forEach((p) => { p.hp = 2; });
  for (let i = 0; i < 5; i++) put(baoNoDiscard, 1, card(`BN_EX_${i}`, `Lá ${i}`, CARD_SUBTYPES.ATTACK_NORMAL));
  handleEndTurn(baoNoDiscard, 1);
  assert.equal(baoNoDiscard.phase, "DISCARD");
  handleDiscardCards(baoNoDiscard, 1, ["BN_EX_0"]);
  assert.equal(baoNoDiscard.players[0].hp, 3);
  assert.equal(baoNoDiscard.players[0].hand.length, 6, "Sau khi bỏ còn 4 lá, rút thêm 2 lá Bạo Nộ thành 6 lá");

  // Trường hợp cùng 1 Máu (nhiều máu nhất là 1) -> tự mất 1 Máu (vào Cận Tử), rút 2 lá và sau khi tự cứu chuyển lượt bình thường
  const baoNo1Hp = freshState();
  baoNo1Hp.players[0].heroId = "HERO_37";
  baoNo1Hp.players.forEach((p) => { p.hp = 1; });
  put(baoNo1Hp, 1, card("BN_PEACH_1HP", "Bánh Chưng", CARD_SUBTYPES.PEACH));
  handleEndTurn(baoNo1Hp, 1);
  assert.equal(baoNo1Hp.phase, "AWAIT_NEAR_DEATH");
  assert.equal(baoNo1Hp.players[0].hand.length, 3, "Mất 1 Máu xuống 0 nhưng vẫn phải rút 2 lá (+1 Bánh Chưng gốc = 3)");
  while (baoNo1Hp.phase === "AWAIT_NEAR_DEATH" && baoNo1Hp.waitingTargetSeat !== 1) {
    handleRespondAction(baoNo1Hp, baoNo1Hp.waitingTargetSeat, false, null);
  }
  handleRespondAction(baoNo1Hp, 1, true, "BN_PEACH_1HP");
  assert.equal(baoNo1Hp.players[0].hp, 1);
  assert.equal(baoNo1Hp.turnSeat, 2, "Sau khi tự cứu thoát Cận Tử cuối lượt phải chuyển sang ghế tiếp theo");

  // Ngọa Triều: khi còn 1 máu, miễn nhiễm cẩm nang không sát thương
  state.players[0].hp = 1;
  put(state, 2, card("DISMANTLE_1", "Vườn Không Nhà Trống", CARD_SUBTYPES.DISMANTLE, CARD_CATEGORIES.INSTANT_SCROLL));
  put(state, 1, card("HAND_LLD", "Bài giữ", CARD_SUBTYPES.ATTACK_NORMAL));
  state.turnSeat = 2;
  state.phase = "PLAY";
  const disRes = handlePlayCard(state, 2, "DISMANTLE_1", 1);
  assert.equal(Boolean(disRes?.error), true); // Bị chặn bởi Ngọa Triều
}

{
  // Hero 38: Đào Cam Mộc - Phò Tá & Mưu Định
  const state = freshState();
  state.players[0].heroId = "HERO_38"; // Đào Cam Mộc (seat 1)
  state.players[1].heroId = "HERO_1";  // seat 2

  // Phò Tá: đầu lượt chọn seat 2 rút bài thay mình
  state.turnStart = { seat: 1, skipDraw: false, skipPlay: false, drawCount: 1 };
  state.phase = "AWAIT_PHO_TA";
  state.waitingTargetSeat = 1;
  const s1Before = state.players[0].hand.length;
  const s2Before = state.players[1].hand.length;
  handleRespondAction(state, 1, true, 2);
  assert.equal(state.players[0].hand.length, s1Before + 1); // Đào Cam Mộc rút 1 lá
  assert.equal(state.players[1].hand.length, s2Before + 2); // Seat 2 rút 2 lá

  // Mưu Định: xem 2 lá đầu, trao 1 lá cho seat 2
  state.phase = "PLAY";
  const s2BeforeMD = state.players[1].hand.length;
  const mdRes = handleUseSkill(state, 1, "Mưu Định", 2);
  assert.equal(mdRes.success, true);
  assert.equal(state.players[1].hand.length, s2BeforeMD + 1);
}

{
  // Hero 39: Lý Công Uẩn - Dời Đô & Thái Bình
  const state = freshState();
  state.players[0].heroId = "HERO_39"; // Lý Công Uẩn (seat 1)
  state.players[1].heroId = "HERO_1";  // seat 2
  put(state, 1, card("CARD_A", "Bài A", CARD_SUBTYPES.ATTACK_NORMAL));
  put(state, 1, card("CARD_B", "Bài B", CARD_SUBTYPES.ATTACK_NORMAL));

  // Dời Đô: bỏ 2 lá trên tay -> rút lại 2 + 1 = 3 lá, và cho các người chơi rút 1 lá
  const s2HandBeforeDD = state.players[1].hand.length;
  const ddRes = handleUseSkill(state, 1, "Dời Đô", 0, "1,2");
  assert.equal(ddRes.success, true);
  assert.equal(state.players[0].hand.length, 3 + 1); // rút 2+1=3 từ Dời Đô, cộng thêm 1 lá được chọn nhận từ chính Dời Đô
  assert.equal(state.players[1].hand.length, s2HandBeforeDD + 1);

  // Thái Bình: tăng giới hạn trữ bài
  assert.equal(state.players[0].thaiBinhBuff || 0, 0);
  state.players[0].thaiBinhBuff = 2;
  assert.equal(getHandLimit(state.players[0]), state.players[0].hp + 2);
}

{
  // Hero 40: Lý Phật Mã - Thân Chinh & Phạt Chăm
  const state = freshState();
  state.players[0].heroId = "HERO_40"; // Lý Phật Mã (seat 1)
  state.players[1].heroId = "HERO_1";  // seat 2
  state.players[0].hp = 2; // mất máu để test hồi máu từ Phạt Chăm

  // Đánh Trảm đầu tiên gây sát thương -> Thân Chinh (+1 giới hạn Trảm)
  put(state, 1, card("SLASH_LPM_1", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  handlePlayCard(state, 1, "SLASH_LPM_1", 2);
  handleRespondAction(state, 2, false, null); // gây 1 sát thương
  assert.equal(state.players[0].extraSlashLimit, 1);

  // Đánh Trảm thứ 2 nhờ extraSlashLimit
  put(state, 1, card("SLASH_LPM_2", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  const playRes2 = handlePlayCard(state, 1, "SLASH_LPM_2", 2);
  assert.equal(playRes2.success, true);
  handleRespondAction(state, 2, false, null);

  // Phạt Chăm: gây >= 2 sát thương trong lượt -> hồi 1 Máu (từ 2 lên 3)
  assert.equal(state.players[0].hp, 3);
}

{
  // Test: 2v2 Disjoint Hero Pool Generation & Round 2 Exclusion (1..40)
  function testGenerate2v2RoundPools(draft, round) {
    const allIds = Array.from({ length: 40 }, (_, i) => i + 1);
    for (let i = allIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allIds[i], allIds[j]] = [allIds[j], allIds[i]];
    }
    if (round === 1) {
      if (draft.slots[0]) draft.slots[0].candidateHeroIds = allIds.slice(0, 8);
      if (draft.slots[1]) draft.slots[1].candidateHeroIds = allIds.slice(8, 16);
    } else if (round === 2) {
      const used = new Set(draft.slots.filter(s => s.isLocked).map(s => s.heroId));
      const remaining = allIds.filter(id => !used.has(id));
      if (draft.slots[2]) draft.slots[2].candidateHeroIds = remaining.slice(0, 8);
      if (draft.slots[3]) draft.slots[3].candidateHeroIds = remaining.slice(8, 16);
    }
  }

  const mockDraft = {
    modeId: "2v2",
    round: 1,
    activeSeats: [1, 2],
    slots: [
      { seat: 1, isLocked: false, heroId: 0, candidateHeroIds: [] },
      { seat: 2, isLocked: false, heroId: 0, candidateHeroIds: [] },
      { seat: 3, isLocked: false, heroId: 0, candidateHeroIds: [] },
      { seat: 4, isLocked: false, heroId: 0, candidateHeroIds: [] },
    ],
  };

  testGenerate2v2RoundPools(mockDraft, 1);
  const p1Pool = mockDraft.slots[0].candidateHeroIds;
  const p2Pool = mockDraft.slots[1].candidateHeroIds;

  assert.equal(p1Pool.length, 8);
  assert.equal(p2Pool.length, 8);
  // Ensure all candidates are within 1..40
  assert.ok(p1Pool.every(id => id >= 1 && id <= 40));
  assert.ok(p2Pool.every(id => id >= 1 && id <= 40));
  // Ensure disjoint: no overlap between active picker 1 and active picker 2
  const intersectionR1 = p1Pool.filter(id => p2Pool.includes(id));
  assert.equal(intersectionR1.length, 0, "Round 1 candidate pools must be mutually disjoint");

  // Pick heroes for round 1
  mockDraft.slots[0].heroId = p1Pool[0];
  mockDraft.slots[0].isLocked = true;
  mockDraft.slots[1].heroId = p2Pool[0];
  mockDraft.slots[1].isLocked = true;

  // Advance to round 2
  mockDraft.round = 2;
  mockDraft.activeSeats = [3, 4];
  testGenerate2v2RoundPools(mockDraft, 2);

  const p3Pool = mockDraft.slots[2].candidateHeroIds;
  const p4Pool = mockDraft.slots[3].candidateHeroIds;

  assert.equal(p3Pool.length, 8);
  assert.equal(p4Pool.length, 8);
  assert.ok(p3Pool.every(id => id >= 1 && id <= 40));
  assert.ok(p4Pool.every(id => id >= 1 && id <= 40));
  // Ensure disjoint between active picker 3 and active picker 4
  const intersectionR2 = p3Pool.filter(id => p4Pool.includes(id));
  assert.equal(intersectionR2.length, 0, "Round 2 candidate pools must be mutually disjoint");
  // Ensure heroes picked in Round 1 are NOT present in Round 2
  assert.ok(!p3Pool.includes(mockDraft.slots[0].heroId));
  assert.ok(!p3Pool.includes(mockDraft.slots[1].heroId));
  assert.ok(!p4Pool.includes(mockDraft.slots[0].heroId));
  assert.ok(!p4Pool.includes(mockDraft.slots[1].heroId));
}

{
  // Test: 2v2 Turn-1 draw reduces total Draw-Phase draw by 1 (instead of capping at 1)
  // and last player (seat 4) receives +1 starting card (5 total).
  const stateNormal = initGame("2v2-draw-normal", [
    { seat: 1, heroId: "HERO_1" },
    { seat: 2, heroId: "HERO_2" },
    { seat: 3, heroId: "HERO_3" },
    { seat: 4, heroId: "HERO_4" },
  ], "2v2");
  assert.equal(stateNormal.players[0].hand.length, 5, "2v2 seat 1 normal hero starts with 4 + 1 (2-1) = 5 cards");
  assert.equal(stateNormal.players[1].hand.length, 4, "2v2 seat 2 starts with 4 cards");
  assert.equal(stateNormal.players[2].hand.length, 4, "2v2 seat 3 starts with 4 cards");
  assert.equal(stateNormal.players[3].hand.length, 5, "2v2 last seat (seat 4) starts with 5 cards");

  const statePhungHai = initGame("2v2-draw-luc-dich", [
    { seat: 1, heroId: "HERO_16" },
    { seat: 2, heroId: "HERO_2" },
    { seat: 3, heroId: "HERO_3" },
    { seat: 4, heroId: "HERO_4" },
  ], "2v2");
  assert.equal(statePhungHai.players[0].hand.length, 5, "2v2 seat 1 Phùng Hải đầy máu không kích Lực Địch, rút 1 -> 5 cards");
  assert.equal(statePhungHai.players[3].hand.length, 5, "2v2 seat 4 still starts with 5 cards");

  const stateYLan = initGame("2v2-draw-nhiep-chinh", [
    { seat: 1, heroId: "HERO_43" },
    { seat: 2, heroId: "HERO_2" },
    { seat: 3, heroId: "HERO_3" },
    { seat: 4, heroId: "HERO_4" },
  ], "2v2");
  assert.equal(stateYLan.players[0].hand.length, 6, "2v2 seat 1 Ỷ Lan draws (2+1)-1 = 2 -> 6 cards");

  const stateThaiBinh = initGame("2v2-draw-thai-binh", [
    { seat: 1, heroId: "HERO_39" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_4" },
  ], "2v2");
  assert.equal(stateThaiBinh.players[0].hand.length, 7, "2v2 seat 1 Lý Công Uẩn draws (2+2)-1 = 3 -> 7 cards when nobody lost >= 2 HP");
  assert.equal(stateThaiBinh.players[0].thaiBinhBuff, 2);

  // When Thi Sách (HERO_3) starts at 2/4 HP, Thái Bình condition is not met -> draws only 1 -> 5 cards
  const stateThaiBinhBlocked = initGame("2v2-draw-thai-binh-blocked", [
    { seat: 1, heroId: "HERO_39" },
    { seat: 2, heroId: "HERO_2" },
    { seat: 3, heroId: "HERO_3" },
    { seat: 4, heroId: "HERO_4" },
  ], "2v2");
  assert.equal(stateThaiBinhBlocked.players[0].hand.length, 5, "Lý Công Uẩn does not trigger Thái Bình when Thi Sách starts with 2 missing HP");

  // Explicit drawCount=0 must clamp to 0 instead of falling back to 2
  const stateZeroDraw = freshState();
  stateZeroDraw.players[0].heroId = "HERO_1";
  stateZeroDraw.players[0].hand = [];
  stateZeroDraw.turnStart = { seat: 1, drawCount: 0 };
  continueTurnStart(stateZeroDraw);
  assert.equal(stateZeroDraw.players[0].hand.length, 0, "Explicit drawCount 0 draws 0 cards");

  // Dynasty mode stays unchanged: 4 starting cards for last seat, 2 base draw for seat 1
  const stateDynasty = initGame("dynasty-5-unchanged", [
    { seat: 1, heroId: "HERO_16", role: "KING" },
    { seat: 2, heroId: "HERO_2", role: "REBEL" },
    { seat: 3, heroId: "HERO_3", role: "REBEL" },
    { seat: 4, heroId: "HERO_4", role: "LOYALIST" },
    { seat: 5, heroId: "HERO_5", role: "SPY" },
  ], "dynasty_5");
  assert.equal(stateDynasty.players[0].hand.length, 6, "dynasty_5 seat 1 Phùng Hải đầy máu không kích Lực Địch, rút 2 -> 6 cards");
  assert.equal(stateDynasty.players[4].hand.length, 4, "dynasty_5 last seat stays at 4 starting cards");
}

{
  // Test: Đỗ Cảnh Thạc (Cát Cứ) draws 1 when another player uses any non-delayed single-target scroll,
  // and does NOT draw on own scrolls, delayed scrolls, AOE/multi-target scrolls, or recasts.
  assert.equal(
    SKILLS.CAT_CU.description,
    "Mỗi khi người khác sử dụng cẩm nang không trì hoãn và đơn mục tiêu, bạn rút 1 lá bài."
  );

  const setupCatCuState = (casterHeroId = "HERO_1") => {
    const s = freshState();
    s.players[0].heroId = casterHeroId; // seat 1 (caster)
    s.players[1].heroId = "HERO_26";    // seat 2 (Đỗ Cảnh Thạc - Cát Cứ)
    s.players[2].heroId = "HERO_2";     // seat 3
    s.players[3].heroId = "HERO_4";     // seat 4
    s._deck = Array.from({ length: 40 }, (_, i) => card(`DECK_CC_${i}`, "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
    return s;
  };

  // Single-target instant scrolls by another player trigger +1 draw
  const singleCases = [
    ["DISMANTLE", () => {
      const s = setupCatCuState();
      put(s, 3, card("TGT3", "Đỡ", CARD_SUBTYPES.DODGE));
      put(s, 1, card("SC", "Vườn Không Nhà Trống", CARD_SUBTYPES.DISMANTLE, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 3).success, true);
      return s;
    }],
    ["SNATCH", () => {
      const s = setupCatCuState();
      put(s, 4, card("TGT4", "Đỡ", CARD_SUBTYPES.DODGE));
      put(s, 1, card("SC", "Đột Kích Trộm Lương", CARD_SUBTYPES.SNATCH, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 4).success, true);
      return s;
    }],
    ["EX_NIHILO", () => {
      const s = setupCatCuState();
      put(s, 1, card("SC", "Dụng Binh Như Thần", CARD_SUBTYPES.EX_NIHILO, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 1).success, true);
      return s;
    }],
    ["DUEL", () => {
      const s = setupCatCuState();
      put(s, 1, card("SC", "Huyết Chiến", CARD_SUBTYPES.DUEL, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 3).success, true);
      return s;
    }],
    ["THUY_TRIEU_RUT", () => {
      const s = setupCatCuState();
      put(s, 3, card("TGT3", "Đỡ", CARD_SUBTYPES.DODGE));
      put(s, 1, card("SC", "Thủy Triều Rút", CARD_SUBTYPES.THUY_TRIEU_RUT, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 3).success, true);
      return s;
    }],
    ["PHU_DE_TRUU_TAN", () => {
      const s = setupCatCuState();
      s.players[2].equipments.push(card("EQ3", "Kiếm Thuận Thiên", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT));
      put(s, 1, card("SC", "Phủ Để Trừu Tân", CARD_SUBTYPES.PHU_DE_TRUU_TAN, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 3).success, true);
      return s;
    }],
    ["MUON_GUOM_DIET_DICH", () => {
      const s = setupCatCuState();
      s.players[2].equipments.push({ ...card("EQ3", "Kiếm Thuận Thiên", CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT), range: 2 });
      put(s, 1, card("SC", "Mượn Gươm Diệt Địch", CARD_SUBTYPES.MUON_GUOM_DIET_DICH, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 3, { targetSeat2: 4 }).success, true);
      return s;
    }],
    ["HICH_TUONG_SI_1_TARGET", () => {
      const s = setupCatCuState();
      put(s, 1, card("SC", "Hịch Tướng Sĩ", CARD_SUBTYPES.HICH_TUONG_SI, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 3).success, true);
      return s;
    }],
    ["KHO_NHUC_KE", () => {
      const s = setupCatCuState();
      put(s, 1, card("SC", "Khổ Nhục Kế", CARD_SUBTYPES.KHO_NHUC_KE, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 0).success, true);
      return s;
    }],
    ["TAU_VI_THUONG_SACH", () => {
      const s = setupCatCuState();
      s.players[0].equipments.push(card("EQ1", "Áo Bào Hoàng Tộc", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT));
      put(s, 1, card("SC", "Tẩu Vi Thượng Sách", CARD_SUBTYPES.TAU_VI_THUONG_SACH, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 0).success, true);
      return s;
    }],
    ["IRON_CHAIN_1_TARGET", () => {
      const s = setupCatCuState();
      put(s, 1, card("SC", "Xích Tâm Tỏa", CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "SC", 3, { targetSeats: [3] }).success, true);
      return s;
    }],
    ["TAY_PHU_DUEL", () => {
      const s = setupCatCuState("HERO_28");
      put(s, 1, card("C1", "Đỡ", CARD_SUBTYPES.DODGE));
      put(s, 1, card("C2", "Đỡ", CARD_SUBTYPES.DODGE));
      assert.equal(handleUseSkill(s, 1, "Tây Phu", 3, "C1|C2").success, true);
      return s;
    }],
    ["DINH_QUOC_DUEL", () => {
      const s = setupCatCuState("HERO_33");
      put(s, 1, { ...card("BLK1", "Đỡ", CARD_SUBTYPES.DODGE), suit: "Spade" });
      assert.equal(handleUseSkill(s, 1, "Định Quốc", 3, "BLK1").success, true);
      return s;
    }],
  ];

  for (const [label, run] of singleCases) {
    const s = run();
    assert.equal(s.players[1].hand.length, 1, `Cát Cứ must draw 1 card on ${label}`);
    assert.equal(s.actionHistory.some((a) => a.type === "CAT_CU_DRAW" && a.casterSeat === 2), true, `CAT_CU_DRAW action missing for ${label}`);
  }

  // Diệu Kế Phá Mưu by another seat (seat 3) triggers Cát Cứ (seat 2);
  // playing Diệu Kế Phá Mưu by Đỗ Cảnh Thạc himself does NOT trigger Cát Cứ.
  {
    const s = setupCatCuState();
    put(s, 3, card("NULL_3", "Diệu Kế Phá Mưu", CARD_SUBTYPES.FLAWLESS_DEFENSE, CARD_CATEGORIES.INSTANT_SCROLL));
    put(s, 1, card("AOE_1", "Giặc Tới", CARD_SUBTYPES.BARBARIAN_INVASION, CARD_CATEGORIES.INSTANT_SCROLL));
    assert.equal(handlePlayCard(s, 1, "AOE_1", 0).success, true);
    assert.equal(s.players[1].hand.length, 0, "Giặc Tới (AOE) must not trigger Cát Cứ before Diệu Kế");
    assert.equal(s.phase, "AWAIT_NULLIFY");
    assert.equal(handleRespondAction(s, 3, true, "NULL_3").success, true);
    assert.equal(s.players[1].hand.length, 1, "Diệu Kế Phá Mưu played by seat 3 must trigger Cát Cứ for seat 2");
  }
  {
    const s = setupCatCuState();
    put(s, 2, card("NULL_2", "Diệu Kế Phá Mưu", CARD_SUBTYPES.FLAWLESS_DEFENSE, CARD_CATEGORIES.INSTANT_SCROLL));
    put(s, 1, card("AOE_1", "Mưa Tên Liên Châu", CARD_SUBTYPES.ARROW_RAIN, CARD_CATEGORIES.INSTANT_SCROLL));
    assert.equal(handlePlayCard(s, 1, "AOE_1", 0).success, true);
    assert.equal(s.phase, "AWAIT_NULLIFY");
    assert.equal(handleRespondAction(s, 2, true, "NULL_2").success, true);
    assert.equal(s.players[1].hand.length, 0, "Self Diệu Kế Phá Mưu must not trigger Cát Cứ");
  }

  // Excluded cases: own casts, delayed scrolls, AOE scrolls, multi-target Xích Tâm Tỏa, recasts -> 0 draws
  const nonTriggerCases = [
    ["SELF_EX_NIHILO", () => {
      const s = setupCatCuState();
      s.turnSeat = 2;
      put(s, 2, card("SELF_DB", "Dụng Binh Như Thần", CARD_SUBTYPES.EX_NIHILO, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 2, "SELF_DB", 2).success, true);
      // Drew 2 from Dụng Binh Như Thần only (0 from Cát Cứ)
      assert.equal(s.players[1].hand.length, 2, "Self-cast must only draw from scroll itself, not Cát Cứ");
      assert.equal(s.actionHistory.some((a) => a.type === "CAT_CU_DRAW"), false);
      return null;
    }],
    ["DELAYED_SUPPLY_SHORTAGE", () => {
      const s = setupCatCuState();
      put(s, 1, card("DEL_CL", "Cắt Đường Lương", CARD_SUBTYPES.SUPPLY_SHORTAGE, CARD_CATEGORIES.DELAYED_SCROLL));
      assert.equal(handlePlayCard(s, 1, "DEL_CL", 4).success, true);
      return s;
    }],
    ["DELAYED_ACEDIA", () => {
      const s = setupCatCuState();
      put(s, 1, card("DEL_TA", "Trầm Ảo Sa Bẫy", CARD_SUBTYPES.ACEDIA, CARD_CATEGORIES.DELAYED_SCROLL));
      assert.equal(handlePlayCard(s, 1, "DEL_TA", 3).success, true);
      return s;
    }],
    ["DELAYED_BAI_COC", () => {
      const s = setupCatCuState();
      put(s, 1, card("DEL_BC", "Bãi Cọc Bạch Đằng", CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL));
      assert.equal(handlePlayCard(s, 1, "DEL_BC", 3).success, true);
      return s;
    }],
    ["DELAYED_DAI_HONG_THUY", () => {
      const s = setupCatCuState();
      put(s, 1, card("DEL_DH", "Đại Hồng Thủy", CARD_SUBTYPES.DAI_HONG_THUY, CARD_CATEGORIES.DELAYED_SCROLL));
      assert.equal(handlePlayCard(s, 1, "DEL_DH", 1).success, true);
      return s;
    }],
    ["AOE_HARVEST", () => {
      const s = setupCatCuState();
      put(s, 1, card("AOE_MK", "Mở Kho Cứu Tế", CARD_SUBTYPES.HARVEST, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "AOE_MK", 0).success, true);
      return s;
    }],
    ["AOE_MO_YEN_TIEC", () => {
      const s = setupCatCuState();
      put(s, 1, card("AOE_MY", "Mở Yến Tiệc", CARD_SUBTYPES.MO_YEN_TIEC, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "AOE_MY", 0).success, true);
      return s;
    }],
    ["MULTI_IRON_CHAIN_2_TARGETS", () => {
      const s = setupCatCuState();
      put(s, 1, card("IC_2", "Xích Tâm Tỏa", CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "IC_2", 3, { targetSeats: [3, 4] }).success, true);
      return s;
    }],
    ["RECAST_IRON_CHAIN", () => {
      const s = setupCatCuState();
      put(s, 1, card("IC_R", "Xích Tâm Tỏa", CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "IC_R", 0, { recast: true }).success, true);
      return s;
    }],
    ["RECAST_HICH_TUONG_SI", () => {
      const s = setupCatCuState();
      put(s, 1, card("HC_R", "Hịch Tướng Sĩ", CARD_SUBTYPES.HICH_TUONG_SI, CARD_CATEGORIES.INSTANT_SCROLL));
      assert.equal(handlePlayCard(s, 1, "HC_R", 0, { recast: true }).success, true);
      return s;
    }],
  ];

  for (const [label, run] of nonTriggerCases) {
    const s = run();
    if (s) {
      assert.equal(s.players[1].hand.length, 0, `Cát Cứ must NOT trigger on ${label}`);
      assert.equal(s.actionHistory.some((a) => a.type === "CAT_CU_DRAW"), false, `Unexpected CAT_CU_DRAW on ${label}`);
    }
  }
}

// Kiều Thuận (HERO_27) — Phòng Duyện:
// "Nếu đang mất máu, cuối lượt bạn lật xem 6 lá trên cùng và chọn lấy những lá khác màu nhau."
// Lưu ý 4 màu: Heart=Đỏ, Diamond=Trắng, Club=Vàng, Spade=Đen.
{
  assert.equal(
    SKILLS.PHONG_DUYEN.description,
    "Nếu đang mất máu, cuối lượt bạn lật xem 6 lá trên cùng và chọn lấy những lá khác màu nhau."
  );

  function setupPhongDuyenState({ hp = 4, deckCards = null, discardCards = null, hand = [] } = {}) {
    const s = freshState();
    const kt = s.players.find((p) => p.seat === 1);
    kt.heroId = "HERO_27";
    kt.generalName = "Kiều Thuận";
    kt.skills = ["HOI_HO", "PHONG_DUYEN"];
    kt.maxHp = 4;
    kt.hp = hp;
    kt.hand = hand;
    kt.usedSkills = {};
    if (deckCards) s._deck = deckCards;
    if (discardCards) s._discard = discardCards;
    s.deckCount = s._deck.length;
    s.discardCount = s._discard.length;
    return s;
  }

  function suitedCard(id, suit, rank = 5, name = `Lá ${id}`, subType = CARD_SUBTYPES.SLASH, category = CARD_CATEGORIES.BASIC) {
    return { id, name, suit, rank, category, subType, desc: "test" };
  }

  // 1. Đầy máu (hp === maxHp) -> không kích hoạt khi kết thúc lượt (không dư bài lẫn dư bài)
  {
    const sFullNoDiscard = setupPhongDuyenState({ hp: 4, hand: [suitedCard("KT_KEEP", "Heart", 2)] });
    assert.equal(handleEndTurn(sFullNoDiscard, 1).success, true);
    assert.notEqual(sFullNoDiscard.phase, "AWAIT_PHONG_DUYEN");
    assert.equal(sFullNoDiscard.pendingPhongDuyen, undefined);
    assert.equal(sFullNoDiscard.turnSeat, 2);

    const sFullWithDiscard = setupPhongDuyenState({
      hp: 4,
      hand: [1, 2, 3, 4, 5].map((n) => suitedCard(`KT_FULL_${n}`, "Spade", n)),
    });
    assert.equal(handleEndTurn(sFullWithDiscard, 1).success, true);
    assert.equal(sFullWithDiscard.phase, "DISCARD");
    assert.equal(handleDiscardCards(sFullWithDiscard, 1, ["KT_FULL_1"]).success, true);
    assert.notEqual(sFullWithDiscard.phase, "AWAIT_PHONG_DUYEN");
    assert.equal(sFullWithDiscard.turnSeat, 2);
  }

  // 2. Mất máu -> lật 6 lá trên cùng, từ chối chọn trùng trong BẤT KỲ cặp cùng màu nào (4 màu) và cho phép chọn tối đa 4 lá khác màu
  {
    const top6RedWhite = [
      suitedCard("PD_D2", "Diamond", 3), // top 6th
      suitedCard("PD_H2", "Heart", 4),
      suitedCard("PD_S1", "Spade", 9, "Đào S1", CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC),
      suitedCard("PD_C1", "Club", 8),
      suitedCard("PD_D1", "Diamond", 10),
      suitedCard("PD_H1", "Heart", 11, "Hồng H1", CARD_SUBTYPES.WU_ZHONG, CARD_CATEGORIES.INSTANT_SCROLL), // top 1st
    ];
    const s = setupPhongDuyenState({
      hp: 2,
      deckCards: [
        suitedCard("DECK_B1", "Club", 1),
        suitedCard("DECK_B2", "Spade", 2),
        suitedCard("DECK_B3", "Heart", 3),
        suitedCard("DECK_B4", "Diamond", 4),
        ...top6RedWhite,
      ],
      discardCards: [],
      hand: [],
    });

    assert.equal(handleEndTurn(s, 1).success, true);
    assert.equal(s.phase, "AWAIT_PHONG_DUYEN");
    assert.equal(s.waitingTargetSeat, 1);
    assert.equal(s.waitingReactionType, "PHONG_DUYEN");
    assert.equal(s.pendingPhongDuyen.cards.length, 6);

    const viewSelf = sanitizeGameStateForClient(s, 1);
    const viewOther = sanitizeGameStateForClient(s, 2);
    assert.equal(viewSelf.pendingPhongDuyen.casterSeat, 1);
    assert.equal(viewSelf.pendingPhongDuyen.cards.length, 6);
    assert.equal(viewOther.pendingPhongDuyen.cards.length, 6);

    // Không được chọn 2 lá Đỏ (Heart + Heart) hay 2 lá Trắng (Diamond + Diamond)
    assert.ok(handleRespondAction(s, 1, true, null, null, ["PD_H1", "PD_H2"]).error);
    assert.ok(handleRespondAction(s, 1, true, null, null, ["PD_D1", "PD_D2"]).error);
    assert.equal(s.phase, "AWAIT_PHONG_DUYEN");

    // Chọn đủ 4 lá thuộc 4 màu (Heart Đỏ, Diamond Trắng, Club Vàng, Spade Đen) -> thành công!
    const ok = handleRespondAction(s, 1, true, null, null, ["PD_H1", "PD_D1", "PD_C1", "PD_S1"]);
    assert.equal(ok.success, true);
    assert.equal(s.pendingPhongDuyen, undefined);
    const kt = s.players.find((p) => p.seat === 1);
    assert.deepEqual(kt.hand.map((c) => c.id).sort(), ["PD_C1", "PD_D1", "PD_H1", "PD_S1"].sort());
    assert.equal(s._discard.some((c) => c.id === "PD_H2"), true);
    assert.equal(s._discard.some((c) => c.id === "PD_D2"), true);
    assert.equal(s.actionHistory.some((a) => a.type === "PHONG_DUYEN_TRIGGERED" && a.cards?.length === 4), true);
    assert.equal(s.turnSeat, 2);
  }

  // 3. Từ chối trùng màu cho Club (Vàng) và Spade (Đen) + từ chối nhận (0 lá -> tất cả vào discard)
  {
    const top6YellowBlack = [
      suitedCard("PD2_S2", "Spade", 2),
      suitedCard("PD2_C2", "Club", 3),
      suitedCard("PD2_H1", "Heart", 5),
      suitedCard("PD2_D1", "Diamond", 6),
      suitedCard("PD2_C1", "Club", 9),
      suitedCard("PD2_S1", "Spade", 10),
    ];
    const s = setupPhongDuyenState({
      hp: 3,
      deckCards: [
        suitedCard("PD2_B1", "Heart", 1),
        suitedCard("PD2_B2", "Diamond", 2),
        suitedCard("PD2_B3", "Club", 3),
        suitedCard("PD2_B4", "Spade", 4),
        ...top6YellowBlack,
      ],
      discardCards: [],
      hand: [],
    });

    assert.equal(handleEndTurn(s, 1).success, true);
    assert.equal(s.phase, "AWAIT_PHONG_DUYEN");
    assert.ok(handleRespondAction(s, 1, true, null, null, ["PD2_C1", "PD2_C2"]).error);
    assert.ok(handleRespondAction(s, 1, true, null, null, ["PD2_S1", "PD2_S2"]).error);

    const declined = handleRespondAction(s, 1, false, null, null, []);
    assert.equal(declined.success, true);
    const kt = s.players.find((p) => p.seat === 1);
    assert.equal(kt.hand.length, 0);
    assert.equal(s._discard.length, 6);
    assert.equal(s.actionHistory.some((a) => a.type === "PHONG_DUYEN_DECLINED"), true);
    assert.equal(s.turnSeat, 2);
  }

  // 4. Sau DISCARD + bài úp còn < 6 lá (tự xào lại discard để đủ 6 lá) + snapshot hydrate mid-AWAIT_PHONG_DUYEN
  {
    const s = setupPhongDuyenState({
      hp: 1,
      hand: [1, 2].map((n) => suitedCard(`KT_EXCESS_${n}`, "Heart", n)),
      deckCards: [suitedCard("D_A", "Heart", 7), suitedCard("D_B", "Diamond", 8)],
      discardCards: [
        suitedCard("DIS_1", "Club", 4),
        suitedCard("DIS_2", "Spade", 5),
        suitedCard("DIS_3", "Heart", 6),
        suitedCard("DIS_4", "Diamond", 9),
      ],
    });

    assert.equal(handleEndTurn(s, 1).success, true);
    assert.equal(s.phase, "DISCARD");
    assert.equal(handleDiscardCards(s, 1, ["KT_EXCESS_1"]).success, true);
    assert.equal(s.phase, "AWAIT_PHONG_DUYEN");
    // 2 lá deck + (1 lá vừa bỏ + 4 lá discard = 5) -> đủ 6 lá lật lên, còn lại 1 lá trong deck
    assert.equal(s.pendingPhongDuyen.cards.length, 6);

    const snapshot = JSON.parse(JSON.stringify(s));
    const rehydrated = hydrateGameState(snapshot);
    assert.equal(rehydrated.phase, "AWAIT_PHONG_DUYEN");
    assert.equal(rehydrated.pendingPhongDuyen.casterSeat, 1);
    assert.equal(rehydrated.pendingPhongDuyen.cards.length, 6);
    assert.equal(handleRespondAction(rehydrated, 1, true, null, null, [rehydrated.pendingPhongDuyen.cards[0].id]).success, true);
    assert.equal(rehydrated.turnSeat, 2);
  }

  // 5. AI & Fallback tự động lấy tối đa 4 lá thuộc 4 màu (ưu tiên giá trị cao nhất mỗi màu)
  {
    const aiDeck = [
      suitedCard("AI_D_LOW", "Diamond", 2),
      suitedCard("AI_H_LOW", "Heart", 3),
      suitedCard("AI_S_BEST", "Spade", 9, "Đào Đen", CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC),
      suitedCard("AI_C_BEST", "Club", 11, "Vô Trung", CARD_SUBTYPES.WU_ZHONG, CARD_CATEGORIES.INSTANT_SCROLL),
      suitedCard("AI_D_BEST", "Diamond", 12, "Né Trắng", CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC),
      suitedCard("AI_H_BEST", "Heart", 13, "Trảm Đỏ", CARD_SUBTYPES.SLASH, CARD_CATEGORIES.BASIC),
    ];

    const sAi = setupPhongDuyenState({ hp: 2, deckCards: [...aiDeck], discardCards: [], hand: [] });
    sAi.players[0].isAI = true;
    assert.equal(handleEndTurn(sAi, 1).success, true);
    assert.equal(sAi.phase, "AWAIT_PHONG_DUYEN");
    assert.equal(handleAIReaction(sAi, 1).success, true);
    assert.deepEqual(
      sAi.players[0].hand.map((c) => c.id).sort(),
      ["AI_C_BEST", "AI_D_BEST", "AI_H_BEST", "AI_S_BEST"].sort()
    );
    assert.equal(sAi.turnSeat, 2);

    const sFallback = setupPhongDuyenState({
      hp: 2,
      deckCards: aiDeck.map((c) => ({ ...c, id: `FB_${c.id}` })),
      discardCards: [],
      hand: [],
    });
    assert.equal(handleEndTurn(sFallback, 1).success, true);
    assert.equal(sFallback.phase, "AWAIT_PHONG_DUYEN");
    const fbRes = executeFallbackReactionForSeat(sFallback, 1, sFallback.players[0]);
    assert.equal(fbRes.success, true);
    assert.equal(sFallback.players[0].hand.length, 4);
    assert.equal(sFallback.turnSeat, 2);
  }
}

// Nguyễn Siêu (HERO_28) — Liệt Chiến:
// "Khi tham gia vào lá Huyết Chiến, nếu bạn là người chiến thắng, hồi 1 Máu. Nếu không thắng, rút 1 lá."
{
  assert.equal(
    SKILLS.LIET_CHIEN.description,
    "Khi tham gia vào lá Huyết Chiến, nếu bạn là người chiến thắng, hồi 1 Máu. Nếu không thắng, rút 1 lá."
  );

  function setupLietChienState({ seat = 1, hp = 4, turnSeat = 1 } = {}) {
    const s = freshState();
    s.turnSeat = turnSeat;
    const ns = s.players.find((p) => p.seat === seat);
    ns.heroId = "HERO_28";
    ns.generalName = "Nguyễn Siêu";
    ns.skills = ["LIET_CHIEN", "TAY_PHU"];
    ns.maxHp = 4;
    ns.hp = hp;
    return s;
  }

  // 1a. Thắng Huyết Chiến khi đang mất máu -> hồi 1 Máu, KHÔNG rút thêm bài
  {
    const s = setupLietChienState({ seat: 1, hp: 2, turnSeat: 1 });
    const ns = s.players.find((p) => p.seat === 1);
    const foe = s.players.find((p) => p.seat === 2);
    ns.hand = [card("LC_DUEL_WIN", "Huyết Chiến", CARD_SUBTYPES.BLOOD_BATTLE, CARD_CATEGORIES.INSTANT_SCROLL)];
    foe.hand = [];
    s._deck.push(card("LC_NOT_DRAWN_WIN", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC));

    assert.equal(handlePlayCard(s, 1, "LC_DUEL_WIN", 2).success, true);
    assert.equal(s.phase, "AWAIT_DUEL");
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
    assert.equal(ns.hp, 3);
    assert.equal(ns.hand.length, 0);
    assert.equal(foe.hp, 3);
    assert.equal(s.actionHistory.some((a) => a.type === "LIET_CHIEN_HEAL" && a.casterSeat === 1), true);
    assert.equal(s.actionHistory.some((a) => a.type === "LIET_CHIEN_DRAW"), false);
  }

  // 1b. Thắng Huyết Chiến khi đang đầy máu -> giữ 4/4 Máu, KHÔNG rút bài
  {
    const s = setupLietChienState({ seat: 1, hp: 4, turnSeat: 1 });
    const ns = s.players.find((p) => p.seat === 1);
    ns.hand = [card("LC_DUEL_FULL", "Huyết Chiến", CARD_SUBTYPES.BLOOD_BATTLE, CARD_CATEGORIES.INSTANT_SCROLL)];
    assert.equal(handlePlayCard(s, 1, "LC_DUEL_FULL", 2).success, true);
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
    assert.equal(ns.hp, 4);
    assert.equal(ns.hand.length, 0);
    assert.equal(s.actionHistory.some((a) => a.type === "LIET_CHIEN_DRAW"), false);
  }

  // 2. Bị Huyết Chiến và thua (không thắng) -> rút 1 lá bài và mất 1 Máu (không hồi)
  {
    const s = setupLietChienState({ seat: 2, hp: 3, turnSeat: 1 });
    const foe = s.players.find((p) => p.seat === 1);
    const ns = s.players.find((p) => p.seat === 2);
    foe.hand = [card("LC_FOE_DUEL", "Huyết Chiến", CARD_SUBTYPES.BLOOD_BATTLE, CARD_CATEGORIES.INSTANT_SCROLL)];
    ns.hand = [];
    s._deck.push(card("LC_LOSE_DRAW_CARD", "Né", CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC));

    assert.equal(handlePlayCard(s, 1, "LC_FOE_DUEL", 2).success, true);
    assert.equal(s.phase, "AWAIT_DUEL");
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
    assert.equal(ns.hp, 2);
    assert.deepEqual(ns.hand.map((c) => c.id), ["LC_LOSE_DRAW_CARD"]);
    assert.equal(s.actionHistory.some((a) => a.type === "LIET_CHIEN_DRAW" && a.casterSeat === 2), true);
    assert.equal(s.actionHistory.some((a) => a.type === "LIET_CHIEN_HEAL"), false);
  }

  // 3. Chủ động dùng Tây Phu (Huyết Chiến) nhưng thua -> vẫn tính không thắng và rút 1 lá bài
  {
    const s = setupLietChienState({ seat: 1, hp: 3, turnSeat: 1 });
    const ns = s.players.find((p) => p.seat === 1);
    const foe = s.players.find((p) => p.seat === 2);
    ns.hand = [
      card("TP_COST_1", "Né", CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC),
      card("TP_COST_2", "Bánh Chưng", CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC),
    ];
    foe.hand = [card("FOE_SLASH_COUNTER", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC)];
    s._deck.push(card("LC_TAY_PHU_LOSE_DRAW", "Vô Trung Sinh Hữu", CARD_SUBTYPES.EX_NIHILO, CARD_CATEGORIES.INSTANT_SCROLL));

    assert.equal(handleUseSkill(s, 1, "Tây Phu", 2, "TP_COST_1|TP_COST_2").success, true);
    assert.equal(s.phase, "AWAIT_DUEL");
    assert.equal(s.waitingTargetSeat, 2);
    assert.equal(handleRespondAction(s, 2, true, "FOE_SLASH_COUNTER").success, true);
    assert.equal(s.waitingTargetSeat, 1);
    assert.equal(handleRespondAction(s, 1, false, null).success, true);
    assert.equal(ns.hp, 2);
    assert.deepEqual(ns.hand.map((c) => c.id), ["LC_TAY_PHU_LOSE_DRAW"]);
    assert.equal(s.actionHistory.some((a) => a.type === "LIET_CHIEN_DRAW" && a.casterSeat === 1), true);
  }

  // 4. Đang còn 1 Máu mà thua Huyết Chiến -> rút 1 lá trước khi vào Cận Tử (có thể bốc trúng Bánh Chưng để tự cứu)
  {
    const s = setupLietChienState({ seat: 2, hp: 1, turnSeat: 1 });
    const foe = s.players.find((p) => p.seat === 1);
    const ns = s.players.find((p) => p.seat === 2);
    foe.hand = [card("LC_NEAR_DEATH_DUEL", "Huyết Chiến", CARD_SUBTYPES.BLOOD_BATTLE, CARD_CATEGORIES.INSTANT_SCROLL)];
    ns.hand = [];
    s._deck.push(card("LC_CLUTCH_PEACH", "Bánh Chưng", CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC));

    assert.equal(handlePlayCard(s, 1, "LC_NEAR_DEATH_DUEL", 2).success, true);
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
    assert.equal(ns.hp, 0);
    assert.equal(s.phase, "AWAIT_NEAR_DEATH");
    assert.deepEqual(ns.hand.map((c) => c.id), ["LC_CLUTCH_PEACH"]);
    assert.equal(s.actionHistory.some((a) => a.type === "LIET_CHIEN_DRAW" && a.casterSeat === 2), true);
  }
}

// Kiều Thuận (HERO_27) — Hồi Hồ:
// "Nếu trong lượt của mình bạn không sử dụng lá Trảm nào, sát thương đầu tiên bạn nhận cho tới lượt kế tiếp của bạn được giảm đi 1 điểm."
{
  function setupHoiHoState({ seat = 1, hp = 4, turnSeat = 1 } = {}) {
    const s = freshState();
    s.turnSeat = turnSeat;
    const kt = s.players.find((p) => p.seat === seat);
    kt.heroId = "HERO_27";
    kt.generalName = "Kiều Thuận";
    kt.skills = ["HOI_HO", "PHONG_DUYEN"];
    kt.maxHp = 4;
    kt.hp = hp;
    kt.usedSlashInOwnTurn = false;
    kt.hoiHoShieldActive = false;
    return s;
  }

  // 1. Dùng Trảm trong lượt của mình (dù bị Đỡ) -> kết thúc lượt KHÔNG được kích hoạt Hồi Hồ
  {
    const s = setupHoiHoState({ seat: 1, hp: 4, turnSeat: 1 });
    const kt = s.players.find((p) => p.seat === 1);
    const foe = s.players.find((p) => p.seat === 2);
    kt.hand = [card("KT_SLASH", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC)];
    foe.hand = [card("FOE_DODGE", "Đỡ", CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];

    assert.equal(handlePlayCard(s, 1, "KT_SLASH", 2).success, true);
    assert.equal(kt.usedSlashInOwnTurn, true);
    assert.equal(handleRespondAction(s, 2, true, "FOE_DODGE").success, true);
    assert.equal(handleEndTurn(s, 1).success, true);
    assert.equal(s.turnSeat, 2);
    assert.equal(kt.hoiHoShieldActive, false);

    applyDamageToPlayer(s, 1, 2, "Trảm Hỏa", "FIRE", false, { attackerSeat: 2 });
    assert.equal(kt.hp, 2, "Used Trảm in own turn -> Hồi Hồ must NOT reduce damage");
    assert.equal(s.actionHistory.some((a) => a.type === "HOI_HO_REDUCED"), false);
  }

  // 2. KHÔNG dùng Trảm trong lượt -> sát thương đầu tiên giảm 1, sát thương thứ 2 giữ nguyên
  {
    const s = setupHoiHoState({ seat: 1, hp: 4, turnSeat: 1 });
    const kt = s.players.find((p) => p.seat === 1);
    assert.equal(handleEndTurn(s, 1).success, true);
    assert.equal(s.turnSeat, 2);
    assert.equal(kt.hoiHoShieldActive, true);

    const snap = hydrateGameState(JSON.parse(JSON.stringify(s)));
    const snapKt = snap.players.find((p) => p.seat === 1);
    assert.equal(snapKt.hoiHoShieldActive, true);

    applyDamageToPlayer(snap, 1, 2, "Huyết Chiến", "NORMAL", false, { attackerSeat: 2 });
    assert.equal(snapKt.hp, 3, "First damage reduced from 2 to 1 by Hồi Hồ");
    assert.equal(snapKt.hoiHoShieldActive, false);
    assert.equal(snap.actionHistory.some((a) => a.type === "HOI_HO_REDUCED" && a.targetSeat === 1), true);

    applyDamageToPlayer(snap, 1, 2, "Sát thương thứ 2", "NORMAL", false, { attackerSeat: 3 });
    assert.equal(snapKt.hp, 1, "Second damage before next turn must NOT be reduced");
  }

  // 3. Hồi Hồ hết hạn khi bước vào lượt kế tiếp của chính Kiều Thuận
  {
    const s = setupHoiHoState({ seat: 1, hp: 4, turnSeat: 1 });
    const kt = s.players.find((p) => p.seat === 1);
    for (const seat of [1, 2, 3, 4]) {
      const turnRes = handleEndTurn(s, seat);
      assert.equal(turnRes.success, true);
      if (seat === 1) assert.equal(kt.hoiHoShieldActive, true);
    }
    assert.equal(s.turnSeat, 1);
    assert.equal(kt.hoiHoShieldActive, false, "Hồi Hồ expires once Kiều Thuận's next turn starts");
    assert.equal(kt.usedSlashInOwnTurn, false);
  }
}

{
  // Lã Đường (HERO_29) - Ưu Thiếp rework: cướp 1 lá (tay / trang bị / phán xét) của mục tiêu trước khi Trảm có tác dụng
  assert.equal(
    SKILLS.UU_THIEP.description,
    "Khi bạn sử dụng Trảm, có thể cướp 1 lá của mục tiêu trước khi nó có tác dụng."
  );

  // 1. Cướp Giáp Đồng Sơn Vi trước khi Trảm Thường kiểm tra Giáp -> Trảm KHÔNG bị chặn và gây sát thương
  {
    const s = freshState();
    s.players[0].heroId = "HERO_29";
    s.players[0].generalName = "Lã Đường";
    s.players[1].heroId = "HERO_1";
    s.players[1].equipments.push(card("GDSV_1", "Giáp Đồng Sơn Vi", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT));
    put(s, 1, card("SLASH_GDSV", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, "Heart", 7));
    const discardBefore = s._discard.length;

    assert.equal(handlePlayCard(s, 1, "SLASH_GDSV", 2).success, true);
    assert.equal(s.phase, "AWAIT_TARGET_CARD");
    assert.equal(s.targetCardSelection.effectType, "UU_THIEP");
    assert.equal(s.slashesUsedThisTurn, 1);
    assert.equal(s._discard.length, discardBefore + 1);

    // Round-trip hydrate giữa lúc chờ Ưu Thiếp
    const snap = hydrateGameState(JSON.parse(JSON.stringify(s)));
    assert.equal(snap.phase, "AWAIT_TARGET_CARD");
    assert.ok(snap.targetCardSelection.uuThiepSlash?.slashCard);

    assert.equal(handleRespondAction(snap, 1, true, null, "EQUIPMENT:GDSV_1:2").success, true);
    assert.equal(snap.players[0].hand.some((c) => c.id === "GDSV_1"), true);
    assert.equal(snap.players[1].equipments.length, 0);
    assert.equal(snap.slashesUsedThisTurn, 1, "Không được tính đúp lượt Trảm sau Ưu Thiếp");
    assert.equal(snap._discard.length, discardBefore + 1, "Không được bỏ đúp lá Trảm sau Ưu Thiếp");
    assert.equal(snap.phase, "AWAIT_SLASH_DEFENSE", "Mất Giáp Đồng Sơn Vi nên Trảm Thường phải đi tiếp vào đỡ đòn");

    assert.equal(handleRespondAction(snap, 2, false, null).success, true);
    assert.equal(snap.players[1].hp, 3);
    assert.equal(snap.phase, "PLAY");
  }

  // 2. Cướp Giáp Tây Sơn trước Trảm Đen + bảo toàn hiệu ứng Hủ Rượu (+1 sát thương)
  {
    const s = freshState();
    s.players[0].heroId = "HERO_29";
    s.players[1].heroId = "HERO_1";
    s.players[1].equipments.push(card("GTS_1", "Giáp Tây Sơn", CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT));
    put(s, 1, card("WINE_UT", "Hủ Rượu", CARD_SUBTYPES.WINE, CARD_CATEGORIES.BASIC, "Spade", 3));
    put(s, 1, card("SLASH_BLACK", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, "Spade", 9));

    assert.equal(handlePlayCard(s, 1, "WINE_UT", 1).success, true);
    assert.equal(handlePlayCard(s, 1, "SLASH_BLACK", 2).success, true);
    assert.equal(s.phase, "AWAIT_TARGET_CARD");

    assert.equal(handleRespondAction(s, 1, true, null, "EQUIPMENT:GTS_1:2").success, true);
    assert.equal(s.phase, "AWAIT_SLASH_DEFENSE");
    assert.equal(s.activeCard.damage, 2, "Hủ Rượu +1 sát thương phải còn nguyên sau Ưu Thiếp");
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
    assert.equal(s.players[1].hp, 2);
  }

  // 3. Cướp lá Đỡ duy nhất trên tay mục tiêu trước khi phòng thủ + bảo toàn ẩn danh lá trên tay trong sanitizer
  {
    const s = freshState();
    s.players[0].heroId = "HERO_29";
    s.players[1].heroId = "HERO_1";
    put(s, 2, card("SECRET_DODGE", "Đỡ", CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, "Diamond", 2));
    put(s, 1, card("SLASH_STEAL_DODGE", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, "Heart", 5));

    assert.equal(handlePlayCard(s, 1, "SLASH_STEAL_DODGE", 2).success, true);
    assert.equal(s.phase, "AWAIT_TARGET_CARD");
    const casterView = sanitizeGameStateForClient(s, 1);
    assert.equal(casterView.targetCardSelection.options[0].zone, "HAND");
    assert.equal(casterView.targetCardSelection.options[0].card, null, "Không được lộ tên lá trên tay mục tiêu");

    assert.equal(handleRespondAction(s, 1, true, null, "HAND:0").success, true);
    assert.equal(s.players[0].hand.some((c) => c.id === "SECRET_DODGE"), true);
    assert.equal(s.players[1].hand.length, 0);
    assert.equal(s.phase, "AWAIT_SLASH_DEFENSE");
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
    assert.equal(s.players[1].hp, 3);
  }

  // 4. Cướp lá Cẩm Nang Trì Hoãn (JUDGEMENT) của mục tiêu trước khi Trảm có tác dụng
  {
    const s = freshState();
    s.players[0].heroId = "HERO_29";
    s.players[1].heroId = "HERO_1";
    s.players[1].judgements.push(card("TRAM_AO_1", "Trầm Ảo Sa Bẫy", CARD_SUBTYPES.ACEDIA, CARD_CATEGORIES.DELAYED_SCROLL));
    put(s, 1, card("SLASH_JDG", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));

    assert.equal(handlePlayCard(s, 1, "SLASH_JDG", 2).success, true);
    assert.equal(s.phase, "AWAIT_TARGET_CARD");
    assert.equal(handleRespondAction(s, 1, true, null, "JUDGEMENT:TRAM_AO_1:2").success, true);
    assert.equal(s.players[0].hand.some((c) => c.id === "TRAM_AO_1"), true);
    assert.equal(s.players[1].judgements.length, 0);
    assert.equal(s.phase, "AWAIT_SLASH_DEFENSE");
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
  }

  // 5. AI & fallback hết giờ: AI cướp trang bị địch, nhưng từ chối nếu địch chỉ có Cẩm Nang Trì Hoãn; hết giờ cũng bỏ qua sạch
  {
    const s = freshState();
    s.players[0].heroId = "HERO_29";
    s.players[1].heroId = "HERO_1";
    s.players[1].judgements.push(card("CAT_LUONG_ONLY", "Cắt Đường Lương", CARD_SUBTYPES.SUPPLY_SHORTAGE, CARD_CATEGORIES.DELAYED_SCROLL));
    put(s, 1, card("SLASH_AI_SKIP", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));

    assert.equal(handlePlayCard(s, 1, "SLASH_AI_SKIP", 2).success, true);
    assert.equal(s.phase, "AWAIT_TARGET_CARD");
    assert.equal(handleAIReaction(s, 1).success, true);
    assert.equal(s.players[1].judgements.length, 1, "AI không nên tự cướp Cắt Đường Lương bất lợi từ địch");
    assert.equal(s.phase, "AWAIT_SLASH_DEFENSE");
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
    assert.equal(s.phase, "PLAY");

    // Hết giờ (fallback) cũng bỏ qua an toàn và tiếp tục Trảm
    s.slashesUsedThisTurn = 0;
    put(s, 1, card("SLASH_TIMEOUT", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
    assert.equal(handlePlayCard(s, 1, "SLASH_TIMEOUT", 2).success, true);
    assert.equal(s.phase, "AWAIT_TARGET_CARD");
    assert.equal(executeFallbackReactionForSeat(s, 1, s.players[0]).success, true);
    assert.equal(s.phase, "AWAIT_SLASH_DEFENSE");
    assert.equal(handleRespondAction(s, 2, false, null).success, true);
    assert.equal(s.phase, "PLAY");
  }
}

{
  // Đeo Hổ Phù Trần Triều KHÔNG được phép kích hoạt kỹ năng Điểm Trống (Trống Đồng Đông Sơn)
  const s = freshState();
  s.players[0].equipments.push(card("D80_BV_H4_HoPhu", "Hổ Phù Trần Triều", CARD_SUBTYPES.BRONZE_DRUM, CARD_CATEGORIES.EQUIPMENT, "Heart", 2));
  put(s, 1, card("HO_PHU_GIFT", "Đỡ", CARD_SUBTYPES.DODGE));
  put(s, 2, card("FOE_HAND_1", "Trảm", CARD_SUBTYPES.ATTACK_NORMAL));
  put(s, 3, card("ALLY_HAND_1", "Bánh Chưng", CARD_SUBTYPES.PEACH));

  const drumAttempt = handleUseSkill(s, 1, "Điểm Trống", 2);
  assert.match(drumAttempt.error, /chưa trang bị Trống Đồng/);
  assert.equal(s.phase, "PLAY");
  assert.equal(s.drumSelection, null);

  // AI đeo Hổ Phù Trần Triều không tự kích hoạt Điểm Trống
  s.players[0].isBot = true;
  for (let step = 0; step < 5 && s.turnSeat === 1 && s.phase === "PLAY"; step++) {
    const aiStep = handleAIStep(s, 1);
    assert.notEqual(s.phase, "AWAIT_DRUM_CHOICE", "AI đeo Hổ Phù không được kích hoạt Điểm Trống");
    assert.equal(aiStep?.state?.lastDelta?.type === "DRUM_PROMPT", false);
  }
  s.players[0].isBot = false;

  // Khi đeo Hổ Phù Trần Triều hợp lệ thì vẫn giao bài bình thường (1 lần/lượt) và rút 1 lá khi đồng đội dùng lá đó
  const s2 = freshState();
  s2.players[0].equipments.push(card("D80_BV_H4_HoPhu", "Hổ Phù Trần Triều", CARD_SUBTYPES.BRONZE_DRUM, CARD_CATEGORIES.EQUIPMENT, "Heart", 2));
  put(s2, 1, card("HO_PHU_WINE", "Hủ Rượu", CARD_SUBTYPES.WINE));
  s2._deck.unshift(card("HO_PHU_REWARD_CARD", "Đỡ", CARD_SUBTYPES.DODGE));
  const giveRes = handleUseSkill(s2, 1, "Hổ Phù Trần Triều", 3, "HO_PHU_WINE");
  assert.equal(giveRes.success, true);
  assert.equal(s2.players[2].hand.some((c) => c.id === "HO_PHU_WINE"), true);
  const secondGive = handleUseSkill(s2, 1, "Hổ Phù Trần Triều", 3, "HO_PHU_WINE");
  assert.match(secondGive.error, /1 lần mỗi lượt/);

  assert.equal(handleEndTurn(s2, 1).success, true);
  assert.equal(handleEndTurn(s2, 2).success, true);
  assert.equal(s2.turnSeat, 3);
  const beforeHandCount = s2.players[0].hand.length;
  assert.equal(handlePlayCard(s2, 3, "HO_PHU_WINE", 0).success, true);
  assert.equal(s2.players[0].hand.length, beforeHandCount + 1);
}

console.log("2v2 regression tests: PASS");
