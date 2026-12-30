# Optional Google Analytics 4

NetLearn works without analytics. Leave `NEXT_PUBLIC_GA_MEASUREMENT_ID` blank to disable it. A valid public stream ID works only on `https://netlearn-ad.vercel.app`. Local builds and preview domains do not load the tag. If the canonical domain changes, update the allowlist in `src/lib/analytics.ts`, the browser tests and the web stream.

## Connect the production site

1. Open [Google Analytics](https://analytics.google.com/). Create a NetLearn property under the intended account. Confirm the reporting time zone and currency. The owner should review sharing settings and accept any applicable terms.
2. In **Admin → Data streams**, choose **Add stream → Web**. Use HTTPS, host `netlearn-ad.vercel.app`, and stream name **NetLearn Web**. Disable **Enhanced measurement**. NetLearn sends its own route changes. Automatic history tracking can double-count them and automatic form tracking is unnecessary. [Google setup](https://support.google.com/analytics/answer/14183469) · [Page views](https://developers.google.com/analytics/devguides/collection/ga4/views)
3. Copy the public **Measurement ID** starting with `G-`. In Vercel, select the production project, open **Settings → Environment Variables** and set `NEXT_PUBLIC_GA_MEASUREMENT_ID` for **Production** only. Do not paste a Google tag snippet, API secret, account number or private credentials. A new build is required for any change.
4. Under **Admin → Custom definitions**, create event-scoped dimensions for `lesson_slug`, `lab_id` and `lab_result` to break down the learning events in reports. [Custom dimensions](https://support.google.com/analytics/answer/14239696)
5. After the approved deployment, try a fresh browser session with analytics declined. Check that no Google tag loads. Open the footer preferences and opt in. Check **Reports → Realtime** for one page view per navigation. Verify an exercise, then turn analytics off in the footer and confirm subsequent actions stop reporting. Ad blockers and browser settings can prevent collection. [Realtime](https://support.google.com/analytics/answer/9271392)

## Interpret the reports

| Question                             | Where to look                                                                                                                                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Which sites refer visitors?          | Traffic acquisition, grouped by session source / medium. Only the referring origin is passed through. Query strings including campaign parameters are omitted.                                                           |
| How often do learners return?        | Retention and User explorer. A cookie identifies a browser profile, so changing browsers, clearing cookies or declining consent changes the counts.                                                                      |
| Where is traffic coming from?        | Demographic details, grouped by country or city. Locations are approximate.                                                                                                                                              |
| Which pages are visited?             | Pages and screens. Only known public routes are included.                                                                                                                                                                |
| Which lessons are completed?         | `lesson_complete` with `lesson_slug` on a correct answer when the lesson was previously incomplete.                                                                                                                      |
| Which labs need another explanation? | `lab_check` with `lab_id` and `lab_result` of `passed` or `failed`. Each verification counts, including checking the initial broken network or repeating a successful check. These are attempts, not unique completions. |

## Data boundaries

The tag loads only after a visitor chooses **Allow analytics**. The preference is stored in this browser under `netlearn-analytics-v1` and can be changed in the footer. Blocked preference storage keeps tracking off. Withdrawing consent stops reporting and expires the host-only GA cookies. It does not erase previously collected events.

The app disables advertising features and Google signals. It omits account screens, unrecognized routes, URL parameters, fragments, terminal commands, form input, answers and account identifiers from its events. Google processes browser and connection metadata for its reports. Review [Google's partner-site disclosure](https://policies.google.com/technologies/partner-sites) and your site's privacy notice before release. [Consent controls](https://developers.google.com/tag-platform/security/concepts/consent-mode) · [Tag privacy settings](https://developers.google.com/tag-platform/security/guides/privacy)
