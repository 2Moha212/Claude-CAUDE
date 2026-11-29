# PDM Tracker — guide du projet

PWA mobile-first (installable iPhone / Android) de suivi **nutrition & prise de masse**, **frigo / budget courses**, **sport** et **planning en direct**. Tout tourne en local : Next.js + SQLite, aucune infra externe. Seule l'analyse photo appelle une API Vision (facultative).

## Commandes

```bash
npm install            # dépendances (+ génère le client Prisma)
npm run setup          # crée prisma/dev.db et charge les données de démo
npm run dev            # http://localhost:3000 (développement)
npm run build          # prisma generate + next build (vérifie aussi les types)
npm start              # serveur de production (après build)
npm run db:reset       # remet les données de démo (vide toutes les tables puis seed)
npm run lint           # tsc --noEmit
npx prisma studio      # explorer la base
```

Clé Vision : `cp .env.local.example .env.local` puis `AI_API_KEY=...` (clé `sk-ant-…` → Claude, autre `sk-…` → OpenAI). Sans clé, le scanner fonctionne en **mode démo** (assiette type).

## Stack

Next.js 15 (App Router, Server Components + Server Actions) · TypeScript strict · Tailwind CSS v4 (tokens dans `app/globals.css`, `@utility` pour `card`, `btn-primary`, `input`…) · Lucide · Prisma 6 + SQLite (`prisma/dev.db`, URL en dur dans le schéma) · `@anthropic-ai/sdk` + zod (sortie structurée).

## Architecture

```
app/
  layout.tsx            coque : <main> + BottomNav fixe (5 onglets) + enregistrement du service worker
  manifest.ts           manifeste PWA ; public/sw.js = cache hors ligne ; public/icons/* = icônes
  page.tsx              Accueil : bandeau « En direct », kcal restantes, séance du jour, budget, records
  nutrition/            bilan du jour (anneau + barres macros), journal, ajout manuel ; ?date=YYYY-MM-DD
  nutrition/scan/       scanner photo (capture="environment" / galerie) → ajustement des grammages → validation
  profil/               profil PDM (TDEE, surplus 300-500, macros), pesées et rythme de prise (kg/mois)
  frigo/                ?tab=stock | idees | budget
  sport/                ?tab=muscu | cardio ; seance/[id] (saisie des séries) ; exercice/[id] (historique)
  planning/             ?view=jour | semaine & day=YYYY-MM-DD ; ajout / édition / suppression de créneaux
  api/analyze/route.ts  POST {image: dataURL} → analyse Vision ; GET → fournisseur actif
  actions/*.ts          Server Actions (nutrition, pantry, sport, planning) + revalidatePath
components/             UI client (LiveBanner, MealScanner, SetLogger, EventForm, ProfileForm…) et ui.tsx (Ring, ProgressBar, Tabs…)
lib/
  nutrition.ts          Mifflin-St Jeor × activité + surplus ; P = g/kg, L = g/kg, G = reste
  foods.ts              base d'aliments (macros / 100 g, prix moyen / kg) + matchFood()
  recipes.ts            recettes (ingrédients par portion)
  mealgen.ts            générateur d'idées : stock × kcal/macros restants × coût par portion
  budget.ts             période semaine/mois, rythme attendu, projection, alertes
  sport.ts              MET → kcal, 1RM Epley, setScore (reps si poids du corps), conseils de surcharge progressive
  progress.ts           historique d'un exercice par séance
  vision.ts             Claude (beta.messages.parse + zod, fallbacks "default") / OpenAI (fetch) / démo
  data.ts               requêtes partagées (bilan du jour, budget, créneaux du jour)
  dates.ts              dates locales en chaînes "YYYY-MM-DD", jours ISO 1=lundi…7=dimanche
prisma/schema.prisma, prisma/seed.ts
```

Conventions : toutes les dates sont des chaînes locales `YYYY-MM-DD` (pas de `DateTime` pour les jours → pas de décalage de fuseau) ; heures en `HH:MM`. Pages dynamiques (`force-dynamic`), mutations via Server Actions puis `revalidatePath("/", "layout")`. Champs de formulaire en 16 px (pas de zoom iOS). Pas de défilement horizontal : la largeur est limitée à `max-w-xl`.

## Schéma de données (SQLite)

| Modèle | Rôle | Champs clés |
|---|---|---|
| `Profile` (id = 1) | profil PDM + budget | sex, age, heightCm, weightKg, activity, surplus, proteinPerKg, fatPerKg, addExerciseCalories, budgetAmount, budgetPeriod (week/month) |
| `WeightLog` | pesées | date (unique), weightKg |
| `FoodEntry` | journal alimentaire | date, time, mealType (petit_dej/dejeuner/collation/diner), name, grams, kcal, protein, carbs, fat, source (manuel/photo/recette) |
| `PantryItem` | frigo / placards | name, foodKey → lib/foods, quantity, unit (g/ml/piece), gramsPerUnit, quantityBought, pricePaid, macros / 100 g |
| `Expense` | tickets de courses | date, amount, store, note |
| `Exercise` | exercices | name (unique), muscleGroup |
| `WorkoutTemplate` / `TemplateExercise` | séances types | ordre, targetSets, targetRepsMin/Max |
| `Workout` / `WorkoutSet` | séances et séries | date, templateId ; weightKg, reps, rpe, note, isPR |
| `Activity` | cardio & foot | type (foot_salle, foot_terrain, course, velo, hiit, marche_inclinee), durationMin, intensity, distanceKm, kcal |
| `ScheduleEvent` | planning | title, type (cours/muscu/foot/repas/autre), dayOfWeek (récurrent) **ou** date (ponctuel), startTime, endTime, location, templateId |

## Règles métier

- **Objectif kcal** = TDEE + surplus (+ kcal du cardio si `addExerciseCalories`, désactivé par défaut pour éviter le double comptage avec le niveau d'activité).
- **Kcal sport** = (MET − 1) × poids × heures ; course avec distance : ≈ 1 kcal/kg/km.
- **Record (PR)** : série dont le 1RM estimé (ou les reps au poids du corps) dépasse tout l'historique de l'exercice, ou charge jamais soulevée.
- **Surcharge progressive** : double progression — reps jusqu'au haut de la fourchette, puis +2,5 kg (≥ 40 kg) ou +1 kg.
- **Budget** : alerte si dépensé > rythme attendu × 1,15 ou > budget ; projection = moyenne/jour × jours de la période.
- **Idées repas** : portion mise à l'échelle (×0,6 à ×1,6) vers min(kcal restantes, 950) ; score = proximité kcal + densité protéique − coût − ingrédients manquants. « J'ai mangé ça » écrit au journal et décrémente le stock.
