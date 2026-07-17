import { useState } from "react";
import { Building2, MapPin, Briefcase, DollarSign, Users, Plus, Pencil, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import {
  useLocations,
  useDepartments,
  useJobTitles,
  usePayGrades,
  useEmploymentStatuses,
  useOrgUpsert,
  useOrgDelete,
} from "@/hooks/useOrganization";
import type {
  Location,
  Department,
  JobTitle,
  PayGrade,
  EmploymentStatus,
} from "@/hooks/useOrganization";

type AnyRow = Location | Department | JobTitle | PayGrade | EmploymentStatus;

/**
 * Página `/configuracoes/organizacao` — Etapa 1 (Estrutura Organizacional).
 * CRUD administrativo para: Locais, Departamentos, Cargos, Faixas Salariais e Vínculos.
 * Escrita restrita a admins via RLS; leitura permitida a qualquer autenticado
 * (exceto `pay_grades`, que é admin-only até para leitura).
 */
export default function Organizacao() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Building2 className="h-7 w-7 text-primary" />
            Estrutura Organizacional
          </h1>
          <p className="text-muted-foreground">
            Cadastros base da empresa — locais, departamentos, cargos, faixas salariais e tipos de vínculo.
          </p>
          {!isAdmin && (
            <Badge variant="outline" className="w-fit">
              Modo somente leitura — apenas administradores podem editar
            </Badge>
          )}
        </header>

        <Tabs defaultValue="departments" className="space-y-4">
          <TabsList className="bg-muted/50 flex-wrap h-auto">
            <TabsTrigger value="departments"><Users className="h-4 w-4 mr-1" />Departamentos</TabsTrigger>
            <TabsTrigger value="job_titles"><Briefcase className="h-4 w-4 mr-1" />Cargos</TabsTrigger>
            <TabsTrigger value="locations"><MapPin className="h-4 w-4 mr-1" />Locais</TabsTrigger>
            <TabsTrigger value="employment_statuses">Vínculos</TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="pay_grades"><DollarSign className="h-4 w-4 mr-1" />Faixas Salariais</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="departments"><DepartmentsSection isAdmin={isAdmin} /></TabsContent>
          <TabsContent value="job_titles"><JobTitlesSection isAdmin={isAdmin} /></TabsContent>
          <TabsContent value="locations"><LocationsSection isAdmin={isAdmin} /></TabsContent>
          <TabsContent value="employment_statuses"><EmploymentStatusesSection isAdmin={isAdmin} /></TabsContent>
          {isAdmin && (
            <TabsContent value="pay_grades"><PayGradesSection /></TabsContent>
          )}
        </Tabs>
      </div>
    </AppLayout>
  );
}

// ============================================================
// Helpers de UI
// ============================================================
function SectionShell({
  title,
  description,
  icon: Icon,
  onAdd,
  isAdmin,
  children,
}: {
  title: string;
  description: string;
  icon: typeof Building2;
  onAdd?: () => void;
  isAdmin: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {isAdmin && onAdd && (
          <Button size="sm" onClick={onAdd} className="gradient-primary">
            <Plus className="h-4 w-4 mr-1" />
            Novo
          </Button>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function RowActions({
  onEdit,
  onDelete,
  isAdmin,
}: {
  onEdit: () => void;
  onDelete: () => void;
  isAdmin: boolean;
}) {
  if (!isAdmin) return null;
  return (
    <div className="flex gap-1">
      <Button size="icon" variant="ghost" onClick={onEdit} aria-label="Editar">
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        onClick={() => {
          if (confirm("Confirmar exclusão? Esta ação não pode ser desfeita.")) onDelete();
        }}
        aria-label="Excluir"
      >
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}

function LoadingList() {
  return (
    <div className="space-y-2">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}

function EmptyRow({ label }: { label: string }) {
  return <p className="text-sm text-muted-foreground py-6 text-center">{label}</p>;
}

// ============================================================
// DEPARTAMENTOS
// ============================================================
function DepartmentsSection({ isAdmin }: { isAdmin: boolean }) {
  const { data, isLoading } = useDepartments();
  const upsert = useOrgUpsert("departments");
  const del = useOrgDelete("departments");
  const [editing, setEditing] = useState<Partial<Department> | null>(null);

  return (
    <SectionShell
      title="Departamentos"
      description="Áreas da empresa. Podem formar hierarquia (departamento pai)."
      icon={Users}
      isAdmin={isAdmin}
      onAdd={() => setEditing({})}
    >
      {isLoading ? (
        <LoadingList />
      ) : !data?.length ? (
        <EmptyRow label="Nenhum departamento cadastrado." />
      ) : (
        <div className="divide-y">
          {data.map((d) => (
            <div key={d.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">{d.name}</p>
                {d.description && (
                  <p className="text-sm text-muted-foreground">{d.description}</p>
                )}
                {!d.is_active && <Badge variant="secondary" className="mt-1">Inativo</Badge>}
              </div>
              <RowActions
                isAdmin={isAdmin}
                onEdit={() => setEditing(d)}
                onDelete={() => del.mutate(d.id)}
              />
            </div>
          ))}
        </div>
      )}

      <FormDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Editar Departamento" : "Novo Departamento"}
        initial={editing ?? {}}
        fields={[
          { key: "name", label: "Nome", required: true },
          { key: "description", label: "Descrição", multiline: true },
          {
            key: "parent_id",
            label: "Departamento pai (opcional)",
            type: "select",
            options: [
              { value: "", label: "— nenhum —" },
              ...(data ?? [])
                .filter((x) => x.id !== editing?.id)
                .map((x) => ({ value: x.id, label: x.name })),
            ],
          },
          { key: "is_active", label: "Ativo", type: "boolean" },
        ]}
        onSubmit={(v) => {
          upsert.mutate({ ...v, id: editing?.id }, { onSuccess: () => setEditing(null) });
        }}
      />
    </SectionShell>
  );
}

// ============================================================
// CARGOS
// ============================================================
function JobTitlesSection({ isAdmin }: { isAdmin: boolean }) {
  const { data, isLoading } = useJobTitles();
  const upsert = useOrgUpsert("job_titles");
  const del = useOrgDelete("job_titles");
  const [editing, setEditing] = useState<Partial<JobTitle> | null>(null);

  return (
    <SectionShell
      title="Cargos"
      description="Denominações profissionais aplicáveis aos funcionários."
      icon={Briefcase}
      isAdmin={isAdmin}
      onAdd={() => setEditing({})}
    >
      {isLoading ? (
        <LoadingList />
      ) : !data?.length ? (
        <EmptyRow label="Nenhum cargo cadastrado." />
      ) : (
        <div className="divide-y">
          {data.map((j) => (
            <div key={j.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium flex items-center gap-2">
                  {j.name}
                  {j.seniority_level != null && (
                    <Badge variant="outline">Nível {j.seniority_level}</Badge>
                  )}
                </p>
                {j.description && (
                  <p className="text-sm text-muted-foreground">{j.description}</p>
                )}
              </div>
              <RowActions
                isAdmin={isAdmin}
                onEdit={() => setEditing(j)}
                onDelete={() => del.mutate(j.id)}
              />
            </div>
          ))}
        </div>
      )}

      <FormDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Editar Cargo" : "Novo Cargo"}
        initial={editing ?? {}}
        fields={[
          { key: "name", label: "Nome", required: true },
          { key: "description", label: "Descrição", multiline: true },
          { key: "seniority_level", label: "Nível de senioridade (1-10)", type: "number" },
          { key: "is_active", label: "Ativo", type: "boolean" },
        ]}
        onSubmit={(v) => {
          upsert.mutate({ ...v, id: editing?.id }, { onSuccess: () => setEditing(null) });
        }}
      />
    </SectionShell>
  );
}

// ============================================================
// LOCAIS
// ============================================================
function LocationsSection({ isAdmin }: { isAdmin: boolean }) {
  const { data, isLoading } = useLocations();
  const upsert = useOrgUpsert("locations");
  const del = useOrgDelete("locations");
  const [editing, setEditing] = useState<Partial<Location> | null>(null);

  return (
    <SectionShell
      title="Locais"
      description="Escritórios, filiais ou pontos operacionais."
      icon={MapPin}
      isAdmin={isAdmin}
      onAdd={() => setEditing({})}
    >
      {isLoading ? (
        <LoadingList />
      ) : !data?.length ? (
        <EmptyRow label="Nenhum local cadastrado." />
      ) : (
        <div className="divide-y">
          {data.map((l) => (
            <div key={l.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">{l.name}</p>
                <p className="text-sm text-muted-foreground">
                  {[l.city, l.state, l.country].filter(Boolean).join(" · ")}
                </p>
              </div>
              <RowActions
                isAdmin={isAdmin}
                onEdit={() => setEditing(l)}
                onDelete={() => del.mutate(l.id)}
              />
            </div>
          ))}
        </div>
      )}

      <FormDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Editar Local" : "Novo Local"}
        initial={editing ?? { country: "BR" }}
        fields={[
          { key: "name", label: "Nome", required: true },
          { key: "city", label: "Cidade" },
          { key: "state", label: "Estado (UF)" },
          { key: "country", label: "País (código ISO)" },
          { key: "address", label: "Endereço", multiline: true },
          { key: "phone", label: "Telefone" },
          { key: "is_active", label: "Ativo", type: "boolean" },
        ]}
        onSubmit={(v) => {
          upsert.mutate({ ...v, id: editing?.id }, { onSuccess: () => setEditing(null) });
        }}
      />
    </SectionShell>
  );
}

// ============================================================
// VÍNCULOS EMPREGATÍCIOS
// ============================================================
function EmploymentStatusesSection({ isAdmin }: { isAdmin: boolean }) {
  const { data, isLoading } = useEmploymentStatuses();
  const upsert = useOrgUpsert("employment_statuses");
  const del = useOrgDelete("employment_statuses");
  const [editing, setEditing] = useState<Partial<EmploymentStatus> | null>(null);

  return (
    <SectionShell
      title="Tipos de Vínculo"
      description="Modelos contratuais (CLT, PJ, Estágio, Terceirizado, etc.)."
      icon={Users}
      isAdmin={isAdmin}
      onAdd={() => setEditing({})}
    >
      {isLoading ? (
        <LoadingList />
      ) : !data?.length ? (
        <EmptyRow label="Nenhum tipo de vínculo cadastrado." />
      ) : (
        <div className="divide-y">
          {data.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">{s.name}</p>
                {s.description && (
                  <p className="text-sm text-muted-foreground">{s.description}</p>
                )}
              </div>
              <RowActions
                isAdmin={isAdmin}
                onEdit={() => setEditing(s)}
                onDelete={() => del.mutate(s.id)}
              />
            </div>
          ))}
        </div>
      )}

      <FormDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Editar Vínculo" : "Novo Vínculo"}
        initial={editing ?? {}}
        fields={[
          { key: "name", label: "Nome", required: true },
          { key: "description", label: "Descrição", multiline: true },
          { key: "is_active", label: "Ativo", type: "boolean" },
        ]}
        onSubmit={(v) => {
          upsert.mutate({ ...v, id: editing?.id }, { onSuccess: () => setEditing(null) });
        }}
      />
    </SectionShell>
  );
}

// ============================================================
// FAIXAS SALARIAIS (admin-only)
// ============================================================
function PayGradesSection() {
  const { data, isLoading } = usePayGrades();
  const upsert = useOrgUpsert("pay_grades");
  const del = useOrgDelete("pay_grades");
  const [editing, setEditing] = useState<Partial<PayGrade> | null>(null);

  const fmt = (v: number, c: string) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: c }).format(v);

  return (
    <SectionShell
      title="Faixas Salariais"
      description="Bandas salariais confidenciais — visíveis apenas para administradores."
      icon={DollarSign}
      isAdmin
      onAdd={() => setEditing({ currency: "BRL" })}
    >
      {isLoading ? (
        <LoadingList />
      ) : !data?.length ? (
        <EmptyRow label="Nenhuma faixa cadastrada." />
      ) : (
        <div className="divide-y">
          {data.map((g) => (
            <div key={g.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">{g.name}</p>
                <p className="text-sm text-muted-foreground">
                  {fmt(g.min_salary, g.currency)} – {fmt(g.max_salary, g.currency)}
                </p>
              </div>
              <RowActions
                isAdmin
                onEdit={() => setEditing(g)}
                onDelete={() => del.mutate(g.id)}
              />
            </div>
          ))}
        </div>
      )}

      <FormDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Editar Faixa" : "Nova Faixa"}
        initial={editing ?? { currency: "BRL" }}
        fields={[
          { key: "name", label: "Nome", required: true },
          { key: "min_salary", label: "Salário mínimo", type: "number", required: true },
          { key: "max_salary", label: "Salário máximo", type: "number", required: true },
          { key: "currency", label: "Moeda (código ISO)" },
          { key: "is_active", label: "Ativo", type: "boolean" },
        ]}
        onSubmit={(v) => {
          upsert.mutate({ ...v, id: editing?.id }, { onSuccess: () => setEditing(null) });
        }}
      />
    </SectionShell>
  );
}

// ============================================================
// Dialog reutilizável de formulário
// ============================================================
interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "number" | "boolean" | "select";
  multiline?: boolean;
  required?: boolean;
  options?: { value: string; label: string }[];
}

function FormDialog({
  open,
  onClose,
  title,
  initial,
  fields,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  initial: Partial<AnyRow> & Record<string, unknown>;
  fields: FieldDef[];
  onSubmit: (values: Record<string, unknown>) => void;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(initial as Record<string, unknown>);

  // Sincroniza estado quando reabre com outro registro
  const initialKey = JSON.stringify(initial);
  const [lastKey, setLastKey] = useState(initialKey);
  if (open && initialKey !== lastKey) {
    setValues(initial as Record<string, unknown>);
    setLastKey(initialKey);
  }

  const set = (k: string, v: unknown) => setValues((s) => ({ ...s, [k]: v }));

  const handleSubmit = () => {
    // Normaliza vazios e coerções
    const out: Record<string, unknown> = {};
    for (const f of fields) {
      let raw = values[f.key];
      if (f.type === "number") {
        raw = raw === "" || raw == null ? null : Number(raw);
      }
      if (f.type === "boolean") {
        raw = raw === undefined ? true : Boolean(raw);
      }
      if (typeof raw === "string" && raw.trim() === "") raw = null;
      if (f.required && (raw == null || raw === "")) {
        alert(`Campo obrigatório: ${f.label}`);
        return;
      }
      out[f.key] = raw;
    }
    onSubmit(out);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Preencha os dados e clique em salvar.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {fields.map((f) => {
            const v = values[f.key];
            if (f.type === "boolean") {
              return (
                <label key={f.key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={v === undefined ? true : Boolean(v)}
                    onChange={(e) => set(f.key, e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span className="text-sm">{f.label}</span>
                </label>
              );
            }
            if (f.type === "select" && f.options) {
              return (
                <div key={f.key} className="space-y-1">
                  <Label>{f.label}</Label>
                  <NativeSelect
                    value={(v as string) ?? ""}
                    onValueChange={(val) => set(f.key, val || null)}
                    options={f.options}
                  />
                </div>
              );
            }
            return (
              <div key={f.key} className="space-y-1">
                <Label>
                  {f.label}
                  {f.required && <span className="text-destructive"> *</span>}
                </Label>
                {f.multiline ? (
                  <Textarea
                    value={(v as string) ?? ""}
                    onChange={(e) => set(f.key, e.target.value)}
                    rows={3}
                  />
                ) : (
                  <Input
                    type={f.type === "number" ? "number" : "text"}
                    value={(v as string | number | undefined) ?? ""}
                    onChange={(e) => set(f.key, e.target.value)}
                  />
                )}
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button className="gradient-primary" onClick={handleSubmit}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
