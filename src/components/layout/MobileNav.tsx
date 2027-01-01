import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  Target, 
  MessageSquare, 
  Menu as MenuIcon,
  ArrowLeft,
  Clock4,
  FileText
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { 
    label: "Início", 
    url: "/", 
    icon: LayoutDashboard 
  },
  {
    label: "Ponto",
    url: "/ponto",
    icon: Clock4
  },
  {
    label: "Atestados",
    url: "/atestados",
    icon: FileText
  },
  { 
    label: "Metas", 
    url: "/metas", 
    icon: Target 
  },
  { 
    label: "Feedback", 
    url: "/feedback", 
    icon: MessageSquare 
  },
];

interface MobileNavProps {
  onMenuClick: () => void;
}

export function MobileNav({ onMenuClick }: MobileNavProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (path: string) => {
    if (location.pathname === path) return;
    if ('vibrate' in navigator) navigator.vibrate(5);
  };

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/" || location.pathname === "/dashboard";
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/80 backdrop-blur-lg border-t border-border/50 px-2 pb-safe-offset-2">
      <div className="flex items-center justify-around h-16 max-w-md mx-auto">
        {location.pathname !== "/" && location.pathname !== "/dashboard" && (
          <button
            onClick={() => {
              if ('vibrate' in navigator) navigator.vibrate(10);
              navigate(-1);
            }}
            className="flex flex-col items-center justify-center gap-1 w-16 h-full text-muted-foreground hover:text-foreground transition-all duration-300"
            aria-label="Voltar"
          >
            <div className="p-1.5 rounded-xl">
              <ArrowLeft className="h-5 w-5" />
            </div>
            <span className="text-overline font-medium leading-none">Voltar</span>
          </button>
        )}

        {items.map((item) => (
          <NavLink
            key={item.url}
            to={item.url}
            onClick={() => handleNavClick(item.url)}
            className={() => cn(
              "flex flex-col items-center justify-center gap-1 w-16 h-full transition-all duration-300 relative",
              isActive(item.url) 
                ? "text-primary" 
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <div className={cn(
              "p-1.5 rounded-xl transition-all duration-300",
              isActive(item.url) && "bg-primary/15 shadow-[0_0_20px_rgba(var(--primary),0.3)]"
            )}>
              <item.icon className={cn(
                "h-5 w-5 transition-transform duration-300",
                isActive(item.url) && "scale-110"
              )} />
            </div>
            <span className="text-overline font-medium leading-none">
              {item.label}
            </span>
            {isActive(item.url) && (
              <div className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-8 h-[2px] bg-primary rounded-full shadow-[0_0_8px_rgba(var(--primary),1)]" />
            )}
          </NavLink>
        ))}
        
        <button
          onClick={onMenuClick}
          className="flex flex-col items-center justify-center gap-1 w-16 h-full text-muted-foreground hover:text-foreground transition-all duration-300"
          aria-label="Abrir menu"
        >
          <div className="p-1.5 rounded-xl">
            <MenuIcon className="h-5 w-5" />
          </div>
          <span className="text-overline font-medium leading-none">Menu</span>
        </button>
      </div>
    </nav>
  );
}
