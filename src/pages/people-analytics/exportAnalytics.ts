import { buildCsv, buildCsvSections, downloadCsv } from "@/lib/csv";
import type { PeopleAnalytics } from "@/hooks/usePeopleAnalytics";
import { toLocalDateString } from "@/lib/dates";

const pct = (v: number | null | undefined) => (v === null || v === undefined ? "" : Number(v).toFixed(1));

/**
 * Converte o payload consolidado de People Analytics em um CSV multi-seção
 * e dispara o download. Mantido fora do componente para ser testável.
 */
export function exportPeopleAnalyticsCsv(data: PeopleAnalytics, periodDays: number): void {
  const sections = [
    {
      title: "Resumo",
      content: buildCsv(
        [
          { m: "Gerado em", v: data.generated_at },
          { m: "Período (dias)", v: String(periodDays) },
          { m: "OKRs - total", v: String(data.okrs?.total ?? 0) },
          { m: "OKRs - progresso médio (%)", v: pct(data.okrs?.progresso_medio) },
          { m: "OKRs - concluídos", v: String(data.okrs?.concluidos ?? 0) },
          { m: "PDI - planos", v: String(data.pdi?.total_planos ?? 0) },
          { m: "PDI - progresso médio (%)", v: pct(data.pdi?.progresso_medio) },
          { m: "PDI - ações atrasadas", v: String(data.pdi?.acoes_atrasadas ?? 0) },
          { m: "Reconhecimentos no período", v: String(data.reconhecimentos?.total_periodo ?? 0) },
          { m: "Reconhecimentos - pontos", v: String(data.reconhecimentos?.pontos_periodo ?? 0) },
          {
            m: "Reconhecimentos - pessoas",
            v: String(data.reconhecimentos?.colaboradores_reconhecidos ?? 0),
          },
        ],
        [
          { header: "Métrica", value: (r) => r.m },
          { header: "Valor", value: (r) => r.v },
        ],
      ),
    },
    {
      title: "Headcount por departamento",
      content: buildCsv(data.headcount ?? [], [
        { header: "Departamento", value: (r) => r.departamento ?? "Sem departamento" },
        { header: "Colaboradores", value: (r) => r.total },
      ]),
    },
    {
      title: "Avaliações por ciclo",
      content: buildCsv(data.avaliacoes ?? [], [
        { header: "Ciclo", value: (r) => r.ciclo ?? "" },
        { header: "Total", value: (r) => r.total },
        { header: "Submetidas", value: (r) => r.submetidas },
        { header: "Conclusão (%)", value: (r) => pct(r.conclusao_pct) },
        { header: "Score médio", value: (r) => pct(r.score_medio) },
      ]),
    },
    {
      title: "Clima organizacional",
      content: buildCsv(data.clima ?? [], [
        { header: "Pesquisa", value: (r) => r.pesquisa ?? "" },
        { header: "Participação (%)", value: (r) => pct(r.participacao_pct) },
        { header: "Média", value: (r) => pct(r.media) },
      ]),
    },
    {
      title: "Treinamentos por área",
      content: buildCsv(data.treinamentos ?? [], [
        { header: "Departamento", value: (r) => r.departamento ?? "Sem departamento" },
        { header: "Matrículas", value: (r) => r.matriculas },
        { header: "Concluídos", value: (r) => r.concluidos },
        { header: "Taxa de conclusão (%)", value: (r) => pct(r.taxa_conclusao_pct) },
      ]),
    },
    {
      title: "Nine Box",
      content: buildCsv(data.nine_box ?? [], [
        { header: "Desempenho (box)", value: (r) => r.perf_box },
        { header: "Potencial (box)", value: (r) => r.pot_box },
        { header: "Pessoas", value: (r) => r.total },
      ]),
    },
  ];

  const stamp = toLocalDateString(new Date());
  downloadCsv(`people-analytics-${periodDays}d-${stamp}.csv`, buildCsvSections(sections));
}
