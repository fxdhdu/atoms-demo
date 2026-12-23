export type ProviderName = "deepseek" | "openai" | "anthropic" | "fallback";

export interface EngineConfig {
  provider: ProviderName;
  model: string | null;
  apiKey: string;
  baseUrl: string;
  fallbackOnError: boolean;
  maxTokens: number;
  timeoutMs: number;
}

function pickProvider(): ProviderName {
  const raw = (process.env.LLM_PROVIDER || "").trim().toLowerCase();
  const shared = (process.env.LLM_API_KEY || "").trim();
  const deepseek = (process.env.DEEPSEEK_API_KEY || "").trim();
  const openai = (process.env.OPENAI_API_KEY || "").trim();
  const anthropic = (process.env.ANTHROPIC_API_KEY || "").trim();

  if (raw === "fallback") return "fallback";
  if (raw === "deepseek" || raw === "openai" || raw === "anthropic") {
    const key = shared || (raw === "deepseek" ? deepseek : raw === "openai" ? openai : anthropic);
    return key ? raw : "fallback";
  }
  // Auto-detect when LLM_PROVIDER is unset/auto.
  if (shared || deepseek) return "deepseek";
  if (openai) return "openai";
  if (anthropic) return "anthropic";
  return "fallback";
}

/**
 * Resolve the active LLM engine from environment variables. Falls back to the
 * built-in scripted engine whenever no usable API key is configured.
 */
export function getEngineConfig(): EngineConfig {
  const provider = pickProvider();
  const shared = (process.env.LLM_API_KEY || "").trim();
  const apiKey =
    provider === "deepseek"
      ? shared || (process.env.DEEPSEEK_API_KEY || "").trim()
      : provider === "openai"
        ? shared || (process.env.OPENAI_API_KEY || "").trim()
        : provider === "anthropic"
          ? shared || (process.env.ANTHROPIC_API_KEY || "").trim()
          : "";

  const defaults: { baseUrl: string; model: string; maxTokens: number } =
    provider === "anthropic"
      ? { baseUrl: "https://api.anthropic.com", model: "claude-opus-5", maxTokens: 16000 }
      : provider === "openai"
        ? { baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini", maxTokens: 16000 }
        : { baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat", maxTokens: 16000 };

  const num = (raw: string | undefined, fallback: number) => {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
  };

  return {
    provider,
    model: provider === "fallback" ? null : (process.env.LLM_MODEL || "").trim() || defaults.model,
    apiKey,
    baseUrl: ((process.env.LLM_BASE_URL || "").trim() || defaults.baseUrl).replace(/\/+$/, ""),
    fallbackOnError: (process.env.LLM_FALLBACK_ON_ERROR ?? "true").trim().toLowerCase() !== "false",
    maxTokens: num(process.env.LLM_MAX_TOKENS, defaults.maxTokens),
    timeoutMs: num(process.env.LLM_TIMEOUT_MS, 120_000),
  };
}

export function describeEngine(): { provider: string; model: string | null; fallback: boolean } {
  const cfg = getEngineConfig();
  return { provider: cfg.provider, model: cfg.model, fallback: cfg.provider === "fallback" };
}
