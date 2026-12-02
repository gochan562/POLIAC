"use client";

// React binding for the headless Runtime (see runtime.ts).
//
// ONE Runtime instance for the whole app, owned by <RuntimeProvider> above
// every view. The PROGRAM editor and the COMPUTER console attach to the
// SAME machine through useRuntime(): commands go to `rt`, rendering comes
// from `snap` — nobody reaches into the runtime's internals. A running LOOP
// keeps ticking through tab switches, and the Computer tab renders the same
// live state (screen included, §14) the editor produces.

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Runtime } from "./runtime";
import type { RuntimeSnapshot } from "./runtime";

const RuntimeCtx = createContext<Runtime | null>(null);

export function RuntimeProvider({ children }: { children: ReactNode }) {
  // lazy initializer: the instance is created once and never replaced
  // (useState as the one-time-allocation idiom, not as changing state)
  const [rt] = useState(() => new Runtime());
  // stop the clock when the whole machine goes away
  useEffect(() => () => rt.pause(), [rt]);
  return <RuntimeCtx.Provider value={rt}>{children}</RuntimeCtx.Provider>;
}

export function useRuntime(): { rt: Runtime; snap: RuntimeSnapshot } {
  const rt = useContext(RuntimeCtx);
  if (!rt) throw new Error("useRuntime: no RuntimeProvider above this view");
  const snap = useSyncExternalStore(rt.subscribe, rt.getSnapshot, rt.getSnapshot);
  return { rt, snap };
}
