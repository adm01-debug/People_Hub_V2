import { Building, ArrowRight, Plug, Flag } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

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

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Organização
          </CardTitle>
          <CardDescription>Configurações globais da organização (apenas administradores)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Nome da Empresa</label>
            <Input defaultValue="Empresa LTDA" disabled={!isAdmin} className={!isAdmin ? "bg-muted cursor-not-allowed" : ""} />
          </div>
          {isAdmin && (
            <div className="flex justify-end">
              <Button className="gradient-primary" onClick={() => toast.info("Configuração de organização em breve!")}>Salvar Organização</Button>
            </div>
          )}
          {!isAdmin && (
            <p className="text-xs text-muted-foreground italic">Somente administradores podem alterar os dados da organização.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
