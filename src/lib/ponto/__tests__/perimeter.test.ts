import { describe, it, expect } from "vitest";
import { haversineMeters, evaluatePerimeter } from "../perimeter";

/**
 * Suite exaustiva para geofencing. Cobre precisão do Haversine,
 * comportamento de `accuracy` como margem de tolerância e todos os
 * casos de configuração ausente (unknown).
 */

// Paulista Ave, São Paulo — usado como âncora conhecida.
const PAULISTA = { latitude: -23.5613, longitude: -46.6564 };
// ~200 m ao norte (aproximação: 0.0018° latitude ~= 200 m)
const PAULISTA_200M_N = { latitude: -23.5595, longitude: -46.6564 };

describe("haversineMeters", () => {
  it("retorna ~0 para o mesmo ponto", () => {
    expect(haversineMeters(PAULISTA, PAULISTA)).toBeLessThan(0.001);
  });

  it("mede ~200 m entre pontos separados por 0.0018° de latitude", () => {
    const d = haversineMeters(PAULISTA, PAULISTA_200M_N);
    expect(d).toBeGreaterThan(190);
    expect(d).toBeLessThan(210);
  });

  it("é simétrico (A→B = B→A)", () => {
    const ab = haversineMeters(PAULISTA, PAULISTA_200M_N);
    const ba = haversineMeters(PAULISTA_200M_N, PAULISTA);
    expect(Math.abs(ab - ba)).toBeLessThan(0.001);
  });
});

describe("evaluatePerimeter", () => {
  it("retorna unknown quando falta configuração de sede", () => {
    const r = evaluatePerimeter({
      position: { ...PAULISTA, accuracy: 10 },
      office: null,
      radiusMeters: 100,
    });
    expect(r.status).toBe("unknown");
    expect(r.distanceMeters).toBeNull();
  });

  it("retorna unknown quando radius nulo ou <= 0", () => {
    const r = evaluatePerimeter({
      position: { ...PAULISTA, accuracy: 10 },
      office: PAULISTA,
      radiusMeters: 0,
    });
    expect(r.status).toBe("unknown");
  });

  it("retorna unknown quando sem posição", () => {
    const r = evaluatePerimeter({
      position: null,
      office: PAULISTA,
      radiusMeters: 100,
    });
    expect(r.status).toBe("unknown");
  });

  it("inside quando distância dentro do raio", () => {
    const r = evaluatePerimeter({
      position: { ...PAULISTA_200M_N, accuracy: 10 },
      office: PAULISTA,
      radiusMeters: 500,
    });
    expect(r.status).toBe("inside");
    expect(r.distanceMeters).toBeGreaterThan(190);
  });

  it("outside quando distância excede raio + accuracy", () => {
    const r = evaluatePerimeter({
      position: { ...PAULISTA_200M_N, accuracy: 5 },
      office: PAULISTA,
      radiusMeters: 100,
    });
    expect(r.status).toBe("outside");
  });

  it("accuracy grande do GPS empurra usuário borderline para inside", () => {
    // 200 m de distância, raio de 100 m, mas ±150 m de accuracy = tolerância 250 m
    const r = evaluatePerimeter({
      position: { ...PAULISTA_200M_N, accuracy: 150 },
      office: PAULISTA,
      radiusMeters: 100,
    });
    expect(r.status).toBe("inside");
  });
});
