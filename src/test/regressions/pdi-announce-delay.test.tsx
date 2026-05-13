import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, act, render } from "@testing-library/react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useAnnounceSuccess } from "@/hooks/useAnnounce";

function TestComponent() {
  const announceSuccess = useAnnounceSuccess();
  return (
    <button onClick={() => announceSuccess("Ação criada")}>
      Criar ação
    </button>
  );
}

describe("PDI announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("createAction: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    render(
      <LiveAnnouncer>
        <TestComponent />
      </LiveAnnouncer>
    );

    const btn = screen.getByRole("button", { name: /criar ação/i });
    
    act(() => {
      btn.click();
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
