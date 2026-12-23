import vm from "node:vm";
import { FILE_PATHS, type ProjectFiles } from "../types";
import { byteLength } from "../util";

export interface CheckResult {
  ok: boolean;
  issues: string[];
  stats: {
    totalBytes: number;
    files: Record<string, { bytes: number; lines: number }>;
  };
}

const MAX_FILE_BYTES = 64 * 1024;
const MAX_TOTAL_BYTES = 200 * 1024;

const ALLOWED_URL = /^https?:\/\/(www\.)?w3\.org\//i;

const FORBIDDEN_JS: { re: RegExp; label: string }[] = [
  { re: /\bfetch\s*\(/, label: "fetch()" },
  { re: /\bXMLHttpRequest\b/, label: "XMLHttpRequest" },
  { re: /\bWebSocket\b/, label: "WebSocket" },
  { re: /\bEventSource\b/, label: "EventSource" },
  { re: /\blocalStorage\b/, label: "localStorage" },
  { re: /\bsessionStorage\b/, label: "sessionStorage" },
  { re: /\bindexedDB\b/, label: "indexedDB" },
  { re: /\bdocument\.cookie\b/, label: "document.cookie" },
  { re: /\bwindow\.open\s*\(/, label: "window.open()" },
  { re: /\blocation\.(?:href|assign|replace)\b/, label: "location 跳转" },
  { re: /\bimport\s*\(/, label: "动态 import()" },
  { re: /\bimport\s+[^;]*\bfrom\b/, label: "ES module import" },
];

/**
 * Static validation of generated files before they are committed.
 * Never executes generated code: syntax is only compiled with vm.Script.
 */
export function checkGeneratedFiles(files: ProjectFiles): CheckResult {
  const issues: string[] = [];
  const stats: CheckResult["stats"] = { totalBytes: 0, files: {} };

  for (const path of FILE_PATHS) {
    const content = files[path] ?? "";
    const bytes = byteLength(content);
    stats.totalBytes += bytes;
    stats.files[path] = { bytes, lines: content ? content.split("\n").length : 0 };
    if (!content.trim()) issues.push(`${path} 为空`);
    else if (bytes > MAX_FILE_BYTES) issues.push(`${path} 超过 64KB 上限（当前 ${Math.round(bytes / 1024)}KB）`);
  }
  if (stats.totalBytes > MAX_TOTAL_BYTES) issues.push("生成文件总大小超过 200KB 上限");

  const html = files["index.html"] ?? "";
  const css = files["styles.css"] ?? "";
  const js = files["app.js"] ?? "";

  if (html.trim()) {
    if (!/<html[\s>]/i.test(html) && !/<!doctype/i.test(html)) {
      issues.push("index.html 缺少 <html> 或 <!DOCTYPE> 结构");
    }
    if (!/<body[\s>]/i.test(html)) issues.push("index.html 缺少 <body>");
    if (css.trim() && !html.includes("styles.css") && !/<style[\s>]/i.test(html)) {
      issues.push("index.html 未引用 styles.css，且没有内联样式");
    }
    if (js.trim() && !html.includes("app.js") && !/<script[\s>]/i.test(html)) {
      issues.push("index.html 未引用 app.js，且没有内联脚本");
    }
  }

  for (const [file, content] of Object.entries({ "index.html": html, "styles.css": css, "app.js": js })) {
    const urls = content.match(/https?:\/\/[^\s"')<>]+/gi) ?? [];
    for (const url of urls) {
      if (!ALLOWED_URL.test(url)) {
        issues.push(`${file} 包含不允许的外部链接：${url.slice(0, 80)}`);
        break;
      }
    }
  }

  if (/@import\s+(?:url\()?["']?/i.test(css)) issues.push("styles.css 禁止使用 @import");

  if (js.trim()) {
    for (const rule of FORBIDDEN_JS) {
      if (rule.re.test(js)) issues.push(`app.js 禁止使用 ${rule.label}`);
    }
    try {
      new vm.Script(js, { filename: "app.js" });
    } catch (err) {
      issues.push(`app.js 语法错误：${(err as Error).message}`);
    }
  }

  const inlineScripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((m) => m[1] ?? "")
    .filter((s) => s.trim());
  inlineScripts.forEach((code, index) => {
    try {
      new vm.Script(code, { filename: `index.html#script${index + 1}` });
    } catch (err) {
      issues.push(`index.html 内联脚本 #${index + 1} 语法错误：${(err as Error).message}`);
    }
  });

  return { ok: issues.length === 0, issues: [...new Set(issues)], stats };
}
