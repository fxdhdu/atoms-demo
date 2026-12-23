import { cx } from "@/lib/client";

export function engineLabel(capabilities: { provider: string; model: string | null; fallback: boolean }): string {
  if (capabilities.fallback) return "演示模式";
  const name =
    capabilities.provider === "deepseek"
      ? "DeepSeek"
      : capabilities.provider === "openai"
        ? "OpenAI"
        : capabilities.provider === "anthropic"
          ? "Claude"
          : capabilities.provider;
  return capabilities.model ? `${name} · ${capabilities.model}` : name;
}

export function EngineBadge({
  capabilities,
}: {
  capabilities: { provider: string; model: string | null; fallback: boolean };
}) {
  return (
    <span
      title={
        capabilities.fallback
          ? "未配置 LLM API Key，正在使用内置脚本演示引擎（配置后自动切换为真实模型）"
          : "当前由真实大模型驱动智能体"
      }
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
        capabilities.fallback
          ? "border-amber-200 bg-amber-50 text-amber-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700",
      )}
    >
      <span
        className={cx(
          "h-1.5 w-1.5 rounded-full",
          capabilities.fallback ? "bg-amber-500" : "bg-emerald-500",
        )}
      />
      {engineLabel(capabilities)}
    </span>
  );
}
