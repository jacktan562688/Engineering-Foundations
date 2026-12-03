"""五连杆机构的数学模型与舵机标定换算。

输入是笔尖 T 的平面坐标 (x, y)，单位毫米；逆解结果是左右主动臂角度，
单位弧度；Calibration 再把角度换算为 PWM 脉宽，单位微秒。
本文件只做数学计算，import（导入）它不会创建 PWM，也不会让舵机运动。
"""
import math


class Geometry:
    """保存机构杆长和轴位置，并根据笔尖坐标计算各关节的目标位置。"""
    def __init__(self, lower=35.0, left_to_light=55.10,
                 distal=45.0, light_offset=13.20,
                 left=(22.0, -32.0), right=(47.5, -32.0)):
        # Defaults match measured hole centres in the supplied STL files.
        # Original firmware instead uses left_to_light=56, light_offset=13.5.
        self.lower = lower
        self.left_to_light = left_to_light
        self.distal = distal
        self.light_offset = light_offset
        self.left = left
        self.right = right
        self.led_angle = self._angle(left_to_light, distal, light_offset)

    @staticmethod
    def _angle(a, b, c):
        """用余弦定理求三角形中间角；若三边不能组成三角形就报错。"""
        # Angle between a and c; side b is opposite the angle.
        if min(a, b, c) <= 0:
            raise ValueError('Degenerate triangle')
        v = (a*a + c*c - b*b) / (2*a*c)
        if v < -1.00000001 or v > 1.00000001:
            raise ValueError('Unreachable triangle')
        return math.acos(max(-1.0, min(1.0, v)))

    def solve(self, x, y):
        """五连杆逆运动学：从笔尖位置倒推左右舵机应转到的角度。

        返回字典中的 left_angle/right_angle 是角度（弧度）；C、D、H、T
        是模型里的关节点坐标。结果是期望姿态，不是传感器读数。
        """
        if not (math.isfinite(x) and math.isfinite(y)):
            raise ValueError('Non-finite target')
        px, py = x-self.left[0], y-self.left[1]
        direction = math.atan2(py, px)
        distance = math.sqrt(px*px + py*py)
        bottom = self._angle(self.lower, self.left_to_light, distance)
        left_angle = direction + bottom
        cx = self.left[0] + self.lower*math.cos(left_angle)
        cy = self.left[1] + self.lower*math.sin(left_angle)
        top = self._angle(self.left_to_light, self.lower, distance)
        light_angle = direction - top + self.led_angle + math.pi
        hx = x + self.light_offset*math.cos(light_angle)
        hy = y + self.light_offset*math.sin(light_angle)
        jx, jy = hx-self.right[0], hy-self.right[1]
        jd = math.sqrt(jx*jx + jy*jy)
        bottom_right = self._angle(self.lower, self.distal, jd)
        right_angle = math.atan2(jy, jx) - bottom_right
        dx = self.right[0] + self.lower*math.cos(right_angle)
        dy = self.right[1] + self.lower*math.sin(right_angle)
        return {'left_angle': left_angle, 'right_angle': right_angle,
                'C': (cx, cy), 'H': (hx, hy), 'D': (dx, dy), 'T': (x, y)}


class Calibration:
    """把左右臂角度线性换算成舵机脉宽，并按软件限位拒绝越界值。"""
    def __init__(self, left_zero=1720.0, left_scale=650.0,
                 right_zero=730.0, right_scale=660.0,
                 left_limits=(800, 2200), right_limits=(800, 2200)):
        # Original zero/scale values are starting references, NOT calibrated.
        # Limits are illustrative conservative software bounds, not servo specs.
        self.left_zero, self.left_scale = left_zero, left_scale
        self.right_zero, self.right_scale = right_zero, right_scale
        self.left_limits, self.right_limits = left_limits, right_limits

    def pulses(self, pose):
        """输入 Geometry.solve 的姿态字典，返回 (左舵机us, 右舵机us)。"""
        l = math.floor(self.left_zero + (pose['left_angle']-math.pi)*self.left_scale)
        r = math.floor(self.right_zero + pose['right_angle']*self.right_scale)
        if not (self.left_limits[0] <= l <= self.left_limits[1]):
            raise ValueError('Left servo pulse outside configured limits: %s' % l)
        if not (self.right_limits[0] <= r <= self.right_limits[1]):
            raise ValueError('Right servo pulse outside configured limits: %s' % r)
        return l, r
