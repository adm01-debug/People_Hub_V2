import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";

type Theme = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  toggleTheme: () => void;
  setTheme: (t: Theme) => void;
  highContrast: boolean;
  setHighContrast: (b: boolean) => void;
  toggleHighContrast: () => void;
  resetHighContrastToSystem: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = "rh360-theme";
const HC_STORAGE_KEY = "rh360-high-contrast";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "system";
  const stored = window.localStorage.getItem(STORAGE_KEY) as Theme | null;
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
  return "system";
}

function getInitialHighContrastPreference(): boolean | null {
  if (typeof window === "undefined") return null;
  const stored = window.localStorage.getItem(HC_STORAGE_KEY);
  if (stored === "true") return true;
  if (stored === "false") return false;
  return null;
}

function getInitialSystemHighContrast(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-contrast: more)").matches;
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);
  const [highContrastPreference, setHighContrastPreference] = useState<boolean | null>(
    getInitialHighContrastPreference,
  );
  const [systemHighContrast, setSystemHighContrast] = useState<boolean>(getInitialSystemHighContrast);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "dark" : "light");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-contrast: more)");
    const handler = (e: MediaQueryListEvent) => setSystemHighContrast(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;
  const highContrast = highContrastPreference ?? systemHighContrast;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
  }, [resolvedTheme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("hc", highContrast);
  }, [highContrast]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      if (highContrastPreference === null) {
        window.localStorage.removeItem(HC_STORAGE_KEY);
      } else {
        window.localStorage.setItem(HC_STORAGE_KEY, String(highContrastPreference));
      }
    } catch {
      // ignore
    }
  }, [highContrastPreference]);

  const setTheme = useCallback((t: Theme) => setThemeState(t), []);
  const toggleTheme = useCallback(
    () => setThemeState((t) => {
      const current: ResolvedTheme = t === "system" ? getSystemTheme() : t;
      return current === "dark" ? "light" : "dark";
    }),
    [],
  );
  const setHighContrast = useCallback((b: boolean) => setHighContrastPreference(b), []);
  const toggleHighContrast = useCallback(
    () => setHighContrastPreference((pref) => {
      const current = pref ?? (typeof window !== "undefined" && window.matchMedia("(prefers-contrast: more)").matches);
      return !current;
    }),
    [],
  );
  const resetHighContrastToSystem = useCallback(() => setHighContrastPreference(null), []);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      toggleTheme,
      setTheme,
      highContrast,
      setHighContrast,
      toggleHighContrast,
      resetHighContrastToSystem,
    }),
    [
      theme,
      resolvedTheme,
      toggleTheme,
      setTheme,
      highContrast,
      setHighContrast,
      toggleHighContrast,
      resetHighContrastToSystem,
    ],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}
