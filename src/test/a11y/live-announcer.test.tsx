import { describe, it, expect, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useAnnounce, useAnnounceSuccess } from "@/hooks/useAnnounce";

function Trigger({ msg, priority }: { msg: string; priority?: "polite" | "assertive" }) {
  const announce = useAnnounce();
  return (
    <button onClick={() => announce(msg, priority)}>fire</button>
  );
}

function SuccessTrigger({ msg }: { msg: string }) {
  const announceSuccess = useAnnounceSuccess();
  return <button onClick={() => announceSuccess(msg)}>fire-success</button>;
}

describe("LiveAnnouncer", () => {
  it("announces polite messages into role=status", async () => {
    render(
      <LiveAnnouncer>
        <Trigger msg="hello world" />
      </LiveAnnouncer>,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("");
    act(() => {
      screen.getByText("fire").click();
    });
    // requestAnimationFrame → flush
    await act(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
    expect(screen.getByRole("status")).toHaveTextContent("hello world");
  });

  it("announces assertive messages into role=alert", async () => {
    render(
      <LiveAnnouncer>
        <Trigger msg="urgent!" priority="assertive" />
      </LiveAnnouncer>,
    );
    act(() => {
      screen.getByText("fire").click();
    });
    await act(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("urgent!");
  });

  it("useAnnounce is a no-op outside of provider (no throw)", () => {
    expect(() => render(<Trigger msg="x" />)).not.toThrow();
  });

  it("useAnnounceSuccess emits assertive after ~120ms delay", async () => {
    render(
      <LiveAnnouncer>
        <SuccessTrigger msg="saved" />
      </LiveAnnouncer>,
    );
    act(() => {
      screen.getByText("fire-success").click();
    });
    // Wait past the 120ms delay + rAF flush
    await act(async () => {
      await new Promise((r) => setTimeout(r, 180));
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("saved");
  });

  it("useAnnounceSuccess is a no-op outside of provider (no throw)", () => {
    expect(() => render(<SuccessTrigger msg="x" />)).not.toThrow();
  });

  it("cancels pending success announcements when unmounted before the delay", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const { unmount } = render(
        <LiveAnnouncer>
          <SuccessTrigger msg="saved" />
        </LiveAnnouncer>,
      );
      act(() => {
        screen.getByText("fire-success").click();
        screen.getByText("fire-success").click();
      });
      unmount();
      const raf = vi.spyOn(window, "requestAnimationFrame");
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(raf).not.toHaveBeenCalled();
      expect(document.body.querySelector('[role="alert"]')).toBeNull();
      raf.mockRestore();
    } finally {
      vi.useRealTimers();
    }
  });
});
