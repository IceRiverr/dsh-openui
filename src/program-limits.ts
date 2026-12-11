import { autoClose, split, tokenize } from "@openuidev/lang-core";

export const programLimits = {
  characters: 16_384,
  tokens: 2_048,
  statements: 128,
  tokensPerStatement: 384,
} as const;

export type ProgramLimitIssue = "format" | "characters" | "tokens" | "statements" | "statement-tokens";

/** The first admission limit the source exceeds, or null when it fits. */
export function programLimitIssue(source: string): ProgramLimitIssue | null {
  // DSH has already supplied the Markdown fence body. Skip the Renderer's
  // alternate formats so it always interprets the source checked here.
  if (source.includes("]]>openui:") || /^[\t ]*```/m.test(source)) return "format";
  if (source.length > programLimits.characters) return "characters";
  const tokens = tokenize(autoClose(source).text);
  if (tokens.length > programLimits.tokens) return "tokens";
  const statements = split(tokens);
  if (statements.length > programLimits.statements) return "statements";
  if (statements.some(statement => statement.tokens.length > programLimits.tokensPerStatement)) return "statement-tokens";
  return null;
}

/** Admit raw fence content before handing it to the official Renderer. */
export function programFitsLimits(source: string): boolean {
  return programLimitIssue(source) === null;
}
