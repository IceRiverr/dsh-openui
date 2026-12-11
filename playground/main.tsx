/// <reference types="vite/client" />
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import type { ParseResult } from "@openuidev/react-lang";
import { minimalLibrary, minimalProgram } from "../src/library/minimal.js";
import { officialLibrary, officialProgram } from "../src/library/official-fixture.js";
import { RendererView } from "../src/client/RendererView.js";
import interactionProgram from "../fixtures/m4-interaction.oui?raw";
import "./style.css";

const streamFrames = [
  'root = Stack([title, body])\ntitle = Title("Streaming title")\n',
  'root = Stack([title, body])\ntitle = Title("Streaming title")\nbody = Text("Streaming body")\n',
];

function App() {
  const [mode, setMode] = useState<"minimal" | "official">("minimal");
  const [source, setSource] = useState(minimalProgram);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [streamStep, setStreamStep] = useState(-1);
  const streaming = mode === "minimal" && streamStep >= 0 && streamStep < 2;
  const actual = mode === "minimal" ? source : officialProgram;
  function replayStep() {
    if (streamStep < 0 || streamStep >= 2) { setSource(streamFrames[0]!); setStreamStep(0); }
    else if (streamStep === 0) { setSource(streamFrames[1]!); setStreamStep(1); }
    else setStreamStep(2);
  }
  return <main>
    <header><small>DSH-OPENUI / M4</small><h1>Renderer Playground</h1><p>Local fixtures · no model or tools</p></header>
    <nav aria-label="Fixture library"><button aria-pressed={mode === "minimal"} onClick={() => { setMode("minimal"); setResult(null); setStreamStep(-1); }}>Minimal</button><button aria-pressed={mode === "official"} onClick={() => { setMode("official"); setResult(null); setStreamStep(-1); }}>Official library</button>{mode === "minimal" && <button onClick={replayStep}>{streamStep === 0 ? "Append chunk" : streamStep === 1 ? "Finish stream" : "Replay stream"}</button>}{mode === "minimal" && <button onClick={() => { setSource(interactionProgram); setStreamStep(-1); }}>Interaction fixture</button>}</nav>
    <div className="panes"><section><label htmlFor="source">OpenUI Lang</label><textarea id="source" spellCheck={false} value={actual} readOnly={mode === "official"} onChange={e => { setSource(e.target.value); setStreamStep(-1); }} /><p className="hint">{mode === "official" ? "Trusted fixed fixture; arbitrary official-library input is not enabled." : "Edit the minimal-library program."}</p></section>
    <section aria-label="Preview"><h3>Preview</h3><div inert={streaming}><RendererView key={mode} library={mode === "minimal" ? minimalLibrary : officialLibrary} source={actual} streaming={streaming} onParseResult={setResult}/></div></section></div>
    <footer aria-live="polite">Diagnostics: {result ? result.meta.errors.length : "—"} errors</footer>
  </main>;
}
createRoot(document.getElementById("root")!).render(<App />);
