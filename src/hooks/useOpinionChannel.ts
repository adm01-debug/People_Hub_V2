import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import { createNotification } from "@/hooks/useNotifications";
import type { Database } from "@/integrations/supabase/types";

export type OpinionMessageStatus = Database["public"]["Enums"]["opinion_message_status"];

export interface OpinionReply {
  id: string;
  message_id: string;
  body: string;
  author_id: string | null;
  created_at: string;
}

export interface OpinionMessage {
  id: string;
  body: string;
  category: string | null;
  status: OpinionMessageStatus;
  converted_plan_id: string | null;
  created_at: string;
  updated_at: string;
  replies: OpinionReply[];
  /** Preenchido só quando quem lê é o próprio autor (policy da tabela de autoria). */
  is_mine: boolean;
}

export const opinionChannelKeys = {
  all: ["opinion-channel"] as const,
  list: () => [...opinionChannelKeys.all, "list"] as const,
};

export const OPINION_CATEGORIES = [
  "Ambiente de trabalho",
  "Liderança",
  "Processos",
  "Remuneração",
  "Carreira",
  "Saúde e bem-estar",
  "Outro",
] as const;

export const OPINION_STATUS_LABEL: Record<OpinionMessageStatus, string> = {
  new: "Nova",
  in_review: "Em análise",
  answered: "Respondida",
  archived: "Arquivada",
};

/** Normaliza a relação `opinion_channel_replies` — o PostgREST devolve array, mas um embed 1:1 pode vir objeto. */
function mapReplies(raw: unknown): OpinionReply[] {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list
    .map((r) => r as Record<string, unknown>)
    .map((r) => ({
      id: String(r.id),
      message_id: String(r.message_id),
      body: String(r.body ?? ""),
      author_id: (r.author_id as string | null) ?? null,
      created_at: String(r.created_at ?? ""),
    }))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function mapOpinionMessage(row: Record<string, unknown>): OpinionMessage {
  return {
    id: String(row.id),
    body: String(row.body ?? ""),
    category: (row.category as string | null) ?? null,
    status: (row.status as OpinionMessageStatus) ?? "new",
    converted_plan_id: (row.converted_plan_id as string | null) ?? null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    replies: mapReplies(row.opinion_channel_replies),
    is_mine: Array.isArray(row.opinion_channel_authors) && row.opinion_channel_authors.length > 0,
  };
}

/**
 * Lista as mensagens visíveis para quem está logado. A RLS decide o escopo:
 * RH (admin/manager) vê tudo; colaborador vê as próprias. O embed da tabela
 * de autoria é filtrado pela policy e só traz linha para o próprio autor —
 * por isso `is_mine` nunca revela quem escreveu as mensagens dos outros.
 */
export function useOpinionMessages(options: { status?: OpinionMessageStatus | "all"; search?: string } = {}) {
  const { status = "all", search = "" } = options;
  const { user } = useAuth();

  const query = useQuery({
    queryKey: [...opinionChannelKeys.list(), status, search.trim().toLowerCase(), user?.id ?? "anon"],
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async () => {
      let q = supabase
        .from("opinion_channel_messages")
        .select("*, opinion_channel_replies(*), opinion_channel_authors(message_id)")
        .order("created_at", { ascending: false })
        .limit(200);

      if (status !== "all") q = q.eq("status", status);
      const term = search.trim();
      if (term) q = q.ilike("body", `%${term}%`);

      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []).map((row) => mapOpinionMessage(row as Record<string, unknown>));
    },
  });

  return {
    messages: query.data ?? [],
    loading: query.isLoading,
    error: query.error ? (query.error as Error).message : null,
    refetch: query.refetch,
  };
}

export function useOpinionChannelMutations() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: opinionChannelKeys.all });
  };

  /** Envio anônimo: o RPC grava a autoria em tabela separada e nunca devolve o autor. */
  const submitMessage = useMutation({
    mutationFn: async ({ body, category }: { body: string; category?: string | null }) => {
      const { data, error } = await supabase.rpc("submit_opinion_message", {
        _body: body,
        _category: category && category !== "all" ? category : undefined,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Mensagem enviada", {
        description: "Seu nome não é mostrado em nenhum momento para o RH.",
      });
      announceSuccess("Mensagem enviada");
    },
    onError: (e: Error) => {
      toast.error("Não foi possível enviar", { description: e.message });
      announceError("Erro ao enviar mensagem");
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OpinionMessageStatus }) => {
      const { error } = await supabase
        .from("opinion_channel_messages")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
      return { id, status };
    },
    onSuccess: () => {
      invalidate();
      toast.success("Status atualizado");
      announceSuccess("Status atualizado");
    },
    onError: (e: Error) => {
      toast.error("Não foi possível atualizar", { description: e.message });
      announceError("Erro ao atualizar status");
    },
  });

  const deleteMessage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("opinion_channel_messages").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Mensagem removida");
      announceSuccess("Mensagem removida");
    },
    onError: (e: Error) => {
      toast.error("Não foi possível remover", { description: e.message });
      announceError("Erro ao remover mensagem");
    },
  });

  /** Resposta do RH na thread — a mensagem não muda de status automaticamente. */
  const reply = useMutation({
    mutationFn: async ({ messageId, body }: { messageId: string; body: string }) => {
      if (!user) throw new Error("Sessão expirada");
      const clean = body.trim();
      if (!clean) throw new Error("Resposta vazia");
      const { error } = await supabase
        .from("opinion_channel_replies")
        .insert({ message_id: messageId, body: clean, author_id: user.id });
      if (error) throw error;

      const { error: statusError } = await supabase
        .from("opinion_channel_messages")
        .update({ status: "answered" })
        .eq("id", messageId)
        .in("status", ["new", "in_review"]);
      if (statusError) throw statusError;

      await createNotification({
        userId: user.id,
        type: "feedback",
        title: "Você respondeu no canal de opiniões",
        message: "A resposta foi publicada na thread da mensagem.",
        link: "/clima",
        silent: true,
      });

      return messageId;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Resposta publicada");
      announceSuccess("Resposta publicada");
    },
    onError: (e: Error) => {
      toast.error("Não foi possível responder", { description: e.message });
      announceError("Erro ao publicar resposta");
    },
  });

  /** Converte a mensagem em plano de ação (Etapa E) sem expor a autoria. */
  const convertToPlan = useMutation({
    mutationFn: async ({
      messageId,
      title,
      departmentId,
    }: {
      messageId: string;
      title: string;
      departmentId?: string | null;
    }) => {
      const { data, error } = await supabase.rpc("convert_opinion_to_action_plan", {
        _message_id: messageId,
        _title: title,
        _department_id: departmentId ?? undefined,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      invalidate();
      queryClient.invalidateQueries({ queryKey: ["action-plans"] });
      toast.success("Plano de ação criado", { description: "A mensagem ficou marcada como convertida." });
      announceSuccess("Plano de ação criado");
    },
    onError: (e: Error) => {
      toast.error("Não foi possível converter", { description: e.message });
      announceError("Erro ao converter em plano de ação");
    },
  });

  return { submitMessage, setStatus, deleteMessage, reply, convertToPlan };
}

/** Conveniência para o badge do menu: só o RH tem acesso e é ele quem conta. */
export function useOpinionMessagesCount() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: [...opinionChannelKeys.all, "count", "new", user?.id ?? "anon"],
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("opinion_channel_messages")
        .select("id", { count: "exact", head: true })
        .eq("status", "new");
      if (error) throw error;
      return count ?? 0;
    },
  });
  return data ?? 0;
}