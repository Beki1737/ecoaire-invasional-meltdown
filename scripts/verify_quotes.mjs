#!/usr/bin/env node
// Checks that every quote in data/studies.json appears on the PDF page it cites.
// Downloads the open-access PDFs from the publishers, so it needs internet.
//
//   npm install --no-save pdfjs-dist@4.4.168
//   node scripts/verify_quotes.mjs
//
// Matching: both sides are lowercased and stripped of accents, spaces, punctuation
// and line-break hyphens, so "Reser-\nvoir" in the PDF matches "Reservoir".

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { studies } = JSON.parse(readFileSync(join(root, "data", "studies.json"), "utf8"));

const norm = (s) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

let checked = 0;
let ok = 0;
let skipped = 0;

for (const s of studies) {
  let res;
  try {
    res = await fetch(s.pdf, { headers: { "User-Agent": "Mozilla/5.0 (quote check)" } });
  } catch (e) {
    res = { ok: false, status: e.cause?.code ?? e.message };
  }
  if (!res.ok) {
    console.log(`SKIP  ${s.id}: PDF download failed (${res.status}). Open ${s.pdf} and check by hand.`);
    skipped++;
    continue;
  }
  const doc = await getDocument({ data: new Uint8Array(await res.arrayBuffer()) }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    pages.push(norm(tc.items.map((x) => x.str).join(" ")));
  }
  for (const dim of ["H", "O", "C", "E"]) {
    for (const it of s.hoce[dim].items) {
      checked++;
      const q = norm(it.quote);
      if (pages[it.loc.pdf_page - 1]?.includes(q)) {
        ok++;
      } else {
        const elsewhere = pages.flatMap((t, i) => (t.includes(q) ? [i + 1] : []));
        console.log(
          `MISS  ${s.id}.${it.id} (p. ${it.loc.pdf_page})` +
            (elsewhere.length ? ` found on p. ${elsewhere.join(", ")}` : " not found in PDF")
        );
      }
    }
  }
}

console.log(`\n${ok} of ${checked} quotes found on the stated page.` + (skipped ? ` ${skipped} PDF(s) could not be downloaded.` : ""));
process.exit(ok === checked && !skipped ? 0 : 1);
