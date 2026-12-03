from machine import Pin
import time

# 示例引脚：请根据开发板接线修改。按键一端接 GPIO0，另一端接 GND。
# 外接 LED 使用限流电阻，接至 GPIO2；板载 LED 可按开发板实际引脚修改。
led = Pin(2, Pin.OUT)
button = Pin(0, Pin.IN, Pin.PULL_UP)  # 内部上拉：按下为 0，松开为 1

NORMAL_PERIOD = 2000  # 正常闪烁周期（亮一次并灭一次），单位：毫秒
period = NORMAL_PERIOD
fast = False
DEBOUNCE_MS = 30

led.value(0)
last_toggle = time.ticks_ms()
last_reading = button.value()
stable_reading = last_reading
last_change = time.ticks_ms()

while True:
    now = time.ticks_ms()
    reading = button.value()

    # 按键电平变化后，需要保持稳定一段时间，避免抖动重复触发。
    if reading != last_reading:
        last_change = now
        last_reading = reading

    if (reading != stable_reading and
            time.ticks_diff(now, last_change) >= DEBOUNCE_MS):
        stable_reading = reading
        if stable_reading == 0:  # 仅在按下时切换；长按不会连续切换
            fast = not fast
            period = 500 if fast else NORMAL_PERIOD  # 加速周期 500 ms，正常周期 2000 ms
            print('加速' if fast else '正常', '周期:', period, 'ms')
            last_toggle = now  # 切换速度后，从当前时刻重新计时

    # 每半个周期翻转一次 LED，亮和灭各占半个周期。
    if time.ticks_diff(now, last_toggle) >= period // 2:
        led.value(1 - led.value())
        last_toggle = now

    time.sleep_ms(5)  # 短暂休息，同时保持对按键的检查
