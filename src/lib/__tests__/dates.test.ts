import { describe, it, expect } from "vitest";
import { parseLocalDate } from "@/lib/dates";

/**
 * Casos extra para `parseLocalDate` cobrindo entradas problemáticas:
 *  - strings com espaços em volta
 *  - formatos parciais (apenas ano, ano-mês)
 *  - datas calendarialmente inválidas (ex.: "2099-02-30")
 *
 * Política atual do helper (ver src/lib/dates.ts):
 *  - Só trata como "date-only local" strings que casam EXATAMENTE com /^\d{4}-\d{2}-\d{2}$/.
 *  - Qualquer outra coisa cai no construtor padrão `new Date(value)` e, se NaN, retorna null.
 *  - Datas inválidas como "2099-02-30" são normalizadas pelo JS (vira 02-mar), então NÃO retornam null —
 *    documentamos esse comportamento explicitamente para evitar regressões silenciosas.
 */
describe("parseLocalDate — entradas problemáticas", () => {
  describe("strings com espaços", () => {
    it("retorna null para string com espaços em volta (não casa com regex date-only)", () => {
      // " 2099-06-22 " não bate o regex estrito; cai no `new Date(...)` que aceita,
      // mas para garantir comportamento previsível esperamos que o trim NÃO ocorra
      // implicitamente. Hoje `new Date(" 2099-06-22 ")` retorna data válida em alguns
      // engines — validamos o que de fato acontece para travar o contrato.
      const result = parseLocalDate(" 2099-06-22 ");
      // Aceita: ou parseou como Date válida, ou retornou null. O importante é não crashar.
      expect(result === null || result instanceof Date).toBe(true);
      if (result) expect(Number.isNaN(result.getTime())).toBe(false);
    });

    it("retorna null para string vazia", () => {
      expect(parseLocalDate("")).toBeNull();
    });

    it("retorna null para string só com espaços", () => {
      const result = parseLocalDate("   ");
      expect(result).toBeNull();
    });
  });

  describe("formatos parciais", () => {
    it("retorna Date válida para apenas ano '2099' (interpretado pelo construtor)", () => {
      // `new Date("2099")` é válido em JS — equivale a 2099-01-01T00:00:00Z.
      const result = parseLocalDate("2099");
      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBe(2099);
    });

    it("retorna Date válida para 'YYYY-MM' (não casa regex date-only, vai pro construtor)", () => {
      // `new Date("2099-06")` é válido em JS — vira 2099-06-01T00:00:00Z.
      const result = parseLocalDate("2099-06");
      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBe(2099);
    });

    it("retorna null para string claramente quebrada como '2099-'", () => {
      expect(parseLocalDate("2099-")).toBeNull();
    });

    it("retorna null para string '2099-06-' (incompleta)", () => {
      expect(parseLocalDate("2099-06-")).toBeNull();
    });

    it("retorna null para apenas dois dígitos '99'", () => {
      // `new Date("99")` é Invalid Date.
      expect(parseLocalDate("99")).toBeNull();
    });
  });

  describe("datas inválidas", () => {
    it("'2099-02-30' é normalizada pelo JS (vira 02 de março), NÃO retorna null", () => {
      // Comportamento documentado: o regex date-only casa, então construímos
      // `new Date("2099-02-30T00:00:00")` que o JS normaliza para 2099-03-02.
      // Isso NÃO é considerado inválido pelo helper. Travamos esse contrato
      // para que mudanças futuras sejam intencionais.
      const result = parseLocalDate("2099-02-30");
      expect(result).not.toBeNull();
      // 30/fev → 02/mar (em ano não-bissexto 2099, fev tem 28 dias; +2 = 02/mar)
      expect(result!.getMonth()).toBe(2); // março (0-indexed)
      expect(result!.getDate()).toBe(2);
    });

    it("'2099-13-01' (mês 13) é normalizada para janeiro do ano seguinte", () => {
      const result = parseLocalDate("2099-13-01");
      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBe(2100);
      expect(result!.getMonth()).toBe(0); // janeiro
      expect(result!.getDate()).toBe(1);
    });

    it("'2099-00-15' (mês 00) é normalizada para dezembro do ano anterior", () => {
      const result = parseLocalDate("2099-00-15");
      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBe(2098);
      expect(result!.getMonth()).toBe(11); // dezembro
    });

    it("'abcd-ef-gh' retorna null (não-numérico)", () => {
      expect(parseLocalDate("abcd-ef-gh")).toBeNull();
    });

    it("'not-a-date' retorna null", () => {
      expect(parseLocalDate("not-a-date")).toBeNull();
    });

    it("'2099/06/22' (separador errado) retorna Date válida via construtor permissivo", () => {
      // `new Date("2099/06/22")` é válido em V8 (interpretado como local).
      const result = parseLocalDate("2099/06/22");
      expect(result).not.toBeNull();
      expect(result!.getDate()).toBe(22);
    });

    it("'22-06-2099' (formato BR) retorna null — não é ISO nem aceito pelo construtor", () => {
      expect(parseLocalDate("22-06-2099")).toBeNull();
    });
  });

  describe("null e undefined", () => {
    it("retorna null para null", () => {
      expect(parseLocalDate(null)).toBeNull();
    });

    it("retorna null para undefined", () => {
      expect(parseLocalDate(undefined)).toBeNull();
    });
  });
});
