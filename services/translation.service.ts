import { backendAuthHeaders } from "./backend-auth";
import { ENDPOINTS } from "../constants/config";
import { SPEECH_POLICY } from './speech-policy';
import { captureAccount } from './account-storage';
import { measureSpeech } from './speech-diagnostics';

export type TranslationLanguage = "en" | "lug" | "sw";

type TranslateRequest = {
  text: string;
  source_language: TranslationLanguage;
  target_language: TranslationLanguage;
};

type TranslateResponse = {
  translation?: string;
  translated_text?: string;
};

export async function translateText(
  text: string,
  sourceLanguage: TranslationLanguage,
  targetLanguage: TranslationLanguage,
  signal?: AbortSignal,
): Promise<string> {
  const cleanedText = text.trim();
  if (!cleanedText) return "";
  if (sourceLanguage === targetLanguage) return cleanedText;
  if (cleanedText.length > 500) throw new Error('Please translate messages of up to 500 characters at a time.');
  if (!SPEECH_POLICY.translationEnabled) throw new Error('Translation is currently unavailable. Your original message is unchanged.');
  const account = captureAccount();
  const finish = measureSpeech('translation');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort',cancel,{ once:true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(cancel,60000);

  const payload: TranslateRequest = {
    text: cleanedText,
    source_language: sourceLanguage,
    target_language: targetLanguage,
  };

  try {
  const auth = await backendAuthHeaders();
  account.assertCurrent();
  if (controller.signal.aborted) throw new Error('Translation request cancelled');
  const response = await fetch(ENDPOINTS.translate, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...auth,
    },
    body: JSON.stringify(payload),
    signal:controller.signal,
  });
  account.assertCurrent();

  if (!response.ok) {
    throw new Error('Translation is unavailable. Your original message is unchanged.');
  }

  const data = (await response.json()) as TranslateResponse;
  account.assertCurrent();
  if (controller.signal.aborted) throw new Error('Translation request cancelled');
  const result=data.translation ?? data.translated_text;
  const translated = typeof result==='string' ? result.trim() : '';
  if (!translated) throw new Error('No translation was returned. Your original message is unchanged.');
  finish('ok'); return translated;
  } catch (error) { finish(signal?.aborted ? 'cancelled' : 'failed'); throw error; }
  finally { clearTimeout(timer); signal?.removeEventListener('abort',cancel); }
}
