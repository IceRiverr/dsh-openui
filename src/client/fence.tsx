import { useState, useRef, useEffect, useMemo, useSyncExternalStore, type ReactNode, type SyntheticEvent } from "react";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import type { ParseResult } from "@openuidev/react-lang";
import { createPortal } from "react-dom";
import { RendererBoundary, RendererView } from "./RendererView.js";
import { nativeLibrary } from "../library/native.js";
import { proposeFollowUp, type FollowUp, type SubmitFollowUp } from "./action-bridge.js";
import { LimitNotice } from "./notices.js";
import { programFitsLimits, programLimitIssue } from "../program-limits.js";

export interface ThemeSource {
  subscribe(listener: () => void): () => void;
  getSnapshot(): "light" | "dark";
}
const defaultTheme: ThemeSource = { subscribe: () => () => {}, getSnapshot: () => "light" };
export interface FenceProps {
  code: string;
  streaming: boolean;
  children?: ReactNode;
  submitFollowUp?: SubmitFollowUp;
  themeSource?: ThemeSource;
}
function ActiveFence({ code, streaming, children, submitFollowUp, themeSource = defaultTheme }: FenceProps) {
  const mode = useSyncExternalStore(themeSource.subscribe, themeSource.getSnapshot, defaultTheme.getSnapshot);
  const [parse, setParse] = useState<{ result: ParseResult | null } | null>(null);
  const [proposal, setProposal] = useState<(FollowUp & { source: string }) | null>(null);
  const [status, setStatus] = useState("");
  const pending = useRef(false);
  const alive = useRef(true);
  const confirmRef = useRef<HTMLButtonElement>(null);
  /** The last captured gesture was a real user input, not a scripted click. */
  const trustedGesture = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setProposal(null); }, [code, streaming]);
  const current = !streaming && proposal?.source === code ? proposal : null;
  useEffect(() => {
    if (!current) return;
    confirmRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProposal(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current]);
  const hasRoot = Boolean(parse?.result?.root || parse?.result?.rootExpression);
  const showFallback = !streaming && parse !== null && !hasRoot;
  // React capture handlers also cover controls portaled outside this DOM subtree.
  // Keep the original document-level streaming guard without closing or copying
  // upstream popovers. Native links require a trusted gesture, not a model action.
  const guard = (event: SyntheticEvent) => {
    // Only an actual click can authorize a one-click send. Keyboard activation
    // still emits a trusted click; pointer/keydown alone must not leave a stale
    // authorization behind for a later scripted action.
    if (event.type === "click" || event.type === "auxclick") {
      trustedGesture.current = event.nativeEvent.isTrusted;
    }
    const target = event.target;
    const link = target instanceof Element && target.closest("a[href]");
    if (streaming || (link && !event.nativeEvent.isTrusted)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const send = async (message: string, quick: boolean) => {
    if (!submitFollowUp || pending.current || streaming) return;
    pending.current = true;
    setProposal(null);
    setStatus(quick ? "Sending quick action…" : "Submitting follow-up…");
    try {
      const accepted = await submitFollowUp(message);
      if (alive.current) setStatus(accepted
        ? (quick ? "Quick action accepted." : "Follow-up accepted.")
        : "Follow-up blocked: session busy or draft not empty.");
    } catch {
      if (alive.current) setStatus("Follow-up failed. Check the conversation before retrying.");
    } finally { pending.current = false; }
  };
  return <div data-dsh-openui-fence="" data-openui-streaming={String(streaming)} aria-busy={streaming}>
    <div inert={streaming} hidden={showFallback} onClickCapture={guard} onAuxClickCapture={guard} onKeyDownCapture={guard} onPointerDownCapture={guard}>
      <ThemeProvider mode={mode}><RendererView source={code} library={nativeLibrary} streaming={streaming}
        onParseResult={result => setParse({ result })}
        onAction={event => {
          if (streaming || !hasRoot || !submitFollowUp || pending.current) return;
          const gestureTrusted = trustedGesture.current;
          trustedGesture.current = false;
          const next = proposeFollowUp(event);
          if (!next) return;
          if (next.trusted && gestureTrusted) { void send(next.message, true); return; }
          setStatus("");
          setProposal({ ...next, source: code });
        }}/></ThemeProvider>
    </div>
    {current && !showFallback && typeof document !== "undefined" && createPortal(<div role="presentation"
      onClick={() => setProposal(null)}
      style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, background: "rgba(15, 23, 42, 0.45)" }}>
      <section role="dialog" aria-modal="true" aria-labelledby="dsh-openui-confirm-title"
        onClick={event => event.stopPropagation()}
        style={{ width: "100%", maxWidth: 560, maxHeight: "75vh", overflow: "auto", padding: 16, borderRadius: 12, background: "Canvas", color: "CanvasText", border: "1px solid rgba(128, 128, 128, 0.45)", boxShadow: "0 16px 48px rgba(0, 0, 0, 0.3)" }}>
        <h2 id="dsh-openui-confirm-title" style={{ margin: 0, fontSize: 16 }}>Review before sending</h2>
        <p style={{ margin: "4px 0 12px", fontSize: 13, opacity: 0.75 }}>Nothing has been sent yet. This message will be added as your user message.</p>
        <pre style={{ margin: 0, padding: 8, borderRadius: 8, background: "rgba(127, 127, 127, 0.1)", fontSize: 12, lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{current.preview}</pre>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
          <button type="button" onClick={() => setProposal(null)}>Cancel</button>
          <button ref={confirmRef} type="button" style={{ fontWeight: 600 }} onClick={event => {
            if (!event.nativeEvent.isTrusted || pending.current || !submitFollowUp || streaming) return;
            void send(current.message, false);
          }}>Confirm and send</button>
        </div>
      </section>
    </div>, document.body)}
    {status && <p role="status">{status}</p>}
    {streaming && !hasRoot && <p role="status">Preparing interface…</p>}
    {showFallback && children}
  </div>;
}
/** DSH streaming describes the whole document, not just an individual fence. */
export function OpenUIFence(props: FenceProps) {
  const accepted = useMemo(() => Boolean(props.code.trim()) && programFitsLimits(props.code), [props.code]);
  if (!accepted) {
    if (!props.code.trim() || props.streaming) return <>{props.children}</>;
    return <LimitNotice issue={programLimitIssue(props.code) ?? "format"}>{props.children}</LimitNotice>;
  }
  return <RendererBoundary source={props.code} streaming={props.streaming} fallback={props.children}>
    <ActiveFence {...props}/>
  </RendererBoundary>;
}
