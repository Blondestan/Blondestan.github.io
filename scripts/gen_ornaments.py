"""Draw the garland that decorates each season's scroll, as public/ornaments/<season>.svg.

The drawings are repeatable: run the script again after changing it and commit the result.
"""

import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public" / "ornaments"
WIDTH, HEIGHT = 720, 96


def at(x, y, body, turn=0, size=1):
    return f'<g transform="translate({x:.1f} {y:.1f}) rotate({turn:.0f}) scale({size:.2f})">{body}</g>'


def leaf(color):
    return f'<path d="M0 0C6-9 18-10 26 0C18 9 6 8 0 0Z" fill="{color}"/><path d="M2 0H22" stroke="#0002" stroke-width="1.4"/>'


def blossom(petal, heart="#f5c83b", petals=5):
    ring = "".join(
        f'<ellipse cx="0" cy="-9" rx="6" ry="9" fill="{petal}" transform="rotate({i * 360 / petals:.0f})"/>' for i in range(petals)
    )
    return f'{ring}<circle r="4.6" fill="{heart}"/>'


def tulip(color):
    return f'<path d="M-10-14L-5-7L0-16L5-7L10-14V1C10 9-10 9-10 1Z" fill="{color}"/><path d="M0 7V24" stroke="#4d7a2f" stroke-width="3"/>'


def maple(color):
    return (
        f'<path d="M0-20L5-10L13-14L11-4L21-3L13 4L15 10L4 9L0 13L-4 9L-15 10L-13 4L-21-3L-11-4L-13-14L-5-10Z" fill="{color}"/>'
        '<path d="M0-12V22" stroke="#5a2f16" stroke-width="1.8"/>'
    )


def pumpkin():
    return (
        '<path d="M-2-13Q1-20 6-20" stroke="#5e7234" stroke-width="4" fill="none"/>'
        '<ellipse rx="21" ry="14" fill="#d2661a"/><ellipse rx="13" ry="14.5" fill="#e2761b"/><ellipse rx="5" ry="15" fill="#ee8a30"/>'
    )


def grapes():
    dots = "".join(
        f'<circle cx="{(col - (3 - row) / 2) * 9:.1f}" cy="{row * 8}" r="5.4" fill="{"#6b2140" if (row + col) % 2 else "#83305a"}"/>'
        for row in range(4) for col in range(4 - row)
    )
    return f'<path d="M0-4V-13" stroke="#5a2f16" stroke-width="2.4"/>{dots}'


def holly():
    side = '<path d="M0 0Q5-9 10-6Q14-13 19-7Q25-10 29 0Q25 10 19 7Q14 13 10 6Q5 9 0 0Z" fill="#1f5a41"/><path d="M3 0H25" stroke="#4c8a6b" stroke-width="1.4"/>'
    berries = '<circle cx="-4" cy="3" r="5" fill="#b0232c"/><circle cx="4" cy="4" r="5" fill="#c9303a"/><circle cy="-4" r="5" fill="#d8434e"/>'
    return at(3, 0, side, -18) + at(-3, 0, side, 198) + berries


def bulb(color):
    return f'<rect x="-3.5" y="-5" width="7" height="6" fill="#4b4640"/><path d="M-4 1C-9 9-5 17 0 20C5 17 9 9 4 1Z" fill="{color}"/><path d="M-2 5Q-4 10-2 13" stroke="#fff9" stroke-width="1.6" fill="none"/>'


def skull():
    bone = '<path d="M-34 0H34" stroke="#f6ecd6" stroke-width="7" stroke-linecap="round"/>' + "".join(
        f'<circle cx="{x}" cy="{y}" r="5.6" fill="#f6ecd6"/>' for x in (-35, 35) for y in (-4, 4))
    return (
        at(0, 8, bone, 24) + at(0, 8, bone, -24)
        + '<path d="M-19-6C-19-32 19-32 19-6C19 2 14 5 12 7V16H-12V7C-14 5-19 2-19-6Z" fill="#f6ecd6"/>'
        '<circle cx="-8" cy="-7" r="5.4" fill="#35210f"/><circle cx="8" cy="-7" r="5.4" fill="#35210f"/>'
        '<path d="M0-1L-3 5H3ZM-5 9V16M0 9V16M5 9V16" stroke="#35210f" stroke-width="1.6" fill="#35210f"/>'
    )


def vine(rng, color, width, amplitude, draw):
    """A hanging stem with something drawn at every step along it."""
    y = lambda x: 26 + math.sin(x / WIDTH * math.pi * 5) * amplitude
    points = " ".join(f"{x},{y(x):.1f}" for x in range(0, WIDTH + 1, 12))
    parts = [f'<polyline points="{points}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round"/>']
    for i, x in enumerate(range(14, WIDTH - 8, 23)):
        parts.append(draw(i, x, y(x), rng))
    return "".join(parts)


def spring(rng):
    flowers = [blossom("#f193b8"), tulip("#c93b66"), blossom("#fffdf6"), tulip("#f28a35"), blossom("#b565c9")]

    def draw(i, x, y, r):
        green = at(x, y, leaf(r.choice(["#4d7a2f", "#6fa03f", "#86b84f"])), r.choice([-40, 35, 140, 215]))
        return green + (at(x + 6, y + 2, flowers[(i // 2) % 5], r.uniform(-18, 18), r.uniform(1, 1.35)) if i % 2 == 0 else "")

    return vine(rng, "#4d7a2f", 3, 9, draw)


def summer(rng):
    rope = vine(rng, "#b98b54", 8, 6, lambda i, x, y, r: at(x, y, '<path d="M-4 4L4-4" stroke="#7c5830" stroke-width="2.4"/>'))
    coins = "".join(at(x, 44, '<circle r="9" fill="#d9a632"/><circle r="6" fill="#f2c94f"/>') for x in (120, 145, 575, 600))
    return rope + coins + at(WIDTH / 2, 42, '<circle r="44" fill="#7d231c"/><circle r="38" fill="#9c2d24"/>') + at(WIDTH / 2, 42, skull(), 0, 0.86)


def autumn(rng):
    colors = ["#ad4318", "#d58f24", "#8f2d33", "#e08a28", "#b98b3e"]

    def draw(i, x, y, r):
        big = {4: pumpkin(), 15: grapes(), 26: pumpkin(), 10: grapes(), 21: grapes()}
        if i in big:
            return at(x, y + 10, big[i], 0, 1.25)
        return at(x, y + r.uniform(-6, 9), maple(r.choice(colors)), r.uniform(-70, 70), r.uniform(0.75, 1.15))

    return vine(rng, "#5a2f16", 3, 8, draw)


def winter(rng):
    lights = ["#d8323f", "#e8b93c", "#4c9a62", "#3b7fb0"]

    def draw(i, x, y, r):
        needles = "".join(f'<path d="M0 0L{r.uniform(-9, 9):.0f} {s * r.uniform(12, 18):.0f}" stroke="{r.choice(["#1f5a41", "#2c6b50", "#3a7a63"])}" stroke-width="3" stroke-linecap="round"/>' for s in (-1, 1) for _ in range(5))
        extra = at(x, y + 3, holly(), 0, 1.15) if i % 5 == 2 else at(x, y + 9, bulb(lights[i % 4]), r.uniform(-12, 12), 1.15) if i % 5 in (0, 4) else ""
        return at(x, y, needles) + at(x + 11, y, needles) + extra

    return vine(rng, "#1f5a41", 6, 8, draw)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for season in (spring, summer, autumn, winter):
        body = season(random.Random(season.__name__))
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}">{body}</svg>\n'
        (OUT / f"{season.__name__}.svg").write_text(svg, encoding="utf-8")


if __name__ == "__main__":
    main()
