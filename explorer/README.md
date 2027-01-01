# Pokewatch · Card Explorer

Static, independent card-reference explorer for Umbreon, Morpeko and Totodile. Serve `explorer/` as the web root; paths are relative so the same build can be placed under `explorer/` in GitHub Pages without affecting Pokewatch V3 or any Muse tracker jobs.

## Catalog organization

- `explorer/pokemon/manifest.json`: species tab registry; append a Pokémon by adding its dex number, display name, catalog file and optional family / hero keys.
- `explorer/catalog.json`: original Umbreon catalog (including the existing sources and estimates).
- `explorer/pokemon/<species>.json`: independent language-specific printing catalogs; match the existing record schema and use exact per-printing source URLs.
- `explorer/pokemon/companions/<language>.json`: matching expansion index, keyed by the exact language + set slug. Companion species are separate from the main species tabs. Promo groups are explicitly defined in `explorer/app.js`, including the 2013 Sylveon Collection and YU NAGABA campaign. Do not infer shared distribution solely from a promo-series name.
- `explorer/cards/`: selected cached reference scans; other images are sourced directly from the card reference CDN. Original source links are included in the catalog.

## Research and prices

Catalog print keys, images and artwork relationships are sourced from PennySleeve and cross-referenced for English prices with TCGdex where exact name, number and expansion align. Umbreon uses the existing TCG Collector and PriceCharting research.

Prices are point-in-time ungraded USD source estimates, not live offers. No price is substituted from another printing or language. Most non-English and companion cards do not have reliable price estimates. The marketplace buttons lead to exact-printing searches (or verified TCGplayer product pages where available). No private inventory, buy thresholds, purchases, credentials, or Muse data are contained in this catalog.

To add another species, obtain its complete publicly documented physical TCG print list, verify names, sets, numbers, language and dates, export a per-species JSON file, extend the manifest, and optionally expand the companion index using exact-set identity. Use conservative regional-exclusive labels, not language differences alone. Keep catalog and Muse price-tracking data independent.

Unofficial collector reference. Pokémon card artwork belongs to its respective rights holders.
