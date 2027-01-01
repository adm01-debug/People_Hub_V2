import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";

/**
 * Testes de Row Level Security (RLS) para Feature Flags.
 * Valida se as regras de acesso definidas no banco estão sendo respeitadas.
 *
 * Só roda contra o banco descartável de teste (TEST_SUPABASE_URL e
 * TEST_SUPABASE_ANON_KEY). Sem essas variáveis o bloco inteiro fica pulado e
 * nenhuma chamada sai — em especial, nunca fala com o banco de produção.
 */
const url = process.env.TEST_SUPABASE_URL;
const anonKey = process.env.TEST_SUPABASE_ANON_KEY;

describe.skipIf(!url || !anonKey)("RLS: feature_flags", () => {
  it("should not allow anonymous users to read flags", async () => {
    const anon = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await anon.from("feature_flags").select("*");

    // Desfecho explícito: lista vazia sem erro, ou o erro de permissão esperado.
    // Qualquer outro erro (rede, URL errada, chave inválida) reprova.
    if (error) {
      expect(error.code).toBe("42501");
      expect(data).toBeNull();
    } else {
      expect(Array.isArray(data)).toBe(true);
      expect(data).toHaveLength(0);
    }
  });
});
