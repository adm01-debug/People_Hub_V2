/**
 * Conteúdo canônico assinado do Espelho de Ponto (PDF).
 *
 * Fonte ÚNICA da montagem e do hash SHA-256 — usada tanto na emissão
 * (SignedMirrorCard) quanto na verificação (MirrorVerifierCard). O formato
 * (ordem de chaves, nomes de campo e período YYYY-MM) é compatível com os
 * PDFs já emitidos: qualquer mudança aqui invalida espelhos antigos.
 */

export interface MirrorCanonicalEntry {
  type: string;
  entry_at: string;
}

export interface MirrorCanonicalInput {
  userId: string;
  year: number;
  month: number; // 0-indexado (getMonth)
  entries: readonly MirrorCanonicalEntry[];
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function buildMirrorCanonical(input: MirrorCanonicalInput): string {
  const { userId, year, month, entries } = input;
  return JSON.stringify({
    userId,
    period: `${year}-${pad(month + 1)}`,
    entries: entries.map((e) => ({ t: e.type, at: e.entry_at })),
  });
}

export async function sha256Hex(text: string): Promise<string> {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashMirrorCanonical(input: MirrorCanonicalInput): Promise<string> {
  return sha256Hex(buildMirrorCanonical(input));
}
