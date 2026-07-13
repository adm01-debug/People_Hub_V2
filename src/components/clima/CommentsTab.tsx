import { useEffect, useMemo, useState } from "react";
import { Search, MessageSquare, ShieldCheck, Loader2, Cloud, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
} from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { useClimateComments, type Survey } from "@/hooks/useClimate";
import { SentimentBadge } from "@/components/clima/SentimentBadge";
import { useSentimentAnalysis } from "@/hooks/useSentimentAnalysis";
import { KeywordCloud } from "@/components/clima/KeywordCloud";
import { useKeywordCloud } from "@/hooks/useKeywordCloud";

const PAGE_SIZE = 10;

interface CommentsTabProps {
  surveys: Survey[];
}

export function CommentsTab({ surveys }: CommentsTabProps) {
  const eligibleSurveys = useMemo(
    () => surveys.filter((s) => s.status === "active" || s.status === "closed"),
    [surveys]
  );

  const defaultSurveyId =
    eligibleSurveys.find((s) => s.status === "active")?.id ?? eligibleSurveys[0]?.id ?? "";

  const [surveyId, setSurveyId] = useState<string>(defaultSurveyId);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);

  const handleExportCSV = async () => {
    if (!surveyId) return;
    setExporting(true);
    try {
      const { data, error } = await supabase.rpc("get_survey_text_responses", {
        _survey_id: surveyId,
        _search: debouncedSearch || undefined,
        _limit: 10000, // Fetch all
        _offset: 0,
      });

      if (error) throw error;

      const rows = (data ?? []) as { comment: string | null; question_text: string | null; created_at: string }[];
      if (!rows || rows.length === 0) {
        toast.info("Nenhum comentário para exportar.");
        return;
      }

      const surveyName = eligibleSurveys.find((s) => s.id === surveyId)?.name || "pesquisa";
      const headers = ["Pergunta", "Comentário", "Data"];
      const csvContent = [
        headers.join(","),
        ...rows.map((r) => {
          const comment = (r.comment || "").replace(/"/g, '""');
          const question = (r.question_text || "").replace(/"/g, '""');
          const date = new Date(r.created_at).toLocaleDateString("pt-BR");
          return `"${question}","${comment}","${date}"`;
        }),
      ].join("\n");

      const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `comentarios_${surveyName.toLowerCase().replace(/\s+/g, "_")}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Exportação concluída!");
    } catch (error: any) {
      console.error("Export error:", error);
      toast.error("Erro ao exportar: " + error.message);
    } finally {
      setExporting(false);
    }
  };

  // Keep selected survey valid as list changes
  useEffect(() => {
    if (!surveyId && defaultSurveyId) setSurveyId(defaultSurveyId);
  }, [defaultSurveyId, surveyId]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // Reset page when survey changes
  useEffect(() => {
    setPage(0);
  }, [surveyId]);

  const { comments, total, loading } = useClimateComments({
    surveyId,
    search: debouncedSearch,
    page,
    pageSize: PAGE_SIZE,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const sentimentInputs = useMemo(
    () => comments.map((c, idx) => ({ id: `${c.created_at}-${idx}`, text: c.comment })),
    [comments],
  );
  const sentiments = useSentimentAnalysis(sentimentInputs);

  const { terms: keywords, loading: keywordsLoading } = useKeywordCloud(surveyId, 20);

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          Comentários
        </CardTitle>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
          <CardDescription>Texto livre agregado das respostas — sem identificação</CardDescription>
          {surveyId && total > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              disabled={exporting}
              className="h-8 gap-2"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Exportar CSV
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2 rounded-md border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Comentários exibidos sem identificação para preservar o anonimato dos respondentes.
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(200px,260px)_1fr]">
          <NativeSelect
            aria-label="Selecionar pesquisa"
            value={surveyId}
            onValueChange={setSurveyId}
            placeholder="Selecione uma pesquisa"
            disabled={eligibleSurveys.length === 0}
            options={
              eligibleSurveys.length === 0
                ? [{ value: "__none", label: "Nenhuma pesquisa disponível", disabled: true }]
                : eligibleSurveys.map((s) => ({
                    value: s.id,
                    label: `${s.name} ${s.status === "active" ? "• Ativa" : "• Encerrada"}`,
                  }))
            }
          />

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por palavra-chave..."
              className="pl-9"
              disabled={!surveyId}
            />
          </div>
        </div>

        {surveyId && (keywordsLoading || keywords.length > 0) && (
          <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <Cloud className="h-3.5 w-3.5 text-primary" />
              Top {keywords.length || 20} palavras-chave
            </div>
            <KeywordCloud terms={keywords} loading={keywordsLoading} />
          </div>
        )}

        {!surveyId ? (
          <EmptyState
            icon={MessageSquare}
            title="Selecione uma pesquisa"
            description="Escolha uma pesquisa ativa ou encerrada para ver os comentários."
          />
        ) : loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : comments.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title={debouncedSearch ? "Nenhum comentário encontrado" : "Sem comentários ainda"}
            description={
              debouncedSearch
                ? "Tente outra palavra-chave ou limpe a busca."
                : "Esta pesquisa ainda não possui respostas de texto livre."
            }
          />
        ) : (
          <>
            <div className="space-y-3">
              {comments.map((c, idx) => (
                <div
                  key={`${c.created_at}-${idx}`}
                  className="rounded-lg border border-border/60 bg-card p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      {c.question_text}
                    </p>
                    <SentimentBadge sentiment={sentiments[`${c.created_at}-${idx}`]} />
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{c.comment}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(c.created_at).toLocaleDateString("pt-BR", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-muted-foreground">
                {total} {total === 1 ? "comentário" : "comentários"} • página {page + 1} de {totalPages}
              </p>
              <Pagination className="mx-0 w-auto justify-end">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page > 0) setPage(page - 1);
                      }}
                      className={page === 0 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page < totalPages - 1) setPage(page + 1);
                      }}
                      className={page >= totalPages - 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
