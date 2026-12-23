import { useEffect, useState } from "react";
import { dusk, os, type DuskBot, type DuskGroup, type OsTask } from "../lib/api";

type Page = "overview" | "rooms" | "agents" | "tasks" | "audit";

export function Overview({ navigate }: { navigate: (page: Page) => void }) {
  const [duskUp, setDuskUp] = useState<boolean | null>(null);
  const [bots, setBots] = useState<DuskBot[]>([]);
  const [groups, setGroups] = useState<DuskGroup[]>([]);
  const [tasks, setTasks] = useState<OsTask[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    os.health()
      .then((health) => setDuskUp(health.dusk))
      .catch(() => setDuskUp(false));
    os.tasks().then((data) => setTasks(data.tasks)).catch(() => {});
    dusk.bots().then((list) => { setBots(list); setDuskUp(true); }).catch(() => setDuskUp(false));
    dusk.groups().then(setGroups).catch(() => {});
  }, []);

  const open = tasks.filter((task) => task.status !== "done").length;

  return (
    <div className="max-w-5xl">
      <div className="os-kicker">Workspace</div>
      <h1 className="os-h1 mt-1">Your company, on one page</h1>
      <p className="os-soft mt-2 max-w-2xl text-[13.5px]">
        A single view over the agent team the dusk runtime is running: who is working, which rooms
        are active, what is delegated, and everything that happened — traceable.
      </p>

      {duskUp === false && (
        <div className="os-card mt-6 p-4" style={{ borderColor: "var(--line-2)" }}>
          <div className="font-medium" style={{ color: "var(--warn)" }}>Agent runtime not connected</div>
          <p className="os-soft mt-1 text-[13px]">
            The dusk server is unreachable through <code>/dusk-api</code>. Start it with
            <code className="mx-1">pnpm dusk</code> (or the deploy compose) and reload. No demo data is shown — this page only reports what is real.
          </p>
        </div>
      )}

      <div className="mt-7 grid grid-cols-3 gap-4">
        <StatCard label="Agents" value={duskUp ? String(bots.length) : "—"} onClick={() => navigate("agents")} note="registered with the runtime" />
        <StatCard label="Rooms" value={duskUp ? String(groups.length) : "—"} onClick={() => navigate("rooms")} note="group channels" />
        <StatCard label="Open tasks" value={String(open)} onClick={() => navigate("tasks")} note="on the delegation board" />
      </div>

      <div className="mt-7 grid grid-cols-2 gap-4">
        <div className="os-card p-5">
          <div className="os-kicker">Agents now</div>
          {bots.length === 0 ? (
            <p className="os-muted mt-2 text-[13px]">No agents visible (or the runtime is offline).</p>
          ) : (
            <ul className="mt-3 flex flex-col">
              {bots.slice(0, 6).map((bot) => (
                <li key={bot.id} className="os-row flex items-center justify-between rounded px-1 py-1.5 text-[13.5px]">
                  <span className="font-medium">{bot.name ?? bot.id}</span>
                  <span className="os-pill">{bot.engine ?? bot.state ?? "idle"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="os-card p-5">
          <div className="os-kicker">Latest delegated tasks</div>
          {tasks.length === 0 ? (
            <p className="os-muted mt-2 text-[13px]">Nothing delegated yet. Create a task on the Tasks board.</p>
          ) : (
            <ul className="mt-3 flex flex-col">
              {tasks.slice(0, 6).map((task) => (
                <li key={task.id} className="os-row flex items-center justify-between rounded px-1 py-1.5 text-[13.5px]">
                  <span className="truncate pr-3">{task.title}</span>
                  <span className="os-pill">{task.status.replace("_", " ")}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {error && <p className="mt-4 text-[13px]" style={{ color: "var(--bad)" }}>{error}</p>}
    </div>
  );
}

function StatCard({ label, value, note, onClick }: { label: string; value: string; note: string; onClick: () => void }) {
  return (
    <button className="os-card p-5 text-left" onClick={onClick}>
      <div className="os-kicker">{label}</div>
      <div className="os-num mt-2">{value}</div>
      <div className="os-muted mt-1 text-[12px]">{note}</div>
    </button>
  );
}
