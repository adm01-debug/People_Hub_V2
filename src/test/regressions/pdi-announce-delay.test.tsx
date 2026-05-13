import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { PdiTab } from "@/components/development/PdiTab";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

describe("PDI announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("createAction: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    renderWithProviders(<PdiTab />, { route: "/desenvolvimento?tab=pdi" });

    const btn = await screen.findByRole("button", { name: /Nova ação/i });
    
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
    expect(screen.getByRole("alert")).toHaveTextContent(/Ação criada/i);
  });
});
