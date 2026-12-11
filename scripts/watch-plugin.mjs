import { watch } from "node:fs";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

// Rebuild the installed package whenever plugin sources change. DSH client
// HMR polls dist/plugin/client.js and swaps the client bundle; host-side
// changes still need a Plugin Manager toggle or a DSH restart.
const roots = ["src", "scripts"].map(path => resolve(path));
let debounce;
let building = false;
let queued = false;

function build() {
  if (building) {
    queued = true;
    return;
  }
  building = true;
  console.log("[watch:plugin] building...");
  const child = spawn(process.execPath, [resolve("scripts/build-plugin.mjs")], { stdio: "inherit" });
  child.on("error", error => {
    building = false;
    console.error("[watch:plugin] could not start build", error);
  });
  child.on("exit", code => {
    building = false;
    if (code !== 0) console.error(`[watch:plugin] build failed with exit code ${code}`);
    if (queued) {
      queued = false;
      build();
    }
  });
}

function schedule() {
  clearTimeout(debounce);
  debounce = setTimeout(build, 250);
}

build();
for (const root of roots) watch(root, { recursive: true }, schedule);
console.log("[watch:plugin] watching src/ and scripts/; press Ctrl+C to stop");
process.on("SIGINT", () => process.exit(0));
