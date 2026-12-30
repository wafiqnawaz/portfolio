# WAFIQ / LOOK CLOSER — The Human Signal

**Baseline** — Wafiq approved V3.5.1 for `main`. It includes the V3.5, V3.4 and V3.3/3.3.1 refinements since `v3.2.1` (`8a21c2b`). The same sampled portrait, selected ReMi capture, four archive folders and gallery photograph carry the four handoffs. Read the files on disk before using Git history as a reference. Paths below are relative to the repository root unless a directory is specified.

**How to use this contract** — Values and behavior describe the current source. “Keep” and “Review” identify constraints for future work. G distinguishes the current build from earlier browser measurements. They are comparison points, not guarantees. Update the relevant section when Wafiq approves a change.

## A. Creative direction

The Arctic technical briefing supplied the dark and light fields, geographic precision and restrained technical lettering. Optical Dossier stripped back the frame, opened the portrait into white space and gave each chapter its own silhouette. Look Closer replaced the separate five-second calibration scan with a material change the visitor can follow.

**Glass → Earth → India → reconstruction → portrait → ReMi → Archive → Side Quests → eclipse.** The droplet rounds out as land develops on its skin. From India a wave releases the geographic dots. They form Wafiq’s face, first in points, then in glyphs, then in natural colour. The view draws back to make room for his name and story. Visitors can inspect the print again. As they leave, the same dots gather around the red mark that locates the ReMi print. A light worktable brings the supporting records within reach. The folders open into an infinitely explorable wall of ten photographs on Snow White, each revealing its note only when opened. The final eclipse emerges behind the shrinking gallery. Replay closes the loop from Home.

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
| Signal | `--signal-red` / `--accent-signal` is `#E53935`. Soft and line variants use .16 and .55 alpha. Reserve for the India anchor, selected record, active dock position and small punctuation. Pair selection with shape or text. |
| Texture and light | `public/grain.png` tiles at 144×144, opacity .032 across the desktop stage and .04 on card faces. The glass uses one white key, a dark core, rim response and refracted highlights. Keep skin natural. |

Preserve solid negative space. Use an ellipse to reveal identity, a strip mask to suggest film and a solid white card to invite a flip. Avoid unrelated rounded containers, coloured fringes, giant glows and frosted copy. Artwork can cross the frame. Meaningful words must remain legible at every reading hold.

### Type and alignment

`src/main.tsx` imports seven Latin Fontsource faces. Barlow Condensed 700/800 carries display type, IBM Plex Sans 400/500/600 carries prose, and IBM Plex Mono 400/500 identifies controls and concise metadata. Use the final cascade in `src/styles/{opening,records,beyond,mobile}.css` and `src/features/contact/contact.css`.

| Composition | Applied type | Placement |
| --- | --- | --- |
| Desktop frame | Wordmark 800 at 34px/44px (Home only). Navigation 15px, secondary title 14px mono. No persistent small chapter headings on chapters 01–05; no bottom-left progress line. | Sticky 100dvh stage, minimum 540px. Four 14px corners inset by `clamp(16px,2.5vw,36px)` horizontally and `clamp(14px,2.4vh,28px)` vertically. Home top rail at 5% sides and 4vh top. |
| Hero | 800, `clamp(3.6rem,min(10.6vw,19.5vh),11.4rem)`, line height .85, tracking −.015em. Lead `clamp(18px,1.52vw,25px)`, identity 14–15px mono. | Left 6vw, vertically centred. Keep `THE SITUATION / ESCALATED.` on two intact lines with Earth balance. |
| About | Name 800 at `min(46.7cqw,106cqh)`/.86 in the remaining grid space above the biography. Lead 20–32px, intro 17–20px, facts 16–18px, labels and hint 14px mono. | Fixed left column at 5% with 52% width. The portrait uses `min(44%,78vh)`, aspect 11/13, 3% from the right and 24px bleed below the stage. The arc remains at right −6vw, top 4vh. |
| Work | Headline 800 at `min(5.85vw,9.6vh)`/.88, capped at `5vw` through 750px height. Eyebrow, tabs and disclosure 14px mono. | Fixed left column at 5%, width `min(30vw,535px)`. The 16:10 specimen ends at 95%, width `min(57vw,1140px,calc(62vh*1.6))`. Tabs above, caption and inspection control below. |
| Archive | Headline 800 at `min(9.4vw,14vh)`/.85. Supporting copy `clamp(17px,1.38vw,22px)` right-aligned (`max-width: 34ch`). Folder names 800 at 9.65% of binder width. Controls and counts at least 14px. | Four folders across 90% of the viewport, gaps `clamp(24px,2.1vw,36px)`, shared baseline 12% above the bottom. Height `min(26.8vw,45vh)`. |
| Interests (Side Quests) | World-space hero band title 800 `clamp(2rem,3.05vw,3.35rem)`/.88, body `clamp(15px,1.12vw,18px)`, hint 14px mono with 6px red pip. Expanded title 800 `clamp(2.35rem,4.1vw,4rem)`/.94, body 17–20px/1.54 (`max-width: 36ch`), credit & flag 14px mono. | Full-bleed 100dvh wall with zero fixed top/bottom white strips or scrims. `tileWidthAt1440: 422`, `gapPx: 24`, four staggered lanes bleeding past all edges. Expanded view centres print (up to 82%vh height) and copy column (`min(424px,29vw)`) with `min(68px,4vw)` gutter. |
| Contact | Headline 800 `clamp(2.2rem,min(4.6vw,7vh),4.6rem)`/.88, supporting `clamp(16px,1.2vw,19px)`. Card name 19cqw, body `clamp(18px,3.6cqw,24px)`, signature 14px, links 18–23px. | Centred grid with 2.8vh gaps. Card width `min(44vw,64vh,650px)`, aspect 1.6 and 7% internal padding. |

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

`useMasterTimeline.ts` drives one linear GSAP cursor from track top/top to bottom/bottom. Native travel is **610vh** inside a **710vh** track (centralized in `TIMELINE_VH` in `src/config/briefing.ts`). On desktop non-touch, non-reduced-motion browsers, **Lenis** (`autoRaf: false`, `smoothWheel: true`, `syncTouch: false`, `lerp: 0.12`, `wheelMultiplier: 1.0`) runs inside `gsap.ticker` (`lagSmoothing(0)`) with ScrollTrigger `scrub: true` (no double smoothing). Reduced motion and coarse-pointer devices disable Lenis and use `scrub: true` (reduced) or `.22s` (native fallback). The hero precedes the travel. Values below are exact vh bands along the track.

| Range | Entry, reading hold and exit |
| --- | --- |
| M02 · 0–145vh | Protected `Home → About` reconstruction. Hero recedes 22px by .16. India appears .01–.16, leader draws .065–.18. Centre and tighten the globe .135–.245. Points depart .245–.598 as the iris opens .265–.54. Develop the monochrome print .56–.683, fade points .622–.695 and restore colour .665–.842. Pull back .685–.895. Return geography to .11 opacity .69–.895. Unmask WAFIQ .741–.913, arc .745–.935 and copy in sequence .825–.997. Hold through 1. |
| Work · 145–273.4vh | About releases through `aw=.27`. The closing aperture inverts the portrait points in place (.14–.48). The orbit pip travels to the active tab (.14–.72). The optical plane and selected screenshot expand together (.15–.57), exposing the interface (.30–.80). Copy and tabs settle .70–1. Hold ReMi for **60vh** at 213.4–273.4vh. |
| Work → Archive · 273.4–335.4vh | Copy exits .00–.24. The selected print flattens .18–.64, reaching .12 saturation and .85px blur under a moving reflection. Light spreads from the print .29–.68. The sheet splits at the shelf gutters .49–.72 and releases .60–.82. Folders separate .50–.92 with .04 stagger and .24 centre offset. The pip arcs to Folder 01 .22–.72. |
| Archive hold · 335.4–413.4vh | **78vh** settled interactive Archive shelf. Dock targets rounded midpoint **`374vh`**. |
| Archive → Interests · 413.4–445.4vh | Four glass planes take their bounds from the folder row and lift apart .18–.92 with .06 stagger, 18px feather and 4px local blur. The gallery shares a continuous sloping reveal and scales .95→1 without wall blur. World-space bands resolve .44–.92. |
| Interests hold · 445.4–521.4vh | **76vh** settled Side Quests exploration. Vertical wheel continues through the portfolio. Dock targets rounded midpoint **`483vh`**. |
| Interests → Contact · 521.4–555.4vh | Freeze the camera on departure. Surrounding prints recede 780px in depth over .40 with offsets up to .112. The field darkens .14–.40 and the eclipse rises .16–.56. Glide the selected print to the measured card .15–.65. Turn 180° over .48–.87 with a .76 brightness minimum and edge reflection. Project the real card as the reverse face and release it to interaction at .95. Heading, line and links settle together .76–1. |
| Contact hold · 555.4–610vh | **54.6vh** settled Contact reading hold and interactive flip card. Dock targets **`610vh`**. |

**Liquid navigation dock · V3.2.1.** Mount beside the sticky stage after the intro finishes or is skipped. Unmount during Replay’s intro, while the Archive reader is interactive, and while a Side Quests photograph is expanded (re-entering with a `200ms` `restore` fade instead of the initial `750ms` `form` animation). Keep Skip and the native mobile menu independent. Keep the HUD numbering at 00–05. `ctrl-replay` displays on Home only (`68px` right margin clearing the dock); `.channel .again` is hidden and non-interactive.

| Dock behavior | Interaction to preserve |
| --- | --- |
| Placement | Fixed `50px` handle aligned to the top-rail centreline at `right: 5%`, `top: calc(4vh - 3px)`. Expanded height caps at `min(360px, innerHeight - top - 16)`. Six rows fill `height - 66` (`>= 44px` each); compact viewports enable internal scrolling (`data-lenis-prevent`) and fixed tooltips. |
| Surface | One continuous SVG contour (`dockContour.ts`) built from four elliptical arcs joined by literal straight `L`/`H` wall segments at rest (closed `r = 25px`, open width `±31px`, corner radii `28×28`, top `-25`, bottom `height - 25`). No continuous idle wave. Light material with dark ink in About, Archive and Interests; inverted elsewhere with `250ms` rim stop transition. |
| Entrance & press | `form` (`750ms`) grows bead → circle with tension settle and fades handle over `500–750ms`. `restore` (`200ms`) fades cleanly. `immediate` (`0ms`) handles Skip and reduced motion. Primary press applies `1.6px` inward compression (`150ms` in, `300ms` out); `>= 6px` movement suppresses the click. |
| Expand and contract | Reversible GSAP ticker runs `530ms` out and `380ms` back with a `2px` pinch (`0–.26`), `power3.inOut` vertical extend (`.13–.87`), and subtle mid-travel waist (`4 * extend * (1 - extend)`). Icons stagger in over `.62–.75` (`+ .05` each) with `14px` lift. Row hover swells only the local wall by `2.6px` (`180ms` in, `300ms` out, `36px` spread). Ticker stops completely once settled and in hidden tabs. |
| Scroll indicator | None on desktop (V3.4 removed the temporary V3.3.1 `56px` circular progress ring and its CSS/state; no replacement progress bar). Active red dot inside the expanded dock indicates chapter. |
| Navigation | Uses `chapters` in `OpeningExperience` and `handoff.jump`. Home, About, Work, Archive, Interests and Contact land at `0`, `145`, `213.4`, `374`, `483` and `610vh`. Active red dot and `aria-current="location"` follow the master chapter in both directions. Enter/Space toggles; Tab walks rows. Closes on handle, selection, Escape, outside press, focus leaving, or manual scroll (`> 6px`). Focus returns to the handle on Escape/selection. Closed nav stays inert. |

**About typography stays fixed.** Keep the WAFIQ heading, biography, facts, mode control, hint and navigation outside all pointer transforms. Never translate, rotate or scale readable typography in response to the cursor. Only chapter entry and exit may move the About text. Size the name from the actual space remaining above the wrapped copy. Reserve space for both mode labels. Verify zero movement of text bounds and at least 24px of visible clearance between the Q and the cutout at every pointer extreme. Aim for 40px or more.

**Inspection wave (M02).** `asciiPortrait.ts` creates the print from the decoded desktop WebP at its natural resolution. Keep the crop and alpha identical. IBM Plex Mono 500 glyphs at 5–6.5px pitch sit over photographic shading. Test the silhouette on pointer entry. Invert the plane’s perspective to locate the wave and damp pointer updates over .24s. Propagate once over .82s and return over .62s, proportional to remaining travel. Combine 3, 5 and 9 angular cycles with amplitudes 4.4%, 2.3% and 1.2%. A 9 CSS px blur gives a roughly 23px transition across which glyph opacity replaces photographic detail. Preserve edge alpha and stop at the complete print. Keep the `aria-pressed` full-mode toggle independent of hover (.45s). Human is the initial and Replay default.

Keep scroll on `.subject-portrait-scroll` and both representations together inside `.subject-portrait-tilt` with 1500px perspective. Only optical graphics and the photograph respond to the pointer. Use independent `gsap.quickTo` drivers with .65s power3.out damping. Maximum horizontal and vertical travel is 3/1.8px for the globe, 16/10px for the portrait and 22/13.2px for the arc. Cap rotation at 2° Y and 1° X. Recenter on exit and stop tracking when inactive. Reduced motion uses instant inspection and no parallax.

**Reconstruction (M02).** Project 79°E / 22°N with `projectGeoToScreen` for WebGL or `projectGeoToOrthoScreen` for Canvas. With `t = smooth(seg(p,.265,.54))`, use `rx = .81 × hypot(w,h) × t` and `ry = rx × (1 − .10 sin(πt))`. Share the centre and radii across the DOM, globe and points. Reproject after resize or renderer change.

Sample the approved portrait once at half resolution. Weight horizontal strips by alpha, local luminance contrast and facial detail. Pair all 9,980 geographic vertices to targets in vertical order, then left to right in bands of 128. Preserve indices in either direction. Delay the .245–.473 curved travel by up to .125 according to chord distance from India. Change diameter and opacity with tone. Feed one reusable buffer of CSS x, y, diameter and opacity to the existing point draw or the Canvas fallback. Keep sampling, matching and sorting out of frame updates.

**Camera (M02).** Measure the untilted portrait once per layout. Use `portraitFrame` for both the projected points and the DOM plane. Push from 1.155× to 1.22× over .32–.625 with the eyes near 50% / 30.8% of the stage, allowing for headroom and bottom coverage. Pull back to the exact measured right column at 1×. Apply pointer tilt only inside that plane after the pullback.

**Work focus (M03).** The white field and point colour use one aperture centred just off the left edge. The departing cloud shifts left .22–.51 and curls .36–.66 on the existing signal paths. Keep the master cursor reversible. The red anchor uses the orbit circle, selected tab and first folder tab. Reduced motion switches directly at half of each handoff.

**ReMi controls.** A 280ms indicator tracks the selected tab. The next view crosses the same surface in 520ms with `power3.inOut`. Pointer motion is confined to the print (10px horizontal, 8px vertical, 2.5° tilt, 550ms `power3.out`). The full view expands from its measured trigger in 420ms and reverses in 320ms. Escape restores focus when Work remains interactive. Preserve all three evidence labels and the idle advisor capture.

**Archive arrival and exit.** `WorkRecordsStage.applyProgress(aw, wa, reduced)` and `ArchiveStage.applyProgress(wa, ai, reduced)` share the material handoff. The archive returns column geometry for the four glass planes. Keep departing layers inert and reset any open reader once offstage. Reduced motion skips the bridges and veil.

**Folders and reader.** The overview uses one accessible button per collection. Keep the patterned paper, translucent cover, wire, ribbed spine and right clip in a common 1450px perspective. Hover or keyboard focus lifts the binder 7px and the top sheet 16px. Tilt stays within ±3.5°. Enter over .25s and return over .35s. Keep the moving reflection on the cover. No idle loop.

Capture the folder layout before changing React state. GSAP Flip moves the same objects to the rail and working position over .52s. Release the clip over .21s after .08s. Open the leaf about its left edge to −166° over .48s after .24s. The spread begins at .51s with .43s travel per sheet and .075s stagger, finishing by 1.09s. Reader Flip takes .50s for the same sheet. Show three files per spread with a finite title picker for larger collections. Use uncropped previews with original-file links. Missing previews retain the record text and link. Escape restores the sheet, then its folder. Keep remaining categories available. Settle interrupted timelines before remeasurement and on resize. In reduced motion keep the same controls and skip spatial transitions.

**Side Quests gallery (M04 · V3.3.1).** `infiniteGallery.ts` lays out the ten prints from `src/config/interests.ts` alongside two non-interactive world-space typographic bands (`hero` in lane 1 holding `SIDE_QUESTS_COPY` headline, supporting line, and exploration hint; `note` echo in lane 3 holding the hint) across four alternating lanes × 2 horizontal copies and 2 vertical cycles (`scales: [.90,.86,.84,1,.92,.94,.98,1,.92,1.02]`, `tileWidthAt1440: 422`, `gapPx: 24`, `pitchX = max(tileW + gap, round(vw * .34))`). Outer lanes start above `y = 0` so photos bleed naturally past viewport boundaries with zero fixed white strips or edge scrims. Bands share the exact toroidal wrap, `camX/camY`, and `perspective(1600px)` transform as photos, carry `pointer-events: none` / `aria-hidden="true"`, and hide completely when offstage (`display: none`). Only the `10` primary photo slots (`copy === 0 && cycle === 0`) sit in keyboard Tab order. Moving the pointer outside the central `.33` dead zone pans smoothly up to `290 px/s` (`accelerateMs: 150`, `decelerateMs: 210`), pausing over `.top-rail`, `.liquid-dock`, or an open dock. Tiles lean slightly toward the edges (`edgeBend: .34`) and scale to `1.018` on hover with zero layout shift. Arrow keys pan `110px`. Focusing an offscreen primary via `:focus-visible` centres it via shortest wrapped delta; parked-pointer Escape-close suppresses focus-induced recentering via `restoreFocusSlotRef` and `:focus-visible`.

Clicking/activating a print freezes the camera at its exact offset, hides the source tile, hides `LiquidDock`, marks `.top-rail` `inert`, and flies a single shared-element `<img>` from its exact pre-projection pose (`sourcePose`) to the centred flat composition (`min(vw * .90 - storyWidth - gutter, vh * .82 * ratio)`, `storyWidth = min(424, vw * .29)`, `gutter = min(68, vw * .04)`) over `750ms` `power3.inOut`. Copy reveals after `420ms` over `280ms` `power3.out`. Escape, Close, or backdrop click reverses from the live tween over `550ms` `power3.inOut` and restores focus only after React removes `inert` from `.sq-wall`. Leaving M04 removes the entire paint tree (`display: none; visibility: hidden; pointer-events: none; z-index: 0`). Reduced motion disables drift, tilt, hover scale, and flight duration.

**Contact example.** Pointer tilt uses GSAP `quickTo`, ±8°, .34s `power3.out`. Leaving recentres it. Explicit button activation rotates a separate inner face 180° over .63s `power3.inOut`. Keep direct links outside that button.

**Interruptions and alternatives.** Route jumps through `handoff.jump`. When Lenis is active, only Lenis writes scroll position, including instant Replay. A .55s eased jump yields to wheel, touchstart, pointerdown, keydown, resize or a replacement jump via `lenis.reset()`. Keep the GSAP scroll tween exclusive to the native fallback. Refresh reconciles the scrub and draws again. Recompute from progress in either direction. Reduced motion uses direct scrub, instant jumps, discrete chapter changes, rounded record positions, zero gallery bend, static eclipse and instant flip without tilt or intro drift. Canvas bypasses the liquid but retains scrolling and projection. See G for lifecycle details.

## D. Component & asset library

Paths in this table start at `src/features/`. Local means project code with no external component attributed. The React Bits links identify the adapted sources. Short revision IDs match the local headers.

| Component and path | Reuse and important inputs | Motion or constraint | Source |
| --- | --- | --- | --- |
| `DesktopExperience` · `desktop/DesktopExperience.tsx` | Lazy boundary for desktop CSS and `OpeningExperience` | Keep mobile imports outside it | Local |
| `OpeningExperience` and `Hud` · `opening/OpeningExperience.tsx` | Stage, clock, chapter, Skip, Replay and dock visibility. Pass jumps through the handoff. | 3.2s intro, one master cursor | Local |
| `LiquidDock` · `opening/LiquidDock.tsx`, `dockMotion.ts`, `dockContour.ts` and `liquidDock.css` | Desktop chapter registry, current chapter, `entrance` (`form`/`restore`/`immediate`), reduced motion and jump callback | Top-right `50px` handle, straight-wall SVG contour at rest, local hover swell only | Local |
| `useMasterTimeline` · `opening/useMasterTimeline.ts` | Track ref, handoff state, ready, reduced, render callback | Lenis (`autoRaf: false`, `lerp: 0.12`, desktop non-touch only) + `scrub: true` (`.22s` native fallback), cancellable jump | Local + `lenis` |
| `GlobeStage` · `globe/GlobeStage.tsx` | `onControllerReady`, `onModeChange`, `onFrameSync`. Owns renderer lifetime and orbital SVG. | Transform a fixed 800px frame by radius/400 to avoid layout shifts | Local |
| `makeLiquid` · `globe/liquidMaterial.ts` | Returns mesh, shared uniforms, material uniforms and dispose. Use in `globe/globeScene.ts`. | Share time, pointer and amplitude across passes | Local Three.js shader |
| `useIndiaOverlay` · `opening/useIndiaOverlay.tsx` | Progress and handoff refs. Returns SVG marker and frame sync callback. | Leader clears .218–.275, marker gone by .398 | Local |
| `createSignal` · `globe/signal.ts` | Decoded portrait and existing geographic positions. Share `portraitFrame` and `workFocus` with DOM layers. | One projected attribute in `globeScene.ts`, same coordinates in `canvasFallback.ts` | Local |
| `SubjectBriefing` · `subject/SubjectBriefing.tsx` + `subject/asciiPortrait.ts` | `SUBJECT`, `FACTS`, `reducedMotion`, `onGlobeParallax`. `applyProgress(p,aw,interactive,frame,bounds)` and `resetInteraction()`. | Dual Human/ASCII aligned layers, travelling glyph wave, 2.5D parallax, keyboard toggle | Local (inspired by React Bits Halftone Reveal concepts; zero copied code) |
| `WorkRecordsStage` · `archive/WorkRecordsStage.tsx` | `applyProgress(aw,wa,reduced)` | One ReMi print registered with the optical focus | Local |
| `ArchiveStage` · `archive/ArchiveStage.tsx` and `archive/Folder.tsx` | `applyProgress(wa,ai,reduced)` and `styles/archive.css` under src | Overview, collection, reader. Scroll always remains available. | Local React/CSS and [GSAP Flip](https://gsap.com/docs/v3/Plugins/Flip/) |
| `BeyondTerminalStage` · `beyond/BeyondTerminalStage.tsx` and `beyond/infiniteGallery.ts` | `reducedMotion`, `onExpandedChange`, `applyTransition(ai,ic,reduced)`, `pause()`, `isExpanded()` | GPU-composited toroidal 10-print wall, edge-zone pointer pan, GSAP shared-element flight, accessible dialog | Local |
| `OpenChannel` · `contact/OpenChannel.tsx` | `reduce`, `webgl`, `replay`, `applyTransition(ic,turn,bridgeDone,reduced)`. Owns mount and external links. | Static CSS dot mask at 30/42/53vh plus optional shader | Local |
| `GradientASCII` · `contact/GradientASCII.tsx` | Eclipse, two palette endpoints, IBM Plex Mono, cell 18, density .55, glyph .22, gradient .14 | Glow .05, flow .25, speed .30, flicker .05, scramble radius .06, no intro or click effect | [Gradient ASCII](https://www.reactbits.dev/backgrounds/gradient-ascii) · `d526b50d` |
| `FlipCard` · `contact/FlipCard.tsx` | `reduce`, `CONTACTS`, native button, inert hidden face | GSAP controls outer tilt and inner flip independently | [Flip Card](https://reactbits.dev/micro/flip-card) · `44186807` |
| `MobilePortfolio` · `mobile/MobilePortfolio.tsx` | Shared manifest, small portrait and `INTEREST_IMAGES`. Native anchors and `<details>` tap-to-read gallery. | Optional 200ms entrance, no desktop controller | Local |

**Provenance.** The two remaining adaptations are David Haz's React Bits TS/CSS variants (`GradientASCII`, `FlipCard`) under [MIT + Commons Clause](../public/REACT-BITS-LICENSE.txt). Preserve headers and the bundled notice. The license restricts standalone component redistribution. The [registry](https://github.com/DavidHDev/react-bits/tree/main/public/r) is a source reference, not a runtime dependency. The lockfile records React/DOM 19.3.1 and Three.js 0.188.0 (MIT), GSAP 3.15.1 and @gsap/react 2.1.2 ([GSAP standard license](https://gsap.com/standard-license)), Lenis 1.3.32 (MIT), and Fontsource 6.0.1 (OFL-1.1 for these fonts).

The earlier local review notes record [Flex Carousel](https://reactbits.dev/components/flex-carousel) as evaluated only. Its wrapping and OGL path were unnecessary for finite selection. [21st Liquid Glass](https://dev.21st.dev/@paceui/components/liquid-glass) and [Liquid Reveal](https://preview.21st.dev/@dhileepkumargm/components/liquid-reveal) were references with no verified source permission. No 21st code is attributed or required. Keep custom code where the same projection, timeline or input logic must drive multiple layers. Check source and license before any new reuse.

**Folder references.** Kedhareswer Naidu’s [Frosted Folder Lookbook](https://21st.dev/@kedhareswer/components/frosted-folder-lookbook) informed the material, clip and hinge. The listing names MIT and exposes a usage example. Component source required account access. The folder implementation is independent and includes no 21st.dev code or assets. [Folder Tab Gallery](https://www.framer.com/marketplace/components/folder-tab-gallery/) informed direct category switching only.

### Asset map

| Source | Current use and replacement rules |
| --- | --- |
| `src/features/globe/earthData.generated.ts` | Packed public-domain Natural Earth 50m Land. 9,980 desktop points including 2,509 coastline points. Preserve coordinates, flags and projection. The compact data tier does not imply a mobile globe. |
| `src/assets/portrait-human.webp` and `portrait-small.webp` | 880×1040 at 120,642 bytes and 616×728 at 35,306 bytes. Both use the same crop from the untouched warm studio master `originals/wafiq-v221-studio.png`. Local PyMatting closed-form alpha and foreground estimation used a hand-marked trimap around curls and jacket. Keep the original lighting and skin texture. Exclude originals and review files from builds. |
| `src/assets/work/remi-{overview,forecast,advisor}.webp` | Three `1600×1000` WebP captures (`70.01 / 74.54 / 31.49 kB`) from the public no-signup demo (`https://retailmind-six.vercel.app/`), explicitly labelled as 90-day synthetic demo data / no AI query sent and managed in `src/config/projects.ts`. Legacy `0.webp` remains unbundled on disk; `1.webp` and `2.webp` illustrate Archive notes. |
| `specimens/` | 12 local fictional PDFs and matching WebP previews. Every file carries **SAMPLE • DEMONSTRATION ONLY**. Keep outside `public/` and outside the default release. |
| `src/assets/interests/01-narrow-street.webp` … `10-alpine-valley.webp` | Ten temporary licensed placeholder photographs (5 portrait + 5 landscape, `19,508–161,958` bytes each, 1.09 MB total) sourced from Unsplash via Picsum Photos and documented in `src/assets/interests/ATTRIBUTION.md`. Mapped with explicit credits and placeholder notices in `src/config/interests.ts`. Replace all ten images and descriptions with Wafiq’s own photography before removing the placeholder flags. |
| `public/data/earth-fallback.svg` | Referenced in the React noscript block. The working WebGL fallback is `globe/canvasFallback.ts`. Do not assume a complete no-JavaScript site. |

## E. Chapter-by-chapter blueprint

The M-numbers are implementation shorthand. HUD numbers run 00–05. Work and Archive share M03. Use C for exact intervals and D for source paths.

| Chapter | Visitor experience and approved composition | Interaction and handoff to preserve |
| --- | --- | --- |
| M01 · Look Closer | Establish curiosity immediately with WAFIQ and one irregular transparent form. Resolve to **CURIOUS / BY DEFAULT.** overlapping a right-weighted Earth. “An Unfinished Profile” is secondary. | `OpeningExperience` + `GlobeStage`. Subtle pointer response, Skip, Replay, dock and Look Closer ↘. Reading hold has no India marker. Native scroll brings the projected point into focus. |
| M02 · Subject Identified | Connect place to person. The globe’s dots reconstruct the face inside the iris. Pull back for the name, one sentence and three unboxed facts. | `useIndiaOverlay` + `createSignal` + `SubjectBriefing`. Keep type still during inspection. Gather the portrait points around the first work print’s red mark. |
| M03 · Work Records | ReMi / RetailMind is the only featured project. Keep the question, artwork and GitHub link. | `WorkRecordsStage` hands off to the light table. |
| M03 · The Archive | **DON’T TAKE MY / WORD FOR IT.** Experience, Recommendations, Credentials and Field Notes sit on one surface. | `ArchiveStage` supports optional inspection. Scrolling through requires no click. |
| M04 · Beyond the Terminal (Side Quests) | Full-viewport toroidal wall of ten natural-colour photographs on Snow White with minimal instruction (`Drag to explore · Click to look closer.`). Clicking reveals title, note, credit and Close. | `BeyondTerminalStage` + `infiniteGallery.ts`. Cursor edge pan, arrow keys, `Tab`/`Enter` focus centering, `Escape`/Close restoration, clean `display: none` exit in both directions. |
| M05 · Open Channel | Return to the globe's circular language through sparse glyphs and a 22-ellipse mark on one physical-looking contact card. | `OpenChannel`. Flip is optional. Email, GitHub and LinkedIn remain directly available. Replay Briefing returns to the beginning. |

**Mobile and tablet.** `MobilePortfolio.tsx` and `src/styles/mobile.css` follow Identity → Background → Work → Archive → Interests → Contact on Snow White. Keep the small portrait, 17–18px prose, a ReMi row, native collection disclosures with descriptive file links, a 2-column CSS masonry of the ten `INTEREST_IMAGES` with `<details>` tap-to-read descriptions and placeholder credits, direct links and desktop hint. The 640px shell uses `clamp(20px,5vw,24px)` side padding and 40px section spacing. Name size is `min(37vw,200px)`. At ≤760px portrait orientation the portrait sits before role and intro. At ≥768px landscape or ≥900px the shell expands to 960px with 32px sides, 40px grid gaps, 1.2fr/.8fr identity columns and paired Interests/Contact. Name size becomes `clamp(100px,17vw,170px)`. Read the overrides at the end of the stylesheet.

## F. Content & personality

Use `src/config/content.ts` for `SITE_IDENTITY`, `HOME_COPY`, `SUBJECT`, `FACTS`, `FEATURED_WORK`, `CONTACT_COPY` and `CONTACTS`; `src/config/archive.ts` for `ARCHIVE_COPY` and records; and `src/config/interests.ts` for `SIDE_QUESTS_COPY` and `INTEREST_IMAGES`. Check both editions when changing copy, facts or photographs.

- Wafiq studies BTech CSE (Cybersecurity) at S-VYASA in Bengaluru, comes from Ballari, Karnataka, and is a full-stack intern at NayakLabs. Keep the scope of his frontend contribution accurate. Never invent seniority, outcomes, awards, clients or numbers.
- Prefer a concrete observation like “I keep thinking about the pause before a cut.” Allow a little wit and an unanswered question. Cut generic promises about transforming industries.
- RetailMind is an experiment. Linux is personal exploration. NayakLabs is an internship. Keep EventMesh and Design Doctrine out of the showcase. Never use internal employer code, screens or client data.
- Preserve the real face. Label concepts and AI illustrations honestly. Confirm rights, captions, public contact details and publication approval separately. Verify destinations before release. Desktop uses the presence of `href`, while mobile also requires verified status. Omit an unverified href in the manifest.

## G. Engineering & performance

**Boundaries.** `src/app/App.tsx` lazy-loads desktop only for `(min-width: 1024px) and (hover: hover) and (pointer: fine)`. The media query listener switches editions and the theme colour follows. Keep Three.js, GSAP, Earth data, desktop styles and large portrait imports behind `DesktopExperience`. Shared modules must remain lightweight. `vite.config.ts` sets relative base and `assetsInlineLimit: 0` for separate assets, including swap-loaded fonts.

**Lifetime.** React StrictMode can remount effects. Keep one renderer and camera for glass and globe. `GlobeStage` disposes before Canvas replacement on context loss, startup failure or synchronous setup exceeding 1,000ms. The contact eclipse has its own lazy WebGL2 canvas, mounted only during its reveal when supported. The globe is idle there. Cap DPR at 1.5. Do not add parallel render loops, scroll smoothing, another motion engine or persistent post-processing.

Keep per-frame transforms in refs, uniforms and CSS properties. Use React state for semantic changes like active record or enabled controls. Stop ambient work in hidden tabs. On exit or unmount release stage input, frames, GSAP tweens, triggers, observers and GPU resources. Mirror `infiniteGallery.dispose` and `GradientASCII` cleanup. Verify inactive scenes are inert and absent from keyboard navigation.

**Extending safely.** Inspect the caller and the two adjoining holds before changing a stage. Derive a clamped local progress from the existing master. Give each property one owner and make rendering the same progress repeatable in either direction. If changing lengths, reconcile `briefing.ts`, total track, chapter boundaries, HUD colours, dock destinations, `handoff.ts` and reduced-motion cutovers together.

- The dock reaches Work at `213.4vh`, Archive at `374vh`, Interests at `483vh` and Contact at `610vh` (`TIMELINE_VH`). The four IDs, names, cover variants, record metadata and derived counts live in `src/config/archive.ts`. Add approved files with a stable ID, collection ID, title, description, kind, preview, original, width/height ratio, alt text and explicit `isSample`. Keep real records separate from demonstration data. Confirm approval before adding personal or employer material.
- `npm run dev` and `npm run build:demo` show three fictional examples per category alongside the two existing profile notes. The latter uses `scripts/build-demo.mjs` to create a separate `dist-demo/` for local review. Only `npm run build` creates the default `dist/`. Verify no example filenames, PDFs, sample entries or sample labels in that output. Default counts are 1 / 0 / 0 / 1. Empty collections say “No public records here yet.”
- Replace or extend Side Quests solely through `src/config/interests.ts` (`InterestImage` entries). Keep image assignment deferred until `m04 > 0` on desktop and `loading="lazy"` on mobile.

**Measured comparison points.** V3.5.1 local default Vite output in decimal kB. Lenis stays in the lazy desktop bundle.

| Asset | Minified / gzip kB | Future review target |
| --- | --- | --- |
| Entry JS | 241.88 / 76.05 | Keep near 76 gzip. No desktop imports on touch. |
| Entry CSS | 14.90 / 3.51 | Keep near 3–4 gzip. Investigate growth well before 25. |
| Lazy desktop JS | 913.57 / 304.97 | +0.59 gzip over V3.5. |
| Desktop CSS | 42.43 / 9.99 | +0.43 gzip over V3.5. Keep material rules desktop-only. |
| GradientASCII JS | 21.08 / 7.90 | Lazy-loaded only during Contact reveal with WebGL2. |
| Portrait WebPs | `120.64` desktop / `35.30` mobile | Under 140 kB desktop, 45 kB mobile. |
| Work and Side Quests | 19,508–161,958 bytes each on disk | Aim below 180 kB each. |

V3.5.1 local Chromium 160 checks measured 55.8–57.0% specimen widths at 1280×720, 1440×900 and 1920×1080. The six destinations landed at the requested rounded pixels in both directions. The primary Work CTA had no underline at 390×844, 768×1024 and 1280×720 under touch emulation. The secondary CTA retained its underline. SwiftShader captures cannot establish hardware pacing.

V3.5 local review checks used headless Chromium 160 with SwiftShader against `dist/` (`1920×1080`, `1440×900`, `1280×720`, reduced motion, and `390×844` mobile). Zero console, page, or network errors; zero horizontal overflow; all six dock jumps landed at `deltaPx: 0` with zero residual overlays. ReMi specimen measured `55.8–56.6%` width across desktop viewports; `Overview` / `Forecasting` / `AI Advisor` tab switching (mouse + `ArrowRight`), view persistence, both CTAs (`VIEW LIVE DEMO ↗` and `INSPECT THE EVIDENCE ↗`), lightbox open/Escape focus restore, rapid 15-stop reverse thrash, Archive reader, Contact flip (with Snow White links), reduced motion, and mobile preview all passed. Continuous CDP screencast captured `184` genuine compositor frames (`17.32 avg fps` under SwiftShader; `185`-frame H.264 MP4, `10.20 s`, `1.01 MiB`) covering forward and reverse motion (`145 → 610 → 145vh`). Hardware GPU pacing, `backdrop-filter` cost, Safari `backface-visibility`, real trackpad/touch feel, and screen-reader announcements remain unverified.

V3.0 used Chromium 160 with SwiftShader. The shelf at 1920×1080, 1440×900 and 1280×720 measured 405, 301.3 and 267.8px per folder with 36, 30.2 and 26.9px gaps respectively. Checked all four collections, sheet registration after Escape, paging, interrupted navigation, rapid switching, resizing, reduced motion, fallback and an unavailable preview. Emulated touch at 390×844, 768×1024 and 1280×720 made 17 requests each without a desktop bundle or automatic specimen download. The default build still warns about the large desktop chunk. Physical device performance and assistive technology remain unverified.

V2.3 production checks used headless Chromium 160 with SwiftShader. At 1920×1080, 1440×900 and 1280×720, minimum Q clearances were 65, 60 and 124px with zero measured pointer displacement of the text. Forward and reverse point checksums matched at departure, reconstruction and the Work orbit. Touch emulation made 17 requests per tested size through contact navigation and loaded zero desktop bundles. These observations do not establish hardware frame rate, real input feel, cross-browser results or screen-reader behaviour.

## H. Quality gates

**Workflow** — Read → inspect the working implementation → identify affected sections → preserve approved behavior → implement the smallest coherent change → verify → submit for review. Stop at the agreed milestone.

For future visual work, use the actual app in a real local browser. Check each affected scene and both neighbours.

- [ ] Compare paused entry, midpoint, reading hold and exit. One anchor, readable type, intentional edge, no scrim bleed, clipped copy, merged letters, duplicate globe or dashboard furniture.
- [ ] Watch forward and backward motion. Test cold and repeat visits, Skip, Replay from contact, early wheel, interrupted dock jump, rapid end-to-start, resize mid-iris and tab hide/return. Confirm India appears only after scroll and both inversion masks agree.
- [ ] Check 1920×1080, 1440×900, 1280×720, 390×844 and 768×1024. Include wide touch at 1280px and switch input capabilities. Inspect network requests, portrait crop, text wrapping, focus and horizontal overflow.
- [ ] Scrub both ways through M02 .353, .601, .865 and M03 .105, .122. Compare point positions on reversal, confirm the eye anchor at the print handoff and check that the red centre stays registered with ReMi during growth.
- [ ] At About, compare the rendered name, copy and control bounds at rest, left, right, all corners and hover. Check Q clearance against nontransparent pixels, matching Human/ASCII alpha, wave propagation to the full silhouette and a neutral exit in both directions.
- [ ] Drag the dock to both limits, resize, reload and reopen. Check the 6px threshold, capture cancellation, stationary hit areas, rapid reversals, all six reading stops, active dot and theme. Confirm the reader hides the dock, Escape restores the sheet and the independent mobile edition loads no dock code.
- [ ] Use keyboard alone. Check Tab, Enter/Space, Escape, arrow selection, visible focus, inactive layers, headings, accessible names, live captions, AA contrast, ≥44px targets and direct contact access. Check ReMi, all four Archive collections and six interests, rapid changes, drag cancellation and exact rest. Verify the reader restores its sheet and focus. Check both production empty states, optional scroll-through and sample exclusion.
- [ ] Test reduced motion on load and during Replay. Disable WebGL and force loss during liquid and iris. Confirm a single replacement globe and a usable static contact scene.
- [ ] Run `npm run build` (TypeScript no-emit plus Vite) and `git diff --check`. No separate lint or test script currently exists. Check console, page errors, failed requests, transfer sizes, layout shift, hidden activity and lifecycle cleanup. Separate emulation from physical-device evidence.
- [ ] Recheck copy, ownership, placeholder labels, project URLs, contact destinations and approval status. A manifest flag alone cannot establish that a link still works.
- [ ] Deliver one compact ZIP with one contact sheet, an optional short compressed real-browser recording and a concise verification summary. State browser, renderer, tested interactions, measurements, limitations and any recording aids. Exclude duplicate screenshots and source archives. Never represent simulations as browser captures. If blocked, identify the unverified gates and stop short of claiming a pass.
