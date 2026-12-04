import type { AssistantReply, GuideTurn } from "@namgo/shared";
import { create } from "zustand";

export type ChatMessage =
  | { id: string; role: "user"; text: string; photoUrl?: string }
  | { id: string; role: "guide"; reply: AssistantReply; failed?: true };

type GuideStore = {
  messages: ChatMessage[];
  /** Waiting for an answer; lives here so the tab-bar face can think from any screen */
  pending: boolean;
  /** The composer holds text or a photo, so the face listens */
  hasDraft: boolean;
  lastReplyAt?: number;
  add: (message: ChatMessage) => void;
  setPending: (pending: boolean) => void;
  setHasDraft: (hasDraft: boolean) => void;
};

// Lives for the session, so leaving the tab and coming back keeps the conversation
export const useGuideStore = create<GuideStore>((set) => ({
  messages: [],
  pending: false,
  hasDraft: false,
  add: (message) =>
    set(({ messages, lastReplyAt }) => ({
      messages: [...messages, message],
      lastReplyAt: message.role === "guide" ? Date.now() : lastReplyAt,
    })),
  setPending: (pending) => set({ pending }),
  setHasDraft: (hasDraft) => set({ hasDraft }),
}));

/** The conversation as the guide reads it: text only, without cards, photos or connection errors */
export const toHistory = (messages: ChatMessage[]): GuideTurn[] =>
  messages.flatMap((m): GuideTurn[] => {
    if (m.role === "user") return [{ role: "user", text: m.text }];
    return m.failed ? [] : [{ role: "guide", text: m.reply.text }];
  });
