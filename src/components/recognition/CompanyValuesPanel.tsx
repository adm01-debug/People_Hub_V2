import { useState } from "react";
import { Award, Pencil, Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CompanyValue, CompanyValueInput } from "@/hooks/useRecognition";

export interface CompanyValuesPanelProps {
  values: CompanyValue[];
  loading: boolean;
  canManage: boolean;
  onUpsert: (input: CompanyValueInput, id?: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

const EMPTY: CompanyValueInput = {
  name: "",
  description: "",
  icon: "Award",
  color: "primary",
  is_active: true,
};

/** Catálogo de valores da empresa usados para etiquetar reconhecimentos. */
export function CompanyValuesPanel({
  values,
  loading,
  canManage,
  onUpsert,
  onDelete,
}: CompanyValuesPanelProps) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CompanyValueInput>(EMPTY);
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const startEdit = (value: CompanyValue) => {
    setEditingId(value.id);
    setForm({
      name: value.name,
      description: value.description ?? "",
      icon: value.icon,
      color: value.color,
      is_active: value.is_active,
    });
    setOpen(true);
  };

  const submit = async () => {
    if (form.name.trim().length < 2) return;
    setSaving(true);
    const ok = await onUpsert(
      { ...form, name: form.name.trim(), description: form.description?.trim() || null },
      editingId ?? undefined,
    );
    setSaving(false);
    if (ok) setOpen(false);
  };

  if (loading) {
    return (
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex justify-end">
          <Button size="sm" onClick={startCreate}>
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Novo valor
          </Button>
        </div>
      )}

      {values.length === 0 ? (
        <EmptyState
          icon={Award}
          title="Nenhum valor cadastrado"
          description="Cadastre os valores da empresa para etiquetar os reconhecimentos."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {values.map((value) => (
            <Card key={value.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-foreground">{value.name}</p>
                  <Badge variant={value.is_active ? "secondary" : "outline"}>
                    {value.is_active ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {value.description ?? "Sem descrição."}
                </p>
                {canManage && (
                  <div className="flex gap-1 pt-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Editar valor ${value.name}`}
                      onClick={() => startEdit(value)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Excluir valor ${value.name}`}
                      onClick={() => onDelete(value.id)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar valor" : "Novo valor"}</DialogTitle>
            <DialogDescription>
              Valores aparecem como etiquetas nos reconhecimentos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="value-name">Nome</Label>
              <Input
                id="value-name"
                value={form.name}
                maxLength={60}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="value-desc">Descrição</Label>
              <Textarea
                id="value-desc"
                rows={3}
                value={form.description ?? ""}
                maxLength={300}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="value-active">Valor ativo</Label>
              <Switch
                id="value-active"
                checked={form.is_active}
                onCheckedChange={(v) => setForm((f) => ({ ...f, is_active: v }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={submit} disabled={saving || form.name.trim().length < 2}>
              {saving ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
