import { Component, type ReactNode } from "react";
import { Renderer, type Library, type ParseResult } from "@openuidev/react-lang";

class Boundary extends Component<{ children: ReactNode; source: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(prev: Readonly<{ children: ReactNode; source: string }>) {
    if (this.state.failed && prev.source !== this.props.source) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? <pre aria-label="Source fallback">{this.props.source}</pre> : this.props.children;
  }
}

/** Renderer with optional action proposal callback; forward the cumulative program and document streaming status to OpenUI. */
export function RendererView({ source, library, onParseResult, onAction, streaming = false }: {
  source: string; library: Library; streaming?: boolean; onAction?: (event: unknown) => void; onParseResult?: (result: ParseResult | null) => void;
}) {
  if (source.length > 16_384) return <p role="alert">Program exceeds the preview limit.</p>;
  return <Boundary source={source}><Renderer library={library} response={source} isStreaming={streaming}
    toolProvider={null} onAction={event => { if (!streaming) onAction?.(event); }} onParseResult={onParseResult} publishObservability={false} /></Boundary>;
}
