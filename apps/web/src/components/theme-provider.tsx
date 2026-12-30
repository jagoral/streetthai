import { designTokens } from "@streetthai/ui";
import { ScriptOnce } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export const themes = ["light", "dark", "system"] as const;

export type Theme = (typeof themes)[number];

/** A theme as it is painted, with `system` resolved. */
export type PaintedTheme = Exclude<Theme, "system">;

export interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
  /** More of the script that runs before the page is painted. */
  beforePaint?: string;
}

export interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  /** Whether the stored choice has been read. Until then `theme` is the default. */
  isRead: boolean;
}

/**
 * Owned copy of the shadcn/ui TanStack Start theme provider (ADR-0002): an inline `ScriptOnce` sets
 * the `light` or `dark` class and `color-scheme` on `<html>` from `localStorage` before hydration, so
 * the prerendered shell never flashes the wrong theme. `<html>` needs `suppressHydrationWarning`.
 */
export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "theme",
  beforePaint = "",
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(defaultTheme);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setThemeState(parseTheme(readTheme(storageKey)) ?? defaultTheme);
    setMounted(true);
  }, [defaultTheme, storageKey]);

  useEffect(() => {
    if (mounted) applyTheme(theme);
  }, [theme, mounted]);

  useEffect(() => {
    if (!mounted || theme !== "system") return;
    const media = window.matchMedia(darkQuery);
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme, mounted]);

  const setTheme = (next: Theme) => {
    keepTheme(storageKey, next);
    setThemeState(next);
  };

  return (
    <ThemeContext value={{ theme, setTheme, isRead: mounted }}>
      {import.meta.env.SSR && (
        <ScriptOnce>{themeScript(storageKey, defaultTheme) + beforePaint}</ScriptOnce>
      )}
      {children}
    </ThemeContext>
  );
}

/**
 * The stored theme choice and its setter.
 */
export function useTheme(): ThemeState {
  return useContext(ThemeContext);
}

/** The theme the page is painted in. Call it in the browser only. */
export function shownTheme(): PaintedTheme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function paintAroundPage(): void {
  const isAlwaysLight = document.querySelector("[data-always-light]") !== null;
  const { background } = designTokens[isAlwaysLight ? "light" : shownTheme()].color;
  const own = document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])');
  const bar = own ?? document.createElement("meta");
  bar.name = "theme-color";
  bar.content = background;
  if (own === null) document.head.prepend(bar);
  document.body.style.backgroundColor = isAlwaysLight ? background : "";
}

const darkQuery = "(prefers-color-scheme: dark)";

const ThemeContext = createContext<ThemeState>({
  theme: "system",
  setTheme: () => {},
  isRead: false,
});

function themeScript(storageKey: string, defaultTheme: Theme): string {
  const key = JSON.stringify(storageKey);
  const fallback = JSON.stringify(defaultTheme);
  const query = JSON.stringify(darkQuery);
  const names = JSON.stringify(themes);
  return `(function(){try{var t=localStorage.getItem(${key});if(${names}.indexOf(t)<0){t=${fallback}}var r=t==='system'?(matchMedia(${query}).matches?'dark':'light'):t;var e=document.documentElement;e.classList.remove('light','dark');e.classList.add(r);e.style.colorScheme=r}catch(e){}})();`;
}

function applyTheme(theme: Theme): void {
  const resolved =
    theme === "system" ? (window.matchMedia(darkQuery).matches ? "dark" : "light") : theme;
  const root = document.documentElement;
  if (!root.classList.contains(resolved)) {
    root.dataset.themeChange = "";
    root.classList.remove("light", "dark");
    root.classList.add(resolved);
    void getComputedStyle(document.body).backgroundColor;
    delete root.dataset.themeChange;
  }
  root.style.colorScheme = resolved;
  paintAroundPage();
}

function readTheme(storageKey: string): string | null {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function keepTheme(storageKey: string, theme: Theme): void {
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    return;
  }
}

function parseTheme(value: string | null): Theme | undefined {
  return themes.find((theme) => theme === value);
}
