/** Préfixe des URL brutes (icônes, service worker…) ; next/link et le routeur l'ajoutent déjà eux-mêmes. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (p: string) => `${BASE}${p}`;
