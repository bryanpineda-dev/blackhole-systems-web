# Blackhole Systems

**Custom software, beyond the website.**

Blackhole Systems builds websites, commerce platforms, dashboards, automations and connected business systems. This repository contains its public website and project archive, alongside Blackhole QR Studio, a free browser-based utility.

![Blackhole Systems desktop landing page with its rendered WebGPU blackhole hero](docs/images/landing-desktop.webp)

## The Website

The site brings the studio's work, services and contact experience together in a responsive interface, with a cinematic 3D hero and a static fallback for unsupported browsers or reduced motion.

- **Project archive:** 24 projects with technical details, filters and reviewed previews. External actions distinguish project websites from public source code.
- **English and Spanish:** separate static URLs, matching EN/ES controls and localized project details, inquiry states, assistant UI and QR controls. Language changes do not submit or persist visitor content.
- **Services and workflow:** nine compact service cards with a short description, retained glass/tilt effects and contextual WhatsApp inquiry actions. Labels remain visible on phones; desktop keeps the existing expanding control. Individual service pages are not included in this release.
- **Compact portfolio flow:** the project introduction precedes the original filters up to 1024px, with a visible/total count and all 24 cards shown initially. Services and projects use two columns when the content width permits, retaining one column on phones.
- **Guided project assistant:** a local, rule-based advisor with English/Spanish follow-ups and conversation context. It does not use an external generative AI API.
- **Mobile contact access:** the assistant launcher sits beside navigation up to 1024px, with WhatsApp inside its panel. Desktop keeps both floating controls. Opening WhatsApp on mobile takes two taps.
- **Contact flow:** project inquiries through a quote form, plus contextual WhatsApp drafts for services and similar projects. Messages are reviewed and sent by the visitor.
- **Responsive interactions:** keyboard-aware navigation and modals, touch-enabled card tilt and viewport-aware motion.

### Deployment Log

The portfolio keeps its own curated public dataset. It is separate from the operational client records in the Blackhole Systems dashboard.

![Deployment Log showing public project previews, filters and technical project cards](docs/images/deployment-log.webp)

<details>
<summary>View the mobile landing</summary>

<p align="center">
  <img src="docs/images/landing-mobile.webp" width="300" alt="Blackhole Systems landing page on a narrow mobile viewport, with its responsive blackhole hero and project actions">
</p>

</details>

## Blackhole QR Studio

A standalone tool at `/tools/blackhole-qr/`, sharing the website's visual language, loader and cursor without loading the landing's 3D scene.

Its Spanish equivalent is `/es/herramientas/generador-qr/`; the Spanish landing is `/es/`. Both languages share the same fonts, media and QR engine. These paths describe the repository, not an automatic production deployment.

- Generate static QR codes for **URLs, text, WhatsApp and WiFi**.
- Customize colors, size, margin and an optional center logo.
- Preview locally and export **PNG or SVG**.
- Enter content first, review/download the result next, and expand **Appearance & logo** only when needed. The same controls retain their values across content types.
- No account, watermark or server-side payload storage.

Static codes do not have a built-in expiration. A linked destination still needs to remain available.

![Blackhole QR Studio workspace with its content controls, QR preview and export actions](docs/images/qr-studio.webp)

## Under The Hood

The website is a static front end with no application bundler or production Node.js runtime.

| Layer | Implementation |
| --- | --- |
| Structure | HTML5 and semantic page sections |
| Styling | Modular CSS, shared brand tokens and page-specific styles |
| Behavior | Vanilla JavaScript with focused feature modules |
| 3D hero | Local Three.js/WebGPU renderer with image fallback |
| Typography and icons | Local Outfit fonts and a focused SVG sprite |
| Development checks | Node.js, Playwright and Sharp; development-only dependencies |

Landing and tools have separate bootstraps over shared components. Fonts, icons and media are local; effect lifecycles avoid unnecessary offscreen work without flattening each section's animation behavior. Project cards use responsive previews while detail modals retain the original images and pair supported technology labels with local SVG icons.

## Run Locally

From the repository root, use an HTTP static server rather than opening the HTML through `file://`. For example, with Python available:

```bash
python -m http.server 5500 --bind 127.0.0.1
```

- Website: <http://127.0.0.1:5500/>
- Spanish website: <http://127.0.0.1:5500/es/>
- QR Studio: <http://127.0.0.1:5500/tools/blackhole-qr/>
- Spanish QR Studio: <http://127.0.0.1:5500/es/herramientas/generador-qr/>

Node.js is not needed just to serve the pages. Development checks require Node.js 22 or newer:

```bash
npm ci
npm run build:pages
npm run check:pages
npm run test:all
```

Browser tests use installed Google Chrome by default and intercepted local resources, without submitting real leads or messages. See [Development](docs/DEVELOPMENT.md) for browser setup, asset maintenance and deployment checks.

The two English HTML entries remain the authoring sources. After editing their text or project data, update `resources/locales/es.json` and `resources/locales/projects.es.json`, then regenerate the four public entries with `build:pages`. Generation uses the existing development-only Playwright/Chrome dependency; the host still needs only static files. Runtime strings use stable keys in `assets/js/locales/es.js` and shared modules, not per-language copies of application code.

See [Localization](docs/LOCALIZATION.md) for route ownership, metadata, draft handling and bilingual verification.

## Documentation

- [Architecture](docs/ARCHITECTURE.md): module ownership, boot order, CSS delivery, effects, media, tools and integrations.
- [Development](docs/DEVELOPMENT.md): local preview, verification, release workflow and static hosting checklist.
- [Screenshot notes](docs/images/README.md): capture scope and documentation-only image assets.
- [Icon maintenance](assets/icons/README.md) and [font provenance](assets/fonts/outfit/README.md): upstream sources, checksums and third-party licenses.

## Current Version

Website version: **1.1.2**

Deployment tag: `v1.1.2`

Status: approved compact service cards integrated locally, not committed or deployed. Last confirmed deployed website release: `v1.1.1`.

Release changes:

- Integrate only the approved compact service catalogue in English and Spanish: nine services, one concise description each, no repeated bullet lists or redundant capability chips.
- Retain the original glass surfaces, service icons, tilt, comet field and expanding action control. Show the existing inquiry label on phones and allow visible enlarged labels to grow without turning collapsed controls into empty tall boxes.
- Keep contextual WhatsApp drafts and the existing phone number. Do not link to unapproved or nonexistent service detail pages. Present the web-development card and its inquiry name consistently in both languages.
- Preserve the hero, other sections, all 24 projects, project actions, QR workflow and form submission behavior. Add only the exact EN/ES web-development aliases to the assistant's existing website category and remove the now-unused bullet icon. No other runtime, dashboard, API, SMTP or hosting changes are included.
- Regenerate the four EN/ES entries, refresh the landing stylesheet cache chain and update only landing sitemap dates for the actual content revision. Add compact-card bilingual, responsive and action checks.

### Previous Release: v1.1.1

- Integrate the approved company voice in English and Spanish: About, workflow, project introduction, contact, footer, metadata, WhatsApp drafts, assistant responses and inquiry feedback. Do not add a biography or an unconfirmed team.
- Use the approved About heading: "Websites and custom software, / from design to implementation." and "Sitios web y software a medida, / del diseño a la implementación." Preserve the existing type size and allow natural wrapping on narrower screens.
- Replace the language capsule with equal 44px minimum targets, a separator and blue active underline. Keep the desktop selector inline, the compact landing selector inside the menu and the narrow QR language row in normal flow.
- Keep all 24 project records and their agency associations; omit the personal role field from the visible modal without changing the registry or inventing team authorship.
- Omit the personally addressed MyChoice testimonial from the public selection. Preserve the other four quotes and existing review interaction; do not rewrite client statements.
- Use a controlled localized inquiry receipt in both languages instead of displaying the API's personal success message. Preserve endpoint, payload, validation and newer-edit protection.
- Preserve the hero, blackhole renderer, original button families, project destinations and contact spacing. Add company-copy, question-punctuation and selector checks; remove the private prototype after verification. No hosting or dashboard changes are included.

### Previous Release: v1.1.0

- Integrate the approved EN/ES landing and QR pages without changing the normal hero, original buttons or 3D scene code.
- Serve localized content and all 24 project cards in initial HTML; hydrate the same cards while retaining filters, modals, original IDs, links and technology keys.
- Add reciprocal language URLs, self-canonicals, localized social/page metadata, a Spanish app manifest and the four real sitemap routes. No browser/IP redirects, language cookies or Search Console changes.
- Localize inquiry validation and response states, newsletter drafts, project actions, review controls and assistant initialization. Preserve the lead API endpoints, request fields and channel; do not ship prototype mock responses.
- Integrate the approved selector and enlarged-text reflow. Retain 18/22px hero gaps on compact layouts, 15/62px on desktop and the 40px contact gap. Keep the QR logo readable when text grows.
- Add deterministic static generation and EN/ES browser/contract checks. Development and private review artifacts stay outside the public package.

### Previous Release: v1.0.23

- Restore project-modal reading position at enlarged text sizes as well as normal size, retaining focus and the opener's viewport position after a resize.
- Honor initial/live reduced motion in the WebGPU hero: keep the existing static image, omit the engine on an initially reduced-motion visit, and pause/resume the same scene without changing its normal shader, camera, materials or buttons.
- Bring QR content and preview ahead of optional appearance/logo settings, shorten its introduction and remove redundant spacing. Keep all four payload types, local generation and full-size PNG/SVG exports.
- Shorten the loader's normal minimum from 850 to 300ms and exit from 850 to 250ms. Retain load readiness and the 2200ms safety timeout; reduced motion exits without animation. These timings are not production performance measurements.
- Integrate the approved mobile hero spacing, fixed type sizes and blackhole framing, including short landscape screens. Preserve the desktop composition, scene parameters and original project/service actions.
- Integrate the approved responsive contact layout: header launcher, a solid scrolling header with the existing compact brand mark, in-panel WhatsApp, natural keyboard order and focused-field clearance. Keep the original desktop arrangement and existing conversation/handoff behavior.
- Restore the text-first About sequence on compact layouts. Keep normal desktop columns and planetary motion; show a visible stationary About scene for reduced motion, including live preference changes and viewport/background pauses.
- Integrate the approved compact Contact sequence: introduction, original form, then the original four-step process. Keep one 40px introduction-to-form gap and 20px field-grid gaps, restoring the existing desktop layout and preserving form controls, validation and intake behavior.
- Integrate the approved reviews controls with larger transparent touch targets, one reused button group, consistent carousel semantics and retained keyboard focus clear of the header. Up to 1024px, center the original three-dot feedback pill and omit the waveform; preserve desktop graphics, client quotes and control styling.
- Integrate the approved Services/Projects composition: compact service spacing, font-aware column minimums, title-first project navigation, readable filter labels and visible/total status. Retain all nine services, all 24 projects, original actions, desktop composition and hero; preserve filter selection and focus across resizing.
- Integrate the approved enlarged-text reflow in Services and project actions, including modal labels. Preserve the normal 100% design and original action destinations; let text wrap and controls grow up to 200% without shrinking fonts or changing the hero.
- Integrate the approved narrow project-action layout up to 360px. Let VIEW_DETAILS and its companion action wrap into another row when needed, preserving their original typography, icons, colors, borders, spacing and destinations. Keep tablet, desktop and the hero unchanged.
- Give About, workflow, services, projects and contact distinct roles in the page narrative. Introduce Bryan directly and describe delivery steps without implying that every project needs a backend or automation.
- Clarify optional budget context, inquiry receipt messages and the email-based newsletter request. Preserve the existing endpoints, payload keys and handoff behavior.
- Remove unsupported verification/impact wording from testimonial labels without changing client quotes or existing scores. Correct two portfolio descriptions and simplify QR instructions.
- Remove inactive footer placeholders and refresh the affected documentation screenshots. No hosting or admin deployment is included.

The configured production domain is `blackholesys.com`. Hosting compression, cache behavior and physical-device performance still require validation on the actual deployment; local tests do not certify those conditions.

---

Built by [Bryan Pineda](https://github.com/bryanpineda-dev) for **Blackhole Systems**.
