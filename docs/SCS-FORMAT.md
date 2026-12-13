# The .pol Format — POLIAC Serialized Program (v2)

The native file format for POLIAC programs (BASELINE §21).
Implementation: `src/shape-computer/scs.ts` (pure module — no DOM, no
editor dependencies; it runs in the browser and in bun). File extension:
`.pol`. One file = one complete, editable 2D node program + metadata.

It is a **compact, versioned binary serialization** — not JSON — with a
magic header, a format version, strict validation and a CRC32 trailer.
Decoding a `.pol` file yields exactly the editable program: the same node
ids, kinds, configuration, positions, wires and chip definitions the author
saw. Nothing is flattened, rasterized or screenshotted.

## Design rules

1. **Deterministic.** `encode(program, meta)` is pure: the same program
   and metadata always produce the same bytes. Rebuilds are byte-stable;
   `save → reopen → save` is byte-identical.
2. **Self-describing versioning.** The version field is the migration
   contract: readers accept their version and below, and reject reserved
   flag bits, unknown codes and trailing bytes — never a silent partial
   load. v1 files stay readable forever.
3. **v1 stays byte-identical.** The encoder emits **v1 bytes** whenever a
   program uses none of the v3 features. A program selects v2 only when it
   contains a new node kind, a declared bus width, a named pin, a pin
   direction, a component reference or a chip definition (`needsV2`).
4. **Independent of editor internals.** The code tables below are the
   format's own frozen enums (documented here, defined in scs.ts). They are
   pinned to the current ISA (`isa.ts`) by `scripts/scs-tests.ts` — a new
   node kind or op added without updating the format fails that test loudly
   instead of corrupting files.
5. **Fidelity over cleverness.** Positions are f64 (every JS number
   round-trips bit-exactly). Array order is preserved (it is semantic: the
   entry point is the first label, the first store wins, gfx commands
   rasterize in emission order, chips expand in placement order).

## Byte layout

Little-endian. `varint` = unsigned LEB128. `str` = varint byte-length +
UTF-8 bytes (decoded strictly — invalid UTF-8 is a malformed file).

```
offset  size  field
------  ----  -----
0       4     magic: "SCSP" (0x53 0x43 0x53 0x50)
4       2     u16 format version        (1 or 2)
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
                                          file, gfx and gate may carry one)
                  name    str           "" canonicalizes "absent"
                  hasVal  u8            0/1
                  value   (if hasVal) type u8 + payload:
                                            int    → f64 (rounded)
                                            number → f64
                                            string → str
                                            list   → varint count + items
              connections:
                count    varint
                conn × count:
                  id      str           unique
                  from    str           node id
                  to      str           node id
                  port    u8            0 = A, 1 = B, 2 = C, 3 = in;
                                          0xFF = none;
                                          0xFE = named pin → str follows
              [v2 only] node extensions, per node:
                  width   u8            0 = absent, else 1..32
                  hasIndex u8           0/1; index varint (slice tap)
                  dir     u8            0 = in, 1 = out, 0xFF = none
                  hasRef  u8            0/1; ref str (component definition)
              [v2 only] connection extensions, per conn:
                  hasFromPort u8        0/1; fromPort str (source pin)
                  width       u8        0 = word wire, else 1..32
              [v2 only] components:
                  count   varint
                  def × count:
                    id     str
                    name   str
                    nodes  varint count + node records (v2 fields included)
                    conns  varint count + connection records (v2 included)
end-4   4     u32 crc32 (IEEE) over bytes [4, end-4)
```

The v2 node extensions are written **after** every node's v1 fields, and
the v2 connection extensions **after** every conn's v1 fields. The
components block follows the connection records. This keeps the v1 prefix
meaningful: a v2 reader can walk a v1 file without extensions.

## Code tables (append-only)

| KIND | code | | KIND | code |
| --- | --- | --- | --- | --- |
| value | 0 | | gate | 16 |
| operator | 1 | | dff | 17 |
| print | 2 | | reg | 18 |
| read | 3 | | mux | 19 |
| write | 4 | | demux | 20 |
| in | 5 | | split | 21 |
| load | 6 | | join | 22 |
| store | 7 | | slice | 23 |
| file | 8 | | pin | 24 |
| if | 9 | | comp | 25 |
| label | 10 | | | |
| jump | 11 | | PORT | code |
| jumpif | 12 | | A | 0 |
| display | 13 | | B | 1 |
| xy | 14 | | C | 2 |
| gfx | 15 | | in | 3 |
| | | | named pin | 0xFE |
| | | | (none) | 0xFF |

VALUE codes: `int` 0, `number` 1, `string` 2, `list` 3 (lists nest, depth
capped at 64).

OP codes (u8, per kind): `operator` → add 0, sub 1, multiply 2, divide 3,
lt 4, gt 5, eq 6, neq 7; `file` → read 0, write 1, delete 2, rename 3,
mkdir 4, list 5, exists 6; `gfx` → cls 0, pen 1, px 2, rect 3, line 4,
circle 5, text 6; `gate` → and 0, or 1, not 2, xor 3, nand 4, nor 5,
xnor 6.

Kinds 0..15 are the v1 set; codes 16..25 were appended for ISA v3 and
therefore require v2. A v1 file may never contain them.

## Chips in the file

A `comp` node carries `ref` = the definition id. Definitions are stored
once, whole: their internal nodes (including boundary `pin` nodes) and
wires. Instances inside a definition reference other definitions by id, so
nesting round-trips exactly. The encoder rejects an instance whose `ref`
is not present in the file, and the decoder only accepts a program whose
references resolve.

Recursion is a runtime/expansion error, not a file error: a corrupted or
hand-built file that makes a definition contain itself decodes, but
evaluation reports `ERROR: COMPONENT - recursive definition ...` instead of
looping.

## Validation (decode rejects, never half-loads)

- Not an SCS file (shorter than 16 bytes, or bad magic).
- Unsupported version (0 or greater than the reader's, currently 2).
- Unknown reserved flag bits.
- **CRC mismatch** — covers truncation and byte corruption.
- Trailing bytes after the program (a newer format's extension).
- Unknown kind / op / port / value-type codes; an op on a kind that cannot
  carry one; a v2-only kind in a v1 file; malformed varints; implausible
  string/list/counts; invalid UTF-8; list depth > 64.
- Out-of-range widths (1..32), tap indices (0..31), pin directions.
- Named pins or source pins with an empty name.
- Structural breaks: duplicate node or connection ids, connections
  referencing nodes that do not exist, instances referencing undefined
  components.

`encode` performs the same structural checks on the way in (unique ids,
resolvable endpoints, finite positions, valid widths, resolvable component
refs) so a broken graph can never be written to disk.

Errors are `ScsError` with `ERROR: SCS - …` messages, matching the
machine's error vocabulary.

## Where it is used

- **Built-in applications**: `public/pol/*.pol` + `manifest.json`, built
  deterministically from `demos.ts` by `scripts/build-scs.ts` (fixed build
  epoch). The launcher (`apps.ts`) fetches the manifest and decodes
  programs on selection. `RIPPLE8` and `BANK4` are the hardware reference
  builds.
- **Local storage**: IndexedDB (`store.ts`) stores programs as their .pol
  bytes — saved is exactly what is exported.
- **Open / export**: the editor imports .pol files from disk and exports
  the current program as a download.
- **Tests**: `scripts/scs-tests.ts` (296 checks) — round trips for the
  whole library, byte stability, v1/v2 emission, exact position and
  connection preservation, the invalid-file matrix, the on-disk library vs
  `demos.ts`, and the manifest schema.
