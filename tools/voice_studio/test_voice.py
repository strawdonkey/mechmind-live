import os
import subprocess
import unittest
from unittest.mock import patch, MagicMock

os.environ["VOICE_PASSWORD"]="test-local-not-used-in-prod"
os.environ["VOICE_HOST"]="testserver"
import app
from fastapi.testclient import TestClient

class VoiceTests(unittest.TestCase):
    def setUp(self):
        self.c=TestClient(app.app,base_url="https://testserver")
        self.c.auth=("voice",app.PASSWORD)
        self.c.headers["X-MechMind-Voice"]="1"

    def test_auth(self):
        self.assertEqual(TestClient(app.app,base_url="https://testserver").get("/").status_code,401)
        self.assertEqual(self.c.get("/").status_code,200)
        self.assertEqual(self.c.get("/static/voice.js").status_code,200)
        self.assertEqual(self.c.get("/api/status",headers={"Origin":"https://elsewhere.test"}).status_code,403)
        del self.c.headers["X-MechMind-Voice"]
        self.assertEqual(self.c.post("/api/speech",content=b"x").status_code,403)

    def test_grounding(self):
        job=app.Task(title="Beställ däck",vehicle_hint="WR 589",plate="WRX589",question=None,
                     ticket_hint=None,assignee_hint=None,time_hint=None,lift_hint=None)
        task=app.grounded(job,"WR 589")
        self.assertIsNone(task["plate"])
        self.assertIsNone(task["ticket_id"])
        self.assertTrue(task["question"])
        job.plate="ABC 12a"
        self.assertEqual(app.grounded(job,"Gäller ABC 12A.")["plate"],"ABC12A")

    def test_formats(self):
        for fmt,codec in [("webm","libopus"),("mp4","aac"),("wav","pcm_s16le"),("mp3","libmp3lame")]:
            with app.tempfile.TemporaryDirectory() as d:
                f=app.Path(d)/("test."+fmt)
                subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","sine=d=1","-c:a",codec,str(f)],check=True)
                samples=app.decode(f.read_bytes())
                self.assertLess(abs(16000-len(samples)),1100)
        with self.assertRaises(app.HTTPException):app.decode(b"junk")

    def test_speech(self):
        sound=subprocess.check_output(["ffmpeg","-v","error","-f","lavfi","-i","sine=d=1","-f","wav","pipe:1"])
        with patch.object(app,"whisper_state",return_value="klar"),patch.object(app,"speech_model") as m:
            m.return_value.transcribe.return_value=([MagicMock(text="Lyft två")],None)
            self.assertEqual(self.c.post("/api/speech",content=sound).json()["text"],"Lyft två")

    def test_proposal(self):
        args=dict(text="Boka Tim och WR 589",model=app.MODELS[0])
        with patch.object(app,"available",return_value=list(app.MODELS)),patch.object(app,"gpu_check"),patch.object(app.httpx,"Client") as client:
            response=client.return_value.__enter__.return_value.post.return_value
            response.json.return_value={"message":{"content":'{"tasks":[]}' }}
            r=self.c.post("/api/suggest",json=args)
            self.assertEqual(r.json()["status"],"draft")
            response.json.return_value={"message":{"content":'{"tasks":[{"ticket_id":"fake"}]}' }}
            self.assertEqual(self.c.post("/api/suggest",json=args).status_code,502)
            self.assertEqual(self.c.post("/api/suggest",json=dict(args,model="foo")).status_code,422)

    def test_ajax_guard(self):
        with patch.object(app.subprocess,"check_output",return_value="/bin/llama-server"):
            with self.assertRaises(app.HTTPException) as exc:app.gpu_check()
            self.assertEqual(exc.exception.status_code,409)

class ChatTests(unittest.TestCase):
    setUp = VoiceTests.setUp
    def test_chat(self):
        with patch.object(app,"available",return_value=[app.MODELS[0]]), patch.object(app,"gpu_check"), patch.object(app.httpx,"Client") as http:
            post=http.return_value.__enter__.return_value.post
            post.return_value.json.return_value={"message":{"content":"Test."}}
            answer=self.c.post("/api/ask",json={"text":"Test","model":app.MODELS[0]})
            self.assertEqual(answer.json()["answer"],"Test.")
            self.assertNotIn("format",post.call_args.kwargs["json"])
            self.assertEqual(post.call_args.kwargs["json"]["keep_alive"],0)
