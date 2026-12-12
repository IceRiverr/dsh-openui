import { describe, expect, it } from "vitest";
import { createParser, createStore, createStreamingParser, resolveStateField } from "@openuidev/lang-core";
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
import { nativeLibrary } from "../src/library/native.js";
import { quickActions } from "../src/library/quick-actions.js";

describe("M5 generation contract", () => {
  it("uses the actual allowlisted signatures and a complete parseable example", () => {
    const prompt = buildOpenUIPrompt();
    for (const c of Object.values(nativeLibrary.toSpec().components)) {
      expect(prompt).toContain(c.signature);
    }
    expect(prompt).toContain("complete registered catalog");
    expect(prompt).not.toContain("TextContent");
    const example = prompt.split("\x60\x60\x60openui\n")[1]?.split("\n\x60\x60\x60")[0];
    expect(example).toBeTruthy();
    const result = createParser(nativeLibrary.toJSONSchema(), "Col").parse(example!);
    expect(result.root?.typeName).toBe("Col");
    expect(result.meta.errors).toEqual([]);
    expect(result.meta.unresolved).toEqual([]);
  });

  it("advertises the host-owned quick actions verbatim", () => {
    const prompt = buildOpenUIPrompt();
    expect(prompt).toContain("## Host quick actions");
    for (const action of quickActions) expect(prompt).toContain(action.prompt);
    expect(new Set(quickActions.map(action => action.prompt)).size).toBe(quickActions.length);
    expect(prompt).toContain("context: { head ∈");
  });
});

import { proposeFollowUp, canSubmitFollowUp } from "../src/client/action-bridge.js";
describe("M6 follow-up admission", () => {
  const event = { type: "continue_conversation", humanFriendlyMessage: "Explain", params: { context: 42 } };
  it("allows only bounded native conversation proposals", () => {
    expect(proposeFollowUp(event)?.message).toContain("42");
    expect(proposeFollowUp(event)?.message).toBe("Explain\n\nSelected data (JSON):\n42");
    expect(proposeFollowUp({ ...event, type: "open_url" })).toBeNull();
    expect(proposeFollowUp({ ...event, params: {} })?.message).toContain("Explain");
    expect(proposeFollowUp({ ...event, params: { url: "https://example.com" } })).toBeNull();
    expect(proposeFollowUp({ ...event, humanFriendlyMessage: "" })).toBeNull();
    expect(proposeFollowUp({ ...event, params: { context: "x".repeat(5000) } })).toBeNull();
  });
  it("only one-click sends an exact host quick-action prompt without context or form", () => {
    const action = quickActions[0]!;
    const trusted = proposeFollowUp({ type: "continue_conversation", humanFriendlyMessage: action.prompt, params: {} });
    expect(trusted).toMatchObject({ trusted: true, message: action.prompt, question: action.prompt });
    expect(proposeFollowUp({ type: "continue_conversation", humanFriendlyMessage: action.prompt, params: { context: 1 } })?.trusted).toBe(false);
    const formState = { contact: { name: { value: "Alice" } } };
    expect(proposeFollowUp({
      type: "continue_conversation", humanFriendlyMessage: action.prompt, params: {}, formName: "contact", formState,
    })?.trusted).toBe(false);
    expect(proposeFollowUp({ type: "continue_conversation", humanFriendlyMessage: action.prompt + " extra", params: {} })?.trusted).toBe(false);
  });
  it("one-click sends only the catalog's allowed context shape", () => {
    const action = quickActions.find(candidate => candidate.id === "explain-attention")!;
    const context = { head: "H1", temperature: "Balanced", query: "sat" };
    const trusted = proposeFollowUp({ type: "continue_conversation", humanFriendlyMessage: action.prompt, params: { context } });
    expect(trusted?.trusted).toBe(true);
    expect(trusted?.message).toContain(action.prompt);
    expect(trusted?.message).toContain('{"head":"H1","temperature":"Balanced","query":"sat"}');
    expect(trusted?.message).not.toContain("OpenUI follow-up");
    for (const invalid of [
      { head: "H3", temperature: "Balanced", query: "sat" },
      { head: "H1", temperature: "Balanced" },
      { head: "H1", temperature: "Balanced", query: "sat", extra: true },
      { head: "H1", temperature: "Balanced", query: 7 },
    ]) {
      expect(proposeFollowUp({ type: "continue_conversation", humanFriendlyMessage: action.prompt, params: { context: invalid } })?.trusted).toBe(false);
    }
    const noContext = quickActions.find(candidate => candidate.id === "agent-loop")!;
    expect(proposeFollowUp({
      type: "continue_conversation", humanFriendlyMessage: noContext.prompt, params: { context: { extra: true } },
    })?.trusted).toBe(false);
  });
  it("uses only the named form and ignores unrelated or whole-store state", () => {
    const field = { value: "Alice", componentType: undefined };
    const formState = { contact: { name: field }, other: { token: { value: "SECRET" } }, $other: "SECRET" };
    const msg = proposeFollowUp({ ...event, params: {}, formName: "contact", formState })?.message;
    expect(msg).toContain('{"name":"Alice"}');
    expect(msg).not.toContain("SECRET");
    expect(proposeFollowUp({ ...event, params: {}, formState })?.message).not.toContain("Alice");
    expect(proposeFollowUp({ ...event, params: {}, formName: "missing", formState })?.message).not.toContain("SECRET");
    expect(proposeFollowUp({ ...event, params: { context: { choices: [true, false] } } })?.message).toContain('{"choices":[true,false]}');
  });
  it("blocks busy sessions, drafts, attachments, references and queues", () => {
    const input: import("../src/client/action-bridge.js").ComposerSnapshot = { phase: "plain", draft: "", attachmentIds: [], occurrences: [], queue: [] };
    const session: import("../src/client/action-bridge.js").SessionSnapshot = { running: false, removed: false, openState: "open", pendingSubmissions: [], awaitingFirstTurn: false };
    expect(canSubmitFollowUp(input, session)).toBe(true);
    for (const patch of [{ draft: "mine" }, { phase: "sending" }, { attachmentIds: [1] }, { occurrences: [1] }, { queue: [1] }])
      expect(canSubmitFollowUp({ ...input, ...patch }, session)).toBe(false);
    for (const patch of [{ running: true }, { removed: true }, { openState: "cold" }, { pendingSubmissions: [1] }, { awaitingFirstTurn: true }])
      expect(canSubmitFollowUp(input, { ...session, ...patch })).toBe(false);
  });
});

import { library as upstreamLibrary } from "@openuidev/intelligent-ui-library";
import { pendingReview } from "../src/library/native.js";
import { StateGraph } from "../src/library/state-graph.js";
describe("native alignment catalog", () => {
  it("reuses upstream definitions and adds only the reviewed StateGraph", () => {
    expect(nativeLibrary.root).toBe("Col");
    expect(nativeLibrary.components.Stack).toBeUndefined();
    expect(Object.keys(nativeLibrary.components).sort()).toEqual([
      ...Object.keys(upstreamLibrary.components).filter(name => !pendingReview.has(name)),
      "StateGraph",
    ].sort());
    for (const [name, component] of Object.entries(nativeLibrary.components)) {
      if (name === "StateGraph") continue;
      expect(component).toBe(upstreamLibrary.components[name]);
    }
    expect(nativeLibrary.components.StateGraph).toBe(StateGraph);
    expect(buildOpenUIPrompt()).toContain("StateGraph(nodes:");
    expect(Object.keys(nativeLibrary.functions ?? {}).sort()).toEqual(Object.keys(upstreamLibrary.functions ?? {}).sort());
    expect(buildOpenUIPrompt()).not.toContain('Button("View", @OpenUrl');
    expect(buildOpenUIPrompt()).not.toContain("Buttons without an action automatically send");
  });
});

import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OpenUIFence } from "../src/client/fence.js";
import { programFitsLimits, programLimits, programLimitIssue } from "../src/program-limits.js";
import { diagnosticLabel, summarizeParseResult } from "../src/client/diagnostics.js";

describe("program admission", () => {
  it("admits ordinary fixtures and incomplete streaming statements", () => {
    for (const name of ["m4-interaction", "native-dashboard", "native-svg", "native-form", "fsm-turnstile", "fsm-explosion", "fsm-character", "fsm-graph", "fsm-character-graph", "state-graph"]) {
      const source = readFileSync(new URL(`../fixtures/${name}.oui`, import.meta.url), "utf8");
      expect(programFitsLimits(source)).toBe(true);
      expect(programFitsLimits(source.slice(0, Math.floor(source.length / 2)))).toBe(true);
    }
    expect(programFitsLimits('root = Col([Title("Punctuation: []()')).toBe(true);
  });

  it("bounds source size, total tokens, statement count and expression tokens independently", () => {
    const title = 'root = Col([Title("A")])';
    expect(programFitsLimits(title.padEnd(programLimits.characters))).toBe(true);
    expect(programFitsLimits(title.padEnd(programLimits.characters + 1))).toBe(false);
    const definitions = Array.from({ length: programLimits.statements }, (_, i) => `v${i} = 0`);
    expect(programFitsLimits(definitions.join("\n"))).toBe(true);
    expect(programFitsLimits([title, ...definitions].join("\n"))).toBe(false);
    const shortList = Array.from({ length: 90 }, () => "0").join(",");
    const wide = Array.from({ length: 12 }, (_, i) => `v${i} = [${shortList}]`);
    expect(programFitsLimits(wide[0]!)).toBe(true);
    expect(programFitsLimits(wide.join("\n"))).toBe(false);
    const longList = [shortList, shortList, shortList].join(",");
    expect(programFitsLimits(`v = [${longList}]`)).toBe(false);
  });

  it("keeps the DSH source fallback for rejected input and explains why", () => {
    const source = 'root = Col([Title("A")])';
    for (const code of [source.padEnd(programLimits.characters + 1), "```openui\n" + source + "\n```", "]]>openui:content\n" + source]) {
      for (const streaming of [true, false]) {
        const rendered = renderToStaticMarkup(createElement(OpenUIFence, { code, streaming },
          createElement("pre", null, "DSH source fallback")));
        expect(rendered).toContain("<pre>DSH source fallback</pre>");
        if (streaming) expect(rendered).not.toContain("was not rendered");
        else {
          expect(rendered).toContain("This interface was not rendered");
          expect(rendered).toContain("Show source");
        }
      }
    }
  });
});

describe("interface diagnostics", () => {
  it("summarizes dropped components without exposing the program", () => {
    const result = createParser(nativeLibrary.toJSONSchema(), "Col")
      .parse('root = Card([TextContent("a"), TextContent("b"), Stack([], "row")])');
    const summary = summarizeParseResult(result);
    expect(summary.total).toBe(3);
    expect(summary.codes).toEqual([{ code: "unknown-component", count: 3 }]);
    expect(summary.components).toEqual(["TextContent", "Stack"]);
    expect(diagnosticLabel("unknown-component")).toContain("not registered");
  });

  it("is empty without a parse result", () => {
    expect(summarizeParseResult(null)).toEqual({ total: 0, codes: [], components: [], unresolved: [] });
  });

  it("reports the first admission limit the source exceeds", () => {
    const title = 'root = Col([Title("A")])';
    expect(programLimitIssue(title)).toBeNull();
    expect(programLimitIssue(title.padEnd(programLimits.characters + 1))).toBe("characters");
    expect(programLimitIssue("```openui\n" + title + "\n```")).toBe("format");
    expect(programLimitIssue(Array.from({ length: programLimits.statements + 1 }, (_, i) => `v${i} = 0`).join("\n"))).toBe("statements");
    expect(programLimitIssue(`v = [${Array.from({ length: 400 }, (_, i) => i).join(",")}]`)).toBe("statement-tokens");
  });
});

describe("native combined fixtures", () => {
  for (const name of ["native-dashboard", "native-svg", "native-form", "fsm-turnstile", "fsm-explosion", "fsm-character", "fsm-graph", "fsm-character-graph", "state-graph"]) {
    it("parses " + name, () => {
      const source = readFileSync(new URL("../fixtures/" + name + ".oui", import.meta.url), "utf8");
      const result = createParser(nativeLibrary.toJSONSchema(), "Col").parse(source);
      expect(result.root?.typeName).toBe("Col");
      expect(result.meta.unresolved).toEqual([]);
      expect(result.meta.errors).toEqual([]);
    });
  }
  it("rejects the official docs library vocabulary as unregistered", () => {
    const result = createParser(nativeLibrary.toJSONSchema(), "Col").parse('root = Card([TextContent("x")])');
    expect(result.meta.errors.map(error => error.code)).toContain("unknown-component");
    expect(result.meta.errors[0]?.message).toContain('"TextContent"');
  });
  it("keeps automatic media and executable HTML outside the production catalog", () => {
    expect([...pendingReview].sort()).toEqual(["HtmlView", "Image", "YouTube"]);
    for (const name of pendingReview) expect(nativeLibrary.components[name]).toBeUndefined();
    for (const name of ["Form", "Svg", "G", "Circle", "Line", "Rect", "Link"]) {
      expect(nativeLibrary.components[name]).toBe(upstreamLibrary.components[name]);
    }
  });
  it("fails closed for malformed named form data", () => {
    expect(proposeFollowUp({ type: "continue_conversation", humanFriendlyMessage: "Submit", params: {}, formName: "contact",
      formState: { contact: { note: { value: "x".repeat(5000) } } } })).toBeNull();
  });
});

describe("OpenUI runtime budgets", () => {
  const render = (code: string, streaming = false) =>
    renderToStaticMarkup(createElement(OpenUIFence, { code, streaming }));

  it("renders native fixtures and small computed collections through the production renderer", () => {
    for (const name of ["native-dashboard", "native-svg", "native-form"]) {
      const source = readFileSync(new URL(`../fixtures/${name}.oui`, import.meta.url), "utf8");
      expect(render(source)).toContain("data-dsh-openui-fence");
    }
    const source = 'root = Col(@Each(@Range(0, 3), i, Text("Item " + i)))';
    expect(render(source)).toContain("Item 0");
    expect(render(source)).toContain("Item 2");
    expect(render('root = Col([Text("Size " + @Count(@Range(0, 512)))])')).toContain("Size 512");
  });

  it("charges nested Each expansions before rendering, including in cumulative streaming frames", () => {
    const source = [
      "root = Col(@Each(rows, i, Col(@Each(rows, j, Text(i + j)))))",
      "rows = @Range(0, 40)",
    ].join("\n");
    expect(programFitsLimits(source)).toBe(true);
    expect(() => render(source, true)).toThrow("OpenUI budget exceeded: collection iterations");
    expect(() => render(source)).toThrow("OpenUI budget exceeded: collection iterations");
    expect(render(source.replace("40", "3"))).toContain("data-dsh-openui-fence");
  });

  it.each([
    ["@Range(0, 513)", "collection size"],
    ["@Range(0, 20000)", "collection size"],
    ["@Flatten(@Each(@Range(0, 16), i, @Range(0, 40)))", "collection size"],
    ["@MovingAvg(@Range(0, 300), \"\", 300)", "evaluation work"],
    ["@Bucket([{d: \"1900-01-01\"}, {d: \"2026-01-01\"}], \"d\", \"day\", \"\", \"avg\")", "collection iterations"],
  ])("charges %s even when only the result length is rendered", (expression, limit) => {
    const source = `root = Col([Text("" + @Count(${expression}))])`;
    expect(programFitsLimits(source)).toBe(true);
    expect(() => render(source)).toThrow(`OpenUI budget exceeded: ${limit}`);
  });

  it("counts reused static components by their expanded occurrences", () => {
    const rows = ['v0 = Text("Leaf")'];
    for (let i = 1; i <= 8; i++) rows.push(`v${i} = Col([v${i - 1}, v${i - 1}])`);
    const source = ["root = Col([v8])", ...rows].join("\n");
    expect(programFitsLimits(source)).toBe(true);
    expect(() => render(source)).toThrow("OpenUI budget exceeded: rendered components");
  });

  it("bounds computed text before joining it", () => {
    const source = 'root = Col([Text(@Replace(input, "a", replacement))])\n' +
      `input = "${"a".repeat(200)}"\nreplacement = "${"b".repeat(200)}"`;
    expect(programFitsLimits(source)).toBe(true);
    expect(() => render(source)).toThrow("OpenUI budget exceeded: text length");
  });

  it("preserves bound state when a reactive assignment exceeds its budget", () => {
    const store = createStore();
    const field = resolveStateField("input",
      { __reactive: "assign", target: "$items", expr: { k: "StateRef", n: "$value" } },
      store, { getState: name => store.get(name), resolveRef: () => null },
      () => null, () => {});
    field.setValue([1, 2]);
    expect(store.get("$items")).toEqual([1, 2]);
    field.setValue(Array(513).fill(0));
    expect(store.get("$items")).toEqual([1, 2]);
    field.setValue([3]);
    expect(store.get("$items")).toEqual([3]);
  });
});

import { canEditComposer } from "../src/client/action-bridge.js";
import { installStyles } from "../src/client/styles.js";

describe("DSH 0.2.2 client compatibility", () => {
  it("does not require the 0.2.3 canInsertReferences probe", () => {
    expect(canEditComposer({})).toBe(true);
    expect(canEditComposer({ canInsertReferences: () => true })).toBe(true);
    expect(canEditComposer({ canInsertReferences: () => false })).toBe(false);
  });

  it("installs the bundled CSS without the 0.2.3 meta stylesheet channel", () => {
    const previous = globalThis.document;
    const styles: FakeStyle[] = [];
    const fakeDocument = {
      head: { append: (element: FakeStyle) => { styles.push(element); } },
      createElement: () => new FakeStyle(styles),
      querySelectorAll: () => styles.slice(),
    };
    Object.defineProperty(globalThis, "document", { configurable: true, value: fakeDocument });
    try {
      const stale = new FakeStyle(styles);
      stale.setAttribute("data-dsh-openui-style", "");
      styles.push(stale);
      let cleanup: (() => void) | undefined;
      installStyles({
        effect: install => { cleanup = install() ?? undefined; },
      }, "body{color:red}");
      expect(styles).toHaveLength(1);
      expect(styles[0]?.textContent).toBe("body{color:red}");
      expect(styles[0]?.attributes.get("data-dsh-openui-style")).toBe("");
      cleanup?.();
      expect(styles).toHaveLength(0);
    } finally {
      if (previous === undefined) delete (globalThis as { document?: unknown }).document;
      else Object.defineProperty(globalThis, "document", { configurable: true, value: previous });
    }
  });
});

class FakeStyle {
  id = "";
  textContent = "";
  readonly attributes = new Map<string, string>();
  constructor(private readonly styles: FakeStyle[]) {}
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  remove(): void {
    const index = this.styles.indexOf(this);
    if (index >= 0) this.styles.splice(index, 1);
  }
}
