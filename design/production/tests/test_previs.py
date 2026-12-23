"""Previs lane tests. Standard library + ffmpeg only.

    python3 -m unittest discover -s design/production/tests -v
    PREVIS_DELIVER=<deliver-dir> python3 -m unittest discover -s design/production/tests -v
    PREVIS_BLENDER=<blender>     ... also renders one frame with and without the slate step (temp dir)

Without PREVIS_DELIVER the real-artifact test is skipped (renders are never in git); the fake-artifact
tests always run and must be rejected by the same checker."""
import json, os, shutil, subprocess, sys, tempfile, unittest

PROD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PROD)
import previs_gate, verify

SCENE = json.load(open(os.path.join(PROD, 'scene.json')))
EV = os.path.join(PROD, 'evidence')
MEDIA = ('.mp4', '.mov', '.webm', '.gif', '.png', '.jpg', '.jpeg', '.mkv', '.m4v', '.avi', '.wav', '.mp3', '.aac', '.flac', '.ogg')
PRE_EXISTING = {'design/production/evidence/strip-hiprev.jpg'}  # committed on main before this branch (#49)
FONT = next((p for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf', '/System/Library/Fonts/Menlo.ttc') if os.path.exists(p)), None)


class Gate(unittest.TestCase):
    good = dict(kind='greybox-previs', slate='PREVIS \u2014 not a film', materials='untextured', sound=False, published=False, audience='in-c0', generativeVideo=False)

    def test_scene_declaration_passes(self):
        self.assertEqual(previs_gate.violations(SCENE.get('previs')), [])

    def test_seven_conditions(self):
        self.assertEqual(len(previs_gate.CONDITIONS), 7)
        self.assertEqual(previs_gate.violations(self.good), [])

    def test_one_negative_case_per_condition(self):
        wrong = dict(kind='film', slate='PREVIS - not a film', materials='textured', sound=True, published=True, audience='public', generativeVideo=True)
        for key, value in wrong.items():
            with self.subTest(condition=key):
                bad = previs_gate.violations({**self.good, key: value})
                self.assertEqual(len(bad), 1, bad)
                with self.assertRaises(SystemExit): previs_gate.assert_previs_allowed({**self.good, key: value})

    def test_missing_or_falsy_is_not_false(self):
        self.assertEqual(len(previs_gate.violations(None)), 7)
        self.assertEqual(len(previs_gate.violations({})), 7)
        for key in ('sound', 'published', 'generativeVideo'):
            for value in (0, None, '', 'false'):
                self.assertEqual(len(previs_gate.violations({**self.good, key: value})), 1, (key, value))

    def test_render_py_refuses_without_declaration(self):
        src = open(os.path.join(PROD, 'render.py')).read()
        gate = src.index("previs_gate.assert_previs_allowed(S.get('previs'))")
        self.assertLess(gate, src.index('bpy.ops'), 'the gate must run before any Blender operation')
        self.assertIn("assert sc.render.use_stamp and sc.render.stamp_note_text.startswith(PREVIS['slate'])", src)
        with tempfile.TemporaryDirectory() as t:
            p = os.path.join(t, 'scene.json'); json.dump({k: v for k, v in SCENE.items() if k != 'previs'}, open(p, 'w'))
            r = subprocess.run([sys.executable, os.path.join(PROD, 'previs_gate.py'), p], capture_output=True, text=True)
            self.assertNotEqual(r.returncode, 0); self.assertIn('video freeze applies', r.stderr)

    def test_no_textures_or_sound_in_builder(self):
        src = open(os.path.join(PROD, 'render.py')).read()
        for word in ('ShaderNodeTex', 'images.load(os.path.join(HERE', 'sound', 'audio', 'sequence_editor'):
            self.assertNotIn(word, src)
        self.assertIn('previs must be untextured', src)

    def test_modes_share_scene_data(self):
        allowed = {'engine', 'size', 'samples', 'frames', 'sensor_fit'}
        for name, m in SCENE['modes'].items():
            self.assertLessEqual(set(m), allowed, name)
        self.assertEqual(SCENE['modes']['preview-vertical']['size'], SCENE['modes']['preview']['size'][::-1])


class Receipts(unittest.TestCase):
    def test_every_receipt_has_the_same_fingerprint(self):
        problems = []; fps = verify.check_receipts(problems)
        self.assertEqual(problems, []); self.assertEqual(len(fps), 1)
        files = set(next(iter(fps.values())))
        for f in ('preview-receipt.json', 'hiprev-receipt.json', 'preview-linux-container.json', 'preview-vertical-linux-container.json', 'hiprev-linux-container.json', 'concurrency-linux-container.json'):
            self.assertIn(f, files)

    def test_receipts_carry_the_declaration_and_measurements(self):
        for f in ('preview-linux-container.json', 'preview-vertical-linux-container.json', 'hiprev-linux-container.json'):
            d = json.load(open(os.path.join(EV, f)))
            self.assertEqual(previs_gate.violations(d['previs']), [], f)
            self.assertEqual(d['slate_lines'][0], previs_gate.PREVIS_SLATE)
            self.assertEqual(d['exit_codes'], [0] * d['processes']); self.assertEqual(d['missing_frames'], [])
            for k in ('command', 'start_utc', 'end_utc', 'wall_seconds', 'peak_total_rss_mb', 'output_manifest_sha256', 'output_bytes', 'machine', 'blender', 'engine_used'):
                self.assertTrue(d.get(k), (f, k))

    def test_slatecheck_receipts(self):
        for mode in ('preview', 'preview-vertical', 'hiprev'):
            d = json.load(open(os.path.join(EV, f'slatecheck-{mode}.json'))); w, h = d['size']; x0, y0, x1, y1 = d['slate_bbox_xyxy_topleft']
            self.assertEqual([w, h], SCENE['modes'][mode]['size'])
            self.assertGreater(d['changed_pixels'], 200)
            self.assertLess((x1 - x0) * (y1 - y0), 0.25 * w * h, 'the slate step must change the slate area only')
            self.assertLess(d['repeat_render_changed_pixels'], d['changed_pixels'] / 10, 'difference must come from the slate, not render noise')


class Git(unittest.TestCase):
    def test_no_media_committed_under_design_production(self):
        root = subprocess.run(['git', 'rev-parse', '--show-toplevel'], cwd=PROD, capture_output=True, text=True).stdout.strip()
        files = subprocess.run(['git', 'ls-files', 'design/production'], cwd=root, capture_output=True, text=True, check=True).stdout.split('\n')
        media = {f for f in files if f.lower().endswith(MEDIA)}
        self.assertEqual(media - PRE_EXISTING, set(), 'renders must stay out of the public repository')

    def test_no_workflow_or_deploy_files_added(self):
        self.assertFalse(os.path.exists(os.path.join(PROD, 'index.html')), 'the viewer page lives in the private deliver folder only')


def ff(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], check=True)


@unittest.skipUnless(shutil.which('ffmpeg') and FONT, 'needs ffmpeg and a monospace font')
class FakeArtifacts(unittest.TestCase):
    """Synthetic fixtures (ffmpeg test sources in a temp dir), not renders. Each must be rejected for its own reason."""
    W, H = 640, 360

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix='previs-fake-')
        cls.slate = dict(slate_bbox_xyxy_topleft=[0, 0, 300, 40], slate_white_fraction=0.0)
        text = f"drawbox=x=0:y=0:w=300:h=40:color=black:t=fill,drawtext=fontfile={FONT}:text='PREVIS -- not a film':fontcolor=white:fontsize=20:x=4:y=8"
        moving = f'testsrc2=size={cls.W}x{cls.H}:rate=24:duration=10'
        enc = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast']
        cls.p = staticmethod(lambda name: os.path.join(cls.tmp, name))
        ff('-f', 'lavfi', '-i', moving, '-vf', text, '-an', *enc, cls.p('good.mp4'))
        ff('-f', 'lavfi', '-i', moving, '-an', *enc, cls.p('noslate.mp4'))
        ff('-f', 'lavfi', '-i', f'color=black:size={cls.W}x{cls.H}:rate=24:duration=10', '-vf', text, '-an', *enc, cls.p('black.mp4'))
        ff('-f', 'lavfi', '-i', f'testsrc2=size={cls.W}x{cls.H}:rate=24:duration=1', '-vf', text + ',loop=loop=-1:size=1:start=0', '-t', '10', '-an', *enc, cls.p('constant.mp4'))
        ff('-f', 'lavfi', '-i', moving, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-vf', text, '-shortest', '-c:a', 'aac', *enc, cls.p('audio.mp4'))
        ff('-f', 'lavfi', '-i', f'testsrc2=size={cls.W}x{cls.H}:rate=24:duration=4', '-vf', text, '-an', *enc, cls.p('short.mp4'))
        ff('-f', 'lavfi', '-i', f'testsrc2=size=320x180:rate=24:duration=10', '-vf', text, '-an', *enc, cls.p('small.mp4'))
        ff('-f', 'lavfi', '-i', moving, '-vf', f"drawbox=x=0:y=0:w=300:h=40:color=black:t=fill,drawtext=fontfile={FONT}:text='%{{n}}':fontcolor=white:fontsize=30:x=4+mod(n*7\\,200):y=4", '-an', *enc, cls.p('movingslate.mp4'))
        st = verify.slate_stats(verify.gray_frames(cls.p('good.mp4'), cls.W, cls.H)[0], cls.W, cls.slate['slate_bbox_xyxy_topleft'])
        cls.slate['slate_white_fraction'] = st['white']

    @classmethod
    def tearDownClass(cls): shutil.rmtree(cls.tmp, ignore_errors=True)

    def problems(self, name):
        out = []; verify.check_video(self.p(name), self.W, self.H, self.slate, out); return out

    def test_control_passes(self): self.assertEqual(self.problems('good.mp4'), [])
    def test_missing_file(self): self.assertTrue(any('missing' in x for x in self.problems('nope.mp4')))
    def test_no_slate(self): self.assertTrue(any('no slate' in x for x in self.problems('noslate.mp4')))
    def test_black(self): self.assertTrue(any('black or flat' in x for x in self.problems('black.mp4')))
    def test_constant(self): self.assertTrue(any('constant' in x for x in self.problems('constant.mp4')))
    def test_audio_stream(self): self.assertTrue(any('audio stream' in x for x in self.problems('audio.mp4')))
    def test_wrong_duration(self): self.assertTrue(any('duration' in x for x in self.problems('short.mp4')))
    def test_wrong_resolution(self): self.assertTrue(any('expected 640x360' in x for x in self.problems('small.mp4')))
    def test_slate_not_fixed(self): self.assertTrue(self.problems('movingslate.mp4'))

    def test_empty_deliver_dir_fails(self):
        with tempfile.TemporaryDirectory() as t:
            bad = verify.check_deliver(t)
            self.assertTrue(any('previs-16x9.mp4: missing' in x for x in bad)); self.assertTrue(any('previs-9x16.mp4: missing' in x for x in bad))


@unittest.skipUnless(os.environ.get('PREVIS_DELIVER'), 'set PREVIS_DELIVER=<deliver-dir> to check real outputs (never in git)')
class RealArtifacts(unittest.TestCase):
    def test_deliver_folder(self):
        self.assertEqual(verify.check_deliver(os.environ['PREVIS_DELIVER']), [])

    def test_manifest_matches_files(self):
        import hashlib
        d = os.environ['PREVIS_DELIVER']; man = json.load(open(os.path.join(d, 'manifest.json')))
        self.assertEqual(previs_gate.violations(man['previs']), [])
        kinds = [i['file'] for i in man['items']]
        self.assertEqual(sum(f.endswith('.mp4') for f in kinds), 2)
        self.assertEqual(sum(f.startswith('frame-') for f in kinds), 6); self.assertEqual(sum(f.startswith('hiprev-') for f in kinds), 5)
        for i in man['items']:
            self.assertEqual(hashlib.sha256(open(os.path.join(d, i['file']), 'rb').read()).hexdigest(), i['sha256'], i['file'])
        committed = json.load(open(os.path.join(EV, 'deliver-manifest-linux-container.json')))
        self.assertEqual(committed['items'], man['items'])
        self.assertEqual({e.lower() for e in map(lambda f: os.path.splitext(f)[1], os.listdir(d))} & {'.wav', '.mp3', '.aac', '.m4a', '.flac', '.ogg'}, set())


@unittest.skipUnless(os.environ.get('PREVIS_BLENDER'), 'set PREVIS_BLENDER=<blender> to render one frame with and without the slate step')
class SlateStep(unittest.TestCase):
    def test_slate_step_changes_only_the_slate_area(self):
        with tempfile.TemporaryDirectory() as t:
            r = subprocess.run([os.environ['PREVIS_BLENDER'], '-b', '--factory-startup', '-P', os.path.join(PROD, 'render.py'), '--', 'slatecheck', t, 'preview'], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stdout[-2000:])
            self.assertEqual([f for f in os.listdir(t) if not f.endswith('.json')], [], 'no frame may be left behind')
            d = json.load(open(os.path.join(t, 'slatecheck-preview.json'))); ref = json.load(open(os.path.join(EV, 'slatecheck-preview.json')))
            self.assertGreater(d['changed_pixels'], 200); self.assertEqual(d['slate_bbox_xyxy_topleft'], ref['slate_bbox_xyxy_topleft'])
            self.assertEqual(d['fingerprint'], ref['fingerprint'])


if __name__ == '__main__': unittest.main()
