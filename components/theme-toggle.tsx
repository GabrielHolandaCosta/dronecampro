"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    let initial:Theme = "light";
    try {
      const saved=localStorage.getItem("dronecampro-theme");
      initial = saved === "dark" || saved === "light" ? saved : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch {}
    document.documentElement.dataset.theme=initial;
    setTheme(initial);
  }, []);
  function toggle() {
    const next=theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme=next;
    try { localStorage.setItem("dronecampro-theme",next); } catch {}
    setTheme(next);
  }
  return <button type="button" className="themeToggle" onClick={toggle} aria-label={theme === "light" ? "Ativar modo escuro" : "Ativar modo claro"} title={theme === "light" ? "Ativar modo escuro" : "Ativar modo claro"}><span className="themeTrack"><Sun className="themeSun" size={16}/><Moon className="themeMoon" size={16}/><span className="themeKnob"/></span><span className="themeText">{theme === "light" ? "Modo escuro" : "Modo claro"}</span></button>;
}
