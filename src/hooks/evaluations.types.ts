/** Tipo de ciclo: 90º (auto+gestor), 180º (+pares), 360º (+liderados). */
export type CycleKind = "90" | "180" | "360";

export type Cycle = {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: "draft" | "active" | "closed";
  cycle_kind: CycleKind;
  scale_min: number;
  scale_max: number;
  weight_self: number;
  weight_manager: number;
  weight_peer: number;
  weight_subordinate: number;
  anonymous_peer: boolean;
  anonymous_subordinate: boolean;
  max_peers: number;
  submission_deadline: string | null;
};

/** Campos editáveis de um ciclo (payload de criação/edição). */
export type CycleInput = Omit<Cycle, "id">;

export type Competency = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  is_active?: boolean;
  position?: number;
};

/** Vínculo competência ⇄ ciclo, com peso relativo. */
export type CycleCompetency = {
  id: string;
  cycle_id: string;
  competency_id: string;
  weight: number;
  position: number;
};

/** Linha de progresso agregada por tipo de avaliador. */
export type CycleProgressRow = {
  type: EvaluationRow["type"];
  total: number;
  submitted: number;
  inProgress: number;
  pending: number;
  completionPct: number;
};

/** Nota consolidada ponderada por avaliado. */
export type WeightedScoreRow = {
  evalueeId: string;
  evalueeName: string;
  department: string | null;
  scoreSelf: number | null;
  scoreManager: number | null;
  scorePeer: number | null;
  scoreSubordinate: number | null;
  finalScore: number | null;
  submittedCount: number;
};

/** Rótulos PT-BR por tipo de avaliador. */
export const EVALUATOR_TYPE_LABEL: Record<EvaluationRow["type"], string> = {
  self: "Autoavaliação",
  manager: "Gestor",
  peer: "Pares",
  subordinate: "Liderados",
};

/** Rótulos PT-BR por tipo de ciclo. */
export const CYCLE_KIND_LABEL: Record<CycleKind, string> = {
  "90": "90º — auto + gestor",
  "180": "180º — auto + gestor + pares",
  "360": "360º — auto + gestor + pares + liderados",
};

/** Defaults aplicados a um ciclo novo, espelhando os defaults do banco. */
export const DEFAULT_CYCLE_CONFIG = {
  cycle_kind: "360" as CycleKind,
  scale_min: 1,
  scale_max: 5,
  weight_self: 20,
  weight_manager: 40,
  weight_peer: 25,
  weight_subordinate: 15,
  anonymous_peer: true,
  anonymous_subordinate: true,
  max_peers: 5,
  submission_deadline: null as string | null,
};

export type EvaluationRow = {
  id: string;
  cycle_id: string;
  evaluator_id: string;
  evaluee_id: string;
  type: "self" | "peer" | "manager" | "subordinate";
  status: "pending" | "in_progress" | "submitted";
  overall_score: number | null;
  general_comment: string | null;
  submitted_at: string | null;
  evaluator?: { id: string; full_name: string; avatar_url: string | null; job_title: string | null };
  evaluee?: { id: string; full_name: string; avatar_url: string | null; job_title: string | null };
  cycle?: Cycle;
  version: number;
};

export type Rating = {
  id?: string;
  evaluation_id: string;
  competency_id: string;
  rating: number;
  comment: string | null;
};
