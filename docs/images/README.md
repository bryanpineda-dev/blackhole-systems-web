# Documentation Screenshots

These are real captures of the public website, not mockups or generated interfaces.
The desktop hero retains the 1.0.18 documentation capture. The mobile hero,
project archive and QR workspace were refreshed for the 1.0.23 update.

| Image | Content |
| --- | --- |
| `landing-desktop.webp` | Desktop landing with the actual Three.js/WebGPU hero rendered |
| `landing-mobile.webp` | Mobile landing at 390px, with the real renderer, approved header contact launcher and text-first About entry |
| `deployment-log.webp` | Portfolio filters and the complete first row of public project cards |
| `qr-studio.webp` | Current content/preview workspace, using its default sample URL, real QR output and collapsed appearance settings |

The desktop hero was captured on 2026-10-28; the other three images were refreshed
on 2026-12-14, with the QR workspace refreshed again on 2026-12-15 after its workflow adjustment. Captures use installed Chrome and Playwright, loading repository bytes locally
through intercepted requests. No public server, external service,
client dashboard, form submission or WhatsApp message was used. Local fonts,
icons and preview images were loaded before capture. WebGPU readiness and canvas
presence were checked for both landing captures.

The WebP files preserve the original screenshot pixels losslessly. They are used
by GitHub documentation only; the website does not load them. Keep temporary PNGs,
browser logs and other QA artifacts out of this folder and the deployed site.

When the public UI changes, refresh the affected capture after its images, fonts
and entry animations have finished loading. Preserve the real composition and
check the desktop/mobile result before publishing a replacement.
