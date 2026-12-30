"""One local device editor. No controller, recorder, MQTT or real people."""
import ast
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, AsyncMock

tree = ast.parse((Path(__file__).resolve().parents[1]/"custom_components/mechmind_live/panel.py").read_text())
ns = {}
exec(compile(ast.Module(body=[node for node in tree.body if getattr(node,"name",None)
     in {"sync27","save27","clean_presence"}], type_ignores=[]),"devices","exec"),ns)


class DeviceEditor(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.one = "device_tracker.demo"
        self.two = "device_tracker.tablet"
        self.cfg = dict(phones=[dict(name="Alias", entity=self.one, plate="TST010", record=True, binding="stable")],
                        window=5, aps=[], rev=8, privacyRev=22)
        self.wifi = {i:dict(status="active") for i in [self.one,self.two]}
        self.registry = Mock()
        self.registry.async_get.return_value=SimpleNamespace(platform="unifi",id="new",disabled_by=None)
        self.choice=dict(entity=self.two, presence=True, record=True)
    def sync(self, rows, previous=()):
        return ns["sync27"](self.cfg,previous,rows,"Example",self.wifi,self.registry)

    def test_existing_link_retains_binding_and_history(self):
        self.assertIs(self.sync([dict(self.choice,entity=self.one)]),self.cfg)
        self.registry.async_get.assert_not_called()

    def test_new_opt_in(self):
        saved=self.sync([self.choice])
        self.assertEqual(saved["phones"][0],self.cfg["phones"][0])
        self.assertEqual(saved["phones"][1],dict(entity=self.two,name="Example",plate="",record=True,binding="new"))
        self.assertEqual((saved["rev"],saved["privacyRev"]),(9,22))
        self.assertEqual(len(self.cfg["phones"]),1)

    def test_link_does_not_imply_tracking(self):
        self.assertIs(self.sync([dict(self.choice,presence=False,record=False)]),self.cfg)
        self.assertNotIn("binding",self.sync([dict(self.choice,record=False)])["phones"][1])
        for row in [dict(self.choice,presence=False),dict(self.choice,record="on"),dict(self.choice,entity="")]:
            with self.assertRaises(ValueError):self.sync([row])

    def test_disabled_tracker(self):
        self.wifi[self.two]["status"]="new"
        with self.assertRaises(ValueError):self.sync([self.choice])
        self.wifi[self.two]["status"]="active"
        self.registry.async_get.return_value.disabled_by="user"
        with self.assertRaises(ValueError):self.sync([self.choice])

    def test_remove_or_disable_only_selected(self):
        row=dict(self.choice,entity=self.one,record=False)
        self.assertEqual(self.sync([row],[row])["phones"],[dict(entity=self.one,name="Alias",plate="TST010")])
        self.assertEqual(self.sync([],[row])["phones"],[])
        self.assertIs(self.sync([], [self.choice]),self.cfg)
        with self.assertRaises(ValueError):self.sync([dict(row,presence=False)])

    async def test_store_failure_restores_links(self):
        directory,radio,journal=AsyncMock(),AsyncMock(),Mock()
        radio.async_save.side_effect=OSError()
        with self.assertRaises(OSError):
            await ns["save27"](directory,{"rev":1},{"rev":2},radio,self.cfg,self.sync([self.choice]),journal)
        directory.async_save.assert_awaited_with({"rev":1})
        journal.configure.assert_not_called()
