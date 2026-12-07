import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { stacksText, type Stack } from "./config";
import type { Env } from "./env";

// The scan: one Claude call with web search, structured output validated by Zod.

export const Finding = z.object({
  title: z.string(),
  summary: z.string().describe("Two sentences on what actually happened"),
  affected: z.array(z.string()).describe("Which stack items this touches, using the names from the list"),
  severity: z.enum(["high", "medium", "low"]),
  action: z.string().describe("What to check or change, in one or two sentences"),
  deadline: z.string().nullable().describe("YYYY-MM-DD if there is a date it takes effect, else null"),
  source_url: z.string().describe("The URL you opened for this item"),
});
export type Finding = z.infer<typeof Finding>;

export const ScanResult = z.object({ findings: z.array(Finding) });

const SYSTEM =
  "You watch for news that affects a small set of software projects: security advisories, breaking changes, " +
  "deprecations, end-of-life dates, and price or policy changes. Only report real items from the last 3 days " +
  "that you opened and can cite with a URL. Skip speculation, rumours and opinion pieces. " +
  "Return an empty list when nothing new matters.";

export async function runScan(env: Env, stacks: Stack[], today: string): Promise<Finding[]> {
  if (!env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not set");
  const anthropic = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 5 * 60_000, maxRetries: 2 });
  const model = env.AI_MODEL || "claude-opus-5-5";

  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [
    {
      role: "user",
      content: `Today is ${today}.\n\nProjects and the stacks they run on:\n${stacksText(stacks)}\n\nFind anything from the last 3 days that someone running these should know about.`,
    },
  ];

  // Web search can pause a long turn; resume it a few times before giving up.
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await anthropic.beta.messages.parse({
      model,
      max_tokens: 6000,
      system: SYSTEM,
      messages,
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 8 }],
      output_config: { effort: "low", format: betaZodOutputFormat(ScanResult) },
    });
    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    if (response.stop_reason === "refusal") throw new Error("Claude declined this request");
    if (response.stop_reason === "max_tokens") throw new Error("Claude ran out of output space");
    if (response.parsed_output == null) throw new Error("Claude's answer didn't match the expected format");
    return ScanResult.parse(response.parsed_output).findings;
  }
  throw new Error("Claude paused too many times");
}
