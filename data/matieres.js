/*
 * Liste des matières et banque d'exercices.
 * Chaque fichier data/<matiere>.js remplit EXERCICES["<id>"].
 * Le format des exercices est décrit dans le README.
 */
window.MATIERES = [
  { id: "audit", nom: "Audit", description: "Démarche d'audit, contrôle interne, opinion." },
  { id: "compta-generale", nom: "Comptabilité générale", description: "Écritures courantes, inventaire, états financiers." },
  { id: "compta-approfondie", nom: "Comptabilité approfondie / consolidation", description: "Opérations complexes, périmètre, méthodes de consolidation." },
  { id: "fiscalite", nom: "Fiscalité", description: "TVA, impôt sur les sociétés, résultat fiscal." },
  { id: "controle-gestion", nom: "Contrôle de gestion", description: "Coûts, budgets, écarts, pilotage." },
  { id: "droit", nom: "Droit", description: "Droit des sociétés, des affaires et du travail." }
];

window.EXERCICES = {};
