import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// E078 (BE-016): o botao "Reprocessar notificacoes de prazo" envia a sessao do
// usuario comum. A funcao so aceitava segredo de cron ou service role (401 para
// admins). Contrato: sessao validada em auth.getUser e papel admin lido em
// user_roles (nunca do corpo do pedido) antes de qualquer consulta de negocio.
const root = resolve(__dirname, "../../..");
const src = readFileSync(
  resolve(root, "supabase/functions/notify-training-deadlines/index.ts"),
  "utf8",
);

describe("E078 notify-training-deadlines: reenvio manual exige admin", () => {
  it("valida a sessao pelo auth.getUser e responde 401 sem usuario", () => {
    expect(src).toMatch(/authClient\.auth\.getUser\(\)/);
    expect(src).toMatch(/if \(authError \|\| !user\) \{\s*return jsonResponse\(\{ error: "Unauthorized" \}, 401\);/);
    expect(src).toMatch(/headers: \{ Authorization: authHeader \}/);
  });

  it("consulta o papel admin em user_roles pelo id do usuario autenticado", () => {
    expect(src).toMatch(/\.from\("user_roles"\)\s*\.select\("user_id"\)\s*\.eq\("user_id", user\.id\)\s*\.eq\("role", "admin"\)/);
    expect(src).toMatch(/if \(roleError \|\| !roleRow \|\| roleRow\.length === 0\) \{\s*return jsonResponse\(\{ error: "Forbidden" \}, 403\);/);
  });

  it("nao le papel do corpo do pedido nem de claims do token", () => {
    expect(src).not.toMatch(/req\.json\(/);
    expect(src).not.toMatch(/app_metadata/);
    expect(src).not.toMatch(/user_metadata/);
  });

  it("o caminho de cron/service role segue sem exigir sessao de usuario", () => {
    const guard = src.indexOf("if (!okBySecret && !okByService)");
    const getUser = src.indexOf("authClient.auth.getUser()");
    expect(guard).toBeGreaterThan(-1);
    expect(getUser).toBeGreaterThan(guard);
  });

  it("a checagem de sessao e papel vem antes da primeira consulta de negocio", () => {
    const forbidden = src.indexOf('{ error: "Forbidden" }, 403');
    const firstTrainings = src.indexOf('.from("trainings")');
    expect(forbidden).toBeGreaterThan(-1);
    expect(firstTrainings).toBeGreaterThan(forbidden);
  });

  it("mantem o catch com log e JSON 500", () => {
    expect(src).toMatch(/catch \(err\) \{\s*console\.error\("notify-training-deadlines error", err\);\s*return jsonResponse\(\{ error: err instanceof Error \? err\.message : String\(err\) \}, 500\);/);
  });
});