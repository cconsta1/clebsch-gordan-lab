#!/usr/bin/env python3
"""Exact Wigner 3j reference values from SymPy for tests/wigxj/fixture.test.js.

    pip install sympy
    python3 scripts/make_reference.py

Writes tests/fixtures/wigner3j.json. Arguments are doubled integers
[2j1, 2j2, 2j3, 2m1, 2m2, 2m3]; each value is stored exactly as
sign * sqrt(p / q) (p, q reduced, as decimal strings) plus a 30-digit decimal.
The random part is seeded, so the output is reproducible.
"""

import json
import random
import sys
import time
from pathlib import Path

import sympy
from sympy import Rational
from sympy.physics.wigner import wigner_3j

OUT = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "wigner3j.json"
SEED = 20260927


def passes_trivial_rules(t):
    """Same rules as src/core/wigxj/zeros.js."""
    tj, tm = t[:3], t[3:]
    if any(j < 0 for j in tj):
        return False
    if any((j + m) % 2 or abs(m) > j for j, m in zip(tj, tm)):
        return False
    if sum(tm) != 0 or sum(tj) % 2:
        return False
    return abs(tj[0] - tj[1]) <= tj[2] <= tj[0] + tj[1]


def entry(t):
    value = wigner_3j(*[Rational(x, 2) for x in t])
    # value**2 is already an exact Rational. Do not use nsimplify here: it
    # approximates, and it turns very small values (~1e-33) into wrong fractions.
    square = value**2
    assert square.is_Rational, (t, value)
    return {
        "t": list(t),
        "sign": int(sympy.sign(value)),
        "p": str(square.p),
        "q": str(square.q),
        "decimal": str(sympy.N(value, 30)),
    }


def exhaustive_small(max_two_j=8):
    """Every symbol with all 2j <= max_two_j that passes the trivial rules."""
    for a in range(max_two_j + 1):
        for b in range(max_two_j + 1):
            for c in range(max_two_j + 1):
                for m1 in range(-a, a + 1, 2):
                    for m2 in range(-b, b + 1, 2):
                        t = (a, b, c, m1, m2, -m1 - m2)
                        if passes_trivial_rules(t):
                            yield t


def random_symbol(rng, max_two_j, min_two_j=0):
    """Random symbol passing the trivial rules, with 2j1, 2j2 in [min_two_j, max_two_j]."""
    while True:
        a = rng.randint(min_two_j, max_two_j)
        b = rng.randint(min_two_j, max_two_j)
        c = rng.randint(abs(a - b), a + b)
        m1 = -a + 2 * rng.randint(0, a)
        m2 = -b + 2 * rng.randint(0, b)
        t = (a, b, c, m1, m2, -m1 - m2)
        if c <= max_two_j and passes_trivial_rules(t):
            return t


def main():
    rng = random.Random(SEED)
    started = time.time()
    small = list(exhaustive_small())
    medium = [random_symbol(rng, 200) for _ in range(300)]
    large = [random_symbol(rng, 1010, 990) for _ in range(10)]
    symbols = []
    for i, t in enumerate(small + medium + large):
        symbols.append(entry(t))
        if i % 500 == 0:
            print(f"  {i} / {len(small) + len(medium) + len(large)}", file=sys.stderr)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "generator": "scripts/make_reference.py",
        "sympy_version": sympy.__version__,
        "seed": SEED,
        "counts": {"exhaustive_2j_le_8": len(small), "random_2j_le_200": len(medium), "large_2j_about_1000": len(large)},
        "symbols": symbols,
    }, separators=(",", ":")) + "\n")
    print(f"wrote {len(symbols)} symbols to {OUT} in {time.time() - started:.1f} s")


if __name__ == "__main__":
    main()
