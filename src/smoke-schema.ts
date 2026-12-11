import type { LibraryJSONSchema } from "@openuidev/lang-core";

// A fixture, not the production component library. One static component is
// enough to verify the published parser's public API and positional mapping.
export const smokeSchema: LibraryJSONSchema = {
  $defs: {
    Title: {
      type: "object",
      properties: { text: { type: "string" } },
      required: ["text"],
    },
  },
};

export const smokeProgram = 'root = Title("Hello, OpenUI")\n';
