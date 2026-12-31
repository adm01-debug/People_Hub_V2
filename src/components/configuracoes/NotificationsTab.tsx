import { Bell } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

export function NotificationsTab() {
  const settings = [
    { label: "Novas avaliações", desc: "Receber notificação quando houver novas avaliações" },
    { label: "Feedbacks recebidos", desc: "Notificar quando receber um feedback" },
    { label: "Lembretes de 1:1", desc: "Lembrar sobre reuniões agendadas" },
    { label: "Prazos de PDI", desc: "Alertar sobre prazos próximos" },
  ];

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notificações
        </CardTitle>
        <CardDescription>Ainda não é possível alterar estas preferências</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {settings.map((item) => (
          <div key={item.label} className="flex items-center justify-between p-4 rounded-lg border bg-card opacity-70">
            <div className="space-y-0.5">
              <p className="font-medium text-sm">{item.label}</p>
              <p className="text-xs text-muted-foreground">{item.desc}</p>
            </div>
            <Switch defaultChecked disabled aria-label={item.label} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
