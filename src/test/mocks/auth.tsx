import { vi } from "vitest";
import type { ReactNode } from "react";
import type { AppRole } from "@/hooks/useAuth";

const fakeUser = {
  id: "test-user-id",
  email: "test@example.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
};

const defaultRoles: AppRole[] = ["colaborador"];
let mockRoles: AppRole[] = [...defaultRoles];

/** Troca os papeis devolvidos pelo mock de useAuth. Sem chamada, o papel e colaborador. */
export function setMockRoles(roles: AppRole[]) {
  mockRoles = [...roles];
}

/** Restaura o papel padrao (colaborador). Use em afterEach de testes que chamam setMockRoles. */
export function resetMockRoles() {
  mockRoles = [...defaultRoles];
}

const value = {
  user: fakeUser,
  session: { user: fakeUser, access_token: "x", refresh_token: "x", expires_in: 3600, token_type: "bearer" },
  profile: {
    id: "test-user-id",
    full_name: "Usuário Teste",
    email: "test@example.com",
    department: "RH",
    job_title: "QA",
    avatar_url: null,
    manager_id: null,
  },
  get roles() {
    return mockRoles;
  },
  loading: false,
  signOut: vi.fn(async () => {}),
  hasRole: (role: AppRole) => mockRoles.includes(role),
  refreshProfile: vi.fn(async () => {}),
};

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAuth: () => value,
}));

// ProtectedRoute mock — render children directly, skip auth gate (a rota real e coberta na E134)
vi.mock("@/components/auth/ProtectedRoute", () => ({
  ProtectedRoute: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
