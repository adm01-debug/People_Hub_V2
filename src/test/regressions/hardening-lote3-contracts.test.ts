import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

// Contratos de hardening do lote 3 — falham se a causa raiz voltar.
const root = resolve(__dirname, "../../..");
const read = (p: string) => readFileSync(resolve(root, p), "utf8");

describe("hardening lote 3", () => {
  it("realtime publica time_entries e training_reviews", () => {
    const files = readdirSync(resolve(root, "supabase/migrations")).filter((f) => f.endsWith(".sql"));
    expect(files.length).toBeGreaterThan(0);
    const realtime = files.map((f) => read(`supabase/migrations/${f}`)).join("\n");
    expect(realtime).toMatch(/ALTER PUBLICATION supabase_realtime ADD TABLE/);
    expect(realtime).toMatch(/'time_entries'/);
    expect(realtime).toMatch(/'training_reviews'/);
  });

  it("public-api consulta profiles por id (profiles nao tem user_id)", () => {
    const src = read("supabase/functions/public-api/index.ts");
    expect(src).not.toMatch(/\.select\("user_id,full_name,email/);
    expect(src).toMatch(/\.from\("profiles"\)/);
    expect(src).toMatch(/\.select\("id,full_name,email/);
  });

  it("notify-sensitive-action-bursts nao promove JWT comum a service_role", () => {
    const src = read("supabase/functions/notify-sensitive-action-bursts/index.ts");
    expect(src).not.toMatch(/probe\.status === 200/);
    expect(src).not.toMatch(/okByService = true/);
    expect(src).toMatch(/bearer === serviceRoleKey/);
  });

  it("AdminIntegracoes nao depende de disabled em <a> para bloquear relatorio inativo", () => {
    const src = read("src/pages/AdminIntegracoes.tsx");
    expect(src).not.toMatch(/asChild\s+disabled=\{!r\.is_active\}/);
    expect(src).toMatch(/r\.is_active \?/);
  });

  it("SecurityTab conclui o enrollment TOTP (challengeAndVerify + QR)", () => {
    const src = read("src/components/configuracoes/SecurityTab.tsx");
    expect(src).toMatch(/factorType: 'totp'/);
    expect(src).toMatch(/challengeAndVerify/);
    expect(src).toMatch(/data\.totp\.qr_code/);
    expect(src).not.toMatch(/console\.log\("MFA Enrollment Data:"/);
  });
});
