import type { AssistantReply } from "@namgo/shared";
import { create } from "zustand";

export type ChatMessage =
  | { id: string; role: "user"; text: string; photoUrl?: string }
  | { id: string; role: "guide"; reply: AssistantReply };

type GuideStore = {
  messages: ChatMessage[];
  add: (message: ChatMessage) => void;
};

// Lives for the session, so leaving the tab and coming back keeps the conversation
export const useGuideStore = create<GuideStore>((set) => ({
  messages: [],
  add: (message) => set(({ messages }) => ({ messages: [...messages, message] })),
}));
