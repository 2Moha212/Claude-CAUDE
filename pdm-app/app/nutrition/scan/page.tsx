"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loading, PageHeader } from "@/components/ui";
import MealScanner from "@/components/MealScanner";
import { isValidDay, toDayString } from "@/lib/dates";
import { getDaySummary } from "@/lib/data";
import { useData } from "@/lib/useData";

export default function ScanPage() {
  return (
    <>
      <PageHeader title="Scanner un repas" subtitle="Photo → aliments, grammages et macros" />
      <Suspense fallback={<Loading lines={1} />}>
        <Scan />
      </Suspense>
    </>
  );
}

function Scan() {
  const param = useSearchParams().get("date");
  const data = useData(async () => {
    const day = isValidDay(param) ? param : toDayString();
    return { day, left: (await getDaySummary(day)).left };
  }, [param]);
  if (!data) return <Loading lines={1} />;
  return <MealScanner date={data.day} kcalLeft={Math.round(data.left.kcal)} />;
}
