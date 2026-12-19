/* Audragogie — site (jalon 5), issu de la maquette validée au jalon 4.
   Tout le contenu affiché vient de window.AUDRAGOGIE, produit par
   scripts/convertir_excel.py puis copié par scripts/construire_site.py.
   Aucune donnée n'est écrite dans ce fichier. */
(function () {
  "use strict";

  var D = window.AUDRAGOGIE;
  var main = document.getElementById("contenu");
  var annonce = document.getElementById("annonce");

  if (!D) {
    main.innerHTML = "<h1>Données introuvables</h1><p>Le fichier <code>data/audragogie-donnees.js</code> n'a pas été trouvé. " +
      "Lancez <code>convertir_excel.py</code>, puis rouvrez la page.</p>";
    return;
  }

  /* ---------- Index ---------- */
  var items = function (cle) { return (D[cle] && D[cle].items) || []; };
  var AUTEURS = items("auteurs"), PHASES = items("phases"), ETIQ = items("etiquettes"),
      CONCEPTS = items("concepts"), BIBLIO = items("bibliographie"), OUTILS = items("outils"),
      COURS = items("cours"), SOURCES = items("sources_outils"), REFS = items("referentiels"), DOCS = items("documents");

  var parId = function (liste, cle) { var m = {}; liste.forEach(function (x) { m[x[cle || "id"]] = x; }); return m; };
  var auteurParId = parId(AUTEURS), outilParId = parId(OUTILS), phaseParId = parId(PHASES),
      etiqParCode = parId(ETIQ, "code"), coursParId = parId(COURS), sourceParCode = parId(SOURCES, "code");
  var docParId = parId(DOCS);
  /* Site ouvert depuis le dossier du projet (double-clic) : les fichiers de cours s'ouvrent ; en ligne, ils ne sont pas publiés */
  var EN_LOCAL = location.protocol === "file:";
  var apportParId = {};
  AUTEURS.forEach(function (a) { a.apports.forEach(function (ap) { apportParId[ap.id] = { apport: ap, auteur: a }; }); });

  var COURS_RENSEIGNES = AUTEURS.some(function (a) { return a.apports.some(function (ap) { return ap.coursMaster && ap.coursMaster.length; }); });
  var TYPES_OUTIL = uniques(OUTILS.map(function (o) { return o.type; }));
  var MODALITES = uniques([].concat.apply([], OUTILS.map(function (o) { return o.modalites; })));

  /* ---------- Utilitaires ---------- */
  function uniques(t) { return t.filter(function (v, i) { return v && t.indexOf(v) === i; }).sort(); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  /* Texte échappé, puis liens sûrs : URL, identifiants d'auteurs et d'outils */
  function enrichir(s) {
    var h = esc(s);
    h = h.replace(/https?:\/\/[^\s<|]+/g, function (u) {
      var propre = u.replace(/[.,;)]+$/, "");
      return '<a href="' + propre + '">' + propre + "</a>" + u.slice(propre.length);
    });
    h = h.replace(/\b(AUT-\d{3})(?![-\w])/g, function (m, id) {
      return auteurParId[id] ? '<a href="#/recherche/auteur/' + id + '" title="' + esc(nomAuteur(auteurParId[id])) + '">' + id + "</a>" : m;
    });
    h = h.replace(/\b(OUT-P\d{1,2}-\d{2})\b/g, function (m, id) {
      return outilParId[id] ? '<a href="#/outils/outil/' + id + '" title="' + esc(outilParId[id].titre) + '">' + id + "</a>" : m;
    });
    /* Marqueurs de fiabilité mis en évidence, texte inchangé */
    h = h.replace(/PROPOSITION(?: — à valider)?/g, '<mark class="marque-proposition">$&</mark>');
    h = h.replace(/À VÉRIFIER|NON TROUVÉ|\[année à vérifier\]|p\. \[vide\]/g, '<mark class="marque-alerte">$&</mark>');
    return h.replace(/\n/g, "<br>");
  }
  /* Documents sources (onglet Documents_sources de la base) : un lien par document cité */
  function hote(u) { var m = /^https?:\/\/(?:www\.)?([^\/]+)/.exec(u || ""); return m ? m[1] : u; }
  function lienDoc(id) {
    var d = docParId[id];
    if (!d) return "";
    if (d.url) {
      var lib = d.libelle && d.libelle !== d.url ? d.libelle : hote(d.url);
      return '<li><a href="' + esc(d.url) + '" rel="noopener">' + esc(lib) + '<span class="sr-only"> (site externe)</span></a> <span class="meta">' + esc(d.nature) + " · " + esc(d.id) + "</span></li>";
    }
    var nom = d.fichier.split("/").pop();
    return EN_LOCAL
      ? '<li><a href="../../' + d.fichier.split("/").map(encodeURIComponent).join("/") + '">' + esc(nom) + '</a> <span class="meta">document du projet · ' + esc(d.id) + "</span></li>"
      : "<li>" + esc(nom) + ' <span class="meta">support de cours, non publié en ligne (lien actif dans l\'Excel et dans le site ouvert depuis le dossier du projet) · ' + esc(d.id) + "</span></li>";
  }
  function listeDocs(ids, titre) {
    ids = (ids || []).filter(function (id) { return docParId[id]; });
    if (!ids.length) return "";
    return (titre ? "<h3>" + titre + "</h3>" : "") + '<ul class="documents">' + ids.map(lienDoc).join("") + "</ul>";
  }
  function dateFr(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : (iso || "?"); }
  function nomAuteur(a) { return (a.prenom ? a.prenom + " " : "") + a.nom; }
  function libPhase(id) { var p = phaseParId[id]; return p ? id + " " + p.intitule : id; }
  function annoncer(t) { annonce.textContent = ""; setTimeout(function () { annonce.textContent = t; }, 50); }
  function pluriel(n, s, p) { return n + " " + (n > 1 ? (p || s + "s") : s); }

  function badgeFiab(f) {
    if (!f) return '<span class="badge">Fiabilité non renseignée</span>';
    return '<span class="badge badge-fiab-' + esc(f) + '">Fiabilité ' + esc(f) + "</span>";
  }
  function estVerifiee(statut) { return /^VERBATIM_VERIFIEE/.test(statut || ""); }
  function badgeCitation(statut) {
    if (!statut) return "";
    return '<span class="badge ' + (estVerifiee(statut) ? "badge-ok" : "badge-alerte") + '">Citation : ' + esc(statut) + "</span>";
  }
  function badgesAlertes(alertes) {
    return (alertes || []).map(function (a) { return '<span class="badge badge-alerte">' + esc(a) + "</span>"; }).join("");
  }
  function lienPhase(id) { return '<a href="#/outils/phase/' + esc(id) + '">' + esc(libPhase(id)) + "</a>"; }
  function filAriane(liens) {
    return '<nav class="fil-ariane" aria-label="Fil d\'Ariane"><ol>' + liens.map(function (l, i) {
      return i === liens.length - 1 ? '<li aria-current="page">' + esc(l[0]) + "</li>" : '<li><a href="' + l[1] + '">' + esc(l[0]) + "</a></li>";
    }).join("") + "</ol></nav>";
  }
  function options(liste, valeur, tous) {
    return '<option value="">' + esc(tous) + "</option>" + liste.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (o[0] === valeur ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("");
  }
  function sousNavRecherche(actif) {
    var l = [["auteurs", "Auteurs"], ["concepts", "Concepts"], ["themes", "Thèmes"], ["bibliographie", "Bibliographie"]];
    if (REFS.length) l.push(["referentiels", "Référentiels"]);
    return '<nav aria-label="Rubriques de la recherche"><ul class="sous-nav">' + l.map(function (x) {
      return '<li><a href="#/recherche/' + x[0] + '"' + (x[0] === actif ? ' aria-current="page"' : "") + ">" + x[1] + "</a></li>";
    }).join("") + "</ul></nav>";
  }
  function outilsDeAuteur(a) {
    var ids = [];
    a.apports.forEach(function (ap) { (ap.outils || []).forEach(function (o) { if (ids.indexOf(o) < 0) ids.push(o); }); });
    OUTILS.forEach(function (o) { if (o.auteurs.indexOf(a.id) >= 0 && ids.indexOf(o.id) < 0) ids.push(o.id); });
    return ids.filter(function (id) { return outilParId[id]; });
  }

  /* ---------- Routeur (adresses du jalon 1 traduites en #/…) ---------- */
  function lireRoute() {
    var h = location.hash.replace(/^#/, "") || "/";
    var parts = h.split("?");
    var params = {};
    if (parts[1]) parts[1].split("&").forEach(function (kv) {
      var p = kv.split("="); if (p[0]) params[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || "").replace(/\+/g, " "));
    });
    return { segments: parts[0].split("/").filter(Boolean), params: params };
  }
  function ecrireParams(base, params) {
    var q = Object.keys(params).filter(function (k) { return params[k]; })
      .map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
    history.replaceState(null, "", "#" + base + (q ? "?" + q : ""));
  }

  var pages = {
    "": pageAccueil,
    "recherche": function (s, p) {
      if (s[1] === "auteur") return pageAuteur(s[2]);
      if (s[1] === "concepts") return pageConcepts(p);
      if (s[1] === "themes") return pageThemes();
      if (s[1] === "bibliographie") return pageBiblio(p);
      if (s[1] === "referentiels") return pageReferentiels();
      return pageAuteurs(p);
    },
    "outils": function (s, p) {
      if (s[1] === "phase") return pagePhase(s[2]);
      if (s[1] === "outil") return pageOutil(s[2]);
      return pageOutils(p);
    },
    "parcours": pageParcours,
    "a-completer": pageACompleter,
    "a-propos": pageAPropos,
    "chercher": function (s, p) { return pageChercher(p); },
    "accessibilite": pageAccessibilite,
    "mentions-legales": pageMentions,
    "plan-du-site": pagePlan
  };

  function router() {
    var r = lireRoute();
    var cle = r.segments[0] || "";
    var rendu = (pages[cle] || pageIntrouvable)(r.segments, r.params);
    main.innerHTML = rendu.html;
    document.title = rendu.titre + " — Audragogie";
    document.querySelectorAll(".menu a").forEach(function (a) {
      var m = a.getAttribute("data-menu");
      var actif = (m === "accueil" && cle === "") || m === cle;
      if (actif) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (rendu.apres) rendu.apres();
    fermerMenu();
    main.focus();
    window.scrollTo(0, 0);
  }

  /* ---------- Accueil ---------- */
  function pageAccueil() {
    var nbApports = Object.keys(apportParId).length;
    var nbAVerif = AUTEURS.reduce(function (n, a) { return n + a.apports.filter(function (ap) { return ap.aVerifier; }).length; }, 0);
    var nbVerifiees = AUTEURS.reduce(function (n, a) { return n + a.apports.filter(function (ap) { return estVerifiee((ap.citation || {}).statut); }).length; }, 0);
    /* Tracé du parcours (même courbe que le portfolio) : un point par phase, placé après l'affichage */
    var trace = '<svg class="trace-parcours" viewBox="0 0 640 420" fill="none" aria-hidden="true" focusable="false">' +
      '<path class="trace" pathLength="1" d="M10 390 C150 390 110 250 250 250 S420 120 630 40" stroke="#9ADBDD" stroke-width="3" stroke-linecap="round"/><g class="points"></g></svg>';
    var html =
      '<section class="accueil-intro" aria-labelledby="titre-accueil">' + trace +
      '<p class="pastille">Master 2 Ingénierie pédagogique multimodale</p>' +
      '<h1 id="titre-accueil">Concevoir une formation, phase par phase, avec ses auteurs</h1>' +
      '<p class="chapo">Cadrage, scénarisation, storytelling, évaluation : à chaque étape, les auteurs qui la fondent et les outils pour la mener.</p>' +
      '<ul class="chiffres">' +
      "<li><strong>" + AUTEURS.length + "</strong> auteurs</li><li><strong>" + CONCEPTS.length + "</strong> concepts</li>" +
      "<li><strong>" + OUTILS.length + "</strong> outils</li><li><strong>" + PHASES.length + "</strong> phases</li></ul>" +
      '<div class="actions"><a class="bouton bouton-accent" href="#/parcours">Je démarre un projet</a>' +
      '<a class="bouton bouton-fantome" href="#/recherche/auteurs">Chercher un auteur</a></div></section>' +

      '<section aria-labelledby="titre-phases"><h2 id="titre-phases">Les ' + PHASES.length + " phases d'un projet de formation</h2>" +
      '<ol class="frise">' + PHASES.map(function (p, i) {
        return '<li><a href="#/outils/phase/' + esc(p.id) + '"><span class="code" aria-hidden="true">' + (i + 1) + '</span><span class="intitule"><span class="sr-only">' + esc(p.id) + " </span>" + esc(p.intitule) + "</span>" +
          '<span class="nb">' + pluriel(p.outils.length, "outil") + " · " + pluriel(p.apports.length, "apport") + "</span></a></li>";
      }).join("") + "</ol></section>" +

      '<div class="grille-2">' +
      '<section class="zone carte-nuit" aria-labelledby="titre-esp-r"><h2 id="titre-esp-r">Recherche</h2><p>Les fiches auteurs avec leur fiabilité, leurs citations et leur statut de vérification, filtrables par phase, thème et cours du M2. Plus le glossaire des concepts et la bibliographie APA 7.</p>' +
      '<a class="bouton" href="#/recherche/auteurs">Ouvrir la recherche</a></section>' +
      '<section class="zone carte-sarcelle" aria-labelledby="titre-esp-o"><h2 id="titre-esp-o">Boîte à outils</h2><p>Méthodes, gabarits, checklists et grilles, rangés par phase. Chaque outil cite les auteurs qui le fondent et se télécharge en Word.</p>' +
      '<a class="bouton" href="#/outils">Ouvrir la boîte à outils</a></section></div>' +

      '<section class="encart" aria-labelledby="titre-etat"><h2 id="titre-etat">État de la vérification</h2>' +
      "<p>" + pluriel(nbVerifiees, "citation vérifiée", "citations vérifiées") + " mot pour mot sur " + nbApports + " apports. " +
      pluriel(nbAVerif, "apport porte", "apports portent") + " encore une alerte (citation, page ou référence) : elle s'affiche sur chaque fiche. " +
      '<a href="#/a-completer">Voir la liste à compléter</a>.</p></section>';
    return { titre: "Accueil", html: html, apres: function () {
      var svg = main.querySelector(".trace-parcours"), chemin = svg && svg.querySelector("path");
      if (!chemin || !chemin.getTotalLength) return;
      var L = chemin.getTotalLength(), n = PHASES.length, g = svg.querySelector(".points");
      g.innerHTML = PHASES.map(function (ph, i) {
        var pt = chemin.getPointAtLength(n > 1 ? L * i / (n - 1) : 0);
        return '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="8" fill="' + (i < n / 2 ? "#9ADBDD" : "#F2B15E") + '"/>';
      }).join("");
    } };
  }

  /* ---------- Recherche : auteurs ---------- */
  function pageAuteurs(p) {
    var html = filAriane([["Accueil", "#/"], ["Recherche", "#/recherche/auteurs"], ["Auteurs", ""]]) +
      "<h1>Recherche : auteurs</h1>" + sousNavRecherche("auteurs") +
      '<div class="deux-colonnes">' +
      '<form class="filtres" id="filtres-auteurs"><h2>Filtrer</h2>' +
      champ("f-q", "Nom, concept ou mot-clé", '<input type="search" id="f-q" name="q" value="' + esc(p.q || "") + '">') +
      champ("f-phase", "Phase", '<select id="f-phase" name="phase">' + options(PHASES.map(function (x) { return [x.id, libPhase(x.id)]; }), p.phase, "Toutes les phases") + "</select>") +
      champ("f-et", "Thème", '<select id="f-et" name="et">' + options(ETIQ.map(function (x) { return [x.code, x.code + " " + x.libelle]; }), p.et, "Tous les thèmes") + "</select>") +
      champ("f-fiab", "Fiabilité", '<select id="f-fiab" name="fiab">' + options([["A", "A"], ["B", "B"], ["C", "C"]], p.fiab, "Toutes") + "</select>") +
      champ("f-cit", "Statut de la citation", '<select id="f-cit" name="cit">' + options([["verifiee", "Vérifiée (VERBATIM_VERIFIEE…)"], ["averifier", "À vérifier"], ["alerte", "Avec une alerte"]], p.cit, "Tous") + "</select>") +
      champ("f-cours", "Cours du M2", '<select id="f-cours" name="cours">' + options(COURS.map(function (x) { return [x.id, x.ec + " (" + x.semestre + ")"]; }), p.cours, "Tous les cours") + "</select>" +
        (COURS_RENSEIGNES ? "" : '<p class="aide" id="aide-cours">La colonne « Cours / séminaire du Master » n\'est pas encore remplie dans la base : ce filtre ne renvoie rien pour l\'instant.</p>')) +
      '<button type="reset">Effacer les filtres</button></form>' +
      '<section aria-labelledby="titre-resultats"><h2 id="titre-resultats" class="sr-only">Résultats</h2>' +
      '<p class="compteur" id="compteur"></p><ul class="cartes" id="resultats"></ul></section></div>';

    return {
      titre: "Recherche : auteurs", html: html, apres: function () {
        var form = document.getElementById("filtres-auteurs");
        var maj = function () {
          var f = { q: form.q.value.trim(), phase: form.phase.value, et: form.et.value, fiab: form.fiab.value, cit: form.cit.value, cours: form.cours.value };
          ecrireParams("/recherche/auteurs", f);
          afficherAuteurs(f);
        };
        form.addEventListener("input", maj);
        form.addEventListener("change", maj);
        form.addEventListener("submit", function (e) { e.preventDefault(); maj(); });
        form.addEventListener("reset", function () { setTimeout(maj, 0); });
        afficherAuteurs(p, true);
      }
    };
  }
  function champ(id, label, ctrl) { return '<div class="champ"><label for="' + id + '">' + label + "</label>" + ctrl + "</div>"; }

  function apportCorrespond(ap, a, f) {
    if (f.phase && ap.phases.indexOf(f.phase) < 0) return false;
    if (f.et && ap.etiquettes.indexOf(f.et) < 0) return false;
    if (f.fiab && ap.fiabilite !== f.fiab) return false;
    if (f.cours && ap.coursMaster.indexOf(f.cours) < 0 && ap.coursMaster.indexOf((coursParId[f.cours] || {}).ec) < 0) return false;
    var st = ap.citation && ap.citation.statut;
    if (f.cit === "verifiee" && !estVerifiee(st)) return false;
    if (f.cit === "averifier" && !/^À VÉRIFIER/.test(st || "")) return false;
    if (f.cit === "alerte" && !ap.aVerifier) return false;
    if (f.q) {
      var botte = norm([a.nom, a.prenom, a.discipline, ap.apportPrincipal, ap.concepts.join(" "), ap.motsCles.join(" "), ap.coAuteur || ""].join(" "));
      if (norm(f.q).split(/\s+/).some(function (mot) { return botte.indexOf(mot) < 0; })) return false;
    }
    return true;
  }
  function afficherAuteurs(f, silencieux) {
    var res = AUTEURS.map(function (a) {
      return { a: a, aps: a.apports.filter(function (ap) { return apportCorrespond(ap, a, f); }) };
    }).filter(function (x) { return x.aps.length; }).sort(function (x, y) { return x.a.nom.localeCompare(y.a.nom, "fr"); });
    var t = pluriel(res.length, "auteur") + " sur " + AUTEURS.length;
    document.getElementById("compteur").textContent = t;
    document.getElementById("resultats").innerHTML = res.length ? res.map(function (x) {
      var a = x.a;
      return '<li class="carte"><h3><a href="#/recherche/auteur/' + esc(a.id) + '">' + esc(nomAuteur(a)) + "</a></h3>" +
        '<p class="meta">' + esc(a.discipline || "Discipline non renseignée") + (a.dates ? " · " + esc(a.dates) : "") +
        (a.datesAVerifier ? " (dates à vérifier)" : "") + "</p>" +
        x.aps.map(function (ap) {
          return "<p>" + esc(ap.apportPrincipal) + "</p>" + '<p class="badges">' + badgeFiab(ap.fiabilite) +
            ap.phases.map(function (ph) { return '<span class="badge">' + esc(ph) + "</span>"; }).join("") +
            badgeCitation(ap.citation && ap.citation.statut) + "</p>";
        }).join("") + "</li>";
    }).join("") : '<li class="carte">Aucun auteur ne correspond. Essayez d\'enlever un filtre.</li>';
    if (!silencieux) annoncer(t);
  }

  /* ---------- Fiche auteur ---------- */
  function pageAuteur(id) {
    var a = auteurParId[id];
    if (!a) return pageIntrouvable();
    var outils = outilsDeAuteur(a);
    var html = filAriane([["Accueil", "#/"], ["Recherche", "#/recherche/auteurs"], [nomAuteur(a), ""]]) +
      '<header class="fiche-entete">' +
      "<h1>" + esc(nomAuteur(a)) + "</h1>" +
      '<dl class="infos"><dt>Dates</dt><dd>' + esc(a.dates || "Non renseignées") + (a.datesAVerifier ? ' <span class="badge badge-alerte">dates à vérifier</span>' : "") + "</dd>" +
      "<dt>Discipline</dt><dd>" + esc(a.discipline || "Non renseignée") + "</dd>" +
      "<dt>Institution / pays</dt><dd>" + esc(a.institution || "Non renseigné") + "</dd>" +
      "<dt>Fiabilité la plus haute</dt><dd>" + badgeFiab(a.fiabiliteMax) + "</dd>" +
      "<dt>Identifiant</dt><dd>" + esc(a.id) + "</dd></dl></header>" +
      a.apports.map(function (ap, i) { return blocApport(ap, a, a.apports.length > 1 ? i + 1 : 0); }).join("") +
      '<section class="zone zone-grise"><h2>Outils où cet auteur sert</h2>' +
      (outils.length ? '<ul>' + outils.map(function (oid) {
        var o = outilParId[oid];
        return '<li><a href="#/outils/outil/' + esc(oid) + '">' + esc(o.titre) + "</a> <span class=\"meta\">(" + esc(libPhase(o.phase)) + ", " + esc(o.type) + ")</span></li>";
      }).join("") + "</ul>" : "<p>Aucun outil ne s'appuie encore sur cet auteur.</p>") + "</section>" +
      '<div class="actions"><button type="button" onclick="window.print()">Imprimer la fiche</button></div>';
    return { titre: nomAuteur(a), html: html };
  }

  function blocApport(ap, a, n) {
    var c = ap.citation || {};
    return '<section class="apport"><h2>' + (n ? "Apport " + n : "Apport principal") +
      (ap.coAuteur ? " (avec " + esc(ap.coAuteur) + ")" : "") + "</h2>" +
      '<p class="badges">' + badgeFiab(ap.fiabilite) + badgesAlertes(ap.alertes) + "</p>" +
      "<p>" + esc(ap.apportPrincipal) + "</p>" +
      (ap.concepts.length ? "<p><strong>Concepts :</strong> " + ap.concepts.map(function (k) {
        return '<a href="#/recherche/concepts?q=' + encodeURIComponent(k) + '">' + esc(k) + "</a>";
      }).join(", ") + "</p>" : "") +
      (c.texte ? "<h3>Citation</h3><blockquote><p>" + esc(c.texte) + "</p><footer>" + esc(c.reference || "") +
        ' — <span class="statut-citation">' + esc(c.statut || "statut non renseigné") + "</span></footer></blockquote>" : "") +
      "<h3>Référence APA 7</h3><p>" + enrichir(ap.referenceAPA || "Non renseignée") + "</p>" +
      (listeDocs(ap.documents, "Documents sources") || (DOCS.length ? '<p class="meta">Aucun document relié à cette référence pour l\'instant.</p>' : "")) +
      '<dl class="infos">' +
      "<dt>Phases</dt><dd>" + (ap.phases.map(lienPhase).join(", ") || "—") + "</dd>" +
      "<dt>Thèmes</dt><dd>" + (ap.etiquettes.map(function (e) { return esc(e + " " + ((etiqParCode[e] || {}).libelle || "")); }).join(", ") || "—") + "</dd>" +
      (ap.applicationPro ? "<dt>Application pro</dt><dd>" + esc(ap.applicationPro) + "</dd>" : "") +
      (ap.formulationMemoire ? "<dt>Pour le mémoire</dt><dd>" + esc(ap.formulationMemoire) + "</dd>" : "") +
      (ap.livrables.length ? "<dt>Livrables</dt><dd>" + esc(ap.livrables.join(", ")) + "</dd>" : "") +
      (ap.qualiopi.length ? "<dt>Qualiopi</dt><dd>" + esc(ap.qualiopi.join(", ")) + "</dd>" : "") +
      (ap.coursMaster.length ? "<dt>Cours du M2</dt><dd>" + esc(ap.coursMaster.join(", ")) + "</dd>" : "") +
      (ap.auteursLies.length ? "<dt>Auteurs liés</dt><dd>" + ap.auteursLies.map(function (nom, i) {
        var lid = ap.auteursLiesIds[i];
        return lid && auteurParId[lid] ? '<a href="#/recherche/auteur/' + esc(lid) + '">' + esc(nom) + "</a>" : esc(nom);
      }).join(", ") + "</dd>" : "") +
      (ap.lienMoodle ? "<dt>Formation en ligne</dt><dd>" + enrichir(ap.lienMoodle) + "</dd>" : "") +
      "</dl>" +
      '<details><summary>Sources consultées</summary><p class="meta">' + enrichir(ap.sources || "Non renseignées") + "</p></details>" +
      "</section>";
  }

  /* ---------- Concepts, thèmes, bibliographie ---------- */
  function pageConcepts(p) {
    var html = filAriane([["Accueil", "#/"], ["Recherche", "#/recherche/auteurs"], ["Concepts", ""]]) +
      "<h1>Recherche : concepts</h1>" + sousNavRecherche("concepts") +
      '<form class="filtres" id="filtre-concepts"><label for="c-q">Filtrer les concepts</label>' +
      '<input type="search" id="c-q" value="' + esc(p.q || "") + '"></form>' +
      '<p class="compteur" id="compteur"></p><ul class="cartes" id="resultats"></ul>';
    return {
      titre: "Concepts", html: html, apres: function () {
        var input = document.getElementById("c-q");
        var maj = function (silencieux) {
          var q = norm(input.value.trim());
          ecrireParams("/recherche/concepts", { q: input.value.trim() });
          var res = CONCEPTS.filter(function (c) { return !q || norm(c.libelle).indexOf(q) >= 0 || c.apports.some(function (x) { return norm(x.nom).indexOf(q) >= 0; }); });
          var t = pluriel(res.length, "concept") + " sur " + CONCEPTS.length;
          document.getElementById("compteur").textContent = t;
          document.getElementById("resultats").innerHTML = res.map(function (c) {
            return '<li class="carte"><h2 style="font-size:1.05rem;margin:0">' + esc(c.libelle) + "</h2><p>" + c.apports.map(function (x) {
              var a = auteurParId[x.auteur];
              return '<a href="#/recherche/auteur/' + esc(x.auteur) + '">' + esc(a ? nomAuteur(a) : x.nom) + "</a>";
            }).join(", ") + "</p></li>";
          }).join("");
          if (silencieux !== true) annoncer(t);
        };
        input.addEventListener("input", maj);
        document.getElementById("filtre-concepts").addEventListener("submit", function (e) { e.preventDefault(); });
        maj(true);
      }
    };
  }

  function pageThemes() {
    var html = filAriane([["Accueil", "#/"], ["Recherche", "#/recherche/auteurs"], ["Thèmes", ""]]) +
      "<h1>Recherche : thèmes</h1>" + sousNavRecherche("themes") +
      '<p class="chapo">Chaque thème porte une question de contrôle à se poser pendant le projet.</p>' +
      '<ul class="cartes">' + ETIQ.map(function (e) {
        return '<li class="carte"><h2 class="h3" style="font-size:1.05rem;margin:0">' + esc(e.code + " " + e.libelle) + "</h2>" +
          "<p>" + esc(e.definition) + "</p><p><strong>Question de contrôle :</strong> " + esc(e.questionControle) + "</p>" +
          '<p class="meta">Phases : ' + e.phases.map(lienPhase).join(", ") + ' · <a href="#/recherche/auteurs?et=' + esc(e.code) + '">' +
          pluriel(e.apports.length, "apport") + "</a></p></li>";
      }).join("") + "</ul>";
    return { titre: "Thèmes", html: html };
  }

  function pageBiblio() {
    var compl = BIBLIO.filter(function (b) { return b.statut === "complete"; });
    var acompl = BIBLIO.filter(function (b) { return b.statut !== "complete"; });
    var liste = function (l) {
      return "<ul>" + l.map(function (b) {
        var a = b.auteur && auteurParId[b.auteur];
        return "<li>" + enrichir(b.texteAPA) + listeDocs(b.documents) + (a ? ' <span class="meta">(fiche : <a href="#/recherche/auteur/' + esc(b.auteur) + '">' + esc(nomAuteur(a)) + "</a>)</span>" : "") + "</li>";
      }).join("") + "</ul>";
    };
    var html = filAriane([["Accueil", "#/"], ["Recherche", "#/recherche/auteurs"], ["Bibliographie", ""]]) +
      "<h1>Bibliographie APA 7</h1>" + sousNavRecherche("bibliographie") +
      '<section><h2>Références complètes (' + compl.length + ")</h2>" + liste(compl) + "</section>" +
      '<section class="encart"><h2>Références à compléter (' + acompl.length + ")</h2>" +
      "<p>Ne pas les citer telles quelles : un élément manque (année, pages, éditeur).</p>" + liste(acompl) + "</section>";
    return { titre: "Bibliographie", html: html };
  }

  /* Textes de référence sans auteur (RGAA, WCAG, RGPD…) : onglet « Référentiels » de la base */
  function pageReferentiels() {
    var ligne = function (lib, val) { return val ? "<dt>" + lib + "</dt><dd>" + enrichir(val) + "</dd>" : ""; };
    var html = filAriane([["Accueil", "#/"], ["Recherche", "#/recherche/auteurs"], ["Référentiels", ""]]) +
      "<h1>Référentiels et textes de référence</h1>" + sousNavRecherche("referentiels") +
      '<p class="chapo">' + pluriel(REFS.length, "texte") + " sans auteur unique : normes, lois, règlements et organismes. Ils se citent par leur éditeur et leur version.</p>" +
      '<ul class="cartes">' + REFS.map(function (r) {
        return '<li class="carte" id="' + esc(r.id) + '"><h2>' + esc(r.intitule) + "</h2>" +
          '<p class="meta">' + esc(r.id) + " · " + esc(r.type) + " " +
          (r.aVerifier ? '<span class="badge badge-alerte">à vérifier</span>' : '<span class="badge">vérifié</span>') + "</p><dl class=\"infos\">" +
          ligne("Éditeur ou émetteur", r.editeur) + ligne("Version et date", r.version) +
          ligne("Référence à citer", r.reference) + ligne("Source officielle", r.sourceOfficielle) +
          ligne("Lien avec d'autres textes", r.liens) + ligne("Étapes métier", r.etapesMetier) +
          (r.phases.length ? "<dt>Phases</dt><dd>" + r.phases.map(lienPhase).join(", ") + "</dd>" : "") +
          (r.coursMaster.length ? "<dt>Cours du M2</dt><dd>" + r.coursMaster.map(function (c) { var x = coursParId[c]; return esc(x ? c + " " + x.ec : c); }).join(", ") + "</dd>" : "") +
          ((r.documents || []).length ? "<dt>Documents</dt><dd>" + listeDocs(r.documents) + "</dd>" : "") +
          ligne("Statut", r.statut) + ligne("Sources consultées", r.sources) + ligne("Remarques", r.remarques) +
          "</dl></li>";
      }).join("") + "</ul>";
    return { titre: "Référentiels", html: html };
  }

  /* ---------- Boîte à outils ---------- */
  function pageOutils(p) {
    var html = filAriane([["Accueil", "#/"], ["Boîte à outils", ""]]) +
      "<h1>Boîte à outils</h1>" +
      '<p class="chapo">' + pluriel(OUTILS.length, "outil") + " classés par phase. Chaque outil renvoie aux auteurs qui le fondent.</p>" +
      '<div class="deux-colonnes"><form class="filtres" id="filtres-outils"><h2>Filtrer</h2>' +
      champ("o-q", "Mot du titre", '<input type="search" id="o-q" name="q" value="' + esc(p.q || "") + '">') +
      champ("o-phase", "Phase", '<select id="o-phase" name="phase">' + options(PHASES.map(function (x) { return [x.id, libPhase(x.id)]; }), p.phase, "Toutes les phases") + "</select>") +
      champ("o-mod", "Modalité", '<select id="o-mod" name="mod">' + options(MODALITES.map(function (m) { return [m, m]; }), p.mod, "Toutes") + "</select>") +
      champ("o-type", "Type d'outil", '<select id="o-type" name="type">' + options(TYPES_OUTIL.map(function (m) { return [m, m]; }), p.type, "Tous les types") + "</select>") +
      '<button type="reset">Effacer les filtres</button></form>' +
      '<section aria-labelledby="titre-res-o"><h2 id="titre-res-o" class="sr-only">Résultats</h2><p class="compteur" id="compteur"></p><div id="resultats"></div></section></div>';
    return {
      titre: "Boîte à outils", html: html, apres: function () {
        var form = document.getElementById("filtres-outils");
        var maj = function (silencieux) {
          var f = { q: form.q.value.trim(), phase: form.phase.value, mod: form.mod.value, type: form.type.value };
          ecrireParams("/outils", f);
          var res = OUTILS.filter(function (o) {
            return (!f.phase || o.phase === f.phase) && (!f.mod || o.modalites.indexOf(f.mod) >= 0) && (!f.type || o.type === f.type) &&
              (!f.q || norm(o.titre + " " + o.auteursNoms.join(" ")).indexOf(norm(f.q)) >= 0);
          });
          var t = pluriel(res.length, "outil") + " sur " + OUTILS.length;
          document.getElementById("compteur").textContent = t;
          document.getElementById("resultats").innerHTML = PHASES.filter(function (ph) { return res.some(function (o) { return o.phase === ph.id; }); }).map(function (ph) {
            return '<h3 class="titre-phase"><span class="num" aria-hidden="true">' + (PHASES.indexOf(ph) + 1) + "</span>" + lienPhase(ph.id) + '</h3><ul class="cartes">' + res.filter(function (o) { return o.phase === ph.id; }).map(function (o) { return carteOutil(o, 4); }).join("") + "</ul>";
          }).join("") || '<p class="carte">Aucun outil ne correspond.</p>';
          if (silencieux !== true) annoncer(t);
        };
        form.addEventListener("input", maj); form.addEventListener("change", maj);
        form.addEventListener("submit", function (e) { e.preventDefault(); maj(); });
        form.addEventListener("reset", function () { setTimeout(maj, 0); });
        maj(true);
      }
    };
  }
  function carteOutil(o, niveau) {
    var h = "h" + (niveau || 3);
    return '<li class="carte"><' + h + ' style="margin:0;font-size:1rem"><a href="#/outils/outil/' + esc(o.id) + '">' + esc(o.titre) + "</a></" + h + ">" +
      '<p class="badges"><span class="badge">' + esc(o.type) + "</span>" + o.modalites.map(function (m) { return '<span class="badge">' + esc(m) + "</span>"; }).join("") +
      (o.origine && /PROPOSITION/.test(o.origine) ? '<span class="badge badge-proposition">Proposition à valider</span>' : "") +
      (o.sansAuteurVerifie ? '<span class="badge badge-alerte">sans auteur vérifié</span>' : "") + "</p>" +
      '<p class="meta">Auteurs : ' + esc(o.auteursNoms.join(", ") || "aucun") + "</p></li>";
  }

  function pagePhase(id) {
    var ph = phaseParId[id];
    if (!ph) return pageIntrouvable();
    var i = PHASES.indexOf(ph), prec = PHASES[i - 1], suiv = PHASES[i + 1];
    var aps = ph.apports.map(function (x) { return apportParId[x]; }).filter(Boolean);
    var html = filAriane([["Accueil", "#/"], ["Boîte à outils", "#/outils"], [ph.id, ""]]) +
      '<header class="fiche-entete"><p class="meta">Phase ' + (i + 1) + " sur " + PHASES.length + "</p><h1>" + esc(ph.id + " " + ph.intitule) + "</h1></header>" +
      '<section><h2>Outils de la phase</h2><ul class="cartes">' + ph.outils.map(function (x) { return outilParId[x]; }).filter(Boolean).map(function (o) { return carteOutil(o, 3); }).join("") + "</ul></section>" +
      '<section class="encart"><h2>Questions de contrôle</h2><ul>' + ph.etiquettes.map(function (c) {
        var e = etiqParCode[c]; return e ? "<li><strong>" + esc(e.libelle) + " :</strong> " + esc(e.questionControle) + "</li>" : "";
      }).join("") + "</ul></section>" +
      '<section><h2>Auteurs de référence (' + aps.length + ")</h2>" +
      '<div class="tableau-defilant"><table><caption class="sr-only">Auteurs de la phase ' + esc(ph.id) + "</caption><thead><tr><th scope=\"col\">Auteur</th><th scope=\"col\">Apport</th><th scope=\"col\">Fiabilité</th><th scope=\"col\">Citation</th></tr></thead><tbody>" +
      aps.map(function (x) {
        return '<tr><th scope="row"><a href="#/recherche/auteur/' + esc(x.auteur.id) + '">' + esc(nomAuteur(x.auteur)) + "</a></th><td>" + esc(x.apport.apportPrincipal) + "</td><td>" +
          badgeFiab(x.apport.fiabilite) + "</td><td>" + esc((x.apport.citation || {}).statut || "—") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      '<p class="meta">Synthèse de la base : ' + esc(ph.auteursSynthese) + "</p></section>" +
      '<nav class="actions" aria-label="Phases voisines">' +
      (prec ? '<a class="bouton" href="#/outils/phase/' + prec.id + '">← ' + esc(prec.id + " " + prec.intitule) + "</a>" : "") +
      (suiv ? '<a class="bouton" href="#/outils/phase/' + suiv.id + '">' + esc(suiv.id + " " + suiv.intitule) + " →</a>" : "") + "</nav>";
    return { titre: ph.id + " " + ph.intitule, html: html };
  }

  function pageOutil(id) {
    var o = outilParId[id];
    if (!o) return pageIntrouvable();
    var codesSources = o.sources.map(function (s) { return s.split(/[\s(]/)[0]; });
    var html = filAriane([["Accueil", "#/"], ["Boîte à outils", "#/outils"], [o.phase, "#/outils/phase/" + o.phase], [o.titre, ""]]) +
      '<header class="fiche-entete">' +
      "<h1>" + esc(o.titre) + "</h1>" +
      '<p class="badges"><span class="badge">' + esc(o.type) + "</span>" + o.modalites.map(function (m) { return '<span class="badge">' + esc(m) + "</span>"; }).join("") +
      '<span class="badge">Rédaction : ' + esc(o.statutRedaction) + "</span>" +
      (o.contientProposition ? '<span class="badge badge-proposition">contient des propositions à valider</span>' : "") +
      (o.sansAuteurVerifie ? '<span class="badge badge-alerte">sans auteur vérifié</span>' : "") + "</p>" +
      '<p class="meta">' + lienPhase(o.phase) + " · " + esc(o.id) + " · origine : " + esc(o.origine) + " · rédigé le " + esc(o.redigeLe) + "</p></header>" +
      '<nav class="sommaire" aria-label="Sommaire de la fiche"><h2 class="sommaire-titre">Dans cette fiche</h2><ol>' +
      [["o-objectif", "À quoi sert cet outil"]].concat(o.schema ? [["o-schema", "Schéma"]] : []).concat([["o-etapes", "Mode d'emploi"], ["o-gabarit", "Gabarit ou checklist"], ["o-vigilance", "Points de vigilance"], ["o-auteurs", "Auteurs fondateurs"], ["o-sources", "Sources"]])
        .map(function (x) { return '<li><a href="#' + x[0] + '" data-ancre>' + x[1] + "</a></li>"; }).join("") + "</ol></nav>" +
      '<section><h2 id="o-objectif" tabindex="-1">À quoi sert cet outil</h2><p>' + enrichir(o.objectif) + "</p></section>" +
      (o.schema ? '<section><h2 id="o-schema" tabindex="-1">Schéma</h2>' + figureSchema(o) + "</section>" : "") +
      '<section><h2 id="o-etapes" tabindex="-1">Mode d\'emploi</h2><ol class="etapes">' + o.etapes.map(function (e) { return "<li>" + enrichir(e) + "</li>"; }).join("") + "</ol></section>" +
      '<section><h2 id="o-gabarit" tabindex="-1">Gabarit ou checklist</h2>' + liensGabarit(o) + '<div class="gabarit">' +
      (o.contenuGabarit.length ? "<ul>" + o.contenuGabarit.map(function (e) { return "<li>" + enrichir(e) + "</li>"; }).join("") + "</ul>" : "<p>Aucun contenu pour l'instant.</p>") +
      '</div><p class="meta">Support : ' + enrichir(o.gabarit) + "</p></section>" +
      '<section class="encart encart-vigilance"><h2 id="o-vigilance" tabindex="-1">Points de vigilance</h2><p>' + enrichir(o.vigilance) + "</p></section>" +
      '<section class="zone zone-grise"><h2 id="o-auteurs" tabindex="-1">Auteurs fondateurs</h2>' +
      (o.auteurs.length ? "<ul>" + o.auteurs.map(function (aid) {
        var a = auteurParId[aid];
        return a ? '<li><a href="#/recherche/auteur/' + esc(aid) + '">' + esc(nomAuteur(a)) + "</a> " + badgeFiab(a.fiabiliteMax) + "</li>" : "<li>" + esc(aid) + " (absent de la base)</li>";
      }).join("") + "</ul>" : "<p>Aucun auteur de la base.</p>") +
      (o.auteursNoms.length > o.auteurs.length ? '<p class="meta">Cités sans fiche dans la base : ' + esc(o.auteursNoms.filter(function (n) {
        return !o.auteurs.some(function (aid) { return auteurParId[aid] && norm(n).indexOf(norm(auteurParId[aid].nom)) >= 0; });
      }).join(", ")) + "</p>" : "") +
      (o.besoinRecherche ? "<p><strong>Besoin remonté vers la Recherche :</strong> " + enrichir(o.besoinRecherche) + "</p>" : "") + "</section>" +
      '<section><h2 id="o-sources" tabindex="-1">Sources</h2><p class="meta">Appui : ' + esc(o.appui) + "</p><ul>" + o.sources.map(function (s, i) {
        var src = sourceParCode[codesSources[i]];
        return "<li><strong>" + enrichir(s) + "</strong>" + (src ? " : " + enrichir(src.reference) + ' <span class="meta">(lu le ' + esc(src.luLe) + ")</span>" + listeDocs(src.documents) : "") + "</li>";
      }).join("") + "</ul></section>" +
      '<div class="actions"><button type="button" onclick="window.print()">Imprimer la fiche</button>' +
      '</div>';
    return { titre: o.titre, html: html, apres: activerAncres };
  }

  /* Schéma vectoriel produit par construire_site.py (schemas_svg.py) : image SVG large ou étroite selon l'écran,
     puis le détail complet en texte (sources et marqueurs PROPOSITION / À VÉRIFIER compris). */
  var NOMS_TYPES = { flux: "étapes", cycle: "cycle", frise: "frise", pyramide: "pyramide", entonnoir: "entonnoir", triangle: "triangle",
    radial: "carte des idées", arc: "arc narratif", echelle: "échelle" };
  function figureSchema(o) {
    var sch = o.schema, base = "schemas/" + encodeURIComponent(o.id), titre = sch.titre || o.titre;
    var type = sch.type || (sch.retour ? "cycle" : "flux");
    return '<figure class="schema" aria-labelledby="schema-titre">' +
      '<picture><source media="(max-width: 40rem)" srcset="' + base + '-etroit.svg">' +
      '<img src="' + base + '.svg" alt="' + esc("Schéma (" + (NOMS_TYPES[type] || type) + ") : " + titre + ". Le détail suit en texte.") + '" loading="lazy" decoding="async"></picture>' +
      '<figcaption id="schema-titre" class="sr-only">' + esc(titre) + "</figcaption></figure>" +
      '<details class="schema-detail" open><summary>Détail du schéma, avec les sources</summary>' +
      (type === "echelle" ? "<ul>" : "<ol>") + sch.blocs.map(function (b) { return "<li>" + enrichir(b) + "</li>"; }).join("") + (type === "echelle" ? "</ul>" : "</ol>") +
      (sch.centre ? "<p><strong>Au centre :</strong> " + enrichir(sch.centre) + "</p>" : "") +
      (sch.retour ? '<p class="schema-retour">↺ Retour : ' + enrichir(sch.retour) + "</p>" : "") +
      (sch.axe ? "<p><strong>Lecture :</strong> " + enrichir(sch.axe) + "</p>" : "") +
      (sch.legende ? '<p class="meta">' + enrichir(sch.legende) + "</p>" : "") + "</details>" +
      '<p class="telechargements"><a class="bouton" href="' + base + '.svg" download>Télécharger le schéma<span class="sr-only"> « ' + esc(titre) + ' »</span> (SVG, vectoriel)</a></p>';
  }

  /* Liens de téléchargement des gabarits produits par construire_site.py */
  function liensGabarit(o) {
    var base = "gabarits/" + encodeURIComponent(o.id);
    return '<p class="telechargements"><a class="bouton bouton-principal" href="' + base + '.docx" download>Télécharger le gabarit<span class="sr-only"> « ' + esc(o.titre) + ' »</span> (Word, .docx)</a>' +
      '<a class="bouton" href="' + base + '.md" download>Version texte<span class="sr-only"> du gabarit « ' + esc(o.titre) + ' »</span> (.md)</a></p>' +
      (o.contientProposition ? '<p class="meta">Le fichier garde les mentions « PROPOSITION — à valider » de la fiche.</p>' : "");
  }
  /* Liens internes (sommaire, ancres) sans casser le routeur en #/… */
  function activerAncres() {
    main.querySelectorAll("a[data-ancre]").forEach(function (l) {
      l.addEventListener("click", function (e) {
        e.preventDefault();
        var c = document.getElementById(l.getAttribute("href").slice(1));
        if (c) { c.scrollIntoView(); c.focus(); }
      });
    });
  }

  /* ---------- Parcours projet (cases enregistrées dans le navigateur) ---------- */
  var CLE_PARCOURS = "audragogie-parcours-v1";
  function lireParcours() { try { return JSON.parse(localStorage.getItem(CLE_PARCOURS)) || {}; } catch (e) { return {}; } }
  function ecrireParcours(e) { try { localStorage.setItem(CLE_PARCOURS, JSON.stringify(e)); } catch (err) { /* navigation privée */ } }

  function pageParcours() {
    var etat = lireParcours();
    var mod = etat.modalite || "";
    var html = filAriane([["Accueil", "#/"], ["Parcours projet", ""]]) +
      "<h1>Parcours projet</h1>" +
      '<p class="chapo">Suivez les phases dans l\'ordre et cochez les outils utilisés. Vos coches restent dans ce navigateur, rien n\'est envoyé.</p>' +
      '<fieldset class="radios"><legend>Modalité de la formation</legend>' +
      [["", "Toutes"]].concat(MODALITES.map(function (m) { return [m, m]; })).map(function (m) {
        return '<label><input type="radio" name="modalite" value="' + esc(m[0]) + '"' + (m[0] === mod ? " checked" : "") + "> " + esc(m[1]) + "</label>";
      }).join("") + "</fieldset>" +
      '<div><p id="avancement-texte" class="compteur"></p><div class="barre-avancement" id="avancement" role="progressbar" aria-labelledby="avancement-texte" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div></div>' +
      '<div id="phases-parcours"></div>' +
      '<div class="actions"><button type="button" id="raz-parcours">Tout décocher</button></div>';
    return {
      titre: "Parcours projet", html: html, apres: function () {
        var cont = document.getElementById("phases-parcours");
        var dessiner = function () {
          var e = lireParcours(), m = e.modalite || "", coches = e.coches || {};
          var total = 0, faits = 0, ouverte = false;
          cont.innerHTML = PHASES.map(function (ph) {
            var outs = ph.outils.map(function (x) { return outilParId[x]; }).filter(function (o) { return o && (!m || o.modalites.indexOf(m) >= 0); });
            var f = outs.filter(function (o) { return coches[o.id]; }).length;
            total += outs.length; faits += f;
            var ouvrir = !ouverte && f < outs.length; if (ouvrir) ouverte = true;
            var faite = outs.length && f === outs.length;
            return '<details class="parcours-phase' + (faite ? " faite" : "") + '"' + (ouvrir ? " open" : "") + '><summary><span class="num" aria-hidden="true">' + (faite ? "✓" : (PHASES.indexOf(ph) + 1)) + "</span><span>" + esc(ph.id + " " + ph.intitule) +
              '</span><span class="avancement">' + f + " sur " + outs.length + (faite ? ", terminée" : "") + '</span></summary><div class="corps">' +
              (outs.length ? "<ul>" + outs.map(function (o) {
                return '<li><input type="checkbox" id="c-' + esc(o.id) + '" data-outil="' + esc(o.id) + '"' + (coches[o.id] ? " checked" : "") + '><label for="c-' + esc(o.id) + '">' + esc(o.titre) + "</label> " +
                  '<a href="#/outils/outil/' + esc(o.id) + '">ouvrir la fiche<span class="sr-only"> ' + esc(o.titre) + "</span></a></li>";
              }).join("") + "</ul>" : "<p>Aucun outil pour cette modalité.</p>") +
              '<p><a href="#/outils/phase/' + esc(ph.id) + '">Voir la phase et ses auteurs</a></p></div></details>';
          }).join("");
          document.getElementById("avancement-texte").textContent = "Avancement : " + faits + " outil" + (faits > 1 ? "s" : "") + " sur " + total;
          var pct = total ? Math.round(faits / total * 100) : 0, pr = document.getElementById("avancement");
          pr.setAttribute("aria-valuenow", pct); pr.setAttribute("aria-valuetext", faits + " outils sur " + total); pr.firstChild.style.width = pct + "%";
        };
        document.querySelectorAll('input[name="modalite"]').forEach(function (r) {
          r.addEventListener("change", function () { var e = lireParcours(); e.modalite = r.value; ecrireParcours(e); dessiner(); annoncer("Modalité : " + (r.value || "toutes")); });
        });
        cont.addEventListener("change", function (ev) {
          var id = ev.target.getAttribute("data-outil"); if (!id) return;
          var e = lireParcours(); e.coches = e.coches || {}; e.coches[id] = ev.target.checked; ecrireParcours(e);
          var ouverts = [].map.call(cont.querySelectorAll("details"), function (d) { return d.open; });
          dessiner();
          [].forEach.call(cont.querySelectorAll("details"), function (d, i) { d.open = ouverts[i]; });
          var cb = document.getElementById("c-" + id); if (cb) cb.focus();
          annoncer(document.getElementById("avancement-texte").textContent);
        });
        document.getElementById("raz-parcours").addEventListener("click", function () {
          var e = lireParcours(); e.coches = {}; ecrireParcours(e); dessiner(); annoncer("Toutes les cases sont décochées.");
        });
        dessiner();
      }
    };
  }

  /* ---------- À compléter (liste automatique) ---------- */
  function pageACompleter() {
    var citations = [], refs = [];
    AUTEURS.forEach(function (a) {
      a.apports.forEach(function (ap) {
        if (ap.alertes.length) citations.push({ a: a, ap: ap });
      });
    });
    var dates = AUTEURS.filter(function (a) { return a.datesAVerifier; });
    BIBLIO.forEach(function (b) { if (b.statut !== "complete") refs.push(b); });
    var sansAuteur = OUTILS.filter(function (o) { return o.sansAuteurVerifie; });
    var besoins = OUTILS.filter(function (o) { return o.besoinRecherche; });
    var html = filAriane([["Accueil", "#/"], ["À compléter", ""]]) +
      "<h1>À compléter</h1><p class=\"chapo\">Cette page se met à jour seule à chaque régénération des données. Elle relie la Boîte à outils à la Recherche.</p>" +
      '<nav aria-label="Rubriques de la page"><ul class="sous-nav"><li><a href="#ac-alertes">Alertes (' + citations.length + ')</a></li><li><a href="#ac-dates">Dates (' + dates.length +
      ')</a></li><li><a href="#ac-biblio">Références (' + refs.length + ')</a></li><li><a href="#ac-outils">Outils sans auteur vérifié (' + sansAuteur.length + ')</a></li><li><a href="#ac-besoins">Besoins des outils (' + besoins.length + ")</a></li></ul></nav>" +
      '<section><h2 id="ac-alertes" tabindex="-1">Apports avec une alerte (' + citations.length + ')</h2><div class="tableau-defilant"><table><thead><tr><th scope="col">Auteur</th><th scope="col">Alertes</th><th scope="col">Statut de la citation</th></tr></thead><tbody>' +
      citations.map(function (x) {
        return '<tr><th scope="row"><a href="#/recherche/auteur/' + esc(x.a.id) + '">' + esc(nomAuteur(x.a)) + "</a></th><td>" + esc(x.ap.alertes.join(", ")) + "</td><td>" + esc((x.ap.citation || {}).statut || "—") + "</td></tr>";
      }).join("") + "</tbody></table></div></section>" +
      '<section><h2 id="ac-dates" tabindex="-1">Dates d\'auteurs à vérifier (' + dates.length + ")</h2><ul>" + dates.map(function (a) {
        return '<li><a href="#/recherche/auteur/' + esc(a.id) + '">' + esc(nomAuteur(a)) + "</a> : " + esc(a.dates) + "</li>";
      }).join("") + "</ul></section>" +
      '<section><h2 id="ac-biblio" tabindex="-1">Références à compléter (' + refs.length + ")</h2><ul>" + refs.map(function (b) { return "<li>" + enrichir(b.texteAPA) + "</li>"; }).join("") + "</ul></section>" +
      '<section><h2 id="ac-outils" tabindex="-1">Outils sans auteur vérifié A ou B (' + sansAuteur.length + ')</h2><ul class="cartes">' + sansAuteur.map(function (o) { return carteOutil(o, 3); }).join("") + "</ul></section>" +
      '<section><h2 id="ac-besoins" tabindex="-1">Besoins remontés par les outils (' + besoins.length + ")</h2><ul>" + besoins.map(function (o) {
        return '<li><a href="#/outils/outil/' + esc(o.id) + '">' + esc(o.titre) + "</a> : " + enrichir(o.besoinRecherche) + "</li>";
      }).join("") + "</ul></section>";
    return {
      titre: "À compléter", html: html, apres: function () {
        main.querySelectorAll('.sous-nav a[href^="#ac-"]').forEach(function (l) {
          l.addEventListener("click", function (e) { e.preventDefault(); var c = document.getElementById(l.getAttribute("href").slice(1)); c.scrollIntoView(); c.focus(); });
        });
      }
    };
  }

  /* ---------- À propos ---------- */
  function pageAPropos() {
    var metas = ["auteurs", "phases", "etiquettes", "concepts", "bibliographie", "outils", "cours", "sources_outils"].map(function (k) {
      var m = (D[k] || {}).meta || {};
      return "<tr><th scope=\"row\">" + esc(k) + "</th><td>" + esc(m.source || "") + "</td><td>" + esc(m.genereLe || "") + "</td><td>" + esc(m.nombre != null ? m.nombre : items(k).length) + "</td></tr>";
    }).join("");
    var html = filAriane([["Accueil", "#/"], ["À propos", ""]]) + "<h1>À propos</h1>" +
      '<section><h2>Lire les niveaux de fiabilité</h2><p class="badges">' + badgeFiab("A") + badgeFiab("B") + badgeFiab("C") + "</p>" +
      "<p>Les niveaux A, B et C viennent de la base, sans retouche. Le statut d'une citation est recopié mot pour mot : " +
      badgeCitation("VERBATIM_VERIFIEE") + " " + badgeCitation("À VÉRIFIER") + "</p>" +
      "<p>Les mentions « [année à vérifier] », « p. [vide] » ou « (fichier v4, non revérifiée) » sont affichées telles quelles. " +
      "Une alerte <span class=\"badge badge-alerte\">citation à vérifier</span> signale qu'il ne faut pas reprendre l'élément sans contrôle.</p>" +
      '<p>Les passages marqués <span class="badge badge-proposition">Proposition à valider</span> ne viennent d\'aucune source : ils restent à confirmer.</p></section>' +
      '<section><h2>Provenance des données</h2><div class="tableau-defilant"><table><caption>Fichiers lus par le site</caption><thead><tr><th scope="col">Fichier</th><th scope="col">Source</th><th scope="col">Généré le</th><th scope="col">Entrées</th></tr></thead><tbody>' + metas + "</tbody></table></div></section>" +
      '<section><h2>Accessibilité</h2><p>Objectif : conformité RGAA 4.1 et WCAG 2.2 niveau AA. Un contrôle automatique (axe-core) est fait à chaque version du site ; ' +
      "l'audit RGAA complet, avec lecteur d'écran, reste à faire avant la mise en ligne publique. Voir la <a href=\"#/accessibilite\">déclaration d'accessibilité</a>.</p></section>" +
      '<section><h2>Mise à jour</h2><p>Le site ne contient aucune donnée écrite à la main. Après chaque lot de vérification, les classeurs Excel sont convertis ' +
      "(<code>convertir_excel.py</code>), puis le site est reconstruit (<code>construire_site.py</code>) : fiches, compteurs, page « À compléter » et gabarits suivent.</p></section>";
    return { titre: "À propos", html: html };
  }

  /* ---------- Pages de service ---------- */
  function pageAccessibilite() {
    var html = filAriane([["Accueil", "#/"], ["Accessibilité", ""]]) + "<h1>Déclaration d'accessibilité</h1>" +
      "<p>Audrey Brun s'engage à rendre le site Audragogie accessible, conformément à l'article 47 de la loi n° 2005-102 du 11 février 2005. " +
      "Cette déclaration s'applique au site Audragogie (audreybrun-bit.github.io/audragogie).</p>" +
      "<h2>État de conformité</h2><p>Le site est <strong>non conforme</strong> au référentiel général d'amélioration de l'accessibilité (RGAA 4.1.2) : " +
      "l'audit complet n'a pas encore été réalisé. Cette mention changera après l'audit.</p>" +
      "<h2>Contrôles déjà faits</h2><ul>" +
      "<li>Contrôle automatique avec axe-core (règles WCAG 2.0, 2.1 et 2.2, niveaux A et AA, et bonnes pratiques) sur 17 vues : aucune erreur, à chaque nouvelle version du site.</li>" +
      "<li>Affichage sans défilement horizontal à 320 px de large (RGAA 10.11) sur les mêmes vues.</li>" +
      "<li>Navigation complète au clavier, lien d'évitement, focus visible à double anneau, titre de page propre à chaque vue.</li>" +
      "<li>Nombre de résultats annoncé aux lecteurs d'écran après chaque filtre.</li>" +
      "<li>Couleurs : contrastes de 4,5:1 au moins pour le texte ; aucune information portée par la couleur seule (texte, forme et pictogramme sur chaque badge).</li></ul>" +
      "<h2>Reste à faire</h2><ul><li>Audit RGAA complet des 106 critères sur un échantillon de pages.</li><li>Tests avec les lecteurs d'écran NVDA (Windows) et VoiceOver (macOS, iOS).</li>" +
      "<li>Vérifier l'accessibilité des gabarits Word téléchargeables.</li></ul>" +
      "<h2>Établissement de cette déclaration</h2><p>Déclaration établie le 17/12/2026. Technologies utilisées : HTML5, CSS, JavaScript. " +
      "Environnement de test : Google Chrome sous Linux, avec axe-core 4.14.</p>" +
      "<h2>Signaler un défaut</h2><p>Si un contenu vous est inaccessible, écrivez à l'autrice par la page contact de son " +
      '<a href="https://audreybrun-bit.github.io/contact.html">portfolio</a>, ou ouvrez un ticket sur le ' +
      '<a href="https://github.com/audreybrun-bit/audragogie/issues">dépôt GitHub du site</a>. Vous recevrez une version accessible du contenu.</p>' +
      "<h2>Voies de recours</h2><p>Si vous n'obtenez pas de réponse, vous pouvez saisir le Défenseur des droits : " +
      '<a href="https://formulaire.defenseurdesdroits.fr/">formulaire en ligne</a>, ou courrier gratuit, sans timbre, à Défenseur des droits, Libre réponse 71120, 75342 Paris CEDEX 07.</p>';
    return { titre: "Déclaration d'accessibilité", html: html };
  }

  function pageMentions() {
    var html = filAriane([["Accueil", "#/"], ["Mentions légales", ""]]) + "<h1>Mentions légales</h1>" +
      "<h2>Édition</h2><p>Site personnel et non commercial édité par Audrey Brun, dans le cadre du Master 2 Ingénierie pédagogique multimodale. " +
      'Contact : page contact du <a href="https://audreybrun-bit.github.io/contact.html">portfolio</a>.</p>' +
      "<h2>Hébergement</h2><p>GitHub Pages, service de GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.</p>" +
      "<h2>Données personnelles</h2><p>Le site ne dépose aucun cookie, ne contient aucun outil de mesure d'audience et n'envoie aucune donnée. " +
      "Les coches du parcours projet sont enregistrées uniquement dans votre navigateur (stockage local) ; le bouton « Tout décocher » les efface. " +
      "La police de caractères est hébergée avec le site : aucun appel à un service tiers. L'hébergeur peut conserver des journaux techniques de connexion.</p>" +
      "<h2>Contenus et droits</h2><p>Les fiches résument et citent des travaux publiés, avec leur référence APA 7, dans le cadre de l'exception de courte citation " +
      "(article L122-5 du Code de la propriété intellectuelle). Les citations dont le statut n'est pas « vérifiée » sont signalées comme telles et ne doivent pas être reprises sans contrôle. " +
      "La police Plus Jakarta Sans est diffusée sous licence SIL Open Font License 1.1.</p>";
    return { titre: "Mentions légales", html: html };
  }

  function pagePlan() {
    var l = function (h, t) { return '<li><a href="' + h + '">' + esc(t) + "</a></li>"; };
    var html = filAriane([["Accueil", "#/"], ["Plan du site", ""]]) + '<h1>Plan du site</h1><div class="plan-site grille-2">' +
      "<section><h2>Recherche</h2><ul>" + l("#/recherche/auteurs", "Auteurs") + l("#/recherche/concepts", "Concepts") + l("#/recherche/themes", "Thèmes") + l("#/recherche/bibliographie", "Bibliographie APA 7") + "</ul>" +
      "<h2>Projet</h2><ul>" + l("#/", "Accueil") + l("#/parcours", "Parcours projet") + l("#/a-completer", "À compléter") + l("#/a-propos", "À propos et règles de fiabilité") +
      l("#/accessibilite", "Déclaration d'accessibilité") + l("#/mentions-legales", "Mentions légales") + "</ul></section>" +
      "<section><h2>Boîte à outils, par phase</h2><ul>" + l("#/outils", "Tous les outils") + PHASES.map(function (ph) {
        return '<li><a href="#/outils/phase/' + esc(ph.id) + '">' + esc(libPhase(ph.id)) + "</a><ul>" + ph.outils.map(function (x) { return outilParId[x]; }).filter(Boolean).map(function (o) {
          return l("#/outils/outil/" + o.id, o.titre); }).join("") + "</ul></li>";
      }).join("") + "</ul></section></div>";
    return { titre: "Plan du site", html: html };
  }

  /* ---------- Recherche globale ---------- */
  function pageChercher(p) {
    var q = norm(p.q || "").trim();
    var mots = q ? q.split(/\s+/) : [];
    var ok = function (txt) { var t = norm(txt); return mots.length && mots.every(function (m) { return t.indexOf(m) >= 0; }); };
    var auts = AUTEURS.filter(function (a) { return ok([a.nom, a.prenom, a.discipline].concat(a.apports.map(function (ap) { return ap.apportPrincipal + " " + ap.motsCles.join(" ") + " " + ap.concepts.join(" "); })).join(" ")); });
    var cpts = CONCEPTS.filter(function (c) { return ok(c.libelle); });
    var outs = OUTILS.filter(function (o) { return ok(o.titre + " " + o.objectif + " " + o.auteursNoms.join(" ")); });
    var refs = REFS.filter(function (r) { return ok(r.intitule + " " + r.editeur + " " + r.type); });
    var total = auts.length + cpts.length + outs.length + refs.length;
    var html = filAriane([["Accueil", "#/"], ["Résultats de recherche", ""]]) +
      "<h1>Résultats pour « " + esc(p.q || "") + " »</h1><p class=\"compteur\">" + pluriel(total, "résultat") + "</p>" +
      '<div class="grille-2">' +
      "<section><h2>Auteurs (" + auts.length + ")</h2><ul>" + auts.map(function (a) { return '<li><a href="#/recherche/auteur/' + esc(a.id) + '">' + esc(nomAuteur(a)) + "</a></li>"; }).join("") + "</ul></section>" +
      "<section><h2>Outils (" + outs.length + ")</h2><ul>" + outs.map(function (o) { return '<li><a href="#/outils/outil/' + esc(o.id) + '">' + esc(o.titre) + "</a></li>"; }).join("") + "</ul></section>" +
      "<section><h2>Concepts (" + cpts.length + ")</h2><ul>" + cpts.map(function (c) { return '<li><a href="#/recherche/concepts?q=' + encodeURIComponent(c.libelle) + '">' + esc(c.libelle) + "</a></li>"; }).join("") + "</ul></section>" +
      (refs.length ? "<section><h2>Référentiels (" + refs.length + ")</h2><ul>" + refs.map(function (r) { return '<li><a href="#/recherche/referentiels">' + esc(r.intitule) + "</a></li>"; }).join("") + "</ul></section>" : "") + "</div>";
    return { titre: "Résultats de recherche", html: html, apres: function () { annoncer(pluriel(total, "résultat")); } };
  }

  function pageIntrouvable() {
    return { titre: "Page introuvable", html: "<h1>Page introuvable</h1><p>Cette fiche n'existe pas ou plus dans les données. <a href=\"#/\">Retour à l'accueil</a></p>" };
  }

  /* ---------- Démarrage ---------- */
  document.getElementById("form-recherche-globale").addEventListener("submit", function (e) {
    e.preventDefault();
    location.hash = "#/chercher?q=" + encodeURIComponent(document.getElementById("q-globale").value.trim());
  });
  /* Menu replié sur petit écran (bouton de divulgation) */
  var bm = document.getElementById("bouton-menu"), menu = document.getElementById("menu-principal");
  function fermerMenu() { if (bm) { bm.setAttribute("aria-expanded", "false"); menu.classList.remove("ouvert"); } }
  if (bm) {
    bm.addEventListener("click", function () {
      var ouvert = bm.getAttribute("aria-expanded") !== "true";
      bm.setAttribute("aria-expanded", ouvert ? "true" : "false");
      menu.classList.toggle("ouvert", ouvert);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && bm.getAttribute("aria-expanded") === "true") { fermerMenu(); bm.focus(); }
    });
  }
  var ma = (D.auteurs || {}).meta || {};
  document.getElementById("pied-donnees").textContent = "Données mises à jour le " + dateFr(ma.genereLe) + " par " + (ma.script || "le script de conversion") +
    " depuis Base_auteurs.xlsx et Outils.xlsx.";
  (function effets() {
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
    var entete = document.querySelector(".entete");
    var barre = document.createElement("div"); barre.className = "barre-lecture"; barre.setAttribute("aria-hidden", "true"); barre.innerHTML = "<span></span>";
    document.body.appendChild(barre);
    var haut = document.createElement("button"); haut.type = "button"; haut.className = "haut-de-page"; haut.setAttribute("aria-label", "Retour en haut de la page");
    haut.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 15l7-7 7 7"/></svg>';
    document.body.appendChild(haut);
    haut.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduit.matches ? "auto" : "smooth" }); main.focus({ preventScroll: true }); });
    var attente = false;
    function maj() {
      var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      barre.firstChild.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
      entete.classList.toggle("defile", y > 8);
      haut.classList.toggle("visible", y > 900);
      attente = false;
    }
    window.addEventListener("scroll", function () { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
    window.addEventListener("hashchange", function () { setTimeout(maj, 0); });
    maj();
  })();
  window.addEventListener("hashchange", router);
  router();
})();
