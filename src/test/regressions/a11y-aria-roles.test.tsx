/**
 * Regressão de ARIA: a suíte de a11y (src/test/a11y/pages.test.tsx) pegava dois
 * erros estruturais que quebravam o CI:
 *  - ListSkeleton usava aria-label num <div> sem role permitido (aria-prohibited-attr);
 *  - AgendaWeekGrid usava role="grid" sem role="row" (aria-required-children/parent).
 * Guardamos a estrutura para o axe não voltar a falhar.
 */
import "../mocks/supabase";
import "../mocks/auth";

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { ListSkeleton } from "@/components/ui/skeletons";
import { AgendaWeekGrid } from "@/components/oneonone/AgendaWeekGrid";

describe("a11y: estrutura ARIA", () => {
  it("ListSkeleton expõe role=status junto do aria-label", () => {
    render(<ListSkeleton count={2} columns={2} />);
    const status = screen.getByRole("status", { name: /carregando conteúdo/i });
    expect(status).toHaveAttribute("aria-busy", "true");
  });

  it("AgendaWeekGrid tem cabeçalho e linhas dentro do grid", () => {
    const { container } = render(
      <AgendaWeekGrid
        weekStart={new Date(2026, 11, 28)}
        meetings={[]}
        currentUserId="user-1"
        onSelectSlot={() => {}}
        onSelectMeeting={() => {}}
      />,
    );

    const grid = screen.getByRole("grid", { name: /agenda semanal/i });
    expect(grid).toBeInTheDocument();

    // Todo columnheader/rowheader/gridcell precisa estar dentro de um role="row".
    const cells = container.querySelectorAll(
      '[role="columnheader"], [role="rowheader"], [role="gridcell"]',
    );
    expect(cells.length).toBeGreaterThan(0);
    cells.forEach((cell) => {
      expect(cell.closest('[role="row"]')).not.toBeNull();
    });
  });
});
