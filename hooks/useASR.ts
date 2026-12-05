import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { transcribeAudio } from '../services/asr.service';
import { captureAccount } from '../services/account-storage';
import { useLang } from '../contexts/LanguageContext';
import { backendLanguage } from '../services/speech-policy';

export function useASR() {
  const { lang } = useLang();
  const [isProcessing,setIsProcessing] = useState(false);
  const [result,setResult] = useState<string | null>(null);
  const [error,setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const revision = useRef(0);
  const reset = useCallback(() => {
    revision.current++; request.current?.abort(); request.current=null;
    setResult(null); setError(null); setIsProcessing(false);
  },[]);
  useEffect(() => { reset(); return reset; },[lang,reset]);
  useFocusEffect(useCallback(() => () => reset(),[reset]));
  const processAudio = useCallback(async (audioUri: string) => {
    request.current?.abort(); const controller = new AbortController(); request.current=controller;
    const ticket = ++revision.current;
    const account = captureAccount();
    const current = () => { account.assertCurrent(); return ticket===revision.current && !controller.signal.aborted; };
    setIsProcessing(true); setError(null); setResult(null);
    try {
      const response=await transcribeAudio(audioUri,0,0,{ signal:controller.signal,language:backendLanguage(lang) });
      if (current()) setResult(response.transcription);
    } catch (failure) {
      try { if (current()) setError(failure instanceof Error ? failure.message : 'Transcription failed. Please retry.'); } catch { /* Account changed. */ }
    } finally { if (ticket===revision.current) setIsProcessing(false); }
  },[lang]);
  return { isProcessing,result,transcription:result,error,
    status:isProcessing ? 'processing' : result ? 'done' : error ? 'error' : 'idle',
    processAudio,transcribe:processAudio,reset };
}
