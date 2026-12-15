# Blackhole Systems

**Custom software, beyond the website.**

The public website and portfolio of Blackhole Systems: a developer-led studio building websites, commerce platforms, dashboards, automations and connected business systems. This repository also includes Blackhole QR Studio, a free browser-based utility.

![Blackhole Systems desktop landing page with its rendered WebGPU blackhole hero](docs/images/landing-desktop.webp)

## The Website

The site brings the studio's work, services and contact experience together in a responsive interface, with a cinematic 3D hero and a static fallback for unsupported browsers or reduced motion.

- **Project archive:** 24 projects with technical details, filters and reviewed previews. External actions distinguish project websites from public source code.
- **Services and workflow:** custom interfaces, business software, integrations and automation, presented through the studio's visual identity.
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
- QR Studio: <http://127.0.0.1:5500/tools/blackhole-qr/>

Node.js is not needed just to serve the pages. Development checks require Node.js 22 or newer:

```bash
npm ci
npm run test:all
```

Browser tests use installed Google Chrome by default and intercepted local resources, without submitting real leads or messages. See [Development](docs/DEVELOPMENT.md) for browser setup, asset maintenance and deployment checks.

## Documentation

- [Architecture](docs/ARCHITECTURE.md): module ownership, boot order, CSS delivery, effects, media, tools and integrations.
- [Development](docs/DEVELOPMENT.md): local preview, verification, release workflow and static hosting checklist.
- [Screenshot notes](docs/images/README.md): capture scope and documentation-only image assets.
- [Icon maintenance](assets/icons/README.md) and [font provenance](assets/fonts/outfit/README.md): upstream sources, checksums and third-party licenses.

## Current Version

Website version: **1.0.23**

Deployment tag: `v1.0.23`

Release changes:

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
