import { describe, expect, it } from "vitest";
import { applyEdits, changedPaths } from "@/lib/agent/patch";
import { alexPatchSchema } from "@/lib/agent/schemas";
import type { ProjectFiles } from "@/lib/types";

const base: ProjectFiles = {
  "index.html": '<html><body><h1>Hello</h1><a class="cta" href="#cta">Go</a></body></html>',
  "styles.css": "body { color: #111; }\n.cta { background: #2563eb; }\n",
  "app.js": "document.querySelector('.cta').addEventListener('click', () => {});\n",
};

describe("applyEdits", () => {
  it("applies a unique replacement and reports changed files", () => {
    const result = applyEdits(base, [
      { path: "styles.css", search: "#2563eb", replace: "#16a34a" },
    ]);
    expect(result.ok).toBe(true);
    expect(result.applied).toBe(1);
    expect(result.files["styles.css"]).toContain("#16a34a");
    expect(result.files["index.html"]).toBe(base["index.html"]);
    expect(changedPaths(base, result.files)).toEqual(["styles.css"]);
  });

  it("applies multiple edits in order (later edits see earlier changes)", () => {
    const result = applyEdits(base, [
      { path: "styles.css", search: "#2563eb", replace: "#16a34a" },
      { path: "styles.css", search: "background: #16a34a;", replace: "background: #16a34a; color: #fff;" },
    ]);
    expect(result.ok).toBe(true);
    expect(result.applied).toBe(2);
    expect(result.files["styles.css"]).toContain("background: #16a34a; color: #fff;");
  });

  it("allows deleting text with an empty replacement", () => {
    const result = applyEdits(base, [
      { path: "index.html", search: '<a class="cta" href="#cta">Go</a>', replace: "" },
    ]);
    expect(result.ok).toBe(true);
    expect(result.files["index.html"]).not.toContain("cta");
  });

  it("rejects a search that is missing or ambiguous", () => {
    const missing = applyEdits(base, [{ path: "styles.css", search: "not-there", replace: "x" }]);
    expect(missing.ok).toBe(false);
    expect(missing.issues.join("\n")).toContain("找不到 search 文本");

    const ambiguous = applyEdits(
      { ...base, "styles.css": ".a { color: red; }\n.b { color: red; }\n" },
      [{ path: "styles.css", search: "color: red;", replace: "color: blue;" }],
    );
    expect(ambiguous.ok).toBe(false);
    expect(ambiguous.issues.join("\n")).toContain("匹配到多处");
  });

  it("rejects no-op edits and invalid paths", () => {
    const noop = applyEdits(base, [{ path: "styles.css", search: "#111", replace: "#111" }]);
    expect(noop.ok).toBe(false);
    const badPath = applyEdits(base, [{ path: "index.js", search: "x", replace: "y" }]);
    expect(badPath.ok).toBe(false);
    expect(badPath.issues.join("\n")).toContain("不支持的文件路径");
  });

  it("returns the original files untouched when an edit fails", () => {
    const result = applyEdits(base, [
      { path: "styles.css", search: "#2563eb", replace: "#16a34a" },
      { path: "styles.css", search: "missing", replace: "x" },
    ]);
    expect(result.ok).toBe(false);
    expect(result.files).toEqual(base);
  });
});

describe("alexPatchSchema", () => {
  it("accepts a valid edits payload and rejects unknown paths", () => {
    const ok = alexPatchSchema.safeParse({
      versionName: "绿色主题焕新",
      summary: "把主色改成绿色",
      edits: [{ path: "styles.css", search: "#2563eb", replace: "#16a34a" }],
    });
    expect(ok.success).toBe(true);

    const bad = alexPatchSchema.safeParse({
      versionName: "x",
      summary: "x",
      edits: [{ path: "package.json", search: "a", replace: "b" }],
    });
    expect(bad.success).toBe(false);
  });
});
