import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { pageVariants, pageTransition } from "@/lib/animations";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { KeyboardShortcutsProvider } from "./KeyboardShortcutsDialog";
import { cn } from "@/lib/utils";
import { useHighContrastShortcut } from "@/hooks/useHighContrastShortcut";
import { useRealtimeInstabilityToast } from "@/hooks/useRealtimeInstabilityToast";
import { HighContrastFab } from "@/components/a11y/HighContrastFab";

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useHighContrastShortcut();
  useRealtimeInstabilityToast();

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <KeyboardShortcutsProvider>
    <div className="min-h-screen bg-background">
      {/* Skip-to-content link — visible on focus only (a11y) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-md focus:bg-primary focus:text-primary-foreground focus:shadow-lg"
      >
        Pular para o conteúdo principal
      </a>
      {/* Sidebar — hidden off-canvas on mobile, slides in when mobileOpen */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 transition-transform duration-300 md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        )}
      >
        <AppSidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 md:hidden animate-in fade-in"
        />
      )}

      {/* Main content shifted by sidebar width on desktop only */}
      <div
        className={cn(
          "flex flex-col min-h-screen transition-all duration-300",
          sidebarCollapsed ? "md:ml-[72px]" : "md:ml-[280px]",
        )}
      >
        <AppHeader
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setMobileOpen(true)}
        />
        <main id="main-content" tabIndex={-1} className="flex-1 overflow-auto focus:outline-none">
          <motion.div
            key={location.pathname}
            initial="initial"
            animate="animate"
            exit="exit"
            variants={pageVariants}
            transition={pageTransition}
            className="p-4 md:p-6"
          >
            {children}
          </motion.div>
        </main>
      </div>
      {/* Accessibility fallback: always-visible high contrast toggle for users
          who cannot use the Alt+Shift+H keyboard shortcut. */}
      <HighContrastFab />
    </div>
    </KeyboardShortcutsProvider>
  );
}
