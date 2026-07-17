import "@/test/mocks/supabase";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import AusenciasWorkflow from "../AusenciasWorkflow";

describe("AusenciasWorkflow", () => {
  it("renderiza título e abas de solicitação/aprovação", async () => {
    renderWithProviders(<AusenciasWorkflow />);
    expect(await screen.findByRole("heading", { name: /Ausências e Aprovações/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Solicitar/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Aprovações Pendentes/i })).toBeInTheDocument();
  });

  it("mostra formulário de nova solicitação por padrão", async () => {
    renderWithProviders(<AusenciasWorkflow />);
    expect(await screen.findByText(/Nova solicitação de ausência/i)).toBeInTheDocument();
  });
});
