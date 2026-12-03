# 工程基础 · 课程作品集

重庆大学工程基础课程的三个实践项目。用五连杆带动笔尖，用按键改变 LED 的闪烁周期，再用 Python 分析重庆一年的逐日天气。

[![写字小贱钟实物，紫色主动臂和白色连杆驱动笔尖](projects/plotclock/robot.jpg)](https://jacktan562688.github.io/Engineering-Foundations/)

**[打开交互展示](https://jacktan562688.github.io/Engineering-Foundations/)** · [查看离线页面文件](docs/index.html)

展示页可以播放 Z 字笔画、拖动进度和切换俯视。模型按提交固件的运动学参数构建，外形和抬笔高度为示意。下载仓库后可直接打开 `docs/index.html`。

## 项目

| 项目 | 实践成果 | 资料 |
| --- | --- | --- |
| 写字小贱钟 | ESP32 控制三只舵机。两只定位笔尖，第三只抬落笔。留有 Z 字与笑脸的实物演示记录，8 项运动核心离线测试通过。 | [照片、控制源码与复验方法](projects/plotclock/) |
| 按键调速 LED | MicroPython 轮询输入并做 30 ms 去抖，按键切换 2 秒和 0.5 秒两档周期。用模拟时钟复核了按键抖动、长按和切档。 | [接线、实物照片与程序](projects/led/) |
| 重庆天气数据分析 | 清洗 2025-10-01 至 2026-09-30 的 365 条逐日记录，输出月度统计和六张图。52 天最高温达到 35 °C，171 天的天气描述含降水。 | [数据、图表与复现脚本](projects/weather/) |

![重庆一年逐日气温与高温日](projects/weather/figs/fig1_timeseries.png)
