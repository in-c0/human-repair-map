# Film production lane (L1 greybox previs)

Status: workflow proof only. **Not approved art direction, not independently reviewed, not for publication.**
Genesis is a conceptual future technology; nothing here depicts an existing capability.

One scene file (`scene.json`) and one builder (`render.py`); modes change render settings only.

    blender -b --factory-startup -P render.py -- tune    <out>/tune     # 100 lighting iterations, no model calls
    blender -b --factory-startup -P render.py -- preview <out>/preview  # 240 frames, EEVEE 360p
    blender -b --factory-startup -P render.py -- hiprev  <out>/hiprev   # 5 frames, Cycles 1080p
    blender -b --factory-startup -P render.py -- prod    <out>/prod     # 240 frames, Cycles 1080p (not yet run)

The map shot is built from `public/graph/graph.json` (goals, capabilities, questions and their references).
Measured timings and the shared scene fingerprint are in `evidence/`. Renders live outside git.

Known gaps: no labels or typography, no sound, no web integration, no AI-video backend; the lighting
score is a luminance heuristic, not a judgement of quality; ChatGPT concept/motion review (USH and
uiux-workflow Stages 1-4) not done.
