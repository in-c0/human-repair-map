"""Small calculations behind three sentences in README.md. Standard library only.

These are this map's own arithmetic on published counts. They are not results of any
paper, they re-analyse no individual animal's data, and they are not a trial protocol.

Run: python3 programme/feline/reviewer-packet/calculations.py
"""
from math import comb, sqrt, asin, ceil
from statistics import NormalDist

Z = NormalDist()


def fisher(a, b, c, d):
    """Two-sided Fisher exact test for the table [[a, b], [c, d]]."""
    n, row, col = a + b + c + d, a + b, a + c
    p = lambda x: comb(col, x) * comb(n - col, row - x) / comb(n, row)
    seen = p(a)
    return sum(p(x) for x in range(max(0, row + col - n), min(row, col) + 1) if p(x) <= seen * (1 + 1e-9))


def n_per_arm(p1, p2, power=0.8, alpha=0.05):
    """Cats per arm to tell two survival proportions apart (arcsine approximation)."""
    h = 2 * asin(sqrt(p1)) - 2 * asin(sqrt(p2))
    return ceil(2 * ((Z.inv_cdf(1 - alpha / 2) + Z.inv_cdf(power)) / h) ** 2)


def detectable_sd(n1, n2, power=0.8, alpha=0.05):
    """Smallest difference in means, in standard deviations, found with the given power (normal approximation)."""
    return (Z.inv_cdf(1 - alpha / 2) + Z.inv_cdf(power)) * sqrt(1 / n1 + 1 / n2)


if __name__ == "__main__":
    # Tezuka 2026: 360-day survival 0.83 of 6, 0.80 of 5, 0.20 of 15 -> 5, 4 and 3 cats alive.
    # The paper gives proportions; the counts are the only whole numbers that fit them.
    alive_t, n_t, alive_c, n_c = 9, 11, 3, 15
    print(f"AIM, 360-day survival {alive_t}/{n_t} v {alive_c}/{n_c}: Fisher P = {fisher(alive_t, n_t - alive_t, alive_c, n_c - alive_c):.4f}")
    k = 0
    while fisher(alive_t - k, n_t - alive_t + k, alive_c, n_c - alive_c) < 0.05:
        k += 1
    print(f"  the difference stops being significant if {k} treated survivors had died instead")
    print(f"AIM, renal diet at the start 7/11 v 4/15: Fisher P = {fisher(7, 4, 4, 11):.2f}")
    for p1 in (0.8, 0.5, 0.4):
        print(f"  cats per arm for 80% power if 1-year survival is really {p1:.0%} v 20%: {n_per_arm(p1, 0.2)}")
    print(f"Cell-therapy trials, smallest difference found with 80% power:")
    print(f"  7 v 7 cats (de Bouvre 2026): {detectable_sd(7, 7):.1f} SD;  4 v 3 cats (Quimby 2016, first phase): {detectable_sd(4, 3):.1f} SD")
