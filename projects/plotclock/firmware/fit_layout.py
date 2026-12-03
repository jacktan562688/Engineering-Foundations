"""自动寻找整幅字能写下的位置。

可以把一幅字理解为很多“笔画”，每个笔画又由一串 (x, y) 毫米坐标组成。
本文件先检查原位置；若机械模型认为某点无法到达，就尝试把整幅字平移，
再尝试等比例缩小。它只计算，不直接控制舵机。

重要边界：这里使用开环几何模型，没有位置传感器；“模型可达”不等于
实物没有碰撞或笔尖一定落在计算坐标上。
"""
import math


def _check_point(p, bounds, geometry, calibration):
    """检查单个目标点是否同时满足画板边界和五连杆逆解/舵机脉宽范围。

    p 是 (x, y) 毫米；bounds 是 (最小X, 最大X, 最小Y, 最大Y)。
    geometry.solve 把笔尖坐标换算为左右臂角度，calibration.pulses 再换成舵机脉宽。
    任一步失败都会抛出 ValueError，供上层放弃这个候选位置。
    """
    xmin, xmax, ymin, ymax = bounds
    if not (xmin <= p[0] <= xmax and ymin <= p[1] <= ymax):
        raise ValueError('outside bounds')
    calibration.pulses(geometry.solve(p[0], p[1]))


def _segment(a, b, step, bounds, geometry, calibration):
    """沿 a 到 b 的直线分段，并逐点调用 _check_point。

    这样不会只检查笔画的两个端点而漏掉中间的不可达区域。
    step 是相邻检查点的最大间距，单位毫米。
    """
    # 与 plotter.line 的插补间距和精确末点一致，但不为每一段分配数组。
    n = max(1, int(math.ceil(math.sqrt((b[0]-a[0])**2 + (b[1]-a[1])**2) / step)))
    for i in range(1, n):
        _check_point((a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n),
                     bounds, geometry, calibration)
    _check_point(b, bounds, geometry, calibration)


def _point(p, scale, dx, dy, center):
    """把原坐标绕 center 等比例缩放，再加上 X/Y 平移量。

    scale=1 且 dx=dy=0 表示原样不动；dx、dy 的单位也是毫米。
    """
    if scale == 1.0 and dx == 0.0 and dy == 0.0:
        return (p[0],p[1])
    return (center[0]+scale*(p[0]-center[0])+dx,
            center[1]+scale*(p[1]-center[1])+dy)


def _valid(strokes, start, bounds, geometry, calibration, step,
           scale=1.0, dx=0.0, dy=0.0, center=(35.0,18.5)):
    """检查一整项任务的每一段路径，而不只检查落笔画出来的线。

    cursor 表示笔尖路径上的当前位置。每笔开始前要抬笔移动到新笔画起点，
    因此这里也检查“空移”；最后还会检查从末笔回到 start 的回程。
    """
    _check_point(start, bounds, geometry, calibration)
    # 起止点最容易使候选失败，先筛查，降低微控制器上试算成本。
    for stroke in strokes:
        _check_point(_point(stroke[0],scale,dx,dy,center), bounds, geometry, calibration)
        _check_point(_point(stroke[-1],scale,dx,dy,center), bounds, geometry, calibration)
    cursor = start
    for stroke in strokes:
        first = _point(stroke[0],scale,dx,dy,center)
        _segment(cursor, first, step, bounds, geometry, calibration)
        cursor = first
        for p in stroke[1:]:
            endpoint = _point(p,scale,dx,dy,center)
            _segment(cursor, endpoint, step, bounds, geometry, calibration)
            cursor = endpoint
    _segment(cursor, start, step, bounds, geometry, calibration)


def _offsets(lower, upper, spacing=4.0):
    """在允许的平移区间内生成若干候选值。

    间隔为 spacing 毫米，并补上区间两端；它是有限搜索网格，
    不是对所有可能小数偏移的穷举。
    """
    if lower > upper:
        return []
    vals = []
    if lower <= 0 <= upper:
        vals.append(0.0)
    lo = int(math.ceil(lower / spacing))
    hi = int(math.floor(upper / spacing))
    for i in range(lo, hi + 1):
        value = i * spacing
        if value not in vals:
            vals.append(value)
    # 区间窄于网格或最佳偏移落在边界时，也能得到候选。
    for value in (lower, upper):
        if value not in vals:
            vals.append(value)
    return vals


def fit(strokes, start, bounds, geometry, calibration, step=0.5, center=(35.0, 18.5)):
    """返回 (笔画, scale, dx, dy)；失败抛出 ValueError。

    检查每段笔画、抬笔空移、最后的回程；仅在有限网格内搜索，
    搜索失败不能证明物理机构的全部空间都不可达。
    """
    # 输入结构检查：至少要有一笔，每笔至少包含起点和终点。
    if step <= 0:
        raise ValueError('step must be positive')
    if not strokes or any(len(stroke) < 2 for stroke in strokes):
        raise ValueError('stroke must contain at least two points')
    # 对起点独立验证：移动内容无法修正一个本身不可达的起点。
    _check_point(start, bounds, geometry, calibration)
    # 最好的情况是不调整。此时返回原 strokes，避免复制整幅笔画列表。
    try:
        _valid(strokes, start, bounds, geometry, calibration, step)
        return strokes, 1.0, 0.0, 0.0
    except ValueError:
        pass

    # 较大字优先：先平移，无法解决再逐步整体缩小。
    # 先试 100% 大小，再每次缩小 10%，最小试到原字的一半。
    # 每个缩放比例下面，再挑离原点较近的 X/Y 平移组合先检查。
    for scale in (1.0, 0.9, 0.8, 0.7, 0.6, 0.5):
        # 扫描外接框而非复制整套笔画，避免每个候选消耗大量内存。
        xmin = ymin = float('inf')
        xmax = ymax = float('-inf')
        for row in strokes:
            for p in row:
                x, y = _point(p,scale,0,0,center)
                xmin, xmax = min(xmin,x), max(xmax,x)
                ymin, ymax = min(ymin,y), max(ymax,y)
        dxs = _offsets(bounds[0]-xmin, bounds[1]-xmax)
        dys = _offsets(bounds[2]-ymin, bounds[3]-ymax)
        # x*x+y*y 是平移距离的平方；平方根不会改变大小排序，省掉一次计算。
        options = [(x*x+y*y, x, y) for x in dxs for y in dys]
        options.sort()
        # 有限预算避免复杂字在 ESP32 上无限搜索；不宣称找到全局最优。
        # 最多检查距离较近的 100 个候选，避免 ESP32 长时间搜索。
        for _, dx, dy in options[:100]:
            if scale == 1.0 and dx == 0 and dy == 0:
                continue
            try:
                _valid(strokes, start, bounds, geometry, calibration, step,
                       scale,dx,dy,center)
                moved = [[_point(p,scale,dx,dy,center) for p in row] for row in strokes]
                return moved, scale, dx, dy
            except ValueError:
                continue
    # 这只表示当前网格、缩放档位和机械模型都没找到解，不证明真实机构
    # 的所有位置都不可达。上层会显示错误并且不会开始本次书写。
    raise ValueError('在有限搜索范围内无法找到可达布局')
