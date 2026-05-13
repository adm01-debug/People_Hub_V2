import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { TrainingCard } from "@/components/trainings/TrainingCard";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

describe("Treinamento announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("enroll: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    const training = { id: "t1", title: "Curso A", description: "Desc", category: "soft_skills", duration_minutes: 60, points: 10, is_active: true };
    renderWithProviders(<TrainingCard training={training} onEnroll={async () => {}} />);

    const btn = await screen.findByRole("button", { name: /inscrever-se/i });
    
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
