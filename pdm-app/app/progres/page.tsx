"use client";

import { Suspense, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Camera, ChevronLeft, ChevronRight, Dumbbell, Info, Loader2, Ruler, Scale, Sparkles, Trash2, Trophy } from "lucide-react";
import { Empty, Loading, PageHeader, Tabs } from "@/components/ui";
import Rich from "@/components/Rich";
import { all, get } from "@/lib/idb";
import { useData } from "@/lib/useData";
import { addDays, formatDayShort, toDayString } from "@/lib/dates";
import { fr, addPhoto, applySurplusDelta, bodyTrend, compressPhoto, deletePhoto, logBody, recentlyAdjusted } from "@/lib/body";
import { monthKey, monthLabel, monthStats, shiftMonth } from "@/lib/monthly";
import { int } from "@/lib/format";
import type { ProgressPhoto, WeightLog } from "@/lib/types";

export default function ProgresPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Progres />
    </Suspense>
  );
}

function Progres() {
  const p = useSearchParams().get("tab");
  const tab = p === "photos" || p === "muscu" ? p : "corps";
  return (
    <>
      <PageHeader title="Progrès" subtitle="Muscle ou gras ? Les chiffres te le disent" />
      <Tabs
        base="/progres/"
        current={tab}
        tabs={[
          { key: "corps", label: "Corps" },
          { key: "photos", label: "Photos" },
          { key: "muscu", label: "Muscu du mois" },
        ]}
      />
      {tab === "corps" && <Corps />}
      {tab === "photos" && <Photos />}
      {tab === "muscu" && <Muscu />}
    </>
  );
}

/* ---------- Corps : poids + tour de taille ---------- */

function Corps() {
  const data = useData(async () => ({ logs: (await all("weightLogs")).sort((a, b) => a.date.localeCompare(b.date)), profile: await get("profile", 1) }), []);
  const [w, setW] = useState("");
  const [t, setT] = useState("");
  const [done, setDone] = useState<string | null>(null);
  if (!data) return <Loading />;
  const { logs, profile } = data;
  const trend = bodyTrend(logs);
  const today = toDayString();
  const todayLog = logs.find((l) => l.date === today);
  const num = (s: string) => Number(s.replace(",", "."));
  const adjusted = recentlyAdjusted();

  return (
    <div className="space-y-3">
      <section className="card space-y-3">
        <p className="text-sm font-semibold">Check du jour</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="label flex items-center gap-1">
              <Scale size={12} /> Poids (kg)
            </span>
            <input className="input mt-1" inputMode="decimal" placeholder={todayLog ? String(todayLog.weightKg) : String(profile?.weightKg ?? "")} value={w} onChange={(e) => setW(e.target.value)} />
          </label>
          <label className="block">
            <span className="label flex items-center gap-1">
              <Ruler size={12} /> Tour de taille (cm)
            </span>
            <input className="input mt-1" inputMode="decimal" placeholder={todayLog?.waistCm ? String(todayLog.waistCm) : trend.lastWaist?.waistCm ? String(trend.lastWaist.waistCm) : "ex. 82"} value={t} onChange={(e) => setT(e.target.value)} />
          </label>
        </div>
        <button
          className="btn-primary w-full"
          disabled={!w && !t}
          onClick={async () => {
            await logBody(num(w) || null, num(t) || null);
            setW("");
            setT("");
            setDone("Noté ✅");
            setTimeout(() => setDone(null), 2500);
          }}
        >
          {done ?? "Enregistrer"}
        </button>
        <p className="flex gap-1.5 text-[11px] leading-snug text-muted">
          <Info size={12} className="mt-0.5 shrink-0" />
          Poids : le matin, après les toilettes, avant de manger (3-4 fois / semaine). Tour de taille : 1 fois / semaine, mètre ruban au niveau du nombril, ventre relâché, après avoir expiré.
        </p>
      </section>

      <section className={`card space-y-2 ${trend.verdict.tone === "ok" ? "border-accent/50" : trend.verdict.tone === "warn" ? "border-warn/50" : ""}`}>
        <p className="font-semibold">{trend.verdict.title}</p>
        <p className="text-sm text-muted">{trend.verdict.text}</p>
        {trend.verdict.delta !== 0 && profile && (
          adjusted ? (
            <p className="text-xs text-muted">Surplus déjà ajusté il y a moins de 2 semaines : laisse le temps au corps de réagir avant de rechanger.</p>
          ) : (
            <button className="btn-primary w-full" onClick={() => applySurplusDelta(trend.verdict.delta)}>
              Appliquer : surplus {profile.surplus} → {Math.max(0, Math.min(600, profile.surplus + trend.verdict.delta))} kcal / jour
            </button>
          )
        )}
        <div className="grid grid-cols-2 gap-2 pt-1 text-center">
          <Stat label="Poids / mois" value={trend.weightPerMonth === null ? "—" : `${fr(trend.weightPerMonth, 2)} kg`} />
          <Stat label="Taille / 4 sem." value={trend.waistChange === null ? "—" : `${fr(trend.waistChange)} cm`} />
        </div>
      </section>

      <LineChart title="Poids (kg)" logs={logs} pick={(l) => l.weightKg} color="#a3e635" />
      <LineChart title="Tour de taille (cm)" logs={logs} pick={(l) => l.waistCm ?? null} color="#fbbf24" />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-2 py-2">
      <p className="text-lg font-bold tabular-nums">{value}</p>
      <p className="text-[10px] uppercase text-muted">{label}</p>
    </div>
  );
}

/** Courbe 90 jours, points + moyenne glissante 7 jours. */
function LineChart({ title, logs, pick, color }: { title: string; logs: WeightLog[]; pick: (l: WeightLog) => number | null; color: string }) {
  const from = addDays(toDayString(), -90);
  const pts = logs.filter((l) => l.date >= from).map((l) => ({ d: l.date, v: pick(l) })).filter((p): p is { d: string; v: number } => !!p.v && p.v > 0);
  if (pts.length < 2)
    return (
      <section className="card">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 text-xs text-muted">La courbe apparaît dès 2 mesures.</p>
      </section>
    );
  const W = 320, H = 120, P = 6;
  const t0 = new Date(pts[0].d).getTime(), t1 = new Date(pts.at(-1)!.d).getTime() || t0 + 1;
  const min = Math.min(...pts.map((p) => p.v)), max = Math.max(...pts.map((p) => p.v));
  const pad = Math.max(0.5, (max - min) * 0.15);
  const x = (d: string) => P + ((new Date(d).getTime() - t0) / Math.max(1, t1 - t0)) * (W - 2 * P);
  const y = (v: number) => H - P - ((v - (min - pad)) / (max - min + 2 * pad)) * (H - 2 * P);
  const avg = pts.map((p) => {
    const win = pts.filter((q) => q.d <= p.d && q.d > addDays(p.d, -7));
    return { d: p.d, v: win.reduce((a, q) => a + q.v, 0) / win.length };
  });
  return (
    <section className="card">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs tabular-nums text-muted">
          {pts[0].v} → <b className="text-text">{pts.at(-1)!.v}</b>
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={title}>
        {pts.map((p) => (
          <circle key={p.d} cx={x(p.d)} cy={y(p.v)} r={2.2} fill={color} opacity={0.35} />
        ))}
        <polyline points={avg.map((p) => `${x(p.d)},${y(p.v)}`).join(" ")} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <div className="flex justify-between text-[10px] text-muted">
        <span>{formatDayShort(pts[0].d)}</span>
        <span>trait = moyenne 7 jours</span>
        <span>{formatDayShort(pts.at(-1)!.d)}</span>
      </div>
    </section>
  );
}

/* ---------- Photos ---------- */

const POSES: { key: ProgressPhoto["pose"]; label: string }[] = [
  { key: "face", label: "Face" },
  { key: "profil", label: "Profil" },
  { key: "dos", label: "Dos" },
];

function Photos() {
  const photos = useData(async () => (await all("photos")).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id), []);
  const [pose, setPose] = useState<ProgressPhoto["pose"]>("face");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [split, setSplit] = useState(50);
  if (!photos) return <Loading />;

  const ofPose = photos.filter((p) => p.pose === pose);
  const after = ofPose.find((p) => p.id === b) ?? ofPose[0];
  const before = ofPose.find((p) => p.id === a) ?? ofPose.at(-1);
  const dates = [...new Set(photos.map((p) => p.date))];

  return (
    <div className="space-y-3">
      <section className="card space-y-3">
        <div className="flex gap-1.5">
          {POSES.map((p) => (
            <button key={p.key} className={`chip flex-1 justify-center py-1.5 ${pose === p.key ? "border-accent text-accent" : ""}`} onClick={() => setPose(p.key)}>
              {p.label}
            </button>
          ))}
        </div>
        <button className="btn-primary w-full" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />} Ajouter ma photo « {POSES.find((p) => p.key === pose)!.label} » du jour
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true);
            try {
              await addPhoto(pose, await compressPhoto(f));
            } finally {
              setBusy(false);
            }
          }}
        />
        <p className="text-[11px] text-muted">Même endroit, même lumière, le matin à jeun, 1 fois par semaine. Les photos restent uniquement sur ton téléphone.</p>
      </section>

      {ofPose.length >= 2 && before && after && (
        <section className="card space-y-2">
          <p className="text-sm font-semibold">Avant / après</p>
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-surface-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={after.dataUrl} alt="Après" className="absolute inset-0 h-full w-full object-cover" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={before.dataUrl} alt="Avant" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
            <div className="absolute inset-y-0 w-0.5 bg-white/80" style={{ left: `${split}%` }} />
            <span className="absolute left-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px]">Avant · {formatDayShort(before.date)}</span>
            <span className="absolute right-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px]">Après · {formatDayShort(after.date)}</span>
          </div>
          <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} className="w-full accent-[#a3e635]" aria-label="Glisser pour comparer" />
          <div className="grid grid-cols-2 gap-2 text-xs">
            <select className="input" value={before.id} onChange={(e) => setA(Number(e.target.value))}>
              {ofPose.map((p) => (
                <option key={p.id} value={p.id}>
                  Avant : {formatDayShort(p.date)}
                </option>
              ))}
            </select>
            <select className="input" value={after.id} onChange={(e) => setB(Number(e.target.value))}>
              {ofPose.map((p) => (
                <option key={p.id} value={p.id}>
                  Après : {formatDayShort(p.date)}
                </option>
              ))}
            </select>
          </div>
          {before.weightKg && after.weightKg && (
            <p className="text-center text-xs text-muted">
              {fr(before.weightKg, 1, false)} kg → {fr(after.weightKg, 1, false)} kg ({fr(after.weightKg - before.weightKg)} kg)
            </p>
          )}
        </section>
      )}

      {photos.length === 0 ? (
        <Empty>Aucune photo pour l&apos;instant. Prends la première aujourd&apos;hui : dans 2 mois tu seras content de l&apos;avoir.</Empty>
      ) : (
        dates.map((d) => (
          <section key={d}>
            <h2 className="section-title">{formatDayShort(d)}</h2>
            <div className="grid grid-cols-3 gap-2">
              {photos
                .filter((p) => p.date === d)
                .map((p) => (
                  <div key={p.id} className="relative aspect-[3/4] overflow-hidden rounded-lg bg-surface-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.dataUrl} alt={p.pose} className="h-full w-full object-cover" />
                    <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[9px]">{p.pose}</span>
                    <button className="absolute right-1 top-1 rounded bg-black/60 p-1" aria-label="Supprimer" onClick={() => confirm("Supprimer cette photo ?") && deletePhoto(p.id)}>
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

/* ---------- Muscu du mois ---------- */

function Muscu() {
  const [key, setKey] = useState(() => monthKey(toDayString()));
  const s = useData(() => monthStats(key), [key]);
  const [coach, setCoach] = useState<{ text: string; busy: boolean; err?: string } | null>(null);
  const isCurrent = key === monthKey(toDayString());
  const pct = (a: number, b: number) => (b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)} %` : "");

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button className="btn-icon" aria-label="Mois précédent" onClick={() => (setKey(shiftMonth(key, -1)), setCoach(null))}>
          <ChevronLeft size={18} />
        </button>
        <p className="font-semibold first-letter:uppercase">
          {monthLabel(key)}
          {isCurrent ? " (en cours)" : ""}
        </p>
        <button className="btn-icon" aria-label="Mois suivant" disabled={isCurrent} onClick={() => (setKey(shiftMonth(key, 1)), setCoach(null))}>
          <ChevronRight size={18} />
        </button>
      </div>
      {!s ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label={`Séances ${pct(s.sessions, s.prev.sessions)}`} value={String(s.sessions)} />
            <Stat label={`Séries ${pct(s.sets, s.prev.sets)}`} value={String(s.sets)} />
            <Stat label={`Volume ${pct(s.volume, s.prev.volume)}`} value={`${int(s.volume / 1000)} t`} />
          </div>

          <section className="card space-y-2">
            <p className="text-sm font-semibold">Conseils pour le mois prochain</p>
            <ul className="space-y-1.5 text-sm">
              {s.advice.map((a) => (
                <li key={a} className="flex gap-2">
                  <span>👉</span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
            {s.sessions > 0 &&
              (coach?.text ? (
                <div className="rounded-lg bg-surface-2 p-2 text-sm">
                  <Rich text={coach.text} />
                </div>
              ) : (
                <button
                  className="btn-ghost w-full"
                  disabled={coach?.busy}
                  onClick={async () => {
                    setCoach({ text: "", busy: true });
                    try {
                      const { askCoach } = await import("@/lib/coach");
                      const summary = `Bilan muscu de ${monthLabel(key)} : ${s.sessions} séances, ${s.sets} séries, ${int(s.volume)} kg de volume (mois précédent : ${s.prev.sessions} séances, ${s.prev.sets} séries). Séries par semaine : ${s.groups.map((g) => `${g.group} ${g.perWeek.toFixed(1)}`).join(", ")}. Progressions (1RM estimé) : ${s.progress.slice(0, 6).map((p) => `${p.name} ${p.pct >= 0 ? "+" : ""}${p.pct.toFixed(0)} %`).join(", ") || "aucune donnée"}. Records : ${s.prs.length}.`;
                      const r = await askCoach([{ role: "user", text: `${summary}\nDonne-moi ton avis en 5 lignes max et 2-3 changements concrets pour le mois prochain (objectif : prise de masse propre).` }]);
                      setCoach({ text: r.text, busy: false });
                    } catch (e) {
                      setCoach({ text: "", busy: false, err: e instanceof Error ? e.message : "Coach indisponible." });
                    }
                  }}
                >
                  {coach?.busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} className="text-accent" />} Avis du coach sur mon mois
                </button>
              ))}
            {coach?.err && <p className="text-xs text-warn">{coach.err}</p>}
          </section>

          <section className="card">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Dumbbell size={15} /> Séries par muscle <span className="text-xs font-normal text-muted">(par semaine, cible 10-20)</span>
            </p>
            <ul className="mt-2 space-y-1.5">
              {s.groups.map((g) => (
                <li key={g.group} className="flex items-center gap-2 text-xs">
                  <span className="w-20 shrink-0">{g.group}</span>
                  <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <div className="absolute inset-y-0 left-[50%] w-[50%] bg-accent/10" title="zone 10-20" />
                    <div className={`h-full rounded-full ${g.perWeek < 6 ? "bg-warn" : g.perWeek > 22 ? "bg-danger" : "bg-accent"}`} style={{ width: `${Math.min(100, (g.perWeek / 20) * 100)}%` }} />
                  </div>
                  <span className="w-8 shrink-0 text-right tabular-nums">{fr(g.perWeek, 1, false)}</span>
                </li>
              ))}
            </ul>
          </section>

          {s.progress.length > 0 && (
            <section className="card">
              <p className="text-sm font-semibold">Progression (force estimée vs avant)</p>
              <ul className="mt-2 divide-y divide-line text-sm">
                {s.progress.slice(0, 8).map((p) => (
                  <li key={p.name} className="flex justify-between py-1.5">
                    <span className="truncate">{p.name}</span>
                    <span className={`tabular-nums ${p.pct > 0 ? "text-accent" : "text-muted"}`}>
                      {fr(p.pct)} %
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {s.prs.length > 0 && (
            <section className="card">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Trophy size={15} className="text-carbs" /> {s.prs.length} record{s.prs.length > 1 ? "s" : ""} ce mois-ci
              </p>
              <ul className="mt-2 divide-y divide-line text-sm">
                {s.prs.slice(0, 8).map((p, i) => (
                  <li key={i} className="flex justify-between py-1.5">
                    <span className="truncate">{p.name}</span>
                    <span className="tabular-nums">
                      {p.weightKg} kg × {p.reps}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
