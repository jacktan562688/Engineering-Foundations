<p>
  <a href="../../README.md">← 返回作品集首页</a>
  &nbsp;·&nbsp;
  <a href="https://jacktan562688.github.io/Engineering-Foundations/#led">打开实时仿真面板 ↗</a>
</p>

# 按键调速 LED（ESP32 MicroPython）

<p>
  <img src="https://img.shields.io/badge/ESP32-e6f1fc?style=flat-square&logo=espressif&logoColor=0055a4" alt="ESP32">
  <img src="https://img.shields.io/badge/MicroPython-e6f1fc?style=flat-square&logo=micropython&logoColor=0055a4" alt="MicroPython">
  <img src="https://img.shields.io/badge/Debounce-30_ms-0055a4?style=flat-square&labelColor=e6f1fc" alt="30ms Debounce">
  <img src="https://img.shields.io/badge/Period-2.0s_%E2%86%94_0.5s-2b7bc8?style=flat-square&labelColor=e6f1fc" alt="2.0s to 0.5s">
</p>

ESP32 每隔半个周期翻转一次 LED 输出；按键接 `GPIO0` 与 `GND` 并启用内部上拉，`GPIO2` 经限流电阻接外部 LED。通过 5 ms 轮询 + 30 ms 稳定消抖与长按锁定逻辑，实现稳定无抖动的两档调速。

<table>
  <tr>
    <td width="52%" align="center">
      <img src="led.jpg" alt="演示视频中的 ESP32 与面包板 LED" width="100%">
      <sub>课程实物演示中的 ESP32 与面包板接线</sub>
    </td>
    <td width="48%" valign="top">
      <h4>档位与闪烁周期</h4>
      <table>
        <thead>
          <tr><th>按键操作</th><th>完整周期</th><th>亮 / 灭各持续</th></tr>
        </thead>
        <tbody>
          <tr><td>上电默认</td><td><strong>2.0 秒</strong></td><td>1.0 秒 / 1.0 秒</td></tr>
          <tr><td>按下一次</td><td><strong>0.5 秒</strong></td><td>0.25 秒 / 0.25 秒</td></tr>
          <tr><td>再按一次</td><td><strong>2.0 秒</strong></td><td>1.0 秒 / 1.0 秒</td></tr>
        </tbody>
      </table>
      <p><strong>引脚说明</strong>：实际接线前请核对所用 ESP32 开发板的丝印标注，确保串联限流电阻。</p>
    </td>
  </tr>
</table>

## 🔄 按键消抖与切档状态机

```mermaid
%%{init: {'theme': 'neutral'}}%%
stateDiagram-v2
  [*] --> Idle: 上电默认 2.0 s 周期
  Idle --> Debouncing: 检测到低电平 (每 5 ms 采样)
  Debouncing --> Idle: 未满 30 ms 即弹起 (判定为抖动)
  Debouncing --> Locked: 连续稳定 30 ms → 翻转周期 (2.0 s ↔ 0.5 s)
  Locked --> Locked: 持续按住 (不重复触发)
  Locked --> Idle: 检测到松开并稳定恢复高电平
```

## 🚀 运行方式

将 [`main.py`](main.py) 上传至已刷入 MicroPython 固件的 ESP32 开发板并重启，即可通过按键在两档闪烁频率之间切换。

> [!NOTE]
> 消抖、长按防连发与两档周期切换已通过模拟时钟验证；图片截取自课程实物演示视频，表中周期取自程序设定，实物周期尚无示波器/逻辑分析仪测量记录。
