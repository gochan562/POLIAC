"use client";

// App shell for POLIAC: hosts the view tabs (PROGRAM / COMPUTER).
//
// Design notes (architecture record: docs/BASELINE.md):
// - Every view stays MOUNTED while hidden (`.sc-view.is-hidden { display:none }`),
//   so the editor's program graph and the Runtime's live state (variables,
//   displays, held keys, running LOOP) survive tab switches. A running LOOP
//   keeps ticking in the background — switching tabs never resets anything.
// - Each view receives `active` (its tab is the showing one) and gates its
//   GLOBAL listeners on it (§15): the COMPUTER console enables the VM's
//   input capture exactly while active — the editor's keyboard shortcuts
//   (Delete, Ctrl+Enter, arrows) can never become machine input, and no
//   editor shortcut fires while the editor is hidden.
// - Tabs are data-driven: register future computer features as new TABS/VIEWS
//   entries; the shell needs no other changes.

import { useState } from "react";
import type { ComponentType } from "react";
import { Machine } from "./Machine";
import { Computer } from "./Computer";
import { RuntimeProvider } from "./useRuntime";

type TabId = "program" | "computer";

type TabDef = {
  id: TabId;
  label: string;
  glyph: string;
  hint: string;
};

// Registry of views — add a tab id here and a component in VIEWS below.
// Every view receives `active` and decides for itself what visibility means
// (the console turns input capture on; the editor mutes its shortcuts).
const TABS: readonly TabDef[] = [
  { id: "program", label: "PROGRAM", glyph: "◈", hint: "visual program editor" },
  { id: "computer", label: "COMPUTER", glyph: "▦", hint: "virtual computer console" },
];

const VIEWS: Record<TabId, ComponentType<{ active: boolean }>> = {
  program: Machine,
  computer: Computer,
};

export function ShapeComputer() {
  const [tab, setTab] = useState<TabId>("program");
  const active = TABS.find((t) => t.id === tab);

  return (
    <RuntimeProvider>
      <div className="sc">
        <nav className="sc-tabs" role="tablist" aria-label="POLIAC views">
          <span className="sc-brand"><i className="sc-brand-dot" />POLIAC</span>
          <span className="sc-tabs-sep" />
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`sc-tab ${tab === t.id ? "is-on" : ""}`}
              onClick={() => setTab(t.id)}
              title={t.hint}
            >
              <span className="sc-tab-glyph">{t.glyph}</span>
              <span className="sc-tab-label">{t.label}</span>
            </button>
          ))}
          <span className="mc-spacer" />
          <span className="sc-tabs-meta">{active ? active.hint : ""}</span>
        </nav>

        <div className="sc-body">
          {TABS.map((t) => {
            const View = VIEWS[t.id];
            const on = tab === t.id;
            return (
              <section
                key={t.id}
                role="tabpanel"
                aria-label={t.label}
                className={`sc-view ${on ? "" : "is-hidden"}`}
              >
                <View active={on} />
              </section>
            );
          })}
        </div>
      </div>
    </RuntimeProvider>
  );
}
