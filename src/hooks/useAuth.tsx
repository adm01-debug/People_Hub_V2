import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";

export type AppRole = "admin" | "gestor" | "colaborador";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  department: string | null;
  job_title: string | null;
  avatar_url: string | null;
  manager_id: string | null;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  roles: AppRole[];
  loading: boolean;
  /** Falha ao ler perfil ou papeis: nao confundir com "sem permissao". */
  loadError: boolean;
  /** true depois de tentar carregar os papeis (sucesso ou erro) para o usuario atual. */
  rolesLoaded: boolean;
  signOut: () => Promise<void>;
  hasRole: (role: AppRole) => boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [rolesLoaded, setRolesLoaded] = useState(false);

  const loadProfileAndRoles = useCallback(async (userId: string) => {
    const [profRes, emailRes, rolesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, department, job_title, avatar_url, manager_id")
        .eq("id", userId)
        .maybeSingle(),
      supabase.rpc("get_my_email"),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);

    let failed = false;

    if (profRes.error) {
      logger.error("Falha ao carregar perfil do usuario", profRes.error);
      failed = true;
    } else {
      const prof = profRes.data;
      const emailData = emailRes.data;
      setProfile(
        prof
          ? ({ ...(prof as Omit<Profile, "email">), email: (emailData as string) ?? "" } as Profile)
          : null,
      );
    }

    if (emailRes.error) {
      logger.error("Falha ao carregar e-mail do usuario", emailRes.error);
      failed = true;
    }

    if (rolesRes.error) {
      logger.error("Falha ao carregar papeis do usuario", rolesRes.error);
      // Nao sobrescreve os papeis ja conhecidos: falha de leitura != ausencia de papel.
      failed = true;
    } else {
      setRoles(((rolesRes.data ?? []) as { role: AppRole }[]).map((r) => r.role));
    }

    setLoadError(failed);
    setRolesLoaded(true);
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        setLoading(true);
        setRolesLoaded(false);
        setTimeout(() => loadProfileAndRoles(newSession.user.id).finally(() => setLoading(false)), 0);
      } else {
        setProfile(null);
        setRoles([]);
        setLoadError(false);
        setRolesLoaded(false);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session: existing } }) => {
      setSession(existing);
      setUser(existing?.user ?? null);
      if (existing?.user) {
        loadProfileAndRoles(existing.user.id).finally(() => setLoading(false));
      } else {
        setRolesLoaded(false);
        setLoading(false);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [loadProfileAndRoles]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const hasRole = useCallback((role: AppRole) => roles.includes(role), [roles]);

  const refreshProfile = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await loadProfileAndRoles(user.id);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, session, profile, roles, loading, loadError, rolesLoaded, signOut, hasRole, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
