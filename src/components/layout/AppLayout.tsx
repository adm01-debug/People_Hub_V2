import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { pageVariants, pageTransition } from "@/lib/animations";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { MobileNav } from "./MobileNav";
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
  const navigate = useNavigate();
  const location = useLocation();

  useHighContrastShortcut();
  useRealtimeInstabilityToast();

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Mobile Swipe-to-Back Implementation
  useEffect(() => {
    let touchStartX = 0;
    let touchEndX = 0;

    const handleTouchStart = (e: TouchEvent) => {
      touchStartX = e.changedTouches[0].screenX;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      touchEndX = e.changedTouches[0].screenX;
      handleSwipe();
    };

    const handleSwipe = () => {
      // Threshold: 100px swipe from left edge (within first 60px of screen)
      const swipeDistance = touchEndX - touchStartX;
      if (swipeDistance > 80 && touchStartX < 60) {
        // Exclude specific paths where back might be dangerous or unnecessary
        if (location.pathname !== "/" && location.pathname !== "/dashboard" && location.pathname !== "/auth") {
          // Visual/Haptic feedback before navigation
          if ('vibrate' in navigator) navigator.vibrate(10);
          navigate(-1);
        }
      }
    };

    window.addEventListener("touchstart", handleTouchStart);
    window.addEventListener("touchend", handleTouchEnd);
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [navigate, location.pathname]);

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
          className="fixed inset-0 z-30 bg-foreground/50 md:hidden animate-in fade-in"
        />
      )}

      {/* Main content shifted by sidebar width on desktop only */}
      <div
        className={cn(
          "flex flex-col min-h-screen transition-all duration-300 pb-16 md:pb-0",
          sidebarCollapsed ? "md:ml-[72px]" : "md:ml-[280px]",
        )}
      >
        <AppHeader
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setMobileOpen(true)}
        />
        <main id="main-content" tabIndex={-1} className="flex-1 overflow-x-hidden overflow-y-auto focus:outline-none scroll-smooth">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial="initial"
              animate="animate"
              exit="exit"
              variants={pageVariants}
              transition={pageTransition}
              className="p-4 md:p-6 min-h-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      
      {/* Mobile Bottom Navigation — visible on mobile only */}
      <MobileNav onMenuClick={() => setMobileOpen(true)} />

      {/* Accessibility fallback: always-visible high contrast toggle for users
          who cannot use the Alt+Shift+H keyboard shortcut. */}
      <HighContrastFab />
    </div>
    </KeyboardShortcutsProvider>
  );
}
