# Development

Contributor reference for the public website. Start with the [README](../README.md) for an overview or [Architecture](ARCHITECTURE.md) for implementation contracts. Run the commands below from the repository root.

## Local Preview

Because this is a static site, it can run from any local static server.

```bash
python -m http.server 5500 --bind 127.0.0.1
```

Then open:

```text
http://127.0.0.1:5500
```

QR Studio:

```text
http://127.0.0.1:5500/tools/blackhole-qr/
```

## Verification

The website remains static and has no build step. Node.js 22 or newer and the development dependencies are only needed to run checks:

```bash
npm ci
npm test
npm run test:browser
```

`npm test` checks authored JavaScript syntax, local references, markup IDs and JSON, portfolio and preview-asset contracts, assistant routing, release-document consistency, and landing boot isolation. `npm run test:browser` covers loader timing/recovery, standalone boot isolation, modal keyboard behavior, every card/modal preview and its external action (live site, public source, or no link), image-failure recovery, quote success/failure/timeout/retry paths, and landing/QR behavior at desktop and mobile widths, including PNG/SVG export. Preview composition checks also cover 320, 768, 1024, and 1920px widths and a short mobile landscape viewport, including full-width intrinsic image sizing, compact README hierarchy, responsive detail columns, single scrolling, reachable actions, an unobstructed close control, and scroll reset between projects. Header checks cover project entry/exit, tall archives, filters, viewport resizing, the existing mobile scroll rule, and returning from the footer.

CSS delivery checks assert ordered page/common entries, manifest ownership and cache revisions, absence of landing sections in QR, shared star/type/motion declarations and the existing mobile QR reveal offset. Changes to stylesheet distribution also require before/after rule conservation, computed-style/image comparisons and actual WebGPU rendering checks outside hardware-independent fixtures.

Effect lifecycle tests cover legacy gate compatibility, per-consumer margins, shared listener cleanup, live/legacy media-query notifications, missing viewport observation, callback isolation, idempotent mount/destroy/remount, generated-node ownership, comet timer drain/capacity and required dependency order. Browser checks verify actual animation clocks pausing/resuming, simulated document-hidden events, all four real star consumers, the WebGPU-ready CSS pause, QR static reduced motion and unchanged testimonial particle counts. These tests do not replace actual shader-output verification when changing the GPU renderer.

QR ownership-glow checks cover independent per-icon visibility, the existing viewport buffer, animation-clock continuity, hidden-page handling without viewport observation, unchanged timing/keyframes and motion policy, missing lifecycle dependency and unavailable QR engine. These preserve the authored visible effect rather than substitute another rendering technique.

Animation-clock fixtures bring the page to the foreground, wait for local fonts and render frames, and observe clock advancement instead of relying on a fixed sleep after the loader. Edge-position checks wait for actual geometry while retaining the 160px glow buffer. Grid filtering compares exact visible IDs with the public registry and still requires all 24 records, rather than freezing an obsolete Lab count. Modal return checks capture scroll at actual activation and allow the owned restoration frame to commit before comparing it; a longer loader is not used as a synchronization mechanism.

Conditional-hero checks cover missing API/stage/parent, supported import ordering, repeated entry evaluation, missing/evaluation-failed scene modules, missing entry recovery and QR's continued exclusion of the 3D graph. Controlled dependency stubs test ordering without requiring a physical GPU; they do not prove shader output. Validate actual WebGPU frames separately on a capable secure-origin browser when changing this loading path or the renderer.

Media tests check source checksums, reproducible outputs, exact hero/resized-brand pixels, unchanged aspect ratios, JPEG quality/byte gates, preload selection, high-density card sources, original modal images, failed-candidate recovery and missing-registry fallback. Sharp is pinned as a development-only dependency; it is not a browser dependency.

Install the repository's dependencies with `npm ci` before verification, even when an agent runtime already provides Node libraries. The generated-media manifest requires Sharp 0.35.5 and libvips 8.18.7; a newer shared encoder is not interchangeable. Check the actual module resolution from the repository root:

```bash
node -e 'const s = require("sharp"); console.log(require.resolve("sharp"), s.versions.sharp, s.versions.vips)'
npm run check:media
```

The resolved path should be inside this checkout's ignored `node_modules/`. If it points to a shared runtime through `NODE_PATH`, install the locked local dependencies instead of changing the manifest, relaxing the version check or rebuilding reviewed images with a different encoder. Keep the lockfile unchanged and exclude dependencies from deployment. See [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) for its frozen-lockfile installation contract.

Font tests verify exact source hashes, WOFF2 headers, license integrity, original descriptors/coverage and in-place local stylesheet ordering. Browser checks confirm real custom Outfit glyphs with external networking blocked, normal Latin-only loading, extended-subset loading on demand, intermediate weights and readable content/normal loader recovery when files fail. These do not certify hosting MIME/cache headers or physical-device font rasterization.

Browser checks use installed Google Chrome by default. To use Playwright Chromium instead, run `npx playwright install chromium`, then `PLAYWRIGHT_CHANNEL=chromium npm run test:browser` in Git Bash. Playwright is pinned as a development-only dependency in the lockfile.

Browser fixtures intercept repository resources at `http://blackhole.test`; no HTTP server is started. All external requests are blocked, and quote responses are simulated so no real leads are submitted. These checks do not certify the production admin API, CDN availability, or GPU rendering on physical devices. Optional `BLACKHOLE_QA_DIR` selects an output directory for desktop/mobile review screenshots; no generated screenshots are needed in production.

Quote regression checks also cover missing-module submission guards and recovery, whitespace/length validation, the exact brief limit, edits made in flight, and null JSON responses. WhatsApp checks verify all nine service messages, project identity across the archive, keyboard-visible morph labels, and intercepted desktop/mobile popup handoffs without contacting WhatsApp or sending messages.

Company-copy regression checks cover the approved EN/ES About heading, company narration and metadata, assistant questions, WhatsApp addressees, controlled inquiry receipts, retained project associations and the four selected client reviews. Direct Spanish questions require both signs; indirect clauses do not. Review the actual wording and screenshots as well as the assertions. `BH_BRAND_CAPTURES` can point to a private evidence directory for selector, About and QR captures plus spacing measurements. These files are not deployment assets.

The optional budget field records either an undecided budget or budget details supplied in the brief, rather than mixing project size, stage and duration. Its existing `optionalRange` form name and `budget_range` API key are unchanged. Receipt copy confirms that an inquiry was received; it does not promise an automatically generated quotation. Newsletter capture remains a reviewable `mailto:` subscription request, disclosed before submission, not a connected mailing-list service.

The approved responsive hero uses the existing title, description, CTA markup and shader. Landing-only media rules adjust type size, padding and the scene frame for mobile portrait and short landscape viewports. Regression checks cover 320x568, 390x844, 768x1024 and 844x390. Desktop preservation and real WebGPU output still require visual comparison; no shared button or typography token is changed.

Assistant-control browser checks cover 320x568, 390x844, 768x1024, 844x390, 1024x768 and 1440x900. They inspect actual word/control intersections in About and Contact, header and panel bounds, keyboard order, footer transitions, focused labels/fields, resize restoration, retained drafts and WhatsApp context, duplicate initialization and missing-module recovery. The mobile launcher uses the original header DOM order and controls; it does not use positive tabindex values, duplicate links or a different chatbot. At 360px and below only its secondary panel-header status is omitted. WhatsApp is reached through the panel on mobile and directly through its original floating link on desktop. No real lead or message is submitted by these checks.

About-specific unit checks cover one-time mounting, modern/legacy media events, viewport observation present/absent, initial and live preferences, hidden documents and a missing section. Browser checks cover the six contact-layout viewports, text-first mobile order, normal desktop columns, unclipped text, visible stationary planet/moon bounds, live preference changes in both directions, normal rotation and offscreen pause/resume. They read repository bytes without prototype injection or real submissions. The stationary variant belongs only to About; these checks do not certify the hero's reduced-motion behavior.

Contact-sequence checks use the same six viewports and explicitly measure accumulated spacing, not only overflow. They verify the 40px paragraph/form separation, zero redundant introduction padding/margin, one 20px field-grid gap, the message's preserved margin and the single form/process gap. Coverage also includes native project-CTA arrival, original-node identity, drafts and form attributes across resizes, keyboard/header clearance, reveal entry/exit, exact desktop restoration and the original usable fallback when the optional module is unavailable. No live submission is made. Review actual mobile/desktop captures before closing visual QA; passing layout assertions alone is insufficient.

Reviews checks cover nine viewport sizes from 320 to 1920px, including the 1024/1025px transition, plus normal-motion mobile/desktop cases. They exercise all five clients, original button identity, one group/status, target bounds and hit testing outside the visible dots, retained content, effective 20px row gaps, zero reserved waveform space and the centered compact feedback pill. Keyboard checks cover repeated Enter, Space, arrows, Tab/Shift+Tab, return from Contact with header clearance, circular navigation and repeated initialization. Touch, focused-picker identity across resizes and missing-initializer readability are checked separately. The tests serve repository code with a read-only pre-bootstrap node snapshot; they neither inject prototype design code nor submit live forms. Unit checks cover early exits before DOM mutation and landing-only ownership. All permanent checks are independent of temporary review folders.

Run both suites with `npm run test:all` before publishing a version. Keep `node_modules/`, test tooling, and local review artifacts out of the hosted static site's public document root.

Services/Projects checks cover seven viewports from 320 to 1440px, accumulated card/header/control spacing, tablet columns, all nine filters with all 24 cards initially visible, normal motion, and every modal's touch/Escape focus and reading-position return at normal text size. They also exercise keyboard/touch filtering, original-node identity and selection across resizes, duplicate layout initialization, and readable fallback without the optional layout module. Unit checks cover modern/legacy media events and missing-target/API early exits. Permanent checks have no dependency on private prototypes.

Text-reflow checks cover ten viewports from 320 to 1920px at 100/125/150/200% root font, including 340px and the 360px narrow-action boundary. They inspect title/action/icon bounds, button intersections, all 24 project records, unchanged destinations, font scaling without reduction, restoration of normal label markup, duplicate mounting, already enlarged startup and the ResizeObserver fallback. Focus checks include all nine Services actions at 320, 390 and 1440px. The modal sequence LIVE_URL / SOURCE_CODE / LIVE_URL requires exact reading-position return within one pixel at 200% on mobile, tablet and desktop. Separate cases force background drift and resize while open, checking the preserved opener anchor, focus and inert cleanup. This verifies targeted reflow, not native browser zoom, physical devices or complete WCAG conformance.

QR workflow checks cover 320x568, 390x844, 768x1024, 844x390 and 1440x900, normal/enlarged text, reading/keyboard order, one form owner and native disclosure activation. The actual QR library exercises all four payload types, URL/phone normalization, WiFi escaping, presets, size/margin, local logo removal and full-size PNG/SVG downloads with advanced settings closed. No backend is contacted. Initial/live reduced-motion hero entry tests check imports separately from actual secure-origin WebGPU visual verification. Loader tests use a virtual clock for the 300+250ms normal path, 2200ms safety limit, repeated initialization and initial/live reduced motion; wall-clock production speed is not inferred from those fixtures.

The approved narrow-action rule fixes the previous VIEW_DETAILS clipping at 320px without changing the button styling. Every tested scale, including 100%, now requires zero target clipping. A CSS-only fallback check verifies all 24 footers with the optional text adapter omitted: 40px button height, original font, 8px row gap, 15px footer top padding, no unused second row for single actions, Enter/Escape navigation, and opener identity/focus through mobile, tablet and desktop resizes. Permanent checks do not depend on the deleted prototype.

Motion-enabled browser checks additionally exercise repeated entry/exit at both edges, rapid direction changes, viewport resizing, focused tall forms, row staggering after filters and reflow, mouse/touch tilt, loader-gated hero entries, one-shot planet/QR behavior, reduced motion, and missing-API fallbacks. The reviews carousel receives one viewport reveal around the whole component; its own internal slide animations remain independent.

Responsive checks also cover narrow touch layout widths, complete side-by-side hero/Workflow actions, mobile-menu focus and inert-state cleanup, assistant portrait/landscape bounds and resize focus, QR overflow before/during reveals, and footer-column/legend clearance. Hero button spacing is narrowed only at 360px and below; Workflow action sizing is local to mobile widths. Footer columns use an intermediate two-column layout before the existing tablet stack, and the final legend stacks earlier to clear the floating controls.

Assistant-specific suites exercise natural-language routing, negation, ambiguous choices, all nine service headings and all public project names and IDs, bilingual follow-ups, context-preserving handoffs, reset, input/context bounds and HTML escaping. Browser checks additionally cover modeless keyboard entry, portrait/landscape wrapping, rapid submissions, preserved form drafts, response exceptions, missing modules and successful reinitialization. These checks do not certify a physical mobile keyboard or screen-reader announcement behavior.

## Versioning And Releases

Every commit must have a detailed English subject and body, a distinct website version, and a matching annotated deployment tag using `vMAJOR.MINOR.PATCH`.

For every new version, review the root README and affected documentation against the actual implementation. Update the current version, release changes, and any affected feature, architecture, interaction, or integration documentation. Keep implemented behavior and pending work clearly identified.

Review and publish releases manually. Stage only the intended files, use a detailed English commit message and tag annotation, and push the branch and its specific tag together.

Published version tags remain attached to their original commit; subsequent commits receive a new version and tag. Documentation-only releases follow the same version consistency contract.

## Publication Package

After manually committing and creating the matching annotated release tag, create a flat ZIP from that immutable tag, not an unreviewed working tree. From the repository root in Git Bash:

```bash
VERSION="$(node -p "require('./package.json').version")" &&
git -c core.autocrlf=false -c core.eol=lf archive --format=zip \
  --output="../blackhole-systems-web-v${VERSION}.zip" \
  "v${VERSION}" -- \
    .htaccess index.html assets tools es robots.txt sitemap.xml site.webmanifest
```

This uses [Git's archive command](https://git-scm.com/docs/git-archive) without a site build step or additional packaging dependency. Per-command line-ending settings keep exported text in LF independently of local Windows checkout preferences; they do not change repository configuration or working files. `index.html` and `.htaccess` are at the ZIP root, not inside a repository-named folder. The public asset tree retains its font/icon/vendor licenses and provenance. Root README, project documentation/screenshots, tests, scripts, package files, Git metadata, dependencies and ignored lab artifacts are outside the allowlist.

Do not package, replace or remove the host's existing `.well-known` directory. Upload the ZIP outside the public document root where possible, then extract its contents into the domain's independently verified root. Recheck existing files and back up any existing `.htaccess` before extraction; stop if the destination or contents differ from the reviewed plan. Do not extract into another site's `public_html`, add a nested repository folder, clone `.git` into the public root or change permissions recursively.

The included `.htaccess` follows the [Apache HTTPS redirect pattern](https://httpd.apache.org/docs/2.4/rewrite/remapping.html#https), with a fixed confirmed host and a `.well-known` exception. It does not obtain a certificate or configure other domains. If rewrite support is absent, the guarded block is skipped; verify the actual HTTP redirect after upload rather than assuming it is active. Do not blindly trust forwarded-protocol headers if a reverse proxy is introduced.

An archive prepared before its release commit/tag is a candidate only. Record its base commit and configuration checksum outside the public ZIP, then regenerate the final release archive from the matching tag. The deployment manifest, temporary extraction and review evidence are not website files.

## Deployment Checklist

The site can be hosted as static files. The HTML metadata targets `blackholesys.com`; that does not establish that the domain or a preview is currently deployed.

- Publish `.htaccess`, the root HTML, `assets/`, `tools/`, `es/`, `robots.txt`, `sitemap.xml` and `site.webmanifest`. Preserve their relative paths.
- Keep `.git/`, `node_modules/`, tests, scripts, development documentation and local review artifacts outside the hosted public document root. README screenshots are documentation assets, not runtime dependencies.
- Configure HTTPS and verify the required browser capabilities and static fallback on the real host.
- Confirm HTTP requests for the apex host redirect to HTTPS without a loop and preserve paths/query strings; confirm existing validation paths under `.well-known` remain untouched. These checks require the actual server, not the intercepted browser fixtures.
- Verify MIME types for JavaScript modules, SVG, WebP and WOFF2; check gzip/Brotli and cache/revalidation behavior for versioned assets.
- Verify the production lead API configuration and its matching intake contract before accepting live inquiries. Test fixtures do not certify that integration.
- Check navigation, project previews/modals, QR exports and form delivery on the real deployment, including a physical mobile device.
- Measure the real network waterfall and paint/interaction behavior before claiming production performance improvements.

See [Architecture](ARCHITECTURE.md#lead-capture) for the existing lead intake behavior and [the root README](../README.md#current-version) for the current release.
