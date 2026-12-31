import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

// Builder encadeável controlável: cada teste define o resultado da consulta.
const db = vi.hoisted(() => ({
  result: { data: [] as unknown[], error: null as null | { message: string } },
}));

vi.mock("@/integrations/supabase/client", () => {
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  builder.select = chain;
  builder.or = chain;
  builder.limit = chain;
  builder.eq = chain;
  builder.then = (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) =>
    Promise.resolve(db.result).then(resolve, reject);
  return { supabase: { from: () => builder } };
});

import { useTimeConfiguration } from "@/hooks/ponto/useTimeConfiguration";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { DEFAULT_SHIFT_CONFIG } from "@/hooks/ponto/useShiftConfig";
import { usePerimeterConfig } from "@/hooks/ponto/usePerimeterConfig";

const UID = "11111111-1111-1111-1111-111111111111";

const makeWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

const row = {
  id: "cfg-1",
  user_id: UID,
  start_time: "08:00:00",
  end_time: "17:00:00",
  work_hours_per_day: "07:00:00",
  break_duration: "01:00:00",
  allow_overtime: true,
  require_photo: false,
  require_location: false,
  office_latitude: null,
  office_longitude: null,
  geo_fencing_radius_meters: null,
  compensation_window_days: 90,
  max_positive_balance_hours: 30,
  max_negative_balance_hours: 10,
};

beforeEach(() => {
  db.result = { data: [], error: null };
});

describe("useTimeConfiguration — HK-024: erro de leitura não vira ausência de configuração", () => {
  it("configuração carregada: devolve a linha do usuário e nenhum erro", async () => {
    db.result = { data: [row], error: null };
    const { result } = renderHook(() => useTimeConfiguration(UID), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.row?.id).toBe("cfg-1");
  });

  it("configuração inexistente: row nulo e nenhum erro (comportamento segue como hoje)", async () => {
    db.result = { data: [], error: null };
    const { result } = renderHook(() => useTimeConfiguration(UID), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.row).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it("falha de leitura: expõe o erro em vez de fingir que não há configuração", async () => {
    db.result = { data: null as unknown, error: { message: "network down" } } as never;
    const { result } = renderHook(() => useTimeConfiguration(UID), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeTruthy();
    expect(result.current.row).toBeNull();
  });
});

describe("useShiftConfig — HK-024: em erro aplica a regra mais restritiva", () => {
  it("falha de leitura não cai nos padrões permissivos", async () => {
    db.result = { data: null as unknown, error: { message: "network down" } } as never;
    const { result } = renderHook(() => useShiftConfig(UID), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeTruthy();
    expect(result.current.config).not.toBeNull();
    expect(result.current.config?.allowOvertime).toBe(false);
    expect(result.current.config?.requirePhoto).toBe(true);
    expect(result.current.config?.maxPositiveHours).toBe(0);
    // O valor numérico é exigido pelos cards (fallback `?? DAILY_TARGET_MIN`).
    expect(typeof result.current.config?.workMinutesPerDay).toBe("number");
  });

  it("ausência de configuração continua usando o padrão de hoje", async () => {
    db.result = { data: [], error: null };
    const { result } = renderHook(() => useShiftConfig(UID), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.config).toEqual(DEFAULT_SHIFT_CONFIG);
  });
});

describe("usePerimeterConfig — HK-024: em erro exige localização", () => {
  it("falha de leitura mantém requireLocation verdadeiro", async () => {
    db.result = { data: null as unknown, error: { message: "network down" } } as never;
    const { result } = renderHook(() => usePerimeterConfig(UID), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeTruthy();
    expect(result.current.config?.requireLocation).toBe(true);
  });
});