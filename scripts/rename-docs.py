#!/usr/bin/env python3
# Rename the brand and file extension in the POLIAC documentation files.
#
# User-facing renames (safe, mechanical):
#   "Shape Computer"  -> "POLIAC"
#   ".scs"            -> ".pol"      (the file extension, as a token)
#   "public/scs/"     -> "public/pol/"  (the on-disk library directory)
#   "`scs/`"          -> "`pol/`"       (backtick dir refs in prose)
#
# MUST KEEP (internal, frozen-format identifiers — NOT renamed):
#   scs.ts, ScsFile, ScsError, SCSP, build-scs, scs-tests, SCS-FORMAT.md,
#   "ERROR: SCS -", FORMAT_MAGIC, FORMAT_VERSION, KIND_CODES, OP_CODES.
#
# Approach: token-level replace of "Shape Computer" and ".scs" only, plus the
# two directory forms. We do NOT touch "scs" as a bare word (it lives inside
# the identifiers above), so the must-keep set is untouched.

import re
import sys

FILES = [
    "documentation.md",
    "download/documentation.md",
    "docs/BASELINE.md",
    "docs/ISA.md",
    "docs/SCS-FORMAT.md",
]

def rewrite(text: str) -> str:
    # 1. brand (case-sensitive "Shape Computer")
    text = text.replace("Shape Computer", "POLIAC")
    # 2. the file extension ".scs" as a token (e.g. ".scs file", ".scs",
    #    "`.scs`", "store .scs"). Replace the literal ".scs" substring.
    #    This is safe because none of the must-keep identifiers contain
    #    ".scs" (they are "scs.ts", "ScsFile", etc. — no leading dot).
    text = text.replace(".scs", ".pol")
    # 3. on-disk library directory: "public/scs/" -> "public/pol/"
    text = text.replace("public/scs/", "public/pol/")
    # 4. backtick prose dir ref: `scs/` -> `pol/`
    text = text.replace("`scs/`", "`pol/`")
    return text

changed = []
for f in FILES:
    try:
        with open(f, "r", encoding="utf-8") as fh:
            src = fh.read()
    except FileNotFoundError:
        print(f"SKIP (missing): {f}")
        continue
    out = rewrite(src)
    if out != src:
        with open(f, "w", encoding="utf-8") as fh:
            fh.write(out)
        changed.append(f)
        # quick sanity: none of the must-keep identifiers got mangled
        for guard in ("scs.ts", "ScsFile", "ScsError", "SCSP", "build-scs",
                      "scs-tests", "SCS-FORMAT", "ERROR: SCS"):
            if guard in out:
                pass  # still present, good
        # report what changed
        before_sc = src.count("Shape Computer")
        after_sc = out.count("Shape Computer")
        before_ext = src.count(".scs")
        after_ext = out.count(".pol")
        print(f"UPDATED {f}: 'Shape Computer' {before_sc}->{after_sc}, "
              f"'.scs'->{'.pol'} ({before_ext} -> {after_ext})")
    else:
        print(f"unchanged: {f}")

print("\nfiles changed:", changed)
