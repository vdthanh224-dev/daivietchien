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
ok(view.name === "Alice Cũ" && view.fee === null && view.cooldownUntil === 0, "view tên cũ, không tự chốt phí/cooldown");
let changed = await profileNameAction(db, alice, { action: "profile_name_change", name: "Trần Hưng Đạo" }, { now });
ok(changed.ok && changed.name === "Trần Hưng Đạo" && changed.previousName === "Alice Cũ", "đổi tên thành công, giữ tên cũ");
view = await profileNameAction(db, alice, { action: "profile_name_view" }, { now });
ok(view.name === "Trần Hưng Đạo" && view.previousName === "Alice Cũ", "view sau đổi đồng bộ");
const member = rows.get("guild_members:user_alice_1111");
ok(member.name === "Trần Hưng Đạo" && member.displayName === "Trần Hưng Đạo", "member row đồng bộ name/displayName");
// Trùng: cảnh báo + mã phân biệt, không mạo danh im lặng
const dup = await profileNameAction(db, bob, { action: "profile_name_change", name: "Tran Hung Dao" }, { now });
ok(dup.ok && dup.duplicate === true && dup.duplicateCount === 1 && dup.nameCode === "2222", "trùng khác dấu cảnh báo kèm mã");
ok(/trùng/.test(dup.message), "thông điệp trùng rõ ràng");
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

console.log(`\n${pass} PASS`);
