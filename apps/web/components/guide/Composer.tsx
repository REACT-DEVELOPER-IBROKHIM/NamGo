"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { AttachIcon, CloseIcon, MicIcon, SendIcon } from "@/components/icons";
import { type Draft, dropDraft, readAttachment } from "@/lib/assistant/attachments";
import { useGuideStore } from "@/lib/assistant/store";
import { useDictation } from "@/lib/assistant/useDictation";
import { useT } from "@/lib/i18n/client";
import { PdfChip } from "./PdfChip";

type Props = {
  pending: boolean;
  onSend: (text: string, draft?: Draft) => void;
};

const MAX_LENGTH = 500;

// Floats just above the tab bar (68px tall, plus a 10px gap)
export function Composer({ pending, onSend }: Props) {
  const t = useT();
  const [text, setText] = useState("");
  const [draft, setDraftState] = useState<Draft>();
  // Mirrors draft, so a pick that finishes later frees the preview that's current then, not one already sent
  const draftRef = useRef<Draft>(undefined);
  const setDraft = (next?: Draft) => {
    draftRef.current = next;
    setDraftState(next);
  };
  // Only the latest pick counts; an older one that finishes late is dropped
  const pickSeq = useRef(0);
  const [rejected, setRejected] = useState(false);
  // What was typed before the mic started; speech is added after it
  const spokenAfter = useRef("");
  const dictation = useDictation((spoken) => {
    const base = spokenAfter.current;
    setText((base ? `${base} ${spoken}` : spoken).slice(0, MAX_LENGTH));
  });
  const hasDraft = text.trim() !== "" || draft !== undefined;
  const canSend = !pending && hasDraft;
  const setHasDraft = useGuideStore((s) => s.setHasDraft);

  // The face listens while there's a draft or the mic is on; leaving the tab clears it so it can't stay stuck listening
  useEffect(() => {
    setHasDraft(hasDraft || dictation.listening);
  }, [hasDraft, dictation.listening, setHasDraft]);
  useEffect(() => () => setHasDraft(false), [setHasDraft]);

  const removeDraft = () => {
    dropDraft(draftRef.current);
    setDraft(undefined);
  };

  const pick = async (file: File) => {
    const seq = ++pickSeq.current;
    setRejected(false);
    const read = await readAttachment(file);
    if (seq !== pickSeq.current) {
      if (read !== "rejected") dropDraft(read);
      return;
    }
    if (read === "rejected") return setRejected(true);
    removeDraft();
    setDraft(read);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    // Cancel, not stop: stop still delivers the last words, which would refill the cleared field
    dictation.cancel();
    spokenAfter.current = "";
    // The sent message keeps showing the photo, so its URL is handed over, not revoked
    onSend(text, draft);
    setText("");
    setDraft(undefined);
    setRejected(false);
  };

  return (
    <>
      {/* Fades the conversation out under the composer and tab bar */}
      <div
        aria-hidden="true"
        className="guide-fade pointer-events-none fixed inset-x-0 bottom-0 h-[calc(max(20px,env(safe-area-inset-bottom))+150px)] bg-linear-to-t from-sand from-70% to-sand/0"
      />
      <form
        onSubmit={submit}
        className="guide-composer fixed inset-x-0 bottom-[calc(max(20px,env(safe-area-inset-bottom))+78px)] mx-auto max-w-app px-4"
      >
        {draft && (
          <div className="relative mb-2 ml-1 w-fit">
            {draft.shown.kind === "image" ? (
              // biome-ignore lint/performance/noImgElement: a local blob preview, next/image can't optimize it
              <img
                src={draft.shown.url}
                alt={t.guide.photo}
                className="size-16 rounded-16 object-cover"
              />
            ) : (
              <PdfChip name={draft.shown.name} className="shadow-[0_1px_2px_rgb(20_20_20/0.06)]" />
            )}
            <button
              type="button"
              onClick={removeDraft}
              aria-label={t.guide.removeAttachment}
              className="on-dark absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-pill bg-ink text-on-dark"
            >
              <CloseIcon width={12} height={12} />
            </button>
          </div>
        )}
        <p aria-live="polite" className="mb-2 ml-3 text-meta text-ink-muted empty:hidden">
          {rejected ? t.guide.fileRejected : ""}
        </p>
        <div className="flex items-center gap-1 rounded-pill bg-card p-1.5 shadow-[0_1px_2px_rgb(20_20_20/0.06),0_8px_24px_-6px_rgb(20_20_20/0.12)]">
          <label className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-pill text-ink-muted transition-colors duration-150 hover:bg-sand has-focus-visible:outline-3 has-focus-visible:outline-coral-text">
            <span className="sr-only">{t.guide.attach}</span>
            <input
              type="file"
              accept="image/*,application/pdf"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) pick(file);
              }}
            />
            <AttachIcon />
          </label>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.guide.placeholder}
            aria-label={t.guide.placeholder}
            maxLength={MAX_LENGTH}
            enterKeyHint="send"
            autoComplete="off"
            className="h-10 min-w-0 flex-1 bg-transparent px-1 text-input outline-none placeholder:text-ink-muted"
          />
          {dictation.supported && (
            <button
              type="button"
              onClick={() => {
                // Stopping still delivers the last words, so the typed text must stay their base
                if (!dictation.listening) spokenAfter.current = text.trim();
                dictation.toggle();
              }}
              aria-pressed={dictation.listening}
              aria-label={dictation.listening ? t.guide.micStop : t.guide.mic}
              className={`flex size-10 flex-none items-center justify-center rounded-pill transition-colors duration-150 ${
                dictation.listening
                  ? "bg-coral-soft text-coral-text"
                  : "text-ink-muted hover:bg-sand"
              }`}
            >
              <MicIcon />
            </button>
          )}
          <button
            type="submit"
            disabled={!canSend}
            // Keeps focus in the field, so the keyboard stays up between messages
            onPointerDown={(e) => e.preventDefault()}
            aria-label={t.guide.send}
            className="on-dark flex size-10 flex-none items-center justify-center rounded-pill bg-ink text-on-dark transition-[transform,opacity] duration-150 ease-out disabled:opacity-30 motion-safe:active:scale-90"
          >
            <SendIcon />
          </button>
        </div>
      </form>
    </>
  );
}
