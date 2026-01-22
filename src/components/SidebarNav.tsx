import { Link, useRouterState } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChangelogHistoryDialog } from "./ChangelogHistoryDialog";
import { Home, PanelLeftClose, PanelLeft, Settings } from "lucide-react";
import { debugLog } from "@/helpers/debug-logger";
import { cn } from "@/utils/tailwind";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import langs from "@/localization/langs";
import { setAppLanguage } from "@/helpers/language_helpers";
import { setTheme, getCurrentTheme } from "@/helpers/theme_helpers";
import { useState } from "react";
import type { ThemeMode } from "@/types/theme-mode";
import { APP_VERSION } from "@/config/app.config";

interface SidebarNavProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
}

export default function SidebarNav({ isCollapsed, onToggle }: SidebarNavProps) {
  const { t, i18n } = useTranslation();
  const router = useRouterState();
  const currentPath = router.location.pathname;
  const [currentTheme, setCurrentTheme] = useState<ThemeMode>("system");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isActive = (path: string) => currentPath === path;

  // Log route changes
  useEffect(() => {
    debugLog.route(`Navigated to: ${currentPath}`);
  }, [currentPath]);

  // Get current theme when settings dialog opens
  useEffect(() => {
    if (settingsOpen) {
      getCurrentTheme().then(({ local }) => {
        setCurrentTheme(local || "system");
      });
    }
  }, [settingsOpen]);

  const handleLanguageChange = (value: string) => {
    setAppLanguage(value, i18n);
  };

  const handleThemeChange = async (value: string) => {
    const theme = value as ThemeMode;
    setCurrentTheme(theme);
    await setTheme(theme);
  };

  const navItems: NavItem[] = [
    {
      to: "/",
      icon: <Home className="h-4 w-4" />,
      label: t("navHome"),
    },
    // Add more nav items here as needed
  ];

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "flex flex-col h-full border-r bg-card/50 backdrop-blur-sm transition-all duration-300 ease-in-out",
          isCollapsed ? "w-[60px]" : "w-[240px]"
        )}
      >
        {/* Header with brand */}
        <div
          className={cn(
            "flex items-center h-12 px-3 border-b",
            isCollapsed ? "justify-center" : "justify-between"
          )}
        >
          {!isCollapsed && (
            <span className="text-lg font-bold text-primary truncate">
              {t("appName")}
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={onToggle}
            title={isCollapsed ? t("sidebarExpand") : t("sidebarCollapse")}
          >
            {isCollapsed ? (
              <PanelLeft className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Navigation Links */}
        <ScrollArea className="flex-1 py-2">
          <nav className="flex flex-col gap-1 px-2">
            {navItems.map((item) =>
              isCollapsed ? (
                <Tooltip key={item.to}>
                  <TooltipTrigger asChild>
                    <Link to={item.to}>
                      <Button
                        variant={isActive(item.to) ? "default" : "ghost"}
                        size="icon"
                        className="w-full h-10"
                      >
                        {item.icon}
                      </Button>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              ) : (
                <Link key={item.to} to={item.to}>
                  <Button
                    variant={isActive(item.to) ? "default" : "ghost"}
                    className="w-full justify-start gap-3"
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </Button>
                </Link>
              )
            )}
          </nav>
        </ScrollArea>

        {/* Footer with Settings and Changelog */}
        <div className="mt-auto border-t">
          <div
            className={cn(
              "flex items-center gap-1 p-2",
              isCollapsed ? "flex-col" : "flex-row"
            )}
          >
            {/* Changelog History */}
            {isCollapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <ChangelogHistoryDialog iconOnly />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {t("changelogHistory")}
                </TooltipContent>
              </Tooltip>
            ) : (
              <ChangelogHistoryDialog />
            )}

            {/* Settings */}
            <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
              {isCollapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="icon" title={t("settings")}>
                        <Settings className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="right">{t("settings")}</TooltipContent>
                </Tooltip>
              ) : (
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" title={t("settings")}>
                    <Settings className="h-5 w-5" />
                  </Button>
                </DialogTrigger>
              )}
              <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                  <DialogTitle>{t("settingsTitle")}</DialogTitle>
                  <DialogDescription>
                    {t("settingsDescription")}
                  </DialogDescription>
                </DialogHeader>

                <ScrollArea className="max-h-[calc(85vh-140px)] pr-4">
                  <div className="space-y-4 py-2">
                    {/* Language Section */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">🌐</span>
                        <h3 className="text-sm font-semibold">
                          {t("languageSection")}
                        </h3>
                      </div>
                      <RadioGroup
                        value={i18n.language}
                        onValueChange={handleLanguageChange}
                        className="space-y-1.5"
                      >
                        {langs.map((lang) => (
                          <div
                            key={lang.key}
                            className="flex items-center space-x-2 rounded-md border p-2.5 hover:bg-accent/50 transition-colors"
                          >
                            <RadioGroupItem
                              value={lang.key}
                              id={`sidebar-lang-${lang.key}`}
                            />
                            <Label
                              htmlFor={`sidebar-lang-${lang.key}`}
                              className="flex-1 cursor-pointer font-normal text-sm"
                            >
                              <div className="flex items-center justify-between">
                                <span>{lang.nativeName}</span>
                                <span className="text-xs text-muted-foreground">
                                  {lang.prefix}
                                </span>
                              </div>
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>

                    <Separator />

                    {/* Theme Section */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">🎨</span>
                        <h3 className="text-sm font-semibold">
                          {t("themeSection")}
                        </h3>
                      </div>
                      <RadioGroup
                        value={currentTheme}
                        onValueChange={handleThemeChange}
                        className="space-y-1.5"
                      >
                        <div className="flex items-center space-x-2 rounded-md border p-2.5 hover:bg-accent/50 transition-colors">
                          <RadioGroupItem
                            value="light"
                            id="sidebar-theme-light"
                          />
                          <Label
                            htmlFor="sidebar-theme-light"
                            className="flex-1 cursor-pointer font-normal text-sm"
                          >
                            {t("themeLight")}
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2 rounded-md border p-2.5 hover:bg-accent/50 transition-colors">
                          <RadioGroupItem
                            value="dark"
                            id="sidebar-theme-dark"
                          />
                          <Label
                            htmlFor="sidebar-theme-dark"
                            className="flex-1 cursor-pointer font-normal text-sm"
                          >
                            {t("themeDark")}
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2 rounded-md border p-2.5 hover:bg-accent/50 transition-colors">
                          <RadioGroupItem
                            value="system"
                            id="sidebar-theme-system"
                          />
                          <Label
                            htmlFor="sidebar-theme-system"
                            className="flex-1 cursor-pointer font-normal text-sm"
                          >
                            {t("themeSystem")}
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <Separator />

                    {/* Version Section */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">ℹ️</span>
                        <h3 className="text-sm font-semibold">
                          {t("versionSection")}
                        </h3>
                      </div>
                      <div className="flex items-center justify-between rounded-md border p-2.5 bg-muted/30">
                        <span className="text-sm">{t("currentVersion")}</span>
                        <span className="text-sm font-mono text-muted-foreground">
                          v{APP_VERSION}
                        </span>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
