import { Sun, Moon, Menu, Monitor, Check, Eye, EyeOff, Keyboard, Home, ChevronRight, ArrowLeft, MoreHorizontal } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { NotificationsBell } from "@/components/notifications";
import { RealtimeStatusDot } from "@/components/layout/RealtimeStatusDot";
import { RealtimeDebugToggle } from "@/components/layout/RealtimeDebugToggle";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { useKeyboardShortcutsDialog } from "@/components/layout/keyboard-shortcuts-context";
import { HEADER_TOOLTIPS, THEME_LABELS } from "@/components/layout/header-tooltips";
import { useTheme } from "@/hooks/useThemeContext";
import { useAnnounce } from "@/hooks/useAnnounce";
import { cn } from "@/lib/utils";

interface AppHeaderProps {
  sidebarCollapsed: boolean;
  onToggleSidebar?: () => void;
}

export function AppHeader({ onToggleSidebar }: AppHeaderProps) {
  const { theme, resolvedTheme, setTheme, highContrast, toggleHighContrast } = useTheme();
  const announce = useAnnounce();
  const location = useLocation();
  const { setOpen: setShortcutsOpen } = useKeyboardShortcutsDialog();
  const navigate = useNavigate();
  const isDark = resolvedTheme === "dark";

  const handleToggleHighContrast = () => {
    toggleHighContrast();
    announce(`Alto contraste ${!highContrast ? "ativado" : "desativado"}`, "assertive");
  };

  const getBreadcrumbs = () => {
    const paths = location.pathname.split("/").filter(Boolean);
    if (paths.length === 0) return [{ label: "Início", path: "/" }];
    
    const breadcrumbs = [{ label: "Início", path: "/" }];
    let currentPath = "";
    
    const labelMap: Record<string, string> = {
      "avaliacao": "Avaliações",
      "metas": "Metas",
      "pdi": "PDI",
      "one-on-one": "1:1",
      "feedback": "Feedback",
      "clima": "Pesquisa de Clima",
      "treinamentos": "Treinamentos",
      "agenda": "Agenda",
      "relatorios": "Relatórios",
      "desenvolvimento": "Desenvolvimento",
      "configuracoes": "Configurações",
      "favoritos": "Favoritos",
      "status": "Status",
      "notificacoes": "Notificações",
      "historico": "Histórico",
      "meu-perfil": "Meu Perfil",
      "ausencias": "Ausências",
      "sucessao": "Sucessão",
      "analytics": "People Analytics",
      "reconhecimento": "Reconhecimento",
      "ponto": "Ponto",
      "plano-carreira": "Plano de Carreira",
      "admin": "Administração",
      "integracoes": "Integrações",
      "feature-flags": "Feature Flags",
      "organizacao": "Organização",
      "visao-geral": "Visão Geral",
      "employee": "Colaborador",
      "ajuda": "Ajuda",
      "demo": "Demonstração",
      "realtime-status": "Status em Tempo Real",
      "realtime": "Tempo Real"
    };

    paths.forEach((p, _i) => {
      currentPath += `/${p}`;
      // Skip IDs and UUIDs
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p) || /^\d+$/.test(p)) return;
      
      breadcrumbs.push({
        label: labelMap[p] || p.charAt(0).toUpperCase() + p.slice(1),
        path: currentPath
      });
    });

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  // Strings centralizadas em header-tooltips.ts para facilitar i18n/manutenção.
  const themeLabel = THEME_LABELS[theme as keyof typeof THEME_LABELS] ?? THEME_LABELS.system;
  const shortcutsCopy = HEADER_TOOLTIPS.keyboardShortcuts();
  const hcCopy = HEADER_TOOLTIPS.highContrast(highContrast);
  const themeCopy = HEADER_TOOLTIPS.theme(themeLabel);

  const items: Array<{ value: "light" | "dark" | "system"; label: string; Icon: typeof Sun }> = [
    { value: "light", label: "Claro", Icon: Sun },
    { value: "dark", label: "Escuro", Icon: Moon },
    { value: "system", label: "Sistema", Icon: Monitor },
  ];

  return (
    <header
      className={cn(
        "h-16 border-b bg-card/80 backdrop-blur-sm flex items-center justify-between gap-2 px-4 md:px-6 sticky top-0 z-30",
      )}
    >
      {/* Navigation Controls */}
      <div className="flex items-center gap-2">
        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="md:hidden shrink-0"
            aria-label="Abrir menu de navegação"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}

        {/* Smart Back Button - Desktop and Mobile */}
        {location.pathname !== "/" && location.pathname !== "/dashboard" && (
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <motion.div
                initial={{ opacity: 0, scale: 0.8, x: -10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                whileHover={{ x: -2 }}
                whileTap={{ scale: 0.9 }}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if ('vibrate' in navigator) navigator.vibrate(10);
                    navigate(-1);
                  }}
                  className="shrink-0 hover:bg-primary/10 hover:text-primary transition-all duration-200"
                  aria-label="Voltar para a página anterior"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </motion.div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="flex flex-col gap-0.5">
              <p className="font-bold">Voltar</p>
              <p className="text-overline text-muted-foreground">Retornar à tela anterior</p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* Breadcrumbs - Responsive and Interactive */}
      <nav aria-label="Navegação estrutural" className="flex items-center gap-1.5 ml-2 mr-4 overflow-hidden">
        {/* Mobile: Only show last item if more than 2, or show all if 2 or fewer */}
        <div className="md:hidden flex items-center gap-1.5">
          {breadcrumbs.length > 2 && (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-primary/5">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  {breadcrumbs.slice(0, -1).map((bc) => (
                    <DropdownMenuItem key={bc.path} asChild>
                      <Link to={bc.path} className="flex items-center gap-2 w-full">
                        {bc.label === "Início" ? <Home className="h-3 w-3" /> : null}
                        <span>{bc.label}</span>
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <ChevronRight className="h-3 w-3 text-muted-foreground/30" />
            </>
          )}
          {breadcrumbs.length > 1 ? (
            <span className="text-xs font-semibold truncate max-w-[120px] bg-primary/5 text-primary px-2 py-0.5 rounded-full border border-primary/10">
              {breadcrumbs[breadcrumbs.length - 1].label}
            </span>
          ) : (
             <Link
                to="/"
                className="text-muted-foreground hover:text-primary transition-all duration-200 p-1.5 rounded-full hover:bg-primary/5"
                aria-label="Ir para o início"
              >
                <Home className="h-4 w-4" />
              </Link>
          )}
        </div>

        {/* Desktop: Show all items with refined interactive design */}
        <div className="hidden md:flex items-center gap-1">
          {breadcrumbs.map((bc, i) => (
            <div key={bc.path} className="flex items-center gap-1">
              {i === 0 ? (
                <Link
                  to={bc.path}
                  className="text-muted-foreground hover:text-primary transition-all duration-200 p-1.5 rounded-full hover:bg-primary/5 hover:shadow-sm"
                  aria-label="Ir para o início"
                >
                  <Home className="h-4 w-4" />
                </Link>
              ) : (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={bc.path}
                >
                  <Link
                    to={bc.path}
                    className={cn(
                      "text-xs font-medium transition-all duration-200 px-2 py-1 rounded-md whitespace-nowrap",
                      i === breadcrumbs.length - 1 
                        ? "text-primary bg-primary/10 font-bold cursor-default pointer-events-none border border-primary/20 shadow-sm" 
                        : "text-muted-foreground hover:text-primary hover:bg-primary/5 hover:translate-y-[-1px]"
                    )}
                    aria-current={i === breadcrumbs.length - 1 ? "page" : undefined}
                  >
                    {bc.label}
                  </Link>
                </motion.div>
              )}
              {i < breadcrumbs.length - 1 && (
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/30 mx-0.5" />
              )}
            </div>
          ))}
        </div>
      </nav>

      {/* Global search — grows to fill, collapses to icon on mobile */}
      <div className="flex-1 flex justify-start md:justify-end lg:justify-center">
        <GlobalSearch />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <RealtimeStatusDot />
        <RealtimeDebugToggle />
        <NotificationsBell />

        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShortcutsOpen(true)}
              aria-label={shortcutsCopy.ariaLabel}
              aria-keyshortcuts={shortcutsCopy.keyShortcut}
            >
              <Keyboard className="h-5 w-5" aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          {/* aria-hidden no conteúdo evita que Radix anuncie o tooltip via aria-describedby
              duplicando o que já está no aria-label do Button. SR usa aria-label; tooltip é apenas visual. */}
          <TooltipContent side="bottom" aria-hidden="true">
            <p className="font-medium">{shortcutsCopy.title}</p>
            <p className="text-xs text-muted-foreground">{shortcutsCopy.description}</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip delayDuration={200}>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggleHighContrast}
              aria-pressed={highContrast}
              aria-keyshortcuts={hcCopy.keyShortcut}
              aria-label={hcCopy.ariaLabel}
            >
              {highContrast ? (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" aria-hidden="true" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" aria-hidden="true">
            <p className="font-medium">{hcCopy.title}</p>
            <p className="text-xs text-muted-foreground">{hcCopy.description}</p>
          </TooltipContent>
        </Tooltip>

        <DropdownMenu>
          <Tooltip delayDuration={200}>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={themeCopy.ariaLabel}
                  aria-haspopup="menu"
                >
                  <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" aria-hidden="true" />
                  <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent side="bottom" aria-hidden="true">
              <p className="font-medium">{themeCopy.title}</p>
              <p className="text-xs text-muted-foreground">{themeCopy.description}</p>
            </TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="w-40">
            {items.map(({ value, label, Icon }) => {
              const active = theme === value;
              return (
                <DropdownMenuItem
                  key={value}
                  onClick={() => setTheme(value)}
                  className="cursor-pointer"
                  aria-checked={active}
                  role="menuitemradio"
                >
                  <Icon className="h-4 w-4 mr-2" />
                  <span className="flex-1">{label}</span>
                  {active && <Check className="h-4 w-4 ml-2 text-primary" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* keep isDark referenced for potential future use */}
        <span className="sr-only" aria-hidden="true">{isDark ? "Modo escuro ativo" : "Modo claro ativo"}</span>
      </div>
    </header>
  );
}
