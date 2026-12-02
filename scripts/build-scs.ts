// Build the built-in application library into public/pol/ (BASELINE §21).
//
// demos.ts is the authored SOURCE of the library (tests import it); this
// script serializes every demo into its native .pol file plus the
// manifest. Deterministic by design: metadata carries a fixed build epoch
// (BUILD_EPOCH) so regeneration is byte-identical — files diff cleanly in
// git and re-running this script never churns the tree.
//
// Run: bun scripts/build-scs.ts
// Verified by: bun scripts/scs-tests.ts (section 5 reads everything back
// and compares it against DEMOS).

import { mkdirSync, writeFileSync } from "node:fs";
import { encode } from "../src/shape-computer/scs";
import { APP_CATEGORIES, type AppCategory } from "../src/shape-computer/apps";
import { DEMOS } from "../src/shape-computer/demos";

const OUT = "public/pol";
// fixed build epoch — determinism (see header). 2026-12-01T00:00:00Z
const BUILD_EPOCH = Date.UTC(2026, 11, 1);

// manifest order: category order, then source order within a category
const catOrder = new Map(APP_CATEGORIES.map((c, i) => [c.key, i]));
const sorted = [...DEMOS].sort((a, b) =>
    (catOrder.get(a.cat as AppCategory) ?? 99) - (catOrder.get(b.cat as AppCategory) ?? 99));

mkdirSync(OUT, { recursive: true });

let bytes = 0;
for (const d of sorted) {
    const buf = encode(d.program, { title: d.name, desc: d.desc, created: BUILD_EPOCH });
    const file = `${d.id}.pol`;
    writeFileSync(`${OUT}/${file}`, buf);
    bytes += buf.length;
    console.log(`  ${file.padEnd(14)} ${String(buf.length).padStart(5)} B  [${d.cat}] ${d.name}`);
}

const manifest = {
    version: 1,
    generated: new Date(BUILD_EPOCH).toISOString(),
    apps: sorted.map((d) => ({
        id: d.id,
        name: d.name,
        desc: d.desc,
        cat: d.cat,
        file: `${d.id}.pol`,
        // thumb: optional — unused for now (launcher shows name + desc)
    })),
};
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2) + "\n");

console.log(`\n${sorted.length} applications, ${(bytes / 1024).toFixed(1)} KiB of .pol + manifest.json → ${OUT}/`);
