import "../../../src/test/mocks/supabase";
import "../../../src/test/mocks/auth";
// Traducoes vem do banco; aqui so traduzimos a chave "dashboard" para provar
// que o rotulo do menu passa por t(). As demais chaves caem no texto do item.
vi.mock("@/hooks/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) => (key === "nav:dashboard" ? "Painel Traduzido" : key),
    locale: "pt-BR",
    setLocale: () => {},
    isLoading: false,
  }),
}));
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

  it("usa a traducao de t() como rotulo do item de menu", () => {
    const { getByLabelText } = renderWithProviders(
      <AppSidebar collapsed={false} onToggle={vi.fn()} />
    );
    // Sem traducao, o aria-label seria "Dashboard" (title hardcoded do item).
    expect(getByLabelText("Painel Traduzido")).toBeTruthy();
  });
});
