// Invasional meltdown, three readings: client-side app. No dependencies.
// All content comes from ../data/*.json; this file only renders it.

const FILES = ["hypothesis", "sources", "studies", "criteria", "differences", "evidence", "quote_check"];
const DIMS = ["H", "O", "C", "E"];
const LEVELS = ["individual", "population", "community", "ecosystem"];
const REVIEW_TEXT = {
  ai_draft: "AI draft · awaiting human check",
  verified: "Checked against the paper",
  corrected: "Corrected after human check",
};
const STATUS_TEXT = {
  measured: "Measured",
  proxy: "Proxy / partial",
  inferred: "Inferred only",
  absent: "Not tested",
  opposite: "Opposite found",
};
const TYPE_TEXT = { meaning: "Meaning", measurement: "Measurement", context: "Context" };

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const storage = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode: ignore */ } },
};

let D = null; // all data
let currentView = null;
let lastOpener = null;
const itemIndex = new Map(); // "study.ID" -> { study, dim, item }

// ---------------------------------------------------------------- boot
init().catch((err) => {
  console.error(err);
  $("#view").innerHTML = `<div class="card" style="padding:20px"><h2>Could not load the data</h2>
    <p>${esc(err.message)}</p><p class="muted">If you opened index.html directly from disk, start a local server
    (<code>python3 -m http.server</code>) and open <code>http://localhost:8000</code>.</p></div>`;
});

async function init() {
  const loaded = await Promise.all(
    FILES.map((f) =>
      fetch(`data/${f}.json`).then((r) => {
        if (!r.ok) throw new Error(`data/${f}.json: HTTP ${r.status}`);
        return r.json();
      })
    )
  );
  D = Object.fromEntries(FILES.map((f, i) => [f, loaded[i]]));
  D.studyList = D.studies.studies;
  D.study = Object.fromEntries(D.studyList.map((s) => [s.id, s]));
  for (const s of D.studyList)
    for (const dim of DIMS) for (const item of s.hoce[dim].items) itemIndex.set(`${s.id}.${item.id}`, { study: s, dim, item });

  $("#drawer-close").addEventListener("click", () => closeDrawer(true));
  $("#scrim").addEventListener("click", () => closeDrawer(true));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isDrawerOpen()) closeDrawer(true); });
  $("#download-jsonld").addEventListener("click", downloadJsonLd);
  window.addEventListener("hashchange", route);
  route();
}

// ---------------------------------------------------------------- routing
function parseHash() {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  const [view, ...args] = raw.split("/").filter(Boolean);
  return { view: ["start", "compare", "meaning", "evidence"].includes(view) ? view : "compare", args };
}

function route() {
  const { view, args } = parseHash();
  if (view !== currentView) {
    closeDrawer(false);
    currentView = view;
    $$(".tabs a").forEach((a) => {
      if (a.dataset.view === view) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    const render = { start: renderStart, compare: renderCompare, meaning: renderMeaning, evidence: renderEvidence }[view];
    $("#view").innerHTML = render();
    wire[view]?.();
    document.title = `${{ start: "Start", compare: "Compare H-O-C-E", meaning: "Meaning vs measurement", evidence: "Evidence" }[view]} · Invasional meltdown, three readings`;
    window.scrollTo({ top: 0 });
  }
  if (view === "compare" && args.length >= 2 && D.study[args[0]] && DIMS.includes(args[1])) {
    openCellDrawer(args[0], args[1], args[2]);
  } else if (view === "meaning" && args[0] && D.differences.differences.some((d) => d.id === args[0])) {
    openDiffDrawer(args[0]);
  } else if (isDrawerOpen()) {
    closeDrawer(false);
  }
}

function setHashQuiet(hash) {
  if (location.hash !== hash) history.replaceState(null, "", hash);
}

// ---------------------------------------------------------------- small render helpers
const studyChip = (s) => `<span class="chip study" style="--c:var(--${s.id})">${esc(s.short)}</span>`;
const verdictChip = (v, prefix = "") => `<span class="chip v-${esc(v)}">${esc(prefix)}${esc(v)}</span>`;
const typeChip = (t) => `<span class="chip t-${t}">${TYPE_TEXT[t]}</span>`;
const sym = (status) => `<i class="sym ${status}" aria-hidden="true"></i>`;

function srcChip(id, where) {
  const src = D.sources[id];
  const label = id.replace(/(\d{4})$/, " $1").replace(/^SVH/, "Simberloff & Von Holle").replace(/^HiK$/, "Hi Knowledge");
  const title = `${src?.cite ?? id}${where ? ` | ${where}` : ""}`;
  const href = src?.doi ? `https://doi.org/${src.doi}` : src?.url;
  return `<a class="chip src" href="${esc(href)}" target="_blank" rel="noopener" title="${esc(title)}">${esc(label)}</a>`;
}

function pageLabel(study, page) {
  return study.printed_page_offset ? `p. ${page + study.printed_page_offset} (PDF p. ${page})` : `p. ${page}`;
}

function pagesOf(study, dim) {
  return [...new Set(study.hoce[dim].items.map((i) => i.loc.pdf_page))].sort((a, b) => a - b);
}

function renderItem(study, dim, item) {
  const loc = item.loc;
  const parts = [
    `<span>${esc(pageLabel(study, loc.pdf_page))}</span>`,
    `<span>${esc(loc.section)}</span>`,
    loc.figure ? `<span>${esc(loc.figure)}</span>` : "",
    loc.table ? `<span>${esc(loc.table)}</span>` : "",
  ].filter(Boolean).join('<span class="sep">·</span>');
  const link = `${location.pathname}#compare/${study.id}/${dim}/${item.id}`;
  return `<article class="item" id="item-${study.id}-${item.id}" style="--c:var(--${study.id})">
    <div class="item-top"><h3>${esc(item.label)}</h3><span class="iid">${dim}·${esc(item.id)}</span></div>
    <p>${esc(item.text)}</p>
    <blockquote>${esc(item.quote)}</blockquote>
    <div class="loc">${parts}</div>
    <div class="item-actions">
      <a class="btn small primary" href="${esc(study.pdf)}#page=${loc.pdf_page}" target="_blank" rel="noopener">Open PDF · ${esc(pageLabel(study, loc.pdf_page).split(" (")[0])}</a>
      <button type="button" class="btn small" data-copy="${esc(link)}">Copy link</button>
      <span class="review ${esc(item.review)}" title="Human review status of this field">${esc(REVIEW_TEXT[item.review] ?? item.review)}</span>
    </div>
    ${item.correction_note ? `<p class="small muted" style="margin-top:8px">Correction: ${esc(item.correction_note)}</p>` : ""}
  </article>`;
}

function renderRefs(refs) {
  const byStudy = new Map();
  for (const r of refs) {
    const hit = itemIndex.get(r);
    if (!hit) continue;
    if (!byStudy.has(hit.study.id)) byStudy.set(hit.study.id, []);
    byStudy.get(hit.study.id).push(hit);
  }
  return [...byStudy.entries()].map(([sid, hits]) =>
    `<p class="ref-study" style="--c:var(--${sid})">${esc(D.study[sid].short)}</p>` +
    hits.map((h) => renderItem(h.study, h.dim, h.item)).join("")
  ).join("");
}

// ---------------------------------------------------------------- drawer
function isDrawerOpen() { return $("#drawer").getAttribute("aria-hidden") === "false"; }

function openDrawer({ kicker, title, color, html, focusId }) {
  const drawer = $("#drawer");
  lastOpener = document.activeElement;
  drawer.style.setProperty("--c", color ?? "var(--accent)");
  $("#drawer-kicker").textContent = kicker;
  $("#drawer-title").textContent = title;
  $("#drawer-body").innerHTML = html;
  $("#drawer-body").scrollTop = 0;
  drawer.setAttribute("aria-hidden", "false");
  $("#scrim").hidden = false;
  wireCopyButtons($("#drawer-body"));
  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) { el.scrollIntoView({ block: "start" }); el.classList.add("flash"); }
  }
  $("#drawer-close").focus({ preventScroll: true });
}

function closeDrawer(updateHash) {
  const drawer = $("#drawer");
  if (!isDrawerOpen()) return;
  drawer.setAttribute("aria-hidden", "true");
  $("#scrim").hidden = true;
  $$(".cell.active").forEach((c) => c.classList.remove("active"));
  if (updateHash) setHashQuiet(`#${currentView}`);
  if (lastOpener && document.contains(lastOpener)) lastOpener.focus({ preventScroll: true });
}

function openCellDrawer(sid, dim, itemId) {
  const s = D.study[sid];
  const d = s.hoce[dim];
  $$(".cell.active").forEach((c) => c.classList.remove("active"));
  $(`.cell[data-study="${sid}"][data-dim="${dim}"]`)?.classList.add("active");
  openDrawer({
    kicker: `${s.short} · ${dim} · ${D.studies.dimensions[dim].name}`,
    title: D.studies.dimensions[dim].question,
    color: `var(--${sid})`,
    html: `<p class="drawer-sum">${esc(d.summary)}</p>
      <p class="small muted">${esc(s.title)}. ${esc(s.journal)}. <a href="https://doi.org/${esc(s.doi)}" target="_blank" rel="noopener">doi:${esc(s.doi)}</a> · ${esc(s.license)}</p>
      ${d.items.map((it) => renderItem(s, dim, it)).join("")}`,
    focusId: itemId ? `item-${sid}-${itemId}` : null,
  });
}

function openDiffDrawer(id) {
  const d = D.differences.differences.find((x) => x.id === id);
  openDrawer({
    kicker: `${id} · ${TYPE_TEXT[d.type]} difference`,
    title: d.title,
    color: `var(--${d.type})`,
    html: `<p class="drawer-sum">${esc(d.why)}</p>${renderRefs(d.refs)}`,
  });
}

function openCriterionDrawer(cid, sid) {
  const c = D.criteria.criteria.find((x) => x.id === cid);
  const cell = c.cells[sid];
  openDrawer({
    kicker: `${cid} · ${D.study[sid].short}`,
    title: c.name,
    color: `var(--${sid})`,
    html: `<p class="drawer-sum"><b>${STATUS_TEXT[cell.status]}.</b> ${esc(cell.value)}</p>
      <p class="small muted">${esc(c.definition)}</p>
      <div class="chips" style="margin-bottom:6px">${c.grounding.map((g) => srcChip(g.source, g.where)).join("")}</div>
      ${renderRefs(cell.refs)}`,
  });
}

function wireCopyButtons(root) {
  $$("[data-copy]", root).forEach((b) =>
    b.addEventListener("click", async () => {
      const url = new URL(b.dataset.copy, location.href).href;
      try { await navigator.clipboard.writeText(url); b.textContent = "Copied"; }
      catch { prompt("Copy this link:", url); }
      setTimeout(() => (b.textContent = "Copy link"), 1500);
    })
  );
}

// ---------------------------------------------------------------- START
function renderStart() {
  const h = D.hypothesis;
  const cards = D.studyList.map((s) => {
    const ev = D.evidence.studies[s.id];
    return `<article class="card study-card" style="--c:var(--${s.id})">
      <div class="chips">${s.badges.map((b) => `<span class="chip badge">${esc(b)}</span>`).join("")}</div>
      <h3>${esc(s.short)}</h3>
      <p class="q">${esc(s.tagline)}</p>
      <p class="small muted" style="margin:0">${esc(s.journal)}</p>
      <div class="foot-row">${verdictChip(ev.expert.verdict, "Expert label: ")}
        <a class="btn small" href="#compare/${s.id}/H">Read its H-O-C-E →</a></div>
    </article>`;
  }).join("");

  // where the three studies sit in the Hi Knowledge hierarchy (from the expert coding)
  const interMap = { "A - B": "1.1", "A = B": "1.2", "Multi species interaction": "1.3" };
  const lvlMap = { Individual: "2.1", Population: "2.2", Community: "2.3", Ecosystem: "2.4" };
  const hits = {};
  for (const s of D.studyList) {
    const e = D.evidence.studies[s.id].expert;
    for (const node of [interMap[e.interaction], lvlMap[e.level]]) (hits[node] ??= []).push(s.id);
  }
  const branch = (b) => `<div><p class="kicker">${esc(b.id)} · ${esc(b.name)}</p><ul>${b.children.map((n) =>
    `<li title="${esc(n.note)}"><span>${esc(n.id)} ${esc(n.name)}</span><span class="dots">${(hits[n.id] ?? []).map((sid) =>
      `<i class="dot" style="--c:var(--${sid})" title="${esc(D.study[sid].short)}"></i>`).join("")}</span></li>`).join("")}</ul></div>`;

  return `
  <section class="hero">
    <div>
      <p class="kicker">Hi Knowledge hypothesis · EcoAIRE screening task</p>
      <h1>What would count as an invasional meltdown?</h1>
      <p class="lede">${esc(h.plain_language)} This app shows how three freshwater studies turn that idea into a test,
        and why two of them support it while one does not.</p>
      <div class="takeaway">
        <strong>The short answer</strong>
        The studies do not disagree about the facts. They test different parts of the hypothesis:
        survival of an invader, harm to natives, or the net effect of two competing invaders.
        <a href="#meaning">See the meaning vs measurement breakdown →</a>
      </div>
    </div>
    <div>
      <div class="card definition">
        <p class="kicker">Hi Knowledge definition</p>
        <blockquote>${esc(h.hik_definition.text)}</blockquote>
        <div class="who">${srcChip("HiK", h.hik_definition.where)}</div>
      </div>
      <div class="card definition">
        <p class="kicker">Original wording, 1999</p>
        <blockquote>“${esc(h.original_definition.quote)}”</blockquote>
        <div class="who chips">${srcChip("SVH1999", h.original_definition.where)} ${srcChip("Braga2018", "Introduction")}</div>
      </div>
      <div class="card definition">
        <p class="kicker">What a full meltdown would need</p>
        <p style="margin:0 0 10px">${esc(h.full_meltdown.text)}</p>
        <div class="who">${srcChip("Simberloff2006", h.full_meltdown.where)}</div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><h2>Three studies, one invader network</h2>
      <p>All three are coded in the Hi Knowledge expert workbook, all are freshwater, all are open access.</p></div>
    <div class="study-cards">${cards}</div>
    <div class="card web" style="margin-top:16px">${speciesWeb()}
      <div class="web-legend"><span>Solid box: non-native in the study region</span><span>Dashed box: native</span>
        <span>Arrow colour = study</span></div>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><h2>How to read this app</h2></div>
    <div class="steps">
      <div class="card step"><h3>Compare</h3><p>A 4 × 3 grid: Hypothesis, Operationalization, Context and Evidence for each study.
        Click any cell to see the exact quotes, page numbers and figures behind it.</p></div>
      <div class="card step"><h3>Meaning vs measurement</h3><p>The hypothesis broken into five literature-based criteria.
        A simple rule then labels each difference between studies as a difference in meaning, measurement or context.</p></div>
      <div class="card step"><h3>Evidence</h3><p>My verdict for each study next to the Hi Knowledge expert label,
        with the points where my coding differs and why.</p></div>
    </div>
  </section>

  <section class="section">
    <div class="section-head"><h2>Where the studies sit in the Hi Knowledge hierarchy</h2>
      <p>Sub-hypotheses of IMH after Braga et al. 2018 (Fig. 2); dots use the expert coding.</p></div>
    <div class="card hoh">${h.hierarchy.branches.map(branch).join("")}
      <p class="note">${esc(h.hierarchy.excel_notation_note)}</p></div>
  </section>`;
}

function speciesWeb() {
  const box = (x, y, name, sub, native) => `<g class="node${native ? " native" : ""}" transform="translate(${x},${y})">
    <rect width="168" height="50" rx="10"/><text x="12" y="22">${esc(name)}</text><text class="sub" x="12" y="39">${esc(sub)}</text></g>`;
  const marker = (id) => `<marker id="ah-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M0,0 L10,5 L0,10 z" style="fill:var(--${id})"/></marker>`;
  const edge = (id, d, both = false, dash = false) =>
    `<path class="edge" d="${d}" style="stroke:var(--${id})" ${dash ? 'stroke-dasharray="6 5"' : ""} marker-end="url(#ah-${id})" ${both ? `marker-start="url(#ah-${id})"` : ""}/>`;
  const label = (id, x, y, t, anchor = "middle") => `<text class="edge-label" x="${x}" y="${y}" text-anchor="${anchor}" style="fill:var(--${id})">${esc(t)}</text>`;
  return `<svg viewBox="0 0 760 290" role="img" aria-label="Species network: zebra mussel shelters D. villosus (Kobak); D. villosus and round goby together raise predation on native amphipods (Beggel); quagga mussel replaces zebra mussel and fouls native mussels less (Burlakova).">
    <defs>${D.studyList.map((s) => marker(s.id)).join("")}</defs>
    ${edge("kobak2014", "M196,52 L300,52")}
    ${label("kobak2014", 248, 42, "shelter")}
    ${edge("burlakova2014", "M92,82 L92,196", true)}
    ${label("burlakova2014", 100, 143, "replacement", "start")}
    ${edge("burlakova2014", "M190,224 L300,224", false, true)}
    ${label("burlakova2014", 245, 214, "fouls natives")}
    ${edge("beggel2016", "M410,82 C430,150 520,190 560,206")}
    ${label("beggel2016", 452, 124, "pushes native from shelter", "start")}
    ${edge("beggel2016", "M650,82 L650,196")}
    ${label("beggel2016", 658, 143, "eats ~3× more", "start")}
    ${box(24, 27, "Zebra mussel", "Dreissena polymorpha")}
    ${box(304, 27, "Killer shrimp", "Dikerogammarus villosus")}
    ${box(570, 27, "Round goby", "Neogobius melanostomus")}
    ${box(24, 199, "Quagga mussel", "D. rostriformis bugensis")}
    ${box(304, 199, "Native mussels", "Unionidae, 26 species", true)}
    ${box(570, 199, "Native amphipod", "Gammarus pulex", true)}
  </svg>`;
}

// ---------------------------------------------------------------- COMPARE
function renderCompare() {
  const dims = D.studies.dimensions;
  const heads = D.studyList.map((s) => `<div class="card mhead" style="--c:var(--${s.id})">
      <h3>${esc(s.short)}</h3><p>${esc(s.tagline)}</p>
      <div class="chips">${s.badges.map((b) => `<span class="chip badge">${esc(b)}</span>`).join("")}</div></div>`).join("");
  const rows = DIMS.map((dim, i) => {
    const cells = D.studyList.map((s) => {
      const d = s.hoce[dim];
      const pages = pagesOf(s, dim).map((p) => (s.printed_page_offset ? p + s.printed_page_offset : p));
      const verdict = dim === "E" ? verdictChip(D.evidence.studies[s.id].mine.verdict, "My reading: ") : "";
      return `<button type="button" class="cell${i === 0 ? " show" : ""}" style="--c:var(--${s.id})" data-study="${s.id}" data-dim="${dim}"
          aria-label="${esc(`${s.short}, ${dims[dim].name}: open ${d.items.length} sources`)}">
        <span class="study-tag">${studyChip(s)}</span>
        ${verdict}
        <span class="sum">${esc(d.summary)}</span>
        <span class="meta"><span>${d.items.length} quotes · pp. ${pages.join(", ")}</span><span class="open">Sources →</span></span>
      </button>`;
    }).join("");
    return `<div class="rowhead${i === 0 ? " show" : ""}" data-dim="${dim}"><span class="letter">${dim}</span>
      <strong>${esc(dims[dim].name)}</strong><span>${esc(dims[dim].question)}</span></div>${cells}`;
  }).join("");
  const showHint = storage.get("hint-start") !== "seen";
  const qc = D.quote_check.total;
  return `
    <div class="section-head" style="margin-bottom:6px">
      <div><h1 style="margin-bottom:.2em">Compare: H-O-C-E</h1>
        <p class="lede" style="margin:0">Read across a row to compare the studies on one dimension, or down a column to follow one study.
        Every cell opens its sources.</p></div>
    </div>
    ${showHint ? `<p class="small muted" id="hint">New here? <a href="#start">The start page</a> explains the hypothesis in one minute.
      <button type="button" class="btn small ghost" id="hint-x">Dismiss</button></p>` : ""}
    <div class="matrix-wrap">
      <div class="dim-switch" role="group" aria-label="Choose dimension">${DIMS.map((d, i) =>
        `<button type="button" data-dim="${d}" aria-pressed="${i === 0}"><b>${d}</b><span class="dname">${esc(dims[d].name)}</span></button>`).join("")}</div>
      <div class="matrix"><div class="corner">Dimension ↓ · Study →</div>${heads}${rows}</div>
      <p class="matrix-note">${qc.found_on_stated_page} of ${qc.checked} quotes were matched automatically against the text of the cited PDF page
        (${esc(D.quote_check.checked_on)}). Page numbers are journal pages; for Kobak et al. the PDF page is also shown.</p>
    </div>`;
}

// ---------------------------------------------------------------- MEANING
function renderMeaning() {
  const rule = D.differences.rule;
  const used = new Set(D.criteria.criteria.flatMap((c) => Object.values(c.cells).map((x) => x.status)));
  const legend = Object.entries(D.criteria.status_legend)
    .filter(([k]) => used.has(k))
    .map(([k, v]) => `<span>${sym(k)} <b>${STATUS_TEXT[k]}</b>&nbsp;<span class="muted">${esc(v)}</span></span>`).join("");
  const head = `<div></div>${D.studyList.map((s) => `<div class="colhead" style="--c:var(--${s.id})">${esc(s.short)}</div>`).join("")}`;
  const rows = D.criteria.criteria.map((c) => `
    <div class="crit" data-crit="${c.id}"><span class="cid">${c.id}</span><strong>${esc(c.name)}</strong>
      <p>${esc(c.definition)}</p><div class="chips">${c.grounding.map((g) => srcChip(g.source, g.where)).join("")}</div></div>
    ${D.studyList.map((s) => {
      const cell = c.cells[s.id];
      return `<button type="button" class="ccell" style="--c:var(--${s.id})" data-crit="${c.id}" data-study="${s.id}">
        <span class="st">${sym(cell.status)} ${STATUS_TEXT[cell.status]} <span class="study-tag">${studyChip(s)}</span></span>
        <span class="v">${esc(cell.value)}</span></button>`;
    }).join("")}`).join("");

  const diffs = D.differences.differences.map((d) => `
    <article class="card diff" style="--t:var(--${d.type})" data-type="${d.type}" data-id="${d.id}"
      data-crits="${d.criteria.join(" ")}" data-studies="${d.studies.join(" ")}">
      <div class="row"><div class="chips">${typeChip(d.type)} ${d.studies.map((sid) => studyChip(D.study[sid])).join("")}</div>
        <span class="iid muted small">${d.id}</span></div>
      <h3>${esc(d.title)}</h3>
      <p class="one">${esc(d.one_line)}</p>
      <p class="why"><b>Why ${TYPE_TEXT[d.type].toLowerCase()}:</b> ${esc(d.why)}</p>
      <div class="row"><div class="chips">${d.criteria.map((c) => `<span class="chip">${c}</span>`).join("")}</div>
        <a class="btn small" href="#meaning/${d.id}">See ${d.refs.length} sources →</a></div>
    </article>`).join("");

  return `
    <h1 style="margin-bottom:.2em">Meaning vs measurement</h1>
    <p class="lede">When two studies reach different verdicts, is that because they mean different things by “meltdown”,
      or because they measure the same thing differently? I split the hypothesis into five criteria taken from the literature,
      record which ones each study actually tests, and then apply one rule.</p>
    <div class="rule">${Object.entries(rule).map(([k, v]) =>
      `<div class="card" style="--t:var(--${k})"><h3>${TYPE_TEXT[k]}</h3><p>${esc(v)}</p></div>`).join("")}</div>

    <section class="section">
      <div class="section-head"><h2>What each study actually tests</h2><p>Click a cell for the quotes behind it. Hover a difference below to highlight its criteria.</p></div>
      <div class="legend">${legend}</div>
      <div class="cgrid" id="cgrid">${head}${rows}</div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Measured level vs claimed level</h2><p>Criterion C5. Filled dot: what was measured. Ring: what the paper concludes about.</p></div>
      <div class="card ladder-card"><div class="ladder">${ladder()}</div></div>
    </section>

    <section class="section">
      <div class="section-head"><h2>The differences, labelled</h2>
        <div class="filters" role="group" aria-label="Filter by type">
          ${["all", "meaning", "measurement", "context"].map((t, i) =>
            `<button type="button" data-filter="${t}" aria-pressed="${i === 0}">${t === "all" ? "All" : TYPE_TEXT[t]} (${t === "all"
              ? D.differences.differences.length : D.differences.differences.filter((d) => d.type === t).length})</button>`).join("")}
        </div></div>
      <div class="diffs" id="diffs">${diffs}</div>
    </section>`;
}

function ladder() {
  const W = 680, x0 = 190, colW = (W - x0 - 20) / D.studyList.length;
  const y = (lvl) => 60 + (3 - LEVELS.indexOf(lvl)) * 44;
  const rungs = LEVELS.map((l) => `<line class="rung" x1="10" x2="${W - 10}" y1="${y(l)}" y2="${y(l)}"/>
    <text class="lvl" x="12" y="${y(l) - 8}">${l[0].toUpperCase() + l.slice(1)}</text>`).join("");
  const cols = D.studyList.map((s, i) => {
    const c = D.criteria.criteria.find((k) => k.id === "C5").cells[s.id];
    const cx = x0 + colW * i + colW / 2;
    const ym = y(c.measured_level), yc = y(c.claimed_level);
    return `<text x="${cx}" y="22" text-anchor="middle" style="font-weight:700;fill:var(--${s.id})">${esc(s.short)}</text>
      <line x1="${cx}" x2="${cx}" y1="${ym - 9}" y2="${yc + 11}" style="stroke:var(--${s.id})" stroke-width="2.5" stroke-dasharray="5 4"/>
      <circle cx="${cx}" cy="${yc}" r="9" style="fill:var(--card);stroke:var(--${s.id})" stroke-width="3"/>
      <circle cx="${cx}" cy="${ym}" r="9" style="fill:var(--${s.id})"/>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} 210" role="img" aria-label="${esc(D.studyList.map((s) => {
    const c = D.criteria.criteria.find((k) => k.id === "C5").cells[s.id];
    return `${s.short}: measured at ${c.measured_level} level, concludes at ${c.claimed_level} level`;
  }).join("; "))}">${rungs}${cols}</svg>`;
}

// ---------------------------------------------------------------- EVIDENCE
function renderEvidence() {
  const wb = D.hypothesis.workbook;
  const bar = (label, c) => {
    const pct = (k) => ((c[k] / c.total) * 100).toFixed(1);
    return `<div class="bar-row"><span>${esc(label)}</span>
      <div class="bar" role="img" aria-label="${esc(`${label}: ${c.Supported} supported, ${c.Questioned} questioned, ${c.Undecided} undecided`)}">
        <span class="s" style="width:${pct("Supported")}%"></span><span class="q" style="width:${pct("Questioned")}%"></span><span class="u" style="width:${pct("Undecided")}%"></span></div>
      <span class="muted">n = ${c.total}</span></div>`;
  };
  const studies = D.studyList.map((s) => [s, D.evidence.studies[s.id]]);
  const verdictAgree = studies.filter(([, e]) => e.agreement.verdict).length;
  const codingAgree = studies.filter(([, e]) => e.agreement.coding).length;

  const rows = (e) => [
    ["Verdict", "verdict"], ["Interaction", "interaction"], ["Level", "level"], ["Outcome", "outcome"],
  ].map(([label, k]) => {
    const same = e.expert[k] === e.mine[k];
    return `<tr><th scope="row">${label}</th><td>${esc(e.expert[k])}</td><td>${esc(e.mine[k])}</td>
      <td class="mark ${same ? "ok" : "no"}" title="${same ? "Same" : "Different"}">${same ? "✓" : "≠"}</td></tr>`;
  }).join("");

  const cards = studies.map(([s, e]) => `
    <article class="card ev" style="--c:var(--${s.id})">
      <div class="chips">${verdictChip(e.expert.verdict, "Expert: ")} ${verdictChip(e.mine.verdict, "Mine: ")}</div>
      <h3>${esc(s.short)}</h3>
      <table><thead><tr><th></th><th>Hi Knowledge (row ${e.expert.excel_row})</th><th>My reading</th><th></th></tr></thead>
        <tbody>${rows(e)}</tbody></table>
      <p class="rationale">${esc(e.mine.rationale)}</p>
      <p class="note">${esc(e.agreement.note)}</p>
      <div class="row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="small muted">Confidence: ${esc(e.mine.confidence)}</span>
        <a class="btn small" href="#compare/${s.id}/E">Evidence quotes →</a></div>
    </article>`).join("");

  // live human-review state of all extracted fields
  const counts = { verified: 0, corrected: 0, ai_draft: 0 };
  for (const { item } of itemIndex.values()) counts[item.review] = (counts[item.review] ?? 0) + 1;
  const total = itemIndex.size;
  const w = (k) => `${((counts[k] / total) * 100).toFixed(1)}%`;

  return `
    <h1 style="margin-bottom:.2em">Evidence: my reading vs the experts</h1>
    <p class="lede">The Hi Knowledge workbook labels each study as supporting, questioning or undecided on IMH and codes the type
      of interaction, ecological level and outcome. I coded the same fields from my H-O-C-E extraction and compared.</p>

    <div class="agree-summary">
      <div class="card stat"><b>${verdictAgree} / ${studies.length}</b><span>verdicts agree with the expert label</span></div>
      <div class="card stat"><b>${codingAgree} / ${studies.length}</b><span>studies coded identically on interaction, level and outcome</span></div>
      <div class="card stat"><b>2 supported · 1 questioned</b><span>but on different criteria (see <a href="#meaning">Meaning vs measurement</a>)</span></div>
    </div>

    <section class="section">
      <div class="section-head"><h2>Study by study</h2><p>Where I code differently, the note says why.</p></div>
      <div class="ev-grid">${cards}</div>
    </section>

    <section class="section">
      <div class="section-head"><h2>The wider evidence base</h2>
        <p>All IMH tests in the workbook (${esc(wb.file)}, sheet “${esc(wb.sheet)}”, accessed ${esc(wb.accessed)}).</p></div>
      <div class="card bars">
        ${bar("All habitats", wb.counts_all)}
        ${bar("Freshwater only", wb.counts_freshwater)}
        <div class="bar-legend"><span><i style="background:var(--supported)"></i>Supported</span>
          <span><i style="background:var(--questioned)"></i>Questioned</span><span><i style="background:var(--undecided)"></i>Undecided</span></div>
        <p class="small muted" style="margin:0">${esc(wb.freshwater_note)} ${esc(wb.network_node_counts_note)}</p>
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Human check of the extraction</h2>
        <p>A language model drafted the fields; each is then checked against the paper. This bar updates from the data.</p></div>
      <div class="card review-panel">
        <div class="meter" aria-hidden="true"><span style="width:${w("verified")};background:var(--supported)"></span>
          <span style="width:${w("corrected")};background:var(--meaning)"></span><span style="width:${w("ai_draft")};background:var(--context)"></span></div>
        <span class="small"><b>${counts.verified}</b> verified · <b>${counts.corrected}</b> corrected · <b>${counts.ai_draft}</b> awaiting check · of ${total} fields</span>
      </div>
    </section>`;
}

// ---------------------------------------------------------------- wiring per view
const wire = {
  start() {},
  compare() {
    $$(".cell").forEach((c) =>
      c.addEventListener("click", () => {
        lastOpener = c;
        setHashQuiet(`#compare/${c.dataset.study}/${c.dataset.dim}`);
        openCellDrawer(c.dataset.study, c.dataset.dim);
      })
    );
    $$(".dim-switch button").forEach((b) =>
      b.addEventListener("click", () => {
        $$(".dim-switch button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        $$(".matrix .rowhead, .matrix .cell").forEach((el) => el.classList.toggle("show", el.dataset.dim === b.dataset.dim));
      })
    );
    $("#hint-x")?.addEventListener("click", () => { storage.set("hint-start", "seen"); $("#hint")?.remove(); });
  },
  meaning() {
    $$(".ccell").forEach((c) => c.addEventListener("click", () => openCriterionDrawer(c.dataset.crit, c.dataset.study)));
    const grid = $("#cgrid");
    $$(".diff").forEach((card) => {
      const on = () => {
        grid.classList.add("dim");
        grid.style.setProperty("--hl", `var(--${card.dataset.type})`);
        const crits = card.dataset.crits.split(" "), studies = card.dataset.studies.split(" ");
        $$(".ccell", grid).forEach((c) => c.classList.toggle("hi", crits.includes(c.dataset.crit) && studies.includes(c.dataset.study)));
        $$(".crit", grid).forEach((c) => c.classList.toggle("hi", crits.includes(c.dataset.crit)));
      };
      const off = () => { grid.classList.remove("dim"); $$(".hi", grid).forEach((c) => c.classList.remove("hi")); };
      card.addEventListener("mouseenter", on);
      card.addEventListener("mouseleave", off);
      card.addEventListener("focusin", on);
      card.addEventListener("focusout", off);
    });
    $$(".filters button").forEach((b) =>
      b.addEventListener("click", () => {
        $$(".filters button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        $$(".diff").forEach((d) => (d.hidden = b.dataset.filter !== "all" && d.dataset.type !== b.dataset.filter));
      })
    );
  },
  evidence() {},
};

// ---------------------------------------------------------------- JSON-LD export
function downloadJsonLd() {
  const base = `${location.origin}${location.pathname}`;
  const quoteNode = (s, dim, it) => ({
    "@id": `${base}#compare/${s.id}/${dim}/${it.id}`,
    "@type": "hoce:Statement",
    "hoce:dimension": `hoce:${D.studies.dimensions[dim].name}`,
    "rdfs:label": it.label,
    "hoce:paraphrase": it.text,
    "hoce:evidenceQuote": {
      "@type": "schema:Quotation",
      "schema:text": it.quote,
      "hoce:pdfPage": it.loc.pdf_page,
      "hoce:section": it.loc.section,
      ...(it.loc.figure && { "hoce:figure": it.loc.figure }),
      ...(it.loc.table && { "hoce:table": it.loc.table }),
      "schema:isPartOf": { "@id": `https://doi.org/${s.doi}` },
    },
    "hoce:reviewStatus": it.review,
  });
  const doc = {
    "@context": {
      schema: "https://schema.org/",
      rdfs: "http://www.w3.org/2000/01/rdf-schema#",
      hoce: `${base}#vocab/`,
    },
    "@id": `${base}#dataset`,
    "@type": "schema:Dataset",
    "schema:name": "Invasional meltdown, three readings: H-O-C-E extraction",
    "schema:creator": { "@type": "schema:Person", "schema:name": "Becky Firomssa Gudeta" },
    "schema:dateModified": D.quote_check.checked_on,
    "hoce:hypothesis": {
      "@id": `${base}#hypothesis/IMH`,
      "@type": "hoce:Hypothesis",
      "rdfs:label": D.hypothesis.name,
      "schema:description": D.hypothesis.hik_definition.text,
      "schema:citation": D.sources.SVH1999.cite,
    },
    "hoce:criteria": D.criteria.criteria.map((c) => ({
      "@id": `${base}#criterion/${c.id}`,
      "@type": "hoce:Criterion",
      "rdfs:label": c.name,
      "schema:description": c.definition,
      "schema:citation": c.grounding.map((g) => ({ "@id": D.sources[g.source].doi ? `https://doi.org/${D.sources[g.source].doi}` : D.sources[g.source].url, "hoce:where": g.where })),
    })),
    "hoce:studies": D.studyList.map((s) => ({
      "@id": `https://doi.org/${s.doi}`,
      "@type": "schema:ScholarlyArticle",
      "schema:name": s.title,
      "schema:author": s.authors,
      "schema:datePublished": String(s.year),
      "schema:isPartOf": s.journal,
      "schema:license": s.license,
      "hoce:statements": DIMS.flatMap((dim) => s.hoce[dim].items.map((it) => quoteNode(s, dim, it))),
      "hoce:criterionAssessment": D.criteria.criteria.map((c) => ({
        "hoce:criterion": { "@id": `${base}#criterion/${c.id}` },
        "hoce:status": c.cells[s.id].status,
        "schema:description": c.cells[s.id].value,
        "hoce:basedOn": c.cells[s.id].refs.map((r) => ({ "@id": `${base}#compare/${s.id}/${itemIndex.get(r).dim}/${r.split(".")[1]}` })),
      })),
      "hoce:expertLabel": { "hoce:verdict": D.evidence.studies[s.id].expert.verdict, "hoce:source": D.hypothesis.workbook.url, "hoce:row": D.evidence.studies[s.id].expert.excel_row },
      "hoce:ourLabel": { "hoce:verdict": D.evidence.studies[s.id].mine.verdict, "schema:description": D.evidence.studies[s.id].mine.rationale },
    })),
    "hoce:differences": D.differences.differences.map((d) => ({
      "@id": `${base}#meaning/${d.id}`,
      "@type": `hoce:${TYPE_TEXT[d.type]}Difference`,
      "rdfs:label": d.title,
      "schema:description": d.why,
      "hoce:between": d.studies.map((sid) => ({ "@id": `https://doi.org/${D.study[sid].doi}` })),
      "hoce:criteria": d.criteria.map((c) => ({ "@id": `${base}#criterion/${c}` })),
    })),
  };
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/ld+json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "invasional-meltdown-hoce.jsonld" });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
}
