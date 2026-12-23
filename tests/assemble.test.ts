import { describe, expect, it } from "vitest";
import { assemblePreview } from "@/lib/preview/assemble";
import type { ProjectFiles } from "@/lib/types";

function files(overrides: Partial<ProjectFiles> = {}): ProjectFiles {
  return {
    "index.html": `<!DOCTYPE html><html><head><link rel="stylesheet" href="styles.css"></head><body><h1>Hi</h1><script src="app.js"></script></body></html>`,
    "styles.css": "body { color: red; }",
    "app.js": "console.log('hello');",
    ...overrides,
  };
}

describe("assemblePreview", () => {
  it("inlines the stylesheet link and app script", () => {
    const html = assemblePreview(files());
    expect(html).toContain("<style>body { color: red; }</style>");
    expect(html).toContain("<script>console.log('hello');</script>");
    expect(html).not.toContain("styles.css");
    expect(html).not.toContain("app.js");
  });

  it("injects style and script when the tags are missing", () => {
    const html = assemblePreview(
      files({ "index.html": "<html><head></head><body><h1>Hi</h1></body></html>" }),
    );
    expect(html).toContain("<style>body { color: red; }</style>");
    expect(html).toContain("<script>console.log('hello');</script>");
    expect(html.toLowerCase()).toContain("<!doctype html>");
  });

  it("escapes closing tags inside inlined css and js", () => {
    const html = assemblePreview(
      files({
        "app.js": 'const s = "x</script>y";',
        "styles.css": '.a::after { content: "</style>"; }',
      }),
    );
    expect(html).toContain('const s = "x<\\/script>y"');
    expect(html).toContain('content: "<\\/style>"');
  });

  it("handles attributes in any order on the tags", () => {
    const html = assemblePreview(
      files({
        "index.html":
          '<html><head><link href="./styles.css" rel="stylesheet"></head><body><script defer src="app.js"></script></body></html>',
      }),
    );
    expect(html).toContain("<style>body { color: red; }</style>");
    expect(html).toContain("<script>console.log('hello');</script>");
  });
});
