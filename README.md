# stackwatch

A self-hosted Cloudflare Worker that watches **your** tech stack for security advisories, breaking changes, deprecations, end-of-life dates and pricing changes, and sends you a daily digest on Telegram.

Once a day it asks Claude (with web search) to check the last few days of news against the stack list you configure, then sends everything it found as one grouped, severity-tagged message with source links. No database, no dashboard, no inbound webhooks: one cron, one outbound message.

Example digest:

```
🛠 STACKWATCH · 2026-12-07 · 2 findings

CLOUDFLARE WORKERS
🔴 Workers pricing change · by 2027-01-01
Paid plan request pricing changes in January.
👉 Check your current usage against the new tiers.
https://...

HONO
🟠 hono 5 drops Node 18
The next major release removes Node 18 support.
👉 Check your runtime version before upgrading.
https://...
```

## 5-minute setup

You need a Cloudflare account (free tier works), an Anthropic API key and Telegram.

1. **Create a bot.** Message [@BotFather](https://t.me/BotFather) on Telegram, send `/newbot`, pick a name. Copy the bot token.
2. **Get your chat id.** Send your new bot any message, then open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy `message.chat.id` from the response.
3. **Describe your stack.** Edit `stacks.json`:
   ```json
   [
     { "name": "my-app", "items": ["next.js 15", "supabase", "vercel", "stripe"] },
     { "name": "my-worker", "items": ["cloudflare workers", "hono", "typescript 5"] }
   ]
   ```
   Be specific (versions, plans): "next.js 15" gets better results than "javascript".
4. **Set the secrets.**
   ```sh
   npm install
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   npx wrangler secret put TELEGRAM_CHAT_ID
   ```
5. **Deploy.**
   ```sh
   npx wrangler deploy
   ```

The digest arrives at 08:00 UTC daily; change the cron in `wrangler.jsonc`. To test without waiting, run `npx wrangler dev --test-scheduled` and hit `http://localhost:8787/__scheduled`.

## Configuration

| What | Where |
| --- | --- |
| Stack list | `stacks.json`, or a `STACKS` var in `wrangler.jsonc` (same JSON shape, overrides the file) |
| Schedule | `triggers.crons` in `wrangler.jsonc` (UTC) |
| Model | `AI_MODEL` var in `wrangler.jsonc`; cheaper models are fine for this job |
| Secrets | `ANTHROPIC_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` via `wrangler secret put` |

## Development

```sh
npm install
npm run typecheck   # tsc --noEmit
npm test            # vitest
npm run dev         # wrangler dev
```

## Honest limitations

- **It's an LLM with web search, not a CVE feed.** It can miss things and it can over- or under-rate severity. Treat it as a heads-up, not a guarantee; keep Dependabot or `npm audit` for the authoritative view.
- **No memory between runs.** There's no database, so a big story may show up two or three days in a row. The prompt asks for items from the last 3 days to keep repeats short.
- **Severity is the model's judgement** of impact on your stack as described. Vague stack items get vague findings.
- **It costs money per run**: one Claude call with up to 8 web searches a day. On low effort with a mid-tier model this is pennies, but it isn't free.
- **One chat, one stack list.** Multiple recipients or per-project routing means deploying it more than once.

---

MIT. Built by Marvellous Ojo · ToksCore Labs.
