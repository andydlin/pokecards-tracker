# Pokewatch V3

This is a static companion at /pokecards-tracker/v3/. Muse's original tracker, assets and update process remain unchanged.

- The dashboard fetches the published ../index.html on page load (no new scheduler, credentials, marketplace calls or writeback).
- The reader extracts strict JSON rather than executing the source script. It checks tracked series, exact source row labels, explicit monthly year labels, price types, ordering, and preservation of baseline ask observations.
- The bundled immutable December 28, 2026 baseline preserves 13 series, 262 dated asks, 72 reported monthly medians, 84 null monthly slots, 6 anniversary comparison pairs and 4 seller groupings. The comparison and grouping archives are intentionally pinned to that snapshot.
- In 2027, the reader can retain a continuous 2026–2027 ask chronology when Muse preserves the baseline prefix. If the monthly labels explicitly roll to 2027, the 2026 baseline monthly values remain available in their own year view. The reader deliberately falls back if the year or format becomes ambiguous, the catalog changes, or data is removed. Review the adapter before 2028 or if Muse changes its format.
- Reported asks and medians are not independently verified live listings, seller scores or transaction-level sold comps. Missing values are not estimated.
- Personal maximums and watch priorities are optional localStorage settings on the visiting browser. They are not stored in GitHub, uploaded, or shared between devices.
- To ensure the companion remains present, Muse should continue updating its existing files rather than replacing the whole repository. No changes to Muse's instructions or schedule were made.
