"""Pack-economy simulation behind PRODUCT_DECISIONS.md. Run: python3 pack_economy.py

Catalogue: 6 albums x 50 cards. Packs: starter (5 cards, day 1) + one 3-card daily pack.
Draw: pick a rarity by weight, then a card uniformly within that rarity.
Player: opens every daily pack and focuses one album at a time until it is complete.
"""
import random, statistics as st

ALBUMS, SIZE = 6, 50
WEIGHTS = [55, 25, 13, 6, 1]          # common .. legendary, from the PRD
MIX = [22, 14, 8, 4, 2]               # cards of each rarity in a 50-card album
CARDS = [(a, r) for a in range(ALBUMS) for r, n in enumerate(MIX) for _ in range(n)]
POOL = {(a, r): [i for i, c in enumerate(CARDS) if c == (a, r)] for a in range(ALBUMS) for r in range(5)}
WORLD = {r: [i for i, c in enumerate(CARDS) if c[1] == r] for r in range(5)}

def run(rng, rarity=True, targeted=False, swap=None, daily=3, extra=0, limit=6000):
    """swap: duplicates spent per chosen missing card, indexed by rarity. extra: extra cards/day from learning."""
    own, spare, day, first, halfway = set(), 0, 0, None, None
    while day < limit:
        day += 1
        n = daily + extra + (5 if day == 1 else 0)
        for _ in range(n):
            r = rng.choices(range(5), WEIGHTS)[0]
            if not rarity: c = rng.randrange(len(CARDS))
            elif targeted: c = rng.choice(POOL[0, r])
            else: c = rng.choice(WORLD[r])
            if c in own: spare += 1
            else: own.add(c)
        have = sum(1 for i in own if CARDS[i][0] == 0)
        if swap:
            for i in sorted((i for i in range(len(CARDS)) if CARDS[i][0] == 0 and i not in own), key=lambda i: CARDS[i][1]):
                if spare >= swap[CARDS[i][1]]: spare -= swap[CARDS[i][1]]; own.add(i); have += 1
        if halfway is None and have >= SIZE / 2: halfway = day
        if have == SIZE: return halfway, day
    return halfway, limit

SC = [
 ("A. Uniform odds, world packs, no swap", dict(rarity=False)),
 ("B. PRD odds, world packs, no swap", dict()),
 ("C. PRD odds, chosen-album packs, no swap", dict(targeted=True)),
 ("D. C + swap at 2/3/4/6/8 duplicates", dict(targeted=True, swap=[2,3,4,6,8])),
 ("E. D + one 3-card learning pack a day", dict(targeted=True, swap=[2,3,4,6,8], extra=3)),
]
if __name__ == "__main__":
    print(f"{'scenario':46}{'half album':>11}{'median':>8}{'p90':>7}   (days)")
    for name, kw in SC:
        rng = random.Random(7); res = [run(rng, **kw) for _ in range(400)]
        full = sorted(d for _, d in res)
        print(f"{name:46}{st.median(h for h,_ in res):>11.0f}{st.median(full):>8.0f}{full[360]:>7}")
