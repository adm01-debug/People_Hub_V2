import { describe, expect, it } from "vitest";
import { buildCsv, buildCsvSections, csvEscape } from "@/lib/csv";

describe("csvEscape", () => {
  it("retorna string vazia para null/undefined", () => {
    expect(csvEscape(null)).toBe("");
    expect(csvEscape(undefined)).toBe("");
  });

  it("não altera valores simples", () => {
    expect(csvEscape("abc")).toBe("abc");
    expect(csvEscape(42)).toBe("42");
  });

  it("envolve em aspas quando há separadores ou quebras", () => {
    expect(csvEscape("a;b")).toBe('"a;b"');
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape("linha1\nlinha2")).toBe('"linha1\nlinha2"');
  });

  it("duplica aspas internas", () => {
    expect(csvEscape('diz "olá"')).toBe('"diz ""olá"""');
  });
});

describe("buildCsv", () => {
  const rows = [
    { nome: "Ana; Silva", pontos: 10 },
    { nome: "Bruno", pontos: 0 },
  ];
  const columns = [
    { header: "Nome", value: (r: (typeof rows)[number]) => r.nome },
    { header: "Pontos", value: (r: (typeof rows)[number]) => r.pontos },
  ];

  it("usa ; como separador padrão e escapa células", () => {
    expect(buildCsv(rows, columns)).toBe('Nome;Pontos\n"Ana; Silva";10\nBruno;0');
  });

  it("respeita separador customizado", () => {
    expect(buildCsv(rows, columns, { separator: "," })).toBe(
      'Nome,Pontos\n"Ana; Silva",10\nBruno,0',
    );
  });

  it("gera apenas cabeçalho quando não há linhas", () => {
    expect(buildCsv([], columns)).toBe("Nome;Pontos");
  });
});

describe("buildCsvSections", () => {
  it("ignora seções vazias e separa por linha em branco", () => {
    const out = buildCsvSections([
      { title: "Resumo", content: "a;b" },
      { title: "Vazio", content: "   " },
      { title: "Outro", content: "c;d" },
    ]);
    expect(out).toBe("Resumo\na;b\n\nOutro\nc;d");
  });
});
