"""Small calculations behind the "Calculations" paragraph in README.md. Standard library only.

These are this map's own arithmetic on published counts. They are not results of any
paper, they re-analyse no individual animal's data, and they are not a trial protocol.

Run: python3 programme/feline/reviewer-packet/calculations.py
"""
from math import comb, exp, lgamma, log, sqrt
from statistics import NormalDist

Z = NormalDist()


def fisher(a, b, c, d):
    """Two-sided Fisher exact test for the table [[a, b], [c, d]]."""
    n, row, col = a + b + c + d, a + b, a + c
    p = lambda x: comb(col, x) * comb(n - col, row - x) / comb(n, row)
    seen = p(a)
    return sum(p(x) for x in range(max(0, row + col - n), min(row, col) + 1) if p(x) <= seen * (1 + 1e-9))


def fisher_power(n, p1, p2, alpha=0.05):
    """Exact power of Fisher's test with n animals per group and true proportions p1 and p2."""
    b = lambda x, p: comb(n, x) * p**x * (1 - p) ** (n - x)
    return sum(b(x, p1) * b(y, p2) for x in range(n + 1) for y in range(n + 1) if fisher(x, n - x, y, n - y) < alpha)


def animals_per_group(p1, p2, power=0.8):
    """Smallest group size from which the power stays at or above the target."""
    n = 5
    while not all(fisher_power(n + k, p1, p2) >= power for k in range(3)):
        n += 1
    return n


def t_power(d, n1, n2, crit):
    """Power of a two-sided t-test for a difference of d standard deviations (d = 0 gives the test's size)."""
    df, shift = n1 + n2 - 2, d / sqrt(1 / n1 + 1 / n2)
    total, steps, top = 0.0, 4000, 5.0
    for i in range(1, steps):  # integrate over the estimated SD divided by the true SD
        s = top * i / steps
        density = exp(log(2) + (df / 2) * log(df / 2) - lgamma(df / 2) + (df - 1) * log(s) - df * s * s / 2)
        total += density * (1 - Z.cdf(crit * s - shift) + Z.cdf(-crit * s - shift)) * top / steps
    return total


def solve(f, lo, hi):
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if f(mid) else (lo, mid)
    return (lo + hi) / 2


def detectable_sd(n1, n2, power=0.8, alpha=0.05):
    """Smallest difference in means, in standard deviations, that a t-test finds with the given power."""
    crit = solve(lambda c: t_power(0, n1, n2, c) > alpha, 1, 20)
    return solve(lambda d: t_power(d, n1, n2, crit) < power, 0, 10)


if __name__ == "__main__":
    # Tezuka 2026: 360-day survival 0.83 of 6, 0.80 of 5, 0.20 of 15 -> 5, 4 and 3 cats alive.
    # The paper gives proportions; these are the only whole numbers that fit if no cat was censored.
    alive_t, n_t, alive_c, n_c = 9, 11, 3, 15
    print(f"AIM, 360-day survival {alive_t}/{n_t} v {alive_c}/{n_c}: Fisher P = {fisher(alive_t, n_t - alive_t, alive_c, n_c - alive_c):.4f}")
    k = 0
    while fisher(alive_t - k, n_t - alive_t + k, alive_c, n_c - alive_c) < 0.05:
        k += 1
    print(f"  significance is lost if {k} treated survivors had died instead")
    print(f"AIM, renal diet at the start 7/11 v 4/15: Fisher P = {fisher(7, 4, 4, 11):.2f}")
    print(f"Ross 2006, counts given by an outside reader, 3/22 v 10/23: Fisher P = {fisher(3, 19, 10, 13):.3f}")
    for p1 in (0.8, 0.5):
        print(f"  cats per group for 80% power if 1-year survival is really {p1:.0%} v 20% (Fisher, no dropouts): {animals_per_group(p1, 0.2)}")
    print("Cell-therapy trials, smallest difference a t-test finds with 80% power:")
    print(f"  7 v 7 cats (de Bouvre 2026): {detectable_sd(7, 7):.2f} SD;  4 v 3 cats (Quimby 2016, first phase): {detectable_sd(4, 3):.2f} SD")
