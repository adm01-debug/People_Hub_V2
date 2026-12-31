import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Trash2, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useHolidays, createHoliday, deleteHoliday, type Holiday } from "@/hooks/ponto/useHolidays";
import { HolidaysLoadWarning } from "@/components/ponto/HolidaysLoadWarning";
import { toast } from "@/hooks/use-toast";

function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Painel de feriados/calendário: colaboradores visualizam os próximos feriados
 * (impactam banco de horas). Admins podem adicionar/remover — RLS garante
 * a restrição em nível de banco.
 */
export function HolidaysCard() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");

  const { fromISO, toISO } = useMemo(() => {
    const from = new Date();
    from.setDate(from.getDate() - 30);
    const to = new Date();
    to.setFullYear(to.getFullYear() + 1);
    return { fromISO: toISODate(from), toISO: toISODate(to) };
  }, []);

  const { holidays, loading, error, reload } = useHolidays(fromISO, toISO);
  const [draft, setDraft] = useState({
    date: toISODate(new Date()),
    name: "",
    scope: "nacional" as Holiday["scope"],
  });

  async function handleCreate() {
    if (!draft.name.trim()) {
      toast({ title: "Informe o nome do feriado", variant: "destructive" });
      return;
    }
    const res = await createHoliday({ date: draft.date, name: draft.name.trim(), scope: draft.scope });
    if (res.ok) {
      toast({ title: "Feriado criado", description: `${draft.name} registrado.` });
      setDraft({ date: toISODate(new Date()), name: "", scope: "nacional" });
      reload();
    } else {
      toast({ title: "Erro ao criar feriado", description: res.error, variant: "destructive" });
    }
  }

  async function handleDelete(id: string) {
    const res = await deleteHoliday(id);
    if (res.ok) {
      toast({ title: "Feriado removido" });
      reload();
    } else {
      toast({ title: "Erro ao remover", description: res.error, variant: "destructive" });
    }
  }

  return (
    <Card>
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <CardTitle>Feriados & Calendário</CardTitle>
            <CardDescription>
              Datas sem expediente. Zeram a meta do banco de horas e contam trabalho como extra.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        {isAdmin && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end p-4 border rounded-xl bg-muted/10">
            <div className="space-y-1">
              <Label htmlFor="hol-date">Data</Label>
              <Input
                id="hol-date"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
              />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="hol-name">Nome do feriado</Label>
              <Input
                id="hol-name"
                placeholder="Ex.: Natal"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                maxLength={100}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="hol-scope">Abrangência</Label>
              <NativeSelect
                value={draft.scope}
                onValueChange={(v) => setDraft((d) => ({ ...d, scope: v as Holiday["scope"] }))}
                options={[
                  { value: "nacional", label: "Nacional" },
                  { value: "estadual", label: "Estadual" },
                  { value: "municipal", label: "Municipal" },
                  { value: "empresa", label: "Empresa" },
                ]}
              />
            </div>
            <Button onClick={handleCreate} className="md:col-span-4 gap-2 self-start">
              <Plus className="w-4 h-4" /> Adicionar feriado
            </Button>
          </div>
        )}

        {error && (
          <div className="mb-4">
            <HolidaysLoadWarning error={error} onRetry={reload} />
          </div>
        )}
        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando feriados…</p>
        ) : error ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Não foi possível listar os feriados. Use “Tentar novamente” acima.
          </p>
        ) : holidays.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhum feriado registrado no período.
          </p>
        ) : (
          <ul className="divide-y">
            {holidays.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-4 py-3">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 text-center shrink-0">
                    <p className="text-2xl font-bold tabular-nums leading-none">
                      {h.date.slice(8, 10)}
                    </p>
                    <p className="text-overline uppercase text-muted-foreground font-semibold">
                      {new Date(h.date + "T12:00:00").toLocaleDateString("pt-BR", { month: "short" })}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{h.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-overline">{h.scope}</Badge>
                      {h.isWorkingDay && (
                        <Badge variant="secondary" className="text-overline">Expediente parcial</Badge>
                      )}
                    </div>
                  </div>
                </div>
                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(h.id)}
                    aria-label={`Remover feriado ${h.name}`}
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
