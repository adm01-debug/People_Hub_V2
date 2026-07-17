import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface LeaveType {
  id: string;
  code: string;
  name: string;
  color: string;
  default_annual_days: number;
  requires_approval: boolean;
  requires_attachment: boolean;
  is_paid: boolean;
  is_active: boolean;
}

export interface LeaveApproval {
  id: string;
  absence_id: string;
  level: number;
  approver_id: string | null;
  approver_role: string;
  status: "pending" | "approved" | "rejected" | "skipped";
  decided_at: string | null;
  comment: string | null;
  created_at: string;
}

export function useLeaveTypes() {
  return useQuery({
    queryKey: ["leave_types_active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leave_types")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []) as LeaveType[];
    },
  });
}

export function usePendingApprovalsForMe() {
  return useQuery({
    queryKey: ["leave_approvals_pending_me"],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return [];
      const { data, error } = await supabase
        .from("leave_approvals")
        .select("*, absences(id,user_id,type,start_date,end_date,reason,leave_type_id,leave_types(name,color))")
        .eq("approver_id", user.user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useLeaveBalance(userId: string | undefined, leaveTypeId: string | undefined, year: number) {
  return useQuery({
    queryKey: ["leave_balance", userId, leaveTypeId, year],
    enabled: !!userId && !!leaveTypeId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("leave_balance_remaining", {
        _user_id: userId!,
        _leave_type_id: leaveTypeId!,
        _year: year,
      });
      if (error) throw error;
      return Number(data ?? 0);
    },
  });
}

export function useSubmitLeaveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      leave_type_id: string;
      start_date: string;
      end_date: string;
      reason?: string;
      half_day_start?: boolean;
      half_day_end?: boolean;
    }) => {
      const { data, error } = await supabase.rpc("submit_leave_request", {
        _leave_type_id: input.leave_type_id,
        _start_date: input.start_date,
        _end_date: input.end_date,
        _reason: input.reason ?? undefined,
        _half_day_start: input.half_day_start ?? false,
        _half_day_end: input.half_day_end ?? false,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      toast.success("Solicitação enviada");
      qc.invalidateQueries({ queryKey: ["leave_approvals_pending_me"] });
      qc.invalidateQueries({ queryKey: ["leave_balance"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDecideApproval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { approval_id: string; decision: "approved" | "rejected"; comment?: string }) => {
      const { error } = await supabase.rpc("decide_leave_approval", {
        _approval_id: input.approval_id,
        _decision: input.decision,
        _comment: input.comment ?? undefined,
      });
      if (error) throw error;
    },
    onSuccess: (_, v) => {
      toast.success(v.decision === "approved" ? "Aprovado" : "Rejeitado");
      qc.invalidateQueries({ queryKey: ["leave_approvals_pending_me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useCancelLeaveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (absence_id: string) => {
      const { error } = await supabase.rpc("cancel_leave_request", { _absence_id: absence_id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Cancelado");
      qc.invalidateQueries({ queryKey: ["leave_approvals_pending_me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
