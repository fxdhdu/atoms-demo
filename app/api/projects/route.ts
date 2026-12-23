import { kickDrain } from "@/lib/agent/runtime";
import { createProjectWithMessage } from "@/lib/db/mutations";
import { listProjectSummaries } from "@/lib/db/queries";
import { fail, handleError, ok, readJson } from "@/lib/http";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { createProjectSchema, firstIssue } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const projects = await listProjectSummaries();
    return ok({ projects });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const limit = checkRateLimit(`create:${ip}`, 20, 60_000);
    if (!limit.ok) {
      return fail("操作过于频繁，请稍后再试", 429, "rate_limited");
    }
    const body = createProjectSchema.safeParse(await readJson(req));
    if (!body.success) return fail(firstIssue(body.error), 400, "invalid_body");

    const { projectId, messageId } = await createProjectWithMessage(body.data.message);
    // Wait for the claim so the first state snapshot already shows the running task.
    await kickDrain(projectId);
    return ok({ id: projectId, projectId, messageId }, 201);
  } catch (err) {
    return handleError(err);
  }
}
