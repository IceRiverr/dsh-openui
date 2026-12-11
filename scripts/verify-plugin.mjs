import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const directory = resolve("dist/plugin");
const read = file => readFileSync(resolve(directory, file), "utf8");
const client = read("client.js");
const host = read("index.js");
const manifest = JSON.parse(read("package.json"));
const checks = [
  ["client CSS is embedded", client.includes("/* dsh-openui:client-css */")],
  ["client installs its CSS", client.includes("data-dsh-openui-style")],
  ["client CSS constant is present", client.includes("__DSH_OPENUI_CSS__")],
  ["client does not rely on 0.2.3 meta stylesheets", !client.includes("meta(){return {stylesheets")],
  ["bundle patch is declared", manifest.dsh?.bundle?.patch === "./cordis.patch.yml"],
  ["client platform is web", manifest.dsh?.client?.platform === "web"],
  ["host prompt is embedded", host.includes("DSH OpenUI local UI (experimental)")],
  ["host prompt advertises quick actions", host.includes("## Host quick actions")],
  ["host prompt advertises context schema", host.includes("context: { head")],
  ["client contains the trusted catalog", client.includes("Intelligent UI Demo 1")],
  ["client contains the parameterized action", client.includes("Explain this attention pattern")],
];
for (const [label, ok] of checks) {
  if (!ok) throw new Error(`verify-plugin: ${label}`);
}
console.log(`Verified plugin package at ${directory}`);
