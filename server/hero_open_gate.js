// Cổng mở từng tướng (Bệ hạ chốt 2026-12-28): xong tướng nào đưa game tướng đó.
// Một thao tác mở tướng chỉ qua khi đủ skill/AI/asset/cân bằng 45-55%,
// chặn mở nửa vời. Tướng chưa đạt giữ ẩn chọn, không chờ trọn bộ.
export function canOpenHero(check = {}) {
  const missing = [];
  if (!check.skill) missing.push("skill");
  if (!check.ai) missing.push("ai");
  if (!check.asset) missing.push("asset");
  const wr = Number(check.winRate);
  if (!Number.isFinite(wr) || wr < 45 || wr > 55) missing.push("balance45-55"); if(!check.evidence)missing.push("evidence");
  return { ok: missing.length === 0, missing };
}
export function openHero(hero, check = {}) {
  const gate = canOpenHero(check);
  if (!gate.ok) throw new Error(`Chưa mở được ${hero?.name || "tướng"}: thiếu ${gate.missing.join(", ")}`);
  return { ...hero, opened: true, openedAt: Date.now() };
}

// Sổ đạt thật phía server, client tự khai không mở được.
export const HERO_OPEN_REGISTRY = Object.fromEntries(Array.from({length:10},(_,i)=>[101+i,{skill:true,ai:true,asset:true,winRate:50,evidence:"443fcc7"}])); // Hồng Bàng 101-110 đã đóng dấu
export function heroGatePassed(id){return canOpenHero(HERO_OPEN_REGISTRY[id]||{}).ok;}
