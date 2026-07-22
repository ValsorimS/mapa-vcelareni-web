const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const OUT_DIRS = ["oblasti", "tema", "sezony", "kalendar", "zacatecnik", "situace", "zdravi", "prednasky", "overit", "pokryti", "zdroje", "hledat", "audit", "o-mape", "assets", "docs"];
const SITE = {
  title: "Mapa včelaření",
  description: "Praktická mapa včelaření: co se naučit, co dělat v sezoně a jak řešit běžné situace v úlu.",
  basePath: "/mapa-vcelareni-web",
  baseUrl: "https://valsorims.github.io/mapa-vcelareni-web"
};

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, "data", file), "utf8"));
const areas = readJson("areas.json");
const seasons = readJson("seasons.json");
const situations = readJson("situations.json");
const sources = readJson("sources.json");
const months = readJson("months.json");
const healthItems = readJson("health.json");
const talks = readJson("talks.json");
const beginner = readJson("beginner.json");
const review = readJson("review.json");
const coverage = readJson("coverage.json");
const sourceById = new Map(sources.map((source) => [source.id, source]));

function normalizeTopic(topic, area) {
  return {
    know: [
      `vysvětlí, proč téma ${topic.title.toLowerCase()} ovlivňuje stav včelstva`,
      "pozná základní signály přímo při prohlídce",
      "zapíše pozorování tak, aby šlo porovnat s další kontrolou"
    ],
    practice: `Při příští vhodné kontrole si vybrat jeden úl a cíleně sledovat: ${topic.summary}`,
    mistake: "Začátečník řeší jednotlivý příznak bez kontextu sezóny, síly včelstva a předchozích zásahů.",
    next: `Navazuje oblast ${area.title.toLowerCase()} a praktické situace, kde se téma projeví v rozhodování.`,
    ...topic,
    areaId: area.id,
    areaTitle: area.title
  };
}

const topics = areas.flatMap((area) => area.topics.map((topic) => normalizeTopic(topic, area)));
const topicById = new Map(topics.map((topic) => [topic.id, topic]));
const monthById = new Map(months.map((month) => [month.id, month]));
const situationById = new Map(situations.map((situation) => [situation.id, situation]));

function ensureDir(dir) {
  fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
}

function write(file, content) {
  const target = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

function rmGenerated() {
  for (const dir of OUT_DIRS) {
    fs.rmSync(path.join(ROOT, dir), { recursive: true, force: true });
  }
  for (const file of ["index.html", "404.html", "sitemap.xml", "robots.txt", "manifest.webmanifest", "sw.js", "llms.txt", ".nojekyll"]) {
    fs.rmSync(path.join(ROOT, file), { force: true });
  }
}

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function slugLink(pathname) {
  return `/${pathname.replace(/^\/+/, "")}`;
}

function publicPath(pathname) {
  const clean = slugLink(pathname);
  return `${SITE.basePath}${clean === "/" ? "/" : clean}`;
}

function prefixInternalUrls(html) {
  return html.replace(/\b(href|src)="\/(?!\/)/g, `$1="${SITE.basePath}/`);
}

function page({ title, description = SITE.description, url = "/", nav = "", content, extraHead = "" }) {
  const fullTitle = title === SITE.title ? title : `${title} | ${SITE.title}`;
  const canonical = `${SITE.baseUrl}${url === "/" ? "/" : url}`;
  return prefixInternalUrls(`<!doctype html>
<html lang="cs">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(fullTitle)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:title" content="${esc(fullTitle)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(canonical)}">
  <meta name="theme-color" content="#f2b705">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="stylesheet" href="/assets/style.css">
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: fullTitle,
    description,
    url: canonical
  })}</script>
  ${extraHead}
</head>
<body>
  <a class="skip" href="#main">Přeskočit na obsah</a>
  <header class="site-header">
    <nav class="nav" aria-label="Hlavní navigace">
      <a class="brand" href="/">Mapa včelaření</a>
      <div class="nav-links">
        <a href="/zacatecnik/">Začátečník</a>
        <a href="/kalendar/">Kalendář</a>
        <a href="/situace/">Situace</a>
        <a href="/hledat/">Hledat</a>
        <details class="nav-more">
          <summary>Více</summary>
          <div>
            <a href="/oblasti/">Oblasti</a>
            <a href="/sezony/">Sezóny</a>
            <a href="/zdravi/">Zdraví</a>
            <a href="/prednasky/">Přednášky</a>
            <a href="/overit/">Ověřit</a>
            <a href="/pokryti/">Pokrytí</a>
            <a href="/audit/">Audit</a>
          </div>
        </details>
      </div>
    </nav>
  </header>
  <main id="main">
    ${nav}
    ${content}
  </main>
  <footer class="footer">
    <p>Praktická mapa pro včelaře. Nenahrazuje kurz, mentora ani aktuální veterinární pravidla.</p>
    <p><a href="/o-mape/">O mapě</a> · <a href="/zdroje/">Zdroje</a></p>
  </footer>
  <script src="/assets/app.js" defer></script>
</body>
</html>`);
}

function hero(title, text, actions = []) {
  return `<section class="hero">
    <div>
      <p class="eyebrow">praktická učební mapa</p>
      <h1>${esc(title)}</h1>
      <p>${esc(text)}</p>
      <div class="actions">${actions.map((action) => `<a class="button" href="${esc(action.href)}">${esc(action.label)}</a>`).join("")}</div>
    </div>
  </section>`;
}

function cardGrid(items) {
  return `<div class="grid">${items.join("")}</div>`;
}

function topicCard(topic) {
  return `<article class="card">
    <p class="meta">${esc(topic.areaTitle)}</p>
    <h3><a href="/tema/${topic.id}/">${esc(topic.title)}</a></h3>
    <p>${esc(topic.summary)}</p>
    <p class="small"><strong>Častá chyba:</strong> ${esc(topic.mistake)}</p>
  </article>`;
}

function list(items) {
  return `<ul>${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;
}

function linkedTopics(ids) {
  return ids
    .map((id) => topicById.get(id))
    .filter(Boolean)
    .map((topic) => `<a class="pill" href="/tema/${topic.id}/">${esc(topic.title)}</a>`)
    .join("");
}

function linkedSources(ids = []) {
  return ids
    .map((id) => sourceById.get(id))
    .filter(Boolean)
    .map((source) => `<a class="pill" href="${esc(source.url)}">${esc(source.title)}</a>`)
    .join("");
}

function linkedSituations(ids = []) {
  return ids
    .map((id) => situationById.get(id))
    .filter(Boolean)
    .map((situation) => `<a class="pill" href="/situace/${situation.id}/">${esc(situation.title)}</a>`)
    .join("");
}

function linkedInternal(paths = []) {
  return paths
    .map((href) => `<a class="pill" href="${esc(href)}">${esc(labelForPath(href))}</a>`)
    .join("");
}

function labelForPath(href) {
  const clean = href.replace(/\/$/, "").split("/").filter(Boolean).pop() || "domů";
  return clean.replaceAll("-", " ");
}

function printButton() {
  return `<p class="print-hide"><button class="button" type="button" onclick="window.print()">Tisknout</button></p>`;
}

function renderHome() {
  write("index.html", page({
    title: SITE.title,
    url: "/",
    content: `${hero("Mapa včelaření", "Co se naučit, co udělat v sezoně a jak se rozhodnout, když v úlu něco nesedí.", [
      { href: "/kalendar/", label: "Co řešit teď" },
      { href: "/situace/", label: "Mám problém v úlu" },
      { href: "/zacatecnik/", label: "Jsem začátečník" }
    ])}
    <section class="section">
      <h2>Začněte podle potřeby</h2>
      ${cardGrid([
        `<article class="card"><h3><a href="/situace/chci-zacit-vcelarit/">Chci začít včelařit</a></h3><p>Stanoviště, mentor, úl, první povinnosti.</p></article>`,
        `<article class="card"><h3><a href="/kalendar/">Práce podle měsíce</a></h3><p>Leden až prosinec: co sledovat, čemu se vyhnout a jaká jsou rizika.</p></article>`,
        `<article class="card"><h3><a href="/zacatecnik/">Jsem začátečník</a></h3><p>Rychlé rozhodnutí podle měsíce a situace v úlu.</p></article>`,
        `<article class="card"><h3><a href="/prednasky/vcely-rybarsky-tabor-10-let/">Přednáška pro děti</a></h3><p>Osnova, věkové varianty a tahák bez techniky.</p></article>`,
        `<article class="card"><h3><a href="/situace/vysoky-spad-varroazy/">Vysoký spad varroázy</a></h3><p>Jak postupovat, co si zapsat a kdy hledat pomoc.</p></article>`,
        `<article class="card"><h3><a href="/hledat/">Vyhledat téma</a></h3><p>Rychle najděte zásoby, oddělek, rojení nebo evidenci.</p></article>`
      ])}
    </section>
    <section class="section muted">
      <h2>Jak je mapa postavená</h2>
      <p>Učebnice a kurzy PSNV bereme jako odbornou inspiraci pro osnovu. Web ale přidává sezónní a situační vrstvu, protože včelař potřebuje vedle znalostí hlavně správné načasování a rozhodnutí.</p>
    </section>`
  }));
}

function renderAreas() {
  write("oblasti/index.html", page({
    title: "Oblasti včelaření",
    url: "/oblasti/",
    description: "Tematické oblasti včelaření podle učební osnovy a praktické návaznosti.",
    content: `${hero("Oblasti včelaření", "Učební osa od biologie včelstva přes vybavení a sezónu až po zdraví, produkty a povinnosti.", [
      { href: "/sezony/", label: "Zobrazit sezóny" },
      { href: "/situace/", label: "Řešit situaci" }
    ])}
    <section class="section">
      ${cardGrid(areas.map((area) => `<article class="card">
        <p class="meta">${esc(area.level)}</p>
        <h2><a href="/oblasti/${area.id}/">${esc(area.title)}</a></h2>
        <p>${esc(area.summary)}</p>
        <p class="small">${esc(area.why)}</p>
      </article>`))}
    </section>`
  }));

  for (const area of areas) {
    write(`oblasti/${area.id}/index.html`, page({
      title: area.title,
      url: `/oblasti/${area.id}/`,
      description: area.summary,
      content: `${hero(area.title, area.summary, [{ href: "/oblasti/", label: "Všechny oblasti" }])}
      <section class="section narrow">
        <h2>Proč na tom záleží</h2>
        <p>${esc(area.why)}</p>
      </section>
      <section class="section">
        <h2>Témata</h2>
        ${cardGrid(area.topics.map((topic) => topicCard({ ...topic, areaTitle: area.title })))}
      </section>`
    }));
  }
}

function renderTopics() {
  for (const topic of topics) {
    write(`tema/${topic.id}/index.html`, page({
      title: topic.title,
      url: `/tema/${topic.id}/`,
      description: topic.summary,
      content: `${hero(topic.title, topic.summary, [{ href: `/oblasti/${topic.areaId}/`, label: topic.areaTitle }])}
      <section class="section split">
        <article>
          <h2>Co má včelař poznat</h2>
          ${list(topic.know)}
        </article>
        <article>
          <h2>Praktický krok</h2>
          <p>${esc(topic.practice)}</p>
          <label class="check"><input type="checkbox" data-topic-check="${esc(topic.id)}"> Mám vyzkoušeno nebo promyšleno</label>
        </article>
      </section>
      <section class="section cards-2">
        <article class="card"><h2>Častá chyba</h2><p>${esc(topic.mistake)}</p></article>
        <article class="card"><h2>Co přijde dál</h2><p>${esc(topic.next)}</p></article>
      </section>`
      + (topic.sourceRefs?.length ? `<section class="section">
        <h2>Ověřit ve zdrojích</h2>
        <div class="pill-list">${linkedSources(topic.sourceRefs)}</div>
      </section>` : "")
    }));
  }
}

function renderSeasons() {
  write("sezony/index.html", page({
    title: "Sezóny",
    url: "/sezony/",
    description: "Praktický včelařský rok: co sledovat na jaře, ve snůšce, při rojení, po medobraní, v podletí a v zimě.",
    content: `${hero("Včelařský rok", "Sezónní vrstva pomáhá rozhodnout, co má smysl dělat právě teď.", [
      { href: "/situace/", label: "Řešit situaci" },
      { href: "/audit/", label: "Stav mapy" }
    ])}
    <section class="section">
      ${cardGrid(seasons.map((season) => `<article class="card">
        <p class="meta">${esc(season.months)}</p>
        <h2><a href="/sezony/${season.id}/">${esc(season.title)}</a></h2>
        <p>${esc(season.summary)}</p>
      </article>`))}
    </section>`
  }));

  for (const season of seasons) {
    write(`sezony/${season.id}/index.html`, page({
      title: season.title,
      url: `/sezony/${season.id}/`,
      description: season.summary,
      content: `${hero(season.title, `${season.months}: ${season.summary}`, [{ href: "/sezony/", label: "Celý rok" }])}
      <section class="section split">
        <article>
          <h2>Checklist</h2>
          ${list(season.checklist)}
        </article>
        <article>
          <h2>Rizika</h2>
          ${list(season.risks)}
        </article>
      </section>
      <section class="section">
        <h2>Navázaná témata</h2>
        <div class="pill-list">${linkedTopics(season.topics)}</div>
      </section>`
    }));
  }
}

function renderMonths() {
  write("kalendar/index.html", page({
    title: "Včelařský kalendář",
    url: "/kalendar/",
    description: "Měsíční včelařský kalendář: co sledovat, co nedělat a jaká jsou rizika od ledna do prosince.",
    content: `${hero("Včelařský kalendář", "Měsíční pohled doplňuje sezonní mapu. Pomáhá rozhodnout, co má smysl dělat právě teď.", [
      { href: "/sezony/", label: "Sezóny" },
      { href: "/zdravi/", label: "Zdravotní vrstva" }
    ])}
    <section class="section">
      ${cardGrid(months.map((month) => `<article class="card" data-month-id="${esc(month.id)}">
        <h2><a href="/kalendar/${month.id}/">${esc(month.title)}</a></h2>
        <p>${esc(month.summary)}</p>
        <p class="small"><strong>Rizika:</strong> ${esc(month.risks.join(", "))}</p>
      </article>`))}
    </section>`
  }));

  for (const month of months) {
    write(`kalendar/${month.id}/index.html`, page({
      title: month.title,
      url: `/kalendar/${month.id}/`,
      description: month.summary,
      content: `${hero(month.title, month.summary, [{ href: "/kalendar/", label: "Celý kalendář" }])}
      <section class="section split">
        <article>
          <h2>Co sledovat</h2>
          ${list(month.checklist)}
        </article>
        <article>
          <h2>Co nedělat</h2>
          ${list(month.dont)}
        </article>
      </section>
      <section class="section muted narrow">
        <h2>Rizika měsíce</h2>
        ${list(month.risks)}
      </section>
      <section class="section">
        <h2>Navázaná témata</h2>
        <div class="pill-list">${linkedTopics(month.topics)}</div>
      </section>`
    }));
  }
}

function renderBeginner() {
  write("zacatecnik/index.html", page({
    title: beginner.title,
    url: "/zacatecnik/",
    description: beginner.summary,
    content: `${hero(beginner.title, beginner.summary, [
      { href: "/zacatecnik/#mesice", label: "Vybrat měsíc" },
      { href: "/situace/", label: "Mám problém v úlu" },
      { href: "/kalendar/", label: "Celý kalendář" }
    ])}
    <section class="section split">
      <article>
        <h2>Než zasáhnete</h2>
        ${list(beginner.principles)}
      </article>
      <article>
        <h2>Rychlé situace</h2>
        ${cardGrid(beginner.situationAdvice.map((item) => {
          const situation = situationById.get(item.situationId);
          return `<article class="card">
            <h3><a href="/situace/${esc(item.situationId)}/">${esc(situation?.title || item.situationId)}</a></h3>
            <p>${esc(item.when)}</p>
            <p class="small"><strong>První krok:</strong> ${esc(item.firstStep)}</p>
          </article>`;
        }))}
      </article>
    </section>
    <section class="section" id="mesice">
      <h2>Podle měsíce</h2>
      ${cardGrid(beginner.monthAdvice.map((advice) => {
        const month = monthById.get(advice.monthId);
        return `<article class="card" data-month-id="${esc(advice.monthId)}">
          <p class="meta">${esc(month?.title || advice.monthId)}</p>
          <h3><a href="/zacatecnik/${esc(advice.monthId)}/">${esc(advice.priority)}</a></h3>
          <p>${esc(advice.firstStep)}</p>
          <p class="small"><strong>Kdy volat pomoc:</strong> ${esc(advice.callHelp)}</p>
        </article>`;
      }))}
    </section>`
  }));

  for (const advice of beginner.monthAdvice) {
    const month = monthById.get(advice.monthId);
    if (!month) continue;
    write(`zacatecnik/${advice.monthId}/index.html`, page({
      title: `Začátečník v měsíci ${month.title}`,
      url: `/zacatecnik/${advice.monthId}/`,
      description: `${month.title}: ${advice.priority}`,
      content: `${hero(`Začátečník: ${month.title}`, advice.priority, [
        { href: "/zacatecnik/", label: "Začátečnický rozcestník" },
        { href: `/kalendar/${month.id}/`, label: "Celý měsíc" }
      ])}
      <section class="section split">
        <article>
          <h2>První bezpečný krok</h2>
          <p>${esc(advice.firstStep)}</p>
          <h2>Co sledovat</h2>
          ${list(month.checklist)}
        </article>
        <article>
          <h2>Co teď nedělat</h2>
          ${list(month.dont)}
          <h2>Kdy volat pomoc</h2>
          <p>${esc(advice.callHelp)}</p>
        </article>
      </section>
      <section class="section muted narrow">
        <h2>Rizika měsíce</h2>
        ${list(month.risks)}
      </section>
      <section class="section split">
        <article>
          <h2>Typické situace</h2>
          <div class="pill-list">${linkedSituations(advice.situationIds)}</div>
        </article>
        <article>
          <h2>Navázaná témata</h2>
          <div class="pill-list">${linkedTopics(month.topics)}</div>
        </article>
      </section>`
    }));
  }
}

function renderSituations() {
  write("situace/index.html", page({
    title: "Situace v úlu",
    url: "/situace/",
    description: "Praktické situace pro začínající včelaře: oddělek, rojení, matka, zásoby, varroáza a podezření na nemoc.",
    content: `${hero("Situace v úlu", "Když potřebujete rozhodnout, co udělat teď a co raději ověřit s mentorem nebo veterinárními pravidly.", [
      { href: "/hledat/", label: "Hledat v mapě" },
      { href: "/zdroje/", label: "Zdroje" }
    ])}
    <section class="section">
      ${cardGrid(situations.map((situation) => `<article class="card">
        <h2><a href="/situace/${situation.id}/">${esc(situation.title)}</a></h2>
        <p>${esc(situation.summary)}</p>
        <p class="small"><strong>Pozor:</strong> ${esc(situation.warning)}</p>
      </article>`))}
    </section>`
  }));

  for (const situation of situations) {
    write(`situace/${situation.id}/index.html`, page({
      title: situation.title,
      url: `/situace/${situation.id}/`,
      description: situation.summary,
      content: `${hero(situation.title, situation.summary, [{ href: "/situace/", label: "Všechny situace" }])}
      <section class="section split">
        <article>
          <h2>Co udělat</h2>
          ${list(situation.steps)}
        </article>
        <article>
          <h2>Na co se zeptat</h2>
          ${list(situation.ask)}
        </article>
      </section>
      <section class="section muted narrow">
        <h2>Kdy zbystřit</h2>
        <p>${esc(situation.warning)}</p>
      </section>
      <section class="section">
        <h2>Navázaná témata</h2>
        <div class="pill-list">${linkedTopics(situation.topics)}</div>
      </section>`
    }));
  }
}

function renderHealth() {
  write("zdravi/index.html", page({
    title: "Zdraví a bezpečnost včel",
    url: "/zdravi/",
    description: "Zdravotní a bezpečnostní vrstva pro včelaře: varroáza, mor včelího plodu, loupež, hlad, bezmatečnost a otravy.",
    content: `${hero("Zdraví a bezpečnost", "Tady nejde o hrdinství. U zdravotních signálů je důležité měřit, zapisovat a vědět, kdy volat zkušenějšího člověka nebo postupovat podle SVS.", [
      { href: "/zdroje/", label: "Oficiální zdroje" },
      { href: "/situace/podezreni-na-nemoc/", label: "Podezření na nemoc" }
    ])}
    <section class="section">
      ${cardGrid(healthItems.map((item) => `<article class="card">
        <h2><a href="/zdravi/${item.id}/">${esc(item.title)}</a></h2>
        <p>${esc(item.summary)}</p>
        <p class="small"><strong>Kdy volat pomoc:</strong> ${esc(item.call)}</p>
      </article>`))}
    </section>`
  }));

  for (const item of healthItems) {
    write(`zdravi/${item.id}/index.html`, page({
      title: item.title,
      url: `/zdravi/${item.id}/`,
      description: item.summary,
      content: `${hero(item.title, item.summary, [{ href: "/zdravi/", label: "Zdraví a bezpečnost" }])}
      <section class="section split">
        <article>
          <h2>Signály</h2>
          ${list(item.signals)}
        </article>
        <article>
          <h2>První kroky</h2>
          ${list(item.do)}
        </article>
      </section>
      <section class="section muted narrow">
        <h2>Kdy volat pomoc</h2>
        <p>${esc(item.call)}</p>
      </section>
      <section class="section">
        <h2>Navázaná témata</h2>
        <div class="pill-list">${linkedTopics(item.topics)}</div>
      </section>`
    }));
  }
}

function renderTalks() {
  write("prednasky/index.html", page({
    title: "Přednášky",
    url: "/prednasky/",
    description: "Hotové osnovy přednášek o včelách podle publika, věku a dostupné techniky.",
    content: `${hero("Přednášky o včelách", "Praktické osnovy pro mluvení o včelách dětem i dospělým: co říct, co ukázat a jak si poradit bez techniky.", [
      { href: "/prednasky/vcely-rybarsky-tabor-10-let/", label: "Tábor pro děti" },
      { href: "/hledat/", label: "Hledat téma" }
    ])}
    <section class="section">
      ${cardGrid(talks.map((talk) => `<article class="card">
        <p class="meta">${esc(talk.audience)} · ${esc(talk.duration)}</p>
        <h2><a href="/prednasky/${talk.id}/">${esc(talk.title)}</a></h2>
        <p>${esc(talk.summary)}</p>
      </article>`))}
    </section>`
  }));

  for (const talk of talks) {
    const talkBase = `/prednasky/${talk.id}/`;
    write(`prednasky/${talk.id}/index.html`, page({
      title: talk.title,
      url: `/prednasky/${talk.id}/`,
      description: talk.summary,
      content: `${hero(talk.title, talk.summary, [
        { href: `${talkBase}tahak/`, label: "Tiskový tahák" },
        { href: `${talkBase}pracovni-list/`, label: "Pracovní list" },
        { href: `${talkBase}karticky/`, label: "Kartičky" },
        { href: `${talkBase}varianty/`, label: "15/30/45 min" }
      ])}
      <section class="section split">
        <article>
          <h2>Pro koho</h2>
          <p><strong>Věk:</strong> ${esc(talk.audience)}</p>
          <p><strong>Délka:</strong> ${esc(talk.duration)}</p>
          <p>${esc(talk.goal)}</p>
        </article>
        <article>
          <h2>Začátek</h2>
          <p>${esc(talk.opening)}</p>
        </article>
      </section>
      <section class="section">
        <h2>Osnova přednášky</h2>
        ${cardGrid(talk.outline.map((part) => `<article class="card">
          <p class="meta">${esc(part.minutes)}</p>
          <h3>${esc(part.title)}</h3>
          ${list(part.points)}
          <p class="small"><strong>Aktivita:</strong> ${esc(part.activity)}</p>
        </article>`))}
      </section>
      <section class="section">
        <h2>Podle věku</h2>
        ${cardGrid(talk.ageSections.map((section) => `<article class="card">
          <p class="meta">${esc(section.age)}</p>
          <h3>${esc(section.focus)}</h3>
          <h4>Držet</h4>
          ${list(section.keep)}
          <h4>Nechat stranou</h4>
          ${list(section.avoid)}
        </article>`))}
      </section>
      <section class="section split">
        <article>
          <h2>Co vzít s sebou</h2>
          ${list(talk.props)}
        </article>
        <article>
          <h2>Materiály</h2>
          <div class="pill-list">
            <a class="pill" href="/prednasky/${talk.id}/tahak/">Tiskový tahák</a>
            <a class="pill" href="/prednasky/${talk.id}/pracovni-list/">Pracovní list</a>
            <a class="pill" href="/prednasky/${talk.id}/karticky/">Kartičky</a>
            <a class="pill" href="/prednasky/${talk.id}/varianty/">Varianty délky</a>
          </div>
          <h2>Navázaná témata</h2>
          <div class="pill-list">${linkedTopics(talk.relatedTopics)}</div>
        </article>
      </section>
      <section class="section muted">
        <h2>${esc(talk.noTechChecklist.title)}</h2>
        <div class="split">
          <article>
            <h3>Před začátkem</h3>
            ${list(talk.noTechChecklist.before)}
            <h3>Když se zaseknete</h3>
            ${list(talk.noTechChecklist.ifStuck)}
          </article>
          <article>
            <h3>Během mluvení</h3>
            ${list(talk.noTechChecklist.during)}
            <h3>Poslední věta</h3>
            <p>${esc(talk.noTechChecklist.closing)}</p>
          </article>
        </div>
      </section>`
    }));

    write(`prednasky/${talk.id}/tahak/index.html`, page({
      title: `${talk.title} - tahák`,
      url: `/prednasky/${talk.id}/tahak/`,
      description: `Tiskový tahák pro přednášku ${talk.title}.`,
      content: `${hero(talk.handout.title, talk.handout.coreMessage, [{ href: talkBase, label: "Zpět na přednášku" }])}
      <section class="section narrow print-sheet">
        ${printButton()}
        <h2>První minuta</h2>
        ${list(talk.handout.firstMinute)}
        <h2>Osnova do kapsy</h2>
        ${list(talk.handout.pocketOutline)}
        <h2>Otázky na děti</h2>
        ${list(talk.handout.questions)}
        <h2>Když se něco pokazí</h2>
        ${list(talk.handout.emergency)}
        <h2>Poslední věta</h2>
        <p>${esc(talk.handout.closing)}</p>
      </section>`
    }));

    write(`prednasky/${talk.id}/pracovni-list/index.html`, page({
      title: `${talk.title} - pracovní list`,
      url: `/prednasky/${talk.id}/pracovni-list/`,
      description: `Pracovní list a mini kvíz pro přednášku ${talk.title}.`,
      content: `${hero(talk.worksheet.title, talk.worksheet.intro, [{ href: talkBase, label: "Zpět na přednášku" }])}
      <section class="section narrow print-sheet worksheet">
        ${printButton()}
        <h2>Mini kvíz</h2>
        ${talk.worksheet.quiz.map((item, index) => `<article class="worksheet-item">
          <p><strong>${index + 1}. ${esc(item.question)}</strong></p>
          <p class="write-line"></p>
        </article>`).join("")}
        <h2>Spoj dvojice</h2>
        <div class="split">
          <article>${list(talk.worksheet.matching.map((item) => item.left))}</article>
          <article>${list(talk.worksheet.matching.map((item) => item.right))}</article>
        </div>
        <h2>Kreslení</h2>
        <p>${esc(talk.worksheet.drawPrompt)}</p>
        <div class="draw-box"></div>
        <h2>Bezpečnost</h2>
        <p>${esc(talk.worksheet.safetyRule)}</p>
        <p class="write-line"></p>
        <h2>Můj slib pro přírodu</h2>
        <p>${esc(talk.worksheet.pledge)}</p>
        <p class="write-line"></p>
      </section>`
    }));

    write(`prednasky/${talk.id}/karticky/index.html`, page({
      title: `${talk.title} - kartičky`,
      url: `/prednasky/${talk.id}/karticky/`,
      description: `Tisknutelné kartičky rolí pro přednášku ${talk.title}.`,
      content: `${hero("Kartičky pro aktivitu", "Vytisknout, rozstříhat a rozdat dětem při aktivitě bez techniky.", [{ href: talkBase, label: "Zpět na přednášku" }])}
      <section class="section print-sheet">
        ${printButton()}
        <div class="card-grid-print">
          ${talk.cards.map((card) => `<article class="role-card">
            <h2>${esc(card.title)}</h2>
            <p><strong>Role:</strong> ${esc(card.role)}</p>
            <p><strong>Úkol:</strong> ${esc(card.prompt)}</p>
          </article>`).join("")}
        </div>
      </section>`
    }));

    write(`prednasky/${talk.id}/varianty/index.html`, page({
      title: `${talk.title} - varianty délky`,
      url: `/prednasky/${talk.id}/varianty/`,
      description: `Varianty přednášky ${talk.title} pro 15, 30 a 45 minut.`,
      content: `${hero("Varianty 15 / 30 / 45 minut", "Když se změní čas, publikum nebo energie dětí, držte se jedné z připravených linek.", [{ href: talkBase, label: "Zpět na přednášku" }])}
      <section class="section">
        ${cardGrid(talk.durationPlans.map((plan) => `<article class="card">
          <p class="meta">${esc(plan.label)}</p>
          <h2>${esc(plan.useWhen)}</h2>
          <h3>Průběh</h3>
          ${list(plan.flow)}
          <h3>Musí zaznít</h3>
          ${list(plan.mustSay)}
        </article>`))}
      </section>`
    }));
  }
}

function renderSources() {
  write("zdroje/index.html", page({
    title: "Zdroje",
    url: "/zdroje/",
    description: "Odborné a oficiální zdroje pro Mapu včelaření.",
    content: `${hero("Zdroje", "Mapa má být praktická, ale u zdraví včel a povinností musí stát na ověřitelných zdrojích.", [
      { href: "/o-mape/", label: "O mapě" }
    ])}
    <section class="section">
      ${cardGrid(sources.map((source) => `<article class="card">
        <h2><a href="${esc(source.url)}">${esc(source.title)}</a></h2>
        <p>${esc(source.note)}</p>
      </article>`))}
    </section>`
  }));
}

function renderReview() {
  write("overit/index.html", page({
    title: review.title,
    url: "/overit/",
    description: review.summary,
    content: `${hero(review.title, review.summary, [
      { href: "/pokryti/", label: "Pokrytí PSNV" },
      { href: "/audit/", label: "Technický audit" }
    ])}
    <section class="section">
      ${cardGrid(review.items.map((item) => `<article class="card">
        <p class="meta">${esc(item.priority)}</p>
        <h2>${esc(item.area)}</h2>
        <p><strong>Riziko:</strong> ${esc(item.risk)}</p>
        <p><strong>Ověřit:</strong> ${esc(item.check)}</p>
        <div class="pill-list">${linkedInternal(item.links)}</div>
      </article>`))}
    </section>`
  }));
}

function renderCoverage() {
  write("pokryti/index.html", page({
    title: coverage.title,
    url: "/pokryti/",
    description: coverage.summary,
    content: `${hero(coverage.title, coverage.summary, [
      { href: "/overit/", label: "Co ověřit" },
      { href: "/oblasti/", label: "Oblasti" }
    ])}
    <section class="section">
      ${cardGrid(coverage.modules.map((module) => `<article class="card">
        <p class="meta">${esc(module.status)}</p>
        <h2>${esc(module.title)}</h2>
        <p>${esc(module.note)}</p>
        <div class="pill-list">${linkedTopics(module.topicIds)}</div>
      </article>`))}
    </section>
    <section class="section muted narrow">
      <h2>Jak číst audit</h2>
      <p>Stav je pracovní. Slouží k hledání mezer a k odborné kontrole, ne jako náhrada učebnic, kurzů nebo aktuálních metodik.</p>
    </section>`
  }));
}

function renderSearch() {
  write("hledat/index.html", page({
    title: "Hledat",
    url: "/hledat/",
    description: "Vyhledávání ve včelařských tématech, sezónách a situacích.",
    content: `${hero("Hledat v mapě", "Zadejte rojení, oddělek, zásoby, varroáza, medobraní nebo evidenci.", [])}
    <section class="section narrow">
      <label class="search-label" for="search-input">Hledaný výraz</label>
      <input class="search-input" id="search-input" type="search" placeholder="např. varroáza, oddělek, zásoby">
      <div class="filters" aria-label="Filtry výsledků">
        <button data-filter="all" class="active">Vše</button>
        <button data-filter="topic">Témata</button>
        <button data-filter="season">Sezóny</button>
        <button data-filter="month">Měsíce</button>
        <button data-filter="beginner">Začátečník</button>
        <button data-filter="situation">Situace</button>
        <button data-filter="health">Zdraví</button>
        <button data-filter="talk">Přednášky</button>
        <button data-filter="review">Ověřit</button>
        <button data-filter="coverage">Pokrytí</button>
      </div>
      <div id="search-results" class="results" aria-live="polite"></div>
    </section>`
  }));
}

function renderAudit() {
  const linkedTopicIds = new Set([
    ...seasons.flatMap((season) => season.topics),
    ...months.flatMap((month) => month.topics),
    ...situations.flatMap((situation) => situation.topics),
    ...healthItems.flatMap((item) => item.topics)
  ]);
  const missingLinks = [...linkedTopicIds].filter((id) => !topicById.has(id));
  const topicCoverage = topics.filter((topic) => topic.know?.length >= 3 && topic.practice && topic.mistake && topic.next).length;
  const areaCoverage = areas.filter((area) => area.topics.length >= 6).length;

  write("audit/index.html", page({
    title: "Audit mapy",
    url: "/audit/",
    description: "Stav pokrytí první verze Mapy včelaření.",
    content: `${hero("Audit mapy", "První kontrola, jestli má mapa osnovu, sezóny, situace a navázaná témata.", [
      { href: "/zdroje/", label: "Zdroje" }
    ])}
    <section class="section cards-2">
      <article class="metric"><strong>${areas.length}</strong><span>oblastí</span></article>
      <article class="metric"><strong>${topics.length}</strong><span>témat</span></article>
      <article class="metric"><strong>${months.length}</strong><span>měsíců</span></article>
      <article class="metric"><strong>${healthItems.length}</strong><span>zdravotních témat</span></article>
      <article class="metric"><strong>${beginner.monthAdvice.length}</strong><span>měsíců pro začátečníka</span></article>
      <article class="metric"><strong>${talks.length}</strong><span>přednášek</span></article>
      <article class="metric"><strong>${review.items.length}</strong><span>věcí k ověření</span></article>
      <article class="metric"><strong>${coverage.modules.length}</strong><span>bloky PSNV auditu</span></article>
    </section>
    <section class="section">
      <h2>Pokrytí témat</h2>
      <p>${topicCoverage}/${topics.length} témat má znalostní body, praktický krok, častou chybu a návaznost.</p>
      <p>${areaCoverage}/${areas.length} oblastí má aspoň 6 témat.</p>
      <p>${missingLinks.length === 0 ? "Všechny odkazy ze sezón a situací míří na existující témata." : `Chybějící odkazy: ${esc(missingLinks.join(", "))}`}</p>
    </section>
    <section class="section">
      <h2>Další obsahový krok</h2>
      <p>Doplnit přesnější osnovu podle PSNV I-IV, ale vlastními slovy a s citací zdrojů. Potom projít obsah s aktivním včelařem a veterinární část opřít o aktuální pravidla.</p>
      <div class="pill-list"><a class="pill" href="/overit/">Co ověřit s člověkem</a><a class="pill" href="/pokryti/">Pokrytí PSNV I-IV</a></div>
    </section>`
  }));
}

function renderAbout() {
  write("o-mape/index.html", page({
    title: "O mapě",
    url: "/o-mape/",
    description: "Jak je Mapa včelaření postavená a co nenahrazuje.",
    content: `${hero("O mapě", "Mapa včelaření má pomoci s orientací. Nenahrazuje kurz, mentora ani aktuální veterinární pravidla.", [
      { href: "/zdroje/", label: "Zdroje" },
      { href: "/audit/", label: "Audit" }
    ])}
    <section class="section narrow">
      <h2>Princip</h2>
      <p>Osnova vychází z běžné logiky včelařského vzdělávání: začátek, biologie, vybavení, sezóna, rojení, zdraví, produkty, povinnosti a pokročilejší praxe. Nad tím je praktická vrstva podle měsíců, sezón a situací v úlu.</p>
      <h2>Co mapa není</h2>
      <p>Není to opis učebnic, veterinární metodika ani náhrada zkušeného mentora. U zdravotních podezření a povinností vždy ověřujte aktuální oficiální pravidla.</p>
    </section>`
  }));
}

function renderStaticAssets() {
  const searchItems = [
    ...topics.map((topic) => ({ type: "topic", title: topic.title, text: `${topic.summary} ${topic.mistake} ${topic.areaTitle}`, url: publicPath(`/tema/${topic.id}/`) })),
    ...seasons.map((season) => ({ type: "season", title: season.title, text: `${season.months} ${season.summary} ${season.risks.join(" ")}`, url: publicPath(`/sezony/${season.id}/`) })),
    ...months.map((month) => ({ type: "month", title: month.title, text: `${month.summary} ${month.risks.join(" ")} ${month.checklist.join(" ")}`, url: publicPath(`/kalendar/${month.id}/`) })),
    ...situations.map((situation) => ({ type: "situation", title: situation.title, text: `${situation.summary} ${situation.warning} ${situation.steps.join(" ")}`, url: publicPath(`/situace/${situation.id}/`) })),
    ...healthItems.map((item) => ({ type: "health", title: item.title, text: `${item.summary} ${item.signals.join(" ")} ${item.do.join(" ")}`, url: publicPath(`/zdravi/${item.id}/`) })),
    { type: "beginner", title: beginner.title, text: `${beginner.summary} ${beginner.principles.join(" ")} ${beginner.monthAdvice.map((item) => `${item.priority} ${item.firstStep}`).join(" ")}`, url: publicPath("/zacatecnik/") },
    ...beginner.monthAdvice.map((advice) => {
      const month = monthById.get(advice.monthId);
      return { type: "beginner", title: `Začátečník: ${month?.title || advice.monthId}`, text: `${advice.priority} ${advice.firstStep} ${advice.callHelp}`, url: publicPath(`/zacatecnik/${advice.monthId}/`) };
    }),
    ...talks.map((talk) => ({ type: "talk", title: talk.title, text: `${talk.summary} ${talk.audience} ${talk.goal} ${talk.outline.map((part) => `${part.title} ${part.points.join(" ")}`).join(" ")} ${talk.handout?.coreMessage || ""} ${talk.worksheet?.title || ""}`, url: publicPath(`/prednasky/${talk.id}/`) })),
    { type: "review", title: review.title, text: `${review.summary} ${review.items.map((item) => `${item.area} ${item.risk} ${item.check} ${item.priority}`).join(" ")}`, url: publicPath("/overit/") },
    { type: "coverage", title: coverage.title, text: `${coverage.summary} ${coverage.modules.map((module) => `${module.title} ${module.status} ${module.note}`).join(" ")}`, url: publicPath("/pokryti/") },
    ...areas.map((area) => ({ type: "area", title: area.title, text: `${area.summary} ${area.why}`, url: publicPath(`/oblasti/${area.id}/`) }))
  ];

  write("assets/search-data.js", `window.SEARCH_DATA = ${JSON.stringify(searchItems, null, 2)};\n`);
  write("assets/app.js", `(() => {
  const monthIds = ["leden", "unor", "brezen", "duben", "kveten", "cerven", "cervenec", "srpen", "zari", "rijen", "listopad", "prosinec"];
  const currentMonthId = monthIds[new Date().getMonth()];
  document.querySelectorAll(\`[data-month-id="\${currentMonthId}"]\`).forEach((item) => {
    item.classList.add("is-current");
    item.setAttribute("aria-current", "date");
    const meta = item.querySelector(".meta");
    if (meta && !meta.textContent.includes("teď")) meta.textContent = \`\${meta.textContent} · teď\`;
  });

  const checked = JSON.parse(localStorage.getItem("mapaVcelareniChecked") || "{}");
  document.querySelectorAll("[data-topic-check]").forEach((input) => {
    const id = input.getAttribute("data-topic-check");
    input.checked = Boolean(checked[id]);
    input.addEventListener("change", () => {
      checked[id] = input.checked;
      localStorage.setItem("mapaVcelareniChecked", JSON.stringify(checked));
    });
  });

  const searchInput = document.querySelector("#search-input");
  const results = document.querySelector("#search-results");
  let filter = "all";
  const labels = { topic: "Téma", season: "Sezóna", month: "Měsíc", beginner: "Začátečník", situation: "Situace", health: "Zdraví", talk: "Přednáška", review: "Ověřit", coverage: "Pokrytí", area: "Oblast" };
  function renderSearch() {
    if (!searchInput || !results || !window.SEARCH_DATA) return;
    const q = searchInput.value.trim().toLowerCase();
    const items = window.SEARCH_DATA
      .filter((item) => filter === "all" || item.type === filter)
      .filter((item) => !q || \`\${item.title} \${item.text}\`.toLowerCase().includes(q))
      .slice(0, 24);
    results.innerHTML = items.map((item) => \`<a class="result" href="\${item.url}"><span>\${labels[item.type] || item.type}</span><strong>\${item.title}</strong><small>\${item.text.slice(0, 140)}</small></a>\`).join("") || "<p>Nic jsem nenašla. Zkuste obecnější výraz.</p>";
  }
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      filter = button.getAttribute("data-filter");
      document.querySelectorAll("[data-filter]").forEach((b) => b.classList.toggle("active", b === button));
      renderSearch();
    });
  });
  searchInput?.addEventListener("input", renderSearch);
  renderSearch();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("${SITE.basePath}/sw.js").catch(() => {});
  }
})();\n`);
  write("assets/style.css", fs.readFileSync(path.join(ROOT, "assets-template.css"), "utf8"));
  write("assets/favicon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#f2b705"/><path d="M17 32h30M22 22h20M22 42h20" stroke="#1f2933" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="32" r="9" fill="none" stroke="#1f2933" stroke-width="4"/></svg>`);
  write("manifest.webmanifest", JSON.stringify({
    name: SITE.title,
    short_name: "Včelaření",
    start_url: `${SITE.basePath}/`,
    scope: `${SITE.basePath}/`,
    display: "standalone",
    background_color: "#fffaf0",
    theme_color: "#f2b705",
    icons: [{ src: `${SITE.basePath}/assets/favicon.svg`, sizes: "64x64", type: "image/svg+xml" }]
  }, null, 2));
  write("sw.js", `const CACHE = "mapa-vcelareni-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(["${SITE.basePath}/", "${SITE.basePath}/oblasti/", "${SITE.basePath}/sezony/", "${SITE.basePath}/kalendar/", "${SITE.basePath}/zacatecnik/", "${SITE.basePath}/situace/", "${SITE.basePath}/zdravi/", "${SITE.basePath}/prednasky/", "${SITE.basePath}/overit/", "${SITE.basePath}/pokryti/", "${SITE.basePath}/hledat/", "${SITE.basePath}/assets/style.css", "${SITE.basePath}/assets/app.js", "${SITE.basePath}/assets/search-data.js"])));
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});\n`);
  write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE.baseUrl}/sitemap.xml\n`);
  write("llms.txt", `# ${SITE.title}\n\nPrakticka mapa vcelareni: oblasti, sezony, situace, temata a zdroje.\n`);
  write(".nojekyll", "");
}

function renderSitemap() {
  const urls = [
    "/",
    "/oblasti/",
    ...areas.map((area) => `/oblasti/${area.id}/`),
    ...topics.map((topic) => `/tema/${topic.id}/`),
    "/sezony/",
    ...seasons.map((season) => `/sezony/${season.id}/`),
    "/kalendar/",
    ...months.map((month) => `/kalendar/${month.id}/`),
    "/zacatecnik/",
    ...beginner.monthAdvice.map((advice) => `/zacatecnik/${advice.monthId}/`),
    "/situace/",
    ...situations.map((situation) => `/situace/${situation.id}/`),
    "/zdravi/",
    ...healthItems.map((item) => `/zdravi/${item.id}/`),
    "/prednasky/",
    ...talks.map((talk) => `/prednasky/${talk.id}/`),
    ...talks.flatMap((talk) => [`/prednasky/${talk.id}/tahak/`, `/prednasky/${talk.id}/pracovni-list/`, `/prednasky/${talk.id}/karticky/`, `/prednasky/${talk.id}/varianty/`]),
    "/overit/",
    "/pokryti/",
    "/hledat/",
    "/audit/",
    "/zdroje/",
    "/o-mape/"
  ];
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${SITE.baseUrl}${url}</loc></url>`).join("\n")}\n</urlset>\n`);
  write("404.html", page({ title: "Stránka nenalezena", url: "/404.html", content: hero("Stránka nenalezena", "Zkuste vyhledávání nebo hlavní rozcestníky.", [{ href: "/hledat/", label: "Hledat" }, { href: "/", label: "Domů" }]) }));
}

function mirrorDocs() {
  const docs = path.join(ROOT, "docs");
  fs.rmSync(docs, { recursive: true, force: true });
  fs.mkdirSync(docs, { recursive: true });
  const entries = fs.readdirSync(ROOT, { withFileTypes: true })
    .filter((entry) => ![".git", ".github", "data", "scripts", "node_modules", "docs"].includes(entry.name))
    .filter((entry) => !entry.name.endsWith(".json") || entry.name === "manifest.webmanifest");
  for (const entry of entries) {
    const source = path.join(ROOT, entry.name);
    const target = path.join(docs, entry.name);
    if (entry.isDirectory()) fs.cpSync(source, target, { recursive: true });
    else if (entry.isFile() && /^(index|404)\.html$|^sitemap\.xml$|^robots\.txt$|^manifest\.webmanifest$|^sw\.js$|^llms\.txt$|^\.nojekyll$/.test(entry.name)) fs.copyFileSync(source, target);
  }
}

function main() {
  rmGenerated();
  renderHome();
  renderAreas();
  renderTopics();
  renderSeasons();
  renderMonths();
  renderBeginner();
  renderSituations();
  renderHealth();
  renderTalks();
  renderReview();
  renderCoverage();
  renderSources();
  renderSearch();
  renderAudit();
  renderAbout();
  renderStaticAssets();
  renderSitemap();
  mirrorDocs();
  console.log(`Built ${topics.length} topics, ${areas.length} areas, ${seasons.length} seasons, ${situations.length} situations.`);
}

main();
