# Quoc Viet Le — Portfolio

Personal portfolio site, live at https://q-vietle.github.io

Plain static HTML and CSS: no build step, no scripts.

## Structure

```
index.html              # the whole site: About, Education, Publications, Talks, Teaching, Project demos
assets/css/style.css    # the only stylesheet; follows the reader's light or dark setting
projects/hcmc-map/      # price map of Ho Chi Minh City (data built by src/export_public_map.py in the Real-estate-project repo)
projects/dallas-underwriting/ # interactive calculator (same calculation as real-estate-data-quality/outputs/dallas.html)
projects/king-county/   # house price report (static HTML exported from the R analysis)
projects/vaccine-sentiment/ # vaccine sentiment report, aggregates and results
projects/index.html     # redirects old links to the demos on the home page
.github/workflows/      # GitHub Pages deployment
```

## Editing content

Everything is in `index.html`. To add a demo, put it in its own folder under `projects/`, then copy one
`<li>` in the "Project demos" section.

## Local preview

Open `index.html` in a browser, or run `python -m http.server 8000` and visit http://localhost:8000.

## Deployment

Pushing to `main` triggers `.github/workflows/pages.yml`.
In GitHub: **Settings → Pages → Source: GitHub Actions**.
