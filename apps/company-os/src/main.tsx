import { StrictMode, useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";
import { Overview } from "./pages/Overview";
import { Rooms } from "./pages/Rooms";
import { Agents } from "./pages/Agents";
import { Tasks } from "./pages/Tasks";
import { Audit } from "./pages/Audit";

type Page = "overview" | "rooms" | "agents" | "tasks" | "audit";

const NAV: Array<{ id: Page; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "rooms", label: "Rooms" },
  { id: "agents", label: "Agents" },
  { id: "tasks", label: "Tasks" },
  { id: "audit", label: "Audit trail" },
];

const pageFromHash = (): Page => {
  const id = location.hash.replace("#/", "") as Page;
  return NAV.some((item) => item.id === id) ? id : "overview";
};

function Shell() {
  const [page, setPage] = useState<Page>(pageFromHash);
  const navigate = useCallback((next: Page) => {
    location.hash = `#/${next}`;
    setPage(next);
  }, []);
  window.onhashchange = () => setPage(pageFromHash());

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r px-4 py-6" style={{ background: "var(--side)", borderColor: "var(--line)" }}>
        <div className="os-brand text-[19px]">OpenComOS</div>
        <div className="os-kicker mt-1">Company OS</div>
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className="rounded-lg px-3 py-2 text-left text-[13.5px]"
              style={page === item.id
                ? { background: "var(--card)", border: "1px solid var(--line-2)", fontWeight: 600 }
                : { color: "var(--ink-2)" }}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="mt-10 text-[11.5px]" style={{ color: "var(--ink-3)" }}>
          Built on the dusk agent runtime.
          <br />
          Noncommercial use — see LICENSE.
        </div>
      </aside>
      <main className="flex-1 px-8 py-7">
        {page === "overview" && <Overview navigate={navigate} />}
        {page === "rooms" && <Rooms />}
        {page === "agents" && <Agents />}
        {page === "tasks" && <Tasks />}
        {page === "audit" && <Audit />}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Shell />
  </StrictMode>,
);
