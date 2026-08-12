import { create } from "zustand";

export type BackendLanguage = "en" | "lug" | "sw";

interface LanguageStore {
  language: BackendLanguage;
  setLanguage: (lang: BackendLanguage) => void;
}

export const languageStore = create<LanguageStore>((set) => ({
  language: "en",
  setLanguage: (lang) => set({ language: lang }),
}));
