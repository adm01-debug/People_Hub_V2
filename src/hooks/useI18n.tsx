/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState, useCallback, ReactNode, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type Translations = Record<string, string>;

interface I18nContextValue {
  locale: string;
  setLocale: (l: string) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  loading: boolean;
  availableLocales: { code: string; name: string; native_name: string }[];
}

const I18nContext = createContext<I18nContextValue | null>(null);
const STORAGE_KEY = "rh360_locale";
const DEFAULT_LOCALE = "pt-BR";

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) =>
    vars[key] !== undefined ? String(vars[key]) : `{{${key}}}`,
  );
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_LOCALE;
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_LOCALE;
  });

  const setLocale = useCallback((l: string) => {
    localStorage.setItem(STORAGE_KEY, l);
    setLocaleState(l);
  }, []);

  const { data: languages = [] } = useQuery({
    queryKey: ["i18n_languages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("i18n_languages")
        .select("code,name,native_name,is_active")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []) as { code: string; name: string; native_name: string }[];
    },
    staleTime: 1000 * 60 * 30,
  });

  const { data: translations = {}, isLoading } = useQuery({
    queryKey: ["i18n_translations", locale],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("i18n_translations")
        .select("namespace,key,value")
        .eq("language_code", locale);
      if (error) throw error;
      const map: Translations = {};
      for (const r of data ?? []) {
        map[`${r.namespace}:${r.key}`] = r.value;
      }
      return map;
    },
    staleTime: 1000 * 60 * 15,
  });

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const [, ...rest] = key.includes(":") ? key.split(":") : ["common", key];
      const fullKey = key.includes(":") ? key : `common:${rest.join(":") || key}`;
      const val = translations[fullKey] ?? translations[`common:${key}`] ?? key;
      return interpolate(val, vars);
    },
    [translations],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, setLocale, t, loading: isLoading, availableLocales: languages }),
    [locale, setLocale, t, isLoading, languages],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// Fallback sem provider: devolve a propria chave (sem traduzir) em vez de quebrar
// a tela. Mantem componentes isolados (tests, stories) funcionando.
const FALLBACK_I18N: I18nContextValue = {
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key, vars) => interpolate(key, vars),
  loading: false,
  availableLocales: [],
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  return ctx ?? FALLBACK_I18N;
}

export function useTranslation() {
  const { t, locale, setLocale } = useI18n();
  return { t, locale, setLocale };
}
