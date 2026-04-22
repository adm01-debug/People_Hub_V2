/**
 * Regression: Alt+Shift+H deve ser ignorado em cenários onde o usuário
 * está digitando (IME composition), em campos editáveis ARIA, em modais,
 * em elementos opt-out (`data-shortcut-passthrough="false"`) e quando
 * outro handler já consumiu o evento (`defaultPrevented`).
 */
import "../mocks/supabase";
import "../mocks/auth";

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render } from "@testing-library/react";

import { ThemeProvider } from "@/hooks/useTheme";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useHighContrastShortcut } from "@/hooks/useHighContrastShortcut";

const HC_KEY = "rh360-high-contrast";

function ShortcutHost({ children }: { children?: React.ReactNode }) {
  useHighContrastShortcut();
  return <>{children}</>;
}

function mount(children?: React.ReactNode) {
  return render(
    <ThemeProvider>
      <LiveAnnouncer>
        <ShortcutHost>{children}</ShortcutHost>
      </LiveAnnouncer>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("hc");
});

afterEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("hc");
});

function expectHcUnchanged() {
  expect(document.documentElement.classList.contains("hc")).toBe(false);
  expect(window.localStorage.getItem(HC_KEY)).toBeNull();
}

describe("Restrições do atalho Alt+Shift+H", () => {
  it("ignora o atalho durante composição IME (isComposing=true)", () => {
    mount();

    fireEvent.keyDown(window, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
      isComposing: true,
    });

    expectHcUnchanged();
  });

  it("ignora o atalho quando keyCode === 229 (IME legacy)", () => {
    mount();

    fireEvent.keyDown(window, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
      keyCode: 229,
    });

    expectHcUnchanged();
  });

  it("ignora o atalho enquanto compositionstart estiver ativo (IME em sibling field)", () => {
    const { container } = mount(<input data-testid="ime-input" />);
    const input = container.querySelector("input")!;

    // Simula início de composição IME no input
    fireEvent.compositionStart(input);

    // Pressiona Alt+Shift+H em um alvo diferente (window) — ainda deve ignorar
    fireEvent.keyDown(window, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    expectHcUnchanged();

    // Após terminar a composição, o atalho volta a funcionar
    fireEvent.compositionEnd(input);
    fireEvent.keyDown(window, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    expect(document.documentElement.classList.contains("hc")).toBe(true);
  });

  it("ignora o atalho quando outro handler chamou preventDefault", () => {
    mount();

    const ev = new KeyboardEvent("keydown", {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    ev.preventDefault();
    window.dispatchEvent(ev);

    expectHcUnchanged();
  });

  it("ignora o atalho em elemento com role='textbox' (rich-text editor)", () => {
    const { container } = mount(
      <div role="textbox" tabIndex={0} data-testid="rt-editor">
        editor
      </div>,
    );
    const editor = container.querySelector('[role="textbox"]') as HTMLElement;
    editor.focus();

    fireEvent.keyDown(editor, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    expectHcUnchanged();
  });

  it("ignora o atalho em elemento com role='combobox'", () => {
    const { container } = mount(
      <div role="combobox" tabIndex={0} aria-expanded="false">
        combo
      </div>,
    );
    const combo = container.querySelector('[role="combobox"]') as HTMLElement;
    combo.focus();

    fireEvent.keyDown(combo, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    expectHcUnchanged();
  });

  it("ignora o atalho em elemento dentro de um modal (role='dialog' aria-modal='true')", () => {
    const { container } = mount(
      <div role="dialog" aria-modal="true">
        <button data-testid="modal-btn">OK</button>
      </div>,
    );
    const btn = container.querySelector('[data-testid="modal-btn"]') as HTMLElement;
    btn.focus();

    fireEvent.keyDown(btn, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    expectHcUnchanged();
  });

  it("ignora o atalho em elemento opt-out (data-shortcut-passthrough='false')", () => {
    const { container } = mount(
      <div data-shortcut-passthrough="false">
        <button data-testid="opt-out-btn">btn</button>
      </div>,
    );
    const btn = container.querySelector('[data-testid="opt-out-btn"]') as HTMLElement;
    btn.focus();

    fireEvent.keyDown(btn, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    expectHcUnchanged();
  });

  it("dispara normalmente quando target é o body (sem foco em editáveis)", () => {
    mount();

    fireEvent.keyDown(document.body, {
      code: "KeyH",
      key: "H",
      altKey: true,
      shiftKey: true,
    });

    expect(document.documentElement.classList.contains("hc")).toBe(true);
    expect(window.localStorage.getItem(HC_KEY)).toBe("true");
  });
});
