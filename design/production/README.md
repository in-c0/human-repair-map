# Production lane (L1 greybox previs)

Status: **greybox previs. Workflow proof only. Not art-directed, not reviewed, not published.**
Genesis is a conceptual future technology; nothing here depicts an existing capability.

One scene file (`scene.json`) and one builder (`render.py`); modes change render settings only
(engine, resolution, samples, frame list, sensor fit). Cameras, timeline and geometry are shared, and
every receipt carries the same scene fingerprint (`cfe52f0f879a`).

## Exemption this lane runs under

A portfolio-wide video freeze is on. The owner allowed one narrow exemption on 2026-12-23 (Project-harness
`POLICY.md`, "Greybox previs exemption"; check: `assertPrevisAllowed` in in-c0/opm `lib/video-freeze.mjs`).
`scene.json` declares it in the `previs` block and `previs_gate.py` re-implements the check; `render.py`,
`run.py` and `deliver.py` refuse to run without it. All seven conditions must hold:

1. `kind` is `greybox-previs`: untextured geometry, camera and timing only.
2. Every frame carries the slate `PREVIS — not a film` (burned in by Blender's render stamp, with a second
   line: "Genesis is a conceptual future technology, not an existing capability").
3. `materials` is `untextured`: `render.py` asserts there is no image datablock and no texture node.
4. `sound` is `false`: no audio is made; the mp4s have a single video stream.
5. `published` is `false`: nothing is deployed, uploaded or shown outside in-c0.
6. `audience` is `in-c0`. This repository is public, so **no render, frame, mp4, gif or screenshot is
   committed here**. Only code, scene data, tests and json receipts are. Renders live outside git.
7. `generativeVideo` is `false`: no generative or AI video tool, no image generation, no stock footage.

Nobody reports the output as video quality. Stages 1-6 still gate anything beyond greybox.

## Commands

    blender -b --factory-startup -P render.py -- tune    <out>/tune     # 100 lighting iterations, no model calls
    blender -b --factory-startup -P render.py -- preview <out>/preview  # 240 frames, EEVEE 640x360
    blender -b --factory-startup -P render.py -- preview-vertical <out>/preview-vertical  # same scene, 360x640
    blender -b --factory-startup -P render.py -- hiprev  <out>/hiprev   # 5 frames, Cycles 1080p
    blender -b --factory-startup -P render.py -- prod    <out>/prod     # 240 frames, Cycles 1080p (never run)
    blender -b --factory-startup -P render.py -- preview <out>/x 97-144 # optional frame range
    blender -b --factory-startup -P render.py -- slatecheck evidence preview   # slate on/off difference, numbers only

Measured runs (wall time, peak RSS, CPU, output hashes; Linux `/proc`), assembly and checks:

    python3 run.py --blender <blender> --mode preview --out <root>/preview --receipt evidence/preview-linux-container.json
    python3 run.py --blender <blender> --mode preview --frames 97-144 --procs 4 --out <root>/conc4
    python3 deliver.py <root> <deliver-dir>      # two silent h264 mp4s, 6 preview frames, 5 hiprev frames, manifest.json
    python3 verify.py <deliver-dir>              # fails on fake artifacts
    python3 -m unittest discover -s design/production/tests -v
    PREVIS_DELIVER=<deliver-dir> PREVIS_BLENDER=<blender> python3 -m unittest discover -s design/production/tests -v

`preview-vertical` is a true re-render: resolution 360x640 and `sensor_fit: HORIZONTAL`, so the horizontal
field of view of every shot is the same as in 16:9 and the frame gains height. It is not a crop.

The map shot is built from `public/graph/graph.json` (goals, capabilities, questions and their references).
Lighting uses a local `tune` run if there is one, otherwise the recorded values in `evidence/tune-summary.json`.

## Measured timings

Each number is one run (n=1). The two machines are not comparable render targets; the table shows what was
measured, not a benchmark.

| Mode | Mac run (PR #49, receipts in `evidence/*-receipt.json`) | Linux container, 4 CPU, 15.7 GB, no GPU (2026-12-22/23) |
|---|---|---|
| preview, 240 frames, 640x360, EEVEE 16 samples | 60.3 s, 0.25 s/frame | 1788.2 s wall, 7.45 s/frame, 0.134 frames/s, peak RSS 2457 MB |
| preview-vertical, 240 frames, 360x640 | not run | 1582.8 s wall, 6.59 s/frame, 0.152 frames/s, peak RSS 2379 MB |
| hiprev, 5 frames, 1920x1080, Cycles 96 samples | 78.4 s, 15.68 s/frame (Metal GPU) | 788.0 s wall, 157.4 s/frame, peak RSS 2035 MB (CPU) |
| tune, 100 iterations | 38.0 s | not run (recorded values reused) |
| prod | never run | never run |

Backend actually used here: Blender 4.5.18 LTS from the official tarball (sha256 checked). EEVEE ran as
`BLENDER_EEVEE_NEXT` (the name of the EEVEE engine in Blender 4.2-4.5) on Mesa llvmpipe through headless
EGL, which is a CPU rasteriser, not a GPU. Cycles ran on CPU with OpenImageDenoise. The Mac receipts do
not record a Blender version, so the engine build may differ from the Mac run; the scene fingerprint is
identical (`cfe52f0f879a` in all receipts), pixel output was not compared.

Serial against concurrent, same 48-frame slice (frames 97-144 of preview), `evidence/concurrency-linux-container.json`:

| Processes | Wall s | Frames/s | Peak total RSS | CPU use of 4 cores |
|---|---|---|---|---|
| 1 x 48 frames | 362.9 | 0.132 | 2394 MB | 78% |
| 2 x 24 frames | 283.9 | 0.169 | 4612 MB | 92% |
| 4 x 12 frames | 252.7 | 0.190 | 8277 MB | 98% |

n=1 each on a 4-CPU container without a GPU. llvmpipe already uses several threads in one process, so
splitting buys about 1.4x for about 3.5x the memory. This does not transfer to the owner's M1 Max, where
EEVEE runs on the GPU. All 48 frames were byte-identical across the three runs and the full preview run.

## Evidence

`evidence/*-linux-container.json`: command, start/end UTC, wall seconds, peak memory, CPU seconds, output
sha256 and byte size, machine, Blender version, engine and device actually used, fingerprint.
`evidence/slatecheck-*.json`: where the slate step changes pixels (one frame rendered with and without it
in a temp dir that is deleted). `evidence/deliver-manifest-linux-container.json`: sha256 and sizes of the
files in the private deliver folder. `evidence/viewer-check-linux-container.json`: browser check of the
private viewer page. `evidence/strip-hiprev.jpg` predates the exemption (PR #49) and is the only image in
this folder; no new one is added.

## Known gaps

- No sound, by rule.
- No art direction, no labels or typography beyond the slate. Materials are plain untextured colours from
  PR #49 (bone, dark, steel, one blue emissive ring and blue graph edges), not a neutral grey.
- Not reviewed by anyone. The author made no judgement of how it looks; the lighting score from `tune` is
  a luminance heuristic.
- The slate covers the top-left of the frame and overlaps the top of the map in shot 3.
- The vertical framing is a mechanical sensor-fit change, not a composed 9:16 layout.
- `prod` has never been run. `tune` was not re-run on Linux.
- Pixel-level agreement with the Mac renders was not checked (no Mac frames are in the repository, and the
  Mac Blender version is unknown).
- The viewer page exists only in the private deliver folder; it is not part of the public site.
- ChatGPT concept/motion review (USH and uiux-workflow Stages 1-4) not done.
