import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type FunctionsSchema = Database["public"]["Functions"];
export type RpcName = keyof FunctionsSchema;

type FnDef<Name extends RpcName> = FunctionsSchema[Name];

// Some overloaded functions produce a union of { Args; Returns } shapes; distribute helpers over the union.
export type RpcArgs<Name extends RpcName> = FnDef<Name> extends { Args: infer A } ? A : never;
export type RpcReturns<Name extends RpcName> = FnDef<Name> extends { Returns: infer R } ? R : never;

export interface TypedRpcResult<Name extends RpcName> {
  data: RpcReturns<Name> | null;
  error: { message: string; code?: string; details?: string; hint?: string } | null;
}

/**
 * Wrapper tipado sobre `supabase.rpc` que aplica automaticamente os tipos
 * gerados em `src/integrations/supabase/types.ts`.
 *
 * Substitui o padrão `(supabase.rpc as unknown as (...) => ...)` que
 * espalhava `no-explicit-any` pelos hooks. O `as never`/`as unknown` interno
 * fica encapsulado em um único ponto, mantendo a assinatura pública 100% tipada.
 */
export async function typedRpc<Name extends RpcName>(
  fn: Name,
  ...rest: RpcArgs<Name> extends never
    ? [args?: undefined]
    : undefined extends RpcArgs<Name>
      ? [args?: RpcArgs<Name>]
      : [args: RpcArgs<Name>]
): Promise<TypedRpcResult<Name>> {
  const args = rest[0];
  // O client SDK aceita `undefined` como "sem args"; usamos cast controlado
  // para lidar com a união de sobrecargas do tipo `Functions`.
  const client = supabase.rpc as unknown as (
    name: string,
    args?: Record<string, unknown>,
  ) => Promise<TypedRpcResult<Name>>;
  return client(fn as string, args as Record<string, unknown> | undefined);
}
