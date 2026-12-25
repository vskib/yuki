import { useCallback, useEffect, useRef, useState } from "react";

/** The parts of the browser's speech recognition used here. Safari and Chrome still prefix it. */
interface Recognition {
  lang: string;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type Host = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const Speech =
  (window as Host).SpeechRecognition ??
  (window as Host).webkitSpeechRecognition;
/** Some installed iPhone apps never answer at all, so give up after this long. */
const NO_ANSWER_MS = 10_000;
const LANGUAGES = ["en-PH", "en-US"];

export type SpeechProblem = "silent" | "blocked" | "unavailable";

/** Voice typing through the phone's own speech service. `onText` gets everything heard so far. */
export function useSpeech(
  onText: (text: string) => void,
  onProblem: (problem: SpeechProblem) => void,
) {
  const [listening, setListening] = useState(false);
  const current = useRef<Recognition | null>(null);
  const latest = useRef({ onText, onProblem });
  useEffect(() => {
    latest.current = { onText, onProblem };
  });

  const listen = useCallback((language = 0) => {
    if (!Speech || (current.current && language === 0)) return;
    const speech = new Speech();
    let problem: SpeechProblem | null = null;
    let heard = false;
    let retry = false;
    const finish = () => {
      clearTimeout(timer);
      if (current.current !== speech) return; // closed, or already finished
      current.current = null;
      if (retry) return listen(language + 1);
      setListening(false);
      if (problem || !heard) latest.current.onProblem(problem ?? "silent");
    };
    const timer = setTimeout(() => {
      problem = "unavailable";
      finish();
      speech.abort();
    }, NO_ANSWER_MS);
    speech.lang = LANGUAGES[language]!;
    speech.interimResults = true;
    speech.onstart = () => clearTimeout(timer);
    speech.onresult = ({ results }) => {
      if (current.current !== speech) return;
      const text = Array.from(results, (r) => r[0]?.transcript ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (!text) return;
      heard = true;
      latest.current.onText(text);
    };
    speech.onerror = ({ error }) => {
      if (error === "language-not-supported" && language + 1 < LANGUAGES.length)
        retry = true;
      else if (error === "not-allowed") problem = "blocked";
      else if (error !== "no-speech" && error !== "aborted")
        problem = "unavailable";
    };
    speech.onend = finish;
    current.current = speech;
    setListening(true);
    try {
      speech.start();
    } catch {
      problem = "unavailable";
      finish();
    }
  }, []);

  const stop = useCallback(() => current.current?.stop(), []);
  // Closing the chat turns the microphone off.
  useEffect(
    () => () => {
      const speech = current.current;
      current.current = null;
      speech?.abort();
    },
    [],
  );

  return {
    supported: Boolean(Speech),
    listening,
    start: useCallback(() => listen(), [listen]),
    stop,
  };
}
