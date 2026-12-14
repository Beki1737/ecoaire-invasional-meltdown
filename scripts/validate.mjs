#!/usr/bin/env node
// Validates every data file used by the app. No dependencies: Node 18+.
// Rule of thumb, borrowed from audit-first evaluation: no claim without a checkable source.
//
//   node scripts/validate.mjs           check structure and provenance
//   node scripts/validate.mjs --final   also fail if any field is still an unreviewed AI draft

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const FINAL = process.argv.includes("--final");
const MAX_QUOTE_WORDS = 25;
const DIMS = ["H", "O", "C", "E"];
const REVIEW = ["ai_draft", "verified", "corrected"];
const VERDICTS = ["Supported", "Questioned", "Undecided"];

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);

function load(name) {
  try {
    return JSON.parse(readFileSync(join(root, "data", name), "utf8"));
  } catch (e) {
    fail(`${name}: cannot read or parse (${e.message})`);
    return null;
  }
}

// Words = tokens that contain a letter or digit ("±" and "(" do not count).
const wordCount = (s) => s.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;

const hypothesis = load("hypothesis.json");
const sources = load("sources.json");
const studiesFile = load("studies.json");
const criteriaFile = load("criteria.json");
const diffFile = load("differences.json");
const evidenceFile = load("evidence.json");
if (errors.length) report();

// ---------- studies.json ----------
const studyIds = new Set();
const itemIndex = new Map(); // "study.ITEM" -> item
const reviewCounts = { ai_draft: 0, verified: 0, corrected: 0 };

for (const s of studiesFile.studies) {
  const where = `studies.json › ${s.id ?? "(no id)"}`;
  for (const k of ["id", "short", "title", "authors", "year", "journal", "doi", "pdf", "license", "pdf_pages", "hoce"]) {
    if (s[k] === undefined || s[k] === "") fail(`${where}: missing "${k}"`);
  }
  if (studyIds.has(s.id)) fail(`${where}: duplicate study id`);
  studyIds.add(s.id);
  if (!/^10\.\d{4,}\//.test(s.doi ?? "")) fail(`${where}: DOI looks wrong (${s.doi})`);

  for (const d of DIMS) {
    const dim = s.hoce?.[d];
    if (!dim) { fail(`${where} › ${d}: missing dimension`); continue; }
    if (!dim.summary) fail(`${where} › ${d}: missing summary`);
    if (!Array.isArray(dim.items) || dim.items.length === 0) fail(`${where} › ${d}: needs at least one sourced item`);
    for (const it of dim.items ?? []) {
      const w = `${where} › ${d} › ${it.id ?? "(no id)"}`;
      if (!it.id?.startsWith(d)) fail(`${w}: item id must start with "${d}"`);
      const key = `${s.id}.${it.id}`;
      if (itemIndex.has(key)) fail(`${w}: duplicate item id`);
      itemIndex.set(key, it);
      if (!it.label) fail(`${w}: missing label`);
      if (!it.text) fail(`${w}: missing text`);
      if (!it.quote) fail(`${w}: no quote, so the claim cannot be checked`);
      else if (wordCount(it.quote) > MAX_QUOTE_WORDS) fail(`${w}: quote has ${wordCount(it.quote)} words (max ${MAX_QUOTE_WORDS})`);
      const p = it.loc?.pdf_page;
      if (!Number.isInteger(p)) fail(`${w}: loc.pdf_page must be an integer`);
      else if (p < 1 || p > s.pdf_pages) fail(`${w}: loc.pdf_page ${p} outside 1..${s.pdf_pages}`);
      if (!it.loc?.section) fail(`${w}: loc.section missing`);
      if (!REVIEW.includes(it.review)) fail(`${w}: review must be one of ${REVIEW.join(", ")}`);
      else reviewCounts[it.review]++;
      if (it.review === "corrected" && !it.correction_note) warnings.push(`${w}: corrected without a correction_note`);
    }
  }
}

const checkRefs = (refs, where) => {
  if (!Array.isArray(refs) || refs.length === 0) return fail(`${where}: needs at least one ref`);
  for (const r of refs) if (!itemIndex.has(r)) fail(`${where}: ref "${r}" does not match any H-O-C-E item`);
};

// ---------- sources ----------
const checkSource = (id, where) => { if (!sources[id]) fail(`${where}: unknown source "${id}"`); };
checkSource(hypothesis.hik_definition?.source, "hypothesis.json › hik_definition");
checkSource(hypothesis.original_definition?.source, "hypothesis.json › original_definition");
checkSource(hypothesis.hierarchy?.source, "hypothesis.json › hierarchy");
if (wordCount(hypothesis.original_definition?.quote ?? "") > MAX_QUOTE_WORDS) fail("hypothesis.json › original_definition: quote too long");

// ---------- criteria ----------
const statuses = Object.keys(criteriaFile.status_legend ?? {});
const criterionIds = new Set();
for (const c of criteriaFile.criteria) {
  const where = `criteria.json › ${c.id}`;
  criterionIds.add(c.id);
  if (!c.name || !c.definition) fail(`${where}: missing name or definition`);
  if (!c.grounding?.length) fail(`${where}: every criterion needs at least one literature source`);
  for (const g of c.grounding ?? []) { checkSource(g.source, where); if (!g.where) fail(`${where}: grounding for ${g.source} lacks "where"`); }
  for (const id of studyIds) {
    const cell = c.cells?.[id];
    if (!cell) { fail(`${where}: no cell for ${id}`); continue; }
    if (!statuses.includes(cell.status)) fail(`${where} › ${id}: status "${cell.status}" not in legend`);
    if (!cell.value) fail(`${where} › ${id}: missing value`);
    checkRefs(cell.refs, `${where} › ${id}`);
  }
}

// ---------- differences ----------
const types = Object.keys(diffFile.rule ?? {});
for (const d of diffFile.differences) {
  const where = `differences.json › ${d.id}`;
  if (!types.includes(d.type)) fail(`${where}: type "${d.type}" must be one of ${types.join(", ")}`);
  if (!d.studies?.length || d.studies.some((s) => !studyIds.has(s))) fail(`${where}: unknown study`);
  if (!d.criteria?.length || d.criteria.some((c) => !criterionIds.has(c))) fail(`${where}: unknown criterion`);
  if (!d.why) fail(`${where}: explain why (apply the rule)`);
  checkRefs(d.refs, where);
  for (const r of d.refs ?? []) if (!d.studies.includes(r.split(".")[0])) fail(`${where}: ref ${r} is not from a compared study`);
}

// ---------- evidence ----------
for (const id of studyIds) {
  const e = evidenceFile.studies?.[id];
  const where = `evidence.json › ${id}`;
  if (!e) { fail(`${where}: missing`); continue; }
  for (const who of ["expert", "mine"]) if (!VERDICTS.includes(e[who]?.verdict)) fail(`${where}: ${who}.verdict invalid`);
  if (!Number.isInteger(e.expert?.excel_row)) fail(`${where}: expert.excel_row missing`);
  checkRefs(e.mine?.refs, `${where} › mine`);
  const verdictAgree = e.expert?.verdict === e.mine?.verdict;
  const codingAgree = ["interaction", "level", "outcome"].every((k) => e.expert?.[k] === e.mine?.[k]);
  if (e.agreement?.verdict !== verdictAgree) fail(`${where}: agreement.verdict says ${e.agreement?.verdict}, data says ${verdictAgree}`);
  if (e.agreement?.coding !== codingAgree) fail(`${where}: agreement.coding says ${e.agreement?.coding}, data says ${codingAgree}`);
}

// ---------- review state ----------
const total = Object.values(reviewCounts).reduce((a, b) => a + b, 0);
if (FINAL && reviewCounts.ai_draft > 0) fail(`${reviewCounts.ai_draft} of ${total} fields are still unreviewed AI drafts (--final)`);

report();

function report() {
  for (const w of warnings) console.log(`warning  ${w}`);
  if (errors.length) {
    for (const e of errors) console.log(`ERROR    ${e}`);
    console.log(`\n✗ ${errors.length} problem(s) found.`);
    process.exit(1);
  }
  console.log(`✓ ${studyIds.size} studies, ${itemIndex.size} sourced H-O-C-E items, ${criterionIds.size} criteria, ${diffFile.differences.length} differences.`);
  console.log(`  Every item has a quote (≤${MAX_QUOTE_WORDS} words) and a page; every criterion cites the literature; every reference resolves.`);
  console.log(`  Human review: ${reviewCounts.verified} verified, ${reviewCounts.corrected} corrected, ${reviewCounts.ai_draft} still AI draft.`);
  process.exit(0);
}
