import type { ExpoSpeechRecognitionErrorCode } from "expo-speech-recognition";
import { useCallback, useEffect, useRef, useState } from "react";

import { speech } from "./speech";

export type DictationProblem = "denied" | "failed";

/** Silence and stopping are not problems: what was said so far is already written. */
const QUIET: ExpoSpeechRecognitionErrorCode[] = ["no-speech", "speech-timeout", "aborted"];
const DENIED: ExpoSpeechRecognitionErrorCode[] = ["not-allowed", "service-not-allowed"];

/**
 * Turkish dictation. Finished phrases are handed to `onText`; the phrase being spoken is exposed
 * as `interim`, so the user sees that the phone is listening.
 */
export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState<DictationProblem | null>(null);
  const onTextRef = useRef(onText);
  const active = useRef(false);

  useEffect(() => {
    onTextRef.current = onText;
  });

  useEffect(() => {
    if (!speech) {
      return;
    }
    let pending = "";
    const show = (text: string) => {
      pending = text;
      setInterim(text);
    };
    const write = (text: string) => {
      if (text.trim()) {
        onTextRef.current(text.trim());
      }
      show("");
    };
    const subscriptions = [
      speech.addListener("result", ({ isFinal, results }) => {
        const text = results[0]?.transcript ?? "";
        if (isFinal) {
          write(text);
        } else {
          show(text);
        }
      }),
      speech.addListener("error", ({ error }) => {
        if (!QUIET.includes(error)) {
          setProblem(DENIED.includes(error) ? "denied" : "failed");
        }
      }),
      speech.addListener("end", () => {
        // Some phones end without finishing the last phrase.
        write(pending);
        active.current = false;
        setListening(false);
      }),
    ];
    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
      if (active.current) {
        speech?.abort();
      }
    };
  }, []);

  const start = useCallback(async () => {
    if (!speech || active.current) {
      return;
    }
    active.current = true;
    setProblem(null);
    try {
      if ((await speech.requestPermissionsAsync()).granted) {
        setListening(true);
        speech.start({
          lang: "tr-TR",
          continuous: true,
          interimResults: true,
          addsPunctuation: true,
        });
        return;
      }
      setProblem("denied");
    } catch {
      setProblem("failed");
    }
    active.current = false;
    setListening(false);
  }, []);

  const stop = useCallback(() => speech?.stop(), []);

  return { supported: speech !== null, listening, interim, problem, start, stop };
}
