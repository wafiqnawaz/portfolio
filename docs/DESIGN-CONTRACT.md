# WAFIQ / LOOK CLOSER — The Human Signal

**Baseline** — V2.1 working tree on top of Optical Dossier `4dc5366`. The liquid opening is newer than that checkpoint. Read the files on disk before using Git history as a reference. Paths below are relative to the repository root unless a directory is specified.

**How to use this contract** — Values and behavior describe the current source. “Keep” and “Review” identify constraints for future work. Measurements in G come from the local V2.1 review. They are comparison points, not guarantees. Update the relevant section when Wafiq approves a change.

## A. Creative direction

The Arctic technical briefing supplied the dark and light fields, geographic precision and restrained technical lettering. Optical Dossier stripped back the frame, opened the portrait into white space and gave each chapter its own silhouette. Look Closer replaced the separate five-second calibration scan with a material change the visitor can follow.

**Glass → Earth → India → iris → person → work prints → film gate → eclipse.** Each scene borrows something visible from its predecessor. The droplet rounds out while land develops on its skin. A place on that land becomes the aperture. A stack of work compresses into the strip visitors can pull. The final eclipse recalls the opening sphere. Replay closes the loop.

Keep a single dominant shape at each stop. Give its edge, scale and placement a purpose before animating it. The poster overlaps the Earth, the portrait has room to breathe and the gallery bends while its caption stays readable. This contrast between movement and stillness gives visitors time to understand both the object and the person.

Retire the old failure modes. The scan and parameter table delayed the introduction. A rectangular wipe broke the geographic connection and leaked light into space. A mannequin with a forehead target displaced the person. Ruled facts, nested project windows, duplicate spines, clip-art tiles and dense HUD labels made every chapter feel alike. Avoid generic hacker graphics, continuous glitches, ornamental telemetry, glass panels and decorative blur.

## B. Visual design system

### Colour and material

Use `src/styles/tokens.css` for CSS and `PALETTE` in `src/config/briefing.ts` for graphics. “Polar Night” and “Deep Space” refer to the same black.

| Role | Current values and use |
| --- | --- |
| Field and ink | `--polar-night` and `--calibration-void` are `#020304`. `--snow-white` is `#EEF4F8`. Canvas and light surfaces invert the ink. `--surface-panel` mixes 93% dark with white. |
| Tonal hierarchy | Secondary, muted and faint ink mix 76%, 52% and 32% white into black. On light, secondary and muted use 76% and 52% black. Keep essential copy at strong contrast. |
| Linework | White rule alphas are frame .28, strong .19, secondary .145, grid .095 and ghost .045. Dark rules on light use .22 and .11. Use them to locate an edge, axis or selection. |
| Signal | `--signal-red` / `--accent-signal` is `#E53935`. Soft and line variants use .16 and .55 alpha. Reserve for the India anchor, selected record and small punctuation. Pair selection with shape or text. |
| Texture and light | `public/grain.png` tiles at 144×144, opacity .032 across the desktop stage and .04 on card faces. The glass uses one white key, a dark core, rim response and refracted highlights. Keep skin natural. |

Preserve solid negative space. Use an ellipse to reveal identity, a strip mask to suggest film and a solid white card to invite a flip. Avoid unrelated rounded containers, coloured fringes, giant glows and frosted copy. Artwork can cross the frame. Meaningful words must remain legible at every reading hold.

### Type and alignment

`src/main.tsx` imports seven Latin Fontsource faces. Barlow Condensed 700/800 carries display type, IBM Plex Sans 400/500/600 carries prose, and IBM Plex Mono 400/500 identifies controls and concise metadata. Use the final cascade in `src/styles/{opening,records,beyond,mobile}.css` and `src/features/contact/contact.css`.

| Composition | Applied type | Placement |
| --- | --- | --- |
| Desktop frame | Wordmark 800 at 34px/44px. Chapter 16px, navigation 15px, secondary title 14px mono. | Sticky 100dvh stage, minimum 540px. Four 14px corners inset by `clamp(16px,2.5vw,36px)` horizontally and `clamp(14px,2.4vh,28px)` vertically. Rails at 5% sides and 4vh ends. |
| Hero | 800, `clamp(4.5rem,min(13.1vw,22vh),14rem)`, line height .84, tracking −.012em. Role `clamp(18px,1.58vw,26px)`. | Left 6vw, vertically centred. Role follows by 3.2vh, action by 5vh. Keep the two headline lines intact. |
| About | Name 800 at `min(26vw,40vh)`/1. Intro `clamp(18px,1.6vw,24px)`, facts 18–22px. | 7vw inset, intro 39vw capped at 39ch. Portrait bottom right at 2%, width `min(49vw,72vh)`. Check the 4:3 override. |
| Work | Title 800 at `min(9.4vw,15vh)`/.91, narrower for NayakLabs. Prose `clamp(18px,1.43vw,23px)`. | Print centred at 55% / 47%, width `min(70vw,115vh)`, aspect 1.6. Copy at 8% / 49%, prose 32vw. A dark left falloff protects it. Check heights ≤670px. |
| Interests | Background word 31vw, Photography 19vw, opacity .105. Title `min(7.1vw,11vh)`, observation 18–22px. | Strip inset 13% top and 27% bottom. Figure width `min(42vw,48vh)`. Caption 8% from sides, 12% from bottom. |
| Contact | Name 19cqw, body `clamp(18px,3.6cqw,24px)`, links 18–23px. | Centred grid with 4vh gaps. Card width `min(44vw,70vh,680px)`, aspect 1.6 and 7% internal padding. |

Keep new auxiliary text at least 14px and aim for 16px or more on important labels. Tighten display spacing only after checking adjacent letters at the smallest and largest sizes. The hero's shadow and Work's falloff protect contrast without boxing the text.

## C. Motion system

### Ownership and time

`src/features/opening/OpeningExperience.tsx` owns the GSAP intro clock and `applyScrollProgress`. `motion.ts` defines `seg` as a clamped local fraction, `easeOut` as `power3.out` and `easeInOut` as `power2.inOut`. The clock advances linearly. Each property eases over its own interval. Keep these overlaps.

| Intro seconds | What changes |
| --- | --- |
| 0–.40 | The lazy fallback already displays WAFIQ. On renderer readiness glass visibility rises from .28 to 1 with easeOut. Skip is available during the intro. |
| 1.02–1.90 | Radial displacement coefficient .145 eases to zero. The object stays centred at .57 viewport height. |
| 1.30–2.36 | Geographic points develop progressively by spatial order. Glass visibility falls over 1.78–2.54. The two surfaces coincide during the overlap. |
| 1.90–2.70 | `power3.inOut` moves from 105°E / 10°N to 79°E / 22°N, diameter .57 → .93 of height and centre offset 0 → +.176 of width. Width safety limits still apply. |
| 2.53–3.20 | Copy rises 38px and fades in through 3.06. The 1.5px outline on BY DEFAULT. fills once over 2.73–3.16. Role, action and secondary title settle over 2.80–3.20. |

`initializing → liquid → morph → globe → ready` uses phase boundaries at 1.30, 1.90 and 3.20 seconds after the clock starts. The session flag `wafiq:orbital` accelerates repeats to 2.8×. Replay stops gallery motion, returns to zero immediately and restarts at 1× where supported. Skip seeks the end and focuses Look Closer. Positive scroll completes the intro and claims the globe. Never lock the wheel.

**Shared surface.** In `globe/liquidMaterial.ts` and `globe/globeScene.ts` the 64×48 sphere, land points and .994-radius depth occluder call the same `surface(position,norm)` GLSL function in one group. Smooth waves use time rates 2.7, −3.1 and 2.2 radians/s plus a finer 3.4 term. The analytic normal drives the directional strip reflection. Hide the mesh once visibility reaches zero. Keep the 34° camera, unit radius, horizon occlusion, 15° graticules and 2.95px desktop dots with .65px coastline boost.

Pointer smoothing uses `1 − exp(−6 dt)` with dt capped at .1s. Longitude response is up to 3° during liquid development, falling with reveal, then 1.1° at idle. Latitude response is half. Idle drift amplitudes are 1.45° and .55°, with a 20s longitude period and .71× latitude frequency. Carry the idle orientation into scroll, then remove it before the iris.

### Scroll and interaction

`useMasterTimeline.ts` drives one linear GSAP cursor from track top/top to bottom/bottom. Native travel is **740vh** inside an **840vh** track. Scrub is .22s. The hero precedes the travel. Values below are fractions of each chapter, independent of elapsed time.

| Range | Entry, reading hold and exit |
| --- | --- |
| M02 · 0–120vh | Hero fades and moves up 22px by .16. Marker fades in .01–.16, ring scales .8→1.25 over .02–.18. Leader draws .08–.28. From .18–.38 centre the globe, push to .97 height and tilt to 21.2°N. Iris opens .38–.65. Globe opacity reaches .12 over .51–.72. Reframe to .78 height and +.21 width over .65–.82. Portrait rises 28px, name unmasks and facts rise 12px in .02 progress increments. Hold through 1. |
| M03 · 120–480vh | An ellipse at 70% / 48% opens and −9° rotates flat by .12. About clears by .15. Hold centres are .19, .45, .70, .94. Each transition spans ±.06 around the adjacent midpoint with cubic in/out. The previous print exits left. Compress to 3.5% height over the first .10 of M04. |
| M04 · 480–630vh | A curved inset opens over .09–.20, overlapping Work's last squeeze. Vertical travel leaves selection alone. Horizontal drag, arrows and buttons select one of six. During M05's first .22, a centred circle contracts from 72vmax to zero. |
| M05 · 630–740vh | Mount after .22. Over .22–.55, cubic out raises the centre 24px and reveals the eclipse. Enable interaction after 80% of that local ramp. Hold to the end. Reverse below the reveal to unmount. Replay returns home. |

**Projection example.** Use `computeCameraDistance` and the current viewport, orientation and offset. Project 79°E / 22°N with `projectGeoToScreen` for WebGL or `projectGeoToOrthoScreen` for Canvas. With `t = easeInOut(seg(p,.38,.65))`, radii are `t × hypot(w,h) × (.92 + .08t)` and `rx × (1 − .15 sin(πt))`. Feed one centre and radii to the DOM ellipse and renderer bounds. GLSL converts CSS pixels to physical bottom-up coordinates. Canvas clips both passes. Reproject on resize and renderer change. Keep the subject hidden until p > .65 and the marker absent at rest.

**Work example.** `DepthCarousel.layout` uses perspective 1450px. For signed distance d from the continuous cursor, depth is −240|d|px, horizontal travel is 155d px plus a signed offset up to 10vw. Tilt reaches ±18°, scale falls to .90, and the next print has .60 opacity. The brief reflection peaks halfway between holds. `maxRecedingBlurPx` is a config value only. Current layout applies no blur.

**Drag example.** `LiquidDrag.ts` bounds selection to one adjacent plate per gesture. Advance past .15 of a width or flick within 100ms of the last move at speed >.55 widths/s and distance >.025. Clamp release speed to ±3. Integrate `velocity += (288 × (target − position) − 29 × velocity) × dt` with implicit mass 1 and dt clamped to 1–32ms. Velocity bends SVG edges and moves imagery up to 26px, skew 3.25°. Snap to exact rest below .003 position error, .035 speed and .006 bend. Active scale is 1.08, neighbours .86 at .60 opacity and ±17°. Caption and ghost rise 12px over .34s ease-out. Keep text outside the distortion.

**Contact example.** Pointer tilt uses GSAP `quickTo`, ±8°, .34s `power3.out`. Leaving recentres it. Explicit button activation rotates a separate inner face 180° over .63s `power3.inOut`. Keep direct links outside that button.

**Interruptions and alternatives.** All jumps use `handoff.jump`, .55s `power2.inOut`. Wheel, touchstart, pointerdown, keydown, resize or a new jump cancels the tween. Refresh reconciles the scrub and draws again. Recompute from progress in either direction. Reduced motion uses direct scrub, instant jumps, discrete chapter changes, rounded record positions, zero gallery bend, static eclipse and instant flip without tilt or intro drift. Canvas bypasses the liquid but retains scrolling and projection. See G for lifecycle details.

## D. Component & asset library

Paths in this table start at `src/features/`. Local means project code with no external component attributed. The React Bits links identify the adapted sources. Short revision IDs match the local headers.

| Component and path | Reuse and important inputs | Motion or constraint | Source |
| --- | --- | --- | --- |
| `DesktopExperience` · `desktop/DesktopExperience.tsx` | Lazy boundary for desktop CSS and `OpeningExperience` | Keep mobile imports outside it | Local |
| `OpeningExperience` and `Hud` · `opening/OpeningExperience.tsx` | Stage, clock, chapter, Skip, Replay and index. Pass jumps through the handoff. | 3.2s intro, one master cursor | Local |
| `useMasterTimeline` · `opening/useMasterTimeline.ts` | Track ref, handoff state, ready, reduced, render callback | .22s scrub, one cancellable jump | Local |
| `GlobeStage` · `globe/GlobeStage.tsx` | `onControllerReady`, `onModeChange`, `onFrameSync`. Owns renderer lifetime and orbital SVG. | Transform a fixed 800px frame by radius/400 to avoid layout shifts | Local |
| `makeLiquid` · `globe/liquidMaterial.ts` | Returns mesh, shared uniforms, material uniforms and dispose. Use in `globe/globeScene.ts`. | Share time, pointer and amplitude across passes | Local Three.js shader |
| `useIndiaOverlay` · `opening/useIndiaOverlay.tsx` | Progress and handoff refs. Returns SVG marker and frame sync callback. | Leader clears .36–.415, marker gone by .47 | Local |
| `SubjectBriefing` · `subject/SubjectBriefing.tsx` | `SUBJECT`, `FACTS` and `data-sub-*` hooks | Parent attaches portrait source after .10 and animates masks | Local |
| `WorkRecordsStage` · `archive/WorkRecordsStage.tsx` and `archive/DepthCarousel.ts` | `onSelectRecord`, `reducedMotion`. `applyProgress(p,exit)` returns active index. | Finite cursor and depth layout, no autoplay | [Depth Carousel](https://reactbits.dev/components/depth-carousel) · `c3acc40d` |
| `BeyondTerminalStage` · `beyond/BeyondTerminalStage.tsx` and `beyond/LiquidDrag.ts` | `reducedMotion`, `applyProgress(p,close)`, `pause()`. Drag API exposes go, stop and dispose. | Adapted pointer and flick logic, local SVG edges and 288/29 spring | [Liquid Drag](https://reactbits.dev/components/liquid-drag) · `2603731f` |
| `OpenChannel` · `contact/OpenChannel.tsx` | `reduce`, `webgl`, `replay`, `applyProgress(p)`. Owns mount and external links. | Static CSS dot mask at 30/42/53vh plus optional shader | Local |
| `GradientASCII` · `contact/GradientASCII.tsx` | Eclipse, two palette endpoints, IBM Plex Mono, cell 18, density .55, glyph .22, gradient .14 | Glow .05, flow .25, speed .30, flicker .05, scramble radius .06, no intro or click effect | [Gradient ASCII](https://www.reactbits.dev/backgrounds/gradient-ascii) · `d526b50d` |
| `FlipCard` · `contact/FlipCard.tsx` | `reduce`, `CONTACTS`, native button, inert hidden face | GSAP controls outer tilt and inner flip independently | [Flip Card](https://reactbits.dev/micro/flip-card) · `44186807` |
| `MobilePortfolio` · `mobile/MobilePortfolio.tsx` | Shared manifest, small portrait and plates. Native anchors and details. | Optional 200ms entrance, no desktop controller | Local |

**Provenance.** All four adaptations are David Haz's React Bits TS/CSS variants under [MIT + Commons Clause](../public/REACT-BITS-LICENSE.txt). Preserve headers and the bundled notice. The license restricts standalone component redistribution. The [registry](https://github.com/DavidHDev/react-bits/tree/main/public/r) is a source reference, not a runtime dependency. The lockfile records React/DOM 19.3.1 and Three.js 0.188.0 (MIT), GSAP 3.15.1 and @gsap/react 2.1.2 ([GSAP standard license](https://gsap.com/standard-license)), and Fontsource 6.0.1 (OFL-1.1 for these fonts).

The earlier local review notes record [Flex Carousel](https://reactbits.dev/components/flex-carousel) as evaluated only. Its wrapping and OGL path were unnecessary for finite selection. [21st Liquid Glass](https://dev.21st.dev/@paceui/components/liquid-glass) and [Liquid Reveal](https://preview.21st.dev/@dhileepkumargm/components/liquid-reveal) were references with no verified source permission. No 21st code is attributed or required. Keep custom code where the same projection, timeline or input logic must drive multiple layers. Check source and license before any new reuse.

### Asset map

| Source | Current use and replacement rules |
| --- | --- |
| `src/features/globe/earthData.generated.ts` | Packed public-domain Natural Earth 50m Land. 9,980 desktop points including 2,509 coastline points. Preserve coordinates, flags and projection. The compact data tier does not imply a mobile globe. |
| `src/assets/portrait-review.webp` and `portrait-small.webp` | 1130×1383 / 122,516 bytes and 620×759 / 41,970 bytes. Keep alpha, aspect, features and natural texture. Preserve `originals/` outside deployable assets. |
| `src/assets/work/0.webp` through `2.webp` | 1600×1000 concepts mapped in `DepthCarousel.ts` to RetailMind, Linux and NayakLabs. Keep “CONCEPT ART” until approved real imagery replaces it. Future Work is typographic. |
| `src/assets/plates/0.webp` through `5.webp` | Six 452×564 AI illustrations mapped by ID in `src/config/art.ts`. Both editions disclose them. Future owned or licensed shots should leave room for curved edges and 1.14× image overscan. Test wide Films and Gaming crops separately. |
| `public/data/earth-fallback.svg` | Referenced in the React noscript block. The working WebGL fallback is `globe/canvasFallback.ts`. Do not assume a complete no-JavaScript site. |

## E. Chapter-by-chapter blueprint

The M-numbers are implementation shorthand. HUD numbers run 00–04. Use C for exact intervals and D for source paths.

| Chapter | Visitor experience and approved composition | Interaction and handoff to preserve |
| --- | --- | --- |
| M01 · Look Closer | Establish curiosity immediately with WAFIQ and one irregular transparent form. Resolve to **CURIOUS / BY DEFAULT.** overlapping a right-weighted Earth. “An Unfinished Profile” is secondary. | `OpeningExperience` + `GlobeStage`. Subtle pointer response, Skip, Replay, index and Look Closer ↘. Reading hold has no India marker. Native scroll brings the projected point into focus. |
| M02 · Subject Identified | Connect place to person. A white iris reveals the cutout, giant name, one sentence and three unboxed facts. The receding globe leaves the face and type clear. | `useIndiaOverlay` + `SubjectBriefing`. Scroll inverts the same pixels in DOM and canvas. Hold the portrait still. Work enters off-axis over the white field. |
| M03 · Work Records | Give each question a different silhouette. Wave field, nested geometry, architectural fins and an unresolved question mark share one legible foreground article. | `WorkRecordsStage`. Scroll, indexed buttons and left/right keys reach the same holds. Keep a single active link where available. The prints flatten into the next gate. |
| M04 · Beyond the Terminal | Reveal personal taste through a dominant print, curved neighbours, oversized background word and first-person observation. Films widens, Bikes and Gaming change height. | `BeyondTerminalStage`. Drag, buttons and keys select horizontally. Preserve `touch-action: pan-y`, finite ends and the separate caption. The light field contracts into darkness. |
| M05 · Open Channel | Return to the globe's circular language through sparse glyphs and a 22-ellipse mark on one physical-looking contact card. | `OpenChannel`. Flip is optional. Email, GitHub and LinkedIn remain directly available. Replay Briefing returns to the beginning. |

**Mobile and tablet.** `MobilePortfolio.tsx` and `src/styles/mobile.css` follow Identity → Background → Work → Interests → Contact on Snow White. Keep the small portrait, 17–18px prose, expandable work rows, alternating 40%-width interest pictures, direct links and desktop hint. The 640px shell uses `clamp(20px,5vw,24px)` side padding and 40px section spacing. Name size is `min(37vw,200px)`. At ≤760px portrait orientation the portrait sits before role and intro. At ≥768px landscape or ≥900px the shell expands to 960px with 32px sides, 40px grid gaps, 1.2fr/.8fr identity columns and paired Interests/Contact. Name size becomes `clamp(100px,17vw,170px)`. Read the overrides at the end of the stylesheet.

## F. Content & personality

Use `src/config/content.ts` for `SUBJECT`, `FACTS`, `ARCHIVE_FILES`, `INTEREST_ENTRIES` and `CONTACTS`. Check both editions when changing a fact. The hero role, flip-card line and desktop education suffix are also written directly in their components.

- Wafiq studies BTech CSE (Cybersecurity) at S-VYASA in Bengaluru, comes from Ballari, Karnataka, and is a full-stack intern at NayakLabs. Keep the scope of his frontend contribution accurate. Never invent seniority, outcomes, awards, clients or numbers.
- Prefer a concrete observation like “I keep thinking about the pause before a cut.” Allow a little wit and an unanswered question. Cut generic promises about transforming industries.
- RetailMind is an experiment. Linux is personal exploration. NayakLabs is an internship. Future Work is open. Keep EventMesh and Design Doctrine out of the showcase. Never use internal employer code, screens or client data.
- Preserve the real face. Label concepts and AI illustrations honestly. Confirm rights, captions, public contact details and publication approval separately. Verify destinations before release. Desktop uses the presence of `href`, while mobile also requires verified status. Omit an unverified href in the manifest.

## G. Engineering & performance

**Boundaries.** `src/app/App.tsx` lazy-loads desktop only for `(min-width: 1024px) and (hover: hover) and (pointer: fine)`. The media query listener switches editions and the theme colour follows. Keep Three.js, GSAP, Earth data, desktop styles and large portrait imports behind `DesktopExperience`. Shared modules must remain lightweight. `vite.config.ts` sets relative base and `assetsInlineLimit: 0` for separate assets, including swap-loaded fonts.

**Lifetime.** React StrictMode can remount effects. Keep one renderer and camera for glass and globe. `GlobeStage` disposes before Canvas replacement on context loss, startup failure or synchronous setup exceeding 1,000ms. The contact eclipse has its own lazy WebGL2 canvas, mounted only during its reveal when supported. The globe is idle there. Cap DPR at 1.5. Do not add parallel render loops, scroll smoothing, another motion engine or persistent post-processing.

Keep per-frame transforms in refs, uniforms and CSS properties. Use React state for semantic changes like active record or enabled controls. Stop ambient work in hidden tabs. On exit or unmount release stage input, frames, GSAP tweens, triggers, observers and GPU resources. Mirror `LiquidDrag.dispose` and `GradientASCII` cleanup. Verify inactive scenes are inert and absent from keyboard navigation.

**Extending safely.** Inspect the caller and the two adjoining holds before changing a stage. Derive a clamped local progress from the existing master. Give each property one owner and make rendering the same progress repeatable in either direction. If changing lengths, reconcile `briefing.ts`, total track, chapter boundaries, HUD colours, index destinations, `handoff.ts` and reduced-motion cutovers together.

- Example — Linux lives at `120 + .45 × 360 = 282vh`. `scrollToRecord(1)` jumps to that position. Changing only React selection would be undone by the next scroll frame. For a new record update the ID union, manifest, art map, hold centres, short tab format and mobile details. Check the last hold before compression.
- For a new interest update both ID and plate maps, the caption's literal `/ 06`, credit, crop CSS and mobile intrinsic sizes. Preserve clamped navigation. Keep work and plate image assignment deferred until their local progress is positive.

**Measured comparison points.** The local `v2.1-review.zip` summary reports the following Vite output in decimal kB. Future target budgets are recommendations.

| Asset | Minified / gzip kB | Future review target |
| --- | --- | --- |
| Entry JS | 230.99 / 72.52 | Keep near 73 gzip. No desktop imports on touch. |
| Entry CSS | 13.29 / 3.16 | Keep near 3–4 gzip. Investigate growth well before 25. |
| Lazy desktop JS | 801.98 / 267.72 | Keep near 268 gzip. Vite already warns above 500 minified. Explain additions. |
| Desktop CSS | 13.64 / 4.01 | Keep near 4 gzip. |
| Work and plates | 20,672–168,922 bytes each on disk | Aim below 180 kB each. |

Prior production tests used headless Chromium 160 with SwiftShader. Touch emulation made 17 requests per tested size through contact navigation and loaded zero desktop bundles. Desktop tests reported zero unexpected layout shift. The recorded run reached hero readiness at 3,731ms from navigation. These observations do not establish hardware frame rate, real input feel, cross-browser results or screen-reader behavior. The older V1 animatic is design history only.

## H. Quality gates

**Workflow** — Read → inspect the working implementation → identify affected sections → preserve approved behavior → implement the smallest coherent change → verify → submit for review. Stop at the agreed milestone.

For future visual work, use the actual app in a real local browser. Check each affected scene and both neighbours.

- [ ] Compare paused entry, midpoint, reading hold and exit. One anchor, readable type, intentional edge, no scrim bleed, clipped copy, merged letters, duplicate globe or dashboard furniture.
- [ ] Watch forward and backward motion. Test cold and repeat visits, Skip, Replay from contact, early wheel, interrupted index jump, rapid end-to-start, resize mid-iris and tab hide/return. Confirm India appears only after scroll and both inversion masks agree.
- [ ] Check 1920×1080, 1440×900, 1280×720, 390×844 and 768×1024. Include wide touch at 1280px and switch input capabilities. Inspect network requests, portrait crop, text wrapping, focus and horizontal overflow.
- [ ] Use keyboard alone. Check Tab, Enter/Space, Escape, arrow selection, visible focus, inactive layers, headings, accessible names, live captions, AA contrast, ≥44px targets and direct contact access. Check all four records and six interests, rapid changes, drag cancellation and exact rest.
- [ ] Test reduced motion on load and during Replay. Disable WebGL and force loss during liquid and iris. Confirm a single replacement globe and a usable static contact scene.
- [ ] Run `npm run build` (TypeScript no-emit plus Vite) and `git diff --check`. No separate lint or test script currently exists. Check console, page errors, failed requests, transfer sizes, layout shift, hidden activity and lifecycle cleanup. Separate emulation from physical-device evidence.
- [ ] Recheck copy, ownership, placeholder labels, project URLs, contact destinations and approval status. A manifest flag alone cannot establish that a link still works.
- [ ] Deliver one compact ZIP with one contact sheet, an optional short compressed real-browser recording and a concise verification summary. State browser, renderer, tested interactions, measurements, limitations and any recording aids. Exclude duplicate screenshots and source archives. Never represent simulations as browser captures. If blocked, identify the unverified gates and stop short of claiming a pass.
