/**
 * Re-export compatível: as future flags vivem em `@/lib/routerFutureFlags`
 * para serem reutilizadas tanto em produção (AppRouter) quanto em testes.
 * Mantemos esse módulo apenas para não quebrar imports antigos dos testes.
 */
export { ROUTER_FUTURE_FLAGS } from "@/lib/routerFutureFlags";
