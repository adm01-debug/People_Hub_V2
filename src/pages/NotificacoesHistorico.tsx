import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  Search,
  Mail,
  MailOpen,
  GraduationCap,
  Filter,
  Download,
} from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useTrainingsList } from "@/hooks/useTrainings";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

type HistoryRow = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};

type ProfileLite = { id: string; full_name: string; email: string };

const TRAINING_ID_RE = /[?&]id=([0-9a-f-]{36})/i;

function extractTrainingId(link: string | null): string | null {
  if (!link) return null;
  const m = link.match(TRAINING_ID_RE);
  return m?.[1] ?? null;
}

function csvEscape(value: string): string {
  if (/[",\n;]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export default function NotificacoesHistorico() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const isManager = hasRole("gestor");
  const canAccess = isAdmin || isManager;

  const { trainings } = useTrainingsList();

  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [profiles, setProfiles] = useState<Map<string, ProfileLite>>(new Map());
  const [loading, setLoading] = useState(true);

  // Filtros
  const [query, setQuery] = useState("");
  const [trainingFilter, setTrainingFilter] = useState<string>("all");
  const [studentFilter, setStudentFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [readFilter, setReadFilter] = useState<"all" | "read" | "unread">("all");

  useEffect(() => {
    if (!user || !canAccess) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("notifications")
        .select("id, user_id, type, title, message, link, read, created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (cancelled) return;
      if (error) {
        toast.error("Erro ao carregar histórico", { description: error.message });
        setLoading(false);
        return;
      }
      const list = (data ?? []) as HistoryRow[];
      setRows(list);
      const ids = Array.from(new Set(list.map((r) => r.user_id)));
      if (ids.length > 0) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", ids);
        if (cancelled) return;
        const map = new Map<string, ProfileLite>();
        (profs ?? []).forEach((p) => map.set(p.id, p as ProfileLite));
        setProfiles(map);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [user, canAccess]);

  // Tipos disponíveis (vêm dos dados)
  const typeOptions = useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => s.add(r.type));
    return Array.from(s).sort();
  }, [rows]);

  // Lista de alunos com notificações (somente os que aparecem)
  const studentOptions = useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => s.add(r.user_id));
    return Array.from(s)
      .map((id) => profiles.get(id))
      .filter((p): p is ProfileLite => Boolean(p))
      .sort((a, b) => a.full_name.localeCompare(b.full_name, "pt-BR"));
  }, [rows, profiles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (typeFilter !== "all" && r.type !== typeFilter) return false;
      if (studentFilter !== "all" && r.user_id !== studentFilter) return false;
      if (readFilter === "read" && !r.read) return false;
      if (readFilter === "unread" && r.read) return false;
      if (trainingFilter !== "all") {
        const tid = extractTrainingId(r.link);
        if (tid !== trainingFilter) return false;
      }
      if (q) {
        const hay = `${r.title} ${r.message ?? ""} ${profiles.get(r.user_id)?.full_name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, profiles, query, trainingFilter, studentFilter, typeFilter, readFilter]);

  function handleExportCsv() {
    const header = ["data", "destinatario", "email", "tipo", "titulo", "mensagem", "lida", "link"];
    const lines = [header.join(",")];
    for (const r of filtered) {
      const p = profiles.get(r.user_id);
      lines.push(
        [
          new Date(r.created_at).toISOString(),
          csvEscape(p?.full_name ?? r.user_id),
          csvEscape(p?.email ?? ""),
          r.type,
          csvEscape(r.title),
          csvEscape(r.message ?? ""),
          r.read ? "sim" : "não",
          csvEscape(r.link ?? ""),
        ].join(","),
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `historico-notificacoes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearFilters() {
    setQuery("");
    setTrainingFilter("all");
    setStudentFilter("all");
    setTypeFilter("all");
    setReadFilter("all");
  }

  if (!canAccess) {
    return (
      <AppLayout>
        <EmptyState
          icon={Bell}
          title="Acesso restrito"
          description="Apenas administradores e gestores podem visualizar o histórico de notificações."
        />
      </AppLayout>
    );
  }

  const activeFilters =
    (query ? 1 : 0) +
    (trainingFilter !== "all" ? 1 : 0) +
    (studentFilter !== "all" ? 1 : 0) +
    (typeFilter !== "all" ? 1 : 0) +
    (readFilter !== "all" ? 1 : 0);

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <Button asChild variant="ghost" size="sm" className="-ml-2 h-7 px-2 text-muted-foreground">
              <Link to="/notificacoes">
                <ArrowLeft className="mr-1 h-3.5 w-3.5" />
                Voltar para notificações
              </Link>
            </Button>
            <h1 className="text-3xl font-bold tracking-tight">Histórico de Notificações</h1>
            <p className="text-muted-foreground">
              {isAdmin
                ? "Todas as notificações enviadas pelo sistema."
                : "Notificações enviadas aos seus liderados diretos."}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar CSV
          </Button>
        </div>

        <Card className="shadow-card">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Filter className="h-4 w-4" />
              Filtros
              {activeFilters > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {activeFilters}
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              Refine por treinamento, destinatário, tipo ou status de leitura.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label htmlFor="hist-search" className="sr-only">Buscar</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input
                    id="hist-search"
                    placeholder="Buscar por título, mensagem ou aluno..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>

              <NativeSelect
                aria-label="Filtrar por treinamento"
                value={trainingFilter}
                onChange={(e) => setTrainingFilter(e.target.value)}
              >
                <option value="all">Todos os treinamentos</option>
                {trainings.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </NativeSelect>

              <NativeSelect
                aria-label="Filtrar por aluno"
                value={studentFilter}
                onChange={(e) => setStudentFilter(e.target.value)}
              >
                <option value="all">Todos os alunos</option>
                {studentOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </NativeSelect>

              <NativeSelect
                aria-label="Filtrar por tipo"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">Todos os tipos</option>
                {typeOptions.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </NativeSelect>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {(["all", "unread", "read"] as const).map((opt) => (
                <Button
                  key={opt}
                  type="button"
                  size="sm"
                  variant={readFilter === opt ? "default" : "outline"}
                  onClick={() => setReadFilter(opt)}
                  aria-pressed={readFilter === opt}
                >
                  {opt === "all" ? "Todas" : opt === "unread" ? "Não lidas" : "Lidas"}
                </Button>
              ))}
              {activeFilters > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={clearFilters}
                  className="ml-auto text-muted-foreground"
                >
                  Limpar filtros
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {loading ? "Carregando..." : `${filtered.length} de ${rows.length} notificaç${rows.length === 1 ? "ão" : "ões"}`}
            </CardTitle>
            <CardDescription>
              Limitado às 500 notificações mais recentes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="Nenhuma notificação"
                description={
                  rows.length === 0
                    ? "Ainda não há notificações registradas."
                    : "Nenhum resultado para os filtros selecionados."
                }
              />
            ) : (
              <ul className="divide-y">
                {filtered.map((r) => {
                  const profile = profiles.get(r.user_id);
                  const tid = extractTrainingId(r.link);
                  const training = tid ? trainings.find((t) => t.id === tid) : undefined;
                  return (
                    <li key={r.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {r.read ? (
                            <MailOpen className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Lida" />
                          ) : (
                            <Mail className="h-4 w-4 shrink-0 text-primary" aria-label="Não lida" />
                          )}
                          <span className="font-medium">{r.title}</span>
                          <Badge variant="outline" className="text-[10px]">{r.type}</Badge>
                          {training && (
                            <Badge variant="secondary" className="gap-1 text-[10px]">
                              <GraduationCap className="h-3 w-3" />
                              {training.title}
                            </Badge>
                          )}
                        </div>
                        {r.message && (
                          <p className="mt-1 text-sm text-muted-foreground">{r.message}</p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                          Para{" "}
                          <span className="font-medium text-foreground">
                            {profile?.full_name ?? "—"}
                          </span>
                          {profile?.email && <span> · {profile.email}</span>}
                        </p>
                      </div>
                      <div className="flex flex-col items-start gap-1 sm:items-end">
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: ptBR })}
                        </span>
                        {r.link && (
                          <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs">
                            <Link to={r.link}>Abrir destino</Link>
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
