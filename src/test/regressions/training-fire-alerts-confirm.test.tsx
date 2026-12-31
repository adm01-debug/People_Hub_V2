import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { VisaoGeralHeader } from "@/pages/treinamentos-visao-geral/VisaoGeralHeader";

function renderHeader(overrides: { isAdmin?: boolean; firing?: boolean } = {}) {
  const onFire = vi.fn();
  render(
    <MemoryRouter>
      <VisaoGeralHeader
        isAdmin={overrides.isAdmin ?? true}
        firing={overrides.firing ?? false}
        onFire={onFire}
      />
    </MemoryRouter>,
  );
  return { onFire };
}

describe("E063 - confirmacao ao reprocessar notificacoes de prazo", () => {
  beforeEach(() => {
    cleanup();
  });

  it("nao chama onFire ao clicar no botao e explica o efeito no dialogo", () => {
    const { onFire } = renderHeader();

    fireEvent.click(screen.getByRole("button", { name: /Reprocessar notifica/i }));

    expect(onFire).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(screen.getByText(/Todos os alertas de prazo de treinamento ser[aã]o reprocessados/i)).toBeTruthy();
    expect(screen.getByText(/pode gerar novos avisos aos colaboradores/i)).toBeTruthy();
  });

  it("chama onFire uma unica vez ao confirmar", () => {
    const { onFire } = renderHeader();

    fireEvent.click(screen.getByRole("button", { name: /Reprocessar notifica/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Reprocessar$/ }));

    expect(onFire).toHaveBeenCalledTimes(1);
  });

  it("cancelar nao chama onFire", () => {
    const { onFire } = renderHeader();

    fireEvent.click(screen.getByRole("button", { name: /Reprocessar notifica/i }));
    fireEvent.click(screen.getByRole("button", { name: /Cancelar/ }));

    expect(onFire).not.toHaveBeenCalled();
  });

  it("nao promete ferramenta de teste no titulo do botao", () => {
    renderHeader();

    const button = screen.getByRole("button", { name: /Reprocessar notifica/i });
    expect(button.getAttribute("title") ?? "").not.toMatch(/teste/i);
  });

  it("quem nao e admin nao ve o botao", () => {
    renderHeader({ isAdmin: false });

    expect(screen.queryByRole("button", { name: /Reprocessar notifica/i })).toBeNull();
  });
});