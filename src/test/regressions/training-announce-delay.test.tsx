import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { TrainingCatalog } from "@/components/training/TrainingCatalog";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

describe("Treinamento announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("enroll: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    renderWithProviders(<TrainingCatalog />, { route: "/treinamentos/catalogo" });

    const btn = await screen.findByRole("button", { name: /Inscrever-se no curso A/i });
    
    act(() => {
      fireEvent.click(btn);
    });

    // No commit da mutação
    await act(async () => {
      await vi.advanceTimersByTimeAsync(80);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("");

    // Após delay de 120ms + render
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/Inscrição realizada/i);
  });
});
