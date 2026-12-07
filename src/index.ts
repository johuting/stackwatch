import { loadStacks } from "./config";
import { buildDigest } from "./digest";
import type { Env } from "./env";
import { runScan } from "./scan";
import { send } from "./telegram";

// stackwatch: scans once a day (cron in wrangler.jsonc) and sends everything it finds to Telegram.

export async function scanAndNotify(env: Env): Promise<void> {
  const stacks = loadStacks(env);
  const today = new Date().toISOString().slice(0, 10);
  try {
    const findings = await runScan(env, stacks, today);
    await send(env, buildDigest(today, stacks, findings), { html: true });
  } catch (err) {
    // A failed scan still tells you it failed, so a silent week never means "all clear".
    const message = err instanceof Error ? err.message : String(err);
    await send(env, `⚠️ stackwatch failed: ${message}`).catch(() => {});
    throw err;
  }
}

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(scanAndNotify(env));
  },
  async fetch() {
    return new Response("stackwatch is running. The digest arrives on the daily cron.\n", {
      headers: { "Content-Type": "text/plain" },
    });
  },
} satisfies ExportedHandler<Env>;
