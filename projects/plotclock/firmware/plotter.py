"""路径规划与舵机执行。

plan() 只在电脑内存里计算完整路径，包括抬笔空移和最后回 A 点，不发 PWM。
run() 才会创建 ESP32 硬件对象并执行；调用者必须明确选择它。
导入本文件不会动舵机。这里的“验证”是按数学模型检查，不是实物碰撞检测。
"""
import gc
import math
from kinematics import Geometry, Calibration
from glyphs import text_strokes

def line(a, b, step):
    """把直线 a→b 切成许多短坐标点，便于舵机沿着线逐步运动。

    a/b 是两个 (x,y) 毫米坐标，step 是点与点之间允许的最大距离。
    函数返回点列表，不包括 a，但包括 b。
    """
    return list(_line_points(a, b, step))


def _line_points(a, b, step):
    """逐个生成插补坐标，避免为整条线申请列表。"""
    if step <= 0:
        raise ValueError('step must be positive')
    dx, dy = b[0]-a[0], b[1]-a[1]
    n = max(1, int(math.ceil(math.sqrt(dx**2+dy**2)/step)))
    for i in range(1, n):
        yield (a[0]+dx*i/n, a[1]+dy*i/n)
    # 直接使用精确终点，避免浮点舍入使边界点越界。
    yield (b[0], b[1])


def _stroke_points(stroke, step):
    for index in range(1, len(stroke)):
        for point in _line_points(stroke[index-1], stroke[index], step):
            yield point


def erase_strokes(xmin, xmax, ymin, ymax, pitch):
    """生成矩形区域来回扫动的擦除线；目前尚不能代替实物擦除标定。

    pitch 是相邻横线的间距。擦块大小、安装偏移和安全间隙都必须实测。
    """
    if not (xmin < xmax and ymin < ymax and pitch > 0): raise ValueError('invalid erase rectangle')
    n=int(math.ceil((ymax-ymin)/pitch))
    path=[]
    for i in range(n+1):
        y=ymin+(ymax-ymin)*i/n
        path.extend([(xmin,y),(xmax,y)] if i%2==0 else [(xmax,y),(xmin,y)])
    return [path]

def plan(strokes, start, bounds, geometry, calibration, step=0.5, keep_points=True):
    """在动作开始前检查所有轨迹，并返回每个目标点对应的舵机脉宽。

    strokes 是“笔画列表”；每个笔画又是 (x,y) 点列表。两笔之间要抬笔
    移动，因此也必须检查那段空移。返回值按笔画分组为 (空移点, 落笔点)。
    只要其中一点不在 bounds 内、逆解失败或脉宽超限，就抛出 ValueError。
    """
    if step <= 0: raise ValueError('step must be positive')
    xmin,xmax,ymin,ymax=bounds
    def check(p):
        if not (xmin<=p[0]<=xmax and ymin<=p[1]<=ymax): raise ValueError('outside bounds: %s' % (p,))
        return calibration.pulses(geometry.solve(*p))
    check(start)
    cursor=start; result=[]  # cursor 跟踪笔尖当前路径位置；result 保存预检结果。
    for stroke in strokes:
        if len(stroke)<2: raise ValueError('stroke must contain at least two points')
        transfer = [] if keep_points else None
        drawing = [] if keep_points else None
        for point in _line_points(cursor, stroke[0], step):
            pulses = check(point)
            if keep_points:
                transfer.append((point, pulses))
        for point in _stroke_points(stroke, step):
            pulses = check(point)
            if keep_points:
                drawing.append((point, pulses))
        cursor = stroke[-1]
        if keep_points:
            result.append((transfer, drawing))
    # 提前检查回程；设备运行时只检查，不保留整套点位与脉宽。
    if strokes:
        for point in _line_points(cursor, start, step):
            check(point)
    return result

def run(job, start, bounds, geometry, calibration, up_us, work_us, confirmed=False, step=0.5, delay_ms=30, held_z=None, screen_update=None, z_start_us=None):
    """Explicitly enabled only after measured calibration and mechanical inspection.
    start must be the actual physical tip pose. First PWM command can move abruptly.
    """
    # 这个显式开关防止仅仅 import 或误调用就运行机构；上层任务必须明确传 True。
    if not confirmed: raise ValueError('Calibration and physical setup must be confirmed')
    if delay_ms < 20 or not (800<=up_us<=2200 and 800<=work_us<=2200): raise ValueError('invalid timing or Z pulse')
    # 先把整项任务算完；预检失败时还没有创建任何舵机 PWM。
    gc.collect()
    plan(job,start,bounds,geometry,calibration,step,keep_points=False)
    gc.collect()
    from machine import Pin, PWM
    import time
    servos=[]
    def trace(xy):
        # 输出逆解得到的目标姿态。它是开环指令，不是实测舵机或笔尖位置。
        pose = geometry.solve(*xy)
        points = (geometry.left, geometry.right, pose['C'], pose['D'], pose['H'], pose['T'])
        print('TRACE ' + ' '.join('%.2f %.2f' % p for p in points))
    def write(pwm, us):
        """兼容不同 MicroPython 版本的 PWM 接口，把微秒转为占空比。"""
        if hasattr(pwm,'duty_ns'): pwm.duty_ns(int(us*1000))
        elif hasattr(pwm,'duty_u16'): pwm.duty_u16(int(us*65535/20000))
        else: pwm.duty(int(us*1023/20000))
    def move_z(pwm, current, target):
        """逐步改变 Z 轴脉宽，避免抬笔/落笔时一下子撞到终点。"""
        # 逐步改变脉宽，每 20 ms 最多变化 10 μs，减少笔的惯性冲击。
        current = int(current)
        while current != target:
            current += max(-10, min(10, target-current))
            write(pwm, current)
            time.sleep_ms(20)
    try:
        # Initialize Z first and lift before commanding XY. PWM initialization itself
        # may produce an output on some firmware; inspect with the linkage unloaded.
        if held_z is None:
            z=PWM(Pin(27),freq=50,duty_u16=int(up_us*65535/20000)); servos.append(z)
        else:
            z=held_z
        if held_z is not None and z_start_us is not None:
            move_z(z,z_start_us,up_us)
        else:
            write(z,up_us)  # 未知初始位置无法插值，首次启用仍可能跳动。
        time.sleep_ms(400)
        l=PWM(Pin(25),freq=50); servos.append(l)
        r=PWM(Pin(26),freq=50); servos.append(r)
        lp,rp=calibration.pulses(geometry.solve(*start)); write(l,lp); write(r,rp); time.sleep_ms(800)
        def follow(points, endpoint):
            # 路线已完整预检，执行时逐点重算脉宽，避免保留整份轨迹。
            for index, xy in enumerate(points):
                a, b = calibration.pulses(geometry.solve(*xy))
                write(l,a); write(r,b)
                if index % 4 == 0 or xy == endpoint:
                    trace(xy)
                time.sleep_ms(delay_ms)

        cursor = start
        for index, stroke in enumerate(job):
            time.sleep_ms(100)
            follow(_line_points(cursor, stroke[0], step), stroke[0])
            move_z(z,up_us,work_us); time.sleep_ms(200)
            follow(_stroke_points(stroke, step), stroke[-1])
            cursor = stroke[-1]
            move_z(z,work_us,up_us); time.sleep_ms(200)
            print('PROGRESS WRITE %d %d' % (index + 1, len(job)))
            if screen_update:
                screen_update('WRITING', 'STROKE %d/%d' % (index+1,len(job)), (index+1)*100//len(job))
        if job:
            print('RETURNING')
            if screen_update: screen_update('RETURNING', 'PEN UP', 100)
            for i, xy in enumerate(_line_points(cursor, start, step)):
                a,b = calibration.pulses(geometry.solve(*xy))
                write(l,a); write(r,b)
                if i % 4 == 0: trace(xy)
                time.sleep_ms(delay_ms)
            trace(start)
            print('RETURNED')
    finally:
        # On failure, avoid commanding another unvalidated movement; remove PWM.
        for servo in servos: servo.deinit()
