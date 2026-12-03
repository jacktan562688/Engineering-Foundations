"""生成五连杆要写的时间。

先读取 ESP32 的本地 RTC 时钟，再把 HH:MM 转成笔画点，最后调用路径规划器。
preview() 只预览计算；write_time() 才会请求舵机执行。时间源不是网络，
上电后如 RTC 时间不准，需要由电脑通过串口校时。
"""
import time
import settings as cfg
from kinematics import Geometry, Calibration
from glyphs import text_strokes
from plotter import run
from fit_layout import fit


def clock_text():
    """读系统时间并格式化成两位小时:两位分钟，例如 '09:05'。"""
    # 电脑校时程序设置的是本地时间；不再额外加时区。
    t = time.localtime()
    if t[0] < 2025:
        raise ValueError('时间尚未设置，请先运行电脑校时程序')
    return '%02d:%02d' % (t[3], t[4])


def _settings():
    """把 settings.py 里的数字打包成几何模型和舵机换算对象。

    如果尚未允许运动、标定数据缺失或比例为零，就停止并说明原因。
    名字前面的下划线表示这是本模块内部协助函数，其他文件通常不直接调用。
    """
    if not cfg.CALIBRATED:
        raise ValueError('尚未完成标定；CALIBRATED 必须保持 False')
    required = (cfg.LEFT_ZERO, cfg.LEFT_SCALE, cfg.RIGHT_ZERO, cfg.RIGHT_SCALE,
                cfg.LEFT_LIMITS, cfg.RIGHT_LIMITS, cfg.BOUNDS, cfg.START_XY,
                cfg.PEN_UP_US, cfg.PEN_DOWN_US, cfg.TEXT_X, cfg.TEXT_Y,
                cfg.CHAR_WIDTH, cfg.CHAR_HEIGHT, cfg.CHAR_SPACING)
    if any(value is None for value in required):
        raise ValueError('settings.py 中仍有未填写的标定参数')
    if cfg.LEFT_SCALE == 0 or cfg.RIGHT_SCALE == 0:
        raise ValueError('舵机角度比例不能为零')
    geo = Geometry(lower=cfg.LOWER, left_to_light=cfg.CT, distal=cfg.DISTAL,
                   light_offset=cfg.HT, left=cfg.LEFT_AXIS, right=cfg.RIGHT_AXIS)
    cal = Calibration(left_zero=cfg.LEFT_ZERO, left_scale=cfg.LEFT_SCALE,
                      right_zero=cfg.RIGHT_ZERO, right_scale=cfg.RIGHT_SCALE,
                      left_limits=cfg.LEFT_LIMITS, right_limits=cfg.RIGHT_LIMITS)
    return geo, cal


def prepare_time():
    """准备一次可书写的时间任务，但还不启用舵机。

    返回七项：文字、笔画、几何对象、标定对象、缩放比例、X平移、Y平移。
    fit() 可能为了可达性自动移动或缩小整幅时间。
    """
    geo, cal = _settings()
    text = clock_text()
    strokes = text_strokes(text, cfg.TEXT_X, cfg.TEXT_Y, cfg.CHAR_WIDTH,
                           cfg.CHAR_HEIGHT, cfg.CHAR_SPACING)
    strokes, scale, dx, dy = fit(strokes, cfg.START_XY, cfg.BOUNDS, geo, cal, cfg.STEP_MM)
    return text, strokes, geo, cal, scale, dx, dy

def preview():
    """只计算并打印时间和笔画数，不创建 PWM、不驱动舵机。"""
    text, strokes, geo, cal, scale, dx, dy = prepare_time()
    print('时间:', text, '笔画:', len(strokes))
    return text


def write_time(held_z=None, screen_update=None, z_start_us=None, prepared=None):
    """执行写字任务；必须在确认笔尖实际位于 START_XY 后显式调用。

    held_z 可复用已经启用的高度 PWM；screen_update 是可选的屏幕进度回调；
    prepared 可传入 prepare_time() 的结果，避免重复读时间或重复拟合。
    """
    text, strokes, geo, cal, scale, dx, dy = prepared or prepare_time()
    # run 本身先对整条路径进行预检，再初始化硬件；无自动启动。
    run(strokes, cfg.START_XY, cfg.BOUNDS, geo, cal, cfg.PEN_UP_US,
        cfg.PEN_DOWN_US, confirmed=True, step=cfg.STEP_MM,
        delay_ms=cfg.PERIOD_MS, held_z=held_z, screen_update=screen_update, z_start_us=z_start_us)
    print('执行完成:', text)
