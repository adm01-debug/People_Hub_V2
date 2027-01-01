import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act, fireEvent, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    message: vi.fn(),
  }),
}));
vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));
vi.mock("@/hooks/useNotifications", () => ({
  createNotification: vi.fn().mockResolvedValue(undefined),
  useNotifications: () => ({
    notifications: [],
    unreadCount: 0,
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  }),
}));
vi.mock("@/components/layout", () => ({
  AppLayout: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u1", email: "titular@empresa.com" },
    profile: { id: "u1", full_name: "Titular Teste", email: "titular@empresa.com", department: "RH", job_title: "QA", avatar_url: null, manager_id: null },
    roles: ["admin"],
    signOut: vi.fn(async () => {}),
    hasRole: () => true,
    refreshProfile: vi.fn(async () => {}),
  }),
}));
const navigateMock = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

type Result = { data: unknown; error: unknown };
let tableResults: Record<string, Result> = {};
let rpcResult: Result = { data: { id: "p1", token: "tok_abc" }, error: null };
let insertResult: Result = { data: null, error: null };
let updateResult: Result = { data: null, error: null };
let deleteResult: Result = { data: null, error: null };

function thenable(result: Result) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const builder: any = {
    then: (resolve: (v: Result) => unknown) => Promise.resolve(result).then(resolve),
    eq: () => thenable(result),
    in: () => thenable(result),
    select: () => thenable(result),
    order: () => thenable(result),
    limit: () => thenable(result),
    maybeSingle: () => Promise.resolve(result),
    single: () => Promise.resolve(result),
  };
  return builder;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makeFromBuilder(table: string): any {
  return {
    insert: () => thenable({ data: insertResult.data ?? tableResults[table] ?? { id: "p1" }, error: insertResult.error }),
    update: () => thenable(updateResult),
    delete: () => thenable(deleteResult),
    upsert: () => thenable({ data: null, error: null }),
    select: () => thenable(tableResults[table] ?? { data: [], error: null }),
  };
}

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn((table: string) => makeFromBuilder(table)),
    rpc: vi.fn(() => Promise.resolve(rpcResult)),
    auth: {
      getUser: vi.fn(async () => ({ data: { user: { id: "u1" } }, error: null })),
      mfa: {
        listFactors: vi.fn(async () => ({ data: { all: [] }, error: null })),
        enroll: vi.fn(async () => ({ data: null, error: new Error("boom") })),
        challengeAndVerify: vi.fn(async () => ({ error: null })),
        unenroll: vi.fn(async () => ({ error: null })),
      },
    },
    functions: { invoke: vi.fn(async () => ({ data: { error: "boom" }, error: null })) },
    storage: { from: vi.fn(() => ({ upload: vi.fn(async () => ({ error: null })), getPublicUrl: vi.fn(() => ({ data: { publicUrl: "https://x/y" } })) })) },
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
    removeChannel: vi.fn(),
  },
}));

import { supabase } from "@/integrations/supabase/client";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { useActionPlanMutations } from "@/hooks/useActionPlans";
import { useOpinionChannelMutations } from "@/hooks/useOpinionChannel";
import { DataPrivacyTab } from "@/components/configuracoes/DataPrivacyTab";
import { SecurityTab } from "@/components/configuracoes/SecurityTab";
import { ProfileTab } from "@/components/configuracoes/ProfileTab";
import AdminFeatureFlags from "@/pages/AdminFeatureFlags";
import AdminIntegracoes from "@/pages/AdminIntegracoes";

function Wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LiveAnnouncer>{children}</LiveAnnouncer>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  // jsdom n?o implementa blob download; stub p/ o fluxo LGPD
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (URL as any).createObjectURL = vi.fn(() => "blob:fake");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (URL as any).revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  tableResults = {};
  rpcResult = { data: { id: "p1", token: "tok_abc" }, error: null };
  insertResult = { data: null, error: null };
  updateResult = { data: null, error: null };
  deleteResult = { data: null, error: null };
});

afterEach(() => {
  cleanup();
});

describe("E157 — useActionPlanMutations anuncia resultado", () => {
  it("savePlan criado anuncia sucesso", async () => {
    function T() {
      const { savePlan } = useActionPlanMutations();
      return <button onClick={() => savePlan.mutate({ title: "Plano X" })}>go</button>;
    }
    render(<Wrapper><T /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Plano de ação criado"), { timeout: 1000 });
  });

  it("savePlan atualizado anuncia sucesso", async () => {
    function T() {
      const { savePlan } = useActionPlanMutations();
      return <button onClick={() => savePlan.mutate({ id: "p1", title: "Plano X" })}>go</button>;
    }
    render(<Wrapper><T /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Plano de ação atualizado"), { timeout: 1000 });
  });

  it("savePlan sem titulo anuncia erro", async () => {
    function T() {
      const { savePlan } = useActionPlanMutations();
      return <button onClick={() => savePlan.mutate({ title: "  " })}>go</button>;
    }
    render(<Wrapper><T /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Erro ao salvar plano de ação"), { timeout: 1000 });
  });

  it("saveTask sem titulo anuncia erro", async () => {
    function T() {
      const { saveTask } = useActionPlanMutations();
      return <button onClick={() => saveTask.mutate({ plan_id: "p1", title: "" })}>go</button>;
    }
    render(<Wrapper><T /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Erro ao salvar tarefa"), { timeout: 1000 });
  });
});

describe("E157 — useOpinionChannelMutations anuncia resultado", () => {
  it("submitMessage anuncia sucesso", async () => {
    rpcResult = { data: null, error: null };
    function T() {
      const { submitMessage } = useOpinionChannelMutations();
      return <button onClick={() => submitMessage.mutate({ body: "ola", category: "all" })}>go</button>;
    }
    render(<Wrapper><T /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Mensagem enviada"), { timeout: 1000 });
  });

  it("submitMessage com erro anuncia erro", async () => {
    rpcResult = { data: null, error: new Error("boom") };
    function T() {
      const { submitMessage } = useOpinionChannelMutations();
      return <button onClick={() => submitMessage.mutate({ body: "ola", category: "all" })}>go</button>;
    }
    render(<Wrapper><T /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Erro ao enviar mensagem"), { timeout: 1000 });
  });

  it("convertToPlan anuncia sucesso", async () => {
    rpcResult = { data: null, error: null };
    function T() {
      const { convertToPlan } = useOpinionChannelMutations();
      return <button onClick={() => convertToPlan.mutate({ messageId: "m1", title: "Plano" })}>go</button>;
    }
    render(<Wrapper><T /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Plano de ação criado"), { timeout: 1000 });
  });
});

describe("E157 — ProfileTab anuncia resultado", () => {
  it("salvar perfil anuncia sucesso", async () => {
    render(<Wrapper><ProfileTab /></Wrapper>);
    const save = screen.getByRole("button", { name: /Salvar Altera/i });
    await act(async () => { save.click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Perfil atualizado com sucesso!"), { timeout: 1000 });
  });
});

describe("E157 — DataPrivacyTab anuncia resultado", () => {
  it("exportar dados anuncia sucesso", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValue({ data: { ok: true }, error: null } as never);
    render(<Wrapper><DataPrivacyTab /></Wrapper>);
    await act(async () => { screen.getByRole("button", { name: /Baixar meus dados/i }).click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Seus dados foram exportados."), { timeout: 1000 });
  });

  it("exportar dados com erro anuncia erro", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValue({ data: { error: "X" }, error: null } as never);
    render(<Wrapper><DataPrivacyTab /></Wrapper>);
    await act(async () => { screen.getByRole("button", { name: /Baixar meus dados/i }).click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Erro ao exportar dados"), { timeout: 1000 });
  });
});

describe("E157 — SecurityTab anuncia resultado", () => {
  it("erro ao iniciar MFA anuncia erro", async () => {
    render(<Wrapper><SecurityTab /></Wrapper>);
    const btn = await screen.findByRole("button", { name: /Ativar MFA/i });
    await act(async () => { btn.click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Erro ao iniciar MFA"), { timeout: 1000 });
  });
});

describe("E157 — AdminFeatureFlags anuncia resultado", () => {
  it("atualizar anuncia sucesso", async () => {
    tableResults.feature_flags = { data: [{ id: "f1", key: "beta_rls", description: null, enabled: true, rollout_percentage: 50, updated_at: new Date().toISOString() }], error: null };
    render(<Wrapper><AdminFeatureFlags /></Wrapper>);
    await act(async () => { screen.getByRole("button", { name: /Atualizar/i }).click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Atualizado"), { timeout: 1000 });
  });

  it("percentual invalido anuncia erro", async () => {
    tableResults.feature_flags = { data: [{ id: "f1", key: "beta_rls", description: null, enabled: true, rollout_percentage: 50, updated_at: new Date().toISOString() }], error: null };
    render(<Wrapper><AdminFeatureFlags /></Wrapper>);
    const input = (await screen.findByLabelText(/Libera/i)) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "150" } });
    fireEvent.blur(input);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("O percentual deve ser um número inteiro entre 0 e 100"), { timeout: 1000 });
  });
});

describe("E157 — AdminIntegracoes anuncia resultado", () => {
  it("atualizar anuncia sucesso", async () => {
    tableResults.api_tokens = { data: [], error: null };
    render(<Wrapper><AdminIntegracoes /></Wrapper>);
    await act(async () => { screen.getByRole("button", { name: /Atualizar/i }).click(); });
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Atualizado"), { timeout: 1000 });
  });
});
