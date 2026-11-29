import Link from "next/link";
import type { ReactNode } from "react";
import { clamp } from "@/lib/format";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 pb-2 pt-5">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="truncate text-sm text-muted first-letter:uppercase">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function ProgressBar({ value, max, color = "bg-accent", label, unit = "g", showLeft = true }: { value: number; max: number; color?: string; label: string; unit?: string; showLeft?: boolean }) {
  const pct = max > 0 ? clamp((value / max) * 100, 0, 100) : 0;
  const left = Math.round(max - value);
  const over = value > max;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted">
          <span className="text-text">{Math.round(value)}</span> / {Math.round(max)} {unit}
          {showLeft && <span className={`ml-2 ${over ? "text-warn" : ""}`}>{over ? `+${-left}` : `${left} restant`}</span>}
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
        <div className={`h-full rounded-full ${over ? "bg-warn" : color} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Ring({ value, max, size = 132, children }: { value: number; max: number; size?: number; children?: ReactNode }) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? clamp(value / max, 0, 1) : 0;
  const over = value > max;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-surface-2)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? "var(--color-warn)" : "var(--color-accent)"}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset .6s" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function Tabs({ tabs, current, base }: { tabs: { key: string; label: string }[]; current: string; base: string }) {
  return (
    <div className="sticky top-0 z-30 -mx-4 bg-bg/90 px-4 py-2 backdrop-blur">
      <div className="flex gap-1 rounded-xl border border-line bg-surface p-1">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`${base}?tab=${t.key}`}
            replace
            className={`flex-1 rounded-lg py-2 text-center text-sm font-medium ${current === t.key ? "bg-surface-2 text-text" : "text-muted"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">{children}</p>;
}

export function MacroPills({ p, c, f, kcal }: { p: number; c: number; f: number; kcal?: number }) {
  return (
    <span className="flex flex-wrap gap-x-2 text-xs tabular-nums text-muted">
      {kcal !== undefined && <span className="font-semibold text-text">{Math.round(kcal)} kcal</span>}
      <span>
        <b className="font-medium text-protein">P</b> {Math.round(p)}
      </span>
      <span>
        <b className="font-medium text-carbs">G</b> {Math.round(c)}
      </span>
      <span>
        <b className="font-medium text-fat">L</b> {Math.round(f)}
      </span>
    </span>
  );
}

export function Loading({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3 pt-2" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="card h-28 animate-pulse" />
      ))}
    </div>
  );
}
