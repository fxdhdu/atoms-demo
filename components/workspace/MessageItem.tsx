import { cx } from "@/lib/client";
import type { MessageState, VersionState } from "@/lib/types";
import { ActivityCard } from "./ActivityCard";
import { BriefCard } from "./BriefCard";
import { IdentityTag } from "./IdentityTag";
import { MessageActions } from "./MessageActions";
import { VersionCard } from "./VersionCard";

export function MessageItem({
  projectId,
  message,
  versions,
  previewVersionId,
  busy,
  onPreviewVersion,
  onChanged,
}: {
  projectId: string;
  message: MessageState;
  versions: VersionState[];
  previewVersionId: string | null;
  busy: boolean;
  onPreviewVersion: (versionId: string) => void;
  onChanged: () => void;
}) {
  if (message.author === "system") {
    return (
      <div className="flex justify-center py-1">
        <div className="max-w-full rounded-full bg-slate-100 px-3.5 py-1.5 text-center text-[12px] text-slate-500">
          {message.content}
        </div>
      </div>
    );
  }

  if (message.author === "user") {
    return (
      <div className="flex flex-col items-end gap-1 animate-fade-up">
        <div className="max-w-[86%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-slate-900 px-4 py-2.5 text-[13.5px] leading-relaxed text-white shadow-sm">
          {message.content}
        </div>
        {message.status === "stopped" && (
          <span className="text-[11px] text-amber-600">已中断</span>
        )}
        {message.status === "failed" && <span className="text-[11px] text-rose-600">执行失败</span>}
      </div>
    );
  }

  const isAgent = message.author === "mike" || message.author === "alex";
  if (!isAgent) return null;

  const version = message.versionId ? (versions.find((v) => v.id === message.versionId) ?? null) : null;

  return (
    <div className="animate-fade-up">
      <IdentityTag author={message.author} />

      {message.content && (
        <p className="mt-1.5 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-slate-700">
          {message.content}
        </p>
      )}

      {message.brief && <BriefCard brief={message.brief} revision={message.briefRevision} />}

      {version && (
        <VersionCard
          projectId={projectId}
          version={version}
          isCurrent={version.id === versions[0]?.id}
          previewing={previewVersionId === version.id}
          busy={busy}
          onPreview={() => onPreviewVersion(version.id)}
          onChanged={onChanged}
        />
      )}

      {message.error && (
        <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-700">
          {message.error}
        </div>
      )}

      <ActivityCard key={message.status} steps={message.activity} status={message.status} />

      <MessageActions projectId={projectId} message={message} busy={busy} onChanged={onChanged} />
    </div>
  );
}

export function TypingIndicator({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5 text-xs text-slate-500">
      <span className="dot-pulse inline-flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
      </span>
      <span className={cx("text-slate-500")}>{label}</span>
    </div>
  );
}
