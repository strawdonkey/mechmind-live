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
    def profile_form(self):
        return self.w.edit_request(dict(op='form',id=self.uid,test=False))

    def store_profile(self,form,values,**extra):
        req=dict(op='correct',id=self.uid,test=False,previous=form['num'],num=form['num'],
                 side='',rev=form['rev'],stamp=form['stamp'],ver86=form['ver86'],
                 profile122=values,profileRev=form['profile122']['rev'])
        req.update(extra)
        return self.w.edit_request(req)

    def test_automatic_log_preserves_long_description(self):
        w=self.w
        description=('The van passes the threshold and remains visible outside. '*6).strip()
        event=dict(id=self.uid,camera=w.CAM,label='car',start_time=self.t,end_time=self.t+12)
        item=w.fallback(event,dict(seq=[],points=[],best=self.num))
        item.update(source='interval',overview_count=10,lpr=self.num)
        item['vehicle']['beskrivning']=description
        w.index.add(item,False)
        w.index.filt='liveOnly'
        row=w.index.search()['rows'][0]
        self.assertFalse(row['test'])
        self.assertEqual(row['desc'],description)
        self.confirm()
        self.assertTrue(self.store_profile(self.profile_form(),dict(make='Example',model='Sample',color='red'))['saved'])
        self.assertEqual(w.index.search()['rows'][0]['desc'],description)

    def preview28(self):
        w=self.w
        worker=w.Reanalysis28()
        a=dict(id=self.uid,test=False)
        with patch.object(w,'OL','local'),patch.object(w,'MODEL','vision'),patch.object(w,'sources25',return_value=[w.CAM]),patch.object(w.threading,'Timer'),patch.object(w.threading,'Thread'):
            a['ticket']=worker.request(a,'preview')['ticket']
        worker.pending['result']=dict(ready=True,text='New observation')
        return worker,a

    def test_reanalysis_preview_compare_and_swap(self):
        w=self.w
        worker,a=self.preview28()
        self.assertEqual(worker.request(a,'read')['text'],'New observation')
        self.assertEqual(w.index.search()['rows'][0]['desc'],'Van')
        self.assertIn('error',worker.request(dict(a,test=True),'save'))
        self.assertIn('error',worker.request(dict(a,ticket='other'),'save'))
        before=self.v.read(self.uid)
        self.assertTrue(worker.request(dict(a,text='tampered'),'save')['saved'])
        self.assertEqual(w.index.search()['rows'][0]['desc'],'New observation')
        self.assertEqual(before,self.v.read(self.uid))
        self.assertIn('error',worker.request(a,'save'))
        self.assertFalse(self.c.messages)

    def test_reanalysis_stale_and_manual(self):
        worker,a=self.preview28()
        with self.w.index.db:
            self.w.index.db.execute("UPDATE events SET record=record||' ' WHERE id=?",(self.uid,))
        self.assertEqual(worker.request(a,'save')['error'],'stale')
        worker,a=self.preview28()
        with self.v.db:
            item=self.v.read(self.uid)
            item['note86']='Manual'
            self.v.save(item)
        self.assertEqual(worker.request(a,'save')['error'],'manual')
        self.assertEqual(self.w.index.search()['rows'][0]['desc'],'Manual')
        worker.expire(a['ticket'])
        self.assertIn('error',worker.request(a,'read'))

    def test_reanalysis_uses_studio_frames(self):
        w=self.w
        worker,a=self.preview28()
        p=worker.pending
        p.pop('result')
        frames=[str(i) for i in range(10)]
        event=dict(id=self.uid,label='car',camera=w.CAM,start_time=self.t,end_time=self.t+21,has_clip=True)
        with patch.object(w,'OL','local'),patch.object(w,'MODEL','vision'),patch.object(w,'call',side_effect=[dict(models=[dict(name='vision')]),event]),patch.object(w,'frames25',return_value=frames) as grab,patch.object(w,'compare25',return_value=dict(observation='Leaving',travel='out',evidence='Frames 1-10')) as compare:
            worker.run(p)
        grab.assert_called_once_with(w.CAM,w.math.ceil(self.t),12,10)
        self.assertEqual(compare.call_args.args[0],frames)
        self.assertEqual(worker.request(a,'read')['text'],'Leaving')

    def test_motion_uses_observed_positions_instead_of_gear_guess(self):
        w=self.w
        evidence='Bild 1 visar bilen inne, bild 5 vid porten och bild 10 utanför.'
        with patch.object(w,'compare25',return_value=dict(observation='Bilen kör framåt.',travel='out',evidence=evidence)):
            result=w.motion28(['image']*10,12,'sv')
        self.assertEqual(result['text'],evidence)
        self.assertEqual(result['travel'],'out')

    def test_profile_future(self):
        self.confirm()
        self.tick()
        self.ack()
        w=self.w
        form=self.profile_form()
        fields=dict(make='Example',model='Sample',color='red')
        self.assertTrue(self.store_profile(form,fields)['saved'])
        self.assertEqual(self.profile_form()['profile122']['fields'],fields)
        self.assertIn('error',self.store_profile(form,{}))
        self.assertEqual(w.index.search()['rows'][0]['model'],'Sample')
        w.index.sel['model']='Sample'
        self.assertEqual(w.index.search()['total'],1)
        self.tick()
        self.assertEqual(len(self.c.messages),1)
        s=dict(prediction=self.num,vehicle=dict(make='Example',model='Old',color='blue',
              description_language='en',description='A blue Example Old enters'))
        w.bind122(self.v,s)
        self.assertEqual(w.note86(s),'A red Example Sample enters')
        self.assertEqual(s['vehicle']['model'],'Old')
        s['vehicle']['description']='A blue Example Old exits'
        self.assertEqual(w.note86(s),'A red Example Sample exits')
        s['note86']='Manual text'
        self.assertEqual(w.note86(s),'Manual text')
        s['manual_edit']=dict(num='TTT999')
        w.bind122(self.v,s)
        self.assertNotIn('profile122',s)
        self.assertTrue(self.store_profile(self.profile_form(),{})['saved'])
        self.assertEqual(w.index.search()['total'],0)
        self.assertEqual(self.profile_form()['profile122']['fields'],{})

    def test_profile_guard(self):
        self.confirm()
        form=self.profile_form()
        for bad in [dict(model='x'*49),dict(model='<>'),dict(note86='x'),dict(color='bad'),dict(num='TTT999')]:
            self.assertIn('error',self.store_profile(form,bad))
        for kw in [dict(num='TTT999'),dict(test=True),dict(profileRev='stale')]:
            self.assertIn('error',self.store_profile(form,dict(model='Example'),**kw))
        self.assertEqual(self.profile_form()['profile122']['fields'],{})
