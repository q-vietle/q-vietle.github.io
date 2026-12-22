# q-vietle.github.io

Source of my website, https://q-vietle.github.io. It is static HTML and CSS, without a build step.

| Path | Content |
|---|---|
| `index.html` | the home page |
| `assets/` | stylesheet and the two fonts (STIX Two Text, Libre Franklin), served from here with their licenses |
| `tools/` | `figures.py` redraws the figures of the home page from `figures.json`; `check_calculator.cjs` checks the Dallas calculator against the Python model |
| `projects/hcmc-map/` | price map of Ho Chi Minh City; the data come from [hcmc-price-map](https://github.com/q-vietle/hcmc-price-map) |
| `projects/dallas-underwriting/` | calculator and memo from [dallas-apartment-investment](https://github.com/q-vietle/dallas-apartment-investment) |
| `projects/king-county/` | report from [king-county-house-prices](https://github.com/q-vietle/king-county-house-prices) |
| `projects/vaccine-sentiment/` | report from [vaccine-sentiment](https://github.com/q-vietle/vaccine-sentiment) |

To preview it, run `python -m http.server 8000` and open http://localhost:8000. A push to `main` publishes the site through GitHub Actions.
