# nordiccloudlabs.com

Static site served by GitHub Pages from `main` (custom domain in CNAME). Anything merged to `main` is live, so work on a branch and open a pull request.

- `index.html`: the homepage, English and Swedish in one file. Each text has a `lang="en"` and a `lang="sv"` span; `assets/site.js` switches them. English footer names Nordic Cloud Labs Pty Ltd, Swedish names Nordic Cloud Labs AB.
- `hl/`: the Hairline line figure in the hero (`agents.js`: six agents building the ridge) and the unchanged Hairline kernel.
- `miljo/privacy/`: the Miljö Chrome extension privacy policy. Its URL is registered with the Chrome Web Store: never move or remove it.
- Design skills in `.claude/skills/` (Hallmark, Hairline, Unslop), versions in `.claude/skills/VENDORED.md`. Follow Hallmark's floor rules and Hairline's ten rules when changing the page.
- Never put an invented number, testimonial or logo on the site.
