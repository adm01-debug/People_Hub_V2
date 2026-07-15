import { useMemo } from "react";
import { parseLocalDate } from "@/lib/dates";
import { useTrainingsList, type TrainingWithEnrollment } from "@/hooks/useTrainings";
import { classifyDue, type AlertBucket } from "./types";

export function useVisaoGeralData() {
  const { trainings, allEnrollments, loading, stats } = useTrainingsList();

  const myItems = useMemo(
    () =>
      trainings
        .filter((t) => t.enrollment && t.enrollment.status !== "completed")
        .map((t) => ({ training: t, bucket: classifyDue(t.due_date) })),
    [trainings],
  );

  const myAlerts = useMemo(() => myItems.filter((i) => i.bucket !== null), [myItems]);
  const myInProgress = myItems.length;

  const activeEnrollmentsByCourse = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of allEnrollments) {
      if (e.status === "completed") continue;
      map.set(e.training_id, (map.get(e.training_id) ?? 0) + 1);
    }
    return trainings
      .map((t) => ({ training: t, active: map.get(t.id) ?? 0 }))
      .filter((x) => x.active > 0)
      .sort((a, b) => b.active - a.active);
  }, [allEnrollments, trainings]);

  const totalActiveEnrollments = useMemo(
    () => allEnrollments.filter((e) => e.status !== "completed").length,
    [allEnrollments],
  );

  const orgAlerts = useMemo(() => {
    const buckets: Record<AlertBucket, TrainingWithEnrollment[]> = {
      overdue: [],
      today: [],
      soon: [],
    };
    for (const t of trainings) {
      const b = classifyDue(t.due_date);
      if (b) buckets[b].push(t);
    }
    const byDateAsc = (a: TrainingWithEnrollment, b: TrainingWithEnrollment) =>
      (parseLocalDate(a.due_date)?.getTime() ?? 0) - (parseLocalDate(b.due_date)?.getTime() ?? 0);
    buckets.overdue.sort(byDateAsc);
    buckets.today.sort(byDateAsc);
    buckets.soon.sort(byDateAsc);
    return buckets;
  }, [trainings]);

  const totalOrgAlerts =
    orgAlerts.overdue.length + orgAlerts.today.length + orgAlerts.soon.length;

  const lowEngagement = useMemo(
    () => trainings.filter((t) => (t.enrolled_count ?? 0) === 0).slice(0, 5),
    [trainings],
  );

  return {
    loading,
    stats,
    myItems,
    myAlerts,
    myInProgress,
    orgAlerts,
    totalOrgAlerts,
    totalActiveEnrollments,
    activeEnrollmentsByCourse,
    lowEngagement,
  };
}
