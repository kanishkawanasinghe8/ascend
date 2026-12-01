import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { ApiError, GoogleGenAI } from "@google/genai";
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
// Tried in order until one answers: free-tier access differs between models and accounts.
// Set GEMINI_MODEL in Vercel to put a specific model first.
const GEMINI_MODELS = [...new Set([
  process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.5-flash-lite",
].filter((m): m is string => Boolean(m)))];

/** Errors worth retrying with the next model: unknown model, or no free quota on that model. */
const tryNextModel = (e: unknown) => e instanceof ApiError && [404, 429].includes(e.status);

async function withGemini<T>(run: (model: string) => Promise<T>): Promise<T> {
  let last: unknown;
  for (const model of GEMINI_MODELS) {
    try {
      return await run(model);
    } catch (e) {
      last = e;
      if (!tryNextModel(e)) throw e;
    }
  }
  throw last;
}

/** A plain explanation of why the AI service refused, for the person and the logs. */
export function aiErrorMessage(e: unknown) {
  const status = e instanceof ApiError ? e.status : (e as { status?: number })?.status;
  const raw = e instanceof Error ? e.message : String(e);
  if (/API key not valid|API_KEY_INVALID|invalid x-api-key|authentication_error/i.test(raw) || status === 401)
    return "The AI key is not valid. Check the key in Vercel's environment variables, then redeploy.";
  if (/location is not supported/i.test(raw)) return "Google does not offer Gemini from this server's region.";
  if (status === 403) return "The AI key is not allowed to use this service. In Google AI Studio, check the key's project has the Gemini API turned on.";
  if (status === 429) return "The free AI limit is used up for now. Try again later, or tomorrow.";
  if (status === 404) return "None of the AI models are available to this key.";
  if (status && status >= 500) return "The AI service is having problems. Try again in a minute.";
  return "Alex could not answer just now. Try again in a moment.";
}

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
    // Opening the stream is where quota and model errors appear, so the fallback covers that step.
    const stream = await withGemini((model) => geminiClient().models.generateContentStream({
      model,
      contents: turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] })),
      config: { systemInstruction: system, maxOutputTokens: 4000, abortSignal: signal },
    }));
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

/** One structured (JSON) answer from whichever provider is configured. */
export async function askJson(system: string, input: string, jsonSchema: object): Promise<string> {
  if (PROVIDER === "claude") {
    const message = await claudeClient().messages.create({
      model: CLAUDE_FAST, max_tokens: 2000, system,
      messages: [{ role: "user", content: input }],
      output_config: { format: { type: "json_schema", schema: jsonSchema as Record<string, unknown> } },
    });
    const block = message.content.find((b) => b.type === "text");
    return block && "text" in block ? block.text : "{}";
  }
  const result = await withGemini((model) => geminiClient().models.generateContent({
    model, contents: input,
    config: { systemInstruction: system, responseMimeType: "application/json", responseJsonSchema: jsonSchema, maxOutputTokens: 3000 },
  }));
  return result.text ?? "{}";
}

async function analysisJson(lines: string[]) {
  const input = lines.map((l, i) => `${i}. ${l}`).join("\n");
  return askJson(ANALYSIS_PROMPT, input, schema);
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
