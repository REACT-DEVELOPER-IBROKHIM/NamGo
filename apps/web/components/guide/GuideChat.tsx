"use client";

import { type ComponentType, type SVGProps, useEffect, useRef } from "react";
import { GuideIcon, PhoneIcon, RestaurantIcon, RouteIcon } from "@/components/icons";
import { askGuide } from "@/lib/assistant/actions";
import type { Draft } from "@/lib/assistant/attachments";
import { toHistory, useGuideStore } from "@/lib/assistant/store";
import { useT } from "@/lib/i18n/client";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { Composer } from "./Composer";
import { Messages } from "./Messages";

type Starter = {
  key: keyof Dictionary["guide"]["starters"];
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  tone: string;
};

const STARTERS: Starter[] = [
  { key: "taxi", Icon: RouteIcon, tone: "bg-sun-soft" },
  { key: "prices", Icon: RestaurantIcon, tone: "bg-pink-soft" },
  { key: "report", Icon: GuideIcon, tone: "bg-card" },
  { key: "emergency", Icon: PhoneIcon, tone: "bg-coral-soft" },
];

export function GuideChat() {
  const t = useT();
  const { messages, add, pending, setPending } = useGuideStore();
  const end = useRef<HTMLDivElement>(null);

  // Keeps the newest message and the typing bubble in view
  useEffect(() => {
    if (messages.length || pending)
      end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, pending]);

  const send = async (input: string, draft?: Draft) => {
    const text = input.trim();
    if (pending || (!text && !draft)) return;
    // Read before adding, so the new message isn't also sent as history
    const history = toHistory(messages);
    add({ id: crypto.randomUUID(), role: "user", text, attachment: draft?.shown });
    // Pending lives in the store, so the tab-bar face thinks even if the user leaves the chat
    setPending(true);
    try {
      const reply = await askGuide(text, history, draft?.attachment);
      add({ id: crypto.randomUUID(), role: "guide", reply });
    } catch {
      add({
        id: crypto.randomUUID(),
        role: "guide",
        reply: { text: t.guide.offline },
        failed: true,
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <div className="px-5 pt-5">
        {messages.length === 0 ? (
          <ul className="grid grid-cols-2 gap-2.5">
            {STARTERS.map(({ key, Icon, tone }) => (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => send(t.guide.starters[key])}
                  className={`flex h-28 w-full flex-col justify-between rounded-24 p-4 text-left transition-transform duration-150 ease-out motion-safe:active:scale-[0.97] ${tone}`}
                >
                  <Icon width={22} height={22} />
                  <span className="text-card-title">{t.guide.starters[key]}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Messages messages={messages} pending={pending} onSuggest={send} />
        )}
        {/* Room under the last message for the composer */}
        <div ref={end} className="h-20 scroll-mb-32" />
      </div>
      <Composer pending={pending} onSend={send} />
    </>
  );
}
