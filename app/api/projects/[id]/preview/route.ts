import { getProjectFiles, getProjectRow, getVersionRow, parseJson } from "@/lib/db/queries";
import { assemblePreview } from "@/lib/preview/assemble";
import { isProjectFiles, type ProjectFiles } from "@/lib/types";
import { isValidId } from "@/lib/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Generated apps run in an opaque origin (sandbox without allow-same-origin)
 * and may not touch the network, storage, or the host page. This header is the
 * server-side half of that boundary (and protects direct "open in new tab").
 */
const PREVIEW_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "script-src 'unsafe-inline'",
  "img-src data: blob:",
  "font-src data:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "sandbox allow-scripts allow-forms allow-modals",
].join("; ");

function htmlResponse(html: string): Response {
  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": PREVIEW_CSP,
    },
  });
}

function notFoundResponse(): Response {
  return new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

const PLACEHOLDER_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>暂无预览</title>
<style>
  html, body { margin: 0; height: 100%; }
  body { display: grid; place-items: center; background: #f8fafc; color: #64748b;
    font-family: ui-sans-serif, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; }
  .box { text-align: center; padding: 24px; }
  .icon { width: 52px; height: 52px; margin: 0 auto 14px; border-radius: 16px;
    display: grid; place-items: center; background: #eef2ff; color: #4f46e5; font-size: 22px; }
  h1 { margin: 0 0 6px; font-size: 16px; color: #334155; font-weight: 600; }
  p { margin: 0; font-size: 13px; }
</style>
</head>
<body>
  <div class="box">
    <div class="icon">✦</div>
    <h1>还没有可预览的内容</h1>
    <p>在左侧发送一条消息，团队生成的应用会出现在这里。</p>
  </div>
</body>
</html>`;

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isValidId(id)) return notFoundResponse();
  const project = await getProjectRow(id);
  if (!project) return notFoundResponse();

  const url = new URL(req.url);
  const versionId = url.searchParams.get("versionId");
  let files: ProjectFiles | null = null;

  if (versionId) {
    if (!isValidId(versionId)) return notFoundResponse();
    const version = await getVersionRow(id, versionId);
    if (!version) return notFoundResponse();
    const parsed = parseJson<ProjectFiles>(version.filesJson);
    if (parsed && isProjectFiles(parsed)) files = parsed;
  } else {
    files = await getProjectFiles(id);
  }

  if (!files) return htmlResponse(PLACEHOLDER_HTML);
  return htmlResponse(assemblePreview(files));
}
