import type { CSSProperties, ReactNode } from "react";
import type { ProgramLimitIssue } from "../program-limits.js";
import { diagnosticLabel, type DiagnosticSummary } from "./diagnostics.js";

const frame: CSSProperties = {
  margin: "8px 0",
  padding: "8px 10px",
  border: "1px solid rgba(217, 119, 6, 0.35)",
  borderRadius: 8,
  background: "rgba(245, 158, 11, 0.10)",
  color: "inherit",
  fontSize: 12,
  lineHeight: 1.5,
};

const action: CSSProperties = {
  flex: "0 0 auto",
  border: "none",
  background: "transparent",
  color: "inherit",
  cursor: "pointer",
  font: "inherit",
  textDecoration: "underline",
  padding: 0,
};

/** A bounded, dismissible notice for a rendered-but-incomplete interface. */
export function DiagnosticNotice({ summary, onDismiss }: { summary: DiagnosticSummary; onDismiss: () => void }) {
  if (summary.total === 0) return null;
  const unknown = summary.codes.find(entry => entry.code === "unknown-component")?.count ?? 0;
  const components = summary.components.join(", ");
  return <section aria-label="Interface diagnostics" aria-live="polite" style={{ ...frame, display: "flex", gap: 8, alignItems: "flex-start" }}>
    <div style={{ flex: 1 }}>
      <strong>This interface is incomplete.</strong>{" "}
      {unknown > 0
        ? `${unknown} component${unknown === 1 ? "" : "s"} could not be recognized${components ? `: ${components}` : ""}.`
        : `OpenUI reported ${summary.total} issue${summary.total === 1 ? "" : "s"}.`}{" "}
      Some content may be missing.
      <details style={{ marginTop: 4 }}>
        <summary style={{ cursor: "pointer" }}>Details</summary>
        <ul style={{ margin: "4px 0 0 18px", padding: 0 }}>
          {summary.codes.map(({ code, count }) => <li key={code}><code>{code}</code> × {count}: {diagnosticLabel(code)}</li>)}
          {summary.unresolved.length > 0 && <li>Unresolved references: {summary.unresolved.join(", ")}</li>}
        </ul>
      </details>
    </div>
    <button type="button" onClick={onDismiss} aria-label="Dismiss interface diagnostics" style={action}>Dismiss</button>
  </section>;
}

const reasons: Record<ProgramLimitIssue, string> = {
  format: "it uses a reserved source format",
  characters: "it exceeds the character limit",
  tokens: "it exceeds the token limit",
  statements: "it exceeds the statement limit",
  "statement-tokens": "one statement exceeds the token limit",
};

/** A fatal admission notice that keeps the source available behind a disclosure. */
export function LimitNotice({ issue, children }: { issue: ProgramLimitIssue; children?: ReactNode }) {
  return <section aria-label="Interface unavailable" aria-live="polite" style={frame}>
    <strong>This interface was not rendered.</strong> The OpenUI program cannot be rendered because {reasons[issue]}.
    {children !== undefined && children !== null && <>
      {" "}The original source is available below.
      <details style={{ marginTop: 4 }}>
        <summary style={{ cursor: "pointer" }}>Show source</summary>
        <div style={{ marginTop: 6, maxHeight: 200, overflow: "auto" }}>{children}</div>
      </details>
    </>}
  </section>;
}
