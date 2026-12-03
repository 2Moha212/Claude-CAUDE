# PDM Tracker — guide du projet

PWA mobile-first **100 % statique** (installable iPhone / Android) : nutrition & prise de masse, frigo / budget courses, sport, planning en direct. Aucun serveur, aucune base distante : **toutes les données sont dans IndexedDB, sur l'appareil**. Publiée sur GitHub Pages : https://2moha212.github.io/Claude-CAUDE/pdm-app/ (l'appli d'audit reste à la racine `/Claude-CAUDE/`).

## Commandes

```bash
npm install
npm run dev        # http://localhost:3000/Claude-CAUDE/pdm-app/  (basePath actif aussi en dev)
npm run build      # export statique dans out/ (vérifie aussi les types)
npm run preview    # assemble le site complet (audit + pdm-app) et le sert sur http://localhost:4173/Claude-CAUDE/pdm-app/
npm run lint       # tsc --noEmit
```

## Déploiement

`.github/workflows/pages.yml` (à la racine du dépôt) : à chaque push sur la branche par défaut (`claude/kedge-training-app-ne9a0z`) ou à la main (workflow_dispatch) → `npm ci && npm run build` dans `pdm-app/` → `pdm-app/scripts/assemble-site.sh _site` (fichiers de l'audit à la racine + `pdm-app/out` dans `_site/pdm-app/`) → `actions/deploy-pages`. Prérequis : Settings → Pages → Source « GitHub Actions ».

Le service worker de l'audit (`/sw.js`, scope `/Claude-CAUDE/`) ignore `/pdm-app/` ; celui de PDM (`public/sw.js`, scope `/Claude-CAUDE/pdm-app/`) pré-cache les pages (hors ligne).

## Contraintes de l'export statique

- `next.config.ts` : `output: "export"`, `basePath: "/Claude-CAUDE/pdm-app"`, `trailingSlash: true`. Pas de Server Actions, de route API, de `cookies()`/`headers()`, ni de routes dynamiques `[id]`.
- Paramètres dans la query string : `/sport/seance/?id=12`, `/nutrition/?date=YYYY-MM-DD`, `/frigo/?tab=idees`, `/planning/?day=…&view=semaine`. Toute page qui lit `useSearchParams()` est enveloppée dans `<Suspense>`.
- Liens internes avec slash final (`/frigo/`). `next/link` et le routeur ajoutent le basePath ; pour une URL brute (icône, sw.js) utiliser `asset()` de `lib/basePath.ts`.
- Rendu : le HTML pré-généré n'affiche que des squelettes (`<Loading/>`) ; les données (et la date du jour) ne sont lues qu'au montage côté navigateur → pas d'écart d'hydratation.
- Scanner photo : sans clé → mode démo (`lib/demoScan.ts`). Avec une clé de l'utilisateur (Profil → Analyse photo ; `lib/aiKey.ts`, `localStorage` de l'appareil uniquement, jamais dans le code ni les sauvegardes), l'analyse est faite **depuis le navigateur** :
  - **Gemini** (par défaut, offre gratuite) : `lib/visionGemini.ts`. Trois façons de joindre Gemini essayées dans l'ordre et mémorisées (`pdm-gemini-transport`) : REST `generativelanguage.googleapis.com/v1beta` avec en-tête `x-goog-api-key`, la même avec `?key=`, puis (clés « AQ.… ») Vertex AI express `aiplatform.googleapis.com/v1/publishers/google/models/{m}:generateContent?key=`. Délai max 90 s. Bouton « Diagnostic » dans Profil (`diagnoseGemini`) ; modèles choisis automatiquement via `models.list` (Flash du plus récent au plus léger, liste mémorisée), `responseSchema` JSON, repli sans schéma. Si Gemini gratuit est saturé (5xx) ou limité (429) : un nouvel essai, puis relais sur le modèle suivant ; le modèle qui a répondu reste prioritaire 30 min ; 404 → liste rechargée ;
  - **Claude** (option payante) : `lib/vision.ts`, `@anthropic-ai/sdk` avec `dangerouslyAllowBrowser`, `claude-opus-5-5`, sortie structurée zod, `fallbacks: "default"`.
  Consigne et schéma communs : `lib/mealPrompt.ts`.
- **Chat nutrition** (`components/NutritionChat.tsx`, onglet Nutrition) : texte libre (« 1 scoop de whey + une banane »), question ou photo → `chatMealGemini` / `chatMealClaude` (schéma `ChatSchema` = aliments + `reply`, contexte du jour : objectifs, restant, déjà mangé). Sans clé ou IA indisponible → `lib/localParse.ts` (lecture locale avec la base d'aliments : quantités, unités scoop / cuillère / tranche / verre / canette, portions par défaut). Historique par jour en `sessionStorage`. Modules chargés en import dynamique.

## Architecture

```
app/                    pages client ("use client") : / · nutrition/ · nutrition/scan/ · profil/ · frigo/ · sport/ · sport/seance/ · sport/exercice/ · planning/ · todo/ (?tab=courses|rappels) · coach/ · bilan/ (?date=)
  layout.tsx            coque (serveur, statique) : <main>, BottomNav, RegisterSW, métadonnées PWA
components/             LiveBanner, MealScanner, SetLogger, EventForm, ProfileForm, ManualFoodForm, CookButton, StartWorkout, ui.tsx
lib/
  idb.ts                IndexedDB : all/get/add/put/update/remove/clearAll/addMany + subscribe/notify (BroadcastChannel entre onglets)
  useData.ts            hook useData(fn, deps) : lit la base, relit à chaque notify()
  seed.ts               ensureReady() : données de démo au premier lancement ; resetDemo()
  planner.ts            planning automatique : trajets (30 min) autour des cours en présentiel, séances récurrentes
                        décalées sur le créneau libre le plus proche, blocs de révision (1 h 30) avant chaque partiel
  timetable.ts          emploi du temps KEDGE (cours + examens datés) ; applyTimetable() remplace les cours sans toucher au sport/repas
  backup.ts             export / import JSON de toutes les tables
  actions/*.ts          écritures (nutrition, pantry, sport, planning) → notify()
  data.ts               lectures partagées : profil, bilan du jour, budget, créneaux d'un jour
  types.ts              types des tables
  foods.ts / foodsExtra.ts  base d'aliments (~270 : bruts, plats, fast-food, snacks, boissons ; macros / 100 g, poids par pièce, prix moyen)
  nutrition.ts recipes.ts mealgen.ts budget.ts sport.ts progress.ts events.ts dates.ts format.ts
public/                 manifest.webmanifest, sw.js, icons/
scripts/assemble-site.sh
```

Convention : dates en chaînes locales `YYYY-MM-DD`, heures `HH:MM`. Toute écriture passe par `lib/actions/*` et se termine par `notify()`.

## Tables IndexedDB (base `pdm-tracker`, clé `id` auto-incrémentée)

| Table | Contenu | Champs clés |
|---|---|---|
| `profile` (id = 1) | profil PDM + budget | sex, age, heightCm, weightKg, activity, surplus, proteinPerKg, fatPerKg, addExerciseCalories, budgetAmount, budgetPeriod |
| `weightLogs` | pesées | date (une par jour), weightKg, waistCm (facultatif) |
| `foodEntries` | journal | date, time, mealType, name, grams, kcal, protein, carbs, fat, source (manuel/photo/recette) |
| `pantry` | frigo / placards | name, foodKey → lib/foods, quantity, unit (g/ml/piece), gramsPerUnit, quantityBought, pricePaid, macros / 100 g |
| `expenses` | tickets | date, amount, store, note |
| `exercises` | exercices | name (unique, insensible à la casse), muscleGroup |
| `templates` / `templateExercises` | séances types | templateId, exerciseId, order, targetSets, targetRepsMin/Max |
| `workouts` / `sets` | séances, séries | date, templateId, order / extra / hidden (organisation de la séance) ; workoutId, exerciseId, weightKg, reps, rpe, note, isPR, createdAt |
| `activities` | cardio & foot | type, durationMin, intensity, distanceKm, kcal |
| `shopping` | liste de courses | name, quantity (texte), foodKey, done |
| `todos` | rappels / choses à faire | title, date, time, remindMin, notes, done, eventId (créneau « rdv » associé), notifiedAt |
| `sleep` | nuits et siestes | date (jour du réveil), bedAt / wakeAt (`YYYY-MM-DDTHH:MM` local), quality 1-5, source (bouton / estimé / manuel), kind (`sieste`, absent = nuit) |
| `water` | eau | date, time, ml |
| `checks` | séances prévues faites / pas faites | date, eventId, title, type, status (fait / pas_fait), reason, activityId |
| `photos` | photos de progression | date, pose (face / profil / dos), dataUrl (JPEG 900 px), weightKg |
| `myFoods` | aliments perso mémorisés | name, kcal / protein / carbs / fat pour 100 g, portionG (portion habituelle), uses, lastUsed |
| `study` | sessions de révision | date, subject (titre de l'examen), minutes, note, createdAt |
| `events` | planning | title, type (cours/examen/muscu/foot/repas/autre), dayOfWeek (récurrent) **ou** date (ponctuel), startTime, endTime, location, templateId, source (`kedge-AAAA-MM` si importé) |

Changer le schéma : incrémenter `DB_VERSION` dans `lib/idb.ts` et migrer dans `onupgradeneeded`.

## Règles métier

- **Objectif kcal** = Mifflin-St Jeor × activité + surplus (+ kcal du cardio si `addExerciseCalories`). P = g/kg, L = g/kg, G = reste.
- **Kcal sport** = (MET − 1) × poids × heures ; course avec distance ≈ 1 kcal/kg/km ; marche inclinée : formule ACSM (VO2 = 0,1·v + 1,8·v·pente + 3,5, v en m/min) avec les réglages pente / vitesse (`inclineWalkKcal`).
- **Record (PR)** : 1RM estimé (Epley) ou reps au poids du corps supérieur à tout l'historique, ou charge jamais soulevée.
- **Surcharge progressive** : double progression (reps jusqu'au haut de fourchette, puis +2,5 kg si ≥ 40 kg, sinon +1 kg).
- **Budget** : alerte si dépensé > rythme attendu × 1,15 ou > budget.
- **Idées repas** : portion ×0,6 à ×1,6 vers min(kcal restantes, 950) ; « J'ai mangé ça » écrit au journal et décrémente le stock.

## Mettre à jour l'emploi du temps

Modifier `TIMETABLE` dans `lib/timetable.ts` **et changer `TIMETABLE_SOURCE`** (ex. `kedge-2027-01`) : la carte « Mettre à jour mon emploi du temps » réapparaît alors dans l'onglet Planning des appareils déjà installés. Les installations neuves reçoivent directement la nouvelle version.

## Planning automatique (`lib/planner.ts`)

`generatePlan()` crée, d'aujourd'hui au dimanche suivant le dernier cours daté, des créneaux `source: "plan"` :
- **trajets** (`type: "trajet"`, `COMMUTE_MIN` = 30) avant le premier et après le dernier cours en présentiel ; un cours « À distance » collé à un cours en présentiel est suivi sur place ;
- **trajets salle** (`GYM_COMMUTE_MIN` = 30) autour de chaque sortie à la salle (muscu, ou lieu « Salle de sport ») ; une marche collée à la muscu fait partie de la même sortie ;
- **sport** : modèle = créneaux récurrents sportifs (`isMovableSport` : muscu, foot, « autre » dont le titre évoque marche/cardio…), même jour, placés sur le créneau libre le plus proche de l'heure habituelle (pas avant 7 h, fin ≤ 22 h 15, 15 min de marge, jamais avant un examen le jour J) ; le foot garde son horaire s'il est libre ; la marche reste collée à la séance précédente ; une muscu sans place est reportée au lendemain ou au surlendemain (s'il n'y a pas déjà de muscu) ; **le cardio à la salle n'est jamais seul** : un cardio prévu seul (ex. marche du dimanche) attend la prochaine muscu (≤ 3 jours) et se fait juste après, dans la même sortie ;
- **révisions** (`type: "revision"`, 1 h 30) pour les examens des 21 jours suivants : 2-3 blocs les jours sans cours, 1-2 les jours de cours, sujet = compromis proximité de l'examen / blocs déjà faits ; pas de révisions les 24, 25, 31/12 et 1/01.

`PLAN_VERSION` : à incrémenter quand les règles changent (l'onglet Planning propose alors « Mettre à jour mon planning »). `profile.planFrom/planTo` : sur ces jours, `getEventsForDay` masque les séances récurrentes déplaçables (remplacées par leurs copies datées). « Recalculer » relance `generatePlan()` (efface les créneaux `plan` à partir d'aujourd'hui) ; `clearPlan()` revient aux horaires habituels.

## To-do, frigo intelligent et IA générique

- **`lib/ai.ts` → `aiJSON(prompt, zodSchema, photo?)`** : appelle le fournisseur actif (Gemini : schéma dérivé du zod via `z.toJSONSchema`, puis validé ; Claude : `claudeJSON` avec sortie structurée). Utilisé par le scanner de produit (`ProductSchema`) et les idées IA (`RecipesSchema`), prompts dans `lib/mealPrompt.ts`.
- **Frigo → Scanner un produit** (`components/ProductScanner.tsx`) : photo d'étiquette ou nom/marque → produit (contenance, macros /100, prix indicatif, idées) ; sans IA, recherche dans la base d'aliments. L'utilisateur saisit le prix payé → `addScannedProduct` (frigo + dépense au budget).
- **Idées repas** : `AiRecipes` (3 recettes IA depuis le stock et le restant du jour) ; recettes avec ingrédients manquants → bouton « ajouter à la liste de courses » ; produits bientôt finis → 🛒.
- **To-do → Courses** : liste, cocher = dans le panier, « Terminer les courses » (montant du ticket) → articles dans le frigo (montant réparti au prorata des prix moyens) + dépense au budget (`finishShopping`).
- **To-do → Rappels** : phrase libre lue par `parseReminder` (`lib/reminders.ts` : jours, « demain », dates, heures, « prévenir 1h avant », « la veille ») ; un rappel daté crée un créneau `type: "rdv"` dans le planning. Notifications : `ReminderWatcher` (layout) vérifie toutes les 30 s quand l'app est ouverte → `showNotification` du service worker + bandeau. **Alerte garantie app fermée** : export `.ics` avec `VALARM` (« Ajouter à mon calendrier »). Pas de Web Push serveur (site statique).

## Sommeil (`lib/sleep.ts`, Sport → Sommeil, carte sur l'accueil)

iOS ne donne accès ni à l'écran verrouillé ni aux alarmes : le suivi combine
- boutons « Je vais dormir » / « Je suis réveillé » (`pdm-sleep-started` en localStorage) ;
- estimation : `SleepWatcher` (layout) note `pdm-last-hidden` quand l'app passe en arrière-plan ; à la réouverture, si la pause ≥ 3 h couvre la nuit (départ 20 h–5 h, retour 4 h–14 h) et qu'aucune nuit n'existe pour ce jour → proposition « dernière utilisation → alarme (profil `alarmWeek` / `alarmWeekend`) ou ouverture », à valider ;
- conseil : réveil = min(alarme, premier créneau du lendemain − 45 min), coucher = réveil − objectif (`sleepTargetH`, 8 h par défaut) ;
- stats 7 nuits (moyenne, dette, heures moyennes) et graphique 14 nuits. Base IndexedDB v3.

## Coach (`app/coach/`, `lib/coach.ts`)

Conversation libre (« riz à midi, pâtes ou riz ce soir ? »). À chaque question, `buildContext()` assemble la journée (profil, objectifs, mangé / restant, repas notés, cardio et dernières séances, planning du jour et du lendemain, sommeil, poids, frigo, budget) et l'ajoute à la consigne système. `askCoach()` envoie les 12 derniers messages : Gemini (`geminiChat`, `systemInstruction` + `contents` user/model, texte libre) ou Claude (`claudeChat`). Historique en localStorage (`pdm-coach`, 30 messages). Accès : carte sur l'accueil et lien depuis le chat Nutrition.

## Eau (`lib/water.ts`, `components/WaterCard.tsx`)

Objectif = `profile.waterGoalMl` sinon 35 ml/kg + 500 ml par heure de sport (75 min par défaut), arrondi à 50 ml. Ajout rapide verre 250 / bouteille 500 / gourde 750 / quantité libre, annuler le dernier, rythme attendu (réparti de 7 h à 22 h → alerte « en retard »), historique 7 jours. Carte complète dans Nutrition, version compacte (+250 ml) sur l'accueil. `addFoodEntries` redirige les entrées « Eau » (0 kcal, ex. depuis le chat) vers le suivi de l'eau. Base IndexedDB v4.

### Siestes (`NapCard`, `lib/sleep.ts`)

Entrées `sleep` avec `kind: "sieste"` (5 min à 4 h, s'ajoutent sans remplacer la nuit ; exclues des stats de nuit et de l'estimation automatique). Démarrage 20 / 30 / 90 min (`pdm-nap-started`), compte à rebours, vibration + notification à la fin si l'app est ouverte, « Je me lève » (durée plafonnée à prévu + 30 min). `napSlotToday()` : premier créneau libre de 30 min entre 12:30 et 16:30 d'après le planning. Carte sur l'accueil (11 h–18 h) et dans Sport → Sommeil.

## Bilan quotidien (`lib/recap.ts`, `app/bilan/`, `RecapCard`)

`computeRecap(day)` note 4 domaines 🟢🟡🔴 (⚪ si pas de données) avec un avis et un conseil : sommeil (nuit + siestes vs objectif, ±20 / 80 min), nourriture (kcal 90–110 % de l'objectif et protéines ≥ 90 % ; < 60 % → repas peut-être oubliés), eau (vs objectif, ou vs rythme attendu si la journée est en cours), sport (séance / cardio notés, prévue non notée, repos). Journée « en cours » avant 21 h. Synthèse 💪 / 👍 / 😬, ou 📝 si ni sommeil, ni repas, ni eau. Page Bilan : navigation par jour, 7 derniers jours, « Avis du coach » (`askCoach(..., day)` avec `buildContext(day)`). Accueil : bilan d'hier avant midi, du jour ensuite. Rendu Markdown léger partagé : `components/Rich.tsx`.

## Séance faite / pas faite (`lib/checks.ts`, `SessionCheckButtons`)

Boutons « ✅ Fait / ❌ Pas fait » sur les créneaux sportifs (`isMovableSport`) : accueil (Séance du jour) et Planning (jours passés et aujourd'hui). « Pas fait » propose une raison (fatigue, cours, blessure, flemme…). Foot / marche / course / vélo « faits » ajoutent une activité (durée du créneau, intensité modérée, kcal MET), supprimée si on annule. Le suivi retrouve le créneau par id ou par titre (le planning recalculé change les id). Pris en compte par le bilan (sport) et le coach. Base IndexedDB v5.

## Écran de séance (`app/sport/seance/`, `components/SetLogger.tsx`)

- Charge et reps : champs texte (`inputMode="text"`, clavier normal), « 62,5 » et « 62.5 » acceptés.
- Bibliothèque `lib/exercises.ts` (~217 exercices : groupe, matériel ; `groupOf()` pour classer un nom libre) : liste du champ exercice + « Ajouter un exercice » (recherche, filtres par groupe, exercice perso).
- Cartes réorganisables : ↑ / ↓, « Plus tard » (fin de liste), ✕ (retirer si aucune série) → `workout.order / extra / hidden` ; « Garder cet ordre… » réécrit `templateExercises` de la séance type (`saveOrderToTemplate`). Toucher une carte remplit le panneau de saisie et y remonte.
- Tableau des séries par carte (`SetTable`) : une ligne par série prévue (`targetSets` − séries faites), charge et reps propres à chaque série, pré-remplies avec la même série de la dernière fois ; ✓ valide (minuteur de repos, record), ✕ retire la ligne, « + Série » ; séries faites modifiables (`updateSet`) ou supprimables. Une série notée depuis le panneau du haut retire une ligne prévue.

## Changer la séance d'un jour (`SessionSwitcher`, `switchSession`)

Bouton « Changer » sur les séances de muscu (accueil, Planning) : autre séance type, séance libre, ou nouvelle séance type (`createTemplate`, vide ; ses exercices se gardent avec « Garder cet ordre… »). Ne touche que ce jour-là : créneau daté → modifié (une copie du planning automatique passe en `source: "override"`, protégée du recalcul) ; créneau récurrent → `skipDates` + copie datée `override`. `generatePlan` ignore les créneaux récurrents dont `skipDates` contient le jour et compte les `override` comme occupés.

## Marche inclinée (`lib/walk.ts`, Sport → Cardio & Foot)

Réglages `profile.walkIncline / walkSpeedKmh / walkMin` (défaut 12 %, 4 km/h, 20 min ; `migrateWalkDefaults` à l'ouverture). `applyWalkSettings` renomme les créneaux « Marche inclinée … » (titre avec pente et vitesse) et ajuste leur fin ; si la durée change et qu'un planning automatique existe, `generatePlan()` est relancé (trajets recalés). Utilisés pour les kcal des marches ajoutées à la main (champs pente / vitesse pré-remplis) et des marches cochées « Fait ».

## Bus TBM en direct (`lib/bus.ts`, `components/Bus.tsx`, `app/bus/`)

Flux SIRI-Lite open data de Bordeaux Métropole (`bdx.mecatran.com/utw/ws/siri/2.0/bordeaux`, clé publique `opendata-bordeaux-metropole-flux-gtfs-rt`, CORS ouvert) appelé depuis le navigateur. `stop-monitoring.json?MonitoringRef=` à l'arrêt de départ (sens filtré par `DirectionRef`) et à l'arrêt d'arrivée ; la même course (`DatedVehicleJourneyRef`) donne l'heure d'arrivée. Retard = Expected − Aimed ; sans Expected → « théorique ». Le temps réel ne couvre qu'environ 2 h.
- Par défaut ligne 34 : aller Village 4 (`BP:590`, sens 1) → Ecole de Management (`BP:841`) ; retour Ecole de Management (`BP:475`, sens 0) → Village 4 (`BP:1591`). Réglables : `profile.busOut / busBack` (arrêts de la ligne via `stoppoints-discovery`, liste en cache localStorage ; le quai du bon sens est choisi en testant le temps réel), `busWalkMin` (marche jusqu'à l'arrêt, 5 min).
- Page `/bus/` (rafraîchie toutes les 30 s) ; `BusCard` sur l'accueil quand un « Trajet → école / maison » commence dans ≤ 2 h ; `BusHint` sur ces trajets dans le Planning : aller = dernier bus arrivant ≥ 5 min avant la fin du créneau trajet (+ heure de départ de chez soi), retour = premier bus après le début du trajet.

## Spotify « En écoute » (`lib/spotify.ts`, `components/Spotify.tsx`, `app/spotify/`)

OAuth Authorization Code + PKCE fait dans le navigateur (pas de secret) : l'utilisateur crée une appli sur developer.spotify.com, déclare la Redirect URI `https://2moha212.github.io/Claude-CAUDE/pdm-app/spotify/` et colle son Client ID (Profil → Spotify, `localStorage` `pdm-spotify-client`). Jetons (`pdm-spotify-tokens`) rafraîchis automatiquement. `/spotify/` = page de retour (échange du code) ; si iOS rouvre le retour dans Safari (stockage séparé, vérificateur absent), la page affiche le code à coller dans l'appli (« J'ai un code »).
- `SpotifyCard` (accueil avec invitation à connecter, écran de séance) : `GET /me/player` toutes les 10 s quand l'app est visible (sinon dernier morceau de `recently-played`), pochette, titre, artiste, appareil, barre de progression ; précédent / pause / suivant (Premium requis : 403 → message).
- Playlist muscu (`pdm-spotify-gym`, choisie parmi `/me/playlists`) : « Lancer » joue à distance (`PUT /me/player/play` + `context_uri`), sinon ouvre open.spotify.com.

## Progrès (`app/progres/` ?tab=corps|photos|muscu, `lib/body.ts`, `lib/monthly.ts`) — base IndexedDB v6

- **Corps** : poids + tour de taille du jour (`logBody`). `bodyTrend` : pente du poids par régression sur 28 jours (kg/mois), variation du tour de taille ramenée à 4 semaines. Verdict : taille ≥ +1 cm / 4 sem. (et poids < 1,2 kg/mois) → −150 kcal ; > 0,8 kg/mois → −100 ; < 0,15 → +100 ; sinon « propre ». Bouton « Appliquer » modifie `profile.surplus` (0-600), puis pas de nouvelle proposition pendant 14 jours (`pdm-surplus-adjusted`). Courbes 90 jours (points + moyenne 7 jours).
- **Photos** : face / profil / dos, compressées (`compressPhoto`), comparaison avant / après à curseur, poids du moment.
- **Muscu du mois** (`monthStats`) : séances, séries, volume vs mois précédent ; séries / semaine par muscle (cible 10-20, `groupOf` ou groupe saisi) ; progression du 1RM estimé vs avant le mois ; records ; conseils (muscles < 6 séries / sem., > 22, stagnation, fréquence) ; « Avis du coach » (askCoach avec le résumé).
- Accueil (`WeeklyCards`) : « Check de la semaine » si aucun tour de taille depuis 7 jours ; « Sauvegarde tes données » si pas de sauvegarde depuis 7 jours.

## Révisions (`app/revisions/` ?subject=, `lib/study.ts`, `StudyCard`)

Pomodoro 25+5 ou 50+10, état en localStorage (`pdm-pomodoro`, heure de fin → survit aux changements de page). Fin du bloc : vibration + notification, « Qu'as-tu révisé ? » → `study`. Suivi par examen à venir (minutes / objectif 6 h, J-x, dernier sujet) et historique. Accès : bouton « ▶ Réviser » sur les blocs `revision` du Planning, carte sur l'accueil pendant un bloc (ou 30 min avant) et pendant un minuteur, action rapide.

## Minuteur de repos (`components/RestTimer.tsx`)

Barre fixe au-dessus du menu après chaque série : compte à rebours basé sur l'heure de fin, −15 s / +30 s / passer, durée par défaut 60/90/120/180 s (`pdm-rest`). Fin : vibration, notification si l'app est cachée, et « creux » de volume Spotify 2,5 s (`duckCue`, Premium, réglable `pdm-rest-duck`).

## Rappel « Pars maintenant » et widget (`components/BusWatcher.tsx`, `lib/widget.ts`)

`BusWatcher` (layout), toutes les 30 s : trajet école / maison du jour qui commence dans ≤ 45 min → bus conseillé en temps réel → notification + bandeau quand il faut partir dans ≤ 5 min (aller : départ − marche ; retour : départ − 3 min). Une fois par trajet (`pdm-bus-alerted`), désactivable dans la page Bus (`pdm-bus-alert`). App ouverte ou récente seulement. Page Bus → « Widget iPhone » : script Scriptable (`scriptableWidget`) qui lit TBM directement.

## Frigo : batch cooking et rentabilité (`lib/batch.ts`)

`planBatch` : 3 plats déj / dîner qui se réchauffent bien (protéine principale différente), N boîtes chacun, portion ≈ 30 % de l'objectif kcal ; tri : stock déjà présent, protéines / kcal, coût. Quantités totales, manquants → liste de courses, ordre de préparation. `valueRanking` : protéines (sources ≥ 20 % des kcal) ou kcal par euro, prix payé si connu (Frigo → Budget).

## Sauvegarde

`exportData()` : JSON de toutes les tables (photos comprises) ; sur mobile feuille de partage (« Enregistrer dans Fichiers » / iCloud), sinon téléchargement ; date en `pdm-last-backup`. `RegisterSW` demande `navigator.storage.persist()`.

## Mes aliments (`lib/myFoods.ts`, `ManualFoodForm`) — base IndexedDB v7

Saisie libre dans « Ajout manuel » (valeurs pour la quantité ou pour 100 g comme l'étiquette) + case « Garder dans mes aliments » (cochée par défaut) → `rememberFood` (valeurs ramenées à 100 g, portion = quantité saisie ; même nom → mis à jour). Formulaire : chips « ⭐ Mes aliments » (tri par usages) et « Récemment » (aliments notés sur 30 jours, re-ajout en un geste avec la même quantité, et mémorisés au passage) ; dans la recherche, mes aliments passent en premier (⭐), 1 « portion » = portion habituelle, « oublier » pour supprimer. Chat : `parseMealText(text, myFoodsAsFoods())` les reconnaît en priorité (sans quantité → 1 portion) et le prompt IA les reçoit (`ChatContext.myFoods`).
