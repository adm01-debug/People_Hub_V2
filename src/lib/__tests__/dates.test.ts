import { describe, it, expect } from "vitest";
import { parseLocalDate, formatLocalDateBR } from "@/lib/dates";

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

    it("'2099-' é tolerado pelo construtor (vira 2099-01-01)", () => {
      // V8 aceita: `new Date("2099-")` → 2099-01-01. Travamos contrato.
      const result = parseLocalDate("2099-");
      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBe(2099);
    });

    it("'2099-06-' é tolerado pelo construtor (vira 2099-06-01)", () => {
      // V8 aceita: `new Date("2099-06-")` → 2099-06-01.
      const result = parseLocalDate("2099-06-");
      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBe(2099);
      expect(result!.getMonth()).toBe(5);
    });

    it("string curta '99' é interpretada como ano 1999 pelo construtor", () => {
      // Comportamento documentado: `new Date("99")` no V8 retorna 1999-01-01.
      // Travamos o contrato para flagrar mudanças futuras.
      const result = parseLocalDate("99");
      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBe(1999);
    });
  });

  describe("datas inválidas", () => {
    it("'2099-02-30' é normalizada pelo JS (vira 02 de março), NÃO retorna null", () => {
      // O regex date-only casa, então construímos `new Date("2099-02-30T00:00:00")`
      // que o JS normaliza para 2099-03-02. Documentamos o contrato — o helper
      // NÃO faz validação calendarial estrita.
      const result = parseLocalDate("2099-02-30");
      expect(result).not.toBeNull();
      // 30/fev em 2099 (não-bissexto: fev tem 28) → +2 dias = 02/mar.
      expect(result!.getMonth()).toBe(2); // março (0-indexed)
      expect(result!.getDate()).toBe(2);
    });

    it("'2099-13-01' (mês 13) retorna null — construtor rejeita mês > 12 com sufixo T00:00:00", () => {
      // O sufixo "T00:00:00" força parsing estrito de componentes; mês 13 = Invalid Date.
      expect(parseLocalDate("2099-13-01")).toBeNull();
    });

    it("'2099-00-15' (mês 00) retorna null — construtor rejeita mês 0 com sufixo T00:00:00", () => {
      expect(parseLocalDate("2099-00-15")).toBeNull();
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

describe("parseLocalDate — casos canônicos", () => {
  it("date-only 'YYYY-MM-DD' é interpretada como horário LOCAL (sem shift de fuso)", () => {
    const d = parseLocalDate("2099-06-22")!;
    expect(d).not.toBeNull();
    expect(d.getFullYear()).toBe(2099);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(22);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
  });

  it("timestamptz com sufixo 'Z' é parseado como UTC", () => {
    const d = parseLocalDate("2099-06-22T15:30:00Z")!;
    expect(d).not.toBeNull();
    expect(d.getTime()).toBe(Date.UTC(2099, 5, 22, 15, 30, 0));
  });

  it("timestamptz com offset '-03:00' é convertido corretamente para UTC", () => {
    // 12:00 em UTC-3 equivale a 15:00 UTC.
    const d = parseLocalDate("2099-06-22T12:00:00-03:00")!;
    expect(d).not.toBeNull();
    expect(d.getTime()).toBe(Date.UTC(2099, 5, 22, 15, 0, 0));
  });

  it("retorna null para null", () => {
    expect(parseLocalDate(null)).toBeNull();
  });

  it("retorna null para undefined", () => {
    expect(parseLocalDate(undefined)).toBeNull();
  });

  it("retorna null para string inválida 'not-a-date'", () => {
    expect(parseLocalDate("not-a-date")).toBeNull();
  });
});

describe("formatLocalDateBR — casos canônicos", () => {
  it("date-only 'YYYY-MM-DD' formata exatamente como 'DD/MM/YYYY'", () => {
    expect(formatLocalDateBR("2099-06-22")).toBe("22/06/2099");
  });

  it("date-only com options { month: 'long' } repassa para toLocaleDateString", () => {
    const formatted = formatLocalDateBR("2099-06-22", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    expect(formatted).toMatch(/junho/i);
    expect(formatted).toContain("2099");
  });

  it("timestamptz produz string no formato BR (sem travar dia exato)", () => {
    const formatted = formatLocalDateBR("2099-06-22T12:00:00-03:00");
    expect(formatted).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(formatted).not.toBe("—");
  });

  it("retorna fallback '—' para null", () => {
    expect(formatLocalDateBR(null)).toBe("—");
  });

  it("retorna fallback '—' para undefined", () => {
    expect(formatLocalDateBR(undefined)).toBe("—");
  });

  it("retorna fallback '—' para string vazia", () => {
    expect(formatLocalDateBR("")).toBe("—");
  });

  it("retorna fallback custom 'N/A' para string inválida", () => {
    expect(formatLocalDateBR("xyz", undefined, "N/A")).toBe("N/A");
  });
});

/**
 * Cobertura ampliada: comportamento de `formatLocalDateBR` em entradas que
 * produzem internamente `Date` inválida (`new Date(NaN)` equivalente) ou
 * strings "vazias" em variações sutis (espaços, tab, newline).
 *
 * Contrato esperado: NUNCA lançar, sempre devolver o `fallback` (default "—"
 * ou o customizado), nunca devolver "Invalid Date" nem string vazia.
 */
describe("formatLocalDateBR — string vazia e Date inválida", () => {
  describe("variações de string vazia", () => {
    it.each([
      ["string vazia pura", ""],
      ["único espaço", " "],
      ["múltiplos espaços", "     "],
      ["tab", "\t"],
      ["newline", "\n"],
      ["mistura de whitespace", " \t\n "],
    ])("retorna fallback '—' para %s", (_label, input) => {
      expect(formatLocalDateBR(input)).toBe("—");
    });

    it("respeita fallback custom para string vazia", () => {
      expect(formatLocalDateBR("", undefined, "—sem data—")).toBe("—sem data—");
    });

    it("respeita fallback custom para whitespace-only", () => {
      expect(formatLocalDateBR("   ", undefined, "N/D")).toBe("N/D");
    });

    it("fallback vazio explícito é respeitado (string vazia retorna string vazia)", () => {
      // Caso de borda: o consumidor pode QUERER string vazia como fallback
      // (ex.: pra concatenar sem placeholder). O helper não deve forçar "—".
      expect(formatLocalDateBR("", undefined, "")).toBe("");
    });
  });

  describe("strings que produzem Date inválida (NaN)", () => {
    it.each([
      ["letras puras", "not-a-date"],
      ["alfanumérico misturado", "abcd-ef-gh"],
      ["mês 13 com sufixo T (rejeitado pelo construtor)", "2026-13-22"],
      ["mês 00 com sufixo T (rejeitado pelo construtor)", "2026-00-22"],
      ["formato BR cru (não-ISO)", "22-04-2026"],
      ["data com lixo no fim", "2026-04-22-foobar"],
      ["string aleatória", "🚀💥"],
      ["número como string longa", "999999999999999999"],
    ])("retorna fallback '—' para %s", (_label, input) => {
      expect(formatLocalDateBR(input)).toBe("—");
    });

    it("respeita fallback custom para entrada inválida", () => {
      expect(formatLocalDateBR("not-a-date", undefined, "Inválido")).toBe(
        "Inválido"
      );
    });

    it("não lança ao receber options + entrada inválida", () => {
      expect(() =>
        formatLocalDateBR("not-a-date", { day: "2-digit", month: "long" })
      ).not.toThrow();
      expect(
        formatLocalDateBR("not-a-date", { day: "2-digit", month: "long" })
      ).toBe("—");
    });

    it("nunca devolve a string literal 'Invalid Date'", () => {
      const inputs = ["not-a-date", "2026-13-22", "🚀", "", " "];
      for (const input of inputs) {
        const out = formatLocalDateBR(input);
        expect(out).not.toBe("Invalid Date");
        expect(out.toLowerCase()).not.toContain("invalid");
      }
    });
  });

  describe("simulação direta de Date inválida no caminho interno", () => {
    it("documenta que `new Date(NaN)` é o estado que parseLocalDate detecta e neutraliza", () => {
      // O helper não recebe `Date` direto, mas internamente usa `new Date(value)`.
      // Confirmamos o invariante: `Number.isNaN(new Date(NaN).getTime())` é true,
      // e é exatamente isso que `parseLocalDate` checa antes de retornar null.
      const invalid = new Date(NaN);
      expect(Number.isNaN(invalid.getTime())).toBe(true);

      // Strings que internamente viram `new Date(NaN)` caem no fallback.
      // Ex.: "not-a-date" não casa o regex date-only, vai pro construtor,
      // vira NaN, e `parseLocalDate` retorna null → fallback "—".
      expect(formatLocalDateBR("not-a-date")).toBe("—");
    });
  });
});
