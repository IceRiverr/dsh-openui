import { autoClose, split, tokenize } from "@openuidev/lang-core";

export const programLimits = {
  characters: 16_384,
  tokens: 2_048,
  statements: 128,
  tokensPerStatement: 384,
} as const;

/** Admit raw fence content before handing it to the official Renderer. */
export function programFitsLimits(source: string): boolean {
  if (source.length > programLimits.characters) return false;

  // DSH has already supplied the Markdown fence body. Skip the Renderer's
  // alternate formats so it always interprets the source checked here.
  if (source.includes("]]>openui:") || /^[\t ]*```/m.test(source)) return false;

  const tokens = tokenize(autoClose(source).text);
  if (tokens.length > programLimits.tokens) return false;

  const statements = split(tokens);
  return statements.length <= programLimits.statements &&
    statements.every(statement => statement.tokens.length <= programLimits.tokensPerStatement);
}
