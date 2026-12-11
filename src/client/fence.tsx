import type { ReactNode } from "react";
import { RendererView } from "./RendererView.js";
import { minimalLibrary } from "../library/minimal.js";

export interface FenceProps {
  code: string;
  streaming: boolean;
  children?: ReactNode;
}

/** M2 handles settled fences. M3 enables incremental rendering in the same seat. */
export function OpenUIFence({ code, streaming, children }: FenceProps) {
  if (streaming || !code.trim() || code.length > 16_384) return <>{children}</>;
  return <div data-dsh-openui-fence=""><RendererView source={code} library={minimalLibrary}/></div>;
}
