import { Component, useMemo, useState, type ReactNode } from "react";
import { Renderer, type Library, type ParseResult } from "@openuidev/react-lang";
import budget from "@openuidev/lang-core/dsh-budget";
import { DiagnosticNotice } from "./notices.js";
import { summarizeParseResult } from "./diagnostics.js";

type BoundaryProps = {
  children: ReactNode;
  source: string;
  streaming: boolean;
  fallback?: ReactNode;
};

export class RendererBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(prev: Readonly<BoundaryProps>) {
    if (this.state.failed && (prev.source !== this.props.source || prev.streaming !== this.props.streaming)) {
      this.setState({ failed: false });
    }
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback ?? <pre aria-label="Source fallback">{this.props.source}</pre>;
  }
}

/** Renderer with optional action proposal callback; forward the cumulative program and document streaming status to OpenUI. */
export function RendererView({ source, library, onParseResult, onAction, streaming = false }: {
  source: string; library: Library; streaming?: boolean; onAction?: (event: unknown) => void; onParseResult?: (result: ParseResult | null) => void;
}) {
  const [rejectedAction, setRejectedAction] = useState<string>();
  const [parsed, setParsed] = useState<{ source: string; result: ParseResult | null }>();
  const [dismissedSource, setDismissedSource] = useState<string>();
  const summary = useMemo(
    () => summarizeParseResult(parsed?.source === source ? parsed.result : null),
    [parsed, source],
  );
  return <>
    {!streaming && summary.total > 0 && dismissedSource !== source &&
      <DiagnosticNotice summary={summary} onDismiss={() => setDismissedSource(source)}/>}
    <Renderer library={library} response={source} isStreaming={streaming}
      toolProvider={null} onParseResult={result => { setParsed({ source, result }); onParseResult?.(result); }} publishObservability={false}
      onAction={event => { if (!streaming) onAction?.(event); }}
      onError={errors => {
        if (errors.some(error => error.source === "runtime" && budget.isErrorMessage(error.message))) {
          setRejectedAction(source);
        }
      }}/>
    {!streaming && rejectedAction === source &&
      <p role="status">An interface action exceeded the OpenUI evaluation budget.</p>}
  </>;
}
