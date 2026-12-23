import { cx } from "@/lib/client";

export function AgentAvatar({
  author,
  size = "md",
}: {
  author: "mike" | "alex";
  size?: "sm" | "md";
}) {
  const isMike = author === "mike";
  return (
    <div
      className={cx(
        "shrink-0 grid place-items-center rounded-xl text-white font-bold shadow-sm ring-1 ring-black/5",
        size === "md" ? "w-8 h-8 text-[13px]" : "w-6 h-6 text-[11px] rounded-lg",
        isMike
          ? "bg-gradient-to-br from-indigo-500 to-violet-500"
          : "bg-gradient-to-br from-emerald-500 to-teal-500",
      )}
      aria-hidden="true"
    >
      {isMike ? "M" : "A"}
    </div>
  );
}

export function IdentityTag({ author }: { author: "mike" | "alex" }) {
  const isMike = author === "mike";
  return (
    <div className="flex items-center gap-2">
      <AgentAvatar author={author} />
      <span className="text-sm font-semibold text-slate-800">{isMike ? "Mike" : "Alex"}</span>
      <span
        className={cx(
          "text-[11px] px-1.5 py-0.5 rounded-md font-medium",
          isMike ? "bg-indigo-50 text-indigo-600" : "bg-emerald-50 text-emerald-600",
        )}
      >
        {isMike ? "团队负责人" : "工程师"}
      </span>
    </div>
  );
}
