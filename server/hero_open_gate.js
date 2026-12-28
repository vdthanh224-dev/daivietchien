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
export const HERO_OPEN_REGISTRY = {101:{skill:true,ai:true,asset:true,winRate:50.22,evidence:"PDF-V2-12600-443fcc7"}, 102:{skill:true,ai:true,asset:true,winRate:49.58,evidence:"PDF-V2-12600-443fcc7"}, 103:{skill:true,ai:true,asset:true,winRate:48.13,evidence:"PDF-V2-12600-443fcc7"}, 104:{skill:true,ai:true,asset:true,winRate:51.9,evidence:"PDF-V2-12600-443fcc7"}, 105:{skill:true,ai:true,asset:true,winRate:50.85,evidence:"PDF-V2-12600-443fcc7"}, 106:{skill:true,ai:true,asset:true,winRate:48.15,evidence:"PDF-V2-12600-443fcc7"}, 107:{skill:true,ai:true,asset:true,winRate:50.2,evidence:"PDF-V2-12600-443fcc7"}, 108:{skill:true,ai:true,asset:true,winRate:50.04,evidence:"PDF-V2-12600-443fcc7"}, 109:{skill:true,ai:true,asset:true,winRate:52.2,evidence:"PDF-V2-12600-443fcc7"}, 110:{skill:true,ai:true,asset:true,winRate:48.71,evidence:"PDF-V2-12600-443fcc7"}}; // Hồng Bàng 101-110 tỉ lệ gộp 12.600 trận PDF V2
export function heroGatePassed(id){return canOpenHero(HERO_OPEN_REGISTRY[id]||{}).ok;}
