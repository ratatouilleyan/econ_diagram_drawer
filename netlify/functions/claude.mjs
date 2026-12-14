// Claude chat for the hosted (Netlify) version of EconGraph.
// Served at /api/claude. Inside the Claude artifact the page talks to Claude
// directly and never calls this function.
//
// Environment variables (Netlify: Site configuration -> Environment variables):
//   CLAUDE_CHAT        must be "on" to turn chat on. Netlify's AI Gateway can
//                      inject ANTHROPIC_API_KEY by itself (billed to your Netlify
//                      credits), so a key alone never turns chat on.
//   ANTHROPIC_API_KEY  your Anthropic key (or the one Netlify AI Gateway injects).
//   CHAT_ACCESS_CODE   optional. If set, people must type this code before they
//                      can chat, so strangers with the link can't spend your key.
//   CLAUDE_MODEL       optional, default claude-opus-5-5.
//   CLAUDE_EFFORT      optional: low | medium | high, default medium.
import Anthropic from "@anthropic-ai/sdk";

export const config = { path: "/api/claude" };

const MAX_MESSAGES = 24;
const MAX_CHARS = 200_000;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req) => {
  const on = (Netlify.env.get("CLAUDE_CHAT") || "").toLowerCase() === "on";
  const key = on ? Netlify.env.get("ANTHROPIC_API_KEY") : "";
  const code = Netlify.env.get("CHAT_ACCESS_CODE");

  // The page asks this on load to decide whether to show the chat.
  if (req.method === "GET") return json({ configured: !!key, needsCode: !!code });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!key) return json({ error: "not_configured" }, 503);
  if (code && req.headers.get("x-access-code") !== code) return json({ error: "bad_code" }, 401);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const messages = Array.isArray(body?.messages) ? body.messages : null;
  if (
    !messages ||
    !messages.length ||
    messages.length > MAX_MESSAGES ||
    messages.some((m) => !m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string") ||
    messages.reduce((n, m) => n + m.content.length, 0) > MAX_CHARS
  ) {
    return json({ error: "bad_request" }, 400);
  }

  const client = new Anthropic({ apiKey: key });
  const effort = ["low", "medium", "high"].includes(Netlify.env.get("CLAUDE_EFFORT"))
    ? Netlify.env.get("CLAUDE_EFFORT")
    : "medium";

  const stream = client.beta.messages.stream({
    model: Netlify.env.get("CLAUDE_MODEL") || "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages,
  });
  req.signal?.addEventListener("abort", () => stream.abort());

  // Newline-delimited JSON: {"t":"d","v":"text"} chunks, then one {"t":"end"} or {"t":"err"}.
  const enc = new TextEncoder();
  const out = new ReadableStream({
    async start(ctl) {
      const send = (o) => ctl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      stream.on("text", (v) => send({ t: "d", v }));
      try {
        const msg = await stream.finalMessage();
        if (msg.stop_reason === "refusal") send({ t: "err", code: "refused" });
        else send({ t: "end", stop: msg.stop_reason });
      } catch (e) {
        const s = e instanceof Anthropic.APIError ? e.status : 0;
        send({
          t: "err",
          code:
            s === 429 || s === 529 ? "rate_limited" :
            s === 401 || s === 403 ? "bad_key" :
            s === 413 ? "prompt_too_large" :
            e instanceof Anthropic.APIUserAbortError ? "cancelled" : "api_error",
        });
      }
      ctl.close();
    },
    cancel() {
      stream.abort();
    },
  });
  return new Response(out, {
    headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" },
  });
};
