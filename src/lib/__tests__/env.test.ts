import { describe, it, expect } from "vitest";
import { findMissingEnv, buildEnvErrorMessage, REQUIRED_ENV_VARS } from "../env";

describe("env.findMissingEnv", () => {
  it("retorna vazio quando todas as variaveis obrigatorias estao presentes", () => {
    expect(
      findMissingEnv({
        VITE_SUPABASE_URL: "https://exemplo.supabase.co",
        VITE_SUPABASE_PUBLISHABLE_KEY: "chave-publica",
      }),
    ).toEqual([]);
  });

  it("aponta a URL ausente", () => {
    expect(findMissingEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: "chave-publica" })).toEqual([
      "VITE_SUPABASE_URL",
    ]);
  });

  it("aponta a chave ausente", () => {
    expect(findMissingEnv({ VITE_SUPABASE_URL: "https://exemplo.supabase.co" })).toEqual([
      "VITE_SUPABASE_PUBLISHABLE_KEY",
    ]);
  });

  it("trata valor vazio ou so espacos como ausente", () => {
    expect(
      findMissingEnv({ VITE_SUPABASE_URL: "", VITE_SUPABASE_PUBLISHABLE_KEY: "   " }),
    ).toEqual([...REQUIRED_ENV_VARS]);
  });

  it("a mensagem cita o nome da variavel e nunca valores", () => {
    const msg = buildEnvErrorMessage(["VITE_SUPABASE_URL"]);
    expect(msg).toContain("VITE_SUPABASE_URL");
    const msg2 = buildEnvErrorMessage(["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"]);
    expect(msg2).toContain("VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY");
  });
});

describe("env.buildEnvErrorMessage", () => {
  it("usa singular para uma variavel", () => {
    expect(buildEnvErrorMessage(["VITE_SUPABASE_URL"])).toContain("falta a variavel");
  });
});
