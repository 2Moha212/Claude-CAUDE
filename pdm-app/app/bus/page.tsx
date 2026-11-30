"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight, Bell, Bus, Copy, Footprints, Settings2, Smartphone } from "lucide-react";
import { busAlertOn, setBusAlert } from "@/components/BusWatcher";
import { scriptableWidget } from "@/lib/widget";
import { BASE } from "@/lib/basePath";
import { Delay, minutesUntil, RefreshButton, useBuses } from "@/components/Bus";
import { Loading, PageHeader } from "@/components/ui";
import { busSettings, DEFAULT_BACK, DEFAULT_OUT, hm, lineStops, saveBusSettings, type BusRoute, type BusStop } from "@/lib/bus";
import { get } from "@/lib/idb";
import { useData } from "@/lib/useData";

export default function BusPage() {
  const profile = useData(() => get("profile", 1), []);
  const s = profile ? busSettings(profile) : null;
  return (
    <>
      <PageHeader title="Bus en direct" subtitle="Horaires TBM temps réel (retards compris)" />
      {!s ? (
        <Loading />
      ) : (
        <>
          <RouteCard title="Aller → KEDGE" route={s.out} walkMin={s.walkMin} which="busOut" fallback={DEFAULT_OUT} />
          <RouteCard title="Retour → maison" route={s.back} walkMin={0} which="busBack" fallback={DEFAULT_BACK} />
          <WalkSetting value={s.walkMin} />
          <AlertSetting />
          <WidgetCard out={s.out} back={s.back} />
          <p className="mt-4 px-1 text-[11px] leading-relaxed text-muted">
            Données ouvertes TBM / Bordeaux Métropole, rafraîchies toutes les 30 s. Le temps réel couvre environ les 2 prochaines heures : au-delà, rien
            n&apos;est encore annoncé. « théorique » = bus pas encore suivi en direct.
          </p>
        </>
      )}
    </>
  );
}

function RouteCard({ title, route, walkMin, which, fallback }: { title: string; route: BusRoute; walkMin: number; which: "busOut" | "busBack"; fallback: BusRoute }) {
  const { buses, error, updatedAt, refresh } = useBuses(route);
  const [edit, setEdit] = useState(false);
  const list = (buses ?? []).slice(0, 6);

  return (
    <section className="card mt-3" data-testid={which}>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <span className="rounded-md bg-[#e30613] px-1.5 py-0.5 text-xs font-bold text-white">{route.line}</span> {title}
        </h2>
        <RefreshButton onClick={refresh} updatedAt={updatedAt} />
      </div>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
        {route.from.name} <ArrowLeftRight size={11} /> {route.to.name}
        <button className="ml-auto flex items-center gap-1 text-accent" onClick={() => setEdit(!edit)}>
          <Settings2 size={12} /> Arrêts
        </button>
      </p>
      {edit && <StopEditor route={route} which={which} fallback={fallback} onDone={() => setEdit(false)} />}

      {error ? (
        <p className="mt-3 text-sm text-danger">{error}</p>
      ) : !buses ? (
        <p className="mt-3 text-sm text-muted">Chargement…</p>
      ) : list.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Aucun bus annoncé dans les 2 prochaines heures.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {list.map((b) => {
            const m = minutesUntil(b.departure);
            const leave = walkMin ? minutesUntil(b.departure) - walkMin : null;
            return (
              <li key={b.journey + b.aimed.toISOString()} className="flex items-center gap-3 py-2">
                <div className="w-14 shrink-0 text-center">
                  <p className="text-lg font-bold tabular-nums">{m <= 0 ? "0" : m}</p>
                  <p className="-mt-1 text-[10px] text-muted">min</p>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p>
                    <b className="tabular-nums">{hm(b.departure)}</b>
                    {b.realtime && b.delayMin !== 0 && <span className="ml-1 text-xs text-muted line-through">{hm(b.aimed)}</span>} <Delay b={b} />
                  </p>
                  <p className="truncate text-xs text-muted">
                    {b.arrival ? `Arrivée ${route.to.name} ${hm(b.arrival)}` : `Direction ${b.destination}`}
                  </p>
                </div>
                {leave !== null && (
                  <p className={`shrink-0 text-right text-[11px] ${leave < 0 ? "text-muted line-through" : leave <= 3 ? "font-semibold text-warn" : "text-muted"}`}>
                    <Footprints size={11} className="inline" /> pars
                    <br />
                    {leave <= 0 ? "maintenant" : `dans ${leave} min`}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function StopEditor({ route, which, fallback, onDone }: { route: BusRoute; which: "busOut" | "busBack"; fallback: BusRoute; onDone: () => void }) {
  const [stops, setStops] = useState<BusStop[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    lineStops(route.lineRef)
      .then(setStops)
      .catch(() => setErr(true));
  }, [route.lineRef]);

  // Plusieurs quais portent le même nom (un par sens) : on regroupe par nom et on garde le quai qui voit passer le bon sens.
  const names = stops ? [...new Set(stops.map((x) => x.name))] : [];
  const choose = async (field: "from" | "to", name: string) => {
    const quays = stops!.filter((x) => x.name === name);
    const pick = quays.find((q) => q.ref === route[field].ref) ?? (await bestQuay(quays, route)) ?? quays[0];
    await saveBusSettings({ [which]: { ...route, [field]: pick } });
  };

  return (
    <div className="mt-2 space-y-2 rounded-lg bg-surface-2 p-2 text-sm">
      {err ? (
        <p className="text-danger">Liste des arrêts indisponible.</p>
      ) : !stops ? (
        <p className="text-muted">Chargement des arrêts…</p>
      ) : (
        (["from", "to"] as const).map((f) => (
          <label key={f} className="flex items-center gap-2">
            <span className="w-14 text-xs text-muted">{f === "from" ? "Départ" : "Arrivée"}</span>
            <select className="input flex-1" value={route[f].name} onChange={(e) => choose(f, e.target.value)}>
              {names.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        ))
      )}
      <div className="flex justify-between text-xs">
        <button className="text-muted" onClick={() => saveBusSettings({ [which]: null }).then(onDone)}>
          Arrêts par défaut ({fallback.from.name} → {fallback.to.name})
        </button>
        <button className="font-semibold text-accent" onClick={onDone}>
          OK
        </button>
      </div>
    </div>
  );
}

/** Parmi les quais d'un arrêt, celui où passe la ligne dans le bon sens (vérifié en temps réel). */
async function bestQuay(quays: BusStop[], route: BusRoute): Promise<BusStop | null> {
  if (quays.length < 2) return quays[0] ?? null;
  const { nextBuses } = await import("@/lib/bus");
  for (const q of quays) {
    try {
      const r = await nextBuses({ ...route, from: q, to: q });
      if (r.length) return q;
    } catch {
      /* suivant */
    }
  }
  return null;
}

function WalkSetting({ value }: { value: number }) {
  return (
    <div className="card mt-3 flex items-center gap-3 py-3 text-sm">
      <Footprints size={16} className="text-muted" />
      <span className="flex-1">Marche de chez toi à l&apos;arrêt</span>
      <select className="input w-24" value={value} onChange={(e) => saveBusSettings({ busWalkMin: Number(e.target.value) })}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15].map((m) => (
          <option key={m} value={m}>
            {m} min
          </option>
        ))}
      </select>
      <Bus size={16} className="text-muted" />
    </div>
  );
}

function AlertSetting() {
  const [on, setOn] = useState(true);
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => {
    setOn(busAlertOn());
    setPerm("Notification" in window ? Notification.permission : "unsupported");
  }, []);
  return (
    <div className="card mt-3 space-y-2 text-sm">
      <label className="flex items-center gap-3">
        <Bell size={16} className="text-muted" />
        <span className="flex-1">
          <span className="block font-medium">Rappel « Pars maintenant »</span>
          <span className="block text-xs text-muted">Avant tes trajets école / maison du planning, ~5 min avant de devoir partir (retards compris).</span>
        </span>
        <input
          type="checkbox"
          className="h-5 w-5 accent-[#a3e635]"
          checked={on}
          onChange={(e) => {
            setOn(e.target.checked);
            setBusAlert(e.target.checked);
          }}
        />
      </label>
      {on && perm === "default" && (
        <button className="btn-ghost w-full text-xs" onClick={() => Notification.requestPermission().then(setPerm)}>
          Autoriser les notifications
        </button>
      )}
      <p className="text-[11px] text-muted">
        Marche quand l&apos;appli est ouverte ou utilisée récemment (iPhone : garde-la ouverte en arrière-plan le matin). Pas de serveur = pas d&apos;alerte appli fermée.
      </p>
    </div>
  );
}

function WidgetCard({ out, back }: { out: BusRoute; back: BusRoute }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <div className="card mt-3 space-y-2 text-sm">
      <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen(!open)}>
        <Smartphone size={16} className="text-muted" />
        <span className="flex-1">
          <span className="block font-medium">Widget bus sur l&apos;écran d&apos;accueil iPhone</span>
          <span className="block text-xs text-muted">Prochains bus des deux sens sans ouvrir l&apos;appli</span>
        </span>
        <span className="text-xs text-accent">{open ? "Fermer" : "Installer"}</span>
      </button>
      {open && (
        <>
          <ol className="list-decimal space-y-1 pl-5 text-xs text-muted">
            <li>
              Installe l&apos;appli gratuite <b className="text-text">Scriptable</b> (App Store).
            </li>
            <li>Copie le script ci-dessous.</li>
            <li>
              Dans Scriptable : <b className="text-text">+</b> → colle → nomme-le « Bus 34 ».
            </li>
            <li>
              Écran d&apos;accueil : appui long → <b className="text-text">+</b> → Scriptable → petit widget → touche-le → Script : « Bus 34 ».
            </li>
          </ol>
          <button
            className="btn-primary w-full"
            onClick={async () => {
              await navigator.clipboard.writeText(scriptableWidget(out, back, `${location.origin}${BASE}/`));
              setCopied(true);
            }}
          >
            <Copy size={16} /> {copied ? "Script copié ✅" : "Copier le script"}
          </button>
          <p className="text-[11px] text-muted">iOS rafraîchit les widgets toutes les ~5-15 min : pour la minute près, touche le widget (ouvre la page Bus).</p>
        </>
      )}
    </div>
  );
}
