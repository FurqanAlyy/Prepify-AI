import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, AlertCircle } from 'lucide-react';

/**
 * Voice-to-text button using the Web Speech API.
 * Appends recognized transcript to the current answer text.
 * Gracefully degrades on unsupported browsers (Firefox, Safari < 14.1).
 *
 * @param {{ onTranscript: (text: string) => void, disabled: boolean }} props
 */
export default function VoiceInputButton({ onTranscript, disabled }) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);

    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;       // keep recording until user stops
    recognition.interimResults = true;   // show partial results live

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript + ' ';
        } else {
          interim += transcript;
        }
      }

      setInterimText(interim);

      if (final) {
        onTranscript(final);
        setInterimText('');
      }
    };

    recognition.onerror = (event) => {
      console.warn('[SpeechRecognition] error:', event.error);
      setIsListening(false);
      setInterimText('');
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText('');
    };

    recognition.start();
    recognitionRef.current = recognition;
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
  };

  const toggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  if (!isSupported) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-neutral-600">
        <AlertCircle size={12} />
        Voice input requires Chrome or Edge
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
          isListening
            ? 'bg-red-500/10 border-red-500/40 text-red-400 hover:bg-red-500/20'
            : 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:border-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed'
        }`}
      >
        {isListening ? (
          <>
            <MicOff size={13} className="animate-pulse" />
            Stop Recording
          </>
        ) : (
          <>
            <Mic size={13} />
            Voice Input
          </>
        )}
      </button>

      {/* Live interim transcript indicator */}
      {interimText && (
        <span className="text-xs text-neutral-500 italic truncate max-w-xs">
          "{interimText}…"
        </span>
      )}
    </div>
  );
}
