import { WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { RealtimeChannelStatus } from "@/lib/realtime";
import { ChannelRow } from "./ChannelRow";

interface ChannelsCardProps {
  channels: RealtimeChannelStatus[];
  sorted: RealtimeChannelStatus[];
  tick: number;
}

export function ChannelsCard({ channels, sorted, tick }: ChannelsCardProps) {
  return (
    <Card className="shadow-card overflow-hidden">
      <CardHeader className="bg-muted/10 border-b">
        <div className="flex items-center gap-2">
          <CardTitle className="text-lg">Canais Ativos</CardTitle>
          <Badge variant="outline" className="font-mono text-overline py-0">
            {channels.length}
          </Badge>
        </div>
        <CardDescription>Monitoramento individual das conexões por módulo.</CardDescription>
      </CardHeader>
      <CardContent className="p-6">
        {channels.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <WifiOff className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium">Sem canais ativos</h3>
            <p className="text-sm text-muted-foreground">
              Abra outras páginas do sistema para que os canais realtime sejam abertos e apareçam aqui.
            </p>
          </div>
        ) : (
          <ul className="space-y-2" data-tick={tick}>
            {sorted.map((ch) => (
              <ChannelRow key={ch.name} channel={ch} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
