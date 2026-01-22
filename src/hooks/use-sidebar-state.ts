import { useState, useEffect, useCallback } from "react";

const SIDEBAR_COLLAPSED_KEY = "sidebar-collapsed";
const SIDEBAR_STATE_CHANGE_EVENT = "sidebar-state-change";

export interface SidebarState {
  isCollapsed: boolean;
  toggle: () => void;
  expand: () => void;
  collapse: () => void;
}

/**
 * Hook to manage sidebar collapsed/expanded state.
 * Persists state to localStorage and syncs across components.
 */
export function useSidebarState(): SidebarState {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return stored === "true";
  });

  const persistState = useCallback((collapsed: boolean) => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    // Dispatch custom event for other components to sync
    window.dispatchEvent(
      new CustomEvent(SIDEBAR_STATE_CHANGE_EVENT, {
        detail: { isCollapsed: collapsed },
      })
    );
  }, []);

  const toggle = useCallback(() => {
    setIsCollapsed((prev) => {
      const newState = !prev;
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const expand = useCallback(() => {
    setIsCollapsed(false);
    persistState(false);
  }, [persistState]);

  const collapse = useCallback(() => {
    setIsCollapsed(true);
    persistState(true);
  }, [persistState]);

  useEffect(() => {
    // Listen for sidebar state changes from other components
    const handleSidebarStateChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ isCollapsed: boolean }>;
      setIsCollapsed(customEvent.detail.isCollapsed);
    };

    // Listen for storage changes from other tabs/windows
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === SIDEBAR_COLLAPSED_KEY) {
        setIsCollapsed(e.newValue === "true");
      }
    };

    window.addEventListener(SIDEBAR_STATE_CHANGE_EVENT, handleSidebarStateChange);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener(SIDEBAR_STATE_CHANGE_EVENT, handleSidebarStateChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  return { isCollapsed, toggle, expand, collapse };
}
