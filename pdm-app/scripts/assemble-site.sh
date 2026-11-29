#!/usr/bin/env bash
# Assemble le site GitHub Pages complet :
#   <dest>/           = appli d'audit (fichiers statiques à la racine du dépôt, inchangés)
#   <dest>/pdm-app/   = export statique de PDM Tracker (pdm-app/out)
# Usage : bash pdm-app/scripts/assemble-site.sh <dossier-destination>   (à lancer après `npm run build`)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DEST="${1:?dossier de destination requis}"
case "$DEST" in /*) ;; *) DEST="$PWD/$DEST" ;; esac

if [ ! -f "$ROOT/pdm-app/out/index.html" ]; then
  echo "pdm-app/out introuvable : lancez d'abord 'npm run build' dans pdm-app." >&2
  exit 1
fi

rm -rf "$DEST"
mkdir -p "$DEST"

# Appli d'audit : tous les fichiers suivis par git hors pdm-app/, .github/ et la documentation.
cd "$ROOT"
git ls-files -z | grep -zv -e '^pdm-app/' -e '^\.github/' -e '^README\.md$' -e '^\.gitignore$' | xargs -0 -I{} cp --parents {} "$DEST/"

# PDM Tracker sous /pdm-app/
cp -r "$ROOT/pdm-app/out" "$DEST/pdm-app"

# Pas de traitement Jekyll (le dossier _next commence par un tiret bas).
touch "$DEST/.nojekyll"

echo "Site assemblé dans $DEST ($(find "$DEST" -type f | wc -l) fichiers)."
