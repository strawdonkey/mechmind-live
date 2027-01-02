"""No HA installation, camera feeds or network needed."""
import ast
from datetime import datetime
import json
from pathlib import Path
import tempfile
import time
import unittest
from test_workshop import ROOT, generate, load_worker

tree=ast.parse((ROOT/"panel.py").read_text())
defs=[n for n in tree.body if getattr(n,"name","") in ("defaults18","validate18","shift18","RadioJournal")
      or isinstance(n,ast.Assign) and getattr(n.targets[0],"id","")=="NOTES18"]
ns={"callback":lambda f:f}
exec(compile(ast.Module(body=defs,type_ignores=[]),"privacy","exec"),ns)


class RadioPrivacy(unittest.TestCase):
    def test_defaults_migration(self):
        new=ns["defaults18"]()
        self.assertFalse(any(new[k] for k in ("live","area","record","match","audit")))
        old=ns["defaults18"](True)
        self.assertTrue(all(old[k] for k in ("live","area","record","match")))
        self.assertFalse(old["work"])
        self.assertEqual((old["hours"],old["limit"]),(72,500))
        self.assertEqual(old,ns["validate18"](old))

    def test_overnight(self):
        f=ns["shift18"]
        d=ns["defaults18"]()
        d.update(days=[0],start="21:00",end="05:00")
        self.assertTrue(f(d,datetime(2024,1,1,21)))
        self.assertTrue(f(d,datetime(2024,1,2,4,59)))
        self.assertFalse(f(d,datetime(2024,1,2,5)))
        self.assertFalse(f(d,datetime(2024,1,1,1)))

    def test_validation(self):
        for opts in (dict(hours=True),dict(hours=73),dict(area=1),dict(days=[]),dict(start="24:00"),dict(limit=0),dict(notes={})):
            with self.assertRaises(ValueError):
                ns["validate18"](dict(ns["defaults18"](),**opts))

    def test_hide_aps_and_trim(self):
        cls=ns['RadioJournal']
        j=cls.__new__(cls)
        j.flush=lambda:None
        j.targets={"test":"x"}
        j.policy=dict(ns["defaults18"](),hours=2,limit=2)
        j.rows=[dict(binding="x",ts=time.time()-t,src=a,dst=b) for t,a,b in
                [(9000,"","ap1"),(400,"","ap2"),(10,"ap2","ap3")]]
        result=j.history({"phones":[{"entity":"test","binding":"x"}]})
        self.assertEqual(len(result),1)
        self.assertEqual(result[0]["dst"],"home")
        self.assertEqual(len(j.rows),2)


class Privacy(unittest.TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode="gate",sync_app=True))
        self.loc=w.locations=w.Places(":memory:")
        self.idx=w.index=w.Index(":memory:")
        self.v=w.verify=w.Verifier(self.loc)
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        w.REVIEW=Path(folder.name)
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        self.a=self.control()['fields']
        self.a.update(enabled=True,delivery=1,unknown=0,customer=1,media=1)

    def control(self,action='read',**kw):
        return self.w.privacy18(self.v,self.idx,kw,action)

    def add(self,plate="TST010",i=0,age=7200):
        uid=str(int(time.time()-age))+"-abc"+str(i)
        ts=time.time()-age
        with self.idx.db as db:
            db.execute("INSERT INTO events VALUES(?,0,?,?)",(uid,ts,json.dumps(dict(id=uid,ts=ts,num=plate))))
            db.execute("INSERT INTO mini86 VALUES(?,0,?,'test',?)",(uid,ts,b"img"))
        self.w.archive(uid,False).write_text("[]")
        return uid

    def test_confirm_and_revision(self):
        self.assertFalse(self.control()['fields']['enabled'])
        for fields,rev,confirm in [(self.a,1,True),(self.a,0,False),(dict(self.a,unknown=-1),0,True)]:
            self.assertIn("error",self.control("save",fields=fields,rev=rev,confirm=confirm))
        self.assertTrue(self.w.eligible18(self.v))
        self.assertTrue(self.control('save',rev=0,confirm=True,fields=dict(self.a,app=False))['saved'])
        self.assertFalse(self.w.eligible18(self.v,True))
        self.assertFalse(self.w.eligible18(self.v))
        self.assertIn("error",self.control('save',rev=0,confirm=True,fields=self.a))

    def test_purge(self):
        uid=self.add()
        self.add("",1,10)
        self.add("",2,3600)
        self.v.db.execute("INSERT INTO presence VALUES(?,?,?,'shop',0)",(uid,time.time()-7200,"TST010"))
        self.assertEqual(self.w.purge18(self.v,self.idx)["events"],0)
        self.assertEqual(self.control("preview",fields=self.a,rev=0)["events"],2)
        self.assertEqual(self.idx.db.execute("SELECT COUNT(*) FROM events").fetchone()[0],3)
        self.control("save",fields=self.a,rev=0,confirm=True)
        self.assertEqual(self.w.purge18(self.v,self.idx)["events"],2)
        self.assertFalse(self.w.archive(uid,False).exists())
        self.assertEqual(self.idx.db.execute("SELECT COUNT(*) FROM mini86").fetchone()[0],1)
        self.assertEqual(self.v.db.execute("SELECT COUNT(*) FROM presence").fetchone()[0],1)
        self.assertEqual(self.w.purge18(self.v,self.idx)["events"],0)

    def test_holds_and_subject(self):
        uid=self.add()
        def req(action='read',**kw):
            return self.w.subject18(self.v,self.idx,dict(plate='TST010',**kw),action)
        digest=req()['digest']
        self.assertIn('error',req('save',digest=digest))
        self.assertTrue(req('save',event=uid,digest=digest,hold="incident",hours=12,confirm=True)['saved'])
        self.assertEqual(self.control('preview',fields=self.a,rev=0)['events'],0)
        self.assertEqual(req("save",digest=digest,confirm=True)["error"],"hold18")
        self.assertTrue(req('save',event=uid,digest=digest,hold="release",confirm=True)['saved'])
        self.add(i=1)
        self.assertEqual(req("save",digest=digest,confirm=True)["error"],"v122stale")
        self.assertEqual(req("save",digest=req()['digest'],confirm=True)["count"],2)
        self.assertEqual(req()['count'],0)
