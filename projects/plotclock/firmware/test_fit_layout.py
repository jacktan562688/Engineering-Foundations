import unittest
from fit_layout import fit
from plotter import plan
from kinematics import Geometry, Calibration
import settings as s


def config():
    geo=Geometry(s.LOWER,s.CT,s.DISTAL,s.HT,s.LEFT_AXIS,s.RIGHT_AXIS)
    cal=Calibration(s.LEFT_ZERO,s.LEFT_SCALE,s.RIGHT_ZERO,s.RIGHT_SCALE,s.LEFT_LIMITS,s.RIGHT_LIMITS)
    return geo,cal


class FitTest(unittest.TestCase):
    def test_preserve_reachable_original(self):
        geo,cal=config(); source=[[(35,10),(40,15)]]
        result,scale,dx,dy=fit(source,s.START_XY,s.BOUNDS,geo,cal)
        self.assertIs(result,source)
        self.assertEqual((scale,dx,dy),(1,0,0))

    def test_translation_fixes_inaccessible_lower_left(self):
        geo,cal=config();source=[[(12,0),(28,12)],[(30,10),(35,5)]]
        with self.assertRaises(ValueError):plan(source,s.START_XY,s.BOUNDS,geo,cal)
        result,scale,dx,dy=fit(source,s.START_XY,s.BOUNDS,geo,cal)
        self.assertTrue(plan(result,s.START_XY,s.BOUNDS,geo,cal))
        self.assertEqual(scale,1.0)
        self.assertNotEqual((dx,dy),(0,0))
        for old,new in zip((p for row in source for p in row),(p for row in result for p in row)):
            self.assertAlmostEqual(new[0],35+scale*(old[0]-35)+dx)
            self.assertAlmostEqual(new[1],18.5+scale*(old[1]-18.5)+dy)

    def test_unreachable_start_does_not_search(self):
        geo,cal=config()
        with self.assertRaises(ValueError):fit([[(20,20),(30,20)]],(-1,0),s.BOUNDS,geo,cal)

    def test_scale_needed_for_large_shape(self):
        class Geo:
            def solve(self,x,y):return x,y
        class Cal:
            def pulses(self,pose):return pose
        source=[[(-2,5),(12,5)]]
        out,scale,dx,dy=fit(source,(5,5),(0,10,0,10),Geo(),Cal(),center=(5,5))
        self.assertLess(scale,1)
        self.assertTrue(plan(out,(5,5),(0,10,0,10),Geo(),Cal()))
        self.assertAlmostEqual(out[0][1][0]-out[0][0][0],14*scale)

    def test_impossible_space_raises(self):
        class OnlyStart:
            def solve(self,x,y):
                if (x,y)!=(0,0):raise ValueError('unreachable')
                return (x,y)
        class Cal:
            def pulses(self,pose):return pose
        with self.assertRaisesRegex(ValueError,'有限搜索'):
            fit([[(1,1),(3,3)]],(0,0),(0,10,0,10),OnlyStart(),Cal())

if __name__ == '__main__': unittest.main(verbosity=2)
