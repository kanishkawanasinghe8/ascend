import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import { isMuscle, MUSCLE_KEYS, type Muscle } from "./muscles";

/**
 * Two AI providers are supported. Claude is used when ANTHROPIC_API_KEY is set,
 * otherwise Gemini when GEMINI_API_KEY is set. With neither, AI features stay off.
 */
export const PROVIDER: "claude" | "gemini" | null =
  process.env.ANTHROPIC_API_KEY ? "claude" : process.env.GEMINI_API_KEY ? "gemini" : null;
export const AI_ENABLED = PROVIDER !== null;

const CLAUDE_CHAT = "claude-sonnet-5-5";
const CLAUDE_FAST = "claude-haiku-5-5";
// Google keeps this alias on its newest Flash model. Set GEMINI_MODEL to pin another one.
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

let claude: Anthropic | null = null;
let gemini: GoogleGenAI | null = null;
const claudeClient = () => (claude ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }));
const geminiClient = () => (gemini ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }));

export type Turn = { role: "user" | "assistant"; content: string };

/** Streams the reply text piece by piece, from whichever provider is configured. */
export async function* chat(system: string, turns: Turn[], signal: AbortSignal): AsyncGenerator<string> {
  if (PROVIDER === "claude") {
    const stream = claudeClient().messages.stream({ model: CLAUDE_CHAT, max_tokens: 1500, system, messages: turns }, { signal });
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") yield event.delta.text;
    }
  } else if (PROVIDER === "gemini") {
    const stream = await geminiClient().models.generateContentStream({
      model: GEMINI_MODEL,
      contents: turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] })),
      config: { systemInstruction: system, maxOutputTokens: 4000, abortSignal: signal },
    });
    for await (const chunk of stream) if (chunk.text) yield chunk.text;
  }
}

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["index", "name", "primary", "secondary"],
        properties: {
          index: { type: "integer" },
          name: { type: "string" },
          primary: { type: "array", items: { type: "string", enum: MUSCLE_KEYS } },
          secondary: { type: "array", items: { type: "string", enum: MUSCLE_KEYS } },
        },
      },
    },
  },
};

const ANALYSIS_PROMPT = "You classify gym exercises by the muscles they train. For each numbered line, give a short clean exercise name, the main muscles worked (primary) and the helper muscles (secondary). Use only the allowed muscle keys. If a line is not an exercise, return empty arrays.";

async function analysisJson(lines: string[]) {
  const input = lines.map((l, i) => `${i}. ${l}`).join("\n");
  if (PROVIDER === "claude") {
    const message = await claudeClient().messages.create({
      model: CLAUDE_FAST, max_tokens: 1500, system: ANALYSIS_PROMPT,
      messages: [{ role: "user", content: input }],
      output_config: { format: { type: "json_schema", schema } },
    });
    const block = message.content.find((b) => b.type === "text");
    return block && "text" in block ? block.text : "{}";
  }
  const result = await geminiClient().models.generateContent({
    model: GEMINI_MODEL,
    contents: input,
    config: { systemInstruction: ANALYSIS_PROMPT, responseMimeType: "application/json", responseJsonSchema: schema, maxOutputTokens: 3000 },
  });
  return result.text ?? "{}";
}

/** Asks the AI which muscles the lines the built-in list did not recognise work. */
export async function analyseExercises(lines: string[]) {
  const result = new Map<number, { name: string; primary: Muscle[]; secondary: Muscle[] }>();
  if (!AI_ENABLED || !lines.length) return result;
  try {
    const parsed = JSON.parse(await analysisJson(lines)) as { items?: { index: number; name: string; primary: string[]; secondary: string[] }[] };
    for (const item of parsed.items ?? []) {
      if (!Number.isInteger(item.index) || item.index < 0 || item.index >= lines.length) continue;
      const primary = (item.primary ?? []).filter(isMuscle);
      result.set(item.index, {
        name: String(item.name ?? "").slice(0, 80),
        primary,
        secondary: (item.secondary ?? []).filter((m): m is Muscle => isMuscle(m) && !primary.includes(m)),
      });
    }
  } catch (e) {
    console.error("Exercise analysis failed", e instanceof Error ? e.message : e);
  }
  return result;
}
