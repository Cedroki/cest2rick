(() => {
  const DATA = window.SITE_DATA;
  const LANG = window.LANG, T = window.T, EN = LANG === "en";
  const app = document.getElementById("app");
  const films = DATA.films;
  const reviewed = films.filter(f => f.reviews.length);
  const bySlug = Object.fromEntries(films.map(f => [f.slug, f]));
  const byKey = Object.fromEntries(films.map(f => [f.key, f]));
  const directors = DATA.lists.filter(l => l.director);
  const otherLists = DATA.lists.filter(l => !l.director);

  // Filtres de la page Critiques, conservés entre deux navigations
  const filters = { q: "", min: "0", decade: "", verdict: "", theater: false, written: true, sort: "recent" };

  /* ---------- Utilitaires ---------- */
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

  const stars = r => {
    if (r == null) return "";
    const full = Math.floor(r), half = r % 1 >= .5;
    return `<span class="stars" title="${r}/5">${"★".repeat(full)}${half ? "½" : ""}</span>`;
  };

  const fmtDate = d => d ? new Date(d + "T12:00:00").toLocaleDateString(EN ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";

  const paragraphs = text => text.split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");

  // Un film de liste : la fiche si le film est vu, sinon une carte neutre
  const listFilm = key => byKey[key] || { key, title: key.replace(/ \(\d{4}\)$/, ""), year: (key.match(/\((\d{4})\)$/) || [])[1] || "" };

  const poster = (f, big = false) => f.poster ? `
    <div class="poster has-img${big ? " big" : ""}"><img src="${esc(f.poster)}" alt="${T("Affiche de", "Poster of")} ${esc(f.title)}" loading="lazy"></div>` : `
    <div class="poster${big ? " big" : ""}" style="--h:${hue(f.title)}">
      <span class="p-year">${esc(f.year)}</span>
      <span class="p-title">${esc(f.title)}</span>
    </div>`;

  const VERDICTS = {
    "Chef-d'œuvre": "#b3122e", "Claque": "#d9480f", "Choc": "#6741d9", "Coup de cœur": "#c2255c",
    "À voir en salle": "#1c7ed6", "Solide": "#2f9e44", "Sympa": "#0c8599", "Plaisir coupable": "#e67700",
    "Mitigé": "#868e96", "Perplexe": "#5c5f66", "Déception": "#495057", "Raté": "#212529",
  };
  // Noms des verdicts en anglais (les clés restent en français dans les données)
  const VERDICTS_EN = {
    "Chef-d'œuvre": "Masterpiece", "Claque": "Knockout", "Choc": "Shock", "Coup de cœur": "Favourite",
    "À voir en salle": "Big-screen must", "Solide": "Solid", "Sympa": "Enjoyable", "Plaisir coupable": "Guilty pleasure",
    "Mitigé": "Mixed", "Perplexe": "Puzzled", "Déception": "Letdown", "Raté": "Miss",
  };
  const vName = v => EN ? VERDICTS_EN[v] || v : v;
  const verdict = (v, big = false) => v ? `<span class="verdict${big ? " big" : ""}" style="--vc:${VERDICTS[v] || "#868e96"}">${esc(vName(v))}</span>` : "";
  const AXES = [
    ["real", T("Mise en scène", "Directing")], ["image", T("Image & effets", "Visuals & effects")], ["son", T("Musique & son", "Music & sound")],
    ["jeu", T("Interprétation", "Acting")], ["histoire", T("Scénario & rythme", "Story & pacing")], ["emotion", T("Émotion", "Emotion")],
    ["salle", T("L'expérience en salle", "The theater experience")],
  ];
  // Critique dans la langue du site : traduction anglaise si elle existe, sinon le texte original
  const tr = r => {
    if (!EN || !r.en) return r;
    return { ...r, text: r.en.t || r.text, s: r.s && { ...r.s, ...(r.en.s || {}) } };
  };

  const card = f => `
    <a class="card" href="#/film/${f.slug}">
      ${poster(f)}
      <div class="meta">
        <div class="t">${esc(f.title)}</div>
        <div class="s"><span>${esc(f.year)}</span>${stars(f.rating)}</div>
        ${f.verdict ? `<div class="cv" style="--vc:${VERDICTS[f.verdict]}">${esc(vName(f.verdict))}</div>` : ""}
      </div>
    </a>`;

  /* ---------- Bulles des réalisateurs ---------- */
  const bubble = l => {
    const d = l.director;
    const tiles = l.films.map((key, i) => {
      const f = listFilm(key);
      const inner = `<span class="rank">${i + 1}</span>${poster(f)}<div class="tile-s">${stars(f.rating) || "<span class='unseen'>—</span>"}</div>`;
      return f.slug ? `<a class="tile" style="--i:${i}" href="#/film/${f.slug}" title="${esc(f.title)}">${inner}</a>` : `<div class="tile" style="--i:${i}" title="${esc(f.title)} (${T("pas encore vu", "not seen yet")})">${inner}</div>`;
    }).join("");
    return `
      <div class="dir" data-slug="${l.slug}">
        <a class="bubble" href="#/classement/${l.slug}"><img src="${esc(d.photo)}" alt="${esc(d.name)}" loading="lazy"></a>
        <div class="dir-name">${esc(d.name)}</div>
        <div class="dir-panel" role="dialog" aria-label="${T("Classement", "Ranking")} ${esc(d.name)}">
          <a class="panel-head" href="#/classement/${l.slug}">
            <img src="${esc(d.photo)}" alt="">
            <div><b>${esc(d.name)}</b><span>${l.films.length} ${T("films classés · voir le classement →", "ranked films · see the ranking →")}</span></div>
          </a>
          <div class="tiles">${tiles}</div>
        </div>
      </div>`;
  };

  function bindBubbles() {
    const hoverable = matchMedia("(hover: hover)").matches;
    document.querySelectorAll(".dir").forEach(dir => {
      let timer;
      const open = () => {
        document.querySelectorAll(".dir.open").forEach(o => o !== dir && o.classList.remove("open"));
        dir.classList.add("open");
        placePanel(dir);
      };
      const close = () => dir.classList.remove("open");
      if (hoverable) {
        dir.addEventListener("mouseenter", () => { clearTimeout(timer); timer = setTimeout(open, 90); });
        dir.addEventListener("mouseleave", () => { clearTimeout(timer); timer = setTimeout(close, 160); });
      }
      // Tactile : 1er appui ouvre la bulle, 2e appui ouvre le classement
      dir.querySelector(".bubble").addEventListener("click", e => {
        if (!dir.classList.contains("open")) { e.preventDefault(); open(); }
      });
    });
  }

  // Centre le panneau sur la bulle sans le laisser sortir de l'écran (le panneau est en position fixe)
  function placePanel(dir) {
    const panel = dir.querySelector(".dir-panel");
    const b = dir.querySelector(".bubble").getBoundingClientRect();
    const w = panel.offsetWidth, h = panel.offsetHeight, m = 12;
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const left = Math.min(Math.max(cx - w / 2, m), innerWidth - w - m);
    const top = Math.min(Math.max(cy - h / 2, 70), innerHeight - h - m);
    panel.style.left = `${left}px`;  // position: fixed => coordonnées de l'écran
    panel.style.top = `${top}px`;
    // point de départ de l'animation = centre de la bulle
    panel.style.setProperty("--ox", `${cx - left}px`);
    panel.style.setProperty("--oy", `${cy - top}px`);
  }

  document.addEventListener("click", e => {
    if (!e.target.closest(".dir")) document.querySelectorAll(".dir.open").forEach(o => o.classList.remove("open"));
  });
  addEventListener("scroll", () => document.querySelectorAll(".dir.open").forEach(o => o.classList.remove("open")), { passive: true });

  /* ---------- Pages ---------- */
  // Critique « À la une » de l'accueil : slug de la page du film (#/film/<slug>)
  const A_LA_UNE = "dune-part-three-2026";

  // Bandeau d'actualité « À l'affiche » : une image coupée en deux, un film par moitié (null = pas de bandeau)
  // Image composée par scripts/make_affiche.py
  const A_L_AFFICHE = { image: "assets/affiche/doomsday-dune-3.jpg?v=1", films: ["avengers-doomsday-2026", "dune-part-three-2026"] };

  function affiche() {
    const duo = A_L_AFFICHE ? A_L_AFFICHE.films.map(x => bySlug[x]) : [];
    if (duo.length !== 2 || !duo.every(Boolean)) return "";
    return `
      <section class="affiche" aria-label="${T("À l'affiche", "Now showing")}">
        <img src="${esc(A_L_AFFICHE.image)}" alt="">
        <span class="affiche-tag">${T("À l'affiche", "Now showing")}</span>
        ${duo.map((f, i) => `
        <a class="affiche-half ${i ? "right" : "left"}" href="#/film/${f.slug}">
          <span class="affiche-txt">
            <b>${esc(f.title)}</b>
            ${stars(f.rating)}
            <span class="affiche-go">${T("Lire la critique →", "Read the review →")}</span>
          </span>
        </a>`).join("")}
      </section>`;
  }

  function home() {
    const une = bySlug[A_LA_UNE];
    const last = reviewed.find(f => f !== une) || reviewed[0];
    const favs = reviewed.filter(f => f.rating === 5).slice(0, 14);
    const s = DATA.stats;
    setTimeout(bindBubbles);
    const art = ARTICLES[0];
    // Carte d'une critique mise en avant (à la une / dernière), même format pour les deux
    const feat = (f, label) => {
      const sum = tr(f.reviews.find(r => r.s) || {}).s;
      const txt = sum ? sum.b : tr(f.reviews[0]).text.replace(/\s+/g, " ").trim();
      return `
      <a class="feat" href="#/film/${f.slug}">
        <div class="label">${label}</div>
        ${poster(f, true)}
        <div class="feat-txt">
          <h2>${esc(f.title)}</h2>
          <div class="feat-meta">${esc(f.year)} ${verdict(f.verdict)}</div>
          <div class="feat-stars">${stars(f.rating)}</div>
          <p>${T("« ", "“")}${esc(txt.length > 160 ? txt.slice(0, 160) + "…" : txt)}${T(" »", "”")}</p>
        </div>
      </a>`;
    };
    return `
      ${affiche()}
      ${art ? `
      <a class="une une-art" href="#/article/${art.slug}">
        <img src="${esc(art.cover)}" alt="">
        <div class="une-txt">
          <div class="label">Article · ${esc(art.kicker)}</div>
          <h1>${esc(art.title)}</h1>
          <p>${esc(art.subtitle)}</p>
          <span class="btn">${T("Lire l'article", "Read the article")}</span>
        </div>
      </a>` : ""}
      <div class="feats">
        ${une ? feat(une, T("À la une", "Featured")) : ""}
        ${feat(last, T("Dernière critique", "Latest review"))}
      </div>
      <p class="statline"><b>${s.watched}</b> ${T("films vus", "films watched")} · <b>${s.reviews}</b> ${T("critiques", "reviews")} · <b>${s.theater}</b> ${T("en salle", "in theaters")}</p>

      <section class="section">
        <div class="section-head">${T("<h2>Dernières <em>critiques</em></h2>", "<h2>Latest <em>reviews</em></h2>")}<a href="#/critiques">${T("Tout voir →", "See all →")}</a></div>
        <div class="row">${reviewed.slice(0, 14).map(card).join("")}</div>
      </section>

      <section class="section">
        <div class="section-head">${T("<h2>Mes <em>réalisateurs</em></h2>", "<h2>My <em>directors</em></h2>")}<a href="#/classements">${T("Tous les classements →", "All rankings →")}</a></div>
        <p class="hint">${T("Survoler une bulle pour voir le classement.", "Hover over a bubble to see the ranking.")}</p>
        <div class="dirs">${directors.map(bubble).join("")}</div>
      </section>

      ${favs.length ? `
      <section class="section">
        <div class="section-head">${T("<h2>Chefs-<em>d'œuvre</em></h2>", "<h2>Master<em>pieces</em></h2>")}<a href="#/critiques?5">${T("Tout voir →", "See all →")}</a></div>
        <div class="row">${favs.map(card).join("")}</div>
      </section>` : ""}`;
  }

  function critiques(query) {
    if (query === "5") Object.assign(filters, { min: "5", theater: false, written: false });
    if (query === "salle") Object.assign(filters, { min: "0", theater: true, written: false, verdict: "" });
    const decades = [...new Set(films.map(f => Math.floor(f.year / 10) * 10))].filter(Boolean).sort((a, b) => b - a);
    setTimeout(bindFilters);
    return `
      <h1 class="page-title">${T("Les critiques", "Reviews")}</h1>
      <p class="page-sub">${T("Toutes mes séances, de la plus récente à la plus ancienne.", "Every film I've watched, from newest to oldest.")}</p>
      <div class="toolbar">
        <input type="search" id="f-q" placeholder="${T("Rechercher un film…", "Search for a film…")}" value="${esc(filters.q)}">
        <select id="f-min">
          <option value="0">${T("Toutes les notes", "All ratings")}</option>
          ${[5, 4.5, 4, 3.5, 3].map(n => `<option value="${n}" ${filters.min == n ? "selected" : ""}>${n === 5 ? "★★★★★" : n + T("★ et plus", "★ and up")}</option>`).join("")}
        </select>
        <select id="f-decade">
          <option value="">${T("Toutes les décennies", "All decades")}</option>
          ${decades.map(d => `<option value="${d}" ${filters.decade == d ? "selected" : ""}>${T("Années " + d, d + "s")}</option>`).join("")}
        </select>
        <select id="f-verdict">
          <option value="">${T("Tous les verdicts", "All verdicts")}</option>
          ${Object.keys(VERDICTS).map(v => `<option value="${esc(v)}" ${filters.verdict === v ? "selected" : ""}>${esc(vName(v))}</option>`).join("")}
        </select>
        <select id="f-sort">
          <option value="recent">${T("Plus récentes", "Most recent")}</option>
          <option value="rating">${T("Mieux notées", "Highest rated")}</option>
          <option value="title">${T("Titre A→Z", "Title A→Z")}</option>
          <option value="year">${T("Année de sortie", "Release year")}</option>
        </select>
        <label class="chip"><input type="checkbox" id="f-written" ${filters.written ? "checked" : ""}> ${T("Avec critique", "With review")}</label>
        <label class="chip"><input type="checkbox" id="f-theater" ${filters.theater ? "checked" : ""}> ${T("Vu en salle", "Seen in theaters")}</label>
        <span class="count" id="f-count"></span>
      </div>
      <div class="grid" id="results"></div>`;
  }

  function bindFilters() {
    const $ = id => document.getElementById(id);
    $("f-sort").value = filters.sort;
    const update = () => {
      Object.assign(filters, {
        q: $("f-q").value, min: $("f-min").value, decade: $("f-decade").value, verdict: $("f-verdict").value,
        theater: $("f-theater").checked, written: $("f-written").checked, sort: $("f-sort").value,
      });
      const q = filters.q.trim().toLowerCase();
      let list = films.filter(f =>
        (!filters.written || f.reviews.length) &&
        (!q || f.title.toLowerCase().includes(q) || f.reviews.some(r => r.text.toLowerCase().includes(q) || (r.en && r.en.t && r.en.t.toLowerCase().includes(q)))) &&
        (f.rating ?? 0) >= +filters.min &&
        (!filters.decade || Math.floor(f.year / 10) * 10 == filters.decade) &&
        (!filters.verdict || f.verdict === filters.verdict) &&
        (!filters.theater || f.theater));
      const sorters = {
        recent: (a, b) => b.last.localeCompare(a.last),
        rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.last.localeCompare(a.last),
        title: (a, b) => a.title.localeCompare(b.title, LANG),
        year: (a, b) => b.year - a.year,
      };
      list = [...list].sort(sorters[filters.sort]);
      $("results").innerHTML = list.length ? list.map(card).join("") : `<p class="empty">${T("Aucun film ne correspond.", "No film matches.")}</p>`;
      $("f-count").textContent = `${list.length} film${list.length > 1 ? "s" : ""}`;
    };
    ["f-q", "f-min", "f-decade", "f-verdict", "f-sort", "f-theater", "f-written"].forEach(id => $(id).addEventListener("input", update));
    update();
  }

  function film(slug) {
    const f = bySlug[slug];
    if (!f) return notFound();
    const i = reviewed.indexOf(f);
    const newer = i > 0 ? reviewed[i - 1] : null, older = i >= 0 ? reviewed[i + 1] : null;
    const inLists = DATA.lists.map(l => ({ l, pos: l.films.indexOf(f.key) + 1 })).filter(x => x.pos);
    const many = f.reviews.length > 1;

    const structuredHtml = r0 => {
      const r = tr(r0);
      const s = r.s;
      if (!s) return `<div class="text">${paragraphs(r.text)}</div>`;
      const axes = AXES.filter(([k]) => s.a && s.a[k]);
      return `
        <div class="verdict-row">${verdict(s.v, true)}${stars(r.rating)}</div>
        <blockquote class="bref">${esc(s.b)}</blockquote>
        ${axes.length ? `<div class="axes">${axes.map(([k, label]) => `
          <div class="axis"><div class="axis-h">${label}</div><p>${esc(s.a[k])}</p></div>`).join("")}</div>` : ""}
        ${(s.p || s.m) ? `<div class="pm">
          ${s.p ? `<div class="plus"><h4>${T("On retient", "Highlights")}</h4><ul>${s.p.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
          ${s.m ? `<div class="moins"><h4>${T("On regrette", "Drawbacks")}</h4><ul>${s.m.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        </div>` : ""}
        <details class="origin"><summary>${T("Ma réaction à chaud, telle que je l'ai écrite", "My first reaction, as I wrote it")}</summary><div class="text small">${paragraphs(r.text)}</div></details>`;
    };
    const reviewsHtml = f.reviews.length ? f.reviews.map((r, n) => `
      <section class="entry${n ? " older" : ""}">
        ${many ? `<div class="entry-head">${n === 0 ? `<b>${T("Dernier visionnage", "Latest viewing")}</b> · ` : ""}${fmtDate(r.date)}${r.rewatch ? T(" · Revisionnage", " · Rewatch") : ""}</div>` : ""}
        ${structuredHtml(r)}
      </section>`).join("") : `<p class="no-review">${T("Pas encore de critique écrite pour ce film.", "No written review for this film yet.")}</p>`;

    return `
      <a class="back" href="#/critiques">${T("← Toutes les critiques", "← All reviews")}</a>
      ${f.still ? `<div class="still-banner"><img src="${esc(f.still)}" alt="${T("Plan de", "Still from")} ${esc(f.title)}"></div>` : ""}
      <article class="review${f.still ? " has-still" : ""}">
        <aside>
          ${poster(f, true)}
          <dl class="facts">
            <div><dt>${T("Sortie", "Released")}</dt><dd>${esc(f.year)}</dd></div>
            ${f.last ? `<div><dt>${T("Vu le", "Watched")}</dt><dd>${fmtDate(f.last)}</dd></div>` : ""}
            <div><dt>${T("Ma note", "My rating")}</dt><dd>${f.rating != null ? f.rating + " / 5" : "—"}</dd></div>
            ${many ? `<div><dt>${T("Critiques", "Reviews")}</dt><dd>${f.reviews.length}</dd></div>` : ""}
            ${inLists.map(x => `<div><dt><a href="#/classement/${x.l.slug}">${esc(x.l.director ? x.l.director.name : x.l.title)}</a></dt><dd>${T("n°", "#")} ${x.pos}</dd></div>`).join("")}
          </dl>
        </aside>
        <div>
          <h1>${esc(f.title)}</h1>
          <div class="sub">
            <span>${esc(f.year)}</span>
            ${f.theater ? `<span class="tag">● ${T("Vu en salle", "Seen in theaters")}</span>` : ""}
            ${!f.reviews.length ? stars(f.rating) : ""}
          </div>
          ${reviewsHtml}
          ${f.url ? `<div class="actions"><a class="btn ghost" href="${esc(f.url)}" target="_blank" rel="noopener">${T("Voir sur Letterboxd ↗", "View on Letterboxd ↗")}</a></div>` : ""}
          ${i >= 0 ? `<nav class="pager">
            ${newer ? `<a href="#/film/${newer.slug}"><small>${T("← Plus récente", "← Newer")}</small><b>${esc(newer.title)}</b></a>` : "<span></span>"}
            ${older ? `<a class="next" href="#/film/${older.slug}"><small>${T("Plus ancienne →", "Older →")}</small><b>${esc(older.title)}</b></a>` : "<span></span>"}
          </nav>` : ""}
        </div>
      </article>`;
  }

  const listCard = l => `
    <a class="list-card" href="#/classement/${l.slug}">
      <div class="stack">${l.films.slice(0, 3).map(k => poster(listFilm(k))).join("")}</div>
      <h3>${esc(l.title)}</h3>
      <p>${l.films.length} films · ${T("n° 1 :", "#1:")} ${esc(listFilm(l.films[0]).title)}</p>
    </a>`;

  function classements() {
    setTimeout(bindBubbles);
    return `
      <h1 class="page-title">${T("Les classements", "Rankings")}</h1>
      <p class="page-sub">${T("Survoler un réalisateur pour voir sa filmographie classée.", "Hover over a director to see their ranked filmography.")}</p>
      <div class="dirs">${directors.map(bubble).join("")}</div>
      <section class="section">
        <div class="section-head">${T("<h2>Sagas & <em>années</em></h2>", "<h2>Sagas & <em>years</em></h2>")}</div>
        <div class="lists">${otherLists.map(listCard).join("")}</div>
      </section>
      <p class="credits">${T("Photos des réalisateurs : Wikimedia Commons, crédits sur chaque classement.", "Director photos: Wikimedia Commons, credits on each ranking.")}</p>`;
  }

  function classement(slug) {
    const l = DATA.lists.find(x => x.slug === slug);
    if (!l) return notFound();
    const d = l.director;
    return `
      <a class="back" href="#/classements">${T("← Tous les classements", "← All rankings")}</a>
      ${d ? `
      <header class="dir-header">
        <img src="${esc(d.photo)}" alt="${esc(d.name)}">
        <div>
          <h1 class="page-title">${esc(d.name)}</h1>
          <p class="page-sub">${l.films.length} ${T("films, du meilleur au moins bon", "films, from best to least good")}</p>
        </div>
      </header>` : `
      <h1 class="page-title">${esc(l.title)}</h1>
      <p class="page-sub">${esc(l.description || `${l.films.length} films`)}</p>`}
      <ol class="ranking">
        ${l.films.map((key, n) => {
          const f = listFilm(key);
          const inner = `
            <div class="thumb"><span class="n">${n + 1}</span>${poster(f)}</div>
            <div class="ft">${esc(f.title)}</div>
            <div class="fy">${esc(f.year)}${f.rating != null ? " · " + stars(f.rating) : T(" · pas encore vu", " · not seen yet")}</div>`;
          return `<li>${f.slug ? `<a class="item" href="#/film/${f.slug}">${inner}</a>` : `<div class="item">${inner}</div>`}</li>`;
        }).join("")}
      </ol>
      ${d ? `<p class="credits">${T("Photo :", "Photo:")} ${esc(d.credit)} · ${esc(d.license)} · <a href="${esc(d.source)}" target="_blank" rel="noopener">Wikimedia Commons</a></p>` : ""}`;
  }

  function about() {
    return `
      <h1 class="page-title">${T("À propos", "About")}</h1>
      <div class="prose">
        <p>${T(`Je m'appelle Cédric, et ce site est mon carnet de cinéma : ${DATA.stats.watched} films vus,
        ${DATA.stats.reviews} critiques écrites, dont ${DATA.stats.theater} films vus en salle.`,
        `My name is Cédric, and this site is my film diary: ${DATA.stats.watched} films watched,
        ${DATA.stats.reviews} reviews written, and ${DATA.stats.theater} films seen in theaters.`)}</p>
        <p><em>Texte à compléter : ton parcours, ta ligne éditoriale, ce que tu cherches dans un film,
        et ton projet de couverture du Festival de Cannes.</em></p>
        <p><a class="btn ghost" href="https://letterboxd.com/cest2rick/" target="_blank" rel="noopener">${T("Mon profil Letterboxd ↗", "My Letterboxd profile ↗")}</a></p>
      </div>`;
  }

  /* ---------- Inscription par email (Brevo) ---------- */
  // Adresse du formulaire Brevo : réglée dans index.html (window.BREVO_FORM). Vide = inscription masquée, rien de bloqué.
  const BREVO_FORM = window.BREVO_FORM || "";
  const SUB_KEY = "c2r-inscrit";
  const isSub = () => { try { return localStorage.getItem(SUB_KEY) === "1"; } catch { return false; } };
  const setSub = () => { try { localStorage.setItem(SUB_KEY, "1"); } catch { /* navigation privée */ } };
  const locked = a => a.reserve && BREVO_FORM && !isSub();

  const subscribeBox = gate => `
    <form class="sub${gate ? " sub-gate" : ""}" novalidate>
      <div class="label">${gate ? T("Réservé aux inscrits", "Subscribers only") : "Newsletter"}</div>
      <h3>${gate ? T("S'inscrire pour lire la suite", "Subscribe to keep reading") : T("S'inscrire à la newsletter", "Subscribe to the newsletter")}</h3>
      <div class="sub-row">
        <input type="email" name="EMAIL" placeholder="${T("adresse@email.fr", "name@email.com")}" autocomplete="email" required aria-label="${T("Adresse email", "Email address")}">
        <input type="text" name="email_address_check" value="" tabindex="-1" autocomplete="off" class="sub-hp" aria-hidden="true">
        <input type="hidden" name="locale" value="${LANG}">
        <button class="btn" type="submit">${T("S'inscrire", "Subscribe")}</button>
      </div>
      <p class="sub-msg" role="status"></p>
      <p class="sub-note">${T("Confirmation par email. Désinscription en un clic.", "Confirmation by email. One-click unsubscribe.")}</p>
    </form>`;

  document.addEventListener("submit", async e => {
    const form = e.target.closest("form.sub");
    if (!form) return;
    e.preventDefault();
    const email = form.EMAIL.value.trim();
    const msg = form.querySelector(".sub-msg");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = T("Adresse email non valide.", "Invalid email address."); return; }
    form.querySelector("button").disabled = true;
    msg.textContent = T("Inscription en cours…", "Subscribing…");
    try {
      // Brevo ne renvoie pas de réponse lisible depuis un autre site : on envoie et on considère que c'est passé
      await fetch(BREVO_FORM, { method: "POST", mode: "no-cors", body: new FormData(form) });
      setSub();
      msg.textContent = T("Merci ! Un email de confirmation vient d'être envoyé.", "Thank you! A confirmation email is on its way.");
      if (form.classList.contains("sub-gate")) setTimeout(route, 1200);
      renderFooterSub();
    } catch {
      msg.textContent = T("L'inscription n'a pas pu être envoyée. Nouvel essai possible dans un instant.", "The subscription could not be sent. Please try again in a moment.");
      form.querySelector("button").disabled = false;
    }
  });

  function renderFooterSub() {
    const box = document.getElementById("sub-footer");
    if (!box || !BREVO_FORM) return;
    box.innerHTML = isSub() ? `<p class="sub-done">${T("Inscription à la newsletter active. Merci !", "Subscribed to the newsletter. Thank you!")}</p>` : subscribeBox(false);
  }

  /* ---------- Articles ---------- */
  const ARTICLES = window.ARTICLES || [];
  const articleCard = a => `
    <a class="article-card" href="#/article/${a.slug}">
      <div class="ac-img"><img src="${esc(a.cover)}" alt="" loading="lazy"></div>
      <div class="ac-body">
        <div class="label">${esc(a.kicker)}${locked(a) ? ` · <span class="lock">${T("Réservé aux inscrits", "Subscribers only")}</span>` : ""}</div>
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.subtitle)}</p>
        <span class="ac-meta">${fmtDate(a.date)} · ${a.minutes} ${T("min de lecture", "min read")}</span>
      </div>
    </a>`;

  function articles() {
    return `
      <h1 class="page-title">${T("Les articles", "Articles")}</h1>
      <p class="page-sub">${T("Des textes plus longs, pour prendre le temps de parler de cinéma.", "Longer pieces, taking the time to talk about cinema.")}</p>
      <div class="articles">${ARTICLES.map(articleCard).join("")}</div>`;
  }

  function article(slug) {
    const a = ARTICLES.find(x => x.slug === slug);
    if (!a) return notFound();
    setTimeout(() => a.mount && a.mount(app, { byKey, stars, verdict, esc }));
    const html = a.render({ byKey, stars, verdict, esc, poster, fmtDate });
    return locked(a) ? `<div class="gated"><div class="gated-content" aria-hidden="true">${html}</div>${subscribeBox(true)}</div>` : html;
  }

  const notFound = () => `<h1 class="page-title">${T("Bobine introuvable", "Reel not found")}</h1><p class="page-sub"><a class="btn" href="#/">${T("Retour à l'accueil", "Back to home")}</a></p>`;

  /* ---------- Routeur ---------- */
  function route() {
    const [path, query] = (location.hash.slice(1) || "/").split("?");
    const parts = path.split("/").filter(Boolean);
    const page = parts[0] || "home";
    const views = {
      home: () => home(),
      critiques: () => critiques(query),
      film: () => film(parts[1]),
      classements: () => classements(),
      classement: () => classement(parts[1]),
      "a-propos": () => about(),
      articles: () => articles(),
      article: () => article(parts[1]),
    };
    app.innerHTML = (views[page] || notFound)();
    const navKey = { film: "critiques", classement: "classements", article: "articles" }[page] || page;
    document.body.classList.toggle("is-article", page === "article");
    document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("active", a.dataset.nav === navKey));
    const f = page === "film" && bySlug[parts[1]];
    const art = page === "article" && ARTICLES.find(x => x.slug === parts[1]);
    document.title = f ? `${f.title} (${f.year}) — cest2rick` : art ? `${art.title} — cest2rick` : T("cest2rick — Carnet de critiques", "cest2rick — Film diary");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // En-tête, pied de page et bouton de langue (le reste suit LANG à chaque rendu)
  const NAV = { home: T("Accueil", "Home"), critiques: T("Critiques", "Reviews"), classements: T("Classements", "Rankings"),
                articles: T("Articles", "Articles"), "a-propos": T("À propos", "About") };
  document.querySelectorAll("[data-nav]").forEach(a => { a.textContent = NAV[a.dataset.nav] || a.textContent; });
  const foot = document.querySelector(".site-footer > p");
  if (foot) foot.textContent = T("© cest2rick · Carnet de critiques de cinéma", "© cest2rick · Film review diary");
  const langBtn = document.getElementById("lang-btn");
  if (langBtn) {
    langBtn.textContent = EN ? "FR" : "EN";
    langBtn.setAttribute("aria-label", EN ? "Passer le site en français" : "Switch the site to English");
    langBtn.addEventListener("click", () => {
      try { localStorage.setItem("c2r-lang", EN ? "fr" : "en"); } catch { /* navigation privée */ }
      location.reload();
    });
  }

  addEventListener("hashchange", route);
  route();
  renderFooterSub();
})();
