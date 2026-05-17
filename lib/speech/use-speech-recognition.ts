'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult:
    | ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }> }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function getRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export type SpeechRecognitionState = {
  supported: boolean;
  listening: boolean;
  transcript: string;
  error: string | null;
  start: () => void;
  stop: () => void;
};

export function useSpeechRecognition(): SpeechRecognitionState {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const finalRef = useRef('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
  }, []);

  const ensureInstance = useCallback((): SpeechRecognitionLike | null => {
    if (recognitionRef.current) return recognitionRef.current;
    const Ctor = getRecognitionCtor();
    if (!Ctor) return null;
    const r = new Ctor();
    r.continuous = true;
    r.interimResults = true;
    r.lang = typeof navigator !== 'undefined' ? navigator.language || 'en-US' : 'en-US';
    r.onresult = (event) => {
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i] as ArrayLike<{ transcript: string }> & {
          isFinal: boolean;
        };
        const text = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalRef.current = (finalRef.current + ' ' + text).trim();
        } else {
          interimChunk += text;
        }
      }
      setInterim(interimChunk);
    };
    r.onerror = (event) => {
      setError(event.error || 'speech-recognition-error');
      setListening(false);
    };
    r.onend = () => {
      setListening(false);
      setInterim('');
    };
    recognitionRef.current = r;
    return r;
  }, []);

  const start = useCallback(() => {
    const r = ensureInstance();
    if (!r) return;
    finalRef.current = '';
    setInterim('');
    setError(null);
    try {
      r.start();
      setListening(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setListening(false);
    }
  }, [ensureInstance]);

  const stop = useCallback(() => {
    // Flip listening synchronously so the consumer's effects stop firing on
    // the cached transcript before SpeechRecognition's async onend lands —
    // otherwise keystrokes typed in the gap get overwritten.
    setListening(false);
    setInterim('');
    const r = recognitionRef.current;
    if (!r) return;
    try {
      r.stop();
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    return () => {
      const r = recognitionRef.current;
      if (!r) return;
      try {
        r.abort();
      } catch {
        /* ignore */
      }
    };
  }, []);

  const transcript = interim ? `${finalRef.current} ${interim}`.trim() : finalRef.current;

  return { supported, listening, transcript, error, start, stop };
}
