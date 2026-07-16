import { GraduationCap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { TrainingCard } from "@/components/trainings";
import { cn } from "@/lib/utils";
import type { TrainingWithEnrollment, Training } from "@/hooks/useTrainings";

export interface TrainingsListActions {
  isAdmin: boolean;
  onEnroll: (id: string) => void;
  onBulkEnroll: (t: TrainingWithEnrollment) => void;
  onContinue: (t: TrainingWithEnrollment) => void;
  onCertificate: (t: TrainingWithEnrollment) => void;
  onEdit: (t: Training) => void;
  onDelete: (t: Training) => void;
}

interface Props extends TrainingsListActions {
  list: TrainingWithEnrollment[];
  emptyMsg: string;
  emptyIcon?: LucideIcon;
}

export function TrainingsList({
  list,
  emptyMsg,
  emptyIcon = GraduationCap,
  isAdmin,
  onEnroll,
  onBulkEnroll,
  onContinue,
  onCertificate,
  onEdit,
  onDelete,
}: Props) {
  if (list.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title="Nada por aqui"
        description={emptyMsg}
        illustration={emptyIcon === GraduationCap ? "book" : "sparkles"}
        className="py-16"
      />
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {list.map((t, idx) => (
        <div
          key={t.id}
          id={`hl-${t.id}`}
          className={cn("flex", idx < 6 && `stagger-item stagger-${(idx % 6) + 1}`)}
        >
          <TrainingCard
            training={t}
            isAdmin={isAdmin}
            onEnroll={() => onEnroll(t.id)}
            onBulkEnroll={() => onBulkEnroll(t)}
            onContinue={() => onContinue(t)}
            onCertificate={() => onCertificate(t)}
            onEdit={() => onEdit(t)}
            onDelete={() => onDelete(t)}
            className="w-full flex flex-col"
          />
        </div>
      ))}
    </div>
  );
}
