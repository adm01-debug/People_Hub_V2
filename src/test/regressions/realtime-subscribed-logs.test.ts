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
    .map((c) => (typeof c === "string" ? c : String(c)))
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
    expect(out).toMatch(/\[first-conn\] realtime SUBSCRIBED/);
    expect(out).not.toMatch(/após \d+ tentativa/);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("reconexão: loga 'reconectando em Xms' e depois SUBSCRIBED com contagem de tentativas", async () => {
    createRealtimeChannel("reconn", [{ table: "x", onChange: () => {} }]);
    expect(created).toHaveLength(1);

    // Primeira falha: agenda reconexão e emite warn de erro + info de reconexão.
    created[0]._trigger("CHANNEL_ERROR");

    const warnAfterError = flatten(warnSpy);
    expect(warnAfterError).toMatch(
      /\[reconn\] realtime CHANNEL_ERROR, reconectando \(tentativa 1\/10\)/,
    );
    const infoAfterError = flatten(infoSpy);
    expect(infoAfterError).toMatch(
      /\[reconn\] realtime: reconectando em \d+ms \(tentativa 1\/10\)/,
    );

    // Avança o backoff (1000ms ± jitter) para criar o novo canal.
    await vi.advanceTimersByTimeAsync(1500);
    expect(created).toHaveLength(2);

    // Sucesso na 2ª tentativa: SUBSCRIBED deve mencionar "após 1 tentativa".
    infoSpy.mockClear();
    created[1]._trigger("SUBSCRIBED");
    const out = flatten(infoSpy);
    expect(out).toMatch(/\[reconn\] realtime SUBSCRIBED \(após 1 tentativa\)/);
  });

  it("offline prolongado: várias falhas dentro da janela de throttle emitem apenas 1 log de reconexão", async () => {
    createRealtimeChannel("offline", [{ table: "x", onChange: () => {} }]);

    // Dispara 5 falhas seguidas, intercalando com o avanço do timer
    // suficiente para criar novo canal (mas dentro da janela de 60s de warn-throttle).
    for (let i = 0; i < 5; i++) {
      const last = created[created.length - 1];
      last._trigger("CHANNEL_ERROR");
      // Avança bem além do backoff para garantir que o próximo connect ocorra.
      await vi.advanceTimersByTimeAsync(35_000);
    }

    // O `info` de "reconectando em Xms" usa throttle de 60s → apenas 1 ocorrência.
    const infoMatches = flatten(infoSpy).match(
      /\[offline\] realtime: reconectando em \d+ms/g,
    );
    expect(infoMatches?.length ?? 0).toBe(1);

    // O `warn` de CHANNEL_ERROR também respeita a mesma janela → 1 ocorrência,
    // e nas seguintes a contagem de "warns suprimidos" aparece quando a janela reabre.
    const warnMatches = flatten(warnSpy).match(
      /\[offline\] realtime CHANNEL_ERROR, reconectando/g,
    );
    expect(warnMatches?.length ?? 0).toBe(1);
  });
});
