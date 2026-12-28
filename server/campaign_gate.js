// Chiến Dịch đã tách khỏi game đang chạy (Thành chốt 2026-12-28):
// code campaign_store/campaign_runtime/campaign_rules và dữ liệu cũ được
// giữ nguyên để sau này gắn lại, nhưng mọi cửa vào phía server đều đóng.
// Muốn mở lại: đổi cờ này thành true và nối lại campaignRuntime trong
// server.js (xem chú thích tại điểm khởi tạo), đồng thời mở lại
// campaign_1v1 trong MM_MODES/ENABLED_MODE_IDS.
export const CAMPAIGN_ENABLED = false;
export const CAMPAIGN_DISABLED_CODE = "campaign_disabled";
export const CAMPAIGN_DISABLED_ERROR = "Chiến Dịch hiện không có trong game.";
export const campaignDisabledReply = () => ({
  ok: false,
  error: CAMPAIGN_DISABLED_ERROR,
  code: CAMPAIGN_DISABLED_CODE,
  campaignEnabled: false,
});
export const isCampaignMode = (modeId) => String(modeId || "") === "campaign_1v1";
export const isCampaignHttpAction = (action) => String(action || "").startsWith("campaign_");
export const isCampaignWsAction = (action) =>
  action === "CAMPAIGN_SUBSCRIBE" || action === "CAMPAIGN_ACTION";
