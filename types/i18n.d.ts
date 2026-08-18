import "i18next";
import type en from "../locales/en.json";

/**
 * Extend i18next's DefaultResources so that the `t()` function returned by
 * `useTranslation()` (and by our `useLang()` wrapper) is fully typed against
 * the English locale file.  Any misspelled or missing key will produce a
 * TypeScript compile-time error.
 */
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: {
      translation: typeof en;
    };
  }
}
