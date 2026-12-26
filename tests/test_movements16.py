"""Radio transitions, private scope, workshop roles and time matching."""
import ast
import json
from pathlib import Path
import shutil
import subprocess
from types import SimpleNamespace
import time
import unittest
from test_workshop import ROOT, generate, load_worker

tree = ast.parse((ROOT / "panel.py").read_text())
selected = [n for n in tree.body if getattr(n, "name", "") in ("radio16", "transition16","RadioJournal")]
ns = {"callback":lambda f:f,"MAX_AGE16":72*3600}
exec(compile(ast.Module(body=selected,type_ignores=[]),"radio","exec"),ns)


class Signals(unittest.TestCase):
    def test_radio(self):
        def state(ap="", value="home", **fields):
            return SimpleNamespace(state=value,attributes=dict(ap_mac=ap,**fields))
        a="02:00:00:00:00:01"
        b="02:00:00:00:00:02"
        phone=state(a)
        move=ns["transition16"]
        for invalid in [None, state(), state(a,"unavailable"),state(a,"unknown"),state(b,restored=True),phone]:
            self.assertIsNone(move(invalid,phone))
            self.assertIsNone(move(phone,invalid))
        self.assertEqual(move(phone,state(b)),(a,b))
        self.assertEqual(move(phone,state(a,"not_home")),(a,""))
        self.assertEqual(move(state(value="not_home"),phone),("",a))

    def test_retention_and_scope(self):
        cls=ns['RadioJournal']
        log=cls.__new__(cls)
        log.flush=lambda:None
        log.targets={"one":"x"}
        log.rows=[dict(binding="x",ts=time.time()-73*3600,src="",dst="b"),
                  dict(binding="x",ts=time.time(),src="a",dst="b"),
                  dict(binding="y",ts=time.time(),src="c",dst="d")]
        cfg={"phones":[{"entity":"one","binding":"x"},{"entity":"two","binding":"y"}]}
        result=log.history(cfg)
        self.assertEqual(len(result),1)
        self.assertNotIn("binding",result[0])
        self.assertEqual(result[0]["src"],"a")
        log.rows*=400
        log.trim()
        self.assertEqual(len(log.rows),500)

    @unittest.skipUnless(shutil.which("node"), "node unavailable")
    def test_both_sides_of_window(self):
        js=(ROOT/'rules.js').read_text()
        body=js[js.index('  function within16'):js.index('  class Presence15')]
        subprocess.run(["node","-e",body+"""
        let moves=[[700,'in','TST001'],[699,'out','TST002'],[1301,'in','TST003'],[1300,'out','TST004'],[999,'out','TST005']];
        require('assert').deepStrictEqual(within16({ts:1000},moves,5).map(x=>x[2]),['TST005','TST001','TST004']);
        """],check=True)


class Fleet(unittest.TestCase):
    def setUp(self):
        self.w=load_worker(generate(mode="gate",sync_app=True))
        self.w.locations=self.w.Places(":memory:")
        self.v=self.w.verify=self.w.Verifier(self.w.locations)
        self.addCleanup(self.v.db.close)

    def test_category_filters_and_exclusion(self):
        w,v=self.w,self.v
        def call(action='',**kw):
            return w.registry13(v,dict(scope="fleet",operation=action,**kw),bool(action))
        self.assertTrue(call('business16',name='Demo Workshop',rev=0)['saved'])
        self.assertIn('error',call('business16',name='Old',rev=0))
        for i,k in enumerate(['house','loan','mechanic','company']):
            plate='TST0'+str(10+i)
            self.assertTrue(call('create',plate=plate,category=k,rev=call()['gateRev'])['saved'])
            self.assertTrue(w.is_own(v,{},plate))
            self.assertTrue(w.matches14({'role14':k},call(category=k)['rows'][0]))
        self.assertEqual(call()['business16'],'Demo Workshop')
        self.assertEqual(call(category='loan')['total'],1)
        self.assertFalse(w.matches14({'hide14':True},call(category='mechanic')['rows'][0]))
        self.assertEqual(v.db.execute('SELECT count(*) FROM app_delivery').fetchone()[0],0)

    def test_current_revisions_only(self):
        w,v=self.w,self.v
        now=int(time.time())
        for n,over in enumerate([{},dict(test=True),dict(duplicate=True),dict(status='reject'),dict(status='conflict'),
                                 dict(dir='unknown'),dict(status='wait'),dict(motion_proof=False),
                                 dict(status='manual',review={'num':'TST002','direction':'out'})]):
            s=dict(ts=now-n,end=now-n+1,motion_proof=True,status='auto',dir='in',prediction='TST001')
            s.update(over)
            v.db.execute("INSERT INTO verified VALUES(?,?,1,?)",(str(n),s['ts'],json.dumps(s)))
        self.assertEqual(w.movements16(v,{})['rows'],[[now+1,'in','TST001'],[now-7,'out','TST002']])
        self.assertEqual(w.movements16(v,{'offset':-1}),{'error':'invalid'})
