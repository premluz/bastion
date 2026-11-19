# Bastion — brand and the Bastion cube

Written from what was said in design sessions and what the code in `monolith/` does on 2026-11-14. Where something is a decision rather than a fact it says so; the last section lists what is still open.

## 1. The brand

**What Bastion is.** A simulated crypto-wallet app with an AI trading assistant. Everything in the prototype (balances, prices, transactions) is simulated; nothing moves real money.

**What the mark stands for.** Safety, precision, intelligence — "the future of finance symbol". The cube is the logo and the app's face for the intelligence: the user taps it, and it listens and responds.

**Personality.** Calm, deliberate, exact. Nothing chaotic, nothing excitable. Motion is slow and has a reason; a state is recognised by what the object *does*, not only by how bright it is.

**Say / avoid.**

| Is | Is not |
| --- | --- |
| A precision-machined object with light inside it | A glowing orange lump or "hot" material |
| Honed stone, cut with hairline seams | Textured plastic, leatherette, a die |
| Signals travelling through it | Lens flares, camera glare, smudges |
| One slow movement at a time | Busy, bouncing, full-turn spins |

**Colour.**

| Token | Value | Use |
| --- | --- | --- |
| Signal | `#FF8A29` | The light the cube emits; the brand accent |
| Graphite | `#262524` | The cube's body in dark (warm neutral; was blue-leaning `#22252A`) |
| Ground, dark | `#101113` | Page background behind the cube |
| Ground, light | `#F7F6F3` | Page background in light |
| Ceramic / glass | `#DFE0DD` / `#E8EAEF` | Light-mode bodies |

Source of truth: `monolith/src/brand/palette.ts`. The app can pass its own accent to the cube (`accent` prop) when a theme is not orange; the app currently ships a cobalt theme (`theme.bastion-cobalt.css`). Whether cobalt is a brand colour or a theme experiment has not been decided (see §5).

**Surface language.** Stone, not plastic. Variation comes from tone and sheen (soft clouding, a few smoother patches, very fine grain, a scatter of small pits), never from an even embossed bump layer. Grain is tiny relative to the cube so it reads as monumental. A shaded micro-bevel on the edges, slightly lighter, with the odd chip.

## 2. The cube

A cube cut by a few hairline seams into pieces that fit exactly. Light lives inside the cuts. It is a real-time WebGL component (`@bastion/monolith`, React + three.js), used in the app's navigation (the assistant button) and in Brand Studio.

**Composition.** Five seam layouts exist: `step-angle` (default), `angular-slide-a`, `angular-slide-b`, `double-straight`, `chevron-slip`. Guidance so far: fewer seams is stronger — "the two-seam version was the strongest", and a rectangle plus several extra lines gets busy. The default is the step-angle layout: a horizontal cut, a slanted cut and a small rectangle on the top face.

**Seams.** Default width is the thinnest (0.012 model units; the cube spans 2). A hairline reads as precision. Open question: on the pale ground this may be too faint.

**Body.** Dark: graphite stone, nearly opaque. Light: frosted glass (the stone layers are deliberately toned to about 30%, pits to 15%, so it stays a clean frosted body). Other material families exist for exploration: Ivory Ceramic, Frosted Glass, Opal Pearl, Obsidian/amber, Prismatic/spectral.

**Black metal bodies (added 2026-11-14, exploration, not yet chosen over stone).** Three families that read through reflection instead of texture, so each brings its own studio (soft panels with wide falloffs against a dark room, baked to `src/scene/studio.hdr` by `pnpm studio:bake`) and drops the stone's pits and clouding. They are meant to be shown with real rounded edges at radius 0.05 (cube spans 2): the edge catches a soft highlight and stays crisp, where the square silhouette's shaded bevel shimmers:

| Family | Reads as | Roughness | Metal | Stone texture kept |
| --- | --- | --- | --- | --- |
| Black Carbon (`carbon`) | Satin black, broad soft gradients, thin satin coat | about 0.43 | 0.85 | 15% (a trace of grain) |
| Black Chrome (`blackChrome`) | Dark gunmetal, a gradient per face, bright bevel lines | about 0.20 | 1 | none |
| Full Black Chrome (`fullChrome`) | Mirror: the faces show the strip lights against black | about 0.04 | 1 | none |

A flat face mirrors one small patch of the room (about 12° of it), so each studio panel is a soft ramp crossing that patch: every face gets a gradient, never a hard band, and the rounded edges sweep the brighter regions between. Body light is off on these: metal is opaque.

**Lighting.** Soft, low, raking light so texture shows on all three faces; head-on light flattens it. In dark the side faces get a low front light plus fill so they do not read as black voids.

## 3. States

Each state differs by behaviour, so they stay distinct at navigation size where brightness alone is hard to tell apart. Light levels and motion are in `monolith/src/appCubeStates.ts` and `intelligence/styles.ts`.

| State | Meaning | Behaviour |
| --- | --- | --- |
| **Present** | Idle, waiting | Dim, even ember. No motion. Static. |
| **Attention** | Something is unread | Present's ember plus a brief, slow beacon about every 5 s. |
| **Listening** | The user is speaking to it | Full, even seam light, a slow 3.5 s breath. No halo. |
| **Thinking** | Working on a request | Medium base; small sharp points with short tails travel along the seams in one direction (about a 1.4 s loop). Dark faces, no haze. |
| **Responding** | The answer is coming out | Even seams, with fronts of light leaving the core every ~1.5 s. |

Rules that apply to all of them: never blink the whole cube (a full flash reads as an error); points sit exactly on the seams; the face beside a seam stays dark.

**Moments.** One-shot events played over the current state (`play(moment)` on the component handle):

- **Tap** — a quick lift, press feedback (0.4 s).
- **Notify** — one front of light from the core through every seam, once (0.7 s). Starts at one origin and reaches every seam end.
- **Done** — light gathers back into the core and holds a beat (1.2 s), so the user sees the work finish.

**Reduced motion.** Honours the system setting (or the `reducedMotion` prop): nothing travels, breathes or turns; states are steps in brightness, and a moment is a single brightness step.

## 4. Assembly

Used when the cube forms or re-forms (e.g. the assistant opening). Calm and deliberate: pieces withdraw a short, straight distance and barely tilt, then seat one after another from the bottom up; while apart the formation eases about 18° aside and back, and arrives facing as it started. Light comes up with the structure, never as a flash. Opened cut faces show hairline light traces with a slow pulse travelling inward, not a solid orange slab. Assembly is a pure function of progress 0–1, so it can be scrubbed and reversed.

## 5. Open questions

- Is cobalt a brand colour, or only an app theme? The cube takes any accent but the brand palette is orange.
- Is the 0.012 seam too thin in light mode and at navigation size?
- What triggers each state and moment in the app (the app still maps only Present, Listening, Thinking; nothing calls Tap/Notify/Done)? Attention's "stay slightly brighter while unread" is not built.
- Formwork or panel lines on the faces were suggested; held back because they compete with the seams.
- A scanned stone texture (needs assets) was suggested as the long-term route; the current stone is procedural.
- Black metals, radius: 0.05 is a recommendation checked on one still; Brand Studio and the app still default to 0, so it must be set by hand. With rounded edges the faces of separate pieces pick up slightly different reflections (the rounding smooths shading into the faces): keep as a deliberate crown, or remove?
- Black metals: checked only as a still, in dark, at Brand Studio size. Open: the orange haze beside the seams on mirror chrome, how the bands move when the cube turns, the light appearance (a pale room turns black chrome silver), and navigation size.
- Not yet checked: the states in motion, the cube at navigation size, a real iPhone, and the light appearance of the new states.
