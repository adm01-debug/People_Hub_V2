import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import "@/test/mocks/supabase";
import { supabaseMock } from "@/test/mocks/supabase";
import { usePonto } from "../usePonto";

/**
 * Suite para handleAction — cobre insert em time_entries com e sem
 * geolocalização, garantindo que device_info e location_* sejam
 * gravados corretamente e nunca vazem dados de posições anteriores.
 */

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

vi.mock("@/lib/realtime", () => ({
  createRealtimeChannel: vi.fn(() => ({ unsubscribe: vi.fn() })),
}));

type InsertCall = { table: string; payload: Record<string, unknown> };

describe("usePonto.handleAction", () => {
  const inserts: InsertCall[] = [];

  beforeEach(() => {
    inserts.length = 0;
    supabaseMock.from.mockImplementation(((...args: unknown[]) => {
      const table = String(args[0] ?? "");
      const builder: Record<string, unknown> = {};
      builder.select = () => builder;
      builder.eq = () => builder;
      builder.order = () => builder;
      builder.limit = () => Promise.resolve({ data: [], error: null });
      builder.insert = (payload: Record<string, unknown>) => {
        inserts.push({ table, payload });
        return Promise.resolve({ data: null, error: null });
      };
      return builder;
    }) as never);
  });

  it("insere com location_* nulos quando geolocalização ausente", async () => {
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalled());

    await act(async () => {
      await result.current.handleAction("check_in", null);
    });

    const insert = inserts.find((i) => i.table === "time_entries");
    expect(insert).toBeDefined();
    expect(insert!.payload.user_id).toBe("user-1");
    expect(insert!.payload.type).toBe("check_in");
    expect(insert!.payload.location_latitude).toBeNull();
    expect(insert!.payload.location_longitude).toBeNull();
    const device = insert!.payload.device_info as { accuracy_m: number | null } | null;
    expect(device?.accuracy_m ?? null).toBeNull();
  });

  it("insere com coords e accuracy quando geolocalização disponível", async () => {
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalled());

    await act(async () => {
      await result.current.handleAction("check_in", {
        latitude: -23.5,
        longitude: -46.6,
        accuracy: 12.5,
      });
    });

    const insert = inserts.find((i) => i.table === "time_entries");
    expect(insert!.payload.location_latitude).toBe(-23.5);
    expect(insert!.payload.location_longitude).toBe(-46.6);
    const device = insert!.payload.device_info as { accuracy_m: number };
    expect(device.accuracy_m).toBe(12.5);
    expect(typeof device).toBe("object");
  });

  it("cada insert é isolado — não vaza payload entre chamadas", async () => {
    const { result } = renderHook(() => usePonto());
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalled());

    await act(async () => {
      await result.current.handleAction("check_in", {
        latitude: 1,
        longitude: 2,
        accuracy: 3,
      });
    });
    await act(async () => {
      await result.current.handleAction("break_start", null);
    });

    const timeInserts = inserts.filter((i) => i.table === "time_entries");
    expect(timeInserts).toHaveLength(2);
    expect(timeInserts[0].payload.location_latitude).toBe(1);
    expect(timeInserts[1].payload.location_latitude).toBeNull();
  });
});
