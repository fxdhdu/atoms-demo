import { kickDrain } from "@/lib/agent/runtime";
import { enqueueMessage } from "@/lib/db/mutations";
import { fail, handleError, ok, readJson } from "@/lib/http";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { isValidId } from "@/lib/util";
import { createMessageSchema, firstIssue } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    if (!isValidId(id)) return fail("项目不存在", 404, "not_found");

    const ip = clientIp(req);
    const limit = checkRateLimit(`msg:${ip}`, 60, 60_000);
    if (!limit.ok) return fail("操作过于频繁，请稍后再试", 429, "rate_limited");

    const body = createMessageSchema.safeParse(await readJson(req));
    if (!body.success) return fail(firstIssue(body.error), 400, "invalid_body");

    const res = await enqueueMessage(id, body.data.content);
    if (!res) return fail("项目不存在", 404, "not_found");
    await kickDrain(id);
    return ok({ id: res.messageId }, 202);
  } catch (err) {
    return handleError(err);
  }
}
