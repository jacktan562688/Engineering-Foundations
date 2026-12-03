# 工程基础 · 课程作品集

[![重庆大学工程基础课程作品集封面，展示写字小贱钟五连杆模型](docs/assets/portfolio-cover.jpg)](https://jacktan562688.github.io/Engineering-Foundations/)

重庆大学工程基础课程中的三个实践项目，涵盖机械运动、嵌入式控制与数据分析。每个项目都保留了实现、结果和可复验的材料。

**[浏览在线作品集](https://jacktan562688.github.io/Engineering-Foundations/)** · [查看离线页面文件](docs/index.html)

## 项目与证据

| 项目 | 做了什么 | 去哪里看 |
| --- | --- | --- |
| **写字小贱钟** | 用五连杆带动笔尖，用第三只舵机抬笔和落笔。样机留下了 Z 字与笑脸的书写记录，网页模型支持旋转、缩放、俯视和笔画播放。 | [交互模型](https://jacktan562688.github.io/Engineering-Foundations/#mechanism) · [实拍与控制源码](projects/plotclock/) |
| **按键调速 LED** | ESP32 每 5 ms 读取按键，连续稳定 30 ms 后处理按下，在 2 秒和 0.5 秒的闪烁周期之间切换。 | [项目展示](https://jacktan562688.github.io/Engineering-Foundations/#led) · [接线、实拍与程序](projects/led/) |
| **重庆天气数据分析** | 清洗 2025 年 10 月至 2026 年 9 月的 365 条逐日记录，生成月度统计和六张图。52 天的最高气温达到或超过 35 °C，171 天的天气描述含降水。 | [项目展示](https://jacktan562688.github.io/Engineering-Foundations/#weather) · [输入数据、统计与图表](projects/weather/) |

## 在本地复验

下载仓库后，直接用浏览器打开 `docs/index.html` 即可操作展示页。写字钟和天气分析的复验命令均从仓库根目录运行。

**写字钟运动控制**

```sh
python -B -m unittest discover -s projects/plotclock/firmware -v
```

已有 8 项离线测试通过，覆盖排版、轨迹边界以及模拟 PWM 的抬落笔顺序。网页中 Z 字轨迹的 301 个姿态与固件几何计算一致。模型外壳参照实拍重建，连续书写精度和有效书写范围仍需实测。[运动控制细节](projects/plotclock/README.md)

**重庆天气分析**

```sh
python -m pip install -r projects/weather/requirements.txt
python -B projects/weather/run_all.py
```

脚本读取仓库内的 CSV，重新清洗、统计并绘图。复跑时六张图均生成，四份输出 CSV 与课程提交版一致。降水日按天气描述编码，原始记录缺少降水量。[数据来源与分析口径](projects/weather/README.md)

展示页使用随仓库发布的 Three.js 与 OrbitControls。[第三方组件、版本与许可](docs/vendor/README.md)
