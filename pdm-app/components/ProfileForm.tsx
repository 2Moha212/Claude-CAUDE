"use client";

import { useState, useTransition } from "react";
import type { Profile } from "@prisma/client";
import { Check } from "lucide-react";
import { ACTIVITY_LEVELS, computeTargets } from "@/lib/nutrition";
import { updateProfile } from "@/app/actions/nutrition";
import { int } from "@/lib/format";

export default function ProfileForm({ profile }: { profile: Profile }) {
  const [p, setP] = useState(profile);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const t = computeTargets(p);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setSaved(false);
    setP({ ...p, [k]: v });
  };

  return (
    <form
      action={(fd) =>
        start(async () => {
          await updateProfile(fd);
          setSaved(true);
        })
      }
      className="space-y-3"
    >
      <div className="card grid grid-cols-2 gap-3">
        <label className="col-span-2">
          <span className="label">Prénom</span>
          <input name="name" className="input" value={p.name} onChange={(e) => set("name", e.target.value)} />
        </label>
        <label>
          <span className="label">Sexe</span>
          <select name="sex" className="input" value={p.sex} onChange={(e) => set("sex", e.target.value)}>
            <option value="H">Homme</option>
            <option value="F">Femme</option>
          </select>
        </label>
        <label>
          <span className="label">Âge</span>
          <input name="age" type="number" inputMode="numeric" className="input" value={p.age} onChange={(e) => set("age", Number(e.target.value))} />
        </label>
        <label>
          <span className="label">Taille (cm)</span>
          <input name="heightCm" type="number" inputMode="decimal" className="input" value={p.heightCm} onChange={(e) => set("heightCm", Number(e.target.value))} />
        </label>
        <label>
          <span className="label">Poids (kg)</span>
          <input name="weightKg" type="number" step="0.1" inputMode="decimal" className="input" value={p.weightKg} onChange={(e) => set("weightKg", Number(e.target.value))} />
        </label>
        <label className="col-span-2">
          <span className="label">Niveau d&apos;activité (muscu comprise)</span>
          <select name="activity" className="input" value={p.activity} onChange={(e) => set("activity", e.target.value)}>
            {Object.entries(ACTIVITY_LEVELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} — ×{v.factor}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="card space-y-3">
        <label className="block">
          <span className="label flex justify-between">
            <span>Surplus PDM</span>
            <b className="text-accent">+{p.surplus} kcal</b>
          </span>
          <input
            name="surplus"
            type="range"
            min={300}
            max={500}
            step={25}
            value={p.surplus}
            onChange={(e) => set("surplus", Number(e.target.value))}
            className="w-full accent-[var(--color-accent)]"
          />
          <span className="flex justify-between text-[10px] text-muted">
            <span>300 · PDM très propre</span>
            <span>500 · plus rapide</span>
          </span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            <span className="label">Protéines (g/kg)</span>
            <input name="proteinPerKg" type="number" step="0.1" className="input" value={p.proteinPerKg} onChange={(e) => set("proteinPerKg", Number(e.target.value))} />
          </label>
          <label>
            <span className="label">Lipides (g/kg)</span>
            <input name="fatPerKg" type="number" step="0.1" className="input" value={p.fatPerKg} onChange={(e) => set("fatPerKg", Number(e.target.value))} />
          </label>
        </div>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="addExerciseCalories"
            checked={p.addExerciseCalories}
            onChange={(e) => set("addExerciseCalories", e.target.checked)}
            className="mt-1 h-4 w-4 accent-[var(--color-accent)]"
          />
          <span>
            Ajouter les calories du cardio / foot à l&apos;objectif du jour
            <span className="block text-xs text-muted">À éviter si ton niveau d&apos;activité compte déjà ces séances (risque de double comptage).</span>
          </span>
        </label>
      </div>

      <div className="card">
        <p className="mb-2 text-sm font-semibold">Tes objectifs calculés</p>
        <div className="grid grid-cols-3 gap-2 text-center text-xs text-muted">
          <Box label="Métabolisme de base" value={`${int(t.bmr)}`} />
          <Box label="Maintenance (TDEE)" value={`${int(t.tdee)}`} />
          <Box label="Objectif PDM" value={`${int(t.kcal)}`} accent />
          <Box label="Protéines" value={`${t.protein} g`} color="text-protein" />
          <Box label="Glucides" value={`${t.carbs} g`} color="text-carbs" />
          <Box label="Lipides" value={`${t.fat} g`} color="text-fat" />
        </div>
        <p className="mt-2 text-[11px] text-muted">Mifflin-St Jeor × activité + surplus. Protéines {p.proteinPerKg} g/kg, lipides {p.fatPerKg} g/kg, le reste en glucides.</p>
      </div>

      <button className="btn-primary w-full py-3" disabled={pending}>
        {saved ? (
          <>
            <Check size={18} /> Enregistré
          </>
        ) : pending ? (
          "Enregistrement…"
        ) : (
          "Enregistrer le profil"
        )}
      </button>
    </form>
  );
}

function Box({ label, value, accent, color }: { label: string; value: string; accent?: boolean; color?: string }) {
  return (
    <div className={`rounded-xl p-2 ${accent ? "bg-accent/15" : "bg-surface-2"}`}>
      <p className={`text-base font-bold tabular-nums ${accent ? "text-accent" : color ?? "text-text"}`}>{value}</p>
      <p className="leading-tight">{label}</p>
    </div>
  );
}
