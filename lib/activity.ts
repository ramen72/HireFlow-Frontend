export type Log = { id: string; at: string; actor: string; text: string };
export const getLogs = (): Log[] => (typeof window === "undefined" ? [] : JSON.parse(localStorage.getItem("logs") ?? "[]"));
export function logAction(actor: string, text: string) {
  const l = [{ id: crypto.randomUUID(), at: new Date().toISOString(), actor, text }, ...getLogs()].slice(0, 200);
  localStorage.setItem("logs", JSON.stringify(l));
}
export const clearLogs = () => localStorage.removeItem("logs");