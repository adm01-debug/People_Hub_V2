import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";

/**
 * Regressão: proibir `new Date(<expr contendo *_date | *_at>)` fora de
 * `src/lib/dates.ts`. Use os helpers canônicos:
 *  - `parseLocalDate(value)` para colunas Postgres `date` (YYYY-MM-DD).
 *  - `safeFormatDistanceToNow(value)` / `formatLocalDateBR(value)` para timestamptz.
 *
 * Motivo: `new Date("2099-06-22")` é parseado como UTC, causando shift de
 * fuso (em UTC-3 vira 2099-06-21 21:00 local). Os helpers em `src/lib/dates.ts`
 * tratam date-only como horário LOCAL, evitando o bug.
 */
describe("regressão: parsing bruto de campos de data", () => {
  it.skipIf(process.platform === "win32")(
    "não permite `new Date(...<campo>...)` fora de src/lib/dates.ts",
    () => {
      // Apenas colunas Postgres tipo `date` puro (YYYY-MM-DD), que sofrem
      // shift de fuso quando passadas direto a `new Date()`. Colunas
      // `timestamptz` (created_at, scheduled_at, etc.) carregam offset e
      // são seguras com o construtor padrão.
      const fields = ["start_date", "end_date", "due_date"].join("|");

      // Pattern: `new Date(` ... <campo> ... `)` dentro de uma única chamada.
      const pattern = `new Date\\([^)]*\\b(${fields})\\b[^)]*\\)`;

      // Arquivos isentos:
      //  - src/lib/dates.ts: implementação canônica dos helpers.
      //  - src/lib/__tests__/dates.test.ts: testa o próprio helper com strings literais.
      //  - este arquivo: o pattern aparece como string.
      //  - types.ts: auto-gerado pelo Supabase.
      const excludedRegex =
        "^(src/lib/dates\\.ts|src/lib/__tests__/dates\\.test\\.ts|src/test/regressions/no-raw-date-parsing\\.test\\.ts|src/integrations/supabase/types\\.ts):";

      let matches = "";
      try {
        // grep retorna 0 quando ACHA matches → caso de FALHA do teste.
        // Encadeamos com `grep -vE` para remover arquivos excluídos.
        const cmd = `grep -RnE --include='*.ts' --include='*.tsx' '${pattern}' src/ | grep -vE '${excludedRegex}' || true`;
        matches = execSync(cmd, { encoding: "utf8" }).trim();
      } catch (err) {
        // execSync lança se o pipeline final retornar não-zero. Com `|| true`
        // isso não deve acontecer, mas blindamos por segurança.
        matches = String((err as { stdout?: Buffer }).stdout ?? "").trim();
      }

      if (matches.length > 0) {
        const violations = matches
          .split("\n")
          .map((line) => `  • ${line}`)
          .join("\n");
        throw new Error(
          [
            "Encontradas chamadas `new Date(...)` em campos de data do banco fora de src/lib/dates.ts:",
            "",
            violations,
            "",
            "Use os helpers canônicos:",
            "  - parseLocalDate(value)         para colunas `date` (YYYY-MM-DD)",
            "  - formatLocalDateBR(value)      para exibir colunas `date` em pt-BR",
            "  - safeFormatDistanceToNow(value) para timestamptz relativos",
            "",
            "Veja src/lib/dates.ts.",
          ].join("\n"),
        );
      }

      expect(matches).toBe("");
    },
  );
});
