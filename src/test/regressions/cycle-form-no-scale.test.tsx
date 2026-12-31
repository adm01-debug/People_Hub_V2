import { describe, it, expect, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import "@/test/mocks/supabase";
import { CycleForm } from "@/components/evaluation/CycleForm";

describe("CycleForm — escala de notas fixa (E055)", () => {
  it("não expõe campos de nota mínima/máxima na configuração 360º", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CycleForm open onOpenChange={() => {}} onSave={vi.fn()} />, {
      route: "/avaliacoes",
    });

    await user.click(screen.getByRole("tab", { name: /Configuração 360/i }));

    expect(screen.queryByLabelText(/Nota mínima/i)).toBeNull();
    expect(screen.queryByLabelText(/Nota máxima/i)).toBeNull();
    expect(document.querySelector("#scale-min")).toBeNull();
    expect(document.querySelector("#scale-max")).toBeNull();
  });

  it("salva o ciclo mantendo a escala padrão de 1 a 5", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(true);
    // Ciclo pré-existente: as datas já vêm hidratadas, então o teste não
    // depende de abrir o calendário (Popover) dentro do Dialog no JSDOM.
    const cycle = {
      id: "c1",
      name: "Ciclo 2026",
      start_date: "2026-01-15",
      end_date: "2026-01-20",
      status: "draft",
    } as unknown as Parameters<typeof CycleForm>[0]["cycle"];

    renderWithProviders(<CycleForm cycle={cycle} open onOpenChange={() => {}} onSave={onSave} />, {
      route: "/avaliacoes",
    });

    expect(document.querySelector("#scale-min")).toBeNull();
    expect(document.querySelector("#scale-max")).toBeNull();

    await user.click(screen.getByRole("button", { name: /^Salvar$/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    const [payload] = onSave.mock.calls[0];
    expect(payload.scale_min).toBe(1);
    expect(payload.scale_max).toBe(5);
  });
});
