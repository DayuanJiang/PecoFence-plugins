# Zen Next Holiday

A next-holiday countdown widget for PecoFence, styled after iTab's holiday card.

## Zero-setup behaviour
- Follows PecoFence's interface language (`pf.lang`) automatically:
  `zh-CN` -> Mainland China (official State Council holiday ranges),
  `zh-TW` -> Taiwan, China,
  `ja` -> Japan, `ko` -> South Korea.
- For other interface languages (e.g. `en`), the system time zone is used to pick
  the most likely country, falling back to `US`. No IP lookup, no permission needed.
- Changing PecoFence's language or this plugin's settings updates the widget live.
- Anyone can override the country in plugin settings, including 200+ countries
  via a two-letter ISO country code.

## Data sources (all free, no API key)
- Mainland China: `unpkg.com` mirror of `holiday-calendar` (State Council notices,
  including multi-day breaks and make-up workdays).
- Taiwan, China: `cdn.jsdelivr.net` mirror of `taiwan-holidays` (official office calendar).
- Other countries: `date.nager.at` v3 public holiday API (200+ countries/regions).
- A small offline fallback (a few upcoming holidays for CN, TW, HK and US) is bundled
  inside `main.js`; the rest comes from the sources above and is cached in `pf.data`.
- Requests send only the selected country code and the year in the address (unpkg.com
  for CN, cdn.jsdelivr.net for TW, date.nager.at for others), at most once a day per
  year thanks to the `pf.data` cache.

## Optional folk observances
The "Show popular cultural observances" setting is off by default. When enabled,
region-specific non-statutory days (e.g. Christmas, Valentine's Day, Halloween in
Mainland China; Christmas, Valentine's, White Day in Japan; Valentine's, April Fools',
Halloween, Mother's/Father's Day elsewhere) are added automatically, deduplicated
against statutory holidays. All are computed by simple calendar rules and need no
yearly data updates.

## Note
Holiday schedules depend on government notices and may change at short notice.
Always check official announcements for final arrangements.
