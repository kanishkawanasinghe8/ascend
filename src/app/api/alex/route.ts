import { AI_ENABLED, aiErrorMessage, chat, type Turn } from "@/lib/ai";
import { DEMO_MODE } from "@/lib/config";
import { today } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { TRAINER_SYSTEM, trainerContext } from "@/lib/trainer";

export const maxDuration = 60;

const DAILY_LIMIT = 60;

const fail = (status: number, message: string) => Response.json({ error: message }, { status });

export async function POST(request: Request) {
  if (DEMO_MODE) return fail(400, "Connect Supabase to talk to Alex.");
  if (!AI_ENABLED) return fail(503, "Alex is not switched on yet. Add a GEMINI_API_KEY (or ANTHROPIC_API_KEY) in Vercel, then redeploy.");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return fail(401, "Sign in again to continue.");

  const body = (await request.json().catch(() => ({}))) as { message?: unknown };
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
  if (!message) return fail(400, "Type a message first.");

  const since = new Date(`${today()}T00:00:00+05:30`).toISOString();
  const { count } = await supabase.from("chat_messages").select("id", { count: "exact", head: true })
    .eq("role", "user").gte("created_at", since);
  if ((count ?? 0) >= DAILY_LIMIT) return fail(429, `You've reached today's limit of ${DAILY_LIMIT} messages. Alex is back tomorrow.`);

  const [{ data: history }, context] = await Promise.all([
    supabase.from("chat_messages").select("role, content").order("created_at", { ascending: false }).limit(20),
    trainerContext(),
  ]);
  const { data: saved, error: saveError } = await supabase.from("chat_messages").insert({ role: "user", content: message }).select("id").single();
  if (saveError || !saved) return fail(500, "Could not save your message. Try again.");
  const savedId = saved.id;

  const past = (history ?? []).reverse() as Turn[];
  // The API needs the conversation to start with the person and alternate turns.
  const turns: Turn[] = [];
  for (const m of [...past, { role: "user" as const, content: message }]) {
    if (!turns.length && m.role !== "user") continue;
    const last = turns[turns.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${m.content}`;
    else turns.push({ ...m });
  }

  const abort = new AbortController();
  const system = `${TRAINER_SYSTEM}\n\nThe person's data:\n${context}`;

  const encoder = new TextEncoder();
  let reply = "";
  let failed = false;
  const body$ = new ReadableStream({
    async start(controller) {
      try {
        for await (const text of chat(system, turns, abort.signal)) {
          reply += text;
          controller.enqueue(encoder.encode(text));
        }
      } catch (e) {
        console.error("Alex failed", e instanceof Error ? e.message : e);
        const note = reply ? "\n\n(Reply cut short. Try again.)" : aiErrorMessage(e);
        try { controller.enqueue(encoder.encode(`${reply ? note : `\u0000${note}`}`)); } catch { /* client already left */ }
        if (!reply) failed = true;
      } finally {
        // Failed answers are not saved, so they never become part of Alex's memory.
        if (reply.trim() && !failed) await supabase.from("chat_messages").insert({ role: "assistant", content: reply.slice(0, 20000) });
        if (failed) await supabase.from("chat_messages").delete().eq("id", savedId);
        try { controller.close(); } catch { /* client already left */ }
      }
    },
    cancel() { abort.abort(); },
  });

  return new Response(body$, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
