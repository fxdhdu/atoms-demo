import { describe, expect, it } from "vitest";
import { extractJson } from "@/lib/agent/llm";
import { briefSchema } from "@/lib/agent/schemas";

describe("extractJson", () => {
  it("parses plain json, fenced json, and json surrounded by prose", () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('好的，结果如下：\n{"a": {"b": 2}}\n希望有帮助')).toEqual({ a: { b: 2 } });
    expect(extractJson("not json at all")).toBeNull();
  });
});

describe("briefSchema", () => {
  it("validates a minimal brief", () => {
    const parsed = briefSchema.safeParse({
      projectTitle: "推广医疗设备",
      taskName: "构建落地页",
      goal: "构建一个落地页",
      audience: "潜在客户",
      sections: [{ heading: "页面结构", requirements: ["导航", "Hero"] }],
      constraints: ["纯前端"],
      acceptance: ["页面可正常渲染"],
      delegation: "@Alex 负责实现",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a brief with an empty section list", () => {
    const parsed = briefSchema.safeParse({
      projectTitle: "x",
      taskName: "x",
      goal: "x",
      audience: "x",
      sections: [],
      constraints: ["x"],
      acceptance: ["x"],
      delegation: "@Alex",
    });
    expect(parsed.success).toBe(false);
  });
});
