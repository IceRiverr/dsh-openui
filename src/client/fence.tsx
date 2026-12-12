import { useState, useRef, useEffect, useMemo, useSyncExternalStore, type ReactNode, type SyntheticEvent } from "react";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import type { ParseResult } from "@openuidev/react-lang";
import { ReviewDialog } from "./ReviewDialog.js";
import { RendererBoundary, RendererView } from "./RendererView.js";
import { nativeLibrary } from "../library/native.js";
import { proposeFollowUp, type FollowUp, type Snapshot, type SubmitFollowUp } from "./action-bridge.js";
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
  const zh = typeof document !== "undefined" && (document.documentElement.lang || navigator.language).startsWith("zh");
  const pending = useRef(false);
  const alive = useRef(true);
  const [saved, setSaved] = useState<Snapshot & { source: string; question: string }>();
  /** The last captured gesture was a real user input, not a scripted click. */
  const trustedGesture = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { setProposal(null); setSaved(undefined); setStatus(""); }, [code, streaming]);
  const current = !streaming && proposal?.source === code ? proposal : null;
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
    setStatus(zh ? "正在发送…" : quick ? "Sending quick action…" : "Submitting follow-up…");
    setProposal(null);
    try {
      const accepted = await submitFollowUp(message);
      if (alive.current) setStatus(accepted
        ? (zh ? "已发送" : quick ? "Quick action accepted." : "Follow-up accepted.")
        : zh ? "会话忙或输入框有草稿，未发送。" : "Follow-up blocked: session busy or draft not empty.");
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
          if (!next) { setStatus(zh ? "无法发送，请减少所选内容并检查参数。" : "Cannot send this selection. Check its size and values."); return; }
          if (next.trusted && gestureTrusted) { void send(next.message, true); return; }
          setStatus("");
          setProposal({ ...next, source: code });
        }}/></ThemeProvider>
    </div>
    {current && !showFallback && <ReviewDialog proposal={current}
      baseline={saved?.source === code && saved.question === current.question ? saved : undefined}
      onSave={() => { setSaved({ source: code, question: current.question, data: current.data, values: current.values }); setProposal(null); }}
      onClear={() => setSaved(undefined)} onCancel={() => setProposal(null)}
      onSend={message => void send(message, false)}/>}
    {saved?.source === code && <div style={{ fontSize: 13, marginBlock: 8 }}>
      {zh ? "已暂存。调整参数后，再点同一个分析按钮即可对比。" : "Values saved. Adjust the controls and use the same button to compare."}
      <button type="button" onClick={() => setSaved(undefined)}>{zh ? "清除暂存" : "Clear saved values"}</button>
    </div>}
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
