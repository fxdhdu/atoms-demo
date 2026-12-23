import { NextResponse } from "next/server";

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400, code?: string): NextResponse {
  return NextResponse.json({ error: message, code: code ?? null }, { status });
}

export class HttpError extends Error {
  status: number;
  code: string | null;
  constructor(message: string, status = 400, code: string | null = null) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new HttpError("请求体必须是合法的 JSON", 400, "invalid_json");
  }
}

export function handleError(err: unknown): NextResponse {
  if (err instanceof HttpError) {
    return fail(err.message, err.status, err.code ?? undefined);
  }
  console.error("[api] unhandled error:", err);
  return fail("服务器内部错误，请稍后重试", 500, "internal_error");
}
