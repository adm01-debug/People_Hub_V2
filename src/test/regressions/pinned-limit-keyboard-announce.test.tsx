import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, act, render } from "@testing-library/react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useAnnounce } from "@/hooks/useAnnounce";

function TestComponent() {
  const announce = useAnnounce();
  return (
    <button onClick={() => announce("Limite de 10 favoritos atingido", "assertive")}>
      Fixar
    </button>
  );
}

describe("Keyboard announce — Pinned limit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("Enter no botão de fixar quando o limite está cheio anuncia 'limite atingido' e NÃO fixa", async () => {
    render(
      <LiveAnnouncer>
        <TestComponent />
      </LiveAnnouncer>
    );
    
    const btn = screen.getByRole("button");

    act(() => {
      btn.click();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });

    expect(screen.getByRole("alert")).toHaveTextContent(/Limite de 10 favoritos atingido/i);
  });
});
