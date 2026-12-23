// The Company OS service: serves the built workspace, proxies the dusk agent
// runtime, keeps the task board and an append-only audit trail on disk.
// Run: node --experimental-strip-types server/main.ts  (from apps/company-os)
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, mkdirSync, appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.DUSK_COMPANY_OS_PORT ?? 7490);
const HOST = process.env.DUSK_COMPANY_OS_HOST ?? "127.0.0.1";
const DUSK_URL = process.env.DUSK_SERVER_URL ?? "http://127.0.0.1:8799";
const DUSK_TOKEN = process.env.DUSK_API_TOKEN ?? "";
const DATA_DIR = process.env.DUSK_COMPANY_OS_DATA ?? join(process.cwd(), "data");
const STATIC_DIR = process.env.DUSK_COMPANY_OS_STATIC ?? join(new URL("../dist", import.meta.url).pathname);

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error("Invalid DUSK_COMPANY_OS_PORT.");
if (!/^https?:\/\//.test(DUSK_URL)) throw new Error("DUSK_SERVER_URL must be an http(s) URL.");
for (const dir of [DATA_DIR]) mkdirSync(dir, { recursive: true });

const TASKS_FILE = join(DATA_DIR, "tasks.json");
const AUDIT_FILE = join(DATA_DIR, "audit.jsonl");
if (!existsSync(TASKS_FILE)) writeFileSync(TASKS_FILE, JSON.stringify({ version: 1, tasks: [] }, null, 2) + "\n");

type Task = { id: string; title: string; botId: string | null; groupId: string | null; status: string; createdAt: string; updatedAt: string };
const readTasks = (): Task[] => (JSON.parse(readFileSync(TASKS_FILE, "utf8")) as { tasks: Task[] }).tasks;
const writeTasks = (tasks: Task[]) => writeFileSync(TASKS_FILE, JSON.stringify({ version: 1, tasks }, null, 2) + "\n");

const audit = (kind: string, detail: string, status?: number) => {
  const line = JSON.stringify({ id: randomUUID(), at: new Date().toISOString(), kind, detail, ...(status !== undefined ? { status } : {}) });
  appendFileSync(AUDIT_FILE, line + "\n");
};

const readAudit = (): Array<Record<string, unknown>> =>
  existsSync(AUDIT_FILE) ? readFileSync(AUDIT_FILE, "utf8").split("\n").filter(Boolean).slice(-500).map((line) => JSON.parse(line) as Record<string, unknown>) : [];

const json = (res: ServerResponse, status: number, body: unknown) => {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json", "content-length": Buffer.byteLength(payload) });
  res.end(payload);
};

const readBody = (req: IncomingMessage): Promise<string> => new Promise((resolve, reject) => {
  const chunks: Buffer[] = [];
  req.on("data", (chunk: Buffer) => chunks.push(chunk));
  req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  req.on("error", reject);
});

const MIME: Record<string, string> = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
  ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff", ".json": "application/json", ".map": "application/json",
};

// Forward /dusk-api/* to the dusk server. Auth headers and cookies pass through;
// a DUSK_API_TOKEN bearer is added when configured. The dusk server's own
// pairing/permission model stays in charge — this proxy adds nothing.
async function proxyDusk(req: IncomingMessage, res: ServerResponse, path: string) {
  const upstream = `${DUSK_URL}${path}`;
  const headers: Record<string, string> = {};
  if (req.headers.cookie) headers.cookie = String(req.headers.cookie);
  if (req.headers.authorization) headers.authorization = String(req.headers.authorization);
  if (DUSK_TOKEN && !headers.authorization) headers.authorization = `Bearer ${DUSK_TOKEN}`;
  if (req.headers["content-type"]) headers["content-type"] = String(req.headers["content-type"]);
  const method = req.method ?? "GET";
  const body = method === "GET" || method === "HEAD" ? undefined : await readBody(req);
  try {
    const response = await fetch(upstream, { method, headers, body: body || undefined });
    const payload = Buffer.from(await response.arrayBuffer());
    audit("dusk.request", `${method} ${path}`, response.status);
    res.writeHead(response.status, { "content-type": response.headers.get("content-type") ?? "application/json" });
    res.end(payload);
  } catch (error) {
    audit("dusk.error", `${method} ${path} — ${(error as Error).message}`, 502);
    json(res, 502, { error: `dusk server unreachable at ${DUSK_URL}` });
  }
}

async function handleOs(req: IncomingMessage, res: ServerResponse, path: string) {
  const method = req.method ?? "GET";
  try {
    if (method === "GET" && path === "/api/os/health") {
      let duskUp = false;
      try { const check = await fetch(`${DUSK_URL}/api/health`, { signal: AbortSignal.timeout(2500) }); duskUp = check.ok; } catch { /* offline */ }
      return json(res, 200, { service: "opencomos-company-os", dusk: duskUp, duskUrl: DUSK_URL });
    }
    if (method === "GET" && path === "/api/os/tasks") return json(res, 200, { tasks: readTasks() });
    if (method === "POST" && path === "/api/os/tasks") {
      const body = JSON.parse(await readBody(req) || "{}") as { title?: string; botId?: string | null; groupId?: string | null };
      const title = (body.title ?? "").trim();
      if (!title) return json(res, 400, { error: "title is required" });
      const task: Task = { id: randomUUID(), title: title.slice(0, 500), botId: body.botId ?? null, groupId: body.groupId ?? null,
        status: "open", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      writeTasks([task, ...readTasks()]);
      audit("task.create", `${task.title}${task.botId ? ` → ${task.botId}` : ""}`);
      return json(res, 201, { task });
    }
    const statusMatch = path.match(/^\/api\/os\/tasks\/([^/]+)\/status$/);
    if (method === "POST" && statusMatch) {
      const body = JSON.parse(await readBody(req) || "{}") as { status?: string };
      const allowed = ["open", "in_progress", "blocked", "done"];
      if (!body.status || !allowed.includes(body.status)) return json(res, 400, { error: `status must be one of ${allowed.join(", ")}` });
      const tasks = readTasks();
      const task = tasks.find((item) => item.id === statusMatch[1]);
      if (!task) return json(res, 404, { error: "no such task" });
      task.status = body.status;
      task.updatedAt = new Date().toISOString();
      writeTasks(tasks);
      audit("task.status", `${task.title} → ${body.status}`);
      return json(res, 200, { task });
    }
    const deleteMatch = path.match(/^\/api\/os\/tasks\/([^/]+)$/);
    if (method === "DELETE" && deleteMatch) {
      const tasks = readTasks();
      const task = tasks.find((item) => item.id === deleteMatch[1]);
      if (!task) return json(res, 404, { error: "no such task" });
      writeTasks(tasks.filter((item) => item.id !== task.id));
      audit("task.delete", task.title);
      return json(res, 200, { ok: true });
    }
    if (method === "GET" && path === "/api/os/audit") return json(res, 200, { entries: readAudit() });
    return json(res, 404, { error: "not found" });
  } catch (error) {
    json(res, 500, { error: (error as Error).message });
  }
}

const server = createServer(async (req, res) => {
  const path = (req.url ?? "/").split("?")[0];
  if (path.startsWith("/dusk-api/")) return void proxyDusk(req, res, path.slice("/dusk-api".length));
  if (path.startsWith("/api/os/")) return void handleOs(req, res, path);
  if (path === "/api/health") return json(res, 200, { status: "ok", service: "opencomos-company-os" });
  if (method(req) === "GET" && existsSync(STATIC_DIR)) {
    const file = join(STATIC_DIR, path === "/" ? "index.html" : path);
    const safe = file.startsWith(STATIC_DIR) && existsSync(file) ? file : join(STATIC_DIR, "index.html");
    res.writeHead(200, { "content-type": MIME[extname(safe)] ?? "application/octet-stream" });
    res.end(readFileSync(safe));
    return;
  }
  json(res, 404, { error: "not found" });
});

const method = (req: IncomingMessage) => req.method ?? "GET";

const stop = (signal: string) => {
  console.log(`company-os service stopping (${signal})`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 3000).unref();
};
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => stop(signal));

server.listen(PORT, HOST, () => {
  console.log(`company-os: listening on http://${HOST}:${PORT}`);
  console.log(`company-os: dusk runtime at ${DUSK_URL} (dusk-api/* proxied with your session)`);
  console.log(`company-os: data dir ${DATA_DIR}`);
});
