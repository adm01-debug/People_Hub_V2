import { Link } from "react-router-dom";
import { LayoutDashboard, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrainingForm } from "@/components/trainings";
import type { useTrainingMutations } from "@/hooks/useTrainings";

interface Props {
  isAdmin: boolean;
  createOpen: boolean;
  setCreateOpen: (v: boolean) => void;
  upsertTraining: ReturnType<typeof useTrainingMutations>["upsertTraining"];
}

export function TreinamentosHeader({ isAdmin, createOpen, setCreateOpen, upsertTraining }: Props) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Treinamentos</h1>
        <p className="text-muted-foreground">
          Agenda e trilhas internas — cursos técnicos na plataforma{" "}
          <a
            href="https://multiplique-se.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline font-bold"
          >
            Multiplique-se
          </a>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link to="/treinamentos/visao-geral">
            <LayoutDashboard className="h-4 w-4 mr-2" />
            Visão Geral
          </Link>
        </Button>
        {isAdmin && (
          <>
            <Button className="gradient-primary shadow-glow" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Curso
            </Button>
            <TrainingForm open={createOpen} onOpenChange={setCreateOpen} onSave={upsertTraining} />
          </>
        )}
      </div>
    </div>
  );
}
