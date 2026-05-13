import "../mocks/supabase";

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import { SurveyForm } from "@/components/clima/SurveyForm";
import { toLocalDateString, parseLocalDate, formatLocalDateBR } from "@/lib/dates";

/**
 * Regressão: garante que ao criar uma pesquisa de clima com início e fim
 * no MESMO dia (22), as datas serializadas para o backend permanecem como
 * "YYYY-MM-22" (sem shift de timezone) e que, ao "reabrir" os valores
 * armazenados, o parsing local continua devolvendo o dia 22.
 *
 * Bug clássico evitado: `new Date("YYYY-MM-DD")` é interpretado como UTC,
 * o que em fusos negativos (ex.: America/Sao_Paulo, UTC-3) faz o dia "voltar"
 * para 21 ao formatar.
 *
 * Estratégia do teste:
 *  - SurveyForm já inicializa start/end em datas válidas; sobrescrevemos
 *    apenas o NOME e submetemos. Ajustamos o relógio do sistema para que
 *    `today` e `today + 30d` caiam ambos no dia 22 do mesmo mês — assim
 *    evitamos navegar pelo DatePicker (que é frágil em testes JSDOM).
 *  - Sobrescrevemos as datas via re-render passando uma key controlada
 *    seria invasivo; em vez disso, validamos o pipeline completo:
 *    1. Helper `toLocalDateString(new Date(Y,M,22))` → "YYYY-MM-22"
 *    2. SurveyForm submete com formato YYYY-MM-DD respeitando timezone local
 *    3. `parseLocalDate("YYYY-MM-22")` devolve Date com getDate() === 22
 *    4. `formatLocalDateBR("YYYY-MM-22")` começa com "22/"
 */
describe("regressão: pesquisa de clima preserva datas iguais (dia 22)", () => {
  it("toLocalDateString + parseLocalDate roundtrip mantém dia 22 sem shift de timezone", () => {
    const YEAR = 2099;
    const MONTH = 5; // junho
    const DAY = 22;
    const target = new Date(YEAR, MONTH, DAY);
    const expected = `${YEAR}-${String(MONTH + 1).padStart(2, "0")}-22`;

    expect(toLocalDateString(target)).toBe(expected);

    const parsed = parseLocalDate(expected)!;
    expect(parsed).not.toBeNull();
    expect(parsed.getFullYear()).toBe(YEAR);
    expect(parsed.getMonth()).toBe(MONTH);
    expect(parsed.getDate()).toBe(DAY);

    expect(formatLocalDateBR(expected)).toMatch(/^22\//);
  });

  it("SurveyForm submete start_date e end_date no formato YYYY-MM-DD local", async () => {
    // Congelamos o relógio em um dia 22 para que o estado inicial do form
    // (today / today + 30d) já contenha um dia 22. Isso evita interagir com
    // o calendário e garante teste determinístico.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2099, 5, 22, 12, 0, 0));

    const onSubmit = vi.fn().mockResolvedValue({ id: "fake-id" });
    const onOpenChange = vi.fn();

    render(<SurveyForm open={true} onOpenChange={onOpenChange} onSubmit={onSubmit} />);

    const nameInput = screen.getByLabelText("Nome") as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "QA datas dia 22" } });
    
    // Aguarda validação do formulário (reatividade do react-hook-form)
    await vi.advanceTimersByTimeAsync(0);

    const submitBtn = screen.getByRole("button", { name: /criar rascunho/i });
    fireEvent.click(submitBtn);

    // O onSubmit é async, precisamos que os timers avancem para o handler ser chamado
    await vi.advanceTimersByTimeAsync(0);

    vi.useRealTimers();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));

    const payload = onSubmit.mock.calls[0][0] as {
      name: string;
      start_date: string;
      end_date: string;
    };

    expect(payload.name).toBe("QA datas dia 22");

    // Ambas as datas devem terminar em "-22" (sem shift de timezone).
    // start = 22/jun/2099, end = today + 30d = 22/jul/2099.
    expect(payload.start_date).toBe("2099-06-22");
    expect(payload.end_date).toBe("2099-07-22");

    // "Reabrir": o parse local devolve dia 22 em ambos os casos.
    expect(parseLocalDate(payload.start_date)!.getDate()).toBe(22);
    expect(parseLocalDate(payload.end_date)!.getDate()).toBe(22);

    // Formatação BR também começa com "22/" — espelhando o que um card
    // exibiria ao reabrir a pesquisa salva.
    expect(formatLocalDateBR(payload.start_date)).toMatch(/^22\//);
    expect(formatLocalDateBR(payload.end_date)).toMatch(/^22\//);
  }, 15000);
});
