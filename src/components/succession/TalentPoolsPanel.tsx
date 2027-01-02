import { useEffect, useState } from "react";
import { AlertTriangle, Plus, Sparkles, Trash2, Pencil, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import {
  SUCCESSION_TEXT_LIMIT_MESSAGE,
  SUCCESSION_TEXT_MAX,
  type PersonOption,
  type TalentPool,
  type TalentPoolMember,
} from "@/hooks/useSuccession";

interface Props {
  pools: TalentPool[];
  poolsLoading: boolean;
  selectedPoolId: string | null;
  onSelectPool: (id: string | null) => void;
  members: TalentPoolMember[];
  membersLoading: boolean;
  people: PersonOption[];
  poolsError?: boolean;
  membersError?: boolean;
  peopleError?: boolean;
  onRetry?: () => void;
  canManage: boolean;
  onSavePool: (
    input: { name: string; description: string | null; color: string; criteria: string | null },
    id?: string,
  ) => Promise<boolean>;
  onDeletePool: (id: string) => void | Promise<boolean>;
  onAddMember: (poolId: string, userId: string, notes: string | null) => Promise<boolean>;
  onRemoveMember: (id: string) => void | Promise<boolean>;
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
  poolsError = false,
  membersError = false,
  peopleError = false,
  onRetry,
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
  const [tooLong, setTooLong] = useState<{
    name?: boolean;
    description?: boolean;
    criteria?: boolean;
  }>({});
  const [memberId, setMemberId] = useState("");
  const [adding, setAdding] = useState(false);
  const [poolToDelete, setPoolToDelete] = useState<TalentPool | null>(null);
  const [deletingPool, setDeletingPool] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<TalentPoolMember | null>(null);
  const [removingMember, setRemovingMember] = useState(false);

  useEffect(() => {
    if (!formOpen) return;
    setName(editing?.name ?? "");
    setDescription(editing?.description ?? "");
    setCriteria(editing?.criteria ?? "");
    setTooLong({});
  }, [formOpen, editing]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    if (saving) return;
    const invalid = {
      name: name.trim().length > SUCCESSION_TEXT_MAX,
      description: description.trim().length > SUCCESSION_TEXT_MAX,
      criteria: criteria.trim().length > SUCCESSION_TEXT_MAX,
    };
    if (invalid.name || invalid.description || invalid.criteria) {
      setTooLong(invalid);
      return;
    }
    setTooLong({});
    setSaving(true);
    try {
      const ok = await onSavePool(
        {
          name: name.trim(),
          description: description.trim() || null,
          color: editing?.color ?? "primary",
          criteria: criteria.trim() || null,
        },
        editing?.id,
      );
      if (ok) setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedPoolId || !memberId || adding || peopleError) return;
    setAdding(true);
    try {
      const ok = await onAddMember(selectedPoolId, memberId, null);
      if (ok) setMemberId("");
    } finally {
      setAdding(false);
    }
  };

  const handleConfirmDeletePool = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!poolToDelete || deletingPool) return;
    const target = poolToDelete;
    setDeletingPool(true);
    try {
      const ok = await onDeletePool(target.id);
      if (ok !== false) {
        if (target.id === selectedPoolId) onSelectPool(null);
        setPoolToDelete(null);
      }
    } catch {
      toast.error("Erro ao excluir grupo", {
        description: "Não foi possível excluir o grupo agora. Tente novamente.",
      });
    } finally {
      setDeletingPool(false);
    }
  };

  const handleConfirmRemoveMember = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!memberToRemove || removingMember) return;
    const target = memberToRemove;
    setRemovingMember(true);
    try {
      const ok = await onRemoveMember(target.id);
      if (ok !== false) setMemberToRemove(null);
    } catch {
      toast.error("Erro ao remover integrante", {
        description: "Não foi possível remover o integrante agora. Tente novamente.",
      });
    } finally {
      setRemovingMember(false);
    }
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
        {canManage && !poolsError && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Novo grupo
          </Button>
        )}
      </div>

      {poolsError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Não foi possível carregar os grupos de talentos"
          description="Verifique sua conexão e tente novamente. Nenhum dado foi alterado."
          cta={onRetry ? "Tentar novamente" : undefined}
          onAction={onRetry}
        />
      ) : pools.length === 0 ? (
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
                {p.criteria && (
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {p.criteria}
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
                        setPoolToDelete(p);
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

            {canManage && peopleError && (
              <p className="text-xs text-destructive">
                Não foi possível carregar a lista de pessoas. Recarregue a
                página para tentar novamente.
              </p>
            )}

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
                  disabled={!memberId || adding || peopleError}
                  onClick={handleAddMember}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  {adding ? "Adicionando…" : "Adicionar"}
                </Button>
              </div>
            )}

            {membersError ? (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-md border border-destructive/40 p-3 text-sm"
              >
                <span className="text-destructive">
                  Não foi possível carregar os integrantes deste grupo. Nenhum
                  dado foi alterado.
                </span>
                {onRetry && (
                  <Button variant="outline" size="sm" onClick={onRetry}>
                    Tentar novamente
                  </Button>
                )}
              </div>
            ) : membersLoading ? (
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
                        onClick={() => setMemberToRemove(m)}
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
                onChange={(e) => {
                  setName(e.target.value);
                  setTooLong((prev) => ({ ...prev, name: false }));
                }}
                placeholder="Ex.: Alto Potencial"
                maxLength={SUCCESSION_TEXT_MAX}
                aria-invalid={tooLong.name || undefined}
                aria-describedby={tooLong.name ? "tp-name-error" : "tp-name-help"}
              />
              <p
                id={tooLong.name ? "tp-name-error" : "tp-name-help"}
                role={tooLong.name ? "alert" : undefined}
                className={
                  tooLong.name ? "text-xs text-destructive" : "text-xs text-muted-foreground"
                }
              >
                {tooLong.name
                  ? SUCCESSION_TEXT_LIMIT_MESSAGE
                  : `${name.trim().length}/${SUCCESSION_TEXT_MAX} caracteres`}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-desc">Descrição</Label>
              <Textarea
                id="tp-desc"
                rows={2}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setTooLong((prev) => ({ ...prev, description: false }));
                }}
                maxLength={SUCCESSION_TEXT_MAX}
                aria-invalid={tooLong.description || undefined}
                aria-describedby={tooLong.description ? "tp-desc-error" : "tp-desc-help"}
              />
              <p
                id={tooLong.description ? "tp-desc-error" : "tp-desc-help"}
                role={tooLong.description ? "alert" : undefined}
                className={
                  tooLong.description ? "text-xs text-destructive" : "text-xs text-muted-foreground"
                }
              >
                {tooLong.description
                  ? SUCCESSION_TEXT_LIMIT_MESSAGE
                  : `${description.trim().length}/${SUCCESSION_TEXT_MAX} caracteres`}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-criteria">Critérios</Label>
              <Textarea
                id="tp-criteria"
                rows={3}
                value={criteria}
                onChange={(e) => {
                  setCriteria(e.target.value);
                  setTooLong((prev) => ({ ...prev, criteria: false }));
                }}
                placeholder="Ex.: nota ≥ 4 nos últimos 2 ciclos e quadrante 9 no Nine Box"
                maxLength={SUCCESSION_TEXT_MAX}
                aria-invalid={tooLong.criteria || undefined}
                aria-describedby={tooLong.criteria ? "tp-criteria-error" : "tp-criteria-help"}
              />
              <p
                id={tooLong.criteria ? "tp-criteria-error" : "tp-criteria-help"}
                role={tooLong.criteria ? "alert" : undefined}
                className={
                  tooLong.criteria ? "text-xs text-destructive" : "text-xs text-muted-foreground"
                }
              >
                {tooLong.criteria
                  ? SUCCESSION_TEXT_LIMIT_MESSAGE
                  : `${criteria.trim().length}/${SUCCESSION_TEXT_MAX} caracteres`}
              </p>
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

      <AlertDialog
        open={poolToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deletingPool) setPoolToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir grupo de talentos?</AlertDialogTitle>
            <AlertDialogDescription>
              {poolToDelete ? `O grupo "${poolToDelete.name}" e os integrantes nele serão excluídos.` : ""} Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingPool}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className={cn(buttonVariants({ variant: "destructive" }))}
              disabled={deletingPool}
              onClick={handleConfirmDeletePool}
            >
              {deletingPool ? "Excluindo…" : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={memberToRemove !== null}
        onOpenChange={(open) => {
          if (!open && !removingMember) setMemberToRemove(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover integrante?</AlertDialogTitle>
            <AlertDialogDescription>
              {memberToRemove ? `"${memberToRemove.userName}" sairá deste grupo de talentos.` : ""} Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removingMember}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className={cn(buttonVariants({ variant: "destructive" }))}
              disabled={removingMember}
              onClick={handleConfirmRemoveMember}
            >
              {removingMember ? "Removendo…" : "Remover"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
