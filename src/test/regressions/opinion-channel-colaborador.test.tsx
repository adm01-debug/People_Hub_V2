/**
 * Regressão E018 (D22): o colaborador enxerga a aba "Opiniões" do /clima e
 * consegue enviar mensagem anônima, mas não recebe nenhum controle de moderação.
 */
import "../mocks/supabase";

// Não importamos "../mocks/auth": ele registra um vi.mock de @/hooks/useAuth com
// hasRole fixo em true e venceria este mock. Aqui o papel é controlado por teste.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, screen } from "@testing-library/react";

import { renderWithProviders } from "../utils/renderWithProviders";

const hasRoleMock = vi.hoisted(() => ({
  roles: new Set<string>(),
  check(role: string) {
    return hasRoleMock.roles.has(role);
  },
}));

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({
    user: { id: "test-user-id", email: "test@example.com" },
    profile: { id: "test-user-id", full_name: "Usuário Teste", department: "RH", job_title: "QA" },
    roles: [...hasRoleMock.roles],
    loading: false,
    loadError: null,
    rolesLoaded: true,
    hasRole: (role: string) => hasRoleMock.check(role),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
  }),
}));

const opinionMock = vi.hoisted(() => ({
  messages: [] as unknown[],
  loading: false,
  error: null as string | null,
}));

vi.mock("@/hooks/useOpinionChannel", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/useOpinionChannel")>();
  return {
    ...actual,
    useOpinionMessages: () => opinionMock,
    useOpinionChannelMutations: () => ({
      createMessage: vi.fn(),
      replyToMessage: vi.fn(),
      updateStatus: vi.fn(),
      convertToActionPlan: vi.fn(),
    }),
  };
});

vi.mock("@/hooks/useOrganization", () => ({
  useDepartments: () => ({ departments: [], loading: false }),
}));

import { OpinionChannelTab } from "@/components/clima/OpinionChannelTab";

describe("E018 — canal de opiniões aberto ao colaborador", () => {
  beforeEach(() => {
    hasRoleMock.roles = new Set<string>();
    opinionMock.messages = [];
    opinionMock.loading = false;
    opinionMock.error = null;
  });

  afterEach(() => {
    cleanup();
  });

  it("colaborador vê o botão de enviar e não vê os controles de moderação", () => {
    renderWithProviders(<OpinionChannelTab />);

    expect(screen.getByRole("button", { name: /nova mensagem/i })).toBeInTheDocument();
    expect(document.querySelector('[aria-label="Filtrar por status"]')).toBeNull();
    expect(document.querySelector('[aria-label="Buscar mensagem"]')).toBeNull();
    expect(screen.getByText(/você acompanha aqui as suas mensagens/i)).toBeInTheDocument();
  });

  it("conteúdo da aba opiniões não depende mais do papel de administrador", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const file = path.resolve(process.cwd(), "src/pages/Clima.tsx");
    const source = fs.readFileSync(file, "utf8");

    expect(source).toContain('<TabsTrigger value="opinions">Opiniões</TabsTrigger>');
    expect(source).not.toContain('isAdmin && <TabsTrigger value="opinions"');
    expect(source).not.toContain('{isAdmin && (\n            <TabsContent value="opinions"');
  });

  it("administrador continua vendo os filtros de moderação", () => {
    hasRoleMock.roles = new Set(["admin"]);
    renderWithProviders(<OpinionChannelTab />);

    expect(document.querySelector('[aria-label="Filtrar por status"]')).toBeInTheDocument();
    expect(document.querySelector('[aria-label="Buscar mensagem"]')).toBeInTheDocument();
  });

  it("gestor não modera o canal (D22: só admin)", () => {
    hasRoleMock.roles = new Set(["gestor"]);
    renderWithProviders(<OpinionChannelTab />);

    expect(document.querySelector('[aria-label="Filtrar por status"]')).toBeNull();
    expect(document.querySelector('[aria-label="Buscar mensagem"]')).toBeNull();
  });
});