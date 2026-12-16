# English And Spanish

The approved landing and QR composition is shared by four static pages:

| Page | English | Spanish |
| --- | --- | --- |
| Landing | `/` | `/es/` |
| QR Studio | `/tools/blackhole-qr/` | `/es/herramientas/generador-qr/` |

This is a local code integration until Bryan publishes a reviewed release. It does not open the dashboard or change its data, SMTP, access rules or API configuration.

## Content Ownership

- Author the English page structure and copy in `index.html` and `tools/blackhole-qr/index.html`. Do not edit generated Spanish HTML directly.
- Maintain static Spanish translations in `resources/locales/es.json`. The approved hero retains its two-line wording and the original button family.
- Maintain the 24 translated project descriptions and details in `resources/locales/projects.es.json`; `projects-data.js` remains the authoritative machine/public-record registry.
- Maintain runtime Spanish messages by stable key in `assets/js/locales/es.js`. Shared modules retain authored English fallbacks. `i18n.js` formats named values, creates localized project views and guards explicit language navigation.
- `assets/js/locales/projects-es.js` is generated. It contains display text only; original IDs, filters, URLs, technology lookups and operational status codes remain unchanged.

Run `npm run build:pages` after relevant edits and `npm run check:pages` before a release. Generation uses DOMParser in the existing development-only Chrome dependency, renders cards with the real shared renderer, and writes deterministic files. No browser service or Node.js runtime is required on SERED.

English HTML is both authored structure and generated-card output. The generator removes/recreates only its language controls, metadata and card content before serialization; unchanged regeneration is checked explicitly. The result is committed before an immutable-tag publication archive is prepared.

Output comparison normalizes checkout CRLF to LF so Windows line-ending preferences do not produce false stale-file failures. Changed generated output uses LF and omits trailing spaces.

## URLs And Delivery

Each page has its own canonical and reciprocal `en`, `es` and `x-default` references. The general fallback remains the existing English URL. There is no automatic redirect based on IP, cookie, browser settings or a stored preference.

Spanish pages use root-relative shared resources so nested paths do not break images, fonts or imports. Same-page anchors stay on the selected language; no global HTML base element is introduced. The Spanish manifest starts at `/es/` and references the original icons.

The sitemap contains only the four implemented pages. Its modification dates describe the significant content update; no empty blog, speculative service pages, fake local offices or new claims were added. Search Console remains a later task.

## Runtime And Privacy

Language selection navigates to the real equivalent page and retains the anchor. If an inquiry, newsletter, assistant input or QR field has unsaved content, a confirmation is required. Canceling keeps content, focus and the mobile menu; accepting discards page-local inputs. No visitor content is translated, auto-submitted or stored to support language switching.

Inquiry endpoints, fields, select values, channel and timeout remain the same. English retains existing server messages. Spanish uses localized, safe UI states for success, validation rejection, rate limiting and transport errors instead of displaying untranslated server text. Newer edits made during a request remain protected.

The newsletter still opens a reviewable email draft. The assistant remains a local rule-based guide, now initialized from the page language while retaining explicit conversational language changes. Its project facts come from the public catalog, not operational dashboard records.

QR payloads, WiFi credentials, visitor messages and logo files are not translated or persisted. The same engine produces PNG/SVG downloads in both languages.

## Layout And Verification

`locale.css` contains the approved selector and enlarged-text-only layout. It does not replace existing brand tokens, buttons, scene parameters or normal desktop layout. The shared text-size probe now supports QR as well as project action labels.

At normal size, preserve hero title/copy/action gaps and the 40px contact separation. On compact QR screens the new language row reserves 56px; at enlarged text the header flows into rows so the logo does not shrink. Enlarged hero buttons, navigation and long words reflow without reducing fonts.

The full-button audit also requires enlarged-only wrapping for the inquiry submit button and sufficient line height/padding for multiline QR preset labels. These rules leave the 100% controls unchanged.

`tests/i18n-browser.test.cjs` covers five viewports from 320 to 1440px in EN/ES at 100% and 200%, native keyboard navigation/cancellation, all 48 project dialogs, simulated inquiry responses, static Spanish HTML and QR parity/downloads. Its enlargement helper also doubles pixel-defined text; it is not just a DPR change or a claim of physical-device/WCAG certification.

Newsletter checks intercept the mail draft assignment inside the test fixture, validate its localized subject/body and measure the temporary submit state at 200%. They never open an email client or replace the public newsletter transport.

The wider regression retains the original grid/effect code. In current Chrome, the DPR-3 native/sparse comparison produces a one-level RGB rounding difference with mean 0.000216, identically on the v1.0.23 baseline and this integration. Its test allows a maximum of 1/255 and mean below 0.001 only for DPR 3; DPR 1/2 remain bit-exact and the existing fractional-DPR bounds stay unchanged. The baseline was read from Git into memory, without replacing source files or changing grid styles.

Set `BH_LOCALE_CAPTURES` to an explicit private directory to capture comparison evidence. Real inquiry requests are intercepted in tests, and all other external/write requests are blocked. No mock transport, prototype paths or noindex guards belong in the public pages.

Before publication, recheck both language URLs and QR downloads on the actual host and a physical phone. This integration itself performs no commit, tag, push or deployment.
