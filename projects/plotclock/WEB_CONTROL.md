<p>
  <a href="README.md">← 返回写字小贱钟</a>
  &nbsp;·&nbsp;
  <a href="../../README.md">作品集首页</a>
  &nbsp;·&nbsp;
  <a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/">在线体验网页控制台 ↗</a>
  &nbsp;·&nbsp;
  <a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/%E6%A0%87%E5%AE%9A.html">位置标定页 ↗</a>
</p>

# 写字小贱钟 · 网页控制台与跨电脑使用说明

本说明整理自课程提交版原件 `使用说明.md`。配套的 **Plot Clock Studio** 网页控制台源码已收录在 [`docs/plotclock-studio/`](../../docs/plotclock-studio/)，既可通过 GitHub Pages 直接在线预览界面与轨迹功能，也可在本地运行 `server.py` 配合支持 Web Serial 的浏览器（Edge / Chrome）连接真实 ESP32 样机。

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/">
        <img src="../../docs/assets/plotclock-studio-preview.jpg" alt="小贱钟机械臂网页控制台主界面" width="100%">
      </a>
      <sub>主控制台（手动控制 · 时间书写 · 汉字工作台 · 自由画布 · 桌面伙伴 · 自动擦除）</sub>
    </td>
    <td width="50%" align="center">
      <a href="https://jacktan562688.github.io/Engineering-Foundations/plotclock-studio/%E6%A0%87%E5%AE%9A.html">
        <img src="../../docs/assets/plotclock-calibration-preview.jpg" alt="小贱钟舵机位置标定页" width="100%">
      </a>
      <sub>舵机位置微调与参考姿态标定页（5 µs 步进微调 · 浏览器本地记录）</sub>
    </td>
  </tr>
</table>

## 1. 本地启动网页控制台并连接 ESP32

1. 用支持数据传输的 USB 线连接 ESP32，舵机和屏幕按原先接法连接；不要同时让 Thonny 和网页占用串口。
2. 在仓库根目录执行以下命令启动本地网页服务（端口 `8765`），然后用较新版本的 Edge 或 Chrome 打开 `http://127.0.0.1:8765/`：
   ```sh
   python -B docs/plotclock-studio/server.py
   ```
3. 在网页点击**「连接 ESP32」**，选择对应的 USB 串口（不同电脑的串口号可能不同；如列表为空，请检查数据线与 USB 转串口芯片驱动）。
4. 若使用同一块已烧录程序的 ESP32，固件与参数保存在开发板中，无需因更换电脑重新上传。
5. 下发书写任务前，先核对笔尖真实位置与工具状态；首次测试扩大后的运动范围时建议先取下笔观察，并保持随时可切断舵机电源。

> [!NOTE]
> macOS / Linux 需自行安装 Python 3 与支持 Web Serial 的 Chromium 系浏览器后运行上述命令；课程提交包仅在 Windows 64 位实机验证。

## 2. 更换或重刷 ESP32 时的文件清单

设备需刷入适用于 ESP32 的 MicroPython 固件，通过 Thonny 将原提交包 `esp32/` 中的核心模块逐个保存至设备根目录（文件名保持不变）：

- **基础运动与书写核心**：`hold_device.py`、`web_device.py`、`settings.py`、`kinematics.py`、`glyphs.py`、`plotter.py`、`fit_layout.py`、`clock_writer.py`、`little_screen.py`、`erase_config.py`、`erase_motion.py`、`calibration_device.py`（其中核心运动与测试代码已公开于 [`firmware/`](firmware/)）。
- **可选手机无线控制**：需额外上传 `wireless_link.py`、`wireless_controller.py`、`wireless_mobile.html` 与上电默认开启蓝牙的 `main.py`（若开发板已有 `main.py`，请先备份确认用途）。电脑网页串口连接会中断蓝牙；无线模式切换会断开 USB 控制并释放舵机保持力。

保存完毕后关闭 Thonny 串口连接，再打开网页控制台。位置标定页的记录保存在各台电脑的浏览器 `localStorage` 中，不会自动同步；固件设备参数位于 `settings.py`。

## 3. 当前版本的参数、范围与限制

- **本机标定数据**：左主动臂 0° / 90° 为 `2500 / 1580 µs`，右主动臂 0° / 90° 为 `835 / 1795 µs`；Z 轴落笔 / 抬笔 / 工具高度为 `1140 / 1340 / 1500 µs`。参考停靠点 A 点设为 `(35, 0) mm`，网页显示的脉宽为运动学参考模型计算值，并非传感器实测。
- **自动排版与边界预检**：网页汉字、图案与自由画布映射到约 `54 × 37 mm` 矩形区域（下边界与 A 点 `Y = 0` 平齐）。若原位不可达，会依次尝试整体平移与等比例缩小，并重检全部笔画、抬笔空移与回 A 点路径；有限搜索内仍不可达时拒绝执行。预检基于开环几何模型，无法识别机械干涉或定位误差。
- **汉字笔画与简洁单线**：内置「中、一、二、三、十」等字可离线预览；其他汉字依赖联网获取笔画数据。汉字工作台默认启用简洁单线以减少抖动，可切换回原始笔画。
- **OLED 小屏与试听**：OLED 按 128×64 SSD1306（I²C `0x3c`，SDA `GPIO21`，SCL `GPIO22`）配置，显示英文状态；样机未接实体蜂鸣器，网页音乐试听由电脑发声。
- **待实测项**：手机蓝牙 / Wi-Fi 现场联调、擦除路径及取放工具动作尚未完成实机标定，不能直接照搬至不同机械装配。

## 4. 在电脑上复核网页控制台测试

进入 `docs/plotclock-studio` 目录运行 2 项 Node.js 离线测试（不向舵机发送指令）：

```sh
cd docs/plotclock-studio
node --test test_hanzi_plain.cjs test_placement_ui.cjs
```
