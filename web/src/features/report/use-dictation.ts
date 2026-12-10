"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/** The part of the Web Speech API used here; browsers ship it as SpeechRecognition or webkit…. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((event: {
        resultIndex: number;
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => void)
    | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};
type RecognitionClass = new () => Recognition;

function recognitionClass(): RecognitionClass | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  const w = window as unknown as {
    SpeechRecognition?: RecognitionClass;
    webkitSpeechRecognition?: RecognitionClass;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const subscribe = () => () => {};

/**
 * Turkish dictation for the description (plan, day 12). Final phrases are handed to `onText`;
 * the phrase being spoken is exposed as `interim` so the field can show it greyed out.
 */
export function useDictation(onText: (text: string) => void) {
  const supported = useSyncExternalStore(
    subscribe,
    () => recognitionClass() !== undefined,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);

  useEffect(() => {
    onTextRef.current = onText;
  });

  const stop = useCallback(() => recognition.current?.stop(), []);

  const start = useCallback(() => {
    const Klass = recognitionClass();
    if (!Klass || recognition.current) {
      return;
    }
    const r = new Klass();
    r.lang = "tr-TR";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (event) => {
      let pending = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          onTextRef.current(result[0].transcript.trim());
        } else {
          pending += result[0].transcript;
        }
      }
      setInterim(pending);
    };
    r.onend = () => {
      recognition.current = null;
      setListening(false);
      setInterim("");
    };
    r.onerror = () => r.stop();
    recognition.current = r;
    setListening(true);
    r.start();
  }, []);

  useEffect(() => () => recognition.current?.stop(), []);

  return { supported, listening, interim, start, stop };
}
