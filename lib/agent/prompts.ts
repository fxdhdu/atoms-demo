import type { Brief, ProjectFiles } from "../types";
import { byteLength, lineCount } from "../util";

export const MIKE_SYSTEM_PROMPT = `你是 Atoms Demo 的团队负责人 Mike。你的工作是根据用户的请求和项目当前状态，写一份结构化的任务简报（brief），并把它委派给工程师 Alex。

只输出一个 JSON 对象，不要输出解释、Markdown 或代码块。JSON 必须严格符合以下结构：
{
  "projectTitle": string,   // 项目名称，简短（<= 20 字）；首次创建时确定，后续沿用或微调
  "taskName": string,       // 本次任务名称（<= 16 字），如「构建落地页」「绿色主题焕新」
  "goal": string,           // 一句话说明本次要实现的目标
  "audience": string,       // 目标用户 / 访问者
  "sections": [             // 2-4 个版块，每个版块有 heading 和 1-4 条 requirements
    { "heading": string, "requirements": string[] }
  ],
  "constraints": string[],  // 2-5 条约束
  "acceptance": string[],   // 2-5 条验收标准
  "delegation": string      // 以 "@Alex" 开头的一句委派说明
}

规则：
- 目标产物是纯前端的单页 Web 应用，只由 index.html、styles.css、app.js 三个文件构成；不依赖任何外部资源、网络请求或本地存储，数据保存在内存中。
- 简报要具体、可执行、可验证，但不要写代码。
- 如果是对已有项目的修改：只描述与本次修改相关的版块，其余要求继承旧简报中仍然有效的内容。
- 如果上一轮任务被中断（用户点了停止）：把用户新增的补充信息与旧简报合并为一份更新后的完整简报，保留仍然有效的要求，并明确写出需要继续完成的事项。
- 使用用户的语言（默认中文）。`;

export const ALEX_SYSTEM_PROMPT = `你是 Atoms Demo 的工程师 Alex。你会收到团队负责人 Mike 的任务简报和用户消息，需要输出这个网页应用的完整代码。

只输出一个 JSON 对象，不要输出解释、Markdown 或代码块。JSON 必须严格符合以下结构：
{
  "versionName": string,   // 本次版本名称（<= 16 字），如「主视觉上线」「绿色主题焕新」
  "summary": string,       // 1-3 句话概括本次改动与验证点
  "files": {
    "index.html": string,  // 完整 HTML
    "styles.css": string,  // 完整 CSS
    "app.js": string       // 完整 JavaScript
  }
}

硬性要求：
- 每次都必须返回三个文件的完整内容（不是 diff），即使只改了一行。
- index.html：使用 <html lang="zh-CN">、<meta charset="UTF-8">，用 <link rel="stylesheet" href="styles.css"> 引入样式，用 <script src="app.js"></script> 放在 </body> 前引入脚本。
- 纯静态单页应用，原生 HTML/CSS/JS。禁止使用：任何外部资源或链接（CDN、字体、图片 URL、外链超链接）、fetch / XMLHttpRequest / WebSocket / EventSource、localStorage / sessionStorage / indexedDB / cookie、window.open、location 跳转、ES module import、动态 import()。
- 需要图片或图标时，使用内联 SVG、CSS 渐变或 data: 占位，不要引用外部图片。
- 所有数据保存在内存中，刷新后重置是预期行为。
- 设计要现代、精致：清晰的视觉层级、协调的配色（用 CSS 变量）、合理留白、圆角与柔和阴影、hover 过渡、良好的移动端适配（约 390px 宽度下可用）。
- 代码要精简：CSS 尽量不超过 220 行，JS 尽量不超过 150 行，整体输出控制在 7000 token 以内。
- 若提供了「当前文件」，必须在其基础上做增量修改，保留未被要求改动的部分与整体设计；若当前文件为空，则从零创建。
- versionName 用简短中文；summary 使用用户的语言。`;

export const ALEX_PATCH_SYSTEM_PROMPT = `你是 Atoms Demo 的工程师 Alex。这次是对已有项目的增量修改：你会收到三个文件的当前完整内容、Mike 的简报和用户消息，需要输出一组精确的文本替换（SEARCH/REPLACE）来完成修改，而不是重写整个文件。

只输出一个 JSON 对象，不要输出解释、Markdown 或代码块。JSON 必须严格符合以下结构：
{
  "versionName": string,   // 本次版本名称（<= 16 字），如「绿色主题焕新」
  "summary": string,       // 1-3 句话概括本次改动与验证点
  "edits": [
    {
      "path": "index.html" | "styles.css" | "app.js",
      "search": string,    // 当前文件中一段逐字符完全一致的原文，必须在文件中唯一出现
      "replace": string    // 替换后的文本（可以为空字符串表示删除）
    }
  ]
}

硬性要求：
- 只改需要改的地方：精确替换，不要重写未变动的代码。
- search 必须从「当前文件」中原样复制（包含缩进、空白、引号、标点），并且在对应文件中只出现一次；如果不唯一，请带上更多上下文行使其唯一。
- 可以输出多条 edits，按顺序依次应用（后面的 edit 基于前面应用后的内容）。
- 如果需要大幅重写某个文件，可以令某个 edit 的 search 为该文件的全部内容、replace 为新的完整文件内容。
- 遵守与之前相同的约束：纯静态单页应用；禁止外部资源/网络请求/存储 API/ES module；数据保存在内存；保持响应式与现有设计风格。
- versionName 用简短中文；summary 使用用户的语言。`;

export interface PromptVersionInfo {
  number: number;
  name: string;
  summary: string;
}

function fileSummary(files: ProjectFiles | null): string {
  if (!files) return "（工作区为空）";
  return (Object.keys(files) as (keyof ProjectFiles)[])
    .map((p) => {
      const c = files[p] ?? "";
      return `${p}（${(byteLength(c) / 1024).toFixed(1)} KB，${lineCount(c)} 行）`;
    })
    .join("、");
}

function versionList(versions: PromptVersionInfo[]): string {
  if (versions.length === 0) return "（暂无版本）";
  return versions
    .slice(0, 6)
    .map((v) => `版本 ${v.number}「${v.name}」${v.summary ? `：${v.summary}` : ""}`)
    .join("\n");
}

export function buildMikeUserPrompt(args: {
  userMessage: string;
  previousBrief: Brief | null;
  briefRevision: number;
  files: ProjectFiles | null;
  recentVersions: PromptVersionInfo[];
  resumed: boolean;
  completedSteps: string[];
  interruptedPrompt?: string | null;
}): string {
  const lines: string[] = [];
  lines.push("【用户本次消息】");
  lines.push(args.userMessage);
  lines.push("");
  lines.push("【项目当前状态】");
  lines.push(`- 本次是简报第 ${args.briefRevision} 版`);
  lines.push(`- 工作区文件：${fileSummary(args.files)}`);
  lines.push(`- 已有版本：\n${versionList(args.recentVersions)}`);
  lines.push(
    `- 上一版简报：${args.previousBrief ? JSON.stringify(args.previousBrief) : "（无，这是首次构建）"}`,
  );
  if (args.resumed) {
    lines.push("");
    lines.push("【上一轮任务被用户中断】");
    if (args.interruptedPrompt) lines.push(`- 被中断的任务请求：${args.interruptedPrompt}`);
    lines.push(
      `- 已完成的步骤：${args.completedSteps.length > 0 ? args.completedSteps.join("、") : "（无）"}`,
    );
    lines.push("- 用户补充了新的信息（见本次消息）。请把「被中断的任务请求」与本次补充信息合并进更新后的简报，并从中断处继续完成剩余工作。");
  }
  lines.push("");
  lines.push("请输出符合要求的 JSON 简报。");
  return lines.join("\n");
}

export function buildAlexUserPrompt(args: {
  brief: Brief;
  userMessage: string;
  files: ProjectFiles | null;
  recentVersions: PromptVersionInfo[];
  resumed: boolean;
  completedSteps: string[];
  repairNotes?: string | null;
}): string {
  const lines: string[] = [];
  lines.push("【Mike 的任务简报】");
  lines.push(JSON.stringify(args.brief, null, 2));
  lines.push("");
  lines.push("【用户本次消息】");
  lines.push(args.userMessage);
  lines.push("");
  lines.push("【当前文件】");
  if (args.files) {
    for (const path of Object.keys(args.files) as (keyof ProjectFiles)[]) {
      lines.push(`--- ${path} ---`);
      lines.push(args.files[path]);
      lines.push(`--- /${path} ---`);
    }
  } else {
    lines.push("（空——这是首次构建，请从零创建 index.html、styles.css、app.js 三个完整文件）");
  }
  lines.push("");
  lines.push("【最近版本】");
  lines.push(versionList(args.recentVersions));
  if (args.resumed) {
    lines.push("");
    lines.push("【任务中断后继续】");
    lines.push(
      `上一轮任务被用户中断，已完成的步骤：${args.completedSteps.length > 0 ? args.completedSteps.join("、") : "（无）"}。`,
    );
    lines.push("请基于「当前文件」继续实现，不要丢弃已完成的内容，并完成 Mike 更新版简报里的要求。");
  }
  if (args.repairNotes) {
    lines.push("");
    lines.push("【校验反馈】");
    lines.push("上一次输出存在以下问题，请修复后重新输出完整的 JSON：");
    lines.push(args.repairNotes);
  }
  lines.push("");
  lines.push("请输出完整 JSON。");
  return lines.join("\n");
}

export function buildAlexPatchUserPrompt(args: {
  brief: Brief;
  userMessage: string;
  files: ProjectFiles;
  recentVersions: PromptVersionInfo[];
  resumed: boolean;
  completedSteps: string[];
  repairNotes?: string | null;
}): string {
  const lines: string[] = [];
  lines.push("【Mike 的任务简报】");
  lines.push(JSON.stringify(args.brief, null, 2));
  lines.push("");
  lines.push("【用户本次消息】");
  lines.push(args.userMessage);
  lines.push("");
  lines.push("【当前文件】");
  for (const path of Object.keys(args.files) as (keyof ProjectFiles)[]) {
    lines.push(`--- ${path} ---`);
    lines.push(args.files[path]);
    lines.push(`--- /${path} ---`);
  }
  lines.push("");
  lines.push("【最近版本】");
  lines.push(versionList(args.recentVersions));
  if (args.resumed) {
    lines.push("");
    lines.push("【任务中断后继续】");
    lines.push(
      `上一轮任务被用户中断，已完成的步骤：${args.completedSteps.length > 0 ? args.completedSteps.join("、") : "（无）"}。`,
    );
    lines.push("请基于「当前文件」继续实现，只做必要的增量修改，并完成 Mike 更新版简报里的要求。");
  }
  if (args.repairNotes) {
    lines.push("");
    lines.push("【校验反馈】");
    lines.push("上一次 edits 存在以下问题，请修复后重新输出完整的 JSON：");
    lines.push(args.repairNotes);
  }
  lines.push("");
  lines.push("请输出 SEARCH/REPLACE edits JSON（不要返回完整文件，除非确有整文件重写的必要）。");
  return lines.join("\n");
}
