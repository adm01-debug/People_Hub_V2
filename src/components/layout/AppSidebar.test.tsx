import "../../../src/test/mocks/supabase";
import "../../../src/test/mocks/auth";
import { describe, it, expect, vi } from "vitest";
import { renderWithProviders } from "../../test/utils/renderWithProviders";
import { AppSidebar } from "./AppSidebar";

describe("AppSidebar", () => {
  it("renderiza itens do rodapé disponíveis para qualquer usuário", () => {
    const { getByLabelText } = renderWithProviders(
      <AppSidebar collapsed={false} onToggle={vi.fn()} />
    );
    expect(getByLabelText("Favoritos")).toBeTruthy();
    expect(getByLabelText("Configurações")).toBeTruthy();
  });

  it("oculta 'Status do Sistema' para usuários sem papel de admin", () => {
    const { queryByLabelText } = renderWithProviders(
      <AppSidebar collapsed={false} onToggle={vi.fn()} />
    );
    expect(queryByLabelText("Status do Sistema")).toBeNull();
  });
});
