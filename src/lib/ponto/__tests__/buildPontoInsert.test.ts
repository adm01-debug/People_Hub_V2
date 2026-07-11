import { describe, it, expect } from "vitest";
import { buildPontoInsert } from "../buildPontoInsert";

/**
 * Suite exaustiva para buildPontoInsert — garante que a persistência de
 * geolocalização e device_info em time_entries nunca vaze dados entre
 * marcações e sempre respeite `null` como ausência de sinal (nunca 0/NaN).
 */

const FIXED_NOW = new Date("2026-06-15T14:30:00Z");
const FAKE_NAV = { userAgent: "Mozilla/5.0 Test", platform: "Test-OS" };

describe("buildPontoInsert", () => {
  it("grava location_* nulos quando geolocalização ausente", () => {
    const p = buildPontoInsert({
      userId: "u1",
      type: "check_in",
      now: FIXED_NOW,
      location: null,
      device: FAKE_NAV,
    });
    expect(p.location_latitude).toBeNull();
    expect(p.location_longitude).toBeNull();
    expect(p.device_info?.accuracy_m).toBeNull();
    expect(p.device_info?.user_agent).toBe("Mozilla/5.0 Test");
  });

  it("grava coords e accuracy quando geolocalização disponível", () => {
    const p = buildPontoInsert({
      userId: "u1",
      type: "check_in",
      now: FIXED_NOW,
      location: { latitude: -23.5, longitude: -46.6, accuracy: 12.5 },
      device: FAKE_NAV,
    });
    expect(p.location_latitude).toBe(-23.5);
    expect(p.location_longitude).toBe(-46.6);
    expect(p.device_info?.accuracy_m).toBe(12.5);
  });

  it("grava device_info nulo quando navigator ausente (SSR)", () => {
    const p = buildPontoInsert({
      userId: "u1",
      type: "check_out",
      now: FIXED_NOW,
      location: { latitude: 1, longitude: 2, accuracy: 3 },
      device: null,
    });
    expect(p.device_info).toBeNull();
    // mesmo sem device, coords são gravadas
    expect(p.location_latitude).toBe(1);
  });

  it("entry_at é o now.toISOString() (auditoria precisa)", () => {
    const p = buildPontoInsert({
      userId: "u1",
      type: "check_in",
      now: FIXED_NOW,
      location: null,
      device: FAKE_NAV,
    });
    expect(p.entry_at).toBe("2026-06-15T14:30:00.000Z");
  });

  it("chamadas consecutivas não vazam payload entre si", () => {
    const withGps = buildPontoInsert({
      userId: "u1",
      type: "check_in",
      now: FIXED_NOW,
      location: { latitude: 10, longitude: 20, accuracy: 5 },
      device: FAKE_NAV,
    });
    const withoutGps = buildPontoInsert({
      userId: "u1",
      type: "break_start",
      now: FIXED_NOW,
      location: null,
      device: FAKE_NAV,
    });
    expect(withGps.location_latitude).toBe(10);
    expect(withoutGps.location_latitude).toBeNull();
    expect(withoutGps.device_info?.accuracy_m).toBeNull();
  });

  it("accuracy=0 é preservado (não confundido com null)", () => {
    const p = buildPontoInsert({
      userId: "u1",
      type: "check_in",
      now: FIXED_NOW,
      location: { latitude: 0, longitude: 0, accuracy: 0 },
      device: FAKE_NAV,
    });
    expect(p.location_latitude).toBe(0);
    expect(p.location_longitude).toBe(0);
    expect(p.device_info?.accuracy_m).toBe(0);
  });

  it("default: distance_from_office_m=null e perimeter_status='unknown'", () => {
    const p = buildPontoInsert({
      userId: "u1",
      type: "check_in",
      now: FIXED_NOW,
      location: { latitude: 1, longitude: 2, accuracy: 3 },
      device: FAKE_NAV,
    });
    expect(p.device_info?.distance_from_office_m).toBeNull();
    expect(p.device_info?.perimeter_status).toBe("unknown");
  });

  it("grava distância arredondada e status quando perímetro fornecido", () => {
    const p = buildPontoInsert({
      userId: "u1",
      type: "check_in",
      now: FIXED_NOW,
      location: { latitude: 1, longitude: 2, accuracy: 3 },
      device: FAKE_NAV,
      distanceFromOfficeMeters: 87.4,
      perimeterStatus: "inside",
    });
    expect(p.device_info?.distance_from_office_m).toBe(87);
    expect(p.device_info?.perimeter_status).toBe("inside");
  });

  it("status outside com distância grande é gravado íntegro", () => {
    const p = buildPontoInsert({
      userId: "u1",
      type: "check_in",
      now: FIXED_NOW,
      location: { latitude: 1, longitude: 2, accuracy: 3 },
      device: FAKE_NAV,
      distanceFromOfficeMeters: 1523.9,
      perimeterStatus: "outside",
    });
    expect(p.device_info?.distance_from_office_m).toBe(1524);
    expect(p.device_info?.perimeter_status).toBe("outside");
  });
});
