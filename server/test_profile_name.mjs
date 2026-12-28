import assert from "node:assert/strict";
import { profileNameAction, validateDisplayName, safeAccountDisplayName } from "./profile_name_store.js";

let pass = 0;
const ok = (cond, label) => { assert.ok(cond, label); pass += 1; console.log("PASS", label); };

const rows = new Map();
const db = {
  async get(table, id) { return structuredClone(rows.get(`${table}:${id}`) || null); },
  async transaction(fn) {
    const tx = {
      async get(table, id) { return structuredClone(rows.get(`${table}:${id}`) || null); },
      async put(table, id, value) { rows.set(`${table}:${id}`, structuredClone(value)); },
    };
    return fn(tx);
  },
};
const alice = { $id: "user_alice_1111", name: "Alice Cũ" };
const bob = { $id: "user_bob_2222", name: "Bob Cũ" };
const now = Date.now();

// Dài / ngắn / ký tự
ok(!validateDisplayName("AB").ok, "2 ký tự bị chặn");
ok(validateDisplayName("ABC").ok, "3 ký tự đạt");
ok(validateDisplayName("1234567890123456").ok === false, "toàn số bị chặn");
ok(validateDisplayName("Tướng Quân 12345").ok, "16 ký tự đạt");
ok(!validateDisplayName("Tướng Quân 123456").ok, "17 ký tự bị chặn");
ok(!validateDisplayName("Tên 🔥 Hay").ok, "emoji bị chặn");
ok(!validateDisplayName("Tên\u0007Hay").ok, "ký tự điều khiển bị chặn");
// Mạo danh dành riêng, kể cả lách dấu/khoảng trắng/số
for (const fake of ["Admin", "A d m i n", "Adm1n", "Quản Trị", "Quan Tri Vien", "Studio", "Khởi Nguyên Studio", "Hệ Thống", "Đại Việt Chiến", "GM", "Mod", "Game Master"]) {
  ok(!validateDisplayName(fake).ok, `dành riêng bị chặn: ${fake}`);
}
ok(validateDisplayName("Admin", { isAdmin: true }).ok, "admin thật đặt được tên dành riêng");
// Tục / link / SĐT
ok(!validateDisplayName("địt mẹ").ok, "tục bị chặn");
ok(!validateDisplayName("xem www.abc.com").ok, "link bị chặn");
ok(!validateDisplayName("gọi 0901234567").ok, "SĐT bị chặn");
ok(validateDisplayName("Lớn Mạnh").ok, "tên thường có dấu không bị chặn nhầm");
// Tên tài khoản cũ mạo danh/dài bị thay an toàn
ok(safeAccountDisplayName({ $id: "user_x_9999", name: "Admin" }) === "Chiến Tướng 9999", "account.name Admin người thường bị thay");
ok(Array.from(safeAccountDisplayName({ $id: "u1", name: "Một Cái Tên Rất Dài Hơn Mười Sáu" })).length <= 16, "tên cũ dài bị cắt 16");

// Đổi tên + đồng bộ sổ
let view = await profileNameAction(db, alice, { action: "profile_name_view" }, { now });
ok(view.name === "Alice Cũ" && view.fee.freeRemaining === true && view.fee.silver === 20000 && view.fee.gold === 100 && view.cooldownUntil === 0, "view còn lần đầu miễn phí, phí 20000/100, không cooldown");
let changed = await profileNameAction(db, alice, { action: "profile_name_change", name: "Trần Hưng Đạo", requestId: "alice-1" }, { now });
ok(changed.ok && changed.name === "Trần Hưng Đạo" && changed.previousName === "Alice Cũ", "đổi tên thành công, giữ tên cũ");
ok(changed.charged.silver === 0 && changed.charged.gold === 0 && changed.fee.freeRemaining === false, "lần đầu miễn phí, hết miễn phí sau đổi");
view = await profileNameAction(db, alice, { action: "profile_name_view" }, { now });
ok(view.name === "Trần Hưng Đạo" && view.previousName === "Alice Cũ", "view sau đổi đồng bộ");
const member = rows.get("guild_members:user_alice_1111");
ok(member.name === "Trần Hưng Đạo" && member.displayName === "Trần Hưng Đạo", "member row đồng bộ name/displayName");
// Trùng: không đổi, không trừ, giữ lần miễn phí
const dup = await profileNameAction(db, bob, { action: "profile_name_change", name: "Tran Hung Dao" }, { now });
ok(!dup.ok && dup.code === "duplicate_name" && dup.duplicateCount === 1, "trùng khác dấu bị chặn, không mạo danh");
const bobView = await profileNameAction(db, bob, { action: "profile_name_view" }, { now });
ok(bobView.name === "Bob Cũ" && bobView.fee.freeRemaining === true, "trùng không trừ, giữ lần miễn phí");
// Tên cũ đang giữ 7 ngày: người khác không chiếm được
const carol = { $id: "user_carol_3333", name: "Carol" };
const steal = await profileNameAction(db, carol, { action: "profile_name_change", name: "Alice Cũ" }, { now });
ok(!steal.ok && steal.code === "previous_held", "tên cũ 7 ngày không bị chiếm");
// Đổi lại cùng tên: unchanged, không ghi đè tên cũ
const same = await profileNameAction(db, alice, { action: "profile_name_change", name: "Trần Hưng Đạo" }, { now });
ok(same.ok && same.unchanged === true, "đổi cùng tên unchanged");
// Admin thật
const admin = { $id: "user_admin_0001", name: "Quản Trị" };
const adminView = await profileNameAction(db, admin, { action: "profile_name_view" }, { isAdmin: true, now });
ok(adminView.isAdmin === true && adminView.name === "Quản Trị", "admin thật giữ tên + isAdmin");
const fakeView = await profileNameAction(db, { $id: "user_fake_0002", name: "Quản Trị" }, { action: "profile_name_view" }, { now });
ok(fakeView.isAdmin === false && fakeView.name !== "Quản Trị", "người thường tên Quản Trị bị thay, không huy hiệu");


// Phí lần sau: thiếu tiền không đổi/không trừ; đủ Bạc trừ đúng; retry không trừ đôi
rows.set("guild_members:user_alice_1111", { ...rows.get("guild_members:user_alice_1111"), silver: 15000, gold: 50 });
const poor = await profileNameAction(db, alice, { action: "profile_name_change", name: "Hưng Đạo Vương", payWith: "silver", requestId: "alice-2" }, { now });
ok(!poor.ok && poor.code === "insufficient_silver" && poor.need === 20000 && poor.have === 15000 && poor.missing === 5000, "thiếu Bạc hiện cần/có/thiếu");
ok(rows.get("guild_members:user_alice_1111").silver === 15000, "thiếu Bạc không trừ một phần");
const poorGold = await profileNameAction(db, alice, { action: "profile_name_change", name: "Hưng Đạo Vương", payWith: "gold", requestId: "alice-2g" }, { now });
ok(!poorGold.ok && poorGold.code === "insufficient_gold" && poorGold.missing === 50, "thiếu Kim Cương hiện cần/có/thiếu");
const noPay = await profileNameAction(db, alice, { action: "profile_name_change", name: "Hưng Đạo Vương", requestId: "alice-2n" }, { now });
ok(!noPay.ok && noPay.code === "pay_with_required", "chưa chọn cách trả phí bị chặn");
const badName = await profileNameAction(db, alice, { action: "profile_name_change", name: "Admin", payWith: "silver", requestId: "alice-bad" }, { now });
ok(!badName.ok && rows.get("guild_members:user_alice_1111").silver === 15000, "tên dành riêng không trừ");
rows.set("guild_members:user_alice_1111", { ...rows.get("guild_members:user_alice_1111"), silver: 25000, gold: 150 });
const paid = await profileNameAction(db, alice, { action: "profile_name_change", name: "Hưng Đạo Vương", payWith: "silver", requestId: "alice-3" }, { now });
ok(paid.ok && paid.charged.silver === 20000 && paid.walletDelta.silver === -20000, "lần sau trừ 20000 Bạc");
ok(rows.get("guild_members:user_alice_1111").silver === 5000, "ví Bạc còn 5000 sau trừ");
const retry = await profileNameAction(db, alice, { action: "profile_name_change", name: "Hưng Đạo Vương", payWith: "silver", requestId: "alice-3" }, { now });
ok(retry.ok && retry.duplicate === true && rows.get("guild_members:user_alice_1111").silver === 5000, "retry cùng requestId không trừ đôi");
const paidGold = await profileNameAction(db, alice, { action: "profile_name_change", name: "Đạo Vương Gia", payWith: "gold", requestId: "alice-4" }, { now });
ok(paidGold.ok && paidGold.charged.gold === 100 && rows.get("guild_members:user_alice_1111").gold === 50, "đổi tiếp ngay bằng 100 Kim Cương, không cooldown");
const samePaid = await profileNameAction(db, alice, { action: "profile_name_change", name: "Đạo Vương Gia", payWith: "gold", requestId: "alice-5" }, { now });
ok(samePaid.ok && samePaid.unchanged === true && rows.get("guild_members:user_alice_1111").gold === 50, "trùng tên hiện tại không trừ");
// Bản ghi cũ đã từng đổi trước khi có phí: coi như đã dùng lần miễn phí
rows.set("guild_members:user_legacy_7777", { displayName: "Tên Cũ Lâu", silver: 0, gold: 0 });
const legacyView = await profileNameAction(db, { $id: "user_legacy_7777", name: "Tên Cũ Lâu" }, { action: "profile_name_view" }, { now });
ok(legacyView.fee.freeRemaining === false && legacyView.fee.changeCount === 1, "đã đổi trước đây thì hết miễn phí");

// Replay biên lai cũ sau khi đã đổi tên mới: trả hiện tại, delta 0, không trừ
const replayOld = await profileNameAction(db, alice, { action: "profile_name_change", name: "Hưng Đạo Vương", payWith: "silver", requestId: "alice-3" }, { now });
ok(replayOld.duplicate === true && replayOld.name === "Đạo Vương Gia" && replayOld.walletDelta.silver === 0 && replayOld.charged.silver === 0, "replay cũ trả tên hiện tại delta 0");
ok(rows.get("guild_members:user_alice_1111").silver === 5000, "replay cũ không trừ lại");
// Backfill account.name: view đăng ký vào sổ, người khác lấy trùng bị chặn
const bf = { $id: "user_backfill_8888", name: "Tên Gốc Độc" };
await profileNameAction(db, bf, { action: "profile_name_view" }, { now });
const stealBf = await profileNameAction(db, { $id: "user_thief_9999", name: "Kẻ Trộm" }, { action: "profile_name_change", name: "Tên Gốc Độc", requestId: "thief-1" }, { now });
ok(!stealBf.ok && stealBf.code === "duplicate_name", "backfill account.name chống trùng");

// Whitelist homoglyph: NFC/NFD Việt đạt; Cyrillic/Hy Lạp/toàn chiều rộng/ẩn/emoji chặn rõ ký tự
ok(validateDisplayName("Trần Hưng Đạo").ok, "tiếng Việt NFC đạt");
ok(validateDisplayName("Trần Hưng Đạo".normalize("NFD")).ok && validateDisplayName("Trần Hưng Đạo".normalize("NFD")).name === "Trần Hưng Đạo", "tiếng Việt NFD đạt và lưu NFC");
for (const [fake,label] of [["Аdmin","Cyrillic Admin giả"],["Αdmin","Hy Lạp Admin giả"],["Ａｄｍｉｎ","toàn chiều rộng Admin giả"],["Trần Hưng Đạо","Cyrillic o giả người thật"],["Tên\u200bẨn","zero-width ẩn"],["Tên\ufeffẨn","BOM ẩn"],["Tên🔥Hay","emoji"],["Tên\u00a0Hay","NBSP ẩn"]]) {
  const checked = validateDisplayName(fake);
  ok(!checked.ok && checked.code === "bad_chars" && checked.invalidChars.length >= 1 && checked.error.includes("Chỉ dùng chữ Latinh/tiếng Việt"), `${label} bị chặn rõ ký tự`);
}
ok(validateDisplayName("Аdmin").error.includes("dành riêng"), "Admin homoglyph ghi giống dành riêng");
ok(validateDisplayName("  Trần   Hưng Đạo  ").name === "Trần Hưng Đạo", "khoảng trắng đầu/cuối/liên tiếp được gọn rõ");
ok(!validateDisplayName("...").ok && !validateDisplayName("A..B").ok, "dấu câu rỗng/liên tiếp không tạo khóa giả");
// Người cũ homoglyph: thư/thẻ, đổi miễn phí không tính changeCount, không giữ khóa cũ
rows.set("guild_members:user_homo_1212", { displayName: "Trần Hưng Đạо", name: "Trần Hưng Đạо", displayNameChangeCount: 3, silver: 0, gold: 0 });
rows.set("guilds:display_names_v1", { ...(rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1")),
  names: { ...((rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1"))?.names || {}), tranhungda: ["user_homo_1212"] },
  previous: { ...((rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1"))?.previous || {}), tranhungdao: { uid: "user_homo_1212", name: "Trần Hưng Đạо", until: now + 86400000 } } });
const homo = { $id: "user_homo_1212", name: "Trần Hưng Đạо" };
const homoView = await profileNameAction(db, homo, { action: "profile_name_view" }, { now });
ok(homoView.renameRequired.required === true && homoView.renameRequired.free === true && homoView.renameRequired.mail.kind === "danh-xung-homoglyph", "homoglyph cũ có thư/thẻ đổi lại");
ok(homoView.fee.homoglyphFreeRemaining === true && homoView.fee.changeCount === 3, "homoglyph cũ miễn phí riêng, changeCount giữ 3");
ok(!(rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1")).names.tranhungda && (rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1")).previous.tranhungdao?.uid!=="user_homo_1212", "re-key bỏ khóa homoglyph và tên cũ homoglyph");
const homoChanged = await profileNameAction(db, homo, { action: "profile_name_change", name: "Đạo Hưng Trần", requestId: "homo-1" }, { now });
ok(homoChanged.ok && homoChanged.homoglyphFree === true && homoChanged.charged.silver === 0 && homoChanged.charged.gold === 0, "đổi sửa homoglyph không trừ Bạc/Kim Cương");
ok(rows.get("guild_members:user_homo_1212").displayNameChangeCount === 3, "đổi sửa homoglyph không tăng changeCount");
const homoAfter = await profileNameAction(db, homo, { action: "profile_name_view" }, { now });
ok(homoAfter.renameRequired.required === false && homoAfter.name === "Đạo Hưng Trần", "đổi xong thẻ homoglyph biến mất");
const homoRetry = await profileNameAction(db, homo, { action: "profile_name_change", name: "Đạo Hưng Trần", requestId: "homo-1" }, { now });
ok(homoRetry.duplicate === true && rows.get("guild_members:user_homo_1212").displayNameChangeCount === 3, "retry homoglyph không tính lượt/trừ đôi");
// Quét sổ toàn cục: khóa rỗng/khóa script lạ/tên cũ homoglyph của người khác bị gỡ
rows.set("guilds:display_names_v1", { names: { ...((rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1"))?.names || {}), "": ["x"], "аdmin": ["y"], validkey: ["z","z"] },
  previous: { ...((rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1"))?.previous || {}), tranhungdao: { uid: "other", name: "Trần Hưng Đạо", until: now + 86400000 } } });
await profileNameAction(db, homo, { action: "profile_name_view" }, { now });
const scanned = (rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1"));
ok(!scanned.names[""] && !scanned.names["аdmin"] && rows.get("guilds:display_names_v1_v").names.validkey.length === 1 && rows.get("guilds:display_names_v1_t").previous.tranhungdao?.uid!=="other", "quét re-key sổ: khóa rỗng/script lạ/tên cũ homoglyph bị gỡ");
ok(validateDisplayName("Tên🔥Hay").invalidChars[0].utf16Index === 3, "ký tự sai có vị trí UTF-16 cho client tô đỏ");

// Ð (Eth U+00D0) giả Đ: chặn, cùng khóa trùng/tên cũ, người giữ cũ đổi miễn phí
for (const fake of ["Ðạo Vương Gia","Ðại Việt","ðạo Hay","Øscar Hay","Æsop Hay"]) {
  const c = validateDisplayName(fake);
  ok(!c.ok && c.code === "bad_chars" && c.invalidChars.length >= 1, `${fake} Eth/Latin-1 lạ bị chặn rõ ký tự`);
}
ok(validateDisplayName("Đạo Vương Gia").ok && validateDisplayName("Đại Việt").ok, "Đ/đ thật vẫn đạt");
const { displayNameKey } = await import("./profile_name_store.js");
ok(displayNameKey("Ðạo Vương Gia") === displayNameKey("Đạo Vương Gia"), "Ð và Đ cùng khóa chống trùng/tên cũ");
const ethSteal = await profileNameAction(db, { $id: "user_eth_3434", name: "Kẻ Giả" }, { action: "profile_name_change", name: "Ðạo Vương Gia", requestId: "eth-1" }, { now });
ok(!ethSteal.ok && ethSteal.code === "bad_chars", "Ð giả tên hiện tại bị chặn, không lách trùng");
rows.set("guild_members:user_eth_old_5656", { displayName: "Ðại Tướng Quân", displayNameChangeCount: 2, silver: 0, gold: 0 });
rows.set("guilds:display_names_v1", { ...(rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1")),
  previous: { ...((rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1"))?.previous || {}), daituongquan: { uid: "user_eth_old_5656", name: "Ðại Tướng Quân", until: now + 7*86400000 } } });
const ethOld = { $id: "user_eth_old_5656", name: "Ðại Tướng Quân" };
const ethView = await profileNameAction(db, ethOld, { action: "profile_name_view" }, { now });
ok(ethView.renameRequired.required === true && ethView.renameRequired.free === true, "người giữ tên Ð cũ được thẻ đổi miễn phí");
ok(!(rows.get("guilds:display_names_v1_t")||rows.get("guilds:display_names_v1")).previous.daituongquan, "tên cũ Ð bị quét gỡ, không giữ 7 ngày");
const ethChanged = await profileNameAction(db, ethOld, { action: "profile_name_change", name: "Đại Tướng Quân", requestId: "eth-2" }, { now });
ok(ethChanged.ok && ethChanged.charged.silver === 0 && rows.get("guild_members:user_eth_old_5656").displayNameChangeCount === 2, "đổi Ð sang Đ miễn phí không tính lượt");
ok(ethChanged.previousName === "" && ethChanged.previousNameUntil === 0, "response đổi tên không hiện tên cũ Ð bảy ngày");
const ethView2 = await profileNameAction(db, { $id: "user_eth_old_5656", name: "Đại Tướng Quân" }, { action: "profile_name_view" }, { now });
ok(ethView2.previousName === "" && ethView2.previousNameUntil === 0, "view sau đổi không hiện tên cũ giả dạng");
ok(!JSON.stringify(rows.get("guild_members:user_eth_old_5656").displayNameReceipts || {}).includes("Ðại"), "biên lai không lưu tên cũ Ð");
console.log(`\n${pass} PASS`);
