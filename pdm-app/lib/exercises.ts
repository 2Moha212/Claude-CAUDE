// Bibliothèque d'exercices de musculation / cardio, par groupe musculaire et matériel.

export const GROUPS = ["Pectoraux", "Dos", "Épaules", "Biceps", "Triceps", "Avant-bras", "Quadriceps", "Ischios", "Fessiers", "Mollets", "Abdos", "Lombaires", "Full body", "Cardio"] as const;
export type Group = (typeof GROUPS)[number];

export interface LibExercise {
  name: string;
  group: Group;
  equipment: string; // barre, haltères, machine, poulie, poids du corps, kettlebell, élastique, smith, cardio
}

const E = (group: Group, equipment: string, names: string[]) => names.map((name) => ({ name, group, equipment }));

export const EXERCISES: LibExercise[] = [
  // ---------- Pectoraux ----------
  ...E("Pectoraux", "barre", ["Développé couché", "Développé incliné barre", "Développé décliné barre", "Développé couché prise serrée", "Développé couché pause"]),
  ...E("Pectoraux", "haltères", ["Développé couché haltères", "Développé incliné haltères", "Développé décliné haltères", "Écarté couché haltères", "Écarté incliné haltères", "Pull-over haltère", "Squeeze press haltères"]),
  ...E("Pectoraux", "machine", ["Développé machine (chest press)", "Développé incliné machine", "Pec deck (butterfly)", "Développé couché Smith machine", "Développé incliné Smith machine"]),
  ...E("Pectoraux", "poulie", ["Écarté poulie vis-à-vis", "Écarté poulie basse (bas vers haut)", "Écarté poulie haute (haut vers bas)", "Développé à la poulie unilatéral"]),
  ...E("Pectoraux", "poids du corps", ["Pompes", "Pompes déclinées (pieds surélevés)", "Pompes inclinées", "Pompes diamant", "Pompes lestées", "Dips buste penché (pecs)"]),

  // ---------- Dos ----------
  ...E("Dos", "poids du corps", ["Tractions", "Tractions prise serrée", "Tractions supination (chin-up)", "Tractions lestées", "Tractions australiennes (rowing inversé)", "Tractions assistées"]),
  ...E("Dos", "barre", ["Rowing barre", "Rowing barre prise inversée", "Rowing Yates", "Rowing Pendlay", "Rowing T-bar", "Soulevé de terre", "Rack pull"]),
  ...E("Dos", "haltères", ["Rowing haltère", "Rowing haltères buste penché", "Rowing haltères sur banc incliné (chest supported)", "Shrug haltères"]),
  ...E("Dos", "poulie", ["Tirage vertical", "Tirage vertical prise serrée", "Tirage vertical prise neutre", "Tirage vertical unilatéral", "Tirage horizontal (rowing assis poulie)", "Tirage horizontal prise large", "Pull-over poulie haute (bras tendus)", "Face pull"]),
  ...E("Dos", "machine", ["Rowing machine (convergent)", "Tirage vertical machine", "Rowing T-bar machine", "Pull-over machine", "Shrug machine"]),
  ...E("Dos", "barre", ["Shrug barre"]),

  // ---------- Épaules ----------
  ...E("Épaules", "barre", ["Développé militaire", "Développé militaire assis barre", "Push press", "Rowing menton", "Développé nuque"]),
  ...E("Épaules", "haltères", ["Développé épaules haltères", "Développé Arnold", "Élévations latérales", "Élévations latérales assis", "Élévations latérales buste penché (oiseau)", "Élévations frontales", "Élévations latérales penché sur banc"]),
  ...E("Épaules", "poulie", ["Élévations latérales poulie", "Élévations frontales poulie", "Oiseau poulie (croisé)", "Rotation externe poulie"]),
  ...E("Épaules", "machine", ["Développé épaules machine", "Élévations latérales machine", "Reverse pec deck (arrière d'épaules)", "Développé militaire Smith machine"]),

  // ---------- Biceps ----------
  ...E("Biceps", "barre", ["Curl barre", "Curl barre EZ", "Curl pupitre barre EZ", "Curl araignée barre", "Drag curl"]),
  ...E("Biceps", "haltères", ["Curl haltères", "Curl alterné", "Curl marteau", "Curl incliné haltères", "Curl concentré", "Curl pupitre haltère", "Curl Zottman", "Curl araignée haltères"]),
  ...E("Biceps", "poulie", ["Curl poulie basse", "Curl poulie haute (double biceps)", "Curl marteau corde", "Curl Bayesian (poulie dans le dos)"]),
  ...E("Biceps", "machine", ["Curl machine (pupitre)"]),

  // ---------- Triceps ----------
  ...E("Triceps", "poids du corps", ["Dips", "Dips entre deux bancs", "Pompes serrées"]),
  ...E("Triceps", "barre", ["Barre au front (skull crusher)", "Développé couché prise serrée triceps", "JM press"]),
  ...E("Triceps", "haltères", ["Extension triceps haltère au-dessus de la tête", "Extension triceps haltères couché", "Kickback haltère", "Tate press"]),
  ...E("Triceps", "poulie", ["Extension triceps poulie", "Extension triceps corde", "Extension triceps poulie prise inversée", "Extension triceps poulie au-dessus de la tête", "Extension triceps unilatérale poulie"]),
  ...E("Triceps", "machine", ["Dips machine", "Extension triceps machine"]),

  // ---------- Avant-bras ----------
  ...E("Avant-bras", "barre", ["Curl poignets barre", "Curl poignets inversé", "Curl barre prise inversée"]),
  ...E("Avant-bras", "haltères", ["Farmer walk (marche du fermier)", "Curl poignets haltères"]),
  ...E("Avant-bras", "poids du corps", ["Suspension à la barre (dead hang)"]),

  // ---------- Quadriceps ----------
  ...E("Quadriceps", "barre", ["Squat", "Squat avant (front squat)", "Squat pause", "Squat box", "Fentes barre"]),
  ...E("Quadriceps", "haltères", ["Squat gobelet", "Fentes avant haltères", "Fentes arrière haltères", "Fentes marchées", "Squat bulgare", "Step-up haltères"]),
  ...E("Quadriceps", "machine", ["Presse à cuisses", "Presse à cuisses pieds serrés", "Hack squat", "Leg extension", "Squat Smith machine", "Pendulum squat", "Belt squat", "Sissy squat machine"]),
  ...E("Quadriceps", "poids du corps", ["Squat au poids du corps", "Pistol squat", "Sissy squat", "Chaise (wall sit)", "Squat sauté"]),

  // ---------- Ischios ----------
  ...E("Ischios", "barre", ["Soulevé de terre roumain", "Soulevé de terre jambes tendues", "Good morning"]),
  ...E("Ischios", "haltères", ["Soulevé de terre roumain haltères", "Soulevé de terre roumain unilatéral"]),
  ...E("Ischios", "machine", ["Leg curl allongé", "Leg curl assis", "Leg curl debout unilatéral", "Glute ham raise"]),
  ...E("Ischios", "poids du corps", ["Nordic curl", "Leg curl sur ballon"]),

  // ---------- Fessiers ----------
  ...E("Fessiers", "barre", ["Hip thrust", "Pont fessier barre (glute bridge)", "Soulevé de terre sumo"]),
  ...E("Fessiers", "machine", ["Hip thrust machine", "Abduction machine", "Kickback fessier machine", "Kickback fessier poulie"]),
  ...E("Fessiers", "poids du corps", ["Pont fessier", "Donkey kick", "Fire hydrant", "Monster walk élastique"]),

  // ---------- Mollets ----------
  ...E("Mollets", "machine", ["Mollets debout machine", "Mollets assis machine", "Mollets à la presse", "Mollets Smith machine"]),
  ...E("Mollets", "haltères", ["Mollets debout haltère unilatéral"]),
  ...E("Mollets", "poids du corps", ["Mollets sur marche", "Tibialis raise"]),

  // ---------- Abdos ----------
  ...E("Abdos", "poids du corps", ["Gainage (planche)", "Gainage latéral", "Crunch", "Crunch inversé", "Relevé de jambes suspendu", "Relevé de genoux suspendu", "Relevé de jambes au sol", "Mountain climbers", "Hollow body", "Dead bug", "Bicycle crunch", "Russian twist", "Ab wheel (roue abdominale)", "Dragon flag", "L-sit"]),
  ...E("Abdos", "poulie", ["Crunch poulie haute", "Pallof press", "Rotation buste poulie (woodchop)"]),
  ...E("Abdos", "machine", ["Crunch machine", "Relevé de jambes chaise romaine"]),

  // ---------- Lombaires ----------
  ...E("Lombaires", "machine", ["Extensions lombaires (banc à 45°)", "Extension lombaire machine"]),
  ...E("Lombaires", "poids du corps", ["Superman", "Bird dog"]),

  // ---------- Full body ----------
  ...E("Full body", "kettlebell", ["Kettlebell swing", "Turkish get-up", "Goblet squat kettlebell", "Clean kettlebell"]),
  ...E("Full body", "barre", ["Épaulé (power clean)", "Épaulé-jeté", "Arraché", "Thruster"]),
  ...E("Full body", "poids du corps", ["Burpees", "Sled push (traîneau)", "Corde à sauter", "Battle rope", "Wall ball"]),

  // ---------- Cardio ----------
  ...E("Cardio", "cardio", ["Marche inclinée", "Course tapis", "Vélo d'appartement", "Vélo elliptique", "Rameur", "Stepper (escalier)", "Assault bike", "SkiErg"]),
];

export const LIB_BY_NAME = new Map(EXERCISES.map((e) => [e.name.toLowerCase(), e]));

/** Groupe musculaire d'un nom d'exercice (bibliothèque, sinon devinette par mots-clés). */
export function groupOf(name: string): string {
  const hit = LIB_BY_NAME.get(name.trim().toLowerCase());
  if (hit) return hit.group;
  const n = name.toLowerCase();
  if (/pec|couch|écarté|ecarte|pompe/.test(n)) return "Pectoraux";
  if (/traction|rowing|tirage|dos/.test(n)) return "Dos";
  if (/épaule|epaule|militaire|latéral|lateral|oiseau/.test(n)) return "Épaules";
  if (/curl/.test(n) && !/leg/.test(n)) return "Biceps";
  if (/triceps|dips|front/.test(n)) return "Triceps";
  if (/squat|presse|leg ext|fente/.test(n)) return "Quadriceps";
  if (/leg curl|ischio|roumain/.test(n)) return "Ischios";
  if (/fess|hip|glute/.test(n)) return "Fessiers";
  if (/mollet/.test(n)) return "Mollets";
  if (/abdo|crunch|gainage|planche/.test(n)) return "Abdos";
  return "autre";
}
