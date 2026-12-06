/** Light or dark mode: a data-theme attribute on <html> that picks the dark tokens, saved in local storage. */
export type Theme = "light" | "dark";

// The inline script in index.html reads the same key to apply the saved mode before the first paint.
export const THEME_KEY = "accountable-theme";

/** The mode on screen now. index.html has already applied the saved one. */
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function setTheme(theme: Theme): void {
  if (theme === "dark") document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // The browser can block storage. The mode still switches; it just isn't remembered after a reload.
  }
}
