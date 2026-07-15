export type HistoryRow = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};

export type ProfileLite = { id: string; full_name: string; email: string };

export type ReadFilter = "all" | "read" | "unread";
