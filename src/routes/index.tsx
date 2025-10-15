import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2 } from "lucide-react";

function WelcomePage() {
  const { t } = useTranslation();

  const features = [
    {
      key: "react",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureReact"),
    },
    {
      key: "typescript",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureTypeScript"),
    },
    {
      key: "shadcn",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureShadcn"),
    },
    {
      key: "i18n",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureI18n"),
    },
    {
      key: "router",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureRouter"),
    },
    {
      key: "theme",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureTheme"),
    },
    {
      key: "debug",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureDebug"),
    },
    {
      key: "autoupdate",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureAutoUpdate"),
    },
    {
      key: "tests",
      icon: <CheckCircle2 className="h-5 w-5 text-green-500" />,
      title: t("featureTests"),
    },
  ];

  return (
    <div className="container mx-auto p-8 max-w-5xl">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold mb-4">{t("welcomeTitle")}</h1>
        <p className="text-xl text-muted-foreground mb-6">{t("welcomeSubtitle")}</p>
        <Badge variant="outline" className="text-sm">
          v{import.meta.env.VITE_APP_VERSION || "0.1.0"}
        </Badge>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>{t("welcomeFeatures")}</CardTitle>
          <CardDescription>
            Everything you need to build a modern Electron application
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature) => (
              <div
                key={feature.key}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors"
              >
                {feature.icon}
                <span className="text-sm font-medium">{feature.title}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("welcomeGetStarted")}</CardTitle>
          <CardDescription>Quick tips to customize this template</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">1. Update package.json</h3>
            <p className="text-sm text-muted-foreground">
              Change the app name, version, author, and repository information
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">2. Customize translations</h3>
            <p className="text-sm text-muted-foreground">
              Edit src/localization/i18n.ts to add your own translation keys
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">3. Add your routes</h3>
            <p className="text-sm text-muted-foreground">
              Create new route files in src/routes/ following TanStack Router conventions
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-2">4. Enable debug mode</h3>
            <p className="text-sm text-muted-foreground">
              Run with DEBUG=1 environment variable or --debug flag to open the debug console
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export const Route = createFileRoute("/")({
  component: WelcomePage,
});
