import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useLiveAnnouncer } from "@/hooks/useAnnounce";

function TestComponent() {
  const { announceSuccess } = useLiveAnnouncer();
  return (
    <button onClick={() => announceSuccess("Sucesso padrão")}>
      Click me
    </button>
  );
}

describe("announceSuccess — delay tests", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("usa 120ms por padrão (vazio em ~80ms, presente após delay)", async () => {
    render(
      <LiveAnnouncer>
        <TestComponent />
      </LiveAnnouncer>
    );

    const btn = screen.getByRole("button");
    
    act(() => {
      btn.click();
    });

    // Logo após o commit (antes do setTimeout interno de 120ms expirar), 
    // a live region deve estar vazia.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(80);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("");

    // O announceSuccess(msg) usa delayMs: 120 por padrão.
    // LiveAnnouncer aguarda delayMs, depois faz setAssertiveMsg("") e requestAnimationFrame.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Sucesso padrão");
  });
});
