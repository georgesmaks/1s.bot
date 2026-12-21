"use client";

import { usePublishAssistantContext, type AssistantPageContextInput } from "@/lib/assistant-context";

export default function AssistantContextPublisher({ context }: { context: AssistantPageContextInput }) {
  usePublishAssistantContext(context);
  return null;
}
