/**
 * E058 / LB-023 — o nome do arquivo exportado do ponto deve usar o dia
 * LOCAL do usuário, nunca o dia UTC.
 *
 * Antes da correção, `exportFileBase` montava o carimbo com
 * `new Date().toISOString().slice(0, 10)`. Em Brasília (UTC-3), das 21h à
 * meia-noite o UTC já está no dia seguinte: o arquivo exportado à noite saía
 * com a data de amanhã.
 *
 * O relógio é fixado em horário UTC e o dia esperado é calculado por
 * `Intl.DateTimeFormat` no fuso do runtime — o teste vale em UTC (CI) e em
 * UTC-3 (dev), sem depender de qual é.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { exportFileBase } from "@/lib/ponto/history";

const runtimeTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Dia local que o relógio do runtime atribui a `instant`. */
function localDayOf(instant: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: runtimeTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

describe("exportFileBase — data local no nome do arquivo", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("usa o dia local do momento do clique, não o dia UTC", () => {
    // 01:00Z de 25/12 = 22:00 de 24/12 em Brasília (UTC-3).
    const instant = new Date("2026-12-25T01:00:00Z");
    vi.setSystemTime(instant);

    const base = exportFileBase("30");

    expect(base).toBe(`ponto-historico-30d-${localDayOf(instant)}`);
    // Invariante de negócio: nunca o dia seguinte ao relógio local.
    expect(base).not.toContain("2026-12-25T01");
  });

  it("mantém o mesmo dia local para o relógio no começo da tarde", () => {
    const instant = new Date("2026-12-24T15:00:00Z"); // 12:00 em Brasília
    vi.setSystemTime(instant);

    expect(exportFileBase("7")).toBe(`ponto-historico-7d-${localDayOf(instant)}`);
  });

  it("preserva o sufixo do intervalo escolhido", () => {
    vi.setSystemTime(new Date("2026-12-24T15:00:00Z"));

    expect(exportFileBase("all")).toMatch(/^ponto-historico-todos-\d{4}-\d{2}-\d{2}$/);
    expect(exportFileBase("90")).toMatch(/^ponto-historico-90d-\d{4}-\d{2}-\d{2}$/);
  });
});