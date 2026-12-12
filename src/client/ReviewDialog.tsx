import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { FollowUp, Snapshot } from "./action-bridge.js";

interface Props {
  proposal: FollowUp;
  baseline?: Snapshot;
  onSave(): void;
  onClear(): void;
  onCancel(): void;
  onSend(message: string): void;
}

const button: CSSProperties = {
  background: "transparent", color: "inherit", border: "1px solid #80808066",
  font: "inherit", cursor: "pointer", padding: "7px 13px", borderRadius: 8,
};

export function ReviewDialog({ proposal, baseline, onSave, onClear, onCancel, onSend }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const zh = (document.documentElement.lang || navigator.language).startsWith("zh");
  const t = (cn: string, en: string) => zh ? cn : en;
  const [question, setQuestion] = useState(proposal.question);
  const [compare, setCompare] = useState(false);
  const changed = baseline && proposal.data && baseline.data !== proposal.data;
  const before = baseline?.values;
  const after = proposal.values;
  const keys = before && after ? [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter(k => before[k] !== after[k]) : [];
  const message = question.trim() + (baseline && changed && compare
    ? t("\n\n请比较以下两组数据。\nA · 暂存", "\n\nCompare both sets.\nA · Saved") + baseline.data +
      t("\n\nB · 当前", "\n\nB · Current") : "") + proposal.data;
  const invalid = !question.trim() || message.length > 4096;
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(<dialog ref={dialog} aria-labelledby={title}
    onCancel={onCancel} onClick={e => { if (e.target === e.currentTarget) onCancel(); }}
    style={{ position: "fixed", inset: 0, margin: "auto", padding: 0, background: "Canvas",
      color: "CanvasText", width: "min(540px, 94vw)", maxHeight: "88dvh", overflow: "auto",
      border: "1px solid #80808055", borderRadius: 16, boxShadow: "0 24px 90px #0004",
      font: "14px/1.55 system-ui, sans-serif" }}>
    <section style={{ padding: 20 }}>
      <h2 id={title} style={{ fontSize: 18, margin: "0 0 12px" }}>{t("发送前确认", "Review before sending")}</h2>
      <label>{t("想继续问什么？", "Your question")}
        <textarea value={question} maxLength={2000} rows={2} onChange={e => setQuestion(e.target.value)}
          style={{ display: "block", boxSizing: "border-box", width: "100%", height: "auto", marginBlock: 8,
            resize: "vertical", padding: 10, font: "inherit", color: "inherit", background: "transparent",
            border: "1px solid #80808088", borderRadius: 8 }}/>
      </label>
      {baseline && <div style={{ marginBlock: 12 }}>
        {changed ? <label><input type="checkbox" checked={compare} onChange={e => setCompare(e.target.checked)}/>
          {t("附上暂存参数，让助手比较两组结果", "Include saved values for comparison")}</label>
          : t("参数与暂存时相同", "Values match the saved set")}
        <button type="button" style={{ ...button, border: 0 }} onClick={onClear}>{t("清除暂存", "Clear saved values")}</button>
      </div>}
      {changed && before && after && keys.length > 0 && <div style={{ maxHeight: "23dvh", overflow: "auto" }}>
        <table style={{ width: "100%", tableLayout: "fixed", textAlign: "left", overflowWrap: "anywhere" }}>
          <thead><tr><th>{t("变化项", "Changed")}</th><th>{t("A · 暂存", "A · Saved")}</th><th>{t("B · 当前", "B · Current")}</th></tr></thead>
          <tbody>{keys.map(key => <tr key={key}>
            <td>{key}</td>
            <td>{Object.hasOwn(before, key) ? before[key] : "—"}</td>
            <td style={{ fontWeight: 650 }}>{Object.hasOwn(after, key) ? after[key] : "—"}</td>
          </tr>)}</tbody>
        </table>
      </div>}
      <div style={{ marginTop: 14 }}>{t("将以你的身份发送以下内容", "Exact message sent as you")}</div>
      <pre dir="auto" style={{ marginBlock: 8, padding: 12, borderRadius: 8, background: "#80808016", color: "inherit",
        maxHeight: changed ? "18dvh" : "30dvh", overflow: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", font: "13px/1.55 monospace" }}>{message}</pre>
      {message.length > 4096 && <p role="alert">{t("超过 4096 字符，请缩短问题或取消对比。", "Over 4096 characters. Shorten the question or omit comparison.")}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, position: "sticky", bottom: 0, paddingBlock: 8, background: "Canvas", justifyContent: "end" }}>
        {proposal.data && <button type="button" style={{ ...button, marginRight: "auto" }} onClick={onSave}>
          {baseline ? t("替换暂存", "Replace saved values") : t("暂存参数，不发送", "Save values locally")}</button>}
        <button type="button" style={button} onClick={onCancel}>{t("取消", "Cancel")}</button>
        <button type="button" disabled={invalid} style={{ ...button, color: "white", background: "#155f60", opacity: invalid ? .45 : 1 }}
          onClick={e => { if (e.nativeEvent.isTrusted && !invalid) onSend(message); }}>
          {t("确认发送", "Confirm and send")}</button>
      </div>
    </section>
  </dialog>, document.body);
}
