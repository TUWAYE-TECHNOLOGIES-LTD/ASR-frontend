import { create } from "zustand";

interface LanguageStore {
  language: "en" | "lug";
  setLanguage: (lang: "en" | "lug") => void;
}

export const languageStore = create<LanguageStore>((set) => ({
  language: "en",
  setLanguage: (lang) => set({ language: lang }),
}));
