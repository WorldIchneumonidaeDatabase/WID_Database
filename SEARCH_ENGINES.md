# WID and search engines

How the World Ichneumonidae Database (https://worldichneumonidae.com) is made visible to Google and other search engines. Set up in December 2026.

## The problem

WID is a single-page app: the browser loads one page and fills it with data from TaxonWorks. Until December 2026 the site also used `#` addresses (`/#/otus/682063/overview`). Search engines ignore everything after the `#`, so Google saw only the home page and none of the taxa or keys.

## What was changed

**Real addresses.** `hash_mode` is `false` in `config/router.yml`, so pages have normal addresses, e.g. https://worldichneumonidae.com/otus/682063/overview.

**Old links still work.** A small script in `index.html` moves old `#/` links (in papers, emails, other websites) to the new address.

**One page per taxon and per key.** After the normal build, `scripts/seo-pages.mjs` writes into `dist/`:

- one small page per taxon (`/otus/<id>/overview/`), with the taxon's name, author, rank and parent in the page title and description;
- one page per identification key (`/key/<id>/`), with the key's title, number of couplets and taxa, and the paper it comes from;
- pages for the fixed sections (every file in `pages/`, plus Keys and News);
- `404.html`, so any other address still opens the site;
- `sitemap.xml`, the list of all these addresses;
- `robots.txt`, which points search engines to the sitemap.

Each of these pages loads the normal WID site, so visitors see no difference. Only `dist/` (the published site) changes; nothing is added to the repository.

Optional settings (for example the description of the Keys page) are in `config/seo.yml`. The same script is used by the Syrphidae of Italy site.

The script reads TaxonWorks with the public project token in `config/api.yml` and takes a few seconds. To run it by hand after a build:

    npm run build
    node scripts/seo-pages.mjs

**Titles for keys.** `modules/keys/KeyView.vue` and `modules/keys/KeysIndex.vue` set their own page title and description, so a key keeps its title once the page has loaded.

## When it runs

The workflow `.github/workflows/gh-pages.yml` builds and publishes the site, and runs the script after the build:

- every time the `setup` or `main` branch is pushed (note: `main` has its own copy of the workflow, `deploy.yml`, which does not run the script, so publish from `setup`);
- every Monday at 07:00 UTC, so new taxa and keys added in TaxonWorks reach the sitemap even without a push;
- by hand, from the Actions tab on GitHub ("Run workflow").

New taxa and keys appear on the website immediately, because it reads TaxonWorks live. The search-engine pages and the sitemap are updated at the next build.

GitHub turns off scheduled workflows after 60 days without activity in the repository and sends an email first. Any push, or "Enable workflow" in the Actions tab, turns it back on.

## Google Search Console

The domain is verified in Google Search Console (https://search.google.com/search-console) with a DNS record. Do not remove that record, or the verification is lost.

The sitemap is submitted as `https://worldichneumonidae.com/sitemap.xml`; it does not need to be submitted again after updates.

Useful reports:

- **Pages**: how many addresses Google has indexed, and why others are not.
- **Performance**: which searches bring people to WID.
- **URL Inspection**: test a single address and ask Google to (re)index it.

## Note on .gitignore

`.gitignore` ignores everything except a few folders. Files in `.github/` and `scripts/`, and this file, must be added the first time with `git add -f`; after that, git tracks changes to them normally.

## Undoing it

Set `hash_mode: true` in `config/router.yml` and remove the "Pages for search engines" step from the workflow. The site goes back to `#` addresses; links already shared with the new addresses may then stop working.
