import unittest
from fleet import observation, query, number


class VehicleTests(unittest.TestCase):
    def test_pairs(self):
        def event(i,d="in",**kwargs):
            v=dict(status="auto", prediction="ABC123", camera="Port", vehicle=dict(make="Volvo",description="blå"), actor="SECRET")
            v.update(kwargs)
            return observation(v,1000+i,d)
        data=dict(start=0,as_of=3000,observations=[event(0),event(1,duplicate=True),event(600,"out"),event(700,review={"num":"DEF33Z"},status="manual"),event(800,status="wait"),event(900,identity="conflict")])
        r=query(data,"vehicle_history","abc 123")
        self.assertEqual(r["fordon"][0]["besök"][0]["sekunder"],600)
        self.assertEqual(r["utan_säker_skylt"],2)
        self.assertNotIn("SECRET",str(data))
        self.assertEqual(query(data,"workshop_occupancy")["fordon"][0]["regnr"],"DEF33Z")
        self.assertEqual(query(data,"vehicle_details")["fordon"][0]["description"],"blå")
        self.assertEqual(len(query(data,"camera_events")["händelser"]),6)
        with self.assertRaises(ValueError):
            query(data,"vehicle_history","../")
        data["observations"]=[event(1),event(2),event(3,"out")]
        self.assertFalse(query(data,"vehicle_history")["fordon"][0]["besök"])
        self.assertIsNone(number("123"))
