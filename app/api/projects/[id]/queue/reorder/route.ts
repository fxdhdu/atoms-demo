import { reorderQueue } from "@/lib/db/mutations";
import { fail, handleError, ok, readJson } from "@/lib/http";
import { isValidId } from "@/lib/util";
import { firstIssue, reorderQueueSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    if (!isValidId(id)) return fail("项目不存在", 404, "not_found");
    const body = reorderQueueSchema.safeParse(await readJson(req));
    if (!body.success) return fail(firstIssue(body.error), 400, "invalid_body");
    const okReorder = await reorderQueue(id, body.data.messageIds);
    if (!okReorder) return fail("队列已发生变化，请刷新后重试", 409, "queue_changed");
    return ok({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
