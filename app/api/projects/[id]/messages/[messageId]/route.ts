import { deleteQueuedMessage, editQueuedMessage, type QueueMutationResult } from "@/lib/db/mutations";
import { fail, handleError, ok, readJson } from "@/lib/http";
import { isValidId } from "@/lib/util";
import { createMessageSchema, firstIssue } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function mapQueueResult(result: QueueMutationResult) {
  if (result === "not_found") return fail("消息不存在", 404, "not_found");
  if (result === "not_queued") return fail("消息已开始执行，无法再修改", 409, "not_queued");
  return null;
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string; messageId: string }> }) {
  try {
    const { id, messageId } = await ctx.params;
    if (!isValidId(id) || !isValidId(messageId)) return fail("消息不存在", 404, "not_found");
    const body = createMessageSchema.safeParse(await readJson(req));
    if (!body.success) return fail(firstIssue(body.error), 400, "invalid_body");
    const result = await editQueuedMessage(id, messageId, body.data.content);
    const mapped = mapQueueResult(result);
    if (mapped) return mapped;
    return ok({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; messageId: string }> }) {
  try {
    const { id, messageId } = await ctx.params;
    if (!isValidId(id) || !isValidId(messageId)) return fail("消息不存在", 404, "not_found");
    const result = await deleteQueuedMessage(id, messageId);
    const mapped = mapQueueResult(result);
    if (mapped) return mapped;
    return ok({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
