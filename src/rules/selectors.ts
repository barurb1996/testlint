const ENGINE_PREFIX = /^(?:text|role|id|data-testid|testid|internal:)/i;

/** Returns why a selector is brittle, or undefined if it looks fine. */
export function analyzeSelector(raw: string, forceXpath = false): string | undefined {
  const sel = raw.trim();
  if (ENGINE_PREFIX.test(sel)) return undefined;
  const xpath = forceXpath || /^(?:xpath=|\.?\/|\(\/)/.test(sel);
  if (xpath) {
    const path = sel.replace(/^xpath=/, "");
    // `ancestor::li[1]` / `following-sibling::dd[1]` mean "nearest", not a layout position.
    if (!path.includes("::") && /\[\s*(?:\d+|last\(\)[^\]]*)\s*\]|position\(\)/.test(path)) {
      return "XPath depends on element position";
    }
    // `/html` or `/html/head` address the document root, which is stable; deeper absolute paths are not.
    if (/^\/[^/]/.test(path) && path.split("/").filter(Boolean).length >= 3) return "absolute XPath breaks on any layout change";
    if (path.split("/").filter(Boolean).length >= 5) return "very long XPath chain";
    return undefined;
  }
  if (/:(?:nth-child|nth-of-type|nth-last-child)\(/.test(sel)) return "CSS depends on element position";
  if (sel.split(">").length - 1 >= 3) return "deep CSS child chain";
  if (/\.(?:css|jss|sc|emotion)-[A-Za-z0-9_-]{4,}/.test(sel)) return "auto-generated CSS class name";
  return undefined;
}
