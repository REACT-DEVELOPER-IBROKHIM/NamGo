"use client";

import type { ChatMessage } from "@/lib/assistant/store";
import { useT } from "@/lib/i18n/client";
import { GuideFace } from "./GuideFace";
import { LiveGuideFace } from "./LiveGuideFace";
import { PdfChip } from "./PdfChip";
import { ReplyCard } from "./ReplyCard";

type Props = {
  messages: ChatMessage[];
  pending: boolean;
  onSuggest: (text: string) => void;
};

const AVATAR = "mt-1 size-7.5 flex-none";

export function Messages({ messages, pending, onSuggest }: Props) {
  const t = useT();
  const last = messages.at(-1);

  return (
    <ol role="log" className="flex flex-col gap-3">
      {messages.map((m) =>
        m.role === "user" ? (
          <li key={m.id} className="guide-message flex flex-col items-end gap-1.5">
            <span className="sr-only">{t.guide.you}:</span>
            {m.attachment?.kind === "image" && (
              // biome-ignore lint/performance/noImgElement: a local blob preview, next/image can't optimize it
              <img
                src={m.attachment.url}
                alt={t.guide.photo}
                className="size-36 rounded-22 rounded-br-md object-cover"
              />
            )}
            {m.attachment?.kind === "pdf" && <PdfChip name={m.attachment.name} />}
            {m.text && (
              <p className="on-dark max-w-[85%] rounded-22 rounded-br-md bg-ink px-4 py-2.5 text-body-lg text-on-dark">
                {m.text}
              </p>
            )}
          </li>
        ) : (
          <li key={m.id} className="guide-message flex gap-2.5">
            {/* Only the newest answer's face is alive, so a long chat isn't full of moving faces */}
            {m === last && !pending ? (
              <LiveGuideFace className={AVATAR} />
            ) : (
              <GuideFace className={AVATAR} />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="max-w-[92%] self-start rounded-22 rounded-tl-md bg-card px-4 py-2.5 text-body-lg">
                {m.reply.text}
              </p>
              {m.reply.card && <ReplyCard card={m.reply.card} />}
              {/* Only the latest answer offers follow-ups, so old chips can't send a stale question */}
              {m === last && !pending && m.reply.suggestions && (
                <ul className="flex flex-wrap gap-2 pt-1">
                  {m.reply.suggestions.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => onSuggest(s)}
                        className="h-9 rounded-pill border-[1.5px] border-ink px-3.5 text-button-md transition-[transform,background-color] duration-150 ease-out hover:bg-card motion-safe:active:scale-95"
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ),
      )}
      {pending && (
        <li className="guide-message flex gap-2.5">
          <LiveGuideFace className={AVATAR} />
          <p className="flex h-11 items-center gap-1 rounded-22 rounded-tl-md bg-card px-4">
            <span className="sr-only">{t.guide.thinking}</span>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                aria-hidden="true"
                style={{ animationDelay: `${i * 0.15}s` }}
                className="guide-dot size-1.75 rounded-full bg-ink-muted"
              />
            ))}
          </p>
        </li>
      )}
    </ol>
  );
}
