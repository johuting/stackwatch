import { z } from "zod";
import stacksFile from "../stacks.json";
import type { Env } from "./env";

// The stack list: which projects to watch and what each one runs on.
// Edit stacks.json, or set a STACKS var in wrangler.jsonc with the same JSON shape.

export const StackSchema = z
  .array(
    z.object({
      name: z.string().min(1, "every stack needs a name"),
      items: z.array(z.string().min(1)).min(1, "every stack needs at least one item"),
    }),
  )
  .min(1, "list at least one stack");

export type Stack = z.infer<typeof StackSchema>[number];

export function parseStacks(json: string): Stack[] {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("stacks config is not valid JSON");
  }
  const result = StackSchema.safeParse(data);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new Error(`stacks config is invalid: ${first ? first.message : "unknown error"}`);
  }
  return result.data;
}

export function loadStacks(env: Env): Stack[] {
  if (env.STACKS) return parseStacks(env.STACKS);
  return StackSchema.parse(stacksFile);
}

// One line per project, for the prompt.
export function stacksText(stacks: Stack[]): string {
  return stacks.map((s) => `- ${s.name}: ${s.items.join(", ")}`).join("\n");
}
