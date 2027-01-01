import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useAuth, AuthProvider } from "../useAuth";
import { ReactNode } from "react";

const mockFrom = vi.fn();
const mockRpc = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      getSession: vi.fn(() => Promise.resolve({ data: { session: { user: { id: "u1" } } } })),
    },
    from: (table: string) => mockFrom(table),
    rpc: () => mockRpc(),
  },
}));

const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;

function mockQueries(opts: {
  roles?: { data: unknown; error: unknown };
  profile?: { data: unknown; error: unknown };
}) {
  mockFrom.mockImplementation((table: string) => {
    if (table === "profiles") {
      const profileRes = opts.profile ?? { data: null, error: null };
      return { select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve(profileRes) }) }) };
    }
    const rolesRes = opts.roles ?? { data: [], error: null };
    const chain = {
      select: () => ({ eq: () => Promise.resolve(rolesRes) }),
    };
    return chain;
  });
  mockRpc.mockResolvedValue({ data: "u1@example.com", error: null });
}

describe("useAuth", () => {
  beforeEach(() => {
    mockFrom.mockReset();
    mockRpc.mockReset();
  });

  it("should initialize with loading state", async () => {
    mockQueries({});
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.loading).toBe(true);
  });

  it("carrega papeis e perfil com sucesso", async () => {
    mockQueries({
      roles: { data: [{ role: "admin" }], error: null },
      profile: { data: { id: "u1", full_name: "Ana" }, error: null },
    });
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.roles).toEqual(["admin"]);
    expect(result.current.loadError).toBe(false);
    expect(result.current.rolesLoaded).toBe(true);
    expect(result.current.hasRole("admin")).toBe(true);
  });

  it("hasRole so retorna true para os papeis carregados", async () => {
    mockQueries({
      roles: { data: [{ role: "gestor" }], error: null },
      profile: { data: { id: "u1", full_name: "Ana" }, error: null },
    });
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.rolesLoaded).toBe(true));

    expect(result.current.hasRole("gestor")).toBe(true);
    expect(result.current.hasRole("admin")).toBe(false);
    expect(result.current.hasRole("colaborador")).toBe(false);
  });

  it("erro ao ler papeis marca loadError e nao grava papeis vazios", async () => {
    mockQueries({
      roles: { data: null, error: { message: "boom" } },
      profile: { data: { id: "u1", full_name: "Ana" }, error: null },
    });
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.loadError).toBe(true);
    expect(result.current.rolesLoaded).toBe(true);
    expect(result.current.roles).toEqual([]);
  });

  it("erro ao ler perfil marca loadError", async () => {
    mockQueries({
      roles: { data: [{ role: "colaborador" }], error: null },
      profile: { data: null, error: { message: "boom" } },
    });
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.loadError).toBe(true);
    expect(result.current.roles).toEqual(["colaborador"]);
  });

  it("nova tentativa com sucesso limpa loadError e mantem loading enquanto carrega", async () => {
    mockQueries({
      roles: { data: null, error: { message: "boom" } },
      profile: { data: { id: "u1", full_name: "Ana" }, error: null },
    });
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.loadError).toBe(true);

    mockQueries({
      roles: { data: [{ role: "gestor" }], error: null },
      profile: { data: { id: "u1", full_name: "Ana" }, error: null },
    });

    await act(async () => {
      await result.current.refreshProfile();
    });

    expect(result.current.loadError).toBe(false);
    expect(result.current.roles).toEqual(["gestor"]);
    expect(result.current.hasRole("gestor")).toBe(true);
    expect(result.current.loading).toBe(false);
  });
});
