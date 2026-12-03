import contextlib, io, sys, time, types, unittest
import settings as s
from kinematics import Geometry, Calibration
from plotter import run

class PWM:
    def __init__(self, *args, **kwargs): self.values=[]
    def duty_ns(self, value): self.values.append(value // 1000)
    def deinit(self): pass

class ZMotionTest(unittest.TestCase):
    def test_smooth_lift_and_lower_from_known_position(self):
        geometry=Geometry(s.LOWER,s.CT,s.DISTAL,s.HT,s.LEFT_AXIS,s.RIGHT_AXIS)
        calibration=Calibration(s.LEFT_ZERO,s.LEFT_SCALE,s.RIGHT_ZERO,s.RIGHT_SCALE,s.LEFT_LIMITS,s.RIGHT_LIMITS)
        z=PWM(); old=sys.modules.get('machine'); before=getattr(time,'sleep_ms',None)
        sys.modules['machine']=types.SimpleNamespace(Pin=lambda n:n,PWM=PWM)
        time.sleep_ms=lambda ms:None
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                run([[(25,20),(30,25)]],s.START_XY,s.BOUNDS,geometry,calibration,
                    s.PEN_UP_US,s.PEN_DOWN_US,True,s.STEP_MM,s.PERIOD_MS,
                    held_z=z,z_start_us=s.PEN_DOWN_US)
            sequence=[s.PEN_DOWN_US]+z.values
            self.assertIn(s.PEN_UP_US,sequence)
            self.assertIn(s.PEN_DOWN_US,sequence[1:])
            self.assertEqual(sequence[-1],s.PEN_UP_US)
            self.assertTrue(all(abs(b-a)<=10 for a,b in zip(sequence,sequence[1:])))
        finally:
            if old is None: del sys.modules['machine']
            else: sys.modules['machine']=old
            if before is None: del time.sleep_ms
            else: time.sleep_ms=before

if __name__=='__main__': unittest.main()
