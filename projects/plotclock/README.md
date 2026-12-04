<p>
  <a href="../../README.md">← 返回作品集首页</a>
  &nbsp;·&nbsp;
  <a href="https://jacktan562688.github.io/Engineering-Foundations/#mechanism">体验在线 3D 模型 ↗</a>
</p>

# 写字小贱钟（Five-Bar Plotclock）

<p>
  <img src="https://img.shields.io/badge/ESP32-e6f1fc?style=flat-square&logo=espressif&logoColor=0055a4" alt="ESP32">
  <img src="https://img.shields.io/badge/MicroPython_%2F_Python_3-e6f1fc?style=flat-square&logo=python&logoColor=0055a4" alt="Python">
  <img src="https://img.shields.io/badge/Offline_Tests-8%20Passing-0055a4?style=flat-square&labelColor=e6f1fc" alt="8 Tests Passing">
  <img src="https://img.shields.io/badge/Kinematics-301%20Poses%20Synced-2b7bc8?style=flat-square&labelColor=e6f1fc" alt="301 Poses Synced">
</p>

两只 SG90 舵机驱动平面五连杆定位笔尖，第三只舵机控制抬笔与落笔。公开源码选自课程提交包，包含 ESP32 运动控制核心、数字折线字形、工作区排版与离线单元测试。

<table>
  <tr>
    <td width="46%" align="center">
      <img src="robot.jpg" alt="写字机器人实物，紫色底座上的两条主动臂通过白色连杆带动记号笔" width="100%">
      <sub>课程笑脸书写演示样机实拍</sub>
    </td>
    <td width="54%" align="center">
      <a href="https://jacktan562688.github.io/Engineering-Foundations/#mechanism">
        <img src="../../docs/plotclock-preview.jpg" alt="写字小贱钟可旋转 3D 模型预览" width="100%">
      </a>
      <sub>网页可旋转 3D 模型（301 个姿态与固件逆解一致 · 点击在线体验）</sub>
    </td>
  </tr>
</table>

## ⚙️ 从笔画到舵机控制链路

```mermaid
%%{init: {'theme': 'neutral'}}%%
flowchart LR
  A["glyphs.py<br/>时间 → 多段折线"] --> B["fit_layout.py<br/>平移 / 缩放适配工作区"]
  B --> C["kinematics.py<br/>五连杆逆运动学 → 脉宽 µs"]
  C --> D["plotter.py<br/>路径预检 → 抬笔 / 空移 / 落笔"]
```

1. **`glyphs.py` & `fit_layout.py`**：将时间转为多条折线，再自动平移或缩放整组笔画，确保插补点全部落在机构可达范围内。
2. **`kinematics.py`**：依据左右舵机轴位（轴距 `26 mm`）与主动臂长（`35 mm`）反解关节角，再按标定系数换算为舵机 PWM 脉宽。
3. **`plotter.py`**：在真正驱动舵机前对整条路径做越界预检，按「抬笔 → 空移 → 落笔书写 → 回位」顺序执行。

## 🔌 硬件引脚与标定参数

| 通道 | ESP32 信号脚 | 提交版设置 |
| --- | --- | --- |
| 左主动臂 | `GPIO25` | 轴距 `26 mm`，主动臂 `35 mm` |
| 右主动臂 | `GPIO26` | 写字板坐标范围 `74 × 47 mm` |
| 抬落笔舵机 | `GPIO27` | 落笔 `1140 µs`，抬笔 `1340 µs` |

> [!NOTE]
> 以上参数对应本台样机记录。程序采用开环位置控制，若更换舵机或重新装配，需复核零位、机械限位与笔尖下压力；连续时钟书写精度及整板有效范围尚待实物测量。

## 🧪 在电脑上复验

进入 `firmware` 目录，使用 Python 3 执行：

```sh
cd firmware
python -B -m unittest discover -v
python -B -c "import clock_writer; clock_writer.preview()"
```

- 第一条命令运行 **8 项离线测试**，覆盖排版缩放、轨迹边界拦截及模拟 PWM 抬落笔顺序；
- 第二条命令输出当前时间及拆解后的笔画数量。

## 来源说明

固件取自课程提交版 ESP32 源码包，结构参考《BOX Plotclock 2021 安装调试说明》。本目录保留核心运动控制与测试；原提交包的桌面运行环境、无线控制页面及设备连接配置另存于课程原件。样机照片截自本项目实拍演示视频。
