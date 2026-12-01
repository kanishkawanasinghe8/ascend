import type { Metadata } from "next";
import { AlexChat } from "@/components/AlexChat";
import { AI_ENABLED } from "@/lib/ai";
import { DEMO_MODE } from "@/lib/config";
import { getChat } from "@/lib/data";

export const metadata: Metadata = { title: "Alex, your trainer" };

export default async function Alex() {
  const messages = await getChat();
  const enabled = AI_ENABLED && !DEMO_MODE;
  return (
    <div className="mx-auto max-w-3xl">
      {!enabled && (
        <p className="mb-4 rounded-2xl border border-cyan/30 bg-cyan/8 px-4 py-3 text-sm leading-relaxed">
          {DEMO_MODE
            ? "Connect Supabase to talk to Alex."
            : "Alex needs an AI key. Get a free one at aistudio.google.com, add it in Vercel as GEMINI_API_KEY, then redeploy."}
        </p>
      )}
      <AlexChat initial={messages} enabled={enabled} />
    </div>
  );
}
