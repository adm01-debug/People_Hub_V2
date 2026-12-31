/** `PostgrestError` nao estende `Error`; extrai a mensagem sem depender do prototipo. */
export function getErrorMessage(err: unknown): string {
  if (typeof err === "string") return err;
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg) return msg;
  }
  if (err instanceof Error && err.message) return err.message;
  return "Erro desconhecido";
}
