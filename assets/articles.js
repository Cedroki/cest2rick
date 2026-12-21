/* Articles du site. Chaque article fournit render() (HTML) et mount() (interactions).
   Textes bilingues : T("français", "english"), selon la langue choisie (window.LANG). */
window.ARTICLES = [
  {
    slug: "pourquoi-aller-au-cinema",
    kicker: T("Manifeste", "Manifesto"),
    title: T("Pourquoi est-il nécessaire d'aller au cinéma", "Why going to the cinema matters"),
    subtitle: T("Des films qui ont changé de dimension en passant de mon canapé à la salle obscure, et ce que ça dit du cinéma.",
                "Films that took on a new dimension when they moved from my couch to the dark theater, and what that says about cinema."),
    date: "2026-12-07",
    minutes: 7,
    reserve: true, // réservé aux inscrits à la newsletter
    cover: "assets/articles/cinema-cover.jpg?v=2", // affiche composée par scripts/make_cover.py

    render({ byKey, stars, verdict, esc, fmtDate }) {
      const F = k => byKey[k] || { title: k, slug: "", poster: "", still: "" };
      const still = k => F(k).still || F(k).poster || "";
      const link = (k, label) => F(k).slug ? `<a class="art-link" href="#/film/${F(k).slug}">${label || esc(F(k).title)}</a>` : (label || esc(k));
      const q = text => T(`« ${text} »`, `“${text}”`);
      const quote = (k, text, date) => `
        <figure class="art-quote">
          <blockquote>${text}</blockquote>
          <figcaption>${T("Ma critique de", "My review of")} ${link(k)}${date ? `, ${fmtDate(date)}` : ""}</figcaption>
        </figure>`;

      // Avant / après : vu chez moi, puis revu en salle
      const home = T("À la maison", "At home"), cine = T("Au cinéma", "In the theater");
      const flips = [
        ["Memento (2000)", 4.5, 5, home, cine, T("Encore mieux la deuxième fois, je me suis délecté de chaque scène.", "Even better the second time, I savoured every scene.")],
        ["Oldboy (2003)", 4.5, 5, home, cine, T("Je le revois à la hausse alors que je l'avais déjà adoré.", "I'm bumping it up, even though I already loved it.")],
        ["GoodFellas (1990)", 4.5, 5, home, cine, T("Le film de ma vie, et en plus au cinéma.", "The film of my life, and in a theater on top of that.")],
        ["The Odyssey (2026)", 4, 4.5, T("Salle classique", "Standard screen"), "IMAX 70 mm", T("J'ai plus pris ma claque cette fois-ci, que ce soit visuellement ou sur les thématiques.", "It hit me harder this time, both visually and in its themes.")],
        ["One Battle After Another (2025)", 4.5, 5, T("1re séance", "1st viewing"), T("2e séance", "2nd viewing"), T("Je m'étais trompé : ce n'est pas un quatre et demi mais bien un 5.", "I was wrong: it's not a four and a half, it's a 5.")],
      ].map(([k, a, b, la, lb, txt]) => `
        <button class="flip" type="button" aria-label="${T("Retourner la carte", "Flip the card")} ${esc(F(k).title)}">
          <div class="flip-inner">
            <div class="flip-face front">
              <img src="${esc(F(k).poster)}" alt="">
              <div class="flip-label">${la}<b>${stars(a)}</b></div>
            </div>
            <div class="flip-face back">
              <div class="flip-label up">${lb}<b>${stars(b)}</b></div>
              <p>${q(txt)}</p>
              <span class="flip-title">${esc(F(k).title)}</span>
            </div>
          </div>
        </button>`).join("");

      // Billets des ressorties
      const re = T("Ressortie", "Re-release");
      const tickets = [
        ["Lost Highway (1997)", re], ["Bullet in the Head (1990)", re], ["In the Mood for Love (2000)", re],
        ["Lawrence of Arabia (1962)", T("Restauration 4K", "4K restoration")], ["The Godfather Part II (1974)", re], ["Psycho (1960)", re],
        ["Cinema Paradiso (1988)", re],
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
        ["Dune: Part Two (2024)", T("Le son et la démesure", "Sound and scale")],
        ["Incendies (2010)", T("L'émotion, en silence", "Emotion, in silence")],
        ["Lost Highway (1997)", T("Impossible de s'échapper", "No way out")],
        ["Bullet in the Head (1990)", T("Une musique qui vous traverse", "Music that runs right through")],
        ["In the Mood for Love (2000)", T("La chance de la découverte", "The luck of discovery")],
      ];

      return `
      <article class="art">
        <header class="art-hero">
          <img src="${esc(this.cover)}" alt="${T("Affiche : Dune, Lost Highway et Oldboy", "Poster: Dune, Lost Highway and Oldboy")}">
          <div class="art-hero-txt">
            <span class="art-kicker">${this.kicker}</span>
            <h1>${this.title}</h1>
            <p>${this.subtitle}</p>
            <span class="art-by">${T("Par Cédric", "By Cédric")} · ${fmtDate(this.date)} · ${this.minutes} ${T("min de lecture", "min read")}</span>
          </div>
          <div class="art-scroll">↓</div>
        </header>

        <div class="art-body">
          <p class="art-lead">${T(
            `Le 11 novembre, j'ai revu <em>Dune</em> au cinéma. La première fois, à la maison, je ne l'avais « pas tant apprécié ». Ce soir-là, dans le noir, le son dans la cage thoracique et le téléphone au fond de la poche, j'ai découvert un autre film. Le lendemain, j'étais de retour dans la même salle pour la <em>Deuxième partie</em>, et j'en suis ressorti en me disant que c'était l'un des plus beaux films de ma vie. Ce texte part de là : de l'idée qu'un film n'est pas tout à fait le même selon l'endroit où on le regarde.`,
            `On November 11, I saw <em>Dune</em> again in a theater. The first time, at home, I “didn't like it that much”. That night, in the dark, with the sound in my rib cage and my phone deep in my pocket, I discovered a different film. The next day I was back in the same theater for <em>Part Two</em>, and I walked out thinking it was one of the most beautiful films of my life. This piece starts there: with the idea that a film is not quite the same depending on where you watch it.`)}</p>

          <h2 class="art-h2"><span>01</span>${T("Une question d'échelle", "A matter of scale")}</h2>
          <p>${T(
            `On l'oublie vite, mais un film est d'abord une affaire de taille. Le même plan de désert, la même silhouette perdue dans le cadre, ne racontent pas la même chose sur six pouces ou sur vingt mètres. Choisir un écran :`,
            `It's easy to forget, but a film is first of all a matter of size. The same desert shot, the same figure lost in the frame, do not tell the same story on six inches or on twenty meters. Pick a screen:`)}</p>

          <div class="scale" data-scale>
            <div class="scale-btns" role="tablist">
              <button data-w="0.15" data-r="2.17" data-f="${T("19,5:9", "19.5:9")}" data-c="${T("Un téléphone : 15 centimètres de large. Le désert d'Arrakis tient dans la paume de la main, entre deux notifications.", "A phone: 15 centimeters wide. The desert of Arrakis fits in the palm of a hand, between two notifications.")}">${T("Téléphone", "Phone")}</button>
              <button data-w="1.4" data-r="1.78" data-f="16:9" data-c="${T("Une télévision : 1,40 mètre. Mieux, mais la pièce reste allumée, le canapé confortable, et la télécommande à portée de pouce.", "A TV: 1.40 meters. Better, but the lights stay on, the couch stays comfy, and the remote is always within thumb's reach.")}">${T("Télévision", "TV")}</button>
              <button data-w="12" data-r="2.39" data-f="${T("2,39:1 (Scope)", "2.39:1 (Scope)")}" data-c="${T("Une salle classique : 12 mètres. L'image dépasse le champ de vision, on ne regarde plus l'écran, on est dedans.", "A standard theater: 12 meters. The image goes beyond the field of vision; you no longer watch the screen, you are inside it.")}">${T("Salle", "Theater")}</button>
              <button data-w="22" data-r="1.43" data-f="${T("1,43:1 (IMAX 70 mm)", "1.43:1 (IMAX 70 mm)")}" class="on" data-c="${T("Un écran IMAX : 22 mètres de base. C'est là que j'ai revu The Odyssey en 70 mm, et que le film a enfin pris toute sa dimension.", "An IMAX screen: 22 meters wide. That's where I saw The Odyssey again in 70 mm, and where the film finally revealed its full scale.")}">IMAX</button>
            </div>
            <div class="scale-stage">
              <div class="scale-screen"><img src="${esc(still("The Odyssey (2026)") || still("Dune: Part Two (2024)"))}" alt=""></div>
              <svg class="scale-human" viewBox="0 0 24 70" aria-label="${T("Silhouette humaine, 1,75 m", "Human figure, 1.75 m")}"><circle cx="12" cy="6.5" r="6"/><rect x="6" y="14" width="12" height="26" rx="4"/><rect x="1.5" y="15" width="4" height="22" rx="2"/><rect x="18.5" y="15" width="4" height="22" rx="2"/><rect x="6.5" y="36" width="5" height="34" rx="2.5"/><rect x="12.5" y="36" width="5" height="34" rx="2.5"/></svg>
            </div>
            <p class="scale-cap" aria-live="polite"></p>
          </div>

          <h2 class="art-h2"><span>02</span>${T("Revoir, c'est re-voir", "Watching again is seeing again")}</h2>
          <p>${T(
            `Je note tous les films que je regarde. En relisant mes notes, une évidence m'a sauté aux yeux : presque chaque fois que j'ai revu en salle un film découvert chez moi, ma note a monté. Pas par nostalgie, pas par snobisme, mais parce que je voyais enfin des choses qui m'avaient échappé. Retourner les cartes :`,
            `I rate every film I watch. Going back through my ratings, one thing jumped out at me: almost every time I rewatched in a theater a film I had first seen at home, my rating went up. Not out of nostalgia, not out of snobbery, but because I was finally seeing things that had slipped past me. Flip the cards:`)}</p>
          <div class="flips">${flips}</div>
          <p class="art-note">${T("Mes notes Letterboxd, avant et après la salle.", "My Letterboxd ratings, before and after the theater.")}</p>
          ${quote("Interstellar (2014)", T(
            "La première fois, j'étais déjà séduit, mais il me manquait un bout du puzzle. Aujourd'hui, en le revoyant au cinéma, que ce soit l'image ou la bande son, j'ai tout pris de plein fouet.",
            "The first time, I was already won over, but a piece of the puzzle was missing. Today, seeing it again in a theater, the images and the soundtrack alike, it all hit me head-on."), "2026-06-28")}

          <h2 class="art-h2"><span>03</span>${T("Ce que la salle fait aux films", "What the theater does to films")}</h2>
          <div class="story">
            <div class="story-media" aria-hidden="true">
              ${scenes.map(([k, cap], i) => `<figure class="story-frame${i ? "" : " on"}" data-i="${i}"><img src="${esc(still(k))}" alt=""><figcaption>${esc(F(k).title)} · ${cap}</figcaption></figure>`).join("")}
            </div>
            <div class="story-steps">
              <section class="step" data-i="0">
                <h3>${scenes[0][1]}</h3>
                <p>${T(
                  `Dans ${link("Dune: Part Two (2024)", "<em>Dune : Deuxième partie</em>")}, les dialogues, les effets, les costumes, tout est pensé pour un écran qui vous dépasse. Je l'ai écrit en sortant : « j'étais à fond tout du long ». Chez moi, j'aurais sans doute admiré ; en salle, j'ai vécu le film. Le grondement des vers, on ne l'entend pas, on le sent.`,
                  `In ${link("Dune: Part Two (2024)", "<em>Dune: Part Two</em>")}, the dialogue, the effects, the costumes are all designed for a screen bigger than you. I wrote it as I walked out: “I was all in the whole way through”. At home, I would probably have admired it; in the theater, I lived it. The rumble of the worms isn't something you hear, it's something you feel.`)}</p>
              </section>
              <section class="step" data-i="1">
                <h3>${scenes[1][1]}</h3>
                <p>${T(
                  `${link("Incendies (2010)", "<em>Incendies</em>")} est un film qui vous serre la gorge pendant deux heures. En salle, il y a ce silence collectif particulier, celui de dizaines de personnes qui retiennent leur souffle au même moment. On ne peut pas mettre en pause pour souffler. On encaisse, ensemble, et c'est exactement ce que le film demande.`,
                  `${link("Incendies (2010)", "<em>Incendies</em>")} is a film that grips your throat for two hours. In a theater, there is that particular collective silence, dozens of people holding their breath at the same moment. There is no pausing to catch your breath. You take the blows together, and that is exactly what the film asks for.`)}</p>
              </section>
              <section class="step" data-i="2">
                <h3>${scenes[2][1]}</h3>
                <p>${T(
                  `Je l'avoue : devant ${link("Lost Highway (1997)", "<em>Lost Highway</em>")}, j'ai somnolé les dix premières minutes. Chez moi, j'aurais probablement arrêté. Au cinéma, je suis resté, et j'ai eu droit à « tension continue pendant 2 heures ». La salle impose au film le temps dont il a besoin. Elle nous empêche de décider trop vite qu'on n'aime pas.`,
                  `I admit it: during ${link("Lost Highway (1997)", "<em>Lost Highway</em>")}, I dozed through the first ten minutes. At home, I would probably have stopped. In the theater, I stayed, and I got “nonstop tension for 2 hours”. The theater gives a film the time it needs. It stops us from deciding too quickly that we don't like it.`)}</p>
              </section>
              <section class="step" data-i="3">
                <h3>${scenes[3][1]}</h3>
                <p>${T(
                  `De ${link("Bullet in the Head (1990)", "<em>Bullet in the Head</em>")}, j'ai retenu d'abord la bande originale, « du haut niveau », et Tony Leung. Sur des enceintes d'ordinateur, la musique de John Woo accompagne. Dans une salle, elle porte chaque fusillade, chaque ralenti, chaque regard.`,
                  `What stayed with me first from ${link("Bullet in the Head (1990)", "<em>Bullet in the Head</em>")} was the score, “top-tier”, and Tony Leung. On computer speakers, the music in John Woo's film plays along. In a theater, it carries every shootout, every slow-motion shot, every look.`)}</p>
              </section>
              <section class="step" data-i="4">
                <h3>${scenes[4][1]}</h3>
                <p>${T(
                  `Il y a des films qu'on ne découvre qu'une fois. J'ai vu ${link("In the Mood for Love (2000)", "<em>In the Mood for Love</em>")} pour la première fois sur grand écran, et je me suis senti « tellement chanceux ». Les couleurs, les ralentis, les couloirs étroits de Wong Kar-wai : ce film a été pensé pour être projeté. Le découvrir sur un téléphone, c'est lire un poème dont on a supprimé la moitié des mots.`,
                  `Some films can only be discovered once. I saw ${link("In the Mood for Love (2000)", "<em>In the Mood for Love</em>")} for the first time on the big screen, and I felt “so lucky”. The colours, the slow motion, Wong Kar-wai's narrow hallways: this film was made to be projected. Discovering it on a phone is like reading a poem with half its words deleted.`)}</p>
              </section>
            </div>
          </div>

          <h2 class="art-h2"><span>04</span>${T("Les classiques ne sont pas des musées", "Classics are not museums")}</h2>
          <p>${T(
            `On croit souvent que les vieux films appartiennent au passé, qu'ils se regardent par devoir, sur une plateforme, un dimanche pluvieux. Les ressorties en salle prouvent le contraire. Cette année, j'ai vu en vrai, dans une salle pleine, des films sortis avant ma naissance, et aucun n'a eu l'air d'une pièce de musée. Chaque billet ci-dessous est une séance qui m'a marqué :`,
            `People often think old films belong to the past, something to watch out of duty, on a streaming service, on a rainy Sunday. Theatrical re-releases prove otherwise. This year, I saw for real, in packed theaters, films released before I was born, and none of them felt like a museum piece. Each ticket below is a screening that stayed with me:`)}</p>
          <div class="tickets">${tickets}</div>
          ${quote("Psycho (1960)", T(
            "J'ai toujours l'impression d'avoir énormément de chance de voir ce genre de films au cinéma.",
            "I always feel incredibly lucky to see films like this in a theater."), "2026-04-02")}

          <h2 class="art-h2"><span>05</span>${T("La salle, c'est les autres", "The theater is other people")}</h2>
          <p>${T(
            `Le cinéma est la dernière expérience culturelle de masse qui se vit en silence et dans le noir, avec des inconnus. Pour l'avant-première de ${link("Bugonia (2025)", "<em>Bugonia</em>")}, la salle était pleine : on voyait la réaction de tout le monde aux moments clés, et le film en est devenu plus drôle et plus fou. Pendant ${link("Joint Security Area (2000)", "<em>Joint Security Area</em>")}, des applaudissements ont éclaté pour Song Kang-ho. Et ${link("Babylon (2022)", "<em>Babylon</em>")}, revu en ciné-concert avec un orchestre live, reste l'une des séances les plus stimulantes de ma vie.`,
            `Cinema is the last mass cultural experience lived in silence and in the dark, with strangers. At the preview screening of ${link("Bugonia (2025)", "<em>Bugonia</em>")}, the theater was full: you could see everyone's reaction at the key moments, and the film became funnier and crazier for it. During ${link("Joint Security Area (2000)", "<em>Joint Security Area</em>")}, applause broke out for Song Kang-ho. And ${link("Babylon (2022)", "<em>Babylon</em>")}, seen again as a film concert with a live orchestra, remains one of the most thrilling screenings of my life.`)}</p>
          <p>${T(
            `Aucune de ces émotions-là n'existe dans un salon. Un rire partagé, une salle qui sursaute d'un même mouvement, un silence qui dure après le générique : c'est aussi ça, le film.`,
            `None of those emotions exist in a living room. A shared laugh, a whole theater jumping at once, a silence that lingers after the credits: that is part of the film too.`)}</p>

          <div class="art-count" data-count="${window.SITE_DATA.stats.theater}">
            <b>0</b>
            <span>${T("films vus en salle depuis que je tiens ce carnet", "films seen in theaters since I started this diary")}</span>
            <a class="btn" href="#/critiques?salle">${T("Voir toutes ces séances", "See all these screenings")}</a>
          </div>

          <p class="art-end">${T(
            `Alors oui, une place coûte plus cher qu'un mois d'abonnement. Mais un abonnement vous donne accès à des milliers de films, alors qu'une séance vous en donne un seul, vraiment. La prochaine fois que vous hésitez, éteignez votre téléphone et allez dans le noir. Le film vous attend, à la bonne taille.`,
            `So yes, a ticket costs more than a month of streaming. But a subscription gives you access to thousands of films, while a screening gives you one, for real. Next time you hesitate, switch off your phone and go sit in the dark. The film is waiting for you, at the right size.`)}</p>
          <p class="art-sign">— Cédric</p>
          <p class="credits">${T("Images : plans issus des films cités, à titre d'illustration critique.", "Images: stills from the films discussed, used for critical illustration.")}</p>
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
          cap.innerHTML = `<span class="scale-fmt">${T("Format", "Aspect ratio")} ${btn.dataset.f}</span>${esc(btn.dataset.c)}`;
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
