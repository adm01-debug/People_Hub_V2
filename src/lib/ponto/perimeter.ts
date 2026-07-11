/**
 * Cálculo de distância entre duas coordenadas geográficas (fórmula de Haversine).
 * Retorna a distância em metros. Precisão suficiente para geofencing (< 1%
 * de erro em distâncias abaixo de ~10 km, o que cobre todos os casos de sede
 * corporativa vs. usuário no perímetro).
 *
 * Referência: https://www.movable-type.co.uk/scripts/latlong.html
 */
export function haversineMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6_371_000; // raio médio da Terra em metros
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export type PerimeterStatus = "inside" | "outside" | "unknown";

/**
 * Avalia se uma posição está dentro do perímetro configurado.
 * - `unknown`: sem configuração de sede ou sem posição.
 * - `inside`: distância <= raio (considerando `accuracy` do GPS como margem).
 * - `outside`: distância > raio.
 *
 * A `accuracy` (±m do GPS) é somada ao raio para evitar falso-negativos:
 * um usuário parado na porta da sede não deve ser marcado como "fora" só
 * porque o GPS oscilou 15 m.
 */
export function evaluatePerimeter(args: {
  position: { latitude: number; longitude: number; accuracy: number } | null;
  office: { latitude: number; longitude: number } | null;
  radiusMeters: number | null;
}): { status: PerimeterStatus; distanceMeters: number | null } {
  const { position, office, radiusMeters } = args;
  if (!position || !office || !radiusMeters || radiusMeters <= 0) {
    return { status: "unknown", distanceMeters: null };
  }
  const distance = haversineMeters(position, office);
  const effectiveRadius = radiusMeters + Math.max(0, position.accuracy);
  return {
    status: distance <= effectiveRadius ? "inside" : "outside",
    distanceMeters: distance,
  };
}
