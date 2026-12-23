import { getActiveRun, requestStop } from "@/lib/agent/runtime";
import { fail, handleError, ok } from "@/lib/http";
import { isValidId } from "@/lib/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    if (!isValidId(id)) return fail("项目不存在", 404, "not_found");
    if (!getActiveRun(id)) return fail("当前没有正在执行的任务", 409, "no_active_run");
    const res = await requestStop(id);
    if (!res.ok) return fail("当前没有正在执行的任务", 409, "no_active_run");
    return ok({ ok: true }, 202);
  } catch (err) {
    return handleError(err);
  }
}
