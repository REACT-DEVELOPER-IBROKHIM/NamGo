import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";

export const SPEECH_LANG: Record<Locale, string> = { en: "en-US", uz: "uz-UZ", ru: "ru-RU" };

// TypeScript's DOM lib has no types for Web Speech recognition; only what this hook uses
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionClass = new () => Recognition;

const findRecognition = (): RecognitionClass | undefined => {
  const w = window as unknown as Record<string, RecognitionClass | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** Speech to text in the browser. onText gets everything heard so far in this session */
export function useDictation(onText: (transcript: string) => void) {
  const locale = useLocale();
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition>(undefined);
  // The latest callback, so a session started earlier never writes with stale composer state
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  // Checked after mount, so the server render and the first client render agree (no mic)
  useEffect(() => setSupported(findRecognition() !== undefined), []);
  // Leaving the Guide mid-sentence stops the mic
  useEffect(() => () => recognition.current?.abort(), []);

  const toggle = useCallback(() => {
    if (recognition.current) return recognition.current.stop();
    const Recognition = findRecognition();
    if (!Recognition) return;

    const r = new Recognition();
    r.lang = SPEECH_LANG[locale];
    r.interimResults = true;
    r.continuous = false;
    r.onresult = ({ results }) =>
      onTextRef.current(
        Array.from(results, (result) => result[0]?.transcript ?? "")
          .join("")
          .trim(),
      );
    // A denied mic or no speech ends the session quietly, like a stop
    r.onend = r.onerror = () => {
      recognition.current = undefined;
      setListening(false);
    };
    recognition.current = r;
    r.start();
    setListening(true);
  }, [locale]);

  /** Ends the session and drops any words still on their way */
  const cancel = useCallback(() => {
    const r = recognition.current;
    if (!r) return;
    r.onresult = null;
    r.abort();
  }, []);

  return { supported, listening, toggle, cancel };
}
