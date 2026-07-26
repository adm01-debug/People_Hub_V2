import { describe, it, expect } from "vitest";
import { asArray, asNumber, asObject } from "@/lib/rpc";

describe("asArray", () => {
  it("retorna o próprio array quando o payload é válido", () => {
    const input = [1, 2, 3];
    expect(asArray<number>(input)).toEqual([1, 2, 3]);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["objeto", { a: 1 }],
    ["string", "abc"],
    ["número", 42],
    ["booleano", true],
  ])("retorna [] para payload malformado: %s", (_label, value) => {
    expect(asArray(value)).toEqual([]);
  });

  it("preserva a referência do array original (sem cópia desnecessária)", () => {
    const input: unknown[] = [];
    expect(asArray(input)).toBe(input);
  });
});

describe("asNumber", () => {
  it("aceita números finitos, incluindo zero e negativos", () => {
    expect(asNumber(10)).toBe(10);
    expect(asNumber(0)).toBe(0);
    expect(asNumber(-3.5)).toBe(-3.5);
  });

  it.each([
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["-Infinity", -Infinity],
    ["string numérica", "10"],
    ["null", null],
    ["undefined", undefined],
    ["objeto", {}],
  ])("cai no fallback padrão 0 para: %s", (_label, value) => {
    expect(asNumber(value)).toBe(0);
  });

  it("respeita o fallback customizado", () => {
    expect(asNumber(undefined, -1)).toBe(-1);
    expect(asNumber("x", 99)).toBe(99);
  });
});

describe("asObject", () => {
  it("retorna o objeto quando o payload é um objeto simples", () => {
    const input = { total: 3 };
    expect(asObject<{ total: number }>(input)).toEqual({ total: 3 });
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["array", [1, 2]],
    ["string", "abc"],
    ["número", 1],
  ])("retorna {} para payload malformado: %s", (_label, value) => {
    expect(asObject(value)).toEqual({});
  });
});

describe("composição defensiva (cenário RPC degradada)", () => {
  it("normaliza um payload JSONB parcial sem lançar exceção", () => {
    const raw: unknown = { per_training: null, total: "x", meta: [] };
    const obj = asObject<{ per_training: unknown; total: unknown; meta: unknown }>(raw);
    expect(asArray(obj.per_training)).toEqual([]);
    expect(asNumber(obj.total)).toBe(0);
    expect(asObject(obj.meta)).toEqual({});
  });

  it("normaliza payload totalmente ausente (RPC retornou null)", () => {
    const obj = asObject<{ items: unknown }>(null);
    expect(asArray(obj.items)).toEqual([]);
  });
});
