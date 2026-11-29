"use client";

import { useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createWorkout } from "@/lib/actions/sport";

/** Crée une séance (modèle ou libre) puis ouvre l'écran de saisie. */
export default function StartWorkout({ templateId, name, className, children }: { templateId?: number | null; name?: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const id = await createWorkout({ templateId, name });
          router.push(`/sport/seance/?id=${id}`);
        })
      }
    >
      {children}
    </button>
  );
}
