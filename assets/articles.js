/* Articles du site. Chaque article fournit render() (HTML) et mount() (interactions). */
window.ARTICLES = [
  {
    slug: "pourquoi-aller-au-cinema",
    kicker: "Manifeste",
    title: "Pourquoi est-il nécessaire d'aller au cinéma",
    subtitle: "Des films qui ont changé de dimension en passant de mon canapé à la salle obscure, et ce que ça dit du cinéma.",
    date: "2026-12-07",
    minutes: 7,
    reserve: true, // réservé aux inscrits à la newsletter
    cover: "assets/articles/cinema-cover.jpg?v=2", // affiche composée par scripts/make_cover.py

    render({ byKey, stars, verdict, esc }) {
      const F = k => byKey[k] || { title: k, slug: "", poster: "", still: "" };
      const still = k => F(k).still || F(k).poster || "";
      const link = (k, label) => F(k).slug ? `<a class="art-link" href="#/film/${F(k).slug}">${label || esc(F(k).title)}</a>` : (label || esc(k));
      const quote = (k, text, date) => `
        <figure class="art-quote">
          <blockquote>${text}</blockquote>
          <figcaption>Ma critique de ${link(k)}${date ? `, ${date}` : ""}</figcaption>
        </figure>`;

      // Avant / après : vu chez moi, puis revu en salle
      const flips = [
        ["Memento (2000)", 4.5, 5, "À la maison", "Au cinéma", "Encore mieux la deuxième fois, je me suis délecté de chaque scène."],
        ["Oldboy (2003)", 4.5, 5, "À la maison", "Au cinéma", "Je le revois à la hausse alors que je l'avais déjà adoré."],
        ["GoodFellas (1990)", 4.5, 5, "À la maison", "Au cinéma", "Le film de ma vie, et en plus au cinéma."],
        ["The Odyssey (2026)", 4, 4.5, "Salle classique", "IMAX 70 mm", "J'ai plus pris ma claque cette fois-ci, que ce soit visuellement ou sur les thématiques."],
        ["One Battle After Another (2025)", 4.5, 5, "1re séance", "2e séance", "Je m'étais trompé : ce n'est pas un quatre et demi mais bien un 5."],
      ].map(([k, a, b, la, lb, q]) => `
        <button class="flip" type="button" aria-label="Retourner la carte ${esc(F(k).title)}">
          <div class="flip-inner">
            <div class="flip-face front">
              <img src="${esc(F(k).poster)}" alt="">
              <div class="flip-label">${la}<b>${stars(a)}</b></div>
            </div>
            <div class="flip-face back">
              <div class="flip-label up">${lb}<b>${stars(b)}</b></div>
              <p>« ${q} »</p>
              <span class="flip-title">${esc(F(k).title)}</span>
            </div>
          </div>
        </button>`).join("");

      // Billets des ressorties
      const tickets = [
        ["Lost Highway (1997)", "Ressortie"], ["Bullet in the Head (1990)", "Ressortie"], ["In the Mood for Love (2000)", "Ressortie"],
        ["Lawrence of Arabia (1962)", "Restauration 4K"], ["The Godfather Part II (1974)", "Ressortie"], ["Psycho (1960)", "Ressortie"],
        ["Cinema Paradiso (1988)", "Ressortie"],
      ].map(([k, tag], i) => {
        const f = F(k);
        return `
        <a class="ticket" href="${f.slug ? `#/film/${f.slug}` : "#"}" style="--r:${(i % 2 ? 1 : -1) * (1 + i % 3)}deg">
          <div class="t-main">
            <span class="t-tag">${tag}</span>
            <b>${esc(f.title)}</b>
            <span class="t-year">${esc(k.match(/\d{4}/)[0])}</span>
          </div>
          <div class="t-stub">
            <span>Admit one</span>
            ${stars(f.rating)}
            ${verdict(f.verdict)}
          </div>
        </a>`;
      }).join("");

      // Scrollytelling : un plan par section
      const scenes = [
        ["Dune: Part Two (2024)", "Le son et la démesure"],
        ["Incendies (2010)", "L'émotion, en silence"],
        ["Lost Highway (1997)", "Impossible de s'échapper"],
        ["Bullet in the Head (1990)", "Une musique qui vous traverse"],
        ["In the Mood for Love (2000)", "La chance de la découverte"],
      ];

      return `
      <article class="art">
        <header class="art-hero">
          <img src="${esc(this.cover)}" alt="Affiche : Dune, Lost Highway et Oldboy">
          <div class="art-hero-txt">
            <span class="art-kicker">${this.kicker}</span>
            <h1>${this.title}</h1>
            <p>${this.subtitle}</p>
            <span class="art-by">Par Cédric · 7 décembre 2026 · ${this.minutes} min de lecture</span>
          </div>
          <div class="art-scroll">↓</div>
        </header>

        <div class="art-body">
          <p class="art-lead">Le 11 novembre, j'ai revu <em>Dune</em> au cinéma. La première fois, à la maison, je ne l'avais « pas tant apprécié ». Ce soir-là, dans le noir, le son dans la cage thoracique et le téléphone au fond de la poche, j'ai découvert un autre film. Le lendemain, j'étais de retour dans la même salle pour la <em>Deuxième partie</em>, et j'en suis ressorti en me disant que c'était l'un des plus beaux films de ma vie. Ce texte part de là : de l'idée qu'un film n'est pas tout à fait le même selon l'endroit où on le regarde.</p>

          <h2 class="art-h2"><span>01</span>Une question d'échelle</h2>
          <p>On l'oublie vite, mais un film est d'abord une affaire de taille. Le même plan de désert, la même silhouette perdue dans le cadre, ne racontent pas la même chose sur six pouces ou sur vingt mètres. Choisissez un écran :</p>

          <div class="scale" data-scale>
            <div class="scale-btns" role="tablist">
              <button data-w="0.15" data-r="2.17" data-f="19,5:9" data-c="Un téléphone : 15 centimètres de large. Le désert d'Arrakis tient dans la paume de la main, entre deux notifications.">Téléphone</button>
              <button data-w="1.4" data-r="1.78" data-f="16:9" data-c="Une télévision : 1,40 mètre. Mieux, mais la pièce reste allumée, le canapé confortable, et la télécommande à portée de pouce.">Télévision</button>
              <button data-w="12" data-r="2.39" data-f="2,39:1 (Scope)" data-c="Une salle classique : 12 mètres. L'image dépasse le champ de vision, on ne regarde plus l'écran, on est dedans.">Salle</button>
              <button data-w="22" data-r="1.43" data-f="1,43:1 (IMAX 70 mm)" class="on" data-c="Un écran IMAX : 22 mètres de base. C'est là que j'ai revu The Odyssey en 70 mm, et que le film a enfin pris toute sa dimension.">IMAX</button>
            </div>
            <div class="scale-stage">
              <div class="scale-screen"><img src="${esc(still("The Odyssey (2026)") || still("Dune: Part Two (2024)"))}" alt=""></div>
              <svg class="scale-human" viewBox="0 0 24 70" aria-label="Silhouette humaine, 1,75 m"><circle cx="12" cy="6.5" r="6"/><rect x="6" y="14" width="12" height="26" rx="4"/><rect x="1.5" y="15" width="4" height="22" rx="2"/><rect x="18.5" y="15" width="4" height="22" rx="2"/><rect x="6.5" y="36" width="5" height="34" rx="2.5"/><rect x="12.5" y="36" width="5" height="34" rx="2.5"/></svg>
            </div>
            <p class="scale-cap" aria-live="polite"></p>
          </div>

          <h2 class="art-h2"><span>02</span>Revoir, c'est re-voir</h2>
          <p>Je note tous les films que je regarde. En relisant mes notes, une évidence m'a sauté aux yeux : presque chaque fois que j'ai revu en salle un film découvert chez moi, ma note a monté. Pas par nostalgie, pas par snobisme, mais parce que je voyais enfin des choses qui m'avaient échappé. Retournez les cartes :</p>
          <div class="flips">${flips}</div>
          <p class="art-note">Mes notes Letterboxd, avant et après la salle.</p>
          ${quote("Interstellar (2014)", "La première fois, j'étais déjà séduit, mais il me manquait un bout du puzzle. Aujourd'hui, en le revoyant au cinéma, que ce soit l'image ou la bande son, j'ai tout pris de plein fouet.", "28 juin 2026")}

          <h2 class="art-h2"><span>03</span>Ce que la salle fait aux films</h2>
          <div class="story">
            <div class="story-media" aria-hidden="true">
              ${scenes.map(([k, cap], i) => `<figure class="story-frame${i ? "" : " on"}" data-i="${i}"><img src="${esc(still(k))}" alt=""><figcaption>${esc(F(k).title)} · ${cap}</figcaption></figure>`).join("")}
            </div>
            <div class="story-steps">
              <section class="step" data-i="0">
                <h3>Le son et la démesure</h3>
                <p>Dans ${link("Dune: Part Two (2024)", "<em>Dune : Deuxième partie</em>")}, les dialogues, les effets, les costumes, tout est pensé pour un écran qui vous dépasse. Je l'ai écrit en sortant : « j'étais à fond tout du long ». Chez moi, j'aurais sans doute admiré ; en salle, j'ai vécu le film. Le grondement des vers, on ne l'entend pas, on le sent.</p>
              </section>
              <section class="step" data-i="1">
                <h3>L'émotion, en silence</h3>
                <p>${link("Incendies (2010)", "<em>Incendies</em>")} est un film qui vous serre la gorge pendant deux heures. En salle, il y a ce silence collectif particulier, celui de dizaines de personnes qui retiennent leur souffle au même moment. On ne peut pas mettre en pause pour souffler. On encaisse, ensemble, et c'est exactement ce que le film demande.</p>
              </section>
              <section class="step" data-i="2">
                <h3>Impossible de s'échapper</h3>
                <p>Je l'avoue : devant ${link("Lost Highway (1997)", "<em>Lost Highway</em>")}, j'ai somnolé les dix premières minutes. Chez moi, j'aurais probablement arrêté. Au cinéma, je suis resté, et j'ai eu droit à « tension continue pendant 2 heures ». La salle impose au film le temps dont il a besoin. Elle nous empêche de décider trop vite qu'on n'aime pas.</p>
              </section>
              <section class="step" data-i="3">
                <h3>Une musique qui vous traverse</h3>
                <p>De ${link("Bullet in the Head (1990)", "<em>Bullet in the Head</em>")}, j'ai retenu d'abord la bande originale, « du haut niveau », et Tony Leung. Sur des enceintes d'ordinateur, la musique de John Woo accompagne. Dans une salle, elle porte chaque fusillade, chaque ralenti, chaque regard.</p>
              </section>
              <section class="step" data-i="4">
                <h3>La chance de la découverte</h3>
                <p>Il y a des films qu'on ne découvre qu'une fois. J'ai vu ${link("In the Mood for Love (2000)", "<em>In the Mood for Love</em>")} pour la première fois sur grand écran, et je me suis senti « tellement chanceux ». Les couleurs, les ralentis, les couloirs étroits de Wong Kar-wai : ce film a été pensé pour être projeté. Le découvrir sur un téléphone, c'est lire un poème dont on a supprimé la moitié des mots.</p>
              </section>
            </div>
          </div>

          <h2 class="art-h2"><span>04</span>Les classiques ne sont pas des musées</h2>
          <p>On croit souvent que les vieux films appartiennent au passé, qu'ils se regardent par devoir, sur une plateforme, un dimanche pluvieux. Les ressorties en salle prouvent le contraire. Cette année, j'ai vu en vrai, dans une salle pleine, des films sortis avant ma naissance, et aucun n'a eu l'air d'une pièce de musée. Chaque billet ci-dessous est une séance qui m'a marqué :</p>
          <div class="tickets">${tickets}</div>
          ${quote("Psycho (1960)", "J'ai toujours l'impression d'avoir énormément de chance de voir ce genre de films au cinéma.", "2 avril 2026")}

          <h2 class="art-h2"><span>05</span>La salle, c'est les autres</h2>
          <p>Le cinéma est la dernière expérience culturelle de masse qui se vit en silence et dans le noir, avec des inconnus. Pour l'avant-première de ${link("Bugonia (2025)", "<em>Bugonia</em>")}, la salle était pleine : on voyait la réaction de tout le monde aux moments clés, et le film en est devenu plus drôle et plus fou. Pendant ${link("Joint Security Area (2000)", "<em>Joint Security Area</em>")}, des applaudissements ont éclaté pour Song Kang-ho. Et ${link("Babylon (2022)", "<em>Babylon</em>")}, revu en ciné-concert avec un orchestre live, reste l'une des séances les plus stimulantes de ma vie.</p>
          <p>Aucune de ces émotions-là n'existe dans un salon. Un rire partagé, une salle qui sursaute d'un même mouvement, un silence qui dure après le générique : c'est aussi ça, le film.</p>

          <div class="art-count" data-count="${window.SITE_DATA.stats.theater}">
            <b>0</b>
            <span>films vus en salle depuis que je tiens ce carnet</span>
            <a class="btn" href="#/critiques?salle">Voir toutes ces séances</a>
          </div>

          <p class="art-end">Alors oui, une place coûte plus cher qu'un mois d'abonnement. Mais un abonnement vous donne accès à des milliers de films, alors qu'une séance vous en donne un seul, vraiment. La prochaine fois que vous hésitez, éteignez votre téléphone et allez dans le noir. Le film vous attend, à la bonne taille.</p>
          <p class="art-sign">— Cédric</p>
          <p class="credits">Images : plans issus des films cités, à titre d'illustration critique.</p>
        </div>
      </article>`;
    },

    mount(root, { esc }) {
      // 1. Comparateur d'échelle
      const scale = root.querySelector("[data-scale]");
      if (scale) {
        const screen = scale.querySelector(".scale-screen"), human = scale.querySelector(".scale-human"), cap = scale.querySelector(".scale-cap");
        const set = btn => {
          scale.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === btn));
          const w = +btn.dataset.w;                 // largeur de l'écran en mètres
          const r = +btn.dataset.r;                 // format de l'écran (largeur / hauteur)
          const stage = scale.querySelector(".scale-stage");
          const avW = stage.clientWidth * 0.8, avH = stage.clientHeight - 70;
          // tout doit tenir dans la scène : l'écran (à son format) et l'humain de 1,75 m
          // Salle et IMAX partagent la même échelle, pour que l'IMAX paraisse bien plus grand (et plus haut)
          const big = w >= 10, fw = big ? 22 : w, fr = big ? 1.43 : r;
          const pxPerM = Math.min(avW / (fw + 0.6), avH / Math.max(1.75, fw / fr + 0.1));
          screen.style.width = `${w * pxPerM}px`;
          screen.style.height = `${w * pxPerM / r}px`;
          human.style.height = `${1.75 * pxPerM}px`;
          human.style.width = `${1.75 * pxPerM * 24 / 70}px`;
          cap.innerHTML = `<span class="scale-fmt">Format ${btn.dataset.f}</span>${esc(btn.dataset.c)}`;
        };
        scale.querySelectorAll("button").forEach(b => b.addEventListener("click", () => set(b)));
        set(scale.querySelector("button.on"));
      }

      // 2. Cartes avant / après
      root.querySelectorAll(".flip").forEach(c => c.addEventListener("click", () => c.classList.toggle("flipped")));

      // 3. Scrollytelling : le plan affiché suit le paragraphe lu
      const frames = root.querySelectorAll(".story-frame");
      const io = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        const i = e.target.dataset.i;
        frames.forEach(f => f.classList.toggle("on", f.dataset.i === i));
        root.querySelectorAll(".step").forEach(s => s.classList.toggle("on", s.dataset.i === i));
      }), { rootMargin: matchMedia("(max-width: 760px)").matches ? "-62% 0px -30% 0px" : "-45% 0px -45% 0px" }); // sur mobile, la zone de lecture est sous le plan collant
      root.querySelectorAll(".step").forEach(s => io.observe(s));

      // 4. Apparition au défilement + compteur
      const reveal = new IntersectionObserver(entries => entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        reveal.unobserve(e.target);
        const counter = e.target.matches(".art-count") && e.target.querySelector("b");
        if (counter) {
          const target = +e.target.dataset.count, t0 = performance.now();
          const tick = t => { const k = Math.min((t - t0) / 1400, 1); counter.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
          requestAnimationFrame(tick);
        }
      }), { threshold: .2 });
      root.querySelectorAll(".art-body > p, .art-h2, .flips, .tickets, .art-quote, .scale, .art-count").forEach(el => { el.classList.add("rv"); reveal.observe(el); });
    },
  },
];
