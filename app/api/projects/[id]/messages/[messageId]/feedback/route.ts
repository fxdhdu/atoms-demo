import { setFeedback } from "@/lib/db/mutations";
import { fail, handleError, ok, readJson } from "@/lib/http";
import { isValidId } from "@/lib/util";
import { feedbackSchema, firstIssue } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string; messageId: string }> }) {
  try {
    const { id, messageId } = await ctx.params;
    if (!isValidId(id) || !isValidId(messageId)) return fail("消息不存在", 404, "not_found");
    const body = feedbackSchema.safeParse(await readJson(req));
    if (!body.success) return fail(firstIssue(body.error), 400, "invalid_body");
    const okUpdate = await setFeedback(id, messageId, body.data.value);
    if (!okUpdate) return fail("消息不存在或不可评价", 404, "not_found");
    return ok({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
