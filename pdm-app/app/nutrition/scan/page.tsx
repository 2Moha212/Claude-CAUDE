import { PageHeader } from "@/components/ui";
import MealScanner from "@/components/MealScanner";
import { aiProvider } from "@/lib/vision";
import { isValidDay, toDayString } from "@/lib/dates";
import { getDaySummary } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function ScanPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const sp = await searchParams;
  const day = isValidDay(sp.date) ? sp.date : toDayString();
  const { left } = await getDaySummary(day);
  return (
    <>
      <PageHeader title="Scanner un repas" subtitle="Photo → aliments, grammages et macros" />
      <MealScanner date={day} provider={aiProvider() ?? "demo"} kcalLeft={Math.round(left.kcal)} />
    </>
  );
}
