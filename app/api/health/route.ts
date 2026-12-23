import { describeEngine } from "@/lib/agent/config";
import { getClient } from "@/lib/db";
import { fail, ok } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const client = await getClient();
    await client.execute("select 1");
    return ok({ ok: true, db: "libsql", engine: describeEngine() });
  } catch (err) {
    console.error("[health] db check failed:", err);
    return fail("数据库不可用", 500, "db_unavailable");
  }
}
