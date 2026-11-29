import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

/* Minimal typing for the browser Web Speech API (not in lib.dom for all targets). */
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const errors: Record<string, string> = {
  "not-allowed": "Brak zgody na mikrofon. Zezwól na mikrofon w przeglądarce i spróbuj ponownie.",
  "service-not-allowed": "Przeglądarka nie pozwala teraz na rozpoznawanie mowy.",
  "no-speech": "Nie usłyszeliśmy nic. Spróbuj mówić bliżej mikrofonu.",
  network: "Rozpoznawanie mowy wymaga połączenia z internetem.",
  "audio-capture": "Nie znaleziono mikrofonu.",
};

/**
 * Dictation for open answers: speech is turned into editable text (pl-PL).
 * Final phrases are appended to the field; the candidate reviews and edits before sending.
 */
export function DictationButton({
  value,
  onChange,
  label,
  disabled,
}: {
  value: string;
  onChange: (next: string) => void;
  label: string;
  disabled?: boolean;
}) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [message, setMessage] = useState("");
  const recognition = useRef<Recognition | null>(null);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  useEffect(() => () => recognition.current?.abort(), []);
  const Constructor = recognitionConstructor();

  if (!Constructor)
    return (
      <p className="dictation-note">
        Nagrywanie głosem nie działa w tej przeglądarce. Wpisz odpowiedź albo użyj Chrome lub Edge.
      </p>
    );

  function start() {
    const r = new Constructor!();
    r.lang = "pl-PL";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (event) => {
      let pending = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript.trim();
        if (!text) continue;
        if (result.isFinal) {
          const base = latest.current.trimEnd();
          const next = base ? `${base} ${text}` : text;
          latest.current = next;
          onChange(next);
        } else pending += `${text} `;
      }
      setInterim(pending.trim());
    };
    r.onerror = (event) =>
      setMessage(errors[event.error] ?? "Nagrywanie przerwane. Spróbuj ponownie.");
    r.onend = () => {
      setListening(false);
      setInterim("");
    };
    recognition.current = r;
    setMessage("");
    try {
      r.start();
      setListening(true);
    } catch {
      setMessage("Nie udało się uruchomić nagrywania.");
    }
  }

  return (
    <div className="dictation">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        aria-pressed={listening}
        aria-label={listening ? `Zatrzymaj nagranie: ${label}` : `Nagranie głosowe: ${label}`}
        onClick={() => (listening ? recognition.current?.stop() : start())}
      >
        {listening ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
        {listening ? "Zatrzymaj nagranie" : "Nagranie głosowe"}
      </Button>
      <p className="dictation-note" aria-live="polite">
        {listening
          ? interim
            ? `Słucham… ${interim}`
            : "Słucham… Mów naturalnie, tekst pojawi się w polu."
          : message ||
            "Mowa zamieni się w tekst, który możesz poprawić. W Chrome nagranie przetwarza usługa Google."}
      </p>
    </div>
  );
}
