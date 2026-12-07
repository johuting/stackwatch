export interface Env {
  // Secrets, set with `wrangler secret put <NAME>`.
  ANTHROPIC_API_KEY: string;
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_CHAT_ID: string;
  // Vars (wrangler.jsonc). Optional overrides.
  AI_MODEL?: string;
  // JSON string with the same shape as stacks.json; overrides the bundled file when set.
  STACKS?: string;
}
