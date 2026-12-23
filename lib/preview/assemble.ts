import type { ProjectFiles } from "../types";

function escapeStyle(css: string): string {
  return css.replace(/<\/style/gi, "<\\/style");
}

function escapeScript(js: string): string {
  return js.replace(/<\/script/gi, "<\\/script");
}

function insertBeforeClosing(html: string, closingTag: string, snippet: string): string {
  const idx = html.toLowerCase().lastIndexOf(closingTag.toLowerCase());
  if (idx === -1) return html + snippet;
  return html.slice(0, idx) + snippet + html.slice(idx);
}

/**
 * Assemble the three project files into one self-contained HTML document for
 * sandboxed preview: the stylesheet link and app.js script tag are replaced
 * with inline <style>/<script> blocks; missing references are injected.
 */
export function assemblePreview(files: ProjectFiles): string {
  let html = files["index.html"] ?? "";
  const css = files["styles.css"] ?? "";
  const js = files["app.js"] ?? "";

  const linkRe = /<link\b[^>]*href=["']\.?\/?styles\.css["'][^>]*>/i;
  if (linkRe.test(html)) {
    html = html.replace(linkRe, `<style>${escapeStyle(css)}</style>`);
  } else if (css.trim() && !/<style\b/i.test(html)) {
    html = insertBeforeClosing(html, "</head>", `<style>${escapeStyle(css)}</style>`);
  }

  const scriptRe = /<script\b[^>]*\bsrc=["']\.?\/?app\.js["'][^>]*>\s*<\/script>/i;
  if (scriptRe.test(html)) {
    html = html.replace(scriptRe, `<script>${escapeScript(js)}</script>`);
  } else if (js.trim() && !/<script\b/i.test(html)) {
    html = insertBeforeClosing(html, "</body>", `<script>${escapeScript(js)}</script>`);
  }

  if (!/^\s*<!doctype/i.test(html)) {
    html = `<!DOCTYPE html>\n${html}`;
  }
  return html;
}
