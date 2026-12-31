import { useMemo, useState } from "react";
import { MessageCircleQuestion, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useDepartments } from "@/hooks/useOrganization";
import {
  useOpinionChannelMutations,
  useOpinionMessages,
  OPINION_STATUS_LABEL,
  type OpinionMessage,
  type OpinionMessageStatus,
} from "@/hooks/useOpinionChannel";
import { OpinionComposeForm } from "./OpinionComposeForm";
import { OpinionMessageCard } from "./OpinionMessageCard";

const STATUS_OPTIONS = [
  { value: "all", label: "Todos os status" },
  ...(Object.keys(OPINION_STATUS_LABEL) as OpinionMessageStatus[]).map((s) => ({
    value: s,
    label: OPINION_STATUS_LABEL[s],
  })),
];

export function OpinionChannelTab() {
  const { hasRole } = useAuth();
  // D22: só administradores (o papel de RH) moderam o canal; gestor não lê as opiniões do time.
  const canModerate = hasRole("admin");
  const [status, setStatus] = useState<OpinionMessageStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [composing, setComposing] = useState(false);
  const [target, setTarget] = useState<OpinionMessage | null>(null);

  const { messages, loading, error } = useOpinionMessages({ status, search });
  const { messages: allMessages } = useOpinionMessages({ status: "all" });

  const mine = useMemo(() => allMessages.filter((m) => m.is_mine), [allMessages]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground">
          {canModerate
            ? "As mensagens abaixo não identificam o autor em nenhuma hipótese."
            : "Você acompanha aqui as suas mensagens e as respostas do RH."}
        </p>
        <Button size="sm" className="ml-auto gap-1" onClick={() => setComposing(true)}>
          <Plus className="h-4 w-4" /> Nova mensagem
        </Button>
      </div>

      {canModerate && (
        <div className="flex flex-wrap gap-2">
          <NativeSelect
            aria-label="Filtrar por status"
            value={status}
            onValueChange={(v) => setStatus(v as OpinionMessageStatus | "all")}
            options={STATUS_OPTIONS}
            triggerClassName="w-[190px]"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar no texto das mensagens"
            className="w-[260px]"
            aria-label="Buscar mensagem"
          />
        </div>
      )}

      {error && (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : messages.length === 0 ? (
        <EmptyState
          illustration="inbox"
          icon={MessageCircleQuestion}
          title="Nenhuma mensagem por aqui"
          description={
            canModerate
              ? "Quando alguém usar o canal, a mensagem aparece aqui sem revelar a autoria."
              : "Você ainda não enviou nenhuma mensagem. Use o botão acima para começar."
          }
          onAction={() => setComposing(true)}
          cta="Escrever mensagem"
        />
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <OpinionMessageCard
              key={m.id}
              message={m}
              canModerate={canModerate}
              onConvert={canModerate ? setTarget : undefined}
            />
          ))}
        </div>
      )}

      <Dialog open={composing} onOpenChange={setComposing}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nova mensagem</DialogTitle>
            <DialogDescription>
              Canal anônimo: o RH lê o conteúdo, nunca o nome de quem escreveu.
            </DialogDescription>
          </DialogHeader>
          <OpinionComposeForm onSent={() => setComposing(false)} />
        </DialogContent>
      </Dialog>

      {target && <ConvertDialog message={target} onClose={() => setTarget(null)} mine={mine} />}
    </div>
  );
}

function ConvertDialog({
  message,
  onClose,
}: {
  message: OpinionMessage;
  onClose: () => void;
  mine: OpinionMessage[];
}) {
  const { data: departments = [] } = useDepartments();
  const { convertToPlan } = useOpinionChannelMutations();
  const [title, setTitle] = useState(
    message.category ? `Plano: ${message.category}` : "Plano de ação a partir do canal de opiniões",
  );
  const [departmentId, setDepartmentId] = useState("");

  const handleConfirm = () => {
    if (!title.trim()) return;
    convertToPlan.mutate(
      { messageId: message.id, title: title.trim(), departmentId: departmentId || null },
      { onSuccess: onClose },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Converter em plano de ação</DialogTitle>
          <DialogDescription>
            A mensagem vira a descrição do plano e fica marcada como convertida.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="convert-title">Título do plano</Label>
            <Input
              id="convert-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="convert-department">Departamento</Label>
            <NativeSelect
              id="convert-department"
              aria-label="Departamento do plano"
              value={departmentId}
              onValueChange={setDepartmentId}
              placeholder="Sem departamento"
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={!title.trim() || convertToPlan.isPending}>
            {convertToPlan.isPending ? "Convertendo..." : "Criar plano"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}