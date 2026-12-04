"use client";

import { type FormEvent, useEffect, useState } from "react";
import { CameraIcon, CloseIcon, SendIcon } from "@/components/icons";
import { useGuideStore } from "@/lib/assistant/store";
import { useT } from "@/lib/i18n/client";

type Props = {
  pending: boolean;
  onSend: (text: string, photoUrl?: string) => void;
};

// Floats just above the tab bar (68px tall, plus a 10px gap)
export function Composer({ pending, onSend }: Props) {
  const t = useT();
  const [text, setText] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string>();
  const hasDraft = text.trim() !== "" || photoUrl !== undefined;
  const canSend = !pending && hasDraft;
  const setHasDraft = useGuideStore((s) => s.setHasDraft);

  // The face listens while there's a draft; leaving the tab clears it so it can't stay stuck listening
  useEffect(() => {
    setHasDraft(hasDraft);
  }, [hasDraft, setHasDraft]);
  useEffect(() => () => setHasDraft(false), [setHasDraft]);

  const removePhoto = () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(undefined);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    // The sent message keeps showing the photo, so its URL is handed over, not revoked
    onSend(text, photoUrl);
    setText("");
    setPhotoUrl(undefined);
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
        {photoUrl && (
          <div className="relative mb-2 ml-1 size-16">
            {/* biome-ignore lint/performance/noImgElement: a local blob preview, next/image can't optimize it */}
            <img src={photoUrl} alt={t.guide.photo} className="size-full rounded-16 object-cover" />
            <button
              type="button"
              onClick={removePhoto}
              aria-label={t.guide.removePhoto}
              className="on-dark absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-pill bg-ink text-on-dark"
            >
              <CloseIcon width={12} height={12} />
            </button>
          </div>
        )}
        <div className="flex items-center gap-1 rounded-pill bg-card p-1.5 shadow-[0_1px_2px_rgb(20_20_20/0.06),0_8px_24px_-6px_rgb(20_20_20/0.12)]">
          <label className="flex size-10 flex-none cursor-pointer items-center justify-center rounded-pill text-ink-muted transition-colors duration-150 hover:bg-sand has-focus-visible:outline-3 has-focus-visible:outline-coral-text">
            <span className="sr-only">{t.guide.attach}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                removePhoto();
                setPhotoUrl(URL.createObjectURL(file));
              }}
            />
            <CameraIcon />
          </label>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.guide.placeholder}
            aria-label={t.guide.placeholder}
            maxLength={500}
            enterKeyHint="send"
            autoComplete="off"
            className="h-10 min-w-0 flex-1 bg-transparent px-1 text-input outline-none placeholder:text-ink-muted"
          />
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
