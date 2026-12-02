# Blocks gallery walkthrough

Date: 2026-12-02. Source: the [Blocks gallery design](../designs/2026-12-02-blocks-gallery.md),
implemented in three phases (viewer and names, folded examples, new blocks).

Command, against the built docs site served on loopback:

```sh
bun scripts/site-walkthrough.ts --base http://127.0.0.1:13014/ --out <dir> \
  --compare docs/records/site-walkthrough/2026-12-02-pages.json
```

The facts of this run are saved as
[2026-12-02-blocks-pages.json](site-walkthrough/2026-12-02-blocks-pages.json), the baseline for the
next comparison.

Result: 172 pages crawled, no non-200 page, no non-200 file, no horizontal overflow at 1280 or 390
pixels and no console error.

## What the crawl now covers

- `/blocks/` (the featured blocks), nine category pages under `/blocks/<category>/` and the Themes
  guide at `/guides/themes/`.
- One full-screen page per block, `/view/<name>/`, for all 24 blocks. It is not a site page, so it is
  absent from `llms.txt` and the search index, and the crawl reaches it through each viewer's
  "Open full screen" link.
- Removed on purpose, without redirects: `/blocks/<old-name>/`, `/registry/*` and `/examples/*`.

## Reviewed by eye

The Blocks index, the List-detail category page, `/guides/themes/` and `/view/dashboard-01/` in
light and dark at 1280 and 390 pixels. Each new block was also looked at at 1280 and 390 pixels
before its commit; the browser check `tests/browser/blocks/block-stories.spec.ts` opens every block
story at 390, 768 and 1280 pixels.

The "removed pages" list in the comparison output also carries component pages renamed earlier
(`/components/chat-*`, `/components/disclosure/` and others) and the old `/gallery/` routes: the
earlier record predates those changes.
