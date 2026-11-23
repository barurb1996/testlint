const ENGINE_PREFIX = /^(?:text|role|id|data-testid|testid|internal:)/i;

/** Returns why a selector is brittle, or undefined if it looks fine. */
export function analyzeSelector(raw: string, forceXpath = false): string | undefined {
  const sel = raw.trim();
  if (ENGINE_PREFIX.test(sel)) return undefined;
  const xpath = forceXpath || /^(?:xpath=|\.?\/|\(\/)/.test(sel);
  if (xpath) {
    const path = sel.replace(/^xpath=/, "");
    if (/\[\s*(?:\d+|last\(\)[^\]]*)\s*\]|position\(\)/.test(path)) return "XPath depends on element position";
    if (/^\/[^/]/.test(path)) return "absolute XPath breaks on any layout change";
    if (path.split("/").filter(Boolean).length >= 5) return "very long XPath chain";
    return undefined;
  }
  if (/:(?:nth-child|nth-of-type|nth-last-child|first-child|last-child)\b/.test(sel)) return "CSS depends on element position";
  if (sel.split(">").length - 1 >= 3) return "deep CSS child chain";
  if (/\.(?:css|jss|sc|emotion)-[A-Za-z0-9_-]{4,}/.test(sel)) return "auto-generated CSS class name";
  return undefined;
}
