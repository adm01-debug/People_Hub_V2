import "../mocks/supabase";

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SurveyForm } from "@/components/clima/SurveyForm";
import { toLocalDateString, parseLocalDate, formatLocalDateBR } from "@/lib/dates";

/**
 * Regressão: garante que ao criar uma pesquisa de clima com início e fim
 * no MESMO dia (22), as datas serializadas para o backend permanecem como 22
 * (sem shift de timezone) e que, ao reabrir os valores armazenados (string
 * "YYYY-MM-22"), o parsing local continua devolvendo o dia 22.
 *
 * Bug clássico evitado: `new Date("YYYY-MM-DD")` é interpretado como UTC,
 * o que em fusos negativos (ex.: America/Sao_Paulo, UTC-3) faz o dia "voltar"
 * para 21 ao formatar com toLocaleDateString.
 */
describe("regressão: SurveyForm preserva datas iguais (dia 22)", () => {
  it("serializa start_date e end_date como YYYY-MM-22 e re-parseia como dia 22", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue({ id: "fake-id" });
    const onOpenChange = vi.fn();

    // Escolhe um mês/ano fixo no futuro pra evitar interferência de "today".
    const YEAR = 2099;
    const MONTH = 5; // junho (0-indexed → 5)
    const DAY = 22;
    const target = new Date(YEAR, MONTH, DAY);

    render(
      <SurveyForm open={true} onOpenChange={onOpenChange} onSubmit={onSubmit} />,
    );

    await user.type(screen.getByLabelText("Nome"), "QA datas dia 22");

    // Helper: abre o popover do DatePicker pelo label e seleciona o dia 22
    // do mês alvo, navegando com o botão "Próximo mês" do react-day-picker
    // até bater no MONTH/YEAR desejado.
    const pickDate = async (labelText: string) => {
      const trigger = screen.getByLabelText(labelText);
      await user.click(trigger);

      // Aguarda a grid do calendário aparecer.
      const grid = await screen.findByRole("grid");

      // Navega meses pra frente até o caption corresponder ao alvo.
      // O caption do react-day-picker tem role="presentation" e contém
      // o nome do mês/ano em pt-BR (ex.: "junho de 2099").
      const targetCaption = target
        .toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
        .toLowerCase();

      for (let i = 0; i < 24 * 100; i++) {
        const captionEl = document.querySelector(
          ".rdp-caption_label, [class*='caption']",
        );
        if (
          captionEl &&
          captionEl.textContent?.toLowerCase().includes(targetCaption)
        ) {
          break;
        }
        const nextBtn = screen.queryByRole("button", { name: /próximo|next/i });
        if (!nextBtn) break;
        fireEvent.click(nextBtn);
      }

      // Clica no dia 22 dentro da grid atual.
      const dayBtn = within(grid).getByRole("gridcell", { name: String(DAY) });
      await user.click(dayBtn);
    };

    await pickDate("Início");
    await pickDate("Término");

    await user.click(screen.getByRole("button", { name: /criar rascunho/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));

    const payload = onSubmit.mock.calls[0][0] as {
      start_date: string;
      end_date: string;
    };

    const expected = `${YEAR}-${String(MONTH + 1).padStart(2, "0")}-${String(DAY).padStart(2, "0")}`;

    // 1) Ao salvar, a string vai sem shift de timezone.
    expect(payload.start_date).toBe(expected);
    expect(payload.end_date).toBe(expected);

    // 2) Sanity-check do helper de serialização.
    expect(toLocalDateString(target)).toBe(expected);

    // 3) Ao "reabrir" (parse de string YYYY-MM-DD vinda do Postgres `date`),
    //    o dia local continua sendo 22 — sem off-by-one por UTC.
    const reopenedStart = parseLocalDate(payload.start_date)!;
    const reopenedEnd = parseLocalDate(payload.end_date)!;
    expect(reopenedStart.getDate()).toBe(DAY);
    expect(reopenedStart.getMonth()).toBe(MONTH);
    expect(reopenedStart.getFullYear()).toBe(YEAR);
    expect(reopenedEnd.getDate()).toBe(DAY);

    // 4) Formatação BR também devolve "22/...".
    expect(formatLocalDateBR(payload.start_date)).toMatch(/^22\//);
    expect(formatLocalDateBR(payload.end_date)).toMatch(/^22\//);
  }, 20000);
});
