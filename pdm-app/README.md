# PDM Tracker

Application web mobile (PWA) : nutrition & prise de masse, scanner de repas (mode démo), frigo et budget courses, musculation / cardio / foot, emploi du temps avec suivi en direct.

**En ligne : https://2moha212.github.io/Claude-CAUDE/pdm-app/**

Application 100 % statique : pas de compte, pas de serveur. Les données sont enregistrées **dans le navigateur de l'appareil** (IndexedDB). Pense à exporter une sauvegarde de temps en temps (Profil → Mes données → Exporter).

## Installer sur le téléphone

- iPhone : ouvrir le lien dans Safari → Partager → « Sur l'écran d'accueil ».
- Android : ouvrir le lien dans Chrome → menu → « Installer l'application ».

Une fois ouverte une première fois, l'application fonctionne hors ligne.

## Développer

```bash
cd pdm-app
npm install
npm run dev        # http://localhost:3000/Claude-CAUDE/pdm-app/
npm run build      # export statique dans out/
npm run preview    # site complet (audit + pdm-app) sur http://localhost:4173/Claude-CAUDE/pdm-app/
```

La publication est automatique (GitHub Actions) à chaque push sur la branche par défaut. Détails techniques : [CLAUDE.md](CLAUDE.md).
