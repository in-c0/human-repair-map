# Independent visual review — "Genesis Human" greybox previs

Start 2026-12-23T01:17:25Z · End 2026-12-23T01:20:25Z (UTC). Reviewer: AI visual check (Claude), not the maker.
This is an AI visual check. Cinematic quality cannot be judged from greybox. No sound exists to check (no audio stream).
Subject folder (read-only, untouched): /tmp/claude-0/s/241436040332/scratchpad/film/deliver/

## Verdict
- slate rule: PASS (240/240 frames in both videos, all 11 PNGs)
- no-audio: PASS (each mp4 has exactly one stream, h264 video)
- untextured: CANNOT_TELL from pixels (no image texture visible; but glossy/reflective surfaces, emissive elements, blue-tinted moody lighting, depth of field)
- overall: FUNCTIONALLY_VERIFIED — not VISUALLY_VERIFIED. Blocking defects: D1 D2 D3 D4 D5 D6 D7 below.

## Technical (ffprobe -count_frames)
| file | streams | codec | size | fps | frames | duration |
|---|---|---|---|---|---|---|
| previs-16x9.mp4 | 1 (video) | h264 yuv420p | 640x360 | 24/1 | 240 | 10.000 s |
| previs-9x16.mp4 | 1 (video) | h264 yuv420p | 360x640 | 24/1 | 240 | 10.000 s |

## Method
- All 240 frames of both videos extracted to PNG. Viewed at native size: frames 1,12,24,…,240 plus 73 and 169 (23 per video, 46 total; 9:16 viewed as unscaled side-by-side sheets), the 6 preview PNGs, 5 hiprev PNGs, 4 viewer screenshots, 3 of my own Playwright screenshots.
- Slate, programmatic: crop slate box (16:9: 0,0–556,33; 9:16: 0,0–340,47), binarise white text (min RGB>150), compare mask to frame 1 for every frame; fail if >3% text pixels differ, text area <90%, or mean abs diff >4. Result: 0 failures; worst mismatch 4 px (16:9) / 1 px (9:16) out of 2925 / 2412 text pixels. Slate is static and identical in all 480 frames.
- Cuts/continuity: mean abs frame-to-frame difference outside the slate.
- Viewer: Playwright headless Chromium, 1280x800 and 390x844, DSF 1.

## What is visible
### s1-macro (1–72)
16:9: extreme close-up of part of a large grey ring: a band of regular dark slots/teeth, a thin bright blue-white arc at far left, right 30% of the frame empty dark blue-grey. Very slow drift (mean diff 0.73); frames 1 and 72 are nearly the same picture. A viewer cannot tell what the object is. The object runs straight under the slate bar at the top. Heavy render grain on the grey surfaces.
9:16: same close-up, more of the curve, plus a pale slab crossing the bottom 20%. Still not identifiable. Right third empty.
### s2-pullback (73–168)
16:9: hard cut to two fat off-white rings side by side with a slotted drum between them and a flat slab (table) passing through, on a dark glossy floor; camera pulls back until the whole object sits mid-frame. Reads as a CT/MRI-type scanner with a patient table — identifiable from about f96. f73–f108: left ring cut off by the left edge, top of the rings hidden under the slate, bottom cut off. Whole object clear of the slate only from about f132. Bright white hotspot on the floor in front of the object from f96 on. Floor edge / background corner visible (f144–168).
9:16: same move; object fully in frame from f73, but by f132–168 it occupies roughly the middle 20% of the height; top ~35% and bottom ~40% are empty dark. A blurry grey smudge floats in the empty bottom area (f120–f216), unexplained. Floor edge visible as a diagonal at lower left.
### s3-map (169–240)
16:9: no cut. Same camera; the scanner sinks/shrinks into the floor (f180 shows only the top halves of the rings, table gone) while white dots appear; by f192 the scanner is gone and there is a left column of ~10 larger white dots, a central grid block of small dots, a sparse right column, and thin light-blue curved lines growing left→right through the grid until they connect all three (f228–240). Reads as an abstract node/network diagram; nothing says what it maps. The floor hotspot stays as the brightest thing in frame, bottom-left, unrelated to the diagram. The top rows of dots and lines are under the slate at f192–f216 (clear by f228). One line at lower right ends in mid-air short of the right column (hiprev f240, ~x1320,y908 of 1920x1080).
9:16: the diagram is a small band in the middle (~25% of height), dots 1–2 px, lines barely visible; everything else is empty dark plus hotspot and smudge.

## Defects
- D1 Cut 168/169 does not exist as a cut. Frame diff 168→169 = 0.03 (16:9) / 0.01 (9:16) versus 63.9 / 59.8 at 72/73. Frames 167–170 are near-duplicates (a ~4-frame hold). s3 is a continuation of s2 with an in-shot transition, not a new shot. Cut 72/73 lands exactly as stated.
- D2 Slate covers content: 16:9 f1–f72 (object under bar), f73–~f120 (ring tops), f192–f216 (top rows of the dot map). 9:16 not affected in s2/s3.
- D3 Subject cut off by frame: 16:9 f73–f108 (left ring, top and bottom).
- D4 s1 subject unidentifiable in both aspects, f1–f72; near-static.
- D5 Geometry passing through the floor: scanner sinks through the floor plane f170–~f190 (both aspects; seen at f180).
- D6 Hotspot: clipped-white patch on the floor f96–f240 (max luma 248–255; ~0.5–0.9% of the 16:9 frame), competes with the subject, and outlives the scanner it seems to belong to.
- D7 9:16 is not a usable vertical composition for s2-late and s3: subject ~20–25% of frame height, the rest empty; map dots/lines too small to read at 360x640; stray grey smudge in the bottom area f120–f216. It is a re-render with a wider vertical view of the same camera, not a re-framed shot. s1 9:16 is the only vertical shot that fills the frame.
- D8 Reads as more than greybox: blue-tinted low-key lighting (mean RGB e.g. 34/40/52 at f240), glossy black base and reflective floor, emissive white dots and light-blue lines, a glowing blue-white arc in s1, depth of field. No image textures seen, so "untextured" may be literally true, but the look is a lit product render, not neutral grey boxes.
- D9 Hiprev differs in kind from preview: 1920x1080, denoised and smooth, strong depth-of-field blur (f0001, f0072 soft throughout), clean mirror reflections of dots on the floor (f0200, f0240), lacquer-like black base (f0130). Preview frames are grainy with speckle on the floor. Hiprev stills look closer to a finished render; the slate is what keeps them from being mistaken for one. hiprev f0130 ring top touches the slate.
- D10 Render noise: visible grain/speckle on grey surfaces and floor in all preview frames (boils between frames; not a brightness flicker — max luma step inside a shot is 2.4 at f177→178).
- D11 Viewer: at 1280 px the two players stack vertically (the long 9:16 caption widens its figure), leaving a large empty area; timeline and jump buttons sit at y≈1125–1222, below an 800 px fold. At 390 px the timeline label "s1-macro · 0.0 s" is clipped at the right edge and the playhead line runs through label text. Supplied screenshots viewer-s1-macro.png and viewer-s2-pullback.png were captured with a loading spinner over both videos; viewer-mobile.png shows a spinner remnant.
- D12 Page headline "Can we repair everything?" is a film-style tagline on a page meant to say this is not a film; it is immediately followed by the disclaimer, so not a rule breach, but it is the largest text on the page.

No black frames, no fully blown-out frames, no tilt problems, no brightness flicker found. Motion inside each shot is continuous (no jumps; top intra-shot diffs are the s3 line-growth f216–220 at ~9.5).
Preview PNGs match video frames 36/120/204 in both aspects (mean abs diff 1.4–1.8, closest frame is the named one).

## Viewer page
- Loads with no console errors, warnings, page errors or failed requests at both sizes. Both videos reach readyState 4, duration 10 s, muted, no audio bytes decoded.
- "PREVIS — not a film" is the page h1 and the <title>; second slate line and a disclaimer paragraph follow; footer repeats untextured/no sound/not published.
- Controls: 3 timeline segments + 3 "Jump to" buttons + "Play / pause both". Tested: jump s2 → both videos t=3.00, readout "frame 73 · shot s2-pullback"; jump s3 → 7.00, frame 169; jump s1 → 0.00, frame 1; timeline segment click works; play advances both in sync (4.506 / 4.506 s after 1.5 s).
- No horizontal overflow at 1280 or 390 (scrollWidth == clientWidth). Layout issues: D11.
