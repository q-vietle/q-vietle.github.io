"""Draw the figures of the site and put them into the pages.

Run after a project's results change:  python tools/figures.py
The numbers are in tools/figures.json, with the file in each project that they come from.
"""
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "tools" / "figures.json").read_text(encoding="utf-8"))
W = 440  # drawing width; text stays readable when a phone shrinks it


def text(x, y, s, cls="", anchor="start"):
    return f'<text x="{x:.1f}" y="{y:.1f}" class="{cls}" text-anchor="{anchor}">{s}</text>'


def rect(x, y, w, h, cls):
    return f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(w, 0):.1f}" height="{h:.1f}" class="{cls}"/>'


def line(x1, y1, x2, y2, cls="axis"):
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" class="{cls}"/>'


def path(points, cls):
    return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in points)}" class="ln {cls}"/>'


def svg(height, title, parts):
    return (f'<svg viewBox="0 0 {W} {height}" role="img" aria-label="{title}">' + "".join(parts) + "</svg>")


def readmission(d):
    """Share readmitted by discharge destination; the rehabilitation stay itself in orange."""
    out, x0, scale = [], 122, (W - 122 - 150) / 27
    for i, (name, patients, readmitted, rehab) in enumerate(d["rows"]):
        y = 34 + 46 * i
        total, part = 100 * readmitted / patients, 100 * rehab / patients
        out += [text(x0 - 10, y + 18, name, "", "end"), rect(x0, y, scale * (total - part), 26, "blue"),
                rect(x0 + scale * (total - part), y, scale * part, 26, "signal"),
                text(x0 + scale * total + 7, y + 18, f"{total:.0f}%", "b")]
        if part > 5:
            out.append(text(x0 + scale * total + 40, y + 18, f"({part:.0f}% rehab)", "m"))
    out.append(text(0, 15, "Readmitted within 30 days, by discharge destination", "b"))
    return svg(34 + 46 * len(d["rows"]) + 2, d["alt"], out)


def intervals(d):
    out, x0, x1 = [text(0, 15, d["title"], "b")], 150, W - 62
    low, high = d["range"]
    x = lambda v: x0 + (v - low) / (high - low) * (x1 - x0)
    bottom = 44 + 46 * len(d["rows"]) - 12
    out.append(line(x(0), 30, x(0), bottom))
    for t in d["ticks"]:
        out.append(text(x(t), bottom + 18, f"${t:g}" if t else "0", "m", "middle"))
    for i, (name, est, lo, hi, cls) in enumerate(d["rows"]):
        y = 52 + 46 * i
        out += [text(x0 - 14, y + 4, name, "", "end"), f'<line x1="{x(lo):.1f}" y1="{y}" x2="{x(hi):.1f}" y2="{y}" class="l{cls}" stroke-width="2.4"/>',
                f'<circle cx="{x(est):.1f}" cy="{y}" r="5.5" class="{cls}"/>', text(W, y + 4, f"${est:.2f}", "b", "end")]
    return svg(bottom + 26, d["alt"], out)


def var(d):
    """Daily losses as thin bars with the 250-day limit as a line."""
    rows, x0, x1, top, base = d["rows"], 26, W - 4, 40, 196
    x = lambda i: x0 + i / (len(rows) - 1) * (x1 - x0)
    y = lambda v: base - v / 15 * (base - top)
    out = [text(0, 15, d["title"], "b")]
    for t in (0, 5, 10, 15):
        out += [line(x0, y(t), x1, y(t)), text(x0 - 6, y(t) + 4, t, "m", "end")]
    out += [f'<path d="{"".join(f"M{x(i):.1f} {y(0):.1f}V{y(r[1]):.1f}" for i, r in enumerate(rows) if r[1] > .4)}" class="lpale" stroke-width="1.6" fill="none"/>']
    steps, last = [], None
    for i, r in enumerate(rows):
        if r[2] != last:
            steps += ([(x(i), y(last))] if last is not None else []) + [(x(i), y(r[2]))]
            last = r[2]
    out.append(path(steps + [(x1, y(last))], "lsignal"))
    for i, r in enumerate(rows):
        if r[0] in d["labels"]:
            out.append(text(x(i), base + 18, d["labels"][r[0]], "m", "middle"))
    out += [text(x(int(.52 * len(rows))), y(10.6), "99% limit from the last 250 days", "", "middle")]
    return svg(base + 24, d["alt"], out)


def lines(d):
    """Two chances against price."""
    x0, x1, top, base = 42, W - 14, 42, 206
    prices = d["price"]
    x = lambda p: x0 + (p - prices[0]) / (prices[-1] - prices[0]) * (x1 - x0)
    y = lambda v: base - v / 100 * (base - top)
    out = [text(0, 15, d["title"], "b")]
    for t in (0, 25, 50, 75, 100):
        out += [line(x0, y(t), x1, y(t)), text(x0 - 6, y(t) + 4, f"{t}%", "m", "end")]
    out += [path([(x(p), y(v)) for p, v in zip(prices, d["reach"])], "lblue"), path([(x(p), y(v)) for p, v in zip(prices, d["lose"])], "lsignal")]
    for p in d["ticks"]:
        out.append(text(x(p), base + 18, f"${p}M", "m", "middle"))
    for label, p, v, dy in d["notes"]:
        out.append(text(x(p), y(v) + dy, label, "", "middle"))
    return svg(base + 24, d["alt"], out)


def tries(d):
    """Change in log loss against a default forest, by the number of settings tried."""
    x0, x1, top, base = 46, W - 8, 34, 238
    low, high = d["range"]
    x = lambda k: x0 + (k - 1) / 23 * (x1 - x0)
    y = lambda v: base - (v - low) / (high - low) * (base - top)
    out = [text(0, 15, d["title"], "b")]
    for t in d["ticks"]:
        out += [line(x0, y(t), x1, y(t)), text(x0 - 6, y(t) + 4, f"{t:+d}%".replace("-", "\u2212") if t else "0", "m", "end")]
    for name, cls, note, (k, v) in (("random_search", "signal", "random forest, four parameters", (9, 2.4)), ("alpha", "blue", "Dirichlet weights, alpha only", (4, -16))):
        points = [(x(i), y(c)) for i, c in d[name]]
        out += [path(points, f"l{cls}")] + [f'<circle cx="{px:.1f}" cy="{py:.1f}" r="3.6" class="{cls}"/>' for px, py in points]
        out += [f'<circle cx="{x(k) - 10:.1f}" cy="{y(v) - 4:.1f}" r="4" class="{cls}"/>', text(x(k), y(v), note, "")]
    for k in (1, 4, 8, 12, 16, 20, 24):
        out.append(text(x(k), base + 20, k, "m", "middle"))
    out.append(text((x0 + x1) / 2, base + 40, "Settings tried", "m", "middle"))
    return svg(base + 46, d["alt"], out)


def districts(d):
    """Districts shaded by the median asking price; grey where there are fewer than five prices."""
    out, top, h = [text(0, 15, d["title"], "b")], 26, d["height"]
    out.append(f'<svg y="{top}" width="{W}" height="{h}" viewBox="0 0 {W} {h}">')  # the inner drawing cuts off the rural districts
    for name, value, shape in d["shapes"]:
        shade = "none" if value is None else f"s{1 + (value >= 100) + (value >= 150) + (value >= 200)}"
        out.append(f'<path d="{shape}" class="area {shade}"/>')
    for label, value, x, y, cls, *lead in d["labels"]:
        if lead:
            out.append(line(*lead, "lead"))
        out += [text(x, y, label, f"map {cls}", "middle"), text(x, y + 13, value, f"map b {cls}", "middle")]
    out.append("</svg>")
    return svg(h + top, d["alt"], out)


def months(d):
    """Median signed error by month with intervals."""
    x0, x1, top, base = 34, W - 34, 40, 190
    rows = d["rows"]
    x = lambda i: x0 + 14 + i / (len(rows) - 1) * (x1 - x0 - 14)
    y = lambda v: base - 34 - v / 9 * (base - 34 - top)
    out = [text(0, 15, d["title"], "b")]
    for t in d["ticks"]:
        out += [line(x0, y(t), W - 4, y(t)), text(x0 - 6, y(t) + 4, f"{t}%", "m", "end")]
    for i, (month, mid, low, high) in enumerate(rows):
        out.append(f'<line x1="{x(i):.1f}" y1="{y(low):.1f}" x2="{x(i):.1f}" y2="{y(high):.1f}" class="lblue" stroke-width="2.2"/>')
        if month in d["labels"]:
            out.append(text(x(i), base + 18, d["labels"][month], "m", "middle"))
    out.append(path([(x(i), y(r[1])) for i, r in enumerate(rows)], "lblue"))
    out += [f'<circle cx="{x(i):.1f}" cy="{y(r[1]):.1f}" r="4.6" class="blue"/>' for i, r in enumerate(rows)]
    return svg(base + 24, d["alt"], out)


def pairs(d):
    """Two intervals per row: the same accounts and different accounts."""
    x0, x1 = 142, W - 10
    low, high = d["range"]
    x = lambda v: x0 + (v - low) / (high - low) * (x1 - x0)
    bottom = 62 + 46 * len(d["rows"]) - 10
    out = [text(0, 15, d["title"], "b"), line(x(0), 48, x(0), bottom)]
    for i, (name, cls) in enumerate(zip(d["groups"], ("blue", "signal"))):
        out += [f'<circle cx="{6 + 130 * i}" cy="35" r="5" class="{cls}"/>', text(17 + 130 * i, 39, name)]
    for t in d["ticks"]:
        out.append(text(x(t), bottom + 18, f"{t:g}".replace("-", "−") if t else "0", "m", "middle"))
    for i, (name, *groups) in enumerate(d["rows"]):
        out.append(text(x0 - 12, 80 + 46 * i, name, "", "end"))
        for (mid, lo, hi), cls, dy in zip(groups, ("blue", "signal"), (68, 84)):
            y = dy + 46 * i
            out += [f'<line x1="{x(lo):.1f}" y1="{y}" x2="{x(hi):.1f}" y2="{y}" class="l{cls}" stroke-width="2.4"/>', f'<circle cx="{x(mid):.1f}" cy="{y}" r="5" class="{cls}"/>']
    return svg(bottom + 26, d["alt"], out)


def shares(d):
    """Points earned on answered items and estimated for blank ones."""
    out, x0, scale = [text(0, 15, d["title"], "b")], 118, (W - 118 - 168) / 80
    for i, (name, answered, blank) in enumerate(d["rows"]):
        y = 38 + 78 * i
        out += [text(x0 - 10, y + 32, name, "", "end"), rect(x0, y, scale * answered, 24, "blue"), text(x0 + scale * answered + 7, y + 17, f"{answered:.0f}%", "b"),
                rect(x0, y + 28, scale * blank, 24, "signal"), text(x0 + scale * blank + 7, y + 45, f"{blank:.0f}%", "b"),
                text(x0 + scale * answered + 40, y + 17, "answered", "m"), text(x0 + scale * blank + 40, y + 45, "left blank, estimated", "m")]
    return svg(38 + 78 * len(d["rows"]) - 20, d["alt"], out)


def athletes(d):
    x0, top, base = 24, 34, 186
    step = (W - x0) / d["n"]
    y = lambda v: base - v / 13 * (base - top)
    out = [text(0, 15, d["title"], "b")]
    for t in (0, 5, 10):
        out += [line(x0, y(t), W, y(t)), text(x0 - 6, y(t) + 4, t, "m", "end")]
    out += [rect(x0 + step * i + 1, y(v), step - 2, base - y(v), "signal" if i == 0 else "blue") for i, v in enumerate(d["rows"])]
    out += [text(x0 + step * 1.4, y(13) + 12, "13 of the 47 injuries", ""), text(x0 + step * 32, y(0) - 10, "35 players without an injury", "m", "middle")]
    return svg(base + 8, d["alt"], out)


def devices(d):
    """One dot per person on a log scale; the four with exchanged files in orange."""
    x0, x1, top, base = 34, W - 6, 34, 190
    x = lambda i: x0 + 10 + i / (len(d["rows"]) - 1) * (x1 - x0 - 16)
    y = lambda v: base - math.log(v / .1) / math.log(120) * (base - top)
    out = [text(0, 15, d["title"], "b")]
    for t in (.1, 1, 10):
        out += [line(x0, y(t), x1, y(t)), text(x0 - 6, y(t) + 4, f"{t:g}", "m", "end")]
    out += [f'<circle cx="{x(i):.1f}" cy="{y(v):.1f}" r="4" class="{"signal" if swapped else "blue"}"/>' for i, (v, swapped) in enumerate(d["rows"])]
    out += [text(x(5.2), y(.22), "IDs 1637 to 1640: files exchanged", ""), text(x(28), y(2.6), "the other 47 people", "m", "middle")]
    return svg(base + 8, d["alt"], out)


def toenail(d):
    """Two treatments by month."""
    x0, x1, top, base = 42, W - 14, 38, 186
    x = lambda m: x0 + 8 + m / 12 * (x1 - x0 - 16)
    y = lambda v: base - v / 100 * (base - top)
    out = [text(0, 15, d["title"], "b")]
    for t in (0, 50, 100):
        out += [line(x0, y(t), x1, y(t)), text(x0 - 6, y(t) + 4, f"{t}%", "m", "end")]
    for name, cls in (("itraconazole", "signal"), ("terbinafine", "blue")):
        points = [(x(m), y(v)) for m, v in zip(d["months"], d[name])]
        out += [path(points, f"l{cls}")] + [f'<circle cx="{px:.1f}" cy="{py:.1f}" r="4" class="{cls}"/>' for px, py in points]
    out += [text(x(m), base + 18, m, "m", "middle") for m in d["months"]]
    for i, (name, cls) in enumerate((("Itraconazole", "signal"), ("Terbinafine", "blue"))):
        out += [f'<circle cx="{x(7.6):.1f}" cy="{58 + 20 * i}" r="5" class="{cls}"/>', text(x(7.6) + 11, 62 + 20 * i, name)]
    return svg(base + 24, d["alt"], out)


DRAW = {"hcmc": districts, "readmission": readmission, "email": intervals, "var": var, "dallas": lines, "dirichlet": tries,
        "king": months, "vaccine": pairs, "scoring": shares, "athletes": athletes, "devices": devices, "toenail": toenail}

if __name__ == "__main__":
    for file in ("research/index.html", "projects/index.html"):
        page = (ROOT / file).read_text(encoding="utf-8")
        for name in re.findall(r"<!-- figure:(\w+) -->", page):
            page = re.sub(rf"(<!-- figure:{name} -->).*?(<!-- /figure -->)", lambda m: m[1] + DRAW[name](DATA[name]) + m[2], page, flags=re.S)
            print(file, name)
        (ROOT / file).write_text(page, encoding="utf-8", newline="\n")
