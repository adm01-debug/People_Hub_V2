import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Command, CommandInput } from "@/components/ui/command";
import { PinToggleButton } from "../PinToggleButton";
import type { PinnableItem } from "../types";

const item: PinnableItem = {
  id: "p1",
  kind: "profile",
  label: "Alice",
  sublabel: "Eng",
  path: "/colaboradores/p1",
};

function flushRaf() {
  return act(async () => {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
}

describe("PinToggleButton — refocus cmdk input", () => {
  it("refocuses [cmdk-input] after click", async () => {
    render(
      <Command>
        <CommandInput placeholder="search" />
        <PinToggleButton item={item} pinned={false} onToggle={vi.fn()} />
      </Command>,
    );
    const input = document.querySelector<HTMLInputElement>("[cmdk-input]")!;
    expect(input).toBeTruthy();
    const button = screen.getByLabelText("Fixar no Cmd+K");
    // Move focus away from input
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    await flushRaf();
    expect(document.activeElement).toBe(input);
  });

  it("restores caret/selection after refocus", async () => {
    render(
      <Command>
        <CommandInput placeholder="search" />
        <PinToggleButton item={item} pinned={false} onToggle={vi.fn()} />
      </Command>,
    );
    const input = document.querySelector<HTMLInputElement>("[cmdk-input]")!;
    // Type a value and place a selection in the middle.
    fireEvent.change(input, { target: { value: "hello world" } });
    input.focus();
    input.setSelectionRange(2, 5, "forward");
    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(5);
    const button = screen.getByLabelText("Fixar no Cmd+K");
    fireEvent.click(button);
    await flushRaf();
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(5);
  });

  it("does not throw when no [cmdk-input] is present", async () => {
    const onToggle = vi.fn();
    render(<PinToggleButton item={item} pinned={false} onToggle={onToggle} />);
    const button = screen.getByLabelText("Fixar no Cmd+K");
    expect(() => fireEvent.click(button)).not.toThrow();
    await flushRaf();
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
