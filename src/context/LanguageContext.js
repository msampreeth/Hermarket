"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import en from "@/locales/en.json";
import kn from "@/locales/kn.json";
import hi from "@/locales/hi.json";
import te from "@/locales/te.json";

const STORAGE_KEY = "hermarket_language";

const TRANSLATIONS = { en, kn, hi, te };

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "hi", label: "हिन्दी" },
  { code: "te", label: "తెలుగు" },
];

export function isSupportedLanguage(code) {
  return Boolean(code && Object.prototype.hasOwnProperty.call(TRANSLATIONS, code));
}

function getNestedValue(obj, keyPath) {
  if (!obj || typeof keyPath !== "string") return undefined;
  const parts = keyPath.split(".");
  let current = obj;
  for (const part of parts) {
    if (
      current &&
      typeof current === "object" &&
      Object.prototype.hasOwnProperty.call(current, part)
    ) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === "string" ? current : undefined;
}

function interpolate(template, placeholders) {
  if (!placeholders || typeof placeholders !== "object") {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, token) => {
    if (Object.prototype.hasOwnProperty.call(placeholders, token)) {
      const val = placeholders[token];
      return val === null || val === undefined ? "" : String(val);
    }
    return match;
  });
}

const LanguageContext = createContext({
  language: "en",
  setLanguage: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState("en");

  // Hydrate saved language from localStorage asynchronously (React 19 friendly)
  useEffect(() => {
    let cancelled = false;
    async function hydrateLanguage() {
      await Promise.resolve();
      if (cancelled || typeof window === "undefined") return;
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (isSupportedLanguage(saved)) {
          setLanguageState(saved);
        }
      } catch {
        // Ignore storage access errors
      }
    }
    hydrateLanguage();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep <html lang="..."> synced with the active language
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = useCallback((nextCode) => {
    const safeCode = isSupportedLanguage(nextCode) ? nextCode : "en";
    setLanguageState(safeCode);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, safeCode);
      } catch {
        // Ignore storage errors
      }
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = safeCode;
    }
  }, []);

  const t = useCallback(
    (key, placeholders) => {
      const activeDict = TRANSLATIONS[language] || en;
      const raw =
        getNestedValue(activeDict, key) ??
        getNestedValue(en, key) ??
        key;
      return interpolate(raw, placeholders);
    },
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
    }),
    [language, setLanguage, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

