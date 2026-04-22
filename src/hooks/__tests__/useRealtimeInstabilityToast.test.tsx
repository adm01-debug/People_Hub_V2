/**
 * Regressão: o hook `useRealtimeInstabilityToast` deve:
 *  - Mostrar um `toast.warning` apenas após MAIS de 3 erros consecutivos
 *    (CHANNEL_ERROR ou TIMED_OUT) num mesmo canal — ou seja, na 4ª falha.
 *  - Dispensar o toast e emitir um `toast.success` quando o canal volta
 *    para `SUBSCRIBED`.
 *  - Resetar o contador de erros ao receber `SUBSCRIBED`, de forma que
 *    novos ciclos de instabilidade tenham que acumular >3 erros novamente.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Mock do sonner — precisa vir ANTES da importação do hook.
vi.mock("sonner", () => {
  const toast = Object.assign(vi.fn(), {
    warning: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    dismiss: vi.fn(),
  });
  return { toast };
});

// Mock do realtime — só precisamos do emitter e de uma stub para forceReconnectAll.
vi.mock("@/lib/realtime", async () => {
  type Listener = (name: string, status: string) => void;
  const listeners = new Set<Listener>();
  return {
    realtimeStatusEmitter: {
      on(fn: Listener) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      emit(name: string, status: string) {
        listeners.forEach((fn) => fn(name, status));
      },
    },
    forceReconnectAll: vi.fn(() => 0),
  };
});

import { toast } from "sonner";
import { realtimeStatusEmitter } from "@/lib/realtime";
import { useRealtimeInstabilityToast } from "@/hooks/useRealtimeInstabilityToast";

const TOAST_ID = "realtime-instability";

function emit(name: string, status: string) {
  act(() => {
    realtimeStatusEmitter.emit(name, status as never);
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useRealtimeInstabilityToast", () => {
  it("não exibe toast com 3 ou menos erros consecutivos", () => {
    renderHook(() => useRealtimeInstabilityToast());

    emit("ch-a", "CHANNEL_ERROR");
    emit("ch-a", "CHANNEL_ERROR");
    emit("ch-a", "CHANNEL_ERROR");

    expect(toast.warning).not.toHaveBeenCalled();
  });

  it("exibe toast.warning ao ultrapassar 3 erros (4ª falha)", () => {
    renderHook(() => useRealtimeInstabilityToast());

    emit("ch-a", "CHANNEL_ERROR");
    emit("ch-a", "CHANNEL_ERROR");
    emit("ch-a", "CHANNEL_ERROR");
    expect(toast.warning).not.toHaveBeenCalled();

    emit("ch-a", "CHANNEL_ERROR");

    expect(toast.warning).toHaveBeenCalledTimes(1);
    const [title, opts] = (toast.warning as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(title).toBe("Conexão instável");
    expect(opts).toMatchObject({ id: TOAST_ID });
    expect(opts.description).toContain("ch-a");
    expect(opts.description).toContain("4");
    expect(opts.action).toMatchObject({ label: "Reconectar agora" });
  });

  it("também conta TIMED_OUT como erro consecutivo", () => {
    renderHook(() => useRealtimeInstabilityToast());

    emit("ch-b", "TIMED_OUT");
    emit("ch-b", "CHANNEL_ERROR");
    emit("ch-b", "TIMED_OUT");
    emit("ch-b", "TIMED_OUT");

    expect(toast.warning).toHaveBeenCalledTimes(1);
    const [, opts] = (toast.warning as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(opts.description).toContain("TIMED_OUT");
  });

  it("dispensa o toast e emite success ao voltar para SUBSCRIBED", () => {
    renderHook(() => useRealtimeInstabilityToast());

    // Atinge instabilidade.
    emit("ch-c", "CHANNEL_ERROR");
    emit("ch-c", "CHANNEL_ERROR");
    emit("ch-c", "CHANNEL_ERROR");
    emit("ch-c", "CHANNEL_ERROR");
    expect(toast.warning).toHaveBeenCalledTimes(1);

    // Reconecta com sucesso.
    emit("ch-c", "SUBSCRIBED");

    expect(toast.dismiss).toHaveBeenCalledWith(TOAST_ID);
    expect(toast.success).toHaveBeenCalledTimes(1);
    const [title, opts] = (toast.success as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(title).toBe("Conexão restabelecida");
    expect(opts.description).toContain("ch-c");
  });

  it("não emite success se SUBSCRIBED chega sem toast prévio", () => {
    renderHook(() => useRealtimeInstabilityToast());

    emit("ch-d", "CHANNEL_ERROR");
    emit("ch-d", "SUBSCRIBED");

    expect(toast.warning).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.dismiss).not.toHaveBeenCalled();
  });

  it("SUBSCRIBED reseta o contador — novo ciclo precisa de >3 erros", () => {
    renderHook(() => useRealtimeInstabilityToast());

    // Primeiro ciclo: dispara toast.
    emit("ch-e", "CHANNEL_ERROR");
    emit("ch-e", "CHANNEL_ERROR");
    emit("ch-e", "CHANNEL_ERROR");
    emit("ch-e", "CHANNEL_ERROR");
    expect(toast.warning).toHaveBeenCalledTimes(1);

    // Reconectado.
    emit("ch-e", "SUBSCRIBED");
    expect(toast.success).toHaveBeenCalledTimes(1);

    // Segundo ciclo: 3 erros não bastam.
    emit("ch-e", "CHANNEL_ERROR");
    emit("ch-e", "CHANNEL_ERROR");
    emit("ch-e", "CHANNEL_ERROR");
    expect(toast.warning).toHaveBeenCalledTimes(1);

    // 4º erro dispara novo toast.
    emit("ch-e", "CHANNEL_ERROR");
    expect(toast.warning).toHaveBeenCalledTimes(2);
  });

  it("contadores são por canal — erros em canais distintos não somam", () => {
    renderHook(() => useRealtimeInstabilityToast());

    emit("ch-x", "CHANNEL_ERROR");
    emit("ch-x", "CHANNEL_ERROR");
    emit("ch-y", "CHANNEL_ERROR");
    emit("ch-y", "CHANNEL_ERROR");

    expect(toast.warning).not.toHaveBeenCalled();

    // Continua em ch-x até 4: dispara só por ch-x.
    emit("ch-x", "CHANNEL_ERROR");
    emit("ch-x", "CHANNEL_ERROR");

    expect(toast.warning).toHaveBeenCalledTimes(1);
    const [, opts] = (toast.warning as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(opts.description).toContain("ch-x");
  });
});
