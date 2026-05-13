export type PDIAction = {
  id: string;
  plan_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
  version: number;
};

export type PDIPlan = {
  id: string;
  employee_id: string;
  title: string;
  focus_area: string | null;
  start_date: string;
  end_date: string;
  status: "draft" | "active" | "completed" | "cancelled";
  progress: number;
  created_at: string;
  updated_at: string;
  version: number;
  employee?: { id: string; full_name: string; avatar_url: string | null; job_title: string | null };
  actions?: PDIAction[];
};

