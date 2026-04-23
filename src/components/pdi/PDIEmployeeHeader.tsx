import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { PDIEmployeeProfile } from "@/hooks/usePDIByEmployee";

interface Props {
  profile: PDIEmployeeProfile | null;
  fallbackName?: string;
  action?: React.ReactNode;
}

/**
 * Header for the per-employee PDI page: back link + identity block.
 * The H1 is the page's accessible title.
 */
export function PDIEmployeeHeader({ profile, fallbackName, action }: Props) {
  const name = profile?.full_name || fallbackName || "Colaborador";
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/pdi">
          <ArrowLeft className="h-4 w-4 mr-1" aria-hidden="true" />
          Voltar para PDIs
        </Link>
      </Button>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt="" />}
            <AvatarFallback className="bg-primary text-primary-foreground text-lg">
              {initials || "?"}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {name} — Plano de Desenvolvimento
            </h1>
            {profile?.job_title && (
              <p className="text-muted-foreground">{profile.job_title}</p>
            )}
          </div>
        </div>
        {action}
      </div>
    </div>
  );
}
