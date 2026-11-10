/*
 * Série de démonstration : quatre exercices très simples (un par format)
 * pour tester l'appli en attendant les cours. Ils ne viennent pas des cours
 * de l'étudiant et seront supprimés dès que les vraies séries seront prêtes.
 */
window.DEMO = {
  id: "demo",
  nom: "Série de démonstration",
  description: "Un exercice de chaque format pour tester l'appli. Ne provient pas de tes cours.",
  demo: true
};

window.EXERCICES["demo"] = [
  {
    id: "demo-1",
    type: "qcm",
    chapitre: "Démonstration",
    question: "Dans le plan comptable général, à quelle classe appartiennent les comptes de charges ?",
    choix: ["Classe 4", "Classe 5", "Classe 6", "Classe 7"],
    bonnes: [2],
    explication: "Les comptes de charges sont en classe 6 ; les produits sont en classe 7."
  },
  {
    id: "demo-2",
    type: "calcul",
    chapitre: "Démonstration",
    enonce: "Une facture d'achat s'élève à 1 000 € HT. Le taux de TVA est de 20 %.",
    champs: [
      { label: "Montant de la TVA", reponse: 200, unite: "€" },
      { label: "Montant TTC", reponse: 1200, unite: "€" }
    ],
    corrige: "TVA = 1 000 × 20 % = 200 €.\nTTC = 1 000 + 200 = 1 200 €."
  },
  {
    id: "demo-3",
    type: "ecriture",
    chapitre: "Démonstration",
    enonce: "Achat de marchandises à crédit auprès d'un fournisseur : 1 000 € HT, TVA 20 %. Passe l'écriture au journal.",
    lignes: [
      { compte: "607", libelle: "Achats de marchandises", debit: 1000 },
      { compte: "44566", libelle: "TVA déductible sur autres biens et services", debit: 200 },
      { compte: "401", libelle: "Fournisseurs", credit: 1200 }
    ],
    corrige: "La charge (607) et la TVA déductible (44566) sont débitées ; la dette fournisseur (401) est créditée du TTC."
  },
  {
    id: "demo-4",
    type: "cours",
    chapitre: "Démonstration",
    question: "Énonce le principe de la partie double.",
    corrige: "Toute opération est enregistrée dans au moins deux comptes : l'un est débité, l'autre crédité, pour un même montant total. Le total des débits est donc toujours égal au total des crédits.",
    motsCles: ["débit", "crédit", ["égal", "égalité", "même montant", "équilibre"]]
  }
];
