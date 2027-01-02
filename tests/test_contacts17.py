"""Local directory, optional drivers and private HA-only device bindings."""
import ast
import json
import unittest
from test_workshop import ROOT, generate, load_worker


class Contacts(unittest.TestCase):
    def setUp(self):
        w = self.w = load_worker(generate(mode="gate",sync_app=True))
        w.locations = w.Places(":memory:")
        self.v = w.verify = w.Verifier(w.locations)
        self.addCleanup(self.v.db.close)

    def contacts(self, op="", **fields):
        fields.setdefault("rev", self.w.gate_config(self.v)["rev"])
        return self.w.people17(self.v,dict(operation=op,**fields),bool(op))

    def fleet(self, op="", **fields):
        return self.w.registry13(self.v,dict(scope="fleet",operation=op,
            rev=self.w.gate_config(self.v)["rev"],**fields),bool(op))

    def test_links(self):
        org=self.contacts("create",kind="company",name="Demo",role="supplier")["id"]
        a=self.contacts("create",kind="person",name="Example",role="mechanic",company=org)["id"]
        b=self.contacts("create",kind="person",name="Example",role="friend")["id"]
        self.assertIn("error",self.contacts("edit",kind="person",name="Other",role="friend",id=a,rev=0))
        self.assertIn("error",self.fleet("create",plate="TST010",driverRef=org))
        for i,driver in enumerate([a,b,a,""]):
            self.assertTrue(self.fleet("create",plate="TST01"+str(i),ownerRef=org,driverRef=driver,category="supplier")["saved"])
        self.assertEqual(self.contacts("delete",id=org,confirm=True)["error"],"p17linked")
        before=self.fleet()["rows"]
        self.assertNotEqual(before[0]["driver14"],before[1]["driver14"])
        self.assertTrue(self.contacts("edit",id=a,name="Updated",kind="person",role="mechanic")["saved"])
        self.assertEqual([r["driver"] for r in self.fleet()["rows"]],["Updated","Example","Updated",""])
        self.assertEqual(self.fleet()["rows"][0]["driver14"],before[0]["driver14"])
        self.assertEqual(next(r for r in self.contacts()["rows"] if r["id"]==a)["plates"],["TST010","TST012"])
        self.assertTrue(self.fleet("edit",plate="TST011",previous="TST011",driverRef="")["saved"])
        self.assertTrue(self.contacts("delete",id=b,confirm=True)["saved"])
        self.assertEqual(self.fleet()["rows"][1]["owner"],"Demo")

    def test_house_and_legacy(self):
        self.fleet("business16",name="Workshop")
        self.fleet("create",plate="TST020",category="house",ownerRef="self")
        self.fleet("create",plate="TST021",owner="Workshop")
        self.assertIn("error",self.fleet("business16",name=""))
        self.fleet("business16",name="Updated")
        self.assertEqual([x["owner"] for x in self.fleet()["rows"]],["Updated","Workshop"])
        self.fleet("delete",plate="TST020",previous="TST020",confirm=True)
        self.assertTrue(self.fleet("business16",name="")["saved"])

    def test_pages(self):
        for i in range(50):
            self.contacts("create",kind="company",name="界"*57+str(i),role="courier")
        offset=0
        ids=set()
        while offset is not None:
            data=self.contacts(offset=offset)
            self.assertLess(len(json.dumps([0,1,json.dumps(data,ensure_ascii=False)],ensure_ascii=False).encode()),4000)
            ids.update(x["id"] for x in data["rows"])
            offset=data["next"]
        self.assertEqual(len(ids),50)

    def test_device_links(self):
        tree=ast.parse((ROOT / "panel.py").read_text())
        fn=next(n for n in tree.body if getattr(n,"name","")=="change_devices17")
        ns={}
        exec(compile(ast.Module(body=[fn],type_ignores=[]),"devices","exec"),ns)
        change=ns["change_devices17"]
        rows=[dict(label=k,entity="device_tracker."+k,record=True) for k in ("phone","tablet")]
        choices=[d["entity"] for d in rows]
        state=change(dict(rev=0,links={}),"a"*32,rows,choices)
        self.assertNotIn("record",str(state))
        self.assertEqual(len(state["links"]["a"*32]),2)
        for devices in [rows,rows+rows,[{"label":"x","entity":"unknown"}]]:
            with self.assertRaises(ValueError):
                change(state,"b"*32,devices,choices)
        self.assertEqual(change(state,"a"*32,[],choices)["links"],{})
