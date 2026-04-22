/**
 * Regression: foco em <input>/<textarea> deve bloquear o atalho Alt+Shift+H.
 *
 * Cobertura focada e auto-contida: garante que mesmo emitindo o keydown
 * diretamente no elemento focado (que é o caminho real do navegador),
 * a classe `hc` no <html> NÃO alterna nem a chave de localStorage muda.
 *
 * Complementa `e2e-high-contrast-shortcut.test.tsx` (cobre 3 rotas) com
 * um teste mais explícito sobre o estado antes/depois.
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

function mount(children: React.ReactNode) {
  return render(
    <ThemeProvider>
      <LiveAnnouncer>
        <ShortcutHost>{children}</ShortcutHost>
      </LiveAnnouncer>
    </ThemeProvider>,
  );
}

function pressAltShiftH(target: Element | Window) {
  fireEvent.keyDown(target, {
    code: "KeyH",
    key: "H",
    altKey: true,
    shiftKey: true,
  });
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("hc");
});

afterEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("hc");
});

describe("Alt+Shift+H bloqueado quando foco está em input/textarea", () => {
  it("NÃO alterna .hc quando <input type='text'> está focado", () => {
    const { container } = mount(
      <input type="text" data-testid="text-input" defaultValue="hello" />,
    );
    const input = container.querySelector<HTMLInputElement>('[data-testid="text-input"]')!;

    // Estado inicial: sem hc, sem chave persistida
    expect(document.documentElement.classList.contains("hc")).toBe(false);
    expect(window.localStorage.getItem(HC_KEY)).toBeNull();

    input.focus();
    expect(document.activeElement).toBe(input);

    pressAltShiftH(input);

    // Estado final: inalterado
    expect(document.documentElement.classList.contains("hc")).toBe(false);
    expect(window.localStorage.getItem(HC_KEY)).toBeNull();
  });

  it("NÃO alterna .hc quando <input type='search'> está focado", () => {
    const { container } = mount(<input type="search" data-testid="search-input" />);
    const input = container.querySelector<HTMLInputElement>('[data-testid="search-input"]')!;

    input.focus();
    pressAltShiftH(input);

    expect(document.documentElement.classList.contains("hc")).toBe(false);
    expect(window.localStorage.getItem(HC_KEY)).toBeNull();
  });

  it("NÃO alterna .hc quando <textarea> está focado", () => {
    const { container } = mount(<textarea data-testid="ta" defaultValue="line1" />);
    const ta = container.querySelector<HTMLTextAreaElement>('[data-testid="ta"]')!;

    ta.focus();
    pressAltShiftH(ta);

    expect(document.documentElement.classList.contains("hc")).toBe(false);
    expect(window.localStorage.getItem(HC_KEY)).toBeNull();
  });

  it("NÃO alterna .hc mesmo quando .hc já está ativo (estado preservado)", () => {
    // Pré-condiciona com hc ativo
    window.localStorage.setItem(HC_KEY, "true");
    document.documentElement.classList.add("hc");

    const { container } = mount(<input type="text" data-testid="i2" />);
    const input = container.querySelector<HTMLInputElement>('[data-testid="i2"]')!;

    input.focus();
    pressAltShiftH(input);

    // Estado preservado: continua ativo, não foi alternado para off
    expect(document.documentElement.classList.contains("hc")).toBe(true);
    expect(window.localStorage.getItem(HC_KEY)).toBe("true");
  });

  it("alterna .hc após o input perder o foco (regressão de blur)", () => {
    const { container } = mount(<input type="text" data-testid="i3" />);
    const input = container.querySelector<HTMLInputElement>('[data-testid="i3"]')!;

    input.focus();
    pressAltShiftH(input);
    expect(document.documentElement.classList.contains("hc")).toBe(false);

    // Após blur, o atalho global deve voltar a funcionar
    input.blur();
    pressAltShiftH(document.body);

    expect(document.documentElement.classList.contains("hc")).toBe(true);
    expect(window.localStorage.getItem(HC_KEY)).toBe("true");
  });
});
