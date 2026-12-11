import type { ParseResult } from "@openuidev/react-lang";

export type DiagnosticSummary = {
  total: number;
  codes: { code: string; count: number }[];
  components: string[];
  unresolved: string[];
};

const EMPTY: DiagnosticSummary = { total: 0, codes: [], components: [], unresolved: [] };

/** Bounded, presentation-only view of parser errors. Never includes raw program text. */
export function summarizeParseResult(result: ParseResult | null): DiagnosticSummary {
  if (!result) return EMPTY;
  const codes = new Map<string, number>();
  const components = new Set<string>();
  for (const error of result.meta.errors) {
    const code = typeof error.code === "string" ? error.code : "error";
    codes.set(code, (codes.get(code) ?? 0) + 1);
    const match = /Unknown component "([^"]+)"/.exec(error.message ?? "");
    if (match?.[1]) components.add(match[1].slice(0, 60));
  }
  return {
    total: result.meta.errors.length,
    codes: [...codes].map(([code, count]) => ({ code, count })),
    components: [...components].slice(0, 8),
    unresolved: result.meta.unresolved.filter(name => typeof name === "string").map(name => name.slice(0, 60)).slice(0, 8),
  };
}

const labels: Record<string, string> = {
  "unknown-component": "A component name is not registered in this catalog.",
  "type-mismatch": "A prop value has the wrong type.",
  "missing-required": "A required prop is missing.",
  "null-required": "A required prop is null.",
  "excess-args": "Extra arguments were dropped.",
  "inline-reserved": "A reserved inline form was used.",
  "unknown-function": "A function name is not registered in this catalog.",
  "no-root": "No usable root component was found.",
  "parse-failed": "The source could not be parsed.",
  "runtime-error": "An expression failed at runtime.",
};

export function diagnosticLabel(code: string): string {
  return labels[code] ?? "The parser reported an issue.";
}
