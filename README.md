<p align="center">
  <sub><strong>FINAL PROJECT DIGITAL ARTIFACT · TECHNICAL &amp; ARCHITECTURAL REFERENCE MANUAL</strong></sub>
</p>

<h1 align="center">Returns</h1>

<p align="center">
  <em>Complete Implementation Documentation for an Interactive 3D Literary Storybook — Parametric Polyhedral Modeling, Custom WebGL2 Shaders, Multi-Pass Post-Processing, Procedural Web Audio Synthesis, and Hybrid 2D/3D DOM Architecture</em>
</p>

<p align="center">
  <code>Three.js 0.187.0</code> ·
  <code>GSAP 3.15.1</code> ·
  <code>WebGL2 / Custom GLSL</code> ·
  <code>Sculta 0.4.7 CAD/GLB</code> ·
  <code>Web Audio API</code> ·
  <code>esbuild 0.28.2</code> ·
  <code>Offline file:// Ready</code>
</p>

<p align="center">
  <img src="docs/images/shot0-dorm.jpg" alt="Scene 1 · Christmas Eve Dormitory Diorama" width="100%" />
  <br />
  <sub><strong>Scene 1 · Christmas Eve Dormitory Diorama</strong> — L-corner cutaway dorm with left-wall posters &amp; shelf, open bedside nightstand, window study desk, bump-mapped surface textures, and depth-of-field bokeh (<code>1280 × 720 · High Quality</code>).</sub>
</p>

<table>
  <thead>
    <tr>
      <th align="center" width="25%">16 / 99</th>
      <th align="center" width="25%">33</th>
      <th align="center" width="25%">100%</th>
      <th align="center" width="25%">5.81 MB</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><sub>Parametric Sculta <code>.glb</code> assemblies &amp; watertight named mesh parts</sub></td>
      <td align="center"><sub>Compiled WebGL2 GLSL shader programs (materials, prints, Polaroids &amp; post)</sub></td>
      <td align="center"><sub>Procedural Web Audio soundtrack &amp; foley (zero external audio files)</sub></td>
      <td align="center"><sub>Self-contained static <code>dist/</code> bundle with synchronous binary assets</sub></td>
    </tr>
  </tbody>
</table>

<table>
  <thead>
    <tr>
      <th align="left" width="34%">Project Team</th>
      <th align="left" width="30%">Development &amp; Implementation</th>
      <th align="left" width="36%">Artifact &amp; Documentation</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top">
        Kiershey A. Ali<br />
        Janna Wayne B. Cristino<br />
        Mohammad Shaquelle D. Marmay<br />
        Julmar M. Dimasindel
      </td>
      <td valign="top">
        <strong>Kent Alexis T. Alia</strong><br />
        3D Engineering, Shaders, Audio &amp; Interactive Architecture
      </td>
      <td valign="top">
        <strong>Final Project Digital Artifact</strong><br />
        Standalone Web Fiction (<code>file://</code> &amp; HTTPS)<br />
        9 Scenes · 5 Exchanges · <a href="./Returns_Technical_Documentation.pdf"><code>Returns_Technical_Documentation.pdf</code></a>
      </td>
    </tr>
  </tbody>
</table>

---

## Table of Contents

<table>
  <tbody>
    <tr>
      <td width="50%"><strong><code>01</code></strong> <a href="#01-concept-narrative-to-visual-mapping--design-goals">Concept, Narrative-to-Visual Mapping &amp; Design Goals</a></td>
      <td width="50%"><strong><code>06</code></strong> <a href="#06-scene-choreography-interactive-props--gpu-simulation">Scene Choreography, Interactive Props &amp; GPU Simulation</a></td>
    </tr>
    <tr>
      <td><strong><code>02</code></strong> <a href="#02-repository-layout--complete-module-inventory">Repository Layout &amp; Complete Module Inventory</a></td>
      <td><strong><code>07</code></strong> <a href="#07-cinematic-camera-rig--multi-pass-post-processing">Cinematic Camera Rig &amp; Multi-Pass Post-Processing</a></td>
    </tr>
    <tr>
      <td><strong><code>03</code></strong> <a href="#03-state-machine-signals-timing--story-data-schema">State Machine, Signals, Timing &amp; Story Data Schema</a></td>
      <td><strong><code>08</code></strong> <a href="#08-procedural-web-audio-synthesis--foley-graph">Procedural Web Audio Synthesis &amp; Foley Graph</a></td>
    </tr>
    <tr>
      <td><strong><code>04</code></strong> <a href="#04-parametric-3d-modeling-sculta--synchronous-glb-loader">Parametric 3D Modeling (Sculta) &amp; Synchronous GLB Loader</a></td>
      <td><strong><code>09</code></strong> <a href="#09-hybrid-2d-storybook-ui-accessibility--css-system">Hybrid 2D Storybook UI, Accessibility &amp; CSS System</a></td>
    </tr>
    <tr>
      <td><strong><code>05</code></strong> <a href="#05-custom-glsl-shaders-surface-textures--bump-mapping">Custom GLSL Shaders, Surface Textures &amp; Bump Mapping</a></td>
      <td><strong><code>10</code></strong> <a href="#10-build-pipeline-deployment--visual-verification">Build Pipeline, Deployment &amp; Visual Verification</a></td>
    </tr>
  </tbody>
</table>

---

## `01` Concept, Narrative-to-Visual Mapping & Design Goals

**Returns** is an interactive digital literary piece set in a quiet college dorm room on Christmas Eve (11:41 PM to 12:00 AM). A twenty-two-year-old protagonist discovers an advertisement promising to trade moments from the present for moments from the past, dials the number, and completes five increasingly costly exchanges before discovering that her old digital camera no longer powers on.

Rather than presenting the prose as static web pages, the application translates every narrative beat into coupled real-time systems across **3D geometry, surface shading, camera optics, particle atmosphere, harmonic audio, and reader-paced typography**:

- **Progressive Loss Rendered Spatially:** Five Polaroid keepsakes with miniature procedural memory thumbnails hang along the window fairy-light cable on wooden clothespins. Every approved exchange unclips one Polaroid upward into glowing embers—leaving its empty clothespin on the wire—shifts the fairy lights from warm amber toward cold winter blue, dims the bedside lamp, and reduces the chordal density of the Web Audio score.
- **Physicalized Narrative Mechanics:** Denied trades trigger a synchronized UI shake, camera recoil impulse, crimson emissive pulse on the active 3D vignette, and a muted stamp thud. The third exchange manipulates the depth-of-field bokeh blur bias (`slipFocus` → `settleBlurry`) while scattering floating paper scraps as the narrator's childhood memory slips out of focus. The fifth exchange slows local world time to `0.14×` once armed for final confirmation.
- **Tactile Epilogue Interaction:** In Scene 9, the vintage champagne digital camera lifts smoothly out of the open wooden desk drawer into hero framing. Clicking its projected 3D power-button hotspot produces two distinct hardware reactions: a brief lens-barrel extension stutter with a failing red LED flash and strained motor whine on attempt 1, followed by a dead body shudder and dry click on attempt 2. Flipping the bedside lamp off transitions the entire room into near-dark moonlight with 35 slow-drifting motes and total acoustic stillness.
- **Zero-Server Offline Architecture:** Every asset—16 parametric `.glb` models, 4 seamless `.jpg` surface textures, 24 procedural textures, synthesized audio, and all dependencies—compiles into three static files under `dist/` that open directly via `file://` without CORS errors or host servers, while also deploying cleanly to static CDNs such as Cloudflare Pages.

| Shot | Title & Clock | Motif | Primary 3D Focal Model | Lighting, Optics & Audio Shift |
| ---: | :--- | :--- | :--- | :--- |
| 0 | Christmas Eve · `11:41 PM` | `dorm` | L-corner dorm, left-wall posters & shelf, nightstand, window desk | Cool winter night (`envNight 0.82`), warm lamp pool, `Fmaj7–Cmaj7` |
| 1 | The advertisement · `11:44 PM` | `ad` | Bed smartphone (ad screen) + 3D `dial-phone` hotspot | Warm vintage tint (`#2a1f20`), bloom `0.32`, center-right bed framing |
| 2 | The call · `11:46 PM` | `call` | Ringing bed smartphone + active-call waveform & waves | Deep midnight blue-charcoal, dual ring bursts + 118 Hz hum, `Dm9–Am7–Fmaj7` |
| 3 | First exchange · `11:48 PM` | `exchange1` | Floating Minecraft-inspired voxel island | Warm sage tint (`#d0dbaf`), glowing cottage & post lanterns, ember lift |
| 4 | Second exchange · `11:50 PM` | `exchange2` | Stoneware cocoa mug, marshmallows, steam | Golden warmth (`envWarmth 0.83`), curling pointer-reactive scent ribbons |
| 5 | Third exchange · `11:52→53 PM` | `exchange3` | Shoji lattice paper lantern + 16 paper scraps | Dynamic bokeh blur bias (`0.12 → 0.62 → 0.28`), `Bbmaj7–Am7–Em7` |
| 6 | Fourth exchange · `11:55 PM` | `exchange4` | Scalloped Christmas tree + 3D-bow gifts + 4 orbs | Highest warmth (`0.86`) cooling to sage as 4 call orbs fade out |
| 7 | Fifth exchange · `11:57 PM` | `exchange5` | Molded wooden portrait frame + easel | Muted violet twilight, sparse C5 open-fifth drone, `0.14×` time slowdown |
| 8 | End of transaction · `11:58→12:00` | `ending` | Hero champagne digicam + bedside lamp switch | Camera rises from drawer; 2 click attempts; Lights Out moonlight stillness |

---

## `02` Repository Layout & Complete Module Inventory

The project is organized into clean, decoupled ES modules with zero framework runtime overhead. Core runtime dependencies are strictly minimal: `three@0.187.0` for WebGL2 rendering, `gsap@3.15.1` for choreographed UI/iris timelines, and `esbuild@0.28.2` (dev dependency) for bundling JavaScript, CSS, textures, and binary 3D models.

<p align="center">
  <img src="docs/images/fig1-architecture.svg" alt="Figure 1 — High-level module architecture" width="100%" />
  <br />
  <sub><em>Figure 1. High-level module architecture showing StoryDirector coordinating WebGL2 rendering, Web Audio synthesis, and projected 2D UI.</em></sub>
</p>

```text
returns-storybook/
├── build.ps1                                 # esbuild & watch pipeline
├── package.json                              # three, gsap, esbuild
├── CREDITS.md                                # creators, software & audio colophon
├── README.md                                 # complete documentation mirror
├── Returns_Technical_Documentation.pdf       # 15-page print reference manual
├── docs/images/                              # rendered screenshots & SVG diagrams
├── public/
│   └── index.html                            # semantic DOM shell + SVG #goo
├── dist/                                     # deployable static output
│   ├── index.html                            # 5.3 KB
│   └── assets/
│       ├── app.js                            # 5.81 MB (classic IIFE + assets)
│       └── main.css                          # 16.8 KB
└── src/
    ├── main.js                               # StoryDirector & rAF entry
    ├── core/                                 # state, signals, math
    ├── data/                                 # 9-shot narrative script
    ├── audio/                                # procedural Web Audio engine
    ├── gl/                                   # WebGL2 shaders, camera, post, world
    ├── ui/                                   # 10 hybrid 2D interface modules
    ├── styles/                               # main.css responsive design
    └── assets/
        ├── sculta/                           # 16 parametric .sculta sources
        ├── models/                           # 16 compiled watertight .glb files
        └── textures/                         # 4 seamless 512×512 surface JPEGs
```

| Subsystem | Files | LOC | Primary Role |
| :--- | ---: | ---: | :--- |
| `src/main.js` | 1 | 349 | Lifecycle, input, GSAP choreography |
| `src/core/` | 3 | 133 | Reactive store, signals, math utilities |
| `src/data/` | 1 | 319 | Verbatim 9-shot story, grades & mobile cams |
| `src/gl/` (core + cam) | 6 | 838 | Renderer, IBL probes, GLSL, responsive rig |
| `src/gl/post/` | 4 | 651 | Bokeh DoF, 5-level bloom, iris grade |
| `src/gl/world/` | 6 | 1,701 | GLB loader, diorama, digicam, touch, motes |
| `src/audio/` | 1 | 367 | Procedural score, room air, foley |
| `src/ui/` | 10 | 699 | Deck, hotspots, goo CTA, receipt, modal |
| `src/styles/` & `public/` | 2 | 465 | Responsive editorial stylesheet & shell |
| `src/assets/sculta/` | 16 | 675 | Declarative CAD scripts for 99 parts |
| **Total Codebase** | **50** | **6,197** | **+ 16 binary GLBs & 4 surface JPEGs** |

---

## `03` State Machine, Signals, Timing & Story Data Schema

State synchronization across WebGL2, Web Audio, and the DOM avoids circular module imports by routing all cross-cutting state through a single mutable singleton in `src/core/state.js` paired with lightweight typed event signals from `src/core/events.js`.

### 3.1 Reactive Signals & Application States

`createSignal()` stores subscribers in a `Map` so duplicate registrations are idempotent and one-shot subscriptions (`once`) self-prune safely during dispatch over a shallow snapshot `[...listeners]`. The top-level application advances through five enumerated states: `STATUS.PRELOAD (0)` → `STATUS.INTRO (1)` → `STATUS.STORY (2)` → `STATUS.ENDING (3)`, plus a non-destructive modal overlay state `STATUS.ABOUT (4)` that suspends WebGL rendering while preserving the prior state.

Ten named signals—`onShotBegin`, `onShotReady`, `onTradeApproved`, `onTradeDenied`, `onCameraClick`, `onRing`, `onEndCall`, `onArmFinal`, `onLightsOff`, and `onRestart`—broadcast narrative milestones cleanly. The `store.grade` object holds 21 live color-grading, optical, and environmental uniforms (initialized from frozen `DEFAULT_GRADE`) that `WebGLApp.update(dt)` smoothly damps toward each shot's target grade every frame.

### 3.2 Frame-Rate-Independent Damping & Negative-Delta Protection

Every continuous animation uses exponential decay damping (`damp(a, b, lambda, dt) = lerp(a, b, 1 - Math.exp(-lambda * dt))`) in `src/core/math.js` so motion behaves identically at 60 Hz, 120 Hz, and 144 Hz. During testing under heavy initial texture construction, a subtle browser timing edge case was discovered: because `requestAnimationFrame(now)` supplies the vsync frame-start timestamp rather than the moment synchronous constructor work finishes, `now - performance.now()` can be negative on Frame 1, causing `Math.exp(-lambda * dt)` to diverge exponentially and stall the preloader. Both defenses are enforced in production:

```js
// src/core/math.js
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * Math.max(0, dt)));

// src/main.js (StoryDirector)
this.previousFrame = null;
frame = (now) => {
  const dt = this.previousFrame === null ? 0 : Math.max(0, Math.min((now - this.previousFrame) / 1000, 0.05));
  this.previousFrame = now;
  this.webgl.update(dt);
  ...
};
```

### 3.3 Declarative Narrative Data Schema (`src/data/storyData.js`)

All nine scenes are encoded as data entries in the `SHOTS` array. Each shot defines its clock string (automatically updating the HUD prefix between `DEC 24 ·` and `DEC 25 ·` when ending in `AM`), visual `motif`, `camera` pose (`position`, `target`, `fov: 32`, `orbitDistance`, `lookStrength`, `shakeStrength`), target `grade` overrides, optional 3D `anchor` binding, and an ordered queue of typed `steps`:

- `line` — Prose or dialogue entry tagged by `speaker` (`'narrative' | 'you' | 'man' | 'heading'`), optional `isMemory` highlight, mid-shot `clock` change, or optical `effect` (`'slipFocus'`, `'settleBlurry'`).
- `adCard` — Styled vintage newspaper/sponsored card displaying the headline, body lines, and `1-800-012-2400`.
- `choice` — Interactive dialogue or physical action button (`ring`, `endCall`, `lightsOff`) optionally synchronized with a projected 3D hotspot.
- `exchange` — Offer ledger containing `denied` and `approved` branches, custom `afterDeniedLines` / `afterApprovedLines` spliced dynamically to the front of the step queue, `advanceOnDenied` for Exchange 3's forced revision, and `requiresConfirm` for Exchange 5's irreversible confirmation step.
- `cameraInteract` — Multi-attempt state step re-queuing itself after attempt 1 (`"Press the power button"` → `"Nothing."`) to present attempt 2 (`"Try again"` → `"Still nothing."`).

---

## `04` Parametric 3D Modeling (Sculta) & Synchronous GLB Loader

Rather than approximating complex furniture and hero props with runtime Three.js box/cylinder primitives—or bloating the repository with large external authoring files—every hero object and architectural fixture in *Returns* was modeled as a declarative parametric script in **Sculta v0.4.7** (a pure-Rust polyhedral B-rep and CSG engine) and compiled directly into strict watertight glTF 2.0 binary assets (`.glb`).

<p align="center">
  <img src="docs/images/fig2-sculta-pipeline.svg" alt="Figure 2 — Parametric Sculta to WebGL2 geometry pipeline" width="100%" />
  <br />
  <sub><em>Figure 2. End-to-end parametric geometry pipeline from declarative Sculta-Pipe source to synchronous WebGL2 meshes.</em></sub>
</p>

### 4.1 Coordinate Convention, Watertight Modeling & LSCM UV Packing

Sculta evaluates scripts in a right-handed **Z-up** metric coordinate system (`z0 = 0` rests flush on floor or desktop) and converts automatically to glTF 2.0 **Y-up** on export via `(X, Y, Z)_three = (+X, +Z, −Y)_sculta`. Consequently, every prop facing the Three.js camera (`+Z`) is modeled facing `−Y` in Sculta. Every named part concludes with `| smooth(35) | unwrap(45, 0.01)`, computing angle-weighted smooth vertex normals and conformal LSCM UV charts packed cleanly into `[0, 1]²` with zero inverted triangles. All intermediate cutters use a leading underscore (`_tmp`) so only intentional named sub-parts enter the exported scene graph.

<table>
  <tbody>
    <tr>
      <td width="25%" valign="top">
        <img src="docs/images/sculta-digicam.jpg" alt="digicam.sculta 4-view studio render" width="100%" />
        <br />
        <sub><strong><code>digicam.sculta</code></strong> — 11 parts, boolean recesses &amp; telescoping barrels</sub>
      </td>
      <td width="25%" valign="top">
        <img src="docs/images/sculta-laptop.jpg" alt="laptop.sculta 4-view studio render" width="100%" />
        <br />
        <sub><strong><code>laptop.sculta</code></strong> — Open clamshell, QWERTY keycap deck &amp; trackpad</sub>
      </td>
      <td width="25%" valign="top">
        <img src="docs/images/sculta-college-books.jpg" alt="college_books.sculta 4-view studio render" width="100%" />
        <br />
        <sub><strong><code>college_books.sculta</code></strong> — Textbooks, spiral notebook, sticky notes &amp; pen cup</sub>
      </td>
      <td width="25%" valign="top">
        <img src="docs/images/sculta-wall-decor.jpg" alt="wall_decor.sculta 4-view studio render" width="100%" />
        <br />
        <sub><strong><code>wall_decor.sculta</code></strong> — Framed posters, cork pinboard, taped print, shelf books &amp; planter</sub>
      </td>
    </tr>
  </tbody>
</table>

| Assembly (`.glb`) | Size | Parts | Exported Node Names & Notable Geometric Techniques |
| :--- | ---: | ---: | :--- |
| `digicam.glb` | 130.7 KB | 11 | `body`, `grip`, `top_dials`, `power_button`, `lens_mount`, `lens_sleeve`, `lens_inner`, `lens_glass`, `flash_lens`, `lcd_screen`, `led_bulb` — lofted grip swell, boolean LCD/flash/lens pockets, knurled mode dial |
| `smartphone.glb` | 84.7 KB | 5 | `phone_body`, `phone_buttons`, `phone_screen`, `phone_bezel_detail`, `phone_frame_rim` — rounded metal bumper, USB-C cutout, side volume/power keys, recessed display glass, earpiece slot |
| `laptop.glb` | 439.0 KB | 5 | `laptop_base`, `laptop_keys`, `laptop_hinge`, `laptop_lid`, `laptop_screen` — chamfered unibody deck, full QWERTY keycap array, recessed trackpad, 106° hinged display bezel |
| `college_books.glb` | 565.7 KB | 7 | `book_bottom_cover`, `book_top_cover`, `book_pages`, `notebook_cover`, `notebook_spiral`, `pen_cup`, `stationery_tools` — staggered textbooks, spiral-bound notebook, highlighter, sticky notes, stoneware cup & tools |
| `headphones.glb` | 337.1 KB | 4 | `hp_headband`, `hp_yokes`, `hp_cups`, `hp_cushions` — resting flat-swiveled wireless over-ear headphones with arched headband, forked yokes & plush oval pads |
| `chair.glb` | 99.4 KB | 2 | `chair_wood`, `sweater` — splayed tapered legs, stretchers, curved double backrest rails, draped fabric trimmed to contact surface |
| `desk_lamp.glb` | 139.1 KB | 5 | `lamp_base`, `lamp_stem`, `lamp_shade`, `lamp_bulb`, `lamp_chain` — lathe-turned pedestal, wire spider harp, hollow shelled shade, pull chain |
| `desk_props.glb` | 60.4 KB | 4 | `carton_body`, `carton_interior`, `chopsticks`, `desk_mug` — lofted & shelled takeout pagoda box with 4 splayed flaps, diagonal chopsticks, D-handle mug |
| `voxel_island.glb` | 197.1 KB | 6 | `island_stone`, `island_dirt`, `island_grass`, `island_wood`, `island_foliage`, `island_lanterns` — stepped floating rocky base, pitched-roof cabin, stepping path, voxel tree, post lanterns |
| `cocoa_mug.glb` | 149.1 KB | 5 | `mug_coaster`, `mug_body`, `mug_rim`, `mug_cocoa` (2 materials: cocoa + 3 marshmallows), `mug_spoon` — revolved wheel-thrown cup, unioned `arc_tube` handle, swept spoon |
| `paper_lantern.glb` | 154.9 KB | 3 | `lantern_frame`, `lantern_brass`, `lantern_paper` — footed square pedestal, 4 corner posts, shoji mullion cage, overhanging roof, arched brass handle |
| `christmas_tree.glb` | 287.6 KB | 10 | `tree_pot`, `tree_trunk`, `tree_foliage_a/b`, `tree_star`, `tree_ornaments`, `gift_a/b_box`, `gift_a/b_ribbon` — 5 alternating star-lobed fluted tiers, 5-pt star, 3D crossed ribbons & bows |
| `portrait_frame.glb` | 56.5 KB | 5 | `frame_wood`, `frame_brass`, `frame_mat`, `frame_photo`, `frame_easel` — stepped mitered frame with boolean rabbet window, inner gold fillet, museum mat, hinged rear easel leg |
| `dorm_desk_bed.glb` | 233.3 KB | 10 | `desk_top`, `desk_legs`, `desk_drawer_box`, `desk_drawer_tray`, `desk_handle`, `nightstand`, `bed_frame`, `bed_mattress`, `bed_quilt`, `bed_pillow` — left-wall bed, open bedside nightstand, window study desk & open drawer tray |
| `window_casing.glb` | 171.8 KB | 6 | `wall_back`, `wall_left`, `wall_shelf`, `window_frame`, `window_sill`, `curtain_rod` — L-corner cutaway back & left walls with wraparound baseboard, bracketed oak wall shelf, boolean window opening, mullions & finial rod |
| `wall_decor.glb` | 562.2 KB | 11 | `poster_tall_frame`, `poster_tall_art`, `poster_wide_frame`, `poster_wide_art`, `pinboard_frame`, `pinboard_cork`, `pinboard_notes`, `mini_poster`, `shelf_books`, `shelf_planter`, `shelf_foliage` — framed art prints, cork pinboard with notes, taped print, pocket books & succulent |

### 4.2 Synchronous Binary GLB Parser (`src/gl/world/glb.js`)

Three.js's stock `GLTFLoader.parse()` executes asynchronously, which creates a critical initialization hazard: if vignette meshes mount asynchronously after `createDiorama()` completes, `entry.materials` traversal collects empty sets (breaking opacity fades and denied-trade flashes) and world-space anchors (`powerAnchor`, `dialAnchor`) are unavailable on Frame 0. To eliminate both async pop-in and ~120 KB of loader bloat, `src/gl/world/glb.js` implements a strict 112-line synchronous glTF 2.0 binary parser:

- Validates the 12-byte GLB header (`0x46546c67` magic, version `2`, byte length) and extracts the UTF-8 JSON chunk (`0x4e4f534a`) and single embedded binary chunk (`0x004e4942`).
- Decodes typed accessors (`Uint8Array`, `Uint16Array`, `Uint32Array`, `Float32Array`) for `POSITION`, `NORMAL`, `TEXCOORD_0`, and triangle indices while enforcing bounds checks and interleaved `byteStride` support.
- Preserves full node transform hierarchies (`matrix` or TRS) and maps every named node into a flat lookup dictionary `parts[nodeName]` so animation controllers directly move sub-parts (e.g., `parts.power_button`, `parts.lens_sleeve`, `parts.phone_screen`).
- Passes each primitive's glTF material name into `resolveMaterial(nodeName, materialName, primIndex)`, allowing single-node multi-material meshes such as `mug_cocoa`, `stationery_tools`, `shelf_books`, and `pinboard_notes` to assign distinct shaders per material slot.

```text
# src/assets/sculta/digicam.sculta (excerpt) — Boolean pockets & lofted ergonomic grip
body = box(0.338,0.074,0.190,z0=0) | bevel(all,0.012,segs=2)
  | add(box(0.252,0.052,0.012,at=(0.033,0,0.188)) | bevel(all,0.003,segs=1))
  | cut(box(0.164,0.014,0.109,at=(-0.028,0.038,0.101)) | bevel(all,0.005))   # rear LCD recess
  | cut(box(0.060,0.013,0.023,at=(-0.115,-0.036,0.166)) | bevel(all,0.003))  # front flash bay
  | cut(cyl(0.051,0.016,segs=20,axis=y,at=(_x,-0.039,_z)))                   # lens mount well
  | cut(cyl(0.009,0.012,segs=12,at=(0.04,-0.015,0.196)))                     # power button well
  | decimate(ratio=0.73) | smooth(35) | unwrap(45, 0.01)
```

---

## `05` Custom GLSL Shaders, Surface Textures & Bump Mapping

Every opaque and translucent surface in the diorama shares a custom painterly PBR-inspired `THREE.ShaderMaterial` factory in `src/gl/shaders.js` (`createStorybookMaterial`). Rather than relying on heavy real-time shadow maps or multi-light deferred shading, the shader achieves warm storybook illumination in a single forward pass using three pre-baked equirectangular environment probes, analytic contact ambient occlusion, screen-space derivative bump mapping, and material-aware specular glaze.

### 5.1 Shared Storybook Fragment Shader Architecture (`src/gl/shaders.js`)

- **Tri-Environment Equirectangular IBL:** `sampleEnv(dir)` converts any surface normal or reflection vector into equirectangular UVs and blends three procedural lighting probes (`u_envNight`, `u_envWarm`, `u_envMemory`) driven live by each scene's `u_envWarmth` and `u_envNightMix` uniforms.
- **Close-Up-Safe Screen-Space Bump Mapping:** When `STORYBOOK_BUMP` is enabled, the fragment shader evaluates scalar height either from a dedicated linear `u_bumpMap` (`NoColorSpace`) or from the luminance of `u_map` (`bumpFromMap: true`), then computes Morten Mikkelsen's tangentless surface gradient via hardware derivatives `dFdx(v_worldPos)`, `dFdy(v_worldPos)`, `dFdx(height)`, and `dFdy(height)`. Two crucial safeguards prevent rendering artifacts:
  1. The determinant guard uses `abs(det) > 1e-12` (not `1e-6`), because close-up hero shots of a `0.34 m` digicam span ~`0.0006 m/px` where `det ≈ s² ≈ 3.6×10⁻⁷`; a coarser threshold would silently disable bump detail up close.
  2. The perturbation step `normalStep = (u_bumpScale / det) * surfGrad` is softly length-clamped to `0.45`, eliminating grazing-angle normal inversions and specular fireflies.
- **Dual Specular & Glaze Term:** Combines saturated storybook sheen (`albedo³ × u_specStrength`) with an optional dielectric/anodized Fresnel glaze (`mix(vec3(1.0), albedo, 0.35) × u_glazeStrength`), modulated by `u_roughnessContrast` so dark leatherette, glazed stoneware, brushed aluminum, and optical glass maintain distinct physical highlights.
- **Analytic Contact AO, World-Space Paper Tooth & SDF Fog:** Darkens surfaces near floor contact (`smoothstep(0.0, u_contactHeight, abs(v_worldPos.y))`), adds subtle distance-faded painterly grain (`toothPos = v_worldPos * 245.0` filtered via `fwidth`), and blends edges seamlessly into the background probe using a 3D rounded-box signed distance field (`sdRoundedBox3`).

```glsl
// src/gl/shaders.js (lines 122–156) — Tangentless derivative bump & glaze shading
#ifdef STORYBOOK_BUMP
  #ifdef STORYBOOK_BUMP_MAP
    float height = storybookLuminance(texture2D(u_bumpMap, (u_bumpMapTransform * vec3(surfaceUv, 1.0)).xy).rgb);
  #else
    float height = storybookLuminance(texel.rgb);
  #endif
  vec3 dPosX = dFdx(v_worldPos), dPosY = dFdy(v_worldPos);
  vec3 acrossY = cross(dPosY, N), acrossX = cross(N, dPosX);
  float det = dot(dPosX, acrossY);
  if (abs(det) > 1e-12) {
    vec3 normalStep = (u_bumpScale / det) * (acrossY * dFdx(height) + acrossX * dFdy(height));
    N = normalize(N - normalStep * (0.45 / max(0.45, length(normalStep))));
  }
#endif
...
vec3 col = diffuse * (1.0 + 0.035 * tooth * toothFade) + bounce
  + albedo * vec3(0.085, 0.058, 0.039) * key
  + (albedo * albedo * albedo * u_specStrength
    + mix(vec3(1.0), albedo, 0.35) * u_glazeStrength) * spec * grazing * max(0.0, sheen);
```

### 5.2 Pure 3D Surface Texture Library (`src/gl/world/textures.js`)

All materials strictly use **pure tileable surface textures**—zero illustrative pictures or scenic paintings. Four seamless 512×512 JPEG surface maps are bundled inline as base64 data URLs and uploaded over matching 512×512 neutral fallback canvases so WebGL2 reuses immutable texture storage without black-frame flicker. Twenty-four additional high-resolution albedo and linear height/bump textures are synthesized deterministically in memory using wrap-safe seeded value noise, cellular Voronoi pebbling, woven warp/weft harmonics, and radial optical gradients, all configured with mipmaps and up to `8×` anisotropic filtering.

| Texture Key(s) | Source & Resolution | Color Space | Applied 3D Model Surfaces |
| :--- | :--- | :--- | :--- |
| `woodPlanks` | Seamless JPEG · 512² (48.8 KB) | sRGB + `bumpFromMap` | Floor boards (rotated UVs + golden-ratio offset), desk, nightstand, bed, wall shelf, chair, poster & portrait frames |
| `cozyFabric` | Seamless JPEG · 512² (75.9 KB) | sRGB + `bumpFromMap` | Dorm rug, bed duvet/quilt, draped chair sweater, spiral notebook & shelf pocket book covers |
| `ceramicClay` | Seamless JPEG · 512² (45.5 KB) | sRGB + `bumpFromMap` | Cocoa mug, desk mug, pen cup, ribbed shelf planter, headphone cups, Christmas tree pot, voxel island stone |
| `pineFoliage` | Seamless JPEG · 512² (78.9 KB) | sRGB + `bumpFromMap` | 5-tier Christmas tree pine & sage boughs, voxel island canopy, potted shelf succulent |
| `plaster` / `plasterBump` | Procedural noise · 512² | sRGB / Linear | Dorm back & cutaway left walls, window casing trim, platform base |
| `linen` / `linenBump` | Procedural weave · 512² | sRGB / Linear | Mattress, pillow, sheer curtains, lamp shade, paper lantern core, hardcover textbooks, ribbons |
| `kraftPaper` / `kraftBump` | Procedural fiber · 512² | sRGB / Linear | Matte wall prints, cork pinboard & pinned notes, takeout carton, pages, 16 lantern scraps, Polaroid borders, portrait mat |
| `frostedGlass` / `...Bump` | Procedural crystal · 512² | sRGB / Linear | Dorm winter window glass pane (soft condensation contrast `36`) |
| `brushedChampagne` + bump | Procedural satin · 512×256 | sRGB / Linear | Digicam body & lens mount, laptop aluminum unibody, smartphone rim & buttons, headphone yokes |
| `pebbledLeather` + bump | Voronoi cellular · 512² | sRGB / Linear | Digicam grip & sleeve, smartphone chassis, laptop keycaps, headphone headband & ear cushions |
| `knurledMetal` + bump | Machined crosshatch · 512×256 | sRGB / Linear | Digicam mode dial, shutter collar, power button, inner zoom barrel |
| `flashDiffuser` + bump, `opticalGlass` | Fresnel ribs / radial coat · 512 | sRGB / Linear | Digicam flash window, front optical lens, rear LCD, smartphone display, laptop screen |
| `brushedBrass` + bump | Anisotropic brass · 512×256 | sRGB / Linear | Desk drawer bail pull, lamp hardware, lantern bail, portrait inner brass fillet |
| `giftWrapA/B`, `filmGrain`, `voxel*` | Procedural surface · 256–512 | sRGB + `bumpFromMap` | Wrapped tree gifts, keepsake & portrait emulsion backing, voxel island blocks |

---

## `06` Scene Choreography, Interactive Props & GPU Simulation

### 6.1 Dormitory Diorama & Vignette Lifecycle (`src/gl/world/Diorama.js`)

`createDiorama()` constructs an L-corner cutaway dorm on a `4.3 × 3.34 m` plinth topped with 9 individual wooden floorboards whose UVs are swapped (`(u, v) → (v, u)`) with golden-ratio offsets (`(i * 0.381966) % 1`) so grain aligns lengthwise without repetition. The bed (`x ∈ [-1.96, -0.84], z ∈ [-1.98, -0.19]`) rests beside the cutaway left wall (`x = -2.02`, dressed with framed posters, cork pinboard, taped mini-poster, and bracketed oak wall shelf at `y = 1.50`). Directly beside the pillow stands an open bedside nightstand (top center `(-0.47, 0.68, -1.71)`, clearing the bed by `120 mm` and the desk by `160 mm`) holding the warm bedside lamp, while the window study desk (`x ∈ [-0.06, +1.86], z ∈ [-1.92, -1.00], y = 0.72`) hosts the student laptop (`(0.20, 0.72, -1.56)`), over-ear headphones (`(0.44, 0.72, -1.16)`), takeout carton & mug (`(1.66, 0.72, -1.45)`), college books & pen cup (`(1.60, 0.72, -1.18)`), and tucked desk chair (`(0.34, 0.061, -0.56)`) framing the central window vignette stage (`(0.94, 0.72, -1.42)`). Its open right drawer cavity (`0.480 × 0.420 × 0.120 m`, floor center `(1.50, 0.48, -0.84)`) cradles the resting digicam.

Each of the five desktop memory vignettes (`exchange1`–`exchange5`) mounts into a dedicated visibility group whose `amount` scalar damps smoothly toward `1` when active and `0` otherwise, participating automatically in opacity fading and the crimson denied-trade recoil pulse (`sin(denialAge * 36)` damped over `0.54 s`). Meanwhile, the sculpted smartphone on the bed quilt (`(-1.36, 0.573, -0.68)`, angled `+0.34 rad` toward the interior camera) owns the `dial-phone` 3D anchor and executes dual-burst haptic buzz vibration plus three flat concentric golden ring waves synced to both audio ring bursts. Custom vertex/fragment shader patches animate four organic, print, and electronic surfaces directly on the GPU:

- **Touch-Reactive Sheer Curtains:** A vertex deformation hook injects sinusoidal pleat sway plus wind pressure sampled from the GPU `TouchField` texture, scaling displacement quadratically down the hanging cloth (`hanging = 1.0 - uv.y`).
- **Curling Cocoa Scent Ribbons:** Five double-sided strips emerge from the Exchange 2 mug surface, spiraling upward along helical curves perturbed by cursor NDC coordinates and touch-field pressure, softly feathered along both U and V edges.
- **Matte Wall Prints & Clipped Fairy-Light Polaroids:** Custom matte GLSL shaders over `kraftPaper` and `filmGrain` render both the left-wall prints (twilight moon, dusk hills, taped mini-poster) and five Polaroids clipped between fairy-light bulbs on miniature oak clothespins (birthday candle, friends' dusk hangout, summer ocean, game night, dorm window)—swaying from their clips until each trade releases one into embers, leaving its empty clothespin on the cable.
- **Tri-Mode Bed Smartphone & Student Laptop Screens:** Using mesh-local coordinates normalized via `mapDisplay()` (independent of LSCM atlas chart packing), the bed smartphone transitions seamlessly across Mode 0 (cool scrolling feed), Mode 1 (warm pulsing sponsored ad card in Shot 1), and Mode 2 (sage-gold active call waveform & ring pulse in Shot 2), while the open desk laptop renders a calm study-document screen—both dimming cleanly to zero on `lightsOut`.

### 6.2 Interactive Champagne Digicam (`src/gl/world/CameraProp.js`)

`createCameraProp()` maps all 11 named parts of `digicam.glb` to distinct anodized, knurled, pebbled, diffused, and optical materials. A `THREE.Object3D` anchor (`powerAnchor`) is computed from the exact bounding-box crown of `parts.power_button` and attached in local space so the projected 2D hotspot tracks the button accurately during lift and pointer tilt. In Scene 8 (`heroRatio → 1`), the camera clears the open drawer rim vertically first (`smoothstep(0.16, 1, ratio)` horizontal staging + `0.15 * sin(π * ratio)` arc, `1.32×` hero scale) to hover at `(0.72, 1.00, -0.84)` while keeping the bedside lamp pull-chain cleanly inside the same viewport. On attempt 1, `power_button` depresses `6 mm`, `lens_sleeve` extends `16 mm`, `lens_inner` and `lens_glass` telescope `30 mm` with a `104 rad/s` stutter before retracting, and `led_bulb` flashes red (`emissiveIntensity: 3.2`) for `180 ms`. Attempt 2 produces only a damped rotational shudder (`0.012 rad`) with zero lens extension.

### 6.3 GPU Ping-Pong Pointer Field & Instanced Atmospheric Motes

**TouchField (`src/gl/world/TouchField.js`):** Maintains two `256 × 256` RGBA8 ping-pong render targets covering a `9 × 9 m` horizontal plane at desk height (`y = 0.72`). Each frame raycasts the cursor onto this plane, splats normalized motion direction into `RG` (neutral `128/255`) and velocity pressure into `B`, and decays previous values by `0.965^(60·dt)`. Stochastic dithering before RGBA8 quantization prevents low pressure trails from freezing at non-zero integer steps.

**Motes (`src/gl/world/Motes.js`):** Renders up to `380` instanced particles (`180` on Low quality, dropping to `145` in Exchange 5 and `35` quiet moonlit specks at Lights Out) in a single `InstancedBufferGeometry` draw call with additive blending. A procedural `512 × 512` sprite atlas stores `8 × 8` tiles: 8 organic dust/snowflake silhouettes across columns and 8 pre-blurred defocus levels across rows, interpolated smoothly in the fragment shader from `abs(-view.z - u_focusDistance)`. Particles react to the `TouchField` flow gradient, emit a 44-mote golden ember burst from each dissolved keepsake's world position, and fade cleanly near the lens (`smoothstep(1.8, 3.8, -view.z)`) so foreground bokeh never obscures the 3D models.

---

## `07` Cinematic Camera Rig & Multi-Pass Post-Processing

### 7.1 Camera Rig & Dolly-Zoom Compensation (`src/gl/camera/`)

`CameraRig.js` interpolates shot position, look target, and FOV smoothly with frame-independent damping (`λ = 8`), adding three layered cinematic motions when reduced motion is inactive:

1. **Shot-Transition Dolly Zoom:** Each scene change injects a `+13°` FOV spike (`dollyFovOffset`) that relaxes back toward `0` while translating the camera along its local Z axis by `zOffset = d · (tan(fov_base / 2) / tan(fov / 2) − 1)`, preserving subject framing while briefly compressing perspective—and exporting `cameraDollyZoomZOffset` to keep the Bokeh focal plane locked onto the active prop.
2. **Pointer Orbit Parallax, Brownian Drift & Portrait Framing:** Pivots subtly around an orbit point proportional to `orbitDistance` in response to cursor movement, layered with 4-octave fractal Brownian camera breathing (`BrownianMotion.js`) and a damped `0.35 s` recoil impulse on denied exchanges. Across narrow viewports (`aspect ≤ 0.72 → 1.15`), the rig smoothly blends toward authored `mobileCamera` poses and updates `bokehFocusDistance` on resize so portrait phones keep every 3D subject and hotspot sharp above the bottom reading tray without altering 16:9 desktop framing.

### 7.2 Three-Stage Post-Processing Chain (`src/gl/post/`)

`Postprocessing.js` renders the main scene into a single-sampled RGBA8 target with an attached unsigned-integer `DepthTexture` (preserving direct depth sampling in all quality modes; crispness scales via capped drawing-buffer DPR up to `1.5×` and `2560 × 1440` pixels), then executes three full-screen shader stages via `fboHelper.js`:

<p align="center">
  <img src="docs/images/fig3-postprocessing.svg" alt="Figure 3 — Three-stage WebGL2 post-processing chain" width="100%" />
  <br />
  <sub><em>Figure 3. Full-screen WebGL2 post-processing chain producing photographic depth of field, warm bloom, and storybook framing.</em></sub>
</p>

- **BokehPass (`BokehPass.js`):** Computes physical thin-lens Circle of Confusion from linearized depth, `u_focusDistance`, `u_fNumber`, `u_focalLength`, and narrative `u_blurBias`, encoding signed CoC non-linearly (`0.5 + 0.5 · sign(c) · √|c|`) into half-resolution alpha with triangular dithering. A Fermat golden-angle spiral disk (22 taps on High, 16 on Low) gathers separated near-field and far-field bokeh, smoothed by a 3×3 tent filter before compositing over the sharp frame.
- **BloomPass (`BloomPass.js`):** Extracts luminance above `u_threshold` alongside a subtle reversed-UV chromatic edge halo (`u_haloRGBShift`), builds a 5-level (4 on Low) separable 5-tap Gaussian blur pyramid, and blends tight and wide mip levels attenuated by `1 - luma(base)` so highlights glow warmly without clipping details.
- **FinalPass (`FinalPass.js`):** Applies a rotated 3-axis separable blur during scene fade transitions, opens the storybook viewport via a procedural wavy `irisMask` texture with edge refraction ripple, applies saturation/contrast/brightness, screen+color-dodge warm tinting, vignette, 24 fps micro film grain, and draws a 4-edge instanced paper border perturbed continuously by 2-octave simplex noise.

---

## `08` Procedural Web Audio Synthesis & Foley Graph

Every musical chord, ambient room tone, UI click, and physical sound effect in *Returns* is synthesized live in the browser via the Web Audio API in `src/audio/AudioManager.js`—requiring **zero external audio files**, avoiding licensing or loading latency, and responding continuously to story state.

<p align="center">
  <img src="docs/images/fig4-audio-graph.svg" alt="Figure 4 — Procedural Web Audio bus topology" width="100%" />
  <br />
  <sub><em>Figure 4. Procedural Web Audio bus topology with automatic autoplay unlock, tab-focus muting, and zero external samples.</em></sub>
</p>

- **Adaptive Harmonic Progression:** Every `6.4–7.8 s`, `update()` schedules softly staggered voices (each note pairs a pure sine oscillator with a `+0.26%` detuned triangle overtone at `0.22×` amplitude, `0.8 s` attack, `2.3 s` hold, `3.8 s` release) through a `1680 Hz` warm low-pass bus and two short stereo-panned delay reflections (`113 ms` at `-0.68`, `179 ms` at `+0.68`). Chords progress from warm `Fmaj7–Cmaj7` (dorm) → `Dm9–Am7–Fmaj7` (call & early exchanges) → wistful `Bbmaj7–Am7–Em7` (Exchanges 3–4) → a hollow C5 open fifth (`[60, 67]`) in Exchange 5, fading smoothly to silence in the ending as `tradedCount` attenuates ambience gain.
- **Synthesized Foley Palette:** Filtered noise bursts (`brush()`) and pitch-swept oscillators (`tone()`) produce wooden UI hover/tap ticks (with 4 pitch-detuned variants), dual-layer paper page flips, authentic North American `440 + 480 Hz` telephone ring bursts (band-passed `320–2800 Hz`) layered with a subtle `118 Hz` muffled bed-vibration hum, two-tone hang-up beeps, stamp thuds paired with bell-like approval chimes (`F4–A4–E5` standard, lower somber `F3–C4–E4` on Exchange 5), digicam shutter click + 3-pulse mechanical gear stutter + falling `394 → 281 Hz` triangle motor whine on attempt 1, and a crisp pull-chain switch snap on Lights Out.
- **Lifecycle Safety:** Context creation defers until the first user gesture (`unlock()`), automatically fades out on window `blur` and restores on `focus`, disconnects finished oscillator envelopes via `onended` to avoid node leaks, and wraps all Web Audio calls in a safe guard against browser autoplay state transitions.

---

## `09` Hybrid 2D Storybook UI, Accessibility & CSS System

The user interface (`public/index.html`, `src/styles/main.css`, and 10 focused modules under `src/ui/`) floats cleanly over the full-viewport WebGL canvas so the reader controls narrative pacing while remaining anchored inside the 3D dorm room.

<table>
  <thead>
    <tr>
      <th align="left" width="50%">Key Interactive UI Components</th>
      <th align="left" width="50%">Accessibility, Fallback &amp; Polish</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top">
        <ul>
          <li><strong>Rolling Reading Deck (<code>StoryUI.js</code>):</strong> Displays up to 3 stacked story cards inside <code>#story-deck</code> (<code>role="log"</code>), automatically retiring older entries to keep the 3D scene unobstructed. Voice lines from <em>On the line</em> show a <code>420 ms</code> animated 3-dot breath indicator before revealing text (skipped instantly under reduced motion or manual advance).</li>
          <li><strong>3D-Projected Hotspots (<code>Hotspot.js</code>):</strong> On every frame, <code>WebGLApp.getProjectedAnchor()</code> projects world positions of <code>dial-phone</code>, <code>press-camera</code>, and <code>flip-lamp</code> into screen pixels. The circular hotspot button translates onto the 3D prop and applies magnetic cursor attraction within a <code>74 px</code> radius while an accessible fallback button remains in the reading tray.</li>
          <li><strong>Gooey SVG CTA (<code>GooButton.js</code>):</strong> Uses an inline SVG <code>feGaussianBlur</code> + <code>feColorMatrix</code> metaball filter (<code>#goo</code>) over GSAP-animated golden droplets and a rotary handset emblem for the Intro <em>Open</em> and Ending <em>Read again</em> buttons.</li>
          <li><strong>Return Slip &amp; Copyable Receipt (<code>StoryUI.js</code>, <code>Ending.js</code>):</strong> Tracks every completed exchange and chronological transcript inside a slide-over drawer (<code>RETURN SLIP · N/5</code>) and renders the final midnight <em>Return Receipt</em> with clipboard copy (plus a hidden-textarea <code>execCommand</code> fallback for <code>file://</code> origins).</li>
        </ul>
      </td>
      <td valign="top">
        <ul>
          <li><strong>Full Keyboard Control:</strong> <code>Space</code>, <code>Enter</code>, and <code>ArrowRight</code> advance prose; <code>Escape</code> closes the Return Slip drawer; focus moves programmatically into newly revealed interactive cards, modals, and the ending receipt heading.</li>
          <li><strong>Reduced Motion Compliance:</strong> Honors <code>prefers-reduced-motion: reduce</code> across every subsystem—suppressing camera Brownian sway, dolly zoom, cursor deformation, gooey droplet motion, breath timers, transition durations, and particle velocity.</li>
          <li><strong>Custom Velocity Cursor (<code>Cursor.js</code>):</strong> On fine-pointer devices, smoothly damps an organic pointer badge that rotates along the movement vector and stretches dynamically by travel speed, expanding subtly over interactive hotspots.</li>
          <li><strong>Graceful No-WebGL Fallback:</strong> If WebGL2 initialization fails or is unavailable, <code>main.js</code> applies <code>body.without-webgl</code>, hides the <code>3D HIGH/LOW</code> quality toggle, and keeps the entire interactive narrative, audio score, exchanges, and receipt 100% playable against scene-tinted CSS backdrops.</li>
          <li><strong>Zero-Reload Restart:</strong> Clicking <em>Read again</em> resets all store counters, clears the transcript, restores all 5 keepsakes, resets the touch field, motes, camera rig, and audio progression cleanly without refreshing the browser tab.</li>
        </ul>
      </td>
    </tr>
  </tbody>
</table>

---

## `10` Build Pipeline, Deployment & Visual Verification

### 10.1 Single-Command Build & Watch Pipeline (`build.ps1`)

`build.ps1` invokes the local `esbuild` binary to compile the entire application into a classic browser IIFE (`--format=iife --minify --target=es2018`) so scripts load reliably under both `https://` and strict local `file://` origins where ES module CORS checks block external fetches. Binary `.glb` models inline as `Uint8Array`s via `--loader:.glb=binary`, and surface textures inline as base64 strings via `--loader:.jpg=dataurl`. Passing `-Watch` polls file timestamps across `src/` and `public/` every 400 ms for instant incremental rebuilds.

```powershell
# build.ps1 — Core production bundle commands
Invoke-Esbuild src/main.js --bundle --format=iife --minify --platform=browser --target=es2018 `
  --loader:.jpg=dataurl --loader:.png=dataurl --loader:.webp=dataurl --loader:.glb=binary `
  --outfile=dist/assets/app.js
Invoke-Esbuild src/styles/main.css --bundle --minify --outfile=dist/assets/main.css
Copy-Item -LiteralPath 'public/index.html' -Destination 'dist/index.html' -Force
```

> [!NOTE]
> **Static Deployment & Verification Summary**
> - **Deployable Artifact:** `dist/` contains exactly three files—`index.html` (5.3 KB), `assets/main.css` (16.8 KB), and `assets/app.js` (5.81 MB)—ready for direct drag-and-drop upload to Cloudflare Pages, Netlify Drop, or offline archival viewing.
> - **Geometry & Clearance Checks:** All 16 Sculta assemblies (99 named parts, 122 primitives) verified watertight (`WT=ok NM=0`) with LSCM UVs; zero unintended overlaps (desk props ≥65.7 mm, furniture ≥120 mm, fairy-light Polaroids clear of bulbs/curtains/vignettes, 1,001-step digicam lift ≥57.4 mm); `node --check dist/assets/app.js` passed with zero syntax warnings.
> - **Headless Chromium WebGL2 Suite:** Verified all 33 GLSL shader programs compile and link with `0` WebGL/console errors across all 9 story scenes on desktop (`1280×720`), mobile portrait (`390×844` & `360×640`), and offline `file://` (zero external requests), with all three hotspots cleanly clear of UI on every viewport.

#### Dependencies, Licenses & Reproducibility Quick-Reference

| Component | Version / Spec | License & Role |
| :--- | :--- | :--- |
| **Three.js** | `0.187.0` | MIT License — WebGL2 scene graph, render targets, buffer geometry & shader uniform pipeline |
| **GSAP** | `3.15.1` | Standard GreenSock License — Iris transitions, intro/ending timelines & gooey droplet choreography |
| **esbuild** | `0.28.2` | MIT License (dev) — Fast IIFE bundler with inline binary `.glb` and data-URI texture loaders |
| **Sculta** | `0.4.7` | Parametric polyhedral CAD compiler exporting watertight glTF 2.0 `.glb` assets with LSCM UVs |
| **Audio & Shaders** | Custom Native | 100% procedural Web Audio API synthesis (`AudioManager.js`) & custom GLSL ES 3.00 shaders |

**Rebuild locally:** Run `npm install` followed by `npm run build` (or `.\build.ps1 -Watch` during authoring), then open `dist/index.html` directly in any modern WebGL2 browser or upload `dist/` to static hosting.

### 10.2 Final Rendered Scene Verification Gallery (WebGL2 · 1280 × 720)

Together with the Scene 1 cover hero, the eight frames below cover Shots 1–8 directly from the compiled production bundle in headless Chromium WebGL2 (UI chrome dimmed to inspect 3D geometry, smartphone ringing waves, college desk placement clearance, and surface bump lighting):

<table>
  <tbody>
    <tr>
      <td width="50%" valign="top">
        <img src="docs/images/shot1-phone-ad.jpg" alt="Scene 2 · The Advertisement (11:44 PM)" width="100%" />
        <br />
        <sub><strong>Scene 2 · The Advertisement (11:44 PM)</strong> — Sculpted smartphone on the woven quilt displaying the warm sponsored ad card, framed inside the cutaway room with the left-wall shelf, framed print, and open bedside nightstand lamp.</sub>
      </td>
      <td width="50%" valign="top">
        <img src="docs/images/shot2-phone-ring.jpg" alt="Scene 3 · The Call (11:46 PM)" width="100%" />
        <br />
        <sub><strong>Scene 3 · The Call (11:46 PM)</strong> — Active-call sage-gold waveform screen with haptic buzz vibration and three expanding concentric golden acoustic ring waves radiating across the quilt.</sub>
      </td>
    </tr>
    <tr>
      <td width="50%" valign="top">
        <img src="docs/images/shot3-island.jpg" alt="Exchange 1 · Voxel Island (11:48 PM)" width="100%" />
        <br />
        <sub><strong>Exchange 1 · Voxel Island (11:48 PM)</strong> — Floating terraced island with rocky underside, pitched-roof timber cabin, warm glowing window, stepping path, voxel tree, and post lanterns.</sub>
      </td>
      <td width="50%" valign="top">
        <img src="docs/images/shot4-mug.jpg" alt="Exchange 2 · Cocoa Mug (11:50 PM)" width="100%" />
        <br />
        <sub><strong>Exchange 2 · Cocoa Mug (11:50 PM)</strong> — Handmade cream stoneware mug with sage glazed rim, turned coaster, floating marshmallows in cocoa, stirring spoon, and animated curling scent ribbons.</sub>
      </td>
    </tr>
    <tr>
      <td width="50%" valign="top">
        <img src="docs/images/shot5-lantern.jpg" alt="Exchange 3 · Paper Lantern (11:52 PM)" width="100%" />
        <br />
        <sub><strong>Exchange 3 · Paper Lantern (11:52 PM)</strong> — Dark espresso shoji-lattice wood frame with arched brass handle surrounding a warm softly glowing rice-paper core and 16 orbiting kraft memory scraps.</sub>
      </td>
      <td width="50%" valign="top">
        <img src="docs/images/shot6-tree.jpg" alt="Exchange 4 · Christmas Tree (11:55 PM)" width="100%" />
        <br />
        <sub><strong>Exchange 4 · Christmas Tree (11:55 PM)</strong> — Five scalloped pine-and-sage tiers in a ribbed terracotta pot, 5-pointed golden star, twinkling ornaments, and two gift boxes with 3D crossed ribbons and bows.</sub>
      </td>
    </tr>
    <tr>
      <td width="50%" valign="top">
        <img src="docs/images/shot7-frame.jpg" alt="Exchange 5 · Portrait Frame (11:57 PM)" width="100%" />
        <br />
        <sub><strong>Exchange 5 · Portrait Frame (11:57 PM)</strong> — Stepped mitered walnut picture frame with inner brass fillet, museum cream mat board, rear easel stand, and dusty mauve film-grain backing.</sub>
      </td>
      <td width="50%" valign="top">
        <img src="docs/images/shot8-digicam.jpg" alt="Ending · Champagne Digicam (11:58 PM)" width="100%" />
        <br />
        <sub><strong>Ending · Champagne Digicam (11:58 PM)</strong> — Satin anodized champagne aluminum camera hovered above the window study desk alongside the glowing bedside nightstand lamp, keeping both interactive ending hotspots cleanly in view.</sub>
      </td>
    </tr>
  </tbody>
</table>

---

## Credits

**Final Project Digital Artifact**

### Project Team
- **Kiershey A. Ali**
- **Janna Wayne B. Cristino**
- **Mohammad Shaquelle D. Marmay**
- **Julmar M. Dimasindel**

### Development & Implementation
- **Kent Alexis T. Alia**

See [CREDITS.md](./CREDITS.md) for full software licenses and audio colophon.
