# English And Spanish

The approved landing and QR composition is shared by four static pages:

| Page | English | Spanish |
| --- | --- | --- |
| Landing | `/` | `/es/` |
| QR Studio | `/tools/blackhole-qr/` | `/es/herramientas/generador-qr/` |

Version 1.1.1 is deployed. The approved compact-card revision 1.1.2 is a local integration until a reviewed release is published. It preserves contextual service inquiries and does not introduce individual service routes, open the dashboard or change its data, SMTP, access rules or API configuration.

## Content Ownership

- Author the English page structure and copy in `index.html` and `tools/blackhole-qr/index.html`. Do not edit generated Spanish HTML directly.
- Maintain static Spanish translations in `resources/locales/es.json`. The approved hero retains its two-line wording and the original button family.
- Maintain the 24 translated project descriptions and details in `resources/locales/projects.es.json`; `projects-data.js` remains the authoritative machine/public-record registry.
- Maintain runtime Spanish messages by stable key in `assets/js/locales/es.js`. Shared modules retain authored English fallbacks. `i18n.js` formats named values, creates localized project views and guards explicit language navigation.
- `assets/js/locales/projects-es.js` is generated. It contains display text only; original IDs, filters, URLs, technology lookups and operational status codes remain unchanged.

Run `npm run build:pages` after relevant edits and `npm run check:pages` before a release. Generation uses DOMParser in the existing development-only Chrome dependency, renders cards with the real shared renderer, and writes deterministic files. No browser service or Node.js runtime is required on SERED.

English HTML is both authored structure and generated-card output. The generator removes/recreates only its language controls, metadata and card content before serialization; unchanged regeneration is checked explicitly. The result is committed before an immutable-tag publication archive is prepared.

Output comparison normalizes checkout CRLF to LF so Windows line-ending preferences do not produce false stale-file failures. Changed generated output uses LF and omits trailing spaces.

## Editorial Contract

Public company copy speaks about Blackhole Systems, not an individual developer. Do not introduce a biography, personal contact, founder Person, CV-style role or unconfirmed team. Retain accurate project associations and technical source URLs; a visitor's first-person inquiry and a client's authentic quotation are not company narration.

The approved About heading is `Websites and custom software,<br>from design to implementation.` / `Sitios web y software a medida,<br>del diseño a la implementación.` Keep the existing typography. It occupies two lines at 1440px and wraps naturally in narrower columns; do not shrink the type or widen another section to force two physical lines everywhere.

Direct Spanish questions require opening and closing punctuation, including runtime assistant prompts. An indirect clause such as `Describí qué querés construir` is not a direct question. Review the complete reading in both languages, not only keyword matches or overflow results.

The personally addressed MyChoice testimonial is omitted from the public selection rather than rewritten. The other four quotes remain unchanged; review controls derive their count from the actual cards. The public project registry retains its facts, while visible modal metadata contains industry, type and association without the personal role field.

## URLs And Delivery

Each page has its own canonical and reciprocal `en`, `es` and `x-default` references. The general fallback remains the existing English URL. There is no automatic redirect based on IP, cookie, browser settings or a stored preference.

Spanish pages use root-relative shared resources so nested paths do not break images, fonts or imports. Same-page anchors stay on the selected language; no global HTML base element is introduced. The Spanish manifest starts at `/es/` and references the original icons.

The sitemap contains only the four implemented pages. Its modification dates describe the significant content update; no empty blog, speculative service pages, fake local offices or new claims were added. Search Console remains a later task.

## Runtime And Privacy

Language selection navigates to the real equivalent page and retains the anchor. If an inquiry, newsletter, assistant input or QR field has unsaved content, a confirmation is required. Canceling keeps content, focus and the mobile menu; accepting discards page-local inputs. No visitor content is translated, auto-submitted or stored to support language switching.

Inquiry endpoints, fields, select values, channel and timeout remain the same. Both languages use a controlled localized success receipt, so a personal message returned by the API cannot replace the company voice. English retains existing server error messages; Spanish uses localized, safe UI states for validation rejection, rate limiting and transport errors instead of displaying untranslated server text. Newer edits made during a request remain protected.

The newsletter still opens a reviewable email draft. The assistant remains a local rule-based guide, now initialized from the page language while retaining explicit conversational language changes. Its project facts come from the public catalog, not operational dashboard records.

QR payloads, WiFi credentials, visitor messages and logo files are not translated or persisted. The same engine produces PNG/SVG downloads in both languages.

## Layout And Verification

`locale.css` contains the approved selector and enlarged-text layout. The selector uses 44px minimum links, a separator, a blue active underline and keyboard focus; no filled capsule. At intermediate desktop widths its navigation padding/gaps leave room for the selector inline. On compact landings it remains inside the menu; the narrow QR language row stays in normal header flow. Original button styles, hero content and scene parameters remain unchanged. The shared text-size probe supports QR as well as project action labels.

At normal size, preserve hero title/copy/action gaps and the 40px contact separation. The About heading-to-paragraph gap remains 15px. At enlarged text the QR header flows into rows so the logo does not shrink. Enlarged hero buttons, navigation and long words reflow without reducing fonts.

The full-button audit also requires enlarged-only wrapping for the inquiry submit button and sufficient line height/padding for multiline QR preset labels. These rules leave the 100% controls unchanged.

`tests/i18n-browser.test.cjs` covers five viewports from 320 to 1440px in EN/ES at 100% and 200%, native keyboard navigation/cancellation, all 48 project dialogs, simulated inquiry responses, static Spanish HTML and QR parity/downloads. Its enlargement helper also doubles pixel-defined text; it is not just a DPR change or a claim of physical-device/WCAG certification.

`tests/brand-copy.test.cjs` and `tests/brand-copy-browser.test.cjs` guard the approved heading, company narration, runtime messages, direct-question punctuation, faithful project metadata, selector geometry and keyboard focus. Technical checks do not replace reading the copy and viewing real screenshots.

Newsletter checks intercept the mail draft assignment inside the test fixture, validate its localized subject/body and measure the temporary submit state at 200%. They never open an email client or replace the public newsletter transport.

The wider regression retains the original grid/effect code. In current Chrome, the DPR-3 native/sparse comparison produces a one-level RGB rounding difference with mean 0.000216, identically on the v1.0.23 baseline and this integration. Its test allows a maximum of 1/255 and mean below 0.001 only for DPR 3; DPR 1/2 remain bit-exact and the existing fractional-DPR bounds stay unchanged. The baseline was read from Git into memory, without replacing source files or changing grid styles.

Set `BH_LOCALE_CAPTURES` to an explicit private directory to capture comparison evidence. Real inquiry requests are intercepted in tests, and all other external/write requests are blocked. No mock transport, prototype paths or noindex guards belong in the public pages.

Before publication, recheck both language URLs and QR downloads on the actual host and a physical phone. This integration itself performs no commit, tag, push or deployment.
