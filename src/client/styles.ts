/**
 * Client CSS delivery that does not depend on the 0.2.3-only client-module
 * metadata channel. DSH 0.2.2 registers a client bundle with `{ id, factory }`
 * and ignores `meta().stylesheets`, so the bundle installs its CSS itself.
 */

/** Marks the one style element owned by this plugin. */
const STYLE_ATTRIBUTE = "data-dsh-openui-style";
const STYLE_ID = "dsh-openui-client-css";

/** The subset of the client context needed for ownership-bound cleanup. */
export interface StyleEffectContext {
  effect?(install: () => (() => void) | void, label?: string): unknown;
}

function install(css: string): (() => void) | undefined {
  if (!css || typeof document === "undefined" || !document.head) return undefined;
  // A reloaded plugin may leave an older element behind; the newest CSS wins.
  document.querySelectorAll(`style[${STYLE_ATTRIBUTE}]`).forEach(element => element.remove());
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.setAttribute(STYLE_ATTRIBUTE, "");
  style.textContent = css;
  document.head.append(style);
  return () => style.remove();
}

/**
 * Install the bundled stylesheet for this plugin instance.
 * @param ctx - client context whose effect owns the style element's lifetime.
 * @param css - bundled CSS text; an empty value is ignored.
 */
export function installStyles(ctx: StyleEffectContext, css: string): void {
  if (!css) return;
  if (typeof ctx.effect === "function") {
    ctx.effect(() => install(css), "dsh-openui client styles");
    return;
  }
  install(css);
}
