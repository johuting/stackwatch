import { describe, expect, it } from "vitest";
import { buildDigest } from "../src/digest";
import type { Finding } from "../src/scan";
import { splitMessage } from "../src/telegram";

const stacks = [{ name: "my-worker", items: ["cloudflare workers", "hono"] }];

const finding = (over: Partial<Finding> = {}): Finding => ({
  title: "hono 5 drops Node 18",
  summary: "The next major release removes Node 18 support.",
  affected: ["hono"],
  severity: "medium",
  action: "Check your runtime version before upgrading.",
  deadline: null,
  source_url: "https://example.com/release",
  ...over,
});

describe("buildDigest", () => {
  it("says all clear when there are no findings", () => {
    const text = buildDigest("2026-12-07", stacks, []);
    expect(text).toContain("Nothing new affects your stack today");
    expect(text).toContain("2026-12-07");
  });

  it("groups findings under the configured stack item with severity tag and source link", () => {
    const text = buildDigest("2026-12-07", stacks, [
      finding(),
      finding({ title: "Workers pricing change", affected: ["Cloudflare Workers"], severity: "high", deadline: "2027-01-01" }),
    ]);
    expect(text).toContain("2 findings");
    // Grouped by config spelling and order: workers section comes before hono.
    expect(text.indexOf("CLOUDFLARE WORKERS")).toBeLessThan(text.indexOf("HONO"));
    expect(text).toContain("🔴 <b>Workers pricing change</b> · by 2027-01-01");
    expect(text).toContain("🟠 <b>hono 5 drops Node 18</b>");
    expect(text).toContain("https://example.com/release");
  });

  it("escapes HTML in model-written text", () => {
    const text = buildDigest("2026-12-07", stacks, [finding({ title: "<script> injection fix" })]);
    expect(text).toContain("&lt;script&gt; injection fix");
    expect(text).not.toContain("<script>");
  });
});

describe("splitMessage", () => {
  it("splits long digests on blank lines, each chunk under Telegram's limit", () => {
    const block = "x".repeat(1500);
    const chunks = splitMessage([block, block, block, block].join("\n\n"));
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(4000);
    expect(chunks.join("\n\n")).toContain(block);
  });
});
