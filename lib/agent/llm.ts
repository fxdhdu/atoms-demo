import type { ZodType } from "zod";
import { getEngineConfig, type EngineConfig } from "./config";

export class LlmError extends Error {
  code: string;
  constructor(message: string, code = "llm_error") {
    super(message);
    this.name = "LlmError";
    this.code = code;
  }
}

export interface ChatJsonOptions<T> {
  system: string;
  user: string;
  schema: ZodType<T>;
  signal?: AbortSignal;
  maxTokens?: number;
  temperature?: number;
}

export interface ChatJsonResult<T> {
  data: T;
  meta: { provider: string; model: string; durationMs: number; attempts: number };
}

/** Strip fences / surrounding prose and parse the outermost JSON object. */
export function extractJson(text: string): unknown | null {
  let t = text.trim();
  const fence = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fence) t = fence[1]!.trim();
  try {
    return JSON.parse(t);
  } catch {
    // fall through to object extraction
  }
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(t.slice(start, end + 1));
    } catch {
      return null;
    }
  }
  return null;
}

async function callProvider(
  cfg: EngineConfig,
  system: string,
  user: string,
  signal: AbortSignal | undefined,
  maxTokens: number | undefined,
  temperature: number | undefined,
): Promise<string> {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");

  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener("abort", onAbort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, cfg.timeoutMs);

  const tokens = Math.min(maxTokens ?? cfg.maxTokens, cfg.maxTokens);
  try {
    if (cfg.provider === "anthropic") {
      const res = await fetch(`${cfg.baseUrl}/v1/messages`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": cfg.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: cfg.model,
          max_tokens: tokens,
          system,
          messages: [{ role: "user", content: user }],
        }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new LlmError(`模型服务返回 ${res.status}：${body.slice(0, 300)}`, `http_${res.status}`);
      }
      const data = (await res.json()) as {
        content?: { type: string; text?: string }[];
        stop_reason?: string;
      };
      if (data.stop_reason === "max_tokens") {
        throw new LlmError("模型输出被截断（超出 max_tokens），请精简输出", "truncated");
      }
      return (data.content ?? [])
        .filter((b) => b.type === "text" && typeof b.text === "string")
        .map((b) => b.text)
        .join("");
    }

    // OpenAI-compatible: DeepSeek, OpenAI
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
        max_tokens: tokens,
        temperature: temperature ?? 0.4,
        stream: false,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new LlmError(`模型服务返回 ${res.status}：${body.slice(0, 300)}`, `http_${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string }; finish_reason?: string }[];
    };
    const choice = data.choices?.[0];
    if (choice?.finish_reason === "length") {
      throw new LlmError("模型输出被截断（超出 max_tokens），请精简输出", "truncated");
    }
    return choice?.message?.content ?? "";
  } catch (err) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    if (err instanceof LlmError) throw err;
    if (timedOut) throw new LlmError(`模型调用超时（${Math.round(cfg.timeoutMs / 1000)}s）`, "timeout");
    throw new LlmError(`无法连接模型服务：${(err as Error).message}`, "network");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

/**
 * Ask the configured LLM for a JSON object validated by `schema`.
 * Retries once with the validation error appended when parsing/validation fails.
 */
export async function chatJSON<T>(opts: ChatJsonOptions<T>): Promise<ChatJsonResult<T>> {
  const cfg = getEngineConfig();
  if (cfg.provider === "fallback" || !cfg.model) {
    throw new LlmError("未配置 LLM API Key（当前为演示模式）", "no_provider");
  }
  const startedAt = Date.now();
  let user = opts.user;
  let lastError = "未知错误";

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const text = await callProvider(
      cfg,
      opts.system,
      user,
      opts.signal,
      opts.maxTokens,
      opts.temperature,
    );
    const parsed = extractJson(text);
    if (parsed !== null) {
      const res = opts.schema.safeParse(parsed);
      if (res.success) {
        return {
          data: res.data,
          meta: {
            provider: cfg.provider,
            model: cfg.model,
            durationMs: Date.now() - startedAt,
            attempts: attempt,
          },
        };
      }
      lastError = res.error.issues
        .slice(0, 6)
        .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
        .join("；");
      user = `${opts.user}\n\n【上一次输出未通过校验】\n${lastError}\n请修复以上问题，严格按要求的 JSON 结构重新输出一个完整的 JSON 对象。`;
    } else {
      lastError = "输出不是合法 JSON";
      user = `${opts.user}\n\n【上一次输出不是合法 JSON】\n请只输出一个 JSON 对象，不要包含 Markdown 代码块或任何解释文字。`;
    }
  }

  throw new LlmError(`模型输出未能通过校验：${lastError.slice(0, 300)}`, "invalid_output");
}
