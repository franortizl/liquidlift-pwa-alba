"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Inicio", icon: "🏠" },
  { href: "/train", label: "Entrenar", icon: "🏋️" },
  { href: "/routines", label: "Rutinas", icon: "🧩" },
  { href: "/plan", label: "Plan", icon: "🗓️" },
  { href: "/progress", label: "Progreso", icon: "📈" },
  { href: "/settings", label: "Ajustes", icon: "⚙️" },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="bottomNav glass">
      {tabs.map((t) => {
        const active = path === t.href || (t.href !== "/" && path.startsWith(t.href));
        return (
          <Link key={t.href} href={t.href} className={"tab " + (active ? "active" : "")}>
            <div className="tabIcon" aria-hidden="true">{t.icon}</div>
            <div className="tabLabel">{t.label}</div>
          </Link>
        );
      })}
    </nav>
  );
}
