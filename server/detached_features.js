export const ESTATE_ENABLED = false;
export const MARKET_ENABLED = false;
export const ATTR_TRAINING_ENABLED = false;
export const DETACHED_FEATURES = Object.freeze({ estate: false, market: false, attrTraining: false });
export const isDetachedHttpAction = (action) => {
  const a = String(action || "");
  return a.startsWith("estate_") || a.startsWith("market_") || a.startsWith("attr_");
};
