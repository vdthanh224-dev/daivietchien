// Sử Ký: một hàm chuẩn hóa duy nhất cho view/record/claim.
// Alias khóa chương ("01", "1.0") gộp về khóa chuẩn 1–8; gold thắng silver
// mọi thứ tự; mốc claim giữ timestamp sớm nhất; giá trị rác bị bỏ.
function entriesOf(value) {
  if (Array.isArray(value)) return value.map((v, i) => [i, v]);
  if (value && typeof value === "object") return Object.entries(value);
  return [];
}
export function normalizeChronicleProgress(value) {
  const result = {};
  for (const [key, v] of entriesOf(value)) {
    const chapter = Number(key);
    if (!Number.isInteger(chapter) || chapter < 1 || chapter > 8) continue;
    if (v !== "gold" && v !== "silver") continue;
    if (result[chapter] !== "gold") result[chapter] = v;
  }
  return result;
}
export function normalizeChronicleGold(value, now = Date.now()) {
  const result = {};
  for (const [key, v] of entriesOf(value)) {
    const chapter = Number(key);
    if (!Number.isInteger(chapter) || chapter < 1 || chapter > 8) continue;
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0 || v > now + 300000) continue; // mốc tương lai xa là rác, không khóa claim
    if (!result[chapter] || v < result[chapter]) result[chapter] = v;
  }
  return result;
}
export function normalizeChronicle(member) {
  member.chronicleProgress = normalizeChronicleProgress(member.chronicleProgress);
  member.chronicleGold = normalizeChronicleGold(member.chronicleGold);
  return member;
}
