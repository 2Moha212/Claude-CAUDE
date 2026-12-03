// Modèles stockés dans IndexedDB (une « table » = un object store, clé `id` auto-incrémentée).

export interface Profile {
  id: number; // toujours 1
  name: string;
  sex: string; // "H" | "F"
  age: number;
  heightCm: number;
  weightKg: number;
  activity: string; // sedentaire | leger | modere | actif | tres_actif
  surplus: number;
  proteinPerKg: number;
  fatPerKg: number;
  addExerciseCalories: boolean;
  budgetAmount: number;
  budgetPeriod: string; // "week" | "month"
  // Planning automatique (lib/planner.ts) : période couverte et emploi du temps utilisé
  planFrom?: string | null;
  planTo?: string | null;
  planBuiltFor?: string | null;
  // Sommeil
  sleepTargetH?: number; // objectif d'heures de sommeil (défaut 8)
  alarmWeek?: string | null; // heure de l'alarme du lundi au vendredi (HH:MM)
  alarmWeekend?: string | null; // samedi et dimanche
  waterGoalMl?: number | null; // objectif d'eau perso (sinon calculé)
  // Marche inclinée (réglages par défaut : 12 %, 4 km/h, 20 min)
  walkIncline?: number | null;
  walkSpeedKmh?: number | null;
  walkMin?: number | null;
  // Bus TBM (temps réel) : arrêts aller / retour et temps de marche jusqu'à l'arrêt
  busOut?: { lineRef: string; line: string; dir: string; from: { ref: string; name: string }; to: { ref: string; name: string } } | null;
  busBack?: { lineRef: string; line: string; dir: string; from: { ref: string; name: string }; to: { ref: string; name: string } } | null;
  busWalkMin?: number | null;
}

export interface WeightLog {
  id: number;
  date: string; // YYYY-MM-DD (unique)
  weightKg: number;
  waistCm?: number | null; // tour de taille au nombril (facultatif)
}

/** Photo de progression (JPEG compressé en data URL, reste sur l'appareil). */
export interface ProgressPhoto {
  id: number;
  date: string;
  pose: "face" | "profil" | "dos";
  dataUrl: string;
  weightKg: number | null;
}

/** Aliment perso mémorisé (saisie libre, étiquette…) : valeurs pour 100 g + portion habituelle. */
export interface MyFood {
  id: number;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  portionG: number;
  uses: number;
  lastUsed: number;
}

/** Session de révision (Pomodoro). */
export interface StudyLog {
  id: number;
  date: string;
  subject: string; // titre de l'examen / matière
  minutes: number;
  note: string | null; // ce qui a été révisé
  createdAt: number;
}

export interface FoodEntry {
  id: number;
  date: string;
  time: string; // HH:MM
  mealType: string; // petit_dej | dejeuner | collation | diner
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  source: string; // manuel | photo | recette
}

export interface PantryItem {
  id: number;
  name: string;
  foodKey: string | null;
  category: string;
  quantity: number;
  unit: string; // g | ml | piece
  gramsPerUnit: number | null;
  quantityBought: number;
  pricePaid: number;
  kcal100: number;
  protein100: number;
  carbs100: number;
  fat100: number;
}

export interface Expense {
  id: number;
  date: string;
  amount: number;
  store: string;
  note: string | null;
}

export interface Exercise {
  id: number;
  name: string; // unique
  muscleGroup: string;
}

export interface WorkoutTemplate {
  id: number;
  name: string;
}

export interface TemplateExercise {
  id: number;
  templateId: number;
  exerciseId: number;
  order: number;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
}

export interface Workout {
  id: number;
  date: string;
  name: string;
  notes: string | null;
  templateId: number | null;
  // Organisation de la séance (facultatif) : ordre des exercices, exercices ajoutés, exercices retirés
  order?: number[] | null;
  extra?: number[] | null;
  hidden?: number[] | null;
}

export interface WorkoutSet {
  id: number;
  workoutId: number;
  exerciseId: number;
  order: number;
  weightKg: number;
  reps: number;
  rpe: number | null;
  note: string | null;
  isPR: boolean;
  createdAt: number; // timestamp ms
}

export interface Activity {
  id: number;
  date: string;
  type: string;
  durationMin: number;
  intensity: string;
  distanceKm: number | null;
  kcal: number;
  notes: string | null;
}

export interface ScheduleEvent {
  id: number;
  title: string;
  type: string; // cours | examen | muscu | foot | repas | revision | trajet | rdv | autre
  dayOfWeek: number | null; // 1 = lundi … 7 = dimanche (récurrent)
  date: string | null; // ponctuel
  startTime: string;
  endTime: string;
  location: string | null;
  notes: string | null;
  templateId: number | null;
  source?: string | null; // "kedge-2026-11" = emploi du temps importé, "plan" = généré par lib/planner.ts, "override" = séance changée pour un jour
  skipDates?: string[] | null; // créneau récurrent : jours où il est remplacé (séance changée ce jour-là)
}

export interface ShoppingItem {
  id: number;
  name: string;
  quantity: string | null; // texte libre : « 1 kg », « x2 »
  foodKey: string | null;
  done: boolean;
  createdAt: number;
}

export interface Todo {
  id: number;
  title: string;
  date: string | null; // YYYY-MM-DD
  time: string | null; // HH:MM
  remindMin: number | null; // rappel N minutes avant
  notes: string | null;
  done: boolean;
  createdAt: number;
  eventId: number | null; // créneau associé dans le planning
  notifiedAt?: number | null;
}

export interface SleepLog {
  id: number;
  date: string; // jour du réveil (YYYY-MM-DD)
  bedAt: string; // "YYYY-MM-DDTHH:MM" heure locale du coucher
  wakeAt: string; // "YYYY-MM-DDTHH:MM" heure locale du réveil
  quality: number | null; // 1 à 5
  source: string; // bouton | estimé | manuel
  kind?: "nuit" | "sieste"; // absent = nuit
  note: string | null;
}

export interface WaterLog {
  id: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  ml: number;
}

export interface SessionCheck {
  id: number;
  date: string; // jour de la séance
  eventId: number; // créneau du planning
  title: string;
  type: string; // muscu | foot | autre
  status: "fait" | "pas_fait";
  reason: string | null;
  activityId: number | null; // activité cardio/foot ajoutée automatiquement
}

export interface Tables {
  profile: Profile;
  weightLogs: WeightLog;
  foodEntries: FoodEntry;
  pantry: PantryItem;
  expenses: Expense;
  exercises: Exercise;
  templates: WorkoutTemplate;
  templateExercises: TemplateExercise;
  workouts: Workout;
  sets: WorkoutSet;
  activities: Activity;
  events: ScheduleEvent;
  shopping: ShoppingItem;
  todos: Todo;
  sleep: SleepLog;
  water: WaterLog;
  checks: SessionCheck;
  photos: ProgressPhoto;
  study: StudyLog;
  myFoods: MyFood;
}

export type TableName = keyof Tables;
export type NewRow<T extends TableName> = Omit<Tables[T], "id">;
