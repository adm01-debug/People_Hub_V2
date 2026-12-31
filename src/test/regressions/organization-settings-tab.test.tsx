import { describe, it, expect, beforeEach, vi } from "vitest";

// Sobrescreve o mock de auth ANTES do import: o formulário só renderiza para admin.
vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ roles: ["admin"], hasRole: () => true, loading: false }),
}));

import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";
import { OrganizationTab } from "@/components/configuracoes/OrganizationTab";

const fromMock = supabaseMock.from as unknown as import("vitest").Mock;

const SEED_ROWS = [
  { key: "company_name", value: "ACME Industrial S.A.", description: null, updated_at: "2027-01-01T00:00:00Z" },
  { key: "company_timezone", value: "America/Sao_Paulo", description: null, updated_at: "2027-01-01T00:00:00Z" },
];

/** Builder que imita select().order() e upsert(), com registro do payload. */
function mockSettings(rows: typeof SEED_ROWS) {
  const upsert = vi.fn(() => Promise.resolve({ data: null, error: null }));
  fromMock.mockReset();
  fromMock.mockImplementation((table: string) => {
    if (table !== "organization_settings") {
      return { select: () => ({ order: () => Promise.resolve({ data: [], error: null }) }) };
    }
    return {
      select: () => ({ order: () => Promise.resolve({ data: rows, error: null }) }),
      upsert,
    };
  });
  return { upsert };
}

describe("OrganizationTab — organização persistida (não é mais placeholder)", () => {
  beforeEach(() => {
    fromMock.mockReset();
  });

  it("mostra o nome vindo do banco, não um valor hardcoded", async () => {
    mockSettings(SEED_ROWS);
    renderWithProviders(<OrganizationTab />);

    const input = await screen.findByLabelText("Nome da Empresa");
    await waitFor(() => expect(input).toHaveValue("ACME Industrial S.A."));
    expect(input).not.toHaveValue("Empresa LTDA");
  });

  it("salva via upsert na tabela organization_settings", async () => {
    const { upsert } = mockSettings(SEED_ROWS);
    renderWithProviders(<OrganizationTab />);

    const input = await screen.findByLabelText("Nome da Empresa");
    await waitFor(() => expect(input).toHaveValue("ACME Industrial S.A."));

    fireEvent.change(input, { target: { value: "Promo Brindes Ltda" } });

    const save = screen.getByRole("button", { name: /Salvar Organiza/i });
    await waitFor(() => expect(save).not.toBeDisabled());
    fireEvent.click(save);

    await waitFor(() => expect(upsert).toHaveBeenCalledTimes(1));
    const [payload, options] = upsert.mock.calls[0] as unknown as [
      { key: string; value: string }[],
      { onConflict: string },
    ];
    expect(options).toEqual({ onConflict: "key" });
    const byKey = Object.fromEntries(payload.map((r) => [r.key, r.value]));
    expect(byKey.company_name).toBe("Promo Brindes Ltda");
    expect(Object.keys(byKey)).toContain("company_tax_id");
  });

});