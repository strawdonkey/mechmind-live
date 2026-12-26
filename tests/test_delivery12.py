"""Operator recovery, review and delivery. A fake MQTT sink never leaves this process."""
import json
import time
import unittest
from unittest.mock import patch
from test_workshop import generate,load_worker

class Sink:
    def __init__(self):self.messages=[]
    def is_connected(self):return True
    def publish(self,topic,payload,qos,retain):
        if topic.endswith('/app/request'):
            msg=json.loads(payload)
            if not msg.get('ping'):self.messages.append(msg)

class ReviewDelivery(unittest.TestCase):
    def setUp(self):
        w=self.w=load_worker(generate(mode='gate',sync_app=True))
        w.index=w.Index(':memory:')
        w.locations=w.Places(':memory:')
        self.v=w.verify=w.Verifier(w.locations)
        self.addCleanup(w.locations.db.close)
        self.addCleanup(w.index.db.close)
        self.c=Sink()
        w.relay_ping.update(at=time.time(),pong=time.time())
        self.t=time.time()-5*3600
        self.uid=str(int(self.t))+'-recovered'
        self.num='TST042'
        self.recover()

    def recover(self):
        w=self.w
        e=dict(id=self.uid,camera=w.CAM,label='car',start_time=self.t,end_time=self.t+12,frame_time=self.t+12)
        w.audit_skip(e,dict(reason85='insideMove',samples={self.t+i:([i*140,5,220+i*140,150],None) for i in range(4)}))
        with patch.object(w,'call',return_value=e):
            self.assertTrue(w.recover11(self.uid,True,0)['queued'])
        event,st,_=w.jobs.get_nowait()
        result=w.fallback(event,st)
        result.update(source='interval',reads=[self.num]*3,plate_candidate=self.num,plate_status='aiOffer')
        result['vehicle']['beskrivning']='Van'
        self.v.finish(event,st,result)
        w.index.add(result,False)
        self.v.done(self.uid)

    def confirm(self,ver=None,direction='in'):
        row=self.w.review12(self.v,self.uid)['row']
        return self.v.decide(dict(id=self.uid,ver=row['ver'] if ver is None else ver,action='manual',
                                  actor='Tester',num=self.num,direction=direction,apply=False))

    def status(self):return self.w.index.search()['rows'][0]['app12']['state']
    def tick(self):self.w.relay_tick(self.c)
    def ack(self):self.w.relay_ack(dict(token=self.c.messages[-1]['token'],code=200))

    def receipt(self):
        return self.w.check_delivery(self.v,dict(id=self.uid),False)

    def test_delivery_metadata(self):
        self.confirm()
        self.tick()
        self.assertNotIn('received',self.receipt())
        self.ack()
        a=self.receipt()
        self.assertEqual((a['code'],a['update'],a['attempts'],a['complete']),(200,False,1,True))
        self.assertGreaterEqual(a['received'],a['sent'])
        with self.v.lock,self.v.db:
            s=self.v.read(self.uid)
            s['vehicle']['description']='Extra details'
            self.v.save(s)
        self.tick()
        self.assertEqual(self.receipt()['state'],'attempt')
        self.assertNotIn('received',self.receipt())
        self.ack()
        self.ack()
        b=self.receipt()
        self.assertEqual((b['state'],b['update'],b['attempts']),('accepted',True,2))
        self.assertEqual(len(self.c.messages),2)
        self.assertEqual(self.c.messages[0]['event']['id'],self.c.messages[1]['event']['id'])
        self.assertEqual(self.w.index.search()['rows'][0]['app12'],b)
        self.assertEqual(self.w.relay_report()['last'][3],1)
        self.v.db.execute('DELETE FROM receipt121')
        old=self.receipt()
        self.assertFalse(any(k in old for k in ('received','attempts','update')))
        self.assertEqual(old['state'],'accepted')
        self.tick()
        self.assertEqual(len(self.c.messages),2)

    def test_failed_edit_has_no_success_badge(self):
        self.confirm()
        self.tick()
        self.ack()
        with self.v.lock,self.v.db:
            s=self.v.read(self.uid)
            s['vehicle']['description']='New detail'
            self.v.save(s)
        self.tick()
        self.w.relay_ack(dict(token=self.c.messages[-1]['token'],code=400))
        a=self.receipt()
        self.assertEqual((a['state'],a['code'],a['update'],a['attempts']),('error',400,True,2))
        self.assertNotIn('received',a)

    def test_once_and_late_description(self):
        self.assertEqual(self.status(),'review10')
        self.assertFalse(self.w.review12(self.v,self.uid)['row'].get('media'))
        old=self.v.read(self.uid)['ver']
        self.assertTrue(self.confirm()['saved'])
        self.assertIn('error',self.confirm(old))
        self.assertEqual(self.status(),'queued')
        self.tick()
        self.assertEqual(self.status(),'attempt')
        self.confirm()
        self.tick()
        self.assertEqual(len(self.c.messages),1)
        event=self.c.messages[0]['event']
        self.assertEqual((event['plate'],event['kind'],event['id']),(self.num,'entered',self.uid+':1'))
        self.assertEqual(event['occurredAt'],self.w.datetime.fromtimestamp(self.t,self.w.ZoneInfo('UTC')).isoformat(timespec='milliseconds').replace('+00:00','Z'))
        self.ack()
        self.confirm()
        self.tick()
        self.assertEqual(self.status(),'accepted')
        self.assertEqual(len(self.c.messages),1)
        with self.v.lock,self.v.db:
            s=self.v.read(self.uid)
            s['vehicle']['description']='New details'
            self.v.save(s)
        self.tick()
        self.assertEqual(self.c.messages[-1]['event'],dict(event,description='New details'))
        self.ack()
        self.assertEqual(self.v.db.execute("SELECT COUNT(*) FROM app_delivery").fetchone()[0],1)

    def test_position_only_and_unknown_direction(self):
        self.v.manual_edit(self.uid,self.num,'shop')
        self.tick()
        self.assertEqual(self.status(),'review10')
        self.confirm(direction='unknown')
        self.tick()
        self.assertFalse(self.c.messages)

    def test_changed_mind_before_first_send(self):
        self.confirm()
        self.assertEqual(self.status(),'queued')
        self.confirm(direction='unknown')
        self.tick()
        self.assertEqual(self.status(),'local')
        self.assertFalse(self.c.messages)
        self.confirm(direction='out')
        self.tick()
        self.assertEqual([x['event']['kind'] for x in self.c.messages],['exited'])

    def test_owned_or_disabled(self):
        with patch.object(self.w,'is_own',return_value=True):
            self.confirm()
            self.assertEqual(self.status(),'own')
            self.tick()
        with patch.dict(self.w.cfg,sync_app=False):
            self.assertEqual(self.status(),'disabled')
            self.confirm()
            self.tick()
        self.assertFalse(self.c.messages)

    def test_second_track_and_uncertain_receipt(self):
        self.confirm()
        self.tick()
        self.v.db.execute("UPDATE app_delivery SET sent=0")
        self.tick()
        self.assertEqual(self.status(),'unknown')
        self.confirm()
        self.tick()
        self.uid+='b'
        self.recover()
        self.confirm()
        self.tick()
        self.assertEqual(self.w.log_status12(self.v,self.uid)['state'],'duplicate')
        self.assertEqual(len(self.c.messages),1)

    def test_expired_and_no_backfill(self):
        with patch.object(self.w.time,'time',return_value=self.t+90000):
            self.confirm()
            self.assertEqual(self.status(),'expired')
        self.v.save(self.v.read(self.uid))
        self.tick()
        self.assertFalse(self.c.messages)

    def test_pending_ai_and_error(self):
        self.v.db.execute("INSERT OR REPLACE INTO late86 VALUES(?,?,?)",(self.uid,time.time()+90,'[]'))
        self.assertEqual(self.status(),'ai12')
        self.confirm()
        self.tick()
        self.w.relay_ack(dict(token=self.c.messages[-1]['token'],code=503))
        self.assertEqual(self.status(),'error')
        self.confirm()
        self.tick()
        self.assertEqual(len(self.c.messages),1)
