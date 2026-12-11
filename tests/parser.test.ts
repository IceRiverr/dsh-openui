import { describe, expect, it } from "vitest";
import { createParser, createStreamingParser } from "@openuidev/lang-core";
import { smokeProgram, smokeSchema } from "../src/smoke-schema.js";

describe("published OpenUI parser contract", () => {
  it("maps positional arguments to named props", () => {
    const result = createParser(smokeSchema, "Title").parse(smokeProgram);
    expect(result.root).toMatchObject({
      typeName: "Title",
      props: { text: "Hello, OpenUI" },
    });
    expect(result.meta.errors).toEqual([]);
  });

  it("resolves a forward reference across cumulative chunks", () => {
    const parser = createStreamingParser(smokeSchema, "Title");
    const prefix = "root = Title(label)\n";
    expect(parser.set(prefix).meta.unresolved).toContain("label");
    const full = prefix + 'label = "流式测试"\n';
    const final = parser.set(full, true);
    expect(final.meta.unresolved).toEqual([]);
    expect(final.root).toMatchObject({
      typeName: "Title",
      props: { text: "流式测试" },
    });
    expect(final.root?.props).toEqual(
      createParser(smokeSchema, "Title").parse(full).root?.props,
    );
    expect(final.meta.errors).toEqual([]);
  });

  it("handles a replaced source instead of treating it as an append", () => {
    const parser = createStreamingParser(smokeSchema, "Title");
    parser.set(smokeProgram, true);
    const result = parser.set('root = Title("New")\n', true);
    expect(result.root?.props.text).toBe("New");
    expect(result.meta.errors).toEqual([]);
  });

  it("reports an unregistered component", () => {
    const result = createParser(smokeSchema, "Title").parse('root = Missing("x")');
    expect(result.root).toBeNull();
    expect(result.meta.errors.map((error) => error.code)).toContain(
      "unknown-component",
    );
  });
});

import { buildOpenUIPrompt } from "../src/host/prompt.js";
import { minimalLibrary } from "../src/library/minimal.js";

describe("M5 generation contract", () => {
  it("uses the actual allowlisted signatures and a complete parseable example", () => {
    const prompt = buildOpenUIPrompt();
    for (const c of Object.values(minimalLibrary.toSpec().components)) {
      expect(prompt).toContain(c.signature);
    }
    const example = prompt.split("\x60\x60\x60openui\n")[1]?.split("\n\x60\x60\x60")[0];
    expect(example).toBeTruthy();
    const result = createParser(minimalLibrary.toJSONSchema(), "Stack").parse(example!);
    expect(result.root?.typeName).toBe("Stack");
    expect(result.meta.errors).toEqual([]);
    expect(result.meta.unresolved).toEqual([]);
  });
});
