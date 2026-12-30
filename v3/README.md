# Pokewatch V3

This is a static companion at /pokecards-tracker/v3/. Muse's original tracker, assets and update process remain unchanged.

## Shared catalog (Dec 28, 2026)

- Both dashboards now share a versioned, machine-readable catalog:
  `../data/catalog.json` (schemaVersion 1, catalogVersion bumped on every
  catalog change) and `../data/market.json` (dated asks, explicit year-month
  medians, anniversary pairs, seller groupings). Muse's builder generates
  both from the same CSVs as the original tracker, so they cannot drift.
- The dashboard reads the shared catalog first and builds its card list,
  artwork, groups and validation from it. Adding or removing a card is a
  catalog data update — it no longer triggers baseline fallback. Removed
  cards stay in the catalog with `status: "archived"`; their history is
  preserved, never deleted.
- Fallback chain: shared catalog → legacy extraction from the published
  `../index.html` (strict JSON, never executing the source script) → the
  bundled immutable December 28, 2026 baseline (13 series, 262 dated asks,
  72 reported monthly medians, 84 null monthly slots, 6 anniversary
  comparison pairs, 4 seller groupings).
- Validation still protects history: baseline ask observations must remain
  an exact prefix, baseline monthly medians must be preserved, monthly
  periods are explicit `YYYY-MM` and contiguous, prices are integer cents,
  and a baseline series may only leave the active set by being archived in
  the catalog. Corrupt or mismatched data falls back safely instead of
  rendering.
- Reported asks and medians are not independently verified live listings,
  seller scores or transaction-level sold comps. Missing values are not
  estimated.
- Watch priorities are optional localStorage settings
  (`pokewatch-v3-local-preferences`, keyed by catalog slug) on the visiting
  browser. They are not stored in GitHub, uploaded, or shared between
  devices. Slugs must never be renamed.
- Target-setting UI removed Dec 28, 2026 at the user's request: there is no
  "set your target" control on the website. Targets are communicated manually
  to Muse in chat and live in the builder/catalog data (`tracker.targetText`
  / call), which the dashboard displays read-only.
- Navigation simplified Dec 28, 2026 at the user's request: Watchlist +
  Research only. The Home/Overview and Collections pages were removed (they
  duplicated the watchlist); Watchlist is the landing page and old
  `#home` / `#collections` links redirect to `#watchlist`. Catalog `group`
  data is unchanged and still shown in search/detail — no schema or
  catalogVersion change for this UI-only update.
- Collections dropdown added to the Watchlist toolbar Dec 28, 2026 at the
  user's request ("add some of the collections back to the watch list page
  ... a drop down that I can select from. like the Evolution collection"):
  options are derived from the catalog `group` values of active cards
  (All collections / Eeveelutions / Special releases / Favorite artwork,
  with counts) and combine with the filter chips and sort. Collections are
  defined by data, not UI: putting a card in a collection = setting its
  `group` in the builder `CATALOG`. No schema or catalogVersion change.
- The user uses V3 only (Dec 28, 2026): the Muse page mirror artifact was
  deleted at his request and must not be recreated. The original tracker
  remains published as the data backbone / V3 legacy fallback.
- To ensure the companion remains present, Muse should continue updating its
  existing files rather than replacing the whole repository, and publish
  `index.html`, `data/*.json` and any `v3/` changes together in one commit.
- Call filter chips added Dec 29, 2026 at the user's request ("Replace
  these filters so I can filter by 'buy now' 'wait' etc"): the Watchlist
  chips are now All cards / BUY NOW / BUYABLE / FAIR / WAIT with counts,
  derived from the catalog `tracker.call` values present in the data (new
  call labels appear automatically), replacing the Priority / Long-term /
  Not prioritized / Opportunities chips. They combine with the collections
  dropdown and sort; tracking priority remains a per-card preference and
  the "Priority first" sort option. Legacy fallback views carry the
  Dec 28, 2026 baseline calls so the chips also work if the shared catalog
  is unavailable. Legacy index.html extraction now tolerates series added
  after the baseline (superset) instead of falling back.
- Catalog v3 (Dec 29, 2026): five cards added at the user's request —
  Suicune V (CS5bC 156/128 SAR), Raikou V (CS6aC 156/131 SAR) and Entei V
  (CS6aC 154/131 SAR) in Simplified Chinese as the new "Legendary beasts"
  collection, plus Charizard VSTAR SAR and Mewtwo VSTAR SAR as separate
  series in their cheapest language printing. 18 active series.

- Catalog v5 (Dec 30, 2026): 9 English Sylveon Collection promos, series 19–27, added pending first research. Empty ask histories are valid only for new non-baseline series; null medians are gaps, not zero prices. Existing market history and date unchanged. Muse builder synchronization: see [handoff](../data/sylveon-collection-handoff.md).
