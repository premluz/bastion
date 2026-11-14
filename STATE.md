# Bastion — Session state
Read first, append last. Entries are append-only and never rewritten; old ones are moved verbatim to the archive, never edited.
Also read DECISIONS.md at session start: one line per key decision still in force (approvals, deviations, standing rules). A new key decision is appended there in the same change that records it here.
Size cap: `pnpm state:check` fails over 400 lines / 70 KB; `pnpm state:archive` then moves the oldest entries, verbatim, to STATE.archive.md (not read at session start — grep it for history).
New entries need a dated heading (`## YYYY-MM-DD — title`); the archiver moves dated entries only, so everything above the first one always stays.

## Open items — carried until resolved
Add an item when it is raised; delete it when it is resolved (the entry that resolves it says so). Dates point at the STATE / STATE.archive entry.
- 2026-11-14 — Blender looks: concrete and carbon under-lit (near black); glass shows core as flat orange block; no dispersion; hard white floor band at horizon needs Prem's eye (STATE: "Offline render pipeline in Blender")
- 2026-11-14 — WebGL defects named by Prem, still open: screen-following grain cheap up close, dotted/blinking edges, blocky reflections (512 env) (STATE: "Offline render pipeline in Blender")
- 2026-11-14 — Black metal families: orange haze beside seams, symmetric side bands, ripple at mirror foot need Prem's eye; light appearance, nav size, motion, iPhone unseen (STATE: "Three black metal families")
- 2026-11-12 — Light-mode 0.012 seam is a faint hairline at rest; thinnest-by-default may be too thin, decision needed (STATE: "Verification pass over every state")
- 2026-11-12 — App maps only rest/landing/working and calls no monolith moment (tap/notify/done); five states and moments never seen in motion; nav-size capture failed (STATE: "five states, three moments")
- 2026-11-12 — Cube visual baselines (dockCube*, materials, chatCubeAssembly, monolithNavigation) are stale, not regenerated (STATE: "five states, three moments")
- 2026-11-12 — Stone texture: light appearance, screen-following grain shimmer while turning, real iPhone unverified; ceramicShader.ts at 196 lines needs a split before next addition (STATE: "Stone texture", "honed stone")
- 2026-11-10 — Money/Investments/mortgage glow change and 2026-11-09 confirmation glow, trend draw: "Not checked visually" (STATE: "Money, Investments and mortgage glows")
- 2026-11-05 — Investments/alert card glow shows a rectangle past rounded corners on iOS WebKit; promo corner patches fixed in Chromium only (STATE: "Promotion banner: square patches"; "Card-into-page transition")
- 2026-11-05 — Specs dockCube/mobileShell/monolithNavigation: 17 failures untriaged (missing "Pill navigation" landmarks, timeouts) (STATE: "Opening the chat no longer raises the keyboard")
- 2026-11-05 — PromoCarousel dots markup/observer unused by any variant; removal not done (STATE: "Promotion cards take the balance cards' shape")
- 2026-11-04 — Unused pending a decision: useGlowHome.expand, submitAlert, trackScenarioPush, ScenarioOpening, fromAlert variant, theme/scenario-expand.css; SuggestionList list/card variants (STATE: "Home alert takes the chat route")
- 2026-10-31 — Editing stage/`edit` action in send and top-up engines unreachable from UI after Edit removal; remove if not coming back (STATE: "Card-into-page transition" follow-ups)
- 2026-10-31 — Thread auto-scroll jumps to end when a tall pane arrives (alert scrolls out of view) (STATE: "Card-into-page transition")
- 2026-10-31 — Repo playwright config reuses 6006 (may serve Merlin's Storybook); dockCube.spec stale (expects "Pill navigation"); chatCubeAssembly probe clicks wrong "Send"; send-paul-review.png not regenerated; sendMoney line 21, sendMoneyCopyMotion, voiceScenario line 200 fail on HEAD (STATE: "Calm home", "Card-into-page")
- 2026-10-31 — Pastel brief items not done: stronger light cube, calmer Explore button, solid dark filter pill, dark brief, structural items (greeting header, Savings, Loans row, multi-currency) (STATE: "New theme: Bastion Pastel")
- 2026-10-31 — Chat sweep deferred, off behind config.agent.chatSweep=false; Pastel band softer than reference (STATE: "ChatSweep" follow-ups)
- 2026-10-30 — Other docks (pill, agent) take no DockContext; --shell-nav-height 88 is 8px short of the Monolith dock (96) (STATE: "Contextual dock")
- 2026-10-29 — NVSTly logos publish no license: confirm redistribution rights before shipping externally; GALA art attribution caveat; icon baselines need regeneration (STATE: "Use sourced asset artwork")
- 2026-10-28 — Left for decision: LandingMonolith, useCanvasWarmup, "landing" mood, --monolith-leave-duration, merlin-step-pulse keyframes; ConversationModeOverlay.module.css 227 lines over budget (STATE: "The cube across the nav", "ActivityOrb S2")
- 2026-10-28 — voice-glow opens a second mic stream; may interrupt recognition on Safari/iOS, untried on device (STATE: "Voice glow in voice mode")
- 2026-10-28 — Not streamed: Recommendation prose, error alerts, landing welcome; skip() not unit-tested (STATE: "Text streaming from Merlin", "a choice made by hand")
- 2026-10-27 — Light plate token for dark coin marks (ETH, GALA on dark plate) awaiting go-ahead (STATE: "Coin logos within a circle")
- 2026-10-26 — Closing the assistant reverse transition, tab-switch leave transition, plain glow home depth transition untested; monolith orb phone/battery cost untested (STATE: "depth transition into the assistant")
- 2026-10-26 — Mortgage sheet detail line dropped; Prem to say whether to keep (STATE: "attention sheet without nesting")
- 2026-10-25 — @bastion/monolith lacks camera-pose state, onSettled, Zod schema/registry/story, brand hex -> app tokens; Studio cube-rotation pacing fix paused (peak 1611 deg/s) (STATE: "Brand Studio, extraction", "paused")
- 2026-10-24 — Fractal agent "first pulse" ripple contradicts the calm art direction; monolith notch glow after deploy awaits Prem's call (STATE: "Fractal agents page", "calm motion")
- 2026-10-23 — Visual baselines touching cards/nav will diff, regenerate once look approved; ghost-button hover glass not applied; ghost buttons elsewhere keep inset shadows; small orange text below AA on light (STATE: "Inner-light glass", "Search in header")
- 2026-10-14 — iOS premultipliedAlpha orb fix and hidden keyboard accessory bar need a TestFlight device check (STATE: "iOS wrapper: orb colour fixed")
- 2026-10-11 — scenario 3 asset-trend-cards as a carousel needs a new wrapper node, awaiting Prem (STATE: "Scenario asset cards: horizontal carousel")
- 2026-10-11 — pillNavigation popover close/Escape test is a timing race, needs hardening (STATE: "List cards take Explore's Perps card style")
- 2026-10-09 — iOS wrapper: native speech (WKWebView lacks Web Speech), mic/speech plist strings, bundled fonts for offline/App Review not done; voice unverified on devices; echo into mic unmeasured (STATE: "iOS wrapper for TestFlight", "Voice triggers not recognised")
- 2026-10-09 — Recorded clips 06a/06b/06c were byte-identical at 2026-10-05, route-specific narration not audible (STATE: "Spoken send choices")
- 2026-10-09 — Stray scratch app/src/.stagger-check.mjs; keyword resolver claims vague queries ("weather" opens crypto movers) (STATE: "Voice triggers not recognised")
- 2026-09-12 — CLAUDE.md §10 questions never formally answered: Q2, Q4, Q5, Q6, Q11, Q12 (d3-hierarchy), Q13, Q14; Q1/Q9/Q10 answered only in practice (STATE: "Fork from Merlin")

---

## 2026-11-03 — Subtle cents (direct request)
- Decimals of the home balance and the account tiles are 62% size and `--ink-muted` (`MoneyText`, `theme/money.css`). Settings → "Subtle cents" (default on) turns it off via `data-subtle-cents="off"` on the root, as the safe-area switch does (`subtleCentsStore.ts`).
- Verified: tsc, vitest 207/207, build, token lint (only the two pre-existing offenders); browser: on 19.84px/muted, off 32px/inherit, no errors.
- Assumption: ".00" meant the cents of the home balance and the tiles; other amounts (transfer card, lists) are unchanged.

## 2026-11-03 — One main-line → subline gap (direct feedback)
- The home alert, the insights and the activity rows (HistoryItem) now space their main line and subline by `--shell-label-gap` (4px), as Explore's and the portfolio's AssetRow do. Alert: `.text` gap 2px → token; insights and history: Astryx Item stacks label/description with no gap, so the description (the content's second span) gets the token as top margin.
- Verified in Storybook: alert, insight, history and AssetRow all measure a 4px box gap (14/20 over 12/20). No unit test covers CSS spacing.

## 2026-11-04 — Home alert takes the chat route (direct feedback)
- Tapping "Mortgage due today" no longer sends the card travelling into the thread. It is asked as its matching suggestion (`useGlowHome.askAlert` → `ask`): the usual composer opening, the suggestion's line as the user's message, then the ordinary top-up flow. The alert still clears from the home once the top-up is sent (`TranscriptMessage.resolvesAlert`, read by `useAlertResolution`).
- Verified: tsc, vitest 207/207; Storybook run: user line shown, thinking + findings + question follow, Money → Confirm → "Done…", alert gone from the queue, no errors.
- Now unused, left in place pending a decision: `useGlowHome.expand`, `submitAlert`, `trackScenarioPush`, `ScenarioOpening`, the `fromAlert` flow variant, `theme/scenario-expand.css`.

## 2026-11-04 — Money cards take Explore's card shape (direct feedback)
- The Money page's contributing-balance cards (USD / USDT / USDC, `ContributingBalanceRow`) now have an Explore card's shape and size: 160 × 128 (`--explore-card-width`, its height set from `--explore-card-min-height` + 32), the 28px card radius, 16px inset; the logo (40px) in the top-left corner with the code beside it, the amount below. Was a wide row with the logo at the left and a two-line text block.
- Assumption: "logo top left > name on the right, currency below" read as code (USD) beside the logo and the amount ($1,024.11) below; the Earn card itself (logo, "22.66% APY", "on JUNO") is unchanged. Verified in Storybook: both cards 160 × 128, radius 28px, no errors; tsc and vitest pass.

## 2026-11-04 — Money page: titled total with eye, subtle cents, uncut carousel (direct feedback)
- New shared `BalanceTotal` (title, eye to hide every figure, hero figure with subtle cents): the Money page shows "Money total", the home "Total assets" (its inline copy moved into the component). The Money page's eye also masks the three balance cards (`ContributingBalanceRow isMasked`), whose amounts take subtle cents too.
- The balance-card track bleeds to the page's edges (`bleed.module.css` `.inline` + `--pane-inset` padding), so cards scroll off the screen edge instead of being cut at the content margin; the first card stays on the content edge and the last rests on it at the end of the scroll.
- Verified: tsc, vitest 207/207, token lint (two pre-existing offenders); Storybook: track spans the page's edges, last card's right edge one inset from it, title present, eye masks the figures, 4 cents spans, no errors. In Storybook the story's own 16px outer padding sits outside the page.

## 2026-11-05 — Home header: date line removed (direct request)
- `HomeGreeting` shows the greeting only ("Good morning, Prem"); the weekday/date line and its `.date` style are removed.
- Verified: tsc, vitest 207/207; Storybook home header shows the greeting, no date, no errors.

## 2026-11-05 — Theme switcher in Settings (direct request)
- Settings has a "Theme" control (Bastion / Aura / Pastel) above "Dark mode". Two axes: the palette (family) and the appearance (dark / light), resolved by `themeFor` (engine/appearance.ts) to a registered theme: Bastion → bastion / bastion-light, Aura → bastion-aura / bastion-aura-light, Pastel → bastion-aura (dark) / bastion-pastel (light). Pastel has no dark theme of its own, so its dark side is Aura, its documented dark counterpart (design-system.md).
- Default palette Bastion, so nothing changes until a user picks one; persisted with the appearance (`palette` in `bastion-appearance`). `?theme=` and the host message still set only dark/light.
- Verified: tsc, vitest 210/210 (3 new); real app on vite: Aura → bastion-aura, Pastel (dark) → bastion-aura, Pastel + Dark mode off → bastion-pastel, survives reload, no errors.
- Not offered: default, ops-dark, glass, glass-light, safe-one (inherited Merlin themes, §10 open question 11).

## 2026-11-05 — Safe-area padding: slightly more than off, and the cube follows it (direct feedback)
- The dock's bottom clearance no longer counts the full safe area twice: `--dock-safe-bottom` (shell.css) is half of `--shell-safe-area-bottom`, used by the dock's own padding, the pill row, `--dock-bottom-inset` and `--agent-dock-height`. Measured at the 34px preview inset: the + / cube slot stands 34px from the bottom with the switch on (was 68), 16px with it off; the side buttons 38 / 20. Other safe-area uses (sheets, composers, the page's own padding) are unchanged.
- The live cube now re-places when the switch changes (`DockCube` subscribes to `safeAreaPaddingStore`): the slot moves without resizing, which its ResizeObserver never saw. Placement is also scale-aware (`dockCubeTravel.ts`): Settings opens over a scaled home, and a placement from there had left the cube at a wrong height (99px) once the sheet closed.
- Verified: tsc, vitest 210/210, token lint (two pre-existing offenders); real app on vite: switch on cube 34 = + slot 34, switch off through Settings cube 16 = + slot 16, no errors.
- Assumption: "slightly larger" read as about +18px over off (34 vs 16), not the former +52.

## 2026-11-05 — Opening the chat no longer raises the keyboard (direct feedback)
- `useMobileFrame`: opening the composer does not focus its input any more (that raised the keyboard on phones); only tapping the field does. Coming back from the voice conversation still returns focus to its button.
- Verified in Storybook (6007): opening via the cube leaves focus on "Open assistant", via the mortgage alert on the page; tapping the field focuses "Message input". tsc, vitest 210/210.
- Specs that asserted the old behaviour now assert `not.toBeFocused()` at open (dockCube, mobileShell, monolithNavigation). Run against 6007 the three files still fail 17 tests, none on those lines: the failures are missing "Pill navigation" landmarks, timeouts and screenshot waits in specs written for other stories (several were failing before this change, per earlier entries); not triaged here.

## 2026-11-05 — The promotion moves under the account cards (direct request)
- `CalmHomePage.tsx`: the promo carousel now sits directly after the Money / Investments cards, before the attention section (alert and insights). The spacing that tied the cards to the alert moved with it, onto `.promo` (`CalmHomePage.module.css`), so the promotion-to-alert gap is unchanged in value; the cards-to-promotion gap is the root's section gap (28px).
- Not verified visually or by test: tsc was run but its exit status was not captured; no screenshot or spec run for this change.
- Addendum: `tsc --noEmit` on app/ exits 0 after this change.

## 2026-11-05 — Promotion cards take the balance cards' shape; no dots (direct request)
- `PromoCardFull.module.css`: the framed card (`.root`, also the hero variant) now uses the balance cards' raised surface: `--list-card-radius`, `--list-card-fill-raised`, `--card-rim`, `--card-light`, `--list-card-backdrop`. Its `panelFlat` class is dropped in `PromoCardFull.tsx`.
- `PromoCarousel.module.css`: the `card` variant hides its dots, as `bleed` and `edge` already did. The dot markup and its observer in `PromoCarousel.tsx` are now unused by every variant; removing them is a follow-up, not done here.
- Shared component: `AssetsHomePage` also renders `HomePromos` and takes the same change.
- Verified: tsc exit 0, vitest 210/210, `pnpm lint:tokens` fails only on the two pre-existing offenders (PillNavigation.module.css:142, Sheet.module.css:22). No visual check was run.

## 2026-11-05 — Promotion banner: square patches in the bottom corners (direct feedback)
- Cause: the carousel's scroll track clips what overflows it, so the card's outer shadow (`--card-light`) was cut in a straight line at the card's bottom edge, leaving shadow in the rounded corners. Fix: `PromoCarousel.module.css`, `card` variant: the track gets `--carousel-shadow-room` as block padding, returned by an equal negative margin (as the `edge` variant does). Not sideways: room there shows the next slide beside the card (tried, reverted); the shadow is still cut faintly at the card's left and right edges.
- Checked in the real app (Chromium, pastel): the banner's corners are clean, layout unchanged. Same patches did not reproduce on the Investments card in Chromium or Playwright WebKit (Storybook and app); the report was from a device/desktop capture, so that one is unresolved.

## 2026-11-09 — Brand Studio: Export & import settings (direct request)
- Added `Import settings` and `Export settings` buttons to the Brand Studio header (`brand-studio/src/ui/ExportControls.tsx`, `brand-studio/src/ui/overlay.module.css`) alongside `Export PNG` and `Export SVG`.
- New `brand-studio/src/state/settingsFile.ts` serialises and restores the full studio snapshot (`page`, `preset`, `appearance`, `variant`, `material`, `intelligence`, `camera`, `assembly`, `cube`, `fractal`) as formatted JSON (`bastion-{page}[-{variant}]-{appearance}-settings-{timestamp}.json`), with strict runtime validation and support for partial snapshots.
- `studioStore.ts` (`applySettings`) and `assemblyStore.ts` (`set`) gain batch update actions so importing settings applies cleanly across pages without profile-switch resets clobbering tuned values.
- Gates: `pnpm --filter brand-studio build` (`tsc -b && vite build`), `pnpm test`, `pnpm --filter @bastion/monolith test` (179/179).

## 2026-11-09 — Confirmation route: chevrons only while sending, rings released from the checkmark afterwards (direct feedback)
- `PaymentCard.tsx` / `PaymentCard.module.css` and `SendingScreen.module.css` (`theme/sending.css`): removed the expanding ripple rings from the pending/processing state so only the chevrons animate between the avatars; on confirmation (`isSuccess` / `data-phase='success'`), the three rings render in `--send-ripple-color-done` and release outward from the checkmark after it draws (`--send-ripple-delay: calc(var(--send-check-delay) + var(--send-check-duration))`, staggered by one-third of `--send-ripple-period`).
- Updated `tests/visual/sendMoneyCopyMotion.spec.ts` to assert no ripples in pending and route-fitting ripples on confirmation.

## 2026-11-09 — Navigation menu active item: slight accent tint (direct feedback)
- `theme/pill-navigation.css`, `MonolithNavMenu.module.css`, `PillNavigation.module.css`: added `--pill-menu-active-fill: color-mix(in oklab, var(--accent-signal) 18%, var(--surface-selected))` so the active menu item (`[aria-current='page']`) carries a slight warm accent tint instead of plain grey (`--surface-selected`), and in stack mode `.circle` retains its glass sheen and picks up `--glass-edge-accent` on its border box.


## 2026-11-09 — Asset detail page chart glow: reduced intensity and tied to line-draw animation (direct feedback)
- `AssetPriceChart.tsx`: passed `quiet` to `<TrendChart>` so `TrendChart`'s built-in `glowStyles.bottom` pseudo-element does not double up with `AssetDetailPage`'s `.chartGlow` and the SVG area gradient.
- `AssetDetailPage.module.css`: reduced `.chartGlow` spread (`inset: -40% -25% -30%`, was `-60% -35% -40%`) and halved its opacity (`calc(var(--tint-subtle) / 2)`), anchored at `transform-origin: 0% 50%` with `@keyframes asset-chart-glow` (`opacity: 0; scale: .6 .85` → rest over `var(--motion-chart-reveal-duration)` with a `var(--duration-200)` delay and `backwards` fill) so the glow stays hidden until the chart begins drawing and blooms outward from the left with the line.

## 2026-11-09 — Confirmation: the card lights up for a moment as the rings release (direct feedback)
- `PaymentCard.module.css`: on success the route's `::before` is a green radial glow (`--send-glow-done`, sized `--send-surface-glow-size` = 2 × `--send-ripple-size`) that expands from the check over the card surface and fades out, played once (`payment-card-glow`, `--send-ripple-period` from `--send-ripple-delay`, the same moment as the first ring); clipped by the card's rounded edge. The check's own halo flares at the same time (`payment-mark-flare` → `--send-mark-glow-flare`, then back to `--send-mark-glow`). Reduced motion: no glow, no flare.
- `theme/sending.css`: new `--send-surface-glow-size`, `--send-mark-glow-flare`. SendingScreen (fullscreen) untouched.
- Gates: tsc exit 0; token lint only the two pre-existing offenders. Not checked visually.

## 2026-11-09 — Home trend: a visible draw, its glow swept in with it (direct feedback)
- The draw already existed (clip-path wipe) but read as a fade: on `--ease-float` (expo-out) ~60% of the line appeared in the first tenth of the 1.6s, mostly under the line's own 35% left fade. `theme/home-landing.css`: `--home-landing-draw-ease` → `--ease-swell` (even run, soft ends).
- `TotalTrend.module.css`: the glow no longer just fades up uniformly; a soft-edged mask (`linear-gradient` 40–60%, `mask-size: 200%`) sweeps left → right on the line's clock and curve (`trend-light`: opacity 0 + `mask-position: 80%` → rest `-25%`), so the light only exists where the line has reached. Reduced motion: static, fully shown.
- Gates: token lint only the two pre-existing offenders. Not checked visually (no Storybook running).

## 2026-11-09 — Home trend draw: the real cause (direct feedback: "still not draws")
- Measured in Chromium on the app (paused Web Animations): `@keyframes trend-draw { from { clip-path: inset(0 100% 0 0) } }` animated toward the base `clip-path: none`, and inset → none does not interpolate — it stayed fully clipped until the midpoint and then popped in whole. The ease change in the previous entry was not the cause.
- `TotalTrend.module.css` now runs one registered number, `--trend-reveal` (`@property`, initial 1), 0 → 1 on `.root` (`--home-landing-draw-duration` / `-ease`, `--trend-draw-delay`). The line's clip is always an inset computed from it (block/start sides out at −50% so the round caps are never cut, end −2% at rest); the glow's mask edge (`--trend-glow-edge`) follows the line's tip over the first 90% (the line spans 32–72% of the glow box), then sweeps clear, and its opacity scales with it. Line and glow cannot drift apart.
- Verified (app on vite, Chromium, paused at 0/400/800/1200/1700ms): reveal 0 → .04 → .34 → .88 → 1, clip and mask follow; screenshots: at 800ms a partly drawn line with no glow yet, at rest full line and glow. Token lint: only the two pre-existing offenders.

## 2026-11-10 — Money, Investments and mortgage glows: smaller, subtler, bottom-left only (direct feedback)
- `BalanceCategoryCard.module.css` (Money/Investments, up and down) and `AttentionCard.module.css` (mortgage due and the other kinds): `--glow-strength` `--tint-strong` → `--tint-medium`, to the top-up card's weight; the `::after` haze moved from a centred 80 % band to the bottom-left corner (balance tiles `left -15% width 60%`, attention card `left -10% width 40%`, both `height 55% bottom -25%`), so the right side and top right keep the card's own colour.
- Gates: token lint only the two pre-existing offenders. Not checked visually.

## 2026-11-12 — Monolith: stone grain with relief, shaded edge bevel, opened cuts drawn as light traces (direct feedback)
- Grain: the old grain was one hash at `grainScale` cells per unit (sub-pixel at 1400–2400, ±1.5 % albedo), so the body read as flat plastic. New `monolith/material/stoneSurface.ts`: three noise bands at fractions of `grainScale` (1/8, ~1/24, ~1/125), each faded out before its cells reach a pixel (no shimmer on the small app orb), driving albedo, roughness and a real normal relief (height differenced across the pixel, as three's bump mapping). `grainScale`'s meaning shifts: its finest band is an eighth of the value; saved settings keep working.
- Bevel: shading-only (`uBevel`, `EDGE_BEVEL` 0.014 in `fractal/geometry/bevel.ts`): skin normals round toward the neighbouring face within that width of a cube edge, silhouette unchanged. On for the Monolith when the corner radius is 0; off with rounded corners and on the fractal/cube pages (their pieces are not the ±1 cube).
- Opened cuts (`innerWallLight.ts`): the steady inner-wall fill drops to 2 % as a piece opens; what remains is hairline traces parallel to the face outline (`WALL_TRACES`) with a pulse travelling inward, still under the Inner surface glow control. Closed look unchanged.
- `brand-studio/src/material-check.tsx`: `?inner=<0–1>` sets the inner-wall glow, so the opened faces are checkable on the validation page.
- Gates: monolith typecheck + tests, brand-studio build. Looked at once in Chromium (material-check, dark, closed and `open`): no shader errors, grain/bevel/traces present. Not checked on a real iPhone (derivative-based relief and `fwidth` lines are new there) nor in the light appearance.
- Review notes, not changed: `Monolith.tsx` applies materials both in an effect and every frame (the effect is redundant); `toBufferGeometry.ts` carries a stale "Flat-shaded triangles" doc line above the real one; `ceramicShader.ts` sits at 196 lines, its next addition needs a split.

## 2026-11-12 — Monolith: the new surface and trace look is the default (direct request)
- `monolith/src/settings.ts`: `DEFAULT_MATERIAL.innerWallGlow` 0 → 0.6, so an opened monolith shows the light traces without a state or host setting it. Grain and the edge bevel were already on by default (grain at the default Texture amount 0.5; bevel whenever corners are square). The app orb states set their own value (0.59–0.62) and are unchanged.
- Gates: monolith typecheck + tests, brand-studio build. Not looked at again.

## 2026-11-12 — Monolith: honed stone, states that differ by behaviour, notify, reduced motion, calmer assembly, Studio panel (direct feedback, two pasted critiques)
- Stone (`material/stoneSurface.ts`, rewritten): the first pass was one even layer of embossed bumps (read as leatherette). Now tone and sheen at several scales: cloudy mottling per face, a few smoother patches, finer grain (bands at 1/4 and ~1/11 of `grainScale`) with relief cut from 0.7 to 0.1, sparse clustered pits, and the shaded bevel wearing lighter with the odd chip. `PALETTE.graphite` `#22252A` → `#262524` (warm neutral, was blue-leaning). Not done: formwork/panel lines (they compete with the seams), scanned textures (would need assets), lighting changes.
- States differ by behaviour (`intelligence/styles.ts` MODES gain `level`, `breath`, `breathSeconds`; `field.glow` multiplies `uGlow`): dormant = still even ember (no hotspot, no travel); awakening = full even light, 3.5 s breath, low halo; thinking = medium base with sharp points travelling the seams (~1.4 s loop), no body light or surface veil. Random impulses are off in every mode. `appCubeStates.ts` light channels rewritten to match; `halo` is now a per-state light channel (0.3 / 0.12 / 0.3, was 0.46 for all). The old "awakening is halfway between rest and thinking" rule is retired, with its test.
- Notify: `BastionMonolithHandle.notify()` runs one front from the core through every seam in 0.7 s, over whatever state is active; strength follows the `impulse` setting. Not wired into the app (no trigger source chosen), and "stay slightly brighter while unread" is not built.
- Reduced motion: new `reducedMotion` prop (defaults to the system setting, `useReducedMotion.ts`): clocks, breath and auto-rotation stop; a notification becomes a brightness step.
- Assembly: separation 0.24 → 0.16, tilt 0.04 → 0.012 rad, stagger 0.07 → 0.12; the formation no longer makes a full turn while apart — it eases 18° aside and back.
- Studio: switching state loads only that state's light channels (`monolithOrbLightForMode`), so cut width, corners and surface keep their tuned values; "Reset light" still restores the whole calibrated state. Modes are labelled Present / Listening / Thinking; "Play notification" button; secondary sliders sit under collapsed "Advanced light" / "Advanced surface", optics groups start collapsed. "Impulse strength" is now "Notification strength".
- Gates: monolith typecheck + 188 tests, brand-studio build, app `monolithOrbStates.test.ts`. Looked at once in Chromium (material-check, dark, closed + open): no shader errors. NOT seen: the three states in motion, the notify sweep, the Studio panel, light appearance, the app orb at nav size, a real iPhone. A headless capture of the Studio page timed out, so those need eyes in the browser.

## 2026-11-12 — Monolith: five states, three moments, thinnest seam by default, Studio advanced sections really collapsed (direct feedback)
- Correction to the previous entry: Astryx `Collapsible` defaults to open, so the "Advanced" sections were not collapsed. They now pass `defaultIsOpen={false}` (Advanced surface, Advanced light, Material optics, Travelling seam light). Activity, Notification strength and Pause moved into Advanced light.
- States (`IntelligenceMode`, labels in `MODE_LABELS`): dormant = Present, **attention** (new: Present's ember plus a brief beacon every 5 s, for something unread), awakening = Listening, thinking = Thinking, **responding** (new: even seams, fronts of light leaving the core every 1.5 s). `ModeCharacter` now carries `level`, `swell`/`swellFocus`/`swellSeconds` (replaces `breath`) and `ripple`/`rippleSeconds`; the driver integrates their phases so a change of state never jumps. Orb states gain `attention`/`responding` (+`Light`); `MonolithOrbMood` gains both.
- Moments (`intelligence/moments.ts`, `BastionMonolithHandle.play(moment)` replaces `notify()`): `tap` (0.4 s lift, press feedback), `notify` (0.7 s front outward), `done` (1.2 s front gathering inward, then a held beat). Reduced motion turns notify/done into a brightness step.
- Seams: `MIN_CUT_WIDTH` 0.012 is the default cut width in `DEFAULT_MATERIAL` (was 0.034) and in the calibrated cube states (was 0.07) — so the app orb's seams are thinner too.
- Studio: State is a dropdown of the five; a Tap / Notify / Done row plays the moments.
- Gates: monolith typecheck + 191 tests, brand-studio build, app `monolithOrbStates.test.ts`. Studio panel looked at once (layout as intended). NOT seen: any state or moment in motion, the thin seam on the app orb at nav size. Not wired: the app still maps only rest/landing/working and calls no moment. Visual baselines under `tests/visual/` that include the cube (dockCube*, materials, chatCubeAssembly, monolithNavigation) are stale after today's changes and were not regenerated.

## 2026-11-12 — Thinking state: signals on the seams, not flares (direct feedback, pasted critique)
- Travelling seam light redrawn (`material/seamLight.ts`): each concentration is a point with a sharp leading edge and a short tail (`head` 0.04 / `tail` 0.22 of the distance between points, shortened by Hotspot focus), all running the same way through the cube. The counter-running secondary wave is removed; points sit closer together (`frequency` 3.1 → 4.4). This applies to every state and family that uses travelling light, not only Thinking.
- Points stay on the seams: the skin beside a seam receives only 12 % of a point's light (`skinPoints`, `bsOpeningLight(p, points)`), so the faces and the sideways glow no longer flare as a point passes.
- Thinking (`MODES.thinking`, `THINKING_LIGHT`): no motes, no surface veil; spill 0.04 → 0.02, halo 0.3 → 0.1 (removes the haze thrown past the right edge), hotspot focus 3 → 2.
- `brand-studio/src/material-check.tsx`: `?orb=<rest|attention|landing|working|responding>` shows a calibrated app state on the validation page.
- Gates: monolith typecheck + 192 tests, brand-studio build. Looked at in Chromium (material-check `orb=working`, dark, two moments): dark faces, no haze, small white points with short tails on the seams. Stills only — travel direction and the ~1.4 s loop are not confirmed in motion; at navigation size the points may fall under a pixel.

## 2026-11-12 — Stone texture: smaller clouds, screen-following grain, pits that actually show, light on the side faces (direct feedback, pasted critique)
- Clouding (`stoneSurface.ts`): three overlapping octaves, the largest about a tenth of a face (was about a third), tone 0.22 → 0.1; the polished patches shrink with it.
- Grain: no longer fixed object-space bands that fade out below a pixel (so nothing was left on top of the mottling). It now follows the screen — two blended octaves kept at ~0.45 cells per pixel, part soft noise and part crisp speckle, capped at a quarter of `grainScale` — so there is always a very fine grain, at Studio size and at navigation size.
- Pits: found a real defect — the cube's faces sit at whole coordinates, exactly on the pit-cell boundaries, so no pit ever intersected a face. Cells are now sampled half a cell off, in two sizes (46 and 19 per unit), clustered.
- Mapping: everything is sampled in the object's 3D space (nothing is projected), so there is no stretching and no repeat between faces; stated in the file, nothing to fix.
- Side faces (`scene/appearance.ts`, `StudioLighting.tsx`): they measured the same brightness as the ground (≈17/255) — the body's albedo is very dark and 59 % translucent. Dark appearance only: new `rake` light 5 from low in front (`[3, 1.5, 7]`), `fill` 0.7 → 3.6. Measured from the capture: ground 17, top ≈41, sides ≈25. Light appearance unchanged (`rake` 0).
- Gates: monolith typecheck + 193 tests, brand-studio build. Looked at in Chromium (material-check `orb=rest`, dark): grain and pits on top and left faces, clouding subtle. NOT seen: light appearance, app orb at nav size, real iPhone; the screen-following grain has not been watched while the cube turns (possible faint shimmer).

## 2026-11-12 — Verification pass over every state; stone toned down on the pale body ("continue")
- Rendered all five orb states in dark and three in light on the validation page (`?orb=`). Dark: the five read as separate levels (rest < attention < landing ≈ responding, working with points). Stills only.
- Defect found in light: the stone layers were applied at full strength to the frosted-glass body — pits read as dark specks (terrazzo), grain as lumps. `stoneSurface.ts`: on a pale ground the texture keeps 30 % (`paleShare`) and the pits 15 % (`palePits`), for tone, sheen and relief. Re-captured: clean frosted body.
- Open, for a decision: in light the 0.012 seam is a faint hairline at rest — thinnest-by-default may be too thin on the pale ground.
- Gates: monolith typecheck + 193 tests (three fractal tests timed out once while headless captures were loading the machine; green on an idle rerun), brand-studio build. Nav-size capture failed twice (headless screenshot timeout) — still unseen, as are moments and motion.

## 2026-11-14 — Three black metal families beside the stone: Black Carbon, Black Chrome, Full Black Chrome (direct request, ten reference images)
- Analysis: the stone cube reads through diffuse colour and texture (rough non-metal, barely reflects the studio); every reference reads through reflection (metal, roughness 0.04–0.4, bright strips against black). The gap was material and studio, not WebGL: opaque metal is one environment lookup per pixel. Blender only adds inter-reflection, seam contact shadow and geometric bevels, as stills.
- `scene/materialFamilies.ts`: families `carbon` (metal 0.85, roughness ≈0.43, satin coat 0.35, 15 % stone texture), `blackChrome` (metal 1, ≈0.20, no texture), `fullChrome` (metal 1, ≈0.04, no texture); `isMetalMaterial`, `familyTexture`; `FamilyFinish.metalness` (the 0.02 satin trace moved here from `applySurface.ts`). `brand/palette.ts`: `carbon`, `blackChrome`, `fullChrome`. Stone (`current`) untouched.
- `scene/StudioLighting.tsx`: metals get `METAL_STRIPS` (six narrow softboxes) and a 512 environment (256 otherwise). `frameUniforms.ts`: texture share per family; body light forced to 0 on metals (opaque).
- Learning: the environment is at infinity, so a flat face mirrors only ≈12° of it. The camera looks down, so the two side faces mirror below the horizon; a strip 10° off the mirror direction never appeared, and a 1.4-wide strip turned a whole face white. Aim by direction from the origin, keep strips ≈0.5 wide.
- Gates: monolith typecheck + 213 tests (one unrelated fractal test timed out once on a loaded first run; green on rerun), brand-studio and app typecheck. Looked at in Chromium three times (material-check, dark, all four families side by side; last capture is the shipped values). NOT seen: light appearance (a pale room will turn black chrome silver), the cube turning, navigation size, real iPhone, the app orb. Open for Prem's eye: orange haze beside the seams on mirror chrome; the two side bands meet symmetrically at the front edge; a faint ripple at the foot of the mirror band.

## 2026-11-14 — Offline render pipeline in Blender for marketing stills ("first let's do blender… once creatively approved we'll get webgl close")
- Decision (Prem): ultra close-up marketing renders are made in Blender (Cycles); the live WebGL cube is brought close to the approved look afterwards. WebGL defects named by Prem and still open: screen-following grain looks cheap up close, dotted/blinking edges (shading-only bevel + mirror), blocky reflections (512 environment texture).
- `monolith/src/export/blenderCubes.ts` + `monolith/blender/exportCube.ts`, `pnpm blender:export` → `monolith/blender/cubes.json`: all five seam layouts as convex cells, sharp-edged, from the same `buildMonolith` the app uses. Uses the transitive `esbuild` binary (no new dependency).
- `monolith/blender/` (inside the approved `monolith/` package): `cube.py` (unite cells, merge coplanar, real 0.006 bevel, emissive core recessed 0.03 behind the faces so seams are lit slots), `materials.py` (concrete, carbon, blackChrome, fullChrome, iridescent thin-film chrome, glass), `stage.py` (floor none/mirror/gloss/satin, optional walls, six area lights, cameras app/hero/edge/seam), `scene.py` (CLI, Cycles on Metal, bloom, `--save` .blend). Blender 5.2.3; a 1600×2000, 256-sample still takes about 10–30 s on the M3 Max.
- Learnings: a boolean union leaves an empty material slot, and faces on it render default grey (looked like broken normals; normals measured correct). Area-light watts needed ÷30 from a first guess. In a ray-traced room the side faces of a cube seen from a low camera mirror the floor and whatever stands on it: strips are placed by mirroring the camera in each face.
- Gates: monolith typecheck. No automated verification exists for the Blender scripts; checked by rendering and looking at contact sheets (three rounds). State of the looks: blackChrome, fullChrome, iridescent and the two close-ups (edge, seam) are ready for creative review. NOT right yet: concrete and carbon are under-lit (near black, hard to tell apart); glass shows the light core as a flat orange block. No dispersion ("refraction colour") in glass: Blender's Principled shader has no dispersion input. Open for Prem's eye: the hard white floor band at the horizon.

## 2026-11-14 — STATE.md cap, archive and DECISIONS.md (direct request: "write archiving mechanism and cap mechanism", "archive it")
- STATE.md had reached 1,826 lines / 470 KB and is read at every session start. Prem approved archiving: this is the approved deviation from "never rewrite history" — entries move verbatim to STATE.archive.md, none are edited.
- `state-archive.mjs` (repo root): `pnpm state:check` fails over 400 lines / 70 KB and is the first step of `pnpm verify`; `pnpm state:archive` moves the oldest dated entries until under 250 lines / 45 KB, keeps at least 8, and verifies the two files reassemble to the original.
- DECISIONS.md (new): key decisions still in force, extracted from the full history by a Sonnet agent, one line each. Open items were extracted the same way into the header block above; 21 lower-value ones were left in the archive only.
- Not verified line by line by a human: DECISIONS.md and the open-items block are a model's reading of the log. Lines marked "verify" or "approval not recorded" there are open for Prem.
