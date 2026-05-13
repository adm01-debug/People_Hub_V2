/**
 * Logger configurável por nível.
 *
 * Configuração (ordem de precedência):
 *   1. `localStorage["hr:log-level"]` — runtime override (sem rebuild)
 *   2. `import.meta.env.VITE_LOG_LEVEL` — build-time
 *   3. Default: "debug" em DEV, "warn" em produção
 *
 * Valores aceitos: "silent" | "error" | "warn" | "info" | "debug"
 *
 * Uso:
 *   import { logger } from "@/lib/logger";
 *   logger.info("[foo] hello");
 *
 * Para alterar em produção sem deploy, no console do navegador:
 *   localStorage.setItem("hr:log-level", "error"); location.reload();
 */

export type LogLevel = "silent" | "error" | "warn" | "info" | "debug";

const LEVEL_RANK: Record<LogLevel, number> = {
  silent: 0,
  error: 1,
  warn: 2,
  info: 3,
  debug: 4,
};

const STORAGE_KEY = "hr:log-level";

function isValidLevel(v: unknown): v is LogLevel {
  return typeof v === "string" && v in LEVEL_RANK;
}

function readRuntimeOverride(): LogLevel | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    const v = window.localStorage.getItem(STORAGE_KEY);
    return isValidLevel(v) ? v : null;
  } catch {
    return null;
  }
}

function readEnvLevel(): LogLevel | null {
  try {
    const v = (import.meta.env?.VITE_LOG_LEVEL ?? "").toString().toLowerCase();
    return isValidLevel(v) ? v : null;
  } catch {
    return null;
  }
}

function defaultLevel(): LogLevel {
  try {
    return import.meta.env?.DEV ? "debug" : "warn";
  } catch {
    return "warn";
  }
}

function resolveLevel(): LogLevel {
  return readRuntimeOverride() ?? readEnvLevel() ?? defaultLevel();
}

let currentLevel: LogLevel = resolveLevel();

function enabled(target: LogLevel): boolean {
  return LEVEL_RANK[currentLevel] >= LEVEL_RANK[target];
}

export const logger = {
  error: (...args: unknown[]) => {
    if (enabled("error")) console.error(...args);
  },
  warn: (...args: unknown[]) => {
    if (enabled("warn")) console.warn(...args);
  },
  info: (...args: unknown[]) => {
    if (enabled("info")) console.info(...args);
  },
  debug: (...args: unknown[]) => {
    if (enabled("debug")) console.debug(...args);
  },
  /** Lê o nível atualmente em uso. */
  getLevel(): LogLevel {
    return currentLevel;
  },
  /**
   * Define o nível em runtime e persiste em `localStorage` para sobreviver a reloads.
   * Passe `null` para remover o override e voltar a usar env/default.
   */
  setLevel(level: LogLevel | null): LogLevel {
    try {
      if (level === null) {
        window.localStorage?.removeItem(STORAGE_KEY);
      } else if (isValidLevel(level)) {
        window.localStorage?.setItem(STORAGE_KEY, level);
      }
    } catch {
      /* ignore storage errors */
    }
    currentLevel = resolveLevel();
    return currentLevel;
  },
  /** Re-lê env/storage. Útil em testes. */
  refresh(): LogLevel {
    currentLevel = resolveLevel();
    return currentLevel;
  },
  /** Registra SLOs em docs/slo.md (metas de disponibilidade e latência) */
  trackSLO(metric: "latency" | "availability", value: number) {
    if (enabled("info")) {
      console.info(`[SLO] ${metric}: ${value}`);
    }
  },
};


// Expor no window para tweaking rápido em produção via DevTools.
if (typeof window !== "undefined") {
  (window as unknown as { __logger?: typeof logger }).__logger = logger;
}
