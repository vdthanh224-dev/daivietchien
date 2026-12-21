// Campaign attributes belong to the saved player, never to request payloads.
export function campaignAttributes(player) {
  return Object.fromEntries(["force", "intellect", "politics", "command"].map(key => {
    const value = player?.attributes?.[key];
    return [key, Number.isSafeInteger(value) && value >= 0 && value <= 10000 ? value : 75];
  }));
}
export const commandHp = attributes => Math.floor(Math.max(0, attributes.command - 75) / 25);
export const ricePolitics = player => Math.max(75, campaignAttributes(player).politics);
