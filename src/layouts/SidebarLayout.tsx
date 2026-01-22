import React from "react";
import DragWindowRegion from "@/components/DragWindowRegion";
import SidebarNav from "@/components/SidebarNav";
import { useTranslation } from "react-i18next";
import { useSidebarState } from "@/hooks/use-sidebar-state";
import { cn } from "@/utils/tailwind";

/**
 * Alternative layout using a collapsible sidebar instead of top navbar.
 * Provides more vertical space and better organization for apps with many routes.
 *
 * Features:
 * - Collapsible sidebar with smooth animations
 * - State persistence (remembers collapsed/expanded state)
 * - Tooltips when collapsed for navigation labels
 * - Custom drag region for window title bar
 */
export default function SidebarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { isCollapsed, toggle } = useSidebarState();

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Window drag region (title bar) - full width */}
      <div className="flex-shrink-0">
        <DragWindowRegion title={t("appName")} />
      </div>

      {/* Main layout with sidebar and content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar navigation */}
        <SidebarNav isCollapsed={isCollapsed} onToggle={toggle} />

        {/* Main content area */}
        <main
          className={cn(
            "flex-1 overflow-hidden transition-all duration-300 ease-in-out"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
