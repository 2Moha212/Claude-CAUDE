"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Dumbbell, Home, ListTodo, Refrigerator, Utensils } from "lucide-react";

const TABS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/nutrition/", label: "Nutrition", icon: Utensils },
  { href: "/frigo/", label: "Frigo", icon: Refrigerator },
  { href: "/sport/", label: "Sport", icon: Dumbbell },
  { href: "/planning/", label: "Planning", icon: CalendarDays },
  { href: "/todo/", label: "To-do", icon: ListTodo },
];

export default function BottomNav() {
  const path = usePathname();
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-lg">
      <ul className="mx-auto grid max-w-xl grid-cols-6">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, "")) || (href === "/nutrition/" && path.startsWith("/profil"));
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium ${active ? "text-accent" : "text-muted"}`}
              >
                <Icon size={22} strokeWidth={active ? 2.4 : 1.8} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
