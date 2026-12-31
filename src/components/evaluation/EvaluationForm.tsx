import { useState, useEffect, useMemo } from "react";
import { AlertCircle, ChevronLeft, RefreshCw, Save, Send, Star, MessageSquare, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useEvaluationDetail } from "@/hooks/useEvaluationDetail";
import { useUnsavedChangesWarning } from "@/hooks/useUnsavedChangesWarning";
import { useDebounce } from "@/hooks/useDebounce";

const ratingLabels = [
  { value: 1, label: "Insuficiente", color: "text-destructive" },
  { value: 2, label: "Em Desenvolvimento", color: "text-warning" },
  { value: 3, label: "Atende", color: "text-info" },
  { value: 4, label: "Supera", color: "text-success" },
  { value: 5, label: "Excepcional", color: "text-primary" },
];

interface EvaluationFormProps {
  evaluationId: string;
  onClose: () => void;
}

export function EvaluationForm({ evaluationId, onClose }: EvaluationFormProps) {
  const { evaluation, ratings: existing, competencies, loading, error, saving, save, refetch } =
    useEvaluationDetail(evaluationId);
  const [ratings, setRatings] = useState<Record<string, { rating: number; comment: string }>>({});
  const [generalComment, setGeneralComment] = useState("");
  const [lastSavedState, setLastSavedState] = useState<{ ratings: Record<string, { rating: number; comment: string }>; comment: string } | null>(null);

  const debouncedRatings = useDebounce(ratings, 2000);
  const debouncedComment = useDebounce(generalComment, 2000);

  useEffect(() => {
    if (loading) return;
    setGeneralComment(evaluation?.general_comment || "");
    const map: Record<string, { rating: number; comment: string }> = {};
    existing.forEach((r) => {
      map[r.competency_id] = { rating: r.rating, comment: r.comment || "" };
    });
    setRatings(map);
    setLastSavedState({ ratings: map, comment: evaluation?.general_comment || "" });
  }, [loading, evaluation, existing]);

  const isDirty = useMemo(() => {
    if (loading) return false;
    if (generalComment !== (evaluation?.general_comment || "")) return true;
    
    // Check if ratings changed
    const currentCompIds = Object.keys(ratings);
    const initialMap: Record<string, { rating: number; comment: string }> = {};
    existing.forEach((r) => {
      initialMap[r.competency_id] = { rating: r.rating, comment: r.comment || "" };
    });

    for (const compId of currentCompIds) {
      const curr = ratings[compId];
      const init = initialMap[compId];
      if (!init) {
        if (curr.rating > 0 || curr.comment !== "") return true;
      } else {
        if (curr.rating !== init.rating || curr.comment !== init.comment) return true;
      }
    }
    return false;
  }, [ratings, generalComment, existing, evaluation, loading]);

  useUnsavedChangesWarning(isDirty);

  const handleCloseAttempt = () => {
    if (isDirty) {
      if (confirm("Você possui alterações não salvas. Deseja realmente sair?")) {
        onClose();
      }
    } else {
      onClose();
    }
  };

  const setRating = (compId: string, value: number) =>
    setRatings((prev) => ({ ...prev, [compId]: { rating: value, comment: prev[compId]?.comment || "" } }));

  const setComment = (compId: string, value: string) =>
    setRatings((prev) => ({ ...prev, [compId]: { rating: prev[compId]?.rating || 0, comment: value } }));

  const allRated = competencies.length > 0 && competencies.every((c) => ratings[c.id]?.rating > 0);
  const completedCount = competencies.filter((c) => ratings[c.id]?.rating > 0).length;
  const overall =
    completedCount > 0
      ? competencies.reduce((sum, c) => sum + (ratings[c.id]?.rating || 0), 0) / completedCount
      : 0;

  const handleSave = async (submit: boolean) => {
    const payload = competencies
      .filter((c) => ratings[c.id]?.rating > 0)
      .map((c) => ({
        competency_id: c.id,
        rating: ratings[c.id].rating,
        comment: ratings[c.id].comment || null,
      }));
    const ok = await save(payload, generalComment, submit);
    if (ok && submit) onClose();
    if (ok && !submit) {
      setLastSavedState({ ratings: { ...ratings }, comment: generalComment });
    }
  };

  // Auto-save logic
  useEffect(() => {
    if (!lastSavedState || loading || saving) return;

    const hasChanges =
      JSON.stringify(debouncedRatings) !== JSON.stringify(lastSavedState.ratings) ||
      debouncedComment !== lastSavedState.comment;

    if (hasChanges) {
      handleSave(false);
    }
  }, [debouncedRatings, debouncedComment]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive" role="alert" aria-live="polite">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Não foi possível carregar a avaliação</AlertTitle>
        <AlertDescription className="space-y-3">
          <p>{error}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={loading} className="gap-2">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Tentar de novo
            </Button>
            <Button variant="ghost" size="sm" onClick={handleCloseAttempt}>Voltar</Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  if (!evaluation) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <p className="text-muted-foreground">Avaliação não encontrada.</p>
          <Button onClick={handleCloseAttempt} className="mt-4">Voltar</Button>
        </CardContent>
      </Card>
    );
  }

  const evaluee = evaluation.evaluee;
  const initials = evaluee?.full_name?.split(" ").map((n) => n[0]).slice(0, 2).join("") || "?";

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={handleCloseAttempt} aria-label="Voltar para a lista de avaliações">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
          <Avatar className="h-12 w-12">
            <AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="font-semibold text-lg">{evaluee?.full_name}</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">{evaluee?.job_title || "—"}</span>
              <Badge variant="outline" className="capitalize">{evaluation.type}</Badge>
              <Badge variant="secondary">{evaluation.cycle?.name}</Badge>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden sm:block w-32 space-y-1.5">
            <div className="flex justify-between text-overline uppercase tracking-wider text-muted-foreground font-semibold">
              <span>Progresso</span>
              <span>{Math.round((completedCount / competencies.length) * 100)}%</span>
            </div>
            <Progress value={(completedCount / competencies.length) * 100} className="h-1.5" />
          </div>
          <div className="text-right">
            <p className="text-overline uppercase tracking-wider text-muted-foreground font-semibold">Score Médio</p>
            <p className="font-bold text-lg text-primary">{overall.toFixed(1)}<span className="text-sm text-muted-foreground font-normal">/5</span></p>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {competencies.map((comp) => {
          const current = ratings[comp.id];
          return (
            <Card key={comp.id} className="shadow-card">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">{comp.name}</CardTitle>
                    {comp.description && (
                      <CardDescription className="mt-1">{comp.description}</CardDescription>
                    )}
                  </div>
                  {comp.category && <Badge variant="outline">{comp.category}</Badge>}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {ratingLabels.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setRating(comp.id, r.value)}
                      className={cn(
                        "flex flex-col items-center gap-1 px-4 py-3 rounded-lg border-2 transition-all min-w-[110px]",
                        current?.rating === r.value
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-primary/40 hover:bg-muted/50"
                      )}
                    >
                      <div className="flex">
                        {Array.from({ length: r.value }).map((_, i) => (
                          <Star key={i} className={cn("h-3 w-3", current?.rating === r.value ? "fill-warning text-warning" : "text-muted-foreground")} />
                        ))}
                      </div>
                      <span className={cn("text-xs font-medium", current?.rating === r.value && r.color)}>
                        {r.label}
                      </span>
                    </button>
                  ))}
                </div>
                <Textarea
                  placeholder={`Comentário sobre ${comp.name} (opcional)`}
                  value={current?.comment || ""}
                  onChange={(e) => setComment(comp.id, e.target.value)}
                  className="resize-none"
                  rows={2}
                />
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4" />
            Comentários gerais
          </CardTitle>
          <CardDescription>Pontos fortes, oportunidades, sugestões de desenvolvimento</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Escreva seus comentários gerais..."
            value={generalComment}
            onChange={(e) => setGeneralComment(e.target.value)}
            rows={5}
            className="resize-none"
          />
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3 sticky bottom-0 bg-background/95 backdrop-blur p-4 -mx-4 border-t z-10">
        <div className="flex flex-col">
          <p className="text-sm font-medium">
            {allRated ? "Pronto para enviar" : `${completedCount} de ${competencies.length} competências`}
          </p>
          <p className="text-overline text-muted-foreground uppercase tracking-widest flex items-center gap-1.5 mt-0.5">
            {saving ? (
              <>
                <Loader2 className="h-2.5 w-2.5 animate-spin" />
                Salvando rascunho...
              </>
            ) : (
              "Rascunho salvo automaticamente"
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleSave(false)} disabled={saving} className="hidden sm:flex">
            <Save className="h-4 w-4 mr-2" />
            Salvar agora
          </Button>
          <Button onClick={() => handleSave(true)} disabled={!allRated || saving} className="gradient-primary shadow-glow">
            <Send className="h-4 w-4 mr-2" />
            Enviar avaliação
          </Button>
        </div>
      </div>
    </div>
  );
}
