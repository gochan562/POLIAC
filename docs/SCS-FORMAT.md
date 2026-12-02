# The .pol Format — POLIAC Serialized Program (v1)

The native file format for POLIAC programs (BASELINE §21).
Implementation: `src/shape-computer/scs.ts` (pure module — no DOM, no
editor dependencies; it runs in the browser and in bun). File extension:
`.pol`. One file = one complete, editable 2D node program + metadata.

It is a **compact, versioned binary serialization** — not JSON — with a
magic header, a format version, strict validation and a CRC32 trailer.
Decoding a `.pol` file yields exactly the editable program: the same node
ids, kinds, configuration, positions and connections the author saw.
Nothing is flattened, rasterized or screenshotted.

## Design rules

1. **Deterministic.** `encode(program, meta)` is pure: the same program
   and metadata always produce the same bytes. Rebuilds are byte-stable;
   saved files diff cleanly; `save → reopen → save` is byte-identical.
2. **Self-describing versioning.** The version field is the migration
   contract: readers accept their version and below, and reject reserved
   flag bits, unknown codes and trailing bytes — never a silent partial
   load. v1 files stay readable forever; format changes bump the version.
3. **Independent of editor internals.** The code tables below are the
   format's own frozen enums (documented here, defined in scs.ts). They
   are pinned to the current ISA (`isa.ts`) by `scripts/scs-tests.ts` — a
   new node kind or op added without updating the format fails that test
   loudly instead of corrupting files.
4. **Fidelity over cleverness.** Positions are f64 (every JS number
   round-trips bit-exactly). Array order is preserved (it is semantic:
   the entry point is the first label, the first store wins, gfx commands
   rasterize in emission order).

## Byte layout

Little-endian. `varint` = unsigned LEB128. `str` = varint byte-length +
UTF-8 bytes (decoded strictly — invalid UTF-8 is a malformed file).

```
offset  size  field
------  ----  -----
0       4     magic: "SCSP" (0x53 0x43 0x53 0x50)
4       2     u16 format version        (currently 1)
6       2     u16 flags                 (0 — any set bit is reserved → reject)
8       ..    payload:
              metadata:
                title    str            program name
                desc     str            one-line description ("" = none)
                created  f64            epoch ms, fixed by the save path
              nodes:
                count    varint
                node × count:
                  id      str           unique, non-empty
                  kind    u8            KIND table below
                  x       f64           canvas position (exact)
                  y       f64
                  op      u8            index into the kind's OP table;
                                          0xFF = no op (only operator,
                                          file and gfx nodes may carry one)
                  name    str           "" canonicalizes "absent"
                  hasVal  u8            0/1
                  value   (if hasVal) type u8 + payload:
                                            int    → f64 (rounded — the
                                                     evaluator's int
                                                     semantics; JS ints
                                                     ARE doubles)
                                            number → f64
                                            string → str
                                            list   → varint count + items
                                          (lists nest, depth-capped at 64;
                                           counts larger than the remaining
                                           bytes are rejected)
              connections:
                count    varint
                conn × count:
                  id      str           unique
                  from    str           node id
                  to      str           node id
                  port    u8            0 = A, 1 = B, 2 = C, 3 = in;
                                          0xFF = no port
end-4   4     u32 crc32 (IEEE) over bytes [4, end-4)
```

## Code tables (part of the v1 spec — append-only)

| KIND | code | | PORT | code |
| --- | --- | --- | --- | --- |
| value | 0 | | A | 0 |
| operator | 1 | | B | 1 |
| print | 2 | | C | 2 |
| read | 3 | | in | 3 |
| write | 4 | | (none) | 0xFF |
| in | 5 | | | |
| load | 6 | | VALUE | code |
| store | 7 | | int | 0 |
| file | 8 | | number | 1 |
| if | 9 | | string | 2 |
| label | 10 | | list | 3 |
| jump | 11 | | | |
| jumpif | 12 | | | |
| display | 13 | | | |
| xy | 14 | | | |
| gfx | 15 | | | |

OP codes (u8, per kind): `operator` → add 0, sub 1, multiply 2,
divide 3, lt 4, gt 5, eq 6, neq 7; `file` → read 0, write 1, delete 2,
rename 3, mkdir 4, list 5, exists 6; `gfx` → cls 0, pen 1, px 2,
rect 3, line 4, circle 5, text 6.

## Validation (decode rejects, never half-loads)

- Not an SCS file (shorter than 16 bytes, or bad magic).
- Unsupported version (0 or greater than the reader's).
- Unknown reserved flag bits.
- **CRC mismatch** — covers truncation and byte corruption.
- Trailing bytes after the program (a newer format's extension).
- Unknown kind / op / port / value-type codes; an op on a kind that
  cannot carry one; malformed varints; implausible string/list/counts
  (larger than the remaining bytes); invalid UTF-8; list depth > 64.
- Structural breaks: duplicate node or connection ids, connections
  referencing nodes that do not exist.

`encode` performs the same structural checks on the way in (unique ids,
resolvable endpoints, finite positions) so a broken graph can never be
written to disk.

Errors are `ScsError` with `ERROR: SCS - …` messages, matching the
machine's error vocabulary.

## Where it is used

- **Built-in applications**: `public/pol/*.pol` + `manifest.json`, built
  deterministically from `demos.ts` by `scripts/build-scs.ts` (fixed build
  epoch). The launcher (`apps.ts`) fetches the manifest and decodes
  programs on selection.
- **Local storage**: IndexedDB (`store.ts`) stores programs as their
  .pol bytes — saved is exactly what is exported.
- **Open / export**: the editor imports .pol files from disk and exports
  the current program as a download.
- **Tests**: `scripts/scs-tests.ts` (255 checks) — round trips for the
  whole library, byte stability, exact position/connection preservation,
  the invalid-file matrix, the on-disk library vs `demos.ts`, and the
  manifest schema.
