import { ENDPOINTS } from "../constants/config";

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
): Promise<string> {
  const cleanedText = text.trim();
  if (!cleanedText) return "";
  if (sourceLanguage === targetLanguage) return cleanedText;

  const payload: TranslateRequest = {
    text: cleanedText,
    source_language: sourceLanguage,
    target_language: targetLanguage,
  };

  const response = await fetch(ENDPOINTS.translate, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Translation failed (${response.status}): ${body || response.statusText}`,
    );
  }

  const data = (await response.json()) as TranslateResponse;
  return (data.translation ?? data.translated_text ?? cleanedText).trim();
}
