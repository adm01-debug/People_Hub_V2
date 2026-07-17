import "@/test/mocks/supabase";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import Organizacao from "../Organizacao";

describe("Organizacao", () => {
  it("renderiza abas de estrutura organizacional", async () => {
    renderWithProviders(<Organizacao />);
    expect(await screen.findByRole("tab", { name: /Departamentos/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Cargos/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Locais/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Vínculos/i })).toBeInTheDocument();
  });
});
