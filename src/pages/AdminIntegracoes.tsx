import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import { Copy, Trash2, Plus, RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

function TokensTab() {
  const qc = useQueryClient();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();
  const [openNew, setOpenNew] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState("read");
  const [newToken, setNewToken] = useState<string | null>(null);

  const { data: tokens = [], isLoading } = useQuery({
    queryKey: ["api_tokens"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("api_tokens")
        .select("id,name,token_prefix,scopes,is_active,last_used_at,expires_at,revoked_at,created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_api_token", {
        _name: name,
        _scopes: scopes.split(",").map((s) => s.trim()).filter(Boolean),
      });
      if (error) throw error;
      return data as { token: string };
    },
    onSuccess: (data) => {
      setNewToken(data.token);
      setName("");
      qc.invalidateQueries({ queryKey: ["api_tokens"] });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      announceError("Erro na operação");
    },
  });

  const revokeMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("api_tokens")
        .update({ is_active: false, revoked_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Token revogado");
      announceSuccess("Token revogado");
      qc.invalidateQueries({ queryKey: ["api_tokens"] });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      announceError("Erro na operação");
    },
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Tokens de API</CardTitle>
        <Button onClick={() => setOpenNew(true)} size="sm">
          <Plus className="mr-2 h-4 w-4" /> Novo token
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Carregando...</p>
        ) : tokens.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum token cadastrado.</p>
        ) : (
          <div className="space-y-2">
            {tokens.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-md border p-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{t.name}</span>
                    <Badge variant={t.is_active && !t.revoked_at ? "default" : "secondary"}>
                      {t.revoked_at ? "revogado" : t.is_active ? "ativo" : "inativo"}
                    </Badge>
                    {(t.scopes ?? []).map((s: string) => (
                      <Badge key={s} variant="outline">{s}</Badge>
                    ))}
                  </div>
                  <div className="text-muted-foreground text-xs">
                    prefixo <code>{t.token_prefix}…</code> · último uso{" "}
                    {t.last_used_at ? new Date(t.last_used_at).toLocaleString() : "nunca"}
                  </div>
                </div>
                {t.is_active && !t.revoked_at && (
                  <Button variant="ghost" size="icon" onClick={() => revokeMut.mutate(t.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={openNew} onOpenChange={(o) => { setOpenNew(o); if (!o) setNewToken(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{newToken ? "Token criado" : "Novo token de API"}</DialogTitle>
          </DialogHeader>
          {newToken ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Guarde este token agora — ele não será exibido novamente.
              </p>
              <div className="flex gap-2">
                <Input readOnly value={newToken} className="font-mono text-xs" />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    navigator.clipboard.writeText(newToken);
                    toast.success("Copiado");
                    announceSuccess("Copiado");
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <Label>Nome</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Integração X" />
              </div>
              <div>
                <Label>Escopos (separados por vírgula)</Label>
                <Input value={scopes} onChange={(e) => setScopes(e.target.value)} placeholder="read,write" />
              </div>
            </div>
          )}
          <DialogFooter>
            {!newToken && (
              <Button onClick={() => createMut.mutate()} disabled={!name || createMut.isPending}>
                Criar
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function WebhooksTab() {
  const qc = useQueryClient();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();
  const [openNew, setOpenNew] = useState(false);
  const [form, setForm] = useState({ name: "", target_url: "", events: "employee.created", secret: "" });

  const { data: subs = [] } = useQuery({
    queryKey: ["webhook_subscriptions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("webhook_subscriptions")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: deliveries = [] } = useQuery({
    queryKey: ["webhook_deliveries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("webhook_deliveries")
        .select("id,event_type,status,attempt_count,last_response_code,delivered_at,created_at,subscription_id")
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return data ?? [];
    },
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado");
      const { error } = await supabase.from("webhook_subscriptions").insert({
        name: form.name,
        target_url: form.target_url,
        events: form.events.split(",").map((s) => s.trim()).filter(Boolean),
        secret: form.secret || crypto.randomUUID().replace(/-/g, ""),
        created_by: user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Webhook criado");
      announceSuccess("Webhook criado");
      setOpenNew(false);
      setForm({ name: "", target_url: "", events: "employee.created", secret: "" });
      qc.invalidateQueries({ queryKey: ["webhook_subscriptions"] });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      announceError("Erro na operação");
    },
  });

  const toggleMut = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("webhook_subscriptions").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["webhook_subscriptions"] }),
  });

  const retryMut = useMutation({
    mutationFn: async (deliveryId: string) => {
      const { error } = await supabase
        .from("webhook_deliveries")
        .update({ status: "pending", next_retry_at: new Date().toISOString() })
        .eq("id", deliveryId)
        .in("status", ["failed", "abandoned"]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Entrega reenfileirada; o worker processa em até 1 minuto");
      announceSuccess("Entrega reenfileirada; o worker processa em até 1 minuto");
      qc.invalidateQueries({ queryKey: ["webhook_deliveries"] });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      announceError("Erro na operação");
    },
  });

  const pendingCount = deliveries.filter((d) => d.status === "pending").length;
  const failedCount = deliveries.filter((d) => d.status === "failed").length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Webhooks</CardTitle>
          <Button onClick={() => setOpenNew(true)} size="sm">
            <Plus className="mr-2 h-4 w-4" /> Novo webhook
          </Button>
        </CardHeader>
        <CardContent>
          {subs.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nenhum webhook cadastrado.</p>
          ) : (
            <div className="space-y-2">
              {subs.map((w) => (
                <div key={w.id} className="rounded-md border p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{w.name}</span>
                        <Badge variant={w.is_active ? "default" : "secondary"}>
                          {w.is_active ? "ativo" : "pausado"}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">{w.target_url}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(w.events ?? []).map((e: string) => (
                          <Badge key={e} variant="outline">{e}</Badge>
                        ))}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleMut.mutate({ id: w.id, is_active: !w.is_active })}
                    >
                      {w.is_active ? "Pausar" : "Ativar"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            Entregas recentes
            {pendingCount > 0 && <Badge variant="secondary">{pendingCount} na fila</Badge>}
            {failedCount > 0 && <Badge variant="destructive">{failedCount} falhando</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {deliveries.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nenhuma entrega registrada.</p>
          ) : (
            <div className="space-y-1">
              {deliveries.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded border p-2 text-sm">
                  <span className="font-mono text-xs">{d.event_type}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant={d.status === "delivered" ? "default" : d.status === "failed" ? "destructive" : "secondary"}>
                      {d.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {d.attempt_count} tent. · {d.last_response_code ?? "—"} ·{" "}
                      {new Date(d.created_at).toLocaleString()}
                    </span>
                    {d.status !== "delivered" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Reenviar entrega"
                        disabled={retryMut.isPending}
                        onClick={() => retryMut.mutate(d.id)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={openNew} onOpenChange={setOpenNew}>
        <DialogContent>
          <DialogHeader><DialogTitle>Novo webhook</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Nome</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>URL de destino</Label>
              <Input value={form.target_url} onChange={(e) => setForm({ ...form, target_url: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <Label>Eventos (separados por vírgula)</Label>
              <Input value={form.events} onChange={(e) => setForm({ ...form, events: e.target.value })} />
            </div>
            <div>
              <Label>Secret (opcional — gerado se vazio)</Label>
              <Input value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => createMut.mutate()} disabled={!form.name || !form.target_url || createMut.isPending}>
              Criar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReportsTab() {
  const qc = useQueryClient();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();
  const [openNew, setOpenNew] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", category: "geral", query_view: "", description: "" });

  const { data: defs = [] } = useQuery({
    queryKey: ["report_definitions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("report_definitions").select("*").order("category").order("name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("report_definitions").insert({
        code: form.code,
        name: form.name,
        category: form.category,
        query_view: form.query_view,
        description: form.description || null,
        parameters: {},
        columns_config: {},
        allowed_roles: ["admin"],
        created_by: user?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Relatório criado");
      announceSuccess("Relatório criado");
      setOpenNew(false);
      setForm({ code: "", name: "", category: "geral", query_view: "", description: "" });
      qc.invalidateQueries({ queryKey: ["report_definitions"] });
    },
    onError: (e: Error) => {
      toast.error(e.message);
      announceError("Erro na operação");
    },
  });

  const toggleMut = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("report_definitions").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["report_definitions"] }),
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Definições de relatórios</CardTitle>
        <Button onClick={() => setOpenNew(true)} size="sm">
          <Plus className="mr-2 h-4 w-4" /> Novo relatório
        </Button>
      </CardHeader>
      <CardContent>
        {defs.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum relatório cadastrado.</p>
        ) : (
          <div className="space-y-2">
            {defs.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{r.name}</span>
                    <Badge variant="outline">{r.category}</Badge>
                    <Badge variant={r.is_active ? "default" : "secondary"}>
                      {r.is_active ? "ativo" : "inativo"}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <code>{r.code}</code> → view <code>{r.query_view}</code>
                  </div>
                </div>
                <div className="flex gap-2">
                  {r.is_active ? (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/admin/relatorios/${r.code}`}>Executar</a>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" disabled title="Relatório inativo">
                      Executar
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleMut.mutate({ id: r.id, is_active: !r.is_active })}
                  >
                    {r.is_active ? "Desativar" : "Ativar"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={openNew} onOpenChange={setOpenNew}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova definição de relatório</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Código (único)</Label>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="turnover_mensal" />
            </div>
            <div>
              <Label>Nome</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>Categoria</Label>
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div>
              <Label>View/tabela fonte</Label>
              <Input value={form.query_view} onChange={(e) => setForm({ ...form, query_view: e.target.value })} placeholder="public.v_turnover" />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => createMut.mutate()} disabled={!form.code || !form.name || !form.query_view || createMut.isPending}>
              Criar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default function AdminIntegracoes() {
  const [tab, setTab] = useState("tokens");
  const qc = useQueryClient();
  const announceSuccess = useAnnounceSuccess();

  return (
    <AppLayout>
    <div className="container mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Integrações & API</h1>
          <p className="text-muted-foreground text-sm">
            Gerencie tokens de API, webhooks e definições de relatórios.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            qc.invalidateQueries();
            toast.success("Atualizado");
            announceSuccess("Atualizado");
          }}
        >
          <RefreshCw className="mr-2 h-4 w-4" /> Atualizar
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="tokens">Tokens</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
          <TabsTrigger value="reports">Relatórios</TabsTrigger>
        </TabsList>
        <TabsContent value="tokens" className="mt-4"><TokensTab /></TabsContent>
        <TabsContent value="webhooks" className="mt-4"><WebhooksTab /></TabsContent>
        <TabsContent value="reports" className="mt-4"><ReportsTab /></TabsContent>
      </Tabs>
    </div>
    </AppLayout>
  );
}
