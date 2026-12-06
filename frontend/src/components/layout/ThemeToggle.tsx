import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { currentTheme, setTheme } from "../../lib/theme";
import { IconButton } from "../ui/Button";

/** The round moon/sun button in the top bar. Pressed means dark mode is on. */
export function ThemeToggle() {
  const [dark, setDark] = useState(() => currentTheme() === "dark");
  const toggle = () => {
    setTheme(dark ? "light" : "dark");
    setDark(!dark);
  };
  return (
    <IconButton label="Dark mode" aria-pressed={dark} onClick={toggle}>
      {dark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
    </IconButton>
  );
}
