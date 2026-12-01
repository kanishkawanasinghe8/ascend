"use client";

import { Send } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import Markdown from "react-markdown";
import { clearChat } from "@/app/(app)/actions";

type Message = { id: string; role: "user" | "assistant"; content: string };

const STARTERS = [
  "Plan my workouts for this week",
  "Which muscles am I neglecting?",
  "Give me a high-protein meal plan for today",
  "How do I lower my body fat safely?",
];

export function AlexChat({ initial, enabled }: { initial: Message[]; enabled: boolean }) {
  const [messages, setMessages] = useState(initial);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [clearing, startClear] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [messages]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setError("");
    setDraft("");
    setBusy(true);
    const replyId = `a-${Date.now()}`;
    const userId = `u-${Date.now()}`;
    setMessages((m) => [...m, { id: userId, role: "user", content: message }, { id: replyId, role: "assistant", content: "" }]);
    try {
      const res = await fetch("/api/alex", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message }) });
      if (!res.ok || !res.body) {
        const { error: why } = await res.json().catch(() => ({ error: "Alex could not answer. Try again." }));
        throw new Error(why);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (let first = true; ; first = false) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        // A reply that starts with \u0000 is an error explanation from the server, not Alex.
        if (first && chunk.startsWith("\u0000")) throw new Error(chunk.slice(1));
        setMessages((m) => m.map((x) => (x.id === replyId ? { ...x, content: x.content + chunk } : x)));
      }
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== replyId && x.id !== userId));
      setError(e instanceof Error ? e.message : "Alex could not answer. Try again.");
      setDraft(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-15rem)] flex-col lg:min-h-[calc(100dvh-12rem)]">
      <div className="flex-1 space-y-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="card">
            <p className="text-lg font-semibold">Hi, I&apos;m Alex, your trainer.</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              I can see your workouts, food, steps and body check-ins, so my advice fits you. Ask me anything, or start here:
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <li key={s}><button type="button" disabled={!enabled || busy} onClick={() => send(s)} className="chip hover:border-cyan/50 disabled:opacity-50">{s}</button></li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            {m.role === "user" ? (
              <p className="max-w-[85%] rounded-3xl rounded-br-lg bg-cyan px-4 py-2.5 whitespace-pre-wrap text-[#022029]">{m.content}</p>
            ) : (
              <div className="chat-md max-w-[92%] rounded-3xl rounded-bl-lg border border-white/10 bg-white/[0.05] px-4 py-3 leading-relaxed">
                {m.content ? <Markdown>{m.content}</Markdown> : <span className="text-muted">Alex is thinking</span>}
              </div>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>

      <div className="sticky bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] mt-4 lg:bottom-4">
        {error && <p role="alert" className="mb-2 rounded-2xl bg-ink/90 px-3 py-2 text-sm text-alert">{error}</p>}
        <form onSubmit={(e) => { e.preventDefault(); void send(draft); }}
          className="flex items-end gap-2 rounded-[1.75rem] border border-white/12 bg-surface/90 p-2 backdrop-blur-xl">
          <label htmlFor="alex-input" className="sr-only">Message Alex</label>
          <textarea id="alex-input" value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={4000}
            disabled={!enabled}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(draft); } }}
            placeholder={enabled ? "Ask Alex about training or food" : "Alex is switched off"}
            className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-[#5f747c] [field-sizing:content]" />
          <button type="submit" disabled={!enabled || busy || !draft.trim()} aria-label="Send"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-cyan text-[#022029] disabled:opacity-40">
            <Send aria-hidden className="size-5" />
          </button>
        </form>
        {messages.length > 0 && (
          <button type="button" disabled={clearing || busy} className="mt-2 text-xs text-muted hover:text-snow"
            onClick={() => startClear(async () => { const r = await clearChat({}); if (!r.error) setMessages([]); else setError(r.error); })}>
            {clearing ? "Clearing" : "Clear conversation"}
          </button>
        )}
      </div>
    </div>
  );
}
