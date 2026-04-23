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
  describe("strings com espaços (trim aplicado antes do regex)", () => {
    it("string com espaços em volta de date-only válida é tratada como date-only (trim)", () => {
      const result = parseLocalDate(" 2099-06-22 ");
      expect(result).not.toBeNull();
      expect(result!.getFullYear()).toBe(2099);
      expect(result!.getMonth()).toBe(5);
      expect(result!.getDate()).toBe(22);
      // Hora local zerada — confirma que entrou no caminho date-only LOCAL,
      // não no construtor permissivo (que poderia interpretar como UTC).
      expect(result!.getHours()).toBe(0);
      expect(result!.getMinutes()).toBe(0);
    });

    it("apenas espaço à esquerda preserva o dia 22 sem shift de fuso", () => {
      const result = parseLocalDate("   2099-06-22");
      expect(result).not.toBeNull();
      expect(result!.getDate()).toBe(22);
      expect(result!.getHours()).toBe(0);
    });

    it("apenas espaço à direita preserva o dia 22 sem shift de fuso", () => {
      const result = parseLocalDate("2099-06-22   ");
      expect(result).not.toBeNull();
      expect(result!.getDate()).toBe(22);
      expect(result!.getHours()).toBe(0);
    });

    it("tab e newline em volta também são removidos", () => {
      const result = parseLocalDate("\t\n2099-06-22\n\t");
      expect(result).not.toBeNull();
      expect(result!.getDate()).toBe(22);
    });

    it("data inválida com espaços continua sendo rejeitada (trim não burla validação)", () => {
      // Após trim, vira "2099-02-30" → validação calendarial rejeita.
      expect(parseLocalDate(" 2099-02-30 ")).toBeNull();
    });

    it("retorna null para string vazia", () => {
      expect(parseLocalDate("")).toBeNull();
    });

    it("retorna null para string só com espaços", () => {
      expect(parseLocalDate("   ")).toBeNull();
    });

    it("retorna null para string só com whitespace misto (tab, newline)", () => {
      expect(parseLocalDate(" \t\n ")).toBeNull();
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
    it("'2099-02-30' retorna null — validação calendarial estrita (fev tem 28)", () => {
      // O JS normalizaria pra 02/mar; nossa validação rejeita explicitamente.
      expect(parseLocalDate("2099-02-30")).toBeNull();
    });

    it("'2025-02-29' retorna null — não-bissexto", () => {
      // 2025 não é bissexto (não divisível por 4). 29/fev é inválido.
      expect(parseLocalDate("2025-02-29")).toBeNull();
    });

    it("'2024-02-29' é VÁLIDO — bissexto (divisível por 4 e não por 100)", () => {
      const result = parseLocalDate("2024-02-29");
      expect(result).not.toBeNull();
      expect(result!.getMonth()).toBe(1);
      expect(result!.getDate()).toBe(29);
    });

    it("'2100-02-29' retorna null — fim de século NÃO bissexto (regra dos 400)", () => {
      // 2100 é divisível por 100 mas não por 400 → não-bissexto.
      expect(parseLocalDate("2100-02-29")).toBeNull();
    });

    it("'2000-02-29' é VÁLIDO — divisível por 400", () => {
      const result = parseLocalDate("2000-02-29");
      expect(result).not.toBeNull();
      expect(result!.getDate()).toBe(29);
    });

    it("'2024-04-31' retorna null — abril tem 30 dias", () => {
      expect(parseLocalDate("2024-04-31")).toBeNull();
    });

    it("'2024-06-31' retorna null — junho tem 30 dias", () => {
      expect(parseLocalDate("2024-06-31")).toBeNull();
    });

    it("'2024-12-32' retorna null — dezembro tem 31, dia 32 inválido", () => {
      expect(parseLocalDate("2024-12-32")).toBeNull();
    });

    it("'2024-01-00' retorna null — dia zero inválido", () => {
      expect(parseLocalDate("2024-01-00")).toBeNull();
    });

    it("'2099-13-01' (mês 13) retorna null", () => {
      expect(parseLocalDate("2099-13-01")).toBeNull();
    });

    it("'2099-00-15' (mês 00) retorna null", () => {
      expect(parseLocalDate("2099-00-15")).toBeNull();
    });

    it("'abcd-ef-gh' retorna null (não-numérico, falha no regex)", () => {
      expect(parseLocalDate("abcd-ef-gh")).toBeNull();
    });

    it("'not-a-date' retorna null", () => {
      expect(parseLocalDate("not-a-date")).toBeNull();
    });

    it("'2099/06/22' (separador errado) retorna Date válida via construtor permissivo", () => {
      // Não casa o regex date-only, vai pro construtor permissivo do V8.
      // Esse caminho NÃO é o foco do validador estrito (vale só pra date-only).
      const result = parseLocalDate("2099/06/22");
      expect(result).not.toBeNull();
      expect(result!.getDate()).toBe(22);
    });

    it("'22-06-2099' (formato BR) retorna null — não é ISO nem aceito pelo construtor", () => {
      expect(parseLocalDate("22-06-2099")).toBeNull();
    });

    it("último dia válido de cada mês NÃO é rejeitado", () => {
      // Garante que o validador não tem off-by-one no limite superior.
      const validLastDays = [
        "2024-01-31",
        "2024-03-31",
        "2024-05-31",
        "2024-07-31",
        "2024-08-31",
        "2024-10-31",
        "2024-12-31",
        "2024-04-30",
        "2024-06-30",
        "2024-09-30",
        "2024-11-30",
      ];
      for (const s of validLastDays) {
        expect(parseLocalDate(s)).not.toBeNull();
      }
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
