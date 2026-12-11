import { createParser } from "@openuidev/lang-core";
import { smokeProgram, smokeSchema } from "./smoke-schema.js";

const result = createParser(smokeSchema, "Title").parse(smokeProgram);
if (
  result.root?.typeName !== "Title" ||
  result.root.props.text !== "Hello, OpenUI" ||
  result.meta.errors.length !== 0
) {
  throw new Error("OpenUI parser smoke test failed");
}
console.log("M0 smoke: OpenUI public parser loaded and mapped the Title component.");
