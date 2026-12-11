import { useState, useRef, useEffect, useMemo, useSyncExternalStore, type ReactNode, type SyntheticEvent } from "react";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import type { ParseResult } from "@openuidev/react-lang";
import { RendererBoundary, RendererView } from "./RendererView.js";
import { nativeLibrary } from "../library/native.js";
import { proposeFollowUp, type FollowUp, type SubmitFollowUp } from "./action-bridge.js";
import { programFitsLimits } from "../program-limits.js";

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
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setProposal(null); }, [code, streaming]);
  const current = !streaming && proposal?.source === code ? proposal : null;
  const hasRoot = Boolean(parse?.result?.root || parse?.result?.rootExpression);
  const showFallback = !streaming && parse !== null && !hasRoot;
  // React capture handlers also cover controls portaled outside this DOM subtree.
  // Keep the original document-level streaming guard without closing or copying
  // upstream popovers. Native links require a trusted gesture, not a model action.
  const guard = (event: SyntheticEvent) => {
    const target = event.target;
    const link = target instanceof Element && target.closest("a[href]");
    if (streaming || (link && !event.nativeEvent.isTrusted)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  return <div data-dsh-openui-fence="" data-openui-streaming={String(streaming)} aria-busy={streaming}>
    <div inert={streaming} hidden={showFallback} onClickCapture={guard} onAuxClickCapture={guard} onKeyDownCapture={guard} onPointerDownCapture={guard}>
      <ThemeProvider mode={mode}><RendererView source={code} library={nativeLibrary} streaming={streaming}
        onParseResult={result => setParse({ result })}
        onAction={event => {
          if (streaming || !hasRoot || !submitFollowUp || pending.current) return;
          const next = proposeFollowUp(event);
          if (next) { setStatus(""); setProposal({ ...next, source: code }); }
        }}/></ThemeProvider>
    </div>
    {current && !showFallback && <section aria-label="OpenUI follow-up confirmation">
      <p>Send this message to the current conversation?</p>
      <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{current.message}</pre>
      <button type="button" onClick={async event => {
        if (!event.nativeEvent.isTrusted || pending.current || !submitFollowUp || streaming) return;
        pending.current = true;
        setProposal(null);
        setStatus("Submitting follow-up…");
        try {
          const accepted = await submitFollowUp(current.message);
          if (alive.current) setStatus(accepted ? "Follow-up accepted." : "Follow-up blocked: session busy or draft not empty.");
        } catch {
          if (alive.current) setStatus("Follow-up failed. Check the conversation before retrying.");
        } finally { pending.current = false; }
      }}>Send follow-up</button>
      <button type="button" onClick={() => setProposal(null)}>Cancel</button>
    </section>}
    {status && <p role="status">{status}</p>}
    {streaming && !hasRoot && <p role="status">Preparing interface…</p>}
    {showFallback && children}
  </div>;
}
/** DSH streaming describes the whole document, not just an individual fence. */
export function OpenUIFence(props: FenceProps) {
  const accepted = useMemo(() => Boolean(props.code.trim()) && programFitsLimits(props.code), [props.code]);
  if (!accepted) return <>{props.children}</>;
  return <RendererBoundary source={props.code} streaming={props.streaming} fallback={props.children}>
    <ActiveFence {...props}/>
  </RendererBoundary>;
}
