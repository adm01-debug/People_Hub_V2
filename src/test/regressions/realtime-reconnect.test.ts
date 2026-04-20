import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/mocks/supabase";
import { supabase } from "@/integrations/supabase/client";
import { createRealtimeChannel, type RealtimeStatus } from "@/lib/realtime";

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

describe("createRealtimeChannel — backoff reconnect", () => {
  const created: FakeChannel[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
    created.length = 0;
    (supabase.channel as unknown as ReturnType<typeof vi.fn>).mockImplementation((name: string) => {
      const ch = makeFakeChannel(name);
      created.push(ch);
      return ch;
    });
    (supabase.removeChannel as unknown as ReturnType<typeof vi.fn>).mockImplementation(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (ch: any) => ch?.unsubscribe?.(),
    );
    // Deterministic jitter midpoint
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("reconnects with exponential backoff after CHANNEL_ERROR", async () => {
    createRealtimeChannel("test-ch", [{ table: "x", onChange: () => {} }]);
    expect(created).toHaveLength(1);

    // First failure → schedule reconnect at ~1000ms (jitter=1.0 → exact 1000)
    created[0]._trigger("CHANNEL_ERROR");
    await vi.advanceTimersByTimeAsync(999);
    expect(created).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2);
    expect(created).toHaveLength(2);

    // Second failure → next attempt uses larger delay (backoff doubled)
    created[1]._trigger("CHANNEL_ERROR");
    await vi.advanceTimersByTimeAsync(1500);
    expect(created).toHaveLength(2); // 1500ms < 2000ms backoff, no new channel yet
    await vi.advanceTimersByTimeAsync(1000);
    expect(created).toHaveLength(3);
  });

  it("SUBSCRIBED resets the attempts counter", async () => {
    createRealtimeChannel("reset-ch", [{ table: "x", onChange: () => {} }]);
    created[0]._trigger("CHANNEL_ERROR");
    await vi.advanceTimersByTimeAsync(1100);
    expect(created).toHaveLength(2);

    created[1]._trigger("SUBSCRIBED");
    created[1]._trigger("CHANNEL_ERROR");
    // After SUBSCRIBED reset, next backoff is ~1000ms again (not 2000ms)
    await vi.advanceTimersByTimeAsync(1100);
    expect(created).toHaveLength(3);
  });

  it("unsubscribe cancels pending reconnect", async () => {
    const ch = createRealtimeChannel("dispose-ch", [{ table: "x", onChange: () => {} }]);
    created[0]._trigger("CHANNEL_ERROR");
    // Dispose before timer fires
    await ch.unsubscribe();
    await vi.advanceTimersByTimeAsync(5000);
    expect(created).toHaveLength(1);
  });
});
