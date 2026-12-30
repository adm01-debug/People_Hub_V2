import { lazy, Suspense } from "react";
import {
  BulkEnrollDialog,
  EnrollmentProgressDialog,
  TrainingForm,
} from "@/components/trainings";
import type { Training, TrainingWithEnrollment, useTrainingMutations } from "@/hooks/useTrainings";

// O certificado carrega jsPDF apenas quando ha um treinamento selecionado.
const CertificateDialog = lazy(() =>
  import("@/components/trainings/CertificateDialog").then((m) => ({
    default: m.CertificateDialog,
  })),
);

type Mutations = ReturnType<typeof useTrainingMutations>;

interface Props {
  progressTraining: TrainingWithEnrollment | null;
  setProgressTraining: (t: TrainingWithEnrollment | null) => void;
  bulkEnrollTraining: TrainingWithEnrollment | null;
  setBulkEnrollTraining: (t: TrainingWithEnrollment | null) => void;
  certTraining: TrainingWithEnrollment | null;
  setCertTraining: (t: TrainingWithEnrollment | null) => void;
  editTraining: Training | null;
  setEditTraining: (t: Training | null) => void;
  learnerName: string;
  updateProgress: Mutations["updateProgress"];
  unenroll: Mutations["unenroll"];
  submitReview: Mutations["submitReview"];
  bulkEnroll: Mutations["bulkEnroll"];
  upsertTraining: Mutations["upsertTraining"];
}

export function TreinamentosDialogs({
  progressTraining,
  setProgressTraining,
  bulkEnrollTraining,
  setBulkEnrollTraining,
  certTraining,
  setCertTraining,
  editTraining,
  setEditTraining,
  learnerName,
  updateProgress,
  unenroll,
  submitReview,
  bulkEnroll,
  upsertTraining,
}: Props) {
  return (
    <>
      <EnrollmentProgressDialog
        training={progressTraining}
        open={!!progressTraining}
        onOpenChange={(o) => !o && setProgressTraining(null)}
        onSave={updateProgress}
        onUnenroll={unenroll}
        onReview={submitReview}
      />
      {certTraining && (
        <Suspense fallback={null}>
          <CertificateDialog
            training={certTraining}
            learnerName={learnerName}
            open
            onOpenChange={(o) => !o && setCertTraining(null)}
          />
        </Suspense>
      )}
      {editTraining && (
        <TrainingForm
          training={editTraining}
          open={!!editTraining}
          onOpenChange={(o) => !o && setEditTraining(null)}
          onSave={upsertTraining}
        />
      )}
      <BulkEnrollDialog
        open={!!bulkEnrollTraining}
        onOpenChange={(o) => !o && setBulkEnrollTraining(null)}
        trainingId={bulkEnrollTraining?.id ?? ""}
        trainingTitle={bulkEnrollTraining?.title ?? ""}
        onEnroll={(userIds) => bulkEnroll(bulkEnrollTraining!.id, userIds)}
      />
    </>
  );
}
