export type MeetingStatus = "scheduled" | "completed" | "cancelled";

export interface ProfileLite {
  id: string;
  full_name: string;
  email?: string;
  job_title: string | null;
  avatar_url: string | null;
}

export interface OneOnOneTopic {
  id: string;
  meeting_id: string;
  title: string;
  discussed: boolean;
  created_by: string;
  created_at: string;
}

export interface OneOnOneAction {
  id: string;
  meeting_id: string;
  title: string;
  completed: boolean;
  due_date: string | null;
  assignee_id: string | null;
  created_at: string;
}

export interface OneOnOne {
  id: string;
  manager_id: string;
  report_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: MeetingStatus;
  notes: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
  manager?: ProfileLite;
  report?: ProfileLite;
  topics: OneOnOneTopic[];
  actions: OneOnOneAction[];
}
