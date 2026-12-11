import { useState, type ReactNode } from "react";
import type { ParseResult } from "@openuidev/react-lang";
import { RendererView } from "./RendererView.js";
import { minimalLibrary } from "../library/minimal.js";

export interface FenceProps {
  code: string;
  streaming: boolean;
  children?: ReactNode;
}

/** Preserve the renderer instance for the lifetime of this host fence seat. */
function ActiveFence({ code, streaming, children }: FenceProps) {
  const [parse, setParse] = useState<{ result: ParseResult | null } | null>(null);
  const hasRoot = Boolean(parse?.result?.root || parse?.result?.rootExpression);
  const showFallback = !streaming && parse !== null && !hasRoot;
  return <div data-dsh-openui-fence="" data-openui-streaming={String(streaming)} aria-busy={streaming}>
    <div inert={streaming} hidden={showFallback}>
      <RendererView source={code} library={minimalLibrary} streaming={streaming}
        onParseResult={result => setParse({ result })}/>
    </div>
    {streaming && !hasRoot && <p role="status">Preparing interface…</p>}
    {showFallback && children}
  </div>;
}

/** DSH streaming describes the whole document, not just an individual fence. */
export function OpenUIFence(props: FenceProps) {
  if (!props.code.trim() || props.code.length > 16_384) return <>{props.children}</>;
  return <ActiveFence {...props}/>;
}
