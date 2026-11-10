/*
 * Comptabilité générale.
 * Source unique : « Comptabilité – Cours complet à partir de mes exercices » (M1 Audit),
 * fiches 1-2, chapitres 1 à 8. Les montants reprennent ceux des exos du cours.
 */
window.EXERCICES["compta-generale"] = [
  /* ============================ QCM ============================ */
  {
    id: "cg-q01", type: "qcm", chapitre: "Comptes et réflexes",
    question: "Quand je vends des marchandises, sur quel compte j'enregistre la TVA ?",
    choix: ["44566 TVA déductible sur ABS", "44571 TVA collectée", "44551 TVA à décaisser", "4452 TVA due intracommunautaire"],
    bonnes: [1],
    explication: "Règle n°1 : 44571 TVA collectée = CRÉDIT quand je vends (C comme Collectée / Crédit)."
  },
  {
    id: "cg-q02", type: "qcm", chapitre: "Comptes et réflexes",
    question: "Dans quel cas le compte 44566 passe-t-il au crédit ?",
    choix: ["À chaque achat de marchandises", "Quand on annule ou réduit un achat : retour, RRR obtenu, escompte obtenu", "Quand on vend à un client", "Jamais"],
    bonnes: [1],
    explication: "44566 est débité à l'achat (D comme Déductible). Il ne passe au crédit que pour annuler ou réduire un achat : retour, RRR obtenu, escompte obtenu (et lors de la centralisation de la TVA)."
  },
  {
    id: "cg-q03", type: "qcm", chapitre: "Comptes et réflexes",
    question: "Achat d'une immobilisation à crédit : quels comptes de TVA et de dette utilise-t-on ?",
    choix: ["44566 et 401", "44562 et 404", "44562 et 401", "44571 et 404"],
    bonnes: [1],
    explication: "Immobilisation ⇒ TVA sur 44562 (TVA déductible sur immobilisations) et dette sur 404 Fournisseurs d'immobilisations (pas 401)."
  },
  {
    id: "cg-q04", type: "qcm", chapitre: "Comptes et réflexes",
    question: "Une subvention d'exploitation est accordée mais pas encore encaissée. Quel compte débite-t-on à la place de 512 ?",
    choix: ["741", "441", "411", "164"],
    bonnes: [1],
    explication: "Subvention non encore reçue ⇒ 441 État – subventions à recevoir à la place de 512 ; le produit est en 741."
  },
  {
    id: "cg-q05", type: "qcm", chapitre: "Comptes et réflexes",
    question: "Quelle classe du PCG regroupe les comptes de trésorerie (512, 5113, 5114) ?",
    choix: ["Classe 1", "Classe 4", "Classe 5", "Classe 7"],
    bonnes: [2],
    explication: "Classe 1 : capitaux ; 2 : immobilisations ; 4 : tiers ; 5 : trésorerie ; 6 : charges ; 7 : produits."
  },
  {
    id: "cg-q06", type: "qcm", chapitre: "Comptes et réflexes",
    question: "Je suis client. Quel est le compte « miroir » de 765 Escomptes obtenus chez mon fournisseur ?",
    choix: ["665 Escomptes accordés", "709 RRR accordés", "609 RRR obtenus", "756 Gains de change"],
    bonnes: [0],
    explication: "Réflexe 4 : client et fournisseur sont des miroirs (601↔701, 44566↔44571, 401↔411, 765↔665, 609↔709)."
  },
  {
    id: "cg-q07", type: "qcm", chapitre: "TVA",
    question: "Qu'appelle-t-on l'exigibilité de la TVA ?",
    choix: [
      "Le moment à partir duquel la TVA doit être comptabilisée dans les journaux",
      "Le moment à partir duquel la TVA doit être déclarée aux impôts",
      "La date de paiement de la facture par le client",
      "Le taux de TVA applicable"
    ],
    bonnes: [1],
    explication: "Fait générateur = moment de comptabilisation dans les journaux ; exigibilité = moment à partir duquel la TVA doit être déclarée aux impôts."
  },
  {
    id: "cg-q08", type: "qcm", chapitre: "TVA",
    question: "Sans option pour le régime des débits, quand la TVA sur une prestation de services est-elle exigible ?",
    choix: ["À la date de la facture", "À la date d'exécution du service", "À l'encaissement (ou au paiement) du service", "En fin d'exercice"],
    bonnes: [2],
    explication: "TVA sur services : exigible à l'encaissement / paiement, sauf option pour le régime des débits (à la facturation)."
  },
  {
    id: "cg-q09", type: "qcm", chapitre: "TVA",
    question: "Une facture d'avocat (service) est reçue mais pas encore payée. Que déclare-t-on en TVA déductible ce mois-ci ?",
    choix: ["La TVA de la facture", "Rien", "La moitié de la TVA", "La TVA, mais en 44562"],
    bonnes: [1],
    explication: "Achat de services : TVA déductible au paiement, rien à la facture (exo 9 : facture avocat ⇒ rien ; paiement avocat 2 400 ÷ 6 = 400)."
  },
  {
    id: "cg-q10", type: "qcm", chapitre: "TVA",
    question: "Que se passe-t-il pour la TVA lors d'une acquisition intracommunautaire de biens ?",
    choix: [
      "Aucune TVA n'est enregistrée",
      "Autoliquidation : 44566 au débit et 4452 au crédit pour le même montant",
      "La TVA est payée à la douane",
      "On enregistre uniquement 44571 au crédit"
    ],
    bonnes: [1],
    explication: "Réflexe 11 : autoliquidation ⇒ 44566 D et 4452 C, même montant : la TVA ne coûte rien."
  },
  {
    id: "cg-q11", type: "qcm", chapitre: "TVA",
    question: "Vente de marchandises à un client de l'UE (B2B) ou export hors UE : quelle écriture ?",
    choix: ["411 D / 707 C / 44571 C", "411 D / 707 C, sans ligne de TVA", "411 D / 707 C / 4452 C", "512 D / 707 C / 44566 C"],
    bonnes: [1],
    explication: "Opération exonérée : pas de TVA ⇒ 411 D / 707 C."
  },
  {
    id: "cg-q12", type: "qcm", chapitre: "TVA",
    question: "En fin de mois, le calcul « TVA collectée − TVA déductible − crédit M-1 » est négatif. Quel compte utilise-t-on ?",
    choix: ["44551 TVA à décaisser", "44567 Crédit de TVA à reporter", "4452 TVA due intracommunautaire", "44571 TVA collectée"],
    bonnes: [1],
    explication: "La différence va dans 44551 si c'est à décaisser ; si c'est un crédit de TVA, on utilise 44567."
  },
  {
    id: "cg-q13", type: "qcm", chapitre: "RRR et escomptes",
    question: "Comment s'appelle la réduction accordée en fin de période sur l'ensemble des achats d'un client ?",
    choix: ["Rabais", "Remise", "Ristourne", "Escompte"],
    bonnes: [2],
    explication: "Rabais : réduction exceptionnelle (défaut de qualité, retard…). Remise : réduction habituelle (importance de la commande, fidélité). Ristourne : fin de période. Escompte : paiement rapide."
  },
  {
    id: "cg-q14", type: "qcm", chapitre: "RRR et escomptes",
    question: "Quelle est la nature de l'escompte et dans quels comptes est-il enregistré ?",
    choix: [
      "Commerciale : 609 / 709",
      "Financière : 665 (accordé) / 765 (obtenu)",
      "Commerciale : 629 / 7096",
      "Financière : 656 / 756"
    ],
    bonnes: [1],
    explication: "L'escompte récompense le paiement rapide : réduction financière, 665 (accordé) / 765 (obtenu). On ne touche pas aux ventes/achats, mais la TVA est corrigée."
  },
  {
    id: "cg-q15", type: "qcm", chapitre: "RRR et escomptes",
    question: "Les RRR figurent directement sur la facture. Comment enregistre-t-on l'achat ?",
    choix: [
      "Montant brut en 601/607 et RRR en 609",
      "Directement au net commercial, sans compte 609/709",
      "Montant brut en 601/607 et RRR en 765",
      "Montant TTC en 601/607"
    ],
    bonnes: [1],
    explication: "Réflexe 6 : RRR sur la facture ⇒ on enregistre directement le net commercial. RRR après la facture ⇒ comptes 609/709 (ou 629, 7096…)."
  },
  {
    id: "cg-q16", type: "qcm", chapitre: "RRR et escomptes",
    question: "Sur quelle base calcule-t-on un escompte ?",
    choix: [
      "Le total TTC de la facture",
      "Le total HT, transport compris",
      "Le dernier net commercial HT, hors transport et net des retours",
      "Le montant brut avant remises"
    ],
    bonnes: [2],
    explication: "Réflexe 7 : l'escompte se calcule sur le dernier net commercial HT (hors transport, net des retours). La TVA est corrigée de 20 % de l'escompte."
  },
  {
    id: "cg-q17", type: "qcm", chapitre: "RRR et escomptes",
    question: "Dans une facture en cascade avec deux réductions successives (2 % puis 3 %), comment se combinent les taux ?",
    choix: ["Ils s'additionnent (5 %)", "Ils se multiplient en cascade", "On applique seulement le plus grand", "On applique seulement le dernier"],
    bonnes: [1],
    explication: "Réflexe 5 : les taux se multiplient en cascade, ils ne s'additionnent pas (brut − rabais = NC1 ; − remise = NC2…)."
  },
  {
    id: "cg-q18", type: "qcm", chapitre: "RRR et escomptes",
    question: "Au règlement avec escompte, quel montant porte-t-on sur la ligne du tiers (401 ou 411) ?",
    choix: ["Le montant net encaissé", "Tout le solde du tiers (on le solde complètement)", "Le montant de l'escompte", "Le montant HT"],
    bonnes: [1],
    explication: "Réflexe 8 : on solde toute la ligne 401/411 ; la banque est le montant qui équilibre."
  },
  {
    id: "cg-q19", type: "qcm", chapitre: "Devises et UE",
    question: "Une créance client en devises est encaissée pour moins d'euros que prévu. Quel compte utilise-t-on ?",
    choix: ["756 Gains de change", "656 Pertes de change", "665 Escomptes accordés", "627 Services bancaires"],
    bonnes: [1],
    explication: "Créance : je reçois moins d'euros que prévu ⇒ perte (656) ; plus ⇒ gain (756). Pour une dette, c'est l'inverse."
  },
  {
    id: "cg-q20", type: "qcm", chapitre: "Devises et UE",
    question: "À l'encaissement d'une créance en devises, pour quel montant solde-t-on le compte 411 ?",
    choix: ["Le montant encaissé en euros", "Le montant comptabilisé initialement", "Le montant en devises", "La moyenne des deux cours"],
    bonnes: [1],
    explication: "On solde toujours le 411 pour le montant comptabilisé initialement. La perte ou le gain est le montant qui équilibre l'écriture."
  },
  {
    id: "cg-q21", type: "qcm", chapitre: "Emballages consignés",
    question: "Le client ne rend pas un emballage consigné. Que devient la consigne ?",
    choix: [
      "On la rembourse : 4196 D / 411 C, sans TVA",
      "Elle devient une vente (7088) avec TVA sur toute la consigne",
      "Elle devient un boni, TVA sur le boni seulement",
      "Elle reste en 4196 indéfiniment"
    ],
    bonnes: [1],
    explication: "Emballage non rendu : on le « vend » en 7088, avec TVA sur toute la consigne. Rendu au même prix : remboursement sans TVA. Rendu à un prix inférieur : boni, TVA sur le boni."
  },
  {
    id: "cg-q22", type: "qcm", chapitre: "Effets de commerce",
    question: "Quel est le circuit d'un effet de commerce côté vendeur ?",
    choix: ["411 → 413 → 5113 ou 5114 → 512", "401 → 403 → 512", "411 → 403 → 512", "413 → 411 → 512"],
    bonnes: [0],
    explication: "Vendeur : 411 → 413 (accepté) → 5113 (encaissement) ou 5114 (escompte) → 512. Acheteur : 401 → 403 → 512."
  },
  {
    id: "cg-q23", type: "qcm", chapitre: "Effets de commerce",
    question: "Lors de la remise d'un effet à l'escompte, comment traite-t-on les frais et les intérêts retenus par la banque ?",
    choix: [
      "Frais en 6275 avec TVA ; intérêts en 6616 sans TVA",
      "Frais et intérêts en 6616, avec TVA",
      "Frais en 627 sans TVA ; intérêts en 665",
      "Tout en 5114"
    ],
    bonnes: [0],
    explication: "Les frais sont une charge (6275 + TVA 44566, car frais de service) ; les intérêts une charge financière (6616, sans TVA)."
  },
  {
    id: "cg-q24", type: "qcm", chapitre: "Effets de commerce",
    question: "Le fournisseur envoie une lettre de change au client, qui ne l'a pas encore renvoyée signée. Quelle écriture passe-t-on ?",
    choix: ["401 D / 403 C", "413 D / 411 C", "Aucune écriture", "512 D / 413 C"],
    bonnes: [2],
    explication: "Exo 13 n°1 : le simple envoi de la lettre de change n'est pas comptabilisé. On comptabilise quand l'effet revient signé."
  },
  {
    id: "cg-q25", type: "qcm", chapitre: "Effets de commerce",
    question: "Un effet remis à l'encaissement revient impayé. Quelle écriture annule l'encaissement ?",
    choix: ["512 D / 411 C", "411 D / 512 C", "413 D / 5113 C", "656 D / 411 C"],
    bonnes: [1],
    explication: "Un impayé = on annule l'encaissement : 411 au débit, 512 au crédit. Le client redevient débiteur."
  },
  {
    id: "cg-q26", type: "qcm", chapitre: "Rapprochement bancaire",
    question: "Un chèque émis figure dans le compte 512 mais pas encore sur le relevé bancaire. Que fait-on ?",
    choix: ["On l'annule dans la compta", "Aucune écriture : simple décalage", "On passe 512 D / 401 C", "On le passe en 627"],
    bonnes: [1],
    explication: "En compta mais pas sur le relevé (chèques émis non débités, remises non créditées) : aucune écriture, la banque va l'enregistrer."
  },
  {
    id: "cg-q27", type: "qcm", chapitre: "Rapprochement bancaire",
    question: "Un solde débiteur du compte 512 dans la comptabilité correspond, sur le relevé bancaire, à :",
    choix: ["Un solde débiteur", "Un solde créditeur", "Un solde nul", "Cela dépend de la banque"],
    bonnes: [1],
    explication: "Les deux soldes sont symétriques (miroir) : solde débiteur en compta = solde créditeur au relevé."
  },
  {
    id: "cg-q28", type: "qcm", chapitre: "Rapprochement bancaire",
    question: "Lors d'une régularisation de rapprochement, quelle opération porte de la TVA ?",
    choix: ["Un prélèvement fournisseur", "Un virement client", "Des frais bancaires", "Un effet domicilié"],
    bonnes: [2],
    explication: "Les montants sont TTC et la TVA des opérations est déjà comptabilisée. Seuls les frais bancaires (nouvelle charge) portent de la TVA."
  },
  {
    id: "cg-q29", type: "qcm", chapitre: "Charges de personnel",
    question: "Dans quel compte enregistre-t-on les charges patronales ?",
    choix: ["641", "645", "421", "4421"],
    bonnes: [1],
    explication: "Charges patronales : 645 Charges de sécurité sociale et de prévoyance (D), contrepartie 431 et 437. Le brut est en 641."
  },
  {
    id: "cg-q30", type: "qcm", chapitre: "Charges de personnel",
    question: "À la clôture, quels comptes enregistrent les congés acquis non pris (hors charges sociales) ?",
    choix: ["641 / 421", "6412 / 4282", "64582 / 4382", "645 / 431"],
    bonnes: [1],
    explication: "Le salaire : 6412 ↔ 4282 ; les charges sociales : 64582 ↔ 4382."
  },

  /* ============================ CALCULS ============================ */
  {
    id: "cg-c01", type: "calcul", chapitre: "RRR et escomptes",
    enonce: "Exo 3 – Facture d'achat de matières premières : montant brut 1 000 € HT, rabais 2 %, puis remise 3 %. TVA 20 %.",
    champs: [
      { label: "Net commercial n°2 (HT)", reponse: 950.60, unite: "€" },
      { label: "TVA", reponse: 190.12, unite: "€" },
      { label: "Net à payer TTC", reponse: 1140.72, unite: "€" }
    ],
    corrige: "1 000 − 2 % (20) = 980 ; − 3 % (29,40) = 950,60 HT.\nTVA = 950,60 × 20 % = 190,12.\nTTC = 950,60 + 190,12 = 1 140,72."
  },
  {
    id: "cg-c02", type: "calcul", chapitre: "RRR et escomptes",
    enonce: "Exo 4 – Facture : matières premières 10 000 € HT, rabais 3 %, remise 4 %, frais de transport 450 €. TVA 20 %.",
    champs: [
      { label: "Net commercial n°2", reponse: 9312, unite: "€" },
      { label: "Total HT", reponse: 9762, unite: "€" },
      { label: "TVA", reponse: 1952.40, unite: "€" },
      { label: "Net à payer TTC", reponse: 11714.40, unite: "€" }
    ],
    corrige: "10 000 − 3 % (300) = 9 700 ; − 4 % (388) = 9 312.\n+ transport 450 = 9 762 HT.\nTVA = 9 762 × 20 % = 1 952,40 (la TVA porte sur le net commercial + transport).\nTTC = 11 714,40."
  },
  {
    id: "cg-c03", type: "calcul", chapitre: "RRR et escomptes",
    enonce: "Exo 4 (suite) – Sur la facture précédente (net commercial n°2 : 9 312 ; TTC : 11 714,40 ; la remise était de 4 %), le client retourne 2 000 € de matières premières, puis règle avec un escompte de 2 %.",
    champs: [
      { label: "Valeur HT du retour", reponse: 1920, unite: "€" },
      { label: "Montant de l'escompte", reponse: 147.84, unite: "€" },
      { label: "Montant payé par banque", reponse: 9232.99, unite: "€" }
    ],
    corrige: "Retour valorisé au prix après remise (on ne tient compte que de la remise) : 2 000 × 96 % = 1 920 ; avoir TTC 2 304.\nEscompte = (9 312 − 1 920) × 2 % = 147,84 ; TVA sur escompte 29,57.\nSolde fournisseur = 11 714,40 − 2 304 = 9 410,40.\nBanque = 9 410,40 − 147,84 − 29,57 = 9 232,99."
  },
  {
    id: "cg-c04", type: "calcul", chapitre: "RRR et escomptes",
    enonce: "Exo 7 – Vente de marchandises : net commercial 1 787,52 € HT (TVA 20 %). Le client retourne un quart des marchandises, puis on lui accorde un rabais de 5 % sur le reste.",
    champs: [
      { label: "Montant HT du retour", reponse: 446.88, unite: "€" },
      { label: "Montant du rabais", reponse: 67.03, unite: "€" },
      { label: "TVA de l'avoir", reponse: 102.78, unite: "€" },
      { label: "Total de l'avoir (crédit 411)", reponse: 616.69, unite: "€" }
    ],
    corrige: "Retour = 1 787,52 × 1/4 = 446,88.\nRabais = (1 787,52 − 446,88) × 5 % = 67,03.\nTVA = (446,88 + 67,03) × 20 % = 102,78.\nAvoir = 446,88 + 67,03 + 102,78 = 616,69."
  },
  {
    id: "cg-c05", type: "calcul", chapitre: "RRR et escomptes",
    enonce: "Exo 5 – Honoraires 950 € HT (TVA 20 %). RRR de 4 % obtenu après facture, puis règlement avec escompte de 3 %.",
    champs: [
      { label: "Montant HT du RRR", reponse: 38, unite: "€" },
      { label: "Montant de l'escompte", reponse: 27.36, unite: "€" },
      { label: "Montant payé par banque", reponse: 1061.57, unite: "€" }
    ],
    corrige: "RRR = 950 × 4 % = 38 HT ; avoir TTC 45,60.\nEscompte = (950 − 38) × 3 % = 27,36 ; TVA 5,47.\nSolde fournisseur = 1 140 − 45,60 = 1 094,40.\nBanque = 1 094,40 − 27,36 − 5,47 = 1 061,57."
  },
  {
    id: "cg-c06", type: "calcul", chapitre: "TVA",
    enonce: "Réflexe 9 – Un encaissement de prestation de services s'élève à 4 794 € TTC (TVA 20 %).",
    champs: [
      { label: "TVA incluse", reponse: 799, unite: "€" },
      { label: "Montant HT", reponse: 3995, unite: "€" }
    ],
    corrige: "TVA = TTC ÷ 6 = 4 794 ÷ 6 = 799.\nHT = TTC ÷ 1,2 = 3 995."
  },
  {
    id: "cg-c07", type: "calcul", chapitre: "TVA",
    enonce: "Exo 9 – Déclaration de TVA du mois de mars (TVA 20 %, pas de crédit de TVA M-1). Opérations du mois :",
    tableau: {
      entetes: ["Opération", "Montant"],
      lignes: [
        ["Ventes de marchandises (HT)", 35907],
        ["Achats de marchandises (HT)", 12301],
        ["Achats d'immobilisations (HT)", 3415],
        ["Réparations facturées, non encore payées (TTC)", "—"],
        ["Encaissement de réparations (TTC)", 4794],
        ["Facture d'avocat reçue, non payée", "—"],
        ["Paiement de l'avocat (TTC)", 2400],
        ["Achats de marchandises en Allemagne (HT)", 10000]
      ]
    },
    champs: [
      { label: "Total TVA collectée", reponse: 9980, unite: "€", tolerance: 1 },
      { label: "Total TVA déductible", reponse: 5543, unite: "€", tolerance: 1 },
      { label: "TVA à décaisser", reponse: 4437, unite: "€", tolerance: 1 }
    ],
    corrige: "Collectée : ventes 35 907 × 0,2 = 7 181 ; encaissement réparations 4 794 ÷ 6 = 799 ; autoliquidation Allemagne 2 000 ⇒ 9 980.\nDéductible : achats 12 301 × 0,2 = 2 460 ; immobilisations 3 415 × 0,2 = 683 ; paiement avocat 2 400 ÷ 6 = 400 ; autoliquidation 2 000 ⇒ 5 543.\nRéparations non payées et facture avocat non payée : rien (services).\nTVA à décaisser = 9 980 − 5 543 − 0 = 4 437."
  },
  {
    id: "cg-c08", type: "calcul", chapitre: "TVA",
    enonce: "Exo 6 – Octobre, régime des débits : TVA collectée 2 160 €, TVA déductible 1 400 €, crédit de TVA du mois précédent 800 €.",
    champs: [
      { label: "Crédit de TVA à reporter", reponse: 40, unite: "€" }
    ],
    corrige: "2 160 − 1 400 − 800 = −40 ⇒ crédit de TVA de 40 €, reporté sur novembre."
  },
  {
    id: "cg-c09", type: "calcul", chapitre: "TVA",
    enonce: "Exemple du cahier – Prestation de services, régime de base (TVA à l'encaissement), TVA 20 %.\n24/09 : encaissement d'un acompte de 1 200 € TTC.\n02/10 : envoi de la facture : 5 000 € HT.\n06/11 : encaissement du solde.\nIndique la TVA collectée à déclarer chaque mois (0 si rien).",
    champs: [
      { label: "Septembre", reponse: 200, unite: "€" },
      { label: "Octobre", reponse: 0, unite: "€" },
      { label: "Novembre", reponse: 800, unite: "€" }
    ],
    corrige: "Septembre : 1 200 ÷ 1,2 = 1 000 HT ⇒ 200 € (acompte encaissé).\nOctobre : rien (service exécuté mais pas encore payé).\nNovembre : 5 000 × 20 % − 200 = 800 € (solde encaissé)."
  },
  {
    id: "cg-c10", type: "calcul", chapitre: "TVA",
    enonce: "Même opération, mais l'entreprise a opté pour le régime des débits (TVA à la facturation).\n24/09 : acompte 1 200 € TTC ; 02/10 : facture 5 000 € HT ; 06/11 : encaissement du solde.\nIndique la TVA collectée à déclarer chaque mois (0 si rien).",
    champs: [
      { label: "Septembre", reponse: 200, unite: "€" },
      { label: "Octobre", reponse: 800, unite: "€" },
      { label: "Novembre", reponse: 0, unite: "€" }
    ],
    corrige: "Septembre : 200 € (l'acompte est aussi exigible).\nOctobre : 5 000 × 20 % − 200 = 800 € (facturation).\nNovembre : rien."
  },
  {
    id: "cg-c11", type: "calcul", chapitre: "Devises et UE",
    enonce: "Exo 8 – Vente en devises : 2 609 unités de devise × 85 %, convertis au cours de 1,7825 le jour de la facture. Le client paie quand le cours est de 1,8258.",
    champs: [
      { label: "Créance comptabilisée (411)", reponse: 1244.12, unite: "€" },
      { label: "Montant encaissé", reponse: 1214.62, unite: "€" },
      { label: "Perte de change (656)", reponse: 29.50, unite: "€" }
    ],
    corrige: "Facture : 2 609 × 85 % ÷ 1,7825 = 1 244,12.\nEncaissement : 2 609 × 85 % ÷ 1,8258 = 1 214,62.\nOn encaisse moins que prévu ⇒ perte = 1 244,12 − 1 214,62 = 29,50."
  },
  {
    id: "cg-c12", type: "calcul", chapitre: "Effets de commerce",
    enonce: "Exo 10-2 – Un effet de 12 000 € est remis à l'escompte. La banque retient 120 € d'intérêts (agios) et 50 € HT de frais (TVA 20 %).",
    champs: [
      { label: "Montant crédité en banque", reponse: 11820, unite: "€" }
    ],
    corrige: "12 000 − 120 (intérêts, 6616, sans TVA) − 50 (frais, 6275) − 10 (TVA sur frais, 44566) = 11 820."
  },
  {
    id: "cg-c13", type: "calcul", chapitre: "Emballages consignés",
    enonce: "Exo 14 – Un client a reçu une facture de 17 310 € TTC (dont 1 170 € de consignes pour 20 emballages à 58,50 €). Ensuite :\n• il rend 10 emballages au prix de consigne (remboursement 585 €) ;\n• 5 emballages sont repris à un prix inférieur (on ne lui rembourse que 181,50 €) ;\n• 5 emballages ne sont pas rendus (on lui ajoute 58,50 € de TVA).",
    champs: [
      { label: "Montant réglé par le client", reponse: 16602, unite: "€" }
    ],
    corrige: "17 310 − 585 − 181,50 + 58,50 = 16 602."
  },
  {
    id: "cg-c14", type: "calcul", chapitre: "Rapprochement bancaire",
    enonce: "Exo 12 – Rapprochement d'octobre. Les pointages sont faits. Montants non pointés :",
    tableau: {
      entetes: ["Opération", "512 D", "512 C", "Relevé D", "Relevé C"],
      lignes: [
        ["Soldes de fin de période", 1063.80, "", 4152, ""],
        ["Frais bancaires", "", 52.80, "", ""],
        ["Chèque fournisseur Tiptop", "", "", 1200, ""],
        ["Virement client SUP", 1386, "", "", ""],
        ["Fournisseur KREME", "", 7485, "", ""],
        ["Prélèvement ENEDIS", "", 264, "", ""]
      ]
    },
    champs: [
      { label: "Montant des soldes concordants", reponse: 5352, unite: "€" }
    ],
    corrige: "Compte 512 : 2 449,80 au débit et 7 801,80 au crédit ⇒ 5 352.\nRelevé : 4 152 + 1 200 = 5 352.\nLes soldes concordent à 5 352."
  },
  {
    id: "cg-c15", type: "calcul", chapitre: "Rapprochement bancaire",
    enonce: "Exo 11 – Frais de tenue de compte de 25 € TTC (TVA 20 %) apparaissent sur le relevé, pas en comptabilité.",
    champs: [
      { label: "Montant HT (627)", reponse: 20.83, unite: "€" },
      { label: "TVA (44566)", reponse: 4.17, unite: "€" }
    ],
    corrige: "HT = 25 ÷ 1,2 = 20,83 ; TVA = 25 ÷ 6 = 4,17."
  },
  {
    id: "cg-c16", type: "calcul", chapitre: "Charges de personnel",
    enonce: "Salaire brut 3 000 €. Cotisations salariales : 450 € (URSSAF) et 210 € (autres organismes). Prélèvement à la source : 150 €. Charges patronales : 1 290 €.",
    champs: [
      { label: "Net à payer au salarié", reponse: 2190, unite: "€" },
      { label: "Coût total pour l'entreprise", reponse: 4290, unite: "€" }
    ],
    corrige: "Net = 3 000 − 450 − 210 − 150 = 2 190.\nCharge totale = brut + charges patronales = 3 000 + 1 290 = 4 290 (641 + 645)."
  },
  {
    id: "cg-c17", type: "calcul", chapitre: "Écritures courantes",
    enonce: "Exo 2 – Vente de produits finis 6 000 € HT (TVA 20 %) ; 20 % du TTC est payé comptant, le reste à crédit.",
    champs: [
      { label: "Montant encaissé en banque", reponse: 1440, unite: "€" },
      { label: "Montant dû par le client (411)", reponse: 5760, unite: "€" }
    ],
    corrige: "TTC = 7 200. Banque = 20 % × 7 200 = 1 440 ; client = 5 760."
  },

  /* ============================ ÉCRITURES ============================ */
  {
    id: "cg-e01", type: "ecriture", chapitre: "Écritures courantes",
    enonce: "Exo 2 – Apport en capital de 8 000 € versé sur le compte bancaire.",
    lignes: [
      { compte: "512", libelle: "Banque", debit: 8000 },
      { compte: "101", libelle: "Capital", credit: 8000 }
    ],
    corrige: "Le capital (101) est crédité à l'apport ; la banque est débitée."
  },
  {
    id: "cg-e02", type: "ecriture", chapitre: "Écritures courantes",
    enonce: "Exo 2 – Obtention d'un emprunt bancaire de 25 000 €.",
    lignes: [
      { compte: "512", libelle: "Banque", debit: 25000 },
      { compte: "164", libelle: "Emprunts auprès des établissements de crédit", credit: 25000 }
    ],
    corrige: "164 est crédité à la souscription."
  },
  {
    id: "cg-e03", type: "ecriture", chapitre: "Écritures courantes",
    enonce: "Exo 2 – Achat à crédit d'une machine industrielle : 15 000 € HT, TVA 20 %.",
    lignes: [
      { compte: "2154", libelle: "Matériel industriel", debit: 15000 },
      { compte: "44562", libelle: "TVA déductible sur immobilisations", debit: 3000 },
      { compte: "404", libelle: "Fournisseurs d'immobilisations", credit: 18000 }
    ],
    corrige: "Immobilisation ⇒ TVA sur 44562 et dette sur 404 (pas 401)."
  },
  {
    id: "cg-e04", type: "ecriture", chapitre: "Écritures courantes",
    enonce: "Exo 2 – Achat de matières premières 5 000 € HT (TVA 20 %), payé par banque.",
    lignes: [
      { compte: "601", libelle: "Achats de matières premières", debit: 5000 },
      { compte: "44566", libelle: "TVA déductible sur ABS", debit: 1000 },
      { compte: "512", libelle: "Banque", credit: 6000 }
    ],
    corrige: "Achat payé comptant : la banque remplace le fournisseur."
  },
  {
    id: "cg-e05", type: "ecriture", chapitre: "Écritures courantes",
    enonce: "Exo 2 – Une subvention d'exploitation de 3 000 € est accordée mais pas encore encaissée.",
    lignes: [
      { compte: "441", libelle: "État – subventions à recevoir", debit: 3000 },
      { compte: "741", libelle: "Subventions d'exploitation", credit: 3000 }
    ],
    corrige: "Subvention non encore reçue ⇒ 441 à la place de 512."
  },
  {
    id: "cg-e06", type: "ecriture", chapitre: "Écritures courantes",
    enonce: "Exo 2 – Vente de produits finis 6 000 € HT (TVA 20 %) ; 20 % du TTC payé comptant, le reste à crédit.",
    lignes: [
      { compte: "512", libelle: "Banque", debit: 1440 },
      { compte: "411", libelle: "Clients", debit: 5760 },
      { compte: "701", libelle: "Ventes de produits finis", credit: 6000 },
      { compte: "44571", libelle: "TVA collectée", credit: 1200 }
    ],
    corrige: "Vente partiellement payée ⇒ banque et client au débit (1 440 + 5 760 = 7 200 TTC)."
  },
  {
    id: "cg-e07", type: "ecriture", chapitre: "Écritures courantes",
    enonce: "Exo 1 – Honoraires 40 000 € HT (TVA 20 %) : 30 % à crédit, 70 % payés par banque.",
    lignes: [
      { compte: "6226", libelle: "Honoraires", debit: 40000 },
      { compte: "44566", libelle: "TVA déductible sur ABS", debit: 8000 },
      { compte: "401", libelle: "Fournisseurs", credit: 14400 },
      { compte: "512", libelle: "Banque", credit: 33600 }
    ],
    corrige: "TTC 48 000 : 30 % = 14 400 en 401 ; 70 % = 33 600 en banque."
  },
  {
    id: "cg-e08", type: "ecriture", chapitre: "Écritures courantes",
    enonce: "Exo 1 – Achat de mobilier 600 € HT (TVA 20 %), à crédit.",
    lignes: [
      { compte: "2184", libelle: "Mobilier", debit: 600 },
      { compte: "44562", libelle: "TVA déductible sur immobilisations", debit: 120 },
      { compte: "404", libelle: "Fournisseurs d'immobilisations", credit: 720 }
    ],
    corrige: "Immobilisation : 44562 et 404."
  },
  {
    id: "cg-e09", type: "ecriture", chapitre: "RRR et escomptes",
    enonce: "Exo 3 – Tu es client. Facture d'achat de matières premières : 1 000 € HT, rabais 2 %, remise 3 % (portés sur la facture). TVA 20 %.",
    lignes: [
      { compte: "601", libelle: "Achats de matières premières", debit: 950.60 },
      { compte: "44566", libelle: "TVA déductible sur ABS", debit: 190.12 },
      { compte: "401", libelle: "Fournisseurs", credit: 1140.72 }
    ],
    corrige: "RRR sur la facture ⇒ on enregistre directement le net commercial (950,60). TVA 190,12, TTC 1 140,72."
  },
  {
    id: "cg-e10", type: "ecriture", chapitre: "RRR et escomptes",
    enonce: "Exo 3 (suite) – Tu règles la facture de 1 140,72 € TTC (net commercial 950,60 € HT) avec un escompte de 5 %.",
    lignes: [
      { compte: "401", libelle: "Fournisseurs", debit: 1140.72 },
      { compte: "765", libelle: "Escomptes obtenus", credit: 47.53 },
      { compte: "44566", libelle: "TVA déductible sur ABS", credit: 9.51 },
      { compte: "512", libelle: "Banque", credit: 1083.68 }
    ],
    corrige: "On solde complètement le 401. Escompte = 950,60 × 5 % = 47,53 ; TVA = 9,51 ; banque = 1 140,72 − 47,53 − 9,51 = 1 083,68."
  },
  {
    id: "cg-e11", type: "ecriture", chapitre: "RRR et escomptes",
    enonce: "Exo 4 – Tu es client. Facture : matières premières, net commercial 9 312 € HT, transport 450 € HT, TVA 20 %.",
    lignes: [
      { compte: "601", libelle: "Achats de matières premières", debit: 9312 },
      { compte: "6241", libelle: "Transports sur achats", debit: 450 },
      { compte: "44566", libelle: "TVA déductible sur ABS", debit: 1952.40 },
      { compte: "401", libelle: "Fournisseurs", credit: 11714.40 }
    ],
    corrige: "TVA sur (9 312 + 450) × 20 % = 1 952,40 ; TTC 11 714,40."
  },
  {
    id: "cg-e12", type: "ecriture", chapitre: "RRR et escomptes",
    enonce: "Exo 4 – Tu es client. Retour de 2 000 € de matières premières (la facture comportait un rabais de 3 % et une remise de 4 %). TVA 20 %.",
    lignes: [
      { compte: "401", libelle: "Fournisseurs", debit: 2304 },
      { compte: "601", libelle: "Achats de matières premières", credit: 1920 },
      { compte: "44566", libelle: "TVA déductible sur ABS", credit: 384 }
    ],
    corrige: "Écriture miroir de la facture. Le retour est valorisé au prix après remise : 2 000 × 96 % = 1 920 (seule la remise est prise en compte) ; TVA 384 ; TTC 2 304."
  },
  {
    id: "cg-e13", type: "ecriture", chapitre: "RRR et escomptes",
    enonce: "Exo 4 – Tu es fournisseur. Ton client règle son solde de 9 410,40 € avec un escompte de 147,84 € HT (TVA 20 %).",
    lignes: [
      { compte: "512", libelle: "Banque", debit: 9232.99 },
      { compte: "665", libelle: "Escomptes accordés", debit: 147.84 },
      { compte: "44571", libelle: "TVA collectée", debit: 29.57 },
      { compte: "411", libelle: "Clients", credit: 9410.40 }
    ],
    corrige: "Côté fournisseur : 665 + 44571 au débit, on solde le 411 ; la banque équilibre."
  },
  {
    id: "cg-e14", type: "ecriture", chapitre: "RRR et escomptes",
    enonce: "Exo 5 – Tu es client. Tu obtiens après facture un RRR de 38 € HT sur des honoraires (TVA 20 %).",
    lignes: [
      { compte: "401", libelle: "Fournisseurs", debit: 45.60 },
      { compte: "44566", libelle: "TVA déductible sur ABS", credit: 7.60 },
      { compte: "629", libelle: "RRR obtenus sur autres services extérieurs", credit: 38 }
    ],
    corrige: "RRR après facture sur un service ⇒ 629 ; on corrige la TVA déductible ; le fournisseur est débité du TTC de l'avoir (45,60)."
  },
  {
    id: "cg-e15", type: "ecriture", chapitre: "RRR et escomptes",
    enonce: "Exo 5 – Tu es fournisseur (prestation de services). Tu accordes après facture un RRR de 38 € HT (TVA 20 %).",
    lignes: [
      { compte: "7096", libelle: "RRR accordés sur prestations de services", debit: 38 },
      { compte: "44571", libelle: "TVA collectée", debit: 7.60 },
      { compte: "411", libelle: "Clients", credit: 45.60 }
    ],
    corrige: "Miroir côté fournisseur : 7096 et 44571 au débit, le client au crédit."
  },
  {
    id: "cg-e16", type: "ecriture", chapitre: "RRR et escomptes",
    enonce: "Exo 7 – Tu es vendeur. Avoir à ton client : retour de marchandises 446,88 € HT et rabais 67,03 € HT accordé après facture (TVA 20 %).",
    lignes: [
      { compte: "707", libelle: "Ventes de marchandises", debit: 446.88 },
      { compte: "7097", libelle: "RRR accordés sur ventes de marchandises", debit: 67.03 },
      { compte: "44571", libelle: "TVA collectée", debit: 102.78 },
      { compte: "411", libelle: "Clients", credit: 616.69 }
    ],
    corrige: "Un retour s'enregistre dans le compte de vente (707) ; un rabais accordé après coup dans le compte RRR (7097). TVA collectée au débit, client au crédit."
  },
  {
    id: "cg-e17", type: "ecriture", chapitre: "Devises et UE",
    enonce: "Exo 8 – Achat intracommunautaire de marchandises pour 912 € HT (TVA 20 %, autoliquidation).",
    lignes: [
      { compte: "607", libelle: "Achats de marchandises", debit: 912 },
      { compte: "44566", libelle: "TVA déductible sur ABS", debit: 182.40 },
      { compte: "401", libelle: "Fournisseurs", credit: 912 },
      { compte: "4452", libelle: "TVA due intracommunautaire", credit: 182.40 }
    ],
    corrige: "Autoliquidation : 44566 D et 4452 C pour le même montant. Le fournisseur est crédité du HT."
  },
  {
    id: "cg-e18", type: "ecriture", chapitre: "Devises et UE",
    enonce: "Exo 8 – Encaissement d'une créance en devises comptabilisée 1 244,12 € ; la banque crédite 1 214,62 €.",
    lignes: [
      { compte: "512", libelle: "Banque", debit: 1214.62 },
      { compte: "656", libelle: "Pertes de change sur créances et dettes commerciales", debit: 29.50 },
      { compte: "411", libelle: "Clients", credit: 1244.12 }
    ],
    corrige: "On solde le 411 pour le montant initial ; on encaisse moins ⇒ perte de change (656)."
  },
  {
    id: "cg-e19", type: "ecriture", chapitre: "Devises et UE",
    enonce: "Exo 8 – Encaissement d'une créance en devises comptabilisée 1 563,37 € ; la banque crédite 1 691,12 €.",
    lignes: [
      { compte: "512", libelle: "Banque", debit: 1691.12 },
      { compte: "756", libelle: "Gains de change sur créances et dettes commerciales", credit: 127.75 },
      { compte: "411", libelle: "Clients", credit: 1563.37 }
    ],
    corrige: "On encaisse plus que prévu ⇒ gain de change (756) = 1 691,12 − 1 563,37."
  },
  {
    id: "cg-e20", type: "ecriture", chapitre: "Emballages consignés",
    enonce: "Exo 14 – Le client rend 10 emballages consignés à 58,50 € : on lui rembourse la consigne.",
    lignes: [
      { compte: "4196", libelle: "Clients – dettes sur emballages", debit: 585 },
      { compte: "411", libelle: "Clients", credit: 585 }
    ],
    corrige: "Emballage rendu au même prix : 4196 D / 411 C, sans TVA."
  },
  {
    id: "cg-e21", type: "ecriture", chapitre: "Emballages consignés",
    enonce: "Exo 14 – 5 emballages consignés à 58,50 € ne sont pas rendus : la consigne devient une vente (TVA 20 %).",
    lignes: [
      { compte: "4196", libelle: "Clients – dettes sur emballages", debit: 292.50 },
      { compte: "411", libelle: "Clients", debit: 58.50 },
      { compte: "7088", libelle: "Autres produits d'activités annexes", credit: 292.50 },
      { compte: "44571", libelle: "TVA collectée", credit: 58.50 }
    ],
    corrige: "On solde la dette de consigne, on constate un produit en 7088 et on ajoute au client la TVA sur toute la consigne."
  },
  {
    id: "cg-e22", type: "ecriture", chapitre: "Effets de commerce",
    enonce: "Exo 10-1 – Tu es client. Tu acceptes une lettre de change de 12 000 € pour régler ton fournisseur.",
    lignes: [
      { compte: "401", libelle: "Fournisseurs", debit: 12000 },
      { compte: "403", libelle: "Fournisseurs – effets à payer", credit: 12000 }
    ],
    corrige: "Côté acheteur : la dette 401 devient un effet à payer 403."
  },
  {
    id: "cg-e23", type: "ecriture", chapitre: "Effets de commerce",
    enonce: "Exo 10-1 – Tu es vendeur. Tu reçois l'effet accepté de 12 000 € de ton client.",
    lignes: [
      { compte: "413", libelle: "Clients – effets à recevoir", debit: 12000 },
      { compte: "411", libelle: "Clients", credit: 12000 }
    ],
    corrige: "Le client a accepté : la créance est matérialisée par un effet (413)."
  },
  {
    id: "cg-e24", type: "ecriture", chapitre: "Effets de commerce",
    enonce: "Exo 10-1 – Tu remets l'effet de 12 000 € à l'encaissement (la banque ne versera l'argent qu'à l'échéance).",
    lignes: [
      { compte: "5113", libelle: "Effets à l'encaissement", debit: 12000 },
      { compte: "413", libelle: "Clients – effets à recevoir", credit: 12000 }
    ],
    corrige: "Remise à l'encaissement : 413 → 5113."
  },
  {
    id: "cg-e25", type: "ecriture", chapitre: "Effets de commerce",
    enonce: "Exo 10-2 – La banque crédite le net d'un effet de 12 000 € remis à l'escompte, après déduction de 120 € d'intérêts et de 50 € HT de frais (TVA 20 %).",
    lignes: [
      { compte: "512", libelle: "Banque", debit: 11820 },
      { compte: "6275", libelle: "Frais sur effets", debit: 50 },
      { compte: "44566", libelle: "TVA déductible sur ABS", debit: 10 },
      { compte: "6616", libelle: "Intérêts bancaires et sur opérations de financement", debit: 120 },
      { compte: "5114", libelle: "Effets à l'escompte", credit: 12000 }
    ],
    corrige: "On solde tout l'effet (12 000) ; la banque ne verse que le net. Frais : 6275 + TVA ; intérêts : 6616 sans TVA."
  },
  {
    id: "cg-e26", type: "ecriture", chapitre: "Effets de commerce",
    enonce: "Exo 13 n°10 – Un effet de 1 500 €, déjà enregistré comme encaissé, revient impayé.",
    lignes: [
      { compte: "411", libelle: "Clients", debit: 1500 },
      { compte: "512", libelle: "Banque", credit: 1500 }
    ],
    corrige: "Un impayé = on annule l'encaissement : 411 D / 512 C. Le client nous doit toujours l'argent."
  },
  {
    id: "cg-e27", type: "ecriture", chapitre: "Rapprochement bancaire",
    enonce: "Exo 12 – Le relevé fait apparaître des frais bancaires de 52,80 € TTC (44 € HT + 8,80 € de TVA), non comptabilisés.",
    lignes: [
      { compte: "627", libelle: "Services bancaires et assimilés", debit: 44 },
      { compte: "44566", libelle: "TVA déductible sur ABS", debit: 8.80 },
      { compte: "512", libelle: "Banque", credit: 52.80 }
    ],
    corrige: "Seuls les frais bancaires (nouvelle charge) portent de la TVA."
  },
  {
    id: "cg-e28", type: "ecriture", chapitre: "Rapprochement bancaire",
    enonce: "Exo 12 – Le relevé montre un prélèvement ENEDIS de 264 € (facture déjà enregistrée), non comptabilisé en banque.",
    lignes: [
      { compte: "401", libelle: "Fournisseurs", debit: 264 },
      { compte: "512", libelle: "Banque", credit: 264 }
    ],
    corrige: "La facture et sa TVA sont déjà enregistrées : on ne passe que le paiement, sans TVA."
  },
  {
    id: "cg-e29", type: "ecriture", chapitre: "Rapprochement bancaire",
    enonce: "Exo 12 – Le relevé montre un virement reçu du client SUP de 1 386 €, non comptabilisé.",
    lignes: [
      { compte: "512", libelle: "Banque", debit: 1386 },
      { compte: "411", libelle: "Clients", credit: 1386 }
    ],
    corrige: "Sur le relevé mais pas en compta ⇒ écriture à passer ; pas de TVA."
  },
  {
    id: "cg-e30", type: "ecriture", chapitre: "Rapprochement bancaire",
    enonce: "Exo 12 – Le relevé montre le paiement de l'effet KREME (effet à payer) de 7 485 €, non comptabilisé.",
    lignes: [
      { compte: "403", libelle: "Fournisseurs – effets à payer", debit: 7485 },
      { compte: "512", libelle: "Banque", credit: 7485 }
    ],
    corrige: "Effet à payer réglé par la banque : 403 D / 512 C."
  },
  {
    id: "cg-e31", type: "ecriture", chapitre: "TVA",
    enonce: "Exo 9 – Centralisation de la TVA au 31/03. Soldes des comptes : 44571 TVA collectée 7 980 (crédit) ; 4452 TVA due intracommunautaire 2 000 (crédit) ; 44566 TVA sur ABS 4 860 (débit) ; 44562 TVA sur immobilisations 683 (débit).",
    lignes: [
      { compte: "44571", libelle: "TVA collectée", debit: 7980 },
      { compte: "4452", libelle: "TVA due intracommunautaire", debit: 2000 },
      { compte: "44566", libelle: "TVA déductible sur ABS", credit: 4860 },
      { compte: "44562", libelle: "TVA déductible sur immobilisations", credit: 683 },
      { compte: "44551", libelle: "TVA à décaisser", credit: 4437 }
    ],
    corrige: "On solde les comptes de TVA : ce qui était au crédit passe au débit et inversement. La différence (9 980 − 5 543 = 4 437) va en 44551."
  },
  {
    id: "cg-e32", type: "ecriture", chapitre: "Charges de personnel",
    enonce: "Enregistrement du salaire : brut 3 000 € ; cotisations salariales 450 € (URSSAF) et 210 € (autres organismes) ; prélèvement à la source 150 €.",
    lignes: [
      { compte: "641", libelle: "Rémunérations du personnel", debit: 3000 },
      { compte: "431", libelle: "Sécurité sociale", credit: 450 },
      { compte: "437", libelle: "Autres organismes sociaux", credit: 210 },
      { compte: "4421", libelle: "Prélèvement à la source", credit: 150 },
      { compte: "421", libelle: "Personnel – rémunérations dues", credit: 2190 }
    ],
    corrige: "Net à payer = 3 000 − 450 − 210 − 150 = 2 190 (421)."
  },
  {
    id: "cg-e33", type: "ecriture", chapitre: "Charges de personnel",
    enonce: "Charges patronales du mois : 900 € dues à l'URSSAF et 390 € aux autres organismes sociaux.",
    lignes: [
      { compte: "645", libelle: "Charges de sécurité sociale et de prévoyance", debit: 1290 },
      { compte: "431", libelle: "Sécurité sociale", credit: 900 },
      { compte: "437", libelle: "Autres organismes sociaux", credit: 390 }
    ],
    corrige: "Les charges patronales s'ajoutent au brut et sont une vraie charge (645)."
  },
  {
    id: "cg-e34", type: "ecriture", chapitre: "Charges de personnel",
    enonce: "Clôture – Congés acquis non pris : 1 000 € ; charges sociales correspondantes à 43 %.",
    lignes: [
      { compte: "6412", libelle: "Rémunérations – congés payés", debit: 1000 },
      { compte: "4282", libelle: "Dettes provisionnées pour congés à payer", credit: 1000 },
      { compte: "64582", libelle: "Charges sociales sur congés payés", debit: 430 },
      { compte: "4382", libelle: "Charges sociales sur congés à payer", credit: 430 }
    ],
    corrige: "6412 ↔ 4282 (le salaire) et 64582 ↔ 4382 (les charges sociales : 1 000 × 43 % = 430)."
  },

  /* ============================ QUESTIONS DE COURS ============================ */
  {
    id: "cg-r01", type: "cours", chapitre: "TVA",
    question: "Distingue le fait générateur et l'exigibilité de la TVA.",
    corrige: "Le fait générateur est le moment à partir duquel la TVA doit être comptabilisée dans les journaux. L'exigibilité est le moment à partir duquel la TVA doit être déclarée aux impôts. Pour les biens : livraison / facturation (et dès les acomptes encaissés). Pour les services : exécution du service pour le fait générateur, encaissement ou paiement pour l'exigibilité (sauf option pour le régime des débits).",
    motsCles: [["comptabilis", "journaux"], ["déclar"], ["encaissement", "paiement"]]
  },
  {
    id: "cg-r02", type: "cours", chapitre: "TVA",
    question: "Qu'est-ce que le régime des débits ? Quel est l'avantage du régime de base ?",
    corrige: "Le régime des débits consiste, au lieu d'attendre la date d'encaissement pour déclarer la TVA sur un service, à la déclarer dès la facturation, sans attendre le règlement. Avantage du régime de base : on n'avance pas l'argent de la TVA (on la déclare quand le client a payé).",
    motsCles: [["facturation", "facture"], ["encaissement", "payé", "règlement"], ["avance"]]
  },
  {
    id: "cg-r03", type: "cours", chapitre: "TVA",
    question: "Comment calcule-t-on la TVA à décaisser du mois et comment centralise-t-on les comptes de TVA ?",
    corrige: "TVA collectée − TVA déductible − crédit de TVA du mois précédent = TVA à décaisser (ou crédit de TVA à reporter si le résultat est négatif). À la centralisation, on solde les comptes : ce qui était au crédit (collectée) passe au débit, ce qui était au débit (déductible) passe au crédit. La différence va en 44551 (à décaisser) ou en 44567 (crédit de TVA).",
    motsCles: [["collectée"], ["déductible"], ["44551"], ["44567", "crédit de tva"]]
  },
  {
    id: "cg-r04", type: "cours", chapitre: "RRR et escomptes",
    question: "Différencie les RRR et l'escompte (nature, comptes, effet sur la TVA).",
    corrige: "Les RRR (rabais, remises, ristournes) sont des réductions commerciales du prix : on modifie les ventes/achats et la TVA ; s'ils sont accordés après facture, on utilise 609 / 709 (ou 629, 7096…). L'escompte est une réduction financière pour paiement rapide : on ne touche pas aux ventes/achats, on passe en 665 (accordé) / 765 (obtenu), mais la TVA est corrigée (20 % de l'escompte).",
    motsCles: [["commercial"], ["financi"], ["609", "709"], ["665", "765"], ["tva"]]
  },
  {
    id: "cg-r05", type: "cours", chapitre: "RRR et escomptes",
    question: "Décris la méthode en 5 étapes pour traiter une facture avec RRR, avoir et escompte.",
    corrige: "1. Écrire la facture en cascade. 2. Se demander si l'on est client (on achète) ou fournisseur (on vend). 3. Faire l'écriture en 3 blocs : HT, TVA, TTC chez le tiers. 4. Pour un avoir (retour ou RRR après facture) : écriture miroir de la facture. 5. Pour un escompte : base = dernier net commercial HT, TVA = 20 % de l'escompte, on solde tout le tiers, la banque est le solde qui équilibre.",
    motsCles: [["cascade"], ["client"], ["miroir"], ["net commercial"], ["équilibr", "banque"]]
  },
  {
    id: "cg-r06", type: "cours", chapitre: "Rapprochement bancaire",
    question: "Quelles sont les 4 étapes du rapprochement bancaire, et pour quelles opérations passe-t-on une écriture ?",
    corrige: "1. Reprendre les écarts de début de période et vérifier qu'ils sont justifiés. 2. Pointer les opérations présentes des deux côtés. 3. Établir le tableau de rapprochement jusqu'à obtenir des soldes concordants. 4. Passer les écritures de régularisation. On ne passe d'écriture que pour ce qui est sur le relevé mais pas en compta (frais, prélèvements, virements reçus, effets encaissés, impayés) ; ce qui est en compta mais pas sur le relevé est un simple décalage.",
    motsCles: [["pointer", "pointage"], ["concordant"], ["relevé"], ["décalage", "aucune écriture"]]
  },
  {
    id: "cg-r07", type: "cours", chapitre: "Effets de commerce",
    question: "Définis la lettre de change et l'endossement, et donne la différence entre remise à l'encaissement et remise à l'escompte.",
    corrige: "Lettre de change : le fournisseur (tireur) demande au client (tiré) de payer à une date ; le client l'accepte en la signant. Endossement : on transmet l'effet reçu à un tiers (par exemple pour payer un fournisseur). Remise à l'encaissement (5113) : l'argent n'est versé qu'à l'échéance. Remise à l'escompte (5114) : la banque verse l'argent tout de suite, moins ses frais et intérêts.",
    motsCles: [["tireur", "tiré"], ["transm"], ["échéance"], ["tout de suite", "immédiat"], ["frais", "intérêts"]]
  },
  {
    id: "cg-r08", type: "cours", chapitre: "Charges de personnel",
    question: "Distingue les charges salariales et les charges patronales.",
    corrige: "Les charges salariales sont des retenues sur le salaire du salarié, reversées aux organismes (431, 437) : elles ne coûtent rien en plus à l'entreprise. Les charges patronales sont des cotisations payées en plus par l'employeur, non retenues sur le salaire : c'est une vraie charge (645). Charge totale = brut + charges patronales.",
    motsCles: [["retenu"], ["en plus", "employeur"], ["645"], ["brut"]]
  }
];
