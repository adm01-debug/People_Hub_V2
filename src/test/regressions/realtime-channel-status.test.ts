/**
 * Regressão: API pública de inspeção de status (`getRealtimeChannelStatus` /
 * `getAllRealtimeChannelStatuses`).
 *
 * Garante que o snapshot reflete corretamente:
 *  - Estado inicial PENDING + attempts = 0.
 *  - Atualização do `lastStatus` após callbacks do Supabase.
 *  - Contador de tentativas crescendo a cada CHANNEL_ERROR.
 *  - Reset de tentativas após SUBSCRIBED.
 *  - `reconnectScheduled = true` enquanto há timer pendente.
 *  - Remoção do canal após `unsubscribe()`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/mocks/supabase";
import { supabase } from "@/integrations/supabase/client";
import {
  createRealtimeChannel,
  getAllRealtimeChannelStatuses,
  getRealtimeChannelStatus,
  type RealtimeStatus,
} from "@/lib/realtime";
import { logger } from "@/lib/logger";

type SubscribeCb = (status: RealtimeStatus, err?: Error) => void;

interface FakeChannel {
  name: string;
  on: ReturnType<typeof vi.fn>;
  subscribe: ReturnType<typeof vi.fn>;
  unsubscribe: ReturnType<typeof vi.fn>;
  _trigger: (status: RealtimeStatus, err?: Error) => void;
}

function makeFakeChannel(name: string): FakeChannel {
  let cb: SubscribeCb | null = null;
  const ch: FakeChannel = {
    name,
    on: vi.fn(),
    subscribe: vi.fn((c: SubscribeCb) => {
      cb = c;
      return ch;
    }),
    unsubscribe: vi.fn(async () => {}),
    _trigger: (status, err) => cb?.(status, err),
  };
  ch.on.mockReturnValue(ch);
  return ch;
}

describe("getRealtimeChannelStatus — snapshot público de debug", () => {
  const created: FakeChannel[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
    created.length = 0;
    (supabase.channel as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      (name: string) => {
        const ch = makeFakeChannel(name);
        created.push(ch);
        return ch;
      },
    );
    (supabase.removeChannel as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (ch: any) => ch?.unsubscribe?.(),
    );
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    logger.setLevel("silent");
  });

  afterEach(() => {
    vi.useRealTimers();
    logger.setLevel(null);
    vi.restoreAllMocks();
  });

  it("retorna null para um canal que nunca existiu", () => {
    expect(getRealtimeChannelStatus("nope")).toBeNull();
  });

  it("snapshot inicial expõe attempts=0 e lastStatus=PENDING", () => {
    createRealtimeChannel("init", [{ table: "x", onChange: () => {} }]);
    const s = getRealtimeChannelStatus("init");
    expect(s).not.toBeNull();
    expect(s!.name).toBe("init");
    expect(s!.attempts).toBe(0);
    expect(s!.maxAttempts).toBe(10);
    expect(s!.lastStatus).toBe("PENDING");
    expect(s!.lastStatusAt).toBeNull();
    expect(s!.ageMs).toBeNull();
    expect(s!.reconnectScheduled).toBe(false);
    expect(s!.disposed).toBe(false);
    expect(s!.lastError).toBeNull();
  });

  it("após SUBSCRIBED, lastStatus reflete e attempts permanece 0", () => {
    createRealtimeChannel("sub", [{ table: "x", onChange: () => {} }]);
    created[0]._trigger("SUBSCRIBED");

    const s = getRealtimeChannelStatus("sub")!;
    expect(s.lastStatus).toBe("SUBSCRIBED");
    expect(s.attempts).toBe(0);
    expect(s.lastStatusAt).not.toBeNull();
    expect(s.ageMs).toBeGreaterThanOrEqual(0);
    expect(s.reconnectScheduled).toBe(false);
  });

  it("CHANNEL_ERROR incrementa attempts e marca reconnectScheduled=true", async () => {
    createRealtimeChannel("err", [{ table: "x", onChange: () => {} }]);
    created[0]._trigger("CHANNEL_ERROR", new Error("boom"));

    const s1 = getRealtimeChannelStatus("err")!;
    expect(s1.lastStatus).toBe("CHANNEL_ERROR");
    expect(s1.attempts).toBe(1);
    expect(s1.reconnectScheduled).toBe(true);
    expect(s1.lastError).toBe("boom");

    // Após o backoff, novo canal é criado e timer é limpo.
    await vi.advanceTimersByTimeAsync(1500);
    expect(created).toHaveLength(2);
    const s2 = getRealtimeChannelStatus("err")!;
    expect(s2.reconnectScheduled).toBe(false);
    expect(s2.attempts).toBe(1); // só zera após SUBSCRIBED
  });

  it("SUBSCRIBED após erro reseta o contador para 0", async () => {
    createRealtimeChannel("reset", [{ table: "x", onChange: () => {} }]);
    created[0]._trigger("CHANNEL_ERROR");
    await vi.advanceTimersByTimeAsync(1500);
    expect(getRealtimeChannelStatus("reset")!.attempts).toBe(1);

    created[1]._trigger("SUBSCRIBED");
    const s = getRealtimeChannelStatus("reset")!;
    expect(s.attempts).toBe(0);
    expect(s.lastStatus).toBe("SUBSCRIBED");
  });

  it("getAllRealtimeChannelStatuses lista todos os canais ativos", () => {
    createRealtimeChannel("a", [{ table: "x", onChange: () => {} }]);
    createRealtimeChannel("b", [{ table: "y", onChange: () => {} }]);
    created[0]._trigger("SUBSCRIBED");
    created[1]._trigger("CHANNEL_ERROR");

    const all = getAllRealtimeChannelStatuses();
    const byName = Object.fromEntries(all.map((s) => [s.name, s]));
    expect(byName.a.lastStatus).toBe("SUBSCRIBED");
    expect(byName.b.lastStatus).toBe("CHANNEL_ERROR");
    expect(byName.b.attempts).toBe(1);
  });

  it("após unsubscribe(), o canal some do registry e retorna null", async () => {
    const ch = createRealtimeChannel("dispose", [{ table: "x", onChange: () => {} }]);
    expect(getRealtimeChannelStatus("dispose")).not.toBeNull();
    await ch.unsubscribe();
    expect(getRealtimeChannelStatus("dispose")).toBeNull();
  });

  it("expõe handles globais __realtimeStatus / __realtimeStatusAll", () => {
    const w = window as unknown as {
      __realtimeStatus: typeof getRealtimeChannelStatus;
      __realtimeStatusAll: typeof getAllRealtimeChannelStatuses;
    };
    expect(w.__realtimeStatus).toBe(getRealtimeChannelStatus);
    expect(w.__realtimeStatusAll).toBe(getAllRealtimeChannelStatuses);
  });
});
