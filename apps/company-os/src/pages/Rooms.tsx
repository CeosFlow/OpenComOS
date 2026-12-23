import { useCallback, useEffect, useRef, useState } from "react";
import { authorOf, dusk, timeOf, type DuskGroup, type DuskMessage } from "../lib/api";

export function Rooms() {
  const [groups, setGroups] = useState<DuskGroup[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessages] = useState<DuskMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dusk.groups().then((list) => { setGroups(list); if (list.length > 0 && !active) setActive(list[0].id); }).catch((cause: Error) => setError(cause.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback((group: DuskGroup | undefined) => {
    if (!group) { setMessages([]); return; }
    dusk.groupMessages(group).then((list) => setMessages(list.filter((message) => (message.text ?? message.body ?? "").trim()))).catch((cause: Error) => setError(cause.message));
  }, []);

  const activeGroup = groups.find((item) => item.id === active);
  useEffect(() => { load(activeGroup); }, [active, load]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight });
  }, [messages]);

  const send = async () => {
    if (!active || !draft.trim()) return;
    setSending(true);
    setError(null);
    try {
      await dusk.sendGroupMessage(active, draft.trim());
      setDraft("");
      load(activeGroup);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setSending(false);
    }
  };

  const room = activeGroup;

  return (
    <div className="flex h-[calc(100vh-96px)] max-w-6xl gap-5">
      <div className="w-60 shrink-0">
        <div className="os-kicker">Rooms</div>
        <div className="os-card mt-2 overflow-hidden">
          {groups.length === 0 ? (
            <p className="os-muted p-4 text-[13px]">No rooms found on the runtime.</p>
          ) : groups.map((item) => (
            <button
              key={item.id}
              onClick={() => setActive(item.id)}
              className="os-row block w-full px-4 py-2.5 text-left text-[13.5px]"
              style={active === item.id ? { background: "var(--side)", fontWeight: 600 } : {}}
            >
              {item.name ?? item.title ?? item.id}
            </button>
          ))}
        </div>
      </div>

      <div className="os-card flex min-w-0 flex-1 flex-col">
        <div className="border-b px-5 py-3" style={{ borderColor: "var(--line)" }}>
          <div className="os-serif text-[16px] font-semibold">{room ? (room.name ?? room.title ?? room.id) : "Select a room"}</div>
          <div className="os-muted text-[11.5px]">Messages go through the dusk runtime to every agent in the room.</div>
        </div>
        <div ref={feedRef} className="flex-1 overflow-y-auto px-5 py-4">
          {messages.length === 0 ? (
            <p className="os-muted text-[13px]">No messages yet — say something to the team.</p>
          ) : messages.map((message, index) => (
            <div key={message.id ?? String(index)} className="mb-3 max-w-[80%]">
              <div className="text-[11.5px]" style={{ color: "var(--ink-3)" }}>
                <span className="font-medium" style={{ color: "var(--ink-2)" }}>{authorOf(message)}</span>
                {" · "}{timeOf(message)}
              </div>
              <div className="os-card mt-1 inline-block px-3 py-2 text-[13.5px] whitespace-pre-wrap">{message.text ?? message.body ?? ""}</div>
            </div>
          ))}
        </div>
        <div className="border-t px-4 py-3" style={{ borderColor: "var(--line)" }}>
          {error && <p className="mb-2 text-[12.5px]" style={{ color: "var(--bad)" }}>{error}</p>}
          <div className="flex gap-2">
            <input
              className="os-input"
              placeholder="Write to the room…"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) void send(); }}
              disabled={!active || sending}
            />
            <button className="os-btn" onClick={() => void send()} disabled={!active || sending || !draft.trim()}>
              {sending ? "Sending…" : "Send"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
