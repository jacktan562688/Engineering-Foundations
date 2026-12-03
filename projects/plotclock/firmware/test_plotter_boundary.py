import unittest
from plotter import line, plan

class FakeGeometry:
    def solve(self, x, y): return x,y

class FakeCalibration:
    def pulses(self, pose): return pose

class BoundaryTest(unittest.TestCase):
    def test_endpoint_is_exact_target(self):
        self.assertEqual(line((39.1, 18.9), (35.0, 0.0), 0.5)[-1], (35.0, 0.0))

    def test_return_to_boundary_and_reject_real_outside(self):
        args=((35.0,0.0),(0.0,74.0,0.0,47.0),FakeGeometry(),FakeCalibration())
        self.assertTrue(plan([[(39.1,18.9),(38.2,19.7)]],*args))
        with self.assertRaises(ValueError):
            plan([[(35.0,-0.01),(36.0,1.0)]],*args)

if __name__ == '__main__': unittest.main()
