(() => {
  const DATA = window.SITE_DATA;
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

  const fmtDate = d => d ? new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";

  const paragraphs = text => text.split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");

  // Un film de liste : la fiche si le film est vu, sinon une carte neutre
  const listFilm = key => byKey[key] || { key, title: key.replace(/ \(\d{4}\)$/, ""), year: (key.match(/\((\d{4})\)$/) || [])[1] || "" };

  const poster = (f, big = false) => f.poster ? `
    <div class="poster has-img${big ? " big" : ""}"><img src="${esc(f.poster)}" alt="Affiche de ${esc(f.title)}" loading="lazy"></div>` : `
    <div class="poster${big ? " big" : ""}" style="--h:${hue(f.title)}">
      <span class="p-year">${esc(f.year)}</span>
      <span class="p-title">${esc(f.title)}</span>
    </div>`;

  const VERDICTS = {
    "Chef-d'œuvre": "#b3122e", "Claque": "#d9480f", "Choc": "#6741d9", "Coup de cœur": "#c2255c",
    "À voir en salle": "#1c7ed6", "Solide": "#2f9e44", "Sympa": "#0c8599", "Plaisir coupable": "#e67700",
    "Mitigé": "#868e96", "Perplexe": "#5c5f66", "Déception": "#495057", "Raté": "#212529",
  };
  const verdict = (v, big = false) => v ? `<span class="verdict${big ? " big" : ""}" style="--vc:${VERDICTS[v] || "#868e96"}">${esc(v)}</span>` : "";
  const AXES = [
    ["real", "Mise en scène"], ["image", "Image & effets"], ["son", "Musique & son"],
    ["jeu", "Interprétation"], ["histoire", "Scénario & rythme"], ["emotion", "Émotion"],
    ["salle", "L'expérience en salle"],
  ];

  const card = f => `
    <a class="card" href="#/film/${f.slug}">
      ${poster(f)}
      <div class="meta">
        <div class="t">${esc(f.title)}</div>
        <div class="s"><span>${esc(f.year)}</span>${stars(f.rating)}</div>
        ${f.verdict ? `<div class="cv" style="--vc:${VERDICTS[f.verdict]}">${esc(f.verdict)}</div>` : ""}
      </div>
    </a>`;

  /* ---------- Bulles des réalisateurs ---------- */
  const bubble = l => {
    const d = l.director;
    const tiles = l.films.map((key, i) => {
      const f = listFilm(key);
      const inner = `<span class="rank">${i + 1}</span>${poster(f)}<div class="tile-s">${stars(f.rating) || "<span class='unseen'>—</span>"}</div>`;
      return f.slug ? `<a class="tile" style="--i:${i}" href="#/film/${f.slug}" title="${esc(f.title)}">${inner}</a>` : `<div class="tile" style="--i:${i}" title="${esc(f.title)} (pas encore vu)">${inner}</div>`;
    }).join("");
    return `
      <div class="dir" data-slug="${l.slug}">
        <a class="bubble" href="#/classement/${l.slug}"><img src="${esc(d.photo)}" alt="${esc(d.name)}" loading="lazy"></a>
        <div class="dir-name">${esc(d.name)}</div>
        <div class="dir-panel" role="dialog" aria-label="Classement ${esc(d.name)}">
          <a class="panel-head" href="#/classement/${l.slug}">
            <img src="${esc(d.photo)}" alt="">
            <div><b>${esc(d.name)}</b><span>${l.films.length} films classés · voir le classement →</span></div>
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

  function home() {
    const une = bySlug[A_LA_UNE];
    const last = reviewed.find(f => f !== une) || reviewed[0];
    const favs = reviewed.filter(f => f.rating === 5).slice(0, 14);
    const s = DATA.stats;
    setTimeout(bindBubbles);
    const art = ARTICLES[0];
    // Carte d'une critique mise en avant (à la une / dernière), même format pour les deux
    const feat = (f, label) => {
      const sum = (f.reviews.find(r => r.s) || {}).s;
      const txt = sum ? sum.b : f.reviews[0].text.replace(/\s+/g, " ").trim();
      return `
      <a class="feat" href="#/film/${f.slug}">
        <div class="label">${label}</div>
        ${poster(f, true)}
        <div class="feat-txt">
          <h2>${esc(f.title)}</h2>
          <div class="feat-meta">${esc(f.year)} ${verdict(f.verdict)}</div>
          <div class="feat-stars">${stars(f.rating)}</div>
          <p>« ${esc(txt.length > 160 ? txt.slice(0, 160) + "…" : txt)} »</p>
        </div>
      </a>`;
    };
    return `
      ${art ? `
      <a class="une une-art" href="#/article/${art.slug}">
        <img src="${esc(art.cover)}" alt="">
        <div class="une-txt">
          <div class="label">Article · ${esc(art.kicker)}</div>
          <h1>${esc(art.title)}</h1>
          <p>${esc(art.subtitle)}</p>
          <span class="btn">Lire l'article</span>
        </div>
      </a>` : ""}
      <div class="feats">
        ${une ? feat(une, "À la une") : ""}
        ${feat(last, "Dernière critique")}
      </div>
      <p class="statline"><b>${s.watched}</b> films vus · <b>${s.reviews}</b> critiques · <b>${s.theater}</b> en salle</p>

      <section class="section">
        <div class="section-head"><h2>Dernières <em>critiques</em></h2><a href="#/critiques">Tout voir →</a></div>
        <div class="row">${reviewed.slice(0, 14).map(card).join("")}</div>
      </section>

      <section class="section">
        <div class="section-head"><h2>Mes <em>réalisateurs</em></h2><a href="#/classements">Tous les classements →</a></div>
        <p class="hint">Survole une bulle pour voir le classement.</p>
        <div class="dirs">${directors.map(bubble).join("")}</div>
      </section>

      ${favs.length ? `
      <section class="section">
        <div class="section-head"><h2>Chefs-<em>d'œuvre</em></h2><a href="#/critiques?5">Tout voir →</a></div>
        <div class="row">${favs.map(card).join("")}</div>
      </section>` : ""}`;
  }

  function critiques(query) {
    if (query === "5") Object.assign(filters, { min: "5", theater: false, written: false });
    if (query === "salle") Object.assign(filters, { min: "0", theater: true, written: false, verdict: "" });
    const decades = [...new Set(films.map(f => Math.floor(f.year / 10) * 10))].filter(Boolean).sort((a, b) => b - a);
    setTimeout(bindFilters);
    return `
      <h1 class="page-title">Les critiques</h1>
      <p class="page-sub">Toutes mes séances, de la plus récente à la plus ancienne.</p>
      <div class="toolbar">
        <input type="search" id="f-q" placeholder="Rechercher un film…" value="${esc(filters.q)}">
        <select id="f-min">
          <option value="0">Toutes les notes</option>
          ${[5, 4.5, 4, 3.5, 3].map(n => `<option value="${n}" ${filters.min == n ? "selected" : ""}>${n === 5 ? "★★★★★" : n + "★ et plus"}</option>`).join("")}
        </select>
        <select id="f-decade">
          <option value="">Toutes les décennies</option>
          ${decades.map(d => `<option value="${d}" ${filters.decade == d ? "selected" : ""}>Années ${d}</option>`).join("")}
        </select>
        <select id="f-verdict">
          <option value="">Tous les verdicts</option>
          ${Object.keys(VERDICTS).map(v => `<option ${filters.verdict === v ? "selected" : ""}>${esc(v)}</option>`).join("")}
        </select>
        <select id="f-sort">
          <option value="recent">Plus récentes</option>
          <option value="rating">Mieux notées</option>
          <option value="title">Titre A→Z</option>
          <option value="year">Année de sortie</option>
        </select>
        <label class="chip"><input type="checkbox" id="f-written" ${filters.written ? "checked" : ""}> Avec critique</label>
        <label class="chip"><input type="checkbox" id="f-theater" ${filters.theater ? "checked" : ""}> Vu en salle</label>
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
        (!q || f.title.toLowerCase().includes(q) || f.reviews.some(r => r.text.toLowerCase().includes(q))) &&
        (f.rating ?? 0) >= +filters.min &&
        (!filters.decade || Math.floor(f.year / 10) * 10 == filters.decade) &&
        (!filters.verdict || f.verdict === filters.verdict) &&
        (!filters.theater || f.theater));
      const sorters = {
        recent: (a, b) => b.last.localeCompare(a.last),
        rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.last.localeCompare(a.last),
        title: (a, b) => a.title.localeCompare(b.title, "fr"),
        year: (a, b) => b.year - a.year,
      };
      list = [...list].sort(sorters[filters.sort]);
      $("results").innerHTML = list.length ? list.map(card).join("") : '<p class="empty">Aucun film ne correspond.</p>';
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

    const structuredHtml = r => {
      const s = r.s;
      if (!s) return `<div class="text">${paragraphs(r.text)}</div>`;
      const axes = AXES.filter(([k]) => s.a && s.a[k]);
      return `
        <div class="verdict-row">${verdict(s.v, true)}${stars(r.rating)}</div>
        <blockquote class="bref">${esc(s.b)}</blockquote>
        ${axes.length ? `<div class="axes">${axes.map(([k, label]) => `
          <div class="axis"><div class="axis-h">${label}</div><p>${esc(s.a[k])}</p></div>`).join("")}</div>` : ""}
        ${(s.p || s.m) ? `<div class="pm">
          ${s.p ? `<div class="plus"><h4>On retient</h4><ul>${s.p.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
          ${s.m ? `<div class="moins"><h4>On regrette</h4><ul>${s.m.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
        </div>` : ""}
        <details class="origin"><summary>Ma réaction à chaud, telle que je l'ai écrite</summary><div class="text small">${paragraphs(r.text)}</div></details>`;
    };
    const reviewsHtml = f.reviews.length ? f.reviews.map((r, n) => `
      <section class="entry${n ? " older" : ""}">
        ${many ? `<div class="entry-head">${n === 0 ? "<b>Dernier visionnage</b> · " : ""}${fmtDate(r.date)}${r.rewatch ? " · Revisionnage" : ""}</div>` : ""}
        ${structuredHtml(r)}
      </section>`).join("") : `<p class="no-review">Pas encore de critique écrite pour ce film.</p>`;

    return `
      <a class="back" href="#/critiques">← Toutes les critiques</a>
      ${f.still ? `<div class="still-banner"><img src="${esc(f.still)}" alt="Plan de ${esc(f.title)}"></div>` : ""}
      <article class="review${f.still ? " has-still" : ""}">
        <aside>
          ${poster(f, true)}
          <dl class="facts">
            <div><dt>Sortie</dt><dd>${esc(f.year)}</dd></div>
            ${f.last ? `<div><dt>Vu le</dt><dd>${fmtDate(f.last)}</dd></div>` : ""}
            <div><dt>Ma note</dt><dd>${f.rating != null ? f.rating + " / 5" : "—"}</dd></div>
            ${many ? `<div><dt>Critiques</dt><dd>${f.reviews.length}</dd></div>` : ""}
            ${inLists.map(x => `<div><dt><a href="#/classement/${x.l.slug}">${esc(x.l.director ? x.l.director.name : x.l.title)}</a></dt><dd>n° ${x.pos}</dd></div>`).join("")}
          </dl>
        </aside>
        <div>
          <h1>${esc(f.title)}</h1>
          <div class="sub">
            <span>${esc(f.year)}</span>
            ${f.theater ? '<span class="tag">● Vu en salle</span>' : ""}
            ${!f.reviews.length ? stars(f.rating) : ""}
          </div>
          ${reviewsHtml}
          ${f.url ? `<div class="actions"><a class="btn ghost" href="${esc(f.url)}" target="_blank" rel="noopener">Voir sur Letterboxd ↗</a></div>` : ""}
          ${i >= 0 ? `<nav class="pager">
            ${newer ? `<a href="#/film/${newer.slug}"><small>← Plus récente</small><b>${esc(newer.title)}</b></a>` : "<span></span>"}
            ${older ? `<a class="next" href="#/film/${older.slug}"><small>Plus ancienne →</small><b>${esc(older.title)}</b></a>` : "<span></span>"}
          </nav>` : ""}
        </div>
      </article>`;
  }

  const listCard = l => `
    <a class="list-card" href="#/classement/${l.slug}">
      <div class="stack">${l.films.slice(0, 3).map(k => poster(listFilm(k))).join("")}</div>
      <h3>${esc(l.title)}</h3>
      <p>${l.films.length} films · n° 1 : ${esc(listFilm(l.films[0]).title)}</p>
    </a>`;

  function classements() {
    setTimeout(bindBubbles);
    return `
      <h1 class="page-title">Les classements</h1>
      <p class="page-sub">Survole un réalisateur pour voir sa filmographie classée.</p>
      <div class="dirs">${directors.map(bubble).join("")}</div>
      <section class="section">
        <div class="section-head"><h2>Sagas & <em>années</em></h2></div>
        <div class="lists">${otherLists.map(listCard).join("")}</div>
      </section>
      <p class="credits">Photos des réalisateurs : Wikimedia Commons, crédits sur chaque classement.</p>`;
  }

  function classement(slug) {
    const l = DATA.lists.find(x => x.slug === slug);
    if (!l) return notFound();
    const d = l.director;
    return `
      <a class="back" href="#/classements">← Tous les classements</a>
      ${d ? `
      <header class="dir-header">
        <img src="${esc(d.photo)}" alt="${esc(d.name)}">
        <div>
          <h1 class="page-title">${esc(d.name)}</h1>
          <p class="page-sub">${l.films.length} films, du meilleur au moins bon</p>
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
            <div class="fy">${esc(f.year)}${f.rating != null ? " · " + stars(f.rating) : " · pas encore vu"}</div>`;
          return `<li>${f.slug ? `<a class="item" href="#/film/${f.slug}">${inner}</a>` : `<div class="item">${inner}</div>`}</li>`;
        }).join("")}
      </ol>
      ${d ? `<p class="credits">Photo : ${esc(d.credit)} · ${esc(d.license)} · <a href="${esc(d.source)}" target="_blank" rel="noopener">Wikimedia Commons</a></p>` : ""}`;
  }

  function about() {
    return `
      <h1 class="page-title">À propos</h1>
      <div class="prose">
        <p>Je m'appelle Cédric, et ce site est mon carnet de cinéma : ${DATA.stats.watched} films vus,
        ${DATA.stats.reviews} critiques écrites, dont ${DATA.stats.theater} films vus en salle.</p>
        <p><em>Texte à compléter : ton parcours, ta ligne éditoriale, ce que tu cherches dans un film,
        et ton projet de couverture du Festival de Cannes.</em></p>
        <p><a class="btn ghost" href="https://letterboxd.com/cest2rick/" target="_blank" rel="noopener">Mon profil Letterboxd ↗</a></p>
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
      <div class="label">${gate ? "Réservé aux inscrits" : "Newsletter"}</div>
      <h3>${gate ? "Inscris-toi pour lire la suite" : "Recevoir les nouvelles critiques"}</h3>
      <p>Un email à chaque nouvelle critique ou nouvel article. C'est gratuit${gate ? " et ça débloque les articles réservés" : ""}.</p>
      <div class="sub-row">
        <input type="email" name="EMAIL" placeholder="ton@email.fr" autocomplete="email" required aria-label="Adresse email">
        <input type="text" name="email_address_check" value="" tabindex="-1" autocomplete="off" class="sub-hp" aria-hidden="true">
        <input type="hidden" name="locale" value="fr">
        <button class="btn" type="submit">S'inscrire</button>
      </div>
      <p class="sub-msg" role="status"></p>
      <p class="sub-note">Tu recevras un mail pour confirmer. Désinscription en un clic dans chaque email.</p>
    </form>`;

  document.addEventListener("submit", async e => {
    const form = e.target.closest("form.sub");
    if (!form) return;
    e.preventDefault();
    const email = form.EMAIL.value.trim();
    const msg = form.querySelector(".sub-msg");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Cette adresse email n'a pas l'air valide."; return; }
    form.querySelector("button").disabled = true;
    msg.textContent = "Inscription en cours…";
    try {
      // Brevo ne renvoie pas de réponse lisible depuis un autre site : on envoie et on considère que c'est passé
      await fetch(BREVO_FORM, { method: "POST", mode: "no-cors", body: new FormData(form) });
      setSub();
      msg.textContent = "Merci ! Regarde ta boîte mail pour confirmer ton inscription.";
      if (form.classList.contains("sub-gate")) setTimeout(route, 1200);
      renderFooterSub();
    } catch {
      msg.textContent = "L'inscription n'a pas pu être envoyée. Réessaie dans un instant.";
      form.querySelector("button").disabled = false;
    }
  });

  function renderFooterSub() {
    const box = document.getElementById("sub-footer");
    if (!box || !BREVO_FORM) return;
    box.innerHTML = isSub() ? `<p class="sub-done">Tu es inscrit·e à la newsletter. Merci !</p>` : subscribeBox(false);
  }

  /* ---------- Articles ---------- */
  const ARTICLES = window.ARTICLES || [];
  const articleCard = a => `
    <a class="article-card" href="#/article/${a.slug}">
      <div class="ac-img"><img src="${esc(a.cover)}" alt="" loading="lazy"></div>
      <div class="ac-body">
        <div class="label">${esc(a.kicker)}${locked(a) ? ' · <span class="lock">Réservé aux inscrits</span>' : ""}</div>
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.subtitle)}</p>
        <span class="ac-meta">${fmtDate(a.date)} · ${a.minutes} min de lecture</span>
      </div>
    </a>`;

  function articles() {
    return `
      <h1 class="page-title">Les articles</h1>
      <p class="page-sub">Des textes plus longs, pour prendre le temps de parler de cinéma.</p>
      <div class="articles">${ARTICLES.map(articleCard).join("")}</div>`;
  }

  function article(slug) {
    const a = ARTICLES.find(x => x.slug === slug);
    if (!a) return notFound();
    setTimeout(() => a.mount && a.mount(app, { byKey, stars, verdict, esc }));
    const html = a.render({ byKey, stars, verdict, esc, poster, fmtDate });
    return locked(a) ? `<div class="gated"><div class="gated-content" aria-hidden="true">${html}</div>${subscribeBox(true)}</div>` : html;
  }

  const notFound = () => `<h1 class="page-title">Bobine introuvable</h1><p class="page-sub"><a class="btn" href="#/">Retour à l'accueil</a></p>`;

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
    document.title = f ? `${f.title} (${f.year}) — cest2rick` : art ? `${art.title} — cest2rick` : "cest2rick — Carnet de critiques";
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  addEventListener("hashchange", route);
  route();
  renderFooterSub();
})();
