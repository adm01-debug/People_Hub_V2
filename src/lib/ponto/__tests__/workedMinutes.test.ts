import { describe, it, expect } from "vitest";
import { todaysWorkedMinutes } from "../workedMinutes";

const NOW = new Date("2026-07-11T18:00:00");
const at = (h: number, m = 0) =>
  new Date(2026, 6, 11, h, m, 0).toISOString();
const atDay = (day: number, h: number, m = 0) =>
  new Date(2026, 6, day, h, m, 0).toISOString();

describe("todaysWorkedMinutes", () => {
  it("retorna 0 quando não há eventos", () => {
    expect(todaysWorkedMinutes([], NOW)).toBe(0);
  });

  it("check_in sem check_out conta até agora", () => {
    const worked = todaysWorkedMinutes(
      [{ type: "check_in", entry_at: at(9) }],
      NOW,
    );
    expect(worked).toBe(9 * 60); // 9h..18h
  });

  it("jornada completa com intervalo desconta a pausa", () => {
    const worked = todaysWorkedMinutes(
      [
        { type: "check_in", entry_at: at(8) },
        { type: "break_start", entry_at: at(12) },
        { type: "break_end", entry_at: at(13) },
        { type: "check_out", entry_at: at(17) },
      ],
      NOW,
    );
    expect(worked).toBe(8 * 60); // 4h + 4h
  });

  it("múltiplos intervalos no mesmo dia", () => {
    const worked = todaysWorkedMinutes(
      [
        { type: "check_in", entry_at: at(9) },
        { type: "break_start", entry_at: at(10, 30) },
        { type: "break_end", entry_at: at(10, 45) },
        { type: "break_start", entry_at: at(12) },
        { type: "break_end", entry_at: at(13) },
        { type: "check_out", entry_at: at(17) },
      ],
      NOW,
    );
    // 9-10:30 (90) + 10:45-12 (75) + 13-17 (240) = 405
    expect(worked).toBe(405);
  });

  it("ignora eventos de outros dias", () => {
    const worked = todaysWorkedMinutes(
      [
        { type: "check_in", entry_at: atDay(10, 9) },
        { type: "check_out", entry_at: atDay(10, 18) },
        { type: "check_in", entry_at: at(14) },
      ],
      NOW,
    );
    expect(worked).toBe(4 * 60); // apenas 14h..18h de hoje
  });

  it("aceita eventos em ordem embaralhada", () => {
    const worked = todaysWorkedMinutes(
      [
        { type: "check_out", entry_at: at(17) },
        { type: "check_in", entry_at: at(9) },
      ],
      NOW,
    );
    expect(worked).toBe(8 * 60);
  });

  it("check_in duplicado não zera contagem", () => {
    const worked = todaysWorkedMinutes(
      [
        { type: "check_in", entry_at: at(9) },
        { type: "check_in", entry_at: at(9, 30) },
        { type: "check_out", entry_at: at(17) },
      ],
      NOW,
    );
    expect(worked).toBe(8 * 60); // par 9->17, o segundo check_in é ignorado
  });

  it("break_end sem check_in prévio é ignorado", () => {
    const worked = todaysWorkedMinutes(
      [
        { type: "break_end", entry_at: at(9) },
        { type: "check_out", entry_at: at(10) },
      ],
      NOW,
    );
    // break_end abre; check_out fecha => 1h
    expect(worked).toBe(60);
  });

  it("intervalo aberto (usuário em pausa) não soma até agora", () => {
    const worked = todaysWorkedMinutes(
      [
        { type: "check_in", entry_at: at(9) },
        { type: "break_start", entry_at: at(12) },
      ],
      NOW,
    );
    expect(worked).toBe(3 * 60); // apenas 9-12
  });

  it("nunca retorna valor negativo", () => {
    const worked = todaysWorkedMinutes(
      [
        { type: "check_out", entry_at: at(9) },
        { type: "check_in", entry_at: at(10) },
      ],
      NOW,
    );
    expect(worked).toBeGreaterThanOrEqual(0);
  });
});
