import ast
from pathlib import Path
from types import SimpleNamespace
import unittest

# Isolate pure functions without loading HA.
module = ast.parse((Path(__file__).parents[1]/"custom_components/mechmind_live/voice.py").read_text())
module.body = [x for x in module.body if isinstance(x,ast.FunctionDef) or
               isinstance(x,ast.Import) and x.names[0].name in ("ssl","json","re","base64","ipaddress")]
exec(compile(module,"voice.py","exec"))
class TestVoice(unittest.TestCase):
    def setUp(self):
        self.states = {"sensor.mm_live_"+k: SimpleNamespace(state=str(v),attributes={})
                       for k,v in dict(enter=5,leave=4,total=9).items()}
    def read(self,q=""):
        return report(self.states,"2026-12-30",q)
    def test_in_out(self):
        self.assertIn("5 in och 4 ut",self.read("Hur många bilar kom in idag?"))
    def test_missing(self):
        self.states.pop("sensor.mm_live_enter")
        self.assertIn("saknas", self.read())
    def test_zero(self):
        for v in self.states.values():
            v.state="0"
        self.assertIn("0 in och 0 ut", self.read())
    def test_scope(self):
        self.assertNotIn("5 in",self.read("Hur många igår?"))
    def test_conflict(self):
        self.states["sensor.mm_live_total"].attributes["days"]=[dict(date="2026-12-30",enter=1,leave=2)]
        self.assertIn("skiljer",self.read())
    def test_reject(self):
        for addr in ["localhost","8.8.8.8","127.0.0.1","169.254.1.1","invalid/"]:
            with self.assertRaises(ValueError):
                prepare(json.dumps(dict(ip=addr,password="a"*20,ca="")))
