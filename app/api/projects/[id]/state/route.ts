import { ensureRecovered } from "@/lib/agent/runtime";
import { getProjectState } from "@/lib/db/queries";
import { fail, handleError, ok } from "@/lib/http";
import { isValidId } from "@/lib/util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    if (!isValidId(id)) return fail("项目不存在", 404, "not_found");
    await ensureRecovered();
    const state = await getProjectState(id);
    if (!state) return fail("项目不存在", 404, "not_found");
    return ok(state);
  } catch (err) {
    return handleError(err);
  }
}
