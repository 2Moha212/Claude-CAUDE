/*
 * Notation des quatre formats d'exercice.
 * Chaque fonction renvoie un score entre 0 et 1 (fraction des points de la question).
 */
(function () {
  "use strict";

  const TYPES = {
    qcm: "QCM",
    calcul: "Cas pratique",
    ecriture: "Écritures comptables",
    cours: "Question de cours"
  };

  /* Lit un montant saisi à la française : "12 500,50", "12500.5", "1 200 €". */
  function lireMontant(texte) {
    if (texte === null || texte === undefined) return null;
    let s = String(texte).trim();
    if (s === "") return null;
    s = s.replace(/[\s  €%]/g, "");
    // Une virgule et un point : on considère le dernier comme séparateur décimal.
    if (s.includes(",") && s.includes(".")) {
      if (s.lastIndexOf(",") > s.lastIndexOf(".")) s = s.replace(/\./g, "").replace(",", ".");
      else s = s.replace(/,/g, "");
    } else {
      s = s.replace(",", ".");
    }
    if (!/^[-+]?\d*\.?\d+$/.test(s)) return null;
    return Number(s);
  }

  /* Formate un montant avec des espaces simples (lisibles aussi dans le PDF). */
  function formatMontant(n) {
    if (n === null || n === undefined || n === "" || isNaN(n)) return "";
    const neg = n < 0;
    const fixe = Math.abs(Math.round(n * 100) / 100);
    const [ent, dec] = fixe.toFixed(2).split(".");
    const entier = ent.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    const decimales = dec === "00" ? "" : "," + dec;
    return (neg ? "-" : "") + entier + decimales;
  }

  function normaliser(texte) {
    return String(texte || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[’']/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normaliserCompte(c) {
    return String(c || "").replace(/[\s.\-]/g, "").trim();
  }

  /* Un compte attendu peut accepter des variantes : "607|6071". */
  function comptesAcceptes(compte) {
    return String(compte).split("|").map(normaliserCompte).filter(Boolean);
  }

  function egalMontant(a, b, tolerance) {
    if (a === null || b === null || a === undefined || b === undefined) return false;
    return Math.abs(a - b) <= (tolerance === undefined ? 0.01 : tolerance) + 1e-9;
  }

  /* ---------- QCM ---------- */
  function noterQcm(ex, rep) {
    const choisis = (rep && rep.choix) || [];
    const attendus = ex.bonnes || [];
    if (choisis.length !== attendus.length) return 0;
    return attendus.every((i) => choisis.includes(i)) ? 1 : 0;
  }

  /* ---------- Cas pratique avec calcul ---------- */
  function detailCalcul(ex, rep) {
    const valeurs = (rep && rep.valeurs) || [];
    return ex.champs.map((ch, i) => {
      const saisi = lireMontant(valeurs[i]);
      return {
        label: ch.label,
        unite: ch.unite || "",
        attendu: ch.reponse,
        saisi: saisi,
        brut: valeurs[i] || "",
        juste: egalMontant(saisi, ch.reponse, ch.tolerance)
      };
    });
  }
  function noterCalcul(ex, rep) {
    const d = detailCalcul(ex, rep);
    if (!d.length) return 0;
    return d.filter((x) => x.juste).length / d.length;
  }

  /* ---------- Passation d'écritures ---------- */
  /* On compare les montants par compte et par sens (débit / crédit). */
  function regrouper(lignes, estAttendu) {
    const map = [];
    lignes.forEach((l) => {
      const debit = estAttendu ? Number(l.debit || 0) : lireMontant(l.debit) || 0;
      const credit = estAttendu ? Number(l.credit || 0) : lireMontant(l.credit) || 0;
      const comptes = estAttendu ? comptesAcceptes(l.compte) : [normaliserCompte(l.compte)];
      [["D", debit], ["C", credit]].forEach(([sens, montant]) => {
        if (!montant) return;
        const cle = comptes[0] + "|" + sens;
        let e = map.find((x) => x.cle === cle);
        if (!e) {
          e = { cle, comptes, compte: estAttendu ? l.compte.split("|")[0] : l.compte, libelle: l.libelle || "", sens, montant: 0 };
          map.push(e);
        }
        e.montant += montant;
      });
    });
    return map;
  }

  function detailEcriture(ex, rep) {
    const saisies = ((rep && rep.lignes) || []).filter(
      (l) => normaliserCompte(l.compte) || lireMontant(l.debit) || lireMontant(l.credit)
    );
    const attendus = regrouper(ex.lignes, true);
    const donnes = regrouper(saisies, false);
    const utilises = new Set();
    const lignesAttendues = attendus.map((a) => {
      const idx = donnes.findIndex(
        (d, i) => !utilises.has(i) && d.sens === a.sens && a.comptes.includes(d.comptes[0]) && egalMontant(d.montant, a.montant)
      );
      if (idx >= 0) utilises.add(idx);
      return Object.assign({}, a, { trouve: idx >= 0 });
    });
    const enTrop = donnes.filter((_, i) => !utilises.has(i));
    const justes = lignesAttendues.filter((l) => l.trouve).length;
    const total = Math.max(attendus.length, justes + enTrop.length);
    const totalDebit = saisies.reduce((s, l) => s + (lireMontant(l.debit) || 0), 0);
    const totalCredit = saisies.reduce((s, l) => s + (lireMontant(l.credit) || 0), 0);
    return {
      lignesAttendues,
      enTrop,
      saisies,
      score: total ? justes / total : 0,
      totalDebit,
      totalCredit,
      equilibree: egalMontant(totalDebit, totalCredit)
    };
  }
  function noterEcriture(ex, rep) {
    return detailEcriture(ex, rep).score;
  }

  /* ---------- Question de cours ---------- */
  /* Estimation par mots-clés, que l'étudiant peut ajuster ensuite. */
  function detailCours(ex, rep) {
    const texte = normaliser(rep && rep.texte);
    const motsCles = (ex.motsCles || []).map((m) => (Array.isArray(m) ? m : [m]));
    const resultat = motsCles.map((variantes) => ({
      mot: variantes[0],
      trouve: texte !== "" && variantes.some((v) => texte.includes(normaliser(v)))
    }));
    let estimation = 0;
    if (resultat.length) {
      const ratio = resultat.filter((r) => r.trouve).length / resultat.length;
      estimation = Math.round(ratio * 4) / 4; // par quarts de point
    }
    return { motsCles: resultat, estimation };
  }

  /* ---------- Point d'entrée ---------- */
  function noter(ex, rep) {
    switch (ex.type) {
      case "qcm": return noterQcm(ex, rep);
      case "calcul": return noterCalcul(ex, rep);
      case "ecriture": return noterEcriture(ex, rep);
      case "cours": {
        if (rep && typeof rep.autoEval === "number") return rep.autoEval;
        return detailCours(ex, rep).estimation;
      }
      default: return 0;
    }
  }

  function estRepondu(ex, rep) {
    if (!rep) return false;
    switch (ex.type) {
      case "qcm": return (rep.choix || []).length > 0;
      case "calcul": return (rep.valeurs || []).some((v) => String(v || "").trim() !== "");
      case "ecriture": return (rep.lignes || []).some((l) => normaliserCompte(l.compte) || lireMontant(l.debit) || lireMontant(l.credit));
      case "cours": return String(rep.texte || "").trim() !== "";
      default: return false;
    }
  }

  function points(ex) {
    return typeof ex.points === "number" ? ex.points : 1;
  }

  /* Note sur 20 et détail par question. */
  function bilan(questions, reponses) {
    let obtenu = 0;
    let max = 0;
    const lignes = questions.map((ex, i) => {
      const rep = reponses[i];
      const score = noter(ex, rep);
      const pts = points(ex);
      obtenu += score * pts;
      max += pts;
      return { ex, rep, score, pts, obtenu: score * pts, repondu: estRepondu(ex, rep) };
    });
    const parType = {};
    lignes.forEach((l) => {
      const t = l.ex.type;
      parType[t] = parType[t] || { obtenu: 0, max: 0, nb: 0 };
      parType[t].obtenu += l.obtenu;
      parType[t].max += l.pts;
      parType[t].nb += 1;
    });
    const note20 = max ? (obtenu / max) * 20 : 0;
    return { lignes, obtenu, max, note20, parType };
  }

  function statut(score) {
    if (score >= 0.999) return { code: "ok", texte: "Correct" };
    if (score > 0) return { code: "partiel", texte: "Partiel" };
    return { code: "ko", texte: "Incorrect" };
  }

  window.Notation = {
    TYPES, lireMontant, formatMontant, normaliser, noter, estRepondu, points, bilan, statut,
    detailCalcul, detailEcriture, detailCours
  };
})();
