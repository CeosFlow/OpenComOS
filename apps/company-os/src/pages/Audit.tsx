import { useEffect, useState } from "react";
import { os, type OsAuditEntry } from "../lib/api";

export function Audit() {
  const [entries, setEntries] = useState<OsAuditEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => os.audit().then((data) => setEntries(data.entries)).catch((cause: Error) => setError(cause.message));
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="max-w-4xl">
      <div className="os-kicker">Traceability</div>
      <h1 className="os-h1 mt-1">Audit trail</h1>
      <p className="os-soft mt-2 max-w-2xl text-[13.5px]">
        Append-only. Every request the workspace makes to the agent runtime and every task change,
        in order, persisted on disk. Refreshes every few seconds.
      </p>
      {error && <p className="mt-4 text-[13px]" style={{ color: "var(--bad)" }}>{error}</p>}
      <div className="os-card mt-6 overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--line)", color: "var(--ink-3)" }}>
              <th className="px-4 py-2.5 font-medium">Time</th>
              <th className="px-4 py-2.5 font-medium">Kind</th>
              <th className="px-4 py-2.5 font-medium">Detail</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr><td className="os-muted px-4 py-4" colSpan={3}>Nothing logged yet.</td></tr>
            ) : entries.slice().reverse().map((entry) => (
              <tr key={entry.id} className="os-row border-b last:border-0" style={{ borderColor: "var(--line)" }}>
                <td className="os-muted px-4 py-2 whitespace-nowrap">{new Date(entry.at).toLocaleTimeString()}</td>
                <td className="px-4 py-2"><span className="os-pill">{entry.kind}</span></td>
                <td className="px-4 py-2">{entry.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
