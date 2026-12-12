/// <reference types="vite/client" />
import { OpenUIFence } from "../src/client/fence.js";
import { renderEstimate } from "../src/library/render-estimate.js";
import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import type { ParseResult } from "@openuidev/react-lang";
import { nativeLibrary, nativeProgram } from "../src/library/native.js";
import { officialLibrary, officialProgram } from "../src/library/official-fixture.js";
import { RendererBoundary, RendererView } from "../src/client/RendererView.js";
import { programFitsLimits } from "../src/program-limits.js";
import interactionProgram from "../fixtures/m4-interaction.oui?raw";
import "./style.css";

const streamFrames = [
  'root = Col([title, body])\ntitle = Title("Streaming title")\n',
  'root = Col([title, body])\ntitle = Title("Streaming title")\nbody = Text("Streaming body")\n',
];

function App() {
  const [sent, setSent] = useState("");
  const [mode, setMode] = useState<"native" | "official">("native");
  const [source, setSource] = useState(nativeProgram);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [streamStep, setStreamStep] = useState(-1);
  const streaming = mode === "native" && streamStep >= 0 && streamStep < 2;
  const actual = mode === "native" ? source : officialProgram;
  const accepted = useMemo(() => programFitsLimits(actual), [actual]);
  function replayStep() {
    if (streamStep < 0 || streamStep >= 2) { setSource(streamFrames[0]!); setStreamStep(0); }
    else if (streamStep === 0) { setSource(streamFrames[1]!); setStreamStep(1); }
    else setStreamStep(2);
  }
  if (new URLSearchParams(location.search).has("estimate")) return <main style={{ maxWidth: 620 }}>
    <header><small>DSH OPENUI · 本地体验</small><h1>比较两套渲染参数</h1>
      <p>点击「分析渲染预算」暂存第一组。调整滑块，再次点击分析，勾选对比。此页只预览消息，不连接模型。</p>
    </header>
    <section style={{ background: "white", padding: 22, borderRadius: 16, marginTop: 20 }}>
      <OpenUIFence code={renderEstimate} streaming={false} submitFollowUp={async message => { setSent(message); return true; }}/>
    </section>
    {sent && <pre aria-label="Local message" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{sent}</pre>}
  </main>;
  return <main>
    <header><small>DSH-OPENUI / NATIVE ALIGNMENT</small><h1>Renderer Playground</h1><p>Local fixtures · no model or tools</p></header>
    <nav aria-label="Fixture library"><button aria-pressed={mode === "native"} onClick={() => { setMode("native"); setResult(null); setStreamStep(-1); }}>Native catalog</button><button aria-pressed={mode === "official"} onClick={() => { setMode("official"); setResult(null); setStreamStep(-1); }}>Official library</button>{mode === "native" && <button onClick={replayStep}>{streamStep === 0 ? "Append chunk" : streamStep === 1 ? "Finish stream" : "Replay stream"}</button>}{mode === "native" && <button onClick={() => { setSource(interactionProgram); setStreamStep(-1); }}>Interaction fixture</button>}</nav>
    <div className="panes"><section><label htmlFor="source">OpenUI Lang</label><textarea id="source" spellCheck={false} value={actual} readOnly={mode === "official"} onChange={e => { setSource(e.target.value); setStreamStep(-1); }} /><p className="hint">{mode === "official" ? "Trusted fixed fixture; arbitrary official-library input is not enabled." : "Edit the native catalog program."}</p></section>
    <section aria-label="Preview"><h3>Preview</h3><div inert={streaming}>
      {accepted ? <RendererBoundary source={actual} streaming={streaming}>
        <RendererView key={mode} library={mode === "native" ? nativeLibrary : officialLibrary} source={actual} streaming={streaming} onParseResult={setResult}/>
      </RendererBoundary> :
        <p role="alert">Preview requires raw OpenUI Lang within the program limits.</p>}
    </div></section></div>
    <footer aria-live="polite">Diagnostics: {accepted && result ? result.meta.errors.length : "—"} errors</footer>
  </main>;
}
createRoot(document.getElementById("root")!).render(<App />);
