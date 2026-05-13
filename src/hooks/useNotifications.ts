import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAnnounce } from "@/hooks/useAnnounce";
import { createRealtimeChannel } from "@/lib/realtime";
import { logger } from "@/lib/logger";

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
}

const NOTIFICATION_TYPES = [
  "feedback",
  "evaluation",
  "one_on_one",
  "training",
  "objective",
  "pdi",
  "climate",
  "system",
] as const;

const notificationSchema = z.object({
  userId: z.string().uuid(),
  type: z.enum(NOTIFICATION_TYPES),
  title: z.string().trim().min(1).max(200),
  message: z.string().trim().max(2000).optional().nullable(),
  link: z.string().trim().max(500).optional().nullable(),
});

const COOLDOWN_MS = 5000;
const recentCalls = new Map<string, number>();

function isOnCooldown(key: string): boolean {
  const now = Date.now();
  if (recentCalls.size > 100) {
    for (const [k, t] of recentCalls) {
      if (now - t > COOLDOWN_MS) recentCalls.delete(k);
    }
  }
  const last = recentCalls.get(key);
  if (last !== undefined && now - last < COOLDOWN_MS) return true;
  recentCalls.set(key, now);
  return false;
}

export async function createNotification(input: {
  userId: string;
  type: (typeof NOTIFICATION_TYPES)[number];
  title: string;
  message?: string | null;
  link?: string | null;
  silent?: boolean;
}) {
  const parsed = notificationSchema.safeParse(input);
  if (!parsed.success) {
    console.warn("createNotification: invalid payload", parsed.error.flatten());
    return;
  }
  const key = `${parsed.data.userId}|${parsed.data.type}|${parsed.data.title}|${parsed.data.message ?? ""}`;
  if (isOnCooldown(key)) {
    if (!input.silent) {
      toast.info("Notificação já enviada recentemente", {
        description: "Aguarde alguns segundos antes de repetir a ação.",
        duration: 3000,
      });
    }
    return;
  }
  const { error } = await supabase.rpc("notify_user", {
    _user_id: parsed.data.userId,
    _type: parsed.data.type,
    _title: parsed.data.title,
    _message: parsed.data.message ?? undefined,
    _link: parsed.data.link ?? undefined,
  });
  if (error) console.warn("createNotification error:", error.message);
}

export function useNotifications(options?: { limit?: number }) {
  const limit = options?.limit ?? 30;
  const { user } = useAuth();
  const channelId = useId();
  const announce = useAnnounce();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) console.warn("useNotifications.load error:", error.message);
    setNotifications((data ?? []) as AppNotification[]);
    setLoading(false);
  }, [user, limit]);

  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  const announceRef = useRef(announce);
  useEffect(() => {
    announceRef.current = announce;
  }, [announce]);

  useEffect(() => {
    load();
  }, [load]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    const channelName = `notif-rt-${userId}-${channelId}`;
    const ch = createRealtimeChannel(
      channelName,
      [
        {
          table: "notifications",
          event: "INSERT",
          filter: `user_id=eq.${userId}`,
          onChange: (payload: { new?: Partial<AppNotification> }) => {
            const title = payload?.new?.title;
            const id = payload?.new?.id;
            // Logs em debug ajudam diagnosticar fluxo realtime → unreadCount → live region
            // sem poluir produção (default: warn). Veja src/lib/logger.ts.
            logger.debug("[useNotifications] realtime INSERT", { id, title });
            if (title) {
              setTimeout(() => {
                logger.debug("[useNotifications] announcing", { title });
                announceRef.current(`Nova notificação: ${title}`, "assertive");
              }, 150);
            }
            loadRef.current();
          },
        },
        {
          table: "notifications",
          event: "UPDATE",
          filter: `user_id=eq.${userId}`,
          onChange: () => loadRef.current(),
        },
        {
          table: "notifications",
          event: "DELETE",
          filter: `user_id=eq.${userId}`,
          onChange: () => loadRef.current(),
        },
      ],
      (status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn(`useNotifications realtime status: ${status}`);
        }
      },
    );
    return () => {
      supabase.removeChannel(ch);
    };
  }, [userId, channelId]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const markAsRead = async (id: string) => {
    // Optimistic update — contador e UI refletem imediatamente sem esperar o realtime.
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
    if (error) {
      console.warn("useNotifications.markAsRead error:", error.message);
      // Rollback em caso de falha de rede/permissão.
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)));
    }
  };

  const markAsUnread = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: false } : n)));
    const { error } = await supabase.from("notifications").update({ read: false }).eq("id", id);
    if (error) {
      console.warn("useNotifications.markAsUnread error:", error.message);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;
    const previous = notifications;
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);
    if (error) {
      console.warn("useNotifications.markAllAsRead error:", error.message);
      setNotifications(previous);
    }
  };

  return { notifications, unreadCount, loading, markAsRead, markAsUnread, markAllAsRead, reload: load };
}
