/*
 * Droit – Droit des contrats.
 * Source unique : support « Les contrats » (Droit des contrats – Nicolas Duburch) :
 * formation, effets, paiement, inexécution, contrats de l'entreprise.
 */
window.EXERCICES["droit"] = [
  /* ============================ QCM ============================ */
  {
    id: "dr-q01", type: "qcm", chapitre: "Obligations et principes",
    question: "Selon l'article 1101 du Code civil (version 2016), le contrat est :",
    choix: [
      "Une convention par laquelle une ou plusieurs personnes s'obligent à donner, faire ou ne pas faire quelque chose",
      "Un accord de volontés entre deux ou plusieurs personnes destiné à créer, modifier, transmettre ou éteindre des obligations",
      "Une manifestation de volonté d'une seule personne destinée à produire des effets de droit",
      "Un événement auquel la loi attache des effets juridiques non recherchés"
    ],
    bonnes: [1],
    explication: "La première proposition est la version de 1804. L'ordonnance de 2016 retient : « accord de volontés entre deux ou plusieurs personnes destiné à créer, modifier, transmettre ou éteindre des obligations »."
  },
  {
    id: "dr-q02", type: "qcm", chapitre: "Obligations et principes",
    question: "Lequel de ces actes est un acte juridique unilatéral ?",
    choix: ["Un contrat de vente", "Un testament", "Un bail commercial", "Un contrat de franchise"],
    bonnes: [1],
    explication: "S'il n'existe qu'une seule partie, c'est un acte juridique unilatéral : testament, reconnaissance de paternité, démission, licenciement…"
  },
  {
    id: "dr-q03", type: "qcm", chapitre: "Obligations et principes",
    question: "Les faits juridiques (hors de tout contrat) peuvent donner lieu à quel type de responsabilité ?",
    choix: ["Responsabilité civile contractuelle", "Responsabilité civile délictuelle", "Aucune responsabilité", "Responsabilité administrative"],
    bonnes: [1],
    explication: "Les faits juridiques, intentionnels ou non, peuvent engager la responsabilité civile délictuelle (articles 1240 et suivants du Code civil)."
  },
  {
    id: "dr-q04", type: "qcm", chapitre: "Obligations et principes",
    question: "Que devient une clause contraire à une règle impérative (d'ordre public) ?",
    choix: ["Elle s'applique quand même", "Elle est réputée non écrite", "Elle rend tout le contrat inexistant", "Elle s'applique si le juge l'accepte"],
    bonnes: [1],
    explication: "Les parties ne peuvent pas contredire les règles impératives ou d'ordre public, sinon la clause est réputée non écrite. Les règles supplétives, elles, peuvent être écartées."
  },
  {
    id: "dr-q05", type: "qcm", chapitre: "Obligations et principes",
    question: "Que signifie le principe du consensualisme (article 1172) ?",
    choix: [
      "Le contrat doit toujours être écrit et signé",
      "Le contrat se forme par le seul échange des consentements",
      "Le contrat doit être validé par un juge",
      "Le contrat peut être révoqué unilatéralement"
    ],
    bonnes: [1],
    explication: "Sauf disposition contraire, le contrat se forme par le seul échange des consentements : il peut être formé sans écrit signé."
  },
  {
    id: "dr-q06", type: "qcm", chapitre: "Classification des contrats",
    question: "Un contrat synallagmatique doit être rédigé en combien d'originaux (article 1375) ?",
    choix: ["Un seul, remis au créancier", "Autant qu'il y a de parties ayant un intérêt distinct", "Deux, dans tous les cas", "Aucun : l'écrit n'est jamais requis"],
    bonnes: [1],
    explication: "Contrat synallagmatique : autant d'originaux que de parties ayant un intérêt distinct, chacun mentionnant le nombre d'originaux. Contrat unilatéral : un seul exemplaire remis au créancier."
  },
  {
    id: "dr-q07", type: "qcm", chapitre: "Classification des contrats",
    question: "Dans un contrat aléatoire (ex. assurance), peut-on invoquer la lésion ?",
    choix: ["Oui, toujours", "Non : l'aléa chasse la lésion", "Oui, si le contrat est à titre gratuit", "Seulement entre professionnels"],
    bonnes: [1],
    explication: "Dans un contrat aléatoire, il n'est pas possible d'invoquer la lésion pour disproportion des obligations : l'aléa chasse la lésion."
  },
  {
    id: "dr-q08", type: "qcm", chapitre: "Classification des contrats",
    question: "Comment s'appelle le contrat qui se forme par la remise d'une chose ?",
    choix: ["Consensuel", "Solennel", "Réel", "Commutatif"],
    bonnes: [2],
    explication: "Consensuel : rencontre des consentements. Solennel : formalités exigées pour la validité (ex. acte notarié). Réel : formé par la remise d'une chose."
  },
  {
    id: "dr-q09", type: "qcm", chapitre: "Classification des contrats",
    question: "Dans un contrat à exécution successive, l'anéantissement du contrat :",
    choix: [
      "Est rétroactif et entraîne la restitution de la chose et du prix",
      "Est une résiliation qui ne joue que pour l'avenir, sans restitution",
      "Est impossible",
      "Entraîne obligatoirement des dommages-intérêts"
    ],
    bonnes: [1],
    explication: "Contrat à exécution instantanée : annulation rétroactive avec restitutions. Contrat à exécution successive : résiliation, sans restitution, pour l'avenir."
  },
  {
    id: "dr-q10", type: "qcm", chapitre: "Classification des contrats",
    question: "Quelle conséquence a le caractère intuitu personae d'un contrat ?",
    choix: [
      "Le contrat se transmet aux héritiers",
      "Le contrat disparaît au décès du cocontractant et l'erreur sur la personne est admise",
      "Le contrat devient solennel",
      "Le contrat devient aléatoire"
    ],
    bonnes: [1],
    explication: "Conclu en considération de la personne, le contrat disparaît au décès du cocontractant, n'est pas transmis aux héritiers, et l'erreur sur la personne est admise."
  },
  {
    id: "dr-q11", type: "qcm", chapitre: "Formation du contrat",
    question: "En matière civile, à partir de quelle valeur un écrit est-il exigé pour prouver un acte juridique (article 1359) ?",
    choix: ["150 €", "1 500 €", "15 000 €", "Toujours, quelle que soit la valeur"],
    bonnes: [1],
    explication: "En matière civile, l'écrit n'est exigé que pour les actes d'une valeur supérieure à 1 500 € ; en dessous, la preuve est libre. En matière commerciale, la preuve est libre."
  },
  {
    id: "dr-q12", type: "qcm", chapitre: "Formation du contrat",
    question: "Depuis l'ordonnance de 2016, quelles sont les conditions de validité du contrat (article 1128) ?",
    choix: [
      "Consentement, capacité, objet certain, cause licite",
      "Consentement, capacité, contenu licite et certain",
      "Écrit, signature, prix déterminé",
      "Consentement, écrit, capacité"
    ],
    bonnes: [1],
    explication: "Trois conditions : consentement, capacité, contenu licite et certain. L'ordonnance de 2016 a supprimé la condition historique de « cause licite »."
  },
  {
    id: "dr-q13", type: "qcm", chapitre: "Formation du contrat",
    question: "Une offre ne mentionne aucun délai. Combien de temps engage-t-elle son auteur ?",
    choix: ["Elle n'engage pas", "Un délai raisonnable", "Exactement 15 jours", "Sans limite de durée"],
    bonnes: [1],
    explication: "Si l'offre ne prévoit pas de délai, il convient d'appliquer un délai raisonnable (article 1116)."
  },
  {
    id: "dr-q14", type: "qcm", chapitre: "Formation du contrat",
    question: "Le silence vaut-il acceptation ?",
    choix: [
      "Oui, toujours",
      "Non, par principe (sauf cas particuliers : relations d'affaires, client qui monte dans un taxi…)",
      "Oui, entre professionnels",
      "Oui, si l'offre est écrite"
    ],
    bonnes: [1],
    explication: "« Qui ne dit mot ne consent pas » : le silence ne vaut pas acceptation (article 1120), sauf certains cas où l'acceptation peut être tacite."
  },
  {
    id: "dr-q15", type: "qcm", chapitre: "Formation du contrat",
    question: "Entre absents, quand le contrat est-il conclu (article 1121) ?",
    choix: [
      "Dès l'émission de l'acceptation",
      "Dès que l'acceptation parvient à l'offrant",
      "À la signature d'un écrit",
      "À l'exécution de la première prestation"
    ],
    bonnes: [1],
    explication: "Le contrat est conclu dès que l'acceptation parvient à l'offrant, au lieu où elle est parvenue. Avant, l'acceptation peut être librement rétractée."
  },
  {
    id: "dr-q16", type: "qcm", chapitre: "Formation du contrat",
    question: "Une acceptation qui modifie le prix proposé dans l'offre constitue :",
    choix: ["Une acceptation valable", "Une contre-offre", "Un pacte de préférence", "Une promesse unilatérale"],
    bonnes: [1],
    explication: "Le contrat se forme si l'acceptation est pure et simple ; si les conditions de l'offre (le prix par exemple) sont changées, il s'agit d'une contre-offre."
  },
  {
    id: "dr-q17", type: "qcm", chapitre: "Formation du contrat",
    question: "La rupture abusive des pourparlers engage :",
    choix: ["La responsabilité contractuelle", "La responsabilité civile délictuelle", "La nullité du contrat", "Aucune responsabilité : la rupture est libre"],
    bonnes: [1],
    explication: "Le principe est la libre rupture des pourparlers, mais l'abus du droit de rompre est une faute engageant la responsabilité civile délictuelle (articles 1240 et s.)."
  },
  {
    id: "dr-q18", type: "qcm", chapitre: "Formation du contrat",
    question: "Qu'est-ce qu'un pacte de préférence ?",
    choix: [
      "Un engagement de conclure le contrat définitif dans un délai donné",
      "Une convention par laquelle une partie s'engage, si elle décide de contracter, à s'adresser en priorité au bénéficiaire",
      "Une clause d'exclusivité d'approvisionnement",
      "Un accord de confidentialité"
    ],
    bonnes: [1],
    explication: "C'est un droit de priorité. Le bénéficiaire peut obtenir l'annulation du contrat passé en fraude de ses droits si le tiers est de mauvaise foi et connaissait son intention (article 1123)."
  },
  {
    id: "dr-q19", type: "qcm", chapitre: "Formation du contrat",
    question: "Que dit l'article 1589 du Code civil à propos de la promesse synallagmatique de vente ?",
    choix: ["Elle est nulle", "Elle vaut vente", "Elle doit être notariée", "Elle n'engage que le vendeur"],
    bonnes: [1],
    explication: "Promesse synallagmatique de vente vaut vente (consentement réciproque des deux parties sur la chose et sur le prix), par exemple le compromis de vente immobilière."
  },
  {
    id: "dr-q20", type: "qcm", chapitre: "Vices du consentement",
    question: "Sur quoi l'erreur n'est-elle PAS admise comme vice du consentement ?",
    choix: ["Sur les qualités substantielles de la chose", "Sur la personne, dans un contrat intuitu personae", "Sur la valeur ou sur les motifs", "Sur la nature du contrat"],
    bonnes: [2],
    explication: "L'erreur sur les motifs n'est pas admise, ni celle sur la valeur."
  },
  {
    id: "dr-q21", type: "qcm", chapitre: "Vices du consentement",
    question: "Quelles conditions l'erreur doit-elle remplir pour entraîner l'annulation ?",
    choix: ["Être déterminante et excusable", "Être provoquée par le cocontractant", "Porter sur la valeur", "Être prouvée par écrit"],
    bonnes: [0],
    explication: "L'erreur doit être déterminante du consentement (sans elle, on n'aurait pas contracté) et excusable (on ne pardonnera pas à un bijoutier de se tromper sur l'authenticité d'une bague)."
  },
  {
    id: "dr-q22", type: "qcm", chapitre: "Vices du consentement",
    question: "Un vendeur se tait volontairement sur une information déterminante. Comment qualifie-t-on ce comportement ?",
    choix: ["Dolus bonus", "Réticence dolosive", "Violence économique", "Erreur obstacle"],
    bonnes: [1],
    explication: "Le dol peut résulter de manœuvres, de mensonges ou d'un simple silence (réticence dolosive) dès lors que l'information non révélée est déterminante."
  },
  {
    id: "dr-q23", type: "qcm", chapitre: "Vices du consentement",
    question: "Le dol émanant d'un tiers au contrat permet-il l'annulation ?",
    choix: [
      "Oui, toujours",
      "En principe non, sauf s'il émane du représentant, gérant d'affaires, préposé, porte-fort du contractant ou d'un tiers de connivence",
      "Oui, si la victime est un consommateur",
      "Non, jamais"
    ],
    bonnes: [1],
    explication: "Le dol doit émaner du cocontractant ; le dol d'un tiers n'est en principe pas admis (sinon simple dommages-intérêts), sauf les exceptions de l'article 1138."
  },
  {
    id: "dr-q24", type: "qcm", chapitre: "Vices du consentement",
    question: "Parmi les vices du consentement, lequel peut émaner d'un tiers ?",
    choix: ["Le dol", "La violence", "L'erreur sur la valeur", "Aucun"],
    bonnes: [1],
    explication: "La violence peut être morale, physique ou économique et elle peut émaner d'un tiers. Elle doit être injuste et illégitime."
  },
  {
    id: "dr-q25", type: "qcm", chapitre: "Rétractation, arrhes et acomptes",
    question: "Quel est le délai de rétractation pour un contrat conclu à distance (vente sur internet) ?",
    choix: ["7 jours", "10 jours", "14 jours", "30 jours"],
    bonnes: [2],
    explication: "Contrats à distance et hors établissement : 14 jours. Assurance-vie : 30 jours. Agence matrimoniale : 7 jours. Formation professionnelle : 10 jours."
  },
  {
    id: "dr-q26", type: "qcm", chapitre: "Rétractation, arrhes et acomptes",
    question: "Le vendeur se désiste d'un contrat pour lequel il a reçu des arrhes. Que doit-il faire ?",
    choix: ["Rien", "Rembourser les arrhes", "Restituer le double des sommes perçues", "Exécuter le contrat de force"],
    bonnes: [2],
    explication: "Avec des arrhes, chaque partie peut se désister : l'acheteur perd les arrhes ; le vendeur restitue le double."
  },
  {
    id: "dr-q27", type: "qcm", chapitre: "Rétractation, arrhes et acomptes",
    question: "Entre professionnels, sans précision du contrat, une somme versée d'avance est réputée être :",
    choix: ["Des arrhes", "Un acompte", "Un dépôt de garantie", "Une clause pénale"],
    bonnes: [1],
    explication: "Entre professionnels : acompte. Entre professionnel et consommateur, si rien n'est précisé : arrhes."
  },
  {
    id: "dr-q28", type: "qcm", chapitre: "Capacité et contenu",
    question: "Un représentant agit au-delà de ses pouvoirs. L'acte est-il opposable au représenté ?",
    choix: [
      "Oui, toujours",
      "Non, sauf si le tiers a légitimement cru en la réalité des pouvoirs du représentant",
      "Oui, si le représentant est un salarié",
      "Non, et le contrat est nul de nullité absolue"
    ],
    bonnes: [1],
    explication: "Article 1153 : l'acte hors pouvoirs est inopposable au représenté, sauf si le tiers a légitimement cru en ses pouvoirs (comportement ou déclarations du représenté)."
  },
  {
    id: "dr-q29", type: "qcm", chapitre: "Capacité et contenu",
    question: "Que dit l'article 1169 du Code civil ?",
    choix: [
      "Le défaut d'équivalence des prestations est toujours une cause de nullité",
      "Un contrat à titre onéreux est nul lorsque la contrepartie convenue est illusoire ou dérisoire au moment de sa formation",
      "Le prix doit toujours être fixé par un tiers",
      "La cause doit être licite et morale"
    ],
    bonnes: [1],
    explication: "Article 1169 : nullité si la contrepartie est illusoire ou dérisoire lors de la formation. L'article 1168 précise que le défaut d'équivalence n'est pas, en principe, une cause de nullité."
  },
  {
    id: "dr-q30", type: "qcm", chapitre: "Sanctions de la formation",
    question: "Qui peut demander une nullité relative ?",
    choix: ["Tout intéressé", "Seulement celui qu'elle est destinée à protéger", "Le ministère public uniquement", "Le juge d'office"],
    bonnes: [1],
    explication: "Nullité relative (vices du consentement, incapacité, ordre public de protection) : seule la personne protégée. Nullité absolue (intérêt général) : tout intéressé. Les deux se prescrivent par 5 ans."
  },
  {
    id: "dr-q31", type: "qcm", chapitre: "Sanctions de la formation",
    question: "Quelles nullités peuvent faire l'objet d'une confirmation ?",
    choix: ["Les nullités absolues", "Les nullités relatives seulement", "Toutes les nullités", "Aucune"],
    bonnes: [1],
    explication: "La confirmation (renonciation à se prévaloir de la nullité, article 1182) n'est possible que pour les nullités relatives."
  },
  {
    id: "dr-q32", type: "qcm", chapitre: "Sanctions de la formation",
    question: "Une partie peut sommer l'autre de confirmer le contrat ou d'agir en nullité. Dans quel délai ?",
    choix: ["1 mois", "6 mois", "2 ans", "5 ans"],
    bonnes: [1],
    explication: "L'écrit demande de confirmer ou d'agir en nullité dans un délai de 6 mois, à peine de forclusion ; à défaut, le contrat est réputé confirmé."
  },
  {
    id: "dr-q33", type: "qcm", chapitre: "Sanctions de la formation",
    question: "En quoi la résolution se distingue-t-elle de la nullité ?",
    choix: [
      "La résolution n'est jamais rétroactive",
      "La résolution sanctionne une irrégularité postérieure à la formation (inexécution, condition résolutoire)",
      "La résolution ne concerne que les contrats unilatéraux",
      "Il n'y a aucune différence"
    ],
    bonnes: [1],
    explication: "Les deux sont rétroactives, mais la nullité sanctionne une condition de formation, alors que la résolution trouve son fondement dans une irrégularité postérieure."
  },
  {
    id: "dr-q34", type: "qcm", chapitre: "Effets du contrat",
    question: "En cas d'imprévision (article 1195), que doit faire la partie qui demande une renégociation ?",
    choix: [
      "Suspendre immédiatement ses obligations",
      "Continuer à exécuter ses obligations pendant la renégociation",
      "Résilier le contrat unilatéralement",
      "Saisir directement le juge pour annuler le contrat"
    ],
    bonnes: [1],
    explication: "Elle continue à exécuter ses obligations durant la renégociation. En cas d'échec : résolution d'un commun accord ou adaptation par le juge ; à défaut d'accord dans un délai raisonnable, le juge peut réviser le contrat ou y mettre fin."
  },
  {
    id: "dr-q35", type: "qcm", chapitre: "Effets du contrat",
    question: "Quelle clause fait varier le prix en fonction d'un indice de référence, sans intervention des parties ?",
    choix: ["Clause de hardship", "Clause d'indexation (échelle mobile)", "Clause d'earn out", "Clause de dédit"],
    bonnes: [1],
    explication: "La clause d'indexation fait varier le prix selon un indice ayant un lien direct avec l'objet du contrat ou l'activité des parties. La clause de hardship oblige à renégocier (obligation de moyens)."
  },
  {
    id: "dr-q36", type: "qcm", chapitre: "Effets du contrat",
    question: "En cas de conflit entre des tiers, les uns invoquant l'acte apparent, les autres la contre-lettre, le juge fait prévaloir :",
    choix: ["La contre-lettre", "L'acte apparent", "Le plus récent des deux actes", "Aucun des deux"],
    bonnes: [1],
    explication: "La contre-lettre est inopposable aux tiers de bonne foi ; les tiers peuvent s'en prévaloir ; en cas de conflit entre tiers, l'acte apparent prévaut."
  },
  {
    id: "dr-q37", type: "qcm", chapitre: "Effets du contrat",
    question: "Quelle action permet au créancier d'agir à la place de son débiteur défaillant contre le propre débiteur de celui-ci ?",
    choix: ["L'action paulienne", "L'action oblique", "L'action directe", "L'action estimatoire"],
    bonnes: [1],
    explication: "Action oblique (article 1341-1) : créance certaine, liquide et exigible, débiteur insolvable. L'action paulienne vise les actes faits en fraude, qui deviennent inopposables au créancier."
  },
  {
    id: "dr-q38", type: "qcm", chapitre: "Effets du contrat",
    question: "Le contrat d'assurance-vie au profit d'un bénéficiaire est un exemple de :",
    choix: ["Promesse de porte-fort", "Stipulation pour autrui", "Contre-lettre", "Pacte de préférence"],
    bonnes: [1],
    explication: "Stipulation pour autrui (article 1205) : le stipulant obtient du promettant un engagement au profit d'un tiers bénéficiaire, qui devient créancier sans avoir été partie au contrat."
  },
  {
    id: "dr-q39", type: "qcm", chapitre: "Paiement",
    question: "À défaut de délai convenu, quel est le délai de paiement fixé par la loi (L441-10 C. com.) ?",
    choix: ["15 jours", "30 jours après réception des marchandises ou exécution de la prestation", "45 jours fin de mois", "60 jours après émission de la facture"],
    bonnes: [1],
    explication: "Délai par défaut : 30 jours. Délai maximum convenu : 45 jours fin de mois ou 60 jours à compter de l'émission de la facture."
  },
  {
    id: "dr-q40", type: "qcm", chapitre: "Paiement",
    question: "Si les CGV ne prévoient rien, quel est le taux des pénalités de retard ?",
    choix: ["Le taux d'intérêt légal", "3 fois le taux d'intérêt légal", "Le taux de la BCE majoré de 10 points", "1,5 fois le taux d'intérêt légal"],
    bonnes: [2],
    explication: "Le taux minimum est de 3 fois le taux d'intérêt légal ; si les CGV ne prévoient rien, c'est le taux BCE majoré de 10 points."
  },
  {
    id: "dr-q41", type: "qcm", chapitre: "Paiement",
    question: "Si les parties n'ont rien prévu (et hors cas particuliers), où le paiement doit-il être effectué ?",
    choix: ["Au domicile du créancier", "Au domicile du débiteur", "Au tribunal", "À la banque du créancier"],
    bonnes: [1],
    explication: "Les dettes sont quérables par principe, et non portables (article 1342-6) : paiement au domicile du débiteur."
  },
  {
    id: "dr-q42", type: "qcm", chapitre: "Inexécution",
    question: "Laquelle de ces sanctions ne figure PAS à l'article 1217 du Code civil ?",
    choix: ["La réduction du prix", "L'exécution forcée en nature", "La nullité du contrat", "La résolution du contrat"],
    bonnes: [2],
    explication: "Article 1217 : exception d'inexécution, exécution forcée en nature, réduction du prix, résolution, réparation. La nullité sanctionne la formation, pas l'inexécution."
  },
  {
    id: "dr-q43", type: "qcm", chapitre: "Inexécution",
    question: "Dans le cas d'une obligation de résultat, la faute du débiteur :",
    choix: ["Doit être prouvée par le créancier", "Est présumée : elle se déduit de l'absence de résultat", "N'est jamais retenue", "Doit être constatée par huissier"],
    bonnes: [1],
    explication: "Obligation de résultat : la faute est présumée. Obligation de moyens : le demandeur doit prouver que tous les moyens n'ont pas été mis en œuvre."
  },
  {
    id: "dr-q44", type: "qcm", chapitre: "Inexécution",
    question: "En matière contractuelle, quel préjudice est réparable, en principe ?",
    choix: [
      "Tout préjudice, même imprévisible",
      "Le préjudice prévisible, sauf dol ou faute lourde du débiteur",
      "Uniquement le préjudice corporel",
      "Uniquement le préjudice fixé par une clause pénale"
    ],
    bonnes: [1],
    explication: "Seul le préjudice prévisible est réparé (article 1231-3), sauf dol ou faute lourde. Le préjudice corporel est toujours considéré comme prévisible."
  },
  {
    id: "dr-q45", type: "qcm", chapitre: "Inexécution",
    question: "Quels sont les caractères de la force majeure ?",
    choix: ["Prévisible, irrésistible, intérieur", "Imprévisible, irrésistible, extérieur", "Imprévisible, résistible, extérieur", "Grave, durable, coûteux"],
    bonnes: [1],
    explication: "Force majeure (article 1218) : imprévisible, irrésistible, extérieur. En matière contractuelle, l'imprévisibilité s'apprécie au moment de la conclusion du contrat."
  },
  {
    id: "dr-q46", type: "qcm", chapitre: "Inexécution",
    question: "Une clause pénale prévoit un montant manifestement trop élevé. Que peut faire le juge ?",
    choix: ["Rien : la clause s'impose", "Diminuer le montant", "Annuler tout le contrat", "Augmenter le montant"],
    bonnes: [1],
    explication: "La clause pénale fixe à l'avance les dommages-intérêts ; si le montant est trop élevé, le juge peut le diminuer."
  },
  {
    id: "dr-q47", type: "qcm", chapitre: "Inexécution",
    question: "Une clause exonératoire de responsabilité peut-elle couvrir une faute lourde ?",
    choix: ["Oui", "Non : on ne peut s'exonérer ni de son dol, ni de sa faute intentionnelle, ni de sa faute lourde", "Oui, entre professionnels", "Oui, si la clause est écrite en gras"],
    bonnes: [1],
    explication: "La jurisprudence admet ces clauses en principe, mais on ne peut pas s'exonérer de son dol, de sa faute intentionnelle ou de sa faute lourde."
  },
  {
    id: "dr-q48", type: "qcm", chapitre: "Inexécution",
    question: "Dans un contrat de vente, la chose est détruite par un cas de force majeure. Qui supporte la perte ?",
    choix: ["Le débiteur (res perit debitori)", "Le propriétaire (res perit domino)", "Le vendeur, toujours", "Personne"],
    bonnes: [1],
    explication: "Principe : la perte est à la charge du débiteur. Par exception, dans les contrats translatifs de propriété (vente), les risques sont à la charge du propriétaire."
  },
  {
    id: "dr-q49", type: "qcm", chapitre: "Contrat de vente",
    question: "Selon l'article 1583, à quel moment la vente est-elle parfaite entre les parties ?",
    choix: ["À la livraison", "Au paiement du prix", "Dès l'accord sur la chose et sur le prix", "À la signature chez le notaire"],
    bonnes: [2],
    explication: "La vente est parfaite et la propriété acquise dès qu'on est convenu de la chose et du prix, même si la chose n'est pas livrée ni le prix payé."
  },
  {
    id: "dr-q50", type: "qcm", chapitre: "Contrat de vente",
    question: "Dans quel délai l'action en garantie des vices cachés doit-elle être intentée ?",
    choix: ["6 mois", "1 an", "2 ans", "5 ans"],
    bonnes: [2],
    explication: "L'action doit être intentée dans les deux ans. L'acheteur choisit l'action rédhibitoire (rendre la chose) ou estimatoire (garder la chose et récupérer une partie du prix)."
  },
  {
    id: "dr-q51", type: "qcm", chapitre: "Contrat de vente",
    question: "L'acheteur garde la chose et se fait rendre une partie du prix. Comment s'appelle cette action ?",
    choix: ["Action rédhibitoire", "Action estimatoire", "Action oblique", "Action récursoire"],
    bonnes: [1],
    explication: "Rédhibitoire : rendre la chose et se faire restituer le prix. Estimatoire : garder la chose et se faire rendre une partie du prix."
  },
  {
    id: "dr-q52", type: "qcm", chapitre: "Contrat de vente",
    question: "Pour un bien d'occasion, pendant combien de temps les défauts de conformité sont-ils présumés exister à la délivrance ?",
    choix: ["6 mois", "12 mois", "24 mois", "36 mois"],
    bonnes: [1],
    explication: "Présomption de 24 mois pour un bien neuf et de 12 mois pour un bien d'occasion (L217-7 C. cons.)."
  },
  {
    id: "dr-q53", type: "qcm", chapitre: "Contrat de vente",
    question: "Responsabilité du fait des produits défectueux : quels sont les délais de l'action ?",
    choix: [
      "2 ans à compter de la vente",
      "3 ans à compter de la découverte du défaut, dans la limite de 10 ans après la mise sur le marché",
      "5 ans à compter de la livraison",
      "10 ans à compter de la découverte"
    ],
    bonnes: [1],
    explication: "Prescription de 3 ans à compter de la découverte du défaut ; l'action s'éteint 10 ans après la mise sur le marché du produit."
  },
  {
    id: "dr-q54", type: "qcm", chapitre: "Contrat de vente",
    question: "Quel est l'effet d'une clause de réserve de propriété ?",
    choix: [
      "Elle avance le transfert de propriété à la signature",
      "Elle retarde le transfert de propriété jusqu'au paiement complet du prix",
      "Elle transfère les risques au vendeur pour toujours",
      "Elle interdit la revente de la chose"
    ],
    bonnes: [1],
    explication: "Le vendeur reste propriétaire jusqu'au paiement complet. Il peut récupérer le bien impayé, notamment en cas de procédure collective. Les risques sont aussi retardés, d'où l'intérêt de les associer à la livraison."
  },
  {
    id: "dr-q55", type: "qcm", chapitre: "Contrat d'entreprise et sous-traitance",
    question: "Qu'est-ce qui distingue le prestataire d'un contrat d'entreprise d'un salarié et d'un mandataire ?",
    choix: [
      "Il est subordonné au client et agit pour le compte du client",
      "Il n'est pas sous lien de subordination et agit pour son propre compte",
      "Il est toujours payé à l'heure",
      "Il ne peut jamais sous-traiter"
    ],
    bonnes: [1],
    explication: "Le prestataire est indépendant : pas de lien de subordination (différence avec le contrat de travail) et il agit pour son propre compte (différence avec le mandataire)."
  },
  {
    id: "dr-q56", type: "qcm", chapitre: "Contrat d'entreprise et sous-traitance",
    question: "Dans un marché privé, quand le sous-traitant agréé peut-il exercer l'action directe contre le maître de l'ouvrage ?",
    choix: [
      "Dès la signature du sous-traité",
      "Si l'entrepreneur principal ne paie pas un mois après avoir été mis en demeure",
      "Seulement si l'entrepreneur principal est en liquidation",
      "Jamais"
    ],
    bonnes: [1],
    explication: "L'action directe est ouverte un mois après la mise en demeure restée infructueuse (copie au maître de l'ouvrage), dans la limite des sommes encore dues à l'entrepreneur principal. Toute renonciation est réputée non écrite."
  },
  {
    id: "dr-q57", type: "qcm", chapitre: "Contrats de consommation",
    question: "Selon la loi Hamon de 2014, qui est consommateur ?",
    choix: [
      "Toute personne, physique ou morale, qui achète un bien",
      "Toute personne physique qui agit à des fins qui n'entrent pas dans le cadre de son activité commerciale, industrielle, artisanale ou libérale",
      "Toute entreprise de moins de 10 salariés",
      "Toute personne qui signe un contrat d'adhésion"
    ],
    bonnes: [1],
    explication: "Définition légale (article préliminaire du Code de la consommation), conforme à la définition communautaire."
  },
  {
    id: "dr-q58", type: "qcm", chapitre: "Contrats de consommation",
    question: "Quelle est la sanction d'une clause abusive ?",
    choix: ["La nullité de tout le contrat", "Elle est réputée non écrite, le reste du contrat subsiste", "Une amende uniquement", "La résolution du contrat"],
    bonnes: [1],
    explication: "La clause abusive est réputée non écrite ; le reste du contrat subsiste."
  },
  {
    id: "dr-q59", type: "qcm", chapitre: "Contrats de consommation",
    question: "Quand le prestataire doit-il informer le consommateur de la possibilité de ne pas reconduire un contrat à tacite reconduction ?",
    choix: ["Au plus tôt 6 mois et au plus tard 3 mois avant le terme", "Au plus tôt 3 mois et au plus tard 1 mois avant le terme", "Le jour du terme", "Jamais"],
    bonnes: [1],
    explication: "Information par écrit, au plus tôt 3 mois et au plus tard 1 mois avant le terme. À défaut, le consommateur peut résilier gratuitement à tout moment à compter de la reconduction."
  },
  {
    id: "dr-q60", type: "qcm", chapitre: "Contrats de consommation",
    question: "Quel est le champ d'application du crédit à la consommation (en montant) ?",
    choix: ["De 0 à 21 500 €", "De 200 € à 75 000 €", "De 1 500 € à 100 000 €", "Sans limite"],
    bonnes: [1],
    explication: "Sont exclues les opérations inférieures à 200 € ou supérieures à 75 000 € (contre 21 500 € avant la loi de 2010), sauf regroupement de crédits."
  },
  {
    id: "dr-q61", type: "qcm", chapitre: "Contrats de consommation",
    question: "Quelle est la sanction civile d'une offre de crédit à la consommation irrégulière ?",
    choix: [
      "La nullité du prêt et la restitution immédiate du capital",
      "La déchéance du droit aux intérêts : l'emprunteur ne rembourse que le capital",
      "Une simple amende de 40 €",
      "Le doublement des intérêts"
    ],
    bonnes: [1],
    explication: "Le prêteur est déchu du droit aux intérêts ; l'emprunteur ne rembourse que le capital selon l'échéancier. Des sanctions pénales existent aussi."
  },
  {
    id: "dr-q62", type: "qcm", chapitre: "Contrats de consommation",
    question: "Dans un crédit affecté, à partir de quand les obligations de l'emprunteur prennent-elles effet ?",
    choix: ["À la signature de l'offre", "À la livraison du bien ou à la fourniture de la prestation", "À l'expiration du délai de rétractation", "Au premier jour du mois suivant"],
    bonnes: [1],
    explication: "Lorsque l'offre mentionne le bien financé, les obligations de l'emprunteur ne prennent effet qu'à compter de la livraison du bien ou de la fourniture de la prestation."
  },
  {
    id: "dr-q63", type: "qcm", chapitre: "Distribution et franchise",
    question: "Loi Doubin : combien de temps avant la signature le DIP et le projet de contrat doivent-ils être remis ?",
    choix: ["10 jours", "15 jours", "20 jours", "1 mois"],
    bonnes: [2],
    explication: "Le document d'information précontractuel et le projet de contrat sont communiqués 20 jours minimum avant la signature (ou avant le versement d'une somme)."
  },
  {
    id: "dr-q64", type: "qcm", chapitre: "Distribution et franchise",
    question: "Quelle est la durée maximale d'une clause d'exclusivité (L330-1 C. com.) ?",
    choix: ["3 ans", "5 ans", "10 ans", "Illimitée"],
    bonnes: [2],
    explication: "La durée de la clause d'exclusivité est limitée à 10 ans (5 ans en droit communautaire pour l'exclusivité d'achat en franchise)."
  },
  {
    id: "dr-q65", type: "qcm", chapitre: "Distribution et franchise",
    question: "Location-gérance : combien de temps le loueur est-il solidairement responsable des dettes d'exploitation du gérant ?",
    choix: [
      "Jusqu'à la publication du contrat et pendant 6 mois après",
      "Pendant toute la durée du contrat",
      "Jamais",
      "Pendant 2 ans après la signature"
    ],
    bonnes: [0],
    explication: "Article L144-7 : solidarité jusqu'à la publication du contrat de gérance et pendant 6 mois à compter de cette publication."
  },
  {
    id: "dr-q66", type: "qcm", chapitre: "Distribution et franchise",
    question: "Quels sont les caractères du savoir-faire en franchise ?",
    choix: ["Original, breveté, public", "Secret, substantiel, identifié", "Innovant, gratuit, transmissible", "Notoire, déposé, exclusif"],
    bonnes: [1],
    explication: "Le savoir-faire doit être secret, substantiel et suffisamment identifié ; il doit être maintenu tout au long du contrat. Il n'a pas besoin d'être original ou innovant."
  },
  {
    id: "dr-q67", type: "qcm", chapitre: "Distribution et franchise",
    question: "Le franchiseur peut-il imposer ses prix de revente au franchisé ?",
    choix: ["Oui, toujours", "Non : le franchisé doit rester libre de fixer ses prix", "Oui, si le contrat le prévoit", "Oui, pour les produits de marque"],
    bonnes: [1],
    explication: "Le franchisé doit être libre dans la fixation des prix (articles L442-5 et L420-2 C. com.)."
  },
  {
    id: "dr-q68", type: "qcm", chapitre: "Distribution et franchise",
    question: "Master franchise : le franchisé principal rémunère le franchiseur et développe le réseau en toute autonomie. Quelle qualification ?",
    choix: ["Mandat", "Contrat d'entreprise", "Contrat de concession", "Contrat de travail"],
    bonnes: [2],
    explication: "Si le franchisé principal est rémunéré par le franchiseur : contrat d'entreprise ; s'il rémunère le franchiseur : concession."
  },

  /* ============================ CALCULS ============================ */
  {
    id: "dr-c01", type: "calcul", chapitre: "Rétractation, arrhes et acomptes",
    enonce: "Un consommateur verse 600 € à un professionnel lors d'une commande, sans que le contrat précise la nature de cette somme. Le professionnel se désiste.",
    champs: [
      { label: "Somme que le professionnel doit restituer", reponse: 1200, unite: "€" }
    ],
    corrige: "Entre professionnel et consommateur, si rien n'est précisé, les sommes sont réputées être des arrhes. Le vendeur qui se désiste restitue le double : 2 × 600 = 1 200 €."
  },
  {
    id: "dr-c02", type: "calcul", chapitre: "Contrats de consommation",
    enonce: "Crédit à la consommation à taux fixe (non renouvelable). L'emprunteur rembourse par anticipation 20 000 € ; il reste plus d'un an avant la fin du contrat. Aucun autre remboursement anticipé dans les 12 derniers mois.",
    champs: [
      { label: "Indemnité maximale que le prêteur peut exiger", reponse: 200, unite: "€" }
    ],
    corrige: "Remboursement supérieur à 10 000 € sur 12 mois et délai restant supérieur à 1 an ⇒ indemnité plafonnée à 1 % : 20 000 × 1 % = 200 € (et jamais plus que les intérêts restant à courir)."
  },
  {
    id: "dr-c03", type: "calcul", chapitre: "Contrats de consommation",
    enonce: "Même situation, mais il reste moins d'un an avant la fin du contrat. Remboursement anticipé : 20 000 €.",
    champs: [
      { label: "Indemnité maximale", reponse: 100, unite: "€" }
    ],
    corrige: "Si le délai ne dépasse pas 1 an, l'indemnité ne peut dépasser 0,5 % : 20 000 × 0,5 % = 100 €."
  },
  {
    id: "dr-c04", type: "calcul", chapitre: "Contrats de consommation",
    enonce: "Un emprunteur est défaillant. Le prêteur exige le remboursement immédiat du capital restant dû, soit 6 000 €.",
    champs: [
      { label: "Indemnité que le prêteur peut demander", reponse: 480, unite: "€" }
    ],
    corrige: "Déchéance du terme : indemnité égale à 8 % du capital restant dû, soit 6 000 × 8 % = 480 €."
  },
  {
    id: "dr-c05", type: "calcul", chapitre: "Contrats de consommation",
    enonce: "Un emprunteur est défaillant. Le prêteur n'exige pas le remboursement immédiat et accepte de reporter 1 500 € d'échéances à venir.",
    champs: [
      { label: "Indemnité maximale", reponse: 60, unite: "€" }
    ],
    corrige: "En cas de report d'échéances accepté par le prêteur, l'indemnité est ramenée à 4 % des échéances reportées : 1 500 × 4 % = 60 €."
  },
  {
    id: "dr-c06", type: "calcul", chapitre: "Distribution et franchise",
    enonce: "Un contrat d'agent commercial à durée indéterminée est rompu au cours de sa deuxième année (sans faute grave ni force majeure).",
    champs: [
      { label: "Durée minimale du préavis", reponse: 2, unite: "mois" }
    ],
    corrige: "Préavis : 1 mois la première année, 2 mois pour la deuxième année commencée, 3 mois pour la troisième année commencée et les suivantes."
  },
  {
    id: "dr-c07", type: "calcul", chapitre: "Paiement",
    enonce: "Une facture entre professionnels est payée en retard. Quel est le montant de l'indemnité forfaitaire pour frais de recouvrement (L441-10 C. com.) ?",
    champs: [
      { label: "Indemnité forfaitaire", reponse: 40, unite: "€" }
    ],
    corrige: "Indemnité forfaitaire de 40 €, due dès le lendemain de la date d'exigibilité, sans rappel nécessaire."
  },

  /* ============================ QUESTIONS DE COURS ============================ */
  {
    id: "dr-r01", type: "cours", chapitre: "Obligations et principes",
    question: "Définis l'obligation et présente ses caractéristiques.",
    corrige: "L'obligation est un lien de droit par lequel une personne, le créancier, peut contraindre l'autre, le débiteur, à exécuter une prestation (donner, faire ou ne pas faire). C'est une créance à l'actif du créancier et une dette au passif du débiteur. Caractéristiques : une dette (prestation ou abstention), une contrainte (saisir le juge, garantie sur les biens du débiteur), un caractère personnel et patrimonial (évaluable en argent).",
    motsCles: [["lien de droit"], ["créancier"], ["débiteur"], ["contrainte", "contraindre"], ["patrimonial", "argent"]]
  },
  {
    id: "dr-r02", type: "cours", chapitre: "Obligations et principes",
    question: "Explique le principe de la force obligatoire du contrat et ses deux conséquences.",
    corrige: "Article 1103 : les contrats légalement formés tiennent lieu de loi à ceux qui les ont faits. Une fois formé, le contrat doit être exécuté et s'impose au juge. Conséquences : l'intangibilité (il ne peut être modifié unilatéralement, seulement d'un commun accord) et l'irrévocabilité (une partie ne peut seule le révoquer, sauf clause de dédit, autorisation de la loi ou comportement grave).",
    motsCles: [["1103"], ["tiennent lieu de loi", "loi"], ["intangibilit"], ["irrévocabilit"], ["commun accord"]]
  },
  {
    id: "dr-r03", type: "cours", chapitre: "Formation du contrat",
    question: "Quelles sont les conditions de l'offre (pollicitation) ?",
    corrige: "L'offre doit être ferme et précise (dans la vente, détailler la chose et le prix) et manifester la volonté non équivoque de son auteur d'être engagé en cas d'acceptation ; à défaut, c'est une invitation à entrer en négociation (article 1114). Elle peut être écrite ou orale, expresse ou tacite. Elle devient caduque à l'expiration de son délai (ou d'un délai raisonnable), au décès ou en cas d'incapacité de son auteur ; elle peut être retirée tant qu'elle n'est pas parvenue à son destinataire.",
    motsCles: [["ferme"], ["précise"], ["non équivoque"], ["délai"], ["caduque", "caducité"]]
  },
  {
    id: "dr-r04", type: "cours", chapitre: "Vices du consentement",
    question: "Quels sont les éléments constitutifs du dol ?",
    corrige: "Le dol suppose : des tromperies (manœuvres, mensonges ou silence = réticence dolosive) dans le but de tromper l'autre partie ; provoquant une erreur ; émanant du cocontractant (le dol d'un tiers n'est en principe pas admis, sauf représentant, préposé, porte-fort ou tiers de connivence) ; déterminant du consentement (dol principal ⇒ annulation ; dol incident ⇒ seulement dommages-intérêts). Il peut donner lieu en plus à des dommages-intérêts.",
    motsCles: [["tromper", "tromperie", "manœuvre"], ["erreur"], ["cocontractant"], ["déterminant"], ["réticence"]]
  },
  {
    id: "dr-r05", type: "cours", chapitre: "Rétractation, arrhes et acomptes",
    question: "Différencie les arrhes et l'acompte.",
    corrige: "Les arrhes sont une sorte de réservation : chaque partie peut se désister. Si l'acheteur se désiste, il perd les arrhes ; si le vendeur se désiste, il restitue le double. L'acompte rend le contrat définitif : pas de désengagement unilatéral, l'acheteur a commencé à exécuter son obligation de payer, le contrat est susceptible d'exécution forcée. Entre professionnel et consommateur, sans précision, les sommes sont des arrhes ; entre professionnels, ce sont des acomptes.",
    motsCles: [["désist", "dédit"], ["double"], ["définitif"], ["exécution forcée"], ["consommateur"]]
  },
  {
    id: "dr-r06", type: "cours", chapitre: "Sanctions de la formation",
    question: "Compare la nullité relative et la nullité absolue.",
    corrige: "La nullité relative protège un intérêt particulier (vices du consentement, incapacité, trouble mental, ordre public de protection) : seule la personne protégée peut la demander, et elle peut être confirmée. La nullité absolue protège l'intérêt général (ordre public de direction, bonnes mœurs) : tout intéressé peut la demander. Les deux se prescrivent par 5 ans et sont rétroactives (restitutions).",
    motsCles: [["protég"], ["intérêt général"], ["tout intéressé"], ["5 ans", "cinq ans"], ["confirm"]]
  },
  {
    id: "dr-r07", type: "cours", chapitre: "Effets du contrat",
    question: "Présente la théorie de l'imprévision (article 1195).",
    corrige: "Si un changement de circonstances imprévisible lors de la conclusion rend l'exécution excessivement onéreuse pour une partie qui n'avait pas accepté d'en assumer le risque, celle-ci peut demander une renégociation ; elle continue d'exécuter ses obligations pendant la renégociation. En cas de refus ou d'échec, les parties peuvent convenir de la résolution ou demander au juge d'adapter le contrat ; à défaut d'accord dans un délai raisonnable, le juge peut réviser le contrat ou y mettre fin. Historiquement refusée (Canal de Craponne, 1876), elle a été légalisée en 2016.",
    motsCles: [["imprévisible"], ["excessivement onéreuse", "onéreuse"], ["renégoci"], ["juge"], ["continue"]]
  },
  {
    id: "dr-r08", type: "cours", chapitre: "Effets du contrat",
    question: "Explique le principe de l'effet relatif du contrat et son tempérament par l'opposabilité.",
    corrige: "Article 1199 : les conventions n'ont d'effet qu'entre les parties ; elles ne peuvent pas faire naître d'obligation à la charge des tiers. Mais le contrat est opposable aux tiers : ils ne peuvent ignorer la situation juridique qui en résulte et ne doivent pas faire obstacle à son exécution sous peine d'engager leur responsabilité ; ils peuvent aussi invoquer à leur profit la situation créée par le contrat.",
    motsCles: [["1199"], ["parties"], ["tiers"], ["opposab"]]
  },
  {
    id: "dr-r09", type: "cours", chapitre: "Inexécution",
    question: "Distingue l'obligation de moyens et l'obligation de résultat, avec leurs conséquences sur la preuve.",
    corrige: "L'obligation de moyens impose de faire son possible sans garantir un résultat précis (ex. professions de conseil ou de diagnostic) : le créancier doit prouver que tous les moyens n'ont pas été mis en œuvre. L'obligation de résultat impose d'atteindre une conséquence précise (ex. le plombier doit réparer la fuite) : la faute est présumée, il suffit de montrer que le résultat n'est pas atteint.",
    motsCles: [["possible", "moyens"], ["résultat"], ["prouver", "preuve"], ["présumée"]]
  },
  {
    id: "dr-r10", type: "cours", chapitre: "Inexécution",
    question: "Quelles sont les conditions de l'exception d'inexécution et les modalités de la résolution ?",
    corrige: "Exception d'inexécution (article 1219) : une partie peut ne pas exécuter si l'autre n'exécute pas, à condition que les obligations soient interdépendantes et qu'il existe une proportion entre les deux inexécutions (bonne foi). Résolution (articles 1224 et s.) : judiciaire (le juge peut préférer accorder des délais ou des dommages-intérêts), conventionnelle par clause résolutoire, ou unilatérale aux risques et périls du créancier après mise en demeure restée infructueuse puis notification. Elle est rétroactive ; pour un contrat à exécution successive, on parle de résiliation.",
    motsCles: [["interdépendan"], ["proportion"], ["clause résolutoire"], ["mise en demeure"], ["risques et périls"]]
  },
  {
    id: "dr-r11", type: "cours", chapitre: "Contrat de vente",
    question: "Présente la garantie des vices cachés (article 1641).",
    corrige: "Le vendeur garantit les défauts cachés qui rendent la chose impropre à l'usage auquel on la destine, ou qui diminuent tellement cet usage que l'acheteur ne l'aurait pas acquise ou en aurait donné un moindre prix. Il n'est pas tenu des vices apparents. Le vice doit exister au moment de la vente. L'action est à intenter dans les deux ans : rédhibitoire ou estimatoire. Le vendeur qui connaissait les vices doit en plus des dommages-intérêts ; le professionnel est présumé irréfragablement les connaître face à un consommateur.",
    motsCles: [["caché"], ["impropre", "usage"], ["apparent"], ["deux ans", "2 ans"], ["rédhibitoire", "estimatoire"]]
  },
  {
    id: "dr-r12", type: "cours", chapitre: "Contrat de vente",
    question: "Quels sont les effets du contrat de vente en matière de propriété et de risques ? Quel aménagement est conseillé ?",
    corrige: "La formation du contrat (accord sur la chose et le prix) réalise le transfert de propriété et le transfert des risques à l'acheteur, quelles que soient les modalités de paiement. Exception : la clause de réserve de propriété retarde le transfert de propriété au paiement complet ; les risques restent alors aussi chez le vendeur. Il est donc souhaitable de dissocier : associer la propriété au paiement complet et les risques à la livraison.",
    motsCles: [["transfert de propriété", "propriété"], ["risques"], ["réserve de propriété"], ["livraison"], ["paiement"]]
  },
  {
    id: "dr-r13", type: "cours", chapitre: "Distribution et franchise",
    question: "Quelles sont les principales obligations du franchiseur et du franchisé ?",
    corrige: "Franchiseur : fournir les moyens de la réussite (signes distinctifs via licence de marque ou prêt d'enseigne, transmission du savoir-faire par manuel et formation, produits à prix non abusif, éventuellement exclusivité territoriale), contrôler et assister le franchisé (obligation de moyens). Franchisé : payer le prix (droit d'entrée et/ou redevances), appliquer les normes de la franchise (uniformité du réseau), protéger le savoir-faire et la propriété intellectuelle ; il reste libre de fixer ses prix.",
    motsCles: [["savoir-faire"], ["marque", "enseigne", "signes distinctifs"], ["assist"], ["redevance", "droit d'entrée"], ["normes"]]
  }
];
