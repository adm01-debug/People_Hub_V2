import { describe, it, expect } from "vitest";
import { supabase } from "@/integrations/supabase/client";

/**
 * Testes de Row Level Security (RLS) para Feature Flags.
 * Valida se as regras de acesso definidas no banco estão sendo respeitadas.
 */
describe("RLS: feature_flags", () => {
  it("should not allow anonymous users to read flags", async () => {
    // Garantir que estamos deslogados
    await supabase.auth.signOut();
    
    const { data } = await supabase
      .from("feature_flags")
      .select("*");
      
    // Supabase costuma retornar array vazio ou erro de permissão dependendo da config
    expect(data?.length || 0).toBe(0);
  });
});

