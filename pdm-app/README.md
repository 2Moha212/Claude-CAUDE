# PDM Tracker

Application web mobile (PWA) : nutrition & prise de masse avec scanner photo, frigo et budget courses, musculation / cardio / foot, emploi du temps avec suivi en direct.

## Démarrer

```bash
cd pdm-app
npm install
npm run setup      # base SQLite + données de démo
npm run dev        # http://localhost:3000
```

## Activer l'analyse photo (facultatif)

```bash
cp .env.local.example .env.local
# puis éditez .env.local :  AI_API_KEY=sk-ant-...   (Claude)  ou  AI_API_KEY=sk-...  (OpenAI)
```

Redémarrez `npm run dev` après modification. Sans clé, le scanner fonctionne en mode démo.

## Sur le téléphone

1. Lancez le serveur accessible sur le réseau : `npm run build && npx next start -H 0.0.0.0` ou `npx next dev -H 0.0.0.0`.
2. Sur le téléphone (même Wi-Fi), ouvrez `http://<IP-de-l'ordinateur>:3000`.
3. iPhone : Safari → Partager → « Sur l'écran d'accueil ». Android : Chrome → menu → « Installer l'application ».

La caméra s'ouvre directement depuis « Prendre une photo ». Note : le service worker (mode hors ligne) ne s'active qu'en HTTPS ou sur `localhost` ; l'ajout à l'écran d'accueil et la caméra fonctionnent en HTTP local.

Détails techniques : voir [CLAUDE.md](CLAUDE.md).
