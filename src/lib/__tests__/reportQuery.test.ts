import { describe, it, expect } from "vitest";
import {
  resolveSort,
  resolveViewName,
  sanitizeSearchTerm,
  buildSearchOr,
  pickTextColumns,
} from "@/lib/reportQuery";

describe("resolveViewName", () => {
  it("aceita view com prefixo v_", () => {
    expect(resolveViewName("v_headcount_por_departamento")).toBe("v_headcount_por_departamento");
  });

  it("remove o schema qualificado", () => {
    expect(resolveViewName("public.v_okr_progresso")).toBe("v_okr_progresso");
  });

  it("rejeita tabelas operacionais", () => {
    expect(resolveViewName("profiles")).toBe("");
    expect(resolveViewName("public.user_roles")).toBe("");
  });

  it("rejeita identificadores com caracteres perigosos", () => {
    expect(resolveViewName("v_x; drop table profiles")).toBe("");
    expect(resolveViewName('v_x"')).toBe("");
  });

  it("trata nulo/vazio", () => {
    expect(resolveViewName(null)).toBe("");
    expect(resolveViewName(undefined)).toBe("");
    expect(resolveViewName("")).toBe("");
  });
});

describe("sanitizeSearchTerm", () => {
  it("remove metacaracteres do PostgREST", () => {
    expect(sanitizeSearchTerm('ana,(silva)*"')).toBe("ana  silva");
  });

  it("preserva texto normal e acentos", () => {
    expect(sanitizeSearchTerm("  João Ávila ")).toBe("João Ávila");
  });

  it("retorna vazio para termo só de metacaracteres", () => {
    expect(sanitizeSearchTerm(",,()")).toBe("");
  });
});

describe("buildSearchOr", () => {
  it("monta um ilike por coluna", () => {
    expect(buildSearchOr(["nome", "email"], "ana")).toBe("nome.ilike.*ana*,email.ilike.*ana*");
  });

  it("descarta colunas com identificador inválido", () => {
    expect(buildSearchOr(["nome", "1bad", "x;y"], "ana")).toBe("nome.ilike.*ana*");
  });

  it("retorna null sem termo utilizável", () => {
    expect(buildSearchOr(["nome"], "   ")).toBeNull();
    expect(buildSearchOr(["nome"], "()")).toBeNull();
  });

  it("retorna null sem colunas elegíveis", () => {
    expect(buildSearchOr([], "ana")).toBeNull();
  });
});

describe("pickTextColumns", () => {
  it("seleciona apenas colunas string", () => {
    expect(pickTextColumns({ nome: "ana", idade: 30, ativo: true, obs: null })).toEqual(["nome"]);
  });

  it("retorna vazio sem amostra", () => {
    expect(pickTextColumns(undefined)).toEqual([]);
  });
});

describe("resolveSort", () => {
  it("retorna null quando não há coluna", () => {
    expect(resolveSort(null, ["a"])).toBeNull();
    expect(resolveSort({ column: "", ascending: true }, ["a"])).toBeNull();
  });

  it("rejeita identificadores inválidos", () => {
    expect(resolveSort({ column: "a;drop", ascending: true }, [])).toBeNull();
    expect(resolveSort({ column: "1col", ascending: true }, [])).toBeNull();
  });

  it("rejeita coluna inexistente na view", () => {
    expect(resolveSort({ column: "nome", ascending: true }, ["id", "total"])).toBeNull();
  });

  it("aceita coluna válida e normaliza a direção", () => {
    expect(resolveSort({ column: "nome", ascending: false }, ["nome"])).toEqual({
      column: "nome",
      ascending: false,
    });
  });
});
