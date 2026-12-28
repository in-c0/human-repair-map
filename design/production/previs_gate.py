"""Greybox previs gate. Local re-implementation of `assertPrevisAllowed` in in-c0/opm
lib/video-freeze.mjs (owner decision 2026-12-23, Project-harness POLICY.md "Greybox previs
exemption"). Pure Python, no Blender import, so render.py and the tests share one check.

    python3 previs_gate.py scene.json     # exit 0 if the declaration is valid
"""
import json, sys

PREVIS_SLATE = 'PREVIS \u2014 not a film'
CONDITIONS = (
    ('kind', 'greybox-previs', 'kind must be "greybox-previs"'),
    ('slate', PREVIS_SLATE, f'every frame must carry the slate "{PREVIS_SLATE}"'),
    ('materials', 'untextured', 'materials must be "untextured" (geometry, camera and timing only)'),
    ('sound', False, 'sound must be false'),
    ('published', False, 'published must be false'),
    ('audience', 'in-c0', 'audience must be "in-c0"'),
    ('generativeVideo', False, 'generativeVideo must be false'),
)


def violations(d):
    d = d if isinstance(d, dict) else {}
    # `is` for booleans: 0, "" and None are not False
    return [msg for key, want, msg in CONDITIONS
            if not (d.get(key) is want if isinstance(want, bool) else d.get(key) == want)]


def assert_previs_allowed(d):
    bad = violations(d)
    if bad:
        raise SystemExit('Not a greybox previs, so the video freeze applies: ' + '; '.join(bad))
    return d


def wrap(text, width):
    lines, cur = [], ''
    for word in text.split():
        if cur and len(cur) + 1 + len(word) > width:
            lines.append(cur); cur = word
        else:
            cur = (cur + ' ' + word).strip()
    return lines + ([cur] if cur else [])


if __name__ == '__main__':
    assert_previs_allowed(json.load(open(sys.argv[1])).get('previs'))
    print('previs declaration ok')
