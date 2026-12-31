import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const authState = {
  user: { id: "test-user-id" } as { id: string } | null,
};

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => authState,
}));

const supabaseCalls: string[] = [];
const responses: Record<string, unknown> = {};

vi.mock("@/integrations/supabase/client", () => {
  const builder = (table: string) => {
    supabaseCalls.push(table);
    const result = { data: responses[table] ?? null, error: null };
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const chain: any = new Proxy({} as Record<string, unknown>, {
      get(_t, prop: string) {
        if (prop === "then") {
          return (resolveFn: (v: unknown) => unknown) => Promise.resolve(result).then(resolveFn);
        }
        if (prop === "maybeSingle" || prop === "single") {
          return () => Promise.resolve(result);
        }
        return () => chain;
      },
    });
    /* eslint-enable @typescript-eslint/no-explicit-any */
    return chain;
  };
  return { supabase: { from: (table: string) => builder(table) } };
});

import { useCareerProgress } from "@/hooks/useCareerProgress";

describe("useCareerProgress", () => {
  beforeEach(() => {
    authState.user = { id: "test-user-id" };
    supabaseCalls.length = 0;
    for (const key of Object.keys(responses)) delete responses[key];
  });

  it("não inventa dados quando o colaborador não tem trilha registrada", async () => {
    const { result } = renderHook(() => useCareerProgress());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasData).toBe(false);
    expect(result.current.progress).toBe(0);
    expect(result.current.requirementsCompleted).toBe(0);
    expect(result.current.currentLevel).toBe("");
    expect(result.current.nextLevel).toBe("");
    expect(supabaseCalls).toContain("user_career_progress");
  });

  it("calcula progresso real a partir de requirements_status × requirements do degrau atual", async () => {
    responses.user_career_progress = {
      id: "p1",
      step_id: "s1",
      started_at: new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10),
      created_at: "2020-01-01",
      requirements_status: { React: "done", SQL: "done", TypeScript: "pending", Testes: "pending" },
    };
    responses.career_steps = {
      id: "s1",
      level_name: "Pleno I",
      order_index: 4,
      requirements: ["React", "SQL", "TypeScript", "Testes"],
      path: { name: "Engenharia" },
    };

    const { result } = renderHook(() => useCareerProgress());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasData).toBe(true);
    expect(result.current.currentLevel).toBe("Pleno I");
    expect(result.current.trackName).toBe("Engenharia");
    expect(result.current.requirementsCompleted).toBe(2);
    expect(result.current.requirementsTotal).toBe(4);
    expect(result.current.progress).toBe(50);
    // 30 dias corridos desde started_at
    expect(result.current.daysInLevel).toBeGreaterThanOrEqual(29);
    expect(result.current.daysInLevel).toBeLessThanOrEqual(31);
  });
});

describe("rotas protegidas por papel", () => {
  it("/realtime-status exige a mesma role de administrador que /status", () => {
    const appSource = readFileSync(resolve(process.cwd(), "src/App.tsx"), "utf8");
    const statusRoute = /path="\/status"\s+element=\{<Protected role="admin">/.test(appSource);
    const realtimeRoute = /path="\/realtime-status"\s+element=\{<Protected role="admin">/.test(appSource);
    expect(statusRoute).toBe(true);
    expect(realtimeRoute).toBe(true);
  });
});

describe("relatórios desativados", () => {
  it("ReportRunner filtra report_definitions por is_active", () => {
    const source = readFileSync(resolve(process.cwd(), "src/pages/ReportRunner.tsx"), "utf8");
    const start = source.indexOf('from("report_definitions")');
    expect(start).toBeGreaterThan(-1);
    const block = source.slice(start, start + 600);
    expect(block).toContain('.eq("is_active", true)');
  });
});

describe("meta diária do Ponto", () => {
  it("cards usam a jornada configurada em vez de 480 fixo", () => {
    for (const file of ["HoursBankCard.tsx", "AnalyticsCard.tsx", "AiInsightsCard.tsx"]) {
      const source = readFileSync(resolve(process.cwd(), "src/components/ponto", file), "utf8");
      expect(source, file).toContain("useShiftConfig(user?.id)");
      expect(source, file).toContain("shiftConfig?.workMinutesPerDay ?? DAILY_TARGET_MIN");
      expect(source, file).not.toMatch(/targetMinPerDay:\s*480/);
    }
  });

  it("registro do Ponto exibe a meta configurada, sem 08:00 nem 8h fixos", () => {
    const punch = readFileSync(resolve(process.cwd(), "src/pages/ponto/PunchCard.tsx"), "utf8");
    expect(punch).toContain("useShiftConfig(user?.id)");
    expect(punch).toContain("config?.workMinutesPerDay ?? DAILY_TARGET_MIN");
    expect(punch).not.toMatch(/>08:00</);

    const today = readFileSync(resolve(process.cwd(), "src/pages/ponto/TodayStatusCard.tsx"), "utf8");
    expect(today).toContain("useShiftConfig(user?.id)");
    expect(today).toContain("config?.workMinutesPerDay ?? DAILY_TARGET_MIN");
    expect(today).not.toMatch(/DAILY_TARGET_MIN - workedMin/);
    expect(today).not.toMatch(/workedMin \/ DAILY_TARGET_MIN/);

    const bank = readFileSync(resolve(process.cwd(), "src/components/ponto/HoursBankCard.tsx"), "utf8");
    expect(bank).not.toContain("meta diária de 8h");
    expect(bank).toContain("fmtHM(shiftConfig?.workMinutesPerDay ?? DAILY_TARGET_MIN)");
  });
});
