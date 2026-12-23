import type { AlexResult, Brief, ProjectFiles } from "../../types";
import { FALLBACK_CONFIG_RE } from "./common";
import { renderLanding } from "./landing";
import { renderTodo } from "./todo";
import type { FallbackConfig, FallbackTemplate } from "./types";

const DEFAULT_TAGLINE = "让好产品被更多人看见";

const COLORS: { name: string; hex: string; re: RegExp }[] = [
  { name: "绿色", hex: "#16a34a", re: /绿|\bgreen\b/i },
  { name: "蓝色", hex: "#2563eb", re: /蓝|\bblue\b/i },
  { name: "紫色", hex: "#7c3aed", re: /紫|\bpurple\b|\bviolet\b/i },
  { name: "红色", hex: "#dc2626", re: /红|\bred\b/i },
  { name: "橙色", hex: "#ea580c", re: /橙|橘|\borange\b/i },
  { name: "黄色", hex: "#ca8a04", re: /黄|\byellow\b/i },
  { name: "粉色", hex: "#db2777", re: /粉|\bpink\b/i },
  { name: "青色", hex: "#0891b2", re: /青|\bcyan\b|\bteal\b/i },
  { name: "黑色", hex: "#18181b", re: /黑|\bblack\b/i },
];

function defaultTitle(template: FallbackTemplate): string {
  return template === "todo" ? "我的待办" : "Nova Studio";
}

function defaultAccent(template: FallbackTemplate): { name: string; hex: string } {
  return template === "todo" ? { name: "紫色", hex: "#7c3aed" } : { name: "蓝色", hex: "#2563eb" };
}

function templateLabel(template: FallbackTemplate): string {
  return template === "todo" ? "待办事项应用" : "产品落地页";
}

export function parseFallbackConfig(files: ProjectFiles | null): FallbackConfig | null {
  if (!files) return null;
  const m = files["index.html"]?.match(FALLBACK_CONFIG_RE);
  if (!m || !m[1]) return null;
  try {
    const raw = JSON.parse(m[1]) as Partial<FallbackConfig>;
    if (raw.template !== "landing" && raw.template !== "todo") return null;
    const accentDefault = defaultAccent(raw.template);
    return {
      template: raw.template,
      title: typeof raw.title === "string" && raw.title.trim() ? raw.title : defaultTitle(raw.template),
      tagline: typeof raw.tagline === "string" && raw.tagline.trim() ? raw.tagline : DEFAULT_TAGLINE,
      accent: typeof raw.accent === "string" && /^#[0-9a-f]{6}$/i.test(raw.accent) ? raw.accent : accentDefault.hex,
      accentName: typeof raw.accentName === "string" && raw.accentName ? raw.accentName : accentDefault.name,
      dark: !!raw.dark,
      faq: !!raw.faq,
    };
  } catch {
    return null;
  }
}

export function isFallbackProject(files: ProjectFiles | null): boolean {
  return parseFallbackConfig(files) !== null;
}

export function detectTemplate(prompt: string): FallbackTemplate | null {
  if (/待办|todo|to-do|任务清单|待办事项|待办清单|任务管理|checklist/i.test(prompt)) return "todo";
  if (/落地页|官网|网站|网页|主页|首页|landing|产品页|介绍页|宣传页|展示页|作品集|portfolio/i.test(prompt)) {
    return "landing";
  }
  return null;
}

export function detectAccent(prompt: string): { hex: string; name: string } | null {
  const hex = prompt.match(/#([0-9a-fA-F]{6})\b/);
  if (hex && hex[1]) return { hex: `#${hex[1].toLowerCase()}`, name: "自定义配色" };
  for (const c of COLORS) {
    if (c.re.test(prompt)) return { hex: c.hex, name: c.name };
  }
  return null;
}

export function detectDark(prompt: string): boolean | null {
  if (/(不要|去掉|取消|移除)\s*(深色|暗色|暗黑|夜间)/.test(prompt)) return false;
  if (/深色|暗色|暗黑|夜间|深色调|\bdark\b/i.test(prompt)) return true;
  if (/浅色|亮色|白色背景|明亮|\blight\b/i.test(prompt)) return false;
  return null;
}

export function detectFaq(prompt: string): boolean | null {
  if (
    /(去掉|删除|删掉|移除|不要|取消|隐藏).{0,8}(常见问题|FAQ|faq|问答)/.test(prompt) ||
    /(常见问题|FAQ|faq|问答).{0,6}(去掉|删除|移除|不要|隐藏)/.test(prompt)
  ) {
    return false;
  }
  if (
    /(加|添加|增加|新增|加入|补上|补充|要有|需要|包含|做个|做一个).{0,10}(常见问题|FAQ|faq|问答)/.test(prompt) ||
    /(常见问题|FAQ|faq|问答)\s*(区域|板块|版块|模块|部分|列表)/.test(prompt)
  ) {
    return true;
  }
  return null;
}

export function extractTitle(prompt: string): string | null {
  const patterns = [
    /(?:标题|名字|名称|项目名|标题名)\s*(?:改|换|设|更新|调整)?\s*(?:为|成|叫|是)?\s*[:：]?\s*[「“"']([^」”"']{1,24})[」”"']/,
    /(?:标题|名字|名称)\s*(?:改|换|设|更新)\s*(?:为|成|叫)\s*([^\s，。,.!？?]{1,24})/,
    /(?:叫做|名为|命名为|叫)\s*[「“"']?([^，。,.!？?」”"']{1,24})/,
  ];
  for (const re of patterns) {
    const m = prompt.match(re);
    if (m && m[1]?.trim()) return m[1].trim().slice(0, 24);
  }
  return null;
}

function deriveTitleFromPrompt(prompt: string): string | null {
  let s = prompt.replace(/\s+/g, " ").trim();
  const quoted = s.match(/[「“"']([^」”"']{1,20})[」”"']/);
  if (quoted && quoted[1]?.trim()) return quoted[1].trim().slice(0, 20);
  s = s
    .replace(/^(请|帮我|麻烦|我想|我要|给我|为我|希望)?\s*(你)?\s*/, "")
    .replace(/^(创建|做|制作|设计|搭建|开发|生成|写|构建|实现|打造)\s*(一个|一份|个|套)?\s*/, "")
    .replace(/[，,。.;；!！?？].*$/, "")
    .replace(/(的)?(落地页|官网页?|网站|网页|页面|应用|app|App|主页|首页|作品集|展示页|介绍页|宣传页)$/, "")
    .replace(/^(用于|用来|关于|介绍|推广)/, "")
    .trim();
  if (!s) return null;
  if (/^(待办|待办事项|待办应用|todo|to-do|清单|任务清单)$/i.test(s)) return "我的待办";
  return s.length > 16 ? s.slice(0, 16) : s;
}

export interface FallbackTurnPlan {
  prev: FallbackConfig | null;
  config: FallbackConfig;
  isFirst: boolean;
  templateChanged: boolean;
  accentChanged: boolean;
  darkChanged: boolean;
  faqChanged: boolean;
  titleChanged: boolean;
  changes: string[];
  versionName: string;
  summary: string;
}

/** Compute the next template configuration + change description from a user prompt. */
export function planFallbackTurn(input: { prompt: string; existingFiles: ProjectFiles | null }): FallbackTurnPlan {
  const prompt = input.prompt;
  const prev = parseFallbackConfig(input.existingFiles);
  const isFirst = prev === null;

  const detected = detectTemplate(prompt);
  const template: FallbackTemplate = detected ?? prev?.template ?? "landing";
  const templateChanged = !!prev && prev.template !== template;

  const detectedAccent = detectAccent(prompt);
  const accentDefault = defaultAccent(template);
  const accent = detectedAccent?.hex ?? (templateChanged ? accentDefault.hex : (prev?.accent ?? accentDefault.hex));
  const accentName =
    detectedAccent?.name ?? (templateChanged ? accentDefault.name : (prev?.accentName ?? accentDefault.name));
  const accentChanged = !!prev && accent.toLowerCase() !== prev.accent.toLowerCase();

  const detectedDark = detectDark(prompt);
  const dark = detectedDark === null ? (prev?.dark ?? false) : detectedDark;
  const darkChanged = !!prev && dark !== prev.dark;

  const detectedFaq = detectFaq(prompt);
  const faq = detectedFaq === null ? (prev?.faq ?? false) : detectedFaq;
  const faqChanged = !!prev && faq !== prev.faq;

  const explicitTitle = extractTitle(prompt);
  const title =
    explicitTitle ??
    (templateChanged
      ? defaultTitle(template)
      : (prev?.title ?? (isFirst ? deriveTitleFromPrompt(prompt) : null) ?? defaultTitle(template)));
  const titleChanged = !!prev && title !== prev.title;

  const tagline = prev && !templateChanged ? prev.tagline : DEFAULT_TAGLINE;

  const config: FallbackConfig = { template, title, tagline, accent, accentName, dark, faq };

  const changes: string[] = [];
  if (templateChanged && prev) changes.push(`将页面从${templateLabel(prev.template)}切换为${templateLabel(template)}`);
  if (accentChanged) changes.push(`主题色改为${accentName}（${accent}）`);
  if (darkChanged) changes.push(dark ? "切换为深色主题" : "切换为浅色主题");
  if (faqChanged) changes.push(faq ? "新增常见问题（FAQ）区域" : "移除常见问题（FAQ）区域");
  if (titleChanged) changes.push(`标题改为「${title}」`);

  let versionName: string;
  if (isFirst) {
    versionName = template === "todo" ? "核心功能上线" : "主视觉上线";
  } else if (templateChanged) {
    versionName = template === "todo" ? "切换为待办应用" : "切换为落地页";
  } else if (accentChanged) {
    versionName = accentName === "自定义配色" ? "配色升级" : `${accentName}主题焕新`;
  } else if (darkChanged) {
    versionName = dark ? "深色主题上线" : "浅色主题上线";
  } else if (faqChanged) {
    versionName = faq ? "新增常见问题" : "移除常见问题";
  } else if (titleChanged) {
    versionName = "标题与文案更新";
  } else {
    versionName = "细节与内容优化";
  }

  let summary: string;
  if (isFirst) {
    const detail =
      template === "todo"
        ? "包含任务添加、完成切换、筛选、删除与清除功能"
        : `包含导航、Hero 主视觉、核心特性${faq ? "、常见问题" : ""}与页脚`;
    summary = `已完成首次构建：响应式${templateLabel(template)}，${detail}；已通过结构与语法检查。`;
  } else {
    summary = `已应用以下修改：${changes.length > 0 ? changes.join("；") : "按你的要求微调了页面内容"}。页面保持自包含、无外部依赖。`;
  }

  return {
    prev,
    config,
    isFirst,
    templateChanged,
    accentChanged,
    darkChanged,
    faqChanged,
    titleChanged,
    changes,
    versionName,
    summary,
  };
}

export function buildFallbackBrief(args: {
  prompt: string;
  plan: FallbackTurnPlan;
  revision: number;
  resumed: boolean;
  completedSteps: string[];
}): Brief {
  const { plan } = args;
  const { config, isFirst } = plan;
  const template = config.template;
  const shortPrompt = args.prompt.replace(/\s+/g, " ").trim().slice(0, 60);
  const prevTemplate = plan.prev?.template ?? template;

  const taskName = isFirst ? (template === "todo" ? "构建待办事项应用" : "构建产品落地页") : plan.versionName;

  let goal: string;
  if (isFirst) {
    goal =
      template === "todo"
        ? `根据用户需求「${shortPrompt}」构建一个可交互的待办事项应用，支持添加、完成、筛选、删除与清除任务。`
        : `根据用户需求「${shortPrompt}」构建一个响应式的产品落地页，包含主视觉、核心特性与行动引导。`;
  } else {
    goal = `在现有${templateLabel(prevTemplate)}的基础上完成本次迭代：${plan.changes.join("；") || shortPrompt}。`;
  }

  const audience = template === "todo" ? "需要管理日常任务的个人用户" : "潜在客户与访问者";

  const sections: Brief["sections"] = [];
  if (args.resumed) {
    sections.push({
      heading: "继续上次任务",
      requirements: [
        `上一轮任务被中断，已完成的步骤：${args.completedSteps.length > 0 ? args.completedSteps.join("、") : "无"}`,
        "基于当前工作区文件继续实现，不从头重建",
      ],
    });
  }
  if (isFirst) {
    if (template === "landing") {
      sections.push({
        heading: "页面结构",
        requirements: [
          "顶部导航：品牌标题与锚点链接",
          "Hero 主视觉：大标题、说明文案与主行动按钮",
          "核心特性：3 个图文卡片",
          ...(config.faq ? ["常见问题 FAQ 区域"] : []),
          "页脚：版权信息",
        ],
      });
      sections.push({
        heading: "交互与体验",
        requirements: ["锚点平滑滚动", "按钮与卡片的 hover 过渡动效", "移动端自适应布局"],
      });
    } else {
      sections.push({
        heading: "核心功能",
        requirements: [
          "添加新任务",
          "勾选完成 / 取消完成",
          "按 全部 / 进行中 / 已完成 筛选",
          "删除单个任务",
          "清除已完成任务",
        ],
      });
      sections.push({
        heading: "界面与体验",
        requirements: ["空状态提示与未完成数量统计", "支持 Enter 快速添加", "移动端自适应布局"],
      });
    }
  } else {
    sections.push({
      heading: "本次修改",
      requirements: plan.changes.length > 0 ? plan.changes : [shortPrompt],
    });
    sections.push({
      heading: "保持不变",
      requirements: ["除本次修改外，保留现有页面结构、配色体系与交互方式"],
    });
  }

  return {
    projectTitle: config.title,
    taskName,
    goal,
    audience,
    sections,
    constraints: [
      "纯前端单页应用，仅使用 index.html、styles.css、app.js 三个文件",
      "不引入任何外部资源、第三方库或网络请求，不使用本地存储",
      "数据保存在内存中，刷新后重置",
      "保持响应式布局与可访问性",
    ],
    acceptance: [
      "页面可正常渲染，控制台无报错",
      "交互功能可用且状态更新正确",
      "在 390px 移动端宽度下布局正常",
    ],
    delegation: "@Alex 负责按照简报实现页面，并在交付前完成结构与语法检查。",
  };
}

export function buildFallbackResult(plan: FallbackTurnPlan): AlexResult {
  const files = plan.config.template === "todo" ? renderTodo(plan.config) : renderLanding(plan.config);
  return { versionName: plan.versionName, summary: plan.summary, files };
}
