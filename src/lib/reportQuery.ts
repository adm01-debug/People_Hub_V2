/**
 * Camada de acesso a dados dos relatórios dinâmicos (`report_definitions`).
 *
 * Toda a paginação, contagem e filtragem acontece no servidor (PostgREST):
 * trazer a view inteira para o browser não escala — uma view de headcount ou
 * de ponto pode ter centenas de milhares de linhas, e o antigo `.limit(1000)`
 * silenciosamente truncava o relatório, produzindo números errados na tela e
 * no CSV exportado.
 */
import { supabase } from "@/integrations/supabase/client";
import { asArray, asNumber } from "@/lib/rpc";

/** Teto absoluto de linhas em uma exportação CSV (proteção de memória). */
export const REPORT_EXPORT_MAX_ROWS = 20000;

/**
 * Allowlist de identificadores de fonte de dados.
 *
 * `query_view` vem do banco e é interpolado num `.from()` dinâmico. Restringir
 * ao prefixo `v_` garante que apenas views analíticas — nunca tabelas
 * operacionais — sejam legíveis por esta tela, mesmo que uma definição de
 * relatório seja adulterada.
 */
const SAFE_VIEW_RE = /^v_[a-z0-9_]{1,60}$/;

/** Identificador de coluna aceito num filtro (evita injeção no parâmetro `or`). */
const SAFE_COLUMN_RE = /^[a-z_][a-z0-9_]{0,62}$/i;

/**
 * Extrai e valida o nome da view. Retorna `""` quando a definição aponta para
 * algo fora da allowlist — o chamador deve tratar isso como erro de definição.
 */
export function resolveViewName(queryView: string | null | undefined): string {
  if (!queryView) return "";
  const bare = queryView.includes(".") ? queryView.split(".").pop()! : queryView;
  return SAFE_VIEW_RE.test(bare) ? bare : "";
}

/**
 * Remove os metacaracteres da gramática de filtros do PostgREST
 * (`,` separa condições, `()` delimita, `*` é curinga do ilike, `"` cita).
 */
export function sanitizeSearchTerm(term: string): string {
  return term.replace(/[,()"*\\]/g, " ").trim();
}

/**
 * Monta o parâmetro `or=` com um `ilike` por coluna textual.
 * Retorna `null` quando não há termo utilizável ou nenhuma coluna elegível.
 */
export function buildSearchOr(columns: string[], term: string): string | null {
  const safeTerm = sanitizeSearchTerm(term);
  if (!safeTerm) return null;
  const safeCols = columns.filter((c) => SAFE_COLUMN_RE.test(c));
  if (safeCols.length === 0) return null;
  return safeCols.map((c) => `${c}.ilike.*${safeTerm}*`).join(",");
}

/**
 * Colunas em que a busca textual faz sentido. Aplicar `ilike` sobre colunas
 * numéricas/date faz o PostgREST devolver 400, então derivamos o conjunto a
 * partir de uma linha de amostra.
 */
export function pickTextColumns(sample: Record<string, unknown> | undefined): string[] {
  if (!sample) return [];
  return Object.keys(sample).filter((k) => typeof sample[k] === "string");
}

interface PostgrestLike {
  data: unknown;
  error: { message: string } | null;
  count: number | null;
}

interface QueryBuilderLike extends PromiseLike<PostgrestLike> {
  or: (filter: string) => QueryBuilderLike;
  order: (column: string, opts: { ascending: boolean; nullsFirst?: boolean }) => QueryBuilderLike;
  range: (from: number, to: number) => QueryBuilderLike;
  limit: (n: number) => QueryBuilderLike;
}

/**
 * O client tipado não conhece nomes de view computados em runtime; este é o
 * único ponto de escape, e ele só é alcançado após `resolveViewName`.
 */
function dynamicFrom(view: string) {
  const client = supabase as unknown as {
    from: (v: string) => {
      select: (cols: string, opts?: { count: "exact" }) => QueryBuilderLike;
    };
  };
  return client.from(view);
}

export interface ReportPage {
  rows: Record<string, unknown>[];
  total: number;
}

/** Estado de ordenação server-side. `column` vazio = ordem natural da view. */
export interface ReportSort {
  column: string;
  ascending: boolean;
}

/**
 * Valida a coluna de ordenação contra as colunas realmente existentes na view
 * (derivadas da linha de amostra). Sem esse cruzamento, um `order=` arbitrário
 * vindo da URL/estado produziria 400 no PostgREST — ou pior, vazaria a
 * estrutura interna via mensagens de erro.
 */
export function resolveSort(
  sort: ReportSort | null | undefined,
  availableColumns: string[],
): ReportSort | null {
  if (!sort?.column) return null;
  if (!SAFE_COLUMN_RE.test(sort.column)) return null;
  if (availableColumns.length > 0 && !availableColumns.includes(sort.column)) return null;
  return { column: sort.column, ascending: !!sort.ascending };
}

export interface ReportPageParams {
  view: string;
  page: number;
  pageSize: number;
  search?: string;
  textColumns?: string[];
  sort?: ReportSort | null;
  allColumns?: string[];
}

/** Busca uma página do relatório com contagem exata do total filtrado. */
export async function fetchReportPage({
  view,
  page,
  pageSize,
  search = "",
  textColumns = [],
  sort = null,
  allColumns = [],
}: ReportPageParams): Promise<ReportPage> {
  if (!view) return { rows: [], total: 0 };
  const safePage = Math.max(1, Math.floor(page) || 1);
  const safeSize = Math.min(Math.max(1, Math.floor(pageSize) || 25), 200);
  const from = (safePage - 1) * safeSize;

  let query = dynamicFrom(view).select("*", { count: "exact" });
  const orFilter = buildSearchOr(textColumns, search);
  if (orFilter) query = query.or(orFilter);
  const safeSort = resolveSort(sort, allColumns);
  if (safeSort) query = query.order(safeSort.column, { ascending: safeSort.ascending, nullsFirst: false });

  const res = await query.range(from, from + safeSize - 1);
  if (res.error) throw new Error(res.error.message);
  return { rows: asArray<Record<string, unknown>>(res.data), total: asNumber(res.count) };
}

/** Busca uma linha de amostra para inferir colunas e tipos. */
export async function fetchReportSample(view: string): Promise<Record<string, unknown> | undefined> {
  if (!view) return undefined;
  const res = await dynamicFrom(view).select("*").limit(1);
  if (res.error) throw new Error(res.error.message);
  return asArray<Record<string, unknown>>(res.data)[0];
}

/** Busca o conjunto filtrado completo para exportação, com teto defensivo. */
export async function fetchReportExport({
  view,
  search = "",
  textColumns = [],
  sort = null,
  allColumns = [],
  maxRows = REPORT_EXPORT_MAX_ROWS,
}: Omit<ReportPageParams, "page" | "pageSize"> & { maxRows?: number }): Promise<
  Record<string, unknown>[]
> {
  if (!view) return [];
  let query = dynamicFrom(view).select("*");
  const orFilter = buildSearchOr(textColumns, search);
  if (orFilter) query = query.or(orFilter);
  const safeSort = resolveSort(sort, allColumns);
  if (safeSort) query = query.order(safeSort.column, { ascending: safeSort.ascending, nullsFirst: false });
  const res = await query.range(0, maxRows - 1);
  if (res.error) throw new Error(res.error.message);
  return asArray<Record<string, unknown>>(res.data);
}
