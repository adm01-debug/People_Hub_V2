import {
  MessageSquare,
  Target,
  CalendarPlus,
  Sparkles,
  BookPlus,
  ClipboardList,
  Settings2,
  type LucideIcon,
} from "lucide-react";
import { CommandGroup, CommandItem } from "@/components/ui/command";
import type { PinnableItem } from "./types";

export type QuickCommand = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  path: string;
  keywords: string;
};

export const QUICK_COMMANDS: QuickCommand[] = [
  {
    id: "new-feedback",
    label: "Criar feedback",
    description: "Envie um novo feedback",
    icon: MessageSquare,
    path: "/feedback?action=new",
    keywords: "feedback novo criar enviar elogio construtivo",
  },
  {
    id: "new-objective",
    label: "Criar objetivo",
    description: "Defina um novo OKR",
    icon: Target,
    path: "/metas?action=new",
    keywords: "objetivo meta okr novo criar",
  },
  {
    id: "new-1on1",
    label: "Agendar 1:1",
    description: "Marque uma reunião com seu liderado",
    icon: CalendarPlus,
    path: "/one-on-one?action=new",
    keywords: "1:1 one on one reunião agendar marcar",
  },
  {
    id: "new-pdi",
    label: "Novo PDI",
    description: "Plano de Desenvolvimento Individual",
    icon: Sparkles,
    path: "/pdi?action=new",
    keywords: "pdi plano desenvolvimento individual novo",
  },
  {
    id: "new-training",
    label: "Registrar treinamento",
    description: "Adicione um curso ao catálogo",
    icon: BookPlus,
    path: "/treinamentos?action=new",
    keywords: "treinamento curso trilha workshop novo registrar",
  },
  {
    id: "new-survey",
    label: "Nova pesquisa de clima",
    description: "Crie um rascunho de pesquisa",
    icon: ClipboardList,
    path: "/clima?action=new",
    keywords: "clima pesquisa survey enps novo criar",
  },
  {
    id: "manage-pinned",
    label: "Gerenciar fixados",
    description: "Reordenar, remover ou limpar pesquisas fixadas",
    icon: Settings2,
    path: "/configuracoes/favoritos",
    keywords: "fixados favoritos gerenciar remover reordenar limpar pin",
  },
];

interface QuickCommandsListProps {
  onSelect: (item: PinnableItem) => void;
}

export function QuickCommandsList({ onSelect }: QuickCommandsListProps) {
  return (
    <CommandGroup heading="Comandos">
      {QUICK_COMMANDS.map((cmd) => {
        const Icon = cmd.icon;
        return (
          <CommandItem
            key={cmd.id}
            value={`> ${cmd.label} ${cmd.keywords}`}
            onSelect={() =>
              onSelect({
                id: cmd.id,
                kind: "command",
                label: cmd.label,
                sublabel: cmd.description,
                path: cmd.path,
              })
            }
          >
            <Icon className="text-primary" />
            <div className="flex flex-col min-w-0">
              <span className="truncate text-sm">{cmd.label}</span>
              <span className="truncate text-xs text-muted-foreground">{cmd.description}</span>
            </div>
          </CommandItem>
        );
      })}
    </CommandGroup>
  );
}
