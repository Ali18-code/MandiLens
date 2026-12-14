import { Mic, Square } from 'lucide-react';
import { useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface VoiceMicButtonProps {
  onTranscript: (text: string) => void;
  className?: string;
}

export function VoiceMicButton({
  onTranscript,
  className = '',
}: VoiceMicButtonProps) {
  const { lang } = useI18n();
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  const toggle = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new Ctor();
    recognition.lang = lang === 'ur' ? 'ur-PK' : 'en-PK';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        onTranscript(spoken);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={
        listening
          ? lang === 'ur'
            ? 'آواز ریکارڈنگ بند کریں'
            : 'Stop voice search'
          : lang === 'ur'
            ? 'اردو میں بول کر تلاش کریں'
            : 'Voice search (English / Urdu)'
      }
      title={
        lang === 'ur'
          ? 'بول کر تلاش کریں (اردو)'
          : 'Voice Search (speak crop or city)'
      }
      className={`inline-flex items-center justify-center rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
        listening
          ? 'animate-pulse border-red-400 bg-red-100 text-red-700'
          : 'border-slate-300 bg-white text-ink hover:bg-slate-50'
      } ${className}`}
    >
      {listening ? (
        <Square className="h-3.5 w-3.5 fill-current" />
      ) : (
        <Mic className="h-4 w-4" />
      )}
    </button>
  );
}
