/**
 * Regressão e2e-like (jsdom + RTL): garante que o `due_date` renderizado
 * pelo `TrainingCard` exibe a MESMA data local em qualquer fuso horário —
 * sem shift causado por `new Date("YYYY-MM-DD")` interpretar a string
 * como UTC midnight.
 *
 * Cenário do bug histórico:
 *  - Backend grava `due_date = '2026-04-22'` (Postgres `date`).
 *  - Em UTC-3 (America/Sao_Paulo), `new Date("2026-04-22")` vira
 *    21/04 23:00 local → o card exibe "21/04/26" em vez de "22/04/26".
 *  - Em UTC+14 (Pacific/Kiritimati), pode subir pra "23/04/26".
 *
 * O contrato testado aqui é: independente do TZ, o badge sempre mostra
 * `DD/MM/YY` correspondente ao YYYY-MM-DD salvo no banco. Validamos com
 * 5 fusos representativos (negativo, UTC, positivo, extremo positivo)
 * cruzados com 4 datas de borda (mês curto, mês longo, virada de ano,
 * fim de mês).
 *
 * Por que jsdom e não Playwright:
 *  - Mais barato e determinístico para um contrato de formatação puro.
 *  - Cobre a mesma camada (componente React renderizado) sem exigir
 *    container/browser real. O bug é 100% lado-cliente.
 *  - Para garantir que o pipeline real (TrainingCard) não regrida,
 *    rodamos o componente de verdade — não só o helper isolado.
 */
import "../mocks/supabase";

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";

import { TrainingCard } from "@/components/trainings/TrainingCard";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";

const TIMEZONES = [
  "America/Sao_Paulo", // UTC-3 — onde o bug clássico aparece
  "America/Los_Angeles", // UTC-8/-7
  "UTC",
  "Asia/Tokyo", // UTC+9
  "Pacific/Kiritimati", // UTC+14 — extremo positivo
] as const;

const ORIGINAL_TZ = process.env.TZ;

// Datas de borda: dia 22 (regressão histórica), virada de mês (30/06),
// fim de fevereiro bissexto (29/02/2024), virada de ano (31/12/2099).
const CASES: Array<{ dueDate: string; expected: string }> = [
  { dueDate: "2026-04-22", expected: "22/04/26" },
  { dueDate: "2099-06-30", expected: "30/06/99" },
  { dueDate: "2024-02-29", expected: "29/02/24" },
  { dueDate: "2099-12-31", expected: "31/12/99" },
];

function makeTraining(dueDate: string): TrainingWithEnrollment {
  return {
    id: `t-${dueDate}`,
    title: `Curso prazo ${dueDate}`,
    description: null,
    type: "course",
    cover_url: null,
    duration_minutes: 60,
    rating: null,
    due_date: dueDate,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
    enrolled_count: 0,
    enrollment: null,
    my_review: null,
    // Campos extras opcionais não usados pelo card; cast pra evitar
    // sincronização frágil com a tipagem completa do hook.
  } as unknown as TrainingWithEnrollment;
}

for (const tz of TIMEZONES) {
  describe(`TrainingCard due_date — TZ=${tz}`, () => {
    beforeAll(() => {
      process.env.TZ = tz;
    });
    afterAll(() => {
      if (ORIGINAL_TZ === undefined) delete process.env.TZ;
      else process.env.TZ = ORIGINAL_TZ;
      cleanup();
    });

    for (const c of CASES) {
      it(`exibe ${c.expected} para due_date=${c.dueDate} sem shift`, () => {
        render(
          <TrainingCard
            training={makeTraining(c.dueDate)}
            onEnroll={() => {}}
            onContinue={() => {}}
            onCertificate={() => {}}
          />,
        );

        // O badge tem aria-label "Prazo do curso" ou "Prazo vencido"
        // dependendo de hoje vs. due_date. Pegamos pelo texto formatado
        // direto, que é o contrato visível pro usuário.
        const badge = screen.getByText(c.expected);
        expect(badge).toBeInTheDocument();
        cleanup();
      });
    }

    it("nunca exibe o dia anterior (shift -1) nem o próximo (shift +1)", () => {
      // Testa explicitamente o anti-padrão do bug: em UTC-3, "2026-04-22"
      // não pode aparecer como "21/04/26"; em UTC+14, não pode virar "23/04/26".
      render(
        <TrainingCard
          training={makeTraining("2026-04-22")}
          onEnroll={() => {}}
          onContinue={() => {}}
          onCertificate={() => {}}
        />,
      );
      expect(screen.getByText("22/04/26")).toBeInTheDocument();
      expect(screen.queryByText("21/04/26")).not.toBeInTheDocument();
      expect(screen.queryByText("23/04/26")).not.toBeInTheDocument();
      cleanup();
    });
  });
}
