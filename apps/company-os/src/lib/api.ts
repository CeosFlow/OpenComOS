// One client for both surfaces: the Company OS service (/api/os — tasks, audit,
// health) and the dusk agent runtime (/dusk-api — bots, rooms, messages).
// Every dusk call degrades to a clear "not connected" state; nothing is faked.

async function toJson(res: Response): Promise<unknown> {
  if (!res.ok) {
    let detail = `${res.status}`;
    try { detail = (await res.json() as { error?: string; message?: string }).error ?? (await res.json() as { message?: string }).message ?? detail; } catch { /* keep status */ }
    throw new Error(detail);
  }
  return res.json();
}

const wrap = <T,>(data: unknown, key: string): T[] => {
  if (Array.isArray(data)) return data as T[];
  const bag = data as Record<string, unknown>;
  const value = bag?.[key] ?? bag?.items;
  return Array.isArray(value) ? value as T[] : [];
};

export type DuskBot = {
  id: string;
  name?: string;
  engine?: string;
  model?: string;
  running?: boolean;
  state?: string;
  tasks?: Array<{ id: string; title?: string; status?: string }>;
};

export type DuskGroup = {
  id: string;
  name?: string;
  title?: string;
  bots?: string[];
  members?: unknown[];
};

export type DuskMessage = {
  id: string;
  text?: string;
  body?: string;
  author?: string;
  botId?: string;
  sender?: string;
  createdAt?: number;
  ts?: number;
};

export type OsTask = {
  id: string;
  title: string;
  botId: string | null;
  groupId: string | null;
  status: "open" | "in_progress" | "blocked" | "done";
  createdAt: string;
  updatedAt: string;
};

export type OsAuditEntry = {
  id: string;
  at: string;
  kind: string;
  detail: string;
  status?: number;
};

export const os = {
  health: () => fetch("/api/os/health").then(toJson) as Promise<{ service: string; dusk: boolean; duskUrl: string }>,
  tasks: () => fetch("/api/os/tasks").then(toJson) as Promise<{ tasks: OsTask[] }>,
  createTask: (body: { title: string; botId?: string | null; groupId?: string | null }) =>
    fetch("/api/os/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(toJson) as Promise<{ task: OsTask }>,
  setTaskStatus: (id: string, status: OsTask["status"]) =>
    fetch(`/api/os/tasks/${encodeURIComponent(id)}/status`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) })
      .then(toJson) as Promise<{ task: OsTask }>,
  deleteTask: (id: string) => fetch(`/api/os/tasks/${encodeURIComponent(id)}`, { method: "DELETE" }).then(toJson) as Promise<{ ok: boolean }>,
  audit: () => fetch("/api/os/audit").then(toJson) as Promise<{ entries: OsAuditEntry[] }>,
};

export const dusk = {
  health: () => fetch("/dusk-api/api/health").then(toJson) as Promise<Record<string, unknown>>,
  bots: () => fetch("/dusk-api/api/bots").then(toJson).then((data) => wrap<DuskBot>(data, "bots")),
  groups: () => fetch("/dusk-api/api/groups").then(toJson).then((data) => wrap<DuskGroup>(data, "groups")),
  groupMessages: (groupId: string) =>
    fetch(`/dusk-api/api/groups/${encodeURIComponent(groupId)}/messages`).then(toJson).then((data) => wrap<DuskMessage>(data, "messages")),
  sendGroupMessage: (groupId: string, text: string) =>
    fetch(`/dusk-api/api/groups/${encodeURIComponent(groupId)}/messages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, mode: "chat", sendId: `ocos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }),
    }).then(toJson) as Promise<unknown>,
};

export const label = (botName: string | undefined, botId: string | null): string => {
  if (botName) return botName;
  if (!botId) return "Unassigned";
  return botId;
};

export const timeOf = (message: DuskMessage): string => {
  const raw = message.createdAt ?? message.ts;
  if (!raw) return "";
  const date = new Date(typeof raw === "number" ? raw : Number(raw));
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};
