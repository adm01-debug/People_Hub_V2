import {
  BulkEnrollDialog,
  CertificateDialog,
  EnrollmentProgressDialog,
  TrainingForm,
} from "@/components/trainings";
import type { Training, TrainingWithEnrollment, useTrainingMutations } from "@/hooks/useTrainings";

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
      <CertificateDialog
        training={certTraining}
        learnerName={learnerName}
        open={!!certTraining}
        onOpenChange={(o) => !o && setCertTraining(null)}
      />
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
