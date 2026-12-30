import { Eye } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useThemeContext";

export function AccessibilityTab() {
  const { highContrast, toggleHighContrast } = useTheme();

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Eye className="h-5 w-5" />
          Acessibilidade
        </CardTitle>
        <CardDescription>
          Ajustes visuais para melhor legibilidade e conforto.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start justify-between gap-4 p-4 rounded-lg border bg-card hover:bg-muted/5 transition-all">
          <div className="space-y-1">
            <p className="font-medium text-sm">Modo de alto contraste</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Aplica cores com contraste AAA (7:1) em todos os textos para melhor
              legibilidade. Pode ser combinado com o tema claro ou escuro. Atalho:{" "}
              <kbd className="px-1.5 py-0.5 rounded border bg-muted text-overline font-mono">Alt+Shift+H</kbd>.
            </p>
            <div className="flex items-center gap-1.5 pt-2">
              <div className={cn(
                "h-2 w-2 rounded-full",
                highContrast ? "bg-success" : "bg-muted-foreground/30"
              )} />
              <p className="text-overline font-bold uppercase tracking-wider text-muted-foreground">
                {highContrast ? "Ativado" : "Desativado"}
              </p>
            </div>
          </div>
          <Switch
            checked={highContrast}
            onCheckedChange={toggleHighContrast}
            aria-label="Alternar modo de alto contraste"
          />
        </div>
      </CardContent>
    </Card>
  );
}
