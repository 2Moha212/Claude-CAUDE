# Entraînement Audit Expertise

Application web d'entraînement aux exercices des cours d'Audit Expertise (KEDGE).
Responsive (téléphone et ordinateur), installable sur l'écran d'accueil, utilisable hors ligne.

- 6 matières : Audit, Comptabilité générale, Comptabilité approfondie / consolidation, Fiscalité, Contrôle de gestion, Droit.
- 4 formats : QCM, cas pratique avec calcul, passation d'écritures (PCG), question de cours.
- Mode examen : aucune correction pendant la série ; note sur 20 et corrigé détaillé à la fin.
- Export du résultat et du corrigé en PDF ou en Excel.
- Pas de compte, pas de sauvegarde : chaque session repart de zéro.

Les exercices sont construits **uniquement à partir des cours fournis**, sans notion extérieure.

## Contenu actuel

| Matière | Source | QCM | Calculs | Écritures | Cours | Total |
|---|---|---|---|---|---|---|
| Comptabilité générale | Cours complet (exos 1–14 + cahier) | 30 | 17 | 34 | 8 | 89 |
| Droit | Support « Les contrats » (droit des contrats) | 68 | 7 | – | 13 | 88 |
| Audit, Compta approfondie, Fiscalité, Contrôle de gestion | en attente des cours | | | | | 0 |

## Lancer

Site 100 % statique : il suffit de servir le dossier (GitHub Pages, Netlify, ou en local) :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

Installation : sur iPhone, Safari → Partager → « Sur l'écran d'accueil » ; sur Android / ordinateur, Chrome → « Installer l'application ».
L'installation et le mode hors ligne nécessitent un hébergement en HTTPS.

## Structure

```
index.html              page unique
css/style.css           style
js/notation.js          correction et calcul de la note
js/app.js               écrans et déroulé de l'examen
js/export.js            export PDF / Excel
data/<matiere>.js       banque d'exercices, un fichier par matière
vendor/                 jsPDF, jsPDF-AutoTable, SheetJS (intégrés pour le hors ligne)
sw.js                   cache hors ligne (incrémenter VERSION à chaque mise à jour)
```

## Format des exercices

Chaque fichier `data/<matiere>.js` contient `window.EXERCICES["<matiere>"] = [ ... ]`.
Champs communs : `id` (unique), `type`, `chapitre` (optionnel, sert de filtre), `points` (optionnel, 1 par défaut),
`tableau` (optionnel : `{ entetes: [...], lignes: [[...], ...] }` pour afficher des données chiffrées).

**QCM**
```js
{ id: "aud-001", type: "qcm", chapitre: "…", question: "…",
  choix: ["A", "B", "C", "D"], bonnes: [1], explication: "…" }
```
Plusieurs indices dans `bonnes` = plusieurs réponses attendues (cases à cocher). Note : tout ou rien.

**Cas pratique avec calcul**
```js
{ id: "cg-010", type: "calcul", chapitre: "…", enonce: "…",
  champs: [{ label: "Montant de l'amortissement", reponse: 2500, unite: "€", tolerance: 1 }],
  corrige: "Détail du calcul…" }
```
Tolérance par défaut : 0,01. Note : proportion de champs justes.

**Passation d'écritures**
```js
{ id: "cg-020", type: "ecriture", chapitre: "…", enonce: "…",
  lignes: [
    { compte: "607", libelle: "Achats de marchandises", debit: 1000 },
    { compte: "44566", libelle: "TVA déductible", debit: 200 },
    { compte: "401", libelle: "Fournisseurs", credit: 1200 }
  ],
  corrige: "Explication…" }
```
Variantes de compte acceptées : `compte: "607|6071"`. La comparaison se fait par compte et par sens ;
note = lignes justes / lignes attendues (les lignes en trop pénalisent).

**Question de cours**
```js
{ id: "dr-005", type: "cours", chapitre: "…", question: "…",
  corrige: "Corrigé type…", motsCles: ["notion 1", ["notion 2", "synonyme"]] }
```
Les mots-clés donnent une estimation ; l'étudiant ajuste ensuite son auto-évaluation (0 à 100 %) dans le corrigé.
