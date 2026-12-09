# Napa HydraFacial approved facts

Reconciled December 9, 2026. The November 30 migration (PR #79, merged December 4) omitted Napa pricing because these location-specific approval records were outside this repository. The general service guide was not the only source: Zach approved the Napa prices and provider on November 3, and the Napa WordPress page published them that day.

| Tier | Approved standard Napa price | Listed service duration | Supported inclusions |
| --- | --- | --- | --- |
| Signature | $240 | 45 minutes | Cleanse, exfoliate, extract and hydrate |
| Deluxe | $300 | 45 minutes | Signature steps, personalized boosters and LED light therapy |
| Platinum | $390 | 75 minutes | Deluxe features and lymphatic drainage |

Napa provider: Natalie, the esthetician shown in the Napa team section. Owner approval is dated November 3; the public team page still showed Natalie in Napa when checked December 9. This is not a claim about available appointment slots. The restored provider link is `/team#team-location-napa`.

## Evidence and dates

The original records are in the SEO workspace `/Users/zachwagner/Documents/Codex/2026-10-16/ok-x20/outputs/rella-seo-90-day/`:

- `hydrafacial-approved-release-2026-11-03.md` and `program.json` → `lastExecution.hydrafacialOwnerFacts`: owner-approved Napa prices/provider, published and public-verified November 3.
- `hydrafacial-boulevard-prices-2026-11-03.json`: authenticated Boulevard Admin read of Napa location overrides and provider prices. Standard prices are 24000/30000/39000 cents; service durations are 45/45/75 minutes. Staff scheduling buffers are separate from service duration.
- `hydrafacial-tier-2026-11-13/boulevard-tier-evidence.json`: dated Napa catalog descriptions establish the tier inclusions. Listed service time is not guaranteed total visit length. This historical public-menu read may have created an empty metadata cart on a cache miss; it did not create an appointment or payment. Do not repeat that endpoint for SEO evidence; use a read-only Admin query when a fresh catalog check is needed.
- `hydrafacial-tier-live-2026-11-13.md` and its `live-release/public-final.json`: the supported tier-comparison FAQ and matching schema were published and checked on desktop/mobile. The comparison restored December 9 is verbatim from that approved public answer.
- `provider-links-2026-11-09/live-release/hydrafacial-after.json`: the earlier local page linked Natalie to the Napa team section.
- `napa-hydrafacial-parity-2026-12-09/`: current public, provider, source and release evidence. The general guide still displayed the same three prices on December 9. This is corroboration, not a new live Boulevard catalog query.

## Publication boundary

Preserve the current page's sections, styling, imagery, metadata, canonical, navigation and booking intents. Restore facts through existing tier cards, three existing FAQ slots and the inline provider reference. FAQ structured data is generated from the same answers. Keep the full HydraFacial guide link already present. Do not restore retired promotions or promise zero downtime, same-week availability, booster brands, eye/lip perks, results or a guaranteed whole-visit duration. Existing medical guidance and booking/deposit behavior remain outside this correction.

Future price/provider changes should update this evidence note with the new location-specific source instead of treating approved facts as unverified or silently replacing them with generic copy.
