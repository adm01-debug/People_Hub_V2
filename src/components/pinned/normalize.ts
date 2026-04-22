/**
 * Normaliza string para comparação acento/case-insensitive.
 * NFD decompõe acentos em caracteres base + diacríticos, depois removemos diacríticos.
 */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
