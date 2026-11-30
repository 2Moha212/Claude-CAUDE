import type { BusRoute } from "./bus";

/** Script pour l'app gratuite Scriptable (widget iPhone) : prochains bus des deux sens, en direct depuis TBM. */
export function scriptableWidget(out: BusRoute, back: BusRoute, appUrl: string) {
  return `// PDM Tracker — widget Bus ${out.line} (Scriptable)
const KEY = "opendata-bordeaux-metropole-flux-gtfs-rt";
const BASE = "https://bdx.mecatran.com/utw/ws/siri/2.0/bordeaux/stop-monitoring.json";
const ROUTES = [
  { label: "→ ${out.to.name}", stop: "${out.from.ref}", line: "${out.lineRef}", dir: "${out.dir}" },
  { label: "→ ${back.to.name}", stop: "${back.from.ref}", line: "${back.lineRef}", dir: "${back.dir}" },
];
async function next(r) {
  const req = new Request(BASE + "?AccountKey=" + KEY + "&MonitoringRef=" + encodeURIComponent(r.stop));
  const j = await req.loadJSON();
  const v = (j.Siri.ServiceDelivery.StopMonitoringDelivery[0].MonitoredStopVisit || []).map(x => x.MonitoredVehicleJourney)
    .filter(m => m.LineRef.value === r.line && (!m.DirectionRef || m.DirectionRef.value === r.dir));
  return v.map(m => {
    const c = m.MonitoredCall;
    const aimed = new Date(c.AimedDepartureTime || c.AimedArrivalTime);
    const exp = c.ExpectedDepartureTime || c.ExpectedArrivalTime;
    const d = exp ? new Date(exp) : aimed;
    return { d, delay: exp ? Math.round((d - aimed) / 60000) : null };
  }).filter(b => b.d > new Date(Date.now() - 60000)).sort((a, b) => a.d - b.d).slice(0, 2);
}
const w = new ListWidget();
w.backgroundColor = new Color("#0a0b0d");
w.url = "${appUrl}bus/";
w.refreshAfterDate = new Date(Date.now() + 5 * 60000);
const t = w.addText("🚌 Bus ${out.line}");
t.font = Font.boldSystemFont(14); t.textColor = new Color("#ff5a5f");
for (const r of ROUTES) {
  w.addSpacer(4);
  const l = w.addText(r.label); l.font = Font.mediumSystemFont(11); l.textColor = Color.gray();
  try {
    const bs = await next(r);
    if (!bs.length) { const n = w.addText("—"); n.textColor = Color.white(); }
    for (const b of bs) {
      const min = Math.max(0, Math.round((b.d - new Date()) / 60000));
      const hh = b.d.toTimeString().slice(0, 5);
      const s = w.addText(min + " min · " + hh + (b.delay === null ? "" : b.delay >= 2 ? " +" + b.delay : " ✓"));
      s.font = Font.systemFont(13); s.textColor = b.delay !== null && b.delay >= 2 ? new Color("#fbbf24") : Color.white();
    }
  } catch (e) { const n = w.addText("TBM indisponible"); n.textColor = Color.gray(); }
}
Script.setWidget(w);
if (config.runsInApp) w.presentSmall();
Script.complete();
`;
}
