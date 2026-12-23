import { useEffect, useState } from "react";
import { dusk, type DuskBot } from "../lib/api";

export function Agents() {
  const [bots, setBots] = useState<DuskBot[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dusk.bots().then(setBots).catch((cause: Error) => setError(cause.message));
  }, []);

  return (
    <div className="max-w-4xl">
      <div className="os-kicker">Team</div>
      <h1 className="os-h1 mt-1">Agents</h1>
      <p className="os-soft mt-2 max-w-2xl text-[13.5px]">
        Every agent registered with the dusk runtime, with the engine that drives it and the tasks
        currently owned by it.
      </p>
      {error && <p className="mt-4 text-[13px]" style={{ color: "var(--bad)" }}>Runtime said: {error}</p>}
      <div className="os-card mt-6 overflow-hidden">
        <table className="w-full text-left text-[13.5px]">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--line)", color: "var(--ink-3)" }}>
              <th className="px-4 py-2.5 font-medium">Agent</th>
              <th className="px-4 py-2.5 font-medium">Engine</th>
              <th className="px-4 py-2.5 font-medium">Model</th>
              <th className="px-4 py-2.5 font-medium">Open tasks</th>
            </tr>
          </thead>
          <tbody>
            {bots.length === 0 ? (
              <tr><td className="os-muted px-4 py-4" colSpan={4}>{error ? "—" : "No agents registered (or the runtime is offline)."}</td></tr>
            ) : bots.map((bot) => (
              <tr key={bot.id} className="os-row border-b last:border-0" style={{ borderColor: "var(--line)" }}>
                <td className="px-4 py-2.5 font-medium">{bot.name ?? bot.id}</td>
                <td className="px-4 py-2.5">{bot.engine ?? <span className="os-muted">—</span>}</td>
                <td className="px-4 py-2.5">{bot.model ?? <span className="os-muted">—</span>}</td>
                <td className="px-4 py-2.5">
                  {bot.tasks?.length
                    ? <span className="os-pill">{bot.tasks.length}</span>
                    : <span className="os-muted">0</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
