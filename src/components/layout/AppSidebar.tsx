import {
  PieChart, 
  LayoutDashboard, 
  ClipboardCheck, 
  Target, 
  TrendingUp, 
  Users, 
  MessageSquare, 
  BarChart3, 
  GraduationCap,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Star,
  CalendarClock,
  Activity,
  ExternalLink,
  Clock4,
  UserCircle,
  CalendarX,
  Crown,
  Sparkles
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { 
  Tooltip, 
  TooltipContent, 
  TooltipTrigger 
} from "@/components/ui/tooltip";

const menuItems = [
  { 
    title: "Dashboard", 
    url: "/", 
    icon: LayoutDashboard,
    description: "Visão geral"
  },
  { 
    title: "Plano de Carreira", 
    url: "/plano-carreira", 
    icon: TrendingUp,
    description: "Cargos e salários"
  },
  { 
    title: "PDI", 
    url: "/pdi", 
    icon: Target,
    description: "Plano de desenvolvimento"
  },
  { 
    title: "Avaliação de Desempenho", 
    url: "/avaliacao", 
    icon: ClipboardCheck,
    description: "Ciclos e avaliações"
  },
  { 
    title: "Sucessão e Talentos", 
    url: "/sucessao", 
    icon: Crown,
    description: "Cargos-chave e talent pools"
  },
  { 
    title: "Metas e OKRs", 
    url: "/metas", 
    icon: BarChart3,
    description: "Objetivos e resultados"
  },
  { 
    title: "1:1", 
    url: "/one-on-one", 
    icon: Users,
    description: "Reuniões individuais"
  },
  { 
    title: "Reconhecimento", 
    url: "/reconhecimento", 
    icon: Sparkles,
    description: "Elogios e valores"
  },
  { 
    title: "Feedback", 
    url: "/feedback", 
    icon: MessageSquare,
    description: "Feedback contínuo"
  },
  { 
    title: "Pesquisa de Clima", 
    url: "/clima", 
    icon: BarChart3,
    description: "Engajamento"
  },
  {
    title: "Treinamentos", 
    url: "/treinamentos", 
    icon: GraduationCap,
    description: "Cursos e trilhas"
  },
  {
    title: "Ponto Eletrônico",
    url: "/ponto",
    icon: Clock4,
    description: "Registro de jornada"
  },
  {
    title: "Agenda",
    url: "/agenda",
    icon: CalendarClock,
    description: "Treinamentos + 1:1"
  },
  {
    title: "Ausências",
    url: "/ausencias",
    icon: CalendarX,
    description: "Solicitações e aprovações"
  },
  {
    title: "Meu Perfil",
    url: "/meu-perfil",
    icon: UserCircle,
    description: "Dados pessoais e documentos"
  },
];

const bottomMenuItems = [
  { title: "Favoritos", url: "/configuracoes/favoritos", icon: Star },
  { title: "Status do Sistema", url: "/status", icon: Activity, role: "admin" },
  { title: "Configurações", url: "/configuracoes", icon: Settings },
];



const analyticsMenuItem = {
  title: "People Analytics",
  url: "/analytics",
  icon: PieChart,
  description: "Indicadores consolidados",
};

const reportMenuItem = {
  title: "Relatórios",
  url: "/relatorios/desenvolvimento",
  icon: BarChart3,
  description: "Treinamentos & PDI",
};

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function AppSidebar({ collapsed, onToggle }: AppSidebarProps) {
  const location = useLocation();
  const { profile, roles, signOut } = useAuth();
  const initials = (profile?.full_name ?? "?")
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const roleLabel = roles.includes("admin")
    ? "Administrador"
    : roles.includes("gestor")
    ? "Gestor"
    : "Colaborador";
  const canSeeReports = roles.includes("admin") || roles.includes("gestor");
  const mainNavItems = canSeeReports
    ? [...menuItems, analyticsMenuItem, reportMenuItem]
    : menuItems;
  const navItems = [
    ...mainNavItems,
    { 
      title: "Multiplique-se", 
      url: "https://multiplique-se.com",
      icon: ExternalLink,
      description: "Treinamentos Externos",
      external: true
    }
  ];

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  return (
    <aside 
      className={cn(
        "h-screen flex flex-col gradient-sidebar border-r border-sidebar-border transition-all duration-300 ease-in-out fixed left-0 top-0 z-40",
        collapsed ? "w-[72px]" : "w-[280px]"
      )}
    >
      {/* Logo */}
      <div className={cn(
        "h-16 flex items-center border-b border-sidebar-border px-4",
        collapsed ? "justify-center" : "justify-between"
      )}>
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-glow">
              <span className="text-lg font-bold text-primary-foreground">R</span>
            </div>
            <div>
              <h1 className="font-bold text-sidebar-foreground text-lg leading-none">
                RH<span className="text-sidebar-primary">360</span>
              </h1>
              <p className="text-overline text-sidebar-muted">Gestão de Pessoas</p>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-glow">
            <span className="text-lg font-bold text-primary-foreground">R</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav id="app-sidebar-nav" aria-label="Navegação principal" className="flex-1 overflow-y-auto scrollbar-thin py-4 px-3">
        <div className="space-y-1">
          {navItems.map((item) => (
            <Tooltip key={item.url} delayDuration={0}>
              <TooltipTrigger asChild>
                {('external' in item && item.external) ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-300 group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar-background text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:translate-x-1",
                      collapsed && "justify-center px-0 hover:translate-x-0 scale-100"
                    )}
                  >
                    <item.icon className="h-5 w-5 flex-shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:rotate-[5deg]" />
                    {!collapsed && (
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{item.title}</span>
                        <span className="text-overline leading-tight text-sidebar-muted">
                          {item.description}
                        </span>
                      </div>
                    )}
                  </a>
                ) : (
                  <NavLink
                    to={item.url}
                    onClick={() => {
                      if ('vibrate' in navigator) navigator.vibrate(5);
                    }}
                    aria-current={isActive(item.url) ? "page" : undefined}
                    aria-label={item.title}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-300 group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar-background",
                      isActive(item.url)
                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-glow scale-[1.02] translate-x-1"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:translate-x-1",
                      collapsed && "justify-center px-0 hover:translate-x-0 scale-100"
                    )}
                  >
                    <item.icon className={cn(
                      "h-5 w-5 flex-shrink-0 transition-all duration-300 group-hover:scale-110 group-hover:rotate-[5deg]",
                      isActive(item.url) && "drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]"
                    )} />
                    {!collapsed && (
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{item.title}</span>
                        <span className={cn(
                          "text-overline leading-tight",
                          isActive(item.url) 
                            ? "text-sidebar-primary-foreground/70" 
                            : "text-sidebar-muted"
                        )}>
                          {item.description}
                        </span>
                      </div>
                    )}
                    {isActive(item.url) && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-sidebar-primary-foreground" />
                    )}
                  </NavLink>
                )}
              </TooltipTrigger>
              {collapsed && (
                <TooltipContent side="right" className="flex flex-col">
                  <span className="font-medium">{item.title}</span>
                  <span className="text-xs text-muted-foreground">{item.description}</span>
                </TooltipContent>
              )}
            </Tooltip>
          ))}
        </div>
      </nav>

      {/* Bottom section */}
      <div className="border-t border-sidebar-border p-3 space-y-2">
        {bottomMenuItems
          .filter(item => !('role' in item) || (item.role === 'admin' && roles.includes('admin')))
          .map((item) => (
          <Tooltip key={item.url} delayDuration={0}>
            <TooltipTrigger asChild>
              <NavLink
                to={item.url}
                aria-current={isActive(item.url) ? "page" : undefined}
                aria-label={item.title}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar-background",
                  isActive(item.url)
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  collapsed && "justify-center px-0"
                )}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span className="text-sm font-medium">{item.title}</span>}
              </NavLink>
            </TooltipTrigger>
            {collapsed && (
              <TooltipContent side="right">{item.title}</TooltipContent>
            )}
          </Tooltip>
        ))}


        {/* User profile — wrapped in tooltip for consistent header pattern.
            Always shows full name + role on hover, including when expanded. */}
        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>
            <div
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-accent/50",
                collapsed && "justify-center px-2 cursor-default",
              )}
              role="group"
              aria-label={
                profile?.full_name
                  ? `Usuário: ${profile.full_name}${roleLabel ? ` · ${roleLabel}` : ""}`
                  : "Perfil do usuário"
              }
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={profile?.avatar_url ?? ""} />
                <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs">
                  {initials || "?"}
                </AvatarFallback>
              </Avatar>
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-sidebar-foreground truncate">
                    {profile?.full_name ?? "Carregando..."}
                  </p>
                  <p className="text-overline text-sidebar-muted truncate">
                    {roleLabel}
                  </p>
                </div>
              )}
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p className="font-medium">{profile?.full_name ?? "Carregando..."}</p>
            {roleLabel && (
              <p className="text-xs text-muted-foreground">{roleLabel}</p>
            )}
          </TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              onClick={() => signOut()}
              aria-label="Sair da conta"
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground justify-start",
                collapsed && "justify-center px-0",
              )}
            >
              <LogOut className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span className="text-sm font-medium">Sair</span>}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p className="font-medium">Sair da conta</p>
            <p className="text-xs text-muted-foreground">Encerra a sessão atual</p>
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Collapse toggle */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onToggle}
        aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
        aria-expanded={!collapsed}
        aria-controls="app-sidebar-nav"
        className={cn(
          "absolute -right-3 top-20 h-6 w-6 rounded-full border bg-background shadow-md hover:bg-accent transition-all",
          "text-foreground hover:text-foreground"
        )}
      >
        {collapsed ? (
          <ChevronRight className="h-3 w-3" />
        ) : (
          <ChevronLeft className="h-3 w-3" />
        )}
      </Button>
    </aside>
  );
}
