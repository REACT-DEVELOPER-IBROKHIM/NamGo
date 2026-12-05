"use client";

import type { SightFeature } from "@namgo/shared";
import { useEffect, useRef, useState } from "react";
import { CloseIcon, LandmarkIcon } from "@/components/icons";
import { useLocale, useT } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n/config";
import { useReducedMotion } from "@/lib/useReducedMotion";

type SightPreviewProps = { sight: SightFeature; onClose: () => void };

type Status = "loading" | "ready" | "failed";

// A sheet with the sight's model to turn around. A modal <dialog> brings Esc, focus and the
// backdrop. Ported from the NamGo 3D map kit's model-preview.js
export function SightPreview({ sight, onClose }: SightPreviewProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [viewer, setViewer] = useState<HTMLElement | null>(null);
  const [hasViewer, setHasViewer] = useState(false);
  const [status, setStatus] = useState<Status>("loading");
  const isReduced = useReducedMotion();
  const t = useT();
  const locale = useLocale();
  const { name, model3d } = sight.properties;
  // The name in the other two languages, as the kit shows it
  const otherNames = LOCALES.filter((other) => other !== locale).map((other) => name[other]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    // The dialog fills the screen, so a tap on it or its layout box missed the sheet.
    // Esc is the keyboard's way out, handled by the dialog itself
    const closeOutside = (event: MouseEvent) => {
      if (event.target === element || event.target === element.firstElementChild) element.close();
    };
    element.addEventListener("click", closeOutside);
    element.showModal();
    // Rather than the viewer, which would turn the model on the first arrow key
    closeButton.current?.focus();
    return () => element.removeEventListener("click", closeOutside);
  }, []);

  // The viewer is a web component that needs the browser, and is only loaded when a sight opens
  useEffect(() => {
    let isCurrent = true;
    import("@google/model-viewer").then(
      () => isCurrent && setHasViewer(true),
      (error: unknown) => {
        console.error(error);
        if (isCurrent) setStatus("failed");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (!viewer) return;
    const onLoad = () => setStatus("ready");
    const onError = () => setStatus("failed");
    viewer.addEventListener("load", onLoad);
    viewer.addEventListener("error", onError);
    return () => {
      viewer.removeEventListener("load", onLoad);
      viewer.removeEventListener("error", onError);
    };
  }, [viewer]);

  return (
    <dialog
      ref={dialog}
      aria-label={name[locale]}
      // Esc closes the dialog itself, which then reports it here
      onClose={onClose}
      className="m-0 size-full max-h-none max-w-none bg-transparent p-0 backdrop:bg-ink/40 backdrop:transition-opacity backdrop:duration-300 starting:backdrop:opacity-0"
    >
      <div className="mx-auto grid min-h-full max-w-app items-end px-4 pb-[calc(max(20px,env(safe-area-inset-bottom))+80px)]">
        <section className="relative rounded-28 bg-card p-3 shadow-lg transition duration-300 ease-out starting:opacity-0 motion-safe:starting:translate-y-10">
          <div className="relative h-[min(52dvh,360px)] overflow-hidden rounded-20 bg-sand">
            {hasViewer && model3d && (
              <model-viewer
                ref={setViewer}
                src={model3d.url}
                alt={t.sight.model(name[locale])}
                camera-controls=""
                auto-rotate={isReduced ? undefined : ""}
                shadow-intensity="1"
                exposure="1.05"
                camera-orbit="35deg 70deg auto"
                interaction-prompt="none"
                className="block size-full"
              />
            )}
            {status !== "ready" && (
              <p
                role="status"
                className="pointer-events-none absolute inset-0 grid place-items-center content-center gap-2 text-meta text-ink-muted"
              >
                <LandmarkIcon
                  width={32}
                  height={32}
                  className={status === "loading" ? "motion-safe:animate-pulse" : undefined}
                />
                {status === "loading" ? t.sight.loading : t.sight.failed}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label={t.sight.close}
            ref={closeButton}
            onClick={() => dialog.current?.close()}
            className="absolute top-5 right-5 grid size-11 cursor-pointer place-items-center rounded-full bg-card shadow-md"
          >
            <CloseIcon />
          </button>
          <div className="px-1.5 pt-3 pb-1">
            <h2 className="text-card-title">{name[locale]}</h2>
            <p className="mt-1 text-meta text-ink-muted">{otherNames.join(" · ")}</p>
            <p className="mt-2 text-meta text-ink-muted">
              {t.sight.hint}. {t.sight.stylized}.
            </p>
          </div>
        </section>
      </div>
    </dialog>
  );
}
