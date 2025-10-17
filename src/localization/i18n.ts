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
        themeSection: "Motyw",
        themeLight: "Jasny",
        themeDark: "Ciemny",
        themeSystem: "Systemowy",
        versionSection: "Wersja",
        currentVersion: "Aktualna wersja",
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
        // Network Status
        offlineTitle: "Jesteś offline",
        offlineDescription: "Sprawdź połączenie internetowe",
        onlineTitle: "Ponownie online",
        onlineDescription: "Połączenie internetowe przywrócone",
        // Welcome Page Details
        featuresDescription: "Wszystko czego potrzebujesz do budowy nowoczesnej aplikacji Electron",
        getStartedDescription: "Szybkie wskazówki aby dostosować ten szablon",
        step1Title: "1. Zaktualizuj package.json",
        step1Description: "Zmień nazwę aplikacji, wersję, autora i informacje o repozytorium",
        step2Title: "2. Dostosuj tłumaczenia",
        step2Description: "Edytuj src/localization/i18n.ts aby dodać własne klucze tłumaczeń",
        step3Title: "3. Dodaj swoje trasy",
        step3Description: "Utwórz nowe pliki tras w src/routes/ zgodnie z konwencjami TanStack Router",
        step4Title: "4. Włącz tryb debugowania",
        step4Description: "Uruchom ze zmienną DEBUG=1 lub flagą --debug aby otworzyć konsolę debugowania",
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
        themeSection: "Theme",
        themeLight: "Light",
        themeDark: "Dark",
        themeSystem: "System",
        versionSection: "Version",
        currentVersion: "Current version",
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
        // Network Status
        offlineTitle: "You are offline",
        offlineDescription: "Check your internet connection",
        onlineTitle: "Back online",
        onlineDescription: "Internet connection restored",
        // Welcome Page Details
        featuresDescription: "Everything you need to build a modern Electron application",
        getStartedDescription: "Quick tips to customize this template",
        step1Title: "1. Update package.json",
        step1Description: "Change the app name, version, author, and repository information",
        step2Title: "2. Customize translations",
        step2Description: "Edit src/localization/i18n.ts to add your own translation keys",
        step3Title: "3. Add your routes",
        step3Description: "Create new route files in src/routes/ following TanStack Router conventions",
        step4Title: "4. Enable debug mode",
        step4Description: "Run with DEBUG=1 environment variable or --debug flag to open the debug console",
      },
    },
  },
});
