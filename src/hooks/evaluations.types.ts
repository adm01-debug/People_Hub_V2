export type Cycle = {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: "draft" | "active" | "closed";
};

export type Competency = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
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
