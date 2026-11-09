/**
 * Regressão: logs de ciclo de vida do `createRealtimeChannel`.
 *
 * Cobre três cenários do logger configurável:
 *  1. Primeira conexão SUBSCRIBED → log "realtime SUBSCRIBED" (sem sufixo de tentativas).
 *  2. Reconexão bem-sucedida após CHANNEL_ERROR → log "SUBSCRIBED (após N tentativa[s])"
 *     e log de "reconectando em Xms (tentativa N/10)" antes.
 *  3. Offline prolongado (várias falhas em janela curta) → apenas 1 log de reconexão
 *     dentro da janela de throttle (60s); demais são suprimidos.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/test/mocks/supabase";
import { supabase } from "@/integrations/supabase/client";
import { createRealtimeChannel, type RealtimeStatus } from "@/lib/realtime";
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

function flatten(spy: ReturnType<typeof vi.spyOn>): string {
  return spy.mock.calls
    .flat()
    .map((c: unknown) => (typeof c === "string" ? c : String(c)))
    .join("\n");
}

describe("createRealtimeChannel — logs SUBSCRIBED / reconexão", () => {
  const created: FakeChannel[] = [];
  let infoSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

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
    // Garante que o logger deixe info/warn passarem durante o teste.
    logger.setLevel("debug");
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    logger.setLevel(null);
    vi.restoreAllMocks();
  });

  it("primeira conexão: SUBSCRIBED loga sem sufixo de tentativas", () => {
    createRealtimeChannel("first-conn", [{ table: "x", onChange: () => {} }]);
    created[0]._trigger("SUBSCRIBED");

    const out = flatten(infoSpy);
    expect(out).toMatch(/\[realtime:first-conn\] SUBSCRIBED/);
    expect(out).not.toMatch(/após \d+ tentativa/);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("reconexão: loga warn de CHANNEL_ERROR e depois SUBSCRIBED com contagem de tentativas", async () => {
    createRealtimeChannel("reconn", [{ table: "x", onChange: () => {} }]);
    expect(created).toHaveLength(1);

    // Primeira falha: emite warn de erro com (tentativa 1/10).
    created[0]._trigger("CHANNEL_ERROR");

    const warnAfterError = flatten(warnSpy);
    expect(warnAfterError).toMatch(
      /\[realtime:reconn\] CHANNEL_ERROR, reconectando \(tentativa 1\/10\)/,
    );

    // Avança o backoff (~1000ms ± jitter) para criar o novo canal.
    await vi.advanceTimersByTimeAsync(1500);
    expect(created).toHaveLength(2);

    // Sucesso na 2ª tentativa: SUBSCRIBED deve mencionar "após 1 tentativa".
    infoSpy.mockClear();
    created[1]._trigger("SUBSCRIBED");
    const out = flatten(infoSpy);
    expect(out).toMatch(/\[realtime:reconn\] SUBSCRIBED \(após 1 tentativa\)/);
  });

  it("offline prolongado: várias falhas dentro da janela de throttle (60s) emitem apenas 1 warn", async () => {
    createRealtimeChannel("offline", [{ table: "x", onChange: () => {} }]);

    // Dispara 5 falhas, cada uma seguida de um avanço de timer suficiente para
    // criar o próximo canal — mas o tempo total fica abaixo da janela de 60s.
    for (let i = 0; i < 5; i++) {
      const last = created[created.length - 1];
      last._trigger("CHANNEL_ERROR");
      await vi.advanceTimersByTimeAsync(10_000);
    }

    // Apenas 1 warn de CHANNEL_ERROR deve ter sido emitido (throttle de 60s).
    const warnMatches = flatten(warnSpy).match(
      /\[realtime:offline\] CHANNEL_ERROR, reconectando/g,
    );
    expect(warnMatches?.length ?? 0).toBe(1);

    // Vários canais foram recriados, comprovando que as reconexões aconteceram
    // mesmo sem log adicional.
    expect(created.length).toBeGreaterThanOrEqual(3);
  });
});
