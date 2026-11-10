/*
 * Application d'entraînement — écrans, déroulé de l'examen, résultats.
 * Aucune donnée n'est enregistrée : tout vit en mémoire le temps de la session.
 */
(function () {
  "use strict";

  const N = window.Notation;
  const app = document.getElementById("app");

  const etat = {
    ecran: "accueil",
    matiere: null,
    formats: [],
    chapitres: [],
    nombre: 10,
    questions: [],
    reponses: [],
    index: 0,
    debut: null,
    fin: null
  };

  /* ---------- Outils ---------- */
  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function texte(s) {
    return esc(s).replace(/\n/g, "<br>");
  }
  function melanger(t) {
    const a = t.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function toutesMatieres() {
    const liste = window.MATIERES.slice();
    if (window.DEMO && (window.EXERCICES.demo || []).length) liste.push(window.DEMO);
    return liste;
  }
  function matiere(id) {
    return toutesMatieres().find((m) => m.id === id);
  }
  function exercices(id) {
    return window.EXERCICES[id] || [];
  }
  function compter(liste, type) {
    return liste.filter((e) => e.type === type).length;
  }
  function examenEnCours() {
    return etat.ecran === "examen";
  }
  function afficher(html) {
    app.innerHTML = html;
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }

  /* Tableau de données éventuel dans un énoncé. */
  function tableauDonnees(t) {
    if (!t) return "";
    const tete = (t.entetes || []).map((h) => `<th>${esc(h)}</th>`).join("");
    const corps = (t.lignes || [])
      .map((l) => "<tr>" + l.map((c) => (typeof c === "number" ? `<td class="num">${N.formatMontant(c)}</td>` : `<td>${esc(c)}</td>`)).join("") + "</tr>")
      .join("");
    return `<div class="table-scroll"><table class="data">${tete ? `<thead><tr>${tete}</tr></thead>` : ""}<tbody>${corps}</tbody></table></div>`;
  }
  function enonce(ex) {
    const t = ex.question || ex.enonce;
    return `<p class="enonce">${texte(t)}</p>${tableauDonnees(ex.tableau)}`;
  }

  /* Fenêtre de confirmation intégrée (confirm() est bloqué dans certains affichages). */
  function confirmer(message, libelleOk) {
    return new Promise((resolve) => {
      const fond = document.createElement("div");
      fond.className = "modale-fond";
      fond.innerHTML = `
        <div class="modale" role="alertdialog" aria-modal="true" aria-labelledby="modale-texte">
          <p id="modale-texte">${esc(message)}</p>
          <div class="modale-actions">
            <button type="button" class="btn" data-choix="non">Annuler</button>
            <button type="button" class="btn primaire" data-choix="oui">${esc(libelleOk || "Confirmer")}</button>
          </div>
        </div>`;
      const fermer = (ok) => {
        fond.remove();
        document.removeEventListener("keydown", clavier);
        resolve(ok);
      };
      const clavier = (e) => { if (e.key === "Escape") fermer(false); };
      fond.addEventListener("click", (e) => {
        e.stopPropagation();
        const b = e.target.closest("[data-choix]");
        if (b) fermer(b.dataset.choix === "oui");
        else if (e.target === fond) fermer(false);
      });
      document.addEventListener("keydown", clavier);
      document.body.appendChild(fond);
      fond.querySelector('[data-choix="oui"]').focus();
    });
  }

  /* Petit message temporaire en bas de l'écran. */
  function notifier(texte) {
    const t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    t.textContent = texte;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }
  window.UI = { confirmer, notifier };

  /* ---------- Écran d'accueil ---------- */
  function ecranAccueil() {
    etat.ecran = "accueil";
    const cartes = toutesMatieres()
      .map((m) => {
        const ex = exercices(m.id);
        const nb = ex.length;
        return `
        <button class="carte-matiere${m.demo ? " demo" : ""}" type="button" data-action="matiere" data-id="${esc(m.id)}">
          <span class="cm-titre">${esc(m.nom)}</span>
          <span class="cm-desc">${esc(m.description)}</span>
          <span class="cm-meta">${nb ? nb + " exercice" + (nb > 1 ? "s" : "") : "Cours à importer"}</span>
        </button>`;
      })
      .join("");
    afficher(`
      <section class="intro">
        <h1>Choisis une matière</h1>
        <p>Les exercices sont construits uniquement à partir de tes cours. Chaque série se passe en mode examen : la correction s'affiche à la fin.</p>
      </section>
      <div class="grille-matieres">${cartes}</div>
    `);
  }

  /* ---------- Configuration de la série ---------- */
  function ecranConfig(id) {
    etat.ecran = "config";
    etat.matiere = id;
    const m = matiere(id);
    const ex = exercices(id);

    if (!ex.length) {
      afficher(`
        <nav class="fil"><button type="button" class="lien" data-action="home">← Matières</button></nav>
        <section class="panneau vide">
          <h1>${esc(m.nom)}</h1>
          <p>Aucun exercice pour l'instant. Les exercices de cette matière seront ajoutés à partir de tes cours (PDF ou photos).</p>
          <button type="button" class="btn" data-action="home">Retour aux matières</button>
        </section>`);
      return;
    }

    const formatsDispo = Object.keys(N.TYPES).filter((t) => compter(ex, t) > 0);
    if (!etat.formats.length || etat.formats.some((f) => !formatsDispo.includes(f))) etat.formats = formatsDispo.slice();
    const chapitresDispo = [...new Set(ex.map((e) => e.chapitre).filter(Boolean))];
    etat.chapitres = etat.chapitres.filter((c) => chapitresDispo.includes(c));

    const formats = Object.keys(N.TYPES)
      .map((t) => {
        const nb = compter(ex, t);
        return `
        <label class="option${nb ? "" : " desactive"}">
          <input type="checkbox" name="format" value="${t}" ${etat.formats.includes(t) ? "checked" : ""} ${nb ? "" : "disabled"}>
          <span class="option-corps"><strong>${N.TYPES[t]}</strong><small>${nb} disponible${nb > 1 ? "s" : ""}</small></span>
        </label>`;
      })
      .join("");

    const chapitres = chapitresDispo.length > 1
      ? `<fieldset class="bloc">
          <legend>Chapitres <small>(tous si aucun coché)</small></legend>
          <div class="puces">${chapitresDispo
            .map((c) => `<label class="puce"><input type="checkbox" name="chapitre" value="${esc(c)}" ${etat.chapitres.includes(c) ? "checked" : ""}><span>${esc(c)}</span></label>`)
            .join("")}</div>
        </fieldset>`
      : "";

    afficher(`
      <nav class="fil"><button type="button" class="lien" data-action="home">← Matières</button></nav>
      <section class="panneau">
        <h1>${esc(m.nom)}</h1>
        ${m.demo ? `<p class="avertissement">Série de test : ces exercices ne proviennent pas de tes cours.</p>` : ""}
        <form id="form-config">
          <fieldset class="bloc">
            <legend>Format</legend>
            <div class="options">${formats}</div>
            <button type="button" class="lien petit" data-action="tous-formats">Tout cocher (mélange de formats)</button>
          </fieldset>
          ${chapitres}
          <fieldset class="bloc">
            <legend>Nombre de questions</legend>
            <div class="puces" id="choix-nombre"></div>
          </fieldset>
          <p class="resume" id="resume-config"></p>
          <button type="submit" class="btn primaire large">Commencer l'examen</button>
        </form>
      </section>`);
    majConfig();
  }

  function selectionConfig() {
    const ex = exercices(etat.matiere);
    return ex.filter(
      (e) => etat.formats.includes(e.type) && (!etat.chapitres.length || etat.chapitres.includes(e.chapitre))
    );
  }

  function majConfig() {
    const form = document.getElementById("form-config");
    if (!form) return;
    etat.formats = [...form.querySelectorAll('input[name="format"]:checked')].map((i) => i.value);
    etat.chapitres = [...form.querySelectorAll('input[name="chapitre"]:checked')].map((i) => i.value);
    const dispo = selectionConfig().length;
    const paliers = [5, 10, 20, 40].filter((n) => n < dispo);
    paliers.push(dispo);
    if (!paliers.includes(etat.nombre)) etat.nombre = paliers.find((n) => n >= 10) || paliers[paliers.length - 1];
    if (etat.nombre > dispo) etat.nombre = dispo;
    document.getElementById("choix-nombre").innerHTML = dispo
      ? paliers
          .map((n) => `<label class="puce"><input type="radio" name="nombre" value="${n}" ${n === etat.nombre ? "checked" : ""}><span>${n === dispo ? "Toutes (" + n + ")" : n}</span></label>`)
          .join("")
      : `<span class="muted">Aucune question ne correspond à ta sélection.</span>`;
    document.getElementById("resume-config").textContent = dispo
      ? `${etat.nombre} question${etat.nombre > 1 ? "s" : ""} tirée${etat.nombre > 1 ? "s" : ""} au hasard parmi ${dispo}.`
      : "";
    form.querySelector('button[type="submit"]').disabled = !dispo;
  }

  /* ---------- Examen ---------- */
  function demarrer() {
    const pool = melanger(selectionConfig()).slice(0, etat.nombre);
    etat.questions = pool.map((ex) => {
      if (ex.type === "qcm") {
        // Mélange des propositions, en gardant la correspondance avec l'original.
        return Object.assign({}, ex, { ordre: melanger(ex.choix.map((_, i) => i)) });
      }
      return ex;
    });
    etat.reponses = etat.questions.map((ex) => {
      if (ex.type === "qcm") return { choix: [] };
      if (ex.type === "calcul") return { valeurs: ex.champs.map(() => "") };
      if (ex.type === "ecriture") return { lignes: [ligneVide(), ligneVide()] };
      return { texte: "" };
    });
    etat.index = 0;
    etat.debut = new Date();
    etat.fin = null;
    etat.ecran = "examen";
    ecranQuestion();
  }

  function ligneVide() {
    return { compte: "", debit: "", credit: "" };
  }

  function ecranQuestion() {
    const i = etat.index;
    const ex = etat.questions[i];
    const total = etat.questions.length;
    const m = matiere(etat.matiere);
    const pct = Math.round(((i + 1) / total) * 100);
    const carte = etat.questions
      .map((q, k) => {
        const rep = N.estRepondu(q, etat.reponses[k]);
        return `<button type="button" class="pastille${k === i ? " active" : ""}${rep ? " repondu" : ""}" data-action="aller" data-i="${k}" aria-label="Question ${k + 1}${rep ? ", répondue" : ""}">${k + 1}</button>`;
      })
      .join("");

    afficher(`
      <div class="examen-tete">
        <div class="et-ligne">
          <span class="et-matiere">${esc(m.nom)}</span>
          <button type="button" class="btn discret" data-action="terminer">Terminer</button>
        </div>
        <div class="et-ligne">
          <span class="et-compteur">Question ${i + 1} / ${total}</span>
          <span class="tag">${N.TYPES[ex.type]}${N.points(ex) !== 1 ? " · " + N.formatMontant(N.points(ex)) + " pts" : ""}</span>
        </div>
        <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
      </div>

      <section class="panneau question" id="question">
        ${ex.chapitre ? `<p class="chapitre">${esc(ex.chapitre)}</p>` : ""}
        ${enonce(ex)}
        <div class="saisie">${saisie(ex, etat.reponses[i])}</div>
      </section>

      <div class="nav-examen">
        <button type="button" class="btn" data-action="precedent" ${i === 0 ? "disabled" : ""}>← Précédente</button>
        ${i < total - 1
          ? `<button type="button" class="btn primaire" data-action="suivant">Suivante →</button>`
          : `<button type="button" class="btn primaire" data-action="terminer">Terminer l'examen</button>`}
      </div>

      <details class="carte-questions">
        <summary>Aller à une question</summary>
        <div class="pastilles">${carte}</div>
      </details>
    `);
  }

  function saisie(ex, rep) {
    switch (ex.type) {
      case "qcm": {
        const multiple = ex.bonnes.length > 1;
        return `
          ${multiple ? `<p class="consigne">Plusieurs réponses possibles.</p>` : ""}
          <div class="options">${ex.ordre
            .map((orig) => `
              <label class="option">
                <input type="${multiple ? "checkbox" : "radio"}" name="qcm" value="${orig}" ${rep.choix.includes(orig) ? "checked" : ""}>
                <span class="option-corps">${texte(ex.choix[orig])}</span>
              </label>`)
            .join("")}</div>`;
      }
      case "calcul":
        return ex.champs
          .map((ch, k) => `
            <label class="champ">
              <span>${esc(ch.label)}</span>
              <span class="champ-montant">
                <input type="text" inputmode="decimal" autocomplete="off" data-champ="${k}" value="${esc(rep.valeurs[k])}" placeholder="0">
                ${ch.unite ? `<span class="unite">${esc(ch.unite)}</span>` : ""}
              </span>
            </label>`)
          .join("") + `<p class="consigne">Saisis le montant sans formule (ex. 12 500,50).</p>`;
      case "ecriture":
        return grilleEcriture(rep);
      case "cours":
        return `
          <label class="champ">
            <span>Ta réponse</span>
            <textarea rows="7" data-cours placeholder="Rédige une réponse courte…">${esc(rep.texte)}</textarea>
          </label>
          <p class="consigne">Ta réponse sera comparée au corrigé type à la fin de l'examen.</p>`;
      default:
        return "";
    }
  }

  function grilleEcriture(rep) {
    const lignes = rep.lignes
      .map((l, k) => `
        <tr>
          <td><input type="text" inputmode="numeric" autocomplete="off" aria-label="Compte ligne ${k + 1}" data-ligne="${k}" data-col="compte" value="${esc(l.compte)}" placeholder="N° compte"></td>
          <td><input type="text" inputmode="decimal" autocomplete="off" aria-label="Débit ligne ${k + 1}" data-ligne="${k}" data-col="debit" value="${esc(l.debit)}" placeholder="—"></td>
          <td><input type="text" inputmode="decimal" autocomplete="off" aria-label="Crédit ligne ${k + 1}" data-ligne="${k}" data-col="credit" value="${esc(l.credit)}" placeholder="—"></td>
          <td><button type="button" class="suppr" data-action="suppr-ligne" data-i="${k}" aria-label="Supprimer la ligne ${k + 1}" ${rep.lignes.length <= 1 ? "disabled" : ""}>×</button></td>
        </tr>`)
      .join("");
    return `
      <div class="table-scroll">
        <table class="journal">
          <colgroup><col style="width:32%"><col><col><col style="width:42px"></colgroup><thead><tr><th>Compte</th><th>Débit</th><th>Crédit</th><th></th></tr></thead>
          <tbody>${lignes}</tbody>
          <tfoot><tr><td>Totaux</td><td id="tot-d"></td><td id="tot-c"></td><td></td></tr></tfoot>
        </table>
      </div>
      <button type="button" class="btn discret" data-action="ajout-ligne">+ Ajouter une ligne</button>
      <p class="consigne">Une ligne par compte. Indique le numéro de compte du PCG et le montant au débit ou au crédit.</p>`;
  }

  function majTotaux() {
    const rep = etat.reponses[etat.index];
    if (!rep || !rep.lignes) return;
    const d = rep.lignes.reduce((s, l) => s + (N.lireMontant(l.debit) || 0), 0);
    const c = rep.lignes.reduce((s, l) => s + (N.lireMontant(l.credit) || 0), 0);
    const td = document.getElementById("tot-d");
    const tc = document.getElementById("tot-c");
    if (td) td.textContent = N.formatMontant(d);
    if (tc) tc.textContent = N.formatMontant(c);
  }

  function terminer() {
    const nonRepondues = etat.questions.filter((ex, k) => !N.estRepondu(ex, etat.reponses[k])).length;
    const msg = nonRepondues
      ? `Il reste ${nonRepondues} question${nonRepondues > 1 ? "s" : ""} sans réponse. Terminer quand même ?`
      : "Terminer l'examen et voir la correction ?";
    confirmer(msg, "Terminer").then((ok) => {
      if (!ok) return;
      etat.fin = new Date();
      ecranResultats();
    });
  }

  /* ---------- Résultats ---------- */
  function mention(n) {
    if (n >= 16) return "Très bien";
    if (n >= 14) return "Bien";
    if (n >= 12) return "Assez bien";
    if (n >= 10) return "Passable";
    return "Insuffisant";
  }

  function ecranResultats() {
    etat.ecran = "resultats";
    const b = N.bilan(etat.questions, etat.reponses);
    const m = matiere(etat.matiere);
    const parType = Object.keys(b.parType)
      .map((t) => {
        const p = b.parType[t];
        return `<tr><td>${N.TYPES[t]}</td><td class="num">${p.nb}</td><td class="num">${N.formatMontant(p.obtenu)} / ${N.formatMontant(p.max)}</td></tr>`;
      })
      .join("");

    afficher(`
      <section class="panneau synthese">
        <p class="chapitre">${esc(m.nom)} · ${etat.questions.length} question${etat.questions.length > 1 ? "s" : ""}</p>
        <div class="note-globale">
          <span class="note" id="note20">${N.formatMontant(b.note20)}</span><span class="sur">/ 20</span>
        </div>
        <p class="mention" id="mention">${mention(b.note20)} — <span id="points">${N.formatMontant(b.obtenu)} / ${N.formatMontant(b.max)} points</span></p>
        <div class="table-scroll"><table class="data compacte"><thead><tr><th>Format</th><th class="num">Questions</th><th class="num">Points</th></tr></thead><tbody id="par-type">${parType}</tbody></table></div>
        <div class="actions-export">
          <button type="button" class="btn primaire" data-action="export-pdf">Exporter en PDF</button>
          <button type="button" class="btn primaire" data-action="export-xlsx">Exporter en Excel</button>
        </div>
        <p class="consigne">Rien n'est sauvegardé : exporte avant de quitter si tu veux garder une trace.</p>
      </section>

      <h2 class="titre-section">Corrigé détaillé</h2>
      <div id="corriges">${b.lignes.map((l, k) => corrige(l, k)).join("")}</div>

      <div class="nav-examen">
        <button type="button" class="btn" data-action="home">Accueil</button>
        <button type="button" class="btn primaire" data-action="recommencer">Nouvelle série</button>
      </div>
    `);
  }

  function enteteCorrige(l, k) {
    const s = N.statut(l.score);
    return `
      <div class="corr-tete">
        <span class="corr-num">Q${k + 1} · ${N.TYPES[l.ex.type]}</span>
        <span class="statut ${s.code}" data-statut="${k}">${l.repondu ? s.texte : "Sans réponse"} · ${N.formatMontant(l.obtenu)} / ${N.formatMontant(l.pts)}</span>
      </div>`;
  }

  function corrige(l, k) {
    const ex = l.ex;
    const rep = l.rep;
    let corps = "";
    if (ex.type === "qcm") {
      corps = `<ul class="qcm-corr">${ex.ordre
        .map((orig) => {
          const bonne = ex.bonnes.includes(orig);
          const choisi = rep.choix.includes(orig);
          const cls = bonne ? "bonne" : choisi ? "fausse" : "";
          return `<li class="${cls}"><span class="marque">${bonne ? "✓" : choisi ? "✗" : ""}</span>${texte(ex.choix[orig])}${choisi ? ` <em>(ta réponse)</em>` : ""}</li>`;
        })
        .join("")}</ul>`;
    } else if (ex.type === "calcul") {
      const d = N.detailCalcul(ex, rep);
      corps = `<div class="table-scroll"><table class="data compacte"><thead><tr><th>Élément</th><th class="num">Ta réponse</th><th class="num">Attendu</th></tr></thead><tbody>${d
        .map((x) => `<tr class="${x.juste ? "ligne-ok" : "ligne-ko"}"><td>${esc(x.label)}</td><td class="num">${x.brut ? esc(x.saisi === null ? x.brut : N.formatMontant(x.saisi)) + " " + esc(x.unite) : "—"}</td><td class="num">${N.formatMontant(x.attendu)} ${esc(x.unite)}</td></tr>`)
        .join("")}</tbody></table></div>`;
    } else if (ex.type === "ecriture") {
      const d = N.detailEcriture(ex, rep);
      const saisies = d.saisies.length
        ? d.saisies.map((s) => `<tr><td>${esc(s.compte)}</td><td class="num">${esc(N.formatMontant(N.lireMontant(s.debit)))}</td><td class="num">${esc(N.formatMontant(N.lireMontant(s.credit)))}</td></tr>`).join("")
        : `<tr><td colspan="3" class="muted">Aucune ligne saisie</td></tr>`;
      const attendues = d.lignesAttendues
        .map((a) => `<tr class="${a.trouve ? "ligne-ok" : "ligne-ko"}"><td>${esc(a.compte)}</td><td>${esc(a.libelle)}</td><td class="num">${a.sens === "D" ? N.formatMontant(a.montant) : ""}</td><td class="num">${a.sens === "C" ? N.formatMontant(a.montant) : ""}</td></tr>`)
        .join("");
      corps = `
        <h4>Ta saisie ${d.saisies.length ? (d.equilibree ? `<small class="ok-txt">équilibrée</small>` : `<small class="ko-txt">non équilibrée</small>`) : ""}</h4>
        <div class="table-scroll"><table class="data compacte"><thead><tr><th>Compte</th><th class="num">Débit</th><th class="num">Crédit</th></tr></thead><tbody>${saisies}</tbody></table></div>
        <h4>Écriture attendue</h4>
        <div class="table-scroll"><table class="data compacte"><thead><tr><th>Compte</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th></tr></thead><tbody>${attendues}</tbody></table></div>
        ${d.enTrop.length ? `<p class="ko-txt">Lignes en trop ou erronées : ${d.enTrop.map((e) => esc(e.compte) + " (" + (e.sens === "D" ? "débit " : "crédit ") + N.formatMontant(e.montant) + ")").join(", ")}</p>` : ""}`;
    } else if (ex.type === "cours") {
      const d = N.detailCours(ex, rep);
      const valeur = typeof rep.autoEval === "number" ? rep.autoEval : d.estimation;
      corps = `
        <div class="comparaison">
          <div><h4>Ta réponse</h4><div class="bloc-texte">${rep.texte.trim() ? texte(rep.texte) : `<span class="muted">Aucune réponse</span>`}</div></div>
          <div><h4>Corrigé type</h4><div class="bloc-texte corrige-type">${texte(ex.corrige)}</div></div>
        </div>
        ${d.motsCles.length ? `<p class="mots-cles">Notions attendues : ${d.motsCles.map((x) => `<span class="mc ${x.trouve ? "trouve" : ""}">${esc(x.mot)}</span>`).join(" ")}</p>` : ""}
        <div class="auto-eval">
          <span>Auto-évaluation${d.motsCles.length ? " (estimation proposée : " + N.formatMontant(d.estimation * 100) + " %)" : ""} :</span>
          <div class="puces">${[0, 0.25, 0.5, 0.75, 1]
            .map((v) => `<label class="puce"><input type="radio" name="ae-${k}" value="${v}" data-autoeval="${k}" ${Math.abs(v - valeur) < 1e-9 ? "checked" : ""}><span>${v * 100} %</span></label>`)
            .join("")}</div>
        </div>`;
    }
    const explication = ex.type !== "cours" && (ex.explication || ex.corrige)
      ? `<div class="explication"><h4>Explication</h4><p>${texte(ex.explication || ex.corrige)}</p></div>`
      : "";
    return `<article class="panneau corr" id="corr-${k}">${enteteCorrige(l, k)}${enonce(ex)}${corps}${explication}</article>`;
  }

  function majBilan() {
    const b = N.bilan(etat.questions, etat.reponses);
    document.getElementById("note20").textContent = N.formatMontant(b.note20);
    document.getElementById("mention").innerHTML = `${mention(b.note20)} — <span id="points">${N.formatMontant(b.obtenu)} / ${N.formatMontant(b.max)} points</span>`;
    document.getElementById("par-type").innerHTML = Object.keys(b.parType)
      .map((t) => `<tr><td>${N.TYPES[t]}</td><td class="num">${b.parType[t].nb}</td><td class="num">${N.formatMontant(b.parType[t].obtenu)} / ${N.formatMontant(b.parType[t].max)}</td></tr>`)
      .join("");
    b.lignes.forEach((l, k) => {
      const el = document.querySelector(`[data-statut="${k}"]`);
      if (!el) return;
      const s = N.statut(l.score);
      el.className = "statut " + s.code;
      el.textContent = `${l.repondu ? s.texte : "Sans réponse"} · ${N.formatMontant(l.obtenu)} / ${N.formatMontant(l.pts)}`;
    });
  }

  function donneesExport() {
    return {
      matiere: matiere(etat.matiere),
      bilan: N.bilan(etat.questions, etat.reponses),
      debut: etat.debut,
      fin: etat.fin || new Date(),
      mention: mention(N.bilan(etat.questions, etat.reponses).note20)
    };
  }

  /* ---------- Événements ---------- */
  document.addEventListener("click", (e) => {
    const cible = e.target.closest("[data-action]");
    if (!cible) return;
    const action = cible.dataset.action;

    if (action === "home") {
      if (examenEnCours()) confirmer("Quitter l'examen ? Tes réponses seront perdues.", "Quitter").then((ok) => ok && ecranAccueil());
      else if (etat.ecran === "resultats") confirmer("Revenir à l'accueil ? Le corrigé sera perdu si tu ne l'as pas exporté.", "Revenir à l'accueil").then((ok) => ok && ecranAccueil());
      else ecranAccueil();
    } else if (action === "matiere") {
      etat.formats = [];
      etat.chapitres = [];
      ecranConfig(cible.dataset.id);
    } else if (action === "tous-formats") {
      document.querySelectorAll('input[name="format"]:not(:disabled)').forEach((i) => (i.checked = true));
      majConfig();
    } else if (action === "suivant") {
      etat.index = Math.min(etat.index + 1, etat.questions.length - 1);
      ecranQuestion();
    } else if (action === "precedent") {
      etat.index = Math.max(etat.index - 1, 0);
      ecranQuestion();
    } else if (action === "aller") {
      etat.index = Number(cible.dataset.i);
      ecranQuestion();
    } else if (action === "terminer") {
      terminer();
    } else if (action === "ajout-ligne") {
      etat.reponses[etat.index].lignes.push(ligneVide());
      document.querySelector(".saisie").innerHTML = grilleEcriture(etat.reponses[etat.index]);
      majTotaux();
      const champs = document.querySelectorAll('[data-col="compte"]');
      champs[champs.length - 1].focus();
    } else if (action === "suppr-ligne") {
      const lignes = etat.reponses[etat.index].lignes;
      if (lignes.length > 1) lignes.splice(Number(cible.dataset.i), 1);
      document.querySelector(".saisie").innerHTML = grilleEcriture(etat.reponses[etat.index]);
      majTotaux();
    } else if (action === "recommencer") {
      confirmer("Lancer une nouvelle série ? Le corrigé actuel sera perdu si tu ne l'as pas exporté.", "Nouvelle série").then((ok) => ok && ecranConfig(etat.matiere));
    } else if (action === "export-pdf") {
      window.Export.pdf(donneesExport());
    } else if (action === "export-xlsx") {
      window.Export.excel(donneesExport());
    }
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (etat.ecran === "examen") {
      const rep = etat.reponses[etat.index];
      if (t.dataset.champ !== undefined) rep.valeurs[Number(t.dataset.champ)] = t.value;
      else if (t.dataset.ligne !== undefined) {
        rep.lignes[Number(t.dataset.ligne)][t.dataset.col] = t.value;
        majTotaux();
      } else if (t.hasAttribute("data-cours")) rep.texte = t.value;
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (etat.ecran === "config") {
      if (t.name === "nombre") etat.nombre = Number(t.value);
      else majConfig();
    } else if (etat.ecran === "examen" && t.name === "qcm") {
      const rep = etat.reponses[etat.index];
      rep.choix = [...document.querySelectorAll('input[name="qcm"]:checked')].map((i) => Number(i.value));
      const pastille = document.querySelector(`.pastille[data-i="${etat.index}"]`);
      if (pastille) pastille.classList.toggle("repondu", rep.choix.length > 0);
    } else if (etat.ecran === "resultats" && t.dataset.autoeval !== undefined) {
      etat.reponses[Number(t.dataset.autoeval)].autoEval = Number(t.value);
      majBilan();
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id === "form-config") {
      e.preventDefault();
      majConfig();
      if (selectionConfig().length) demarrer();
    }
  });

  window.addEventListener("beforeunload", (e) => {
    if (etat.ecran === "examen" || etat.ecran === "resultats") {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  /* ---------- Installation hors ligne ---------- */
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  ecranAccueil();
})();
