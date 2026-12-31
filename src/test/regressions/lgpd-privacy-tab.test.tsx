/**
 * Regressão: a aba Privacidade (LGPD) precisa estar ligada às edge functions
 * `gdpr-export-user-data` e `gdpr-delete-user`. As funções existiam sem UI,
 * o que deixava o titular sem caminho para exercer os direitos do art. 18.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

const invoke = vi.fn();
const rpc = vi.fn(async () => ({ data: null, error: null }));
const signOut = vi.fn(async () => {});
const navigate = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    functions: { invoke: (...args: unknown[]) => invoke(...args) },
    rpc: (...args: unknown[]) => (rpc as (...a: unknown[]) => unknown)(...args),
  },
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u1", email: "titular@empresa.com" },
    signOut,
  }),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigate };
});

import { DataPrivacyTab } from "@/components/configuracoes/DataPrivacyTab";

const renderTab = () =>
  render(
    <MemoryRouter>
      <DataPrivacyTab />
    </MemoryRouter>,
  );

describe("aba Privacidade (LGPD)", () => {
  beforeEach(() => {
    invoke.mockReset();
    rpc.mockClear();
    signOut.mockClear();
    navigate.mockClear();
    vi.restoreAllMocks();
    // jsdom não implementa estes dois; o download só é disparado via link.click().
    URL.createObjectURL = vi.fn(() => "blob:fake");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  it("exporta os dados chamando a edge function de exportação", async () => {
    invoke.mockResolvedValue({ data: { user: { id: "u1" }, data: {} }, error: null });
    renderTab();

    await userEvent.click(screen.getByRole("button", { name: /baixar meus dados/i }));

    await waitFor(() => expect(invoke).toHaveBeenCalledWith("gdpr-export-user-data"));
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("log_own_security_event", {
      _action: "gdpr_export_own_data",
      _target_table: "profiles",
    });
  });

  it("só habilita a exclusão depois de digitar o e-mail do titular", async () => {
    renderTab();
    const deleteButton = screen.getByRole("button", { name: /excluir minha conta permanentemente/i });
    expect(deleteButton).toBeDisabled();

    const input = screen.getByLabelText(/digite seu e-mail/i);
    await userEvent.type(input, "outro@empresa.com");
    expect(deleteButton).toBeDisabled();

    await userEvent.clear(input);
    await userEvent.type(input, "titular@empresa.com");
    expect(deleteButton).toBeEnabled();
  });

  it("exclui a conta, encerra a sessão e volta para o login", async () => {
    invoke.mockResolvedValue({ data: { message: "User data deleted successfully" }, error: null });
    renderTab();

    await userEvent.type(screen.getByLabelText(/digite seu e-mail/i), "titular@empresa.com");
    await userEvent.click(screen.getByRole("button", { name: /excluir minha conta permanentemente/i }));
    await userEvent.click(await screen.findByRole("button", { name: /sim, excluir minha conta/i }));

    await waitFor(() => expect(invoke).toHaveBeenCalledWith("gdpr-delete-user"));
    await waitFor(() => expect(signOut).toHaveBeenCalled());
    expect(navigate).toHaveBeenCalledWith("/auth");
    expect(rpc).toHaveBeenCalledWith("log_own_security_event", {
      _action: "gdpr_delete_own_account",
      _target_table: "profiles",
    });
  });

  it("mostra o erro devolvido pela função em vez de fingir sucesso", async () => {
    invoke.mockResolvedValue({ data: { error: "Not authenticated" }, error: null });
    renderTab();

    await userEvent.click(screen.getByRole("button", { name: /baixar meus dados/i }));

    await waitFor(() => expect(invoke).toHaveBeenCalledWith("gdpr-export-user-data"));
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });
});
