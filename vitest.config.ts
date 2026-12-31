import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    css: false,
    // Estabilidade: os timeouts padrão (5s) estouravam quando a suíte roda em
    // paralelo total — não por bug de produto, mas por contenção de CPU entre
    // dezenas de workers jsdom. Elevamos os timeouts e limitamos os workers.
    testTimeout: 20000,
    hookTimeout: 20000,
    // Vitest 4 removeu `poolOptions`: as opções passaram a ser top-level.
    pool: "threads",
    minWorkers: 1,
    maxWorkers: 8,
    // Retry policy: localmente nenhum retry (ajuda a flagrar flakes durante o
    // desenvolvimento). Em CI, até 2 retries por teste reduzem ruído de
    // flakes de timing/realtime/animação sem mascarar regressões reais —
    // se o teste falhar 3x consecutivas, é um bug verdadeiro.
    retry: process.env.CI ? 2 : 0,

    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/**/*"],
      exclude: ["src/test/**/*", "src/**/*.{test,spec}.{ts,tsx}", "src/**/__tests__/**", "src/integrations/**/*"],
    },
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
