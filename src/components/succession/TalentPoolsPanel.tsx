import { useEffect, useState } from "react";
import { Plus, Sparkles, Trash2, Pencil, UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import type { PersonOption, TalentPool, TalentPoolMember } from "@/hooks/useSuccession";

interface Props {
  pools: TalentPool[];
  poolsLoading: boolean;
  selectedPoolId: string | null;
  onSelectPool: (id: string | null) => void;
  members: TalentPoolMember[];
  membersLoading: boolean;
  people: PersonOption[];
  canManage: boolean;
  onSavePool: (
    input: { name: string; description: string | null; color: string; criteria: string | null },
    id?: string,
  ) => Promise<boolean>;
  onDeletePool: (id: string) => void;
  onAddMember: (poolId: string, userId: string, notes: string | null) => Promise<boolean>;
  onRemoveMember: (id: string) => void;
}

/** Grupos de talentos (high potentials, futuros líderes) e seus integrantes. */
export function TalentPoolsPanel({
  pools,
  poolsLoading,
  selectedPoolId,
  onSelectPool,
  members,
  membersLoading,
  people,
  canManage,
  onSavePool,
  onDeletePool,
  onAddMember,
  onRemoveMember,
}: Props) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TalentPool | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [criteria, setCriteria] = useState("");
  const [saving, setSaving] = useState(false);
  const [memberId, setMemberId] = useState("");

  useEffect(() => {
    if (!formOpen) return;
    setName(editing?.name ?? "");
    setDescription(editing?.description ?? "");
    setCriteria(editing?.criteria ?? "");
  }, [formOpen, editing]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const ok = await onSavePool(
      {
        name: name.trim(),
        description: description.trim() || null,
        color: editing?.color ?? "primary",
        criteria: criteria.trim() || null,
      },
      editing?.id,
    );
    setSaving(false);
    if (ok) setFormOpen(false);
  };

  const takenIds = members.map((m) => m.user_id);
  const availablePeople = people.filter((p) => !takenIds.includes(p.id));

  if (poolsLoading) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Talent Pools</h2>
          <p className="text-sm text-muted-foreground">
            Agrupe pessoas por potencial e prioridade de desenvolvimento.
          </p>
        </div>
        {canManage && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Novo grupo
          </Button>
        )}
      </div>

      {pools.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Nenhum grupo de talentos"
          description="Crie grupos como Alto Potencial ou Futuros Líderes para acompanhar sua evolução."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {pools.map((p) => (
            <Card
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectPool(p.id === selectedPoolId ? null : p.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectPool(p.id === selectedPoolId ? null : p.id);
                }
              }}
              className={cn(
                "cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                p.id === selectedPoolId ? "border-primary bg-primary/5" : "hover:bg-muted/50",
              )}
            >
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{p.name}</p>
                  <Badge variant="secondary">{p.memberCount}</Badge>
                </div>
                {p.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {p.description}
                  </p>
                )}
                {canManage && (
                  <div className="flex gap-1 pt-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Editar ${p.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditing(p);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Excluir ${p.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePool(p.id);
                        if (p.id === selectedPoolId) onSelectPool(null);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedPoolId && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <h3 className="text-sm font-semibold">Integrantes</h3>

            {canManage && (
              <div className="flex flex-col sm:flex-row gap-2">
                <NativeSelect
                  aria-label="Pessoa a adicionar"
                  className="flex-1"
                  value={memberId}
                  onValueChange={setMemberId}
                  placeholder="Selecione uma pessoa"
                  options={availablePeople.map((p) => ({
                    value: p.id,
                    label: p.full_name,
                  }))}
                />
                <Button
                  variant="outline"
                  disabled={!memberId}
                  onClick={async () => {
                    const ok = await onAddMember(selectedPoolId, memberId, null);
                    if (ok) setMemberId("");
                  }}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Adicionar
                </Button>
              </div>
            )}

            {membersLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : members.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum integrante neste grupo ainda.
              </p>
            ) : (
              <ul className="divide-y">
                {members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-2">
                    <span className="text-sm">{m.userName}</span>
                    {canManage && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remover ${m.userName}`}
                        onClick={() => onRemoveMember(m.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar grupo" : "Novo grupo de talentos"}</DialogTitle>
            <DialogDescription>
              Defina o nome e os critérios de entrada no grupo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="tp-name">Nome</Label>
              <Input
                id="tp-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Alto Potencial"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-desc">Descrição</Label>
              <Textarea
                id="tp-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-criteria">Critérios</Label>
              <Textarea
                id="tp-criteria"
                rows={3}
                value={criteria}
                onChange={(e) => setCriteria(e.target.value)}
                placeholder="Ex.: nota ≥ 4 nos últimos 2 ciclos e quadrante 9 no Nine Box"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving || !name.trim()}>
              {saving ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
