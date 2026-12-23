import { useCallback, useEffect, useState } from "react";
import { label, os, type DuskBot, type DuskGroup, type OsTask } from "../lib/api";

const STATUSES: OsTask["status"][] = ["open", "in_progress", "blocked", "done"];

export function Tasks() {
  const [tasks, setTasks] = useState<OsTask[]>([]);
  const [bots, setBots] = useState<DuskBot[]>([]);
  const [groups, setGroups] = useState<DuskGroup[]>([]);
  const [title, setTitle] = useState("");
  const [botId, setBotId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => {
    os.tasks().then((data) => setTasks(data.tasks)).catch((cause: Error) => setError(cause.message));
  }, []);

  useEffect(() => {
    refresh();
    dusk.bots().then(setBots).catch(() => {});
    dusk.groups().then(setGroups).catch(() => {});
  }, [refresh]);

  const create = async () => {
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await os.createTask({ title: title.trim(), botId: botId || null, groupId: groupId || null });
      setTitle("");
      refresh();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const move = async (task: OsTask, status: OsTask["status"]) => {
    try { await os.setTaskStatus(task.id, status); refresh(); }
    catch (cause) { setError((cause as Error).message); }
  };

  const remove = async (task: OsTask) => {
    try { await os.deleteTask(task.id); refresh(); }
    catch (cause) { setError((cause as Error).message); }
  };

  return (
    <div className="max-w-4xl">
      <div className="os-kicker">Delegation</div>
      <h1 className="os-h1 mt-1">Tasks</h1>
      <p className="os-soft mt-2 max-w-2xl text-[13.5px]">
        The human-owned board. Create a task, assign it to an agent or a room, and move it through
        the pipeline. Every change lands in the audit trail.
      </p>

      <div className="os-card mt-6 p-4">
        <div className="flex flex-wrap gap-2">
          <input className="os-input flex-1" style={{ minWidth: 240 }} placeholder="What needs to be done?"
            value={title} onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") void create(); }} />
          <select className="os-input" style={{ width: 180 }} value={botId} onChange={(event) => setBotId(event.target.value)}>
            <option value="">Assign to…</option>
            {bots.map((bot) => <option key={bot.id} value={bot.id}>{bot.name ?? bot.id}</option>)}
          </select>
          <select className="os-input" style={{ width: 180 }} value={groupId} onChange={(event) => setGroupId(event.target.value)}>
            <option value="">No room</option>
            {groups.map((item) => <option key={item.id} value={item.id}>{item.name ?? item.title ?? item.id}</option>)}
          </select>
          <button className="os-btn" onClick={() => void create()} disabled={busy || !title.trim()}>
            {busy ? "Adding…" : "Add task"}
          </button>
        </div>
      </div>

      {error && <p className="mt-3 text-[13px]" style={{ color: "var(--bad)" }}>{error}</p>}

      <div className="mt-6 grid grid-cols-4 gap-3">
        {STATUSES.map((status) => (
          <div key={status}>
            <div className="os-kicker mb-2" style={{ textTransform: "capitalize" }}>{status.replace("_", " ")}</div>
            <div className="flex flex-col gap-2">
              {tasks.filter((task) => task.status === status).map((task) => (
                <div key={task.id} className="os-card p-3">
                  <div className="text-[13px] font-medium">{task.title}</div>
                  <div className="os-muted mt-1 text-[11.5px]">{label(bots.find((bot) => bot.id === task.botId)?.name, task.botId)}</div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {STATUSES.filter((next) => next !== task.status).map((next) => (
                      <button key={next} className="os-btn-ghost text-[11px]" style={{ padding: "2px 8px" }}
                        onClick={() => void move(task, next)}>
                        → {next.replace("_", " ")}
                      </button>
                    ))}
                    <button className="text-[11px]" style={{ color: "var(--bad)", padding: "2px 6px" }}
                      onClick={() => void remove(task)}>delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
