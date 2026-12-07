import type { Stack } from "./config";
import { esc } from "./telegram";
import type { Finding } from "./scan";

// Builds the daily digest message (Telegram HTML). Pure, so it's easy to test.
// All findings go in, grouped by stack item, severity first within each group.

const SEVERITY = { high: "🔴", medium: "🟠", low: "🟡" } as const;
const ORDER = { high: 0, medium: 1, low: 2 } as const;

export function buildDigest(date: string, stacks: Stack[], findings: Finding[]): string {
  if (!findings.length) return `✅ <b>STACKWATCH · ${esc(date)}</b>\nNothing new affects your stack today.`;

  // Group each finding under its first affected item, matched case-insensitively against the
  // configured stack items so groups follow your config's spelling and order.
  const known = stacks.flatMap((s) => s.items);
  const groups = new Map<string, Finding[]>();
  for (const f of findings) {
    const first = f.affected[0];
    const match = first ? known.find((k) => k.toLowerCase() === first.toLowerCase()) : undefined;
    const key = match ?? first ?? "General";
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(f);
  }

  // Configured items first, in config order; anything unrecognised after.
  const keys = [...known.filter((k) => groups.has(k)), ...[...groups.keys()].filter((k) => !known.includes(k))];

  const sections = keys.map((key) => {
    const items = groups
      .get(key)!
      .slice()
      .sort((a, b) => ORDER[a.severity] - ORDER[b.severity])
      .map((f) => {
        const extra = f.affected.slice(1);
        const lines = [
          `${SEVERITY[f.severity]} <b>${esc(f.title)}</b>${f.deadline ? ` · by ${esc(f.deadline)}` : ""}`,
          esc(f.summary),
          `👉 ${esc(f.action)}`,
        ];
        if (extra.length) lines.push(`Also affects: ${esc(extra.join(", "))}`);
        lines.push(esc(f.source_url));
        return lines.join("\n");
      });
    return `<b>${esc(key.toUpperCase())}</b>\n${items.join("\n\n")}`;
  });

  const n = findings.length;
  return [`🛠 <b>STACKWATCH · ${esc(date)} · ${n} finding${n === 1 ? "" : "s"}</b>`, ...sections].join("\n\n");
}
