# q-vietle.github.io

Source of my website, https://q-vietle.github.io. It is static HTML and CSS, without a build step. The layout is inspired by the [al-folio](https://github.com/alshedivat/al-folio) theme.

| Path | Content |
|---|---|
| `index.html` | about, teaching, activities, awards |
| `research/` | research projects and publications |
| `projects/` | applied projects and statistical consulting |
| `projects/hcmc-map/` | price map of Ho Chi Minh City; the data come from [hcmc-price-map](https://github.com/q-vietle/hcmc-price-map) |
| `projects/dallas-underwriting/` | calculator and memo from [dallas-apartment-investment](https://github.com/q-vietle/dallas-apartment-investment) |
| `projects/king-county/` | report from [king-county-house-prices](https://github.com/q-vietle/king-county-house-prices) |
| `projects/vaccine-sentiment/` | report from [vaccine-sentiment](https://github.com/q-vietle/vaccine-sentiment) |
| `assets/` | stylesheet, photo and the font (Libre Franklin) with its license |
| `tools/` | `figures.py` draws the figures from `figures.json`; `check_calculator.cjs` checks the Dallas calculator against the Python model |

To preview it, run `python -m http.server 8000` and open http://localhost:8000. A push to `main` publishes the site through GitHub Actions.
