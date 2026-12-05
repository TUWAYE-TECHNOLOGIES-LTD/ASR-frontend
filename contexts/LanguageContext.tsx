import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { languageStore, BackendLanguage } from "../store/language.store";
import { useTranslation } from "react-i18next";

// Import and initialise i18n once for the whole app.
import i18n from "../lib/i18n";

// Re-export TranslationKey from the JSON shape so consumers can type-check
// keys they pass to t().
import type en from "../locales/en.json";
export type TranslationKey = keyof typeof en;

// ─── Language codes ──────────────────────────────────────────────────────────

export type Lang = "EN" | "LG" | "SW";

/** Maps UI lang code → backend language code used by ASR / TTS / scoring */
export function langToBackend(lang: Lang): BackendLanguage {
  if (lang === "LG") return "lug";
  if (lang === "SW") return "sw";
  return "en";
}

/** Maps UI lang code → i18next language code */
function langToI18n(lang: Lang): string {
  if (lang === "LG") return "lg";
  if (lang === "SW") return "sw";
  return "en";
}

// ─── Context type ────────────────────────────────────────────────────────────

type LanguageContextType = {
  lang: Lang;
  language: string; // alias used by some screens
  setLang: (l: Lang) => void;
  interfaceLang: Lang;
  applyPreferences: (interfaceLanguage:Lang,speechLanguage:Lang)=>void;
};

// ─── Context ─────────────────────────────────────────────────────────────────

const LanguageContext = createContext<LanguageContextType>({
  lang: "EN",
  language: "EN",
  setLang: () => {},
  interfaceLang:'EN',applyPreferences:()=>{},
});

// ─── Provider ────────────────────────────────────────────────────────────────

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("EN");
  const [interfaceLang,setInterfaceLang]=useState<Lang>('EN');
  const accountPreferencesApplied=useRef(false);
  const applyPreferences=useCallback((uiLanguage:Lang,speechLanguage:Lang)=>{
    accountPreferencesApplied.current=true;
    setLangState(speechLanguage);setInterfaceLang(uiLanguage);
    void i18n.changeLanguage(langToI18n(uiLanguage));
    const backend=langToBackend(speechLanguage);
    if(languageStore.getState().language!==backend)languageStore.getState().setLanguage(backend);
  },[]);

  // On mount: read persisted language from AsyncStorage, then sync everything.
  useEffect(() => {
    AsyncStorage.getItem("app_language").then((saved) => {
      if(accountPreferencesApplied.current)return;
      if (saved === "EN" || saved === "LG" || saved === "SW") {
        applyLang(saved);
        return;
      }
      // Fall back to whatever the backend store has already set.
      const currentLang = languageStore.getState().language;
      if (currentLang === "lug") applyLang("LG");
      else if (currentLang === "sw") applyLang("SW");
      else applyLang("EN");
    });

    // Stay in sync when the backend language store changes externally
    // (e.g. ASR service switches language).
    // NOTE: We only update React state + i18n here — we do NOT call the full
    // applyLang() because that would call languageStore.setLanguage() again,
    // triggering this subscriber and creating an infinite loop.
    const unsubscribe = languageStore.subscribe((state) => {
      const next: Lang =
        state.language === "lug" ? "LG" : state.language === "sw" ? "SW" : "EN";
      // Speech/content language can differ from the interface preference.
      setLangState(next);
    });

    return unsubscribe;
  }, []);

  /** Single source of truth for language application — updates state,
   *  i18next, the backend store, and AsyncStorage in one place.
   *
   *  IMPORTANT: Only calls languageStore.setLanguage when the stored value
   *  actually changes.  Without this guard, the store subscriber above would
   *  fire on every call to applyLang, which would re-enter applyLang and
   *  cause an infinite recursion / stack overflow. */
  function applyLang(l: Lang, persist = false) {
    setLangState(l);
    setInterfaceLang(l);
    i18n.changeLanguage(langToI18n(l));
    const backendLang: BackendLanguage =
      l === "LG" ? "lug" : l === "SW" ? "sw" : "en";
    if (languageStore.getState().language !== backendLang) {
      languageStore.getState().setLanguage(backendLang);
    }
    if (persist) {
      AsyncStorage.setItem("app_language", l);
    }
  }

  /** Called by UI controls (LanguageToggle, LanguageDropdownModal, etc.) */
  const setLang = (l: Lang) => applyLang(l, true);

  return (
    <LanguageContext.Provider value={{ lang, language: lang, setLang, interfaceLang, applyPreferences }}>
      {children}
    </LanguageContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useLang() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLang must be used within a LanguageProvider");
  }
  // useTranslation subscribes to i18next language-change events, so every
  // component calling useLang() will re-render automatically when the language
  // is switched — this is what was missing and caused SW/LG not to update.
  const { t: rawT } = useTranslation();
  const t = (key: TranslationKey): string => rawT(key);
  return { ...context, t };
}
