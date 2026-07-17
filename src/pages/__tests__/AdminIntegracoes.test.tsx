import "@/test/mocks/supabase";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import AdminIntegracoes from "../AdminIntegracoes";

describe("AdminIntegracoes", () => {
  it("renderiza abas Tokens, Webhooks e Relatórios", async () => {
    renderWithProviders(<AdminIntegracoes />);
    expect(await screen.findByRole("heading", { name: /Integrações & API/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Tokens/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Webhooks/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Relatórios/i })).toBeInTheDocument();
  });

  it("alterna para aba Webhooks e mostra botão de novo webhook", async () => {
    renderWithProviders(<AdminIntegracoes />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("tab", { name: /Webhooks/i }));
    expect(await screen.findByRole("button", { name: /Novo webhook/i })).toBeInTheDocument();
  });

  it("alterna para aba Relatórios e mostra botão de novo relatório", async () => {
    renderWithProviders(<AdminIntegracoes />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("tab", { name: /Relatórios/i }));
    expect(await screen.findByRole("button", { name: /Novo relatório/i })).toBeInTheDocument();
  });
});
