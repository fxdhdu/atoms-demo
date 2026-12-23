import { FILE_PATHS, type ProjectFiles } from "../types";

export interface FileEdit {
  path: string;
  search: string;
  replace: string;
}

export interface ApplyEditsResult {
  ok: boolean;
  files: ProjectFiles;
  applied: number;
  issues: string[];
}

/**
 * Apply SEARCH/REPLACE edits to the working files. Each search must match the
 * current content exactly once; edits are applied in order so later edits see
 * earlier replacements. Nothing is written on failure — the caller retries.
 */
export function applyEdits(files: ProjectFiles, edits: FileEdit[]): ApplyEditsResult {
  const out: ProjectFiles = { ...files };
  const issues: string[] = [];
  let applied = 0;

  edits.forEach((edit, index) => {
    const label = `第 ${index + 1} 处修改（${edit.path}）`;
    if (!(FILE_PATHS as readonly string[]).includes(edit.path)) {
      issues.push(`${label}：不支持的文件路径，只允许 ${FILE_PATHS.join(" / ")}`);
      return;
    }
    const path = edit.path as keyof ProjectFiles;
    const search = edit.search;
    if (!search) {
      issues.push(`${label}：search 不能为空`);
      return;
    }
    if (search === edit.replace) {
      issues.push(`${label}：replace 与 search 相同，没有产生修改`);
      return;
    }
    const content = out[path];
    const first = content.indexOf(search);
    if (first === -1) {
      issues.push(
        `${label}：在 ${path} 中找不到 search 文本（必须与当前文件逐字符一致，包含空白、缩进与引号）`,
      );
      return;
    }
    if (content.indexOf(search, first + 1) !== -1) {
      issues.push(`${label}：search 文本在 ${path} 中匹配到多处，请补充上下文使其唯一`);
      return;
    }
    out[path] = content.slice(0, first) + edit.replace + content.slice(first + search.length);
    applied += 1;
  });

  if (edits.length === 0) issues.push("edits 不能为空");
  // On failure the caller retries: never expose a partially-applied result.
  return { ok: issues.length === 0, files: issues.length === 0 ? out : { ...files }, applied, issues };
}

export function changedPaths(before: ProjectFiles, after: ProjectFiles): string[] {
  return FILE_PATHS.filter((path) => before[path] !== after[path]);
}
