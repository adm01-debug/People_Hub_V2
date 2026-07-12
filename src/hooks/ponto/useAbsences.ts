import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AbsenceType = "ferias" | "atestado" | "licenca" | "folga" | "home_office" | "outro";
export type AbsenceStatus = "pendente" | "aprovada" | "rejeitada" | "cancelada";

export interface Absence {
  id: string;
  userId: string;
  type: AbsenceType;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: AbsenceStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  notes: string | null;
  createdAt: string;
}

export const ABSENCE_TYPE_LABEL: Record<AbsenceType, string> = {
  ferias: "Férias",
  atestado: "Atestado médico",
  licenca: "Licença",
  folga: "Folga",
  home_office: "Home office",
  outro: "Outro",
};

/**
 * Enumera datas (YYYY-MM-DD) entre `start` e `end`, inclusive.
 * Usado para expandir períodos de ausência em datas discretas.
 */
export function enumerateDates(startISO: string, endISO: string): string[] {
  const out: string[] = [];
  const start = new Date(startISO + "T00:00:00");
  const end = new Date(endISO + "T00:00:00");
  const cur = new Date(start);
  while (cur.getTime() <= end.getTime()) {
    out.push(
      `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`,
    );
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

/**
 * Carrega ausências do usuário (ou de todos, se admin/gestor conforme RLS).
 * Retorna também `approvedDates` — set de datas cobertas por ausências
 * aprovadas — para descontar meta do banco de horas.
 */
export function useAbsences(userId: string | null | undefined) {
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    if (!userId) {
      setAbsences([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    async function load() {
      setLoading(true);
      const { data } = await supabase
        .from("absences")
        .select("*")
        .eq("user_id", userId!)
        .order("start_date", { ascending: false });
      if (cancelled) return;
      setAbsences(
        (data ?? []).map((r) => ({
          id: r.id,
          userId: r.user_id,
          type: r.type as AbsenceType,
          startDate: r.start_date,
          endDate: r.end_date,
          reason: r.reason,
          status: r.status as AbsenceStatus,
          reviewedBy: r.reviewed_by,
          reviewedAt: r.reviewed_at,
          notes: r.notes,
          createdAt: r.created_at,
        })),
      );
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  const approvedDates = new Set<string>();
  for (const a of absences) {
    if (a.status !== "aprovada") continue;
    for (const d of enumerateDates(a.startDate, a.endDate)) approvedDates.add(d);
  }

  return { absences, approvedDates, loading, reload };
}

export async function requestAbsence(input: {
  userId: string;
  type: AbsenceType;
  startDate: string;
  endDate: string;
  reason: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!input.reason.trim()) return { ok: false, error: "Motivo é obrigatório" };
  if (input.endDate < input.startDate)
    return { ok: false, error: "Data final deve ser igual ou após a inicial" };
  const { error } = await supabase.from("absences").insert({
    user_id: input.userId,
    type: input.type,
    start_date: input.startDate,
    end_date: input.endDate,
    reason: input.reason.trim(),
    status: "pendente",
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function reviewAbsence(
  id: string,
  status: "aprovada" | "rejeitada",
  notes?: string,
): Promise<{ ok: boolean; error?: string }> {
  const { data: userData } = await supabase.auth.getUser();
  const { data: existing, error: fetchErr } = await supabase
    .from("absences")
    .select("user_id, type, start_date, end_date")
    .eq("id", id)
    .maybeSingle();
  if (fetchErr) return { ok: false, error: fetchErr.message };
  if (!existing) return { ok: false, error: "Ausência não encontrada" };

  const { error } = await supabase
    .from("absences")
    .update({
      status,
      reviewed_by: userData.user?.id ?? null,
      reviewed_at: new Date().toISOString(),
      notes: notes ?? null,
    })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };

  // Notifica o solicitante (best-effort — não bloqueia o fluxo se falhar)
  try {
    const label = ABSENCE_TYPE_LABEL[existing.type as AbsenceType] ?? "Ausência";
    const fmt = (d: string) => {
      const [y, m, dd] = d.split("-");
      return `${dd}/${m}/${y}`;
    };
    const periodo =
      existing.start_date === existing.end_date
        ? fmt(existing.start_date)
        : `${fmt(existing.start_date)} a ${fmt(existing.end_date)}`;
    const title =
      status === "aprovada"
        ? `Ausência aprovada: ${label}`
        : `Ausência rejeitada: ${label}`;
    const message =
      (status === "aprovada"
        ? `Sua solicitação de ${label.toLowerCase()} (${periodo}) foi aprovada.`
        : `Sua solicitação de ${label.toLowerCase()} (${periodo}) foi rejeitada.`) +
      (notes ? `\nObservação do gestor: ${notes}` : "");
    await supabase.rpc("notify_user", {
      _user_id: existing.user_id,
      _type: "system",
      _title: title,
      _message: message,
      _link: "/ponto?tab=adjustments",
    });
  } catch {
    // silencioso — a decisão já foi persistida
  }
  return { ok: true };
}

export async function cancelAbsence(id: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from("absences")
    .update({ status: "cancelada" })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
