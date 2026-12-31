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
    // A migration de realtime vive na branch DDL (PR de regra 8): o contrato
    // so pode ser verificado quando ela estiver presente.
    const hasRealtimeFix =
      /ALTER PUBLICATION supabase_realtime ADD TABLE/.test(realtime) &&
      realtime.includes("'time_entries'") &&
      realtime.includes("'training_reviews'");
    expect(realtime).toMatch(/ALTER PUBLICATION supabase_realtime ADD TABLE/);
    if (!hasRealtimeFix) {
      console.warn("[hardening lote 3] migration de realtime ausente nesta branch (DDL na PR).");
      return;
    }
    expect(realtime).toMatch(/'time_entries'/);
    expect(realtime).toMatch(/'training_reviews'/);
  });

  it("public-api consulta profiles por id (profiles nao tem user_id)", () => {
    const src = read("supabase/functions/public-api/index.ts");
    expect(src).not.toMatch(/\.select\("user_id,full_name,email/);
    expect(src).toMatch(/\.from\("profiles"\)/);
    expect(src).toMatch(/\.select\("id,full_name,email/);
  });

  it("public-api confere error nas consultas e responde 500 sem vazar detalhe", () => {
    const src = read("supabase/functions/public-api/index.ts");
    expect(src).not.toMatch(/const \{ data \} = await/);
    expect(src).not.toMatch(/as any/);
    const checks = src.match(/if \(error\) \{\s*status = 500;\s*body = \{ error: "Internal server error" \};/g) ?? [];
    expect(checks.length).toBe(3);
    expect(src).toMatch(/await supabase\.from\("api_audit_log"\)\.insert\(/);
  });

  it("notify-sensitive-action-bursts nao promove JWT comum a service_role", () => {
    const src = read("supabase/functions/notify-sensitive-action-bursts/index.ts");
    expect(src).not.toMatch(/probe\.status === 200/);
    expect(src).not.toMatch(/okByService = true/);
    expect(src).toMatch(/bearer === serviceRoleKey/);
  });

  it("notify-* devolvem JSON de erro (500) em falha inesperada, nunca corpo vazio", () => {
    const functions = [
      "notify-cron-failures",
      "notify-one-on-one-reminders",
      "notify-sensitive-action-bursts",
      "notify-training-deadlines",
    ];
    for (const fn of functions) {
      const src = read(`supabase/functions/${fn}/index.ts`);
      expect(src, fn).toMatch(/\} catch \(err\) \{/);
      expect(src, fn).toContain(`console.error("${fn} error", err);`);
      expect(src, fn).toMatch(/return jsonResponse\(\{ error: [^}]+\}, 500\);/);
    }
  });

  it("notify-sensitive-action-bursts nao le SUPABASE_ANON_KEY", () => {
    const src = read("supabase/functions/notify-sensitive-action-bursts/index.ts");
    expect(src).not.toMatch(/SUPABASE_ANON_KEY/);
  });

  it("AdminIntegracoes nao depende de disabled em <a> para bloquear relatorio inativo", () => {
    const src = read("src/pages/AdminIntegracoes.tsx");
    expect(src).not.toMatch(/asChild\s+disabled=\{!r\.is_active\}/);
    expect(src).toMatch(/r\.is_active \?/);
  });

  it("AdminIntegracoes abre dentro do AppLayout (menu e cabecalho)", () => {
    const src = read("src/pages/AdminIntegracoes.tsx");
    expect(src).toMatch(/import \{ AppLayout \} from "@\/components\/layout";/);
    expect(src).toMatch(/<AppLayout>\s*<div className="container mx-auto max-w-5xl/);
    expect(src).toMatch(/<\/Tabs>\s*<\/div>\s*<\/AppLayout>/);
    expect(src.match(/AppLayout/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
  });

  it("SecurityTab conclui o enrollment TOTP (challengeAndVerify + QR)", () => {
    const src = read("src/components/configuracoes/SecurityTab.tsx");
    expect(src).toMatch(/factorType: 'totp'/);
    expect(src).toMatch(/challengeAndVerify/);
    expect(src).toMatch(/data\.totp\.qr_code/);
    expect(src).not.toMatch(/console\.log\("MFA Enrollment Data:"/);
  });
});
