export type ObjectiveScope = "individual" | "team" | "company";
export type ObjectiveStatus = "not_started" | "in_progress" | "at_risk" | "completed" | "cancelled";

export type KeyResult = {
  id: string;
  objective_id: string;
  title: string;
  metric: string | null;
  start_value: number;
  current_value: number;
  target_value: number;
  progress: number;
  version: number;
};

export type Objective = {
  id: string;
  title: string;
  description: string | null;
  owner_id: string;
  scope: ObjectiveScope;
  period: string;
  team: string | null;
  status: ObjectiveStatus;
  progress: number;
  version: number;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  owner?: { id: string; full_name: string; avatar_url: string | null };
  key_results: KeyResult[];
};

export type KRUpdate = {
  id: string;
  key_result_id: string;
  user_id: string;
  previous_value: number;
  new_value: number;
  comment: string | null;
  created_at: string;
};
