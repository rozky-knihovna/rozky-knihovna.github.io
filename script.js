// =====================================================
//  Seznam knih je v souboru books.js.
//
//  CÍLE ČTENÍ: kolik knih chceš v kterém roce přečíst.
//  Každý leden přidej nahoru nový řádek, třeba  2028: 40,
//  0 znamená bez cíle: oblouk jen roste s každou knihou.
//  Každý rok má svůj oblouk s kytičkami. Kytička je každá
//  kniha z books.js dočtená (nebo znovu přečtená) v tom roce.
// =====================================================
const READING_GOALS = {
  2027: 0,
  2026: 36
};

// Poznámka malým písmem pod obloukem daného roku (nepovinné)
const YEAR_NOTES = {
  2027: "Na rok 2027 si zatím nedávám žádný cíl, kolik knížek chci přečíst. Letos mě čekají státnice, psaní diplomové práce a k tomu chodím do práce, takže vím, že času bude méně, a do čtení bych se nerada nutila."
};

const CHALLENGE_YEAR = new Date().getFullYear();
const READING_GOAL = READING_GOALS[CHALLENGE_YEAR] || 0;

// =====================================================
//  Odsud dál už nic měnit nemusíš
// =====================================================
const list = document.getElementById("review-list");
const search = document.getElementById("search");
const genreFilter = document.getElementById("genre-filter");
const sort = document.getElementById("sort");
const onlyReviews = document.getElementById("only-reviews");
const count = document.getElementById("count");

// Fill the genre menu with the genres used in the books
const genres = [...new Set(books.map(b => b.genre))].sort((a, b) => a.localeCompare(b, "cs"));
genres.forEach(g => {
  const option = document.createElement("option");
  option.value = g;
  option.textContent = g;
  genreFilter.appendChild(option);
});

function hasReview(b) {
  return Boolean(b.summary && b.summary.trim()) || Boolean(b.spoilers && b.spoilers.trim());
}

function stars(rating) {
  if (!rating) return "";
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const empty = 5 - full - (half ? 1 : 0);
  return `<span class="stars" aria-label="Hodnocení ${rating} z 5">${"★".repeat(full)}${half ? '<span class="half-star">☆</span>' : ""}${"☆".repeat(empty)}</span>`;
}

function formatDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" });
}

// A date can be a full date "2026-08-31" or just a year "2026"
function readLabel(d) {
  if (!d) return "";
  return /^\d{4}$/.test(d) ? `Přečteno v roce ${d}` : `Přečteno ${formatDate(d)}`;
}

// Every time a book was read: the first time and any rereads
function readDates(b) {
  return [b.finished, ...(b.rereads || [])].filter(Boolean);
}

function lastRead(b) {
  return readDates(b).sort().pop() || "";
}

function rereadNote(b) {
  if (!b.rereads || !b.rereads.length) return "";
  return ` · znovu přečteno v roce ${b.rereads.map(d => d.slice(0, 4)).join(", ")}`;
}

// Czech plural: 1 kniha, 2–4 knihy, 5 a víc knih
function czPlural(n, one, few, many) {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Turns a text into paragraphs (split by empty lines)
function paragraphs(text) {
  return text.trim().split(/\n\s*\n/)
    .map(p => `<p>${escapeHtml(p.trim())}</p>`)
    .join("");
}

// A section with a heading, hidden when its text is empty
function section(heading, text) {
  if (!text || !text.trim()) return "";
  return `${heading ? `<h4>${heading}</h4>` : ""}<div class="text">${paragraphs(text)}</div>`;
}

// Spoilers hidden behind a button, shown only when there are some
function spoilerBox(b) {
  if (!b.spoilers || !b.spoilers.trim()) return "";
  const note = b.summary && b.summary.trim()
    ? "Zbytek recenze obsahuje spoilery."
    : "Tahle recenze obsahuje spoilery.";
  return `
    <div class="spoiler-box">
      <p class="spoiler-note">${note}</p>
      <button class="spoiler-toggle" aria-expanded="false">Zobrazit spoilery</button>
      <div class="spoilers text" hidden>${paragraphs(b.spoilers)}</div>
    </div>`;
}

// Row for a book with a written review: click it to open the review
function reviewRow(b) {
  return `
    <details class="book-row has-review">
      <summary>
        <div class="book-name">
          <h3>${escapeHtml(b.title)}</h3>
          <p class="author">${escapeHtml(b.author)} · ${escapeHtml(b.genre)}${rereadNote(b)}</p>
        </div>
        <p class="book-info">
          ${stars(b.rating)}
          ${b.finished ? `<span class="date">${readLabel(b.finished)}</span>` : ""}
        </p>
        <span class="open-hint">Přečíst recenzi</span>
      </summary>
      <div class="review-body">
        <p class="byline">
          <span class="avatar" aria-hidden="true"></span>
          <span>Recenze od Rózi</span>
          ${b.pages ? `<span class="pages">· ${b.pages} ${czPlural(b.pages, "strana", "strany", "stran")}</span>` : ""}
        </p>
        ${section("", b.summary)}
        ${section("Co se mi líbilo", b.liked)}
        ${section("Co se mi nelíbilo", b.disliked)}
        ${section("Komu bych ji doporučila", b.recommend)}
        ${spoilerBox(b)}
      </div>
    </details>`;
}

// Row for a book with only a rating
function bookRow(b) {
  return `
    <article class="book-row">
      <div class="book-name">
        <h3>${escapeHtml(b.title)}</h3>
        <p class="author">${escapeHtml(b.author)} · ${escapeHtml(b.genre)}${rereadNote(b)}</p>
      </div>
      <p class="book-info">
        ${stars(b.rating)}
        ${b.finished ? `<span class="date">${readLabel(b.finished)}</span>` : ""}
      </p>
    </article>`;
}

function render() {
  const query = search.value.trim().toLowerCase();
  const genre = genreFilter.value;

  let shown = books.filter(b =>
    (!genre || b.genre === genre) &&
    (!onlyReviews.checked || hasReview(b)) &&
    (b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query))
  );

  if (sort.value === "rating") shown.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  else if (sort.value === "title") shown.sort((a, b) => a.title.localeCompare(b.title, "cs"));
  else shown.sort((a, b) => lastRead(b).localeCompare(lastRead(a)));

  const reviewCount = shown.filter(hasReview).length;
  count.textContent = `${shown.length} ${czPlural(shown.length, "kniha", "knihy", "knih")}, z toho ${reviewCount} s recenzí`;

  if (shown.length === 0) {
    list.innerHTML = `<p class="empty">Žádná kniha neodpovídá hledání. Zkus jiný název, autora nebo žánr.</p>`;
    return;
  }

  list.innerHTML = shown.map(b => hasReview(b) ? reviewRow(b) : bookRow(b)).join("");
}

// Pohádka pro rok bez cíle: s každou přečtenou knihou další věta
const NO_GOAL_TALES = [
  "Bylo nebylo, jedna čtenářka otevřela první knihu…",
  "Za devatero horami začala první kapitola.",
  "Cestou potkala mluvícího havrana.",
  "Havran jí ukázal stezku do začarovaného lesa.",
  "Dobrodružství teprve začíná.",
  "Na mýtině rozkvetla první kouzelná růže.",
  "Stromy v lese šeptají staré příběhy.",
  "Liška jí prozradila tajemství sedmi klíčů.",
  "Hluboko v začarovaném lese.",
  "U studánky potkala vílu, která ráda čte.",
  "Víla jí darovala lucernu, která svítí do knih.",
  "Přes řeku ji převezl starý převozník.",
  "Za řekou začíná kraj draků.",
  "Drak nespí, čte si pod horou.",
  "Půjčila si od draka jednu knihu.",
  "Na kopci se objevila první věž.",
  "V půli cesty k zámku.",
  "V podhradí voní čerstvě upečený chleba.",
  "Stráž u brány chce heslo. Heslo je kniha.",
  "Brána se otevřela dokořán.",
  "Na nádvoří kvete stoletá lípa.",
  "Po točitých schodech nahoru do knihovny.",
  "Věže zámku už jsou na dohled.",
  "V zámecké knihovně je tisíc polic.",
  "Na každé polici čeká jiný příběh.",
  "Král vyhlásil den čtení.",
  "Princezna si od ní půjčila oblíbenou knihu.",
  "Na plese se mluvilo jen o knihách.",
  "Hodiny odbily půlnoc, ale ona četla dál.",
  "Zámek se rozzářil tisícem světel.",
  "A četla šťastně až do smrti.",
  "A příběh pokračuje dál…"
];

// ===== Reading goal: the enchanted gardens =====
// One arch of flowers for each year in READING_GOALS. The buttons at the
// top left switch between the years, oldest on the left; this year is
// shown when the page opens.
function drawGardens() {
  const holder = document.getElementById("gardens");
  if (!holder) return;
  const years = Object.keys(READING_GOALS)
    .map(Number)
    .filter(y => y <= CHALLENGE_YEAR)
    .sort((a, b) => a - b);
  if (!years.includes(CHALLENGE_YEAR)) years.push(CHALLENGE_YEAR);

  // year switcher (oldest year on the left)
  const switcher = document.createElement("div");
  switcher.className = "year-switch";
  switcher.setAttribute("role", "group");
  switcher.setAttribute("aria-label", "Vyber rok");
  holder.appendChild(switcher);

  const boxes = {};
  years.forEach(year => {
    const goal = READING_GOALS[year] || 0;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = year;
    button.dataset.year = year;
    switcher.appendChild(button);

    const box = document.createElement("div");
    box.className = "garden-year";
    box.innerHTML = `
      <div class="garden">
        <svg viewBox="0 0 600 450" role="img"></svg>
        <div class="garden-text">
          <p class="garden-count"></p>
          <p class="garden-goal"></p>
          <p class="garden-tale"></p>
        </div>
      </div>
      <p class="garden-tooltip" aria-live="polite"></p>
      ${YEAR_NOTES[year] ? `<p class="garden-note">${escapeHtml(YEAR_NOTES[year])}</p>` : ""}`;
    holder.appendChild(box);
    drawGarden(box, year, goal, 0);
    boxes[year] = box;
  });

  function showYear(year) {
    years.forEach(y => {
      boxes[y].hidden = y !== year;
      switcher.querySelector(`[data-year="${y}"]`).setAttribute("aria-pressed", String(y === year));
    });
  }
  switcher.addEventListener("click", event => {
    const button = event.target.closest("button[data-year]");
    if (button) showYear(Number(button.dataset.year));
  });
  showYear(CHALLENGE_YEAR);
}

function drawGarden(box, year, goal, delay) {
  const svg = box.querySelector("svg");
  const NS = "http://www.w3.org/2000/svg";
  const make = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  };

  // every book read that year, counting rereads, oldest first
  const readThatYear = books
    .map(b => ({
      book: b,
      date: readDates(b).filter(d => d.startsWith(String(year))).sort()[0]
    }))
    .filter(entry => entry.date)
    .sort((a, b) => a.date.localeCompare(b.date));
  const read = readThatYear.length;
  const hasGoal = goal > 0;
  const left = Math.max(goal - read, 0);
  const isPast = year < CHALLENGE_YEAR;
  // places for flowers on the arch: the goal, or (without a goal) room that grows with the books
  const slots = hasGoal ? goal : Math.max(read, 36);

  // Text above and inside the arch
  box.querySelector(".garden-count").textContent = read;
  box.querySelector(".garden-goal").textContent = !hasGoal
    ? `${czPlural(read, "kniha", "knihy", "knih")} v roce ${year}`
    : left > 0 && !isPast
      ? `z ${goal} knih v roce ${year}\nzbývá ${left}`
      : `z ${goal} knih v roce ${year}`;
  svg.setAttribute("aria-label", hasGoal ? `${read} z ${goal} knih přečtených v roce ${year}` : `${read} ${czPlural(read, "kniha přečtená", "knihy přečtené", "knih přečtených")} v roce ${year}`);
  const share = hasGoal ? read / goal : 0;
  let tale;
  if (!hasGoal) tale = NO_GOAL_TALES[Math.min(read, NO_GOAL_TALES.length - 1)];
  else if (share >= 1) tale = "A četla šťastně až do smrti.";
  else if (isPast) tale = "Příběh pokračuje dalším rokem.";
  else if (read === 0) tale = "Bylo nebylo, jedna čtenářka otevřela první knihu…";
  else if (share < 0.25) tale = "Dobrodružství teprve začíná.";
  else if (share < 0.5) tale = "Hluboko v začarovaném lese.";
  else if (share < 0.75) tale = "V půli cesty k zámku.";
  else tale = "Věže zámku už jsou na dohled.";
  box.querySelector(".garden-tale").textContent = tale;

  // The arch-shaped vine
  const vine = make("path", {
    class: "vine",
    d: "M 95 440 L 95 215 A 205 205 0 0 1 505 215 L 505 440"
  });
  svg.appendChild(vine);
  const length = vine.getTotalLength();
  const pointAt = t => vine.getPointAtLength(Math.min(Math.max(t, 0), length));

  // Little leaves between the flowers
  for (let i = 0; i <= slots; i++) {
    const t = (i / slots) * length;
    const p = pointAt(t), q = pointAt(t + 1);
    const angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
    const side = i % 2 === 0 ? -1 : 1;
    svg.appendChild(make("path", {
      class: "leaf",
      d: "M0 0 C 4 -6 12 -8 18 -5 C 12 0 5 2 0 0 Z",
      transform: `translate(${p.x} ${p.y}) rotate(${angle + side * 50})`
    }));
  }

  // One flower or bud for every book in the goal
  const tooltip = box.querySelector(".garden-tooltip");
  for (let i = 0; i < slots; i++) {
    const t = ((i + 0.5) / slots) * length;
    const p = pointAt(t), q = pointAt(t + 1);
    const angle = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
    const entry = readThatYear[i];
    const book = entry && entry.book;

    if (book) {
      const bloom = make("g", { class: "bloom", tabindex: "0", transform: `translate(${p.x} ${p.y})` });
      const title = make("title", {});
      title.textContent = book.title;
      bloom.appendChild(title);
      const inner = make("g", { style: `animation-delay: ${delay + 0.3 + i * 0.06}s` });
      for (let k = 0; k < 5; k++) {
        inner.appendChild(make("ellipse", {
          class: "petal", cx: 0, cy: -7.5, rx: 5.3, ry: 7.8,
          transform: `rotate(${k * 72 + i * 11})`
        }));
      }
      inner.appendChild(make("circle", { class: "heart", r: 3.4 }));
      bloom.appendChild(inner);
      const show = () => {
        tooltip.textContent =
          `${book.title} · ${entry.date.length === 4 ? "přečteno v roce " + entry.date : "dočteno " + formatDate(entry.date)}`;
      };
      bloom.addEventListener("click", show);
      bloom.addEventListener("focus", show);
      svg.appendChild(bloom);
    } else if (hasGoal) {
      // closed bud, pointing away from the arch
      svg.appendChild(make("path", {
        class: "bud",
        d: "M0 5 C -5.5 0 -3.5 -7 0 -11 C 3.5 -7 5.5 0 0 5 Z",
        transform: `translate(${p.x} ${p.y}) rotate(${angle - 90})`
      }));
    }
  }

  // A few sparkles above the arch
  [[300, -22, 9], [180, 8, 6], [420, 8, 6], [48, 110, 5], [552, 110, 5], [118, 52, 3.5], [482, 52, 3.5], [30, 250, 3.5], [570, 250, 3.5]]
    .forEach(([x, y, r]) => {
      svg.appendChild(make("path", {
        class: "sparkle",
        d: `M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z`
      }));
    });
}

drawGardens();

// ===== Small reading goal on the right side =====
function drawGoalMini() {
  const mini = document.getElementById("goal-mini");
  if (!mini) return;
  const read = books.filter(b => readDates(b).some(d => d.startsWith(String(CHALLENGE_YEAR)))).length;
  const share = READING_GOAL > 0 ? Math.min(read / READING_GOAL, 1) : 0;
  mini.setAttribute("aria-label", READING_GOAL > 0 ? `Reading goal: ${read} z ${READING_GOAL} knih v roce ${CHALLENGE_YEAR}` : `${read} ${czPlural(read, "kniha", "knihy", "knih")} v roce ${CHALLENGE_YEAR}`);
  mini.innerHTML = `
    <svg viewBox="0 0 60 52" aria-hidden="true">
      <path class="mini-track" d="M8 50 V27 A22 22 0 0 1 52 27 V50" pathLength="100"/>
      ${share > 0 ? `<path class="mini-progress" d="M8 50 V27 A22 22 0 0 1 52 27 V50" pathLength="100"
            stroke-dasharray="${share * 100} 100"/>` : ""}
    </svg>
    <span class="mini-count">${read}${READING_GOAL > 0 ? `<span class="mini-goal">/${READING_GOAL}</span>` : ""}</span>
    <span class="mini-label">${czPlural(read, "kniha", "knihy", "knih")} v roce ${CHALLENGE_YEAR}</span>`;
  mini.hidden = false;

  // Hide it while the top of the page or the big reading goal is on screen
  const watched = [document.querySelector(".band-velvet"), document.getElementById("goal")].filter(Boolean);
  const onScreen = new Set();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target));
    mini.classList.toggle("is-shown", onScreen.size === 0);
  });
  watched.forEach(el => observer.observe(el));
}

drawGoalMini();

// Show or hide spoilers when the button is clicked
list.addEventListener("click", event => {
  const button = event.target.closest(".spoiler-toggle");
  if (!button) return;
  const spoilers = button.nextElementSibling;
  const open = spoilers.hidden;
  spoilers.hidden = !open;
  button.setAttribute("aria-expanded", open);
  button.textContent = open ? "Skrýt spoilery" : "Zobrazit spoilery";
});

search.addEventListener("input", render);
genreFilter.addEventListener("change", render);
sort.addEventListener("change", render);
onlyReviews.addEventListener("change", render);
render();

// Mobile menu
const toggle = document.querySelector(".menu-toggle");
const menu = document.getElementById("menu");
toggle.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  menu.classList.remove("open");
  toggle.setAttribute("aria-expanded", "false");
}));

// Current year in the footer
document.getElementById("year").textContent = new Date().getFullYear();
