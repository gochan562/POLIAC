// Application library discovery (BASELINE §21).
//
// The built-in applications live as .pol files under public/pol/ with a
// manifest describing them (name, description, category, file path,
// optional thumbnail). This module is DISCOVERY ONLY: it knows how to
// fetch and hand back decoded programs, and nothing about the editor, the
// runtime or storage. The files themselves are built from demos.ts (the
// authored source of the library) by scripts/build-scs.ts.
//
// User-created programs are a separate world (store.ts / IndexedDB) —
// built-ins are never mixed into it, and never writable.

import { decode, type ScsFile } from "./scs";

// The library's five categories, in manifest and UI order.
export type AppCategory =
    | "getting-started"
    | "simulations"
    | "games"
    | "applications"
    | "operating-systems";

export const APP_CATEGORIES: readonly { key: AppCategory; label: string; hint: string }[] = [
    { key: "getting-started",  label: "GETTING STARTED", hint: "first programs: constants, state, flow" },
    { key: "simulations",      label: "SIMULATIONS",     hint: "systems that evolve over time" },
    { key: "games",            label: "GAMES",           hint: "interactive — steer, chase, score" },
    { key: "applications",     label: "APPLICATIONS",    hint: "tools: paint, type, keep books" },
    { key: "operating-systems", label: "OPERATING SYSTEMS", hint: "machine-level: the disk, register machines" },
];

// One manifest entry. `thumb` is optional and currently unused — the
// launcher shows name + description.
export type AppMeta = {
    id: string;        // the demo id (stable)
    name: string;      // display name
    desc: string;      // one-line description
    cat: AppCategory;  // one of the five categories
    file: string;      // .pol path relative to the library root
    thumb?: string;    // optional thumbnail reference (unused for now)
};

export type AppManifest = { version: number; generated: string; apps: AppMeta[] };

// The library root — static files served by Next.js from public/.
// next.config.ts sets `basePath: "/POLIAC"` for every environment (dev
// included), so the public files are always served under that prefix.
const BASE_PATH = "/POLIAC";

export const LIB_URL = `${BASE_PATH}/pol`;
const MANIFEST_URL = `${LIB_URL}/manifest.json`;

// Fetch and validate the manifest. Throws with a clear message when the
// file is missing (offline dev server) or malformed.
export async function fetchManifest(): Promise<AppManifest> {
    const res = await fetch(MANIFEST_URL);
    if (!res.ok) throw new Error(`ERROR: LIBRARY - manifest unavailable (HTTP ${res.status})`);
    const m = (await res.json()) as AppManifest;
    if (!m || !Array.isArray(m.apps)) throw new Error("ERROR: LIBRARY - malformed manifest");
    return m;
}

// Fetch and decode one application's .pol program.
export async function fetchApp(a: AppMeta): Promise<ScsFile> {
    const res = await fetch(`${LIB_URL}/${a.file}`);
    if (!res.ok) throw new Error(`ERROR: LIBRARY - "${a.file}" unavailable (HTTP ${res.status})`);
    return decode(new Uint8Array(await res.arrayBuffer()));
}
