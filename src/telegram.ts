import type { Env } from "./env";

// Minimal Telegram transport: plain bot sendMessage calls, no webhook and no bot commands.
// Create a bot with @BotFather, start a chat with it, and the digest arrives as ordinary messages.

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const MAX_LEN = 4000; // Telegram caps messages at 4096 characters; leave headroom.

export async function tgCall<T = unknown>(env: Env, method: string, body: unknown): Promise<T> {
  if (!env.TELEGRAM_BOT_TOKEN) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { ok: boolean; result?: T; description?: string };
  if (!json.ok) throw new Error(`Telegram ${method} failed: ${json.description ?? res.status}`);
  return json.result as T;
}

// Splits on blank lines so a long digest never breaks mid-finding.
export function splitMessage(text: string): string[] {
  if (text.length <= MAX_LEN) return [text];
  const chunks: string[] = [];
  let current = "";
  for (const block of text.split("\n\n")) {
    const piece = block.length > MAX_LEN ? block.slice(0, MAX_LEN - 1) + "…" : block;
    if ((current ? current.length + 2 : 0) + piece.length > MAX_LEN) {
      chunks.push(current);
      current = piece;
    } else {
      current = current ? `${current}\n\n${piece}` : piece;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export async function send(env: Env, text: string, opts: { html?: boolean } = {}): Promise<void> {
  if (!env.TELEGRAM_CHAT_ID) throw new Error("TELEGRAM_CHAT_ID is not set");
  for (const chunk of splitMessage(text)) {
    await tgCall(env, "sendMessage", {
      chat_id: env.TELEGRAM_CHAT_ID,
      text: chunk,
      ...(opts.html ? { parse_mode: "HTML" } : {}),
      disable_web_page_preview: true,
    });
  }
}
