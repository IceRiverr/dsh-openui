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

/** Local-only renderer. Never provide an external tool provider or host action handler in M1. */
export function RendererView({ source, library, onParseResult }: {
  source: string; library: Library; onParseResult?: (result: ParseResult | null) => void;
}) {
  if (source.length > 16_384) return <p role="alert">Program exceeds the preview limit.</p>;
  return <Boundary source={source}><Renderer library={library} response={source} isStreaming={false}
    toolProvider={null} onAction={() => undefined} onParseResult={onParseResult} publishObservability={false} /></Boundary>;
}
