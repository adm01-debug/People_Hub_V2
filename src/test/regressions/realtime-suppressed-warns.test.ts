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
  return spy.mock.calls.map((c: unknown[]) => c.map(String).join(" ")).join("\n");
}

describe("createRealtimeChannel — throttle de warns suprimidos", () => {
  const created: FakeChannel[] = [];
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let infoSpy: ReturnType<typeof vi.spyOn>;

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
    vi.spyOn(Math, "random").mockReturnValue(0.5); // jitter determinístico
    logger.setLevel("debug");
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    logger.setLevel(null);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("primeiro CHANNEL_ERROR sempre loga (não há nada suprimido ainda)", () => {
    createRealtimeChannel("ch-first", [{ table: "t", onChange: () => {} }]);
    created[0]._trigger("CHANNEL_ERROR");

    const out = flatten(warnSpy);
    expect(out).toMatch(/\[realtime:ch-first\] CHANNEL_ERROR, reconectando \(tentativa 1\/10\)/);
    expect(out).not.toMatch(/warns suprimidos/);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it("warns dentro da janela de 60s não logam e incrementam o contador suprimido", async () => {
    createRealtimeChannel("ch-throttle", [{ table: "t", onChange: () => {} }]);

    // Primeiro erro: loga
    created[0]._trigger("CHANNEL_ERROR");
    expect(warnSpy).toHaveBeenCalledTimes(1);

    // Avança o backoff para criar o canal seguinte e dispara nova falha
    // 4 falhas adicionais dentro de uma janela < 60s → todas suprimidas
    for (let i = 0; i < 4; i++) {
      await vi.advanceTimersByTimeAsync(2_000); // < 60s acumulado
      const last = created[created.length - 1];
      last._trigger("CHANNEL_ERROR");
    }

    // Ainda apenas 1 warn (as 4 seguintes foram suprimidas)
    expect(warnSpy).toHaveBeenCalledTimes(1);

    // Reconexões aconteceram mesmo sem log
    expect(created.length).toBeGreaterThanOrEqual(3);
  });

  it("ao expirar a janela de 60s, próximo warn inclui contagem de warns suprimidos", async () => {
    createRealtimeChannel("ch-expire", [{ table: "t", onChange: () => {} }]);

    // 1) Primeiro warn
    created[0]._trigger("CHANNEL_ERROR");
    expect(warnSpy).toHaveBeenCalledTimes(1);

    // 2) 3 falhas suprimidas dentro da janela
    for (let i = 0; i < 3; i++) {
      await vi.advanceTimersByTimeAsync(5_000);
      created[created.length - 1]._trigger("CHANNEL_ERROR");
    }
    expect(warnSpy).toHaveBeenCalledTimes(1); // ainda só 1

    // 3) Aguarda passar a janela de 60s e dispara mais um erro
    await vi.advanceTimersByTimeAsync(70_000);
    created[created.length - 1]._trigger("CHANNEL_ERROR");

    // Agora deve ter 2 warns; o segundo menciona "(N warns suprimidos)"
    expect(warnSpy).toHaveBeenCalledTimes(2);
    const lastCall = warnSpy.mock.calls[warnSpy.mock.calls.length - 1]
      .map(String)
      .join(" ");
    expect(lastCall).toMatch(/warns suprimidos/);
    const m = lastCall.match(/\((\d+) warns suprimidos\)/);
    expect(m).not.toBeNull();
    expect(Number(m![1])).toBeGreaterThanOrEqual(3);
  });

  it("após emitir o warn que cita os suprimidos, o contador zera para a próxima janela", async () => {
    createRealtimeChannel("ch-reset", [{ table: "t", onChange: () => {} }]);

    created[0]._trigger("CHANNEL_ERROR"); // warn 1
    await vi.advanceTimersByTimeAsync(5_000);
    created[created.length - 1]._trigger("CHANNEL_ERROR"); // suprimido (1)
    await vi.advanceTimersByTimeAsync(5_000);
    created[created.length - 1]._trigger("CHANNEL_ERROR"); // suprimido (2)

    // Expira janela e dispara: emite warn com "(2 warns suprimidos)"
    await vi.advanceTimersByTimeAsync(70_000);
    created[created.length - 1]._trigger("CHANNEL_ERROR"); // warn 2 com "2 warns suprimidos"

    const lastBefore = warnSpy.mock.calls[warnSpy.mock.calls.length - 1]
      .map(String)
      .join(" ");
    expect(lastBefore).toMatch(/\(\d+ warns suprimidos\)/);
    const beforeMatch = lastBefore.match(/\((\d+) warns suprimidos\)/);
    expect(beforeMatch).not.toBeNull();
    const beforeCount = Number(beforeMatch![1]);
    expect(beforeCount).toBeGreaterThanOrEqual(2);

    // Próximo erro logo em seguida (ainda na nova janela): suprimido, sem log
    const callsAfterReset = warnSpy.mock.calls.length;
    await vi.advanceTimersByTimeAsync(2_000);
    created[created.length - 1]._trigger("CHANNEL_ERROR");
    expect(warnSpy.mock.calls.length).toBe(callsAfterReset);

    // Expira nova janela com pelo menos 1 suprimido → warn com "(N warns suprimidos)"
    await vi.advanceTimersByTimeAsync(70_000);
    created[created.length - 1]._trigger("CHANNEL_ERROR");
    const lastFinal = warnSpy.mock.calls[warnSpy.mock.calls.length - 1]
      .map(String)
      .join(" ");
    const finalMatch = lastFinal.match(/\((\d+) warns suprimidos\)/);
    expect(finalMatch).not.toBeNull();
    expect(Number(finalMatch![1])).toBeGreaterThanOrEqual(1);
  });

  it("SUBSCRIBED reseta o contador de suprimidos (próximo erro loga sem o sufixo)", async () => {
    createRealtimeChannel("ch-sub-reset", [{ table: "t", onChange: () => {} }]);

    created[0]._trigger("CHANNEL_ERROR"); // warn 1
    await vi.advanceTimersByTimeAsync(5_000);
    created[created.length - 1]._trigger("CHANNEL_ERROR"); // suprimido

    // Reconexão bem-sucedida
    await vi.advanceTimersByTimeAsync(5_000);
    created[created.length - 1]._trigger("SUBSCRIBED");

    // Novo erro depois do SUBSCRIBED: deve logar sem mencionar suprimidos
    warnSpy.mockClear();
    created[created.length - 1]._trigger("CHANNEL_ERROR");
    const out = flatten(warnSpy);
    expect(out).toMatch(/\(tentativa 1\/10\)/); // contador de attempts também resetou
    expect(out).not.toMatch(/warns suprimidos/);
  });

  // Suprime o uso não utilizado no escopo do beforeEach helper
  it("infoSpy é instalado para silenciar console em testes", () => {
    expect(infoSpy).toBeDefined();
  });
});
