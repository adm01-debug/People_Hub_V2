import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { KeyboardShortcutsProvider } from "../KeyboardShortcutsDialog";

afterEach(() => cleanup());

function renderWithProvider(ui: React.ReactNode) {
  return render(<KeyboardShortcutsProvider>{ui}</KeyboardShortcutsProvider>);
}

describe("KeyboardShortcutsProvider — '?' global shortcut", () => {
  it("opens the dialog when '?' is pressed outside editable fields", () => {
    renderWithProvider(<div data-testid="outside" tabIndex={-1} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "?", code: "Slash", shiftKey: true });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Atalhos de teclado")).toBeInTheDocument();
  });

  it("does NOT open the dialog when typing '?' in an <input>", () => {
    renderWithProvider(<input data-testid="text-input" />);
    const input = screen.getByTestId("text-input") as HTMLInputElement;
    input.focus();

    fireEvent.keyDown(input, { key: "?", code: "Slash", shiftKey: true });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does NOT open the dialog when typing '?' in a <textarea>", () => {
    renderWithProvider(<textarea data-testid="textarea" />);
    const ta = screen.getByTestId("textarea") as HTMLTextAreaElement;
    ta.focus();

    fireEvent.keyDown(ta, { key: "?", code: "Slash", shiftKey: true });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does NOT open the dialog when typing '?' in a contentEditable element", () => {
    renderWithProvider(
      <div data-testid="editable" contentEditable suppressContentEditableWarning />,
    );
    const editable = screen.getByTestId("editable");
    // jsdom does not implement isContentEditable; force it for the test
    Object.defineProperty(editable, "isContentEditable", { value: true, configurable: true });
    editable.focus();

    fireEvent.keyDown(editable, { key: "?", code: "Slash", shiftKey: true });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ignores '?' combined with modifier keys", () => {
    renderWithProvider(<div />);
    fireEvent.keyDown(window, { key: "?", code: "Slash", shiftKey: true, ctrlKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "?", code: "Slash", shiftKey: true, metaKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
