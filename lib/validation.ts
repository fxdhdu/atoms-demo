import { z } from "zod";
import { MAX_MESSAGE_LENGTH } from "./types";

export const createProjectSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "消息不能为空")
    .max(MAX_MESSAGE_LENGTH, `消息不能超过 ${MAX_MESSAGE_LENGTH} 字`),
});

export const createMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "消息不能为空")
    .max(MAX_MESSAGE_LENGTH, `消息不能超过 ${MAX_MESSAGE_LENGTH} 字`),
});

export const reorderQueueSchema = z.object({
  messageIds: z.array(z.string().min(1)).min(1).max(200),
});

export const feedbackSchema = z.object({
  value: z.union([z.literal("up"), z.literal("down"), z.null()]),
});

export const restoreSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("version"), versionId: z.string().min(1) }),
  z.object({ type: z.literal("message"), messageId: z.string().min(1) }),
]);

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "参数不合法";
}
