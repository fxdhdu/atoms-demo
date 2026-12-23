import { restoreProject } from "@/lib/db/mutations";
import { fail, handleError, ok, readJson } from "@/lib/http";
import { isValidId } from "@/lib/util";
import { firstIssue, restoreSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    if (!isValidId(id)) return fail("项目不存在", 404, "not_found");
    const body = restoreSchema.safeParse(await readJson(req));
    if (!body.success) return fail(firstIssue(body.error), 400, "invalid_body");

    const target =
      body.data.type === "version"
        ? { type: "version" as const, versionId: body.data.versionId }
        : { type: "message" as const, messageId: body.data.messageId };
    if (target.type === "version" && !isValidId(target.versionId)) {
      return fail("版本不存在", 404, "not_found");
    }
    if (target.type === "message" && !isValidId(target.messageId)) {
      return fail("消息不存在", 404, "not_found");
    }

    const result = await restoreProject(id, target);
    if (!result.ok) {
      if (result.reason === "not_found") return fail("目标版本或消息不存在", 404, "not_found");
      if (result.reason === "busy") return fail("当前有任务正在执行或排队，请等待完成后再还原", 409, "busy");
      return fail("该消息之前没有可还原的历史状态", 400, "invalid_target");
    }
    return ok(result);
  } catch (err) {
    return handleError(err);
  }
}
