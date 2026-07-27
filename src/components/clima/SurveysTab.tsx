import { useState } from "react";
import { BarChart3, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SurveyCard } from "./SurveyCard";
import type { Survey, SurveyStatus } from "@/hooks/useClimate";

interface SurveysTabProps {
  loading: boolean;
  isAdmin: boolean;
  surveys: Survey[];
  totalProfiles: number;
  hasAnswered: (id: string) => boolean;
  onRespond: (s: Survey) => void;
  onEditQuestions: (s: Survey) => void;
  onEditSurvey?: (s: Survey) => void;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  /** Admin: gera manualmente a próxima ocorrência de uma série de pulso. */
  onGenerateNext?: (id: string) => Promise<unknown>;
}

export function SurveysTab({
  loading,
  isAdmin,
  surveys,
  totalProfiles,
  hasAnswered,
  onRespond,
  onEditQuestions,
  onEditSurvey,
  onActivate,
  onClose,
  onGenerateNext,
}: SurveysTabProps) {
  const [statusFilter, setStatusFilter] = useState<SurveyStatus | "all">("all");
  const filtered = statusFilter === "all" ? surveys : surveys.filter((s) => s.status === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {(["all", "draft", "active", "closed"] as const).map((s) => (
          <Button
            key={s}
            variant={statusFilter === s ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter(s)}
          >
            {s === "all" ? "Todas" : s === "draft" ? "Rascunhos" : s === "active" ? "Ativas" : "Encerradas"}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Nenhuma pesquisa encontrada"
          description={
            isAdmin
              ? "Crie a primeira pesquisa de clima para começar a medir o engajamento."
              : "Aguarde o RH lançar a próxima pesquisa."
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <SurveyCard
              key={s.id}
              survey={s}
              isAdmin={isAdmin}
              totalProfiles={totalProfiles || s.respondent_count}
              alreadyAnswered={hasAnswered(s.id)}
              onRespond={() => onRespond(s)}
              onEditQuestions={() => onEditQuestions(s)}
              onEditSurvey={onEditSurvey ? () => onEditSurvey(s) : undefined}
              onActivate={() => onActivate(s.id)}
              onClose={() => onClose(s.id)}
              onGenerateNext={onGenerateNext ? () => onGenerateNext(s.id) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
