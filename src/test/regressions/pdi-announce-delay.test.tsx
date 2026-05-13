import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { PDIActionForm } from "@/components/pdi/PDIActionForm";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

describe("PDI announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("createAction: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    renderWithProviders(<PDIActionForm open={true} onOpenChange={() => {}} onSubmit={onSubmit} />);

    const btn = await screen.findByRole("button", { name: /criar ação/i });
    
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
