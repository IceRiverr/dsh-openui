import { build } from "esbuild";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { resolve } from "node:path";

const out = resolve("dist/plugin");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const manifest = {
  name: "dsh-openui", version: "0.0.0", private: true, type: "module", license: "MIT",
  main: "./index.js", exports: { ".": "./index.js", "./client": "./client.js", "./package.json": "./package.json" },
  dsh: { bundle: { patch: "./cordis.patch.yml" }, client: { platform: "web" } },
};
await build({ entryPoints: ["src/host/index.ts"], bundle: true, platform: "node", format: "esm", outfile: resolve(out, "index.js"), target: "node24" });
const result = await build({
  entryPoints: ["src/client/index.ts"], bundle: true, platform: "browser", format: "cjs",
  write: false, target: "es2022", jsx: "automatic", outdir: out, entryNames: "client",
  loader: { ".woff": "dataurl", ".woff2": "dataurl", ".ttf": "dataurl", ".eot": "dataurl", ".svg": "dataurl", ".png": "dataurl" },
  external: ["react", "react/*", "react-dom", "react-dom/*"],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  minify: true, legalComments: "inline",
});
const javascript = result.outputFiles.find(file => file.path.endsWith("/client.js") || file.path.endsWith("\\client.js"));
if (!javascript) throw new Error("Missing client JavaScript output");
const css = result.outputFiles.filter(file => file.path.endsWith(".css")).map(file => file.text).join("\n");
if (result.outputFiles.some(file => file !== javascript && !file.path.endsWith(".css"))) throw new Error("Unexpected client build output");
const body = javascript.text;
const meta = css ? `meta(){return {stylesheets:{"client.css":{text:()=>${JSON.stringify(css)}}}}},` : "";
await writeFile(resolve(out, "client.js"), `window.__ModuleLoader__.load({id:"dsh-openui",${meta}factory(require){var module={exports:{}};var exports=module.exports;\n${body}\nreturn module.exports;}});\n`);
await writeFile(resolve(out, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
await writeFile(resolve(out, "cordis.patch.yml"), "- insert:\n    - id: dsh-openui\n      name: dsh-openui\n");
console.log("Built local DSH package at", out);
