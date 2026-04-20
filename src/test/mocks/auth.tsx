import { vi } from "vitest";
import type { ReactNode } from "react";

const fakeUser = {
  id: "test-user-id",
  email: "test@example.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
};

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
  roles: ["colaborador" as const],
  loading: false,
  signOut: vi.fn(async () => {}),
  hasRole: () => true,
  refreshProfile: vi.fn(async () => {}),
};

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAuth: () => value,
}));

// ProtectedRoute mock — render children directly, skip auth gate
vi.mock("@/components/auth/ProtectedRoute", () => ({
  ProtectedRoute: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
