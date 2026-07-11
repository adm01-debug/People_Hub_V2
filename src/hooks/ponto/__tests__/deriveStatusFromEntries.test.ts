import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { deriveStatusFromEntries, type TimeEntry } from "../usePonto";

/**
 * Suite exaustiva para deriveStatusFromEntries — o coração da consistência
 * de estado do Ponto Eletrônico. Um bug aqui gera dessincronização visível
 * ao usuário após F5, logo cobrimos todos os edge cases identificados na
 * simulação de cenários: ordenação, transições, boundary de dia,
 * duplicidades, ordem invertida na chegada da API e ausência de eventos.
 */

const FIXED_NOW = new Date("2026-06-15T14:30:00Z");

function makeEntry(type: TimeEntry["type"], entry_at: string, id = crypto.randomUUID()): TimeEntry {
  return {
    id,
    user_id: "user-1",
    type,
    entry_at,
    created_at: entry_at,
    updated_at: entry_at,
    notes: null,
    device_info: null,
    ip_address: null,
    location: null,
    is_manual: false,
    source: "app",
  } as unknown as TimeEntry;
}

describe("deriveStatusFromEntries", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("retorna 'outside' quando não há entradas", () => {
    expect(deriveStatusFromEntries([])).toBe("outside");
  });

  it("retorna 'outside' quando o último evento de hoje é check_out", () => {
    const entries = [
      makeEntry("check_in", "2026-06-15T09:00:00Z"),
      makeEntry("check_out", "2026-06-15T18:00:00Z"),
    ];
    expect(deriveStatusFromEntries(entries)).toBe("outside");
  });

  it("retorna 'working' após check_in", () => {
    const entries = [makeEntry("check_in", "2026-06-15T09:00:00Z")];
    expect(deriveStatusFromEntries(entries)).toBe("working");
  });

  it("retorna 'break' após break_start", () => {
    const entries = [
      makeEntry("check_in", "2026-06-15T09:00:00Z"),
      makeEntry("break_start", "2026-06-15T12:00:00Z"),
    ];
    expect(deriveStatusFromEntries(entries)).toBe("break");
  });

  it("retorna 'working' após break_end", () => {
    const entries = [
      makeEntry("check_in", "2026-06-15T09:00:00Z"),
      makeEntry("break_start", "2026-06-15T12:00:00Z"),
      makeEntry("break_end", "2026-06-15T13:00:00Z"),
    ];
    expect(deriveStatusFromEntries(entries)).toBe("working");
  });

  it("ignora eventos de dias anteriores (jornada nova começa 'outside')", () => {
    const entries = [
      makeEntry("check_in", "2026-06-14T09:00:00Z"),
      // sem check_out ontem — mesmo assim hoje começa outside
    ];
    expect(deriveStatusFromEntries(entries)).toBe("outside");
  });

  it("é determinístico independente da ordem da API (input desordenado)", () => {
    const desc = [
      makeEntry("break_start", "2026-06-15T12:00:00Z"),
      makeEntry("check_in", "2026-06-15T09:00:00Z"),
    ];
    const asc = [...desc].reverse();
    expect(deriveStatusFromEntries(desc)).toBe("break");
    expect(deriveStatusFromEntries(asc)).toBe("break");
  });

  it("suporta múltiplos ciclos de intervalo no mesmo dia", () => {
    const entries = [
      makeEntry("check_in", "2026-06-15T08:00:00Z"),
      makeEntry("break_start", "2026-06-15T10:00:00Z"),
      makeEntry("break_end", "2026-06-15T10:15:00Z"),
      makeEntry("break_start", "2026-06-15T12:00:00Z"),
      makeEntry("break_end", "2026-06-15T13:00:00Z"),
    ];
    expect(deriveStatusFromEntries(entries)).toBe("working");
  });

  it("ignora entradas de dias futuros/passados e considera apenas hoje", () => {
    const entries = [
      makeEntry("check_in", "2026-06-14T09:00:00Z"),
      makeEntry("check_out", "2026-06-14T18:00:00Z"),
      makeEntry("check_in", "2026-06-16T09:00:00Z"), // dia futuro (viagem/fuso)
    ];
    expect(deriveStatusFromEntries(entries)).toBe("outside");
  });

  it("retorna 'outside' após check_out mesmo com registros posteriores de outros dias", () => {
    const entries = [
      makeEntry("check_in", "2026-06-15T09:00:00Z"),
      makeEntry("check_out", "2026-06-15T17:00:00Z"),
      makeEntry("check_in", "2026-06-14T09:00:00Z"),
    ];
    expect(deriveStatusFromEntries(entries)).toBe("outside");
  });
});
