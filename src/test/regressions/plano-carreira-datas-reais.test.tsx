import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import { PlanoCarreira } from "@/pages/PlanoCarreira";

type Progress = {
  started_at: string | null;
  expected_next_step_date: string | null;
};

const state = vi.hoisted(() => ({
  progress: {
    id: "p1",
    step_id: "s2",
    requirements_status: {} as Record<string, string>,
    started_at: "2026-03-10",
    expected_next_step_date: null as string | null,
    career_steps: {
      path_id: "path-1",
      order_index: 2,
      level_name: "Pleno",
      salary_range_min: null,
      salary_range_max: null,
      evolution_tips: null,
      requirements: [],
      path: { name: "Trilha de Engenharia" },
    },
  } as Progress & Record<string, unknown>,
}));

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ user: { id: "u1" }, roles: ["admin"], hasRole: () => true, loading: false }),
}));

vi.mock("@/components/layout/AppLayout", () => ({
  AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const ALL_STEPS = [
  { id: "s1", path_id: "path-1", order_index: 1, level_name: "Júnior", requirements: [] },
  { id: "s2", path_id: "path-1", order_index: 2, level_name: "Pleno", requirements: [] },
  { id: "s3", path_id: "path-1", order_index: 3, level_name: "Sênior", requirements: [] },
  { id: "s4", path_id: "path-1", order_index: 4, level_name: "Especialista", requirements: [] },
];

vi.mock("@/integrations/supabase/client", () => {
  const builder = (table: string) => {
    const b: Record<string, unknown> = {
      select: () => b,
      eq: () => b,
      order: () => b,
      maybeSingle: () =>
        Promise.resolve({ data: table === "user_career_progress" ? state.progress : null, error: null }),
      then: (resolve: (v: unknown) => unknown) =>
        Promise.resolve({ data: table === "career_steps" ? ALL_STEPS : [], error: null }).then(resolve),
    };
    return b;
  };
  return {
    supabase: {
      from: (table: string) => builder(table),
      auth: {
        getSession: () => Promise.resolve({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
      },
    },
  };
});

function renderPage() {
  return render(
    <MemoryRouter>
      <PlanoCarreira />
    </MemoryRouter>
  );
}

describe("PlanoCarreira — datas reais na trilha (E046)", () => {
  it("mostra a data de início real do nível atual em vez de 'Definido'", async () => {
    state.progress.expected_next_step_date = null;
    renderPage();
    await waitFor(() => expect(screen.getByText("Pleno")).toBeInTheDocument());
    expect(screen.getByText((_, el) => el?.textContent?.replace(/\s+/g, " ").trim() === "Desde: 10/03/2026")).toBeInTheDocument();
    expect(screen.queryByText("Definido")).not.toBeInTheDocument();
  });

  it("mostra a previsão do próximo nível quando existir, e omite quando não existir", async () => {
    state.progress.expected_next_step_date = "2026-09-01";
    renderPage();
    await waitFor(() => expect(screen.getByText("Pleno")).toBeInTheDocument());
    expect(screen.getByText((_, el) => el?.textContent?.replace(/\s+/g, " ").trim() === "Previsão: 01/09/2026")).toBeInTheDocument();
  });

  it("não exibe placeholder '-' nem legenda para níveis sem data", async () => {
    state.progress.expected_next_step_date = null;
    renderPage();
    await waitFor(() => expect(screen.getAllByText("Sênior").length).toBeGreaterThan(0));
    expect(screen.queryByText("-")).not.toBeInTheDocument();
    expect(screen.queryByText((_, el) => el?.textContent?.trim().startsWith("Previsão:") ?? false)).not.toBeInTheDocument();
  });
});
