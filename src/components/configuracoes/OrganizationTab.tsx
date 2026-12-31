import { useEffect, useMemo, useState } from "react";
import { Building, ArrowRight, Plug, Flag } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import {
  ORGANIZATION_SETTING_KEYS,
  ORGANIZATION_SETTING_LABELS,
  useOrganizationSettings,
  useUpdateOrganizationSettings,
} from "@/hooks/useOrganizationSettings";

export function OrganizationTab() {
  const { roles } = useAuth();
  const isAdmin = roles.includes("admin");

  return (
    <div className="space-y-4">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Estrutura Organizacional
          </CardTitle>
          <CardDescription>
            Gerencie departamentos, cargos, locais, tipos de vínculo e faixas salariais.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link to="/configuracoes/organizacao">
              Abrir estrutura organizacional
              <ArrowRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {isAdmin && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plug className="h-5 w-5" />
              Integrações & API
            </CardTitle>
            <CardDescription>
              Tokens de API, webhooks e definições de relatórios (apenas administradores).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/admin/integracoes">
                Abrir integrações
                <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {isAdmin && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5" />
              Funcionalidades
            </CardTitle>
            <CardDescription>
              Ative ou desative funcionalidades e defina o percentual de liberação (apenas administradores).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/admin/feature-flags">
                Gerenciar funcionalidades
                <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <OrganizationSettingsCard isAdmin={isAdmin} />
    </div>
  );
}

function OrganizationSettingsCard({ isAdmin }: { isAdmin: boolean }) {
  const { data, isLoading, isError, error } = useOrganizationSettings();
  const updateSettings = useUpdateOrganizationSettings();
  const [form, setForm] = useState<Record<string, string>>({});

  const settings = useMemo(() => data ?? {}, [data]);

  // Sincroniza o formulário quando os dados chegam (ou mudam após salvar).
  useEffect(() => {
    const next: Record<string, string> = {};
    for (const key of ORGANIZATION_SETTING_KEYS) {
      next[key] = settings[key]?.value ?? "";
    }
    setForm(next);
  }, [settings]);

  const isDirty = ORGANIZATION_SETTING_KEYS.some(
    (key) => (form[key] ?? "") !== (settings[key]?.value ?? ""),
  );

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building className="h-5 w-5" />
          Organização
        </CardTitle>
        <CardDescription>Configurações globais da organização (apenas administradores)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            {ORGANIZATION_SETTING_KEYS.map((key) => (
              <div key={key} className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        )}

        {isError && (
          <p className="text-sm text-destructive">
            Não foi possível carregar as configurações: {error?.message}
          </p>
        )}

        {!isLoading && !isError && (
          <div className="grid gap-4 sm:grid-cols-2">
            {ORGANIZATION_SETTING_KEYS.map((key) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`org-setting-${key}`}>{ORGANIZATION_SETTING_LABELS[key]}</Label>
                <Input
                  id={`org-setting-${key}`}
                  value={form[key] ?? ""}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, [key]: event.target.value }))
                  }
                  disabled={!isAdmin || updateSettings.isPending}
                  placeholder={isAdmin ? "" : "—"}
                  className={!isAdmin ? "bg-muted cursor-not-allowed" : ""}
                />
              </div>
            ))}
          </div>
        )}

        {isAdmin && !isLoading && !isError && (
          <div className="flex justify-end">
            <Button
              className="gradient-primary"
              disabled={updateSettings.isPending || !isDirty}
              onClick={() => updateSettings.mutate(form)}
            >
              {updateSettings.isPending ? "Salvando…" : "Salvar Organização"}
            </Button>
          </div>
        )}

        {!isAdmin && (
          <p className="text-xs text-muted-foreground italic">Somente administradores podem alterar os dados da organização.</p>
        )}
      </CardContent>
    </Card>
  );
}