import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  useLeaveTypes,
  useSubmitLeaveRequest,
  usePendingApprovalsForMe,
  useDecideApproval,
  useLeaveBalance,
} from "@/hooks/useLeaveWorkflow";
import { useAuth } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout";

export default function AusenciasWorkflow() {
  const { user } = useAuth();
  const { data: types = [] } = useLeaveTypes();
  const submit = useSubmitLeaveRequest();
  const decide = useDecideApproval();
  const { data: pending = [] } = usePendingApprovalsForMe();

  const [leaveTypeId, setLeaveTypeId] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [halfStart, setHalfStart] = useState(false);
  const [halfEnd, setHalfEnd] = useState(false);
  const year = useMemo(() => new Date().getFullYear(), []);
  const { data: balance } = useLeaveBalance(user?.id, leaveTypeId || undefined, year);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!leaveTypeId || !start || !end) return;
    await submit.mutateAsync({
      leave_type_id: leaveTypeId,
      start_date: start,
      end_date: end,
      reason: reason || undefined,
      half_day_start: halfStart,
      half_day_end: halfEnd,
    });
    setReason("");
  }

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold">Ausências e Aprovações</h1>
        <p className="text-muted-foreground">Solicite ausências e revise pedidos da sua equipe.</p>
      </div>

      <Tabs defaultValue="request" className="w-full">
        <TabsList>
          <TabsTrigger value="request">Solicitar</TabsTrigger>
          <TabsTrigger value="approvals">
            Aprovações Pendentes
            {pending.length > 0 && (
              <Badge variant="secondary" className="ml-2">{pending.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="request">
          <Card>
            <CardHeader>
              <CardTitle>Nova solicitação de ausência</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <Label>Tipo de ausência</Label>
                  <NativeSelect
                    value={leaveTypeId}
                    onValueChange={setLeaveTypeId}
                    placeholder="Selecione…"
                    required
                    options={types.map((t) => ({ value: t.id, label: t.name }))}
                  />
                  {leaveTypeId && balance !== undefined && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Saldo disponível em {year}: <strong>{balance}</strong> dia(s)
                    </p>
                  )}
                </div>
                <div>
                  <Label>Data inicial</Label>
                  <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} required />
                  <label className="flex items-center gap-2 text-sm mt-1">
                    <Checkbox checked={halfStart} onCheckedChange={(v) => setHalfStart(!!v)} />
                    Meio período (tarde)
                  </label>
                </div>
                <div>
                  <Label>Data final</Label>
                  <Input type="date" value={end} onChange={(e) => setEnd(e.target.value)} required />
                  <label className="flex items-center gap-2 text-sm mt-1">
                    <Checkbox checked={halfEnd} onCheckedChange={(v) => setHalfEnd(!!v)} />
                    Meio período (manhã)
                  </label>
                </div>
                <div className="md:col-span-2">
                  <Label>Motivo (opcional)</Label>
                  <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
                </div>
                <div className="md:col-span-2">
                  <Button type="submit" disabled={submit.isPending}>
                    {submit.isPending ? "Enviando…" : "Enviar solicitação"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="approvals">
          <Card>
            <CardHeader>
              <CardTitle>Aguardando sua decisão</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pending.length === 0 && (
                <p className="text-muted-foreground">Nenhuma aprovação pendente.</p>
              )}
              {pending.map((p) => (
                <div key={p.id} className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{p.absences?.leave_types?.name ?? p.absences?.type}</p>
                      <p className="text-sm text-muted-foreground">
                        {p.absences?.start_date} → {p.absences?.end_date}
                      </p>
                      {p.absences?.reason && (
                        <p className="text-sm mt-1">{p.absences.reason}</p>
                      )}
                    </div>
                    <Badge>Nível {p.level}</Badge>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => decide.mutate({ approval_id: p.id, decision: "rejected" })}
                      disabled={decide.isPending}
                    >
                      Rejeitar
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => decide.mutate({ approval_id: p.id, decision: "approved" })}
                      disabled={decide.isPending}
                    >
                      Aprovar
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      </div>
    </AppLayout>
  );
}
