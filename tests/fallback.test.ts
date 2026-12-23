import { describe, expect, it } from "vitest";
import {
  buildFallbackResult,
  detectAccent,
  detectTemplate,
  extractTitle,
  isFallbackProject,
  planFallbackTurn,
} from "@/lib/agent/fallback/engine";
import { checkGeneratedFiles } from "@/lib/preview/checks";

describe("fallback engine planning", () => {
  it("detects templates from prompts", () => {
    expect(detectTemplate("做一个待办事项应用，支持添加和删除")).toBe("todo");
    expect(detectTemplate("为我创建一个用于推广医疗设备的落地页")).toBe("landing");
    expect(detectTemplate("帮我把颜色改成蓝色")).toBeNull();
  });

  it("first turn produces a landing config with a derived title", () => {
    const plan = planFallbackTurn({
      prompt: "为我创建一个用于推广医疗设备的落地页",
      existingFiles: null,
    });
    expect(plan.isFirst).toBe(true);
    expect(plan.config.template).toBe("landing");
    expect(plan.config.title).toBe("推广医疗设备");
    expect(plan.versionName).toBe("主视觉上线");
  });

  it("follow-up edits accent, faq and title from the existing template", () => {
    const first = planFallbackTurn({
      prompt: "为我创建一个用于推广医疗设备的落地页",
      existingFiles: null,
    });
    const files = buildFallbackResult(first).files;
    expect(isFallbackProject(files)).toBe(true);

    const second = planFallbackTurn({
      prompt: "把主题改成绿色，并增加一个常见问题区域",
      existingFiles: files,
    });
    expect(second.isFirst).toBe(false);
    expect(second.config.accent).toBe("#16a34a");
    expect(second.config.faq).toBe(true);
    expect(second.versionName).toBe("绿色主题焕新");

    const third = planFallbackTurn({
      prompt: "去掉常见问题，把标题改为「康心医疗」，切换为深色主题",
      existingFiles: buildFallbackResult(second).files,
    });
    expect(third.config.faq).toBe(false);
    expect(third.config.title).toBe("康心医疗");
    expect(third.config.dark).toBe(true);
    expect(third.changes.join(" ")).toContain("深色");
  });

  it("detects accents and titles", () => {
    expect(detectAccent("主题变成橙色")).toEqual({ hex: "#ea580c", name: "橙色" });
    expect(detectAccent("使用 #112233 作为主色")).toEqual({ hex: "#112233", name: "自定义配色" });
    expect(extractTitle("把标题改为「橙意满满」")).toBe("橙意满满");
  });
});

describe("fallback templates", () => {
  it("both templates pass static checks for all option combinations", () => {
    const variants = [
      { template: "landing" as const, faq: false, dark: false },
      { template: "landing" as const, faq: true, dark: true },
      { template: "todo" as const, faq: false, dark: false },
      { template: "todo" as const, faq: true, dark: true },
    ];
    for (const variant of variants) {
      const plan = planFallbackTurn({
        prompt: variant.template === "todo" ? "做一个待办事项应用" : "做一个产品落地页",
        existingFiles: null,
      });
      const config = { ...plan.config, ...variant };
      const result = buildFallbackResult({ ...plan, config });
      const check = checkGeneratedFiles(result.files);
      expect(check.issues).toEqual([]);
      expect(check.ok).toBe(true);
      expect(result.files["index.html"]).toContain(`"template":"${variant.template}"`);
    }
  });
});
