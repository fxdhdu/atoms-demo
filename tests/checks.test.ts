import { describe, expect, it } from "vitest";
import { checkGeneratedFiles } from "@/lib/preview/checks";
import type { ProjectFiles } from "@/lib/types";

const valid: ProjectFiles = {
  "index.html": `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><link rel="stylesheet" href="styles.css"></head>
<body><h1>OK</h1><script src="app.js"></script></body></html>`,
  "styles.css": "body { color: #111; }",
  "app.js": "document.querySelector('h1').textContent = 'Ready';",
};

describe("checkGeneratedFiles", () => {
  it("accepts a valid three-file app and reports stats", () => {
    const result = checkGeneratedFiles(valid);
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.stats.files["index.html"]!.bytes).toBeGreaterThan(0);
  });

  it("flags external URLs except XML namespaces", () => {
    const withCdn = checkGeneratedFiles({
      ...valid,
      "index.html": valid["index.html"].replace(
        "</head>",
        '<link rel="stylesheet" href="https://cdn.example.com/a.css"></head>',
      ),
    });
    expect(withCdn.ok).toBe(false);
    expect(withCdn.issues.join("\n")).toContain("外部链接");

    const withSvgNs = checkGeneratedFiles({
      ...valid,
      "index.html": valid["index.html"].replace("<h1>OK</h1>", '<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
    });
    expect(withSvgNs.ok).toBe(true);
  });

  it("flags forbidden js APIs and syntax errors", () => {
    expect(checkGeneratedFiles({ ...valid, "app.js": "fetch('/api')" }).ok).toBe(false);
    expect(checkGeneratedFiles({ ...valid, "app.js": "localStorage.setItem('a','b')" }).ok).toBe(false);
    const broken = checkGeneratedFiles({ ...valid, "app.js": "function () {" });
    expect(broken.ok).toBe(false);
    expect(broken.issues.join("\n")).toContain("语法错误");
  });

  it("flags empty files", () => {
    const result = checkGeneratedFiles({ ...valid, "styles.css": "   " });
    expect(result.ok).toBe(false);
    expect(result.issues.join("\n")).toContain("styles.css 为空");
  });
});
