import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

// OpenUI's published JS has no budget hook. Patch its pinned browser entries in
// place, while keeping the parser, evaluator, renderer and library implementations.
const require = createRequire(import.meta.url);
const core = packageDir("@openuidev/lang-core", "1.3.0");
const react = packageDir("@openuidev/react-lang", "1.3.0");
const library = packageDir("@openuidev/intelligent-ui-library", "0.0.6");
const budgetPath = "dist/dsh-budget.cjs";
const marker = "// dsh-openui runtime budget";
const updates = new Map();

function packageDir(name, version) {
  const root = dirname(dirname(require.resolve(name)));
  const actual = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
  if (actual !== version) throw new Error(`Review the OpenUI budget patch for ${name}@${actual}`);
  return root;
}

function patch(root, file, changes) {
  const path = join(root, "dist", file);
  let source = readFileSync(path, "utf8");
  if (source.startsWith(marker)) return;
  for (const [before, after] of changes) {
    const start = source.indexOf(before);
    if (start < 0 || source.indexOf(before, start + before.length) >= 0) {
      throw new Error(`OpenUI budget patch needs review in ${file}: ${before}`);
    }
    source = source.slice(0, start) + after + source.slice(start + before.length);
  }
  const specifier = root === core ? "./dsh-budget.cjs" : "@openuidev/lang-core/dsh-budget";
  const load = file.endsWith(".mjs")
    ? `import dshBudget from "${specifier}";`
    : `const dshBudget = require("${specifier}");`;
  updates.set(path, `${marker}\n${load}\n${source}`);
}

function enter(signature, statement) {
  return [signature, `${signature}\n\t${statement}`];
}

function wrap(signature, name, args, body) {
  return [
    signature,
    `function ${name}(${args}) {\n\t${body}\n}\n` + signature.replace(name, name + "Impl"),
  ];
}

const coreChanges = [
  wrap("function buildResult(stmtMap, typedStmts, wasIncomplete, stmtCount, cat, rootName, partialRef) {",
    "buildResult", "stmtMap, typedStmts, wasIncomplete, stmtCount, cat, rootName, partialRef",
    `return dshBudget.run(() => {
\t\tconst result = buildResultImpl(stmtMap, typedStmts, wasIncomplete, stmtCount, cat, rootName, partialRef);
\t\tdshBudget.inspect(result.stateDeclarations);
\t\treturn result;
\t});`),
  enter("const walk = (current) => {", "dshBudget.charge();"),
  enter("function toLiteralAST(value) {", "dshBudget.charge();"),
  enter("function validateSchemaValue(value, schema, component, path, ctx) {", "dshBudget.charge();"),
  enter("function containsDynamicValue(v) {", "dshBudget.charge();"),
  enter("function materializeExprInternal(node, ctx, scopedRefs) {", "dshBudget.charge();"),
  enter("function materializeValue(node, ctx) {", "dshBudget.charge();"),
  enter("function stateDefault(value, declared) {", "dshBudget.charge();"),
  wrap("function evaluate(node, context, schemaCtx) {", "evaluate", "node, context, schemaCtx",
    "return dshBudget.run(() => dshBudget.descend(() => dshBudget.shallow(evaluateImpl(node, context, schemaCtx))));"),
  enter("function resolveField(obj, path) {", "dshBudget.shallow(path);"),
  ["return builtin.fn(evaluateArgs(node, context));",
    "return builtin.fn(dshBudget.inspect(evaluateArgs(node, context)));"],
  ["return obj.map((item) => item?.[node.field] ?? null);",
    "dshBudget.charge(obj.length);\n\t\t\t\treturn obj.map((item) => item?.[node.field] ?? null);"],
  enter("function substituteRef(node, varName, value) {", "dshBudget.charge();"),
  ["const template = args[2];", "const template = args[2];\n\t\tdshBudget.expand(arr.length);"],
  ["const args = checkValue(raw, def.params, name, \"\", context);",
    "const args = checkValue(dshBudget.inspect(raw), def.params, name, \"\", context);"],
  ["result = def.fn(args);", "result = dshBudget.inspect(def.fn(args));"],
  ["} catch (e) {\n\t\tcontext.reportError?.",
    "} catch (e) {\n\t\tif (dshBudget.isError(e)) throw e;\n\t\tcontext.reportError?."],
  enter("function flattenPlans(values) {",
    "dshBudget.collection(values.reduce((count, value) => count + (isActionPlan(value) ? value.steps.length : 1), 0));"),
  enter("function evaluatePropCore(value, context, schemaCtx, reactiveSchema, callbacks) {", "dshBudget.charge();"),
  enter("function evaluateElementInline(el, context, schemaCtx) {", "dshBudget.charge();"),
  enter("function evaluateElementProps(el, evalCtx) {", "dshBudget.charge();"),
  ["} catch (e) {\n\t\t\tevaluated[key] = value;",
    "} catch (e) {\n\t\t\tif (dshBudget.isError(e)) throw e;\n\t\t\tevaluated[key] = value;"],
  wrap("function evaluateRoot(result, evalCtx) {", "evaluateRoot", "result, evalCtx",
    `return dshBudget.run(() => {
\t\tdshBudget.inspect(result.root ?? result.rootExpression);
\t\treturn dshBudget.inspect(evaluateRootImpl(result, evalCtx), true);
\t});`),
];

for (const ext of ["mjs", "cjs"]) {
  const esm = ext === "mjs";
  patch(core, esm ? "validation-Bv8wBmzC.mjs" : "validation-C7P7QCBf.cjs", coreChanges);
  const fieldEvaluate = esm ? "evaluate" : "require_validation.evaluate";
  patch(core, `index.${ext}`, [[
    `const nextValue = ${fieldEvaluate}(expr, {\n\t\t\t\t\t...evaluationContext,\n\t\t\t\t\textraScope\n\t\t\t\t});\n\t\t\t\tstore.set(target, nextValue);`,
    `try {
\t\t\t\t\tconst nextValue = dshBudget.run(() => dshBudget.inspect(${fieldEvaluate}(expr, { ...evaluationContext, extraScope })));
\t\t\t\t\tstore.set(target, nextValue);
\t\t\t\t} catch (e) {
\t\t\t\t\tif (!dshBudget.isError(e)) throw e;
\t\t\t\t}`,
  ]]);

  const actionEvaluate = esm ? "evaluate" : "(0, _openuidev_lang_core.evaluate)";
  patch(react, `index.${ext}`, [
    ["} catch (e) {\n\t\t\tparseExceptionRef.current = {",
      "} catch (e) {\n\t\t\tif (dshBudget.isError(e)) throw e;\n\t\t\tparseExceptionRef.current = {"],
    ["} catch (e) {\n\t\t\tconst msg = e instanceof Error ? e.message : String(e);",
      "} catch (e) {\n\t\t\tif (dshBudget.isError(e)) throw e;\n\t\t\tconst msg = e instanceof Error ? e.message : String(e);"],
    ["if (blocked) return;\n\t\tqueryManager.evaluateStatements",
      "if (blocked || !toolProvider) return;\n\t\tqueryManager.evaluateStatements"],
    ["if (blocked) return;\n\t\tconst nodes =",
      "if (blocked || !toolProvider) return;\n\t\tconst nodes ="],
    ["const actionPlan = action;\n\t\tif (actionPlan?.steps) {",
      "const actionPlan = action;\n\t\tif (actionPlan?.steps) {\n\t\t\tconst actionBudget = dshBudget.create();"],
    ["if (step.refType === \"mutation\") {",
      "if (!toolProvider) break;\n\t\t\t\t\tif (step.refType === \"mutation\") {"],
    [`const value = ${actionEvaluate}(step.valueAST, evaluationContext);\n\t\t\t\t\tstore.set(step.target, value);`,
      `try {
\t\t\t\t\t\tconst value = dshBudget.run(() => dshBudget.inspect(${actionEvaluate}(step.valueAST, evaluationContext)), actionBudget);
\t\t\t\t\t\tstore.set(step.target, value);
\t\t\t\t\t} catch (e) {
\t\t\t\t\t\tif (!dshBudget.isError(e)) throw e;
\t\t\t\t\t\tonError?.([{ source: "runtime", code: "runtime-error", message: e.message }]);
\t\t\t\t\t\treturn;
\t\t\t\t\t}`],
    ["\t\tgetFormPayload,\n\t\tstore,\n\t\tschema.actions",
      "\t\tgetFormPayload,\n\t\tstore,\n\t\tschema.actions,\n\t\ttoolProvider,\n\t\tonError"],
  ]);

  const fnFile = name => `lib/functions/${name}.${ext}`;
  patch(library, fnFile("lists"), [
    ["const count = Math.max(0, Math.ceil((end - start) / step));",
      "const count = Math.max(0, Math.ceil((end - start) / step));\n\t\t\tdshBudget.collection(count);"],
    ["const out = list.flatMap((item)", "dshBudget.collection(list.reduce((count, item) => count + (Array.isArray(item) ? item.length : 1), 0));\n\t\t\tconst out = list.flatMap((item)"],
  ]);
  const read = esm ? "read" : "require_helpers.read";
  patch(library, fnFile("text"), [
    [`list.map((item) => ${read}(item, field)).filter((v) => v != null).map((v) => typeof v === "object" ? JSON.stringify(v) : String(v)).join(sep)`,
      `dshBudget.join(list.map((item) => ${read}(item, field)).filter((v) => v != null).map((v) => typeof v === "object" ? JSON.stringify(v) : String(v)), sep)`],
    ["text.split(find).join(replacement)", "dshBudget.join(text.split(find), replacement)"],
  ]);
  patch(library, fnFile("data"), [
    ["for (const col of cols) out[col] = 0;", "dshBudget.charge(cols.length);\n\t\t\tfor (const col of cols) out[col] = 0;"],
    ["const members = byPeriod.get(s);", "dshBudget.expand(1);\n\t\t\t\tconst members = byPeriod.get(s);"],
    ["return span.reduce((a, b) => a + b, 0) / span.length;",
      "dshBudget.charge(span.length);\n\t\t\t\treturn span.reduce((a, b) => a + b, 0) / span.length;"],
  ]);
  patch(library, fnFile("helpers"), [
    enter("function same(a, b) {", "dshBudget.charge();"),
    enter("function read(item, field) {", "dshBudget.shallow(field);"),
  ]);
}

const manifestPath = join(core, "package.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
manifest.exports["./dsh-budget"] = { types: "./dist/dsh-budget.d.cts", default: `./${budgetPath}` };
updates.set(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
updates.set(join(core, budgetPath), readFileSync(new URL("./openui-budget.cjs", import.meta.url)));
updates.set(join(core, "dist/dsh-budget.d.cts"),
  "declare const budget: { isErrorMessage(message: string): boolean };\nexport = budget;\n");
for (const [path, source] of updates) writeFileSync(path, source);
