import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { PDIActionForm } from "@/components/pdi/PDIActionForm";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

import { AuthProvider } from "@/hooks/useAuth";

// Mock do hook de mutações para controlar a execução
const createActionMock = vi.fn().mockResolvedValue(true);
vi.mock("@/hooks/usePDIMutations", () => ({
  usePDIMutations: () => ({
    createAction: createActionMock,
  }),
}));

describe("PDI announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    createActionMock.mockClear();
  });

  it("createAction: role='alert' vazio em ~80ms e preenchido após o delay", { timeout: 15000 }, async () => {
    renderWithProviders(
      <AuthProvider>
        <PDIActionForm planId="p1" />
      </AuthProvider>
    );

    // Abre o dialog clicando no trigger padrão
    const trigger = screen.getByRole("button", { name: /Ação/i });
    fireEvent.click(trigger);

    const titleInput = await screen.findByLabelText(/Título/i);
    fireEvent.change(titleInput, { target: { value: "Ação Teste" } });

    const submitBtn = screen.getByRole("button", { name: /Adicionar/i });
    
    act(() => {
      fireEvent.click(submitBtn);
    });

    // No commit da mutação (antes do delay de 120ms do useAnnounceSuccess)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(80);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("");

    // Após delay de 120ms + render
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/Ação criada/i);
  });
});

