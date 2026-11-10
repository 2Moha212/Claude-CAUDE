/*
 * Export du résultat et du corrigé : PDF (jsPDF) et Excel (SheetJS).
 * Les librairies sont intégrées dans /vendor : l'export fonctionne hors ligne.
 */
(function () {
  "use strict";

  const N = window.Notation;

  function dateFr(d) {
    const p = (n) => String(n).padStart(2, "0");
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}h${p(d.getMinutes())}`;
  }
  function nomFichier(data, ext) {
    const d = data.fin;
    const p = (n) => String(n).padStart(2, "0");
    const slug = N.normaliser(data.matiere.nom).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return `entrainement-${slug}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.${ext}`;
  }
  function duree(data) {
    const min = Math.max(1, Math.round((data.fin - data.debut) / 60000));
    return min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}` : `${min} min`;
  }
  /* Remplace les caractères absents des polices standard du PDF. */
  function pdfTexte(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/[  ]/g, " ")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/…/g, "...")
      .replace(/[–—]/g, "-")
      .replace(/→/g, "->")
      .replace(/⇒/g, "=>")
      .replace(/↔/g, "<->")
      .replace(/−/g, "-")
      .replace(/[✓]/g, "v")
      .replace(/[✗]/g, "x")
      .replace(/×/g, "x");
  }

  /* Texte lisible de la réponse et du corrigé, commun aux deux exports. */
  function lignesTexte(l) {
    const ex = l.ex;
    const rep = l.rep;
    const enonce = (ex.question || ex.enonce) + (ex.tableau ? "\n" + tableauTexte(ex.tableau) : "");
    let reponse = "";
    let corrige = "";
    if (ex.type === "qcm") {
      reponse = rep.choix.length ? rep.choix.map((i) => ex.choix[i]).join(" ; ") : "Sans réponse";
      corrige = ex.bonnes.map((i) => ex.choix[i]).join(" ; ");
    } else if (ex.type === "calcul") {
      const d = N.detailCalcul(ex, rep);
      reponse = d.map((x) => `${x.label} : ${x.brut ? (x.saisi === null ? x.brut : N.formatMontant(x.saisi)) + " " + x.unite : "-"}`).join("\n");
      corrige = d.map((x) => `${x.label} : ${N.formatMontant(x.attendu)} ${x.unite}`).join("\n");
    } else if (ex.type === "ecriture") {
      const d = N.detailEcriture(ex, rep);
      reponse = d.saisies.length
        ? d.saisies.map((s) => `${s.compte} | D ${N.formatMontant(N.lireMontant(s.debit)) || "-"} | C ${N.formatMontant(N.lireMontant(s.credit)) || "-"}`).join("\n")
        : "Sans réponse";
      corrige = d.lignesAttendues.map((a) => `${a.compte} ${a.libelle} | ${a.sens === "D" ? "D" : "C"} ${N.formatMontant(a.montant)}`).join("\n");
    } else if (ex.type === "cours") {
      reponse = rep.texte.trim() || "Sans réponse";
      corrige = ex.corrige;
    }
    const explication = ex.type !== "cours" ? ex.explication || ex.corrige || "" : "";
    return { enonce, reponse, corrige, explication };
  }
  function tableauTexte(t) {
    const fmt = (c) => (typeof c === "number" ? N.formatMontant(c) : c);
    return [t.entetes || []].concat(t.lignes || []).filter((l) => l.length).map((l) => l.map(fmt).join(" | ")).join("\n");
  }

  /* Téléchargement, avec la feuille de partage sur mobile si disponible. */
  async function livrer(blob, nom) {
    // Page publiée sur claude.ai : le téléchargement passe par la plateforme.
    if (window.claude && typeof window.claude.use === "function") {
      const downloads = await window.claude.use("downloads").catch(() => null);
      if (downloads) {
        try {
          await downloads.save({ filename: nom, data: blob });
          window.UI.notifier("Fichier enregistré.");
        } catch (err) {
          if (err && err.code === "declined") return;
          if (err && err.code === "rate_limited") window.UI.notifier("Un téléchargement est déjà en cours. Réessaie dans un instant.");
          else window.UI.notifier("Le téléchargement n'est pas disponible ici.");
        }
        return;
      }
    }
    const fichier = typeof File === "function" ? new File([blob], nom, { type: blob.type }) : null;
    const mobile = window.matchMedia("(pointer: coarse)").matches;
    if (mobile && fichier && navigator.canShare && navigator.canShare({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: nom });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nom;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function indisponible() {
    window.UI.notifier("L'export n'est pas encore prêt. Patiente une seconde et réessaie.");
  }

  /* ---------- PDF ---------- */
  function pdf(data) {
    if (!window.jspdf || !window.jspdf.jsPDF) return indisponible();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const b = data.bilan;
    const marge = 16;
    const largeur = doc.internal.pageSize.getWidth() - marge * 2;
    const encre = [31, 42, 55];
    const gris = [100, 110, 122];
    const filet = [214, 219, 225];
    let y = 18;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...gris);
    doc.text(pdfTexte("ENTRAÎNEMENT · AUDIT EXPERTISE · KEDGE"), marge, y);
    y += 8;
    doc.setFontSize(18);
    doc.setTextColor(...encre);
    doc.text(pdfTexte(data.matiere.nom), marge, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...gris);
    doc.text(pdfTexte(`Examen du ${dateFr(data.fin)} · durée ${duree(data)} · ${b.lignes.length} question${b.lignes.length > 1 ? "s" : ""}`), marge, y);
    y += 10;

    doc.setDrawColor(...filet);
    doc.setFillColor(246, 247, 249);
    doc.roundedRect(marge, y, largeur, 22, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...encre);
    doc.text(pdfTexte(`${N.formatMontant(b.note20)} / 20`), marge + 6, y + 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text(pdfTexte(`${data.mention} - ${N.formatMontant(b.obtenu)} / ${N.formatMontant(b.max)} points`), marge + 60, y + 13.5);
    y += 30;

    doc.autoTable({
      startY: y,
      margin: { left: marge, right: marge },
      head: [["Format", "Questions", "Points"]],
      body: Object.keys(b.parType).map((t) => [pdfTexte(N.TYPES[t]), b.parType[t].nb, pdfTexte(`${N.formatMontant(b.parType[t].obtenu)} / ${N.formatMontant(b.parType[t].max)}`)]),
      theme: "grid",
      styles: { font: "helvetica", fontSize: 9.5, textColor: encre, lineColor: filet, lineWidth: 0.2 },
      headStyles: { fillColor: encre, textColor: 255 }
    });
    y = doc.lastAutoTable.finalY + 10;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...encre);
    doc.text("Corrigé détaillé".normalize("NFC"), marge, y);
    y += 3;

    b.lignes.forEach((l, k) => {
      const t = lignesTexte(l);
      const s = N.statut(l.score);
      const etat = l.repondu ? s.texte : "Sans réponse";
      const couleur = s.code === "ok" ? [232, 243, 236] : s.code === "partiel" ? [251, 243, 224] : [248, 233, 233];
      const corps = [
        [{ content: "Énoncé", styles: { fontStyle: "bold" } }, pdfTexte(t.enonce)],
        [{ content: "Ta réponse", styles: { fontStyle: "bold" } }, pdfTexte(t.reponse)],
        [{ content: l.ex.type === "cours" ? "Corrigé type" : "Corrigé", styles: { fontStyle: "bold" } }, pdfTexte(t.corrige)]
      ];
      if (t.explication) corps.push([{ content: "Explication", styles: { fontStyle: "bold" } }, pdfTexte(t.explication)]);
      if (l.ex.type === "cours") corps.push([{ content: "Évaluation", styles: { fontStyle: "bold" } }, pdfTexte(`${N.formatMontant(l.score * 100)} % (auto-évaluation)`)]);
      doc.autoTable({
        startY: y + 4,
        margin: { left: marge, right: marge },
        head: [[{
          content: pdfTexte(`Q${k + 1} · ${N.TYPES[l.ex.type]}${l.ex.chapitre ? " · " + l.ex.chapitre : ""}  -  ${etat} · ${N.formatMontant(l.obtenu)} / ${N.formatMontant(l.pts)}`),
          colSpan: 2,
          styles: { halign: "left" }
        }]],
        body: corps,
        theme: "grid",
        rowPageBreak: "auto",
        styles: { font: "helvetica", fontSize: 9, textColor: encre, lineColor: filet, lineWidth: 0.2, cellPadding: 2.2, valign: "top" },
        headStyles: { fillColor: couleur, textColor: encre, fontStyle: "bold" },
        columnStyles: { 0: { cellWidth: 30 } }
      });
      y = doc.lastAutoTable.finalY;
    });

    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...gris);
      doc.text(pdfTexte(`${data.matiere.nom} · ${dateFr(data.fin)}`), marge, 290);
      doc.text(`${p} / ${pages}`, doc.internal.pageSize.getWidth() - marge, 290, { align: "right" });
    }

    livrer(doc.output("blob"), nomFichier(data, "pdf"));
  }

  /* ---------- Excel ---------- */
  function excel(data) {
    if (!window.XLSX) return indisponible();
    const X = window.XLSX;
    const b = data.bilan;
    const arrondi = (n) => Math.round(n * 100) / 100;

    const synthese = [
      ["Entraînement · Audit Expertise · KEDGE"],
      [],
      ["Matière", data.matiere.nom],
      ["Date", dateFr(data.fin)],
      ["Durée", duree(data)],
      ["Nombre de questions", b.lignes.length],
      ["Note sur 20", arrondi(b.note20)],
      ["Points obtenus", arrondi(b.obtenu)],
      ["Points maximum", arrondi(b.max)],
      ["Appréciation", data.mention],
      [],
      ["Format", "Questions", "Points obtenus", "Points maximum"]
    ];
    Object.keys(b.parType).forEach((t) => synthese.push([N.TYPES[t], b.parType[t].nb, arrondi(b.parType[t].obtenu), arrondi(b.parType[t].max)]));

    const detail = [["N°", "Format", "Chapitre", "Énoncé", "Ta réponse", "Corrigé", "Explication", "Statut", "Points obtenus", "Barème"]];
    b.lignes.forEach((l, k) => {
      const t = lignesTexte(l);
      detail.push([
        k + 1, N.TYPES[l.ex.type], l.ex.chapitre || "", t.enonce, t.reponse, t.corrige, t.explication,
        l.repondu ? N.statut(l.score).texte : "Sans réponse", arrondi(l.obtenu), l.pts
      ]);
    });

    const ecritures = [["N°", "", "Compte", "Libellé", "Débit", "Crédit", "Trouvé"]];
    b.lignes.forEach((l, k) => {
      if (l.ex.type !== "ecriture") return;
      const d = N.detailEcriture(l.ex, l.rep);
      d.saisies.forEach((s) => ecritures.push([k + 1, "Ta saisie", s.compte, "", N.lireMontant(s.debit) || "", N.lireMontant(s.credit) || "", ""]));
      d.lignesAttendues.forEach((a) => ecritures.push([k + 1, "Attendu", a.compte, a.libelle, a.sens === "D" ? a.montant : "", a.sens === "C" ? a.montant : "", a.trouve ? "Oui" : "Non"]));
      ecritures.push([]);
    });

    const wb = X.utils.book_new();
    const f1 = X.utils.aoa_to_sheet(synthese);
    f1["!cols"] = [{ wch: 26 }, { wch: 40 }, { wch: 16 }, { wch: 16 }];
    X.utils.book_append_sheet(wb, f1, "Synthèse");
    const f2 = X.utils.aoa_to_sheet(detail);
    f2["!cols"] = [{ wch: 5 }, { wch: 20 }, { wch: 18 }, { wch: 60 }, { wch: 45 }, { wch: 45 }, { wch: 50 }, { wch: 13 }, { wch: 14 }, { wch: 9 }];
    X.utils.book_append_sheet(wb, f2, "Corrigé détaillé");
    if (ecritures.length > 1) {
      const f3 = X.utils.aoa_to_sheet(ecritures);
      f3["!cols"] = [{ wch: 5 }, { wch: 11 }, { wch: 12 }, { wch: 40 }, { wch: 14 }, { wch: 14 }, { wch: 8 }];
      X.utils.book_append_sheet(wb, f3, "Écritures");
    }

    const buffer = X.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    livrer(blob, nomFichier(data, "xlsx"));
  }

  window.Export = { pdf, excel };
})();
