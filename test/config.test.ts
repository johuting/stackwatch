import { describe, expect, it } from "vitest";
import { parseStacks, stacksText } from "../src/config";

describe("parseStacks", () => {
  it("parses a valid stack list", () => {
    const stacks = parseStacks('[{"name":"api","items":["hono","typescript 5"]}]');
    expect(stacks).toEqual([{ name: "api", items: ["hono", "typescript 5"] }]);
  });

  it("rejects invalid JSON with a clear message", () => {
    expect(() => parseStacks("not json")).toThrow(/not valid JSON/);
  });

  it("rejects a stack without items", () => {
    expect(() => parseStacks('[{"name":"api","items":[]}]')).toThrow(/at least one item/);
  });
});

describe("stacksText", () => {
  it("renders one line per project", () => {
    const text = stacksText([
      { name: "api", items: ["hono"] },
      { name: "site", items: ["next.js 15", "vercel"] },
    ]);
    expect(text).toBe("- api: hono\n- site: next.js 15, vercel");
  });
});
