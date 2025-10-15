import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { APP_NAME } from "../config/app.config";

i18n.use(initReactI18next).init({
  fallbackLng: "en",
  resources: {
    pl: {
      translation: {
        appName: APP_NAME,
        // Navbar
        navHome: "Strona główna",
        settings: "Ustawienia",
        // Settings Modal
        settingsTitle: "Ustawienia aplikacji",
        settingsDescription: "Dostosuj język, motyw i inne preferencje",
        languageSection: "Język",
        languageDescription: "Wybierz język interfejsu",
        themeSection: "Motyw",
        themeDescription: "Wybierz motyw kolorystyczny aplikacji",
        themeLight: "Jasny",
        themeDark: "Ciemny",
        themeSystem: "Systemowy",
        versionSection: "Wersja",
        versionDescription: "Informacje o wersji aplikacji",
        currentVersion: "Aktualna wersja",
        closeSettings: "Zamknij",
        // Welcome Page
        welcomeTitle: "Witaj w Electron Starter Template",
        welcomeSubtitle: "Nowoczesny szablon z React 19, TypeScript i wszystkim czego potrzebujesz",
        welcomeFeatures: "Funkcje",
        welcomeGetStarted: "Rozpocznij",
        // Features
        featureReact: "React 19 z Compiler",
        featureTypeScript: "TypeScript z pełnym wsparciem",
        featureShadcn: "shadcn-ui Components",
        featureI18n: "Internationalizacja (i18next)",
        featureRouter: "TanStack Router",
        featureTheme: "System motywów (Dark/Light/System)",
        featureDebug: "Tryb debugowania",
        featureAutoUpdate: "Auto-updater",
        featureTests: "Vitest + Playwright",
      },
    },
    en: {
      translation: {
        appName: APP_NAME,
        // Navbar
        navHome: "Home",
        settings: "Settings",
        // Settings Modal
        settingsTitle: "Application Settings",
        settingsDescription: "Customize language, theme and other preferences",
        languageSection: "Language",
        languageDescription: "Select interface language",
        themeSection: "Theme",
        themeDescription: "Choose application color theme",
        themeLight: "Light",
        themeDark: "Dark",
        themeSystem: "System",
        versionSection: "Version",
        versionDescription: "Application version information",
        currentVersion: "Current version",
        closeSettings: "Close",
        // Welcome Page
        welcomeTitle: "Welcome to Electron Starter Template",
        welcomeSubtitle: "A modern template with React 19, TypeScript and everything you need",
        welcomeFeatures: "Features",
        welcomeGetStarted: "Get Started",
        // Features
        featureReact: "React 19 with Compiler",
        featureTypeScript: "TypeScript with full support",
        featureShadcn: "shadcn-ui Components",
        featureI18n: "Internationalization (i18next)",
        featureRouter: "TanStack Router",
        featureTheme: "Theme System (Dark/Light/System)",
        featureDebug: "Debug Mode",
        featureAutoUpdate: "Auto-updater",
        featureTests: "Vitest + Playwright",
      },
    },
  },
});
