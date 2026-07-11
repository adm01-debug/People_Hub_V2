/**
 * Constrói o payload de INSERT em `time_entries` para uma marcação de ponto.
 * Extraído de `usePonto.handleAction` para permitir testes unitários puros,
 * sem necessidade de renderizar o hook nem mockar a camada de rede.
 *
 * Regra: coordenadas ausentes viram `null` no banco (não NaN, não 0). O
 * `device_info` é gravado em JSONB e inclui `user_agent`, `platform` e
 * `accuracy_m` — este último útil para auditoria da qualidade do sinal GPS
 * no momento da marcação.
 */
export type PontoLocation = {
  latitude: number;
  longitude: number;
  accuracy: number;
};

export type PontoDeviceLike = Pick<Navigator, "userAgent" | "platform"> | null;

export type PontoInsertPayload = {
  user_id: string;
  type: string;
  entry_at: string;
  location_latitude: number | null;
  location_longitude: number | null;
  device_info: {
    user_agent: string;
    platform: string;
    accuracy_m: number | null;
  } | null;
};

export function buildPontoInsert(args: {
  userId: string;
  type: string;
  now: Date;
  location: PontoLocation | null | undefined;
  device: PontoDeviceLike;
}): PontoInsertPayload {
  const { userId, type, now, location, device } = args;
  return {
    user_id: userId,
    type,
    entry_at: now.toISOString(),
    location_latitude: location?.latitude ?? null,
    location_longitude: location?.longitude ?? null,
    device_info: device
      ? {
          user_agent: device.userAgent,
          platform: device.platform,
          accuracy_m: location?.accuracy ?? null,
        }
      : null,
  };
}
