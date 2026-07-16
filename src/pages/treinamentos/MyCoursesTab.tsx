import { Award, Play } from "lucide-react";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";
import { TrainingsList, type TrainingsListActions } from "./TrainingsList";

interface Props extends TrainingsListActions {
  inProgress: TrainingWithEnrollment[];
  completed: TrainingWithEnrollment[];
}

export function MyCoursesTab({ inProgress, completed, ...actions }: Props) {
  return (
    <div className="space-y-6">
      {inProgress.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide flex items-center gap-2">
            <Play className="h-4 w-4" /> Em andamento
          </h3>
          <TrainingsList
            list={inProgress}
            emptyMsg="Você não tem cursos em andamento. Matricule-se no catálogo!"
            emptyIcon={Play}
            {...actions}
          />
        </div>
      )}
      {completed.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide flex items-center gap-2">
            <Award className="h-4 w-4" /> Concluídos
          </h3>
          <TrainingsList list={completed} emptyMsg="" {...actions} />
        </div>
      )}
    </div>
  );
}
