import base64
import io
import json
import subprocess
import tempfile
import unittest
from unittest.mock import patch
from PIL import Image
import vision


class TestVision(unittest.TestCase):
    def setUp(self):
        self.row = dict(_id="1790000000.1-abc123", kamera="garage", ts=1790000000, tid="a")

    def test_scoped(self):
        for obs in ([], [self.row]*2):
            with self.assertRaises(ValueError):
                vision.sequence(dict(observations=obs),"a")
        for field in ("kamera","_id"):
            with self.assertRaises(ValueError):
                vision.frames(dict(self.row, **{field:"../file"}))

    def test_mp4(self):
        with tempfile.TemporaryDirectory() as d:
            path = vision.Path(d)/"test.mp4"
            subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","testsrc2=s=320x180:r=10:d=3",
                            "-c:v","mpeg4",str(path)],check=True)
            with patch.object(vision,"archived",side_effect=FileNotFoundError), patch.object(
                    vision,"get",side_effect=[b"{}",path.read_bytes()]) as get:
                out = vision.sequence({"observations":[self.row]},"a")
                self.assertEqual(get.call_args.args[0],"garage/start/1789999999/end/1790000011/clip.mp4")
                self.assertEqual(json.loads(out[0].text)["bilder"],6)
                self.assertEqual(Image.open(io.BytesIO(base64.b64decode(out[1].data))).size,(1280,1264))
