export type Settings = { requireApproval: boolean; allowSignup: boolean };
const def: Settings = { requireApproval: true, allowSignup: true };
export const getSettings = (): Settings => {
  if (typeof window === "undefined") return def;
  try { return { ...def, ...JSON.parse(localStorage.getItem("settings") ?? "{}") }; } catch { return def; }
};
export const saveSettings = (s: Settings) => localStorage.setItem("settings", JSON.stringify(s));