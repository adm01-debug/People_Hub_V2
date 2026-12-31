/**
 * Validacao das variaveis de ambiente obrigatorias na entrada do app.
 * Os nomes batem com src/integrations/supabase/client.ts (arquivo gerado).
 * A mensagem cita apenas o NOME da variavel, nunca o valor.
 */
export const REQUIRED_ENV_VARS = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
] as const;

export function findMissingEnv(env: Record<string, string | undefined>): string[] {
  return REQUIRED_ENV_VARS.filter((name) => !(env[name] ?? "").trim());
}

export function buildEnvErrorMessage(missing: string[]): string {
  const names = missing.join(", ");
  const plural = missing.length > 1 ? "s" : "";
  return `Configuracao incompleta: falta${plural} a variavel${plural} de ambiente ${names}. A aplicacao nao pode ser carregada sem ${missing.length > 1 ? "elas" : "ela"}.`;
}
